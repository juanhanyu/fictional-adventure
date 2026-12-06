/**
 * scenes/beach.js
 * 《转生千金～到了异世界就要悠闲地生活》 Squad 4 旗舰标杆场景
 * 领地海崖 · 海滨别墅与月虹灯塔 (Vesteria Coastal Cliff · Seaside Villa & Moonbow Lighthouse)
 *
 * 五阶段电影级打磨：
 *  1. 精制：无垠镜面月海、层理海蚀悬崖与天然拱门海蚀岩崖群、西/中/东全景海崖长卷与权威出口
 *  2. 再精细化：雪白科林斯海滨别墅露台、温暖浅木白石观贝栈台与白沙贝壳湾、720株金蓝野花草甸与浅橡木栏、右侧黄金位白蓝条纹月虹灯塔、5张自绘专属Canvas纹理
 *  3. 高质量化：雨天石板湿润PBR动态反光、全量昼夜与雷暴响应、自定义GLSL拍岸白沫/压实银白月光海道/银蓝月光轮廓海蚀岩崖/旋转体积光束/月虹海面极光带、6盏PointLight精准控算
 *  4. 创意化：5大高质感微交互（灯塔旋转体积光束3频调频、5枚月虹螺凌空汇入3D星链、崖边凭风唤浪与海鸥俯冲、露台晚宴6风灯级联点亮、双石灯笼祈风花瓣海风）+ 艾丽丝彩蛋
 *  5. 检查：1920×1080 黄金构图精修（开局灯塔与旋转光束壮丽入镜、观贝栈台去黑提暖、海蚀岩崖月光轮廓升级、清退杂乱支架与巨大花瓣）、全资源 tracker 严格托管与释放，node --check 零语法错误
 */

