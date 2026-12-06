/**
 * js/world3d/layers/beach/props.js
 * 领地海崖 · 海滨别墅与月虹灯塔（beach）— R5/R6/R8 英雄级《海与贝壳》精致道具景与原著微交互层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、全资源 tracker 托管规范：
 *   1. 英雄道具组 A【海崖雪瓷野餐茶歇席】@ (-2.95, 0, 1.95)：
 *      - 顶点褶皱亚麻野餐毯（自绘皇家蓝格纹与香槟金蕾丝边纹理）+ 低矮藤编野餐匣（黄铜扣/皮带/毛毯）
 *      - H.createTeaServiceSet 雪瓷三层茶具（热气袅袅）+ H.createDetailedBookstack 素描本与海风丝带书签
 *      - 冰蓝刺绣软垫与雪瓷花瓶，全员配接触阴影
 *   2. 英雄道具组 B【潮池贝壳标本与月光漂流瓶】@ (-4.35, 0, -0.78)：
 *      - 湿润扁平玄武岩潮石台座 + 定制 LatheGeometry 透明软木塞玻璃漂流瓶（内嵌卷起羊皮纸信笺与微弱星芒自发光，零 PointLight）
 *      - 定制 LatheGeometry 螺旋海螺 + 珠母扇贝标本 + 敞盖木标本盒与黄铜小放大镜
 *   3. 英雄道具组 C【海崖雕花观景灯柱与海景画架】@ (5.35, 0, -1.42)：
 *      - 3 盏 H.createCarvedLanternPost（withLight: false，防风暖金玻璃罩 + 地面微光碟片）
 *      - 核桃木写生画架 + H.createOrnateFramePainting（subject: 'seascape', withPointLight: false）
 *      - 旋木圆凳 + ExtrudeGeometry 调色盘与六色油彩 + LatheGeometry 松节油瓶与画笔
 *   4. R6 海崖野花丛（H.createLayeredFoliageCluster frostBloom/rose/wisteria）与贝砾/落瓣/风吹素描纸散落
 *   5. R8 3 处克制西幻轻小说《海与贝壳》口吻 [E] 微交互（与既有出口/交互/NPC 全程间距 >= 2.2m，配 H.createFloorMarker）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 自绘雪瓷亚麻野餐毯 CanvasTexture（皇家蓝格纹边框 + 香槟金蕾丝花边 + 四角冰晶暗纹） */
function createPicnicLinenTex(THREE, tracker) {
  const w = 512;
  const h = 384;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 雪瓷暖白亚麻底布
  ctx.fillStyle = '#f6f8fc';
  ctx.fillRect(0, 0, w, h);

  // 细密亚麻经纬织纹
  ctx.strokeStyle = 'rgba(186, 206, 232, 0.24)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // 柔和冰蓝菱格暗纹（中央主区）
  ctx.strokeStyle = 'rgba(125, 178, 240, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 56; x <= w - 56; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 48);
    ctx.lineTo(x, h - 48);
    ctx.stroke();
  }
  for (let y = 48; y <= h - 48; y += 36) {
    ctx.beginPath();
    ctx.moveTo(56, y);
    ctx.lineTo(w - 56, y);
    ctx.stroke();
  }

  // 皇家蓝外缘双织带
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 14;
  ctx.strokeRect(26, 24, w - 52, h - 48);
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 40, w - 84, h - 80);

  // 香槟金细绣线与外缘蕾丝波浪金边
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 3.2;
  ctx.strokeRect(34, 32, w - 68, h - 64);

  ctx.fillStyle = '#f3d482';
  for (let x = 14; x < w - 10; x += 14) {
    ctx.beginPath();
    ctx.arc(x, 9, 4.2, 0, Math.PI * 2);
    ctx.arc(x, h - 9, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 14; y < h - 10; y += 14) {
    ctx.beginPath();
    ctx.arc(9, y, 4.2, 0, Math.PI * 2);
    ctx.arc(w - 9, y, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 四角小型维斯特利亚雪晶刺绣角徽
  const corners = [[68, 62], [w - 68, 62], [68, h - 62], [w - 68, h - 62]];
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < corners.length; i++) {
    const [cx, cy] = corners[i];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#e5c16b';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 自绘藤编野餐匣编织纹理 CanvasTexture */
function createWickerWeaveTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#9a7144';
  ctx.fillRect(0, 0, sz, sz);

  const cell = 16;
  for (let y = 0; y < sz; y += cell) {
    for (let x = 0; x < sz; x += cell) {
      const alt = ((x / cell) + (y / cell)) % 2 === 0;
      const grad = alt
        ? ctx.createLinearGradient(x, y, x + cell, y)
        : ctx.createLinearGradient(x, y, x, y + cell);
      grad.addColorStop(0.0, '#78522d');
      grad.addColorStop(0.45, '#c49660');
      grad.addColorStop(0.55, '#d1a46d');
      grad.addColorStop(1.0, '#734d28');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      ctx.strokeStyle = 'rgba(42, 24, 10, 0.36)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 1.4);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 定制 LatheGeometry 优雅螺旋尖塔海螺（与扇贝组成潮池贝壳标本组） */
function createLatheSpiralConch(THREE, tracker, mat, goldRimMat) {
  const g = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.018, 0.03),
    new THREE.Vector2(0.032, 0.06),
    new THREE.Vector2(0.028, 0.075),
    new THREE.Vector2(0.052, 0.115),
    new THREE.Vector2(0.044, 0.132),
    new THREE.Vector2(0.076, 0.180),
    new THREE.Vector2(0.066, 0.198),
    new THREE.Vector2(0.104, 0.255),
    new THREE.Vector2(0.116, 0.310),
    new THREE.Vector2(0.092, 0.365),
    new THREE.Vector2(0.048, 0.405),
    new THREE.Vector2(0.002, 0.422),
  ];
  const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(profile, 22)), mat);
  body.rotation.z = -Math.PI * 0.44;
  body.castShadow = true;
  g.add(body);

  // 螺旋壳脊珍珠细棱环
  const ridgeYs = [0.068, 0.125, 0.190, 0.268];
  const ridgeRs = [0.031, 0.051, 0.075, 0.106];
  for (let i = 0; i < ridgeYs.length; i++) {
    const ring = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(ridgeRs[i], 0.0065, 6, 18)),
      goldRimMat
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ridgeYs[i];
    body.add(ring);
  }
  return g;
}

/** 定制浮雕波纹扇贝壳（ExtrudeGeometry 扇形贝体 + 放射状珠母肋脊） */
function createFlutedScallopShell(THREE, tracker, mat) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  const ribs = 9;
  const rOut = 0.145;
  for (let i = 0; i <= ribs * 2; i++) {
    const t = i / (ribs * 2);
    const a = -Math.PI * 0.42 + t * Math.PI * 0.84;
    const rad = i % 2 === 0 ? rOut : rOut * 0.90;
    shape.lineTo(Math.sin(a) * rad, Math.cos(a) * rad);
  }
  shape.closePath();

  const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  geo.rotateX(-Math.PI * 0.5);
  const shell = new THREE.Mesh(geo, mat);
  shell.castShadow = true;
  g.add(shell);

  // 放射状贝壳肋线
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.006, 0.125, 5));
  ribGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < 5; i++) {
    const a = -0.58 + (i / 4) * 1.16;
    const rib = new THREE.Mesh(ribGeo, mat);
    rib.position.set(Math.sin(a) * 0.068, 0.022, -Math.cos(a) * 0.068);
    rib.rotation.y = -a;
    g.add(rib);
  }
  return g;
}

/** 自绘防风灯笼温暖磨砂渐变玻璃贴图（中心柔和蜜糖暖金、上下渐隐暖琥珀，杜绝过曝纯白死块） */
function createFrostedLanternGlassTex(THREE, tracker) {
  const w = 128;
  const h = 128;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#8f4c18');
  g.addColorStop(0.22, '#cf8230');
  g.addColorStop(0.50, '#f8d998');
  g.addColorStop(0.78, '#cc7d2c');
  g.addColorStop(1.0, '#7d4012');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 轻微磨砂微粒与竖向手工吹制玻璃细肋纹
  for (let x = 0; x < w; x += 12) {
    ctx.fillStyle = 'rgba(255, 240, 200, 0.12)';
    ctx.fillRect(x + 4, 0, 2.5, h);
    ctx.fillStyle = 'rgba(84, 42, 12, 0.14)';
    ctx.fillRect(x, 0, 1.5, h);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔软鼓腹捏角滚边软枕构造器（高细分有机枕形曲面 + 周圈滚边管 + 四角流苏结，告别硬盒肥皂块） */
function createPlushPillowMesh(THREE, tracker, {
  w = 0.46,
  h = 0.16,
  d = 0.44,
  bodyMat,
  pipingMat,
  tasselMat,
} = {}) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1.0, 26, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    // 球坐标映射到圆润微鼓方形软枕：四角柔和微捏舒展、中心蓬松鼓腹、缝边收紧
    const sx = Math.sign(ux) * Math.pow(Math.abs(ux), 0.72);
    const sz = Math.sign(uz) * Math.pow(Math.abs(uz), 0.72);
    const cornerPinch = 1.0 + 0.16 * (sx * sx * sz * sz);
    const edgeDist = Math.max(Math.abs(sx), Math.abs(sz));
    const puff = Math.pow(Math.max(0.0, 1.0 - edgeDist * edgeDist * 0.88), 0.62);
    // 中央轻微压扣凹陷 + 边缘布料自然柔和褶皱
    const rCenter = Math.hypot(sx, sz);
    const tuftDimple = 1.0 - 0.14 * Math.exp(-rCenter * rCenter * 18.0);
    const seamCrease = 0.012 * Math.sin(Math.atan2(sz, sx) * 8.0) * edgeDist * edgeDist;

    const px = sx * (w * 0.5) * cornerPinch;
    const pz = sz * (d * 0.5) * cornerPinch;
    const py = uy * (h * 0.5) * (0.22 + 0.95 * puff) * tuftDimple + seamCrease;
    pos.setXYZ(i, px, py, pz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  // 焊接接缝法线确保丝滑布面受光
  const norm = geo.attributes.normal;
  const accum = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    let a = accum.get(key);
    if (!a) {
      a = [0, 0, 0, []];
      accum.set(key, a);
    }
    a[0] += norm.getX(i);
    a[1] += norm.getY(i);
    a[2] += norm.getZ(i);
    a[3].push(i);
  }
  accum.forEach((a) => {
    if (a[3].length > 1) {
      const inv = 1 / (Math.hypot(a[0], a[1], a[2]) || 1);
      for (let k = 0; k < a[3].length; k++) {
        norm.setXYZ(a[3][k], a[0] * inv, a[1] * inv, a[2] * inv);
      }
    }
  });
  norm.needsUpdate = true;

  const pillowBody = new THREE.Mesh(tracker.geo(geo), bodyMat);
  pillowBody.castShadow = true;
  pillowBody.receiveShadow = true;
  g.add(pillowBody);

  // 周圈精致滚边嵌条（封闭弧线 TubeGeometry）
  const hw = w * 0.51;
  const hd = d * 0.51;
  const pipingPts = [
    new THREE.Vector3(-hw * 0.94, 0.0, -hd * 0.94),
    new THREE.Vector3(0, 0.008, -hd * 1.01),
    new THREE.Vector3(hw * 0.94, 0.0, -hd * 0.94),
    new THREE.Vector3(hw * 1.01, 0.006, 0),
    new THREE.Vector3(hw * 0.94, 0.0, hd * 0.94),
    new THREE.Vector3(0, 0.008, hd * 1.01),
    new THREE.Vector3(-hw * 0.94, 0.0, hd * 0.94),
    new THREE.Vector3(-hw * 1.01, 0.006, 0),
  ];
  const pipingCurve = new THREE.CatmullRomCurve3(pipingPts, true, 'catmullrom', 0.45);
  const piping = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(pipingCurve, 36, 0.011, 7, true)), pipingMat);
  g.add(piping);

  // 中央装饰小织布纽扣
  const btn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8)), pipingMat);
  btn.scale.set(1, 0.45, 1);
  btn.position.y = h * 0.42;
  g.add(btn);

  // 四角精致小流苏结
  const tasselGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 6));
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < corners.length; i++) {
    const [sx, sz] = corners[i];
    const t = new THREE.Mesh(tasselGeo, tasselMat || pipingMat);
    t.scale.set(1.2, 0.72, 1.2);
    t.position.set(sx * hw * 0.96, -0.006, sz * hd * 0.96);
    g.add(t);
  }
  return g;
}

