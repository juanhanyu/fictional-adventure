/**
 * js/world3d/layers/graveyard_manor/props.js
 * 白昼里的夜 · 西林引水渠与公爵墓园（graveyard_manor）— 英雄级细致物品景与原著悬疑微交互层
 *
 * 严格遵循零 import、零新增 PointLight、update 零每帧 GC、无 DOM 安全退化铁律：
 *   - R5 英雄景 1（x: 4.55, z: -2.76）：精雕白色雪瓷大理石家族纪念碑（斜角 ExtrudeGeometry + 手绘维斯特利亚碑铭冰晶浮雕）
 *                                      + 一对 LatheGeometry 雕花白石花瓮 + 麻绳系扎百合与风铃草鲜花束 + 三支微颤白蜡烛（撤出 walkBounds 北沿）
 *   - R5 英雄景 2（x: -14.95, z: -3.98）：守墓铸铁提灯柱（withLight:false）+ 青石案墩 + 贴地古铜提灯 + 潮湿墓园名册簿
 *                                       + 沾泥暗红漆封残函 + 漆黑寒鸦羽（撤出 walkBounds 西北安全草坪）
 *   - R5 英雄景 3（x: -5.00, z: -3.55 & x: 3.35, z: 3.32）：古引水渠雕花水位石标 + 东岸安全光晕（西缘 >= -4.16 不悬空）
 *                                       + 南围栏内侧精雕苔石弧腿长椅（面向主碑）+ 守墓铜提灯与巡夜名册 + 铸铁灯柱（撤出 walkBounds）
 *   - R6 次级微细节：冷杉矮灌丛、暗青垂藤、散落冷白百合花瓣（严禁亮粉）、湿枯叶、深青苔藓、风化碎石与残页
 *   - R8 3 处原著悬疑静谧质感 [E] 微交互（严格避开既有 4 交互 / 3 出口 / 罗文 NPC，零重叠半径）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 1. 白色雪瓷大理石家族纪念碑高清碑铭与同步阴刻凹凸贴图（512×768，2× 放大字字锐利可读） */
function createMemorialInscriptionTex(THREE, tracker, helpers = null) {
  const W = 512;
  const H = 768;
  const c = makeSafeCanvas(W, H);
  if (!c) return { map: null, bumpMap: null };
  const g = c.getContext('2d');
  if (!g) return { map: null, bumpMap: null };

  const bc = makeSafeCanvas(W, H);
  const bgCtx = bc ? bc.getContext('2d') : null;

  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#f0f5fc');
  bg.addColorStop(0.58, '#dde6f3');
  bg.addColorStop(1.0, '#b9c7da');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  if (bgCtx) {
    bgCtx.fillStyle = '#c8c8c8';
    bgCtx.fillRect(0, 0, W, H);
  }

  // 细腻大理石冷灰脉纹与底部微湿苔迹
  for (let i = 0; i < 820; i++) {
    const px = Math.abs((Math.sin(i * 19.7) * 8191) % 1) * W;
    const py = Math.abs((Math.cos(i * 43.1) * 6133) % 1) * H;
    const rw = 3 + (i % 6);
    const rh = 2 + (i % 5);
    g.fillStyle = py > 620 ? 'rgba(54, 82, 76, 0.14)' : 'rgba(92, 110, 136, 0.065)';
    g.fillRect(px, py, rw, rh);
    if (bgCtx) {
      bgCtx.fillStyle = (i & 1) ? 'rgba(218,218,218,0.14)' : 'rgba(154,154,154,0.14)';
      bgCtx.fillRect(px, py, rw, rh);
    }
  }

  // 尖拱内框浮雕双线（同步写入凹凸槽）
  const traceArch = (ctx, pad, topY, spY, botY) => {
    ctx.beginPath();
    ctx.moveTo(pad, botY);
    ctx.lineTo(pad, spY);
    ctx.quadraticCurveTo(pad, topY + 38, W * 0.5, topY);
    ctx.quadraticCurveTo(W - pad, topY + 38, W - pad, spY);
    ctx.lineTo(W - pad, botY);
    ctx.closePath();
  };
  g.strokeStyle = '#2c3d54';
  g.lineWidth = 8;
  traceArch(g, 40, 34, 218, 722);
  g.stroke();
  g.strokeStyle = 'rgba(255, 255, 255, 0.86)';
  g.lineWidth = 3;
  traceArch(g, 54, 52, 226, 708);
  g.stroke();
  if (bgCtx) {
    bgCtx.strokeStyle = '#2c2c2c';
    bgCtx.lineWidth = 9;
    traceArch(bgCtx, 40, 34, 218, 722);
    bgCtx.stroke();
    bgCtx.strokeStyle = '#f2f2f2';
    bgCtx.lineWidth = 3.5;
    traceArch(bgCtx, 54, 52, 226, 708);
    bgCtx.stroke();
  }

  // 维斯特利亚盾徽与六瓣冰晶雪花百合浮雕徽记
  const cx = 256;
  const cy = 192;
  g.strokeStyle = '#25354c';
  g.lineWidth = 4;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
    g.stroke();
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * 35, cy + Math.sin(a) * 35, 13, 5.5, a, 0, Math.PI * 2);
    g.fillStyle = 'rgba(244, 250, 255, 0.90)';
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.arc(cx, cy, 13, 0, Math.PI * 2);
  g.fillStyle = '#dbeafe';
  g.fill();
  g.stroke();

  // 高对比深炭蓝阴刻提瓦特/枫丹风纯矢量纪念碑花体铭文（双偏移斜面受光 + 同步凹凸槽，零中英文/数字）
  if (typeof helpers?.drawFantasyScript === 'function') {
    const drawMemFantasy = (cy, maxW, { size, seed, density = 0.78, withFlourish = false }) => {
      const lw = Math.max(2.0, size * 0.115);
      helpers.drawFantasyScript(g, 256 + 2.4, cy + 2.4, maxW, {
        size,
        color: 'rgba(250, 253, 255, 0.90)',
        accentColor: 'rgba(250, 253, 255, 0.90)',
        align: 'center',
        seed,
        density,
        weight: lw + 0.6,
        withFlourish,
      });
      helpers.drawFantasyScript(g, 256, cy, maxW, {
        size,
        color: '#0f172a',
        accentColor: '#1e324a',
        align: 'center',
        seed,
        density,
        weight: lw,
        withFlourish,
      });
      if (bgCtx) {
        helpers.drawFantasyScript(bgCtx, 256 + 2.2, cy + 2.2, maxW, {
          size,
          color: '#f2f2f2',
          accentColor: '#f2f2f2',
          align: 'center',
          seed,
          density,
          weight: lw + 0.8,
          withFlourish,
        });
        helpers.drawFantasyScript(bgCtx, 256, cy, maxW, {
          size,
          color: '#141414',
          accentColor: '#141414',
          align: 'center',
          seed,
          density,
          weight: lw + 0.4,
          withFlourish,
        });
      }
    };

    drawMemFantasy(314, 344, { size: 32, seed: 6401, density: 0.74, withFlourish: true });
    drawMemFantasy(364, 338, { size: 30, seed: 6449, density: 0.78, withFlourish: true });
    drawMemFantasy(406, 308, { size: 20, seed: 6491, density: 0.72, withFlourish: false });

    g.strokeStyle = '#33455e';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(106, 438);
    g.lineTo(406, 438);
    g.stroke();
    if (bgCtx) {
      bgCtx.strokeStyle = '#282828';
      bgCtx.lineWidth = 4;
      bgCtx.beginPath();
      bgCtx.moveTo(106, 438);
      bgCtx.lineTo(406, 438);
      bgCtx.stroke();
    }

    for (let i = 0; i < 4; i++) {
      const ly = 490 + i * 50;
      drawMemFantasy(ly, i === 3 ? 286 : 338, {
        size: i === 3 ? 23 : 21,
        seed: 6547 + i * 47,
        density: i === 3 ? 0.66 : (0.76 + (i % 2) * 0.08),
        withFlourish: i === 3,
      });
    }
  } else {
    g.strokeStyle = '#33455e';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(106, 438);
    g.lineTo(406, 438);
    g.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  let bumpMap = null;
  if (bc) {
    bumpMap = new THREE.CanvasTexture(bc);
    bumpMap.anisotropy = 4;
    bumpMap.needsUpdate = true;
    tracker.tex(bumpMap);
  }
  return { map: tracker.tex(map), bumpMap };
}

/** 1B. 创建单张弯曲立体花瓣几何（零平片纸花、零 ConeGeometry） */
function createPropsCurvedPetalGeo(THREE, tracker, {
  width = 0.056,
  length = 0.092,
  cupDepth = 0.022,
  tipCurl = 0.018,
} = {}) {
  const segU = 4;
  const segV = 5;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const wProfile = Math.sin(Math.pow(v, 0.72) * Math.PI) * (0.28 + 0.72 * Math.sin(v * Math.PI * 0.85));
    const halfW = Math.max(0.002, width * 0.5 * wProfile);
    const y = v * length;
    const archZ = Math.sin(v * Math.PI) * cupDepth - Math.pow(v, 2.4) * tipCurl;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const su = (u - 0.5) * 2.0;
      const x = su * halfW;
      const sideCup = (1.0 - su * su) * cupDepth * 0.45 * Math.sin(v * Math.PI);
      pos.push(x, y, archZ + sideCup);
      uv.push(u, v);
    }
  }
  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 1C. 立体维斯特利亚家族盾徽浮雕组件 */
