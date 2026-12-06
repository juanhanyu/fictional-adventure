(function(global){
'use strict';
/**
 * requiem_basin.js
 * 终章 · 安魂之地（索尔希里奥多）
 * 100% 忠实原著终章史诗场景：深陷群山褶皱的幽暗冰原盆地、四面崖壁 34 组可逐层重燃极光的黯淡魔晶矿脉、
 * 盆地中央地脉裂口与诺曼底钉入冻土的军枪及冻硬深蓝战旗、古龙「叙拉古」蜕壳炸开的暗蓝寒雾冰甲山丘与倒刺晶柱阵、
 * 洁白雪堆中斜插的传世素白太阳纹章圣剑「索尔希里奥多」、赫兰守军残垣铁盾火油弩箭阵、东侧矿道坑口与守望的艾诺。
 * 终章精修增补：重塑自然连绵起伏的极北雪岭山脊轮廓（彻底淘汰 6 边圆锥路障）、升级盆地中央多阶倒角安魂石坛与纪念石环
 *               （含残缺凹槽古典断柱、浮雕石碑与摇曳锻铁风灯）、精雕战后木栅/旗杆与三层雪原碎石残岩，
 *               全面挂载 texLib?.iceCrystal / snowGround / courtyardStone / marble / darkBark 安全可选链 PBR 通道，
 *               保留 34 组魔晶矿脉基础自发光(>=0.42)、古龙冰丘、圣剑破暗与诺曼底军枪双高潮交互 100% 完整。
 */

const SCENE_META = {
  id: 'requiem_basin',
  walkBounds: { minX: -18.5, maxX: 18.5, minZ: -2.5, maxZ: 2.6 },
  camera: { height: 5.6, dist: 16.0, fov: 38, lookY: 2.5, minX: -12.0, maxX: 12.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '拔出圣剑·索尔希里奥多（实体太阳白光天柱劈开永夜黑云 + 四壁 34 组黯淡魔晶矿脉由近及远波次重燃幽蓝极光）',
    '加固诺曼底地脉军枪·冰霜封印（震颤冻硬深蓝战旗定桩凝霜 + 多层银蓝星霜冲击波与裂口封印光柱）',
  ],
};

function makeSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 1. 自定义雪瓷冰原与冰川蓝矿脉漫反射 + 粗糙度纹理（清透月辉雪瓷基调，杜绝发黑泥地） */
function createBasinFloorTextures(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rc = makeCanvas(sz, sz);
  const rctx = rc.getContext('2d');
  const rng = makeSeededRandom(90931);

  // 清澈明亮的月辉雪瓷冰原底色（夜晚月光下呈现优雅雪瓷蓝白，绝不泥黑！）
  const bg = ctx.createLinearGradient(0, 0, sz, sz);
  bg.addColorStop(0, '#c6dcf2');
  bg.addColorStop(0.5, '#dcedfc');
  bg.addColorStop(1, '#bdd4ec');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 粗糙度底图：细雪哑光柔缎感
  rctx.fillStyle = '#c4c4c4';
  rctx.fillRect(0, 0, sz, sz);

  // 风蚀雪丘波纹（Sastrugi 雪浪，柔和冷蓝影谷与雪白高光脊）
  for (let i = 0; i < 46; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const rx = 38 + rng() * 110;
    const ry = 14 + rng() * 36;
    const ang = -0.22 + (rng() - 0.5) * 0.42;
    const isIcePatch = rng() > 0.62;
    const g = ctx.createRadialGradient(px, py, 3, px, py, rx);
    if (isIcePatch) {
      g.addColorStop(0, 'rgba(154,202,244,0.48)');
      g.addColorStop(0.58, 'rgba(182,216,246,0.22)');
      g.addColorStop(1, 'rgba(190,220,248,0)');
    } else {
      g.addColorStop(0, 'rgba(246,251,255,0.72)');
      g.addColorStop(0.62, 'rgba(220,237,252,0.32)');
      g.addColorStop(1, 'rgba(202,224,246,0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, ang, 0, Math.PI * 2);
    ctx.fill();

    // 冰脉露头低粗糙度（微光镜面），松雪高粗糙度
    const rg = rctx.createRadialGradient(px, py, 3, px, py, rx * 0.85);
    rg.addColorStop(0, isIcePatch ? 'rgba(38,38,38,0.88)' : 'rgba(222,222,222,0.72)');
    rg.addColorStop(1, 'rgba(175,175,175,0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.ellipse(px, py, rx * 0.85, ry * 0.85, ang, 0, Math.PI * 2);
    rctx.fill();
  }

  // 柔和冰川阴影风痕带（增强雪地微地形纵深）
  for (let i = 0; i < 18; i++) {
    const sy = rng() * sz;
    const sx = rng() * sz;
    const len = 85 + rng() * 165;
    const grad = ctx.createLinearGradient(sx, sy, sx + len, sy + 18);
    grad.addColorStop(0, 'rgba(130,164,204,0)');
    grad.addColorStop(0.5, 'rgba(130,164,204,0.22)');
    grad.addColorStop(1, 'rgba(130,164,204,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4 + rng() * 8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + len * 0.5, sy - 10 + rng() * 20, sx + len, sy + 6);
    ctx.stroke();
  }

  // 冰川蓝晶矿脉与冰霜微裂纹（剔透冰青脉络，告别黑脏裂口）
  for (let i = 0; i < 22; i++) {
    let x = rng() * sz;
    let y = rng() * sz;
    const pts = [[x, y]];
    for (let s = 0; s < 6; s++) {
      x += (rng() - 0.5) * 72;
      y += (rng() - 0.5) * 64;
      pts.push([x, y]);
    }
    // 外晕冰蓝矿脉
    ctx.strokeStyle = 'rgba(104,158,218,0.34)';
    ctx.lineWidth = 3.2 + rng() * 2.2;
    ctx.beginPath();
    pts.forEach(([px, py], pi) => (pi === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
    // 晶亮冰芯高光线
    ctx.strokeStyle = 'rgba(232,246,255,0.58)';
    ctx.lineWidth = 1.0 + rng() * 0.6;
    ctx.stroke();
    // 粗糙度贴图同步压低冰脉粗糙度
    rctx.strokeStyle = 'rgba(28,28,28,0.75)';
    rctx.lineWidth = 4.0;
    rctx.beginPath();
    pts.forEach(([px, py], pi) => (pi === 0 ? rctx.moveTo(px, py) : rctx.lineTo(px, py)));
    rctx.stroke();
  }

  // 细腻霜晶微颗粒（晶莹雪粉微闪质感）
  for (let i = 0; i < 260; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    const r = 0.8 + rng() * 2.0;
    ctx.fillStyle = rng() > 0.35 ? 'rgba(255,255,255,0.44)' : 'rgba(150,192,235,0.28)';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = tracker.tex(new THREE.CanvasTexture(c));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 3.6);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rc));
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 3.6);

  return { map, roughnessMap };
}

/** 2. 赫兰冻硬深蓝战旗 Canvas 纹理（斜纹织布经纬 + 风化金银双绣纹章 + 真实燕尾残破撕裂底摆） */
function createHelaBannerTexture(THREE, tracker) {
  const w = 384, h = 768;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(4421);

  ctx.clearRect(0, 0, w, h);

  // 绘制战损燕尾旗廓形遮罩（顶部完整、下摆深 V 燕尾分叉 + 自然战损撕裂缺口）
  const hemY = (xNorm) => {
    const notch = 1.0 - Math.min(1, Math.abs(xNorm - 0.5) / 0.34);
    const swallowV = notch * 178;
    const tatter =
      Math.sin(xNorm * 29.0) * 14 +
      Math.cos(xNorm * 53.0 + 1.1) * 9 +
      Math.sin(xNorm * 87.0) * 5;
    return h - 18 - swallowV - Math.abs(tatter);
  };

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(6, 4);
  ctx.lineTo(w - 6, 4);
  ctx.lineTo(w - 6, hemY(1));
  for (let x = w - 6; x >= 6; x -= 4) {
    ctx.lineTo(x, hemY(x / w));
  }
  ctx.closePath();
  ctx.clip();

  // 深皇家靛蓝羊毛呢旗面底色（肩部风霜褪色，下部凝结深寒阴影）
  const g = ctx.createLinearGradient(0, 0, w * 0.25, h);
  g.addColorStop(0.0, '#22467c');
  g.addColorStop(0.32, '#17376b');
  g.addColorStop(0.70, '#102854');
  g.addColorStop(1.0, '#0a1b3a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 细腻斜纹厚织布经纬纹理（Twill weave + 竖向褶皱明暗）
  ctx.strokeStyle = 'rgba(210, 232, 255, 0.055)';
  ctx.lineWidth = 1;
  for (let y = -w; y < h + w; y += 5) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + w * 0.45);
    ctx.stroke();
  }
  for (let x = 0; x < w; x += 6) {
    const shade = Math.sin((x / w) * Math.PI * 5.0) * 0.5 + 0.5;
    ctx.fillStyle = shade > 0.5
      ? `rgba(186,220,255,${((shade - 0.5) * 0.14).toFixed(3)})`
      : `rgba(6,14,32,${((0.5 - shade) * 0.22).toFixed(3)})`;
    ctx.fillRect(x, 0, 6, h);
  }

  // 双层古银与褪色香槟金刺绣镶边 + 四角哥特结饰
  ctx.strokeStyle = 'rgba(226, 200, 134, 0.78)';
  ctx.lineWidth = 9;
  ctx.strokeRect(20, 20, w - 40, h - 180);
  ctx.strokeStyle = 'rgba(190, 224, 255, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 34, w - 68, h - 208);

  // 赫兰北境盾徽框与凛霜双星长枪刺绣纹章
  const cx = w * 0.5, cy = h * 0.38;
  // 外层银线桂冠环
  ctx.strokeStyle = 'rgba(224, 204, 146, 0.75)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 224, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, Math.PI * 2);
  ctx.stroke();

  // 八芒霜星底徽
  ctx.fillStyle = 'rgba(186, 226, 255, 0.88)';
  ctx.strokeStyle = '#f8fbff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const rad = i % 2 === 0 ? (i % 4 === 0 ? 94 : 62) : 22;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 贯穿徽心的北境守军长枪纹
  ctx.fillStyle = '#f3d98c';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 138);
  ctx.lineTo(cx + 15, cy - 92);
  ctx.lineTo(cx + 6, cy - 84);
  ctx.lineTo(cx + 6, cy + 132);
  ctx.lineTo(cx - 6, cy + 132);
  ctx.lineTo(cx - 6, cy - 84);
  ctx.lineTo(cx - 15, cy - 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 34, cy - 12, 68, 7);

  // 战损焦痕、冻硬冰晶脉络与风雪积霜
  for (let i = 0; i < 42; i++) {
    const fx = rng() * w;
    const fy = rng() * h;
    ctx.strokeStyle = rng() > 0.35
      ? `rgba(226,240,255,${(0.14 + rng() * 0.28).toFixed(3)})`
      : `rgba(12,18,32,${(0.22 + rng() * 0.24).toFixed(3)})`;
    ctx.lineWidth = 1 + rng() * 2.2;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + (rng() - 0.5) * 62, fy + (rng() - 0.5) * 68);
    ctx.stroke();
  }

  // 底部燕尾冻霜结壳与磨损流苏质感
  const frost = ctx.createLinearGradient(0, h * 0.60, 0, h * 0.96);
  frost.addColorStop(0, 'rgba(214,234,255,0)');
  frost.addColorStop(0.65, 'rgba(220,238,255,0.42)');
  frost.addColorStop(1, 'rgba(242,249,255,0.78)');
  ctx.fillStyle = frost;
  ctx.fillRect(0, h * 0.60, w, h * 0.40);
  ctx.restore();

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 3. 圣剑「索尔希里奥多」空灵星象日轮丝光纹理（细腻羽化光环，杜绝硬边剪贴画靶盘！） */
function createSunEmblemTexture(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);

  // 极其柔和的中心羽化日冕光晕
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 246);
  glow.addColorStop(0.0, 'rgba(255,253,240,0.78)');
  glow.addColorStop(0.22, 'rgba(254,242,198,0.34)');
  glow.addColorStop(0.55, 'rgba(224,242,254,0.12)');
  glow.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, sz, sz);

  // 极细星仪同心铭环（低不透明度金银发丝线）
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.56)';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(cx, cy, 174, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(cx, cy, 152, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.36)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2); ctx.stroke();

  // 纤细羽化十字星芒与 12 道星仪丝线（平滑径向衰减）
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isCard = i % 3 === 0;
    const rOut = isCard ? 236 : 186;
    const rg = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    rg.addColorStop(0.0, isCard ? 'rgba(255,253,242,0.72)' : 'rgba(254,240,190,0.42)');
    rg.addColorStop(0.55, isCard ? 'rgba(253,230,138,0.28)' : 'rgba(186,230,253,0.18)');
    rg.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.strokeStyle = rg;
    ctx.lineWidth = isCard ? 3.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
    ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    ctx.stroke();
  }

  // 环周微小星尘点饰
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rr = i % 2 === 0 ? 174 : 152;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(255,251,235,0.78)' : 'rgba(186,230,253,0.52)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, i % 4 === 0 ? 3.2 : 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 4. 赫兰曲面鸢尾骑士铁盾战痕 Canvas 纹理（锻铁铆边 + 赫兰冰蓝人字纹 + 古龙爪痕） */
function createBattleShieldTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(7331);

  // 锻铁边缘基底与深海赫兰搪瓷盾面
  const bg = ctx.createLinearGradient(0, 0, sz, sz);
  bg.addColorStop(0, '#2a4673');
  bg.addColorStop(0.55, '#1d365c');
  bg.addColorStop(1, '#152542');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 银白霜饰人字纹章（Chevron）与竖向锻铁加强筋
  ctx.strokeStyle = 'rgba(205, 224, 245, 0.55)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(16, sz * 0.56);
  ctx.lineTo(sz * 0.5, sz * 0.34);
  ctx.lineTo(sz - 16, sz * 0.56);
  ctx.stroke();

  ctx.fillStyle = '#5f738f';
  ctx.fillRect(sz * 0.5 - 6, 12, 12, sz - 24);
  ctx.fillRect(14, sz * 0.34, sz - 28, 10);

  // 锻铁包边与周边铆钉
  ctx.strokeStyle = '#8ea3bd';
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, sz - 16, sz - 16);
  ctx.fillStyle = '#dbe7f5';
  for (let i = 0; i < 8; i++) {
    const t = 24 + i * 30;
    ctx.beginPath(); ctx.arc(t, 12, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, t, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sz - 12, t, 3, 0, Math.PI * 2); ctx.fill();
  }

  // 狰狞古龙三道斜劈爪痕（暗裂芯 + 金属翻边高光）
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(44 + i * 28, 42 + i * 16);
    ctx.lineTo(178 + i * 22, 184 + i * 14);
    ctx.stroke();
    ctx.strokeStyle = '#e2eefb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42 + i * 28, 44 + i * 16);
    ctx.lineTo(176 + i * 22, 186 + i * 14);
    ctx.stroke();
  }

  // 霜花结冰与战火熏迹
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = rng() > 0.45 ? 'rgba(228,242,255,0.24)' : 'rgba(15,23,42,0.34)';
    ctx.beginPath();
    ctx.arc(rng() * sz, rng() * sz, 3 + rng() * 13, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 5. 干裂硬霜魔晶矿脉 Canvas 纹理 */
function createCrackedCrystalTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeSeededRandom(5519);

  const g = ctx.createLinearGradient(0, 0, 0, sz);
  g.addColorStop(0, '#cfd8e3');
  g.addColorStop(0.45, '#7e8fa6');
  g.addColorStop(1, '#3b4a61');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 干裂硬霜网络
  for (let i = 0; i < 34; i++) {
    let x = rng() * sz, y = rng() * sz;
    ctx.strokeStyle = rng() > 0.4 ? 'rgba(241,245,249,0.65)' : 'rgba(15,23,42,0.55)';
    ctx.lineWidth = 1 + rng() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rng() - 0.5) * 52;
      y += (rng() - 0.5) * 52;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 安全克隆共享 PBR 纹理并独立设置平铺，绝不污染共享 texLib/worldTex 实例 */
function clonePbrTex(THREE, tracker, srcTex, rx = 1, ry = 1) {
  if (!srcTex || typeof srcTex.clone !== 'function') return null;
  const cloned = srcTex.clone();
  cloned.wrapS = THREE.RepeatWrapping;
  cloned.wrapT = THREE.RepeatWrapping;
  cloned.repeat.set(Math.max(0.01, rx), Math.max(0.01, ry));
  cloned.needsUpdate = true;
  return tracker.tex(cloned);
}

/** 6. 古典深雕安魂石碑漫反射 + 深浮雕凹凸 Canvas 纹理（哥特尖拱深龛 + 阴刻铭文 + 积霜风化） */
function createReliefSteleTextures(THREE, tracker) {
  const w = 384;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const ctx = diffC.getContext('2d');
  const bumpC = makeCanvas(w, h);
  const bctx = bumpC.getContext('2d');
  const rng = makeSeededRandom(88421);

  // 风化雪瓷灰白石底面 + 凹凸基准灰
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#e2edf9');
  bg.addColorStop(0.55, '#c2d3e7');
  bg.addColorStop(1.0, '#99aec8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, w, h);

  // 石材风蚀斑点与微裂纹
  for (let i = 0; i < 420; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const pw = 2 + rng() * 5;
    const ph = 2 + rng() * 4;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(246,251,255,0.26)' : 'rgba(28,44,72,0.20)';
    ctx.fillRect(px, py, pw, ph);
    bctx.fillStyle = rng() > 0.5 ? 'rgba(175,175,175,0.28)' : 'rgba(42,42,42,0.28)';
    bctx.fillRect(px, py, pw, ph);
  }

  // 外层深雕哥特尖拱龛框
  const drawGothicArchPath = (c2d, pad) => {
    const lx = pad;
    const rx = w - pad;
    const by = h - pad;
    const springY = h * 0.36;
    const apexY = pad + 18;
    c2d.beginPath();
    c2d.moveTo(lx, by);
    c2d.lineTo(lx, springY);
    c2d.quadraticCurveTo(lx + 10, apexY + 26, w * 0.5, apexY);
    c2d.quadraticCurveTo(rx - 10, apexY + 26, rx, springY);
    c2d.lineTo(rx, by);
    c2d.closePath();
  };

  // 内凹石龛深影
  drawGothicArchPath(ctx, 28);
  ctx.fillStyle = 'rgba(30, 48, 78, 0.34)';
  ctx.fill();
  drawGothicArchPath(bctx, 28);
  bctx.fillStyle = '#383838';
  bctx.fill();

  // 多层阳刻阶梯石框线脚（强烈凿刻明暗立体感）
  for (const [pad, lw, col, bcol] of [
    [16, 14, '#f2f8ff', '#e8e8e8'],
    [30, 6, '#486082', '#1c1c1c'],
    [40, 5, '#e8f3ff', '#d4d4d4'],
    [48, 3, '#587094', '#282828'],
  ]) {
    drawGothicArchPath(ctx, pad);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.stroke();
    drawGothicArchPath(bctx, pad);
    bctx.strokeStyle = bcol;
    bctx.lineWidth = lw;
    bctx.stroke();
  }

  // 中上部阳刻浮雕：赫兰太阳长枪与双翼霜桂浮雕纹章（深凿阴底+受光白脊）
  const cx = w * 0.5;
  const cy = h * 0.37;
  // 暗影落差底
  ctx.save();
  ctx.translate(3, 4);
  ctx.fillStyle = 'rgba(22, 36, 60, 0.55)';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? (i % 4 === 0 ? 60 : 44) : 18;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  for (const [c2d, strokeC, fillC] of [
    [ctx, '#f8fbff', '#e4effb'],
    [bctx, '#f4f4f4', '#dcdcdc'],
  ]) {
    c2d.strokeStyle = strokeC;
    c2d.lineWidth = 6.5;
    c2d.beginPath();
    c2d.arc(cx, cy, 76, Math.PI * 0.16, Math.PI * 0.84);
    c2d.stroke();
    c2d.beginPath();
    c2d.arc(cx, cy, 76, Math.PI * 1.16, Math.PI * 1.84);
    c2d.stroke();

    c2d.fillStyle = fillC;
    c2d.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      const r = i % 2 === 0 ? (i % 4 === 0 ? 60 : 44) : 18;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) c2d.moveTo(px, py);
      else c2d.lineTo(px, py);
    }
    c2d.closePath();
    c2d.fill();

    c2d.fillRect(cx - 5, cy - 86, 10, 174);
    c2d.fillRect(cx - 30, cy - 10, 60, 8);
  }

  // 下半部深阴刻古老安魂铭文横列（凿刻高光下缘 + 深槽阴影）
  for (let row = 0; row < 6; row++) {
    const ry = h * 0.61 + row * 24;
    const lineW = (row === 0 || row === 5) ? 148 : (188 - (row % 2) * 24);
    ctx.strokeStyle = 'rgba(24, 38, 64, 0.78)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx - lineW * 0.5, ry);
    ctx.lineTo(cx + lineW * 0.5, ry);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(246, 251, 255, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - lineW * 0.5, ry + 3.5);
    ctx.lineTo(cx + lineW * 0.5, ry + 3.5);
    ctx.stroke();

    bctx.strokeStyle = '#181818';
    bctx.lineWidth = 5.5;
    bctx.beginPath();
    bctx.moveTo(cx - lineW * 0.5, ry);
    bctx.lineTo(cx + lineW * 0.5, ry);
    bctx.stroke();
  }

  // 顶部积霜与底部雪渍
  const frostTop = ctx.createLinearGradient(0, 0, 0, 96);
  frostTop.addColorStop(0, 'rgba(248,252,255,0.74)');
  frostTop.addColorStop(1, 'rgba(248,252,255,0)');
  ctx.fillStyle = frostTop;
  ctx.fillRect(0, 0, w, 96);

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = tracker.tex(new THREE.CanvasTexture(bumpC));
  return { map, bumpMap };
}