function makePropRng(seed) {
  let s = (Math.floor(seed) >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash3Prop(ix, iy, iz, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647) + Math.imul(seed, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise3Prop(x, y, z, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  const n000 = hash3Prop(ix, iy, iz, seed);
  const n100 = hash3Prop(ix + 1, iy, iz, seed);
  const n010 = hash3Prop(ix, iy + 1, iz, seed);
  const n110 = hash3Prop(ix + 1, iy + 1, iz, seed);
  const n001 = hash3Prop(ix, iy, iz + 1, seed);
  const n101 = hash3Prop(ix + 1, iy, iz + 1, seed);
  const n011 = hash3Prop(ix, iy + 1, iz + 1, seed);
  const n111 = hash3Prop(ix + 1, iy + 1, iz + 1, seed);
  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;
  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return nxy0 + (nxy1 - nxy0) * uz;
}

function fbm3Prop(x, y, z, seed) {
  return (
    noise3Prop(x, y, z, seed) * 0.54 +
    noise3Prop(x * 2.09 + 5.1, y * 2.03 - 3.7, z * 2.13 + 2.9, seed + 23) * 0.30 +
    noise3Prop(x * 4.21 - 4.3, y * 4.11 + 8.1, z * 4.17 - 6.2, seed + 53) * 0.16
  );
}

/** 程序化多尺度海蚀灰岩 PBR 贴图组（潮池台座与路缘海砾共用：沉积层理、暗裂隙 AO、盐霜与岩脚苔藓） */
function createTidalLimestonePbrSet(THREE, tracker, seed = 7309) {
  const sz = 512;
  const colC = makeSafeCanvas(sz, sz);
  const hC = makeSafeCanvas(sz, sz);
  const rC = makeSafeCanvas(sz, sz);
  if (!colC || !hC || !rC) return { map: null, normalMap: null, roughnessMap: null };

  const cctx = colC.getContext('2d');
  const hctx = hC.getContext('2d', { willReadFrequently: true });
  const rctx = rC.getContext('2d');
  const rng = makePropRng(seed);

  cctx.fillStyle = '#9ea4aa';
  cctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#8e8e8e';
  hctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#dadada';
  rctx.fillRect(0, 0, sz, sz);

  // 1. 多尺度不规则海蚀灰岩层理（提亮为明晰海岸灰岩色阶，告别暗沉泥石）
  let yCursor = 0;
  let bIdx = 0;
  while (yCursor < sz) {
    const bandH = 14 + rng() * 32;
    const warm = (rng() - 0.38) * 24;
    const baseV = 146 + Math.floor((rng() - 0.45) * 34);
    const br = Math.max(96, Math.min(208, Math.round(baseV + warm * 0.65)));
    const bg = Math.max(98, Math.min(208, Math.round(baseV + warm * 0.35 + 2)));
    const bb = Math.max(96, Math.min(206, Math.round(baseV - warm * 0.15 + 3)));
    const hv = Math.max(68, Math.min(220, Math.round(118 + (rng() - 0.45) * 76)));
    const rv = Math.max(194, Math.min(248, Math.round(220 + (rng() - 0.5) * 38)));

    const amp = 4 + rng() * 8;
    const phase = rng() * Math.PI * 2;
    const freq = 1 + (bIdx % 3);

    const drawBand = (ctx, y0, h) => {
      ctx.beginPath();
      for (let x = 0; x <= sz; x += 16) {
        const wv = Math.sin((x / sz) * Math.PI * 2 * freq + phase) * amp + Math.cos((x / sz) * Math.PI * 4 - phase * 1.3) * (amp * 0.42);
        if (x === 0) ctx.moveTo(x, y0 + wv);
        else ctx.lineTo(x, y0 + wv);
      }
      for (let x = sz; x >= 0; x -= 16) {
        const wv = Math.sin((x / sz) * Math.PI * 2 * freq + phase + 0.3) * amp;
        ctx.lineTo(x, y0 + h + wv);
      }
      ctx.closePath();
    };

    drawBand(cctx, yCursor, bandH + 4);
    cctx.fillStyle = `rgb(${br},${bg},${bb})`;
    cctx.fill();
    drawBand(hctx, yCursor, bandH + 4);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fill();
    drawBand(rctx, yCursor, bandH + 4);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fill();

    cctx.beginPath();
    hctx.beginPath();
    for (let x = 0; x <= sz; x += 14) {
      const wv = Math.sin((x / sz) * Math.PI * 2 * freq + phase) * amp + Math.cos((x / sz) * Math.PI * 4 - phase * 1.3) * (amp * 0.42);
      if (x === 0) {
        cctx.moveTo(x, yCursor + wv);
        hctx.moveTo(x, yCursor + wv);
      } else {
        cctx.lineTo(x, yCursor + wv);
        hctx.lineTo(x, yCursor + wv);
      }
    }
    cctx.strokeStyle = 'rgba(54, 60, 68, 0.46)';
    cctx.lineWidth = 1.6 + rng() * 1.8;
    cctx.stroke();
    hctx.strokeStyle = 'rgba(22, 22, 22, 0.88)';
    hctx.lineWidth = 3.2 + rng() * 2.4;
    hctx.stroke();

    yCursor += bandH;
    bIdx++;
  }

  // 2. 纵斜断层解理裂纹
  for (let i = 0; i < 40; i++) {
    let cx = rng() * sz;
    let cy = rng() * sz;
    const steps = 6 + Math.floor(rng() * 9);
    const dx = (rng() - 0.5) * 18;
    const dy = 14 + rng() * 22;
    const lw = 1.4 + rng() * 2.2;
    cctx.beginPath();
    hctx.beginPath();
    cctx.moveTo(cx, cy);
    hctx.moveTo(cx, cy);
    for (let s = 0; s < steps; s++) {
      cx += dx + (rng() - 0.5) * 13;
      cy += dy + (rng() - 0.5) * 8;
      cctx.lineTo(cx, cy);
      hctx.lineTo(cx, cy);
    }
    cctx.strokeStyle = 'rgba(20, 25, 32, 0.65)';
    cctx.lineWidth = lw;
    cctx.stroke();
    hctx.strokeStyle = 'rgba(18, 18, 18, 0.84)';
    hctx.lineWidth = lw + 1.3;
    hctx.stroke();
  }

  // 3. 矿粒质感、白海盐霜与岩脚海苔
  for (let i = 0; i < 2400; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 1.0 + rng() * 3.5;
    const k = rng();
    if (k < 0.25) {
      cctx.fillStyle = 'rgba(218, 220, 218, 0.24)';
      hctx.fillStyle = 'rgba(206, 206, 206, 0.25)';
    } else if (k < 0.55) {
      cctx.fillStyle = 'rgba(40, 45, 50, 0.30)';
      hctx.fillStyle = 'rgba(46, 46, 46, 0.34)';
    } else {
      cctx.fillStyle = 'rgba(156, 148, 136, 0.22)';
      hctx.fillStyle = 'rgba(162, 162, 162, 0.22)';
    }
    cctx.fillRect(x, y, r * 1.4, r);
    hctx.fillRect(x, y, r * 1.4, r);
  }
  for (let i = 0; i < 90; i++) {
    const x = rng() * sz;
    const y = sz * (0.56 + rng() * 0.44);
    const rad = 10 + rng() * 26;
    const g = cctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0.0, 'rgba(68, 90, 66, 0.40)');
    g.addColorStop(0.65, 'rgba(58, 78, 58, 0.16)');
    g.addColorStop(1.0, 'rgba(58, 78, 58, 0)');
    cctx.fillStyle = g;
    cctx.beginPath();
    cctx.arc(x, y, rad, 0, Math.PI * 2);
    cctx.fill();
  }

  // 4. 无缝 3×3 Sobel 法线贴图
  const src = hctx.getImageData(0, 0, sz, sz).data;
  const hf = new Float32Array(sz * sz);
  for (let i = 0, p = 0; i < sz * sz; i++, p += 4) hf[i] = src[p] / 255;
  const nC = makeSafeCanvas(sz, sz);
  const nctx = nC.getContext('2d');
  const outImg = nctx.createImageData(sz, sz);
  const dst = outImg.data;
  const strength = 3.2;
  for (let y = 0; y < sz; y++) {
    const ym = ((y - 1 + sz) % sz) * sz;
    const y0 = y * sz;
    const yp = ((y + 1) % sz) * sz;
    for (let x = 0; x < sz; x++) {
      const xm = (x - 1 + sz) % sz;
      const xp = (x + 1) % sz;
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
  nctx.putImageData(outImg, 0, 0);

  const map = new THREE.CanvasTexture(colC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.4, 1.4);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(nC);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(1.4, 1.4);
  if ('NoColorSpace' in THREE) normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rC);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1.4, 1.4);
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.needsUpdate = true;

  return {
    map: tracker.tex(map),
    normalMap: tracker.tex(normalMap),
    roughnessMap: tracker.tex(roughnessMap),
  };
}

/** 断层棱角平顶海蚀阶面潮岩构造器（自然断层棱角 + 平顶海蚀阶台安放标本，彻底告别橡皮泥焊球） */
function createSmoothTidalRockGeo(THREE, tracker, rx, ry, rz, seed, flatTopRatio = 0.56) {
  const base = new THREE.IcosahedronGeometry(1.0, 3);
  const geo = base.index ? base.toNonIndexed() : base;
  if (base.index) base.dispose();
  const pos = geo.attributes.position;
  const rng = makePropRng(Math.floor(seed * 113 + 17));

  const planes = [];
  for (let p = 0; p < 6; p++) {
    const th = (p / 6) * Math.PI * 2 + (rng() - 0.5) * 0.52;
    const ph = 0.42 + rng() * 0.64;
    planes.push({
      nx: Math.cos(th) * Math.sin(ph),
      ny: Math.cos(ph) * 0.38,
      nz: Math.sin(th) * Math.sin(ph),
      d: 0.62 + rng() * 0.20,
    });
  }

  const sdInt = Math.floor(seed * 29) + 11;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const n1 = fbm3Prop(x * 1.85 + seed, y * 2.2 - seed * 0.6, z * 1.85 + seed * 0.3, sdInt);
    const ridge = 1.0 - Math.abs(noise3Prop(x * 2.9 - seed, y * 3.1, z * 2.9 + seed, sdInt + 61) * 2.0 - 1.0);
    // 阶梯状海岸岩层折面 + 清晰棱脊
    const stepFrac = (y + (n1 - 0.5) * 0.14) * 3.4;
    const stepShelf = (Math.floor(stepFrac) + Math.min(1, Math.max(0, (stepFrac - Math.floor(stepFrac) - 0.66) / 0.34))) / 3.4;
    const radScale = 0.84 + n1 * 0.24 + ridge * 0.16;
    x *= radScale;
    y = y * 0.74 + stepShelf * 0.26;
    z *= radScale;

    for (let p = 0; p < planes.length; p++) {
      const pl = planes[p];
      const dot = x * pl.nx + y * pl.ny + z * pl.nz;
      if (dot > pl.d) {
        const excess = (dot - pl.d) * 0.86;
        x -= pl.nx * excess;
        y -= pl.ny * excess;
        z -= pl.nz * excess;
      }
    }

    // 清晰平顶海蚀阶台便于稳固承托漂流瓶、贝壳与标本匣
    const capY = flatTopRatio + (n1 - 0.5) * 0.03;
    if (y > capY) y = capY + (y - capY) * 0.06;
    const baseFlare = y < 0 ? (1.0 + Math.abs(y) * 0.26) : (1.0 - Math.max(0, y) * 0.12);

    pos.setXYZ(i, x * rx * baseFlare, y * ry * (y < 0 ? 0.52 : 1.0), z * rz * baseFlare);
  }
  pos.needsUpdate = true;

  const triCount = pos.count / 3;
  const uvs = new Float32Array(pos.count * 2);
  const faceNormals = new Float32Array(triCount * 3);
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    vA.fromBufferAttribute(pos, i0);
    vB.fromBufferAttribute(pos, i0 + 1);
    vC.fromBufferAttribute(pos, i0 + 2);
    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    fn.crossVectors(e1, e2).normalize();
    faceNormals[t * 3] = fn.x;
    faceNormals[t * 3 + 1] = fn.y;
    faceNormals[t * 3 + 2] = fn.z;

    const ax = Math.abs(fn.x);
    const ay = Math.abs(fn.y);
    const az = Math.abs(fn.z);
    for (let k = 0; k < 3; k++) {
      const vi = i0 + k;
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);
      if (ay >= ax && ay >= az) {
        uvs[vi * 2] = vx * 0.85 + 0.5;
        uvs[vi * 2 + 1] = vz * 0.85 + 0.5;
      } else if (ax >= az) {
        uvs[vi * 2] = vz * 0.85 + 0.5;
        uvs[vi * 2 + 1] = vy * 1.15 + 0.5;
      } else {
        uvs[vi * 2] = vx * 0.85 + 0.5;
        uvs[vi * 2 + 1] = vy * 1.15 + 0.5;
      }
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const buckets = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`;
    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
    }
    list.push(i);
  }
  const normals = new Float32Array(pos.count * 3);
  const creaseCos = 0.82;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.floor(i / 3);
    const fnx = faceNormals[t * 3];
    const fny = faceNormals[t * 3 + 1];
    const fnz = faceNormals[t * 3 + 2];
    const key = `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`;
    const list = buckets.get(key);
    let sx = fnx;
    let sy = fny;
    let sz = fnz;
    if (list && list.length > 1) {
      for (let k = 0; k < list.length; k++) {
        const oi = list[k];
        if (oi === i) continue;
        const ot = Math.floor(oi / 3);
        const onx = faceNormals[ot * 3];
        const ony = faceNormals[ot * 3 + 1];
        const onz = faceNormals[ot * 3 + 2];
        if (fnx * onx + fny * ony + fnz * onz >= creaseCos) {
          sx += onx;
          sy += ony;
          sz += onz;
        }
      }
    }
    const inv = 1 / (Math.hypot(sx, sy, sz) || 1);
    normals[i * 3] = sx * inv;
    normals[i * 3 + 1] = sy * inv;
    normals[i * 3 + 2] = sz * inv;
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return tracker.geo(geo);
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'beach_props_layer';

  const sampleCliffY =
    built && built.group && built.group.userData && typeof built.group.userData.sampleCliffY === 'function'
      ? built.group.userData.sampleCliffY
      : (wx, wz) => {
          const vx = wx - 0.5;
          const vz = wz + 0.3;
          const distWalk = Math.abs(vz - 0.2);
          const walkBlend = THREE.MathUtils.smoothstep(distWalk, 2.0, 2.8);
          const hill = Math.sin(vx * 0.22) * 0.18 + Math.cos(vz * 0.45) * 0.12;
          const eastRise = vx > 15.5 && vz < -3.2 ? (vx - 15.5) * 0.08 : 0;
          return hill * walkBlend * 0.7 + eastRise - 0.006;
        };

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

  // 共用 PBR 贴图引用（绝不把共享 worldTex 贴图放进 tracker.tex）
  const woodBump = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const woodRough = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const tapestryBump = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.4, 1.4)
    : null;

  // 共享精细材质
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3221,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8a5e3c,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3bf68,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c2e1c,
    roughness: 0.56,
    metalness: 0.08,
  }));

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf6faff,
    roughness: 0.16,
    metalness: 0.05,
    clearcoat: 0.88,
    clearcoatRoughness: 0.10,
  }));

  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.46,
    metalness: 0.12,
  }));

  const iceCushionMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcfe2fa,
    emissive: 0x16294a,
    emissiveIntensity: 0.12,
    bumpMap: tapestryBump,
    bumpScale: 0.015,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const creamThrowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2e9da,
    emissive: 0x261f16,
    emissiveIntensity: 0.10,
    bumpMap: tapestryBump,
    bumpScale: 0.015,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const goldPipingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdec07a,
    roughness: 0.56,
    metalness: 0.25,
  }));

  const tidalLimestonePbr = createTidalLimestonePbrSet(THREE, tracker, 7309);
  const wetTideRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tidalLimestonePbr.map,
    normalMap: tidalLimestonePbr.normalMap,
    normalScale: new THREE.Vector2(1.32, 1.32),
    roughnessMap: tidalLimestonePbr.roughnessMap || ashlarRough,
    color: 0xd8e0e8,
    emissive: 0x26384d,
    emissiveIntensity: 0.18,
    roughness: 0.78,
    metalness: 0.03,
  }));

  const frostedGlassTex = createFrostedLanternGlassTex(THREE, tracker);

  // 柔和粉蓝/矢车菊淡蓝 + 鼠尾草绿滨海绣球贴图（取代高饱和电光蓝灌木）
  const softHydrangeaTex = (() => {
    const sz = 256;
    const c = makeSafeCanvas(sz, sz);
    if (!c) return null;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const rngH = makePropRng(6829);
    ctx.clearRect(0, 0, sz, sz);
    const sageLeaves = ['#3e5c4a', '#4f725b', '#63886d', '#799c80', '#92b095'];
    const powderBlues = ['#9bb8da', '#b0cae6', '#c5daf0', '#dae8f6', '#eef4fa'];
    for (let i = 0; i < 145; i++) {
      const ang = rngH() * Math.PI * 2;
      const rad = Math.pow(rngH(), 0.62) * 90;
      const lx = sz * 0.5 + Math.cos(ang) * rad * 1.06;
      const ly = sz * 0.52 + Math.sin(ang) * rad * 0.88;
      const hBias = (1 - ly / sz) * 0.62 + rngH() * 0.38;
      const ci = Math.min(sageLeaves.length - 1, Math.max(0, Math.floor(hBias * sageLeaves.length)));
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rngH() * Math.PI * 2);
      ctx.fillStyle = sageLeaves[ci];
      ctx.beginPath();
      ctx.ellipse(0, 0, 11 + rngH() * 11, 6 + rngH() * 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (let f = 0; f < 26; f++) {
      const ang = rngH() * Math.PI * 2;
      const rad = Math.pow(rngH(), 0.72) * 76;
      const fx = sz * 0.5 + Math.cos(ang) * rad;
      const fy = sz * 0.45 + Math.sin(ang) * rad * 0.80;
      const pr = 5.2 + rngH() * 4.8;
      ctx.fillStyle = powderBlues[Math.floor(rngH() * powderBlues.length)];
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(pa) * pr * 0.52, fy + Math.sin(pa) * pr * 0.52, pr * 0.50, pr * 0.38, pa, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f8f3e3';
      ctx.beginPath();
      ctx.arc(fx, fy, pr * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();
  const softenBlueShrub = (cluster, styleName) => {
    if (!cluster || !softHydrangeaTex) return;
    if (styleName !== 'frostBloom' && styleName !== 'wisteria') return;
    cluster.traverse((ch) => {
      if (ch && ch.isMesh && ch.material && ch.material.depthWrite !== false && ch.material.alphaTest >= 0.2 && ch.material.map) {
        if (styleName === 'frostBloom') {
          ch.material.map = softHydrangeaTex;
        } else {
          ch.material.color.lerp(new THREE.Color(0xc8d8cc), 0.32);
        }
        ch.material.roughness = 0.86;
        ch.material.needsUpdate = true;
      }
    });
  };

  const rainWetMats = [
    { mat: walnutMat, dryR: 0.72, wetR: 0.30 },
    { mat: honeyOakMat, dryR: 0.68, wetR: 0.28 },
  ];

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  // 0. 可逆清理落在白色长椅、木画架+圆凳、蓝白野餐布、全部路灯基座、大灰岩与木栈道边界保护区内的基底野花草甸实例
  //    （所有家具/基座 footprint 严格外扩 >= 0.35m + 草叶弯弧半径，修复旋转角符号并根治家具穿草，dispose() 时 100% 恢复原矩阵）
  const meadowRestorers = [];
  const PICNIC_CX = -2.95;
  const PICNIC_CZ = 1.95;
  const PICNIC_ROT_Y = 0.16;
  const PICNIC_COS = Math.cos(PICNIC_ROT_Y);
  const PICNIC_SIN = Math.sin(PICNIC_ROT_Y);
  // 毯面尺寸 2.46 × 1.86（半宽 1.23, 半深 0.93），外扩 >= 0.78m（> 0.35m + 草叶半径），杜绝右下角及四边穿草
  const CLEAR_HALF_X = 2.02;
  const CLEAR_HALF_Z = 1.72;

  function isInPropGrassExclusion(wx, wz) {
    // 1) 蓝白野餐布旋转包围盒（修正 Three.js Y 轴逆旋转符号：lx = dx*cos - dz*sin, lz = dx*sin + dz*cos）
    const dx = wx - PICNIC_CX;
    const dz = wz - PICNIC_CZ;
    const lx = dx * PICNIC_COS - dz * PICNIC_SIN;
    const lz = dx * PICNIC_SIN + dz * PICNIC_COS;
    if (Math.abs(lx) < CLEAR_HALF_X && Math.abs(lz) < CLEAR_HALF_Z) return true;
    // 2) 海崖白色长椅 (2.65, -1.95) 严格剔除包围盒（1.84×0.76 外扩 >= 0.80m）
    if (Math.abs(wx - 2.65) < 1.72 && Math.abs(wz + 1.95) < 1.18) return true;
    // 3) 木画架 (4.30, -1.12) + 速写本 + 写生圆凳 (5.26, -0.90) 严格剔除包围盒
    if (wx > 2.75 && wx < 5.20 && wz > -2.18 && wz < 0.12) return true;
    if (Math.hypot(wx - 5.26, wz + 0.90) < 1.05) return true;
    // 4) 扁平大灰岩 (-3.72, 0.06) 与木栈道/南北踏步/连廊边界
    if (Math.hypot(wx + 3.72, wz - 0.06) < 1.55) return true;
    if (wx > -9.05 && wx < -4.55 && wz > -3.82 && wz < 0.82) return true;
    if (wx > -11.38 && wx < -7.30 && wz > -2.97 && wz < 0.15) return true;
    // 5) 全部路灯基座（3 盏黑铁雕花路灯 + 2 盏白石柱路灯 + 调频石碑；灯 #0 已东移至 6.35,-2.45 彻底让出长椅与画架）
    if (Math.hypot(wx + 1.35, wz + 2.18) < 0.98) return true;
    if (Math.hypot(wx - 6.35, wz + 2.45) < 0.98) return true;
    if (Math.hypot(wx - 15.25, wz + 1.65) < 0.95) return true;
    if (Math.hypot(wx + 3.55, wz + 1.95) < 1.00) return true;
    if (Math.hypot(wx - 8.6, wz + 1.95) < 1.00) return true;
    if (Math.hypot(wx - 13.4, wz + 0.95) < 1.05) return true;
    return false;
  }

  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.updateMatrixWorld(true);
    const tmpInstMat = new THREE.Matrix4();
    const tmpWorldMat = new THREE.Matrix4();
    const tmpPos = new THREE.Vector3();
    const tmpHideMat = new THREE.Matrix4().compose(
      new THREE.Vector3(0, -12, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(0, 0, 0)
    );

    built.group.traverse((obj) => {
      if (!obj || !obj.isInstancedMesh || !obj.count) return;
      const isMeadow =
        (obj.parent && obj.parent.userData && obj.parent.userData.isWildflowerMeadow) ||
        (obj.userData && obj.userData.isWildflowerMeadow);
      if (!isMeadow) return;

      const savedEntries = [];
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, tmpInstMat);
        tmpWorldMat.multiplyMatrices(obj.matrixWorld, tmpInstMat);
        tmpPos.setFromMatrixPosition(tmpWorldMat);
        if (isInPropGrassExclusion(tmpPos.x, tmpPos.z)) {
          savedEntries.push({ idx: i, mat: tmpInstMat.clone() });
          obj.setMatrixAt(i, tmpHideMat);
        }
      }
      if (savedEntries.length > 0) {
        obj.instanceMatrix.needsUpdate = true;
        meadowRestorers.push(() => {
          for (let k = 0; k < savedEntries.length; k++) {
            obj.setMatrixAt(savedEntries[k].idx, savedEntries[k].mat);
          }
          obj.instanceMatrix.needsUpdate = true;
        });
      }
    });
  }

  /* ==========================================================================
   * 【一】英雄道具组 A：海崖雪瓷野餐茶歇席 @ (-2.95, 0, 1.95)
   *    坐落于主道南侧野花草甸，避开蜿蜒石径与默认出生点 (-1.6, 0.7)，
   *    在 hero 与 props 镜头中呈现极高质感《海与贝壳》贵族悠闲野餐小景。
   * ========================================================================== */
  const picnicGroup = new THREE.Group();
  picnicGroup.name = 'beach_picnic_spread';
  picnicGroup.position.set(PICNIC_CX, sampleCliffY(PICNIC_CX, PICNIC_CZ), PICNIC_CZ);
  picnicGroup.rotation.y = PICNIC_ROT_Y;
  group.add(picnicGroup);

  // 1. 内敛柔软底衬 + 自然边缘起伏精织亚麻野餐毯（高出相邻白沙湾顶面 y=0.06，四周垂坠贴地零僵硬边）
  const BLANKET_TOP_Y = 0.078;
  const padShape = new THREE.Shape();
  const pw = 1.02;
  const pd = 0.74;
  const pr = 0.12;
  padShape.moveTo(-pw + pr, -pd);
  padShape.lineTo(pw - pr, -pd);
  padShape.quadraticCurveTo(pw, -pd, pw, -pd + pr);
  padShape.lineTo(pw, pd - pr);
  padShape.quadraticCurveTo(pw, pd, pw - pr, pd);
  padShape.lineTo(-pw + pr, pd);
  padShape.quadraticCurveTo(-pw, pd, -pw, pd - pr);
  padShape.lineTo(-pw, -pd + pr);
  padShape.quadraticCurveTo(-pw, -pd, -pw + pr, -pd);
  const blanketPadGeo = tracker.geo(new THREE.ExtrudeGeometry(padShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.036,
    bevelSegments: 3,
  }));
  blanketPadGeo.rotateX(-Math.PI * 0.5);
  const blanketPadMesh = new THREE.Mesh(blanketPadGeo, creamThrowMat);
  blanketPadMesh.position.y = 0.012;
  blanketPadMesh.castShadow = true;
  blanketPadMesh.receiveShadow = true;

  const linenTex = createPicnicLinenTex(THREE, tracker);
  const blanketGeo = tracker.geo(new THREE.PlaneGeometry(2.46, 1.86, 32, 24));
  blanketGeo.rotateX(-Math.PI * 0.5);
  const bPos = blanketGeo.attributes.position;
  const blanketRestY = new Float32Array(bPos.count);
  const blanketEdgeWeight = new Float32Array(bPos.count);
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i);
    const vz = bPos.getZ(i);
    const nx = Math.abs(vx) / 1.23;
    const nz = Math.abs(vz) / 0.93;
    const edgeMetric = Math.max(nx, nz);
    const edge = Math.max(0, edgeMetric - 0.62) / 0.38;
    const cornerBoost = Math.max(0, nx * nz - 0.56) * 1.15;
    // 自然柔软的多频布料皱褶与草坡微起伏
    const softFold = Math.sin(vx * 3.8 + vz * 2.4) * 0.012 + Math.cos(vx * 6.4 - vz * 4.8) * 0.007;
    const edgeWave = Math.sin(vx * 11.0 + vz * 9.5) * 0.009 * edge;
    const drapeDrop = edgeMetric > 0.84 ? Math.pow((edgeMetric - 0.84) / 0.16, 1.35) * 0.044 : 0;
    const py = BLANKET_TOP_Y + softFold * (0.28 + edge * 1.05) + edgeWave + cornerBoost * 0.015 - drapeDrop;
    bPos.setY(i, py);
    blanketRestY[i] = py;
    blanketEdgeWeight[i] = edge * edge;
  }
  bPos.needsUpdate = true;
  blanketGeo.computeVertexNormals();

  const blanketMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: linenTex,
    color: 0xffffff,
    bumpMap: tapestryBump,
    bumpScale: 0.014,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const blanketMesh = new THREE.Mesh(blanketGeo, blanketMat);
  blanketMesh.receiveShadow = true;
  blanketMesh.castShadow = true;
  picnicGroup.add(
    blanketPadMesh,
    blanketMesh,
    H.createContactShadowDecal(tracker, { w: 2.74, d: 2.12, opacity: 0.38, y: 0.014, shape: 'rect' })
  );

  // 2. 精致圆角藤编野餐篮（圆角倒角箱体 + 编织沿口滚边 + 微微掀开的弧形篮盖 + 双棕皮带与黄铜锁扣 + 弧形提手 + 卷毯）
  const hamperGroup = new THREE.Group();
  hamperGroup.position.set(-0.66, 0.078, -0.44);
  hamperGroup.rotation.y = 0.24;

  const wickerTex = createWickerWeaveTex(THREE, tracker);
  const wickerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: wickerTex,
    color: 0xe6cda6,
    emissive: 0x26190d,
    emissiveIntensity: 0.14,
    bumpMap: woodBump,
    bumpScale: 0.024,
    roughness: 0.82,
    metalness: 0.04,
  }));
  const wickerTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb68652,
    emissive: 0x22160a,
    emissiveIntensity: 0.12,
    roughness: 0.78,
    metalness: 0.04,
  }));

  // 圆角倒角藤编篮身（ExtrudeGeometry 替代生硬直角方盒）
  const basketShape = new THREE.Shape();
  const bw = 0.30;
  const bd = 0.20;
  const br = 0.055;
  basketShape.moveTo(-bw + br, -bd);
  basketShape.lineTo(bw - br, -bd);
  basketShape.quadraticCurveTo(bw, -bd, bw, -bd + br);
  basketShape.lineTo(bw, bd - br);
  basketShape.quadraticCurveTo(bw, bd, bw - br, bd);
  basketShape.lineTo(-bw + br, bd);
  basketShape.quadraticCurveTo(-bw, bd, -bw, bd - br);
  basketShape.lineTo(-bw, -bd + br);
  basketShape.quadraticCurveTo(-bw, -bd, -bw + br, -bd);
  const hamperBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(basketShape, {
    depth: 0.29,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 3,
  }));
  hamperBodyGeo.rotateX(-Math.PI * 0.5);
  const hamperBody = new THREE.Mesh(hamperBodyGeo, wickerMat);
  hamperBody.position.y = 0.018;
  hamperBody.castShadow = true;
  hamperBody.receiveShadow = true;

  // 篮口编织藤条滚边环
  const rimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-bw, 0.315, -bd),
    new THREE.Vector3(bw, 0.315, -bd),
    new THREE.Vector3(bw, 0.315, bd),
    new THREE.Vector3(-bw, 0.315, bd),
  ], true, 'catmullrom', 0.25);
  const hamperRim = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rimCurve, 32, 0.018, 8, true)), wickerTrimMat);

  // 微微掀开的圆角藤编篮盖（露出柔软卷折的防风毛毯）
  const hamperLidPivot = new THREE.Group();
  hamperLidPivot.position.set(0, 0.32, -0.20);
  hamperLidPivot.rotation.x = -0.20;
  const hamperLidGeo = tracker.geo(new THREE.ExtrudeGeometry(basketShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.022,
    bevelSegments: 3,
  }));
  hamperLidGeo.rotateX(-Math.PI * 0.5);
  const hamperLid = new THREE.Mesh(hamperLidGeo, wickerMat);
  hamperLid.position.set(0, 0.014, 0.20);
  hamperLid.castShadow = true;
  hamperLidPivot.add(hamperLid);

  // 两条棕皮绑带与前侧黄铜插扣 + 精致铜铆钉
  [-0.16, 0.16].forEach((sx) => {
    const strapFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.32, 0.016)), leatherMat);
    strapFront.position.set(sx, 0.165, 0.218);
    const strapTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.016, 0.44)), leatherMat);
    strapTop.position.set(sx, 0.068, 0.20);
    const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.050, 0.026)), brassMat);
    clasp.position.set(sx, 0.265, 0.228);
    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.011, 8, 6)), brassMat);
    rivet.position.set(sx, 0.095, 0.228);
    hamperGroup.add(strapFront, clasp, rivet);
    hamperLidPivot.add(strapTop);
  });

  // 弧形藤编提手 + 双侧黄铜铰链环
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.16, 0.064, 0.21),
    new THREE.Vector3(-0.12, 0.155, 0.21),
    new THREE.Vector3(0.0, 0.185, 0.21),
    new THREE.Vector3(0.12, 0.155, 0.21),
    new THREE.Vector3(0.16, 0.064, 0.21),
  ]);
  const hamperHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 16, 0.015, 8, false)), leatherMat);
  hamperLidPivot.add(hamperHandle);

  // 匣口隐约露出的折叠浅奶白防风披肩卷
  const rolledThrow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.072, 0.46, 14)), creamThrowMat);
  rolledThrow.rotation.z = Math.PI * 0.5;
  rolledThrow.position.set(0, 0.295, 0.05);

  hamperGroup.add(
    hamperBody,
    hamperRim,
    hamperLidPivot,
    rolledThrow,
    H.createContactShadowDecal(tracker, { w: 0.88, d: 0.68, opacity: 0.42, y: 0.008, shape: 'rect' })
  );
  picnicGroup.add(hamperGroup);

  // 3. 雕花矮茶托盘 + H.createTeaServiceSet（雪瓷三层点心架 + 天鹅颈茶壶 + 三瓷杯 + 热气微升）
  const trayGroup = new THREE.Group();
  trayGroup.position.set(0.24, 0.078, -0.06);
  trayGroup.rotation.y = -0.18;
  const trayBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.036, 0.72)), honeyOakMat);
  trayBase.position.y = 0.042;
  trayBase.castShadow = true;
  trayBase.receiveShadow = true;
  // 托盘四矮脚 + 黄铜护边
  [[-0.42, -0.30], [0.42, -0.30], [-0.42, 0.30], [0.42, 0.30]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.018, 0.036, 8)), brassMat);
    foot.position.set(fx, 0.018, fz);
    trayGroup.add(foot);
  });
  const trayRimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.022, 0.022)), brassMat);
  trayRimL.position.set(0, 0.064, -0.35);
  const trayRimR = trayRimL.clone();
  trayRimR.position.z = 0.35;
  const trayRimW = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.022, 0.72)), brassMat);
  trayRimW.position.set(-0.48, 0.064, 0);
  const trayRimE = trayRimW.clone();
  trayRimE.position.x = 0.48;
  [[-0.48, -0.35], [0.48, -0.35], [-0.48, 0.35], [0.48, 0.35]].forEach(([cx, cz]) => {
    const cornerFin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 6, 6)), brassMat);
    cornerFin.position.set(cx, 0.078, cz);
    trayGroup.add(cornerFin);
  });
  trayGroup.add(
    trayBase,
    trayRimL,
    trayRimR,
    trayRimW,
    trayRimE,
    H.createContactShadowDecal(tracker, { w: 1.12, d: 0.86, opacity: 0.38, y: 0.006, shape: 'rect' })
  );

  const picnicTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.90,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  picnicTeaSet.position.set(0, 0.062, 0);
  trayGroup.add(picnicTeaSet);
  picnicGroup.add(trayGroup);

  // 4. H.createDetailedBookstack（摊开的滨海素描本 + 海风丝带书签 + 黄铜蘸水笔）
  const picnicBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.78,
    seed: 29,
    withShadow: true,
  });
  picnicBooks.position.set(-0.36, 0.084, 0.38);
  picnicBooks.rotation.y = 0.38;
  picnicGroup.add(picnicBooks);

  // 素描本旁精致黄铜墨水笔
  const penShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.009, 0.22, 8)), brassMat);
  penShaft.rotation.z = Math.PI * 0.5;
  penShaft.rotation.y = 0.62;
  penShaft.position.set(0.18, 0.094, 0.48);
  picnicGroup.add(penShaft);

  // 5. 两只柔软鼓腹捏角滚边软枕（冰蓝亚麻配香槟金滚边 + 暖杏雪瓷配皇家蓝滚边，告别 BoxGeometry 肥皂块）
  const c1 = createPlushPillowMesh(THREE, tracker, {
    w: 0.48,
    h: 0.165,
    d: 0.45,
    bodyMat: iceCushionMat,
    pipingMat: goldPipingMat,
    tasselMat: royalBlueMat,
  });
  c1.position.set(-0.80, 0.145, 0.34);
  c1.rotation.set(0.06, 0.34, -0.08);
  const c1Sh = H.createContactShadowDecal(tracker, { w: 0.58, d: 0.54, opacity: 0.32, y: 0.082 });
  c1Sh.position.set(-0.80, 0.082, 0.34);

  const c2 = createPlushPillowMesh(THREE, tracker, {
    w: 0.45,
    h: 0.155,
    d: 0.43,
    bodyMat: creamThrowMat,
    pipingMat: royalBlueMat,
    tasselMat: goldPipingMat,
  });
  c2.position.set(0.76, 0.142, 0.40);
  c2.rotation.set(-0.05, -0.45, 0.07);
  const c2Sh = H.createContactShadowDecal(tracker, { w: 0.56, d: 0.52, opacity: 0.32, y: 0.082 });
  c2Sh.position.set(0.76, 0.082, 0.40);
  picnicGroup.add(c1, c1Sh, c2, c2Sh);

  // 车床雪瓷细颈小花瓶
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.082, 0.075),
    new THREE.Vector2(0.068, 0.155),
    new THREE.Vector2(0.036, 0.205),
    new THREE.Vector2(0.050, 0.235),
    new THREE.Vector2(0.042, 0.240),
  ];
  const vaseGroup = new THREE.Group();
  vaseGroup.position.set(0.84, 0.080, -0.38);
  const vaseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vaseProfile, 16)), porcelainMat);
  const vaseBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.005, 6, 18)), royalBlueMat);
  vaseBand.rotation.x = Math.PI * 0.5;
  vaseBand.position.y = 0.115;
  const vaseFlowers = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 0.34,
    height: 0.30,
    depth: 0.34,
    layers: 4,
    seed: 404,
    swayAmp: 0.055,
    withShadow: false,
  });
  softenBlueShrub(vaseFlowers, 'frostBloom');
  vaseFlowers.position.y = 0.21;
  vaseGroup.add(
    vaseMesh,
    vaseBand,
    vaseFlowers,
    H.createContactShadowDecal(tracker, { w: 0.26, d: 0.26, opacity: 0.36, y: 0.006 })
  );
  foliageItems.push(vaseFlowers);
  picnicGroup.add(vaseGroup);

  /* ==========================================================================
   * 【二】英雄道具组 B：潮池贝壳标本与月光漂流瓶 @ (-3.72, 0.045, +0.06)
   *    向右前方沙地平移 1.05m 彻底脱离木栈道右缘与斜护栏，敞口小木盒、漂流瓶与海螺全部居中平放于大灰岩平坦顶面！
   * ========================================================================== */
  const tidalGroup = new THREE.Group();
  tidalGroup.name = 'beach_tidal_bottle_specimens';
  tidalGroup.position.set(-3.72, sampleCliffY(-3.72, 0.06) + 0.03, 0.06); // 平移至开阔沙地，按 sampleCliffY 精准贴地
  tidalGroup.rotation.y = 0.18;
  group.add(tidalGroup);

  // 1. 多层断层海蚀灰岩台座（主平顶岩块 + 阶梯副岩肩 + 岩根嵌沙卵石群，打破扁平椭球轮廓，顶面平台 y ≈ 0.290）
  const tidalMainRock = new THREE.Mesh(createSmoothTidalRockGeo(THREE, tracker, 0.76, 0.30, 0.56, 4.1, 0.54), wetTideRockMat);
  tidalMainRock.position.set(0.0, 0.12, 0.0);
  tidalMainRock.receiveShadow = true;
  tidalMainRock.castShadow = true;

  const tidalShoulderL = new THREE.Mesh(createSmoothTidalRockGeo(THREE, tracker, 0.42, 0.22, 0.36, 7.6, 0.46), wetTideRockMat);
  tidalShoulderL.position.set(-0.48, 0.08, 0.18);
  tidalShoulderL.rotation.y = 0.65;
  tidalShoulderL.receiveShadow = true;

  const tidalShoulderR = new THREE.Mesh(createSmoothTidalRockGeo(THREE, tracker, 0.40, 0.19, 0.34, 11.2, 0.44), wetTideRockMat);
  tidalShoulderR.position.set(0.48, 0.07, -0.16);
  tidalShoulderR.rotation.y = -0.48;
  tidalShoulderR.receiveShadow = true;

  const tidalLedgeFront = new THREE.Mesh(createSmoothTidalRockGeo(THREE, tracker, 0.38, 0.14, 0.26, 15.8, 0.42), wetTideRockMat);
  tidalLedgeFront.position.set(0.14, 0.05, 0.38);
  tidalLedgeFront.rotation.y = 0.22;
  tidalLedgeFront.receiveShadow = true;

  const tidalBackSpur = new THREE.Mesh(createSmoothTidalRockGeo(THREE, tracker, 0.32, 0.24, 0.28, 19.4, 0.40), wetTideRockMat);
  tidalBackSpur.position.set(-0.34, 0.10, -0.30);
  tidalBackSpur.rotation.y = -0.78;
  tidalBackSpur.receiveShadow = true;

  // 嵌于岩脚沙际的 5 枚自然海蚀鹅卵石
  [[-0.66, 0.03, 0.34, 0.10], [0.58, 0.025, 0.22, 0.085], [-0.12, 0.025, 0.50, 0.08], [0.68, 0.03, -0.32, 0.095], [-0.62, 0.028, -0.14, 0.075]].forEach(([px, py, pz, pr], pi) => {
    const peb = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(pr, 1)), wetTideRockMat);
    peb.scale.set(1.22, 0.55, 0.92);
    peb.position.set(px, py, pz);
    peb.rotation.y = pi * 1.1;
    tidalGroup.add(peb);
  });

  tidalGroup.add(
    tidalMainRock,
    tidalShoulderL,
    tidalShoulderR,
    tidalLedgeFront,
    tidalBackSpur,
    H.createContactShadowDecal(tracker, { w: 2.18, d: 1.68, opacity: 0.42, y: 0.012 })
  );

  // 2. 合理精致比例的透明软木塞月光漂流瓶（居中平放于大灰岩平坦顶面 y ≈ 0.290 上）
  const bottlePivot = new THREE.Group();
  bottlePivot.position.set(0.06, 0.332, 0.14);
  bottlePivot.rotation.set(0.14, 0.28, -0.96);
  bottlePivot.scale.setScalar(0.56);

  const bottleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.092, 0.0),
    new THREE.Vector2(0.118, 0.025),
    new THREE.Vector2(0.128, 0.120),
    new THREE.Vector2(0.122, 0.220),
    new THREE.Vector2(0.088, 0.275),
    new THREE.Vector2(0.046, 0.315),
    new THREE.Vector2(0.044, 0.405),
    new THREE.Vector2(0.056, 0.420),
    new THREE.Vector2(0.046, 0.432),
  ];
  const seaGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc2eae2,
    emissive: new THREE.Color(0x52a8c2),
    emissiveIntensity: 0.12,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  }));
  const bottleMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bottleProfile, 24)), seaGlassMat);
  bottleMesh.renderOrder = 4;

  // 定制 LatheGeometry 软木塞 + 瓶颈麻绳缠环
  const corkProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.044, 0.062),
    new THREE.Vector2(0.048, 0.095),
    new THREE.Vector2(0.002, 0.098),
  ];
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb68b5d,
    bumpMap: woodBump,
    bumpScale: 0.024,
    roughness: 0.90,
  }));
  const corkMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(corkProfile, 14)), corkMat);
  corkMesh.position.y = 0.388;

  const twineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4be98, roughness: 0.92 }));
  for (let t = 0; t < 3; t++) {
    const neckWrap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.049, 0.006, 6, 16)), twineMat);
    neckWrap.rotation.x = Math.PI * 0.5;
    neckWrap.position.y = 0.365 + t * 0.012;
    bottlePivot.add(neckWrap);
  }

  // 瓶内卷起的羊皮纸信笺 + 皇家蓝细丝带结 + 极柔和微弱星芒核心（零 PointLight）
  const scrollMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7ecd4,
    emissive: new THREE.Color(0xffe6a6),
    emissiveIntensity: 0.24,
    roughness: 0.78,
  }));
  const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.036, 0.21, 14)), scrollMat);
  scrollMesh.position.set(0.012, 0.148, 0.006);
  scrollMesh.rotation.z = 0.14;
  const scrollTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.037, 0.005, 6, 16)), royalBlueMat);
  scrollTie.rotation.x = Math.PI * 0.5;
  scrollTie.position.copy(scrollMesh.position);

  const bottleCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe6f4ff,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bottleStarCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), bottleCoreMat);
  bottleStarCore.position.set(-0.018, 0.175, 0.0);

  const bottleHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bottleHalo = new THREE.Sprite(bottleHaloMat);
  bottleHalo.position.set(0, 0.17, 0);
  bottleHalo.scale.set(0.46, 0.46, 1);

  bottlePivot.add(scrollMesh, scrollTie, bottleStarCore, bottleMesh, corkMesh, bottleHalo);
  tidalGroup.add(bottlePivot);

  // 瓶周 6 枚细巧漂浮星芒微粒（在潮石上方缓缓旋浮，交互时瞬时提亮）
  const bottleSparkles = [];
  const sparkleGeo = tracker.geo(new THREE.OctahedronGeometry(0.012, 0));
  const bottleSparkleMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xcbe8ff,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(sparkleGeo, bottleSparkleMat);
    tidalGroup.add(sp);
    bottleSparkles.push({
      mesh: sp,
      ang: (i / 6) * Math.PI * 2,
      rad: 0.15 + (i % 3) * 0.06,
      baseY: 0.38 + (i % 3) * 0.08,
      phase: i * 1.15,
    });
  }

  // 3. 真实精细尺度的雪瓷乳白珍珠母贝螺旋海螺与扇贝标本组（杜绝荧光芭比粉）
  const pearlConchMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf8f3ea,
    emissive: new THREE.Color(0xc4d8e8),
    emissiveIntensity: 0.10,
    roughness: 0.18,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.09,
  }));
  const scallopCreamMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf7eee8,
    emissive: new THREE.Color(0xd8c8cc),
    emissiveIntensity: 0.08,
    roughness: 0.20,
    metalness: 0.12,
    clearcoat: 0.95,
    clearcoatRoughness: 0.12,
  }));
  const scallopBlueMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef5fb,
    emissive: new THREE.Color(0x9ec5e6),
    emissiveIntensity: 0.10,
    roughness: 0.18,
    metalness: 0.14,
    clearcoat: 0.96,
    clearcoatRoughness: 0.10,
  }));

  const spiralConch = createLatheSpiralConch(THREE, tracker, pearlConchMat, brassMat);
  spiralConch.position.set(0.28, 0.314, -0.12);
  spiralConch.rotation.y = -0.55;
  spiralConch.scale.setScalar(0.56);

  const scallopA = createFlutedScallopShell(THREE, tracker, scallopCreamMat);
  scallopA.position.set(-0.24, 0.292, 0.18);
  scallopA.rotation.y = 0.62;
  scallopA.scale.setScalar(0.74);

  const scallopB = createFlutedScallopShell(THREE, tracker, scallopBlueMat);
  scallopB.position.set(0.30, 0.292, 0.16);
  scallopB.rotation.y = -0.84;
  scallopB.scale.setScalar(0.66);

  tidalGroup.add(spiralConch, scallopA, scallopB);

  // 4. 精工敞盖木质标本匣 + 绒布分格垫层 + 黄铜铰链搭扣 + 迷你海玻标本 + 黄铜袖珍放大镜（居中平放于大灰岩顶面）
  const specBox = new THREE.Group();
  specBox.position.set(-0.18, 0.290, -0.10);
  specBox.rotation.y = 0.24;
  const sbBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.064, 0.22)), walnutMat);
  sbBase.position.y = 0.032;
  const sbBrassTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.33, 0.012, 0.23)), brassMat);
  sbBrassTrim.position.y = 0.008;
  const sbVelvet = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.28, 0.016, 0.18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a366b, roughness: 0.90 }))
  );
  sbVelvet.position.y = 0.060;
  // 盒内木格隔条 + 2 枚微光海玻璃/珍珠标本 + 前扣与后双黄铜铰链
  const sbDivider = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.022, 0.18)), honeyOakMat);
  sbDivider.position.set(-0.02, 0.064, 0);
  const sbClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.022, 0.012)), brassMat);
  sbClasp.position.set(0, 0.052, 0.112);
  [-0.09, 0.09].forEach((hx) => {
    const hinge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.026, 6)), brassMat);
    hinge.rotation.z = Math.PI * 0.5;
    hinge.position.set(hx, 0.064, -0.112);
    specBox.add(hinge);
  });
  const miniBeadA = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.016, 1)), pearlConchMat);
  miniBeadA.position.set(-0.08, 0.074, 0.01);
  const miniBeadB = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.014, 0)), seaGlassMat);
  miniBeadB.position.set(0.04, 0.074, -0.02);

  const sbLid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.022, 0.22)), honeyOakMat);
  sbLid.position.set(0, 0.145, -0.145);
  sbLid.rotation.x = -1.18;
  // 迷你黄铜放大镜斜靠匣沿
  const loupeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.006, 8, 18)), brassMat);
  loupeRim.rotation.x = Math.PI * 0.42;
  loupeRim.position.set(0.10, 0.086, 0.06);
  const loupeHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.008, 0.09, 6)), walnutMat);
  loupeHandle.rotation.z = Math.PI * 0.45;
  loupeHandle.position.set(0.16, 0.072, 0.08);
  specBox.add(sbBase, sbBrassTrim, sbVelvet, sbDivider, sbClasp, miniBeadA, miniBeadB, sbLid, loupeRim, loupeHandle);
  tidalGroup.add(specBox);

  /* ==========================================================================
   * 【三】英雄道具组 C：海崖雕花观景灯柱（3 盏）与海景写生画架 @ (4.30, 0, -1.12)
   *    所有灯柱严格 withLight: false、画架 withPointLight: false，零新增 PointLight！
   * ========================================================================== */

  // 1. 3 盏海崖防风雕花观景灯柱（灯 #0 东移至 (6.35, -2.45) 彻底脱离长椅 (2.65,-1.95) 与画架 (4.30,-1.12)；
  //    全员升级倒角八角枫丹白石座 + 弯臂锻铁双 S 卷草花饰支架！）
  const lanternPedStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    bumpMap: ashlarBump,
    bumpScale: 0.022,
    roughnessMap: ashlarRough,
    roughness: 0.68,
    metalness: 0.04,
  }));
  const pedIronScrollMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x324056,
    emissive: 0x132238,
    emissiveIntensity: 0.22,
    roughness: 0.34,
    metalness: 0.78,
  }));
  const lanternPedShape = new THREE.Shape();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const vx = Math.cos(a) * 0.28;
    const vy = Math.sin(a) * 0.28;
    if (k === 0) lanternPedShape.moveTo(vx, vy);
    else lanternPedShape.lineTo(vx, vy);
  }
  lanternPedShape.closePath();
  const lanternPedLowerGeo = tracker.geo(new THREE.ExtrudeGeometry(lanternPedShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  lanternPedLowerGeo.rotateX(-Math.PI * 0.5);
  const lanternPedFootGeo = tracker.geo(new THREE.CylinderGeometry(0.30, 0.35, 0.22, 8));
  const lanternPedUpperGeo = tracker.geo(new THREE.CylinderGeometry(0.19, 0.25, 0.08, 8));

  const lanternSpecs = [
    { x: 6.35, y: sampleCliffY(6.35, -2.45), z: -2.45, style: 'curved', height: 2.92, ry: -0.36, tag: 'easel', stoneBase: true },
    { x: -1.35, y: sampleCliffY(-1.35, -2.18), z: -2.18, style: 'curved', height: 2.92, ry: -0.22, tag: 'picnic', stoneBase: true },
    { x: 15.25, y: sampleCliffY(15.25, -1.65), z: -1.65, style: 'standing', height: 3.12, ry: 0.0, tag: 'east', stoneBase: true },
  ];
  const carvedLanterns = [];
  const glowPoolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  glowPoolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const postY = ls.stoneBase ? (ls.y + 0.17) : ls.y;
    if (ls.stoneBase) {
      const pedGroup = new THREE.Group();
      pedGroup.name = `carved_lantern_stone_pedestal_${i}`;
      pedGroup.position.set(ls.x, ls.y, ls.z);
      const pedFoot = new THREE.Mesh(lanternPedFootGeo, lanternPedStoneMat);
      pedFoot.position.y = -0.10; // 深埋斜坡 0.21m 确保零悬空漏缝
      const pedLow = new THREE.Mesh(lanternPedLowerGeo, lanternPedStoneMat);
      pedLow.position.y = -0.12;
      pedLow.castShadow = true;
      pedLow.receiveShadow = true;
      const pedUp = new THREE.Mesh(lanternPedUpperGeo, lanternPedStoneMat);
      pedUp.position.y = 0.16;
      pedUp.castShadow = true;
      pedUp.receiveShadow = true;
      const pedTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.205, 0.012, 6, 16)), brassMat);
      pedTrim.rotation.x = Math.PI * 0.5;
      pedTrim.position.y = 0.195;
      pedGroup.add(
        pedFoot,
        pedLow,
        pedUp,
        pedTrim,
        H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.42, y: 0.012 })
      );
      group.add(pedGroup);
    }
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: ls.style,
      color: 0xf4a84c,
      ironColor: 0x324056,
      goldTrim: true,
      withLight: false, // 严格零新增 PointLight
      withShadow: !ls.stoneBase,
      scale: 1.0,
    });
    post.position.set(ls.x, postY, ls.z);
    post.rotation.y = ls.ry;
    // 为弯臂款路灯加铸枫丹锻铁双 S 卷草斜撑、涡卷耳与香槟金箍环，彻底根除单薄裸弯管！
    if (ls.style === 'curved') {
      const lh = ls.height;
      const mainScroll = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.03, lh - 0.58, 0),
        new THREE.Vector3(0.19, lh - 0.38, 0),
        new THREE.Vector3(0.15, lh - 0.12, 0),
        new THREE.Vector3(0.38, lh + 0.14, 0),
        new THREE.Vector3(0.54, lh + 0.25, 0),
      ]);
      const innerCurl = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.08, lh - 0.28, 0),
        new THREE.Vector3(0.26, lh - 0.30, 0),
        new THREE.Vector3(0.32, lh - 0.17, 0),
        new THREE.Vector3(0.23, lh - 0.08, 0),
      ]);
      const upperCurl = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.22, lh + 0.08, 0),
        new THREE.Vector3(0.32, lh + 0.02, 0),
        new THREE.Vector3(0.40, lh + 0.09, 0),
        new THREE.Vector3(0.36, lh + 0.16, 0),
      ]);
      post.add(
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainScroll, 18, 0.015, 6, false)), pedIronScrollMat),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerCurl, 12, 0.011, 6, false)), pedIronScrollMat),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(upperCurl, 10, 0.010, 5, false)), pedIronScrollMat)
      );
      const collarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.050, 0.012, 6, 16)), brassMat);
      collarRing.rotation.x = Math.PI * 0.5;
      collarRing.position.y = lh - 0.60;
      const scrollGem = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 6)), brassMat);
      scrollGem.position.set(0.26, lh - 0.18, 0);
      post.add(collarRing, scrollGem);
    }
    // 升级铸铁月光微高光 + 磨砂琥珀渐变灯罩 + 管控内置叠加光晕精灵，彻底消除纯白过曝灯块
    const frostedGlassMats = [];
    const innerSprites = [];
    const outerSprites = [];
    post.traverse((child) => {
      if (!child || !child.material) return;
      const m = child.material;
      if (child.isSprite) {
        if (child.scale && child.scale.x < 1.1) {
          m.color.setHex(0xffbe5c);
          innerSprites.push({ sprite: child, mat: m });
        } else {
          m.color.setHex(0xf2a644);
          outerSprites.push({ sprite: child, mat: m });
        }
        return;
      }
      if (!child.isMesh) return;
      if (m.metalness > 0.7 && m.color && m.color.r < 0.35 && m.color.b < 0.5) {
        m.emissive = new THREE.Color(0x132238);
        m.emissiveIntensity = 0.22;
        m.roughness = 0.34;
        m.metalness = 0.78;
      } else if (m.transparent && m.opacity >= 0.75 && m.emissive && m.emissive.r > 0.5) {
        if (frostedGlassTex) m.map = frostedGlassTex;
        m.color.setHex(0xffdfa8);
        m.emissive.setHex(0xe58d32);
        m.roughness = 0.42;
        m.opacity = 0.78;
        m.needsUpdate = true;
        frostedGlassMats.push(m);
      } else if (m.toneMapped === false && m.color) {
        m.toneMapped = true;
        m.color.setHex(0xffdfa0);
        m.needsUpdate = true;
      }
    });
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffca72,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(glowPoolGeo, poolMat);
    const ox = ls.style === 'curved' ? Math.cos(ls.ry) * 0.62 : 0;
    const oz = ls.style === 'curved' ? -Math.sin(ls.ry) * 0.62 : 0;
    pool.position.set(ls.x + ox, ls.y + 0.015, ls.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, frostedGlassMats, innerSprites, outerSprites, phase: i * 1.55, tag: ls.tag });
  }

  // 2. 海崖写生木质画架 + H.createOrnateFramePainting（对照 1.65m 主角精细校尺：画幅 0.84×0.62，顶夹 y=1.48 齐平视线，
  //    告别过巨看板比例！增补黄铜调节翼螺、搭巾拭笔布与后木撑链！）
  const easelGroup = new THREE.Group();
  easelGroup.name = 'beach_seascape_easel';
  easelGroup.position.set(4.30, sampleCliffY(4.30, -1.12), -1.12);
  easelGroup.rotation.y = -0.28;
  group.add(easelGroup);

  // 人字核桃木前双腿 + 后倾撑腿 + 横向托板（腿脚略下延 0.08m 扎入草地零浮空）
  const easelLegGeo = tracker.geo(new THREE.BoxGeometry(0.048, 1.68, 0.046));
  [-0.29, 0.29].forEach((lx) => {
    const leg = new THREE.Mesh(easelLegGeo, walnutMat);
    leg.position.set(lx, 0.74, 0.08);
    leg.rotation.x = -0.15;
    leg.rotation.z = lx < 0 ? -0.10 : 0.10;
    leg.castShadow = true;
    // 黄铜腿底防滑护套
    const ferrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.026, 0.07, 8)), brassMat);
    ferrule.position.set(lx * 1.24, 0.02, 0.20);
    easelGroup.add(leg, ferrule);
  });
  const rearLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.046, 1.64, 0.046)), walnutMat);
  rearLeg.position.set(0, 0.72, -0.36);
  rearLeg.rotation.x = 0.36;
  rearLeg.castShadow = true;
  const centerSpine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 1.38, 0.042)), honeyOakMat);
  centerSpine.position.set(0, 0.90, -0.02);
  centerSpine.rotation.x = -0.15;

  const paintLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.046, 0.15)), honeyOakMat);
  paintLedge.position.set(0, 0.78, 0.13);
  paintLedge.castShadow = true;
  const paintLedgeLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.022, 0.018)), brassMat);
  paintLedgeLip.position.set(0, 0.808, 0.198);
  const crossBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.042, 0.038)), walnutMat);
  crossBrace.position.set(0, 0.36, 0.14);
  const topClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.062, 0.085)), brassMat);
  topClamp.position.set(0, 1.48, -0.02);
  // 搭挂于托板右缘的柔软亚麻拭笔布
  const ragCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.80, 0.12),
    new THREE.Vector3(0.36, 0.81, 0.21),
    new THREE.Vector3(0.38, 0.67, 0.23),
    new THREE.Vector3(0.36, 0.56, 0.22),
  ]);
  const paintRag = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ragCurve, 10, 0.026, 6, false)), creamThrowMat);
  paintRag.scale.set(1.6, 1.0, 0.45);

  easelGroup.add(
    rearLeg,
    centerSpine,
    paintLedge,
    paintLedgeLip,
    crossBrace,
    topClamp,
    paintRag,
    H.createContactShadowDecal(tracker, { w: 1.24, d: 1.08, opacity: 0.44, y: 0.012, shape: 'rect' })
  );

  // H.createOrnateFramePainting 海景油画（精致 0.84×0.62 户外写生黄金尺幅，零 LED 顶灯条）
  const seascapePainting = H.createOrnateFramePainting(tracker, {
    width: 0.84,
    height: 0.62,
    frameWidth: 0.062,
    subject: 'seascape',
    seed: 12,
    frameColor: 0xdcb45c,
    withLightBar: false,
    withPointLight: false,
    scale: 1.0,
  });
  seascapePainting.position.set(0, 1.13, 0.08);
  seascapePainting.rotation.x = -0.15;
  easelGroup.add(seascapePainting);

  // 画架右上侧角悬吊的小巧古典黄铜提灯（精准贴合校尺后画架顶角，随海风轻摆微暖发光，emissiveIntensity <= 0.84 零过曝！）
  const easelLanternHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.34, 1.44, 0.02),
    new THREE.Vector3(0.45, 1.52, 0.08),
    new THREE.Vector3(0.54, 1.51, 0.16),
    new THREE.Vector3(0.56, 1.45, 0.18),
  ]);
  const easelLanternHook = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(easelLanternHookCurve, 12, 0.010, 6, false)),
    brassMat
  );
  easelGroup.add(easelLanternHook);

  const easelLanternPivot = new THREE.Group();
  easelLanternPivot.position.set(0.56, 1.45, 0.18);
  const elBail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.0055, 6, 12, Math.PI)), brassMat);
  elBail.position.y = -0.022;
  const elCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.066, 0.052, 6)), brassMat);
  elCap.position.y = -0.050;
  const elBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.062, 0.030, 6)), brassMat);
  elBase.position.y = -0.192;
  const easelLanternGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: frostedGlassTex,
    color: 0xffefc8,
    emissive: new THREE.Color(0xe69c38),
    emissiveIntensity: 0.74,
    roughness: 0.34,
    transparent: true,
    opacity: 0.84,
  }));
  const elGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.038, 0.118, 6)), easelLanternGlassMat);
  elGlass.position.y = -0.124;
  // 4 根纤细黄铜防风护丝
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    const wire = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.124, 5)), brassMat);
    wire.position.set(Math.cos(a) * 0.048, -0.124, Math.sin(a) * 0.048);
    easelLanternPivot.add(wire);
  }
  const easelLanternHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffcf78,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const elHalo = new THREE.Sprite(easelLanternHaloMat);
  elHalo.position.y = -0.124;
  elHalo.scale.set(0.56, 0.56, 1);
  easelLanternPivot.add(elBail, elCap, elBase, elGlass, elHalo);
  easelGroup.add(easelLanternPivot);

  // 画架脚边安放 1 册合拢的暖米黄皮革速写手账（外移至 (-0.64, 0.028, 0.44)，距画架左右前腿均 >= 0.34m 零踩穿！）
  const sketchbookGroup = new THREE.Group();
  sketchbookGroup.position.set(-0.64, 0.028, 0.44);
  sketchbookGroup.rotation.y = 0.52;
  const skCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.25, 0.028, 0.31)), leatherMat);
  const skPages = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.235, 0.022, 0.295)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xefe3ca, roughness: 0.88 }))
  );
  skPages.position.x = 0.006;
  const skRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.006, 0.12)), royalBlueMat);
  skRibbon.position.set(0.04, 0.002, 0.185);
  sketchbookGroup.add(
    skCover,
    skPages,
    skRibbon,
    H.createContactShadowDecal(tracker, { w: 0.36, d: 0.42, opacity: 0.28, y: -0.016, shape: 'rect' })
  );
  easelGroup.add(sketchbookGroup);

  // 托板上的颜料锡管（同步对齐新托板高度 y=0.78）
  const tubeColors = [0x1658eb, 0xfef08a, 0xf8fafc, 0x38bdf8];
  for (let i = 0; i < tubeColors.length; i++) {
    const tMat = tracker.mat(new THREE.MeshStandardMaterial({ color: tubeColors[i], roughness: 0.35, metalness: 0.42 }));
    const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.012, 0.078, 7)), tMat);
    tube.rotation.z = Math.PI * 0.5;
    tube.rotation.y = (i - 1.5) * 0.18;
    tube.position.set(-0.24 + i * 0.10, 0.816, 0.16);
    easelGroup.add(tube);
  }

  // 3. 画架旁车削纺锤腿写生圆凳（同步校尺至 0.48m 真实凳高，加配倒角座盘、黄铜脚套与三向车木撑杆！）
  const stoolGroup = new THREE.Group();
  stoolGroup.position.set(5.16, sampleCliffY(5.16, -0.92), -0.92);
  stoolGroup.rotation.y = 0.22;
  group.add(stoolGroup);

  const stoolTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.245, 0.225, 0.044, 20)), honeyOakMat);
  stoolTop.position.y = 0.48;
  stoolTop.castShadow = true;
  stoolTop.receiveShadow = true;
  const stoolSeatBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.238, 0.010, 6, 20)), brassMat);
  stoolSeatBead.rotation.x = Math.PI * 0.5;
  stoolSeatBead.position.y = 0.464;
  stoolGroup.add(stoolSeatBead);
  const stoolLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.28),
    new THREE.Vector2(0.016, -0.28),
    new THREE.Vector2(0.018, -0.14),
    new THREE.Vector2(0.025, 0.0),
    new THREE.Vector2(0.019, 0.14),
    new THREE.Vector2(0.023, 0.26),
    new THREE.Vector2(0.002, 0.26),
  ], 10));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const leg = new THREE.Mesh(stoolLegGeo, walnutMat);
    leg.position.set(Math.cos(a) * 0.145, 0.22, Math.sin(a) * 0.145);
    leg.rotation.z = -Math.cos(a) * 0.14;
    leg.rotation.x = Math.sin(a) * 0.14;
    leg.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.016, 0.055, 8)), brassMat);
    cap.position.set(Math.cos(a) * 0.185, 0.015, Math.sin(a) * 0.185);
    stoolGroup.add(leg, cap);
  }
  const stoolRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.012, 6, 18)), walnutMat);
  stoolRing.rotation.x = Math.PI * 0.5;
  stoolRing.position.y = 0.20;

  // ExtrudeGeometry 肾形木质调色盘 + 6 处油画颜料点
  const palShape = new THREE.Shape();
  palShape.absellipse(0, 0, 0.165, 0.125, 0, Math.PI * 2, false, 0);
  const thumbHole = new THREE.Path();
  thumbHole.absarc(-0.085, -0.025, 0.022, 0, Math.PI * 2, true);
  palShape.holes.push(thumbHole);
  const palGeo = tracker.geo(new THREE.ExtrudeGeometry(palShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  }));
  palGeo.rotateX(-Math.PI * 0.5);
  const paletteMesh = new THREE.Mesh(palGeo, honeyOakMat);
  paletteMesh.position.set(-0.04, 0.505, 0.03);
  paletteMesh.rotation.y = 0.35;
  stoolGroup.add(paletteMesh);

  const dabColors = [0x1658eb, 0x38bdf8, 0xf8fafc, 0xfde047, 0xf472b6, 0x2d7a5e];
  const dabGeo = tracker.geo(new THREE.SphereGeometry(0.017, 8, 6));
  dabGeo.scale(1.15, 0.35, 1.0);
  for (let i = 0; i < dabColors.length; i++) {
    const a = -0.35 + (i / (dabColors.length - 1)) * 2.55;
    const dabMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: dabColors[i],
      roughness: 0.22,
      clearcoat: 0.85,
    }));
    const dab = new THREE.Mesh(dabGeo, dabMat);
    dab.position.set(Math.cos(a) * 0.105, 0.015, Math.sin(a) * 0.078);
    paletteMesh.add(dab);
  }

  // LatheGeometry 玻璃松节油瓶 + 3 支斜插画笔
  const jarProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.046, 0.085),
    new THREE.Vector2(0.032, 0.115),
    new THREE.Vector2(0.036, 0.132),
  ];
  const jarMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(jarProfile, 14)), seaGlassMat);
  jarMesh.position.set(0.11, 0.504, -0.07);
  stoolGroup.add(jarMesh);

  const brushHandleGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.006, 0.24, 6));
  const brushTipGeo = tracker.geo(new THREE.ConeGeometry(0.008, 0.032, 6));
  const brushTipColors = [0x1658eb, 0xfef3c7, 0x38bdf8];
  for (let i = 0; i < 3; i++) {
    const bg = new THREE.Group();
    bg.position.set(0.11, 0.56, -0.07);
    bg.rotation.set(-0.18 + i * 0.14, i * 1.15, 0.16 - i * 0.12);
    const stick = new THREE.Mesh(brushHandleGeo, i === 1 ? honeyOakMat : walnutMat);
    stick.position.y = 0.06;
    const ferrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.022, 6)), brassMat);
    ferrule.position.y = 0.185;
    const tip = new THREE.Mesh(
      brushTipGeo,
      tracker.mat(new THREE.MeshStandardMaterial({ color: brushTipColors[i], roughness: 0.65 }))
    );
    tip.position.y = 0.21;
    bg.add(stick, ferrule, tip);
    stoolGroup.add(bg);
  }

  stoolGroup.add(
    stoolTop,
    stoolRing,
    H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.40, y: 0.012 })
  );

  /* ==========================================================================
   * 【四】R6 次级微细节：海崖野花丛（frostBloom/rose/wisteria）与地面自然散落物
   * ========================================================================== */

  const coastalFlowerSpecs = [
    // 聚散分明的多层次草丛野花簇（蔷薇花坛微东移至 7.45,-2.28 严避新灯位 6.35,-2.45 与东石灯 8.60,-1.95！）
    { x: 5.15, y: 0.012, z: 2.92, variant: 'flowerbed', style: 'frostBloom', w: 1.18, h: 0.54, d: 0.78, seed: 501 },
    { x: 7.45, y: 0.012, z: -2.28, variant: 'flowerbed', style: 'rose', w: 1.06, h: 0.58, d: 0.74, seed: 502 },
    { x: -11.45, y: 0.012, z: 1.48, variant: 'bush', style: 'wisteria', w: 1.12, h: 0.70, d: 0.84, seed: 503 },
    { x: 15.85, y: 0.012, z: -2.48, variant: 'flowerbed', style: 'frostBloom', w: 1.48, h: 0.68, d: 0.90, seed: 504 },
    { x: 0.75, y: 0.012, z: -2.42, variant: 'flowerbed', style: 'frostBloom', w: 1.02, h: 0.48, d: 0.62, seed: 505 },
    { x: 3.15, y: 0.012, z: 2.38, variant: 'bush', style: 'ivy', w: 1.24, h: 0.58, d: 0.84, seed: 506 },
  ];
  for (let i = 0; i < coastalFlowerSpecs.length; i++) {
    const cf = coastalFlowerSpecs[i];
    const fc = H.createLayeredFoliageCluster(tracker, {
      variant: cf.variant,
      style: cf.style,
      width: cf.w,
      height: cf.h,
      depth: cf.d,
      layers: 6,
      swayAmp: 0.048,
      seed: cf.seed,
      withShadow: true,
    });
    softenBlueShrub(fc, cf.style);
    fc.position.set(cf.x, sampleCliffY(cf.x, cf.z) - 0.015, cf.z);
    group.add(fc);
    foliageItems.push(fc);
  }

  // 地面自然散落微细节（彻底撤除光滑蓝豆 pebbles 散落群，仅保留克制落瓣 + 少量低饱和暖沙灰小棱角风化石砾）
  const scatterSpecs = [
    // 野餐毯外缘草坡与观海长椅周边零星微落瓣（克制密度，避免白点噪点）
    { x: -10.4, z: -0.35, opts: { type: 'petals', count: 12, radius: 1.6, scale: 0.82, y: 0.016, seed: 605 } },
    { x: 4.95, z: -1.65, opts: { type: 'petals', count: 12, radius: 1.8, scale: 0.82, y: 0.016, seed: 606 } },
  ];

  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, sampleCliffY(sc.x, sc.z), sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  }

  // 少量低饱和暖沙灰小棱角风化石砾（scale 0.35-0.58，色调 #8e8a82，零蓝光，仅点缀潮石脚边与石径外沿，还白沙湾纯净细沙）
  const rawGritGeo = new THREE.DodecahedronGeometry(0.085, 0);
  const angularGritGeo = rawGritGeo.index ? rawGritGeo.toNonIndexed() : rawGritGeo;
  if (rawGritGeo.index) rawGritGeo.dispose();
  const agPos = angularGritGeo.attributes.position;
  for (let i = 0; i < agPos.count; i++) {
    const gx = agPos.getX(i);
    const gy = agPos.getY(i);
    const gz = agPos.getZ(i);
    const jit = 0.80 + 0.36 * noise3Prop(gx * 11.5 + 2.4, gy * 11.5 - 1.3, gz * 11.5 + 3.9, 617);
    agPos.setXYZ(i, gx * 1.22 * jit, (gy < 0 ? gy * 0.26 : gy * 0.46) * jit, gz * 0.86 * jit);
  }
  agPos.needsUpdate = true;
  angularGritGeo.computeVertexNormals();
  const angularGritMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e8a82,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
  }));
  const angularGritZones = [
    { cx: -3.72, cz: 0.06, y: 0.046, count: 8, radius: 1.02, seed: 601 },
    { cx: 2.4, cz: -0.65, y: 0.015, count: 12, width: 8.6, depth: 1.1, seed: 603 },
  ];
  const agDummy = new THREE.Object3D();
  const agCol = new THREE.Color();
  for (let zi = 0; zi < angularGritZones.length; zi++) {
    const gz = angularGritZones[zi];
    const grng = makePropRng(gz.seed * 41 + 19);
    const inst = new THREE.InstancedMesh(tracker.geo(angularGritGeo.clone()), angularGritMat, gz.count);
    inst.receiveShadow = true;
    for (let i = 0; i < gz.count; i++) {
      let px, pz;
      if (gz.width !== undefined) {
        px = gz.cx + (grng() - 0.5) * gz.width;
        pz = gz.cz + (grng() - 0.5) * gz.depth;
      } else {
        const ang = grng() * Math.PI * 2;
        const rad = (0.45 + Math.sqrt(grng()) * 0.55) * gz.radius;
        px = gz.cx + Math.cos(ang) * rad;
        pz = gz.cz + Math.sin(ang) * rad;
      }
      const sc = 0.35 + grng() * 0.23;
      agDummy.position.set(px, sampleCliffY(px, pz) + gz.y, pz);
      agDummy.rotation.set((grng() - 0.5) * 0.22, grng() * Math.PI * 2, (grng() - 0.5) * 0.22);
      agDummy.scale.set(sc * (0.88 + grng() * 0.26), sc, sc * (0.86 + grng() * 0.24));
      agDummy.updateMatrix();
      inst.setMatrixAt(i, agDummy.matrix);
      const tone = 0.85 + grng() * 0.22;
      agCol.setRGB(tone * 1.01, tone * 0.99, tone * 0.95);
      inst.setColorAt(i, agCol);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
  }

  // 白沙湾岸线与潮石脚增补 22 枚低饱和暖灰小碎石砾（14 枚自然贴合白沙湾岸线/潮池边 + 8 枚环绕潮石脚，精确贴地零悬浮）
  const coveShoreGritSpecs = [
    // 白沙湾岸线与潮池沿（14 枚）
    [-5.18, -1.18], [-4.86, -0.32], [-5.28, 0.56], [-5.58, 1.38], [-5.96, 1.98],
    [-6.55, 2.26], [-7.28, 2.34], [-8.02, 2.22], [-8.76, 2.38], [-9.42, 2.52],
    [-7.84, 1.16], [-6.12, 1.12], [-6.48, 1.88], [-7.62, 1.86],
    // 潮石脚边（8 枚，贴紧平移后的 tidalMainRock (-3.72, +0.06) 周围）
    [-3.05, -0.12], [-3.18, 0.50], [-3.58, 0.70], [-4.15, 0.62],
    [-4.48, 0.22], [-4.32, -0.40], [-3.75, -0.58], [-3.22, -0.52],
  ];
  const shoreGritRng = makePropRng(71923);
  const shoreGritInst = new THREE.InstancedMesh(tracker.geo(angularGritGeo.clone()), angularGritMat, coveShoreGritSpecs.length);
  shoreGritInst.receiveShadow = true;
  for (let i = 0; i < coveShoreGritSpecs.length; i++) {
    const [gx, gz] = coveShoreGritSpecs[i];
    const rNorm = Math.hypot((gx + 7.3) / 4.8, (gz - 0.45) / 3.45);
    const tDrop = Math.min(1, Math.max(0, (rNorm - 0.55) / 0.45));
    const smoothDrop = tDrop * tDrop * (3 - 2 * tDrop);
    const sandY = sampleCliffY(gx, gz) + 0.058 * (1 - smoothDrop) + 0.014;
    const sc = 0.36 + shoreGritRng() * 0.28;
    agDummy.position.set(gx, sandY, gz);
    agDummy.rotation.set((shoreGritRng() - 0.5) * 0.24, shoreGritRng() * Math.PI * 2, (shoreGritRng() - 0.5) * 0.24);
    agDummy.scale.set(sc * (0.90 + shoreGritRng() * 0.30), sc * 0.92, sc * (0.85 + shoreGritRng() * 0.26));
    agDummy.updateMatrix();
    shoreGritInst.setMatrixAt(i, agDummy.matrix);
    const tone = 0.88 + shoreGritRng() * 0.20;
    agCol.setRGB(tone * 1.03, tone * 1.00, tone * 0.94);
    shoreGritInst.setColorAt(i, agCol);
  }
  shoreGritInst.instanceMatrix.needsUpdate = true;
  if (shoreGritInst.instanceColor) shoreGritInst.instanceColor.needsUpdate = true;
  group.add(shoreGritInst);
  angularGritGeo.dispose();

  // 路缘不规则低饱和度海砾石收边（棱角自然风化石块 + 海蚀灰岩纹理，告别光滑蓝白鹅卵石）
  const curbPebbleGeo = tracker.geo(new THREE.IcosahedronGeometry(0.125, 1));
  const cpPos = curbPebbleGeo.attributes.position;
  for (let i = 0; i < cpPos.count; i++) {
    let x = cpPos.getX(i);
    let y = cpPos.getY(i);
    let z = cpPos.getZ(i);
    const jitter = 0.84 + 0.30 * noise3Prop(x * 8.5 + 3.2, y * 7.5 - 1.4, z * 8.5 + 5.1, 317);
    x *= 1.28 * jitter;
    y = (y < 0 ? y * 0.26 : y * 0.44) * jitter;
    z *= 0.92 * jitter;
    cpPos.setXYZ(i, x, y, z);
  }
  cpPos.needsUpdate = true;
  curbPebbleGeo.computeVertexNormals();
  const curbPebbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tidalLimestonePbr.map,
    normalMap: tidalLimestonePbr.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: tidalLimestonePbr.roughnessMap || ashlarRough,
    color: 0x908c84,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const curbStonePositions = [
    [-2.45, 1.08, 0.95, 0.42],
    [-1.65, 1.38, 1.15, -0.25],
    [-0.95, 1.54, 0.88, 0.78],
    [-0.18, 1.46, 1.05, 0.15],
    [0.62, 1.32, 0.82, -0.62],
    [1.45, 1.12, 1.10, 0.38],
    [2.32, 1.02, 0.92, -0.18],
    [3.28, 1.16, 1.04, 0.54],
    [4.42, 1.24, 0.86, -0.44],
    [5.65, 1.05, 1.08, 0.22],
    [-1.95, -0.92, 0.96, 0.31],
    [-0.75, -0.62, 1.12, -0.50],
    [0.45, -0.46, 0.88, 0.64],
    [1.82, -0.66, 1.02, -0.12],
    [3.35, -0.82, 0.90, 0.48],
    [4.95, -0.68, 1.06, -0.35],
  ];
  const curbInst = new THREE.InstancedMesh(curbPebbleGeo, curbPebbleMat, curbStonePositions.length);
  curbInst.receiveShadow = true;
  curbInst.castShadow = true;
  const curbDummy = new THREE.Object3D();
  const curbCol = new THREE.Color();
  for (let i = 0; i < curbStonePositions.length; i++) {
    const [cx, cz, sc, ry] = curbStonePositions[i];
    const cGroundY = sampleCliffY(cx, cz);
    curbDummy.position.set(cx, cGroundY + 0.024, cz);
    curbDummy.rotation.set(((i % 3) - 1) * 0.08, ry, (((i + 1) % 3) - 1) * 0.07);
    curbDummy.scale.set(sc * (0.92 + (i % 3) * 0.10), sc * (0.80 + (i % 3) * 0.14), sc * (0.86 + (i % 2) * 0.18));
    curbDummy.updateMatrix();
    curbInst.setMatrixAt(i, curbDummy.matrix);
    const tone = 0.72 + (i % 5) * 0.06;
    const warmBias = (i % 2 === 0) ? 1.03 : 0.96;
    curbCol.setRGB(tone * warmBias, tone * 0.98, tone * (2.0 - warmBias) * 0.94);
    curbInst.setColorAt(i, curbCol);
    const cSh = H.createContactShadowDecal(tracker, { w: 0.42 * sc, d: 0.32 * sc, opacity: 0.34, y: 0 });
    cSh.position.set(cx, cGroundY + 0.014, cz);
    group.add(cSh);
  }
  curbInst.instanceMatrix.needsUpdate = true;
  if (curbInst.instanceColor) curbInst.instanceColor.needsUpdate = true;
  group.add(curbInst);

  /* ==========================================================================
   * 【五】R8 新增 3 处克制西幻轻小说《海与贝壳》氛围 [E] 微交互
   *    所有坐标严格与 scenes/beach.js 既有出口/交互/NPC 及彼此保持 >= 2.2m 间距：
   *      1. beach_tidal_bottle  @ (-4.15, -0.35) r=1.65
   *      2. beach_cliff_picnic  @ (-2.15,  1.55) r=1.65
   *      3. beach_seascape_easel @ ( 5.25, -0.18) r=1.75（前移至开阔草坪，避让画框与素描本）
   * ========================================================================== */
  const fxState = {
    bottleTimer: 0,
    bottleTotal: 4.4,
    bottleIdx: 0,

    picnicTimer: 0,
    picnicTotal: 4.2,
    picnicIdx: 0,

    easelTimer: 0,
    easelTotal: 4.0,
    easelIdx: 0,
  };

  const bottleLines = [
    '软木塞被海盐泡得发白，玻璃瓶里卷着一张裁齐的羊皮纸，没写收信人，只画了半截歪歪扭扭的灯塔和一只海螺。……大概是领地里哪个孩子趁退潮丢进海里的。',
    '潮石上的扇贝壳还带着凉意，内壁泛着极浅的珠母蓝。爱丽丝以前总说，把耳朵贴在海螺口上能听见远海的潮声——其实凑近了，多半只是海风灌进壳缝的回响。',
    '浅水洼映着半片夜空，漂流瓶肚底积着一点细沙。难得来到海边，不必急着拆开别人的秘密，就让它在这块礁石上多晒一会儿月光好了。',
    '翻开旁边的木标本盒，夹层里夹着几枝风干的海滨薰衣草。海风把纸页吹得微微作响，咸润的气息里竟然还留着一点淡淡的花香。',
  ];

  const picnicLines = [
    '亚麻毯的边角被海风掀起来一点，又被藤编野餐匣稳稳压住。管家明明听说只是来吹吹海风，还是按公爵府下午茶的规格备齐了三层点心架。',
    '雪瓷茶壶摸上去还是温热的，红茶里添了一点橙皮与薄荷。坐在草甸上听浪声喝茶，比在王都的沙龙里端着茶杯听人寒暄自在多了。',
    '摊在毯子上的素描本夹着一条蓝丝带书签，翻开的那一页只勾了半道悬崖轮廓和几笔海鸥，墨迹早已被海风吹干。',
    '盘子最上层还剩两枚淡蓝糖霜马卡龙。……要是再晚一会儿回去，大概又要被爱丽丝笑着问是不是偷偷在海边加餐了。',
  ];

  const easelLines = [
    '画布上调的是钴蓝与浅金，远处灯塔的轮廓勾得很利落，唯独海面那道月光涂改过好几遍——大概不管用多少颜料，都很难把会流动的波光真正留下来。',
    '木凳上的调色盘边缘还留着未干的群青和铅白，几支细画笔泡在玻璃松节油瓶里。海风一吹，挂在画架顶上的黄铜小灯微微晃出暖光。',
    '顺着画框的角度望过去，正好能把白石露台、海蚀石拱和远处的灯塔一并收进视线里。挑在这里支画架的人，眼光确实不错。',
    '画架脚边被风吹落了几页草图，背面零散记着潮汐涨落的时辰。在这片海崖待久了，连时间好像都跟着潮水慢了下来。',
  ];

  function addPropMarker(x, y, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    mk.group.position.set(x, y, z);
    let ringMesh = null;
    let ringMat = null;
    let gemMesh = null;
    mk.group.traverse((child) => {
      if (!child || !child.isMesh) return;
      if (child.geometry && child.geometry.type === 'OctahedronGeometry') {
        child.visible = false; // 永久隐藏悬浮八面体菱晶
        gemMesh = child;
      } else if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
        ringMesh = child;
        ringMat = child.material;
        ringMat.uniforms.uOpacity.value = 0.0;
        ringMesh.visible = false;
      }
    });
    group.add(mk.group);
    interactMarkers.push({ mk, x, z, ringMesh, ringMat, gemMesh, baseOp: 0.22 });
  }
  addPropMarker(-3.72, sampleCliffY(-3.72, -0.62) + 0.056, -0.62, 0x7dd3fc); // 随大灰岩右前移至开阔沙地沿，按 sampleCliffY 精准贴地
  addPropMarker(-2.15, sampleCliffY(-2.15, 1.55) + 0.022, 1.55, 0xfde68a);
  addPropMarker(4.65, sampleCliffY(4.65, -0.15) + 0.022, -0.15, 0x93c5fd);

  const interactables = [
    {
      id: 'beach_tidal_bottle',
      label: '查看潮池贝壳标本与月光漂流瓶',
      prompt: '按 [E] 查看潮石上的贝壳标本与月光漂流瓶',
      x: -3.72,
      z: -0.62,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse } = {}) {
        fxState.bottleTimer = fxState.bottleTotal;
        if (typeof playSfx === 'function') {
          playSfx('water');
          scheduleEvent(0.24, () => playSfx('chime'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.0, x: -3.72, y: 1.1, z: 0.06 });
        }
        const msg = bottleLines[fxState.bottleIdx % bottleLines.length];
        fxState.bottleIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'beach_cliff_picnic',
      label: '小憩海崖雪瓷野餐茶歇席',
      prompt: '按 [E] 查看海崖野餐茶匣与雪瓷点心架',
      x: -2.15,
      z: 1.55,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse } = {}) {
        fxState.picnicTimer = fxState.picnicTotal;
        if (typeof playSfx === 'function') {
          playSfx('chime');
          scheduleEvent(0.22, () => playSfx('paper'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.8, x: -2.95, y: 1.2, z: 1.95 });
        }
        const msg = picnicLines[fxState.picnicIdx % picnicLines.length];
        fxState.picnicIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
    {
      id: 'beach_seascape_easel',
      label: '端详海崖写生画架与海景油画',
      prompt: '按 [E] 端详海崖写生画架与海景油画',
      x: 4.65,
      z: -0.15,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse } = {}) {
        fxState.easelTimer = fxState.easelTotal;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.26, () => playSfx('crystal'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: 4.30, y: 1.8, z: -1.12 });
        }
        const msg = easelLines[fxState.easelIdx % easelLines.length];
        fxState.easelIdx++;
        if (typeof notify === 'function') notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【六】每帧动态更新 update(dt, elapsed, env)（零 GC 复用）与资源清理 dispose()
   * ========================================================================== */
  const flutterEnv = { windStrength: 0.35 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    const safeEnv = env || {};
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor !== undefined ? safeEnv.nightFactor : 0.85;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 3 处微交互柔和光效衰减曲线
    let bottleBoost = 0;
    if (fxState.bottleTimer > 0) {
      fxState.bottleTimer = Math.max(0, fxState.bottleTimer - safeDt);
      bottleBoost = Math.sin((1 - fxState.bottleTimer / fxState.bottleTotal) * Math.PI);
    }
    let picnicBoost = 0;
    if (fxState.picnicTimer > 0) {
      fxState.picnicTimer = Math.max(0, fxState.picnicTimer - safeDt);
      picnicBoost = Math.sin((1 - fxState.picnicTimer / fxState.picnicTotal) * Math.PI);
    }
    let easelBoost = 0;
    if (fxState.easelTimer > 0) {
      fxState.easelTimer = Math.max(0, fxState.easelTimer - safeDt);
      easelBoost = Math.sin((1 - fxState.easelTimer / fxState.easelTotal) * Math.PI);
    }

    // 3. 雨天露天木器湿润反光
    const wetT = Math.min(1, rain * 1.15);
    for (let i = 0; i < rainWetMats.length; i++) {
      const rw = rainWetMats[i];
      rw.mat.roughness = THREE.MathUtils.lerp(rw.dryR, rw.wetR, wetT);
    }

    // 4. 亚麻野餐毯边角随海风轻拂（零分配原地更新顶点）
    const blanketAmp = (0.006 + wind * 0.015 + picnicBoost * 0.012);
    for (let i = 0; i < bPos.count; i++) {
      const ew = blanketEdgeWeight[i];
      if (ew > 0.001) {
        const vx = bPos.getX(i);
        const vz = bPos.getZ(i);
        const flutter = Math.sin(elapsed * (2.6 + wind * 2.2) + vx * 2.8 + vz * 2.4) * blanketAmp * ew;
        bPos.setY(i, blanketRestY[i] + Math.max(-0.005, flutter));
      }
    }
    bPos.needsUpdate = true;

    // 5. 月光漂流瓶克制柔光呼吸与 6 枚微粒旋浮（避免过曝蓝灯球）
    const bottleGlowLevel = 0.36 + dusk * 0.28 + night * 0.45 + bottleBoost * 0.95;
    seaGlassMat.emissiveIntensity = 0.10 + bottleGlowLevel * 0.18;
    bottleCoreMat.opacity = Math.min(0.88, 0.36 + bottleGlowLevel * 0.30);
    bottleStarCore.rotation.y = elapsed * 1.4;
    bottleStarCore.rotation.x = elapsed * 0.9;
    bottleHaloMat.opacity = Math.min(0.68, (0.18 + night * 0.14 + bottleBoost * 0.32) * (0.90 + 0.10 * Math.sin(elapsed * 3.4)));
    const hSc = 0.42 + bottleBoost * 0.24 + Math.sin(elapsed * 2.8) * 0.04;
    bottleHalo.scale.set(hSc, hSc, 1);

    bottleSparkleMat.opacity = Math.min(0.85, 0.22 + night * 0.28 + bottleBoost * 0.45);
    for (let i = 0; i < bottleSparkles.length; i++) {
      const sp = bottleSparkles[i];
      const a = sp.ang + elapsed * (0.65 + bottleBoost * 1.2);
      const r = sp.rad + Math.sin(elapsed * 1.8 + sp.phase) * 0.025;
      sp.mesh.position.set(
        0.06 + Math.cos(a) * r,
        sp.baseY + Math.sin(elapsed * 2.2 + sp.phase) * 0.045 + bottleBoost * 0.12,
        0.14 + Math.sin(a) * r
      );
      sp.mesh.rotation.y = elapsed * 2.4 + sp.phase;
    }

    // 6. 3 盏海崖防风观景灯柱呼吸与磨砂琥珀渐变控光（杜绝过曝纯白灯块）
    const nightWarm = 0.30 + dusk * 0.65 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'easel' ? easelBoost : cl.tag === 'picnic' ? picnicBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);
      if (cl.frostedGlassMats) {
        for (let k = 0; k < cl.frostedGlassMats.length; k++) {
          cl.frostedGlassMats[k].emissiveIntensity = Math.min(0.62, cl.frostedGlassMats[k].emissiveIntensity * 0.38);
        }
      }
      if (cl.innerSprites) {
        for (let k = 0; k < cl.innerSprites.length; k++) {
          cl.innerSprites[k].mat.opacity = Math.min(0.22, cl.innerSprites[k].mat.opacity * 0.26);
          cl.innerSprites[k].sprite.scale.set(0.46, 0.54, 1);
        }
      }
      if (cl.outerSprites) {
        for (let k = 0; k < cl.outerSprites.length; k++) {
          cl.outerSprites[k].mat.opacity = Math.min(0.26, cl.outerSprites[k].mat.opacity * 0.34);
          cl.outerSprites[k].sprite.scale.set(1.32, 1.32, 1);
        }
      }
      const breath = 0.89 + 0.11 * Math.sin(elapsed * 4.5 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.46,
        (0.10 + nightWarm * 0.14 + rain * 0.08 + tagBoost * 0.16) * breath
      );
    }

    // 7. 雪瓷茶具热气（单调时钟）、素描本书签微动、画架侧角小巧黄铜提灯摇曳呼吸
    steamClock += safeDt * (1.0 + picnicBoost * 0.95);
    picnicTeaSet.update(steamClock);
    picnicBooks.update(elapsed);
    seascapePainting.update(elapsed, safeEnv);
    const elSway = Math.sin(elapsed * (1.9 + wind * 1.5)) * (0.04 + wind * 0.06);
    easelLanternPivot.rotation.z = elSway;
    easelLanternPivot.rotation.x = Math.cos(elapsed * 1.45) * 0.03;
    const elLv = (0.48 + dusk * 0.45 + night * 0.65 + easelBoost * 0.95) * (0.94 + 0.06 * Math.sin(elapsed * 5.6));
    easelLanternGlassMat.emissiveIntensity = Math.min(0.74, 0.52 * elLv);
    easelLanternHaloMat.opacity = Math.min(0.44, 0.24 * elLv);

    // 8. 海崖野花丛与地面落瓣/草图纸页随海风呼吸（复用预分配 flutterEnv，每帧零 GC）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = (picnicBoost > 0.05 || easelBoost > 0.05)
      ? Math.max(wind, 0.58)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 9. 微交互地面光环更新（永久隐藏八面体菱晶；仅玩家走近才柔显光环，远离 opacity = 0）
    const pX = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pZ = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed);
      if (im.gemMesh) im.gemMesh.visible = false;
      if (im.ringMesh && im.ringMat) {
        let prox = 0.0;
        if (pX !== null && pZ !== null) {
          const dist = Math.hypot(pX - im.x, pZ - im.z);
          if (dist < 2.65) {
            const t = Math.min(1, Math.max(0, (2.65 - dist) / 1.30));
            prox = t * t * (3 - 2 * t);
          }
        }
        const op = im.baseOp * prox;
        im.ringMat.uniforms.uOpacity.value = op;
        im.ringMesh.visible = op > 0.004;
      }
    }
  }

  function dispose() {
    for (let i = meadowRestorers.length - 1; i >= 0; i--) {
      try { meadowRestorers[i](); } catch (_) {}
    }
    meadowRestorers.length = 0;
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    bottleSparkles.length = 0;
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
