(function(global){
'use strict';
/**
 * northwind_tavern.js
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 场景模块
 * 赫兰前哨 · 北风堡双层木石炉火酒馆（致敬卷三第五章《炉火与雪》）
 *
 * 高精度升维架构（欧式雪原木石双层边境酒馆标杆）：
 *   1. 全材质安全可选链 PBR（橡木地板/柱梁/粗石壁炉/石墙/锻铁/红铜/黄铜/挂毯织物全面挂 normalMap + roughnessMap）
 *   2. 厚重北境原木双层柱梁桁架（石柱础 + 双轴 45° 木斜撑 + 锻铁包角件与铆钉 + 二层木石回廊与角梯）
 *   3. 粗犷石砌大壁炉（11 块立体楔形石拱券 + 雕刻拱顶锁石 + 锻铁旋转吊臂与铁链悬挂红铜锅挂钩）
 *   4. 雕花橡木吧台（拱形雕花护板 + 槽柱托座 + 黄铜脚踏杆）与带真实靠背弧线的欧式木桌椅
 *   5. 真 3D 菱形铅条深凹寒夜冰霜拱窗（石拱券深窗龛 + 立体铅条格栅 + 透出窗外连续雪岭与实时飘雪夜色）
 *   6. 悬挂双圈铆钉锻铁车轮鹿角吊灯 + 立体雕盾鹿角纹章盾饰（鸢形盾 + 交叉战戟 + 曲线立体分叉鹿角）
 *   7. 100% 保留 z > 3.0 零遮挡剖面、3 权威传送门、出生点与 5 处高仪式感 [E] 微交互
 */

const SCENE_META = {
  id: 'northwind_tavern',
  walkBounds: { minX: -14.2, maxX: 14.2, minZ: -2.2, maxZ: 2.5 },
  camera: { height: 4.5, dist: 13.4, fov: 36, lookY: 2.2, minX: -7.5, maxX: 7.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['炉火与雪·添柴暖光暴涨与动态融霜窗', '赫兰北境战局沙盘全息推演'],
};

/* ============================================================================
 * 安全 PBR 克隆工具 & 自定义高分辨率 Canvas 叙事纹理构建器（全量受 tracker 托管）
 * ============================================================================ */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function cloneTexSafe(tracker, THREE, tex, rx = 1, ry = 1) {
  if (!tex || typeof tex.clone !== 'function') return null;
  const t = tex.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return tracker.tex(t);
}

function attachPbr(THREE, tracker, worldTex, matOpts, kind, { rx = 1, ry = 1, normalScale = 0.85, useRoughness = true } = {}) {
  const pbr = worldTex?.pbrMaps?.(kind);
  if (!pbr) return matOpts;
  const nMap = cloneTexSafe(tracker, THREE, pbr?.normalMap, rx, ry);
  if (nMap) {
    matOpts.normalMap = nMap;
    matOpts.normalScale = new THREE.Vector2(normalScale, normalScale);
  } else {
    const bMap = cloneTexSafe(tracker, THREE, pbr?.bumpMap, rx, ry);
    if (bMap) {
      matOpts.bumpMap = bMap;
      matOpts.bumpScale = 0.06 * normalScale;
    }
  }
  if (useRoughness && !matOpts.roughnessMap) {
    const rMap = cloneTexSafe(tracker, THREE, pbr?.roughnessMap, rx, ry);
    if (rMap) matOpts.roughnessMap = rMap;
  }
  return matOpts;
}

/** 1. 赫兰北境布防作战图（1024x680 羊皮纸手绘等高线、冰封峡谷、风暴眼、安魂之地） */
function createHulanTacticalMapTex(THREE, tracker) {
  const w = 1024;
  const h = 680;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 80, w * 0.5, h * 0.5, 620);
  bg.addColorStop(0, '#ead8b1');
  bg.addColorStop(0.68, '#d5b988');
  bg.addColorStop(1, '#9d7c4f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(84, 58, 30, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.5, h);
  ctx.moveTo(0, h * 0.52); ctx.lineTo(w, h * 0.52);
  ctx.stroke();

  ctx.strokeStyle = '#4a3219';
  ctx.lineWidth = 7;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, w - 72, h - 72);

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

  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.ellipse(815, 348, 78, 52, -0.18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(124, 45, 18, 0.14)';
  ctx.fill();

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

  ctx.fillStyle = '#3b2412';
  ctx.font = 'bold 34px "Microsoft YaHei", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('赫兰北境布防作战图', 64, 92);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = '#6b4726';
  ctx.fillText('HULAN NORTHERN FRONTIER · WINTER DEFENSE CHART', 64, 120);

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
  const fold = ctx.createLinearGradient(236, 0, 276, 0);
  fold.addColorStop(0, 'rgba(70,45,20,0)');
  fold.addColorStop(0.5, 'rgba(60,36,15,0.42)');
  fold.addColorStop(1, 'rgba(70,45,20,0)');
  ctx.fillStyle = fold;
  ctx.fillRect(236, 0, 40, 320);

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
  ctx.strokeStyle = '#5c7c68';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(418, 274);
  ctx.quadraticCurveTo(405, 224, 434, 190);
  ctx.stroke();
  [[418, 220], [428, 204], [438, 212]].forEach(([bx, by]) => {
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

/** 5. 北风堡鹿角纹章盾徽高精贴图（皇家蓝 + 绯红四分盾 + 银白霜鹿与北极星徽） */
function createHeraldicShieldTex(THREE, tracker) {
  const w = 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 四分欧式纹章底色（皇家蓝 #1658eb 与深酒红 #7f1d28 对角呼应）
  ctx.fillStyle = '#143c96';
  ctx.fillRect(0, 0, w * 0.5, h * 0.5);
  ctx.fillRect(w * 0.5, h * 0.5, w * 0.5, h * 0.5);
  ctx.fillStyle = '#6f1d28';
  ctx.fillRect(w * 0.5, 0, w * 0.5, h * 0.5);
  ctx.fillRect(0, h * 0.5, w * 0.5, h * 0.5);

  // 金线四分十字与双饰框
  ctx.strokeStyle = '#e2b857';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.5, h);
  ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5);
  ctx.stroke();

  // 中央雪瓷盾心圆章 + 冰晶八芒北极星
  const cx = w * 0.5;
  const cy = h * 0.48;
  const cg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 118);
  cg.addColorStop(0, '#1e40af');
  cg.addColorStop(1, '#0c1f52');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e5be64';
  ctx.lineWidth = 10;
  ctx.stroke();

  // 银白霜鹿角与北极星徽
  ctx.fillStyle = '#f0f7ff';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? 84 : 30;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d6a444';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 四个象限小星徽与霜雪松针纹
  [[115, 115], [397, 115], [115, 365], [397, 365]].forEach(([sx, sy]) => {
    ctx.fillStyle = '#f8e7b5';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 28 : 10;
      const px = sx + Math.cos(a) * r;
      const py = sy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  });

  // 做旧金属光泽叠层
  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, 'rgba(255,250,230,0.16)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(10,16,30,0.28)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tracker.tex(tex);
}

/* ============================================================================
 * 自定义 GLSL Shader 构建器（半透明动态融霜窗 / 壁炉暖光晕 / 前线大门寒气缝光）
 * ============================================================================ */

/** GLSL ①：边缘羽毛状冰霜 + 斜飞风雪 + 中心高通透度真实透出窗外 3D 雪景的寒夜冰霜窗 */
function createFrostedBlizzardWindowMat(THREE, tracker, seed = 0.0) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uFrostMelt: { value: 0.16 },     // 0=厚重结霜, 1=添柴火旺霜花退至窗角、窗外雪景清晰通透
      uHearthGlow: { value: 0.35 },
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
        // 1. 玻璃微弱寒夜冷蓝折射底色（保持中心低不透明度，确保真实透出窗外 3D 雪山与雪松！）
        vec3 nightTint = mix(vec3(0.14, 0.28, 0.52), vec3(0.06, 0.14, 0.30), uv.y);
        vec3 duskTint  = mix(vec3(0.62, 0.38, 0.44), vec3(0.20, 0.24, 0.46), uv.y);
        vec3 dawnTint  = mix(vec3(0.64, 0.82, 0.98), vec3(0.32, 0.56, 0.84), uv.y);
        vec3 glassTint = nightTint * uNightFactor + duskTint * uDuskFactor + dawnTint * uSunFactor;
        glassTint += vec3(0.75, 0.90, 1.0) * uLightning * 0.65;

        // 2. 玻璃表层斜掠暴风雪亮痕（与窗外 3D 雪花粒子相呼应）
        float snowTotal = 0.0;
        float spd = 1.4 + uWind * 2.3;
        for (int layer = 0; layer < 2; layer++) {
          float fl = float(layer) + 1.0;
          vec2 suv = uv * vec2(9.0 + fl * 6.0, 5.5 + fl * 4.5);
          suv.x += uTime * spd * (1.2 + fl * 0.5) + uv.y * (2.4 + uWind * 1.6) + uSeed * 3.1;
          suv.y += uTime * (1.05 + fl * 0.42);
          vec2 cell = floor(suv);
          vec2 gv = fract(suv) - 0.5;
          float rnd = hash21(cell + fl * 19.3);
          vec2 offs = vec2(rnd - 0.5, fract(rnd * 37.1) - 0.5) * 0.52;
          vec2 d = gv - offs;
          float streak = exp(-(d.x * d.x * 16.0 + d.y * d.y * 92.0));
          snowTotal += streak * (0.35 + 0.65 * step(0.45, rnd)) / fl;
        }

        // 3. 窗框四周向中心延展的冰晶羽毛状霜花（随壁炉火势实时融退，露出通透冰蓝夜景）
        vec2 edgeD = min(uv, 1.0 - uv);
        float borderDist = min(edgeD.x, edgeD.y);
        float cornerDist = length(uv - vec2(0.5));
        float crystalNoise = fbm(uv * 12.0 + vec2(uSeed * 4.0, 1.7));
        float feather = fbm(uv * 28.0 + vec2(crystalNoise * 2.2));
        float frostRadius = mix(0.28, 0.64, clamp(uFrostMelt, 0.0, 1.0));
        float frostMask = smoothstep(frostRadius, frostRadius - 0.30, cornerDist - crystalNoise * 0.22);
        float edgeFrost = smoothstep(0.20 - uFrostMelt * 0.11, 0.0, borderDist - feather * 0.08);
        float frost = clamp((1.0 - frostMask) * 0.78 + edgeFrost * 0.96, 0.0, 1.0);
        frost *= smoothstep(0.24, 0.78, crystalNoise * 0.65 + feather * 0.55);

        vec3 iceCol = mix(vec3(0.76, 0.92, 1.0), vec3(0.96, 0.99, 1.0), feather);
        vec3 warmRefl = vec3(1.0, 0.68, 0.32) * uHearthGlow * (0.32 + 0.68 * (1.0 - uv.y));
        vec3 col = glassTint + vec3(0.86, 0.95, 1.0) * snowTotal * (0.48 + uWind * 0.62);
        col = mix(col, iceCol + warmRefl * 0.42, frost * 0.88);
        col += warmRefl * (0.20 + uFrostMelt * 0.34) * (0.55 + 0.45 * sin(uTime * 6.5 + uv.x * 4.0) * 0.12);

        // 中心玻璃清透（alpha 约 0.34..0.46），边缘结霜处凝厚（可达 0.88），清晰透出窗外 3D 雪景！
        float baseGlassAlpha = mix(0.42, 0.24, clamp(uFrostMelt, 0.0, 1.0));
        float alpha = clamp(baseGlassAlpha + frost * 0.54 + snowTotal * 0.22, 0.22, 0.90);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** GLSL ②：壁炉炽烈橘火体积柔光幕 */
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
 * 精细 3D 雕塑与家具装配辅助函数（锻铁车轮鹿角吊灯 / 鹿角纹章盾饰 / 弧背木椅酒桌）
 * ============================================================================ */

/** 曲线立体分叉驯鹿角构件（CatmullRomCurve3 + TubeGeometry，丝滑有机弧度） */
function createCurvedAntlerBranch(THREE, tracker, antlerMat, antlerTipMat, scale = 1.0, mirror = 1) {
  const g = new THREE.Group();
  const s = scale;
  const m = mirror;

  // 主干弧线鹿角
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.18 * s * m, 0.12 * s, 0.06 * s),
    new THREE.Vector3(0.42 * s * m, 0.32 * s, 0.12 * s),
    new THREE.Vector3(0.62 * s * m, 0.56 * s, 0.04 * s),
    new THREE.Vector3(0.72 * s * m, 0.78 * s, -0.06 * s),
  ]);
  const mainGeo = tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.032 * s, 7, false));
  g.add(new THREE.Mesh(mainGeo, antlerMat));

  // 三道分叉角枝
  const tineCurves = [
    [
      new THREE.Vector3(0.22 * s * m, 0.15 * s, 0.07 * s),
      new THREE.Vector3(0.24 * s * m, 0.32 * s, 0.18 * s),
      new THREE.Vector3(0.18 * s * m, 0.48 * s, 0.22 * s),
    ],
    [
      new THREE.Vector3(0.44 * s * m, 0.34 * s, 0.11 * s),
      new THREE.Vector3(0.46 * s * m, 0.56 * s, 0.16 * s),
      new THREE.Vector3(0.40 * s * m, 0.72 * s, 0.14 * s),
    ],
    [
      new THREE.Vector3(0.58 * s * m, 0.52 * s, 0.05 * s),
      new THREE.Vector3(0.72 * s * m, 0.64 * s, 0.12 * s),
      new THREE.Vector3(0.82 * s * m, 0.74 * s, 0.10 * s),
    ],
  ];
  tineCurves.forEach((pts) => {
    const c = new THREE.CatmullRomCurve3(pts);
    g.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(c, 8, 0.018 * s, 6, false)), antlerMat));
    const end = pts[pts.length - 1];
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.019 * s, 0.1 * s, 6)), antlerTipMat);
    tip.position.copy(end);
    tip.position.y += 0.04 * s;
    g.add(tip);
  });

  const crownTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024 * s, 0.14 * s, 6)), antlerTipMat);
  crownTip.position.set(0.73 * s * m, 0.84 * s, -0.07 * s);
  crownTip.rotation.z = -0.25 * m;
  g.add(crownTip);
  return g;
}

/** 悬挂锻铁车轮鹿角烛火吊灯（双箍铆钉锻铁车轮 + 8 辐条 + 4 悬链 + 6 组鹿角 + 12 支滴蜡烛火） */
function createAntlerChandelier(THREE, tracker, worldTex, { withLight = true, seed = 0 } = {}) {
  const g = new THREE.Group();
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x202630,
    roughness: 0.42,
    metalness: 0.84,
  }, 'iron', { rx: 2, ry: 2, normalScale: 0.9 })));
  const oakRimMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x452b1a,
    roughness: 0.74,
    metalness: 0.06,
  }, 'walnut', { rx: 3, ry: 1, normalScale: 0.8 })));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.34, metalness: 0.82 }));
  const antlerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd8cab2, roughness: 0.68, metalness: 0.04 }));
  const antlerTipMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4ecdd, roughness: 0.5 }));
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.56 }));
  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf7e }));

  // 中央锻铁悬链（立体链环串接）+ 顶部铁钩 + 车轮铁毂 + 底部尖锤吊坠
  const linkGeo = tracker.geo(new THREE.TorusGeometry(0.055, 0.015, 6, 10));
  for (let k = 0; k < 18; k++) {
    const lk = new THREE.Mesh(linkGeo, ironMat);
    lk.position.y = 0.85 + k * 0.115;
    lk.rotation.y = (k % 2) * (Math.PI * 0.5);
    g.add(lk);
  }
  const topCollector = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.026, 8, 16)), ironMat);
  topCollector.position.y = 0.84;
  topCollector.rotation.x = Math.PI * 0.5;
  const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.2, 0.24, 0.34, 12)), ironMat);
  hub.position.y = 0.02;
  const hubBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.022, 6, 16)), brassMat);
  hubBand.rotation.x = Math.PI * 0.5;
  hubBand.position.y = 0.02;
  const pendantFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.1, 0.32, 8)), ironMat);
  pendantFinial.rotation.x = Math.PI;
  pendantFinial.position.y = -0.3;
  g.add(topCollector, hub, hubBand, pendantFinial);

  // 锻铁包边厚重车轮主环（木胎 + 外锻铁轮箍 + 内铁圈 + 16 枚大铆钉 + 8 根径向车轮辐条）
  const radius = 1.24;
  const wheelWood = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius, 0.072, 10, 32)), oakRimMat);
  wheelWood.rotation.x = Math.PI * 0.5;
  const outerTire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius + 0.065, 0.026, 8, 32)), ironMat);
  outerTire.rotation.x = Math.PI * 0.5;
  const innerTire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius - 0.065, 0.022, 8, 32)), ironMat);
  innerTire.rotation.x = Math.PI * 0.5;
  g.add(wheelWood, outerTire, innerTire);

  const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.036, radius - 0.16, 8));
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.026, 6, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sp = new THREE.Mesh(spokeGeo, i % 2 === 0 ? ironMat : oakRimMat);
    sp.position.set(Math.cos(a) * (radius * 0.5), 0, Math.sin(a) * (radius * 0.5));
    sp.rotation.z = Math.PI * 0.5;
    sp.rotation.y = -a;
    g.add(sp);

    // 辐条两端铁铆钉包箍
    const clamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.16, 0.09)), ironMat);
    clamp.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    clamp.rotation.y = -a;
    g.add(clamp);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rv = new THREE.Mesh(rivetGeo, brassMat);
    rv.position.set(Math.cos(a) * (radius + 0.082), 0, Math.sin(a) * (radius + 0.082));
    g.add(rv);
  }

  // 4 根斜拉锻铁吊索（连接车轮环与上方铁环）
  const strutGeo = tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 1.56, 6));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const strut = new THREE.Mesh(strutGeo, ironMat);
    strut.position.set(Math.cos(a) * radius * 0.52, 0.45, Math.sin(a) * radius * 0.52);
    strut.rotation.z = Math.cos(a) * 0.92;
    strut.rotation.x = -Math.sin(a) * 0.92;
    g.add(strut);
  }

  // 6 组优雅弯曲立体分叉驯鹿角绕车轮舒展
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const antlerGrp = new THREE.Group();
    antlerGrp.position.set(Math.cos(a) * (radius * 0.88), 0.02, Math.sin(a) * (radius * 0.88));
    antlerGrp.rotation.y = -a;
    const branch = createCurvedAntlerBranch(THREE, tracker, antlerMat, antlerTipMat, 0.72, 1);
    branch.rotation.z = -0.32;
    antlerGrp.add(branch);
    g.add(antlerGrp);
  }

  // 12 支锻铁烛台滴蜡粗蜡烛与摇曳火焰
  const dishGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.062, 0.045, 10));
  const waxGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.046, 0.28, 8));
  const flameGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.15, 7));
  const flames = [];
  const halos = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cx = Math.cos(a) * radius;
    const cz = Math.sin(a) * radius;
    const dish = new THREE.Mesh(dishGeo, ironMat);
    dish.position.set(cx, 0.08, cz);
    const waxH = 0.78 + (i % 3) * 0.2;
    const wax = new THREE.Mesh(waxGeo, waxMat);
    wax.scale.y = waxH;
    wax.position.set(cx, 0.1 + 0.14 * waxH, cz);
    const fl = new THREE.Mesh(flameGeo, flameMat);
    fl.position.set(cx, 0.13 + 0.28 * waxH + 0.06, cz);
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
      sp.scale.set(0.78, 0.78, 1);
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

/** 立体鹿角纹章盾饰雕塑（欧式尖底鸢形雕盾 + 交叉战戟 + 对称分叉曲线大鹿角） */
function createAntlerHeraldicCrest(THREE, tracker, { shieldTex, ironMat, goldMat, timberMat, scale = 1.0, withHalberds = true }) {
  const g = new THREE.Group();
  const s = scale;

  // 雕花深木背板（衬托鸢形盾与鹿角）
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, -0.68 * s);
  shieldShape.quadraticCurveTo(0.48 * s, -0.35 * s, 0.48 * s, 0.26 * s);
  shieldShape.lineTo(0.48 * s, 0.56 * s);
  shieldShape.quadraticCurveTo(0, 0.66 * s, -0.48 * s, 0.56 * s);
  shieldShape.lineTo(-0.48 * s, 0.26 * s);
  shieldShape.quadraticCurveTo(-0.48 * s, -0.35 * s, 0, -0.68 * s);

  const plaqueGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.07 * s,
    bevelEnabled: true,
    bevelThickness: 0.03 * s,
    bevelSize: 0.04 * s,
    bevelSegments: 2,
  }));
  const plaque = new THREE.Mesh(plaqueGeo, timberMat);
  plaque.scale.set(1.18, 1.16, 1);
  plaque.position.z = -0.02 * s;
  g.add(plaque);

  // 立体倒角锻铁镶边鸢形盾体
  const shieldBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.09 * s,
    bevelEnabled: true,
    bevelThickness: 0.025 * s,
    bevelSize: 0.02 * s,
    bevelSegments: 2,
  }));
  const shieldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a3140,
    roughness: 0.44,
    metalness: 0.72,
  }));
  const shieldMesh = new THREE.Mesh(shieldBodyGeo, shieldMat);
  shieldMesh.position.z = 0.04 * s;
  g.add(shieldMesh);

  // 盾面高精彩绘纹章层（按盾轮廓贴合）
  const faceGeo = tracker.geo(new THREE.ShapeGeometry(shieldShape, 18));
  // 归一化 UV 使 512x512 纹章图严丝合缝铺满盾面
  const fPos = faceGeo.attributes.position;
  const fUv = new Float32Array(fPos.count * 2);
  for (let i = 0; i < fPos.count; i++) {
    const ux = (fPos.getX(i) / (0.96 * s)) + 0.5;
    const uy = (fPos.getY(i) + 0.68 * s) / (1.34 * s);
    fUv[i * 2] = Math.max(0, Math.min(1, ux));
    fUv[i * 2 + 1] = Math.max(0, Math.min(1, uy));
  }
  faceGeo.setAttribute('uv', new THREE.BufferAttribute(fUv, 2));
  const faceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shieldTex,
    roughness: 0.42,
    metalness: 0.25,
  }));
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.z = 0.16 * s;
  g.add(faceMesh);

  // 盾心浮雕黄铜圆脐 + 周边铆钉
  const boss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11 * s, 12, 10)), goldMat);
  boss.scale.set(1, 1, 0.52);
  boss.position.set(0, 0.02 * s, 0.17 * s);
  g.add(boss);

  // 顶部雕木鹿首托座 + 对称宏伟多分支曲线大鹿角
  const antlerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdccbb0, roughness: 0.64, metalness: 0.04 }));
  const antlerTipMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.46 }));
  const stagSkull = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11 * s, 0.08 * s, 0.26 * s, 10)), antlerMat);
  stagSkull.position.set(0, 0.62 * s, 0.14 * s);
  stagSkull.rotation.x = 0.35;
  g.add(stagSkull);

  [-1, 1].forEach((m) => {
    const antler = createCurvedAntlerBranch(THREE, tracker, antlerMat, antlerTipMat, 1.05 * s, m);
    antler.position.set(0.06 * s * m, 0.66 * s, 0.14 * s);
    g.add(antler);
  });

  // 盾后交叉北境卫戍战戟（木柄 + 锻钢月牙斧刃 + 矛尖）
  if (withHalberds) {
    const steelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.9 }));
    [-1, 1].forEach((dir) => {
      const hGrp = new THREE.Group();
      hGrp.position.set(0, 0.05 * s, -0.02 * s);
      hGrp.rotation.z = dir * 0.62;
      const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024 * s, 0.028 * s, 2.35 * s, 8)), timberMat);
      const spearTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06 * s, 0.32 * s, 4)), steelMat);
      spearTip.position.y = 1.24 * s;
      const axeBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26 * s, 0.28 * s, 0.02 * s)), steelMat);
      axeBlade.position.set(dir * 0.14 * s, 0.96 * s, 0);
      axeBlade.rotation.z = dir * 0.18;
      const ironRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038 * s, 0.012 * s, 6, 10)), ironMat);
      ironRing.rotation.x = Math.PI * 0.5;
      ironRing.position.y = 0.82 * s;
      hGrp.add(shaft, spearTip, axeBlade, ironRing);
      g.add(hGrp);
    });
  }

  return g;
}

/** 带真实人体工学靠背弧线的欧式橡木酒馆木椅（曲线椅背顶梁 + 弧线竖靠板 + 卯榫斜腿） */
function createCurvedBackChair(THREE, tracker, { oakMat, darkOakMat, ironMat }) {
  const ch = new THREE.Group();

  // 略带圆润前缘的厚实马鞍木坐板
  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.23, -0.22);
  seatShape.lineTo(0.23, -0.22);
  seatShape.quadraticCurveTo(0.27, 0.02, 0.24, 0.21);
  seatShape.quadraticCurveTo(0, 0.25, -0.24, 0.21);
  seatShape.quadraticCurveTo(-0.27, 0.02, -0.23, -0.22);
  const seatGeo = tracker.geo(new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  seatGeo.rotateX(Math.PI * 0.5);
  const seat = new THREE.Mesh(seatGeo, oakMat);
  seat.position.y = 0.48;
  seat.castShadow = true;
  seat.receiveShadow = true;
  ch.add(seat);

  // 4 根略向外撇的锥形橡木椅腿 + H 型横撑
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.018, 0.47, 8));
  [[-0.19, -0.17, -0.06, -0.06], [0.19, -0.17, 0.06, -0.06], [-0.2, 0.17, -0.05, 0.06], [0.2, 0.17, 0.05, 0.06]].forEach(
    ([lx, lz, rz, rx]) => {
      const leg = new THREE.Mesh(legGeo, darkOakMat);
      leg.position.set(lx, 0.23, lz);
      leg.rotation.set(rx, 0, rz);
      leg.castShadow = true;
      ch.add(leg);
    }
  );
  [-0.18, 0.18].forEach((sx) => {
    const sideRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.34, 6)), darkOakMat);
    sideRail.rotation.x = Math.PI * 0.5;
    sideRail.position.set(sx, 0.18, 0);
    ch.add(sideRail);
  });
  const midRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 6)), darkOakMat);
  midRail.rotation.z = Math.PI * 0.5;
  midRail.position.set(0, 0.18, 0);
  ch.add(midRail);

  // 优雅后倾曲线两侧靠背立柱（CatmullRomCurve3 + TubeGeometry）
  [-1, 1].forEach((side) => {
    const stileCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.2, 0.47, -0.19),
      new THREE.Vector3(side * 0.215, 0.66, -0.235),
      new THREE.Vector3(side * 0.23, 0.84, -0.265),
      new THREE.Vector3(side * 0.24, 0.98, -0.275),
    ]);
    const stile = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stileCurve, 12, 0.022, 7, false)), darkOakMat);
    stile.castShadow = true;
    ch.add(stile);
  });

  // 弧线环抱式靠背顶梁（向上微拱 + 向后环抱的双曲弧线！）
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.26, 0.95, -0.255),
    new THREE.Vector3(-0.14, 1.0, -0.295),
    new THREE.Vector3(0.0, 1.02, -0.312),
    new THREE.Vector3(0.14, 1.0, -0.295),
    new THREE.Vector3(0.26, 0.95, -0.255),
  ]);
  const crestRail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(crestCurve, 16, 0.032, 8, false)), oakMat);
  crestRail.castShadow = true;
  ch.add(crestRail);

  // 中腰弧线环抱横梁
  const lumbarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 0.67, -0.228),
    new THREE.Vector3(0.0, 0.68, -0.278),
    new THREE.Vector3(0.22, 0.67, -0.228),
  ]);
  const lumbarRail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lumbarCurve, 12, 0.019, 7, false)), darkOakMat);
  ch.add(lumbarRail);

  // 3 根贴合人体腰背弧线的竖向弯曲靠背板条（Curved Back Splats）
  [-0.11, 0, 0.11].forEach((bx) => {
    const zBow = bx === 0 ? -0.024 : -0.01;
    const splatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, 0.49, -0.2 + zBow * 0.5),
      new THREE.Vector3(bx, 0.72, -0.262 + zBow),
      new THREE.Vector3(bx, 0.97, -0.285 + zBow),
    ]);
    const splat = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(splatCurve, 10, bx === 0 ? 0.022 : 0.015, 6, false)),
      oakMat
    );
    splat.scale.set(1.5, 1, 0.55);
    ch.add(splat);
  });

  // 坐下微铁加固角码
  if (ironMat) {
    const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.025, 0.03)), ironMat);
    bracket.position.set(0, 0.44, -0.18);
    ch.add(bracket);
  }

  return ch;
}