/** 构造自然连绵起伏的阿尔卑斯式雪岭山脊网格（彻底告别 6 边圆锥路障！含顶点雪线着色与冰川刃脊） */
function createAlpineRidgeGeometry(THREE, tracker, {
  arcHalfAngle = 1.32,
  radiusX = 28.0,
  radiusZ = 15.0,
  centerZ = -1.5,
  baseThickness = 11.5,
  minHeight = 4.2,
  maxHeight = 18.5,
  centerPassDip = 0.64, // 中央冰谷山口自然下凹系数，敞开远谷霞光与极光视野
  seed = 101,
  uSegs = 84,
  vSegs = 12,
  isFar = false,
} = {}) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const vertCount = cols * rows;
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  const ridged = (x) => 1.0 - Math.abs(Math.sin(x));
  const fbmRidge = (u, s) => {
    const a = ridged(u * 5.2 + s * 1.1) * 0.50;
    const b = ridged(u * 11.4 - s * 2.3 + 0.7) * 0.28;
    const c = ridged(u * 23.0 + s * 3.7) * 0.14;
    const d = Math.sin(u * 3.1 + s * 0.5) * 0.08 + 0.08;
    return Math.max(0, Math.min(1.15, a + b + c + d));
  };

  // 颜色调色板：深蓝岩基 → 冷灰冰岩腹 → 银蓝雪脊 → 雪瓷冰白峰冠
  const rockCol = isFar ? [0.16, 0.25, 0.40] : [0.14, 0.21, 0.34];
  const slateCol = isFar ? [0.28, 0.42, 0.62] : [0.26, 0.39, 0.58];
  const snowCol = isFar ? [0.76, 0.88, 0.99] : [0.86, 0.94, 1.00];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = 盆地前沿山脚, 0.56 = 主雪岭刃脊峰线, 1.0 = 山背外坡
    // 山脊纵剖面：缓坡裙脚 → 险峻刃脊主峰 → 外侧雪脊回落
    let profileY;
    if (v <= 0.58) {
      const t = v / 0.58;
      profileY = Math.pow(t, 1.18);
    } else {
      const t = (v - 0.58) / 0.42;
      profileY = 1.0 - t * t * 0.82;
    }

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs; // 0..1 左翼 → 后中 → 右翼
      const ang = (u - 0.5) * 2.0 * arcHalfAngle; // -arcHalfAngle..+arcHalfAngle
      const radialOut = (v - 0.15) * baseThickness;

      // 局部刃脊次级山嘴前后起伏（消除机械平滑圆弧感！）
      const spurOffset = (Math.sin(u * 17.0 + seed) * 1.15 + Math.cos(u * 29.0 - seed * 1.4) * 0.55) * Math.sin(v * Math.PI);
      const rx = radiusX + radialOut + spurOffset * 0.55;
      const rz = radiusZ + radialOut + spurOffset * 0.72;

      const x = Math.sin(ang) * rx;
      const z = centerZ - Math.cos(ang) * rz;

      // 高度场：中央 U 型冰川山口自然低鞍 + 东西两翼连绵雄伟雪山群峰
      const distFromCenter = Math.abs(u - 0.5) * 2.0; // 0 在中央，1 在两翼
      const passEnvelope = 1.0 - centerPassDip * Math.exp(-Math.pow(distFromCenter / 0.34, 2.2));
      const wingTaper = 1.0 - 0.32 * Math.pow(Math.max(0, (distFromCenter - 0.72) / 0.28), 1.8);
      const ridgeNoise = fbmRidge(u * 2.8, seed);
      const crestH = (minHeight + (maxHeight - minHeight) * Math.pow(ridgeNoise, 1.25)) * passEnvelope * wingTaper;

      // 坡面冰川冲沟刻痕与二次台阶
      const gully = Math.sin(u * 38.0 + v * 5.2 + seed) * 0.55 * Math.sin(v * Math.PI) * (1.0 - Math.abs(v - 0.58));
      const y = -0.65 + crestH * profileY + gully;

      const idx = iv * cols + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = u * 10.0;
      uvs[idx * 2 + 1] = v * 3.0;

      // 按高程与刃脊雪线混合顶点色（山脚暗玄岩、中腹冰青岩、刃脊与缓雪坡自然积雪）
      const elevNorm = Math.max(0, Math.min(1, (y + 0.4) / Math.max(4.0, maxHeight * 0.85)));
      const snowLine = Math.max(0, Math.min(1, (profileY - 0.36) * 1.45 + (ridgeNoise - 0.45) * 0.32 + (v < 0.22 ? (0.22 - v) * 2.4 : 0)));
      const midBlend = Math.min(1, elevNorm * 1.35);
      const r0 = rockCol[0] + (slateCol[0] - rockCol[0]) * midBlend;
      const g0 = rockCol[1] + (slateCol[1] - rockCol[1]) * midBlend;
      const b0 = rockCol[2] + (slateCol[2] - rockCol[2]) * midBlend;

      const sMix = Math.max(0, Math.min(1, snowLine * 0.92));
      colors[idx * 3] = r0 + (snowCol[0] - r0) * sMix;
      colors[idx * 3 + 1] = g0 + (snowCol[1] - g0) * sMix;
      colors[idx * 3 + 2] = b0 + (snowCol[2] - b0) * sMix;
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 构造残缺凹槽古典断柱几何体（16 道古典凹槽 + 真实斜劈断裂面 + 顶点自然积雪着色，告别菠萝尖顶与悬浮雪盖！） */
function createFlutedBrokenColumnGeo(THREE, tracker, radius, height, seed) {
  const segR = 32;
  const segH = 12;
  const geo = tracker.geo(new THREE.CylinderGeometry(
    Math.max(0.12, radius * 0.93),
    Math.max(0.14, radius),
    Math.max(0.5, height),
    segR,
    segH,
    false
  ));
  geo.translate(0, height * 0.5, 0);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const breakTiltAngle = (seed % 7) * 0.88 + 0.35;
  const cosA = Math.cos(breakTiltAngle);
  const sinA = Math.sin(breakTiltAngle);
  const breakSlope = 0.42 + ((seed % 5) * 0.065);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const yn = Math.max(0, Math.min(1, y / Math.max(0.01, height)));
    const ang = Math.atan2(z, x);

    // 柱身雕刻 16 道古典凹槽（Fluting）与柱腰收分（Entasis）
    let grooveDepth = 0;
    if (r > radius * 0.35 && yn > 0.03) {
      const fluteWave = Math.max(0, Math.sin(ang * 16.0));
      grooveDepth = Math.pow(fluteWave, 1.35);
      const groove = 1.0 - 0.072 * grooveDepth * (yn > 0.96 ? 0.5 : 1.0);
      const entasis = 1.0 + Math.sin(yn * Math.PI) * 0.028;
      x *= groove * entasis;
      z *= groove * entasis;
    }

    // 自然斜劈石材剪切平面（所有顶盖与上段点统一沿斜裂平面截切，仅外沿含轻微崩石微台阶）
    const proj = x * cosA + z * sinA;
    const edgeRim = Math.min(1, r / Math.max(0.05, radius));
    const microSpall = edgeRim * edgeRim * (Math.sin(ang * 3.0 + seed) * 0.024 + Math.cos(ang * 5.0 - seed) * 0.012);
    const shearPlaneY = height + proj * breakSlope + microSpall;

    let onTopFracture = 0;
    if (yn >= 0.995) {
      y = shearPlaneY;
      onTopFracture = 1.0;
    } else if (yn > 0.62) {
      const blend = (yn - 0.62) / 0.38;
      const linearY = y;
      const targetY = Math.min(shearPlaneY, linearY + (shearPlaneY - height) * blend * blend);
      y = targetY;
      if (y > shearPlaneY - 0.06) onTopFracture = 0.65;
    }

    pos.setXYZ(i, x, Math.max(0.0, y), z);

    // 顶点着色：凹槽微冷灰蓝、迎风上沿与斜劈断口自然覆盖雪瓷白霜
    const snowCap = Math.min(1, onTopFracture * 0.92 + Math.max(0, (yn - 0.84) / 0.16) * 0.42);
    const shade = 1.0 - grooveDepth * 0.11;
    const baseR = 0.80 * shade;
    const baseG = 0.86 * shade;
    const baseB = 0.94 * shade;
    colors[i * 3] = baseR + (0.98 - baseR) * snowCap;
    colors[i * 3 + 1] = baseG + (0.99 - baseG) * snowCap;
    colors[i * 3 + 2] = baseB + (1.00 - baseB) * snowCap;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造真实六面尖顶天然水晶柱几何体（六棱柱身 + 不对称六面金字塔尖晶冠，杜绝平顶圆柱断桩！） */
function createPointedCrystalSpireGeo(THREE, tracker, rBase = 0.38, rShoulder = 0.25, shaftH = 1.85, tipH = 0.82) {
  const sides = 6;
  const positions = [];
  const uvs = [];
  const indices = [];

  const ringBase = [];
  const ringMid = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const asym = 1.0 + Math.sin(i * 2.1 + 0.4) * 0.11;
    ringBase.push([Math.cos(a) * rBase * asym, 0, Math.sin(a) * rBase * asym]);
    const shY = shaftH * (0.94 + Math.cos(i * 1.7) * 0.06);
    ringMid.push([Math.cos(a) * rShoulder * asym, shY, Math.sin(a) * rShoulder * asym]);
  }
  const apex = [rShoulder * 0.08, shaftH + tipH, -rShoulder * 0.05];

  const pushTri = (a, b, c, ua, ub, uc) => {
    const baseIdx = positions.length / 3;
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    indices.push(baseIdx, baseIdx + 1, baseIdx + 2);
  };

  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const u0 = i / sides;
    const u1 = (i + 1) / sides;
    // 柱身六面（逆时针外法线）
    pushTri(ringBase[i], ringBase[j], ringMid[j], [u0, 0], [u1, 0], [u1, 0.72]);
    pushTri(ringBase[i], ringMid[j], ringMid[i], [u0, 0], [u1, 0.72], [u0, 0.72]);
    // 尖顶六面自然晶冠
    pushTri(ringMid[i], ringMid[j], apex, [u0, 0.72], [u1, 0.72], [(u0 + u1) * 0.5, 1.0]);
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 构造自然雕塑风蚀雪堆丘几何体（平滑细分有机雪坡，替代八角蛋糕圆台） */
function createSculptedSnowdriftDaisGeo(THREE, tracker, rx = 1.65, rz = 1.48, h = 0.78, seed = 42) {
  const segU = 32;
  const segV = 14;
  const geo = tracker.geo(new THREE.SphereGeometry(1, segU, segV, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const rad = Math.hypot(vx, vz);
    const driftWave =
      1.0 +
      Math.sin(ang * 2.0 + seed) * 0.14 * rad +
      Math.cos(ang * 3.0 - seed * 0.7) * 0.08 * rad +
      Math.sin(ang * 5.0 + seed * 1.3) * 0.04 * rad;
    const ridgeCrest = Math.pow(Math.max(0, vy), 0.78) * (1.0 + Math.sin(vx * 2.6 + vz * 1.8 + seed) * 0.08);
    const x = vx * rx * driftWave;
    const z = vz * rz * driftWave;
    const y = Math.max(-0.02, ridgeCrest * h);
    pos.setXYZ(i, x, y, z);

    const t = Math.min(1, y / Math.max(0.05, h));
    colors[i * 3] = 0.78 + t * 0.21;
    colors[i * 3 + 1] = 0.87 + t * 0.12;
    colors[i * 3 + 2] = 0.96 + t * 0.04;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造真正菱形剖面收窄大剑剑身几何体（中央血槽 + 四斜面利刃 + 锋锐剑尖） */
function createSolHeliodorBladeGeo(THREE, tracker) {
  // 从护手下沿 y = 1.46 向下延伸至剑尖 y = -1.26（总长 2.72m）
  const sections = [
    { y: 1.46, hw: 0.115, spineZ: 0.042, fullerW: 0.032, fullerZ: 0.028 },
    { y: 1.18, hw: 0.104, spineZ: 0.038, fullerW: 0.028, fullerZ: 0.025 },
    { y: 0.45, hw: 0.094, spineZ: 0.034, fullerW: 0.024, fullerZ: 0.022 },
    { y: -0.35, hw: 0.080, spineZ: 0.029, fullerW: 0.016, fullerZ: 0.024 },
    { y: -0.82, hw: 0.060, spineZ: 0.022, fullerW: 0.008, fullerZ: 0.021 },
    { y: -1.26, hw: 0.003, spineZ: 0.003, fullerW: 0.001, fullerZ: 0.003 },
  ];
  // 每层截面 8 个轮廓点构成带中央浅血槽的菱形剑刃剖面
  const ringPts = (s) => [
    [s.hw, s.y, 0],
    [s.fullerW, s.y, s.spineZ],
    [0, s.y, s.fullerZ],
    [-s.fullerW, s.y, s.spineZ],
    [-s.hw, s.y, 0],
    [-s.fullerW, s.y, -s.spineZ],
    [0, s.y, -s.fullerZ],
    [s.fullerW, s.y, -s.spineZ],
  ];
  const positions = [];
  const indices = [];
  const pushTri = (a, b, c) => {
    const idx = positions.length / 3;
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    indices.push(idx, idx + 1, idx + 2);
  };

  for (let s = 0; s < sections.length - 1; s++) {
    const rA = ringPts(sections[s]);
    const rB = ringPts(sections[s + 1]);
    for (let k = 0; k < 8; k++) {
      const kn = (k + 1) % 8;
      pushTri(rA[k], rB[k], rB[kn]);
      pushTri(rA[k], rB[kn], rA[kn]);
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 构造细分噪声雕刻冰川岩层与覆雪冰脊（彻底替代 5 边圆锥古龙冰丘） */
function createSculptedGlacialMoundGeo(THREE, tracker, {
  rx = 3.2,
  ry = 2.8,
  rz = 2.6,
  seed = 17,
  segU = 28,
  segV = 16,
} = {}) {
  const geo = tracker.geo(new THREE.SphereGeometry(1, segU, segV, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const r = Math.hypot(vx, vz);

    // 冰川层理台阶 + 风雕刃脊起伏
    const strata = Math.sin(vy * 14.0 + Math.sin(ang * 3.0 + seed) * 1.4) * 0.065 * r;
    const ridge = Math.sin(ang * 3.0 + seed) * 0.16 + Math.cos(ang * 5.0 - seed * 1.3) * 0.09;
    const flute = Math.cos(ang * 8.0 + vy * 4.0 + seed) * 0.045;
    const radialScale = 1.0 + ridge * (0.45 + 0.55 * r) + strata + flute;

    const x = vx * rx * radialScale;
    const z = vz * rz * radialScale;
    const peakShape = Math.pow(Math.max(0, vy), 0.86) * (1.0 + Math.sin(ang * 2.0 + seed * 0.7) * 0.12);
    const y = Math.max(-0.18, peakShape * ry + strata * 0.65);
    pos.setXYZ(i, x, y, z);

    // 顶点自然混合：冰裂深蓝底 → 半透冰川青腹 → 柔霜雪瓷脊冠
    const hNorm = Math.max(0, Math.min(1, y / Math.max(0.2, ry)));
    const snowBlend = Math.max(0, Math.min(1, (hNorm - 0.34) * 1.45 + Math.sin(ang * 4.0 + seed) * 0.12));
    const rBase = 0.24 + hNorm * 0.34;
    const gBase = 0.44 + hNorm * 0.38;
    const bBase = 0.68 + hNorm * 0.28;
    colors[i * 3] = rBase + (0.90 - rBase) * snowBlend;
    colors[i * 3 + 1] = gBase + (0.95 - gBase) * snowBlend;
    colors[i * 3 + 2] = bBase + (1.00 - bBase) * snowBlend;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造平滑 14 径向段锥度弯曲古龙寒冰肋骨（告别 5 边棱管！） */
function createTaperedCurvedRibGeo(THREE, tracker, curve, tubularSegs = 22, radialSegs = 14, rStart = 0.22, rEnd = 0.042) {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const uvs = [];
  const indices = [];
  const p = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const rad = rStart + (rEnd - rStart) * Math.pow(t, 0.78);
    // 椭圆骨节横截面（外宽内扁，真实肋骨骨骼廓形）
    const rx = rad * 1.18;
    const ry = rad * 0.74;
    for (let j = 0; j <= radialSegs; j++) {
      const phi = (j / radialSegs) * Math.PI * 2;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      v.copy(p)
        .addScaledVector(N, c * rx)
        .addScaledVector(B, s * ry);
      positions.push(v.x, v.y, v.z);
      uvs.push(j / radialSegs, t);
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 构造有机覆雪冰川岩块几何体（替代六角蓝饼浮冰台与水泥挡车石） */
function createOrganicSnowRockGeo(THREE, tracker, sx = 1.2, sy = 0.42, sz = 0.85, seed = 11) {
  const geo = tracker.geo(new THREE.IcosahedronGeometry(1, 2));
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n1 = Math.sin(vx * 3.1 + seed) * Math.cos(vz * 2.7 - seed * 0.6) * 0.22;
    const n2 = Math.sin((vx + vz) * 5.4 + vy * 3.2 + seed * 1.4) * 0.09;
    const scale = 1.0 + n1 + n2;
    const x = vx * sx * scale;
    const z = vz * sz * scale;
    const y = vy < 0 ? vy * sy * 0.35 : Math.pow(vy, 0.85) * sy * scale;
    pos.setXYZ(i, x, y, z);

    // 顶部朝天面自然积雪，侧腹露出高山蓝灰板岩
    const snowAmt = Math.max(0, Math.min(1, (vy - 0.12) * 2.1 + n1 * 0.45));
    const rockR = 0.34, rockG = 0.44, rockB = 0.58;
    colors[i * 3] = rockR + (0.93 - rockR) * snowAmt;
    colors[i * 3 + 1] = rockG + (0.97 - rockG) * snowAmt;
    colors[i * 3 + 2] = rockB + (1.00 - rockB) * snowAmt;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造真正曲面倒角哥特鸢尾骑士铁盾几何体（替代平板纸盒盾） */
function createCurvedHeaterShieldGeo(THREE, tracker) {
  const sh = new THREE.Shape();
  sh.moveTo(-0.42, 0.58);
  sh.quadraticCurveTo(0, 0.64, 0.42, 0.58);
  sh.lineTo(0.41, 0.12);
  sh.bezierCurveTo(0.40, -0.26, 0.20, -0.52, 0.0, -0.64);
  sh.bezierCurveTo(-0.20, -0.52, -0.40, -0.26, -0.41, 0.12);
  sh.closePath();

  const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  geo.translate(0, 0, -0.0275);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // 真实弧面盾体弯曲（向前凸弧）
    const curveZ = z + (0.095 - x * x * 0.52);
    pos.setZ(i, curveZ);
    uv.setXY(i, (x + 0.44) / 0.88, (y + 0.66) / 1.32);
  }
  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造层叠垂坠冰霜披风几何体（细腻放射褶皱 + 脊线覆霜顶点着色，彻底替代灰色方块土豆） */
function createDrapedCloakGeo(THREE, tracker) {
  const segX = 24;
  const segZ = 18;
  const geo = tracker.geo(new THREE.PlaneGeometry(1.48, 1.05, segX, segZ));
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / 0.74; // -1..1
    const nz = z / 0.525; // -1..1
    // 从左侧肩扣 (-0.36, -0.18) 向右下自然垂坠摊开的多重布褶
    const dx = x - (-0.32);
    const dz = z - (-0.12);
    const dist = Math.hypot(dx, dz);
    const ang = Math.atan2(dz, dx);

    const envelope = Math.exp(-(nx * nx * 0.92 + nz * nz * 1.15));
    const shoulderMound = Math.exp(-dist * dist * 2.8) * 0.24;
    const folds = (Math.sin(ang * 7.0 + dist * 2.4) * 0.5 + 0.5) * 0.095 * Math.min(1, dist * 1.8) * envelope;
    const hemCurl = Math.max(0, dist - 0.52) * Math.sin(ang * 11.0) * 0.04;
    const y = Math.max(0.015, envelope * 0.20 + shoulderMound + folds + hemCurl);

    // 边缘向内自然收拢呈披风廓形
    const radialWarp = 1.0 + Math.sin(ang * 3.0) * 0.14;
    pos.setXYZ(i, x * radialWarp, y, z * (0.94 + Math.cos(ang * 2.0) * 0.10));

    // 深蓝赫兰披风布料，褶皱高脊自然覆上一层冷白冻霜
    const frostRim = Math.max(0, Math.min(1, (folds / 0.085) * 0.55 + Math.max(0, (y - 0.24) * 2.4)));
    colors[i * 3] = 0.14 + (0.84 - 0.14) * frostRim;
    colors[i * 3 + 1] = 0.24 + (0.92 - 0.24) * frostRim;
    colors[i * 3 + 2] = 0.42 + (0.99 - 0.42) * frostRim;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta, isSoftware } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeSeededRandom(20261205);

  // 预分配复用对象（杜绝 update 逐帧 GC）
  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpColC = new THREE.Color();
  const deadCrystalCol = new THREE.Color(0x5c759e);
  const deadEmissiveCol = new THREE.Color(0x2858a8);
  const deadVioletEmissiveCol = new THREE.Color(0x4b348c);
  const surgeGoldCol = new THREE.Color(0xfff1c1);
  const auroraCyanCol = new THREE.Color(0x38bdf8);
  const auroraDeepCol = new THREE.Color(0x60a5fa);
  const bladeDormantCol = new THREE.Color(0xf8fafc);
  const bladeGoldCol = new THREE.Color(0xfef08a);
  const bladeSolarCol = new THREE.Color(0xffffff);
  const dummyObj = new THREE.Object3D();

  // 场景核心状态机
  const state = {
    swordDrawn: false,
    swordAnim: 0,           // 0..1 拔剑与天柱爆发进度
    swordWaveRadius: 0,     // 向四周崖壁席卷的矿脉点亮波半径
    spearReinforced: false,
    spearSealAnim: 0,       // 0..1 诺曼底军枪加固封印进度
    spearShockTime: -10,    // 最近一次冲击波爆发时间
    moltResonance: 0,       // 探查叙拉古冰丘时的剧烈低温共振衰减量
    brazierLit: false,
    brazierGlow: 0,         // 0..1 火油盆点亮渐变
    laojiInspected: false,
    tremorClock: 0,
    tremorStrength: 0,
    lastElapsed: 0,
  };

  // =========================================================================
  // 阶段 1 · 精制：盆地冻土冰原主舞台、三面环抱玄岩雪崖、出口锚点与地标
  // =========================================================================
  const floorTex = createBasinFloorTextures(THREE, tracker);
  const crystalCrackTex = createCrackedCrystalTexture(THREE, tracker);
  const bannerTex = createHelaBannerTexture(THREE, tracker);
  const sunEmblemTex = createSunEmblemTexture(THREE, tracker);
  const shieldTex = createBattleShieldTexture(THREE, tracker);
  const reliefSteleTex = createReliefSteleTextures(THREE, tracker);

  // 安全可选链读取全套雪原 / 冰晶 / 哥特石材 / 大理石 / 寒木 / 锻铁 PBR 通道
  const snowGroundNorm = clonePbrTex(THREE, tracker, texLib?.snowGround?.normalMap, 6, 4) || worldTex?.normals?.plaster || null;
  const snowGroundMap = clonePbrTex(THREE, tracker, texLib?.snowGround?.map, 4, 4);
  const snowGroundRough = clonePbrTex(THREE, tracker, texLib?.snowGround?.roughnessMap, 4, 4) || worldTex?.roughness?.plaster || null;

  const mountainNorm = clonePbrTex(THREE, tracker, texLib?.snowGround?.normalMap, 10, 4)
    || clonePbrTex(THREE, tracker, texLib?.courtyardStone?.normalMap, 10, 4)
    || worldTex?.normals?.ashlar
    || null;
  const mountainRough = clonePbrTex(THREE, tracker, texLib?.snowGround?.roughnessMap, 10, 4)
    || worldTex?.roughness?.ashlar
    || null;

  const stonePbrMap = clonePbrTex(THREE, tracker, texLib?.courtyardStone?.map, 2.2, 2.2) || worldTex?.stoneWall?.('dark') || null;
  const stonePbrNorm = clonePbrTex(THREE, tracker, texLib?.courtyardStone?.normalMap, 2.2, 2.2) || worldTex?.normals?.ashlar || null;
  const stonePbrRough = clonePbrTex(THREE, tracker, texLib?.courtyardStone?.roughnessMap, 2.2, 2.2) || worldTex?.roughness?.ashlar || null;

  const marblePbrMap = clonePbrTex(THREE, tracker, texLib?.marble?.map, 1.8, 1.8) || stonePbrMap;
  const marblePbrNorm = clonePbrTex(THREE, tracker, texLib?.marble?.normalMap, 1.8, 1.8) || worldTex?.normals?.marble || null;
  const marblePbrRough = clonePbrTex(THREE, tracker, texLib?.marble?.roughnessMap, 1.8, 1.8) || worldTex?.roughness?.marble || null;

  const iceCrystalNorm = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.normalMap, 1.6, 2.0) || worldTex?.normals?.marble || null;
  const iceCrystalRough = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.roughnessMap, 1.6, 2.0) || worldTex?.roughness?.marble || null;
  const iceCrystalEmis = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.emissiveMap, 1.6, 2.0);

  const barkPbrNorm = clonePbrTex(THREE, tracker, texLib?.darkBark?.normalMap, 1.5, 2.2) || worldTex?.normals?.walnut || null;
  const barkPbrRough = clonePbrTex(THREE, tracker, texLib?.darkBark?.roughnessMap, 1.5, 2.2) || worldTex?.roughness?.walnut || null;
  const ironPbrNorm = worldTex?.normals?.iron || null;
  const ironPbrRough = worldTex?.roughness?.iron || null;

  // 主雪瓷冰原地面（有机微起伏 + 后沿 z∈[-14.2,-24.2] 着色器雪雾平滑消融，彻底消除直尺桌沿截断！）
  const groundHorizonUniforms = {
    uHorizonMistColor: { value: new THREE.Color(0x7ca6d8) },
  };
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: floorTex.map,
    normalMap: snowGroundNorm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: floorTex.roughnessMap,
    color: 0xecf5ff,
    emissive: new THREE.Color(0x2e4e7c),
    emissiveIntensity: 0.36,
    roughness: 0.64,
    metalness: 0.06,
    transparent: true,
    depthWrite: true,
  }));
  groundMat.customProgramCacheKey = () => 'requiem_basin_ground_horizon_fade_v2';
  groundMat.onBeforeCompile = (shader) => {
    shader.uniforms.uHorizonMistColor = groundHorizonUniforms.uHorizonMistColor;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vGroundWorldPos;
        `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vGroundWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform vec3 uHorizonMistColor;
        varying vec3 vGroundWorldPos;
        `
      )
      .replace(
        '#include <dithering_fragment>',
        /* glsl */ `
        float zWave = sin(vGroundWorldPos.x * 0.21) * 1.25 + cos(vGroundWorldPos.x * 0.53 + 1.1) * 0.65;
        float backFade = smoothstep(-24.2 + zWave * 0.45, -14.2 + zWave * 0.65, vGroundWorldPos.z);
        float sideFade = smoothstep(34.5, 25.0, abs(vGroundWorldPos.x));
        float mistBlend = smoothstep(0.0, 0.76, 1.0 - backFade);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uHorizonMistColor, mistBlend * 0.92);
        float horizonAlpha = smoothstep(0.0, 0.78, backFade) * sideFade;
        if (horizonAlpha < 0.005) discard;
        gl_FragColor.a *= horizonAlpha;
        #include <dithering_fragment>
        `
      );
  };

  const groundGeo = tracker.geo(new THREE.PlaneGeometry(70, 38, 48, 28));
  groundGeo.rotateX(-Math.PI * 0.5);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i);
    const gz = gPos.getZ(i) - 7.0; // world Z
    // 严格保持可走区域与核心地标区 (z ∈ [-6.5, 3.4]) 平整为 y=0，远后沿与前景边缘轻微雪浪起伏
    const backT = Math.max(0, Math.min(1, (-7.2 - gz) / 8.5));
    const frontT = Math.max(0, Math.min(1, (gz - 3.6) / 4.2));
    const driftH =
      backT * backT * (0.28 + Math.sin(gx * 0.24 + 0.7) * 0.24 + Math.cos(gx * 0.51 - gz * 0.18) * 0.14) +
      frontT * frontT * (Math.sin(gx * 0.35) * 0.12);
    gPos.setY(i, driftH);
  }
  gPos.needsUpdate = true;
  groundGeo.computeVertexNormals();

  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(0, 0, -7.0);
  ground.receiveShadow = true;
  ground.renderOrder = -5;
  ground.userData.keepInFarLayer = true;
  group.add(ground);

  // 专属无砖缝冰川雪原微霜闪光覆盖层（显式声明 isWetGroundSheenOverlay / isWetGroundOverlay，
  // 杜绝 world-engine.js 在高山雪原注入城市地砖雨格与白色圆圈雨点印！）
  const frostSheenMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSparkle: { value: 0.42 },
      uSolarWarm: { value: 0.0 },
      uTint: { value: new THREE.Color(0xcce8ff) },
      uWarmTint: { value: new THREE.Color(0xfff1c9) },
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
      uniform float uSparkle;
      uniform float uSolarWarm;
      uniform vec3 uTint;
      uniform vec3 uWarmTint;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 wp = vWorldPos.xz;
        // 风雕雪原柔润冰晶光泽带（零网格、零砖缝、零圆圈）
        float driftSheen = 0.5 + 0.5 * sin(wp.x * 0.48 + wp.y * 0.85 + sin(wp.x * 0.19) * 1.8);
        float icePatch = smoothstep(0.42, 0.96, driftSheen) * 0.12;

        // 细密钻石霜尘微闪（随视线与微风轻缓明灭）
        vec2 cell = floor(wp * 4.2);
        vec2 f = fract(wp * 4.2) - 0.5;
        float rnd = hash21(cell);
        float tw = pow(0.5 + 0.5 * sin(uTime * (1.2 + rnd * 2.2) + rnd * 6.2831), 6.0);
        float dotGlint = smoothstep(0.24, 0.0, length(f)) * step(0.82, rnd) * tw * 0.42;

        float backFade = smoothstep(-14.5, -6.5, wp.y);
        float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float edgeZ = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float alpha = (icePatch + dotGlint) * uSparkle * backFade * edgeX * edgeZ;
        if (alpha < 0.004) discard;

        vec3 col = mix(uTint, uWarmTint, clamp(uSolarWarm * 0.65 + dotGlint * 0.35, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.34));
      }
    `,
  }));
  const glacialFrostSheen = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(62, 22, 1, 1)), frostSheenMat);
  glacialFrostSheen.rotation.x = -Math.PI * 0.5;
  glacialFrostSheen.position.set(0, 0.020, -4.2);
  glacialFrostSheen.renderOrder = -1;
  glacialFrostSheen.name = 'requiem_glacial_frost_sheen';
  glacialFrostSheen.userData.isWetGroundSheen = true;
  glacialFrostSheen.userData.isWetGroundSheenOverlay = true;
  glacialFrostSheen.userData.isWetGroundOverlay = true;
  glacialFrostSheen.userData.keepInFarLayer = true;
  group.add(glacialFrostSheen);

  // 自定义 GLSL 冰原地脉发光覆盖层（拔出圣剑后，千万赫兰人的心火温度顺地脉向圣剑奔涌！）
  const leyWebMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSwordPos: { value: new THREE.Vector2(4.8, -1.1) },
      uRiftPos: { value: new THREE.Vector2(-0.8, -1.8) },
      uWaveRadius: { value: 0 },
      uSwordActive: { value: 0 },
      uSealed: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uSwordPos;
      uniform vec2 uRiftPos;
      uniform float uWaveRadius;
      uniform float uSwordActive;
      uniform float uSealed;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 pos = vWorldPos.xz;
        float distSword = length(pos - uSwordPos);
        float distRift = length(pos - uRiftPos);

        // 放射状地脉裂纹网格
        float angleS = atan(pos.y - uSwordPos.y, pos.x - uSwordPos.x);
        float veins1 = abs(sin(angleS * 9.0 + noise(pos * 0.45) * 5.2));
        float veins2 = abs(sin(pos.x * 0.85 + pos.y * 0.65 + noise(pos * 0.7) * 4.5));
        float crack = smoothstep(0.11, 0.0, min(veins1, veins2));

        // 沿矿脉向圣剑奔涌的光流脉冲
        float flowIn = 0.5 + 0.5 * sin(distSword * 1.8 + uTime * 4.6);
        float waveMask = smoothstep(uWaveRadius + 2.5, uWaveRadius - 4.0, distSword) * uSwordActive;
        float waveFront = exp(-pow((distSword - uWaveRadius) * 0.55, 2.0)) * uSwordActive;

        vec3 dormantCol = vec3(0.08, 0.22, 0.45) * exp(-distRift * 0.24) * (0.35 + 0.25 * sin(uTime * 2.4));
        vec3 sealCol = vec3(0.45, 0.82, 1.0) * exp(-distRift * 0.28) * uSealed * 0.75;
        vec3 solarVeinCol = mix(vec3(0.32, 0.78, 1.0), vec3(1.0, 0.94, 0.72), flowIn * 0.65);

        vec3 col = dormantCol * crack + sealCol * crack;
        col += solarVeinCol * crack * waveMask * (0.75 + 0.45 * flowIn);
        col += vec3(1.0, 0.97, 0.86) * waveFront * (0.42 + crack * 0.95);

        // 边缘柔化防止硬边界
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
                       * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
        float alpha = clamp(length(col) * edgeFade * 0.88, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const leyWeb = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 24)), leyWebMat);
  leyWeb.rotation.x = -Math.PI * 0.5;
  leyWeb.position.set(0, 0.028, -3.6);
  group.add(leyWeb);

  // 共享岩石 / 冰岩 / 古典大理石 / 雪地 / 锻铁 PBR 材质库
  const basaltMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stonePbrMap,
    normalMap: stonePbrNorm,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: stonePbrRough,
    color: 0x334766,
    emissive: new THREE.Color(0x112442),
    emissiveIntensity: 0.32,
    roughness: 0.84,
    metalness: 0.12,
    flatShading: true,
  }));
  const iceCliffMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: iceCrystalRough,
    color: 0x567ba8,
    emissive: new THREE.Color(0x1b3c6c),
    emissiveIntensity: 0.42,
    roughness: 0.36,
    metalness: 0.14,
    clearcoat: 0.72,
    flatShading: true,
  }));
  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: snowGroundMap,
    normalMap: snowGroundNorm,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: snowGroundRough,
    color: 0xe6f3ff,
    emissive: new THREE.Color(0x243f66),
    emissiveIntensity: 0.28,
    roughness: 0.64,
    metalness: 0.06,
  }));
  const altarStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stonePbrMap,
    normalMap: stonePbrNorm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: stonePbrRough,
    color: 0xa3b7cf,
    emissive: new THREE.Color(0x182d4d),
    emissiveIntensity: 0.20,
    roughness: 0.74,
    metalness: 0.08,
  }));
  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: marblePbrMap,
    normalMap: marblePbrNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: marblePbrRough,
    color: 0xdbe9f8,
    emissive: new THREE.Color(0x1d3559),
    emissiveIntensity: 0.22,
    roughness: 0.48,
    metalness: 0.06,
  }));
  const reliefFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: reliefSteleTex.map,
    bumpMap: reliefSteleTex.bumpMap,
    bumpScale: 0.045,
    roughnessMap: marblePbrRough,
    color: 0xe8f2fc,
    emissive: new THREE.Color(0x1a3357),
    emissiveIntensity: 0.24,
    roughness: 0.54,
    metalness: 0.08,
  }));
  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: ironPbrNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: ironPbrRough,
    color: 0x263142,
    roughness: 0.38,
    metalness: 0.88,
  }));
  const warmBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: ironPbrNorm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0xd4a962,
    emissive: new THREE.Color(0x4a310e),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.88,
  }));

  // 极北盆地清澈月辉雪瓷边缘天光（与远景银蓝极光雪谷亮度无缝统一，拔剑后渐暖为晨曦金）
  const basinRimDirLight = new THREE.DirectionalLight(0xa4d4ff, 1.38);
  basinRimDirLight.position.set(-10, 18, -14);
  group.add(basinRimDirLight);
  const basinFillHemi = new THREE.HemisphereLight(0x88bef4, 0x35507a, 0.82);
  group.add(basinFillHemi);

  // =========================================================================
  // 盆地四周自然宏伟的起伏连绵雪山轮廓（彻底告别 6 边圆锥路障！）
  // 双层环盆地冰川雪岭山脉 + 中央 U 型山口敞开远谷极光与晨曦视野
  // =========================================================================
  const innerRidgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: mountainNorm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: mountainRough,
    emissive: new THREE.Color(0x162e52),
    emissiveIntensity: 0.30,
    roughness: 0.72,
    metalness: 0.08,
    flatShading: true,
  }));
  const outerRidgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: mountainNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    emissive: new THREE.Color(0x1c3a68),
    emissiveIntensity: 0.34,
    roughness: 0.76,
    metalness: 0.06,
    flatShading: true,
  }));

  // 内环连绵盆地雪岭（弧形环抱盆地北/东/西三面，两翼雄峰 14..18m，中央温柔下凹为冰川山口 4..5.2m）
  const innerAlpineRidge = new THREE.Mesh(
    createAlpineRidgeGeometry(THREE, tracker, {
      arcHalfAngle: 1.46,
      radiusX: 25.5,
      radiusZ: 12.2,
      centerZ: 0.5,
      baseThickness: 10.5,
      minHeight: 4.4,
      maxHeight: 17.6,
      centerPassDip: 0.68,
      seed: 317,
      uSegs: 88,
      vSegs: 12,
      isFar: false,
    }),
    innerRidgeMat
  );
  innerAlpineRidge.receiveShadow = true;
  group.add(innerAlpineRidge);

  // 外环高耸连绵极北雪山山脉（纵深第二重天际雪岭轮廓，烘托浩瀚极北苍穹，绝无圆锥！）
  const outerAlpineRidge = new THREE.Mesh(
    createAlpineRidgeGeometry(THREE, tracker, {
      arcHalfAngle: 1.38,
      radiusX: 33.5,
      radiusZ: 18.8,
      centerZ: -1.8,
      baseThickness: 13.5,
      minHeight: 7.5,
      maxHeight: 24.5,
      centerPassDip: 0.58,
      seed: 719,
      uSegs: 92,
      vSegs: 12,
      isFar: true,
    }),
    outerRidgeMat
  );
  group.add(outerAlpineRidge);

  // 盆地东西两侧近景层理冰岩翼壁（自然斜坡与折理山嘴收束画面两缘，严格 z <= -0.8 零挡镜）
  const wingCragSpecs = [
    [-22.8, -3.2, 3.6, 8.8, 3.2, 0.35, 11],
    [-21.2, -7.8, 4.4, 11.2, 3.8, -0.25, 12],
    [22.4, -2.6, 3.8, 9.4, 3.3, -0.32, 13],
    [21.4, -7.4, 4.5, 11.8, 3.9, 0.28, 14],
  ];
  const cragRockGeo = tracker.geo(new THREE.DodecahedronGeometry(1.0, 1));
  wingCragSpecs.forEach(([wx, wz, sx, sy, sz, ry, sd]) => {
    const cg = new THREE.Group();
    cg.position.set(wx, -0.4, wz);
    cg.rotation.y = ry;
    const baseRock = new THREE.Mesh(cragRockGeo, sd % 2 === 0 ? iceCliffMat : basaltMat);
    baseRock.scale.set(sx, sy * 0.55, sz);
    baseRock.position.y = sy * 0.44;
    baseRock.receiveShadow = true;
    const shoulder = new THREE.Mesh(cragRockGeo, basaltMat);
    shoulder.scale.set(sx * 0.72, sy * 0.36, sz * 0.78);
    shoulder.position.set(wx < 0 ? sx * 0.38 : -sx * 0.38, sy * 0.24, sz * 0.32);
    shoulder.rotation.set(0.18, sd, -0.22);
    const snowCrest = new THREE.Mesh(cragRockGeo, snowCapMat);
    snowCrest.scale.set(sx * 0.68, sy * 0.14, sz * 0.64);
    snowCrest.position.set(0, sy * 0.88, 0.15);
    cg.add(baseRock, shoulder, snowCrest);
    group.add(cg);
  });

  // 前景有机覆雪冰川岩簇（彻底淘汰六角蓝饼浮冰台！分布于画面左右边缘，中央视野 100% 通透）
  const fgIceRockMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: crystalCrackTex,
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: iceCrystalRough,
    color: 0xaad0f2,
    emissive: new THREE.Color(0x234572),
    emissiveIntensity: 0.30,
    roughness: 0.26,
    metalness: 0.10,
    clearcoat: 0.82,
  }));
  const fgSharpIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: iceCrystalRough,
    emissiveMap: iceCrystalEmis,
    color: 0xccecff,
    emissive: new THREE.Color(0x2864b8),
    emissiveIntensity: 0.30,
    roughness: 0.12,
    metalness: 0.10,
    ior: 1.31,
    transmission: isSoftware ? 0.0 : 0.30,
    thickness: 0.85,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));
  const fgSnowRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: stonePbrNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: snowGroundRough,
    emissive: new THREE.Color(0x243e66),
    emissiveIntensity: 0.26,
    roughness: 0.68,
    metalness: 0.05,
  }));

  // 有机覆雪冰川巨岩（严守左右前景框景带，中央 x ∈ [-5.8, +5.8] 全敞开！）
  const fgRockSpots = [
    [-18.8, 3.65, 1.48, 0.52, 0.96, 0.24, 101],
    [-12.8, 4.15, 1.24, 0.44, 0.84, -0.36, 202],
    [-6.65, 4.35, 1.12, 0.38, 0.78, 0.48, 303],
    [6.55,  4.38, 1.16, 0.40, 0.80, -0.32, 404],
    [12.85, 4.12, 1.32, 0.46, 0.88, 0.38, 505],
    [18.75, 3.58, 1.52, 0.54, 0.98, -0.26, 606],
  ];
  const fgCrystalMiniGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.12, 0.08, 0.28, 0.16);
  fgRockSpots.forEach(([x, z, sx, sy, sz, ry, sd], idx) => {
    const outcrop = new THREE.Group();
    outcrop.position.set(x, 0, z);
    outcrop.rotation.y = ry;
    outcrop.userData.keepInFarLayer = true;

    const mainBoulder = new THREE.Mesh(
      createOrganicSnowRockGeo(THREE, tracker, sx, sy, sz, sd),
      fgSnowRockMat
    );
    mainBoulder.position.y = 0.02;
    mainBoulder.receiveShadow = true;
    outcrop.add(mainBoulder);

    const sideBoulder = new THREE.Mesh(
      createOrganicSnowRockGeo(THREE, tracker, sx * 0.62, sy * 0.68, sz * 0.64, sd + 19),
      fgSnowRockMat
    );
    sideBoulder.position.set((idx % 2 === 0 ? -1 : 1) * sx * 0.58, 0.0, 0.18);
    sideBoulder.rotation.y = sd * 0.4;
    sideBoulder.receiveShadow = true;
    outcrop.add(sideBoulder);

    // 岩缝间自然探出 1-2 枚细小尖顶冰晶簇
    const sp = new THREE.Mesh(fgCrystalMiniGeo, fgSharpIceMat);
    sp.position.set((idx % 2 === 0 ? 1 : -1) * sx * 0.34, sy * 0.38, -0.10);
    sp.rotation.set(0.18, sd * 0.7, (idx % 2 === 0 ? -0.32 : 0.32));
    outcrop.add(sp);

    group.add(outcrop);
  });

  // =========================================================================
  // 盆地中央古堡安魂圣所建筑构件工厂：多阶倒角石坛、残缺凹槽古典断柱、浮雕石碑、锻铁风灯
  // =========================================================================
  const stormLanterns = [];
  const battlePennants = [];

  /** 构造真正倒角（Bevel）八角/多边石坛阶台 */
  function createBeveledPolygonSlabGeo(sides, radius, height, bevel = 0.055) {
    const sh = new THREE.Shape();
    const n = Math.max(4, sides);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.06, height - bevel * 2),
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
    }));
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, bevel, 0);
    g.computeVertexNormals();
    return g;
  }

  // 断柱专属顶点积雪大理石材质（断口斜劈面自然融雪，零悬浮圆柱盖）
  const flutedColumnMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: marblePbrMap,
    normalMap: marblePbrNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: marblePbrRough,
    color: 0xffffff,
    emissive: new THREE.Color(0x213a61),
    emissiveIntensity: 0.24,
    roughness: 0.48,
    metalness: 0.05,
  }));

  /** 构造残缺凹槽古典断柱（阿提卡柱基 + 16 凹槽自然斜劈断柱 + 顶点积雪 + 可选倾倒断鼓） */
  function buildBrokenFlutedColumn(parent, {
    x = 0,
    z = 0,
    radius = 0.34,
    height = 2.25,
    seed = 11,
    hasFallenDrum = false,
    drumDir = 1,
  } = {}) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);

    const plinth = new THREE.Mesh(
      createBeveledPolygonSlabGeo(4, radius * 1.62, 0.22, 0.035),
      altarStoneMat
    );
    plinth.receiveShadow = true;
    const baseProfile = [
      new THREE.Vector2(0.01, 0.20),
      new THREE.Vector2(radius * 1.26, 0.20),
      new THREE.Vector2(radius * 1.32, 0.27),
      new THREE.Vector2(radius * 1.18, 0.34),
      new THREE.Vector2(radius * 1.06, 0.40),
      new THREE.Vector2(radius * 1.16, 0.46),
      new THREE.Vector2(radius * 1.02, 0.52),
    ];
    const atticBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baseProfile, 18)), carvedMarbleMat);
    atticBase.receiveShadow = true;

    const shaftH = Math.max(0.65, height - 0.50);
    const shaft = new THREE.Mesh(
      createFlutedBrokenColumnGeo(THREE, tracker, radius, shaftH, seed),
      flutedColumnMat
    );
    shaft.position.y = 0.48;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    cg.add(plinth, atticBase, shaft);

    if (hasFallenDrum) {
      const drum = new THREE.Mesh(
        createFlutedBrokenColumnGeo(THREE, tracker, radius * 0.90, 0.92, seed + 29),
        flutedColumnMat
      );
      drum.position.set(drumDir * (radius * 2.15), radius * 0.58, 0.38);
      drum.rotation.set(Math.PI * 0.48, drumDir * 0.42, drumDir * 0.72);
      drum.castShadow = true;
      drum.receiveShadow = true;
      cg.add(drum);
    }

    parent.add(cg);
    return cg;
  }

  /** 构造哥特深浮雕纪念石碑（倒角台座 + 真正内凹哥特尖拱深框 + 立体太阳长枪浮雕 + 阳刻铭文） */
  function buildCarvedReliefStele(parent, { x = 0, z = 0, rotY = 0, scale = 1.0 } = {}) {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;
    sg.scale.setScalar(scale);

    // 两阶倒角碑座
    const baseLow = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.78, 0.22, 0.035), altarStoneMat);
    baseLow.scale.set(1.22, 1, 0.78);
    const baseMid = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.64, 0.20, 0.03), carvedMarbleMat);
    baseMid.scale.set(1.18, 1, 0.74);
    baseMid.position.y = 0.20;

    // 哥特尖顶实心背板（ExtrudeGeometry）
    const sh = new THREE.Shape();
    sh.moveTo(-0.54, 0);
    sh.lineTo(-0.54, 1.38);
    sh.quadraticCurveTo(-0.48, 1.90, 0, 2.18);
    sh.quadraticCurveTo(0.48, 1.90, 0.54, 1.38);
    sh.lineTo(0.54, 0);
    sh.closePath();
    const slabGeo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: 0.20,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.04,
      bevelThickness: 0.036,
    }));
    slabGeo.translate(0, 0.38, -0.14);
    slabGeo.computeVertexNormals();
    const slabMesh = new THREE.Mesh(slabGeo, carvedMarbleMat);
    slabMesh.castShadow = true;
    slabMesh.receiveShadow = true;

    // 前凸 3D 哥特尖拱石龛深框（真实镂空拱洞形成物理立体进深与阴影！）
    const frameShape = new THREE.Shape();
    frameShape.moveTo(-0.53, 0.06);
    frameShape.lineTo(-0.53, 1.38);
    frameShape.quadraticCurveTo(-0.46, 1.88, 0, 2.14);
    frameShape.quadraticCurveTo(0.46, 1.88, 0.53, 1.38);
    frameShape.lineTo(0.53, 0.06);
    frameShape.closePath();
    const archHole = new THREE.Path();
    archHole.moveTo(-0.37, 0.18);
    archHole.lineTo(-0.37, 1.32);
    archHole.quadraticCurveTo(-0.31, 1.72, 0, 1.92);
    archHole.quadraticCurveTo(0.31, 1.72, 0.37, 1.32);
    archHole.lineTo(0.37, 0.18);
    archHole.closePath();
    frameShape.holes.push(archHole);
    const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.085,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.022,
      bevelThickness: 0.022,
    }));
    frameGeo.translate(0, 0.38, 0.055);
    frameGeo.computeVertexNormals();
    const frameMesh = new THREE.Mesh(frameGeo, altarStoneMat);
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;

    // 内凹碑面深浮雕铭板（嵌入石龛内部）
    const reliefPlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.84, 1.56)), reliefFaceMat);
    reliefPlate.position.set(0, 1.24, 0.082);

    // 龛内立体 3D 石雕日轮长枪浮雕凸饰
    const bossRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.022, 8, 20)), carvedMarbleMat);
    bossRing.position.set(0, 1.66, 0.105);
    const bossLance = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.44, 0.032)), carvedMarbleMat);
    bossLance.position.set(0, 1.64, 0.108);
    const bossCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.032, 0.030)), carvedMarbleMat);
    bossCross.position.set(0, 1.66, 0.108);

    // 两侧微缩哥特壁柱与尖塔饰冠
    for (const sx of [-0.56, 0.56]) {
      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.072, 1.48, 10)), altarStoneMat);
      col.position.set(sx, 1.12, 0.09);
      const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.092, 0.28, 6)), carvedMarbleMat);
      cap.position.set(sx, 1.98, 0.09);
      sg.add(col, cap);
    }
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.10, 0)), warmBrassMat);
    finial.scale.set(0.75, 1.48, 0.75);
    finial.position.set(0, 2.66, 0);

    sg.add(baseLow, baseMid, slabMesh, frameMesh, reliefPlate, bossRing, bossLance, bossCross, finial);
    parent.add(sg);
    return sg;
  }

  /** 构造哥特锻铁风灯（八角石座 + 锻铁卷草弯臂 + 摇曳六面铁笼风灯 + 暖金冰辉玻璃，零额外 PointLight） */
  function buildWroughtIronStormLantern(parent, { x = 0, z = 0, height = 2.65, rotY = 0, warm = true } = {}) {
    const lg = new THREE.Group();
    lg.position.set(x, 0, z);
    lg.rotation.y = rotY;

    // 倒角石铁基墩 + 八棱锻铁立柱
    const plinth = new THREE.Mesh(createBeveledPolygonSlabGeo(8, 0.28, 0.26, 0.03), altarStoneMat);
    const ironFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.19, 0.36, 8)), forgedIronMat);
    ironFoot.position.y = 0.42;
    const poleH = Math.max(1.4, height - 0.55);
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.068, poleH, 8)), forgedIronMat);
    pole.position.y = 0.55 + poleH * 0.5;
    pole.castShadow = true;

    const midCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.022, 6, 12)), warmBrassMat);
    midCollar.rotation.x = Math.PI * 0.5;
    midCollar.position.y = 0.55 + poleH * 0.62;

    // 锻铁鹅颈卷草挑臂（TubeGeometry 精准弯钩）
    const topY = 0.55 + poleH;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, topY - 0.32, 0),
      new THREE.Vector3(0.06, topY + 0.14, 0),
      new THREE.Vector3(0.32, topY + 0.28, 0),
      new THREE.Vector3(0.56, topY + 0.12, 0),
      new THREE.Vector3(0.58, topY - 0.04, 0),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.026, 6, false)), forgedIronMat);
    const scrollBrace = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.018, 6, 14, Math.PI * 1.35)), forgedIronMat);
    scrollBrace.position.set(0.18, topY - 0.04, 0);
    scrollBrace.rotation.z = 0.45;
    const postFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.24, 4)), warmBrassMat);
    postFinial.position.set(0, topY + 0.14, 0);

    // 悬吊摇曳的六棱哥特锻铁笼式风灯本体
    const cagePivot = new THREE.Group();
    cagePivot.position.set(0.58, topY - 0.04, 0);
    const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6)), forgedIronMat);
    chain.position.y = -0.11;
    const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.22, 6)), forgedIronMat);
    hood.position.y = -0.28;
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: warm ? 0xfff5d6 : 0xdbf4ff,
      emissive: new THREE.Color(warm ? 0xffa93a : 0x60a5fa),
      emissiveIntensity: 2.2,
      roughness: 0.16,
      metalness: 0.05,
    }));
    const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.11, 0.34, 6)), glassMat);
    glass.position.y = -0.52;
    const bottomCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.16, 6)), forgedIronMat);
    bottomCap.rotation.x = Math.PI;
    bottomCap.position.y = -0.76;
    const barGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 4));
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(barGeo, forgedIronMat);
      bar.position.set(Math.cos(a) * 0.155, -0.52, Math.sin(a) * 0.155);
      cagePivot.add(bar);
    }
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || texLib?.softGlowDisc || null,
      color: warm ? 0xffbe5c : 0x7dd3fc,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.52;
    halo.scale.set(1.75, 1.75, 1);

    cagePivot.add(chain, hood, glass, bottomCap, halo);
    lg.add(plinth, ironFoot, pole, midCollar, armMesh, scrollBrace, postFinial, cagePivot);
    parent.add(lg);
    stormLanterns.push({ pivot: cagePivot, glassMat, haloMat, phase: stormLanterns.length * 1.57, warm });
    return lg;
  }

  // =========================================================================
  // 中央安魂纪念石环（6 根残缺凹槽古典断柱 + 3 座深雕石碑 + 3 盏疏朗哥特风灯）
  // 彻底清理希尔维亚 (-4.0, 1.05) 至诺曼底军枪 (-0.8, -1.8) 与圣剑 (4.8, -1.1) 的开阔英雄视觉走廊！
  // =========================================================================
  const memorialRingGroup = new THREE.Group();
  group.add(memorialRingGroup);

  const brokenColSpecs = [
    { x: -4.45, z: -3.75, radius: 0.34, height: 2.55, seed: 11, hasFallenDrum: true, drumDir: -1 },
    { x: -2.45, z: -4.15, radius: 0.36, height: 2.25, seed: 23, hasFallenDrum: false, drumDir: 1 },
    { x: -0.45, z: -4.35, radius: 0.34, height: 1.52, seed: 37, hasFallenDrum: false, drumDir: 1 },
    { x: 1.65, z: -4.18, radius: 0.36, height: 2.15, seed: 49, hasFallenDrum: true, drumDir: 1 },
    { x: 3.45, z: -3.85, radius: 0.34, height: 2.38, seed: 61, hasFallenDrum: false, drumDir: 1 },
    { x: 6.75, z: -3.55, radius: 0.35, height: 2.48, seed: 73, hasFallenDrum: true, drumDir: 1 },
  ];
  brokenColSpecs.forEach((spec) => buildBrokenFlutedColumn(memorialRingGroup, spec));

  // 3 座哥特深浮雕安魂石碑（沿后弧优雅排布，零遮挡中央视觉通道）
  const reliefSteleSpecs = [
    { x: -3.25, z: -3.55, rotY: 0.32, scale: 0.92 },
    { x: 2.45, z: -3.58, rotY: -0.28, scale: 0.90 },
    { x: 6.95, z: -2.95, rotY: -0.36, scale: 0.88 },
  ];
  reliefSteleSpecs.forEach((sp) => buildCarvedReliefStele(memorialRingGroup, sp));

  // 3 盏疏朗欧式哥特圣所锻铁风灯（距希尔维亚 > 5.2m，绝不与风神星仪、军枪或圣剑重叠！）
  const stormLanternSpecs = [
    { x: -8.45, z: -1.65, height: 2.65, rotY: 0.62, warm: true },
    { x: 2.35, z: -3.15, height: 2.72, rotY: -2.45, warm: true },
    { x: 7.95, z: -1.78, height: 2.68, rotY: -2.35, warm: true },
  ];
  stormLanternSpecs.forEach((sp) => buildWroughtIronStormLantern(memorialRingGroup, sp));

  // =========================================================================
  // 阶段 1 & 3 · 34 组天然尖顶多面魔晶矿脉（所有晶柱皆含六面锐尖晶冠；低位晶簇稳嵌雪岩底座；
  // 依赖远山崖壁的高位晶簇标 isCliffDependent，当 far.js 隐藏山墙时同步隐藏零悬浮！）
  // =========================================================================
  const crystalMainSpireGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.38, 0.25, 1.82, 0.88);
  const crystalSideSpireGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.28, 0.18, 1.25, 0.68);
  const crystalBaseRockGeo = createOrganicSnowRockGeo(THREE, tracker, 1.12, 0.52, 0.95, 77);

  const cliffCrystalNodes = [];
  const crystalPositions = [
    // 后方中景崖壁（依托 innerAlpineRidge，far.js 启用全景时自动可逆隐藏）
    [-19.5, 2.4, -7.2, 1.25, 0.35],
    [-17.2, 5.2, -9.0, 1.15, -0.2],
    [-14.6, 2.0, -9.2, 1.35, 0.25],
    [-12.2, 6.2, -10.5, 1.2, -0.35],
    [-10.4, 2.8, -10.2, 1.1, 0.18],
    [-8.2, 5.6, -11.4, 1.3, -0.25],
    [-5.6, 2.6, -11.2, 1.25, 0.32],
    [-3.4, 6.8, -12.0, 1.4, -0.18],
    [-1.2, 3.0, -11.8, 1.35, 0.22],
    [1.4, 6.4, -12.2, 1.45, -0.3],
    [3.8, 2.8, -11.6, 1.5, 0.16],
    [5.8, 7.2, -12.0, 1.4, -0.22],
    [7.8, 3.4, -11.2, 1.3, 0.28],
    [10.8, 6.6, -11.5, 1.45, -0.25],
    [13.4, 3.2, -10.4, 1.35, 0.35],
    [15.8, 6.0, -9.8, 1.25, -0.18],
    [18.4, 2.6, -8.2, 1.4, 0.22],
    [20.2, 5.5, -7.2, 1.3, -0.32],
    // 贴地稳嵌实心覆雪岩座的 10 组真实低位魔晶矿簇（y = 0 接地零悬浮，全设真实尖晶顶）
    [-19.6, 0.0, -3.6, 1.05, 0.32],
    [-16.4, 0.0, -5.8, 0.96, 0.24],
    [-12.4, 0.0, -7.6, 1.02, -0.22],
    [-8.6,  0.0, -8.8, 1.04, 0.20],
    [-4.8,  0.0, -9.8, 0.94, -0.18],
    [4.2,   0.0, -9.6, 0.98, 0.22],
    [8.2,   0.0, -8.8, 1.06, -0.24],
    [12.8,  0.0, -7.2, 1.05, 0.24],
    [16.8,  0.0, -5.2, 1.15, -0.28],
    [19.8,  0.0, -3.4, 1.12, -0.34],
    // 高崖远景巨型矿晶带（依托 outerAlpineRidge，far.js 启用全景时自动可逆隐藏）
    [-15.5, 7.0, -14.2, 1.75, 0.2],
    [-9.0, 7.8, -15.5, 1.85, -0.22],
    [-2.0, 8.3, -16.0, 1.9, 0.15],
    [5.2, 8.5, -16.2, 1.95, -0.18],
    [12.4, 7.6, -15.2, 1.8, 0.25],
    [18.8, 6.8, -13.6, 1.7, -0.28],
  ];

  crystalPositions.forEach(([x, y, z, sc, tilt], idx) => {
    const cg = new THREE.Group();
    const isCliffDependent = y > 0.5;
    cg.userData.isCliffCrystal = true;
    cg.userData.isCliffDependent = isCliffDependent;

    const isVioletVein = idx % 3 === 1;
    const baseDormantEmissive = (isVioletVein ? deadVioletEmissiveCol : deadEmissiveCol).clone();
    const mat = tracker.mat(new THREE.MeshPhysicalMaterial({
      map: crystalCrackTex,
      normalMap: iceCrystalNorm,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: iceCrystalRough,
      color: deadCrystalCol.clone(),
      emissive: baseDormantEmissive,
      emissiveIntensity: 0.46,
      roughness: 0.20,
      metalness: 0.18,
      clearcoat: 0.92,
      flatShading: true,
    }));

    // 贴地晶簇必须稳嵌于真实覆雪岩座之上（杜绝平底孤桩或悬空！）
    if (!isCliffDependent) {
      const rockBed = new THREE.Mesh(crystalBaseRockGeo, fgSnowRockMat);
      rockBed.scale.set(sc * 1.05, sc * 0.85, sc * 0.95);
      rockBed.position.set(0, 0.02, 0);
      rockBed.rotation.y = idx * 0.95;
      rockBed.receiveShadow = true;
      cg.add(rockBed);
    }

    const baseLift = isCliffDependent ? 0 : 0.18 * sc;
    const mainShard = new THREE.Mesh(crystalMainSpireGeo, mat);
    mainShard.position.y = baseLift;
    mainShard.scale.setScalar(sc);
    mainShard.rotation.set(0.06, idx * 0.7, tilt);
    cg.add(mainShard);

    const sideA = new THREE.Mesh(crystalSideSpireGeo, mat);
    sideA.position.set(0.34 * sc, baseLift + 0.04, 0.18 * sc);
    sideA.rotation.set(0.22, 0.5, tilt - 0.36);
    sideA.scale.setScalar(sc * 0.76);
    cg.add(sideA);

    const sideB = new THREE.Mesh(crystalSideSpireGeo, mat);
    sideB.position.set(-0.32 * sc, baseLift + 0.02, -0.14 * sc);
    sideB.rotation.set(-0.18, -0.4, tilt + 0.40);
    sideB.scale.setScalar(sc * 0.64);
    cg.add(sideB);

    cg.position.set(x, y, z);
    group.add(cg);

    const distFromSword = Math.hypot(x - 4.8, y - 1.5, z - (-1.1));
    cliffCrystalNodes.push({
      group: cg,
      mat,
      baseEmissive: baseDormantEmissive.clone(),
      distFromSword,
      phase: idx * 0.47,
      lit: 0,
    });
  });

  // 崖壁冷蓝盆地基础天光 + 矿脉重燃时照亮全场的极光补光灯（保持待机不死黑）
  const auroraFillLight = new THREE.PointLight(0x52a8f5, 2.2, 54, 1.25);
  auroraFillLight.position.set(0, 11.5, -5.5);
  group.add(auroraFillLight);

  // =========================================================================
  // 阶段 3 · 自定义 GLSL 天穹：压迫发黑风暴厚云（拔剑可劈开白金破晓云裂！）+ 极光垂幕
  // =========================================================================
  const stormCloudMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSplit: { value: 0 },
      uLightning: { value: 0 },
      uNightFactor: { value: 1 },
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
      uniform float uSplit;
      uniform float uLightning;
      uniform float uNightFactor;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.04 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float n1 = fbm(vec2(uv.x * 5.2 + uTime * 0.035, uv.y * 3.1 - uTime * 0.02));
        float n2 = fbm(vec2(uv.x * 10.0 - uTime * 0.05, uv.y * 6.0 + n1 * 1.4));
        float cloud = smoothstep(0.22, 0.85, n1 * 0.65 + n2 * 0.45);

        // 圣剑破暗时在 x ≈ 0.557（精确对齐圣剑 x=4.8）硬生生劈开一道贯穿云幕的炽白天光裂缝
        float seamX = 0.557 + (n1 - 0.5) * 0.042;
        float distSeam = abs(uv.x - seamX);
        float riftWidth = uSplit * 0.145;
        float riftClear = smoothstep(riftWidth * 0.25, riftWidth + 0.055, distSeam);
        float riftRim = exp(-pow((distSeam - riftWidth * 0.62) * 14.0, 2.0)) * uSplit;
        float coreSky = exp(-distSeam * distSeam * 110.0) * uSplit;

        vec3 darkCloud = mix(vec3(0.07, 0.10, 0.18), vec3(0.03, 0.04, 0.09), uNightFactor);
        vec3 rimCloud = vec3(0.18, 0.25, 0.38);
        vec3 col = mix(darkCloud, rimCloud, n2 * 0.65);

        // 闪电照亮云层
        col += vec3(0.45, 0.62, 0.92) * uLightning * (0.4 + n2 * 0.8);
        // 太阳白金裂云边缘灼光
        col += vec3(1.0, 0.95, 0.78) * riftRim * 1.65;
        col += vec3(1.0, 0.99, 0.94) * coreSky * 1.9;

        float edgeFade = smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.82, uv.y)
                       * smoothstep(0.0, 0.12, uv.x) * smoothstep(1.0, 0.88, uv.x);
        float alpha = clamp(cloud * edgeFade * (0.86 * riftClear + riftRim * 0.65 + coreSky * 0.55), 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const stormCloudMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(84, 13, 1, 1)), stormCloudMat);
  stormCloudMesh.position.set(0, 9.6, -17.5);
  stormCloudMesh.rotation.x = 0.22;
  group.add(stormCloudMesh);

  // 圣剑破暗后在冰崖上空升起的幽蓝金白极光幕帘
  const auroraMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.04 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(uv.x * 9.0) * 1.8;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float wave = sin(vUv.x * 16.0 + uTime * 0.8) * 0.5 + 0.5;
        float ribbon = sin(vUv.x * 34.0 - uTime * 1.35 + sin(vUv.y * 5.0)) * 0.5 + 0.5;
        float curtain = pow(ribbon, 1.8) * (0.45 + 0.55 * wave);
        float vMask = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        float hMask = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        vec3 col = mix(vec3(0.15, 0.68, 1.0), vec3(0.68, 0.92, 1.0), vUv.y);
        col = mix(col, vec3(1.0, 0.96, 0.82), smoothstep(0.42, 0.62, vUv.x) * (1.0 - vUv.y) * 0.55);
        float alpha = curtain * vMask * hMask * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const auroraCurtain = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(64, 11, 42, 6)), auroraMat);
  auroraCurtain.position.set(0, 8.6, -21.5);
  group.add(auroraCurtain);

  // =========================================================================
  // 核心地标 1 · 盆地中央地脉裂口 + 诺曼底钉入冻土的军枪与冻硬深蓝战旗 (x: -0.8, z: -1.8)
  // =========================================================================
  const riftGroup = new THREE.Group();
  riftGroup.position.set(-0.8, 0, -1.8);
  group.add(riftGroup);

  // 锯齿崩裂地脉裂口自定义 GLSL Shader（暗蓝抽离涡旋 ↔ 银蓝星霜封印）
  const leyRiftMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSealed: { value: 0 },
      uTremor: { value: 0 },
      uSolar: { value: 0 },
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
      uniform float uSealed;
      uniform float uTremor;
      uniform float uSolar;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        // 锯齿撕裂形状
        float jag = sin(p.x * 11.0) * 0.08 + cos(p.x * 23.0) * 0.04;
        float fissure = abs(p.y - jag) * 2.1 + abs(p.x) * 0.58;
        float coreMask = 1.0 - smoothstep(0.28, 0.62, fissure);
        float rimGlow = exp(-pow((fissure - 0.44) * 5.8, 2.0));

        float drainPulse = 0.5 + 0.5 * sin(length(p) * 14.0 + uTime * (4.5 - uSealed * 2.6));
        vec3 abyssCol = vec3(0.02, 0.06, 0.14);
        vec3 drainCol = vec3(0.14, 0.42, 0.85) * (0.55 + drainPulse * 0.5 + uTremor * 1.2);
        vec3 sealCol = vec3(0.55, 0.88, 1.0) * (0.85 + 0.25 * sin(uTime * 3.0));
        vec3 solarCol = vec3(1.0, 0.94, 0.72) * uSolar * 0.8;

        vec3 glowCol = mix(drainCol, sealCol, uSealed) + solarCol;
        vec3 col = mix(abyssCol, glowCol, rimGlow * 0.95 + (1.0 - coreMask) * 0.35);
        col += glowCol * coreMask * (0.28 + uSealed * 0.45 + uTremor * 0.55);

        float outerFade = 1.0 - smoothstep(0.62, 1.0, length(p * vec2(0.85, 1.15)));
        float alpha = clamp((coreMask * 0.95 + rimGlow * 0.85) * outerFade, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const riftPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.8, 2.8)), leyRiftMat);
  riftPlane.rotation.x = -Math.PI * 0.5;
  riftPlane.position.y = 0.04;
  riftGroup.add(riftPlane);

  // 盆地中央地脉裂口外围：马蹄形多阶倒角安魂石坛缘石（北/东/西三面环抱，前缘敞开零阻行走且避开水镜池）
  const riftCurbArcSegs = 9;
  for (let i = 0; i < riftCurbArcSegs; i++) {
    const t = i / (riftCurbArcSegs - 1);
    const a = Math.PI * 0.96 + t * Math.PI * 1.08; // 环绕裂口西-北-东半环
    const rLow = 2.68;
    const rHigh = 2.28;
    const curbLow = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.52, 0.16, 0.028), altarStoneMat);
    curbLow.scale.set(1.22, 1, 0.66);
    curbLow.position.set(Math.cos(a) * rLow * 1.12, 0.0, Math.sin(a) * rLow * 0.72);
    curbLow.rotation.y = -a + Math.PI * 0.5;
    curbLow.receiveShadow = true;
    riftGroup.add(curbLow);

    if (i % 2 === 0 || (i > 1 && i < riftCurbArcSegs - 2)) {
      const curbTop = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.42, 0.14, 0.025), carvedMarbleMat);
      curbTop.scale.set(1.14, 1, 0.58);
      curbTop.position.set(Math.cos(a) * rHigh * 1.10, 0.14, Math.sin(a) * rHigh * 0.68);
      curbTop.rotation.y = -a + Math.PI * 0.5 + (i === 4 ? 0.08 : 0);
      curbTop.receiveShadow = true;
      riftGroup.add(curbTop);
    }
  }

  // 裂口周围崩裂翘起的冻土冰岩块与倒角断裂祭坛残石
  const riftRocks = [
    [-2.1, 0.16, 0.45, 0.72, 0.28, 0.45, 0.2],
    [-1.2, 0.22, -0.58, 0.85, 0.34, 0.52, -0.3],
    [0.9, 0.18, -0.62, 0.78, 0.30, 0.48, 0.35],
    [2.0, 0.15, 0.38, 0.68, 0.26, 0.44, -0.22],
    [0.2, 0.12, 0.68, 0.56, 0.20, 0.36, 0.15],
  ];
  riftRocks.forEach(([x, y, z, sx, sy, sz, rz]) => {
    const rk = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(1, 0)), basaltMat);
    rk.position.set(x, y, z);
    rk.scale.set(sx, sy, sz);
    rk.rotation.set(0.2, x, rz);
    riftGroup.add(rk);
  });

  // 裂口旁致敬老将诺曼底的层叠垂坠冻霜披风与可辨面甲骑士盔（彻底告别灰土豆与半圆球）
  const normandyCloakMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0xffffff,
    emissive: new THREE.Color(0x16294a),
    emissiveIntensity: 0.24,
    roughness: 0.78,
    metalness: 0.08,
  }));
  const iceShellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd0ecff,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.42,
  }));
  const memorialMound = new THREE.Group();
  memorialMound.position.set(-1.35, 0, -0.35);

  // 1) 多重垂坠褶皱冻霜披风主体 + 肩部暗金军徽披风扣
  const cloakMesh = new THREE.Mesh(createDrapedCloakGeo(THREE, tracker), normandyCloakMat);
  cloakMesh.position.set(0.06, 0.01, -0.02);
  cloakMesh.rotation.y = 0.28;
  cloakMesh.castShadow = true;
  cloakMesh.receiveShadow = true;

  const cloakClasp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.068, 0.024, 12)), warmBrassMat);
  cloakClasp.position.set(-0.22, 0.34, -0.14);
  cloakClasp.rotation.set(0.32, 0.18, -0.25);

  // 2) 紧贴迎风披风褶皱的薄层透冰霜壳（绝不堆成土豆块）
  const rimeVeil = new THREE.Mesh(createDrapedCloakGeo(THREE, tracker), iceShellMat);
  rimeVeil.position.set(0.10, 0.035, -0.04);
  rimeVeil.scale.set(0.76, 0.92, 0.72);
  rimeVeil.rotation.y = 0.28;

  // 3) 精雕可辨面甲骑士头盔（穹顶钢盔 + 脊冠 + 尖喙铰接面甲与深邃眼缝 + 护颈铁领）
  const helmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b8ea8,
    emissive: new THREE.Color(0x1a2f4f),
    emissiveIntensity: 0.20,
    normalMap: ironPbrNorm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: ironPbrRough,
    roughness: 0.36,
    metalness: 0.84,
  }));
  const visorSlitMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x050a14 }));
  const normandyHelm = new THREE.Group();
  normandyHelm.position.set(-0.46, 0.20, 0.20);
  normandyHelm.rotation.set(0.14, 0.62, 0.36);

  // 盔顶主壳（车床旋削萨莱特/闭盔轮廓）
  const helmProfile = [
    new THREE.Vector2(0.002, 0.24),
    new THREE.Vector2(0.11, 0.22),
    new THREE.Vector2(0.185, 0.14),
    new THREE.Vector2(0.205, 0.03),
    new THREE.Vector2(0.195, -0.07),
    new THREE.Vector2(0.225, -0.14),
  ];
  const helmSkull = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(helmProfile, 18)), helmMat);
  helmSkull.castShadow = true;

  // 头盔中线锻钢脊冠（Comb）
  const combShape = new THREE.Shape();
  combShape.moveTo(-0.18, 0.02);
  combShape.quadraticCurveTo(0, 0.30, 0.18, 0.04);
  combShape.quadraticCurveTo(0, 0.22, -0.18, 0.02);
  const helmComb = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(combShape, { depth: 0.024, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 })),
    helmMat
  );
  helmComb.rotation.y = Math.PI * 0.5;
  helmComb.position.set(-0.012, 0.0, 0);

  // 尖喙前凸护面甲（Beaked Visor）+ 清晰黑暗眼缝（Ocularium）+ 眉箍黄铜饰带
  const visorGeo = tracker.geo(new THREE.ConeGeometry(0.17, 0.24, 6));
  visorGeo.rotateX(Math.PI * 0.5);
  const helmVisor = new THREE.Mesh(visorGeo, helmMat);
  helmVisor.scale.set(0.95, 0.68, 1.0);
  helmVisor.position.set(0, 0.015, 0.14);

  const eyeSlit = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.024, 0.08)), visorSlitMat);
  eyeSlit.position.set(0, 0.055, 0.175);

  const browBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.198, 0.011, 6, 20)), warmBrassMat);
  browBand.rotation.x = Math.PI * 0.5;
  browBand.position.y = 0.075;

  const gorgetRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.014, 6, 20)), warmBrassMat);
  gorgetRim.rotation.x = Math.PI * 0.5;
  gorgetRim.position.y = -0.135;

  normandyHelm.add(helmSkull, helmComb, helmVisor, eyeSlit, browBand, gorgetRim);
  memorialMound.add(cloakMesh, cloakClasp, rimeVeil, normandyHelm);
  riftGroup.add(memorialMound);

  // 诺曼底钉入裂口核心的重铁军枪 + 冻成硬铁片状的深蓝燕尾战旗
  const spearPivot = new THREE.Group();
  spearPivot.position.set(0.15, 0.0, 0.0);
  spearPivot.rotation.set(0.08, 0.12, -0.18);
  riftGroup.add(spearPivot);

  const darkIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.85,
  }));
  const spearBladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.18,
    roughness: 0.24,
    metalness: 0.92,
  }));

  const spearShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, 4.95, 10)), forgedIronMat);
  spearShaft.position.y = 2.15;
  spearShaft.castShadow = true;
  spearPivot.add(spearShaft);

  // 钉入冻土的枪尖、精雕锻铁箍环、横桁旗杆挂臂与枪尾八面棱锤
  const spearTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.13, 0.85, 4)), spearBladeMat);
  spearTip.rotation.x = Math.PI;
  spearTip.position.y = 0.05;
  spearPivot.add(spearTip);

  [1.2, 2.7, 4.25].forEach((ry) => {
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.025, 8, 16)), spearBladeMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = ry;
    spearPivot.add(collar);
  });
  // 军旗横桁与吊环（精雕细化旗杆结构）
  const bannerCrossArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 1.56, 8)), forgedIronMat);
  bannerCrossArm.rotation.z = Math.PI * 0.5;
  bannerCrossArm.position.set(0.76, 4.40, 0.02);
  const crossArmTip = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), warmBrassMat);
  crossArmTip.position.set(1.56, 4.40, 0.02);
  for (let r = 0; r < 4; r++) {
    const hangRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.012, 6, 12)), warmBrassMat);
    hangRing.position.set(0.22 + r * 0.36, 4.38, 0.02);
    spearPivot.add(hangRing);
  }
  const spearFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.15, 0)), spearBladeMat);
  spearFinial.scale.set(0.85, 1.55, 0.85);
  spearFinial.position.y = 4.72;
  spearPivot.add(bannerCrossArm, crossArmTip, spearFinial);

  // 冻成坚硬褶皱织布的深蓝燕尾战旗（真实燕尾镂空底摆 + 立体硬折，随震动高频冷颤）
  const bannerGeo = tracker.geo(new THREE.PlaneGeometry(1.48, 2.68, 12, 16));
  const bPos = bannerGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    const uNorm = (bx + 0.74) / 1.48;
    const vNorm = (1.34 - by) / 2.68; // 0 top .. 1 bottom
    const fold = (Math.sin(uNorm * Math.PI * 3.0) * 0.13 + Math.cos(by * 2.4) * 0.06) * (0.25 + 0.75 * vNorm);
    const windBillow = vNorm * vNorm * 0.24 + uNorm * 0.14;
    bPos.setZ(i, fold + windBillow);
  }
  bannerGeo.computeVertexNormals();
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bannerTex,
    alphaTest: 0.35,
    roughness: 0.56,
    metalness: 0.18,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(0x102952),
    emissiveIntensity: 0.26,
  }));
  const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
  bannerMesh.position.set(0.76, 3.06, 0.02);
  bannerMesh.rotation.y = -0.22;
  bannerMesh.castShadow = true;
  spearPivot.add(bannerMesh);

  // 加固封印后浮现的霜晶护纹符环 + 封印光柱 + 多层扩散星霜冲击波
  const sealRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sealRingInner = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.82, 1.05, 32)), sealRingMat);
  sealRingInner.rotation.x = -Math.PI * 0.5;
  sealRingInner.position.set(0.15, 0.08, 0);
  const sealRingOuter = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.55, 1.72, 32)), sealRingMat);
  sealRingOuter.rotation.x = -Math.PI * 0.5;
  sealRingOuter.position.set(0.15, 0.09, 0);
  riftGroup.add(sealRingInner, sealRingOuter);

  const sealPillar = H.createVolumetricShaft(tracker, {
    topR: 0.35,
    botR: 1.05,
    height: 9.5,
    color: 0x60a5fa,
    opacity: 0.0,
  });
  sealPillar.mesh.position.set(0.15, 4.75, 0);
  riftGroup.add(sealPillar.mesh);

  // 3 层星霜扩散冲击波环（加固军枪瞬间从裂口向外横扫）
  const frostShockwaves = [];
  for (let i = 0; i < 3; i++) {
    const swMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: i === 0 ? 0xe0f2fe : 0x60a5fa,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const swMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.6, 0.92, 36)), swMat);
    swMesh.rotation.x = -Math.PI * 0.5;
    swMesh.position.set(0.15, 0.1 + i * 0.03, 0);
    riftGroup.add(swMesh);
    frostShockwaves.push({ mesh: swMesh, mat: swMat, delay: i * 0.14 });
  }

  // 加固封印后环绕军枪与深蓝战旗慢旋的 6 枚星霜守护冰棱
  const sealRuneGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const sealRuneMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sealRunes = [];
  for (let i = 0; i < 6; i++) {
    const rn = new THREE.Mesh(sealRuneGeo, sealRuneMat);
    rn.scale.set(0.75, 1.9, 0.75);
    riftGroup.add(rn);
    sealRunes.push({ mesh: rn, angle: (i / 6) * Math.PI * 2, yOff: 1.2 + (i % 3) * 0.65 });
  }

  const riftLight = new THREE.PointLight(0x3b82f6, 1.4, 12, 1.6);
  riftLight.position.set(0.15, 1.2, 0.4);
  riftGroup.add(riftLight);

  // =========================================================================
  // 核心地标 2 · 传世圣剑「索尔希里奥多」（Sol-Heliodor）与雪堆神圣灵魂焦点 (x: 4.8, z: -1.1)
  // =========================================================================
  const swordShrineGroup = new THREE.Group();
  swordShrineGroup.position.set(4.8, 0, -1.1);
  group.add(swordShrineGroup);

  // 自然风蚀雕塑雪丘祭台 + 半埋古代圆弧石环 + 六面尖顶冰晶簇（彻底告别八角蛋糕与歪圆锥！）
  const pureSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: snowGroundMap,
    normalMap: snowGroundNorm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: snowGroundRough,
    color: 0xffffff,
    emissive: new THREE.Color(0x28456e),
    emissiveIntensity: 0.28,
    roughness: 0.56,
    metalness: 0.05,
  }));
  // 半埋雪中的古老风化环形石坛边沿（单阶低矮圆弧，自然露出雪坡边缘）
  const buriedRing = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(1.42, 1.56, 0.22, 24)),
    altarStoneMat
  );
  buriedRing.position.set(0, 0.09, 0);
  buriedRing.receiveShadow = true;
  const daisGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.43, 0.018, 8, 32)), warmBrassMat);
  daisGoldTrim.rotation.x = Math.PI * 0.5;
  daisGoldTrim.position.y = 0.19;

  // 有机流畅的风雕雪堆主丘与二级雪丘（平滑顶点着色雪瓷高光）
  const snowDriftMain = new THREE.Mesh(
    createSculptedSnowdriftDaisGeo(THREE, tracker, 1.52, 1.36, 0.78, 42),
    pureSnowMat
  );
  snowDriftMain.position.set(0.02, 0.0, -0.02);
  snowDriftMain.receiveShadow = true;
  const snowDriftShoulder = new THREE.Mesh(
    createSculptedSnowdriftDaisGeo(THREE, tracker, 1.05, 0.92, 0.46, 89),
    pureSnowMat
  );
  snowDriftShoulder.position.set(-0.52, 0.0, 0.24);
  snowDriftShoulder.receiveShadow = true;
  swordShrineGroup.add(buriedRing, daisGoldTrim, snowDriftMain, snowDriftShoulder);

  // 7 枚天然六面锐尖透明冰晶簇环绕雪丘斜立（真尖晶冠，告别歪 5 边圆锥）
  const shrineCrystalGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.14, 0.095, 0.48, 0.30);
  const shrineCrystalSpecs = [
    [-0.92, 0.18, -0.42, 1.05, -0.22, 0.4, 0.36],
    [-0.58, 0.30, -0.78, 0.88, -0.35, 1.1, 0.22],
    [0.86,  0.22, -0.52, 1.12, -0.28, -0.6, -0.38],
    [0.98,  0.16, 0.32,  0.86, 0.22,  0.8, -0.44],
    [-0.84, 0.18, 0.46,  0.80, 0.26, -1.2, 0.42],
    [0.34,  0.42, -0.68, 0.72, -0.32, 0.2, -0.18],
    [-0.28, 0.44, 0.62,  0.66, 0.30,  2.1, 0.16],
  ];
  shrineCrystalSpecs.forEach(([cx, cy, cz, sc, rx, ry, rz]) => {
    const cr = new THREE.Mesh(shrineCrystalGeo, fgSharpIceMat);
    cr.position.set(cx, cy, cz);
    cr.scale.setScalar(sc);
    cr.rotation.set(rx, ry, rz);
    swordShrineGroup.add(cr);
  });

  // 圣剑「索尔希里奥多」精雕本体（真正菱形剖面大剑 + 弯曲哥特圣翼护手 + 宝石戒托 + 螺旋缠柄！）
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, 0.72, 0);
  swordPivot.rotation.set(0.08, -0.18, 0.24);
  swordShrineGroup.add(swordPivot);

  const bladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf6fbff,
    emissive: new THREE.Color(0xdde9f8),
    emissiveIntensity: 0.75,
    roughness: 0.14,
    metalness: 0.68,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));
  const bladeCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfffdf2,
    transparent: true,
    opacity: 0.88,
  }));
  const sunGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf5d98a,
    emissive: new THREE.Color(0xd99b26),
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.90,
  }));
  const hiltSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26395c,
    emissive: new THREE.Color(0x132240),
    emissiveIntensity: 0.22,
    roughness: 0.54,
    metalness: 0.28,
  }));
  const sunJewelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.85,
    roughness: 0.06,
    metalness: 0.12,
    clearcoat: 1.0,
  }));

  // 1) 菱形四斜面收窄大剑剑身（带中央血槽与锋利菱尖，彻底告别长方体棍棒）
  const bladeMesh = new THREE.Mesh(createSolHeliodorBladeGeo(THREE, tracker), bladeMat);
  bladeMesh.castShadow = true;
  swordPivot.add(bladeMesh);

  // 嵌入中央血槽的纤细光丝脊
  const fullerInlay = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.004, 1.85, 6)), bladeCoreMat);
  fullerInlay.position.y = 0.46;
  swordPivot.add(fullerInlay);

  // 2) 精雕弯曲哥特翼形太阳护手（ExtrudeGeometry 优雅上翘双翼 + 纤细卷草护翼，零曲棍球圆饼、零牙签！）
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.0, -0.09);
  wingShape.bezierCurveTo(0.16, -0.07, 0.34, -0.02, 0.56, 0.16);
  wingShape.quadraticCurveTo(0.47, 0.19, 0.37, 0.12);
  wingShape.quadraticCurveTo(0.45, 0.21, 0.50, 0.26);
  wingShape.bezierCurveTo(0.32, 0.21, 0.18, 0.14, 0.0, 0.11);
  wingShape.bezierCurveTo(-0.18, 0.14, -0.32, 0.21, -0.50, 0.26);
  wingShape.quadraticCurveTo(-0.45, 0.21, -0.37, 0.12);
  wingShape.quadraticCurveTo(-0.47, 0.19, -0.56, 0.16);
  wingShape.bezierCurveTo(-0.34, -0.02, -0.16, -0.07, 0.0, -0.09);
  wingShape.closePath();

  const crossguardGeo = tracker.geo(new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  crossguardGeo.translate(0, 1.48, -0.034);
  crossguardGeo.computeVertexNormals();
  const crossguard = new THREE.Mesh(crossguardGeo, sunGoldMat);
  crossguard.castShadow = true;
  swordPivot.add(crossguard);

  // 护手中央切面金框戒托（Bezel）+ 璀璨菱面圣阳晶石（替代厚黄色圆饼）
  const bezelShape = new THREE.Shape();
  bezelShape.moveTo(0, 0.155);
  bezelShape.lineTo(0.115, 0);
  bezelShape.lineTo(0, -0.155);
  bezelShape.lineTo(-0.115, 0);
  bezelShape.closePath();
  const bezelGeo = tracker.geo(new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.105,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  bezelGeo.translate(0, 1.50, -0.0525);
  const bezelMesh = new THREE.Mesh(bezelGeo, sunGoldMat);
  swordPivot.add(bezelMesh);

  const centerJewel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.088, 0)), sunJewelMat);
  centerJewel.scale.set(0.86, 1.24, 0.72);
  centerJewel.position.set(0, 1.50, 0);
  swordPivot.add(centerJewel);

  // 护手下沿细雕雨挡垂尖（Langet）
  const langet = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.24, 4)), sunGoldMat);
  langet.rotation.set(Math.PI, Math.PI * 0.25, 0);
  langet.scale.set(1.0, 1.0, 0.55);
  langet.position.set(0, 1.32, 0);
  swordPivot.add(langet);

  // 3) 束腰收窄缠皮剑柄（LatheGeometry）+ 螺旋金丝绞绳（TubeGeometry）+ 哥特水滴晶冠剑首
  const gripProfile = [
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.046, 0.10),
    new THREE.Vector2(0.038, 0.34),
    new THREE.Vector2(0.044, 0.56),
    new THREE.Vector2(0.052, 0.66),
  ];
  const grip = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(gripProfile, 14)), hiltSilverMat);
  grip.position.y = 1.60;
  swordPivot.add(grip);

  // 螺旋缠绕金丝线
  const wrapPts = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const a = t * Math.PI * 2 * 5.0;
    const r = 0.046 - Math.sin(t * Math.PI) * 0.006;
    wrapPts.push(new THREE.Vector3(Math.cos(a) * r, 1.64 + t * 0.58, Math.sin(a) * r));
  }
  const wrapCurve = new THREE.CatmullRomCurve3(wrapPts);
  const wireWrap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(wrapCurve, 44, 0.0065, 5, false)), sunGoldMat);
  swordPivot.add(wireWrap);

  // 哥特花萼剑首托环 + 切面水滴晶石剑首
  const pommelProfile = [
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.082, 0.07),
    new THREE.Vector2(0.098, 0.15),
    new THREE.Vector2(0.068, 0.23),
    new THREE.Vector2(0.003, 0.29),
  ];
  const pommel = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pommelProfile, 10)), sunGoldMat);
  pommel.position.y = 2.24;
  const pommelGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), sunJewelMat);
  pommelGem.scale.set(0.75, 1.35, 0.75);
  pommelGem.position.y = 2.40;
  swordPivot.add(pommel, pommelGem);

  // 圣剑空灵星象丝光日轮（待机极其清透微弱，拔剑后渐放神圣烈日华轮！）
  const sunEmblemMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sunEmblemTex,
    color: 0xfffef4,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const sunEmblemDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.15, 2.15)), sunEmblemMat);
  sunEmblemDisc.position.set(0, 1.50, -0.08);
  swordPivot.add(sunEmblemDisc);

  // 圣剑柔和光晕精灵
  const swordGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff8e2,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const swordGlowSprite = new THREE.Sprite(swordGlowMat);
  swordGlowSprite.position.set(0, 1.25, 0.15);
  swordGlowSprite.scale.set(2.8, 3.8, 1);
  swordPivot.add(swordGlowSprite);

  // 直贯厚重黑云的三层实体太阳白光天柱（拔剑后震撼爆发！）
  const solarCoreBeamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const solarCoreBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.45, 0.72, 28, 18, 1, true)), solarCoreBeamMat);
  solarCoreBeam.position.set(0, 14.5, 0);
  swordShrineGroup.add(solarCoreBeam);

  const solarShaftInner = H.createVolumetricShaft(tracker, {
    topR: 1.25,
    botR: 2.35,
    height: 27,
    color: 0xfffef0,
    opacity: 0.0,
  });
  solarShaftInner.mesh.position.set(0, 13.8, 0);
  swordShrineGroup.add(solarShaftInner.mesh);

  const solarShaftOuter = H.createVolumetricShaft(tracker, {
    topR: 2.6,
    botR: 4.5,
    height: 26,
    color: 0xfde68a,
    opacity: 0.0,
  });
  solarShaftOuter.mesh.position.set(0, 13.2, 0);
  swordShrineGroup.add(solarShaftOuter.mesh);

  // 地面水平展开的太阳圣纹法阵光环
  const groundSolarRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: sunEmblemTex,
    color: 0xfff7d6,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const groundSolarRing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.2, 7.2)), groundSolarRingMat);
  groundSolarRing.rotation.x = -Math.PI * 0.5;
  groundSolarRing.position.set(0, 0.06, 0);
  swordShrineGroup.add(groundSolarRing);

  // 拔剑炽热气浪波纹环（3 道沿太阳白光天柱层层荡开的暖金炽白光环）
  const solarShockRings = [];
  const solarRingGeo = tracker.geo(new THREE.TorusGeometry(1.4, 0.055, 8, 36));
  for (let i = 0; i < 3; i++) {
    const srm = tracker.mat(new THREE.MeshBasicMaterial({
      color: i === 0 ? 0xffffff : 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sr = new THREE.Mesh(solarRingGeo, srm);
    sr.rotation.x = Math.PI * 0.5;
    sr.position.y = 1.5;
    swordShrineGroup.add(sr);
    solarShockRings.push({ mesh: sr, mat: srm, phase: i / 3 });
  }

  // 圣剑主光源（平时圣洁微光，拔剑后化身照亮整片安魂之地的烈日！）
  const swordPointLight = new THREE.PointLight(0xfffef0, 2.2, 22, 1.45);
  swordPointLight.position.set(0, 2.4, 0.6);
  swordShrineGroup.add(swordPointLight);

  const swordSkyLight = new THREE.PointLight(0xfff8dc, 0.0, 52, 1.2);
  swordSkyLight.position.set(0, 11.5, 1.5);
  swordShrineGroup.add(swordSkyLight);

  // =========================================================================
  // 核心地标 3 · 古龙「叙拉古」蜕壳炸开的暗蓝寒雾冰甲山丘与倒刺晶柱阵 (x: 9.2, z: -5.2)
  // =========================================================================
  const dragonMoltGroup = new THREE.Group();
  dragonMoltGroup.position.set(9.2, 0, -5.2);
  group.add(dragonMoltGroup);

  // 细分雕塑半透冰川岩层与覆雪冰脊材质（彻底告别刺眼宝蓝 N64 圆锥金字塔！）
  const glacialStrataMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: iceCrystalRough,
    color: 0xffffff,
    emissive: new THREE.Color(0x1b3c6e),
    emissiveIntensity: 0.34,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.72,
    clearcoatRoughness: 0.22,
  }));
  const dragonScaleIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: crystalCrackTex,
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: iceCrystalRough,
    color: 0x8cc9f4,
    emissive: new THREE.Color(0x1f4e94),
    emissiveIntensity: 0.42,
    roughness: 0.16,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.88,
  }));
  const dragonBoneIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: crystalCrackTex,
    normalMap: marblePbrNorm,
    normalScale: new THREE.Vector2(0.65, 0.65),
    color: 0xe2f2ff,
    emissive: new THREE.Color(0x2e64b8),
    emissiveIntensity: 0.36,
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.88,
  }));
  const barbCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(0.9, 0.9),
    color: 0xaad8fb,
    emissive: new THREE.Color(0x2868c8),
    emissiveIntensity: 0.46,
    roughness: 0.10,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
    flatShading: true,
  }));

  // 5 座细分噪声雕刻层理冰川雪脊山丘（自然融雪层理，彻底淘汰 5 边 ConeGeometry 尖塔）
  const strataSpecs = [
    { x: 0.0,  y: -0.05, z: -0.45, rx: 3.45, ry: 2.55, rz: 2.65, ryRot: 0.15, seed: 17 },
    { x: -2.4, y: -0.05, z: 0.35,  rx: 2.25, ry: 1.85, rz: 1.95, ryRot: -0.48, seed: 31 },
    { x: 2.45, y: -0.05, z: 0.25,  rx: 2.35, ry: 2.05, rz: 2.05, ryRot: 0.56, seed: 47 },
    { x: -1.25, y: 0.0,  z: -1.65, rx: 2.45, ry: 3.15, rz: 2.15, ryRot: -0.22, seed: 61 },
    { x: 1.55, y: 0.0,   z: -1.55, rx: 2.55, ry: 3.35, rz: 2.20, ryRot: 0.32, seed: 79 },
  ];
  strataSpecs.forEach((st) => {
    const mound = new THREE.Mesh(
      createSculptedGlacialMoundGeo(THREE, tracker, { rx: st.rx, ry: st.ry, rz: st.rz, seed: st.seed }),
      glacialStrataMat
    );
    mound.position.set(st.x, st.y, st.z);
    mound.rotation.y = st.ryRot;
    mound.castShadow = true;
    mound.receiveShadow = true;
    dragonMoltGroup.add(mound);
  });

  // 半埋的古龙「叙拉古」平滑雕刻冰晶脊椎骨节 + 5 对 14 径向段锥度弯曲古龙寒冰肋骨
  const vertebraProfile = [
    new THREE.Vector2(0.01, -0.34),
    new THREE.Vector2(0.32, -0.26),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.32, 0.26),
    new THREE.Vector2(0.01, 0.34),
  ];
  const vertebraGeo = tracker.geo(new THREE.LatheGeometry(vertebraProfile, 14));
  vertebraGeo.rotateZ(Math.PI * 0.5);

  const dorsalFinShape = new THREE.Shape();
  dorsalFinShape.moveTo(-0.22, 0);
  dorsalFinShape.quadraticCurveTo(-0.08, 0.65, 0.14, 1.12);
  dorsalFinShape.quadraticCurveTo(0.24, 0.48, 0.22, 0);
  dorsalFinShape.closePath();
  const dorsalFinGeo = tracker.geo(new THREE.ExtrudeGeometry(dorsalFinShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  dorsalFinGeo.translate(0, 0, -0.045);

  for (let v = 0; v < 7; v++) {
    const t = v / 6;
    const vx = -2.35 + t * 4.85;
    const vy = 1.62 + Math.sin(t * Math.PI) * 1.95;
    const vz = 0.52 - Math.sin(t * Math.PI) * 1.38;
    const vert = new THREE.Mesh(vertebraGeo, dragonBoneIceMat);
    vert.position.set(vx, vy, vz);
    vert.scale.setScalar(0.88 + Math.sin(t * Math.PI) * 0.30);
    vert.rotation.set(0.15, (t - 0.5) * 0.42, (t - 0.5) * -0.45);
    const dorsal = new THREE.Mesh(dorsalFinGeo, dragonBoneIceMat);
    dorsal.position.set(vx, vy + 0.16, vz - 0.08);
    dorsal.rotation.set(-0.24, 0.18, (t - 0.5) * -0.42);
    dorsal.scale.set(0.82, 0.72 + Math.sin(t * Math.PI) * 0.48, 0.85);
    dragonMoltGroup.add(vert, dorsal);
  }

  // 5 对自冰层破冰弯拱而出的 14 段光滑收尖古龙冰肋（彻底告别 5 边粗管！）
  for (let r = 0; r < 5; r++) {
    const t = (r + 0.5) / 5;
    const rxBase = -2.0 + t * 4.2;
    const archH = 2.45 + Math.sin(t * Math.PI) * 1.72;
    const rStart = 0.21 - Math.abs(t - 0.5) * 0.06;
    const rEnd = 0.042;
    for (const side of [-1, 1]) {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rxBase, 0.22, side * 2.02 - 0.28),
        new THREE.Vector3(rxBase + side * 0.28, archH * 0.56, side * 2.48 - 0.36),
        new THREE.Vector3(rxBase + side * 0.14, archH, side * 1.32 - 0.54),
        new THREE.Vector3(rxBase - side * 0.08, archH * 0.90, side * 0.32 - 0.62),
      ]);
      const ribMesh = new THREE.Mesh(
        createTaperedCurvedRibGeo(THREE, tracker, ribCurve, 22, 14, rStart, rEnd),
        dragonBoneIceMat
      );
      ribMesh.castShadow = true;
      dragonMoltGroup.add(ribMesh);
    }
  }

  // 破冰剥落的曲面倒角古龙半透冰甲鳞片（优雅切面叶状龙甲，替代宝蓝四棱圆锥）
  const scalePlateShape = new THREE.Shape();
  scalePlateShape.moveTo(0, 0);
  scalePlateShape.bezierCurveTo(0.42, 0.22, 0.56, 0.88, 0.34, 1.56);
  scalePlateShape.quadraticCurveTo(0.16, 2.02, 0.0, 2.32);
  scalePlateShape.quadraticCurveTo(-0.16, 2.02, -0.34, 1.56);
  scalePlateShape.bezierCurveTo(-0.56, 0.88, -0.42, 0.22, 0, 0);
  scalePlateShape.closePath();
  const dragonPlateGeo = tracker.geo(new THREE.ExtrudeGeometry(scalePlateShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.065,
    bevelSize: 0.055,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  dragonPlateGeo.translate(0, -0.35, -0.07);
  const dpPos = dragonPlateGeo.attributes.position;
  for (let i = 0; i < dpPos.count; i++) {
    const dx = dpPos.getX(i);
    const dy = dpPos.getY(i);
    const dz = dpPos.getZ(i);
    dpPos.setZ(i, dz - dx * dx * 0.35 - Math.max(0, dy) * 0.08);
  }
  dpPos.needsUpdate = true;
  dragonPlateGeo.computeVertexNormals();

  const shellPieces = [];
  const shellSpecs = [
    [-2.35, 1.45, 0.65, 1.15, 1.25, 0.95, 0.26, -0.58, 0.42],
    [-1.15, 2.25, -1.55, 1.25, 1.48, 1.05, -0.34, -0.18, 0.22],
    [1.38,  2.35, -1.45, 1.32, 1.54, 1.08, -0.38, 0.30, -0.24],
    [2.55,  1.52, 0.58, 1.12, 1.28, 0.92, 0.28, 0.62, -0.44],
    [0.10,  2.05, -2.05, 1.24, 1.42, 1.02, -0.46, 0.04, 0.05],
    [-1.95, 0.95, 1.72, 0.96, 0.92, 0.85, 0.48, -0.78, 0.52],
    [2.05,  1.02, 1.65, 0.98, 0.98, 0.85, 0.44, 0.74, -0.48],
  ];
  shellSpecs.forEach(([x, y, z, sx, sy, sz, rx, ry, rz]) => {
    const sh = new THREE.Mesh(dragonPlateGeo, dragonScaleIceMat);
    sh.position.set(x, y, z);
    sh.scale.set(sx, sy, sz);
    sh.rotation.set(rx, ry, rz);
    sh.castShadow = true;
    dragonMoltGroup.add(sh);
    shellPieces.push({ mesh: sh, basePos: new THREE.Vector3(x, y, z), baseRot: new THREE.Euler(rx, ry, rz) });
  });

  // 残壳深处若隐若现搏动的清透冰青冰核余芒
  const iceCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
  }));
  const iceCore = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.68, 2)), iceCoreMat);
  iceCore.position.set(0.05, 2.05, -0.25);
  dragonMoltGroup.add(iceCore);

  const iceCoreHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.64,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceCoreHalo = new THREE.Sprite(iceCoreHaloMat);
  iceCoreHalo.position.set(0.05, 2.05, -0.1);
  iceCoreHalo.scale.set(4.8, 4.8, 1);
  dragonMoltGroup.add(iceCoreHalo);

  // 10 根错落破冰刺出的真实六面尖顶冰晶簇（替代 16 根宝蓝 5 边圆锥）
  const barbSpikes = [];
  const barbGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.28, 0.18, 2.15, 1.05);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.18;
    const rad = 3.15 + (i % 3) * 0.85;
    const bx = Math.cos(a) * rad * 1.15;
    const bz = Math.sin(a) * rad * 0.82;
    if (bz > 2.0 && Math.abs(bx) < 2.4) continue;
    const sp = new THREE.Mesh(barbGeo, barbCrystalMat);
    const sc = 0.68 + (i % 4) * 0.24;
    sp.scale.set(sc * 0.85, sc * 1.04, sc * 0.85);
    sp.position.set(bx, -0.14, bz);
    const tiltX = Math.sin(a) * (0.36 + (i % 2) * 0.15);
    const tiltZ = -Math.cos(a) * (0.36 + (i % 2) * 0.15);
    sp.rotation.set(tiltX, a, tiltZ);
    sp.castShadow = true;
    dragonMoltGroup.add(sp);
    barbSpikes.push({ mesh: sp, baseRotX: tiltX, baseRotZ: tiltZ, phase: i * 0.7 });
  }

  // 古龙蜕壳底部暗蓝超低温滚动寒雾 Shader 圆盘
  const dragonMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSurge: { value: 0 },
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
      uniform float uSurge;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float swirl = sin(a * 5.0 - r * 7.5 + uTime * (1.8 + uSurge * 3.5)) * 0.5 + 0.5;
        float swirl2 = cos(a * 3.0 + r * 5.2 - uTime * 1.3) * 0.5 + 0.5;
        float mist = (swirl * 0.6 + swirl2 * 0.4) * (1.0 - smoothstep(0.18, 0.98, r));
        vec3 col = mix(vec3(0.05, 0.18, 0.52), vec3(0.24, 0.58, 0.98), swirl + uSurge * 0.4);
        float alpha = mist * (0.42 + uSurge * 0.45);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const dragonMistDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(11.6, 9.6)), dragonMistMat);
  dragonMistDisc.rotation.x = -Math.PI * 0.5;
  dragonMistDisc.position.set(0, 0.14, 0.6);
  dragonMoltGroup.add(dragonMistDisc);

  // 低空翻涌暗蓝寒雾精灵
  const coldMistSprites = [];
  for (let i = 0; i < 12; i++) {
    const smMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i % 2 === 0 ? 0x1e40af : 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(smMat);
    const ang = (i / 12) * Math.PI * 2;
    const rad = 2.4 + (i % 3) * 1.3;
    sp.position.set(Math.cos(ang) * rad, 0.8 + (i % 3) * 0.55, Math.sin(ang) * rad * 0.72 + 0.6);
    sp.scale.set(4.2, 2.0, 1);
    dragonMoltGroup.add(sp);
    coldMistSprites.push({ sp, mat: smMat, ang, rad, baseY: sp.position.y, speed: 0.26 + (i % 4) * 0.08 });
  }

  const dragonLight = new THREE.PointLight(0x1d4ed8, 2.8, 18, 1.5);
  dragonLight.position.set(0, 2.6, 1.4);
  dragonMoltGroup.add(dragonLight);

  // =========================================================================
  // 核心地标 4 · 赫兰守军残垣、凹陷铁盾墙、火油重弩箭阵与引火盆 (x: -9.8, z: -1.8)
  // =========================================================================
  const defenseGroup = new THREE.Group();
  defenseGroup.position.set(-9.8, 0, -1.8);
  group.add(defenseGroup);

  const ruinStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stonePbrMap,
    normalMap: stonePbrNorm,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: stonePbrRough,
    color: 0x8597b0,
    emissive: new THREE.Color(0x132642),
    emissiveIntensity: 0.18,
    roughness: 0.84,
  }));
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.woodPlanks?.('dark')?.map || texLib?.darkBark?.map || null,
    normalMap: barkPbrNorm,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: barkPbrRough,
    color: 0x5c3e2b,
    roughness: 0.82,
  }));
  const shieldFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shieldTex,
    normalMap: ironPbrNorm,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: ironPbrRough,
    roughness: 0.42,
    metalness: 0.72,
  }));

  // 半塌哥特古堡风化砌石残垣（错缝交错块石 + 自然阶梯崩塌墙冠 + 覆雪碎石基脚，彻底告别乐高墙齿与方盒！）
  const ruinCourses = [
    { x: -1.45, z: -0.55, w: 2.35, rows: 4, d: 0.56, ry: 0.08, seed: 11 },
    { x: 0.85,  z: -0.68, w: 1.92, rows: 3, d: 0.52, ry: -0.14, seed: 23 },
    { x: 2.05,  z: -0.46, w: 1.12, rows: 2, d: 0.48, ry: 0.22, seed: 37 },
  ];
  const createChamferBlockGeo = (bw, bh, bd) => {
    const sh = new THREE.Shape();
    const hw = bw * 0.5;
    const hh = bh * 0.5;
    sh.moveTo(-hw, -hh);
    sh.lineTo(hw, -hh);
    sh.lineTo(hw, hh);
    sh.lineTo(-hw, hh);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.08, bd - 0.04),
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 1,
    }));
    g.translate(0, 0, -(bd - 0.04) * 0.5);
    return g;
  };
  const courseBlockGeo = createChamferBlockGeo(0.56, 0.34, 0.52);
  const halfBlockGeo = createChamferBlockGeo(0.36, 0.32, 0.50);

  ruinCourses.forEach((rc) => {
    const wg = new THREE.Group();
    wg.position.set(rc.x, 0, rc.z);
    wg.rotation.y = rc.ry;

    // 倒角基底石脚
    const foot = new THREE.Mesh(createChamferBlockGeo(rc.w + 0.18, 0.18, rc.d + 0.14), altarStoneMat);
    foot.position.y = 0.09;
    foot.receiveShadow = true;
    wg.add(foot);

    // 逐层错缝砌筑块石（顶层自然残缺断落，呈现沧桑古堡崩塌轮廓）
    const cols = Math.max(2, Math.round(rc.w / 0.56));
    for (let row = 0; row < rc.rows; row++) {
      const stagger = (row % 2) * 0.22;
      for (let col = 0; col < cols; col++) {
        // 顶层两端与局部自然崩缺
        if (row === rc.rows - 1 && ((col + rc.seed) % 3 === 0)) continue;
        if (row === rc.rows - 2 && col === cols - 1 && rc.rows >= 4) continue;
        const bx = -rc.w * 0.5 + 0.28 + col * (rc.w / cols) + (stagger - 0.11);
        if (Math.abs(bx) > rc.w * 0.52) continue;
        const isHalf = (col === 0 && row % 2 === 1);
        const stone = new THREE.Mesh(
          isHalf ? halfBlockGeo : courseBlockGeo,
          (col + row) % 3 === 0 ? carvedMarbleMat : ruinStoneMat
        );
        stone.position.set(
          bx,
          0.32 + row * 0.34 + ((col * 7 + row * 3 + rc.seed) % 5 - 2) * 0.008,
          ((col * 11 + row) % 3 - 1) * 0.015
        );
        stone.rotation.set(
          ((col + rc.seed) % 3 - 1) * 0.018,
          ((row + col) % 3 - 1) * 0.032,
          ((col * 5 + row) % 3 - 1) * 0.022
        );
        stone.castShadow = true;
        stone.receiveShadow = true;
        wg.add(stone);
      }
    }

    // 残墙断沿覆盖有机雪垫
    const wallSnow = new THREE.Mesh(
      createSculptedSnowdriftDaisGeo(THREE, tracker, rc.w * 0.36, rc.d * 0.55, 0.16, rc.seed + 5),
      pureSnowMat
    );
    wallSnow.position.set(-rc.w * 0.12, 0.14 + rc.rows * 0.32 - 0.14, 0.0);
    wg.add(wallSnow);
    defenseGroup.add(wg);
  });

  // 西端断角石墩（带自然斜裂顶面与雪堆）
  const cornerPier = new THREE.Mesh(createFlutedBrokenColumnGeo(THREE, tracker, 0.30, 1.55, 41), flutedColumnMat);
  cornerPier.position.set(-2.55, 0.16, -0.26);
  cornerPier.castShadow = true;
  const cornerPlinth = new THREE.Mesh(createBeveledPolygonSlabGeo(4, 0.48, 0.18, 0.028), altarStoneMat);
  cornerPlinth.position.set(-2.55, 0, -0.26);
  defenseGroup.add(cornerPlinth, cornerPier);

  // 精雕战后木栅拒马阵（原木劈尖木桩 + 锻铁箍带与铆钉 + 断裂战损木茬 + 钉入木身的断箭！）
  function buildBattlePalisade(parent, x, z, rotY = 0, brokenIndex = 2) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.rotation.y = rotY;
    const railLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 2.85, 8)), darkWoodMat);
    railLow.rotation.z = Math.PI * 0.5;
    railLow.position.set(0, 0.48, 0);
    const railHigh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.085, 2.72, 8)), darkWoodMat);
    railHigh.rotation.z = Math.PI * 0.5;
    railHigh.position.set(0, 1.06, -0.06);
    pg.add(railLow, railHigh);

    for (let i = -2; i <= 2; i++) {
      const isSnapped = i === brokenIndex - 2;
      const h = isSnapped ? 1.05 : (1.72 + ((i + 4) % 3) * 0.16);
      const sx = i * 0.56;
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.095, h, 7)), darkWoodMat);
      post.position.set(sx, h * 0.5, (i % 2) * 0.05);
      post.rotation.set(0.24 + (i % 2) * 0.06, i * 0.4, (i - 0.5) * 0.04);
      post.castShadow = true;
      post.receiveShadow = true;
      pg.add(post);

      const tip = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.072, isSnapped ? 0.16 : 0.34, 5)),
        darkWoodMat
      );
      tip.position.set(sx, h + (isSnapped ? 0.04 : 0.12), (i % 2) * 0.05 + 0.18);
      tip.rotation.x = 0.24 + (i % 2) * 0.06;
      pg.add(tip);

      const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.016, 6, 10)), forgedIronMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(sx, 0.52, (i % 2) * 0.05 + 0.02);
      pg.add(band);

      if (i === -1 || i === 1) {
        const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.07, 1.45, 6)), darkWoodMat);
        strut.position.set(sx, 0.55, -0.52);
        strut.rotation.x = -0.62;
        pg.add(strut);
      }
    }
    for (let a = 0; a < 2; a++) {
      const arrow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 5)), forgedIronMat);
      arrow.position.set(-0.45 + a * 0.92, 0.88 + a * 0.18, 0.28);
      arrow.rotation.set(1.12, 0.25 - a * 0.4, 0.18);
      pg.add(arrow);
    }
    parent.add(pg);
    return pg;
  }

  // 精雕战后倾颓赫兰军旗杆（八角锻铁基座 + 矛尖枪首 + 横桁铁环 + 战损燕尾深蓝旗）
  function buildWeatheredFlagpole(parent, { x = 0, z = 0, height = 4.65, tiltX = 0.08, tiltZ = -0.12, rotY = 0 } = {}) {
    const fg = new THREE.Group();
    fg.position.set(x, 0, z);
    fg.rotation.set(tiltX, rotY, tiltZ);

    const sock = new THREE.Mesh(createBeveledPolygonSlabGeo(6, 0.24, 0.26, 0.03), altarStoneMat);
    const ironCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.13, 0.34, 8)), forgedIronMat);
    ironCollar.position.y = 0.36;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.062, height, 8)), forgedIronMat);
    pole.position.y = height * 0.5 + 0.2;
    pole.castShadow = true;
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), warmBrassMat);
    finial.scale.set(0.75, 1.75, 0.75);
    finial.position.y = height + 0.36;
    const yardArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 1.18, 6)), forgedIronMat);
    yardArm.rotation.z = Math.PI * 0.5;
    yardArm.position.set(0.56, height - 0.12, 0);

    const pGeo = tracker.geo(new THREE.PlaneGeometry(1.06, 1.98, 10, 14));
    const pp = pGeo.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const px = pp.getX(i);
      const py = pp.getY(i);
      const uN = (px + 0.53) / 1.06;
      const vN = (0.99 - py) / 1.98;
      pp.setZ(i, (Math.sin(uN * Math.PI * 3.0) * 0.095 + Math.cos(py * 2.8) * 0.05) * (0.25 + 0.75 * vN) + vN * vN * 0.16);
    }
    pGeo.computeVertexNormals();
    const pennant = new THREE.Mesh(pGeo, bannerMat);
    pennant.position.set(0.56, height - 1.12, 0.02);
    pennant.castShadow = true;

    fg.add(sock, ironCollar, pole, finial, yardArm, pennant);
    parent.add(fg);
    battlePennants.push({ mesh: pennant, baseRotY: 0, phase: battlePennants.length * 1.85 });
    return fg;
  }

  // 3 处外侧战后木栅防线（已删除遮挡风神台与中景的 -6.5 木栅！）+ 3 面外翼倾颓赫兰军旗杆（-8.1 西移至 -11.45！）
  buildBattlePalisade(group, -13.4, -2.65, 0.24, 3);
  buildBattlePalisade(group, 11.8, -2.72, -0.26, 2);
  buildBattlePalisade(group, 15.8, -2.35, -0.38, 4);

  buildWeatheredFlagpole(group, { x: -12.6, z: -2.15, height: 4.55, tiltX: 0.06, tiltZ: 0.14, rotY: 0.28 });
  buildWeatheredFlagpole(group, { x: -11.45, z: -2.75, height: 4.25, tiltX: -0.05, tiltZ: -0.14, rotY: -0.18 });
  buildWeatheredFlagpole(group, { x: 13.1, z: -2.62, height: 4.35, tiltX: 0.08, tiltZ: -0.18, rotY: -0.42 });

  // 5 面曲面倒角哥特鸢尾重装铁盾（带锻钢圆穹盾脐 Umbo Boss 与铆边，彻底告别平板纸盒盾！）
  const curvedShieldGeo = createCurvedHeaterShieldGeo(THREE, tracker);
  const bossProfile = [
    new THREE.Vector2(0.002, 0.088),
    new THREE.Vector2(0.068, 0.076),
    new THREE.Vector2(0.112, 0.032),
    new THREE.Vector2(0.142, 0.008),
    new THREE.Vector2(0.142, 0.0),
  ];
  const shieldBossGeo = tracker.geo(new THREE.LatheGeometry(bossProfile, 16));
  shieldBossGeo.rotateX(Math.PI * 0.5);

  const shieldSpecs = [
    [-1.9, 0.62, 0.35, -0.18, 0.24, 0.08],
    [-0.92, 0.66, 0.52, -0.14, 0.08, -0.04],
    [0.08, 0.64, 0.56, -0.16, -0.05, 0.05],
    [1.06, 0.60, 0.45, -0.22, -0.18, -0.1],
    [1.92, 0.26, 0.72, -1.16, -0.35, 0.28], // 被晶柱掀翻倒地的一面曲面鸢尾盾
  ];
  shieldSpecs.forEach(([x, y, z, rx, ry, rz]) => {
    const shGroup = new THREE.Group();
    shGroup.position.set(x, y, z);
    shGroup.rotation.set(rx, ry, rz);
    const body = new THREE.Mesh(curvedShieldGeo, shieldFaceMat);
    body.castShadow = true;
    body.receiveShadow = true;
    const boss = new THREE.Mesh(shieldBossGeo, forgedIronMat);
    boss.position.set(0, 0.08, 0.115);
    const bossRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.012, 6, 18)), warmBrassMat);
    bossRim.position.set(0, 0.08, 0.118);
    shGroup.add(body, boss, bossRim);
    defenseGroup.add(shGroup);
  });

  // 两座极北寒铁包边重型火油连发弩架 + 寒铁三棱破甲箭镞（融入极北寒铁史诗美学）
  const oilClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: new THREE.Color(0x9a5b1e),
    emissiveIntensity: 0.18,
    roughness: 0.36,
    metalness: 0.78,
  }));
  const frostSteelTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    emissive: new THREE.Color(0x1e3a5f),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.88,
  }));
  const boltEmissiveMats = [];
  [-0.85, 1.28].forEach((bx, bi) => {
    const bal = new THREE.Group();
    bal.position.set(bx, 0, -0.1);
    bal.rotation.y = bi === 0 ? -0.32 : -0.45; // 箭口朝向右后方古龙冰丘方向！

    const stand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.95, 0.55)), darkWoodMat);
    stand.position.y = 0.48;
    const standCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.14, 0.62)), frostSteelTrimMat);
    standCollar.position.y = 0.88;
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.16, 1.65)), darkWoodMat);
    rail.position.set(0, 1.02, 0.1);
    rail.rotation.x = -0.28;
    const bowArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.13, 0.13)), frostSteelTrimMat);
    bowArm.position.set(0, 1.15, 0.58);
    bal.add(stand, standCollar, rail, bowArm);

    // 3 支极北寒铁三棱破甲火油重弩箭（淘汰暗红圆球，改用精锻寒铁锋刃箭镞）
    const bm = oilClothMat.clone();
    tracker.mat(bm);
    boltEmissiveMats.push(bm);
    for (let k = -1; k <= 1; k++) {
      const bolt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 6)), darkWoodMat);
      bolt.rotation.x = Math.PI * 0.5 - 0.28;
      bolt.position.set(k * 0.08, 1.12, 0.28);
      const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.22, 4)), bm);
      tip.rotation.x = Math.PI * 0.5 - 0.28;
      tip.position.set(k * 0.08, 1.31, 0.86);
      bal.add(bolt, tip);
    }
    defenseGroup.add(bal);
  });

  // 散落箭囊与断矛
  const quiver = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.13, 0.65, 8)), darkWoodMat);
  quiver.position.set(-2.35, 0.32, 0.55);
  quiver.rotation.z = 0.38;
  defenseGroup.add(quiver);

  // 极北寒铁烽火引火盆（冷锻三爪护栏炉座 + 沉稳余烬黑炭，重燃时腾起温暖战火）
  const brazierGroup = new THREE.Group();
  brazierGroup.position.set(0.15, 0, 1.08);
  defenseGroup.add(brazierGroup);
  const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.26, 0.38, 8)), darkIronMat);
  bowl.position.y = 0.44;
  const bowlRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.47, 0.042, 6, 16)), frostSteelTrimMat);
  bowlRim.rotation.x = Math.PI * 0.5;
  bowlRim.position.y = 0.62;
  const tripod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.38, 0.44, 6)), darkIronMat);
  tripod.position.y = 0.2;
  const coalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: new THREE.Color(0xc2691e),
    emissiveIntensity: 0.28,
    roughness: 0.78,
    flatShading: true,
  }));
  const coals = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.32, 0)), coalMat);
  coals.scale.set(1.05, 0.38, 1.05);
  coals.position.y = 0.58;
  brazierGroup.add(tripod, bowl, bowlRim, coals);

  const brazierFlames = [];
  [0xea580c, 0xf97316, 0xfde047].forEach((fc, fi) => {
    const fm = tracker.mat(new THREE.MeshBasicMaterial({
      color: fc,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24 - fi * 0.055, 0.72 - fi * 0.12, 7)), fm);
    fl.position.set((fi - 1) * 0.08, 0.82, 0);
    brazierGroup.add(fl);
    brazierFlames.push({ mesh: fl, mat: fm });
  });
  const brazierLight = new THREE.PointLight(0xff7a2f, 0.35, 12, 1.6);
  brazierLight.position.set(0, 1.15, 0.2);
  brazierGroup.add(brazierLight);

  // =========================================================================
  // 核心地标 5 · 东侧昏暗矿道坑口（最左侧出口）& 后方风神云隙引路台（中央出口）& 右侧老霁崩口铁剑彩蛋
  // =========================================================================
  // 5A. 最左侧矿道坑口 (x: -17.4, z: -1.4) — 呼应 ice_canyon 出口
  const mineGroup = new THREE.Group();
  mineGroup.position.set(-17.6, 0, -1.5);
  mineGroup.rotation.y = 0.32;
  group.add(mineGroup);

  const caveVoidMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x050811 }));
  const caveMouth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.2, 3.6)), caveVoidMat);
  caveMouth.position.set(0, 1.8, -0.45);
  mineGroup.add(caveMouth);

  const frostTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.woodPlanks('dark').map,
    color: 0x6f5a4b,
    roughness: 0.86,
  }));
  // 3 进粗木矿井拱架
  for (let d = 0; d < 3; d++) {
    const oz = 0.45 - d * 0.65;
    const postL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 3.7, 0.32)), frostTimberMat);
    postL.position.set(-1.68, 1.85, oz);
    const postR = postL.clone();
    postR.position.x = 1.68;
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.0, 0.36, 0.38)), frostTimberMat);
    lintel.position.set(0, 3.72, oz);
    const braceL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.95, 0.22)), frostTimberMat);
    braceL.position.set(-1.32, 3.32, oz);
    braceL.rotation.z = -0.78;
    const braceR = braceL.clone();
    braceR.position.x = 1.32;
    braceR.rotation.z = 0.78;
    mineGroup.add(postL, postR, lintel, braceL, braceR);
  }
  // 坑口覆雪岩石拱顶
  const mineRoofRock = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(2.8, 1)), basaltMat);
  mineRoofRock.scale.set(1.2, 0.62, 0.85);
  mineRoofRock.position.set(0, 4.45, -0.35);
  mineGroup.add(mineRoofRock);

  // 坑口垂挂的一盏孤零零摇晃暖黄矿灯
  const mineLanternPivot = new THREE.Group();
  mineLanternPivot.position.set(1.22, 3.52, 0.56);
  mineGroup.add(mineLanternPivot);
  const lanternChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.65, 6)), darkIronMat);
  lanternChain.position.y = -0.32;
  const lanternGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 2.3,
    roughness: 0.15,
  }));
  const lanternGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.11, 0.34, 6)), lanternGlassMat);
  lanternGlass.position.y = -0.82;
  const lanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.2, 0.16, 6)), darkIronMat);
  lanternCap.position.y = -0.60;
  const lanternHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const lanternHalo = new THREE.Sprite(lanternHaloMat);
  lanternHalo.position.y = -0.82;
  lanternHalo.scale.set(2.4, 2.4, 1);
  const mineLampLight = new THREE.PointLight(0xffb84d, 2.5, 13, 1.6);
  mineLampLight.position.y = -0.85;
  mineLanternPivot.add(lanternChain, lanternCap, lanternGlass, lanternHalo, mineLampLight);

  // 5B. 中左仰望云巅风暴眼的「极北寒铁风神古碑星仪台」(x: -6.2, z: -3.7) — 呼应 wind_god_altar 出口
  const windAltarWay = new THREE.Group();
  windAltarWay.position.set(-6.2, 0, -3.7);
  group.add(windAltarWay);
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2 - s * 0.45, 0.24, 1.15)), ruinStoneMat);
    step.position.set(0, 0.12 + s * 0.24, 0.7 - s * 0.55);
    step.receiveShadow = true;
    windAltarWay.add(step);
  }
  // 寒铁包边八角霜纹石座与双翼铁爪（托抱星仪消除孤零零悬空感！）
  const windPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.74, 0.92, 8)), darkIronMat);
  windPlinth.position.set(0, 1.12, -0.55);
  const windStele = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.42, 2.25, 6)), iceCliffMat);
  windStele.position.set(0, 2.15, -0.55);
  windAltarWay.add(windPlinth, windStele);

  [-0.78, 0.78].forEach((cx) => {
    const claw = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 1.65, 0.24)), frostSteelTrimMat);
    claw.position.set(cx, 2.45, -0.55);
    claw.rotation.z = cx > 0 ? 0.22 : -0.22;
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.12, 0.48, 4)), frostSteelTrimMat);
    tip.position.set(cx * 0.86, 3.35, -0.55);
    tip.rotation.z = cx > 0 ? 0.35 : -0.35;
    windAltarWay.add(claw, tip);
  });

  // 极北寒铁风轮双层星仪与核心风霜棱晶
  const windOuterIronRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.068, 8, 28)), frostSteelTrimMat);
  windOuterIronRing.position.set(0, 3.05, -0.55);
  const windRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const windWayRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.042, 8, 28)), windRingMat);
  windWayRing.position.set(0, 3.05, -0.55);
  const windCoreCrystal = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.26, 0)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.85,
      roughness: 0.1,
      clearcoat: 1.0,
    }))
  );
  windCoreCrystal.scale.set(0.8, 1.5, 0.8);
  windCoreCrystal.position.set(0, 3.05, -0.55);
  windAltarWay.add(windOuterIronRing, windWayRing, windCoreCrystal);

  // 5C. 右侧碎岩断晶柱旁 · 老霁的崩口普通铁剑与紫色剑穗（原著终章落泪情怀彩蛋 x: 14.2, z: -1.1）
  const laojiGroup = new THREE.Group();
  laojiGroup.position.set(14.2, 0, -1.1);
  group.add(laojiGroup);

  const brokenPillar = new THREE.Mesh(
    createPointedCrystalSpireGeo(THREE, tracker, 0.46, 0.32, 1.45, 0.62),
    iceCliffMat
  );
  brokenPillar.position.set(0.75, 0.0, -0.45);
  brokenPillar.rotation.set(0.08, 0.4, -0.20);
  laojiGroup.add(brokenPillar);

  const smallSnow = new THREE.Mesh(
    createSculptedSnowdriftDaisGeo(THREE, tracker, 0.96, 0.86, 0.38, 91),
    pureSnowMat
  );
  smallSnow.position.y = 0.0;
  smallSnow.receiveShadow = true;
  laojiGroup.add(smallSnow);

  // 微微弯曲的普通铁剑 + 紫色剑穗
  const ironSwordGroup = new THREE.Group();
  ironSwordGroup.position.set(-0.08, 0.45, 0.08);
  ironSwordGroup.rotation.set(0.16, 0.25, -0.32);
  const ironBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 1.15, 0.025)), helmMat);
  const ironGuard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.055, 0.06)), darkIronMat);
  ironGuard.position.y = 0.58;
  const ironGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.028, 0.28, 6)), darkWoodMat);
  ironGrip.position.y = 0.74;
  const tasselMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7e22ce,
    emissive: new THREE.Color(0x581c87),
    emissiveIntensity: 0.35,
    roughness: 0.75,
  }));
  const purpleTassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.34, 6)), tasselMat);
  purpleTassel.position.set(0.06, 0.74, 0);
  purpleTassel.rotation.z = 0.48;
  ironSwordGroup.add(ironBlade, ironGuard, ironGrip, purpleTassel);
  laojiGroup.add(ironSwordGroup);

  // =========================================================================
  // 阶段 2 & 3 · 多套高性能粒子系统（崖壁簌簌坠冰、圣剑炽光星屑、火油火星）
  // =========================================================================
  // A. 崖壁随地底震动簌簌掉落的碎冰屑 + 军枪战旗抖落霜屑
  const iceFallCount = 110;
  const iceFallPos = new Float32Array(iceFallCount * 3);
  const iceFallVel = new Float32Array(iceFallCount);
  for (let i = 0; i < iceFallCount; i++) {
    const nearFlag = i < 24;
    iceFallPos[i * 3] = nearFlag ? (-0.8 + (rng() - 0.5) * 2.2) : ((rng() - 0.5) * 40);
    iceFallPos[i * 3 + 1] = nearFlag ? (1.2 + rng() * 3.2) : (2.5 + rng() * 11.5);
    iceFallPos[i * 3 + 2] = nearFlag ? (-1.8 + (rng() - 0.5) * 1.2) : (-6.5 - rng() * 6.5);
    iceFallVel[i] = 1.6 + rng() * 2.4;
  }
  const iceFallGeo = tracker.geo(new THREE.BufferGeometry());
  iceFallGeo.setAttribute('position', new THREE.BufferAttribute(iceFallPos, 3));
  const iceFallMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xdbeafe,
    size: 0.28,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  }));
  const iceFallPoints = new THREE.Points(iceFallGeo, iceFallMat);
  group.add(iceFallPoints);

  // B. 圣剑「索尔希里奥多」升腾的白金光尘与暖融雪水白汽粒子
  const sparkCount = 130;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkMeta = [];
  for (let i = 0; i < sparkCount; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 0.25 + rng() * 4.2;
    sparkPos[i * 3] = 4.8 + Math.cos(a) * rad;
    sparkPos[i * 3 + 1] = rng() * 14.0;
    sparkPos[i * 3 + 2] = -1.1 + Math.sin(a) * rad;
    sparkMeta.push({ a, rad, speed: 1.4 + rng() * 3.6, y: sparkPos[i * 3 + 1] });
  }
  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff8dc,
    size: 0.42,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const solarSparks = new THREE.Points(sparkGeo, sparkMat);
  group.add(solarSparks);

  // C. 火油引火盆升腾火星
  const emberCount = 32;
  const emberPos = new Float32Array(emberCount * 3);
  const emberSpd = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = -9.65 + (rng() - 0.5) * 0.65;
    emberPos[i * 3 + 1] = 0.6 + rng() * 2.4;
    emberPos[i * 3 + 2] = -0.72 + (rng() - 0.5) * 0.65;
    emberSpd[i] = 0.9 + rng() * 1.4;
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('ember'),
    color: 0xffa43b,
    size: 0.26,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  group.add(emberPoints);

  // D. 千万赫兰子民心火祈愿汇流粒子（拔剑时自四面崖壁矿脉与远方王城奔涌冲入「索尔希里奥多」！）
  const prayerCount = 72;
  const prayerPos = new Float32Array(prayerCount * 3);
  const prayerMeta = [];
  for (let i = 0; i < prayerCount; i++) {
    const ang = (i / prayerCount) * Math.PI * 2 + (rng() - 0.5) * 0.3;
    const dist = 10 + rng() * 14;
    const sx = 4.8 + Math.cos(ang) * dist;
    const sz = -1.1 + Math.sin(ang) * (dist * 0.45) - 2.2;
    const sy = 0.4 + rng() * 5.2;
    prayerPos[i * 3] = sx;
    prayerPos[i * 3 + 1] = sy;
    prayerPos[i * 3 + 2] = sz;
    prayerMeta.push({ sx, sy, sz, progress: rng(), speed: 0.34 + rng() * 0.38 });
  }
  const prayerGeo = tracker.geo(new THREE.BufferGeometry());
  prayerGeo.setAttribute('position', new THREE.BufferAttribute(prayerPos, 3));
  const prayerMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffe49e,
    size: 0.52,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prayerStreams = new THREE.Points(prayerGeo, prayerMat);
  group.add(prayerStreams);

  // 雪原碎石、哥特断砖与晶莹碎冰三层散布（严格避让全线开阔步道、4 处镜池、希尔维亚与圣坛！）
  const isClearWalkOrPool = (dx, dz) => {
    // 1) 开阔中央行道走廊（z ∈ [-2.35, 2.55] 内严禁乱石与碎晶阻脚）
    if (dz > -2.35 && dz < 2.55 && Math.abs(dx) < 16.2) return true;
    // 2) 4 处冰镜水池及其岸线缓冲区
    const poolZones = [
      [1.85, 0.72, 2.45, 1.42],
      [-4.65, -0.55, 2.05, 1.22],
      [7.45, 1.12, 2.15, 1.25],
      [12.15, -0.35, 2.05, 1.20],
    ];
    for (let p = 0; p < poolZones.length; p++) {
      const [px, pz, rx, rz] = poolZones[p];
      const lx = (dx - px) / rx;
      const lz = (dz - pz) / rz;
      if (lx * lx + lz * lz < 1.0) return true;
    }
    // 3) 核心地标近缘缓冲区（圣剑、诺曼底、祭坛长凳）
    if (Math.hypot(dx - 4.8, dz + 1.1) < 2.4) return true;
    if (Math.hypot(dx + 0.8, dz + 1.8) < 2.8) return true;
    if (Math.hypot(dx + 1.9, dz - 2.06) < 1.85) return true;
    return false;
  };

  const masonryCount = 44;
  const masonryGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.22, 0.34));
  const masonryMesh = new THREE.InstancedMesh(masonryGeo, altarStoneMat, masonryCount);
  for (let i = 0; i < masonryCount; i++) {
    const dx = (rng() - 0.5) * 35;
    const dz = -5.4 + rng() * 9.2;
    if (isClearWalkOrPool(dx, dz)) {
      dummyObj.position.set(dx, -2.5, dz);
      dummyObj.scale.setScalar(0.001);
    } else {
      const sc = 0.55 + rng() * 0.85;
      dummyObj.position.set(dx, sc * 0.08, dz);
      dummyObj.rotation.set((rng() - 0.5) * 0.35, rng() * Math.PI * 2, (rng() - 0.5) * 0.32);
      dummyObj.scale.set(sc * (0.85 + rng() * 0.45), sc * (0.58 + rng() * 0.42), sc * (0.8 + rng() * 0.4));
    }
    dummyObj.updateMatrix();
    masonryMesh.setMatrixAt(i, dummyObj.matrix);
  }
  masonryMesh.instanceMatrix.needsUpdate = true;
  masonryMesh.receiveShadow = true;
  group.add(masonryMesh);

  const gravelCount = 72;
  const gravelGeo = createOrganicSnowRockGeo(THREE, tracker, 0.22, 0.13, 0.19, 33);
  const gravelMesh = new THREE.InstancedMesh(gravelGeo, fgSnowRockMat, gravelCount);
  for (let i = 0; i < gravelCount; i++) {
    const dx = (rng() - 0.5) * 38;
    const dz = -5.6 + rng() * 9.6;
    if (isClearWalkOrPool(dx, dz)) {
      dummyObj.position.set(dx, -2.5, dz);
      dummyObj.scale.setScalar(0.001);
    } else {
      const sc = 0.40 + rng() * 0.92;
      dummyObj.position.set(dx, sc * 0.07, dz);
      dummyObj.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      dummyObj.scale.set(sc * 1.30, sc * 0.46, sc * 1.05);
    }
    dummyObj.updateMatrix();
    gravelMesh.setMatrixAt(i, dummyObj.matrix);
  }
  gravelMesh.instanceMatrix.needsUpdate = true;
  group.add(gravelMesh);

  const debrisCount = 38;
  const debrisGeo = createPointedCrystalSpireGeo(THREE, tracker, 0.14, 0.09, 0.26, 0.16);
  const debrisMesh = new THREE.InstancedMesh(debrisGeo, fgSharpIceMat, debrisCount);
  for (let i = 0; i < debrisCount; i++) {
    const dx = (rng() - 0.5) * 36;
    const dz = -5.2 + rng() * 9.0;
    if (isClearWalkOrPool(dx, dz)) {
      dummyObj.position.set(dx, -2, dz);
      dummyObj.scale.setScalar(0.001);
    } else {
      const sc = 0.45 + rng() * 0.85;
      dummyObj.position.set(dx, 0.02, dz);
      dummyObj.rotation.set((rng() - 0.5) * 0.65, rng() * Math.PI * 2, (rng() - 0.5) * 0.65);
      dummyObj.scale.setScalar(sc);
    }
    dummyObj.updateMatrix();
    debrisMesh.setMatrixAt(i, dummyObj.matrix);
  }
  debrisMesh.instanceMatrix.needsUpdate = true;
  group.add(debrisMesh);

  // =========================================================================
  // 权威出口构建（严格对齐 world-map-registry.js）
  // =========================================================================
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      ice_canyon: { x: -17.2, z: -0.35, spawnX: -15.0, spawnZ: 0.55, radius: 2.3, color: 0xf59e0b },
      wind_god_altar: { x: -6.2, z: -2.05, spawnX: -6.2, spawnZ: -0.65, radius: 2.2, color: 0x38bdf8 },
    },
    SCENE_META.walkBounds
  );
  spawns.default = [-4.0, 1.05];

  // =========================================================================
  // 阶段 4 · 创意化：5 个高潮感与原著灵魂并存的微交互（全地标光环走近显形 + 隐藏悬浮菱钻）
  // =========================================================================
  const proximityMarkers = [];
  function attachProximityFade(mk, x, z, isPortal) {
    if (!mk || !mk.group) return;
    const ringMesh = mk.group.children && mk.group.children[0];
    const gemMesh = mk.group.children && mk.group.children[1];
    // 隐藏所有悬浮半空菱钻，杜绝破坏写实氛围的浮空贴纸感
    if (gemMesh) gemMesh.visible = false;
    const ringMat = ringMesh && ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity
      ? ringMesh.material
      : null;
    const baseOp = ringMat ? ringMat.uniforms.uOpacity.value : (isPortal ? 0.30 : 0.26);
    proximityMarkers.push({
      mk,
      x,
      z,
      ringMat,
      baseOp,
      fadeStart: isPortal ? 5.6 : 4.2,
      fadeFull: isPortal ? 3.0 : 2.3,
    });
  }

  for (let i = 0; i < markers.length; i++) {
    const pPos = portals[i] || { x: markers[i].group.position.x, z: markers[i].group.position.z };
    attachProximityFade(markers[i], pPos.x, pPos.z, true);
  }

  const interactMarkers = [];
  function registerInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    interactMarkers.push(mk);
    attachProximityFade(mk, x, z, false);
  }

  registerInteractMarker(4.8, 0.65, 0xfff3b0);   // ① 圣剑索尔希里奥多（清晰避开雪丘底缘）
  registerInteractMarker(-0.8, 0.2, 0x60a5fa);   // ② 诺曼底地脉军枪
  registerInteractMarker(9.2, -1.2, 0x2563eb);   // ③ 叙拉古蜕壳冰丘
  registerInteractMarker(-9.5, 0.15, 0xf97316);  // ④ 残垣铁盾火油弩箭阵（清晰避开火盆基座）
  registerInteractMarker(14.2, 0.6, 0xc084fc);   // ⑤ 老霁的崩口铁剑彩蛋

  const interactables = [
    {
      id: 'draw_solhiriodor',
      label: '拔出圣剑「索尔希里奥多」',
      prompt: '按 [E] 握住并唤醒素白圣剑「索尔希里奥多」',
      x: 4.8,
      z: 0.4,
      radius: 2.35,
      onInteract(actCtx) {
        state.swordDrawn = !state.swordDrawn;
        if (state.swordDrawn) {
          state.swordWaveRadius = 0.1;
          actCtx.playSfx('bell');
          actCtx.playSfx('magic');
          actCtx.playSfx('crystal');
          actCtx.triggerAtmospherePulse({ color: 0xfffef0, intensity: 10.0, x: 4.8, y: 4.2, z: -1.1 });
          actCtx.notify(
            '「Sol-Heliodor——！！！」千万赫兰子民的心火顺着矿脉奔涌汇入白剑！炽白太阳光柱撕裂永夜黑云，四壁死灰魔晶矿脉由近及远逐层重燃为璀璨幽蓝极光！',
            6400
          );
        } else {
          actCtx.playSfx('chime');
          actCtx.playSfx('crystal');
          actCtx.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.0, x: 4.8, y: 2.0, z: -1.1 });
          actCtx.notify(
            '烈光缓缓收拢归鞘，「索尔希里奥多」重新斜立于白雪之中，剑锋依旧凝着一束不熄的微白晨光。',
            4400
          );
        }
      },
    },
    {
      id: 'reinforce_normandy_spear',
      label: '加固诺曼底地脉军枪·冰霜封印',
      prompt: '按 [E] 压下并加固诺曼底钉入裂口的军枪',
      x: -0.8,
      z: 0.2,
      radius: 2.3,
      onInteract(actCtx) {
        state.spearReinforced = true;
        state.spearShockTime = state.lastElapsed;
        actCtx.playSfx('crystal');
        actCtx.playSfx('thunder');
        actCtx.triggerAtmospherePulse({ color: 0x60a5fa, intensity: 8.0, x: -0.8, y: 2.2, z: -1.8 });
        actCtx.notify(
          '你双手压住剧烈震颤的铁枪狠狠往下砸深一寸！冻硬的赫兰深蓝战旗霎时定桩，银蓝星霜冲击波横扫裂口，卡住了地底失控抽离的矿脉热流——「别让老诺曼底白死！」',
          5600
        );
      },
    },
    {
      id: 'inspect_syracuse_molt',
      label: '探查古龙「叙拉古」蜕壳冰丘',
      prompt: '按 [E] 逼近探查叙拉古蜕壳炸开的暗蓝冰甲山丘',
      x: 9.2,
      z: -1.2,
      radius: 2.45,
      onInteract(actCtx) {
        state.moltResonance = 1.0;
        actCtx.playSfx('thunder');
        actCtx.playSfx('wind');
        actCtx.triggerAtmospherePulse({ color: 0x1d4ed8, intensity: 7.2, x: 9.2, y: 2.8, z: -5.2 });
        actCtx.notify(
          '倒刺冰晶巨柱发出令人牙酸的低温共振，暗蓝超低温寒雾自残壳底轰然翻涌！仿佛仍有穿透冻土的古龙低吟在耳畔回响，将方圆百步的残温瞬间抽空……',
          5400
        );
      },
    },
    {
      id: 'inspect_shield_wall',
      label: '巡视残垣铁盾与火油弩箭阵',
      prompt: '按 [E] 检视赫兰守军铁盾墙并重燃火油引火盆',
      x: -9.5,
      z: 0.15,
      radius: 2.35,
      onInteract(actCtx) {
        state.brazierLit = !state.brazierLit;
        if (state.brazierLit) {
          actCtx.playSfx('fire');
          actCtx.playSfx('wood');
          actCtx.triggerAtmospherePulse({ color: 0xff7a2f, intensity: 5.5, x: -9.6, y: 1.3, z: -0.7 });
          actCtx.notify(
            '「举盾！火油！」余烬火油盆骤然腾起暖红火光，映亮重盾上深深的龙爪与冰棱斩痕——赫兰十余名浑身带伤的守军，正是死死顶在这里才护住了身后百姓。',
            5400
          );
        } else {
          actCtx.playSfx('wind');
          actCtx.notify(
            '寒风掠过火油引火盆，火星渐敛，只余炭床深处一点倔强未灭的暗红余温。',
            3800
          );
        }
      },
    },
    {
      id: 'inspect_laoji_sword',
      label: '检视雪坑中老霁的崩口铁剑',
      prompt: '按 [E] 凝望斜扎雪堆的崩口铁剑与紫色剑穗',
      x: 14.2,
      z: 0.6,
      radius: 2.2,
      onInteract(actCtx) {
        state.laojiInspected = true;
        actCtx.playSfx('chime');
        actCtx.triggerAtmospherePulse({ color: 0xc084fc, intensity: 3.6, x: 14.2, y: 1.2, z: -1.1 });
        actCtx.notify(
          '刃面崩出数道卷口、剑身微弯，沾满黑霜与雪泥……唯独剑柄上那条灰扑扑的紫色剑穗，结扣依然稳稳系在原处。「没事，回去找个铁匠还能敲直了修一修。」',
          5200
        );
      },
    },
  ];

  // 原著彩蛋 NPC：残垣旁戒备守望的艾诺（向右内移 2.1m 脱离最左画边，与残垣交互点间距 2.52m 零重叠）
  const npcs = [
    {
      spriteId: 'aino',
      name: '艾诺',
      x: -10.5,
      z: 1.72,
      height: 2.38,
      facing: 1,
      greeting: '希尔维亚……它就在前面。把索尔希里奥多握紧，这一次，换我们把这片暗夜劈开！',
    },
  ];

  // 预分配地平线雪雾融合与昼夜调色（严禁 update 逐帧 GC）
  const cMistNight = new THREE.Color(0x7ca6d8);
  const cMistDay = new THREE.Color(0xdceeff);
  const cMistDusk = new THREE.Color(0xd8c8d8);
  const cMistSolar = new THREE.Color(0xfff0cc);
  const cRimNight = new THREE.Color(0xa4d4ff);
  const cRimSolar = new THREE.Color(0xfff0c8);

  // =========================================================================
  // 实时帧循环（严格零分配，响应昼夜/天气/闪电/地底震动与两大史诗高潮状态）
  // =========================================================================
  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.05);
    const safeEnv = env || {};
    state.lastElapsed = elapsed;
    const wind = safeEnv.windStrength || 0.4;
    const flash = safeEnv.lightningFlash || 0;
    const nightF = safeEnv.nightFactor !== undefined ? safeEnv.nightFactor : 1.0;
    const duskF = safeEnv.duskFactor || 0;
    const sunF = safeEnv.sunFactor || 0;
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -4.0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.05;

    // 1. 走近显形更新全部出口与 [E] 微交互地标光环（远离隐形、悬浮钻永久隐藏）
    for (let i = 0; i < proximityMarkers.length; i++) {
      const pm = proximityMarkers[i];
      const dist = Math.hypot(px - pm.x, pz - pm.z);
      const prox = THREE.MathUtils.clamp((pm.fadeStart - dist) / Math.max(0.2, pm.fadeStart - pm.fadeFull), 0, 1);
      const smoothProx = prox * prox * (3 - 2 * prox);
      pm.mk.group.visible = smoothProx > 0.015;
      if (pm.mk.group.visible) {
        pm.mk.update(elapsed);
        if (pm.ringMat) {
          pm.ringMat.uniforms.uOpacity.value = pm.baseOp * smoothProx;
        }
      }
    }

    // 2. 地底周期性沉闷震动（加固诺曼底军枪后震颤大幅减弱 80%）
    state.tremorClock += safeDt;
    const cyclePhase = state.tremorClock % 5.6;
    const rawPulse = cyclePhase < 1.35 ? Math.sin((cyclePhase / 1.35) * Math.PI) : 0;
    const sealDamp = 1.0 - state.spearSealAnim * 0.82;
    state.tremorStrength = rawPulse * sealDamp;

    // 3. 圣剑「索尔希里奥多」拔剑 / 归鞘平滑演进
    const targetSword = state.swordDrawn ? 1 : 0;
    state.swordAnim += (targetSword - state.swordAnim) * Math.min(1, safeDt * (state.swordDrawn ? 1.85 : 2.6));
    if (state.swordDrawn) {
      state.swordWaveRadius = Math.min(58, state.swordWaveRadius + safeDt * 18.5);
    } else {
      state.swordWaveRadius = Math.max(0, state.swordWaveRadius - safeDt * 24.0);
    }
    const sa = state.swordAnim;

    // 同步前景雪原后沿雪雾色彩、冰霜微闪与边缘月辉天光（与远景银蓝极光雪谷无缝融合！）
    tmpColA.copy(cMistDay);
    if (duskF > 0.01) tmpColA.lerp(cMistDusk, duskF * 0.75);
    if (nightF > 0.01) tmpColA.lerp(cMistNight, nightF * (0.85 - sa * 0.45));
    if (sa > 0.01) tmpColA.lerp(cMistSolar, sa * 0.36);
    groundHorizonUniforms.uHorizonMistColor.value.copy(tmpColA);
    groundMat.emissiveIntensity = 0.28 + nightF * 0.10 + sa * 0.14 + flash * 0.12;

    frostSheenMat.uniforms.uTime.value = elapsed;
    frostSheenMat.uniforms.uSparkle.value = 0.34 + sunF * 0.22 + nightF * 0.12 + sa * 0.36 + flash * 0.3;
    frostSheenMat.uniforms.uSolarWarm.value = Math.min(1, sa * 0.9 + duskF * 0.45);
    basinRimDirLight.color.copy(cRimNight).lerp(cRimSolar, sa * 0.65 + duskF * 0.30);
    basinRimDirLight.intensity = 1.36 + sa * 0.55 + sunF * 0.24;

    // 圣剑悬浮回正、由白→淡金→炽白烈日燃亮
    swordPivot.position.y = 0.72 + sa * 1.18 + Math.sin(elapsed * (2.2 + sa * 2.5)) * (0.04 + sa * 0.10);
    swordPivot.rotation.z = 0.24 * (1 - sa);
    swordPivot.rotation.x = 0.08 * (1 - sa);
    swordPivot.rotation.y = -0.18 * (1 - sa) + sa * Math.sin(elapsed * 0.8) * 0.14;

    // 剑身阶段色：先泛淡金，随即转为刺眼白热烈日
    if (sa < 0.45) {
      tmpColA.copy(bladeDormantCol).lerp(bladeGoldCol, sa / 0.45);
    } else {
      tmpColA.copy(bladeGoldCol).lerp(bladeSolarCol, (sa - 0.45) / 0.55);
    }
    bladeMat.emissive.copy(tmpColA);
    bladeMat.emissiveIntensity = 0.72 + sa * 5.2 + Math.sin(elapsed * 7.5) * 0.18 * sa;
    sunGoldMat.emissiveIntensity = 0.40 + sa * 3.2;

    // 护手空灵星象光轮（待机清淡微光，拔剑后盛放为神圣烈日华轮）
    sunEmblemDisc.rotation.z = elapsed * (0.24 + sa * 1.65);
    const embScale = 0.72 + sa * 1.55 + Math.sin(elapsed * 3.6) * 0.04;
    sunEmblemDisc.scale.set(embScale, embScale, 1);
    sunEmblemMat.opacity = 0.14 + sa * 0.72;

    swordGlowMat.opacity = 0.36 + sa * 0.58;
    swordGlowSprite.scale.set(2.6 + sa * 4.8, 3.6 + sa * 5.8, 1);

    // 直贯厚云的 3 层实体太阳白光天柱
    const beamPulse = 0.92 + 0.08 * Math.sin(elapsed * 9.0);
    solarCoreBeamMat.opacity = sa * sa * 0.82 * beamPulse;
    solarCoreBeam.scale.set(0.35 + sa * 0.85, 1, 0.35 + sa * 0.85);
    solarShaftInner.setState(0xfffef4, sa * 0.52 * beamPulse, elapsed * 1.8);
    solarShaftOuter.setState(0xfde68a, sa * 0.32 * beamPulse, elapsed * 1.2);

    groundSolarRing.rotation.z = -elapsed * 0.55;
    groundSolarRingMat.opacity = sa * 0.72 * beamPulse;
    const grScale = 0.6 + sa * 0.85;
    groundSolarRing.scale.set(grScale, grScale, 1);

    // 炽热白金气浪波纹沿天柱向上及向外层层荡开
    for (let i = 0; i < solarShockRings.length; i++) {
      const sr = solarShockRings[i];
      const p = (elapsed * 0.52 + sr.phase) % 1.0;
      const sc = 0.55 + p * 2.85;
      sr.mesh.scale.set(sc, sc, 1);
      sr.mesh.position.y = 1.2 + p * 9.8;
      sr.mat.opacity = sa * Math.sin(p * Math.PI) * 0.68;
    }

    swordPointLight.intensity = 2.2 + sa * 11.5 * beamPulse;
    swordSkyLight.intensity = sa * 8.5 * beamPulse;
    pureSnowMat.emissive.setHex(sa > 0.2 ? 0x4b3f24 : 0x26416a);
    pureSnowMat.emissiveIntensity = 0.24 + sa * 0.32;

    // 4. 34 组四壁魔晶矿脉波次重燃（由近及远：死灰 → 赫兰心火淡金瞬闪 → 璀璨幽蓝极光！）
    let litCountNorm = 0;
    for (let i = 0; i < cliffCrystalNodes.length; i++) {
      const node = cliffCrystalNodes[i];
      const waveDelta = state.swordWaveRadius - node.distFromSword;
      const targetLit = (state.swordDrawn && waveDelta > 0) ? Math.min(1, waveDelta / 5.5) : 0;
      node.lit += (targetLit - node.lit) * Math.min(1, safeDt * 3.8);
      litCountNorm += node.lit;

      // 波峰路过瞬间的炽白金心火闪亮
      const goldFlash = state.swordDrawn ? Math.exp(-Math.pow((waveDelta - 1.5) * 0.28, 2)) : 0;
      const auroraWave = 0.5 + 0.5 * Math.sin(elapsed * 2.1 + node.phase);

      tmpColB.copy(auroraCyanCol).lerp(auroraDeepCol, auroraWave);
      tmpColC.copy(deadCrystalCol).lerp(tmpColB, node.lit).lerp(surgeGoldCol, goldFlash * 0.72);
      node.mat.color.copy(tmpColC);

      tmpColC.copy(node.baseEmissive).lerp(tmpColB, node.lit).lerp(surgeGoldCol, goldFlash * 0.85);
      node.mat.emissive.copy(tmpColC);
      // 保留低饱和幽蓝/深紫基础自发光（emissiveIntensity >= 0.42），彻底消除崖壁死黑！
      node.mat.emissiveIntensity = 0.42 + auroraWave * 0.14 + node.lit * (1.75 + auroraWave * 0.65) + goldFlash * 2.4 + flash * 0.6;
    }
    const avgLit = litCountNorm / Math.max(1, cliffCrystalNodes.length);
    auroraFillLight.intensity = 2.1 + avgLit * 5.8 + flash * 2.0;

    // 天穹黑云裂开 + 极光垂幕显现 + 冰原地脉网络 Shader 同步
    stormCloudMat.uniforms.uTime.value = elapsed;
    stormCloudMat.uniforms.uSplit.value = sa;
    stormCloudMat.uniforms.uLightning.value = flash;
    stormCloudMat.uniforms.uNightFactor.value = nightF;

    auroraMat.uniforms.uTime.value = elapsed;
    auroraMat.uniforms.uIntensity.value = 0.24 + avgLit * 0.68;

    leyWebMat.uniforms.uTime.value = elapsed;
    leyWebMat.uniforms.uWaveRadius.value = state.swordWaveRadius;
    leyWebMat.uniforms.uSwordActive.value = sa;
    leyWebMat.uniforms.uSealed.value = state.spearSealAnim;

    // 5. 诺曼底地脉军枪与冻硬深蓝战旗的高频震颤 & 冰霜封印演出
    const targetSeal = state.spearReinforced ? 1 : 0;
    state.spearSealAnim += (targetSeal - state.spearSealAnim) * Math.min(1, safeDt * 3.2);
    const sl = state.spearSealAnim;

    // 加固后军枪重重下沉定桩 0.34m，震颤大幅减缓
    const jitter = state.tremorStrength * 0.036;
    spearPivot.position.y = -sl * 0.34;
    spearPivot.rotation.z = -0.18 + Math.sin(elapsed * 46.0) * jitter;
    spearPivot.rotation.x = 0.08 + Math.cos(elapsed * 39.0) * jitter * 0.7;
    // 冻硬的深蓝战旗像铁片般高频冷颤（而不是柔顺飘扬）
    bannerMesh.rotation.y = -0.22 + Math.sin(elapsed * 34.0) * (0.014 + state.tremorStrength * 0.048);
    spearBladeMat.emissiveIntensity = 0.18 + sl * 1.45 + state.tremorStrength * 0.4;

    sealRingInner.rotation.z = elapsed * 0.9;
    sealRingOuter.rotation.z = -elapsed * 0.55;
    sealRingMat.opacity = sl * (0.58 + 0.18 * Math.sin(elapsed * 3.4));
    sealPillar.setState(0x7dd3fc, sl * 0.28, elapsed * 1.5);
    bannerMat.emissive.setHex(sl > 0.35 ? 0x2563eb : 0x0c2448);
    bannerMat.emissiveIntensity = 0.22 + sl * 0.62;
    sealRuneMat.opacity = sl * (0.72 + 0.22 * Math.sin(elapsed * 4.2));
    for (let i = 0; i < sealRunes.length; i++) {
      const rn = sealRunes[i];
      const a = rn.angle + elapsed * 1.15;
      rn.mesh.position.set(0.15 + Math.cos(a) * 1.28, rn.yOff + Math.sin(elapsed * 2.6 + i) * 0.16, Math.sin(a) * 0.96);
      rn.mesh.rotation.y = -a;
    }
    riftLight.intensity = 1.4 + state.tremorStrength * 2.2 + sl * 2.8;
    riftLight.color.setHex(sl > 0.4 ? 0x7dd3fc : 0x2563eb);

    leyRiftMat.uniforms.uTime.value = elapsed;
    leyRiftMat.uniforms.uSealed.value = sl;
    leyRiftMat.uniforms.uTremor.value = state.tremorStrength;
    leyRiftMat.uniforms.uSolar.value = sa;

    // 扩散星霜冲击波环
    const shockAge = elapsed - state.spearShockTime;
    for (let i = 0; i < frostShockwaves.length; i++) {
      const sw = frostShockwaves[i];
      const t = shockAge - sw.delay;
      if (t > 0 && t < 1.8) {
        const p = t / 1.8;
        const sc = 1.0 + p * 8.5;
        sw.mesh.scale.set(sc, sc, 1);
        sw.mat.opacity = (1.0 - p) * (1.0 - p) * 0.85;
      } else {
        sw.mat.opacity = 0;
      }
    }

    // 6. 古龙「叙拉古」蜕壳冰甲山丘共振与暗蓝寒雾滚涌
    state.moltResonance = Math.max(0, state.moltResonance - safeDt * 0.36);
    const mr = state.moltResonance;
    const corePulse = 0.5 + 0.5 * Math.sin(elapsed * (2.6 + mr * 8.0));
    const coreSuppress = 1.0 - sa * 0.55; // 圣剑拔出后，冰核余芒被炽光压制
    iceCore.rotation.y = elapsed * (0.7 + mr * 3.5);
    iceCore.scale.setScalar((0.88 + corePulse * 0.2 + mr * 0.35) * (0.75 + coreSuppress * 0.25));
    iceCoreMat.opacity = (0.52 + corePulse * 0.35 + mr * 0.3) * coreSuppress;
    iceCoreHaloMat.opacity = (0.48 + corePulse * 0.28 + mr * 0.4) * coreSuppress;
    dragonLight.intensity = (2.2 + corePulse * 1.2 + mr * 5.8) * coreSuppress;

    dragonMistMat.uniforms.uTime.value = elapsed;
    dragonMistMat.uniforms.uSurge.value = mr;

    for (let i = 0; i < barbSpikes.length; i++) {
      const b = barbSpikes[i];
      const vib = mr * 0.085 * Math.sin(elapsed * 32.0 + b.phase);
      b.mesh.rotation.x = b.baseRotX + vib;
      b.mesh.rotation.z = b.baseRotZ - vib;
    }
    for (let i = 0; i < shellPieces.length; i++) {
      const sh = shellPieces[i];
      const shVib = mr * 0.06 * Math.sin(elapsed * 26.0 + i * 1.4);
      sh.mesh.position.y = sh.basePos.y + shVib;
    }
    for (let i = 0; i < coldMistSprites.length; i++) {
      const cm = coldMistSprites[i];
      const a = cm.ang + elapsed * cm.speed * (1 + mr * 2.8);
      const r = cm.rad + mr * 1.4;
      cm.sp.position.x = Math.cos(a) * r;
      cm.sp.position.z = Math.sin(a) * r * 0.72 + 0.6;
      cm.sp.position.y = cm.baseY + Math.sin(elapsed * 1.8 + i) * 0.22;
      cm.mat.opacity = (0.18 + mr * 0.36) * coreSuppress;
    }

    // 7. 残垣引火盆、东侧矿灯、风崖石环、紫色剑穗微动
    const targetBraz = state.brazierLit ? 1 : 0;
    state.brazierGlow += (targetBraz - state.brazierGlow) * Math.min(1, safeDt * 3.5);
    const bg = state.brazierGlow;
    const flFlick = 0.88 + 0.14 * Math.sin(elapsed * 14.0);
    for (let i = 0; i < brazierFlames.length; i++) {
      const f = brazierFlames[i];
      f.mat.opacity = bg * 0.88;
      f.mesh.scale.set(
        0.9 + 0.15 * Math.sin(elapsed * 11.0 + i),
        (0.78 + 0.32 * Math.sin(elapsed * 15.0 + i * 1.7)) * Math.max(0.01, bg),
        0.9
      );
    }
    for (let i = 0; i < boltEmissiveMats.length; i++) {
      boltEmissiveMats[i].emissiveIntensity = 0.12 + bg * 1.35 * flFlick;
    }
    coalMat.emissiveIntensity = 0.24 + bg * 2.6 * flFlick;
    brazierLight.intensity = 0.25 + bg * 4.4 * flFlick;

    // 东侧坑口暖黄孤灯摇晃
    mineLanternPivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 1.5)) * (0.08 + wind * 0.08);
    mineLanternPivot.rotation.x = Math.cos(elapsed * 1.4) * 0.05;
    const lampFlick = 0.92 + 0.08 * Math.sin(elapsed * 8.4);
    mineLampLight.intensity = (2.1 + nightF * 1.2) * lampFlick;
    lanternHaloMat.opacity = (0.58 + nightF * 0.25) * lampFlick;

    // 后方极北寒铁风神星仪、右侧紫色剑穗、中央安魂石环锻铁风灯与战后旗杆轻晃（零 GC）
    windOuterIronRing.rotation.y = elapsed * 0.45;
    windWayRing.rotation.z = elapsed * 1.1;
    windWayRing.rotation.y = -elapsed * 0.7;
    windCoreCrystal.rotation.y = elapsed * 1.4;
    windCoreCrystal.position.y = 3.05 + Math.sin(elapsed * 2.2) * 0.08;
    purpleTassel.rotation.z = 0.48 + Math.sin(elapsed * (2.6 + wind * 2.2)) * 0.14;

    for (let i = 0; i < stormLanterns.length; i++) {
      const sln = stormLanterns[i];
      const swayAmp = 0.055 + wind * 0.085 + state.tremorStrength * 0.04;
      sln.pivot.rotation.z = Math.sin(elapsed * (1.9 + wind * 1.3) + sln.phase) * swayAmp;
      sln.pivot.rotation.x = Math.cos(elapsed * 1.45 + sln.phase) * swayAmp * 0.65;
      const flick = 0.90 + 0.12 * Math.sin(elapsed * 9.5 + sln.phase);
      sln.glassMat.emissiveIntensity = (1.95 + nightF * 0.65 + sa * 0.55) * flick;
      sln.haloMat.opacity = Math.min(0.88, (0.44 + nightF * 0.22 + sa * 0.18) * flick);
    }
    for (let i = 0; i < battlePennants.length; i++) {
      const bp = battlePennants[i];
      bp.mesh.rotation.y = bp.baseRotY + Math.sin(elapsed * (24.0 + wind * 10.0) + bp.phase) * (0.018 + wind * 0.032 + state.tremorStrength * 0.03);
    }

    // 8. 粒子更新（零新对象分配）
    // 8A. 崖壁簌簌坠冰 & 战旗抖落霜屑
    const icePosAttr = iceFallGeo.attributes.position;
    const fallBoost = 1.0 + state.tremorStrength * 2.4;
    for (let i = 0; i < iceFallCount; i++) {
      let y = icePosAttr.getY(i) - iceFallVel[i] * fallBoost * safeDt;
      if (y < 0.05) {
        y = i < 24 ? (2.2 + (i % 5) * 0.45) : (5.0 + (i % 9) * 1.1);
      }
      icePosAttr.setY(i, y);
    }
    icePosAttr.needsUpdate = true;
    iceFallMat.opacity = 0.35 + state.tremorStrength * 0.55;

    // 8B. 圣剑升腾白金炽光星屑 & 蒸腾白汽
    const spPosAttr = sparkGeo.attributes.position;
    for (let i = 0; i < sparkCount; i++) {
      const sm = sparkMeta[i];
      sm.y += sm.speed * (0.45 + sa * 2.6) * safeDt;
      if (sm.y > 16.5) sm.y = 0.15;
      const ang = sm.a + elapsed * (0.45 + sa * 1.1);
      const r = sm.rad * (0.45 + (1 - sa) * 0.55 + Math.sin(sm.y * 0.5) * 0.15);
      spPosAttr.setXYZ(i, 4.8 + Math.cos(ang) * r, sm.y, -1.1 + Math.sin(ang) * r);
    }
    spPosAttr.needsUpdate = true;
    sparkMat.opacity = 0.18 + sa * 0.78;
    sparkMat.size = 0.34 + sa * 0.32;

    // 8C. 火油引火盆火星
    emberMat.opacity = bg * 0.85;
    if (bg > 0.02) {
      const emPosAttr = emberGeo.attributes.position;
      for (let i = 0; i < emberCount; i++) {
        let ey = emPosAttr.getY(i) + emberSpd[i] * safeDt;
        if (ey > 3.4) ey = 0.65;
        const ex = -9.65 + Math.sin(elapsed * 3.0 + i * 1.3) * 0.34;
        emPosAttr.setXY(i, ex, ey);
      }
      emPosAttr.needsUpdate = true;
    }

    // 8D. 千万赫兰子民心火祈愿汇流粒子（向「索尔希里奥多」剑身弧线汇聚）
    prayerMat.opacity = sa * 0.88;
    if (sa > 0.02) {
      const prPosAttr = prayerGeo.attributes.position;
      const targetY = 1.85 + sa * 1.1;
      for (let i = 0; i < prayerCount; i++) {
        const pm = prayerMeta[i];
        pm.progress = (pm.progress + pm.speed * safeDt * (0.7 + sa * 0.9)) % 1.0;
        const t = pm.progress;
        const ease = t * t;
        const px = pm.sx + (4.8 - pm.sx) * ease;
        const py = pm.sy + (targetY - pm.sy) * ease + Math.sin(t * Math.PI) * 1.45;
        const pz = pm.sz + (-1.1 - pm.sz) * ease;
        prPosAttr.setXYZ(i, px, py, pz);
      }
      prPosAttr.needsUpdate = true;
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
global.__WORLD3D_SCENES__["requiem_basin"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["requiem_basin"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/requiem_basin/far.js
 * 终章 · 安魂之地（requiem_basin）— 远景全景精修层（R1 + R7）
 *
 * 主题意象：初雪放晴银蓝晨曦雪谷全景、暖金破冰高空云带、柔和银蓝雪谷层峦与天际微光星尘。
 * 规范约束：
 *   - 零 import 语句；通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载手绘全景弧幕 assets/world3d/backdrops/requiem_basin_far.webp（fallbackType: 'snow'）
 *   - 可逆掩隐挡在弧幕前方的非 Cone 纯色远山墙（innerAlpineRidge / outerAlpineRidge）及旧版圆锥远山，
 *     可逆隐藏失去崖壁依托的高位悬空晶簇、暗黑炭灰厚云平面并同步读取其 uSplit 响应圣剑破晓演出
 *     （dispose() 100% 完整复原，绝不误伤安魂石坛、残柱、石碑、圣剑、地脉军枪、低位矿晶与可走冰原地面）
 *   - 零新增 PointLight；绝不将共享 worldTex 贴图塞入 tracker.tex()；update 热循环零每帧 GC
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 确保多层雪谷山脊、晨曦光幕与高空云带在任意相机横移下永不穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.22, Math.min(1.22, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制明亮通透的银蓝 / 暖金初晴雪谷柔雾山脊贴图（中央豁口自然留白托举远谷晨曦全景）
 */
function createSnowValleyRidgeTex(THREE, tracker, {
  seed = 901,
  peaks = [],
  baseYRatio = 0.64,
  ridgeAmp = 0.24,
  valleyDipU = 0.54,
  valleyDipDepth = 0.22,
  ridgeColor = '#7ea6d8',
  snowCrestColor = '#f4f9ff',
  goldRimColor = '#fde68a',
  mistColor = '#d6e9fc',
  mistOpacity = 0.72,
  goldRimAlpha = 0.42,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + seed * 0.29) * 0.22 +
      Math.sin(u * Math.PI * 7.0 + seed * 0.87) * 0.12 +
      Math.cos(u * Math.PI * 15.0 + seed * 1.63) * 0.05;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }

    // 中央雪谷天然低矮山口豁口，让主视野远景破冰霞光壮阔舒展
    const dipDu = (u - valleyDipU) / 0.22;
    elev -= valleyDipDepth * Math.exp(-dipDu * dipDu * 2.4);

    const y = h * (baseYRatio - Math.max(-0.22, Math.min(0.46, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.14, Math.min(h * 0.88, y));
  }

  // 1. 山体雪雾渐变填充（上部银蓝覆雪，下部轻盈化入晨雾）
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.18, 0, h);
  bodyGrad.addColorStop(0.0, snowCrestColor);
  bodyGrad.addColorStop(0.24, ridgeColor);
  bodyGrad.addColorStop(0.72, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(214, 233, 252, 0.0)');
  ctx.globalAlpha = 0.60;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 向阳雪脊银白高光带 + 破冰暖金晨光镶边
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x] + 1.5);
    else ctx.lineTo(x, ridgeYs[x] + 1.5);
  }
  ctx.strokeStyle = snowCrestColor;
  ctx.globalAlpha = 0.54;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
  rimGrad.addColorStop(0.0, 'rgba(214, 238, 255, 0.25)');
  rimGrad.addColorStop(0.38, goldRimColor);
  rimGrad.addColorStop(0.62, '#fff4cc');
  rimGrad.addColorStop(1.0, 'rgba(214, 238, 255, 0.25)');
  ctx.strokeStyle = rimGrad;
  ctx.globalAlpha = goldRimAlpha;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.restore();

  // 3. 谷底漂浮的柔软银蓝融雪晨雾团
  for (let i = 0; i < 30; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.30);
    const rx = 74 + rng() * 155;
    const ry = 16 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(214, 233, 252, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.18);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. 四周柔和羽化遮罩（零矩形硬边）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.10, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.90, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.12, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.84, 'rgba(255,255,255,1)');
  maskY.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskY;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制无缝水平循环的初晴高空暖金透光云带贴图
 */
function createDawnCloudBandTex(THREE, tracker, seed = 937) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusterCount = 12;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 52;
    const baseCy = h * (0.34 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 38,
        rx: 46 + rng() * 84,
        ry: 14 + rng() * 24,
        alpha: 0.16 + rng() * 0.24,
        warm: 0.45 + rng() * 0.55,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 雪白冰蓝透光云顶
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.18);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 253, 248, ${(p.alpha * 1.1).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(218, 238, 255, ${(p.alpha * 0.62).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(218, 238, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 破冰晨曦暖金受光云腹
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.30);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.94));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.94);
      gRim.addColorStop(0.0, `rgba(254, 236, 178, ${(p.alpha * p.warm * 0.85).toFixed(3)})`);
      gRim.addColorStop(0.58, `rgba(253, 214, 152, ${(p.alpha * p.warm * 0.38).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(253, 214, 152, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.94, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.20, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.80, 'rgba(255,255,255,1)');
  vMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建远谷天际极光/破晓光幕（默认夜雪为清透银蓝极光微芒，昼/黄昏或拔出圣剑 swordSplit>0 时绽放暖金晨曦！）
 */
function createDawnHorizonVeil(THREE, tracker, arcCenterZ) {
  const zPos = -36.6;
  const geo = createConcentricArcGeo(THREE, tracker, 96, 22, arcCenterZ - zPos, 36, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.18 },
      uWarmMix: { value: 0.05 },
      uSwordSplit: { value: 0 },
      uWarmCol: { value: new THREE.Color(0xfde68a) },
      uSilverCol: { value: new THREE.Color(0x9ad4fc) },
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
      uniform float uWarmMix;
      uniform float uSwordSplit;
      uniform vec3 uWarmCol;
      uniform vec3 uSilverCol;
      varying vec2 vUv;
      void main() {
        // 偏右雪谷山口核心（u≈0.61，精准对齐 requiem_basin_far.webp 山口朝阳）
        float cx = 0.61 + sin(uTime * 0.14) * 0.015;
        float dx = (vUv.x - cx) * 2.1;
        float dy = (vUv.y - 0.34) * 2.3;
        float sunGlow = exp(-(dx * dx * 1.4 + dy * dy * 2.8));

        // 轻缓斜射光束（夜雪呈冷银极光丝幕，破晓/拔剑呈暖金霞光射线）
        float angle = (vUv.x - cx) * 9.0 + (vUv.y - 0.25) * 2.2;
        float rays = 0.62 + 0.38 * sin(angle * 3.0 + uTime * 0.28) * cos(angle * 1.7 - uTime * 0.20);
        float horizonBand = exp(-pow((vUv.y - 0.28) * 3.8, 2.0));

        float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float vertFade = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.72, vUv.y);

        float warmT = clamp((sunGlow * 0.85 + 0.15) * uWarmMix + uSwordSplit * 0.55, 0.0, 1.0);
        vec3 col = mix(uSilverCol, uWarmCol, warmT);
        col += vec3(1.0, 0.98, 0.90) * sunGlow * uSwordSplit * 0.65;

        float strength = (sunGlow * (0.45 + 0.55 * uWarmMix) * (0.68 + rays * 0.32) + horizonBand * 0.34) * (1.0 + uSwordSplit * 0.85);
        float alpha = clamp(strength * sideFade * vertFade * uIntensity, 0.0, 0.88);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 8.2, zPos);
  mesh.renderOrder = -8;
  return { mesh, material: mat };
}

/**
 * 构建同心下缘大气雾融合幕（将冻土冰原后沿无缝化入远方冰湖雪谷全景与 scene.fog 雾色）
 */
function createHorizonFogVeil(THREE, tracker, arcCenterZ) {
  const zPos = -36.9;
  const geo = createConcentricArcGeo(THREE, tracker, 100, 14.5, arcCenterZ - zPos, 36, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uFogColor: { value: new THREE.Color(0x7ca6d8) },
      uWarmColor: { value: new THREE.Color(0xfde68a) },
      uOpacity: { value: 0.38 },
      uWarmMix: { value: 0.06 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFogColor;
      uniform vec3 uWarmColor;
      uniform float uOpacity;
      uniform float uWarmMix;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        float bottomRise = smoothstep(0.0, 0.14, vUv.y);
        float vertical = exp(-pow(max(0.0, vUv.y - 0.14) * 2.45, 1.6)) * bottomRise;
        float sunZone = exp(-pow((vUv.x - 0.61) / 0.24, 2.0));
        vec3 col = mix(uFogColor, uWarmColor, sunZone * uWarmMix * (0.35 + 0.65 * vUv.y));
        float alpha = clamp(vertical * sideFade * uOpacity, 0.0, 0.72);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 1.4, zPos);
  mesh.renderOrder = -9;
  return { mesh, material: mat };
}

/**
 * 构建前推羽化高山雪雾地平线过渡带（跨越 z = -17..-25, y = -0.2..3.6，彻底消弭地面后沿桌边感，
 * 将前景雪原无缝融接进 requiem_basin_far.webp 明亮冰湖近岸！）
 */
function createForwardAlpineMistBand(THREE, tracker, {
  arcCenterZ,
  zPos = -18.8,
  yPos = 1.65,
  width = 76,
  height = 4.2,
  baseOpacity = 0.56,
  seed = 1.7,
  renderOrder = -4,
} = {}) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, arcCenterZ - zPos, 40, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x7ca6d8) },
      uCrestColor: { value: new THREE.Color(0xcce4fa) },
      uWarmColor: { value: new THREE.Color(0xfff0c6) },
      uWarmMix: { value: 0.04 },
      uOpacity: { value: baseOpacity },
      uSeed: { value: seed },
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
      uniform vec3 uMistColor;
      uniform vec3 uCrestColor;
      uniform vec3 uWarmColor;
      uniform float uWarmMix;
      uniform float uOpacity;
      uniform float uSeed;
      varying vec2 vUv;

      void main() {
        float drift1 = sin(vUv.x * 13.0 + uTime * 0.16 + uSeed) * 0.5 + 0.5;
        float drift2 = cos(vUv.x * 27.0 - uTime * 0.22 + uSeed * 2.1) * 0.5 + 0.5;
        float wisp = 0.72 + 0.28 * (drift1 * 0.62 + drift2 * 0.38);

        // 底部平滑起雾遮蔽接缝，中部浓润羽化，上部轻柔散入冰湖与雪峰视野
        float botFeather = smoothstep(0.0, 0.24, vUv.y);
        float topFeather = exp(-pow(max(0.0, vUv.y - 0.28) * 2.35, 1.75));
        float sideFeather = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

        // 中央冰湖豁口处略减高雾，让湖面清澈倒影自然呼吸
        float centerDip = 1.0 - 0.20 * exp(-pow((vUv.x - 0.52) / 0.24, 2.0)) * smoothstep(0.32, 0.85, vUv.y);
        float sunZone = exp(-pow((vUv.x - 0.60) / 0.26, 2.0));

        vec3 col = mix(uMistColor, uCrestColor, smoothstep(0.10, 0.72, vUv.y) * 0.62 + drift1 * 0.18);
        col = mix(col, uWarmColor, sunZone * uWarmMix * (0.45 + 0.55 * vUv.y));

        float alpha = clamp(botFeather * topFeather * sideFeather * centerDip * wisp * uOpacity, 0.0, 0.78);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, yPos, zPos);
  mesh.renderOrder = renderOrder;
  return { mesh, material: mat, baseOpacity };
}

/**
 * 构建雕塑起伏低矮冰川雪堤脊（跨越 z = -15..-23，以有机三维雪丘折线彻底打破平直地平线边缘！）
 */
function createUndulatingSnowBerm(THREE, tracker, {
  width = 68,
  depth = 5.4,
  zCenter = -17.6,
  maxWingHeight = 2.4,
  centerHeight = 0.55,
  seed = 19,
  uSegs = 72,
  vSegs = 10,
} = {}) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const count = cols * rows;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 front snow skirt .. 0.48 crest .. 1.0 back slope into lake mist
    const profile = v <= 0.48
      ? Math.pow(v / 0.48, 1.05)
      : Math.pow(1.0 - (v - 0.48) / 0.52, 1.35);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const x = (u - 0.5) * width;
      const edgeTaper = Math.sin(u * Math.PI);
      const wingFactor = Math.min(1, Math.pow(Math.abs(u - 0.52) / 0.38, 1.65));

      const waveZ =
        Math.sin(u * Math.PI * 5.0 + seed) * 1.35 +
        Math.cos(u * Math.PI * 11.0 - seed * 0.7) * 0.62;
      const z = zCenter + (v - 0.5) * depth + waveZ * Math.sin(v * Math.PI);

      const ridgeNoise =
        0.55 +
        0.26 * Math.sin(u * Math.PI * 7.0 + seed * 1.1) +
        0.16 * Math.cos(u * Math.PI * 15.0 - seed * 0.6) +
        0.08 * Math.sin(u * Math.PI * 29.0 + seed * 2.0);
      const targetH = (centerHeight + (maxWingHeight - centerHeight) * wingFactor) * Math.max(0.28, ridgeNoise) * Math.pow(edgeTaper, 0.35);
      const y = -0.18 + targetH * profile;

      const idx = iv * cols + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;

      // 雪堤顶点着色：底层柔和冷蓝冰影 → 迎光面雪瓷白脊
      const crest = Math.max(0, Math.min(1, profile * 0.92 + (1.0 - v) * 0.14));
      colors[idx * 3] = 0.58 + crest * 0.36;
      colors[idx * 3 + 1] = 0.72 + crest * 0.25;
      colors[idx * 3 + 2] = 0.88 + crest * 0.12;
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0xe6f2ff,
    emissive: new THREE.Color(0x3a6194),
    emissiveIntensity: 0.42,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { mesh, material: mat };
}

/**
 * 构建远谷破冰霞光天际微粒（GLSL Shader Points：升腾的暖金、雪瓷白与冰青钻石星尘）
 */
function createFarHorizonMotes(THREE, tracker, rng) {
  const total = 180;
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cGold = new THREE.Color(0xfde68a);
  const cPearl = new THREE.Color(0xf8fbff);
  const cIce = new THREE.Color(0xbae6fd);
  const cWarmPeach = new THREE.Color(0xffdfa8);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < total; i++) {
    // 沿整片雪谷宽阔地平线与山口高空自然分布（中央山口密度略高）
    const centered = i < 72;
    const x = centered
      ? (3.0 + (rng() - 0.5) * 28.0)
      : ((rng() - 0.5) * 68.0);
    const y = 1.6 + rng() * 14.5;
    const z = -23.5 - rng() * 10.5;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const pick = rng();
    if (pick < 0.40) tmpCol.copy(cGold);
    else if (pick < 0.68) tmpCol.copy(cIce);
    else if (pick < 0.88) tmpCol.copy(cPearl);
    else tmpCol.copy(cWarmPeach);

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;

    sizes[i] = 6.5 + rng() * 11.5;
    phases[i] = rng() * Math.PI * 2;
    speeds[i] = 0.85 + rng() * 1.9;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.78 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vec3 p = position;
        // 缓慢向上轻盈飘升并循环，如初晴雪谷融冰光尘
        float rise = mod(uTime * (0.28 + aSpeed * 0.14) + aPhase * 2.1, 13.5);
        p.y = 1.6 + mod(position.y - 1.6 + rise, 14.5);
        p.x += sin(uTime * 0.42 + aPhase) * 0.65;

        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = cos(uTime * (aSpeed * 0.53) + aPhase * 1.7);
        vTwinkle = 0.56 + 0.30 * w1 + 0.14 * w2;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(12.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (40.0 / dist) * (0.9 + 0.16 * vTwinkle), 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 24.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.48;
        float flare = (exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 7.0) +
                       exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 7.0)) * 0.24;
        float alpha = clamp((core + halo + flare) * vTwinkle * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), core * 0.52);
        gl_FragColor = vec4(col * (0.95 + core * 0.38), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 安魂之地远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'requiem_basin_far_layer';
  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆清理遮挡全景弧幕的非 Cone 纯色远山墙与暗炭云板（dispose 100% 复原）
   *    - 精准掩隐 innerAlpineRidge / outerAlpineRidge（vertexColors BufferGeometry 环盆地远山墙）
   *      及兼容旧版双圆锥远山，彻底释放初晴冰湖与破晓雪谷全景视野
   *    - 仅掩隐失去山体依托的高位/中央悬空崖壁魔晶簇，保留全部贴地低位魔晶、两翼岩壁、
   *      安魂石坛、7 根残缺凹槽断柱、4 座浮雕石碑、锻铁风灯、圣剑、军枪与可走冰原地面
   *    - 可逆掩隐暗灰压顶的旧风暴云板，同时读取其 uSplit 联动圣剑拔剑破晓爆发！
   * ========================================================================== */
  const restoredVisibility = [];
  const restoredScales = [];
  const seenHidden = new Set();
  const hideObj = (obj) => {
    if (!obj || seenHidden.has(obj)) return;
    seenHidden.add(obj);
    restoredVisibility.push({ obj, prevVisible: obj.visible });
    obj.visible = false;
  };
  let stormSplitUniform = null;

  if (built && built.group && Array.isArray(built.group.children)) {
    try {
      built.group.updateMatrixWorld(true);
    } catch (_) {}

    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;
      if (obj.userData && obj.userData.keepInFarLayer) continue;

      // (a0) 精准识别非 Cone 纯色远山墙 innerAlpineRidge / outerAlpineRidge
      //      严格避开可走雪原地面 ground（已标 keepInFarLayer 且无 vertexColors）与所有中近景地标 Group
      if (
        obj.isMesh &&
        !obj.isPoints &&
        !obj.isInstancedMesh &&
        obj.material &&
        obj.material.vertexColors &&
        obj.geometry &&
        (obj.geometry.type === 'BufferGeometry' || obj.geometry.type === 'PlaneGeometry')
      ) {
        if (!obj.geometry.boundingBox && typeof obj.geometry.computeBoundingBox === 'function') {
          try { obj.geometry.computeBoundingBox(); } catch (_) {}
        }
        const bb = obj.geometry.boundingBox;
        const isAlpineWall = bb
          ? (bb.min.z <= -8.0 && (bb.max.x - bb.min.x) >= 30.0 && (bb.max.y - bb.min.y) >= 6.0)
          : !!(obj.geometry.attributes && obj.geometry.attributes.color);
        if (isAlpineWall) {
          hideObj(obj);
          continue;
        }
      }

      // (a1) 兼容旧版 addCliffPeak 创建的双圆锥雪山 Group（y === -0.4, 2 个 ConeGeometry 子件）
      if (
        obj.isGroup &&
        obj.position &&
        Math.abs(obj.position.y - (-0.4)) < 0.05 &&
        Array.isArray(obj.children) &&
        obj.children.length === 2 &&
        obj.children[0] &&
        obj.children[0].geometry &&
        obj.children[0].geometry.type === 'ConeGeometry'
      ) {
        const radius = obj.children[0].geometry.parameters
          ? obj.children[0].geometry.parameters.radius
          : 0;
        if (obj.position.z <= -17.5 && radius >= 8.5) {
          hideObj(obj);
          continue;
        }
        if (obj.position.z <= -12.5 && Math.abs(obj.position.x) <= 9.5 && radius >= 5.5) {
          restoredScales.push({ obj, prevY: obj.scale.y });
          obj.scale.y = obj.scale.y * 0.28;
          continue;
        }
      }

      // (b) 彻底可逆隐藏所有依赖远山崖壁的悬空/孤立魔晶簇（含显式 isCliffDependent 标记与旧版兼容匹配）
      //     所有接地低位晶簇（y === 0 且稳嵌覆雪岩座）与地面地标 100% 保留
      if (obj.userData && obj.userData.isCliffDependent) {
        hideObj(obj);
        continue;
      }
      if (
        obj.isGroup &&
        obj.position &&
        obj.position.z <= -6.0 &&
        obj.position.y >= 1.5 &&
        Array.isArray(obj.children) &&
        obj.children.length >= 2 &&
        obj.children[0] &&
        obj.children[0].geometry &&
        (obj.children[0].geometry.type === 'CylinderGeometry' || obj.children[0].geometry.type === 'BufferGeometry')
      ) {
        hideObj(obj);
        continue;
      }

      // (c) 匹配压迫发黑的旧 stormCloudMesh（可逆隐藏并保留 uSplit 监听，让初晴雪谷明亮通透）
      if (
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'PlaneGeometry' &&
        obj.position &&
        Math.abs(obj.position.z - (-17.5)) < 0.25 &&
        obj.position.y > 8.5 &&
        obj.material &&
        obj.material.uniforms &&
        obj.material.uniforms.uSplit
      ) {
        stormSplitUniform = obj.material.uniforms.uSplit;
        hideObj(obj);
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（assets/world3d/backdrops/requiem_basin_far.webp）
   *    共享同心弧心 ARC_CENTER_Z = 20.0；z = -39.0, curveRadius = 59.0
   *    y = 4.4, height = 31 → 覆盖 y ∈ [-11.1, +19.9]：
   *    - 冰湖近岸（v≈0.29 → y≈-2.1）精准衔接冻土盆地后沿地平线
   *    - 冰湖倒影（v≈0.34..0.46 → y≈-0.6..+3.2）透过安魂石环残柱清澈延展
   *    - 金色破晓朝阳（v≈0.65 → y≈+9.05）与左侧雪峰（v≈0.84 → y≈+14.9）完整收束于 hero 视窗
   * ========================================================================== */
  const ARC_CENTER_Z = 20.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 4.4, -39.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/requiem_basin_far.webp',
    fallbackType: 'snow',
    width: 104,
    height: 31,
    curveRadius: ARC_CENTER_Z - (-39.0),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.88,
    parallax: 0.11,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -12;
  }
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 2.5 同心下缘大气雾融合幕（将盆地冻土边缘柔和融入远谷冰湖与 scene.fog 雾色）
   * ========================================================================== */
  const horizonFogVeil = createHorizonFogVeil(THREE, tracker, ARC_CENTER_Z);
  group.add(horizonFogVeil.mesh);

  /* ==========================================================================
   * 3. 远谷破冰霞光天际光幕（银蓝 + 暖金晨曦，联动圣剑拔剑破晓）
   * ========================================================================== */
  const dawnVeil = createDawnHorizonVeil(THREE, tracker, ARC_CENTER_Z);
  group.add(dawnVeil.mesh);

  /* ==========================================================================
   * 4. 初晴高空暖金透光云带（2 层同心弧幕 GLSL，水平无缝漫游）
   * ========================================================================== */
  const cloudTexA = createDawnCloudBandTex(THREE, tracker, 937);
  const cloudTexB = createDawnCloudBandTex(THREE, tracker, 1453);

  function buildCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xf6fbff) },
        uGlowTint: { value: new THREE.Color(0xfde68a) },
        uGlowMix: { value: 0.52 },
        uOpacity: { value: baseOpacity },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uOffset;
        uniform float uRepeatX;
        uniform vec3 uTint;
        uniform vec3 uGlowTint;
        uniform float uGlowMix;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
          vec3 col = mix(texel.rgb * uTint, texel.rgb * uGlowTint, (1.0 - vUv.y) * uGlowMix);
          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    mesh.renderOrder = -7;
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const cloudBands = [];
  if (cloudTexA) {
    cloudBands.push(buildCloudBand({
      zPos: -35.6,
      yPos: 17.6,
      width: 96,
      height: 11.2,
      tex: cloudTexA,
      repeatX: 1.50,
      speed: 0.0048,
      baseOpacity: 0.46,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -33.8,
      yPos: 13.2,
      width: 92,
      height: 8.6,
      tex: cloudTexB,
      repeatX: 1.80,
      speed: 0.0074,
      baseOpacity: 0.36,
    }));
  }

  /* ==========================================================================
   * 5. 三层柔和银蓝 / 暖金晨曦雪谷柔雾山脊（同心弧幕 z: -32.2 / -28.0 / -24.2）
   *    中央山口豁口刻意留低，令远方雪谷与霞光层层递进、轻盈通透
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -32.2,
      yPos: 2.2,
      width: 92,
      height: 10.0,
      baseOpacity: 0.20,
      parallaxFactor: 0.22,
      dayHex: 0xd8ecff,
      duskHex: 0xead4d8,
      nightHex: 0x89b3e6,
      texOpts: {
        seed: 901,
        baseYRatio: 0.62,
        ridgeAmp: 0.28,
        valleyDipU: 0.56,
        valleyDipDepth: 0.34,
        ridgeColor: '#7ca3d6',
        snowCrestColor: '#f6fbff',
        goldRimColor: '#fde68a',
        mistColor: '#d9ecff',
        mistOpacity: 0.68,
        goldRimAlpha: 0.48,
        peaks: [
          { u: 0.14, w: 0.14, h: 0.68 },
          { u: 0.32, w: 0.12, h: 0.44 },
          { u: 0.74, w: 0.13, h: 0.58 },
          { u: 0.89, w: 0.12, h: 0.66 },
        ],
      },
    },
    {
      zPos: -28.0,
      yPos: 1.3,
      width: 86,
      height: 7.4,
      baseOpacity: 0.16,
      parallaxFactor: 0.15,
      dayHex: 0xc2e0fb,
      duskHex: 0xdcc4d4,
      nightHex: 0x6f9ad4,
      texOpts: {
        seed: 1123,
        baseYRatio: 0.66,
        ridgeAmp: 0.22,
        valleyDipU: 0.55,
        valleyDipDepth: 0.30,
        ridgeColor: '#668ec4',
        snowCrestColor: '#eef7ff',
        goldRimColor: '#fef08a',
        mistColor: '#cbe4fc',
        mistOpacity: 0.74,
        goldRimAlpha: 0.38,
        peaks: [
          { u: 0.18, w: 0.14, h: 0.52 },
          { u: 0.80, w: 0.14, h: 0.56 },
        ],
      },
    },
    {
      zPos: -24.2,
      yPos: 0.5,
      width: 80,
      height: 5.2,
      baseOpacity: 0.18,
      parallaxFactor: 0.08,
      dayHex: 0xe4f2ff,
      duskHex: 0xf2dfd6,
      nightHex: 0x8eb8e8,
      texOpts: {
        seed: 1367,
        baseYRatio: 0.72,
        ridgeAmp: 0.14,
        valleyDipU: 0.54,
        valleyDipDepth: 0.22,
        ridgeColor: '#8eb6e0',
        snowCrestColor: '#f8fcff',
        goldRimColor: '#fde68a',
        mistColor: '#dff0ff',
        mistOpacity: 0.84,
        goldRimAlpha: 0.32,
        peaks: [
          { u: 0.12, w: 0.15, h: 0.30 },
          { u: 0.86, w: 0.14, h: 0.32 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createSnowValleyRidgeTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.dayHex),
      transparent: true,
      opacity: rc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, rc.yPos, rc.zPos);
    mesh.renderOrder = -6;
    group.add(mesh);
    mistRidges.push({
      mesh,
      mat,
      baseY: rc.yPos,
      baseOpacity: rc.baseOpacity,
      parallaxFactor: rc.parallaxFactor,
      dayCol: new THREE.Color(rc.dayHex),
      duskCol: new THREE.Color(rc.duskHex),
      nightCol: new THREE.Color(rc.nightHex),
      phase: i * 1.85,
    });
  }

  /* ==========================================================================
   * 5.5 雕塑起伏低矮冰川雪堤脊（z = -15..-23）+ 前推羽化高山雪雾过渡带（z = -17..-25, y = -0.2..3.6）
   *     彻底消除 z = -24.5 平直桌边截断，无缝衔接近景雪原与 requiem_basin_far.webp 明亮冰湖岸线！
   * ========================================================================== */
  const snowBermFront = createUndulatingSnowBerm(THREE, tracker, {
    width: 68,
    depth: 5.2,
    zCenter: -16.8,
    maxWingHeight: 2.35,
    centerHeight: 0.42,
    seed: 19,
  });
  const snowBermBack = createUndulatingSnowBerm(THREE, tracker, {
    width: 74,
    depth: 5.8,
    zCenter: -21.2,
    maxWingHeight: 3.10,
    centerHeight: 0.68,
    seed: 53,
  });
  group.add(snowBermFront.mesh, snowBermBack.mesh);

  const forwardMistBack = createForwardAlpineMistBand(THREE, tracker, {
    arcCenterZ: ARC_CENTER_Z,
    zPos: -23.4,
    yPos: 1.75,
    width: 82,
    height: 4.5,
    baseOpacity: 0.58,
    seed: 1.7,
    renderOrder: -4,
  });
  const forwardMistFront = createForwardAlpineMistBand(THREE, tracker, {
    arcCenterZ: ARC_CENTER_Z,
    zPos: -18.2,
    yPos: 1.55,
    width: 74,
    height: 3.9,
    baseOpacity: 0.44,
    seed: 4.3,
    renderOrder: -3,
  });
  group.add(forwardMistBack.mesh, forwardMistFront.mesh);

  /* ==========================================================================
   * 6. 远谷极光与破冰星尘微粒
   * ========================================================================== */
  const horizonMotes = createFarHorizonMotes(THREE, tracker, rng);
  horizonMotes.points.renderOrder = -2;
  group.add(horizonMotes.points);

  /* ==========================================================================
   * 7. 实时帧更新（零 GC 预分配色值；夜雪呈现月辉银蓝极光，破晓或拔剑 swordSplit>0 才绽放暖金朝阳！）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -12.0;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 12.0;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 夜雪月辉银蓝极光 ↔ 日出暖金破冰四时统一调色板（严禁暗前景+白天强暖金割裂！）
  const cDayBackdrop = new THREE.Color(0xf4faff);
  const cDuskBackdrop = new THREE.Color(0xffe8d2);
  const cNightBackdrop = new THREE.Color(0x6e98d2);
  const cSolarBackdrop = new THREE.Color(0xfffdf2);

  const cFogDay = new THREE.Color(0xdceeff);
  const cFogDusk = new THREE.Color(0xdfcad4);
  const cFogNight = new THREE.Color(0x7ca6d8); // 与前景 groundHorizonUniforms 1:1 严丝合缝！
  const cFogCrestNight = new THREE.Color(0xb8d9f8);
  const cFogCrestDay = new THREE.Color(0xf6fbff);
  const cFlash = new THREE.Color(0xe8f4ff);

  const cCloudDay = new THREE.Color(0xf4faff);
  const cCloudDusk = new THREE.Color(0xf2dce4);
  const cCloudNight = new THREE.Color(0x88b4e6);
  const cCloudGlowDay = new THREE.Color(0xfff4cc);
  const cCloudGlowDusk = new THREE.Color(0xffcf94);
  const cCloudGlowNight = new THREE.Color(0xbce0ff);

  const cVeilWarmDay = new THREE.Color(0xfde68a);
  const cVeilWarmNight = new THREE.Color(0xf6e2b3);
  const cVeilSilverDay = new THREE.Color(0xbae6fd);
  const cVeilSilverNight = new THREE.Color(0x84c9f8);

  const cBermDay = new THREE.Color(0xf2f8ff);
  const cBermNight = new THREE.Color(0xb2d2f2);
  const cBermEmisNight = new THREE.Color(0x3a6194);
  const cBermEmisSolar = new THREE.Color(0x746246);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpColC = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.35);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const swordSplit = stormSplitUniform ? THREE.MathUtils.clamp(stormSplitUniform.value || 0, 0, 1) : 0;

    // 暖金朝阳仅在白昼/黄昏或拔剑破晓（swordSplit > 0）时绽放，默认夜雪保持清透银蓝极光统一光影！
    const goldenDawnActive = THREE.MathUtils.clamp(
      sun * 0.85 + dusk * 0.72 + swordSplit * 1.15 - night * (0.78 - swordSplit * 0.78),
      0,
      1
    );

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-dt * 5.0));
    }

    // 1. 全景弧幕与前景月辉雪瓷严格统一明度/色温（夜雪银蓝清透，拔剑破晓燃起暖金天光！）
    backdropPivot.position.x = smoothCamX * 0.24;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, null, smoothCamX);
    }

    tmpColB.copy(cFogDay);
    if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.75);
    if (night > 0.01) tmpColB.lerp(cFogNight, night * (0.85 - swordSplit * 0.45));
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.32);

    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.68);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * (0.86 - swordSplit * 0.62));
      if (swordSplit > 0.01) tmpColA.lerp(cSolarBackdrop, swordSplit * 0.55);

      const hazeMix = Math.min(0.38, 0.08 + fog * 0.24 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.36);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayEmit = 0.86 + sun * 0.14;
      const duskEmit = 0.80;
      const nightEmit = 0.58 + swordSplit * 0.40;
      let emit = THREE.MathUtils.lerp(dayEmit, duskEmit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightEmit, night);
      emit *= (1.0 - fog * 0.08);
      backdrop.material.emissiveIntensity = emit + lightning * 0.30;
    }

    // 1.5 同心下缘雾幕 + 前推雪雾过渡带 + 雕塑低矮冰川雪堤协同融合
    const uFogVeil = horizonFogVeil.material.uniforms;
    uFogVeil.uFogColor.value.copy(tmpColB);
    uFogVeil.uOpacity.value = THREE.MathUtils.clamp(
      0.26 + fog * 0.30 + rain * 0.06 - swordSplit * 0.06,
      0.18,
      0.62
    );
    uFogVeil.uWarmMix.value = THREE.MathUtils.clamp(
      0.04 + goldenDawnActive * 0.48,
      0.03,
      0.56
    );
    horizonFogVeil.mesh.position.x = smoothCamX * 0.20;

    tmpColC.copy(cFogCrestDay).lerp(cFogCrestNight, night * (0.82 - swordSplit * 0.55));
    const fmBackU = forwardMistBack.material.uniforms;
    fmBackU.uTime.value = elapsed;
    fmBackU.uMistColor.value.copy(tmpColB);
    fmBackU.uCrestColor.value.copy(tmpColC);
    fmBackU.uWarmMix.value = 0.03 + goldenDawnActive * 0.45;
    fmBackU.uOpacity.value = THREE.MathUtils.clamp(forwardMistBack.baseOpacity * (0.88 + fog * 0.25), 0.36, 0.72);
    forwardMistBack.mesh.position.x = smoothCamX * 0.12;

    const fmFrontU = forwardMistFront.material.uniforms;
    fmFrontU.uTime.value = elapsed;
    fmFrontU.uMistColor.value.copy(tmpColB);
    fmFrontU.uCrestColor.value.copy(tmpColC);
    fmFrontU.uWarmMix.value = 0.02 + goldenDawnActive * 0.38;
    fmFrontU.uOpacity.value = THREE.MathUtils.clamp(forwardMistFront.baseOpacity * (0.86 + fog * 0.25), 0.28, 0.60);
    forwardMistFront.mesh.position.x = smoothCamX * 0.06;

    // 雕塑雪堤色泽同步昼夜与拔剑暖光
    tmpColA.copy(cBermDay).lerp(cBermNight, night * (0.78 - swordSplit * 0.52));
    tmpColC.copy(cBermEmisNight).lerp(cBermEmisSolar, goldenDawnActive * 0.65);
    snowBermFront.material.color.copy(tmpColA);
    snowBermFront.material.emissive.copy(tmpColC);
    snowBermFront.material.emissiveIntensity = 0.38 + swordSplit * 0.24 + lightning * 0.18;
    snowBermBack.material.color.copy(tmpColA);
    snowBermBack.material.emissive.copy(tmpColC);
    snowBermBack.material.emissiveIntensity = 0.42 + swordSplit * 0.22 + lightning * 0.18;

    // 2. 远谷天际极光/破晓光幕（夜雪淡银蓝极光，破晓/拔剑后才绽放暖金朝阳！）
    const uVeil = dawnVeil.material.uniforms;
    uVeil.uTime.value = elapsed;
    uVeil.uSwordSplit.value = swordSplit;
    uVeil.uWarmMix.value = 0.04 + goldenDawnActive * 0.92;
    tmpColA.copy(cVeilWarmDay).lerp(cVeilWarmNight, night * 0.45);
    uVeil.uWarmCol.value.copy(tmpColA);
    tmpColB.copy(cVeilSilverDay).lerp(cVeilSilverNight, night * 0.45);
    uVeil.uSilverCol.value.copy(tmpColB);
    uVeil.uIntensity.value = THREE.MathUtils.clamp(
      0.16 + goldenDawnActive * 0.46 + swordSplit * 0.28 + lightning * 0.18 - fog * 0.05,
      0.12,
      0.84
    );
    dawnVeil.mesh.position.x = smoothCamX * 0.22;

    // 3. 高空透光云带（夜雪冷银云边，破晓/拔剑暖金受光）
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.65);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * (0.78 - swordSplit * 0.48));
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.72);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * (0.86 - swordSplit * 0.65));

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.65 + wind * 1.35)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.10 + goldenDawnActive * 0.52 + swordSplit * 0.22;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.58,
        cb.baseOpacity * (0.82 + fog * 0.20 + swordSplit * 0.18) + lightning * 0.12
      );
      cb.mesh.position.x = smoothCamX * (0.20 - i * 0.04);
    }

    // 4. 三层银蓝雪谷柔雾山脊
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.72);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * (0.82 - swordSplit * 0.48));
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.30);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.34 + mr.phase);
      mr.mat.opacity = Math.min(0.46, mr.baseOpacity * (0.88 + fog * 0.50) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.13 + mr.phase) * 0.38;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.20 + mr.phase) * 0.06;
    }

    // 5. 远谷天际微粒
    horizonMotes.material.uniforms.uTime.value = elapsed;
    const moteIntensity = (0.48 + goldenDawnActive * 0.32 + swordSplit * 0.45) * (1.0 - fog * 0.22);
    horizonMotes.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(moteIntensity, 0.30, 1.30);
    horizonMotes.points.position.x = smoothCamX * 0.12;
  }

  function dispose() {
    for (let i = 0; i < restoredVisibility.length; i++) {
      try {
        restoredVisibility[i].obj.visible = restoredVisibility[i].prevVisible;
      } catch (_) {}
    }
    restoredVisibility.length = 0;

    for (let i = 0; i < restoredScales.length; i++) {
      try {
        restoredScales[i].obj.scale.y = restoredScales[i].prevY;
      } catch (_) {}
    }
    restoredScales.length = 0;
    stormSplitUniform = null;

    if (group.parent) {
      group.parent.remove(group);
    }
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
 * js/world3d/layers/requiem_basin/near.js
 * 终章 · 安魂之地（requiem_basin）— 前景框景、中景圣所立面解积木化与安魂冰镜水池层（R2 + R3 + R4 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染 worldTex 共享贴图、
 * 绝不遮挡 walkBounds 中央视野与 hero/near/props/far 四机位及远谷破冰霞光全景主视野！
 *
 * 核心分层内容：
 *   - R2 前景电影级融雪冰棱与初春新生嫩枝框景（z > walkBounds.maxZ + 0.55 = 3.15，左右角自然探入，下沿低矮石沿花丛）
 *   - R3 中景哥特白石圣拱、低矮大理石碑廊压顶与破损雕柱、素雅银白/天蓝丝绸仪典垂旗（中央 y > 2.25m 全开放让远谷壮阔入画）
 *   - R4 4 处高透银蓝安魂冰镜水池（联动主角脚步与融水涟漪）+ 全场景既有地标与新增器物底部接触阴影贴花彻底去悬浮
 *   - R7 漫谷升腾的暖金/雪瓷白/冰青破冰光尘与融冰水滴微闪（update 热循环零每帧 GC）
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'requiem_basin_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds)
    || (meta && meta.walkBounds)
    || { minX: -18.5, maxX: 18.5, minZ: -2.5, maxZ: 2.6 };
  const fgEdgeZ = walkBounds.maxZ + 0.55; // 3.15

  // 引用共享 PBR 凹凸与粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpMarble = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const roughMarble = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const glowDiscTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 明亮通透的雪瓷白石、冰晶、香槟金与早春嫩枝材质（带柔和天光自发光保底，绝不灰暗发黑）
  const snowMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f6ff,
    emissive: new THREE.Color(0x28436c),
    emissiveIntensity: 0.24,
    bumpMap: bumpMarble,
    bumpScale: 0.018,
    roughnessMap: roughMarble,
    roughness: 0.42,
    metalness: 0.06,
  }));

  const ashlarStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdde8f6,
    emissive: new THREE.Color(0x223b62),
    emissiveIntensity: 0.22,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.08,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d27f,
    emissive: new THREE.Color(0x6e5218),
    emissiveIntensity: 0.22,
    roughness: 0.26,
    metalness: 0.86,
  }));

  const frostSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x627a9c,
    emissive: new THREE.Color(0x1e3a5f),
    emissiveIntensity: 0.20,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughness: 0.36,
    metalness: 0.80,
  }));

  const frostBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c535a,
    emissive: new THREE.Color(0x1f2d42),
    emissiveIntensity: 0.22,
    bumpMap: bumpWalnut,
    bumpScale: 0.022,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const springTwigMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f8d72,
    emissive: new THREE.Color(0x1e4030),
    emissiveIntensity: 0.24,
    roughness: 0.66,
    metalness: 0.04,
  }));

  const springBudMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbbf7d0,
    emissive: new THREE.Color(0x34d399),
    emissiveIntensity: 0.30,
    roughness: 0.42,
    metalness: 0.04,
  }));

  const whitePetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fdff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.28,
    roughness: 0.36,
    metalness: 0.04,
  }));

  const meltingIcicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.30,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.82,
  }));

  const dropletMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf0faff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const mirrorGlints = [];
  const fallingDroplets = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【R2】前景电影级高山雾凇雪松垂枝与车床冰棱框景（z > 3.15，严守外角，零薄荷绿积木芽、零挡车石！）
   * ========================================================================== */

  // 12 段车床旋削自然融冰冰棱（上粗下尖带天然水波冰环，告别 6 边圆锥）
  const icicleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, -0.02),
    new THREE.Vector2(0.048, -0.14),
    new THREE.Vector2(0.052, -0.26),
    new THREE.Vector2(0.036, -0.44),
    new THREE.Vector2(0.039, -0.56),
    new THREE.Vector2(0.022, -0.78),
    new THREE.Vector2(0.009, -0.94),
    new THREE.Vector2(0.002, -1.0),
  ];
  const icicleGeo = tracker.geo(new THREE.LatheGeometry(icicleProfile, 12));
  const dropGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 6));
  const dropHaloGeo = tracker.geo(new THREE.PlaneGeometry(0.22, 0.22));

  function createTaperedBranchGeo(curve, segs, rStart, rEnd) {
    const radialSegs = 8;
    const frames = curve.computeFrenetFrames(segs, false);
    const positions = [];
    const uvs = [];
    const indices = [];
    const p = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      curve.getPointAt(t, p);
      const rad = rStart + (rEnd - rStart) * Math.pow(t, 0.85);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      for (let j = 0; j <= radialSegs; j++) {
        const a = (j / radialSegs) * Math.PI * 2;
        v.copy(p).addScaledVector(N, Math.cos(a) * rad).addScaledVector(B, Math.sin(a) * rad);
        positions.push(v.x, v.y, v.z);
        uvs.push(j / radialSegs, t);
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function addThawingCornerBough({
    rootX,
    rootY,
    rootZ,
    dirSign, // +1 左向内探入；-1 右向内探入
    reach = 2.55,
    seedBase = 101,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 渐变收细的苍劲覆霜雪松主枝
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.34, 0.22),
      new THREE.Vector3(dirSign * reach * 0.36, 0.06, 0.06),
      new THREE.Vector3(dirSign * reach * 0.72, -0.22, -0.14),
      new THREE.Vector3(dirSign * reach, -0.44, -0.26),
    ]);
    const mainBranch = new THREE.Mesh(
      createTaperedBranchGeo(mainCurve, 14, 0.092, 0.022),
      frostBarkMat
    );
    pivot.add(mainBranch);

    // 渐变收细次级覆雪松杈
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.34, 0.04, 0.04),
      new THREE.Vector3(dirSign * reach * 0.64, -0.38, -0.20),
      new THREE.Vector3(dirSign * reach * 0.88, -0.62, -0.32),
    ]);
    const subBranch = new THREE.Mesh(
      createTaperedBranchGeo(subCurve, 10, 0.048, 0.014),
      frostBarkMat
    );
    pivot.add(subBranch);

    // 枝底垂挂的 5 根车床精雕晶莹融冰冰棱 + 滴落微闪水珠
    const icicleCount = 5;
    for (let i = 0; i < icicleCount; i++) {
      const t = 0.24 + (i / (icicleCount - 1)) * 0.70;
      const pt = mainCurve.getPoint(t);
      const icLen = 0.38 + ((i * 37 + seedBase) % 5) * 0.13;
      const ic = new THREE.Mesh(icicleGeo, meltingIcicleMat);
      ic.position.set(pt.x, pt.y - 0.02, pt.z);
      ic.scale.set(0.85 + (i % 2) * 0.22, icLen, 0.85 + (i % 2) * 0.22);
      pivot.add(ic);

      if (i % 2 === 1) {
        const dMesh = new THREE.Mesh(dropGeo, dropletMat);
        dMesh.scale.set(0.82, 1.42, 0.82);
        dMesh.position.set(pt.x, pt.y - icLen - 0.05, pt.z);
        pivot.add(dMesh);

        const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
          map: glowDiscTex,
          color: 0xe6f4ff,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const glint = new THREE.Mesh(dropHaloGeo, glintMat);
        glint.position.set(pt.x, pt.y - icLen, pt.z + 0.04);
        pivot.add(glint);

        fallingDroplets.push({
          mesh: dMesh,
          glintMat,
          startX: pt.x,
          startY: pt.y - icLen - 0.04,
          startZ: pt.z,
          phase: (seedBase * 0.19 + i * 0.71) % 1.0,
          speed: 0.32 + (i % 3) * 0.08,
        });
      }
    }

    // 统一雾凇银白与冷青高山雪松针叶簇（彻底删除薄荷绿八面体玩具芽与热带常春藤！）
    const silverPineCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 2.15,
      height: 1.24,
      depth: 1.18,
      layers: 8,
      color: 0xf0f8ff,
      swayAmp: 0.046,
      seed: seedBase + 1,
      withShadow: false,
    });
    silverPineCanopy.position.set(dirSign * reach * 0.70, -0.14, -0.14);
    pivot.add(silverPineCanopy);
    foliageAnimators.push(silverPineCanopy);

    const alpineFrostBough = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 1.48,
      height: 0.92,
      depth: 0.86,
      layers: 6,
      color: 0xc2def7,
      swayAmp: 0.050,
      seed: seedBase + 3,
      withShadow: false,
    });
    alpineFrostBough.position.set(dirSign * reach * 0.44, -0.28, -0.24);
    pivot.add(alpineFrostBough);
    foliageAnimators.push(alpineFrostBough);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上/右上角高山雾凇雪松与车床冰棱框景（外移抬高，绝不侵入中央视线）
  addThawingCornerBough({ rootX: -8.35, rootY: 6.38, rootZ: fgEdgeZ + 2.55, dirSign: 1, reach: 2.55, seedBase: 101 });
  addThawingCornerBough({ rootX: 8.35, rootY: 6.38, rootZ: fgEdgeZ + 2.55, dirSign: -1, reach: 2.55, seedBase: 201 });

  // 东西两端漫游延续角枝
  addThawingCornerBough({ rootX: -19.8, rootY: 6.10, rootZ: fgEdgeZ + 2.10, dirSign: 1, reach: 2.45, seedBase: 301 });
  addThawingCornerBough({ rootX: 19.8, rootY: 6.10, rootZ: fgEdgeZ + 2.10, dirSign: -1, reach: 2.45, seedBase: 401 });

  // 前景外翼雪岩旁低调霜白高山冬花簇（已彻底删除水泥挡车石 fgCurbSpots 与违和薄荷绿灌木！）
  const fgBloomSpots = [
    { x: -13.65, z: fgEdgeZ + 1.05, style: 'frostBloom', color: 0xf4faff, w: 1.18, h: 0.44, seed: 511 },
    { x: -7.45,  z: fgEdgeZ + 1.12, style: 'frostBloom', color: 0xeef7ff, w: 1.05, h: 0.40, seed: 512 },
    { x: 7.35,   z: fgEdgeZ + 1.10, style: 'frostBloom', color: 0xf4faff, w: 1.12, h: 0.42, seed: 514 },
    { x: 13.75,  z: fgEdgeZ + 0.96, style: 'frostBloom', color: 0xecf6ff, w: 1.16, h: 0.44, seed: 516 },
  ];
  for (let i = 0; i < fgBloomSpots.length; i++) {
    const fb = fgBloomSpots[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: fb.style,
      width: fb.w,
      height: fb.h,
      depth: 0.76,
      layers: 5,
      color: fb.color,
      swayAmp: 0.032,
      seed: fb.seed,
      withShadow: false,
    });
    cluster.position.set(fb.x, -0.02, fb.z);
    group.add(cluster);
    foliageAnimators.push(cluster);
  }

  /* ==========================================================================
   * 【R3】中景安魂石碑、环池石沿与圣所遗柱立面解积木化
   * 重点：中央雪谷主视野（x ∈ [-4.5, +6.5], y > 2.25m）100% 开放，
   * 绝不挡死远谷破冰霞光全景；左右两翼设优雅通透雪瓷白石哥特圣拱与垂旗！
   * ========================================================================== */

  // 1. 两侧通透雪瓷白石哥特圣拱（无实心堵墙，透过尖拱框出远处雪峰与霞光！）
  const sanctuaryArches = [
    // (a) 左翼风神星仪台后方：雪瓷哥特圣所尖拱门廊（透空无遮挡，托举风神星仪）
    {
      x: -6.2, y: 0.0, z: -4.55, ry: 0.04,
      plinthW: 4.15, plinthD: 1.15,
      opts: {
        width: 3.10, height: 4.85, frameWidth: 0.28, depth: 0.42,
        springRatio: 0.62, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0xecf4ff, accentColor: 0xefd07c, withShadow: true,
      },
    },
    // (b) 右翼老霁断晶柱后方：风蚀安魂白石哥特遗拱
    {
      x: 14.55, y: 0.0, z: -3.45, ry: -0.18,
      plinthW: 3.50, plinthD: 1.05,
      opts: {
        width: 2.55, height: 4.25, frameWidth: 0.24, depth: 0.36,
        springRatio: 0.60, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0xe8f2fc, accentColor: 0xecc974, withShadow: true,
      },
    },
    // (c) 最左侧东矿道坑口外围：霜石哥特入口拱领（精修矿口木架边界）
    {
      x: -17.32, y: 0.0, z: -0.92, ry: 0.32,
      plinthW: 4.10, plinthD: 0.95,
      opts: {
        width: 3.25, height: 3.92, frameWidth: 0.26, depth: 0.34,
        springRatio: 0.66, tracery: false, stainedGlass: false, pillarBases: true,
        color: 0xd9e6f6, accentColor: 0xe2c374, withShadow: false,
      },
    },
  ];

  for (let i = 0; i < sanctuaryArches.length; i++) {
    const sa = sanctuaryArches[i];
    const ag = new THREE.Group();
    ag.position.set(sa.x, sa.y, sa.z);
    if (sa.ry) ag.rotation.y = sa.ry;

    // 阶梯状 PBR 大理石线脚压顶基座
    const stepLow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sa.plinthW + 0.34, 0.16, sa.plinthD + 0.26)),
      ashlarStoneMat
    );
    stepLow.position.y = 0.08;
    stepLow.receiveShadow = true;

    const stepTop = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(sa.plinthW, 0.14, sa.plinthD)),
      snowMarbleMat
    );
    stepTop.position.y = 0.22;
    stepTop.receiveShadow = true;

    const archObj = H.createExtrudedGothicArch(tracker, sa.opts);
    archObj.position.y = 0.24;
    if (archObj.stoneMat) {
      archObj.stoneMat.emissive = new THREE.Color(0x263f66);
      archObj.stoneMat.emissiveIntensity = 0.24;
    }
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);

    ag.add(
      stepLow,
      stepTop,
      archObj,
      H.createContactShadowDecal(tracker, { w: sa.plinthW + 0.9, d: sa.plinthD + 0.9, opacity: 0.42, shape: 'rect' })
    );
    group.add(ag);
  }

  // 2. 中央圣所低矮精雕大理石矮栏压顶与风蚀柱廊遗柱（高度严格 <= 2.15m，绝不挡中央雪谷霞光！）
  const flutedColProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.30, 0.14),
    new THREE.Vector2(0.22, 0.26),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.165, 1.48),
    new THREE.Vector2(0.22, 1.58),
    new THREE.Vector2(0.26, 1.68),
    new THREE.Vector2(0.18, 1.72),
    new THREE.Vector2(0.002, 1.74),
  ];
  const flutedColGeo = tracker.geo(new THREE.LatheGeometry(flutedColProfile, 12));
  const colGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.205, 0.018, 8, 18));

  const ruinedColonnade = [
    { x: -3.55, z: -5.45, hScale: 1.08, hasCapRing: true },
    { x: 1.85,  z: -5.65, hScale: 0.86, hasCapRing: true },
    { x: 5.25,  z: -5.25, hScale: 1.04, hasCapRing: true },
  ];

  // 有机风化断续错缝低矮残石栏（替代笔直方盒条 lowWallSegs，自然断缺让远湖透入！）
  const makeMasonryStoneGeo = (bw, bh, bd) => {
    const sh = new THREE.Shape();
    sh.moveTo(-bw * 0.5, -bh * 0.5);
    sh.lineTo(bw * 0.5, -bh * 0.5);
    sh.lineTo(bw * 0.5, bh * 0.5);
    sh.lineTo(-bw * 0.5, bh * 0.5);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.08, bd - 0.04),
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 1,
    }));
    g.translate(0, 0, -(bd - 0.04) * 0.5);
    return g;
  };
  const parapetBlockGeo = makeMasonryStoneGeo(0.68, 0.26, 0.50);
  const parapetCapGeo = makeMasonryStoneGeo(0.76, 0.11, 0.58);

  const organicParapetArcs = [
    { startX: -3.15, endX: -1.10, zBase: -5.45, curveZ: -0.22, seed: 11 },
    { startX: 0.35,  endX: 1.65,  zBase: -5.58, curveZ: -0.14, seed: 29 },
    { startX: 2.85,  endX: 4.85,  zBase: -5.32, curveZ: 0.18,  seed: 47 },
  ];
  for (let a = 0; a < organicParapetArcs.length; a++) {
    const seg = organicParapetArcs[a];
    const span = seg.endX - seg.startX;
    const count = Math.max(2, Math.round(span / 0.72));
    for (let k = 0; k < count; k++) {
      const t = count === 1 ? 0.5 : k / (count - 1);
      const bx = seg.startX + t * span;
      const bz = seg.zBase + Math.sin(t * Math.PI) * seg.curveZ;
      const yaw = (t - 0.5) * -0.18 + ((k * 7 + seg.seed) % 5 - 2) * 0.024;
      const tiltZ = ((k * 3 + seg.seed) % 5 - 2) * 0.018;

      const bLow = new THREE.Mesh(parapetBlockGeo, ashlarStoneMat);
      bLow.position.set(bx, 0.13, bz);
      bLow.rotation.set(0.015, yaw, tiltZ);
      bLow.receiveShadow = true;
      group.add(bLow);

      // 第二层交错残石与自然缺失压顶（打破直尺轮廓）
      if ((k + seg.seed) % 3 !== 0) {
        const bMid = new THREE.Mesh(parapetBlockGeo, (k % 2 === 0) ? snowMarbleMat : ashlarStoneMat);
        bMid.position.set(bx + 0.06, 0.37, bz - 0.02);
        bMid.rotation.set(-0.015, yaw + 0.04, -tiltZ * 0.8);
        bMid.scale.set(0.92, 0.86, 0.96);
        bMid.receiveShadow = true;
        group.add(bMid);

        if ((k + seg.seed) % 2 === 0) {
          const cap = new THREE.Mesh(parapetCapGeo, snowMarbleMat);
          cap.position.set(bx + 0.05, 0.52, bz - 0.01);
          cap.rotation.set(0.02, yaw + 0.02, tiltZ * 1.1);
          cap.receiveShadow = true;
          group.add(cap);
        }
      }
    }
    const midX = (seg.startX + seg.endX) * 0.5;
    const shDecal = H.createContactShadowDecal(tracker, { w: span + 0.75, d: 1.05, opacity: 0.34, shape: 'rect' });
    shDecal.position.set(midX, 0.012, seg.zBase);
    group.add(shDecal);
  }

  for (let i = 0; i < ruinedColonnade.length; i++) {
    const rc = ruinedColonnade[i];
    const pg = new THREE.Group();
    pg.position.set(rc.x, 0, rc.z);

    const col = new THREE.Mesh(flutedColGeo, snowMarbleMat);
    col.scale.set(1, rc.hScale, 1);
    col.castShadow = true;
    col.receiveShadow = true;
    pg.add(col);

    if (rc.hasCapRing) {
      const ring = new THREE.Mesh(colGoldRingGeo, champagneGoldMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 1.56 * rc.hScale;
      pg.add(ring);
    }

    pg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.38 }));
    group.add(pg);
  }

  // 4. 外翼素雅银白与浅天蓝丝绸安魂仪典垂旗（彻底删除中景撞模的 4 面内侧垂旗！）
  const bannerSpecs = [
    // 赫兰残垣西侧独立寒铁旗杆垂旗（纪念守军）
    { x: -12.35, y: 3.25, z: -2.25, ry: 0.24, w: 0.64, h: 1.88, p: '#7db4f0', a: '#f3d88c', emblem: 'crest', withPole: true },
    // 右翼老霁圣拱侧翼素白仪典垂旗
    { x: 15.95, y: 3.12, z: -3.12, ry: -0.22, w: 0.64, h: 1.86, p: '#e4f0ff', a: '#e8c876', emblem: 'crystal' },
  ];

  const poleGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.044, 3.55, 8));
  const poleBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.18, 0.24, 8));
  const poleTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.082, 0));

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    if (bs.withPole) {
      const pg = new THREE.Group();
      pg.position.set(bs.x, 0, bs.z);
      const pole = new THREE.Mesh(poleGeo, frostSteelMat);
      pole.position.y = 1.78;
      const base = new THREE.Mesh(poleBaseGeo, snowMarbleMat);
      base.position.y = 0.12;
      const tip = new THREE.Mesh(poleTipGeo, champagneGoldMat);
      tip.position.y = 3.62;
      pg.add(pole, base, tip, H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.36 }));
      group.add(pg);
    }

    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.withPole ? bs.z + 0.12 : bs.z);
    if (bs.ry) banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 0.92 });
  }

  /* ==========================================================================
   * 【R4】静谧安魂冰镜水池（4 处，高透银蓝倒影+细密水纹+脚步涟漪）与全场景接触阴影
   * ========================================================================== */

  const poolGlintGeo = tracker.geo(new THREE.CircleGeometry(1.0, 24));
  poolGlintGeo.rotateX(-Math.PI * 0.5);

  // 自然羽化融雪薄冰岸线着色器（彻底删除白色曼妥思圆石 poolRimStoneGeo！）
  const poolCrustPlaneGeo = tracker.geo(new THREE.PlaneGeometry(2.6, 2.6, 1, 1));
  poolCrustPlaneGeo.rotateX(-Math.PI * 0.5);

  function createSnowCrustRimMesh(seed) {
    const crustMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms: {
        uSeed: { value: seed * 0.37 },
        uCrustCol: { value: new THREE.Color(0xe6f3ff) },
        uIceCol: { value: new THREE.Color(0xaed8fb) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uSeed;
        uniform vec3 uCrustCol;
        uniform vec3 uIceCol;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.4;
          float ang = atan(p.y, p.x);
          float organic = 1.0 + 0.14 * cos(2.0 * ang + uSeed) + 0.09 * sin(3.0 * ang - uSeed * 1.3) + 0.05 * cos(5.0 * ang + uSeed * 2.1);
          float r = length(p) / organic;
          // 紧贴冰镜水岸羽化的柔和薄雪冰壳边环（内沿清晰柔入水镜，外沿无缝融进雪原）
          float ring = smoothstep(0.66, 0.88, r) * (1.0 - smoothstep(0.92, 1.18, r));
          float frostNoise = 0.68 + 0.32 * sin(ang * 9.0 + r * 14.0 + uSeed) * cos(ang * 5.0 - uSeed);
          float alpha = clamp(ring * frostNoise * 0.58, 0.0, 0.62);
          if (alpha < 0.005) discard;
          vec3 col = mix(uIceCol, uCrustCol, smoothstep(0.76, 1.02, r));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const m = new THREE.Mesh(poolCrustPlaneGeo, crustMat);
    m.renderOrder = 2;
    return m;
  }

  const mirrorPoolSpecs = [
    // ① 中央安魂圣池（位于诺曼底裂口与索尔希里奥多之间，hero / near / props 三机位核心镜面！）
    { x: 1.85, z: 0.72, rx: 2.02, rz: 1.06, col: 0xbce3ff, baseOp: 0.80, alwaysRipple: true, seed: 109 },
    // ② 西侧初晴天光反射池（位于默认出生点与风神圣拱前）
    { x: -4.65, z: -0.55, rx: 1.65, rz: 0.88, col: 0xb4dcfb, baseOp: 0.76, alwaysRipple: true, seed: 211 },
    // ③ 圣剑融雪镜池（索尔希里奥多东南侧）
    { x: 7.45, z: 1.12, rx: 1.72, rz: 0.90, col: 0xc8e7ff, baseOp: 0.78, alwaysRipple: true, seed: 317 },
    // ④ 东侧追忆静池（老霁崩口铁剑与古龙冰丘之间）
    { x: 12.15, z: -0.35, rx: 1.60, rz: 0.86, col: 0xb2d8f8, baseOp: 0.74, alwaysRipple: false, seed: 421 },
  ];

  for (let i = 0; i < mirrorPoolSpecs.length; i++) {
    const mp = mirrorPoolSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: mp.rx,
      radiusZ: mp.rz,
      color: mp.col,
      opacity: mp.baseOp,
      seed: mp.seed,
      ripples: true,
      alwaysRipple: mp.alwaysRipple,
      y: 0.034, // 精确高于 leyWeb (0.028)，零 Z-fighting
    });
    // 将默认深泥湿边调柔为通透冷蓝融冰岸边，融入雪瓷冰原
    if (puddle.children && puddle.children[0] && puddle.children[0].material) {
      puddle.children[0].material.color.setHex(0x8bb6de);
      puddle.children[0].material.opacity = 0.18;
    }
    puddle.position.set(mp.x, 0, mp.z);
    group.add(puddle);

    // 柔和羽化融雪薄冰岸壳（零鹅卵石硬边）
    const crustRim = createSnowCrustRimMesh(mp.seed);
    crustRim.scale.set(mp.rx * 1.04, 1, mp.rz * 1.04);
    crustRim.position.set(mp.x, 0.036, mp.z);
    group.add(crustRim);

    // 池面柔和银蓝/暖金天光倒影泛光贴片
    const glintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: i === 0 || i === 2 ? 0xedf6ff : 0xdbf0ff,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glintMesh = new THREE.Mesh(poolGlintGeo, glintMat);
    glintMesh.scale.set(mp.rx * 0.90, 1, mp.rz * 0.84);
    glintMesh.position.set(mp.x, 0.039, mp.z);
    group.add(glintMesh);
    mirrorGlints.push({ mat: glintMat, phase: i * 1.6, baseOp: i === 0 ? 0.25 : 0.20 });

    puddleEntries.push({
      puddle,
      x: mp.x,
      z: mp.z,
      rx: mp.rx,
      rz: mp.rz,
      baseOp: mp.baseOp,
      lastStepRipple: -10,
    });
  }

  // 全场景既有地标底部接触阴影贴花（彻底去悬浮）
  function addShadow(x, z, w, d, opacity, shape = 'oval', y = 0.012) {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0d182b,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // (a) 核心地标底部接触阴影
  addShadow(-2.15, -2.15, 2.15, 1.48, 0.40, 'oval'); // 诺曼底垂坠披风与骑士盔
  addShadow(4.8, -1.1, 4.10, 3.60, 0.36, 'oval');    // 索尔希里奥多自然雪丘祭台
  addShadow(9.2, -5.2, 8.60, 6.40, 0.42, 'oval');    // 古龙叙拉古蜕壳冰丘
  addShadow(-6.2, -3.7, 3.85, 2.95, 0.42, 'rect');   // 风神古碑星仪台阶
  addShadow(14.2, -1.1, 2.25, 1.85, 0.36, 'oval');   // 老霁崩口铁剑雪堆
  addShadow(14.95, -1.55, 1.45, 1.45, 0.38, 'oval'); // 右侧断晶柱
  // (b) 赫兰守军残垣、重盾、弩架与引火盆
  addShadow(-10.1, -2.35, 6.20, 1.85, 0.42, 'rect');
  addShadow(-9.65, -0.72, 1.38, 1.38, 0.42, 'oval'); // 火油引火盆
  addShadow(-10.65, -1.90, 1.25, 1.85, 0.36, 'rect'); // 左弩架
  addShadow(-8.52, -1.90, 1.25, 1.85, 0.36, 'rect');  // 右弩架
  // (c) 最左侧矿道木拱立柱
  addShadow(-18.85, -1.10, 1.25, 2.15, 0.42, 'rect');
  addShadow(-16.15, -1.85, 1.25, 2.15, 0.42, 'rect');
  // (d) 6 组前景有机覆雪冰川岩（对齐 fgRockSpots，中央视野完全洁净！）
  [
    [-18.8, 3.65, 3.4, 2.3],
    [-12.8, 4.15, 2.9, 1.9],
    [-6.65, 4.35, 2.6, 1.8],
    [6.55,  4.38, 2.7, 1.8],
    [12.85, 4.12, 3.1, 2.0],
    [18.75, 3.58, 3.5, 2.4],
  ].forEach(([fx, fz, fw, fd]) => addShadow(fx, fz, fw, fd, 0.34, 'oval'));

  /* ==========================================================================
   * 【R7】漫谷飘散的暖金破冰光尘与冰青晨雾粒子（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustSpecs = [
    // 中央安魂冰镜水池与诺曼底裂口上空：暖金破冰光尘主光区
    {
      x: 1.2, y: 2.95, z: -0.65, rz: -0.14,
      opts: {
        count: 96, width: 10.6, height: 5.4, depth: 5.2,
        colors: [0xfde68a, 0xfff8e1, 0xf8fbff, 0xbae6fd],
        size: 22, opacity: 0.78, speed: 0.30, seed: 911,
      },
    },
    // 西侧风神圣拱与初晴镜池：银蓝晨光微尘
    {
      x: -5.8, y: 3.10, z: -1.85, rz: -0.18,
      opts: {
        count: 64, width: 7.4, height: 5.0, depth: 4.4,
        colors: [0xbae6fd, 0xf8fbff, 0xfde68a, 0x93c5fd],
        size: 20, opacity: 0.72, speed: 0.28, seed: 912,
      },
    },
    // 东侧索尔希里奥多圣剑与古龙融冰区：白金暖曦光尘
    {
      x: 8.2, y: 3.25, z: -1.45, rz: 0.14,
      opts: {
        count: 76, width: 9.2, height: 5.4, depth: 4.8,
        colors: [0xfde68a, 0xfffbeb, 0xbae6fd, 0xe0f2fe],
        size: 22, opacity: 0.76, speed: 0.32, seed: 913,
      },
    },
  ];

  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, ds.opts);
    dm.position.set(ds.x, ds.y, ds.z);
    if (ds.rz) dm.rotation.z = ds.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 动态实时更新循环 update(dt, elapsed, env)（零每帧对象分配）与完整释放
   * ========================================================================== */
  const cPoolDay = new THREE.Color(0xc8e7ff);
  const cPoolDusk = new THREE.Color(0xf8dcb8);
  const cPoolNight = new THREE.Color(0x96ccf8);
  const tmpPoolCol = new THREE.Color();

  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const sun = safeEnv.sunFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 融雪冰棱与早春嫩枝微风轻摆 + 融冰滴落水珠微闪
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.026;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.05 + wind * 1.15) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.78 + bs.seed) * boughAmp * 0.4;
    }

    for (let i = 0; i < fallingDroplets.length; i++) {
      const fd = fallingDroplets[i];
      const cyc = (elapsed * fd.speed + fd.phase) % 1.0;
      if (cyc < 0.38) {
        // 冰尖凝结水珠蓄光微颤
        const swell = cyc / 0.38;
        fd.mesh.position.set(fd.startX, fd.startY - swell * 0.05, fd.startZ);
        fd.mesh.scale.set(0.55 + swell * 0.55, 0.75 + swell * 0.95, 0.55 + swell * 0.55);
        fd.glintMat.opacity = 0.22 + swell * 0.52;
      } else {
        // 轻盈滴落微闪
        const fall = (cyc - 0.38) / 0.62;
        fd.mesh.position.set(fd.startX, fd.startY - 0.05 - fall * fall * 2.15, fd.startZ);
        const fade = Math.max(0.01, 1.0 - fall);
        fd.mesh.scale.set(0.75 * fade, 1.65 * fade, 0.75 * fade);
        fd.glintMat.opacity = 0.14 * fade;
      }
    }

    // 2. 素雅银白/天蓝安魂仪典垂旗随风舒展
    const bannerStrength = 0.42 + wind * 1.35;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 3. 4 处静谧安魂冰镜水池：明亮银蓝倒影保底 + 脚步静谧涟漪 + 镜面天光微漾
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    tmpPoolCol.copy(cPoolDay);
    if (dusk > 0.01) tmpPoolCol.lerp(cPoolDusk, dusk * 0.42);
    if (night > 0.01) tmpPoolCol.lerp(cPoolNight, night * 0.55);

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        // 覆盖为更清澈明亮的银蓝冰镜色调，避免夜雪下发暗
        pe.puddle.material.color.copy(tmpPoolCol);
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.86 + rain * 0.22 + sun * 0.10));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.44) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 1.05) {
          pe.puddle.triggerRipple(lx * 0.62, lz * 0.62);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    for (let i = 0; i < mirrorGlints.length; i++) {
      const mg = mirrorGlints[i];
      mg.mat.opacity = Math.min(
        0.52,
        mg.baseOp * (0.85 + 0.18 * Math.sin(elapsed * 1.4 + mg.phase) + sun * 0.22 + dusk * 0.18 + lightning * 0.45)
      );
    }

    // 4. 破冰光尘粒子与哥特拱光感同步
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    mirrorGlints.length = 0;
    fallingDroplets.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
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
 * js/world3d/layers/requiem_basin/props.js
 * 终章 · 安魂之地（requiem_basin）— 英雄级细致物品景、破冰生机微细节与终章温情微交互层（R5 + R6 + R7 + R8）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染 worldTex 共享贴图、
 * 全部 CanvasTexture 含安全 document 检查、update 热循环零每帧 GC、dispose() 100% 释放与复原。
 *
 * 核心分层内容：
 *   - 可逆替换原场景火油引火盆 3 枚硬圆锥火焰为柔和多层流体暖金长明焰（dispose 100% 复原）
 *   - R5 三组终章英雄级细致物品景：
 *       1) 4 处雪中白花簇与精雕白石融冰花坛（雪白冬花 + 初青嫩芽 + 3D 垂铃白花）
 *       2) 4 盏雪瓷淡金雕花安魂长明灯柱（withLight: false）+ 雪瓷清茶悼念茶席与翻开雪国手札
 *       3) 破冰终章圣像纪念画碑小亭（H.createOrnateFramePainting 晨曦雪谷画作 + 手刻白石安魂诗碑）
 *   - R6 次级破冰生机：破雪白花嫩草簇、散落纯白落瓣、透亮融冰碎晶、晨风微掀手札纸页、祈愿丝带石堆
 *   - R7 暖金破冰光尘、茶汽、烛火呼吸、丝带微摆（零每帧 GC）
 *   - R8 2 处原著终章克制温情 [E] 微交互（严避原场景 2 出口 / 5 交互 / 1 NPC）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 绘制手刻雪瓷白石安魂诗碑 CanvasTexture（含安全 document 检查，由 tracker.tex 管理）
 */
function createRequiemVerseTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润雪瓷白大理石底面
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f6fafe');
  bg.addColorStop(0.55, '#ebf3fc');
  bg.addColorStop(1, '#dce9f7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 极淡大理石自然冰纹
  ctx.strokeStyle = 'rgba(148, 178, 214, 0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(20 + i * 55, 16);
    ctx.bezierCurveTo(60 + i * 42, 180, 140 + i * 24, 320, 350 - i * 32, 496);
    ctx.stroke();
  }

  // 香槟金双层哥特碑框与浅天蓝内线
  ctx.strokeStyle = '#d9b55c';
  ctx.lineWidth = 5;
  ctx.strokeRect(16, 16, 352, 480);
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.36)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(26, 26, 332, 460);

  // 顶部银蓝与暖金破晓八芒星雪晶徽记
  const cx = 192;
  const cy = 94;
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
  halo.addColorStop(0, 'rgba(253, 230, 138, 0.55)');
  halo.addColorStop(0.6, 'rgba(186, 230, 253, 0.32)');
  halo.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#c9a145';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 40 : 24;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // 手刻碑文标题与克制终章铭句
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1e3a6d';
  ctx.font = 'bold 24px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText('安 魂 铭 碑', 192, 162);

  ctx.fillStyle = '#6480a8';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('— SOL-HELIODOR · THAW OF HELA —', 192, 188);

  ctx.strokeStyle = 'rgba(201, 161, 69, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(64, 210);
  ctx.lineTo(320, 210);
  ctx.stroke();

  const verses = [
    '风雪已歇于群山之北，',
    '长夜尽处，冰镜初明。',
    '谨以温茶一盏、冬花一束，',
    '致曾钉枪守土的诸位姓名。',
    '愿寒渊静默，故人安眠，',
    '来日晴雪，归途犹暖。',
  ];
  ctx.fillStyle = '#2d4468';
  ctx.font = '18px "Microsoft YaHei", "PingFang SC", serif';
  for (let i = 0; i < verses.length; i++) {
    ctx.fillText(verses[i], 192, 248 + i * 32);
  }

  // 底部极细白花枝线描与北境历铭落款
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(96, 444);
  ctx.lineTo(288, 444);
  ctx.stroke();

  ctx.fillStyle = '#5a769e';
  ctx.font = '14px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('赫兰北境 · 初晴晨记', 192, 468);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建柔和多层流体长明暖金火苗（可逆替代原场景硬圆锥引火盆火焰，零新增 PointLight）
 */
