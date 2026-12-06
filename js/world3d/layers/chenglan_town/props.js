/**
 * js/world3d/layers/chenglan_town/props.js
 * 澄岚镇 · 草叶船溪街（chenglan_town）— 英雄级器物景、溪街烟火与剧情微交互层（R4 + R5 + R6 + R7 + R8）
 *
 * 严格遵循零 import、零新增 PointLight、不与既有 5 出口 / 5 交互重叠、热循环零 GC 铁律：
 *   - 可逆替换原场景粗糙低模占位：杂货铺 2 团十二面体药草球与溪岸晒架 5 枚硬圆锥，替换为手绘草簇、药草束与细雕银鱼（dispose 100% 恢复）
 *   - R5-1 溪街暖黄灯笼阵：4 盏雕花木铁混构提灯柱（H.createCarvedLanternPost，withLight: false + 湿石暖黄倒影光池）
 *   - R5-2 定制招牌物 ① 溪畔编织草叶小船泊岸小景（5 艘 ExtrudeGeometry/TubeGeometry/LatheGeometry 精雕泊岸草叶小船 + 船头暖光纸灯 + 麻绳木桩 + 水面涟漪 + 岸边编船草篮）
 *   - R5-3 定制招牌物 ② 暖黄灯笼茶点/编织烟火小摊（青蓝染布挑帘 + 手绘价目与折船图谱木牌 + H.createTeaServiceSet 暖瓷茶点 + 冒热气竹蒸笼/烤饼铜盘 + H.createDetailedBookstack 镇志图谱）
 *   - R5-4 定制招牌物 ③ 溪桥头手绘风物木画廊（H.createOrnateFramePainting 澄岚水乡画卷 + 手绘风物布告与霁馆杂记）
 *   - R6 岸边绣球/水鸢尾/垂藤花箱 + 湿石岸缘自然散落物（petals / leaves / pebbles / moss）
 *   - R8 2 处原著澄岚旅居日常 [E] 微交互（与既有 5 出口、5 交互间距均 >= 2.88m，配 H.createFloorMarker）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 编织草叶小船手绘叶脉纹理（暖翠绿 + 金绿中脉） */
function createLeafBoatTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0.0, '#2a6f45');
  grad.addColorStop(0.5, '#3e9255');
  grad.addColorStop(1.0, '#25613d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // 中央主叶脉与两侧细密人字叶纹
  ctx.strokeStyle = 'rgba(182, 232, 152, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(256, 64);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(164, 218, 138, 0.36)';
  ctx.lineWidth = 1.6;
  for (let x = 12; x < 248; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 14, 14);
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 14, 114);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 溪桥头手绘风物木画廊右侧：澄岚镇提瓦特/枫丹风异世界花体风物便览 CanvasTexture */
function createChenglanChronicleTex(THREE, tracker, H) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f6efe0');
  bg.addColorStop(1, '#e6d8be');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 顶部靛青水乡纹头栏（纯草叶舟徽记与鎏金几何线，零文字）
  const hdr = ctx.createLinearGradient(0, 0, 384, 132);
  hdr.addColorStop(0, '#1c3c56');
  hdr.addColorStop(0.55, '#26536e');
  hdr.addColorStop(1, '#1a384c');
  ctx.fillStyle = hdr;
  ctx.fillRect(14, 14, 356, 118);

  ctx.strokeStyle = '#d9b060';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 356, 484);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, 340, 102);

  // 澄岚草叶水纹徽标 + 两侧鎏金装饰线
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(192, 72, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#a7e8be';
  ctx.beginPath();
  ctx.moveTo(164, 74);
  ctx.quadraticCurveTo(192, 92, 220, 72);
  ctx.quadraticCurveTo(192, 56, 164, 74);
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(210, 62, 5, 0, Math.PI * 2);
  ctx.fill();
  [-1, 1].forEach((side) => {
    ctx.strokeStyle = 'rgba(229, 193, 108, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(192 + side * 48, 72);
    ctx.lineTo(192 + side * 144, 72);
    ctx.stroke();
  });

  // 中段：澄岚清溪拱桥与古樟水彩风物插画
  ctx.fillStyle = '#edf5f8';
  ctx.fillRect(36, 150, 312, 168);
  ctx.strokeStyle = '#8b6e48';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 150, 312, 168);
  // 远山与溪水
  ctx.fillStyle = '#9ac0d8';
  ctx.beginPath();
  ctx.moveTo(36, 232);
  ctx.lineTo(106, 186);
  ctx.lineTo(176, 218);
  ctx.lineTo(256, 178);
  ctx.lineTo(348, 228);
  ctx.lineTo(348, 248);
  ctx.lineTo(36, 248);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5bb5cc';
  ctx.fillRect(36, 248, 312, 70);
  // 石拱桥轮廓
  ctx.fillStyle = '#73573d';
  ctx.beginPath();
  ctx.arc(192, 276, 56, Math.PI, 0);
  ctx.lineTo(260, 276);
  ctx.lineTo(260, 294);
  ctx.lineTo(228, 294);
  ctx.arc(192, 294, 36, 0, Math.PI, true);
  ctx.lineTo(124, 294);
  ctx.lineTo(124, 276);
  ctx.closePath();
  ctx.fill();
  // 岸畔绿冠与灯点
  ctx.fillStyle = '#3c7a4c';
  ctx.beginPath();
  ctx.arc(92, 234, 28, 0, Math.PI * 2);
  ctx.arc(298, 236, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(166, 286, 6, 0, Math.PI * 2);
  ctx.arc(224, 292, 5, 0, Math.PI * 2);
  ctx.fill();

  // 右下角斜贴一张带红蜡钉的纯手绘草叶小船折法图解便笺（零汉字/字母、零横线伪文字块！）
  ctx.save();
  ctx.translate(196, 408);
  ctx.rotate(-0.045);
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(-138, -56, 276, 112);
  ctx.strokeStyle = '#c8b490';
  ctx.lineWidth = 2;
  ctx.strokeRect(-138, -56, 276, 112);
  ctx.fillStyle = '#b4532a';
  ctx.beginPath();
  ctx.arc(0, -44, 7, 0, Math.PI * 2);
  ctx.fill();
  // 三步草叶船手绘插图：宽叶 -> 对折叶舟 -> 点灯漂舟（纯自然图形）
  ctx.strokeStyle = '#3b7a52';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-116, 12);
  ctx.quadraticCurveTo(-86, -16, -54, 10);
  ctx.quadraticCurveTo(-86, 24, -116, 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-26, 8);
  ctx.quadraticCurveTo(4, -12, 34, 8);
  ctx.quadraticCurveTo(4, 24, -26, 8);
  ctx.stroke();
  ctx.strokeStyle = '#c89e4b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-42, 8);
  ctx.lineTo(-34, 8);
  ctx.moveTo(46, 8);
  ctx.lineTo(54, 8);
  ctx.stroke();
  ctx.fillStyle = '#2d7a46';
  ctx.beginPath();
  ctx.moveTo(62, 12);
  ctx.quadraticCurveTo(92, 28, 122, 10);
  ctx.quadraticCurveTo(92, -4, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#f5b841';
  ctx.beginPath();
  ctx.arc(108, -2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 从自绘 Canvas 生成 3x3 Sobel 切线空间法线贴图（零外部依赖，仅登记 tracker） */
function createPropsSobelNormal(THREE, tracker, srcCanvas, strength = 2.6) {
  if (!srcCanvas || !srcCanvas.width || !srcCanvas.height) return null;
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!sctx) return null;
  const src = sctx.getImageData(0, 0, w, h).data;
  const n = w * h;
  const hf = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    hf[i] = (src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114) / 255;
  }
  const out = makeSafeCanvas(w, h);
  if (!out) return null;
  const octx = out.getContext('2d');
  const img = octx.createImageData(w, h);
  const dst = img.data;
  for (let y = 0; y < h; y++) {
    const ym = ((y - 1 + h) % h) * w;
    const y0 = y * w;
    const yp = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const dX = (hf[ym + xp] + 2 * hf[y0 + xp] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[y0 + xm] + hf[yp + xm]);
      const dY = (hf[yp + xm] + 2 * hf[yp + x] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[ym + x] + hf[ym + xp]);
      const nx = -dX * strength;
      const ny = dY * strength;
      const nz = 1.0;
      const inv = 1.0 / Math.hypot(nx, ny, nz);
      const p = (y0 + x) * 4;
      dst[p] = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
      dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
      dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
      dst[p + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 焦糖褐烘焙酥皮肉饼贴图 + 同源酥皮法线贴图（告别橙色塑料象棋子！） */
function createBakedPastryMaps(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return { map: null, normalMap: null };
  const ctx = c.getContext('2d');
  if (!ctx) return { map: null, normalMap: null };

  // LatheGeometry V 方向：底部(y=256)焦褐酥底 -> 鼓肚侧壁金黄起酥 -> 顶部(y=0)焦糖褐烘焙高光
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#7c3310');   // 顶心焦糖褐烤斑
  g.addColorStop(0.24, '#b85c1e');  // 暖焦糖金酥顶
  g.addColorStop(0.52, '#d88a32');  // 酥皮鼓肚金黄层
  g.addColorStop(0.76, '#b36120');  // 褶边烘烤脆沿
  g.addColorStop(1.0, '#6a3114');   // 烤盘焦脆底面
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // 千层起酥细微烤斑与脆裂纹
  let s = 31415;
  const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 65; i++) {
    const px = r() * 256;
    const py = r() * 190;
    const rx = 6 + r() * 18;
    const ry = 3 + r() * 8;
    ctx.fillStyle = r() > 0.45 ? 'rgba(92, 34, 8, 0.24)' : 'rgba(248, 204, 122, 0.20)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, (r() - 0.5) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // 边缘手工捏花酥褶纹理
  for (let x = 0; x < 256; x += 14) {
    ctx.strokeStyle = 'rgba(72, 28, 8, 0.34)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.quadraticCurveTo(x + 5, 152, x + 2, 178);
    ctx.stroke();
  }
  // 烤香白芝麻与黑芝麻颗粒
  for (let i = 0; i < 95; i++) {
    const sx = r() * 256;
    const sy = 6 + r() * 116;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(r() * Math.PI);
    ctx.fillStyle = i % 5 === 0 ? '#2b1b12' : '#f7e6bd';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.0, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const map = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;
  tracker.tex(map);

  const normalMap = createPropsSobelNormal(THREE, tracker, c, 2.8);
  return { map, normalMap };
}

/** 清晰重绘澄岚水镇手绘水路图与提瓦特/枫丹风异世界花体悬赏羊皮卷（768x512） */
function createChenglanBountyMapTex(THREE, tracker, H) {
  const c = makeSafeCanvas(768, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润古羊皮纸底
  const bg = ctx.createLinearGradient(0, 0, 768, 512);
  bg.addColorStop(0.0, '#f4e7c8');
  bg.addColorStop(0.55, '#ebd9b2');
  bg.addColorStop(1.0, '#dcc393');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 512);

  // 古纸纤维纹理与柔暗边角
  ctx.strokeStyle = '#6b4222';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 740, 484);
  ctx.strokeStyle = '#b4833e';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(26, 26, 716, 460);

  // 顶栏深蓝鎏金装饰带（纯菱星徽记与对称卷饰线，零文字）
  const hdr = ctx.createLinearGradient(26, 26, 742, 94);
  hdr.addColorStop(0, '#1c3a56');
  hdr.addColorStop(0.5, '#274f72');
  hdr.addColorStop(1, '#1a354e');
  ctx.fillStyle = hdr;
  ctx.fillRect(28, 28, 712, 64);
  ctx.strokeStyle = '#e5bd66';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, 700, 52);
  ctx.save();
  ctx.translate(384, 60);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(14, 0);
  ctx.lineTo(0, 16);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  [-1, 1].forEach((side) => {
    ctx.strokeStyle = '#e5bd66';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(side * 28, 0);
    ctx.quadraticCurveTo(side * 128, -10, side * 268, 0);
    ctx.stroke();
    [76, 152, 228].forEach((dx) => {
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(side * dx, -4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  ctx.restore();

  // 左侧（x: 42..444）：澄岚溪镇手绘水路地图
  ctx.save();
  ctx.fillStyle = '#f8f0dc';
  ctx.fillRect(42, 108, 404, 362);
  ctx.strokeStyle = '#8b633a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(42, 108, 404, 362);

  // 手绘蜿蜒澄岚清溪（浅青蓝水带 + 浪纹）
  ctx.strokeStyle = '#48a9c4';
  ctx.lineWidth = 46;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(54, 362);
  ctx.bezierCurveTo(160, 326, 275, 396, 434, 346);
  ctx.stroke();
  ctx.strokeStyle = '#8ad8eb';
  ctx.lineWidth = 24;
  ctx.stroke();

  // 中央拱桥轮廓
  ctx.fillStyle = '#6e4223';
  ctx.fillRect(212, 328, 44, 62);
  ctx.strokeStyle = '#fef0c7';
  ctx.lineWidth = 2;
  ctx.strokeRect(216, 332, 36, 54);

  // 溪街石路 + 纯图形地标圆点（零文字）
  ctx.strokeStyle = '#bfa682';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(56, 266);
  ctx.lineTo(432, 266);
  ctx.stroke();

  const marks = [
    { x: 108, y: 218, col: '#3b6ea5', seed: 611 },
    { x: 204, y: 204, col: '#9e2a2b', seed: 612 },
    { x: 298, y: 214, col: '#2d7a46', seed: 613 },
    { x: 392, y: 186, col: '#b45309', seed: 614 },
    { x: 374, y: 418, col: '#15803d', seed: 615 },
  ];
  marks.forEach((m) => {
    ctx.fillStyle = m.col;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff9eb';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = m.col;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 16, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 东北角红圈标注魔兽警戒区
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.arc(386, 174, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 左下角纯几何罗盘玫瑰（无字母）
  ctx.translate(92, 424);
  ctx.strokeStyle = '#7c532d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9e2a2b';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 6);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c532d';
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(5, 0);
  ctx.lineTo(0, -4);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 右侧（x: 466..726）：两张斜钉彩色蜡封羊皮卷图卡（纯狼首/灯舟剪影图标与装饰笔迹线，零文字）
  const posters = [
    { x: 468, y: 112, w: 256, h: 170, rot: -0.025, seal: '#b91c1c', icon: 'wolf' },
    { x: 470, y: 298, w: 254, h: 170, rot: 0.02, seal: '#1d4ed8', icon: 'boat' },
  ];
  posters.forEach((ps) => {
    ctx.save();
    ctx.translate(ps.x + ps.w * 0.5, ps.y + ps.h * 0.5);
    ctx.rotate(ps.rot);
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(-ps.w * 0.5, -ps.h * 0.5, ps.w, ps.h);
    ctx.strokeStyle = '#9c7848';
    ctx.lineWidth = 3;
    ctx.strokeRect(-ps.w * 0.5, -ps.h * 0.5, ps.w, ps.h);
    // 顶部彩色蜡封钉
    ctx.fillStyle = ps.seal;
    ctx.beginPath();
    ctx.arc(0, -ps.h * 0.5 + 18, 11, 0, Math.PI * 2);
    ctx.fill();
    // 剪影图徽（左侧）+ 装饰性笔迹横纹（右侧，零文字）
    if (ps.icon === 'wolf') {
      ctx.fillStyle = '#4c1d18';
      ctx.beginPath();
      ctx.moveTo(-78, -28);
      ctx.lineTo(-66, -46);
      ctx.lineTo(-54, -24);
      ctx.lineTo(-34, -24);
      ctx.lineTo(-22, -46);
      ctx.lineTo(-10, -28);
      ctx.lineTo(-24, 18);
      ctx.lineTo(-44, 30);
      ctx.lineTo(-64, 18);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-88, 6);
      ctx.quadraticCurveTo(-48, 28, -8, 4);
      ctx.quadraticCurveTo(-48, -10, -88, 6);
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(-22, -8, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    // 纯纹章插画图卡：右侧补绘对称星月徽章与海港罗盘纹（零文字、零横线伪文字块！）
    ctx.save();
    ctx.translate(52, -8);
    ctx.strokeStyle = ps.icon === 'wolf' ? '#8c3224' : '#24588a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d99b38';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(6, -5);
    ctx.lineTo(18, 0);
    ctx.lineTo(6, 5);
    ctx.lineTo(0, 18);
    ctx.lineTo(-6, 5);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-6, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // 底部赏金金币图标三枚
    ctx.strokeStyle = 'rgba(156,120,72,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-104, 36);
    ctx.lineTo(104, 36);
    ctx.stroke();
    [-26, 0, 26].forEach((gx) => {
      ctx.fillStyle = '#d99b38';
      ctx.beginPath();
      ctx.arc(gx, 58, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    });
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_town_props_layer';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸与粗糙度贴图（严禁放进 tracker.tex）
  const walnutBump = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const walnutRough = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const ironBump = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarNorm = cloneTex(worldTex && worldTex.normals && worldTex.normals.ashlar, 1, 1);
  const ashlarRough = cloneTex(worldTex && worldTex.roughness && worldTex.roughness.ashlar, 1, 1);
  const porcelainStoneMap = worldTex && typeof worldTex.stoneWall === 'function'
    ? cloneTex(worldTex.stoneWall('porcelain'), 1, 1)
    : null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5)
    : null;

  // 温润江南西幻器物材质
  const camphorDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2f1f,
    map: darkPlankMap,
    bumpMap: walnutBump,
    bumpScale: 0.016,
    roughnessMap: walnutRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const cedarWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x825737,
    map: warmPlankMap,
    bumpMap: walnutBump,
    bumpScale: 0.014,
    roughnessMap: walnutRough,
    roughness: 0.70,
    metalness: 0.04,
  }));

  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9a86c,
    bumpMap: walnutBump,
    bumpScale: 0.010,
    roughness: 0.74,
    metalness: 0.03,
  }));

  const bambooRimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b7642,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const bluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc0c8d0,
    ...(porcelainStoneMap ? { map: porcelainStoneMap } : {}),
    ...(ashlarNorm ? { normalMap: ashlarNorm, normalScale: new THREE.Vector2(0.94, 0.94) } : { bumpMap: ashlarBump, bumpScale: 0.028 }),
    ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));

  const slateEaveMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x35485a,
    roughness: 0.62,
    metalness: 0.10,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26262a,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.42,
    metalness: 0.82,
  }));

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc97b42,
    roughness: 0.30,
    metalness: 0.86,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfb662,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const hempRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbca178,
    roughness: 0.94,
    metalness: 0.02,
  }));

  const pastryMaps = createBakedPastryMaps(THREE, tracker);
  const pastryGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pastryMaps.map,
    ...(pastryMaps.normalMap ? { normalMap: pastryMaps.normalMap, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
    roughness: 0.62,
    metalness: 0.03,
  }));

  // 高精 Alpha 镂空锯齿叶片簇 + 多瓣绣球/天竺葵花簇 + 细弯枝叶垂藤构建器（100% 废除塑料圆球与毛毛虫豆荚！）
  const soilDarkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x322217, roughness: 0.96 }));
  const planterVines = [];

  function hexToRgbCss(hex, alpha = 1) {
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function shadeHexCss(hex, mult = 1, alpha = 1) {
    const r = Math.max(0, Math.min(255, Math.round(((hex >> 16) & 255) * mult)));
    const g = Math.max(0, Math.min(255, Math.round(((hex >> 8) & 255) * mult)));
    const b = Math.max(0, Math.min(255, Math.round((hex & 255) * mult)));
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function createBotanicalClusterTex(flowerHexes, seed = 1) {
    const c = makeSafeCanvas(256, 256);
    if (!c) return null;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, 256, 256);

    let s = (seed * 9311 + 47) % 2147483647;
    const pr = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    // 圆润宽瓣绣球/天竺葵叶片（彻底打破三角饭团锯齿尖刺轮廓！）
    const drawRoundLeaf = (cx, cy, rx, ry, ang, colDark, colMid, colLight) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      const lg = ctx.createRadialGradient(0, -ry * 0.36, rx * 0.14, 0, -ry * 0.25, Math.max(rx, ry) * 1.12);
      lg.addColorStop(0.0, colLight);
      lg.addColorStop(0.55, colMid);
      lg.addColorStop(1.0, colDark);
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.bezierCurveTo(rx * 0.96, 0, rx * 1.14, -ry * 0.72, rx * 0.56, -ry * 1.16);
      ctx.bezierCurveTo(rx * 0.22, -ry * 1.38, -rx * 0.22, -ry * 1.38, -rx * 0.56, -ry * 1.16);
      ctx.bezierCurveTo(-rx * 1.14, -ry * 0.72, -rx * 0.96, 0, 0, 2);
      ctx.closePath();
      ctx.fill();

      // 柔和主叶脉与圆叶侧脉
      ctx.strokeStyle = 'rgba(218, 245, 190, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(0, -ry * 1.05);
      ctx.moveTo(0, -ry * 0.45);
      ctx.lineTo(rx * 0.50, -ry * 0.76);
      ctx.moveTo(0, -ry * 0.45);
      ctx.lineTo(-rx * 0.50, -ry * 0.76);
      ctx.stroke();
      ctx.restore();
    };

    // 1. 底层宽弧深荫圆润阔叶簇（横向舒展铺满花箱口沿）
    for (let i = 0; i < 18; i++) {
      const frac = i / 17;
      const bx = 32 + frac * 192 + (pr() - 0.5) * 18;
      const by = 228 - Math.sin(frac * Math.PI) * 32 - pr() * 24;
      const ang = (frac - 0.5) * 1.75 + (pr() - 0.5) * 0.26;
      drawRoundLeaf(bx, by, 24 + pr() * 14, 34 + pr() * 18, ang, '#163d22', '#266335', '#428e48');
    }
    // 2. 中上层受光嫩绿圆叶（14 片）
    for (let i = 0; i < 14; i++) {
      const frac = i / 13;
      const bx = 44 + frac * 168 + (pr() - 0.5) * 18;
      const by = 198 - Math.sin(frac * Math.PI) * 36 - pr() * 20;
      const ang = (frac - 0.5) * 1.45 + (pr() - 0.5) * 0.24;
      drawRoundLeaf(bx, by, 20 + pr() * 12, 28 + pr() * 14, ang, '#245830', '#3d8644', '#6db85c');
    }

    // 3. 7 团蓬松圆润多瓣绣球/天竺葵拱顶花簇（宽穹隆云团轮廓，零尖顶三角！）
    const palette = flowerHexes && flowerHexes.length ? flowerHexes : [0xf4a896, 0xffe49e, 0xfff5e4];
    const clusterCenters = [
      [62, 124, 46], [128, 100, 52], [194, 124, 46],
      [94, 150, 40], [162, 150, 40], [42, 158, 32], [214, 158, 32],
    ];
    for (let ci = 0; ci < clusterCenters.length; ci++) {
      const [cx, cy, rad] = clusterCenters[ci];
      const baseHex = palette[ci % palette.length];
      // 柔和花团暗部托底增强绣球团圆立体感
      const domeGrad = ctx.createRadialGradient(cx, cy - rad * 0.14, rad * 0.12, cx, cy, rad * 0.92);
      domeGrad.addColorStop(0, shadeHexCss(baseHex, 0.84, 0.90));
      domeGrad.addColorStop(0.75, shadeHexCss(baseHex, 0.56, 0.72));
      domeGrad.addColorStop(1, 'rgba(30, 56, 32, 0)');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.88, 0, Math.PI * 2);
      ctx.fill();

      const florets = 14 + (ci % 3) * 2;
      for (let f = 0; f < florets; f++) {
        const fa = (f / florets) * Math.PI * 2 + pr() * 0.55;
        const fr = Math.sqrt(pr()) * rad * 0.78;
        const fx = cx + Math.cos(fa) * fr;
        const fy = cy + Math.sin(fa) * fr * 0.86;
        const petals = f % 2 === 0 ? 5 : 4;
        const pRad = 7.4 + pr() * 4.2;
        const pHex = f % 4 === 0 ? palette[(ci + 1) % palette.length] : baseHex;
        const shade = 0.78 + (1 - (fy - (cy - rad)) / (rad * 2.1)) * 0.34;

        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(pr() * Math.PI);
        for (let p = 0; p < petals; p++) {
          const pa = (p / petals) * Math.PI * 2;
          ctx.save();
          ctx.rotate(pa);
          ctx.fillStyle = shadeHexCss(pHex, shade, 0.96);
          ctx.beginPath();
          ctx.ellipse(pRad * 0.52, 0, pRad * 0.56, pRad * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = shadeHexCss(pHex, shade * 0.74, 0.36);
          ctx.lineWidth = 0.75;
          ctx.stroke();
          ctx.restore();
        }
        // 暖金细花蕊
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function createTrailingVineTex(seed = 1) {
    const c = makeSafeCanvas(128, 256);
    if (!c) return null;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, 128, 256);

    let s = (seed * 6151 + 19) % 2147483647;
    const pr = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    // 2 根交错自然弯曲的细绿藤蔓茎枝
    const vines = [
      { sx: 54, amp: 14, len: 242, freq: 1.5, w: 2.6 },
      { sx: 78, amp: -12, len: 196, freq: 1.8, w: 2.0 },
    ];
    vines.forEach((vn, vi) => {
      ctx.strokeStyle = vi === 0 ? '#2b5e32' : '#3a723d';
      ctx.lineWidth = vn.w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let y = 0; y <= vn.len; y += 6) {
        const t = y / vn.len;
        const x = vn.sx + Math.sin(t * Math.PI * vn.freq) * vn.amp;
        if (y === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // 沿藤茎交替伸展的尖梢心形/锯齿常春藤小叶
      const leafCount = vi === 0 ? 13 : 9;
      for (let i = 1; i <= leafCount; i++) {
        const t = i / (leafCount + 0.6);
        const ly = t * vn.len;
        const lx = vn.sx + Math.sin(t * Math.PI * vn.freq) * vn.amp;
        const side = i % 2 === 0 ? 1 : -1;
        const sz = (1.0 - t * 0.50) * (15 + pr() * 5);

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(side * (0.65 + pr() * 0.42) + 0.22);
        const lg = ctx.createLinearGradient(0, 0, side * sz * 1.4, sz * 0.4);
        lg.addColorStop(0, '#1f4f28');
        lg.addColorStop(0.6, i % 3 === 0 ? '#5aa34f' : '#3a8040');
        lg.addColorStop(1, '#79bf64');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(side * sz * 0.4, -sz * 0.65, side * sz * 1.15, -sz * 0.35, side * sz * 1.45, sz * 0.12);
        ctx.bezierCurveTo(side * sz * 1.0, sz * 0.65, side * sz * 0.32, sz * 0.52, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(218, 245, 190, 0.40)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(side * sz * 1.15, sz * 0.08);
        ctx.stroke();
        ctx.restore();
      }
    });

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // P1-4：彻底根除纯白锯齿糊块！升级为层次丰富的 3D 立体双层绿叶（外展阔叶 + 上扬心叶）+ 3D 立体淡冰蓝风铃草 / 香槟金小花 / 柔和奶油白花苞簇（反照率严格 <= 0.82）！
  const volPlanterFoliageGeo = (() => {
    const pos = [];
    const uv = [];
    const col = [];
    const idx = [];
    let vOff = 0;
    const tmpCol = new THREE.Color();

    // 1) 多瓣有机深荫绿叶内核（饱满圆润叶垫，夯实底层翠绿层次）
    const lobes = [
      [0.0, 0.095, 0.0, 0.155, 0.088, 0.128, 1.1],
      [-0.095, 0.072, 0.024, 0.112, 0.070, 0.098, 2.5],
      [0.096, 0.074, -0.022, 0.114, 0.070, 0.098, 3.9],
    ];
    for (let li = 0; li < lobes.length; li++) {
      const [cx, cy, cz, rx, ry, rz, sd] = lobes[li];
      const sph = new THREE.IcosahedronGeometry(1.0, 1);
      const sp = sph.attributes.position;
      const su = sph.attributes.uv;
      for (let i = 0; i < sp.count; i++) {
        const vx = sp.getX(i);
        const vy = sp.getY(i);
        const vz = sp.getZ(i);
        const wave = 1.0 + 0.14 * Math.sin(vx * 3.8 + sd) * Math.cos(vz * 3.5 - sd);
        const px = cx + vx * rx * wave;
        const py = Math.max(0.0, cy + vy * ry * wave);
        const pz = cz + vz * rz * wave;
        pos.push(px, py, pz);
        uv.push(su ? su.getX(i) : 0.5, su ? su.getY(i) : 0.5);
        const shade = 0.68 + Math.max(0, (py / 0.19)) * 0.30;
        tmpCol.setRGB(0.18 * shade, 0.44 * shade, 0.22 * shade);
        col.push(tmpCol.r, tmpCol.g, tmpCol.b);
      }
      if (sph.index) {
        for (let k = 0; k < sph.index.count; k++) idx.push(sph.index.getX(k) + vOff);
      } else {
        for (let k = 0; k < sp.count; k++) idx.push(k + vOff);
      }
      vOff += sp.count;
      sph.dispose();
    }

    // 2) 双层 18 片外展与上扬弧弯立体绿叶（12 片外围舒展圆梢叶 + 6 片穿插花间的上扬嫩绿心叶，清晰展现花间绿叶层次！）
    const pushLeafBlade = (ang, r0, len, wid, y0, arch, drop, hexCol) => {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const tx = -sa;
      const tz = ca;
      tmpCol.setHex(hexCol);
      const pushV = (rad, side, yOff, u, v, mult) => {
        pos.push(ca * rad + tx * side, y0 + yOff, sa * rad + tz * side);
        uv.push(u, v);
        col.push(tmpCol.r * mult, tmpCol.g * mult, tmpCol.b * mult);
        return vOff++;
      };
      const v0 = pushV(r0, 0, 0.0, 0.5, 0.0, 0.68);
      const v1L = pushV(r0 + len * 0.34, -wid * 0.92, arch * 0.84, 0.1, 0.35, 0.88);
      const v1M = pushV(r0 + len * 0.36, 0, arch * 0.66, 0.5, 0.38, 0.94);
      const v1R = pushV(r0 + len * 0.34, wid * 0.92, arch * 0.84, 0.9, 0.35, 0.88);
      const v2L = pushV(r0 + len * 0.74, -wid * 0.72, arch * 0.62, 0.18, 0.76, 1.00);
      const v2M = pushV(r0 + len * 0.76, 0, arch * 0.48, 0.5, 0.78, 1.04);
      const v2R = pushV(r0 + len * 0.74, wid * 0.72, arch * 0.62, 0.82, 0.76, 1.00);
      const vTip = pushV(r0 + len, 0, drop, 0.5, 1.0, 1.04);

      idx.push(
        v0, v1L, v1M, v0, v1M, v1R,
        v1L, v2L, v2M, v1L, v2M, v1M,
        v1M, v2M, v2R, v1M, v2R, v1R,
        v2L, vTip, v2M, v2M, vTip, v2R
      );
    };

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + (i % 2) * 0.16;
      pushLeafBlade(
        ang,
        0.050 + (i % 3) * 0.014,
        0.165 + (i % 3) * 0.026,
        0.068 + (i % 2) * 0.014,
        0.072 + (i % 2) * 0.026,
        0.056 + (i % 3) * 0.012,
        -0.020 - (i % 2) * 0.012,
        i % 3 === 0 ? 0x4d8c46 : i % 2 === 0 ? 0x34723b : 0x255a30
      );
    }
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.38;
      pushLeafBlade(
        ang,
        0.022,
        0.132 + (i % 2) * 0.022,
        0.056,
        0.105 + (i % 2) * 0.018,
        0.118,
        0.068,
        i % 2 === 0 ? 0x5c9d50 : 0x3e7e42
      );
    }

    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (typeof H.applySphericalFoliageNormals === 'function') {
      // 注意：writeVertexAO: false 防止 helper 的 Math.max(0.50, ch) 把深绿叶簇洗白！保留手绘立体分层叶色与自带内荫 AO
      H.applySphericalFoliageNormals(g, { x: 0, y: 0.06, z: 0 }, { upBias: 0.42, writeVertexAO: false });
    }
    return g;
  })();

  const volPlanterFoliageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(volPlanterFoliageMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xb8dca2,
      sssStrength: 0.22,
      cacheTag: 'cl_props_foliage',
    });
  }

  const volPlanterBlossomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6e6e6,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(volPlanterBlossomMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xb4cad8,
      sssStrength: 0.14,
      cacheTag: 'cl_props_blossom',
    });
  }

  function buildPlanterBlossomClusterGeo(palette, seedVal) {
    const pos = [];
    const uv = [];
    const col = [];
    const idx = [];
    let vOff = 0;
    const tmpCol = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    const outN = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const pVec = new THREE.Vector3();

    // 错落排布 3D 立体淡冰蓝风铃草杯花、香槟金圆瓣小花与柔和奶油白饱满花苞（留出叶间呼吸缝，零尖刺白块！）
    const floretSpecs = [
      [0.000, 0.212, 0.008, 0.044, 0, 'bell'],
      [-0.072, 0.184, 0.046, 0.038, 1, 'cup'],
      [0.074, 0.188, 0.040, 0.038, 0, 'bell'],
      [0.012, 0.186, -0.056, 0.034, 2, 'bud'],
      [-0.118, 0.148, 0.022, 0.036, 0, 'bell'],
      [-0.058, 0.142, 0.088, 0.032, 2, 'bud'],
      [0.116, 0.152, 0.018, 0.036, 1, 'cup'],
      [0.064, 0.144, 0.082, 0.032, 2, 'bud'],
      [0.002, 0.154, 0.092, 0.036, 1, 'cup'],
    ];

    const clampMaxAlbedo = (c) => {
      // 严控最高单通道反照率 <= 0.80 sRGB（线性空间约 <= 0.60），彻底杜绝死白过曝！
      const maxLin = 0.60;
      const pk = Math.max(c.r, c.g, c.b);
      if (pk > maxLin) c.multiplyScalar(maxLin / pk);
      return c;
    };

    for (let fi = 0; fi < floretSpecs.length; fi++) {
      const [fx, fy, fz, rad, cSlot, kind] = floretSpecs[fi];
      tmpCol.setHex(palette[(cSlot + seedVal) % palette.length]);
      clampMaxAlbedo(tmpCol);
      outN.set(fx * 2.1, 0.72 + fy * 1.3, fz * 2.1).normalize();
      q.setFromUnitVectors(up, outN);
      const pushLocal = (lx, ly, lz, u, v, cr, cg, cb) => {
        pVec.set(lx, ly, lz).applyQuaternion(q);
        pos.push(fx + pVec.x, fy + pVec.y, fz + pVec.z);
        uv.push(u, v);
        col.push(Math.min(0.62, cr), Math.min(0.62, cg), Math.min(0.62, cb));
        return vOff++;
      };

      if (kind === 'bud') {
        // 饱满柔和奶油白立体圆花苞（6 棱微闭柔瓣花苞，零锯齿）
        const segs = 6;
        const baseV = pushLocal(0, -rad * 0.18, 0, 0.5, 0.0, 0.18, 0.38, 0.18);
        const topV = pushLocal(0, rad * 1.05, 0, 0.5, 1.0, tmpCol.r * 0.96, tmpCol.g * 0.96, tmpCol.b * 0.96);
        const rLow = [];
        const rMid = [];
        for (let k = 0; k < segs; k++) {
          const ka = (k / segs) * Math.PI * 2 + fi * 0.5;
          rLow.push(pushLocal(Math.cos(ka) * rad * 0.44, rad * 0.14, Math.sin(ka) * rad * 0.44, 0.5, 0.25, tmpCol.r * 0.76, tmpCol.g * 0.76, tmpCol.b * 0.76));
          rMid.push(pushLocal(Math.cos(ka) * rad * 0.62, rad * 0.58, Math.sin(ka) * rad * 0.62, 0.5, 0.70, tmpCol.r * 0.94, tmpCol.g * 0.94, tmpCol.b * 0.94));
        }
        for (let k = 0; k < segs; k++) {
          const kn = (k + 1) % segs;
          idx.push(baseV, rLow[k], rLow[kn], rLow[k], rMid[k], rMid[kn], rLow[k], rMid[kn], rLow[kn], rMid[k], topV, rMid[kn]);
        }
      } else if (kind === 'bell') {
        // 3D 立体淡冰蓝风铃草钟形花冠（绿萼托 + 圆弧钟口 + 柔润 6 瓣微翻边缘）
        const segs = 6;
        const calyxV = pushLocal(0, -rad * 0.22, 0, 0.5, 0.0, 0.18, 0.40, 0.20);
        const rNeck = [];
        const rRim = [];
        for (let k = 0; k < segs; k++) {
          const ka = (k / segs) * Math.PI * 2 + fi * 0.4;
          rNeck.push(pushLocal(Math.cos(ka) * rad * 0.42, rad * 0.22, Math.sin(ka) * rad * 0.42, 0.5, 0.35, tmpCol.r * 0.74, tmpCol.g * 0.74, tmpCol.b * 0.74));
          rRim.push(pushLocal(Math.cos(ka) * rad * 0.92, rad * 0.74, Math.sin(ka) * rad * 0.92, 0.5, 0.95, tmpCol.r * 0.96, tmpCol.g * 0.96, tmpCol.b * 0.96));
        }
        for (let k = 0; k < segs; k++) {
          const kn = (k + 1) % segs;
          idx.push(calyxV, rNeck[k], rNeck[kn], rNeck[k], rRim[k], rRim[kn], rNeck[k], rRim[kn], rNeck[kn]);
        }
        // 钟心淡香槟金小花蕊
        const stTop = pushLocal(0, rad * 0.52, 0, 0.5, 0.8, 0.56, 0.46, 0.22);
        for (let k = 0; k < segs; k++) {
          const kn = (k + 1) % segs;
          idx.push(rNeck[k], stTop, rNeck[kn]);
        }
      } else {
        // 圆瓣香槟金杯状小花（5 枚钝圆弧瓣 + 暖金花心）
        const petals = 5;
        const rotOff = fi * 0.72 + seedVal * 0.35;
        for (let p = 0; p < petals; p++) {
          const pa = rotOff + (p / petals) * Math.PI * 2;
          const ca = Math.cos(pa);
          const sa = Math.sin(pa);
          const paL = pa - 0.38;
          const paR = pa + 0.38;
          const p0 = pushLocal(ca * rad * 0.14, 0.0, sa * rad * 0.14, 0.5, 0.15, tmpCol.r * 0.76, tmpCol.g * 0.76, tmpCol.b * 0.76);
          const p1 = pushLocal(Math.cos(paL) * rad * 0.74, rad * 0.34, Math.sin(paL) * rad * 0.74, 0.18, 0.72, tmpCol.r * 0.92, tmpCol.g * 0.92, tmpCol.b * 0.92);
          const p2 = pushLocal(ca * rad * 0.86, rad * 0.42, sa * rad * 0.86, 0.5, 0.96, tmpCol.r * 0.96, tmpCol.g * 0.96, tmpCol.b * 0.96);
          const p3 = pushLocal(Math.cos(paR) * rad * 0.74, rad * 0.34, Math.sin(paR) * rad * 0.74, 0.82, 0.72, tmpCol.r * 0.92, tmpCol.g * 0.92, tmpCol.b * 0.92);
          idx.push(p0, p1, p2, p0, p2, p3);
        }
        const stTop = pushLocal(0, rad * 0.28, 0, 0.5, 1.0, 0.56, 0.46, 0.20);
        const sr = rad * 0.24;
        const ring = [];
        for (let k = 0; k < 4; k++) {
          const ka = (k / 4) * Math.PI * 2;
          ring.push(pushLocal(Math.cos(ka) * sr, rad * 0.08, Math.sin(ka) * sr, 0.5, 0.8, 0.48, 0.38, 0.16));
        }
        for (let k = 0; k < 4; k++) idx.push(ring[k], ring[(k + 1) % 4], stTop);
      }
    }
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (typeof H.applySphericalFoliageNormals === 'function') {
      // 注意：writeVertexAO: false 防止 helper 把冰蓝风铃草与香槟金花瓣冲成纯白雪团！
      H.applySphericalFoliageNormals(g, { x: 0, y: 0.12, z: 0 }, { upBias: 0.45, writeVertexAO: false });
    }
    return g;
  }

  // 自然外弯垂挂藤条曲面片（顶部锚定花箱口缘，向外柔和弧垂 + 球面法线与掠角消隐）
  const archedVineGeo = (() => {
    const g = tracker.geo(new THREE.PlaneGeometry(0.24, 0.36, 2, 5));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = 0.5 - y / 0.36; // 0 = 顶部, 1 = 垂梢
      p.setY(i, -t * 0.36);
      p.setZ(i, Math.sin(t * Math.PI * 0.85) * 0.065 + t * 0.025);
    }
    g.computeVertexNormals();
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(g, { x: 0, y: -0.14, z: -0.28 }, { upBias: 0.34, innerAO: 0.80, outerAO: 1.05 });
    }
    return g;
  })();

  const sharedPlanterVineMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createTrailingVineTex(77),
    transparent: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.78,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(sharedPlanterVineMat, {
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.34,
      doubleSideSphericalNormal: true,
      sssColor: 0xd8f4b4,
      sssStrength: 0.34,
      cacheTag: 'cl_props_vine',
    });
  }

  function buildSculptedFlowerPlanter({ w = 1.36, h = 0.34, d = 0.40, flowerHexes = [0xf4a896, 0xffe49e, 0xfff5e4], seed = 1 } = {}) {
    const pg = new THREE.Group();
    let s = (seed * 7919 + 13) % 2147483647;
    const pr = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    // 凹板镶框实木箱体 + 四角立柱 + 倒角顶沿 + 暗土层
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.06, h - 0.04, d - 0.06)), cedarWarmMat);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    const baseSkirt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.04, 0.065, d + 0.04)), camphorDarkMat);
    baseSkirt.position.y = 0.032;
    const topRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.08, 0.055, d + 0.08)), camphorDarkMat);
    topRim.position.y = h + 0.015;
    const soil = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      soilDarkMat
    );
    soil.scale.set(w - 0.10, 0.068, d - 0.10);
    soil.position.y = h + 0.022; // 穹隆抬升内土面 4.5cm，零方砖穿帮并托起圆润花冠漫出木箱口沿
    pg.add(body, baseSkirt, topRim, soil);

    // 四角精雕木立柱
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, h + 0.04, 0.075)), camphorDarkMat);
      post.position.set(sx * (w * 0.5 - 0.02), h * 0.5 + 0.01, sz * (d * 0.5 - 0.02));
      pg.add(post);
    });

    // P1-4：3D 体积双层绿叶 + 淡冰蓝风铃草 / 香槟金小花 / 柔和奶油白花苞簇（零锯齿纯白糊块！）
    const palette = flowerHexes && flowerHexes.length ? flowerHexes : [0x76aed8, 0xd4ae62, 0xd0c6b2];
    const blossomGeoA = buildPlanterBlossomClusterGeo(palette, seed);
    const blossomGeoB = buildPlanterBlossomClusterGeo(palette, seed + 1);
    const tuftCount = Math.max(4, Math.round(w * 3.8));
    for (let i = 0; i < tuftCount; i++) {
      const frac = tuftCount > 1 ? i / (tuftCount - 1) : 0.5;
      const tx = (frac - 0.5) * (w - 0.28) + (pr() - 0.5) * 0.07;
      const tz = (pr() - 0.5) * (d - 0.20);
      const tuft = new THREE.Group();
      const folMesh = new THREE.Mesh(volPlanterFoliageGeo, volPlanterFoliageMat);
      folMesh.name = 'planter_box_foliage';
      const blMesh = new THREE.Mesh(i % 2 === 0 ? blossomGeoA : blossomGeoB, volPlanterBlossomMat);
      blMesh.name = 'planter_box_blossom';
      tuft.add(folMesh, blMesh);
      tuft.position.set(tx, h + 0.036, tz);
      const sc = 0.88 + pr() * 0.30;
      tuft.scale.set(sc, sc * (0.90 + pr() * 0.26), sc * 0.94);
      tuft.rotation.set((pr() - 0.5) * 0.12, pr() * Math.PI * 2, (pr() - 0.5) * 0.12);
      pg.add(tuft);
    }

    // 沿前沿自然弧垂的 4 缕高精 Alpha 镂空常春藤枝叶（微收前探弧度严防穿出北岸红木护栏档！）
    const vineCount = 4;
    for (let vi = 0; vi < vineCount; vi++) {
      const vf = (vi + 0.5) / vineCount - 0.5;
      const vx = vf * (w - 0.22) + (pr() - 0.5) * 0.06;
      const vpiv = new THREE.Group();
      vpiv.position.set(vx, h + 0.02, d * 0.5 + 0.005);
      const vMesh = new THREE.Mesh(archedVineGeo, sharedPlanterVineMat);
      const vsc = 0.72 + pr() * 0.34;
      vMesh.scale.set(vsc * 0.88, vsc * (0.82 + (vi % 2) * 0.24), 0.72);
      vMesh.rotation.y = (pr() - 0.5) * 0.35;
      vpiv.add(vMesh);
      pg.add(vpiv);
      planterVines.push({ pivot: vpiv, phase: seed * 0.7 + vi * 1.4 });
    }
    return pg;
  }

  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const streetY = 0.01; // mainStreet 顶面精确高程
  const streetShadowY = 0.020; // 严格高于 mainStreet 顶面，零 Z-fighting

  const rainWetMats = [camphorDarkMat, cedarWarmMat, slateEaveMat];
  const baseRoughness = [0.72, 0.70, 0.62];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const maskedCrudePlaceholders = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙低模占位（总控 1080p 审图即时纠偏 #1）
   *   1. 杂货铺篮筐顶部 2 团低模 DodecahedronGeometry(0.32, 0) 药草球 → 替换手绘多层药草花叶簇
   *   2. 溪岸晾晒木架上 5 枚硬圆锥 ConeGeometry(0.11, 0.46, 6) → 替换细雕捆束药草与银鱼 + 编织竹匾
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const grp = ch[i];
      if (!grp || !grp.position || !Array.isArray(grp.children)) continue;

      // 定位杂货铺 (-10.8, 0, -6.2) 内的 2 团低模药草多面体
      if (Math.abs(grp.position.x + 10.8) < 0.25 && Math.abs(grp.position.z + 6.2) < 0.25) {
        for (let k = 0; k < grp.children.length; k++) {
          const child = grp.children[k];
          if (
            child &&
            child.isMesh &&
            child.geometry &&
            child.geometry.type === 'DodecahedronGeometry' &&
            child.geometry.parameters &&
            child.geometry.parameters.radius <= 0.36
          ) {
            maskedCrudePlaceholders.push({ obj: child, prevVisible: child.visible });
            child.visible = false;
          }
        }
      }

      // 定位溪边晾晒架 (-11.20, 0, 2.55) 内的 5 枚低模硬圆锥
      if (Math.abs(grp.position.x + 11.20) < 0.25 && Math.abs(grp.position.z - 2.55) < 0.25) {
        for (let k = 0; k < grp.children.length; k++) {
          const child = grp.children[k];
          if (
            child &&
            child.isMesh &&
            child.geometry &&
            child.geometry.type === 'ConeGeometry' &&
            child.geometry.parameters &&
            child.geometry.parameters.radius <= 0.15
          ) {
            maskedCrudePlaceholders.push({ obj: child, prevVisible: child.visible });
            child.visible = false;
          }
        }
      }
    }
  }

  // 原位替换杂货铺 2 只竹篮顶部的繁茂手绘药草与洋甘菊束
  [
    { x: -12.15, z: -2.95, style: 'birch', seed: 901 },
    { x: -9.58,  z: -2.95, style: 'frostBloom', seed: 902 },
  ].forEach((hb) => {
    const herbCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: hb.style,
      width: 0.68,
      height: 0.44,
      depth: 0.68,
      layers: 6,
      color: 0xdff6d4,
      swayAmp: 0.032,
      seed: hb.seed,
      withShadow: false,
    });
    herbCluster.position.set(hb.x, 0.34, hb.z);
    group.add(herbCluster);
    foliageItems.push(herbCluster);
  });

  // 原位替换晾晒架 (-11.20, 0, 2.55) 上的精细药草倒挂束、银鱼干与架下竹筛匾
  const rackUpgradeGroup = new THREE.Group();
  rackUpgradeGroup.position.set(-11.20, 0, 2.55);
  const silverFishMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2ccd4,
    roughness: 0.36,
    metalness: 0.52,
  }));
  const fishShape = new THREE.Shape();
  fishShape.moveTo(0, 0.20);
  fishShape.quadraticCurveTo(0.065, 0.08, 0.042, -0.10);
  fishShape.lineTo(0.085, -0.22);
  fishShape.lineTo(0, -0.16);
  fishShape.lineTo(-0.085, -0.22);
  fishShape.lineTo(-0.042, -0.10);
  fishShape.quadraticCurveTo(-0.065, 0.08, 0, 0.20);
  const fishGeo = tracker.geo(new THREE.ExtrudeGeometry(fishShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  fishGeo.translate(0, 0, -0.012);

  const rackHangItems = [];
  for (let i = 0; i < 5; i++) {
    const piv = new THREE.Group();
    piv.position.set(-0.68 + i * 0.34, 1.64, 0);
    const twine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 5)), hempRopeMat);
    twine.position.y = -0.11;
    piv.add(twine);
    if (i % 2 === 0) {
      const herb = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'ivy',
        width: 0.28,
        height: 0.44,
        depth: 0.18,
        layers: 4,
        color: 0xcce8b8,
        swayAmp: 0.03,
        seed: 910 + i,
        withShadow: false,
      });
      herb.position.y = -0.18;
      piv.add(herb);
      foliageItems.push(herb);
    } else {
      const fish = new THREE.Mesh(fishGeo, silverFishMat);
      fish.position.y = -0.36;
      fish.rotation.y = (i - 2) * 0.22;
      piv.add(fish);
    }
    rackUpgradeGroup.add(piv);
    rackHangItems.push({ piv, phase: i * 1.1 });
  }
  // 架下浅口竹筛匾（配接触阴影）
  const trayGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.40, 0.08),
    new THREE.Vector2(0.38, 0.095),
    new THREE.Vector2(0.30, 0.025),
    new THREE.Vector2(0.002, 0.025),
  ], 18));
  const dryingTray = new THREE.Mesh(trayGeo, bambooMat);
  dryingTray.position.set(0, streetY + 0.01, 0.04);
  rackUpgradeGroup.add(dryingTray);
  group.add(rackUpgradeGroup);

  /* ==========================================================================
   * 【R5-1】精简东侧溪畔立式提灯（彻底清除挡住蓝白茶摊的弯颈黑灯与桥侧挤堆冗余灯！）
   * ========================================================================== */
  const carvedLanternSpecs = [
    { x: 12.92, z: 2.15, style: 'standing', height: 2.78, ry: 0.0, tag: 'east' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.22, 22));
  poolGeo.rotateX(-Math.PI * 0.5);

  carvedLanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffc668,
      glassColor: 0xffe9be,
      ironColor: 0x262932,
      goldTrim: true,
      withLight: false, // 严格遵守零新增 PointLight 铁律！
      withShadow: false,
      scale: 0.94,
    });
    post.position.set(spec.x, streetY, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    // 显式铺设位于 mainStreet 顶面 0.010 之上的接触阴影（y = 0.020）
    const sh = H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.40, y: streetShadowY });
    sh.position.set(spec.x, streetShadowY, spec.z);
    group.add(sh);

    // 外层宽幅暖金体积光晕 + 下垂柔光锥 + 双核石板暖金光池（零新增 PointLight！）
    const outerHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffbc5e,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const outerHalo = new THREE.Sprite(outerHaloMat);
    outerHalo.position.set(spec.x, streetY + spec.height * 0.88, spec.z);
    outerHalo.scale.set(2.25, 2.25, 1);
    group.add(outerHalo);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc668,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.scale.set(1.52, 1, 1.52);
    pool.position.set(spec.x, 0.022, spec.z);
    pool.renderOrder = 4;
    group.add(pool);

    // 收集雕花提灯的发光玻璃与光晕材质，严格控曝 <= 0.84 绝不烧白
    const postEmissiveMats = new Set();
    const postHaloMats = new Set();
    post.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        if (obj.material.emissive && (obj.material.emissive.r + obj.material.emissive.g + obj.material.emissive.b) > 0.01) {
          postEmissiveMats.add(obj.material);
        } else if (obj.material.type === 'MeshBasicMaterial') {
          obj.material.color.setHex(0xf4b656);
          obj.material.toneMapped = true;
        }
      } else if (obj.isSprite && obj.material) {
        postHaloMats.add(obj.material);
      }
    });

    carvedLanterns.push({ post, poolMat, outerHaloMat, postEmissiveMats, postHaloMats, phase: idx * 1.4, tag: spec.tag });
  });

  /* ==========================================================================
   * 【R5-2】定制招牌物 ①：溪畔编织草叶小船泊岸小景（致敬原著澄岚草叶船！）
   *   - 4 艘高精编织草叶小船（ExtrudeGeometry 弯翘叶壳 + TubeGeometry 叶脉龙骨与提灯竹钩 + 控曝暖橘纸灯 + 深翡翠船底水影 AO）
   *   - 扎入河床 y = -1.10 的樟木拴船桩 + 悬垂麻绳（TubeGeometry 悬链线）
   *   - 岸边草叶编织竹篮、半成品草叶小船与油灯陶罐（位于 -4.72, 2.48）
   * ========================================================================== */
  const leafBoatTex = createLeafBoatTex(THREE, tracker);
  const boatLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: leafBoatTex,
    color: 0x70c67c,
    emissive: new THREE.Color(0x14482a),
    emissiveIntensity: 0.22,
    roughness: 0.48,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const boatRibMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ce28f,
    roughness: 0.52,
  }));

  // 泊岸草叶小船与茶点摊专用暖琥珀竹骨宣纸灯笼贴图（深棕竹骨不发光，严控防烧白！）
  const miniLanternMaps = (() => {
    const cMap = makeSafeCanvas(128, 128);
    const cEm = makeSafeCanvas(128, 128);
    if (!cMap || !cEm) return { map: null, emissiveMap: null };
    const drawPass = (ctx2, isEm) => {
      const g = ctx2.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0.0, isEm ? '#6b2c0a' : '#8b4214');
      g.addColorStop(0.26, isEm ? '#c96d1e' : '#d6822c');
      g.addColorStop(0.50, isEm ? '#e69838' : '#ebb254');
      g.addColorStop(0.74, isEm ? '#c4661a' : '#d27c28');
      g.addColorStop(1.0, isEm ? '#642808' : '#823b12');
      ctx2.fillStyle = g;
      ctx2.fillRect(0, 0, 128, 128);
      // 深棕竹骨横肋与竖骨（emissiveMap 涂纯黑绝不发光）
      ctx2.strokeStyle = isEm ? '#000000' : '#2d1609';
      ctx2.lineWidth = 2.4;
      for (let y = 22; y < 114; y += 22) {
        ctx2.beginPath(); ctx2.moveTo(0, y); ctx2.lineTo(128, y); ctx2.stroke();
      }
      ctx2.lineWidth = 3.2;
      for (let x = 0; x <= 128; x += 32) {
        ctx2.beginPath(); ctx2.moveTo(x, 0); ctx2.lineTo(x, 128); ctx2.stroke();
      }
      ctx2.fillStyle = isEm ? '#000000' : '#32190b';
      ctx2.fillRect(0, 0, 128, 10);
      ctx2.fillRect(0, 118, 128, 10);
    };
    drawPass(cMap.getContext('2d'), false);
    drawPass(cEm.getContext('2d'), true);
    const mTex = new THREE.CanvasTexture(cMap);
    if ('SRGBColorSpace' in THREE) mTex.colorSpace = THREE.SRGBColorSpace;
    mTex.needsUpdate = true;
    const eTex = new THREE.CanvasTexture(cEm);
    if ('SRGBColorSpace' in THREE) eTex.colorSpace = THREE.SRGBColorSpace;
    eTex.needsUpdate = true;
    return { map: tracker.tex(mTex), emissiveMap: tracker.tex(eTex) };
  })();

  const miniLanternPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(miniLanternMaps.map ? { map: miniLanternMaps.map } : {}),
    ...(miniLanternMaps.emissiveMap ? { emissiveMap: miniLanternMaps.emissiveMap } : {}),
    color: 0xe6b676,
    emissive: new THREE.Color(0xdc7e22),
    emissiveIntensity: 0.72,
    roughness: 0.56,
  }));

  // P1-1：叶舟正下方深翡翠水面暗影椭圆（under-hull depth AO，depthWrite: false，紧贴船底消除漂浮感）
  const underHullAoTex = (() => {
    const c = makeSafeCanvas(128, 64);
    if (!c) return null;
    const ctx2 = c.getContext('2d');
    if (!ctx2) return null;
    ctx2.clearRect(0, 0, 128, 64);
    ctx2.save();
    ctx2.translate(64, 32);
    ctx2.scale(1.0, 0.50);
    const rg = ctx2.createRadialGradient(0, 0, 6, 0, 0, 58);
    rg.addColorStop(0.0, 'rgba(2, 22, 24, 0.80)');
    rg.addColorStop(0.45, 'rgba(3, 28, 30, 0.52)');
    rg.addColorStop(0.78, 'rgba(4, 34, 36, 0.16)');
    rg.addColorStop(1.0, 'rgba(4, 34, 36, 0.0)');
    ctx2.fillStyle = rg;
    ctx2.beginPath();
    ctx2.arc(0, 0, 58, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();
  const underHullAoGeo = tracker.geo(new THREE.PlaneGeometry(1.36, 0.44));
  underHullAoGeo.rotateX(-Math.PI * 0.5);
  const underHullAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(underHullAoTex ? { map: underHullAoTex } : { color: 0x021618 }),
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  // P0-4：真·外展收尖编织草叶船舷壳（从龙骨自然外展并在首尾优雅收尖拼合，舱底板与坐板严缩入壳内 >= 1.5cm 绝不戳出绿叶船壳！）
  const leafWallShape = new THREE.Shape();
  leafWallShape.moveTo(-0.56, 0.14);
  leafWallShape.quadraticCurveTo(-0.26, -0.02, 0.0, -0.03);
  leafWallShape.quadraticCurveTo(0.28, -0.02, 0.58, 0.16);
  leafWallShape.quadraticCurveTo(0.26, 0.125, 0.0, 0.125);
  leafWallShape.quadraticCurveTo(-0.24, 0.125, -0.56, 0.14);
  function buildPinchedLeafSideGeo(sideSign) {
    const g = tracker.geo(new THREE.ExtrudeGeometry(leafWallShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    g.translate(0, 0, -0.009);
    const pa = g.attributes.position;
    const ua = new Float32Array(pa.count * 2);
    for (let i = 0; i < pa.count; i++) {
      const vx = pa.getX(i);
      const vy = pa.getY(i);
      const vz = pa.getZ(i);
      const u = THREE.MathUtils.clamp((vx - 0.01) / 0.57, -1, 1);
      const belly = Math.pow(Math.max(0, 1.0 - u * u), 0.74);
      const keelY = -0.022 + 0.175 * u * u;
      const yNorm = THREE.MathUtils.clamp((vy - keelY) / 0.145, 0, 1);
      const flareZ = (0.040 + 0.105 * Math.pow(yNorm, 0.72)) * belly;
      pa.setXYZ(i, vx, vy + 0.015, vz + sideSign * flareZ);
      ua[i * 2] = (vx + 0.56) / 1.14;
      ua[i * 2 + 1] = (vy + 0.04) / 0.22;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(ua, 2));
    pa.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  }
  const leafLeftGeo = buildPinchedLeafSideGeo(-1);
  const leafRightGeo = buildPinchedLeafSideGeo(1);

  const keelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.15, 0),
    new THREE.Vector3(-0.22, 0.01, 0),
    new THREE.Vector3(0.0, -0.01, 0),
    new THREE.Vector3(0.24, 0.02, 0),
    new THREE.Vector3(0.58, 0.17, 0),
  ]);
  const keelGeo = tracker.geo(new THREE.TubeGeometry(keelCurve, 16, 0.024, 7, false));

  const prowHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 0.11, 0),
    new THREE.Vector3(0.48, 0.30, 0),
    new THREE.Vector3(0.56, 0.36, 0),
    new THREE.Vector3(0.60, 0.30, 0),
  ]);
  const prowHookGeo = tracker.geo(new THREE.TubeGeometry(prowHookCurve, 12, 0.011, 6, false));

  const miniLanternGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.01),
    new THREE.Vector2(0.056, 0.055),
    new THREE.Vector2(0.052, 0.105),
    new THREE.Vector2(0.030, 0.135),
    new THREE.Vector2(0.002, 0.142),
  ], 10));

  // 梭形收缩内舱竹底板（长 0.40m、宽 0.105m 随首尾弧收，y=0.044 严收于船壳内零穿底戳舷！）
  const boatFloorShape = new THREE.Shape();
  boatFloorShape.moveTo(-0.20, 0);
  boatFloorShape.quadraticCurveTo(-0.10, 0.052, 0.0, 0.054);
  boatFloorShape.quadraticCurveTo(0.10, 0.052, 0.20, 0);
  boatFloorShape.quadraticCurveTo(0.10, -0.052, 0.0, -0.054);
  boatFloorShape.quadraticCurveTo(-0.10, -0.052, -0.20, 0);
  const boatFloorGeo = tracker.geo(new THREE.ExtrudeGeometry(boatFloorShape, { depth: 0.016, bevelEnabled: false, curveSegments: 10 }));
  boatFloorGeo.rotateX(Math.PI * 0.5);
  boatFloorGeo.translate(0, 0.008, 0);
  // 收缩内舱竹坐板（宽 0.172m 严格内收于船舷净宽 0.206m 内，留足 >= 1.7cm 安全边距！）
  const boatSeatGeo = tracker.geo(new THREE.BoxGeometry(0.084, 0.018, 0.172));

  function buildMooredLeafBoat({ x, z, ry, scale = 1.0, stakeX, stakeZ, phase }) {
    const boatRoot = new THREE.Group();
    boatRoot.position.set(x, -0.412, z);
    boatRoot.rotation.y = ry;
    boatRoot.scale.setScalar(scale);

    // 左右外展收尖围合成水密空心舟形的编织草叶船舷
    const leftSide = new THREE.Mesh(leafLeftGeo, boatLeafMat);
    const rightSide = new THREE.Mesh(leafRightGeo, boatLeafMat);

    const keel = new THREE.Mesh(keelGeo, boatRibMat);
    const floorSlat = new THREE.Mesh(boatFloorGeo, bambooMat);
    floorSlat.position.set(0, 0.044, 0);
    const seat = new THREE.Mesh(boatSeatGeo, bambooRimMat);
    seat.position.set(-0.04, 0.088, 0);

    // 船头弧形竹灯钩 + 控曝暖橘竹骨纸灯 + 克制柔晕
    const hook = new THREE.Mesh(prowHookGeo, bambooRimMat);
    const lantern = new THREE.Mesh(miniLanternGeo, miniLanternPaperMat);
    lantern.position.set(0.60, 0.16, 0);
    const lanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.056, 0.038, 6)), camphorDarkMat);
    lanternCap.position.set(0.60, 0.31, 0);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xe89034,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.60, 0.23, 0);
    halo.scale.set(0.28, 0.28, 1);

    // P1-1：贴近水面的船底深翡翠暗影椭圆（under-hull depth AO，depthWrite: false，紧贴船底消除漂浮感）
    const hullShadow = new THREE.Mesh(underHullAoGeo, underHullAoMat);
    hullShadow.name = 'moored_leaf_boat_under_hull_ao';
    hullShadow.position.set(0.02, -0.004, 0);
    hullShadow.renderOrder = 3;

    boatRoot.add(leftSide, rightSide, keel, floorSlat, seat, hook, lantern, lanternCap, halo, hullShadow);
    group.add(boatRoot);

    // 扎实嵌入水际河床与石岸的樟木拴船木桩 + 顶部锻铁护箍 + 铆固石岸铸铁系缆环 + 7 点自然重力悬链线麻绳（零悬空直插石壁缝！）
    if (typeof stakeX === 'number' && typeof stakeZ === 'number') {
      const stakeTopY = 0.20;
      const stakeH = 1.32;
      const stake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.092, stakeH, 10)), camphorDarkMat);
      stake.position.set(stakeX, stakeTopY - stakeH * 0.5, stakeZ);
      stake.castShadow = true;
      // 桩顶倒角铸铁护帽与箍环
      const stakeCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.076, 0.04, 10)), forgedIronMat);
      stakeCap.position.set(stakeX, stakeTopY + 0.02, stakeZ);
      const ironBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.076, 0.014, 6, 14)), forgedIronMat);
      ironBand.rotation.x = Math.PI * 0.5;
      ironBand.position.set(stakeX, 0.13, stakeZ);
      // 紧铆于木桩临水侧的铸铁系缆圆盘座与 U 型铁环
      const ringMount = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.052, 0.032, 10)), forgedIronMat);
      ringMount.rotation.x = Math.PI * 0.5;
      ringMount.position.set(stakeX, 0.06, stakeZ + 0.068);
      const mooringIronRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.013, 6, 14)), forgedIronMat);
      mooringIronRing.position.set(stakeX, 0.03, stakeZ + 0.095);
      // 石岸立面同步铆入加固铸铁墙环（z = 3.405 严密贴合北岸块石驳墙外立面，视觉稳固咬合）
      const wallPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.102, 0.045, 10)), forgedIronMat);
      wallPlate.rotation.x = Math.PI * 0.5;
      wallPlate.position.set(stakeX, -0.02, 3.405);
      const wallRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.016, 6, 14)), forgedIronMat);
      wallRing.position.set(stakeX, -0.06, 3.445);
      const wrapRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.017, 6, 12)), hempRopeMat);
      wrapRing.rotation.x = Math.PI * 0.5;
      wrapRing.position.set(stakeX, 0.08, stakeZ);
      group.add(stake, stakeCap, ironBand, ringMount, mooringIronRing, wallPlate, wallRing, wrapRing);

      // 小船尾部系缆铜扣环与绕结
      const sternX = x - Math.cos(ry) * 0.48 * scale;
      const sternZ = z + Math.sin(ry) * 0.48 * scale;
      const sternEye = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.008, 6, 10)), brassMat);
      sternEye.position.set(sternX, -0.285, sternZ);
      group.add(sternEye);

      // 7 点自然重力松弛悬链线麻绳（从木桩铸铁环垂弧轻掠水面再上翘系紧船尾铜扣，告别生硬笔直斜杆！）
      const p0 = new THREE.Vector3(stakeX, 0.02, stakeZ + 0.095);
      const pEnd = new THREE.Vector3(sternX, -0.285, sternZ);
      const ropePts = [];
      for (let s = 0; s <= 6; s++) {
        const u = s / 6;
        const px = THREE.MathUtils.lerp(p0.x, pEnd.x, u);
        const pz = THREE.MathUtils.lerp(p0.z, pEnd.z, u);
        const linY = THREE.MathUtils.lerp(p0.y, pEnd.y, u);
        const sag = 4.0 * u * (1.0 - u) * 0.24; // 清晰柔和的自然重力垂弧（最低点贴近水面 y ≈ -0.37）
        ropePts.push(new THREE.Vector3(px, Math.max(-0.375, linY - sag), pz));
      }
      const ropeCurve = new THREE.CatmullRomCurve3(ropePts);
      const ropeMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ropeCurve, 18, 0.013, 6, false)), hempRopeMat);
      group.add(ropeMesh);
    }

    return {
      root: boatRoot,
      baseX: x,
      baseY: -0.412,
      baseZ: z,
      baseRy: ry,
      haloMat,
      phase,
    };
  }

  const mooredBoats = [
    // 西泊岸主景（木桩外置 z = 3.74 清晰脱离北岸压顶石沿 3.51，配铸铁系缆环 + 悬链垂弧麻绳）
    buildMooredLeafBoat({ x: -4.85, z: 4.30, ry: 0.26, scale: 1.24, stakeX: -5.32, stakeZ: 3.74, phase: 0.2 }),
    buildMooredLeafBoat({ x: -3.55, z: 4.65, ry: -0.22, scale: 1.16, stakeX: -3.95, stakeZ: 3.74, phase: 1.9 }),
    // 东泊岸对称呼应景（木桩统一外置 z = 3.74，彻底避开 3 号船头灯与缆绳穿石）
    buildMooredLeafBoat({ x: 4.85, z: 4.32, ry: -0.28, scale: 1.22, stakeX: 4.52, stakeZ: 3.74, phase: 4.7 }),
    buildMooredLeafBoat({ x: 6.36, z: 4.76, ry: 0.16, scale: 1.12, stakeX: 6.58, stakeZ: 3.74, phase: 5.8 }),
  ];

  // 岸边编船竹篮小景（位于 x = -4.72, z = 2.48，紧靠北溪岸）
  const weavingNook = new THREE.Group();
  weavingNook.position.set(-4.72, streetY, 2.48);
  const basketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.35, 0.34),
    new THREE.Vector2(0.31, 0.36),
    new THREE.Vector2(0.28, 0.16),
    new THREE.Vector2(0.20, 0.03),
    new THREE.Vector2(0.002, 0.03),
  ], 16));
  const reedBasket = new THREE.Mesh(basketGeo, bambooMat);
  reedBasket.castShadow = true;
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.335, 0.018, 6, 20)), bambooRimMat);
  basketRim.rotation.x = Math.PI * 0.5;
  basketRim.position.y = 0.35;
  weavingNook.add(reedBasket, basketRim);

  // 竹篮内斜插新鲜青绿菖蒲/草叶原料簇
  const reedBundle = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'birch',
    width: 0.56,
    height: 0.54,
    depth: 0.56,
    layers: 5,
    color: 0xc2eab4,
    swayAmp: 0.03,
    seed: 931,
    withShadow: false,
  });
  reedBundle.position.set(0, 0.26, 0);
  weavingNook.add(reedBundle);
  foliageItems.push(reedBundle);

  // 篮旁矮竹凳 + 刚折好的小巧草叶模型舟与油纸小罐
  const lowBench = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.06, 0.34)), cedarWarmMat);
  lowBench.position.set(0.62, 0.32, 0.04);
  [-0.24, 0.24].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.32, 0.28)), camphorDarkMat);
    leg.position.set(0.62 + lx, 0.16, 0.04);
    weavingNook.add(leg);
  });
  const sampleBoat = new THREE.Mesh(leafLeftGeo, boatLeafMat);
  sampleBoat.scale.setScalar(0.46);
  sampleBoat.position.set(0.56, 0.38, 0.04);
  sampleBoat.rotation.set(0.25, 0.35, 0);
  const oilPot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.072, 0.12, 10)), copperMat);
  oilPot.position.set(0.84, 0.41, 0.02);
  const nookShadow = H.createContactShadowDecal(tracker, { w: 1.65, d: 0.92, opacity: 0.42, y: streetShadowY - streetY, shape: 'rect' });
  nookShadow.position.set(0.32, streetShadowY - streetY, 0.02);
  weavingNook.add(lowBench, sampleBoat, oilPot, nookShadow);
  group.add(weavingNook);

  /* ==========================================================================
   * 【R5-3】定制招牌物 ②：方案 C 12辐木轮麻布篷匠人花艺手推车 + 伴生茶点矮案（x = 10.95, z = -2.42）
   *   彻底消灭旧版蓝白条纹遮阳棚，与烤炉肉饼铺（方案 A）实现 A+C 层次混搭！
   *   避开古樟石台(z <= -3.61)与东侧路灯(12.6, -2.85)，完整保留交互点 ② @ (11.35, -0.70)
   * ========================================================================== */
  const teaStallGroup = new THREE.Group();
  teaStallGroup.name = 'chenglan_tea_weaving_stall';
  teaStallGroup.position.set(10.42, streetY, -2.42);
  group.add(teaStallGroup);

  const teaWagon = H.createArtisanWagonStall(tracker, {
    width: 2.30,
    depth: 1.40,
    tarpColor: 0xeae0cc,
    accentColor: 0x264c78,
    waresType: 'florist',
    scale: 0.90,
    withLight: false,
    withShadow: true,
  });
  teaWagon.name = 'chenglan_artisan_florist_wagon';
  teaStallGroup.add(teaWagon);

  // 车前伴生樟木茶点案台（Ultra-3A 比例校准：桌面顶高精确 0.75m 贴合 1.65m 角色人体工程学，居中于 z_local = +1.22 -> world z = -1.20，避开推车前檐与交互点！）
  const teaTableGroup = new THREE.Group();
  teaTableGroup.position.set(0, 0, 1.22);
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.055, 0.54)), cedarWarmMat);
  tableTop.position.set(0, 0.7225, 0);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.085, 0.44)), camphorDarkMat);
  tableApron.position.set(0, 0.66, 0);
  [[-0.58, -0.20], [0.58, -0.20], [-0.58, 0.20], [0.58, 0.20]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.70, 0.06)), camphorDarkMat);
    leg.position.set(lx, 0.35, lz);
    leg.castShadow = true;
    const footShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.072, 0.045, 0.072)), brassMat);
    footShoe.position.set(lx, 0.0225, lz);
    teaTableGroup.add(leg, footShoe);
  });
  const tableStretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.04, 0.04)), camphorDarkMat);
  tableStretcher.position.set(0, 0.20, 0);
  teaTableGroup.add(
    tableTop,
    tableApron,
    tableStretcher,
    H.createContactShadowDecal(tracker, { w: 1.50, d: 0.68, opacity: 0.38, y: streetShadowY - streetY, shape: 'rect' })
  );
  teaStallGroup.add(teaTableGroup);

  // 桌面器物 ①：H.createTeaServiceSet 暖瓷茶碗点心组（精确落座桌面 y = 0.752）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.78,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf1e8d6,
    goldColor: 0xd9ad56,
    accentBlue: 0x245276,
  });
  teaService.position.set(-0.42, 0.752, 0.02);
  teaService.rotation.y = 0.18;
  teaTableGroup.add(teaService);

  // 桌面器物 ②：冒细白热气的双层竹蒸笼（LatheGeometry）+ 锤纹烤饼铜盘（LatheGeometry）
  const steamerGroup = new THREE.Group();
  steamerGroup.position.set(0.02, 0.752, -0.10);
  const tierGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.145, 0.085, 18));
  const bandGeo = tracker.geo(new THREE.TorusGeometry(0.148, 0.009, 6, 20));
  for (let t = 0; t < 2; t++) {
    const tier = new THREE.Mesh(tierGeo, bambooMat);
    tier.position.y = 0.043 + t * 0.088;
    const band = new THREE.Mesh(bandGeo, bambooRimMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.082 + t * 0.088;
    steamerGroup.add(tier, band);
  }
  const lidGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.15, 0.0),
    new THREE.Vector2(0.138, 0.028),
    new THREE.Vector2(0.068, 0.052),
    new THREE.Vector2(0.002, 0.062),
  ], 18));
  const steamerLid = new THREE.Mesh(lidGeo, bambooMat);
  steamerLid.position.y = 0.176;
  const lidHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 12, Math.PI)), bambooRimMat);
  lidHandle.position.y = 0.232;
  steamerGroup.add(steamerLid, lidHandle);

  // 竹蒸笼袅袅细白热气 Sprite 池
  const steamerWisps = [];
  for (let i = 0; i < 6; i++) {
    const isPan = i >= 4;
    const wm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: isPan ? 0xfff3de : 0xf7fbff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }));
    const ws = new THREE.Sprite(wm);
    if (isPan) {
      ws.position.set(0.06 + (i - 4.5) * 0.045, 0.12, 0.24);
    } else {
      ws.position.set((i - 1.5) * 0.025, 0.28 + i * 0.07, 0);
    }
    ws.scale.set(0.14, 0.18, 1);
    steamerGroup.add(ws);
    steamerWisps.push({ sprite: ws, mat: wm, phase: i * 1.35, isPan });
  }
  teaTableGroup.add(steamerGroup);

  // 烤饼铜盘与 5 枚焦糖褐立体鼓肚酥饼（紧贴 0.75m 桌面）
  const copperTrayGroup = new THREE.Group();
  copperTrayGroup.position.set(0.08, 0.752, 0.13);
  const copperPanGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.168, 0.028),
    new THREE.Vector2(0.158, 0.032),
    new THREE.Vector2(0.125, 0.007),
    new THREE.Vector2(0.002, 0.007),
  ], 18));
  copperTrayGroup.add(new THREE.Mesh(copperPanGeo, copperMat));

  const puffedPieGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.054, 0.008),
    new THREE.Vector2(0.058, 0.018),
    new THREE.Vector2(0.054, 0.026),
    new THREE.Vector2(0.038, 0.033),
    new THREE.Vector2(0.018, 0.036),
    new THREE.Vector2(0.002, 0.038),
  ], 16));
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2 + 0.22;
    const pie = new THREE.Mesh(puffedPieGeo, pastryGoldMat);
    pie.position.set(Math.cos(a) * 0.062, 0.008 + (p % 2) * 0.010, Math.sin(a) * 0.062);
    pie.rotation.set((p % 2 === 0 ? 0.08 : -0.06), a, (p - 2) * 0.05);
    pie.castShadow = true;
    copperTrayGroup.add(pie);
  }
  teaTableGroup.add(copperTrayGroup);

  // 桌面器物 ③：H.createDetailedBookstack 澄岚镇志手抄册与草叶编织图谱
  const weavingBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.64,
    seed: 82,
    withShadow: true,
  });
  weavingBooks.position.set(0.42, 0.752, 0.02);
  weavingBooks.rotation.y = -0.28;
  teaTableGroup.add(weavingBooks);

  // 摊前两张提亮暖蜜橡木茶凳（精准对齐茶桌 z = -1.20，座高精确校准至 0.44m！）
  const stoolHoneyTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc28f58,
    map: warmPlankMap,
    bumpMap: walnutBump,
    bumpScale: 0.012,
    roughnessMap: walnutRough,
    roughness: 0.62,
    metalness: 0.03,
  }));
  const stoolHoneyLegMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8f623c,
    map: warmPlankMap,
    bumpMap: walnutBump,
    bumpScale: 0.012,
    roughness: 0.68,
    metalness: 0.03,
  }));
  [[9.48, -1.20], [11.36, -1.20]].forEach(([sx, sz]) => {
    const sg = new THREE.Group();
    sg.position.set(sx, streetY, sz);
    const seat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.19, 0.045, 14)), stoolHoneyTopMat);
    seat.position.y = 0.418;
    seat.castShadow = true;
    seat.receiveShadow = true;
    sg.add(seat);
    // 三腿加固矮横拉档圆环（严密咬合在三根斜腿中下部 y = 0.15）
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.122, 0.015, 6, 18)), stoolHoneyLegMat);
    stretcher.rotation.x = Math.PI * 0.5;
    stretcher.position.y = 0.15;
    stretcher.castShadow = true;
    sg.add(stretcher);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.3;
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 8)), stoolHoneyLegMat);
      leg.position.set(Math.cos(a) * 0.13, 0.21, Math.sin(a) * 0.13);
      leg.rotation.z = -Math.cos(a) * 0.12;
      leg.rotation.x = Math.sin(a) * 0.12;
      sg.add(leg);
    }
    sg.add(H.createContactShadowDecal(tracker, { w: 0.64, d: 0.64, opacity: 0.38, y: streetShadowY - streetY }));
    group.add(sg);
  });

  /* ==========================================================================
   * 【R5-4】定制招牌物 ③：大公告栏与《澄岚水镇悬赏图》迁至镇西空墙净空位（x = -16.85, z = -3.05, ry = 0）
   *   彻底撤离公会右窗与肉饼摊左柱/烤炉间的窄缝，坐落镇西半木商屋前空墙净空位，零挡窗零碰撞！
   * ========================================================================== */
  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'chenglan_scenic_gallery';
  galleryGroup.position.set(-16.85, streetY, -2.84);
  galleryGroup.rotation.y = 0;
  group.add(galleryGroup);

  galleryGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.68, d: 1.15, opacity: 0.44, y: streetShadowY - streetY, shape: 'rect' })
  );

  // Ultra-3A 八角斜面倒角青石柱础（告别简陋方砖！）
  const galPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.185, 0.07),
    new THREE.Vector2(0.162, 0.11),
    new THREE.Vector2(0.155, 0.18),
    new THREE.Vector2(0.125, 0.24),
    new THREE.Vector2(0.002, 0.25),
  ], 8));
  galPlinthGeo.rotateY(Math.PI / 8);
  [-1.08, 1.08].forEach((px) => {
    const plinth = new THREE.Mesh(galPlinthGeo, bluestoneMat);
    plinth.position.set(px, 0, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 2.22, 0.13)), camphorDarkMat);
    post.position.set(px, 1.22, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.045, 0.18)), brassMat);
    collar.position.set(px, 2.26, 0);
    galleryGroup.add(plinth, post, collar);
  });

  const galBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 1.28, 0.09)), camphorDarkMat);
  galBack.position.set(0, 1.44, 0);
  galBack.castShadow = true;
  const galLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.075, 0.20)), cedarWarmMat);
  galLedge.position.set(0, 0.78, 0.04);
  const galTopBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.10, 0.22)), camphorDarkMat);
  galTopBeam.position.set(0, 2.16, 0);
  galleryGroup.add(galBack, galLedge, galTopBeam);

  // 青瓦双坡防雨小檐
  const eaveF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.56, 0.075, 0.52)), slateEaveMat);
  eaveF.position.set(0, 2.40, 0.18);
  eaveF.rotation.x = 0.44;
  eaveF.castShadow = true;
  const eaveB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.56, 0.075, 0.48)), slateEaveMat);
  eaveB.position.set(0, 2.40, -0.16);
  eaveB.rotation.x = -0.44;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.065, 0.085)), brassMat);
  eaveRidge.position.set(0, 2.54, 0.01);
  galleryGroup.add(eaveF, eaveB, eaveRidge);

  // 左侧主画卷：清晰重绘《澄岚水镇悬赏图》+ 雕刻金边木框 + 顶部暖黄黄铜展画灯杆
  const bountyMapTex = createChenglanBountyMapTex(THREE, tracker, H);
  const mapFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.94, 0.055)), brassMat);
  mapFrame.position.set(-0.34, 1.44, 0.055);
  const mapPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.16, 0.86)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: bountyMapTex, roughness: 0.62, metalness: 0.04 }))
  );
  mapPlane.position.set(-0.34, 1.44, 0.086);
  const lightBarStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6)), brassMat);
  lightBarStem.rotation.x = Math.PI * 0.5;
  lightBarStem.position.set(-0.34, 1.98, 0.12);
  const lightBarHood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.54, 8)), brassMat);
  lightBarHood.rotation.z = Math.PI * 0.5;
  lightBarHood.position.set(-0.34, 1.98, 0.20);
  const galGlowStripMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf9a }));
  const galGlowStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.014, 0.02)), galGlowStripMat);
  galGlowStrip.position.set(-0.34, 1.96, 0.20);
  galleryGroup.add(mapFrame, mapPlane, lightBarStem, lightBarHood, galGlowStrip);

  // 右侧展区：手绘澄岚镇风物布告
  const chronTex = createChenglanChronicleTex(THREE, tracker, H);
  const chronFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.94, 0.045)), brassMat);
  chronFrame.position.set(0.62, 1.44, 0.055);
  const chronPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.65, 0.87)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: chronTex, roughness: 0.68, metalness: 0.04 }))
  );
  chronPlane.position.set(0.62, 1.44, 0.082);
  galleryGroup.add(chronFrame, chronPlane);

  // 公告栏下方立体雕花木花箱 + 3D 绿叶/淡冰蓝风铃草/香槟金/柔和奶油白花苞（严控反照率 <= 0.82）
  const galPlanter = buildSculptedFlowerPlanter({
    w: 1.48,
    h: 0.30,
    d: 0.36,
    flowerHexes: [0x7cb0d8, 0xd4ae62, 0xd0c6b2],
    seed: 941,
  });
  galPlanter.position.set(0, 0, 0.24);
  galleryGroup.add(galPlanter);

  /* ==========================================================================
   * 【R6】次级微细节：岸边立体雕木花箱 + 湿石岸缘自然散落物
   * ========================================================================== */

  // 1. 溪岸 3 组立体雕木花箱（西花箱微调至 -5.82, w=1.10 为左码头白桦树池 (-7.35, 2.34) 留足 >= 0.46m 净空，零穿模！）
  [
    { x: -5.82, z: 2.32, w: 1.10, hexes: [0x76aed8, 0xd4ae62, 0xd0c6b2], seed: 951 },
    { x:  6.22, z: 2.38, w: 1.16, hexes: [0x82b6dc, 0xcfa458, 0xd2c8b6], seed: 952 },
    { x: 11.45, z: 2.34, w: 1.24, hexes: [0x6a9cd0, 0xd4b064, 0xcdc4b2], seed: 953 },
  ].forEach((pb) => {
    const pg = buildSculptedFlowerPlanter({
      w: pb.w,
      h: 0.34,
      d: 0.38,
      flowerHexes: pb.hexes,
      seed: pb.seed,
    });
    pg.position.set(pb.x, streetY, pb.z);
    pg.add(
      H.createContactShadowDecal(tracker, { w: pb.w + 0.24, d: 0.62, opacity: 0.40, y: streetShadowY - streetY, shape: 'rect' })
    );
    group.add(pg);
  });

  // 2. 为保留的 2 组街边净空花箱补缀清爽绿藤（同步南移至 [0.75, -2.62] 与 [14.25, -2.62] 严密贴合脱离北路缘石的花箱前沿！）
  [
    { x: 0.75,  z: -2.62, style: 'ivy', seed: 961 },
    { x: 14.25, z: -2.62, style: 'ivy', seed: 964 },
  ].forEach((eb) => {
    const fl = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: eb.style,
      width: 0.92,
      height: 0.38,
      depth: 0.15,
      layers: 4,
      seed: eb.seed,
      swayAmp: 0.042,
      withShadow: false,
    });
    fl.position.set(eb.x, 0.44, eb.z);
    group.add(fl);
    foliageItems.push(fl);
  });

  // 3. 湿石岸缘自然散落物（H.createGroundScatterCluster：花瓣、枫柳落叶、湿润溪卵石、柔和岸石青苔）
  const scatterSpecs = [
    // 飘落花瓣：散落于茶点摊、镇西画廊与溪岸花箱周边（y = 0.024 严高于 mainStreet 0.010）
    { x: 11.05, z: -1.45, opts: { type: 'petals', count: 22, width: 3.2, depth: 1.5, scale: 0.98, y: 0.024, seed: 201 } },
    { x: -16.85, z: -2.45, opts: { type: 'petals', count: 18, radius: 1.6, scale: 0.94, y: 0.024, seed: 202 } },
    { x: -5.45, z: 2.10,  opts: { type: 'petals', count: 20, radius: 2.0, scale: 0.96, y: 0.024, seed: 203 } },
    // 枫柳落叶：沿着桥头石板、古樟树前与溪岸飘散
    { x: 9.65,  z: -1.65, opts: { type: 'leaves', count: 24, width: 4.8, depth: 2.2, scale: 0.92, y: 0.024, seed: 301 } },
    { x: -0.25, z: 2.15,  opts: { type: 'leaves', count: 18, width: 5.2, depth: 1.1, scale: 0.88, y: 0.024, seed: 302 } },
    { x: -13.2, z: 1.95,  opts: { type: 'leaves', count: 18, width: 4.6, depth: 1.2, scale: 0.90, y: 0.024, seed: 303 } },
    // （P1-2：已彻底移除石板主街与肉饼摊前无底影的扁灰椭圆石片贴纸 pebbles，还青石板街干净干爽的石材铺装质感）
    // 柔和岸石青苔枕（自然替代原场景 28 块粗糙十二面体青苔；井台青苔同步迁至 -5.85, -2.55）
    { x: -10.5, z: 3.12,  opts: { type: 'moss', count: 18, width: 14.0, depth: 0.46, scale: 0.72, color: 0x3a6b42, y: 0.16, seed: 501 } },
    { x: 11.2,  z: 3.12,  opts: { type: 'moss', count: 16, width: 13.0, depth: 0.46, scale: 0.72, color: 0x3f7044, y: 0.16, seed: 502 } },
    { x: -5.85, z: -2.55, opts: { type: 'moss', count: 10, radius: 1.55, scale: 0.56, color: 0x3b6c40, y: 0.12, seed: 503 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, sc.yOff || 0, sc.z);
    if (sc.flattenY) cluster.scale.y = sc.flattenY;
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【R8】2 处原著澄岚旅居日常 [E] 微交互（间距全部 >= 2.88m，严格位于 walkBounds 内）
   *   1. chenglan_moored_leaf_boats @ (-4.65, +1.55) r = 1.70
   *   2. chenglan_tea_weaving_stall @ (+7.05, -0.95) r = 1.65
   * ========================================================================== */
  const fxState = {
    boatBurstTimer: 0,
    boatBurstTotal: 4.4,
    boatDialogIdx: 0,

    teaBurstTimer: 0,
    teaBurstTotal: 4.2,
    teaDialogIdx: 0,
  };

  const mooredBoatLines = [
    '几艘用新鲜菖蒲与宽叶折好的草叶小船静静泊在岸边，船头系着小巧的暖黄油纸灯。麻绳随水波一紧一松，映得整条澄岚溪都软和下来。',
    '竹篮里还留着半折好的宽叶和一卷细麻线。……白天在北林和影豺周旋，傍晚蹲在溪边看人折草叶小船，这种反差倒意外地让人安心。',
    '水面上几盏迷你纸灯轻轻晃着，把岸石的倒影扯成一缕缕暖金色。不用压着魔力算计魔兽的扑击路线，只听溪水声发会儿呆，其实挺奢侈的。',
    '折草叶船的手艺看着简单，可要让船身在溪里漂得稳又不进水，叶脉的折痕得掐得很准。改天回霁馆，顺手折两只带给霁岚看看吧。',
  ];

  const teaWeavingLines = [
    '木牌上画着草叶船的三步折法，旁边写着「桂花芝麻烤饼四铜，青梅温茶两铜」。竹蒸笼掀开一角，白气混着桂花香往鼻尖直钻。',
    '案头上摊着一本翻旧了的《澄岚风物志》，书页里夹着干枯的樟树叶。页边有人用炭笔记着：暮色放船最宜从北岸石埠顺流送出。',
    '铜盘里的芝麻烤饼烤得焦黄酥脆。……霁岚今早又在院里扫完砂地就盯着空账本叹气，一会儿不如多买两块热饼带回霁馆当晚点。',
    '端起青花暖瓷杯吹了吹热气，青梅茶微酸带甜，正好压住春风里的干燥尘味。在澄岚住下的这三个月，大概是逃离王都后最平静的一段日子了。',
  ];

  // 永久隐藏全部悬浮硬棱八面体，地环仅在玩家靠近（< 2.15m）时柔显，远离严格 opacity = 0
  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    let ringMesh = null;
    let ringMat = null;
    if (m.group && Array.isArray(m.group.children)) {
      for (let i = 0; i < m.group.children.length; i++) {
        const ch = m.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMesh = ch;
          ringMat = ch.material;
          ringMat.uniforms.uOpacity.value = 0;
          ringMesh.visible = false;
        }
      }
    }
    m.group.position.set(x, 0.015, z); // 严格浮于 mainStreet 0.010 之上
    group.add(m.group);
    interactMarkers.push({ marker: m, x, z, ringMesh, ringMat });
  }
  addPropMarker(-4.65, 1.55, 0x86efac);
  addPropMarker(11.35, -0.70, 0xfcd34d);

  const interactables = [
    {
      id: 'chenglan_moored_leaf_boats',
      label: '细看溪畔泊岸的草叶小船与纸灯',
      prompt: '按 [E] 俯身细看溪畔泊岸的草叶小船与暖纸灯',
      x: -4.65,
      z: 1.55,
      radius: 1.70,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.boatBurstTimer = fxState.boatBurstTotal;
        playSfx('water');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xffcf78, intensity: 4.0, x: -4.55, y: 0.6, z: 4.25 });

        const msg = mooredBoatLines[fxState.boatDialogIdx % mooredBoatLines.length];
        fxState.boatDialogIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'chenglan_tea_weaving_stall',
      label: '驻足茶点小摊翻看草叶编织图谱与价目',
      prompt: '按 [E] 驻足暖灯茶点摊 · 翻看草叶编织图谱与价目',
      x: 11.35,
      z: -0.70,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.teaBurstTimer = fxState.teaBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde08a, intensity: 3.8, x: 11.05, y: 1.6, z: -2.32 });

        const msg = teaWeavingLines[fxState.teaDialogIdx % teaWeavingLines.length];
        fxState.teaDialogIdx++;
        notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 实时动态更新循环 update(dt, elapsed, env)（零每帧 GC）与完整释放 dispose()
   * ========================================================================== */
  let steamClock = 0;
  const flutterEnv = { windStrength: 0.3 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const rain = safeEnv.rainIntensity || 0;
    const wind = safeEnv.windStrength ?? 0.30;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const warmLv = 0.32 + dusk * 0.66 + night * 1.02;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互高亮衰减
    let boatBoost = 0;
    if (fxState.boatBurstTimer > 0) {
      fxState.boatBurstTimer = Math.max(0, fxState.boatBurstTimer - safeDt);
      boatBoost = Math.sin((1 - fxState.boatBurstTimer / fxState.boatBurstTotal) * Math.PI);
    }
    let teaBoost = 0;
    if (fxState.teaBurstTimer > 0) {
      fxState.teaBurstTimer = Math.max(0, fxState.teaBurstTimer - safeDt);
      teaBoost = Math.sin((1 - fxState.teaBurstTimer / fxState.teaBurstTotal) * Math.PI);
    }

    // 3. 雨天露天木面/瓦檐微湿高光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.46, rain);
    }

    // 4. 溪街雕花木铁提灯柱烛芯微颤 + 湿石暖黄倒影光池（严格控曝 <= 0.84 零烧白）
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'boat' ? boatBoost : cl.tag === 'tea' ? teaBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);
      for (const em of cl.postEmissiveMats) {
        em.emissiveIntensity = Math.min(0.84, em.emissiveIntensity);
      }
      for (const hm of cl.postHaloMats) {
        hm.opacity = Math.min(0.15, hm.opacity);
      }
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + cl.phase);
      if (cl.outerHaloMat) {
        cl.outerHaloMat.opacity = Math.min(0.20, (0.05 + warmLv * 0.09 + tagBoost * 0.06) * breath);
      }
      cl.poolMat.opacity = Math.min(
        0.38,
        (0.08 + warmLv * 0.16 + rain * 0.10 + tagBoost * 0.10) * breath
      );
    }

    // 5. 泊岸草叶小船随水波轻浮摇摆与船头纸灯微颤（严格控曝 <= 0.86，外层光晕 <= 0.14）
    miniLanternPaperMat.emissiveIntensity = Math.min(
      0.86,
      (0.46 + warmLv * 0.28 + boatBoost * 0.12 + teaBoost * 0.08) * (0.95 + 0.05 * Math.sin(elapsed * 5.2))
    );
    for (let i = 0; i < mooredBoats.length; i++) {
      const b = mooredBoats[i];
      const waveAmp = 1.0 + wind * 0.35 + boatBoost * 0.35;
      b.root.position.y = b.baseY + Math.sin(elapsed * 2.1 + b.phase) * 0.014 * waveAmp;
      b.root.position.z = b.baseZ + Math.cos(elapsed * 1.15 + b.phase) * 0.032;
      b.root.rotation.z = Math.sin(elapsed * 1.85 + b.phase) * 0.042 * waveAmp;
      b.root.rotation.x = Math.cos(elapsed * 1.55 + b.phase) * 0.030 * waveAmp;
      b.root.rotation.y = b.baseRy + Math.sin(elapsed * 0.9 + b.phase) * 0.050;

      const glowFlicker = 0.92 + 0.08 * Math.sin(elapsed * 5.4 + b.phase);
      b.haloMat.opacity = Math.min(0.14, (0.07 + warmLv * 0.05 + boatBoost * 0.03) * glowFlicker);
    }

    // 6. 茶点摊热气（单调时钟）、竹蒸笼与烤盘细白炊气、蓝染布帘、书堆铜书签与晾晒架微摆
    steamClock += safeDt * (1.0 + teaBoost * 0.95);
    teaService.update(steamClock);
    weavingBooks.update(elapsed);

    for (let i = 0; i < steamerWisps.length; i++) {
      const sw = steamerWisps[i];
      const cyc = ((steamClock * 0.38 + sw.phase) % 1.0);
      if (sw.isPan) {
        sw.sprite.position.y = 0.08 + cyc * 0.36;
        sw.sprite.position.x = 0.08 + Math.sin(elapsed * 1.8 + sw.phase) * 0.05 + cyc * wind * 0.12;
        const sc = 0.12 + cyc * (0.20 + teaBoost * 0.08);
        sw.sprite.scale.set(sc, sc * 1.2, 1);
        sw.mat.opacity = Math.sin(cyc * Math.PI) * (0.22 + teaBoost * 0.16);
      } else {
        sw.sprite.position.y = 0.28 + cyc * 0.42;
        sw.sprite.position.x = Math.sin(elapsed * 1.6 + sw.phase) * 0.045 + cyc * wind * 0.14;
        const sc = 0.10 + cyc * (0.18 + teaBoost * 0.08);
        sw.sprite.scale.set(sc, sc * 1.25, 1);
        sw.mat.opacity = Math.sin(cyc * Math.PI) * (0.24 + teaBoost * 0.18);
      }
    }

    if (typeof teaWagon.update === 'function') teaWagon.update(elapsed, safeEnv);
    for (let i = 0; i < rackHangItems.length; i++) {
      const rh = rackHangItems[i];
      rh.piv.rotation.z = Math.sin(elapsed * (2.1 + wind * 2.2) + rh.phase) * (0.04 + wind * 0.09);
    }

    // 7. 花箱垂藤、岸缘散落物与玩家靠近才柔显的地环（零悬浮菱形 Debug 标、零每帧临时对象分配）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const vineAmp = 0.045 + wind * 0.085;
    for (let i = 0; i < planterVines.length; i++) {
      const pv = planterVines[i];
      pv.pivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 1.6) + pv.phase) * vineAmp;
      pv.pivot.rotation.x = Math.cos(elapsed * 1.3 + pv.phase) * vineAmp * 0.45;
    }
    flutterEnv.windStrength = (boatBoost > 0.05 || teaBoost > 0.05) ? Math.max(wind, 0.56) : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }
    const playerX = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -0.2;
    const playerZ = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 0.8;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.marker.update(elapsed);
      if (im.ringMat) {
        const dist = Math.hypot(playerX - im.x, playerZ - im.z);
        const fade = THREE.MathUtils.clamp((2.15 - dist) / 1.15, 0, 1);
        const smooth = fade * fade * (3 - 2 * fade);
        const op = smooth * 0.28;
        im.ringMat.uniforms.uOpacity.value = op;
        if (im.ringMesh) im.ringMesh.visible = op > 0.004;
      }
    }
  }

  function dispose() {
    for (let i = 0; i < maskedCrudePlaceholders.length; i++) {
      try {
        maskedCrudePlaceholders[i].obj.visible = maskedCrudePlaceholders[i].prevVisible;
      } catch (_) {}
    }
    maskedCrudePlaceholders.length = 0;
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    planterVines.length = 0;
    scatterClusters.length = 0;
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
