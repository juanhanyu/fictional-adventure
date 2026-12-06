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
  isInterior: true,
  leafType: null, // 壁炉洞口已有唯一细碎 emberPoints，严禁 world-atmosphere 激活全厅漂浮大橙红发光球
  walkBounds: { minX: -14.2, maxX: 14.2, minZ: -2.2, maxZ: 2.5 },
  camera: { height: 4.5, dist: 13.4, fov: 36, lookY: 2.2, minX: -7.5, maxX: 7.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['炉火与雪·添柴暖光暴涨与动态融霜窗', '赫兰北境战局沙盘全息推演'],
};

/* ============================================================================
 * 安全 PBR 克隆工具 & 自定义高分辨率 Canvas 叙事纹理构建器（全量受 tracker 托管）
 * ============================================================================ */

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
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

/** 1. 赫兰北境布防作战图（1024x1024 博物馆级古典卷轴羊皮纸手绘战略舆图：细腻纸纹、上下卷边阴影、水墨等高线、山脊皴法、图例栏与红蜡印） */
function createHulanTacticalMapTex(THREE, tracker, H) {
  const w = 1024;
  const h = 1024;
  const c = makeCanvas(w, h);
  if (!c || typeof c.getContext !== 'function') return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 1a. 做旧羊皮纸暖褐底色 + 细腻亚麻织纹 + 边缘茶渍晕染 + 上下卷轴自然阴暗过渡 + 古旧折痕
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 80, w * 0.5, h * 0.5, 740);
  bg.addColorStop(0.0, '#f5e9cb');
  bg.addColorStop(0.52, '#e4cd9f');
  bg.addColorStop(0.84, '#c4a16a');
  bg.addColorStop(1.0, '#8b663a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 上下卷轴卷曲处立体光影带
  const topCurl = ctx.createLinearGradient(0, 0, 0, 56);
  topCurl.addColorStop(0.0, 'rgba(66, 40, 16, 0.42)');
  topCurl.addColorStop(0.45, 'rgba(92, 58, 24, 0.14)');
  topCurl.addColorStop(1.0, 'rgba(92, 58, 24, 0.0)');
  ctx.fillStyle = topCurl;
  ctx.fillRect(0, 0, w, 56);
  const botCurl = ctx.createLinearGradient(0, h, 0, h - 56);
  botCurl.addColorStop(0.0, 'rgba(66, 40, 16, 0.44)');
  botCurl.addColorStop(0.45, 'rgba(92, 58, 24, 0.14)');
  botCurl.addColorStop(1.0, 'rgba(92, 58, 24, 0.0)');
  ctx.fillStyle = botCurl;
  ctx.fillRect(0, h - 56, w, 56);

  // 细腻羊皮纸纤维横纵底纹
  ctx.strokeStyle = 'rgba(112, 78, 38, 0.055)';
  ctx.lineWidth = 1;
  for (let y = 10; y < h; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + Math.sin(y * 0.13) * 1.5);
    ctx.stroke();
  }
  for (let x = 14; x < w; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + Math.cos(x * 0.11) * 1.2, h);
    ctx.stroke();
  }

  // 羊皮纸老化茶渍暗斑与十字折痕光影
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 197 + 63) % (w - 110)) + 55;
    const sy = ((i * 151 + 49) % (h - 110)) + 55;
    const sr = 30 + (i % 5) * 24;
    const spot = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
    spot.addColorStop(0, 'rgba(104, 68, 32, 0.085)');
    spot.addColorStop(1, 'rgba(104, 68, 32, 0)');
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(72, 46, 20, 0.18)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 30); ctx.lineTo(w * 0.5, h - 30);
  ctx.moveTo(28, h * 0.49); ctx.lineTo(w - 28, h * 0.49);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.5 + 2.5, 30); ctx.lineTo(w * 0.5 + 2.5, h - 30);
  ctx.moveTo(28, h * 0.49 + 2.5); ctx.lineTo(w - 28, h * 0.49 + 2.5);
  ctx.stroke();

  // 1b. 古典双线刻度经纬装帧框 + 四角蔓草卷饰 + 罗盘方位放射线（Rhumb Lines）
  ctx.strokeStyle = '#3d2410';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 28, w - 48, h - 56);
  ctx.lineWidth = 2.2;
  ctx.strokeRect(40, 44, w - 80, h - 88);
  for (let x = 40; x < w - 40; x += 48) {
    ctx.fillStyle = (Math.floor(x / 48) % 2 === 0) ? 'rgba(61, 36, 16, 0.65)' : 'rgba(246, 234, 202, 0.45)';
    ctx.fillRect(x, 30, Math.min(48, w - 40 - x), 11);
    ctx.fillRect(x, h - 41, Math.min(48, w - 40 - x), 11);
  }
  for (let y = 44; y < h - 44; y += 48) {
    ctx.fillStyle = (Math.floor(y / 48) % 2 === 0) ? 'rgba(61, 36, 16, 0.65)' : 'rgba(246, 234, 202, 0.45)';
    ctx.fillRect(26, y, 11, Math.min(48, h - 44 - y));
    ctx.fillRect(w - 37, y, 11, Math.min(48, h - 44 - y));
  }

  // 主舆图裁剪区
  const rx = 128;
  const ry = 824;
  ctx.save();
  ctx.beginPath();
  ctx.rect(42, 46, w - 84, h - 92);
  ctx.clip();

  // 极细淡褐经纬格线 + 航海罗盘方位线
  ctx.strokeStyle = 'rgba(92, 62, 32, 0.10)';
  ctx.lineWidth = 1.0;
  for (let gx = 160; gx < w - 60; gx += 120) {
    ctx.beginPath(); ctx.moveTo(gx, 46); ctx.lineTo(gx, h - 46); ctx.stroke();
  }
  for (let gy = 160; gy < h - 60; gy += 120) {
    ctx.beginPath(); ctx.moveTo(42, gy); ctx.lineTo(w - 42, gy); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(92, 62, 32, 0.14)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + Math.cos(a) * 1350, ry + Math.sin(a) * 1350);
    ctx.stroke();
  }

  // 1c. 北境高地多层等高线淡晕阴影
  const drawElevationContour = (cx, cy, rX, rY, rot, tiers, fillRgba, strokeRgba) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    for (let t = 0; t < tiers; t++) {
      const sc = 1.0 - t * 0.21;
      ctx.beginPath();
      const steps = 32;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const wob = 1.0 + 0.14 * Math.sin(a * 3 + t * 1.7) + 0.08 * Math.cos(a * 5 - t * 2.1);
        const px = Math.cos(a) * rX * sc * wob;
        const py = Math.sin(a) * rY * sc * wob;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fillRgba;
      ctx.fill();
      ctx.strokeStyle = strokeRgba;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  };
  drawElevationContour(256, 336, 178, 92, -0.18, 4, 'rgba(104, 82, 54, 0.10)', 'rgba(72, 54, 34, 0.25)');
  drawElevationContour(644, 246, 232, 108, 0.12, 4, 'rgba(74, 92, 114, 0.12)', 'rgba(54, 72, 96, 0.27)');
  drawElevationContour(828, 616, 170, 108, -0.20, 4, 'rgba(106, 74, 48, 0.10)', 'rgba(74, 52, 32, 0.25)');

  // 1d. 蜿蜒山脊皴法主脉（水墨山脊曲线 + 阴坡斜向排笔晕滃 + 阳坡淡雪提亮）
  const drawRidgeChain = (spinePts, ridgeWidth) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = 'rgba(76, 54, 32, 0.22)';
    ctx.lineWidth = ridgeWidth * 1.48;
    ctx.beginPath();
    for (let i = 0; i < spinePts.length; i++) {
      const [px, py] = spinePts[i];
      if (i === 0) ctx.moveTo(px + 10, py + 13);
      else ctx.lineTo(px + 10, py + 13);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(252, 245, 226, 0.50)';
    ctx.lineWidth = ridgeWidth * 0.74;
    ctx.beginPath();
    for (let i = 0; i < spinePts.length; i++) {
      const [px, py] = spinePts[i];
      if (i === 0) ctx.moveTo(px - 6, py - 6);
      else ctx.lineTo(px - 6, py - 6);
    }
    ctx.stroke();

    for (let i = 0; i < spinePts.length - 1; i++) {
      const [x0, y0] = spinePts[i];
      const [x1, y1] = spinePts[i + 1];
      const segLen = Math.hypot(x1 - x0, y1 - y0);
      const tx = (x1 - x0) / Math.max(1, segLen);
      const ty = (y1 - y0) / Math.max(1, segLen);
      const nx = -ty;
      const ny = tx;
      const steps = Math.max(8, Math.round(segLen / 9));
      for (let s = 0; s < steps; s++) {
        const f = s / steps;
        const bx = x0 + (x1 - x0) * f;
        const by = y0 + (y1 - y0) * f;
        const slopeLen = ridgeWidth * (0.48 + 0.36 * Math.sin((i + f) * 2.4));
        ctx.strokeStyle = 'rgba(64, 42, 22, 0.58)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(
          bx + (nx * 0.4 + 0.55) * slopeLen * 0.5,
          by + (ny * 0.4 + 0.72) * slopeLen * 0.5,
          bx + (nx * 0.35 + 0.65) * slopeLen,
          by + (ny * 0.35 + 0.85) * slopeLen
        );
        ctx.stroke();
        if (s % 2 === 0) {
          ctx.strokeStyle = 'rgba(84, 58, 34, 0.25)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx - (nx * 0.35 + 0.45) * slopeLen * 0.55, by - (ny * 0.35 + 0.55) * slopeLen * 0.55);
          ctx.stroke();
        }
      }
    }

    ctx.strokeStyle = '#3a220e';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let i = 0; i < spinePts.length; i++) {
      const [px, py] = spinePts[i];
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  };

  drawRidgeChain([[112, 368], [186, 322], [258, 304], [326, 336], [392, 362]], 38);
  drawRidgeChain([[470, 226], [552, 198], [634, 206], [716, 188], [798, 234], [876, 302], [944, 366]], 44);
  drawRidgeChain([[692, 650], [770, 616], [852, 600], [932, 638]], 36);

  // 古典托尔金风格点绘团簇寒林
  const drawWoodlandCluster = (cx, cy, count) => {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996;
      const dist = Math.sqrt(i + 0.5) * 16;
      const tx = cx + Math.cos(a) * dist * 1.45;
      const ty = cy + Math.sin(a) * dist * 0.88;
      const tr = 10 + (i % 3) * 4;
      ctx.fillStyle = 'rgba(58, 82, 62, 0.34)';
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(42, 60, 44, 0.58)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(tx, ty, tr, Math.PI * 0.95, Math.PI * 2.15);
      ctx.stroke();
    }
    ctx.restore();
  };
  drawWoodlandCluster(164, 512, 11);
  drawWoodlandCluster(344, 536, 9);
  drawWoodlandCluster(446, 728, 10);
  drawWoodlandCluster(636, 598, 9);
  drawWoodlandCluster(892, 742, 10);

  // 1e. 冰封峡谷主冰河水道 + 冰裂纹支流
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#17426b';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(368, 764);
  ctx.quadraticCurveTo(426, 624, 440, 496);
  ctx.quadraticCurveTo(462, 404, 538, 360);
  ctx.quadraticCurveTo(586, 330, 622, 286);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(176, 230, 255, 0.80)';
  ctx.lineWidth = 4.8;
  ctx.stroke();

  // 1f. 风暴眼古地图螺旋气旋符纹
  ctx.save();
  ctx.translate(652, 294);
  ctx.strokeStyle = 'rgba(30, 64, 175, 0.74)';
  ctx.lineWidth = 3.6;
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath();
    for (let t = 0; t < 3.6; t += 0.12) {
      const a = t * 2.25 + (arm * Math.PI * 2) / 3;
      const r = 10 + t * 17;
      const gx = Math.cos(a) * r;
      const gy = Math.sin(a) * r * 0.78;
      if (t === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 1g. 安魂之地朱红警戒圈 + 粗朱红北境行军主路线（含方向箭头）
  ctx.strokeStyle = '#8b1a1a';
  ctx.lineWidth = 4.4;
  ctx.setLineDash([14, 8]);
  ctx.beginPath();
  ctx.ellipse(814, 502, 86, 66, -0.15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(139, 26, 26, 0.14)';
  ctx.fill();

  ctx.strokeStyle = '#9b1c1c';
  ctx.lineWidth = 6.0;
  ctx.setLineDash([18, 11]);
  ctx.beginPath();
  ctx.moveTo(234, 638);
  ctx.quadraticCurveTo(354, 574, 482, 438);
  ctx.quadraticCurveTo(564, 344, 652, 294);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(482, 438);
  ctx.quadraticCurveTo(646, 470, 814, 502);
  ctx.stroke();
  ctx.setLineDash([]);

  const drawRouteArrow = (ax, ay, ang) => {
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.fillStyle = '#9b1c1c';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-9, -9);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-9, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawRouteArrow(362, 558, -0.68);
  drawRouteArrow(570, 352, -0.56);
  drawRouteArrow(658, 472, 0.18);

  // 1h. 四大北境据点大号高清标徽与加粗汉字地标（带羊皮纸浅色描边护底，远近 100% 清晰零糊块！）
  const drawNode = (nx, ny, col, seedBase, textDx = 0, textDy = 56) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(nx, ny, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = '#2d190a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(nx, ny, 22, 0, Math.PI * 2);
    ctx.stroke();

    if (H && typeof H.drawFantasyScript === 'function') {
      H.drawFantasyScript(ctx, nx + textDx, ny + textDy, 168, {
        size: 24,
        color: col === '#991b1b' ? '#7a1212' : '#211207',
        accentColor: col,
        align: 'center',
        seed: seedBase,
        density: 0.78,
      });
      H.drawFantasyScript(ctx, nx + textDx, ny + textDy + 26, 134, {
        size: 13,
        color: '#4a2e16',
        accentColor: '#7c532d',
        align: 'center',
        seed: seedBase + 13,
        density: 0.72,
      });
    }
  };
  drawNode(234, 638, '#b85a10', 9101, 8, 60);
  drawNode(482, 438, '#0369a1', 9102, -12, 60);
  drawNode(652, 294, '#3730a3', 9103, 0, -44);
  drawNode(814, 502, '#991b1b', 9104, 0, 62);

  // 1i. 顶部古典卷轴题签框（提瓦特/枫丹风异世界花体铭文，零汉字/英文字母）
  ctx.fillStyle = 'rgba(248, 237, 208, 0.90)';
  ctx.fillRect(60, 62, 456, 118);
  ctx.strokeStyle = '#4a2c12';
  ctx.lineWidth = 3.8;
  ctx.strokeRect(60, 62, 456, 118);
  ctx.strokeStyle = 'rgba(138, 92, 42, 0.58)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(68, 70, 440, 102);
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 288, 114, 396, {
      size: 32,
      color: '#281508',
      accentColor: '#8c1d1d',
      align: 'center',
      seed: 9120,
      density: 0.78,
      withFlourish: true,
    });
    H.drawFantasyScript(ctx, 288, 152, 340, {
      size: 14,
      color: '#6b4220',
      accentColor: '#b47824',
      align: 'center',
      seed: 9121,
      density: 0.72,
      withFlourish: true,
    });
  }

  // 1j. 左下角古典十六方位纯几何罗盘玫瑰（零英文字母）
  ctx.strokeStyle = '#3d2410';
  ctx.lineWidth = 3.0;
  ctx.beginPath(); ctx.arc(rx, ry, 54, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(rx, ry, 42, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI * 0.5;
    const len = i % 2 === 0 ? 64 : 36;
    const sideW = i % 2 === 0 ? 11 : 6.5;
    ctx.fillStyle = i === 0 ? '#8c1d1d' : '#3d2410';
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + Math.cos(a - 0.32) * sideW, ry + Math.sin(a - 0.32) * sideW);
    ctx.lineTo(rx + Math.cos(a) * len, ry + Math.sin(a) * len);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ebd6aa';
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + Math.cos(a + 0.32) * sideW, ry + Math.sin(a + 0.32) * sideW);
    ctx.lineTo(rx + Math.cos(a) * len, ry + Math.sin(a) * len);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#8c1d1d';
  ctx.beginPath();
  ctx.moveTo(rx, ry - 80);
  ctx.lineTo(rx + 8, ry - 68);
  ctx.lineTo(rx, ry - 58);
  ctx.lineTo(rx - 8, ry - 68);
  ctx.closePath();
  ctx.fill();

  // 1k. 底部古典战情图例框 + 比例尺 + 绯红火漆印章（纯图示与提瓦特花体注记）
  ctx.fillStyle = 'rgba(246, 234, 204, 0.84)';
  ctx.fillRect(228, 824, 412, 124);
  ctx.strokeStyle = '#4a2c12';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(228, 824, 412, 124);
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 434, 854, 340, {
      size: 18, color: '#2b1709', accentColor: '#8c1d1d', align: 'center', seed: 9140, density: 0.78, withFlourish: true,
    });
    // 左图例：虚线行军道 + 花体标注
    ctx.strokeStyle = '#7c1c1c';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.moveTo(248, 896); ctx.lineTo(306, 896); ctx.stroke();
    ctx.setLineDash([]);
    H.drawFantasyScript(ctx, 318, 896, 120, { size: 13, color: '#7c1c1c', seed: 9141, density: 0.78 });
    // 右图例：警戒环 + 花体标注
    ctx.strokeStyle = '#7c1c1c';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(468, 896, 9, 0, Math.PI * 2); ctx.stroke();
    H.drawFantasyScript(ctx, 488, 896, 130, { size: 13, color: '#7c1c1c', seed: 9142, density: 0.78 });
    // 下行：冰河波纹 + 风崖星芒
    ctx.strokeStyle = '#1d4b7a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(248, 928); ctx.quadraticCurveTo(276, 920, 306, 928); ctx.stroke();
    H.drawFantasyScript(ctx, 318, 928, 120, { size: 13, color: '#1d4b7a', seed: 9143, density: 0.78 });
    ctx.fillStyle = '#1d4b7a';
    ctx.beginPath(); ctx.moveTo(468, 918); ctx.lineTo(475, 928); ctx.lineTo(468, 938); ctx.lineTo(461, 928); ctx.closePath(); ctx.fill();
    H.drawFantasyScript(ctx, 488, 928, 130, { size: 13, color: '#1d4b7a', seed: 9144, density: 0.78 });
  }

  // 右下角北境里距比例尺 + 绯红火漆星徽印章
  ctx.fillStyle = '#3d2410';
  ctx.strokeStyle = '#3d2410';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(676, 916, 236, 14);
  ctx.fillRect(676, 916, 78, 14);
  ctx.fillRect(834, 916, 78, 14);
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 794, 898, 210, {
      size: 14, color: '#3d2410', accentColor: '#8c1d1d', align: 'center', seed: 9150, density: 0.78,
    });
  }

  // 绯红火漆蜡印徽章（纯四芒星印记，零汉字）
  const wx = 918;
  const wy = 842;
  const waxGrad = ctx.createRadialGradient(wx - 8, wy - 8, 4, wx, wy, 40);
  waxGrad.addColorStop(0, '#c82828');
  waxGrad.addColorStop(0.7, '#8c1616');
  waxGrad.addColorStop(1, '#540c0c');
  ctx.fillStyle = waxGrad;
  ctx.beginPath();
  ctx.arc(wx, wy, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2c874';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(wx, wy, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fbe6b2';
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 - Math.PI * 0.5;
    const r = k % 2 === 0 ? 18 : 6.5;
    const px = wx + Math.cos(a) * r;
    const py = wy + Math.sin(a) * r;
    if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3. 北境守军留言簿摊开高清双页（1024x640 羊皮纸纤维底纹 + 提瓦特/枫丹风异世界花体纪事 + 装订中缝阴影） */
function createLogbookPageTex(THREE, tracker, H) {
  const w = 1024;
  const h = 640;
  const c = makeCanvas(w, h);
  if (!c || typeof c.getContext !== 'function') return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润做旧羊皮纸底色 + 边缘微褐老化
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 80, w * 0.5, h * 0.5, 620);
  bg.addColorStop(0, '#f7ebd0');
  bg.addColorStop(0.75, '#ecd9b2');
  bg.addColorStop(1, '#cfa976');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 纸页浅棕墨渍与细腻横纹
  ctx.strokeStyle = 'rgba(116, 84, 48, 0.06)';
  ctx.lineWidth = 1;
  for (let y = 10; y < h; y += 7) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  // 书脊中缝立体暗影渐变
  const fold = ctx.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
  fold.addColorStop(0.0, 'rgba(62,38,16,0)');
  fold.addColorStop(0.42, 'rgba(54,32,12,0.34)');
  fold.addColorStop(0.50, 'rgba(34,18,6,0.62)');
  fold.addColorStop(0.58, 'rgba(54,32,12,0.34)');
  fold.addColorStop(1.0, 'rgba(62,38,16,0)');
  ctx.fillStyle = fold;
  ctx.fillRect(w * 0.44, 0, w * 0.12, h);

  // 双页古典细框线与横格笔记线
  ctx.strokeStyle = 'rgba(98, 66, 36, 0.34)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(32, 28, 444, 584);
  ctx.strokeRect(548, 28, 444, 584);

  ctx.strokeStyle = 'rgba(116, 86, 52, 0.24)';
  ctx.lineWidth = 1.6;
  for (let y = 108; y < 588; y += 44) {
    ctx.beginPath(); ctx.moveTo(52, y); ctx.lineTo(456, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(568, y); ctx.lineTo(972, y); ctx.stroke();
  }

  // 左页与右页：提瓦特/枫丹风纯矢量异世界花体守军纪事（零汉字/英文字母）
  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 56, 54, 396, 510, {
      size: 20,
      lineHeight: 44,
      lines: 9,
      color: '#3c2514',
      titleColor: '#331e0e',
      accentColor: '#7c2d12',
      seed: 9201,
      withHeader: true,
      withDivider: true,
      withInitialCrest: true,
      withWaxSeal: false,
    });
    H.drawFantasyGlyphBlock(ctx, 572, 54, 396, 360, {
      size: 20,
      lineHeight: 44,
      lines: 6,
      color: '#1e3a5f',
      titleColor: '#1e3a5f',
      accentColor: '#b47824',
      seed: 9202,
      withHeader: true,
      withDivider: true,
      withWaxSeal: true,
      sealColor: '#8c1616',
    });
  }

  // 手绘小指南星简图
  ctx.save();
  ctx.translate(650, 488);
  ctx.strokeStyle = 'rgba(42, 68, 104, 0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 44 : 24;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
  }
  ctx.restore();

  // 压干北极铃兰标本
  ctx.strokeStyle = '#4e6f5b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(848, 558);
  ctx.quadraticCurveTo(822, 468, 876, 392);
  ctx.stroke();
  [[846, 456], [862, 424], [882, 438], [866, 476]].forEach(([bx, by]) => {
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3b. 书页侧面层叠纸缘纹理（用于厚实精装日志本四周页块） */
function createPageEdgeTex(THREE, tracker) {
  const c = makeCanvas(128, 64);
  if (!c || typeof c.getContext !== 'function') return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ead8b2';
  ctx.fillRect(0, 0, 128, 64);
  for (let y = 2; y < 64; y += 3) {
    ctx.fillStyle = (y % 6 === 0) ? 'rgba(92, 62, 32, 0.32)' : 'rgba(138, 102, 58, 0.16)';
    ctx.fillRect(0, y, 128, 1.3);
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3c. 深炭暗红龟裂余烬床纹理（返回 { map, emissiveMap }，仅细缝透出暗红余烬，绝不平涂亮橘！） */
function createCrackedEmberBedTex(THREE, tracker) {
  const w = 512;
  const h = 256;
  const cCol = makeCanvas(w, h);
  const cEm = makeCanvas(w, h);
  if (!cCol || !cEm || typeof cCol.getContext !== 'function') return { map: null, emissiveMap: null };
  const gCol = cCol.getContext('2d');
  const gEm = cEm.getContext('2d');
  if (!gCol || !gEm) return { map: null, emissiveMap: null };

  // 焦炭暗灰黑灰烬基底
  gCol.fillStyle = '#18110e';
  gCol.fillRect(0, 0, w, h);
  gEm.fillStyle = '#000000';
  gEm.fillRect(0, 0, w, h);

  // 中央低沉暗红灼热裂网（边缘迅速衰减为死灰冷炭）
  const glowCenter = gEm.createRadialGradient(w * 0.5, h * 0.5, 18, w * 0.5, h * 0.5, w * 0.46);
  glowCenter.addColorStop(0.0, 'rgba(186, 46, 12, 0.52)');
  glowCenter.addColorStop(0.55, 'rgba(128, 22, 8, 0.24)');
  glowCenter.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  gEm.fillStyle = glowCenter;
  gEm.fillRect(0, 0, w, h);

  // 绘制龟裂炭块（暗炭灰顶面覆盖余烬，仅在块缝间露出暗红/暖琥珀细缝）
  let seed = 41729;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // 先画炙热裂隙线
  for (let i = 0; i < 42; i++) {
    const x0 = w * 0.10 + rng() * w * 0.80;
    const y0 = h * 0.14 + rng() * h * 0.72;
    const dx = (rng() - 0.5) * 90;
    const dy = (rng() - 0.5) * 58;
    const dist = Math.hypot((x0 - w * 0.5) / (w * 0.5), (y0 - h * 0.5) / (h * 0.5));
    const heat = Math.max(0, 1.0 - dist * 0.95);
    if (heat < 0.12) continue;
    gEm.strokeStyle = heat > 0.55 ? 'rgba(255, 140, 42, 0.92)' : 'rgba(196, 46, 12, 0.72)';
    gEm.lineWidth = 2.0 + heat * 3.5;
    gEm.beginPath();
    gEm.moveTo(x0, y0);
    gEm.quadraticCurveTo(x0 + dx * 0.5 + (rng() - 0.5) * 14, y0 + dy * 0.5 + (rng() - 0.5) * 14, x0 + dx, y0 + dy);
    gEm.stroke();

    gCol.strokeStyle = heat > 0.55 ? 'rgba(210, 86, 24, 0.75)' : 'rgba(122, 30, 12, 0.55)';
    gCol.lineWidth = 2.5 + heat * 2.5;
    gCol.beginPath();
    gCol.moveTo(x0, y0);
    gCol.quadraticCurveTo(x0 + dx * 0.5, y0 + dy * 0.5, x0 + dx, y0 + dy);
    gCol.stroke();
  }
  // 叠压不规则焦黑木炭块与灰白燃烬
  for (let i = 0; i < 85; i++) {
    const cx = rng() * w;
    const cy = rng() * h;
    const rx = 10 + rng() * 24;
    const ry = 8 + rng() * 16;
    const ash = rng() > 0.78;
    gCol.fillStyle = ash ? '#4b403a' : (rng() > 0.4 ? '#1e1613' : '#2c1d18');
    gCol.beginPath();
    gCol.ellipse(cx, cy, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    gCol.fill();
    // 焦炭块顶面遮挡发光，仅缝隙发光
    gEm.fillStyle = 'rgba(12, 4, 2, 0.78)';
    gEm.beginPath();
    gEm.ellipse(cx, cy, rx * 0.78, ry * 0.78, rng() * Math.PI, 0, Math.PI * 2);
    gEm.fill();
  }

  const map = new THREE.CanvasTexture(cCol);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.needsUpdate = true;
  emissiveMap.needsUpdate = true;
  return { map: tracker.tex(map), emissiveMap: tracker.tex(emissiveMap) };
}

/** 3d. 焦黑薪柴纹理（乌黑碳化裂皮 + 极克制暗红细缝余烬） */
function createCharredLogTex(THREE, tracker) {
  const cCol = makeCanvas(256, 256);
  const cEm = makeCanvas(256, 256);
  if (!cCol || !cEm || typeof cCol.getContext !== 'function') return { map: null, emissiveMap: null };
  const gCol = cCol.getContext('2d');
  const gEm = cEm.getContext('2d');
  if (!gCol || !gEm) return { map: null, emissiveMap: null };

  gCol.fillStyle = '#1b120e';
  gCol.fillRect(0, 0, 256, 256);
  gEm.fillStyle = '#000000';
  gEm.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 14) {
    gCol.fillStyle = (x % 28 === 0) ? '#291a13' : '#150e0b';
    gCol.fillRect(x, 0, 11, 256);
    if (x > 40 && x < 216 && (x % 28 === 0)) {
      gEm.strokeStyle = 'rgba(218, 72, 16, 0.78)';
      gEm.lineWidth = 2.2;
      gEm.beginPath();
      gEm.moveTo(x + 11, 56);
      gEm.lineTo(x + 12, 200);
      gEm.stroke();
    }
  }
  for (let y = 24; y < 236; y += 22) {
    gCol.strokeStyle = 'rgba(10, 6, 4, 0.75)';
    gCol.lineWidth = 2.4;
    gCol.beginPath(); gCol.moveTo(0, y); gCol.lineTo(256, y + ((y % 44) - 22) * 0.2); gCol.stroke();
    if (y > 72 && y < 188) {
      gEm.strokeStyle = 'rgba(182, 42, 10, 0.56)';
      gEm.lineWidth = 1.8;
      gEm.beginPath(); gEm.moveTo(46, y); gEm.lineTo(210, y + 3); gEm.stroke();
    }
  }

  const map = new THREE.CanvasTexture(cCol);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.needsUpdate = true;
  emissiveMap.needsUpdate = true;
  return { map: tracker.tex(map), emissiveMap: tracker.tex(emissiveMap) };
}

/** 3e. 北境手工编织羊毛手套纹理（米白粗线麻花织纹 + 绯红北境雪花纹腕带，彻底告别塑料白圆柱） */
function createKnitWoolTex(THREE, tracker) {
  const c = makeCanvas(256, 256);
  if (!c || typeof c.getContext !== 'function') return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ebe0ca';
  ctx.fillRect(0, 0, 256, 256);

  // 细密人字形毛线针脚纹理
  ctx.strokeStyle = 'rgba(136, 114, 86, 0.28)';
  ctx.lineWidth = 2;
  for (let y = 6; y < 256; y += 12) {
    for (let x = 0; x < 256; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 8, y + 7);
      ctx.lineTo(x + 16, y);
      ctx.stroke();
    }
  }
  // 腕部暗绯红北境菱格费尔岛编织饰带
  ctx.fillStyle = '#8b2328';
  ctx.fillRect(0, 20, 256, 42);
  ctx.fillStyle = '#f5ecd9';
  for (let x = 12; x < 256; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 28);
    ctx.lineTo(x + 9, 41);
    ctx.lineTo(x, 54);
    ctx.lineTo(x - 9, 41);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#d4a64a';
  ctx.fillRect(0, 16, 256, 4);
  ctx.fillRect(0, 62, 256, 4);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3f. 细长扭曲卷曲半透明热气烟缕贴图（128x256，彻底替换圆形“汤圆圆斑”蒸汽！） */
function createWispySteamTex(THREE, tracker) {
  const w = 128;
  const h = 256;
  const c = makeCanvas(w, h);
  if (!c || typeof c.getContext !== 'function') return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 绘制 3 条缠绕上扬、上下两头柔和羽化消散的细烟缕
  const strands = [
    { amp: 18, freq: 2.3, phase: 0.4, width: 16, alpha: 0.42 },
    { amp: 14, freq: 3.1, phase: 2.2, width: 11, alpha: 0.34 },
    { amp: 22, freq: 1.8, phase: 4.1, width: 9, alpha: 0.24 },
  ];
  for (let s = 0; s < strands.length; s++) {
    const st = strands[s];
    for (let y = 18; y < h - 18; y += 4) {
      const t = (y - 18) / (h - 36); // 0 top .. 1 bottom
      const env = Math.sin(t * Math.PI);
      const envPow = env * env;
      const cx = w * 0.5 + Math.sin(t * Math.PI * st.freq + st.phase) * st.amp * (0.4 + 0.6 * (1.0 - t));
      const rad = st.width * (0.65 + 0.75 * (1.0 - t));
      const g = ctx.createRadialGradient(cx, y, 1, cx, y, rad);
      g.addColorStop(0.0, `rgba(255, 246, 232, ${(st.alpha * envPow).toFixed(3)})`);
      g.addColorStop(0.55, `rgba(255, 244, 226, ${(st.alpha * envPow * 0.35).toFixed(3)})`);
      g.addColorStop(1.0, 'rgba(255, 244, 226, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3g. 柔和径向接触阴影 alphaMap（用于主角双靴接触 AO 与壁炉逆光前投软影） */
function createSoftRadialShadowTex(THREE, tracker, stops) {
  const c = makeCanvas(128, 128);
  if (!c || typeof c.getContext !== 'function') return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  for (let i = 0; i < stops.length; i++) {
    const v = Math.round(stops[i][1] * 255);
    g.addColorStop(stops[i][0], `rgb(${v},${v},${v})`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 4. 门口雪靴微融雪水湿润反光斑贴图 */
function createSnowMeltPuddleTex(THREE, tracker) {
  const c = makeCanvas(256, 256);
  if (!c || typeof c.getContext !== 'function') return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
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
  if (!c || typeof c.getContext !== 'function') return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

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

/** GLSL ②：壁炉柔暖琥珀体积微光幕（克制防叠白，烘托暖意而不洗白炭火层次） */
function createHearthRadianceMat(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.24 },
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
        vec2 p = (vUv - vec2(0.5, 0.28)) * vec2(1.85, 1.45);
        float r = length(p);
        float flick = 0.92 + 0.08 * sin(uTime * 11.3) * cos(uTime * 7.4 + vUv.x * 4.5);
        float glow = exp(-r * r * 3.6) * flick;
        vec3 col = mix(vec3(0.92, 0.34, 0.06), vec3(1.0, 0.62, 0.24), exp(-r * 2.6));
        float alpha = clamp(glow * uIntensity * 0.26, 0.0, 0.22);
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

/** GLSL ④：多层柔和渐变暖橙火焰着色器（热红酒锅底炉火 & 兜底壁炉火舌共用，NormalBlending 零死白零硬边！） */
function createSoftAmberFlameMat(THREE, tracker, seed = 0.0) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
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
        p.x += sin(uTime * 6.4 + uv.y * 5.4 + uSeed) * 0.022 * tip;
        p.z += cos(uTime * 5.2 + uv.y * 4.4 + uSeed * 1.6) * 0.014 * tip;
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
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p = p * 2.15 + vec2(5.7, 9.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float t = uTime;
        float n1 = fbm(vec2(uv.x * 3.8 + uSeed, uv.y * 3.0 - t * 3.0));
        float n2 = fbm(vec2(uv.x * 7.2 - uSeed * 1.3 + (n1 - 0.5) * 1.0, uv.y * 5.8 - t * 4.6));
        float turb = n1 * 0.56 + n2 * 0.44;

        float sway = (turb - 0.5) * 0.24 * pow(uv.y, 0.78);
        float x0 = uv.x + sway;
        float wMain = mix(0.26, 0.03, pow(uv.y, 0.76)) * (0.78 + 0.42 * n2);
        float tMain = smoothstep(wMain, wMain * 0.14, abs(x0 - 0.50)) * smoothstep(0.96, 0.58, uv.y + (n1 - 0.5) * 0.22);
        float wSide = mix(0.18, 0.025, pow(uv.y, 0.74)) * (0.74 + 0.44 * n1);
        float tL = smoothstep(wSide, wSide * 0.16, abs(x0 - 0.28)) * smoothstep(0.76, 0.40, uv.y + (n2 - 0.5) * 0.20);
        float tR = smoothstep(wSide, wSide * 0.16, abs(x0 - 0.72)) * smoothstep(0.78, 0.42, uv.y + (n1 - 0.5) * 0.20);

        float edgeSoft = smoothstep(0.0, 0.12, uv.x) * smoothstep(1.0, 0.88, uv.x) * smoothstep(0.0, 0.14, uv.y);
        float body = clamp(max(tMain, max(tL * 0.88, tR * 0.88)), 0.0, 1.0);
        float mask = body * smoothstep(0.20, 0.76, turb + (1.0 - uv.y) * 0.44) * edgeSoft;

        vec3 cDeep = vec3(0.48, 0.10, 0.025);
        vec3 cMid  = vec3(0.88, 0.34, 0.075);
        vec3 cWarm = vec3(0.99, 0.58, 0.20);
        vec3 cCore = vec3(1.00, 0.72, 0.34); // 暖琥珀焰心，严格防过曝死白

        float coreD = length((vec2(x0, uv.y) - vec2(0.5, 0.24)) * vec2(2.4, 1.6));
        float inner = smoothstep(0.58, 0.08, coreD) * smoothstep(0.30, 0.74, n2);
        float grad = clamp(mask * 0.82 + (1.0 - uv.y) * 0.26 + (n2 - 0.45) * 0.28, 0.0, 1.0);
        vec3 col = mix(cDeep, cMid, smoothstep(0.08, 0.46, grad));
        col = mix(col, cWarm, smoothstep(0.42, 0.80, grad));
        col = mix(col, cCore, inner * 0.65);
        col *= clamp(0.84 + 0.16 * uBoost, 0.80, 1.02);

        float alpha = clamp(mask * (0.76 + 0.14 * n2) * min(1.02, uBoost), 0.0, 0.86);
        if (alpha < 0.025) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** GLSL ⑤：热红酒锅与铜水壶丝缕状轻盈渐隐烟雾着色器（纯程序化卷曲细烟缕，彻底告别硬边圆球与白片！） */
function createWispySteamShaderMat(THREE, tracker, { seed = 0.0, color = 0xfff3e2, opacity = 0.22 } = {}) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uSpeed: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float h = uv.y;
        p.x += sin(uTime * 1.35 + h * 4.2 + uSeed) * 0.055 * h;
        p.z += cos(uTime * 1.05 + h * 3.6 + uSeed * 1.5) * 0.040 * h;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uSpeed;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p = p * 2.05 + vec2(4.1, 8.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float t = uTime * (0.48 * uSpeed);
        float n1 = fbm(vec2(uv.x * 3.6 + uSeed, uv.y * 2.8 - t * 1.15));
        float n2 = fbm(vec2(uv.x * 6.8 - uSeed * 1.4, uv.y * 4.5 - t * 1.75));
        float curl = (n1 - 0.5) * 0.24 * (0.25 + 0.75 * uv.y);

        // 三股纤细交错上扬丝缕（宽幅随上升轻轻舒散）
        float w1 = mix(0.048, 0.135, uv.y);
        float s1x = 0.50 + sin(uv.y * 5.8 - t * 2.2 + uSeed) * (0.06 + 0.10 * uv.y) + curl;
        float strand1 = exp(-pow((uv.x - s1x) / w1, 2.0));

        float w2 = mix(0.036, 0.115, uv.y);
        float s2x = 0.36 + cos(uv.y * 7.2 - t * 2.6 + uSeed * 1.9) * (0.05 + 0.09 * uv.y) - curl * 0.8;
        float strand2 = exp(-pow((uv.x - s2x) / w2, 2.0)) * 0.74;

        float w3 = mix(0.034, 0.105, uv.y);
        float s3x = 0.64 + sin(uv.y * 6.4 - t * 2.0 + uSeed * 2.7 + 1.4) * (0.05 + 0.08 * uv.y) + curl * 0.7;
        float strand3 = exp(-pow((uv.x - s3x) / w3, 2.0)) * 0.64;

        float wisps = clamp(strand1 + strand2 + strand3, 0.0, 1.0);
        wisps *= smoothstep(0.24, 0.78, n1 * 0.55 + n2 * 0.45 + 0.22);

        // 柔和径向与首尾渐隐，彻底杜绝片状边界
        float vFade = smoothstep(0.0, 0.24, uv.y) * pow(smoothstep(1.0, 0.16, uv.y), 1.45);
        float hFade = pow(smoothstep(0.0, 0.22, uv.x) * smoothstep(1.0, 0.78, uv.x), 1.5);
        float alpha = wisps * vFade * hFade * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.34));
      }
    `,
  }));
}

/** GLSL ⑥：柔化边缘径向淡出丁达尔体积光束（双层柔和锥台 + 强菲涅尔柔边 + 长距上下羽化，顶端锚定于局部原点 (0,0,0) 精准贴合窗洞玻璃内侧！） */
function createSoftTyndallShaft(THREE, tracker, {
  topR = 0.28,
  botR = 0.78,
  height = 3.5,
  color = 0x7dd3fc,
  opacity = 0.068,
  windowId = 'window',
  phase = 0.0,
} = {}) {
  const grp = new THREE.Group();
  const baseCol = new THREE.Color(color);
  const dawnCol = new THREE.Color(0xb6dcff);
  const duskCol = new THREE.Color(0x93c5fd);
  const nightCol = new THREE.Color(0x7dd3fc);
  const lightningCol = new THREE.Color(0xe0f2fe);
  const tmpCol = new THREE.Color();
  const mats = [];

  const layers = [
    { rScale: 1.0, opScale: 0.60, powEdge: 2.95 },
    { rScale: 0.62, opScale: 0.40, powEdge: 2.35 },
  ];
  for (let li = 0; li < layers.length; li++) {
    const ly = layers[li];
    const geo = tracker.geo(new THREE.CylinderGeometry(topR * ly.rScale, botR * ly.rScale, height, 36, 8, true));
    // 将圆柱顶口锚定于局部 y=0，向下沿 -Y 射出，使 grp.position 严格等同于光束窗口起点！
    geo.translate(0, -height * 0.5, 0);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: {
        uColor: { value: baseCol.clone() },
        uOpacity: { value: opacity * ly.opScale },
        uTime: { value: 0 },
        uEdgePow: { value: ly.powEdge },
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
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        uniform float uEdgePow;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;

        void main() {
          if (uOpacity <= 0.0005) discard;
          vec3 V = normalize(vViewPos);
          float ndotv = clamp(abs(dot(normalize(vNormalV), V)), 0.0, 1.0);

          // 强径向高斯+幂次柔边：视线掠角处平滑归零，绝无硬轮廓切边或生硬片状感
          float radialSoft = pow(ndotv, uEdgePow) * smoothstep(0.10, 0.62, ndotv);

          // 顶部 28% 柔起（消除窗顶硬亮截断横线）+ 底部 52% 空气化消散（绝不切穿地板现硬边）
          float topFade = pow(smoothstep(1.0, 0.72, vUv.y), 1.45);
          float botFade = pow(smoothstep(0.0, 0.52, vUv.y), 1.85);
          float decay = mix(0.28, 1.0, pow(clamp(vUv.y, 0.0, 1.0), 0.76));

          // 细腻漂浮丝状丁达尔光纹
          float ang = vUv.x * 6.2831853;
          float s1 = 0.5 + 0.5 * sin(ang * 4.0 + uTime * 0.16 + sin(ang * 2.0) * 0.4);
          float s2 = 0.5 + 0.5 * sin(ang * 7.0 - uTime * 0.21 + vUv.y * 1.4);
          float dustFlow = 0.84 + 0.16 * sin(vUv.y * 9.0 + uTime * 0.55 + sin(ang * 3.0));
          float streaks = 0.64 + 0.36 * (pow(s1, 1.6) * 0.6 + pow(s2, 1.8) * 0.4);

          vec3 col = mix(uColor, vec3(0.92, 0.97, 1.0), 0.18 * topFade * radialSoft);
          float alpha = radialSoft * topFade * botFade * decay * streaks * dustFlow * uOpacity;
          if (alpha < 0.0010) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.32));
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 4;
    grp.add(mesh);
    mats.push({ mat, opScale: ly.opScale });
  }

  let dirtyFromSetState = false;
  function setState(colHex, op, elapsed) {
    for (let i = 0; i < mats.length; i++) {
      if (colHex !== undefined) mats[i].mat.uniforms.uColor.value.set(colHex);
      if (op !== undefined) mats[i].mat.uniforms.uOpacity.value = op * mats[i].opScale;
      if (elapsed !== undefined) mats[i].mat.uniforms.uTime.value = elapsed;
    }
    dirtyFromSetState = true;
  }

  function updateFromEngine(elapsed = 0, env = null) {
    if (dirtyFromSetState) {
      dirtyFromSetState = false;
      return;
    }
    const e = env || {};
    const dusk = Math.max(0, Math.min(1, e.duskFactor || 0));
    const night = Math.max(0, Math.min(1, e.nightFactor !== undefined ? e.nightFactor : 1.0));
    const lightning = Math.max(0, Math.min(1, e.lightningFlash || 0));
    tmpCol.copy(dawnCol);
    if (dusk > 0.01) tmpCol.lerp(duskCol, dusk);
    if (night > 0.01) tmpCol.lerp(nightCol, night);
    if (lightning > 0.15) tmpCol.lerp(lightningCol, Math.min(0.85, lightning));
    const pulse = 0.94 + 0.06 * Math.sin((elapsed || 0) * 0.72 + phase);
    const op = Math.min(0.085, Math.max(0.055, opacity * pulse + lightning * 0.015));
    for (let i = 0; i < mats.length; i++) {
      mats[i].mat.uniforms.uColor.value.copy(tmpCol);
      mats[i].mat.uniforms.uOpacity.value = op * mats[i].opScale;
      mats[i].mat.uniforms.uTime.value = (elapsed || 0) + phase;
    }
  }

  // 显式标记为真实窗户丁达尔光束，确保 world-engine.js 检测到 existingShaftCount === 4 >= 3，彻底禁止自动注入穿墙/穿烟囱光柱！
  grp.userData.isVolumetricShaft = true;
  grp.userData.windowId = windowId;
  grp.userData.baseOpacity = opacity;
  grp.userData.topR = topR;
  grp.userData.botR = botR;
  grp.userData.height = height;
  grp.userData.update = updateFromEngine;

  return {
    mesh: grp,
    baseOpacity: opacity,
    setState,
    update: updateFromEngine,
  };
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

  // 中央锻铁悬链（精调 7 环精准直连顶梁 crossBeam y=6.86，不穿出屋面）+ 顶部铁钩 + 车轮铁毂 + 底部尖锤吊坠
  const linkGeo = tracker.geo(new THREE.TorusGeometry(0.055, 0.015, 6, 10));
  for (let k = 0; k < 7; k++) {
    const lk = new THREE.Mesh(linkGeo, ironMat);
    lk.position.y = 0.85 + k * 0.115;
    lk.rotation.y = (k % 2) * (Math.PI * 0.5);
    g.add(lk);
  }
  const topCollector = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.026, 8, 16)), ironMat);
  topCollector.position.y = 0.84;
  topCollector.rotation.x = Math.PI * 0.5;
  const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.2, 0.24, 0.30, 12)), ironMat);
  hub.position.y = 0.02;
  const hubBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.022, 6, 16)), brassMat);
  hubBand.rotation.x = Math.PI * 0.5;
  hubBand.position.y = 0.02;
  const pendantFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.24, 8)), ironMat);
  pendantFinial.rotation.x = Math.PI;
  pendantFinial.position.y = -0.24;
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
    ...(shieldTex ? { map: shieldTex } : { color: 0x1e3a8a }),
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

  // 顶部雕木鹿首托座 + 解剖立体鹿额骨额板（Brow Plate）与双侧骨冠角座（Coronets）+ 对称宏伟曲线大鹿角
  const antlerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdccbb0, roughness: 0.64, metalness: 0.04 }));
  const antlerTipMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.46 }));
  const browShape = new THREE.Shape();
  browShape.moveTo(0, -0.14 * s);
  browShape.quadraticCurveTo(0.075 * s, -0.04 * s, 0.125 * s, 0.09 * s);
  browShape.quadraticCurveTo(0.06 * s, 0.16 * s, 0, 0.145 * s);
  browShape.quadraticCurveTo(-0.06 * s, 0.16 * s, -0.125 * s, 0.09 * s);
  browShape.quadraticCurveTo(-0.075 * s, -0.04 * s, 0, -0.14 * s);
  browShape.closePath();
  const browGeo = tracker.geo(new THREE.ExtrudeGeometry(browShape, {
    depth: 0.055 * s,
    bevelEnabled: true,
    bevelThickness: 0.02 * s,
    bevelSize: 0.016 * s,
    bevelSegments: 2,
  }));
  const stagSkull = new THREE.Group();
  stagSkull.position.set(0, 0.61 * s, 0.11 * s);
  const skullMount = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14 * s, 0.16 * s, 0.045 * s, 12)), timberMat);
  skullMount.rotation.x = Math.PI * 0.5;
  skullMount.position.z = -0.02 * s;
  const browPlate = new THREE.Mesh(browGeo, antlerMat);
  browPlate.rotation.x = 0.22;
  const nasalRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045 * s, 0.16 * s, 0.04 * s)), antlerTipMat);
  nasalRidge.position.set(0, -0.03 * s, 0.055 * s);
  nasalRidge.rotation.x = 0.28;
  stagSkull.add(skullMount, browPlate, nasalRidge);
  [-1, 1].forEach((m) => {
    const pedicle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036 * s, 0.042 * s, 0.07 * s, 8)), antlerMat);
    pedicle.position.set(0.072 * s * m, 0.075 * s, 0.035 * s);
    pedicle.rotation.z = -0.35 * m;
    const burr = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044 * s, 0.015 * s, 6, 10)), antlerTipMat);
    burr.position.set(0.082 * s * m, 0.098 * s, 0.04 * s);
    burr.rotation.set(Math.PI * 0.5, 0, -0.35 * m);
    stagSkull.add(pedicle, burr);
  });
  g.add(stagSkull);

  [-1, 1].forEach((m) => {
    const antler = createCurvedAntlerBranch(THREE, tracker, antlerMat, antlerTipMat, 1.05 * s, m);
    antler.position.set(0.08 * s * m, 0.70 * s, 0.15 * s);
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
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  seatGeo.rotateX(Math.PI * 0.5);
  const seat = new THREE.Mesh(seatGeo, oakMat);
  // 严格对照 1.65m Silvia 校准座面顶高 = 0.45m（0.438 + 0.012 bevel）
  seat.position.y = 0.438;
  seat.castShadow = true;
  seat.receiveShadow = true;
  ch.add(seat);

  // 4 根略向外撇的锥形橡木椅腿 + H 型横撑
  const legGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.018, 0.425, 8));
  [[-0.19, -0.17, -0.06, -0.06], [0.19, -0.17, 0.06, -0.06], [-0.2, 0.17, -0.05, 0.06], [0.2, 0.17, 0.05, 0.06]].forEach(
    ([lx, lz, rz, rx]) => {
      const leg = new THREE.Mesh(legGeo, darkOakMat);
      leg.position.set(lx, 0.21, lz);
      leg.rotation.set(rx, 0, rz);
      leg.castShadow = true;
      ch.add(leg);
    }
  );
  [-0.18, 0.18].forEach((sx) => {
    const sideRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.34, 6)), darkOakMat);
    sideRail.rotation.x = Math.PI * 0.5;
    sideRail.position.set(sx, 0.16, 0);
    ch.add(sideRail);
  });
  const midRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 6)), darkOakMat);
  midRail.rotation.z = Math.PI * 0.5;
  midRail.position.set(0, 0.16, 0);
  ch.add(midRail);

  // 优雅后倾曲线两侧靠背立柱（CatmullRomCurve3 + TubeGeometry）
  [-1, 1].forEach((side) => {
    const stileCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.2, 0.43, -0.19),
      new THREE.Vector3(side * 0.215, 0.62, -0.235),
      new THREE.Vector3(side * 0.23, 0.80, -0.265),
      new THREE.Vector3(side * 0.24, 0.94, -0.275),
    ]);
    const stile = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stileCurve, 12, 0.022, 7, false)), darkOakMat);
    stile.castShadow = true;
    ch.add(stile);
  });

  // 弧线环抱式靠背顶梁（向上微拱 + 向后环抱的双曲弧线！）
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.26, 0.91, -0.255),
    new THREE.Vector3(-0.14, 0.96, -0.295),
    new THREE.Vector3(0.0, 0.98, -0.312),
    new THREE.Vector3(0.14, 0.96, -0.295),
    new THREE.Vector3(0.26, 0.91, -0.255),
  ]);
  const crestRail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(crestCurve, 16, 0.032, 8, false)), oakMat);
  crestRail.castShadow = true;
  ch.add(crestRail);

  // 中腰弧线环抱横梁
  const lumbarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 0.63, -0.228),
    new THREE.Vector3(0.0, 0.64, -0.278),
    new THREE.Vector3(0.22, 0.63, -0.228),
  ]);
  const lumbarRail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lumbarCurve, 12, 0.019, 7, false)), darkOakMat);
  ch.add(lumbarRail);

  // 3 根贴合人体腰背弧线的竖向弯曲靠背板条（Curved Back Splats）
  [-0.11, 0, 0.11].forEach((bx) => {
    const zBow = bx === 0 ? -0.024 : -0.01;
    const splatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, 0.45, -0.2 + zBow * 0.5),
      new THREE.Vector3(bx, 0.68, -0.262 + zBow),
      new THREE.Vector3(bx, 0.93, -0.285 + zBow),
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
    bracket.position.set(0, 0.40, -0.18);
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

  // 厚实倒角拼板橡木桌面（严格校准 1.65m Silvia 比例：桌面顶高 = 0.75m）+ 4 角锻铁包角片
  const tableTopShape = new THREE.Shape();
  tableTopShape.moveTo(-1.19, -0.57);
  tableTopShape.lineTo(1.19, -0.57);
  tableTopShape.lineTo(1.19, 0.57);
  tableTopShape.lineTo(-1.19, 0.57);
  tableTopShape.closePath();
  const topGeo = tracker.geo(new THREE.ExtrudeGeometry(tableTopShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.016,
    bevelSegments: 2,
  }));
  topGeo.rotateX(-Math.PI * 0.5);
  const top = new THREE.Mesh(topGeo, oakMat);
  top.position.y = 0.668; // 顶面 = 0.668 + 0.068 + 0.014 = 0.750m
  top.castShadow = true;
  top.receiveShadow = true;
  const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.09, 0.94)), darkOak);
  apron.position.y = 0.62;
  g.add(top, apron);

  [[-1.18, -0.56], [1.18, -0.56], [-1.18, 0.56], [1.18, 0.56]].forEach(([cx, cz]) => {
    const cornerIron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.105, 0.14)), ironMat);
    cornerIron.position.set(cx, 0.702, cz);
    g.add(cornerIron);
  });

  // 欧式栈架桌腿（Trestle A-Frames）+ 贯通楔卯下横撑
  [-0.86, 0.86].forEach((tx) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.09, 0.96)), darkOak);
    foot.position.set(tx, 0.045, 0);
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.58, 0.24)), darkOak);
    col.position.set(tx, 0.35, 0);
    col.castShadow = true;
    [-1, 1].forEach((sz) => {
      const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.38, 0.11)), darkOak);
      brace.position.set(tx, 0.23, sz * 0.24);
      brace.rotation.x = sz * 0.65;
      g.add(brace);
    });
    g.add(foot, col);
  });
  const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 0.085, 0.12)), darkOak);
  stretcher.position.y = 0.22;
  g.add(stretcher);

  // 4 把带靠背弧线的欧式橡木酒馆木椅（紧贴桌沿自然微错摆放，收束占地不侵占主通道）
  const chairSpots = [
    { x: -0.62, z: -0.72, rotY: 0.12 },
    { x: 0.62, z: -0.74, rotY: -0.14 },
    { x: -0.64, z: 0.74, rotY: Math.PI - 0.14 },
    { x: 0.6, z: 0.72, rotY: Math.PI + 0.10 },
  ];
  const chairs = [];
  chairSpots.forEach((cs) => {
    const ch = createCurvedBackChair(THREE, tracker, { oakMat, darkOakMat: darkOak, ironMat });
    ch.position.set(cs.x, 0, cs.z);
    ch.rotation.y = cs.rotY;
    g.add(ch);
    chairs.push(ch);
  });

  // 桌上精雕锡酒壶 + 两只带手柄雕花橡木铁箍麦酒杯（严坐校准后桌面顶 y = 0.750m）
  const tableTopY = 0.750;
  const jugProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.076, 0.016),
    new THREE.Vector2(0.056, 0.036),
    new THREE.Vector2(0.098, 0.105),
    new THREE.Vector2(0.092, 0.168),
    new THREE.Vector2(0.048, 0.228),
    new THREE.Vector2(0.054, 0.268),
    new THREE.Vector2(0.068, 0.285),
    new THREE.Vector2(0.044, 0.250),
  ];
  const jugGrp = new THREE.Group();
  jugGrp.position.set(-0.55, tableTopY, -0.14);
  jugGrp.rotation.y = 0.38;
  const jugBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(jugProfile, 18)), pewterMat);
  const jugBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.097, 0.006, 6, 18)), brassMat);
  jugBand.rotation.x = Math.PI * 0.5;
  jugBand.position.y = 0.115;
  const jugLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), pewterMat);
  jugLid.position.y = 0.278;
  const jugFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 8, 8)), brassMat);
  jugFinial.position.y = 0.336;
  const jugHandle = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.052, 0.255, 0),
      new THREE.Vector3(-0.128, 0.258, 0),
      new THREE.Vector3(-0.138, 0.155, 0),
      new THREE.Vector3(-0.094, 0.092, 0),
    ]), 12, 0.010, 6, false)),
    pewterMat
  );
  const jugSpout = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.072, 0.155, 0),
      new THREE.Vector3(0.116, 0.215, 0),
      new THREE.Vector3(0.126, 0.272, 0),
    ]), 10, 0.012, 6, false)),
    pewterMat
  );
  jugGrp.add(jugBody, jugBand, jugLid, jugFinial, jugHandle, jugSpout);

  const tankardProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.066, 0.016),
    new THREE.Vector2(0.070, 0.068),
    new THREE.Vector2(0.066, 0.138),
    new THREE.Vector2(0.062, 0.172),
    new THREE.Vector2(0.067, 0.180),
    new THREE.Vector2(0.056, 0.180),
    new THREE.Vector2(0.052, 0.118),
  ];
  const tankardBodyGeo = tracker.geo(new THREE.LatheGeometry(tankardProfile, 18));
  const tankardHoopGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.0055, 6, 18));
  tankardHoopGeo.rotateX(Math.PI * 0.5);
  const tankardHandleGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.062, 0.152, 0),
    new THREE.Vector3(0.114, 0.144, 0),
    new THREE.Vector3(0.116, 0.074, 0),
    new THREE.Vector3(0.066, 0.044, 0),
  ]), 12, 0.010, 6, false));
  const tankardFoamMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7ecd2, roughness: 0.82 }));
  const tankardAleMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8f4510, roughness: 0.20 }));
  const buildCarvedTankard = (tx, tz, rotY, hasFoam) => {
    const mg = new THREE.Group();
    mg.position.set(tx, tableTopY, tz);
    mg.rotation.y = rotY;
    const body = new THREE.Mesh(tankardBodyGeo, oakMat);
    const hBot = new THREE.Mesh(tankardHoopGeo, ironMat);
    hBot.position.y = 0.036;
    const hMid = new THREE.Mesh(tankardHoopGeo, brassMat);
    hMid.position.y = 0.095;
    hMid.scale.setScalar(1.03);
    const hTop = new THREE.Mesh(tankardHoopGeo, ironMat);
    hTop.position.y = 0.150;
    const handle = new THREE.Mesh(tankardHandleGeo, darkOak);
    mg.add(body, hBot, hMid, hTop, handle);
    if (hasFoam) {
      const foam = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.058, 12, 8)), tankardFoamMat);
      foam.scale.set(1.0, 0.42, 1.0);
      foam.position.y = 0.178;
      mg.add(foam);
    } else {
      const ale = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.054, 14)), tankardAleMat);
      ale.rotation.x = -Math.PI * 0.5;
      ale.position.y = 0.148;
      mg.add(ale);
    }
    return mg;
  };
  const mug1 = buildCarvedTankard(-0.22, 0.18, 0.65, true);
  const mug2 = buildCarvedTankard(0.46, -0.20, -1.25, false);
  g.add(jugGrp, mug1, mug2);

  if (withGuidebook) {
    const book = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.28, 0.05, 0.36)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.65 }))
    );
    // 桌面顶 y = 0.750，书厚 0.05 -> 中心 y = 0.775 严密贴合桌面
    book.position.set(0.68, tableTopY + 0.025, 0.16);
    book.rotation.y = 0.28;
    g.add(book);

    // 旅人皮革挂包：稳稳平放于左前椅坐面（坐面顶 y = 0.450），零凌空悬停
    const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.82 }));
    const leatherFlapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x522d18, roughness: 0.84 }));
    const satchelGroup = new THREE.Group();
    const satchelBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.14, 0.22)), leatherMat);
    satchelBody.castShadow = true;
    const satchelFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.33, 0.025, 0.15)), leatherFlapMat);
    satchelFlap.position.set(0, 0.068, 0.035);
    const satchelBuckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.032, 0.02)), brassMat);
    satchelBuckle.position.set(0, 0.04, 0.112);
    satchelGroup.add(satchelBody, satchelFlap, satchelBuckle);
    satchelGroup.position.set(0.0, 0.520, 0.03);
    satchelGroup.rotation.y = 0.18;
    chairs[2].add(satchelGroup);
  }

  let lanternGlow = null;
  if (withLantern) {
    const lBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.11, 0.08, 10)), brassMat);
    lBase.position.set(0.1, tableTopY + 0.04, -0.02);
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffe8b6,
      emissive: new THREE.Color(0xe69838),
      emissiveIntensity: 1.05,
      roughness: 0.22,
    }));
    const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.068, 0.2, 10)), glassMat);
    glass.position.set(0.1, tableTopY + 0.18, -0.02);
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.1, 10)), brassMat);
    cap.position.set(0.1, tableTopY + 0.32, -0.02);
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc66e,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(0.1, tableTopY + 0.20, -0.02);
    sp.scale.set(1.05, 1.05, 1);
    g.add(lBase, glass, cap, sp);
    lanternGlow = { glassMat, spMat, seed };
  }

  return {
    group: g,
    update(elapsed, boost = 1.0, gustShake = 0.0) {
      if (!lanternGlow) return;
      const fl = 0.9 + 0.1 * Math.sin(elapsed * 10.5 + lanternGlow.seed * 2.3)
        - gustShake * 0.3 * Math.abs(Math.sin(elapsed * 24.0 + lanternGlow.seed));
      lanternGlow.glassMat.emissiveIntensity = Math.min(1.25, Math.max(0.65, 1.0 * boost * fl));
      lanternGlow.spMat.opacity = Math.min(0.55, Math.max(0.18, 0.36 * boost * fl));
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
  // 北风酒馆专属 1024×1024 粗凿磨损橡木宽拼地板三通道（漫反射 + 木蜡/粗纤维粗糙度层次 + 像素级对齐深槽 Sobel 法线）
  const tavernFloorSuite = (() => {
    const sz = 1024;
    const diffC = makeCanvas(sz, sz);
    const roughC = makeCanvas(sz, sz);
    const heightC = makeCanvas(sz, sz);
    if (!diffC || !roughC || !heightC || typeof diffC.getContext !== 'function') {
      return { map: null, roughnessMap: null, normalMap: null, bumpMap: null };
    }
    const dg = diffC.getContext('2d');
    const rg = roughC.getContext('2d');
    const hg = heightC.getContext('2d');
    if (!dg || !rg || !hg) {
      return { map: null, roughnessMap: null, normalMap: null, bumpMap: null };
    }

    let seed = 83179;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // 深褐暗尘木板缝基底
    dg.fillStyle = '#1b110a';
    dg.fillRect(0, 0, sz, sz);
    rg.fillStyle = 'rgb(246,246,246)'; // 深缝极哑光 ~0.96
    rg.fillRect(0, 0, sz, sz);
    hg.fillStyle = 'rgb(22,22,22)'; // 深 V 槽谷底
    hg.fillRect(0, 0, sz, sz);

    const plankRows = 8;
    const ph = sz / plankRows;
    const rowOffsets = [0, 312, 148, 468, 224, 540, 96, 388];
    const rowWidths = [
      [340, 360, 324],
      [380, 310, 334],
      [320, 376, 328],
      [356, 332, 336],
      [310, 390, 324],
      [368, 320, 336],
      [336, 344, 344],
      [392, 304, 328],
    ];

    for (let r = 0; r < plankRows; r++) {
      const y0 = Math.round(r * ph);
      const bh = Math.round((r + 1) * ph) - y0;
      const widths = rowWidths[r];
      let curX = -rowOffsets[r];
      for (let c = 0; c < widths.length; c++) {
        const pw = widths[c];
        const pSeed = r * 41 + c * 19 + 5;
        // 每块粗老橡木板明暗与暖褐微差（厚重酒馆橡木，零塑料泛白）
        const lum = 88 + Math.round((rand() - 0.48) * 30);
        const warm = 18 + Math.round((rand() - 0.5) * 14);
        const rBase = Math.max(48, Math.min(148, lum + warm));
        const gBase = Math.max(34, Math.min(112, Math.round(lum * 0.72) + 6));
        const bBase = Math.max(22, Math.min(82, Math.round(lum * 0.48) + 2));
        // 精准老橡木板面粗糙度区间：板面主体严格破平在 0.52~0.68 (133..174)，板边倒角 0.72~0.81，零塑料反光！
        const roughMid = Math.round(142 + rand() * 20);
        const roughWorn = Math.max(133, roughMid - Math.round(6 + rand() * 7));
        const roughDry = Math.min(174, roughMid + Math.round(9 + rand() * 9));
        const roughEdge = Math.min(206, roughDry + 26);
        const wearRelX = 0.25 + rand() * 0.50;
        const hPlank = Math.round(176 + (rand() - 0.5) * 26); // 单板轻微翘曲高度差
        const waveFreq = 0.009 + rand() * 0.008;
        const wavePhase = rand() * Math.PI * 2;
        const waveAmp = 3.0 + rand() * 5.5;
        const hasKnot = rand() > 0.55;
        const knotRelX = 0.24 + rand() * 0.52;
        const knotRelY = 0.28 + rand() * 0.44;

        const drawPlank = (ox) => {
          const bx = ox + 3;
          const by = y0 + 3;
          const bw = pw - 6;
          const h = bh - 6;
          if (bw <= 8 || h <= 8) return;

          // 1) 高度场：倒角斜坡 + 木板本体微拱
          hg.fillStyle = `rgb(${Math.round(hPlank * 0.58)},${Math.round(hPlank * 0.58)},${Math.round(hPlank * 0.58)})`;
          hg.fillRect(bx - 1, by - 1, bw + 2, h + 2);
          const hGrad = hg.createLinearGradient(bx, by, bx, by + h);
          hGrad.addColorStop(0.0, `rgb(${Math.max(40, hPlank - 46)},${Math.max(40, hPlank - 46)},${Math.max(40, hPlank - 46)})`);
          hGrad.addColorStop(0.08, `rgb(${hPlank - 8},${hPlank - 8},${hPlank - 8})`);
          hGrad.addColorStop(0.50, `rgb(${Math.min(242, hPlank + 10)},${Math.min(242, hPlank + 10)},${Math.min(242, hPlank + 10)})`);
          hGrad.addColorStop(0.92, `rgb(${hPlank - 10},${hPlank - 10},${hPlank - 10})`);
          hGrad.addColorStop(1.0, `rgb(${Math.max(36, hPlank - 52)},${Math.max(36, hPlank - 52)},${Math.max(36, hPlank - 52)})`);
          hg.fillStyle = hGrad;
          hg.fillRect(bx, by, bw, h);

          // 2) 漫反射基底 + 板边踩踏微亮倒角 & 底部压暗 AO
          const pg = dg.createLinearGradient(bx, by, bx, by + h);
          pg.addColorStop(0.0, `rgb(${Math.max(0, rBase - 16)},${Math.max(0, gBase - 12)},${Math.max(0, bBase - 9)})`);
          pg.addColorStop(0.10, `rgb(${Math.min(255, rBase + 10)},${Math.min(255, gBase + 7)},${Math.min(255, bBase + 5)})`);
          pg.addColorStop(0.55, `rgb(${rBase},${gBase},${bBase})`);
          pg.addColorStop(0.90, `rgb(${Math.max(0, rBase - 8)},${Math.max(0, gBase - 6)},${Math.max(0, bBase - 5)})`);
          pg.addColorStop(1.0, `rgb(${Math.max(0, rBase - 22)},${Math.max(0, gBase - 17)},${Math.max(0, bBase - 12)})`);
          dg.fillStyle = pg;
          dg.fillRect(bx, by, bw, h);

          // 端头拼缝处做旧磨损暗晕
          const endL = dg.createLinearGradient(bx, by, bx + 26, by);
          endL.addColorStop(0, 'rgba(18, 10, 5, 0.34)');
          endL.addColorStop(1, 'rgba(18, 10, 5, 0)');
          dg.fillStyle = endL;
          dg.fillRect(bx, by, 26, h);
          const endR = dg.createLinearGradient(bx + bw - 26, by, bx + bw, by);
          endR.addColorStop(0, 'rgba(18, 10, 5, 0)');
          endR.addColorStop(1, 'rgba(18, 10, 5, 0.34)');
          dg.fillStyle = endR;
          dg.fillRect(bx + bw - 26, by, 26, h);

          // 3) 木蜡粗糙度横纵破平基底（板面 0.52~0.68 自然磨润与干燥木纤交替 -> 靠缝倒角哑光 0.72~0.81）
          const rgGrad = rg.createLinearGradient(bx, by, bx, by + h);
          rgGrad.addColorStop(0.0, `rgb(${roughEdge},${roughEdge},${roughEdge})`);
          rgGrad.addColorStop(0.14, `rgb(${roughDry},${roughDry},${roughDry})`);
          rgGrad.addColorStop(0.48, `rgb(${roughMid},${roughMid},${roughMid})`);
          rgGrad.addColorStop(0.86, `rgb(${roughDry},${roughDry},${roughDry})`);
          rgGrad.addColorStop(1.0, `rgb(${roughEdge},${roughEdge},${roughEdge})`);
          rg.fillStyle = rgGrad;
          rg.fillRect(bx, by, bw, h);

          // 4) 粗犷手工斧刨木纹、深纤维导管与山纹（三通道同步对齐！）
          dg.save(); rg.save(); hg.save();
          dg.beginPath(); dg.rect(bx, by, bw, h); dg.clip();
          rg.beginPath(); rg.rect(bx, by, bw, h); rg.clip();
          hg.beginPath(); hg.rect(bx, by, bw, h); hg.clip();

          // 沿板长有机靴履磨润区与端头风干哑光过渡（彻底打破 1D 条带反光）
          const wearX = bx + bw * wearRelX;
          const wearY = by + h * 0.5;
          const wearPatch = rg.createRadialGradient(wearX, wearY, h * 0.14, wearX, wearY, bw * 0.45);
          wearPatch.addColorStop(0.0, `rgba(${roughWorn},${roughWorn},${roughWorn},0.72)`);
          wearPatch.addColorStop(0.58, `rgba(${roughMid},${roughMid},${roughMid},0.34)`);
          wearPatch.addColorStop(1.0, `rgba(${roughDry},${roughDry},${roughDry},0.0)`);
          rg.fillStyle = wearPatch;
          rg.fillRect(bx, by, bw, h);

          const roughEndL = rg.createLinearGradient(bx, by, bx + 42, by);
          roughEndL.addColorStop(0.0, `rgba(${roughEdge},${roughEdge},${roughEdge},0.68)`);
          roughEndL.addColorStop(1.0, `rgba(${roughDry},${roughDry},${roughDry},0.0)`);
          rg.fillStyle = roughEndL;
          rg.fillRect(bx, by, 42, h);
          const roughEndR = rg.createLinearGradient(bx + bw - 42, by, bx + bw, by);
          roughEndR.addColorStop(0.0, `rgba(${roughDry},${roughDry},${roughDry},0.0)`);
          roughEndR.addColorStop(1.0, `rgba(${roughEdge},${roughEdge},${roughEdge},0.68)`);
          rg.fillStyle = roughEndR;
          rg.fillRect(bx + bw - 42, by, 42, h);

          for (let g = 0; g < 22; g++) {
            const gy = by + 4 + (g / 22) * (h - 8);
            const isDeep = g % 3 === 0;
            dg.strokeStyle = isDeep ? 'rgba(24, 13, 6, 0.24)' : 'rgba(218, 174, 120, 0.08)';
            dg.lineWidth = isDeep ? 1.8 : 1.3;
            rg.strokeStyle = isDeep
              ? `rgba(${Math.min(198, roughDry + 18)},${Math.min(198, roughDry + 18)},${Math.min(198, roughDry + 18)},0.46)`
              : `rgba(${Math.max(134, roughWorn)},${Math.max(134, roughWorn)},${Math.max(134, roughWorn)},0.30)`;
            rg.lineWidth = isDeep ? 2.2 : 1.7;
            hg.strokeStyle = isDeep ? 'rgba(68, 68, 68, 0.42)' : 'rgba(216, 216, 216, 0.26)';
            hg.lineWidth = 1.8;

            dg.beginPath(); rg.beginPath(); hg.beginPath();
            for (let sx = 0; sx <= bw; sx += 24) {
              const wy = gy + Math.sin((bx + sx) * waveFreq + wavePhase + g * 0.45) * waveAmp;
              if (sx === 0) {
                dg.moveTo(bx + sx, wy); rg.moveTo(bx + sx, wy); hg.moveTo(bx + sx, wy);
              } else {
                dg.lineTo(bx + sx, wy); rg.lineTo(bx + sx, wy); hg.lineTo(bx + sx, wy);
              }
            }
            dg.stroke(); rg.stroke(); hg.stroke();
          }

          // 轻微横斜手工刨痕与酒馆靴跟划痕（同步写入粗糙度与高度，彻底消除塑料面反光）
          for (let s = 0; s < 16; s++) {
            const sx = bx + 12 + ((pSeed * 73 + s * 47) % Math.max(12, bw - 24));
            const sy = by + 8 + ((pSeed * 41 + s * 29) % Math.max(8, h - 16));
            const sl = 18 + (s % 4) * 10;
            const sdy = ((s % 3) - 1) * 3;
            dg.strokeStyle = s % 2 === 0 ? 'rgba(22, 12, 6, 0.14)' : 'rgba(196, 152, 102, 0.08)';
            dg.lineWidth = 1.1;
            dg.beginPath(); dg.moveTo(sx, sy); dg.lineTo(sx + sl, sy + sdy); dg.stroke();
            rg.strokeStyle = s % 2 === 0 ? 'rgba(182, 182, 182, 0.50)' : 'rgba(146, 146, 146, 0.34)';
            rg.lineWidth = 1.8;
            rg.beginPath(); rg.moveTo(sx, sy); rg.lineTo(sx + sl, sy + sdy); rg.stroke();
            hg.strokeStyle = 'rgba(54, 54, 54, 0.24)';
            hg.lineWidth = 1.2;
            hg.beginPath(); hg.moveTo(sx, sy); hg.lineTo(sx + sl, sy + sdy); hg.stroke();
          }

          // 柔和天然木节（带粗糙度压暗哑光与凹环高度）
          if (hasKnot) {
            const kx = bx + bw * knotRelX;
            const ky = by + h * knotRelY;
            const kg = dg.createRadialGradient(kx, ky, 2, kx, ky, 15);
            kg.addColorStop(0.0, 'rgba(26, 14, 7, 0.62)');
            kg.addColorStop(0.6, 'rgba(48, 28, 14, 0.28)');
            kg.addColorStop(1.0, 'rgba(48, 28, 14, 0)');
            dg.fillStyle = kg;
            dg.beginPath(); dg.ellipse(kx, ky, 18, 9, 0.08, 0, Math.PI * 2); dg.fill();
            rg.fillStyle = 'rgba(206, 206, 206, 0.60)';
            rg.beginPath(); rg.ellipse(kx, ky, 16, 8, 0.08, 0, Math.PI * 2); rg.fill();
            hg.fillStyle = 'rgba(62, 62, 62, 0.50)';
            hg.beginPath(); hg.ellipse(kx, ky, 14, 7, 0.08, 0, Math.PI * 2); hg.fill();
          }

          // 端头两枚沉头氧化锻铁木钉（哑光氧化铁 0.58，告别过亮塑料反光点）
          const nails = [
            [bx + 12, by + 16], [bx + 12, by + h - 16],
            [bx + bw - 12, by + 16], [bx + bw - 12, by + h - 16],
          ];
          for (let n = 0; n < nails.length; n++) {
            const [nx, ny] = nails[n];
            dg.fillStyle = 'rgba(20, 13, 9, 0.72)';
            dg.beginPath(); dg.arc(nx, ny, 3.2, 0, Math.PI * 2); dg.fill();
            rg.fillStyle = 'rgb(148,148,148)';
            rg.beginPath(); rg.arc(nx, ny, 2.8, 0, Math.PI * 2); rg.fill();
            hg.fillStyle = 'rgb(44,44,44)';
            hg.beginPath(); hg.arc(nx, ny, 3.8, 0, Math.PI * 2); hg.fill();
            hg.fillStyle = 'rgb(198,198,198)';
            hg.beginPath(); hg.arc(nx, ny, 2.0, 0, Math.PI * 2); hg.fill();
          }

          dg.restore(); rg.restore(); hg.restore();
        };

        drawPlank(curX);
        if (curX < 0) drawPlank(curX + sz);
        if (curX + pw > sz) drawPlank(curX - sz);
        curX += pw;
      }
    }

    const wrap = (cv, srgb) => {
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(10.5, 3.1);
      if (srgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!srgb && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return tracker.tex(t);
    };
    const normTex = typeof worldTex?.createNormalFromCanvas === 'function'
      ? (() => {
          const n = worldTex.createNormalFromCanvas(heightC, 3.15, { repeat: true, rx: 10.5, ry: 3.1 });
          return n ? tracker.tex(n) : null;
        })()
      : null;
    return {
      map: wrap(diffC, true),
      roughnessMap: wrap(roughC, false),
      bumpMap: wrap(heightC, false),
      normalMap: normTex,
    };
  })();

  const woodFloorTex = cloneTexSafe(tracker, THREE, worldTex?.woodPlanks?.('dark')?.map, 10.5, 3.1);
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial(
    tavernFloorSuite.map
      ? {
          color: 0xd8c2ac,
          map: tavernFloorSuite.map,
          roughnessMap: tavernFloorSuite.roughnessMap,
          ...(tavernFloorSuite.normalMap
            ? { normalMap: tavernFloorSuite.normalMap, normalScale: new THREE.Vector2(1.16, 1.16) }
            : { bumpMap: tavernFloorSuite.bumpMap, bumpScale: 0.026 }),
          roughness: tavernFloorSuite.roughnessMap ? 1.0 : 0.60,
          metalness: 0.0,
          envMapIntensity: 0.34,
        }
      : attachPbr(THREE, tracker, worldTex, {
          color: 0xa47c5b,
          ...(woodFloorTex ? { map: woodFloorTex } : {}),
          roughness: 0.64,
          metalness: 0.0,
          envMapIntensity: 0.34,
        }, 'walnut', { rx: 10.5, ry: 3.1, normalScale: 1.08 })
  ));

  const stoneTex = cloneTexSafe(tracker, THREE, worldTex?.stoneWall?.('dark'), 4, 2);
  const stoneWallMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x8e95a3,
    ...(stoneTex ? { map: stoneTex } : {}),
    roughness: 0.88,
    metalness: 0.05,
  }, 'ashlar', { rx: 4, ry: 2, normalScale: 1.15 })));

  const chimneyStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x827d77,
    ...(stoneTex ? { map: stoneTex } : {}),
    roughness: 0.96,
    metalness: 0.02,
  }, 'cobble', { rx: 3, ry: 3, normalScale: 1.42 })));

  const dressedStoneTex = cloneTexSafe(tracker, THREE, worldTex?.stoneWall?.('porcelain'), 2, 2);
  const dressedStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0xaba49b,
    ...(dressedStoneTex ? { map: dressedStoneTex } : {}),
    roughness: 0.92,
    metalness: 0.02,
  }, 'ashlar', { rx: 2, ry: 2, normalScale: 1.18 })));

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

  // 辅助：欧式雕花弧形橡木斜撑托架（Arched Timber Knee Brace）+ 锻铁包角件与黄铜铆钉（告别僵硬斜方盒！）
  const kneeArchShape = new THREE.Shape();
  kneeArchShape.moveTo(0, 0);
  kneeArchShape.lineTo(1.0, 0);
  kneeArchShape.lineTo(1.0, -0.18);
  kneeArchShape.quadraticCurveTo(0.42, -0.22, 0.18, -1.0);
  kneeArchShape.lineTo(0, -1.0);
  kneeArchShape.closePath();
  const kneeArchGeo = tracker.geo(new THREE.ExtrudeGeometry(kneeArchShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  kneeArchGeo.translate(0, 0, -0.09);

  function addTimberKneeWithIron(parent, x, y, z, dirX, dirZ, len = 1.45) {
    const reach = len * 0.70;
    const brace = new THREE.Mesh(kneeArchGeo, timberMat);
    brace.scale.set(reach, reach, 1.0);
    brace.position.set(x + dirX * 0.18, y - 0.02, z + dirZ * 0.18);
    if (dirX < 0) brace.rotation.y = Math.PI;
    else if (dirZ > 0) brace.rotation.y = -Math.PI * 0.5;
    else if (dirZ < 0) brace.rotation.y = Math.PI * 0.5;
    brace.castShadow = true;
    parent.add(brace);

    // 锻铁包角铁件 + 双黄铜铆钉
    const gusset = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(dirX !== 0 ? 0.42 : 0.26, 0.30, dirZ !== 0 ? 0.42 : 0.26)),
      ironMat
    );
    gusset.position.set(x + dirX * 0.14, y - 0.10, z + dirZ * 0.14);
    const rivet1 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 6, 6)), goldMat);
    rivet1.position.set(x + dirX * 0.22, y - 0.08, z + dirZ * 0.14 + 0.14);
    const rivet2 = rivet1.clone();
    rivet2.position.y = y - 0.18;
    parent.add(gusset, rivet1, rivet2);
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
  const carpetTopY = 0.014;
  const carpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(6.6, 3.45)), carpetMat);
  carpet.rotation.x = -Math.PI * 0.5;
  carpet.position.set(-0.6, carpetTopY, 0.35);
  carpet.receiveShadow = true;
  group.add(carpet);

  const fringeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdcb45a, roughness: 0.86 }));
  [-3.95, 2.75].forEach((fx) => {
    const fringe = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.16, 3.42)), fringeMat);
    fringe.rotation.x = -Math.PI * 0.5;
    fringe.position.set(fx, carpetTopY + 0.0015, 0.35);
    group.add(fringe);
  });

  // 主角希尔维亚近景双靴精准独立接触 AO（左靴 + 右靴两枚小羽化深色小椭圆精准对齐 sylvia_silver 像素鞋底 + 一层极柔和外围环境落地软影，彻底告别单一居中大黑圆！）
  const sylviaBootAoTex = createSoftRadialShadowTex(THREE, tracker, [
    [0.0, 1.0],
    [0.60, 0.97],
    [0.78, 0.56],
    [0.92, 0.12],
    [1.0, 0.0],
  ]);
  const sylviaCastSoftTex = createSoftRadialShadowTex(THREE, tracker, [
    [0.0, 0.68],
    [0.34, 0.42],
    [0.68, 0.14],
    [0.92, 0.02],
    [1.0, 0.0],
  ]);
  function makeSylviaShadowPlane(w, d, colHex, opacity, tex, renderOrder) {
    const geo = tracker.geo(new THREE.PlaneGeometry(w, d));
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      color: colHex,
      ...(tex ? { alphaMap: tex } : {}),
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = renderOrder;
    return mesh;
  }
  const sylviaContactShadow = new THREE.Group();
  sylviaContactShadow.name = 'northwind_sylvia_contact_shadow';
  // 层 1：极柔和外围环境落地软影（轻透柔雾，绝不凝成居中大黑圆！）
  const sylviaBacklitPivot = new THREE.Group();
  const sylviaBacklitCast = makeSylviaShadowPlane(1.06, 0.66, 0x160a08, 0.22, sylviaCastSoftTex, 8);
  sylviaBacklitCast.name = 'northwind_sylvia_ambient_soft_shadow';
  sylviaBacklitCast.position.set(0, 0.0, 0.14);
  sylviaBacklitPivot.add(sylviaBacklitCast);
  // 层 2：左靴足底 + 右靴足底两枚独立小椭圆接触 AO（核心浓度 0.72 压实贴合靴底，消除 2x 下左靴前掌与红毯纹交界 1px 轻浮感！）
  const sylviaBootLeftAo = makeSylviaShadowPlane(0.31, 0.18, 0x0a0406, 0.72, sylviaBootAoTex, 10);
  sylviaBootLeftAo.name = 'northwind_sylvia_boot_left_ao';
  sylviaBootLeftAo.position.set(-0.255, 0.0014, 0.026);
  sylviaBootLeftAo.rotation.y = 0.12;
  const sylviaBootRightAo = makeSylviaShadowPlane(0.29, 0.18, 0x0a0406, 0.72, sylviaBootAoTex, 10);
  sylviaBootRightAo.name = 'northwind_sylvia_boot_right_ao';
  sylviaBootRightAo.position.set(0.268, 0.0014, 0.03);
  sylviaBootRightAo.rotation.y = -0.10;
  sylviaContactShadow.add(sylviaBacklitPivot, sylviaBootLeftAo, sylviaBootRightAo);
  sylviaContactShadow.position.set(0.5, carpetTopY + 0.004, 1.35);
  sylviaBacklitPivot.rotation.y = Math.atan2(0.5 - (-0.6), 1.35 - (-3.22));
  group.add(sylviaContactShadow);

  // 门槛微融雪水湿润反光斑 + 粗麻门垫
  const puddleTex = createSnowMeltPuddleTex(THREE, tracker);
  const puddleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    ...(puddleTex ? { map: puddleTex } : { color: 0x94c5f0 }),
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
    pd.name = 'northwind_base_entrance_puddle';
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

  // 1.3 厚重北境原木柱梁桁架（将原穿入吧台与二层门的 5.15 柱精准移至 3.78，稳立银狼盾(3.38)与吧台酒架(4.16)之间，彻底清零 P0 穿模！）
  const pillarXs = [-14.8, -10.5, -5.25, -2.55, 1.35, 3.78, 11.4, 14.8];
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.4, 7.3, 0.44));
  const plinthKickGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.045, 0.56));
  const plinthLowerGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.14, 0.54));
  const plinthUpperGeo = tracker.geo(new THREE.BoxGeometry(0.48, 0.22, 0.48));
  pillarXs.forEach((px) => {
    // 双阶暖橡木雕饰柱础 + 锻铁贴地护踢箍带与上底箍（彻底告别浅灰白素面矩形石块感！）
    const plinthKick = new THREE.Mesh(plinthKickGeo, ironMat);
    plinthKick.position.set(px, 0.0225, backZ + 0.36);
    plinthKick.receiveShadow = true;
    const plinthLower = new THREE.Mesh(plinthLowerGeo, timberMat);
    plinthLower.position.set(px, 0.115, backZ + 0.36);
    plinthLower.castShadow = true;
    plinthLower.receiveShadow = true;
    const plinthUpper = new THREE.Mesh(plinthUpperGeo, warmOakMat);
    plinthUpper.position.set(px, 0.265, backZ + 0.36);
    plinthUpper.castShadow = true;
    plinthUpper.receiveShadow = true;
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

    group.add(plinthKick, plinthLower, plinthUpper, baseBand, post, midBand, topBand);

    // 左右 X 轴弧形雕花厚橡木斜撑（带锻铁包角件）
    [-1, 1].forEach((dir) => {
      if ((px < -14 && dir < 0) || (px > 14 && dir > 0)) return;
      addTimberKneeWithIron(group, px, 6.72, backZ + 0.36, dir, 0, 1.48);
    });
    // 二层回廊托梁斜撑（沿 Z 轴向前托起二层走道；省略 x=3.78 柱位斜撑以确保吧台上方视觉通透无遮挡！）
    if (Math.abs(px + 0.6) > 1.8 && Math.abs(px - 3.78) > 0.2) {
      addTimberKneeWithIron(group, px, loftY - 0.05, backZ + 0.38, 0, 1, 1.08);
    }
  });

  // 横贯酒馆的顶主大梁 + 二层夹层主托梁（带铁包片）
  const topGirder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(31.2, 0.48, 0.54)), timberMat);
  topGirder.position.set(0, 6.94, backZ + 0.36);
  group.add(topGirder);

  // 车旋瓶形古典木栏杆柱几何（LatheGeometry 替换直圆柱细棍！）
  const balGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.038, -0.41),
    new THREE.Vector2(0.038, -0.35),
    new THREE.Vector2(0.024, -0.30),
    new THREE.Vector2(0.044, -0.14),
    new THREE.Vector2(0.042, 0.02),
    new THREE.Vector2(0.022, 0.18),
    new THREE.Vector2(0.032, 0.27),
    new THREE.Vector2(0.024, 0.34),
    new THREE.Vector2(0.036, 0.37),
    new THREE.Vector2(0.036, 0.41),
  ], 10));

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
        emissiveIntensity: 1.1,
        roughness: 0.25,
      }))
    );
    doorGlow.position.set(doorX, loftY + 1.56, backZ + 0.45);
    group.add(loftDoorFrame, loftDoorLeaf, doorStrap, doorGlow);
  };
  buildMezzanineWing(-15.0, -2.45);
  buildMezzanineWing(1.25, 15.0);

  // 右后角直通二层客房回廊的厚橡木铁艺角梯（收束于 x ∈ [11.75, 14.38]，彻底避让东角立柱 14.8 与右拱窗，零穿模！）
  const stairGroup = new THREE.Group();
  const stairSteps = 12;
  for (let s = 0; s < stairSteps; s++) {
    const frac = s / stairSteps;
    const sx = 11.88 + frac * 2.34;
    const sy = 0.22 + frac * (loftY - 0.35);
    const tread = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.08, 0.96)), warmOakMat);
    tread.position.set(sx, sy, -2.84);
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairGroup.add(tread);
  }
  const stringerLen = Math.hypot(2.50, loftY - 0.12);
  const stringerAng = Math.atan2(loftY - 0.12, 2.50);
  [-2.38, -3.30].forEach((sz) => {
    const stringer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stringerLen, 0.24, 0.095)), timberMat);
    stringer.position.set(13.06, loftY * 0.48, sz);
    stringer.rotation.z = stringerAng;
    stairGroup.add(stringer);
  });
  const stairHandrail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stringerLen, 0.09, 0.11)), warmOakMat);
  stairHandrail.position.set(13.06, loftY * 0.48 + 0.96, -2.38);
  stairHandrail.rotation.z = stringerAng;
  const stairNewel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 1.25, 0.18)), timberMat);
  stairNewel.position.set(11.78, 0.62, -2.38);
  const stairNewelCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.1, 8, 8)), goldMat);
  stairNewelCap.position.set(11.78, 1.3, -2.38);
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
  extBackdrop.name = 'northwind_base_ext_backdrop';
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
  extRidgeMesh.name = 'northwind_base_ext_ridge';
  extRidgeMesh.position.set(0, 0.2, -12.2);
  exteriorGroup.add(extRidgeMesh);

  // 窗外厚雪坡地（透窗可见雪白地平线）
  const extSnowSlope = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(36, 9)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x7da4cf }))
  );
  extSnowSlope.name = 'northwind_base_ext_snow_slope';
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

  // 停用 H.createFireplace 基底重复的框套/砖膛/铁栅/柴火/火锥/PointLight，消除三层叠火、炉具互穿与拨火烧白；
  // 仅建轻量命名基础炉火组 northwind_base_hearth_fire（焦黑交叉薪柴 + 柔暖琥珀火舌，零发白圆锥），由 props.js 挂载精雕炉火时一键可逆隐藏！
  const charredLogTexPair = createCharredLogTex(THREE, tracker);
  const baseHearthFireGroup = new THREE.Group();
  baseHearthFireGroup.name = 'northwind_base_hearth_fire';
  baseHearthFireGroup.position.set(0, 0.28, 0.02);
  const baseLogMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x261712,
    ...(charredLogTexPair.map ? { map: charredLogTexPair.map } : {}),
    ...(charredLogTexPair.emissiveMap ? { emissiveMap: charredLogTexPair.emissiveMap } : {}),
    emissive: new THREE.Color(0xc94210),
    emissiveIntensity: 0.62,
    roughness: 0.94,
  }));
  const baseLogGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.078, 0.84, 8));
  [
    [-0.18, 0.09, 0.04, 0.12, 0.30, Math.PI * 0.5 - 0.15],
    [0.20, 0.11, -0.02, -0.10, -0.26, Math.PI * 0.5 + 0.16],
    [0.02, 0.17, 0.05, 0.18, 0.14, Math.PI * 0.5 + 0.08],
  ].forEach(([lx, ly, lz, rx, ry, rz]) => {
    const lg = new THREE.Mesh(baseLogGeo, baseLogMat);
    lg.position.set(lx, ly, lz);
    lg.rotation.set(rx, ry, rz);
    baseHearthFireGroup.add(lg);
  });
  const baseFlames = [];
  const baseFlameGeo = tracker.geo(new THREE.PlaneGeometry(0.76, 0.74, 6, 10));
  [
    { x: -0.22, y: 0.42, z: 0.02, ry: 0.32, sx: 0.90, sy: 0.88, seed: 1.2 },
    { x: 0.0, y: 0.45, z: 0.06, ry: 0.0, sx: 1.05, sy: 1.0, seed: 2.9 },
    { x: 0.22, y: 0.42, z: 0.03, ry: -0.32, sx: 0.92, sy: 0.86, seed: 4.7 },
  ].forEach((fl) => {
    const fMat = createSoftAmberFlameMat(THREE, tracker, fl.seed);
    const fMesh = new THREE.Mesh(baseFlameGeo, fMat);
    fMesh.position.set(fl.x, fl.y, fl.z);
    fMesh.scale.set(fl.sx, fl.sy, 1);
    fMesh.rotation.y = fl.ry;
    baseHearthFireGroup.add(fMesh);
    baseFlames.push({ mesh: fMesh, mat: fMat, sx: fl.sx, sy: fl.sy });
  });
  hearthGroup.add(baseHearthFireGroup);

  let fireplaceStoked = 1.0;
  const fireplace = {
    group: baseHearthFireGroup,
    stoke(mult = 1.35) {
      fireplaceStoked = Math.min(1.22, Math.max(1.0, mult));
    },
    update(elapsed) {
      const t = elapsed || 0;
      fireplaceStoked += (1.0 - fireplaceStoked) * 0.03;
      if (!baseHearthFireGroup.visible) return;
      for (let i = 0; i < baseFlames.length; i++) {
        const f = baseFlames[i];
        f.mat.uniforms.uTime.value = t;
        f.mat.uniforms.uBoost.value = Math.min(1.12, (0.90 + 0.08 * Math.sin(t * 8.4 + i)) * fireplaceStoked);
      }
    },
  };

  // 深凹烟熏耐火砖炉膛内衬（完整封合粗石拱券后方的炉膛背墙与侧壁，绝不漏出浅色背景墙！）
  const sootBrickMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x1b1412,
    roughness: 0.95,
    metalness: 0.02,
  }, 'ashlar', { rx: 2, ry: 2, normalScale: 0.9 })));
  const fireboxBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 2.28, 0.16)), sootBrickMat);
  fireboxBack.position.set(0, 1.38, -0.44);
  const fireboxCheekL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.20, 0.84)), sootBrickMat);
  fireboxCheekL.position.set(-0.96, 1.34, -0.04);
  const fireboxCheekR = fireboxCheekL.clone();
  fireboxCheekR.position.x = 0.96;
  hearthGroup.add(fireboxBack, fireboxCheekL, fireboxCheekR);

  // 扩容粗石双阶炉台基座（专属壁炉防火粗石板三通道：深石缝炭灰 AO + 粗石粒粗糙度层次 + 对齐 Sobel 法线槽深）
  const hearthFlagstoneSuite = (() => {
    const sz = 512;
    const diffC = makeCanvas(sz, sz);
    const roughC = makeCanvas(sz, sz);
    const heightC = makeCanvas(sz, sz);
    if (!diffC || !roughC || !heightC || typeof diffC.getContext !== 'function') {
      return { baseMap: null, baseRough: null, baseNorm: null, topMap: null, topRough: null, topNorm: null };
    }
    const dg = diffC.getContext('2d');
    const rg = roughC.getContext('2d');
    const hg = heightC.getContext('2d');
    if (!dg || !rg || !hg) {
      return { baseMap: null, baseRough: null, baseNorm: null, topMap: null, topRough: null, topNorm: null };
    }
    let hs = 39413;
    const hrand = () => { hs = (hs * 16807) % 2147483647; return (hs - 1) / 2147483646; };

    // 深邃烟灰石缝基底
    dg.fillStyle = '#25211e';
    dg.fillRect(0, 0, sz, sz);
    rg.fillStyle = 'rgb(248,248,248)';
    rg.fillRect(0, 0, sz, sz);
    hg.fillStyle = 'rgb(22,22,22)';
    hg.fillRect(0, 0, sz, sz);

    const rows = 4;
    const rh = sz / rows;
    const colPatterns = [
      [0.34, 0.30, 0.36],
      [0.28, 0.40, 0.32],
      [0.36, 0.32, 0.32],
      [0.32, 0.34, 0.34],
    ];
    const rowOff = [0, 74, 34, 108];

    for (let r = 0; r < rows; r++) {
      const y0 = Math.round(r * rh);
      const h = Math.round((r + 1) * rh) - y0;
      const cols = colPatterns[r];
      let curX = -rowOff[r];
      for (let c = 0; c < cols.length; c++) {
        const bw = Math.round(cols[c] * sz);
        const lum = 104 + Math.round((hrand() - 0.5) * 26);
        const warm = Math.round((hrand() - 0.45) * 14);
        const rVal = Math.max(66, Math.min(152, lum + warm));
        const gVal = Math.max(64, Math.min(146, lum + Math.round(warm * 0.6)));
        const bVal = Math.max(62, Math.min(144, lum - Math.round(warm * 0.4)));
        const sh = Math.round(176 + (hrand() - 0.5) * 28);
        const rCenter = Math.round(186 + hrand() * 24); // 石板踩磨微温 0.73..0.82
        const rEdge = Math.min(242, rCenter + 32); // 粗凿外沿 0.85..0.95
        const gap = 6;

        const drawSlab = (ox) => {
          const sx = ox + gap;
          const sy = y0 + gap;
          const sw = bw - gap * 2;
          const slh = h - gap * 2;
          if (sw <= 6 || slh <= 6) return;

          // 高度场倒角台阶
          hg.fillStyle = `rgb(${Math.round(sh * 0.56)},${Math.round(sh * 0.56)},${Math.round(sh * 0.56)})`;
          hg.fillRect(sx - 2, sy - 2, sw + 4, slh + 4);
          hg.fillStyle = `rgb(${sh},${sh},${sh})`;
          hg.fillRect(sx + 2, sy + 2, Math.max(2, sw - 4), Math.max(2, slh - 4));

          // 漫反射暖炭灰粗凿防火石板
          const sg = dg.createLinearGradient(sx, sy, sx + sw, sy + slh);
          sg.addColorStop(0.0, `rgb(${Math.min(255, rVal + 10)},${Math.min(255, gVal + 9)},${Math.min(255, bVal + 8)})`);
          sg.addColorStop(0.55, `rgb(${rVal},${gVal},${bVal})`);
          sg.addColorStop(1.0, `rgb(${Math.max(0, rVal - 14)},${Math.max(0, gVal - 13)},${Math.max(0, bVal - 12)})`);
          dg.fillStyle = sg;
          dg.fillRect(sx, sy, sw, slh);

          // 粗糙度：外沿粗凿哑光 + 板面微磨半哑光
          rg.fillStyle = `rgb(${rEdge},${rEdge},${rEdge})`;
          rg.fillRect(sx, sy, sw, slh);
          rg.fillStyle = `rgb(${rCenter},${rCenter},${rCenter})`;
          rg.fillRect(sx + 8, sy + 8, Math.max(4, sw - 16), Math.max(4, slh - 16));

          // 烟灰风化斑与手工粗石晶粒（三通道对齐）
          for (let p = 0; p < 140; p++) {
            const px = sx + ((r * 79 + c * 53 + p * 37) % Math.max(4, sw));
            const py = sy + ((r * 61 + c * 43 + p * 29) % Math.max(4, slh));
            const ps = 1.6 + (p % 3) * 0.9;
            const dark = p % 3 === 0;
            dg.fillStyle = dark ? 'rgba(20,18,16,0.26)' : (p % 3 === 1 ? 'rgba(218,210,198,0.16)' : 'rgba(72,64,56,0.18)');
            dg.fillRect(px, py, ps, ps);
            rg.fillStyle = dark ? 'rgba(248,248,248,0.28)' : 'rgba(156,156,156,0.20)';
            rg.fillRect(px, py, ps, ps);
            hg.fillStyle = dark ? 'rgba(42,42,42,0.34)' : 'rgba(232,232,232,0.26)';
            hg.fillRect(px, py, ps, ps);
          }

          // 石块倒角亮棱与深缝压边 AO
          dg.strokeStyle = 'rgba(214,206,194,0.16)';
          dg.lineWidth = 2.5;
          dg.strokeRect(sx + 2, sy + 2, Math.max(2, sw - 4), Math.max(2, slh - 4));
          dg.strokeStyle = 'rgba(16,14,12,0.42)';
          dg.lineWidth = 3.5;
          dg.strokeRect(sx, sy, sw, slh);
        };

        drawSlab(curX);
        if (curX < 0) drawSlab(curX + sz);
        if (curX + bw > sz) drawSlab(curX - sz);
        curX += bw;
      }
    }

    const wrap = (cv, rx, ry, srgb) => {
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      if (srgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!srgb && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return tracker.tex(t);
    };
    const makeNorm = (rx, ry) => {
      if (typeof worldTex?.createNormalFromCanvas !== 'function') return null;
      const n = worldTex.createNormalFromCanvas(heightC, 3.0, { repeat: true, rx, ry });
      return n ? tracker.tex(n) : null;
    };
    return {
      baseMap: wrap(diffC, 2.8, 1.1, true),
      baseRough: wrap(roughC, 2.8, 1.1, false),
      baseNorm: makeNorm(2.8, 1.1),
      topMap: wrap(diffC, 0.65, 0.65, true),
      topRough: wrap(roughC, 0.65, 0.65, false),
      topNorm: makeNorm(0.65, 0.65),
    };
  })();

  const hearthPadBaseMat = hearthFlagstoneSuite.baseMap
    ? tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xa29a91,
        map: hearthFlagstoneSuite.baseMap,
        roughnessMap: hearthFlagstoneSuite.baseRough,
        ...(hearthFlagstoneSuite.baseNorm
          ? { normalMap: hearthFlagstoneSuite.baseNorm, normalScale: new THREE.Vector2(1.24, 1.24) }
          : {}),
        roughness: 0.96,
        metalness: 0.02,
      }))
    : chimneyStoneMat;
  const hearthPadTopMat = hearthFlagstoneSuite.topMap
    ? tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xb6aea4,
        map: hearthFlagstoneSuite.topMap,
        roughnessMap: hearthFlagstoneSuite.topRough,
        ...(hearthFlagstoneSuite.topNorm
          ? { normalMap: hearthFlagstoneSuite.topNorm, normalScale: new THREE.Vector2(1.16, 1.16) }
          : {}),
        roughness: 0.95,
        metalness: 0.02,
      }))
    : dressedStoneMat;

  const hearthPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.24, 0.23, 1.64)), hearthPadBaseMat);
  hearthPad.position.set(0, 0.115, 0.28);
  hearthPad.receiveShadow = true;
  const padTrimShape = new THREE.Shape();
  padTrimShape.moveTo(-2.16, -0.84);
  padTrimShape.lineTo(2.16, -0.84);
  padTrimShape.lineTo(2.16, 0.84);
  padTrimShape.lineTo(-2.16, 0.84);
  padTrimShape.closePath();
  const hearthPadTrimGeo = tracker.geo(new THREE.ExtrudeGeometry(padTrimShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  hearthPadTrimGeo.rotateX(Math.PI * 0.5);
  const hearthPadTrim = new THREE.Mesh(hearthPadTrimGeo, hearthPadTopMat);
  hearthPadTrim.position.set(0, 0.275, 0.28);
  hearthPadTrim.receiveShadow = true;
  // 压边石挑檐下暗缝槽 + 地台底部紧贴木地板的深暗 AO 暗缝条
  const seamAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x0e0907,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  }));
  const underTrimSeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.28, 0.022, 1.67)), seamAoMat);
  underTrimSeam.position.set(0, 0.222, 0.28);
  const baseFrontSeam = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.42, 0.22)), seamAoMat);
  baseFrontSeam.rotation.x = -Math.PI * 0.5;
  baseFrontSeam.position.set(0, 0.008, 1.12);
  hearthGroup.add(hearthPad, hearthPadTrim, underTrimSeam, baseFrontSeam);

  // 左右粗石堆砌壁炉立墩 + 外侧错缝倒角粗凿隅石（Quoins，内壁齐直对齐 ±0.96 绝不侵入炉口）+ 雕刻石托座（Corbels）
  const quoinEvenShape = new THREE.Shape();
  quoinEvenShape.moveTo(-0.40, -0.14); quoinEvenShape.lineTo(0.40, -0.14);
  quoinEvenShape.lineTo(0.40, 0.14); quoinEvenShape.lineTo(-0.40, 0.14); quoinEvenShape.closePath();
  const quoinEvenGeo = tracker.geo(new THREE.ExtrudeGeometry(quoinEvenShape, {
    depth: 1.18, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2,
  }));
  quoinEvenGeo.translate(0, 0, -0.59);
  const quoinOddShape = new THREE.Shape();
  quoinOddShape.moveTo(-0.36, -0.14); quoinOddShape.lineTo(0.36, -0.14);
  quoinOddShape.lineTo(0.36, 0.14); quoinOddShape.lineTo(-0.36, 0.14); quoinOddShape.closePath();
  const quoinOddGeo = tracker.geo(new THREE.ExtrudeGeometry(quoinOddShape, {
    depth: 1.12, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.016, bevelSegments: 2,
  }));
  quoinOddGeo.translate(0, 0, -0.56);

  [-1, 1].forEach((side) => {
    const jx = side * 1.36;
    const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 2.38, 1.12)), chimneyStoneMat);
    jamb.position.set(jx, 1.38, 0.08);
    jamb.castShadow = true;
    jamb.receiveShadow = true;
    hearthGroup.add(jamb);
    for (let r = 0; r < 5; r++) {
      const qw = r % 2 === 0 ? 0.84 : 0.76;
      const q = new THREE.Mesh(
        r % 2 === 0 ? quoinEvenGeo : quoinOddGeo,
        r % 2 === 0 ? dressedStoneMat : chimneyStoneMat
      );
      q.position.set(jx + side * (qw - 0.76) * 0.5, 0.46 + r * 0.44, 0.1);
      hearthGroup.add(q);
    }
    // 承托厚焦木壁炉架的雕花阶梯石托座（告别纯方盒 corbel！）
    const corbelShape = new THREE.Shape();
    corbelShape.moveTo(0, 0);
    corbelShape.lineTo(0.56, 0);
    corbelShape.lineTo(0.56, -0.11);
    corbelShape.quadraticCurveTo(0.32, -0.14, 0.24, -0.25);
    corbelShape.quadraticCurveTo(0.16, -0.36, 0.08, -0.38);
    corbelShape.lineTo(0, -0.38);
    corbelShape.closePath();
    const corbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      bevelSegments: 2,
    }));
    corbelGeo.translate(0, 0, -0.18);
    const corbel = new THREE.Mesh(corbelGeo, dressedStoneMat);
    corbel.rotation.y = -Math.PI * 0.5;
    corbel.position.set(jx, 2.57, 0.16);
    hearthGroup.add(corbel);
  });

  // 唯一统一的精雕倒角石拱券壁炉口（11 块真正梯形楔石倒角 Voussoirs + 阶梯突出大拱顶锁石 Keystone）
  const archSpanR = 0.94;
  const archSpringY = 1.22;
  const archVoussoirs = 11;
  const archDTheta = Math.PI / archVoussoirs;
  function makeBeveledVoussoirGeo(innerW, outerW, radialH, depth) {
    const sh = new THREE.Shape();
    sh.moveTo(-radialH * 0.5, -innerW * 0.5);
    sh.lineTo(radialH * 0.5, -outerW * 0.5);
    sh.lineTo(radialH * 0.5, outerW * 0.5);
    sh.lineTo(-radialH * 0.5, innerW * 0.5);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: depth - 0.036,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    g.translate(0, 0, -(depth - 0.036) * 0.5);
    return tracker.geo(g);
  }
  const regularInnerW = 2 * archSpanR * Math.sin(archDTheta * 0.47);
  const regularOuterW = 2 * (archSpanR + 0.35) * Math.sin(archDTheta * 0.47);
  const voussoirGeoA = makeBeveledVoussoirGeo(regularInnerW, regularOuterW, 0.33, 0.40);
  const voussoirGeoB = makeBeveledVoussoirGeo(regularInnerW, regularOuterW * 1.02, 0.36, 0.42);
  const keystoneGeo = makeBeveledVoussoirGeo(regularInnerW * 1.06, regularOuterW * 1.22, 0.44, 0.50);

  for (let i = 0; i < archVoussoirs; i++) {
    const ang = (i + 0.5) * archDTheta;
    const isKey = i === Math.floor(archVoussoirs / 2);
    const vRad = archSpanR + 0.165 + (isKey ? 0.035 : (i % 2 === 0 ? 0.012 : 0));
    const vx = Math.cos(ang) * vRad;
    const vy = archSpringY + Math.sin(ang) * vRad;
    const vBlock = new THREE.Mesh(
      isKey ? keystoneGeo : (i % 2 === 0 ? voussoirGeoB : voussoirGeoA),
      isKey || i % 2 === 0 ? dressedStoneMat : chimneyStoneMat
    );
    vBlock.position.set(vx, vy, isKey ? 0.43 : (0.39 + (i % 2 === 0 ? 0.014 : 0)));
    vBlock.rotation.z = ang;
    vBlock.castShadow = true;
    vBlock.receiveShadow = true;
    hearthGroup.add(vBlock);
  }
  // 拱肩砌石填充眉墙（平滑承接至壁炉架）
  const archSpandrelShape = new THREE.Shape();
  archSpandrelShape.moveTo(-1.32, 0);
  archSpandrelShape.lineTo(-1.32, 1.36);
  archSpandrelShape.lineTo(1.32, 1.36);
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
  archSpandrel.position.set(0, archSpringY, 0.20);
  hearthGroup.add(archSpandrel);

  // 炉膛内基础锻铁旋转吊臂 + 悬挂红铜炖锅（命名以便 props.js 挂载精雕双耳炖锅时无损可逆隐藏，保证全炉唯一悬锅！）
  const hearthCraneGroup = new THREE.Group();
  hearthCraneGroup.name = 'northwind_base_hearth_crane_pot';
  hearthCraneGroup.position.set(-0.88, 1.56, 0.02);
  const cranePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.92, 8)), ironMat);
  cranePost.position.y = -0.35;
  const craneArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.045, 0.04)), ironMat);
  craneArm.position.set(0.50, 0.04, 0);
  const craneBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.035, 0.035)), ironMat);
  craneBrace.position.set(0.30, -0.22, 0);
  craneBrace.rotation.z = 0.65;
  hearthCraneGroup.add(cranePost, craneArm, craneBrace);

  // 吊锅挂钩摆动枢轴
  const hearthPotPivot = new THREE.Group();
  hearthPotPivot.position.set(0.84, 0.02, 0);
  const trammelBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.40, 0.024)), ironMat);
  trammelBar.position.y = -0.20;
  const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.014, 6, 12)), ironMat);
  hookRing.position.y = -0.43;
  const potBail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.016, 6, 16, Math.PI)), ironMat);
  potBail.position.y = -0.64;
  const hangingPot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.27, 16, 12)), copperMat);
  hangingPot.name = 'northwind_base_hanging_pot';
  hangingPot.scale.set(1.08, 0.82, 1.08);
  hangingPot.position.y = -0.76;
  const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.024, 8, 16)), copperMat);
  potRim.rotation.x = Math.PI * 0.5;
  potRim.position.y = -0.58;
  const potLid = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.23, 0.1, 14)), copperMat);
  potLid.position.y = -0.53;
  hearthPotPivot.add(trammelBar, hookRing, potBail, hangingPot, potRim, potLid);
  hearthCraneGroup.add(hearthPotPivot);
  hearthGroup.add(hearthCraneGroup);

  // 炉膛内壁浮雕铸铁火背板（Iron Fireback，防壁炉内部平淡黑板）
  const firebackShape = new THREE.Shape();
  firebackShape.moveTo(-0.56, 0);
  firebackShape.lineTo(0.56, 0);
  firebackShape.lineTo(0.56, 0.86);
  firebackShape.quadraticCurveTo(0.32, 1.06, 0, 1.12);
  firebackShape.quadraticCurveTo(-0.32, 1.06, -0.56, 0.86);
  firebackShape.closePath();
  const firebackGeo = tracker.geo(new THREE.ExtrudeGeometry(firebackShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  const fireback = new THREE.Mesh(firebackGeo, ironMat);
  fireback.position.set(0, 0.30, -0.35);
  const firebackEmblem = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.018, 6, 16)), ironMat);
  firebackEmblem.position.set(0, 0.86, -0.295);
  hearthGroup.add(fireback, firebackEmblem);

  // 拔高至屋顶的厚重块石垒砌烟囱胸墙（新增错缝石块浮雕 + 收分石檐 + 熟铁箍带 + 倒角焦木壁炉架）
  const chimneyLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.38, 2.25, 1.15)), chimneyStoneMat);
  chimneyLower.position.set(0, 3.85, -0.04);
  chimneyLower.castShadow = true;
  const chimneyStepLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.54, 0.16, 1.24)), dressedStoneMat);
  chimneyStepLedge.position.set(0, 4.96, -0.02);
  const chimneyUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 3.7, 0.96)), chimneyStoneMat);
  chimneyUpper.position.set(0, 6.72, -0.1);
  hearthGroup.add(chimneyLower, chimneyStepLedge, chimneyUpper);

  // 烟囱胸墙两侧错缝凸起粗石隅石浮雕（消除大块光面灰盒！）
  for (let row = 0; row < 4; row++) {
    const ry = 3.06 + row * 0.44;
    const isWide = row % 2 === 0;
    [-1, 1].forEach((side) => {
      const ashlarBlk = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(isWide ? 0.56 : 0.44, 0.34, 1.20)),
        isWide ? dressedStoneMat : chimneyStoneMat
      );
      ashlarBlk.position.set(side * (1.70 - (isWide ? 0.24 : 0.18)), ry, -0.03);
      hearthGroup.add(ashlarBlk);
    });
  }
  for (let row = 0; row < 5; row++) {
    const ry = 5.28 + row * 0.52;
    const isWide = row % 2 === 0;
    [-1, 1].forEach((side) => {
      const upperBlk = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(isWide ? 0.44 : 0.34, 0.38, 1.02)),
        isWide ? dressedStoneMat : chimneyStoneMat
      );
      upperBlk.position.set(side * (1.25 - (isWide ? 0.18 : 0.14)), ry, -0.09);
      hearthGroup.add(upperBlk);
    });
  }

  // 上铁箍抬升至 y = 5.65（稳坐上烟囱段），与降位后的鹿角纹章盾饰保持充裕垂直净空，绝对零横穿！
  const lowerIronBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.52, 0.12, 1.24)), ironMat);
  lowerIronBand.position.set(0, 2.82, -0.03);
  const upperIronBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.64, 0.13, 1.06)), ironMat);
  upperIronBand.position.set(0, 5.65, -0.09);
  hearthGroup.add(lowerIronBand, upperIronBand);

  // 倒角厚重焦木壁炉架（Beveled Mantel Beam + 锻铁铆钉包角铁带）
  const mantelShape = new THREE.Shape();
  mantelShape.moveTo(-2.00, -0.11);
  mantelShape.lineTo(2.00, -0.11);
  mantelShape.lineTo(2.00, 0.11);
  mantelShape.lineTo(-2.00, 0.11);
  mantelShape.closePath();
  const woodMantelGeo = tracker.geo(new THREE.ExtrudeGeometry(mantelShape, {
    depth: 1.14,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.020,
    bevelSegments: 2,
  }));
  woodMantelGeo.translate(0, 0, -0.57);
  const woodMantel = new THREE.Mesh(woodMantelGeo, timberMat);
  woodMantel.position.set(0, 2.68, 0.14);
  woodMantel.castShadow = true;
  [-1.92, 1.92].forEach((mx) => {
    const mStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.27, 1.22)), ironMat);
    mStrap.position.set(mx, 2.68, 0.14);
    const mRivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 6, 6)), goldMat);
    mRivet.position.set(mx, 2.68, 0.76);
    hearthGroup.add(mStrap, mRivet);
  });
  hearthGroup.add(woodMantel);

  // 烟囱胸墙正中央：宏伟北境鹿角纹章盾饰（y = 3.76, z = 0.60, scale = 0.88，战戟底 2.95 > 下铁箍 2.88 且鹿角顶 4.66 < 上铁箍 5.58，绝对零横穿！）
  const mainCrest = createAntlerHeraldicCrest(THREE, tracker, {
    shieldTex: heraldicShieldTex,
    ironMat,
    goldMat,
    timberMat,
    scale: 0.88,
    withHalberds: true,
  });
  mainCrest.position.set(0, 3.76, 0.60);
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

  // 炉膛内深炭暗红龟裂余烬床（替换平涂亮橘方块！雕刻拱丘炭床 + 碎焦炭块，峰值严格 <= 1.25）
  const emberBedTex = createCrackedEmberBedTex(THREE, tracker);
  const emberBedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a1a15,
    ...(emberBedTex.map ? { map: emberBedTex.map } : {}),
    ...(emberBedTex.emissiveMap ? { emissiveMap: emberBedTex.emissiveMap } : {}),
    emissive: new THREE.Color(0xe04810),
    emissiveIntensity: 0.88,
    roughness: 0.94,
    metalness: 0.02,
  }));
  const emberMoundGeo = tracker.geo(new THREE.PlaneGeometry(1.56, 0.62, 16, 8));
  emberMoundGeo.rotateX(-Math.PI * 0.5);
  const emPos = emberMoundGeo.attributes.position;
  for (let i = 0; i < emPos.count; i++) {
    const ex = emPos.getX(i);
    const ez = emPos.getZ(i);
    const nx = ex / 0.78;
    const nz = ez / 0.31;
    const dome = Math.max(0, 1.0 - (nx * nx * 0.78 + nz * nz * 0.88));
    const lump = 0.015 * Math.sin(ex * 11.3 + ez * 9.7) * Math.cos(ez * 14.1 - ex * 5.2);
    emPos.setY(i, Math.max(0, dome * 0.115 + lump * dome));
  }
  emberMoundGeo.computeVertexNormals();
  const emberBed = new THREE.Mesh(emberMoundGeo, emberBedMat);
  emberBed.position.set(0, 0.282, 0.02);
  hearthGroup.add(emberBed);

  // 炭床表面散置焦黑碳块（打断平面，透出炭缝深红余烬）
  const darkCoalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a1210,
    emissive: new THREE.Color(0x8c2208),
    emissiveIntensity: 0.24,
    roughness: 0.96,
  }));
  const coalChunkGeo = tracker.geo(new THREE.DodecahedronGeometry(0.048, 0));
  [
    [-0.46, 0.02, 0.12, 1.2, 0.55, 0.9], [-0.24, 0.05, -0.06, 1.1, 0.62, 1.0],
    [-0.08, 0.07, 0.14, 1.3, 0.58, 0.85], [0.14, 0.07, -0.04, 1.0, 0.64, 1.1],
    [0.32, 0.05, 0.10, 1.25, 0.54, 0.9], [0.48, 0.02, -0.08, 1.1, 0.50, 0.95],
    [-0.34, 0.04, 0.18, 0.95, 0.48, 0.85], [0.22, 0.04, 0.19, 1.05, 0.52, 0.8],
  ].forEach(([cx, cy, cz, sx, sy, sz], ci) => {
    const ch = new THREE.Mesh(coalChunkGeo, darkCoalMat);
    ch.position.set(cx, 0.286 + cy, 0.02 + cz);
    ch.scale.set(sx, sy, sz);
    ch.rotation.set(ci * 0.7, ci * 1.1, ci * 0.4);
    hearthGroup.add(ch);
  });

  // 独立厚重锻铁护火栅栏（缩短总宽至 1.52m ∈ [-0.76, +0.76] 严避左右石墙 ±0.96，底部补齐厚重锻铁脚座稳坐石台 y=0.29！）
  const grateGroup = new THREE.Group();
  grateGroup.name = 'northwind_fireplace_grate';
  const grateTopY = 0.65;
  const grateBotY = 0.355;
  const grateZ = 0.46;
  // 左右厚重锻铁拱足脚座 + 粗立柱 + 顶部锻铁球冠
  [-0.72, 0.72].forEach((gx) => {
    const footPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.042, 0.30)), ironMat);
    footPad.position.set(gx, 0.311, grateZ - 0.02);
    const footShoeF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.028, 0.075)), ironMat);
    footShoeF.position.set(gx, 0.304, grateZ + 0.12);
    const footShoeB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.028, 0.075)), ironMat);
    footShoeB.position.set(gx, 0.304, grateZ - 0.16);
    const endPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 8)), ironMat);
    endPost.position.set(gx, 0.52, grateZ);
    const postFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 8)), goldMat);
    postFinial.position.set(gx, 0.745, grateZ);
    grateGroup.add(footPad, footShoeF, footShoeB, endPost, postFinial);
  });
  // 中央辅助支撑矮铁足
  const midFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.068, 0.18)), ironMat);
  midFoot.position.set(0, 0.324, grateZ);
  grateGroup.add(midFoot);
  // 上下收束横杆（总宽 1.50m <= 1.52m，两端离左右石墩内壁留足 20cm+ 净空，绝不刺墙！）
  const grateTopRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.038, 0.038)), ironMat);
  grateTopRail.position.set(0, grateTopY, grateZ);
  const grateBotRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.036, 0.038)), ironMat);
  grateBotRail.position.set(0, grateBotY, grateZ);
  grateGroup.add(grateTopRail, grateBotRail);
  // 7 根等距锻铁竖栅栏杆 + 矛尖饰顶
  const grateBarGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.34, 6));
  const grateSpearGeo = tracker.geo(new THREE.ConeGeometry(0.020, 0.06, 5));
  for (let i = -3; i <= 3; i++) {
    const bx = i * 0.205;
    const bar = new THREE.Mesh(grateBarGeo, ironMat);
    bar.position.set(bx, (grateTopY + grateBotY) * 0.5 + 0.01, grateZ);
    const tip = new THREE.Mesh(grateSpearGeo, ironMat);
    tip.position.set(bx, grateTopY + 0.048, grateZ);
    grateGroup.add(bar, tip);
  }
  hearthGroup.add(grateGroup);

  // 壁炉台架上的 3A 精雕生活道具：LatheGeometry 釉陶盐罐（配木塞）+ 带弯嘴顶盖红铜水壶（告别粗圆柱与球！）
  const ceramicMat = tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0xe6dcc8, roughness: 0.34, clearcoat: 0.55 }));
  const ceramicBlueMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b5c8a, roughness: 0.42 }));
  const crockCorkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9b7246, roughness: 0.88 }));
  const crockGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.096, 0.065),
    new THREE.Vector2(0.092, 0.145),
    new THREE.Vector2(0.062, 0.188),
    new THREE.Vector2(0.070, 0.212),
    new THREE.Vector2(0.056, 0.216),
  ], 16));
  const saltJar1 = new THREE.Group();
  saltJar1.position.set(-1.38, 2.80, 0.28);
  const sj1Body = new THREE.Mesh(crockGeo, ceramicMat);
  const sj1Band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.094, 0.006, 6, 16)), ceramicBlueMat);
  sj1Band.rotation.x = Math.PI * 0.5;
  sj1Band.position.y = 0.115;
  const sj1Cork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.046, 0.042, 10)), crockCorkMat);
  sj1Cork.position.y = 0.225;
  saltJar1.add(sj1Body, sj1Band, sj1Cork);

  const saltJar2 = saltJar1.clone();
  saltJar2.scale.setScalar(0.80);
  saltJar2.position.set(-1.10, 2.80, 0.34);

  const kettleGrp = new THREE.Group();
  kettleGrp.position.set(1.22, 2.80, 0.28);
  kettleGrp.rotation.y = -0.42;
  const kettleBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.155, 0.045),
    new THREE.Vector2(0.142, 0.125),
    new THREE.Vector2(0.085, 0.175),
    new THREE.Vector2(0.092, 0.188),
    new THREE.Vector2(0.078, 0.192),
  ], 18));
  const kettleBody = new THREE.Mesh(kettleBodyGeo, copperMat);
  const kettleLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.080, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), copperMat);
  kettleLid.position.y = 0.186;
  const kettleKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 8)), goldMat);
  kettleKnob.position.y = 0.272;
  const kettleSpout = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.125, 0.065, 0),
      new THREE.Vector3(0.192, 0.115, 0),
      new THREE.Vector3(0.215, 0.195, 0),
    ]), 10, 0.016, 7, false)),
    copperMat
  );
  const kettleHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.013, 6, 16, Math.PI)), ironMat);
  kettleHandle.position.y = 0.175;
  kettleGrp.add(kettleBody, kettleLid, kettleKnob, kettleSpout, kettleHandle);
  hearthGroup.add(saltJar1, saltJar2, kettleGrp);

  const curedMeatMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7c2d23, roughness: 0.66 }));
  const herbMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b5c34, roughness: 0.9 }));
  const twineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc2a87e, roughness: 0.92 }));
  // 壁炉厚橡木挂梁 woodMantel 底面严格位于 y = 2.68 - 0.12 = 2.56；为香肠与倒挂香草补建垂直麻绳段与梁底铁钩钉彻底接实！
  const mantelBottomY = 2.56;
  const hookPinGeo = tracker.geo(new THREE.TorusGeometry(0.016, 0.005, 6, 10));
  const twineKnotGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.007, 6, 10));
  twineKnotGeo.rotateX(Math.PI * 0.5);
  [-1.78, -1.58].forEach((mx, i) => {
    const sy = 2.30 - i * 0.06;
    const sausage = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.058, 0.26, 5, 8)), curedMeatMat);
    sausage.position.set(mx, sy, 0.58);
    // CapsuleGeometry(0.058, 0.26) 半高 = 0.188，麻绳从香肠顶端嵌入处直连梁底 y = 2.57
    const topAttachY = sy + 0.175;
    const ropeEndY = mantelBottomY + 0.015;
    const ropeLen = Math.max(0.04, ropeEndY - topAttachY);
    const rope = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.009, ropeLen, 6)), twineMat);
    rope.position.set(mx, (topAttachY + ropeEndY) * 0.5, 0.58);
    const knot = new THREE.Mesh(twineKnotGeo, twineMat);
    knot.position.set(mx, topAttachY + 0.006, 0.58);
    const hook = new THREE.Mesh(hookPinGeo, ironMat);
    hook.position.set(mx, mantelBottomY - 0.004, 0.58);
    hearthGroup.add(sausage, rope, knot, hook);
  });
  [1.24, 1.5].forEach((hx, i) => {
    const hy = 2.28 - i * 0.05;
    const herb = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.34, 6)), herbMat);
    herb.rotation.x = Math.PI;
    herb.position.set(hx, hy, 0.56);
    // 倒挂圆锥半高 = 0.17，麻绳从捆茎顶端直连梁底 y = 2.57
    const topAttachY = hy + 0.155;
    const ropeEndY = mantelBottomY + 0.015;
    const ropeLen = Math.max(0.04, ropeEndY - topAttachY);
    const rope = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.009, ropeLen, 6)), twineMat);
    rope.position.set(hx, (topAttachY + ropeEndY) * 0.5, 0.56);
    const knot = new THREE.Mesh(twineKnotGeo, twineMat);
    knot.position.set(hx, topAttachY + 0.006, 0.56);
    const hook = new THREE.Mesh(hookPinGeo, ironMat);
    hook.position.set(hx, mantelBottomY - 0.004, 0.56);
    hearthGroup.add(herb, rope, knot, hook);
  });

  // 壁炉右侧精准排布劈柴堆（重型黑铁矩形 U 框柴架 + 10 根严格外切金字塔堆叠原木，粗糙暖深棕裂纹树皮 + 全部 10 根两端暖橙同心年轮，彻底移除无支撑斜立木！）
  function createRoughBarkTex() {
    const w = 256;
    const h = 256;
    const cCol = makeCanvas(w, h);
    const cBump = makeCanvas(w, h);
    if (!cCol || !cBump || typeof cCol.getContext !== 'function') return { map: null, bumpMap: null };
    const gCol = cCol.getContext('2d');
    const gBump = cBump.getContext('2d');
    if (!gCol || !gBump) return { map: null, bumpMap: null };

    // 暖深栗棕哑光粗糙树皮基底（严绝蓝灰冷反光！）
    gCol.fillStyle = '#4e2e1a';
    gCol.fillRect(0, 0, w, h);
    gBump.fillStyle = '#868686';
    gBump.fillRect(0, 0, w, h);

    let seed = 91373;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // 沿圆柱轴向（Y 轴 = 原木长度方向）铺设错落暖深棕/赤褐粗糙树皮棱块
    const ridgeCols = ['#623a21', '#56321c', '#704427', '#422514', '#6b4024', '#3b2112'];
    for (let i = 0; i < 64; i++) {
      const rx = rng() * w;
      const rw = 8 + rng() * 18;
      const ry = rng() * h;
      const rh = 42 + rng() * 110;
      gCol.fillStyle = ridgeCols[i % ridgeCols.length];
      gCol.fillRect(rx, ry, rw, rh);
      if (ry + rh > h) gCol.fillRect(rx, 0, rw, (ry + rh) - h);

      const bv = Math.round(135 + rng() * 95);
      gBump.fillStyle = `rgb(${bv},${bv},${bv})`;
      gBump.fillRect(rx, ry, rw, rh);
      if (ry + rh > h) gBump.fillRect(rx, 0, rw, (ry + rh) - h);
    }

    // 纵向深暗树皮裂纹沟壑 + 亮赤褐棱缘高光
    for (let x = 4; x < w; x += 10) {
      const jitter = (rng() - 0.5) * 4;
      const crackW = 2.0 + rng() * 2.8;
      gCol.strokeStyle = '#231209';
      gCol.lineWidth = crackW;
      gBump.strokeStyle = '#181818';
      gBump.lineWidth = crackW + 1.2;
      gCol.beginPath();
      gBump.beginPath();
      let cx = x + jitter;
      gCol.moveTo(cx, 0);
      gBump.moveTo(cx, 0);
      for (let y = 24; y <= h; y += 24) {
        cx += (rng() - 0.5) * 6.5;
        gCol.lineTo(cx, y);
        gBump.lineTo(cx, y);
      }
      gCol.stroke();
      gBump.stroke();

      // 裂纹旁粗糙浅棕树皮剥落纤维
      gCol.strokeStyle = 'rgba(134, 84, 48, 0.42)';
      gCol.lineWidth = 1.4;
      gCol.beginPath();
      gCol.moveTo(x + jitter + crackW * 0.9, 0);
      gCol.lineTo(x + jitter + crackW * 0.9 + (rng() - 0.5) * 6, h);
      gCol.stroke();
    }

    // 横向微细树皮龟裂与松脂木节纹理
    for (let k = 0; k < 48; k++) {
      const kx = rng() * w;
      const ky = rng() * h;
      const kw = 10 + rng() * 24;
      gCol.strokeStyle = 'rgba(28, 14, 7, 0.58)';
      gCol.lineWidth = 1.3;
      gCol.beginPath();
      gCol.moveTo(kx, ky);
      gCol.lineTo(kx + kw, ky + (rng() - 0.5) * 5);
      gCol.stroke();
      gBump.strokeStyle = '#2a2a2a';
      gBump.lineWidth = 1.6;
      gBump.beginPath();
      gBump.moveTo(kx, ky);
      gBump.lineTo(kx + kw, ky + (rng() - 0.5) * 5);
      gBump.stroke();
    }

    const map = new THREE.CanvasTexture(cCol);
    const bumpMap = new THREE.CanvasTexture(cBump);
    if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 1);
    bumpMap.repeat.set(2, 1);
    map.needsUpdate = true;
    bumpMap.needsUpdate = true;
    return { map: tracker.tex(map), bumpMap: tracker.tex(bumpMap) };
  }
  const roughBarkTex = createRoughBarkTex();
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2dfc8,
    ...(roughBarkTex.map ? { map: roughBarkTex.map } : { color: 0x5c361e }),
    ...(roughBarkTex.bumpMap ? { bumpMap: roughBarkTex.bumpMap, bumpScale: 0.048 } : {}),
    emissive: new THREE.Color(0x261308),
    emissiveIntensity: 0.12,
    roughness: 0.94,
    metalness: 0.0,
  }));

  function createLogEndGrainTex() {
    const size = 256;
    const half = size * 0.5;
    const c = makeCanvas(size, size);
    if (!c || typeof c.getContext !== 'function') return null;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    // 清晰暖橙金褐木芯至浅琥珀边材渐变 + 最外圈粗糙暗棕树皮边缘
    const rg = ctx.createRadialGradient(half, half, 6, half, half, half - 2);
    rg.addColorStop(0.0, '#c27430');
    rg.addColorStop(0.28, '#df984c');
    rg.addColorStop(0.62, '#efc078');
    rg.addColorStop(0.84, '#dca058');
    rg.addColorStop(0.90, '#5a341c');
    rg.addColorStop(1.0, '#361e10');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, size, size);

    // 密集清晰暖橙深棕同心年轮波纹
    for (let r = 10; r < 110; r += 8) {
      const isMajor = (r % 16 === 2);
      ctx.strokeStyle = isMajor ? 'rgba(116, 56, 18, 0.72)' : 'rgba(148, 78, 28, 0.44)';
      ctx.lineWidth = isMajor ? 2.6 : 1.7;
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.18; a += 0.22) {
        const wob = r + Math.sin(a * 3 + r * 0.12) * 2.4 + Math.cos(a * 5 - r * 0.08) * 1.2;
        const px = half + Math.cos(a) * wob;
        const py = half + Math.sin(a) * wob;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // 髓心小暗斑与风干径向细裂纹
    ctx.fillStyle = 'rgba(92, 46, 16, 0.75)';
    ctx.beginPath();
    ctx.arc(half, half, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(66, 32, 12, 0.72)';
    ctx.lineWidth = 2.4;
    [0.35, 2.25, 4.15].forEach((ang) => {
      ctx.beginPath();
      ctx.moveTo(half, half);
      ctx.lineTo(half + Math.cos(ang) * 86, half + Math.sin(ang) * 86);
      ctx.stroke();
    });

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const endGrainTex = createLogEndGrainTex();
  const logCutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6d8a8,
    ...(endGrainTex ? { map: endGrainTex, bumpMap: endGrainTex, bumpScale: 0.014 } : {}),
    emissive: new THREE.Color(0x5e3010),
    emissiveIntensity: 0.15,
    roughness: 0.88,
    metalness: 0.0,
  }));

  // 锻铁厚重方框 U 形柴架（内净空严格 x ∈ [2.30, 3.20], y ∈ [0.09, 0.72], z ∈ [-0.16, +0.48]）
  const firewoodRackGroup = new THREE.Group();
  firewoodRackGroup.name = 'northwind_firewood_rack';
  const rackXMin = 2.27;
  const rackXMax = 3.23;
  const rackZMin = -0.18;
  const rackZMax = 0.50;
  const rackMidX = (rackXMin + rackXMax) * 0.5;
  const rackMidZ = (rackZMin + rackZMax) * 0.5;
  const rackW = rackXMax - rackXMin;
  const rackD = rackZMax - rackZMin;

  [rackZMin, rackZMax].forEach((rz) => {
    // 左右竖立铁框柱 + 底部横托梁 + 双脚垫 + 顶部卷铁柱帽
    [rackXMin, rackXMax].forEach((rx) => {
      const upright = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.70, 0.032)), ironMat);
      upright.position.set(rx, 0.37, rz);
      const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.072, 0.026, 0.072)), ironMat);
      foot.position.set(rx, 0.013, rz);
      const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 8)), goldMat);
      cap.position.set(rx, 0.735, rz);
      firewoodRackGroup.add(upright, foot, cap);
    });
    const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(rackW, 0.024, 0.032)), ironMat);
    botRail.position.set(rackMidX, 0.068, rz);
    firewoodRackGroup.add(botRail);
  });
  // 前后连接纵拉杆（左右侧各 3 道 + 底板双托梁，底托梁顶面精确平齐 y = 0.080）
  [rackXMin, rackXMax].forEach((rx) => {
    [0.068, 0.37, 0.66].forEach((ry) => {
      const tie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.024, rackD)), ironMat);
      tie.position.set(rx, ry, rackMidZ);
      firewoodRackGroup.add(tie);
    });
  });
  [2.52, 2.98].forEach((sx) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.024, rackD)), ironMat);
    slat.position.set(sx, 0.068, rackMidZ);
    firewoodRackGroup.add(slat);
  });
  hearthGroup.add(firewoodRackGroup);

  // 精确物理重力堆叠原木几何（16 段圆柱体 rotateX(+PI/2) 后：侧面=group0 树皮，前端面 +Z=group1、后端面 -Z=group2 均归一化 [0..1] 年轮 UV 且法线严格朝外！）
  const unitLogGeo = tracker.geo(new THREE.CylinderGeometry(0.96, 1.0, 1.0, 16));
  unitLogGeo.rotateX(Math.PI * 0.5);

  // 两圆精确外切求解器：保证每根上层柴火严格落坐于下层两根支撑木的凹槽切点（零悬空、零穿模！）
  const RACK_BED_Y = 0.080;
  function solveTangentLog(a, b, r, gap = 0.0012) {
    const d1 = a.r + r + gap;
    const d2 = b.r + r + gap;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const along = (d1 * d1 - d2 * d2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(1e-5, d1 * d1 - along * along));
    const ux = dx / dist;
    const uy = dy / dist;
    let nx = -uy;
    let ny = ux;
    if (ny < 0) { nx = -nx; ny = -ny; }
    return { x: a.x + along * ux + h * nx, y: a.y + along * uy + h * ny, r };
  }

  // 第 1 层（4 根完整圆木稳坐底托梁顶面 y = 0.080，严格落于铁框内净空 x ∈ [2.286, 3.214]）
  const row1 = [
    { x: 2.400, y: RACK_BED_Y + 0.078, z: 0.160, r: 0.078, len: 0.54, roll: 0.28 },
    { x: 2.632, y: RACK_BED_Y + 0.077, z: 0.168, r: 0.077, len: 0.55, roll: -0.62 },
    { x: 2.866, y: RACK_BED_Y + 0.078, z: 0.152, r: 0.078, len: 0.53, roll: 0.94 },
    { x: 3.098, y: RACK_BED_Y + 0.076, z: 0.164, r: 0.076, len: 0.54, roll: -1.18 },
  ];
  // 第 2 层（3 根精确外切坐落于第 1 层凹槽）
  const row2 = [
    { ...solveTangentLog(row1[0], row1[1], 0.075), z: 0.155, len: 0.54, roll: 0.52 },
    { ...solveTangentLog(row1[1], row1[2], 0.076), z: 0.166, len: 0.52, roll: 1.45 },
    { ...solveTangentLog(row1[2], row1[3], 0.074), z: 0.154, len: 0.55, roll: -0.75 },
  ];
  // 第 3 层（2 根精确外切坐落于第 2 层凹槽）
  const row3 = [
    { ...solveTangentLog(row2[0], row2[1], 0.073), z: 0.164, len: 0.53, roll: -0.40 },
    { ...solveTangentLog(row2[1], row2[2], 0.074), z: 0.156, len: 0.54, roll: 2.05 },
  ];
  // 第 4 层（顶部中央原木：完整圆木双端年轮截面 + 正确朝外法线，彻底消除前端面黑死问题！）
  const row4 = [
    { ...solveTangentLog(row3[0], row3[1], 0.072), z: 0.162, len: 0.53, roll: 0.36 },
  ];

  const logStackSpecs = [...row1, ...row2, ...row3, ...row4];
  logStackSpecs.forEach((ls, li) => {
    const lg = new THREE.Mesh(unitLogGeo, [barkMat, logCutMat, logCutMat]);
    lg.name = `northwind_firewood_log_${li}`;
    lg.position.set(ls.x, ls.y, ls.z);
    lg.scale.set(ls.r, ls.r, ls.len);
    lg.rotation.z = ls.roll;
    lg.castShadow = true;
    lg.receiveShadow = true;
    hearthGroup.add(lg);
  });
  // 壁炉火钳架收回壁炉左石台转角（局部 x=-2.02, z=0.72 -> 世界 x=-2.62, z=-2.50），彻底远离战情桌 mapDesk 与马灯！
  const pokerStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.145, 0.055, 12)), ironMat);
  pokerStand.position.set(-2.02, 0.028, 0.72);
  const pokerStandTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.010, 6, 14)), goldMat);
  pokerStandTrim.rotation.x = Math.PI * 0.5;
  pokerStandTrim.position.set(-2.02, 0.055, 0.72);
  const pokerPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, 0.92, 8)), ironMat);
  pokerPost.position.set(-2.02, 0.48, 0.72);
  const pokerTopRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.010, 6, 12)), goldMat);
  pokerTopRing.position.set(-2.02, 0.97, 0.72);
  const pokerRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.84, 6)), ironMat);
  pokerRod.position.set(-2.07, 0.48, 0.73);
  pokerRod.rotation.z = 0.04;
  const pokerHook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.014, 0.014)), ironMat);
  pokerHook.position.set(-2.05, 0.12, 0.73);
  const tongsRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.82, 6)), ironMat);
  tongsRod.position.set(-1.95, 0.47, 0.74);
  tongsRod.rotation.z = -0.06;
  hearthGroup.add(pokerStand, pokerStandTrim, pokerPost, pokerTopRing, pokerRod, pokerHook, tongsRod);

  const thrownLogs = [];
  for (let i = 0; i < 2; i++) {
    const tLog = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.075, 0.085, 0.76, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x452718,
        emissive: new THREE.Color(0xd94e14),
        emissiveIntensity: 0.42,
        roughness: 0.86,
      }))
    );
    tLog.visible = false;
    hearthGroup.add(tLog);
    thrownLogs.push(tLog);
  }

  const hearthGlowMat = createHearthRadianceMat(THREE, tracker);
  const hearthGlowPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.4, 3.2)), hearthGlowMat);
  hearthGlowPlane.position.set(0, 1.32, 0.62);
  hearthGroup.add(hearthGlowPlane);

  const hearthFloorGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xff842b,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthFloorGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.2, 3.2)), hearthFloorGlowMat);
  hearthFloorGlow.rotation.x = -Math.PI * 0.5;
  hearthFloorGlow.position.set(0, 0.0165, 2.05);
  hearthFloorGlow.renderOrder = 1;
  hearthGroup.add(hearthFloorGlow);

  // 铜水壶口轻盈丝缕状渐隐热气烟雾（双交叉丝带 GLSL Shader，彻底告别硬边白片）
  const kettleSteamMat = createWispySteamShaderMat(THREE, tracker, { seed: 3.4, color: 0xfff3e0, opacity: 0.20 });
  const kettleSteamGrp = new THREE.Group();
  kettleSteamGrp.position.set(1.22, 3.04, 0.26);
  const kettleWispGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.56, 4, 10));
  kettleWispGeo.translate(0, 0.28, 0);
  [0, Math.PI * 0.5].forEach((ry) => {
    const m = new THREE.Mesh(kettleWispGeo, kettleSteamMat);
    m.rotation.y = ry;
    kettleSteamGrp.add(m);
  });
  hearthGroup.add(kettleSteamGrp);

  const hearthWarmFill = new THREE.PointLight(0xff842b, 3.2, 19, 1.55);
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
    color: 0xf4faff,
    roughness: 0.72,
    metalness: 0.02,
  }));

  /** 为任意宽×高矩形玻璃扇铺设精致纤细 3D 菱形交叉铅条格栅（Lead Cames：0.010 细条 + 0.52 疏朗格距，清透见全景） */
  function addLeadedDiamondGrid(parent, cx, cy, w, h, zOff) {
    const cameThick = 0.010;
    const cameDepth = 0.018;
    const pitch = 0.52;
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
    const revTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.18, revealDepth)), dressedStoneMat);
    revTop.position.set(0, 1.59, -0.18);
    // 室内外贯通的厚重深石窗台 + 橡木内窗台板 + 风吹非对称结霜细雪檐（告别对称生硬方条）
    const stoneSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.42, 0.22, 0.94)), dressedStoneMat);
    stoneSill.position.set(0, -1.72, -0.1);
    const oakSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.3, 0.12, 0.52)), warmOakMat);
    oakSill.position.set(0, -1.58, 0.18);
    const sillFrostGeo = tracker.geo(new THREE.BoxGeometry(2.70, 0.048, 0.14, 18, 2, 2));
    const sfPos = sillFrostGeo.attributes.position;
    const windSide = isLeft ? -1 : 1;
    for (let vi = 0; vi < sfPos.count; vi++) {
      const vx = sfPos.getX(vi);
      const vy = sfPos.getY(vi);
      const vz = sfPos.getZ(vi);
      const u = Math.max(0, Math.min(1, (vx + 1.35) / 2.70)); // 严格钳位 [0, 1] 防止 Float32 负尾数导致 Math.pow 返回 NaN！
      const bias = Math.max(0, Math.min(1, windSide < 0 ? (1.0 - u) : u));
      const driftH = 0.22 + 0.95 * Math.pow(bias, 1.45) + 0.25 * Math.sin(u * Math.PI * 3.1 + seed) * Math.sin(u * Math.PI);
      if (vy > 0) {
        sfPos.setY(vi, Math.max(0.004, vy * driftH * 1.45));
      }
      sfPos.setZ(vi, vz + 0.025 * Math.sin(u * Math.PI * 2.4 + seed) * (vz > 0 ? 1 : 0.3));
    }
    sillFrostGeo.computeVertexNormals();
    const sillFrost = new THREE.Mesh(sillFrostGeo, frostLedgeMat);
    // 严格置于黑色菱格窗框玻璃外侧（glassZ=-0.34 => world z=-4.03；此雪条置于 local z=-0.52 => world z=-4.21，绝不向前穿入室内窗框！）
    sillFrost.name = isLeft ? 'northwind_left_win_outer_snow_strip' : 'northwind_right_win_outer_snow_strip';
    sillFrost.position.set(0, -1.522, -0.52);
    wg.add(revL, revR, revTop, stoneSill, oakSill, sillFrost);

    // 窗顶 9 块严密咬合的缓弧平拱石过梁（严格低于二层楼板底面 loftY=4.95 -> 顶缘 y<=4.81，零悬浮碎块！）
    const wVous = 9;
    const lintelSpan = 3.16;
    const blockW = lintelSpan / wVous;
    for (let i = 0; i < wVous; i++) {
      const u = ((i + 0.5) / wVous) * 2 - 1; // -1..+1
      const isKey = i === Math.floor(wVous / 2);
      const bx = u * (lintelSpan * 0.5);
      const archRise = Math.cos(u * Math.PI * 0.5) * 0.075;
      const by = 1.53 + archRise + (isKey ? 0.015 : 0);
      const bh = isKey ? 0.23 : 0.19;
      const bd = isKey ? 0.28 : 0.22;
      const vStone = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(blockW * (isKey ? 1.06 : 0.99), bh, bd)),
        isKey || i % 2 === 0 ? dressedStoneMat : chimneyStoneMat
      );
      vStone.position.set(bx, by, 0.21);
      vStone.rotation.z = -Math.sin(u * Math.PI * 0.5) * 0.08;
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

    // 每扇真实窗洞玻璃内侧精确锚定 2 束柔化丁达尔细光束（双窗共 4 束且全部标记 userData.isVolumetricShaft = true，
    // 确保 world-engine.js 检测到 existingShaftCount === 4 >= 3，彻底禁止引擎向中央实心石烟囱与鹿角盾牌自动注入穿墙光束！）
    const winShaftDefs = isLeft
      ? [
          { tag: 'left_pane_a', x: -0.64, y: 0.80, z: -0.18, topR: 0.28, botR: 0.78, height: 3.60, rx: -0.58, rz: 0.14, opacity: 0.072, phase: 0.2 },
          { tag: 'left_pane_b', x: 0.62, y: 0.68, z: -0.18, topR: 0.26, botR: 0.74, height: 3.40, rx: -0.56, rz: 0.16, opacity: 0.066, phase: 1.7 },
        ]
      : [
          { tag: 'right_pane_a', x: -0.58, y: 0.74, z: -0.18, topR: 0.25, botR: 0.68, height: 3.20, rx: -0.52, rz: 0.16, opacity: 0.060, phase: 3.1 },
          { tag: 'right_pane_b', x: 0.62, y: 0.82, z: -0.18, topR: 0.26, botR: 0.72, height: 3.35, rx: -0.54, rz: 0.14, opacity: 0.064, phase: 4.5 },
        ];
    const shafts = winShaftDefs.map((sd) => {
      const sh = createSoftTyndallShaft(THREE, tracker, {
        topR: sd.topR,
        botR: sd.botR,
        height: sd.height,
        color: 0x7dd3fc,
        opacity: sd.opacity,
        windowId: isLeft ? 'left' : 'right',
        phase: sd.phase,
      });
      sh.mesh.name = `northwind_window_shaft_${sd.tag}`;
      sh.mesh.position.set(sd.x, sd.y, sd.z);
      sh.mesh.rotation.set(sd.rx, 0, sd.rz);
      wg.add(sh.mesh);
      return sh;
    });

    let winLight = null;
    if (isLeft) {
      winLight = new THREE.PointLight(0x7cc8ff, 1.25, 8.5, 1.8);
      winLight.position.set(0, 0.1, 0.8);
      wg.add(winLight);
    }

    group.add(wg);
    return { shafts, light: winLight };
  };

  const leftWinRig = buildBlizzardWindow(-6.8, 0.0, true);
  const rightWinRig = buildBlizzardWindow(9.8, 3.7, false);

  // 2.3 赫兰北境布防作战图（1024x1024 古典卷轴羊皮纸 + 雕木上下卷轴挂杆）+ 纤细黄铜大头针布旗 + 桌面摊开卷轴战图 + 3D 全息推演装置
  //     精准定位于 x = -3.85（总框宽 2.12 <= 2.22，完美居中于柱 -5.25 与壁炉/柱 -2.55 之间，「赫」字 100% 完整可读！）
  const mapGroup = new THREE.Group();
  mapGroup.name = 'northwind_wall_tactical_map';
  mapGroup.position.set(-3.85, 2.78, backZ + 0.35);

  const mapTex = createHulanTacticalMapTex(THREE, tracker, H);
  const mapMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(mapTex ? { map: mapTex } : { color: 0xddc496 }),
    emissive: new THREE.Color(0x1f3554),
    emissiveIntensity: 0.12,
    roughness: 0.74,
  }));
  const mapFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 1.72, 0.10)), timberMat);
  // 微带卷轴羊皮纸起伏质感的挂图画幅（1.88 x 1.56 贴合 1024x1024 高清构图，清晰零拉伸！）
  const wallMapW = 1.88;
  const wallMapH = 1.56;
  const wallMapGeo = tracker.geo(new THREE.PlaneGeometry(wallMapW, wallMapH, 16, 12));
  const wmPos = wallMapGeo.attributes.position;
  for (let vi = 0; vi < wmPos.count; vi++) {
    const ux = wmPos.getX(vi) / (wallMapW * 0.5);
    const uy = wmPos.getY(vi) / (wallMapH * 0.5);
    const curl = Math.pow(Math.abs(uy), 3.0) * 0.014 + Math.sin(ux * Math.PI * 1.5) * 0.004;
    wmPos.setZ(vi, curl);
  }
  wallMapGeo.computeVertexNormals();
  const mapBoard = new THREE.Mesh(wallMapGeo, mapMat);
  mapBoard.position.z = 0.060;
  mapGroup.add(mapFrame, mapBoard);

  // 上下车旋雕木卷轴挂杆与黄铜轴帽（强化古典手绘卷轴羊皮纸质感）
  const wallScrollRodGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.12, 12));
  wallScrollRodGeo.rotateZ(Math.PI * 0.5);
  const wallScrollCapGeo = tracker.geo(new THREE.SphereGeometry(0.044, 10, 8));
  [-0.81, 0.81].forEach((ry) => {
    const rod = new THREE.Mesh(wallScrollRodGeo, warmOakMat);
    rod.position.set(0, ry, 0.072);
    mapGroup.add(rod);
    [-1.08, 1.08].forEach((cx) => {
      const cap = new THREE.Mesh(wallScrollCapGeo, goldMat);
      cap.position.set(cx, ry, 0.072);
      mapGroup.add(cap);
    });
  });

  const pinGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 8));
  [
    [-0.90, 0.72], [0.90, 0.72], [-0.90, -0.72], [0.90, -0.72],
    [0, 0.72], [0, -0.72], [-0.90, 0], [0.90, 0],
  ].forEach(([px, py]) => {
    const pin = new THREE.Mesh(pinGeo, goldMat);
    pin.position.set(px, py, 0.076);
    mapGroup.add(pin);
  });

  // 精致车旋黄铜图钉 + 微垂燕尾布质战术小旗（彻底告别荧光三棱锥派对帽！）
  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(0, 0.036);
  pennantShape.quadraticCurveTo(0.055, 0.042, 0.115, 0.022);
  pennantShape.lineTo(0.092, 0.0);
  pennantShape.lineTo(0.115, -0.024);
  pennantShape.quadraticCurveTo(0.055, -0.020, 0, -0.032);
  pennantShape.closePath();
  const pennantGeo = tracker.geo(new THREE.ShapeGeometry(pennantShape, 8));
  const pinNeedleGeo = tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.15, 6));
  pinNeedleGeo.rotateX(Math.PI * 0.5);
  const pinHeadGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 8));
  const pinCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.014, 0.018, 8));
  pinCollarGeo.rotateX(Math.PI * 0.5);

  // 精确对齐重绘 1024x1024 羊皮纸作战图四大据点（不遮挡加粗中文地标）
  // 坐标映射：x = (px/1024 - 0.5) * wallMapW, y = (0.5 - py/1024) * wallMapH
  const flagSpecs = [
    { x: -0.51, y: -0.19, col: 0xb45309 }, // 北风堡 (234, 638)
    { x: -0.06, y: 0.11, col: 0x1d4ed8 },  // 冰封峡谷 (482, 438)
    { x: 0.26, y: 0.33, col: 0x4338ca },   // 风暴眼 (652, 294)
    { x: 0.55, y: 0.02, col: 0x991b1b },   // 安魂之地 (814, 502)
  ];
  flagSpecs.forEach((fs) => {
    const pinGrp = new THREE.Group();
    pinGrp.position.set(fs.x, fs.y, 0.068);
    const needle = new THREE.Mesh(pinNeedleGeo, ironMat);
    needle.position.z = 0.075;
    const collar = new THREE.Mesh(pinCollarGeo, goldMat);
    collar.position.z = 0.016;
    const head = new THREE.Mesh(pinHeadGeo, goldMat);
    head.position.z = 0.152;
    const cloth = new THREE.Mesh(
      pennantGeo,
      tracker.mat(new THREE.MeshStandardMaterial({
        color: fs.col,
        emissive: new THREE.Color(fs.col),
        emissiveIntensity: 0.08,
        roughness: 0.78,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }))
    );
    cloth.position.set(0.004, 0.004, 0.125);
    cloth.rotation.y = -0.28;
    pinGrp.add(needle, collar, head, cloth);
    mapGroup.add(pinGrp);
  });

  const holoGroup = new THREE.Group();
  holoGroup.position.z = 0.20;
  const holoNodes = [
    { name: '冰封峡谷', x: -0.06, y: 0.11, color: 0x38bdf8 },
    { name: '云巅风暴眼', x: 0.26, y: 0.33, color: 0x818cf8 },
    { name: '安魂之地', x: 0.55, y: 0.02, color: 0xf59e0b },
  ].map((n) => {
    const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: n.color,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const outerRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.11, 0.15, 24)), ringMat);
    outerRing.position.set(n.x, n.y, 0.07);
    const innerRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.048, 0.072, 18)), ringMat);
    innerRing.position.set(n.x, n.y, 0.13);
    const gem = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.044, 0)),
      tracker.mat(new THREE.MeshBasicMaterial({
        color: n.color,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
      }))
    );
    gem.position.set(n.x, n.y, 0.20);
    holoGroup.add(outerRing, innerRing, gem);
    return { ...n, outerRing, innerRing, gem, ringMat, gemMat: gem.material };
  });

  const linePts = [
    new THREE.Vector3(-0.51, -0.19, 0.10),
    new THREE.Vector3(-0.06, 0.11, 0.13),
    new THREE.Vector3(0.26, 0.33, 0.15),
    new THREE.Vector3(-0.06, 0.11, 0.13),
    new THREE.Vector3(0.55, 0.02, 0.15),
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
  mapGroup.add(holoGroup);
  group.add(mapGroup);

  // 下方 3A 精雕战情木案几（左移至 (-4.20, 0, -2.95) 彻底脱离壁炉火钳架与西柱 -5.25！倒角厚橡木板 + 铣槽裙板 + H型横撑 + 锻铁角件 + 车旋腿）
  const mapDesk = new THREE.Group();
  mapDesk.name = 'northwind_tactical_map_desk';
  mapDesk.position.set(-4.20, 0, -2.95);
  const deskCx = 0.09; // 桌面覆盖 local [-0.834..+1.014] -> world [-5.034..-3.186]，既严避西柱(-5.05)又稳托马灯(world -3.40 -> local +0.80)！
  const deskTopShape = new THREE.Shape();
  deskTopShape.moveTo(-0.91, -0.41);
  deskTopShape.lineTo(0.91, -0.41);
  deskTopShape.lineTo(0.91, 0.41);
  deskTopShape.lineTo(-0.91, 0.41);
  deskTopShape.closePath();
  const deskTopGeo = tracker.geo(new THREE.ExtrudeGeometry(deskTopShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  deskTopGeo.rotateX(-Math.PI * 0.5);
  const deskTop = new THREE.Mesh(deskTopGeo, warmOakMat);
  deskTop.position.set(deskCx, 0.788, 0); // 顶面精确 = 0.788 + 0.068 + 0.014 = 0.870m
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  // 铣槽厚橡木裙板与前端双抽屉拉环装饰
  const deskApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.125, 0.70)), timberMat);
  deskApron.position.set(deskCx, 0.71, 0);
  const deskApronTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.70, 0.024, 0.74)), warmOakMat);
  deskApronTrim.position.set(deskCx, 0.645, 0);
  [-0.36, 0.36].forEach((rx) => {
    const drawerFace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.088, 0.022)), warmOakMat);
    drawerFace.position.set(deskCx + rx, 0.71, 0.355);
    const pullRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.0055, 6, 12)), goldMat);
    pullRing.position.set(deskCx + rx, 0.70, 0.376);
    mapDesk.add(drawerFace, pullRing);
  });
  // 桌面四角锻铁包角铁件 + 黄铜铆钉
  [[-0.81, -0.39], [0.99, -0.39], [-0.81, 0.39], [0.99, 0.39]].forEach(([cx, cz]) => {
    const cornerBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.098, 0.11)), ironMat);
    cornerBracket.position.set(cx, 0.822, cz);
    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 6, 6)), goldMat);
    rivet.position.set(cx, 0.874, cz);
    mapDesk.add(cornerBracket, rivet);
  });
  // LatheGeometry 车旋橡木桌腿 + 锻铁脚套 + H 型底横撑
  const turnedDeskLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.044, 0.06),
    new THREE.Vector2(0.032, 0.12),
    new THREE.Vector2(0.050, 0.22),
    new THREE.Vector2(0.046, 0.38),
    new THREE.Vector2(0.030, 0.52),
    new THREE.Vector2(0.048, 0.60),
    new THREE.Vector2(0.052, 0.775),
  ], 12));
  [[-0.68, -0.31], [0.86, -0.31], [-0.68, 0.31], [0.86, 0.31]].forEach(([dx, dz]) => {
    const dl = new THREE.Mesh(turnedDeskLegGeo, timberMat);
    dl.position.set(dx, 0, dz);
    dl.castShadow = true;
    const ironCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.039, 0.05, 10)), ironMat);
    ironCollar.position.set(dx, 0.025, dz);
    mapDesk.add(dl, ironCollar);
  });
  // H 型厚实横撑（左右侧撑 + 中央贯通长撑）
  [-0.68, 0.86].forEach((sx) => {
    const sideStr = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.065, 0.62)), timberMat);
    sideStr.position.set(sx, 0.18, 0);
    mapDesk.add(sideStr);
  });
  const centerStr = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.54, 0.065, 0.072)), timberMat);
  centerStr.position.set(deskCx, 0.18, 0);
  mapDesk.add(deskTop, deskApron, deskApronTrim, centerStr);

  // 摊开于桌面的微卷边羊皮纸战局卷轴（y = 0.870 严密贴合桌面，中心 x = -0.10, z = 0.02 留空右侧马灯位 local x=+0.80）
  const deskScrollGrp = new THREE.Group();
  deskScrollGrp.name = 'northwind_desk_tactical_scroll';
  deskScrollGrp.position.set(-0.10, 0.872, 0.02);
  deskScrollGrp.rotation.y = 0.04;
  const dScrollW = 0.96;
  const dScrollD = 0.68;
  const dScrollGeo = tracker.geo(new THREE.PlaneGeometry(dScrollW, dScrollD, 20, 12));
  dScrollGeo.rotateX(-Math.PI * 0.5);
  const dsPos = dScrollGeo.attributes.position;
  for (let vi = 0; vi < dsPos.count; vi++) {
    const lx = dsPos.getX(vi);
    const lz = dsPos.getZ(vi);
    const nx = lx / (dScrollW * 0.5); // -1..+1
    const edgeCurl = Math.pow(Math.max(0, Math.abs(nx) - 0.72) / 0.28, 2.0) * 0.024;
    const ripple = Math.sin(nx * Math.PI * 2.0 + lz * 4.5) * 0.0028 * (1.0 - Math.abs(nx) * 0.5);
    dsPos.setY(vi, 0.003 + edgeCurl + Math.max(0, ripple));
  }
  dScrollGeo.computeVertexNormals();
  const deskScrollMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(mapTex ? { map: mapTex } : { color: 0xe6d2a4 }),
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const deskScrollSheet = new THREE.Mesh(dScrollGeo, deskScrollMat);
  deskScrollGrp.add(deskScrollSheet);

  // 卷轴左右两端半卷羊皮纸筒 + 车旋橡木轴心与黄铜轴端
  const scrollMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe9d8b0, roughness: 0.82 }));
  [-1, 1].forEach((side) => {
    const rollWrap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, dScrollD + 0.02, 12)), scrollMat);
    rollWrap.rotation.x = Math.PI * 0.5;
    rollWrap.position.set(side * (dScrollW * 0.5 + 0.01), 0.028, 0);
    const rollCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, dScrollD + 0.10, 10)), timberMat);
    rollCore.rotation.x = Math.PI * 0.5;
    rollCore.position.set(side * (dScrollW * 0.5 + 0.01), 0.028, 0);
    deskScrollGrp.add(rollWrap, rollCore);
    [-1, 1].forEach((ez) => {
      const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), goldMat);
      finial.position.set(side * (dScrollW * 0.5 + 0.01), 0.028, ez * (dScrollD * 0.5 + 0.05));
      deskScrollGrp.add(finial);
    });
  });

  // 压住卷轴边角的 2 枚黄铜八角镇纸 + 3 枚战术木兵棋（红蓝守军标旗）
  const weightGeo = tracker.geo(new THREE.CylinderGeometry(0.030, 0.036, 0.026, 8));
  [[-0.36, -0.24], [0.36, 0.24]].forEach(([wx, wz]) => {
    const wt = new THREE.Mesh(weightGeo, goldMat);
    wt.position.set(wx, 0.016, wz);
    const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 8, 6)), goldMat);
    knob.position.set(wx, 0.035, wz);
    deskScrollGrp.add(wt, knob);
  });
  const pawnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.020, 0.0),
    new THREE.Vector2(0.016, 0.012),
    new THREE.Vector2(0.009, 0.044),
    new THREE.Vector2(0.015, 0.056),
    new THREE.Vector2(0.002, 0.066),
  ], 10));
  [
    { x: -0.22, z: 0.08, col: 0x1d4ed8 },
    { x: 0.04, z: -0.05, col: 0x1d4ed8 },
    { x: 0.24, z: 0.04, col: 0x991b1b },
  ].forEach((pw) => {
    const pawn = new THREE.Mesh(
      pawnGeo,
      tracker.mat(new THREE.MeshStandardMaterial({ color: pw.col, roughness: 0.52, metalness: 0.14 }))
    );
    pawn.position.set(pw.x, 0.004, pw.z);
    deskScrollGrp.add(pawn);
  });
  mapDesk.add(deskScrollGrp);

  // 案几左翼备用卷起地图卷轴 + 右中黄铜航海罗盘
  const scrollRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.48, 12)), scrollMat);
  scrollRoll.rotation.z = Math.PI * 0.5;
  scrollRoll.rotation.y = 0.26;
  scrollRoll.position.set(-0.62, 0.912, -0.22);
  const scrollTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.006, 6, 12)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8b1e24, roughness: 0.72 })));
  scrollTie.rotation.y = Math.PI * 0.5 + 0.26;
  scrollTie.position.copy(scrollRoll.position);
  const compass = new THREE.Group();
  compass.position.set(0.46, 0.87, 0.18);
  const compassCase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.090, 0.032, 16)), goldMat);
  compassCase.position.y = 0.016;
  const compassDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.072, 16)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7edd4, roughness: 0.48 })));
  compassDial.rotation.x = -Math.PI * 0.5;
  compassDial.position.y = 0.033;
  const compassNeedle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.010, 0.004, 0.105)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.36, metalness: 0.65 })));
  compassNeedle.position.y = 0.036;
  compassNeedle.rotation.y = 0.55;
  compass.add(compassCase, compassDial, compassNeedle);
  mapDesk.add(scrollRoll, scrollTie, compass);
  group.add(mapDesk);

  // 专用橡木桶板分缝程序化纹理（供吧台卧桶与角落大橡木桶共用，彻底告别光面圆柱酒桶！）
  const oakStaveTex = (() => {
    const cv = makeCanvas(256, 256);
    if (!cv || typeof cv.getContext !== 'function') return null;
    const g = cv.getContext('2d');
    if (!g) return null;
    const staves = 16;
    const sw = 256 / staves;
    for (let s = 0; s < staves; s++) {
      const shade = ((s * 37) % 19) - 9;
      g.fillStyle = `rgb(${124 + shade}, ${82 + Math.round(shade * 0.7)}, ${48 + Math.round(shade * 0.5)})`;
      g.fillRect(s * sw, 0, sw, 256);
      g.fillStyle = 'rgba(26, 14, 7, 0.72)';
      g.fillRect(s * sw, 0, 2.2, 256);
      g.fillStyle = 'rgba(205, 158, 102, 0.14)';
      g.fillRect(s * sw + 2.4, 0, 1.5, 256);
    }
    const tex = new THREE.CanvasTexture(cv);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();
  const oakBarrelMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    ...(oakStaveTex ? { map: oakStaveTex } : {}),
    color: 0xd9b38a,
    roughness: 0.72,
    metalness: 0.05,
  }, 'walnut', { rx: 2, ry: 1, normalScale: 0.9 })));
  const barrelRivetGeo = tracker.geo(new THREE.SphereGeometry(0.0095, 6, 5));

  // 2.4 多层线脚雕花实木长吧台（严格校准 1.65m 角色比例：台面顶高 = 1.050m！）+ 三管黄铜啤酒龙头塔 + 三层酒架 + 铆钉橡木桶 + 车旋高脚凳
  const barGroup = new THREE.Group();
  barGroup.position.set(6.4, 0, -2.1);

  if (typeof H.createContactShadowDecal === 'function') {
    const barShadow = H.createContactShadowDecal(tracker, { w: 6.0, d: 1.85, opacity: 0.4, y: 0.01 });
    barShadow.position.set(6.4, 0.01, -1.55);
    group.add(barShadow);
  }

  // 多层线脚雕花橡木主柜体 + 踢脚线 + 倒角圆润外挑实木台面（顶面精确 = 1.050m）
  const barTopY = 1.050;
  const barCounter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.22, 0.94, 0.86)), timberMat);
  barCounter.position.set(0, 0.47, 0.52);
  barCounter.castShadow = true;
  barCounter.receiveShadow = true;
  const barPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.38, 0.13, 0.98)), timberMat);
  barPlinth.position.set(0, 0.065, 0.52);
  const barTopShape = new THREE.Shape();
  barTopShape.moveTo(-2.76, -0.55);
  barTopShape.lineTo(2.76, -0.55);
  barTopShape.lineTo(2.76, 0.55);
  barTopShape.lineTo(-2.76, 0.55);
  barTopShape.closePath();
  const barTopGeo = tracker.geo(new THREE.ExtrudeGeometry(barTopShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.018,
    bevelSegments: 3,
  }));
  barTopGeo.rotateX(-Math.PI * 0.5);
  const barTop = new THREE.Mesh(barTopGeo, warmOakMat);
  barTop.position.set(0, 0.966, 0.54); // 顶面 = 0.966 + 0.068 + 0.016 = 1.050m
  barTop.castShadow = true;
  barTop.receiveShadow = true;
  const barTopRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.58, 0.048, 1.14)), timberMat);
  barTopRim.position.set(0, 0.935, 0.54);
  const barSubMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.38, 0.036, 1.00)), warmOakMat);
  barSubMolding.position.set(0, 0.895, 0.54);
  barGroup.add(barCounter, barPlinth, barTop, barTopRim, barSubMolding);

  // 吧台正面 5 根雕花竖壁柱、S 形雕花牛腿托座（Carved Corbels）与 4 块凹嵌雕花拱框护板
  const barCorbelShape = new THREE.Shape();
  barCorbelShape.moveTo(0, 0);
  barCorbelShape.lineTo(0.18, 0);
  barCorbelShape.lineTo(0.18, -0.05);
  barCorbelShape.quadraticCurveTo(0.14, -0.13, 0.07, -0.19);
  barCorbelShape.quadraticCurveTo(0.03, -0.25, 0.0, -0.28);
  barCorbelShape.closePath();
  const barCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(barCorbelShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  }));
  barCorbelGeo.translate(0, 0, -0.065);
  for (let p = 0; p < 5; p++) {
    const px = -2.42 + p * 1.21;
    const pilaster = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.80, 0.095)), warmOakMat);
    pilaster.position.set(px, 0.50, 0.96);
    const corbel = new THREE.Mesh(barCorbelGeo, warmOakMat);
    corbel.rotation.y = -Math.PI * 0.5;
    corbel.position.set(px, 0.91, 0.95);
    const ironTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.17, 0.07, 0.115)), ironMat);
    ironTrim.position.set(px, 0.18, 0.97);
    barGroup.add(pilaster, corbel, ironTrim);

    if (p < 4) {
      const panelCx = px + 0.605;
      const recessed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.60, 0.048)), warmOakMat);
      recessed.position.set(panelCx, 0.50, 0.96);
      const innerBevel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.46, 0.025)), timberMat);
      innerBevel.position.set(panelCx, 0.50, 0.98);
      const archMolding = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.28, 0.024, 6, 16, Math.PI)),
        warmOakMat
      );
      archMolding.position.set(panelCx, 0.48, 0.992);
      const rosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.082, 0.032, 8)), goldMat);
      rosette.rotation.x = Math.PI * 0.5;
      rosette.position.set(panelCx, 0.46, 0.996);
      barGroup.add(recessed, innerBevel, archMolding, rosette);
    }
  }

  // 黄铜脚踏横杆 + 4 个曲臂托架
  const footRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 5.26, 10)), goldMat);
  footRail.rotation.z = Math.PI * 0.5;
  footRail.position.set(0, 0.20, 1.12);
  barGroup.add(footRail);
  [-2.2, -0.75, 0.75, 2.2].forEach((fx) => {
    const brk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.048, 0.22)), goldMat);
    brk.position.set(fx, 0.20, 1.02);
    const flg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.048, 0.20, 8)), goldMat);
    flg.position.set(fx, 0.10, 1.12);
    barGroup.add(brk, flg);
  });

  // 精致三管黄铜啤酒龙头塔（Brass Draft Ale Tap Tower，严密坐落于校准后吧台台面 y = 1.050！）
  const tapTower = new THREE.Group();
  tapTower.name = 'northwind_bar_brass_tap_tower';
  tapTower.position.set(0.24, barTopY, 0.14);
  const dripTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.024, 0.22)), copperMat);
  dripTray.position.set(0, 0.012, 0.11);
  const dripGrate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.008, 0.18)), ironMat);
  dripGrate.position.set(0, 0.026, 0.11);
  const towerColGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.068, 0.03),
    new THREE.Vector2(0.044, 0.07),
    new THREE.Vector2(0.038, 0.30),
    new THREE.Vector2(0.052, 0.34),
    new THREE.Vector2(0.044, 0.38),
  ], 16));
  const towerCol = new THREE.Mesh(towerColGeo, goldMat);
  const towerBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.38, 14)), goldMat);
  towerBar.rotation.z = Math.PI * 0.5;
  towerBar.position.set(0, 0.36, 0);
  [-0.19, 0.19].forEach((ex) => {
    const endCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038, 10, 8)), goldMat);
    endCap.position.set(ex, 0.36, 0);
    tapTower.add(endCap);
  });
  const tapHandleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.007, 0.0),
    new THREE.Vector2(0.010, 0.04),
    new THREE.Vector2(0.017, 0.12),
    new THREE.Vector2(0.014, 0.155),
    new THREE.Vector2(0.004, 0.165),
  ], 10));
  [-0.13, 0.0, 0.13].forEach((tx, ti) => {
    const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.055, 10)), goldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(tx, 0.36, 0.055);
    const spout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.014, 0.062, 8)), goldMat);
    spout.position.set(tx, 0.33, 0.088);
    spout.rotation.x = 0.24;
    const handle = new THREE.Mesh(tapHandleGeo, ti === 1 ? copperMat : timberMat);
    handle.position.set(tx, 0.375, 0.068);
    handle.rotation.x = -0.18;
    tapTower.add(collar, spout, handle);
  });
  tapTower.add(dripTray, dripGrate, towerCol, towerBar);
  barGroup.add(tapTower);

  // 背后雕花三层酒架墙（收束至 local x = -0.26, w = 3.96 -> world x ∈ [4.16, 8.12]，完美避开左柱 3.78(maxX=4.06) 与右窗 8.35！）
  const rackBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.96, 3.32, 0.42)), timberMat);
  rackBack.position.set(-0.26, 1.66, -1.28);
  const rackCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.08, 0.18, 0.54)), warmOakMat);
  rackCrown.position.set(-0.26, 3.36, -1.24);
  barGroup.add(rackBack, rackCrown);

  // 4 种写实 LatheGeometry 欧式酒瓶轮廓（细颈波尔多红酒瓶 / 矮腹琥珀麦酒瓶 / 晶莹烈酒醒酒瓶 / 冰酒高颈瓶，零荧光锥筒！）
  const bottleGeos = [
    // 0: 经典波尔多细颈酒瓶
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.042, 0.0),
      new THREE.Vector2(0.044, 0.175),
      new THREE.Vector2(0.036, 0.215),
      new THREE.Vector2(0.017, 0.242),
      new THREE.Vector2(0.016, 0.315),
      new THREE.Vector2(0.020, 0.326),
      new THREE.Vector2(0.014, 0.330),
    ], 14)),
    // 1: 矮胖圆腹琥珀烈酒扁瓶（Flagon）
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.048, 0.0),
      new THREE.Vector2(0.064, 0.068),
      new THREE.Vector2(0.062, 0.135),
      new THREE.Vector2(0.036, 0.180),
      new THREE.Vector2(0.018, 0.215),
      new THREE.Vector2(0.024, 0.242),
      new THREE.Vector2(0.016, 0.248),
    ], 14)),
    // 2: 水晶醒酒壶（Crystal Decanter）
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.056, 0.0),
      new THREE.Vector2(0.058, 0.035),
      new THREE.Vector2(0.044, 0.092),
      new THREE.Vector2(0.054, 0.155),
      new THREE.Vector2(0.022, 0.205),
      new THREE.Vector2(0.026, 0.245),
      new THREE.Vector2(0.015, 0.252),
    ], 14)),
    // 3: 优雅北境冰酒修长瓶（Rhine Bottle）
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.036, 0.0),
      new THREE.Vector2(0.038, 0.140),
      new THREE.Vector2(0.032, 0.220),
      new THREE.Vector2(0.016, 0.310),
      new THREE.Vector2(0.018, 0.362),
      new THREE.Vector2(0.012, 0.368),
    ], 14)),
  ];
  const bottleMats = [
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1b3b24, roughness: 0.14, metalness: 0.12 })), // 深橄榄绿玻璃
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4c141c, roughness: 0.15, metalness: 0.10 })), // 醇厚深红宝石玻璃
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b3a12, roughness: 0.14, metalness: 0.10 })), // 暖棕琥珀玻璃
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.16, metalness: 0.10 })), // 陈酿烟熏白兰地玻璃
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc8ddf0, roughness: 0.08, metalness: 0.14, transparent: true, opacity: 0.78 })), // 晶莹冰晶醒酒瓶
  ];
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb68b58, roughness: 0.88 }));
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7c1d22, roughness: 0.42 }));
  const labelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xede0c2, roughness: 0.84 }));
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.012, 0.032, 8));
  const crystalStopperGeo = tracker.geo(new THREE.OctahedronGeometry(0.024, 1));
  const labelBandGeo = tracker.geo(new THREE.CylinderGeometry(0.0448, 0.0448, 0.082, 14, 1, true, -0.9, 1.8));
  const flagonLabelGeo = tracker.geo(new THREE.CylinderGeometry(0.0645, 0.0645, 0.062, 14, 1, true, -0.8, 1.6));

  // 三层酒架 + 有机分组陈列酒瓶（收束于 [-2.18, +1.50] 内，避让底层左右双酒桶 [-1.92] 与 [+1.22]）
  const shelfClusters = [
    // Shelf 0 (y = 1.18, 左桶 -1.92, 右桶 +1.22, 酒瓶聚落于中段)
    [
      { x: -1.32, z: -1.04, t: 0, m: 0, sc: 1.02 },
      { x: -1.14, z: -0.96, t: 1, m: 2, sc: 0.98 },
      { x: -0.94, z: -1.06, t: 3, m: 1, sc: 1.00 },
      { x: -0.36, z: -1.00, t: 2, m: 4, sc: 1.05 },
      { x: -0.16, z: -1.06, t: 0, m: 3, sc: 0.96 },
      { x: 0.02, z: -0.97, t: 1, m: 2, sc: 0.94 },
      { x: 0.50, z: -1.02, t: 3, m: 0, sc: 1.04 },
      { x: 0.68, z: -0.96, t: 0, m: 1, sc: 0.98 },
    ],
    // Shelf 1 (y = 1.86)
    [
      { x: -1.94, z: -1.02, t: 0, m: 1, sc: 1.02 },
      { x: -1.76, z: -0.96, t: 3, m: 0, sc: 1.00 },
      { x: -1.58, z: -1.05, t: 1, m: 2, sc: 0.96 },
      { x: -1.00, z: -1.00, t: 2, m: 4, sc: 1.06 },
      { x: -0.80, z: -1.06, t: 0, m: 3, sc: 0.98 },
      { x: -0.62, z: -0.97, t: 0, m: 0, sc: 1.02 },
      { x: 0.08, z: -1.03, t: 1, m: 2, sc: 1.00 },
      { x: 0.28, z: -0.96, t: 3, m: 1, sc: 1.04 },
      { x: 0.46, z: -1.05, t: 0, m: 3, sc: 0.96 },
      { x: 1.04, z: -1.02, t: 2, m: 4, sc: 1.02 },
      { x: 1.24, z: -0.97, t: 0, m: 0, sc: 1.00 },
      { x: 1.42, z: -1.04, t: 1, m: 1, sc: 0.95 },
    ],
    // Shelf 2 (y = 2.54)
    [
      { x: -1.92, z: -1.02, t: 3, m: 0, sc: 1.04 },
      { x: -1.72, z: -0.98, t: 0, m: 1, sc: 1.00 },
      { x: -1.24, z: -1.04, t: 1, m: 2, sc: 0.98 },
      { x: -1.04, z: -0.97, t: 2, m: 4, sc: 1.04 },
      { x: -0.84, z: -1.03, t: 0, m: 3, sc: 0.98 },
      { x: -0.08, z: -1.00, t: 3, m: 1, sc: 1.02 },
      { x: 0.12, z: -1.05, t: 0, m: 0, sc: 0.96 },
      { x: 0.30, z: -0.97, t: 1, m: 2, sc: 1.00 },
      { x: 0.98, z: -1.03, t: 0, m: 3, sc: 1.02 },
      { x: 1.18, z: -0.97, t: 2, m: 4, sc: 1.04 },
      { x: 1.38, z: -1.02, t: 3, m: 0, sc: 0.98 },
    ],
  ];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = 1.18 + shelf * 0.68;
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.84, 0.07, shelf === 0 ? 0.50 : 0.38)), warmOakMat);
    plank.position.set(-0.26, sy, shelf === 0 ? -0.96 : -1.04);
    barGroup.add(plank);
    const items = shelfClusters[shelf];
    for (let i = 0; i < items.length; i++) {
      const bi = items[i];
      const bg = new THREE.Group();
      bg.position.set(bi.x, sy + 0.036, bi.z);
      bg.scale.setScalar(bi.sc);
      bg.rotation.y = (i * 0.7 - 0.5) * 0.35;
      const body = new THREE.Mesh(bottleGeos[bi.t], bottleMats[bi.m]);
      bg.add(body);
      if (bi.t === 2) {
        const stopper = new THREE.Mesh(crystalStopperGeo, bottleMats[4]);
        stopper.position.y = 0.27;
        bg.add(stopper);
      } else {
        const cork = new THREE.Mesh(corkGeo, bi.t === 1 ? waxSealMat : corkMat);
        cork.position.y = bi.t === 3 ? 0.376 : (bi.t === 1 ? 0.256 : 0.340);
        bg.add(cork);
      }
      if (bi.t === 0 || bi.t === 1) {
        const lbl = new THREE.Mesh(bi.t === 0 ? labelBandGeo : flagonLabelGeo, labelMat);
        lbl.position.y = bi.t === 0 ? 0.115 : 0.095;
        bg.add(lbl);
      }
      barGroup.add(bg);
    }
  }

  // 左右两只差异化卧式铆钉锻铁箍橡木酒桶（板缝贴图 + 内凹桶盖 + 铆钉铁箍 + 黄铜放酒龙头！）
  const barShelf0TopY = 1.215;
  const barKegSpecs = [
    { x: -1.78, z: -0.78, rMid: 0.30, rEnd: 0.25, len: 0.54, woodMat: oakBarrelMat, hoopMat: ironMat, hoops: [-0.20, 0.0, 0.20], bungTilt: 0.0, tapAngle: 0.0 },
    { x: 1.22, z: -0.80, rMid: 0.27, rEnd: 0.23, len: 0.50, woodMat: oakBarrelMat, hoopMat: copperMat, hoops: [-0.18, -0.07, 0.07, 0.18], bungTilt: 0.22, tapAngle: -0.18 },
  ];
  barKegSpecs.forEach((ks, ki) => {
    const kg = new THREE.Group();
    kg.name = `northwind_bar_keg_${ki}`;
    const kegCenterY = barShelf0TopY + ks.rMid + 0.030;
    kg.position.set(ks.x, kegCenterY, ks.z);
    // 贴合层板顶面的左右双楔形托木（零穿层板、零穿桶腹！）
    [-1, 1].forEach((side) => {
      const wedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.075, 0.36)), timberMat);
      wedge.position.set(side * (ks.rMid * 0.62), -(ks.rMid + 0.030) + 0.038, 0);
      kg.add(wedge);
    });
    const baseTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ks.rMid * 1.48, 0.026, 0.34)), timberMat);
    baseTie.position.set(0, -(ks.rMid + 0.030) + 0.013, 0);
    kg.add(baseTie);
    // 弧腹内凹端盖橡木桶身（LatheGeometry + 桶板竖缝贴图！）
    const hl = ks.len * 0.5;
    const kegProf = [
      new THREE.Vector2(0.002, -hl + 0.025),
      new THREE.Vector2(ks.rEnd - 0.018, -hl + 0.025),
      new THREE.Vector2(ks.rEnd - 0.012, -hl),
      new THREE.Vector2(ks.rEnd, -hl),
      new THREE.Vector2(ks.rMid, -hl * 0.38),
      new THREE.Vector2(ks.rMid * 1.02, 0),
      new THREE.Vector2(ks.rMid, hl * 0.38),
      new THREE.Vector2(ks.rEnd, hl),
      new THREE.Vector2(ks.rEnd - 0.012, hl),
      new THREE.Vector2(ks.rEnd - 0.018, hl - 0.025),
      new THREE.Vector2(0.002, hl - 0.025),
    ];
    const kegBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(kegProf, 22)), ks.woodMat);
    kegBody.rotation.x = Math.PI * 0.5;
    kg.add(kegBody);
    ks.hoops.forEach((hz, hi) => {
      const t = Math.abs(hz) / hl;
      const hr = ks.rMid + (ks.rEnd - ks.rMid) * t * t + 0.006;
      const hm = (ki === 1 && (hi === 0 || hi === ks.hoops.length - 1)) ? ironMat : ks.hoopMat;
      const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hr, 0.014, 6, 22)), hm);
      hoop.position.z = hz;
      kg.add(hoop);
      // 锻铁箍铆钉圈（每箍 8 枚）
      for (let rv = 0; rv < 8; rv++) {
        const ra = (rv / 8) * Math.PI * 2;
        const rMesh = new THREE.Mesh(barrelRivetGeo, goldMat);
        rMesh.position.set(Math.cos(ra) * (hr + 0.012), Math.sin(ra) * (hr + 0.012), hz);
        kg.add(rMesh);
      }
    });
    // 顶部酒塞（右桶配红蜡木塞，左桶配粗橡木圆塞）
    const bung = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.026, 0.021, 0.070, 8)),
      ki === 1 ? waxSealMat : corkMat
    );
    bung.position.set(0.04 * (ki === 1 ? -1 : 1), ks.rMid + 0.02, -0.02);
    bung.rotation.z = ks.bungTilt;
    // 前面黄铜放酒龙头与阀柄
    const tapGrp = new THREE.Group();
    tapGrp.position.set(0, -0.06, hl + 0.04);
    tapGrp.rotation.y = ks.tapAngle;
    const tapTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.019, 0.023, 0.14, 8)), goldMat);
    tapTube.rotation.x = Math.PI * 0.5;
    const tapNozzle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.055, 6)), goldMat);
    tapNozzle.position.set(0, -0.028, 0.06);
    const tapKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.072, 0.015, 0.017)), goldMat);
    tapKey.position.set(0, 0.034, 0.028);
    tapGrp.add(tapTube, tapNozzle, tapKey);
    kg.add(bung, tapGrp);
    barGroup.add(kg);
  });

  // 吧台热气腾腾的敞口锤纹红铜炖肉大锅（同步下移至校准台面 barTopY = 1.050m，零悬空！）
  const stoveBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.22, 20)), ironMat);
  stoveBase.position.set(-0.62, barTopY + 0.11, 0.48);

  // 立体外凸铸铁拱形炉门框 + 深黑内凹炭火腔 + 焦炭碎柴 + 3 层柔和暖橙微跃火焰 + 3 根防灰铁栏
  const stoveFirebox = new THREE.Group();
  stoveFirebox.name = 'northwind_bar_stove_firebox';
  stoveFirebox.position.set(-0.62, barTopY + 0.09, 0.945);
  const stoveCollarMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.48, metalness: 0.82 }));
  const stoveCavityBackMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0d0706, roughness: 0.96, metalness: 0.02 }));
  const stoveEmberCoalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26100a,
    ...(emberBedTex.emissiveMap ? { emissiveMap: emberBedTex.emissiveMap } : {}),
    emissive: new THREE.Color(0xc4360c),
    emissiveIntensity: 0.72,
    roughness: 0.92,
  }));
  const doorFrameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.032, 0.075)), stoveCollarMat);
  doorFrameTop.position.set(0, 0.068, 0.0);
  const doorFrameBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.028, 0.095)), stoveCollarMat);
  doorFrameBot.position.set(0, -0.062, 0.01);
  [-0.125, 0.125].forEach((dx) => {
    const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.145, 0.075)), stoveCollarMat);
    jamb.position.set(dx, 0.002, 0.0);
    stoveFirebox.add(jamb);
  });
  // 深黑内凹炭膛背板
  const cavityBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.108, 0.025)), stoveCavityBackMat);
  cavityBack.position.set(0, 0.002, -0.014);
  // 腔底 5 颗暗红余烬焦炭粒 + 2 根迷你交叉焦炭细柴
  const miniCoalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.022, 0));
  [[-0.065, -0.032, 0.002], [-0.028, -0.026, 0.008], [0.008, -0.030, 0.006], [0.044, -0.028, 0.008], [0.074, -0.034, 0.002]].forEach(([cx, cy, cz], ci) => {
    const cMesh = new THREE.Mesh(miniCoalGeo, ci % 2 === 0 ? stoveEmberCoalMat : darkCoalMat);
    cMesh.scale.set(1.25, 0.72, 0.9);
    cMesh.position.set(cx, cy, cz);
    stoveFirebox.add(cMesh);
  });
  const miniCharStickGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.013, 0.15, 7));
  [[-0.024, -0.020, 0.008, 0.14, 0.25, Math.PI * 0.5 - 0.18], [0.026, -0.016, 0.010, -0.10, -0.22, Math.PI * 0.5 + 0.16]].forEach(([sx, sy, sz, rx, ry, rz]) => {
    const st = new THREE.Mesh(miniCharStickGeo, baseLogMat);
    st.position.set(sx, sy, sz);
    st.rotation.set(rx, ry, rz);
    stoveFirebox.add(st);
  });
  // 炉口炭腔内 3 层柔和暖橙渐变小火舌（严格收束于铁栅后方炭腔内，绝不过曝发死白或硬片突出！）
  const stoveFlameMats = [];
  const stoveFlameGeo = tracker.geo(new THREE.PlaneGeometry(0.16, 0.092, 4, 6));
  [
    { x: -0.036, y: 0.006, z: 0.010, ry: 0.20, sx: 0.84, sy: 0.90, seed: 1.5 },
    { x: 0.002, y: 0.010, z: 0.015, ry: 0.0, sx: 1.0, sy: 1.0, seed: 3.7 },
    { x: 0.038, y: 0.005, z: 0.011, ry: -0.22, sx: 0.82, sy: 0.88, seed: 5.9 },
  ].forEach((sf) => {
    const sfm = createSoftAmberFlameMat(THREE, tracker, sf.seed);
    const fm = new THREE.Mesh(stoveFlameGeo, sfm);
    fm.position.set(sf.x, sf.y, sf.z);
    fm.rotation.y = sf.ry;
    fm.scale.set(sf.sx, sf.sy, 1);
    stoveFirebox.add(fm);
    stoveFlameMats.push(sfm);
  });
  // 炉口前 3 根纤细防灰铁栅竖条
  [-0.058, 0.0, 0.058].forEach((gx) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.105, 6)), stoveCollarMat);
    bar.position.set(gx, 0.002, 0.034);
    stoveFirebox.add(bar);
  });
  stoveFirebox.add(doorFrameTop, doorFrameBot, cavityBack);

  const openKettleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.39, 0.11),
    new THREE.Vector2(0.42, 0.23),
    new THREE.Vector2(0.38, 0.35),
    new THREE.Vector2(0.36, 0.39),
    new THREE.Vector2(0.405, 0.425), // 外卷加厚铜锅翻边
    new THREE.Vector2(0.385, 0.442),
    new THREE.Vector2(0.345, 0.415),
    new THREE.Vector2(0.335, 0.24),  // 敞口内壁下沉，绝不封顶遮汤！
  ];
  const cauldron = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(openKettleProfile, 24)), copperMat);
  cauldron.position.set(-0.62, barTopY + 0.20, 0.48);
  const kettleBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.418, 0.014, 6, 24)), ironMat);
  kettleBand.rotation.x = Math.PI * 0.5;
  kettleBand.position.set(-0.62, barTopY + 0.43, 0.48);
  [-1, 1].forEach((side) => {
    const hRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.015, 6, 12)), ironMat);
    hRing.position.set(-0.62 + side * 0.42, barTopY + 0.51, 0.48);
    hRing.rotation.y = Math.PI * 0.5;
    barGroup.add(hRing);
  });

  // 统一浓厚炖鹿肉焦糖深褐汤色（与壁炉吊锅、左下餐桌炖汤钵色泽一致，克制不发亮橘）
  const stewSurfaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6e2c12,
    emissive: new THREE.Color(0x4a1907),
    emissiveIntensity: 0.26,
    roughness: 0.20,
  }));
  const stewTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.342, 22)), stewSurfaceMat);
  stewTop.rotation.x = -Math.PI * 0.5;
  stewTop.position.set(-0.62, barTopY + 0.57, 0.48);
  // 锅面漂浮深褐炖肉块、胡萝卜块与翠暗迷迭香叶
  const stewChunkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b1e0f, roughness: 0.68 }));
  const carrotMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb84a18, roughness: 0.56 }));
  const stewHerbMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2e5130, roughness: 0.82 }));
  [
    [-0.13, -0.07, 0.040, 0], [0.09, -0.11, 0.034, 1], [-0.04, 0.12, 0.038, 0],
    [0.14, 0.06, 0.030, 1], [-0.15, 0.08, 0.028, 0], [0.02, -0.02, 0.032, 0],
  ].forEach(([ox, oz, r, kind]) => {
    const ch = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(r, 0)), kind === 1 ? carrotMat : stewChunkMat);
    ch.scale.set(1.25, 0.52, 0.95);
    ch.position.set(-0.62 + ox, barTopY + 0.575, 0.48 + oz);
    barGroup.add(ch);
  });
  [[-0.08, 0.03, 0.4], [0.10, -0.02, -0.7], [0.01, 0.15, 1.1]].forEach(([hx, hz, ry]) => {
    const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.008, 0.016)), stewHerbMat);
    leaf.position.set(-0.62 + hx, barTopY + 0.578, 0.48 + hz);
    leaf.rotation.y = ry;
    barGroup.add(leaf);
  });
  // 靠于翻边锅沿的雕木大汤勺（勺杆 + 弧底勺斗）
  const ladleGroup = new THREE.Group();
  ladleGroup.position.set(-0.46, barTopY + 0.70, 0.50);
  ladleGroup.rotation.z = -0.42;
  const ladleHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.019, 0.52, 8)), warmOakMat);
  const ladleCup = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55)), warmOakMat);
  ladleCup.position.y = -0.24;
  ladleGroup.add(ladleHandle, ladleCup);
  barGroup.add(stoveBase, stoveFirebox, cauldron, kettleBand, stewTop, ladleGroup);

  // 优雅锤纹红铜热酒细颈执壶（微前移至 z=0.62 与黄铜啤酒龙头塔留足 48cm 清晰净空，严密坐落于 barTopY = 1.050m！）
  const ewerGroup = new THREE.Group();
  ewerGroup.position.set(0.16, barTopY, 0.62);
  ewerGroup.rotation.y = 0.45;
  const ewerProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.092, 0.018),
    new THREE.Vector2(0.064, 0.046),
    new THREE.Vector2(0.128, 0.135),
    new THREE.Vector2(0.122, 0.215),
    new THREE.Vector2(0.056, 0.285),
    new THREE.Vector2(0.062, 0.338),
    new THREE.Vector2(0.082, 0.365),
    new THREE.Vector2(0.050, 0.315),
  ];
  const ewerBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(ewerProfile, 18)), copperMat);
  const ewerLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.064, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), goldMat);
  ewerLid.position.y = 0.352;
  const ewerFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 8)), goldMat);
  ewerFinial.position.y = 0.422;
  const ewerHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.060, 0.335, 0),
    new THREE.Vector3(-0.155, 0.345, 0),
    new THREE.Vector3(-0.175, 0.215, 0),
    new THREE.Vector3(-0.118, 0.125, 0),
  ]);
  const ewerHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ewerHandleCurve, 14, 0.013, 7, false)), goldMat);
  const ewerSpoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.095, 0.175, 0),
    new THREE.Vector3(0.155, 0.255, 0),
    new THREE.Vector3(0.168, 0.345, 0),
  ]);
  const ewerSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ewerSpoutCurve, 10, 0.016, 7, false)), copperMat);
  ewerGroup.add(ewerBody, ewerLid, ewerFinial, ewerHandle, ewerSpout);
  barGroup.add(ewerGroup);

  // 吧台右侧 4 只带杯柄/杯脚、不同液位与角度自然微错落的真实热红酒杯组（彻底替换 4 只克隆裸圆柱杯！）
  const spicedWineLiquidMats = [];
  const mugCupProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.060, 0.016),
    new THREE.Vector2(0.048, 0.032),
    new THREE.Vector2(0.066, 0.115),
    new THREE.Vector2(0.064, 0.172),
    new THREE.Vector2(0.070, 0.184),
    new THREE.Vector2(0.060, 0.184),
    new THREE.Vector2(0.054, 0.070),
  ];
  const gobletProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.054, 0.0),
    new THREE.Vector2(0.050, 0.014),
    new THREE.Vector2(0.016, 0.036),
    new THREE.Vector2(0.015, 0.088),
    new THREE.Vector2(0.026, 0.098),
    new THREE.Vector2(0.066, 0.145),
    new THREE.Vector2(0.068, 0.210),
    new THREE.Vector2(0.060, 0.212),
    new THREE.Vector2(0.054, 0.125),
  ];
  const mulledMugGeo = tracker.geo(new THREE.LatheGeometry(mugCupProfile, 16));
  const mulledGobletGeo = tracker.geo(new THREE.LatheGeometry(gobletProfile, 16));
  const mugHandleGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.062, 0.155, 0),
    new THREE.Vector3(0.110, 0.148, 0),
    new THREE.Vector3(0.114, 0.082, 0),
    new THREE.Vector3(0.058, 0.052, 0),
  ]), 12, 0.010, 6, false));
  const pewterCupMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7e8794, roughness: 0.34, metalness: 0.78 }));
  const stonewareCupMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcabca6, roughness: 0.46, metalness: 0.04 }));
  const cinnamonMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c2c12, roughness: 0.85 }));
  const orangeSliceMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 }));

  const mulledCupSpecs = [
    { x: 0.66, z: 0.64, rotY: 0.45, sc: 1.02, kind: 'mug', bodyMat: stonewareCupMat, trimMat: goldMat, fillY: 0.158, isRed: true, cinnamon: true, orange: true },
    { x: 0.94, z: 0.45, rotY: -1.15, sc: 0.96, kind: 'goblet', bodyMat: pewterCupMat, trimMat: goldMat, fillY: 0.172, isRed: true, cinnamon: false, orange: true },
    { x: 1.30, z: 0.68, rotY: 2.35, sc: 0.94, kind: 'mug', bodyMat: warmOakMat, trimMat: ironMat, fillY: 0.128, isRed: false, cinnamon: true, orange: false },
    { x: 1.58, z: 0.48, rotY: -0.35, sc: 1.05, kind: 'goblet', bodyMat: copperMat, trimMat: goldMat, fillY: 0.190, isRed: false, cinnamon: false, orange: false },
  ];
  mulledCupSpecs.forEach((cs, m) => {
    const cg = new THREE.Group();
    cg.name = `northwind_bar_mulled_cup_${m}`;
    cg.position.set(cs.x, barTopY, cs.z);
    cg.rotation.y = cs.rotY;
    cg.scale.setScalar(cs.sc);
    const body = new THREE.Mesh(cs.kind === 'mug' ? mulledMugGeo : mulledGobletGeo, cs.bodyMat);
    cg.add(body);
    if (cs.kind === 'mug') {
      const handle = new THREE.Mesh(mugHandleGeo, cs.bodyMat);
      const bandTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.065, 0.005, 6, 18)), cs.trimMat);
      bandTop.rotation.x = Math.PI * 0.5;
      bandTop.position.y = 0.148;
      const bandBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.0045, 6, 18)), cs.trimMat);
      bandBot.rotation.x = Math.PI * 0.5;
      bandBot.position.y = 0.048;
      const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.058, 0.004, 6, 16)), cs.trimMat);
      footRing.rotation.x = Math.PI * 0.5;
      footRing.position.y = 0.012;
      cg.add(handle, bandTop, bandBot, footRing);
    } else {
      const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.067, 0.005, 6, 18)), cs.trimMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.y = 0.206;
      const stemKnop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 8)), cs.trimMat);
      stemKnop.scale.set(1.0, 0.68, 1.0);
      stemKnop.position.y = 0.064;
      const footRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.004, 6, 16)), cs.trimMat);
      footRim.rotation.x = Math.PI * 0.5;
      footRim.position.y = 0.009;
      cg.add(collar, stemKnop, footRim);
    }
    const wineMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: cs.isRed ? 0x6b121c : 0x8f4510,
      emissive: new THREE.Color(cs.isRed ? 0x5c1018 : 0x6e3108),
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.06,
    }));
    const wineRadius = cs.kind === 'mug' ? 0.056 : 0.058;
    const wineTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(wineRadius, 14)), wineMat);
    wineTop.rotation.x = -Math.PI * 0.5;
    wineTop.position.y = cs.fillY;
    cg.add(wineTop);
    if (cs.cinnamon) {
      const stick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0055, 0.006, 0.095, 6)), cinnamonMat);
      stick.position.set(0.022, cs.fillY + 0.024, 0.012);
      stick.rotation.set(0.32, 0.2, -0.52);
      cg.add(stick);
    }
    if (cs.orange) {
      const slice = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.005, 10)), orangeSliceMat);
      slice.position.set(-0.018, cs.fillY + 0.003, -0.012);
      slice.rotation.z = 0.18;
      cg.add(slice);
    }
    barGroup.add(cg);
    spicedWineLiquidMats.push(wineMat);
  });

  // 带握柄实木切菜板 + 酥脆割纹酸种黑麦面包与切片 + 带暗红蜡皮切口奶酪整轮与奶酪楔块 + 餐刀
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-1.72, barTopY, 0.54);
  const boardMain = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.036, 0.40)), warmOakMat);
  boardMain.position.y = 0.018;
  const boardHandle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.030, 0.11)), warmOakMat);
  boardHandle.position.set(-0.38, 0.016, 0);
  boardGroup.add(boardMain, boardHandle);

  const crustMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa45e28, roughness: 0.86 }));
  const crumbMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf6e6c2, roughness: 0.90 }));
  const loaf = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.135, 16, 12)), crustMat);
  loaf.scale.set(1.38, 0.66, 0.86);
  loaf.position.set(-0.14, 0.088, -0.02);
  boardGroup.add(loaf);
  // 3 道斜向烘烤裂口割纹 + 2 片刚切下的斜倚面包片
  [-0.08, 0.0, 0.08].forEach((ox) => {
    const slash = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.014, 0.15)), crumbMat);
    slash.position.set(-0.14 + ox, 0.168, -0.02);
    slash.rotation.y = 0.48;
    boardGroup.add(slash);
  });
  [0.055, 0.095].forEach((sx, si) => {
    const slCrust = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.088, 0.022, 12, 1, false, 0, Math.PI)), crustMat);
    slCrust.rotation.z = Math.PI * 0.5 - 0.18 * (si + 1);
    slCrust.position.set(sx, 0.055, 0.02 + si * 0.015);
    const slCrumb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.078, 0.024, 12, 1, false, 0, Math.PI)), crumbMat);
    slCrumb.rotation.z = slCrust.rotation.z;
    slCrumb.position.copy(slCrust.position);
    boardGroup.add(slCrust, slCrumb);
  });

  // 带棕红蜡皮缺口整轮农家奶酪 + 切出的一枚奶酪楔块 + 精钢奶酪刀
  const rindMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.62 }));
  const cheeseInnerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7d054, roughness: 0.52 }));
  const wheelOuter = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.115, 0.115, 0.088, 20, 1, false, 0.3, Math.PI * 1.55)),
    [rindMat, rindMat, rindMat]
  );
  wheelOuter.position.set(0.19, 0.080, -0.03);
  const wheelCore = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.106, 0.106, 0.090, 20, 1, false, 0.3, Math.PI * 1.55)),
    cheeseInnerMat
  );
  wheelCore.position.set(0.19, 0.080, -0.03);
  // 封合奶酪切口的两面淡黄奶酪切面
  [0.3, 0.3 + Math.PI * 1.55].forEach((ang) => {
    const cutFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.114, 0.088)), cheeseInnerMat);
    cutFace.material.side = THREE.DoubleSide;
    cutFace.position.set(0.19 + Math.sin(ang) * 0.057, 0.080, -0.03 + Math.cos(ang) * 0.057);
    cutFace.rotation.y = ang + Math.PI * 0.5;
    boardGroup.add(cutFace);
  });
  const barWedgeShape = new THREE.Shape();
  barWedgeShape.moveTo(0, 0);
  barWedgeShape.lineTo(0.105, 0);
  barWedgeShape.absarc(0, 0, 0.105, 0, Math.PI * 0.36, false);
  barWedgeShape.closePath();
  const barWedgeGeo = tracker.geo(new THREE.ExtrudeGeometry(barWedgeShape, {
    depth: 0.082,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  barWedgeGeo.rotateX(-Math.PI * 0.5);
  const cutWedgeGrp = new THREE.Group();
  cutWedgeGrp.position.set(0.14, 0.038, 0.14);
  cutWedgeGrp.rotation.y = -0.55;
  const cutWedge = new THREE.Mesh(barWedgeGeo, cheeseInnerMat);
  const cutWedgeRind = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.109, 0.109, 0.084, 12, 1, true, Math.PI * 0.5, Math.PI * 0.36)),
    rindMat
  );
  cutWedgeRind.position.y = 0.041;
  cutWedgeGrp.add(cutWedge, cutWedgeRind);
  const barKnife = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.008, 0.026)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4dde8, roughness: 0.25, metalness: 0.88 })));
  barKnife.position.set(-0.04, 0.044, 0.14);
  barKnife.rotation.y = -0.22;
  boardGroup.add(wheelOuter, wheelCore, cutWedgeGrp, barKnife);
  barGroup.add(boardGroup);

  // 吧台上方：遵循全域零酒馆招牌规范，已彻底移除《北风酒馆》招牌与壁锚铁艺托架（保留全部鹿角盾徽、狼盾徽与挂旗）

  const barLight = new THREE.PointLight(0xffb45c, 2.5, 12, 1.65);
  barLight.position.set(-0.2, 2.75, 0.45);
  barGroup.add(barLight);

  // 三张严格对照 1.65m 角色比例校准的高脚车旋雕花吧台凳（座面顶高 = 0.750m，配微凹圆木坐面 + 车旋腿 + 黄铜脚套与脚踏环！）
  const stoolCushionMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7c222a, roughness: 0.90 }));
  const stoolSeatGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.228, 0.018),
    new THREE.Vector2(0.242, 0.044),
    new THREE.Vector2(0.232, 0.064),
    new THREE.Vector2(0.170, 0.068),
    new THREE.Vector2(0.080, 0.056),
    new THREE.Vector2(0.002, 0.054),
  ], 20));
  const stoolLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.024, 0.22),
    new THREE.Vector2(0.032, 0.27),
    new THREE.Vector2(0.022, 0.34),
    new THREE.Vector2(0.028, 0.56),
    new THREE.Vector2(0.026, 0.705),
  ], 10));
  [
    { x: -1.42, z: 1.48, rotY: 0.24, hasPad: false },
    { x: 0.08, z: 1.36, rotY: -0.18, hasPad: true },
    { x: 1.38, z: 1.52, rotY: 0.42, hasPad: false },
  ].forEach((st) => {
    const sg = new THREE.Group();
    sg.position.set(st.x, 0, st.z);
    sg.rotation.y = st.rotY;
    const seat = new THREE.Mesh(stoolSeatGeo, warmOakMat);
    seat.position.y = 0.682; // 顶缘 = 0.682 + 0.068 = 0.750m
    seat.castShadow = true;
    const stoolRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.014, 6, 18)), goldMat);
    stoolRing.rotation.x = Math.PI * 0.5;
    stoolRing.position.y = 0.25;
    sg.add(seat, stoolRing);
    if (st.hasPad) {
      const pad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.195, 0.205, 0.028, 18)), stoolCushionMat);
      pad.position.y = 0.752;
      sg.add(pad);
    }
    for (let l = 0; l < 4; l++) {
      const a = (l / 4) * Math.PI * 2 + 0.4;
      const leg = new THREE.Mesh(stoolLegGeo, timberMat);
      leg.position.set(Math.cos(a) * 0.175, 0, Math.sin(a) * 0.175);
      leg.rotation.z = Math.cos(a) * 0.085;
      leg.rotation.x = -Math.sin(a) * 0.085;
      const ferrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.023, 0.022, 0.042, 8)), goldMat);
      ferrule.position.set(Math.cos(a) * 0.175, 0.021, Math.sin(a) * 0.175);
      sg.add(leg, ferrule);
    }
    barGroup.add(sg);
  });
  group.add(barGroup);

  // 2.5 两盏北境锻铁车轮驯鹿角烛火吊灯（前移至 z=0.15 正垂于顶梁下方，与二层栏杆 z=-2.20 留足舒朗呼吸净空！）
  const leftChandelier = createAntlerChandelier(THREE, tracker, worldTex, { withLight: true, seed: 1.1 });
  leftChandelier.group.position.set(-4.2, 5.42, 0.15);
  const rightChandelier = createAntlerChandelier(THREE, tracker, worldTex, { withLight: true, seed: 4.3 });
  rightChandelier.group.position.set(4.8, 5.42, 0.15);
  group.add(leftChandelier.group, rightChandelier.group);

  // 2.6 左右两翼南侧卡座厚橡木雕花酒桌 + 弧背木椅组合（移出主步行走廊并严避出生点与前景立柱！）
  const tableSet1 = createTavernTableSet(THREE, tracker, worldTex, { seed: 1.7, withLantern: true, withGuidebook: true });
  tableSet1.group.position.set(-10.85, 0, 2.92);
  tableSet1.group.rotation.y = 0.04;
  const tableSet2 = createTavernTableSet(THREE, tracker, worldTex, { seed: 5.2, withLantern: true, withGuidebook: false });
  tableSet2.group.position.set(10.85, 0, 2.92);
  tableSet2.group.rotation.y = -0.04;
  group.add(tableSet1.group, tableSet2.group);

  if (typeof H.createContactShadowDecal === 'function') {
    const t1Sh = H.createContactShadowDecal(tracker, { w: 3.0, d: 2.1, opacity: 0.38, y: 0.01 });
    t1Sh.position.set(-10.85, 0.01, 2.92);
    const t2Sh = H.createContactShadowDecal(tracker, { w: 3.0, d: 2.1, opacity: 0.38, y: 0.01 });
    t2Sh.position.set(10.85, 0.01, 2.92);
    group.add(t1Sh, t2Sh);
  }

  // 2.7 炉畔暖心小圆木桌（严格校准桌面顶高 = 0.750m，车旋粗木桌腿 + 烤火弧背木椅）
  const nookGroup = new THREE.Group();
  nookGroup.position.set(2.45, 0, -0.25);
  const nookTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.54, 0.072, 22)), warmOakMat);
  nookTop.position.y = 0.714; // 顶面 = 0.714 + 0.036 = 0.750m
  nookTop.castShadow = true;
  const nookStem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.32, 0.06),
    new THREE.Vector2(0.14, 0.14),
    new THREE.Vector2(0.10, 0.32),
    new THREE.Vector2(0.15, 0.42),
    new THREE.Vector2(0.095, 0.56),
    new THREE.Vector2(0.18, 0.68),
  ], 14)), timberMat);
  nookGroup.add(nookTop, nookStem);

  // 炉畔朝向壁炉摆放的一把带靠背弧线烤火橡木椅
  const firesideChair = createCurvedBackChair(THREE, tracker, { oakMat: warmOakMat, darkOakMat: timberMat, ironMat });
  firesideChair.position.set(0.74, 0, -0.42);
  firesideChair.rotation.y = -0.92;
  nookGroup.add(firesideChair);

  // 精装皮革北境守军留言簿（严密贴合校准后小圆桌顶面 y = 0.750m）
  const logbookGroup = new THREE.Group();
  logbookGroup.name = 'northwind_nook_logbook';
  logbookGroup.position.set(-0.11, 0.750, 0.06);
  logbookGroup.rotation.y = -0.24;

  const leatherCoverMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b2412, roughness: 0.78, metalness: 0.05 }));
  const pageEdgeTex = createPageEdgeTex(THREE, tracker);
  const pageEdgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6d4ae,
    ...(pageEdgeTex ? { map: pageEdgeTex } : {}),
    roughness: 0.88,
  }));
  const logbookTex = createLogbookPageTex(THREE, tracker, H);
  const logbookMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(logbookTex ? { map: logbookTex } : { color: 0xf3e5c3 }),
    emissive: new THREE.Color(0xd99b2e),
    emissiveIntensity: 0.08,
    roughness: 0.78,
    side: THREE.DoubleSide,
  }));

  // 左右硬皮封面木板（微倾平摊）+ 厚实半圆弧皮革书脊与 4 道水平装订肋 + 四角黄铜护角
  const coverBoardGeo = tracker.geo(new THREE.BoxGeometry(0.255, 0.012, 0.372));
  [-1, 1].forEach((side) => {
    const board = new THREE.Mesh(coverBoardGeo, leatherCoverMat);
    board.position.set(side * 0.135, 0.008, 0);
    board.rotation.z = -side * 0.028;
    board.castShadow = true;
    logbookGroup.add(board);
    // 外侧上下黄铜书角护片
    [-0.172, 0.172].forEach((cz) => {
      const corner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.016, 0.036)), goldMat);
      corner.position.set(side * 0.248, 0.012, cz);
      logbookGroup.add(corner);
    });
  });
  const bookSpine = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.376, 12, 1, false, 0, Math.PI)),
    leatherCoverMat
  );
  bookSpine.rotation.x = Math.PI * 0.5;
  bookSpine.rotation.z = Math.PI;
  bookSpine.position.set(0, 0.016, 0);
  logbookGroup.add(bookSpine);
  [-0.12, -0.04, 0.04, 0.12].forEach((rz) => {
    const rib = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.023, 0.0045, 6, 10, Math.PI)), leatherCoverMat);
    rib.rotation.z = Math.PI;
    rib.position.set(0, 0.016, rz);
    logbookGroup.add(rib);
  });

  // 左右厚实层叠页缘纸块（清晰呈现数十页纸张厚度与侧面层叠页纹）
  const pageBlockGeo = tracker.geo(new THREE.BoxGeometry(0.228, 0.030, 0.340));
  [-1, 1].forEach((side) => {
    const block = new THREE.Mesh(pageBlockGeo, pageEdgeMat);
    block.position.set(side * 0.122, 0.026, 0);
    block.rotation.z = -side * 0.025;
    logbookGroup.add(block);
  });

  // 真实双拱曲率 + 边角微卷的摊开羊皮纸主双页（彻底告别僵硬平板！）
  const curvedPageGeo = tracker.geo(new THREE.PlaneGeometry(0.472, 0.338, 28, 12));
  curvedPageGeo.rotateX(-Math.PI * 0.5);
  const cpPos = curvedPageGeo.attributes.position;
  for (let vi = 0; vi < cpPos.count; vi++) {
    const px = cpPos.getX(vi); // -0.236 .. +0.236
    const pz = cpPos.getZ(vi); // -0.169 .. +0.169
    const halfW = 0.236;
    const localU = Math.min(1.0, Math.abs(px) / halfW); // 0 at center gutter .. 1 at outer margin
    // 书脊中缝下凹 + 纸页饱满上拱 + 外边自然微卷翘
    const arch = Math.sin(localU * Math.PI) * 0.022 + Math.pow(localU, 0.65) * 0.014;
    const cornerCurl = Math.pow(localU, 3.0) * Math.pow(Math.abs(pz) / 0.169, 2.2) * (pz > 0 ? 0.014 : 0.006);
    cpPos.setY(vi, 0.032 + arch + cornerCurl);
  }
  curvedPageGeo.computeVertexNormals();
  const logbookPages = new THREE.Mesh(curvedPageGeo, logbookMat);
  logbookGroup.add(logbookPages);

  // 右下角微微翘起的一张底页角与垂落桌面的绯红丝带书签
  const underSheetGeo = tracker.geo(new THREE.PlaneGeometry(0.226, 0.334, 10, 6));
  underSheetGeo.rotateX(-Math.PI * 0.5);
  const usPos = underSheetGeo.attributes.position;
  for (let vi = 0; vi < usPos.count; vi++) {
    const u = (usPos.getX(vi) + 0.113) / 0.226;
    const v = (usPos.getZ(vi) + 0.167) / 0.334;
    usPos.setY(vi, 0.036 + Math.sin(u * Math.PI) * 0.012 + Math.pow(u, 2.5) * Math.pow(v, 2.0) * 0.009);
  }
  underSheetGeo.computeVertexNormals();
  const underSheet = new THREE.Mesh(underSheetGeo, pageEdgeMat);
  underSheet.position.set(0.122, 0.0, 0.002);
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.004, 0.034, -0.02),
    new THREE.Vector3(0.022, 0.044, 0.12),
    new THREE.Vector3(0.048, 0.034, 0.175),
    new THREE.Vector3(0.072, 0.006, 0.215),
    new THREE.Vector3(0.095, 0.004, 0.255),
  ]);
  const ribbonBookmark = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(ribbonCurve, 14, 0.0055, 5, false)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8f1d24, roughness: 0.72 }))
  );
  ribbonBookmark.scale.set(1.5, 0.35, 1.0);
  logbookGroup.add(underSheet, ribbonBookmark);
  nookGroup.add(logbookGroup);

  // 厚重圆盘铸铁底座烤手套架 + 柔软微弯针织羊毛掌身/自然收拢拇指/蓬松羊羔绒袖口垂挂手套（彻底废除积木圆柱！）
  const mittenRack = new THREE.Group();
  mittenRack.name = 'northwind_nook_mitten_rack';
  mittenRack.position.set(0.28, 0.750, -0.14);
  mittenRack.rotation.y = -0.35;

  // 1. 厚重阶梯圆盘铸铁底座（LatheGeometry + 桌面接触微影 + 车旋铸铁立柱与黄铜环箍 + 卷钩弧形横梁）
  const rackBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.116, 0.016),
    new THREE.Vector2(0.098, 0.024),
    new THREE.Vector2(0.088, 0.034),
    new THREE.Vector2(0.048, 0.048),
    new THREE.Vector2(0.026, 0.068),
    new THREE.Vector2(0.020, 0.078),
  ];
  const rackBaseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(rackBaseProfile, 20)), ironMat);
  rackBaseMesh.castShadow = true;
  const rackBaseTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.094, 0.0055, 6, 20)), goldMat);
  rackBaseTrim.rotation.x = Math.PI * 0.5;
  rackBaseTrim.position.y = 0.028;
  const rackPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.017, 0.33, 10)), ironMat);
  rackPost.position.y = 0.235;
  const rackKnop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.023, 10, 8)), goldMat);
  rackKnop.scale.set(1.0, 0.72, 1.0);
  rackKnop.position.y = 0.22;
  const rackFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 10, 8)), goldMat);
  rackFinial.position.y = 0.415;
  // 优雅微拱两端上卷挂钩的锻铁横杆
  const rackBarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.155, 0.398, 0),
    new THREE.Vector3(-0.132, 0.376, 0),
    new THREE.Vector3(-0.070, 0.382, 0),
    new THREE.Vector3(0.0, 0.392, 0),
    new THREE.Vector3(0.070, 0.382, 0),
    new THREE.Vector3(0.132, 0.376, 0),
    new THREE.Vector3(0.155, 0.398, 0),
  ]);
  const rackCross = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rackBarCurve, 20, 0.0095, 7, false)), ironMat);
  // 横杆两端车旋黄铜端珠 + 底座铆钉饰圈
  const rackEndBeadGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 8));
  [-0.155, 0.155].forEach((ex) => {
    const bead = new THREE.Mesh(rackEndBeadGeo, goldMat);
    bead.position.set(ex, 0.398, 0);
    mittenRack.add(bead);
  });
  const rackShadow = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.135, 16)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x160c06, transparent: true, opacity: 0.36, depthWrite: false }))
  );
  rackShadow.rotation.x = -Math.PI * 0.5;
  rackShadow.position.y = 0.002;
  mittenRack.add(rackShadow, rackBaseMesh, rackBaseTrim, rackPost, rackKnop, rackFinial, rackCross);

  // 2. 高细分平滑法线针织羊毛手套对（高细分索引化平滑掌身去硬折棱 + 连续蓬松羊羔绒 TorusGeometry 绒毛环带，彻底告别硬拼白圆球！）
  function createPlushFleeceTex() {
    const w = 256;
    const h = 256;
    const cCol = makeCanvas(w, h);
    const cBump = makeCanvas(w, h);
    if (!cCol || !cBump || typeof cCol.getContext !== 'function') return { map: null, bumpMap: null };
    const gCol = cCol.getContext('2d');
    const gBump = cBump.getContext('2d');
    if (!gCol || !gBump) return { map: null, bumpMap: null };

    gCol.fillStyle = '#f6eddc';
    gCol.fillRect(0, 0, w, h);
    gBump.fillStyle = '#787878';
    gBump.fillRect(0, 0, w, h);

    let seed = 64157;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    // 无缝平铺蓬松卷曲羊羔绒毛丛（柔暖雪瓷米白 + 细腻阴影绒窝微凸法线）
    for (let i = 0; i < 420; i++) {
      const cx = rng() * w;
      const cy = rng() * h;
      const r = 4.5 + rng() * 9.5;
      const warm = rng() > 0.45 ? '#fcf7ec' : '#e8dac2';
      const bv = Math.round(148 + rng() * 100);
      for (let ox = -w; ox <= w; ox += w) {
        for (let oy = -h; oy <= h; oy += h) {
          const px = cx + ox;
          const py = cy + oy;
          if (px + r < 0 || px - r > w || py + r < 0 || py - r > h) continue;
          const rg = gCol.createRadialGradient(px - r * 0.2, py - r * 0.2, 0.5, px, py, r);
          rg.addColorStop(0.0, warm);
          rg.addColorStop(0.75, 'rgba(232, 218, 194, 0.45)');
          rg.addColorStop(1.0, 'rgba(210, 192, 164, 0.0)');
          gCol.fillStyle = rg;
          gCol.beginPath();
          gCol.arc(px, py, r, 0, Math.PI * 2);
          gCol.fill();

          const bg = gBump.createRadialGradient(px, py, 0.5, px, py, r);
          bg.addColorStop(0.0, `rgb(${bv},${bv},${bv})`);
          bg.addColorStop(0.7, 'rgb(112,112,112)');
          bg.addColorStop(1.0, 'rgba(64,64,64,0)');
          gBump.fillStyle = bg;
          gBump.beginPath();
          gBump.arc(px, py, r, 0, Math.PI * 2);
          gBump.fill();
        }
      }
    }

    const map = new THREE.CanvasTexture(cCol);
    const bumpMap = new THREE.CanvasTexture(cBump);
    if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    map.repeat.set(4, 2);
    bumpMap.repeat.set(4, 2);
    map.needsUpdate = true;
    bumpMap.needsUpdate = true;
    return { map: tracker.tex(map), bumpMap: tracker.tex(bumpMap) };
  }

  const knitWoolTex = createKnitWoolTex(THREE, tracker);
  const plushFleeceTex = createPlushFleeceTex();
  const woolMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4ead8,
    ...(knitWoolTex ? { map: knitWoolTex, bumpMap: knitWoolTex, bumpScale: 0.015 } : {}),
    roughness: 0.95,
    metalness: 0.0,
  }));
  const shearlingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf4e6,
    ...(plushFleeceTex.map ? { map: plushFleeceTex.map } : {}),
    ...(plushFleeceTex.bumpMap ? { bumpMap: plushFleeceTex.bumpMap, bumpScale: 0.022 } : {}),
    roughness: 0.98,
    metalness: 0.0,
  }));
  const cuffTrimMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8b2328, roughness: 0.90 }));

  // 高细分索引化平滑掌身几何（32×24 细分共享顶点计算平滑法线，彻底消除 ExtrudeGeometry 硬折棱！）
  function buildSoftCurvedMittenPalmGeo() {
    const g = new THREE.SphereGeometry(1.0, 32, 24);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const sx = pos.getX(i);
      const sy = pos.getY(i);
      const sz = pos.getZ(i);
      const t = Math.max(0, Math.min(1, (1.0 - sy) * 0.5)); // 0=腕口 .. 1=圆润指尖
      const rHoriz = Math.sqrt(Math.max(0, 1.0 - sy * sy));
      const wScale = 0.044 + 0.016 * Math.sin(t * Math.PI * 0.92);
      const dScale = 0.023 + 0.009 * Math.sin(t * Math.PI);
      const drapeBend = Math.sin(t * Math.PI * 0.85) * 0.019;
      const crease = Math.sin(sx * 4.2 + t * 5.4) * 0.0018 * rHoriz * t;
      pos.setXYZ(i, sx * wScale, -t * 0.186, sz * dScale + drapeBend + crease);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return tracker.geo(g);
  }
  const softMittenPalmGeo = buildSoftCurvedMittenPalmGeo();

  // 连续柔和的羊羔绒袖口环带（高细分 TorusGeometry + 平滑周期微绒起伏法线，绝无硬拼白圆球！）
  function buildContinuousFleeceCuffGeo(radius, tube, radialSegs, tubularSegs) {
    const g = new THREE.TorusGeometry(radius, tube, radialSegs, tubularSegs);
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = uv ? uv.getX(i) : 0;
      const v = uv ? uv.getY(i) : 0;
      const puff = 0.0016 * (
        Math.sin(u * Math.PI * 12.0) * Math.cos(v * Math.PI * 6.0) +
        0.55 * Math.cos(u * Math.PI * 18.0 - v * Math.PI * 8.0)
      );
      pos.setXYZ(
        i,
        pos.getX(i) + norm.getX(i) * puff,
        pos.getY(i) + norm.getY(i) * puff,
        pos.getZ(i) + norm.getZ(i) * puff
      );
    }
    pos.needsUpdate = true;
    g.rotateX(Math.PI * 0.5);
    g.computeVertexNormals();
    return tracker.geo(g);
  }
  const fleeceCuffOuterGeo = buildContinuousFleeceCuffGeo(0.043, 0.0185, 18, 36);
  const fleeceCuffInnerGeo = buildContinuousFleeceCuffGeo(0.037, 0.0115, 14, 28);

  const mittenPivot = new THREE.Group();
  mittenPivot.position.y = 0.382;
  [-1, 1].forEach((side, idx) => {
    const mg = new THREE.Group();
    mg.name = `northwind_roasting_mitten_${idx}`;
    mg.position.set(side * 0.098, -0.004, idx === 0 ? 0.008 : -0.006);
    mg.rotation.set(idx === 0 ? 0.08 : -0.06, side * 0.16, side * (idx === 0 ? -0.07 : 0.05));

    // 编织挂绳环
    const cordLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.017, 0.0038, 10, 18)), cuffTrimMat);
    cordLoop.position.y = 0.004;
    mg.add(cordLoop);

    // 绯红罗纹针织腕底 + 连续蓬松羊羔绒毛环带（TorusGeometry 配高粗糙度蓬松绒毛微凸法线）
    const cuffBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 0.034, 24)), cuffTrimMat);
    cuffBase.scale.set(1.10, 1.0, 0.68);
    cuffBase.position.y = -0.038;
    const fleeceBand = new THREE.Mesh(fleeceCuffOuterGeo, shearlingMat);
    fleeceBand.name = `northwind_mitten_fleece_cuff_${idx}`;
    fleeceBand.scale.set(1.12, 1.04, 0.72);
    fleeceBand.position.y = -0.022;
    const fleeceCollar = new THREE.Mesh(fleeceCuffInnerGeo, shearlingMat);
    fleeceCollar.scale.set(1.06, 0.96, 0.70);
    fleeceCollar.position.y = -0.010;
    mg.add(cuffBase, fleeceBand, fleeceCollar);

    // 高细分平滑法线柔软微弯针织掌身
    const palm = new THREE.Mesh(softMittenPalmGeo, woolMat);
    palm.name = `northwind_mitten_palm_${idx}`;
    palm.position.y = -0.040;
    palm.castShadow = true;
    mg.add(palm);

    // 高细分平滑自然内收弯曲拇指
    const thumbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.036, -0.070, 0.008),
      new THREE.Vector3(-side * 0.062, -0.102, 0.018),
      new THREE.Vector3(-side * 0.066, -0.134, 0.022),
      new THREE.Vector3(-side * 0.056, -0.152, 0.018),
    ]);
    const thumbMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(thumbCurve, 20, 0.019, 14, false)), woolMat);
    const thumbTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.0188, 16, 12)), woolMat);
    thumbTip.position.set(-side * 0.056, -0.152, 0.018);
    mg.add(thumbMesh, thumbTip);

    mittenPivot.add(mg);
  });
  mittenRack.add(mittenPivot);
  nookGroup.add(mittenRack);
  group.add(nookGroup);

  // 2.8 外侧门柱极北风味挂饰：折褶绒领厚斗篷（彻底清除穿插中央壁炉立墩的黑锥斗篷与靴子！）+ 门口雪地皮靴与角桶
  const cloakMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr(THREE, tracker, worldTex, {
    color: 0x2c3c54,
    roughness: 0.92,
  }, 'tapestry', { rx: 1, ry: 2, normalScale: 0.65, useRoughness: false })));
  const furMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd6cab8, roughness: 0.95 }));
  const cloakFoldProfile = [
    new THREE.Vector2(0.04, 0.62),
    new THREE.Vector2(0.11, 0.56),
    new THREE.Vector2(0.18, 0.40),
    new THREE.Vector2(0.24, 0.05),
    new THREE.Vector2(0.29, -0.45),
    new THREE.Vector2(0.26, -0.62),
  ];
  const drapedCloakGeo = tracker.geo(new THREE.LatheGeometry(cloakFoldProfile, 12));
  [[-10.5, 2.08], [11.4, 2.08]].forEach(([cx, cy]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, backZ + 0.60);
    const peg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.14, 6)), warmOakMat);
    peg.rotation.x = Math.PI * 0.5;
    peg.position.set(0, 0.60, -0.04);
    const cloak = new THREE.Mesh(drapedCloakGeo, cloakMat);
    cloak.scale.set(0.86, 0.96, 0.34);
    const furCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.052, 8, 14)), furMat);
    furCollar.rotation.x = Math.PI * 0.5;
    furCollar.scale.set(1.05, 0.55, 1.0);
    furCollar.position.set(0, 0.52, 0.01);
    cg.add(peg, cloak, furCollar);
    group.add(cg);
  });

  const bootMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.85 }));
  const soleMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e140d, roughness: 0.92 }));
  [[-10.7, -3.15, 0.18], [-10.42, -3.12, -0.14]].forEach(([bx, bz, ry]) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = ry;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.078, 0.32, 10)), bootMat);
    shaft.position.y = 0.21;
    const vamp = new THREE.Mesh(tracker.geo(new THREE.CapsuleGeometry(0.056, 0.12, 4, 8)), bootMat);
    vamp.rotation.x = Math.PI * 0.5;
    vamp.position.set(0, 0.068, 0.075);
    const sole = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.03, 0.24)), soleMat);
    sole.position.set(0, 0.015, 0.055);
    const furTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.026, 6, 12)), furMat);
    furTop.rotation.x = Math.PI * 0.5;
    furTop.position.y = 0.36;
    bg.add(shaft, vamp, sole, furTop);
    group.add(bg);
  });

  // 左右前景角落铆钉锻铁箍橡木大桶（板缝贴图 + 内凹端盖 + 4 道铆钉铁/铜箍 + 木酒塞，严密贴地零穿墙！）
  const cornerBarrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.39, 0.22),
    new THREE.Vector2(0.41, 0.44),
    new THREE.Vector2(0.39, 0.66),
    new THREE.Vector2(0.33, 0.85),
    new THREE.Vector2(0.30, 0.87),
    new THREE.Vector2(0.29, 0.835),
    new THREE.Vector2(0.002, 0.835),
  ];
  const cornerBarrelGeo = tracker.geo(new THREE.LatheGeometry(cornerBarrelProfile, 22));
  [-14.30, 14.30].forEach((kx, bi) => {
    const bGrp = new THREE.Group();
    bGrp.name = `northwind_corner_barrel_${bi === 0 ? 'left' : 'right'}`;
    bGrp.position.set(kx, 0, 2.50);
    const barrel = new THREE.Mesh(cornerBarrelGeo, oakBarrelMat);
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    bGrp.add(barrel);
    [[0.12, 0.362], [0.32, 0.406], [0.56, 0.406], [0.76, 0.362]].forEach(([hy, hr], hi) => {
      const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hr, 0.015, 6, 22)), (hi === 1 || hi === 2) ? copperMat : ironMat);
      hoop.rotation.x = Math.PI * 0.5;
      hoop.position.y = hy;
      bGrp.add(hoop);
      for (let rv = 0; rv < 8; rv++) {
        const ra = (rv / 8) * Math.PI * 2 + hi * 0.35;
        const riv = new THREE.Mesh(barrelRivetGeo, goldMat);
        riv.position.set(Math.cos(ra) * (hr + 0.012), hy, Math.sin(ra) * (hr + 0.012));
        bGrp.add(riv);
      }
    });
    const topBung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.022, 0.036, 8)), corkMat);
    topBung.position.set(0.10 * (bi === 0 ? 1 : -1), 0.848, 0.08);
    bGrp.add(topBung);
    group.add(bGrp);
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
    const sy = 0.65 + i * 0.85;
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.12, 1.68)), ironMat);
    strap.position.set(0.09, sy, 0);
    southDoor.add(strap);
    [-0.64, -0.22, 0.22, 0.64].forEach((rz) => {
      const rvt = new THREE.Mesh(barrelRivetGeo, goldMat);
      rvt.position.set(0.215, sy, rz);
      southDoor.add(rvt);
    });
  }
  const sRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 6, 12)), goldMat);
  sRing.rotation.y = Math.PI * 0.5;
  sRing.position.set(0.22, 1.38, 0.56);
  // 南门锻铁悬挑灯架 + 吊链 + 灯盖底座承托 sLanternOrb（锚入门框 x=0.14 伸出至 x=0.42，彻底消除 11cm 浮空！）
  const sLanternMount = new THREE.Group();
  const sWallPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.34, 0.14)), ironMat);
  sWallPlate.position.set(0.155, 3.08, 0);
  const sArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.036, 0.036)), ironMat);
  sArm.position.set(0.30, 3.22, 0);
  const sBrace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6)), ironMat);
  sBrace.position.set(0.25, 3.11, 0);
  sBrace.rotation.z = -0.82;
  const sChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 6)), ironMat);
  sChain.position.set(0.42, 3.175, 0);
  const sRingHook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.008, 6, 10)), goldMat);
  sRingHook.position.set(0.42, 3.14, 0);
  const sCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.11, 6)), ironMat);
  sCap.position.set(0.42, 3.11, 0);
  const sBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.05, 0.06, 6)), ironMat);
  sBase.position.set(0.42, 2.86, 0);
  sLanternMount.add(sWallPlate, sArm, sBrace, sChain, sRingHook, sCap, sBase);

  const sLanternOrb = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.135, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe49e }))
  );
  sLanternOrb.position.set(0.42, 2.985, 0);
  const sLanternHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcb74,
    transparent: true,
    opacity: 0.40,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  sLanternHalo.position.set(0.42, 2.985, 0);
  sLanternHalo.scale.set(1.60, 1.60, 1);
  // 遵循全域零门牌规范：已移除三处出口侧门门牌及背板，完整保留门体、灯笼与传送门
  southDoor.add(sFrame, sLeaf, sRing, sLanternMount, sLanternOrb, sLanternHalo);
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
  const hillHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x86efac,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  hillHalo.position.set(0, 2.08, 0.36);
  hillHalo.scale.set(2.1, 2.1, 1);
  hillDoor.add(hFrame, hLeaf, hGlass, hillHalo);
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

  const frontDoorLight = new THREE.PointLight(0x60a5fa, 2.1, 10, 1.6);
  frontDoorLight.position.set(-1.1, 1.8, 0);
  frontDoor.add(frontDoorLight);
  group.add(frontDoor);

  /* ==========================================================================
   * 阶段 3 · 高质量化：3 套物理感零垃圾粒子系统（纤细近裁淡出壁炉火星 / 细长卷曲白雾烟缕 / 窗隙暴雪）
   * ========================================================================== */

  const EMBER_CNT = 48;
  const EMBER_MIN_X = -1.28;
  const EMBER_MAX_X = 0.16;
  const EMBER_MIN_Y = 0.46;
  const EMBER_MAX_Y = 1.82;
  const EMBER_MIN_Z = -3.28;
  const EMBER_MAX_Z = -2.36;
  const emberPos = new Float32Array(EMBER_CNT * 3);
  const emberScale = new Float32Array(EMBER_CNT);
  const emberPhase = new Float32Array(EMBER_CNT);
  const emberMeta = [];
  for (let i = 0; i < EMBER_CNT; i++) {
    const ex = THREE.MathUtils.clamp(hearthX + (Math.random() - 0.5) * 1.05, EMBER_MIN_X + 0.08, EMBER_MAX_X - 0.08);
    const ey = EMBER_MIN_Y + Math.random() * (EMBER_MAX_Y - EMBER_MIN_Y);
    const ez = THREE.MathUtils.clamp(hearthZ + 0.02 + Math.random() * 0.56, EMBER_MIN_Z + 0.04, EMBER_MAX_Z - 0.08);
    emberMeta.push({
      x: ex,
      y: ey,
      z: ez,
      vy: 0.36 + Math.random() * 0.58,
      phase: Math.random() * Math.PI * 2,
      drift: 0.08 + Math.random() * 0.12,
    });
    emberPos[i * 3] = ex;
    emberPos[i * 3 + 1] = ey;
    emberPos[i * 3 + 2] = ez;
    emberScale[i] = 0.45 + Math.random() * 0.65;
    emberPhase[i] = emberMeta[i].phase;
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  emberGeo.setAttribute('aScale', new THREE.BufferAttribute(emberScale, 1));
  emberGeo.setAttribute('aPhase', new THREE.BufferAttribute(emberPhase, 1));
  // 全场景唯一壁炉洞口细碎余烬着色器：活动范围死锁于壁炉洞口及炉前 0.6m（x∈[-1.3,+0.2], y∈[0.45,1.85], z∈[-3.3,-2.3]），
  // 像素硬上限严格钳制 gl_PointSize <= 5.2px + 近相机平滑淡出，确保 0 颗大橙球！
  const emberMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 1.0 },
      uOpacity: { value: 0.72 },
    },
    vertexShader: /* glsl */ `
      attribute float aScale;
      attribute float aPhase;
      uniform float uTime;
      uniform float uBoost;
      varying float vNearFade;
      varying float vFlicker;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float camDist = max(0.2, -mvPos.z);
        vNearFade = smoothstep(3.8, 7.2, camDist);
        vFlicker = 0.65 + 0.35 * sin(uTime * 11.5 + aPhase * 3.0);
        float rawPx = aScale * uBoost * (20.0 / camDist);
        gl_PointSize = clamp(rawPx, 1.2, 5.2);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vNearFade;
      varying float vFlicker;
      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 6.0);
        vec3 col = mix(vec3(0.95, 0.36, 0.08), vec3(1.0, 0.74, 0.36), core);
        float alpha = core * uOpacity * vNearFade * vFlicker;
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.name = 'northwind_hearth_ember_sparks';
  emberPoints.userData.hearthEmberCloud = true;
  emberPoints.userData.maxPointSizePx = 5.2;
  group.add(emberPoints);

  // 吧台热红酒铜锅与热红酒杯上方丝缕状轻盈渐隐烟雾（GLSL 程序化卷曲细烟缕，彻底告别硬边圆球/白片，高度严控 <= 2.62m 绝不遮挡招牌！）
  const barSteamGroup = new THREE.Group();
  barSteamGroup.name = 'northwind_bar_wispy_steam';
  const barSteamEntries = [];
  const barWispSpecs = [
    // 敞口红铜炖锅上方 5 缕交错扭曲轻盈主烟缕（同步下移 -0.13m 贴合校准后吧台铜锅口！）
    { x: 5.78, y: 1.63, z: -1.62, w: 0.56, h: 0.80, ry: 0.0, op: 0.23, seed: 0.4, fromWine: false },
    { x: 5.78, y: 1.63, z: -1.62, w: 0.52, h: 0.76, ry: Math.PI * 0.36, op: 0.20, seed: 2.1, fromWine: false },
    { x: 5.78, y: 1.63, z: -1.62, w: 0.48, h: 0.72, ry: Math.PI * 0.72, op: 0.19, seed: 4.3, fromWine: false },
    { x: 5.66, y: 1.63, z: -1.56, w: 0.36, h: 0.66, ry: 0.55, op: 0.17, seed: 6.2, fromWine: false },
    { x: 5.90, y: 1.63, z: -1.68, w: 0.36, h: 0.68, ry: -0.48, op: 0.17, seed: 8.5, fromWine: false },
    // 4 只热红酒杯上方各 2 缕交错纤细酒香烟缕（同步下移 -0.13m）
    { x: 7.06, y: 1.23, z: -1.46, w: 0.24, h: 0.52, ry: 0.15, op: 0.19, seed: 10.2, fromWine: true },
    { x: 7.06, y: 1.23, z: -1.46, w: 0.22, h: 0.48, ry: 1.65, op: 0.16, seed: 11.8, fromWine: true },
    { x: 7.34, y: 1.25, z: -1.65, w: 0.24, h: 0.50, ry: 0.45, op: 0.18, seed: 13.4, fromWine: true },
    { x: 7.34, y: 1.25, z: -1.65, w: 0.22, h: 0.46, ry: 1.95, op: 0.15, seed: 15.1, fromWine: true },
    { x: 7.70, y: 1.21, z: -1.42, w: 0.22, h: 0.48, ry: -0.25, op: 0.17, seed: 16.9, fromWine: true },
    { x: 7.98, y: 1.25, z: -1.62, w: 0.24, h: 0.54, ry: 0.62, op: 0.18, seed: 18.7, fromWine: true },
  ];
  for (let i = 0; i < barWispSpecs.length; i++) {
    const ws = barWispSpecs[i];
    const geo = tracker.geo(new THREE.PlaneGeometry(ws.w, ws.h, 4, 12));
    geo.translate(0, ws.h * 0.5, 0);
    const mat = createWispySteamShaderMat(THREE, tracker, {
      seed: ws.seed,
      color: 0xfff3e0,
      opacity: ws.op,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(ws.x, ws.y, ws.z);
    mesh.rotation.y = ws.ry;
    mesh.renderOrder = 3;
    barSteamGroup.add(mesh);
    barSteamEntries.push({ mat, baseOp: ws.op, fromWine: ws.fromWine });
  }
  group.add(barSteamGroup);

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
  gustPoints.visible = false;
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

  // 默认出生态出口光环柔和收敛（远离时隐退，走近 < 4.8m 时柔和浮现）
  for (let i = 0; i < markers.length; i++) {
    const pm = markers[i];
    if (pm?.group) pm.group.visible = false;
    if (pm?.ring?.material?.uniforms?.uOpacity) pm.ring.material.uniforms.uOpacity.value = 0;
  }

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

  // 室内交互地环严格默认隐退（仅主角极近距离 < 1.3m 时柔和显现极微弱暖金微晕，彻底消灭出生态/props 刺眼发光大环！）
  const INTERACT_RING_PROX_DIST = 1.3;
  const interMarkers = [];
  const registerInteractable = (cfg) => {
    const fm = H.createFloorMarker(tracker, {
      color: 0xe6be72,
      radius: 0.42,
      isPortal: false,
      opacity: 0.0,
    });
    fm.group.name = `northwind_interact_marker_${cfg.id}`;
    fm.group.position.set(cfg.x, 0, cfg.z);
    fm.group.visible = false;
    if (fm.ring?.material?.uniforms?.uOpacity) {
      fm.ring.material.uniforms.uOpacity.value = 0.0;
    }
    group.add(fm.group);
    interMarkers.push({ marker: fm, x: cfg.x, z: cfg.z });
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
        actCtx.triggerAtmospherePulse({ color: 0xff9234, intensity: 4.2, x: -0.6, y: 2.3, z: -1.8 });
        fireplace.stoke(1.45);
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

    const heatBoost = 1.0 + state.hearthHeat * 0.42 + state.hearthSurge * 0.28;
    const flick = 0.92 + 0.08 * Math.sin(elapsed * 12.1) + 0.04 * Math.cos(elapsed * 19.3);
    emberBedMat.emissiveIntensity = Math.min(1.25, (0.78 + state.hearthHeat * 0.34 + state.hearthSurge * 0.16) * flick);
    stoveEmberCoalMat.emissiveIntensity = Math.min(0.92, (0.64 + state.wineBoost * 0.22) * flick);
    for (let i = 0; i < stoveFlameMats.length; i++) {
      stoveFlameMats[i].uniforms.uTime.value = elapsed;
      stoveFlameMats[i].uniforms.uBoost.value = Math.min(1.06, (0.86 + 0.08 * Math.sin(elapsed * 8.6 + i * 1.9) + state.wineBoost * 0.14));
    }
    hearthGlowMat.uniforms.uTime.value = elapsed;
    hearthGlowMat.uniforms.uIntensity.value = Math.min(0.42, (0.20 + state.hearthHeat * 0.14 + state.hearthSurge * 0.10) * flick);
    hearthWarmFill.intensity = Math.min(4.6, (3.0 + state.hearthHeat * 0.95 + state.hearthSurge * 0.65) * flick);
    hearthFloorGlowMat.opacity = Math.min(0.28, 0.16 * heatBoost * flick);
    hearthFloorGlow.scale.setScalar(0.94 + state.hearthHeat * 0.16 + 0.03 * Math.sin(elapsed * 9.6));
    kettleSteamMat.uniforms.uTime.value = elapsed;
    kettleSteamMat.uniforms.uOpacity.value = Math.min(0.26, 0.14 + state.hearthHeat * 0.10);
    kettleSteamMat.uniforms.uSpeed.value = 0.92 + state.hearthHeat * 0.35;
    barLight.intensity = 2.2 + state.wineBoost * 0.85 + state.hearthHeat * 0.32;

    // 3b. 主角希尔维亚双靴独立接触 AO + 极柔和外围环境落地软影实时追踪
    const playerX = (typeof env?.playerX === 'number' && Number.isFinite(env.playerX)) ? env.playerX : spawns.default[0];
    const playerZ = (typeof env?.playerZ === 'number' && Number.isFinite(env.playerZ)) ? env.playerZ : spawns.default[1];
    const onCarpet = playerX >= -4.02 && playerX <= 2.82 && playerZ >= -1.42 && playerZ <= 2.12;
    sylviaContactShadow.position.set(playerX, onCarpet ? carpetTopY + 0.004 : 0.012, playerZ);
    const dxHearth = playerX - hearthX;
    const dzHearth = playerZ - hearthZ;
    const hearthDist = Math.max(0.6, Math.hypot(dxHearth, dzHearth));
    sylviaBacklitPivot.rotation.y = Math.atan2(dxHearth, dzHearth);
    const castStretch = Math.min(1.16, Math.max(0.90, 1.08 - hearthDist * 0.025)) * (0.98 + 0.02 * flick);
    sylviaBacklitCast.scale.set(1.0, 1.0, castStretch);
    sylviaBacklitCast.material.opacity = Math.min(0.26, (0.20 + state.hearthHeat * 0.04) * flick);
    const bootAoOp = Math.min(0.76, Math.max(0.68, 0.72 * (0.97 + 0.03 * flick)));
    sylviaBootLeftAo.material.opacity = bootAoOp;
    sylviaBootRightAo.material.opacity = bootAoOp;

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
    for (let i = 0; i < leftWinRig.shafts.length; i++) {
      const sh = leftWinRig.shafts[i];
      const op = Math.min(0.085, Math.max(0.055, sh.baseOpacity + gustActive * 0.012 + lightning * 0.010));
      sh.setState(winShaftCol, op, elapsed + i * 1.5);
    }
    for (let i = 0; i < rightWinRig.shafts.length; i++) {
      const sh = rightWinRig.shafts[i];
      const op = Math.min(0.085, Math.max(0.055, sh.baseOpacity + lightning * 0.010));
      sh.setState(winShaftCol, op, elapsed + (i + 2) * 1.5);
    }
    if (leftWinRig.light) leftWinRig.light.intensity = Math.min(3.6, 1.15 + gustActive * 1.6 + lightning * 2.0);
    if (rightWinRig.light) rightWinRig.light.intensity = Math.min(3.4, 1.15 + lightning * 1.8);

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
      mittenPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.10;
    }
    logbookMat.emissiveIntensity = 0.08 + state.mittenFlipT * 0.42;

    // 9. 吧台热红酒流光与丝缕状轻盈渐隐烟雾（GLSL 卷曲细丝，高度严格 <= 2.58m 绝不遮糊上方招牌！）
    const wineGlow = 0.26 + state.wineBoost * 0.44;
    for (let i = 0; i < spicedWineLiquidMats.length; i++) {
      spicedWineLiquidMats[i].emissiveIntensity = Math.min(0.76, wineGlow * (0.92 + 0.08 * Math.sin(elapsed * 5.0 + i)));
    }
    stewSurfaceMat.emissiveIntensity = Math.min(0.48, 0.24 + state.wineBoost * 0.20 + 0.04 * Math.sin(elapsed * 4.2));
    tmpSteamCol.copy(baseSteamCol).lerp(wineSteamCol, state.wineBoost * 0.55);
    const steamSpdMult = 1.0 + state.wineBoost * 0.52;
    for (let i = 0; i < barSteamEntries.length; i++) {
      const be = barSteamEntries[i];
      be.mat.uniforms.uTime.value = elapsed;
      be.mat.uniforms.uSpeed.value = steamSpdMult;
      be.mat.uniforms.uColor.value.copy(be.fromWine ? tmpSteamCol : baseSteamCol);
      be.mat.uniforms.uOpacity.value = Math.min(0.32, be.baseOp * (1.0 + state.wineBoost * 0.48));
    }

    // 10. 全场景唯一壁炉洞口细碎火星粒子（严格死锁 x∈[-1.3,+0.2], y∈[0.45,1.85], z∈[-3.3,-2.3] + 5.2px 上限与近裁淡出）
    const eArr = emberGeo.attributes.position.array;
    const emberSpd = 1.0 + state.hearthSurge * 1.25 + state.hearthHeat * 0.35;
    emberMat.uniforms.uTime.value = elapsed;
    emberMat.uniforms.uBoost.value = Math.min(1.16, 0.88 + state.hearthSurge * 0.18 + state.hearthHeat * 0.10);
    emberMat.uniforms.uOpacity.value = Math.min(0.80, 0.62 + state.hearthSurge * 0.16);
    for (let i = 0; i < EMBER_CNT; i++) {
      const em = emberMeta[i];
      em.y += em.vy * emberSpd * safeDt;
      if (em.y > EMBER_MAX_Y) {
        em.y = EMBER_MIN_Y + Math.random() * 0.22;
        em.x = THREE.MathUtils.clamp(hearthX + (Math.random() - 0.5) * (0.96 + state.hearthSurge * 0.14), EMBER_MIN_X + 0.08, EMBER_MAX_X - 0.08);
        em.z = THREE.MathUtils.clamp(hearthZ + 0.02 + Math.random() * 0.52, EMBER_MIN_Z + 0.04, EMBER_MAX_Z - 0.08);
      }
      const spiralX = Math.sin(elapsed * 3.1 + em.phase + em.y * 1.8) * em.drift * (0.42 + state.hearthSurge * 0.20);
      const spiralZ = Math.cos(elapsed * 2.4 + em.phase) * 0.05;
      eArr[i * 3] = THREE.MathUtils.clamp(em.x + spiralX, EMBER_MIN_X, EMBER_MAX_X);
      eArr[i * 3 + 1] = THREE.MathUtils.clamp(em.y, EMBER_MIN_Y, EMBER_MAX_Y);
      eArr[i * 3 + 2] = THREE.MathUtils.clamp(em.z + spiralZ, EMBER_MIN_Z, EMBER_MAX_Z);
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

    // 12. 驱动所有权威出口光环（远距及出生点隐退，极近门 < 2.2m 柔和微现）与 5 处室内地面微交互光环（严格 < 1.3m 极近触发微晕！）
    for (let i = 0; i < markers.length; i++) {
      const pm = markers[i];
      const pDef = portals[i];
      if (!pm || !pm.group || !pDef) continue;
      const d = Math.hypot(playerX - pDef.x, playerZ - pDef.z);
      if (d < 2.2) {
        const prox = Math.pow(1.0 - d / 2.2, 1.45);
        pm.group.visible = prox > 0.02;
        pm.update(elapsed);
        if (pm.ring?.material?.uniforms?.uOpacity) {
          pm.ring.material.uniforms.uOpacity.value = prox * (0.16 + 0.02 * Math.sin(elapsed * 2.2));
        }
      } else {
        pm.group.visible = false;
        if (pm.ring?.material?.uniforms?.uOpacity) pm.ring.material.uniforms.uOpacity.value = 0;
      }
    }
    for (let i = 0; i < interMarkers.length; i++) {
      const entry = interMarkers[i];
      const mk = entry.marker;
      if (!mk || !mk.group) continue;
      const d = Math.hypot(playerX - entry.x, playerZ - entry.z);
      if (d < INTERACT_RING_PROX_DIST) {
        const prox = Math.pow(1.0 - d / INTERACT_RING_PROX_DIST, 1.45);
        mk.group.visible = prox > 0.015;
        mk.update(elapsed);
        if (mk.ring?.material?.uniforms?.uOpacity) {
          mk.ring.material.uniforms.uOpacity.value = prox * (0.14 + 0.02 * Math.sin(elapsed * 2.4));
        }
      } else {
        mk.group.visible = false;
        if (mk.ring?.material?.uniforms?.uOpacity) mk.ring.material.uniforms.uOpacity.value = 0;
      }
    }
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      if (group.parent) group.parent.remove(group);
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

      // 1a. 临时隐藏原纯色远景背景平面 (42x18 / 38x16 at z < -12)
      if (
        obj.name === 'northwind_base_ext_backdrop' ||
        (
          gType === 'PlaneGeometry' &&
          (params.width || 0) >= 36 && (params.width || 0) <= 46 &&
          (params.height || 0) >= 15 && (params.height || 0) <= 21 &&
          tmpWorld.z < -12.0
        )
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1b. 临时隐藏原窗外连续山脊网格 (42x12 at z ≈ -12.2) 与旧版四棱锥山脊，避免遮挡 northwind_tavern_far.webp
      if (
        obj.name === 'northwind_base_ext_ridge' ||
        (
          gType === 'PlaneGeometry' &&
          (params.width || 0) >= 38 && (params.width || 0) <= 46 &&
          (params.height || 0) >= 10 && (params.height || 0) <= 14 &&
          tmpWorld.z < -9.5
        ) ||
        (
          gType === 'ConeGeometry' &&
          (params.radialSegments || 0) === 4 &&
          tmpWorld.z < -10.0
        )
      ) {
        hideTemporarily(obj);
        return;
      }

      // 1b2. 临时隐藏原窗外基础雪坡面 (36x9 at z ≈ -7.8)，交由 far.js 统一管理窗外远景地平线
      if (
        obj.name === 'northwind_base_ext_snow_slope' ||
        (
          gType === 'PlaneGeometry' &&
          (params.width || 0) >= 32 && (params.width || 0) <= 40 &&
          (params.height || 0) >= 7 && (params.height || 0) <= 11 &&
          tmpWorld.z < -6.0
        )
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
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0x528bc0),
    emissiveIntensity: 0.16,
    roughness: 0.72,
    metalness: 0.02,
  }));
  const icicleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4eeff,
    emissive: new THREE.Color(0x6fb8e8),
    emissiveIntensity: 0.18,
    roughness: 0.22,
    metalness: 0.08,
    transparent: true,
    opacity: 0.76,
  }));
  const outerGrilleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c3542,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughness: 0.44,
    metalness: 0.78,
  }));

  /** 构建风吹形成的自然非对称结霜雪檐几何（彻底替换对称棉花球 SphereGeometry！） */
  function buildAsymmetricSnowCorniceGeo(spanW, isLeftWin) {
    const geo = new THREE.BoxGeometry(spanW, 0.12, 0.26, 28, 4, 4);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cCrest = new THREE.Color(0xf7fbff);
    const cShade = new THREE.Color(0xcce4f8);
    const cTmp = new THREE.Color();
    const seedPhase = isLeftWin ? 0.65 : 2.85;
    for (let vi = 0; vi < pos.count; vi++) {
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);
      const u = Math.max(0, Math.min(1, (vx / spanW) + 0.5)); // 严格钳位 [0, 1] 防 Float32 精度越界导致 Math.pow NaN
      // 非对称风积雪轮廓：迎风角厚实堆叠，背风侧自然滑落低伏，叠加不规则风蚀波脊
      const windPile = isLeftWin
        ? (0.35 + 1.15 * Math.pow(Math.max(0, 1.0 - u), 1.55) + 0.48 * Math.exp(-Math.pow((u - 0.76) / 0.14, 2)))
        : (0.28 + 1.08 * Math.pow(u, 1.48) + 0.42 * Math.exp(-Math.pow((u - 0.22) / 0.16, 2)));
      const edgeTaper = Math.max(0, Math.sin(u * Math.PI));
      const ripple = 0.16 * Math.sin(u * Math.PI * 5.2 + seedPhase) + 0.09 * Math.cos(u * Math.PI * 9.5 - seedPhase);
      const topHeight = Math.max(0.012, (0.045 + 0.075 * windPile + ripple * 0.035) * (0.25 + 0.75 * Math.pow(edgeTaper, 0.45)));
      const zFrac = (vz / 0.26) + 0.5; // 0 back .. 1 front
      const yNorm = (vy / 0.12) + 0.5; // 0 bottom .. 1 top
      const shapedY = yNorm > 0.5
        ? (-0.06 + topHeight * (0.65 + 0.35 * Math.sin(zFrac * Math.PI)))
        : (-0.06 + (yNorm * 0.04) - (zFrac > 0.7 ? 0.015 * Math.sin(u * Math.PI * 7.0 + seedPhase) : 0));
      const overhangZ = vz + (yNorm > 0.5 ? 0.032 * windPile * (zFrac - 0.4) : 0);
      pos.setXYZ(vi, vx, shapedY, overhangZ);

      const shadeF = Math.max(0, Math.min(1, yNorm * 0.72 + (1.0 - zFrac) * 0.18 + 0.12));
      cTmp.copy(cShade).lerp(cCrest, shadeF);
      cols[vi * 3] = cTmp.r;
      cols[vi * 3 + 1] = cTmp.g;
      cols[vi * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  for (let i = 0; i < TAVERN_WINDOWS.length; i++) {
    const win = TAVERN_WINDOWS[i];
    const wg = new THREE.Group();
    wg.position.set(win.x, win.y, BACK_WALL_Z);

    // 外墙深石窗套四壁（严格阶梯错开 X/Y/Z，与自身转角及基础场景室内石窗龛零共面 Z-fighting！）
    const sideDepth = 0.22;
    const sideZ = -0.54;
    const headDepth = 0.24;
    const headZ = -0.53;
    const sideGeo = tracker.geo(new THREE.BoxGeometry(0.16, win.h - 0.02, sideDepth));
    const topBotGeo = tracker.geo(new THREE.BoxGeometry(win.w + 0.36, 0.14, headDepth));

    const rLeft = new THREE.Mesh(sideGeo, revealStoneMat);
    rLeft.position.set(-win.w * 0.5 - 0.07, 0, sideZ);
    const rRight = new THREE.Mesh(sideGeo, revealStoneMat);
    rRight.position.set(win.w * 0.5 + 0.07, 0, sideZ);
    const rTop = new THREE.Mesh(topBotGeo, revealStoneMat);
    rTop.position.set(0, win.h * 0.5 + 0.07, headZ);
    const rBot = new THREE.Mesh(topBotGeo, revealStoneMat);
    rBot.position.set(0, -win.h * 0.5 - 0.07, headZ);

    // 外挑阶梯石窗台 + 自然非对称结霜雪檐 + 零星参差细冰凌（彻底告别 4 坨对称棉花球！）
    const outerSill = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(win.w + 0.44, 0.14, 0.34)),
      revealStoneMat
    );
    outerSill.position.set(0, -win.h * 0.5 - 0.215, -0.57);

    const snowCornice = new THREE.Mesh(
      buildAsymmetricSnowCorniceGeo(win.w * 0.96, i === 0),
      snowLedgeMat
    );
    snowCornice.position.set(0, -win.h * 0.5 + 0.02, -0.54);

    // 窗台外沿非对称参差晶莹小冰凌
    const icicleSpecs = i === 0
      ? [[-1.18, 0.16], [-0.94, 0.22], [-0.62, 0.12], [0.46, 0.14], [0.92, 0.19]]
      : [[-0.86, 0.14], [-0.34, 0.11], [0.58, 0.18], [0.88, 0.24], [1.14, 0.15]];
    for (let k = 0; k < icicleSpecs.length; k++) {
      const [ix, ilen] = icicleSpecs[k];
      const icicle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.018, ilen, 5)), icicleMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(ix, -win.h * 0.5 - 0.28 - ilen * 0.45, -0.70);
      wg.add(icicle);
    }

    // 外窗框四角锻铁角铁卷饰（严格贴边，中央视野 100% 通透）
    const cornerGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.055, 0.055));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
      const cBar = new THREE.Mesh(cornerGeo, outerGrilleMat);
      cBar.position.set(sx * (win.w * 0.5 - 0.12), sy * (win.h * 0.5 - 0.08), -0.44);
      wg.add(cBar);
    });

    wg.add(rLeft, rRight, rTop, rBot, outerSill, snowCornice);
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

  // 4a. 窗外雪坡地平线（严格限定 z ∈ [-15.2, -5.2]，稳托窗外雪松，不遮窗中景、绝不穿墙）
  const extSnowSlope = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(46, 10, 16, 4)),
    snowGroundMat
  );
  extSnowSlope.rotation.x = -Math.PI * 0.5 + 0.04;
  extSnowSlope.position.set(0, 0.14, -10.2);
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
      count: Math.round((i === 0 ? 30 : 22) * snowScale),
      width: i === 0 ? 2.5 : 1.9,
      height: i === 0 ? 3.0 : 2.5,
      depth: i === 0 ? 1.8 : 1.4,
      colors: [0xbae6fd, 0xe0f2fe, 0x93c5fd, 0xf0f9ff],
      size: 7.2,
      opacity: 0.30,
      speed: 0.24,
      seed: 910 + i * 37,
    });
    if (i === 0) {
      mote.position.set(win.x + 0.28, 2.32, -2.35);
      mote.rotation.set(-0.42, 0, -win.az);
    } else {
      // 右窗光尘随右窗柔化丁达尔光束顺风向右侧楼梯通道收束，严避吧台区域！
      mote.position.set(win.x + 0.50, 2.62, -2.62);
      mote.rotation.set(-0.36, 0, 0.16);
    }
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
      backdrop.material.emissiveIntensity = Math.min(
        1.22,
        0.64 + sun * 0.24 + dusk * 0.18 + night * 0.20 + lightning * 0.55
      );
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
    if (group.parent) group.parent.remove(group);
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

  // 可逆隐藏原场景入口旧湿斑，交由 near.js 高精倒影融雪滩统一渲染，dispose() 100% 复原
  const restorers = [];
  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);
      if (
        obj.name === 'northwind_base_entrance_puddle' ||
        (
          gType === 'PlaneGeometry' &&
          Math.abs((params.width || 0) - 2.1) < 0.08 &&
          Math.abs((params.height || 0) - 1.5) < 0.08 &&
          tmpWorld.y < 0.06 &&
          Math.abs(tmpWorld.x) > 12.0
        )
      ) {
        hideTemporarily(obj);
      }
    });
  }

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

  const ashlarPbr = worldTex && typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('ashlar') : null;
  const plinthColorMap = cloneRepeatMap(worldTex && typeof worldTex.stoneWall === 'function' ? worldTex.stoneWall('porcelain') : null, 1.5, 1.5);
  const plinthNormalMap = cloneRepeatMap(ashlarPbr ? ashlarPbr.normalMap : null, 1.5, 1.5);
  const plinthRoughMap = cloneRepeatMap((ashlarPbr && ashlarPbr.roughnessMap) || ashlarRough, 1.5, 1.5);

  /** 安全构建柔和暖琥珀渐变灯罩玻璃纹理（杜绝高亮过曝为纯白 #FFFFFF） */
  function createWarmAmberGlassTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, '#b55616');
    grad.addColorStop(0.32, '#e28926');
    grad.addColorStop(0.58, '#f8be56');
    grad.addColorStop(0.84, '#df7e20');
    grad.addColorStop(1.0, '#9e4712');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    // 细微手工吹制玻璃气泡与垂直磨砂纹
    g.strokeStyle = 'rgba(255, 226, 160, 0.14)';
    g.lineWidth = 2;
    for (let x = 8; x < 128; x += 16) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 128);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const amberGlassTex = createWarmAmberGlassTex();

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
      color: 0xa6adb8,
      ...(plinthColorMap ? { map: plinthColorMap } : {}),
      ...(plinthNormalMap
        ? { normalMap: plinthNormalMap, normalScale: new THREE.Vector2(1.05, 1.05) }
        : { bumpMap: ashlarBump, bumpScale: 0.045 }),
      ...(plinthRoughMap ? { roughnessMap: plinthRoughMap } : {}),
      emissive: new THREE.Color(0x1c2028),
      emissiveIntensity: 0.14,
      roughness: 0.80,
      metalness: 0.05,
    })),
    plinthTrimStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8d95a3,
      ...(plinthNormalMap
        ? { normalMap: plinthNormalMap, normalScale: new THREE.Vector2(0.85, 0.85) }
        : { bumpMap: ashlarBump, bumpScale: 0.035 }),
      roughness: 0.74,
      metalness: 0.06,
    })),
    hearthSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x625b55,
      emissive: new THREE.Color(0x22140a),
      emissiveIntensity: 0.09,
      bumpMap: cloneRepeatMap(ashlarBump, 3, 2),
      bumpScale: 0.032,
      roughnessMap: cloneRepeatMap(ashlarRough, 3, 2),
      roughness: 0.90,
      metalness: 0.02,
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
      color: 0xffd28a,
      ...(amberGlassTex ? { map: amberGlassTex, emissiveMap: amberGlassTex } : {}),
      emissive: new THREE.Color(0xe68422),
      emissiveIntensity: 0.92,
      roughness: 0.24,
      metalness: 0.04,
      transparent: true,
      opacity: 0.90,
    })),
    wickFlame: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf78 })),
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
  //    柱位 x = -14.8, -7.4, +7.4, +14.8（中央主跨扩宽至 14.8m，完整露出左侧狩猎油画与右侧整排长吧台！）
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'northwind_near_foreground_timber_arcade';
  group.add(fgGroup);

  const fgPierXs = [-14.8, -7.4, 7.4, 14.8];

  // 倒角八边形粗石柱础截面（告别平直素灰方块！）
  function makeChamferedRectGeo(w, d, h, ch = 0.075) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + ch, -hd);
    sh.lineTo(hw - ch, -hd);
    sh.lineTo(hw, -hd + ch);
    sh.lineTo(hw, hd - ch);
    sh.lineTo(hw - ch, hd);
    sh.lineTo(-hw + ch, hd);
    sh.lineTo(-hw, hd - ch);
    sh.lineTo(-hw, -hd + ch);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: h,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 2,
    });
    g.rotateX(-Math.PI * 0.5);
    return tracker.geo(g);
  }
  const stoneFootingGeo = makeChamferedRectGeo(0.80, 0.84, 0.12, 0.08);
  const stonePlinthGeo = makeChamferedRectGeo(0.64, 0.68, 0.56, 0.075);
  const stoneCapGeo = makeChamferedRectGeo(0.76, 0.80, 0.09, 0.08);
  const stoneNeckGeo = makeChamferedRectGeo(0.56, 0.60, 0.07, 0.06);
  const postCoreGeo = tracker.geo(new THREE.BoxGeometry(0.42, 5.55, 0.46));
  const chamferStripGeo = tracker.geo(new THREE.BoxGeometry(0.08, 5.42, 0.50));
  const postCapitalGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.24, 0.62));
  const ironStrapGeo = tracker.geo(new THREE.BoxGeometry(0.47, 0.11, 0.51));
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.026, 7, 7));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const pier = new THREE.Group();
    pier.position.set(px, 0, frontZ);

    // 三阶倒角粗石柱础 + 石压顶线脚 + 柱颈石环
    const footing = new THREE.Mesh(stoneFootingGeo, mats.plinthTrimStone);
    footing.position.y = 0.02;
    footing.receiveShadow = true;
    const plinth = new THREE.Mesh(stonePlinthGeo, mats.plinthStone);
    plinth.position.y = 0.16;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const cap = new THREE.Mesh(stoneCapGeo, mats.plinthTrimStone);
    cap.position.y = 0.74;
    const neck = new THREE.Mesh(stoneNeckGeo, mats.plinthStone);
    neck.position.y = 0.85;
    pier.add(footing, plinth, cap, neck);

    // 厚重橡木方柱 + 倒角木肋 + 柱头
    const post = new THREE.Mesh(postCoreGeo, mats.fgOak);
    post.position.y = 3.62;
    post.castShadow = true;
    pier.add(post);

    [-0.20, 0.20].forEach((ox) => {
      const strip = new THREE.Mesh(chamferStripGeo, mats.oakTrim);
      strip.position.set(ox, 3.62, 0);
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
    addContactShadow(px, frontZ, 1.44, 1.30, 0.46, { shape: 'rect', y: 0.009 });
  }

  // 构建 3 跨雕花弧形橡木拱梁（ExtrudeGeometry 真实弧底，去除中央下坠黑铁牌，绝不切入烟囱视野！）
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
  }

  // 左翼跨 / 中央大跨（14.8m 宽阔主跨）/ 右翼跨
  buildCarvedOakArchSpan(-14.8, -7.4, 5.74, 5.06, 6.42);
  buildCarvedOakArchSpan(-7.4, 7.4, 5.86, 5.10, 6.48);
  buildCarvedOakArchSpan(7.4, 14.8, 5.74, 5.06, 6.42);

  // 顶部贯通橡木封檐横梁（无缝衔接屋顶高度）
  const crownBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(30.4, 0.24, 0.58)),
    mats.fgOak
  );
  crownBeam.position.set(0, 6.52, frontZ);
  fgGroup.add(crownBeam);

  // 雕花橡木弧形斜撑托木（抬高起拱至 y=4.58，与下方锻铁灯架 100% 分离无穿插）
  function buildKneeBrace(pierX, dirSign) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pierX + dirSign * 0.20, 4.58, frontZ),
      new THREE.Vector3(pierX + dirSign * 0.50, 5.06, frontZ),
      new THREE.Vector3(pierX + dirSign * 1.02, 5.38, frontZ),
    ]);
    const brace = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 12, 0.10, 8, false)),
      mats.fgOak
    );
    fgGroup.add(brace);
  }
  buildKneeBrace(-14.8, 1);
  buildKneeBrace(-7.4, -1);
  buildKneeBrace(-7.4, 1);
  buildKneeBrace(7.4, -1);
  buildKneeBrace(7.4, 1);
  buildKneeBrace(14.8, -1);

  // 前景锻铁卷草悬吊暖灯架（4 盏：主跨左右 ±6.74 低位 y=4.08 严避斜撑，两翼 ±11.1 高处 y=5.22；零 PointLight！）
  const fgLanterns = [];
  const lanternCageGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.115, 0.34, 6));
  const lanternCapGeo = tracker.geo(new THREE.ConeGeometry(0.21, 0.18, 6));
  const lanternBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.05, 0.10, 6));
  const lanternRibGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 5));
  const lanternFlameGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.13, 6));

  function buildHangingIronLantern(x, y, z, bracketDir, phase) {
    const lg = new THREE.Group();
    lg.position.set(x, y, z);

    // 锻铁卷草悬臂（由相邻立柱伸出，位于斜撑下方 24cm+ 零碰撞）
    if (bracketDir !== 0) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-bracketDir * 0.66, 0.30, 0),
        new THREE.Vector3(-bracketDir * 0.36, 0.38, 0),
        new THREE.Vector3(-bracketDir * 0.08, 0.33, 0),
        new THREE.Vector3(0, 0.24, 0),
      ]);
      const arm = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.022, 7, false)),
        mats.forgedIron
      );
      const scrollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-bracketDir * 0.64, 0.04, 0),
        new THREE.Vector3(-bracketDir * 0.42, 0.14, 0),
        new THREE.Vector3(-bracketDir * 0.32, 0.30, 0),
        new THREE.Vector3(-bracketDir * 0.48, 0.28, 0),
      ]);
      const scroll = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.013, 6, false)),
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

    // 柔和暖琥珀光晕（克制不过曝，零 PointLight）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb347,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.38;
    halo.scale.set(1.75, 1.75, 1);
    pivot.add(halo);

    lg.add(pivot);
    fgGroup.add(lg);
    fgLanterns.push({ pivot, flame, haloMat, halo, phase });
  }

  buildHangingIronLantern(-6.74, 4.08, frontZ, 1, 0.4);
  buildHangingIronLantern(6.74, 4.08, frontZ, -1, 2.1);
  buildHangingIronLantern(-11.1, 5.22, frontZ, 0, 3.6);
  buildHangingIronLantern(11.1, 5.22, frontZ, 0, 5.0);

  // 前景下沿立柱角低矮橡木围栏与精雕铆钉锻铁箍橡木角桶（紧贴 ±7.4 与 ±14.8 柱脚外侧，中央 14.8m 净空！）
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.35, 0.22),
    new THREE.Vector2(0.37, 0.42),
    new THREE.Vector2(0.35, 0.62),
    new THREE.Vector2(0.29, 0.78),
    new THREE.Vector2(0.26, 0.80),
    new THREE.Vector2(0.25, 0.765),
    new THREE.Vector2(0.002, 0.765),
  ];
  const fgBarrelGeo = tracker.geo(new THREE.LatheGeometry(barrelProfile, 20));
  const fgHoopGeo = tracker.geo(new THREE.TorusGeometry(0.356, 0.016, 6, 20));
  fgHoopGeo.rotateX(Math.PI * 0.5);
  const fgRivetGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 5));

  // 4 段低矮橡木角栏杆：以实际立柱中心 fgPierXs = [-14.8, -7.4, 7.4, 14.8] 与 z = frontZ 为基准精算起止坐标，
  // 靠柱端稳固榫入石柱础侧面（半宽 0.342），外端实接落地望柱，中央 14.8m 净空不变！
  const cornerClusterSpecs = [
    { pierX: -7.4, dir: -1 },
    { pierX: 7.4, dir: 1 },
    { pierX: -14.8, dir: 1 },
    { pierX: 14.8, dir: -1 },
  ];
  const cornerRailLen = 1.00; // 从 pierX + dir*0.28（深入石柱础 6.2cm）延至外端望柱中心 pierX + dir*1.28
  const cornerRailTopGeo = tracker.geo(new THREE.BoxGeometry(cornerRailLen, 0.09, 0.14));
  const cornerRailMidGeo = tracker.geo(new THREE.BoxGeometry(cornerRailLen, 0.07, 0.08));
  const cornerEndPostGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.72, 0.14));
  const cornerBalusterGeo = tracker.geo(new THREE.BoxGeometry(0.065, 0.62, 0.065));
  const cornerWallPlateGeo = tracker.geo(new THREE.BoxGeometry(0.04, 0.44, 0.16));

  for (let i = 0; i < cornerClusterSpecs.length; i++) {
    const cs = cornerClusterSpecs[i];
    const railCenterX = cs.pierX + cs.dir * 0.78;
    const cg = new THREE.Group();
    cg.position.set(railCenterX, 0, frontZ);

    // 矮橡木角栏段（沿立柱中心线 z = frontZ，内端实插石柱础、外端实接望柱、中段双竖栏落地）
    const railTop = new THREE.Mesh(cornerRailTopGeo, mats.fgOak);
    railTop.position.set(0, 0.64, 0);
    const railMid = new THREE.Mesh(cornerRailMidGeo, mats.oakTrim);
    railMid.position.set(0, 0.36, 0);
    const balPost = new THREE.Mesh(cornerEndPostGeo, mats.fgOak);
    balPost.position.set(cs.dir * 0.50, 0.36, 0);
    const wallClamp = new THREE.Mesh(cornerWallPlateGeo, mats.forgedIron);
    wallClamp.position.set(-cs.dir * 0.435, 0.50, 0);
    const balA = new THREE.Mesh(cornerBalusterGeo, mats.oakTrim);
    balA.position.set(-cs.dir * 0.14, 0.31, 0);
    const balB = new THREE.Mesh(cornerBalusterGeo, mats.oakTrim);
    balB.position.set(cs.dir * 0.18, 0.31, 0);
    cg.add(railTop, railMid, balPost, wallClamp, balA, balB);

    // 靠栏前侧的弧腹铆钉橡木角桶（LatheGeometry + 三道铆钉铁/铜箍，严密贴地 y=0、离立柱石础与角栏均留 >= 7cm 净空零穿模！）
    const bLocalX = cs.dir * 0.10;
    const bLocalZ = 0.48;
    const barrel = new THREE.Mesh(fgBarrelGeo, mats.warmOakCarved);
    barrel.position.set(bLocalX, 0, bLocalZ);
    barrel.scale.setScalar(0.92);
    cg.add(barrel);
    [[0.16, 0.88, mats.forgedIron], [0.38, 0.96, mats.champagneGold], [0.58, 0.89, mats.forgedIron]].forEach(([hy, hs, hm], hi) => {
      const hp = new THREE.Mesh(fgHoopGeo, hm);
      hp.position.set(bLocalX, hy, bLocalZ);
      hp.scale.setScalar(hs);
      cg.add(hp);
      const hr = 0.356 * hs + 0.012;
      for (let rv = 0; rv < 6; rv++) {
        const ra = (rv / 6) * Math.PI * 2 + hi * 0.5;
        const rvt = new THREE.Mesh(fgRivetGeo, mats.champagneGold);
        rvt.position.set(bLocalX + Math.cos(ra) * hr, hy, bLocalZ + Math.sin(ra) * hr);
        cg.add(rvt);
      }
    });

    fgGroup.add(cg);
    addContactShadow(railCenterX + bLocalX, frontZ + bLocalZ, 0.96, 0.96, 0.44, { shape: 'oval', y: 0.009 });
    addContactShadow(railCenterX + cs.dir * 0.05, frontZ, 1.18, 0.36, 0.34, { shape: 'rect', y: 0.008 });
  }

  // =========================================================================
  // 2. R3 中景细节精修：壁炉防火压边石板、窗台下木托架、护墙嵌板、二层回廊纹章挂旗
  //    （移除与主场景壁炉石拱、双窗石拱、雕花吧台正立面重叠的冲突叠层，保持唯一干净轮廓！）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'northwind_near_midground_architecture';
  group.add(midGroup);

  // 2a. 壁炉口前弧边石板防火 hearth 压边（前沿严格收束于 z <= -1.48，与深红金边地毯保留 10cm 干净木地板间距！）
  const hearthApronShape = new THREE.Shape();
  hearthApronShape.moveTo(-2.26, 0);
  hearthApronShape.lineTo(2.26, 0);
  hearthApronShape.quadraticCurveTo(2.26, 0.58, 1.78, 0.72);
  hearthApronShape.lineTo(-1.78, 0.72);
  hearthApronShape.quadraticCurveTo(-2.26, 0.58, -2.26, 0);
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

  // 灰石地台外缘紧贴木地板的深暗 AO 暗缝（消除灰石地台漂浮接缝感）
  const apronAoGeo = tracker.geo(new THREE.ShapeGeometry(hearthApronShape, 18));
  apronAoGeo.rotateX(Math.PI * 0.5);
  const apronAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x0c0705,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const hearthApronAoSeam = new THREE.Mesh(apronAoGeo, apronAoMat);
  hearthApronAoSeam.scale.set(1.035, 1.0, 1.09);
  hearthApronAoSeam.position.set(-0.6, 0.0085, -2.22);
  hearthApronAoSeam.renderOrder = 1;
  midGroup.add(hearthApronAoSeam);

  // 防火压边前方的暖橘余光地面反光片（克制柔光，随火舌呼吸微颤）
  const hearthReflectMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xff9a44,
    transparent: true,
    opacity: 0.19,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthReflect = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.6, 1.9)), hearthReflectMat);
  hearthReflect.rotation.x = -Math.PI * 0.5;
  hearthReflect.position.set(-0.6, 0.017, -1.68);
  hearthReflect.renderOrder = 1;
  midGroup.add(hearthReflect);

  // 2b. 双暴雪窗内橡木窗台下方雕花橡木托架（移除重影哥特窗拱，保持唯一干净石拱窗洞！）
  [-6.8, 9.8].forEach((wx) => {
    [-1.25, 1.25].forEach((ox) => {
      const br = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.30, 0.28)), mats.oakTrim);
      br.position.set(wx + ox, 1.26, backZ + 0.44);
      midGroup.add(br);
    });
  });

  // 2c. 护墙板竖向橡木装饰拼条（移除突兀素面棕色空框，尤其清净壁炉右后方 props 右上墙面！）
  {
    const stileXs = [-14.1, -13.1, -9.85, -8.85, -7.8, -6.8, -5.8, -4.5, -3.25, 8.85, 9.8, 10.75, 12.4, 13.5];
    const stileGeo = tracker.geo(new THREE.BoxGeometry(0.085, 1.18, 0.032));
    const stileInst = new THREE.InstancedMesh(stileGeo, mats.oakTrim, stileXs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < stileXs.length; i++) {
      dummy.position.set(stileXs[i], 0.68, backZ + 0.352);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      stileInst.setMatrixAt(i, dummy.matrix);
    }
    stileInst.instanceMatrix.needsUpdate = true;
    midGroup.add(stileInst);
  }

  // 2d. GPT 二次元动漫风纹章挂旗（统一升级为 banner_wind_altar / banner_royal_capital，1:2 黄金比例零拉伸，贴实封檐梁/山墙并配锻铁墙锚托！）
  const swayingFabrics = [];
  const tapestrySpecs = [
    // 左端二层回廊封檐梁正面（梁面 z=-2.07 -> 旗位 z=-2.035 贴实梁面并补双墙锚托）
    { x: -13.65, y: 5.04, z: -2.035, rotY: 0, rotZ: 0, key: 'banner_wind_altar', anchor: 'top', w: 0.66, h: 1.32, pleats: 4, fold: 0.036, phase: 0.35, swayScale: 0.52, wallGap: 0.035 },
    // 壁炉左侧二层回廊封檐梁正面
    { x: -3.85, y: 5.04, z: -2.035, rotY: 0, rotZ: 0, key: 'banner_royal_capital', anchor: 'top', w: 0.66, h: 1.32, pleats: 3, fold: 0.036, phase: 1.15, swayScale: 0.54, wallGap: 0.035 },
    // 壁炉右侧二层回廊封檐梁正面（严控底缘 >= 3.80 高于银狼盾牌顶，零遮挡！）
    { x: 2.45, y: 5.04, z: -2.035, rotY: 0, rotZ: 0, key: 'banner_royal_capital', anchor: 'top', w: 0.62, h: 1.24, pleats: 4, fold: 0.034, phase: 2.65, swayScale: 0.42, wallGap: 0.035 },
    // 右端二层回廊封檐梁正面（严控底缘 >= 3.72 避开菜单墙）
    { x: 13.05, y: 5.04, z: -2.035, rotY: 0, rotZ: 0, key: 'banner_wind_altar', anchor: 'top', w: 0.66, h: 1.32, pleats: 3, fold: 0.036, phase: 3.45, swayScale: 0.46, wallGap: 0.035 },
    // 西山墙高处王都皇冠白翼长旗（石墙室内面 x=-15.08, 上墙面 -15.10 -> 内收至 x=-15.04 零浮空零穿石墙！）
    { x: -15.04, y: 5.25, z: -1.05, rotY: Math.PI * 0.5, rotZ: 0, key: 'banner_royal_capital', anchor: 'center', w: 1.04, h: 2.08, pleats: 4, fold: 0.034, phase: 4.0, swayScale: 0.34, wallGap: 0.060 },
    // 东山墙高处风暴苍蓝银翼长旗（石墙室内面 x=+15.08, 上墙面 +15.10 -> 内收至 x=+15.04 零浮空零穿石墙！）
    { x: 15.04, y: 5.25, z: -1.05, rotY: -Math.PI * 0.5, rotZ: 0, key: 'banner_wind_altar', anchor: 'center', w: 1.04, h: 2.08, pleats: 4, fold: 0.034, phase: 5.25, swayScale: 0.32, wallGap: 0.060 },
  ];
  const bannerWallPlateGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.16, 0.036));
  const bannerWallCollarGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.009, 6, 12));
  bannerWallCollarGeo.rotateY(Math.PI * 0.5);
  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
    const banner = useHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: ts.key,
          width: ts.w,
          height: ts.h,
          hemStyle: 'straight',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          withRod: true,
          withFringe: true,
          withBrackets: true,
          goldColor: 0xd9b366,
          anchor: ts.anchor || 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: ts.w,
          height: ts.h,
          primaryColor: '#1d4f9c',
          accentColor: '#e8c776',
          emblem: 'crest',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          swallowtail: false,
          tieBack: false,
          fringe: true,
          withRod: true,
          anchor: ts.anchor || 'center',
        });
    // 补建左右锻铁墙锚法兰托座（严格贴死背后封檐梁 / 山墙面，彻底消除离墙浮空！）
    const rodLocalY = ts.anchor === 'top' ? 0.032 : (ts.h * 0.5 + 0.032);
    const gapZ = ts.wallGap || 0.04;
    const armLen = gapZ + 0.04;
    const wallArmGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, armLen, 8));
    wallArmGeo.rotateX(Math.PI * 0.5);
    [-1, 1].forEach((side) => {
      const bx = side * (ts.w * 0.44);
      const wallPlate = new THREE.Mesh(bannerWallPlateGeo, mats.forgedIron);
      wallPlate.position.set(bx, rodLocalY, -gapZ - 0.008);
      const wallArm = new THREE.Mesh(wallArmGeo, mats.forgedIron);
      wallArm.position.set(bx, rodLocalY, -armLen * 0.5 + 0.01);
      const collar = new THREE.Mesh(bannerWallCollarGeo, mats.forgedIron);
      collar.position.set(bx, rodLocalY, 0);
      banner.add(wallPlate, wallArm, collar);
    });
    banner.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) banner.rotation.y = ts.rotY;
    if (ts.rotZ) banner.rotation.z = ts.rotZ;
    midGroup.add(banner);
    if (typeof banner.update === 'function') {
      swayingFabrics.push({ handle: banner, phase: ts.phase, scale: ts.swayScale || 0.45 });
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
  // (a) 中央壁炉座、防火石板、柴垛、火钳架（与新火钳位 (-2.62, -2.50) 100% 同步）
  addContactShadow(-0.6, -2.62, 4.95, 2.25, 0.46, { shape: 'rect', y: 0.008 });
  addContactShadow(2.12, -3.05, 1.25, 0.98, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-2.62, -2.50, 0.62, 0.62, 0.38, { shape: 'oval', y: 0.009 });

  // (b) 作战图下战情木案几（与左移后 mapDesk 中心 (-4.11, -2.95) 同步）
  addContactShadow(-4.11, -2.95, 2.12, 1.18, 0.44, { shape: 'rect', y: 0.009 });

  // (c) 长吧台底座、内收后酒架、3 张微错落高脚吧台凳
  addContactShadow(6.4, -1.58, 5.75, 1.48, 0.48, { shape: 'rect', y: 0.009 });
  addContactShadow(6.14, -3.32, 4.24, 0.95, 0.40, { shape: 'rect', y: 0.008 });
  [[4.98, -0.62], [6.48, -0.74], [7.78, -0.58]].forEach(([sx, sz]) => {
    addContactShadow(sx, sz, 0.86, 0.86, 0.42, { shape: 'oval', y: 0.009 });
  });

  // (d) 炉畔小圆木桌 (2.45, -0.25)
  addContactShadow(2.45, -0.25, 1.38, 1.38, 0.44, { shape: 'oval', y: 0.009 });

  // (e) 原场景两组橡木长餐桌及南北木椅（与移出主步行走廊后的卡座位同步）
  [
    { x: -10.85, z: 2.92, rotY: 0.04 },
    { x: 10.85, z: 2.92, rotY: -0.04 },
  ].forEach((tb) => {
    addContactShadow(tb.x, tb.z, 2.85, 1.48, 0.46, { shape: 'rect', y: 0.009, rotY: tb.rotY });
    const s = Math.sin(tb.rotY);
    const c = Math.cos(tb.rotY);
    [-0.72, 0.72].forEach((bz) => {
      addContactShadow(tb.x + bz * s, tb.z + bz * c, 2.38, 0.62, 0.38, { shape: 'rect', y: 0.008, rotY: tb.rotY });
    });
  });

  // (f) 原场景前景角落木桶、雪地皮靴、后墙 8 根原木立柱（5.15 -> 3.78 同步！）、两侧前收口柱
  [-14.30, 14.30].forEach((kx) => {
    addContactShadow(kx, 2.50, 1.15, 1.15, 0.44, { shape: 'oval', y: 0.009 });
  });
  addContactShadow(-10.56, -3.14, 0.72, 0.56, 0.34, { shape: 'oval', y: 0.009 });
  [-14.8, -10.5, -5.25, -2.55, 1.35, 3.78, 11.4, 14.8].forEach((px) => {
    addContactShadow(px, backZ + 0.42, 0.90, 0.84, 0.50, { shape: 'rect', y: 0.008 });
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
      fl.haloMat.opacity = Math.min(0.56, 0.36 * warmBoost * flick);
      const sc = 1.68 + 0.16 * flick;
      fl.halo.scale.set(sc, sc, 1);
    }
    mats.amberGlass.emissiveIntensity = Math.min(1.22, 0.88 * warmBoost * (0.94 + 0.06 * Math.sin(elapsed * 7.6)));

    // 4b. 壁炉前防火石板暖橘余光呼吸（克制防洗白地毯与主角接触影）
    const hFlick = 0.88 + 0.08 * Math.sin(elapsed * 11.2) + 0.04 * Math.cos(elapsed * 17.5);
    hearthReflectMat.opacity = 0.16 * hFlick + night * 0.04;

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
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    fgLanterns.length = 0;
    swayingFabrics.length = 0;
    puddleEntries.length = 0;
    if (group.parent) group.parent.remove(group);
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

/** 多层有机流动暖琥珀火舌着色器（NormalBlending 保留明暗层次，色调严格控制于深炭红 #8F1C06 -> 暖琥珀 #FF9E3D -> 柔金 #FFB85C，绝不发死白！） */
function createHearthFlameShaderMat(THREE, tracker, seed = 0) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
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
        p.x += sin(uTime * 6.8 + uv.y * 5.8 + uSeed) * 0.075 * tip;
        p.z += cos(uTime * 5.6 + uv.y * 4.8 + uSeed * 1.7) * 0.048 * tip;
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
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.12 + vec2(7.3, 11.1);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float t = uTime;
        // 卷曲上升的湍流扰动（将平滑圆锥拆解为多股灵动舔舐火舌）
        float n1 = fbm(vec2(uv.x * 3.8 + uSeed, uv.y * 3.2 - t * 2.8));
        float n2 = fbm(vec2(uv.x * 7.6 - uSeed * 1.4 + (n1 - 0.5) * 1.2, uv.y * 6.4 - t * 4.8));
        float turb = n1 * 0.55 + n2 * 0.45;

        // 三股分离舔舐火舌轮廓（左/中/右错峰跃动，彻底告别平滑三角锥！）
        float sway = (turb - 0.5) * 0.28 * pow(uv.y, 0.8);
        float x0 = uv.x + sway;
        float wMain = mix(0.24, 0.03, pow(uv.y, 0.78)) * (0.78 + 0.44 * n2);
        float tMain = smoothstep(wMain, wMain * 0.14, abs(x0 - 0.50)) * smoothstep(0.98, 0.62, uv.y + (n1 - 0.5) * 0.24);

        float wL = mix(0.18, 0.02, pow(uv.y, 0.72)) * (0.74 + 0.48 * n1);
        float tLeft = smoothstep(wL, wL * 0.16, abs(x0 - 0.27 - sin(t * 5.2 + uSeed) * 0.04 * uv.y)) * smoothstep(0.76, 0.42, uv.y + (n2 - 0.5) * 0.22);

        float wR = mix(0.18, 0.02, pow(uv.y, 0.72)) * (0.74 + 0.48 * n2);
        float tRight = smoothstep(wR, wR * 0.16, abs(x0 - 0.73 + cos(t * 4.7 + uSeed) * 0.04 * uv.y)) * smoothstep(0.80, 0.44, uv.y + (n1 - 0.5) * 0.22);

        float body = clamp(max(tMain, max(tLeft * 0.92, tRight * 0.92)), 0.0, 1.0);
        // 内部涡旋镂空层次 + 左右及底缘柔和衰减（杜绝任何平面边界硬切）
        float carve = smoothstep(0.22, 0.78, turb + (1.0 - uv.y) * 0.42);
        float edgeSoft = smoothstep(0.0, 0.11, uv.x) * smoothstep(1.0, 0.89, uv.x) * smoothstep(0.0, 0.14, uv.y);
        float mask = body * carve * edgeSoft;

        // 克制柔暖四阶火色：深焰红 #8C1E06 -> 暖橘 #E05614 -> 柔暖琥珀 #FF9E3D -> 焰心 #FFB85C（严禁发死白！）
        float coreDist = length((vec2(x0, uv.y) - vec2(0.5, 0.22)) * vec2(2.3, 1.55));
        float innerCore = smoothstep(0.62, 0.06, coreDist) * smoothstep(0.32, 0.76, n2);
        vec3 cEdge = vec3(0.56, 0.12, 0.03);
        vec3 cMid  = vec3(0.92, 0.38, 0.09);
        vec3 cAmb  = vec3(1.00, 0.62, 0.24); // #FF9E3D
        vec3 cCore = vec3(1.00, 0.72, 0.36); // #FFB85C

        float grad = clamp(mask * 0.85 + (1.0 - uv.y) * 0.28 + (n2 - 0.45) * 0.32, 0.0, 1.0);
        vec3 col = mix(cEdge, cMid, smoothstep(0.08, 0.48, grad));
        col = mix(col, cAmb, smoothstep(0.45, 0.82, grad));
        col = mix(col, cCore, innerCore * 0.72);
        col *= clamp(0.86 + 0.16 * uBoost, 0.82, 1.05);

        float alpha = clamp(mask * (0.78 + 0.14 * n2) * min(1.05, uBoost), 0.0, 0.88);
        if (alpha < 0.03) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** 铸铁炖锅滚沸浓汤 GLSL 着色器（压暗浓郁焦褐炖鹿肉高汤 + 漂浮炖肉/胡萝卜/香草微粒纹理，绝不发亮橘！） */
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
      float vnoise(vec2 p) {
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
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float swirl = vnoise(vec2(p.x * 3.8 + sin(uTime * 0.45) * 0.35, p.y * 3.8 + cos(uTime * 0.38) * 0.35));

        // 压暗浓郁醇厚炖肉高汤色（边缘深焦褐 -> 锅心醇厚琥珀酱汁）
        vec3 deepStew   = vec3(0.16, 0.06, 0.02);
        vec3 richBroth  = vec3(0.38, 0.15, 0.048);
        vec3 oilSheen   = vec3(0.56, 0.27, 0.09);
        vec3 col = mix(richBroth, deepStew, smoothstep(0.18, 0.96, r));
        col = mix(col, oilSheen, smoothstep(0.52, 0.86, swirl) * 0.42 * (1.0 - r * 0.4));

        // 浮沉深褐炖肉纹理斑与碎迷迭香绿叶微点
        vec2 rotP = vec2(
          p.x * cos(uTime * 0.14) - p.y * sin(uTime * 0.14),
          p.x * sin(uTime * 0.14) + p.y * cos(uTime * 0.14)
        );
        float meatMask = smoothstep(0.68, 0.82, vnoise(rotP * 6.5 + vec2(2.1, 4.7))) * (1.0 - smoothstep(0.65, 0.92, r));
        float herbMask = smoothstep(0.76, 0.88, vnoise(rotP * 11.0 + vec2(9.3, 1.4))) * (1.0 - smoothstep(0.70, 0.94, r));
        col = mix(col, vec3(0.18, 0.065, 0.025), meatMask * 0.65);
        col = mix(col, vec3(0.14, 0.28, 0.12), herbMask * 0.72);

        // 克制慢炖翻滚微泡环（柔暖焦糖高光，不过曝）
        float bubbles = 0.0;
        for (int i = 0; i < 4; i++) {
          float fi = float(i);
          vec2 cell = vec2(cos(fi * 2.1 + 0.4), sin(fi * 2.7 + 0.9)) * (0.20 + fi * 0.12);
          float cycle = fract(uTime * (0.55 + fi * 0.15) + fi * 0.31);
          float rad = 0.025 + cycle * 0.095;
          float d = length(p - cell);
          float ring = smoothstep(0.022, 0.0, abs(d - rad)) * (1.0 - cycle);
          bubbles += ring;
        }
        col += vec3(0.68, 0.42, 0.18) * bubbles * 0.44 * min(1.15, uHeat);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
}

/** 丝缕状轻盈渐隐热气烟雾 GLSL 着色器（程序化卷曲细烟缕 + 首尾及边缘柔和消散，禁止硬边圆球/白片！） */
function createPropWispySteamShaderMat(THREE, tracker, { seed = 0.0, opacity = 0.18 } = {}) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uOpacity: { value: opacity },
      uSpeed: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float h = uv.y;
        p.x += sin(uTime * 1.45 + h * 4.4 + uSeed) * 0.048 * h;
        p.z += cos(uTime * 1.15 + h * 3.8 + uSeed * 1.5) * 0.036 * h;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      uniform float uOpacity;
      uniform float uSpeed;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p = p * 2.08 + vec2(4.7, 9.1);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float t = uTime * (0.50 * uSpeed);
        float n1 = fbm(vec2(uv.x * 3.6 + uSeed, uv.y * 2.8 - t * 1.2));
        float n2 = fbm(vec2(uv.x * 6.8 - uSeed * 1.3, uv.y * 4.4 - t * 1.8));
        float curl = (n1 - 0.5) * 0.24 * (0.25 + 0.75 * uv.y);

        float w1 = mix(0.046, 0.132, uv.y);
        float s1x = 0.50 + sin(uv.y * 5.6 - t * 2.2 + uSeed) * (0.06 + 0.09 * uv.y) + curl;
        float st1 = exp(-pow((uv.x - s1x) / w1, 2.0));

        float w2 = mix(0.036, 0.112, uv.y);
        float s2x = 0.36 + cos(uv.y * 6.8 - t * 2.5 + uSeed * 1.8) * (0.05 + 0.08 * uv.y) - curl * 0.78;
        float st2 = exp(-pow((uv.x - s2x) / w2, 2.0)) * 0.72;

        float w3 = mix(0.034, 0.104, uv.y);
        float s3x = 0.64 + sin(uv.y * 6.2 - t * 2.0 + uSeed * 2.4 + 1.2) * (0.05 + 0.08 * uv.y) + curl * 0.68;
        float st3 = exp(-pow((uv.x - s3x) / w3, 2.0)) * 0.62;

        float wisps = clamp(st1 + st2 + st3, 0.0, 1.0) * smoothstep(0.24, 0.78, n1 * 0.55 + n2 * 0.45 + 0.22);
        float vFade = smoothstep(0.0, 0.24, uv.y) * pow(smoothstep(1.0, 0.16, uv.y), 1.45);
        float hFade = pow(smoothstep(0.0, 0.22, uv.x) * smoothstep(1.0, 0.78, uv.x), 1.5);
        float alpha = wisps * vFade * hFade * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(vec3(1.0, 0.955, 0.89), clamp(alpha, 0.0, 0.28));
      }
    `,
  }));
}

/** 焦黑碳化薪柴贴图对（乌黑碳化裂皮 + 仅细缝露出深暗红余烬，彻底告别发光亮橘香肠木！） */
function createPropCharredLogTex(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return { map: null, emissiveMap: null };
  const cCol = document.createElement('canvas');
  const cEm = document.createElement('canvas');
  cCol.width = 256; cCol.height = 256;
  cEm.width = 256; cEm.height = 256;
  const gCol = cCol.getContext('2d');
  const gEm = cEm.getContext('2d');
  if (!gCol || !gEm) return { map: null, emissiveMap: null };

  gCol.fillStyle = '#19110d';
  gCol.fillRect(0, 0, 256, 256);
  gEm.fillStyle = '#000000';
  gEm.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 14) {
    gCol.fillStyle = (x % 28 === 0) ? '#261913' : '#140d0a';
    gCol.fillRect(x, 0, 11, 256);
    if (x > 44 && x < 212 && (x % 28 === 0)) {
      gEm.strokeStyle = 'rgba(208, 62, 14, 0.80)';
      gEm.lineWidth = 2.0;
      gEm.beginPath();
      gEm.moveTo(x + 11, 64);
      gEm.lineTo(x + 12, 192);
      gEm.stroke();
    }
  }
  for (let y = 26; y < 236; y += 22) {
    gCol.strokeStyle = 'rgba(8, 5, 3, 0.82)';
    gCol.lineWidth = 2.4;
    gCol.beginPath(); gCol.moveTo(0, y); gCol.lineTo(256, y + ((y % 44) - 22) * 0.18); gCol.stroke();
    if (y > 76 && y < 184) {
      gEm.strokeStyle = 'rgba(168, 36, 8, 0.56)';
      gEm.lineWidth = 1.6;
      gEm.beginPath(); gEm.moveTo(52, y); gEm.lineTo(204, y + 3); gEm.stroke();
    }
  }

  const map = new THREE.CanvasTexture(cCol);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.needsUpdate = true;
  emissiveMap.needsUpdate = true;
  return { map: tracker.tex(map), emissiveMap: tracker.tex(emissiveMap) };
}

/** 安全构建手绘质感北境银狼纹章盾面 CanvasTexture（深皇家蓝 + 银金卷草饰边 + 多层次写实毛发狼首） */
function createWolfCrestTex(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');

  // 1. 深邃皇家蓝釉质盾底（中心微亮径向光泽 + 细微垂直盾木纹理）
  const bg = g.createRadialGradient(256, 224, 34, 256, 256, 320);
  bg.addColorStop(0.0, '#1d4ea3');
  bg.addColorStop(0.48, '#13326b');
  bg.addColorStop(0.84, '#0c2048');
  bg.addColorStop(1.0, '#07142e');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);

  g.strokeStyle = 'rgba(205, 232, 255, 0.05)';
  g.lineWidth = 2;
  for (let x = 18; x < 512; x += 22) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 512);
    g.stroke();
  }

  // 2. 银白卷草暗纹与北境八芒星背光（烘托狼首主视觉）
  g.save();
  g.translate(256, 248);
  const aura = g.createRadialGradient(0, -10, 20, 0, 0, 210);
  aura.addColorStop(0, 'rgba(147, 197, 253, 0.28)');
  aura.addColorStop(0.65, 'rgba(56, 189, 248, 0.08)');
  aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
  g.fillStyle = aura;
  g.beginPath();
  g.arc(0, 0, 210, 0, Math.PI * 2);
  g.fill();

  // 柔和银蓝放射光芒线
  g.strokeStyle = 'rgba(186, 230, 253, 0.18)';
  g.lineWidth = 2;
  for (let r = 0; r < 16; r++) {
    const a = (r / 16) * Math.PI * 2;
    const len = r % 2 === 0 ? 196 : 148;
    g.beginPath();
    g.moveTo(Math.cos(a) * 44, Math.sin(a) * 44);
    g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    g.stroke();
  }

  // 3. 银金双层纹章卷草边框
  g.strokeStyle = '#d4af5c';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(0, 2, 192, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = 'rgba(218, 236, 255, 0.55)';
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(0, 2, 180, 0, Math.PI * 2);
  g.stroke();

  // 4. 多层次写实绘法银霜巨狼首（暗钢底影 -> 银灰颈鬃 -> 颊毛簇 -> 霜白额梁与吻部 -> 凛冽冰瞳）
  // 4a. 外层暗蓝钢灰轮廓底影与竖耳
  const baseFurGrad = g.createLinearGradient(0, -140, 0, 155);
  baseFurGrad.addColorStop(0, '#64748b');
  baseFurGrad.addColorStop(0.5, '#475569');
  baseFurGrad.addColorStop(1, '#1e293b');
  g.fillStyle = baseFurGrad;
  g.beginPath();
  g.moveTo(-74, -138);
  g.quadraticCurveTo(-48, -108, -28, -76);
  g.quadraticCurveTo(0, -88, 28, -76);
  g.quadraticCurveTo(48, -108, 74, -138);
  g.quadraticCurveTo(86, -84, 88, -36);
  g.quadraticCurveTo(126, -12, 118, 18);
  g.quadraticCurveTo(106, 36, 86, 48);
  g.quadraticCurveTo(96, 80, 62, 102);
  g.quadraticCurveTo(42, 134, 0, 152);
  g.quadraticCurveTo(-42, 134, -62, 102);
  g.quadraticCurveTo(-96, 80, -86, 48);
  g.quadraticCurveTo(-106, 36, -118, 18);
  g.quadraticCurveTo(-126, -12, -88, -36);
  g.quadraticCurveTo(-86, -84, -74, -138);
  g.closePath();
  g.fill();

  // 4b. 中层银灰鬃毛与立体脸颊分面
  const midFurGrad = g.createLinearGradient(0, -116, 0, 134);
  midFurGrad.addColorStop(0, '#dbeafe');
  midFurGrad.addColorStop(0.45, '#94a3b8');
  midFurGrad.addColorStop(1, '#475569');
  g.fillStyle = midFurGrad;
  g.beginPath();
  g.moveTo(-64, -118);
  g.quadraticCurveTo(-36, -86, -20, -64);
  g.quadraticCurveTo(0, -74, 20, -64);
  g.quadraticCurveTo(36, -86, 64, -118);
  g.quadraticCurveTo(72, -64, 72, -26);
  g.quadraticCurveTo(106, -4, 98, 20);
  g.quadraticCurveTo(80, 38, 66, 54);
  g.quadraticCurveTo(56, 98, 0, 134);
  g.quadraticCurveTo(-56, 98, -66, 54);
  g.quadraticCurveTo(-80, 38, -98, 20);
  g.quadraticCurveTo(-106, -4, -72, -26);
  g.quadraticCurveTo(-72, -64, -64, -118);
  g.closePath();
  g.fill();

  // 双耳内侧暖暗灰绒影
  [-1, 1].forEach((s) => {
    g.fillStyle = '#1e293b';
    g.beginPath();
    g.moveTo(s * 60, -112);
    g.quadraticCurveTo(s * 42, -74, s * 34, -56);
    g.quadraticCurveTo(s * 54, -56, s * 62, -68);
    g.closePath();
    g.fill();
  });

  // 4c. 霜雪亮白额心、颊侧亮毛与立体鼻梁高光
  const lightFurGrad = g.createLinearGradient(0, -66, 0, 118);
  lightFurGrad.addColorStop(0, '#f8fafc');
  lightFurGrad.addColorStop(0.55, '#e2e8f0');
  lightFurGrad.addColorStop(1, '#cbd5e1');
  g.fillStyle = lightFurGrad;
  g.beginPath();
  g.moveTo(0, -66);
  g.quadraticCurveTo(36, -54, 48, -14);
  g.quadraticCurveTo(78, 8, 66, 44);
  g.quadraticCurveTo(42, 84, 24, 108);
  g.quadraticCurveTo(0, 124, -24, 108);
  g.quadraticCurveTo(-42, 84, -66, 44);
  g.quadraticCurveTo(-78, 8, -48, -14);
  g.quadraticCurveTo(-36, -54, 0, -66);
  g.closePath();
  g.fill();

  // 额头深银蓝眉弓阴影（塑造立体颅骨转折）
  g.fillStyle = 'rgba(30, 58, 108, 0.42)';
  g.beginPath();
  g.moveTo(-48, -32);
  g.quadraticCurveTo(-16, -24, 0, -4);
  g.quadraticCurveTo(16, -24, 48, -32);
  g.quadraticCurveTo(22, -48, 0, -42);
  g.quadraticCurveTo(-22, -48, -48, -32);
  g.closePath();
  g.fill();

  // 4d. 细密手绘毛发笔触（径向短笔刷勾勒狼鬃层次）
  g.lineCap = 'round';
  for (let side = -1; side <= 1; side += 2) {
    g.strokeStyle = 'rgba(241, 245, 249, 0.72)';
    g.lineWidth = 3;
    [
      [side * 24, -46, side * 52, -26],
      [side * 34, -18, side * 86, 4],
      [side * 42, 12, side * 88, 32],
      [side * 38, 42, side * 72, 68],
      [side * 24, 72, side * 48, 102],
    ].forEach(([x0, y0, x1, y1]) => {
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 6, x1, y1);
      g.stroke();
    });
    g.strokeStyle = 'rgba(30, 41, 59, 0.52)';
    g.lineWidth = 2.4;
    [
      [side * 44, -2, side * 96, 16],
      [side * 46, 28, side * 78, 52],
      [side * 28, 60, side * 54, 92],
    ].forEach(([x0, y0, x1, y1]) => {
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    });
  }

  // 4e. 立体鼻梁亮脊与吻部结构
  g.fillStyle = '#f8fafc';
  g.beginPath();
  g.moveTo(-14, -16);
  g.lineTo(14, -16);
  g.lineTo(22, 62);
  g.lineTo(0, 74);
  g.lineTo(-22, 62);
  g.closePath();
  g.fill();

  // 暗影鼻侧沟
  g.strokeStyle = 'rgba(30, 41, 59, 0.45)';
  g.lineWidth = 3.5;
  [-1, 1].forEach((s) => {
    g.beginPath();
    g.moveTo(s * 14, -12);
    g.quadraticCurveTo(s * 20, 26, s * 22, 62);
    g.stroke();
  });

  // 4f. 锐利冰蓝狼瞳（深黑眼眶 + 发光寒青虹膜 + 纯白眼神高光）
  [-1, 1].forEach((s) => {
    g.fillStyle = '#0f172a';
    g.beginPath();
    g.moveTo(s * 54, -22);
    g.quadraticCurveTo(s * 34, -26, s * 16, -6);
    g.quadraticCurveTo(s * 34, 4, s * 54, -10);
    g.closePath();
    g.fill();

    const eyeGrad = g.createRadialGradient(s * 34, -11, 2, s * 34, -11, 15);
    eyeGrad.addColorStop(0, '#e0f2fe');
    eyeGrad.addColorStop(0.45, '#38bdf8');
    eyeGrad.addColorStop(1, '#0369a1');
    g.fillStyle = eyeGrad;
    g.beginPath();
    g.moveTo(s * 48, -17);
    g.quadraticCurveTo(s * 34, -20, s * 21, -8);
    g.quadraticCurveTo(s * 34, -1, s * 48, -11);
    g.closePath();
    g.fill();

    g.fillStyle = '#090d16';
    g.beginPath();
    g.ellipse(s * 34, -11, 2.8, 5.2, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(s * 31, -14, 2.2, 0, Math.PI * 2);
    g.fill();
  });

  // 4g. 精致深墨色雕塑鼻头与下颌线（完全暴露在盾面中心，零凸脐遮挡！）
  const noseGrad = g.createLinearGradient(0, 62, 0, 96);
  noseGrad.addColorStop(0, '#334155');
  noseGrad.addColorStop(0.4, '#0f172a');
  noseGrad.addColorStop(1, '#020617');
  g.fillStyle = noseGrad;
  g.beginPath();
  g.moveTo(-21, 68);
  g.quadraticCurveTo(0, 58, 21, 68);
  g.quadraticCurveTo(16, 86, 0, 96);
  g.quadraticCurveTo(-16, 86, -21, 68);
  g.closePath();
  g.fill();

  // 鼻尖柔和高光与吻线
  g.fillStyle = 'rgba(226, 232, 240, 0.35)';
  g.beginPath();
  g.ellipse(0, 68, 10, 3.5, 0, 0, Math.PI * 2);
  g.fill();

  g.strokeStyle = '#1e293b';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(0, 95);
  g.lineTo(0, 110);
  g.moveTo(-28, 108);
  g.quadraticCurveTo(0, 118, 28, 108);
  g.stroke();

  g.restore();

  // 5. 盾面边缘金属做旧斜光与细微剑痕质感
  const patina = g.createLinearGradient(0, 0, 512, 512);
  patina.addColorStop(0, 'rgba(255, 248, 230, 0.14)');
  patina.addColorStop(0.5, 'rgba(255, 255, 255, 0.0)');
  patina.addColorStop(1, 'rgba(6, 12, 28, 0.30)');
  g.fillStyle = patina;
  g.fillRect(0, 0, 512, 512);

  g.strokeStyle = 'rgba(226, 238, 255, 0.16)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(120, 130); g.lineTo(192, 168);
  g.moveTo(318, 326); g.lineTo(376, 368);
  g.stroke();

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
  // 0. 可逆隐藏原场景重复占位件（基础壁炉吊锅吊臂 / 硬圆锥火苗 / 窗台绿方盒与红果 / 炉架倒锥草药）
  //    确保中央壁炉仅有 props.js 唯一精雕铸铁炖锅，且 dispose() 100% 原样复原！
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    const hiddenSet = new Set();
    const hideOnce = (obj) => {
      if (!obj || hiddenSet.has(obj)) return;
      hiddenSet.add(obj);
      hideTemporarily(obj);
    };

    built.group.traverse((obj) => {
      if (!obj) return;

      // (0) 原壁炉基础旋转吊臂 + 悬挂红铜锅整组与基础炉火整组（确保中央壁炉仅有唯一精雕炉火与炖锅！）
      if (obj.name === 'northwind_base_hearth_crane_pot' || obj.name === 'northwind_base_hearth_fire') {
        hideOnce(obj);
        return;
      }

      // (0b) 原双窗台冬青与红果整组（彻底杜绝与 props.js 精雕松枝冬青红果双层叠压）
      if (obj.name === 'northwind_base_sill_holly') {
        hideOnce(obj);
        return;
      }

      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // (0-fallback) 兜底检测未命名基础壁炉吊锅 (SphereGeometry r=0.27 位于炉膛内) 并隐藏其所属吊臂组
      if (
        gType === 'SphereGeometry' &&
        Math.abs((params.radius || 0) - 0.27) < 0.02 &&
        tmpWorld.x > -1.35 && tmpWorld.x < 0.25 &&
        tmpWorld.y > 0.5 && tmpWorld.y < 1.6 &&
        tmpWorld.z > -3.6 && tmpWorld.z < -2.6
      ) {
        if (obj.parent && obj.parent.parent && obj.parent.parent.isGroup) {
          hideOnce(obj.parent.parent);
        } else {
          hideOnce(obj);
        }
        return;
      }

      // (a) 原壁炉低模硬圆锥火焰 (ConeGeometry radialSegments=7, MeshBasicMaterial, 炉膛内)
      if (
        gType === 'ConeGeometry' &&
        (params.radialSegments || 0) === 7 &&
        obj.material &&
        obj.material.isMeshBasicMaterial &&
        tmpWorld.x > -1.35 && tmpWorld.x < 0.15 &&
        tmpWorld.y > 0.15 && tmpWorld.y < 1.35 &&
        tmpWorld.z > -3.7 && tmpWorld.z < -2.6
      ) {
        hideOnce(obj);
        return;
      }

      // (b) 原双窗台粗糙绿色方盒冬青枝与旧红果兜底隐藏
      if (
        (
          gType === 'BoxGeometry' &&
          Math.abs((params.width || 0) - 0.95) < 0.05 &&
          Math.abs((params.height || 0) - 0.08) < 0.02 &&
          Math.abs((params.depth || 0) - 0.16) < 0.03 &&
          tmpWorld.y > 1.3 && tmpWorld.y < 1.9
        ) ||
        (
          gType === 'SphereGeometry' &&
          Math.abs((params.radius || 0) - 0.032) < 0.005 &&
          tmpWorld.y > 1.35 && tmpWorld.y < 1.95 &&
          tmpWorld.z < -3.0
        )
      ) {
        hideOnce(obj);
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
        hideOnce(obj);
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

  const propCharredLogTex = createPropCharredLogTex(THREE, tracker);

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
      color: 0xfbf1da,
      emissive: new THREE.Color(0xeddab2),
      emissiveIntensity: 0.05,
      roughness: 0.80,
    })),
    aleAmber: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f4610,
      emissive: new THREE.Color(0x5a2406),
      emissiveIntensity: 0.18,
      roughness: 0.18,
    })),
    breadCrust: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb66e30,
      roughness: 0.82,
    })),
    cheeseGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5cc4e,
      roughness: 0.54,
    })),
    stewLiquid: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6e2c12,
      emissive: new THREE.Color(0x461806),
      emissiveIntensity: 0.24,
      roughness: 0.20,
    })),
    stewMeat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b1e0f,
      roughness: 0.68,
    })),
    stewCarrot: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb84a18,
      roughness: 0.56,
    })),
    stewHerb: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2e5130,
      roughness: 0.82,
    })),
    wax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfef4d4,
      roughness: 0.56,
    })),
    flameCore: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd27a })),
    charcoalGlow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x221410,
      ...(propCharredLogTex.map ? { map: propCharredLogTex.map } : {}),
      ...(propCharredLogTex.emissiveMap ? { emissiveMap: propCharredLogTex.emissiveMap } : {}),
      emissive: new THREE.Color(0xd9460e),
      emissiveIntensity: 0.86,
      roughness: 0.94,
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
      emissiveIntensity: 0.16,
      roughness: 0.36,
    })),
  };

  // =========================================================================
  // 1. R5 英雄级核心道具 ①：壁炉炙烤暖火 + 锻铁悬架 + LatheGeometry 铸铁双耳炖锅
  //    稳坐于中央石拱炉膛深处 (-0.6, 0.28, -3.22)，全场景唯一悬锅，严避石拱与铁护栏！
  // =========================================================================
  const hearthPotGroup = new THREE.Group();
  hearthPotGroup.name = 'northwind_props_hearth_cauldron_fire';
  hearthPotGroup.position.set(-0.6, 0.28, -3.22);
  group.add(hearthPotGroup);

  // 1a. 跨炉膛锻铁悬架（受炉火微暖反光提亮的暗银灰锻铁材质，加粗横梁 + 4 节交错扣环挂链 + 紧扣提梁的 S 铁钩，彻底消除视觉悬浮！）
  const cauldronHardwareMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x626a78,
    emissive: new THREE.Color(0x522810),
    emissiveIntensity: 0.30,
    bumpMap: ironBump,
    bumpScale: 0.022,
    roughnessMap: ironRough,
    roughness: 0.34,
    metalness: 0.80,
  }));
  const standPostGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.035, 1.52, 8));
  [-0.64, 0.64].forEach((sx) => {
    const post = new THREE.Mesh(standPostGeo, cauldronHardwareMat);
    post.position.set(sx, 0.76, 0.0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.092, 0.055, 8)), mats.castIron);
    foot.position.set(sx, 0.028, 0.0);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 8, 8)), mats.brassGold);
    finial.position.set(sx, 1.54, 0.0);
    hearthPotGroup.add(post, foot, finial);
  });
  const crossBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 1.38, 10)), cauldronHardwareMat);
  crossBar.rotation.z = Math.PI * 0.5;
  crossBar.position.set(0, 1.49, 0.0);
  // 顶部套梁铁箍 + 3 节加粗交错扣环挂链 + 直接扣住提梁顶弧的厚实挂钩环（y=1.49 -> 1.30 物理连续零断开！）
  const topCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.012, 8, 14)), cauldronHardwareMat);
  topCollar.rotation.y = Math.PI * 0.5;
  topCollar.position.set(0, 1.49, 0.0);
  hearthPotGroup.add(crossBar, topCollar);

  const chainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.0115, 8, 14));
  [1.435, 1.390, 1.345].forEach((cy, idx) => {
    const link = new THREE.Mesh(chainLinkGeo, cauldronHardwareMat);
    link.scale.set(0.86, 1.18, 1.0);
    link.position.set(0, cy, 0.0);
    if (idx % 2 === 1) link.rotation.y = Math.PI * 0.5;
    hearthPotGroup.add(link);
  });
  const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.014, 8, 14)), cauldronHardwareMat);
  hookRing.rotation.y = Math.PI * 0.5;
  hookRing.position.set(0, 1.305, 0.0);
  hearthPotGroup.add(hookRing);

  // 1b. LatheGeometry 铸铁双耳大炖锅（加粗拱形铸铁提梁受下方炉火微暖反光 + 翻边锅沿 + 双环耳与压暗浓郁炖肉汤）
  const cauldronPivot = new THREE.Group();
  cauldronPivot.position.set(0, 0.99, 0.0);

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
    const ear = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earCurve, 12, 0.020, 7, false)), cauldronHardwareMat);
    const lugBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 8, 8)), mats.brassGold);
    lugBoss.position.set(side * 0.34, 0.055, 0);
    cauldronPivot.add(ear, lugBoss);
  });

  // 加粗拱形铸铁提梁（半径 0.023 + 炉火微暖反光暗银灰高光，顶点 y=0.315 严密套入上方挂钩环 y=1.305！）
  const bailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.055, 0),
    new THREE.Vector3(-0.24, 0.245, 0),
    new THREE.Vector3(0, 0.315, 0),
    new THREE.Vector3(0.24, 0.245, 0),
    new THREE.Vector3(0.34, 0.055, 0),
  ]);
  const bail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bailCurve, 20, 0.023, 8, false)), cauldronHardwareMat);
  cauldronPivot.add(bail);

  // 锅内压暗浓郁炖鹿肉 GLSL 液面 + 浮沉实体炖肉块、根茎块与迷迭香枝 + 斜靠长木汤勺
  const stewShaderMat = createSimmeringStewShaderMat(THREE, tracker);
  const stewDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.295, 22)), stewShaderMat);
  stewDisc.rotation.x = -Math.PI * 0.5;
  stewDisc.position.y = 0.05;
  const cauldronChunkGeo = tracker.geo(new THREE.DodecahedronGeometry(0.032, 0));
  [
    [-0.11, -0.06, 1.2, 0.52, 0.95, 0], [0.09, -0.09, 1.0, 0.50, 1.0, 1],
    [-0.03, 0.11, 1.15, 0.48, 0.90, 0], [0.12, 0.07, 0.95, 0.52, 0.95, 1],
    [-0.13, 0.06, 0.90, 0.46, 0.85, 0],
  ].forEach(([cx, cz, sx, sy, sz, kind], ci) => {
    const ch = new THREE.Mesh(cauldronChunkGeo, kind === 1 ? mats.stewCarrot : mats.stewMeat);
    ch.position.set(cx, 0.054, cz);
    ch.scale.set(sx, sy, sz);
    ch.rotation.y = ci * 1.1;
    cauldronPivot.add(ch);
  });
  [[-0.06, 0.02, 0.45], [0.07, -0.01, -0.82], [0.01, -0.13, 1.25]].forEach(([hx, hz, ry]) => {
    const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.008, 0.016)), mats.stewHerb);
    leaf.position.set(hx, 0.056, hz);
    leaf.rotation.y = ry;
    cauldronPivot.add(leaf);
  });
  const potLadle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.56, 7)), mats.oakTable);
  potLadle.position.set(0.16, 0.16, 0.04);
  potLadle.rotation.z = -0.44;
  cauldronPivot.add(stewDisc, potLadle);

  hearthPotGroup.add(cauldronPivot);

  // 1c. 焦黑交叉薪柴堆（5 根立体交叉焦炭木，仅裂隙暗红发光，绝不亮橘平涂！）+ 5 层有机柔暖琥珀火舌
  const charLogGeo = tracker.geo(new THREE.CylinderGeometry(0.062, 0.076, 0.86, 9));
  const charLogShortGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.064, 0.68, 8));
  const charLogSpecs = [
    { x: -0.26, y: 0.11, z: 0.06, rx: 0.14, ry: 0.38, rz: Math.PI * 0.5 - 0.18, short: false },
    { x: 0.28, y: 0.12, z: 0.02, rx: -0.12, ry: -0.34, rz: Math.PI * 0.5 + 0.20, short: false },
    { x: -0.04, y: 0.18, z: -0.06, rx: 0.18, ry: 0.12, rz: Math.PI * 0.5 + 0.06, short: false },
    { x: -0.16, y: 0.22, z: 0.10, rx: -0.22, ry: 0.52, rz: Math.PI * 0.5 - 0.34, short: true },
    { x: 0.18, y: 0.21, z: 0.09, rx: 0.16, ry: -0.48, rz: Math.PI * 0.5 + 0.32, short: true },
  ];
  for (let i = 0; i < charLogSpecs.length; i++) {
    const cl = charLogSpecs[i];
    const m = new THREE.Mesh(cl.short ? charLogShortGeo : charLogGeo, mats.charcoalGlow);
    m.position.set(cl.x, cl.y, cl.z);
    m.rotation.set(cl.rx, cl.ry, cl.rz);
    hearthPotGroup.add(m);
  }

  const flameMats = [];
  const flameSpecs = [
    { x: 0.0, y: 0.46, z: 0.10, w: 0.96, h: 0.82, ry: 0.0, seed: 0.0 },
    { x: -0.28, y: 0.42, z: 0.05, w: 0.72, h: 0.72, ry: 0.44, seed: 1.9 },
    { x: 0.28, y: 0.43, z: 0.05, w: 0.74, h: 0.74, ry: -0.46, seed: 3.7 },
    { x: -0.06, y: 0.48, z: -0.04, w: 0.88, h: 0.78, ry: 0.24, seed: 5.2 },
    { x: 0.12, y: 0.44, z: 0.14, w: 0.64, h: 0.64, ry: -0.22, seed: 7.1 },
  ];
  for (let i = 0; i < flameSpecs.length; i++) {
    const fs = flameSpecs[i];
    const fm = createHearthFlameShaderMat(THREE, tracker, fs.seed);
    const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fs.w, fs.h, 8, 12)), fm);
    mesh.position.set(fs.x, fs.y, fs.z);
    mesh.rotation.y = fs.ry;
    hearthPotGroup.add(mesh);
    flameMats.push(fm);
  }

  // 锅口丝缕状轻盈渐隐炖汤热气烟雾（4 缕交错 GLSL 卷曲细丝，绝不绕 Z 轴转风车、绝无硬边白片！）
  const potSteamWisps = [];
  [
    { x: 0.0, z: 0.0, w: 0.52, h: 0.96, ry: 0.0, op: 0.21, seed: 0.6 },
    { x: 0.0, z: 0.0, w: 0.48, h: 0.90, ry: Math.PI * 0.35, op: 0.18, seed: 2.3 },
    { x: -0.08, z: 0.05, w: 0.38, h: 0.80, ry: Math.PI * 0.68, op: 0.16, seed: 4.5 },
    { x: 0.09, z: -0.04, w: 0.38, h: 0.84, ry: -0.52, op: 0.16, seed: 6.8 },
  ].forEach((ws) => {
    const geo = tracker.geo(new THREE.PlaneGeometry(ws.w, ws.h, 4, 12));
    geo.translate(0, ws.h * 0.5, 0);
    const mat = createPropWispySteamShaderMat(THREE, tracker, { seed: ws.seed, opacity: ws.op });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(ws.x, 1.04, ws.z);
    mesh.rotation.y = ws.ry;
    mesh.renderOrder = 3;
    hearthPotGroup.add(mesh);
    potSteamWisps.push({ mat, baseOp: ws.op });
  });

  // =========================================================================
  // 2. R5 英雄级核心道具 ②：热麦酒与炖锅橡木长桌（黄金构图位 (-2.35, 0, 1.92)）
  //    完美容纳 hero & props 双机位焦点，并保持中央主横通道与出生点完全畅通！
  // =========================================================================

  /** 通用精雕道具装配器：带手柄雕花箍铁橡木麦酒杯（18 段 Lathe + 三道铁/黄铜雕箍 + 蓬松泡沫顶层） */
  const mugProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.068, 0.016),
    new THREE.Vector2(0.072, 0.065),
    new THREE.Vector2(0.068, 0.14),
    new THREE.Vector2(0.062, 0.185),
    new THREE.Vector2(0.067, 0.192),
    new THREE.Vector2(0.056, 0.192),
    new THREE.Vector2(0.052, 0.14),
  ];
  const aleMugGeo = tracker.geo(new THREE.LatheGeometry(mugProfile, 18));
  const aleHoopGeo = tracker.geo(new THREE.TorusGeometry(0.069, 0.0055, 6, 18));
  aleHoopGeo.rotateX(Math.PI * 0.5);
  const aleHandleGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.064, 0.155, 0),
    new THREE.Vector3(0.118, 0.146, 0),
    new THREE.Vector3(0.120, 0.074, 0),
    new THREE.Vector3(0.068, 0.044, 0),
  ]), 12, 0.010, 7, false));
  const foamCapGeo = tracker.geo(new THREE.SphereGeometry(0.064, 12, 8));
  const foamPuffGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 6));

  function createAleMug({ rotY = 0, scale = 1.0 } = {}) {
    const mg = new THREE.Group();
    const body = new THREE.Mesh(aleMugGeo, mats.oakTable);
    const h1 = new THREE.Mesh(aleHoopGeo, mats.castIron);
    h1.position.y = 0.038;
    const hMid = new THREE.Mesh(aleHoopGeo, mats.brassGold);
    hMid.position.y = 0.095;
    hMid.scale.setScalar(1.03);
    const h2 = new THREE.Mesh(aleHoopGeo, mats.castIron);
    h2.position.y = 0.148;
    const handle = new THREE.Mesh(aleHandleGeo, mats.oakDark);
    const foam = new THREE.Mesh(foamCapGeo, mats.foamCream);
    foam.scale.set(1.0, 0.48, 1.0);
    foam.position.y = 0.192;
    // 溢出杯沿的蓬松泡沫滴
    const drip = new THREE.Mesh(foamPuffGeo, mats.foamCream);
    drip.position.set(-0.052, 0.174, 0.024);
    drip.scale.set(0.85, 1.25, 0.85);
    mg.add(body, h1, hMid, h2, handle, foam, drip);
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

  /** 通用精雕道具装配器：热麦包与带蜡皮奶酪楔块木砧盘 */
  const cheeseRindMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.62 }));
  const cheeseWedgeShape = new THREE.Shape();
  cheeseWedgeShape.moveTo(0, 0);
  cheeseWedgeShape.lineTo(0.11, -0.025);
  cheeseWedgeShape.quadraticCurveTo(0.115, 0.025, 0.088, 0.068);
  cheeseWedgeShape.closePath();
  const cheeseWedgeGeo = tracker.geo(new THREE.ExtrudeGeometry(cheeseWedgeShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));
  cheeseWedgeGeo.rotateX(-Math.PI * 0.5);

  function createBreadPlatter({ rotY = 0, scale = 1.0 } = {}) {
    const pg = new THREE.Group();
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.19, 0.026, 18)), mats.oakTable);
    plate.position.y = 0.013;
    const loaf = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.108, 14, 10)), mats.breadCrust);
    loaf.scale.set(1.24, 0.62, 0.88);
    loaf.position.set(-0.048, 0.066, -0.024);
    // 麦包顶面斜向三道割纹烤痕
    [-0.048, 0.0, 0.048].forEach((ox) => {
      const score = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.010, 0.115)), mats.foamCream);
      score.position.set(-0.048 + ox, 0.128, -0.024);
      score.rotation.y = 0.42;
      pg.add(score);
    });
    // 带琥珀蜡皮弧背的雕刻奶酪楔块 + 精钢短餐刀
    const cheeseGrp = new THREE.Group();
    cheeseGrp.position.set(0.045, 0.028, 0.062);
    cheeseGrp.rotation.y = -0.35;
    const cheese = new THREE.Mesh(cheeseWedgeGeo, mats.cheeseGold);
    const rindArc = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.114, 0.114, 0.058, 12, 1, true, 1.34, 0.89)),
      cheeseRindMat
    );
    rindArc.position.y = 0.028;
    cheeseGrp.add(cheese, rindArc);
    const knifeBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.006, 0.020)), mats.steelSilver);
    knifeBlade.position.set(0.02, 0.032, 0.13);
    knifeBlade.rotation.y = -0.32;
    pg.add(plate, loaf, cheeseGrp, knifeBlade);
    pg.rotation.y = rotY;
    if (scale !== 1.0) pg.scale.setScalar(scale);
    return pg;
  }

  // 构建英雄级热麦酒与炖锅橡木长桌（移至南侧卡座黄金位 (-5.45, 0, 2.96)，彻底移出主步行走廊并离开壁炉地毯与出生点！）
  const heroTable = new THREE.Group();
  heroTable.name = 'northwind_props_hero_ale_stew_table';
  heroTable.position.set(-5.45, 0, 2.96);
  heroTable.rotation.y = 0.04;
  group.add(heroTable);

  const tbTopY = 0.75;
  // 倒角厚橡木拼板桌面（ExtrudeGeometry，严格校准 1.65m Silvia 比例：桌面顶高 = 0.750m）+ 锻铁铆钉包角 + 榫卯 A 型支架桌腿！
  const heroTopShape = new THREE.Shape();
  heroTopShape.moveTo(-1.00, -0.45);
  heroTopShape.lineTo(1.00, -0.45);
  heroTopShape.lineTo(1.00, 0.45);
  heroTopShape.lineTo(-1.00, 0.45);
  heroTopShape.closePath();
  const topSlabGeo = tracker.geo(new THREE.ExtrudeGeometry(heroTopShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.016,
    bevelSegments: 2,
  }));
  topSlabGeo.rotateX(-Math.PI * 0.5);
  const topSlab = new THREE.Mesh(topSlabGeo, mats.oakTable);
  topSlab.position.y = tbTopY - 0.082; // 顶面精确 = tbTopY (0.750m)
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  const heroApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.082, 0.72)), mats.oakDark);
  heroApron.position.y = tbTopY - 0.125;
  heroTable.add(topSlab, heroApron);

  // 桌面四角锻铁包角条 + 黄铜铆钉
  [[-0.99, -0.44], [0.99, -0.44], [-0.99, 0.44], [0.99, 0.44]].forEach(([cx, cz]) => {
    const corner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.102, 0.11)), mats.castIron);
    corner.position.set(cx, tbTopY - 0.048, cz);
    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.012, 6, 6)), mats.brassGold);
    rivet.position.set(cx, tbTopY + 0.004, cz);
    heroTable.add(corner, rivet);
  });

  // 两侧厚实欧式栈架 A 型桌腿（Trestle Legs + 底横木脚 + 斜撑 + 贯通楔卯横梁）
  [-0.76, 0.76].forEach((tx) => {
    const tFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.085, 0.80)), mats.oakDark);
    tFoot.position.set(tx, 0.042, 0);
    const tCol = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.58, 0.20)), mats.oakDark);
    tCol.position.set(tx, 0.35, 0);
    tCol.castShadow = true;
    [-1, 1].forEach((sz) => {
      const tBr = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.34, 0.09)), mats.oakDark);
      tBr.position.set(tx, 0.22, sz * 0.20);
      tBr.rotation.x = sz * 0.62;
      heroTable.add(tBr);
    });
    const wedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.11, 0.036)), mats.oakTable);
    wedge.position.set(tx + Math.sign(tx) * 0.11, 0.21, 0);
    wedge.rotation.z = -Math.sign(tx) * 0.18;
    heroTable.add(tFoot, tCol, wedge);
  });
  const tStretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.82, 0.080, 0.10)), mats.oakDark);
  tStretcher.position.y = 0.21;
  heroTable.add(tStretcher);

  // 南北矮橡木长凳（严格校准座面顶高 = 0.450m，配倒角凳板与底横撑！）
  const benchPlankGeo = tracker.geo(new THREE.BoxGeometry(1.70, 0.060, 0.26));
  const benchFootGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.39, 0.22));
  const benchTieGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.055, 0.06));
  [-0.58, 0.58].forEach((bz) => {
    const bp = new THREE.Mesh(benchPlankGeo, mats.oakTable);
    bp.position.set(0, 0.420, bz); // 顶面 = 0.420 + 0.030 = 0.450m
    bp.castShadow = true;
    const tie = new THREE.Mesh(benchTieGeo, mats.oakDark);
    tie.position.set(0, 0.16, bz);
    heroTable.add(bp, tie);
    [-0.64, 0.64].forEach((bx) => {
      const bf = new THREE.Mesh(benchFootGeo, mats.oakDark);
      bf.position.set(bx, 0.195, bz);
      heroTable.add(bf);
    });
  });

  // 长桌与长凳落地接触阴影
  heroTable.add(H.createContactShadowDecal(tracker, { w: 2.50, d: 1.72, opacity: 0.48, shape: 'rect', y: 0.009 }));

  // 桌面精雕物品阵（y = tbTopY；mugC (0.40,0.28) 与 0.95 倍茶具 (0.72,0) 及 bowlB/candelabra/mugB 全向错落留白，彻底零重叠！）
  const mugA = createAleMug({ rotY: 0.45, scale: 0.98 });
  mugA.position.set(-0.78, tbTopY, 0.24);
  const mugB = createAleMug({ rotY: -0.95, scale: 0.94 });
  mugB.position.set(-0.42, tbTopY, -0.26);
  const mugC = createAleMug({ rotY: 2.15, scale: 0.96 });
  mugC.position.set(0.40, tbTopY, 0.28);
  heroTable.add(mugA, mugB, mugC);

  const bowlA = createStewBowl({ rotY: 0.35, scale: 0.98 });
  bowlA.position.set(0.12, tbTopY, 0.18);
  const bowlB = createStewBowl({ rotY: -1.35, scale: 0.90 });
  bowlB.position.set(0.24, tbTopY, -0.26);
  heroTable.add(bowlA, bowlB);

  const platter = createBreadPlatter({ rotY: 0.18, scale: 0.94 });
  platter.position.set(-0.34, tbTopY, 0.16);
  heroTable.add(platter);

  // 三头滴蜡黄铜烛台（含实体 S 形黄铜卷曲支臂物理连接主柱与两侧烛碟，零悬空浮蜡！）
  const candelabra = new THREE.Group();
  candelabra.position.set(-0.10, tbTopY, -0.26);
  const candBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.086, 0.045, 12)), mats.brassGold);
  candBase.position.y = 0.022;
  const candStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.024, 0.24, 10)), mats.brassGold);
  candStem.position.y = 0.15;
  const candKnop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.030, 10, 8)), mats.brassGold);
  candKnop.scale.set(1.0, 0.78, 1.0);
  candKnop.position.y = 0.155;
  candelabra.add(candBase, candStem, candKnop);

  // 左右对称 S 形弧线黄铜卷曲支臂（从中央烛柱稳固托起左右外侧烛碟）
  [-1, 1].forEach((side) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.155, 0),
      new THREE.Vector3(side * 0.048, 0.135, 0),
      new THREE.Vector3(side * 0.092, 0.175, 0),
      new THREE.Vector3(side * 0.095, 0.236, 0),
    ]);
    const armMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.0095, 7, false)),
      mats.brassGold
    );
    const curlCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.036, 0.140, 0),
      new THREE.Vector3(side * 0.062, 0.105, 0),
      new THREE.Vector3(side * 0.082, 0.124, 0),
      new THREE.Vector3(side * 0.070, 0.144, 0),
    ]);
    const curlMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curlCurve, 10, 0.006, 6, false)),
      mats.brassGold
    );
    candelabra.add(armMesh, curlMesh);
  });

  const tableFlames = [];
  [[-0.095, 0.24, 0.125], [0, 0.285, 0.155], [0.095, 0.24, 0.12]].forEach(([cx, baseY, wh], idx) => {
    const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.022, 0.018, 10)), mats.brassGold);
    dish.position.set(cx, baseY, 0);
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.023, 0.021, 0.022, 8)), mats.brassGold);
    cup.position.set(cx, baseY + 0.014, 0);
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.021, wh, 8)), mats.wax);
    wax.position.set(cx, baseY + 0.012 + wh * 0.5, 0);
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.017, 0.064, 6)), mats.flameCore);
    fl.position.set(cx, baseY + 0.012 + wh + 0.032, 0);
    candelabra.add(dish, cup, wax, fl);
    tableFlames.push({ mesh: fl, phase: idx * 2.1 });
  });
  const tableCandHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffc660,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tableCandHalo = new THREE.Sprite(tableCandHaloMat);
  tableCandHalo.position.set(0, 0.44, 0);
  tableCandHalo.scale.set(1.08, 1.08, 1);
  candelabra.add(tableCandHalo);
  heroTable.add(candelabra);

  // 北境雪瓷热红茶变体（校准比例 scale: 0.95 贴合 1.65m 角色，置于 (0.72, tbTopY + 0.002, 0) 与 mugC 保持舒朗净距！）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.95,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe4bd64,
    accentBlue: 0x1e56a8,
  });
  teaSet.position.set(0.72, tbTopY + 0.002, 0);
  teaSet.rotation.y = -0.35;
  heroTable.add(teaSet);

  // 旅人账簿与北境行军地图（H.createDetailedBookstack）
  const ledgerStack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.46,
    seed: 19,
    withShadow: true,
  });
  ledgerStack.position.set(-0.75, tbTopY + 0.002, -0.21);
  ledgerStack.rotation.y = 0.22;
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
  tablePulseHalo.position.set(0.06, tbTopY + 0.36, 0.06);
  tablePulseHalo.scale.set(1.8, 1.35, 1);
  heroTable.add(tablePulseHalo);

  // 室内温暖黄铜防风马灯（放置于战情案几右角，取代违和的 2m 户外维多利亚街灯柱！柔和暖琥珀玻璃，零 PointLight！）
  function createWarmHurricaneGlassTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0.0, '#b85a18');
    gr.addColorStop(0.45, '#f2a43c');
    gr.addColorStop(0.72, '#ffd478');
    gr.addColorStop(1.0, '#b55616');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const hurricaneTex = createWarmHurricaneGlassTex();
  const hurricaneGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffd592,
    ...(hurricaneTex ? { map: hurricaneTex, emissiveMap: hurricaneTex } : {}),
    emissive: new THREE.Color(0xe68420),
    emissiveIntensity: 0.88,
    roughness: 0.22,
    transparent: true,
    opacity: 0.90,
  }));
  const indoorLanternFlames = [];

  function createTabletopHurricaneLantern() {
    const lg = new THREE.Group();
    const baseGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.088, 0.0),
      new THREE.Vector2(0.092, 0.025),
      new THREE.Vector2(0.072, 0.065),
      new THREE.Vector2(0.058, 0.085),
    ], 14));
    const globeGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.054, 0.082),
      new THREE.Vector2(0.076, 0.145),
      new THREE.Vector2(0.068, 0.215),
      new THREE.Vector2(0.046, 0.255),
    ], 14));
    const base = new THREE.Mesh(baseGeo, mats.brassGold);
    const globe = new THREE.Mesh(globeGeo, hurricaneGlassMat);
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.078, 0.065, 12)), mats.castIron);
    cap.position.y = 0.285;
    const bailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.078, 0.065, 0),
      new THREE.Vector3(-0.098, 0.195, 0),
      new THREE.Vector3(0, 0.345, 0),
      new THREE.Vector3(0.098, 0.195, 0),
      new THREE.Vector3(0.078, 0.065, 0),
    ]);
    const bail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bailCurve, 16, 0.007, 6, false)), mats.castIron);
    const wick = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.016, 0.055, 6)), mats.flameCore);
    wick.position.y = 0.155;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb84d,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.165;
    halo.scale.set(0.92, 0.92, 1);
    lg.add(base, globe, cap, bail, wick, halo);
    indoorLanternFlames.push({ wick, haloMat, phase: indoorLanternFlames.length * 1.9 });
    return lg;
  }

  // 战情木案几右角摆放桌面黄铜防风马灯（与左移后 mapDesk (-4.20,0,-2.95) 精准同步至 (-3.40, 0.87, -2.84)！）
  const deskHurricaneLantern = createTabletopHurricaneLantern();
  deskHurricaneLantern.position.set(-3.40, 0.87, -2.84);
  group.add(deskHurricaneLantern);

  [[-15.02, 2.62, -1.75, Math.PI * 0.5], [15.02, 2.62, -1.75, -Math.PI * 0.5]].forEach(([sx, sy, sz, ry]) => {
    const sconce = new THREE.Group();
    sconce.position.set(sx, sy, sz);
    sconce.rotation.y = ry;
    const plate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.34, 0.03)), mats.castIron);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, 0.02),
      new THREE.Vector3(0, -0.08, 0.16),
      new THREE.Vector3(0, 0.0, 0.24),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 10, 0.012, 6, false)), mats.castIron);
    const lanternUnit = createTabletopHurricaneLantern();
    lanternUnit.scale.setScalar(0.92);
    lanternUnit.position.set(0, 0.0, 0.24);
    sconce.add(plate, arm, lanternUnit);
    group.add(sconce);
  });

  // 为原场景左右两张酒桌 (tableSet1, tableSet2, 校准后桌面顶 y=0.75) 同步补强泡沫麦酒杯与炖汤钵！
  const sideTable1Props = new THREE.Group();
  sideTable1Props.position.set(-10.85, 0.75, 2.92);
  sideTable1Props.rotation.y = 0.04;
  const s1Bowl = createStewBowl({ rotY: 0.5, scale: 0.96 });
  s1Bowl.position.set(-0.18, 0, -0.26);
  const s1Platter = createBreadPlatter({ rotY: -0.4, scale: 0.90 });
  s1Platter.position.set(-0.78, 0, 0.24);
  const s1Mug = createAleMug({ rotY: 1.2, scale: 0.96 });
  s1Mug.position.set(0.32, 0, 0.28);
  sideTable1Props.add(s1Bowl, s1Platter, s1Mug);
  group.add(sideTable1Props);

  const sideTable2Props = new THREE.Group();
  sideTable2Props.position.set(10.85, 0.75, 2.92);
  sideTable2Props.rotation.y = -0.04;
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

  // 雕刻哥特轮廓深橡木壁挂背板（告别生硬 45° 方形平板！）
  const plaqueShape = new THREE.Shape();
  plaqueShape.moveTo(0, -0.82);
  plaqueShape.bezierCurveTo(0.42, -0.58, 0.64, -0.18, 0.62, 0.36);
  plaqueShape.quadraticCurveTo(0.46, 0.62, 0.22, 0.66);
  plaqueShape.quadraticCurveTo(0.08, 0.74, 0, 0.78);
  plaqueShape.quadraticCurveTo(-0.08, 0.74, -0.22, 0.66);
  plaqueShape.quadraticCurveTo(-0.46, 0.62, -0.62, 0.36);
  plaqueShape.bezierCurveTo(-0.64, -0.18, -0.42, -0.58, 0, -0.82);
  plaqueShape.closePath();
  const backPlaqueGeo = tracker.geo(new THREE.ExtrudeGeometry(plaqueShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  const backPlaque = new THREE.Mesh(backPlaqueGeo, mats.oakDark);
  backPlaque.position.z = -0.01;
  wolfShieldGroup.add(backPlaque);

  // 盾后两柄交叉精钢北境长剑（渐收剑刃 + 中央血槽 + 弧形黄铜护手 + 车旋握柄与圆盘剑首！）
  const fullerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x566478,
    roughness: 0.36,
    metalness: 0.85,
  }));
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.038, -0.52);
  bladeShape.lineTo(0.038, -0.52);
  bladeShape.lineTo(0.026, 0.86);
  bladeShape.lineTo(0, 1.12);
  bladeShape.lineTo(-0.026, 0.86);
  bladeShape.closePath();
  const taperedBladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
  }));
  taperedBladeGeo.translate(0, 0, -0.005);
  const fullerGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.96, 0.024));
  const quillonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.20, -0.50, 0),
    new THREE.Vector3(-0.10, -0.54, 0),
    new THREE.Vector3(0, -0.55, 0),
    new THREE.Vector3(0.10, -0.54, 0),
    new THREE.Vector3(0.20, -0.50, 0),
  ]);
  const quillonGeo = tracker.geo(new THREE.TubeGeometry(quillonCurve, 14, 0.018, 7, false));
  const gripProfile = [
    new THREE.Vector2(0.002, -0.82),
    new THREE.Vector2(0.022, -0.80),
    new THREE.Vector2(0.025, -0.68),
    new THREE.Vector2(0.021, -0.56),
    new THREE.Vector2(0.028, -0.55),
  ];
  const swordGripGeo = tracker.geo(new THREE.LatheGeometry(gripProfile, 10));

  function buildCrossedSword(angleZ) {
    const sg = new THREE.Group();
    sg.rotation.z = angleZ;
    const blade = new THREE.Mesh(taperedBladeGeo, mats.steelSilver);
    const fuller = new THREE.Mesh(fullerGeo, fullerMat);
    fuller.position.set(0, 0.10, 0);
    const guard = new THREE.Mesh(quillonGeo, mats.brassGold);
    const guardCenter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.052, 0.044)), mats.brassGold);
    guardCenter.position.y = -0.545;
    const grip = new THREE.Mesh(swordGripGeo, mats.oakDark);
    const pommel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.026, 12)), mats.brassGold);
    pommel.rotation.x = Math.PI * 0.5;
    pommel.position.y = -0.86;
    sg.add(blade, fuller, guard, guardCenter, grip, pommel);
    return sg;
  }
  const swordL = buildCrossedSword(0.56);
  swordL.position.z = 0.072;
  const swordR = buildCrossedSword(-0.56);
  swordR.position.z = 0.098;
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
  shieldRimMesh.position.z = 0.115;
  shieldRimMesh.castShadow = true;
  wolfShieldGroup.add(shieldRimMesh);

  // 盾面银狼纹章彩绘层（规范化 UV 到 [0..1]，彻底移除遮挡狼吻的凸脐球体！）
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
    emissive: new THREE.Color(0x2563eb),
    emissiveIntensity: 0.12,
    roughness: 0.42,
    metalness: 0.22,
  }));
  const shieldFace = new THREE.Mesh(shieldFaceGeo, wolfFaceMat);
  shieldFace.scale.set(0.91, 0.91, 1);
  shieldFace.position.z = 0.204;
  wolfShieldGroup.add(shieldFace);

  const shieldRivetGeo = tracker.geo(new THREE.SphereGeometry(0.016, 6, 6));
  [
    [0, 0.52], [-0.26, 0.46], [0.26, 0.46], [-0.44, 0.28], [0.44, 0.28],
    [-0.42, 0.0], [0.42, 0.0], [-0.30, -0.28], [0.30, -0.28], [0, -0.58],
  ].forEach(([rx, ry]) => {
    const rv = new THREE.Mesh(shieldRivetGeo, mats.brassGold);
    rv.position.set(rx, ry, 0.206);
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
  const huntPaintingLampMats = [];
  huntPainting.traverse((o) => {
    if (o && o.isMesh && o.material && typeof o.material.emissiveIntensity === 'number' && o.material.emissiveIntensity > 0.5) {
      huntPaintingLampMats.push(o.material);
    }
  });
  group.add(huntPainting);

  // 3c. 遵循全域零菜单牌/招牌规范：已彻底移除右墙《今日菜单》挂牌与吧台旁《炉火酒单》折脚立牌（保留全部鹿角盾徽、银狼盾徽、油画与挂旗）

  // =========================================================================
  // 4. R6 次级微细节与酒馆烟火气（干香草束、门口柔边哑光雪片、靠墙铜箍橡木酒桶）
  //    （已彻底清除左右窗台内侧低模灰绿冬青/雪肿块，仅保留玻璃外侧柔和雪瓷白积雪条！）
  // =========================================================================

  // 原位替换壁炉架下缘两束粗糙倒圆锥草药 -> 悬于壁炉架右悬挑前缘外侧 (x=1.26, 1.42, z=-2.41)，彻底避开壁炉右石墩/隅石 (maxX=1.22, maxZ=-2.51)！
  const herbBundles = [];
  [1.26, 1.42].forEach((hx, hi) => {
    const bg = new THREE.Group();
    bg.position.set(hx, 2.56, -2.41);
    const hook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.014, 0.004, 6, 10)), mats.castIron);
    hook.position.set(0, 0.0, -0.04);
    const twine = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.009, 6, 12)), mats.brassGold);
    twine.rotation.x = Math.PI * 0.5;
    twine.position.y = -0.055;
    bg.add(hook, twine);
    for (let s = 0; s < 7; s++) {
      const ang = (s / 7) * Math.PI * 2 + hi * 0.5;
      const twig = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.017, 0.36, 5)), mats.herbDry);
      twig.position.set(Math.cos(ang) * 0.038, -0.22, Math.sin(ang) * 0.038);
      twig.rotation.set(Math.sin(ang) * 0.22, 0, -Math.cos(ang) * 0.22);
      const bud = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.020, 0)), mats.herbFlower);
      bud.position.set(Math.cos(ang) * 0.062, -0.39, Math.sin(ang) * 0.062);
      bg.add(twig, bud);
    }
    group.add(bg);
    herbBundles.push({ group: bg, phase: hi * 2.1 });
  });

  // 4b. 门口飘入的柔边哑光粉雪片（已彻底清除柴火架前地板鹅卵石/棕豆颗粒，保持清净木地板！）
  function createSoftMatteSnowPatchTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, 128, 128);
    const rg = g.createRadialGradient(64, 64, 6, 64, 64, 58);
    rg.addColorStop(0.0, 'rgba(238, 247, 255, 0.88)');
    rg.addColorStop(0.42, 'rgba(222, 238, 252, 0.54)');
    rg.addColorStop(0.75, 'rgba(205, 228, 248, 0.18)');
    rg.addColorStop(1.0, 'rgba(205, 228, 248, 0.0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fill();
    // 细微不规则粉雪颗粒边缘，呈现蓬松细雪质感
    g.fillStyle = 'rgba(246, 251, 255, 0.55)';
    for (let k = 0; k < 14; k++) {
      const a = k * 2.399;
      const r = 16 + (k % 4) * 10;
      g.beginPath();
      g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 4 + (k % 3) * 2.5, 0, Math.PI * 2);
      g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const softSnowTex = createSoftMatteSnowPatchTex()
    || (worldTex && typeof worldTex.leafSprite === 'function' ? worldTex.leafSprite('snow') : glowTex);
  const matteSnowFlakeGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.24));
  matteSnowFlakeGeo.rotateX(-Math.PI * 0.5);
  const matteSnowFlakeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f2ff,
    ...(softSnowTex ? { map: softSnowTex } : {}),
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  }));
  const snowPatchClusters = [
    { x: -14.15, z: 1.78, w: 1.15, d: 0.78, count: 14, seed: 48 },
    { x: 14.12, z: 1.32, w: 1.25, d: 0.82, count: 15, seed: 60 },
  ];
  const snowDummy = new THREE.Object3D();
  for (let ci = 0; ci < snowPatchClusters.length; ci++) {
    const sp = snowPatchClusters[ci];
    const inst = new THREE.InstancedMesh(matteSnowFlakeGeo, matteSnowFlakeMat, sp.count);
    let sRng = (sp.seed * 7919 + 31337) >>> 0;
    const nextR = () => {
      sRng = (sRng * 1664525 + 1013904223) >>> 0;
      return sRng / 4294967296;
    };
    for (let k = 0; k < sp.count; k++) {
      const lx = (nextR() - 0.5) * sp.w;
      const lz = (nextR() - 0.5) * sp.d;
      const scX = 0.55 + nextR() * 0.95;
      const scZ = 0.45 + nextR() * 0.85;
      snowDummy.position.set(lx, 0.015 + (k % 5) * 0.0008, lz);
      snowDummy.rotation.set(0, nextR() * Math.PI * 2, 0);
      snowDummy.scale.set(scX, 1, scZ);
      snowDummy.updateMatrix();
      inst.setMatrixAt(k, snowDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.position.set(sp.x, 0, sp.z);
    group.add(inst);
  }

  // 4c. 靠墙精雕弧腹橡木大酒桶与铜箍群组（严密落地 y=0.000、离后墙护墙板净距 >= 12.7cm、双桶零互插、卧桶贴合凹弧木鞍零穿模悬空！）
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

  // 凹弧木鞍支架（半圆托槽半径 r=0.312 精准吻合 scale=0.74 卧式酒桶最大腹径 0.311，底面 y=0.000 严密贴地！）
  const sideCaskScale = 0.74;
  const sideCaskCenterY = 0.440;
  const saddleRadius = 0.312;
  const saddleShape = new THREE.Shape();
  saddleShape.moveTo(-0.30, 0.0);
  saddleShape.lineTo(0.30, 0.0);
  saddleShape.lineTo(0.30, 0.26);
  saddleShape.lineTo(0.245, 0.26);
  // 弧心在 (0, sideCaskCenterY)，半径 saddleRadius，左右角对应 x = ±0.245 -> y ≈ 0.44 - sqrt(0.312^2 - 0.245^2) = 0.246
  const arcHalfAng = Math.asin(0.245 / saddleRadius);
  saddleShape.absarc(0, sideCaskCenterY, saddleRadius, -Math.PI * 0.5 + arcHalfAng, -Math.PI * 0.5 - arcHalfAng, true);
  saddleShape.lineTo(-0.30, 0.26);
  saddleShape.closePath();
  const saddleGeo = tracker.geo(new THREE.ExtrudeGeometry(saddleShape, {
    depth: 0.068,
    bevelEnabled: false,
    curveSegments: 14,
  }));
  saddleGeo.translate(0, 0, -0.034);
  const sideHoopGeo = tracker.geo(new THREE.TorusGeometry(0.302, 0.014, 6, 18));

  const caskRivetGeo = tracker.geo(new THREE.SphereGeometry(0.010, 6, 5));

  function buildWallCaskCluster(x, z, mirrorSign, tagName) {
    const cg = new THREE.Group();
    cg.name = tagName || 'northwind_props_wall_cask_cluster';
    cg.position.set(x, 0, z);

    // 立放主橡木大桶（y=0.000 贴地）+ 3 道铆钉亮铜/锻铁箍 + 顶面雕花麦酒杯
    const mainCask = new THREE.Mesh(caskGeo, mats.oakTable);
    mainCask.name = `${cg.name}_main`;
    mainCask.castShadow = true;
    mainCask.receiveShadow = true;
    cg.add(mainCask);
    [0.16, 0.48, 0.80].forEach((hy, hi) => {
      const sc = hi === 1 ? 1.03 : 0.95;
      const hp = new THREE.Mesh(caskHoopGeo, hi === 1 ? mats.copper : mats.castIron);
      hp.position.y = hy;
      hp.scale.setScalar(sc);
      cg.add(hp);
      const rRad = 0.405 * sc + 0.014;
      for (let rv = 0; rv < 8; rv++) {
        const ra = (rv / 8) * Math.PI * 2 + hi * 0.4;
        const rvt = new THREE.Mesh(caskRivetGeo, mats.brassGold);
        rvt.position.set(Math.cos(ra) * rRad, hy, Math.sin(ra) * rRad);
        cg.add(rvt);
      }
    });
    const topMug = createAleMug({ rotY: 0.8 * mirrorSign, scale: 0.95 });
    topMug.position.set(0.08 * mirrorSign, 0.922, 0.05);
    cg.add(topMug);

    // 侧旁卧式小桶（横向间距 0.82m 确保与主立桶净距 7.4cm 彻底零互插！凹弧双木鞍严格贴地承托零穿模！）
    const sideX = 0.82 * mirrorSign;
    [-0.17, 0.17].forEach((sz) => {
      const saddle = new THREE.Mesh(saddleGeo, mats.oakDark);
      saddle.position.set(sideX, 0, sz);
      saddle.castShadow = true;
      cg.add(saddle);
    });
    [-0.24, 0.24].forEach((tx) => {
      const tie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.055, 0.42)), mats.oakDark);
      tie.position.set(sideX + tx, 0.028, 0);
      cg.add(tie);
    });
    const sideCask = new THREE.Mesh(caskGeo, mats.oakTable);
    sideCask.name = `${cg.name}_side`;
    sideCask.scale.setScalar(sideCaskScale);
    sideCask.rotation.x = Math.PI * 0.5;
    sideCask.position.set(sideX, sideCaskCenterY, -0.355);
    sideCask.castShadow = true;
    cg.add(sideCask);
    // 卧式小桶 3 道铆钉加固铁/铜箍（居中于 z = -0.355 + 0.48*0.74 = 0.000）
    [-0.22, 0.0, 0.22].forEach((hz, hi) => {
      const sc = hi === 1 ? 1.04 : 0.96;
      const sh = new THREE.Mesh(sideHoopGeo, hi === 1 ? mats.copper : mats.castIron);
      sh.position.set(sideX, sideCaskCenterY, hz);
      sh.scale.setScalar(sc);
      cg.add(sh);
      const rRad = 0.302 * sc + 0.012;
      for (let rv = 0; rv < 6; rv++) {
        const ra = (rv / 6) * Math.PI * 2 + hi * 0.5;
        const rvt = new THREE.Mesh(caskRivetGeo, mats.brassGold);
        rvt.position.set(sideX + Math.cos(ra) * rRad, sideCaskCenterY + Math.sin(ra) * rRad, hz);
        cg.add(rvt);
      }
    });
    const tap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.022, 0.14, 8)), mats.brassGold);
    tap.rotation.x = Math.PI * 0.5;
    tap.position.set(sideX, sideCaskCenterY - 0.06, 0.39);
    const tapNozzle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.055, 6)), mats.brassGold);
    tapNozzle.position.set(sideX, sideCaskCenterY - 0.09, 0.45);
    const tapKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.072, 0.014, 0.016)), mats.brassGold);
    tapKey.position.set(sideX, sideCaskCenterY - 0.026, 0.42);
    cg.add(tap, tapNozzle, tapKey);

    // 底部双影扎根
    cg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.46, y: 0.009 }));
    const sh2 = H.createContactShadowDecal(tracker, { w: 0.88, d: 0.86, opacity: 0.42, shape: 'rect', y: 0.009 });
    sh2.position.set(sideX, 0.009, 0.0);
    cg.add(sh2);

    group.add(cg);
  }
  // 靠墙酒桶簇：左翼 (-9.60, -2.92) + 右窗下净空区 (10.52, -2.92)，离后墙 >= 12.7cm、离柱础 >= 15.5cm、离吧台 >= 22cm、离右后楼梯 >= 80cm！
  buildWallCaskCluster(-9.60, -2.92, 1, 'northwind_props_wall_cask_left');
  buildWallCaskCluster(10.52, -2.92, -1, 'northwind_props_wall_cask_right');

  // =========================================================================
  // 5. R7 全场景唯一壁炉洞口余烬已统一收束于 scenes/northwind_tavern.js (northwind_hearth_ember_sparks)
  //    此处严禁再叠加任何漂浮暖橙光尘/Bokeh 粒子，确保 0 颗越界大橙球！
  // =========================================================================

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
      x: -5.45,
      z: 1.78,
      radius: 1.85,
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
          api.triggerAtmospherePulse({ color: 0xffb24c, intensity: 4.0, x: -5.45, y: 1.45, z: 2.96 });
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

  // 地面交互光环默认严格隐退（仅主角极近距离 < 1.3m 时柔和显现微晕，彻底杜绝出生点与常态地板刺眼发光圆环！）
  const PROP_RING_PROX_DIST = 1.3;
  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.44,
      isPortal: false,
      opacity: 0.0,
    });
    mk.group.name = `northwind_props_interact_marker_${d.id}`;
    mk.group.position.set(d.x, 0, d.z);
    mk.group.visible = false;
    if (mk.ring && mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
      mk.ring.material.uniforms.uOpacity.value = 0.0;
    }
    group.add(mk.group);
    interactMarkers.push({ marker: mk, x: d.x, z: d.z });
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

    // 7a. 壁炉炙烤暖火 GLSL 火舌 + 滚沸炖锅 + 悬锅微晃 + 丝缕渐隐热气（严格控峰防烧白，emissiveIntensity <= 1.20！）
    const aleHeatBoost = 1.0 + interState.alePulse * 0.22;
    for (let i = 0; i < flameMats.length; i++) {
      flameMats[i].uniforms.uTime.value = t;
      flameMats[i].uniforms.uBoost.value = Math.min(1.12, (0.86 + 0.08 * Math.sin(t * 9.5 + i)) * aleHeatBoost);
    }
    stewShaderMat.uniforms.uTime.value = t;
    stewShaderMat.uniforms.uHeat.value = aleHeatBoost;
    mats.charcoalGlow.emissiveIntensity = Math.min(1.20, (0.86 + 0.14 * Math.sin(t * 7.8)) * aleHeatBoost);
    cauldronPivot.rotation.z = Math.sin(t * 1.15) * 0.016;
    cauldronPivot.rotation.x = Math.cos(t * 0.85) * 0.010;

    // 铸铁炖锅丝缕状轻盈渐隐烟雾（GLSL 卷曲细丝，绝不旋转白片）
    const potSteamSpd = 0.95 + interState.alePulse * 0.40;
    for (let i = 0; i < potSteamWisps.length; i++) {
      const pw = potSteamWisps[i];
      pw.mat.uniforms.uTime.value = t;
      pw.mat.uniforms.uSpeed.value = potSteamSpd;
      pw.mat.uniforms.uOpacity.value = Math.min(0.26, pw.baseOp * (1.0 + interState.alePulse * 0.35));
    }

    // 7b. 长桌三头烛台火焰微颤 + 雪瓷茶具热气 + 书签 + 室内防风马灯/壁灯 + 狩猎油画画灯
    const candFlick = 0.92 + 0.08 * Math.sin(t * 10.2) + 0.04 * Math.cos(t * 16.5);
    for (let i = 0; i < tableFlames.length; i++) {
      const tf = tableFlames[i];
      const f = 0.88 + 0.22 * Math.sin(t * 11.4 + tf.phase);
      tf.mesh.scale.set(0.95, Math.max(0.55, f * (1.0 + interState.alePulse * 0.25)), 0.95);
    }
    tableCandHaloMat.opacity = Math.min(0.68, (0.42 + interState.alePulse * 0.20) * candFlick);

    for (let i = 0; i < indoorLanternFlames.length; i++) {
      const il = indoorLanternFlames[i];
      const lf = 0.90 + 0.14 * Math.sin(t * 9.8 + il.phase);
      il.wick.scale.set(0.95, Math.max(0.6, lf), 0.95);
      il.haloMat.opacity = Math.min(0.52, 0.34 * lf);
    }
    hurricaneGlassMat.emissiveIntensity = 0.84 + 0.10 * Math.sin(t * 8.2);

    teaSet.update(t);
    ledgerStack.update(t);
    huntPainting.update(t, indoorEnv);
    for (let i = 0; i < huntPaintingLampMats.length; i++) {
      if (huntPaintingLampMats[i].emissiveIntensity > 1.18) {
        huntPaintingLampMats[i].emissiveIntensity = 1.18;
      }
    }

    // 7c. 干香草束微动
    for (let i = 0; i < herbBundles.length; i++) {
      const hb = herbBundles[i];
      hb.group.rotation.z = Math.sin(t * 1.45 + hb.phase) * 0.032;
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, t, indoorEnv);
    }
    const px = (typeof e.playerX === 'number' && Number.isFinite(e.playerX)) ? e.playerX : 0.5;
    const pz = (typeof e.playerZ === 'number' && Number.isFinite(e.playerZ)) ? e.playerZ : 1.35;
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      const mk = entry.marker;
      if (!mk || !mk.group) continue;
      const d = Math.hypot(px - entry.x, pz - entry.z);
      if (d < PROP_RING_PROX_DIST) {
        const prox = Math.pow(1.0 - d / PROP_RING_PROX_DIST, 1.45);
        mk.group.visible = prox > 0.015;
        mk.update(t + i * 0.9);
        if (mk.ring && mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
          mk.ring.material.uniforms.uOpacity.value = prox * (0.14 + 0.02 * Math.sin(t * 2.4));
        }
      } else {
        mk.group.visible = false;
        if (mk.ring && mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
          mk.ring.material.uniforms.uOpacity.value = 0.0;
        }
      }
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
    potSteamWisps.length = 0;
    huntPaintingLampMats.length = 0;
    tableFlames.length = 0;
    indoorLanternFlames.length = 0;
    herbBundles.length = 0;
    interactMarkers.length = 0;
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