/** 构造厚橡木铁角雕花酒桌 + 4 把带靠背弧线木椅 + 桌上油灯、锡酒壶与麦酒杯 */
function createTavernTableSet(THREE, tracker, worldTex, { seed = 1, withLantern = true, withGuidebook = false } = {}) {
  const g = new THREE.Group();
  const oakMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: cloneTexSafe(tracker, THREE, worldTex?.woodPlanks?.('warm')?.map, 2, 1),
    color: 0x7a5032,
    roughness: 0.7,
    metalness: 0.04,
  }, 'walnut', { rx: 2, ry: 1, normalScale: 0.85 })));
  const darkOak = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x3e2616,
    roughness: 0.78,
    metalness: 0.05,
  }, 'walnut', { rx: 1, ry: 2, normalScale: 0.9 })));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x222832,
    roughness: 0.44,
    metalness: 0.82,
  }, 'iron', { rx: 1, ry: 1, normalScale: 0.7 })));
  const pewterMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.34, metalness: 0.8 }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.32, metalness: 0.82 }));

  // 厚实倒角拼板橡木桌面 + 4 角锻铁包角片
  const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.11, 1.18)), oakMat);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.1, 0.94)), darkOak);
  apron.position.y = 0.69;
  g.add(top, apron);

  [[-1.18, -0.56], [1.18, -0.56], [-1.18, 0.56], [1.18, 0.56]].forEach(([cx, cz]) => {
    const cornerIron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.13, 0.14)), ironMat);
    cornerIron.position.set(cx, 0.78, cz);
    g.add(cornerIron);
  });

  // 欧式栈架桌腿（Trestle A-Frames）+ 贯通楔卯下横撑
  [-0.86, 0.86].forEach((tx) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.1, 0.98)), darkOak);
    foot.position.set(tx, 0.05, 0);
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.66, 0.24)), darkOak);
    col.position.set(tx, 0.39, 0);
    col.castShadow = true;
    [-1, 1].forEach((sz) => {
      const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.42, 0.11)), darkOak);
      brace.position.set(tx, 0.25, sz * 0.25);
      brace.rotation.x = sz * 0.65;
      g.add(brace);
    });
    g.add(foot, col);
  });
  const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 0.09, 0.12)), darkOak);
  stretcher.position.y = 0.24;
  g.add(stretcher);

  // 4 把带靠背弧线的欧式橡木酒馆木椅（自然微错角度摆放，富有生活气息）
  const chairSpots = [
    { x: -0.62, z: -0.84, rotY: 0.14 },
    { x: 0.62, z: -0.86, rotY: -0.18 },
    { x: -0.64, z: 0.86, rotY: Math.PI - 0.16 },
    { x: 0.6, z: 0.84, rotY: Math.PI + 0.12 },
  ];
  chairSpots.forEach((cs) => {
    const ch = createCurvedBackChair(THREE, tracker, { oakMat, darkOakMat: darkOak, ironMat });
    ch.position.set(cs.x, 0, cs.z);
    ch.rotation.y = cs.rotY;
    g.add(ch);
  });

  // 桌上锡酒壶 + 两只铁箍木麦酒杯
  const jug = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.095, 0.28, 10)), pewterMat);
  jug.position.set(-0.55, 0.98, -0.14);
  const mug1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.055, 0.16, 10)), oakMat);
  mug1.position.set(-0.22, 0.92, 0.18);
  const mug2 = mug1.clone();
  mug2.position.set(0.46, 0.92, -0.2);
  g.add(jug, mug1, mug2);

  if (withGuidebook) {
    const book = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.28, 0.05, 0.36)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.65 }))
    );
    book.position.set(0.68, 0.87, 0.16);
    book.rotation.y = 0.28;
    const satchel = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.42, 0.34, 0.2)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.82 }))
    );
    satchel.position.set(-0.98, 0.64, 0.64);
    satchel.rotation.y = -0.35;
    g.add(book, satchel);
  }

  let lanternGlow = null;
  if (withLantern) {
    const lBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.11, 0.08, 10)), brassMat);
    lBase.position.set(0.1, 0.88, -0.02);
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: new THREE.Color(0xffb44c),
      emissiveIntensity: 2.1,
      roughness: 0.18,
    }));
    const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.068, 0.2, 10)), glassMat);
    glass.position.set(0.1, 1.02, -0.02);
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.1, 10)), brassMat);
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

  // ==========================================================================
  // 全材质安全可选链 PBR 套件（所有克隆贴图统一交 tracker.tex 管理，零泄漏）
  // ==========================================================================
  const woodFloorTex = cloneTexSafe(tracker, THREE, worldTex?.woodPlanks?.('dark')?.map, 6, 3);
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xa47c5b,
    ...(woodFloorTex ? { map: woodFloorTex } : {}),
    roughness: 0.62,
    metalness: 0.06,
  }, 'walnut', { rx: 6, ry: 3, normalScale: 0.85 })));

  const stoneTex = cloneTexSafe(tracker, THREE, worldTex?.stoneWall?.('dark'), 4, 2);
  const stoneWallMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x8e95a3,
    ...(stoneTex ? { map: stoneTex } : {}),
    roughness: 0.88,
    metalness: 0.05,
  }, 'ashlar', { rx: 4, ry: 2, normalScale: 1.15 })));

  const chimneyStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x7c8392,
    ...(stoneTex ? { map: stoneTex } : {}),
    roughness: 0.86,
    metalness: 0.05,
  }, 'cobble', { rx: 3, ry: 3, normalScale: 1.35 })));

  const dressedStoneTex = cloneTexSafe(tracker, THREE, worldTex?.stoneWall?.('porcelain'), 2, 2);
  const dressedStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xb2bac6,
    ...(dressedStoneTex ? { map: dressedStoneTex } : {}),
    roughness: 0.8,
    metalness: 0.05,
  }, 'ashlar', { rx: 2, ry: 2, normalScale: 1.05 })));

  const timberTex = cloneTexSafe(tracker, THREE, worldTex?.woodPlanks?.('dark')?.map, 1, 3);
  const timberMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x4f321f,
    ...(timberTex ? { map: timberTex } : {}),
    roughness: 0.78,
    metalness: 0.04,
  }, 'walnut', { rx: 1, ry: 3, normalScale: 0.95 })));

  const warmOakTex = cloneTexSafe(tracker, THREE, worldTex?.woodPlanks?.('warm')?.map, 2, 1);
  const warmOakMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x784d2e,
    ...(warmOakTex ? { map: warmOakTex } : {}),
    roughness: 0.68,
    metalness: 0.05,
  }, 'walnut', { rx: 2, ry: 1, normalScale: 0.85 })));

  const halfTimberTex = cloneTexSafe(tracker, THREE, worldTex?.halfTimberWall?.('#dfd3bc', '#3c2618'), 3, 1);
  const upperLoftWallMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xd9cbb4,
    ...(halfTimberTex ? { map: halfTimberTex } : {}),
    roughness: 0.84,
    metalness: 0.03,
  }, 'plaster', { rx: 3, ry: 1, normalScale: 0.7 })));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x202630,
    roughness: 0.44,
    metalness: 0.84,
  }, 'iron', { rx: 2, ry: 2, normalScale: 0.9 })));

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xc97343,
    roughness: 0.3,
    metalness: 0.86,
  }, 'iron', { rx: 2, ry: 2, normalScale: 0.55 })));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xd9ad4e,
    roughness: 0.34,
    metalness: 0.8,
  }, 'iron', { rx: 2, ry: 2, normalScale: 0.4 })));

  const heraldicShieldTex = createHeraldicShieldTex(THREE, tracker);

  // 辅助：为柱梁节点添加 45° 橡木斜撑 + 锻铁 L 型包角件与铆钉
  function addTimberKneeWithIron(parent, x, y, z, dirX, dirZ, len = 1.45) {
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, len, 0.24)), timberMat);
    brace.position.set(x + dirX * len * 0.35, y - len * 0.35, z + dirZ * len * 0.35);
    if (dirX !== 0) brace.rotation.z = dirX * 0.76;
    if (dirZ !== 0) brace.rotation.x = -dirZ * 0.76;
    brace.castShadow = true;
    parent.add(brace);

    // 锻铁包角铁件 + 双铆钉
    const gusset = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dirX !== 0 ? 0.46 : 0.28, 0.34, dirZ !== 0 ? 0.46 : 0.28)),
      ironMat
    );
    gusset.position.set(x + dirX * 0.14, y - 0.1, z + dirZ * 0.14);
    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 6, 6)), goldMat);
    rivet.position.set(x + dirX * 0.22, y - 0.12, z + dirZ * 0.14 + 0.15);
    parent.add(gusset, rivet);
  }

  /* ==========================================================================
   * 阶段 1 · 精制：开放式双层木石酒馆空间骨架、地板地毯、分段石墙、二层回廊与窗外雪景
   * ========================================================================== */

  // 1.1 厚实暖木地板（y = 0, z ∈ [-4.2, 4.8]）
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(31.6, 9.2)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.3);
  floor.receiveShadow = true;
  group.add(floor);

  // 壁炉前手工编织深红鎏金毛绒地毯（挂 tapestry PBR 法线）+ 金色流苏滚边
  const carpetTex = worldTex.royalCarpet('#6e1d24', '#eab308');
  const carpetMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    map: carpetTex,
    roughness: 0.92,
    metalness: 0.04,
  }, 'tapestry', { rx: 3, ry: 2, normalScale: 0.75, useRoughness: false })));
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

  // 门槛微融雪水湿润反光斑 + 粗麻门垫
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
  [[-13.8, 0.9, 0.1], [13.7, 0.4, -0.15]].forEach(([px, pz, rot]) => {
    const rug = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.03, 1.85)), matMeshMat);
    rug.position.set(px + (px < 0 ? -0.45 : 0.45), 0.015, pz);
    group.add(rug);
    const pd = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.1, 1.5)), puddleMat);
    pd.rotation.x = -Math.PI * 0.5;
    pd.rotation.z = rot;
    pd.position.set(px, 0.018, pz + 0.15);
    group.add(pd);
  });

  // 1.2 分段式厚石后墙（加深墙厚 0.72m 造就真正深凹窗龛！一层粗石 + 二层欧式木构白灰半木墙）
  const backZ = -3.85;
  const wallH = 8.9;
  const loftY = 4.95;
  const addBackWallBlock = (x1, x2, y1, y2, mat = stoneWallMat, depth = 0.74) => {
    const bw = x2 - x1;
    const bh = y2 - y1;
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, bh, depth)), mat);
    m.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, backZ - (depth - 0.48) * 0.5);
    m.receiveShadow = true;
    group.add(m);
  };
  // 一层厚石墙（左右镂空窗洞：左 x ∈ [-8.25, -5.35], y ∈ [1.45, 4.75]；右 x ∈ [8.35, 11.25], y ∈ [1.45, 4.75]）
  addBackWallBlock(-15.5, -8.25, 0, loftY);
  addBackWallBlock(-8.25, -5.35, 0, 1.45);
  addBackWallBlock(-8.25, -5.35, 4.75, loftY);
  addBackWallBlock(-5.35, 8.35, 0, loftY);
  addBackWallBlock(8.35, 11.25, 0, 1.45);
  addBackWallBlock(8.35, 11.25, 4.75, loftY);
  addBackWallBlock(11.25, 15.5, 0, loftY);
  // 二层欧式木构半木填充墙（突出双层边境酒馆的层次与暖意）
  addBackWallBlock(-15.5, -2.55, loftY, wallH, upperLoftWallMat, 0.58);
  addBackWallBlock(1.35, 15.5, loftY, wallH, upperLoftWallMat, 0.58);
  addBackWallBlock(-2.55, 1.35, loftY, wallH, stoneWallMat, 0.62);

  // 厚橡木雕花底部护墙板（wainscoting y = 0..1.35，带凹凸线脚木框）
  const wainscot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(30.8, 1.32, 0.14)), timberMat);
  wainscot.position.set(0, 0.66, backZ + 0.28);
  wainscot.receiveShadow = true;
  group.add(wainscot);
  const wainscotCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(30.9, 0.11, 0.22)), warmOakMat);
  wainscotCap.position.set(0, 1.34, backZ + 0.3);
  group.add(wainscotCap);

  // 左右侧山墙（z ∈ [-4.0, 2.95]，严格停在 z < 3.0 绝不遮挡摄像机！）
  [-15.35, 15.35].forEach((sx) => {
    const swLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, loftY, 7.0)), stoneWallMat);
    swLow.position.set(sx, loftY * 0.5, -0.5);
    swLow.receiveShadow = true;
    const swHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, wallH - loftY, 7.0)), upperLoftWallMat);
    swHigh.position.set(sx, loftY + (wallH - loftY) * 0.5, -0.5);
    group.add(swLow, swHigh);

    const sideWain = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.32, 6.8)), timberMat);
    sideWain.position.set(sx + (sx < 0 ? 0.28 : -0.28), 0.66, -0.5);
    group.add(sideWain);
    const endPillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, wallH, 0.56)), timberMat);
    endPillar.position.set(sx + (sx < 0 ? 0.12 : -0.12), wallH * 0.5, 2.72);
    // 前剖面收口柱锻铁包角铁带
    [0.35, 4.95, 6.85].forEach((by) => {
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.14, 0.62)), ironMat);
      collar.position.set(sx + (sx < 0 ? 0.12 : -0.12), by, 2.72);
      group.add(collar);
    });
    group.add(endPillar);
  });

  // 1.3 厚重北境原木柱梁桁架（带石柱础 + 双轴木斜撑 + 锻铁包角件与铆钉 + 二层回廊护栏）
  const pillarXs = [-14.8, -10.5, -5.25, -2.55, 1.35, 5.15, 11.4, 14.8];
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.4, 7.3, 0.44));
  pillarXs.forEach((px) => {
    // 精凿石柱础 + 锻铁底箍
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.34, 0.58)), dressedStoneMat);
    plinth.position.set(px, 0.17, backZ + 0.36);
    const baseBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.12, 0.5)), ironMat);
    baseBand.position.set(px, 0.42, backZ + 0.36);

    const post = new THREE.Mesh(postGeo, timberMat);
    post.position.set(px, 3.65, backZ + 0.36);
    post.castShadow = true;

    // 中腰二层梁承托铁箍 + 顶部桁架铁包角
    const midBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.15, 0.5)), ironMat);
    midBand.position.set(px, loftY, backZ + 0.36);
    const topBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.16, 0.52)), ironMat);
    topBand.position.set(px, 6.76, backZ + 0.36);

    group.add(plinth, baseBand, post, midBand, topBand);

    // 左右 X 轴 45° 厚橡木斜撑（带锻铁包角件）
    [-1, 1].forEach((dir) => {
      if ((px < -14 && dir < 0) || (px > 14 && dir > 0)) return;
      addTimberKneeWithIron(group, px, 6.72, backZ + 0.36, dir, 0, 1.48);
    });
    // 二层回廊托梁斜撑（沿 Z 轴向前托起二层走道）
    if (Math.abs(px + 0.6) > 1.8) {
      addTimberKneeWithIron(group, px, loftY - 0.05, backZ + 0.38, 0, 1, 1.08);
    }
  });

  // 横贯酒馆的顶主大梁 + 二层夹层主托梁（带铁包片）
  const topGirder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.2, 0.48, 0.54)), timberMat);
  topGirder.position.set(0, 6.94, backZ + 0.36);
  group.add(topGirder);

  // 二层木石边境酒馆回廊（左右两翼：左 [-15.0..-2.45]，右 [1.25..15.0]，悬挑至 z = -2.25，完全不遮挡下方拱窗与壁炉！）
  const buildMezzanineWing = (x1, x2) => {
    const w = x2 - x1;
    const cx = (x1 + x2) * 0.5;
    const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.24, 1.55)), timberMat);
    deck.position.set(cx, loftY, -2.92);
    deck.castShadow = true;
    deck.receiveShadow = true;
    const fasciaBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.08, 0.32, 0.22)), warmOakMat);
    fasciaBeam.position.set(cx, loftY, -2.18);
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.1, 0.14)), warmOakMat);
    topRail.position.set(cx, loftY + 1.02, -2.2);
    const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.08, 0.12)), timberMat);
    botRail.position.set(cx, loftY + 0.18, -2.2);
    group.add(deck, fasciaBeam, topRail, botRail);

    // 车旋木栏杆柱（Turned Balusters）+ 端点重型望柱与铁包帽
    const balGeo = tracker.geo(new THREE.CylinderGeometry(0.03, 0.036, 0.82, 8));
    const balCount = Math.max(4, Math.floor(w / 0.48));
    for (let i = 0; i <= balCount; i++) {
      const bx = x1 + (i / balCount) * w;
      const isNewel = i === 0 || i === balCount || i % 7 === 0;
      if (isNewel) {
        const nw = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 1.18, 0.16)), timberMat);
        nw.position.set(bx, loftY + 0.62, -2.2);
        const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 8, 8)), goldMat);
        cap.position.set(bx, loftY + 1.24, -2.2);
        const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.1, 0.2)), ironMat);
        strap.position.set(bx, loftY + 0.04, -2.2);
        group.add(nw, cap, strap);
      } else {
        const bal = new THREE.Mesh(balGeo, warmOakMat);
        bal.position.set(bx, loftY + 0.58, -2.2);
        group.add(bal);
      }
    }

    // 二层旅馆客房木门与暖黄廊灯（营造真实双层边境客栈生活氛围）
    const doorX = x1 < 0 ? -12.4 : 6.4;
    const loftDoorFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 2.02, 0.16)), timberMat);
    loftDoorFrame.position.set(doorX, loftY + 1.12, backZ + 0.34);
    const loftDoorLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 1.88, 0.1)), warmOakMat);
    loftDoorLeaf.position.set(doorX, loftY + 1.08, backZ + 0.38);
    const doorStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.09, 0.12)), ironMat);
    doorStrap.position.set(doorX, loftY + 1.45, backZ + 0.4);
    const doorGlow = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.42, 0.48)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xffedd5,
        emissive: 0xffb347,
        emissiveIntensity: 1.45,
        roughness: 0.25,
      }))
    );
    doorGlow.position.set(doorX, loftY + 1.56, backZ + 0.45);
    group.add(loftDoorFrame, loftDoorLeaf, doorStrap, doorGlow);
  };
  buildMezzanineWing(-15.0, -2.45);
  buildMezzanineWing(1.25, 15.0);

  // 右后角直通二层客房回廊的厚橡木铁艺角梯（位于 x ∈ [11.8, 14.9], z ∈ [-3.5, -1.75]，100% 避让右侧拱窗与前线大门！）
  const stairGroup = new THREE.Group();
  const stairSteps = 12;
  for (let s = 0; s < stairSteps; s++) {
    const frac = s / stairSteps;
    const sx = 11.95 + frac * 2.65;
    const sy = 0.22 + frac * (loftY - 0.35);
    const tread = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.08, 1.08)), warmOakMat);
    tread.position.set(sx, sy, -2.92);
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairGroup.add(tread);
  }
  const stringerLen = Math.hypot(2.9, loftY - 0.1);
  const stringerAng = Math.atan2(loftY - 0.1, 2.9);
  [-2.42, -3.42].forEach((sz) => {
    const stringer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stringerLen, 0.26, 0.1)), timberMat);
    stringer.position.set(13.25, loftY * 0.48, sz);
    stringer.rotation.z = stringerAng;
    stairGroup.add(stringer);
  });
  const stairHandrail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stringerLen, 0.09, 0.11)), warmOakMat);
  stairHandrail.position.set(13.25, loftY * 0.48 + 0.96, -2.42);
  stairHandrail.rotation.z = stringerAng;
  const stairNewel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 1.25, 0.18)), timberMat);
  stairNewel.position.set(11.86, 0.62, -2.42);
  const stairNewelCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.1, 8, 8)), goldMat);
  stairNewelCap.position.set(11.86, 1.3, -2.42);
  stairGroup.add(stairHandrail, stairNewel, stairNewelCap);
  group.add(stairGroup);

  // 顶部人字重型木桁架（横贯主梁 + 中柱 + 人字斜撑 + 锻铁包角铁板与铆钉，严格止于 z <= 2.2 绝不遮挡视角）
  const trussXs = [-11.5, -4.2, 4.8, 11.8];
  trussXs.forEach((tx) => {
    const crossBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.4, 0.44, 6.4)), timberMat);
    crossBeam.position.set(tx, 6.86, -0.82);
    crossBeam.castShadow = true;
    group.add(crossBeam);

    // 桁架节点大型锻铁包角件
    const centerStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.52, 0.56)), ironMat);
    centerStrap.position.set(tx, 6.86, -1.2);
    const frontStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.5, 0.36)), ironMat);
    frontStrap.position.set(tx, 6.86, 1.98);
    group.add(centerStrap, frontStrap);

    const kingPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.3, 1.95, 0.3)), timberMat);
    kingPost.position.set(tx, 7.9, -1.2);
    group.add(kingPost);

    [-1, 1].forEach((s) => {
      const rafter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.32, 4.25)), timberMat);
      rafter.position.set(tx, 7.76, -1.2 + s * 1.48);
      rafter.rotation.x = s * 0.46;
      const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 1.35, 0.2)), timberMat);
      strut.position.set(tx, 7.36, -1.2 + s * 0.72);
      strut.rotation.x = s * 0.72;
      group.add(rafter, strut);
    });
  });

  // 纵贯全厅的屋顶纵檩木（Purlins）+ 暗暖木板坡顶背板
  [-2.6, 0.15].forEach((pz) => {
    const purlin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.2, 0.24, 0.24)), timberMat);
    purlin.position.set(0, 7.82, pz);
    group.add(purlin);
  });
  const roofMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x2b1c12,
    roughness: 0.9,
  }, 'walnut', { rx: 6, ry: 2, normalScale: 0.7, useRoughness: false })));
  const roofBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(31.6, 6.8)), roofMat);
  roofBack.position.set(0, 8.32, -1.2);
  roofBack.rotation.x = Math.PI * 0.5 + 0.24;
  group.add(roofBack);

  // 1.4 窗外立体暴雪极北远景（z = -5.5..-16.5，告别粗糙四棱锥！连续阿尔卑斯雪岭 + 覆雪松林 + 真实飘飞窗外雪花）
  const exteriorGroup = new THREE.Group();
  const extSkyMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x0c1b3a }));
  const extBackdrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(42, 18)), extSkyMat);
  extBackdrop.position.set(0, 5.4, -15.5);
  exteriorGroup.add(extBackdrop);

  // 窗外连续月光覆雪山脊（高细分平滑自然山脊 + 坡度雪面顶点色）
  const extRidgeGeo = tracker.geo(new THREE.PlaneGeometry(42, 12, 72, 14));
  extRidgeGeo.rotateX(-Math.PI * 0.5);
  const erPos = extRidgeGeo.attributes.position;
  for (let i = 0; i < erPos.count; i++) {
    const lx = erPos.getX(i);
    const lz = erPos.getZ(i);
    const zt = (lz + 6) / 12;
    const prof = Math.sin(Math.max(0, Math.min(1, zt)) * Math.PI);
    const p1 = Math.exp(-Math.pow((lx + 9.2) / 5.2, 2)) * 5.8;
    const p2 = Math.exp(-Math.pow((lx + 3.6) / 4.8, 2)) * 6.5;
    const p3 = Math.exp(-Math.pow((lx - 8.2) / 5.4, 2)) * 6.2;
    const p4 = Math.exp(-Math.pow((lx - 13.8) / 4.6, 2)) * 5.1;
    const ridgeNoise = (1.0 - Math.abs(Math.sin(lx * 0.22 + lz * 0.14))) * 1.9 + Math.cos(lx * 0.55) * 0.45;
    erPos.setY(i, Math.max(-0.5, (Math.max(p1, p2, p3, p4) + ridgeNoise) * prof));
  }
  extRidgeGeo.computeVertexNormals();
  const erNorm = extRidgeGeo.attributes.normal;
  const erCols = new Float32Array(erPos.count * 3);
  const cNightRock = new THREE.Color(0x162b52);
  const cNightSnow = new THREE.Color(0x9ec5eb);
  const cTmp = new THREE.Color();
  for (let i = 0; i < erPos.count; i++) {
    const ny = Math.max(0, Math.min(1, erNorm.getY(i)));
    const ly = erPos.getY(i);
    const snowF = Math.max(0, Math.min(1, (ny - 0.55) * 2.1 + (ly > 3.2 ? 0.35 : 0)));
    cTmp.copy(cNightRock).lerp(cNightSnow, snowF);
    erCols[i * 3] = cTmp.r;
    erCols[i * 3 + 1] = cTmp.g;
    erCols[i * 3 + 2] = cTmp.b;
  }
  extRidgeGeo.setAttribute('color', new THREE.BufferAttribute(erCols, 3));
  const extRidgeMat = tracker.mat(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const extRidgeMesh = new THREE.Mesh(extRidgeGeo, extRidgeMat);
  extRidgeMesh.position.set(0, 0.2, -12.2);
  exteriorGroup.add(extRidgeMesh);

  // 窗外厚雪坡地（透窗可见雪白地平线）
  const extSnowSlope = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(36, 9)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x7da4cf }))
  );
  extSnowSlope.rotation.x = -Math.PI * 0.5 + 0.18;
  extSnowSlope.position.set(0, 0.45, -7.8);
  exteriorGroup.add(extSnowSlope);

  // 窗外雪夜月晕
  const moonHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xbde0fe,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  moonHalo.position.set(-7.6, 5.4, -14.2);
  moonHalo.scale.set(5.2, 5.2, 1);
  exteriorGroup.add(moonHalo);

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

  // 窗外实时斜飘 3D 暴雪粒子（透过深凹铅条冰霜窗清晰可见飘雪动态！）
  const EXT_SNOW_CNT = 120;
  const extSnowPos = new Float32Array(EXT_SNOW_CNT * 3);
  const extSnowMeta = [];
  for (let i = 0; i < EXT_SNOW_CNT; i++) {
    const isRight = i >= EXT_SNOW_CNT * 0.5;
    const baseX = isRight ? 9.8 : -6.8;
    const x = baseX + (Math.random() - 0.5) * 6.5;
    const y = 0.8 + Math.random() * 5.6;
    const z = -5.0 - Math.random() * 6.0;
    extSnowMeta.push({ baseX, x, y, z, vx: 1.4 + Math.random() * 1.8, vy: -1.1 - Math.random() * 1.1 });
  }
  const extSnowGeo = tracker.geo(new THREE.BufferGeometry());
  extSnowGeo.setAttribute('position', new THREE.BufferAttribute(extSnowPos, 3));
  const extSnowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xe6f5ff,
    size: 0.32,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  }));
  const extSnowPoints = new THREE.Points(extSnowGeo, extSnowMat);
  exteriorGroup.add(extSnowPoints);
  group.add(exteriorGroup);

  /* ==========================================================================
   * 阶段 2 · 再精细化：粗犷立体石拱大壁炉（含铜锅挂钩）、深凹 3D 铅条冰霜拱窗、
   *                    鹿角纹章盾饰、锻铁车轮吊灯、雕花橡木吧台与弧背木桌椅
   * ========================================================================== */

  // 2.1 粗犷石砌大壁炉（x = -0.6, z = -3.22，升级 11 块立体楔形石拱券 + 锻铁吊臂铜锅挂钩 + 鹿角纹章盾饰）
  const hearthX = -0.6;
  const hearthZ = -3.22;
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(hearthX, 0, hearthZ);

  if (typeof H.createContactShadowDecal === 'function') {
    const hearthShadow = H.createContactShadowDecal(tracker, { w: 4.8, d: 2.3, opacity: 0.42, y: 0.01 });
    hearthShadow.position.set(hearthX, 0.01, hearthZ + 0.35);
    group.add(hearthShadow);
  }

  // 保留原火焰核心与 stoke() 动态控制器，微调尺寸嵌于深石拱炉膛内
  const fireplace = H.createFireplace(tracker, { width: 2.95, height: 2.35, color: 0x6f7682 });
  hearthGroup.add(fireplace.group);

  // 扩容粗石双阶炉台基座（石阶宽台 + 前沿斜角压边石）
  const hearthPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.25, 0.24, 1.65)), chimneyStoneMat);
  hearthPad.position.set(0, 0.12, 0.28);
  hearthPad.receiveShadow = true;
  const hearthPadTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.36, 0.08, 1.72)), dressedStoneMat);
  hearthPadTrim.position.set(0, 0.25, 0.28);
  hearthGroup.add(hearthPad, hearthPadTrim);

  // 左右粗石堆砌壁炉立墩 + 外凸不规则粗凿隅石（Quoins）+ 雕刻石托座（Corbels）
  [-1.36, 1.36].forEach((jx) => {
    const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 2.38, 1.12)), chimneyStoneMat);
    jamb.position.set(jx, 1.38, 0.08);
    jamb.castShadow = true;
    jamb.receiveShadow = true;
    hearthGroup.add(jamb);
    for (let r = 0; r < 5; r++) {
      const q = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(r % 2 === 0 ? 0.88 : 0.78, 0.32, r % 2 === 0 ? 1.24 : 1.18)),
        r % 2 === 0 ? dressedStoneMat : chimneyStoneMat
      );
      q.position.set(jx, 0.46 + r * 0.44, 0.1);
      hearthGroup.add(q);
    }
    // 承托厚焦木壁炉架的雕刻石托座
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.36, 0.56)), dressedStoneMat);
    corbel.position.set(jx, 2.42, 0.48);
    hearthGroup.add(corbel);
  });

  // 立体石拱券壁炉口（11 块放射状楔形拱石 Voussoirs + 突出大拱顶锁石 Keystone）
  const archSpanR = 0.98;
  const archSpringY = 1.28;
  const archVoussoirs = 11;
  const archDTheta = Math.PI / archVoussoirs;
  for (let i = 0; i < archVoussoirs; i++) {
    const ang = (i + 0.5) * archDTheta;
    const isKey = i === Math.floor(archVoussoirs / 2);
    const vLen = isKey ? 0.48 : 0.36 + (i % 2 === 0 ? 0.04 : 0);
    const vW = 2 * (archSpanR + 0.18) * Math.sin(archDTheta * 0.5) * (isKey ? 1.14 : 1.04);
    const vD = isKey ? 0.52 : 0.42;
    const vx = Math.cos(ang) * (archSpanR + 0.17 + (isKey ? 0.04 : 0));
    const vy = archSpringY + Math.sin(ang) * (archSpanR + 0.17 + (isKey ? 0.04 : 0));
    const vBlock = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(vLen, vW, vD)),
      isKey || i % 2 === 0 ? dressedStoneMat : chimneyStoneMat
    );
    vBlock.position.set(vx, vy, 0.42);
    vBlock.rotation.z = ang;
    vBlock.castShadow = true;
    hearthGroup.add(vBlock);
  }
  // 拱肩砌石填充眉墙（平滑承接至壁炉架）
  const archSpandrelShape = new THREE.Shape();
  archSpandrelShape.moveTo(-1.32, 0);
  archSpandrelShape.lineTo(-1.32, 1.32);
  archSpandrelShape.lineTo(1.32, 1.32);
  archSpandrelShape.lineTo(1.32, 0);
  archSpandrelShape.lineTo(archSpanR, 0);
  archSpandrelShape.absarc(0, 0, archSpanR, 0, Math.PI, false);
  archSpandrelShape.lineTo(-1.32, 0);
  const archSpandrelGeo = tracker.geo(new THREE.ExtrudeGeometry(archSpandrelShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 18,
  }));
  const archSpandrel = new THREE.Mesh(archSpandrelGeo, chimneyStoneMat);
  archSpandrel.position.set(0, archSpringY, 0.22);
  hearthGroup.add(archSpandrel);

  // 炉膛内锻铁旋转吊臂 + 齿条挂钩 + 悬挂红铜炖锅（随添柴火势与寒风微微晃动！）
  const hearthCraneGroup = new THREE.Group();
  hearthCraneGroup.position.set(-0.92, 1.62, 0.06);
  const cranePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.92, 8)), ironMat);
  cranePost.position.y = -0.35;
  const craneArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.045, 0.04)), ironMat);
  craneArm.position.set(0.52, 0.04, 0);
  const craneBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.035, 0.035)), ironMat);
  craneBrace.position.set(0.32, -0.22, 0);
  craneBrace.rotation.z = 0.65;
  hearthCraneGroup.add(cranePost, craneArm, craneBrace);

  // 吊锅挂钩摆动枢轴
  const hearthPotPivot = new THREE.Group();
  hearthPotPivot.position.set(0.86, 0.02, 0);
  const trammelBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.42, 0.024)), ironMat);
  trammelBar.position.y = -0.21;
  const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.014, 6, 12)), ironMat);
  hookRing.position.y = -0.45;
  const potBail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.016, 6, 16, Math.PI)), ironMat);
  potBail.position.y = -0.66;
  const hangingPot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.27, 16, 12)), copperMat);
  hangingPot.scale.set(1.08, 0.82, 1.08);
  hangingPot.position.y = -0.78;
  const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.024, 8, 16)), copperMat);
  potRim.rotation.x = Math.PI * 0.5;
  potRim.position.y = -0.6;
  const potLid = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.23, 0.1, 14)), copperMat);
  potLid.position.y = -0.55;
  hearthPotPivot.add(trammelBar, hookRing, potBail, hangingPot, potRim, potLid);
  hearthCraneGroup.add(hearthPotPivot);
  hearthGroup.add(hearthCraneGroup);

  // 拔高至屋顶的粗石渐收烟囱胸墙 + 熟铁箍带 + 粗厚焦木壁炉架（mantel）
  const chimneyLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.38, 2.25, 1.15)), chimneyStoneMat);
  chimneyLower.position.set(0, 3.85, -0.04);
  chimneyLower.castShadow = true;
  const chimneyUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 3.7, 0.96)), chimneyStoneMat);
  chimneyUpper.position.set(0, 6.72, -0.1);
  hearthGroup.add(chimneyLower, chimneyUpper);

  [2.78, 4.92].forEach((by, idx) => {
    const band = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(idx === 0 ? 3.52 : 2.64, 0.13, 1.24)),
      ironMat
    );
    band.position.set(0, by, -0.03);
    hearthGroup.add(band);
  });

  const woodMantel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.02, 0.24, 1.18)), timberMat);
  woodMantel.position.set(0, 2.68, 0.14);
  woodMantel.castShadow = true;
  [-1.92, 1.92].forEach((mx) => {
    const mStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.28, 1.22)), ironMat);
    mStrap.position.set(mx, 2.68, 0.14);
    hearthGroup.add(mStrap);
  });
  hearthGroup.add(woodMantel);

  // 烟囱胸墙正中央：宏伟北境鹿角纹章盾饰（鸢形雕盾 + 交叉战戟 + 曲线分叉大鹿角）
  const mainCrest = createAntlerHeraldicCrest(THREE, tracker, {
    shieldTex: heraldicShieldTex,
    ironMat,
    goldMat,
    timberMat,
    scale: 1.05,
    withHalberds: true,
  });
  mainCrest.position.set(0, 3.92, 0.56);
  hearthGroup.add(mainCrest);

  // 左右石墙柱配套鹿角纹章盾饰（呼应大厅双侧北境豪族防哨风骨）
  [[-10.5, 3.72], [11.4, 3.72]].forEach(([cx, cy]) => {
    const sideCrest = createAntlerHeraldicCrest(THREE, tracker, {
      shieldTex: heraldicShieldTex,
      ironMat,
      goldMat,
      timberMat,
      scale: 0.66,
      withHalberds: false,
    });
    sideCrest.position.set(cx, cy, backZ + 0.58);
    group.add(sideCrest);
  });

  // 炉膛内炽热余烬炭床 + 熟铁护火栅栏
  const emberBedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b1208,
    emissive: new THREE.Color(0xff5a18),
    emissiveIntensity: 2.2,
    roughness: 0.9,
  }));
  const emberBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.16, 0.65)), emberBedMat);
  emberBed.position.set(0, 0.22, 0.04);
  hearthGroup.add(emberBed);

  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 6)), ironMat);
    bar.position.set(i * 0.26, 0.48, 0.46);
    hearthGroup.add(bar);
  }
  const grateRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.82, 0.045, 0.045)), ironMat);
  grateRail.position.set(0, 0.67, 0.46);
  hearthGroup.add(grateRail);

  // 壁炉台架上的暖心生活道具：陶瓷盐罐、铜水壶、风干腊肉与香草束
  const ceramicMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.42 }));
  const saltJar1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 10)), ceramicMat);
  saltJar1.position.set(-1.38, 2.92, 0.26);
  const saltJar2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.09, 0.19, 10)), ceramicMat);
  saltJar2.position.set(-1.1, 2.89, 0.32);
  const kettle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 12, 10)), copperMat);
  kettle.scale.set(1.05, 0.86, 1.05);
  kettle.position.set(1.22, 2.93, 0.26);
  const kettleHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 6, 14, Math.PI)), ironMat);
  kettleHandle.position.set(1.22, 3.04, 0.26);
  hearthGroup.add(saltJar1, saltJar2, kettle, kettleHandle);

  const curedMeatMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7c2d23, roughness: 0.66 }));
  const herbMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b5c34, roughness: 0.9 }));
  [-1.52, -1.24].forEach((mx, i) => {
    const sausage = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.06, 0.28, 5, 8)), curedMeatMat);
    sausage.position.set(mx, 2.26 - i * 0.06, 0.56);
    hearthGroup.add(sausage);
  });
  [1.24, 1.5].forEach((hx, i) => {
    const herb = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.34, 6)), herbMat);
    herb.rotation.x = Math.PI;
    herb.position.set(hx, 2.28 - i * 0.05, 0.56);
    hearthGroup.add(herb);
  });

  // 壁炉右侧干松木柴垛 + 熟铁火钳架
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x563722,
    roughness: 0.9,
  }, 'walnut', { rx: 1, ry: 2, normalScale: 0.85 })));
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
  const pokerStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.18, 0.06, 10)), ironMat);
  pokerStand.position.set(-2.32, 0.03, 0.46);
  const pokerRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.08, 6)), ironMat);
  pokerRod.position.set(-2.32, 0.56, 0.46);
  const tongsRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.96, 6)), ironMat);
  tongsRod.position.set(-2.22, 0.5, 0.48);
  tongsRod.rotation.z = -0.09;
  hearthGroup.add(pokerStand, pokerRod, tongsRod);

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

  const hearthGlowMat = createHearthRadianceMat(THREE, tracker);
  const hearthGlowPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.6, 4.2)), hearthGlowMat);
  hearthGlowPlane.position.set(0, 1.35, 0.62);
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
  kettleSteam.position.set(1.22, 3.3, 0.26);
  kettleSteam.scale.set(0.55, 0.72, 1);
  hearthGroup.add(kettleSteam);

  const hearthWarmFill = new THREE.PointLight(0xff842b, 4.2, 22, 1.45);
  hearthWarmFill.position.set(0, 1.75, 1.65);
  hearthGroup.add(hearthWarmFill);
  group.add(hearthGroup);

  // 2.2 真 3D 铅条深凹寒夜冰霜拱窗（x = -6.8 & x = 9.8，深石窗龛 + 石拱券 + 立体菱形铅条格栅 + 透出窗外雪景！）
  const frostWindowMats = [];
  let leftCasementPivot = null;
  const leadCameMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x262d38,
    roughness: 0.42,
    metalness: 0.78,
  }, 'iron', { rx: 1, ry: 1, normalScale: 0.65 })));
  const frostLedgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdff2ff,
    roughness: 0.48,
    metalness: 0.06,
  }));

  /** 为任意宽×高矩形玻璃扇铺设真实 3D 菱形交叉铅条格栅（Lead Cames） */
  function addLeadedDiamondGrid(parent, cx, cy, w, h, zOff) {
    const cameThick = 0.018;
    const cameDepth = 0.032;
    const pitch = 0.42;
    const diagSpan = Math.hypot(w, h);
    const clipX = w * 0.5;
    const clipY = h * 0.5;
    // 沿 ±45° 精确截断在窗框矩形内，生成零穿帮立体铅条
    [-1, 1].forEach((slope) => {
      for (let d = -(w + h) * 0.5; d <= (w + h) * 0.5; d += pitch) {
        // 线方程：y = slope * x + d
        const pts = [];
        // 与 x = ±clipX 相交
        [-clipX, clipX].forEach((xEdge) => {
          const yVal = slope * xEdge + d;
          if (yVal >= -clipY - 1e-4 && yVal <= clipY + 1e-4) pts.push([xEdge, yVal]);
        });
        // 与 y = ±clipY 相交
        [-clipY, clipY].forEach((yEdge) => {
          const xVal = (yEdge - d) / slope;
          if (xVal > -clipX + 1e-4 && xVal < clipX - 1e-4) pts.push([xVal, yEdge]);
        });
        if (pts.length < 2) continue;
        const [x0, y0] = pts[0];
        const [x1, y1] = pts[1];
        const segLen = Math.hypot(x1 - x0, y1 - y0);
        if (!Number.isFinite(segLen) || segLen < 0.08 || segLen > diagSpan + 0.1) continue;
        const mx = cx + (x0 + x1) * 0.5;
        const my = cy + (y0 + y1) * 0.5;
        const ang = Math.atan2(y1 - y0, x1 - x0);
        const came = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segLen, cameThick, cameDepth)), leadCameMat);
        came.position.set(mx, my, zOff);
        came.rotation.z = ang;
        parent.add(came);
      }
    });
  }

  const buildBlizzardWindow = (wx, seed, isLeft) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 3.1, backZ + 0.16);

    // 深凹石砌窗龛内壁（reveal depth = 0.82m 贯穿厚堡墙，造就建筑纵深阴影！）
    const revealDepth = 0.84;
    const revL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 3.44, revealDepth)), dressedStoneMat);
    revL.position.set(-1.48, 0, -0.18);
    const revR = revL.clone();
    revR.position.x = 1.48;
    const revTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.24, revealDepth)), dressedStoneMat);
    revTop.position.set(0, 1.66, -0.18);
    // 室内外贯通的厚重深石窗台 + 橡木内窗台板 + 窗台边缘结霜薄雪线
    const stoneSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.42, 0.22, 0.94)), dressedStoneMat);
    stoneSill.position.set(0, -1.72, -0.1);
    const oakSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.3, 0.12, 0.52)), warmOakMat);
    oakSill.position.set(0, -1.58, 0.18);
    const sillFrost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.055, 0.16)), frostLedgeMat);
    sillFrost.position.set(0, -1.52, -0.16);
    wg.add(revL, revR, revTop, stoneSill, oakSill, sillFrost);

    // 窗顶 9 块立体放射状石拱券（Voussoirs + 锁石）衬托深凹拱窗轮廓
    const wVous = 9;
    const wDTheta = Math.PI / wVous;
    for (let i = 0; i < wVous; i++) {
      const a = (i + 0.5) * wDTheta;
      const isKey = i === Math.floor(wVous / 2);
      const rMid = 1.52;
      const vw = 2 * rMid * Math.sin(wDTheta * 0.5) * 1.04;
      const vStone = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(isKey ? 0.34 : 0.26, vw, isKey ? 0.34 : 0.26)),
        isKey || i % 2 === 0 ? dressedStoneMat : chimneyStoneMat
      );
      vStone.position.set(Math.cos(a) * rMid, 1.02 + Math.sin(a) * 0.72, 0.22);
      vStone.rotation.z = a;
      wg.add(vStone);
    }

    // 内缩深凹处的寒夜冰霜玻璃（坐落于 z = -0.34，距室内墙面深凹 0.55m！）
    const glassZ = -0.34;
    const glassMat = createFrostedBlizzardWindowMat(THREE, tracker, seed);
    frostWindowMats.push(glassMat);

    // 深窗外侧厚木窗框
    const innerFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 3.24, 0.12)), timberMat);
    innerFrameL.position.set(-1.38, 0, glassZ + 0.04);
    const innerFrameR = innerFrameL.clone();
    innerFrameR.position.x = 1.38;
    const innerFrameT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.86, 0.12, 0.12)), timberMat);
    innerFrameT.position.set(0, 1.56, glassZ + 0.04);
    wg.add(innerFrameL, innerFrameR, innerFrameT);

    if (isLeft) {
      // 右半固定 3D 铅条窗扇
      const rightPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.36, 3.1)), glassMat);
      rightPane.position.set(0.68, 0, glassZ);
      wg.add(rightPane);
      addLeadedDiamondGrid(wg, 0.68, 0, 1.32, 3.04, glassZ + 0.03);
      [-0.78, 0.12, 0.92].forEach((hy) => {
        const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.075, 0.1)), timberMat);
        bar.position.set(0.69, hy, glassZ + 0.05);
        wg.add(bar);
      });

      // 左半可旋转 3D 铅条窗扇（含全套立体菱形铅条格、锻铁铰链与窗栓，[E] 交互随暴雪推开！）
      const pivot = new THREE.Group();
      pivot.position.set(-1.36, 0, glassZ + 0.04);
      const sashGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.36, 3.1)), glassMat);
      sashGlass.position.set(0.68, 0, -0.02);
      const sashV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 3.14, 0.1)), timberMat);
      sashV.position.set(1.34, 0, 0.02);
      const sashSideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 3.14, 0.1)), timberMat);
      sashSideL.position.set(0.02, 0, 0.02);
      [-0.78, 0.12, 0.92].forEach((hy) => {
        const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.075, 0.1)), timberMat);
        hBar.position.set(0.68, hy, 0.02);
        pivot.add(hBar);
      });
      addLeadedDiamondGrid(pivot, 0.68, 0, 1.28, 3.04, 0.01);
      // 锻铁窗栓与上下铁合页
      const latch = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.08, 0.14)), ironMat);
      latch.position.set(1.28, -0.18, 0.08);
      [-1.05, 1.05].forEach((hy) => {
        const hinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.06, 0.05)), ironMat);
        hinge.position.set(0.12, hy, 0.06);
        pivot.add(hinge);
      });
      pivot.add(sashGlass, sashV, sashSideL, latch);
      wg.add(pivot);
      leftCasementPivot = pivot;
    } else {
      const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.74, 3.1)), glassMat);
      pane.position.set(0, 0, glassZ);
      wg.add(pane);
      addLeadedDiamondGrid(wg, -0.68, 0, 1.3, 3.04, glassZ + 0.03);
      addLeadedDiamondGrid(wg, 0.68, 0, 1.3, 3.04, glassZ + 0.03);
      const vBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 3.16, 0.12)), timberMat);
      vBar.position.z = glassZ + 0.05;
      wg.add(vBar);
      [-0.78, 0.12, 0.92].forEach((hy) => {
        const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.76, 0.075, 0.1)), timberMat);
        hBar.position.set(0, hy, glassZ + 0.05);
        wg.add(hBar);
      });
    }

    // 窗外斜射进室内的极北冷蓝微光束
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

    const winLight = new THREE.PointLight(0x7cc8ff, 1.35, 8.5, 1.8);
    winLight.position.set(0, 0.1, 0.8);
    wg.add(winLight);

    // 窗台冬青松枝与红果生活小景
    const hollyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e4d34, roughness: 0.86 }));
    const berryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc82333, roughness: 0.45 }));
    const sprig = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.08, 0.16)), hollyMat);
    sprig.position.set(isLeft ? 0.65 : -0.65, -1.48, 0.28);
    wg.add(sprig);
    [-0.24, 0, 0.24].forEach((bx) => {
      const berry = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 7, 7)), berryMat);
      berry.position.set((isLeft ? 0.65 : -0.65) + bx, -1.44, 0.34);
      wg.add(berry);
    });

    group.add(wg);
    return { shaft: coldShaft, light: winLight };
  };

  const leftWinRig = buildBlizzardWindow(-6.8, 0.0, true);
  const rightWinRig = buildBlizzardWindow(9.8, 3.7, false);

  // 2.3 赫兰北境布防作战图 + 立体战术小旗 + 下方战情案几 + 3D 全息推演装置（x = -4.0, z = -3.45）
  const mapGroup = new THREE.Group();
  mapGroup.position.set(-4.0, 2.75, backZ + 0.35);

  const mapTex = createHulanTacticalMapTex(THREE, tracker);
  const mapMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mapTex,
    emissive: new THREE.Color(0x1f3554),
    emissiveIntensity: 0.12,
    roughness: 0.72,
  }));
  const mapFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 1.88, 0.12)), timberMat);
  const mapBoard = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.5, 1.66)), mapMat);
  mapBoard.position.z = 0.068;
  mapGroup.add(mapFrame, mapBoard);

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
    { x: -0.68, y: -0.26, col: 0xf59e0b },
    { x: -0.04, y: 0.09, col: 0x38bdf8 },
    { x: 0.36, y: 0.35, col: 0x818cf8 },
    { x: 0.78, y: -0.02, col: 0xef4444 },
    { x: -0.35, y: 0.22, col: 0x22d3ee },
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

  // 2.4 雕花橡木长吧台 + 三层酒架 + 热气腾腾炖肉大铜锅 + 雕脚吧台凳（x = 6.4, z = -2.1）
  const barGroup = new THREE.Group();
  barGroup.position.set(6.4, 0, -2.1);

  if (typeof H.createContactShadowDecal === 'function') {
    const barShadow = H.createContactShadowDecal(tracker, { w: 6.0, d: 1.85, opacity: 0.4, y: 0.01 });
    barShadow.position.set(6.4, 0.01, -1.55);
    group.add(barShadow);
  }

  // 雕花橡木主柜体 + 底部踢脚线 + 4 组浮雕拱形雕花护板 + 槽柱与雕木托座
  const barCounter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.22, 1.06, 0.86)), timberMat);
  barCounter.position.set(0, 0.53, 0.52);
  barCounter.castShadow = true;
  barCounter.receiveShadow = true;
  const barPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.36, 0.14, 0.96)), timberMat);
  barPlinth.position.set(0, 0.07, 0.52);
  const barTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.54, 0.12, 1.12)), warmOakMat);
  barTop.position.set(0, 1.12, 0.54);
  barTop.castShadow = true;
  const barTopRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.055, 1.16)), timberMat);
  barTopRim.position.set(0, 1.05, 0.54);
  barGroup.add(barCounter, barPlinth, barTop, barTopRim);

  // 吧台正面 5 根雕花竖壁柱、卷草托座与 4 块凹嵌雕花拱框护板
  for (let p = 0; p < 5; p++) {
    const px = -2.42 + p * 1.21;
    const pilaster = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.92, 0.1)), warmOakMat);
    pilaster.position.set(px, 0.56, 0.96);
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.24, 0.2)), warmOakMat);
    corbel.position.set(px, 0.92, 1.0);
    const ironTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.08, 0.12)), ironMat);
    ironTrim.position.set(px, 0.2, 0.97);
    barGroup.add(pilaster, corbel, ironTrim);

    if (p < 4) {
      const panelCx = px + 0.605;
      const recessed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.68, 0.05)), warmOakMat);
      recessed.position.set(panelCx, 0.56, 0.96);
      const archMolding = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.32, 0.026, 6, 16, Math.PI)),
        timberMat
      );
      archMolding.position.set(panelCx, 0.54, 0.99);
      const rosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.09, 0.035, 8)), goldMat);
      rosette.rotation.x = Math.PI * 0.5;
      rosette.position.set(panelCx, 0.52, 0.995);
      barGroup.add(recessed, archMolding, rosette);
    }
  }

  // 黄铜脚踏横杆 + 4 个曲臂托架
  const footRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 5.26, 10)), goldMat);
  footRail.rotation.z = Math.PI * 0.5;
  footRail.position.set(0, 0.22, 1.12);
  barGroup.add(footRail);
  [-2.2, -0.75, 0.75, 2.2].forEach((fx) => {
    const brk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.05, 0.22)), goldMat);
    brk.position.set(fx, 0.22, 1.02);
    const flg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.05, 0.22, 8)), goldMat);
    flg.position.set(fx, 0.11, 1.12);
    barGroup.add(brk, flg);
  });

  // 背后雕花三层酒架墙 + 琥珀红酒瓶矩阵 + 倾斜橡木麦酒桶
  const rackBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.65, 3.32, 0.42)), timberMat);
  rackBack.position.set(-0.1, 1.66, -1.28);
  const rackCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.92, 0.18, 0.54)), warmOakMat);
  rackCrown.position.set(-0.1, 3.36, -1.24);
  barGroup.add(rackBack, rackCrown);

  const bottleColors = [0x991b1b, 0xb45309, 0x166534, 0xd97706, 0x7c2d12];
  const bottleGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.068, 0.34, 10));
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = 1.18 + shelf * 0.68;
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.38, 0.07, 0.38)), warmOakMat);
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

  [-1.95, 1.78].forEach((bx) => {
    const keg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.36, 0.88, 16)), warmOakMat);
    keg.rotation.x = Math.PI * 0.5;
    keg.position.set(bx, 1.56, -0.82);
    [-0.54, -1.08].forEach((hz) => {
      const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.365, 0.022, 6, 18)), ironMat);
      hoop.position.set(bx, 1.56, hz);
      barGroup.add(hoop);
    });
    const tap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6)), goldMat);
    tap.rotation.x = Math.PI * 0.5;
    tap.position.set(bx, 1.48, -0.32);
    barGroup.add(keg, tap);
  });

  // 吧台热气腾腾的铸铁炖肉大铜锅 + 暖红热香料酒铜壶
  const stoveBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.52, 0.26, 14)), ironMat);
  stoveBase.position.set(-0.62, 1.28, 0.48);
  const cauldron = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.42, 16, 12)), copperMat);
  cauldron.scale.set(1.05, 0.84, 1.05);
  cauldron.position.set(-0.62, 1.52, 0.48);
  const stewSurfaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd96b27,
    emissive: new THREE.Color(0xc2410c),
    emissiveIntensity: 0.72,
    roughness: 0.2,
  }));
  const stewTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.36, 18)), stewSurfaceMat);
  stewTop.rotation.x = -Math.PI * 0.5;
  stewTop.position.set(-0.62, 1.76, 0.48);
  const ladle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.02, 0.54, 6)), warmOakMat);
  ladle.position.set(-0.46, 1.9, 0.52);
  ladle.rotation.z = -0.38;
  barGroup.add(stoveBase, cauldron, stewTop, ladle);

  const mulledPitcher = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.16, 0.36, 12)), copperMat);
  mulledPitcher.position.set(0.22, 1.36, 0.44);
  barGroup.add(mulledPitcher);

  const spicedWineLiquidMats = [];
  for (let m = 0; m < 4; m++) {
    const mx = 0.65 + m * 0.34;
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.058, 0.18, 10)), warmOakMat);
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

  const board = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.04, 0.38)), warmOakMat);
  board.position.set(-1.72, 1.2, 0.54);
  const loaf = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.16, 12, 10)),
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

  const barSignTex = createTavernSignTex(THREE, tracker);
  const barSignFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.38, 1.16, 0.1)), timberMat);
  barSignFrame.position.set(-0.1, 3.92, -1.08);
  const barSign = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(3.2, 1.0)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: barSignTex, roughness: 0.55 }))
  );
  barSign.position.set(-0.1, 3.92, -1.02);
  barGroup.add(barSignFrame, barSign);

  const barLight = new THREE.PointLight(0xffb45c, 2.5, 12, 1.65);
  barLight.position.set(-0.2, 2.75, 0.45);
  barGroup.add(barLight);

  // 三张带黄铜脚踏圈的高脚雕花橡木吧台凳
  [-1.35, 0.05, 1.45].forEach((sx) => {
    const seat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.25, 0.22, 0.075, 16)), warmOakMat);
    seat.position.set(sx, 0.78, 1.42);
    const stoolRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.015, 6, 16)), goldMat);
    stoolRing.rotation.x = Math.PI * 0.5;
    stoolRing.position.set(sx, 0.28, 1.42);
    barGroup.add(seat, stoolRing);
    for (let l = 0; l < 4; l++) {
      const a = (l / 4) * Math.PI * 2 + 0.4;
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 0.78, 8)), timberMat);
      leg.position.set(sx + Math.cos(a) * 0.16, 0.39, 1.42 + Math.sin(a) * 0.16);
      leg.rotation.z = Math.cos(a) * 0.09;
      leg.rotation.x = -Math.sin(a) * 0.09;
      barGroup.add(leg);
    }
  });
  group.add(barGroup);

  // 2.5 两盏北境锻铁车轮驯鹿角烛火吊灯（挂在左右中轴横梁下方）
  const leftChandelier = createAntlerChandelier(THREE, tracker, worldTex, { withLight: true, seed: 1.1 });
  leftChandelier.group.position.set(-4.2, 4.95, -0.35);
  const rightChandelier = createAntlerChandelier(THREE, tracker, worldTex, { withLight: true, seed: 4.3 });
  rightChandelier.group.position.set(4.8, 4.95, -0.35);
  group.add(leftChandelier.group, rightChandelier.group);

  // 2.6 左右两侧前景厚橡木雕花酒桌 + 弧背木椅组合（留出宽敞畅通的中央横向主通廊！）
  const tableSet1 = createTavernTableSet(THREE, tracker, worldTex, { seed: 1.7, withLantern: true, withGuidebook: true });
  tableSet1.group.position.set(-9.1, 0, 1.55);
  tableSet1.group.rotation.y = 0.06;
  const tableSet2 = createTavernTableSet(THREE, tracker, worldTex, { seed: 5.2, withLantern: true, withGuidebook: false });
  tableSet2.group.position.set(10.2, 0, 1.55);
  tableSet2.group.rotation.y = -0.08;
  group.add(tableSet1.group, tableSet2.group);

  if (typeof H.createContactShadowDecal === 'function') {
    const t1Sh = H.createContactShadowDecal(tracker, { w: 3.1, d: 2.3, opacity: 0.38, y: 0.01 });
    t1Sh.position.set(-9.1, 0.01, 1.55);
    const t2Sh = H.createContactShadowDecal(tracker, { w: 3.1, d: 2.3, opacity: 0.38, y: 0.01 });
    t2Sh.position.set(10.2, 0.01, 1.55);
    group.add(t1Sh, t2Sh);
  }

  // 2.7 炉畔暖心小圆木桌 + 烤火弧背木椅（微交互 ⑤：北境守军留言簿 + 烘烤羊毛手套，x = 2.45, z = -0.25）
  const nookGroup = new THREE.Group();
  nookGroup.position.set(2.45, 0, -0.25);
  const nookTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.54, 0.08, 18)), warmOakMat);
  nookTop.position.y = 0.76;
  nookTop.castShadow = true;
  const nookStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.1, 0.16, 0.74, 10)), timberMat);
  nookStem.position.y = 0.37;
  const nookBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.42, 0.08, 14)), timberMat);
  nookBase.position.y = 0.04;
  nookGroup.add(nookTop, nookStem, nookBase);

  // 炉畔朝向壁炉摆放的一把带靠背弧线烤火橡木椅
  const firesideChair = createCurvedBackChair(THREE, tracker, { oakMat: warmOakMat, darkOakMat: timberMat, ironMat });
  firesideChair.position.set(0.74, 0, -0.42);
  firesideChair.rotation.y = -0.92;
  nookGroup.add(firesideChair);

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

  // 2.8 墙柱极北风味挂饰：绒毛厚斗篷、雪地皮靴与原木铁箍角桶
  const cloakMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x2c3c54,
    roughness: 0.92,
  }, 'tapestry', { rx: 1, ry: 2, normalScale: 0.65, useRoughness: false })));
  const furMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd6cab8, roughness: 0.95 }));
  [[-10.5, 2.3], [1.35, 2.25], [11.4, 2.3]].forEach(([cx, cy]) => {
    const cloak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 1.35, 9)), cloakMat);
    cloak.position.set(cx, cy, backZ + 0.62);
    cloak.scale.set(0.9, 1.0, 0.42);
    const furCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.065, 6, 12)), furMat);
    furCollar.rotation.x = Math.PI * 0.5;
    furCollar.position.set(cx, cy + 0.54, backZ + 0.62);
    group.add(cloak, furCollar);
  });

  const bootMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.85 }));
  [[-10.7, -3.15], [-10.42, -3.12], [1.22, -3.15], [1.5, -3.12]].forEach(([bx, bz]) => {
    const boot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 0.38, 8)), bootMat);
    boot.position.set(bx, 0.19, bz);
    const furTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.09, 0.08, 8)), furMat);
    furTop.position.set(bx, 0.37, bz);
    group.add(boot, furTop);
  });

  [-14.55, 14.55].forEach((kx) => {
    const barrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.4, 0.86, 14)), warmOakMat);
    barrel.position.set(kx, 0.43, 2.62);
    [0.24, 0.62].forEach((hy) => {
      const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.39, 0.02, 6, 16)), ironMat);
      hoop.rotation.x = Math.PI * 0.5;
      hoop.position.set(kx, hy, 2.62);
      group.add(hoop);
    });
    group.add(barrel);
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
  const hillGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x86efac,
    emissive: new THREE.Color(0x34d399),
    emissiveIntensity: 0.72,
    roughness: 0.18,
  }));
  const hGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.06, 1.15)), hillGlassMat);
  hGlass.position.set(0, 2.04, 0.19);
  addLeadedDiamondGrid(hillDoor, 0, 2.04, 1.02, 1.1, 0.21);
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
  for (let i = 0; i < 3; i++) {
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.18, 2.04)), ironMat);
    band.position.set(-0.1, 0.58 + i * 1.02, 0);
    frontDoor.add(band);
  }
  const boltBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.18, 2.32)), warmOakMat);
  boltBar.position.set(-0.24, 1.52, 0);
  frontDoor.add(fFrame, fLeaf, boltBar);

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
   * 阶段 4 · 创意化：权威出口锚点 + 5 处高仪式感微交互（100% 保留原有坐标与演出）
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

  const state = {
    hearthHeat: 0.2,
    hearthSurge: 0.0,
    logThrowT: 0.0,
    stokeCount: 0,
    mapActive: 0.0,
    mapBriefIdx: 0,
    wineBoost: 0.0,
    wineCount: 0,
    windowGustTimer: 0.0,
    windowOpenRatio: 0.0,
    mittenFlipT: 0.0,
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
    '两根干松木投入炽烈炭火！噼啪火星腾空旋转，铁钩铜锅轻轻摇晃，暖橙光浪涌满整座北风堡，两侧冰霜拱窗的冰花正寸寸融化……',
    '松脂在橘红烈焰里滋滋作响，炉温骤然攀升！铅条玻璃映出柔美暖金倒影，把零下数十度的极北风雪隔在了门外。',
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
        actCtx.notify('木窗栓刚一松开，狂风便卷着凛冽冰雪猛灌进屋！车轮吊灯与烛火剧烈摇曳，你连忙重新合拢上栓——室内的壁炉暖光显得愈发珍贵！', 4600);
      },
    }),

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
    const wind = env?.windStrength !== undefined ? env.windStrength : 0.85;
    const lightning = env?.lightningFlash || 0;

    // 1. 衰减交互状态机
    state.hearthHeat = Math.max(0.14, state.hearthHeat - safeDt * 0.055);
    state.hearthSurge = Math.max(0.0, state.hearthSurge - safeDt * 0.24);
    state.wineBoost = Math.max(0.0, state.wineBoost - safeDt * 0.16);
    state.mapActive = Math.max(0.0, state.mapActive - safeDt * 0.075);
    state.mittenFlipT = Math.max(0.0, state.mittenFlipT - safeDt * 0.65);

    // 暴雪吹开左窗扇逻辑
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

    // 2. 添柴抛木动画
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

    // 3. 更新壁炉火势、挂钩铜锅微晃、暖光、地毯反射光斑与铜水壶热气
    fireplace.update(elapsed);
    hearthPotPivot.rotation.z = Math.sin(elapsed * 2.4) * (0.022 + state.hearthSurge * 0.09 + gustActive * 0.08);
    hearthPotPivot.rotation.x = Math.cos(elapsed * 1.9) * (0.015 + state.hearthSurge * 0.05);

    const heatBoost = 1.0 + state.hearthHeat * 0.95 + state.hearthSurge * 0.7;
    const flick = 0.92 + 0.08 * Math.sin(elapsed * 12.1) + 0.04 * Math.cos(elapsed * 19.3);
    emberBedMat.emissiveIntensity = (1.8 + state.hearthHeat * 2.2) * flick;
    hearthGlowMat.uniforms.uTime.value = elapsed;
    hearthGlowMat.uniforms.uIntensity.value = (0.65 + state.hearthHeat * 0.95 + state.hearthSurge * 0.55) * flick;
    hearthWarmFill.intensity = 3.8 * heatBoost * flick;
    hearthFloorGlowMat.opacity = Math.min(0.68, 0.24 * heatBoost * flick);
    hearthFloorGlow.scale.setScalar(0.95 + state.hearthHeat * 0.22 + 0.04 * Math.sin(elapsed * 9.6));
    kettleSteamMat.opacity = Math.min(0.55, (0.14 + state.hearthHeat * 0.34) * (0.8 + 0.2 * Math.sin(elapsed * 3.1)));
    kettleSteam.position.y = 3.28 + ((elapsed * 0.16) % 0.28);
    kettleSteam.scale.set(0.45 + state.hearthHeat * 0.25, 0.58 + state.hearthHeat * 0.36, 1);
    barLight.intensity = 2.3 + state.wineBoost * 1.1 + state.hearthHeat * 0.45;

    // 4. 更新双侧深凹 3D 铅条结霜拱窗 GLSL 与窗外 3D 飘雪
    for (let i = 0; i < frostWindowMats.length; i++) {
      const u = frostWindowMats[i].uniforms;
      u.uTime.value = elapsed;
      u.uFrostMelt.value = Math.min(1.0, Math.max(0.04, state.hearthHeat - (i === 0 ? gustActive * 0.45 : 0)));
      u.uHearthGlow.value = 0.25 + state.hearthHeat * 0.85 + state.hearthSurge * 0.45;
      u.uWind.value = wind + gustActive * 0.8;
      u.uLightning.value = lightning;
      u.uNightFactor.value = env?.nightFactor ?? 1.0;
      u.uDuskFactor.value = env?.duskFactor ?? 0.0;
      u.uSunFactor.value = env?.sunFactor ?? 0.0;
    }
    const winShaftCol = lightning > 0.25 ? 0xe0f2fe : ((env?.duskFactor || 0) > 0.45 ? 0x93c5fd : 0x7dd3fc);
    leftWinRig.shaft.setState(winShaftCol, 0.1 + gustActive * 0.22 + lightning * 0.2, elapsed);
    rightWinRig.shaft.setState(winShaftCol, 0.1 + lightning * 0.18, elapsed);
    leftWinRig.light.intensity = 1.2 + gustActive * 2.4 + lightning * 3.0;
    rightWinRig.light.intensity = 1.2 + lightning * 2.8;

    // 窗外 3D 暴风雪粒子飘移
    const extArr = extSnowGeo.attributes.position.array;
    const extWindBoost = 0.75 + wind * 1.25;
    for (let i = 0; i < EXT_SNOW_CNT; i++) {
      const es = extSnowMeta[i];
      es.x += es.vx * extWindBoost * safeDt;
      es.y += es.vy * safeDt;
      if (es.y < 0.4) es.y = 6.2;
      if (es.x > es.baseX + 3.4) es.x = es.baseX - 3.4;
      extArr[i * 3] = es.x;
      extArr[i * 3 + 1] = es.y;
      extArr[i * 3 + 2] = es.z;
    }
    extSnowGeo.attributes.position.needsUpdate = true;

    // 右侧冰封峡谷铁包木大门门缝冷光脉动
    frostSeamMat.uniforms.uTime.value = elapsed;
    frostSeamMat.uniforms.uWind.value = wind;
    frontColdShaft.setState(0x93c5fd, 0.14 + wind * 0.09 + lightning * 0.16, elapsed);
    frontDoorLight.intensity = 1.9 + wind * 0.65 + lightning * 2.2;

    // 5. 更新锻铁车轮鹿角吊灯与酒桌油灯
    const roomLightBoost = 0.96 + state.hearthHeat * 0.34;
    leftChandelier.update(elapsed, roomLightBoost, gustActive);
    rightChandelier.update(elapsed, roomLightBoost, gustActive * 0.35);
    tableSet1.update(elapsed, roomLightBoost, gustActive * 0.9);
    tableSet2.update(elapsed, roomLightBoost, gustActive * 0.2);

    // 6. 更新窗外雪松摇摆
    for (let i = 0; i < extTrees.length; i++) {
      extTrees[i].update(elapsed, env);
    }

    // 7. 赫兰北境战局沙盘全息推演动画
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

    // 9. 吧台热红酒流光与炖肉白雾粒子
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

    // 10. 壁炉螺旋升腾火星粒子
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
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["northwind_tavern"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/northwind_tavern/far.js
 * 北风堡炉火酒馆（northwind_tavern）— 远景与实景透窗精修层（R1 + R7）
 *
 * 核心职责：
 * 1. 无损可逆透窗改造：探测原场景双暴雪窗玻璃（含可推开的左窗扇），共享原 uniforms
 *    引用并切换为高通透冰晶霜边透窗 Shader，使添柴动态融霜/闪电/风速 100% 联动且清晰透出窗外深景；
 *    同时临时隐藏原单色远景背景面与简陋四棱锥山脊，dispose() 100% 原样复原。
 * 2. 窗外暴雪堡垒夜色深景（全弧严格 z < backZ - 1.2）：挂载 northwind_tavern_far.webp
 *    全景画幅（fallbackType: 'night'）+ 立体粗石北风堡城垛与瞭望塔剪影 + 14 处暖琥珀远灯闪烁星点
 *    + 起伏雪峰轮廓 + 寒蓝雪雾极光光幕。
 * 3. 双窗厚石木深窗洞内衬、外窗台积雪与锻铁防雪窗栅 + 双层窗外狂舞斜飞暴雪粒子 + 窗内冷暖光尘。
 * 4. 严格零 import、零新增 PointLight、绝不托管 worldTex 共享贴图、update 热循环零每帧 GC。
 */

const BACK_WALL_Z = -3.85;

const TAVERN_WINDOWS = [
  { id: 'left', x: -6.8, y: 3.1, w: 2.9, h: 3.3, az: -0.14 },
  { id: 'right', x: 9.8, y: 3.1, w: 2.9, h: 3.3, az: 0.14 },
];

/**
 * 透窗升级版动态融霜暴雪玻璃着色器：
 * 直接复用原场景 ShaderMaterial.uniforms 对象，保证添柴融霜、炉火暖反光、风雪速度、
 * 闪电与昼夜变化 100% 同步；中心视野高通透，仅保留窗角冰晶羽毛霜花、斜飞雪丝与炉火暖映。
 */
function createClearerFrostedWindowMat(THREE, tracker, sharedUniforms) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: sharedUniforms,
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

        // 1. 轻透玻璃底色（让后方 3D 城垛、雪松、暴雪粒子与全景夜色清晰透出）
        vec3 coldTint = mix(vec3(0.24, 0.44, 0.72), vec3(0.55, 0.78, 0.96), uSunFactor * 0.6 + uDuskFactor * 0.25);
        coldTint += vec3(0.75, 0.90, 1.0) * uLightning * 0.65;

        // 2. 贴玻璃表面疾掠的二层细雪划痕
        float snowTotal = 0.0;
        float spd = 1.6 + uWind * 2.5;
        for (int layer = 0; layer < 2; layer++) {
          float fl = float(layer) + 1.0;
          vec2 suv = uv * vec2(11.0 + fl * 6.0, 7.0 + fl * 4.0);
          suv.x += uTime * spd * (1.2 + fl * 0.5) + uv.y * (2.4 + uWind * 1.6) + uSeed * 3.1;
          suv.y += uTime * (1.0 + fl * 0.4);
          vec2 cell = floor(suv);
          vec2 gv = fract(suv) - 0.5;
          float rnd = hash21(cell + fl * 19.3);
          vec2 offs = vec2(rnd - 0.5, fract(rnd * 37.1) - 0.5) * 0.52;
          vec2 d = gv - offs;
          float streak = exp(-(d.x * d.x * 18.0 + d.y * d.y * 92.0));
          snowTotal += streak * (0.35 + 0.65 * step(0.46, rnd)) / fl;
        }

        // 3. 窗角与窗框边缘向中心退让的冰晶羽毛状霜花（添柴火旺时进一步化开）
        vec2 edgeD = min(uv, 1.0 - uv);
        float borderDist = min(edgeD.x, edgeD.y);
        float cornerDist = length((uv - vec2(0.5)) * vec2(1.06, 1.0));
        float crystalNoise = fbm(uv * 11.5 + vec2(uSeed * 4.0, 1.7));
        float feather = fbm(uv * 25.0 + vec2(crystalNoise * 2.1));
        float melt = clamp(uFrostMelt, 0.0, 1.0);
        float edgeBand = mix(0.24, 0.11, melt);
        float edgeFrost = smoothstep(edgeBand, 0.0, borderDist - feather * 0.065);
        float cornerFrost = smoothstep(mix(0.44, 0.64, melt), mix(0.76, 0.88, melt), cornerDist + crystalNoise * 0.14);
        float frost = clamp(edgeFrost * 0.92 + cornerFrost * 0.78, 0.0, 1.0);
        frost *= smoothstep(0.24, 0.78, crystalNoise * 0.6 + feather * 0.55);

        // 4. 室内壁炉暖橙柔映（主要落在玻璃下半与霜花结晶边缘，形成冷暖对比）
        float flick = 0.92 + 0.08 * sin(uTime * 6.8 + uv.x * 4.5);
        vec3 warmRefl = vec3(1.0, 0.66, 0.28) * uHearthGlow * (0.28 + 0.72 * (1.0 - uv.y)) * flick;
        vec3 iceCol = mix(vec3(0.74, 0.90, 1.0), vec3(0.95, 0.98, 1.0), feather) + warmRefl * 0.42;

        // 中心玻璃晶莹通透（仅留极微冷蓝折光与斜角玻璃高光），让窗外全景壮阔清晰呈现
        float sheen = exp(-pow((uv.x - uv.y * 0.55 - 0.18) * 7.5, 2.0)) * 0.14;
        vec3 col = mix(coldTint * 0.72 + warmRefl * 0.52, iceCol, frost);
        col += vec3(0.90, 0.97, 1.0) * (snowTotal * 0.46 + sheen);

        // 中心区 alpha 仅 0.08~0.14，窗角厚霜处 0.62~0.78，确保窗外暴雪堡垒深景通透壮阔
        float centerBase = mix(0.14, 0.08, melt);
        float alpha = clamp(centerBase + frost * 0.56 + snowTotal * 0.20 + sheen * 0.40, 0.08, 0.80);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** 窗外极北寒蓝雪雾 + 柔脉极光过渡光幕（位于 z = -9.6，清亮通透绝不发灰闷黑） */
function createBlizzardMistAuroraMat(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.9 },
      uNightFactor: { value: 1.0 },
      uDuskFactor: { value: 0.0 },
      uSunFactor: { value: 0.0 },
      uFogDensity: { value: 0.35 },
      uLightning: { value: 0.0 },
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
      uniform float uNightFactor;
      uniform float uDuskFactor;
      uniform float uSunFactor;
      uniform float uFogDensity;
      uniform float uLightning;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 uv = vUv;
        float spd = 0.16 + uWind * 0.32;
        float drift1 = noise(vec2(uv.x * 5.2 + uTime * spd, uv.y * 3.1 - uTime * 0.05));
        float drift2 = noise(vec2(uv.x * 11.5 + uTime * spd * 1.65 + 4.3, uv.y * 5.4));
        float mist = (drift1 * 0.62 + drift2 * 0.38);

        // 仅在窗外底缘轻绕清冷雪雾，中上视野留白给壮阔暴雪堡垒全景图
        float lowFog = smoothstep(0.62, 0.06, uv.y) * (0.45 + 0.55 * mist);

        // 高空清冽冰青极光幕帘
        float wave = sin(uv.x * 6.5 + uTime * 0.35) * 0.05 + cos(uv.x * 11.0 - uTime * 0.24) * 0.025;
        float auroraBand = exp(-pow((uv.y - 0.72 + wave) * 6.5, 2.0));
        float auroraCurtain = auroraBand * (0.55 + 0.45 * noise(vec2(uv.x * 16.0 - uTime * 0.18, uv.y * 4.0)));

        vec3 nightMist = vec3(0.46, 0.72, 0.98);
        vec3 duskMist = vec3(0.72, 0.60, 0.80);
        vec3 dawnMist = vec3(0.80, 0.92, 1.0);
        vec3 mistCol = nightMist * max(0.25, uNightFactor) + duskMist * uDuskFactor + dawnMist * uSunFactor;
        mistCol /= max(0.35, max(0.25, uNightFactor) + uDuskFactor + uSunFactor);

        vec3 auroraCol = mix(vec3(0.28, 0.84, 0.96), vec3(0.52, 0.72, 1.0), uv.x);
        float auroraVis = auroraCurtain * (0.24 + 0.34 * uNightFactor);

        vec3 col = mistCol * (0.88 + 0.12 * mist) + auroraCol * auroraVis;
        col += vec3(0.84, 0.94, 1.0) * uLightning * 0.65;

        float alpha = clamp(
          lowFog * (0.14 + uFogDensity * 0.16 + uWind * 0.07) + auroraVis * 0.26 + uLightning * 0.16,
          0.0,
          0.56
        );
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -7.5, maxX: 7.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'northwind_tavern_layer_far';

  // 记录全部可逆改造，dispose() 100% 复原原场景状态
  const restorers = [];
  const frostUniformRefs = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

  // =========================================================================
  // 1. 探测原场景窗玻璃与简陋旧远景（无损可逆改造）
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    const replacedMatMap = new Map();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 1a. 临时隐藏原纯色远景背景平面 (38 x 16 at z ≈ -14.5)
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 38) < 0.5 &&
        Math.abs((params.height || 0) - 16) < 0.5 &&
        tmpWorld.z < -12.0
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1b. 临时隐藏原窗外 4 座生硬四棱锥山脊 (ConeGeometry radialSegments=4, z < -10)
      if (
        gType === 'ConeGeometry' &&
        (params.radialSegments || 0) === 4 &&
        tmpWorld.z < -10.0
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1c. 对两扇暴雪窗（含左窗活动扇）执行透窗 Shader 升级，保留原 uniforms 100% 联动
      const mat = obj.material;
      if (
        mat &&
        mat.isShaderMaterial &&
        mat.uniforms &&
        mat.uniforms.uFrostMelt &&
        mat.uniforms.uHearthGlow
      ) {
        let upgraded = replacedMatMap.get(mat);
        if (!upgraded) {
          upgraded = createClearerFrostedWindowMat(THREE, tracker, mat.uniforms);
          replacedMatMap.set(mat, upgraded);
          frostUniformRefs.push(mat.uniforms);
        }
        const origMat = mat;
        obj.material = upgraded;
        restorers.push(() => { obj.material = origMat; });
      }
    });
  }

  // =========================================================================
  // 2. 双窗深石木窗洞内衬与外沿积雪窗台（零铁栅遮挡中心全景视野）
  // =========================================================================
  const ashlarBump = (worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null) || null;
  const ashlarRough = (worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null) || null;
  const ironBump = (worldTex && worldTex.bumps ? worldTex.bumps.iron : null) || null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x848f9e,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughnessMap: ashlarRough,
    roughness: 0.84,
    metalness: 0.05,
  }));
  const snowLedgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef7ff,
    emissive: new THREE.Color(0x7cb8e8),
    emissiveIntensity: 0.26,
    roughness: 0.56,
    metalness: 0.02,
  }));
  const outerGrilleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c3542,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughness: 0.44,
    metalness: 0.78,
  }));

  for (let i = 0; i < TAVERN_WINDOWS.length; i++) {
    const win = TAVERN_WINDOWS[i];
    const wg = new THREE.Group();
    wg.position.set(win.x, win.y, BACK_WALL_Z);

    // 深石窗洞四壁内衬（延伸至外墙 z = -4.24，斜角观窗层次厚实）
    const revDepth = 0.56;
    const revZ = -0.14;
    const sideGeo = tracker.geo(new THREE.BoxGeometry(0.14, win.h + 0.06, revDepth));
    const topBotGeo = tracker.geo(new THREE.BoxGeometry(win.w + 0.24, 0.14, revDepth));

    const rLeft = new THREE.Mesh(sideGeo, revealStoneMat);
    rLeft.position.set(-win.w * 0.5 - 0.03, 0, revZ);
    const rRight = new THREE.Mesh(sideGeo, revealStoneMat);
    rRight.position.set(win.w * 0.5 + 0.03, 0, revZ);
    const rTop = new THREE.Mesh(topBotGeo, revealStoneMat);
    rTop.position.set(0, win.h * 0.5 + 0.03, revZ);
    const rBot = new THREE.Mesh(topBotGeo, revealStoneMat);
    rBot.position.set(0, -win.h * 0.5 - 0.03, revZ);

    // 窗外石台上的蓬松积雪棱（窗台下缘绝不侵占视野）
    const outerSill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(win.w + 0.36, 0.16, 0.44)),
      revealStoneMat
    );
    outerSill.position.set(0, -win.h * 0.5 - 0.08, -0.36);

    const snowDrift = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.42, 12, 8)),
      snowLedgeMat
    );
    snowDrift.scale.set(win.w * 0.88, 0.22, 0.48);
    snowDrift.position.set(0, -win.h * 0.5 + 0.02, -0.38);

    // 外窗框四角锻铁角铁卷饰（严格贴边，中央视野 100% 通透）
    const cornerGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.055, 0.055));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
      const cBar = new THREE.Mesh(cornerGeo, outerGrilleMat);
      cBar.position.set(sx * (win.w * 0.5 - 0.12), sy * (win.h * 0.5 - 0.08), -0.30);
      wg.add(cBar);
    });

    wg.add(rLeft, rRight, rTop, rBot, outerSill, snowDrift);
    group.add(wg);
  }

  // =========================================================================
  // 3. 窗外暴雪堡垒夜色全景画幅（严格 z < BACK_WALL_Z - 1.2 = -5.05）
  //    width=54, curveRadius=92 => thetaMax=0.2935 => deltaZ=(1-cos)*92=3.93m
  //    中心 z = -15.6 => 弧端最前处 z = -11.67 << -5.05，完整包覆且明亮壮阔！
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/northwind_tavern_far.webp',
    fallbackType: 'night',
    width: 54,
    height: 21,
    curveRadius: 92,
    fog: false,
    opacity: 1.0,
    tint: 0xeaf4ff,
    edgeFade: false,
    emissiveIntensity: 0.72,
    parallax: 0.09,
    segsX: 36,
    segsY: 4,
    depthWrite: true,
  });
  const bdRoot = backdrop.group || backdrop;
  bdRoot.position.set(0, 5.5, -15.6);
  group.add(bdRoot);

  // =========================================================================
  // 4. 窗外低矮北风堡城垛地平线、两侧翼哨塔与 12 处暖琥珀远灯星点
  //    城垛压低至 y <= 1.78（绝不挡住双窗中上部 northwind_tavern_far.webp 史诗深景！）
  // =========================================================================
  const fortressGroup = new THREE.Group();
  fortressGroup.name = 'northwind_exterior_fortress_far';
  group.add(fortressGroup);

  const fortStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b5478,
    emissive: new THREE.Color(0x1f365c),
    emissiveIntensity: 0.42,
    bumpMap: ashlarBump,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.08,
  }));
  const fortRoofSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2f0ff,
    emissive: new THREE.Color(0x5288c4),
    emissiveIntensity: 0.32,
    roughness: 0.62,
    flatShading: true,
  }));
  const snowGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ac0e6,
    emissive: new THREE.Color(0x3a6496),
    emissiveIntensity: 0.34,
    roughness: 0.78,
  }));
  const lampCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdc88 }));

  // 4a. 窗外雪坡地平线（稳托窗外雪松，不遮窗中景）
  const extSnowSlope = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(46, 14, 16, 4)),
    snowGroundMat
  );
  extSnowSlope.rotation.x = -Math.PI * 0.5 + 0.05;
  extSnowSlope.position.set(0, 0.15, -9.8);
  fortressGroup.add(extSnowSlope);

  // 4b. 低矮北风堡石砌城垛 + 两侧远翼瞭望塔 + 12 处暖琥珀远灯闪烁星点
  const distantLampSprites = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  function addDistantLantern(x, y, z, scale = 1.0, phase = 0) {
    const core = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.11 * scale, 0)),
      lampCoreMat
    );
    core.position.set(x, y, z);
    fortressGroup.add(core);

    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc668,
      transparent: true,
      opacity: 0.74,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(x, y, z + 0.14);
    sp.scale.set(1.55 * scale, 1.55 * scale, 1);
    fortressGroup.add(sp);
    distantLampSprites.push({ mat: spMat, sprite: sp, baseScale: 1.55 * scale, phase });
  }

  function buildBattlementSpan(xCenter, spanW, wallY, zPos, merlons) {
    const wall = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, wallY, 0.72)),
      fortStoneMat
    );
    wall.position.set(xCenter, wallY * 0.5, zPos);
    fortressGroup.add(wall);

    const coping = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.2, 0.14, 0.84)),
      fortRoofSnowMat
    );
    coping.position.set(xCenter, wallY + 0.06, zPos);
    fortressGroup.add(coping);

    const merlonGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.42, 0.76));
    const snowCapGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.10, 0.80));
    for (let m = 0; m < merlons; m++) {
      const t = merlons > 1 ? (m / (merlons - 1)) - 0.5 : 0;
      const mx = xCenter + t * (spanW - 0.85);
      const mer = new THREE.Mesh(merlonGeo, fortStoneMat);
      mer.position.set(mx, wallY + 0.26, zPos);
      const sc = new THREE.Mesh(snowCapGeo, fortRoofSnowMat);
      sc.position.set(mx, wallY + 0.50, zPos);
      fortressGroup.add(mer, sc);
    }
  }

  function buildWatchtower(tx, tz, towerH, radius, seedIdx) {
    const body = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(radius * 0.92, radius * 1.08, towerH, 8)),
      fortStoneMat
    );
    body.position.set(tx, towerH * 0.5, tz);
    const crown = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(radius * 1.12, radius * 0.96, 0.46, 8)),
      fortStoneMat
    );
    crown.position.set(tx, towerH + 0.16, tz);
    const roof = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(radius * 1.32, 1.95, 8)),
      fortRoofSnowMat
    );
    roof.position.set(tx, towerH + 1.32, tz);
    const spire = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.03, 0.05, 0.85, 6)),
      outerGrilleMat
    );
    spire.position.set(tx, towerH + 2.65, tz);
    fortressGroup.add(body, crown, roof, spire);

    addDistantLantern(tx, towerH - 0.55, tz + radius * 0.96, 1.18, seedIdx * 1.9);
    addDistantLantern(tx, towerH * 0.52, tz + radius * 1.0, 0.88, seedIdx * 2.7 + 0.8);
  }

  // 左右窗外低矮石垛（高仅 1.35m + 垛口 0.5m = 1.85m，完美托底而不遮挡全景图！）
  buildBattlementSpan(-8.2, 11.2, 1.32, -11.3, 8);
  buildBattlementSpan(10.6, 11.6, 1.36, -11.3, 8);

  // 两座侧翼哨塔退让至视野边缘，框景而不遮挡窗口中心史诗全景
  buildWatchtower(-12.6, -11.4, 4.35, 0.98, 1);
  buildWatchtower(14.2, -11.4, 4.55, 1.02, 2);

  // 城垛沿线守夜暖橙烽火/提灯星点（在暴雪蓝夜里遥相呼应室内炉火）
  addDistantLantern(-9.4, 2.05, -10.85, 0.94, 0.4);
  addDistantLantern(-7.2, 1.95, -10.85, 1.02, 1.6);
  addDistantLantern(-5.1, 2.02, -10.85, 0.86, 2.8);
  addDistantLantern(7.8, 2.02, -10.85, 0.88, 0.9);
  addDistantLantern(9.8, 1.98, -10.85, 1.04, 2.2);
  addDistantLantern(12.0, 2.06, -10.85, 0.92, 3.5);
  addDistantLantern(-8.2, 3.15, -12.8, 0.72, 4.1);
  addDistantLantern(10.8, 3.25, -12.8, 0.74, 5.2);

  // =========================================================================
  // 5. 窗外寒蓝雪雾与极光幕帘（z = -9.6）+ 窗外两层斜飞暴雪粒子 + 窗内冷暖光尘
  // =========================================================================
  const mistAuroraMat = createBlizzardMistAuroraMat(THREE, tracker);
  const mistAuroraMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(46, 13.5)),
    mistAuroraMat
  );
  mistAuroraMesh.position.set(0, 5.2, -9.6);
  group.add(mistAuroraMesh);

  // 5a. 窗外双层斜飞狂舞暴雪粒子（严格位于 z < BACK_WALL_Z - 0.45，零穿入室内）
  const snowScale = isSoftware ? 0.62 : 1.0;
  let rngState = 88421;
  const rand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };

  function createBlizzardLayer({ count, zMin, zMax, size, speedX, speedY, opacity, color }) {
    const n = Math.max(24, Math.round(count * snowScale));
    const pos = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    const phase = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const inLeft = (i & 1) === 0;
      pos[i3] = inLeft ? (-14.5 + rand() * 12.5) : (3.5 + rand() * 12.5);
      pos[i3 + 1] = 0.3 + rand() * 8.2;
      pos[i3 + 2] = zMin + rand() * (zMax - zMin);
      vel[i3] = speedX * (0.72 + rand() * 0.65);
      vel[i3 + 1] = speedY * (0.68 + rand() * 0.65);
      vel[i3 + 2] = (rand() - 0.5) * 0.16;
      phase[i] = rand() * Math.PI * 2;
    }

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snowTex = worldTex && typeof worldTex.leafSprite === 'function'
      ? worldTex.leafSprite('snow')
      : glowTex;
    const mat = tracker.mat(new THREE.PointsMaterial({
      map: snowTex,
      color,
      size,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const points = new THREE.Points(geo, mat);
    group.add(points);
    return { geo, mat, vel, phase, count: n, zMin, zMax, baseOp: opacity };
  }

  const blizzardNear = createBlizzardLayer({
    count: 170,
    zMin: -6.4,
    zMax: -4.45,
    size: 0.30,
    speedX: -3.2,
    speedY: -2.15,
    opacity: 0.78,
    color: 0xeef8ff,
  });
  const blizzardFar = createBlizzardLayer({
    count: 210,
    zMin: -10.5,
    zMax: -6.6,
    size: 0.22,
    speedX: -2.1,
    speedY: -1.45,
    opacity: 0.60,
    color: 0xc8e8ff,
  });

  // 5b. 窗外冷蓝逆光晕精灵 & 窗内冷暖交界光尘束（H.createSunbeamDustMotes）
  const winBackglows = [];
  const winMotes = [];
  for (let i = 0; i < TAVERN_WINDOWS.length; i++) {
    const win = TAVERN_WINDOWS[i];

    const bgMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x8ad8ff,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const bgSp = new THREE.Sprite(bgMat);
    bgSp.position.set(win.x, win.y + 0.1, BACK_WALL_Z - 0.72);
    bgSp.scale.set(5.4, 4.8, 1);
    group.add(bgSp);
    winBackglows.push({ mat: bgMat, phase: i * 1.9 });

    const mote = H.createSunbeamDustMotes(tracker, {
      count: Math.round(42 * snowScale),
      width: 3.2,
      height: 3.8,
      depth: 2.5,
      colors: [0xbae6fd, 0xe0f2fe, 0x93c5fd, 0xffdf9e],
      size: 19,
      opacity: 0.56,
      speed: 0.28,
      seed: 910 + i * 37,
    });
    mote.position.set(win.x + (i === 0 ? 0.35 : -0.35), 2.35, -2.05);
    mote.rotation.set(0.38, 0, win.az);
    group.add(mote);
    winMotes.push(mote);
  }

  // =========================================================================
  // 6. 零 GC 预分配颜色 scratch 与实时帧更新
  // =========================================================================
  const colSnowNight = new THREE.Color(0xe6f4ff);
  const colSnowDusk = new THREE.Color(0xffe4cc);
  const colSnowDawn = new THREE.Color(0xf6fbff);
  const colWinCold = new THREE.Color(0x8ad8ff);
  const colWinDusk = new THREE.Color(0xb4c2ff);
  const colWinDawn = new THREE.Color(0xc8ecff);
  const colLampWarm = new THREE.Color(0xffc25c);
  const colLampBright = new THREE.Color(0xffe8a8);
  const colBackdropBrightNight = new THREE.Color(0xc4e0ff);
  const tmpCol = new THREE.Color();

  function stepBlizzard(layer, dt, elapsed, gust) {
    const attr = layer.geo.attributes.position;
    const arr = attr.array;
    const n = layer.count;
    const vel = layer.vel;
    const phase = layer.phase;
    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const ph = phase[i];
      let x = arr[i3] + (vel[i3] * gust + Math.sin(elapsed * 2.2 + ph) * 0.45) * dt;
      let y = arr[i3 + 1] + (vel[i3 + 1] * (0.8 + gust * 0.35)) * dt;
      let z = arr[i3 + 2] + (vel[i3 + 2] + Math.cos(elapsed * 1.4 + ph) * 0.14) * dt;

      if (y < 0.2) y = 8.4;
      if (x < -15.5) x = 16.0;
      else if (x > 16.2) x = -15.0;
      if (z < layer.zMin) z = layer.zMax;
      else if (z > layer.zMax) z = layer.zMin;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    attr.needsUpdate = true;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor !== undefined ? e.nightFactor : (sun < 0.2 && dusk < 0.2 ? 1.0 : 0.0);
    const wind = e.windStrength !== undefined ? e.windStrength : 0.85;
    const fogDensity = e.fogDensity !== undefined ? e.fogDensity : 0.35;
    const lightning = e.lightningFlash || 0;

    // 6a. 窗外全景夜色画幅（保持明亮通透清冽冰蓝夜色，绝不压黑！）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -7.5, camMeta.maxX ?? 7.5);
    backdrop.update(elapsed, e, camX);
    if (backdrop.material) {
      if (night > 0.15) {
        backdrop.material.color.lerp(colBackdropBrightNight, 0.52);
      }
      backdrop.material.emissiveIntensity =
        0.64 + sun * 0.24 + dusk * 0.18 + night * 0.20 + lightning * 0.65;
    }

    // 6b. 寒蓝雪雾与极光幕帘
    mistAuroraMat.uniforms.uTime.value = elapsed;
    mistAuroraMat.uniforms.uWind.value = wind;
    mistAuroraMat.uniforms.uNightFactor.value = night;
    mistAuroraMat.uniforms.uDuskFactor.value = dusk;
    mistAuroraMat.uniforms.uSunFactor.value = sun;
    mistAuroraMat.uniforms.uFogDensity.value = fogDensity;
    mistAuroraMat.uniforms.uLightning.value = lightning;

    // 6c. 远方北风堡城垛与哨塔暖灯星点闪烁
    const lampBase = 0.42 + dusk * 0.32 + night * 0.48;
    for (let i = 0; i < distantLampSprites.length; i++) {
      const ls = distantLampSprites[i];
      const flick = 0.78 + 0.22 * Math.sin(elapsed * (3.6 + (i % 3) * 1.1) + ls.phase)
        * Math.cos(elapsed * 2.1 + ls.phase * 1.7);
      const gustDim = 1.0 - wind * 0.14 * Math.abs(Math.sin(elapsed * 5.2 + ls.phase));
      ls.mat.opacity = Math.min(0.95, lampBase * flick * gustDim);
      tmpCol.copy(colLampWarm).lerp(colLampBright, Math.max(0, flick - 0.78) * 3.0);
      ls.mat.color.copy(tmpCol);
      const sc = ls.baseScale * (0.92 + 0.14 * flick);
      ls.sprite.scale.set(sc, sc, 1);
    }

    // 6d. 两层窗外暴雪狂舞粒子
    const gust = 0.75 + wind * 1.45;
    tmpCol.copy(colSnowNight);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.42);
    if (sun > 0.01) tmpCol.lerp(colSnowDawn, sun * 0.55);
    blizzardNear.mat.color.copy(tmpCol);
    blizzardFar.mat.color.copy(tmpCol);
    blizzardNear.mat.opacity = Math.min(0.94, blizzardNear.baseOp * (0.72 + wind * 0.35 + lightning * 0.25));
    blizzardFar.mat.opacity = Math.min(0.84, blizzardFar.baseOp * (0.72 + wind * 0.32 + lightning * 0.22));
    stepBlizzard(blizzardNear, safeDt, elapsed, gust);
    stepBlizzard(blizzardFar, safeDt, elapsed, gust * 0.85);

    // 6e. 窗外寒蓝逆光晕与窗内交界光尘
    let hearthMelt = 0.2;
    if (frostUniformRefs.length > 0 && frostUniformRefs[0].uFrostMelt) {
      hearthMelt = frostUniformRefs[0].uFrostMelt.value || 0.2;
    }
    tmpCol.copy(colWinCold);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.45);
    if (sun > 0.01) tmpCol.lerp(colWinDawn, sun * 0.55);
    const glowOp = 0.22 + night * 0.12 + dusk * 0.08 + sun * 0.14 + lightning * 0.34 + hearthMelt * 0.06;
    for (let i = 0; i < winBackglows.length; i++) {
      const wg = winBackglows[i];
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.75, glowOp * (0.9 + 0.1 * Math.sin(elapsed * 2.4 + wg.phase)));
    }
    for (let i = 0; i < winMotes.length; i++) {
      winMotes[i].update(safeDt, elapsed, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    frostUniformRefs.length = 0;
    distantLampSprites.length = 0;
    winBackglows.length = 0;
    winMotes.length = 0;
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
 * js/world3d/layers/northwind_tavern/near.js
 * 北风堡炉火酒馆（northwind_tavern）— 近景框景、中景建筑精修与接触光影层（R2 + R3 + R4 + R7）
 *
 * 核心职责：
 * 1. R2 前景厚重橡木拱梁与锻铁卷草灯架框景（严格 z = 3.35 > walkBounds.maxZ + 0.55）：
 *    三跨厚重雕花橡木拱梁 + 粗石基座 + 锻铁铆钉箍带 + 自发光暖琥珀锻铁悬灯（零新增 PointLight）
 *    + 下沿柱脚边角低矮橡木角栏与酒桶角影，吃足 HD-2D 移轴景深虚化，完整留空中央视野与四机位。
 * 2. R3 中景解积木化：壁炉粗石斜角哥特拱石劵（H.createExtrudedGothicArch）+ 烟囱隅石
 *    + 双暴雪窗外缘木石拱套（零遮挡窗洞）+ 护墙橡木浮雕嵌板 + 长吧台浮雕槽板与车削壁柱
 *    + 明亮深红鎏金/北境冰蓝毛呢纹章挂毯（H.createDrapedFabricBanner）。
 * 3. R4 地板与接触光影扎根：3 处门口融雪木板反光滩（H.createWetPuddleMirror，联动脚步涟漪）
 *    + 壁炉前弧边石板防火 hearth 压边与暖橘余光反光片 + 全场景家具/餐桌/长凳/吧台/立柱接触阴影。
 * 4. 严格零 import、零新增 PointLight、绝不托管 worldTex 共享贴图、明亮通透日系奇幻调色、零每帧 GC。
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'northwind_tavern_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14.2,
    maxX: 14.2,
    minZ: -2.2,
    maxZ: 2.5,
  };
  const backZ = -3.85;
  // 严格置于 walkBounds.maxZ + 0.55 (= 3.05) 之外，稳立于地板 z <= 4.9 之上
  const frontZ = Math.max((walkBounds.maxZ || 2.5) + 0.85, 3.35);

  // 安全克隆共享 PBR 纹理以配置独立 repeat，严禁将共享原图交由 tracker.tex() 管理
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const woodBump = (worldTex && worldTex.bumps ? (worldTex.bumps.wood || worldTex.bumps.walnut) : null) || null;
  const woodRough = (worldTex && worldTex.roughness ? (worldTex.roughness.wood || worldTex.roughness.walnut) : null) || null;
  const ashlarBump = (worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null) || null;
  const ashlarRough = (worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null) || null;
  const ironBump = (worldTex && worldTex.bumps ? worldTex.bumps.iron : null) || null;
  const ironRough = (worldTex && worldTex.roughness ? worldTex.roughness.iron : null) || null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // =========================================================================
  // 明亮通透日系奇幻 PBR 材质库（带微弱暖光环境自发光防止前景背光面死黑）
  // =========================================================================
  const mats = {
    fgOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8e5c39,
      emissive: new THREE.Color(0x331b0b),
      emissiveIntensity: 0.30,
      bumpMap: cloneRepeatMap(woodBump, 2, 3),
      bumpScale: 0.036,
      roughnessMap: cloneRepeatMap(woodRough, 2, 3),
      roughness: 0.64,
      metalness: 0.05,
    })),
    fgOakBeam: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7e4f2f,
      emissive: new THREE.Color(0x2e180a),
      emissiveIntensity: 0.32,
      bumpMap: cloneRepeatMap(woodBump, 5, 1),
      bumpScale: 0.034,
      roughnessMap: cloneRepeatMap(woodRough, 5, 1),
      roughness: 0.62,
      metalness: 0.06,
    })),
    warmOakCarved: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8b5a34,
      emissive: new THREE.Color(0x221208),
      emissiveIntensity: 0.14,
      bumpMap: woodBump,
      bumpScale: 0.028,
      roughnessMap: woodRough,
      roughness: 0.58,
      metalness: 0.06,
    })),
    oakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3820,
      bumpMap: woodBump,
      bumpScale: 0.024,
      roughness: 0.62,
      metalness: 0.05,
    })),
    plinthStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa4abb6,
      emissive: new THREE.Color(0x1e222a),
      emissiveIntensity: 0.18,
      bumpMap: ashlarBump,
      bumpScale: 0.04,
      roughnessMap: ashlarRough,
      roughness: 0.78,
      metalness: 0.06,
    })),
    hearthSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6e7582,
      emissive: new THREE.Color(0x2a180c),
      emissiveIntensity: 0.16,
      bumpMap: cloneRepeatMap(ashlarBump, 3, 2),
      bumpScale: 0.028,
      roughnessMap: cloneRepeatMap(ashlarRough, 3, 2),
      roughness: 0.52,
      metalness: 0.12,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x353c48,
      emissive: new THREE.Color(0x161418),
      emissiveIntensity: 0.16,
      bumpMap: ironBump,
      bumpScale: 0.02,
      roughnessMap: ironRough,
      roughness: 0.38,
      metalness: 0.78,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6be68,
      emissive: new THREE.Color(0x3a2608),
      emissiveIntensity: 0.14,
      roughness: 0.28,
      metalness: 0.86,
    })),
    amberGlass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: new THREE.Color(0xffb448),
      emissiveIntensity: 2.35,
      roughness: 0.14,
      metalness: 0.04,
      transparent: true,
      opacity: 0.88,
    })),
    wickFlame: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff0b2 })),
  };

  function addContactShadow(x, z, w, d, opacity = 0.42, { shape = 'oval', y = 0.009, rotY = 0, color = 0x16110e } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景厚重橡木拱梁与锻铁吊灯框景（z = frontZ = 3.35）
  //    柱位 x = -14.8, -5.58, +5.58, +14.8（中央主跨净宽 10.72m，零遮挡 4 机位！）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'northwind_near_foreground_timber_arcade';
  group.add(fgGroup);

  const fgPierXs = [-14.8, -5.58, 5.58, 14.8];
  const stonePlinthGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.78, 0.72));
  const stoneCapGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.12, 0.80));
  const postCoreGeo = tracker.geo(new THREE.BoxGeometry(0.42, 5.55, 0.46));
  const chamferStripGeo = tracker.geo(new THREE.BoxGeometry(0.08, 5.42, 0.50));
  const postCapitalGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.24, 0.62));
  const ironStrapGeo = tracker.geo(new THREE.BoxGeometry(0.47, 0.11, 0.51));
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.026, 7, 7));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const pier = new THREE.Group();
    pier.position.set(px, 0, frontZ);

    // 粗石基座 + 石压顶
    const plinth = new THREE.Mesh(stonePlinthGeo, mats.plinthStone);
    plinth.position.y = 0.39;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const cap = new THREE.Mesh(stoneCapGeo, mats.plinthStone);
    cap.position.y = 0.82;
    pier.add(plinth, cap);

    // 厚重橡木方柱 + 倒角木肋 + 柱头
    const post = new THREE.Mesh(postCoreGeo, mats.fgOak);
    post.position.y = 3.60;
    post.castShadow = true;
    pier.add(post);

    [-0.20, 0.20].forEach((ox) => {
      const strip = new THREE.Mesh(chamferStripGeo, mats.oakTrim);
      strip.position.set(ox, 3.60, 0);
      pier.add(strip);
    });

    const pCap = new THREE.Mesh(postCapitalGeo, mats.fgOakBeam);
    pCap.position.y = 6.08;
    pier.add(pCap);

    // 3 道锻铁加固箍带 + 香槟金铆钉
    [1.35, 3.45, 5.45].forEach((sy) => {
      const strap = new THREE.Mesh(ironStrapGeo, mats.forgedIron);
      strap.position.y = sy;
      pier.add(strap);
      [-0.14, 0.14].forEach((rx) => {
        const rv = new THREE.Mesh(rivetGeo, mats.champagneGold);
        rv.position.set(rx, sy, 0.26);
        pier.add(rv);
      });
    });

    fgGroup.add(pier);
    addContactShadow(px, frontZ, 1.38, 1.24, 0.46, { shape: 'rect', y: 0.009 });
  }

  // 构建 3 跨雕花弧形橡木拱梁（ExtrudeGeometry 真实弧底，跨中 y>=5.76，严不压低中央视野）
  function buildCarvedOakArchSpan(xLeft, xRight, archMidBottomY, endBottomY, topY) {
    const spanW = xRight - xLeft;
    const halfW = spanW * 0.5;
    const cx = (xLeft + xRight) * 0.5;

    const sh = new THREE.Shape();
    sh.moveTo(-halfW, endBottomY);
    sh.quadraticCurveTo(-halfW * 0.45, archMidBottomY, 0, archMidBottomY + 0.08);
    sh.quadraticCurveTo(halfW * 0.45, archMidBottomY, halfW, endBottomY);
    sh.lineTo(halfW, topY);
    sh.lineTo(-halfW, topY);
    sh.closePath();

    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 2,
      curveSegments: 24,
    }));
    geo.translate(0, 0, -0.22);

    const beam = new THREE.Mesh(geo, mats.fgOakBeam);
    beam.position.set(cx, 0, frontZ);
    beam.castShadow = true;
    fgGroup.add(beam);

    // 跨中锻铁拉筋铁牌 + 鎏金北境星徽铆扣
    const tiePlate = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.46, topY - archMidBottomY + 0.04, 0.56)),
      mats.forgedIron
    );
    tiePlate.position.set(cx, (topY + archMidBottomY) * 0.5 + 0.02, frontZ);
    const keyMedallion = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.13, 0)),
      mats.champagneGold
    );
    keyMedallion.scale.set(1.0, 1.35, 0.42);
    keyMedallion.position.set(cx, (topY + archMidBottomY) * 0.5 + 0.02, frontZ + 0.29);
    fgGroup.add(tiePlate, keyMedallion);
  }

  // 左翼跨 / 中央主跨（11.16m 大净跨）/ 右翼跨
  buildCarvedOakArchSpan(-14.8, -5.58, 5.72, 5.05, 6.42);
  buildCarvedOakArchSpan(-5.58, 5.58, 5.78, 5.02, 6.46);
  buildCarvedOakArchSpan(5.58, 14.8, 5.72, 5.05, 6.42);

  // 顶部贯通橡木封檐横梁（无缝衔接屋顶高度）
  const crownBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(30.4, 0.24, 0.58)),
    mats.fgOak
  );
  crownBeam.position.set(0, 6.52, frontZ);
  fgGroup.add(crownBeam);

  // 雕花橡木弧形斜撑托木（仅紧贴立柱上方，增强厚重木构力量感且不侵入视野）
  function buildKneeBrace(pierX, dirSign) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pierX + dirSign * 0.20, 4.32, frontZ),
      new THREE.Vector3(pierX + dirSign * 0.52, 4.86, frontZ),
      new THREE.Vector3(pierX + dirSign * 1.08, 5.26, frontZ),
    ]);
    const brace = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 12, 0.105, 8, false)),
      mats.fgOak
    );
    fgGroup.add(brace);
  }
  buildKneeBrace(-14.8, 1);
  buildKneeBrace(-5.58, -1);
  buildKneeBrace(-5.58, 1);
  buildKneeBrace(5.58, -1);
  buildKneeBrace(5.58, 1);
  buildKneeBrace(14.8, -1);

  // 前景锻铁卷草悬吊暖灯架（4 盏：主跨左右 ±4.88 高处 y=4.74，两翼 ±10.2 高处 y=5.12；零 PointLight！）
  const fgLanterns = [];
  const lanternCageGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.115, 0.34, 6));
  const lanternCapGeo = tracker.geo(new THREE.ConeGeometry(0.21, 0.18, 6));
  const lanternBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.05, 0.10, 6));
  const lanternRibGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 5));
  const lanternFlameGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.13, 6));

  function buildHangingIronLantern(x, y, z, bracketDir, phase) {
    const lg = new THREE.Group();
    lg.position.set(x, y, z);

    // 锻铁卷草悬臂（由相邻立柱或拱梁伸出）
    if (bracketDir !== 0) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-bracketDir * 0.66, 0.34, 0),
        new THREE.Vector3(-bracketDir * 0.36, 0.44, 0),
        new THREE.Vector3(-bracketDir * 0.08, 0.36, 0),
        new THREE.Vector3(0, 0.24, 0),
      ]);
      const arm = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.024, 7, false)),
        mats.forgedIron
      );
      const scrollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-bracketDir * 0.64, 0.06, 0),
        new THREE.Vector3(-bracketDir * 0.42, 0.16, 0),
        new THREE.Vector3(-bracketDir * 0.32, 0.34, 0),
        new THREE.Vector3(-bracketDir * 0.48, 0.32, 0),
      ]);
      const scroll = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.014, 6, false)),
        mats.forgedIron
      );
      lg.add(arm, scroll);
    } else {
      const chain = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 6)),
        mats.forgedIron
      );
      chain.position.y = 0.56;
      lg.add(chain);
    }

    // 可微摆的灯笼本体
    const pivot = new THREE.Group();
    pivot.position.y = 0.24;

    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.045, 0.011, 6, 12)), mats.champagneGold);
    const cap = new THREE.Mesh(lanternCapGeo, mats.forgedIron);
    cap.position.y = -0.14;
    const glass = new THREE.Mesh(lanternCageGeo, mats.amberGlass);
    glass.position.y = -0.38;
    const base = new THREE.Mesh(lanternBaseGeo, mats.forgedIron);
    base.position.y = -0.59;
    const flame = new THREE.Mesh(lanternFlameGeo, mats.wickFlame);
    flame.position.y = -0.39;
    pivot.add(ring, cap, glass, base, flame);

    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(lanternRibGeo, mats.forgedIron);
      rib.position.set(Math.cos(a) * 0.145, -0.38, Math.sin(a) * 0.145);
      rib.rotation.z = -Math.cos(a) * 0.1;
      rib.rotation.x = Math.sin(a) * 0.1;
      pivot.add(rib);
    }

    // 暖金双层柔光晕（无 PointLight，明亮通透）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffca6a,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.38;
    halo.scale.set(2.15, 2.15, 1);
    pivot.add(halo);

    lg.add(pivot);
    fgGroup.add(lg);
    fgLanterns.push({ pivot, flame, haloMat, halo, phase });
  }

  buildHangingIronLantern(-4.92, 4.78, frontZ, 1, 0.4);
  buildHangingIronLantern(4.92, 4.78, frontZ, -1, 2.1);
  buildHangingIronLantern(-10.2, 5.22, frontZ, 0, 3.6);
  buildHangingIronLantern(10.2, 5.22, frontZ, 0, 5.0);

  // 前景下沿立柱角低矮橡木围栏与半掩酒桶角影（严格限制在 |x| >= 5.08 边角，中央完全净空！）
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.35, 0.22),
    new THREE.Vector2(0.37, 0.42),
    new THREE.Vector2(0.35, 0.62),
    new THREE.Vector2(0.29, 0.78),
    new THREE.Vector2(0.26, 0.80),
    new THREE.Vector2(0.002, 0.76),
  ];
  const fgBarrelGeo = tracker.geo(new THREE.LatheGeometry(barrelProfile, 16));
  const fgHoopGeo = tracker.geo(new THREE.TorusGeometry(0.356, 0.018, 6, 18));
  fgHoopGeo.rotateX(Math.PI * 0.5);

  const cornerClusterSpecs = [
    { x: -6.12, z: frontZ + 0.42, dir: -1 },
    { x: 6.12, z: frontZ + 0.42, dir: 1 },
    { x: -13.95, z: frontZ + 0.36, dir: 1 },
    { x: 13.95, z: frontZ + 0.36, dir: -1 },
  ];
  for (let i = 0; i < cornerClusterSpecs.length; i++) {
    const cs = cornerClusterSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);

    // 矮橡木角栏段（宽 1.1m, 高 0.68m，只在景框左下/右下角落）
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.09, 0.14)), mats.fgOak);
    railTop.position.set(0, 0.64, 0);
    const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.07, 0.08)), mats.oakTrim);
    railMid.position.set(0, 0.36, 0);
    const balPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.72, 0.14)), mats.fgOak);
    balPost.position.set(cs.dir * 0.52, 0.36, 0);
    cg.add(railTop, railMid, balPost);

    // 靠柱脚的弧腹橡木角桶（LatheGeometry + 双铁箍）
    const barrel = new THREE.Mesh(fgBarrelGeo, mats.warmOakCarved);
    barrel.position.set(-cs.dir * 0.24, 0, 0.14);
    barrel.scale.setScalar(0.92);
    const h1 = new THREE.Mesh(fgHoopGeo, mats.forgedIron);
    h1.position.set(-cs.dir * 0.24, 0.20, 0.14);
    h1.scale.setScalar(0.90);
    const h2 = new THREE.Mesh(fgHoopGeo, mats.forgedIron);
    h2.position.set(-cs.dir * 0.24, 0.54, 0.14);
    h2.scale.setScalar(0.91);
    cg.add(barrel, h1, h2);

    fgGroup.add(cg);
    addContactShadow(cs.x - cs.dir * 0.24, cs.z + 0.14, 0.96, 0.96, 0.44, { shape: 'oval', y: 0.009 });
    addContactShadow(cs.x, cs.z, 1.35, 0.42, 0.34, { shape: 'rect', y: 0.008 });
  }

  // =========================================================================
  // 2. R3 中景解积木化：壁炉石劵与隅石、双窗木石拱套、护墙嵌板、吧台立面、纹章挂毯
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'northwind_near_midground_architecture';
  group.add(midGroup);

  // 2a. 中央石壁炉解积木化（x = -0.6, z = -3.22）：斜角粗石哥特拱劵 + 烟囱错缝隅石 + 防火压边石板
  const hearthArch = H.createExtrudedGothicArch(tracker, {
    width: 2.34,
    height: 2.36,
    frameWidth: 0.32,
    depth: 0.38,
    springRatio: 0.58,
    color: 0x9aa0aa,
    accentColor: 0xdfb462,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  hearthArch.position.set(-0.6, 0.22, -2.86);
  midGroup.add(hearthArch);

  // 壁炉烟囱胸墙四角错缝粗石隅石（InstancedMesh + ashlar PBR，彻底去盒子感）
  {
    const quoinGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.26, 0.24));
    const quoinSpecs = [];
    for (let row = 0; row < 6; row++) {
      const qy = 2.92 + row * 0.31;
      const longSide = row % 2 === 0 ? 1.18 : 0.85;
      quoinSpecs.push({ x: -0.6 - 1.62, y: qy, z: -2.74, sx: longSide });
      quoinSpecs.push({ x: -0.6 + 1.62, y: qy, z: -2.74, sx: longSide });
    }
    for (let row = 0; row < 8; row++) {
      const qy = 4.92 + row * 0.34;
      const longSide = row % 2 === 0 ? 1.12 : 0.82;
      quoinSpecs.push({ x: -0.6 - 1.17, y: qy, z: -2.86, sx: longSide });
      quoinSpecs.push({ x: -0.6 + 1.17, y: qy, z: -2.86, sx: longSide });
    }
    const quoinInst = new THREE.InstancedMesh(quoinGeo, mats.plinthStone, quoinSpecs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < quoinSpecs.length; i++) {
      const q = quoinSpecs[i];
      dummy.position.set(q.x, q.y, q.z);
      dummy.scale.set(q.sx, 1, 1);
      dummy.updateMatrix();
      quoinInst.setMatrixAt(i, dummy.matrix);
    }
    quoinInst.instanceMatrix.needsUpdate = true;
    midGroup.add(quoinInst);
  }

  // 壁炉厚木炉架下双牛腿雕花石托 + 熟铁炉角钉
  [-1.65, 0.45].forEach((cx) => {
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.34, 0.44)), mats.oakTrim);
    corbel.position.set(cx, 2.40, -2.92);
    midGroup.add(corbel);
  });

  // 壁炉口前弧边石板防火 hearth 压边 + 暖橘余光反光片（R4 核心细节）
  const hearthApronShape = new THREE.Shape();
  hearthApronShape.moveTo(-2.36, 0);
  hearthApronShape.lineTo(2.36, 0);
  hearthApronShape.quadraticCurveTo(2.36, 0.72, 1.85, 0.88);
  hearthApronShape.lineTo(-1.85, 0.88);
  hearthApronShape.quadraticCurveTo(-2.36, 0.72, -2.36, 0);
  hearthApronShape.closePath();

  const apronGeo = tracker.geo(new THREE.ExtrudeGeometry(hearthApronShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.02,
    bevelSegments: 2,
  }));
  apronGeo.rotateX(Math.PI * 0.5);
  const hearthApron = new THREE.Mesh(apronGeo, mats.hearthSlate);
  hearthApron.position.set(-0.6, 0.044, -2.22);
  hearthApron.receiveShadow = true;
  midGroup.add(hearthApron);

  // 防火压边前方的暖橘余光地面反光片（随火舌呼吸微颤）
  const hearthReflectMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xffa44c,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthReflect = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.2, 2.4)), hearthReflectMat);
  hearthReflect.rotation.x = -Math.PI * 0.5;
  hearthReflect.position.set(-0.6, 0.026, -1.55);
  midGroup.add(hearthReflect);

  // 2b. 后墙双暴雪窗外缘斜角石木哥特拱套（内净口 3.04×3.92 完整包覆窗洞，100% 不遮窗景！）
  [-6.8, 9.8].forEach((wx) => {
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 3.04,
      height: 3.92,
      frameWidth: 0.20,
      depth: 0.22,
      springRatio: 0.74,
      color: 0x865d3f,
      accentColor: 0xe6be68,
      tracery: false,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 1.44, backZ + 0.34);
    midGroup.add(winArch);

    // 窗台下双雕花橡木托架
    [-1.25, 1.25].forEach((ox) => {
      const br = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.34, 0.28)), mats.oakTrim);
      br.position.set(wx + ox, 1.22, backZ + 0.38);
      midGroup.add(br);
    });
  });

  // 2c. 护墙橡木板浮雕嵌板与熟铁角钉（沿后墙非遮挡段，打破平面长条板）
  {
    const panelCenters = [-13.7, -9.4, -7.45, -6.15, -4.0, 2.45, 9.15, 10.45, 12.95];
    const panelOuterGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.86, 0.045));
    const panelInnerGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.66, 0.06));
    const panelOuterInst = new THREE.InstancedMesh(panelOuterGeo, mats.oakTrim, panelCenters.length);
    const panelInnerInst = new THREE.InstancedMesh(panelInnerGeo, mats.warmOakCarved, panelCenters.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < panelCenters.length; i++) {
      dummy.position.set(panelCenters[i], 0.68, backZ + 0.35);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      panelOuterInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(panelCenters[i], 0.68, backZ + 0.358);
      dummy.updateMatrix();
      panelInnerInst.setMatrixAt(i, dummy.matrix);
    }
    panelOuterInst.instanceMatrix.needsUpdate = true;
    panelInnerInst.instanceMatrix.needsUpdate = true;
    midGroup.add(panelOuterInst, panelInnerInst);
  }

  // 2d. 右中区长吧台立面解积木化（barCounter 正面 z = -1.14, x ∈ [3.8, 9.0]）
  {
    const barFrontZ = -1.14;
    const pilasterGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, 1.02, 10));
    const recessGeo = tracker.geo(new THREE.BoxGeometry(0.82, 0.72, 0.045));
    const trimGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.56, 0.06));
    const studGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));

    // 6 根车削橡木壁柱 + 5 组倒角浮雕槽板 + 锻铁角箍铆钉
    for (let p = 0; p < 6; p++) {
      const px = 3.92 + p * 0.99;
      const pil = new THREE.Mesh(pilasterGeo, mats.oakTrim);
      pil.position.set(px, 0.54, barFrontZ + 0.02);
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.09, 0.12)), mats.forgedIron);
      collar.position.set(px, 0.98, barFrontZ + 0.02);
      midGroup.add(pil, collar);

      if (p < 5) {
        const mx = px + 0.495;
        const rec = new THREE.Mesh(recessGeo, mats.oakTrim);
        rec.position.set(mx, 0.55, barFrontZ + 0.012);
        const inn = new THREE.Mesh(trimGeo, mats.warmOakCarved);
        inn.position.set(mx, 0.55, barFrontZ + 0.022);
        midGroup.add(rec, inn);
        // 四角黄铜铆钉
        [[-0.27, 0.21], [0.27, 0.21], [-0.27, -0.21], [0.27, -0.21]].forEach(([ox, oy]) => {
          const st = new THREE.Mesh(studGeo, mats.champagneGold);
          st.position.set(mx + ox, 0.55 + oy, barFrontZ + 0.056);
          midGroup.add(st);
        });
      }
    }
    // 吧台台面下方雕花齿饰条
    const barMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.32, 0.06, 0.10)), mats.champagneGold);
    barMolding.position.set(6.4, 1.04, barFrontZ + 0.04);
    midGroup.add(barMolding);
  }

  // 2e. 深红鎏金 & 北境冰蓝毛呢纹章挂毯（H.createDrapedFabricBanner，严格避开双窗/地图/招牌/狼盾！）
  const swayingFabrics = [];
  const tapestrySpecs = [
    // 后墙左端高墙：北境冰蓝银霜纹章垂旗
    { x: -13.65, y: 5.55, z: backZ + 0.34, rotY: 0, style: 'banner', w: 1.02, h: 2.35, primary: '#1d4f9c', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.065, phase: 0.4 },
    // 壁炉左侧高墙（作战图 y<=3.68 之上）：深红鎏金炉火纹章垂旗
    { x: -3.25, y: 5.55, z: backZ + 0.34, rotY: 0, style: 'banner', w: 0.94, h: 2.15, primary: '#8c2230', accent: '#f0c975', emblem: 'crest', pleats: 3, fold: 0.065, phase: 1.3 },
    // 壁炉右侧高墙（悬壁狼盾 y<=3.75 之上）：深红鎏金炉火纹章垂旗
    { x: 2.45, y: 5.55, z: backZ + 0.34, rotY: 0, style: 'banner', w: 0.94, h: 2.15, primary: '#8c2230', accent: '#f0c975', emblem: 'crest', pleats: 3, fold: 0.065, phase: 2.2 },
    // 后墙右端高墙（悬赏菜单板 y<=3.6 之上）：北境冰蓝银霜纹章垂旗
    { x: 13.05, y: 5.55, z: backZ + 0.34, rotY: 0, style: 'banner', w: 1.02, h: 2.35, primary: '#1d4f9c', accent: '#d8eeff', emblem: 'crystal', pleats: 3, fold: 0.065, phase: 3.1 },
    // 西山墙南门上方高处大幅深红纹章挂毯
    { x: -14.96, y: 5.35, z: -1.45, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.65, h: 2.65, primary: '#8c2230', accent: '#f0c975', emblem: 'crest', pleats: 4, fold: 0.08, phase: 4.0 },
    // 东山墙前线门上方高处大幅北境冰蓝纹章挂毯
    { x: 14.96, y: 5.35, z: -1.45, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.65, h: 2.65, primary: '#1d4f9c', accent: '#d8eeff', emblem: 'crystal', pleats: 4, fold: 0.08, phase: 4.9 },
  ];
  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: ts.style,
      width: ts.w,
      height: ts.h,
      primaryColor: ts.primary,
      accentColor: ts.accent,
      emblem: ts.emblem,
      pleats: ts.pleats,
      foldDepth: ts.fold,
      swallowtail: ts.style === 'banner',
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    banner.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) banner.rotation.y = ts.rotY;
    midGroup.add(banner);
    if (typeof banner.update === 'function') {
      swayingFabrics.push({ handle: banner, phase: ts.phase, scale: ts.style === 'tapestry' ? 0.42 : 0.65 });
    }
  }

  // =========================================================================
  // 3. R4 地板融雪反光滩（H.createWetPuddleMirror，联动脚步涟漪）与全场景接触阴影扎根
  // =========================================================================
  const puddleEntries = [];
  const puddleSpecs = [
    // 左南门入口融雪木板湿渍
    { x: -13.15, z: 1.05, rx: 1.24, rz: 0.74, col: 0x9ac6ee, baseOp: 0.68, seed: 17 },
    // 右冰封峡谷前线铁大门入口融雪湿渍
    { x: 13.05, z: 0.55, rx: 1.32, rz: 0.78, col: 0x8cc2f2, baseOp: 0.74, seed: 29 },
    // 左后观景侧门脚印化雪湿渍
    { x: -11.85, z: -2.02, rx: 0.94, rz: 0.58, col: 0x9ecbf0, baseOp: 0.60, seed: 43 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: ps.baseOp,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.022, // 略高于原场景旧湿斑 y=0.018，零 Z-fighting
    });
    puddle.position.set(ps.x, 0, ps.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOp: ps.baseOp,
      lastRipple: -10,
    });
  }

  // 全场景家具、餐桌、长凳、吧台、壁炉座、酒桶、立柱接触阴影贴片（彻底去悬浮！）
  // (a) 中央壁炉座、防火石板、柴垛、火钳架
  addContactShadow(-0.6, -2.62, 4.95, 2.25, 0.46, { shape: 'rect', y: 0.008 });
  addContactShadow(2.12, -3.05, 1.25, 0.98, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-2.92, -2.80, 0.68, 0.68, 0.38, { shape: 'oval', y: 0.009 });

  // (b) 作战图下战情木案几 (-4.0, -2.95)
  addContactShadow(-4.0, -2.95, 2.75, 1.38, 0.44, { shape: 'rect', y: 0.009 });

  // (c) 长吧台底座、背后酒架、3 张高脚吧台凳
  addContactShadow(6.4, -1.58, 5.75, 1.48, 0.48, { shape: 'rect', y: 0.009 });
  addContactShadow(6.3, -3.32, 4.95, 0.95, 0.40, { shape: 'rect', y: 0.008 });
  [5.05, 6.45, 7.85].forEach((sx) => {
    addContactShadow(sx, -0.72, 0.86, 0.86, 0.42, { shape: 'oval', y: 0.009 });
  });

  // (d) 炉畔小圆木桌 (2.45, -0.25)
  addContactShadow(2.45, -0.25, 1.38, 1.38, 0.44, { shape: 'oval', y: 0.009 });

  // (e) 原场景两组橡木长餐桌及南北长凳
  [
    { x: -9.1, z: 1.55, rotY: 0.06 },
    { x: 10.2, z: 1.55, rotY: -0.08 },
  ].forEach((tb) => {
    addContactShadow(tb.x, tb.z, 2.85, 1.52, 0.46, { shape: 'rect', y: 0.009, rotY: tb.rotY });
    const s = Math.sin(tb.rotY);
    const c = Math.cos(tb.rotY);
    [-0.84, 0.84].forEach((bz) => {
      addContactShadow(tb.x + bz * s, tb.z + bz * c, 2.42, 0.66, 0.38, { shape: 'rect', y: 0.008, rotY: tb.rotY });
    });
  });

  // (f) 原场景前景角落木桶、雪地皮靴、后墙 8 根原木立柱、两侧前收口柱
  [-14.55, 14.55].forEach((kx) => {
    addContactShadow(kx, 2.62, 1.15, 1.15, 0.44, { shape: 'oval', y: 0.009 });
  });
  [-10.56, 1.36].forEach((bx) => {
    addContactShadow(bx, -3.14, 0.72, 0.56, 0.34, { shape: 'oval', y: 0.009 });
  });
  [-14.8, -10.5, -5.25, -2.55, 1.35, 5.15, 11.4, 14.8].forEach((px) => {
    addContactShadow(px, backZ + 0.42, 0.88, 0.82, 0.38, { shape: 'rect', y: 0.008 });
  });
  [-15.23, 15.23].forEach((ex) => {
    addContactShadow(ex, 2.72, 1.05, 1.05, 0.42, { shape: 'rect', y: 0.008 });
  });

  // (g) 深红毛绒地毯四周咬地柔影带 & 后墙踢脚柔影带
  addContactShadow(-0.6, -1.42, 6.9, 0.34, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(-0.6, 2.12, 6.9, 0.34, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(-4.02, 0.35, 0.38, 3.6, 0.26, { shape: 'rect', y: 0.007 });
  addContactShadow(2.82, 0.35, 0.38, 3.6, 0.26, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 4. 实时帧更新（零每帧 GC：挂毯微摆 + 前景锻铁灯芯呼吸 + 融雪滩脚步涟漪）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  const puddleEnv = { duskFactor: 0.35, nightFactor: 0.45, rainIntensity: 0.0 };
  let prevPlayerX = null;
  let prevPlayerZ = null;
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.4;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor !== undefined ? e.nightFactor : 0.7;

    // 4a. 前景 4 盏锻铁悬灯轻微气流摆动与暖琥珀灯芯呼吸
    const swayAmp = 0.02 + wind * 0.025;
    const warmBoost = 0.92 + night * 0.22 + dusk * 0.14;
    for (let i = 0; i < fgLanterns.length; i++) {
      const fl = fgLanterns[i];
      const ph = fl.phase;
      fl.pivot.rotation.z = Math.sin(elapsed * 1.15 + ph) * swayAmp;
      fl.pivot.rotation.x = Math.cos(elapsed * 0.85 + ph) * swayAmp * 0.55;
      const flick = 0.91 + 0.07 * Math.sin(elapsed * 8.4 + ph * 2.1) + 0.03 * Math.cos(elapsed * 14.3 + ph);
      fl.flame.scale.set(0.94 + 0.06 * Math.cos(elapsed * 9.0 + ph), Math.max(0.6, flick * 1.05), 0.94);
      fl.haloMat.opacity = Math.min(0.88, 0.58 * warmBoost * flick);
      const sc = 2.05 + 0.22 * flick;
      fl.halo.scale.set(sc, sc, 1);
    }
    mats.amberGlass.emissiveIntensity = 2.15 * warmBoost * (0.94 + 0.06 * Math.sin(elapsed * 7.6));

    // 4b. 壁炉前防火石板暖橘余光呼吸
    const hFlick = 0.88 + 0.08 * Math.sin(elapsed * 11.2) + 0.04 * Math.cos(elapsed * 17.5);
    hearthReflectMat.opacity = 0.30 * hFlick + night * 0.08;

    // 4c. 纹章挂毯室内暖气流轻柔微摆（软渲染隔帧分批）
    const nFab = swayingFabrics.length;
    if (nFab > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      const baseDraft = 0.18 + wind * 0.34;
      for (let i = start; i < nFab; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.scale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    // 4d. 3 处门口融雪木板反光滩：微反光调色 + 主角踩水脚步涟漪
    const px = typeof e.playerX === 'number' ? e.playerX : null;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : null;
    const moved = px !== null && pz !== null && prevPlayerX !== null && prevPlayerZ !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.014;
    prevPlayerX = px;
    prevPlayerZ = pz;

    puddleEnv.duskFactor = Math.max(0.28, dusk);
    puddleEnv.nightFactor = night * 0.65;
    puddleEnv.rainIntensity = (e.rainIntensity || 0) * 0.25;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, puddleEnv);
      if (moved && (elapsed - pe.lastRipple) > 0.36) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.92) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastRipple = elapsed;
        }
      }
    }

    frameTick++;
  }

  function dispose() {
    fgLanterns.length = 0;
    swayingFabrics.length = 0;
    puddleEntries.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/northwind_tavern/props.js
 * 北风堡炉火酒馆（northwind_tavern）— 英雄物品景、烟火微细节、动态呼吸与微交互层（R5 + R6 + R7 + R8）
 *
 * 核心职责：
 * 1. 可逆替换粗糙占位：隐藏原壁炉硬圆锥火焰、窗台方盒冬青枝、炉架倒锥草药束（dispose() 100% 复原），
 *    原位替换为多层 GLSL 炙烤炽焰火舌、层次松枝冬青花簇与捆绳干香草束。
 * 2. R5 三组英雄级核心细致物品景：
 *    ① 壁炉炙烤暖火与 LatheGeometry 铸铁双耳大炖锅（GLSL 滚沸炖汤 + 锻铁悬架 + 跃动炽焰 + 袅袅热气）；
 *    ② 热麦酒与炖锅橡木长桌（黄金构图位 (-2.35, 0, 1.92)：泡沫麦酒杯、铁皮炖汤钵、热麦包盘、三头烛台、
 *       H.createTeaServiceSet 雪瓷热茶变体、H.createDetailedBookstack 旅人账簿、H.createCarvedLanternPost 暖灯）；
 *    ③ 悬壁北风堡银狼铁木盾牌与交叉佩剑 + H.createOrnateFramePainting 赫兰雪原狩猎油画
 *       + CanvasTexture 手绘「北风堡悬赏与热汤菜单板」（带安全 document 防护）。
 * 3. R6 + R7：松枝花环与干香草束、木屑/酒单/雪碴散落、靠墙铜箍橡木酒桶、酒馆暖金光尘与全动态呼吸。
 * 4. R8：新增 2 处原著第三卷北风堡风情 [E] 微交互（炉边热麦酒炖锅长桌 / 悬壁北境银狼盾）。
 * 5. 严格零 import、零新增 PointLight、绝不托管 worldTex 共享贴图、明亮通透日系奇幻色彩、零每帧 GC。
 */

const ALE_TABLE_LINES = [
  '掀开铁皮炖锅盖子，滚烫的鹿肉根茎汤裹着迷迭香扑面而来。木杯里的热麦酒顶着一层绵密乳白泡沫，喝前先捂一捂冰凉的指尖。',
  '长桌角落摊着旅人留下的北境行军图与雪瓷热茶杯——茶壶里泡着微甜的干果红茶，在这座暴雪围城的小酒馆里，难得偷得片刻松快。',
  '烤得外壳酥脆的黑麦圆包旁放着切好的奶酪块。炉火烤得背脊发暖，若是外头没有风崖和峡谷等着，真想就这么坐到雪停。',
];

const WOLF_SHIELD_LINES = [
  '墙上那面铁包边橡木鸢盾早已磨出几道深浅剑痕，盾心的银狼徽记却擦得发亮——听老板说，那是早年驻守赫兰北线的老佣兵团留下的。',
  '壁炉火光掠过盾后交叉的长剑，剑脊映出清冷微光。刚才邻桌的斥候压低声音念叨，说冰封峡谷北口近来总能听见古怪的风啸声。',
  '伸手轻拂盾缘的银铆钉，铁木上还留着淡淡松脂与烟火气。北境佣兵们总爱把旧盾挂在炉火边，权当作给后来人的平安符。',
];

/** 多层 GLSL 炙烤炽焰火舌着色器（明亮暖橙-金黄-炽白，零 PointLight） */
function createHearthFlameShaderMat(THREE, tracker, seed = 0) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uBoost: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float tip = uv.y * uv.y;
        p.x += sin(uTime * 7.8 + uv.y * 5.2 + uSeed) * 0.085 * tip;
        p.z += cos(uTime * 6.4 + uv.y * 4.5 + uSeed * 1.7) * 0.055 * tip;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      uniform float uBoost;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 uv = vUv;
        float n1 = noise(vec2(uv.x * 4.2 + uSeed, uv.y * 3.6 - uTime * 3.4));
        float n2 = noise(vec2(uv.x * 8.5 - uSeed * 1.3, uv.y * 7.2 - uTime * 5.6));
        float turb = n1 * 0.62 + n2 * 0.38;

        // 火焰外轮廓：底部饱满圆润，向上收尖摇曳
        float dx = abs(uv.x - 0.5 + (turb - 0.5) * 0.24 * uv.y);
        float halfW = mix(0.42, 0.05, pow(uv.y, 0.85)) * (0.82 + 0.34 * turb);
        float shape = smoothstep(halfW, halfW * 0.18, dx) * smoothstep(1.0, 0.72, uv.y) * smoothstep(0.0, 0.14, uv.y);

        // 明亮通透三段火色：炽白焰心 -> 亮金黄 -> 暖橘红边缘
        float core = smoothstep(0.55, 0.06, length((uv - vec2(0.5, 0.24)) * vec2(1.9, 1.25)));
        vec3 col = mix(vec3(1.0, 0.34, 0.06), vec3(1.0, 0.76, 0.22), clamp(shape * 0.9 + turb * 0.45, 0.0, 1.0));
        col = mix(col, vec3(1.0, 0.96, 0.76), core * 0.88);

        float alpha = clamp(shape * (0.78 + 0.22 * turb) * uBoost, 0.0, 0.96);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** 铸铁炖锅滚沸浓汤 GLSL 着色器（金红肉汤 + 冒泡翻滚光点） */
function createSimmeringStewShaderMat(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 1.0 },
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
      uniform float uHeat;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.7, 289.3))) * 43758.5453);
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        // 锅心暖金浓汤，锅沿微深炖汁
        vec3 deepStew = vec3(0.58, 0.20, 0.06);
        vec3 brightStew = vec3(0.96, 0.48, 0.14);
        float swirl = 0.5 + 0.5 * sin(r * 7.5 - uTime * 2.4 + atan(p.y, p.x) * 2.0);
        vec3 col = mix(brightStew, deepStew, smoothstep(0.15, 0.98, r));
        col += vec3(0.24, 0.12, 0.02) * swirl * uHeat;

        // 持续咕嘟翻滚的小气泡高光
        float bubbles = 0.0;
        for (int i = 0; i < 4; i++) {
          float fi = float(i);
          vec2 cell = vec2(cos(fi * 2.1 + 0.4), sin(fi * 2.7 + 0.9)) * (0.22 + fi * 0.13);
          float cycle = fract(uTime * (0.65 + fi * 0.17) + fi * 0.31);
          float rad = 0.03 + cycle * 0.11;
          float d = length(p - cell);
          float ring = smoothstep(0.026, 0.0, abs(d - rad)) * (1.0 - cycle);
          bubbles += ring;
        }
        col += vec3(1.0, 0.86, 0.54) * bubbles * 0.72 * uHeat;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
}