function createPropsShieldRelief(THREE, tracker, shieldMat, crestMat, scale = 1.0) {
  const g = new THREE.Group();
  const s = scale;
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.22 * s);
  sh.lineTo(0.18 * s, 0.16 * s);
  sh.quadraticCurveTo(0.17 * s, -0.06 * s, 0, -0.22 * s);
  sh.quadraticCurveTo(-0.17 * s, -0.06 * s, -0.18 * s, 0.16 * s);
  sh.closePath();
  const shieldGeo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
    depth: 0.032 * s,
    bevelEnabled: true,
    bevelThickness: 0.012 * s,
    bevelSize: 0.010 * s,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  shieldGeo.translate(0, 0, -0.016 * s);
  g.add(new THREE.Mesh(shieldGeo, shieldMat));

  const rayGeo = tracker.geo(new THREE.BoxGeometry(0.018 * s, 0.20 * s, 0.020 * s));
  for (let k = 0; k < 3; k++) {
    const ray = new THREE.Mesh(rayGeo, crestMat);
    ray.position.z = 0.024 * s;
    ray.rotation.z = (k * Math.PI) / 3;
    g.add(ray);
  }
  const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042 * s, 0)), crestMat);
  gem.scale.set(1.0, 1.2, 0.55);
  gem.position.z = 0.032 * s;
  g.add(gem);
  return g;
}

/** 2. 沾泥暗红漆封残函 CanvasTexture */
function createMuddyLetterTex(THREE, tracker, helpers = null) {
  const c = makeSafeCanvas(256, 320);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 256, 320);
  bg.addColorStop(0, '#e9dfc9');
  bg.addColorStop(1, '#cfc0a2');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 320);

  // 潮湿水渍与冷褐泥点
  const stain = g.createRadialGradient(196, 245, 8, 196, 245, 78);
  stain.addColorStop(0, 'rgba(62, 50, 40, 0.65)');
  stain.addColorStop(0.65, 'rgba(84, 72, 58, 0.28)');
  stain.addColorStop(1, 'rgba(84, 72, 58, 0)');
  g.fillStyle = stain;
  g.fillRect(0, 0, 256, 320);

  g.strokeStyle = 'rgba(71, 85, 105, 0.45)';
  g.lineWidth = 2;
  g.strokeRect(14, 14, 228, 292);

  // 提瓦特/枫丹风纯矢量残函花体笔迹 + 绯红火漆蜡封（零中英文/数字）
  if (typeof helpers?.drawFantasyGlyphBlock === 'function') {
    helpers.drawFantasyGlyphBlock(g, 26, 30, 204, 256, {
      size: 13,
      lineHeight: 26,
      lines: 6,
      color: '#293548',
      titleColor: '#1e2c44',
      accentColor: '#a68246',
      seed: 7109,
      withHeader: true,
      withDivider: true,
      withInitialCrest: false,
      withWaxSeal: true,
      sealColor: '#881e26',
    });
    // 细手写涂改删划墨线
    g.strokeStyle = 'rgba(41, 53, 72, 0.55)';
    g.lineWidth = 2.0;
    g.beginPath();
    g.moveTo(28, 198);
    g.lineTo(156, 196);
    g.stroke();
  } else {
    g.strokeStyle = 'rgba(41, 53, 72, 0.78)';
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    const rowLens = [156, 178, 166, 148, 172, 128];
    for (let i = 0; i < rowLens.length; i++) {
      const ry = 58 + i * 30;
      g.beginPath();
      g.moveTo(28, ry);
      g.lineTo(28 + rowLens[i], ry);
      g.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3. 漆黑寒鸦羽冷蓝光泽羽片 CanvasTexture */
function createCrowFeatherTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 256);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, 128, 256);

  // 羽片廓形（墨黑偏冷靛金属光泽）
  const grad = g.createLinearGradient(24, 12, 104, 236);
  grad.addColorStop(0.0, '#101624');
  grad.addColorStop(0.45, '#1d2b45');
  grad.addColorStop(0.82, '#0d111a');
  grad.addColorStop(1.0, '#1c2436');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(64, 14);
  g.quadraticCurveTo(106, 64, 94, 176);
  g.quadraticCurveTo(80, 212, 64, 224);
  g.quadraticCurveTo(46, 212, 34, 174);
  g.quadraticCurveTo(22, 68, 64, 14);
  g.closePath();
  g.fill();

  // 细密羽枝纹理与羽轴
  g.strokeStyle = 'rgba(148, 184, 232, 0.22)';
  g.lineWidth = 1.2;
  for (let y = 32; y < 210; y += 9) {
    g.beginPath();
    g.moveTo(64, y);
    g.lineTo(92, y - 10);
    g.moveTo(64, y);
    g.lineTo(36, y - 10);
    g.stroke();
  }
  g.strokeStyle = '#94a3b8';
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(64, 20);
  g.lineTo(64, 248);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 4. 古引水渠石雕水位标尺 CanvasTexture（清晰阴刻罗马数字水位标 + 青苔高水位渍） */
function createWaterGaugeTex(THREE, tracker) {
  const c = makeSafeCanvas(192, 512);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  // 上部风化石灰岩 -> 下部潮湿青苔水渍渐变
  const bg = g.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0.0, '#b8c4d4');
  bg.addColorStop(0.52, '#8d9cb0');
  bg.addColorStop(0.74, '#4c6564');
  bg.addColorStop(1.0, '#24383c');
  g.fillStyle = bg;
  g.fillRect(0, 0, 192, 512);

  // 凹槽外框与明暗斜面高光
  g.strokeStyle = '#243244';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 176, 496);
  g.strokeStyle = 'rgba(236, 245, 255, 0.55)';
  g.lineWidth = 2;
  g.strokeRect(16, 16, 160, 480);

  // 顶部维斯特利亚冰菱水纹徽记
  g.strokeStyle = '#1e293b';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(96, 30);
  g.lineTo(118, 56);
  g.lineTo(96, 82);
  g.lineTo(74, 56);
  g.closePath();
  g.stroke();

  // 清晰高对比阴刻纯几何阶梯水位刻槽（4 -> 1 枚递减菱形水位标，零罗马数字零文字）
  const levelPips = [4, 3, 2, 1];
  for (let i = 0; i < levelPips.length; i++) {
    const y = 136 + i * 92;
    g.strokeStyle = 'rgba(241, 248, 255, 0.55)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(22, y + 1.5);
    g.lineTo(96, y + 1.5);
    g.stroke();
    g.strokeStyle = '#0f172a';
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(22, y);
    g.lineTo(96, y);
    g.stroke();

    // 细半刻度
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(22, y + 46);
    g.lineTo(66, y + 46);
    g.stroke();

    // 右侧递减纯几何阴刻菱点水位标（自上而下 4/3/2/1 枚）
    const count = levelPips[i];
    for (let p = 0; p < count; p++) {
      const dx = 166 - p * 15;
      g.fillStyle = 'rgba(240, 247, 255, 0.65)';
      g.beginPath();
      g.moveTo(dx + 1.5, y - 6.5);
      g.lineTo(dx + 7.5, y + 1.5);
      g.lineTo(dx + 1.5, y + 9.5);
      g.lineTo(dx - 4.5, y + 1.5);
      g.closePath();
      g.fill();

      g.fillStyle = '#0f172a';
      g.beginPath();
      g.moveTo(dx, y - 8);
      g.lineTo(dx + 6, y);
      g.lineTo(dx, y + 8);
      g.lineTo(dx - 6, y);
      g.closePath();
      g.fill();
    }
  }

  // 明显湿润高水位横渍线
  g.fillStyle = 'rgba(18, 38, 48, 0.52)';
  g.fillRect(14, 342, 164, 16);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 4B. 提灯玻璃暖琥珀/月蓝径向烛芯柔光贴图（防止玻璃块裁剪为纯白 #FFFFFF） */
function createPropsLanternGlassTex(THREE, tracker, warm = true) {
  const c = makeSafeCanvas(128, 192);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;
  const rad = g.createRadialGradient(64, 102, 8, 64, 96, 88);
  if (warm) {
    rad.addColorStop(0.0, '#fff0be');
    rad.addColorStop(0.32, '#eba848');
    rad.addColorStop(0.72, '#a35618');
    rad.addColorStop(1.0, '#4d260b');
  } else {
    rad.addColorStop(0.0, '#e4f5ff');
    rad.addColorStop(0.34, '#84c0f0');
    rad.addColorStop(0.72, '#3a689c');
    rad.addColorStop(1.0, '#1c304c');
  }
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 192);
  g.strokeStyle = 'rgba(20, 24, 34, 0.68)';
  g.lineWidth = 4;
  g.strokeRect(2, 2, 124, 188);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 96);
  g.lineTo(128, 96);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 倒角风化石灰岩条块辅助（带三轴归一化 UV，杜绝前后立面/倒角拉伸与凹凸错缝） */
function createChamferedPlinthBlock(THREE, tracker, w, h, d, bevel = 0.024) {
  const bv = Math.min(bevel, w * 0.2, h * 0.24, d * 0.24);
  const hw = Math.max(0.012, w * 0.5 - bv);
  const hh = Math.max(0.012, h * 0.5 - bv);
  const innerD = Math.max(0.012, d - bv * 2);
  const sh = new THREE.Shape();
  sh.moveTo(-hw, -hh);
  sh.lineTo(hw, -hh);
  sh.lineTo(hw, hh);
  sh.lineTo(-hw, hh);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: innerD,
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: 2,
    curveSegments: 2,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (pos && norm && uv) {
    const invW = 1 / Math.max(0.08, w);
    const invH = 1 / Math.max(0.08, h);
    const invD = 1 / Math.max(0.08, d);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      const nz = Math.abs(norm.getZ(i));
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      if (ny >= nx && ny >= nz) {
        uv.setXY(i, (px + w * 0.5) * invW, (pz + d * 0.5) * invD);
      } else if (nx >= nz) {
        uv.setXY(i, (pz + d * 0.5) * invD, (py + h * 0.5) * invH);
      } else {
        uv.setXY(i, (px + w * 0.5) * invW, (py + h * 0.5) * invH);
      }
    }
    uv.needsUpdate = true;
  }
  return tracker.geo(geo);
}

