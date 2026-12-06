/**
 * js/world3d/layers/requiem_basin/props.js
 * 终章 · 安魂之地（requiem_basin）— 英雄级细致物品景、凿面风化石桌四件套与终章温情微交互层（R5 + R6 + R7 + R8 · R2 精修）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、绝不污染 worldTex 共享贴图、
 * 全部 CanvasTexture 含安全 document 检查、update 热循环零每帧 GC、dispose() 100% 释放与复原。
 *
 * 核心分层内容：
 *   - 同步主场景重构后的立体焦炭体积焰铁火盆（彻底删除纸片交叉火焰平面，仅保留克制温润炉心余晖）
 *   - R5 三组终章英雄级细致物品景：
 *       1) 3 处凿面石雕融冰冰植花坛（外置镶金箍严避穿模 + 低饱和冻霜耐寒冰植 + 立体弯瓣冰百合）
 *       2) 前景核心凿面风化哥特石桌四件套（凿面石纹法线/积雪桌脚 + 立体多瓣半透冰百合花瓶 + 稳置桌内精装烫金古籍手记与鹅毛笔 + 零锯齿黑圈银瓷茶盘茶具）
 *       3) 右翼露天精雕哥特雪石安魂铭碑（拉开间距零互插 + 控曝冷月石材）
 *   - R6 次级耐寒冻霜冰植（零违和高饱和翠绿灌木）、散落落瓣/融冰碎晶/纸页、祈愿石堆丝带
 *   - R7 克制极夜微光尘、茶汽、丝带微摆（零每帧 GC）
 *   - R8 2 处原著终章克制温情 [E] 微交互（严避原场景 2 出口 / 5 交互 / 1 NPC，出生点零发光圈）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * 绘制凿面风化北境寒石 PBR 纹理组（漫反射 + 凹凸 + 粗糙度，彻底告别塑料圆角白方块！）
 */
function createChiseledStoneTextures(THREE, tracker) {
  const w = 512;
  const h = 512;
  const diffC = makeSafeCanvas(w, h);
  const bumpC = makeSafeCanvas(w, h);
  const roughC = makeSafeCanvas(w, h);
  if (!diffC || !bumpC || !roughC) return { map: null, bumpMap: null, roughnessMap: null };

  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  if (!dCtx || !bCtx || !rCtx) return { map: null, bumpMap: null, roughnessMap: null };

  // 1. 冷灰蓝风化花岗石灰岩底色 + 边缘霜蚀过渡
  const baseGrad = dCtx.createLinearGradient(0, 0, w, h);
  baseGrad.addColorStop(0.0, '#8ea2ba');
  baseGrad.addColorStop(0.45, '#7c90aa');
  baseGrad.addColorStop(1.0, '#6a7e98');
  dCtx.fillStyle = baseGrad;
  dCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, w, h);

  // 确定性伪随机生成手工凿痕、风化孔蚀与冰霜细纹
  let s = 45091;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // 2. 块面风化色斑与暗石髓肌理
  for (let i = 0; i < 64; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 18 + rnd() * 52;
    const dark = rnd() > 0.45;
    const g = dCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, dark ? 'rgba(54, 70, 96, 0.24)' : 'rgba(186, 206, 228, 0.20)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    dCtx.fillStyle = g;
    dCtx.beginPath();
    dCtx.arc(x, y, r, 0, Math.PI * 2);
    dCtx.fill();

    bCtx.fillStyle = dark ? 'rgba(92, 92, 92, 0.24)' : 'rgba(164, 164, 164, 0.22)';
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.72, 0, Math.PI * 2);
    bCtx.fill();
  }

  // 3. 密集斜向手工石匠凿痕（chisel tooling striations）
  for (let i = 0; i < 240; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const len = 14 + rnd() * 34;
    const ang = -0.35 + (rnd() - 0.5) * 0.28;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;

    dCtx.strokeStyle = 'rgba(34, 48, 72, 0.34)';
    dCtx.lineWidth = 1.6 + rnd() * 1.4;
    dCtx.beginPath();
    dCtx.moveTo(x, y);
    dCtx.lineTo(x + dx, y + dy);
    dCtx.stroke();

    dCtx.strokeStyle = 'rgba(202, 222, 242, 0.24)';
    dCtx.lineWidth = 1.0;
    dCtx.beginPath();
    dCtx.moveTo(x + 1, y + 1.5);
    dCtx.lineTo(x + dx + 1, y + dy + 1.5);
    dCtx.stroke();

    bCtx.strokeStyle = 'rgba(42, 42, 42, 0.52)';
    bCtx.lineWidth = 2.2;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + dx, y + dy);
    bCtx.stroke();

    bCtx.strokeStyle = 'rgba(218, 218, 218, 0.35)';
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x + 1.2, y + 1.6);
    bCtx.lineTo(x + dx + 1.2, y + dy + 1.6);
    bCtx.stroke();
  }

  // 4. 霜蚀细裂隙与局部冻霜沉积
  for (let i = 0; i < 16; i++) {
    let cx = rnd() * w;
    let cy = rnd() * h;
    dCtx.beginPath();
    bCtx.beginPath();
    rCtx.beginPath();
    dCtx.moveTo(cx, cy);
    bCtx.moveTo(cx, cy);
    rCtx.moveTo(cx, cy);
    for (let k = 0; k < 6; k++) {
      cx += (rnd() - 0.5) * 58;
      cy += (rnd() - 0.5) * 58;
      dCtx.lineTo(cx, cy);
      bCtx.lineTo(cx, cy);
      rCtx.lineTo(cx, cy);
    }
    dCtx.strokeStyle = 'rgba(28, 42, 66, 0.48)';
    dCtx.lineWidth = 1.8;
    dCtx.stroke();
    bCtx.strokeStyle = 'rgba(24, 24, 24, 0.72)';
    bCtx.lineWidth = 2.4;
    bCtx.stroke();
    rCtx.strokeStyle = 'rgba(130, 130, 130, 0.65)';
    rCtx.lineWidth = 3.0;
    rCtx.stroke();
  }

  // 5. 微颗粒风化石砂孔洞
  for (let i = 0; i < 420; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const rad = 0.8 + rnd() * 2.2;
    dCtx.fillStyle = rnd() > 0.38 ? 'rgba(30, 44, 68, 0.34)' : 'rgba(208, 224, 242, 0.28)';
    dCtx.beginPath();
    dCtx.arc(x, y, rad, 0, Math.PI * 2);
    dCtx.fill();

    bCtx.fillStyle = rnd() > 0.42 ? 'rgba(46, 46, 46, 0.45)' : 'rgba(212, 212, 212, 0.36)';
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(diffC);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  return {
    map: tracker.tex(map),
    bumpMap: tracker.tex(bumpMap),
    roughnessMap: tracker.tex(roughnessMap),
  };
}

/**
 * 绘制精装烫金古籍手记翻开双页插画贴图（羊皮纸纹 + 烫金花体首字母 + 手写北境手札墨迹）
 */
