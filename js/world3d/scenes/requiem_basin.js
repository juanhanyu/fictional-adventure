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

export const SCENE_META = {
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

export function buildScene(THREE, ctx) {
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
