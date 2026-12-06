/**
 * js/world3d/layers/flowerhouse/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 北极铃兰温室花坊（flowerhouse）— R5 / R7 / R8 叙事道具精修与氛围交互层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 export function enhanceProps(THREE, ctx, built)
 * - 全部自建资源归 H.createTracker() 托管；零每帧 GC；无 DOM（Node）安全回退
 * - 零新增 PointLight（0 盏）
 * - 严守冬日雪瓷配色（冷白/冰蓝/冷翠/香槟淡金，零亮粉/零粉色）；保留全部 2 处新增 [E] 交互
 *
 * R4 精修升级：
 * 1. 英雄玉瓷花台：柔化为冰瓷淡蓝釉雕纹嵌带；钵口加微隆起柔润苔藓垫 + 18 片外倾 55°–75° 宽叶铃兰叶彻底盖死黑土，
 *    删除贴壁半透霉渍绿卡改用 6 支 3D 立体弧形垂蔓细茎与微雕心形叶；
 * 2. 艾诺修剪工作台：垂巾升级为 48 段波形几何扇贝蕾丝边；紫铜水壶内收至 x=-0.68、茶具内收至 x=0.60；
 * 3. 4 盏悬垂花篮整体下移 0.60m 避开顶部 HUD，升级为实体雪瓷雕纹托碗 + 12 肋锻铁篮骨 + 更饱满垂瀑花球；
 * 4. 全部已有 castShadow 家具接触影压低至 <= 0.12 防叠死黑；保持 0 新增 PointLight 与全部 2 处 [E] 交互。
 */

const BELLFLOWER_PEDESTAL_NOTES = [
  '玉瓷台上的北极铃兰迎着晨光轻晃，清冷的雪松与薄荷冷香顺着鼻尖漾开，连指尖残留的魔力疲惫都散了大半。',
  '花瓣内侧凝着细小如星屑的晨霜水珠——艾诺今早刚用融雪井水替它们润过根，花铃才显得格外莹润通透。',
  '你凑近端详最上方那朵初绽的花铃，淡青色冰光随呼吸轻轻明灭，仿佛在安静回应你的冰系魔力。',
];