function createManuscriptPageTex(THREE, tracker, isRightPage = false, H = null) {
  const c = makeSafeCanvas(256, 320);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润微旧羊皮纸底色（防夜间发白刺眼）
  const bg = ctx.createLinearGradient(isRightPage ? 0 : 256, 0, isRightPage ? 256 : 0, 0);
  bg.addColorStop(0.0, '#9d9382');
  bg.addColorStop(0.14, '#cfc5b2');
  bg.addColorStop(0.88, '#ddd4c2');
  bg.addColorStop(1.0, '#bfb39e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 320);

  // 极细暗金内页饰框
  ctx.strokeStyle = 'rgba(176, 134, 58, 0.58)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 220, 284);
  ctx.strokeStyle = 'rgba(42, 68, 112, 0.30)';
  ctx.lineWidth = 1;
  ctx.strokeRect(24, 24, 208, 272);

  if (!isRightPage) {
    // 左页：枫丹/提瓦特风烫金深蓝星徽方饰 + 异世界花体行文（零英文字母）
    if (H && typeof H.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(ctx, 34, 38, 186, 244, {
        size: 11,
        lineHeight: 19,
        lines: 11,
        color: 'rgba(40, 48, 66, 0.78)',
        titleColor: '#1f3664',
        accentColor: '#d4af5a',
        crestBg: '#1f3664',
        seed: 9601,
        withHeader: false,
        withDivider: false,
        withInitialCrest: true,
        withWaxSeal: false,
      });
    }
  } else {
    // 右页：北境冰百合素描图谱 + 提瓦特花体手记
    const cx = 128;
    const cy = 104;
    ctx.strokeStyle = 'rgba(44, 72, 118, 0.62)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#b48a3e';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 19, cy + Math.sin(a) * 19, 14, 6, a, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (H && typeof H.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(ctx, 36, 170, 184, 112, {
        size: 10,
        lineHeight: 17,
        lines: 5,
        color: 'rgba(40, 48, 66, 0.74)',
        accentColor: '#b48a3e',
        seed: 9602,
        withHeader: false,
        withDivider: false,
        withWaxSeal: true,
        sealColor: '#264a84',
      });
    }
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制古籍书页侧切面分层纹（体现书页厚度与叠页层次）
 */
function createPageEdgesTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 64);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#c8bea8';
  ctx.fillRect(0, 0, 128, 64);
  for (let y = 2; y < 64; y += 3) {
    ctx.fillStyle = (y % 6 === 0) ? 'rgba(92, 80, 62, 0.42)' : 'rgba(232, 224, 206, 0.35)';
    ctx.fillRect(0, y, 128, 1.3);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制手刻雪瓷白石安魂诗碑 CanvasTexture（含安全 document 检查，由 tracker.tex 管理）
 */
function createRequiemVerseTex(THREE, tracker, H = null) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 极北月辉温润冷瓷石底面（克制亮度防夜间刺白）
  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#d8e4f2');
  bg.addColorStop(0.55, '#c6d6ea');
  bg.addColorStop(1, '#b2c6de');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 极淡大理石自然冰纹
  ctx.strokeStyle = 'rgba(116, 146, 184, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(20 + i * 55, 16);
    ctx.bezierCurveTo(60 + i * 42, 180, 140 + i * 24, 320, 350 - i * 32, 496);
    ctx.stroke();
  }

  // 香槟金双层哥特碑框与深皇家蓝内线
  ctx.strokeStyle = '#c5a04a';
  ctx.lineWidth = 5;
  ctx.strokeRect(16, 16, 352, 480);
  ctx.strokeStyle = 'rgba(42, 86, 164, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(26, 26, 332, 460);

  // 顶部银蓝与暖金破晓八芒星雪晶徽记
  const cx = 192;
  const cy = 94;
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
  halo.addColorStop(0, 'rgba(236, 206, 128, 0.45)');
  halo.addColorStop(0.6, 'rgba(148, 198, 240, 0.28)');
  halo.addColorStop(1, 'rgba(148, 198, 240, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#b48c3a';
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
  ctx.fillStyle = '#e8dec2';
  ctx.beginPath();
  ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // 提瓦特/枫丹风纯矢量异世界花体安魂碑铭（深皇家蓝 + 香槟金星菱分隔线，零汉字/英文字母）
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 192, 162, 268, {
      size: 22, color: '#18305a', accentColor: '#c5a04a', align: 'center', seed: 9701, density: 0.76, withFlourish: true,
    });
    H.drawFantasyScript(ctx, 192, 189, 232, {
      size: 11, color: '#4e6a92', accentColor: '#b48c3a', align: 'center', seed: 9702, density: 0.74, withFlourish: true,
    });
  }

  ctx.strokeStyle = 'rgba(182, 142, 58, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(64, 212);
  ctx.lineTo(320, 212);
  ctx.stroke();

  if (H && typeof H.drawFantasyScript === 'function') {
    for (let i = 0; i < 6; i++) {
      H.drawFantasyScript(ctx, 192, 246 + i * 32, 276, {
        size: 16,
        color: '#243a5e',
        accentColor: '#b48c3a',
        align: 'center',
        seed: 9710 + i * 29,
        density: i === 5 ? 0.66 : 0.80,
      });
    }
  }

  // 底部极细白花枝分隔线与北境星铭落款
  ctx.strokeStyle = 'rgba(42, 86, 164, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(96, 444);
  ctx.lineTo(288, 444);
  ctx.stroke();

  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 192, 468, 212, {
      size: 12, color: '#4a648a', accentColor: '#c5a04a', align: 'center', seed: 9799, density: 0.74, withFlourish: true,
    });
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建克制炉心暖琥珀微光（主场景已直接构建多层体积车床火焰与黑焦炭柴堆，此处零交叉纸片平面、严控防过曝！）
 */
function createBrazierEmberAura(THREE, tracker, glowDiscTex) {
  const g = new THREE.Group();
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xf59e3d,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 0.24;
  halo.scale.set(1.12, 0.96, 1);
  g.add(halo);
  return { group: g, haloMat };
}

/**
 * 构建优雅弯曲单瓣冰百合/雪铃兰三维花瓣几何体（6x4 勺状弧面微卷瓣尖，彻底告别纯白折纸圆锥！）
 */
