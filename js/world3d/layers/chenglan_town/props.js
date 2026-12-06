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

/** 暖灯茶点小摊：蓝染印花布艺挑帘 CanvasTexture */
function createIndigoStallCanopyTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#214568' : '#f4ecd9';
    ctx.fillRect(i * sw, 0, sw + 1, 256);
    if (i % 2 === 0) {
      // 靛蓝织布暗菱纹
      ctx.fillStyle = 'rgba(244, 236, 217, 0.14)';
      for (let y = 18; y < 210; y += 32) {
        ctx.beginPath();
        ctx.arc(i * sw + sw * 0.5, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // 暖金织带与靛蓝包边底裙
  ctx.fillStyle = '#dcb262';
  ctx.fillRect(0, 220, 256, 10);
  ctx.fillStyle = '#193552';
  ctx.fillRect(0, 230, 256, 26);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 茶点小摊：手绘草叶折船图谱与肉饼茶点价目木牌 CanvasTexture */
function createTeaWeavingBoardTex(THREE, tracker) {
  const c = makeSafeCanvas(320, 448);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, 448);
  bg.addColorStop(0, '#362317');
  bg.addColorStop(1, '#26170f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 320, 448);

  // 暖金与靛蓝双道木牌边框
  ctx.strokeStyle = '#dfb564';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 296, 424);
  ctx.strokeStyle = 'rgba(186, 230, 212, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, 276, 404);

  // 顶部手绘草叶小船简图（三笔勾勒舟形与船头纸灯）
  ctx.strokeStyle = '#a7e8be';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(92, 68);
  ctx.quadraticCurveTo(160, 92, 228, 66);
  ctx.quadraticCurveTo(160, 48, 92, 68);
  ctx.stroke();
  ctx.fillStyle = '#ffd078';
  ctx.beginPath();
  ctx.arc(214, 54, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef0c7';
  ctx.font = 'bold 28px "STKaiti", "Microsoft YaHei", Georgia, serif';
  ctx.fillText('澄岚溪畔 · 茶点摊', 160, 114);

  ctx.fillStyle = '#a7e4c8';
  ctx.font = '15px "Microsoft YaHei", serif';
  ctx.fillText('— 草叶折舟 · 暮茶热饼 —', 160, 144);

  ctx.strokeStyle = 'rgba(223, 181, 100, 0.52)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(42, 166);
  ctx.lineTo(278, 166);
  ctx.stroke();

  const items = [
    ['桂花芝麻烤饼', '4 铜币'],
    ['热蒸竹笼鲜肉包', '5 铜币'],
    ['澄岚青梅温茶', '2 铜币'],
    ['草叶纸灯小船材', '1 铜币'],
  ];
  ctx.font = '19px "Microsoft YaHei", "PingFang SC", serif';
  items.forEach(([name, price], i) => {
    const y = 204 + i * 42;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8f3e6';
    ctx.fillText(name, 38, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde08a';
    ctx.fillText(price, 282, y);
  });

  ctx.strokeStyle = 'rgba(186, 230, 212, 0.35)';
  ctx.beginPath();
  ctx.moveTo(42, 366);
  ctx.lineTo(278, 366);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e6d8be';
  ctx.font = '15px "Microsoft YaHei", serif';
  ctx.fillText('案头备有《草叶编织图谱》免费借阅', 160, 394);
  ctx.fillStyle = '#ffd27d';
  ctx.font = '14px "Microsoft YaHei", serif';
  ctx.fillText('※ 傍晚溪埠放船，赠暖芯小纸灯', 160, 418);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 溪桥头手绘风物木画廊右侧：澄岚镇风物布告与霁馆杂记 CanvasTexture */
function createChenglanChronicleTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f6efe0');
  bg.addColorStop(1, '#e6d8be');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 顶部靛青水乡纹头栏
  const hdr = ctx.createLinearGradient(0, 0, 384, 146);
  hdr.addColorStop(0, '#1c3c56');
  hdr.addColorStop(0.55, '#26536e');
  hdr.addColorStop(1, '#1a384c');
  ctx.fillStyle = hdr;
  ctx.fillRect(14, 14, 356, 134);

  ctx.strokeStyle = '#d9b060';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 356, 484);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, 340, 118);

  // 澄岚草叶水纹徽标
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(192, 68, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#a7e8be';
  ctx.beginPath();
  ctx.moveTo(166, 70);
  ctx.quadraticCurveTo(192, 86, 218, 68);
  ctx.quadraticCurveTo(192, 54, 166, 70);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 21px "STKaiti", "Microsoft YaHei", serif';
  ctx.fillText('苏秦边陲 · 澄岚溪镇', 192, 122);

  ctx.fillStyle = '#243442';
  ctx.font = 'bold 22px "Microsoft YaHei", serif';
  ctx.fillText('澄岚风物与旅人便览', 192, 184);

  ctx.strokeStyle = 'rgba(38, 83, 110, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 204);
  ctx.lineTo(338, 204);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#364552';
  ctx.font = '16px "Microsoft YaHei", serif';
  const lines = [
    '• 暮色澄岚溪：镇民常于石埠放流草叶小船',
    '• 镇东古樟树：祈福木牌随风轻响可许安宁',
    '• 北林防兽闸：近日影豺出没，建议结伴进林',
    '• 东坡春夜径：夜深可见萤尾羊群漫步山丘',
  ];
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 36, 238 + idx * 32);
  });

  // 右下角斜贴一张温情便签（致敬第三卷澄岚霁馆日常）
  ctx.save();
  ctx.translate(204, 412);
  ctx.rotate(-0.05);
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(-138, -56, 276, 112);
  ctx.strokeStyle = '#c8b490';
  ctx.lineWidth = 2;
  ctx.strokeRect(-138, -56, 276, 112);
  ctx.fillStyle = '#b4532a';
  ctx.beginPath();
  ctx.arc(0, -44, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7c3214';
  ctx.font = 'bold 17px "Microsoft YaHei", serif';
  ctx.fillText('澄岚茶摊旧笺', -120, -18);
  ctx.fillStyle = '#475569';
  ctx.font = '14px "Microsoft YaHei", serif';
  ctx.fillText('“折好一片青草叶，放进清溪里，', -120, 10);
  ctx.fillText('  总比赶路时的账本轻快得多。”', -120, 34);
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

/** 清晰重绘《澄岚水镇悬赏图》手绘羊皮纸卷与红蜡封悬赏令（768x512） */
function createChenglanBountyMapTex(THREE, tracker) {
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

  // 顶栏深蓝金字标题横幅
  const hdr = ctx.createLinearGradient(26, 26, 742, 94);
  hdr.addColorStop(0, '#1c3a56');
  hdr.addColorStop(0.5, '#274f72');
  hdr.addColorStop(1, '#1a354e');
  ctx.fillStyle = hdr;
  ctx.fillRect(28, 28, 712, 72);
  ctx.strokeStyle = '#e5bd66';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, 700, 60);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff5d6';
  ctx.font = 'bold 34px "STKaiti", "KaiTi", "Microsoft YaHei", serif';
  ctx.fillText('澄 岚 水 镇 悬 赏 图', 384, 64);

  // 左侧（x: 42..444）：澄岚溪镇手绘水路地图
  ctx.save();
  ctx.fillStyle = '#f8f0dc';
  ctx.fillRect(42, 114, 404, 356);
  ctx.strokeStyle = '#8b633a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(42, 114, 404, 356);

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

  // 中央拱桥标注
  ctx.fillStyle = '#6e4223';
  ctx.fillRect(212, 328, 44, 62);
  ctx.strokeStyle = '#fef0c7';
  ctx.lineWidth = 2;
  ctx.strokeRect(216, 332, 36, 54);

  // 溪街石路 + 公会、老井、古樟、北林闸口手绘图标
  ctx.strokeStyle = '#bfa682';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(56, 266);
  ctx.lineTo(432, 266);
  ctx.stroke();

  // 图标与地名标注
  const marks = [
    { x: 108, y: 218, col: '#3b6ea5', label: '老井' },
    { x: 204, y: 204, col: '#9e2a2b', label: '冒险者公会' },
    { x: 298, y: 214, col: '#2d7a46', label: '古樟树' },
    { x: 392, y: 186, col: '#b45309', label: '北林闸口' },
    { x: 374, y: 418, col: '#15803d', label: '萤尾羊丘' },
  ];
  marks.forEach((m) => {
    ctx.fillStyle = m.col;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff9eb';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#2d1c10';
    ctx.font = 'bold 16px "Microsoft YaHei", serif';
    ctx.fillText(m.label, m.x, m.y - 20);
  });

  // 东北角红圈标注魔兽警告区
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.arc(386, 174, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 右下角罗盘玫瑰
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
  ctx.fillStyle = '#3b2416';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('N', 0, -27);
  ctx.restore();

  // 右侧（x: 466..726）：两张斜钉红蜡封悬赏令
  const posters = [
    {
      x: 468, y: 118, w: 256, h: 166, rot: -0.025,
      title: '【甲等悬赏】北林影豺群',
      sub: '北闸外密林近来影豺袭扰猎队',
      reward: '赏金：35 银币 · 商会核发',
      seal: '#b91c1c',
    },
    {
      x: 470, y: 300, w: 254, h: 166, rot: 0.02,
      title: '【巡溪委托】清溪夜航护卫',
      sub: '协助商船停泊与草叶祭灯巡查',
      reward: '赏金：18 银币 · 澄岚公会',
      seal: '#1d4ed8',
    },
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
    // 顶部红蜡封钉
    ctx.fillStyle = ps.seal;
    ctx.beginPath();
    ctx.arc(0, -ps.h * 0.5 + 16, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6e1d15';
    ctx.font = 'bold 20px "Microsoft YaHei", serif';
    ctx.fillText(ps.title, 0, -26);
    ctx.fillStyle = '#3e3024';
    ctx.font = '15px "Microsoft YaHei", serif';
    ctx.fillText(ps.sub, 0, 8);
    ctx.strokeStyle = 'rgba(156,120,72,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-104, 30);
    ctx.lineTo(104, 30);
    ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 17px "Microsoft YaHei", serif';
    ctx.fillText(ps.reward, 0, 54);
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
    color: 0xb2bac2,
    bumpMap: ashlarBump,
    bumpScale: 0.022,
    roughness: 0.72,
    metalness: 0.06,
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

  // 交叉穹拱收圆立体花叶曲面片（6×5 细分并收圆顶部四角折痕，搭配柔和多瓣微球花簇遮蔽交叉卡边！）
  const botanicalCrossGeo = (() => {
    const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
    const base = new THREE.PlaneGeometry(0.58, 0.42, 6, 5);
    const bp = base.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const vx = bp.getX(i);
      const vy = bp.getY(i);
      const xNorm = vx / 0.29; // -1..+1
      const yNorm = (vy + 0.21) / 0.42; // 0(bottom)..1(top)
      // 柔和穹顶轮廓：收窄上缘并圆润下收顶部四角，杜绝生硬方形折角
      const rx = vx * (1.0 - 0.22 * yNorm * yNorm);
      const ry = vy - 0.095 * (xNorm * xNorm) * (yNorm * yNorm);
      const archZ = -0.055 * (xNorm * xNorm + (yNorm - 0.32) * (yNorm - 0.32));
      bp.setXYZ(i, rx, ry, archZ);
    }
    base.translate(0, 0.19, 0);
    const sp = base.attributes.position.array;
    const su = base.attributes.uv.array;
    const si = base.index.array;
    const vp = base.attributes.position.count;
    const mp = new Float32Array(sp.length * angles.length);
    const mu = new Float32Array(su.length * angles.length);
    const mi = new Uint16Array(si.length * angles.length);
    for (let a = 0; a < angles.length; a++) {
      const ca = Math.cos(angles[a]);
      const sa = Math.sin(angles[a]);
      for (let v = 0; v < vp; v++) {
        const x = sp[v * 3];
        const y = sp[v * 3 + 1];
        const z = sp[v * 3 + 2];
        mp[a * sp.length + v * 3] = x * ca + z * sa;
        mp[a * sp.length + v * 3 + 1] = y;
        mp[a * sp.length + v * 3 + 2] = -x * sa + z * ca;
        mu[a * su.length + v * 2] = su[v * 2];
        mu[a * su.length + v * 2 + 1] = su[v * 2 + 1];
      }
      for (let i = 0; i < si.length; i++) mi[a * si.length + i] = si[i] + a * vp;
    }
    base.dispose();
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(mu, 2));
    g.setIndex(new THREE.BufferAttribute(mi, 1));
    g.computeVertexNormals();
    return g;
  })();

  // 柔和微球花蕾/叶冠点缀几何体（用于成簇遮蔽交叉花叶卡顶棱，呈自然蓬松绣球轮廓）
  const flowerFloretPuffGeo = tracker.geo(new THREE.IcosahedronGeometry(0.052, 1));
  const flowerLeafCushionGeo = tracker.geo(new THREE.IcosahedronGeometry(0.072, 1));
  const planterLeafCushionMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x457d44,
    roughness: 0.88,
    metalness: 0.01,
  }));

  // 自然外弯垂挂藤条曲面片（顶部锚定花箱口缘，向外柔和弧垂）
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
    return g;
  })();

  const sharedPlanterVineMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createTrailingVineTex(77),
    transparent: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.78,
  }));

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

    // 高精 Alpha 镂空锯齿叶片 + 收圆穹拱交叉曲面片 + 柔和多瓣微球花簇遮蔽卡角
    const clusterTex = createBotanicalClusterTex(flowerHexes, seed);
    const clusterMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: clusterTex,
      transparent: true,
      alphaTest: 0.30,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.02,
    }));
    const palette = flowerHexes && flowerHexes.length ? flowerHexes : [0xf4a896, 0xffe49e, 0xfff5e4];
    const floretMats = palette.map((hx) => tracker.mat(new THREE.MeshStandardMaterial({
      color: hx,
      roughness: 0.84,
      metalness: 0.01,
    })));
    const tuftCount = Math.max(4, Math.round(w * 3.8));
    for (let i = 0; i < tuftCount; i++) {
      const frac = tuftCount > 1 ? i / (tuftCount - 1) : 0.5;
      const tx = (frac - 0.5) * (w - 0.30) + (pr() - 0.5) * 0.08;
      const tz = (pr() - 0.5) * (d - 0.22);
      const tuft = new THREE.Mesh(botanicalCrossGeo, clusterMat);
      tuft.position.set(tx, h + 0.036, tz);
      const sc = 0.82 + pr() * 0.32;
      tuft.scale.set(sc, sc * (0.86 + pr() * 0.28), sc);
      tuft.rotation.set((pr() - 0.5) * 0.14, pr() * Math.PI * 2, (pr() - 0.5) * 0.14);
      pg.add(tuft);

      // 底部绿叶软垫 + 顶部 4 枚错落微球花瓣簇柔和包覆冠顶，彻底消除交叉片尖角
      const cushion = new THREE.Mesh(flowerLeafCushionGeo, planterLeafCushionMat);
      cushion.position.set(tx, h + 0.13, tz);
      cushion.scale.set(1.55 + pr() * 0.35, 0.72 + pr() * 0.18, 1.30 + pr() * 0.25);
      pg.add(cushion);

      const matUse = floretMats[i % floretMats.length];
      for (let b = 0; b < 4; b++) {
        const ba = (b / 4) * Math.PI * 2 + pr() * 0.6;
        const br = b === 0 ? 0.015 : (0.048 + pr() * 0.036);
        const puff = new THREE.Mesh(flowerFloretPuffGeo, b === 3 ? floretMats[(i + 1) % floretMats.length] : matUse);
        puff.position.set(
          tx + Math.cos(ba) * br,
          h + (b === 0 ? 0.27 : 0.22) + pr() * 0.055,
          tz + Math.sin(ba) * br * 0.85
        );
        const ps = (b === 0 ? 1.05 : 0.74) + pr() * 0.28;
        puff.scale.set(ps * 1.12, ps * 0.84, ps * 1.06);
        pg.add(puff);
      }
    }

    // 沿前沿自然弧垂的 4 缕高精 Alpha 镂空常春藤枝叶（彻底替代 9 颗扁圆球豆荚！）
    const vineCount = 4;
    for (let vi = 0; vi < vineCount; vi++) {
      const vf = (vi + 0.5) / vineCount - 0.5;
      const vx = vf * (w - 0.22) + (pr() - 0.5) * 0.06;
      const vpiv = new THREE.Group();
      vpiv.position.set(vx, h + 0.02, d * 0.5 + 0.025);
      const vMesh = new THREE.Mesh(archedVineGeo, sharedPlanterVineMat);
      const vsc = 0.78 + pr() * 0.42;
      vMesh.scale.set(vsc, vsc * (0.85 + (vi % 2) * 0.28), 1);
      vMesh.rotation.y = (pr() - 0.5) * 0.45;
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

      // 定位溪边晾晒架 (-10.2, 0, 2.55) 内的 5 枚低模硬圆锥
      if (Math.abs(grp.position.x + 10.2) < 0.25 && Math.abs(grp.position.z - 2.55) < 0.25) {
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

  // 原位替换晾晒架 (-10.2, 0, 2.55) 上的精细药草倒挂束、银鱼干与架下竹筛匾
  const rackUpgradeGroup = new THREE.Group();
  rackUpgradeGroup.position.set(-10.2, 0, 2.55);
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
    { x: 13.45, z: 2.62, style: 'standing', height: 2.78, ry: 0.0, tag: 'east' },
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

    // 湿石暖黄倒影光池（Additive 柔晕，零光源负担）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffcb72,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(spec.x, 0.023, spec.z);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.4, tag: spec.tag });
  });

  /* ==========================================================================
   * 【R5-2】定制招牌物 ①：溪畔编织草叶小船泊岸小景（致敬原著澄岚草叶船！）
   *   - 5 艘高精编织草叶小船（ExtrudeGeometry 弯翘叶壳 + TubeGeometry 叶脉龙骨与提灯竹钩 + LatheGeometry 船头暖光纸灯）
   *   - 扎入河床 y = -1.10 的樟木拴船桩 + 悬垂麻绳（TubeGeometry 悬链线）+ 水面微光与涟漪圈
   *   - 岸边草叶编织竹篮、半成品草叶小船与油灯陶罐（位于 -4.72, 2.48）
   * ========================================================================== */
  const leafBoatTex = createLeafBoatTex(THREE, tracker);
  const boatLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: leafBoatTex,
    color: 0x70c67c,
    emissive: new THREE.Color(0x14482a),
    emissiveIntensity: 0.24,
    roughness: 0.48,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const boatRibMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ce28f,
    roughness: 0.52,
  }));
  const miniLanternPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff0ce,
    emissive: new THREE.Color(0xffb44c),
    emissiveIntensity: 1.25,
    roughness: 0.42,
  }));

  // 共享弯曲草叶船舷壳（ExtrudeGeometry 尖梢叶形，左右对称拼合出空心舟舱）
  const leafWallShape = new THREE.Shape();
  leafWallShape.moveTo(-0.56, 0.14);
  leafWallShape.quadraticCurveTo(-0.26, -0.02, 0.0, -0.03);
  leafWallShape.quadraticCurveTo(0.28, -0.02, 0.58, 0.16);
  leafWallShape.quadraticCurveTo(0.26, 0.11, 0.0, 0.11);
  leafWallShape.quadraticCurveTo(-0.24, 0.11, -0.56, 0.14);
  const leafWallGeo = tracker.geo(new THREE.ExtrudeGeometry(leafWallShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  leafWallGeo.translate(0, 0, -0.011);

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

  const boatFloorGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.018, 0.20));
  const boatSeatGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.020, 0.26));
  const rippleRingGeo = tracker.geo(new THREE.RingGeometry(0.54, 0.64, 24));
  rippleRingGeo.rotateX(-Math.PI * 0.5);
  const boatWaterGlowGeo = tracker.geo(new THREE.CircleGeometry(0.52, 18));
  boatWaterGlowGeo.rotateX(-Math.PI * 0.5);

  function buildMooredLeafBoat({ x, z, ry, scale = 1.0, stakeX, stakeZ, phase }) {
    const boatRoot = new THREE.Group();
    boatRoot.position.set(x, -0.40, z);
    boatRoot.rotation.y = ry;
    boatRoot.scale.setScalar(scale);

    // 左右微倾围合成空心舟形的编织草叶船舷
    const leftSide = new THREE.Mesh(leafWallGeo, boatLeafMat);
    leftSide.position.set(0, 0.02, -0.10);
    leftSide.rotation.x = 0.32;
    const rightSide = new THREE.Mesh(leafWallGeo, boatLeafMat);
    rightSide.position.set(0, 0.02, 0.10);
    rightSide.rotation.x = -0.32;

    const keel = new THREE.Mesh(keelGeo, boatRibMat);
    const floorSlat = new THREE.Mesh(boatFloorGeo, bambooMat);
    floorSlat.position.set(0, 0.03, 0);
    const seat = new THREE.Mesh(boatSeatGeo, bambooRimMat);
    seat.position.set(-0.04, 0.085, 0);

    // 船头弧形竹灯钩 + 迷你暖杏纸灯 + 收敛柔和暖光晕
    const hook = new THREE.Mesh(prowHookGeo, bambooRimMat);
    const lantern = new THREE.Mesh(miniLanternGeo, miniLanternPaperMat);
    lantern.position.set(0.60, 0.16, 0);
    const lanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.056, 0.038, 6)), camphorDarkMat);
    lanternCap.position.set(0.60, 0.31, 0);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffc86c,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.60, 0.23, 0);
    halo.scale.set(0.44, 0.44, 1);

    // 舟底水面暖光倒影圈（克制不过曝）
    const waterGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc670,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const waterGlow = new THREE.Mesh(boatWaterGlowGeo, waterGlowMat);
    waterGlow.position.set(0.28, -0.010, 0);

    boatRoot.add(leftSide, rightSide, keel, floorSlat, seat, hook, lantern, lanternCap, halo, waterGlow);
    group.add(boatRoot);

    // 围绕小船缓缓扩散的水波涟漪环
    const ripMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xd8f5ec,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ripple = new THREE.Mesh(rippleRingGeo, ripMat);
    ripple.position.set(x, -0.402, z);
    group.add(ripple);

    // 扎入河床（y = -1.10..+0.46）的拴船木桩 + 麻绳绕结 + 悬链系船绳
    if (typeof stakeX === 'number' && typeof stakeZ === 'number') {
      const stake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.088, 1.56, 8)), camphorDarkMat);
      stake.position.set(stakeX, -0.32, stakeZ);
      const wrapRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.018, 6, 12)), hempRopeMat);
      wrapRing.rotation.x = Math.PI * 0.5;
      wrapRing.position.set(stakeX, 0.22, stakeZ);
      group.add(stake, wrapRing);

      // 系船麻绳从木桩自然下垂至小船尾部系环
      const sternX = x - Math.cos(ry) * 0.48 * scale;
      const sternZ = z + Math.sin(ry) * 0.48 * scale;
      const midX = (stakeX + sternX) * 0.5;
      const midZ = (stakeZ + sternZ) * 0.5;
      const ropeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(stakeX, 0.22, stakeZ),
        new THREE.Vector3(midX, -0.14, midZ),
        new THREE.Vector3(sternX, -0.28, sternZ),
      ]);
      const ropeMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ropeCurve, 10, 0.013, 5, false)), hempRopeMat);
      group.add(ropeMesh);
    }

    return {
      root: boatRoot,
      baseX: x,
      baseY: -0.40,
      baseZ: z,
      baseRy: ry,
      haloMat,
      waterGlowMat,
      ripple,
      ripMat,
      phase,
    };
  }

  const mooredBoats = [
    // 西泊岸主景（对应交互点 ① chenglan_moored_leaf_boats @ -4.65, 1.55，适度放大醒目优雅）
    buildMooredLeafBoat({ x: -4.85, z: 4.18, ry: 0.26, scale: 1.24, stakeX: -5.32, stakeZ: 3.55, phase: 0.2 }),
    buildMooredLeafBoat({ x: -3.55, z: 4.55, ry: -0.22, scale: 1.16, stakeX: -3.95, stakeZ: 3.58, phase: 1.9 }),
    // 东泊岸对称呼应景（整体东移 +0.48m，确保船梢距放船青石埠右缘净水缝 >= 0.45m）
    buildMooredLeafBoat({ x: 4.85, z: 4.22, ry: -0.28, scale: 1.22, stakeX: 4.52, stakeZ: 3.55, phase: 4.7 }),
    buildMooredLeafBoat({ x: 6.02, z: 4.68, ry: 0.16, scale: 1.12, stakeX: 5.65, stakeZ: 3.58, phase: 5.8 }),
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
  const sampleBoat = new THREE.Mesh(leafWallGeo, boatLeafMat);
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
   * 【R5-3】定制招牌物 ②：暖黄灯笼茶点 / 草叶编织烟火小摊（东移至 x = 11.05, z = -2.32）
   *   彻底留出肉饼摊(xMax=6.38)与古樟(xMin=8.26)间 >= 1.88m 巷口通透走廊，
   *   避开古樟石台(z <= -3.61)与东移路灯(12.6, -2.85)，对应交互点 ② @ (11.35, -0.70)
   * ========================================================================== */
  const teaStallGroup = new THREE.Group();
  teaStallGroup.name = 'chenglan_tea_weaving_stall';
  teaStallGroup.position.set(11.05, streetY, -2.32);
  group.add(teaStallGroup);

  // 整摊底面接触阴影（y = 0.020）
  teaStallGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.32, d: 1.32, opacity: 0.44, y: streetShadowY - streetY, shape: 'rect' })
  );

  // 四根严丝合缝承托在倾斜雨棚下方的樟木立柱（后柱高 2.28m、前柱高 2.07m，严禁捅穿蓝白帆布顶！）+ 横梁 + 8 道木斜撑
  const backPostH = 2.28;
  const frontPostH = 2.07;
  [
    [-0.86, -0.42, backPostH],
    [0.86,  -0.42, backPostH],
    [-0.86,  0.42, frontPostH],
    [0.86,   0.42, frontPostH],
  ].forEach(([px, pz, ph]) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.052, ph, 8)), camphorDarkMat);
    post.position.set(px, ph * 0.5, pz);
    post.castShadow = true;
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.10, 0.14)), bluestoneMat);
    plinth.position.set(px, 0.05, pz);
    teaStallGroup.add(post, plinth);

    // 柱顶 45° 实木斜撑（横向托起前后檐檩 + 纵向托起侧椽）
    const braceIn = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.34, 0.042)), camphorDarkMat);
    const sx = px < 0 ? 1 : -1;
    braceIn.position.set(px + sx * 0.12, ph - 0.13, pz);
    braceIn.rotation.z = sx * -0.78;
    const braceZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.30, 0.042)), camphorDarkMat);
    const sz = pz < 0 ? 1 : -1;
    braceZ.position.set(px, ph - 0.12, pz + sz * 0.11);
    braceZ.rotation.x = sz * 0.78;
    teaStallGroup.add(braceIn, braceZ);
  });

  // 棚下前后横檩与左右斜椽（全部严格贴合在蓝白帆布顶底面之下）
  const backPurlin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.065, 0.065)), camphorDarkMat);
  backPurlin.position.set(0, backPostH + 0.015, -0.42);
  const frontPurlin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.065, 0.065)), camphorDarkMat);
  frontPurlin.position.set(0, frontPostH + 0.015, 0.42);
  const roofSlopeAng = Math.atan2(backPostH - frontPostH, 0.84);
  const sideRafterLen = Math.hypot(backPostH - frontPostH, 1.28);
  [-0.86, 0.86].forEach((rx) => {
    const rft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.06, sideRafterLen)), camphorDarkMat);
    rft.position.set(rx, (backPostH + frontPostH) * 0.5 + 0.02, 0.04);
    rft.rotation.x = roofSlopeAng;
    teaStallGroup.add(rft);
  });
  teaStallGroup.add(backPurlin, frontPurlin);

  const counterBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.72, 0.80)), camphorDarkMat);
  counterBody.position.set(0, 0.40, 0);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  const counterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.065, 0.92)), cedarWarmMat);
  counterTop.position.set(0, 0.79, 0.02);
  counterTop.receiveShadow = true;
  const counterTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 0.04, 0.84)), brassMat);
  counterTrim.position.set(0, 0.14, 0);
  teaStallGroup.add(counterBody, counterTop, counterTrim);

  // 蓝染印花布艺挑帘顶棚（严密覆盖在横檩与斜椽上方，零立柱穿顶！）+ 微风摆动前垂裙边
  const stallCanopyTex = createIndigoStallCanopyTex(THREE, tracker);
  const stallCanopyMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stallCanopyTex,
    roughness: 0.78,
    side: THREE.DoubleSide,
  }));
  const stallRoof = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.16, 1.36)), stallCanopyMat);
  stallRoof.position.set(0, (backPostH + frontPostH) * 0.5 + 0.075, 0.05);
  stallRoof.rotation.x = -Math.PI * 0.5 + roofSlopeAng;
  stallRoof.castShadow = true;
  teaStallGroup.add(stallRoof);

  const stallValancePivot = new THREE.Group();
  stallValancePivot.position.set(0, frontPostH - 0.01, 0.70);
  const stallValance = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.16, 0.22)), stallCanopyMat);
  stallValance.position.y = -0.11;
  stallValancePivot.add(stallValance);
  teaStallGroup.add(stallValancePivot);

  // 摊檐双角悬挂暖黄小纸灯笼（零 PointLight，纯温柔透纸自发光）
  const stallLanternPivots = [];
  [-0.86, 0.86].forEach((lx, idx) => {
    const lp = new THREE.Group();
    lp.position.set(lx, frontPostH - 0.02, 0.58);
    const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.06, 0.02),
      new THREE.Vector2(0.105, 0.10),
      new THREE.Vector2(0.10, 0.20),
      new THREE.Vector2(0.055, 0.26),
      new THREE.Vector2(0.002, 0.27),
    ], 10)), miniLanternPaperMat);
    body.position.y = -0.30;
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.08, 0.03, 8)), camphorDarkMat);
    cap.position.y = -0.04;
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffc870,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.y = -0.17;
    sp.scale.set(0.80, 0.80, 1);
    lp.add(body, cap, sp);
    teaStallGroup.add(lp);
    stallLanternPivots.push({ pivot: lp, spMat, phase: idx * 2.1 });
  });

  // 桌面器物 ①：H.createTeaServiceSet 暖瓷茶碗点心组（柔暖象牙釉防台面过曝）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.86,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf1e8d6,
    goldColor: 0xd9ad56,
    accentBlue: 0x245276,
  });
  teaService.position.set(-0.46, 0.825, 0.04);
  teaService.rotation.y = 0.18;
  teaStallGroup.add(teaService);

  // 桌面器物 ②：冒细白热气的双层竹蒸笼（LatheGeometry）+ 锤纹烤饼铜盘（LatheGeometry）
  const steamerGroup = new THREE.Group();
  steamerGroup.position.set(0.16, 0.825, -0.14);
  const tierGeo = tracker.geo(new THREE.CylinderGeometry(0.175, 0.175, 0.10, 18));
  const bandGeo = tracker.geo(new THREE.TorusGeometry(0.178, 0.011, 6, 20));
  for (let t = 0; t < 2; t++) {
    const tier = new THREE.Mesh(tierGeo, bambooMat);
    tier.position.y = 0.05 + t * 0.105;
    const band = new THREE.Mesh(bandGeo, bambooRimMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.095 + t * 0.105;
    steamerGroup.add(tier, band);
  }
  const lidGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.165, 0.032),
    new THREE.Vector2(0.08, 0.062),
    new THREE.Vector2(0.002, 0.072),
  ], 18));
  const steamerLid = new THREE.Mesh(lidGeo, bambooMat);
  steamerLid.position.y = 0.21;
  const lidHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.009, 6, 12, Math.PI)), bambooRimMat);
  lidHandle.position.y = 0.275;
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
      ws.position.set(0.08 + (i - 4.5) * 0.05, 0.12, 0.36);
    } else {
      ws.position.set((i - 1.5) * 0.03, 0.32 + i * 0.08, 0);
    }
    ws.scale.set(0.14, 0.18, 1);
    steamerGroup.add(ws);
    steamerWisps.push({ sprite: ws, mat: wm, phase: i * 1.35, isPan });
  }
  teaStallGroup.add(steamerGroup);

  // 烤饼铜盘与 5 枚焦糖褐立体鼓肚酥饼（LatheGeometry 鼓肚倒角 + 焦糖酥皮贴图法线，告别塑料象棋子！）
  const copperTrayGroup = new THREE.Group();
  copperTrayGroup.position.set(0.24, 0.825, 0.22);
  const copperPanGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.20, 0.032),
    new THREE.Vector2(0.188, 0.036),
    new THREE.Vector2(0.15, 0.008),
    new THREE.Vector2(0.002, 0.008),
  ], 18));
  copperTrayGroup.add(new THREE.Mesh(copperPanGeo, copperMat));

  const puffedPieGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.062, 0.009),
    new THREE.Vector2(0.067, 0.020), // 鼓肚倒角
    new THREE.Vector2(0.062, 0.030),
    new THREE.Vector2(0.044, 0.038),
    new THREE.Vector2(0.020, 0.042), // 烘烤微隆穹顶
    new THREE.Vector2(0.002, 0.043),
  ], 16));
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2 + 0.22;
    const pie = new THREE.Mesh(puffedPieGeo, pastryGoldMat);
    pie.position.set(Math.cos(a) * 0.072, 0.009 + (p % 2) * 0.012, Math.sin(a) * 0.072);
    pie.rotation.set((p % 2 === 0 ? 0.08 : -0.06), a, (p - 2) * 0.05);
    pie.castShadow = true;
    copperTrayGroup.add(pie);
  }
  teaStallGroup.add(copperTrayGroup);

  // 桌面器物 ③：H.createDetailedBookstack 澄岚镇志手抄册与草叶编织图谱
  const weavingBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.72,
    seed: 82,
    withShadow: true,
  });
  weavingBooks.position.set(0.62, 0.825, 0.02);
  weavingBooks.rotation.y = -0.28;
  teaStallGroup.add(weavingBooks);

  // 小摊东侧人字手绘价目与折船木牌（x = 12.24, z = -1.96，彻底让出西侧巷口与路灯，带接触阴影）
  const boardGroup = new THREE.Group();
  boardGroup.position.set(12.24, streetY, -1.96);
  boardGroup.rotation.y = -0.32;
  const boardTex = createTeaWeavingBoardTex(THREE, tracker);
  const boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: boardTex,
    roughness: 0.62,
    metalness: 0.04,
  }));
  const fLeaf = new THREE.Group();
  fLeaf.position.set(0, 0.88, 0);
  fLeaf.rotation.x = -0.18;
  const fFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.84, 0.045)), camphorDarkMat);
  fFrame.position.y = -0.32;
  fFrame.castShadow = true;
  const fPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.52, 0.74)), boardFaceMat);
  fPlane.position.set(0, -0.32, 0.025);
  [-0.26, 0.26].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.94, 0.042)), camphorDarkMat);
    leg.position.set(lx, -0.45, 0);
    fLeaf.add(leg);
  });
  fLeaf.add(fFrame, fPlane);

  const bLeaf = new THREE.Group();
  bLeaf.position.set(0, 0.88, 0);
  bLeaf.rotation.x = 0.20;
  [-0.26, 0.26].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.94, 0.042)), camphorDarkMat);
    leg.position.set(lx, -0.45, 0);
    bLeaf.add(leg);
  });
  const bBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.036, 0.03)), camphorDarkMat);
  bBrace.position.set(0, -0.58, 0);
  bLeaf.add(bBrace);
  boardGroup.add(
    fLeaf,
    bLeaf,
    H.createContactShadowDecal(tracker, { w: 0.78, d: 0.68, opacity: 0.40, y: streetShadowY - streetY, shape: 'rect' })
  );
  group.add(boardGroup);

  // 摊前两张提亮暖蜜橡木茶凳（告别黑炭暗木色，各带接触阴影）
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
  [[10.48, -1.62], [11.62, -1.64]].forEach(([sx, sz]) => {
    const sg = new THREE.Group();
    sg.position.set(sx, streetY, sz);
    const seat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.19, 0.045, 14)), stoolHoneyTopMat);
    seat.position.y = 0.42;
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
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 6)), stoolHoneyLegMat);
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
  galleryGroup.position.set(-16.85, streetY, -3.05);
  galleryGroup.rotation.y = 0;
  group.add(galleryGroup);

  galleryGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.68, d: 1.15, opacity: 0.44, y: streetShadowY - streetY, shape: 'rect' })
  );

  [-1.08, 1.08].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.32)), bluestoneMat);
    plinth.position.set(px, 0.11, 0);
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
  const bountyMapTex = createChenglanBountyMapTex(THREE, tracker);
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
  const chronTex = createChenglanChronicleTex(THREE, tracker);
  const chronFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.94, 0.045)), brassMat);
  chronFrame.position.set(0.62, 1.44, 0.055);
  const chronPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.65, 0.87)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: chronTex, roughness: 0.68, metalness: 0.04 }))
  );
  chronPlane.position.set(0.62, 1.44, 0.082);
  galleryGroup.add(chronFrame, chronPlane);

  // 公告栏下方立体雕花木花箱 + 蓬松圆润立体花卉（彻底取代蓝灰刺猬假草！）
  const galPlanter = buildSculptedFlowerPlanter({
    w: 1.48,
    h: 0.30,
    d: 0.36,
    flowerHexes: [0xf4a28c, 0xffe49c, 0xfff4df, 0x9ecdf2],
    seed: 941,
  });
  galPlanter.position.set(0, 0, 0.24);
  galleryGroup.add(galPlanter);

  /* ==========================================================================
   * 【R6】次级微细节：岸边立体雕木花箱 + 湿石岸缘自然散落物
   * ========================================================================== */

  // 1. 溪岸 3 组立体雕木绣球/暖花花箱（右岸花箱微调至 5.14, 2.58 彻底远离栏杆起端立柱 4.25 与东泊桩 4.52，圆润花冠漫出木箱与木栏）
  [
    { x: -5.95, z: 2.52, w: 1.24, hexes: [0x93c5fd, 0xfef3c7, 0xfff7ed], seed: 951 },
    { x: 5.14,  z: 2.58, w: 1.16, hexes: [0xf9a8d4, 0xfde68a, 0xfff5e6], seed: 952 },
    { x: 10.95, z: 2.52, w: 1.24, hexes: [0xfb7185, 0xfcd34d, 0xfff1f2], seed: 953 },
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

  // 2. 为保留的 2 组街边净空花箱补缀清爽绿藤（彻底移除穿插公会石阶的 [-0.8, -3.2] 花箱与粉白垂藤涂抹！）
  [
    { x: -12.6, z: -2.68, style: 'ivy', seed: 961 },
    { x: 13.25, z: -3.02, style: 'ivy', seed: 964 },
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
    // 湿润溪卵石：严收进南北路缘脚缝（北侧 z = -2.85..-2.65 绝不摆上路缘石顶面！）且压扁贴地
    { x: -8.2,  z: -2.75, flattenY: 0.45, yOff: 0.004, opts: { type: 'pebbles', count: 22, width: 11.6, depth: 0.20, scale: 0.72, color: 0x6d7b82, seed: 401 } },
    { x: 8.6,   z: -2.75, flattenY: 0.45, yOff: 0.004, opts: { type: 'pebbles', count: 22, width: 11.6, depth: 0.20, scale: 0.72, color: 0x6d7b82, seed: 402 } },
    { x: -7.8,  z: 2.68,  flattenY: 0.46, yOff: 0.004, opts: { type: 'pebbles', count: 24, width: 10.8, depth: 0.22, scale: 0.70, color: 0x62727a, seed: 403 } },
    { x: 9.4,   z: 2.68,  flattenY: 0.46, yOff: 0.004, opts: { type: 'pebbles', count: 22, width: 10.2, depth: 0.22, scale: 0.70, color: 0x62727a, seed: 404 } },
    // 柔和岸石青苔枕（自然替代原场景 28 块粗糙十二面体青苔）
    { x: -10.5, z: 3.12,  opts: { type: 'moss', count: 18, width: 14.0, depth: 0.46, scale: 0.72, color: 0x3a6b42, y: 0.16, seed: 501 } },
    { x: 11.2,  z: 3.12,  opts: { type: 'moss', count: 16, width: 13.0, depth: 0.46, scale: 0.72, color: 0x3f7044, y: 0.16, seed: 502 } },
    { x: -7.0,  z: -3.60, opts: { type: 'moss', count: 10, radius: 1.55, scale: 0.56, color: 0x3b6c40, y: 0.12, seed: 503 } },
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

    // 4. 溪街 4 盏雕花木铁提灯柱烛芯微颤 + 湿石暖黄倒影光池
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'boat' ? boatBoost : cl.tag === 'tea' ? teaBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.54,
        (0.11 + warmLv * 0.15 + rain * 0.12 + tagBoost * 0.18) * breath
      );
    }

    // 5. 5 艘泊岸草叶小船随水波轻浮摇摆、船头纸灯微颤与水面涟漪圈
    miniLanternPaperMat.emissiveIntensity = (0.72 + warmLv * 0.62 + boatBoost * 0.55 + teaBoost * 0.30)
      * (0.94 + 0.06 * Math.sin(elapsed * 5.2));
    for (let i = 0; i < mooredBoats.length; i++) {
      const b = mooredBoats[i];
      const waveAmp = 1.0 + wind * 0.40 + boatBoost * 0.45;
      b.root.position.y = b.baseY + Math.sin(elapsed * 2.1 + b.phase) * 0.018 * waveAmp;
      b.root.position.z = b.baseZ + Math.cos(elapsed * 1.15 + b.phase) * 0.036;
      b.root.rotation.z = Math.sin(elapsed * 1.85 + b.phase) * 0.048 * waveAmp;
      b.root.rotation.x = Math.cos(elapsed * 1.55 + b.phase) * 0.036 * waveAmp;
      b.root.rotation.y = b.baseRy + Math.sin(elapsed * 0.9 + b.phase) * 0.055;

      const glowFlicker = 0.90 + 0.10 * Math.sin(elapsed * 5.4 + b.phase);
      b.haloMat.opacity = Math.min(0.46, (0.16 + warmLv * 0.18 + boatBoost * 0.16) * glowFlicker);
      b.waterGlowMat.opacity = Math.min(0.26, (0.09 + warmLv * 0.10 + boatBoost * 0.10) * glowFlicker);

      const ripCycle = ((elapsed * (0.42 + boatBoost * 0.35) + b.phase * 0.31) % 1.0);
      const rScale = 0.72 + ripCycle * 0.92;
      b.ripple.scale.set(rScale, 1, rScale);
      b.ripMat.opacity = Math.sin(ripCycle * Math.PI) * (0.16 + boatBoost * 0.14);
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

    stallValancePivot.rotation.x = Math.sin(elapsed * (2.0 + wind * 2.5)) * (0.045 + wind * 0.085);
    for (let i = 0; i < stallLanternPivots.length; i++) {
      const sl = stallLanternPivots[i];
      sl.pivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.0) + sl.phase) * (0.04 + wind * 0.08);
      sl.spMat.opacity = Math.min(0.62, (0.18 + warmLv * 0.22 + teaBoost * 0.20));
    }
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