const AINO_TABLE_NOTES = [
  '修剪笔记的最新一页用工整字迹写着：「北极铃兰喜冷畏闷，晴日正午须轻启半格天窗，午后三时以雪水喷雾一次。」',
  '紫铜长嘴壶壁还留着微凉水汽，一旁的红茶尚有余温，书页夹着几枚压平的铃兰叶标本，标注着各株花期。',
  '玻璃标本罩下封存着一枝最完整的双生铃兰，底座贴着艾诺的小字便签：「留待希尔维亚小姐有空来画水彩」。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 玉瓷雕花花台表面冰纹大理石贴图 */
function makeSnowPorcelainTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#eff5fc';
  ctx.fillRect(0, 0, sz, sz);

  const g = ctx.createLinearGradient(0, 0, sz, sz);
  g.addColorStop(0, 'rgba(222,236,248,0.34)');
  g.addColorStop(0.5, 'rgba(248,252,255,0.16)');
  g.addColorStop(1, 'rgba(206,226,246,0.30)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  ctx.strokeStyle = 'rgba(156,184,214,0.22)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 24 + i * 40);
    ctx.bezierCurveTo(sz * 0.32, 10 + i * 42, sz * 0.68, 48 + i * 36, sz, 28 + i * 40);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 冰瓷淡蓝釉雕纹嵌带贴图（柔润天青冰瓷底釉 + 雪白卷草浮雕 + 淡金珠点纹） */
function makeIcePorcelainEnamelTex(THREE, tracker) {
  const w = 512;
  const h = 96;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#96bfe6');
  grad.addColorStop(0.28, '#b5d6f4');
  grad.addColorStop(0.55, '#c6e1f8');
  grad.addColorStop(0.82, '#a6cceF');
  grad.addColorStop(1.0, '#8db8e2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 上下精致雪瓷浮雕压边线
  ctx.strokeStyle = 'rgba(244, 250, 255, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 11); ctx.lineTo(w, 11);
  ctx.moveTo(0, h - 11); ctx.lineTo(w, h - 11);
  ctx.stroke();

  // 8 组重复西幻雪瓷浮雕卷草花环与淡金微珠
  const seg = w / 8;
  for (let i = 0; i < 8; i++) {
    const cx = (i + 0.5) * seg;
    const cy = h * 0.5;
    ctx.strokeStyle = 'rgba(246, 251, 255, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(232, 245, 255, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - seg * 0.44, cy);
    ctx.bezierCurveTo(cx - seg * 0.28, cy - 22, cx - seg * 0.14, cy + 20, cx - 16, cy);
    ctx.moveTo(cx + 16, cy);
    ctx.bezierCurveTo(cx + seg * 0.14, cy - 20, cx + seg * 0.28, cy + 22, cx + seg * 0.44, cy);
    ctx.stroke();

    ctx.fillStyle = 'rgba(248, 252, 255, 0.90)';
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, 4.2, 2.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(232, 206, 138, 0.92)';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔润丝绒苔藓垫贴图（哑光翡翠苔藓质感，彻底告别黑土饼与反光绿果冻） */
function makePedMossTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#336a47';
  ctx.fillRect(0, 0, sz, sz);

  let s = 44219;
  const nextRng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const cols = [
    'rgba(40, 88, 56, 0.56)',
    'rgba(62, 118, 78, 0.52)',
    'rgba(82, 146, 98, 0.44)',
    'rgba(104, 168, 116, 0.34)',
    'rgba(32, 72, 46, 0.50)',
  ];
  for (let i = 0; i < 320; i++) {
    const px = nextRng() * sz;
    const py = nextRng() * sz;
    const r = 4 + nextRng() * 14;
    const g = ctx.createRadialGradient(px, py, 0.5, px, py, r);
    g.addColorStop(0, cols[i % cols.length]);
    g.addColorStop(1, 'rgba(51, 106, 71, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 实体雪瓷/浮雕编织吊篮托碗贴图 */
function makeBasketPorcelainTex(THREE, tracker) {
  const w = 256;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#f3f8fd');
  g.addColorStop(0.55, '#e7f0f9');
  g.addColorStop(1.0, '#d7e4f2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 优雅菱格编织压纹与纵棱凹槽
  ctx.strokeStyle = 'rgba(156, 182, 210, 0.36)';
  ctx.lineWidth = 2.0;
  for (let x = 0; x < w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(176, 198, 222, 0.30)';
  ctx.lineWidth = 1.6;
  for (let d = -h; d < w + h; d += 24) {
    ctx.beginPath();
    ctx.moveTo(d, 0); ctx.lineTo(d + h, h);
    ctx.moveTo(d, h); ctx.lineTo(d + h, 0);
    ctx.stroke();
  }
  // 碗口淡蓝冰瓷细釉带
  ctx.fillStyle = 'rgba(154, 196, 236, 0.42)';
  ctx.fillRect(0, 12, w, 14);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 艾诺修剪工作台温润亚麻米白桌巾贴图（立体折角阴影 + 细密亚麻织纹 + 加倍清晰镂空蕾丝边） */
function makeAinoLinenRunnerTex(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);

  const bodyH = h - 54;
  // 温润米白亚麻底色（带上方折角柔暗阴影与柔和织物层次，彻底告别硬白纸板感！）
  const baseGrad = ctx.createLinearGradient(0, 0, 0, bodyH);
  baseGrad.addColorStop(0.00, '#dfd6c7');
  baseGrad.addColorStop(0.14, '#efe8dc');
  baseGrad.addColorStop(0.76, '#f3ede2');
  baseGrad.addColorStop(1.00, '#e8dfd1');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(8, 0, w - 16, bodyH);

  // 柔和垂褶明暗条带（模拟自然布料垂坠软阴影）
  for (let p = 0; p < 8; p++) {
    const px = 28 + p * ((w - 56) / 7);
    const foldGrad = ctx.createLinearGradient(px - 22, 0, px + 22, 0);
    foldGrad.addColorStop(0.0, 'rgba(138, 122, 102, 0.0)');
    foldGrad.addColorStop(0.5, 'rgba(138, 122, 102, 0.13)');
    foldGrad.addColorStop(1.0, 'rgba(138, 122, 102, 0.0)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(px - 22, 0, 44, bodyH);
  }

  // 细密暖亚麻经纬织纹
  ctx.strokeStyle = 'rgba(164, 146, 120, 0.22)';
  ctx.lineWidth = 1;
  for (let x = 12; x < w - 12; x += 5) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, bodyH); ctx.stroke();
  }
  for (let y = 4; y < bodyH; y += 5) {
    ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(w - 8, y); ctx.stroke();
  }

  // 左右侧暗阴影折边
  const edgeShadowL = ctx.createLinearGradient(8, 0, 32, 0);
  edgeShadowL.addColorStop(0, 'rgba(130, 114, 94, 0.24)');
  edgeShadowL.addColorStop(1, 'rgba(130, 114, 94, 0)');
  ctx.fillStyle = edgeShadowL;
  ctx.fillRect(8, 0, 24, bodyH);
  const edgeShadowR = ctx.createLinearGradient(w - 32, 0, w - 8, 0);
  edgeShadowR.addColorStop(0, 'rgba(130, 114, 94, 0)');
  edgeShadowR.addColorStop(1, 'rgba(130, 114, 94, 0.24)');
  ctx.fillStyle = edgeShadowR;
  ctx.fillRect(w - 32, 0, 24, bodyH);

  // 下摆香槟淡金与冰蓝精致双线绣边 + 交叉细绣菱格
  ctx.strokeStyle = 'rgba(196, 162, 92, 0.86)';
  ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.moveTo(14, bodyH - 22); ctx.lineTo(w - 14, bodyH - 22); ctx.stroke();
  ctx.strokeStyle = 'rgba(104, 156, 208, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(14, bodyH - 12); ctx.lineTo(w - 14, bodyH - 12); ctx.stroke();

  // 中央细小霜星十字绣纹
  const cx = w * 0.5;
  const cy = bodyH * 0.48;
  ctx.strokeStyle = 'rgba(122, 166, 210, 0.42)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 24 : 14;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }

  // 加倍清晰欧式双层镂空扇贝蕾丝边（54px 深镂空大花边 + 明显镂空花眼！）
  const scallops = 18;
  const step = (w - 16) / scallops;
  // 先画一层细蕾丝花桥镂空带
  ctx.strokeStyle = 'rgba(232, 224, 210, 0.92)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < scallops; i++) {
    const sx = 8 + (i + 0.5) * step;
    // 外层扇贝蕾丝拱环
    ctx.fillStyle = '#f4eee4';
    ctx.beginPath();
    ctx.arc(sx, bodyH + 4, step * 0.54, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(172, 156, 134, 0.78)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 扇贝下缘三颗精巧蕾丝小珠点
    for (let k = -1; k <= 1; k++) {
      const ba = Math.PI * 0.5 + k * 0.46;
      const bx = sx + Math.cos(ba) * (step * 0.54);
      const by = bodyH + 4 + Math.sin(ba) * (step * 0.54);
      ctx.fillStyle = '#f6f1e8';
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 主镂空大花眼 + 左右小镂空菱眼（真正通透可见木桌裙边！）
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(sx, bodyH + 14, step * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx - step * 0.34, bodyH + 6, step * 0.11, 0, Math.PI * 2);
    ctx.arc(sx + step * 0.34, bodyH + 6, step * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // 镂空花眼精致锁边丝线
    ctx.strokeStyle = 'rgba(182, 168, 146, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(sx, bodyH + 14, step * 0.24, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 精致北极铃兰平行叶脉渐变纹理（深翡翠叶基 -> 清润翠绿 -> 微霜柔尖） */
function makeBellflowerLeafTex(THREE, tracker) {
  const w = 128;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.99);
  ctx.bezierCurveTo(w * 0.14, h * 0.78, w * 0.08, h * 0.34, w * 0.5, h * 0.02);
  ctx.bezierCurveTo(w * 0.92, h * 0.34, w * 0.86, h * 0.78, w * 0.5, h * 0.99);
  ctx.closePath();
  ctx.clip();

  const g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0.0, '#1e5e41');
  g.addColorStop(0.35, '#2f8258');
  g.addColorStop(0.75, '#4da676');
  g.addColorStop(0.93, '#7ec89e');
  g.addColorStop(1.0, '#c8eedf');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(206, 248, 230, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.98);
  ctx.lineTo(w * 0.5, h * 0.04);
  ctx.stroke();

  const offsets = [-0.26, -0.15, 0.15, 0.26];
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(190, 240, 218, 0.28)';
  for (let i = 0; i < offsets.length; i++) {
    const off = offsets[i];
    ctx.beginPath();
    ctx.moveTo(w * (0.5 + off * 0.16), h * 0.96);
    ctx.bezierCurveTo(w * (0.5 + off * 1.1), h * 0.66, w * (0.5 + off * 1.04), h * 0.32, w * (0.5 + off * 0.10), h * 0.05);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 吊篮与花台用高清叶脉常春藤/蕨叶羽化 alpha 贴图（彻底告别秃顶绿半球！） */
function makeBasketIvyClusterTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  function drawIvyLeaf(x, y, s, rot, colA, colB) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const g = ctx.createLinearGradient(0, -s * 0.4, 0, s);
    g.addColorStop(0, colA);
    g.addColorStop(1, colB);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.36);
    ctx.bezierCurveTo(s * 0.58, -s * 0.54, s * 0.96, -s * 0.04, s * 0.52, s * 0.24);
    ctx.bezierCurveTo(s * 0.60, s * 0.56, s * 0.20, s * 0.78, 0, s * 1.0);
    ctx.bezierCurveTo(-s * 0.20, s * 0.78, -s * 0.60, s * 0.56, -s * 0.52, s * 0.24);
    ctx.bezierCurveTo(-s * 0.96, -s * 0.04, -s * 0.58, -s * 0.54, 0, -s * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 250, 232, 0.46)';
    ctx.lineWidth = Math.max(1.0, s * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22); ctx.lineTo(0, s * 0.84);
    ctx.moveTo(0, s * 0.08); ctx.lineTo(s * 0.38, s * 0.22);
    ctx.moveTo(0, s * 0.08); ctx.lineTo(-s * 0.38, s * 0.22);
    ctx.moveTo(0, s * 0.38); ctx.lineTo(s * 0.24, s * 0.54);
    ctx.moveTo(0, s * 0.38); ctx.lineTo(-s * 0.24, s * 0.54);
    ctx.stroke();
    ctx.restore();
  }

  // 优雅放射状枝茎
  ctx.strokeStyle = '#2d6847';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  const branchEnds = [[62, 168], [194, 168], [84, 92], [174, 92], [128, 42]];
  for (let i = 0; i < branchEnds.length; i++) {
    ctx.beginPath();
    ctx.moveTo(128, 244);
    ctx.quadraticCurveTo(128 + (branchEnds[i][0] - 128) * 0.4, 190, branchEnds[i][0], branchEnds[i][1]);
    ctx.stroke();
  }

  // 11 片错落深浅渐变叶脉常春藤叶
  const leaves = [
    [68, 174, 42, -1.05, '#256140', '#489d6c'],
    [188, 174, 42, 1.05, '#256140', '#489d6c'],
    [94, 152, 46, -0.55, '#2d724c', '#57b07c'],
    [162, 152, 46, 0.55, '#2d724c', '#57b07c'],
    [76, 102, 40, -0.78, '#368558', '#6ac18e'],
    [180, 102, 40, 0.78, '#368558', '#6ac18e'],
    [128, 134, 48, 0.02, '#2f7a50', '#5eb683'],
    [104, 72, 36, -0.34, '#449968', '#83d4a4'],
    [152, 72, 36, 0.34, '#449968', '#83d4a4'],
    [128, 42, 32, 0.0, '#55ac79', '#a6e4c0'],
    [128, 198, 44, -0.10, '#22593a', '#3d885c'],
  ];
  for (let i = 0; i < leaves.length; i++) {
    const [lx, ly, ls, lr, c1, c2] = leaves[i];
    drawIvyLeaf(lx, ly, ls, lr, c1, c2);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 吊篮溢垂细叶常春藤与小花蕾垂蔓 alpha 卡贴图 */
function makeBasketTrailSprayTex(THREE, tracker) {
  const w = 256;
  const h = 384;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const strands = [
    { x0: 84, cx: 64, x1: 96, y1: 348, count: 14 },
    { x0: 132, cx: 152, x1: 122, y1: 368, count: 16 },
    { x0: 178, cx: 192, x1: 168, y1: 318, count: 12 },
  ];
  const greens = ['#266241', '#337d53', '#449868', '#61b684', '#86d2a5'];

  for (let s = 0; s < strands.length; s++) {
    const st = strands[s];
    ctx.strokeStyle = '#2d6a48';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(st.x0, 6);
    ctx.quadraticCurveTo(st.cx, st.y1 * 0.5, st.x1, st.y1);
    ctx.stroke();

    for (let i = 0; i < st.count; i++) {
      const t = 0.06 + (i / st.count) * 0.90;
      const omt = 1 - t;
      const sx = omt * omt * st.x0 + 2 * omt * t * st.cx + t * t * st.x1;
      const sy = 6 * omt * omt + 2 * omt * t * (st.y1 * 0.5) + t * t * st.y1;
      const side = i % 2 === 0 ? -1 : 1;
      const sz = (19 - t * 9);
      const lx = sx + side * (11 - t * 4);
      const ly = sy + 4;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(side * 0.58);
      ctx.fillStyle = greens[Math.min(greens.length - 1, Math.floor(t * 3.5 + (i % 2)))];
      ctx.beginPath();
      ctx.moveTo(0, -sz * 0.35);
      ctx.bezierCurveTo(sz * 0.62, -sz * 0.48, sz * 0.92, -0.04 * sz, sz * 0.48, sz * 0.25);
      ctx.bezierCurveTo(sz * 0.56, s * 0.05 + sz * 0.55, sz * 0.18, sz * 0.78, 0, sz);
      ctx.bezierCurveTo(-sz * 0.18, sz * 0.78, -sz * 0.56, sz * 0.55, -sz * 0.48, sz * 0.25);
      ctx.bezierCurveTo(-sz * 0.92, -0.04 * sz, -sz * 0.62, -sz * 0.48, 0, -sz * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(218, 250, 232, 0.42)';
      ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(0, -sz * 0.18); ctx.lineTo(0, sz * 0.76); ctx.stroke();
      ctx.restore();

      if (i % 4 === 2) {
        ctx.fillStyle = 'rgba(234, 248, 255, 0.90)';
        ctx.beginPath();
        ctx.arc(lx + side * 4, ly + 7, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 将多个变换后的 BufferGeometry 安全合并为单个 BufferGeometry（零 NaN） */
function mergePlacedGeosSafe(THREE, baseGeo, matrices) {
  const srcPos = baseGeo.attributes.position;
  const srcNorm = baseGeo.attributes.normal;
  const srcIdx = baseGeo.index;
  const vCount = srcPos.count;
  const positions = new Float32Array(vCount * matrices.length * 3);
  const normals = new Float32Array(vCount * matrices.length * 3);
  const indices = [];
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nMat = new THREE.Matrix3();

  for (let t = 0; t < matrices.length; t++) {
    const m = matrices[t];
    nMat.getNormalMatrix(m);
    const vOff = t * vCount;
    for (let i = 0; i < vCount; i++) {
      v.fromBufferAttribute(srcPos, i).applyMatrix4(m);
      positions[(vOff + i) * 3] = Number.isFinite(v.x) ? v.x : 0;
      positions[(vOff + i) * 3 + 1] = Number.isFinite(v.y) ? v.y : 0;
      positions[(vOff + i) * 3 + 2] = Number.isFinite(v.z) ? v.z : 0;
      if (srcNorm) {
        n.fromBufferAttribute(srcNorm, i).applyMatrix3(nMat);
        if (n.lengthSq() > 1e-8) n.normalize();
        else n.set(0, 1, 0);
      } else {
        n.set(0, 1, 0);
      }
      normals[(vOff + i) * 3] = n.x;
      normals[(vOff + i) * 3 + 1] = n.y;
      normals[(vOff + i) * 3 + 2] = n.z;
    }
    if (srcIdx) {
      for (let k = 0; k < srcIdx.count; k++) indices.push(srcIdx.getX(k) + vOff);
    } else {
      for (let k = 0; k < vCount; k++) indices.push(k + vOff);
    }
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setIndex(indices);
  if (!srcNorm) merged.computeVertexNormals();
  return merged;
}

/** 构造吊篮用真正多瓣雕塑白玫瑰（4 圈 17 片弯曲花瓣 + 暖珠光花心顶点着色层次，零扁平白棉球！） */
function createBasketRoseGeo(THREE, tracker) {
  const petal = new THREE.PlaneGeometry(0.092, 0.108, 3, 3);
  const pp = petal.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i);
    const y = pp.getY(i);
    const u = x / 0.046;
    const t = Math.max(0, Math.min(1, (y + 0.054) / 0.108));
    const width = Math.sin(Math.pow(Math.max(0, t), 0.58) * Math.PI) * (0.72 + 0.34 * t);
    const cup = (u * u) * 0.022 * (0.4 + 0.6 * t) - Math.pow(Math.max(0, t), 2.1) * 0.018;
    pp.setXYZ(i, x * width * 1.18, t * 0.11, cup);
  }
  petal.computeVertexNormals();

  const dummy = new THREE.Object3D();
  const mats = [];
  const tiers = [
    { count: 3, rad: 0.008, tilt: 0.14, sc: 0.50, yOff: 0.028, phase: 0.5 },
    { count: 4, rad: 0.018, tilt: 0.34, sc: 0.68, yOff: 0.020, phase: 0.2 },
    { count: 5, rad: 0.032, tilt: 0.64, sc: 0.90, yOff: 0.010, phase: 0.7 },
    { count: 5, rad: 0.048, tilt: 0.98, sc: 1.08, yOff: 0.000, phase: 0.1 },
  ];
  for (let ti = 0; ti < tiers.length; ti++) {
    const tr = tiers[ti];
    for (let k = 0; k < tr.count; k++) {
      const a = (k / tr.count) * Math.PI * 2 + tr.phase;
      dummy.position.set(Math.cos(a) * tr.rad, tr.yOff, Math.sin(a) * tr.rad);
      dummy.rotation.set(0, -a + Math.PI * 0.5, 0);
      dummy.rotateX(tr.tilt);
      dummy.scale.setScalar(tr.sc);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }
  }
  const merged = mergePlacedGeosSafe(THREE, petal, mats);
  // 暖乳白/淡冰青花心顶点渐变，雕刻花瓣叠层立体感
  const mPos = merged.attributes.position;
  const cols = new Float32Array(mPos.count * 3);
  for (let i = 0; i < mPos.count; i++) {
    const rx = mPos.getX(i);
    const ry = mPos.getY(i);
    const rz = mPos.getZ(i);
    const radial = Math.min(1, Math.hypot(rx, rz) / 0.105);
    const tipT = Math.min(1, Math.max(0, ry / 0.10));
    const mixT = Math.min(1, radial * 0.72 + tipT * 0.38);
    cols[i * 3] = 0.85 + 0.15 * mixT;
    cols[i * 3 + 1] = 0.88 + 0.12 * mixT;
    cols[i * 3 + 2] = 0.93 + 0.07 * mixT;
  }
  merged.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  petal.dispose();
  return tracker.geo(merged);
}

/** 构造吊篮用真正多瓣冰蓝绣球花簇（5 朵 4 瓣小花 = 20 片精雕花瓣，彻底删除 DodecahedronGeometry！） */
function createBasketHydrangeaGeo(THREE, tracker) {
  const fPetal = new THREE.PlaneGeometry(0.048, 0.056, 2, 2);
  const fp = fPetal.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i);
    const y = fp.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.028) / 0.056));
    const w = Math.sin(Math.pow(Math.max(0, t), 0.64) * Math.PI);
    fp.setXYZ(i, x * w * 1.16, t * 0.056, Math.pow(Math.max(0, t), 1.5) * 0.011 + Math.abs(x) * 0.16);
  }
  fPetal.computeVertexNormals();

  const dummy = new THREE.Object3D();
  const mats = [];
  const florets = [
    [0, 0.040, 0, 0, 0, 0],
    [0.056, 0.012, 0.032, 0.34, 0.4, -0.42],
    [-0.054, 0.014, 0.036, 0.30, -0.48, 0.40],
    [0.032, 0.010, -0.054, -0.38, 0.25, -0.30],
    [-0.036, 0.012, -0.050, -0.35, -0.28, 0.34],
  ];
  for (let fi = 0; fi < florets.length; fi++) {
    const [ox, oy, oz, rx, ry, rz] = florets[fi];
    for (let p = 0; p < 4; p++) {
      const pa = (p / 4) * Math.PI * 2 + fi * 0.36;
      dummy.position.set(ox, oy, oz);
      dummy.rotation.set(rx, ry + pa, rz);
      dummy.rotateX(1.20);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }
  }
  const merged = mergePlacedGeosSafe(THREE, fPetal, mats);
  fPetal.dispose();
  return tracker.geo(merged);
}

/** 构造吊篮用弯曲叶脉常春藤/蕨叶叶簇卡几何（带自然拱曲防平面硬边） */
function createBasketFoliageCardGeo(THREE, tracker, w = 0.38, h = 0.40) {
  const geo = new THREE.PlaneGeometry(w, h, 3, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + h * 0.5) / h));
    const archZ = Math.pow(t, 1.65) * 0.12 + (x * x) * 0.55;
    pos.setXYZ(i, x, t * h, archZ);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 构造吊篮用自然下垂弧曲垂蔓卡几何 */
function createBasketTrailCardGeo(THREE, tracker, w = 0.40, h = 0.78) {
  const geo = new THREE.PlaneGeometry(w, h, 3, 5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const downT = Math.max(0, Math.min(1, 0.5 - y / h));
    const curveZ = Math.sin(downT * Math.PI) * 0.09 + Math.abs(x) * 0.10;
    const swayX = Math.sin(downT * Math.PI * 1.3) * 0.03;
    pos.setXYZ(i, x + swayX, -downT * h, curveZ);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

export function enhanceProps(THREE, ctx) {
  const { worldTex, H, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'flowerhouse_layer_props';

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const walnutBase = worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('warm') : null;
  const walnutMap = walnutBase && walnutBase.map ? walnutBase.map : null;
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;

  const snowPorcelainTex = makeSnowPorcelainTex(THREE, tracker);
  const icePorcelainEnamelTex = makeIcePorcelainEnamelTex(THREE, tracker);
  const pedMossTex = makePedMossTex(THREE, tracker);
  const basketPorcelainTex = makeBasketPorcelainTex(THREE, tracker);
  const ainoRunnerTex = makeAinoLinenRunnerTex(THREE, tracker);
  const heroLeafTex = makeBellflowerLeafTex(THREE, tracker);
  const basketIvyCardTex = makeBasketIvyClusterTex(THREE, tracker);
  const basketTrailSprayTex = makeBasketTrailSprayTex(THREE, tracker);

  // 共享精细材质（全部归 tracker 托管，严格雪瓷冷白 × 冰青 × 淡金，零亮粉/零死白）
  const mats = {
    porcelainGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef5fc,
      map: snowPorcelainTex,
      bumpMap: marbleBump,
      bumpScale: 0.012,
      roughnessMap: marbleRough,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })),
    porcelainInner: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e5f3,
      roughness: 0.36,
      metalness: 0.05,
    })),
    snowIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5eef8,
      roughness: 0.34,
      metalness: 0.28,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0c47e,
      roughness: 0.26,
      metalness: 0.88,
    })),
    royalEnamel: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f3ff,
      ...(icePorcelainEnamelTex ? { map: icePorcelainEnamelTex } : { color: 0x9fc6eb }),
      roughness: 0.20,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    })),
    pedMossMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(pedMossTex ? { map: pedMossTex } : { color: 0x3b7a52 }),
      roughness: 0.94,
      metalness: 0.01,
    })),
    pedVineLeafMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b8658,
      roughness: 0.46,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    basketBowlPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf2f7fc,
      ...(basketPorcelainTex ? { map: basketPorcelainTex } : {}),
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.62,
      clearcoatRoughness: 0.20,
      side: THREE.DoubleSide,
    })),
    walnutWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6f4a2e,
      map: walnutMap,
      roughness: 0.56,
      metalness: 0.05,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4e321e,
      map: walnutMap,
      roughness: 0.62,
      metalness: 0.06,
    })),
    burnishedCopper: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc2764f,
      roughness: 0.22,
      metalness: 0.88,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    })),
    forgedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.92,
    })),
    clocheGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      emissive: new THREE.Color(0x68c4f0),
      emissiveIntensity: 0.04,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })),
    terracotta: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb97154,
      roughness: 0.76,
      metalness: 0.02,
    })),
    dampSoil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2d3f33,
      roughness: 0.96,
      metalness: 0.01,
    })),
    linenRunner: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbf5ec,
      map: ainoRunnerTex,
      transparent: true,
      alphaTest: 0.22,
      roughness: 0.88,
      metalness: 0.01,
      side: THREE.DoubleSide,
    })),
    twine: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbb28b,
      roughness: 0.88,
    })),
    heroBellMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf5fbff,
      emissive: new THREE.Color(0x7fd4ff),
      emissiveIntensity: 0.26,
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.94,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })),
    bellStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4aa572,
      roughness: 0.48,
    })),
    bellLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(heroLeafTex ? { map: heroLeafTex, transparent: true, alphaTest: 0.24 } : { color: 0x308256 }),
      roughness: 0.44,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    basketRoseMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbfdff,
      emissive: 0xe6f2ff,
      emissiveIntensity: 0.06,
      roughness: 0.36,
      vertexColors: true,
      side: THREE.DoubleSide,
    })),
    basketHydrangeaMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc4e8fe,
      emissive: 0x60a5fa,
      emissiveIntensity: 0.12,
      roughness: 0.36,
      side: THREE.DoubleSide,
    })),
    basketIvyCardMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2fff8,
      ...(basketIvyCardTex ? { map: basketIvyCardTex, transparent: true, alphaTest: 0.22 } : { color: 0x3a8b5d }),
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    basketTrailCardMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2fff8,
      ...(basketTrailSprayTex ? { map: basketTrailSprayTex, transparent: true, alphaTest: 0.22 } : { color: 0x3a8b5d }),
      roughness: 0.50,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    stamen: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xeaf9ff,
    })),
  };

  // ===========================================================================
  // 共享精细 3D 北极铃兰几何（精缩小 16 边 6 瓣微卷口花冠 + 细长卷曲渐变叶脉叶）
  // ===========================================================================
  const bellCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.014, -0.007),
    new THREE.Vector2(0.030, -0.022),
    new THREE.Vector2(0.040, -0.046),
    new THREE.Vector2(0.044, -0.064),
    new THREE.Vector2(0.049, -0.078),
    new THREE.Vector2(0.042, -0.075),
  ], 16));
  {
    const bp = bellCupGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const bx = bp.getX(i);
      const by = bp.getY(i);
      const bz = bp.getZ(i);
      if (by < -0.056) {
        const ang = Math.atan2(bz, bx);
        const rimT = Math.min(1, (-by - 0.056) / 0.022);
        const flute = Math.cos(ang * 6.0);
        const rb = 1.0 + flute * 0.09 * rimT;
        bp.setXYZ(i, bx * rb, by - flute * 0.005 * rimT, bz * rb);
      }
    }
    bellCupGeo.computeVertexNormals();
  }
  const stamenGeo = tracker.geo(new THREE.OctahedronGeometry(0.011, 0));

  // 纤细优雅外展 S 卷曲铃兰叶（保留完整 UV 贴合平行叶脉纹理，彻底告别宽大蒜叶）
  const lanceLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.115, 0.54, 4, 8));
  {
    const lp = lanceLeafGeo.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const t = Math.max(0, Math.min(1, (ly + 0.27) / 0.54));
      const wProf = Math.sin(Math.pow(t, 0.68) * Math.PI) * (0.94 - 0.12 * t);
      const nx = lx * wProf * 1.06;
      const ny = t * 0.51 - Math.pow(t, 3.1) * 0.11;
      const nz = Math.pow(t, 1.75) * 0.28 + Math.abs(nx) * 0.15;
      lp.setXYZ(i, nx, ny, nz);
    }
    lanceLeafGeo.computeVertexNormals();
  }

  function buildBellflowerSprig(stemHeight = 0.60, arcReach = 0.28, bellCount = 6, bellScale = 1.0) {
    const sg = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.012, stemHeight * 0.34, arcReach * 0.12),
      new THREE.Vector3(0.018, stemHeight * 0.74, arcReach * 0.42),
      new THREE.Vector3(0.036, stemHeight * 0.98, arcReach * 0.78),
      new THREE.Vector3(0.044, stemHeight * 0.92, arcReach * 1.06),
    ]);
    const stemMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 16, 0.0068, 6, false)),
      mats.bellStem
    );
    sg.add(stemMesh);

    const pedicelGeo = tracker.geo(new THREE.CylinderGeometry(0.0022, 0.0022, 0.022, 5));
    for (let b = 0; b < bellCount; b++) {
      const u = 0.44 + (b / Math.max(1, bellCount - 1)) * 0.54;
      const pt = curve.getPoint(u);
      const sc = bellScale * (1.06 - b * 0.09);

      const ped = new THREE.Mesh(pedicelGeo, mats.bellStem);
      ped.position.set(pt.x, pt.y - 0.011, pt.z);
      sg.add(ped);

      const bell = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
      bell.position.set(pt.x, pt.y - 0.020, pt.z);
      bell.rotation.set(0.10 + b * 0.03, b * 0.8, -0.08);
      bell.scale.setScalar(sc);
      sg.add(bell);

      const st = new THREE.Mesh(stamenGeo, mats.stamen);
      st.position.set(pt.x, pt.y - 0.020 - 0.050 * sc, pt.z);
      st.scale.setScalar(sc);
      sg.add(st);
    }
    return sg;
  }

  // ===========================================================================
  // 1. 英雄道具 A：右侧前廊「玉瓷雕花发光北极铃兰花台」（x: 2.45, z: 1.82）
  //    精工 16 边微卷口铃兰 + 平行叶脉细叶 + 柔润苔藓垫 + 柔和轻透冷蓝 AO 阴影
  // ===========================================================================
  const bellflowerPedestal = new THREE.Group();
  bellflowerPedestal.name = 'hero_arctic_bellflower_pedestal';
  bellflowerPedestal.position.set(2.45, 0, 1.82);

  bellflowerPedestal.add(
    H.createContactShadowDecal(tracker, { w: 1.24, d: 1.24, opacity: 0.11, y: 0.009, color: 0x24384e })
  );

  // 八角阶梯雪瓷基座 + 车制凹槽细腰花柱 + 宽沿玉瓷承花钵
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.42, 0.07),
    new THREE.Vector2(0.36, 0.11),
    new THREE.Vector2(0.34, 0.16),
    new THREE.Vector2(0.24, 0.24),
    new THREE.Vector2(0.20, 0.44),
    new THREE.Vector2(0.23, 0.50),
    new THREE.Vector2(0.19, 0.56),
    new THREE.Vector2(0.23, 0.72),
    new THREE.Vector2(0.35, 0.80),
    new THREE.Vector2(0.38, 0.86),
    new THREE.Vector2(0.28, 0.90),
    new THREE.Vector2(0.44, 1.00),
    new THREE.Vector2(0.50, 1.12),
    new THREE.Vector2(0.47, 1.15),
    new THREE.Vector2(0.41, 1.06),
    new THREE.Vector2(0.002, 1.03),
  ];
  const pedBody = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(pedProfile, 24)),
    mats.porcelainGlaze
  );
  pedBody.castShadow = true;
  pedBody.receiveShadow = true;
  bellflowerPedestal.add(pedBody);

  // 柱身香槟金箍环 + 中腰精工鎏金夹边皇家蓝釉嵌带（彻底告别蓝色橡皮筋！）
  const pedRings = [
    { y: 0.11, r: 0.365, mat: mats.champagneGold },
    { y: 0.86, r: 0.382, mat: mats.champagneGold },
    { y: 1.13, r: 0.495, mat: mats.champagneGold },
  ];
  for (let i = 0; i < pedRings.length; i++) {
    const rg = pedRings[i];
    const rMesh = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(rg.r, 0.009, 8, 28)),
      rg.mat
    );
    rMesh.rotation.x = Math.PI * 0.5;
    rMesh.position.y = rg.y;
    bellflowerPedestal.add(rMesh);
  }
  // 冰瓷淡蓝釉雕纹嵌带（柔润天青冰瓷釉面 + 上下香槟金细压边 + 12 颗鎏金微珠饰）
  const enamelBand = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.228, 0.228, 0.056, 32, 1, true)),
    mats.royalEnamel
  );
  enamelBand.position.y = 0.50;
  const enamelGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.231, 0.0075, 8, 32));
  const enamelGoldTop = new THREE.Mesh(enamelGoldRimGeo, mats.champagneGold);
  enamelGoldTop.rotation.x = Math.PI * 0.5;
  enamelGoldTop.position.y = 0.530;
  const enamelGoldBot = new THREE.Mesh(enamelGoldRimGeo, mats.champagneGold);
  enamelGoldBot.rotation.x = Math.PI * 0.5;
  enamelGoldBot.position.y = 0.470;
  bellflowerPedestal.add(enamelBand, enamelGoldTop, enamelGoldBot);
  const studGeo = tracker.geo(new THREE.SphereGeometry(0.0072, 8, 6));
  for (let st = 0; st < 12; st++) {
    const sa = (st / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, mats.champagneGold);
    stud.position.set(Math.cos(sa) * 0.232, 0.50, Math.sin(sa) * 0.232);
    bellflowerPedestal.add(stud);
  }

  // 下沉暗腐殖土 + 钵口微隆起柔润丝绒苔藓垫（彻底封死黑土饼！）+ 18 片外倾 55°–75° 宽叶铃兰叶
  // + 6 支 3D 立体弧形细茎垂蔓（彻底删除 6 张贴壁发霉绿渍半透卡！）
  const pedSoil = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.41, 0.35, 0.05, 20)),
    mats.dampSoil
  );
  pedSoil.position.y = 1.015;
  bellflowerPedestal.add(pedSoil);

  const pedMossDomeGeo = tracker.geo(new THREE.SphereGeometry(0.455, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.54));
  pedMossDomeGeo.scale(1.0, 0.24, 1.0);
  const pedMossDome = new THREE.Mesh(pedMossDomeGeo, mats.pedMossMat);
  pedMossDome.position.y = 1.045;
  pedMossDome.receiveShadow = true;
  bellflowerPedestal.add(pedMossDome);

  // 优雅宽叶下垂溢沿铃兰叶几何（保留平行叶脉 UV，柔和 S 拱舒展溢过瓷沿）
  const pedBroadLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.185, 0.56, 5, 9));
  {
    const blp = pedBroadLeafGeo.attributes.position;
    for (let i = 0; i < blp.count; i++) {
      const lx = blp.getX(i);
      const ly = blp.getY(i);
      const t = Math.max(0, Math.min(1, (ly + 0.28) / 0.56));
      const wProf = Math.sin(Math.pow(t, 0.62) * Math.PI) * (0.98 - 0.10 * t);
      const nx = lx * wProf * 1.08;
      const ny = t * 0.48 - Math.pow(t, 2.5) * 0.16;
      const nz = Math.pow(t, 1.55) * 0.34 + Math.abs(nx) * 0.14;
      blp.setXYZ(i, nx, ny, nz);
    }
    pedBroadLeafGeo.computeVertexNormals();
  }

  // 外圈 18 片外倾 55°–75°（0.96–1.31 rad）优雅下垂溢沿宽叶铃兰叶，彻底盖死钵口土面
  for (let l = 0; l < 18; l++) {
    const a = (l / 18) * Math.PI * 2 + (l % 2) * 0.11;
    const tilt = 0.96 + (l % 3) * 0.17; // 55° / 65° / 75°
    const rad = 0.16 + (l % 3) * 0.036;
    const leaf = new THREE.Mesh(pedBroadLeafGeo, mats.bellLeaf);
    leaf.position.set(Math.cos(a) * rad, 1.115 - (l % 2) * 0.012, Math.sin(a) * rad);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.set(tilt, -a + Math.PI * 0.5, (l % 2 === 0 ? 0.07 : -0.07));
    leaf.scale.setScalar(0.90 + (l % 3) * 0.10);
    bellflowerPedestal.add(leaf);
  }
  // 内圈 10 片半立舒展铃兰叶托举花茎，形成饱满立体叶冠
  for (let l = 0; l < 10; l++) {
    const a = (l / 10) * Math.PI * 2 + 0.26;
    const innerLeaf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
    innerLeaf.position.set(Math.cos(a) * 0.095, 1.12, Math.sin(a) * 0.095);
    innerLeaf.rotation.order = 'YXZ';
    innerLeaf.rotation.set(0.36 + (l % 3) * 0.14, -a + Math.PI * 0.5, 0);
    innerLeaf.scale.setScalar(0.84 + (l % 2) * 0.10);
    bellflowerPedestal.add(innerLeaf);
  }

  // 6 支 3D 立体弧形细茎垂蔓（越过瓷沿 r=0.525 悬垂于钵外壁外侧，零贴壁穿模霉渍！）
  const pedMiniIvyLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.068, 0.078, 3, 3));
  {
    const mlp = pedMiniIvyLeafGeo.attributes.position;
    for (let i = 0; i < mlp.count; i++) {
      const mx = mlp.getX(i);
      const my = mlp.getY(i);
      const t = Math.max(0, Math.min(1, (my + 0.039) / 0.078));
      const heartW = Math.sin(Math.pow(t, 0.58) * Math.PI) * (1.05 - 0.18 * t);
      mlp.setXYZ(i, mx * heartW, t * 0.078, Math.pow(t, 1.4) * 0.018 + Math.abs(mx) * 0.18);
    }
    pedMiniIvyLeafGeo.computeVertexNormals();
  }
  const pedBudGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 6));
  for (let tr = 0; tr < 6; tr++) {
    const ta = (tr / 6) * Math.PI * 2 + 0.28;
    const dropLen = 0.30 + (tr % 3) * 0.07;
    const trailPivot = new THREE.Group();
    trailPivot.rotation.y = ta;

    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.32, 1.12, 0.00),
      new THREE.Vector3(0.47, 1.168, 0.01),
      new THREE.Vector3(0.535, 1.135, 0.02),
      new THREE.Vector3(0.555, 1.02 - dropLen * 0.25, -0.015),
      new THREE.Vector3(0.545, 1.02 - dropLen * 0.65, 0.025),
      new THREE.Vector3(0.525, 1.02 - dropLen, 0.005),
    ]);
    const vineStem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(vineCurve, 18, 0.0058, 6, false)),
      mats.bellStem
    );
    trailPivot.add(vineStem);

    for (let k = 0; k < 6; k++) {
      const u = 0.28 + (k / 5) * 0.68;
      const pt = vineCurve.getPoint(u);
      const side = k % 2 === 0 ? 1 : -1;
      const ivLeaf = new THREE.Mesh(pedMiniIvyLeafGeo, mats.pedVineLeafMat);
      ivLeaf.position.set(pt.x + 0.012, pt.y, pt.z + side * 0.018);
      ivLeaf.rotation.set(0.95 + (k % 2) * 0.22, Math.PI * 0.5 + side * 0.52, side * 0.35);
      ivLeaf.scale.setScalar(1.08 - k * 0.09);
      trailPivot.add(ivLeaf);

      if (k === 2 || k === 5) {
        const bud = new THREE.Mesh(pedBudGeo, mats.heroBellMat);
        bud.position.set(pt.x + 0.022, pt.y - 0.012, pt.z + side * 0.024);
        trailPivot.add(bud);
      }
    }
    bellflowerPedestal.add(trailPivot);
  }

  // 7 枝高矮错落 S 型垂茎的晶莹北极铃兰（39 朵 16 边微卷口精致花铃）
  const heroStemPivots = [];
  const heroStemSpecs = [
    { x:  0.00, z:  0.00, yaw: 0.35, h: 0.64, r: 0.25, bells: 6, sc: 1.04 },
    { x: -0.14, z:  0.08, yaw: 1.25, h: 0.56, r: 0.28, bells: 6, sc: 0.96 },
    { x:  0.15, z:  0.09, yaw: 2.30, h: 0.58, r: 0.27, bells: 6, sc: 0.98 },
    { x: -0.15, z: -0.12, yaw: 3.35, h: 0.52, r: 0.26, bells: 5, sc: 0.92 },
    { x:  0.14, z: -0.11, yaw: 4.45, h: 0.54, r: 0.26, bells: 5, sc: 0.94 },
    { x:  0.02, z:  0.17, yaw: 5.45, h: 0.48, r: 0.24, bells: 5, sc: 0.90 },
    { x: -0.04, z: -0.16, yaw: 0.85, h: 0.60, r: 0.24, bells: 6, sc: 0.96 },
  ];
  for (let i = 0; i < heroStemSpecs.length; i++) {
    const hs = heroStemSpecs[i];
    const pivot = new THREE.Group();
    pivot.position.set(hs.x, 1.08, hs.z);
    pivot.rotation.y = hs.yaw;
    pivot.rotation.x = 0.08;
    pivot.add(buildBellflowerSprig(hs.h, hs.r, hs.bells, hs.sc));
    bellflowerPedestal.add(pivot);
    heroStemPivots.push({ pivot, baseRx: 0.08, phase: i * 0.92 });
  }

  // 极克制柔和的铃兰顶微光晕（交互轻嗅时脉冲亮起，默认不泛白雾）
  const pedHaloMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xbaf2ff,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pedHalo = new THREE.Sprite(pedHaloMat);
  pedHalo.position.set(0, 1.56, 0);
  pedHalo.scale.set(1.15, 1.15, 1);
  bellflowerPedestal.add(pedHalo);

  group.add(bellflowerPedestal);

  // ===========================================================================
  // 2. 英雄道具 B：左侧前廊「艾诺的温室修剪工作台」（x: -2.35, z: 2.28）
  //    升级点：柔边扇贝蕾丝波浪垂布、下层 4 盆迷你育苗留足 >22cm 净空零穿模、
  //    紫铜水壶与低自发光玻璃罩错开且关半空茶雾，彻底消灭切穿铜壶嘴的淡蓝光圈！
  // ===========================================================================
  const ainoTable = new THREE.Group();
  ainoTable.name = 'hero_aino_pruning_table';
  ainoTable.position.set(-2.35, 0, 2.28);
  ainoTable.rotation.y = 0.16;

  ainoTable.add(
    H.createContactShadowDecal(tracker, { w: 2.28, d: 1.18, opacity: 0.11, shape: 'rect', y: 0.009, color: 0x24384e })
  );

  // 2a. 胡桃木雕花车制四足与大理石嵌板台面 + 下层置物架
  const tableW = 2.02;
  const tableD = 0.88;
  const tableH = 0.80;

  const topFrame = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(tableW, 0.056, tableD)),
    mats.walnutWood
  );
  topFrame.position.y = tableH - 0.028;
  topFrame.castShadow = true;
  topFrame.receiveShadow = true;

  const topMarble = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(tableW - 0.10, 0.016, tableD - 0.10)),
    mats.porcelainGlaze
  );
  topMarble.position.y = tableH + 0.002;
  topMarble.receiveShadow = true;

  const apron = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(tableW - 0.18, 0.084, tableD - 0.16)),
    mats.walnutDark
  );
  apron.position.y = tableH - 0.098;

  const lowerShelf = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(tableW - 0.24, 0.028, tableD - 0.22)),
    mats.walnutWood
  );
  lowerShelf.position.y = 0.22;
  lowerShelf.receiveShadow = true;

  ainoTable.add(topFrame, topMarble, apron, lowerShelf);

  const legGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.032, 0.05),
    new THREE.Vector2(0.024, 0.12),
    new THREE.Vector2(0.034, 0.23),
    new THREE.Vector2(0.028, 0.34),
    new THREE.Vector2(0.032, 0.56),
    new THREE.Vector2(0.042, 0.64),
    new THREE.Vector2(0.038, 0.76),
  ], 12));
  const collarRingGeo = tracker.geo(new THREE.TorusGeometry(0.041, 0.006, 6, 14));
  [[-0.88, -0.32], [0.88, -0.32], [-0.88, 0.32], [0.88, 0.32]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.walnutWood);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    const col = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    col.rotation.x = Math.PI * 0.5;
    col.position.set(lx, 0.64, lz);
    ainoTable.add(leg, col);
  });

  // 2b. 温润米白亚麻波浪垂坠蕾丝桌巾（圆润过桌沿折角 + 立体软褶 + 48 段波形几何清晰扇贝蕾丝边！）
  const runnerTop = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.16, tableD + 0.012)),
    mats.linenRunner
  );
  runnerTop.rotation.x = -Math.PI * 0.5;
  runnerTop.position.set(0.06, tableH + 0.012, 0);

  function createScallopedDropGeo(width, dropH) {
    const g = tracker.geo(new THREE.PlaneGeometry(width, dropH, 48, 8));
    const p = g.attributes.position;
    const scallopCount = 18;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const downT = Math.max(0, Math.min(1, 0.5 - y / dropH));
      const uNorm = Math.max(0, Math.min(1, (x + width * 0.5) / width));
      // 上端平滑包覆桌缘圆角，下摆自然柔波垂褶 + 真实 3D 扇贝波形蕾丝底边
      const rollover = -Math.pow(Math.max(0, 1.0 - downT * 5.0), 2.0) * 0.012;
      const ripple = Math.sin(x * 11.5) * 0.024 * downT * downT + Math.cos(x * 20.0) * 0.008 * downT;
      const hemMask = Math.max(0, (downT - 0.72) / 0.28);
      const scallopArch = Math.abs(Math.sin(uNorm * scallopCount * Math.PI));
      const scallopedY = y - scallopArch * 0.022 * hemMask + (1.0 - scallopArch) * 0.010 * hemMask;
      p.setXYZ(i, x, scallopedY, rollover + ripple + downT * 0.016);
    }
    g.computeVertexNormals();
    return g;
  }
  const runnerDropGeo = createScallopedDropGeo(1.16, 0.23);
  const runnerDropBack = new THREE.Mesh(runnerDropGeo, mats.linenRunner);
  runnerDropBack.position.set(0.06, tableH - 0.098, -(tableD * 0.5 + 0.012));
  runnerDropBack.rotation.y = Math.PI;
  const runnerDropFront = new THREE.Mesh(runnerDropGeo, mats.linenRunner);
  runnerDropFront.position.set(0.06, tableH - 0.098, tableD * 0.5 + 0.012);
  ainoTable.add(runnerTop, runnerDropBack, runnerDropFront);

  const surfaceY = tableH + 0.015;

  // 2c. 精致紫铜长嘴洒水壶（稳妥内收至 x=-0.68 坐实桌角内侧，与右侧玻璃标本罩净距 >= 0.45m 零穿插！）
  const copperCan = new THREE.Group();
  copperCan.position.set(-0.68, surfaceY, 0.06);
  copperCan.rotation.y = -Math.PI + 0.62;

  const canBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.112, 0.0),
    new THREE.Vector2(0.126, 0.025),
    new THREE.Vector2(0.120, 0.15),
    new THREE.Vector2(0.104, 0.25),
    new THREE.Vector2(0.086, 0.28),
    new THREE.Vector2(0.094, 0.29),
    new THREE.Vector2(0.078, 0.29),
  ], 22));
  const canBodyMesh = new THREE.Mesh(canBodyGeo, mats.burnishedCopper);
  canBodyMesh.castShadow = true;
  const canRimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.090, 0.006, 8, 22)), mats.champagneGold);
  canRimRing.rotation.x = Math.PI * 0.5;
  canRimRing.position.y = 0.285;

  const canSpoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.092, 0.055, 0),
    new THREE.Vector3(0.20, 0.12, 0),
    new THREE.Vector3(0.31, 0.22, 0),
    new THREE.Vector3(0.39, 0.285, 0),
  ]);
  const canSpoutMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(canSpoutCurve, 16, 0.013, 8, false)),
    mats.burnishedCopper
  );
  const canRose = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.012, 0.0),
      new THREE.Vector2(0.036, 0.032),
      new THREE.Vector2(0.034, 0.040),
      new THREE.Vector2(0.002, 0.042),
    ], 14)),
    mats.champagneGold
  );
  canRose.position.set(0.405, 0.296, 0);
  canRose.rotation.z = -0.82;

  const canHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.078, 0.27, 0),
    new THREE.Vector3(-0.17, 0.30, 0),
    new THREE.Vector3(-0.22, 0.18, 0),
    new THREE.Vector3(-0.17, 0.06, 0),
    new THREE.Vector3(-0.11, 0.035, 0),
  ]);
  const canHandleMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(canHandleCurve, 16, 0.011, 8, false)),
    mats.burnishedCopper
  );
  const canTopHandle = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.27, 0),
      new THREE.Vector3(0.0, 0.39, 0),
      new THREE.Vector3(0.085, 0.27, 0),
    ]), 14, 0.009, 8, false)),
    mats.champagneGold
  );
  copperCan.add(
    canBodyMesh,
    canRimRing,
    canSpoutMesh,
    canRose,
    canHandleMesh,
    canTopHandle,
    H.createContactShadowDecal(tracker, { w: 0.32, d: 0.32, opacity: 0.10, y: 0.004, color: 0x24384e })
  );
  ainoTable.add(copperCan);

  // 2d. 锻钢园艺修枝剪 + 新剪北极铃兰嫩枝 + 麻绳线轴
  const shearsGroup = new THREE.Group();
  shearsGroup.position.set(-0.26, surfaceY + 0.006, 0.24);
  shearsGroup.rotation.y = 0.58;
  const bladeGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.006, 0.020));
  const bladeA = new THREE.Mesh(bladeGeo, mats.forgedSteel);
  bladeA.position.set(0.045, 0, 0.012);
  bladeA.rotation.y = -0.22;
  const bladeB = new THREE.Mesh(bladeGeo, mats.forgedSteel);
  bladeB.position.set(0.045, 0.004, -0.012);
  bladeB.rotation.y = 0.22;
  const pivotBolt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 10)), mats.champagneGold);
  const gripLoopGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.006, 6, 16));
  const gripA = new THREE.Mesh(gripLoopGeo, mats.champagneGold);
  gripA.rotation.x = Math.PI * 0.5;
  gripA.position.set(-0.068, 0, 0.032);
  const gripB = new THREE.Mesh(gripLoopGeo, mats.champagneGold);
  gripB.rotation.x = Math.PI * 0.5;
  gripB.position.set(-0.068, 0.004, -0.032);
  shearsGroup.add(bladeA, bladeB, pivotBolt, gripA, gripB);
  ainoTable.add(shearsGroup);

  // 剪枝北极铃兰稳妥收回桌面内侧（z = 0.14，横斜平放 rotation.y = 1.15，全部顶点严格 z <= 0.36 100% 零穿桌布！）
  const clippedSprig = buildBellflowerSprig(0.24, 0.10, 3, 0.60);
  clippedSprig.position.set(-0.14, surfaceY + 0.036, 0.14);
  clippedSprig.rotation.order = 'YXZ';
  clippedSprig.rotation.set(0.06, 1.15, -Math.PI * 0.47);
  ainoTable.add(clippedSprig);

  const twineSpool = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.070, 14)),
    mats.twine
  );
  twineSpool.position.set(-0.52, surfaceY + 0.035, 0.24);
  ainoTable.add(twineSpool);

  // 2e. 透明玻璃铃兰标本罩（右移至 x=-0.20, z=-0.23，与紫铜壶及壶嘴彻底净空 >= 0.30m！）
  const clocheGroup = new THREE.Group();
  clocheGroup.position.set(-0.20, surfaceY, -0.23);
  const clocheBase = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.118, 0.128, 0.026, 20)),
    mats.walnutDark
  );
  clocheBase.position.y = 0.013;
  const clocheRimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.005, 6, 22)), mats.champagneGold);
  clocheRimGold.rotation.x = Math.PI * 0.5;
  clocheRimGold.position.y = 0.026;
  const clocheDome = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.106, 0.025),
      new THREE.Vector2(0.106, 0.255),
      new THREE.Vector2(0.096, 0.312),
      new THREE.Vector2(0.068, 0.352),
      new THREE.Vector2(0.030, 0.368),
      new THREE.Vector2(0.010, 0.372),
      new THREE.Vector2(0.018, 0.392),
      new THREE.Vector2(0.002, 0.402),
    ], 22)),
    mats.clocheGlass
  );
  clocheDome.renderOrder = 5;

  const specStem = buildBellflowerSprig(0.25, 0.075, 4, 0.62);
  specStem.position.set(-0.018, 0.026, -0.01);
  const specLeaf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
  specLeaf.position.set(0.015, 0.028, 0.01);
  specLeaf.scale.setScalar(0.38);
  specLeaf.rotation.set(0.16, 1.8, 0);

  clocheGroup.add(
    clocheBase,
    clocheRimGold,
    specStem,
    specLeaf,
    clocheDome,
    H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.10, y: 0.004, color: 0x24384e })
  );
  ainoTable.add(clocheGroup);

  // 2f. 艾诺的精装温室修剪笔记与植物图鉴叠书 + 精致白瓷茶具（内收至 x=0.60 稳落台面内侧）
  const ainoLedger = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    withShadow: false,
    scale: 0.72,
    seed: 604,
  });
  ainoLedger.position.set(0.10, surfaceY, -0.06);
  ainoLedger.rotation.y = -0.14;
  ainoTable.add(ainoLedger);

  const conservatoryTea = H.createTeaServiceSet(tracker, {
    scale: 0.76,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: false,
    porcelainColor: 0xf4f9ff,
    goldColor: 0xe2c47c,
    accentBlue: 0x1658eb,
  });
  conservatoryTea.position.set(0.60, surfaceY, -0.02);
  conservatoryTea.rotation.y = -0.45;
  ainoTable.add(conservatoryTea);

  // 2g. 下层置物架 4 盆迷你铃兰小育苗（精细缩小至 sc 0.62~0.72，顶部距桌底裙边留足 > 23cm 清爽净空，100% 零穿模！）
  const seedlingPotGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.078, 0.13),
    new THREE.Vector2(0.086, 0.136),
    new THREE.Vector2(0.086, 0.155),
    new THREE.Vector2(0.072, 0.155),
  ], 14));
  const seedlingSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.070, 0.064, 0.018, 12));
  const seedlingSpecs = [
    { x: -0.58, z:  0.04, sc: 0.72 },
    { x: -0.24, z: -0.05, sc: 0.64 },
    { x:  0.22, z:  0.05, sc: 0.68 },
    { x:  0.54, z: -0.04, sc: 0.70 },
  ];
  for (let i = 0; i < seedlingSpecs.length; i++) {
    const sp = seedlingSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(sp.x, 0.234, sp.z);
    pg.scale.setScalar(sp.sc);
    pg.add(new THREE.Mesh(seedlingPotGeo, mats.terracotta));
    const pSoil = new THREE.Mesh(seedlingSoilGeo, mats.dampSoil);
    pSoil.position.y = 0.135;
    pg.add(pSoil);
    // 2 片小巧嫩绿铃兰幼叶（总高严格 <= 0.24m，远离桌底裙边 0.66m！）
    for (let l = 0; l < 2; l++) {
      const sl = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
      sl.position.y = 0.138;
      sl.rotation.set(0.24, l * Math.PI + i * 0.7, 0);
      sl.scale.setScalar(0.24);
      pg.add(sl);
    }
    ainoTable.add(pg);
  }

  // 查看艾诺工作台交互触发时的暖金微光晕（默认 opacity 0.0）
  const ledgerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    ...(glowTex ? { map: glowTex } : {}),
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ledgerGlow = new THREE.Sprite(ledgerGlowMat);
  ledgerGlow.position.set(0.12, surfaceY + 0.34, 0.02);
  ledgerGlow.scale.set(1.25, 1.05, 1);
  ainoTable.add(ledgerGlow);

  group.add(ainoTable);
  updaters.push((dt, elapsed) => {
    conservatoryTea.update(elapsed);
    ainoLedger.update(elapsed);
  });

  // ===========================================================================
  // 3. 东西外翼对称白瓷铃兰花钵（室内户外维多利亚路灯柱已彻底删除！）
  // ===========================================================================
  const wingUrnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.18, 0.06),
    new THREE.Vector2(0.13, 0.16),
    new THREE.Vector2(0.26, 0.34),
    new THREE.Vector2(0.32, 0.50),
    new THREE.Vector2(0.29, 0.53),
    new THREE.Vector2(0.24, 0.46),
  ], 18));

  [-11.4, 11.4].forEach((wx, wi) => {
    const ug = new THREE.Group();
    ug.position.set(wx, 0, 2.34);
    ug.add(
      new THREE.Mesh(wingUrnGeo, mats.porcelainGlaze),
      H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.12, y: 0.009, color: 0x24384e })
    );
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.305, 0.010, 8, 22)), mats.champagneGold);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.51;
    ug.add(rim);

    // 钵内立体北极铃兰簇（立体花茎 + 细叶，零平面纸卡）
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2 + wi * 0.5;
      const sprig = buildBellflowerSprig(0.42, 0.22, 4, 0.85);
      sprig.position.set(Math.cos(sa) * 0.08, 0.46, Math.sin(sa) * 0.08);
      sprig.rotation.y = sa;
      ug.add(sprig);
      const lf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
      lf.position.set(Math.cos(sa) * 0.10, 0.46, Math.sin(sa) * 0.10);
      lf.rotation.set(0.26, -sa + Math.PI * 0.5, 0);
      lf.scale.setScalar(0.65);
      ug.add(lf);
    }
    group.add(ug);
  });

  // ===========================================================================
  // 4. 4 盏悬垂花篮（整体下移 0.60m 避开顶部 HUD + 实体雪瓷雕纹编织托碗 + 饱满垂瀑花球！）
  //    3 根吊链精确锚定篮口外缘 r=0.56, y=0.37 鎏金环并四元数精确汇聚于主链底端挂钩 y=1.18，100% 零穿模！
  // ===========================================================================
  const basketBowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.14, 0.015),
    new THREE.Vector2(0.30, 0.065),
    new THREE.Vector2(0.46, 0.18),
    new THREE.Vector2(0.55, 0.34),
    new THREE.Vector2(0.57, 0.38),
    new THREE.Vector2(0.52, 0.39),
    new THREE.Vector2(0.46, 0.24),
    new THREE.Vector2(0.002, 0.12),
  ], 24));
  const basketMossFillGeo = tracker.geo(new THREE.SphereGeometry(0.51, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
  basketMossFillGeo.scale(1.0, 0.34, 1.0);
  const basketRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.02, 0.0),
    new THREE.Vector3(0.30, 0.05, 0.0),
    new THREE.Vector3(0.49, 0.19, 0.0),
    new THREE.Vector3(0.58, 0.37, 0.0),
  ]);
  const basketRibGeo = tracker.geo(new THREE.TubeGeometry(basketRibCurve, 12, 0.014, 6, false));
  const basketBottomFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.22),
    new THREE.Vector2(0.026, -0.14),
    new THREE.Vector2(0.058, -0.07),
    new THREE.Vector2(0.042, -0.02),
    new THREE.Vector2(0.076, 0.01),
  ], 12));

  // 下移 0.60m 避开顶部 HUD：basketBody.position.y = -4.15，三链汇于局部 y = 1.18（pivot y = -2.97）
  // 主链长 2.97m 严格从纵梁 y = 0 垂至 y = -2.97 挂钩节点，绝不刺入花球！
  const basketDropY = -4.15;
  const hookLocalY = 1.18;
  const mainChainLen = -(basketDropY + hookLocalY); // 2.97m
  const rimAnchorR = 0.56;
  const rimAnchorY = 0.37;
  const hangerChainLen = Math.hypot(rimAnchorR, hookLocalY - rimAnchorY); // ~0.9847m

  const chainGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, mainChainLen, 6));
  const hangerChainGeo = tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0085, hangerChainLen, 6));
  const rimEyeletGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 6, 12));
  const hookRingGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.011, 8, 16));
  const hookKnobGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 8));
  const basketRimGeo = tracker.geo(new THREE.TorusGeometry(0.57, 0.024, 8, 28));
  basketRimGeo.rotateX(Math.PI * 0.5);
  const basketMidBandGeo = tracker.geo(new THREE.TorusGeometry(0.47, 0.015, 6, 24));
  basketMidBandGeo.rotateX(Math.PI * 0.5);
  const basketLowerBandGeo = tracker.geo(new THREE.TorusGeometry(0.32, 0.013, 6, 20));
  basketLowerBandGeo.rotateX(Math.PI * 0.5);

  const basketRoseGeo = createBasketRoseGeo(THREE, tracker);
  const basketHydGeo = createBasketHydrangeaGeo(THREE, tracker);
  const basketFoliageCardGeo = createBasketFoliageCardGeo(THREE, tracker, 0.40, 0.44);
  const basketTrailCardGeo = createBasketTrailCardGeo(THREE, tracker, 0.38, 0.88);
  const upVec = new THREE.Vector3(0, 1, 0);
  const chainStart = new THREE.Vector3();
  const chainEnd = new THREE.Vector3(0, hookLocalY, 0);
  const chainDir = new THREE.Vector3();
  const chainMid = new THREE.Vector3();

  const basketXs = [-10.5, -4.2, 4.2, 10.5];
  const hangingBaskets = [];
  for (let i = 0; i < basketXs.length; i++) {
    const bx = basketXs[i];
    const pivot = new THREE.Group();
    pivot.position.set(bx, 10.45, -6.95);

    // 顶部纵梁鎏金锚环 + 主悬链（严格止于三链汇聚挂钩节点！）
    const topAnchor = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.06, 0.014, 6, 14)), mats.champagneGold);
    const topChain = new THREE.Mesh(chainGeo, mats.champagneGold);
    topChain.position.y = -mainChainLen * 0.5;
    pivot.add(topAnchor, topChain);

    const basketBody = new THREE.Group();
    basketBody.position.y = basketDropY;

    // 实体雪瓷编织雕花托碗 + 内衬丝绒苔藓垫 + 12 肋雪白锻铁笼骨 + 三层鎏金箍环 + 底部鎏金花蕾尖饰
    basketBody.add(new THREE.Mesh(basketBowlGeo, mats.basketBowlPorcelain));
    const mossFill = new THREE.Mesh(basketMossFillGeo, mats.pedMossMat);
    mossFill.position.y = 0.33;
    basketBody.add(mossFill);
    for (let r = 0; r < 12; r++) {
      const rib = new THREE.Mesh(basketRibGeo, mats.snowIron);
      rib.rotation.y = (r / 12) * Math.PI * 2;
      basketBody.add(rib);
    }
    const bRim = new THREE.Mesh(basketRimGeo, mats.champagneGold);
    bRim.position.y = rimAnchorY;
    const bMid = new THREE.Mesh(basketMidBandGeo, mats.champagneGold);
    bMid.position.y = 0.19;
    const bLow = new THREE.Mesh(basketLowerBandGeo, mats.champagneGold);
    bLow.position.y = 0.075;
    const bFinial = new THREE.Mesh(basketBottomFinialGeo, mats.champagneGold);
    basketBody.add(bRim, bMid, bLow, bFinial);

    // 3 根吊链起点精确锁定于篮口外缘 r=0.56, y=0.37 鎏金小环，四元数精确汇聚于 y=1.18 挂钩节点
    const hookRing = new THREE.Mesh(hookRingGeo, mats.champagneGold);
    hookRing.position.set(0, hookLocalY, 0);
    const hookKnob = new THREE.Mesh(hookKnobGeo, mats.champagneGold);
    hookKnob.position.set(0, hookLocalY - 0.036, 0);
    basketBody.add(hookRing, hookKnob);

    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2 + Math.PI / 6;
      const sx = Math.cos(a) * rimAnchorR;
      const sz = Math.sin(a) * rimAnchorR;

      const eyelet = new THREE.Mesh(rimEyeletGeo, mats.champagneGold);
      eyelet.position.set(sx, rimAnchorY + 0.014, sz);
      eyelet.rotation.y = -a;
      basketBody.add(eyelet);

      chainStart.set(sx, rimAnchorY + 0.01, sz);
      chainDir.copy(chainEnd).sub(chainStart).normalize();
      chainMid.copy(chainStart).add(chainEnd).multiplyScalar(0.5);

      const hc = new THREE.Mesh(hangerChainGeo, mats.champagneGold);
      hc.position.copy(chainMid);
      hc.quaternion.setFromUnitVectors(upVec, chainDir);
      basketBody.add(hc);
    }

    // 满溢式饱满垂瀑花球：54 片叶脉弯曲叶满溢篮沿 + 18 朵雕塑白玫瑰 + 18 团多瓣冰蓝绣球 + 10 串繁密铃兰垂瀑
    const bouquetDome = new THREE.Group();
    bouquetDome.position.y = 0.35;

    // 外圈 22 片弯曲常春藤/蕨叶叶簇卡环绕篮沿蓬松溢满
    for (let f = 0; f < 22; f++) {
      const fa = (f / 22) * Math.PI * 2 + i * 0.25;
      const rad = 0.38 + (f % 3) * 0.075;
      const card = new THREE.Mesh(basketFoliageCardGeo, mats.basketIvyCardMat);
      card.position.set(Math.cos(fa) * rad, -0.02 + (f % 2) * 0.06, Math.sin(fa) * rad);
      card.rotation.set(0.42 + (f % 3) * 0.16, -fa + Math.PI * 0.5, (f % 2 === 0 ? 0.12 : -0.12));
      card.scale.setScalar(0.92 + (f % 3) * 0.14);
      bouquetDome.add(card);
    }
    // 中内圈 16 片常春藤叶簇卡 + 16 片细长平行叶脉铃兰叶向上放射舒展
    for (let f = 0; f < 16; f++) {
      const fa = (f / 16) * Math.PI * 2 + 0.22 + i * 0.3;
      const rad = 0.16 + (f % 2) * 0.12;
      const card = new THREE.Mesh(basketFoliageCardGeo, mats.basketIvyCardMat);
      card.position.set(Math.cos(fa) * rad, 0.10 + (f % 3) * 0.055, Math.sin(fa) * rad);
      card.rotation.set(-0.06 + (f % 3) * 0.14, -fa + Math.PI * 0.5, 0);
      card.scale.setScalar(0.80 + (f % 2) * 0.14);
      bouquetDome.add(card);
    }
    for (let lf = 0; lf < 16; lf++) {
      const la = (lf / 16) * Math.PI * 2 + i * 0.4;
      const rad = 0.18 + (lf % 3) * 0.11;
      const bLeaf = new THREE.Mesh(lanceLeafGeo, mats.bellLeaf);
      bLeaf.position.set(Math.cos(la) * rad, 0.06, Math.sin(la) * rad);
      bLeaf.rotation.set(0.28 + (lf % 3) * 0.14, -la + Math.PI * 0.5, 0);
      bLeaf.scale.setScalar(0.86 + (lf % 3) * 0.10);
      bouquetDome.add(bLeaf);
    }

    // 18 朵多瓣雕塑暖心雪白玫瑰饱满簇拥盛放
    for (let r = 0; r < 18; r++) {
      const phi = r < 5 ? 0.32 : (r < 11 ? 0.78 : 1.18);
      const theta = r * 2.39996 + i * 0.7;
      const rad = 0.52;
      const rose = new THREE.Mesh(basketRoseGeo, mats.basketRoseMat);
      rose.position.set(
        Math.sin(phi) * Math.cos(theta) * rad * 1.14,
        Math.cos(phi) * rad * 0.76 + 0.10,
        Math.sin(phi) * Math.sin(theta) * rad * 1.14
      );
      rose.lookAt(rose.position.x * 2.2, rose.position.y * 2.2 + 0.35, rose.position.z * 2.2);
      rose.scale.setScalar(1.12 + (r % 3) * 0.16);
      bouquetDome.add(rose);
    }

    // 18 团真正多瓣冰蓝绣球花簇从篮沿与花冠间轻盈溢垂
    for (let h = 0; h < 18; h++) {
      const phi = 0.44 + (h % 3) * 0.32;
      const theta = h * 1.92 + 0.5 + i * 0.6;
      const rad = 0.51;
      const hyd = new THREE.Mesh(basketHydGeo, mats.basketHydrangeaMat);
      hyd.position.set(
        Math.sin(phi) * Math.cos(theta) * rad * 1.16,
        Math.cos(phi) * rad * 0.72 + 0.06,
        Math.sin(phi) * Math.sin(theta) * rad * 1.16
      );
      hyd.lookAt(hyd.position.x * 2, hyd.position.y * 2 + 0.3, hyd.position.z * 2);
      hyd.scale.setScalar(1.08 + (h % 3) * 0.18);
      bouquetDome.add(hyd);
    }

    // 10 串繁密多叶常春藤垂瀑 + 晶莹北极铃兰花铃沿篮沿自然垂落
    for (let t = 0; t < 10; t++) {
      const ta = (t / 10) * Math.PI * 2 + i * 0.42;
      const trailGroup = new THREE.Group();
      trailGroup.position.set(Math.cos(ta) * 0.55, 0.04, Math.sin(ta) * 0.55);
      trailGroup.rotation.y = -ta + Math.PI * 0.5;
      const tCard = new THREE.Mesh(basketTrailCardGeo, mats.basketTrailCardMat);
      tCard.rotation.x = 0.08 + (t % 2) * 0.08;
      tCard.scale.setScalar(0.92 + (t % 3) * 0.12);
      trailGroup.add(tCard);

      const bellA = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
      bellA.position.set(0.04, -0.26, 0.08);
      bellA.scale.setScalar(1.22);
      const bellB = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
      bellB.position.set(-0.04, -0.46, 0.09);
      bellB.scale.setScalar(1.08);
      trailGroup.add(bellA, bellB);
      if (t % 2 === 0) {
        const bellC = new THREE.Mesh(bellCupGeo, mats.heroBellMat);
        bellC.position.set(0.02, -0.64, 0.08);
        bellC.scale.setScalar(0.94);
        trailGroup.add(bellC);
      }
      bouquetDome.add(trailGroup);
    }

    basketBody.add(bouquetDome);
    pivot.add(basketBody);
    group.add(pivot);
    hangingBaskets.push({ pivot, phase: i * 1.45 });
  }

  // ===========================================================================
  // 5. R7 左上->右下斜射细腻丁达尔光尘（缩小微尘尺寸告别大雪球）+ 极轻薄喷泉水汽薄纱
  // ===========================================================================
  const sunbeamMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  const beamConfigs = [
    { x: -5.6, y: 3.85, z: -1.85, w: 4.2, h: 5.2, d: 3.4, count: 38, rz: 0.41, seed: 911 },
    { x:  0.2, y: 4.00, z: -1.65, w: 4.6, h: 5.4, d: 3.8, count: 44, rz: 0.39, seed: 937 },
    { x:  5.8, y: 3.85, z: -1.85, w: 4.2, h: 5.2, d: 3.4, count: 38, rz: 0.41, seed: 967 },
  ];
  for (let i = 0; i < beamConfigs.length; i++) {
    const bc = beamConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(bc.count * moteDensity),
      width: bc.w,
      height: bc.h,
      depth: bc.d,
      colors: [0xeaf5ff, 0xa8dcfa, 0xfcf0c2, 0xd4e8fc],
      size: 8.5,
      opacity: 0.24,
      speed: 0.22,
      seed: bc.seed,
    });
    dm.position.set(bc.x, bc.y, bc.z);
    dm.rotation.set(0.15, 0, bc.rz);
    group.add(dm);
    sunbeamMotes.push(dm);
  }

  // 喷泉周围极轻薄 NormalBlending 水雾薄纱（绝不把喷泉叠白！）
  const mistVeils = [];
  if (glowTex) {
    const veilCount = isSoftware ? 8 : 12;
    for (let i = 0; i < veilCount; i++) {
      const vMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: i % 2 === 0 ? 0xd2f0fc : 0xe2f5ff,
        transparent: true,
        opacity: 0.06,
        blending: THREE.NormalBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(vMat);
      const ang = (i / veilCount) * Math.PI * 2;
      const rad = 0.72 + (i % 4) * 0.36;
      sp.position.set(Math.cos(ang) * rad, 0.75, -3.2 + Math.sin(ang) * rad * 0.78);
      sp.scale.set(0.82, 0.64, 1);
      sp.renderOrder = 4;
      group.add(sp);
      mistVeils.push({
        sp,
        mat: vMat,
        ang,
        rad,
        phase: (i / veilCount) + (i % 3) * 0.17,
        speed: 0.16 + (i % 5) * 0.025,
        baseScale: 0.62 + (i % 4) * 0.16,
      });
    }
  }

  // ===========================================================================
  // 6. R8 新增 2 处原著感 [E] 微交互（全部严格保留，地标雅致克制且零遮挡铜壶嘴）
  // ===========================================================================
  const state = {
    pedestalIdx: 0,
    pedestalPulse: 0,
    ainoIdx: 0,
    ainoPulse: 0,
  };

  const interactDefs = [
    {
      id: 'arctic_bellflower_pedestal',
      label: '轻嗅玉瓷台上的北极铃兰',
      prompt: '按 [E] 轻嗅成簇发光的北极铃兰花台',
      x: 2.45,
      z: 0.72,
      radius: 1.65,
      markerColor: 0xbae6fd,
      onInteract(api) {
        const msg = BELLFLOWER_PEDESTAL_NOTES[state.pedestalIdx % BELLFLOWER_PEDESTAL_NOTES.length];
        state.pedestalIdx++;
        state.pedestalPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xbaf2ff, intensity: 4.4, x: 2.45, y: 1.45, z: 1.82 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'aino_pruning_table',
      label: '查看艾诺的修剪工作台',
      prompt: '按 [E] 查看艾诺留在木台上的铜水壶与修剪笔记',
      x: -1.60,
      z: 1.02,
      radius: 1.75,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = AINO_TABLE_NOTES[state.ainoIdx % AINO_TABLE_NOTES.length];
        state.ainoIdx++;
        state.ainoPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 3.8, x: -2.35, y: 1.25, z: 2.28 });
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
      radius: 0.54,
      isPortal: false,
      opacity: 0.16,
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

  // ===========================================================================
  // 7. 零 GC 实时帧更新
  // ===========================================================================
  const defaultEnv = {
    sunFactor: 0.8,
    duskFactor: 0.10,
    nightFactor: 0.0,
    fogDensity: 0.0,
    windStrength: 0.22,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || defaultEnv;
    const windS = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const nightF = e.nightFactor || 0;
    const duskF = e.duskFactor || 0;

    // 7b. 英雄铃兰花台花茎微颤与冰光脉动
    if (state.pedestalPulse > 0.001) {
      state.pedestalPulse = Math.max(0, state.pedestalPulse - safeDt * 0.62);
    }
    const pedWave = Math.sin(state.pedestalPulse * Math.PI);
    const swayAmt = 0.020 + windS * 0.024 + pedWave * 0.060;
    for (let i = 0; i < heroStemPivots.length; i++) {
      const hs = heroStemPivots[i];
      hs.pivot.rotation.x = hs.baseRx + Math.sin(elapsed * 1.65 + hs.phase) * swayAmt;
      hs.pivot.rotation.z = Math.cos(elapsed * 1.35 + hs.phase) * swayAmt * 0.72;
    }

    const bellShimmer = 0.92 + 0.08 * Math.sin(elapsed * 2.5);
    mats.heroBellMat.emissiveIntensity = (0.24 + nightF * 0.44 + duskF * 0.14 + pedWave * 1.15) * bellShimmer;
    pedHaloMat.opacity = Math.min(0.62, (0.07 + nightF * 0.16 + pedWave * 0.40) * bellShimmer);
    const haloSc = 1.15 + pedWave * 0.48;
    pedHalo.scale.set(haloSc, haloSc, 1);

    // 7c. 艾诺工作台交互暖金微光与玻璃罩极克制微反光
    if (state.ainoPulse > 0.001) {
      state.ainoPulse = Math.max(0, state.ainoPulse - safeDt * 0.72);
      const aWave = Math.sin(state.ainoPulse * Math.PI);
      ledgerGlowMat.opacity = aWave * 0.42;
      const lSc = 1.18 + (1.0 - state.ainoPulse) * 0.36;
      ledgerGlow.scale.set(lSc, lSc * 0.85, 1);
    } else if (ledgerGlowMat.opacity > 0) {
      ledgerGlowMat.opacity = 0;
    }
    mats.clocheGlass.emissiveIntensity = 0.03 + nightF * 0.10 + 0.015 * Math.sin(elapsed * 1.9);

    // 7d. 4 盏饱满铸铁立体花球吊篮舒缓摇摆
    const basketAmp = 0.014 + windS * 0.022;
    for (let i = 0; i < hangingBaskets.length; i++) {
      const hb = hangingBaskets[i];
      hb.pivot.rotation.z = Math.sin(elapsed * 0.92 + hb.phase) * basketAmp;
      hb.pivot.rotation.x = Math.cos(elapsed * 0.74 + hb.phase) * basketAmp * 0.55;
    }

    // 7e. 丁达尔光尘与轻薄喷泉水雾
    for (let i = 0; i < sunbeamMotes.length; i++) {
      sunbeamMotes[i].update(safeDt, elapsed, e);
    }
    const veilAlphaBase = 0.05 + (e.sunFactor || 0) * 0.02 + nightF * 0.03 + (e.fogDensity || 0) * 0.05;
    for (let i = 0; i < mistVeils.length; i++) {
      const mv = mistVeils[i];
      const cyc = (elapsed * mv.speed + mv.phase) % 1.0;
      const spread = mv.rad * (0.78 + cyc * 0.52);
      const a = mv.ang + elapsed * 0.14;
      mv.sp.position.set(
        Math.cos(a) * spread,
        0.58 + cyc * 1.95,
        -3.2 + Math.sin(a) * spread * 0.78
      );
      const sc = mv.baseScale * (0.68 + cyc * 0.78);
      mv.sp.scale.set(sc, sc * 0.76, 1);
      mv.mat.opacity = Math.sin(cyc * Math.PI) * veilAlphaBase;
    }

    // 7f. 茶具、手札与 2 处新增 [E] 地标更新
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.95);
    }
  }

  function dispose() {
    updaters.length = 0;
    heroStemPivots.length = 0;
    hangingBaskets.length = 0;
    sunbeamMotes.length = 0;
    mistVeils.length = 0;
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