function createCurvedPetalGeo(THREE, tracker, length = 0.068, maxWidth = 0.026, cupDepth = 0.014) {
  const segsU = 4;
  const segsV = 6;
  const cols = segsU + 1;
  const rows = segsV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV; // 0 = 花托基部, 1 = 瓣尖
    // 纺锤形花瓣轮廓（基部窄、中腹饱满、尖端柔收）
    const widthProfile = Math.sin(Math.pow(v, 0.72) * Math.PI) * (1.0 - 0.12 * v);
    const halfW = maxWidth * 0.5 * Math.max(0.06, widthProfile);
    // 沿长度向外优雅弧垂并在瓣尖微微外翻
    const archY = -v * length * 0.92;
    const archZ = Math.sin(v * Math.PI * 0.85) * length * 0.42 + Math.pow(v, 2.4) * length * 0.24;

    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU; // 0..1
      const su = (u - 0.5) * 2.0; // -1..+1
      const x = su * halfW;
      // 勺状横截面内凹弧度
      const cup = (1.0 - su * su) * cupDepth * Math.sin(v * Math.PI);
      const idx = iv * cols + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = archY;
      positions[idx * 3 + 2] = archZ - cup;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建带中央叶脉折脊的弯曲狭长耐寒冰叶几何体（告别直棍绿叶）
 */
function createCurvedFrostLeafGeo(THREE, tracker, length = 0.14, maxWidth = 0.024) {
  const segsU = 2;
  const segsV = 5;
  const cols = segsU + 1;
  const rows = segsV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const indices = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    const halfW = maxWidth * 0.5 * Math.sin(Math.pow(v, 0.78) * Math.PI);
    const y = Math.sin(v * Math.PI * 0.62) * length;
    const z = Math.pow(v, 1.55) * length * 0.65;
    for (let iu = 0; iu <= segsU; iu++) {
      const su = iu - 1; // -1, 0, +1
      const x = su * halfW;
      const fold = (1 - Math.abs(su)) * 0.005 * Math.sin(v * Math.PI);
      const idx = iv * cols + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y - fold;
      positions[idx * 3 + 2] = z + fold;
    }
  }
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }
  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function enhanceProps(THREE, ctx, built) {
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

  // FIX-04：手工凿面风化北境寒石 PBR 材质（用于石桌本体、读经架与花坛石盆，彻底告别光滑塑料圆角方块！）
  const chiseledStoneTex = createChiseledStoneTextures(THREE, tracker);
  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: chiseledStoneTex.map,
    bumpMap: chiseledStoneTex.bumpMap || ashlarBump,
    bumpScale: 0.036,
    roughnessMap: chiseledStoneTex.roughnessMap,
    color: 0x9cb0c8,
    emissive: new THREE.Color(0x0d1d35),
    emissiveIntensity: 0.10,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const chiseledDarkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: chiseledStoneTex.map,
    bumpMap: chiseledStoneTex.bumpMap || ashlarBump,
    bumpScale: 0.040,
    roughnessMap: chiseledStoneTex.roughnessMap,
    color: 0x7488a2,
    emissive: new THREE.Color(0x0a162a),
    emissiveIntensity: 0.09,
    roughness: 0.88,
    metalness: 0.05,
  }));

  // P1 必清零项：为风雪积雪裙边挂载法线/凹凸与粗糙度 PBR 细节，彻底淘汰光滑哑光压扁圆球！
  const driftSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: chiseledStoneTex.map,
    bumpMap: chiseledStoneTex.bumpMap || ashlarBump,
    bumpScale: 0.018,
    roughnessMap: chiseledStoneTex.roughnessMap || marbleRough,
    color: 0xaec6e2,
    emissive: new THREE.Color(0x10223e),
    emissiveIntensity: 0.11,
    roughness: 0.80,
    metalness: 0.03,
  }));

  // 温润冷瓷（仅用于茶具/花瓶/铭碑石龛，控曝防过白）
  const snowPorcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd4e2f2,
    emissive: new THREE.Color(0x132642),
    emissiveIntensity: 0.11,
    bumpMap: marbleBump,
    bumpScale: 0.010,
    roughnessMap: marbleRough,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.52,
    clearcoatRoughness: 0.22,
  }));

  const carvedMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ab0ca,
    emissive: new THREE.Color(0x10223d),
    emissiveIntensity: 0.10,
    bumpMap: ashlarBump,
    bumpScale: 0.024,
    roughness: 0.76,
    metalness: 0.05,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4b264,
    emissive: new THREE.Color(0x4a3610),
    emissiveIntensity: 0.14,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const coldSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaabed4,
    emissive: new THREE.Color(0x162944),
    emissiveIntensity: 0.10,
    roughness: 0.28,
    metalness: 0.84,
  }));

  const royalBlueGlazeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x22447c,
    emissive: new THREE.Color(0x0c1e3e),
    emissiveIntensity: 0.14,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
  }));

  const clearIceRimMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9fd0f2,
    emissive: new THREE.Color(0x1c4a78),
    emissiveIntensity: 0.18,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.90,
    transparent: true,
    opacity: 0.72,
  }));

  // 半透冰瓷雪铃兰/冰百合立体花瓣材质（零 transmission，温柔冰瓷透感防死白！）
  const icePetalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdceeff,
    emissive: new THREE.Color(0x284e7c),
    emissiveIntensity: 0.20,
    roughness: 0.26,
    metalness: 0.03,
    clearcoat: 0.70,
    clearcoatRoughness: 0.16,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  }));

  // 低饱和冻霜灰蓝花茎与耐寒冰叶（彻底告别高饱和荧光薄荷绿 #6ee7b7！）
  const frostStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b6370,
    emissive: new THREE.Color(0x0d1b26),
    emissiveIntensity: 0.10,
    roughness: 0.74,
    metalness: 0.03,
  }));

  const frostLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x567080,
    emissive: new THREE.Color(0x0f202e),
    emissiveIntensity: 0.10,
    roughness: 0.68,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  const goldStamenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8cc7a,
    emissive: new THREE.Color(0x6e5418),
    emissiveIntensity: 0.28,
    roughness: 0.40,
  }));

  const darkSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263242,
    roughness: 0.94,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const prayerRibbons = [];
  const snowbellGroups = [];

  /* ==========================================================================
   * 【FIX-03】同步主场景重构后的立体焦炭体积焰铁火盆 @ (-9.60, 0, -0.32)
   * 彻底删除交叉纸片羽毛火苗，仅在兼容旧版时可逆隐藏旧 ConeGeometry 并叠加克制炉心暖辉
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
        Math.abs(child.position.x - (-9.8)) < 0.25 &&
        Math.abs(child.position.z - (-1.8)) < 0.25 &&
        Array.isArray(child.children)
      ) {
        for (let k = 0; k < child.children.length; k++) {
          const sub = child.children[k];
          const isNewBrazier = sub && sub.isGroup && (
            sub.name === 'requiem_iron_brazier' ||
            (sub.position && Math.abs(sub.position.x - 0.20) < 0.20 && Math.abs(sub.position.z - 1.48) < 0.25) ||
            (sub.position && Math.abs(sub.position.x - 0.15) < 0.15 && Math.abs(sub.position.z - 1.08) < 0.15)
          );
          if (isNewBrazier && Array.isArray(sub.children)) {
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

  const brazierEmberAura = createBrazierEmberAura(THREE, tracker, glowDiscTex);
  brazierEmberAura.group.position.set(-9.60, 0.56, -0.14);
  group.add(brazierEmberAura.group);

  /* ==========================================================================
   * 【R5 · FIX-04 英雄小景 1】凿面石雕融冰冰植花坛（外扩金箍严避穿模 + 零翠绿 + 立体弯瓣冰百合）
   * ========================================================================== */
  const basinProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.44, 0.0),
    new THREE.Vector2(0.40, 0.08),
    new THREE.Vector2(0.58, 0.22),
    new THREE.Vector2(0.64, 0.34),
    new THREE.Vector2(0.57, 0.37),
    new THREE.Vector2(0.48, 0.25),
    new THREE.Vector2(0.002, 0.25),
  ];
  const basinGeo = tracker.geo(new THREE.LatheGeometry(basinProfile, 16));
  // 扩径镶嵌在石盆外沿外壁（r=0.655 > 盆唇 0.64 > 内部冰植 r<=0.39），彻底杜绝细金圈穿插灌木！
  const basinGoldRimGeo = tracker.geo(new THREE.TorusGeometry(0.655, 0.015, 8, 28));
  const basinSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.46, 0.42, 0.05, 14));
  const iceShardGeo = tracker.geo(new THREE.OctahedronGeometry(0.095, 0));

  // 共享立体弯瓣冰百合/雪铃兰部件几何体（零 ConeGeometry 折纸圆锥！）
  const outerPetalGeo = createCurvedPetalGeo(THREE, tracker, 0.072, 0.028, 0.014);
  const innerPetalGeo = createCurvedPetalGeo(THREE, tracker, 0.058, 0.022, 0.012);
  const calyxGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 6, 6));
  const frostLeafGeo = createCurvedFrostLeafGeo(THREE, tracker, 0.13, 0.022);

  function buildSculptedIceLilySprig(height, leanAngle, rotY, flowerScale = 1.0) {
    const sg = new THREE.Group();
    sg.rotation.y = rotY;

    // 优雅弯曲的冻霜灰蓝花茎
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.26, height * 0.56, 0.012),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.66, height * 0.98, 0.006),
      new THREE.Vector3(Math.sin(leanAngle) * height * 0.88, height * 0.86, 0),
    ]);
    const stem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(stemCurve, 10, 0.0075, 6, false)),
      frostStemMat
    );
    sg.add(stem);

    // 2 片弯曲狭长耐寒冰叶自茎基舒展
    for (let li = 0; li < 2; li++) {
      const leaf = new THREE.Mesh(frostLeafGeo, frostLeafMat);
      leaf.position.set(0, height * (0.08 + li * 0.10), 0);
      leaf.rotation.set(0.18, li * 2.5 + 0.55, (li === 0 ? -0.25 : 0.22));
      leaf.scale.setScalar(0.85 * flowerScale);
      sg.add(leaf);
    }

    // 立体 6 瓣半透冰瓷雪铃兰/冰百合花冠（外层 3 瓣舒展 + 内层 3 瓣微拢 + 花萼 + 3 蕊心）
    const tip = stemCurve.getPoint(1);
    const blossom = new THREE.Group();
    blossom.position.set(tip.x, tip.y, tip.z);
    blossom.rotation.z = leanAngle * 0.42;
    blossom.scale.setScalar(flowerScale);

    const calyx = new THREE.Mesh(calyxGeo, frostStemMat);
    calyx.scale.set(1.0, 1.35, 1.0);
    blossom.add(calyx);

    for (let p = 0; p < 3; p++) {
      const outer = new THREE.Mesh(outerPetalGeo, icePetalMat);
      outer.rotation.y = (p / 3) * Math.PI * 2;
      outer.rotation.x = 0.22;
      blossom.add(outer);

      const inner = new THREE.Mesh(innerPetalGeo, icePetalMat);
      inner.rotation.y = ((p + 0.5) / 3) * Math.PI * 2;
      inner.rotation.x = 0.06;
      inner.position.y = -0.006;
      blossom.add(inner);

      const st = new THREE.Mesh(stamenGeo, goldStamenMat);
      const sa = (p / 3) * Math.PI * 2 + 0.3;
      st.position.set(Math.cos(sa) * 0.011, -0.044, Math.sin(sa) * 0.011);
      blossom.add(st);
    }

    sg.add(blossom);
    return sg;
  }

  function buildWhiteBlossomIcePlanter({ x, z, scale = 1.0, seed = 101 }) {
    const pg = new THREE.Group();
    pg.name = 'requiem_ice_planter';
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);

    const basin = new THREE.Mesh(basinGeo, weatheredStoneMat);
    basin.castShadow = true;
    basin.receiveShadow = true;

    const goldRim = new THREE.Mesh(basinGoldRimGeo, champagneGoldMat);
    goldRim.name = 'planter_outer_brass_band';
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.305;

    const soil = new THREE.Mesh(basinSoilGeo, darkSoilMat);
    soil.position.y = 0.27;

    pg.add(
      basin,
      goldRim,
      soil,
      H.createContactShadowDecal(tracker, { w: 1.66, d: 1.66, opacity: 0.48, color: 0x060d1c })
    );

    // 盆外缘低矮透亮融冰晶簇（贴靠外壁，不侵占内盆）
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seed * 0.2;
      const shard = new THREE.Mesh(iceShardGeo, clearIceRimMat);
      shard.position.set(Math.cos(a) * 0.62, 0.25, Math.sin(a) * 0.62);
      shard.scale.set(1.05, 0.46, 0.65);
      shard.rotation.set(0.28, a, -0.32);
      pg.add(shard);
    }

    // 收束在石盆内径内的低饱和冻霜灰蓝耐寒冰植（严守 r <= 0.38 < 金箍 0.655，零翠绿、零穿箍！）
    const frostCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.74,
      height: 0.42,
      depth: 0.74,
      layers: 6,
      color: 0x8eaac6,
      seed,
      swayAmp: 0.036,
      withShadow: false,
    });
    frostCluster.position.y = 0.27;

    // 5 枝立体弯瓣半透冰百合自盆心优雅绽放
    const bellHolder = new THREE.Group();
    bellHolder.position.y = 0.28;
    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2 + seed * 0.3;
      const sprig = buildSculptedIceLilySprig(0.38 + (b % 3) * 0.07, 0.34 + (b % 2) * 0.10, ang, 1.08);
      sprig.position.set(Math.cos(ang) * 0.12, 0, Math.sin(ang) * 0.12);
      bellHolder.add(sprig);
    }
    snowbellGroups.push({ group: bellHolder, phase: seed * 0.43 });

    pg.add(frostCluster, bellHolder);
    foliageItems.push(frostCluster);
    group.add(pg);
  }

  // 3 处外翼凿面石雕融冰冰植花坛（严避中央视觉走廊、所有裂口、圣剑基座与出口）
  buildWhiteBlossomIcePlanter({ x: -7.60, z: 2.12, scale: 0.94, seed: 201 });
  buildWhiteBlossomIcePlanter({ x: 0.45, z: 2.22, scale: 0.90, seed: 202 });
  buildWhiteBlossomIcePlanter({ x: 12.65, z: 1.72, scale: 0.94, seed: 204 });

  /* ==========================================================================
   * 【R5 · FIX-04 英雄小景 2】精雕凿面风化北境寒石安魂供奉石桌与四件套（x: -5.60, z: 2.52）
   * - 石桌本体：手工凿面风化石纹 PBR 法线 + 霜蚀倒角雕刻 + 桌脚积雪堆 + 扎实接地接触 AO 阴影（彻底告别光滑塑料圆角方块！）
   * - 花瓶白花：雪瓷皇家蓝釉花瓶 + 底座接触影 + 4 枝立体六瓣半透冰瓷雪铃兰/冰百合（告别折纸圆锥与薄荷绿棍）
   * - 手记书叠：精装烫金古籍双册 + 弧面翻页羊皮纸手札 + 桌内稳置墨水瓶与羽毛笔（全顶点严格收束于桌面内，零悬空探出！）
   * - 雪瓷茶具：3D 倒角冷银托盘 + 车床雪瓷茶壶双杯与软接触影 + 轻袅热茶白汽（零 laceDoily Alpha 锯齿黑点环！）
   * ========================================================================== */
  const teaAltarGroup = new THREE.Group();
  teaAltarGroup.name = 'requiem_tea_altar';
  teaAltarGroup.position.set(-5.60, 0, 2.52);
  teaAltarGroup.rotation.y = 0.10;
  group.add(teaAltarGroup);

  // 桌底扎实双层接地接触 AO 阴影
  const tableShadowOuter = H.createContactShadowDecal(tracker, { w: 2.86, d: 1.42, opacity: 0.28, shape: 'rect', color: 0x071022, y: 0.011 });
  const tableShadowInner = H.createContactShadowDecal(tracker, { w: 2.38, d: 1.04, opacity: 0.58, shape: 'rect', color: 0x040914, y: 0.015 });
  teaAltarGroup.add(tableShadowOuter, tableShadowInner);

  // 1) 凿面风化倒角八边石底台（ExtrudeGeometry 切角底台 + 边缘霜蚀线脚）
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
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  altarPlinthGeo.rotateX(-Math.PI * 0.5);
  altarPlinthGeo.translate(0, 0.024, 0);
  const altarPlinth = new THREE.Mesh(altarPlinthGeo, chiseledDarkStoneMat);
  altarPlinth.receiveShadow = true;
  teaAltarGroup.add(altarPlinth);

  // P1 穿模清零：彻底删除 5 个切穿石腿的压扁圆球，改用沿石底台外沿 (inner rx=1.01, rz=0.35 -> outer rx=1.42, rz=0.66)
  // 贴地环绕的带法线/凹凸纹理有机起伏薄雪片裙边，零切穿石基与哥特石腿！
  const buildOuterSnowSkirtGeo = () => {
    const segU = 40;
    const segV = 5;
    const cols = segU + 1;
    const rows = segV + 1;
    const pos = new Float32Array(cols * rows * 3);
    const uv = new Float32Array(cols * rows * 2);
    const idx = [];
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = 紧贴石基外缘, 1 = 外沿平顺化入雪原 y=0
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const a = u * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        // 超椭圆圆角矩形外轮廓，严格包在八角石底台 (pw=0.98, pd=0.32) 外侧，绝不侵入石基与石腿！
        const sgnX = Math.sign(ca);
        const sgnZ = Math.sign(sa);
        const pxIn = sgnX * Math.pow(Math.abs(ca), 0.55) * 1.01;
        const pzIn = sgnZ * Math.pow(Math.abs(sa), 0.55) * 0.35;
        const driftWave = 1.0 + 0.16 * Math.sin(a * 3.0 + 0.7) + 0.09 * Math.cos(a * 5.0 - 0.4);
        const outDist = (0.34 + 0.14 * Math.abs(ca)) * driftWave;
        const x = pxIn + ca * outDist * v;
        const z = pzIn + sa * outDist * 0.78 * v;
        const ripple = 0.008 * Math.sin(a * 7.0 + v * 4.0) * (1.0 - v);
        // 内缘微微攀附石基底角 (0.055m)，向外平滑过渡至 0.004m 贴地融入雪原
        const h = (1.0 - v) * (1.0 - v) * (0.052 + 0.016 * Math.sin(a * 4.0 + 1.1)) + Math.max(0, ripple) + 0.004;
        const k = iv * cols + iu;
        pos[k * 3] = x;
        pos[k * 3 + 1] = h;
        pos[k * 3 + 2] = z;
        uv[k * 2] = u * 4.0;
        uv[k * 2 + 1] = v;
      }
    }
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * cols + iu;
        const b = a + 1;
        const c = (iv + 1) * cols + iu;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const tableOuterSnowSkirt = new THREE.Mesh(buildOuterSnowSkirtGeo(), driftSnowMat);
  tableOuterSnowSkirt.name = 'tea_table_outer_snow_skirt';
  tableOuterSnowSkirt.receiveShadow = true;
  teaAltarGroup.add(tableOuterSnowSkirt);

  // 2) 两座雕塑 S 形哥特卷涡凿面石腿（Curved Volute Legs + 侧肋凸雕）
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
    const leg = new THREE.Mesh(voluteLegGeo, weatheredStoneMat);
    leg.position.x = lx;
    leg.castShadow = true;
    leg.receiveShadow = true;
    teaAltarGroup.add(leg);
  });

  // 中央镂空哥特双尖拱凿石连梁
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
  const stretcher = new THREE.Mesh(stretcherGeo, chiseledDarkStoneMat);
  stretcher.castShadow = true;
  teaAltarGroup.add(stretcher);

  // 3) 多重霜蚀倒角凿面寒石桌面（Beveled Molded Chiseled Slab + 凹槽石檐 + 暗金细线）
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
  const topSlab = new THREE.Mesh(topSlabGeo, weatheredStoneMat);
  topSlab.name = 'stone_table_top_slab';
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  teaAltarGroup.add(topSlab);

  // 桌檐下方凿刻深石凹槽裙边 + 细暗金嵌条
  const apronMoldingGeo = tracker.geo(new THREE.ExtrudeGeometry(plinthShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.010,
    bevelSegments: 1,
  }));
  apronMoldingGeo.rotateX(-Math.PI * 0.5);
  apronMoldingGeo.translate(0, 0.600, 0);
  const apronMolding = new THREE.Mesh(apronMoldingGeo, chiseledDarkStoneMat);
  teaAltarGroup.add(apronMolding);

  const goldMoldingGeo = tracker.geo(new THREE.ExtrudeGeometry(plinthShape, {
    depth: 0.012,
    bevelEnabled: false,
  }));
  goldMoldingGeo.rotateX(-Math.PI * 0.5);
  goldMoldingGeo.translate(0, 0.626, 0);
  const goldMolding = new THREE.Mesh(goldMoldingGeo, champagneGoldMat);
  teaAltarGroup.add(goldMolding);

  // 桌面后角薄霜风吹微雪片（贴面薄起伏片，告别光滑圆球！）
  const cornerFrostGeo = tracker.geo(new THREE.PlaneGeometry(0.26, 0.16, 6, 4));
  cornerFrostGeo.rotateX(-Math.PI * 0.5);
  {
    const cfPos = cornerFrostGeo.attributes.position;
    for (let i = 0; i < cfPos.count; i++) {
      const fx = cfPos.getX(i) / 0.13;
      const fz = cfPos.getZ(i) / 0.08;
      const r2 = fx * fx + fz * fz;
      const h = Math.max(0.002, Math.exp(-r2 * 1.65) * (0.016 + 0.004 * Math.sin(fx * 5.0 + fz * 4.0)));
      cfPos.setY(i, h);
    }
    cfPos.needsUpdate = true;
    cornerFrostGeo.computeVertexNormals();
  }
  [
    [-0.86, 0.730, -0.22, 0.18],
    [0.85,  0.730, -0.21, -0.22],
  ].forEach(([fx, fy, fz, ry]) => {
    const cf = new THREE.Mesh(cornerFrostGeo, driftSnowMat);
    cf.position.set(fx, fy, fz);
    cf.rotation.y = ry;
    cf.receiveShadow = true;
    teaAltarGroup.add(cf);
  });

  // 4) 东端一体凿石哥特手札斜坡读经架（严格收束在 x ∈ [0.23, 0.79], z ∈ [-0.19, +0.21]）
  const lecternSideShape = new THREE.Shape();
  lecternSideShape.moveTo(-0.17, 0);
  lecternSideShape.lineTo(0.18, 0);
  lecternSideShape.lineTo(0.17, 0.028);
  lecternSideShape.lineTo(-0.16, 0.125);
  lecternSideShape.closePath();
  const lecternSideGeo = tracker.geo(new THREE.ExtrudeGeometry(lecternSideShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  }));
  lecternSideGeo.rotateY(-Math.PI * 0.5);
  lecternSideGeo.translate(0.018, 0, 0);
  [0.29, 0.71].forEach((cx) => {
    const cheek = new THREE.Mesh(lecternSideGeo, chiseledDarkStoneMat);
    cheek.position.set(cx, 0.722, 0.0);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    teaAltarGroup.add(cheek);
  });
  const lecternBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.026, 0.38)), weatheredStoneMat);
  lecternBoard.position.set(0.50, 0.818, 0.01);
  lecternBoard.rotation.x = 0.28;
  lecternBoard.castShadow = true;
  lecternBoard.receiveShadow = true;
  teaAltarGroup.add(lecternBoard);

  // 桌面微接触影辅助器（严格贴桌面 y=0.7315 之上 0.001m，采用 polygonOffset 绝不穿出器物上方！）
  function addTabletopShadow(x, z, w, d, opacity = 0.48, y = 0.732) {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape: 'oval',
      color: 0x050a16,
    });
    sh.position.set(x, y, z);
    teaAltarGroup.add(sh);
    return sh;
  }
  addTabletopShadow(0.50, 0.01, 0.52, 0.38, 0.36, 0.7315);

  // 5) FIX-04 精装烫金古籍手记书叠 + 翻开羊皮纸手札 + 桌内稳置墨水瓶与鹅毛笔（零悬空探出桌沿！）
  const journalGroup = new THREE.Group();
  journalGroup.name = 'requiem_gilt_journal_set';
  journalGroup.position.set(0.50, 0.834, 0.01);
  journalGroup.rotation.x = 0.28;
  teaAltarGroup.add(journalGroup);

  const navyLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2e54,
    emissive: new THREE.Color(0x081328),
    emissiveIntensity: 0.12,
    bumpMap: marbleBump,
    bumpScale: 0.014,
    roughness: 0.64,
    metalness: 0.08,
  }));
  const burgundyLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4d1f30,
    emissive: new THREE.Color(0x16070d),
    emissiveIntensity: 0.10,
    bumpMap: marbleBump,
    bumpScale: 0.014,
    roughness: 0.66,
    metalness: 0.06,
  }));
  const pageEdgesTex = createPageEdgesTex(THREE, tracker);
  const pageEdgesMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: pageEdgesTex,
    color: 0xc8bea8,
    emissive: new THREE.Color(0x1e1a12),
    emissiveIntensity: 0.10,
    roughness: 0.86,
  }));
  const leftPageTex = createManuscriptPageTex(THREE, tracker, false, H);
  const rightPageTex = createManuscriptPageTex(THREE, tracker, true, H);
  const leftPageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: leftPageTex,
    color: 0xd8d0be,
    emissive: new THREE.Color(0x201c14),
    emissiveIntensity: 0.12,
    roughness: 0.84,
    side: THREE.DoubleSide,
  }));
  const rightPageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: rightPageTex,
    color: 0xd8d0be,
    emissive: new THREE.Color(0x201c14),
    emissiveIntensity: 0.12,
    roughness: 0.84,
    side: THREE.DoubleSide,
  }));

  // 底层合拢精装古籍（皇家蓝压纹皮面 + 书页分层厚度 + 4 道烫金书脊凸肋 + 烫金四角包扣）
  const baseBook = new THREE.Group();
  baseBook.position.set(-0.02, 0.022, -0.015);
  baseBook.rotation.y = 0.06;
  const baseCoverBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.008, 0.21)), navyLeatherMat);
  baseCoverBot.position.y = -0.018;
  const basePages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.264, 0.032, 0.194)), pageEdgesMat);
  basePages.position.set(0.004, 0, 0);
  const baseCoverTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.008, 0.21)), navyLeatherMat);
  baseCoverTop.position.y = 0.018;
  const baseSpine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 10, 1, false, 0, Math.PI)), navyLeatherMat);
  baseSpine.rotation.x = Math.PI * 0.5;
  baseSpine.rotation.z = Math.PI * 0.5;
  baseSpine.position.set(-0.136, 0, 0);
  baseBook.add(baseCoverBot, basePages, baseCoverTop, baseSpine);
  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.044, 0.008)), champagneGoldMat);
    rib.position.set(-0.144, 0, -0.072 + r * 0.048);
    baseBook.add(rib);
  }
  const coverCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), champagneGoldMat);
  coverCrest.scale.set(1.0, 0.14, 1.35);
  coverCrest.position.set(0.01, 0.023, 0);
  baseBook.add(coverCrest);
  journalGroup.add(baseBook);

  // 上层摊开的烫金手记（总展宽 0.36m, 深 0.23m，严格收束在读经台 0.54×0.38m 内部！）
  const openBook = new THREE.Group();
  openBook.position.set(0.01, 0.046, 0.01);
  openBook.rotation.y = -0.04;

  // 摊开的深酒红硬壳封底与金色书脊
  const openBoardL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.175, 0.007, 0.23)), burgundyLeatherMat);
  openBoardL.position.set(-0.092, 0.004, 0);
  openBoardL.rotation.z = -0.04;
  const openBoardR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.175, 0.007, 0.23)), burgundyLeatherMat);
  openBoardR.position.set(0.092, 0.004, 0);
  openBoardR.rotation.z = 0.04;
  const openSpineBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.009, 0.232)), champagneGoldMat);
  openSpineBar.position.y = 0.003;
  // 左右厚实书页分层块
  const openStackL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.162, 0.020, 0.214)), pageEdgesMat);
  openStackL.position.set(-0.086, 0.016, 0);
  openStackL.rotation.z = -0.04;
  const openStackR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.162, 0.020, 0.214)), pageEdgesMat);
  openStackR.position.set(0.086, 0.016, 0);
  openStackR.rotation.z = 0.04;
  openBook.add(openBoardL, openBoardR, openSpineBar, openStackL, openStackR);

  // 构造带自然中缝凹谷与微拱曲度的三维翻开羊皮纸页
  function createArchedPageGeo(sideSign) {
    const geo = tracker.geo(new THREE.PlaneGeometry(0.162, 0.212, 10, 4));
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i); // -0.081 .. +0.081
      const t = sideSign > 0 ? (vx + 0.081) / 0.162 : (0.081 - vx) / 0.162; // 0 在书脊，1 在外页缘
      const arch = Math.sin(t * Math.PI) * 0.014 + t * 0.004;
      pos.setY(i, arch);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }
  const pageL = new THREE.Mesh(createArchedPageGeo(-1), leftPageMat);
  pageL.position.set(-0.084, 0.026, 0);
  const pageR = new THREE.Mesh(createArchedPageGeo(1), rightPageMat);
  pageR.position.set(0.084, 0.026, 0);
  openBook.add(pageL, pageR);

  // 微风轻掀的半起内页（完全收于书页范围之内）
  const flutterPageGeo = createArchedPageGeo(1);
  flutterPageGeo.translate(0.081, 0, 0);
  const flutterPage = new THREE.Mesh(flutterPageGeo, rightPageMat);
  flutterPage.position.set(0.002, 0.028, 0);
  flutterPage.rotation.z = 0.14;
  openBook.add(flutterPage);

  // 压在书页中缝内的金色铜书签（严格止于书底边缘，绝不探出！）
  const bookmarkRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.002, 0.215)), champagneGoldMat);
  bookmarkRibbon.position.set(0.006, 0.029, 0.002);
  bookmarkRibbon.rotation.y = 0.08;
  openBook.add(bookmarkRibbon);
  journalGroup.add(openBook);

  // 紧靠读经台左侧的桌面墨水瓶与完全稳置桌面的鹅毛笔（localX ∈ [0.02, 0.24], localZ ∈ [0.02, 0.24]，零悬空出桌！）
  const inkwellGroup = new THREE.Group();
  inkwellGroup.name = 'requiem_inkwell_and_quill';
  inkwellGroup.position.set(0.14, 0.731, 0.14);
  teaAltarGroup.add(inkwellGroup);
  addTabletopShadow(0.14, 0.14, 0.09, 0.09, 0.50, 0.732);

  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.032, 0.048, 8)), royalBlueGlazeMat);
  inkBottle.position.y = 0.024;
  const inkCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.021, 0.016, 10)), champagneGoldMat);
  inkCollar.position.y = 0.054;
  inkwellGroup.add(inkBottle, inkCollar);

  // 优雅平置于石桌面上的冰银深蓝鹅毛笔（全长 0.21m，严格收束在桌面内！）
  const quillGroup = new THREE.Group();
  quillGroup.position.set(-0.02, 0.010, 0.035);
  quillGroup.rotation.y = 0.58;
  const quillCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, 0.002, 0.0),
    new THREE.Vector3(-0.01, 0.009, 0.004),
    new THREE.Vector3(0.06, 0.018, 0.002),
    new THREE.Vector3(0.11, 0.026, -0.004),
  ]);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(quillCurve, 10, 0.0032, 5, false)), coldSilverMat);
  const quillNib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0008, 0.0034, 0.018, 5)), champagneGoldMat);
  quillNib.rotation.z = Math.PI * 0.5;
  quillNib.position.set(-0.098, 0.002, 0);
  const featherVaneShape = new THREE.Shape();
  featherVaneShape.moveTo(-0.02, 0);
  featherVaneShape.quadraticCurveTo(0.04, 0.022, 0.115, 0.012);
  featherVaneShape.quadraticCurveTo(0.05, -0.016, -0.02, 0);
  const featherVaneGeo = tracker.geo(new THREE.ShapeGeometry(featherVaneShape, 8));
  featherVaneGeo.rotateX(-Math.PI * 0.44);
  const featherVane = new THREE.Mesh(featherVaneGeo, icePetalMat);
  featherVane.position.set(0.0, 0.014, 0);
  quillGroup.add(quillShaft, quillNib, featherVane);
  inkwellGroup.add(quillGroup);

  // 6) FIX-04 零锯齿黑点虚线环 · 3D 倒角冷银托盘与雪瓷清茶双杯（完全替代 laceDoily 贴片！）
  const teaTrayGroup = new THREE.Group();
  teaTrayGroup.name = 'requiem_porcelain_tea_service';
  teaTrayGroup.position.set(-0.56, 0.732, 0.02);
  teaTrayGroup.rotation.y = 0.16;
  teaAltarGroup.add(teaTrayGroup);

  // 托盘底部的柔和非裁切接触影（严格置于托盘之下，零锯齿、绝不浮到茶碟上方！）
  addTabletopShadow(-0.56, 0.02, 0.56, 0.36, 0.52, 0.7315);

  // 椭圆倒角冷银托盘 + 外沿立唇 + 双侧弧形鎏金提耳
  const trayBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.012, 24));
  trayBaseGeo.scale(1.12, 1.0, 0.70);
  const trayBase = new THREE.Mesh(trayBaseGeo, coldSilverMat);
  trayBase.position.y = 0.007;
  trayBase.receiveShadow = true;
  const trayRimGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.010, 8, 28));
  trayRimGeo.rotateX(Math.PI * 0.5);
  trayRimGeo.scale(1.12, 1.0, 0.70);
  const trayRim = new THREE.Mesh(trayRimGeo, champagneGoldMat);
  trayRim.position.y = 0.016;
  const trayInlayGeo = tracker.geo(new THREE.CylinderGeometry(0.215, 0.215, 0.004, 24));
  trayInlayGeo.scale(1.10, 1.0, 0.68);
  const trayInlay = new THREE.Mesh(trayInlayGeo, royalBlueGlazeMat);
  trayInlay.position.y = 0.013;
  teaTrayGroup.add(trayBase, trayRim, trayInlay);

  [-1, 1].forEach((s) => {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.255, 0.016, -0.045),
      new THREE.Vector3(s * 0.285, 0.032, 0),
      new THREE.Vector3(s * 0.255, 0.016, 0.045),
    ]);
    const handle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hCurve, 8, 0.0055, 6, false)), champagneGoldMat);
    teaTrayGroup.add(handle);
  });

  // 车床精雕雪瓷茶壶（壶身 + 鎏金腰线 + 弯嘴 + 耳柄 + 壶盖珠钮）
  const teapotGroup = new THREE.Group();
  teapotGroup.position.set(-0.085, 0.015, -0.025);
  teapotGroup.rotation.y = 0.35;
  const potProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.046, 0.0),
    new THREE.Vector2(0.068, 0.045),
    new THREE.Vector2(0.072, 0.088),
    new THREE.Vector2(0.048, 0.128),
    new THREE.Vector2(0.038, 0.140),
    new THREE.Vector2(0.044, 0.148),
    new THREE.Vector2(0.032, 0.162),
    new THREE.Vector2(0.002, 0.172),
  ];
  const potBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(potProfile, 16)), snowPorcelainMat);
  potBody.castShadow = true;
  const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.071, 0.0045, 6, 20)), champagneGoldMat);
  potBand.rotation.x = Math.PI * 0.5;
  potBand.position.y = 0.086;
  const potFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 8, 6)), champagneGoldMat);
  potFinial.position.y = 0.180;
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.060, 0.062, 0),
    new THREE.Vector3(0.095, 0.088, 0),
    new THREE.Vector3(0.115, 0.132, 0),
  ]);
  const potSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 10, 0.0095, 6, false)), snowPorcelainMat);
  const potHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.056, 0.124, 0),
    new THREE.Vector3(-0.104, 0.118, 0),
    new THREE.Vector3(-0.106, 0.068, 0),
    new THREE.Vector3(-0.062, 0.046, 0),
  ]);
  const potHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(potHandleCurve, 12, 0.0075, 6, false)), champagneGoldMat);
  teapotGroup.add(potBody, potBand, potFinial, potSpout, potHandle);
  teaTrayGroup.add(teapotGroup);

  // 2 组车床雪瓷茶杯与实体倒角茶碟（零 alpha 锯齿黑圈、杯内温润琥珀茶汤）
  const teaLiquidMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9a5822,
    emissive: new THREE.Color(0x3a1c06),
    emissiveIntensity: 0.16,
    roughness: 0.14,
    clearcoat: 0.90,
  }));
  const saucerProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.058, 0.010),
    new THREE.Vector2(0.062, 0.015),
    new THREE.Vector2(0.056, 0.016),
    new THREE.Vector2(0.030, 0.007),
    new THREE.Vector2(0.002, 0.007),
  ];
  const saucerGeo = tracker.geo(new THREE.LatheGeometry(saucerProfile, 16));
  const cupProfile = [
    new THREE.Vector2(0.002, 0.007),
    new THREE.Vector2(0.022, 0.007),
    new THREE.Vector2(0.036, 0.036),
    new THREE.Vector2(0.042, 0.066),
    new THREE.Vector2(0.038, 0.066),
    new THREE.Vector2(0.031, 0.034),
    new THREE.Vector2(0.002, 0.014),
  ];
  const cupGeo = tracker.geo(new THREE.LatheGeometry(cupProfile, 14));
  const teaLiquidGeo = tracker.geo(new THREE.CircleGeometry(0.035, 14));
  teaLiquidGeo.rotateX(-Math.PI * 0.5);
  const cupRimGoldGeo = tracker.geo(new THREE.TorusGeometry(0.040, 0.0026, 6, 16));
  cupRimGoldGeo.rotateX(Math.PI * 0.5);
  const cupHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.038, 0.056, 0),
    new THREE.Vector3(0.058, 0.052, 0),
    new THREE.Vector3(0.056, 0.028, 0),
    new THREE.Vector3(0.031, 0.022, 0),
  ]);
  const cupHandleGeo = tracker.geo(new THREE.TubeGeometry(cupHandleCurve, 8, 0.0042, 5, false));

  [
    { x: 0.088, z: 0.042, ry: -0.45 },
    { x: 0.105, z: -0.062, ry: 2.35 },
  ].forEach((cSpec) => {
    const cg = new THREE.Group();
    cg.position.set(cSpec.x, 0.015, cSpec.z);
    cg.rotation.y = cSpec.ry;
    const saucer = new THREE.Mesh(saucerGeo, snowPorcelainMat);
    const saucerBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.059, 0.0024, 6, 18)), champagneGoldMat);
    saucerBand.rotation.x = Math.PI * 0.5;
    saucerBand.position.y = 0.015;
    const cup = new THREE.Mesh(cupGeo, snowPorcelainMat);
    const cupRim = new THREE.Mesh(cupRimGoldGeo, champagneGoldMat);
    cupRim.position.y = 0.065;
    const cupHandle = new THREE.Mesh(cupHandleGeo, champagneGoldMat);
    const liquid = new THREE.Mesh(teaLiquidGeo, teaLiquidMat);
    liquid.position.y = 0.054;
    cg.add(saucer, saucerBand, cup, cupRim, cupHandle, liquid);
    teaTrayGroup.add(cg);
  });

  // 轻袅上升的温茶白汽（3 缕柔和低不透明微雾，绝不发白过曝）
  const teaSteamWisps = [];
  const steamGeo = tracker.geo(new THREE.PlaneGeometry(0.09, 0.22));
  [
    { x: -0.02, z: -0.025, phase: 0.2 },
    { x: 0.088, z: 0.042, phase: 2.1 },
    { x: 0.105, z: -0.062, phase: 4.3 },
  ].forEach((st) => {
    const smat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xdceeff,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const sm = new THREE.Mesh(steamGeo, smat);
    sm.position.set(st.x, 0.16, st.z);
    teaTrayGroup.add(sm);
    teaSteamWisps.push({ mesh: sm, mat: smat, baseX: st.x, baseZ: st.z, phase: st.phase });
  });

  // 7) FIX-04 雪瓷皇家蓝釉小花瓶 + 底部接触影 + 4 枝立体弯瓣半透冰百合（告别纯白折纸圆锥与绿棍！）
  const vaseGroup = new THREE.Group();
  vaseGroup.name = 'requiem_ice_lily_vase';
  vaseGroup.position.set(-0.14, 0.731, -0.08);
  teaAltarGroup.add(vaseGroup);
  addTabletopShadow(-0.14, -0.08, 0.18, 0.18, 0.54, 0.7318);

  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.050, 0.0),
    new THREE.Vector2(0.076, 0.072),
    new THREE.Vector2(0.058, 0.148),
    new THREE.Vector2(0.039, 0.198),
    new THREE.Vector2(0.052, 0.228),
    new THREE.Vector2(0.045, 0.228),
    new THREE.Vector2(0.033, 0.194),
  ];
  const vaseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 16)), snowPorcelainMat);
  vaseMesh.castShadow = true;
  const vaseBlueBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.072, 0.038, 16)), royalBlueGlazeMat);
  vaseBlueBand.position.y = 0.112;
  const vaseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.061, 0.0055, 6, 18)), champagneGoldMat);
  vaseRing.rotation.x = Math.PI * 0.5;
  vaseRing.position.y = 0.132;
  const vaseLipGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.049, 0.0042, 6, 18)), champagneGoldMat);
  vaseLipGold.rotation.x = Math.PI * 0.5;
  vaseLipGold.position.y = 0.226;
  vaseGroup.add(vaseMesh, vaseBlueBand, vaseRing, vaseLipGold);

  const vaseFlowersPivot = new THREE.Group();
  vaseFlowersPivot.position.y = 0.19;
  for (let i = 0; i < 4; i++) {
    const sprig = buildSculptedIceLilySprig(0.21 + (i % 2) * 0.055, 0.36 + (i % 2) * 0.08, (i / 4) * Math.PI * 2 + 0.45, 0.92);
    vaseFlowersPivot.add(sprig);
  }
  vaseGroup.add(vaseFlowersPivot);
  snowbellGroups.push({ group: vaseFlowersPivot, phase: 3.14 });

  /* ==========================================================================
   * 【R5 · FIX-05 英雄小景 3】露天精雕哥特雪石安魂铭碑（x: 7.65, z: -2.35，彻底拉开与周遭墓碑/灯柱间距！）
   * ========================================================================== */
  const pavilionGroup = new THREE.Group();
  pavilionGroup.name = 'requiem_memorial_pavilion';
  pavilionGroup.position.set(7.65, 0, -2.35);
  pavilionGroup.rotation.y = -0.32;
  group.add(pavilionGroup);

  pavilionGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.62, d: 1.24, opacity: 0.46, shape: 'rect', color: 0x060d1c })
  );

  // 两阶切角凿面雪石碑座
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
  const stBase = new THREE.Mesh(stBaseGeo, weatheredStoneMat);
  stBase.receiveShadow = true;
  const stStep = new THREE.Mesh(stBaseGeo, carvedMarbleMat);
  stStep.scale.set(0.84, 0.72, 0.80);
  stStep.position.y = 0.18;
  pavilionGroup.add(stBase, stStep);

  // 露天哥特尖拱寒石铭碑本体（ExtrudeGeometry 优雅三叶尖拱 + 内凹浮雕框）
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
  const steleBody = new THREE.Mesh(steleBodyGeo, carvedMarbleMat);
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
  const nicheFrame = new THREE.Mesh(nicheFrameGeo, weatheredStoneMat);
  nicheFrame.castShadow = true;
  pavilionGroup.add(nicheFrame);

  // 嵌入哥特石龛内的手刻寒石安魂铭碑浮雕面（控曝防夜间刺白）
  const verseTex = createRequiemVerseTex(THREE, tracker, H);
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: verseTex,
    color: 0xd0deee,
    emissive: new THREE.Color(0x112442),
    emissiveIntensity: 0.12,
    roughness: 0.68,
    metalness: 0.04,
  }));
  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.68, 1.18)), steleFaceMat);
  steleFace.position.set(0, 1.16, 0.132);
  pavilionGroup.add(steleFace);

  // 碑顶暗金星芒尖饰 + 两侧哥特雕花护肩尖塔 + 碑前精雕车床雪石古籍读经台（高度精准 ~0.84m，告别素圆柱！）
  const steleFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), champagneGoldMat);
  steleFinial.scale.set(0.72, 1.48, 0.72);
  steleFinial.position.set(0, 2.46, 0);
  for (const sx of [-0.49, 0.49]) {
    const sidePil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.056, 1.30, 8)), weatheredStoneMat);
    sidePil.position.set(sx, 0.96, 0.06);
    const sideSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.068, 0.24, 6)), carvedMarbleMat);
    sideSpire.position.set(sx, 1.72, 0.06);
    pavilionGroup.add(sidePil, sideSpire);
  }
  const lecPedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.21, 0.08),
    new THREE.Vector2(0.14, 0.16),
    new THREE.Vector2(0.105, 0.64),
    new THREE.Vector2(0.155, 0.72),
    new THREE.Vector2(0.17, 0.78),
    new THREE.Vector2(0.002, 0.78),
  ];
  const lecternPed = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lecPedProfile, 14)), weatheredStoneMat);
  lecternPed.position.set(0, 0.0, 0.46);
  lecternPed.castShadow = true;
  lecternPed.receiveShadow = true;
  const lecternCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.014, 6, 18)), champagneGoldMat);
  lecternCollar.rotation.x = Math.PI * 0.5;
  lecternCollar.position.set(0, 0.74, 0.46);
  const lecternSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.036, 0.38)), carvedMarbleMat);
  lecternSlope.position.set(0, 0.82, 0.48);
  lecternSlope.rotation.x = 0.36;
  lecternSlope.castShadow = true;
  lecternSlope.receiveShadow = true;
  const lecternLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.028, 0.032)), champagneGoldMat);
  lecternLip.position.set(0, 0.768, 0.652);
  lecternLip.rotation.x = 0.36;
  pavilionGroup.add(steleFinial, lecternPed, lecternCollar, lecternSlope, lecternLip);

  [-0.46, 0.46].forEach((fx, fi) => {
    const pavFlowers = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.42,
      height: 0.34,
      depth: 0.32,
      layers: 5,
      color: 0x8ea8c6,
      seed: 309 + fi * 17,
      swayAmp: 0.034,
      withShadow: false,
    });
    pavFlowers.position.set(fx, 0.02, 0.50);
    pavilionGroup.add(pavFlowers);
    foliageItems.push(pavFlowers);
  });

  /* ==========================================================================
   * 【R6 · FIX-06】次级微细节与极北耐寒冻霜冰植
   *   - 全部 7 处地被均采用低饱和冻霜灰蓝耐寒冰植（彻底清除所有违和高饱和翠绿无雪 ivy 灌木球！）
   *   - 石径边散落的落瓣、透亮小冰晶、被风轻掀的手札纸页
   *   - 3 处外缘白石祈愿石堆与冷蓝/雪银祈愿丝带
   * ========================================================================== */

  // 1. 破雪而出的低饱和冻霜灰蓝耐寒冰植（零翠绿、零发白死白团！）
  const sproutSpots = [
    { x: 0.22,  z: 1.15,  style: 'frostBloom', color: 0x90acc8, w: 0.84, h: 0.36, seed: 401 },
    { x: 3.45,  z: 1.25,  style: 'frostBloom', color: 0x7692b0, w: 0.76, h: 0.32, seed: 402 },
    { x: -5.65, z: -1.12, style: 'frostBloom', color: 0x8aa6c4, w: 0.82, h: 0.34, seed: 403 },
    { x: -5.25, z: -1.35, style: 'frostBloom', color: 0x7c98b6, w: 0.68, h: 0.30, seed: 404 },
    { x: 6.22,  z: 1.52,  style: 'frostBloom', color: 0x8eaac6, w: 0.82, h: 0.36, seed: 405 },
    { x: 8.85,  z: 1.38,  style: 'frostBloom', color: 0x708ca8, w: 0.74, h: 0.32, seed: 406 },
    { x: 13.45, z: -0.65, style: 'frostBloom', color: 0x86a2be, w: 0.78, h: 0.34, seed: 407 },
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
      swayAmp: 0.036,
      withShadow: false,
    });
    cl.position.set(sp.x, 0.0, sp.z);
    group.add(cl);
    foliageItems.push(cl);
  }

  // 2. 地面自然散落微细节（严避 4 处冰镜水池与中央行道，极夜柔蓝调校防刺白）
  const scatterSpecs = [
    // 冷瓷落瓣：环绕祭坛长凳外缘、圣剑外沿与老霁剑旁
    { x: -5.60, z: 2.24, opts: { type: 'petals', count: 16, radius: 1.25, scale: 0.90, color: 0xc2d6ec, y: 0.036, seed: 502 } },
    { x: 5.95,  z: 2.28, opts: { type: 'petals', count: 14, radius: 1.45, scale: 0.88, color: 0xc6daef, y: 0.036, seed: 503 } },
    { x: 13.45, z: 1.45, opts: { type: 'petals', count: 14, radius: 1.35, scale: 0.88, color: 0xc0d4ea, y: 0.036, seed: 504 } },
    // 透亮融冰小冰晶石子：仅沿最外侧步道边缘散布，绝不散入中路与水池
    { x: -10.5, z: -2.42, opts: { type: 'pebbles', count: 16, width: 5.5, depth: 0.45, scale: 0.72, color: 0x7ea6cf, seed: 601 } },
    { x: 11.2,  z: 2.45,  opts: { type: 'pebbles', count: 16, width: 6.2, depth: 0.45, scale: 0.72, color: 0x86aed6, seed: 602 } },
    // 微风轻掀的追忆手札纸页：祭坛长凳干燥雪边与铭碑旁（对齐铭碑新坐标）
    { x: -5.05, z: 2.12,  opts: { type: 'papers', count: 4, radius: 0.65, scale: 0.82, color: 0x3b6cb4, y: 0.037, seed: 701 } },
    { x: 7.75,  z: -1.80, opts: { type: 'papers', count: 4, radius: 0.65, scale: 0.80, color: 0x4c7ec6, y: 0.037, seed: 702 } },
    // 步道最外缘零星柔软积雪块
    { x: -13.2, z: 2.38, opts: { type: 'snow', count: 8, width: 4.2, depth: 0.65, scale: 0.60, color: 0x9cb6d4, seed: 801 } },
    { x: 11.4,  z: 2.35, opts: { type: 'snow', count: 8, width: 4.2, depth: 0.65, scale: 0.60, color: 0x9cb6d4, seed: 802 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // 3. 3 处外缘白石祈愿石堆与寒风轻拂的银蓝/冷白祈愿丝带
  const cairnStoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.14, 1));
  const ribbonMatBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6ea4de,
    emissive: new THREE.Color(0x1b467a),
    emissiveIntensity: 0.16,
    roughness: 0.56,
    side: THREE.DoubleSide,
  }));
  const ribbonMatWhite = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbfd4ea,
    emissive: new THREE.Color(0x223d64),
    emissiveIntensity: 0.14,
    roughness: 0.56,
    side: THREE.DoubleSide,
  }));

  const cairnSpecs = [
    { x: -8.65, z: 1.88, ry: 0.42, blue: false, phase: 0.4 },
    { x: 8.85,  z: 1.72, ry: -0.22, blue: true, phase: 2.1 },
    { x: 13.38, z: -0.28, ry: -0.50, blue: false, phase: 4.0 },
  ];

  for (let i = 0; i < cairnSpecs.length; i++) {
    const cs = cairnSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);
    cg.rotation.y = cs.ry;

    // 3 枚叠放圆润风化石祈愿石堆
    for (let s = 0; s < 3; s++) {
      const st = new THREE.Mesh(cairnStoneGeo, s === 1 ? weatheredStoneMat : carvedMarbleMat);
      const rSc = 1.15 - s * 0.26;
      st.scale.set(rSc * 1.15, 0.52, rSc);
      st.position.set((s - 1) * 0.02, 0.06 + s * 0.11, 0);
      cg.add(st);
    }

    // 细长暗金立签与迎风轻扬丝带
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
    cg.add(ribbon, H.createContactShadowDecal(tracker, { w: 0.56, d: 0.56, opacity: 0.38, color: 0x060d1c }));
    group.add(cg);

    prayerRibbons.push({ geo: ribGeo, restZ: ribRestZ, phase: cs.phase });
  }

  /* ==========================================================================
   * 【R7】小景局部冷银极夜微尘（环绕祭茶席轻盈上升）
   * ========================================================================== */
  const altarMotes = H.createSunbeamDustMotes(tracker, {
    count: 42,
    width: 5.2,
    height: 3.4,
    depth: 4.4,
    colors: [0x86c8f6, 0xd0e8ff, 0xead69e, 0x6aa8e2],
    size: 15,
    opacity: 0.42,
    speed: 0.24,
    seed: 977,
  });
  altarMotes.position.set(-5.45, 1.85, 1.45);
  group.add(altarMotes);

  /* ==========================================================================
   * 【R8】新增 2 处原著终章「破冰终章·告别与新生」克制温情 [E] 微交互
   *   1) requiem_mirror_sky      @ (1.85, 1.92)   r = 1.55（中央安魂冰镜水池南缘）
   *   2) requiem_blossom_journal @ (-5.65, 1.78)  r = 1.55（西翼祭茶席、安魂白花与追忆手札正前方）
   *   均严格落在 walkBounds(x∈[-18.5,18.5], z∈[-2.5,2.6]) 内；
   *   默认出生点 (-4.0, 1.05) 处 100% 隐藏光环，走近 1.65m 内柔缓显现。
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

  // 走近显形交互地标光环（隐藏半空悬浮菱钻、绝不落于家具下方、出生点零显形！）
  function addPropInteractMarker(x, z, color, radius = 0.58) {
    const mk = H.createFloorMarker(tracker, { color, radius, isPortal: false });
    mk.group.position.set(x, 0, z);
    const ringMesh = mk.group.children && mk.group.children[0];
    const gemMesh = mk.group.children && mk.group.children[1];
    if (gemMesh) gemMesh.visible = false;
    const ringMat = ringMesh && ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity
      ? ringMesh.material
      : null;
    const baseOp = ringMat ? ringMat.uniforms.uOpacity.value : 0.24;
    mk.group.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x, z, ringMat, baseOp });
  }
  addPropInteractMarker(1.85, 1.92, 0xbae6fd, 0.58);   // 中央冰镜水池南岸干雪边
  addPropInteractMarker(-5.65, 1.78, 0xfde68a, 0.42);  // 西翼哥特安魂供奉石桌正前方（零穿家具、距出生点 1.80m 初始隐藏）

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
      x: -5.65,
      z: 1.78,
      radius: 1.55,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.journalBurstTimer = fxState.journalBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.26, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.0, x: -5.60, y: 1.35, z: 2.52 });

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

    // 3. 同步主场景体积火盆暖光呼吸（严控不透明度 <= 0.22 零过曝烧白）
    const brazierInt = brazierLightRef ? brazierLightRef.intensity : 0.45;
    const flameLevel = THREE.MathUtils.clamp((brazierInt - 0.15) / 3.8, 0.12, 1.0);
    brazierEmberAura.haloMat.opacity = Math.min(0.22, 0.08 + flameLevel * 0.14);
    const auraSc = 0.85 + flameLevel * 0.32 + Math.sin(elapsed * 6.4) * 0.03;
    brazierEmberAura.group.scale.set(auraSc, auraSc * 0.92, auraSc);

    // 4. 雪瓷清茶温热白汽与手札翻页微动
    steamClock += safeDt * (1.0 + journalBoost * 1.05);
    for (let i = 0; i < teaSteamWisps.length; i++) {
      const sw = teaSteamWisps[i];
      const cyc = (steamClock * 0.34 + sw.phase) % 1.0;
      sw.mesh.position.set(
        sw.baseX + Math.sin(steamClock * 1.6 + sw.phase) * 0.014,
        0.10 + cyc * 0.22,
        sw.baseZ + Math.cos(steamClock * 1.3 + sw.phase) * 0.010
      );
      const sc = 0.62 + cyc * 0.72;
      sw.mesh.scale.set(sc, 0.8 + cyc * 0.6, 1);
      sw.mat.opacity = Math.sin(cyc * Math.PI) * (0.14 + journalBoost * 0.08);
    }
    flutterPage.rotation.z = 0.12 + Math.sin(elapsed * (1.8 + wind * 1.4)) * (0.04 + wind * 0.04 + journalBoost * 0.06);

    // 5. 耐寒冻霜冰植、立体冰百合与祈愿丝带轻风柔摆
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const bellAmp = 0.025 + wind * 0.042;
    for (let i = 0; i < snowbellGroups.length; i++) {
      const sg = snowbellGroups[i];
      sg.group.rotation.z = Math.sin(elapsed * 1.8 + sg.phase) * bellAmp;
      sg.group.rotation.x = Math.cos(elapsed * 1.3 + sg.phase) * bellAmp * 0.55;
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

    // 6. 地面落瓣与手札纸页随风轻掀（复用 flutterEnv 杜绝逐帧 GC）
    flutterEnv.windStrength = (mirrorBoost > 0.05 || journalBoost > 0.05)
      ? Math.max(wind, 0.52)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 7. 局部微光尘与走近显形交互提示光环（出生点 (-4.0, 1.05) 零发光圈！）
    altarMotes.update(safeDt, elapsed, safeEnv);
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -4.0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 1.05;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = Math.hypot(px - im.x, pz - im.z);
      const prox = THREE.MathUtils.clamp((1.65 - dist) / 0.65, 0, 1);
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
    teaSteamWisps.length = 0;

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