/** 5. 翻开的守墓巡夜名册簿内页 CanvasTexture */
function createNightLedgerTex(THREE, tracker, helpers = null) {
  const c = makeSafeCanvas(384, 256);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  g.fillStyle = '#ebe1cc';
  g.fillRect(0, 0, 384, 256);
  // 中缝折影
  const crease = g.createLinearGradient(178, 0, 206, 0);
  crease.addColorStop(0, 'rgba(30,41,59,0)');
  crease.addColorStop(0.5, 'rgba(30,41,59,0.28)');
  crease.addColorStop(1, 'rgba(30,41,59,0)');
  g.fillStyle = crease;
  g.fillRect(178, 0, 28, 256);

  // 左页表格与巡夜时刻
  g.strokeStyle = 'rgba(71, 85, 105, 0.42)';
  g.lineWidth = 1.5;
  for (let y = 44; y <= 212; y += 28) {
    g.beginPath();
    g.moveTo(20, y);
    g.lineTo(174, y);
    g.moveTo(210, y);
    g.lineTo(364, y);
    g.stroke();
  }
  // 页眉与名册巡夜条目：提瓦特/枫丹风纯矢量手写花体记录（左页第 3 行保持虚线空白段呼应剧情，右页末行绯红圈注）
  if (typeof helpers?.drawFantasyScript === 'function') {
    // 左右页眉居中带星芒饰线
    helpers.drawFantasyScript(g, 97, 29, 146, {
      size: 13,
      color: '#1e2c44',
      accentColor: '#b08642',
      align: 'center',
      seed: 8501,
      density: 0.74,
      withFlourish: true,
    });
    helpers.drawFantasyScript(g, 287, 29, 146, {
      size: 13,
      color: '#1e2c44',
      accentColor: '#b08642',
      align: 'center',
      seed: 8543,
      density: 0.74,
      withFlourish: true,
    });

    // 左页：第 1、2、4 行为手写花体巡夜记录，第 3 行刻意留空白破折虚线
    helpers.drawFantasyScript(g, 24, 60, 144, { size: 11, color: '#253247', align: 'left', seed: 8609, density: 0.88 });
    helpers.drawFantasyScript(g, 24, 88, 144, { size: 11, color: '#253247', align: 'left', seed: 8647, density: 0.80 });
    g.strokeStyle = 'rgba(37, 50, 71, 0.50)';
    g.lineWidth = 1.6;
    g.setLineDash([7, 7]);
    g.beginPath();
    g.moveTo(48, 116);
    g.lineTo(148, 116);
    g.stroke();
    g.setLineDash([]);
    helpers.drawFantasyScript(g, 24, 144, 144, { size: 11, color: '#253247', align: 'left', seed: 8693, density: 0.84 });

    // 右页：水位记录与绯红批注圈
    helpers.drawFantasyScript(g, 214, 60, 144, { size: 11, color: '#253247', align: 'left', seed: 8737, density: 0.82 });
    helpers.drawFantasyScript(g, 214, 88, 144, { size: 11, color: '#253247', align: 'left', seed: 8779, density: 0.86 });
    helpers.drawFantasyScript(g, 214, 144, 132, { size: 11, color: '#7f1d1d', accentColor: '#991b1b', align: 'left', seed: 8821, density: 0.78 });
    g.strokeStyle = 'rgba(127, 29, 29, 0.72)';
    g.lineWidth = 1.8;
    g.beginPath();
    g.ellipse(274, 144, 58, 11, -0.04, 0, Math.PI * 2);
    g.stroke();
  } else {
    g.strokeStyle = '#253247';
    g.lineWidth = 2.0;
    g.beginPath();
    g.moveTo(28, 28);
    g.lineTo(166, 28);
    g.moveTo(218, 28);
    g.lineTo(356, 28);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 构造精致古铜手提守墓提灯（零 PointLight，返回 flame/glassMat 供微颤呼吸） */
function buildHandCopperLantern(THREE, tracker, copperMat, ironMat, glowColor = 0xffcf78) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.115, 0.0),
      new THREE.Vector2(0.105, 0.045),
      new THREE.Vector2(0.085, 0.075),
      new THREE.Vector2(0.095, 0.09),
    ], 10)),
    copperMat
  );
  const glassTex = createPropsLanternGlassTex(THREE, tracker, true);
  const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: glassTex,
    color: 0xf4d29a,
    emissive: new THREE.Color(glowColor),
    emissiveMap: glassTex,
    emissiveIntensity: 0.92,
    roughness: 0.22,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0.86,
  }));
  const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.072, 0.20, 6)), glassMat);
  glass.position.y = 0.185;
  const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.125, 0.11, 6)), copperMat);
  hood.position.y = 0.335;
  const bail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.078, 0.009, 6, 14, Math.PI)), ironMat);
  bail.position.y = 0.37;

  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff0b2 }));
  const flame = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.022, 0.024),
      new THREE.Vector2(0.016, 0.056),
      new THREE.Vector2(0.002, 0.092),
    ], 8)),
    flameMat
  );
  flame.position.y = 0.135;

  // 4 根铜角棱
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.22, 5));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, copperMat);
    rib.position.set(Math.cos(a) * 0.084, 0.185, Math.sin(a) * 0.084);
    g.add(rib);
  }
  g.add(base, glass, hood, bail, flame);
  return { group: g, flame, glassMat };
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'graveyard_manor_props_layer';

  // 安全延迟事件队列（update 驱动，dispose 清空）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 贴图（严禁塞入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const snowMarbleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xecf2fa,
    bumpMap: bumpAshlar,
    bumpScale: 0.012,
    roughnessMap: roughAshlar,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7a899e,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.78,
    metalness: 0.06,
  }));

  const mossStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c7072,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x181f2c,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.40,
    metalness: 0.86,
  }));

  const agedCopperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8b6746,
    roughness: 0.42,
    metalness: 0.78,
  }));

  const silverAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb9cce2,
    roughness: 0.32,
    metalness: 0.76,
  }));

  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfaf5e6, roughness: 0.56 }));
  const lilyPetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.24,
    roughness: 0.38,
    side: THREE.DoubleSide,
  }));
  const bluebellMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.22,
    roughness: 0.44,
    side: THREE.DoubleSide,
  }));
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x264d42, roughness: 0.76 }));
  const twineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb59c76, roughness: 0.88 }));
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8c1d2c, roughness: 0.36, metalness: 0.10 }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const carvedLanterns = [];
  const handLanterns = [];
  const candleFlames = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(0.84, 22));
  poolGeo.rotateX(-Math.PI * 0.5);
  const compactPoolGeo = tracker.geo(new THREE.CircleGeometry(0.68, 22));
  compactPoolGeo.rotateX(-Math.PI * 0.5);

  /* ==========================================================================
   * 【一】R5 英雄级物品景 1：精雕白色大理石家族纪念碑与立体白玫瑰/霜雪百合献花祭坛
   *       位置：(4.55, 0, -2.79) — 墓园西前庭北沿（严格撤出 walkBounds z∈[-2.4,3.0]，零碰后围栏/石柱/石灯）
   * ========================================================================== */
  const memorialGroup = new THREE.Group();
  memorialGroup.name = 'graveyard_white_memorial';
  memorialGroup.position.set(4.55, 0, -2.74);
  memorialGroup.rotation.y = 0;
  group.add(memorialGroup);

  memorialGroup.add(H.createContactShadowDecal(tracker, { w: 2.34, d: 0.72, opacity: 0.50, shape: 'rect' }));

  // 三级倒角线脚雪瓷大理石祭坛基座（全倒角 ExtrudeGeometry 告别裸 BoxGeometry；顶面精确齐平 y=0.420，南缘 <= -2.51 < -2.40）
  const baseTier1 = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 2.12, 0.16, 0.64, 0.024), weatheredStoneMat);
  baseTier1.position.set(0, 0.08, 0);
  baseTier1.receiveShadow = true;
  const baseMidMold = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 1.92, 0.08, 0.56, 0.018), mossStoneMat);
  baseMidMold.position.set(0, 0.20, -0.01);
  baseMidMold.receiveShadow = true;
  const baseTier2 = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 1.76, 0.18, 0.52, 0.024), snowMarbleMat);
  baseTier2.position.set(0, 0.33, -0.02);
  baseTier2.castShadow = true;
  baseTier2.receiveShadow = true;
  memorialGroup.add(baseTier1, baseMidMold, baseTier2);

  // 多部件斜角 ExtrudeGeometry 哥特白色大理石碑身 + 左右对称附壁小柱 + 立体哥特山花线脚与维斯特利亚盾徽浮雕
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.56, 0);
  steleShape.lineTo(-0.56, 1.32);
  steleShape.quadraticCurveTo(-0.56, 1.88, 0, 2.12);
  steleShape.quadraticCurveTo(0.56, 1.88, 0.56, 1.32);
  steleShape.lineTo(0.56, 0);
  steleShape.closePath();

  const steleGeo = tracker.geo(new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.20,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.030,
    bevelSegments: 3,
    curveSegments: 22,
  }));
  steleGeo.translate(0, 0, -0.10);
  const steleBody = new THREE.Mesh(steleGeo, snowMarbleMat);
  steleBody.position.set(0, 0.42, -0.11);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  memorialGroup.add(steleBody);

  // 碑侧一对车削雪瓷大理石附壁小柱 + 倒角柱础柱头
  const sideColGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 1.34, 10));
  const sideCapGeo = createChamferedPlinthBlock(THREE, tracker, 0.15, 0.08, 0.15, 0.014);
  [-0.58, 0.58].forEach((px) => {
    const col = new THREE.Mesh(sideColGeo, snowMarbleMat);
    col.position.set(px, 1.12, -0.04);
    const cb = new THREE.Mesh(sideCapGeo, weatheredStoneMat);
    cb.position.set(px, 0.46, -0.04);
    const ct = new THREE.Mesh(sideCapGeo, snowMarbleMat);
    ct.position.set(px, 1.82, -0.04);
    memorialGroup.add(col, cb, ct);
  });

  // 碑面 512×768 高清维斯特利亚碑铭与同步阴刻凹凸贴图
  const memorialSuite = createMemorialInscriptionTex(THREE, tracker, H);
  const steleFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.92, 1.48)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: memorialSuite.map,
      bumpMap: memorialSuite.bumpMap,
      bumpScale: 0.026,
      roughness: 0.58,
      metalness: 0.04,
      envMapIntensity: 0.36,
    }))
  );
  steleFace.name = 'memorial_inscription_face';
  steleFace.position.set(0, 1.24, 0.026);
  memorialGroup.add(steleFace);

  // 尖拱顶立体维斯特利亚家族盾徽浮雕 + 倒角冰晶十字饰件
  const steleShield = createPropsShieldRelief(THREE, tracker, weatheredStoneMat, silverAccentMat, 0.72);
  steleShield.position.set(0, 2.26, 0.024);
  memorialGroup.add(steleShield);

  const crossV = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.085, 0.48, 0.085, 0.016), snowMarbleMat);
  crossV.position.set(0, 2.74, -0.11);
  const crossH = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.34, 0.08, 0.085, 0.016), snowMarbleMat);
  crossH.position.set(0, 2.82, -0.11);
  const crossGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), silverAccentMat);
  crossGem.position.set(0, 2.82, -0.06);
  memorialGroup.add(crossV, crossH, crossGem);

  // 多层立体弯曲花瓣几何（供石花瓮与祭坛白玫瑰/霜雪百合献花共用，彻底消除 2D 纸片与圆锥花束！）
  const rosePetalGeo = createPropsCurvedPetalGeo(THREE, tracker, { width: 0.052, length: 0.072, cupDepth: 0.022, tipCurl: 0.014 });
  const lilyPetalGeo = createPropsCurvedPetalGeo(THREE, tracker, { width: 0.046, length: 0.122, cupDepth: 0.018, tipCurl: 0.030 });
  const altarLeafGeo = createPropsCurvedPetalGeo(THREE, tracker, { width: 0.058, length: 0.152, cupDepth: 0.012, tipCurl: 0.026 });
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 5));
  const goldStamenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c882,
    emissive: new THREE.Color(0xc99f48),
    emissiveIntensity: 0.22,
    roughness: 0.52,
  }));
  const altarLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x33604e,
    emissive: new THREE.Color(0x162d27),
    emissiveIntensity: 0.18,
    roughness: 0.70,
    side: THREE.DoubleSide,
  }));
  const roseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7faff,
    emissive: new THREE.Color(0xc8e0fa),
    emissiveIntensity: 0.20,
    roughness: 0.44,
    side: THREE.DoubleSide,
  }));

  function buildRoseHead(rScale = 1.0) {
    const rg = new THREE.Group();
    const tiers = [
      { count: 4, tilt: 0.34, r: 0.009, s: 0.62 },
      { count: 5, tilt: 0.68, r: 0.018, s: 0.84 },
      { count: 6, tilt: 1.02, r: 0.028, s: 1.04 },
    ];
    for (let ti = 0; ti < tiers.length; ti++) {
      const tier = tiers[ti];
      for (let k = 0; k < tier.count; k++) {
        const a = (k / tier.count) * Math.PI * 2 + ti * 0.56;
        const p = new THREE.Mesh(rosePetalGeo, roseMat);
        p.position.set(Math.cos(a) * tier.r, 0.004, Math.sin(a) * tier.r);
        p.rotation.order = 'YXZ';
        p.rotation.y = -a + Math.PI * 0.5;
        p.rotation.x = tier.tilt;
        p.scale.setScalar(tier.s);
        rg.add(p);
      }
    }
    const bud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 7, 6)), roseMat);
    bud.position.y = 0.022;
    rg.add(bud);
    rg.scale.setScalar(rScale);
    return rg;
  }

  function buildLilyHead(lScale = 1.0, isBlue = false) {
    const lg = new THREE.Group();
    const mat = isBlue ? bluebellMat : lilyPetalMat;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const p = new THREE.Mesh(lilyPetalGeo, mat);
      p.position.set(Math.cos(a) * 0.011, 0.005, Math.sin(a) * 0.011);
      p.rotation.order = 'YXZ';
      p.rotation.y = -a + Math.PI * 0.5;
      p.rotation.x = 0.78 + (k % 2) * 0.14;
      lg.add(p);
    }
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2 + 0.4;
      const st = new THREE.Mesh(stamenGeo, goldStamenMat);
      st.position.set(Math.cos(a) * 0.016, 0.062, Math.sin(a) * 0.016);
      lg.add(st);
    }
    lg.scale.setScalar(lScale);
    return lg;
  }

  // 一对 LatheGeometry 雕花白色大理石高脚花瓮（稳立于底座两侧，内插立体弯曲花瓣霜雪百合，零悬空纸片！）
  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.14, 0.06),
    new THREE.Vector2(0.07, 0.14),
    new THREE.Vector2(0.095, 0.24),
    new THREE.Vector2(0.185, 0.36),
    new THREE.Vector2(0.20, 0.48),
    new THREE.Vector2(0.155, 0.54),
    new THREE.Vector2(0.21, 0.60),
    new THREE.Vector2(0.17, 0.61),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 16));
  const urnBandGeo = tracker.geo(new THREE.TorusGeometry(0.195, 0.012, 6, 18));
  [-0.86, 0.86].forEach((ux, uIdx) => {
    const ug = new THREE.Group();
    ug.position.set(ux, 0.16, -0.02);
    const urnMesh = new THREE.Mesh(urnGeo, snowMarbleMat);
    urnMesh.castShadow = true;
    const band = new THREE.Mesh(urnBandGeo, silverAccentMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.44;
    // 花瓮内立体弯曲绿叶托 + 3 朵立体霜雪白百合 + 2 朵立体白玫瑰（零浮空星片）
    const urnBouquet = new THREE.Group();
    urnBouquet.position.y = 0.58;
    for (let li = 0; li < 6; li++) {
      const a = (li / 6) * Math.PI * 2 + uIdx * 0.4;
      const lf = new THREE.Mesh(altarLeafGeo, altarLeafMat);
      lf.position.set(Math.cos(a) * 0.04, 0.01, Math.sin(a) * 0.04);
      lf.rotation.order = 'YXZ';
      lf.rotation.y = -a + Math.PI * 0.5;
      lf.rotation.x = 0.86;
      urnBouquet.add(lf);
    }
    const urnBlooms = [
      { kind: 'lily', x: 0.0, y: 0.13, z: 0.0, rx: 0.12, ry: 0.2, s: 0.88 },
      { kind: 'lily', x: -0.08, y: 0.09, z: 0.06, rx: 0.42, ry: -0.6, s: 0.78 },
      { kind: 'lily', x: 0.09, y: 0.09, z: 0.05, rx: 0.40, ry: 0.6, s: 0.78 },
      { kind: 'rose', x: -0.05, y: 0.07, z: -0.06, rx: 0.36, ry: -0.2, s: 0.86 },
      { kind: 'rose', x: 0.06, y: 0.07, z: -0.06, rx: 0.36, ry: 0.3, s: 0.84 },
    ];
    urnBlooms.forEach((ub) => {
      const hd = ub.kind === 'rose' ? buildRoseHead(ub.s) : buildLilyHead(ub.s, false);
      hd.position.set(ub.x, ub.y, ub.z);
      hd.rotation.set(ub.rx, ub.ry, 0);
      urnBouquet.add(hd);
    });
    ug.add(urnMesh, band, urnBouquet);
    memorialGroup.add(ug);
  });

  // 白色大理石祭坛供案台面正上方（y = 0.422, z = 0.11）：饱满多层立体白玫瑰与霜雪百合献花花束（彻底零斜穿桌面、零悬空、带柔和接触影！）
  const bouquet = new THREE.Group();
  bouquet.name = 'memorial_sculpted_white_bouquet';
  bouquet.position.set(0.0, 0.422, 0.11);

  // 贴合白色供案台面的柔和接触阴影
  const bqShadow = H.createContactShadowDecal(tracker, { w: 0.56, d: 0.34, opacity: 0.42, y: 0.003, shape: 'oval', color: 0x101a2e });
  bouquet.add(bqShadow);

  const twineKnot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.011, 6, 14)), twineMat);
  twineKnot.rotation.x = Math.PI * 0.46;
  twineKnot.position.set(0, 0.052, 0.065);
  bouquet.add(twineKnot);

  for (let i = 0; i < 7; i++) {
    const a = -1.05 + (i / 6) * 2.10;
    const lf = new THREE.Mesh(altarLeafGeo, altarLeafMat);
    lf.position.set(Math.sin(a) * 0.04, 0.032 + (i % 2) * 0.010, 0.04);
    lf.rotation.set(-1.06 - (i % 3) * 0.06, a * 0.80, (i % 2 === 0 ? 1 : -1) * 0.12);
    lf.scale.setScalar(0.84);
    bouquet.add(lf);
  }

  const altarStemGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.009, 0.17, 6));
  const bouquetBlooms = [
    { kind: 'rose', x: -0.10, y: 0.098, z: 0.00, rx: 0.62, ry: -0.35, s: 1.02 },
    { kind: 'rose', x: 0.01, y: 0.116, z: -0.02, rx: 0.52, ry: 0.05, s: 1.10 },
    { kind: 'rose', x: 0.11, y: 0.096, z: 0.01, rx: 0.66, ry: 0.38, s: 0.96 },
    { kind: 'lily', x: -0.15, y: 0.128, z: -0.05, rx: 0.46, ry: -0.48, s: 0.92, blue: false },
    { kind: 'lily', x: 0.00, y: 0.155, z: -0.07, rx: 0.34, ry: 0.02, s: 1.00, blue: false },
    { kind: 'lily', x: 0.14, y: 0.125, z: -0.04, rx: 0.48, ry: 0.46, s: 0.92, blue: false },
    { kind: 'lily', x: -0.06, y: 0.088, z: 0.05, rx: 0.72, ry: -0.22, s: 0.70, blue: true },
    { kind: 'lily', x: 0.07, y: 0.088, z: 0.05, rx: 0.70, ry: 0.24, s: 0.70, blue: true },
  ];
  bouquetBlooms.forEach((bb) => {
    const stem = new THREE.Mesh(altarStemGeo, stemMat);
    stem.position.set(bb.x * 0.46, Math.max(0.056, bb.y * 0.56), (bb.z + 0.08) * 0.5);
    stem.rotation.set(1.16, 0, -bb.x * 1.35);
    bouquet.add(stem);

    const head = bb.kind === 'rose' ? buildRoseHead(bb.s) : buildLilyHead(bb.s, bb.blue);
    head.position.set(bb.x, bb.y, bb.z);
    head.rotation.set(bb.rx, bb.ry, 0);
    bouquet.add(head);
  });
  memorialGroup.add(bouquet);

  // 三支微颤白蜡烛（稳落白色供案台面 y = 0.420 + 雕花银烛托，绝不半截卡进石台边缘！）
  const flameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.020, 0.022),
    new THREE.Vector2(0.015, 0.058),
    new THREE.Vector2(0.002, 0.095),
  ], 8));
  const cFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  const holderGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.062, 0.022, 10));
  [[-0.46, 0.22, 0.14], [-0.35, 0.15, 0.16], [0.44, 0.19, 0.15]].forEach(([cx, ch, cz], idx) => {
    const holder = new THREE.Mesh(holderGeo, silverAccentMat);
    holder.position.set(cx, 0.431, cz);
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, ch, 8)), waxMat);
    wax.position.set(cx, 0.442 + ch * 0.5, cz);
    const fl = new THREE.Mesh(flameGeo, cFlameMat);
    fl.position.set(cx, 0.442 + ch + 0.008, cz);
    memorialGroup.add(holder, wax, fl);
    candleFlames.push({ mesh: fl, baseScale: 1.0, phase: idx * 1.9, tag: 'memorial' });
  });

  const memorialPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.10,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const memorialPool = new THREE.Mesh(compactPoolGeo, memorialPoolMat);
  memorialPool.position.set(0, 0.016, 0.30);
  memorialGroup.add(memorialPool);

  /* ==========================================================================
   * 【二】R5 英雄级物品景 2：守墓铸铁提灯与血案推理线索角
   *       位置：(-14.95, 0, -3.98) — 撤出 walkBounds 至西岸北侧安全草坪（方墩世界坐标 (-14.65,-3.92)，零碰荆棘/古墓）
   * ========================================================================== */
  const clueGroup = new THREE.Group();
  clueGroup.name = 'graveyard_clue_corner';
  clueGroup.position.set(-14.95, 0, -3.98);
  group.add(clueGroup);

  // 1. 车床雕花守墓铸铁弯臂提灯柱（withLight: false，零新增 PointLight）
  const clueLanternPost = H.createCarvedLanternPost(tracker, {
    height: 2.68,
    style: 'curved',
    color: 0xffcf7a,
    ironColor: 0x161c26,
    goldTrim: false,
    withLight: false,
    withShadow: true,
    scale: 1.0,
  });
  clueLanternPost.position.set(-0.84, 0, -0.22);
  clueLanternPost.rotation.y = -0.35;
  clueGroup.add(clueLanternPost);

  const cluePoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffcf7a,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const cluePool = new THREE.Mesh(poolGeo, cluePoolMat);
  cluePool.position.set(-0.18, 0.015, -0.02);
  clueGroup.add(cluePool);
  carvedLanterns.push({ post: clueLanternPost, poolMat: cluePoolMat, phase: 0.5, tag: 'clue' });

  // 为灯柱玻璃罩注入暖琥珀/月蓝径向芯光纹理，避免纯白裁剪过曝
  const sharedWarmGlassTex = createPropsLanternGlassTex(THREE, tracker, true);
  const sharedCoolGlassTex = createPropsLanternGlassTex(THREE, tracker, false);
  function softenLanternPostGlass(postObj, isWarm = true) {
    if (!postObj || typeof postObj.traverse !== 'function') return;
    const gTex = isWarm ? sharedWarmGlassTex : sharedCoolGlassTex;
    postObj.traverse((ch) => {
      if (!ch || !ch.isMesh || !ch.material || !ch.material.transparent) return;
      if (ch.material.isMeshStandardMaterial && ch.material.emissiveIntensity > 0.5) {
        if (gTex) {
          ch.material.map = gTex;
          ch.material.emissiveMap = gTex;
        }
        ch.material.color.setHex(isWarm ? 0xf6cf94 : 0xc8e4ff);
        ch.material.emissiveIntensity = 0.88;
        ch.material.needsUpdate = true;
      }
    });
  }
  softenLanternPostGlass(clueLanternPost, true);

  // 2. 精雕倒角石灰岩层砌书卷祭台方墩（五级无缝严丝合缝嵌接 + 雪瓷顶板平直洁净，顶面精确齐平 y=0.750）
  const plinthGroup = new THREE.Group();
  plinthGroup.name = 'clue_book_stone_altar';
  plinthGroup.position.set(0.32, 0, 0.06);
  plinthGroup.rotation.y = 0.06;
  plinthGroup.add(H.createContactShadowDecal(tracker, { w: 1.32, d: 1.10, opacity: 0.46, shape: 'rect' }));

  const altarCapMarbleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef4fc,
    emissive: new THREE.Color(0x1f304a),
    emissiveIntensity: 0.14,
    bumpMap: bumpAshlar,
    bumpScale: 0.008,
    roughnessMap: roughAshlar,
    roughness: 0.48,
    metalness: 0.02,
    clearcoat: 0.16,
    clearcoatRoughness: 0.42,
  }));

  const plinthFooting = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 1.08, 0.11, 0.90, 0.022), mossStoneMat);
  plinthFooting.position.y = 0.055;
  plinthFooting.receiveShadow = true;

  const plinthMolding = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.96, 0.10, 0.78, 0.020), weatheredStoneMat);
  plinthMolding.position.y = 0.155;
  plinthMolding.receiveShadow = true;

  const plinthShaft = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.82, 0.36, 0.66, 0.022), weatheredStoneMat);
  plinthShaft.position.y = 0.38;
  plinthShaft.castShadow = true;
  plinthShaft.receiveShadow = true;

  // 四面内嵌阴槽雕板 + 四角车削小附柱（Corner Colonnettes，消除平直石墩方柱感）
  const sideRecessFB = createChamferedPlinthBlock(THREE, tracker, 0.50, 0.22, 0.032, 0.008);
  const sideRecessLR = createChamferedPlinthBlock(THREE, tracker, 0.032, 0.22, 0.36, 0.008);
  [-0.324, 0.324].forEach((rz) => {
    const pan = new THREE.Mesh(sideRecessFB, mossStoneMat);
    pan.position.set(0, 0.38, rz);
    pan.receiveShadow = true;
    plinthGroup.add(pan);
  });
  [-0.404, 0.404].forEach((rx) => {
    const pan = new THREE.Mesh(sideRecessLR, mossStoneMat);
    pan.position.set(rx, 0.38, 0);
    pan.receiveShadow = true;
    plinthGroup.add(pan);
  });
  const cornerColGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.34, 8));
  const cornerColCapGeo = createChamferedPlinthBlock(THREE, tracker, 0.088, 0.042, 0.088, 0.009);
  [[-0.39, -0.31], [0.39, -0.31], [-0.39, 0.31], [0.39, 0.31]].forEach(([cx, cz]) => {
    const cc = new THREE.Mesh(cornerColGeo, altarCapMarbleMat);
    cc.position.set(cx, 0.38, cz);
    const cCap = new THREE.Mesh(cornerColCapGeo, altarCapMarbleMat);
    cCap.position.set(cx, 0.54, cz);
    plinthGroup.add(cc, cCap);
  });

  // 颈部过渡线脚：高度 0.085m 居于 y=0.595（y∈[0.5525,0.6375]），无缝嵌接墩身与雪瓷顶板底部（彻底消除 1cm 悬空黑缝与暗青突块！）
  const plinthNeck = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.92, 0.085, 0.76, 0.018), weatheredStoneMat);
  plinthNeck.position.y = 0.595;
  plinthNeck.castShadow = true;
  plinthNeck.receiveShadow = true;

  const plinthCap = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 1.08, 0.12, 0.88, 0.022), altarCapMarbleMat);
  plinthCap.name = 'clue_altar_top_slab';
  plinthCap.position.y = 0.690;
  plinthCap.castShadow = true;
  plinthCap.receiveShadow = true;

  plinthGroup.add(plinthFooting, plinthMolding, plinthShaft, plinthNeck, plinthCap);

  // 墩上潮湿墓园名册簿与旧书堆（略向后移留出明亮左前角供雪瓷白玫瑰/白百合献花，平放稳妥零斜插）
  const clueBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.66,
    seed: 29,
    withShadow: false,
  });
  clueBooks.position.set(-0.28, 0.752, -0.18);
  clueBooks.rotation.y = 0.10;
  plinthGroup.add(clueBooks);

  // 墩上贴地古铜守墓提灯
  const clueCopperLantern = buildHandCopperLantern(THREE, tracker, agedCopperMat, ironMat, 0xffcc70);
  clueCopperLantern.group.position.set(0.32, 0.752, -0.20);
  clueCopperLantern.group.rotation.y = -0.36;
  plinthGroup.add(clueCopperLantern.group);
  handLanterns.push({ ...clueCopperLantern, phase: 1.2, tag: 'clue' });

  // 墩前右角沾泥的暗红漆封残函（带立体朱红火漆印，收束于台面边界内侧，绝不切触前立面）
  const letterGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.30, 4, 4));
  letterGeo.rotateX(-Math.PI * 0.5);
  const lPos = letterGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const px = lPos.getX(i);
    const pz = lPos.getZ(i);
    lPos.setY(i, (px * px + pz * pz) * 0.24);
  }
  lPos.needsUpdate = true;
  letterGeo.computeVertexNormals();
  const muddyLetterTex = createMuddyLetterTex(THREE, tracker, H);
  const letterMesh = new THREE.Mesh(
    letterGeo,
    tracker.mat(new THREE.MeshStandardMaterial({ map: muddyLetterTex, roughness: 0.82, side: THREE.DoubleSide }))
  );
  letterMesh.position.set(0.26, 0.756, 0.16);
  letterMesh.rotation.y = -0.18;
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.011, 10)), waxSealMat);
  waxSeal.position.set(0.30, 0.765, 0.22);
  plinthGroup.add(letterMesh, waxSeal);

  // 压在残函内侧一角的精致遗落寒鸦羽（优雅缩尺贴合信纸，绝不越界悬凸形成斜插黑片）
  const featherTex = createCrowFeatherTex(THREE, tracker);
  const featherGeo = tracker.geo(new THREE.PlaneGeometry(0.085, 0.20, 2, 5));
  featherGeo.rotateX(-Math.PI * 0.5);
  const fPos = featherGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const pz = fPos.getZ(i);
    fPos.setY(i, Math.sin((pz + 0.10) / 0.20 * Math.PI) * 0.011);
  }
  fPos.needsUpdate = true;
  featherGeo.computeVertexNormals();
  const crowFeather = new THREE.Mesh(
    featherGeo,
    tracker.mat(new THREE.MeshStandardMaterial({
      map: featherTex,
      transparent: true,
      alphaTest: 0.28,
      roughness: 0.44,
      metalness: 0.22,
      side: THREE.DoubleSide,
    }))
  );
  crowFeather.position.set(0.24, 0.766, 0.12);
  crowFeather.rotation.y = 0.42;
  plinthGroup.add(crowFeather);

  // 书卷石祭台顶面左前敞亮空角（y = 0.752）：饱满多层 3D 立体雪瓷白玫瑰 + 霜雪白百合献花（含弯曲绿叶、蓝银丝带与台面接触暗影）
  const altarRibbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f95c8,
    emissive: new THREE.Color(0x28436e),
    emissiveIntensity: 0.20,
    roughness: 0.52,
    metalness: 0.10,
    side: THREE.DoubleSide,
  }));
  const clueBouquet = new THREE.Group();
  clueBouquet.name = 'clue_altar_sculpted_white_bouquet';
  clueBouquet.position.set(-0.20, 0.752, 0.24);
  clueBouquet.rotation.y = 0.26;

  const clueBqShadow = H.createContactShadowDecal(tracker, {
    w: 0.48,
    d: 0.34,
    opacity: 0.40,
    y: 0.003,
    shape: 'oval',
    color: 0x0e182c,
  });
  clueBouquet.add(clueBqShadow);

  const clueKnot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.010, 6, 14)), altarRibbonMat);
  clueKnot.rotation.x = Math.PI * 0.46;
  clueKnot.position.set(0.0, 0.044, 0.072);
  clueBouquet.add(clueKnot);

  // 两条自然飘垂的立体丝带尾端
  const ribbonTailGeo = createPropsCurvedPetalGeo(THREE, tracker, { width: 0.026, length: 0.11, cupDepth: 0.010, tipCurl: 0.020 });
  [-1, 1].forEach((side) => {
    const tail = new THREE.Mesh(ribbonTailGeo, altarRibbonMat);
    tail.position.set(side * 0.022, 0.034, 0.078);
    tail.rotation.set(1.26, side * 0.42, side * 0.18);
    clueBouquet.add(tail);
  });

  // 8 片立体弯曲绿叶托座（紧贴台面稳稳承托白花束）
  for (let i = 0; i < 8; i++) {
    const a = -1.18 + (i / 7) * 2.36;
    const lf = new THREE.Mesh(altarLeafGeo, altarLeafMat);
    lf.position.set(Math.sin(a) * 0.036, 0.024 + (i % 2) * 0.010, 0.032);
    lf.rotation.set(-1.12 - (i % 3) * 0.07, a * 0.84, (i % 2 === 0 ? 1 : -1) * 0.14);
    lf.scale.setScalar(0.84);
    clueBouquet.add(lf);
  }

  const clueBlooms = [
    { kind: 'rose', x: -0.092, y: 0.088, z: 0.012, rx: 0.62, ry: -0.32, s: 0.96 },
    { kind: 'rose', x: 0.006, y: 0.106, z: -0.012, rx: 0.50, ry: 0.04, s: 1.06 },
    { kind: 'rose', x: 0.098, y: 0.086, z: 0.016, rx: 0.64, ry: 0.34, s: 0.94 },
    { kind: 'rose', x: -0.042, y: 0.072, z: 0.056, rx: 0.78, ry: -0.18, s: 0.86 },
    { kind: 'lily', x: -0.128, y: 0.118, z: -0.044, rx: 0.44, ry: -0.46, s: 0.88, blue: false },
    { kind: 'lily', x: 0.002, y: 0.142, z: -0.064, rx: 0.32, ry: 0.02, s: 0.98, blue: false },
    { kind: 'lily', x: 0.122, y: 0.115, z: -0.040, rx: 0.46, ry: 0.44, s: 0.88, blue: false },
    { kind: 'lily', x: 0.054, y: 0.078, z: 0.052, rx: 0.74, ry: 0.22, s: 0.72, blue: true },
  ];
  clueBlooms.forEach((cb) => {
    const stem = new THREE.Mesh(altarStemGeo, stemMat);
    stem.position.set(cb.x * 0.44, Math.max(0.048, cb.y * 0.54), (cb.z + 0.085) * 0.5);
    stem.rotation.set(1.18, 0, -cb.x * 1.45);
    clueBouquet.add(stem);

    const head = cb.kind === 'rose' ? buildRoseHead(cb.s) : buildLilyHead(cb.s, cb.blue);
    head.position.set(cb.x, cb.y, cb.z);
    head.rotation.set(cb.rx, cb.ry, 0);
    clueBouquet.add(head);
  });
  clueBouquet.scale.setScalar(0.88);
  plinthGroup.add(clueBouquet);

  clueGroup.add(plinthGroup);

  /* ==========================================================================
   * 【三】R5 英雄级物品景 3：古引水渠石雕水标 + 苔石弧腿长椅与守墓提灯名册角
   * ========================================================================== */

  // 3A. 嵌壁式古引水渠石雕水位标尺（平整嵌入东渠内侧石壁 (-5.00, -0.62, -3.55) 面向西岸与开场机位，远离桥栏！）
  const gaugeGroup = new THREE.Group();
  gaugeGroup.name = 'graveyard_aqueduct_water_gauge';
  gaugeGroup.position.set(-5.00, -0.62, -3.55);
  group.add(gaugeGroup);

  // 嵌壁石框背板 + 左右倒角附壁壁柱 + 衔入压顶石的石质门楣与锻铁卡箍
  const gaugeBack = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.10, 1.38, 0.52, 0.016), mossStoneMat);
  gaugeBack.position.set(0.02, 0.69, 0);
  const gaugePilasterGeo = createChamferedPlinthBlock(THREE, tracker, 0.13, 1.34, 0.09, 0.014);
  [-0.23, 0.23].forEach((pz) => {
    const pil = new THREE.Mesh(gaugePilasterGeo, weatheredStoneMat);
    pil.position.set(-0.02, 0.68, pz);
    gaugeGroup.add(pil);
  });
  const gaugeLintel = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.18, 0.12, 0.62, 0.02), snowMarbleMat);
  gaugeLintel.position.set(-0.02, 1.40, 0);
  const gaugeCorbel = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 0.16, 0.10, 0.56, 0.018), mossStoneMat);
  gaugeCorbel.position.set(-0.02, 0.04, 0);
  const ironClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.036, 0.54)), ironMat);
  ironClamp.position.set(-0.035, 1.24, 0);

  const gaugeTex = createWaterGaugeTex(THREE, tracker);
  const gaugeFaceMat = tracker.mat(new THREE.MeshStandardMaterial({ map: gaugeTex, roughness: 0.72, metalness: 0.05 }));
  const gaugeFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.36, 1.22)), gaugeFaceMat);
  gaugeFace.rotation.y = -Math.PI * 0.5;
  gaugeFace.position.set(-0.042, 0.69, 0);
  gaugeGroup.add(gaugeBack, gaugeLintel, gaugeCorbel, ironClamp, gaugeFace);

  // 水位石标旁东岸弯臂守墓灯柱（(-3.62, 0, -2.62)，撤出 walkBounds，阴影与光晕西缘严格 >= -4.16 不悬空于水渠上空）
  const gaugeLantern = H.createCarvedLanternPost(tracker, {
    height: 2.75,
    style: 'curved',
    color: 0xaad4ff,
    ironColor: 0x161c26,
    goldTrim: false,
    withLight: false,
    withShadow: true,
    scale: 1.0,
  });
  gaugeLantern.position.set(-3.62, 0, -2.78);
  gaugeLantern.rotation.y = Math.PI;
  softenLanternPostGlass(gaugeLantern, false);
  group.add(gaugeLantern);

  const gaugePoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  // 缩小半径至 0.68m 并东移至 x=-3.48 → 西缘 -4.16 > -4.20（彻底消灭 0.44m 悬空于水渠沟槽上空）
  const gaugePool = new THREE.Mesh(compactPoolGeo, gaugePoolMat);
  gaugePool.position.set(-3.48, 0.016, -2.78);
  group.add(gaugePool);
  carvedLanterns.push({ post: gaugeLantern, poolMat: gaugePoolMat, phase: 2.4, tag: 'keeper' });

  // 3B. 精雕苔石弧腿长椅 + 微颤守墓古铜提灯与翻开巡夜名册（东移至 (3.85, 0, 3.24) 与西侧立灯柱彻底拉开 >= 0.48m 净空，且远离南围栏 3.62！）
  const benchCorner = new THREE.Group();
  benchCorner.name = 'graveyard_moss_bench_corner';
  benchCorner.position.set(3.85, 0, 3.24);
  benchCorner.rotation.y = Math.PI;
  group.add(benchCorner);

  benchCorner.add(H.createContactShadowDecal(tracker, { w: 1.84, d: 0.64, opacity: 0.46, shape: 'rect' }));

  // 定制 ExtrudeGeometry 哥特涡卷雕花苔石椅腿（左右对称）
  const legShape = new THREE.Shape();
  legShape.moveTo(-0.24, 0);
  legShape.lineTo(0.24, 0);
  legShape.lineTo(0.20, 0.12);
  legShape.quadraticCurveTo(0.13, 0.26, 0.22, 0.44);
  legShape.lineTo(-0.22, 0.44);
  legShape.quadraticCurveTo(-0.13, 0.26, -0.20, 0.12);
  legShape.closePath();

  const legGeo = tracker.geo(new THREE.ExtrudeGeometry(legShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  legGeo.translate(0, 0, -0.07);
  legGeo.rotateY(Math.PI * 0.5);
  [-0.56, 0.56].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, mossStoneMat);
    leg.position.set(lx, 0, 0);
    leg.castShadow = true;
    benchCorner.add(leg);
  });

  // 倒角风化白石座板 + 雕花裙边线脚（彻底淘汰裸 BoxGeometry，Z 占用 [2.98, 3.50]，零碰南围栏 3.62）
  const seatSlab = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 1.56, 0.12, 0.52, 0.022), snowMarbleMat);
  seatSlab.position.set(0, 0.50, 0);
  seatSlab.castShadow = true;
  seatSlab.receiveShadow = true;
  const seatMold = new THREE.Mesh(createChamferedPlinthBlock(THREE, tracker, 1.46, 0.055, 0.44, 0.014), weatheredStoneMat);
  seatMold.position.set(0, 0.42, 0);
  benchCorner.add(seatSlab, seatMold);

  // 长椅一端：微颤守墓古铜提灯 + 翻开的潮湿守墓巡夜名册簿
  const keeperCopperLantern = buildHandCopperLantern(THREE, tracker, agedCopperMat, ironMat, 0xffd280);
  keeperCopperLantern.group.position.set(0.50, 0.562, 0.03);
  keeperCopperLantern.group.rotation.y = 0.35;
  benchCorner.add(keeperCopperLantern.group);
  handLanterns.push({ ...keeperCopperLantern, phase: 3.1, tag: 'keeper' });

  const ledgerCover = new THREE.Mesh(
    createChamferedPlinthBlock(THREE, tracker, 0.44, 0.024, 0.31, 0.005),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d2d44, roughness: 0.68 }))
  );
  ledgerCover.position.set(-0.06, 0.572, 0.02);
  ledgerCover.rotation.y = -0.14;
  const ledgerTex = createNightLedgerTex(THREE, tracker, H);
  const ledgerPages = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.41, 0.28)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: ledgerTex, roughness: 0.80 }))
  );
  ledgerPages.rotation.x = -Math.PI * 0.5;
  ledgerPages.rotation.z = 0.14;
  ledgerPages.position.set(-0.06, 0.586, 0.02);
  benchCorner.add(ledgerCover, ledgerPages);

  // 长椅西侧墓园西南围栏角立式守墓铸铁提灯柱（(2.30, 0, 3.26)，scale 0.88，与东侧长椅中心距 1.55m、真实净空 >= 0.48m 零穿模！）
  const keeperLanternPost = H.createCarvedLanternPost(tracker, {
    height: 2.48,
    style: 'standing',
    color: 0xffd282,
    ironColor: 0x161c26,
    goldTrim: false,
    withLight: false,
    withShadow: true,
    scale: 0.88,
  });
  keeperLanternPost.position.set(2.30, 0, 3.26);
  softenLanternPostGlass(keeperLanternPost, true);
  group.add(keeperLanternPost);

  const keeperPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xffd282,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const keeperPool = new THREE.Mesh(compactPoolGeo, keeperPoolMat);
  keeperPool.position.set(2.62, 0.015, 3.24);
  group.add(keeperPool);
  carvedLanterns.push({ post: keeperLanternPost, poolMat: keeperPoolMat, phase: 4.2, tag: 'keeper' });

  /* ==========================================================================
   * 【四】R6 次级微细节：贴地饱满冷月灌木（叶冠下沉 + 贴地立体叶裙填实根腔 + 冷月柔和受光，彻底告别浮空黑伞盖与穿围栏）
   * ========================================================================== */
  const bushSkirtLeafGeo = createPropsCurvedPetalGeo(THREE, tracker, { width: 0.22, length: 0.42, cupDepth: 0.048, tipCurl: 0.036 });
  const bushMoundGeo = tracker.geo(new THREE.SphereGeometry(0.46, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55));
  bushMoundGeo.scale(1.18, 0.40, 1.0);
  const bushMoundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x335356,
    emissive: new THREE.Color(0x18303e),
    emissiveIntensity: 0.18,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const bushSkirtMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b747a,
    emissive: new THREE.Color(0x254458),
    emissiveIntensity: 0.24,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));

  [
    // 严格远离铁艺围栏 (z=-3.35, z=3.85, x=1.6)、新石棺/墓碑基座与前景残拱柱 (>= 0.85m 净空)
    { x: 6.40, z: -6.65, variant: 'bush', style: 'snowPine', w: 0.94, h: 0.76, d: 0.74, col: 0x628898, seed: 501 },
    { x: 2.10, z: -4.75, variant: 'bush', style: 'ivy', w: 0.94, h: 0.74, d: 0.74, col: 0x567c7a, seed: 502 },
    { x: 3.25, z: 4.88, variant: 'bush', style: 'snowPine', w: 0.98, h: 0.72, d: 0.68, col: 0x5d8294, seed: 503 },
    { x: -17.55, z: -3.72, variant: 'bush', style: 'ivy', w: 1.04, h: 0.80, d: 0.84, col: 0x54787a, seed: 504 },
    { x: 14.75, z: 4.92, variant: 'bush', style: 'ivy', w: 0.96, h: 0.68, d: 0.68, col: 0x5b8286, seed: 505 },
  ].forEach((fg) => {
    const shrubGrp = new THREE.Group();
    shrubGrp.name = `props_grounded_shrub_${fg.seed}`;
    shrubGrp.position.set(fg.x, 0, fg.z);

    // 贴地苔藓微丘底座 + 10 片贴地弯曲立体宽叶裙，彻底填实底部空腔（零浮空黑伞盖！）
    const mound = new THREE.Mesh(bushMoundGeo, bushMoundMat);
    mound.position.y = -0.02;
    mound.scale.set(fg.w * 0.92, fg.h * 0.85, fg.d * 0.92);
    mound.receiveShadow = true;
    shrubGrp.add(mound);

    for (let li = 0; li < 10; li++) {
      const a = (li / 10) * Math.PI * 2 + fg.seed * 0.41;
      const rad = 0.24 + (li % 2) * 0.14;
      const lf = new THREE.Mesh(bushSkirtLeafGeo, bushSkirtMat);
      lf.position.set(Math.cos(a) * rad * fg.w, 0.012 + (li % 2) * 0.04, Math.sin(a) * rad * fg.d);
      lf.rotation.order = 'YXZ';
      lf.rotation.y = -a + Math.PI * 0.5;
      lf.rotation.x = li % 2 === 0 ? 0.62 : 0.94;
      shrubGrp.add(lf);
    }

    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: fg.variant,
      style: fg.style,
      width: fg.w,
      height: fg.h,
      depth: fg.d,
      layers: 6,
      color: fg.col,
      swayAmp: 0.036,
      seed: fg.seed,
      withShadow: true,
    });
    // 叶冠下沉稳贴地面 y = -0.09 并叠加柔和冷月受光边
    cl.position.y = -0.09;
    if (typeof cl.traverse === 'function') {
      cl.traverse((ch) => {
        if (ch && ch.isMesh && ch.material && ch.material.isMeshStandardMaterial) {
          ch.material.emissive = new THREE.Color(0x223e54);
          ch.material.emissiveIntensity = 0.22;
          ch.material.alphaTest = 0.34;
          ch.material.needsUpdate = true;
        }
      });
    }
    shrubGrp.add(cl);
    group.add(shrubGrp);
    foliageItems.push(cl);
  });

  // 地面自然散落：严格避开石台基座的微量贴地落瓣、细小低饱和枯叶、青苔、碎石、线索残页
  const coldPetalHexes = [0xf4f8fe, 0xe2eefc, 0xd4e5f8, 0xc4d4e6];
  const tmpColor = new THREE.Color();

  const scatterSpecs = [
    { x: 4.55, z: -1.62, recolorColdPetals: true, opts: { type: 'petals', count: 14, radius: 0.62, scale: 0.54, seed: 601 } },
    { x: 13.80, z: -0.92, recolorColdPetals: true, opts: { type: 'petals', count: 14, radius: 0.68, scale: 0.54, seed: 602 } },
    { x: -14.2, z: 0.35, opts: { type: 'leaves', count: 16, width: 5.4, depth: 1.8, scale: 0.46, color: 0x4b535e, seed: 603 } },
    { x: 3.4, z: -0.95, opts: { type: 'leaves', count: 14, width: 4.8, depth: 1.5, scale: 0.44, color: 0x48505b, seed: 604 } },
    { x: 9.8, z: -1.85, opts: { type: 'moss', count: 16, width: 6.2, depth: 1.2, scale: 0.84, color: 0x2a4e46, seed: 605 } },
    { x: -3.35, z: -2.55, opts: { type: 'moss', count: 10, width: 1.20, depth: 1.20, scale: 0.78, color: 0x264840, seed: 606 } },
    { x: -15.5, z: 2.25, opts: { type: 'pebbles', count: 24, width: 7.0, depth: 0.7, scale: 0.78, color: 0x5c697d, seed: 607 } },
    { x: 5.8, z: 2.35, opts: { type: 'pebbles', count: 28, width: 15.2, depth: 0.70, scale: 0.76, color: 0x637185, seed: 608 } },
    { x: -14.55, z: -3.15, dampPapers: true, opts: { type: 'papers', count: 5, radius: 0.78, scale: 0.76, color: 0x475569, y: 0.024, seed: 609 } },
  ];

  const dampPaperHexes = [0x8c8575, 0x7e7869, 0x948c7a, 0x767063, 0x867f70];
  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    if (sc.recolorColdPetals && cluster.mesh && cluster.mesh.instanceColor) {
      for (let i = 0; i < cluster.mesh.count; i++) {
        tmpColor.setHex(coldPetalHexes[i % coldPetalHexes.length]);
        cluster.mesh.setColorAt(i, tmpColor);
      }
      cluster.mesh.instanceColor.needsUpdate = true;
    }
    if (sc.dampPapers && cluster.mesh) {
      if (cluster.mesh.material) {
        cluster.mesh.material.color.setHex(0x8c8575);
        cluster.mesh.material.roughness = 0.94;
        cluster.mesh.material.needsUpdate = true;
      }
      if (cluster.mesh.instanceColor) {
        for (let i = 0; i < cluster.mesh.count; i++) {
          tmpColor.setHex(dampPaperHexes[i % dampPaperHexes.length]);
          cluster.mesh.setColorAt(i, tmpColor);
        }
        cluster.mesh.instanceColor.needsUpdate = true;
      }
    }
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【五】R8 3 处原著悬疑静谧质感 [E] 微交互（零 AI 模板腔，严格避开既有交互/出口/NPC，零重叠半径）
   *   1. graveyard_lily_memorial      @ (4.55, -1.75)  r = 1.45
   *   2. graveyard_crow_feather_clue  @ (-14.85, -1.75) r = 1.45
   *   3. graveyard_keeper_lantern     @ (3.25, 2.25)   r = 1.45
   * ========================================================================== */
  const fxState = {
    memorialTimer: 0,
    memorialTotal: 4.0,
    memorialIdx: 0,

    clueTimer: 0,
    clueTotal: 4.2,
    clueIdx: 0,

    keeperTimer: 0,
    keeperTotal: 4.0,
    keeperIdx: 0,
  };

  const memorialLines = [
    '碑前那束白百合的茎口还渗着清水，麻绳系法是公爵府花房惯用的双扣。……奇怪，今夜并未安排祭扫，是谁赶在大雾起前走过这里？',
    '三支白蜡的蜡泪顺着雪瓷石案凝出半寸长，烛芯余温未散。碑铭刻着维斯特利亚家的旧训：「守夜者不眠于暗影」。',
    '冷风拂过风铃草花瓣，石瓮边缘沾着一点极细的河沙——与西林引水渠岸边新砌的垫石同出一处。',
  ];

  const clueLines = [
    '石墩上的残函火漆已经裂开，边缘溅着几粒偏白的石灰湿泥。可西林道的泥土分明发黑，这封信是在别处落过地，才被人顺手丢在渠边的。',
    '压在残函一角的寒鸦尾羽根部整齐平滑，像是惊飞时擦过利刃削断的。昨夜林间若是单纯的野兽袭人，可不会留下这么利落的切口。',
    '潮湿名册簿的铜书签停在雨停前的那一页，字迹被夜露洇开了半寸。你轻轻合上书角——有些答案，不必急着在侍卫眼皮底下说破。',
  ];

  const keeperLines = [
    '苔石长椅上的守墓提灯还剩半截灯油，铜罩发凉，火苗却被刻意拨得很小，恰好只够照清脚下两步石板。',
    '翻开防潮皮面的巡夜名册：二十二时记着「大雾封渠」，零时一刻记着「寒鸦惊起」，中间整整七十五分钟留着一片刺眼的空白。',
    '借着微光望向引水渠东壁的水位石标，水渍高过刻度「II」半掌——昨夜雨势停得比镇上人以为的更早，留给某人从容行事的时间也更长。',
  ];

  function addInteractMarker(x, z, color, tag) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.60, isPortal: false });
    mk.group.position.set(x, 0, z);
    let ringMesh = null;
    if (mk && mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMesh = ch;
          ch.material.uniforms.uOpacity.value = 0;
        }
      }
      mk.group.visible = false;
    }
    group.add(mk.group);
    interactMarkers.push({ mk, x, z, tag, ringMesh });
  }
  addInteractMarker(4.55, -1.75, 0xe0f2fe, 'memorial');
  addInteractMarker(-14.85, -1.75, 0x93c5fd, 'clue');
  addInteractMarker(3.25, 2.25, 0xfde68a, 'keeper');

  const interactables = [
    {
      id: 'graveyard_lily_memorial',
      label: '白色石碑前的百合花束',
      prompt: '按 [E] 俯身端详白石碑前的百合花束与未燃尽的白蜡',
      x: 4.55,
      z: -1.75,
      radius: 1.45,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.memorialTimer = fxState.memorialTotal;
        if (typeof playSfx === 'function') playSfx('chime');
        scheduleEvent(0.24, () => {
          if (typeof playSfx === 'function') playSfx('crystal');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xe0f2fe, intensity: 3.4, x: 4.55, y: 1.8, z: -2.76 });
        }
        const msg = memorialLines[fxState.memorialIdx % memorialLines.length];
        fxState.memorialIdx++;
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
    {
      id: 'graveyard_crow_feather_clue',
      label: '引水渠墩旁的寒鸦羽与湿泥线索',
      prompt: '按 [E] 检视石墩上的沾泥漆封残函与漆黑寒鸦羽',
      x: -14.85,
      z: -1.75,
      radius: 1.45,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.clueTimer = fxState.clueTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        scheduleEvent(0.26, () => {
          if (typeof playSfx === 'function') playSfx('crystal');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.8, x: -14.65, y: 1.5, z: -3.92 });
        }
        const msg = clueLines[fxState.clueIdx % clueLines.length];
        fxState.clueIdx++;
        if (typeof notify === 'function') notify(msg, 5000);
      },
    },
    {
      id: 'graveyard_keeper_lantern',
      label: '微颤的守墓提灯与巡夜名册',
      prompt: '按 [E] 借守墓提灯微光 · 翻阅潮湿的墓园巡夜名册',
      x: 3.25,
      z: 2.25,
      radius: 1.45,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.keeperTimer = fxState.keeperTotal;
        if (typeof playSfx === 'function') playSfx('paper');
        scheduleEvent(0.22, () => {
          if (typeof playSfx === 'function') playSfx('bell');
        });
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 3.35, y: 1.6, z: 3.32 });
        }
        const msg = keeperLines[fxState.keeperIdx % keeperLines.length];
        fxState.keeperIdx++;
        if (typeof notify === 'function') notify(msg, 4900);
      },
    },
  ];

  /* ==========================================================================
   * 【六】每帧动态更新 update(dt, elapsed, env)（零每帧 GC）与完整释放 dispose()
   * ========================================================================== */
  const flutterEnvScratch = { windStrength: 0.3 };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const safeEnv = env || {};
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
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

    // 2. 三处微交互高亮衰减
    let memorialBoost = 0;
    if (fxState.memorialTimer > 0) {
      fxState.memorialTimer = Math.max(0, fxState.memorialTimer - safeDt);
      memorialBoost = Math.sin((1 - fxState.memorialTimer / fxState.memorialTotal) * Math.PI);
    }
    let clueBoost = 0;
    if (fxState.clueTimer > 0) {
      fxState.clueTimer = Math.max(0, fxState.clueTimer - safeDt);
      clueBoost = Math.sin((1 - fxState.clueTimer / fxState.clueTotal) * Math.PI);
    }
    let keeperBoost = 0;
    if (fxState.keeperTimer > 0) {
      fxState.keeperTimer = Math.max(0, fxState.keeperTimer - safeDt);
      keeperBoost = Math.sin((1 - fxState.keeperTimer / fxState.keeperTotal) * Math.PI);
    }

    // 3. 守墓铸铁灯柱与地面反光光晕呼吸（柔和克制上限，杜绝石板死白过曝斑块）
    const nightWarm = 0.32 + dusk * 0.65 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const boost = cl.tag === 'clue' ? clueBoost : cl.tag === 'keeper' ? keeperBoost : 0;
      cl.post.setForcedOn(boost > 0.10);
      cl.post.update(elapsed, safeEnv);
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(0.22, (0.05 + nightWarm * 0.06 + rain * 0.05 + boost * 0.12) * breath);
    }

    // 4. 古铜手提守墓提灯与纪念碑白蜡烛火摇曳（柔琥珀芯光，杜绝过曝纯白）
    for (let i = 0; i < handLanterns.length; i++) {
      const hl = handLanterns[i];
      const boost = hl.tag === 'clue' ? clueBoost : keeperBoost;
      const flick = 0.92 + 0.08 * Math.sin(elapsed * 7.8 + hl.phase) + 0.04 * Math.cos(elapsed * 13.5 + hl.phase);
      hl.flame.scale.set(0.94 + 0.06 * flick, (0.86 + 0.24 * flick) * (1.0 + boost * 0.35), 0.94 + 0.06 * flick);
      hl.glassMat.emissiveIntensity = Math.min(1.16, (0.56 + nightWarm * 0.40 + boost * 0.42) * flick);
    }

    for (let i = 0; i < candleFlames.length; i++) {
      const cf = candleFlames[i];
      const fl = 0.88 + 0.18 * Math.sin(elapsed * 9.2 + cf.phase) + 0.06 * Math.sin(elapsed * 15.1 + cf.phase);
      cf.mesh.scale.set(0.95, fl * (1.0 + memorialBoost * 0.35), 0.95);
    }
    memorialPoolMat.opacity = Math.min(
      0.20,
      (0.06 + nightWarm * 0.05 + memorialBoost * 0.12) * (0.92 + 0.08 * Math.sin(elapsed * 5.2))
    );

    // 5. 名册书签微动、灌丛与花束微风轻摆、散落叶片呼吸（零每帧对象分配）
    clueBooks.update(elapsed);
    bouquet.rotation.y = Math.sin(elapsed * 1.15) * (0.015 + wind * 0.02 + memorialBoost * 0.04);
    crowFeather.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.2)) * (0.015 + wind * 0.04 + clueBoost * 0.06);

    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }

    flutterEnvScratch.windStrength = (memorialBoost > 0.05 || clueBoost > 0.05 || keeperBoost > 0.05)
      ? Math.max(wind, 0.52)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnvScratch);
    }

    // 6. 微交互地面圆环默认彻底隐藏（visible = false 且 uOpacity = 0，仅 [E] 主动触发时柔和显影）
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const activeBoost = im.tag === 'memorial' ? memorialBoost : im.tag === 'clue' ? clueBoost : keeperBoost;
      im.mk.group.visible = activeBoost > 0.02;
      if (im.mk.group.visible) {
        im.mk.update(elapsed);
        if (im.ringMesh) im.ringMesh.material.uniforms.uOpacity.value *= activeBoost * 0.65;
      } else if (im.ringMesh) {
        im.ringMesh.material.uniforms.uOpacity.value = 0;
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    handLanterns.length = 0;
    candleFlames.length = 0;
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