export const SCENE_META = {
  id: 'beach',
  leafType: null,
  walkBounds: { minX: -22.5, maxX: 22.5, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 5.2, dist: 16.2, fov: 40, lookY: 2.9, minX: -16.8, maxX: 16.8 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['海崖灯塔·旋转体积光束调频', '月虹螺贝壳拾遗星链'],
};

/* ============================================================================
 * 确定性伪随机数与专属 Canvas PBR 纹理绘制器（严格仅将自建纹理纳入 tracker）
 * ============================================================================ */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCustomTex(THREE, tracker, canvas, { rx = 1, ry = 1, repeat = true, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if (srgb && 'SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 1. 海崖青翠草甸肌理（苔藓、草叶纤维与细碎花斑） */
function createCliffGrassTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(80411);

  ctx.fillStyle = '#2d5c37';
  ctx.fillRect(0, 0, sz, sz);

  // 柔和苔藓与海风草斑块
  for (let i = 0; i < 160; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 18 + rng() * 54;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const tone = rng();
    if (tone < 0.45) {
      g.addColorStop(0, 'rgba(66, 134, 72, 0.45)');
    } else if (tone < 0.8) {
      g.addColorStop(0, 'rgba(34, 76, 46, 0.45)');
    } else {
      g.addColorStop(0, 'rgba(98, 136, 78, 0.34)');
    }
    g.addColorStop(1, 'rgba(45, 92, 55, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 细密草茎笔触（柔和深浅层次，彻底移除高频白点雪花噪点）
  for (let i = 0; i < 2200; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const len = 5 + rng() * 11;
    const ang = -Math.PI * 0.5 + (rng() - 0.5) * 0.7;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(84, 146, 86, 0.32)' : 'rgba(22, 54, 34, 0.36)';
    ctx.lineWidth = 1.2 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  return finalizeCustomTex(THREE, tracker, c, { rx: 6, ry: 3 });
}

/** 2. 柔滑细腻白金海沙肌理（多尺度柔和微砂与珍珠细沙，彻底告别水泥梳子平行条纹） */
function createShellSandTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(21977);

  ctx.fillStyle = '#ddd2be';
  ctx.fillRect(0, 0, sz, sz);

  // 多尺度柔和细沙明暗云斑（无缝平铺，呈现丝绒般温润自然海沙起伏）
  for (let i = 0; i < 110; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const rx = 38 + rng() * 96;
    const ry = 22 + rng() * 54;
    const light = rng() > 0.48;
    const offsets = [0, -sz, sz];
    for (let oxIdx = 0; oxIdx < offsets.length; oxIdx++) {
      const ox = x + offsets[oxIdx];
      if (ox + rx < 0 || ox - rx > sz) continue;
      ctx.save();
      ctx.translate(ox, y);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      g.addColorStop(0.0, light ? 'rgba(244, 236, 222, 0.24)' : 'rgba(182, 166, 142, 0.20)');
      g.addColorStop(1.0, 'rgba(216, 204, 184, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 极其克制柔淡的非周期自然微风沙弧（极低对比度，杜绝等距梳子痕）
  for (let i = 0; i < 18; i++) {
    const baseY = rng() * sz;
    const amp = 4 + rng() * 9;
    const freq = 1 + Math.floor(rng() * 2);
    const phase = rng() * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(248, 242, 230, 0.11)' : 'rgba(168, 152, 130, 0.09)';
    ctx.lineWidth = 8 + rng() * 10;
    ctx.beginPath();
    for (let x = 0; x <= sz; x += 24) {
      const wy = baseY + Math.sin((x / sz) * Math.PI * 2 * freq + phase) * amp;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // 细腻珠母微砂粒
  for (let i = 0; i < 4800; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const v = rng();
    ctx.fillStyle = v > 0.88
      ? 'rgba(255, 251, 242, 0.36)'
      : v > 0.45
        ? 'rgba(196, 182, 158, 0.24)'
        : 'rgba(148, 136, 118, 0.18)';
    ctx.fillRect(x, y, 1.6, 1.6);
  }

  return finalizeCustomTex(THREE, tracker, c, { rx: 2.2, ry: 1.6 });
}

/** 2b. 有机噪声 Alpha 羽化白沙贝壳湾专属纹理（彻底消除椭圆饼硬切边，与海崖青草自然咬合） */
function createFeatheredSandCoveTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(24917);

  ctx.fillStyle = '#dfd5c3';
  ctx.fillRect(0, 0, sz, sz);

  // 多尺度温润海沙柔和明暗斑块
  for (let i = 0; i < 160; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const rx = 24 + rng() * 68;
    const ry = 16 + rng() * 42;
    const light = rng() > 0.46;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    g.addColorStop(0.0, light ? 'rgba(248, 242, 230, 0.24)' : 'rgba(182, 168, 146, 0.19)');
    g.addColorStop(1.0, 'rgba(218, 208, 190, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 细腻珠母细砂与微小碎贝粒
  for (let i = 0; i < 6200; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const v = rng();
    ctx.fillStyle = v > 0.88
      ? 'rgba(255, 252, 245, 0.36)'
      : v > 0.45
        ? 'rgba(196, 184, 162, 0.24)'
        : 'rgba(150, 140, 122, 0.18)';
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  // 像素级有机非周期径向噪声 Alpha 羽化遮罩（自然蜿蜒海沙岸线，零硬切圆边）
  const img = ctx.getImageData(0, 0, sz, sz);
  const d = img.data;
  const half = sz * 0.5;
  for (let y = 0; y < sz; y++) {
    const ny = (y - half) / half;
    for (let x = 0; x < sz; x++) {
      const nx = (x - half) / half;
      const r = Math.hypot(nx, ny);
      const ang = Math.atan2(ny, nx);
      const edgeNoise =
        0.075 * Math.sin(ang * 3.0 + 0.6) +
        0.055 * Math.cos(ang * 5.0 - 1.3) +
        0.038 * Math.sin(ang * 8.0 + 2.1) +
        0.024 * Math.cos(ang * 13.0 - 0.7) +
        0.032 * Math.sin(nx * 7.5 + ny * 6.2) * Math.cos(nx * 5.1 - ny * 8.3);
      const rEff = r + edgeNoise;
      // 中心 rEff <= 0.62 完全实心（托起潮池与贝壳），0.62..0.95 有机柔羽淡出融入草甸
      let a = 1.0;
      if (rEff >= 0.95) {
        a = 0.0;
      } else if (rEff > 0.62) {
        const t = (rEff - 0.62) / 0.33;
        a = 1.0 - t * t * (3 - 2 * t);
      }
      d[(y * sz + x) * 4 + 3] = Math.max(0, Math.min(255, Math.round(a * 255)));
    }
  }
  ctx.putImageData(img, 0, 0);

  return finalizeCustomTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/** 3. 高对比沉积岩层理 + 深裂隙 AO 海岸玄武岩/灰岩肌理与强 Sobel 法线贴图（彻底取代低对比平涂！） */
function createBasaltCliffTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const hc = createCanvas(sz, sz);
  const hctx = hc.getContext('2d', { willReadFrequently: true });
  const rng = makeRng(55903);

  ctx.fillStyle = '#4c5c74';
  ctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, sz, sz);

  // 1. 高对比斜倾沉积岩层理带与深暗层间缝 AO（自然厚薄起伏、非等距）
  let yCur = 0;
  let bIdx = 0;
  while (yCur < sz) {
    const bandH = 14 + rng() * 34;
    const amp = 4 + rng() * 11;
    const freq = 1 + (bIdx % 3);
    const ph = rng() * Math.PI * 2;
    const lum = 52 + Math.floor(rng() * 88);
    const cool = Math.floor((rng() - 0.35) * 20);
    const r = Math.max(24, Math.min(168, lum - 6));
    const g = Math.max(30, Math.min(176, lum + 6 + Math.floor(cool * 0.25)));
    const b = Math.max(44, Math.min(198, lum + 24 + cool));
    const hv = Math.max(32, Math.min(238, Math.round(55 + rng() * 170)));

    const traceStrata = (tCtx, yTop, hBand) => {
      tCtx.beginPath();
      for (let x = 0; x <= sz; x += 16) {
        const wv = Math.sin((x / sz) * Math.PI * 2 * freq + ph) * amp
          + Math.cos((x / sz) * Math.PI * 4 - ph * 1.3) * (amp * 0.42);
        if (x === 0) tCtx.moveTo(x, yTop + wv);
        else tCtx.lineTo(x, yTop + wv);
      }
      for (let x = sz; x >= 0; x -= 16) {
        const wv = Math.sin((x / sz) * Math.PI * 2 * freq + ph + 0.3) * amp;
        tCtx.lineTo(x, yTop + hBand + wv);
      }
      tCtx.closePath();
    };

    traceStrata(ctx, yCur, bandH + 5);
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fill();
    traceStrata(hctx, yCur, bandH + 5);
    hctx.fillStyle = `rgb(${hv}, ${hv}, ${hv})`;
    hctx.fill();

    // 层理交界深裂隙 AO 与显著高度槽
    ctx.beginPath();
    hctx.beginPath();
    for (let x = 0; x <= sz; x += 12) {
      const wv = Math.sin((x / sz) * Math.PI * 2 * freq + ph) * amp
        + Math.cos((x / sz) * Math.PI * 4 - ph * 1.3) * (amp * 0.42);
      const yy = yCur + wv;
      if (x === 0) {
        ctx.moveTo(x, yy);
        hctx.moveTo(x, yy);
      } else {
        ctx.lineTo(x, yy);
        hctx.lineTo(x, yy);
      }
    }
    ctx.strokeStyle = 'rgba(12, 20, 36, 0.78)';
    ctx.lineWidth = 2.2 + rng() * 2.8;
    ctx.stroke();
    hctx.strokeStyle = 'rgba(14, 14, 14, 0.92)';
    hctx.lineWidth = 3.4 + rng() * 2.8;
    hctx.stroke();

    // 受光上棱浅银蓝矿脊微线
    ctx.strokeStyle = 'rgba(164, 190, 218, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    yCur += bandH;
    bIdx++;
  }

  // 2. 多尺度断层劈裂岩块多边形（强化刀削折面体块明暗与高度差）
  for (let i = 0; i < 68; i++) {
    const cx = rng() * sz;
    const cy = rng() * sz;
    const sides = 4 + Math.floor(rng() * 3);
    const rx = 24 + rng() * 64;
    const ry = 16 + rng() * 44;
    const rot = (rng() - 0.5) * 1.1;
    const pts = [];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const rad = 0.68 + rng() * 0.44;
      const lx = Math.cos(a) * rx * rad;
      const ly = Math.sin(a) * ry * rad;
      pts.push([
        lx * Math.cos(rot) - ly * Math.sin(rot),
        lx * Math.sin(rot) + ly * Math.cos(rot),
      ]);
    }
    const baseTone = 48 + Math.floor(rng() * 78);
    const coolShift = Math.floor((rng() - 0.4) * 16);
    const colStr = `rgba(${baseTone}, ${baseTone + 12 + Math.floor(coolShift * 0.3)}, ${baseTone + 28 + coolShift}, 0.52)`;
    const hv = Math.max(24, Math.min(242, Math.round(44 + rng() * 192)));
    const hStr = `rgba(${hv}, ${hv}, ${hv}, 0.64)`;

    const oxs = [0, cx < 110 ? sz : (cx > sz - 110 ? -sz : null)];
    const oys = [0, cy < 90 ? sz : (cy > sz - 90 ? -sz : null)];
    for (let xi = 0; xi < oxs.length; xi++) {
      const ox = oxs[xi];
      if (ox === null) continue;
      for (let yi = 0; yi < oys.length; yi++) {
        const oy = oys[yi];
        if (oy === null) continue;
        const drawPoly = (targetCtx) => {
          targetCtx.beginPath();
          for (let k = 0; k < pts.length; k++) {
            const px = cx + ox + pts[k][0];
            const py = cy + oy + pts[k][1];
            if (k === 0) targetCtx.moveTo(px, py);
            else targetCtx.lineTo(px, py);
          }
          targetCtx.closePath();
        };
        drawPoly(ctx);
        ctx.fillStyle = colStr;
        ctx.fill();
        drawPoly(hctx);
        hctx.fillStyle = hStr;
        hctx.fill();
      }
    }
  }

  // 3. 纵斜断层解理深裂隙（Fracture Joints & Crevice AO）
  for (let i = 0; i < 34; i++) {
    let x = rng() * sz;
    let y = rng() * sz;
    const segs = 4 + Math.floor(rng() * 6);
    const dirAng = (rng() - 0.5) * 1.15 + (rng() > 0.38 ? Math.PI * 0.5 : 0.22);
    const stepLen = 14 + rng() * 20;
    const lw = 1.4 + rng() * 2.2;
    ctx.beginPath();
    hctx.beginPath();
    ctx.moveTo(x, y);
    hctx.moveTo(x, y);
    for (let s = 0; s < segs; s++) {
      const jitterAng = dirAng + (rng() - 0.5) * 0.55;
      x += Math.cos(jitterAng) * stepLen;
      y += Math.sin(jitterAng) * stepLen;
      ctx.lineTo(x, y);
      hctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(10, 18, 34, 0.72)';
    ctx.lineWidth = lw;
    ctx.stroke();
    hctx.strokeStyle = 'rgba(12, 12, 12, 0.90)';
    hctx.lineWidth = lw + 1.8;
    hctx.stroke();
  }

  // 4. 风化海蚀矿粒斑驳与冷银盐霜棱点
  for (let i = 0; i < 2400; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const w = 1.4 + rng() * 4.0;
    const h = 1.2 + rng() * 2.8;
    const k = rng();
    if (k < 0.38) {
      ctx.fillStyle = 'rgba(18, 28, 46, 0.36)';
      hctx.fillStyle = 'rgba(38, 38, 38, 0.38)';
    } else if (k < 0.76) {
      ctx.fillStyle = 'rgba(122, 146, 176, 0.28)';
      hctx.fillStyle = 'rgba(180, 180, 180, 0.28)';
    } else {
      ctx.fillStyle = 'rgba(188, 210, 232, 0.24)';
      hctx.fillStyle = 'rgba(218, 218, 218, 0.26)';
    }
    ctx.fillRect(x, y, w, h);
    hctx.fillRect(x, y, w, h);
  }

  const tex = finalizeCustomTex(THREE, tracker, c, { rx: 3, ry: 2 });
  tex.userData.normalMap = createSobelNormalTex(THREE, tracker, hc, 4.2, { rx: 3, ry: 2 });
  return tex;
}

/** 局部无缝 3×3 Sobel 切线空间法线贴图生成器（严格由场景 tracker 托管释放） */
function createSobelNormalTex(THREE, tracker, heightCanvas, strength = 2.0, { rx = 1, ry = 1 } = {}) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const sctx = heightCanvas.getContext('2d', { willReadFrequently: true });
  const src = sctx.getImageData(0, 0, w, h).data;
  const n = w * h;
  const hf = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    hf[i] = (src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114) / 255;
  }
  const out = createCanvas(w, h);
  const octx = out.getContext('2d');
  const outImg = octx.createImageData(w, h);
  const dst = outImg.data;
  const s = Math.max(0.2, Math.min(8.0, strength));
  for (let y = 0; y < h; y++) {
    const ym = ((y - 1 + h) % h) * w;
    const y0 = y * w;
    const yp = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const dX = (hf[ym + xp] + 2 * hf[y0 + xp] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[y0 + xm] + hf[yp + xm]);
      const dY = (hf[yp + xm] + 2 * hf[yp + x] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[ym + x] + hf[ym + xp]);
      const nx = -dX * s;
      const ny = dY * s;
      const nz = 1.0;
      const inv = 1.0 / Math.hypot(nx, ny, nz);
      const p = (y0 + x) * 4;
      dst[p] = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
      dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
      dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
      dst[p + 3] = 255;
    }
  }
  octx.putImageData(outImg, 0, 0);
  const tex = finalizeCustomTex(THREE, tracker, out, { rx, ry, repeat: true, srgb: false });
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** 3b. 暖调海滨石灰岩石板小径 PBR 纹理（告别宝宝蓝纸条，呈现温润风化石灰岩颗粒与微裂） */
function createWarmLimestoneFlagstoneTex(THREE, tracker) {
  const sz = 256;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const hc = createCanvas(sz, sz);
  const hctx = hc.getContext('2d');
  const rc = createCanvas(sz, sz);
  const rctx = rc.getContext('2d');
  const rng = makeRng(68219);

  ctx.fillStyle = '#cfc3ae';
  ctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#b4b4b4';
  hctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#d6d6d6';
  rctx.fillRect(0, 0, sz, sz);

  // 柔和暖杏灰石灰岩风化斑块
  for (let i = 0; i < 85; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const rad = 14 + rng() * 38;
    const warm = rng() > 0.45;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0.0, warm ? 'rgba(232, 222, 202, 0.34)' : 'rgba(164, 152, 134, 0.28)');
    g.addColorStop(1.0, 'rgba(207, 195, 174, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    const hg = hctx.createRadialGradient(x, y, 2, x, y, rad);
    hg.addColorStop(0.0, warm ? 'rgba(220, 220, 220, 0.28)' : 'rgba(136, 136, 136, 0.28)');
    hg.addColorStop(1.0, 'rgba(180, 180, 180, 0)');
    hctx.fillStyle = hg;
    hctx.beginPath();
    hctx.arc(x, y, rad, 0, Math.PI * 2);
    hctx.fill();
  }

  // 细微石灰岩自然裂纹与矿点
  for (let i = 0; i < 16; i++) {
    let x = rng() * sz;
    let y = rng() * sz;
    ctx.beginPath();
    hctx.beginPath();
    ctx.moveTo(x, y);
    hctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rng() - 0.5) * 26;
      y += (rng() - 0.5) * 26;
      ctx.lineTo(x, y);
      hctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(112, 102, 88, 0.32)';
    ctx.lineWidth = 1.0 + rng() * 1.1;
    ctx.stroke();
    hctx.strokeStyle = 'rgba(72, 72, 72, 0.45)';
    hctx.lineWidth = 1.6;
    hctx.stroke();
  }
  for (let i = 0; i < 1600; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const v = rng();
    ctx.fillStyle = v > 0.72
      ? 'rgba(244, 236, 222, 0.32)'
      : v > 0.32
        ? 'rgba(146, 136, 120, 0.24)'
        : 'rgba(104, 96, 84, 0.22)';
    ctx.fillRect(x, y, 1.8, 1.5);
    const rv = 192 + Math.floor(rng() * 52);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, y, 3, 3);
  }

  const tex = finalizeCustomTex(THREE, tracker, c, { rx: 1, ry: 1 });
  const roughTex = finalizeCustomTex(THREE, tracker, rc, { rx: 1, ry: 1, repeat: true, srgb: false });
  if ('NoColorSpace' in THREE) roughTex.colorSpace = THREE.NoColorSpace;
  tex.userData = {
    normalMap: createSobelNormalTex(THREE, tracker, hc, 1.8, { rx: 1, ry: 1 }),
    roughnessMap: roughTex,
  };
  return tex;
}

/** 4. 经典海滨涂灰泥灯塔白蓝环带纹理（光滑海滨灰泥石面 + 极浅淡灰细缝对比度 <= 12%，0 纯黑粗线！） */
function createLighthouseStripeTex(THREE, tracker) {
  const w = 512;
  const h = 512;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');
  const hc = createCanvas(w, h);
  const hctx = hc.getContext('2d');
  const rc = createCanvas(w, h);
  const rctx = rc.getContext('2d');
  const rng = makeRng(77123);

  // 柔和微起伏灰泥高度底图（彻底废除深黑凹坑瓷砖缝）
  hctx.fillStyle = '#c8c8c8';
  hctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#b4b4b4';
  rctx.fillRect(0, 0, w, h);

  // 5 条水平蓝白海滨灰泥环带（优雅皇家海蓝 + 雪瓷石灰泥白）
  const bands = [
    { y0: 0, y1: 112, col: [236, 241, 248], isBlue: false },
    { y0: 112, y1: 214, col: [31, 78, 146], isBlue: true },
    { y0: 214, y1: 316, col: [234, 239, 246], isBlue: false },
    { y0: 316, y1: 416, col: [28, 70, 134], isBlue: true },
    { y0: 416, y1: 512, col: [228, 235, 244], isBlue: false },
  ];

  // 先铺设细腻光滑的海滨石灰泥环带基底
  for (let bIdx = 0; bIdx < bands.length; bIdx++) {
    const b = bands[bIdx];
    const grad = ctx.createLinearGradient(0, b.y0, 0, b.y1);
    const [r0, g0, b0] = b.col;
    grad.addColorStop(0.0, `rgb(${Math.min(255, r0 + 6)}, ${Math.min(255, g0 + 6)}, ${Math.min(255, b0 + 6)})`);
    grad.addColorStop(0.5, `rgb(${r0}, ${g0}, ${b0})`);
    grad.addColorStop(1.0, `rgb(${Math.max(12, r0 - 8)}, ${Math.max(18, g0 - 8)}, ${Math.max(30, b0 - 8)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, b.y0, w, b.y1 - b.y0);
  }

  // 极其柔和的海滨涂灰泥抹刀笔触斑块（自然手工灰泥质感，无缝循环）
  for (let i = 0; i < 420; i++) {
    const sx = rng() * w;
    const sy = rng() * h;
    const rad = 14 + rng() * 34;
    const band = bands.find((b) => sy >= b.y0 && sy < b.y1) || bands[0];
    const bright = rng() > 0.48;
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
    if (band.isBlue) {
      g.addColorStop(0, bright ? 'rgba(92, 144, 212, 0.11)' : 'rgba(18, 46, 94, 0.10)');
    } else {
      g.addColorStop(0, bright ? 'rgba(255, 255, 255, 0.14)' : 'rgba(186, 198, 214, 0.11)');
    }
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.fill();

    const hg = hctx.createRadialGradient(sx, sy, 2, sx, sy, rad * 0.85);
    hg.addColorStop(0, bright ? 'rgba(232, 232, 232, 0.16)' : 'rgba(176, 176, 176, 0.14)');
    hg.addColorStop(1, 'rgba(200, 200, 200, 0)');
    hctx.fillStyle = hg;
    hctx.beginPath();
    hctx.arc(sx, sy, rad * 0.85, 0, Math.PI * 2);
    hctx.fill();
  }

  // 极浅淡灰细缝装饰石线（对比度 <= 10%，0 纯黑粗线，彻底清洗瓷砖感）
  const rows = 14;
  const rh = h / rows;
  const cols = 6;
  const cw = w / cols;
  for (let r = 0; r < rows; r++) {
    const ry = r * rh;
    const midY = ry + rh * 0.5;
    const band = bands.find((b) => midY >= b.y0 && midY < b.y1) || bands[0];
    ctx.strokeStyle = band.isBlue ? 'rgba(148, 184, 232, 0.08)' : 'rgba(164, 176, 192, 0.10)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(w, ry);
    ctx.stroke();

    const off = (r % 2) * cw * 0.5;
    for (let k = 0; k <= cols; k++) {
      const vx = k * cw + off;
      ctx.beginPath();
      ctx.moveTo(vx, ry);
      ctx.lineTo(vx, ry + rh);
      ctx.stroke();
    }
    hctx.strokeStyle = 'rgba(182, 182, 182, 0.22)';
    hctx.lineWidth = 1.0;
    hctx.beginPath();
    hctx.moveTo(0, ry);
    hctx.lineTo(w, ry);
    hctx.stroke();
  }

  // 4 条蓝白环带交界处点缀极典雅的白石/淡金微嵌线脚
  const seams = [112, 214, 316, 416];
  for (let i = 0; i < seams.length; i++) {
    const sy = seams[i];
    ctx.fillStyle = 'rgba(244, 248, 255, 0.85)';
    ctx.fillRect(0, sy - 3, w, 6);
    ctx.fillStyle = 'rgba(224, 198, 134, 0.48)';
    ctx.fillRect(0, sy - 1, w, 2);
  }

  // 细微粗糙度自然变化
  for (let i = 0; i < 600; i++) {
    const rv = 152 + Math.floor(rng() * 52);
    rctx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.28)`;
    rctx.fillRect(rng() * w, rng() * h, 6 + rng() * 14, 4 + rng() * 10);
  }

  const tex = finalizeCustomTex(THREE, tracker, c, { rx: 2, ry: 1 });
  const roughTex = finalizeCustomTex(THREE, tracker, rc, { rx: 2, ry: 1, repeat: true, srgb: false });
  if ('NoColorSpace' in THREE) roughTex.colorSpace = THREE.NoColorSpace;
  tex.userData = {
    normalMap: createSobelNormalTex(THREE, tracker, hc, 0.65, { rx: 2, ry: 1 }),
    roughnessMap: roughTex,
  };
  return tex;
}

/** 4b. 诺曼底欧式压茬石板瓦纹理（叠瓦错缝、滴水檐边高光 + 配套 PBR 法线与粗糙度） */
function createEuroSlateRoofTex(THREE, tracker) {
  const sz = 512;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const hc = createCanvas(sz, sz);
  const hctx = hc.getContext('2d');
  const rc = createCanvas(sz, sz);
  const rctx = rc.getContext('2d');
  const rng = makeRng(91247);

  ctx.fillStyle = '#172e54';
  ctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#181818';
  hctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#c4c4c4';
  rctx.fillRect(0, 0, sz, sz);

  const rows = 12;
  const cols = 10;
  const rh = sz / rows;
  const cw = sz / cols;

  for (let r = 0; r < rows; r++) {
    const ry = r * rh;
    const off = (r % 2) * cw * 0.5;
    for (let k = -1; k <= cols; k++) {
      const tx = k * cw + off;
      const tone = (rng() - 0.5) * 26;
      const baseR = Math.max(18, Math.min(92, 34 + tone * 0.7));
      const baseG = Math.max(38, Math.min(132, 66 + tone * 0.9));
      const baseB = Math.max(76, Math.min(182, 118 + tone * 1.15));

      // 瓦片由上到下压茬渐变（上端受上层瓦投影略暗，下端滴水棱受月光/海光略亮）
      const g = ctx.createLinearGradient(0, ry, 0, ry + rh);
      g.addColorStop(0.0, `rgb(${Math.max(10, baseR - 14)}, ${Math.max(20, baseG - 18)}, ${Math.max(44, baseB - 24)})`);
      g.addColorStop(0.42, `rgb(${baseR}, ${baseG}, ${baseB})`);
      g.addColorStop(0.88, `rgb(${Math.min(165, baseR + 22)}, ${Math.min(198, baseG + 28)}, ${Math.min(238, baseB + 32)})`);
      g.addColorStop(1.0, 'rgba(10, 18, 36, 0.92)');

      ctx.fillStyle = g;
      ctx.fillRect(tx + 1.5, ry + 1, cw - 3, rh - 1.5);

      // 欧式微切角底缘亮线（凸显叠压厚度）
      ctx.fillStyle = 'rgba(196, 224, 255, 0.24)';
      ctx.fillRect(tx + 3, ry + rh - 5.5, cw - 6, 2.2);
      // 瓦缝深色阴影
      ctx.fillStyle = 'rgba(8, 14, 28, 0.78)';
      ctx.fillRect(tx, ry, 2.2, rh);
      ctx.fillRect(tx, ry + rh - 2.6, cw, 2.6);

      // 高度图：自上而下倾斜抬升形成真实阶梯压茬斜坡
      const hg = hctx.createLinearGradient(0, ry, 0, ry + rh);
      const hJit = (rng() - 0.5) * 24;
      hg.addColorStop(0.0, `rgb(${Math.max(30, 82 + hJit)}, ${Math.max(30, 82 + hJit)}, ${Math.max(30, 82 + hJit)})`);
      hg.addColorStop(0.84, `rgb(${Math.min(248, 214 + hJit)}, ${Math.min(248, 214 + hJit)}, ${Math.min(248, 214 + hJit)})`);
      hg.addColorStop(0.93, 'rgb(28, 28, 28)');
      hg.addColorStop(1.0, 'rgb(18, 18, 18)');
      hctx.fillStyle = hg;
      hctx.fillRect(tx + 1.5, ry + 1, cw - 3, rh - 1);

      // 粗糙度图：天然石板瓦含微晶岩理变化
      const rv = 112 + Math.floor(rng() * 78);
      rctx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rctx.fillRect(tx + 1.5, ry + 1, cw - 3, rh - 2);
    }
  }

  // 细微石板纵裂纹与海盐微霜
  for (let i = 0; i < 420; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    ctx.fillStyle = rng() > 0.55 ? 'rgba(215, 234, 255, 0.08)' : 'rgba(12, 22, 42, 0.12)';
    ctx.fillRect(sx, sy, 1.5 + rng() * 3, 6 + rng() * 14);
    rctx.fillStyle = rng() > 0.5 ? 'rgba(72, 72, 72, 0.22)' : 'rgba(205, 205, 205, 0.16)';
    rctx.fillRect(sx, sy, 2 + rng() * 4, 5 + rng() * 12);
  }

  const tex = finalizeCustomTex(THREE, tracker, c, { rx: 4, ry: 2 });
  const roughTex = finalizeCustomTex(THREE, tracker, rc, { rx: 4, ry: 2, repeat: true, srgb: false });
  if ('NoColorSpace' in THREE) roughTex.colorSpace = THREE.NoColorSpace;
  tex.userData = {
    normalMap: createSobelNormalTex(THREE, tracker, hc, 2.8, { rx: 4, ry: 2 }),
    roughnessMap: roughTex,
  };
  return tex;
}

/** 5. 高精皇家丝绒刺绣纹章挂旗纹理（深海织锦暗纹 + 双层金丝盾徽 + 八芒冰晶星辉 + 古典卷草浪花，彻底告别火柴棍与锯齿） */
function createCrestBannerTex(THREE, tracker) {
  const w = 512;
  const h = 1024;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');

  // 皇家深蓝丝绒缎面渐变基底
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#102b60');
  bg.addColorStop(0.45, '#194592');
  bg.addColorStop(0.82, '#12326e');
  bg.addColorStop(1.0, '#0b1f48');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 丝绒织锦斜纹暗花底纹
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.065)';
  ctx.lineWidth = 2;
  for (let y = -w; y < h + w; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + w);
    ctx.moveTo(w, y);
    ctx.lineTo(0, y + w);
    ctx.stroke();
  }

  // 金丝双框织带与四角莨苕叶饰角花
  ctx.strokeStyle = '#d9b562';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, w - 48, h - 86);
  ctx.strokeStyle = '#f3d88e';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, w - 84, h - 122);

  // 精致金丝菱形滚边珠点
  ctx.fillStyle = '#ebd082';
  for (let x = 56; x <= w - 56; x += 28) {
    ctx.beginPath();
    ctx.arc(x, 33, 3.2, 0, Math.PI * 2);
    ctx.arc(x, h - 71, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 56; y <= h - 94; y += 28) {
    ctx.beginPath();
    ctx.arc(33, y, 3.2, 0, Math.PI * 2);
    ctx.arc(w - 33, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 中央古典皇家法式盾徽轮廓（香槟金双描边 + 冰蓝丝绒内衬）
  const cx = w * 0.5;
  const cy = h * 0.42;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 118, cy - 138);
  ctx.lineTo(cx + 118, cy - 138);
  ctx.lineTo(cx + 118, cy + 16);
  ctx.bezierCurveTo(cx + 118, cy + 112, cx + 48, cy + 158, cx, cy + 184);
  ctx.bezierCurveTo(cx - 48, cy + 158, cx - 118, cy + 112, cx - 118, cy + 16);
  ctx.closePath();
  const shieldGrad = ctx.createRadialGradient(cx, cy - 20, 12, cx, cy + 20, 185);
  shieldGrad.addColorStop(0.0, '#2563c8');
  shieldGrad.addColorStop(0.65, '#163f87');
  shieldGrad.addColorStop(1.0, '#0d2659');
  ctx.fillStyle = shieldGrad;
  ctx.fill();
  ctx.strokeStyle = '#ebd082';
  ctx.lineWidth = 8;
  ctx.stroke();

  // 盾顶三瓣皇家花冠刺绣
  ctx.fillStyle = '#f3d88e';
  ctx.beginPath();
  ctx.moveTo(cx - 46, cy - 150);
  ctx.lineTo(cx - 56, cy - 196);
  ctx.lineTo(cx - 22, cy - 172);
  ctx.lineTo(cx, cy - 216);
  ctx.lineTo(cx + 22, cy - 172);
  ctx.lineTo(cx + 56, cy - 196);
  ctx.lineTo(cx + 46, cy - 150);
  ctx.closePath();
  ctx.fill();

  // 盾芯精致八芒雪瓷冰晶花纹（优雅尖菱片，零火柴棍）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const isMajor = i % 2 === 0;
    const rOut = isMajor ? 92 : 62;
    const rSide = isMajor ? 18 : 11;
    ctx.save();
    ctx.translate(cx, cy + 6);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -rOut);
    ctx.quadraticCurveTo(rSide, -rOut * 0.34, 0, 0);
    ctx.quadraticCurveTo(-rSide, -rOut * 0.34, 0, -rOut);
    ctx.closePath();
    ctx.fillStyle = isMajor ? '#e8f3ff' : '#93c5fd';
    ctx.fill();
    ctx.strokeStyle = '#ebd082';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#f8fbff';
  ctx.beginPath();
  ctx.arc(cx, cy + 6, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ebd082';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // 下方古典对称柔美贝塞尔海浪卷草纹饰（零锯齿折线）
  ctx.save();
  ctx.strokeStyle = '#e6c878';
  ctx.lineWidth = 5;
  for (let row = 0; row < 2; row++) {
    const by = 716 + row * 46;
    ctx.beginPath();
    ctx.moveTo(86, by);
    ctx.bezierCurveTo(148, by - 28, 198, by + 28, 256, by);
    ctx.bezierCurveTo(314, by - 28, 364, by + 28, 426, by);
    ctx.stroke();
  }
  // 底部垂坠金丝流苏锦穗
  ctx.fillStyle = '#d4ae58';
  ctx.fillRect(24, h - 56, w - 48, 10);
  for (let x = 30; x < w - 26; x += 12) {
    ctx.fillStyle = x % 24 === 6 ? '#f3d88e' : '#c89e46';
    ctx.fillRect(x, h - 46, 5, 44);
  }
  ctx.restore();

  return finalizeCustomTex(THREE, tracker, c, { repeat: false });
}

/** 5b. 雪瓷乳白珍珠母贝微虹纹理（细腻螺壳生长纹 + 极雅致珠母微虹光泽，杜绝荧光塑料感） */
function createNacreShellTex(THREE, tracker) {
  const sz = 256;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, sz, sz);
  g.addColorStop(0.0, '#fbf8f2');
  g.addColorStop(0.32, '#f4efe6');
  g.addColorStop(0.58, '#edf5fa');
  g.addColorStop(0.80, '#f7f0ec');
  g.addColorStop(1.0, '#fcfaf5');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 细腻自然螺旋贝壳生长细棱
  for (let x = 0; x < sz; x += 8) {
    ctx.strokeStyle = x % 16 === 0 ? 'rgba(206, 194, 178, 0.24)' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 12, sz);
    ctx.stroke();
  }
  // 极克制珠母微虹光带
  const sheen = ctx.createRadialGradient(sz * 0.35, sz * 0.35, 8, sz * 0.5, sz * 0.5, sz * 0.65);
  sheen.addColorStop(0.0, 'rgba(218, 240, 252, 0.22)');
  sheen.addColorStop(0.55, 'rgba(246, 232, 238, 0.14)');
  sheen.addColorStop(1.0, 'rgba(255, 250, 242, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, sz, sz);

  return finalizeCustomTex(THREE, tracker, c, { rx: 1, ry: 1 });
}

/** 5c. 盐蚀银灰风化漂流木纹理（海盐日晒银灰纤维 + 干裂细纹，告别泥褐暗木） */
function createWeatheredDriftwoodTex(THREE, tracker) {
  const sz = 256;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(44813);
  ctx.fillStyle = '#cfd5dc';
  ctx.fillRect(0, 0, sz, sz);
  for (let i = 0; i < 95; i++) {
    const y = rng() * sz;
    const h = 2 + rng() * 6;
    const v = 178 + Math.floor(rng() * 54);
    ctx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 10}, 0.34)`;
    ctx.fillRect(0, y, sz, h);
  }
  for (let i = 0; i < 42; i++) {
    let y = rng() * sz;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(116, 124, 136, 0.44)' : 'rgba(238, 242, 246, 0.38)';
    ctx.lineWidth = 1.0 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 24; x <= sz; x += 24) {
      y += (rng() - 0.5) * 4.5;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return finalizeCustomTex(THREE, tracker, c, { rx: 2, ry: 1 });
}

/** 5d. 柔和粉蓝/矢车菊淡蓝 + 鼠尾草绿滨海绣球灌木花叶贴图（取代高饱和电光蓝） */
function createSoftCoastalHydrangeaTex(THREE, tracker, seed = 6613) {
  const sz = 256;
  const c = createCanvas(sz, sz);
  const ctx = c.getContext('2d');
  const rng = makeRng(seed);
  ctx.clearRect(0, 0, sz, sz);
  const sageLeaves = ['#3e5c4a', '#4f725b', '#63886d', '#799c80', '#92b095'];
  const powderBlues = ['#9bb8da', '#b0cae6', '#c5daf0', '#dae8f6', '#eef4fa'];

  for (let i = 0; i < 145; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.62) * 90;
    const lx = sz * 0.5 + Math.cos(ang) * rad * 1.06;
    const ly = sz * 0.52 + Math.sin(ang) * rad * 0.88;
    const hBias = (1 - ly / sz) * 0.62 + rng() * 0.38;
    const ci = Math.min(sageLeaves.length - 1, Math.max(0, Math.floor(hBias * sageLeaves.length)));
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rng() * Math.PI * 2);
    ctx.fillStyle = sageLeaves[ci];
    ctx.beginPath();
    ctx.ellipse(0, 0, 11 + rng() * 11, 6 + rng() * 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (let f = 0; f < 26; f++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.72) * 76;
    const fx = sz * 0.5 + Math.cos(ang) * rad;
    const fy = sz * 0.45 + Math.sin(ang) * rad * 0.80;
    const pr = 5.2 + rng() * 4.8;
    ctx.fillStyle = powderBlues[Math.floor(rng() * powderBlues.length)];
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
  return finalizeCustomTex(THREE, tracker, c, { repeat: false, srgb: true });
}

/* ============================================================================
 * 精雕雪瓷珍珠母贝月虹螺 3D 构造器（真实自然比例与微虹珠母光泽，严禁夜市荧光塑料！）
 * ============================================================================ */
function createConchShellMesh(THREE, tracker, {
  scale = 0.30,
  tint = 0xfaf6ef,
  emissive = 0xcfe4f5,
  nacreTex = null,
} = {}) {
  const g = new THREE.Group();
  const shellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: nacreTex || null,
    color: tint,
    emissive,
    emissiveIntensity: 0.12,
    roughness: 0.18,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));

  // 逐级收窄的 5 层柔滑螺旋贝壳涡旋
  const whorls = [
    [0.0, 0.0, 0.22, 0.24],
    [0.14, 0.04, 0.16, 0.18],
    [0.25, 0.07, 0.11, 0.14],
    [0.33, 0.09, 0.075, 0.11],
    [0.39, 0.10, 0.045, 0.09],
  ];
  whorls.forEach(([ox, oy, r, len], idx) => {
    const seg = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(r, 16, 12)),
      shellMat
    );
    seg.scale.set(1.25, 0.92, 0.96);
    seg.position.set(ox, oy, 0);
    seg.rotation.z = idx * 0.18;
    g.add(seg);

    if (idx < 3) {
      const ridge = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(r * 0.96, 0.014, 8, 18)),
        shellMat
      );
      ridge.position.set(ox - len * 0.18, oy, 0);
      ridge.rotation.y = Math.PI * 0.5;
      g.add(ridge);
    }
  });

  // 贝壳螺口内腔珠母光泽唇片
  const lip = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.17, 0.28, 14)),
    shellMat
  );
  lip.rotation.z = Math.PI * 0.52;
  lip.position.set(-0.18, -0.02, 0.02);
  g.add(lip);

  g.scale.setScalar(scale);
  return { group: g, mat: shellMat };
}

/* ============================================================================
 * 舒展后掠弧翼 3D 月色海鸥构造器（纤细流线机身 + 舒展长弧后掠双翼，彻底告别玩具飞机）
 * ============================================================================ */
function createSeagull(THREE, tracker, scale = 1.0) {
  const g = new THREE.Group();
  const moonGullMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbcc8d8,
    emissive: 0x1a2c4a,
    emissiveIntensity: 0.14,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const beakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8b878,
    roughness: 0.62,
  }));

  // 纤细流线鸥身、优雅颈头、细长尖喙与薄扇形尾羽
  const body = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 10, 8)), moonGullMat);
  body.scale.set(0.76, 0.66, 3.65);
  const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.040, 8, 6)), moonGullMat);
  head.scale.set(0.84, 0.80, 1.25);
  head.position.set(0, 0.016, 0.205);
  const beak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.013, 0.095, 5)), beakMat);
  beak.rotation.x = Math.PI * 0.5;
  beak.position.set(0, 0.012, 0.285);
  // 薄片扇形尾羽（告别粗锥尾筒）
  const tailGeo = new THREE.PlaneGeometry(0.14, 0.18, 2, 1);
  tailGeo.rotateX(-Math.PI * 0.5);
  const tPos = tailGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const tz = tPos.getZ(i); // -0.09..+0.09
    const narrow = tz > 0 ? 0.34 : 1.05;
    tPos.setX(i, tPos.getX(i) * narrow);
  }
  tPos.needsUpdate = true;
  tailGeo.computeVertexNormals();
  const tailMat = moonGullMat.clone();
  tailMat.side = THREE.DoubleSide;
  tracker.mat(tailMat);
  const tail = new THREE.Mesh(tracker.geo(tailGeo), tailMat);
  tail.position.set(0, 0.008, -0.245);
  g.add(body, head, beak, tail);

  // 柔和微灰白舒展后掠弧翼（半翼展 1.32m，柔灰羽毛顶点色渐变，消除夜空刺眼白贴片感）
  const buildCurvedWingGeo = (sideSign) => {
    const halfSpan = 1.32;
    const wingChord = 0.24;
    const geo = new THREE.PlaneGeometry(halfSpan, wingChord, 18, 3);
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cRoot = new THREE.Color(0xc5d0de);
    const cMid = new THREE.Color(0x9eb0c4);
    const cTip = new THREE.Color(0x4c5d75);
    const cTmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const u = Math.min(1.0, Math.max(0.0, (pos.getX(i) + halfSpan * 0.5) / halfSpan)); // 0 翼根 -> 1 翼尖
      const zRaw = pos.getZ(i); // -0.12..+0.12
      const rawChord = Math.pow(Math.max(0.0, 1.0 - u), 0.58) * (0.96 - 0.12 * Math.cos(u * Math.PI)) * (1.0 - Math.pow(u, 3.6) * 0.68);
      const chord = u < 0.88 ? Math.max(0.26, rawChord) : rawChord;
      const innerLift = Math.sin(Math.min(1, u / 0.44) * Math.PI * 0.5) * 0.15;
      const outerDrop = u > 0.44 ? Math.pow((u - 0.44) / 0.56, 1.35) * 0.10 : 0;
      const tipCurl = Math.pow(u, 4.0) * 0.05;
      const archY = innerLift - outerDrop + tipCurl;
      const sweepZ = Math.sin(Math.min(1, u / 0.45) * Math.PI) * 0.045 - Math.pow(u, 1.65) * 0.35;
      const camberY = (1.0 - Math.pow(zRaw / (wingChord * 0.5), 2)) * 0.016 * (1.0 - u * 0.65);
      pos.setXYZ(i, sideSign * u * halfSpan, archY + camberY, zRaw * chord + sweepZ);

      if (u < 0.62) {
        cTmp.copy(cRoot).lerp(cMid, u / 0.62);
      } else {
        cTmp.copy(cMid).lerp(cTip, (u - 0.62) / 0.38);
      }
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }
    pos.needsUpdate = true;
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return tracker.geo(geo);
  };

  const wingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: 0x1a2c4a,
    emissiveIntensity: 0.14,
    roughness: 0.76,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));

  const leftPivot = new THREE.Group();
  leftPivot.position.set(-0.025, 0.015, 0.05);
  const lWing = new THREE.Mesh(buildCurvedWingGeo(-1), wingMat);
  leftPivot.add(lWing);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(0.025, 0.015, 0.05);
  const rWing = new THREE.Mesh(buildCurvedWingGeo(1), wingMat);
  rightPivot.add(rWing);

  g.add(leftPivot, rightPivot);
  g.scale.setScalar(scale);
  return { group: g, leftPivot, rightPivot };
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */
export function buildScene(THREE, ctx) {
  const { worldTex, H, meta, notify, playSfx, triggerAtmospherePulse } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 安全克隆 worldTex 共享贴图以设置独立 repeat（严禁把原始 worldTex 直接加入 tracker.tex）
  const cloneWorldTex = (baseTex, rx = 1, ry = 1) => {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  };
  const cloneOptTex = (baseTex, rx = 1, ry = 1) => {
    if (!baseTex) return null;
    return cloneWorldTex(baseTex, rx, ry);
  };

  // 动态响应集合
  const rainReactiveMats = []; // 雨天石板/露台/瓦顶粗糙度响应
  const customUpdaters = [];
  const floorMarkers = [];

  // 自绘专属高精细纹理（含柔滑细沙、有机羽化白沙湾、清透月光灰岩、暖调石灰岩步石、涂灰泥灯塔、刺绣挂旗与珍珠母贝纹理）
  const cliffGrassTex = createCliffGrassTex(THREE, tracker);
  const shellSandTex = createShellSandTex(THREE, tracker);
  const sandCoveFeatheredTex = createFeatheredSandCoveTex(THREE, tracker);
  const basaltCliffTex = createBasaltCliffTex(THREE, tracker);
  const limestonePathTex = createWarmLimestoneFlagstoneTex(THREE, tracker);
  const lighthouseStripeTex = createLighthouseStripeTex(THREE, tracker);
  const euroSlateRoofTex = createEuroSlateRoofTex(THREE, tracker);
  const crestBannerTex = createCrestBannerTex(THREE, tracker);
  const nacreShellTex = createNacreShellTex(THREE, tracker);
  const weatheredDriftwoodTex = createWeatheredDriftwoodTex(THREE, tracker);
  const softCoastalHydrangeaTex = createSoftCoastalHydrangeaTex(THREE, tracker, 6613);

  // 共享复用材质（全数经由 tracker.mat 托管，柱/拱/灯塔雕饰与基座统一采用纯净整石雪瓷大理石 PBR，杜绝砖缝斑马纹）
  const carvedMarbleRaw = worldTex?.carvedMarble?.() || null;
  const carvedMarbleBaseTex = (carvedMarbleRaw && typeof carvedMarbleRaw.clone === 'function')
    ? carvedMarbleRaw
    : (carvedMarbleRaw?.map && typeof carvedMarbleRaw.map.clone === 'function' ? carvedMarbleRaw.map : null);
  const carvedMarbleNormSrc = carvedMarbleRaw?.userData?.normalMap || carvedMarbleRaw?.normalMap || worldTex?.normals?.marble || null;
  const carvedMarbleRoughSrc = carvedMarbleRaw?.userData?.roughnessMap || carvedMarbleRaw?.roughnessMap || worldTex?.roughness?.marble || null;

  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneOptTex(carvedMarbleBaseTex, 2, 2),
    normalMap: cloneOptTex(carvedMarbleNormSrc, 2, 2),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: cloneOptTex(carvedMarbleRoughSrc, 2, 2),
    color: 0xf4f8ff,
    roughness: 0.50,
    metalness: 0.06,
  }));
  const porcelainTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneOptTex(carvedMarbleBaseTex, 2, 2),
    normalMap: cloneOptTex(carvedMarbleNormSrc, 2, 2),
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: cloneOptTex(carvedMarbleRoughSrc, 2, 2),
    color: 0xeef4fc,
    roughness: 0.46,
    metalness: 0.08,
  }));
  const porcelainQuoinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneOptTex(carvedMarbleBaseTex, 1.5, 1.5),
    normalMap: cloneOptTex(carvedMarbleNormSrc, 1.5, 1.5),
    normalScale: new THREE.Vector2(0.30, 0.30),
    roughnessMap: cloneOptTex(carvedMarbleRoughSrc, 1.5, 1.5),
    color: 0xe2ebf7,
    roughness: 0.52,
    metalness: 0.07,
  }));
  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: euroSlateRoofTex,
    normalMap: euroSlateRoofTex?.userData?.normalMap || cloneOptTex(worldTex.normals?.ashlar, 4, 2),
    normalScale: new THREE.Vector2(0.92, 0.92),
    roughnessMap: euroSlateRoofTex?.userData?.roughnessMap || cloneOptTex(worldTex.roughness?.ashlar, 4, 2),
    color: 0xd0e2fb,
    roughness: 0.58,
    metalness: 0.18,
  }));
  rainReactiveMats.push({ mat: slateRoofMat, dryR: 0.58, wetR: 0.20 });

  const basaltMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: basaltCliffTex,
    normalMap: cloneOptTex(basaltCliffTex?.userData?.normalMap || worldTex.normals?.ashlar, 3, 2),
    normalScale: new THREE.Vector2(0.68, 0.68),
    color: 0x8ea2be,
    emissive: 0x16243b,
    emissiveIntensity: 0.24,
    roughness: 0.84,
    metalness: 0.08,
  }));
  const warmWoodBase = worldTex.woodPlanks('warm');
  const weatheredWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(warmWoodBase.map, 2, 1),
    normalMap: cloneOptTex(warmWoodBase?.map?.userData?.normalMap || worldTex.normals?.walnut, 2, 1),
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: cloneOptTex(warmWoodBase?.map?.userData?.roughnessMap || worldTex.roughness?.walnut, 2, 1),
    color: 0xcbb69e,
    emissive: 0x2b2117,
    emissiveIntensity: 0.16,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const warmBoardwalkMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(warmWoodBase.map, 3, 2),
    normalMap: cloneOptTex(warmWoodBase?.map?.userData?.normalMap || worldTex.normals?.walnut, 3, 2),
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: cloneOptTex(warmWoodBase?.map?.userData?.roughnessMap || worldTex.roughness?.walnut, 3, 2),
    color: 0xe6cda8,
    emissive: 0x42301b,
    emissiveIntensity: 0.22,
    roughness: 0.68,
    metalness: 0.05,
  }));
  rainReactiveMats.push({ mat: warmBoardwalkMat, dryR: 0.68, wetR: 0.24 });

  // 欧式诺曼底海滨别墅精雕辅材（百叶蓝木、挑檐橡木椽、雪瓷木窗格、陶土烟囱花槽、锌铅屋脊）
  const shutterBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.walnut, 2, 3),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: cloneOptTex(worldTex.roughness?.walnut, 2, 3),
    color: 0x4878ab,
    emissive: 0x10233d,
    emissiveIntensity: 0.16,
    roughness: 0.56,
    metalness: 0.08,
  }));
  const rafterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.walnut, 2, 1),
    normalScale: new THREE.Vector2(0.45, 0.45),
    color: 0x6f533c,
    emissive: 0x1f150d,
    emissiveIntensity: 0.14,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const whiteTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.plaster || worldTex.normals?.walnut, 2, 2),
    normalScale: new THREE.Vector2(0.18, 0.18),
    color: 0xf7fbff,
    emissive: 0x223654,
    emissiveIntensity: 0.10,
    roughness: 0.46,
    metalness: 0.05,
  }));
  const terracottaMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.plaster || worldTex.normals?.ashlar, 2, 2),
    normalScale: new THREE.Vector2(0.38, 0.38),
    color: 0xc28162,
    emissive: 0x2a1810,
    emissiveIntensity: 0.14,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const leadZincMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.iron, 2, 2),
    normalScale: new THREE.Vector2(0.28, 0.28),
    color: 0x627792,
    roughness: 0.42,
    metalness: 0.68,
  }));

  // 刀削硬棱月光海蚀礁岩材质（侧前月光 normalize(0.45, 0.68, 0.58) + 高对比沉积岩层理 + 深裂隙 AO + 强三向 Sobel 法线 + 锐收破碎浪沫 <= 0.28）
  const moonlitReefMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: basaltCliffTex },
      uNormalMap: { value: basaltCliffTex?.userData?.normalMap || basaltCliffTex },
      uTime: { value: 0 },
      uNight: { value: 1.0 },
      uDusk: { value: 0.0 },
      uSun: { value: 0.0 },
      uFlash: { value: 0.0 },
      uRimColor: { value: new THREE.Color(0x9ec4eb) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 mv = viewMatrix * wp;
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform sampler2D uNormalMap;
      uniform float uTime;
      uniform float uNight;
      uniform float uDusk;
      uniform float uSun;
      uniform float uFlash;
      uniform vec3 uRimColor;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying vec3 vViewPos;

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float vnoise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        return mix(
          mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
          mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y),
          u.z
        );
      }

      void main() {
        vec3 baseN = normalize(vNormalW);
        vec3 V = normalize(vViewPos);

        // 强三向投影采样沉积岩漫反射 + 强 Sobel 法线贴图（锐利权重保留 36° 断层硬棱转折）
        vec3 blendW = pow(abs(baseN), vec3(4.0));
        blendW = blendW / max(0.001, blendW.x + blendW.y + blendW.z);
        vec2 uvX = vec2(vWorldPos.z * 0.18, vWorldPos.y * 0.22);
        vec2 uvY = vec2(vWorldPos.x * 0.18, vWorldPos.z * 0.18);
        vec2 uvZ = vec2(vWorldPos.x * 0.18, vWorldPos.y * 0.22);

        vec3 txX = texture2D(uMap, uvX).rgb;
        vec3 txY = texture2D(uMap, uvY).rgb;
        vec3 txZ = texture2D(uMap, uvZ).rgb;
        vec3 texCol = txX * blendW.x + txY * blendW.y + txZ * blendW.z;

        vec3 nmX = texture2D(uNormalMap, uvX).xyz * 2.0 - 1.0;
        vec3 nmY = texture2D(uNormalMap, uvY).xyz * 2.0 - 1.0;
        vec3 nmZ = texture2D(uNormalMap, uvZ).xyz * 2.0 - 1.0;
        vec3 sobelDelta = vec3(0.0, nmX.y, nmX.x * sign(baseN.x)) * blendW.x
                        + vec3(nmY.x, 0.0, nmY.y * sign(baseN.y)) * blendW.y
                        + vec3(nmZ.x * sign(baseN.z), nmZ.y, 0.0) * blendW.z;

        // 非周期 3D 沉积层理与断层裂隙微法线扰动（叠加 Sobel 法线打出刀削岩面凹凸）
        vec3 pBump = vWorldPos * vec3(1.15, 1.85, 1.15);
        float b0 = vnoise3(pBump) * 0.60 + vnoise3(pBump * 2.4 + vec3(4.1, -2.7, 1.9)) * 0.40;
        float bx = vnoise3(pBump + vec3(0.11, 0.0, 0.0)) * 0.60 + vnoise3((pBump + vec3(0.11, 0.0, 0.0)) * 2.4 + vec3(4.1, -2.7, 1.9)) * 0.40;
        float by = vnoise3(pBump + vec3(0.0, 0.11, 0.0)) * 0.60 + vnoise3((pBump + vec3(0.0, 0.11, 0.0)) * 2.4 + vec3(4.1, -2.7, 1.9)) * 0.40;
        float bz = vnoise3(pBump + vec3(0.0, 0.0, 0.11)) * 0.60 + vnoise3((pBump + vec3(0.0, 0.0, 0.11)) * 2.4 + vec3(4.1, -2.7, 1.9)) * 0.40;
        vec3 bumpGrad = vec3(bx - b0, by - b0, bz - b0);
        vec3 N = normalize(baseN + sobelDelta * 1.15 - bumpGrad * 0.92);

        // 带 +z 侧前向月光：让面向镜头的 36° 硬棱断层折面打出刀削般明暗对比
        vec3 moonDir = normalize(vec3(0.45, 0.68, 0.58));
        float ndl = max(0.0, dot(N, moonDir));
        float geomNdl = max(0.0, dot(baseN, moonDir));
        float upFace = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
        float wetBand = 1.0 - smoothstep(-3.36, -2.32, vWorldPos.y);

        // 高对比沉积岩层理 + 深裂隙 AO（彻底淘汰低对比橡皮泥平涂）
        float strataWarp = vnoise3(vWorldPos * vec3(0.52, 0.42, 0.52)) * 1.35;
        float strataCoord = vWorldPos.y * 2.55 + vWorldPos.x * 0.24 - vWorldPos.z * 0.14 + strataWarp;
        float strataSine = sin(strataCoord * 3.14159);
        float bedCrevice = smoothstep(0.76, 0.98, abs(strataSine));
        float fracRidged = abs(vnoise3(vWorldPos * vec3(1.25, 0.58, 1.25) + vec3(2.3, -1.7, 3.5)) * 2.0 - 1.0);
        float diagCrevice = 1.0 - smoothstep(0.0, 0.14, fracRidged);
        float nRock = vnoise3(vWorldPos * vec3(0.46, 0.84, 0.46)) * 0.58
          + vnoise3(vWorldPos * vec3(1.48, 2.20, 1.48)) * 0.42;
        float strataTone = 0.72 + 0.48 * (0.55 * (strataSine * 0.5 + 0.5) + 0.45 * nRock);
        float creviceAO = 1.0 - clamp(bedCrevice * 0.42 + diagCrevice * 0.50, 0.0, 0.66);
        float overhangAO = mix(0.56, 1.0, smoothstep(-0.55, 0.30, baseN.y));

        // 刀削硬棱明暗对比：暗折面深石板蓝 #172742 vs 受光脊面银蓝 #6c88ac
        float facetLit = clamp(ndl * 0.64 + geomNdl * 0.36, 0.0, 1.0);
        float facetShade = smoothstep(0.08, 0.78, facetLit);
        vec3 nightShadow = vec3(0.090, 0.153, 0.259); // #172742 暗折面深石板蓝
        vec3 nightLit = vec3(0.424, 0.533, 0.675);    // #6c88ac 受光脊面银蓝
        vec3 nightBase = mix(nightShadow, nightLit, facetShade);
        vec3 duskBase = mix(vec3(0.14, 0.15, 0.24), vec3(0.62, 0.48, 0.50), facetShade);
        vec3 dayBase = mix(vec3(0.22, 0.30, 0.40), vec3(0.74, 0.80, 0.88), facetShade);
        vec3 litBase = nightBase * uNight + duskBase * uDusk + dayBase * uSun;
        litBase = mix(litBase, nightBase, clamp(1.0 - (uNight + uDusk + uSun), 0.0, 1.0));

        vec3 texContrast = clamp((texCol - 0.5) * 1.65 + 0.5, 0.22, 1.42);
        vec3 texMod = mix(vec3(1.0), texContrast * 1.32, 0.62);
        vec3 col = litBase * texMod * strataTone * creviceAO * overhangAO;

        // 受光玄武岩折脊微弱矿物月光高光（强化硬棱立体感）
        vec3 halfV = normalize(moonDir + V);
        float ridgeSpec = pow(max(0.0, dot(N, halfV)), 26.0) * facetShade * creviceAO * 0.16;
        col += vec3(0.62, 0.78, 0.96) * ridgeSpec;

        // 干爽顶脊岩缝克制海崖暗苔
        float creviceNoise = vnoise3(vWorldPos * 0.88 + vec3(3.1, 0.0, 1.7));
        float ledgeUp = smoothstep(0.68, 0.92, baseN.y);
        float dryElev = smoothstep(-0.35, 0.95, vWorldPos.y);
        float mossMask = ledgeUp * dryElev * smoothstep(0.48, 0.84, creviceNoise) * 0.36;
        vec3 mossNight = vec3(0.11, 0.23, 0.22);
        vec3 mossDusk = vec3(0.22, 0.30, 0.22);
        vec3 mossDay = vec3(0.22, 0.38, 0.27);
        vec3 mossCol = mossNight * uNight + mossDusk * uDusk + mossDay * uSun;
        mossCol = mix(mossCol, mossNight, clamp(1.0 - (uNight + uDusk + uSun), 0.0, 1.0));
        col = mix(col, mossCol * (0.76 + ndl * 0.40), mossMask);

        // 水线深湿岩色自然吃进海面，彻底告别浮空飞碟白晕
        float fresnel = pow(1.0 - max(0.0, dot(N, V)), 3.2);
        float wetSpec = pow(max(0.0, dot(N, halfV)), 38.0) * wetBand * 0.22;
        col = mix(col, col * vec3(0.28, 0.38, 0.50) + vec3(0.012, 0.028, 0.062), wetBand * 0.82);
        col += vec3(0.50, 0.68, 0.88) * (wetSpec + fresnel * wetBand * 0.10);

        // 极锐收敛破碎浪沫水线（衰减系数 88.0 >= 64.0 + 高频破碎噪声 + 最高混合度 <= 0.26）
        float waveY = -3.28 + sin(vWorldPos.x * 0.75 + uTime * 1.45) * 0.09 + cos(vWorldPos.z * 0.65 - uTime * 1.1) * 0.07;
        float foamDist = abs(vWorldPos.y - waveY);
        float foamNoiseHi = vnoise3(vWorldPos * vec3(4.8, 3.2, 4.8) + vec3(uTime * 0.65, 0.0, -uTime * 0.45));
        float foamNoiseFine = vnoise3(vWorldPos * vec3(11.5, 6.0, 11.5) - vec3(uTime * 1.1, 0.0, uTime * 0.85));
        float foamBreakup = smoothstep(0.46, 0.84, foamNoiseHi * 0.62 + foamNoiseFine * 0.38);
        float foamEdge = exp(-foamDist * foamDist * 88.0) * foamBreakup;
        vec3 foamTint = mix(vec3(0.68, 0.82, 0.94), vec3(0.92, 0.82, 0.72), uDusk * 0.65);
        col = mix(col, foamTint, clamp(foamEdge * 0.26, 0.0, 0.26));

        // 仅点缀上方迎月硬棱的克制轮廓光（绝不泛白底裙）
        float topRim = smoothstep(-1.6, 1.8, vWorldPos.y) * smoothstep(0.18, 0.85, facetLit) * (0.30 + 0.70 * upFace);
        vec3 rimTint = mix(uRimColor, vec3(0.94, 0.80, 0.64), uDusk * 0.72);
        col += rimTint * (fresnel * 0.15 + pow(ndl, 3.6) * 0.14) * topRim;

        // 远景夜海大气透视柔融
        float distFade = clamp((-vWorldPos.z - 18.0) / 52.0, 0.0, 0.34);
        vec3 fogTint = mix(vec3(0.08, 0.17, 0.34), vec3(0.44, 0.32, 0.40), uDusk * 0.65);
        col = mix(col, fogTint, distFade);
        col += vec3(0.55, 0.70, 0.96) * uFlash * 0.38;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.iron, 2, 2),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: cloneOptTex(worldTex.roughness?.iron, 2, 2),
    color: 0x2a3548,
    emissive: 0x0e1828,
    emissiveIntensity: 0.16,
    roughness: 0.36,
    metalness: 0.80,
  }));
  const verdigrisMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    normalMap: cloneOptTex(worldTex.normals?.iron, 2, 2),
    normalScale: new THREE.Vector2(0.24, 0.24),
    color: 0x3b8984,
    emissive: 0x183e4e,
    emissiveIntensity: 0.36,
    roughness: 0.34,
    metalness: 0.48,
    clearcoat: 0.58,
    clearcoatRoughness: 0.24,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    roughness: 0.26,
    metalness: 0.86,
  }));
  const wetCobbleBase = worldTex.wetCobble();
  const wetStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(wetCobbleBase.map, 4, 2),
    normalMap: cloneOptTex(wetCobbleBase?.map?.userData?.normalMap || worldTex.normals?.cobble, 4, 2),
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughnessMap: cloneWorldTex(wetCobbleBase.roughnessMap, 4, 2),
    color: 0xdce6f5,
    roughness: 0.72,
    metalness: 0.12,
  }));
  rainReactiveMats.push({ mat: wetStoneMat, dryR: 0.74, wetR: 0.16 });

  const pathSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: limestonePathTex,
    normalMap: limestonePathTex?.userData?.normalMap || cloneOptTex(worldTex.normals?.cobble || worldTex.normals?.ashlar, 2, 2),
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: limestonePathTex?.userData?.roughnessMap || cloneOptTex(worldTex.roughness?.ashlar, 2, 2),
    color: 0xf0e6d6,
    roughness: 0.84,
    metalness: 0.03,
  }));
  rainReactiveMats.push({ mat: pathSlateMat, dryR: 0.84, wetR: 0.24 });

  /* ==========================================================================
   * 阶段一 · 精制：无垠镜面月海、拍岸白沫 Shader、海蚀悬崖与海蚀拱门礁石群
   * ========================================================================== */

  // 1.1 柔滑深海皇家蓝月光大海（彻底废弃高频铁丝网格贴图！双层错相低频涌浪法线 + #153366~#24508f 深海皇家蓝 + 远端距离 Alpha 无痕柔边淡出，100% 根除 y≈490 海面硬断层！）
  const createSilkyRoyalOcean = () => {
    const oceanW = 128;
    const oceanD = 66;
    const geo = tracker.geo(new THREE.PlaneGeometry(oceanW, oceanD, 56, 36));
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: new THREE.Vector2(oceanW, oceanD) },
        uDeepColor: { value: new THREE.Color(0x153366) },
        uMidColor: { value: new THREE.Color(0x24508f) },
        uShallowColor: { value: new THREE.Color(0x2f6cb0) },
        uSkyTint: { value: new THREE.Color(0x4b7cc2) },
        uMoonCol: { value: new THREE.Color(0xdceeff) },
        uSun: { value: 0.0 },
        uDusk: { value: 0.0 },
        uNight: { value: 1.0 },
        uRain: { value: 0.0 },
        uWind: { value: 0.25 },
        uFlash: { value: 0.0 },
        uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uRippleTime: { value: -10.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWind;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vSwell;
        void main() {
          vUv = uv;
          vec3 p = position;
          float spd = 0.72 + uWind * 0.65;
          // 柔和舒缓的大尺度海浪起伏
          float s1 = sin(p.x * 0.16 + p.z * 0.24 + uTime * (0.95 * spd)) * 0.075;
          float s2 = cos(p.z * 0.34 - p.x * 0.12 - uTime * (0.78 * spd)) * 0.055;
          float swell = s1 + s2;
          // 远端波幅收敛平稳，与 beach_far.webp 远海丝滑衔接
          float farQuiet = 1.0 - smoothstep(0.45, 0.95, uv.y);
          p.y += swell * farQuiet;
          vSwell = swell;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uSize;
        uniform vec3 uDeepColor;
        uniform vec3 uMidColor;
        uniform vec3 uShallowColor;
        uniform vec3 uSkyTint;
        uniform vec3 uMoonCol;
        uniform float uSun;
        uniform float uDusk;
        uniform float uNight;
        uniform float uRain;
        uniform float uWind;
        uniform float uFlash;
        uniform vec2 uRippleCenter;
        uniform float uRippleTime;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vSwell;

        // 连续有机平滑值噪声（打破一切周期网格感）
        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float fbmLow(vec2 p) {
          float v = 0.0;
          v += 0.56 * vnoise(p);
          v += 0.30 * vnoise(p * 1.92 + vec2(13.4, 7.1));
          v += 0.14 * vnoise(p * 3.45 - vec2(4.2, 11.8));
          return v;
        }

        void main() {
          vec2 wp = vWorldPos.xz;
          float t = uTime * (0.52 + uWind * 0.45);

          // 1. 双层错相低频有机涌浪法线（彻底告别铁丝网高频硬格子！）
          vec2 uvA = wp * vec2(0.15, 0.22) + vec2(t * 0.24, -t * 0.36);
          vec2 uvB = wp * vec2(0.24, 0.19) + vec2(-t * 0.21, -t * 0.28);
          float eps = 0.28;
          float hA0 = fbmLow(uvA);
          float hAx = fbmLow(uvA + vec2(eps, 0.0));
          float hAz = fbmLow(uvA + vec2(0.0, eps));
          float hB0 = fbmLow(uvB);
          float hBx = fbmLow(uvB + vec2(eps, 0.0));
          float hBz = fbmLow(uvB + vec2(0.0, eps));

          float dHx = ((hAx - hA0) * 0.60 + (hBx - hB0) * 0.40) / eps;
          float dHz = ((hAz - hA0) * 0.60 + (hBz - hB0) * 0.40) / eps;
          float bumpAmp = mix(0.24, 0.34, uRain);
          vec3 N = normalize(vec3(-dHx * bumpAmp, 1.0, -dHz * bumpAmp));

          // 2. 通透浪漫的皇家深海蓝基底（#153366 ~ #24508f ~ #2f6cb0），与远景 beach_far.webp 海面自然一体
          float shoreDepth = smoothstep(0.0, 0.36, vUv.y);
          float farDist = smoothstep(0.20, 0.88, vUv.y);
          vec3 baseOcean = mix(uShallowColor, uMidColor, shoreDepth);
          baseOcean = mix(baseOcean, uDeepColor, farDist * 0.62);

          // 昼/暮/夜自然色调平滑过渡（夜晚保持晶莹皇家海蓝绝不死黑）
          vec3 dayOcean = baseOcean * vec3(1.22, 1.28, 1.18);
          vec3 duskOcean = mix(baseOcean, vec3(0.32, 0.27, 0.46), 0.45);
          vec3 nightOcean = baseOcean * vec3(0.88, 0.94, 1.06);
          float wSum = max(0.001, uSun + uDusk + uNight);
          vec3 waterBody = (dayOcean * uSun + duskOcean * uDusk + nightOcean * uNight) / wSum;

          // 柔和浅海漫射波纹光泽
          float gentleWave = smoothstep(0.36, 0.78, hA0 * 0.55 + hB0 * 0.45);
          waterBody += mix(uMidColor, uShallowColor, 0.5) * gentleWave * 0.14;

          // 3. 柔和 Fresnel 海天折射 + 柔滑月光漫反射（零尖锐银白网格刺点）
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndotv = clamp(dot(N, V), 0.0, 1.0);
          float fresnel = 0.08 + 0.56 * pow(1.0 - ndotv, 2.8);
          vec3 col = mix(waterBody, uSkyTint, fresnel * 0.58);

          vec3 moonL = normalize(vec3(0.26, 0.48, -0.84));
          vec3 H = normalize(moonL + V);
          float moonBroad = pow(max(dot(N, H), 0.0), 16.0) * 0.26;
          float moonSoft = pow(max(dot(N, H), 0.0), 52.0) * 0.32;
          // 宽域柔和月华海道漫反射（贴合右侧灯塔与中央月光）
          float xCenter = abs(vWorldPos.x - 4.2 + (hA0 - 0.5) * 4.5);
          float moonDiffusePath = exp(-xCenter * xCenter / 180.0) * (0.35 + 0.65 * gentleWave);
          col += uMoonCol * (moonBroad + moonSoft * (0.45 + 0.55 * moonDiffusePath) + moonDiffusePath * 0.12);

          // 别墅暖灯与灯塔映水极柔和暖金倒影晕
          float villaGlow = exp(-pow((vWorldPos.x + 15.5) / 7.5, 2.0)) * smoothstep(0.45, 0.02, vUv.y);
          float towerGlow = exp(-pow((vWorldPos.x - 12.8) / 8.5, 2.0)) * smoothstep(0.55, 0.04, vUv.y);
          col += vec3(1.0, 0.80, 0.52) * (villaGlow * 0.14 + towerGlow * 0.16) * (0.6 + 0.4 * gentleWave) * (uNight * 0.85 + uDusk * 0.75);

          // 交互涟漪支持（water.triggerRipple 完整兼容）
          float dtR = uTime - uRippleTime;
          if (dtR > 0.0 && dtR < 3.0) {
            vec2 deltaM = (vUv - uRippleCenter) * uSize;
            float d = length(deltaM) / 28.0;
            float rad = dtR * 0.32;
            float fade = 1.0 - dtR / 3.0;
            float ring1 = smoothstep(0.036, 0.0, abs(d - rad)) * fade;
            float ring2 = smoothstep(0.026, 0.0, abs(d - rad * 0.66)) * fade * 0.52;
            col += vec3(0.84, 0.95, 1.0) * (ring1 + ring2) * 0.72;
          }

          col += vec3(0.65, 0.80, 1.0) * uFlash * 0.35;

          // 4. 【核心消断层】远端（vUv.y: 0.42 -> 0.98）与左右外缘柔和距离 Alpha 淡出，
          //    让 3D 近海无痕融汇进远景 beach_far.webp 海天画布，彻底消灭 y≈490 笔直硬断层！
          float farAlphaFade = 1.0 - smoothstep(0.38, 0.96, vUv.y);
          float sideAlphaFade = smoothstep(0.0, 0.09, vUv.x) * smoothstep(1.0, 0.91, vUv.x);
          float alpha = clamp(farAlphaFade * sideAlphaFade * 0.94, 0.0, 0.95);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, -3.4, -37.2);
    mesh.renderOrder = 1;
    let lastTime = 0;
    const skyDay = new THREE.Color(0x7fb4e8);
    const skyDusk = new THREE.Color(0xba829a);
    const skyNight = new THREE.Color(0x4a7bc2);
    const moonDay = new THREE.Color(0xfff6e0);
    const moonDusk = new THREE.Color(0xffcaa0);
    const moonNight = new THREE.Color(0xd8ecff);
    const tmpSky = new THREE.Color();
    const tmpMoon = new THREE.Color();

    return {
      mesh,
      triggerRipple(u = 0.5, v = 0.5) {
        mat.uniforms.uRippleCenter.value.set(u, v);
        mat.uniforms.uRippleTime.value = lastTime;
      },
      update(elapsed, env = {}) {
        lastTime = elapsed;
        const sun = env.sunFactor || 0;
        const dusk = env.duskFactor || 0;
        const night = env.nightFactor !== undefined ? env.nightFactor : 1;
        mat.uniforms.uTime.value = elapsed;
        mat.uniforms.uSun.value = sun;
        mat.uniforms.uDusk.value = dusk;
        mat.uniforms.uNight.value = night;
        mat.uniforms.uRain.value = env.rainIntensity || 0;
        mat.uniforms.uWind.value = env.windStrength ?? 0.25;
        mat.uniforms.uFlash.value = env.lightningFlash || 0;
        tmpSky.copy(skyDay).lerp(skyDusk, Math.min(1, dusk)).lerp(skyNight, Math.min(1, night));
        tmpMoon.copy(moonDay).lerp(moonDusk, Math.min(1, dusk)).lerp(moonNight, Math.min(1, night));
        mat.uniforms.uSkyTint.value.copy(tmpSky);
        mat.uniforms.uMoonCol.value.copy(tmpMoon);
      },
    };
  };
  const water = createSilkyRoyalOcean();
  group.add(water.mesh);

  // 1.1b 柔滑银蓝月光海道（低频柔和波纹与远端平滑淡出，无锯齿噪点）
  const moonRoadMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.58 },
      uColorCore: { value: new THREE.Color(0xedf6ff) },
      uColorEdge: { value: new THREE.Color(0x88bef8) },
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
      uniform vec3 uColorCore;
      uniform vec3 uColorEdge;
      varying vec2 vUv;
      void main() {
        float y = vUv.y;
        float centerShift = sin(y * 8.0 - uTime * 0.8) * 0.022 + (y - 0.5) * 0.12;
        float halfW = mix(0.28, 0.11, smoothstep(0.0, 0.90, y));
        float dx = abs(vUv.x - 0.5 - centerShift) / halfW;

        float envelope = exp(-dx * dx * 2.15);
        float coreBand = exp(-dx * dx * 6.2);
        // 低频丝滑横向月波光，零铁丝网格感
        float waveA = sin(y * 36.0 - uTime * 1.9 + sin(vUv.x * 11.0 + uTime * 0.8) * 1.4) * 0.5 + 0.5;
        float waveB = cos(y * 58.0 - uTime * 2.5 - vUv.x * 8.5) * 0.5 + 0.5;
        float ripples = pow(waveA * 0.62 + waveB * 0.38, 1.85);

        float fadeY = smoothstep(0.0, 0.20, y) * smoothstep(0.92, 0.42, y);
        vec3 col = mix(uColorEdge, uColorCore, clamp(coreBand * 0.72 + ripples * 0.30, 0.0, 1.0));
        float alpha = (envelope * (0.14 + ripples * 0.44) + coreBand * 0.18) * fadeY * uIntensity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.62));
      }
    `,
  }));
  const moonRoadGeo = tracker.geo(new THREE.PlaneGeometry(24, 52, 8, 24));
  moonRoadGeo.rotateX(-Math.PI * 0.5);
  const moonRoadMesh = new THREE.Mesh(moonRoadGeo, moonRoadMat);
  moonRoadMesh.position.set(5.4, -3.28, -34.5);
  group.add(moonRoadMesh);

  // 1.2 海岸线动态拍岸白沫波浪带（自定义 GLSL Shader，呼吸涌动轻拍礁底）
  const foamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.25 },
      uColor: { value: new THREE.Color(0xd2eeff) },
      uOpacity: { value: 0.48 },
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
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float speed = 1.05 + uWind * 1.2;
        float surge = sin(vUv.x * 18.0 + uTime * speed) * 0.11 + cos(vUv.x * 9.0 - uTime * 0.75) * 0.08;
        float band1 = exp(-pow((vUv.y - (0.34 + surge)) * 6.0, 2.0));
        float band2 = exp(-pow((vUv.y - (0.68 - surge * 0.75)) * 4.8, 2.0)) * 0.65;
        float lace = 0.60 + 0.40 * sin(vUv.x * 46.0 - uTime * 1.8) * cos(vUv.y * 16.0 + uTime * 1.3);
        float edgeX = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        float alpha = (band1 + band2) * lace * edgeX * uOpacity;
        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.78));
      }
    `,
  }));
  const coastFoamGeo = tracker.geo(new THREE.PlaneGeometry(58, 7.6, 32, 4));
  coastFoamGeo.rotateX(-Math.PI * 0.5);
  const coastFoam = new THREE.Mesh(coastFoamGeo, foamMat);
  coastFoam.position.set(1.5, -3.26, -8.4);
  group.add(coastFoam);

  // 1.3 远海水平线月虹极光倒影带（灯塔魔导调频后点亮天海辉映！）
  const horizonAuroraMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.14 },
      uColA: { value: new THREE.Color(0x38bdf8) },
      uColB: { value: new THREE.Color(0xa78bfa) },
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
      uniform vec3 uColA;
      uniform vec3 uColB;
      varying vec2 vUv;
      void main() {
        float xFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float yFade = exp(-pow((vUv.y - 0.5) * 3.8, 2.0));
        float wave = 0.5 + 0.5 * sin(vUv.x * 16.0 - uTime * 1.1 + sin(vUv.x * 5.0 + uTime * 0.5));
        float shimmer = 0.76 + 0.24 * sin(vUv.x * 38.0 + uTime * 2.2);
        vec3 col = mix(uColA, uColB, 0.35 + 0.45 * sin(vUv.x * 7.0 + uTime * 0.6));
        float alpha = xFade * yFade * wave * shimmer * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const horizonAuroraGeo = tracker.geo(new THREE.PlaneGeometry(92, 11));
  horizonAuroraGeo.rotateX(-Math.PI * 0.5);
  const horizonAurora = new THREE.Mesh(horizonAuroraGeo, horizonAuroraMat);
  horizonAurora.position.set(2, -3.22, -46);
  group.add(horizonAurora);

  // 1.4 彻底拆除遮挡远景海平面的 6 块纯色平涂折纸山坡，完整释放浪漫璀璨的 beach_far.webp 海天远景
  const coastalRidgeMats = [];

  // 远航曲龙骨帆船（曲线龙骨上翘船艏/船尾 + 柔和贴水接触倒影与 V 形白浪尾流；航道移至海蚀拱门左侧辽阔远海负空间 x∈[-10,-3], z=-44）
  const shipGroup = new THREE.Group();
  const buildCurvedKeelHullGeo = () => {
    const uSegs = 20;
    const vSegs = 8;
    const verts = [];
    const uvs = [];
    const indices = [];
    const halfLen = 1.48;
    const maxBeam = 0.44;
    const hullDepth = 0.36;

    // 侧舷曲龙骨网格：左右舷分别构面
    for (const side of [-1, 1]) {
      const baseVert = verts.length / 3;
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = (iu / uSegs) * 2 - 1; // -1 船尾 -> +1 船艏
        // 上翘船艏与柔和抬升船尾舷弧线（Sheer Line）
        const sheerY = 0.14 + (u > 0 ? Math.pow(u, 2.2) * 0.32 : Math.pow(-u, 2.0) * 0.15);
        // 龙骨底线（中段吃水深、船艏优雅上翘收尖）
        const keelY = -hullDepth * Math.pow(Math.max(0.0, 1.0 - Math.pow(Math.max(0, u), 2.8) * 0.92), 0.75) + (u < -0.6 ? (-u - 0.6) * 0.25 : 0);
        // 船宽剖面（船艏锐尖、中段丰满、船尾收窄方艉）
        const beamFactor = u >= 0
          ? Math.pow(Math.max(0.0, 1.0 - Math.pow(u, 1.65)), 0.72)
          : (0.48 + 0.52 * Math.pow(Math.max(0.0, 1.0 - Math.pow(-u, 1.9)), 0.72));
        const halfW = maxBeam * beamFactor;
        const x = u * halfLen;

        for (let iv = 0; iv <= vSegs; iv++) {
          const v = iv / vSegs; // 0 龙骨底 -> 1 船舷顶缘
          const y = keelY + (sheerY - keelY) * v;
          const z = side * halfW * Math.sin(v * Math.PI * 0.56);
          verts.push(x, y, z);
          uvs.push(iu / uSegs, v);
        }
      }
      const stride = vSegs + 1;
      for (let iu = 0; iu < uSegs; iu++) {
        for (let iv = 0; iv < vSegs; iv++) {
          const a = baseVert + iu * stride + iv;
          const b = a + stride;
          const c = b + 1;
          const d = a + 1;
          if (side > 0) {
            indices.push(a, b, c, a, c, d);
          } else {
            indices.push(a, c, b, a, d, c);
          }
        }
      }
    }

    // 封闭甲板面（左右船舷顶缘缝合）
    const deckBase = verts.length / 3;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1;
      const sheerY = 0.12 + (u > 0 ? Math.pow(u, 2.2) * 0.30 : Math.pow(-u, 2.0) * 0.14);
      const beamFactor = u >= 0
        ? Math.pow(Math.max(0.0, 1.0 - Math.pow(u, 1.65)), 0.72)
        : (0.48 + 0.52 * Math.pow(Math.max(0.0, 1.0 - Math.pow(-u, 1.9)), 0.72));
      const halfW = maxBeam * beamFactor * 0.96;
      const x = u * halfLen;
      verts.push(x, sheerY, -halfW, x, sheerY, halfW);
      uvs.push(iu / uSegs, 0, iu / uSegs, 1);
    }
    for (let iu = 0; iu < uSegs; iu++) {
      const a = deckBase + iu * 2;
      const b = a + 1;
      const c = a + 3;
      const d = a + 2;
      indices.push(a, b, c, a, c, d);
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return tracker.geo(g);
  };

  const hullMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263856,
    emissive: 0x101d34,
    emissiveIntensity: 0.20,
    roughness: 0.72,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));
  const hull = new THREE.Mesh(buildCurvedKeelHullGeo(), hullMat);

  // 船尾微抬木舱房与船艏斜桅（Bowsprit）
  const cabin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.24, 0.44)), weatheredWoodMat);
  cabin.position.set(-0.62, 0.24, 0);
  const bowsprit = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.028, 0.92, 6)), weatheredWoodMat);
  bowsprit.rotation.z = -Math.PI * 0.40;
  bowsprit.position.set(1.62, 0.48, 0);

  const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.042, 2.55, 7)), weatheredWoodMat);
  mast.position.set(0.06, 1.38, 0);
  const boom = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 1.35, 6)), weatheredWoodMat);
  boom.rotation.z = Math.PI * 0.5;
  boom.position.set(-0.58, 0.56, 0);

  // 迎风饱满的月影银蓝弧弯主帆与三角前帆（绝不纯白过曝）
  const mainSailShape = new THREE.Shape();
  mainSailShape.moveTo(0, 0);
  mainSailShape.quadraticCurveTo(-0.78, 0.06, -1.24, 0.04);
  mainSailShape.quadraticCurveTo(-0.72, 1.05, -0.02, 2.02);
  mainSailShape.closePath();
  const mainSailGeo = tracker.geo(new THREE.ShapeGeometry(mainSailShape, 12));
  const msPos = mainSailGeo.attributes.position;
  for (let i = 0; i < msPos.count; i++) {
    const sx = msPos.getX(i);
    const sy = msPos.getY(i);
    const belly = Math.sin((sy / 2.02) * Math.PI) * Math.sin(Math.min(1, Math.abs(sx) / 1.24) * Math.PI * 0.85) * 0.22;
    msPos.setZ(i, belly);
  }
  msPos.needsUpdate = true;
  mainSailGeo.computeVertexNormals();

  const jibShape = new THREE.Shape();
  jibShape.moveTo(0, 0);
  jibShape.lineTo(1.16, 0.06);
  jibShape.quadraticCurveTo(0.46, 0.92, 0.0, 1.78);
  jibShape.closePath();
  const jibGeo = tracker.geo(new THREE.ShapeGeometry(jibShape, 10));
  const jbPos = jibGeo.attributes.position;
  for (let i = 0; i < jbPos.count; i++) {
    const sx = jbPos.getX(i);
    const sy = jbPos.getY(i);
    jbPos.setZ(i, Math.sin((sy / 1.78) * Math.PI) * Math.sin(Math.min(1, sx / 1.16) * Math.PI * 0.85) * 0.16);
  }
  jbPos.needsUpdate = true;
  jibGeo.computeVertexNormals();

  const sailMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ea9cc,
    emissive: 0x1e3558,
    emissiveIntensity: 0.18,
    side: THREE.DoubleSide,
    roughness: 0.82,
  }));
  const sail = new THREE.Mesh(mainSailGeo, sailMat);
  sail.position.set(0.04, 0.56, 0.0);
  const jibSail = new THREE.Mesh(jibGeo, sailMat);
  jibSail.position.set(0.14, 0.52, 0.0);

  // 柔和贴水接触倒影 + 船尾动态 V 形白浪尾流 Shader（彻底消除悬浮塑料船感）
  const shipWakeMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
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
      varying vec2 vUv;
      void main() {
        // vUv.x: 0 尾流远端 -> 1 船艏前方; vUv.y: 0..1 船侧宽
        float lx = (vUv.x - 0.72) * 1.45; // 船体中心约在 vUv.x = 0.72
        float ly = (vUv.y - 0.5) * 2.0;

        // 1. 船底柔和暗色贴水接触倒影
        float reflDist = length(vec2(lx * 2.1, ly * 4.2));
        float contactRefl = exp(-reflDist * reflDist * 2.2) * 0.42;

        // 2. 船艏水线微浪 + 向船尾展开的 V 形白沫尾流
        float behind = clamp((0.76 - vUv.x) / 0.76, 0.0, 1.0);
        float vSpread = 0.07 + behind * 0.62;
        float armDist = abs(abs(ly) - vSpread);
        float ripple = 0.68 + 0.32 * sin(vUv.x * 34.0 + uTime * 3.2 + sin(ly * 12.0));
        float vArm = exp(-pow(armDist / (0.045 + behind * 0.065), 2.0)) * smoothstep(0.0, 0.14, behind) * (1.0 - smoothstep(0.62, 1.0, behind));
        float bowWave = exp(-pow(length(vec2((vUv.x - 0.86) * 5.2, ly * 4.5)), 2.0)) * 0.45;
        float foamAlpha = clamp((vArm * 0.52 + bowWave * 0.45) * ripple, 0.0, 0.55);

        vec3 reflCol = vec3(0.06, 0.14, 0.28);
        vec3 foamCol = vec3(0.80, 0.91, 1.0);
        float totalAlpha = clamp(contactRefl + foamAlpha, 0.0, 0.65);
        if (totalAlpha < 0.01) discard;
        vec3 col = mix(reflCol, foamCol, clamp(foamAlpha / max(0.01, totalAlpha), 0.0, 1.0));
        gl_FragColor = vec4(col, totalAlpha);
      }
    `,
  }));
  const shipWakeGeo = tracker.geo(new THREE.PlaneGeometry(7.2, 2.8));
  shipWakeGeo.rotateX(-Math.PI * 0.5);
  const shipWake = new THREE.Mesh(shipWakeGeo, shipWakeMat);
  shipWake.position.set(-1.55, -0.04, 0);

  const mastLampMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd27d,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const mastLamp = new THREE.Sprite(mastLampMat);
  mastLamp.position.set(0.06, 2.62, 0);
  mastLamp.scale.set(0.24, 0.24, 1);

  shipGroup.add(hull, cabin, bowsprit, mast, boom, sail, jibSail, shipWake, mastLamp);
  shipGroup.scale.setScalar(0.86);
  shipGroup.position.set(-6.8, -3.18, -44.0);
  group.add(shipGroup);

  // 1.5 多平面断层切面 + 36° 硬棱法线阈值雕塑海岸玄武岩/灰岩拱门与瘦削海蚀礁崖群（轮廓对齐 beach_far.webp，告别馒头与充气轮胎！）
  const seaStacksGroup = new THREE.Group();
  const reefHaloMats = [];
  // 彻底撤除海蚀礁岩底部叠加发光圆盘（消除底部浮空飞碟白光晕，由水线深湿岩色与锐收破碎浪沫自然融海）
  const createReefHalo = () => {};

  // 36° 折角硬棱阈值法线构造器（夹角 < 36° 顺滑过渡，>= 36° 保留刀劈斧凿般海岸玄武岩/灰岩断层硬棱，彻底淘汰全平滑馒头！）
  const applyCreaseNormals = (rawGeo, creaseDeg = 36) => {
    const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (rawGeo.index) rawGeo.dispose();
    const pos = geo.attributes.position;
    const triCount = Math.floor(pos.count / 3);
    const faceNormals = new Float32Array(triCount * 3);
    const uvs = new Float32Array(pos.count * 2);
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
      fn.crossVectors(e1, e2);
      const len = fn.length();
      if (len > 1e-8) fn.divideScalar(len);
      else fn.set(0, 1, 0);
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
          uvs[vi * 2] = vx * 0.25 + 0.5;
          uvs[vi * 2 + 1] = vz * 0.25 + 0.5;
        } else if (ax >= az) {
          uvs[vi * 2] = vz * 0.25 + 0.5;
          uvs[vi * 2 + 1] = vy * 0.30 + 0.5;
        } else {
          uvs[vi * 2] = vx * 0.25 + 0.5;
          uvs[vi * 2 + 1] = vy * 0.30 + 0.5;
        }
      }
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

    const buckets = new Map();
    for (let i = 0; i < pos.count; i++) {
      const key = `${Math.round(pos.getX(i) * 320)},${Math.round(pos.getY(i) * 320)},${Math.round(pos.getZ(i) * 320)}`;
      let list = buckets.get(key);
      if (!list) {
        list = [];
        buckets.set(key, list);
      }
      list.push(i);
    }

    const normals = new Float32Array(pos.count * 3);
    const creaseCos = Math.cos((creaseDeg * Math.PI) / 180);
    for (let i = 0; i < pos.count; i++) {
      const t = Math.floor(i / 3);
      const fnx = faceNormals[t * 3];
      const fny = faceNormals[t * 3 + 1];
      const fnz = faceNormals[t * 3 + 2];
      const key = `${Math.round(pos.getX(i) * 320)},${Math.round(pos.getY(i) * 320)},${Math.round(pos.getZ(i) * 320)}`;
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
    return geo;
  };

  // 确定性非周期 3D fBm 岩石雕刻噪声（彻底淘汰周期性锯齿轮胎横纹）
  const hash3Beach = (ix, iy, iz, seed) => {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647) + Math.imul(seed, 1274126177);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const noise3Beach = (x, y, z, seed) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fy = y - iy;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const uz = fz * fz * (3 - 2 * fz);
    const n000 = hash3Beach(ix, iy, iz, seed);
    const n100 = hash3Beach(ix + 1, iy, iz, seed);
    const n010 = hash3Beach(ix, iy + 1, iz, seed);
    const n110 = hash3Beach(ix + 1, iy + 1, iz, seed);
    const n001 = hash3Beach(ix, iy, iz + 1, seed);
    const n101 = hash3Beach(ix + 1, iy, iz + 1, seed);
    const n011 = hash3Beach(ix, iy + 1, iz + 1, seed);
    const n111 = hash3Beach(ix + 1, iy + 1, iz + 1, seed);
    const nx00 = n000 + (n100 - n000) * ux;
    const nx10 = n010 + (n110 - n010) * ux;
    const nx01 = n001 + (n101 - n001) * ux;
    const nx11 = n011 + (n111 - n011) * ux;
    return (nx00 + (nx10 - nx00) * uy) + ((nx01 + (nx11 - nx01) * uy) - (nx00 + (nx10 - nx00) * uy)) * uz;
  };
  const fbm3Beach = (x, y, z, seed) => (
    noise3Beach(x, y, z, seed) * 0.56 +
    noise3Beach(x * 2.07 + 4.3, y * 2.03 - 2.9, z * 2.11 + 5.7, seed + 29) * 0.29 +
    noise3Beach(x * 4.19 - 3.1, y * 4.13 + 7.4, z * 4.23 - 4.8, seed + 67) * 0.15
  );

  // 多平面断层切面 + 36° 硬棱法线雕塑瘦削海岸玄武岩/灰岩崖体构造器（所有海礁基部深插海底 y < -4.2！）
  const makeSculptedRockGeo = (rx, ry, rz, seed, dispAmp = 0.28, sinkDepth = 2.0) => {
    const base = new THREE.IcosahedronGeometry(1.0, 3);
    const geo = base.index ? base.toNonIndexed() : base;
    if (base.index) base.dispose();
    const pos = geo.attributes.position;
    const sdInt = Math.floor(seed * 37) + 19;
    const rngR = makeRng(sdInt * 97 + 13);

    // 8 道海岸断层劈裂平面（6 道陡峭斜立崖壁切面 + 2 道峭拔折脊顶面，锐利硬切削出玄武岩棱脊）
    const planes = [];
    for (let p = 0; p < 6; p++) {
      const th = (p / 6) * Math.PI * 2 + (rngR() - 0.5) * 0.52;
      const ph = 0.86 + rngR() * 0.52;
      planes.push({
        nx: Math.cos(th) * Math.sin(ph),
        ny: Math.cos(ph) * 0.34,
        nz: Math.sin(th) * Math.sin(ph),
        d: 0.48 + rngR() * 0.22,
        cut: 0.92,
      });
    }
    for (let p = 0; p < 2; p++) {
      const th = rngR() * Math.PI * 2;
      const tilt = 0.34 + rngR() * 0.36;
      planes.push({
        nx: Math.cos(th) * Math.sin(tilt),
        ny: Math.cos(tilt),
        nz: Math.sin(th) * Math.sin(tilt),
        d: 0.54 + rngR() * 0.18,
        cut: 0.90,
      });
    }

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const n1 = fbm3Beach(x * 1.65 + seed * 0.7, y * 1.85 - seed * 0.4, z * 1.65 + seed * 0.5, sdInt);
      const ridge = 1.0 - Math.abs(noise3Beach(x * 2.6 - seed, y * 2.4, z * 2.6 + seed, sdInt + 53) * 2.0 - 1.0);
      // 阶梯状非周期海岸岩层
      const stepFrac = (y + (n1 - 0.5) * 0.18) * 3.2;
      const stepShelf = (Math.floor(stepFrac) + Math.min(1, Math.max(0, (stepFrac - Math.floor(stepFrac) - 0.62) / 0.38))) / 3.2;
      const radial = 0.80 + (n1 - 0.42) * dispAmp * 1.9 + ridge * 0.18;

      x *= radial;
      y = y * 0.74 + stepShelf * 0.26;
      z *= radial;

      // 多平面断层硬切，削去一切圆球鼓包
      for (let p = 0; p < planes.length; p++) {
        const pl = planes[p];
        const dot = x * pl.nx + y * pl.ny + z * pl.nz;
        if (dot > pl.d) {
          const excess = (dot - pl.d) * pl.cut;
          x -= pl.nx * excess;
          y -= pl.ny * excess;
          z -= pl.nz * excess;
        }
      }

      // 瘦削挺拔向上收尖 + 基部深插海底（y < 0 顺滑延展深扎水下，杜绝浮海）
      const taper = y > 0 ? Math.max(0.40, 1.0 - y * 0.42) : (1.0 + Math.abs(y) * 0.30);
      const subY = y < 0 ? (y * Math.max(ry * 1.25, sinkDepth)) : (y * ry * 1.02 * (0.90 + n1 * 0.18));
      pos.setXYZ(i, x * rx * taper, subY, z * rz * taper);
    }
    pos.needsUpdate = true;
    return tracker.geo(applyCreaseNormals(geo, 34));
  };

  // 断层平阶海岸礁裙构造器（供灯塔海角基座使用，基部深扎海底 y < -4.5）
  const makeStratifiedLedgeGeo = (rx, ry, rz, seed) => {
    const base = new THREE.IcosahedronGeometry(1.0, 3);
    const geo = base.index ? base.toNonIndexed() : base;
    if (base.index) base.dispose();
    const pos = geo.attributes.position;
    const sdInt = Math.floor(seed * 41) + 31;
    const rngL = makeRng(sdInt * 83 + 7);
    const planes = [];
    for (let p = 0; p < 6; p++) {
      const th = (p / 6) * Math.PI * 2 + (rngL() - 0.5) * 0.48;
      const ph = 0.75 + rngL() * 0.55;
      planes.push({
        nx: Math.cos(th) * Math.sin(ph),
        ny: Math.cos(ph) * 0.30,
        nz: Math.sin(th) * Math.sin(ph),
        d: 0.60 + rngL() * 0.18,
      });
    }
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const n1 = fbm3Beach(x * 1.7 + seed, y * 1.9, z * 1.7 - seed, sdInt);
      const chip = 0.84 + n1 * 0.28;
      x *= chip;
      z *= chip;
      for (let p = 0; p < planes.length; p++) {
        const pl = planes[p];
        const dot = x * pl.nx + y * pl.ny + z * pl.nz;
        if (dot > pl.d) {
          const excess = (dot - pl.d) * 0.88;
          x -= pl.nx * excess;
          y -= pl.ny * excess;
          z -= pl.nz * excess;
        }
      }
      const capY = 0.44 + (n1 - 0.5) * 0.06;
      if (y > capY) y = capY + (y - capY) * 0.12;
      const flare = y < 0 ? (1.0 + Math.abs(y) * 0.26) : (1.0 - Math.max(0, y) * 0.14);
      const subY = y < 0 ? (y * Math.max(ry * 1.35, 2.2)) : (y * ry);
      pos.setXYZ(i, x * rx * flare, subY, z * rz * flare);
    }
    pos.needsUpdate = true;
    return tracker.geo(applyCreaseNormals(geo, 34));
  };

  // 不对称崩落断层海蚀礁拱构造器（体量缩小 22% 避开死压希尔维亚头顶 + 8 棱刀削多面截面 + 不对称西低东峭崩落轮廓 + 双脚深插海底 y < -5.2）
  const createContinuousSeaArchGeo = (seed = 314) => {
    // 较 R4 缩小约 22%，且改为不对称西阶崩落 + 东侧峭壁主肩的天然海蚀断层拱轮廓
    const spine = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.42, -2.15, 0.22),
      new THREE.Vector3(-2.78, 0.32, 0.16),
      new THREE.Vector3(-2.06, 1.88, 0.10),
      new THREE.Vector3(-1.02, 2.74, 0.02),
      new THREE.Vector3(0.08, 3.06, -0.02),
      new THREE.Vector3(1.24, 3.74, -0.08),
      new THREE.Vector3(2.18, 2.48, -0.14),
      new THREE.Vector3(2.86, 0.62, -0.20),
      new THREE.Vector3(3.48, -2.15, -0.28),
    ]);
    const uSegs = 34;
    const vSegs = 8; // 8 棱刀削岩石多面体截面（彻底告别光滑橡皮泥弯管！）
    const verts = [];
    const indices = [];
    const pt = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const binorm = new THREE.Vector3(0, 0, 1);
    const sideDir = new THREE.Vector3();
    const upDir = new THREE.Vector3();
    const sdInt = Math.floor(seed * 17) + 101;
    const rngA = makeRng(sdInt * 53 + 11);

    // 8 道强力海岸玄武岩解理断层平面（削出刀削面向镜头的斜棱、崩落缺口与不对称峭脊）
    const archPlanes = [
      { nx: 0.16, ny: 0.14, nz: 0.98, d: 0.88, cut: 0.90 },   // 右前倾刀削受光立面
      { nx: -0.22, ny: 0.10, nz: 0.97, d: 0.92, cut: 0.88 },  // 左前倾折面形成纵向中心硬脊
      { nx: -0.06, ny: 0.12, nz: -0.99, d: 0.94, cut: 0.88 }, // 背海崖壁切面
      { nx: -0.26, ny: 0.96, nz: 0.06, d: 3.42, cut: 0.92 },  // 西侧崩落斜阶顶面
      { nx: 0.18, ny: 0.98, nz: -0.05, d: 4.18, cut: 0.90 },  // 东肩高峭平脊顶面
      { nx: -0.86, ny: 0.51, nz: 0.08, d: 3.38, cut: 0.88 },  // 西侧外斜崖切面
      { nx: 0.84, ny: 0.54, nz: -0.08, d: 3.68, cut: 0.88 },  // 东侧峭立崖壁切面
      { nx: -0.58, ny: 0.81, nz: 0.05, d: 2.86, cut: 0.84 },  // 西肩中部崩塌断层缺口
    ];

    // 棱角分明的削方岩石多边形截面
    const profileAngleWarp = [];
    for (let iv = 0; iv <= vSegs; iv++) {
      const ang = (iv / vSegs) * Math.PI * 2 + 0.18;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const facetX = Math.sign(ca) * Math.pow(Math.abs(ca), 0.62);
      const facetZ = Math.sign(sa) * Math.pow(Math.abs(sa), 0.62);
      const cornerBump = (iv === vSegs) ? profileAngleWarp[0][2] : (0.82 + rngA() * 0.34);
      profileAngleWarp.push([facetX, facetZ, cornerBump]);
    }

    for (let iu = 0; iu <= uSegs; iu++) {
      const t = iu / uSegs;
      spine.getPoint(t, pt);
      spine.getTangent(t, tangent).normalize();
      sideDir.crossVectors(tangent, binorm).normalize();
      upDir.crossVectors(sideDir, tangent).normalize();

      // 不对称崩落体量：拱桥中段纤峭带崩裂收窄、西脚粗稳错阶、东肩厚重峭拔
      const endFlare = Math.pow(Math.abs(t - 0.46) * 2.0, 1.95);
      const crumbleNotch = 1.0 - 0.24 * Math.exp(-Math.pow((t - 0.42) / 0.10, 2.0));
      const eastMass = 1.0 + Math.max(0, t - 0.52) * 0.34;
      const radSide = (0.48 + endFlare * 0.78) * crumbleNotch * eastMass;
      const radDepth = (0.58 + endFlare * 0.52) * (0.92 + 0.14 * eastMass);

      for (let iv = 0; iv <= vSegs; iv++) {
        const [fx, fz, cb] = profileAngleWarp[iv];
        const rxL = fx * radSide * cb;
        const rzL = fz * radDepth;

        const wx0 = pt.x + sideDir.x * rxL + upDir.x * rzL;
        const wy0 = pt.y + sideDir.y * rxL + upDir.y * rzL;
        const wz0 = pt.z + sideDir.z * rxL + upDir.z * rzL;

        const n1 = fbm3Beach(wx0 * 0.64 + 3.7, wy0 * 0.78 - 1.9, wz0 * 0.64 + 5.2, sdInt);
        const ridge = 1.0 - Math.abs(noise3Beach(wx0 * 1.25 - 2.1, wy0 * 1.12, wz0 * 1.25 + 4.4, sdInt + 47) * 2.0 - 1.0);
        const rockScale = 0.76 + n1 * 0.38 + ridge * 0.22;

        let wx = pt.x + (sideDir.x * rxL + upDir.x * rzL) * rockScale;
        let wy = pt.y + (sideDir.y * rxL + upDir.y * rzL) * rockScale;
        let wz = pt.z + (sideDir.z * rxL + upDir.z * rzL) * rockScale;

        // 强烈阶梯状沉积岩错台
        const stepF = (wy + (n1 - 0.5) * 0.34) * 1.05;
        const stepY = (Math.floor(stepF) + Math.min(1, Math.max(0, (stepF - Math.floor(stepF) - 0.60) / 0.40))) / 1.05;
        wy = wy * 0.78 + stepY * 0.22;

        // 多平面断层硬切
        for (let p = 0; p < archPlanes.length; p++) {
          const pl = archPlanes[p];
          const dot = wx * pl.nx + wy * pl.ny + wz * pl.nz;
          if (dot > pl.d) {
            const excess = (dot - pl.d) * pl.cut;
            wx -= pl.nx * excess;
            wy -= pl.ny * excess;
            wz -= pl.nz * excess;
          }
        }

        // 水线脚部稳扎海底裙脚（深插至 local y <= -2.1 -> world y <= -5.55 < -4.2）
        if (wy < 0.15) {
          const footSpread = (0.15 - wy) * 0.28;
          wx += Math.sign(pt.x || 1) * footSpread * 0.46;
          wz += fz * footSpread * 0.38;
        }

        verts.push(wx, wy, wz);
      }
    }

    const stride = vSegs + 1;
    for (let iu = 0; iu < uSegs; iu++) {
      for (let iv = 0; iv < vSegs; iv++) {
        const a = iu * stride + iv;
        const b = a + stride;
        const c = b + 1;
        const d = a + 1;
        indices.push(a, b, c, a, c, d);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setIndex(indices);
    return tracker.geo(applyCreaseNormals(g, 34));
  };

  // 岩缝苔藓与细密海风灌木簇构造器（柔和鼠尾草绿 + 粉蓝绣球，零电光蓝）
  const reefFloraAnimators = [];
  const reefCreviceGrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x456e55,
    emissive: 0x163024,
    emissiveIntensity: 0.22,
    roughness: 0.86,
    side: THREE.DoubleSide,
  }));
  const reefCreviceBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2d8ee,
    emissive: 0x628bb8,
    emissiveIntensity: 0.14,
    roughness: 0.72,
  }));
  const softenBlueFoliageCluster = (cluster, styleName) => {
    if (!cluster || styleName !== 'frostBloom' || !softCoastalHydrangeaTex) return;
    cluster.traverse((ch) => {
      if (ch && ch.isMesh && ch.material && ch.material.depthWrite !== false) {
        if (ch.material.alphaTest >= 0.2 && ch.material.map) {
          ch.material.map = softCoastalHydrangeaTex;
          ch.material.roughness = 0.86;
          ch.material.needsUpdate = true;
        }
      }
    });
  };
  const addReefCreviceFlora = (parent, spots, seedBase = 710) => {
    spots.forEach(([fx, fy, fz, scale, style], idx) => {
      const resolvedStyle = style || (idx % 2 === 0 ? 'ivy' : 'frostBloom');
      if (typeof H.createLayeredFoliageCluster === 'function') {
        const shrub = H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: resolvedStyle,
          width: 0.82 * scale,
          height: 0.50 * scale,
          depth: 0.66 * scale,
          layers: 5,
          swayAmp: 0.056,
          seed: seedBase + idx * 17,
          withShadow: false,
        });
        softenBlueFoliageCluster(shrub, resolvedStyle);
        shrub.position.set(fx, fy - 0.08, fz);
        shrub.rotation.z = -0.10;
        parent.add(shrub);
        reefFloraAnimators.push(shrub);
      }
      const tuftGroup = new THREE.Group();
      tuftGroup.position.set(fx, fy - 0.05, fz);
      const rngT = makeRng(seedBase * 13 + idx * 97);
      for (let b = 0; b < 5; b++) {
        const a = (b / 5) * Math.PI * 2 + rngT() * 0.5;
        const bh = (0.30 + rngT() * 0.24) * scale;
        const blade = new THREE.Mesh(
          tracker.geo(new THREE.PlaneGeometry(0.14 * scale, bh, 1, 2)),
          reefCreviceGrassMat
        );
        blade.position.set(Math.cos(a) * 0.13 * scale, bh * 0.42, Math.sin(a) * 0.10 * scale);
        blade.rotation.set((rngT() - 0.5) * 0.35, a, -0.18 + (rngT() - 0.5) * 0.25);
        tuftGroup.add(blade);
      }
      if (idx % 2 === 1) {
        for (let fl = 0; fl < 3; fl++) {
          const dot = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048 * scale, 0)), reefCreviceBloomMat);
          dot.position.set((rngT() - 0.5) * 0.32 * scale, (0.22 + rngT() * 0.16) * scale, (rngT() - 0.5) * 0.24 * scale);
          tuftGroup.add(dot);
        }
      }
      parent.add(tuftGroup);
    });
  };

  // (a) 不对称崩落断层海蚀拱门礁崖（体量缩小 22% 并微东移至 x=2.45 避开希尔维亚头顶，刀削硬棱 + 崩落东肩 + 双脚深扎海底）
  const archReef = new THREE.Group();
  archReef.position.set(2.45, -3.45, -22.2);
  const archMainMesh = new THREE.Mesh(createContinuousSeaArchGeo(314), moonlitReefMat);
  archReef.add(archMainMesh);
  // 不对称崩落岩礁扶壁与水下暗礁尾（深插 y < -4.8 彻底扎根海底）
  const archFlankReefs = [
    { x: -3.55, y: 0.24, z: 0.30, rx: 1.24, ry: 0.78, rz: 0.92, s: 9.4 },
    { x: 3.68, y: 0.56, z: -0.34, rx: 1.48, ry: 1.22, rz: 1.04, s: 10.6 },
    { x: 1.98, y: 2.38, z: -0.22, rx: 0.92, ry: 1.45, rz: 0.78, s: 11.9 },
  ];
  archFlankReefs.forEach((n) => {
    const rock = new THREE.Mesh(makeSculptedRockGeo(n.rx, n.ry, n.rz, n.s, 0.30, 2.2), moonlitReefMat);
    rock.position.set(n.x, n.y, n.z);
    archReef.add(rock);
  });
  // 贴嵌于缩小后不对称断层拱脊上的克制海岸暗苔草丛
  addReefCreviceFlora(archReef, [
    [-1.08, 3.04, 0.04, 0.52, 'ivy'],
    [1.18, 4.02, -0.08, 0.60, 'oak'],
    [2.16, 3.36, -0.16, 0.50, 'ivy'],
    [-2.14, 2.28, 0.10, 0.46, 'frostBloom'],
  ], 710);
  seaStacksGroup.add(archReef);
  createReefHalo(2.45, -22.2, 4.2, 1.9);

  // (b) 刀削断层海蚀岩崖群（左侧礁岩强化硬棱切面 + 全部基部深插至世界 y < -4.8）
  const reefClusterSpecs = [
    // 左侧中远海刀削断层海蚀礁岬
    {
      x: -12.6, z: -21.4, haloX: 3.6, haloZ: 2.0,
      parts: [
        [0.0, 0.72, 0.0, 1.80, 1.42, 1.22, 12.1],
        [-1.55, 1.18, -0.28, 1.26, 1.62, 0.96, 13.7],
        [1.45, 0.38, 0.32, 1.18, 0.80, 0.86, 15.2],
        [-2.85, 0.28, 0.18, 1.08, 0.68, 0.80, 16.8],
      ],
      ledges: [],
      flora: [
        [-1.48, 2.18, -0.22, 0.56, 'ivy'],
        [0.10, 1.56, 0.04, 0.52, 'frostBloom'],
      ],
    },
    // 西外海深水月影瘦峰礁岭
    {
      x: -16.8, z: -32.6, haloX: 3.2, haloZ: 1.8,
      parts: [
        [0.0, 1.06, 0.0, 2.02, 1.82, 1.28, 21.4],
        [1.75, 0.58, 0.22, 1.40, 1.12, 1.04, 22.9],
        [-1.85, 0.38, -0.16, 1.22, 0.82, 0.94, 24.3],
      ],
      ledges: [],
      flora: [
        [0.02, 2.22, 0.02, 0.56, 'oak'],
      ],
    },
    // 右侧灯塔外海瘦削伴礁群
    {
      x: 19.4, z: -25.6, haloX: 3.0, haloZ: 1.7,
      parts: [
        [0.0, 0.70, 0.0, 1.74, 1.32, 1.16, 31.2],
        [1.55, 1.06, -0.28, 1.22, 1.48, 0.96, 32.8],
        [-1.58, 0.30, 0.28, 1.14, 0.70, 0.88, 34.1],
      ],
      ledges: [],
      flora: [
        [1.50, 1.94, -0.24, 0.52, 'ivy'],
      ],
    },
    // 近海零星低伏棱角卧礁
    {
      x: -3.2, z: -13.6, haloX: 2.1, haloZ: 1.3,
      parts: [
        [0.0, 0.16, 0.0, 1.18, 0.52, 0.84, 41.5],
        [0.95, 0.10, 0.20, 0.78, 0.36, 0.62, 43.1],
      ],
      ledges: [],
      flora: [],
    },
  ];

  reefClusterSpecs.forEach((rc, rci) => {
    const cg = new THREE.Group();
    cg.position.set(rc.x, -3.45, rc.z);
    rc.parts.forEach(([px, py, pz, rx, ry, rz, sd]) => {
      const mesh = new THREE.Mesh(makeSculptedRockGeo(rx, ry, rz, sd, 0.30, 2.2), moonlitReefMat);
      mesh.position.set(px, py, pz);
      cg.add(mesh);
    });
    rc.ledges.forEach(([lx, ly, lz, rx, ry, rz, sd]) => {
      const slab = new THREE.Mesh(makeStratifiedLedgeGeo(rx, ry, rz, sd), moonlitReefMat);
      slab.position.set(lx, ly, lz);
      cg.add(slab);
    });
    if (rc.flora.length) {
      addReefCreviceFlora(cg, rc.flora, 780 + rci * 37);
    }
    seaStacksGroup.add(cg);
    createReefHalo(rc.x, rc.z, rc.haloX, rc.haloZ);
  });

  if (reefFloraAnimators.length) {
    customUpdaters.push((dt, elapsed, env) => {
      for (let i = 0; i < reefFloraAnimators.length; i++) {
        reefFloraAnimators[i].update(elapsed, env);
      }
    });
  }

  // (c) 右侧中远景灯塔专属海角岬岩裙基（同步灯塔位置 x: 12.4, z: -14.2；门前岩包压低外退 y <= 0.35，基部深插 y < -5.2，零穿模！）
  const headlandGroup = new THREE.Group();
  headlandGroup.position.set(12.4, -3.45, -14.2);
  const headlandParts = [
    // 中心深海基座岩裙（顶面严格低于灯塔八角堡台面）
    [0.0, 0.28, 0.0, 4.15, 1.25, 3.85, 51.2],
    // 西侧外退低卧礁裙（完全避开左前拱门与三级石阶）
    [-3.65, 0.25, 0.45, 2.25, 1.15, 2.05, 52.8],
    // 东侧海角伴礁
    [3.55, 0.40, 0.25, 2.55, 1.45, 2.25, 54.4],
    // 后方北侧外海挡浪岩墩
    [0.45, 0.40, -3.25, 3.05, 1.48, 2.15, 56.1],
    // 门前低矮涉水礁裙（压低至 y=0.18，绝不遮挡 doorPivot 与八角石阶）
    [-1.65, 0.18, 2.95, 1.85, 0.95, 1.65, 57.6],
  ];
  headlandParts.forEach(([px, py, pz, rx, ry, rz, sd]) => {
    const rock = new THREE.Mesh(makeStratifiedLedgeGeo(rx, ry, rz, sd), moonlitReefMat);
    rock.position.set(px, py, pz);
    headlandGroup.add(rock);
  });
  seaStacksGroup.add(headlandGroup);
  createReefHalo(12.4, -14.2, 5.6, 5.0);

  group.add(seaStacksGroup);

  // 1.6 悬崖主体地形与绝壁岩体（贯穿全长 x: -25 ~ +26）
  const grassGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cliffGrassTex,
    color: 0xa2cfa4,
    roughness: 0.88,
    metalness: 0.02,
  }));
  // 主可行走草甸悬崖顶面
  const cliffTopGeo = tracker.geo(new THREE.PlaneGeometry(54, 13.5, 28, 8));
  cliffTopGeo.rotateX(-Math.PI * 0.5);
  const posAttr = cliffTopGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    // 中段花海与北缘微起伏，步行主道区域保持平坦顺滑便于角色站立
    const walkZone = Math.abs(vz - 0.2) < 2.2 ? 0 : 1;
    const hill = Math.sin(vx * 0.22) * 0.18 + Math.cos(vz * 0.45) * 0.12;
    const eastRise = vx > 15.5 && vz < -3.2 ? (vx - 15.5) * 0.08 : 0;
    posAttr.setY(i, hill * walkZone * 0.7 + eastRise - 0.04);
  }
  cliffTopGeo.computeVertexNormals();
  const cliffTopMesh = new THREE.Mesh(cliffTopGeo, grassGroundMat);
  cliffTopMesh.position.set(0.5, 0, -0.3);
  cliffTopMesh.receiveShadow = true;
  group.add(cliffTopMesh);

  // 北侧直坠入海的玄武岩峭壁裙体（严格藏于草坪之下 y <= -0.22，杜绝刺穿地表黑方块）
  const cliffBlocks = [
    [-20.5, -2.4, -5.6, 10.5, 4.1, 4.4],
    [-11.5, -2.5, -5.9, 8.8, 4.2, 4.2],
    [-2.5, -2.45, -5.8, 10.6, 4.2, 4.4],
    [6.8, -2.45, -5.8, 9.8, 4.2, 4.4],
    [16.8, -2.35, -6.2, 12.6, 4.2, 5.2],
    [24.2, -2.4, -5.2, 6.8, 4.2, 6.2],
  ];
  cliffBlocks.forEach(([x, y, z, w, h, d], idx) => {
    const block = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), moonlitReefMat);
    block.position.set(x, y, z);
    block.rotation.y = ((idx % 3) - 1) * 0.04;
    block.receiveShadow = true;
    group.add(block);
    // 崖面突出棱岩装饰
    const crag = new THREE.Mesh(makeSculptedRockGeo(2.3, 1.4, 1.2, 60 + idx * 3.1, 0.26, 2.2), moonlitReefMat);
    crag.position.set(x + (idx % 2 === 0 ? -1.4 : 1.5), -2.05, z - d * 0.42);
    group.add(crag);
  });

  // 1.7 盘旋海鸥群（7只错落拉高垂直与水平间距的微灰白滑翔海鸥，彻底避免空中双鸥上下叠堆）
  const seagulls = [];
  let gullSwoopTimer = 0;
  const gullTrackSpecs = [
    { cx: -6.8, cz: -21.5, rx: 5.4, rz: 3.2, baseY: 5.3,  speed: 0.28, phase: 0.45, flapSpeed: 3.4, sc: 0.80 },
    { cx:  4.2, cz: -25.8, rx: 6.4, rz: 3.6, baseY: 8.6,  speed: 0.24, phase: 2.35, flapSpeed: 3.8, sc: 0.90 },
    { cx: -1.4, cz: -31.0, rx: 7.2, rz: 4.0, baseY: 10.8, speed: 0.22, phase: 4.25, flapSpeed: 3.2, sc: 0.84 },
    { cx: 11.2, cz: -19.0, rx: 5.2, rz: 3.0, baseY: 11.4, speed: 0.30, phase: 1.15, flapSpeed: 4.0, sc: 0.78 },
    { cx: -12.8, cz: -24.0, rx: 5.8, rz: 3.4, baseY: 7.1, speed: 0.26, phase: 3.50, flapSpeed: 3.6, sc: 0.86 },
    { cx:  1.6, cz: -34.5, rx: 8.4, rz: 4.2, baseY: 6.6,  speed: 0.23, phase: 5.40, flapSpeed: 3.5, sc: 0.76 },
    { cx: 15.8, cz: -23.5, rx: 5.6, rz: 3.2, baseY: 9.5,  speed: 0.27, phase: 0.95, flapSpeed: 3.9, sc: 0.82 },
  ];
  for (let i = 0; i < gullTrackSpecs.length; i++) {
    const sp = gullTrackSpecs[i];
    const gull = createSeagull(THREE, tracker, sp.sc);
    const orbit = {
      gull,
      cx: sp.cx,
      cz: sp.cz,
      rx: sp.rx,
      rz: sp.rz,
      baseY: sp.baseY,
      speed: sp.speed,
      phase: sp.phase,
      flapSpeed: sp.flapSpeed,
    };
    group.add(gull.group);
    seagulls.push(orbit);
  }

  /* ==========================================================================
   * 阶段二 · 再精细化（西段）：维斯特利亚雪白海滨别墅露台 & 白沙贝壳湾
   * ========================================================================== */

  // 2.1 诺曼底/地中海风格雪白石砌海滨别墅（转角石隅石 + 勒脚腰线檐口 + 真3D凹进法式百叶落地窗 + 压茬石板瓦老虎窗烟囱风标屋顶 + 古典柱与白色木栏杆）
  const villaGroup = new THREE.Group();
  villaGroup.position.set(-16.8, 0, -4.9);

  // (a) 两阶石材台基与粗石勒脚（Rusticated Stone Plinth & Dado）
  const villaPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.48, 0.52, 4.92)), porcelainTrimMat);
  villaPlinth.position.set(0, 0.26, 0.02);
  villaPlinth.receiveShadow = true;
  const plinthWaterTable = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.66, 0.11, 5.06)), porcelainQuoinMat);
  plinthWaterTable.position.set(0, 0.55, 0.02);
  const villaDado = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.74, 0.42, 3.92)), porcelainQuoinMat);
  villaDado.position.set(0, 0.72, -0.44);
  const villaDadoCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.86, 0.09, 4.02)), porcelainTrimMat);
  villaDadoCap.position.set(0, 0.94, -0.44);
  villaGroup.add(villaPlinth, plinthWaterTable, villaDado, villaDadoCap);

  // (b) 真 3D 凹进窗洞的主楼砌石墙体（后主墙 + 4 根正面窗间壁墩 + 窗下裙墙 + 窗上拱楣墙，形成 0.36m 真实窗洞纵深）
  const villaBackBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.6, 5.18, 3.45)), porcelainStoneMat);
  villaBackBody.position.set(0, 3.16, -0.60); // 前内面 z = +1.125
  villaBackBody.castShadow = true;
  villaBackBody.receiveShadow = true;
  villaGroup.add(villaBackBody);

  // 正面 4 道窗间实心石壁墩（z: +1.125 ~ +1.48，厚 0.355m）
  [
    [-4.72, 1.16],
    [-1.65, 1.62],
    [1.65, 1.62],
    [4.72, 1.16],
  ].forEach(([px, pw]) => {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, 5.12, 0.36)), porcelainStoneMat);
    pier.position.set(px, 3.12, 1.30);
    pier.castShadow = true;
    pier.receiveShadow = true;
    villaGroup.add(pier);
  });
  // 窗下裙墙与窗上眉墙（完整围合 3 处真 3D 凹进法式落地窗洞）
  const frontApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.6, 0.40, 0.36)), porcelainStoneMat);
  frontApron.position.set(0, 0.72, 1.30);
  const frontHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.6, 1.12, 0.36)), porcelainStoneMat);
  frontHeader.position.set(0, 5.14, 1.30);
  villaGroup.add(frontApron, frontHeader);

  // (c) 立体转角石隅石（Corner Quoins · 四角交错长短雕石，强化法式滨海庄园轮廓）
  const quoinLongGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.34, 0.32));
  const quoinShortGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.34, 0.54));
  const cornerCoords = [
    [-5.26, 1.44, -1, 1],
    [5.26, 1.44, 1, 1],
    [-5.26, -2.28, -1, -1],
    [5.26, -2.28, 1, -1],
  ];
  for (let row = 0; row < 11; row++) {
    const qy = 1.12 + row * 0.40;
    const isLongX = row % 2 === 0;
    cornerCoords.forEach(([cx, cz, sx, sz]) => {
      const q = new THREE.Mesh(isLongX ? quoinLongGeo : quoinShortGeo, porcelainQuoinMat);
      q.position.set(
        cx + sx * (isLongX ? -0.14 : -0.02),
        qy,
        cz + sz * (isLongX ? -0.02 : -0.14)
      );
      q.castShadow = true;
      villaGroup.add(q);
    });
  }

  // (d) 雕花腰线与多阶齿饰古典檐口（Belt Course + Classical Entablature & Dentils）
  const beltSideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 4.02)), porcelainTrimMat);
  beltSideL.position.set(-5.34, 3.86, -0.42);
  const beltSideR = beltSideL.clone();
  beltSideR.position.x = 5.34;
  const beltBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.84, 0.16, 0.16)), porcelainTrimMat);
  beltBack.position.set(0, 3.86, -2.36);
  villaGroup.add(beltSideL, beltSideR, beltBack);
  // 正面窗间腰线（精准断开于 3 扇落地窗洞外）
  [[-4.72, 1.24], [-1.65, 1.66], [1.65, 1.66], [4.72, 1.24]].forEach(([px, pw]) => {
    const bSeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, 0.16, 0.14)), porcelainTrimMat);
    bSeg.position.set(px, 3.86, 1.50);
    villaGroup.add(bSeg);
  });

  const architrave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.16, 0.18, 4.56)), porcelainTrimMat);
  architrave.position.set(0, 5.56, 0.04);
  // 典雅雪瓷雕花檐壁（彻底替换刺眼橘黄色大直条，配微浮雕雪瓷饰块与纤细淡金暗边线）
  const frieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.98, 0.24, 4.42)), porcelainQuoinMat);
  frieze.position.set(0, 5.75, 0.04);
  const friezeTrimLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.08, 0.032, 4.48)), brassMat);
  friezeTrimLine.position.set(0, 5.65, 0.04);
  for (let i = 0; i < 15; i++) {
    const fx = -5.12 + (i / 14) * 10.24;
    const triglyph = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.19, 0.08)), porcelainTrimMat);
    triglyph.position.set(fx, 5.76, 2.26);
    villaGroup.add(triglyph);
  }
  const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.62, 0.22, 4.92)), porcelainTrimMat);
  cornice.position.set(0, 5.99, 0.04);
  villaGroup.add(architrave, frieze, friezeTrimLine, cornice);

  // 檐口底缘 3D 齿饰列（Front + East/West Dentil Blocks）
  const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.12, 0.16));
  for (let i = 0; i < 24; i++) {
    const dx = -5.45 + (i / 23) * 10.90;
    const d = new THREE.Mesh(dentilGeo, porcelainTrimMat);
    d.position.set(dx, 5.87, 2.34);
    villaGroup.add(d);
  }
  for (let i = 0; i < 10; i++) {
    const dz = -2.18 + (i / 9) * 4.44;
    [-5.64, 5.64].forEach((dx) => {
      const d = new THREE.Mesh(dentilGeo, porcelainTrimMat);
      d.position.set(dx, 5.87, dz);
      villaGroup.add(d);
    });
  }

  // (e) 欧式海滨别墅屋顶：真四坡压茬石板瓦 + 外露挑檐木椽头 + 金属斜脊花脊 + 3 座海景老虎窗 + 石砌壁炉烟囱 + 金属屋脊风标
  const roofZCenter = -0.15;
  const roofY0 = 6.10;
  const roofY1 = 9.28;
  const roofHX = 6.18;
  const roofHZ = 2.84;
  const ridgeRX = 3.36;

  // 构建四坡梯形屋面 BufferGeometry（每坡水平铺瓦 UV，零穿帮零翻转）
  const createHippedRoofGeo = () => {
    const fl = [-roofHX, roofY0, roofZCenter + roofHZ];
    const fr = [roofHX, roofY0, roofZCenter + roofHZ];
    const br = [roofHX, roofY0, roofZCenter - roofHZ];
    const bl = [-roofHX, roofY0, roofZCenter - roofHZ];
    const rl = [-ridgeRX, roofY1, roofZCenter];
    const rr = [ridgeRX, roofY1, roofZCenter];
    const slopeLen = Math.hypot(roofY1 - roofY0, roofHZ);
    const hipSlopeLen = Math.hypot(roofY1 - roofY0, roofHX - ridgeRX);

    const verts = [];
    const uvs = [];
    const pushTri = (a, b, c, ua, ub, uc) => {
      verts.push(...a, ...b, ...c);
      uvs.push(...ua, ...ub, ...uc);
    };
    // 前坡 (+Z)
    pushTri(fl, fr, rr, [0, 0], [roofHX * 0.5, 0], [(roofHX + ridgeRX) * 0.25, slopeLen * 0.42]);
    pushTri(fl, rr, rl, [0, 0], [(roofHX + ridgeRX) * 0.25, slopeLen * 0.42], [(roofHX - ridgeRX) * 0.25, slopeLen * 0.42]);
    // 后坡 (-Z)
    pushTri(br, bl, rl, [0, 0], [roofHX * 0.5, 0], [(roofHX + ridgeRX) * 0.25, slopeLen * 0.42]);
    pushTri(br, rl, rr, [0, 0], [(roofHX + ridgeRX) * 0.25, slopeLen * 0.42], [(roofHX - ridgeRX) * 0.25, slopeLen * 0.42]);
    // 东斜坡 (+X)
    pushTri(fr, br, rr, [0, 0], [roofHZ * 0.5, 0], [roofHZ * 0.25, hipSlopeLen * 0.42]);
    // 西斜坡 (-X)
    pushTri(bl, fl, rl, [0, 0], [roofHZ * 0.5, 0], [roofHZ * 0.25, hipSlopeLen * 0.42]);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    return tracker.geo(g);
  };

  const villaRoof = new THREE.Mesh(createHippedRoofGeo(), slateRoofMat);
  villaRoof.castShadow = true;
  villaRoof.receiveShadow = true;
  villaGroup.add(villaRoof);

  // 挑檐底部木封檐板与四周半圆锌铅檐沟（Soffit + Fascia + Gutters）
  const roofSoffit = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(roofHX * 2 - 0.14, 0.08, roofHZ * 2 - 0.14)), rafterWoodMat);
  roofSoffit.position.set(0, roofY0 - 0.04, roofZCenter);
  const gutterFront = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.065, roofHX * 2 + 0.08, 8)), leadZincMat);
  gutterFront.rotation.z = Math.PI * 0.5;
  gutterFront.position.set(0, roofY0 - 0.02, roofZCenter + roofHZ + 0.05);
  const gutterBack = gutterFront.clone();
  gutterBack.position.z = roofZCenter - roofHZ - 0.05;
  const gutterEast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.065, roofHZ * 2 + 0.08, 8)), leadZincMat);
  gutterEast.rotation.x = Math.PI * 0.5;
  gutterEast.position.set(roofHX + 0.05, roofY0 - 0.02, roofZCenter);
  const gutterWest = gutterEast.clone();
  gutterWest.position.x = -roofHX - 0.05;
  villaGroup.add(roofSoffit, gutterFront, gutterBack, gutterEast, gutterWest);

  // 外露挑檐木椽头（Exposed Wooden Rafter Tails · 前后各 22 根、左右各 10 根）
  const rafterFrontGeo = tracker.geo(new THREE.BoxGeometry(0.095, 0.13, 0.56));
  for (let i = 0; i < 22; i++) {
    const rx = -5.78 + (i / 21) * 11.56;
    const rfF = new THREE.Mesh(rafterFrontGeo, rafterWoodMat);
    rfF.position.set(rx, roofY0 - 0.11, roofZCenter + roofHZ - 0.18);
    rfF.rotation.x = 0.22;
    const rfB = new THREE.Mesh(rafterFrontGeo, rafterWoodMat);
    rfB.position.set(rx, roofY0 - 0.11, roofZCenter - roofHZ + 0.18);
    rfB.rotation.x = -0.22;
    villaGroup.add(rfF, rfB);
  }
  const rafterSideGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.13, 0.095));
  for (let i = 0; i < 10; i++) {
    const rz = roofZCenter - 2.38 + (i / 9) * 4.76;
    const rfE = new THREE.Mesh(rafterSideGeo, rafterWoodMat);
    rfE.position.set(roofHX - 0.18, roofY0 - 0.11, rz);
    rfE.rotation.z = -0.22;
    const rfW = new THREE.Mesh(rafterSideGeo, rafterWoodMat);
    rfW.position.set(-roofHX + 0.18, roofY0 - 0.11, rz);
    rfW.rotation.z = 0.22;
    villaGroup.add(rfE, rfW);
  }

  // 压茬斜坡石板瓦 3D 阶梯瓦垄棱线（6 层水平叠压瓦棱，月光下立体层次分明）
  for (let c = 1; c <= 6; c++) {
    const f = c / 7;
    const cy = roofY0 + (roofY1 - roofY0) * f;
    const cxH = roofHX + (ridgeRX - roofHX) * f;
    const czH = roofHZ * (1 - f);
    const frontLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cxH * 2, 0.055, 0.08)), slateRoofMat);
    frontLedge.position.set(0, cy, roofZCenter + czH + 0.015);
    frontLedge.rotation.x = 0.25;
    const backLedge = frontLedge.clone();
    backLedge.position.z = roofZCenter - czH - 0.015;
    backLedge.rotation.x = -0.25;
    const eastLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.055, czH * 2)), slateRoofMat);
    eastLedge.position.set(cxH + 0.015, cy, roofZCenter);
    eastLedge.rotation.z = -0.25;
    const westLedge = eastLedge.clone();
    westLedge.position.x = -cxH - 0.015;
    westLedge.rotation.z = 0.25;
    villaGroup.add(frontLedge, backLedge, eastLedge, westLedge);
  }

  // 四道锌铅斜脊瓦扣（Hip Ridge Roll Caps）+ 主脊锌铅扣瓦与雕花金属花脊（Cresting）
  const hipUp = new THREE.Vector3(0, 1, 0);
  [
    [[-roofHX, roofY0, roofZCenter + roofHZ], [-ridgeRX, roofY1, roofZCenter]],
    [[roofHX, roofY0, roofZCenter + roofHZ], [ridgeRX, roofY1, roofZCenter]],
    [[roofHX, roofY0, roofZCenter - roofHZ], [ridgeRX, roofY1, roofZCenter]],
    [[-roofHX, roofY0, roofZCenter - roofHZ], [-ridgeRX, roofY1, roofZCenter]],
  ].forEach(([pA, pB]) => {
    const vA = new THREE.Vector3(...pA);
    const vB = new THREE.Vector3(...pB);
    const dir = vB.clone().sub(vA);
    const len = dir.length();
    const roll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.085, len, 8)), leadZincMat);
    roll.position.copy(vA).add(vB).multiplyScalar(0.5);
    roll.quaternion.setFromUnitVectors(hipUp, dir.normalize());
    villaGroup.add(roll);
  });

  const ridgeCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.095, ridgeRX * 2 + 0.16, 8)), leadZincMat);
  ridgeCap.rotation.z = Math.PI * 0.5;
  ridgeCap.position.set(0, roofY1 + 0.03, roofZCenter);
  const ridgeRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ridgeRX * 2 - 0.2, 0.04, 0.04)), brassMat);
  ridgeRail.position.set(0, roofY1 + 0.26, roofZCenter);
  villaGroup.add(ridgeCap, ridgeRail);
  for (let i = 0; i < 13; i++) {
    const fx = -ridgeRX + 0.25 + (i / 12) * (ridgeRX * 2 - 0.5);
    const spike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, 0.26, 5)), brassMat);
    spike.position.set(fx, roofY1 + 0.26, roofZCenter);
    villaGroup.add(spike);
  }

  // 西端屋脊金色宝顶
  const westFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.72, 6)), brassMat);
  westFinial.position.set(-ridgeRX, roofY1 + 0.42, roofZCenter);
  villaGroup.add(westFinial);

  // 金属屋脊风标（Metal Roof-Ridge Weathervane · 矗立东侧屋脊尖，迎海风轻摆！）
  const villaWeathervanePivot = new THREE.Group();
  const vBase = new THREE.Group();
  vBase.position.set(ridgeRX, roofY1 + 0.06, roofZCenter);
  const vOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), brassMat);
  vOrb.position.y = 0.16;
  const vMast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.038, 1.38, 8)), wroughtIronMat);
  vMast.position.y = 0.72;
  // 四向罗盘方位交叉针（N/E/S/W）
  const vCrossX = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 6)), brassMat);
  vCrossX.rotation.z = Math.PI * 0.5;
  vCrossX.position.y = 0.96;
  const vCrossZ = vCrossX.clone();
  vCrossZ.rotation.set(Math.PI * 0.5, 0, 0);
  // 可转动镀金海箭/月牙风标指针
  villaWeathervanePivot.position.y = 1.24;
  const vArrowShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.92, 6)), brassMat);
  vArrowShaft.rotation.z = Math.PI * 0.5;
  const vArrowHead = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.085, 0.26, 4)), brassMat);
  vArrowHead.rotation.z = -Math.PI * 0.5;
  vArrowHead.position.x = 0.48;
  const vArrowTail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.22, 0.025)), brassMat);
  vArrowTail.position.x = -0.38;
  const vArrowScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.08, 0.015, 6, 12)), brassMat);
  vArrowScroll.position.set(0.06, 0.07, 0);
  villaWeathervanePivot.add(vArrowShaft, vArrowHead, vArrowTail, vArrowScroll);
  const vTopSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.24, 6)), brassMat);
  vTopSpire.position.y = 1.48;
  vBase.add(vOrb, vMast, vCrossX, vCrossZ, villaWeathervanePivot, vTopSpire);
  villaGroup.add(vBase);

  // 正面对称古典三角山花楣（带斜檐饰边、凹陷山花芯与威斯特利亚金色徽章）
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-2.45, 0);
  pedShape.lineTo(2.45, 0);
  pedShape.lineTo(0, 1.12);
  pedShape.closePath();
  const pediment = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(pedShape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 })),
    porcelainTrimMat
  );
  pediment.position.set(0, 6.08, 2.04);
  const pedMedallion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 16)), brassMat);
  pedMedallion.rotation.x = Math.PI * 0.5;
  pedMedallion.position.set(0, 6.46, 2.42);
  const pedRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.032, 8, 20)), brassMat);
  pedRing.position.set(0, 6.46, 2.42);
  villaGroup.add(pediment, pedMedallion, pedRing);

  // 石砌壁炉烟囱（Stone Fireplace Chimney · 西后屋坡破顶而出，含防水铅裙、隅石、双阶石冠与双陶土烟罐）
  const chimneyGroup = new THREE.Group();
  chimneyGroup.position.set(-4.10, 6.42, -1.22);
  const chimFlashing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 0.26, 1.12)), leadZincMat);
  chimFlashing.position.y = 0.85;
  const chimStack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 3.62, 0.88)), porcelainStoneMat);
  chimStack.position.y = 1.92;
  chimStack.castShadow = true;
  // 烟囱四角微型石隅石
  for (let cr = 0; cr < 5; cr++) {
    const cy = 1.65 + cr * 0.38;
    [[-0.56, 0.44], [0.56, 0.44], [-0.56, -0.44], [0.56, -0.44]].forEach(([qx, qz]) => {
      const cq = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.26, 0.16)), porcelainQuoinMat);
      cq.position.set(qx, cy, qz);
      chimneyGroup.add(cq);
    });
  }
  const chimNeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.14, 1.00)), porcelainTrimMat);
  chimNeck.position.y = 3.68;
  const chimCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.18, 1.12)), porcelainTrimMat);
  chimCrown.position.y = 3.84;
  // 双只八角陶土烟囱罐与防雨铁罩
  [-0.28, 0.28].forEach((px) => {
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.16, 0.56, 8)), terracottaMat);
    pot.position.set(px, 4.18, 0);
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.13, 0.025, 6, 10)), terracottaMat);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.set(px, 4.44, 0);
    const cowl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.17, 0.14, 8)), wroughtIronMat);
    cowl.position.set(px, 4.58, 0);
    chimneyGroup.add(pot, potRim, cowl);
  });
  chimneyGroup.add(chimFlashing, chimStack, chimNeck, chimCrown);
  villaGroup.add(chimneyGroup);

  // 窗户全局管理数组（同步响应晚宴风灯联动）
  const villaWindowMats = [];
  const villaWindowHalos = [];
  const sharedWinTex = worldTex.windowPanes(true);

  // 3 座海景老虎窗（Ocean-View Dormers：正面左右 2 座 + 面向海滩/灯塔的东坡 1 座）
  const buildDormer = ({ x, y, z, rotY = 0, depth = 1.56, width = 1.24 }) => {
    const dg = new THREE.Group();
    dg.position.set(x, y, z);
    dg.rotation.y = rotY;

    // 老虎窗颊墙与白石框体（向后延伸深入主坡瓦顶，彻底杜绝缝隙）
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, 1.12, depth)), porcelainStoneMat);
    body.position.set(0, 0.56, -depth * 0.5);
    body.castShadow = true;
    // 老虎窗人字石板瓦双坡屋顶
    const dRoofShape = new THREE.Shape();
    dRoofShape.moveTo(-width * 0.64, 0);
    dRoofShape.lineTo(width * 0.64, 0);
    dRoofShape.lineTo(0, 0.58);
    dRoofShape.closePath();
    const dGable = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(dRoofShape, { depth: depth + 0.24, bevelEnabled: false })),
      porcelainTrimMat
    );
    dGable.position.set(0, 1.10, -depth - 0.06);
    const roofPitchW = Math.hypot(width * 0.68, 0.62);
    const pitchAng = Math.atan2(0.62, width * 0.68);
    [-1, 1].forEach((side) => {
      const slope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(roofPitchW, 0.09, depth + 0.36)), slateRoofMat);
      slope.position.set(side * width * 0.34, 1.42, -depth * 0.5 + 0.06);
      slope.rotation.z = -side * pitchAng;
      dg.add(slope);
    });
    const dRidge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, depth + 0.40, 6)), leadZincMat);
    dRidge.rotation.x = Math.PI * 0.5;
    dRidge.position.set(0, 1.72, -depth * 0.5 + 0.06);
    const dSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.34, 6)), brassMat);
    dSpire.position.set(0, 1.90, 0.20);

    // 凹进式温暖法式多格老虎窗 + 两侧迷你蓝色百叶窗 + 窗台线脚
    const dRecess = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width * 0.72, 0.86, 0.14)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1b2434, roughness: 0.9 }))
    );
    dRecess.position.set(0, 0.56, -0.02);
    const dWinMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: sharedWinTex,
      emissiveMap: sharedWinTex,
      emissive: new THREE.Color(0xffc970),
      emissiveIntensity: 0.82,
      roughness: 0.16,
    }));
    const dPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width * 0.64, 0.78)), dWinMat);
    dPane.position.set(0, 0.56, 0.055);
    const dMullV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.80, 0.04)), whiteTimberMat);
    dMullV.position.set(0, 0.56, 0.075);
    const dMullH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.66, 0.04, 0.04)), whiteTimberMat);
    dMullH.position.set(0, 0.56, 0.075);
    const dSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.92, 0.09, 0.22)), porcelainTrimMat);
    dSill.position.set(0, 0.12, 0.06);
    // 迷你双开蓝百叶
    [-1, 1].forEach((side) => {
      const sh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.76, 0.04)), shutterBlueMat);
      sh.position.set(side * (width * 0.44), 0.56, 0.08);
      sh.rotation.y = side * -0.25;
      dg.add(sh);
    });
    const dHaloM = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffca72,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const dHalo = new THREE.Sprite(dHaloM);
    dHalo.position.set(0, 0.56, 0.24);
    dHalo.scale.set(1.85, 1.85, 1);

    dg.add(body, dGable, dRidge, dSpire, dRecess, dPane, dMullV, dMullH, dSill, dHalo);
    villaGroup.add(dg);
    villaWindowMats.push(dWinMat);
    villaWindowHalos.push(dHaloM);
  };
  buildDormer({ x: -3.35, y: 6.88, z: 2.04, rotY: 0, depth: 1.56, width: 1.24 });
  buildDormer({ x: 3.35, y: 6.88, z: 2.04, rotY: 0, depth: 1.56, width: 1.24 });
  buildDormer({ x: 5.42, y: 6.94, z: roofZCenter, rotY: Math.PI * 0.5, depth: 1.58, width: 1.14 });

  // (f) 5 根带古典阿提卡柱础、细槽柱身与科林斯涡卷柱头的雪白外廊柱（精确保持 x = [-4.9, -2.45, 0, 2.45, 4.9], z = 2.02）
  const atticBaseProfile = [
    new THREE.Vector2(0.32, 0.00),
    new THREE.Vector2(0.32, 0.07),
    new THREE.Vector2(0.28, 0.12),
    new THREE.Vector2(0.23, 0.18),
    new THREE.Vector2(0.27, 0.23),
    new THREE.Vector2(0.235, 0.28),
  ];
  const atticBaseGeo = tracker.geo(new THREE.LatheGeometry(atticBaseProfile, 16));
  const colCapProfile = [
    new THREE.Vector2(0.205, 0.00),
    new THREE.Vector2(0.235, 0.04),
    new THREE.Vector2(0.215, 0.09),
    new THREE.Vector2(0.255, 0.22),
    new THREE.Vector2(0.315, 0.34),
    new THREE.Vector2(0.335, 0.38),
  ];
  const colCapGeo = tracker.geo(new THREE.LatheGeometry(colCapProfile, 16));
  const fluteRibGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 4.18, 5));
  const voluteGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.022, 6, 12));

  const colXs = [-4.9, -2.45, 0, 2.45, 4.9];
  colXs.forEach((cx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0.52, 2.02);
    // 柱础方座 + 车床圆盘叠线
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.16, 0.68)), porcelainTrimMat);
    plinth.position.y = 0.08;
    const attic = new THREE.Mesh(atticBaseGeo, porcelainTrimMat);
    attic.position.y = 0.16;
    // 微收分古典柱身 + 8 道竖向细棱凹槽纹理感
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.235, 4.22, 16)), porcelainTrimMat);
    shaft.position.y = 2.54;
    shaft.castShadow = true;
    for (let fl = 0; fl < 8; fl++) {
      const a = (fl / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(fluteRibGeo, porcelainQuoinMat);
      rib.position.set(Math.cos(a) * 0.205, 2.54, Math.sin(a) * 0.205);
      cg.add(rib);
    }
    // 柱颈金环 + 科林斯花萼柱头 + 四角淡金涡卷 + 顶冠方板
    const neckGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.022, 6, 16)), brassMat);
    neckGold.rotation.x = Math.PI * 0.5;
    neckGold.position.y = 4.62;
    const capBell = new THREE.Mesh(colCapGeo, porcelainTrimMat);
    capBell.position.y = 4.64;
    [0, 1, 2, 3].forEach((vi) => {
      const va = vi * Math.PI * 0.5 + Math.PI * 0.25;
      const vol = new THREE.Mesh(voluteGeo, brassMat);
      vol.position.set(Math.cos(va) * 0.27, 4.92, Math.sin(va) * 0.27);
      vol.rotation.y = -va + Math.PI * 0.5;
      cg.add(vol);
    });
    const abacus = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.14, 0.72)), porcelainTrimMat);
    abacus.position.y = 5.04;

    cg.add(plinth, attic, shaft, neckGold, capBell, abacus);
    villaGroup.add(cg);
  });

  // (g) 精致白色木栏杆（White Coastal Verandah Railings · 装设于左右两跨外廊及东西廊侧，中央两跨敞开通往露台）
  const addWhitePorticoRailing = (x0, z0, x1, z1, panels = 2) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const ang = Math.atan2(z1 - z0, x1 - x0);
    const rg = new THREE.Group();
    rg.position.set((x0 + x1) * 0.5, 0.52, (z0 + z1) * 0.5);
    rg.rotation.y = -ang;

    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.075, 0.11)), whiteTimberMat);
    topRail.position.y = 0.86;
    const subRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.045, 0.07)), whiteTimberMat);
    subRail.position.y = 0.72;
    const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.065, 0.09)), whiteTimberMat);
    botRail.position.y = 0.12;
    rg.add(topRail, subRail, botRail);

    // 细密白色车木竖栏杆 + 欧式海滨别墅经典 X 字交叉木格
    const segLen = len / panels;
    const picketCount = Math.max(4, Math.round(len / 0.18));
    const picketGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.62, 6));
    for (let i = 1; i < picketCount; i++) {
      const px = -len * 0.5 + (i / picketCount) * len;
      const pk = new THREE.Mesh(picketGeo, whiteTimberMat);
      pk.position.set(px, 0.43, 0);
      rg.add(pk);
    }
    for (let p = 0; p < panels; p++) {
      const pcx = -len * 0.5 + (p + 0.5) * segLen;
      const diagLen = Math.hypot(segLen - 0.16, 0.56);
      const diagAng = Math.atan2(0.56, segLen - 0.16);
      [-1, 1].forEach((sgn) => {
        const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(diagLen, 0.032, 0.036)), whiteTimberMat);
        brace.position.set(pcx, 0.43, 0);
        brace.rotation.z = sgn * diagAng;
        rg.add(brace);
      });
      // 中柱与黄铜微钉饰
      if (p < panels - 1) {
        const midPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.88, 0.08)), whiteTimberMat);
        midPost.position.set(-len * 0.5 + (p + 1) * segLen, 0.45, 0);
        rg.add(midPost);
      }
    }
    villaGroup.add(rg);
  };
  addWhitePorticoRailing(-4.58, 2.02, -2.77, 2.02, 2);
  addWhitePorticoRailing(2.77, 2.02, 4.58, 2.02, 2);
  addWhitePorticoRailing(-4.90, 1.50, -4.90, 1.72, 1);
  addWhitePorticoRailing(4.90, 1.50, 4.90, 1.72, 1);

  // 外廊半透束腰海风帷幔已由 near.js 高精折褶帷幔唯一承建，避免双层重影
  const villaCurtains = [];

  // (h) 真 3D 凹进法式多格落地窗 + 双开木百叶窗扇 + 窗台石托与繁花槽构造器
  const recessRevealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd8ea,
    roughness: 0.78,
  }));
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.95 }));
  const boxLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3a7a4f, roughness: 0.76, side: THREE.DoubleSide }));
  const boxFlowerMats = [
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x1d4ed8, emissiveIntensity: 0.24, roughness: 0.45 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xd97706, emissiveIntensity: 0.20, roughness: 0.45 })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x93c5fd, emissiveIntensity: 0.22, roughness: 0.42 })),
  ];

  // 窗台雕花卷涡石托几何（ExtrudeGeometry）
  const sillCorbelShape = new THREE.Shape();
  sillCorbelShape.moveTo(0, 0);
  sillCorbelShape.lineTo(0.32, 0);
  sillCorbelShape.lineTo(0.32, -0.10);
  sillCorbelShape.quadraticCurveTo(0.18, -0.16, 0.16, -0.34);
  sillCorbelShape.lineTo(0.0, -0.40);
  sillCorbelShape.closePath();
  const sillCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(sillCorbelShape, { depth: 0.14, bevelEnabled: false }));
  sillCorbelGeo.translate(0, 0, -0.07);

  // 构造单扇带真实斜板百叶的木百叶窗扇
  const buildLouverShutter = (w, h) => {
    const sg = new THREE.Group();
    const stileW = 0.065;
    const depth = 0.048;
    // 左右竖框 + 上中下横框
    const leftStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stileW, h, depth)), shutterBlueMat);
    leftStile.position.set(stileW * 0.5, 0, 0);
    const rightStile = leftStile.clone();
    rightStile.position.x = w - stileW * 0.5;
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.09, depth)), shutterBlueMat);
    topRail.position.set(w * 0.5, h * 0.5 - 0.045, 0);
    const midRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.09, depth)), shutterBlueMat);
    midRail.position.set(w * 0.5, -0.04, 0);
    const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.10, depth)), shutterBlueMat);
    botRail.position.set(w * 0.5, -h * 0.5 + 0.05, 0);
    sg.add(leftStile, rightStile, topRail, midRail, botRail);

    // 14 片真实 3D 倾斜木百叶板（上下两段）
    const innerW = w - stileW * 2 + 0.01;
    const slatGeo = tracker.geo(new THREE.BoxGeometry(innerW, 0.022, 0.056));
    for (let i = 0; i < 7; i++) {
      const syTop = 0.10 + i * ((h * 0.45 - 0.18) / 6);
      const sl1 = new THREE.Mesh(slatGeo, shutterBlueMat);
      sl1.position.set(w * 0.5, syTop, 0);
      sl1.rotation.x = 0.46;
      const syBot = -h * 0.45 + 0.10 + i * ((h * 0.45 - 0.18) / 6);
      const sl2 = new THREE.Mesh(slatGeo, shutterBlueMat);
      sl2.position.set(w * 0.5, syBot, 0);
      sl2.rotation.x = 0.46;
      sg.add(sl1, sl2);
    }
    // 两道锻铁长合页带 + 底端百叶锁钩
    [h * 0.34, -h * 0.34].forEach((hy) => {
      const hinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.042, 0.058)), wroughtIronMat);
      hinge.position.set(0.09, hy, 0.008);
      sg.add(hinge);
    });
    return sg;
  };

  // 构造真 3D 凹进法式多格落地窗（正面 3 扇 + 东立面 1 扇）
  const buildFrenchWindow = ({ x, y, z, rotY = 0, w = 1.66, h = 3.58, shutterW = 0.46, withFlowerBox = true, seed = 10 }) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    // 1. 窗洞两侧与顶底 0.34m 真实石材凹进面（Window Jamb Reveals）
    const jambL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, h + 0.16, 0.34)), recessRevealMat);
    jambL.position.set(-w * 0.5, h * 0.5, -0.17);
    const jambR = jambL.clone();
    jambR.position.x = w * 0.5;
    const soffit = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.08, 0.06, 0.34)), recessRevealMat);
    soffit.position.set(0, h + 0.04, -0.17);
    wg.add(jambL, jambR, soffit);

    // 2. 凹进深处的温暖发光法式玻璃背板 + 上部半圆拱形亮子玻璃
    const wMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: sharedWinTex,
      emissiveMap: sharedWinTex,
      emissive: new THREE.Color(0xffc970),
      emissiveIntensity: 0.78,
      roughness: 0.16,
    }));
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w - 0.04, h - 0.06)), wMat);
    pane.position.set(0, h * 0.5, -0.30);
    const fanGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(w * 0.48, 16, 0, Math.PI)), wMat);
    fanGlass.position.set(0, h - 0.06, -0.29);
    wg.add(pane, fanGlass);

    // 3. 3D 白色法式多格窗棂（双开中梃 + 4×4 窗格 + 上拱放射状太阳花亮子 + 黄铜执手）
    const fZ = -0.19;
    const outerFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, h, 0.08)), whiteTimberMat);
    outerFrameL.position.set(-w * 0.5 + 0.035, h * 0.5, fZ);
    const outerFrameR = outerFrameL.clone();
    outerFrameR.position.x = w * 0.5 - 0.035;
    const centerAstragal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, h - 0.62, 0.09)), whiteTimberMat);
    centerAstragal.position.set(0, (h - 0.62) * 0.5, fZ + 0.01);
    const transomBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.085, 0.09)), whiteTimberMat);
    transomBar.position.set(0, h - 0.62, fZ + 0.01);
    wg.add(outerFrameL, outerFrameR, centerAstragal, transomBar);

    // 左右扇各一道细竖棂 + 4 道细横棂
    [-w * 0.25, w * 0.25].forEach((mx) => {
      const subV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, h - 0.68, 0.05)), whiteTimberMat);
      subV.position.set(mx, (h - 0.68) * 0.5, fZ);
      wg.add(subV);
    });
    for (let r = 1; r <= 4; r++) {
      const my = (r / 5) * (h - 0.66);
      const subH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.08, 0.032, 0.05)), whiteTimberMat);
      subH.position.set(0, my, fZ);
      wg.add(subH);
    }
    // 拱顶半圆放射状窗格（Sunburst Fanlight）
    const fanRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(w * 0.47, 0.038, 6, 18, Math.PI)), whiteTimberMat);
    fanRim.position.set(0, h - 0.60, fZ + 0.01);
    const fanInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(w * 0.22, 0.024, 6, 14, Math.PI)), whiteTimberMat);
    fanInner.position.set(0, h - 0.60, fZ + 0.01);
    wg.add(fanRim, fanInner);
    for (let sp = 1; sp <= 5; sp++) {
      const a = (sp / 6) * Math.PI;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.46, 0.024, 0.04)), whiteTimberMat);
      spoke.position.set(Math.cos(a) * w * 0.23, h - 0.60 + Math.sin(a) * w * 0.23, fZ);
      spoke.rotation.z = a;
      wg.add(spoke);
    }
    // 双开门黄铜执手
    [-0.06, 0.06].forEach((hx) => {
      const handle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.14, 0.05)), brassMat);
      handle.position.set(hx, 1.18, fZ + 0.05);
      wg.add(handle);
    });

    // 4. 外拱石券套与双开木百叶窗扇（置于外石窗框两侧，微张迎海风，与 near.js 拱框零穿模）
    const archTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(w * 0.53, 0.10, 8, 18, Math.PI)), porcelainTrimMat);
    archTrim.position.set(0, h - 0.02, 0.02);
    const archKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.30, 0.20)), porcelainQuoinMat);
    archKey.position.set(0, h + w * 0.53, 0.05);
    wg.add(archTrim, archKey);

    const shutterH = h - 0.56;
    const leftShutterPivot = new THREE.Group();
    leftShutterPivot.position.set(-w * 0.5 - 0.21, shutterH * 0.5 + 0.08, 0.08);
    leftShutterPivot.rotation.y = Math.PI - 0.28; // 向左外敞开
    leftShutterPivot.add(buildLouverShutter(shutterW, shutterH));

    const rightShutterPivot = new THREE.Group();
    rightShutterPivot.position.set(w * 0.5 + 0.21, shutterH * 0.5 + 0.08, 0.08);
    rightShutterPivot.rotation.y = 0.28; // 向右外敞开
    rightShutterPivot.add(buildLouverShutter(shutterW, shutterH));
    wg.add(leftShutterPivot, rightShutterPivot);

    // 5. 挑出雕花石窗台 + 双雕花卷涡石托（Sill Corbel Brackets）+ 繁花窗台花槽（Window Flower Box）
    const sillTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.54, 0.14, 0.44)), porcelainTrimMat);
    sillTop.position.set(0, -0.04, 0.12);
    const sillLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.42, 0.07, 0.36)), porcelainQuoinMat);
    sillLip.position.set(0, -0.14, 0.09);
    wg.add(sillTop, sillLip);

    [-w * 0.46, w * 0.46].forEach((cx) => {
      const corbel = new THREE.Mesh(sillCorbelGeo, porcelainQuoinMat);
      corbel.position.set(cx, -0.16, 0.02);
      corbel.rotation.y = -Math.PI * 0.5;
      wg.add(corbel);
    });

    if (withFlowerBox) {
      const fBoxW = w * 0.86;
      const fbGroup = new THREE.Group();
      fbGroup.position.set(0, 0.04, 0.20);
      const trough = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fBoxW, 0.24, 0.26)), terracottaMat);
      trough.position.y = 0.12;
      const troughRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fBoxW + 0.06, 0.055, 0.30)), porcelainTrimMat);
      troughRim.position.y = 0.24;
      const soil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fBoxW - 0.08, 0.04, 0.20)), soilMat);
      soil.position.y = 0.23;
      fbGroup.add(trough, troughRim, soil);

      // 升级窗台花箱植被为细腻多层手绘滨海花丛 + 柔美垂蔓，彻底告别多面体小碎块
      if (typeof H.createLayeredFoliageCluster === 'function') {
        const boxStyle = seed % 2 === 0 ? 'frostBloom' : 'rose';
        const boxBloomA = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: boxStyle,
          width: fBoxW * 0.96,
          height: 0.36,
          depth: 0.32,
          layers: 6,
          swayAmp: 0.036,
          seed: seed * 17 + 5,
          withShadow: false,
        });
        softenBlueFoliageCluster(boxBloomA, boxStyle);
        boxBloomA.position.set(0, 0.23, 0.03);
        fbGroup.add(boxBloomA);
        reefFloraAnimators.push(boxBloomA);

        const boxTrail = H.createLayeredFoliageCluster(tracker, {
          variant: 'vine',
          style: 'ivy',
          width: fBoxW * 0.86,
          height: 0.34,
          depth: 0.16,
          layers: 4,
          swayAmp: 0.045,
          seed: seed * 19 + 11,
          withShadow: false,
        });
        boxTrail.position.set(0, 0.18, 0.16);
        fbGroup.add(boxTrail);
        reefFloraAnimators.push(boxTrail);
      } else {
        const rngF = makeRng(seed * 211 + 73);
        for (let k = 0; k < 12; k++) {
          const fx = -fBoxW * 0.40 + (k / 11) * (fBoxW * 0.80);
          const leaf = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.14, 0.18)), boxLeafMat);
          leaf.position.set(fx, 0.32, 0.04);
          leaf.rotation.set(0.35, (rngF() - 0.5) * 1.2, 0);
          fbGroup.add(leaf);
        }
      }
      wg.add(fbGroup);
    }

    // 柔和暖橘窗光晕
    const haloM = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc66e,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloM);
    halo.position.set(0, h * 0.5, 0.22);
    halo.scale.set(3.2, 4.0, 1);
    wg.add(halo);

    villaGroup.add(wg);
    villaWindowMats.push(wMat);
    villaWindowHalos.push(haloM);
  };

  // 正面 3 扇真 3D 凹进法式多格落地窗（精确对齐 near.js 拱框中心 x = -3.3, 0, +3.3）
  [-3.3, 0, 3.3].forEach((wx, idx) => {
    buildFrenchWindow({ x: wx, y: 0.90, z: 1.48, rotY: 0, w: 1.66, h: 3.58, shutterW: 0.46, withFlowerBox: true, seed: 30 + idx });
  });
  // 东立面（面向海崖与开局视角的侧墙）增设 1 扇外挑真 3D 凹进石套观海法式百叶窗与花槽，消除侧面光秃墙面且绝不被主墙遮挡
  const eastBayBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 3.36, 1.78)), porcelainTrimMat);
  eastBayBack.position.set(5.31, 3.06, -0.58);
  const eastBayCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.14, 1.94)), porcelainQuoinMat);
  eastBayCap.position.set(5.48, 4.78, -0.58);
  villaGroup.add(eastBayBack, eastBayCap);
  buildFrenchWindow({ x: 5.64, y: 1.55, z: -0.58, rotY: Math.PI * 0.5, w: 1.38, h: 2.72, shutterW: 0.42, withFlowerBox: true, seed: 77 });

  // 别墅外立面精简仅保留 1 组高精皇家刺绣纹章壁挂旗（锻铁卷曲壁挂支架妥善挑出于转角实墙外侧，绝不穿柱、绝不挡窗！）
  const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: crestBannerTex,
    roughness: 0.72,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));
  const villaBanners = [];
  [-1, 1].forEach((sideSign, idx) => {
    const wallX = sideSign * 5.34;
    const mountZ = 1.18;
    const mountY = 4.98;
    // 锻铁壁挂固定板与卷曲斜撑托架（牢固安装于实心转角壁外，远离柱子 z=2.02 与窗户）
    const wallPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.52, 0.14)), wroughtIronMat);
    wallPlate.position.set(wallX, mountY - 0.14, mountZ);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(wallX, mountY, mountZ),
      new THREE.Vector3(wallX + sideSign * 0.42, mountY + 0.04, mountZ),
      new THREE.Vector3(wallX + sideSign * 0.88, mountY, mountZ),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.024, 7, false)), wroughtIronMat);
    const strutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(wallX, mountY - 0.34, mountZ),
      new THREE.Vector3(wallX + sideSign * 0.26, mountY - 0.22, mountZ),
      new THREE.Vector3(wallX + sideSign * 0.48, mountY + 0.01, mountZ),
    ]);
    const strut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strutCurve, 10, 0.016, 6, false)), wroughtIronMat);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 8, 6)), brassMat);
    finial.position.set(wallX + sideSign * 0.90, mountY, mountZ);

    const bp = new THREE.Group();
    bp.position.set(wallX + sideSign * 0.46, mountY - 0.02, mountZ);
    const flagGeo = tracker.geo(new THREE.PlaneGeometry(0.72, 1.62, 6, 10));
    const fPos = flagGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      const fy = fPos.getY(i);
      const wave = Math.sin((fx / 0.36) * Math.PI * 1.5) * 0.028 * (0.5 - fy / 1.62);
      fPos.setZ(i, wave);
    }
    fPos.needsUpdate = true;
    flagGeo.computeVertexNormals();
    const flag = new THREE.Mesh(flagGeo, bannerMat);
    flag.position.y = -0.84;
    bp.add(flag);
    villaGroup.add(wallPlate, arm, strut, finial, bp);
    villaBanners.push({ pivot: bp, phase: idx * 1.7 });
  });
  group.add(villaGroup);

  // 2.2 白石雕花护栏露台地坪 + 贵族晚宴圆桌 + 6盏锻铁晚宴风灯（可级联点亮！）
  const terraceGroup = new THREE.Group();
  const terraceDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.8, 0.22, 4.2)), wetStoneMat);
  terraceDeck.position.set(-15.5, 0.04, -1.1);
  terraceDeck.receiveShadow = true;
  terraceGroup.add(terraceDeck);

  // 露台石阶（向下连往白沙贝壳湾）
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.14, 2.5)), porcelainTrimMat);
    step.position.set(-10.1 + s * 0.42, 0.06 - s * 0.05, -0.4);
    step.receiveShadow = true;
    terraceGroup.add(step);
  }

  // 白石车床古典宝瓶雕花栏杆（露台前缘西半部 & 东侧转角，升级 LatheGeometry 宝瓶柱与柱顶饰球）
  const terraceBalusterProfile = [
    new THREE.Vector2(0.075, 0.00),
    new THREE.Vector2(0.072, 0.07),
    new THREE.Vector2(0.046, 0.14),
    new THREE.Vector2(0.088, 0.27),
    new THREE.Vector2(0.068, 0.42),
    new THREE.Vector2(0.042, 0.54),
    new THREE.Vector2(0.072, 0.62),
    new THREE.Vector2(0.076, 0.66),
  ];
  const terraceBalusterGeo = tracker.geo(new THREE.LatheGeometry(terraceBalusterProfile, 12));
  const addBalustrade = (x0, z0, x1, z1, count) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const ang = Math.atan2(z1 - z0, x1 - x0);
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.11, 0.22)), porcelainTrimMat);
    rail.position.set((x0 + x1) * 0.5, 0.92, (z0 + z1) * 0.5);
    rail.rotation.y = -ang;
    const railCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.04, 0.045, 0.26)), whiteTimberMat);
    railCap.position.set((x0 + x1) * 0.5, 0.99, (z0 + z1) * 0.5);
    railCap.rotation.y = -ang;
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.14, 0.24)), porcelainTrimMat);
    base.position.set((x0 + x1) * 0.5, 0.2, (z0 + z1) * 0.5);
    base.rotation.y = -ang;
    terraceGroup.add(rail, railCap, base);
    for (let i = 0; i <= count; i++) {
      const f = i / count;
      const bx = x0 + (x1 - x0) * f;
      const bz = z0 + (z1 - z0) * f;
      const baluster = new THREE.Mesh(terraceBalusterGeo, porcelainTrimMat);
      baluster.position.set(bx, 0.24, bz);
      terraceGroup.add(baluster);
    }
  };
  addBalustrade(-20.7, 0.9, -16.8, 0.9, 7);
  addBalustrade(-13.4, 0.9, -10.3, 0.9, 6);
  addBalustrade(-20.7, -2.9, -20.7, 0.9, 7);

  // 贵族星夜晚宴圆桌（x: -14.8, z: -1.35）
  const banquetGroup = new THREE.Group();
  banquetGroup.position.set(-14.8, 0.15, -1.35);
  const clothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    roughness: 0.68,
    metalness: 0.04,
  }));
  const tableCloth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.18, 1.28, 0.82, 20)), clothMat);
  tableCloth.position.y = 0.42;
  tableCloth.castShadow = true;
  const tableRimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.19, 0.025, 8, 28)), brassMat);
  tableRimGold.rotation.x = Math.PI * 0.5;
  tableRimGold.position.y = 0.82;
  banquetGroup.add(tableCloth, tableRimGold);

  // 银质茶具、双层点心塔与中央三头烛台
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.92,
  }));
  const teapot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 12, 10)), silverMat);
  teapot.position.set(-0.36, 0.96, 0.2);
  const trayLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.22, 0.04, 14)), silverMat);
  trayLow.position.set(0.38, 0.92, 0.16);
  const trayHigh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.15, 0.04, 14)), silverMat);
  trayHigh.position.set(0.38, 1.14, 0.16);
  const trayStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.04, 0.28, 8)), silverMat);
  trayStem.position.set(0.38, 0.98, 0.16);
  // 中央黄铜三支烛台
  const candStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.08, 0.34, 8)), brassMat);
  candStem.position.set(0, 1.0, -0.05);
  const tableFlames = [];
  [-0.14, 0, 0.14].forEach((cx, ci) => {
    const wax = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.18 + (ci === 1 ? 0.06 : 0), 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }))
    );
    wax.position.set(cx, 1.24, -0.05);
    const flMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe082, transparent: true, opacity: 0.95 }));
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, 0.11, 6)), flMat);
    fl.position.set(cx, 1.38 + (ci === 1 ? 0.04 : 0), -0.05);
    banquetGroup.add(wax, fl);
    tableFlames.push(fl);
  });
  banquetGroup.add(teapot, trayLow, trayHigh, trayStem, candStem);

  // 4 把镂空细框锻铁高背晚宴椅（错开左下角白栏杆视线，彻底告别黑方块椅背！）
  const chairStileGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.016, 0.48, 6));
  const chairArchGeo = tracker.geo(new THREE.TorusGeometry(0.19, 0.016, 6, 14, Math.PI));
  const chairCrossGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 6));
  chairCrossGeo.rotateZ(Math.PI * 0.5);
  const chairScrollGeo = tracker.geo(new THREE.TorusGeometry(0.105, 0.011, 6, 14));
  const chairSpindleGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.44, 6));
  const chairLegGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.016, 0.46, 6));
  [0.18, 1.72, 3.32, 4.88].forEach((ang) => {
    const ch = new THREE.Group();
    ch.position.set(Math.cos(ang) * 1.50, 0, Math.sin(ang) * 1.50);
    ch.rotation.y = -ang - Math.PI * 0.5;
    const seat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.26, 0.055, 14)), clothMat);
    seat.position.y = 0.46;
    const seatRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.265, 0.013, 6, 16)), wroughtIronMat);
    seatRim.rotation.x = Math.PI * 0.5;
    seatRim.position.y = 0.435;

    // 镂空锻铁拱顶细框椅背（双细立柱 + 圆拱顶轨 + 横档 + 中央椭圆卷花环 + 中央细竖棂）
    const stileL = new THREE.Mesh(chairStileGeo, wroughtIronMat);
    stileL.position.set(-0.19, 0.70, -0.23);
    const stileR = new THREE.Mesh(chairStileGeo, wroughtIronMat);
    stileR.position.set(0.19, 0.70, -0.23);
    const topArch = new THREE.Mesh(chairArchGeo, wroughtIronMat);
    topArch.position.set(0, 0.92, -0.23);
    const lowBar = new THREE.Mesh(chairCrossGeo, wroughtIronMat);
    lowBar.position.set(0, 0.56, -0.23);
    const midScroll = new THREE.Mesh(chairScrollGeo, wroughtIronMat);
    midScroll.scale.set(0.84, 1.24, 1);
    midScroll.position.set(0, 0.78, -0.23);
    const centerSpindle = new THREE.Mesh(chairSpindleGeo, wroughtIronMat);
    centerSpindle.position.set(0, 0.78, -0.23);

    ch.add(seat, seatRim, stileL, stileR, topArch, lowBar, midScroll, centerSpindle);
    // 4 根纤细斜展锻铁椅腿
    for (let li = 0; li < 4; li++) {
      const la = (li / 4) * Math.PI * 2 + Math.PI * 0.25;
      const leg = new THREE.Mesh(chairLegGeo, wroughtIronMat);
      leg.position.set(Math.cos(la) * 0.19, 0.22, Math.sin(la) * 0.19);
      leg.rotation.z = -Math.cos(la) * 0.10;
      leg.rotation.x = Math.sin(la) * 0.10;
      ch.add(leg);
    }
    banquetGroup.add(ch);
  });
  terraceGroup.add(banquetGroup);

  // 6 盏可级联点亮的镂空锻铁温暖玻璃金属灯：前 4 盏稳坐白石护栏墩，后 2 盏以锻铁卷曲壁挂弯臂+柱环牢固锚固于科林斯立柱侧面（x=-19.25/-14.35, z=-2.88），彻底消灭空中幽灵灯与悬空石墩！
  const villaLanterns = [];
  const lanternCoords = [
    { x: -20.4, y: 1.04, z: 0.90, mode: 'pier' },
    { x: -16.9, y: 1.04, z: 0.90, mode: 'pier' },
    { x: -13.4, y: 1.04, z: 0.90, mode: 'pier' },
    { x: -10.4, y: 1.04, z: 0.90, mode: 'pier' },
    { x: -19.25, y: 3.15, z: -2.44, mode: 'sconce', colZ: -2.88 },
    { x: -14.35, y: 3.15, z: -2.44, mode: 'sconce', colZ: -2.88 },
  ];
  const lRibGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.38, 6));
  const lFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe8a8 }));
  lanternCoords.forEach((spec, idx) => {
    const { x: lx, y: ly, z: lz, mode } = spec;
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);

    if (mode === 'pier') {
      const postCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.12, 0.32)), porcelainTrimMat);
      postCap.position.y = -0.04;
      lg.add(postCap);
    } else {
      // 锻铁抱柱箍环 + 壁板 + 上部 S 形卷曲吊挂弯臂 + 下部 C 形承托卷铁（牢固锚固于 z = colZ 科林斯立柱，零悬空！）
      const dzCol = spec.colZ - lz; // -0.44，指向后方立柱中心
      const colCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.022, 6, 18)), wroughtIronMat);
      colCollar.rotation.x = Math.PI * 0.5;
      colCollar.position.set(0, 0.24, dzCol);
      const colCollarLow = colCollar.clone();
      colCollarLow.position.y = -0.06;
      const wallPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.54, 0.05)), wroughtIronMat);
      wallPlate.position.set(0, 0.16, dzCol + 0.21);
      const upperArmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.36, dzCol + 0.21),
        new THREE.Vector3(0, 0.58, dzCol + 0.34),
        new THREE.Vector3(0, 0.72, -0.08),
        new THREE.Vector3(0, 0.64, 0.0),
      ]);
      const upperArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(upperArmCurve, 14, 0.020, 7, false)), wroughtIronMat);
      const lowerBraceCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.08, dzCol + 0.21),
        new THREE.Vector3(0, -0.10, dzCol + 0.36),
        new THREE.Vector3(0, 0.03, -0.04),
        new THREE.Vector3(0, 0.04, 0.0),
      ]);
      const lowerBrace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lowerBraceCurve, 12, 0.014, 6, false)), wroughtIronMat);
      const scrollCurl = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 6, 12)), wroughtIronMat);
      scrollCurl.rotation.y = Math.PI * 0.5;
      scrollCurl.position.set(0, 0.44, dzCol + 0.30);
      lg.add(colCollar, colCollarLow, wallPlate, upperArm, lowerBrace, scrollCurl);
    }

    // 精致黄铜托座与顶环
    const baseCradle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.10, 0.07, 6)), brassMat);
    baseCradle.position.y = 0.055;
    const topRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.015, 6, 12)), brassMat);
    topRing.rotation.x = Math.PI * 0.5;
    topRing.position.y = 0.44;
    // 6 根纤细镂空锻铁棱柱（透出完整通透的温暖磨砂玻璃灯罩！）
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(lRibGeo, wroughtIronMat);
      rib.position.set(Math.cos(a) * 0.145, 0.255, Math.sin(a) * 0.145);
      rib.rotation.z = -Math.cos(a) * 0.12;
      rib.rotation.x = Math.sin(a) * 0.12;
      lg.add(rib);
    }
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.21, 0.16, 6)), wroughtIronMat);
    cap.position.y = 0.52;
    const capFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 6)), brassMat);
    capFinial.position.y = 0.62;
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffefc6,
      emissive: new THREE.Color(0xf0a244),
      emissiveIntensity: 0.68,
      roughness: 0.30,
      transparent: true,
      opacity: 0.84,
    }));
    const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.148, 0.108, 0.35, 6)), glassMat);
    glass.position.y = 0.255;
    const flame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.10, 6)), lFlameMat);
    flame.position.y = 0.24;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffbe60,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.26;
    halo.scale.set(1.75, 1.75, 1);
    lg.add(baseCradle, topRing, cap, capFinial, glass, flame, halo);
    terraceGroup.add(lg);
    villaLanterns.push({
      group: lg,
      glassMat,
      haloMat,
      halo,
      litAmount: 0.35,
      delay: idx * 0.16,
    });
  });

  // [PointLight #1] 露台晚宴中心暖光主灯
  const terraceLight = new THREE.PointLight(0xffbe68, 1.35, 16, 1.65);
  terraceLight.position.set(-14.8, 2.5, -1.25);
  terraceGroup.add(terraceLight);

  // 晚宴暖橘荧光升腾微粒（24 枚）
  const banquetEmberCount = 24;
  const banquetEmberPos = new Float32Array(banquetEmberCount * 3);
  const banquetEmberMeta = [];
  for (let i = 0; i < banquetEmberCount; i++) {
    const a = (i / banquetEmberCount) * Math.PI * 2;
    const r = 0.4 + (i % 5) * 0.62;
    banquetEmberMeta.push({
      bx: -14.8 + Math.cos(a) * r,
      bz: -1.2 + Math.sin(a) * r,
      y: 0.5 + (i % 7) * 0.42,
      speed: 0.32 + (i % 4) * 0.12,
      phase: i * 0.83,
    });
    banquetEmberPos[i * 3] = banquetEmberMeta[i].bx;
    banquetEmberPos[i * 3 + 1] = banquetEmberMeta[i].y;
    banquetEmberPos[i * 3 + 2] = banquetEmberMeta[i].bz;
  }
  const banquetEmberGeo = tracker.geo(new THREE.BufferGeometry());
  banquetEmberGeo.setAttribute('position', new THREE.BufferAttribute(banquetEmberPos, 3));
  const banquetEmberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffc870,
    size: 0.36,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const banquetEmbers = new THREE.Points(banquetEmberGeo, banquetEmberMat);
  terraceGroup.add(banquetEmbers);
  group.add(terraceGroup);

  // 2.3 白沙贝壳湾与木质观海礁石阶梯（x: -10.8 ~ -4.4, z: -2.6 ~ 3.2）
  const coveGroup = new THREE.Group();
  const sandMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: sandCoveFeatheredTex,
    color: 0xf4ead8,
    roughness: 0.88,
    metalness: 0.03,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  rainReactiveMats.push({ mat: sandMat, dryR: 0.88, wetR: 0.36 });

  // 有机噪声 Alpha 羽化白沙贝壳湾（中心平缓隆起 y=0.06 托起潮池与贝壳，边缘自然羽化融入草甸，彻底告别硬切大圆饼）
  const sandCoveGeo = tracker.geo(new THREE.PlaneGeometry(9.6, 6.9, 36, 28));
  sandCoveGeo.rotateX(-Math.PI * 0.5);
  const scPos = sandCoveGeo.attributes.position;
  for (let i = 0; i < scPos.count; i++) {
    const sx = scPos.getX(i);
    const sz = scPos.getZ(i);
    const r = Math.hypot(sx / 4.8, sz / 3.45);
    const t = Math.min(1, Math.max(0, (r - 0.55) / 0.45));
    const smoothDrop = t * t * (3 - 2 * t);
    const ripple = (Math.sin(sx * 1.15 + sz * 0.85) * 0.004) * (1 - smoothDrop);
    scPos.setY(i, 0.056 * (1 - smoothDrop) + 0.008 + ripple);
  }
  scPos.needsUpdate = true;
  sandCoveGeo.computeVertexNormals();
  const sandCove = new THREE.Mesh(sandCoveGeo, sandMat);
  sandCove.position.set(-7.3, 0.0, 0.45);
  sandCove.receiveShadow = true;
  coveGroup.add(sandCove);

  // 自然连贯衔接别墅露台的木栈观景台（西侧延展木栈连廊接至露台石阶，优雅细柱扶手 + 2 盏温暖磨砂玻璃柱灯，彻底告别“孤岛棉签木台”！）
  const jettyGroup = new THREE.Group();
  jettyGroup.position.set(-6.8, 0, -1.55);
  const jettyPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.96, 0.14, 2.48)), porcelainQuoinMat);
  jettyPlinth.position.set(0, 0.07, 0);
  jettyPlinth.receiveShadow = true;
  const jettyDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.84, 0.10, 2.34)), warmBoardwalkMat);
  jettyDeck.position.set(0, 0.18, 0);
  jettyDeck.receiveShadow = true;
  jettyGroup.add(jettyPlinth, jettyDeck);

  // 浅雪松长拼木板肌理饰条
  for (let p = -3; p <= 3; p++) {
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.78, 0.024, 0.27)), warmBoardwalkMat);
    plank.position.set(0, 0.242, p * 0.31);
    plank.receiveShadow = true;
    jettyGroup.add(plank);
  }

  // 西侧衔接木栈连廊（自然顺滑连向别墅露台东侧石阶 x = -10.1，彻底消除孤岛割裂感！）
  const bridgePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.55, 0.12, 1.62)), porcelainQuoinMat);
  bridgePlinth.position.set(-2.55, 0.06, 0.14);
  bridgePlinth.receiveShadow = true;
  const bridgeDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.09, 1.54)), warmBoardwalkMat);
  bridgeDeck.position.set(-2.55, 0.16, 0.14);
  bridgeDeck.receiveShadow = true;
  jettyGroup.add(bridgePlinth, bridgeDeck);
  for (let b = 0; b < 7; b++) {
    const bPlank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.022, 1.48)), warmBoardwalkMat);
    bPlank.position.set(-1.52 - b * 0.34, 0.215, 0.14);
    bPlank.receiveShadow = true;
    jettyGroup.add(bPlank);
  }
  // 连廊北缘优雅细木栏杆（顺接观景台扶手）
  for (let bp = 0; bp < 3; bp++) {
    const bx = -1.75 - bp * 0.92;
    const bPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.68, 8)), weatheredWoodMat);
    bPost.position.set(bx, 0.50, -0.60);
    jettyGroup.add(bPost);
  }
  const bridgeRailTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.048, 0.068)), warmBoardwalkMat);
  bridgeRailTop.position.set(-2.62, 0.82, -0.60);
  const bridgeRailMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.032, 0.046)), weatheredWoodMat);
  bridgeRailMid.position.set(-2.62, 0.56, -0.60);
  jettyGroup.add(bridgeRailTop, bridgeRailMid);

  // 优雅细柱护栏与仅 2 盏前侧拐角温暖磨砂玻璃柱灯（彻底移除 4 根棉签白球！）
  const jettyLampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffefd0,
    emissive: 0xffb958,
    emissiveIntensity: 1.05,
    roughness: 0.28,
    transparent: true,
    opacity: 0.86,
  }));
  const slimPostCoords = [
    [-1.34, 1.08, true],
    [1.34, 1.08, true],
    [-1.34, -1.08, false],
    [1.34, -1.08, false],
  ];
  slimPostCoords.forEach(([px, pz, withLantern]) => {
    const baseShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.08, 0.14)), wroughtIronMat);
    baseShoe.position.set(px, 0.24, pz);
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.046, 0.72, 10)), weatheredWoodMat);
    post.position.set(px, 0.60, pz);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.010, 6, 12)), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(px, 0.94, pz);
    jettyGroup.add(baseShoe, post, collar);

    if (withLantern) {
      // 精致温暖磨砂玻璃金属小柱灯（黄铜底托 + 4 细棱金属框 + 磨砂玻璃 + 尖顶小铜帽）
      const lBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.068, 0.04, 6)), brassMat);
      lBase.position.set(px, 0.98, pz);
      const lGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.058, 0.18, 6)), jettyLampGlassMat);
      lGlass.position.set(px, 1.09, pz);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
        const wire = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.19, 5)), wroughtIronMat);
        wire.position.set(px + Math.cos(a) * 0.074, 1.09, pz + Math.sin(a) * 0.074);
        jettyGroup.add(wire);
      }
      const lHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.09, 6)), wroughtIronMat);
      lHood.position.set(px, 1.22, pz);
      const sp = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffcf7e,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      sp.position.set(px, 1.09, pz);
      sp.scale.set(0.86, 0.86, 1);
      jettyGroup.add(lBase, lGlass, lHood, sp);
    } else {
      const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 8, 6)), brassMat);
      finial.position.set(px, 0.98, pz);
      jettyGroup.add(finial);
    }
  });
  // 东侧与后侧纤细暖木双层扶手横木（西侧敞开对接连廊）
  [0.84, 0.56].forEach((ry, ri) => {
    const eastRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, ri === 0 ? 0.052 : 0.034, 2.16)), warmBoardwalkMat);
    eastRail.position.set(1.34, ry, 0);
    jettyGroup.add(eastRail);
  });
  // 面向白沙湾的一级暖木石踏步（回缩至 z = 1.24 紧贴栈台主框彻底消除断缝）与面向海崖的浅木观海阶梯
  const frontStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.09, 0.44)), warmBoardwalkMat);
  frontStep.position.set(0, 0.075, 1.24);
  frontStep.receiveShadow = true;
  jettyGroup.add(frontStep);
  for (let i = 0; i < 4; i++) {
    const stair = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.11, 0.42)), warmBoardwalkMat);
    stair.position.set(0, 0.08 - i * 0.24, -1.35 - i * 0.46);
    stair.receiveShadow = true;
    jettyGroup.add(stair);
  }
  coveGroup.add(jettyGroup);

  // 沙滩风化鹅卵石、2枚柔珊瑚海星、旧浮木与 4 簇低矮柔美滨海草丛（near.js 会在同位替换为细腻手绘花灌丛）
  const starfishMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd98a7c, roughness: 0.72 }));
  [[-8.9, 1.3], [-5.4, 1.95]].forEach(([sx, sz], si) => {
    const sf = new THREE.Group();
    sf.position.set(sx, 0.072, sz);
    sf.rotation.y = si * 1.1;
    sf.scale.setScalar(0.75);
    for (let arm = 0; arm < 5; arm++) {
      const a = (arm / 5) * Math.PI * 2;
      const limb = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.26, 5)), starfishMat);
      limb.rotation.z = -Math.PI * 0.5;
      limb.rotation.y = a;
      limb.position.set(Math.cos(a) * 0.11, 0, Math.sin(a) * 0.11);
      sf.add(limb);
    }
    coveGroup.add(sf);
  });

  // 盐蚀日晒银灰风化漂流木（提亮为银灰漂流木色，彻底告别暗褐泥块）
  const driftwoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: weatheredDriftwoodTex,
    normalMap: cloneOptTex(warmWoodBase?.map?.userData?.normalMap || worldTex.normals?.walnut, 2, 1),
    normalScale: new THREE.Vector2(0.62, 0.62),
    color: 0xe4e9ef,
    emissive: 0x3b495e,
    emissiveIntensity: 0.24,
    roughness: 0.88,
    metalness: 0.02,
  }));
  const buildTaperedSplinterTube = (curve, tubularSegs, radius, radSegs, startScale, endScale, seedNum) => {
    const tGeo = new THREE.TubeGeometry(curve, tubularSegs, radius, radSegs, false);
    const tPos = tGeo.attributes.position;
    const stride = radSegs + 1;
    const tmpCenter = new THREE.Vector3();
    const tmpTan = new THREE.Vector3();
    for (let s = 0; s <= tubularSegs; s++) {
      const t = s / tubularSegs;
      curve.getPointAt(t, tmpCenter);
      curve.getTangentAt(t, tmpTan).normalize();
      const baseTaper = THREE.MathUtils.lerp(startScale, endScale, Math.pow(t, 1.15));
      for (let r = 0; r <= radSegs; r++) {
        const vi = s * stride + r;
        const dx = tPos.getX(vi) - tmpCenter.x;
        const dy = tPos.getY(vi) - tmpCenter.y;
        const dz = tPos.getZ(vi) - tmpCenter.z;
        // 末端锯齿状破茬收尖（近尾段按圆周不对称劈裂拉长并收敛至锐尖）
        const angKey = (r === radSegs) ? 0 : r;
        const splHash = hash3Beach(angKey * 13 + 7, seedNum, 31, 409);
        const tipMask = Math.max(0, (t - 0.72) / 0.28);
        const radMul = baseTaper * (1.0 - tipMask * tipMask * (0.45 + splHash * 0.48));
        const axialJut = tipMask * tipMask * (splHash - 0.35) * radius * 2.2;
        tPos.setXYZ(
          vi,
          tmpCenter.x + dx * radMul + tmpTan.x * axialJut,
          tmpCenter.y + dy * radMul + tmpTan.y * axialJut,
          tmpCenter.z + dz * radMul + tmpTan.z * axialJut
        );
      }
    }
    tPos.needsUpdate = true;
    tGeo.computeVertexNormals();
    return tracker.geo(tGeo);
  };

  const driftwoodGroup = new THREE.Group();
  driftwoodGroup.position.set(-9.4, 0.048, 1.95);
  driftwoodGroup.rotation.y = 0.36;
  const dwMainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.92, 0.06, 0.14),
    new THREE.Vector3(-0.32, 0.10, -0.05),
    new THREE.Vector3(0.30, 0.065, 0.04),
    new THREE.Vector3(0.86, -0.012, -0.08),
  ]);
  const dwMain = new THREE.Mesh(buildTaperedSplinterTube(dwMainCurve, 20, 0.092, 8, 1.18, 0.18, 11), driftwoodMat);
  const dwBranchA = new THREE.Mesh(
    buildTaperedSplinterTube(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.085, -0.02),
      new THREE.Vector3(0.22, 0.125, 0.18),
      new THREE.Vector3(0.52, -0.008, 0.32),
    ]), 12, 0.044, 7, 1.0, 0.14, 23),
    driftwoodMat
  );
  const dwBranchB = new THREE.Mesh(
    buildTaperedSplinterTube(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.28, 0.075, 0.03),
      new THREE.Vector3(0.52, 0.135, -0.17),
      new THREE.Vector3(0.74, 0.035, -0.29),
    ]), 12, 0.034, 7, 1.0, 0.12, 37),
    driftwoodMat
  );
  const dwBurl = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.112, 1)), driftwoodMat);
  dwBurl.scale.set(1.2, 0.82, 1.0);
  dwBurl.position.set(-0.88, 0.065, 0.13);

  // 浮木右侧入沙处柔和风沙堆枕 + 贴地沙影（稳稳吃进白沙，零悬浮感）
  const sandDriftMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shellSandTex,
    color: 0xe6dcc8,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const dwSandMoundA = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.26, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    sandDriftMat
  );
  dwSandMoundA.scale.set(1.45, 0.24, 1.10);
  dwSandMoundA.position.set(0.74, 0.004, -0.10);
  const dwSandMoundB = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.20, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    sandDriftMat
  );
  dwSandMoundB.scale.set(1.30, 0.22, 1.05);
  dwSandMoundB.position.set(0.46, 0.004, 0.28);

  const dwSandShadow = H.createContactShadowDecal(tracker, {
    width: 1.88,
    depth: 0.78,
    opacity: 0.22,
    y: 0.015,
    shape: 'oval',
    color: 0x3b342b,
  });
  dwSandShadow.position.set(0.05, 0.015, 0.04);

  driftwoodGroup.add(dwMain, dwBranchA, dwBranchB, dwBurl, dwSandMoundA, dwSandMoundB, dwSandShadow);
  coveGroup.add(driftwoodGroup);

  // 低矮柔和的滨海海草软叶簇（由 near.js 自动可逆升级为手绘多层灌丛）
  const reedPivots = [];
  const reedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c8f68,
    emissive: 0x1a382b,
    emissiveIntensity: 0.22,
    roughness: 0.8,
  }));
  const plumeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6dec8,
    emissive: 0x3b3830,
    emissiveIntensity: 0.18,
    roughness: 0.72,
  }));
  [[-10.3, 2.35], [-10.1, -2.35], [-4.1, -2.55], [-4.8, 2.75]].forEach(([rx, rz], ri) => {
    const rp = new THREE.Group();
    rp.position.set(rx, 0.02, rz);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + ri * 0.7;
      const tuft = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.24 + (k % 2) * 0.07, 1)), reedMat);
      tuft.scale.set(1.25, 0.62, 1.15);
      tuft.position.set(Math.cos(a) * 0.22, 0.15, Math.sin(a) * 0.18);
      rp.add(tuft);
    }
    const softPlume = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 8, 6)), plumeMat);
    softPlume.scale.set(1.15, 0.78, 1.15);
    softPlume.position.set(0.06, 0.34, 0);
    rp.add(softPlume);
    coveGroup.add(rp);
    reedPivots.push({ group: rp, phase: ri * 1.3 });
  });

  // 2.4 【创意亮点②】月虹螺贝壳拾遗星链（雪瓷乳白珍珠母贝微虹光泽 + 38% 真实尺度，杜绝巨型荧光塑料海螺）
  const shellPalette = [
    { tint: 0xfbf7f0, emissive: 0xdbe9f6, name: '潮汐初光螺' },
    { tint: 0xf8f1ec, emissive: 0xe6d6dc, name: '暮霞珠母螺' },
    { tint: 0xf2f7fb, emissive: 0xc2ddf5, name: '月影冰蓝螺' },
    { tint: 0xf6f3fa, emissive: 0xd6d2ee, name: '星汐紫虹螺' },
    { tint: 0xfcfaf6, emissive: 0xd4eaf8, name: '维斯特利亚月虹王螺' },
  ];

  // 半空星链展示区中心（位于贝壳湾木栈台旁）
  const starChainCenter = new THREE.Vector3(-6.8, 2.08, 0.45);
  const starChainGroup = new THREE.Group();
  starChainGroup.position.copy(starChainCenter);
  coveGroup.add(starChainGroup);

  // 发光弧形星丝骨架（开局未拾取任何海螺时完全隐藏，彻底消除左侧礁石上方幽灵斜椭圆穿帮！）
  const starWireMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const starWireArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.018, 8, 42)), starWireMat);
  starWireArc.rotation.x = Math.PI * 0.18;
  starWireArc.visible = false;
  starChainGroup.add(starWireArc);

  // 集齐 5 枚解锁的璀璨珍珠虹环
  const rainbowRingMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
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
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float ring = exp(-pow((r - 0.72) * 9.5, 2.0)) + exp(-pow((r - 0.46) * 12.0, 2.0)) * 0.55;
        vec3 col = 0.55 + 0.45 * cos(ang * 2.0 + uTime * 2.2 + vec3(0.0, 2.1, 4.2));
        float sparkle = 0.75 + 0.25 * sin(ang * 10.0 - uTime * 4.5);
        gl_FragColor = vec4(col * 1.3, ring * sparkle * uOpacity);
      }
    `,
  }));
  const rainbowRingMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.4, 3.4)), rainbowRingMat);
  starChainGroup.add(rainbowRingMesh);

  // [PointLight #4] 月虹贝壳星链局部虹光（随收集数增强）
  const shellChainLight = new THREE.PointLight(0x93c5fd, 0.16, 8.5, 1.7);
  shellChainLight.position.copy(starChainCenter);
  coveGroup.add(shellChainLight);

  // 沙滩 5 枚实景珍珠月虹螺（缩小至原尺度 38% -> scale: 0.30，雅致雪瓷珍珠微虹光泽）
  const beachShellPositions = [
    new THREE.Vector3(-8.2, 0.10, 1.55),
    new THREE.Vector3(-6.1, 0.10, 2.05),
    new THREE.Vector3(-7.4, 0.10, 0.95),
    new THREE.Vector3(-5.6, 0.10, 0.82),
    new THREE.Vector3(-8.4, 0.10, -0.35),
  ];
  const shellItems = [];
  for (let i = 0; i < 5; i++) {
    const pal = shellPalette[i];
    const conch = createConchShellMesh(THREE, tracker, {
      scale: 0.30,
      tint: pal.tint,
      emissive: pal.emissive,
      nacreTex: nacreShellTex,
    });
    conch.group.position.copy(beachShellPositions[i]);
    conch.group.rotation.set(0.15, i * 1.25, 0.1);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: pal.emissive,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(0.32, 0.32, 1);
    conch.group.add(halo);
    coveGroup.add(conch.group);

    // 对应星链上的 5 个轨道挂点
    const ang = (i / 5) * Math.PI * 2 - Math.PI * 0.5;
    const targetLocal = new THREE.Vector3(Math.cos(ang) * 1.12, Math.sin(ang) * 0.85, Math.sin(ang) * 0.36);

    shellItems.push({
      idx: i,
      name: pal.name,
      conch,
      haloMat,
      startPos: beachShellPositions[i].clone(),
      targetLocal,
      state: 'ground', // 'ground' | 'flying' | 'orbit'
      flyT: 0,
    });
  }

  // 月虹螺拾取星尘爆裂粒子（32枚）
  const shellBurstCount = 32;
  const shellBurstPos = new Float32Array(shellBurstCount * 3);
  const shellBurstVel = [];
  let shellBurstLife = 0;
  for (let i = 0; i < shellBurstCount; i++) {
    shellBurstVel.push({ vx: 0, vy: 0, vz: 0 });
    shellBurstPos[i * 3] = starChainCenter.x;
    shellBurstPos[i * 3 + 1] = starChainCenter.y;
    shellBurstPos[i * 3 + 2] = starChainCenter.z;
  }
  const shellBurstGeo = tracker.geo(new THREE.BufferGeometry());
  shellBurstGeo.setAttribute('position', new THREE.BufferAttribute(shellBurstPos, 3));
  const shellBurstMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xe0f2fe,
    size: 0.42,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const shellBurstPoints = new THREE.Points(shellBurstGeo, shellBurstMat);
  coveGroup.add(shellBurstPoints);

  function triggerShellBurst(originVec, hexColor = 0xe0f2fe) {
    shellBurstLife = 1.0;
    shellBurstMat.color.setHex(hexColor);
    const arr = shellBurstGeo.attributes.position.array;
    for (let i = 0; i < shellBurstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.2) * 2.2;
      const spd = 1.2 + Math.random() * 2.4;
      shellBurstVel[i].vx = Math.cos(a) * spd;
      shellBurstVel[i].vy = 0.8 + elev;
      shellBurstVel[i].vz = Math.sin(a) * spd;
      arr[i * 3] = originVec.x;
      arr[i * 3 + 1] = originVec.y;
      arr[i * 3 + 2] = originVec.z;
    }
    shellBurstGeo.attributes.position.needsUpdate = true;
  }

  group.add(coveGroup);

  // 西端通往利维莫尔镇的滨海木牌指路柱（x: -20.5, z: -1.4）
  const signGroup = new THREE.Group();
  signGroup.position.set(-20.4, 0, -1.65);
  const signPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 2.25, 7)), weatheredWoodMat);
  signPost.position.y = 1.12;
  const signBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.32, 0.09)), weatheredWoodMat);
  signBoard.position.set(-0.22, 1.82, 0);
  signBoard.rotation.y = 0.18;
  signGroup.add(signPost, signBoard);
  group.add(signGroup);

  /* ==========================================================================
   * 阶段二 · 再精细化（中段）：金蓝野花草甸小径、风化旧木栏杆与双雕花石灯笼
   * ========================================================================== */

  // 3.1 蜿蜒暖调石灰岩踏石小径（全段严格净空防重叠检验，分离最右侧重叠踏步石，每块草隙呼吸分明！）
  const pathCenterZ = (x) => 0.25 + Math.sin(x * 0.23) * 0.68;
  const pathGroup = new THREE.Group();
  const rngPath = makeRng(44192);
  const placedPathStones = [];
  const canPlaceStone = (cx, cz, effR, minGap = 0.16) => {
    for (let k = 0; k < placedPathStones.length; k++) {
      const ps = placedPathStones[k];
      if (Math.hypot(cx - ps.x, cz - ps.z) < effR + ps.r + minGap) return false;
    }
    return true;
  };
  for (let i = 0; i < 23; i++) {
    const px = -9.6 + i * 1.08 + (rngPath() - 0.5) * 0.12;
    const pz = pathCenterZ(px) + (rngPath() - 0.5) * 0.26;
    const rad = 0.25 + rngPath() * 0.10;
    const sx = 1.08 + rngPath() * 0.18;
    const sz = 0.74 + rngPath() * 0.20;
    const effR = rad * 1.10 * Math.max(sx, sz);
    const slab = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(rad, rad * 1.10, 0.065, 7)),
      pathSlateMat
    );
    slab.scale.set(sx, 1, sz);
    slab.position.set(px, 0.018, pz);
    slab.rotation.set((rngPath() - 0.5) * 0.03, rngPath() * Math.PI, (rngPath() - 0.5) * 0.03);
    slab.receiveShadow = true;
    pathGroup.add(slab);
    placedPathStones.push({ x: px, z: pz, r: effR });
  }
  // 偶缀自然小伴石（严格外移并校验与全部主石/伴石净空 >= 0.18m，杜绝任何两块踏步石重叠！）
  for (let i = 1; i < placedPathStones.length; i += 3) {
    const host = placedPathStones[i];
    const subRad = 0.12 + rngPath() * 0.05;
    const subEffR = subRad * 1.12;
    const sideSign = i % 2 === 0 ? 1 : -1;
    const spx = host.x + (rngPath() - 0.5) * 0.34;
    const spz = host.z + sideSign * (host.r + subEffR + 0.24);
    if (!canPlaceStone(spx, spz, subEffR, 0.18)) continue;
    const sub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(subRad, subRad * 1.12, 0.055, 6)), pathSlateMat);
    sub.position.set(spx, 0.014, spz);
    sub.rotation.y = rngPath() * Math.PI;
    sub.receiveShadow = true;
    pathGroup.add(sub);
    placedPathStones.push({ x: spx, z: spz, r: subEffR });
  }
  group.add(pathGroup);

  // 3.2 柔润自然海崖野花草甸（抬升草根顶点色与环境光消除黑根“塑料刷子”割裂感，并分层均匀打散斑秃分布）
  const PICNIC_EX = { cx: -2.95, cz: 1.95, cos: Math.cos(0.16), sin: Math.sin(0.16), halfW: 1.19, halfD: 0.89, margin: 0.82 };
  const isExcludedFromMeadow = (x, z) => {
    // 1. 避开蜿蜒崖顶石板小径（适度收紧避免过大斑秃空带）
    if (Math.abs(z - pathCenterZ(x)) < 0.88) return true;
    // 2. 精确避开海崖雪瓷野餐毯
    const pdx = x - PICNIC_EX.cx;
    const pdz = z - PICNIC_EX.cz;
    const plx = pdx * PICNIC_EX.cos - pdz * PICNIC_EX.sin;
    const plz = pdx * PICNIC_EX.sin + pdz * PICNIC_EX.cos;
    const pqx = Math.max(0, Math.abs(plx) - PICNIC_EX.halfW);
    const pqz = Math.max(0, Math.abs(plz) - PICNIC_EX.halfD);
    if (Math.hypot(pqx, pqz) < PICNIC_EX.margin) return true;
    // 3. 避开西侧别墅露台、白沙贝壳湾（含前沿与柔羽岸线）、观景木栈台与露台连廊，杜绝草穿白沙
    if (x < -10.0 && z < 1.45) return true;
    if (Math.hypot((x + 7.3) / 5.15, (z - 0.55) / 3.72) < 1.0) return true;
    if (Math.abs(x + 6.8) < 2.15 && Math.abs(z + 1.55) < 1.85) return true;
    if (x > -10.8 && x < -7.4 && z > -2.6 && z < -0.2) return true;
    // 4. 避开潮石标本、步道灯(-4.85,-1.85)、观海长椅(2.65,-1.95)、右路灯(3.45,-2.42)、写生画架/速写本/圆凳、双石灯柱与调频石碑
    if (Math.hypot(x + 4.35, z + 0.78) < 1.48) return true;
    if (Math.hypot(x + 4.85, z + 1.85) < 0.78) return true;
    if (Math.abs(x - 2.65) < 1.48 && Math.abs(z + 1.95) < 0.96) return true;
    if (Math.hypot(x - 3.45, z + 2.42) < 0.62) return true;
    if (Math.hypot((x - 4.42) / 1.85, (z + 0.98) / 1.24) < 1.0) return true;
    if (Math.hypot(x + 3.55, z + 2.88) < 0.78) return true;
    if (Math.hypot(x - 8.6, z + 2.45) < 0.78) return true;
    if (Math.hypot(x - 13.4, z + 0.95) < 0.80) return true;
    return false;
  };
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -12,
    maxX: 14,
    minZ: -4.8,
    maxZ: 3.5,
    count: 620,
    grassColor: 0x568d5e,
    flowerColors: [0xdcc278, 0x8eb8e0, 0x5c9468, 0x72a27a],
    glowStrength: 0.14,
    excludePath: isExcludedFromMeadow,
  });
  if (meadow.material) {
    meadow.material.roughness = 0.78;
    meadow.material.emissive = new THREE.Color(0x284d34);
    meadow.material.emissiveIntensity = 0.34;
    meadow.material.vertexColors = true;
    meadow.material.needsUpdate = true;
  }
  // 顶点色根部提亮抵消过暗 rootAO（消除黑根“塑料刷子”割裂感）+ 分层打散斑秃空洞 + 柔和海风草叶弯弧
  meadow.group.scale.set(1, 0.78, 1);
  meadow.group.traverse((obj) => {
    if (!obj || !obj.isInstancedMesh || !obj.geometry) return;
    const pos = obj.geometry.attributes && obj.geometry.attributes.position;
    if (pos) {
      const vCols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const hFrac = Math.min(1, Math.max(0, vy / 0.64));
        const arch = hFrac * hFrac;
        const taper = 1.0 - 0.18 * hFrac;
        const radLen = Math.hypot(vx, vz) || 1;
        const pushOut = 0.105 * arch;
        pos.setXYZ(
          i,
          vx * taper + (vx / radLen) * pushOut,
          vy - 0.042 * arch,
          vz * taper + (vz / radLen) * pushOut
        );
        // 根部顶点色抬升至 1.58×（精准补偿着色器 0.62 rootAO，令草根与绿草地自然无缝融合！）
        const rootLift = 1.0 - Math.min(1, hFrac / 0.62);
        const smoothLift = rootLift * rootLift * (3.0 - 2.0 * rootLift);
        vCols[i * 3] = 1.02 + smoothLift * 0.52;
        vCols[i * 3 + 1] = 1.05 + smoothLift * 0.56;
        vCols[i * 3 + 2] = 1.00 + smoothLift * 0.48;
      }
      pos.needsUpdate = true;
      obj.geometry.setAttribute('color', new THREE.BufferAttribute(vCols, 3));
    }
    // 实例级高度/倾角柔化 + 36% 均匀分层蓝噪打散斑秃分布 + 提亮自然草色
    const rngM = makeRng(91207);
    const m4 = new THREE.Matrix4();
    const pV = new THREE.Vector3();
    const qV = new THREE.Quaternion();
    const sV = new THREE.Vector3();
    const eV = new THREE.Euler();
    const instCol = new THREE.Color();
    const lushGreenTint = new THREE.Color(0x9ed19c);
    const flowerMetaAttr = obj.geometry.attributes && obj.geometry.attributes.aFlowerMeta;

    // 预生成分层抖动草坡填补位，彻底消除原随机簇之间的斑秃空洞
    const stratCols = 22;
    const stratRows = 9;
    const stratPts = [];
    for (let gx = 0; gx < stratCols; gx++) {
      for (let gz = 0; gz < stratRows; gz++) {
        const sx = -11.4 + ((gx + 0.15 + rngM() * 0.70) / stratCols) * 24.8;
        const sz = -4.5 + ((gz + 0.15 + rngM() * 0.70) / stratRows) * 7.8;
        if (!isExcludedFromMeadow(sx, sz)) stratPts.push([sx, sz]);
      }
    }
    let stratCursor = 0;

    for (let i = 0; i < obj.count; i++) {
      obj.getMatrixAt(i, m4);
      m4.decompose(pV, qV, sV);
      eV.setFromQuaternion(qV);
      if (i % 3 === 0 && stratCursor < stratPts.length) {
        const sp = stratPts[stratCursor++];
        pV.x = sp[0];
        pV.z = sp[1];
      }
      const hVar = 0.62 + rngM() * 0.68;
      const wVar = 0.92 + rngM() * 0.36;
      sV.set(sV.x * wVar, sV.y * hVar, sV.z * wVar);
      eV.x += (rngM() - 0.5) * 0.28;
      eV.z += -0.06 + (rngM() - 0.5) * 0.30;
      qV.setFromEuler(eV);
      m4.compose(pV, qV, sV);
      obj.setMatrixAt(i, m4);
      if (rngM() < 0.62) {
        if (flowerMetaAttr) flowerMetaAttr.setY(i, flowerMetaAttr.getY(i) * 0.22);
        if (obj.instanceColor) {
          obj.getColorAt(i, instCol);
          instCol.lerp(lushGreenTint, 0.34);
          obj.setColorAt(i, instCol);
        }
      }
    }
    obj.instanceMatrix.needsUpdate = true;
    if (flowerMetaAttr) flowerMetaAttr.needsUpdate = true;
    if (obj.instanceColor) obj.instanceColor.needsUpdate = true;
  });
  group.add(meadow.group);

  // 3.3 悬崖北缘饱经海风的深棕旧木栏杆（深暖海风旧木色，与前方雪瓷白欧式海滨长椅拉开明暗层次！）
  const fenceWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneWorldTex(warmWoodBase.map, 2, 1),
    normalMap: cloneOptTex(warmWoodBase?.map?.userData?.normalMap || worldTex.normals?.walnut, 2, 1),
    normalScale: new THREE.Vector2(0.50, 0.50),
    roughnessMap: cloneOptTex(warmWoodBase?.map?.userData?.roughnessMap || worldTex.roughness?.walnut, 2, 1),
    color: 0x6b523d,
    emissive: 0x16100a,
    emissiveIntensity: 0.10,
    roughness: 0.84,
    metalness: 0.03,
  }));
  const fenceGroup = new THREE.Group();
  const ropeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb89f7a, roughness: 0.92 }));
  const fencePts = [];
  const rngFence = makeRng(33018);
  for (let i = 0; i < 13; i++) {
    const fx = -5.2 + i * 1.4;
    const fz = -3.22 + Math.sin(i * 0.65) * 0.22;
    const tiltZ = (rngFence() - 0.5) * 0.14;
    const tiltX = -0.05 + (rngFence() - 0.5) * 0.08;
    const h = 1.06 + (rngFence() - 0.5) * 0.14;
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.088, h, 7)), fenceWoodMat);
    post.position.set(fx, h * 0.48, fz);
    post.rotation.set(tiltX, rngFence() * 2, tiltZ);
    post.castShadow = true;
    fenceGroup.add(post);

    // 缠绕木柱的粗麻绳结环
    [0.74, 0.38].forEach((ry) => {
      const rope = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.022, 6, 10)), ropeMat);
      rope.rotation.x = Math.PI * 0.5 + 0.15;
      rope.position.set(fx, ry, fz);
      fenceGroup.add(rope);
    });
    fencePts.push(new THREE.Vector3(fx, h * 0.8, fz));
  }
  for (let i = 0; i < fencePts.length - 1; i++) {
    const a = fencePts[i];
    const b = fencePts[i + 1];
    const len = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const angY = Math.atan2(b.z - a.z, b.x - a.x);
    [0.0, -0.36].forEach((dy) => {
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.08, 0.075, 0.065)), fenceWoodMat);
      rail.position.set(mid.x, mid.y + dy, mid.z);
      rail.rotation.y = -angY;
      fenceGroup.add(rail);
    });
  }
  group.add(fenceGroup);

  // 3.4 崖边雪瓷白漆欧式海滨长椅（左移至 2.65,-1.95 与右路灯拉开 >= 1.75m 净空，明暗层次清透！）
  const cliffBench = H.createWoodenBench(tracker, { scale: 0.94 });
  cliffBench.position.set(2.65, 0.02, -1.95);
  cliffBench.rotation.y = Math.PI; // 面朝大海
  cliffBench.traverse((child) => {
    if (!child || !child.isMesh || !child.material) return;
    const m = child.material;
    if (m.metalness < 0.2) {
      // 雪瓷象牙白漆海滨木条（去除深胡桃色漫反射贴图干扰，保留木纹法线肌理）
      m.map = null;
      m.color.setHex(0xf1f5fb);
      m.emissive = new THREE.Color(0x283a58);
      m.emissiveIntensity = 0.20;
      m.roughness = 0.44;
      m.needsUpdate = true;
    } else if (m.color && m.color.r < 0.35) {
      // 海滨板岩蓝锻铁卷草扶手腿架
      m.color.setHex(0x4b6384);
      m.emissive = new THREE.Color(0x162842);
      m.emissiveIntensity = 0.22;
      m.roughness = 0.34;
      m.metalness = 0.70;
    }
  });
  group.add(cliffBench);

  // 3.5 一对雪瓷雕花欧式海滨石灯柱（古典阶梯石座 + 凹槽雪瓷柱身 + 六角锻铁磨砂琥珀提灯，消除日式石灯笼违和感，保留 stone_lanterns_prayer 交互）
  const createEuroCoastalStoneLantern = ({ height = 1.88, color = 0xffca72, withLight = true } = {}) => {
    const g = new THREE.Group();
    const sc = height / 1.88;

    // 1. 双阶倒角方形古典白石台座
    const plinthA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62 * sc, 0.14 * sc, 0.62 * sc)), porcelainQuoinMat);
    plinthA.position.y = 0.07 * sc;
    const plinthB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48 * sc, 0.14 * sc, 0.48 * sc)), porcelainTrimMat);
    plinthB.position.y = 0.21 * sc;
    const plinthMould = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22 * sc, 0.28 * sc, 0.09 * sc, 8)), porcelainTrimMat);
    plinthMould.position.y = 0.325 * sc;
    g.add(plinthA, plinthB, plinthMould);

    // 2. 欧式雕花收分雪瓷石柱身（四角线脚 + 中腰淡金饰环 + 柱顶古典柱头）
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145 * sc, 0.185 * sc, 0.86 * sc, 8)), porcelainStoneMat);
    shaft.position.y = 0.80 * sc;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    const waistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168 * sc, 0.022 * sc, 6, 16)), porcelainTrimMat);
    waistRing.rotation.x = Math.PI * 0.5;
    waistRing.position.y = 0.78 * sc;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.152 * sc, 0.014 * sc, 6, 16)), brassMat);
    goldBand.rotation.x = Math.PI * 0.5;
    goldBand.position.y = 1.19 * sc;
    const capEchinus = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.25 * sc, 0.16 * sc, 0.12 * sc, 8)), porcelainTrimMat);
    capEchinus.position.y = 1.28 * sc;
    const capAbacus = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44 * sc, 0.08 * sc, 0.44 * sc)), porcelainQuoinMat);
    capAbacus.position.y = 1.37 * sc;
    g.add(shaft, waistRing, goldBand, capEchinus, capAbacus);

    // 3. 欧式六角锻铁黄铜海滨风灯头（通透磨砂琥珀玻璃 + 铜绿穹顶小尖帽）
    const headY = 1.41 * sc;
    const lBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15 * sc, 0.18 * sc, 0.06 * sc, 6)), wroughtIronMat);
    lBase.position.y = headY + 0.03 * sc;
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffdfaa,
      emissive: new THREE.Color(0xe69138),
      emissiveIntensity: 0.78,
      roughness: 0.36,
      transparent: true,
      opacity: 0.82,
    }));
    const lGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.165 * sc, 0.128 * sc, 0.32 * sc, 6)), glassMat);
    lGlass.position.y = headY + 0.22 * sc;
    const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.010 * sc, 0.010 * sc, 0.34 * sc, 5));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(ribGeo, wroughtIronMat);
      rib.position.set(Math.cos(a) * 0.155 * sc, headY + 0.22 * sc, Math.sin(a) * 0.155 * sc);
      rib.rotation.z = -Math.cos(a) * 0.11;
      rib.rotation.x = Math.sin(a) * 0.11;
      g.add(rib);
    }
    const lCrownRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175 * sc, 0.016 * sc, 6, 12)), brassMat);
    lCrownRim.rotation.x = Math.PI * 0.5;
    lCrownRim.position.y = headY + 0.38 * sc;
    const lCupola = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22 * sc, 0.18 * sc, 6)), verdigrisMat);
    lCupola.position.y = headY + 0.47 * sc;
    const lFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038 * sc, 8, 6)), brassMat);
    lFinial.position.y = headY + 0.57 * sc;
    const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe4a0 }));
    const flame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028 * sc, 0.095 * sc, 6)), flameMat);
    flame.position.y = headY + 0.20 * sc;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = headY + 0.22 * sc;
    halo.scale.set(1.35 * sc, 1.35 * sc, 1);
    g.add(lBase, lGlass, lCrownRim, lCupola, lFinial, flame, halo);

    let ptLight = null;
    if (withLight) {
      ptLight = new THREE.PointLight(color, 1.35, 11.5, 1.65);
      ptLight.position.set(0, headY + 0.22 * sc, 0.14);
      g.add(ptLight);
    }

    return {
      group: g,
      update(elapsed = 0, env = {}) {
        const dusk = env.duskFactor || 0;
        const night = env.nightFactor !== undefined ? env.nightFactor : 0.85;
        const flk = 0.94 + 0.06 * Math.sin(elapsed * 6.2 + g.position.x);
        const lv = (0.35 + dusk * 0.55 + night * 0.82) * flk;
        glassMat.emissiveIntensity = Math.min(0.82, 0.46 + lv * 0.28);
        haloMat.opacity = Math.min(0.32, 0.14 + lv * 0.14);
        flame.scale.set(1, 0.9 + 0.16 * Math.sin(elapsed * 9.0 + g.position.x), 1);
        if (ptLight) ptLight.intensity = 0.55 + lv * 1.15;
      },
    };
  };

  const stoneLanternW = createEuroCoastalStoneLantern({ height: 1.88, color: 0xffca72, withLight: true });
  stoneLanternW.group.position.set(-3.55, 0.02, -2.88);
  const stoneLanternE = createEuroCoastalStoneLantern({ height: 1.88, color: 0xffca72, withLight: true });
  stoneLanternE.group.position.set(8.6, 0.02, -2.45);
  group.add(stoneLanternW.group, stoneLanternE.group);

  // 祈风石灯笼额外脉动强化光晕
  const lanternPulseHalos = [stoneLanternW.group, stoneLanternE.group].map((lg) => {
    const pm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffe08a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(pm);
    sp.position.set(0, 1.52, 0);
    sp.scale.set(4.2, 4.2, 1);
    lg.add(sp);
    return { mat: pm, sprite: sp };
  });

  // 祈风金蓝微光海风星尘旋流粒子（48 枚，纤细轻盈柔和微光，彻底杜绝突兀大粉红花瓣）
  const windPetalCount = 48;
  const windPetalGeo = tracker.geo(new THREE.PlaneGeometry(0.11, 0.11));
  const windPetalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const windPetalInst = new THREE.InstancedMesh(windPetalGeo, windPetalMat, windPetalCount);
  windPetalInst.visible = false; // 常态隐藏杜绝漫天浮尘，仅在石灯柱 [E] 祈风海风时华丽绽放
  const windPetalData = [];
  const petalDummy = new THREE.Object3D();
  const petalColor = new THREE.Color();
  for (let i = 0; i < windPetalCount; i++) {
    windPetalData.push({
      x: -10 + Math.random() * 24,
      y: 0.45 + Math.random() * 1.4,
      z: -3.2 + Math.random() * 3.8,
      vx: -0.9 - Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      scale: 0.45 + Math.random() * 0.55,
    });
    petalColor.setHex(i % 2 === 0 ? 0xfef08a : 0x7dd3fc);
    windPetalInst.setColorAt(i, petalColor);
  }
  if (windPetalInst.instanceColor) windPetalInst.instanceColor.needsUpdate = true;
  group.add(windPetalInst);

  /* ==========================================================================
   * 阶段二 & 三（东段中远景黄金构图）：巍峨白石月虹灯塔 & 壮丽旋转体积光束
   * ========================================================================== */

  const lighthouseRoot = new THREE.Group();
  // 精准微调至 (12.4, -1.65, -14.2), scale: 0.49，在 1920×1080 下为避雷针尖端稳留顶部天气 UI 栏下方干净天际呼吸边！
  lighthouseRoot.position.set(12.4, -1.65, -14.2);
  lighthouseRoot.scale.setScalar(0.49);

  // 4.1 登塔观景白石砌筑八角/圆形堡台基座（深入嵌入礁岩与海面，配 8 道斜坡石扶壁与雕花石垛）
  const lhBastionFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(5.35, 6.45, 2.8, 8)), porcelainQuoinMat);
  lhBastionFoot.position.set(0, -3.25, 0);
  const lhSubBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.85, 5.55, 2.4, 8)), porcelainStoneMat);
  lhSubBase.position.set(0, -1.05, 0);
  const lhBastionBelt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(5.05, 5.18, 0.28, 16)), porcelainTrimMat);
  lhBastionBelt.position.set(0, 0.02, 0);
  const lhTerrace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(4.92, 5.24, 0.46, 16)), porcelainTrimMat);
  lhTerrace.position.set(-0.2, 0.28, 0.4);
  lhTerrace.receiveShadow = true;
  lighthouseRoot.add(lhBastionFoot, lhSubBase, lhBastionBelt, lhTerrace);

  // 8 根斜坡白石砌筑扶壁（稳稳斜撑嵌入下方海角玄武岩礁）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const buttress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 3.6, 1.45)), porcelainQuoinMat);
    buttress.position.set(Math.cos(a) * 5.05, -1.85, Math.sin(a) * 5.05);
    buttress.rotation.y = -a + Math.PI * 0.5;
    buttress.rotation.x = 0.22;
    lighthouseRoot.add(buttress);
  }

  // 低矮海崖白石矮墙垛口
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * 0.18 + (i / 7) * Math.PI * 0.82;
    const merlon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.72, 0.36)), porcelainTrimMat);
    merlon.position.set(-0.2 + Math.cos(a) * 4.62, 0.82, 0.4 - Math.sin(a) * 4.62);
    merlon.rotation.y = a + Math.PI * 0.5;
    lighthouseRoot.add(merlon);
  }

  // 4.1b 从主海崖东端连向灯塔海角的优雅雪白石砌栈桥（末段微东让并敞开左侧桥柱，100% 释放底层拱门与三级踏步视野！）
  const causewayGroup = new THREE.Group();
  for (let s = 0; s < 6; s++) {
    const t = s / 5;
    const cx = THREE.MathUtils.lerp(13.2, 12.65, t);
    const cz = THREE.MathUtils.lerp(-3.2, -11.9, t);
    const cy = THREE.MathUtils.lerp(-0.08, -1.45, t);
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 3.4, 0.68)), porcelainStoneMat);
    pier.position.set(cx, cy - 1.7, cz);
    const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.22, 1.90)), porcelainTrimMat);
    deck.position.set(cx, cy, cz);
    const postR = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.08, 0.62, 6)), porcelainTrimMat);
    postR.position.set(cx + 0.84, cy + 0.36, cz);
    causewayGroup.add(pier, deck, postR);
    // 末段两跨敞开西侧（靠拱门侧）护柱，让出完整灯塔拱门视线
    if (s < 4) {
      const postL = postR.clone();
      postL.position.x = cx - 0.84;
      causewayGroup.add(postL);
    }
  }
  group.add(causewayGroup);

  // 4.2 古老白蓝条纹石砌塔身（三阶石座 + 外推 +0.38m 立体石拱套门洞 + 16放射石牛腿 + 24细柱锻铁回廊 + 黄铜多层菲涅尔透镜 + 通气穹顶与避雷风标）
  // 底部三阶八角收分石座 (y: 0 ~ 2.62)
  const lhBaseStep1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(3.22, 3.46, 0.48, 8)), porcelainQuoinMat);
  lhBaseStep1.position.y = 0.24;
  lhBaseStep1.receiveShadow = true;
  const lhBaseStep2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.94, 3.12, 0.56, 8)), porcelainStoneMat);
  lhBaseStep2.position.y = 0.76;
  lhBaseStep2.receiveShadow = true;
  const lhBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.54, 2.86, 1.50, 8)), porcelainStoneMat);
  lhBase.position.y = 1.78;
  lhBase.castShadow = true;
  lhBase.receiveShadow = true;
  const lhBaseCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.66, 2.74, 0.26, 16)), porcelainTrimMat);
  lhBaseCap.position.y = 2.58;
  const lhBaseTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.54, 0.08, 8, 24)), porcelainQuoinMat);
  lhBaseTorus.rotation.x = Math.PI * 0.5;
  lhBaseTorus.position.y = 2.72;
  lighthouseRoot.add(lhBaseStep1, lhBaseStep2, lhBase, lhBaseCap, lhBaseTorus);

  // 八角底座棱角竖向隅石扶壁
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const pilaster = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 1.56, 0.28)), porcelainQuoinMat);
    pilaster.position.set(Math.cos(a) * 2.62, 1.76, Math.sin(a) * 2.62);
    pilaster.rotation.y = -a;
    lighthouseRoot.add(pilaster);
  }

  // 灯塔立体石拱套门洞与复古门前悬灯（全部门套部件沿局部 +z 统一外推 +0.38m，彻底脱离 lhBaseStep2 半径 3.12 包络零穿模！）
  const doorPivot = new THREE.Group();
  doorPivot.rotation.y = -0.62;
  // 门前三级弧石踏步（同步外移至 z = 3.24 + st * 0.28）
  for (let st = 0; st < 3; st++) {
    const dStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92 + st * 0.26, 0.16, 0.34)), porcelainTrimMat);
    dStep.position.set(0, 0.40 - st * 0.14, 3.24 + st * 0.28);
    doorPivot.add(dStep);
  }
  // 门洞两侧石壁柱与柱础柱头（+0.38m -> z = 2.94 / 2.96）
  [-0.74, 0.74].forEach((jx) => {
    const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 1.78, 0.72)), porcelainTrimMat);
    jamb.position.set(jx, 1.32, 2.94);
    const jambCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.14, 0.78)), porcelainQuoinMat);
    jambCap.position.set(jx, 2.22, 2.96);
    doorPivot.add(jamb, jambCap);
  });
  // 9 块放射状立体拱券石（Voussoirs）+ 突出雕花拱心石（Keystone）（+0.38m -> z = 2.96）
  for (let v = 0; v < 9; v++) {
    const a = (v / 8) * Math.PI;
    const isKey = v === 4;
    const voussoir = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(isKey ? 0.34 : 0.26, isKey ? 0.42 : 0.32, isKey ? 0.76 : 0.68)),
      isKey ? porcelainQuoinMat : porcelainTrimMat
    );
    voussoir.position.set(Math.cos(a) * 0.74, 2.22 + Math.sin(a) * 0.74, 2.96);
    voussoir.rotation.z = a - Math.PI * 0.5;
    doorPivot.add(voussoir);
  }
  // 门顶人字石雨檐（Hood Mould，+0.38m -> z = 3.00）
  const doorHoodL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.12, 0.84)), porcelainQuoinMat);
  doorHoodL.position.set(-0.46, 3.04, 3.00);
  doorHoodL.rotation.z = 0.42;
  const doorHoodR = doorHoodL.clone();
  doorHoodR.position.x = 0.46;
  doorHoodR.rotation.z = -0.42;
  doorPivot.add(doorHoodL, doorHoodR);

  // 凹进拱形深蓝木门（+0.38m -> doorWood.z = 3.04 彻底越出八角底座包络）+ 锻铁门带合页 + 黄铜门环 + 十字铁棂暖光窗
  const doorWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: cloneOptTex(worldTex.normals?.walnut, 1, 2),
    normalScale: new THREE.Vector2(0.4, 0.4),
    color: 0x1e3554,
    roughness: 0.72,
  }));
  // 贴合拱券外轮廓的实石门廊背封（下矩形 + 上半圆拱延伸嵌入塔身，零侧隙、零顶角穿出）
  const doorBackSeal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 1.88, 0.58)), porcelainQuoinMat);
  doorBackSeal.position.set(0, 1.32, 2.67);
  const doorBackArchShape = new THREE.Shape();
  doorBackArchShape.absarc(0, 0, 0.74, 0, Math.PI, false);
  doorBackArchShape.lineTo(0.74, 0);
  const doorBackArchGeo = tracker.geo(new THREE.ExtrudeGeometry(doorBackArchShape, { depth: 0.58, bevelEnabled: false, curveSegments: 18 }));
  doorBackArchGeo.translate(0, 0, -0.29);
  const doorBackArchSeal = new THREE.Mesh(doorBackArchGeo, porcelainQuoinMat);
  doorBackArchSeal.position.set(0, 2.21, 2.67);

  const doorWood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 1.80, 0.16)), doorWoodMat);
  doorWood.position.set(0, 1.32, 3.04);
  const doorArchShape = new THREE.Shape();
  doorArchShape.absarc(0, 0, 0.59, 0, Math.PI, false);
  doorArchShape.lineTo(0.59, 0);
  const doorArchGeo = tracker.geo(new THREE.ExtrudeGeometry(doorArchShape, { depth: 0.16, bevelEnabled: false, curveSegments: 18 }));
  doorArchGeo.translate(0, 0, -0.08);
  const doorArchTop = new THREE.Mesh(doorArchGeo, doorWoodMat);
  doorArchTop.position.set(0, 2.21, 3.04);
  // 锻铁合页带与黄铜门环（+0.38m -> z = 3.13 / 3.15）
  [0.92, 1.72].forEach((hy) => {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.08, 0.04)), wroughtIronMat);
    strap.position.set(0, hy, 3.13);
    doorPivot.add(strap);
  });
  const doorKnocker = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.08, 0.018, 6, 12)), brassMat);
  doorKnocker.position.set(0.32, 1.32, 3.15);
  const doorPeep = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.32, 0.36)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffc864, emissiveIntensity: 1.5 }))
  );
  doorPeep.position.set(0, 1.98, 3.13);
  // 暖光门窗十字锻铁棂与细铁窗框
  const peepMullionV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.38, 0.024)), wroughtIronMat);
  peepMullionV.position.set(0, 1.98, 3.144);
  const peepMullionH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.026, 0.024)), wroughtIronMat);
  peepMullionH.position.set(0, 1.98, 3.144);
  const peepFrameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.028, 0.026)), wroughtIronMat);
  peepFrameTop.position.set(0, 2.16, 3.144);
  const peepFrameBot = peepFrameTop.clone();
  peepFrameBot.position.y = 1.80;
  const peepFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.38, 0.026)), wroughtIronMat);
  peepFrameL.position.set(-0.165, 1.98, 3.144);
  const peepFrameR = peepFrameL.clone();
  peepFrameR.position.x = 0.165;
  doorPivot.add(peepMullionV, peepMullionH, peepFrameTop, peepFrameBot, peepFrameL, peepFrameR);

  // 锻铁壁挂灯架与侧柱迎宾暖灯（同步外推 +0.38m）
  const lampMount = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.28, 0.08)), wroughtIronMat);
  lampMount.position.set(0.84, 2.48, 3.22);
  const lampArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.05, 0.24)), wroughtIronMat);
  lampArm.position.set(0.92, 2.58, 3.30);
  const doorLampCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.13, 6)), wroughtIronMat);
  doorLampCap.position.set(0.98, 2.52, 3.36);
  const doorLampGlass = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.11, 0.085, 0.22, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff4d4, emissive: 0xffc058, emissiveIntensity: 1.65, roughness: 0.30 }))
  );
  doorLampGlass.position.set(0.98, 2.36, 3.36);
  const doorLampBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.06, 0.05, 6)), brassMat);
  doorLampBase.position.set(0.98, 2.23, 3.36);
  const doorHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcb74,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  doorHalo.position.set(0.98, 2.36, 3.42);
  doorHalo.scale.set(1.18, 1.18, 1);
  doorPivot.add(doorBackSeal, doorBackArchSeal, doorWood, doorArchTop, doorKnocker, doorPeep, lampMount, lampArm, doorLampCap, doorLampGlass, doorLampBase, doorHalo);
  lighthouseRoot.add(doorPivot);

  // [PointLight #6] 灯塔底层拱门迎宾暖灯
  const lhDoorLight = new THREE.PointLight(0xffcb78, 2.2, 14, 1.55);
  lhDoorLight.position.set(11.3, -0.45, -12.4);
  group.add(lhDoorLight);

  // 主塔身微收分圆柱（y: 2.6 ~ 14.0），光滑海滨涂灰泥蓝白环带 + 低对比柔腻法线（0 公厕黑砖缝）
  const lhShaftMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: lighthouseStripeTex,
    normalMap: lighthouseStripeTex?.userData?.normalMap || cloneOptTex(carvedMarbleNormSrc, 2, 1),
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: lighthouseStripeTex?.userData?.roughnessMap || cloneOptTex(carvedMarbleRoughSrc, 2, 1),
    color: 0xffffff,
    emissive: 0x365582,
    emissiveIntensity: 0.32,
    roughness: 0.52,
    metalness: 0.06,
  }));
  const lhShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.56, 2.38, 11.4, 32)), lhShaftMat);
  lhShaft.position.y = 8.3;
  lhShaft.castShadow = true;
  lhShaft.receiveShadow = true;
  lighthouseRoot.add(lhShaft);

  // 4 圈精准对齐蓝白环带分界的典雅白石凸起双层装饰腰线（主白石圆环 + 上下微线脚）
  [
    [4.74, 2.24],
    [6.96, 2.08],
    [9.24, 1.91],
    [11.50, 1.75],
  ].forEach(([ry, r]) => {
    const bandMain = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, 0.095, 10, 32)), porcelainTrimMat);
    bandMain.rotation.x = Math.PI * 0.5;
    bandMain.position.y = ry;
    const bandFillet = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r + 0.03, 0.036, 8, 32)), porcelainQuoinMat);
    bandFillet.rotation.x = Math.PI * 0.5;
    bandFillet.position.y = ry - 0.11;
    lighthouseRoot.add(bandMain, bandFillet);
  });

  // 螺旋攀升的 6 扇精雕石框发光舷窗（带挑出石窗台、窗楣与十字窗棂）
  const portholeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 1.9,
    roughness: 0.2,
  }));
  for (let i = 0; i < 6; i++) {
    const wy = 4.0 + i * 1.68;
    const ang = -0.35 + i * 0.95;
    const r = 2.25 - (i / 6) * 0.62;
    const pw = new THREE.Group();
    pw.position.set(Math.sin(ang) * r, wy, Math.cos(ang) * r);
    pw.rotation.y = ang;
    const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.76, 0.22)), porcelainTrimMat);
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.09, 0.32)), porcelainQuoinMat);
    sill.position.set(0, -0.39, 0.04);
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.11, 0.28)), porcelainQuoinMat);
    lintel.position.set(0, 0.40, 0.03);
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.28, 0.54)), portholeMat);
    pane.position.z = 0.115;
    const barV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.54, 0.03)), whiteTimberMat);
    barV.position.z = 0.125;
    const barH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.03, 0.03)), whiteTimberMat);
    barH.position.z = 0.125;
    pw.add(frame, sill, lintel, pane, barV, barH);
    lighthouseRoot.add(pw);
  }

  // (a) 观景平台底部一圈 16 枚放射状雕花石材牛腿托架（Radial Stone Corbel Brackets）+ 托檐石环
  const corbelCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.60, 0.11, 8, 24)), porcelainQuoinMat);
  corbelCollar.rotation.x = Math.PI * 0.5;
  corbelCollar.position.y = 13.56;
  const corbelRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.34, 1.58, 0.84, 24)), porcelainStoneMat);
  corbelRing.position.y = 14.04;
  const galleryDeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.54, 2.44, 0.26, 24)), porcelainTrimMat);
  galleryDeck.position.y = 14.56;
  const galleryCurb = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.42, 0.08, 8, 32)), porcelainQuoinMat);
  galleryCurb.rotation.x = Math.PI * 0.5;
  galleryCurb.position.y = 14.70;
  lighthouseRoot.add(corbelCollar, corbelRing, galleryDeck, galleryCurb);

  // 三阶 S 形雕花石牛腿轮廓（ExtrudeGeometry，沿径向由 r=1.55 托挑至 r=2.48）
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0.0, 0.0);
  corbelShape.lineTo(0.92, 0.0);
  corbelShape.lineTo(0.92, -0.18);
  corbelShape.lineTo(0.68, -0.26);
  corbelShape.quadraticCurveTo(0.46, -0.36, 0.42, -0.58);
  corbelShape.lineTo(0.22, -0.74);
  corbelShape.lineTo(0.0, -0.92);
  corbelShape.closePath();
  const lhCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, { depth: 0.20, bevelEnabled: false }));
  lhCorbelGeo.translate(0, 0, -0.10);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bracket = new THREE.Mesh(lhCorbelGeo, porcelainTrimMat);
    bracket.position.set(Math.cos(a) * 1.54, 14.46, Math.sin(a) * 1.54);
    bracket.rotation.y = -a;
    lighthouseRoot.add(bracket);
    // 牛腿之间承重微弧连券装饰（Corbel Table Archlets）
    const midA = ((i + 0.5) / 16) * Math.PI * 2;
    const archlet = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.055, 6, 10, Math.PI)), porcelainQuoinMat);
    archlet.position.set(Math.cos(midA) * 2.28, 14.22, Math.sin(midA) * 2.28);
    archlet.rotation.y = -midA + Math.PI * 0.5;
    lighthouseRoot.add(archlet);
  }

  // (b) 灯塔回廊精细锻铁围栏（上下扶手环 + 中腰装饰环 + 24 根竖直细栏杆 + 8 根主立柱与黄铜立柱帽）
  const railRadius = 2.40;
  const botRail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(railRadius, 0.042, 8, 32)), wroughtIronMat);
  botRail.rotation.x = Math.PI * 0.5;
  botRail.position.y = 14.80;
  const midRail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(railRadius, 0.036, 8, 32)), wroughtIronMat);
  midRail.rotation.x = Math.PI * 0.5;
  midRail.position.y = 15.26;
  const topRail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(railRadius, 0.058, 10, 32)), wroughtIronMat);
  topRail.rotation.x = Math.PI * 0.5;
  topRail.position.y = 15.58;
  lighthouseRoot.add(botRail, midRail, topRail);

  const fineBalusterGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.82, 6));
  const newelPostGeo = tracker.geo(new THREE.CylinderGeometry(0.045, 0.052, 0.96, 8));
  const postCapBallGeo = tracker.geo(new THREE.SphereGeometry(0.075, 8, 6));
  const postCapTipGeo = tracker.geo(new THREE.ConeGeometry(0.045, 0.11, 6));
  const friezeRingGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.018, 6, 12));

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rx = Math.cos(a) * railRadius;
    const rz = Math.sin(a) * railRadius;
    const isNewel = i % 3 === 0;
    const bar = new THREE.Mesh(isNewel ? newelPostGeo : fineBalusterGeo, wroughtIronMat);
    bar.position.set(rx, isNewel ? 15.14 : 15.16, rz);
    lighthouseRoot.add(bar);

    if (isNewel) {
      // 主立柱黄铜球形立柱帽（Post Cap Finials）
      const capBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.056, 0.06, 8)), wroughtIronMat);
      capBase.position.set(rx, 15.64, rz);
      const capBall = new THREE.Mesh(postCapBallGeo, brassMat);
      capBall.position.set(rx, 15.72, rz);
      const capTip = new THREE.Mesh(postCapTipGeo, brassMat);
      capTip.position.set(rx, 15.82, rz);
      lighthouseRoot.add(capBase, capBall, capTip);
    } else if (i % 2 === 1) {
      // 细栏杆中段锻铁饰环
      const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.012, 6, 8)), brassMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(rx, 15.04, rz);
      lighthouseRoot.add(collar);
    }

    // 上部栏杆饰带圆形锻铁卷花环（位于中环与顶扶手环之间）
    const midA = ((i + 0.5) / 24) * Math.PI * 2;
    const scroll = new THREE.Mesh(friezeRingGeo, wroughtIronMat);
    scroll.position.set(Math.cos(midA) * railRadius, 15.42, Math.sin(midA) * railRadius);
    scroll.rotation.y = -midA + Math.PI * 0.5;
    lighthouseRoot.add(scroll);
  }

  // (c) 八角铜绿灯笼室 + 菱形交叉斜框窗棂 + 通气穹顶 + 避雷风标（y: 14.7 ~ 20.68）
  const lanternFloor = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.58, 1.62, 0.54, 8)), verdigrisMat);
  lanternFloor.position.y = 14.95;
  const lanternParapetRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.58, 0.055, 8, 24)), brassMat);
  lanternParapetRim.rotation.x = Math.PI * 0.5;
  lanternParapetRim.position.y = 15.22;
  const glassRoomMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.16,
    roughness: 0.06,
    metalness: 0.12,
    transparent: true,
    opacity: 0.30,
  }));
  const glassRoom = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.48, 1.48, 2.02, 16, 1, true)), glassRoomMat);
  glassRoom.position.y = 16.20;
  const lanternTopCornice = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.72, 1.56, 0.22, 16)), verdigrisMat);
  lanternTopCornice.position.y = 17.24;
  lighthouseRoot.add(lanternFloor, lanternParapetRim, glassRoom, lanternTopCornice);

  // 8 根竖向铜绿窗梃 + 16 根菱形交叉黄铜斜撑窗框（经典诺曼底灯塔螺旋斜棂）
  const diagBarGeo = tracker.geo(new THREE.BoxGeometry(0.042, 2.38, 0.042));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 2.15, 0.085)), verdigrisMat);
    mullion.position.set(Math.cos(a) * 1.52, 16.20, Math.sin(a) * 1.52);
    mullion.rotation.y = -a;
    // 顶部檐口小型黄铜排水饰钉
    const spout = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.22, 6)), brassMat);
    spout.rotation.z = -Math.PI * 0.5;
    spout.rotation.y = -a;
    spout.position.set(Math.cos(a) * 1.76, 17.26, Math.sin(a) * 1.76);
    lighthouseRoot.add(mullion, spout);

    // 菱形交叉斜框
    const midA = ((i + 0.5) / 8) * Math.PI * 2;
    [-1, 1].forEach((sgn) => {
      const diag = new THREE.Mesh(diagBarGeo, brassMat);
      diag.position.set(Math.cos(midA) * 1.50, 16.20, Math.sin(midA) * 1.50);
      diag.rotation.y = -midA + Math.PI * 0.5;
      diag.rotation.z = sgn * 0.48;
      lighthouseRoot.add(diag);
    });
  }

  // 铜绿立缝弧形主穹顶（补柔和银蓝月光边缘高光覆层 + 8 道醒目凸起抛光黄铜筋条与底座檐环，告别死黑穹顶！）
  const domeRoof = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1.62, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)), verdigrisMat);
  domeRoof.position.y = 17.24;
  // 极柔和穹顶月光轮廓边缘光薄壳
  const domeMoonRimMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {},
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        float ndv = max(0.0, dot(normalize(vNormalV), normalize(vViewPos)));
        float rim = pow(1.0 - ndv, 2.4) * 0.58;
        gl_FragColor = vec4(vec3(0.66, 0.86, 1.0), rim);
      }
    `,
  }));
  const domeMoonRim = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(1.645, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    domeMoonRimMat
  );
  domeMoonRim.position.y = 17.24;
  const domeBrassBase = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.64, 0.058, 8, 28)), brassMat);
  domeBrassBase.rotation.x = Math.PI * 0.5;
  domeBrassBase.position.y = 17.30;
  const domeBrassMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.26, 0.040, 8, 28)), brassMat);
  domeBrassMid.rotation.x = Math.PI * 0.5;
  domeBrassMid.position.y = 18.24;
  lighthouseRoot.add(domeRoof, domeMoonRim, domeBrassBase, domeBrassMid);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.65, 0.056, 8, 16, Math.PI * 0.48)), brassMat);
    rib.position.y = 17.24;
    rib.rotation.y = a;
    lighthouseRoot.add(rib);
  }

  // 顶部通气穹顶（Slatted Bronze Ventilator Cupola · y: 18.72 ~ 19.44）
  const cupolaBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.64, 0.18, 12)), brassMat);
  cupolaBase.position.y = 18.78;
  const cupolaVentCore = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.38, 0.38, 0.36, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffe4a0, emissive: 0xffc864, emissiveIntensity: 0.9, roughness: 0.3 }))
  );
  cupolaVentCore.position.y = 19.04;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const louverCol = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.38, 0.08)), verdigrisMat);
    louverCol.position.set(Math.cos(a) * 0.48, 19.04, Math.sin(a) * 0.48);
    louverCol.rotation.y = -a;
    lighthouseRoot.add(louverCol);
  }
  const cupolaCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.56, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)), verdigrisMat);
  cupolaCap.position.y = 19.22;
  const domeVent = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 12, 10)), brassMat);
  domeVent.position.y = 19.80;
  const spireRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.052, 1.12, 6)), brassMat);
  spireRod.position.y = 20.32;

  // 避雷风标（Lightning Rod & Rotating Coastal Weathervane · y = 20.18）
  const lhCompassX = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 6)), brassMat);
  lhCompassX.rotation.z = Math.PI * 0.5;
  lhCompassX.position.y = 20.12;
  const lhCompassZ = lhCompassX.clone();
  lhCompassZ.rotation.set(Math.PI * 0.5, 0, 0);
  const lhWeathervanePivot = new THREE.Group();
  lhWeathervanePivot.position.y = 20.38;
  const lhVaneShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 6)), brassMat);
  lhVaneShaft.rotation.z = Math.PI * 0.5;
  const lhVaneHead = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.32, 4)), brassMat);
  lhVaneHead.rotation.z = -Math.PI * 0.5;
  lhVaneHead.position.x = 0.62;
  const lhVaneTail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.28, 0.03)), brassMat);
  lhVaneTail.position.x = -0.48;
  lhWeathervanePivot.add(lhVaneShaft, lhVaneHead, lhVaneTail);

  const beaconTipMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfde047,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const beaconTip = new THREE.Sprite(beaconTipMat);
  beaconTip.position.y = 20.92;
  beaconTip.scale.set(0.95, 0.95, 1);
  lighthouseRoot.add(cupolaBase, cupolaVentCore, cupolaCap, domeVent, spireRod, lhCompassX, lhCompassZ, lhWeathervanePivot, beaconTip);

  // 4.3 【创意亮点①】灯室黄铜多层菲涅尔透镜棱镜环架 + 34 米双向旋转体积光束 Shader + 魔导调频星环
  const beaconRotor = new THREE.Group();
  beaconRotor.position.y = 16.20;
  // 初始朝向直接斜掠月光海面与野花悬崖，入场第一帧即呈现震撼体积光束！
  beaconRotor.rotation.y = -Math.PI * 0.58;
  lighthouseRoot.add(beaconRotor);

  // 黄铜时钟齿轮旋转底座 + 多面菲涅尔水晶核心 + 5 层折射棱镜环架 + 双侧牛眼聚光镜
  const lensCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffe0a3),
    emissiveIntensity: 3.4,
    roughness: 0.06,
    metalness: 0.15,
  }));
  const fresnelCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0xffdfa0),
    emissiveIntensity: 1.55,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));
  const lensCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.46, 1)), lensCoreMat);
  lensCore.scale.set(1, 1.38, 1);
  const lensRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.055, 8, 24)), brassMat);
  lensRingA.rotation.x = Math.PI * 0.5;
  const lensRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.038, 8, 20)), lensCoreMat);
  beaconRotor.add(lensCore, lensRingA, lensRingB);

  // 黄铜旋转齿轮台座
  const lensPedestal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.02, 1.12, 0.18, 16)), brassMat);
  lensPedestal.position.y = -0.84;
  const lensCrown = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.66, 0.78, 0.12, 16)), brassMat);
  lensCrown.position.y = 0.82;
  beaconRotor.add(lensPedestal, lensCrown);

  // 5 层同心阶梯水晶菲涅尔折射棱镜环（Catadioptric Prism Tiers）+ 黄铜压环
  [
    [-0.58, 0.72, 0.068],
    [-0.32, 0.88, 0.072],
    [0.00, 0.96, 0.080],
    [0.32, 0.88, 0.072],
    [0.58, 0.72, 0.068],
  ].forEach(([ty, tr, tube]) => {
    const prismRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(tr, tube, 8, 24)), fresnelCrystalMat);
    prismRing.rotation.x = Math.PI * 0.5;
    prismRing.position.y = ty;
    const brassClamp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(tr + tube * 0.55, 0.026, 6, 24)), brassMat);
    brassClamp.rotation.x = Math.PI * 0.5;
    brassClamp.position.y = ty + tube * 0.72;
    beaconRotor.add(prismRing, brassClamp);
  });

  // 8 道弧形黄铜子午线棱镜笼骨架（Meridian Brass Frame Ribs）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ribArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.034, 6, 14, Math.PI * 0.62)), brassMat);
    ribArc.rotation.y = a;
    ribArc.rotation.z = -Math.PI * 0.31;
    beaconRotor.add(ribArc);
  }

  // 对向双组第一阶菲涅尔牛眼聚光透镜（沿 +Z 主光束与 -Z 副光束正对出光）
  [-1, 1].forEach((dirZ) => {
    const bullGroup = new THREE.Group();
    bullGroup.position.set(0, 0, dirZ * 0.96);
    [
      [0.44, 0.042],
      [0.30, 0.036],
      [0.16, 0.032],
    ].forEach(([br, bt]) => {
      const bRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(br, bt, 8, 18)), brassMat);
      const cRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(br - 0.045, bt * 0.85, 8, 18)), fresnelCrystalMat);
      bullGroup.add(bRing, cRing);
    });
    const eye = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 10, 8)), lensCoreMat);
    eye.scale.set(1, 1, 0.55);
    bullGroup.add(eye);
    beaconRotor.add(bullGroup);
  });

  // 调频激活时绽放的外围魔导星环（常态彻底隐藏，仅 [E] 调频共振时显现，零悬浮呼啦圈！）
  const prismRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prismRingOuter = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(2.15, 2.45, 36)), prismRingMat);
  prismRingOuter.rotation.x = Math.PI * 0.5;
  prismRingOuter.visible = false;
  const prismRingInner = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.72, 1.86, 36)), prismRingMat);
  prismRingInner.rotation.x = Math.PI * 0.35;
  prismRingInner.visible = false;
  beaconRotor.add(prismRingOuter, prismRingInner);

  // 灯室中心柔和爆发光晕（严格控光，杜绝近端纯白死区过曝）
  const beaconHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd78e,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const beaconHalo = new THREE.Sprite(beaconHaloMat);
  beaconHalo.scale.set(3.0, 3.0, 1);
  beaconRotor.add(beaconHalo);

  // [PointLight #5] 灯塔魔导核心主灯
  const beaconLight = new THREE.PointLight(0xffdf9e, 3.2, 34, 1.45);
  beaconLight.position.set(0, 0, 0);
  beaconRotor.add(beaconLight);

  // 创建双向旋转月虹体积光锥（强化径向羽毛柔边 + 控光上限，绝不炸出 #FFFFFF 死白区！）
  function createLighthouseBeam(length, nearR, farR) {
    const geo = tracker.geo(new THREE.CylinderGeometry(nearR, farR, length, 32, 8, true));
    geo.translate(0, -length * 0.5, 0);
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColA: { value: new THREE.Color(0xffd788) },
        uColB: { value: new THREE.Color(0x9ed8fc) },
        uOpacity: { value: 0.27 },
        uAuroraMix: { value: 0.25 },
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
        uniform float uTime;
        uniform vec3 uColA;
        uniform vec3 uColB;
        uniform float uOpacity;
        uniform float uAuroraMix;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          vec3 V = normalize(vViewPos);
          float ndv = abs(dot(normalize(vNormalV), V));
          // 清晰优雅且柔边过渡的体积光柱（radialFeather 1.85 划破夜海 + RGB <= 0.88 严格防炸白）
          float edgeSoft = smoothstep(0.12, 0.92, ndv);
          float radialFeather = pow(edgeSoft, 1.85);

          // 纵向远近两端顺滑淡入淡出（近端平滑衰减，绝不产生灯室纯白死区）
          float farFade = smoothstep(0.0, 0.80, vUv.y);
          float nearFade = smoothstep(1.0, 0.78, vUv.y);
          float distFade = pow(farFade, 1.40) * nearFade;

          // 细腻流转的空气光束丝缕与柔和微尘闪烁
          float rays = 0.78 + 0.22 * sin(vUv.x * 25.132 + uTime * 0.85) * cos(vUv.y * 12.0 - uTime * 1.3);
          float dustA = 0.5 + 0.5 * sin(vUv.y * 46.0 - uTime * 1.85 + sin(vUv.x * 18.84) * 2.2);
          float dustB = 0.5 + 0.5 * cos(vUv.y * 74.0 + uTime * 1.4 - vUv.x * 31.4);
          float airMotes = 0.86 + 0.20 * pow(dustA * dustB, 2.2);

          // 极柔和的雪青 / 淡虹色“月虹”边缘色散微光
          float rimBand = smoothstep(0.84, 0.20, ndv) * smoothstep(0.08, 0.38, ndv);
          float moonbowPhase = vUv.y * 5.2 + vUv.x * 6.2831 - uTime * 0.95;
          vec3 moonbowCyan = vec3(0.54, 0.86, 0.88);
          vec3 moonbowIris = vec3(0.74, 0.68, 0.88);
          vec3 moonbowGold = vec3(0.88, 0.78, 0.56);
          vec3 moonbowCol = mix(moonbowCyan, moonbowIris, 0.5 + 0.5 * sin(moonbowPhase));
          moonbowCol = mix(moonbowCol, moonbowGold, 0.28 * (0.5 + 0.5 * cos(moonbowPhase * 0.7)));

          float ribbon = 0.5 + 0.5 * sin(vUv.x * 12.566 + vUv.y * 8.0 - uTime * 1.8);
          vec3 coreCol = mix(uColA, uColB, ribbon * (0.30 + uAuroraMix * 0.56));
          vec3 col = min(vec3(0.88), mix(coreCol, moonbowCol, clamp(rimBand * (0.54 + uAuroraMix * 0.32), 0.0, 0.72)) * 0.88);

          float alpha = radialFeather * distFade * rays * airMotes * uOpacity;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.38));
        }
      `,
    }));
    return { mesh: new THREE.Mesh(geo, mat), mat };
  }

  // 主光束（微微俯倾横扫夜海月道与海蚀岩崖）+ 对向副光束（平扫远海星穹）
  const mainBeam = createLighthouseBeam(56.0, 0.72, 7.6);
  mainBeam.mesh.rotation.x = 0.22;
  const secondaryBeam = createLighthouseBeam(46.0, 0.64, 6.4);
  secondaryBeam.mesh.rotation.y = Math.PI;
  secondaryBeam.mesh.rotation.x = 0.06;
  beaconRotor.add(mainBeam.mesh, secondaryBeam.mesh);

  // 灯塔调频魔导底座石碑（位于观塔连桥入口交互点 x: 13.4, z: -0.95）
  const prismPedestal = new THREE.Group();
  prismPedestal.position.set(13.4, 0.02, -0.95);
  const pedStone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.44, 1.05, 8)), porcelainStoneMat);
  pedStone.position.y = 0.52;
  const pedCrystal = H.createCrystalCluster(tracker, { scale: 0.46, color: 0x7dd3fc, emissive: 0x0284c7 });
  pedCrystal.group.position.y = 1.02;
  prismPedestal.add(pedStone, pedCrystal.group);
  group.add(prismPedestal);

  group.add(lighthouseRoot);

  /* ==========================================================================
   * 阶段二 · 前景纵深取景框（左/右海风斜树、平滑风化礁石与近景花丛）
   * ========================================================================== */
  const fgTreeL = H.createStylizedTree(tracker, { style: 'oak', scale: 1.08, seed: 5 });
  fgTreeL.group.position.set(-19.8, -0.1, 4.4);
  fgTreeL.group.rotation.z = -0.12; // 海风向陆地吹斜
  const fgTreeR = H.createStylizedTree(tracker, { style: 'oak', scale: 0.96, seed: 17 });
  fgTreeR.group.position.set(20.6, -0.1, 4.2);
  fgTreeR.group.rotation.z = -0.16;
  const midBackTree = H.createStylizedTree(tracker, { style: 'oak', scale: 0.82, seed: 29 });
  midBackTree.group.position.set(-22.2, 0, -2.5);
  group.add(fgTreeL.group, fgTreeR.group, midBackTree.group);
  customUpdaters.push((dt, elapsed, env) => {
    fgTreeL.update(elapsed, env);
    fgTreeR.update(elapsed, env);
    midBackTree.update(elapsed, env);
  });

  // 前景左右高细分平滑法线风化海礁（彻底替代硬边 0 细分 DodecahedronGeometry）
  [[-15.2, 0.25, 4.3, 1.25, 0.68, 0.88, 91.2], [14.2, 0.2, 4.5, 1.35, 0.76, 0.96, 94.7], [21.8, 0.4, 1.2, 1.55, 1.05, 1.15, 98.1]].forEach(([x, y, z, rx, ry, rz, sd]) => {
    const rock = new THREE.Mesh(makeSculptedRockGeo(rx, ry, rz, sd, 0.14, 0.38), moonlitReefMat);
    rock.position.set(x, y, z);
    group.add(rock);
  });

  /* ==========================================================================
   * 权威出口构建（buildPortalsFromMeta · 100% 匹配 meta.connections）
   * ========================================================================== */
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      town: { x: -21.2, z: 0.6, spawnX: -19.0, spawnZ: 0.6, color: 0x60a5fa },
    },
    SCENE_META.walkBounds
  );
  // 封装地面交互/出口提示符：永久隐藏悬浮八面体菱晶，仅玩家走近才柔显光环（远离 opacity = 0）
  function registerProximityMarker(mk, x, z, baseOp = 0.24) {
    let ringMesh = null;
    let ringMat = null;
    let gemMesh = null;
    mk.group.traverse((child) => {
      if (!child || !child.isMesh) return;
      if (child.geometry && child.geometry.type === 'OctahedronGeometry') {
        child.visible = false;
        gemMesh = child;
      } else if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
        ringMesh = child;
        ringMat = child.material;
        ringMat.uniforms.uOpacity.value = 0.0;
        ringMesh.visible = false;
      }
    });
    floorMarkers.push({ mk, x, z, ringMesh, ringMat, gemMesh, baseOp });
  }

  // 设置场景默认出生点：中段黄金观景位，左侧观贝栈台、中景银白月道与海蚀岩崖、右侧月虹灯塔与旋转光束全景同框
  spawns.default = [-1.6, 0.7];
  portalMarkers.forEach((m) => registerProximityMarker(m, m.group.position.x, m.group.position.z, 0.28));

  /* ==========================================================================
   * 阶段四 · 创意化：5 大高质感微交互状态与地面提示符
   * ========================================================================== */
  // 交互①：灯塔调频模式（0 = 暖琥珀海航光 [常态 ringOp=0 零呼啦圈] | 1 = 冰蓝月虹极光频 | 2 = 双色星辰谐振频）
  const LIGHTHOUSE_MODES = [
    {
      label: '暖琥珀海航光',
      colA: 0xffd788,
      colB: 0x9ed8fc,
      secColA: 0xffc86e,
      secColB: 0xccecff,
      lightCol: 0xffd78c,
      pulseCol: 0xffcb74,
      auroraMix: 0.28,
      auroraHorizon: 0.22,
      speed: 0.34,
      beamOp: 0.27,
      haloScale: 3.0,
      ringOp: 0.0,
      msg: '灯塔棱镜回归「暖琥珀海航光」，温暖的航标长柱稳稳拂过辽阔月海，为夜航渔船指引归途。',
    },
    {
      label: '冰蓝月虹极光频',
      colA: 0x38bdf8,
      colB: 0xc4b5fd,
      secColA: 0x7dd3fc,
      secColB: 0xe0f2fe,
      lightCol: 0x7dd3fc,
      pulseCol: 0x38bdf8,
      auroraMix: 1.0,
      auroraHorizon: 0.68,
      speed: 0.92,
      beamOp: 0.30,
      haloScale: 3.6,
      ringOp: 0.58,
      msg: '魔导棱镜共振成功！旋转体积光束瞬间化作「冰蓝月虹极光频」，天海尽头亮起横贯海平线的冰蓝月虹倒影！',
    },
    {
      label: '双色星辰谐振频',
      colA: 0x60a5fa,
      colB: 0xfde047,
      secColA: 0xf472b6,
      secColB: 0x7dd3fc,
      lightCol: 0xbae6fd,
      pulseCol: 0xa78bfa,
      auroraMix: 0.85,
      auroraHorizon: 0.82,
      speed: 1.18,
      beamOp: 0.32,
      haloScale: 3.9,
      ringOp: 0.74,
      msg: '菲涅尔透镜进入「双色星辰谐振频」——冰蓝月虹与香槟星芒交错旋转，整片东境海崖仿佛置身星辰之海！',
    },
  ];
  let lighthouseModeIdx = 0;
  let lighthouseBoost = 0;

  // 交互②：月虹螺拾遗星链状态（0 ~ 5 枚）
  let collectedShells = 0;
  let rainbowRingPulse = 0;

  // 交互③：崖边眺望海蚀柱状态
  let overlookCount = 0;
  const rippleQueue = []; // { atElapsed, u, v }

  // 交互④：露台晚宴 6 风灯级联点亮状态
  let villaBanquetLit = false;
  let villaCascadeClock = 0;

  // 交互⑤：双欧式石灯柱祈风花瓣海风状态
  let prayerWindBoost = 0;

  function addInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    mk.group.position.set(x, 0.02, z);
    group.add(mk.group);
    registerProximityMarker(mk, x, z, 0.24);
    return mk;
  }

  addInteractMarker(13.4, -0.6, 0x38bdf8);
  addInteractMarker(-6.8, 1.5, 0xf9a8d4);
  addInteractMarker(2.2, -1.9, 0x7dd3fc);
  addInteractMarker(-14.8, -1.1, 0xfbbf24);
  addInteractMarker(8.6, -1.5, 0xfde68a);

  let currentElapsedRef = 0;

  const interactables = [
    {
      id: 'lighthouse_prism',
      label: '调频海崖灯塔魔导棱镜',
      prompt: '按 [E] 调频灯塔旋转体积光束',
      x: 13.4,
      z: -0.6,
      radius: 2.35,
      onInteract() {
        lighthouseModeIdx = (lighthouseModeIdx + 1) % LIGHTHOUSE_MODES.length;
        lighthouseBoost = 1.0;
        const m = LIGHTHOUSE_MODES[lighthouseModeIdx];
        playSfx('crystal');
        playSfx('magic');
        triggerAtmospherePulse({ color: m.pulseCol, intensity: 7.5, x: 12.4, y: 8.5, z: -10 });
        water.triggerRipple(0.66, 0.44);
        notify(`✦ 灯塔棱镜调频 · 【${m.label}】——${m.msg}`, 4600);
      },
    },
    {
      id: 'moonbow_shells',
      label: '拾取白沙湾月虹螺',
      prompt: '按 [E] 拾取散发虹彩的月虹螺',
      x: -6.8,
      z: 1.5,
      radius: 2.35,
      onInteract() {
        if (collectedShells < 5) {
          const item = shellItems[collectedShells];
          item.state = 'flying';
          item.flyT = 0;
          collectedShells += 1;
          const pal = shellPalette[item.idx];
          playSfx('chime');
          if (collectedShells === 5) {
            playSfx('magic');
            rainbowRingPulse = 1.0;
          }
          triggerShellBurst(item.startPos, pal.emissive);
          triggerAtmospherePulse({
            color: pal.emissive,
            intensity: collectedShells === 5 ? 7.2 : 4.6,
            x: -6.8,
            y: 2.4,
            z: 0.6,
          });
          const lines = [
            `拾得第 1/5 枚「${item.name}」！微凉的螺壳凌空浮起，在星丝间缀下第一缕海潮微光。`,
            `拾得第 2/5 枚「${item.name}」！海浪曾把它轻推到脚边，如今它化作星链上的霞色珠辉。`,
            `拾得第 3/5 枚「${item.name}」！凑近聆听，螺壳深处仍留着维斯特利亚海岸悠长的潮汐声。`,
            `拾得第 4/5 枚「${item.name}」！四枚月虹螺彼此呼应，淡紫星链在白沙湾上空轻柔旋转。`,
            `✦ 集齐全部 5/5 枚「${item.name}」！五枚月虹螺连成璀璨的「月虹贝壳星链」，珍珠虹环在海风中盛放——这是只属于《海与贝壳》之夜的珍贵纪念。`,
          ];
          notify(lines[collectedShells - 1], collectedShells === 5 ? 5200 : 4000);
        } else {
          rainbowRingPulse = 1.0;
          playSfx('chime');
          playSfx('crystal');
          triggerShellBurst(starChainCenter, 0x93c5fd);
          triggerAtmospherePulse({ color: 0xa78bfa, intensity: 5.8, x: -6.8, y: 2.5, z: 0.5 });
          notify('轻触半空旋转的「月虹贝壳星链」，五枚月虹螺齐声清鸣，折射出如梦似幻的珍珠虹环。', 4000);
        }
      },
    },
    {
      id: 'cliff_overlook',
      label: '倚栏远眺海蚀柱与月海',
      prompt: '按 [E] 倚靠旧木栏眺望海蚀柱与月海',
      x: 2.2,
      z: -1.9,
      radius: 2.2,
      onInteract() {
        overlookCount += 1;
        gullSwoopTimer = 4.6;
        playSfx('wind');
        playSfx('water');
        // 连续调度 3 圈远海发光浪花涟漪
        water.triggerRipple(0.52, 0.28);
        rippleQueue.push(
          { at: currentElapsedRef + 0.45, u: 0.44, v: 0.38 },
          { at: currentElapsedRef + 0.95, u: 0.60, v: 0.34 }
        );
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.5, x: 3.4, y: 2.5, z: -8.0 });
        const monologues = [
          '咸润的海风拂起银发，三圈月光浪花在海蚀石拱门下荡开，海鸥振翅掠过波光银道——真想一直这样悠闲地看下去。',
          '潮声一波叠着一波轻拍玄武岩礁底，远方的孤帆与灯塔长光交错，连前世累积的疲惫都随夜潮散去了。',
          '草甸上的金黄与天蓝野花随海风伏低又扬起。原来不用追赶任何人，光是站在这片海崖吹风就足够幸福。',
        ];
        notify(monologues[(overlookCount - 1) % monologues.length], 4400);
      },
    },
    {
      id: 'villa_lanterns',
      label: '点亮海滨别墅露台晚宴风灯',
      prompt: '按 [E] 点亮 / 调暖露台晚宴风灯',
      x: -14.8,
      z: -1.1,
      radius: 2.35,
      onInteract() {
        villaBanquetLit = !villaBanquetLit;
        villaCascadeClock = 0;
        playSfx('fire');
        playSfx('chime');
        triggerAtmospherePulse({
          color: villaBanquetLit ? 0xffb347 : 0x93c5fd,
          intensity: villaBanquetLit ? 6.2 : 3.2,
          x: -14.8,
          y: 3.2,
          z: -1.4,
        });
        notify(
          villaBanquetLit
            ? '六盏锻铁风灯沿白石露台依次点亮！暖橘烛火与法式落地窗辉光交织，海滨露台化作星夜红茶晚宴。'
            : '轻手将露台风灯调为柔和微光，把星河与银色月海的静谧还给海滨别墅外廊。',
          4200
        );
      },
    },
    {
      id: 'stone_lanterns_prayer',
      label: '海崖双欧式石灯柱祈风',
      prompt: '按 [E] 轻抚雕花海滨石灯柱·祈愿花海微风',
      x: 8.6,
      z: -1.5,
      radius: 2.25,
      onInteract() {
        prayerWindBoost = 1.0;
        playSfx('chime');
        playSfx('wind');
        triggerAtmospherePulse({ color: 0xffe082, intensity: 6.4, x: 3.6, y: 2.6, z: -2.4 });
        notify('轻抚雪瓷雕花海滨石灯柱拂去海雾，东西两盏暖灯同步绽放温润金芒，满载金蓝荧光花瓣的柔和海风拂过整片草甸！', 4300);
      },
    },
  ];

  /* ==========================================================================
   * 可选 NPC 彩蛋：艾丽丝在露台东阶外/木栈连廊前端无遮挡黄金位眺望月海
   * ========================================================================== */
  const npcs = [
    {
      spriteId: 'alice',
      name: '艾丽丝',
      x: -8.65,
      z: 0.00,
      height: 2.35,
      facing: 1,
      greeting: '海风把烦心事都吹散了呢。姐姐，今晚的月光在海面上铺得好长，一起去灯塔下面走走吗？',
    },
  ];

  /* ==========================================================================
   * 实时动态帧更新 update(dt, elapsed, env)
   * ========================================================================== */
  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpSecA = new THREE.Color();
  const tmpSecB = new THREE.Color();
  const tmpLightC = new THREE.Color();
  const UP_AXIS = new THREE.Vector3(0, 1, 0);
  const tmpShellTarget = new THREE.Vector3();
  const boostWindEnv = { windStrength: 0.25 };

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(dt, 0.08);
    currentElapsedRef = elapsed;

    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor !== undefined ? env.nightFactor : 1;
    const rain = env.rainIntensity || 0;
    const fog = env.fogDensity || 0;
    const wind = env.windStrength || 0.25;
    const flash = env.lightningFlash || 0;

    // 1. 无垠大海、银白月光海道、月光轮廓海蚀岩崖与拍岸白沫 Shader 更新
    water.update(elapsed, env);
    moonRoadMat.uniforms.uTime.value = elapsed;
    moonRoadMat.uniforms.uIntensity.value = Math.max(0.20, (0.24 + nightF * 0.44 + duskF * 0.34) * (1.0 - fog * 0.48));
    moonRoadMat.uniforms.uColorCore.value.setHex(duskF > 0.45 ? 0xffe4bc : sunF > 0.5 ? 0xfff8e6 : 0xedf6ff);
    moonRoadMat.uniforms.uColorEdge.value.setHex(duskF > 0.45 ? 0xfca5a5 : sunF > 0.5 ? 0xbae6fd : 0x88bef8);

    moonlitReefMat.uniforms.uTime.value = elapsed;
    moonlitReefMat.uniforms.uNight.value = nightF;
    moonlitReefMat.uniforms.uDusk.value = duskF;
    moonlitReefMat.uniforms.uSun.value = sunF;
    moonlitReefMat.uniforms.uFlash.value = flash;

    // 远景海岸岬角与山脊大气透视同步昼夜/薄雾/闪电
    for (let i = 0; i < coastalRidgeMats.length; i++) {
      const cu = coastalRidgeMats[i].uniforms;
      cu.uNight.value = nightF;
      cu.uDusk.value = duskF;
      cu.uSun.value = sunF;
      cu.uFog.value = fog;
      cu.uFlash.value = flash;
    }

    for (let i = rippleQueue.length - 1; i >= 0; i--) {
      if (elapsed >= rippleQueue[i].at) {
        water.triggerRipple(rippleQueue[i].u, rippleQueue[i].v);
        rippleQueue.splice(i, 1);
      }
    }
    foamMat.uniforms.uTime.value = elapsed;
    foamMat.uniforms.uWind.value = wind + rain * 0.45;
    foamMat.uniforms.uOpacity.value = 0.44 + sunF * 0.14 + nightF * 0.16 + wind * 0.16 + flash * 0.35;
    foamMat.uniforms.uColor.value.setHex(duskF > 0.45 ? 0xffdfc4 : sunF > 0.5 ? 0xf0f9ff : 0xcceeff);

    // 礁石拍岸有机柔化浪沫 Shader 呼吸
    for (const rh of reefHaloMats) {
      const pulse = 1.0 + Math.sin(elapsed * 1.6 + rh.phase) * 0.07;
      rh.mesh.scale.set(rh.baseSX * pulse, rh.baseSZ * pulse, 1);
      if (rh.mat.uniforms) {
        rh.mat.uniforms.uTime.value = elapsed;
        rh.mat.uniforms.uOpacity.value = (0.17 + 0.06 * Math.sin(elapsed * 1.6 + rh.phase)) * (0.8 + wind * 0.35 + sunF * 0.15);
      }
    }

    // 远航曲龙骨帆船在海蚀拱门左侧辽阔远海负空间悠然巡航（x ∈ [-9.4, -4.2], z = -44，彻底远离右路灯与灯塔剪影！）
    const shipPhase = elapsed * 0.04;
    shipGroup.position.x = -6.8 + Math.sin(shipPhase) * 2.6;
    shipGroup.position.y = -3.18 + Math.sin(elapsed * 1.6) * 0.05;
    shipGroup.position.z = -44.0 + Math.cos(shipPhase) * 0.55;
    shipGroup.rotation.y = Math.atan2(0.18 * Math.sin(shipPhase), Math.cos(shipPhase));
    shipGroup.rotation.z = Math.sin(elapsed * 1.25) * 0.04;
    shipWakeMat.uniforms.uTime.value = elapsed;
    mastLampMat.opacity = 0.14 + nightF * 0.18 + duskF * 0.16;

    // 2. 雨天 PBR 湿润反光响应
    for (const entry of rainReactiveMats) {
      entry.mat.roughness = THREE.MathUtils.lerp(entry.dryR, entry.wetR, Math.min(1, rain * 1.2));
    }

    // 3. 野花草甸、海岸蒲苇、别墅纱幔与纹章旗迎海风飘拂（自大海 -Z 吹向露台 +Z，绝不穿墙）
    if (prayerWindBoost > 0.01) {
      boostWindEnv.windStrength = Math.min(1.4, wind + prayerWindBoost * 0.9);
      meadow.update(elapsed, boostWindEnv);
    } else {
      meadow.update(elapsed, env);
    }
    for (const r of reedPivots) {
      const sway = (0.06 + wind * 0.14 + prayerWindBoost * 0.15) * Math.sin(elapsed * 2.4 + r.phase);
      r.group.rotation.z = sway;
    }
    for (const c of villaCurtains) {
      c.pivot.rotation.x = -(0.1 + Math.abs(Math.sin(elapsed * (1.5 + wind * 1.8) + c.phase)) * (0.08 + wind * 0.16));
      c.pivot.rotation.z = Math.cos(elapsed * 1.3 + c.phase) * 0.05;
    }
    for (const b of villaBanners) {
      b.pivot.rotation.x = -(0.08 + Math.abs(Math.sin(elapsed * (1.8 + wind * 2.0) + b.phase)) * (0.09 + wind * 0.17));
    }
    // 别墅屋脊金属风标与灯塔避雷风标随海风微偏转向
    const vaneWave = Math.sin(elapsed * (0.85 + wind * 1.1)) * (0.24 + wind * 0.32);
    villaWeathervanePivot.rotation.y = 0.35 + vaneWave;
    lhWeathervanePivot.rotation.y = -0.25 + vaneWave * 1.15;

    // 4. 盘旋海鸥群（含眺望交互触发的掠海俯冲演出）
    if (gullSwoopTimer > 0) gullSwoopTimer = Math.max(0, gullSwoopTimer - safeDt);
    const swoopFactor = Math.sin(Math.min(1, gullSwoopTimer / 4.6) * Math.PI);
    for (const o of seagulls) {
      const ang = elapsed * (o.speed + swoopFactor * 0.55) + o.phase;
      const gx = o.cx + Math.cos(ang) * o.rx;
      const gz = o.cz + Math.sin(ang) * o.rz + swoopFactor * 4.2;
      const gy = o.baseY - swoopFactor * 3.1 + Math.sin(elapsed * 1.7 + o.phase) * 0.55;
      o.gull.group.position.set(gx, gy, gz);
      // 朝向运动切线方向
      const dx = -Math.sin(ang) * o.rx;
      const dz = Math.cos(ang) * o.rz;
      o.gull.group.rotation.y = Math.atan2(dx, dz);
      o.gull.group.rotation.z = -0.16 - swoopFactor * 0.18;
      const flap = 0.08 + Math.sin(elapsed * (o.flapSpeed + swoopFactor * 3.2) + o.phase * 2.0) * (0.28 + swoopFactor * 0.16);
      o.gull.leftPivot.rotation.z = flap;
      o.gull.rightPivot.rotation.z = -flap;
    }

    // 5. 灯塔旋转体积光束 & 魔导棱镜 3 频调频演出
    const mode = LIGHTHOUSE_MODES[lighthouseModeIdx];
    lighthouseBoost = Math.max(0, lighthouseBoost - safeDt * 0.85);
    const smoothK = 1 - Math.exp(-safeDt * 3.6);

    beaconRotor.rotation.y += safeDt * (mode.speed + lighthouseBoost * 1.2);
    lensCore.rotation.y -= safeDt * 1.6;
    lensRingB.rotation.x = elapsed * 1.4;
    lensRingB.rotation.y = elapsed * 0.9;
    prismRingOuter.rotation.z = elapsed * 0.75;
    prismRingInner.rotation.z = -elapsed * 1.25;

    tmpColA.setHex(mode.colA);
    tmpColB.setHex(mode.colB);
    tmpSecA.setHex(mode.secColA);
    tmpSecB.setHex(mode.secColB);
    tmpLightC.setHex(mode.lightCol);

    mainBeam.mat.uniforms.uTime.value = elapsed;
    mainBeam.mat.uniforms.uColA.value.lerp(tmpColA, smoothK);
    mainBeam.mat.uniforms.uColB.value.lerp(tmpColB, smoothK);
    mainBeam.mat.uniforms.uAuroraMix.value += (mode.auroraMix - mainBeam.mat.uniforms.uAuroraMix.value) * smoothK;

    secondaryBeam.mat.uniforms.uTime.value = elapsed;
    secondaryBeam.mat.uniforms.uColA.value.lerp(tmpSecA, smoothK);
    secondaryBeam.mat.uniforms.uColB.value.lerp(tmpSecB, smoothK);
    secondaryBeam.mat.uniforms.uAuroraMix.value += (mode.auroraMix - secondaryBeam.mat.uniforms.uAuroraMix.value) * smoothK;

    // 昼夜与大雾对体积光束穿透度的影响（收敛控光，常态 uOpacity 稳落 0.18–0.22，绝不炸纯白）
    const envBeamMult = 0.52 + duskF * 0.34 + nightF * 0.48 + fog * 0.24 + lighthouseBoost * 0.32;
    mainBeam.mat.uniforms.uOpacity.value = mode.beamOp * envBeamMult;
    secondaryBeam.mat.uniforms.uOpacity.value = mode.beamOp * 0.72 * envBeamMult;

    lensCoreMat.emissive.lerp(tmpLightC, smoothK);
    lensCoreMat.emissiveIntensity = (1.75 + nightF * 0.65 + lighthouseBoost * 1.45);
    fresnelCrystalMat.emissive.lerp(tmpLightC, smoothK);
    fresnelCrystalMat.emissiveIntensity = (0.85 + nightF * 0.45 + lighthouseBoost * 1.05);
    beaconLight.color.lerp(tmpLightC, smoothK);
    beaconLight.intensity = (2.1 + nightF * 1.8 + duskF * 1.0 + lighthouseBoost * 3.8 + flash * 1.2);
    beaconHaloMat.color.lerp(tmpLightC, smoothK);
    const targetHaloSc = (mode.haloScale + lighthouseBoost * 1.2) * (0.95 + 0.05 * Math.sin(elapsed * 4.2));
    beaconHalo.scale.set(targetHaloSc, targetHaloSc, 1);
    beaconHaloMat.opacity = Math.min(0.42, (0.22 + nightF * 0.14 + lighthouseBoost * 0.18));

    prismRingMat.color.lerp(tmpColA, smoothK);
    prismRingMat.opacity += ((mode.ringOp + lighthouseBoost * 0.42) - prismRingMat.opacity) * smoothK;
    const showPrismRing = prismRingMat.opacity > 0.005;
    prismRingOuter.visible = showPrismRing;
    prismRingInner.visible = showPrismRing;
    pedCrystal.mat.emissive.lerp(tmpColA, smoothK);
    pedCrystal.mat.emissiveIntensity = 0.55 + mode.auroraMix * 0.65 + lighthouseBoost * 1.4;
    beaconTipMat.opacity = 0.45 + 0.45 * Math.sin(elapsed * 3.0);

    // 远海水平线月虹极光倒影带联动
    horizonAuroraMat.uniforms.uTime.value = elapsed;
    horizonAuroraMat.uniforms.uColA.value.lerp(tmpColA, smoothK);
    horizonAuroraMat.uniforms.uColB.value.lerp(tmpColB, smoothK);
    const targetHorizonInt = mode.auroraHorizon * (0.35 + nightF * 0.78 + duskF * 0.35) + lighthouseBoost * 0.32;
    horizonAuroraMat.uniforms.uIntensity.value += (targetHorizonInt - horizonAuroraMat.uniforms.uIntensity.value) * smoothK;

    lhDoorLight.intensity = (0.7 + duskF * 1.1 + nightF * 1.5) * (0.95 + 0.05 * Math.sin(elapsed * 6.1));

    // 6. 【创意亮点②】月虹螺飞行入链动画、半空星链旋转与珍珠虹环绽放（未收集时隐藏星丝骨架绝不穿帮）
    starChainGroup.rotation.y = elapsed * 0.55;
    starChainGroup.position.y = starChainCenter.y + Math.sin(elapsed * 1.8) * 0.1;
    starWireArc.visible = collectedShells > 0;
    const targetWireOp = collectedShells > 0 ? (0.24 + collectedShells * 0.11) : 0.0;
    starWireMat.opacity += (targetWireOp - starWireMat.opacity) * smoothK;
    shellChainLight.intensity += ((0.14 + collectedShells * 0.42 + rainbowRingPulse * 2.2) - shellChainLight.intensity) * smoothK;

    if (rainbowRingPulse > 0) rainbowRingPulse = Math.max(0, rainbowRingPulse - safeDt * 0.35);
    rainbowRingMat.uniforms.uTime.value = elapsed;
    const targetRingOp = collectedShells >= 5 ? (0.48 + rainbowRingPulse * 0.52) : rainbowRingPulse * 0.45;
    rainbowRingMat.uniforms.uOpacity.value += (targetRingOp - rainbowRingMat.uniforms.uOpacity.value) * smoothK;
    rainbowRingMesh.rotation.z = -elapsed * 0.35;

    for (const s of shellItems) {
      if (s.state === 'ground') {
        s.conch.group.position.y = s.startPos.y + Math.sin(elapsed * 2.2 + s.idx) * 0.012;
        s.haloMat.opacity = 0.12 + 0.08 * Math.sin(elapsed * 2.8 + s.idx);
      } else if (s.state === 'flying') {
        s.flyT = Math.min(1, s.flyT + safeDt * 0.92);
        const ease = 1 - Math.pow(1 - s.flyT, 3);
        tmpShellTarget.copy(s.targetLocal).applyAxisAngle(UP_AXIS, starChainGroup.rotation.y).add(starChainGroup.position);
        s.conch.group.position.lerpVectors(s.startPos, tmpShellTarget, ease);
        // 螺旋抛物抬升弧线
        s.conch.group.position.y += Math.sin(ease * Math.PI) * 1.35;
        s.conch.group.rotation.y += safeDt * 5.2;
        s.haloMat.opacity = 0.62;
        if (s.flyT >= 1) {
          s.state = 'orbit';
          coveGroup.remove(s.conch.group);
          starChainGroup.add(s.conch.group);
          s.conch.group.position.copy(s.targetLocal);
          s.conch.group.scale.setScalar(0.36);
          triggerShellBurst(tmpShellTarget, shellPalette[s.idx].emissive);
        }
      } else if (s.state === 'orbit') {
        s.conch.group.rotation.y = elapsed * 1.2 + s.idx;
        s.conch.group.rotation.x = Math.sin(elapsed * 1.9 + s.idx) * 0.25;
        s.haloMat.opacity = 0.36 + 0.20 * Math.sin(elapsed * 3.4 + s.idx);
      }
    }

    // 月虹螺星尘爆裂粒子更新
    if (shellBurstLife > 0) {
      shellBurstLife = Math.max(0, shellBurstLife - safeDt * 0.88);
      shellBurstMat.opacity = shellBurstLife * 0.92;
      const arr = shellBurstGeo.attributes.position.array;
      for (let i = 0; i < shellBurstCount; i++) {
        arr[i * 3] += shellBurstVel[i].vx * safeDt;
        arr[i * 3 + 1] += shellBurstVel[i].vy * safeDt;
        arr[i * 3 + 2] += shellBurstVel[i].vz * safeDt;
        shellBurstVel[i].vy -= safeDt * 1.35;
      }
      shellBurstGeo.attributes.position.needsUpdate = true;
    } else {
      shellBurstMat.opacity = 0;
    }

    // 7. 露台晚宴 6 盏风灯级联点亮 & 别墅落地窗烛光呼应
    villaCascadeClock += safeDt;
    const baseVillaLevel = 0.22 + duskF * 0.45 + nightF * 0.52;
    let avgLantern = 0;
    for (const ln of villaLanterns) {
      const target = villaBanquetLit
        ? (villaCascadeClock >= ln.delay ? 1.55 : baseVillaLevel)
        : baseVillaLevel * 0.72;
      ln.litAmount += (target - ln.litAmount) * (1 - Math.exp(-safeDt * 4.5));
      const flk = 0.93 + 0.07 * Math.sin(elapsed * 7.8 + ln.delay * 9.0);
      ln.glassMat.emissiveIntensity = ln.litAmount * 2.1 * flk;
      ln.haloMat.opacity = Math.min(0.95, ln.litAmount * 0.52 * flk);
      const hs = 1.65 + ln.litAmount * 0.95;
      ln.halo.scale.set(hs, hs, 1);
      avgLantern += ln.litAmount;
    }
    avgLantern /= villaLanterns.length;
    terraceLight.intensity = (0.7 + avgLantern * 2.45) * (0.94 + 0.06 * Math.sin(elapsed * 8.4));

    const winLevel = 0.55 + avgLantern * 0.85 + duskF * 0.25 + nightF * 0.35;
    for (let i = 0; i < villaWindowMats.length; i++) {
      villaWindowMats[i].emissiveIntensity = winLevel;
      if (villaWindowHalos[i]) {
        villaWindowHalos[i].opacity = Math.min(0.72, 0.16 + avgLantern * 0.34);
      }
    }
    tableFlames.forEach((f, idx) => {
      const sc = (villaBanquetLit ? 1.35 : 0.75) * (0.88 + 0.22 * Math.sin(elapsed * 11 + idx * 1.9));
      f.scale.set(1, sc, 1);
    });

    // 晚宴暖橘荧光微粒袅袅升腾
    const emberTargetOp = villaBanquetLit ? 0.78 : 0.12;
    banquetEmberMat.opacity += (emberTargetOp - banquetEmberMat.opacity) * smoothK;
    const eArr = banquetEmberGeo.attributes.position.array;
    for (let i = 0; i < banquetEmberCount; i++) {
      const m = banquetEmberMeta[i];
      m.y += safeDt * m.speed * (villaBanquetLit ? 1.45 : 0.55);
      if (m.y > 3.8) m.y = 0.55;
      eArr[i * 3] = m.bx + Math.sin(elapsed * 1.4 + m.phase) * 0.22;
      eArr[i * 3 + 1] = m.y;
      eArr[i * 3 + 2] = m.bz + Math.cos(elapsed * 1.2 + m.phase) * 0.22;
    }
    banquetEmberGeo.attributes.position.needsUpdate = true;

    // 8. 崖边双石灯笼更新与祈风金蓝荧光花瓣海风旋流
    stoneLanternW.update(elapsed, env);
    stoneLanternE.update(elapsed, env);
    if (prayerWindBoost > 0) prayerWindBoost = Math.max(0, prayerWindBoost - safeDt * 0.22);
    for (const lp of lanternPulseHalos) {
      lp.mat.opacity = prayerWindBoost * 0.82 * (0.9 + 0.1 * Math.sin(elapsed * 10));
      const sc = 3.2 + prayerWindBoost * 2.6;
      lp.sprite.scale.set(sc, sc, 1);
    }

    const showWindPetals = prayerWindBoost > 0.008;
    windPetalInst.visible = showWindPetals;
    if (showWindPetals) {
      windPetalMat.opacity = Math.min(0.85, prayerWindBoost * 0.82);
      const petalSpd = 0.65 + wind * 1.6 + prayerWindBoost * 3.4;
      for (let i = 0; i < windPetalCount; i++) {
        const p = windPetalData[i];
        p.x += p.vx * petalSpd * safeDt;
        p.y += Math.sin(elapsed * 2.2 + p.phase) * safeDt * (0.45 + prayerWindBoost * 1.1);
        p.z += Math.cos(elapsed * 1.5 + p.phase) * safeDt * 0.38;
        if (p.x < -12) {
          p.x = 15 + Math.random() * 4;
          p.y = 0.45 + Math.random() * 1.4;
          p.z = -3.2 + Math.random() * 3.8;
        }
        petalDummy.position.set(p.x, Math.max(0.25, p.y), p.z);
        petalDummy.rotation.set(elapsed * 1.7 + p.phase, elapsed * 2.3 + p.phase, elapsed * 1.2);
        petalDummy.scale.setScalar(p.scale * (0.85 + prayerWindBoost * 0.55));
        petalDummy.updateMatrix();
        windPetalInst.setMatrixAt(i, petalDummy.matrix);
      }
      windPetalInst.instanceMatrix.needsUpdate = true;
    }

    // 8b. 可逆清零晴朗夏日海滨环境雪花/回退红枫飘落粒子（leafType: null 兜底，退出场景在 dispose 中 100% 恢复）
    if (rain < 0.05 && wind < 0.48 && group.parent && typeof group.parent.getObjectByName === 'function') {
      const wp = group.parent.getObjectByName('weatherParticles');
      if (wp && Array.isArray(wp.children)) {
        for (let wi = 0; wi < wp.children.length; wi++) {
          const ch = wp.children[wi];
          if (ch && ch.isInstancedMesh && ch.material && ch.material.isMeshBasicMaterial) {
            if (!suppressedWeatherLeafRef) {
              suppressedWeatherLeafRef = { obj: ch, prevVisible: ch.visible };
            }
            ch.visible = false;
            break;
          }
        }
      }
    }

    // 9. 树木与地面交互/传送提示符更新（永久隐藏八面体菱晶，仅玩家走近柔显光环，远离 opacity = 0）
    for (const fn of customUpdaters) fn(safeDt, elapsed, env);
    const pX = typeof env.playerX === 'number' ? env.playerX : null;
    const pZ = typeof env.playerZ === 'number' ? env.playerZ : null;
    for (let i = 0; i < floorMarkers.length; i++) {
      const fm = floorMarkers[i];
      fm.mk.update(elapsed);
      if (fm.gemMesh) fm.gemMesh.visible = false;
      if (fm.ringMesh && fm.ringMat) {
        let prox = 0.0;
        if (pX !== null && pZ !== null) {
          const dist = Math.hypot(pX - fm.x, pZ - fm.z);
          if (dist < 2.65) {
            const t = Math.min(1, Math.max(0, (2.65 - dist) / 1.30));
            prox = t * t * (3 - 2 * t);
          }
        }
        const op = fm.baseOp * prox;
        fm.ringMat.uniforms.uOpacity.value = op;
        fm.ringMesh.visible = op > 0.004;
      }
    }
  }

  let suppressedWeatherLeafRef = null;

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose() {
      if (suppressedWeatherLeafRef && suppressedWeatherLeafRef.obj) {
        try {
          suppressedWeatherLeafRef.obj.visible = suppressedWeatherLeafRef.prevVisible;
        } catch (_) {}
        suppressedWeatherLeafRef = null;
      }
      tracker.dispose();
    },
  };
}