/** 安全构建银狼纹章盾面 CanvasTexture（无 DOM 环境下自动返回 null） */
function createWolfCrestTex(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');

  // 深北境钴蓝底漆 + 木纹拉丝
  const bg = g.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#1e3c6b');
  bg.addColorStop(0.55, '#172e54');
  bg.addColorStop(1, '#10203d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);

  g.strokeStyle = 'rgba(255,255,255,0.06)';
  g.lineWidth = 3;
  for (let x = 24; x < 512; x += 28) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 512);
    g.stroke();
  }

  // 外圈香槟金饰线与十字寒星纹
  g.strokeStyle = '#e6c26e';
  g.lineWidth = 10;
  g.strokeRect(28, 28, 456, 456);
  g.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(256, 48); g.lineTo(256, 464);
  g.moveTo(64, 240); g.lineTo(448, 240);
  g.stroke();

  // 居中银白霜狼头纹章剪影（简洁醒目、清晰可读）
  g.save();
  g.translate(256, 250);
  g.fillStyle = '#e8f3ff';
  g.strokeStyle = '#93c5fd';
  g.lineWidth = 6;
  g.beginPath();
  // 双耳与狼首轮廓
  g.moveTo(-78, -128);
  g.lineTo(-34, -68);
  g.lineTo(0, -82);
  g.lineTo(34, -68);
  g.lineTo(78, -128);
  g.lineTo(94, -36);
  g.lineTo(116, 10);
  g.lineTo(76, 46);
  g.lineTo(54, 106);
  g.lineTo(0, 146);
  g.lineTo(-54, 106);
  g.lineTo(-76, 46);
  g.lineTo(-116, 10);
  g.lineTo(-94, -36);
  g.closePath();
  g.fill();
  g.stroke();

  // 颊毛刻线与冰蓝双眸
  g.strokeStyle = '#1e3c6b';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(-58, -10); g.lineTo(-20, 6);
  g.moveTo(58, -10); g.lineTo(20, 6);
  g.moveTo(0, 26); g.lineTo(0, 96);
  g.stroke();

  g.fillStyle = '#38bdf8';
  g.beginPath();
  g.moveTo(-52, -16); g.lineTo(-18, -2); g.lineTo(-42, 6); g.closePath(); g.fill();
  g.beginPath();
  g.moveTo(52, -16); g.lineTo(18, -2); g.lineTo(42, 6); g.closePath(); g.fill();

  // 狼鼻暗蓝三角
  g.fillStyle = '#162b4f';
  g.beginPath();
  g.moveTo(-18, 72); g.lineTo(18, 72); g.lineTo(0, 96); g.closePath(); g.fill();
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 安全构建手绘粉笔「北风堡悬赏与热汤菜单板」CanvasTexture */
function createTavernMenuBoardTex(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const g = c.getContext('2d');

  // 温暖深胡桃黑板底（避免纯黑死黑，带暖灰木板肌理）
  const bg = g.createLinearGradient(0, 0, 0, 640);
  bg.addColorStop(0, '#2a2623');
  bg.addColorStop(0.5, '#24201e');
  bg.addColorStop(1, '#1e1a18');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 640);

  // 粉笔内双边框
  g.strokeStyle = '#e8c474';
  g.lineWidth = 6;
  g.strokeRect(20, 20, 472, 600);
  g.strokeStyle = 'rgba(248, 240, 220, 0.45)';
  g.lineWidth = 2;
  g.strokeRect(32, 32, 448, 576);

  // 标题
  g.fillStyle = '#fde68a';
  g.textAlign = 'center';
  g.font = 'bold 34px "Microsoft YaHei", Georgia, serif';
  g.fillText('北风堡 · 炉火菜单', 256, 86);
  g.fillStyle = '#bae6fd';
  g.font = 'italic 16px Georgia, serif';
  g.fillText('✦ WARM HEARTH & NORTHERN BOUNTIES ✦', 256, 116);

  // 分隔线
  g.strokeStyle = '#e8c474';
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(64, 136); g.lineTo(448, 136); g.stroke();

  // 今日热汤菜单
  g.textAlign = 'left';
  g.fillStyle = '#ffedd5';
  g.font = 'bold 24px "Microsoft YaHei", serif';
  g.fillText('【今日热食】', 56, 178);

  const items = [
    ['铁锅炖雪鹿肉浓汤', '4 铜'],
    ['肉桂蜂蜜热麦酒', '3 铜'],
    ['炙烤黑麦圆包配奶酪', '2 铜'],
    ['雪原干果热红茶（壶）', '5 铜'],
  ];
  g.font = '22px "Microsoft YaHei", serif';
  for (let i = 0; i < items.length; i++) {
    const y = 222 + i * 44;
    g.fillStyle = '#f5f0e4';
    g.textAlign = 'left';
    g.fillText('· ' + items[i][0], 60, y);
    g.fillStyle = '#fcd34d';
    g.textAlign = 'right';
    g.fillText(items[i][1], 448, y);
  }

  // 下半部悬赏通告纸片贴纸
  g.fillStyle = '#efe0be';
  g.fillRect(54, 396, 404, 184);
  g.strokeStyle = '#8a5a2b';
  g.lineWidth = 3;
  g.strokeRect(54, 396, 404, 184);

  // 四角红蜡印点缀
  g.fillStyle = '#b91c1c';
  g.beginPath(); g.arc(256, 404, 11, 0, Math.PI * 2); g.fill();

  g.fillStyle = '#5c2118';
  g.textAlign = 'center';
  g.font = 'bold 24px "Microsoft YaHei", serif';
  g.fillText('北境佣兵悬赏公告', 256, 444);

  g.fillStyle = '#2e2014';
  g.textAlign = 'left';
  g.font = '19px "Microsoft YaHei", serif';
  g.fillText('① 冰封峡谷北口·霜狼斥候动向', 76, 488);
  g.fillText('② 风崖前哨补给车队护送（急）', 76, 524);
  g.fillStyle = '#1e4e79';
  g.font = 'bold 18px "Microsoft YaHei", serif';
  g.fillText('—— 详情请询吧台或赫兰战情图', 76, 560);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'northwind_tavern_layer_props';

  const restorers = [];
  const updaters = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

  // =========================================================================
  // 0. 可逆隐藏原场景粗糙低模占位件（硬圆锥火苗 / 窗台绿方盒冬青 / 炉架倒锥草药）
  //    严禁触碰任何出口、交互光环或 PointLight；dispose() 100% 原样复原！
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // (a) 原壁炉 3 个低模硬圆锥火焰 (ConeGeometry radialSegments=7, MeshBasicMaterial, 炉膛内)
      if (
        gType === 'ConeGeometry' &&
        (params.radialSegments || 0) === 7 &&
        obj.material &&
        obj.material.isMeshBasicMaterial &&
        tmpWorld.x > -1.35 && tmpWorld.x < 0.15 &&
        tmpWorld.y > 0.15 && tmpWorld.y < 1.25 &&
        tmpWorld.z > -3.7 && tmpWorld.z < -2.6
      ) {
        hideTemporarily(obj);
        return;
      }

      // (b) 原双窗台粗糙绿色方盒冬青枝 (BoxGeometry 0.95 x 0.08 x 0.16)
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 0.95) < 0.05 &&
        Math.abs((params.height || 0) - 0.08) < 0.02 &&
        Math.abs((params.depth || 0) - 0.16) < 0.03 &&
        tmpWorld.y > 1.3 && tmpWorld.y < 1.9
      ) {
        hideTemporarily(obj);
        return;
      }

      // (c) 原壁炉架下缘两个粗糙倒圆锥草药束 (ConeGeometry r=0.09, h=0.34, radialSegments=6)
      if (
        gType === 'ConeGeometry' &&
        (params.radialSegments || 0) === 6 &&
        Math.abs((params.radius || 0) - 0.09) < 0.02 &&
        Math.abs((params.height || 0) - 0.34) < 0.04 &&
        tmpWorld.y > 1.9 && tmpWorld.y < 2.6 &&
        tmpWorld.z > -3.2 && tmpWorld.z < -2.3
      ) {
        hideTemporarily(obj);
      }
    });
  }

  // =========================================================================
  // 共享明亮通透 PBR 材质库（绝不将共享 worldTex 贴图传入 tracker.tex()）
  // =========================================================================
  const woodBump = (worldTex && worldTex.bumps ? (worldTex.bumps.wood || worldTex.bumps.walnut) : null) || null;
  const woodRough = (worldTex && worldTex.roughness ? (worldTex.roughness.wood || worldTex.roughness.walnut) : null) || null;
  const ironBump = (worldTex && worldTex.bumps ? worldTex.bumps.iron : null) || null;
  const ironRough = (worldTex && worldTex.roughness ? worldTex.roughness.iron : null) || null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const mats = {
    oakTable: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x865632,
      emissive: new THREE.Color(0x221107),
      emissiveIntensity: 0.14,
      bumpMap: woodBump,
      bumpScale: 0.026,
      roughnessMap: woodRough,
      roughness: 0.56,
      metalness: 0.05,
    })),
    oakDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5d3920,
      emissive: new THREE.Color(0x1a0d05),
      emissiveIntensity: 0.12,
      bumpMap: woodBump,
      bumpScale: 0.022,
      roughness: 0.64,
      metalness: 0.05,
    })),
    castIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x343a46,
      emissive: new THREE.Color(0x1a1210),
      emissiveIntensity: 0.14,
      bumpMap: ironBump,
      bumpScale: 0.024,
      roughnessMap: ironRough,
      roughness: 0.42,
      metalness: 0.78,
    })),
    steelSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0dceb,
      roughness: 0.24,
      metalness: 0.90,
    })),
    brassGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6be68,
      emissive: new THREE.Color(0x302006),
      emissiveIntensity: 0.12,
      roughness: 0.28,
      metalness: 0.86,
    })),
    copper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd47d4a,
      roughness: 0.30,
      metalness: 0.82,
    })),
    foamCream: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      emissive: new THREE.Color(0xfff1cc),
      emissiveIntensity: 0.14,
      roughness: 0.68,
    })),
    breadCrust: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc27c3a,
      roughness: 0.76,
    })),
    cheeseGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbd34d,
      roughness: 0.50,
    })),
    stewLiquid: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd96b27,
      emissive: new THREE.Color(0xd95816),
      emissiveIntensity: 0.62,
      roughness: 0.20,
    })),
    wax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfef4d4,
      roughness: 0.56,
    })),
    flameCore: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff2a8 })),
    charcoalGlow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x451a0a,
      emissive: new THREE.Color(0xff5a18),
      emissiveIntensity: 2.35,
      roughness: 0.82,
    })),
    herbDry: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c7340,
      roughness: 0.86,
    })),
    herbFlower: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c97e,
      roughness: 0.74,
    })),
    berryRed: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: new THREE.Color(0x6b0f14),
      emissiveIntensity: 0.18,
      roughness: 0.36,
    })),
  };

  // =========================================================================
  // 1. R5 英雄级核心道具 ①：壁炉炙烤暖火 + 锻铁悬架 + LatheGeometry 铸铁双耳炖锅
  //    位于中央壁炉口 (-0.6, 0.22, -3.14)，替换原粗糙硬圆锥火苗！
  // =========================================================================
  const hearthPotGroup = new THREE.Group();
  hearthPotGroup.name = 'northwind_props_hearth_cauldron_fire';
  hearthPotGroup.position.set(-0.6, 0.22, -3.14);
  group.add(hearthPotGroup);

  // 1a. 跨炉膛锻铁悬架（双侧铸铁撑柱 + 雕花横梁 + 挂锅铁链与 S 铁钩）
  const standPostGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 1.56, 8));
  [-0.78, 0.78].forEach((sx) => {
    const post = new THREE.Mesh(standPostGeo, mats.castIron);
    post.position.set(sx, 0.78, 0.04);
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.095, 0.06, 8)), mats.castIron);
    foot.position.set(sx, 0.03, 0.04);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 8, 8)), mats.brassGold);
    finial.position.set(sx, 1.58, 0.04);
    hearthPotGroup.add(post, foot, finial);
  });
  const crossBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 1.66, 8)), mats.castIron);
  crossBar.rotation.z = Math.PI * 0.5;
  crossBar.position.set(0, 1.52, 0.04);
  const hangChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 6)), mats.castIron);
  hangChain.position.set(0, 1.31, 0.04);
  const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.014, 6, 12)), mats.castIron);
  hookRing.position.set(0, 1.09, 0.04);
  hearthPotGroup.add(crossBar, hangChain, hookRing);

  // 1b. LatheGeometry 铸铁双耳大炖锅（带提梁弧环、翻边锅沿、双环耳与 GLSL 滚沸炖汤）
  const cauldronPivot = new THREE.Group();
  cauldronPivot.position.set(0, 1.08, 0.04);

  const cauldronProfile = [
    new THREE.Vector2(0.002, -0.44),
    new THREE.Vector2(0.18, -0.43),
    new THREE.Vector2(0.32, -0.34),
    new THREE.Vector2(0.38, -0.18),
    new THREE.Vector2(0.35, -0.02),
    new THREE.Vector2(0.31, 0.06),
    new THREE.Vector2(0.36, 0.10),
    new THREE.Vector2(0.34, 0.12),
    new THREE.Vector2(0.28, 0.06),
  ];
  const cauldronMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cauldronProfile, 24)), mats.castIron);
  cauldronMesh.castShadow = true;
  cauldronPivot.add(cauldronMesh);

  // 锅身暖铜加固腰箍与双侧锻铁环耳
  const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.376, 0.014, 6, 24)), mats.copper);
  potBand.rotation.x = Math.PI * 0.5;
  potBand.position.y = -0.18;
  cauldronPivot.add(potBand);

  [-1, 1].forEach((side) => {
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.34, -0.06, 0),
      new THREE.Vector3(side * 0.45, -0.01, 0),
      new THREE.Vector3(side * 0.45, -0.14, 0),
      new THREE.Vector3(side * 0.36, -0.18, 0),
    ]);
    const ear = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earCurve, 12, 0.018, 6, false)), mats.castIron);
    cauldronPivot.add(ear);
  });

  // 提梁大铁弧环（连接挂钩与锅耳）
  const bailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.05, 0),
    new THREE.Vector3(-0.24, 0.24, 0),
    new THREE.Vector3(0, 0.31, 0),
    new THREE.Vector3(0.24, 0.24, 0),
    new THREE.Vector3(0.34, 0.05, 0),
  ]);
  const bail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bailCurve, 18, 0.015, 6, false)), mats.castIron);
  cauldronPivot.add(bail);

  // 锅内滚沸金红炖汤 GLSL 液面 + 斜靠长木汤勺
  const stewShaderMat = createSimmeringStewShaderMat(THREE, tracker);
  const stewDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.295, 22)), stewShaderMat);
  stewDisc.rotation.x = -Math.PI * 0.5;
  stewDisc.position.y = 0.05;
  const potLadle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.56, 7)), mats.oakTable);
  potLadle.position.set(0.16, 0.16, 0.04);
  potLadle.rotation.z = -0.44;
  cauldronPivot.add(stewDisc, potLadle);

  hearthPotGroup.add(cauldronPivot);

  // 1c. 炉底交错焦裂松木柴堆 + 4 层交错 GLSL 炙烤火舌（替代原硬圆锥火苗，明亮暖橙！）
  const charLogGeo = tracker.geo(new THREE.CylinderGeometry(0.072, 0.084, 0.92, 8));
  const charLogSpecs = [
    { x: -0.22, y: 0.10, z: 0.04, rx: 0.12, ry: 0.32, rz: Math.PI * 0.5 - 0.16 },
    { x: 0.24, y: 0.12, z: -0.02, rx: -0.1, ry: -0.28, rz: Math.PI * 0.5 + 0.18 },
    { x: 0.0, y: 0.20, z: 0.08, rx: 0.22, ry: 0.15, rz: Math.PI * 0.5 + 0.06 },
  ];
  for (let i = 0; i < charLogSpecs.length; i++) {
    const cl = charLogSpecs[i];
    const m = new THREE.Mesh(charLogGeo, mats.charcoalGlow);
    m.position.set(cl.x, cl.y, cl.z);
    m.rotation.set(cl.rx, cl.ry, cl.rz);
    hearthPotGroup.add(m);
  }

  const flameMats = [];
  const flameSpecs = [
    { x: 0.0, y: 0.58, z: 0.12, w: 1.05, h: 1.06, ry: 0.0, seed: 0.0 },
    { x: -0.30, y: 0.52, z: 0.06, w: 0.78, h: 0.88, ry: 0.42, seed: 1.9 },
    { x: 0.30, y: 0.54, z: 0.06, w: 0.80, h: 0.92, ry: -0.44, seed: 3.7 },
    { x: 0.02, y: 0.62, z: -0.02, w: 0.96, h: 0.98, ry: 0.22, seed: 5.2 },
  ];
  for (let i = 0; i < flameSpecs.length; i++) {
    const fs = flameSpecs[i];
    const fm = createHearthFlameShaderMat(THREE, tracker, fs.seed);
    const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fs.w, fs.h, 6, 10)), fm);
    mesh.position.set(fs.x, fs.y, fs.z);
    mesh.rotation.y = fs.ry;
    hearthPotGroup.add(mesh);
    flameMats.push(fm);
  }

  // 锅口袅袅升腾炖汤热气白雾池（InstancedMesh 零 GC）
  const POT_STEAM_CNT = isSoftware ? 14 : 22;
  const potSteamGeo = tracker.geo(new THREE.PlaneGeometry(0.46, 0.46));
  const potSteamMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xfff5e4,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const potSteamInst = new THREE.InstancedMesh(potSteamGeo, potSteamMat, POT_STEAM_CNT);
  const potSteamMeta = [];
  for (let i = 0; i < POT_STEAM_CNT; i++) {
    potSteamMeta.push({
      ox: ((i * 73) % 100 / 100 - 0.5) * 0.34,
      oz: ((i * 41) % 100 / 100 - 0.5) * 0.28,
      h: (i / POT_STEAM_CNT) * 1.45,
      spd: 0.34 + (i % 5) * 0.06,
      phase: i * 1.37,
      scale: 0.55 + (i % 4) * 0.18,
    });
  }
  hearthPotGroup.add(potSteamInst);

  // =========================================================================
  // 2. R5 英雄级核心道具 ②：热麦酒与炖锅橡木长桌（黄金构图位 (-2.35, 0, 1.92)）
  //    完美容纳 hero & props 双机位焦点，并保持中央主横通道与出生点完全畅通！
  // =========================================================================

  /** 通用精雕道具装配器：箍铁橡木麦酒杯（带蓬松泡沫顶层） */
  const mugProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.072, 0.065),
    new THREE.Vector2(0.068, 0.14),
    new THREE.Vector2(0.062, 0.185),
    new THREE.Vector2(0.056, 0.185),
    new THREE.Vector2(0.052, 0.14),
  ];
  const aleMugGeo = tracker.geo(new THREE.LatheGeometry(mugProfile, 14));
  const aleHoopGeo = tracker.geo(new THREE.TorusGeometry(0.069, 0.006, 6, 16));
  aleHoopGeo.rotateX(Math.PI * 0.5);
  const aleHandleGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.064, 0.15, 0),
    new THREE.Vector3(0.115, 0.14, 0),
    new THREE.Vector3(0.118, 0.07, 0),
    new THREE.Vector3(0.068, 0.045, 0),
  ]), 10, 0.010, 6, false));
  const foamCapGeo = tracker.geo(new THREE.SphereGeometry(0.064, 10, 8));
  const foamPuffGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 6));

  function createAleMug({ rotY = 0, scale = 1.0 } = {}) {
    const mg = new THREE.Group();
    const body = new THREE.Mesh(aleMugGeo, mats.oakTable);
    const h1 = new THREE.Mesh(aleHoopGeo, mats.castIron);
    h1.position.y = 0.042;
    const h2 = new THREE.Mesh(aleHoopGeo, mats.castIron);
    h2.position.y = 0.142;
    const handle = new THREE.Mesh(aleHandleGeo, mats.oakDark);
    const foam = new THREE.Mesh(foamCapGeo, mats.foamCream);
    foam.scale.set(1.0, 0.48, 1.0);
    foam.position.y = 0.188;
    // 溢出杯沿的蓬松泡沫滴
    const drip = new THREE.Mesh(foamPuffGeo, mats.foamCream);
    drip.position.set(-0.052, 0.172, 0.024);
    drip.scale.set(0.85, 1.25, 0.85);
    mg.add(body, h1, h2, handle, foam, drip);
    mg.rotation.y = rotY;
    if (scale !== 1.0) mg.scale.setScalar(scale);
    return mg;
  }

  /** 通用精雕道具装配器：铸铁炖汤钵 + 暖橙肉汤 + 木勺 */
  const bowlProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.125, 0.036),
    new THREE.Vector2(0.145, 0.095),
    new THREE.Vector2(0.134, 0.098),
    new THREE.Vector2(0.115, 0.042),
  ];
  const stewBowlGeo = tracker.geo(new THREE.LatheGeometry(bowlProfile, 16));
  const stewDiscSmallGeo = tracker.geo(new THREE.CircleGeometry(0.128, 14));
  stewDiscSmallGeo.rotateX(-Math.PI * 0.5);

  function createStewBowl({ rotY = 0, scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    const bowl = new THREE.Mesh(stewBowlGeo, mats.castIron);
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.006, 6, 16)), mats.copper);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.095;
    const soup = new THREE.Mesh(stewDiscSmallGeo, mats.stewLiquid);
    soup.position.y = 0.082;
    const spoon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.012, 0.024)), mats.oakTable);
    spoon.position.set(0.09, 0.105, 0.02);
    spoon.rotation.set(0, 0.3, 0.34);
    bg.add(bowl, rim, soup, spoon);
    bg.rotation.y = rotY;
    if (scale !== 1.0) bg.scale.setScalar(scale);
    return bg;
  }

  /** 通用精雕道具装配器：热麦包与奶酪木砧盘 */
  function createBreadPlatter({ rotY = 0, scale = 1.0 } = {}) {
    const pg = new THREE.Group();
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.20, 0.026, 16)), mats.oakTable);
    plate.position.y = 0.013;
    const loaf = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.115, 12, 8)), mats.breadCrust);
    loaf.scale.set(1.22, 0.62, 0.92);
    loaf.position.set(-0.04, 0.068, -0.02);
    // 麦包顶面十字割纹高光
    const score1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.012, 0.018)), mats.foamCream);
    score1.position.set(-0.04, 0.132, -0.02);
    const score2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.012, 0.12)), mats.foamCream);
    score2.position.set(-0.04, 0.132, -0.02);
    // 金黄奶酪楔块 + 精钢短餐刀
    const cheese = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.078, 0.065, 3)), mats.cheeseGold);
    cheese.position.set(0.10, 0.058, 0.05);
    cheese.rotation.y = 0.6;
    const knifeBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.006, 0.022)), mats.steelSilver);
    knifeBlade.position.set(0.04, 0.032, 0.12);
    knifeBlade.rotation.y = -0.35;
    pg.add(plate, loaf, score1, score2, cheese, knifeBlade);
    pg.rotation.y = rotY;
    if (scale !== 1.0) pg.scale.setScalar(scale);
    return pg;
  }

  // 构建英雄级热麦酒与炖锅橡木长桌（位于 (-2.35, 0, 1.72)，南北长凳严格落于 walkBounds z<=2.50 内）
  const heroTable = new THREE.Group();
  heroTable.name = 'northwind_props_hero_ale_stew_table';
  heroTable.position.set(-2.35, 0, 1.72);
  heroTable.rotation.y = 0.05;
  group.add(heroTable);

  const tbTopY = 0.78;
  // 倒角厚橡木桌面 + 锻铁包角 + 粗壮桌腿斜撑
  const topSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.10, 0.86)), mats.oakTable);
  topSlab.position.y = tbTopY - 0.05;
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  heroTable.add(topSlab);

  // 桌面四角锻铁包角条
  [[-0.91, -0.40], [0.91, -0.40], [-0.91, 0.40], [0.91, 0.40]].forEach(([cx, cz]) => {
    const corner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.108, 0.10)), mats.castIron);
    corner.position.set(cx, tbTopY - 0.05, cz);
    heroTable.add(corner);
  });

  // 两侧厚实 H 型橡木桌脚 + 底部联撑横木
  const tLegGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.72, 0.12));
  [[-0.76, -0.30], [0.76, -0.30], [-0.76, 0.30], [0.76, 0.30]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tLegGeo, mats.oakDark);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    heroTable.add(leg);
  });
  const tStretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.075, 0.09)), mats.oakDark);
  tStretcher.position.y = 0.20;
  heroTable.add(tStretcher);

  // 南北矮橡木长凳（贴合长桌，留出畅通北侧通道）
  const benchPlankGeo = tracker.geo(new THREE.BoxGeometry(1.56, 0.065, 0.28));
  const benchFootGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.42, 0.24));
  [-0.64, 0.64].forEach((bz) => {
    const bp = new THREE.Mesh(benchPlankGeo, mats.oakTable);
    bp.position.set(0, 0.43, bz);
    heroTable.add(bp);
    [-0.58, 0.58].forEach((bx) => {
      const bf = new THREE.Mesh(benchFootGeo, mats.oakDark);
      bf.position.set(bx, 0.21, bz);
      heroTable.add(bf);
    });
  });

  // 长桌与长凳落地接触阴影
  heroTable.add(H.createContactShadowDecal(tracker, { w: 2.35, d: 1.85, opacity: 0.48, shape: 'rect', y: 0.009 }));

  // 桌面精雕物品阵（y = tbTopY）
  const mugA = createAleMug({ rotY: 0.4, scale: 1.04 });
  mugA.position.set(-0.56, tbTopY, 0.18);
  const mugB = createAleMug({ rotY: -0.9, scale: 0.96 });
  mugB.position.set(-0.32, tbTopY, -0.18);
  const mugC = createAleMug({ rotY: 2.1, scale: 1.0 });
  mugC.position.set(0.24, tbTopY, 0.24);
  heroTable.add(mugA, mugB, mugC);

  const bowlA = createStewBowl({ rotY: 0.3, scale: 1.05 });
  bowlA.position.set(-0.08, tbTopY, 0.04);
  const bowlB = createStewBowl({ rotY: -1.2, scale: 0.92 });
  bowlB.position.set(0.28, tbTopY, -0.16);
  heroTable.add(bowlA, bowlB);

  const platter = createBreadPlatter({ rotY: 0.2, scale: 1.02 });
  platter.position.set(-0.48, tbTopY, -0.02);
  heroTable.add(platter);

  // 三头滴蜡黄铜烛台（零新增 PointLight，暖金自发光 + glowDisc）
  const candelabra = new THREE.Group();
  candelabra.position.set(0.06, tbTopY, -0.24);
  const candBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.088, 0.045, 10)), mats.brassGold);
  candBase.position.y = 0.022;
  const candStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.024, 0.22, 8)), mats.brassGold);
  candStem.position.y = 0.14;
  candelabra.add(candBase, candStem);
  const tableFlames = [];
  [[-0.08, 0.24, 0.13], [0, 0.28, 0.16], [0.08, 0.23, 0.12]].forEach(([cx, baseY, wh], idx) => {
    const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.022, 0.018, 8)), mats.brassGold);
    dish.position.set(cx, baseY, 0);
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, wh, 7)), mats.wax);
    wax.position.set(cx, baseY + wh * 0.5, 0);
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.018, 0.068, 6)), mats.flameCore);
    fl.position.set(cx, baseY + wh + 0.032, 0);
    candelabra.add(dish, wax, fl);
    tableFlames.push({ mesh: fl, phase: idx * 2.1 });
  });
  const tableCandHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffce6e,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tableCandHalo = new THREE.Sprite(tableCandHaloMat);
  tableCandHalo.position.set(0, 0.44, 0);
  tableCandHalo.scale.set(1.18, 1.18, 1);
  candelabra.add(tableCandHalo);
  heroTable.add(candelabra);

  // 北境雪瓷热红茶变体（H.createTeaServiceSet）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.54,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe4bd64,
    accentBlue: 0x1e56a8,
  });
  teaSet.position.set(0.64, tbTopY + 0.002, 0.06);
  teaSet.rotation.y = -0.35;
  heroTable.add(teaSet);

  // 旅人账簿与北境行军地图（H.createDetailedBookstack）
  const ledgerStack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.54,
    seed: 19,
    withShadow: true,
  });
  ledgerStack.position.set(-0.78, tbTopY + 0.002, 0.16);
  ledgerStack.rotation.y = 0.24;
  heroTable.add(ledgerStack);

  // 交互时桌面暖金光晕与碗口热气
  const tablePulseHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffb84d,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tablePulseHalo = new THREE.Sprite(tablePulseHaloMat);
  tablePulseHalo.position.set(-0.08, tbTopY + 0.36, 0.04);
  tablePulseHalo.scale.set(1.8, 1.35, 1);
  heroTable.add(tablePulseHalo);

  // 桌旁锻铁雕花暖灯柱（H.createCarvedLanternPost，显式 withLight: false 绝不超 PointLight 预算！）
  const tableLanternPost = H.createCarvedLanternPost(tracker, {
    height: 2.02,
    style: 'curved',
    color: 0xffcf74,
    ironColor: 0x2e3542,
    goldTrim: true,
    withLight: false,
    withShadow: true,
    scale: 0.88,
  });
  tableLanternPost.position.set(-3.52, 0, 1.74);
  tableLanternPost.rotation.y = 0.12;
  group.add(tableLanternPost);

  // 为原场景左右两张酒桌 (tableSet1, tableSet2, 桌面顶 y=0.84) 同步补强泡沫麦酒杯与炖汤钵（精准避开既有酒壶/油灯/闲书）
  const sideTable1Props = new THREE.Group();
  sideTable1Props.position.set(-9.1, 0.84, 1.55);
  sideTable1Props.rotation.y = 0.06;
  const s1Bowl = createStewBowl({ rotY: 0.5, scale: 0.96 });
  s1Bowl.position.set(-0.18, 0, -0.26);
  const s1Platter = createBreadPlatter({ rotY: -0.4, scale: 0.90 });
  s1Platter.position.set(-0.78, 0, 0.24);
  const s1Mug = createAleMug({ rotY: 1.2, scale: 0.96 });
  s1Mug.position.set(0.32, 0, 0.28);
  sideTable1Props.add(s1Bowl, s1Platter, s1Mug);
  group.add(sideTable1Props);

  const sideTable2Props = new THREE.Group();
  sideTable2Props.position.set(10.2, 0.84, 1.55);
  sideTable2Props.rotation.y = -0.08;
  const s2Bowl = createStewBowl({ rotY: -0.6, scale: 0.96 });
  s2Bowl.position.set(-0.20, 0, -0.26);
  const s2Platter = createBreadPlatter({ rotY: 0.8, scale: 0.92 });
  s2Platter.position.set(0.66, 0, 0.20);
  const s2Mug = createAleMug({ rotY: -0.5, scale: 0.96 });
  s2Mug.position.set(-0.82, 0, 0.22);
  sideTable2Props.add(s2Bowl, s2Platter, s2Mug);
  group.add(sideTable2Props);

  // =========================================================================
  // 3. R5 英雄级核心道具 ③：悬壁北风堡银狼铁木盾牌与交叉佩剑 + 油画 + 手绘悬赏菜单板
  // =========================================================================

  // 3a. 悬壁银狼铁木盾牌与交叉佩剑挂架（位于 (2.45, 2.96, -3.50)，正对 hero/near 镜头！）
  const wolfShieldGroup = new THREE.Group();
  wolfShieldGroup.name = 'northwind_props_wolf_shield_rack';
  wolfShieldGroup.position.set(2.45, 2.96, -3.50);
  group.add(wolfShieldGroup);

  // 菱形焦木壁挂背板
  const backPlaque = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 1.18, 0.08)), mats.oakDark);
  backPlaque.rotation.z = Math.PI * 0.25;
  backPlaque.position.z = 0.02;
  wolfShieldGroup.add(backPlaque);

  // 盾后两柄交叉精钢北境佩剑
  function buildCrossedSword(angleZ) {
    const sg = new THREE.Group();
    sg.rotation.z = angleZ;
    const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 1.48, 0.018)), mats.steelSilver);
    blade.position.y = 0.18;
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.18, 4)), mats.steelSilver);
    tip.position.y = 1.01;
    tip.rotation.y = Math.PI * 0.25;
    tip.scale.set(1.0, 1.0, 0.25);
    const guard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.045, 0.048)), mats.brassGold);
    guard.position.y = -0.54;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.26, 8)), mats.oakDark);
    grip.position.y = -0.69;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.brassGold);
    pommel.position.y = -0.84;
    sg.add(blade, tip, guard, grip, pommel);
    return sg;
  }
  const swordL = buildCrossedSword(0.58);
  swordL.position.z = 0.07;
  const swordR = buildCrossedSword(-0.58);
  swordR.position.z = 0.095;
  wolfShieldGroup.add(swordL, swordR);

  // ExtrudeGeometry 鸢盾形重装铁木盾牌
  const kiteShape = new THREE.Shape();
  kiteShape.moveTo(0, -0.68);
  kiteShape.quadraticCurveTo(0.46, -0.32, 0.50, 0.36);
  kiteShape.quadraticCurveTo(0.32, 0.56, 0, 0.60);
  kiteShape.quadraticCurveTo(-0.32, 0.56, -0.50, 0.36);
  kiteShape.quadraticCurveTo(-0.46, -0.32, 0, -0.68);
  kiteShape.closePath();

  const shieldRimGeo = tracker.geo(new THREE.ExtrudeGeometry(kiteShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  const shieldRimMesh = new THREE.Mesh(shieldRimGeo, mats.steelSilver);
  shieldRimMesh.position.z = 0.11;
  shieldRimMesh.castShadow = true;
  wolfShieldGroup.add(shieldRimMesh);

  // 盾面银狼纹章彩绘层（规范化 UV 到 [0..1]）
  const shieldFaceGeo = tracker.geo(new THREE.ShapeGeometry(kiteShape, 20));
  const sfPos = shieldFaceGeo.attributes.position;
  const sfUv = shieldFaceGeo.attributes.uv;
  for (let i = 0; i < sfPos.count; i++) {
    sfUv.setXY(i, (sfPos.getX(i) + 0.52) / 1.04, (sfPos.getY(i) + 0.70) / 1.32);
  }
  sfUv.needsUpdate = true;
  const wolfFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createWolfCrestTex(THREE, tracker),
    emissive: new THREE.Color(0x3b82f6),
    emissiveIntensity: 0.10,
    roughness: 0.44,
    metalness: 0.24,
  }));
  const shieldFace = new THREE.Mesh(shieldFaceGeo, wolfFaceMat);
  shieldFace.scale.set(0.90, 0.90, 1);
  shieldFace.position.z = 0.198;
  wolfShieldGroup.add(shieldFace);

  // 盾牌中心银铁凸脐与周围铆钉
  const bossCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.085, 10, 8)), mats.steelSilver);
  bossCap.scale.set(1, 1, 0.45);
  bossCap.position.set(0, -0.02, 0.205);
  wolfShieldGroup.add(bossCap);

  const shieldRivetGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));
  [
    [0, 0.52], [-0.26, 0.46], [0.26, 0.46], [-0.44, 0.28], [0.44, 0.28],
    [-0.42, 0.0], [0.42, 0.0], [-0.30, -0.28], [0.30, -0.28], [0, -0.58],
  ].forEach(([rx, ry]) => {
    const rv = new THREE.Mesh(shieldRivetGeo, mats.brassGold);
    rv.position.set(rx, ry, 0.202);
    wolfShieldGroup.add(rv);
  });

  // 端详银狼盾交互时的清冷霜蓝微光叠层
  const shieldAuraMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const shieldAura = new THREE.Sprite(shieldAuraMat);
  shieldAura.position.set(0, 0.0, 0.28);
  shieldAura.scale.set(1.85, 2.05, 1);
  wolfShieldGroup.add(shieldAura);

  // 3b. 赫兰雪原狩猎巴洛克描金油画（H.createOrnateFramePainting，左窗左侧空墙 (-9.42, 3.16, -3.52)）
  const huntPainting = H.createOrnateFramePainting(tracker, {
    width: 1.54,
    height: 1.24,
    frameWidth: 0.11,
    subject: 'alpine',
    seed: 14,
    frameColor: 0xe0b65e,
    withLightBar: true,
    withPointLight: false, // 严格零新增 PointLight
  });
  huntPainting.position.set(-9.42, 3.16, -3.52);
  group.add(huntPainting);

  // 3c. CanvasTexture 手绘「北风堡悬赏与热汤菜单板」（右窗右翼空墙 (13.05, 2.58, -3.50)）
  const menuBoardTex = createTavernMenuBoardTex(THREE, tracker);
  const menuWallGroup = new THREE.Group();
  menuWallGroup.position.set(13.05, 2.58, -3.50);
  const menuFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 1.92, 0.10)), mats.oakDark);
  const menuFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.38, 1.74)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: menuBoardTex,
      emissive: new THREE.Color(0x302418),
      emissiveIntensity: 0.22,
      roughness: 0.68,
    }))
  );
  menuFace.position.z = 0.056;
  // 顶部锻铁吊环链条
  [-0.56, 0.56].forEach((hx) => {
    const ch = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.52, 6)), mats.castIron);
    ch.position.set(hx, 1.18, 0.02);
    menuWallGroup.add(ch);
  });
  menuWallGroup.add(menuFrame, menuFace);
  group.add(menuWallGroup);

  // 吧台右旁落地式折脚黑板立牌（位于 (9.38, 0, -1.62)，近景呼应菜单文化且带接触阴影）
  const easelStand = new THREE.Group();
  easelStand.position.set(9.38, 0, -1.62);
  easelStand.rotation.y = -0.36;
  const frontLegPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 1.12, 0.055)), mats.oakDark);
  frontLegPanel.position.set(0, 0.58, 0.12);
  frontLegPanel.rotation.x = -0.18;
  const backLegPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 1.10, 0.045)), mats.oakDark);
  backLegPanel.position.set(0, 0.57, -0.14);
  backLegPanel.rotation.x = 0.22;
  const standFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.58, 0.74)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: menuBoardTex,
      emissive: new THREE.Color(0x2e2216),
      emissiveIntensity: 0.20,
      roughness: 0.72,
    }))
  );
  standFace.position.set(0, 0.66, 0.142);
  standFace.rotation.x = -0.18;
  easelStand.add(
    frontLegPanel,
    backLegPanel,
    standFace,
    H.createContactShadowDecal(tracker, { w: 0.92, d: 0.72, opacity: 0.42, shape: 'rect', y: 0.009 })
  );
  group.add(easelStand);

  // =========================================================================
  // 4. R6 次级微细节与酒馆烟火气（松枝花环、干香草束、地面散落、靠墙铜箍橡木酒桶）
  // =========================================================================

  // 4a. 精雕松枝冬青花簇（原位替换双窗台粗糙绿色方盒，且不挡窗外视野）+ 炉架/横梁悬挂干香草与松枝花环
  const foliageHandles = [];
  const sillFoliageSpecs = [
    { x: -6.15, y: 1.46, z: -3.38, seed: 31 },
    { x: 9.15, y: 1.46, z: -3.38, seed: 47 },
  ];
  for (let i = 0; i < sillFoliageSpecs.length; i++) {
    const sf = sillFoliageSpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: 0.96,
      height: 0.28,
      depth: 0.34,
      layers: 6,
      color: 0x3b7252,
      swayAmp: 0.012,
      withShadow: false,
      seed: sf.seed,
    });
    cluster.position.set(sf.x, sf.y, sf.z);
    group.add(cluster);
    foliageHandles.push(cluster);
    // 明亮红冬青浆果簇
    [-0.24, -0.06, 0.14, 0.28].forEach((ox, bi) => {
      const berry = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 7, 7)), mats.berryRed);
      berry.position.set(sf.x + ox, sf.y + 0.12 + (bi % 2) * 0.04, sf.z + 0.10);
      group.add(berry);
    });
  }

  // 原位替换壁炉架下缘两束粗糙倒圆锥草药 -> 多分支捆绳干香草与小金花束
  const herbBundles = [];
  [0.48, 0.72].forEach((hx, hi) => {
    const bg = new THREE.Group();
    bg.position.set(hx, 2.52, -2.76);
    const twine = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.010, 6, 12)), mats.brassGold);
    twine.rotation.x = Math.PI * 0.5;
    twine.position.y = -0.06;
    bg.add(twine);
    for (let s = 0; s < 7; s++) {
      const ang = (s / 7) * Math.PI * 2 + hi * 0.5;
      const twig = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.018, 0.36, 5)), mats.herbDry);
      twig.position.set(Math.cos(ang) * 0.042, -0.22, Math.sin(ang) * 0.042);
      twig.rotation.set(Math.sin(ang) * 0.24, 0, -Math.cos(ang) * 0.24);
      const bud = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.022, 0)), mats.herbFlower);
      bud.position.set(Math.cos(ang) * 0.068, -0.39, Math.sin(ang) * 0.068);
      bg.add(twig, bud);
    }
    group.add(bg);
    herbBundles.push({ group: bg, phase: hi * 2.1 });
  });

  // 烟囱胸墙上方松枝冬青花环 + 左右屋梁垂挂松枝/干香草束（严避窗户与招牌）
  const garlandSpecs = [
    { x: -0.6, y: 4.92, z: -2.62, variant: 'bush', style: 'snowPine', w: 2.15, h: 0.44, d: 0.36, seed: 61 },
    { x: -4.2, y: 6.58, z: -1.15, variant: 'vine', style: 'ivy', w: 0.85, h: 0.92, d: 0.35, seed: 73 },
    { x: 4.8, y: 6.58, z: -1.15, variant: 'vine', style: 'ivy', w: 0.85, h: 0.92, d: 0.35, seed: 89 },
    { x: 6.3, y: 4.48, z: -3.02, variant: 'bush', style: 'snowPine', w: 2.4, h: 0.38, d: 0.32, seed: 97 },
  ];
  for (let i = 0; i < garlandSpecs.length; i++) {
    const gs = garlandSpecs[i];
    const f = H.createLayeredFoliageCluster(tracker, {
      variant: gs.variant,
      style: gs.style,
      width: gs.w,
      height: gs.h,
      depth: gs.d,
      layers: 6,
      color: gs.variant === 'vine' ? 0x6f7f4e : 0x457c59,
      swayAmp: 0.02,
      withShadow: false,
      seed: gs.seed,
    });
    f.position.set(gs.x, gs.y, gs.z);
    group.add(f);
    foliageHandles.push(f);
  }

  // 4b. 地面散落微细节（H.createGroundScatterCluster：壁炉柴屑 / 散落羊皮纸酒单 / 门口碎雪碴）
  const scatterHandles = [];
  const scatterSpecs = [
    { type: 'pebbles', x: 1.92, z: -2.48, w: 1.35, d: 0.72, count: 16, scale: 0.48, color: 0x6b4528, seed: 12 },
    { type: 'papers', x: -3.85, z: -2.18, w: 1.45, d: 0.75, count: 5, scale: 0.82, color: 0x8b2635, seed: 24 },
    { type: 'papers', x: -1.35, z: 1.85, w: 1.10, d: 0.72, count: 4, scale: 0.76, color: 0x1e4e8c, seed: 36 },
    { type: 'snow', x: -14.15, z: 1.78, w: 1.15, d: 0.78, count: 8, scale: 0.36, color: 0xeaf4ff, seed: 48 },
    { type: 'snow', x: 14.12, z: 1.32, w: 1.25, d: 0.82, count: 9, scale: 0.38, color: 0xeaf4ff, seed: 60 },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const ss = scatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: ss.type,
      count: ss.count,
      width: ss.w,
      depth: ss.d,
      scale: ss.scale,
      color: ss.color,
      y: 0.014,
      seed: ss.seed,
    });
    sc.position.set(ss.x, 0, ss.z);
    group.add(sc);
    scatterHandles.push(sc);
  }

  // 4c. 靠墙精雕弧腹橡木大酒桶与铜箍群组（左窗左翼 -9.42 与右菜单板下 13.05）
  const caskProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.40, 0.24),
    new THREE.Vector2(0.42, 0.48),
    new THREE.Vector2(0.40, 0.72),
    new THREE.Vector2(0.33, 0.94),
    new THREE.Vector2(0.30, 0.96),
    new THREE.Vector2(0.002, 0.92),
  ];
  const caskGeo = tracker.geo(new THREE.LatheGeometry(caskProfile, 18));
  const caskHoopGeo = tracker.geo(new THREE.TorusGeometry(0.405, 0.018, 6, 20));
  caskHoopGeo.rotateX(Math.PI * 0.5);

  function buildWallCaskCluster(x, z, mirrorSign) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);

    // 立放主橡木大桶 + 3 道亮铜箍 + 顶面麦酒杯
    const mainCask = new THREE.Mesh(caskGeo, mats.oakTable);
    mainCask.castShadow = true;
    cg.add(mainCask);
    [0.16, 0.48, 0.80].forEach((hy, hi) => {
      const hp = new THREE.Mesh(caskHoopGeo, hi === 1 ? mats.copper : mats.castIron);
      hp.position.y = hy;
      hp.scale.setScalar(hi === 1 ? 1.03 : 0.95);
      cg.add(hp);
    });
    const topMug = createAleMug({ rotY: 0.8 * mirrorSign, scale: 0.95 });
    topMug.position.set(0.08 * mirrorSign, 0.93, 0.05);
    cg.add(topMug);

    // 侧旁斜放卧式小桶（木架托起 + 黄铜龙头）
    const cradle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.16, 0.46)), mats.oakDark);
    cradle.position.set(0.66 * mirrorSign, 0.08, 0.06);
    const sideCask = new THREE.Mesh(caskGeo, mats.oakTable);
    sideCask.scale.setScalar(0.74);
    sideCask.rotation.x = Math.PI * 0.5;
    sideCask.position.set(0.66 * mirrorSign, 0.40, -0.26);
    const tap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 6)), mats.brassGold);
    tap.rotation.x = Math.PI * 0.5;
    tap.position.set(0.66 * mirrorSign, 0.34, 0.48);
    cg.add(cradle, sideCask, tap);

    // 底部双影扎根
    cg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.46, y: 0.009 }));
    const sh2 = H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.42, shape: 'rect', y: 0.009 });
    sh2.position.set(0.66 * mirrorSign, 0.009, 0.06);
    cg.add(sh2);

    group.add(cg);
  }
  buildWallCaskCluster(-9.65, -3.05, 1);
  buildWallCaskCluster(13.25, -3.05, -1);

  // =========================================================================
  // 5. R7 酒馆暖金飘尘与壁炉升腾余烬光尘（H.createSunbeamDustMotes）
  // =========================================================================
  const dustScale = isSoftware ? 0.65 : 1.0;
  const moteSpecs = [
    { x: -0.6, y: 2.25, z: -1.55, w: 4.4, h: 3.8, d: 2.8, count: 56, colors: [0xffb84d, 0xff8c38, 0xffe6a3, 0xfff6dc], speed: 0.42, seed: 311 },
    { x: -2.35, y: 2.10, z: 1.55, w: 3.6, h: 3.2, d: 2.4, count: 40, colors: [0xffe49e, 0xffcf74, 0xfff7dc, 0xffb85c], speed: 0.28, seed: 419 },
    { x: 5.85, y: 2.35, z: -0.95, w: 4.2, h: 3.4, d: 2.6, count: 42, colors: [0xffe6a3, 0xffc66e, 0xfff5db, 0xbae6fd], speed: 0.26, seed: 523 },
  ];
  const dustMotes = [];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(ms.count * dustScale),
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: ms.colors,
      size: 21,
      opacity: 0.72,
      speed: ms.speed,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // 6. R8 新增 2 处原著第三卷北风堡风情 [E] 微交互（严避全部既有点位与出口）
  // =========================================================================
  const interState = {
    aleIdx: 0,
    alePulse: 0,
    shieldIdx: 0,
    shieldPulse: 0,
  };

  const interactDefs = [
    {
      id: 'hearth_ale_stew_table',
      label: '品尝炉边热麦酒与炖锅',
      prompt: '按 [E] 凑近炉边长桌闻一闻炖锅与热麦酒',
      x: -2.35,
      z: 0.65,
      radius: 1.55,
      markerColor: 0xf59e0b,
      onInteract(api) {
        const msg = ALE_TABLE_LINES[interState.aleIdx % ALE_TABLE_LINES.length];
        interState.aleIdx++;
        interState.alePulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('fire');
          api.playSfx('wood');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffb24c, intensity: 4.4, x: -2.35, y: 1.45, z: 1.70 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'northwind_wolf_shield',
      label: '端详悬壁北境银狼盾',
      prompt: '按 [E] 端详壁炉旁悬挂的北境银狼盾牌',
      x: 2.45,
      z: -1.55,
      radius: 1.50,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = WOLF_SHIELD_LINES[interState.shieldIdx % WOLF_SHIELD_LINES.length];
        interState.shieldIdx++;
        interState.shieldPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('wood');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.5, x: 2.45, y: 2.95, z: -3.15 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push(mk);
    return {
      id: d.id,
      label: d.label,
      prompt: d.prompt,
      x: d.x,
      z: d.z,
      radius: d.radius,
      onInteract: d.onInteract,
    };
  });

  // =========================================================================
  // 7. 实时帧更新（单调递增时钟，零每帧 GC 对象分配）
  // =========================================================================
  const dummyObj = new THREE.Object3D();
  const indoorEnv = {
    sunFactor: 0.25,
    duskFactor: 0.45,
    nightFactor: 0.65,
    fogDensity: 0.1,
    windStrength: 0.22,
  };
  let monoClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    monoClock += safeDt;
    const t = typeof elapsed === 'number' && elapsed >= monoClock ? elapsed : monoClock;
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.42);
    indoorEnv.nightFactor = e.nightFactor !== undefined ? e.nightFactor : 0.65;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = typeof e.windStrength === 'number' ? e.windStrength : 0.25;

    // 7a. 壁炉炙烤暖火 GLSL 火舌 + 滚沸炖锅 + 悬锅微晃 + 袅袅热气（单调时钟）
    const aleHeatBoost = 1.0 + interState.alePulse * 0.45;
    for (let i = 0; i < flameMats.length; i++) {
      flameMats[i].uniforms.uTime.value = t;
      flameMats[i].uniforms.uBoost.value = (0.94 + 0.08 * Math.sin(t * 9.5 + i)) * aleHeatBoost;
    }
    stewShaderMat.uniforms.uTime.value = t;
    stewShaderMat.uniforms.uHeat.value = aleHeatBoost;
    mats.charcoalGlow.emissiveIntensity = (2.15 + 0.35 * Math.sin(t * 7.8)) * aleHeatBoost;
    cauldronPivot.rotation.z = Math.sin(t * 1.15) * 0.016;
    cauldronPivot.rotation.x = Math.cos(t * 0.85) * 0.010;

    // 铸铁炖锅热气白雾（零 GC InstancedMesh 原地更新）
    potSteamMat.opacity = Math.min(0.58, 0.28 + interState.alePulse * 0.22);
    for (let i = 0; i < POT_STEAM_CNT; i++) {
      const sm = potSteamMeta[i];
      sm.h += sm.spd * (1.0 + interState.alePulse * 0.55) * safeDt;
      if (sm.h > 1.48) sm.h -= 1.48;
      const frac = sm.h / 1.48;
      const fade = Math.sin(frac * Math.PI);
      const swayX = Math.sin(t * 1.6 + sm.phase + frac * 2.8) * (0.08 + frac * 0.16);
      dummyObj.position.set(sm.ox + swayX, 1.16 + sm.h, 0.04 + sm.oz);
      dummyObj.rotation.set(0, 0, t * 0.3 + sm.phase);
      const sc = sm.scale * (0.45 + frac * 0.92) * fade;
      dummyObj.scale.set(sc, sc, sc);
      dummyObj.updateMatrix();
      potSteamInst.setMatrixAt(i, dummyObj.matrix);
    }
    potSteamInst.instanceMatrix.needsUpdate = true;

    // 7b. 长桌三头烛台火焰微颤 + 雪瓷茶具热气 + 书签 + 锻铁灯柱 + 狩猎油画画灯
    const candFlick = 0.92 + 0.08 * Math.sin(t * 10.2) + 0.04 * Math.cos(t * 16.5);
    for (let i = 0; i < tableFlames.length; i++) {
      const tf = tableFlames[i];
      const f = 0.88 + 0.22 * Math.sin(t * 11.4 + tf.phase);
      tf.mesh.scale.set(0.95, Math.max(0.55, f * (1.0 + interState.alePulse * 0.25)), 0.95);
    }
    tableCandHaloMat.opacity = Math.min(0.86, (0.54 + interState.alePulse * 0.22) * candFlick);

    teaSet.update(t);
    ledgerStack.update(t);
    tableLanternPost.update(t, indoorEnv);
    huntPainting.update(t, indoorEnv);

    // 7c. 松枝花环、干香草束、散落纸张微动、酒馆暖金光尘
    for (let i = 0; i < foliageHandles.length; i++) {
      foliageHandles[i].sway(t + i * 0.7, 0.35 + indoorEnv.windStrength * 0.35);
    }
    for (let i = 0; i < herbBundles.length; i++) {
      const hb = herbBundles[i];
      hb.group.rotation.z = Math.sin(t * 1.45 + hb.phase) * 0.032;
    }
    for (let i = 0; i < scatterHandles.length; i++) {
      scatterHandles[i].update(t, indoorEnv);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, t, indoorEnv);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, t, indoorEnv);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(t + i * 0.9);
    }

    // 7d. 2 处新增微交互光晕脉动衰减
    if (interState.alePulse > 0.001) {
      interState.alePulse = Math.max(0, interState.alePulse - safeDt * 0.62);
      const p = Math.sin(interState.alePulse * Math.PI);
      tablePulseHaloMat.opacity = p * 0.48;
      const sc = 1.55 + (1.0 - interState.alePulse) * 0.55;
      tablePulseHalo.scale.set(sc, sc * 0.78, 1);
    } else if (tablePulseHaloMat.opacity > 0) {
      tablePulseHaloMat.opacity = 0;
    }

    if (interState.shieldPulse > 0.001) {
      interState.shieldPulse = Math.max(0, interState.shieldPulse - safeDt * 0.65);
      const p = Math.sin(interState.shieldPulse * Math.PI);
      shieldAuraMat.opacity = p * 0.52;
      wolfFaceMat.emissiveIntensity = 0.10 + p * 0.68;
      const sc = 1.65 + (1.0 - interState.shieldPulse) * 0.45;
      shieldAura.scale.set(sc, sc * 1.12, 1);
    } else if (shieldAuraMat.opacity > 0) {
      shieldAuraMat.opacity = 0;
      wolfFaceMat.emissiveIntensity = 0.10;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    updaters.length = 0;
    flameMats.length = 0;
    tableFlames.length = 0;
    foliageHandles.length = 0;
    herbBundles.length = 0;
    scatterHandles.length = 0;
    dustMotes.length = 0;
    interactMarkers.length = 0;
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