function createSoftBrazierFlame(THREE, tracker, glowDiscTex) {
  const g = new THREE.Group();
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uStrength: { value: 0.25 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 5.6 + uv.y * 5.2) * 0.065 * uv.y * (0.4 + uStrength * 0.8);
        p.x += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
        float wobble = sin(p.y * 7.5 - uTime * 8.2) * 0.16 * p.y;
        float width = mix(0.68, 0.04, pow(p.y, 0.78));
        float dist = abs(p.x - wobble) / max(0.05, width);
        float body = smoothstep(1.0, 0.15, dist) * smoothstep(0.0, 0.14, p.y) * smoothstep(1.0, 0.55, p.y);
        float core = exp(-dist * dist * 4.5) * smoothstep(0.68, 0.05, p.y);

        vec3 outerCol = vec3(0.98, 0.56, 0.18);
        vec3 midCol = vec3(1.0, 0.82, 0.42);
        vec3 coreCol = vec3(1.0, 0.97, 0.86);
        vec3 col = mix(outerCol, midCol, clamp(body * 1.1, 0.0, 1.0));
        col = mix(col, coreCol, clamp(core * 0.9, 0.0, 1.0));

        float alpha = clamp((body * 0.76 + core * 0.55) * uStrength, 0.0, 0.94);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const planeGeo = tracker.geo(new THREE.PlaneGeometry(0.62, 0.88, 6, 10));
  planeGeo.translate(0, 0.44, 0);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(planeGeo, mat);
    m.rotation.y = (i / 3) * Math.PI;
    g.add(m);
  }

  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffd27d,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 0.28;
  halo.scale.set(1.45, 1.45, 1);
  g.add(halo);

  return { group: g, mat, haloMat };
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'requiem_basin_props_layer';

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零原生定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 引用共享 PBR 凹凸与粗糙度贴图（严禁将 worldTex 贴图塞入 tracker.tex()！）
  const marbleBump = (worldTex && worldTex.bumps && worldTex.bumps.marble) || null;
  const marbleRough = (worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const glowDiscTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 明亮雪瓷、大理石、香槟金与融冰共用精制材质
  const snowPorcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf6faff,
    emissive: new THREE.Color(0x27426b),
    emissiveIntensity: 0.22,
    bumpMap: marbleBump,
    bumpScale: 0.014,
    roughnessMap: marbleRough,
    roughness: 0.26,
    metalness: 0.05,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  }));

  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6effa,
    emissive: new THREE.Color(0x223b62),
    emissiveIntensity: 0.22,
    bumpMap: ashlarBump,
    bumpScale: 0.020,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xefd07c,
    emissive: new THREE.Color(0x6e5218),
    emissiveIntensity: 0.24,
    roughness: 0.24,
    metalness: 0.88,
  }));

  const iceSlateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x567aa8,
    emissive: new THREE.Color(0x1e3a68),
    emissiveIntensity: 0.26,
    roughness: 0.44,
    metalness: 0.22,
  }));

  const clearIceRimMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdaf3ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.80,
  }));

  const whiteFlowerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.30,
    roughness: 0.34,
    metalness: 0.02,
  }));

  const springStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: new THREE.Color(0x166534),
    emissiveIntensity: 0.26,
    roughness: 0.54,
    metalness: 0.02,
  }));

  const goldStamenMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfef08a,
  }));

  const darkSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b485c,
    roughness: 0.90,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const prayerRibbons = [];
  const snowbellGroups = [];

  /* ==========================================================================
   * 【1080p 审图纠偏】可逆替换原场景火油引火盆 3 枚粗糙硬圆锥火焰为柔和流体暖金焰
   * （仅记录 prevVisible 于 dispose() 100% 复原，绝不触碰任何出口/交互/NPC）
   * ========================================================================== */
  const restoredCones = [];
  let brazierLightRef = null;
  if (built && built.group && Array.isArray(built.group.children)) {
    for (let i = 0; i < built.group.children.length; i++) {
      const child = built.group.children[i];
      if (
        child &&
        child.isGroup &&
        child.position &&
        Math.abs(child.position.x - (-9.8)) < 0.2 &&
        Math.abs(child.position.z - (-1.8)) < 0.2 &&
        Array.isArray(child.children)
      ) {
        for (let k = 0; k < child.children.length; k++) {
          const sub = child.children[k];
          if (
            sub &&
            sub.isGroup &&
            sub.position &&
            Math.abs(sub.position.x - 0.15) < 0.15 &&
            Math.abs(sub.position.z - 1.08) < 0.15 &&
            Array.isArray(sub.children)
          ) {
            for (let m = 0; m < sub.children.length; m++) {
              const item = sub.children[m];
              if (item && item.isPointLight) {
                brazierLightRef = item;
              } else if (
                item &&
                item.isMesh &&
                item.geometry &&
                item.geometry.type === 'ConeGeometry' &&
                item.material &&
                item.material.type === 'MeshBasicMaterial'
              ) {
                restoredCones.push({ obj: item, prevVisible: item.visible });
                item.visible = false;
              }
            }
          }
        }
      }
    }
  }

  const softBrazierFlame = createSoftBrazierFlame(THREE, tracker, glowDiscTex);
  softBrazierFlame.group.position.set(-9.65, 0.56, -0.72);
  group.add(softBrazierFlame.group);

  /* ==========================================================================
   * 【R5 · 英雄小景 1】雪中白花簇与精雕白石融冰花坛（4 处破雪白冬花与早春白铃）
   * ========================================================================== */
  const basinProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.38, 0.08),
    new THREE.Vector2(0.56, 0.22),
    new THREE.Vector2(0.62, 0.34),
    new THREE.Vector2(0.57, 0.36),
    new THREE.Vector2(0.48, 0.24),
    new THREE.Vector2(0.002, 0.24),
  ];
  const basinGeo = tracker.geo(new THREE.LatheGeometry(basinProfile, 12));
  const basinGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.60, 0.016, 8, 24));
  const basinSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.50, 0.44, 0.06, 12));
  const iceShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  const bellPetalGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.095, 6, 1, true));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));

  function buildSnowbellSprig(height, leanAngle, rotY) {
    const sg = new THREE.Group();
    sg.rotation.y = rotY;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.32, height * 0.65, 0),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.72, height, 0),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.92, height * 0.88, 0),
    ]);
    const stem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.009, 5, false)),
      springStemMat
    );
    const tip = stemCurve.getPoint(1);
    const bell = new THREE.Mesh(bellPetalGeo, whiteFlowerMat);
    bell.position.set(tip.x, tip.y - 0.03, tip.z);
    bell.rotation.z = leanAngle * 0.35;
    const stamen = new THREE.Mesh(stamenGeo, goldStamenMat);
    stamen.position.set(tip.x, tip.y - 0.065, tip.z);
    sg.add(stem, bell, stamen);
    return sg;
  }

  function buildWhiteBlossomIcePlanter({ x, z, scale = 1.0, seed = 101 }) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);

    const basin = new THREE.Mesh(basinGeo, snowPorcelainMat);
    basin.castShadow = true;
    basin.receiveShadow = true;

    const goldRim = new THREE.Mesh(basinGoldRimGeo, champagneGoldMat);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.34;

    const soil = new THREE.Mesh(basinSoilGeo, darkSoilMat);
    soil.position.y = 0.27;

    pg.add(
      basin,
      goldRim,
      soil,
      H.createContactShadowDecal(tracker, { w: 1.56, d: 1.56, opacity: 0.42 })
    );

    // 盆沿透亮融冰边沿晶块
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seed * 0.2;
      const shard = new THREE.Mesh(iceShardGeo, clearIceRimMat);
      shard.position.set(Math.cos(a) * 0.55, 0.31, Math.sin(a) * 0.55);
      shard.scale.set(1.2, 0.52, 0.72);
      shard.rotation.set(0.25, a, -0.35);
      pg.add(shard);
    }

    // 破雪盛放的纯白冬花主簇 + 初青嫩枝
    const whiteCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 1.08,
      height: 0.62,
      depth: 1.08,
      layers: 7,
      color: 0xf8fdff,
      seed,
      swayAmp: 0.042,
      withShadow: false,
    });
    whiteCluster.position.y = 0.28;

    const greenShoots = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'ivy',
      width: 0.86,
      height: 0.46,
      depth: 0.86,
      layers: 5,
      color: 0xd1fae5,
      seed: seed + 13,
      swayAmp: 0.038,
      withShadow: false,
    });
    greenShoots.position.y = 0.27;

    // 5 枝精雕 3D 早春白铃雪滴花探出花坛
    const bellHolder = new THREE.Group();
    bellHolder.position.y = 0.28;
    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2 + seed * 0.3;
      const sprig = buildSnowbellSprig(0.42 + (b % 3) * 0.09, 0.42 + (b % 2) * 0.14, ang);
      sprig.position.set(Math.cos(ang) * 0.16, 0, Math.sin(ang) * 0.16);
      bellHolder.add(sprig);
    }
    snowbellGroups.push({ group: bellHolder, phase: seed * 0.43 });

    pg.add(whiteCluster, greenShoots, bellHolder);
    foliageItems.push(whiteCluster, greenShoots);
    group.add(pg);
  }

  // 3 处外翼白石融冰白花坛（严避中央视觉走廊、所有裂口、圣剑基座与出口）
  buildWhiteBlossomIcePlanter({ x: -6.95, z: 2.02, scale: 0.94, seed: 201 });
  buildWhiteBlossomIcePlanter({ x: 0.45, z: 2.22, scale: 0.90, seed: 202 });
  buildWhiteBlossomIcePlanter({ x: 12.65, z: 1.72, scale: 0.94, seed: 204 });

  /* ==========================================================================
   * 【R5 · 英雄小景 2】单一精雕哥特覆雪白石安魂供奉长凳祭坛（x: -1.90, z: 2.06）
   * 彻底淘汰 3-box 宜家板凳、咖啡圆桌与洗衣机方柜；S 形卷涡哥特雕花石腿 + 倒角线脚石板 +
   * 东端一体斜坡哥特手札读经台，距希尔维亚 (-4.0, 1.05) 达 2.33m 绝不撞腿！
   * （已彻底删除全部 4 盏重复 carvedLanternSpecs，彻底消除 9 灯柱森林！）
   * ========================================================================== */
  const teaAltarGroup = new THREE.Group();
  teaAltarGroup.name = 'requiem_tea_altar';
  teaAltarGroup.position.set(-1.90, 0, 2.06);
  teaAltarGroup.rotation.y = -0.16;
  group.add(teaAltarGroup);

  teaAltarGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.32, d: 0.98, opacity: 0.42, shape: 'rect' })
  );

  // 1) 倒角阶梯基座（ExtrudeGeometry 切角八边形底台，零裸方盒）
  const plinthShape = new THREE.Shape();
  const pw = 0.98, pd = 0.32, ch = 0.08;
  plinthShape.moveTo(-pw + ch, -pd);
  plinthShape.lineTo(pw - ch, -pd);
  plinthShape.lineTo(pw, -pd + ch);
  plinthShape.lineTo(pw, pd - ch);
  plinthShape.lineTo(pw - ch, pd);
  plinthShape.lineTo(-pw + ch, pd);
  plinthShape.lineTo(-pw, pd - ch);
  plinthShape.lineTo(-pw, -pd + ch);
  plinthShape.closePath();
  const altarPlinthGeo = tracker.geo(new THREE.ExtrudeGeometry(plinthShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  altarPlinthGeo.rotateX(-Math.PI * 0.5);
  altarPlinthGeo.translate(0, 0.022, 0);
  const altarPlinth = new THREE.Mesh(altarPlinthGeo, carvedMarbleMat);
  altarPlinth.receiveShadow = true;
  teaAltarGroup.add(altarPlinth);

  // 2) 两座雕塑 S 形哥特卷涡雕花石腿（Curved Volute Legs，ExtrudeGeometry）
  const voluteLegShape = new THREE.Shape();
  voluteLegShape.moveTo(-0.24, 0.0);
  voluteLegShape.bezierCurveTo(-0.25, 0.14, -0.14, 0.22, -0.18, 0.38);
  voluteLegShape.bezierCurveTo(-0.22, 0.46, -0.27, 0.50, -0.25, 0.54);
  voluteLegShape.lineTo(0.25, 0.54);
  voluteLegShape.bezierCurveTo(0.27, 0.50, 0.22, 0.46, 0.18, 0.38);
  voluteLegShape.bezierCurveTo(0.14, 0.22, 0.25, 0.14, 0.24, 0.0);
  voluteLegShape.closePath();
  const voluteLegGeo = tracker.geo(new THREE.ExtrudeGeometry(voluteLegShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.020,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  voluteLegGeo.rotateY(Math.PI * 0.5);
  voluteLegGeo.translate(-0.06, 0.10, 0);

  [-0.68, 0.68].forEach((lx) => {
    const leg = new THREE.Mesh(voluteLegGeo, carvedMarbleMat);
    leg.position.x = lx;
    leg.castShadow = true;
    leg.receiveShadow = true;
    teaAltarGroup.add(leg);
  });

  // 中央镂空哥特双尖拱石楣连梁
  const stretcherShape = new THREE.Shape();
  stretcherShape.moveTo(-0.62, 0.0);
  stretcherShape.lineTo(0.62, 0.0);
  stretcherShape.lineTo(0.62, 0.24);
  stretcherShape.lineTo(-0.62, 0.24);
  stretcherShape.closePath();
  [-0.28, 0.28].forEach((hx) => {
    const archH = new THREE.Path();
    archH.moveTo(hx - 0.18, 0.03);
    archH.lineTo(hx - 0.18, 0.11);
    archH.quadraticCurveTo(hx, 0.22, hx + 0.18, 0.11);
    archH.lineTo(hx + 0.18, 0.03);
    archH.closePath();
    stretcherShape.holes.push(archH);
  });
  const stretcherGeo = tracker.geo(new THREE.ExtrudeGeometry(stretcherShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  stretcherGeo.translate(0, 0.36, -0.04);
  const stretcher = new THREE.Mesh(stretcherGeo, carvedMarbleMat);
  stretcher.castShadow = true;
  teaAltarGroup.add(stretcher);

  // 3) 多重倒角线脚雪瓷石桌面（Beveled Molded Slab + 暖金镶线）
  const topSlabShape = new THREE.Shape();
  const tw = 1.02, td = 0.34, tch = 0.07;
  topSlabShape.moveTo(-tw + tch, -td);
  topSlabShape.lineTo(tw - tch, -td);
  topSlabShape.lineTo(tw, -td + tch);
  topSlabShape.lineTo(tw, td - tch);
  topSlabShape.lineTo(tw - tch, td);
  topSlabShape.lineTo(-tw + tch, td);
  topSlabShape.lineTo(-tw, td - tch);
  topSlabShape.lineTo(-tw, -td + tch);
  topSlabShape.closePath();
  const topSlabGeo = tracker.geo(new THREE.ExtrudeGeometry(topSlabShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  topSlabGeo.rotateX(-Math.PI * 0.5);
  topSlabGeo.translate(0, 0.64, 0);
  const topSlab = new THREE.Mesh(topSlabGeo, snowPorcelainMat);
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  teaAltarGroup.add(topSlab);

  const goldMoldingGeo = tracker.geo(new THREE.ExtrudeGeometry(plinthShape, {
    depth: 0.018,
    bevelEnabled: false,
  }));
  goldMoldingGeo.rotateX(-Math.PI * 0.5);
  goldMoldingGeo.translate(0, 0.618, 0);
  const goldMolding = new THREE.Mesh(goldMoldingGeo, champagneGoldMat);
  teaAltarGroup.add(goldMolding);

  // 4) 东端一体精雕哥特手札斜坡读经架（与长凳无缝一体，零方箱感！）
  const lecternSideShape = new THREE.Shape();
  lecternSideShape.moveTo(-0.20, 0);
  lecternSideShape.lineTo(0.20, 0);
  lecternSideShape.lineTo(0.18, 0.07);
  lecternSideShape.lineTo(-0.16, 0.19);
  lecternSideShape.closePath();
  const lecternSideGeo = tracker.geo(new THREE.ExtrudeGeometry(lecternSideShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  }));
  lecternSideGeo.rotateY(Math.PI * 0.5);
  [0.24, 0.72].forEach((cx) => {
    const cheek = new THREE.Mesh(lecternSideGeo, carvedMarbleMat);
    cheek.position.set(cx, 0.72, 0.0);
    teaAltarGroup.add(cheek);
  });
  const lecternBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.028, 0.40)), snowPorcelainMat);
  lecternBoard.position.set(0.49, 0.82, 0.01);
  lecternBoard.rotation.x = 0.28;
  teaAltarGroup.add(lecternBoard);

  // 翻开的雪国追忆手札稳放于东端斜坡读经台上
  const memorialJournal = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.66,
    seed: 91,
    withShadow: false,
  });
  memorialJournal.position.set(0.47, 0.84, 0.02);
  memorialJournal.rotation.set(0.26, 0.0, 0);
  teaAltarGroup.add(memorialJournal);

  // 西端稳放雪瓷清茶与悼念白铃小花瓶
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.76,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf8fcff,
    goldColor: 0xefd07c,
    accentBlue: 0x3b82f6,
  });
  teaService.position.set(-0.56, 0.73, 0.02);
  teaService.rotation.y = 0.24;
  teaAltarGroup.add(teaService);

  const vaseGroup = new THREE.Group();
  vaseGroup.position.set(-0.14, 0.73, -0.10);
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.078, 0.075),
    new THREE.Vector2(0.060, 0.15),
    new THREE.Vector2(0.040, 0.20),
    new THREE.Vector2(0.052, 0.23),
  ];
  const vaseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 14)), snowPorcelainMat);
  const vaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.006, 6, 16)), champagneGoldMat);
  vaseRing.rotation.x = Math.PI * 0.5;
  vaseRing.position.y = 0.13;
  vaseGroup.add(vaseMesh, vaseRing);
  for (let i = 0; i < 4; i++) {
    const sprig = buildSnowbellSprig(0.22 + (i % 2) * 0.06, 0.42, (i / 4) * Math.PI * 2 + 0.4);
    sprig.position.y = 0.19;
    vaseGroup.add(sprig);
  }
  teaAltarGroup.add(vaseGroup);
  snowbellGroups.push({ group: vaseGroup, phase: 3.14 });

  /* ==========================================================================
   * 【R5 · 英雄小景 3】露天精雕哥特雪石安魂铭碑与斜坡石 lectern（x: 7.35, z: -2.52）
   * 彻底移离希尔维亚中轴，淘汰公交站棚、画廊顶灯条与星图 seed: 9！
   * ========================================================================== */
  const pavilionGroup = new THREE.Group();
  pavilionGroup.name = 'requiem_memorial_pavilion';
  pavilionGroup.position.set(7.35, 0, -2.52);
  pavilionGroup.rotation.y = -0.32;
  group.add(pavilionGroup);

  pavilionGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.56, d: 1.18, opacity: 0.40, shape: 'rect' })
  );

  // 两阶切角雪石碑座
  const stBaseShape = new THREE.Shape();
  stBaseShape.moveTo(-0.56, -0.34);
  stBaseShape.lineTo(0.56, -0.34);
  stBaseShape.lineTo(0.64, -0.24);
  stBaseShape.lineTo(0.64, 0.24);
  stBaseShape.lineTo(0.56, 0.34);
  stBaseShape.lineTo(-0.56, 0.34);
  stBaseShape.lineTo(-0.64, 0.24);
  stBaseShape.lineTo(-0.64, -0.24);
  stBaseShape.closePath();
  const stBaseGeo = tracker.geo(new THREE.ExtrudeGeometry(stBaseShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  }));
  stBaseGeo.rotateX(-Math.PI * 0.5);
  stBaseGeo.translate(0, 0.025, 0);
  const stBase = new THREE.Mesh(stBaseGeo, carvedMarbleMat);
  stBase.receiveShadow = true;
  const stStep = new THREE.Mesh(stBaseGeo, snowPorcelainMat);
  stStep.scale.set(0.84, 0.72, 0.80);
  stStep.position.y = 0.18;
  pavilionGroup.add(stBase, stStep);

  // 露天哥特尖拱雪石铭碑本体（ExtrudeGeometry 优雅三叶尖拱 + 内凹浮雕框）
  const steleBodyShape = new THREE.Shape();
  steleBodyShape.moveTo(-0.48, 0);
  steleBodyShape.lineTo(-0.48, 1.32);
  steleBodyShape.quadraticCurveTo(-0.42, 1.78, 0, 2.04);
  steleBodyShape.quadraticCurveTo(0.42, 1.78, 0.48, 1.32);
  steleBodyShape.lineTo(0.48, 0);
  steleBodyShape.closePath();
  const steleBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(steleBodyShape, {
    depth: 0.20,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.032,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  steleBodyGeo.translate(0, 0.30, -0.10);
  const steleBody = new THREE.Mesh(steleBodyGeo, snowPorcelainMat);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  pavilionGroup.add(steleBody);

  // 立体镂空哥特石龛外框（包裹手刻白石安魂诗碑，深雕立体光影！）
  const nicheOuter = new THREE.Shape();
  nicheOuter.moveTo(-0.45, 0.10);
  nicheOuter.lineTo(-0.45, 1.30);
  nicheOuter.quadraticCurveTo(-0.38, 1.70, 0, 1.94);
  nicheOuter.quadraticCurveTo(0.38, 1.70, 0.45, 1.30);
  nicheOuter.lineTo(0.45, 0.10);
  nicheOuter.closePath();
  const nicheInner = new THREE.Path();
  nicheInner.moveTo(-0.33, 0.22);
  nicheInner.lineTo(-0.33, 1.24);
  nicheInner.quadraticCurveTo(-0.27, 1.56, 0, 1.75);
  nicheInner.quadraticCurveTo(0.27, 1.56, 0.33, 1.24);
  nicheInner.lineTo(0.33, 0.22);
  nicheInner.closePath();
  nicheOuter.holes.push(nicheInner);
  const nicheFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(nicheOuter, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  nicheFrameGeo.translate(0, 0.30, 0.08);
  const nicheFrame = new THREE.Mesh(nicheFrameGeo, carvedMarbleMat);
  nicheFrame.castShadow = true;
  pavilionGroup.add(nicheFrame);

  // 嵌入哥特石龛内的手刻白石安魂铭碑浮雕面
  const verseTex = createRequiemVerseTex(THREE, tracker);
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: verseTex,
    color: 0xffffff,
    emissive: new THREE.Color(0x28436b),
    emissiveIntensity: 0.22,
    roughness: 0.52,
    metalness: 0.05,
  }));
  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.68, 1.18)), steleFaceMat);
  steleFace.position.set(0, 1.16, 0.132);
  pavilionGroup.add(steleFace);

  // 碑顶淡金星芒尖饰 + 碑前低矮哥特雕花石读经托
  const steleFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), champagneGoldMat);
  steleFinial.scale.set(0.72, 1.48, 0.72);
  steleFinial.position.set(0, 2.46, 0);
  const lecternPed = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.16, 0.56, 8)), carvedMarbleMat);
  lecternPed.position.set(0, 0.44, 0.42);
  const lecternSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.04, 0.36)), snowPorcelainMat);
  lecternSlope.position.set(0, 0.74, 0.44);
  lecternSlope.rotation.x = 0.38;
  pavilionGroup.add(steleFinial, lecternPed, lecternSlope);

  const pavFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 0.96,
    height: 0.38,
    depth: 0.34,
    layers: 5,
    color: 0xf4faff,
    seed: 309,
    swayAmp: 0.036,
    withShadow: false,
  });
  pavFlowers.position.set(0, 0.20, 0.42);
  pavilionGroup.add(pavFlowers);
  foliageItems.push(pavFlowers);

  /* ==========================================================================
   * 【R6】次级微细节与破冰生机
   *   - 初雪消融处冒头的白花与嫩绿草叶
   *   - 石径边散落的纯白落瓣、透亮小冰晶、被晨风轻掀的手札纸页
   *   - 4 处迷你白石安魂祈愿石堆与晨风轻扬的银蓝祈愿丝带
   * ========================================================================== */

  // 1. 破雪而出的低矮白花与初青嫩草簇（点缀水镜边缘、圣剑外沿与风神石阶）
  const sproutSpots = [
    { x: 0.22, z: 1.15, style: 'frostBloom', color: 0xf8fdff, w: 0.88, h: 0.40, seed: 401 },
    { x: 3.45, z: 1.25, style: 'ivy', color: 0xcffce0, w: 0.78, h: 0.34, seed: 402 },
    { x: -5.65, z: -1.12, style: 'frostBloom', color: 0xf4fbff, w: 0.84, h: 0.38, seed: 403 },
    { x: -5.25, z: -1.35, style: 'ivy', color: 0xd1fae5, w: 0.68, h: 0.32, seed: 404 },
    { x: 6.22, z: 1.52, style: 'frostBloom', color: 0xf8fdff, w: 0.86, h: 0.40, seed: 405 },
    { x: 8.85, z: 1.38, style: 'ivy', color: 0xcffce0, w: 0.74, h: 0.34, seed: 406 },
    { x: 13.45, z: -0.65, style: 'frostBloom', color: 0xf6fbff, w: 0.82, h: 0.38, seed: 407 },
  ];
  for (let i = 0; i < sproutSpots.length; i++) {
    const sp = sproutSpots[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: sp.style,
      width: sp.w,
      height: sp.h,
      depth: sp.w * 0.88,
      layers: 5,
      color: sp.color,
      seed: sp.seed,
      swayAmp: 0.04,
      withShadow: false,
    });
    cl.position.set(sp.x, 0.0, sp.z);
    group.add(cl);
    foliageItems.push(cl);
  }

  // 2. 地面自然散落微细节（严避 4 处冰镜水池与中央行道，仅点缀外缘与祭坛旁）
  const scatterSpecs = [
    // 纯白落瓣：环绕祭坛长凳外缘、圣剑外沿与老霁剑旁
    { x: -1.90, z: 2.38, opts: { type: 'petals', count: 16, radius: 1.25, scale: 0.90, color: 0xf6fbff, y: 0.036, seed: 502 } },
    { x: 5.95,  z: 2.28, opts: { type: 'petals', count: 14, radius: 1.45, scale: 0.88, color: 0xf8fcff, y: 0.036, seed: 503 } },
    { x: 13.45, z: 1.45, opts: { type: 'petals', count: 14, radius: 1.35, scale: 0.88, color: 0xf4fbff, y: 0.036, seed: 504 } },
    // 透亮融冰小冰晶石子：仅沿最外侧步道边缘散布，绝不散入中路与水池
    { x: -10.5, z: -2.42, opts: { type: 'pebbles', count: 16, width: 5.5, depth: 0.45, scale: 0.72, color: 0xbde0fe, seed: 601 } },
    { x: 11.2,  z: 2.45,  opts: { type: 'pebbles', count: 16, width: 6.2, depth: 0.45, scale: 0.72, color: 0xc8e7ff, seed: 602 } },
    // 晨风轻掀的追忆手札纸页：祭坛长凳干燥雪边与铭碑旁
    { x: -1.35, z: 2.22, opts: { type: 'papers', count: 4, radius: 0.65, scale: 0.82, color: 0x3b82f6, y: 0.037, seed: 701 } },
    { x: 7.45,  z: -1.95, opts: { type: 'papers', count: 4, radius: 0.65, scale: 0.80, color: 0x60a5fa, y: 0.037, seed: 702 } },
    // 步道最外缘零星柔软融雪积块
    { x: -13.2, z: 2.38, opts: { type: 'snow', count: 8, width: 4.2, depth: 0.65, scale: 0.60, color: 0xf0f8ff, seed: 801 } },
    { x: 11.4,  z: 2.35, opts: { type: 'snow', count: 8, width: 4.2, depth: 0.65, scale: 0.60, color: 0xf0f8ff, seed: 802 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // 3. 3 处外缘白石祈愿石堆与晨风轻拂的银蓝/雪白祈愿丝带（cairnSpecs[0] 已移离圣剑阶前！）
  const cairnStoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.14, 1));
  const ribbonMatBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.28,
    roughness: 0.52,
    side: THREE.DoubleSide,
  }));
  const ribbonMatWhite = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fdff,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.26,
    roughness: 0.50,
    side: THREE.DoubleSide,
  }));

  const cairnSpecs = [
    { x: -7.95, z: 1.88, ry: 0.42, blue: false, phase: 0.4 },
    { x: 8.85,  z: 1.72, ry: -0.22, blue: true, phase: 2.1 },
    { x: 13.38, z: -0.28, ry: -0.50, blue: false, phase: 4.0 },
  ];

  for (let i = 0; i < cairnSpecs.length; i++) {
    const cs = cairnSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);
    cg.rotation.y = cs.ry;

    // 3 枚叠放圆润雪白鹅卵祈愿石
    for (let s = 0; s < 3; s++) {
      const st = new THREE.Mesh(cairnStoneGeo, s === 1 ? carvedMarbleMat : snowPorcelainMat);
      const rSc = 1.15 - s * 0.26;
      st.scale.set(rSc * 1.15, 0.52, rSc);
      st.position.set((s - 1) * 0.02, 0.06 + s * 0.11, 0);
      cg.add(st);
    }

    // 细长冰银立签与迎风轻扬丝带
    const stake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.015, 0.68, 6)), champagneGoldMat);
    stake.position.set(0.02, 0.36, 0);
    cg.add(stake);

    const ribGeo = tracker.geo(new THREE.PlaneGeometry(0.52, 0.085, 8, 1));
    ribGeo.translate(0.26, 0, 0);
    const ribPos = ribGeo.attributes.position;
    const ribRestZ = new Float32Array(ribPos.count);
    for (let v = 0; v < ribPos.count; v++) ribRestZ[v] = ribPos.getZ(v);

    const ribbon = new THREE.Mesh(ribGeo, cs.blue ? ribbonMatBlue : ribbonMatWhite);
    ribbon.position.set(0.02, 0.62, 0);
    cg.add(ribbon, H.createContactShadowDecal(tracker, { w: 0.56, d: 0.56, opacity: 0.32 }));
    group.add(cg);

    prayerRibbons.push({ geo: ribGeo, restZ: ribRestZ, phase: cs.phase });
  }

  /* ==========================================================================
   * 【R7】小景局部暖金光尘（环绕祭茶席与纪念画碑轻盈上升）
   * ========================================================================== */
  const altarMotes = H.createSunbeamDustMotes(tracker, {
    count: 54,
    width: 5.4,
    height: 3.6,
    depth: 4.8,
    colors: [0xfde68a, 0xfffbeb, 0xf8fbff, 0xbae6fd],
    size: 19,
    opacity: 0.72,
    speed: 0.26,
    seed: 977,
  });
  altarMotes.position.set(-3.15, 1.85, -0.15);
  group.add(altarMotes);

  /* ==========================================================================
   * 【R8】新增 2 处原著终章「破冰终章·告别与新生」克制温情 [E] 微交互
   *   1) requiem_mirror_sky      @ (1.85, 1.52)   r = 1.55（中央安魂冰镜水池南缘）
   *   2) requiem_blossom_journal @ (-3.25, 1.38)  r = 1.55（祭茶席、安魂白花与追忆手札旁）
   *   均严格落在 walkBounds(x∈[-18.5,18.5], z∈[-2.5,2.6])内，
   *   与既有 2 出口、5 交互、1 NPC 间距均 > 2.7m，零冲突。
   * ========================================================================== */
  const fxState = {
    mirrorBurstTimer: 0,
    mirrorBurstTotal: 4.2,
    mirrorDialogIdx: 0,

    journalBurstTimer: 0,
    journalBurstTotal: 4.4,
    journalDialogIdx: 0,
  };

  const mirrorSkyLines = [
    '融雪汇成的浅池意外地平，连高空散开的淡金色云边都倒映得很清楚。冰面下还沉着几片细碎的雪壳，被风推得轻轻碰在一起，发出一声极轻的脆响。',
    '伸手拂过水面，凉意比先前淡了不少。刚才还让人喘不过气的凛风停了，山谷里安静得能听见远处冰棱融化、一滴一滴落进雪堆里的声音。',
    '水镜里映出的天色是干净的银蓝色。……等回到赫兰城，大概该先去买几条厚实些的披肩，再把艾诺和大家约出来，安安稳稳喝上一壶热茶。',
    '涟漪一圈圈荡到雪岸边就散了。漫长的冬天好像真的在不知不觉间退到了山脊后面，脚边湿润的碎石缝里，已经能闻到一点泥土和融雪混在一起的味道。',
  ];

  const blossomJournalLines = [
    '融冰沿边冒出了一簇细小的纯白冬花，花瓣上还挂着半化未化的晨露。石桌上的两只雪瓷茶杯里，清茶尚带余温，其中一只安静地朝向盆地深处。',
    '摊开的雪国手札用铜书签压住了被风掀起的纸页，墨迹很淡，只记着几段北境的日期与守军轮值的名字。……纸角沾了一点早已干透的雪水痕迹。',
    '指尖轻轻碰过花萼，几片素白花瓣被晨风带起，慢慢飘向远处的冰崖。不远处的石碑上刻着几行浅字，没有华丽的辞藻，只祝愿留在这里的人都能安稳睡去。',
    '暖金色的光尘在白花和茶盏之间缓缓浮起。把没合上的手札替主人理平压好后，忽然觉得往后的路，大概真的可以像从前想的那样，走得慢一点、悠闲一点了。',
  ];

  // 走近显形交互地标光环（隐藏半空悬浮菱钻、绝不落于家具下方！）
  function addPropInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.58, isPortal: false });
    mk.group.position.set(x, 0, z);
    const ringMesh = mk.group.children && mk.group.children[0];
    const gemMesh = mk.group.children && mk.group.children[1];
    if (gemMesh) gemMesh.visible = false;
    const ringMat = ringMesh && ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity
      ? ringMesh.material
      : null;
    const baseOp = ringMat ? ringMat.uniforms.uOpacity.value : 0.26;
    group.add(mk.group);
    interactMarkers.push({ mk, x, z, ringMat, baseOp });
  }
  addPropInteractMarker(1.85, 1.92, 0xbae6fd);   // 中央冰镜水池南岸干雪边
  addPropInteractMarker(-2.05, 1.28, 0xfde68a);  // 哥特安魂供奉长凳祭坛正前方（零穿家具）

  const interactables = [
    {
      id: 'requiem_mirror_sky',
      label: '驻足凝视冰镜水池中初晴的天光',
      prompt: '按 [E] 驻足凝视冰镜水池中初晴的天光',
      x: 1.85,
      z: 1.92,
      radius: 1.55,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.mirrorBurstTimer = fxState.mirrorBurstTotal;
        playSfx('water');
        scheduleEvent(0.28, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.2, x: 1.85, y: 1.25, z: 0.72 });

        const msg = mirrorSkyLines[fxState.mirrorDialogIdx % mirrorSkyLines.length];
        fxState.mirrorDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'requiem_blossom_journal',
      label: '轻触破雪盛放的安魂白花与手札',
      prompt: '按 [E] 轻触破雪盛放的安魂白花 · 翻看雪国手札',
      x: -2.05,
      z: 1.28,
      radius: 1.55,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.journalBurstTimer = fxState.journalBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.26, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.0, x: -1.90, y: 1.35, z: 2.06 });

        const msg = blossomJournalLines[fxState.journalDialogIdx % blossomJournalLines.length];
        fxState.journalDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 实时动态更新循环 update(dt, elapsed, env)（严格零每帧分配）与完整释放 dispose()
   * ========================================================================== */
  const flutterEnv = { windStrength: 0.35 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.1);
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.30;
    const rain = safeEnv.rainIntensity || 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动延迟音效事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 微交互光效平滑衰减
    let mirrorBoost = 0;
    if (fxState.mirrorBurstTimer > 0) {
      fxState.mirrorBurstTimer = Math.max(0, fxState.mirrorBurstTimer - safeDt);
      mirrorBoost = Math.sin((1 - fxState.mirrorBurstTimer / fxState.mirrorBurstTotal) * Math.PI);
    }
    let journalBoost = 0;
    if (fxState.journalBurstTimer > 0) {
      fxState.journalBurstTimer = Math.max(0, fxState.journalBurstTimer - safeDt);
      journalBoost = Math.sin((1 - fxState.journalBurstTimer / fxState.journalBurstTotal) * Math.PI);
    }

    // 3. 柔和多层流体引火盆长明焰同步原引火盆开关光强
    const brazierInt = brazierLightRef ? brazierLightRef.intensity : 0.35;
    const flameLevel = THREE.MathUtils.clamp((brazierInt - 0.15) / 4.2, 0.16, 1.0);
    softBrazierFlame.mat.uniforms.uTime.value = elapsed;
    softBrazierFlame.mat.uniforms.uStrength.value = flameLevel;
    softBrazierFlame.haloMat.opacity = 0.18 + flameLevel * 0.44;
    const fSc = 0.62 + flameLevel * 0.56;
    softBrazierFlame.group.scale.set(fSc, 0.52 + flameLevel * 0.68, fSc);

    // 4. 雪瓷清茶温热白汽与手札铜书签微动（已删除重复 4 盏雕花灯柱与画廊灯条！）
    steamClock += safeDt * (1.0 + journalBoost * 1.05);
    teaService.update(steamClock);
    memorialJournal.update(elapsed);

    // 5. 雪中白花簇、3D 白铃雪滴花与祈愿丝带轻风柔摆
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const bellAmp = 0.03 + wind * 0.055;
    for (let i = 0; i < snowbellGroups.length; i++) {
      const sg = snowbellGroups[i];
      sg.group.rotation.z = Math.sin(elapsed * 1.9 + sg.phase) * bellAmp;
      sg.group.rotation.x = Math.cos(elapsed * 1.4 + sg.phase) * bellAmp * 0.6;
    }

    const ribAmp = 0.035 + wind * 0.075 + (mirrorBoost + journalBoost) * 0.03;
    for (let i = 0; i < prayerRibbons.length; i++) {
      const pr = prayerRibbons[i];
      const posAttr = pr.geo.attributes.position;
      for (let v = 0; v < posAttr.count; v++) {
        const vx = posAttr.getX(v);
        const weight = Math.max(0, Math.min(1, vx / 0.52));
        const wave = Math.sin(elapsed * (3.2 + wind * 2.4) - vx * 8.5 + pr.phase) * ribAmp * weight * weight;
        posAttr.setZ(v, pr.restZ[v] + wave);
      }
      posAttr.needsUpdate = true;
    }

    // 6. 地面落瓣与手札纸页随晨风轻掀（复用 flutterEnv 杜绝逐帧 GC）
    flutterEnv.windStrength = (mirrorBoost > 0.05 || journalBoost > 0.05)
      ? Math.max(wind, 0.52)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 7. 局部暖金破冰光尘与走近显形交互提示光环
    altarMotes.update(safeDt, elapsed, safeEnv);
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -4.0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.05;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = Math.hypot(px - im.x, pz - im.z);
      const prox = THREE.MathUtils.clamp((4.0 - dist) / 1.8, 0, 1);
      const smoothProx = prox * prox * (3 - 2 * prox);
      im.mk.group.visible = smoothProx > 0.015;
      if (im.mk.group.visible) {
        im.mk.update(elapsed);
        if (im.ringMat) {
          im.ringMat.uniforms.uOpacity.value = im.baseOp * smoothProx;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = 0; i < restoredCones.length; i++) {
      try {
        restoredCones[i].obj.visible = restoredCones[i].prevVisible;
      } catch (_) {}
    }
    restoredCones.length = 0;
    brazierLightRef = null;

    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    prayerRibbons.length = 0;
    snowbellGroups.length = 0;

    if (group.parent) {
      group.parent.remove(group);
    }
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
