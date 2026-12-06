/**
 * scenes/ice_canyon.js
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 场景模块
 * 赫兰防线 · 冰封峡谷（极北前线大峡谷 · 史诗边关舞台）
 *
 * 五阶段打磨：精制 → 再精细化 → 高质量化 → 创意化 → 检查
 * - 冰岛式多层交错棱柱层理冰岩峭壁 + 晶莹切面冰拱桥与冰柱群（全面挂载 texLib?.iceCrystal PBR）
 * - 古老哥特残桥石拱券、石隅石桥墩与破损冰封石砌哨塔 + 锻铁火盆遗迹（冰霜/雪地/岩石全 PBR）
 * - 赫兰深蓝星芒战旗（GLSL 暴风波动）+ 冰棱拒马阵 + 铸铁烽火盆 + 高空极光天幕
 * - 创意亮点 ①：前线烽火台点火报警（4.6m 冲天火柱 + 漫天火星雨 + 冰火双色光潮映崖）
 * - 创意亮点 ②：极光霜墙协防演练（9 根透明蓝冰晶壁垒破雪擎天 + 符文霜幕与极光共振）
 */

export const SCENE_META = {
  id: 'ice_canyon',
  defaultWeather: 'clear',
  leafType: 'snow',
  walkBounds: { minX: -18.5, maxX: 18.5, minZ: -2.5, maxZ: 2.6 },
  camera: { height: 5.5, dist: 15.8, fov: 38, lookY: 2.5, minX: -12.0, maxX: 12.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '前线烽火台点火报警 · 冰火双色光潮映照千仞冰崖',
    '极光霜墙协防演练 · 九柱魔导冰壁破雪拔地而起',
  ],
};

/* ============================================================================
 * 工具函数：确定性伪随机与自定义程序化 Canvas 纹理构建器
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

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 安全无缝 3x3 Sobel 切线空间法线生成器（带无头 mock Canvas 容错保护，登记 tracker） */
function createSobelNormalTex(THREE, tracker, heightCanvas, strength = 3.2, rx = 1, ry = 1) {
  if (!heightCanvas || !heightCanvas.width || !heightCanvas.height) return null;
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const sctx = heightCanvas.getContext('2d', { willReadFrequently: true });
  if (!sctx || typeof sctx.getImageData !== 'function') return null;
  let src;
  try {
    const imgData = sctx.getImageData(0, 0, w, h);
    src = imgData && imgData.data;
  } catch (_) {
    return null;
  }
  if (!src || src.length < w * h * 4) return null;
  const out = makeCanvas(w, h);
  if (!out) return null;
  const octx = out.getContext('2d');
  if (!octx || typeof octx.createImageData !== 'function' || typeof octx.putImageData !== 'function') return null;

  const n = w * h;
  const hf = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    hf[i] = (src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114) / 255;
  }
  const img = octx.createImageData(w, h);
  const dst = img.data;
  const s = Number.isFinite(strength) ? Math.max(0.2, Math.min(8.0, strength)) : 3.2;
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
      const len = Math.hypot(nx, ny, nz);
      const inv = len > 1e-6 ? 1.0 / len : 1.0;
      const p = (y0 + x) * 4;
      dst[p] = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
      dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
      dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
      dst[p + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  const tex = tracker.tex(new THREE.CanvasTexture(out));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** 按世界米制比例重映射 BoxGeometry UV（避免宽阶/矮墙拉伸糊化） */
function scaleBoxUvs(geo, sx, sy, sz, tileU = 1.4, tileV = 1.0) {
  const uv = geo && geo.attributes && geo.attributes.uv;
  const norm = geo && geo.attributes && geo.attributes.normal;
  if (!uv || !norm) return geo;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const u = uv.getX(i);
    const v = uv.getY(i);
    if (ny > 0.5) {
      uv.setXY(i, u * (sx / tileU), v * (sz / tileV));
    } else if (nx > 0.5) {
      uv.setXY(i, u * (sz / tileU), v * (sy / tileV));
    } else {
      uv.setXY(i, u * (sx / tileU), v * (sy / tileV));
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/** 极北冻土碎冰、嵌入式古道寒石与踏雪车辙战道纹理（漫反射 + 同源 Sobel 法线 + 高对比粗糙度） */
function createFrozenRoadTextures(THREE, tracker) {
  const sz = 512;
  const diffC = makeCanvas(sz, sz);
  const roughC = makeCanvas(sz, sz);
  const heightC = makeCanvas(sz, sz);
  if (!diffC || !roughC || !heightC) return { map: null, normalMap: null, roughnessMap: null };
  const dCtx = diffC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const hCtx = heightC.getContext('2d');
  if (!dCtx || !rCtx || !hCtx) return { map: null, normalMap: null, roughnessMap: null };
  const rng = makeRng(90421);

  // 冻土冰青底色 + 中灰基准高度 + 哑光冻土粗糙度
  dCtx.fillStyle = '#849cb5';
  dCtx.fillRect(0, 0, sz, sz);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, sz, sz);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, sz, sz);

  // 风雪半掩的古老不规则边关寒岩石板（深嵌砂浆缝 + 单砖冷暖明暗微差 + 倒角高度台阶 + 0.68..0.90 哑光石面）
  for (let i = 0; i < 76; i++) {
    const cx = rng() * sz;
    const cy = rng() * sz;
    const rw = 18 + rng() * 38;
    const rh = 12 + rng() * 24;
    const rot = (rng() - 0.5) * 0.42;
    const tone = Math.round(88 + (rng() - 0.46) * 56); // 62..144 单板强明暗微差且严防过曝
    const warmShift = Math.round((rng() - 0.5) * 16);
    const cool = Math.round(12 + rng() * 22);
    const blkRough = Math.round(174 + rng() * 56); // 0.68..0.90 哑光寒岩主面
    const rimRough = Math.min(238, blkRough + 18);
    const hVal = Math.round(142 + (rng() - 0.45) * 48); // 每块石板独立高差
    const hBevel = Math.max(76, hVal - 36);

    for (const ox of [-sz, 0, sz]) {
      for (const oy of [-sz, 0, sz]) {
        const wx = cx + ox;
        const wy = cy + oy;
        if (wx < -64 || wx > sz + 64 || wy < -64 || wy > sz + 64) continue;
        // 环绕深暗砂浆凹槽阴影与双阶倒角板面
        dCtx.save();
        dCtx.translate(wx, wy);
        dCtx.rotate(rot);
        dCtx.fillStyle = 'rgba(13,22,36,0.72)';
        dCtx.fillRect(-rw * 0.5 - 3.4, -rh * 0.5 - 3.4, rw + 6.8, rh + 6.8);
        const rCol = Math.max(52, Math.min(182, tone + warmShift));
        const gCol = Math.max(58, Math.min(188, tone + Math.round(cool * 0.42)));
        const bCol = Math.max(68, Math.min(204, tone + cool));
        dCtx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
        dCtx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
        // 内部风蚀颗粒微斑（每块石板表面微变化）
        dCtx.fillStyle = (i & 1) ? 'rgba(216,236,252,0.13)' : 'rgba(16,28,46,0.16)';
        dCtx.fillRect(-rw * 0.34, -rh * 0.28, rw * 0.52, rh * 0.42);
        // 迎光上棱倒角高光 + 背光下棱压缝深影
        dCtx.fillStyle = 'rgba(222,240,255,0.24)';
        dCtx.fillRect(-rw * 0.5, -rh * 0.5, rw, 2.4);
        dCtx.fillStyle = 'rgba(10,18,32,0.48)';
        dCtx.fillRect(-rw * 0.5, rh * 0.5 - 2.8, rw, 2.8);
        dCtx.restore();

        hCtx.save();
        hCtx.translate(wx, wy);
        hCtx.rotate(rot);
        hCtx.fillStyle = '#181818';
        hCtx.fillRect(-rw * 0.5 - 3.4, -rh * 0.5 - 3.4, rw + 6.8, rh + 6.8);
        hCtx.fillStyle = `rgb(${hBevel},${hBevel},${hBevel})`;
        hCtx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
        hCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
        hCtx.fillRect(-rw * 0.5 + 2.5, -rh * 0.5 + 2.5, Math.max(3, rw - 5), Math.max(3, rh - 5));
        hCtx.restore();

        rCtx.save();
        rCtx.translate(wx, wy);
        rCtx.rotate(rot);
        rCtx.fillStyle = 'rgb(246,246,246)';
        rCtx.fillRect(-rw * 0.5 - 3.4, -rh * 0.5 - 3.4, rw + 6.8, rh + 6.8);
        rCtx.fillStyle = `rgb(${rimRough},${rimRough},${rimRough})`;
        rCtx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
        rCtx.fillStyle = `rgb(${blkRough},${blkRough},${blkRough})`;
        rCtx.fillRect(-rw * 0.5 + 3, -rh * 0.5 + 3, Math.max(3, rw - 6), Math.max(3, rh - 6));
        // 偶发贴边冰霜镜面微脉（0.18..0.26 锐利高光冰霜 vs 0.68..0.90 哑光石面）
        if (i % 3 === 0) {
          rCtx.fillStyle = 'rgb(52,52,52)';
          rCtx.fillRect(-rw * 0.5, -rh * 0.5, rw * 0.68, 2.6);
        }
        rCtx.restore();
      }
    }
  }

  // 风积雪斑块与裸露暗蓝黑冰斑（拉大锐利反光黑冰霜脉 vs 0.68..0.90 哑光岩面与松雪的粗糙度对比）
  for (let i = 0; i < 230; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const rx = 18 + rng() * 54;
    const ry = 10 + rng() * 24;
    const ang = (rng() - 0.5) * 0.4;
    const isSnow = rng() > 0.38;
    dCtx.fillStyle = isSnow
      ? `rgba(218,234,248,${0.22 + rng() * 0.34})`
      : `rgba(38,64,96,${0.26 + rng() * 0.34})`;
    dCtx.beginPath();
    dCtx.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
    dCtx.fill();

    hCtx.fillStyle = isSnow ? 'rgba(186,186,186,0.34)' : 'rgba(66,66,66,0.40)';
    hCtx.beginPath();
    hCtx.ellipse(x, y, rx * 0.92, ry * 0.92, ang, 0, Math.PI * 2);
    hCtx.fill();

    // 暗蓝黑冰区域光滑冰镜 (~0.20..0.28)，积雪区域高哑光 (~0.88..0.95)
    rCtx.fillStyle = isSnow ? 'rgba(236,236,236,0.68)' : 'rgba(54,54,54,0.78)';
    rCtx.beginPath();
    rCtx.ellipse(x, y, rx * 0.9, ry * 0.9, ang, 0, Math.PI * 2);
    rCtx.fill();
  }

  // 补给车辙与行军踏雪压痕（沿 X 方向延展，同步压低高度槽并拉低碾压冰轨粗糙度）
  const ruts = [sz * 0.28, sz * 0.42, sz * 0.62, sz * 0.74];
  for (const ry of ruts) {
    const traceRut = (c2d) => {
      c2d.beginPath();
      for (let x = 0; x <= sz; x += 32) {
        const yy = ry + Math.sin(x * 0.025 + ry) * 5;
        if (x === 0) c2d.moveTo(x, yy);
        else c2d.lineTo(x, yy);
      }
      c2d.stroke();
    };
    dCtx.strokeStyle = 'rgba(34,52,78,0.44)';
    dCtx.lineWidth = 10;
    traceRut(dCtx);
    dCtx.strokeStyle = 'rgba(224,240,252,0.26)';
    dCtx.lineWidth = 2.6;
    traceRut(dCtx);

    hCtx.strokeStyle = 'rgba(28,28,28,0.68)';
    hCtx.lineWidth = 11;
    traceRut(hCtx);
    rCtx.strokeStyle = 'rgba(72,72,72,0.58)';
    rCtx.lineWidth = 7.5;
    traceRut(rCtx);
  }

  // 锐利蓝冰裂隙与镜面霜脉网络（同步压深高度沟 + 写入低粗糙度 0.16..0.26 锐利冰霜反光脉！）
  for (let i = 0; i < 54; i++) {
    let cx = rng() * sz;
    let cy = rng() * sz;
    const pts = [[cx, cy]];
    const segs = 3 + Math.floor(rng() * 4);
    for (let k = 0; k < segs; k++) {
      cx += (rng() - 0.5) * 68;
      cy += (rng() - 0.5) * 48;
      pts.push([cx, cy]);
    }
    const drawCrack = (c2d, dx = 0, dy = 0) => {
      c2d.beginPath();
      for (let k = 0; k < pts.length; k++) {
        if (k === 0) c2d.moveTo(pts[k][0] + dx, pts[k][1] + dy);
        else c2d.lineTo(pts[k][0] + dx, pts[k][1] + dy);
      }
      c2d.stroke();
    };
    const lw = 1.4 + rng() * 2.0;
    dCtx.strokeStyle = 'rgba(18,40,70,0.68)';
    dCtx.lineWidth = lw + 1.0;
    drawCrack(dCtx);
    dCtx.strokeStyle = 'rgba(186,232,255,0.62)';
    dCtx.lineWidth = Math.max(0.9, lw * 0.62);
    drawCrack(dCtx, 0.9, -0.7);
    hCtx.strokeStyle = 'rgba(18,18,18,0.82)';
    hCtx.lineWidth = lw + 1.2;
    drawCrack(hCtx);
    hCtx.strokeStyle = 'rgba(218,218,218,0.42)';
    hCtx.lineWidth = 1.1;
    drawCrack(hCtx, 1.3, -1.0);
    // 锐利冰霜脉低粗糙度（0.16..0.26），与 0.68..0.90 哑光岩石形成鲜明高光反差
    rCtx.strokeStyle = i % 2 === 0 ? 'rgba(42,42,42,0.90)' : 'rgba(64,64,64,0.85)';
    rCtx.lineWidth = lw + 2.2;
    drawCrack(rCtx);
  }

  // 细碎碎冰砾、粗砂岩屑与雪粒噪点（同步写入高度场与粗糙度增强微颗粒触感）
  for (let i = 0; i < 1350; i++) {
    const gx = rng() * sz;
    const gy = rng() * sz;
    const gw = 1.5 + rng() * 2.7;
    const gh = 1.5 + rng() * 2.7;
    const isLight = rng() > 0.5;
    dCtx.fillStyle = isLight ? 'rgba(230,244,254,0.30)' : 'rgba(24,40,62,0.32)';
    dCtx.fillRect(gx, gy, gw, gh);
    hCtx.fillStyle = isLight ? 'rgba(222,222,222,0.46)' : 'rgba(46,46,46,0.50)';
    hCtx.fillRect(gx, gy, gw, gh);
    rCtx.fillStyle = isLight ? 'rgba(228,228,228,0.34)' : 'rgba(176,176,176,0.32)';
    rCtx.fillRect(gx, gy, gw, gh);
  }

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 2.4);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const normalMap = createSobelNormalTex(THREE, tracker, heightC, 3.95, 9, 2.4);

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(roughC));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 2.4);
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, normalMap, roughnessMap };
}

/** 极北手凿风化灰岩石阶/残桥砌石 PBR 三通道纹理（单砖随机明暗 + 深缝凹槽 + 微凹凸颗粒感，严格防过曝） */
function createFrostAshlarStoneTextures(THREE, tracker, rx = 1.6, ry = 1.8) {
  const sz = 512;
  const diffC = makeCanvas(sz, sz);
  const roughC = makeCanvas(sz, sz);
  const heightC = makeCanvas(sz, sz);
  if (!diffC || !roughC || !heightC) return { map: null, normalMap: null, roughnessMap: null };
  const dCtx = diffC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const hCtx = heightC.getContext('2d');
  if (!dCtx || !rCtx || !hCtx) return { map: null, normalMap: null, roughnessMap: null };
  const rng = makeRng(78241);

  // 深邃冰影砂浆深缝底色 + 深凹高度底槽 + 石缝高哑光粗糙度 (0.97)
  dCtx.fillStyle = '#141d2b';
  dCtx.fillRect(0, 0, sz, sz);
  hCtx.fillStyle = '#121212';
  hCtx.fillRect(0, 0, sz, sz);
  rCtx.fillStyle = 'rgb(248,248,248)';
  rCtx.fillRect(0, 0, sz, sz);

  const rows = 6;
  const rowH = sz / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(r * rowH);
    const bhFull = Math.round(rowH);
    let x = -(r % 2) * 52 - Math.floor(rng() * 14);
    while (x < sz) {
      const bw = 82 + Math.floor(rng() * 58);
      const gap = 5;
      const bx = x + gap;
      const by = y0 + gap;
      const w = bw - gap * 2;
      const h = bhFull - gap * 2;

      // 强烈而克制的单砖随机明暗与极北冷暖岩色微差（最高像素钳制 <= 206 严防烧白）
      const baseLum = 128 + Math.round((rng() - 0.5) * 60); // 98..158
      const blueShift = Math.round(8 + (rng() - 0.3) * 24);
      const warmTint = Math.round((rng() - 0.5) * 18);
      const rC = Math.max(66, Math.min(196, baseLum + warmTint));
      const gC = Math.max(72, Math.min(202, baseLum + Math.round(blueShift * 0.45)));
      const bC = Math.max(84, Math.min(210, baseLum + blueShift + 8));

      const grad = dCtx.createLinearGradient(bx, by, bx + w * 0.2, by + h);
      grad.addColorStop(0.0, `rgb(${Math.min(206, rC + 14)}, ${Math.min(210, gC + 14)}, ${Math.min(216, bC + 14)})`);
      grad.addColorStop(0.55, `rgb(${rC}, ${gC}, ${bC})`);
      grad.addColorStop(1.0, `rgb(${Math.max(42, rC - 24)}, ${Math.max(48, gC - 22)}, ${Math.max(58, bC - 18)})`);
      dCtx.fillStyle = grad;
      dCtx.fillRect(bx, by, w, h);

      // 单砖高度差异（每块石砖微凹凸层次 + 双阶边缘倒角斜坡）
      const blockH = Math.round(156 + (rng() - 0.5) * 52);
      hCtx.fillStyle = `rgb(${Math.max(72, blockH - 46)}, ${Math.max(72, blockH - 46)}, ${Math.max(72, blockH - 46)})`;
      hCtx.fillRect(bx, by, w, h);
      hCtx.fillStyle = `rgb(${blockH}, ${blockH}, ${blockH})`;
      hCtx.fillRect(bx + 3, by + 3, Math.max(4, w - 6), Math.max(4, h - 6));

      // 单砖表面粗糙度微差（哑光寒岩 0.68..0.90，粗凿边缘 0.86..0.94）
      const blockRough = Math.round(174 + rng() * 54);
      const rimRough = Math.min(244, blockRough + 20);
      rCtx.fillStyle = `rgb(${rimRough},${rimRough},${rimRough})`;
      rCtx.fillRect(bx, by, w, h);
      rCtx.fillStyle = `rgb(${blockRough},${blockRough},${blockRough})`;
      rCtx.fillRect(bx + 5, by + 5, Math.max(4, w - 10), Math.max(4, h - 10));

      // 手凿横斜痕与风蚀剥落斑块
      for (let k = 0; k < 20; k++) {
        const sx = bx + 4 + rng() * Math.max(2, w - 12);
        const sy = by + 4 + rng() * Math.max(2, h - 10);
        const sw = 4 + rng() * 16;
        const sh = 2 + rng() * 5;
        const isRaise = k % 3 === 0;
        dCtx.fillStyle = isRaise ? 'rgba(222,236,248,0.16)' : 'rgba(14,22,34,0.28)';
        dCtx.fillRect(sx, sy, sw, sh);
        const hPatch = isRaise ? Math.min(240, blockH + 30) : Math.max(52, blockH - 46);
        hCtx.fillStyle = `rgb(${hPatch},${hPatch},${hPatch})`;
        hCtx.fillRect(sx, sy, sw, sh);
        const rPatch = isRaise ? Math.max(158, blockRough - 18) : Math.min(244, blockRough + 20);
        rCtx.fillStyle = `rgb(${rPatch},${rPatch},${rPatch})`;
        rCtx.fillRect(sx, sy, sw, sh);
      }

      // 细密岩石风化微颗粒噪点（拉升切线空间微凹凸颗粒质感）
      for (let g = 0; g < 28; g++) {
        const gx = bx + 2 + rng() * Math.max(2, w - 4);
        const gy = by + 2 + rng() * Math.max(2, h - 4);
        const gs = 1.3 + rng() * 2.4;
        const hi = g % 2 === 0;
        dCtx.fillStyle = hi ? 'rgba(218,234,248,0.15)' : 'rgba(12,20,32,0.26)';
        dCtx.fillRect(gx, gy, gs, gs);
        const hg = hi ? Math.min(242, blockH + 26) : Math.max(48, blockH - 38);
        hCtx.fillStyle = `rgb(${hg},${hg},${hg})`;
        hCtx.fillRect(gx, gy, gs, gs);
      }

      // 砖面细微冻裂纹 + 锐利凝霜反光脉 + 上沿受光倒角 / 底沿压缝深影
      if (rng() < 0.52) {
        let fx = bx + 8 + rng() * Math.max(2, w - 16);
        let fy = by + 4 + rng() * Math.max(2, h * 0.4);
        const pts = [[fx, fy]];
        for (let seg = 0; seg < 3; seg++) {
          fx += (rng() - 0.5) * 18;
          fy += 5 + rng() * 12;
          pts.push([fx, fy]);
        }
        const drawVein = (c2d) => {
          c2d.beginPath();
          for (let s = 0; s < pts.length; s++) {
            if (s === 0) c2d.moveTo(pts[s][0], pts[s][1]);
            else c2d.lineTo(pts[s][0], pts[s][1]);
          }
          c2d.stroke();
        };
        dCtx.strokeStyle = 'rgba(12,20,34,0.52)';
        dCtx.lineWidth = 1.4;
        drawVein(dCtx);
        dCtx.strokeStyle = 'rgba(192,232,255,0.46)';
        dCtx.lineWidth = 0.8;
        drawVein(dCtx);
        hCtx.strokeStyle = 'rgba(20,20,20,0.82)';
        hCtx.lineWidth = 1.8;
        drawVein(hCtx);
        rCtx.strokeStyle = 'rgba(54,54,54,0.82)';
        rCtx.lineWidth = 2.0;
        drawVein(rCtx);
      }
      dCtx.fillStyle = 'rgba(226,238,250,0.24)';
      dCtx.fillRect(bx + 1, by + 1, w - 2, 3);
      dCtx.fillRect(bx + 1, by + 1, 2, h - 2);
      dCtx.fillStyle = 'rgba(8,14,24,0.62)';
      dCtx.fillRect(bx + 1, by + h - 4, w - 2, 4);
      dCtx.fillRect(bx + w - 3, by + 1, 3, h - 2);

      // 偶发石缝边缘锐利凝霜反光脉（0.20..0.28 低粗糙度薄霜微光，与 0.68..0.90 岩面形成强对比）
      if (rng() < 0.34) {
        const fg = dCtx.createRadialGradient(bx + 4, by + 3, 1, bx + 4, by + 3, 15);
        fg.addColorStop(0, 'rgba(206,232,252,0.34)');
        fg.addColorStop(1, 'rgba(206,232,252,0)');
        dCtx.fillStyle = fg;
        dCtx.fillRect(bx - 10, by - 10, 30, 26);
        rCtx.fillStyle = 'rgba(56,56,56,0.72)';
        rCtx.fillRect(bx, by, 16, 6);
      }
      x += bw;
    }
  }

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const normalMap = createSobelNormalTex(THREE, tracker, heightC, 4.4, rx, ry);

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(roughC));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 4;
  roughnessMap.needsUpdate = true;

  return { map, normalMap, roughnessMap };
}

/** 刀削蓝白冰川断崖地质纹理 */
function createGlacierCliffTexture(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeRng(7331);

  const grad = ctx.createLinearGradient(0, 0, 0, sz);
  grad.addColorStop(0.0, '#eef7ff');
  grad.addColorStop(0.24, '#bae6fd');
  grad.addColorStop(0.55, '#3b82b8');
  grad.addColorStop(0.84, '#1b4776');
  grad.addColorStop(1.0, '#0f2847');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // 斜向刀削冰层断层与岩面折光
  for (let i = 0; i < 65; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const w = 36 + rng() * 110;
    const h = 14 + rng() * 44;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.35 + (rng() - 0.5) * 0.45);
    ctx.fillStyle = rng() > 0.45
      ? `rgba(224,244,255,${0.14 + rng() * 0.25})`
      : `rgba(12,35,66,${0.18 + rng() * 0.26})`;
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.restore();
  }

  // 冰川纵横锋利冰裂缝
  for (let i = 0; i < 55; i++) {
    let x = rng() * sz;
    let y = rng() * sz;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(240,249,255,0.45)' : 'rgba(8,26,52,0.5)';
    ctx.lineWidth = 1.4 + rng() * 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rng() - 0.5) * 60;
      y += 22 + rng() * 45;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 赫兰守军深蓝银星战旗 Canvas 纹理（P1-6：精致织锦斜纹、金属金银绣边与立体八芒冰星） */
function createHulanBannerTexture(THREE, tracker) {
  const w = 512;
  const h = 1024;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeRng(44109);

  // 1. 赫兰皇家深邃军蓝渐变底布
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, '#0a1f47');
  bg.addColorStop(0.32, '#153a7a');
  bg.addColorStop(0.68, '#102e63');
  bg.addColorStop(1.0, '#071630');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 2. 纵向悬垂织物柔和明暗折褶底影（增强厚重锦缎质感）
  for (let x = 0; x < w; x += 2) {
    const fold = Math.sin((x / w) * Math.PI * 5.0 + 0.4) * 0.5 + 0.5;
    ctx.fillStyle = fold > 0.5
      ? `rgba(180,220,255,${((fold - 0.5) * 0.14).toFixed(3)})`
      : `rgba(4,10,24,${((0.5 - fold) * 0.24).toFixed(3)})`;
    ctx.fillRect(x, 0, 2, h);
  }

  // 3. 细腻斜纹呢织布经纬肌理与风霜微渍
  ctx.strokeStyle = 'rgba(200,232,255,0.035)';
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let i = 0; i < 1100; i++) {
    ctx.fillStyle = rng() > 0.46 ? 'rgba(210,238,255,0.055)' : 'rgba(4,10,24,0.11)';
    ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 7, 2 + rng() * 3);
  }

  // 4. 鎏金银线双层绣花外框 + 四角结饰
  const goldGrad = ctx.createLinearGradient(0, 0, w, h);
  goldGrad.addColorStop(0.0, '#f5e4b3');
  goldGrad.addColorStop(0.5, '#c9a659');
  goldGrad.addColorStop(1.0, '#e8d294');
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 14;
  ctx.strokeRect(24, 24, w - 48, h - 148);

  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 4;
  ctx.strokeRect(46, 46, w - 92, h - 192);

  // 细密绣线点缀
  ctx.fillStyle = '#f8ebc4';
  for (let x = 58; x <= w - 58; x += 26) {
    ctx.fillRect(x - 2, 34, 4, 4);
    ctx.fillRect(x - 2, h - 134, 4, 4);
  }
  for (let y = 58; y <= h - 150; y += 26) {
    ctx.fillRect(34, y - 2, 4, 4);
    ctx.fillRect(w - 38, y - 2, 4, 4);
  }

  // 5. 中央赫兰八芒冰星立体浮雕纹章（受光银白面 + 暗部蓝冰面 + 金桂环纹）
  const cx = w * 0.5;
  const cy = h * 0.40;
  ctx.save();
  ctx.translate(cx, cy);

  const glow = ctx.createRadialGradient(0, 0, 12, 0, 0, 158);
  glow.addColorStop(0.0, 'rgba(224,242,254,0.36)');
  glow.addColorStop(0.55, 'rgba(56,189,248,0.14)');
  glow.addColorStop(1.0, 'rgba(56,189,248,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 158, 0, Math.PI * 2);
  ctx.fill();

  // 外圈金线饰环与刻度
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 126, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186,230,253,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 114, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 分面立体八芒星（每道星芒分为明暗两半呈现金属浮雕感）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
    const isMajor = i % 2 === 0;
    const tipR = isMajor ? 136 : 96;
    const sideR = 32;
    const aL = a - Math.PI / 8;
    const aR = a + Math.PI / 8;

    // 亮面半翼
    ctx.fillStyle = isMajor ? '#f0f9ff' : '#d8eeff';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * tipR, Math.sin(a) * tipR);
    ctx.lineTo(Math.cos(aL) * sideR, Math.sin(aL) * sideR);
    ctx.closePath();
    ctx.fill();

    // 阴影半翼
    ctx.fillStyle = isMajor ? '#7db8e8' : '#4f8ac2';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * tipR, Math.sin(a) * tipR);
    ctx.lineTo(Math.cos(aR) * sideR, Math.sin(aR) * sideR);
    ctx.closePath();
    ctx.fill();
  }

  // 中心冰蓝宝石芯与鎏金嵌框
  ctx.fillStyle = '#0d2654';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  const gemG = ctx.createRadialGradient(-5, -5, 2, 0, 0, 18);
  gemG.addColorStop(0, '#f0fbff');
  gemG.addColorStop(0.5, '#38bdf8');
  gemG.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = gemG;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 6. 下方赫兰边防双折线军衔金银纹
  for (let k = 0; k < 2; k++) {
    const yy = h * 0.64 + k * 54;
    ctx.strokeStyle = k === 0 ? goldGrad : '#dbeafe';
    ctx.lineWidth = k === 0 ? 10 : 6;
    ctx.beginPath();
    ctx.moveTo(76, yy);
    ctx.lineTo(w * 0.5, yy + 46);
    ctx.lineTo(w - 76, yy);
    ctx.stroke();
  }

  // 7. 底部金穗编织边与极北风霜微积
  ctx.fillStyle = 'rgba(214,180,104,0.45)';
  for (let x = 20; x < w - 20; x += 12) {
    ctx.fillRect(x, h - 132, 4, 24);
  }
  const frost = ctx.createLinearGradient(0, h - 170, 0, h);
  frost.addColorStop(0, 'rgba(224,242,254,0)');
  frost.addColorStop(1, 'rgba(224,242,254,0.28)');
  ctx.fillStyle = frost;
  ctx.fillRect(0, h - 170, w, 170);

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 艾诺的精细亚麻冰蓝刺绣手帕纹理（P0-7：细腻织纹+蕾丝滚边+精细六瓣雪霜花绣，杜绝粗糙米字贴片） */
function createHandkerchiefTexture(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeRng(61822);

  // 柔和米白细亚麻底色 + 细腻斜向褶皱阴影
  const grad = ctx.createLinearGradient(0, 0, sz, sz);
  grad.addColorStop(0.0, '#fbfdff');
  grad.addColorStop(0.55, '#eef5fc');
  grad.addColorStop(1.0, '#ddeaf7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // 精细亚麻经纬织纹
  ctx.strokeStyle = 'rgba(148,180,214,0.09)';
  ctx.lineWidth = 1;
  for (let p = 0; p < sz; p += 5) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, sz);
    ctx.moveTo(0, p);
    ctx.lineTo(sz, p);
    ctx.stroke();
  }
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(130,165,205,0.08)';
    ctx.fillRect(rng() * sz, rng() * sz, 3, 2);
  }

  // 精致淡冰蓝蕾丝波浪滚边与细针锁边
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, sz - 44, sz - 44);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(36, 36, sz - 72, sz - 72);
  ctx.setLineDash([]);

  // 四角纤细蕾丝花边弧
  ctx.strokeStyle = 'rgba(56,189,248,0.58)';
  ctx.lineWidth = 1.6;
  for (let p = 44; p <= sz - 44; p += 20) {
    ctx.beginPath();
    ctx.arc(p, 22, 7, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p, sz - 22, 7, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(22, p, 7, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sz - 22, p, 7, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
  }

  // 精致冰蓝细线铃兰雪霜纹（细腻刺绣针脚，绝非粗黑米字！）
  const cx = sz * 0.52;
  const cy = sz * 0.48;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2.0;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
    const len = 74;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();

    // 精致冰晶菱形小花瓣
    const tipX = Math.cos(a) * (len + 12);
    const tipY = Math.sin(a) * (len + 12);
    const midX = Math.cos(a) * (len - 8);
    const midY = Math.sin(a) * (len - 8);
    const perpX = -Math.sin(a) * 7;
    const perpY = Math.cos(a) * 7;
    ctx.fillStyle = 'rgba(147,197,253,0.45)';
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(midX + perpX, midY + perpY);
    ctx.lineTo(Math.cos(a) * (len - 22), Math.sin(a) * (len - 22));
    ctx.lineTo(midX - perpX, midY - perpY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (const frac of [0.42, 0.66]) {
      const bx = Math.cos(a) * len * frac;
      const by = Math.sin(a) * len * frac;
      for (const sgn of [-1, 1]) {
        const ba = a + sgn * 0.62;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ba) * 18, by + Math.sin(ba) * 18);
        ctx.stroke();
      }
    }
  }
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 右下角细秀淡蓝银丝暗绣花结
  ctx.strokeStyle = 'rgba(37,99,235,0.52)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(sz - 92, sz - 92, 22, 0.3, Math.PI * 1.7);
  ctx.stroke();

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 风崖风神石碑精雕冰霜符文纹理（漫反射 + 自发光凹槽 + 凹凸法线贴图，取代生硬荧光方块条） */
function createSteleRuneTextures(THREE, tracker) {
  const w = 256;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const emisC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  if (!diffC || !emisC || !bumpC) {
    return { map: null, emissiveMap: null, bumpMap: null };
  }
  const dCtx = diffC.getContext('2d');
  const eCtx = emisC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rng = makeRng(88421);

  if (dCtx && eCtx && bCtx) {
    // 雕石底色与中灰高度基面
    const stG = dCtx.createLinearGradient(0, 0, 0, h);
    stG.addColorStop(0.0, '#b5cce2');
    stG.addColorStop(0.5, '#90aac6');
    stG.addColorStop(1.0, '#728fae');
    dCtx.fillStyle = stG;
    dCtx.fillRect(0, 0, w, h);

    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, w, h);

    bCtx.fillStyle = '#929292';
    bCtx.fillRect(0, 0, w, h);

    // 细腻风化石面噪点
    for (let i = 0; i < 650; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const sz = 2 + rng() * 5;
      dCtx.fillStyle = rng() > 0.5 ? 'rgba(226,242,255,0.14)' : 'rgba(24,42,68,0.16)';
      dCtx.fillRect(px, py, sz, sz);
      bCtx.fillStyle = rng() > 0.5 ? 'rgba(180,180,180,0.18)' : 'rgba(90,90,90,0.18)';
      bCtx.fillRect(px, py, sz, sz);
    }

    // 哥特尖拱凹刻碑框
    const drawFrame = (ctx, stroke, lw) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(30, h - 34);
      ctx.lineTo(30, 124);
      ctx.quadraticCurveTo(30, 56, w * 0.5, 28);
      ctx.quadraticCurveTo(w - 30, 56, w - 30, 124);
      ctx.lineTo(w - 30, h - 34);
      ctx.closePath();
      ctx.stroke();
    };
    drawFrame(dCtx, '#425d7d', 7);
    drawFrame(bCtx, '#282828', 8);

    // 凹雕风翼纹章 + 垂直冰霜符文刻痕（同时绘入暗槽、微光嵌霜、凹陷凹凸图）
    const strokeRunePath = (ctx) => {
      const cx = w * 0.5;
      // 顶部风神双翼菱纹
      ctx.beginPath();
      ctx.moveTo(cx, 66);
      ctx.lineTo(cx + 38, 108);
      ctx.lineTo(cx, 152);
      ctx.lineTo(cx - 38, 108);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx - 64, 96);
      ctx.quadraticCurveTo(cx - 34, 78, cx - 18, 114);
      ctx.moveTo(cx + 64, 96);
      ctx.quadraticCurveTo(cx + 34, 78, cx + 18, 114);
      ctx.stroke();

      // 中轴刻痕与 5 组对称古风符文刻齿
      ctx.beginPath();
      ctx.moveTo(cx, 158);
      ctx.lineTo(cx, h - 72);
      ctx.stroke();

      const glyphYs = [196, 246, 298, 352, 404];
      for (let i = 0; i < glyphYs.length; i++) {
        const gy = glyphYs[i];
        const span = i % 2 === 0 ? 34 : 24;
        ctx.beginPath();
        ctx.moveTo(cx - span, gy - 14);
        ctx.lineTo(cx, gy + 6);
        ctx.lineTo(cx + span, gy - 14);
        if (i === 1 || i === 3) {
          ctx.moveTo(cx - span * 0.72, gy + 16);
          ctx.lineTo(cx + span * 0.72, gy + 16);
        }
        ctx.stroke();
      }
    };

    dCtx.lineCap = 'round';
    dCtx.lineJoin = 'round';
    dCtx.strokeStyle = '#1e3a5f';
    dCtx.lineWidth = 8;
    strokeRunePath(dCtx);
    dCtx.strokeStyle = '#bae6fd';
    dCtx.lineWidth = 3.2;
    strokeRunePath(dCtx);

    eCtx.lineCap = 'round';
    eCtx.lineJoin = 'round';
    eCtx.strokeStyle = 'rgba(56,189,248,0.45)';
    eCtx.lineWidth = 10;
    strokeRunePath(eCtx);
    eCtx.strokeStyle = '#bcecff';
    eCtx.lineWidth = 3.5;
    strokeRunePath(eCtx);

    bCtx.lineCap = 'round';
    bCtx.lineJoin = 'round';
    bCtx.strokeStyle = '#141414';
    bCtx.lineWidth = 9;
    strokeRunePath(bCtx);
  }

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  const emissiveMap = tracker.tex(new THREE.CanvasTexture(emisC));
  const bumpMap = tracker.tex(new THREE.CanvasTexture(bumpC));
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.anisotropy = 4;
  return { map, emissiveMap, bumpMap };
}

/** 无砖缝无雨滴涟漪的极北冰川路面晶体微光覆层 Shader（P0-6：挂载 isWetGroundOverlay 接管自动覆层） */
function createGlacialIceSheenOverlayShader(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: 0.65 },
      uDusk: { value: 0.0 },
      uNight: { value: 0.0 },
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
      uniform float uSun;
      uniform float uDusk;
      uniform float uNight;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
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

      void main() {
        // 柔和有机边界羽化（零矩形硬边，零砖缝，零雨滴涟漪）
        float nEdge = vnoise(vWorldPos.xz * 0.35) * 0.10;
        float fx = smoothstep(0.02, 0.16, vUv.x + nEdge) * smoothstep(0.98, 0.84, vUv.x - nEdge);
        float fz = smoothstep(0.02, 0.22, vUv.y + nEdge) * smoothstep(0.98, 0.78, vUv.y - nEdge);
        float edgeMask = fx * fz;
        if (edgeMask < 0.004) discard;

        vec2 p = vWorldPos.xz;
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 2.4);

        // 天然风蚀黑冰与冻雪的柔和片状冰釉反光（纯有机流体噪声，严格零雨滴涟漪、零白圆点）
        float glazeA = vnoise(p * vec2(0.38, 0.72) + vec2(1.1, -0.4));
        float glazeB = vnoise(p * vec2(1.05, 1.35) - vec2(0.8, 1.7));
        float iceSheen = smoothstep(0.48, 0.90, glazeA * 0.65 + glazeB * 0.35);

        vec3 iceBlue = vec3(0.54, 0.80, 0.98);
        vec3 nightSapphire = vec3(0.36, 0.68, 0.94);
        vec3 baseCol = mix(iceBlue, nightSapphire, uNight * 0.55);
        vec3 col = baseCol * (iceSheen * (0.08 + fresnel * 0.13));

        float lumScale = 0.62 + uSun * 0.28 + uDusk * 0.08 + uNight * 0.16;
        float alpha = clamp(iceSheen * 0.13 * edgeMask * lumScale, 0.0, 0.22);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * lumScale, alpha);
      }
    `,
  }));
}

/** 赫兰深蓝锻铁圆盾木板拼缝与八芒星徽纹理（漫反射 + 凹凸贴图） */
function createShieldWoodTextures(THREE, tracker) {
  const sz = 512;
  const diffC = makeCanvas(sz, sz);
  const bumpC = makeCanvas(sz, sz);
  if (!diffC || !bumpC) return { map: null, bumpMap: null };
  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  if (!dCtx || !bCtx) return { map: null, bumpMap: null };
  const rng = makeRng(31907);

  // 1. 深皇家蓝木盾底漆与径向风霜明暗
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const radG = dCtx.createRadialGradient(cx, cy, 24, cx, cy, sz * 0.5);
  radG.addColorStop(0.0, '#1e468a');
  radG.addColorStop(0.68, '#14336b');
  radG.addColorStop(0.90, '#0f254f');
  radG.addColorStop(1.0, '#2a364a');
  dCtx.fillStyle = radG;
  dCtx.fillRect(0, 0, sz, sz);

  bCtx.fillStyle = '#969696';
  bCtx.fillRect(0, 0, sz, sz);

  // 2. 6 块竖向实木拼接板缝 + 细腻木纹纤维 + 凹凸槽
  const plankCount = 6;
  const plankW = sz / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const px = i * plankW;
    const tone = (i % 2 === 0 ? 1 : -1) * (6 + rng() * 10);
    dCtx.fillStyle = tone > 0
      ? `rgba(180,218,255,${(tone * 0.006).toFixed(3)})`
      : `rgba(5,12,28,${(-tone * 0.011).toFixed(3)})`;
    dCtx.fillRect(px, 0, plankW, sz);

    // 纵向木纹细丝
    for (let g = 0; g < 18; g++) {
      const gx = px + 4 + rng() * (plankW - 8);
      dCtx.strokeStyle = rng() > 0.5 ? 'rgba(185,220,255,0.06)' : 'rgba(8,18,40,0.14)';
      dCtx.lineWidth = 1 + rng() * 1.6;
      dCtx.beginPath();
      dCtx.moveTo(gx, 0);
      dCtx.bezierCurveTo(gx + (rng() - 0.5) * 6, sz * 0.35, gx + (rng() - 0.5) * 6, sz * 0.65, gx, sz);
      dCtx.stroke();

      bCtx.strokeStyle = rng() > 0.5 ? 'rgba(195,195,195,0.22)' : 'rgba(95,95,95,0.24)';
      bCtx.lineWidth = 1.2;
      bCtx.stroke();
    }

    // 清晰实木拼缝深沟（漫反射暗缝 + 凹凸暗槽）
    if (i > 0) {
      dCtx.fillStyle = 'rgba(5,11,24,0.72)';
      dCtx.fillRect(px - 2, 0, 4, sz);
      dCtx.fillStyle = 'rgba(165,205,245,0.18)';
      dCtx.fillRect(px + 2, 0, 1.5, sz);

      bCtx.fillStyle = '#181818';
      bCtx.fillRect(px - 2.5, 0, 5, sz);
    }
  }

  // 3. 香槟金外饰细环 + 赫兰八芒冰星漆绘
  dCtx.save();
  dCtx.translate(cx, cy);
  dCtx.strokeStyle = '#d4b46a';
  dCtx.lineWidth = 8;
  dCtx.beginPath();
  dCtx.arc(0, 0, sz * 0.415, 0, Math.PI * 2);
  dCtx.stroke();
  dCtx.strokeStyle = 'rgba(198,232,255,0.48)';
  dCtx.lineWidth = 2.5;
  dCtx.beginPath();
  dCtx.arc(0, 0, sz * 0.375, 0, Math.PI * 2);
  dCtx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
    const tipR = i % 2 === 0 ? sz * 0.33 : sz * 0.23;
    const sideR = sz * 0.085;
    dCtx.fillStyle = i % 2 === 0 ? 'rgba(232,246,255,0.88)' : 'rgba(176,216,250,0.76)';
    dCtx.beginPath();
    dCtx.moveTo(0, 0);
    dCtx.lineTo(Math.cos(a) * tipR, Math.sin(a) * tipR);
    dCtx.lineTo(Math.cos(a - Math.PI / 8) * sideR, Math.sin(a - Math.PI / 8) * sideR);
    dCtx.closePath();
    dCtx.fill();

    dCtx.fillStyle = i % 2 === 0 ? 'rgba(116,174,228,0.82)' : 'rgba(84,142,202,0.74)';
    dCtx.beginPath();
    dCtx.moveTo(0, 0);
    dCtx.lineTo(Math.cos(a) * tipR, Math.sin(a) * tipR);
    dCtx.lineTo(Math.cos(a + Math.PI / 8) * sideR, Math.sin(a + Math.PI / 8) * sideR);
    dCtx.closePath();
    dCtx.fill();
  }
  dCtx.restore();

  // 4. 战损刀痕刮擦与边沿薄霜
  for (let s = 0; s < 14; s++) {
    const sx = cx + (rng() - 0.5) * sz * 0.56;
    const sy = cy + (rng() - 0.5) * sz * 0.56;
    const ang = (rng() - 0.5) * Math.PI;
    const len = 18 + rng() * 44;
    dCtx.strokeStyle = 'rgba(216,232,246,0.28)';
    dCtx.lineWidth = 1.4;
    dCtx.beginPath();
    dCtx.moveTo(sx, sy);
    dCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    dCtx.stroke();
    bCtx.strokeStyle = '#383838';
    bCtx.lineWidth = 2.0;
    bCtx.stroke();
  }

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  const bumpMap = tracker.tex(new THREE.CanvasTexture(bumpC));
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, bumpMap };
}

/** 橡木火油桶竖向木条拼缝漫反射与凹凸法线纹理（彻底消除纯色塑料桶感） */
function createBarrelStaveTextures(THREE, tracker) {
  const w = 512;
  const h = 512;
  const diffC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  if (!diffC || !bumpC) return { map: null, bumpMap: null };
  const dCtx = diffC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  if (!dCtx || !bCtx) return { map: null, bumpMap: null };
  const rng = makeRng(55219);

  dCtx.fillStyle = '#4e3726';
  dCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#9c9c9c';
  bCtx.fillRect(0, 0, w, h);

  // 16 条竖向橡木桶板（每条独立明暗色调、纵向粗糙纤维与清晰凹凸拼缝）
  const staves = 16;
  const sw = w / staves;
  for (let i = 0; i < staves; i++) {
    const sx = i * sw;
    const lum = Math.floor(62 + rng() * 34);
    const r = Math.min(255, Math.floor(lum * 1.18));
    const g = Math.min(255, Math.floor(lum * 0.84));
    const b = Math.min(255, Math.floor(lum * 0.58));
    dCtx.fillStyle = `rgb(${r},${g},${b})`;
    dCtx.fillRect(sx, 0, sw, h);

    // 单板拱面高光与暗边
    const staveG = dCtx.createLinearGradient(sx, 0, sx + sw, 0);
    staveG.addColorStop(0.0, 'rgba(14,8,4,0.44)');
    staveG.addColorStop(0.22, 'rgba(255,220,185,0.06)');
    staveG.addColorStop(0.78, 'rgba(255,220,185,0.04)');
    staveG.addColorStop(1.0, 'rgba(14,8,4,0.46)');
    dCtx.fillStyle = staveG;
    dCtx.fillRect(sx, 0, sw, h);

    const bumpG = bCtx.createLinearGradient(sx, 0, sx + sw, 0);
    bumpG.addColorStop(0.0, '#181818');
    bumpG.addColorStop(0.14, '#a8a8a8');
    bumpG.addColorStop(0.50, '#d2d2d2');
    bumpG.addColorStop(0.86, '#a8a8a8');
    bumpG.addColorStop(1.0, '#181818');
    bCtx.fillStyle = bumpG;
    bCtx.fillRect(sx, 0, sw, h);

    // 竖向粗糙木纹纤维与节疤
    for (let k = 0; k < 14; k++) {
      const gx = sx + 2 + rng() * (sw - 4);
      dCtx.strokeStyle = rng() > 0.5 ? 'rgba(22,12,6,0.32)' : 'rgba(168,128,92,0.16)';
      dCtx.lineWidth = 1.0 + rng() * 1.5;
      dCtx.beginPath();
      dCtx.moveTo(gx, 0);
      dCtx.bezierCurveTo(gx + (rng() - 0.5) * 4, h * 0.35, gx + (rng() - 0.5) * 4, h * 0.70, gx, h);
      dCtx.stroke();

      bCtx.strokeStyle = rng() > 0.5 ? 'rgba(55,55,55,0.38)' : 'rgba(220,220,220,0.22)';
      bCtx.lineWidth = 1.2;
      bCtx.stroke();
    }

    // 极深拼接暗缝
    dCtx.fillStyle = 'rgba(10,6,3,0.78)';
    dCtx.fillRect(sx, 0, 2.2, h);
  }

  // 桶底潮湿深色雪渍与桶顶轻薄寒霜
  const dampG = dCtx.createLinearGradient(0, 0, 0, h);
  dampG.addColorStop(0.0, 'rgba(220,240,255,0.22)');
  dampG.addColorStop(0.14, 'rgba(220,240,255,0.0)');
  dampG.addColorStop(0.76, 'rgba(14,10,8,0.0)');
  dampG.addColorStop(1.0, 'rgba(14,10,8,0.42)');
  dCtx.fillStyle = dampG;
  dCtx.fillRect(0, 0, w, h);

  const map = tracker.tex(new THREE.CanvasTexture(diffC));
  const bumpMap = tracker.tex(new THREE.CanvasTexture(bumpC));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, bumpMap };
}

/** 军用防水厚帆布织纹漫反射纹理（供矮墙军需补给箱包裹使用） */
function createSupplyCanvasTex(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeRng(77412);

  ctx.fillStyle = '#334d6e';
  ctx.fillRect(0, 0, sz, sz);
  for (let y = 0; y < sz; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(210,232,255,0.06)' : 'rgba(8,18,34,0.10)';
    ctx.fillRect(0, y, sz, 2);
  }
  for (let x = 0; x < sz; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(210,232,255,0.05)' : 'rgba(8,18,34,0.08)';
    ctx.fillRect(x, 0, 2, sz);
  }
  for (let i = 0; i < 380; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(220,238,255,0.09)' : 'rgba(10,18,32,0.12)';
    ctx.fillRect(rng() * sz, rng() * sz, 3 + rng() * 6, 2 + rng() * 3);
  }
  // 赫兰军需暗金滚边线
  ctx.strokeStyle = 'rgba(212,180,106,0.48)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, sz - 20, sz - 20);

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 双靴紧贴地面 Contact AO 纹理（深冷蓝灰双椭圆核心 + 柔和过渡晕，根除角色漂浮贴纸感） */
function createDualBootContactAoTex(THREE, tracker) {
  const w = 256;
  const h = 128;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 1. 柔和连通足间冷蓝灰底晕
  ctx.save();
  ctx.translate(w * 0.5, h * 0.52);
  ctx.scale(1.0, 0.52);
  const haloG = ctx.createRadialGradient(0, 0, 10, 0, 0, w * 0.46);
  haloG.addColorStop(0.0, 'rgba(10, 22, 46, 0.56)');
  haloG.addColorStop(0.55, 'rgba(14, 30, 60, 0.28)');
  haloG.addColorStop(1.0, 'rgba(14, 30, 60, 0.0)');
  ctx.fillStyle = haloG;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. 左右双靴正下方紧实双椭圆接触核
  for (const bx of [w * 0.34, w * 0.66]) {
    ctx.save();
    ctx.translate(bx, h * 0.54);
    ctx.scale(1.0, 0.58);
    const bootG = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
    bootG.addColorStop(0.0, 'rgba(6, 15, 34, 0.98)');
    bootG.addColorStop(0.52, 'rgba(9, 21, 44, 0.78)');
    bootG.addColorStop(0.82, 'rgba(14, 30, 60, 0.28)');
    bootG.addColorStop(1.0, 'rgba(14, 30, 60, 0.0)');
    ctx.fillStyle = bootG;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 构造柔边起伏厚雪帽几何体（边沿圆润下包 + 顶面柔和风蚀起伏，取代硬边平顶白方块） */
function createSoftSnowCapGeo(THREE, tracker, w, d, thickness, seed) {
  const geo = tracker.geo(new THREE.BoxGeometry(w, thickness, d, 10, 4, 10));
  const pos = geo.attributes.position;
  const hw = Math.max(0.05, w * 0.5);
  const hd = Math.max(0.05, d * 0.5);
  const hh = Math.max(0.02, thickness * 0.5);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / hw; // -1..1
    const nz = z / hd; // -1..1
    const ny = (y + hh) / (2 * hh); // 0..1
    const edgeR = Math.min(1.0, Math.sqrt(nx * nx * 0.72 + nz * nz * 0.72));
    const pillow = Math.cos(Math.min(1.0, edgeR) * Math.PI * 0.5);
    const wave = 0.5 + 0.5 * Math.sin(nx * 3.2 + seed) * Math.cos(nz * 2.9 - seed * 0.7);
    const edgeWave = 1.0 + 0.06 * Math.sin(Math.atan2(nz, nx) * 4.0 + seed);

    x *= edgeWave * (1.0 - (1.0 - ny) * 0.04);
    z *= edgeWave * (1.0 - (1.0 - ny) * 0.04);

    if (ny > 0.25) {
      // 顶面中央隆起、边沿圆润低垂，形成蓬松厚雪枕
      const dome = Math.pow(Math.max(0, pillow), 0.72);
      y = -hh + (ny * thickness * (0.28 + 0.72 * dome)) + (wave - 0.5) * thickness * 0.32 * dome;
    } else {
      // 底部微微贴合，局部自然垂唇覆盖箱沿
      const lip = Math.max(0, edgeR - 0.65) * 0.14 * (0.5 + 0.5 * Math.sin(nx * 5.0 + nz * 4.0 + seed));
      y = -hh - lip;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 极光霜墙地面魔导符文阵纹理 */
function createFrostRuneTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  ctx.clearRect(0, 0, sz, sz);

  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 122);
  g.addColorStop(0, 'rgba(186,230,253,0.45)');
  g.addColorStop(0.55, 'rgba(56,189,248,0.22)');
  g.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();

  // 六芒冰阵双三角
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 3;
  for (let rot = 0; rot < 2; rot++) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + rot * (Math.PI / 3) - Math.PI * 0.5;
      const px = cx + Math.cos(a) * 82;
      const py = cy + Math.sin(a) * 82;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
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

/** 构造冰岛式多层交错棱柱层理岩/冰柱几何体（含阶梯水平层理断台与竖向柱状节理棱面） */
function createStratifiedPrismGeo(THREE, tracker, radiusTop, radiusBot, height, sides, seed) {
  const segR = Math.max(5, Math.min(12, Math.round(sides || 6)));
  const segH = 9;
  const geo = tracker.geo(new THREE.CylinderGeometry(
    Math.max(0.08, radiusTop),
    Math.max(0.12, radiusBot),
    Math.max(0.4, height),
    segR,
    segH
  ));
  const pos = geo.attributes.position;
  const rng = makeRng(seed);
  const shearX = (rng() - 0.5) * 0.20;
  const shearZ = (rng() - 0.5) * 0.14;
  const strataFreq = 3.0 + Math.floor(rng() * 3.0);
  const topSlopeX = (rng() - 0.5) * 0.16;
  const topSlopeZ = (rng() - 0.5) * 0.12;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const yn = Math.max(0, Math.min(1, (y + height * 0.5) / Math.max(0.01, height)));
    const angle = Math.atan2(z, x);

    // 阶梯状地质层理（类似玄武岩柱状节理与冰川剪切层台）
    const strataStep = Math.floor(yn * strataFreq) / strataFreq;
    const ledgeFactor = 1.0 - strataStep * 0.18 + Math.sin(yn * Math.PI * strataFreq * 2.0 + seed) * 0.055;
    // 锐利非对称棱柱肋面
    const facet = 1.0 + 0.18 * Math.cos(angle * 3.0 + seed * 0.7) + 0.11 * Math.sin(angle * 5.0 - strataStep * 5.0);
    // 底部自然外扩根脚
    const baseFlare = yn < 0.16 ? 1.0 + (0.16 - yn) * 0.85 : 1.0;

    x = x * facet * ledgeFactor * baseFlare + yn * height * shearX;
    z = z * facet * ledgeFactor * baseFlare * 0.84 + yn * height * shearZ;

    // 崖顶斜劈刀削切面，避免水平圆盘顶盖
    if (yn > 0.86) {
      const topBlend = (yn - 0.86) / 0.14;
      y += (x * topSlopeX + z * topSlopeZ) * topBlend;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造风蚀悬挑雪檐（替代生硬圆锥雪帽，自然贴合峭壁与冰拱顶部） */
function createSnowCorniceGeo(THREE, tracker, rx, rz, thickness, seed) {
  const geo = tracker.geo(new THREE.CylinderGeometry(
    Math.max(0.25, rx * 0.86),
    Math.max(0.32, rx * 1.08),
    Math.max(0.16, thickness),
    10,
    3
  ));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const yn = (y + thickness * 0.5) / Math.max(0.01, thickness);
    const drift = 1.0 + 0.22 * Math.sin(ang * 3.0 + seed) + 0.12 * Math.cos(ang * 5.0 - seed);
    x *= drift;
    z = z * (rz / Math.max(0.2, rx)) * drift;
    if (yn > 0.5) {
      y += Math.sin(ang * 2.0 + seed * 1.3) * thickness * 0.26 + Math.cos(ang * 4.0) * thickness * 0.10;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造六棱切面冰晶巨柱几何体（带不对称钻石劈尖） */
function createCrystalSpireGeo(THREE, tracker, radius, height, seed) {
  const geo = tracker.geo(new THREE.CylinderGeometry(
    Math.max(0.03, radius * 0.14),
    Math.max(0.08, radius),
    Math.max(0.4, height),
    6,
    5
  ));
  geo.translate(0, height * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const yn = Math.max(0, Math.min(1, y / Math.max(0.01, height)));
    const ang = Math.atan2(z, x);
    // 上半段收束为锋利切面冰晶锥，中段略微鼓出棱腰
    const waist = yn < 0.72
      ? (1.0 + Math.sin((yn / 0.72) * Math.PI) * 0.16)
      : Math.max(0.03, 1.0 - ((yn - 0.72) / 0.28) * 0.88);
    const asym = 1.0 + 0.16 * Math.sin(ang * 2.0 + seed) + 0.08 * Math.cos(ang * 3.0 - seed);
    x *= waist * asym;
    z *= waist * asym;
    if (yn > 0.96) {
      y += Math.sin(seed * 1.7) * height * 0.05;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构造远景连绵冰川雪岭山峰（保留 CylinderGeometry 类型以兼容 far.js 无缝景深协同） */
function createFacetedCliffGeo(THREE, tracker, radiusTop, radiusBot, height, seed) {
  const geo = tracker.geo(new THREE.CylinderGeometry(radiusTop, radiusBot, height, 14, 7));
  const pos = geo.attributes.position;
  const rng = makeRng(seed);
  const shearX = (rng() - 0.5) * 0.24;
  const shearZ = (rng() - 0.5) * 0.14;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const yn = (y + height * 0.5) / Math.max(0.01, height);
    const angle = Math.atan2(z, x);
    const ridge = 1.0 + 0.24 * Math.sin(angle * 3.0 + seed) + 0.15 * Math.cos(angle * 5.0 - yn * 3.8);
    const step = 1.0 - yn * 0.25 + Math.sin(yn * Math.PI * 3.0 + seed) * 0.05;
    x = x * ridge * step + yn * height * shearX;
    z = z * ridge * step * 0.74 + yn * height * shearZ;
    if (yn > 0.86) {
      y += Math.sin(angle * 2.0 + seed) * height * 0.09;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/* ============================================================================
 * 场景主体构建入口 buildScene(THREE, ctx)
 * ============================================================================ */
export function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta, isSoftware } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeRng(20261205);

  // 预分配复用对象（杜绝 update 逐帧 GC）
  const dummy = new THREE.Object3D();
  const tmpColorA = new THREE.Color();
  const tmpColorB = new THREE.Color();

  // 核心共享程序化纹理 + 安全可选链 PBR 通道库（战旗优先接入 GPT 二次元动漫风 banner_wind_altar，共享缓存不入 tracker.tex）
  const roadTex = createFrozenRoadTextures(THREE, tracker);
  const cliffTex = createGlacierCliffTexture(THREE, tracker);
  const animeBannerTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('banner_wind_altar')
    : null;
  if (animeBannerTex) {
    animeBannerTex.wrapS = THREE.ClampToEdgeWrapping;
    animeBannerTex.wrapT = THREE.ClampToEdgeWrapping;
    animeBannerTex.repeat.set(1, 1);
    animeBannerTex.offset.set(0, 0);
    animeBannerTex.anisotropy = Math.max(animeBannerTex.anisotropy || 1, 8);
  }
  const hasAnimeBannerTex = Boolean(animeBannerTex);
  const bannerTex = animeBannerTex || createHulanBannerTexture(THREE, tracker);
  const hankyTex = createHandkerchiefTexture(THREE, tracker);
  const runeTex = createFrostRuneTexture(THREE, tracker);

  // 安全读取 texLib / worldTex PBR 通道（严格可选链，防空防缺省）
  const snowMap = clonePbrTex(THREE, tracker, texLib?.snowGround?.map, 4, 4);
  const snowNorm = clonePbrTex(THREE, tracker, texLib?.snowGround?.normalMap, 4, 4) || worldTex?.normals?.plaster || null;
  const snowRough = clonePbrTex(THREE, tracker, texLib?.snowGround?.roughnessMap, 4, 4) || worldTex?.roughness?.plaster || null;

  const snowShelfMap = clonePbrTex(THREE, tracker, texLib?.snowGround?.map, 14, 4);
  const snowShelfNorm = clonePbrTex(THREE, tracker, texLib?.snowGround?.normalMap, 14, 4) || snowNorm;
  const snowShelfRough = clonePbrTex(THREE, tracker, texLib?.snowGround?.roughnessMap, 14, 4) || snowRough;

  const roadNorm = roadTex.normalMap
    || clonePbrTex(THREE, tracker, texLib?.snowGround?.normalMap, 9, 2.4)
    || clonePbrTex(THREE, tracker, texLib?.courtyardStone?.normalMap, 9, 2.4)
    || worldTex?.normals?.cobble
    || null;

  const iceCrystalMap = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.map, 1.8, 2.4);
  const iceCrystalNorm = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.normalMap, 1.8, 2.4) || worldTex?.normals?.marble || null;
  const iceCrystalRough = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.roughnessMap, 1.8, 2.4) || worldTex?.roughness?.marble || null;
  const iceCrystalEmis = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.emissiveMap, 1.8, 2.4);

  const cliffIceNorm = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.normalMap, 2.2, 3.0) || worldTex?.normals?.ashlar || null;
  const cliffIceRough = clonePbrTex(THREE, tracker, texLib?.iceCrystal?.roughnessMap, 2.2, 3.0) || worldTex?.roughness?.ashlar || null;

  // 专属极北风化手凿灰岩石板 PBR（强化单砖随机明暗 + 深缝凹槽 + 粗颗粒法线/粗糙度，无损回退共享贴图）
  const frostAshlarTex = createFrostAshlarStoneTextures(THREE, tracker, 1.6, 1.8);
  const stonePbrMap = frostAshlarTex.map || clonePbrTex(THREE, tracker, texLib?.courtyardStone?.map, 2.0, 2.6) || worldTex?.stoneWall?.('dark') || null;
  const stonePbrNorm = frostAshlarTex.normalMap || clonePbrTex(THREE, tracker, texLib?.courtyardStone?.normalMap, 2.0, 2.6) || worldTex?.normals?.ashlar || null;
  const stonePbrRough = frostAshlarTex.roughnessMap || clonePbrTex(THREE, tracker, texLib?.courtyardStone?.roughnessMap, 2.0, 2.6) || worldTex?.roughness?.ashlar || null;

  const quoinPbrMap = clonePbrTex(THREE, tracker, frostAshlarTex.map, 1.1, 1.1) || clonePbrTex(THREE, tracker, texLib?.marble?.map, 1.2, 1.2) || stonePbrMap;
  const quoinPbrNorm = clonePbrTex(THREE, tracker, frostAshlarTex.normalMap, 1.1, 1.1) || clonePbrTex(THREE, tracker, texLib?.marble?.normalMap, 1.2, 1.2) || stonePbrNorm;
  const quoinPbrRough = clonePbrTex(THREE, tracker, frostAshlarTex.roughnessMap, 1.1, 1.1) || clonePbrTex(THREE, tracker, texLib?.marble?.roughnessMap, 1.2, 1.2) || stonePbrRough;

  const stairStepMap = clonePbrTex(THREE, tracker, frostAshlarTex.map, 1.0, 1.0) || stonePbrMap;
  const stairStepNorm = clonePbrTex(THREE, tracker, frostAshlarTex.normalMap, 1.0, 1.0) || stonePbrNorm;
  const stairStepRough = clonePbrTex(THREE, tracker, frostAshlarTex.roughnessMap, 1.0, 1.0) || stonePbrRough;

  const basaltNorm = clonePbrTex(THREE, tracker, frostAshlarTex.normalMap, 2.2, 3.0) || clonePbrTex(THREE, tracker, texLib?.courtyardStone?.normalMap, 2.4, 3.4) || worldTex?.normals?.ashlar || null;
  const basaltRough = clonePbrTex(THREE, tracker, frostAshlarTex.roughnessMap, 2.2, 3.0) || clonePbrTex(THREE, tracker, texLib?.courtyardStone?.roughnessMap, 2.4, 3.4) || worldTex?.roughness?.ashlar || null;

  const barkNorm = clonePbrTex(THREE, tracker, texLib?.darkBark?.normalMap, 1.5, 2.2) || worldTex?.normals?.walnut || null;
  const barkRough = clonePbrTex(THREE, tracker, texLib?.darkBark?.roughnessMap, 1.5, 2.2) || worldTex?.roughness?.walnut || null;

  const ironNorm = worldTex?.normals?.iron || null;
  const ironRough = worldTex?.roughness?.iron || null;

  const snowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: snowMap,
    normalMap: snowNorm,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: snowRough,
    color: 0xeef6ff,
    emissive: new THREE.Color(0x162d4d),
    emissiveIntensity: 0.14,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const snowShelfMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: snowShelfMap || snowMap,
    normalMap: snowShelfNorm,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: snowShelfRough,
    color: 0xe8f3ff,
    emissive: new THREE.Color(0x142a48),
    emissiveIntensity: 0.12,
    roughness: 0.80,
    metalness: 0.04,
  }));
  const roadMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: roadTex.map,
    normalMap: roadNorm,
    normalScale: new THREE.Vector2(1.24, 1.24),
    roughnessMap: roadTex.roughnessMap,
    color: 0xcfe0f4,
    roughness: 0.96,
    metalness: 0.05,
  }));
  const cliffIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: cliffTex,
    normalMap: cliffIceNorm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: cliffIceRough,
    color: 0xc2e6ff,
    emissive: new THREE.Color(0x0c345c),
    emissiveIntensity: 0.24,
    roughness: 0.28,
    metalness: 0.10,
    transmission: 0,
    clearcoat: 0.82,
    clearcoatRoughness: 0.16,
    flatShading: true,
  }));
  const cliffBasaltMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stonePbrMap,
    normalMap: basaltNorm,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: basaltRough,
    color: 0x526a86,
    emissive: new THREE.Color(0x0d1f3a),
    emissiveIntensity: 0.18,
    roughness: 0.92,
    metalness: 0.10,
    flatShading: true,
  }));
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(cliffBasaltMat, {
      waterY: -5.2,
      below: 0.35,
      above: 0.55,
      darken: 0.46,
      wetRoughness: 0.14,
      mossColor: 0x163856,
      mossStrength: 0.14,
      cacheTag: 'ice_canyon_chasm_basalt',
    });
  }
  const farPeakMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: snowNorm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0x456d99,
    emissive: new THREE.Color(0x0f2546),
    emissiveIntensity: 0.25,
    roughness: 0.80,
    flatShading: true,
  }));
  const timberDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.woodPlanks?.('dark')?.map || texLib?.darkBark?.map || null,
    normalMap: barkNorm,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: barkRough,
    color: 0x5c4637,
    roughness: 0.82,
    metalness: 0.04,
  }));
  const timberSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.woodPlanks?.('warm')?.map || texLib?.darkBark?.map || null,
    normalMap: barkNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: barkRough,
    color: 0x99897e,
    roughness: 0.76,
    metalness: 0.04,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: ironNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: ironRough,
    color: 0x222c3c,
    roughness: 0.40,
    metalness: 0.86,
  }));
  const bronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: ironNorm,
    normalScale: new THREE.Vector2(0.65, 0.65),
    color: 0xc29354,
    roughness: 0.30,
    metalness: 0.88,
  }));
  const stoneFrostMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stonePbrMap,
    normalMap: stonePbrNorm,
    normalScale: new THREE.Vector2(1.44, 1.44),
    roughnessMap: stonePbrRough,
    color: 0xc4d4e6,
    emissive: new THREE.Color(0x10223b),
    emissiveIntensity: 0.13,
    roughness: 0.96,
    metalness: 0.05,
  }));
  const stairStepStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stairStepMap,
    normalMap: stairStepNorm,
    normalScale: new THREE.Vector2(1.42, 1.42),
    roughnessMap: stairStepRough,
    color: 0xc2d2e4,
    emissive: new THREE.Color(0x10223b),
    emissiveIntensity: 0.12,
    roughness: 0.96,
    metalness: 0.05,
  }));
  const stoneQuoinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: quoinPbrMap,
    normalMap: quoinPbrNorm,
    normalScale: new THREE.Vector2(1.26, 1.26),
    roughnessMap: quoinPbrRough,
    color: 0xcfdff0,
    emissive: new THREE.Color(0x142a48),
    emissiveIntensity: 0.14,
    roughness: 0.92,
    metalness: 0.05,
  }));
  // 晶莹切面冰拱桥与冰柱群高对比 PBR 冰晶材质（零 transmission + clearcoat + texLib?.iceCrystal 法线/粗糙度）
  const crystalIceArchMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: iceCrystalMap,
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(1.28, 1.28),
    roughnessMap: iceCrystalRough,
    emissiveMap: iceCrystalEmis,
    color: 0xb8eeff,
    emissive: new THREE.Color(0x0b6fb0),
    emissiveIntensity: 0.36,
    roughness: 0.08,
    metalness: 0.14,
    transmission: 0,
    ior: 1.31,
    reflectivity: 0.96,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.88,
    flatShading: true,
  }));
  const sharpIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: iceCrystalMap,
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: iceCrystalRough,
    emissiveMap: iceCrystalEmis,
    color: 0x9be2ff,
    emissive: new THREE.Color(0x075985),
    emissiveIntensity: 0.40,
    roughness: 0.09,
    metalness: 0.06,
    transmission: 0,
    ior: 1.31,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.86,
    flatShading: true,
  }));

  // 哥特遗迹铁艺火盆动态列表（零新增 PointLight，仅火焰卡片与炭红脉动，帧循环零分配）
  const gothicBraziers = [];

  /** 构造写实哥特铁艺火盆（挂壁托架或墩顶底座 + 锻铁卷肋火笼 + 炭红与无光源火焰卡片） */
  function buildGothicIronBrazier(parent, x, y, z, { wallBracketDir = 0, scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    bg.position.set(x, y, z);
    bg.scale.setScalar(scale);

    // 锻铁底座或悬挑铁艺壁挂托臂
    if (wallBracketDir !== 0) {
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.07, 0.08)), ironMat);
      arm.position.set(-wallBracketDir * 0.24, -0.05, 0);
      const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.52, 0.06)), ironMat);
      strut.position.set(-wallBracketDir * 0.26, -0.26, 0);
      strut.rotation.z = wallBracketDir * 0.56;
      const plate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.62, 0.24)), ironMat);
      plate.position.set(-wallBracketDir * 0.52, -0.18, 0);
      bg.add(arm, strut, plate);
    } else {
      const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.26, 0.16, 8)), ironMat);
      foot.position.y = 0.08;
      bg.add(foot);
    }

    // 锻铁哥特笼式火盆：底托盘 + 6 根弧形铁肋 + 上下铆接箍环
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.16, 0.18, 8)), ironMat);
    cup.position.y = 0.22;
    const upperRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.032, 6, 14)), ironMat);
    upperRing.rotation.x = Math.PI * 0.5;
    upperRing.position.y = 0.48;
    const midRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.024, 6, 14)), ironMat);
    midRing.rotation.x = Math.PI * 0.5;
    midRing.position.y = 0.34;
    bg.add(cup, upperRing, midRing);

    const ribGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.36, 0.044));
    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(ribGeo, ironMat);
      rib.position.set(Math.cos(a) * 0.29, 0.37, Math.sin(a) * 0.29);
      rib.rotation.y = -a;
      rib.rotation.z = -0.18;
      bg.add(rib);
    }

    // 暗红灼炭与柔和跨面火焰卡片（零 PointLight，严控 emissiveIntensity <= 0.86 防过曝）
    const emberMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2e0f07,
      emissive: new THREE.Color(0xd9480f),
      emissiveIntensity: 0.66,
      roughness: 0.78,
    }));
    const ember = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.21, 0)), emberMat);
    ember.scale.set(1.0, 0.52, 1.0);
    ember.position.y = 0.36;
    bg.add(ember);

    // P0-4：NormalBlending 琥珀橙→暖金多层火舌 Shader（多片叠加绝不烧成死白一坨！）
    const fGroup = new THREE.Group();
    fGroup.position.y = 0.36;
    const bPhase = gothicBraziers.length * 1.93;
    const fShaderMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uSurge: { value: 0 },
        uWind: { value: 0.85 },
        uPhase: { value: bPhase },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uSurge;
        uniform float uWind;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float h = uv.y;
          float sway = sin(uTime * 8.2 + h * 6.4 + uPhase) * (0.045 + uSurge * 0.05) * h;
          float lean = -uWind * 0.055 * h * h;
          p.x += sway + lean;
          p.z += cos(uTime * 6.9 + h * 5.2 + uPhase) * 0.036 * h;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uSurge;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          float y = vUv.y;
          float cx = abs(vUv.x - 0.5) * 2.0;
          float tongue = 0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 6.8 + uPhase - y * 11.0)
                       * cos(y * 10.5 - uTime * 8.4 + uPhase);
          float flick = 0.5 + 0.5 * sin(vUv.x * 9.0 - y * 15.0 + uTime * 9.6 + uPhase * 1.7);
          float profile = mix(0.84, 0.08, pow(y, 0.72));
          float shape = smoothstep(profile, profile * 0.18, cx + (tongue - 0.5) * 0.34);
          float vFade = smoothstep(0.0, 0.13, y) * smoothstep(1.0, 0.24, y);
          // 琥珀深红 → 炽橙 → 暖金渐变，严格杜绝纯白过曝中心
          vec3 outerC = vec3(0.76, 0.16, 0.02);
          vec3 midC   = vec3(0.95, 0.44, 0.06);
          vec3 coreC  = vec3(1.00, 0.76, 0.24);
          vec3 col = mix(outerC, midC, smoothstep(0.14, 0.56, shape));
          col = mix(col, coreC, smoothstep(0.58, 0.96, shape * (1.0 - y * 0.48) * (0.82 + 0.18 * flick)));
          float alpha = clamp(shape * vFade * (0.76 + uSurge * 0.12), 0.0, 0.88);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(col * (0.86 + uSurge * 0.12), alpha);
        }
      `,
    }));
    const fCardGeo = tracker.geo(new THREE.PlaneGeometry(0.54, 0.78, 5, 9));
    fCardGeo.translate(0, 0.39, 0);
    for (let k = 0; k < 3; k++) {
      const card = new THREE.Mesh(fCardGeo, fShaderMat);
      card.rotation.y = (k / 3) * Math.PI;
      fGroup.add(card);
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || texLib?.softGlowDisc || null,
      color: 0xd96418,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.66;
    halo.scale.set(1.45, 1.45, 1);
    bg.add(fGroup, halo);

    parent.add(bg);
    gothicBraziers.push({ fGroup, fShaderMat, emberMat, haloMat, halo, phase: bPhase });
    return bg;
  }

  /** 为哥特石墩四角镶嵌错落石隅石（Quoins） */
  function addQuoinStones(parent, cx, yStart, yEnd, cz, halfW, halfD, tiers = 6) {
    const stepH = (yEnd - yStart) / Math.max(1, tiers);
    for (let t = 0; t < tiers; t++) {
      const ty = yStart + (t + 0.5) * stepH;
      const longOnX = t % 2 === 0;
      const qw = longOnX ? 0.32 : 0.19;
      const qd = longOnX ? 0.19 : 0.32;
      const qGeo = tracker.geo(new THREE.BoxGeometry(qw, stepH * 0.86, qd));
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const q = new THREE.Mesh(qGeo, t % 2 === 0 ? stoneQuoinMat : stoneFrostMat);
          q.position.set(
            cx + sx * (halfW - qw * 0.5 + 0.04),
            ty,
            cz + sz * (halfD - qd * 0.5 + 0.04)
          );
          q.castShadow = true;
          q.receiveShadow = true;
          parent.add(q);
        }
      }
    }
  }

  /** 构造破损哥特石拱券残段（由真实楔形拱石 voussoirs 组成，顶部呈现不对称断齿与冰挂） */
  function buildBrokenStoneArchStub(parent, {
    x = 0,
    y = 0,
    z = 0,
    span = 2.6,
    rise = 1.6,
    depth = 0.52,
    side = 1, // +1 向右起拱，-1 向左起拱
    fillFraction = 0.62, // 0..1 破损保留比例
    segments = 7,
    withIcicles = true,
  } = {}) {
    const ag = new THREE.Group();
    ag.position.set(x, y, z);
    const totalSegs = Math.max(3, segments);
    const activeSegs = Math.max(2, Math.round(totalSegs * Math.max(0.25, Math.min(1.0, fillFraction))));
    const halfSpan = span * 0.5;

    for (let i = 0; i < activeSegs; i++) {
      const t0 = i / totalSegs;
      const t1 = (i + 1) / totalSegs;
      const tm = (t0 + t1) * 0.5;
      // 哥特尖拱参数曲线（底端垂直起券，向尖顶收拢）
      const px = side * (1.0 - Math.cos(tm * Math.PI * 0.5)) * halfSpan;
      const py = Math.sin(tm * Math.PI * 0.5) * rise;
      const dx = side * Math.sin(tm * Math.PI * 0.5) * halfSpan;
      const dy = Math.cos(tm * Math.PI * 0.5) * rise;
      const angle = Math.atan2(dy, dx);

      const isEndRubble = i === activeSegs - 1 && fillFraction < 0.98;
      const vw = (halfSpan / totalSegs) * (isEndRubble ? 1.15 : 1.45);
      const vh = isEndRubble ? 0.30 : (0.38 + (i % 2) * 0.05);
      const vd = depth * (isEndRubble ? 0.82 : (i % 2 === 0 ? 1.04 : 0.96));
      const voussoir = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(vw, vh, vd)),
        i % 2 === 0 ? stoneQuoinMat : stoneFrostMat
      );
      voussoir.position.set(px, py, 0);
      voussoir.rotation.z = angle + (isEndRubble ? -side * 0.14 : 0);
      voussoir.castShadow = true;
      voussoir.receiveShadow = true;
      ag.add(voussoir);

      // 拱石内缘冰凌挂坠
      if (withIcicles && i >= 1 && i % 2 === 1) {
        const icLen = 0.34 + (i % 3) * 0.14;
        const ic = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, icLen, 5)), sharpIceMat);
        ic.rotation.x = Math.PI;
        ic.position.set(px, py - vh * 0.55 - icLen * 0.45, (i % 4 === 1 ? 0.12 : -0.12));
        ag.add(ic);
      }
    }
    parent.add(ag);
    return ag;
  }

  /** 构造冰岛式晶莹切面冰拱桥（双曲线 ExtrudeGeometry 切面冰肋 + 透射蓝冰楔块 + 雪檐 + 垂挂冰柱群） */
  function buildIceCrystalArch(parent, {
    x = 0,
    y = 0,
    z = 0,
    span = 6.2,
    height = 6.8,
    thickness = 1.25,
    depth = 1.65,
    rotY = 0,
    seed = 77,
  } = {}) {
    const ag = new THREE.Group();
    ag.position.set(x, y, z);
    ag.rotation.y = rotY;
    const localRng = makeRng(seed);

    const halfW = span * 0.5;
    const innerHalfW = Math.max(0.8, halfW - thickness * 0.92);
    const innerH = Math.max(1.5, height - thickness * 1.15);

    // P1-2：高细分平滑自然冰拱轮廓（outerSteps = 28, innerSteps = 24，消除折线生硬拐角）
    const shape = new THREE.Shape();
    const outerSteps = 28;
    shape.moveTo(-halfW - 0.55, -0.4);
    for (let i = 0; i <= outerSteps; i++) {
      const t = i / outerSteps;
      const ang = Math.PI * (1.0 - t);
      const crownSmooth = Math.sin(ang);
      const jag = 1.0 + (Math.sin(t * Math.PI * 5.0 + seed) * 0.032 + Math.cos(t * Math.PI * 9.0 + seed * 0.7) * 0.016) * crownSmooth;
      const ox = Math.cos(ang) * halfW * jag;
      const oy = Math.pow(Math.max(0, crownSmooth), 0.78) * height * jag + Math.exp(-Math.pow((t - 0.5) / 0.11, 2)) * 0.26;
      shape.lineTo(ox, oy);
    }
    shape.lineTo(halfW + 0.55, -0.4);
    shape.lineTo(innerHalfW + 0.15, -0.4);

    // 内冰拱平滑尖券切面
    const innerSteps = 24;
    for (let i = 0; i <= innerSteps; i++) {
      const t = i / innerSteps;
      const ang = t * Math.PI;
      const ix = Math.cos(ang) * innerHalfW;
      const iy = Math.pow(Math.max(0, Math.sin(ang)), 0.85) * innerH;
      shape.lineTo(ix, iy);
    }
    shape.lineTo(-innerHalfW - 0.15, -0.4);
    shape.closePath();

    const archGeo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.22,
      bevelThickness: 0.26,
    }));
    archGeo.translate(0, 0, -depth * 0.5);
    archGeo.computeVertexNormals();

    const mainArch = new THREE.Mesh(archGeo, crystalIceArchMat);
    mainArch.castShadow = true;
    mainArch.receiveShadow = true;
    ag.add(mainArch);

    // 拱脚两侧阶梯玄岩-蓝冰层理基座 + 切面结晶冰柱群
    for (const side of [-1, 1]) {
      const buttressGeo = createStratifiedPrismGeo(THREE, tracker, thickness * 0.62, thickness * 1.15, height * 0.56, 6, seed + (side > 0 ? 19 : 7));
      const buttress = new THREE.Mesh(buttressGeo, cliffBasaltMat);
      buttress.position.set(side * (halfW + 0.25), height * 0.26, 0);
      buttress.receiveShadow = true;
      ag.add(buttress);

      // 拱脚斜刺晶莹六棱冰柱丛
      for (let c = 0; c < 3; c++) {
        const spH = 2.0 + localRng() * 2.4;
        const spR = 0.26 + localRng() * 0.22;
        const spire = new THREE.Mesh(createCrystalSpireGeo(THREE, tracker, spR, spH, seed + c * 13 + side * 5), crystalIceArchMat);
        spire.position.set(
          side * (halfW - 0.2 + (c - 1) * 0.52),
          -0.1,
          (localRng() - 0.5) * depth * 0.95
        );
        spire.rotation.set((localRng() - 0.5) * 0.24, localRng() * Math.PI, side * (-0.18 - c * 0.08));
        ag.add(spire);
      }
    }

    // P1-2：风积雪冠严格限制于平缓拱顶（|frac| <= 0.35，彻底消除陡侧“贴膏药”雪块！）
    const crownFracs = [-0.28, 0.0, 0.28];
    for (let ci = 0; ci < crownFracs.length; ci++) {
      const frac = crownFracs[ci];
      const ang = Math.PI * 0.5 - frac * Math.PI * 0.42;
      const rx = Math.cos(ang) * (halfW * 0.94);
      const ry = Math.pow(Math.max(0, Math.sin(ang)), 0.78) * height;
      const crest = new THREE.Mesh(
        createSnowCorniceGeo(THREE, tracker, ci === 1 ? 0.92 : 0.68, depth * 0.62, 0.26, seed + ci * 17),
        snowMat
      );
      crest.position.set(rx, ry + (ci === 1 ? 0.14 : 0.04), 0);
      crest.rotation.z = -frac * 0.24;
      ag.add(crest);
    }

    // 内拱悬垂冰钟乳柱（透光冰凌帘）
    for (let k = -2; k <= 2; k++) {
      const frac = k / 3.5;
      const ang = Math.PI * 0.5 - frac * Math.PI * 0.42;
      const icLen = 0.95 + (2 - Math.abs(k)) * 0.32 + localRng() * 0.35;
      const ic = new THREE.Mesh(createCrystalSpireGeo(THREE, tracker, 0.13 + localRng() * 0.06, icLen, seed + 40 + k), sharpIceMat);
      ic.rotation.x = Math.PI;
      ic.position.set(
        Math.cos(ang) * (innerHalfW * 0.92),
        Math.pow(Math.max(0, Math.sin(ang)), 0.85) * innerH + 0.08,
        (localRng() - 0.5) * depth * 0.65
      );
      ag.add(ic);
    }

    parent.add(ag);
    return ag;
  }

  /** 构造多层交错棱柱层理冰岩峭壁山体（彻底取代单一圆锥/圆柱崖峰） */
  function buildStratifiedGlacierCliff(parent, { cx, ch, cz, rt, rb, seed }) {
    const cg = new THREE.Group();
    cg.position.set(cx, -0.8, cz);
    const localRng = makeRng(seed);

    // 1. 中央主层理蓝白冰川巨柱
    const mainPrism = new THREE.Mesh(
      createStratifiedPrismGeo(THREE, tracker, rt * 0.95, rb * 0.96, ch, 7, seed),
      cliffIceMat
    );
    mainPrism.position.set(0, ch * 0.48, 0);
    mainPrism.receiveShadow = true;
    cg.add(mainPrism);

    // 2. 交错叠砌的 4 座次级玄武岩与蓝冰层理棱柱台（形成真冰岛地质阶梯绝壁！）
    const tierOffsets = [
      { ox: -rb * 0.58, oz: rb * 0.22, hFrac: 0.74, rMul: 0.56, basalt: true },
      { ox: rb * 0.62, oz: rb * 0.16, hFrac: 0.68, rMul: 0.54, basalt: true },
      { ox: -rb * 0.28, oz: rb * 0.56, hFrac: 0.46, rMul: 0.48, basalt: false },
      { ox: rb * 0.34, oz: -rb * 0.32, hFrac: 0.84, rMul: 0.52, basalt: false },
    ];
    tierOffsets.forEach((to, ti) => {
      const subH = ch * (to.hFrac + (localRng() - 0.5) * 0.08);
      const subR = rb * to.rMul;
      const subGeo = createStratifiedPrismGeo(THREE, tracker, subR * 0.58, subR, subH, ti % 2 === 0 ? 6 : 8, seed + (ti + 1) * 31);
      const subMesh = new THREE.Mesh(subGeo, to.basalt ? cliffBasaltMat : cliffIceMat);
      subMesh.position.set(to.ox, subH * 0.46, to.oz);
      subMesh.rotation.y = localRng() * Math.PI;
      subMesh.receiveShadow = true;
      cg.add(subMesh);

      // 每层断台顶部覆风蚀雪檐（收束半径严格坐落在实心棱柱顶面内，严禁薄雪檐探出崖壁悬空！）
      const shelfSnow = new THREE.Mesh(
        createSnowCorniceGeo(THREE, tracker, subR * 0.52, subR * 0.44, 0.38 + localRng() * 0.22, seed + ti * 17),
        snowMat
      );
      shelfSnow.position.set(to.ox, subH * 0.93, to.oz);
      cg.add(shelfSnow);
    });

    // 3. 嵌入崖腹的晶莹斜切蓝冰晶肋与垂挂冰柱群（挂载 texLib?.iceCrystal 透射高光！）
    for (let k = 0; k < 3; k++) {
      const shardH = ch * (0.28 + localRng() * 0.22);
      const shardR = rb * (0.14 + localRng() * 0.08);
      const shard = new THREE.Mesh(
        createCrystalSpireGeo(THREE, tracker, shardR, shardH, seed + 80 + k * 7),
        crystalIceArchMat
      );
      const sx = (k - 1) * rb * 0.44;
      const sz = rb * (0.48 + localRng() * 0.24);
      shard.position.set(sx, ch * (0.04 + (k % 2) * 0.14), sz);
      shard.rotation.set(0.14 + localRng() * 0.14, localRng() * Math.PI, (k - 1) * -0.18);
      cg.add(shard);
    }

    // 4. 崖顶自然风蚀雪冠层（严守实心岩顶轮廓不悬空外探）+ 崖脚碎岩雪坡裙
    const topCornice = new THREE.Mesh(
      createSnowCorniceGeo(THREE, tracker, rt * 0.90, rt * 0.76, ch * 0.075, seed + 201),
      snowMat
    );
    topCornice.position.set(0, ch * 0.95, 0);
    cg.add(topCornice);

    const talusGeo = createSnowCorniceGeo(THREE, tracker, rb * 0.92, rb * 0.68, 1.35, seed + 307);
    const talus = new THREE.Mesh(talusGeo, snowMat);
    talus.position.set(0, 0.52, rb * 0.55);
    cg.add(talus);

    parent.add(cg);
    return cg;
  }

  /* ==========================================================================
   * 阶段 1 · 精制：冻土战道、冰隙峡涧、悬链铁桥与三层千仞冰川断崖
   * ========================================================================== */

  // 1.1 左右两段主舞台冻土碎冰战道（中间 x = -2.6..3.4 留出险峻深邃的冰隙峡涧！）
  const leftRoad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.4, 1.4, 10.6)), roadMat);
  leftRoad.position.set(-14.8, -0.7, -0.4);
  leftRoad.receiveShadow = true;
  const rightRoad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(23.6, 1.4, 10.6)), roadMat);
  rightRoad.position.set(15.2, -0.7, -0.4);
  rightRoad.receiveShadow = true;
  group.add(leftRoad, rightRoad);

  // P0-1：极寒干冰护盾（不可见哑光拦截节点 + 无砖缝无雨滴涟漪的冻道柔霜覆层，彻底禁用引擎自动雨地涟漪通道！）
  const dryIceShield = new THREE.Object3D();
  dryIceShield.name = 'ice_canyon_dry_ice_wet_shield';
  dryIceShield.visible = false;
  dryIceShield.userData.isWetGroundOverlay = true;
  dryIceShield.userData.isWetGroundSheenOverlay = true;
  dryIceShield.userData.isDryIceShield = true;
  dryIceShield.userData.disableRainRipples = true;
  dryIceShield.userData.update = () => {};
  group.add(dryIceShield);

  const glacialSheenMat = createGlacialIceSheenOverlayShader(THREE, tracker);
  const glacialSheenGroup = new THREE.Group();
  glacialSheenGroup.name = 'ice_canyon_glacial_ice_sheen_overlay';
  glacialSheenGroup.userData.isWetGroundOverlay = true;
  glacialSheenGroup.userData.isWetGroundSheenOverlay = true;
  glacialSheenGroup.userData.disableRainRipples = true;
  glacialSheenGroup.userData.update = (elapsed, env) => {
    const e = env || {};
    glacialSheenMat.uniforms.uTime.value = typeof elapsed === 'number' ? elapsed : 0;
    glacialSheenMat.uniforms.uSun.value = typeof e.sunFactor === 'number' ? e.sunFactor : 0.65;
    glacialSheenMat.uniforms.uDusk.value = typeof e.duskFactor === 'number' ? e.duskFactor : 0.0;
    glacialSheenMat.uniforms.uNight.value = typeof e.nightFactor === 'number' ? e.nightFactor : 0.0;
  };
  [
    { x: -11.6, z: -0.05, w: 17.6, d: 6.2 },
    { x: 12.1,  z: -0.05, w: 16.4, d: 6.2 },
  ].forEach((sp, idx) => {
    const sGeo = tracker.geo(new THREE.PlaneGeometry(sp.w, sp.d));
    sGeo.rotateX(-Math.PI * 0.5);
    const sMesh = new THREE.Mesh(sGeo, glacialSheenMat);
    sMesh.name = `glacial_ice_sheen_${idx}`;
    sMesh.position.set(sp.x, 0.014, sp.z);
    sMesh.renderOrder = 1;
    sMesh.userData.isWetGroundOverlay = true;
    sMesh.userData.isWetGroundSheenOverlay = true;
    glacialSheenGroup.add(sMesh);
  });
  group.add(glacialSheenGroup);

  // 战道后方覆雪高坡与峡谷底盘（z = -5.6..-16，挂载雪地 PBR 法线与微晶粗糙度）
  const backSnowShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 1.6, 12)), snowShelfMat);
  backSnowShelf.position.set(0, -0.55, -10.8);
  backSnowShelf.receiveShadow = true;
  group.add(backSnowShelf);

  // 1.2 中央深邃冰隙峡涧（x = -2.6..3.4，多层交错层理冰岩绝壁 + 晶莹冰柱与冰下拱肋）
  const chasmObstacles = [];
  for (const side of [-1, 1]) {
    const baseX = side < 0 ? -3.25 : 4.05;
    for (let s = 0; s < 5; s++) {
      const sz = -4.6 + s * 2.25;
      const wx = baseX + (s % 2) * side * 0.22;
      const tierGeo = createStratifiedPrismGeo(THREE, tracker, 1.05, 1.38, 7.6, 6, 820 + (side > 0 ? 50 : 0) + s * 11);
      const wallSeg = new THREE.Mesh(tierGeo, s % 2 === 0 ? cliffIceMat : cliffBasaltMat);
      wallSeg.position.set(wx, -3.75, sz);
      wallSeg.rotation.z = -side * 0.07;
      wallSeg.receiveShadow = true;
      group.add(wallSeg);
      chasmObstacles.push({ x: wx, z: sz, r: 1.15, kind: 0 });
    }
    // 裂谷壁面斜嵌晶莹冰晶棱板
    for (let k = 0; k < 3; k++) {
      const vein = new THREE.Mesh(
        createCrystalSpireGeo(THREE, tracker, 0.28, 3.6, 910 + k * 9 + side * 3),
        crystalIceArchMat
      );
      vein.position.set(baseX - side * 0.65, -4.4 + k * 0.5, -2.6 + k * 2.4);
      vein.rotation.z = -side * 0.34;
      group.add(vein);
    }
  }

  // 桥下裂谷深处天然冻结的晶莹冰肋拱（横跨峡涧下方，映衬蓝冰透射质感）
  buildIceCrystalArch(group, {
    x: 0.4,
    y: -4.2,
    z: -1.8,
    span: 6.4,
    height: 3.45,
    thickness: 0.72,
    depth: 1.15,
    rotY: 0.06,
    seed: 194,
  });

  // 冰隙崖壁垂挂锋利切面冰柱群
  for (let i = 0; i < 20; i++) {
    const side = i < 10 ? -2.42 : 3.22;
    const zPos = -4.2 + (i % 10) * 0.94;
    const icLen = 0.95 + rng() * 1.45;
    const ic = new THREE.Mesh(createCrystalSpireGeo(THREE, tracker, 0.13 + rng() * 0.09, icLen, 300 + i), sharpIceMat);
    ic.position.set(side + (rng() - 0.5) * 0.24, -0.35 - rng() * 0.42, zPos);
    ic.rotation.x = Math.PI;
    group.add(ic);
  }

  // 追加风崖阶基双石碑涉水承重墩障碍，使寒溪水面与两座直抵峡底的冰岩基墩产生真实接触浪花与 AO
  chasmObstacles.push(
    { x: -1.95, z: -2.85, r: 1.05, kind: 0 },
    { x: 2.35, z: -2.85, r: 1.05, kind: 0 }
  );

  // 冰隙底部深渊寒溪（接入新版 3A 水面引擎 · glacial 冰川预设 + abyss 深渊岩床 + 双岸接触浪花与烽火/极光倒影）
  const chasmWater = H.createWaterPlane(tracker, {
    width: 7.2,
    depth: 13.5,
    preset: 'glacial',
    bedStyle: 'abyss',
    banks: { left: true, right: true, near: false, far: false },
    flowDir: [0, 1],
    flowSpeed: 0.55,
    maxDepth: 3.2,
    fadeZ: [-7.3, -5.0, 4.2, 6.1],
    obstacles: chasmObstacles,
    lanterns: [
      { x: -2.95, y: 2.2, z: -2.2, color: 0xff8c38, intensity: 0.42 },
      { x: 3.75, y: 2.2, z: -2.2, color: 0xff8c38, intensity: 0.42 },
      { x: -6.8, y: 3.6, z: -2.45, color: 0xff7a2f, intensity: 0.30 },
      { x: 7.4, y: 3.6, z: -2.45, color: 0xff7a2f, intensity: 0.30 },
      { x: 0.4, y: 2.6, z: -2.8, color: 0x38bdf8, intensity: 0.24 },
    ],
  });
  chasmWater.mesh.name = 'ice_canyon_chasm_glacial_water';
  chasmWater.mesh.position.set(0.4, -5.2, -0.6);
  group.add(chasmWater.mesh);

  // 1.3 古老哥特残桥与悬链铁桥栈道（破损石拱券 + 石隅石桥墩 + 锻铁火盆，南侧低矮零挡镜！）
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0.4, 0.0, 0.15);
  group.add(bridgeGroup);

  const bridgeDeckGroup = new THREE.Group();
  bridgeGroup.add(bridgeDeckGroup);

  // 桥下双侧古老哥特破损石拱券（自东西裂谷岩壁向上起券并残缺断裂，展现岁月苍凉！）
  for (const bz of [-1.95, 1.85]) {
    buildBrokenStoneArchStub(bridgeGroup, {
      x: -3.28,
      y: -2.45,
      z: bz,
      span: 6.4,
      rise: 2.25,
      depth: 0.54,
      side: 1,
      fillFraction: bz < 0 ? 0.68 : 0.56,
      segments: 8,
      withIcicles: true,
    });
    buildBrokenStoneArchStub(bridgeGroup, {
      x: 3.28,
      y: -2.45,
      z: bz,
      span: 6.4,
      rise: 2.25,
      depth: 0.54,
      side: -1,
      fillFraction: bz < 0 ? 0.62 : 0.72,
      segments: 8,
      withIcicles: true,
    });
  }

  // 两根厚重纵向主承重木梁 + 锻铁加固铆带
  const beamGeo = tracker.geo(new THREE.BoxGeometry(6.8, 0.26, 0.34));
  for (const bz of [-2.05, 2.05]) {
    const beam = new THREE.Mesh(beamGeo, timberDarkMat);
    beam.position.set(0, -0.18, bz);
    beam.castShadow = true;
    bridgeDeckGroup.add(beam);
  }

  // 15 块精细倒角覆雪厚木桥板 + 锻铁铆接压条与螺栓钉 + 柔边有机积雪团（告别素方盒桥板与方盒雪块！）
  const plankGeo = tracker.geo(new THREE.BoxGeometry(0.41, 0.12, 4.72));
  const plankRivetPlateGeo = tracker.geo(new THREE.BoxGeometry(0.30, 0.018, 0.10));
  const plankBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.024, 6));
  const bridgeSideSnowGeoA = createSoftSnowCapGeo(THREE, tracker, 0.44, 1.05, 0.065, 341);
  const bridgeSideSnowGeoB = createSoftSnowCapGeo(THREE, tracker, 0.42, 0.96, 0.058, 353);
  for (let i = 0; i < 15; i++) {
    const px = -3.22 + i * 0.46;
    const sag = -Math.sin(((i + 0.5) / 15) * Math.PI) * 0.07;
    const plank = new THREE.Mesh(plankGeo, i % 3 === 0 ? timberSnowMat : timberDarkMat);
    plank.position.set(px, -0.05 + sag, 0);
    plank.rotation.y = (rng() - 0.5) * 0.022;
    plank.receiveShadow = true;
    plank.castShadow = true;
    bridgeDeckGroup.add(plank);

    // 两侧主梁上方锻铁铆接压板与双螺栓（紧扣桥板边缘零浮空）
    for (const bz of [-2.05, 2.05]) {
      const rp = new THREE.Mesh(plankRivetPlateGeo, ironMat);
      rp.position.set(px, 0.014 + sag, bz);
      const b1 = new THREE.Mesh(plankBoltGeo, bronzeMat);
      b1.position.set(px - 0.09, 0.026 + sag, bz);
      const b2 = new THREE.Mesh(plankBoltGeo, bronzeMat);
      b2.position.set(px + 0.09, 0.026 + sag, bz);
      bridgeDeckGroup.add(rp, b1, b2);
    }

    if (i % 2 === 0) {
      const sp = new THREE.Mesh(i % 4 === 0 ? bridgeSideSnowGeoA : bridgeSideSnowGeoB, snowMat);
      sp.position.set(px, 0.018 + sag, (i % 4 === 0 ? -1.62 : 1.62));
      bridgeDeckGroup.add(sp);
    }
  }

  // 桥头 6 座写实哥特石砌桥墩（倒角石基 + 分水尖棱墩首 + 交错石隅石 + 锻铁链柱 + 北侧外墩铁艺火盆）
  const bridgeChains = [];
  const postPositions = [
    [-3.35, -2.35, 1.55, true],
    [-1.75, -2.35, 1.48, false],
    [1.35, -2.35, 1.48, false],
    [3.35, -2.35, 1.55, true],
    [-3.35, 2.35, 0.88, false],
    [3.35, 2.35, 0.88, false],
  ];
  for (const [px, pz, ph, hasBrazier] of postPositions) {
    // 多阶倒角哥特石墩基座（深扎入冰隙绝壁）
    const pierFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 1.65, 0.96)), stoneFrostMat);
    pierFoot.position.set(px, -0.95, pz);
    pierFoot.receiveShadow = true;
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 1.15, 0.76)), stoneFrostMat);
    pier.position.set(px, -0.38, pz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    // 三角切角分水尖棱（哥特古桥经典结构，朝向峡涧一侧）
    const cutwater = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.44, 1.45, 3)), stoneQuoinMat);
    cutwater.position.set(px + (px < 0 ? 0.34 : -0.34), -0.68, pz);
    cutwater.rotation.y = px < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    // 墩身四角交错石隅石
    addQuoinStones(bridgeGroup, px, -0.92, 0.14, pz, 0.38, 0.38, 4);

    // 倒角檐石盖板 + 覆霜哥特石柱/重木链柱
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.12, 0.88)), stoneQuoinMat);
    plinthCap.position.set(px, 0.22, pz);
    const post = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.34, ph, 0.34)),
      pz < 0 ? stoneFrostMat : timberDarkMat
    );
    post.position.set(px, ph * 0.5, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    if (pz < 0) {
      addQuoinStones(bridgeGroup, px, 0.26, ph - 0.08, pz, 0.17, 0.17, 4);
    }

    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.12, 0.46)), stoneQuoinMat);
    cap.position.set(px, ph + 0.05, pz);
    const ironBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.08, 0.40)), ironMat);
    ironBand.position.set(px, ph * 0.76, pz);
    const snowCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.07, 0.40)), snowMat);
    snowCap.position.set(px, ph + 0.14, pz);
    bridgeGroup.add(pierFoot, pier, cutwater, plinthCap, post, cap, ironBand, snowCap);

    // 北侧外桥墩顶加装写实哥特铁艺火盆（照亮破损残桥）
    if (hasBrazier) {
      buildGothicIronBrazier(bridgeGroup, px, ph + 0.12, pz, { scale: 0.92 });
    } else if (pz < 0) {
      // 北侧内桥墩顶起残破石拱肩齿 + 锻铁尖顶
      const finial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.36, 4)), ironMat);
      finial.rotation.y = Math.PI * 0.25;
      finial.position.set(px, ph + 0.34, pz);
      bridgeGroup.add(finial);
    }
  }

  // P1-3：连续悬链线紧扣锻铁链 + 石柱嵌入式铁环扣锚件（铸铁法兰板+四角锚栓+销轴+咬合锚环，严丝合缝接驳石柱表面！）
  const chainFrostIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    normalMap: ironNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: ironRough,
    color: 0x3b4d66,
    roughness: 0.34,
    metalness: 0.84,
  }));
  const ovalLinkGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.021, 8, 14));
  ovalLinkGeo.scale(1.30, 0.68, 1.0); // 外长 0.219m，内孔 0.135m，间距 <= 0.105m 时环环紧密实扣！
  const boltPlateGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.25, 0.25)); // 一半深嵌石柱内部防缝隙
  const anchorBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.045, 6));
  anchorBoltGeo.rotateZ(Math.PI * 0.5);
  const anchorShankGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.095, 8));
  anchorShankGeo.rotateZ(Math.PI * 0.5);
  const eyeBoltRingGeo = tracker.geo(new THREE.TorusGeometry(0.064, 0.020, 8, 16));

  const chainRows = [
    { x0: -3.18, x1: -1.92, z: -2.35, topY: 1.18, sag: 0.22 },
    { x0: 1.52,  x1: 3.18,  z: -2.35, topY: 1.18, sag: 0.26 },
    { x0: -3.18, x1: 3.18,  z: 2.35,  topY: 0.67, sag: 0.34 },
  ];
  const xAxis = new THREE.Vector3(1, 0, 0);
  const tmpTan = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpRoll = new THREE.Quaternion();
  const linkObj = new THREE.Object3D();

  chainRows.forEach((row, ri) => {
    const anchorG = new THREE.Group();
    anchorG.name = `bridge_chain_anchors_${ri}`;
    // 两端嵌入式铸铁锚板 + 4 颗铆钉螺栓 + 水平穿心销轴 + 咬合锚环扣（深度嵌入石柱内表，严丝合缝零缝隙！）
    for (const endX of [row.x0, row.x1]) {
      const dirIn = endX === row.x0 ? 1 : -1;
      const plate = new THREE.Mesh(boltPlateGeo, ironMat);
      plate.position.set(endX - dirIn * 0.015, row.topY, row.z);
      anchorG.add(plate);

      for (const by of [-0.075, 0.075]) {
        for (const bz of [-0.075, 0.075]) {
          const bolt = new THREE.Mesh(anchorBoltGeo, bronzeMat);
          bolt.position.set(endX + dirIn * 0.032, row.topY + by, row.z + bz);
          anchorG.add(bolt);
        }
      }

      const shank = new THREE.Mesh(anchorShankGeo, ironMat);
      shank.position.set(endX + dirIn * 0.030, row.topY, row.z);
      const collarRing = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.034, 0.012, 6, 12)),
        ironMat
      );
      collarRing.rotation.y = Math.PI * 0.5;
      collarRing.position.set(endX + dirIn * 0.042, row.topY, row.z);

      // 水平咬合锻铁锚环扣（XY 平面展平，与首尾垂直椭圆链环 90° 实扣咬合）
      const eyeRing = new THREE.Mesh(eyeBoltRingGeo, chainFrostIronMat);
      eyeRing.position.set(endX + dirIn * 0.078, row.topY, row.z);
      anchorG.add(shank, collarRing, eyeRing);
    }
    bridgeGroup.add(anchorG);

    // 悬链线起点与终点精准扣死于两端锚环内侧咬合点（零脱节零悬空）
    const xStart = row.x0 + 0.095;
    const xEnd = row.x1 - 0.095;
    const curvePts = [];
    const sampleSteps = 16;
    const spanLen = xEnd - xStart;
    for (let s = 0; s <= sampleSteps; s++) {
      const t = s / sampleSteps;
      const cx = xStart + t * spanLen;
      const cy = -Math.sin(t * Math.PI) * row.sag;
      curvePts.push(new THREE.Vector3(cx, cy, 0));
    }
    const catenaryCurve = new THREE.CatmullRomCurve3(curvePts);
    const arcLen = catenaryCurve.getLength();
    const linkCount = Math.max(10, Math.ceil(arcLen / 0.102) + 1); // 严格 <= 0.102m 紧扣间距

    const chainG = new THREE.Group();
    chainG.position.set(0, row.topY, row.z);

    // 内部细锻铁缆芯（延伸接驳至两端锚栓销轴，任意远距无断裂）
    const cablePts = [
      new THREE.Vector3(row.x0 + 0.035, 0, 0),
      ...curvePts,
      new THREE.Vector3(row.x1 - 0.035, 0, 0),
    ];
    const cableCurve = new THREE.CatmullRomCurve3(cablePts);
    const coreCable = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(cableCurve, Math.max(20, Math.ceil(spanLen * 6)), 0.015, 6, false)),
      ironMat
    );
    chainG.add(coreCable);

    // 单次 Draw Call 的交错紧扣椭圆铁链环 InstancedMesh（首尾环呈 90° 垂直咬合进水平锚环扣）
    const linkInst = new THREE.InstancedMesh(ovalLinkGeo, chainFrostIronMat, linkCount);
    linkInst.castShadow = true;
    for (let i = 0; i < linkCount; i++) {
      const u = linkCount > 1 ? i / (linkCount - 1) : 0.5;
      const pt = catenaryCurve.getPointAt(u);
      catenaryCurve.getTangentAt(u, tmpTan).normalize();
      tmpQuat.setFromUnitVectors(xAxis, tmpTan);
      tmpRoll.setFromAxisAngle(xAxis, ((i + 1) % 2) * (Math.PI * 0.5));
      linkObj.position.copy(pt);
      linkObj.quaternion.copy(tmpQuat).multiply(tmpRoll);
      linkObj.scale.setScalar(1.0);
      linkObj.updateMatrix();
      linkInst.setMatrixAt(i, linkObj.matrix);
    }
    linkInst.instanceMatrix.needsUpdate = true;
    chainG.add(linkInst);

    bridgeGroup.add(chainG);
    bridgeChains.push({ group: chainG, baseY: row.topY, phase: ri * 1.4 });
  });

  // 1.4 冰岛式多层交错棱柱层理冰岩峭壁（P1-6：略微拓宽中央风崖 U 型天阶豁口，让冰川绝壁远景与极光天幕壮阔通透！）
  const cliffSpecs = [
    // 左侧层理断崖群
    [-21.8, 19.5, -8.5, 2.2, 5.2, 101],
    [-16.6, 23.0, -10.8, 2.5, 6.0, 102],
    [-11.8, 17.8, -11.6, 2.0, 4.7, 103],
    // 中央风崖左右护峰（充分敞开 x = -6.2..+6.6 上方天隙，让手绘冰川绝壁与极光幕帘灿烂呈现！）
    [-6.4, 24.0, -15.8, 1.9, 4.8, 105],
    [6.8, 25.0, -15.6, 2.0, 4.9, 106],
    // 右侧层理断崖群与幽深冰谷夹峙双崖
    [11.4, 20.2, -11.8, 2.1, 4.8, 107],
    [15.4, 23.6, -10.5, 2.4, 5.6, 108],
    [20.2, 22.0, -8.2, 2.3, 5.4, 109],
    [22.8, 18.0, -3.5, 1.8, 4.4, 110],
    [-22.8, 17.5, -3.6, 1.8, 4.3, 111],
  ];
  const cliffAvalancheOrigins = [];
  cliffSpecs.forEach(([cx, ch, cz, rt, rb, seed]) => {
    buildStratifiedGlacierCliff(group, { cx, ch, cz, rt, rb, seed });
    if (Math.abs(cx) < 19) {
      cliffAvalancheOrigins.push({ x: cx, y: ch * 0.86, z: cz + 1.8 });
    }
  });

  // 1.5 峡谷两侧晶莹切面天然冰拱桥 + 六棱巨型冰柱群（P1 穿模清零：双巨型冰晶拱后退至 z=-9.60/-9.50，与前景两棵覆雪寒松彻底零穿插！）
  buildIceCrystalArch(group, {
    x: -8.4,
    y: -0.2,
    z: -9.60,
    span: 6.4,
    height: 7.4,
    thickness: 1.18,
    depth: 1.55,
    rotY: 0.22,
    seed: 412,
  });
  buildIceCrystalArch(group, {
    x: 9.2,
    y: -0.2,
    z: -9.50,
    span: 6.8,
    height: 8.1,
    thickness: 1.24,
    depth: 1.65,
    rotY: -0.20,
    seed: 518,
  });

  // 峡谷崖脚与冰隙翼侧的 6 组冰岛风琴管状晶莹切面冰柱群
  const icePillarColonnades = [
    { x: -16.8, z: -6.4, count: 5, baseH: 5.4, spread: 1.8, seed: 601 },
    { x: -5.4, z: -6.2, count: 4, baseH: 4.8, spread: 1.4, seed: 602 },
    { x: 5.6, z: -6.1, count: 4, baseH: 5.2, spread: 1.5, seed: 603 },
    { x: 15.8, z: -6.2, count: 5, baseH: 5.8, spread: 1.8, seed: 604 },
    { x: -19.2, z: -2.9, count: 4, baseH: 4.2, spread: 1.3, seed: 605 },
    { x: 19.6, z: -2.8, count: 4, baseH: 4.4, spread: 1.3, seed: 606 },
  ];
  icePillarColonnades.forEach((col) => {
    const cg = new THREE.Group();
    cg.position.set(col.x, -0.15, col.z);
    const cRng = makeRng(col.seed);
    for (let i = 0; i < col.count; i++) {
      const frac = col.count > 1 ? (i / (col.count - 1) - 0.5) : 0;
      const h = col.baseH * (0.65 + (1.0 - Math.abs(frac) * 1.1) * 0.55 + cRng() * 0.22);
      const r = 0.28 + (1.0 - Math.abs(frac)) * 0.22;
      const spire = new THREE.Mesh(
        createCrystalSpireGeo(THREE, tracker, r, h, col.seed + i * 19),
        i % 2 === 0 ? crystalIceArchMat : sharpIceMat
      );
      spire.position.set(frac * col.spread * 2.0, 0, (cRng() - 0.5) * 0.95);
      spire.rotation.set((cRng() - 0.5) * 0.16, cRng() * Math.PI, frac * 0.18);
      spire.castShadow = true;
      cg.add(spire);
    }
    group.add(cg);
  });

  // 1.5b 极北背风雪坡外围点缀 2 株覆霜银白白桦（H.createStylizedTree birch，与近景覆雪寒松形成双树种极北层次；
  // 严格坐落于 U20 已验收安全雪坡带 z≈-6.10..-6.15，远离双冰拱 >= 3.4m、远离栈道 >= 3.6m、远离哨塔/拒马/晶簇零穿模！）
  const arcticBirchTrees = [];
  if (typeof H.createStylizedTree === 'function') {
    const frostTopCol = new THREE.Color(0xdeeffc);
    const frostMidCol = new THREE.Color(0xb6d2e8);
    const instColTmp = new THREE.Color();
    const birchSpecs = [
      { x: -9.15, y: 0.18, z: -6.05, scale: 0.76, seed: 311, rotY: 0.55 },
      { x: 10.65, y: 0.18, z: -6.05, scale: 0.78, seed: 419, rotY: -0.72 },
    ];
    for (let bi = 0; bi < birchSpecs.length; bi++) {
      const bs = birchSpecs[bi];
      const birch = H.createStylizedTree(tracker, {
        style: 'birch',
        scale: bs.scale,
        seed: bs.seed,
        inPlanter: false,
      });
      birch.group.name = `ice_canyon_frost_birch_${bi}`;
      birch.group.position.set(bs.x, bs.y, bs.z);
      // 极北寒带白桦挺拔收冠比例（防宽冠横扫哨塔/冰拱/寒松，凸显修长银白树干层次）
      birch.group.scale.set(0.78, 1.06, 0.78);
      birch.group.rotation.y = bs.rotY;

      // 仅对本株叶冠 InstancedMesh 独立实例色做极北覆霜微调（零触碰共享材质，保留银白桦干与清霜金冠高辨识度、严防过曝）
      birch.group.traverse((obj) => {
        if (!obj || !obj.isInstancedMesh || !obj.instanceColor) return;
        const sphAttr = obj.geometry && obj.geometry.attributes && obj.geometry.attributes.aSphericalNormal;
        const metaAttr = obj.geometry && obj.geometry.attributes && obj.geometry.attributes.aLeafMeta;
        for (let ii = 0; ii < obj.count; ii++) {
          obj.getColorAt(ii, instColTmp);
          const ny = sphAttr ? sphAttr.getY(ii) : 0.35;
          const hFrac = metaAttr ? metaAttr.getW(ii) : 0.5;
          const frostMix = Math.max(0.18, Math.min(0.56, 0.20 + Math.max(0, ny) * 0.28 + hFrac * 0.14));
          instColTmp.lerp(ny > 0.20 ? frostTopCol : frostMidCol, frostMix);
          obj.setColorAt(ii, instColTmp);
        }
        obj.instanceColor.needsUpdate = true;
      });

      // 树干根颈柔边积雪裙稳贴 backSnowShelf (y=0.25)，彻底零悬空
      const rootSnow = new THREE.Mesh(
        createSoftSnowCapGeo(THREE, tracker, 1.05 * bs.scale, 0.96 * bs.scale, 0.12, bs.seed + 37),
        snowMat
      );
      rootSnow.position.set(0, 0.06, 0);
      rootSnow.receiveShadow = true;
      birch.group.add(rootSnow);

      group.add(birch.group);
      arcticBirchTrees.push(birch);
    }
  }

  // 远景群山褶皱剪影（z = -27..-34；保持 CylinderGeometry 类型确保与 far.js 远景弧幕零穿模协同）
  const farPeakSpecs = [
    [-32, 28, -28, 11],
    [-22, 33, -31, 13],
    [-11, 29, -29, 12],
    [0, 35, -34, 14],
    [12, 31, -30, 12],
    [23, 34, -32, 13],
    [33, 27, -27, 11],
  ];
  farPeakSpecs.forEach(([fx, fh, fz, fr], idx) => {
    const geo = createFacetedCliffGeo(THREE, tracker, fr * 0.16, fr, fh, 500 + idx);
    const m = new THREE.Mesh(geo, farPeakMat);
    m.position.set(fx, fh * 0.42 - 2.0, fz);
    group.add(m);
  });

  // P0-4：前景基础覆雪寒岩带统一编入 fgDriftGroup（带 isBaseFgDrift 标记，便于 near.js 100% 可逆接管避免双层穿叠）
  const fgDriftGroup = new THREE.Group();
  fgDriftGroup.name = 'ice_canyon_base_fg_drifts';
  fgDriftGroup.userData.isBaseFgDrift = true;
  const fgRockSpots = [
    [-16.2, 3.35, 1.35, 0.36, 701],
    [-10.8, 3.45, 1.15, 0.32, 702],
    [-5.8,  3.38, 1.05, 0.32, 703],
    [6.2,   3.42, 1.20, 0.34, 704],
    [11.8,  3.38, 1.28, 0.34, 705],
    [16.5,  3.32, 1.38, 0.36, 706],
  ];
  const baseBoulderGeo = tracker.geo(new THREE.IcosahedronGeometry(0.62, 2));
  for (const [dx, dz, sx, sy, sd] of fgRockSpots) {
    const boulder = new THREE.Mesh(baseBoulderGeo, stoneFrostMat);
    boulder.scale.set(sx * 1.1, sy * 1.1, 0.78);
    boulder.position.set(dx, sy * 0.25, dz);
    boulder.rotation.y = sd * 0.7;
    const snowCap = new THREE.Mesh(baseBoulderGeo, snowMat);
    snowCap.scale.set(sx * 1.04, sy * 0.72, 0.72);
    snowCap.position.set(dx, sy * 0.48, dz - 0.03);
    snowCap.rotation.y = sd * 0.7 + 0.4;
    // 多面晶簇冰棱群（3 根交错切割冰晶簇取代孤立低模单锥）
    const sgn = sd % 2 === 0 ? 1 : -1;
    const baseCx = dx + sgn * 0.40;
    const baseCz = dz - 0.08;
    for (let k = 0; k < 3; k++) {
      const kh = sy * (k === 0 ? 1.38 : (k === 1 ? 0.96 : 0.72));
      const kr = k === 0 ? 0.13 : (k === 1 ? 0.095 : 0.078);
      const chip = new THREE.Mesh(
        createCrystalSpireGeo(THREE, tracker, kr, kh, sd + 5 + k * 13),
        k % 2 === 0 ? crystalIceArchMat : sharpIceMat
      );
      chip.position.set(baseCx + (k - 1) * 0.11, 0.02, baseCz + (k === 1 ? 0.08 : -0.04));
      chip.rotation.set((k - 1) * 0.16, sd + k * 1.1, sgn * (-0.22 - k * 0.12));
      fgDriftGroup.add(chip);
    }
    fgDriftGroup.add(boulder, snowCap);
  }
  group.add(fgDriftGroup);

  /* ==========================================================================
   * 三大权威出口建筑地标（与 positionOverrides 精准呼应）
   * ========================================================================== */

  // 左出口地标：北风堡防线哥特破损石拱哨卡、石隅石门墩与温暖防风铁灯笼（x = -17.6, z = 0.6）
  const leftGate = new THREE.Group();
  leftGate.position.set(-18.0, 0, -0.4);
  for (const gz of [-1.72, 1.92]) {
    const pierBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.55, 1.18)), stoneQuoinMat);
    pierBase.position.set(0, 0.27, gz);
    const pierBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 4.15, 0.92)), stoneFrostMat);
    pierBody.position.set(0, 2.25, gz);
    pierBody.castShadow = true;
    pierBody.receiveShadow = true;
    addQuoinStones(leftGate, 0, 0.55, 4.25, gz, 0.46, 0.46, 7);
    const pierCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.20, 1.08)), stoneQuoinMat);
    pierCap.position.set(0, 4.38, gz);
    const snowHat = new THREE.Mesh(createSnowCorniceGeo(THREE, tracker, 0.58, 0.58, 0.22, gz > 0 ? 81 : 82), snowMat);
    snowHat.position.set(0, 4.56, gz);
    leftGate.add(pierBase, pierBody, pierCap, snowHat);
  }
  // 门楣上方破损哥特石拱券残翼（左右对起断券，中间露出风雪天空）
  const leftGateArch = new THREE.Group();
  leftGateArch.position.set(0, 3.85, 0.1);
  leftGateArch.rotation.y = Math.PI * 0.5;
  buildBrokenStoneArchStub(leftGateArch, { x: -1.62, y: 0, z: 0, span: 3.24, rise: 1.48, depth: 0.64, side: 1, fillFraction: 0.72, segments: 6 });
  buildBrokenStoneArchStub(leftGateArch, { x: 1.62, y: 0, z: 0, span: 3.24, rise: 1.48, depth: 0.64, side: -1, fillFraction: 0.64, segments: 6 });
  leftGate.add(leftGateArch);
  // P0-2：壁挂铁艺火盆背板稳贴北石墩东立面 (+0.48)，火盆与火焰彻底前移脱离石柱与尖拱
  buildGothicIronBrazier(leftGate, 0.94, 2.85, -1.72, { wallBracketDir: 1, scale: 0.88 });
  // 覆雪厚重石阶退路（米制 UV 映射强化单砖明暗与深缝微凹凸颗粒）
  const leftGateStepGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(0.68, 0.22, 3.1)), 0.68, 0.22, 3.1, 1.35, 1.0);
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(leftGateStepGeo, stairStepStoneMat);
    step.position.set(-0.55 - s * 0.55, 0.1 + s * 0.16, 0.2);
    step.receiveShadow = true;
    leftGate.add(step);
  }
  group.add(leftGate);

  // 左侧哨卡暖光灯笼（呼应北风堡炉火酒馆）
  const leftLamp = H.createWroughtIronLamp(tracker, {
    height: 3.4,
    doubleHead: false,
    color: 0xffb36c,
    withLight: true,
  });
  leftLamp.group.position.set(-16.2, 0, -2.1);
  leftLamp.setForcedOn(true);
  const leftLampGlassMats = [];
  leftLamp.group.traverse((obj) => {
    const m = obj && obj.isMesh ? obj.material : null;
    if (m && typeof m.emissiveIntensity === 'number' && m.emissiveIntensity > 0.84 && !leftLampGlassMats.includes(m)) {
      m.emissiveIntensity = 0.84;
      leftLampGlassMats.push(m);
    }
  });
  group.add(leftLamp.group);

  // P0-5 + 3A 比例穿模清零：中央后方风崖石砌天阶（平接桥北端的石板过渡台 + 28 级 0.21m 标准级高精雕踏步，
  // 严格内收于北侧内桥墩与双符文石碑净空之间，彻底清零阶梯/护墙/桥墩/石碑四重穿模！）
  const windStairGroup = new THREE.Group();
  windStairGroup.position.set(0.2, 0, -2.5);

  // 补建直达峡底深渊岩床 (y = -6.20) 的风崖承重石砌台座与过渡平石台（宽 2.16m 精准嵌合于内桥墩 x=-1.35/+1.75 之间零穿模！）
  const stairLandingDeck = new THREE.Mesh(
    scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(2.16, 0.22, 0.92)), 2.16, 0.22, 0.92, 1.35, 1.0),
    stairStepStoneMat
  );
  stairLandingDeck.position.set(0, -0.11, -0.20);
  stairLandingDeck.receiveShadow = true;
  const stairLandingTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.07, 0.98)), stoneQuoinMat);
  stairLandingTrim.position.set(0, -0.035, -0.20);
  stairLandingTrim.receiveShadow = true;
  const stairAbyssDeck = new THREE.Mesh(
    scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(5.90, 1.18, 3.35)), 5.90, 1.18, 3.35, 1.6, 1.2),
    stairStepStoneMat
  );
  stairAbyssDeck.position.set(0, -0.78, -2.10);
  stairAbyssDeck.receiveShadow = true;
  const stairAbyssCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.08, 0.16, 3.50)), stoneQuoinMat);
  stairAbyssCornice.position.set(0, -0.22, -2.10);
  stairAbyssCornice.receiveShadow = true;
  windStairGroup.add(stairLandingDeck, stairLandingTrim, stairAbyssDeck, stairAbyssCornice);
  // 承台下方中央实心玄武岩支撑基墩 + 涉水岩靴（直插 y = -6.20 深渊寒溪岩床）
  const centerSubPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.60, 5.05, 3.15)), cliffBasaltMat);
  centerSubPier.position.set(0, -3.72, -1.95);
  centerSubPier.receiveShadow = true;
  const centerSubFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.05, 1.25, 3.45)), cliffIceMat);
  centerSubFoot.position.set(0, -5.58, -1.95);
  windStairGroup.add(centerSubPier, centerSubFoot);

  // 28 级标准人体工学石阶（每级高 0.21m，踏深 0.42m，从 local z = -0.82 起阶，完美避开前侧桥墩与双石碑！）
  const totalSteps = 28;
  for (let i = 0; i < totalSteps; i++) {
    const w = 2.34 - i * 0.022;
    const stepTopY = 0.21 + i * 0.21;
    const stepZ = -0.82 - i * 0.40;

    // 阶下实心基岩砌体托基（前 9 级跨深渊段直扎峡底 y = -6.20，后段深扎坡体 y = -0.72，彻底零浮空！）
    const baseBotY = i < 9 ? -6.20 : -0.72;
    const underH = stepTopY - baseBotY;
    const underBase = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(w + 0.14, underH, 0.46)),
      i % 2 === 0 ? cliffBasaltMat : stoneFrostMat
    );
    underBase.position.set(0, baseBotY + underH * 0.5, stepZ - 0.02);
    underBase.receiveShadow = true;

    // 雕凿石踏面与微挑倒角石鼻缘（世界米制 UV 映射强化单砖随机明暗、深缝凹槽与颗粒法线！）
    const treadGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(w, 0.14, 0.44)), w, 0.14, 0.44, 1.35, 0.95);
    const tread = new THREE.Mesh(treadGeo, stairStepStoneMat);
    tread.position.set(0, stepTopY - 0.07, stepZ);
    tread.receiveShadow = true;
    tread.castShadow = true;
    const nosing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.06, 0.055, 0.085)), stoneQuoinMat);
    nosing.position.set(0, stepTopY - 0.015, stepZ + 0.20);
    windStairGroup.add(underBase, tread, nosing);

    // 两侧阶梯式护墙斜梁（严格位于 ±1.36m 内侧，与双风神石碑 ±2.28m 保留清晰通道缝零穿模！）
    for (const side of [-1, 1]) {
      const px = side * (w * 0.5 + 0.20);
      const wallTopY = stepTopY + 0.78;
      const wallBotY = i < 9 ? -1.25 : Math.min(-0.20, stepTopY - 0.45);
      const wallTotalH = wallTopY - wallBotY;
      const parapetGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(0.36, wallTotalH, 0.46)), 0.36, wallTotalH, 0.46, 1.25, 1.15);
      const parapet = new THREE.Mesh(parapetGeo, stairStepStoneMat);
      parapet.position.set(px, wallBotY + wallTotalH * 0.5, stepZ);
      parapet.castShadow = true;
      parapet.receiveShadow = true;
      const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.10, 0.50)), stoneQuoinMat);
      coping.position.set(px, stepTopY + 0.80, stepZ);
      windStairGroup.add(parapet, coping);

      // 每隔 8 级增设哥特护墙石墩柱头（起首柱头设于 i=4 避让石碑剪影）
      if (i > 0 && i % 8 === 4) {
        const bollard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 1.05, 0.50)), stoneQuoinMat);
        bollard.position.set(px, stepTopY + 0.56, stepZ + 0.02);
        const bCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.30, 0.28, 4)), stoneFrostMat);
        bCap.rotation.y = Math.PI * 0.25;
        bCap.position.set(px, stepTopY + 1.22, stepZ + 0.02);
        windStairGroup.add(bollard, bCap);
      }
    }

    // 仅在阶角点缀自然风积雪堆（不再每级平铺生硬白条）
    if (i % 4 === 1) {
      const sideBias = i % 8 === 1 ? -1 : 1;
      const snowDrift = new THREE.Mesh(
        createSnowCorniceGeo(THREE, tracker, 0.36, 0.20, 0.075, 920 + i),
        snowMat
      );
      snowDrift.position.set(sideBias * (w * 0.34), stepTopY + 0.03, stepZ - 0.04);
      windStairGroup.add(snowDrift);
    }
  }

  // P0-5：阶口双风神刻符石碑（外扩至 local sx = ±2.28, z = -0.45 → 世界 x = -2.08 / +2.48, z = -2.95，与内桥墩与阶梯护墙均保持清晰净空！）
  const steleRuneTex = createSteleRuneTextures(THREE, tracker);
  const steleRuneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleRuneTex.map,
    emissiveMap: steleRuneTex.emissiveMap,
    bumpMap: steleRuneTex.bumpMap,
    bumpScale: 0.032,
    color: 0xdcecfb,
    emissive: new THREE.Color(0x6ad4ff),
    emissiveIntensity: 0.72,
    roughness: 0.64,
    metalness: 0.08,
  }));
  // 单一哥特四面收分尖顶剖面（优雅哥特尖塔冠顶）
  const pinnacleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.46, 0.00),
    new THREE.Vector2(0.48, 0.12),
    new THREE.Vector2(0.36, 0.22),
    new THREE.Vector2(0.32, 0.34),
    new THREE.Vector2(0.22, 0.56),
    new THREE.Vector2(0.11, 0.92),
    new THREE.Vector2(0.035, 1.18),
    new THREE.Vector2(0.002, 1.26),
  ], 4));
  pinnacleGeo.rotateY(Math.PI * 0.25);

  for (const sx of [-2.28, 2.28]) {
    const steleG = new THREE.Group();
    steleG.position.set(sx, 0, -0.45);

    // 直通深渊峡底 y = -6.20 的哥特冰岩巨墩托座（彻底消除东石碑 100% 悬空与西石碑 75% 悬空！）
    const abyssPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.38, 6.20, 1.16)), cliffBasaltMat);
    abyssPier.position.y = -3.10;
    abyssPier.receiveShadow = true;
    const abyssPierCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.28, 1.28)), stoneQuoinMat);
    abyssPierCollar.position.y = -0.14;
    const abyssPierFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.68, 1.35, 1.46)), cliffIceMat);
    abyssPierFoot.position.y = -5.52;
    addQuoinStones(steleG, 0, -5.0, -0.2, 0, 0.69, 0.58, 7);

    // 倒角双层石座
    const sPlinthLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.24, 0.82)), stoneQuoinMat);
    sPlinthLow.position.y = 0.12;
    const sPlinthTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.22, 0.68)), stoneFrostMat);
    sPlinthTop.position.y = 0.35;
    // 主碑身
    const stele = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 2.78, 0.50)), stoneFrostMat);
    stele.position.y = 1.85;
    stele.castShadow = true;
    stele.receiveShadow = true;
    addQuoinStones(steleG, 0, 0.48, 3.16, 0, 0.36, 0.25, 5);
    // 凹雕符文石碑面板（内嵌于正面，带自然凹凸刻槽与温润冰辉）
    const runePlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.56, 2.42)), steleRuneMat);
    runePlate.position.set(0, 1.86, 0.258);
    // 顶部檐口石线脚 + 唯一精雕哥特尖顶冠饰 + 古铜风向星珠
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.16, 0.66)), stoneQuoinMat);
    cornice.position.y = 3.30;
    const finial = new THREE.Mesh(pinnacleGeo, stoneQuoinMat);
    finial.position.y = 3.38;
    finial.castShadow = true;
    const orb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), bronzeMat);
    orb.position.y = 4.68;

    steleG.add(abyssPier, abyssPierCollar, abyssPierFoot, sPlinthLow, sPlinthTop, stele, runePlate, cornice, finial, orb);
    windStairGroup.add(steleG);
  }

  // P0-5：彻底删除穿切石阶的生硬白线圆环，改为高空柔边半透明极风丝带 Shader（远离石阶 3.5m+ 凌空旋升）
  const windRibbons = [];
  const windRibbonSpecs = [
    { y: 9.2,  z: -10.8, radius: 2.35, height: 0.72, turns: 0.68, speed: 0.42, phase: 0.0, op: 0.20 },
    { y: 11.6, z: -12.4, radius: 2.85, height: 0.86, turns: 0.74, speed: 0.36, phase: 2.1, op: 0.17 },
    { y: 14.0, z: -14.0, radius: 3.30, height: 0.92, turns: 0.62, speed: 0.30, phase: 4.2, op: 0.14 },
  ];
  for (let i = 0; i < windRibbonSpecs.length; i++) {
    const sp = windRibbonSpecs[i];
    const rGeo = tracker.geo(new THREE.CylinderGeometry(
      sp.radius * 1.08,
      sp.radius * 0.92,
      sp.height,
      36,
      1,
      true,
      0,
      Math.PI * 2 * sp.turns
    ));
    const rMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: sp.phase },
        uOpacity: { value: sp.op },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.y += sin(uv.x * 10.0 - uTime * 2.2 + uPhase) * 0.22;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
          float edgeY = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
          float streak1 = 0.5 + 0.5 * sin(vUv.x * 18.0 - uTime * 3.4 + uPhase + sin(vUv.y * 6.0) * 1.5);
          float streak2 = 0.5 + 0.5 * cos(vUv.y * 12.0 - vUv.x * 6.0 + uTime * 2.1);
          float wisp = pow(streak1 * 0.65 + streak2 * 0.35, 1.8);
          float alpha = edgeX * edgeY * wisp * uOpacity;
          if (alpha < 0.004) discard;
          vec3 col = mix(vec3(0.66, 0.88, 1.0), vec3(0.95, 0.99, 1.0), streak1 * 0.6);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const rMesh = new THREE.Mesh(rGeo, rMat);
    rMesh.position.set(0, sp.y, sp.z);
    rMesh.rotation.x = 0.14;
    windStairGroup.add(rMesh);
    windRibbons.push({ mesh: rMesh, mat: rMat, baseY: sp.y, speed: sp.speed, phase: sp.phase });
  }
  group.add(windStairGroup);

  // 右侧出口地标：深入群山褶皱·前往安魂之地（哥特石隅石残拱闸门 + 半开覆霜铁锁栅栏门 x = 17.8, z = 0.2）
  const rightGate = new THREE.Group();
  rightGate.position.set(18.1, 0, -0.1);
  // 两侧厚重哥特铁闸石墩（倒角基座 + 交错石隅石 + 晶莹切面冰冠）
  for (const gz of [-1.95, 1.95]) {
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.52, 1.24)), stoneQuoinMat);
    base.position.set(0, 0.26, gz);
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 3.85, 0.98)), stoneFrostMat);
    pier.position.set(0, 2.02, gz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    addQuoinStones(rightGate, 0, 0.52, 3.85, gz, 0.49, 0.49, 6);
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.18, 1.16)), stoneQuoinMat);
    cornice.position.set(0, 4.02, gz);
    const iceCrown = new THREE.Mesh(createCrystalSpireGeo(THREE, tracker, 0.36, 1.35, gz > 0 ? 91 : 92), crystalIceArchMat);
    iceCrown.position.set(0, 4.05, gz);
    rightGate.add(base, pier, cornice, iceCrown);
  }
  // 闸门上方破损哥特石拱券残翼 + 壁挂铁艺火盆
  const rightGateArch = new THREE.Group();
  rightGateArch.position.set(0, 3.72, 0);
  rightGateArch.rotation.y = Math.PI * 0.5;
  buildBrokenStoneArchStub(rightGateArch, { x: -1.78, y: 0, z: 0, span: 3.56, rise: 1.55, depth: 0.68, side: 1, fillFraction: 0.68, segments: 6 });
  buildBrokenStoneArchStub(rightGateArch, { x: 1.78, y: 0, z: 0, span: 3.56, rise: 1.55, depth: 0.68, side: -1, fillFraction: 0.78, segments: 6 });
  rightGate.add(rightGateArch);
  // P0-2：壁挂铁艺火盆背板稳贴北石墩西立面 (-0.51)，火盆与火焰彻底前移脱离石柱与尖拱
  buildGothicIronBrazier(rightGate, -0.97, 2.75, -1.95, { wallBracketDir: -1, scale: 0.88 });

  // 半掩铁锁栅栏门（两侧微开形成幽深通道）
  for (const side of [-1, 1]) {
    const leaf = new THREE.Group();
    leaf.position.set(0, 0, side * 1.65);
    leaf.rotation.y = side * 0.55;
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.12, 1.45)), ironMat);
    topBar.position.set(0, 2.85, -side * 0.72);
    const midBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.10, 1.45)), ironMat);
    midBar.position.set(0, 1.65, -side * 0.72);
    const botBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.12, 1.45)), ironMat);
    botBar.position.set(0, 0.45, -side * 0.72);
    leaf.add(topBar, midBar, botBar);
    for (let b = 0; b < 5; b++) {
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.95, 6)), ironMat);
      bar.position.set(0, 1.68, -side * (0.2 + b * 0.28));
      const spearTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.22, 4)), ironMat);
      spearTip.position.set(0, 3.22, -side * (0.2 + b * 0.28));
      leaf.add(bar, spearTip);
    }
    rightGate.add(leaf);
  }
  // 山口深处幽紫蓝寒雾光源
  const requiemGlow = new THREE.PointLight(0x6366f1, 1.8, 12, 1.8);
  requiemGlow.position.set(1.6, 2.0, 0);
  rightGate.add(requiemGlow);
  group.add(rightGate);

  /* ==========================================================================
   * 阶段 2 · 再精细化：写实哥特冰封哨塔遗迹、拒马冰刺阵、补给箱、冰晶簇、战旗、烽火盆
   * ========================================================================== */

  // 2.1 赫兰冰封哥特石砌哨塔遗迹（x = -13.2, z = -4.4，带破损石拱券、交错石隅石、箭窗与壁挂铁艺火盆！）
  const watchtower = new THREE.Group();
  watchtower.position.set(-13.2, 0, -4.4);

  // 多阶倒角哥特石塔基台（厚重扎地，前端预留 z = +1.08 对齐 near.js 石尖拱门廊）
  const towerPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.45, 0.62, 3.25)), stoneQuoinMat);
  towerPlinth.position.set(0, 0.31, 0);
  towerPlinth.receiveShadow = true;
  const towerStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.18, 0.42, 2.98)), stoneFrostMat);
  towerStep.position.set(0, 0.80, 0);
  towerStep.receiveShadow = true;
  watchtower.add(towerPlinth, towerStep);

  // 四角厚重石砌哥特塔墩（底部 0..4.95m），正面敞开尖拱门洞 + 东西侧破损箭窗与石隅石！
  const cornerPiers = [[-1.12, -1.04], [1.12, -1.04], [-1.12, 1.04], [1.12, 1.04]];
  const stonePierGeo = tracker.geo(new THREE.BoxGeometry(0.84, 4.35, 0.84));
  for (const [cx, cz] of cornerPiers) {
    const p = new THREE.Mesh(stonePierGeo, stoneFrostMat);
    p.position.set(cx, 2.85, cz);
    p.castShadow = true;
    p.receiveShadow = true;
    watchtower.add(p);
  }
  // 四角交错凸显石隅石（Quoins）
  addQuoinStones(watchtower, 0, 0.92, 4.92, 0, 1.56, 1.48, 8);

  // 背面完整石墙 + 左右两侧半坍塌石墙（东侧上段破损留齿，露出内部黑暗石室与风雪！）
  const backWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 4.25, 0.56)), stoneFrostMat);
  backWall.position.set(0, 2.82, -1.16);
  backWall.receiveShadow = true;
  const westWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 4.15, 1.65)), stoneFrostMat);
  westWall.position.set(-1.24, 2.78, 0);
  westWall.receiveShadow = true;
  // 东侧残缺低墙 + 坍塌断石齿
  const eastWallLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 2.45, 1.55)), stoneFrostMat);
  eastWallLow.position.set(1.24, 1.95, 0);
  eastWallLow.receiveShadow = true;
  const eastBreachTooth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.95, 0.62)), stoneQuoinMat);
  eastBreachTooth.position.set(1.24, 3.55, -0.45);
  const doorVoid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 3.05, 0.38)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0x091322 })));
  doorVoid.position.set(0, 1.98, 0.76);
  // P0-3：正面门洞上方采用简洁内退石过梁壁额（与 near.js 唯一正面哥特尖拱严丝合缝，零双重重叠拱券！）
  const frontSpandrel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 1.28, 0.44)), stoneFrostMat);
  frontSpandrel.position.set(0, 4.18, 0.94);
  frontSpandrel.receiveShadow = true;
  watchtower.add(backWall, westWall, eastWallLow, eastBreachTooth, doorVoid, frontSpandrel);

  // 东侧残壁破损哥特石拱券（楔形拱石 + 冰凌挂坠）
  const eastSideArch = new THREE.Group();
  eastSideArch.position.set(1.26, 2.85, 0);
  eastSideArch.rotation.y = Math.PI * 0.5;
  buildBrokenStoneArchStub(eastSideArch, { x: -0.82, y: 0, z: 0, span: 1.64, rise: 1.02, depth: 0.44, side: 1, fillFraction: 0.65, segments: 5 });
  buildBrokenStoneArchStub(eastSideArch, { x: 0.82, y: 0, z: 0, span: 1.64, rise: 1.02, depth: 0.44, side: -1, fillFraction: 0.45, segments: 5 });
  watchtower.add(eastSideArch);

  // 石砌檐口牛腿托梁（Corbels）与覆雪瞭望石木平台（y = 5.0）
  const corbelGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.36, 0.42));
  for (let c = -2; c <= 2; c++) {
    const corbF = new THREE.Mesh(corbelGeo, stoneQuoinMat);
    corbF.position.set(c * 0.62, 4.78, 1.48);
    const corbB = new THREE.Mesh(corbelGeo, stoneQuoinMat);
    corbB.position.set(c * 0.62, 4.78, -1.48);
    watchtower.add(corbF, corbB);
  }
  const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.48, 0.28, 3.28)), stoneQuoinMat);
  deck.position.y = 5.06;
  deck.receiveShadow = true;
  const deckTimber = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.15, 0.14, 2.95)), timberSnowMat);
  deckTimber.position.y = 5.24;
  watchtower.add(deck, deckTimber);

  // 平台四周残破哥特石垛口（Merlons）+ 冻木上层钟楼支架与斜撑
  const merlonPositions = [
    [-1.42, 1.48], [-0.46, 1.48], [0.54, 1.48], [1.42, 1.48],
    [-1.42, -1.48], [0.0, -1.48], [1.42, -1.48],
    [-1.56, 0.0], [1.56, -0.45],
  ];
  for (let mi = 0; mi < merlonPositions.length; mi++) {
    const [mx, mz] = merlonPositions[mi];
    const mh = 0.62 + ((Math.abs(mx) > 1.2) ? 0.24 : 0);
    const merlon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, mh, 0.34)), stoneFrostMat);
    merlon.position.set(mx, 5.20 + mh * 0.5, mz);
    merlon.castShadow = true;
    const mSnow = new THREE.Mesh(createSoftSnowCapGeo(THREE, tracker, 0.62, 0.38, 0.10, 811 + mi * 7), snowMat);
    mSnow.position.set(mx, 5.20 + mh, mz);
    watchtower.add(merlon, mSnow);
  }

  // 上层重木角柱与哥特斜撑（y = 5.2..7.35）
  const upperPostGeo = tracker.geo(new THREE.BoxGeometry(0.24, 2.35, 0.24));
  const braceGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.92, 0.14));
  for (const [lx, lz] of [[-1.18, -1.08], [1.18, -1.08], [-1.18, 1.08], [1.18, 1.08]]) {
    const up = new THREE.Mesh(upperPostGeo, timberDarkMat);
    up.position.set(lx, 6.32, lz);
    up.castShadow = true;
    const kb = new THREE.Mesh(braceGeo, timberDarkMat);
    kb.position.set(lx * 0.78, 7.05, lz);
    kb.rotation.z = lx > 0 ? 0.68 : -0.68;
    watchtower.add(up, kb);
  }
  // 尖顶下方重木挑檐枋梁框架（消除四棱锥悬浮生硬感）
  const eavesFrameX = tracker.geo(new THREE.BoxGeometry(3.26, 0.18, 0.20));
  const eavesFrameZ = tracker.geo(new THREE.BoxGeometry(0.20, 0.18, 3.06));
  for (const ez of [-1.42, 1.42]) {
    const beamX = new THREE.Mesh(eavesFrameX, timberDarkMat);
    beamX.position.set(0.05, 7.26, ez);
    beamX.rotation.z = 0.07;
    watchtower.add(beamX);
  }
  for (const ex of [-1.52, 1.52]) {
    const beamZ = new THREE.Mesh(eavesFrameZ, timberDarkMat);
    beamZ.position.set(ex + 0.05, 7.26, 0);
    beamZ.rotation.z = 0.07;
    watchtower.add(beamZ);
  }

  // 倾斜战损覆雪哥特尖顶 + 檐下垂挂切面冰棱
  const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.68, 2.05, 4)), timberDarkMat);
  roof.rotation.y = Math.PI * 0.25;
  roof.rotation.z = 0.07;
  roof.position.set(0.08, 8.22, 0);
  roof.castShadow = true;
  const roofSnow = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.58, 0.72, 4)), snowMat);
  roofSnow.rotation.y = Math.PI * 0.25;
  roofSnow.rotation.z = 0.07;
  roofSnow.position.set(0.04, 8.85, 0);
  const roofFinial = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.08, 1.05, 6)), ironMat);
  roofFinial.position.set(-0.02, 9.65, 0);
  roofFinial.rotation.z = 0.07;
  for (let ic = -2; ic <= 2; ic++) {
    const eavesIcicle = new THREE.Mesh(createCrystalSpireGeo(THREE, tracker, 0.065, 0.55 + (Math.abs(ic) % 2) * 0.24, 850 + ic), sharpIceMat);
    eavesIcicle.rotation.x = Math.PI;
    eavesIcicle.position.set(ic * 0.68, 7.22, 1.56);
    watchtower.add(eavesIcicle);
  }

  // 哨塔东南角石柱外立面挑臂悬灯（彻底移出 cornerPier 实心石柱 [z <= 1.46] 外侧，配锻铁贴墙背板、挑臂、斜撑与六角灯框！）+ 东南塔角壁挂铁艺火盆
  const towerLanternMount = new THREE.Group();
  towerLanternMount.position.set(1.12, 4.46, 1.46);
  const tlPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.44, 0.05)), ironMat);
  tlPlate.position.set(0, 0.0, 0.025);
  const tlArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.048, 0.52)), ironMat);
  tlArm.position.set(0, 0.16, 0.26);
  const tlBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.036, 0.42)), ironMat);
  tlBrace.position.set(0, 0.02, 0.18);
  tlBrace.rotation.x = -0.76;
  const tlChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.16, 6)), ironMat);
  tlChain.position.set(0, 0.08, 0.44);
  const tlHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.20, 0.14, 6)), ironMat);
  tlHood.position.set(0, -0.02, 0.44);
  const tlBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.10, 0.05, 6)), ironMat);
  tlBase.position.set(0, -0.32, 0.44);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 5)), ironMat);
    rib.position.set(Math.cos(a) * 0.15, -0.17, 0.44 + Math.sin(a) * 0.15);
    towerLanternMount.add(rib);
  }
  const towerLanternMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd27d }));
  const towerLantern = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), towerLanternMat);
  towerLantern.position.set(0, -0.17, 0.44);
  towerLanternMount.add(tlPlate, tlArm, tlBrace, tlChain, tlHood, tlBase, towerLantern);
  buildGothicIronBrazier(watchtower, 2.18, 5.18, 1.42, { wallBracketDir: 1, scale: 1.05 });
  watchtower.add(roof, roofSnow, roofFinial, towerLanternMount);
  group.add(watchtower);

  // P1-4：精制锐利冰棱木栅拒马阵（粗麻绳与锻铁交叉捆扎 + 削尖浅木芯原木桩 + 凝霜尖锋）
  const ropeLashMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b8362,
    roughness: 0.94,
    metalness: 0.02,
  }));
  const stakeShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.064, 0.088, 1.85, 7));
  const stakePointGeo = tracker.geo(new THREE.ConeGeometry(0.066, 0.52, 7));
  const beamEndCapGeo = tracker.geo(new THREE.TorusGeometry(0.118, 0.024, 6, 12));
  const lashWrapGeo = tracker.geo(new THREE.TorusGeometry(0.148, 0.028, 6, 12));
  function createChevalDeFrise(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const crossBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.122, 2.48, 8)), timberDarkMat);
    crossBeam.rotation.z = Math.PI * 0.5;
    crossBeam.position.y = 0.78;
    crossBeam.castShadow = true;
    g.add(crossBeam);
    // 横梁两端加固锻铁箍
    for (const ex of [-1.18, 1.18]) {
      const cap = new THREE.Mesh(beamEndCapGeo, ironMat);
      cap.rotation.y = Math.PI * 0.5;
      cap.position.set(ex, 0.78, 0);
      g.add(cap);
    }
    for (let i = -1; i <= 1; i++) {
      const sx = i * 0.76;
      for (const tilt of [-0.62, 0.62]) {
        const stakeGrp = new THREE.Group();
        stakeGrp.position.set(sx, 0.80, 0);
        stakeGrp.rotation.x = tilt;
        const shaft = new THREE.Mesh(stakeShaftGeo, timberDarkMat);
        shaft.castShadow = true;
        // 削尖浅木心尖端 + 冻霜覆盖锋刃
        const point = new THREE.Mesh(stakePointGeo, timberSnowMat);
        point.position.y = 1.18;
        const frostTip = new THREE.Mesh(
          createCrystalSpireGeo(THREE, tracker, 0.056, 0.42, 400 + i * 11 + (tilt > 0 ? 3 : 0)),
          sharpIceMat
        );
        frostTip.position.set(0, 1.06, 0.01);
        stakeGrp.add(shaft, point, frostTip);
        g.add(stakeGrp);
      }
      // 交叉点双道粗麻绳与铁环捆扎
      const lashA = new THREE.Mesh(lashWrapGeo, ropeLashMat);
      lashA.position.set(sx, 0.78, 0);
      lashA.rotation.set(0.55, 0.48, 0);
      const lashB = new THREE.Mesh(lashWrapGeo, ropeLashMat);
      lashB.position.set(sx, 0.78, 0);
      lashB.rotation.set(-0.55, -0.48, 0);
      const ironCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.018, 6, 12)), ironMat);
      ironCollar.rotation.y = Math.PI * 0.5;
      ironCollar.position.set(sx, 0.78, 0);
      g.add(lashA, lashB, ironCollar);
    }
    return g;
  }
  // P0：长矛拒马阵深度北退错层，与前方覆雪大木箱堆/圆木酒桶/战旗/矮墙间距均 >= 0.65m，彻底零穿模！
  const barrierCoords = [
    [-15.85, -3.42, 0.14],
    [-9.65, -4.28, -0.06],
    [3.95, -4.12, 0.06],
    [10.10, -4.18, -0.08],
    [13.40, -4.25, 0.08],
  ];
  for (const [bx, bz, ry] of barrierCoords) {
    group.add(createChevalDeFrise(bx, bz, ry));
  }

  // 2.3 P1 穿模清零：西侧防风雪石垒矮墙移至 (-10.85, 0, -2.05) 彻底让出瞭望塔正门哥特石拱通道！
  const wallConfigs = [
    { x: -10.85, z: -2.05, w: 2.05, rotY: 0.06, seed: 31, shieldSide: -0.22 },
    { x: 14.00, z: -2.48, w: 2.6, rotY: -0.10, seed: 67, shieldSide: 0.24 },
  ];
  const shieldWoodTex = createShieldWoodTextures(THREE, tracker);
  const shieldFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: shieldWoodTex.map,
    bumpMap: shieldWoodTex.bumpMap,
    bumpScale: 0.028,
    roughness: 0.56,
    metalness: 0.22,
  }));
  const shieldBackWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4d3a2c,
    map: worldTex?.woodPlanks?.('dark')?.map || null,
    normalMap: barkNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.82,
    metalness: 0.04,
  }));
  const supplyCanvasTex = createSupplyCanvasTex(THREE, tracker);
  const supplyCanvasMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce7f5,
    map: supplyCanvasTex,
    roughness: 0.86,
    metalness: 0.03,
  }));
  const supplyCanvasWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb69c78,
    map: supplyCanvasTex,
    roughness: 0.88,
    metalness: 0.02,
  }));
  const shieldDiskGeo = tracker.geo(new THREE.CylinderGeometry(0.45, 0.45, 0.065, 28));
  const shieldRimGeo = tracker.geo(new THREE.TorusGeometry(0.455, 0.028, 8, 28));
  const shieldRivetGeo = tracker.geo(new THREE.SphereGeometry(0.018, 6, 6));
  const shieldBossGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.072),
    new THREE.Vector2(0.055, 0.062),
    new THREE.Vector2(0.105, 0.028),
    new THREE.Vector2(0.128, 0.006),
    new THREE.Vector2(0.132, 0.000),
  ], 16));
  const shieldPropLegGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.56, 0.048));
  const shieldPropFootGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.045, 0.075));

  /** 在矮墙顶部构造带防风帆布罩、交叉麻绳捆扎与柔边积雪的精雕军需补给箱 */
  function buildWallSupplyCrate(x, y, z, w, h, d, seed, useWarmTarp = false) {
    const cg = new THREE.Group();
    cg.name = `wall_supply_crate_${seed}`;
    cg.position.set(x, y, z);

    // 实木箱身与上下木框
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), timberDarkMat);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    cg.add(body);

    const rimBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.04, 0.055, d + 0.04)), timberSnowMat);
    rimBot.position.y = 0.03;
    cg.add(rimBot);

    // 四角锻铁包边
    const cornerGeo = tracker.geo(new THREE.BoxGeometry(0.048, h + 0.01, 0.048));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const ic = new THREE.Mesh(cornerGeo, ironMat);
        ic.position.set(sx * (w * 0.5 - 0.01), h * 0.5, sz * (d * 0.5 - 0.01));
        cg.add(ic);
      }
    }

    // 盖覆箱顶与四周垂褶的军用防风帆布罩（自然垂角起伏，彻底告别裸灰白方块！）
    const tarpGeo = tracker.geo(new THREE.BoxGeometry(w + 0.055, h * 0.56, d + 0.055, 6, 3, 6));
    const tPos = tarpGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const tx = tPos.getX(i);
      const ty = tPos.getY(i);
      const tz = tPos.getZ(i);
      const drape = ty < 0 ? (1.0 + 0.045 * Math.sin(tx * 12.0 + tz * 9.0 + seed)) : 1.0;
      const topArch = ty > 0 ? Math.cos((tx / (w * 0.6)) * 0.8) * 0.022 : 0;
      tPos.setXYZ(i, tx * drape, ty + topArch, tz * drape);
    }
    tPos.needsUpdate = true;
    tarpGeo.computeVertexNormals();
    const tarp = new THREE.Mesh(tarpGeo, useWarmTarp ? supplyCanvasWarmMat : supplyCanvasMat);
    tarp.position.y = h * 0.76;
    tarp.castShadow = true;
    tarp.receiveShadow = true;
    cg.add(tarp);

    // 双道横向 + 双道纵向粗麻绳紧箍捆扎与绳结
    const ropeThick = 0.020;
    const strapXGeo = tracker.geo(new THREE.BoxGeometry(w + 0.085, ropeThick, ropeThick));
    const strapZGeo = tracker.geo(new THREE.BoxGeometry(ropeThick, ropeThick, d + 0.085));
    const strapVGeo = tracker.geo(new THREE.BoxGeometry(ropeThick, h + 0.05, ropeThick));
    for (const rx of [-w * 0.24, w * 0.24]) {
      const topR = new THREE.Mesh(strapZGeo, ropeLashMat);
      topR.position.set(rx, h + 0.042, 0);
      cg.add(topR);
      for (const sz of [-1, 1]) {
        const sideR = new THREE.Mesh(strapVGeo, ropeLashMat);
        sideR.position.set(rx, h * 0.52, sz * (d * 0.5 + 0.036));
        cg.add(sideR);
      }
    }
    for (const ry of [h * 0.34, h * 0.68]) {
      for (const sz of [-1, 1]) {
        const band = new THREE.Mesh(strapXGeo, ropeLashMat);
        band.position.set(0, ry, sz * (d * 0.5 + 0.036));
        cg.add(band);
      }
      for (const sx of [-1, 1]) {
        const bandZ = new THREE.Mesh(strapZGeo, ropeLashMat);
        bandZ.position.set(sx * (w * 0.5 + 0.036), ry, 0);
        cg.add(bandZ);
      }
    }
    const knot = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.034, 0)), ropeLashMat);
    knot.position.set(0, h + 0.052, d * 0.12);
    cg.add(knot);

    // 顶面柔边起伏厚雪帽
    const snowCap = new THREE.Mesh(
      createSoftSnowCapGeo(THREE, tracker, w * 0.94, d * 0.92, 0.085, seed + 19),
      snowMat
    );
    snowCap.position.set(0.01, h + 0.068, -0.01);
    cg.add(snowCap);
    return cg;
  }

  for (const wc of wallConfigs) {
    const wg = new THREE.Group();
    wg.position.set(wc.x, 0, wc.z);
    wg.rotation.y = wc.rotY;
    const baseWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wc.w, 1.05, 0.56)), stoneFrostMat);
    baseWall.position.y = 0.52;
    baseWall.castShadow = true;
    baseWall.receiveShadow = true;
    wg.add(baseWall);
    // 掩体两侧交错石隅石与连续深青灰倒角压顶石檐（彻底淘汰 2~3 块素灰白裸方块积木！）
    addQuoinStones(wg, 0, 0.06, 1.02, 0, wc.w * 0.5, 0.28, 3);
    const copingSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wc.w + 0.14, 0.12, 0.66)), cliffBasaltMat);
    copingSlab.position.y = 1.08;
    copingSlab.castShadow = true;
    copingSlab.receiveShadow = true;
    wg.add(copingSlab);

    // 在拱门前矮墙顶面安置 2 组带帆布/麻绳捆扎与柔边积雪的军需补给箱
    const leftSupply = buildWallSupplyCrate(-wc.w * 0.26, 1.14, 0.0, 0.72, 0.44, 0.52, wc.seed + 1, false);
    leftSupply.rotation.y = 0.09;
    const rightSupply = buildWallSupplyCrate(wc.w * 0.24, 1.14, -0.02, 0.64, 0.38, 0.48, wc.seed + 2, true);
    rightSupply.rotation.y = -0.14;
    wg.add(leftSupply, rightSupply);

    // 墙沿薄雪过渡带（中段空隙自然积雪）
    const midSnow = new THREE.Mesh(
      createSoftSnowCapGeo(THREE, tracker, 0.56, 0.48, 0.075, wc.seed + 9),
      snowMat
    );
    midSnow.position.set(0.0, 1.16, 0.02);
    wg.add(midSnow);

    // P0-3：精雕赫兰圆盾（竖向木板拼缝纹理 + 锻铁包边箍 + 12 枚铆钉 + 立体盾脐 + 后方斜撑木托，按 shieldSide 彻底脱离黑路灯底座！）
    const shieldGrp = new THREE.Group();
    shieldGrp.name = `hulan_round_shield_${wc.seed}`;
    shieldGrp.position.set(wc.w * (wc.shieldSide ?? 0.26), 0, 0.52);

    // 后方斜撑双木托架（稳落平地 y = 0，托住盾背且与石墙之间留出清晰安全缝）
    const propFoot = new THREE.Mesh(shieldPropFootGeo, timberDarkMat);
    propFoot.position.set(0, 0.023, -0.14);
    shieldGrp.add(propFoot);
    for (const sx of [-0.15, 0.15]) {
      const propLeg = new THREE.Mesh(shieldPropLegGeo, timberDarkMat);
      propLeg.position.set(sx, 0.28, -0.10);
      propLeg.rotation.x = 0.24;
      propLeg.castShadow = true;
      shieldGrp.add(propLeg);
    }

    // 盾体总成（底缘着地，微仰 0.22 rad 倚靠木托，背面最上缘距石墙 > 0.06m 彻底零穿墙！）
    const shieldBodyG = new THREE.Group();
    shieldBodyG.position.set(0, 0.455, 0.01);
    shieldBodyG.rotation.x = -0.22;

    // 圆柱多材质：侧面锻铁边缘 + 正面实木八芒星板缝纹理 + 背面深木纹理
    const shieldDisk = new THREE.Mesh(shieldDiskGeo, [ironMat, shieldFaceMat, shieldBackWoodMat]);
    shieldDisk.rotation.x = Math.PI * 0.5;
    shieldDisk.castShadow = true;
    shieldDisk.receiveShadow = true;
    shieldBodyG.add(shieldDisk);

    // 锻铁包边外箍
    const shieldRim = new THREE.Mesh(shieldRimGeo, ironMat);
    shieldBodyG.add(shieldRim);

    // 12 枚周圈铆钉
    for (let r = 0; r < 12; r++) {
      const ra = (r / 12) * Math.PI * 2;
      const riv = new THREE.Mesh(shieldRivetGeo, bronzeMat);
      riv.position.set(Math.cos(ra) * 0.405, Math.sin(ra) * 0.405, 0.036);
      shieldBodyG.add(riv);
    }

    // 中心弧顶锻铁盾脐 + 6 枚固定铜铆钉
    const bossMesh = new THREE.Mesh(shieldBossGeo, bronzeMat);
    bossMesh.rotation.x = Math.PI * 0.5;
    bossMesh.position.z = 0.032;
    shieldBodyG.add(bossMesh);
    for (let br = 0; br < 6; br++) {
      const ba = (br / 6) * Math.PI * 2;
      const briv = new THREE.Mesh(shieldRivetGeo, ironMat);
      briv.scale.setScalar(0.75);
      briv.position.set(Math.cos(ba) * 0.115, Math.sin(ba) * 0.115, 0.038);
      shieldBodyG.add(briv);
    }

    shieldGrp.add(shieldBodyG);
    wg.add(shieldGrp);
    group.add(wg);
  }

  // P1-4 + P0-3：精制补给军需木箱（外框木档条 + 斜向加固撑木 + 锻铁包角铁件 + 铜锁扣 + 柔边起伏厚雪帽）
  const crateCoreGeo = tracker.geo(new THREE.BoxGeometry(0.80, 0.72, 0.70));
  const crateHFrameGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.085, 0.78));
  const crateDiagGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.065, 0.032));
  const crateIronCornerGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.76, 0.085));
  const crateLatchGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.12, 0.04));
  // P1 联动避让：西侧补给大木箱微东移至 -9.18 / -8.34 与西移后矮墙 (-10.85) 保持 >= 0.28m 清晰净空，彻底零穿模！
  const crateSpecs = [
    [-9.18, 0.38, -1.68, 0.12],
    [-8.34, 0.38, -1.78, -0.08],
    [-8.76, 1.14, -1.73, 0.05],
    [9.30, 0.38, -1.78, -0.14],
    [10.18, 0.38, -1.74, 0.08],
  ];
  crateSpecs.forEach(([cx, cy, cz, ry], ci) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.rotation.y = ry;

    const core = new THREE.Mesh(crateCoreGeo, timberSnowMat);
    core.castShadow = true;
    core.receiveShadow = true;
    const topFrame = new THREE.Mesh(crateHFrameGeo, timberDarkMat);
    topFrame.position.y = 0.335;
    const botFrame = new THREE.Mesh(crateHFrameGeo, timberDarkMat);
    botFrame.position.y = -0.335;
    cg.add(core, topFrame, botFrame);

    // 前后斜撑加强木条 + 铜扣锁
    for (const sz of [-0.365, 0.365]) {
      const diag = new THREE.Mesh(crateDiagGeo, timberDarkMat);
      diag.position.set(0, 0, sz);
      diag.rotation.z = sz > 0 ? 0.68 : -0.68;
      cg.add(diag);
    }
    const latch = new THREE.Mesh(crateLatchGeo, bronzeMat);
    latch.position.set(0, 0.24, 0.39);
    cg.add(latch);

    // 四角锻铁包角
    for (const sx of [-0.41, 0.41]) {
      for (const sz of [-0.36, 0.36]) {
        const ic = new THREE.Mesh(crateIronCornerGeo, ironMat);
        ic.position.set(sx, 0, sz);
        cg.add(ic);
      }
    }

    // P0-3：柔边起伏厚雪帽（边缘圆润下包、顶面自然雪浪起伏，告别平板雪块）
    const capSnow = new THREE.Mesh(createSoftSnowCapGeo(THREE, tracker, 0.88, 0.78, 0.13, 510 + ci), snowMat);
    capSnow.position.set(0.0, 0.415, -0.01);
    cg.add(capSnow);
    group.add(cg);
  });

  // P1 联动避让：长矛兵器靠架迁至瞭望塔西南外侧空地 (-15.35, 0, -2.48)，与左灯笼/花丛/塔角/拒马保持清晰间距零穿模！
  const spearRackGroup = new THREE.Group();
  spearRackGroup.name = 'hulan_spear_rack';
  spearRackGroup.position.set(-15.35, 0, -2.48);
  const rackPostGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.050, 1.48, 8));
  for (const rx of [-0.36, 0.36]) {
    const rp = new THREE.Mesh(rackPostGeo, timberDarkMat);
    rp.position.set(rx, 0.74, -0.04);
    spearRackGroup.add(rp);
  }
  const rackBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.075, 0.085)), timberDarkMat);
  rackBar.position.set(0, 1.32, -0.04);
  const rackBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.075, 0.16)), timberDarkMat);
  rackBase.position.set(0, 0.04, 0.02);
  spearRackGroup.add(rackBar, rackBase);

  const spearShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 2.52, 6));
  const spearHeadGeo = tracker.geo(new THREE.ConeGeometry(0.062, 0.32, 4));
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Group();
    sp.position.set(-0.24 + i * 0.16, 0, 0.02);
    sp.rotation.z = (i - 1.5) * 0.036;
    sp.rotation.x = -0.08;
    const shaft = new THREE.Mesh(spearShaftGeo, timberDarkMat);
    shaft.position.y = 1.25;
    const head = new THREE.Mesh(spearHeadGeo, ironMat);
    head.position.y = 2.60;
    sp.add(shaft, head);
    spearRackGroup.add(sp);
  }
  group.add(spearRackGroup);

  // 2.4 多组巍峨发光天然蓝冰晶簇（同步避让重排后的拒马、中左战旗与弯头路灯）
  const crystalClusters = [];
  const crystalSpecs = [
    [-15.2, -4.6, 1.65, 0x7dd3fc, 0x0284c7],
    [-7.15, -4.65, 1.35, 0x93c5fd, 0x0369a1],
    [-4.35, -4.15, 1.20, 0xbae6fd, 0x0ea5e9],
    [3.65, -5.35, 1.35, 0x7dd3fc, 0x0284c7],
    [12.6, -4.3, 1.75, 0x67e8f9, 0x0369a1],
    [16.0, -3.2, 1.55, 0x93c5fd, 0x1d4ed8],
    [-13.8, 2.65, 0.62, 0xbae6fd, 0x0284c7],
    [14.2, 2.82, 0.68, 0x7dd3fc, 0x0369a1],
  ];
  for (const [x, z, sc, col, emi] of crystalSpecs) {
    const cl = H.createCrystalCluster(tracker, { scale: sc, color: col, emissive: emi });
    cl.group.position.set(x, -0.05, z);
    cl.group.rotation.y = rng() * Math.PI * 2;
    group.add(cl.group);
    crystalClusters.push(cl);
  }

  // 2.5 赫兰防线四面二次元动漫风大竖战旗（接入 banner_wind_altar 1:2 比例，彻底远离拒马、弯头黑路灯与哨塔零挤压！）
  const bannerShaderMats = [];
  const bannerSpecs = [
    [-11.35, -3.65, 0.08],
    [-5.25, -3.65, -0.15],
    [5.30, -3.40, 0.12],
    [15.25, -3.25, -0.14],
  ];
  const bannerGeo = tracker.geo(new THREE.PlaneGeometry(1.36, 2.72, 14, 18));
  // 将旗面枢轴移至左侧旗杆边缘（x = 0..1.36，精准 1:2 契合 banner_wind_altar.webp）
  bannerGeo.translate(0.68, 0, 0);

  const bannerStoneBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.42, 0.28, 8));
  const bannerSocketGeo = tracker.geo(new THREE.CylinderGeometry(0.125, 0.20, 0.34, 8));
  const bannerBandGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.020, 6, 14));
  const bannerHangRingGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.011, 6, 12));

  bannerSpecs.forEach(([bx, bz, rotY], idx) => {
    const poleG = new THREE.Group();
    poleG.name = `hulan_war_banner_${idx}`;
    poleG.position.set(bx, 0, bz);
    poleG.rotation.y = rotY;

    // 八角寒石旗墩基座 + 锻铁插槽套筒 + 箍环 + 横桁斜撑支架（彻底告别光杆插雪！）
    const stoneBase = new THREE.Mesh(bannerStoneBaseGeo, stoneQuoinMat);
    stoneBase.position.y = 0.12;
    stoneBase.receiveShadow = true;
    const ironSocket = new THREE.Mesh(bannerSocketGeo, ironMat);
    ironSocket.position.y = 0.40;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.092, 6.56, 10)), ironMat);
    pole.position.y = 3.40;
    pole.castShadow = true;
    [1.8, 3.8, 5.95].forEach((by) => {
      const band = new THREE.Mesh(bannerBandGeo, bronzeMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.y = by;
      poleG.add(band);
    });
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), bronzeMat);
    finial.scale.set(0.7, 1.5, 0.7);
    finial.position.y = 6.86;
    const crossBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.034, 1.48, 8)), ironMat);
    crossBar.rotation.z = Math.PI * 0.5;
    crossBar.position.set(0.74, 6.18, 0);
    const crossCap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), bronzeMat);
    crossCap.position.set(1.50, 6.18, 0);
    const crossBrace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.52, 6)), ironMat);
    crossBrace.position.set(0.22, 5.96, 0);
    crossBrace.rotation.z = -Math.PI * 0.25;
    for (let hr = 0; hr < 4; hr++) {
      const ring = new THREE.Mesh(bannerHangRingGeo, bronzeMat);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.set(0.22 + hr * 0.34, 6.16, 0);
      poleG.add(ring);
    }
    poleG.add(stoneBase, ironSocket, pole, finial, crossBar, crossCap, crossBrace);

    const bMat = tracker.mat(new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: bannerTex },
        uTime: { value: 0 },
        uWind: { value: 1.0 },
        uPhase: { value: idx * 1.73 },
        uFireGlow: { value: 0.0 },
        uHasAnimeArt: { value: hasAnimeBannerTex ? 1.0 : 0.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWind;
        uniform float uPhase;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vUv = uv;
          vec3 p = position;
          float dist = clamp(p.x / 1.36, 0.0, 1.0);
          float amp = dist * dist * (0.13 + uWind * 0.22);
          float w1 = sin(dist * 7.5 - uTime * (4.8 + uWind * 4.2) + uPhase + uv.y * 2.4);
          float w2 = cos(dist * 13.0 - uTime * (7.2 + uWind * 5.0) + uPhase * 1.6);
          float dispZ = (w1 * 0.72 + w2 * 0.28) * amp;
          float dispY = sin(dist * 5.0 - uTime * 3.8 + uPhase) * dist * 0.07 * uWind;
          p.z += dispZ;
          p.y += dispY;
          vWave = w1 * dist;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uFireGlow;
        uniform float uHasAnimeArt;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          // 接入 banner_wind_altar 二次元动漫风战旗时保留底部完整金银流苏穗；仅回退旧纹理时切燕尾
          if (uHasAnimeArt < 0.5) {
            float notch = abs(vUv.x - 0.5) * 0.26;
            if (vUv.y < 0.14 - notch) discard;
          }
          float shade = 0.90 + vWave * 0.18;
          vec3 col = tex.rgb * shade;
          col += vec3(1.0, 0.42, 0.14) * uFireGlow * (0.24 + max(0.0, vWave) * 0.22);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }));
    const cloth = new THREE.Mesh(bannerGeo, bMat);
    // 底摆抬升至 y = 4.80 - 1.36 = 3.44m，彻底高于弯头黑路灯最高点 (~3.19m)，水平与垂直双向零擦切！
    cloth.position.set(0.04, 4.80, 0);
    poleG.add(cloth);
    group.add(poleG);
    bannerShaderMats.push(bMat);
  });

  /* ==========================================================================
   * 阶段 3 · 高质量化：高空极光天幕 GLSL Shader + 铸铁烽火双盆 + 冰火双色光潮
   * ========================================================================== */

  // 3.1 高空翠绿-冰蓝-淡紫流动极光天幕（3 层弧形幕帘，y: 12..25, z: -19..-27）
  const auroraMats = [];
  const auroraSpecs = [
    { y: 17.5, z: -20.5, w: 66, h: 12.5, c1: 0x34d399, c2: 0x38bdf8, c3: 0xa78bfa, phase: 0.0, op: 0.74 },
    { y: 20.0, z: -24.5, w: 74, h: 13.5, c1: 0x2dd4bf, c2: 0x60a5fa, c3: 0xc084fc, phase: 2.3, op: 0.58 },
    { y: 15.6, z: -17.5, w: 54, h: 9.5, c1: 0x6ee7b7, c2: 0x7dd3fc, c3: 0x818cf8, phase: 4.5, op: 0.46 },
  ];
  auroraSpecs.forEach((sp) => {
    const aGeo = tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h, 64, 8));
    // 弯曲成柔和拱形天幕
    const pos = aGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const curveZ = -(px * px) * 0.0045;
      pos.setZ(i, curveZ);
    }
    const aMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: sp.phase },
        uOpacity: { value: sp.op },
        uResonance: { value: 0.0 },
        uFlash: { value: 0.0 },
        uCol1: { value: new THREE.Color(sp.c1) },
        uCol2: { value: new THREE.Color(sp.c2) },
        uCol3: { value: new THREE.Color(sp.c3) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float wave = sin(p.x * 0.14 + uTime * 0.42 + uPhase) * 1.85
                     + cos(p.x * 0.27 - uTime * 0.28 + uPhase * 1.7) * 0.95;
          p.z += wave;
          p.y += sin(p.x * 0.09 + uTime * 0.25 + uPhase) * 0.85;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uOpacity;
        uniform float uResonance;
        uniform float uFlash;
        uniform vec3 uCol1;
        uniform vec3 uCol2;
        uniform vec3 uCol3;
        varying vec2 vUv;
        void main() {
          float x = vUv.x;
          float y = vUv.y;
          // 竖向极光幕帘光柱条纹
          float r1 = 0.5 + 0.5 * sin(x * 34.0 + uTime * 0.72 + uPhase + sin(x * 9.0 - uTime * 0.35) * 2.2);
          float r2 = 0.5 + 0.5 * cos(x * 58.0 - uTime * 1.05 + uPhase * 1.9);
          float rays = pow(r1 * 0.68 + r2 * 0.32, 1.85);
          // 底部亮锐、顶部丝绸状淡出
          float vMask = smoothstep(0.0, 0.22, y) * smoothstep(1.0, 0.28, y);
          float hMask = smoothstep(0.0, 0.14, x) * smoothstep(1.0, 0.86, x);
          vec3 col = mix(uCol1, uCol2, smoothstep(0.1, 0.58, y));
          col = mix(col, uCol3, smoothstep(0.55, 0.96, y));
          col += vec3(0.28, 0.72, 1.0) * uResonance * 0.55;
          float alpha = rays * vMask * hMask * uOpacity * (1.0 + uResonance * 0.58 + uFlash * 0.5);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    }));
    const mesh = new THREE.Mesh(aGeo, aMat);
    mesh.position.set(0, sp.y, sp.z);
    group.add(mesh);
    auroraMats.push({ mat: aMat, baseOp: sp.op });
  });

  // 3.2 两座高耸铸铁守军烽火铁盆（创意亮点 ① 核心装置：x = -6.8 & x = 7.4, z = -2.5）
  const beacons = [];
  const beaconPositions = [
    { x: -6.8, z: -2.45 },
    { x: 7.4, z: -2.45 },
  ];

  function createBeaconFlameShader() {
    // P0-4：NormalBlending 琥珀橙→暖金多层清晰火舌 Shader（彻底杜绝 3 片 AdditiveBlending 叠加烧成死白一坨！）
    return tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uSurge: { value: 0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uSurge;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float h = uv.y;
          float sway = sin(uTime * 8.5 + h * 7.0) * (0.11 + uSurge * 0.22) * h;
          float pulse = 1.0 + sin(uTime * 12.0 - h * 5.0) * 0.08;
          p.x = p.x * pulse + sway;
          p.z = p.z * pulse + cos(uTime * 7.2 + h * 6.0) * 0.07 * h;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uSurge;
        varying vec2 vUv;
        void main() {
          float y = vUv.y;
          float cx = abs(vUv.x - 0.5) * 2.0;
          float n1 = 0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 6.5 - y * 12.0)
                   * cos(y * 10.0 - uTime * 9.0);
          float n2 = 0.5 + 0.5 * sin(vUv.x * 9.5 - y * 16.0 + uTime * 10.2);
          float width = mix(0.84, 0.09, pow(y, 0.72));
          float shape = smoothstep(width, width * 0.18, cx + (n1 - 0.5) * 0.34);
          float vFade = smoothstep(0.0, 0.11, y) * smoothstep(1.0, 0.24, y);
          // 琥珀深红 → 炽橙 → 暖金渐变，清晰火舌分叉、绝不中心烧白
          vec3 outerC = vec3(0.76, 0.15, 0.02);
          vec3 midC   = vec3(0.95, 0.44, 0.06);
          vec3 coreC  = vec3(1.00, 0.77, 0.24);
          vec3 col = mix(outerC, midC, smoothstep(0.14, 0.54, shape));
          col = mix(col, coreC, smoothstep(0.58, 0.96, shape * (1.0 - y * 0.46) * (0.80 + 0.20 * n2)));
          float alpha = clamp(shape * vFade * (0.76 + uSurge * 0.12), 0.0, 0.88);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(col * (0.86 + uSurge * 0.12), alpha);
        }
      `,
    }));
  }

  // P1-1 + P0-3：精雕八角哥特石座与微缩 8% 稳踩安全区的四足锻铁支架 + 竖向木条橡木火油桶
  const beaconPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.00),
    new THREE.Vector2(1.44, 0.00),
    new THREE.Vector2(1.42, 0.14),
    new THREE.Vector2(1.26, 0.24),
    new THREE.Vector2(1.22, 0.34),
    new THREE.Vector2(1.10, 0.40),
    new THREE.Vector2(1.06, 0.64),
    new THREE.Vector2(1.15, 0.72),
    new THREE.Vector2(1.08, 0.80),
    new THREE.Vector2(0.01, 0.80),
  ], 8));
  const beaconCharWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.woodPlanks?.('dark')?.map || null,
    normalMap: barkNorm,
    normalScale: new THREE.Vector2(1.1, 1.1),
    color: 0x1d1614,
    roughness: 0.94,
    metalness: 0.04,
  }));
  const barrelStaveTex = createBarrelStaveTextures(THREE, tracker);
  const barrelWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c5a40,
    map: barrelStaveTex.map,
    bumpMap: barrelStaveTex.bumpMap,
    bumpScale: 0.036,
    roughness: 0.84,
    metalness: 0.04,
  }));
  const barrelLidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c422f,
    map: barrelStaveTex.map,
    bumpMap: barrelStaveTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.86,
    metalness: 0.03,
  }));
  // 真实鼓腹桶身 + 顶唇内凹桶顶凹槽 LatheGeometry
  const oakBarrelGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.300, 0.00),
    new THREE.Vector2(0.326, 0.14),
    new THREE.Vector2(0.352, 0.34),
    new THREE.Vector2(0.356, 0.46),
    new THREE.Vector2(0.348, 0.60),
    new THREE.Vector2(0.322, 0.76),
    new THREE.Vector2(0.308, 0.86),
    new THREE.Vector2(0.282, 0.86), // 桶沿木壁厚
    new THREE.Vector2(0.278, 0.785), // 清晰下凹桶顶凹槽
    new THREE.Vector2(0.002, 0.785),
  ], 22));
  const beaconLogGeo = tracker.geo(new THREE.CylinderGeometry(0.09, 0.115, 1.28, 7));
  const emberChunkGeo = tracker.geo(new THREE.DodecahedronGeometry(0.16, 0));
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.028, 6, 6));

  beaconPositions.forEach((bp, idx) => {
    const bg = new THREE.Group();
    bg.name = `hulan_beacon_${idx}`;
    bg.position.set(bp.x, 0, bp.z);

    // 1. 精雕八角哥特石座（移除斜面上穿出的橙色八面体小棱锥块！石肋严密贴合八角腰身）
    const plinthMesh = new THREE.Mesh(beaconPlinthGeo, stoneFrostMat);
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    bg.add(plinthMesh);

    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + Math.PI / 8;
      const pilaster = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.40, 0.16)), stoneQuoinMat);
      pilaster.position.set(Math.cos(a) * 1.03, 0.50, Math.sin(a) * 1.03);
      pilaster.rotation.y = -a + Math.PI * 0.5;
      bg.add(pilaster);
    }

    // 2. P0-3：四足金属支架半径微缩 8%（脚掌中心 r = 0.82，最大外角 0.935m < 八角顶面内切安全半径 0.998m，零探边悬空！）
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.82, 0.79, sa * 0.82),
        new THREE.Vector3(ca * 0.70, 1.12, sa * 0.70),
        new THREE.Vector3(ca * 0.44, 1.56, sa * 0.44),
        new THREE.Vector3(ca * 0.58, 2.02, sa * 0.58),
        new THREE.Vector3(ca * 0.88, 2.52, sa * 0.88),
      ]);
      const legMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 18, 0.064, 8, false)), ironMat);
      legMesh.castShadow = true;
      bg.add(legMesh);

      // 涡卷内侧锻铁卷花托饰（同步微缩协调）
      const scrollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.45, 1.54, sa * 0.45),
        new THREE.Vector3(ca * 0.78, 1.72, sa * 0.78),
        new THREE.Vector3(ca * 0.89, 2.10, sa * 0.89),
        new THREE.Vector3(ca * 0.73, 2.20, sa * 0.73),
      ]);
      const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 14, 0.030, 6, false)), ironMat);
      bg.add(scrollMesh);

      // 足端锻铁锚座脚掌（100% 稳踩八角石台顶面安全区）
      const clawFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.11, 0.22)), ironMat);
      clawFoot.name = `beacon_${idx}_claw_foot_${i}`;
      clawFoot.position.set(ca * 0.82, 0.835, sa * 0.82);
      clawFoot.rotation.y = -a + Math.PI * 0.5;
      clawFoot.userData.isBeaconClawFoot = true;
      clawFoot.userData.radialDist = 0.82;
      clawFoot.userData.maxCornerRadius = Math.hypot(0.82 + 0.11, 0.095);
      bg.add(clawFoot);
    }

    // 铆钉束腰箍环与盆腹鎏金装饰环（同步微缩贴合）
    const waistCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.062, 8, 20)), ironMat);
    waistCollar.rotation.x = Math.PI * 0.5;
    waistCollar.position.y = 1.56;
    const bronzeBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.82, 0.042, 8, 22)), bronzeMat);
    bronzeBand.rotation.x = Math.PI * 0.5;
    bronzeBand.position.y = 2.24;
    bg.add(waistCollar, bronzeBand);
    for (let rv = 0; rv < 8; rv++) {
      const ra = (rv / 8) * Math.PI * 2;
      const r1 = new THREE.Mesh(rivetGeo, bronzeMat);
      r1.position.set(Math.cos(ra) * 0.52, 1.56, Math.sin(ra) * 0.52);
      const r2 = new THREE.Mesh(rivetGeo, bronzeMat);
      r2.position.set(Math.cos(ra) * 0.87, 2.24, Math.sin(ra) * 0.87);
      bg.add(r1, r2);
    }

    // 3. 宽口锻铁烽火笼盆 + 8 根哥特弧形铁艺肋爪
    const bowl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.94, 0.54, 0.72, 14)), ironMat);
    bowl.position.y = 2.32;
    bowl.castShadow = true;
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.072, 8, 22)), ironMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 2.66;
    const cageRibGeo = tracker.geo(new THREE.BoxGeometry(0.058, 0.78, 0.078));
    for (let r = 0; r < 8; r++) {
      const ra = (r / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(cageRibGeo, ironMat);
      rib.position.set(Math.cos(ra) * 0.86, 2.40, Math.sin(ra) * 0.86);
      rib.rotation.y = -ra;
      rib.rotation.z = -0.24;
      bg.add(rib);
    }
    bg.add(bowl, rim);

    // P1-1 + P0-4：粗犷炭黑巨柴 + 克制红热炭烬（emissiveIntensity 初始 0.68，峰值严格 <= 0.86 防烧白！）
    const ashLayer = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.82, 0.70, 0.14, 12)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e1918, roughness: 0.96 }))
    );
    ashLayer.position.y = 2.52;
    bg.add(ashLayer);

    const coalMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x260c05,
      emissive: 0xd9480f,
      emissiveIntensity: 0.68,
      roughness: 0.80,
      flatShading: true,
    }));
    // 5 根交错焦黑原木柴段 + 灼红焦端
    for (let lg = 0; lg < 5; lg++) {
      const la = (lg / 5) * Math.PI * 2 + idx * 0.5;
      const logMesh = new THREE.Mesh(beaconLogGeo, beaconCharWoodMat);
      logMesh.position.set(Math.cos(la) * 0.34, 2.68 + (lg % 2) * 0.06, Math.sin(la) * 0.34);
      logMesh.rotation.set(Math.sin(la) * 1.15, la, Math.cos(la) * 1.15);
      bg.add(logMesh);
    }
    // 14 块棱角分明的炽热余烬炭块
    for (let ec = 0; ec < 14; ec++) {
      const ea = (ec / 14) * Math.PI * 2 + (ec % 3) * 0.42;
      const er = ec < 4 ? 0.16 * ec * 0.4 : (0.24 + (ec % 4) * 0.13);
      const chunk = new THREE.Mesh(emberChunkGeo, coalMat);
      chunk.position.set(Math.cos(ea) * er, 2.58 + (ec < 5 ? 0.12 : 0.04) + (ec % 3) * 0.03, Math.sin(ea) * er);
      chunk.scale.set(0.85 + (ec % 3) * 0.32, 0.52 + (ec % 2) * 0.28, 0.78 + ((ec + 1) % 3) * 0.26);
      chunk.rotation.set(ec * 0.7, ea, ec * 0.45);
      bg.add(chunk);
    }

    // P0：圆木火油桶迁至西烽火台前西侧独立平地 (-0.82, 0, 2.30) => 世界 (-7.62, 0, -0.15)，
    // 距烽火台石座净距 >= 0.48m、距西大木箱堆净距 >= 0.85m、距拒马支腿 > 3.0m，彻底零穿模！
    if (idx === 0) {
      const barrelG = new THREE.Group();
      barrelG.name = 'beacon_oak_oil_barrel';
      barrelG.position.set(-0.82, 0, 2.30);

      const barrelBody = new THREE.Mesh(oakBarrelGeo, barrelWoodMat);
      barrelBody.castShadow = true;
      barrelBody.receiveShadow = true;
      barrelG.add(barrelBody);

      // 桶顶凹槽内拼接木板底盘与火油木塞
      const barrelHead = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.278, 20)), barrelLidMat);
      barrelHead.rotation.x = -Math.PI * 0.5;
      barrelHead.position.y = 0.788;
      const bungPlug = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.030, 0.042, 10)), timberDarkMat);
      bungPlug.position.set(0.09, 0.805, 0.06);
      const bungRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.008, 6, 12)), bronzeMat);
      bungRing.rotation.x = Math.PI * 0.5;
      bungRing.position.set(0.09, 0.795, 0.06);
      barrelG.add(barrelHead, bungPlug, bungRing);

      // 4 道紧贴鼓腹曲线的锻铁箍 + 每道 8 枚锻铁铆钉
      const hoopSpecs = [
        { y: 0.12, r: 0.328, tube: 0.017 },
        { y: 0.32, r: 0.354, tube: 0.019 },
        { y: 0.58, r: 0.352, tube: 0.019 },
        { y: 0.77, r: 0.324, tube: 0.017 },
      ];
      const barrelRivetGeo = tracker.geo(new THREE.SphereGeometry(0.014, 6, 6));
      for (const hs of hoopSpecs) {
        const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hs.r, hs.tube, 7, 24)), ironMat);
        hoop.rotation.x = Math.PI * 0.5;
        hoop.position.y = hs.y;
        barrelG.add(hoop);
        for (let rv = 0; rv < 8; rv++) {
          const rva = (rv / 8) * Math.PI * 2 + hs.y;
          const rMesh = new THREE.Mesh(barrelRivetGeo, bronzeMat);
          rMesh.position.set(Math.cos(rva) * (hs.r + hs.tube * 0.75), hs.y, Math.sin(rva) * (hs.r + hs.tube * 0.75));
          barrelG.add(rMesh);
        }
      }

      // 桶顶凹槽边缘轻柔薄雪
      const barrelSnow = new THREE.Mesh(createSoftSnowCapGeo(THREE, tracker, 0.30, 0.24, 0.048, 841), snowMat);
      barrelSnow.position.set(-0.08, 0.812, -0.07);
      barrelG.add(barrelSnow);
      bg.add(barrelG);
    }

    // 交叉火焰 Shader 膜 + 克制热浪体积光柱
    const flameMat = createBeaconFlameShader();
    const flameGroup = new THREE.Group();
    flameGroup.position.set(0, 2.58, 0);
    const fPlaneGeo = tracker.geo(new THREE.PlaneGeometry(1.65, 1.95, 8, 12));
    fPlaneGeo.translate(0, 0.975, 0);
    for (let k = 0; k < 3; k++) {
      const fm = new THREE.Mesh(fPlaneGeo, flameMat);
      fm.rotation.y = (k / 3) * Math.PI;
      flameGroup.add(fm);
    }
    bg.add(flameGroup);

    const heatShaft = H.createVolumetricShaft(tracker, {
      topR: 1.75,
      botR: 0.74,
      height: 10.5,
      color: 0xd9681c,
      opacity: 0.065,
    });
    heatShaft.mesh.position.set(0, 7.8, 0);
    bg.add(heatShaft.mesh);

    // P0-4：压低光晕精灵与点光源上限，杜绝中心烧成纯白一坨
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex?.glowDisc?.() || texLib?.softGlowDisc || null,
      color: 0xd96418,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 3.35, 0);
    halo.scale.set(2.55, 2.55, 1);
    bg.add(halo);

    const light = new THREE.PointLight(0xff7824, 2.2, 22, 1.55);
    light.position.set(0, 3.8, 0.8);
    bg.add(light);

    const cliffFireLight = new THREE.PointLight(0xff5e1a, 0.95, 32, 1.4);
    cliffFireLight.position.set(bp.x < 0 ? -3.0 : 3.2, 8.5, -5.5);
    bg.add(cliffFireLight);

    group.add(bg);
    beacons.push({
      group: bg,
      pos: bp,
      flameGroup,
      flameMat,
      coalMat,
      heatShaft,
      halo,
      haloMat,
      light,
      cliffFireLight,
    });
  });

  // 3.3 烽火漫天火星雨粒子系统（180 颗上升炽热火星，报警时喷薄漫卷全谷）
  const sparkCount = 180;
  const sparkPositions = new Float32Array(sparkCount * 3);
  const sparkMeta = [];
  for (let i = 0; i < sparkCount; i++) {
    const bIdx = i % 2;
    const bp = beaconPositions[bIdx];
    const metaItem = {
      bIdx,
      x: bp.x + (rng() - 0.5) * 1.1,
      y: 2.7 + rng() * 6.0,
      z: bp.z + (rng() - 0.5) * 1.1,
      vy: 1.4 + rng() * 2.8,
      vx: (rng() - 0.5) * 0.9,
      phase: rng() * Math.PI * 2,
    };
    sparkMeta.push(metaItem);
    sparkPositions[i * 3] = metaItem.x;
    sparkPositions[i * 3 + 1] = metaItem.y;
    sparkPositions[i * 3 + 2] = metaItem.z;
  }
  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  const sparkMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex?.leafSprite?.('ember') || null,
    color: 0xffb347,
    size: 0.42,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  group.add(sparkPoints);

  /* ==========================================================================
   * 阶段 4 · 创意化：极光霜墙九柱冰壁 + 艾诺雪花手帕标桩 + 古铜战角与声波雪崩
   * ========================================================================== */

  // 4.1 创意亮点 ②：魔导晶桩与 9 根破雪擎天透明蓝冰晶壁垒（P0-1：布设至桥东北侧无障碍雪脊 x = 5.55..10.95, z = -4.52..-4.78，严格避开裂谷/桥墩与东烽火台石座 r >= 2.30m）
  const iceWallGroup = new THREE.Group();
  group.add(iceWallGroup);

  // 魔导核心晶桩控制台（位于 x = 4.8, z = -1.35：三阶雕石八角台座 + 四爪古铜托臂 + 多面棱晶核心簇，彻底告别六棱柱+单八面体！）
  const pylonBase = new THREE.Group();
  pylonBase.position.set(4.8, 0, -1.35);
  const pylonStepA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.54, 0.64, 0.18, 8)), stoneQuoinMat);
  pylonStepA.position.y = 0.09;
  pylonStepA.receiveShadow = true;
  const pylonStepB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.40, 0.48, 0.34, 8)), stoneFrostMat);
  pylonStepB.position.y = 0.35;
  pylonStepB.castShadow = true;
  const pylonTopCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.45, 0.38, 0.10, 8)), stoneQuoinMat);
  pylonTopCollar.position.y = 0.57;
  const pylonBronzeBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.022, 6, 18)), bronzeMat);
  pylonBronzeBand.rotation.x = Math.PI * 0.5;
  pylonBronzeBand.position.y = 0.58;
  const pylonProngCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.58, 0),
    new THREE.Vector3(0.46, 0.88, 0),
    new THREE.Vector3(0.38, 1.24, 0),
  ]);
  const pylonProngGeo = tracker.geo(new THREE.TubeGeometry(pylonProngCurve, 10, 0.022, 6, false));
  for (let pk = 0; pk < 4; pk++) {
    const prong = new THREE.Mesh(pylonProngGeo, bronzeMat);
    prong.rotation.y = (pk / 4) * Math.PI * 2 + Math.PI * 0.25;
    pylonBase.add(prong);
  }
  pylonBase.add(pylonStepA, pylonStepB, pylonTopCollar, pylonBronzeBand);

  const pylonCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: iceCrystalMap,
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: iceCrystalRough,
    emissiveMap: iceCrystalEmis,
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.62,
    roughness: 0.08,
    metalness: 0.10,
    transmission: 0,
    ior: 1.31,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.9,
    flatShading: true,
  }));
  const pylonCrystal = new THREE.Group();
  pylonCrystal.position.set(4.8, 1.38, -1.35);
  const pylonMainTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.24, 0.62, 6)), pylonCrystalMat);
  pylonMainTop.position.y = 0.44;
  const pylonMainBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.26, 0.30, 6)), pylonCrystalMat);
  const pylonMainBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.0, 0.56, 6)), pylonCrystalMat);
  pylonMainBot.position.y = -0.41;
  pylonCrystal.add(pylonMainTop, pylonMainBody, pylonMainBot);
  for (let sn = 0; sn < 3; sn++) {
    const sa = (sn / 3) * Math.PI * 2 + 0.4;
    const sideShard = new THREE.Mesh(createCrystalSpireGeo(THREE, tracker, 0.095, 0.58, 931 + sn * 13), pylonCrystalMat);
    sideShard.position.set(Math.cos(sa) * 0.22, -0.18, Math.sin(sa) * 0.22);
    sideShard.rotation.set(Math.sin(sa) * 0.28, sa, -Math.cos(sa) * 0.28);
    pylonCrystal.add(sideShard);
  }
  const pylonRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.56, 0.036, 8, 28)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72 }))
  );
  pylonRing.position.set(4.8, 1.38, -1.35);
  pylonRing.rotation.x = Math.PI * 0.42;
  iceWallGroup.add(pylonBase, pylonCrystal, pylonRing);

  // 地面魔导符文阵投影面（默认空闲态隐藏，仅展开极光霜墙时柔光显现，杜绝裸露地面蓝圈）
  const runeFloorMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: runeTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const runeFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.2, 2.2)), runeFloorMat);
  runeFloor.rotation.x = -Math.PI * 0.5;
  runeFloor.position.set(4.8, 0.04, -1.35);
  runeFloor.visible = false;
  iceWallGroup.add(runeFloor);

  // 9 根多切面折射感棱晶冰壁垒（升级 createCrystalSpireGeo 取代光秃六棱柱，底部改 3 枚多面冰棱碎冠集群！）
  const iceWallMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: iceCrystalMap,
    normalMap: iceCrystalNorm,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: iceCrystalRough,
    emissiveMap: iceCrystalEmis,
    color: 0x9ceeff,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.52,
    roughness: 0.07,
    metalness: 0.12,
    transmission: 0,
    ior: 1.31,
    reflectivity: 0.96,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.86,
    flatShading: true,
  }));
  const iceWallPillars = [];
  const wallBladeGeos = [
    createCrystalSpireGeo(THREE, tracker, 0.52, 4.65, 951),
    createCrystalSpireGeo(THREE, tracker, 0.48, 4.45, 967),
    createCrystalSpireGeo(THREE, tracker, 0.54, 4.80, 983),
  ];
  const wallCollarShardGeo = createCrystalSpireGeo(THREE, tracker, 0.24, 0.92, 997);
  for (let i = 0; i < 9; i++) {
    const frac = i / 8; // 0..1
    const px = 5.55 + frac * 5.40;
    const pz = -4.52 - Math.sin(frac * Math.PI) * 0.26;
    const targetH = 0.72 + Math.sin(frac * Math.PI) * 0.48 + (i % 2 === 0 ? 0.14 : -0.06);
    const pillar = new THREE.Mesh(wallBladeGeos[i % wallBladeGeos.length], iceWallMat);
    pillar.position.set(px, -4.6, pz);
    pillar.rotation.set((rng() - 0.5) * 0.14, rng() * Math.PI, (frac - 0.5) * 0.16);
    pillar.scale.set(0.88 + (i % 3) * 0.12, targetH, 0.82);
    pillar.visible = false;
    iceWallGroup.add(pillar);

    // 底部 3 枚交错破雪棱晶簇冠（取代单圆锥）
    const collar = new THREE.Group();
    collar.position.set(px, -0.8, pz + 0.08);
    for (let ck = 0; ck < 3; ck++) {
      const ca = (ck / 3) * Math.PI * 2 + i * 0.5;
      const sh = new THREE.Mesh(wallCollarShardGeo, sharpIceMat);
      sh.position.set(Math.cos(ca) * 0.22, -0.18, Math.sin(ca) * 0.20);
      sh.rotation.set(Math.sin(ca) * 0.36, ca, -Math.cos(ca) * 0.36);
      sh.scale.setScalar(0.75 + ck * 0.14);
      collar.add(sh);
    }
    collar.visible = false;
    iceWallGroup.add(collar);

    iceWallPillars.push({
      mesh: pillar,
      collar,
      targetY: -0.25,
      hiddenY: -5.2,
      delay: Math.abs(i - 4) * 0.085,
      progress: 0,
    });
  }

  // 贯穿九柱冰壁的流光极光符文冰幕 Shader
  const frostCurtainMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpen: { value: 0 },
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
      uniform float uOpen;
      varying vec2 vUv;
      void main() {
        if (uOpen < 0.01) discard;
        float scan = 0.5 + 0.5 * sin(vUv.y * 22.0 - uTime * 3.8 + sin(vUv.x * 16.0) * 1.4);
        float hex = 0.5 + 0.5 * cos(vUv.x * 42.0 + vUv.y * 18.0 - uTime * 2.1);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x)
                   * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        vec3 col = mix(vec3(0.18, 0.76, 0.98), vec3(0.55, 0.96, 0.88), scan * 0.65);
        float alpha = edge * (0.28 + scan * 0.34 + hex * 0.18) * uOpen * 0.68;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const frostCurtain = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.8, 3.6)), frostCurtainMat);
  frostCurtain.position.set(8.25, 1.85, -4.68);
  frostCurtain.visible = false;
  iceWallGroup.add(frostCurtain);

  const iceWallLight = new THREE.PointLight(0x38bdf8, 0, 18, 1.5);
  iceWallLight.position.set(8.25, 2.8, -3.5);
  iceWallGroup.add(iceWallLight);

  // P0-7：微交互 ③——艾诺的精细折垂三角绣帕与风霜路标桩（迁至 x = -3.85, z = 1.35 彻底避开桥墩剪影遮挡！）
  const hankyGroup = new THREE.Group();
  hankyGroup.position.set(-3.85, 0, 1.35);

  // 光滑 PBR 覆雪寒岩巨砾（平滑细分高模，绝非粗棱多面体块！）
  const hankyBoulderGeo = tracker.geo(new THREE.IcosahedronGeometry(0.48, 2));
  const hbPos = hankyBoulderGeo.attributes.position;
  for (let i = 0; i < hbPos.count; i++) {
    const vx = hbPos.getX(i);
    const vy = hbPos.getY(i);
    const vz = hbPos.getZ(i);
    const n = 1.0 + 0.10 * Math.sin(vx * 5.2 + vz * 3.8) + 0.07 * Math.cos(vy * 6.4 - vx * 4.1);
    hbPos.setXYZ(i, vx * 1.28 * n, vy * 0.64 * n, vz * 1.06 * n);
  }
  hbPos.needsUpdate = true;
  hankyBoulderGeo.computeVertexNormals();
  const hankyRock = new THREE.Mesh(hankyBoulderGeo, stoneFrostMat);
  hankyRock.position.set(-0.18, 0.18, 0.04);
  hankyRock.castShadow = true;
  hankyRock.receiveShadow = true;

  // 贴合岩顶的柔滑覆雪绒毯
  const hankyRockSnow = new THREE.Mesh(hankyBoulderGeo, snowMat);
  hankyRockSnow.scale.set(0.94, 0.58, 0.90);
  hankyRockSnow.position.set(-0.18, 0.30, 0.02);

  // 风化木质巡逻路标桩（削顶锥帽 + 锻铁箍 + 冰蓝安全刻痕）
  const stakeGrp = new THREE.Group();
  stakeGrp.position.set(0.14, 0, 0);
  stakeGrp.rotation.z = -0.09;
  const stakePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.074, 1.26, 8)), timberDarkMat);
  stakePost.position.y = 0.60;
  stakePost.castShadow = true;
  const stakeCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.056, 0.12, 8)), timberSnowMat);
  stakeCap.position.y = 1.29;
  const stakeSnowTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 8, 6)), snowMat);
  stakeSnowTip.scale.set(1.0, 0.5, 1.0);
  stakeSnowTip.position.y = 1.32;
  const stakeFerrule = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.060, 0.012, 6, 14)), ironMat);
  stakeFerrule.rotation.x = Math.PI * 0.5;
  stakeFerrule.position.y = 0.72;
  const notchMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.45,
  }));
  const notch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.014, 6, 14)), notchMat);
  notch.rotation.x = Math.PI * 0.5;
  notch.position.y = 0.84;
  stakeGrp.add(stakePost, stakeCap, stakeSnowTip, stakeFerrule, notch);

  // 优雅系结的冰蓝丝带结 + 垂坠柔皱三角绣花手帕
  const hankyMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: hankyTex,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.16,
    side: THREE.DoubleSide,
    roughness: 0.58,
  }));
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    roughness: 0.46,
    side: THREE.DoubleSide,
  }));

  const tieWrap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.018, 8, 16)), ribbonMat);
  tieWrap.rotation.x = Math.PI * 0.5;
  tieWrap.position.set(0.24, 1.04, 0.0);
  const knotCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), ribbonMat);
  knotCore.position.set(0.30, 1.04, 0.03);

  // 构造自然对角折叠垂落的三角布面几何（从右上结口平滑垂落并含细腻布褶起伏）
  const hankySegs = 10;
  const hankyVerts = [];
  const hankyUvs = [];
  const hankyIdx = [];
  for (let iy = 0; iy <= hankySegs; iy++) {
    const v = iy / hankySegs; // 0 = 结口，1 = 垂尖
    const halfSpan = Math.sin(Math.pow(v, 0.65) * Math.PI * 0.88) * 0.23;
    for (let ix = 0; ix <= hankySegs; ix++) {
      const u = ix / hankySegs; // 0..1 宽向
      const s = u * 2.0 - 1.0; // -1..+1
      const px = v * 0.28 + s * halfSpan * 0.62;
      const py = -Math.pow(v, 1.18) * 0.42 - Math.abs(s) * v * 0.04;
      const pleat = Math.sin(s * Math.PI * 2.5 + v * 3.0) * 0.034 * v + (1.0 - s * s) * 0.035 * v;
      const pz = s * halfSpan * 0.46 + pleat;
      hankyVerts.push(px, py, pz);
      hankyUvs.push(0.5 + (u - 0.5) * (0.2 + 0.8 * v), 1.0 - v);
    }
  }
  const stride = hankySegs + 1;
  for (let iy = 0; iy < hankySegs; iy++) {
    for (let ix = 0; ix < hankySegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      hankyIdx.push(a, c, b, b, c, d);
    }
  }
  const hankyGeo = tracker.geo(new THREE.BufferGeometry());
  hankyGeo.setAttribute('position', new THREE.Float32BufferAttribute(hankyVerts, 3));
  hankyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(hankyUvs, 2));
  hankyGeo.setIndex(hankyIdx);
  hankyGeo.computeVertexNormals();

  const hankyMesh = new THREE.Mesh(hankyGeo, hankyMat);
  hankyMesh.position.set(0.30, 1.04, 0.03);
  hankyMesh.rotation.y = 0.22;
  hankyMesh.castShadow = true;

  // 两缕轻飘短丝带尾
  const tailGeo = tracker.geo(new THREE.PlaneGeometry(0.036, 0.18, 2, 4));
  tailGeo.translate(0, -0.09, 0);
  const tailL = new THREE.Mesh(tailGeo, ribbonMat);
  tailL.position.set(0.01, -0.01, 0.018);
  tailL.rotation.set(0.18, 0.3, 0.38);
  const tailR = new THREE.Mesh(tailGeo, ribbonMat);
  tailR.position.set(0.02, -0.01, -0.012);
  tailR.rotation.set(-0.15, -0.2, 0.62);
  hankyMesh.add(tailL, tailR);

  // 检视时绽放的柔和冰晶微光环 + 24 颗环绕升腾雪花微尘（InstancedMesh 复用 dummy）
  const hankyHaloMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const hankyHalo = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.82, 24)), hankyHaloMat);
  hankyHalo.rotation.x = -Math.PI * 0.5;
  hankyHalo.position.set(0.12, 0.08, 0);

  const hankyMoteCount = 24;
  const hankyMoteMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hankyMotes = new THREE.InstancedMesh(
    tracker.geo(new THREE.OctahedronGeometry(0.055, 0)),
    hankyMoteMat,
    hankyMoteCount
  );
  hankyMotes.visible = false;
  hankyGroup.add(hankyRock, hankyRockSnow, stakeGrp, tieWrap, knotCore, hankyMesh, hankyHalo, hankyMotes);
  group.add(hankyGroup);

  // P0-1 + P0-4：极北轻盈斜掠暴风雪微粒系统（砍半最大尺寸 + 内置 camDist < 3.0m 近相机裁剪淡出，彻底根除贴脸巨型白雪花雾斑！）
  const driftCount = 180;
  const driftPos = new Float32Array(driftCount * 3);
  const driftSizes = new Float32Array(driftCount);
  const driftPhases = new Float32Array(driftCount);
  const driftData = [];
  for (let i = 0; i < driftCount; i++) {
    const isHighFlurry = i >= 72;
    const it = {
      x: (rng() - 0.5) * 44,
      y: isHighFlurry ? (1.2 + rng() * 11.5) : (0.18 + rng() * 1.45),
      z: isHighFlurry ? (-10.5 + rng() * 13.0) : (-3.4 + rng() * 5.4),
      spdX: (isHighFlurry ? 3.2 : 4.2) + rng() * 3.8,
      spdY: isHighFlurry ? -(1.35 + rng() * 1.65) : -(0.22 + rng() * 0.35),
      isHigh: isHighFlurry,
      phase: rng() * Math.PI * 2,
    };
    driftData.push(it);
    driftPos[i * 3] = it.x;
    driftPos[i * 3 + 1] = it.y;
    driftPos[i * 3 + 2] = it.z;
    // 尺寸严格砍半以上（细碎清透雪粒）
    driftSizes[i] = isHighFlurry ? (1.8 + rng() * 2.1) : (1.5 + rng() * 1.8);
    driftPhases[i] = it.phase;
  }
  const driftGeo = tracker.geo(new THREE.BufferGeometry());
  driftGeo.setAttribute('position', new THREE.BufferAttribute(driftPos, 3));
  driftGeo.setAttribute('aSize', new THREE.BufferAttribute(driftSizes, 1));
  driftGeo.setAttribute('aPhase', new THREE.BufferAttribute(driftPhases, 1));
  const driftPixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const driftMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.44 },
      uPixelRatio: { value: driftPixelRatio },
      uNearFadeStart: { value: 3.0 },
      uNearFadeEnd: { value: 4.8 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uNearFadeStart;
      uniform float uNearFadeEnd;
      varying float vAlpha;
      varying float vShimmer;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float camDist = length(mvPos.xyz);
        // P0-4：严格近相机裁剪淡出（camDist < 3.0m 彻底淡隐，杜绝任何镜头贴脸巨型白斑！）
        float nearFade = smoothstep(uNearFadeStart * 0.72, uNearFadeEnd, camDist);
        if (camDist < 2.2) {
          vAlpha = 0.0;
          gl_PointSize = 0.0;
        } else {
          float dist = max(3.6, -mvPos.z);
          gl_PointSize = clamp(aSize * uPixelRatio * (10.5 / (dist + 3.2)), 1.1 * uPixelRatio, 5.2 * uPixelRatio);
          vAlpha = nearFade * (0.65 + 0.35 * sin(uTime * 2.6 + aPhase));
        }
        vShimmer = 0.5 + 0.5 * sin(uTime * 3.4 + aPhase * 1.9);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vAlpha;
      varying float vShimmer;
      void main() {
        if (vAlpha <= 0.01) discard;
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 18.0);
        float rim = smoothstep(0.48, 0.10, d) * 0.45;
        float alpha = clamp((core * 0.78 + rim * 0.32) * vAlpha * uOpacity, 0.0, 0.72);
        if (alpha < 0.01) discard;
        vec3 col = mix(vec3(0.84, 0.93, 1.0), vec3(0.96, 0.99, 1.0), vShimmer * 0.55);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const driftPoints = new THREE.Points(driftGeo, driftMat);
  driftPoints.name = 'ice_canyon_blizzard_snow_particles';
  driftPoints.userData.isBlizzardSnow = true;
  driftPoints.userData.nearFadeStart = 3.0;
  group.add(driftPoints);

  // 4.3 微交互 ④：精雕赫兰守军东侧冰崖古铜战角架（寒石基墩 + 榫卯原木门架 + 一体曲面放样古铜巨号 + 双铁悬链！）
  const hornStand = new THREE.Group();
  hornStand.position.set(11.4, 0, -2.05);
  const hornFootingGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.22, 0.44));
  const hornBraceGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.48, 0.08));
  [-0.58, 0.58].forEach((hx) => {
    const foot = new THREE.Mesh(hornFootingGeo, stoneQuoinMat);
    foot.position.set(hx, 0.09, 0);
    foot.receiveShadow = true;
    const hPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.098, 2.12, 8)), timberDarkMat);
    hPost.position.set(hx, 1.08, 0);
    hPost.castShadow = true;
    const hCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.16, 4)), ironMat);
    hCap.rotation.y = Math.PI * 0.25;
    hCap.position.set(hx, 2.22, 0);
    const knee = new THREE.Mesh(hornBraceGeo, timberDarkMat);
    knee.position.set(hx * 0.70, 1.82, 0);
    knee.rotation.z = hx > 0 ? 0.72 : -0.72;
    hornStand.add(foot, hPost, hCap, knee);
  });
  const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.14, 0.17)), timberDarkMat);
  hBar.position.set(0, 2.02, 0);
  hBar.castShadow = true;
  const hBarSnow = new THREE.Mesh(createSoftSnowCapGeo(THREE, tracker, 1.44, 0.20, 0.065, 891), snowMat);
  hBarSnow.position.set(0, 2.10, 0);
  hornStand.add(hBar, hBarSnow);

  // 一体光滑曲面放样弯曲古铜战角（彻底替代 4 节生硬拼接圆筒！含扩口号钟唇边、符文冰箍与锻铁悬链）
  const hornPivot = new THREE.Group();
  hornPivot.position.set(0, 1.96, 0);
  const hornDropY = -0.40;
  const hornCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, hornDropY + 0.18, 0),
    new THREE.Vector3(-0.30, hornDropY + 0.05, 0),
    new THREE.Vector3(0.05,  hornDropY - 0.01, 0),
    new THREE.Vector3(0.42,  hornDropY + 0.04, 0),
    new THREE.Vector3(0.74,  hornDropY + 0.17, 0),
  ]);
  const buildCurvedHornGeo = () => {
    const tSegs = 26;
    const rSegs = 16;
    const frames = hornCurve.computeFrenetFrames(tSegs, false);
    const pos = [];
    const uv = [];
    const idx = [];
    const pt = new THREE.Vector3();
    const vx = new THREE.Vector3();
    for (let i = 0; i <= tSegs; i++) {
      const t = i / tSegs;
      hornCurve.getPointAt(t, pt);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      // 指数渐扩古铜战号管径 + 末尾钟口反卷扩唇
      const flare = t > 0.84 ? Math.pow((t - 0.84) / 0.16, 2.0) * 0.095 : 0;
      const rad = 0.036 + Math.pow(t, 1.85) * 0.195 + flare;
      for (let j = 0; j <= rSegs; j++) {
        const phi = (j / rSegs) * Math.PI * 2;
        vx.copy(pt).addScaledVector(N, Math.cos(phi) * rad).addScaledVector(B, Math.sin(phi) * rad);
        pos.push(vx.x, vx.y, vx.z);
        uv.push(t, j / rSegs);
      }
    }
    const stride = rSegs + 1;
    for (let i = 0; i < tSegs; i++) {
      for (let j = 0; j < rSegs; j++) {
        const a = i * stride + j;
        const b = a + stride;
        const c = b + 1;
        const d = a + 1;
        idx.push(a, b, c, a, c, d);
      }
    }
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const hornBody = new THREE.Mesh(buildCurvedHornGeo(), bronzeMat);
  hornBody.castShadow = true;
  // 号口吹嘴 + 号钟锻铁镶边箍 + 发光冰纹带
  const hornMouthpiece = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.012, 6, 14)), ironMat);
  hornMouthpiece.position.set(-0.63, hornDropY + 0.18, 0);
  hornMouthpiece.rotation.set(0, Math.PI * 0.5, -0.35);
  const hornBellRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.022, 8, 24)), ironMat);
  hornBellRim.position.set(0.74, hornDropY + 0.17, 0);
  hornBellRim.rotation.set(0, Math.PI * 0.5, 0.36);
  const hornIceBand = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.165, 0.026, 8, 20)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.72 }))
  );
  hornIceBand.position.set(0.36, hornDropY + 0.03, 0);
  hornIceBand.rotation.set(0, Math.PI * 0.5, 0.14);
  hornPivot.add(hornBody, hornMouthpiece, hornBellRim, hornIceBand);

  // 左右双锻铁悬链（抱梁铁箍 + 交错垂直铁链环 + 抱角铁环，严密连接上方门梁 hBar 与战角管身）
  const hornChainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.0065, 6, 10));
  [
    { x: -0.32, hornY: hornDropY + 0.055, collarR: 0.068 },
    { x: 0.36, hornY: hornDropY + 0.030, collarR: 0.175 },
  ].forEach((ch) => {
    // 门梁锻铁抱箍（精确锚固于 hornStand 上方门梁 hBar y = 2.02 处）
    const beamClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.16, 0.19)), ironMat);
    beamClamp.position.set(ch.x, 2.02, 0);
    hornStand.add(beamClamp);
    const beamEye = new THREE.Mesh(hornChainLinkGeo, ironMat);
    beamEye.position.set(ch.x, 1.95, 0);
    hornStand.add(beamEye);

    // 战角抱箍
    const hornCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ch.collarR, 0.014, 6, 14)), ironMat);
    hornCollar.rotation.y = Math.PI * 0.5;
    hornCollar.position.set(ch.x, ch.hornY, 0);
    hornPivot.add(hornCollar);

    // 多节交错垂直铁链环连接横梁吊环与战角顶缘
    const topY = -0.01;
    const botY = ch.hornY + ch.collarR;
    const linkCount = Math.max(4, Math.round((topY - botY) / 0.036));
    for (let li = 0; li <= linkCount; li++) {
      const ly = THREE.MathUtils.lerp(topY, botY, li / linkCount);
      const link = new THREE.Mesh(hornChainLinkGeo, ironMat);
      link.position.set(ch.x, ly, 0);
      if (li % 2 === 1) link.rotation.y = Math.PI * 0.5;
      hornPivot.add(link);
    }
  });
  hornStand.add(hornPivot);
  group.add(hornStand);

  // 号角扩散的 3 道青白色声波冲击光环
  const sonicWaves = [];
  for (let i = 0; i < 3; i++) {
    const wMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xcffafe,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const wMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.65, 0.92, 32)), wMat);
    wMesh.position.set(11.4, 1.85, -1.6);
    wMesh.visible = false;
    group.add(wMesh);
    sonicWaves.push({ mesh: wMesh, mat: wMat, age: -1, delay: i * 0.28 });
  }

  // 崖顶震落雪崩粉雪粒子系统（160 颗细碎雪瀑，平时隐匿，吹号时倾泻而下，控制尺寸防糊屏）
  const avalCount = 160;
  const avalPos = new Float32Array(avalCount * 3);
  const avalData = [];
  for (let i = 0; i < avalCount; i++) {
    const orig = cliffAvalancheOrigins[i % cliffAvalancheOrigins.length] || { x: 0, y: 16, z: -10 };
    const item = {
      ox: orig.x + (rng() - 0.5) * 4.5,
      oy: orig.y + (rng() - 0.5) * 2.5,
      oz: orig.z + (rng() - 0.5) * 2.0,
      x: orig.x,
      y: -20,
      z: orig.z,
      vx: (rng() - 0.5) * 2.2,
      vy: -(4.2 + rng() * 5.8),
      vz: 0.6 + rng() * 2.4,
      life: 0,
      maxLife: 2.2 + rng() * 1.8,
    };
    avalData.push(item);
    avalPos[i * 3] = item.x;
    avalPos[i * 3 + 1] = item.y;
    avalPos[i * 3 + 2] = item.z;
  }
  const avalGeo = tracker.geo(new THREE.BufferGeometry());
  avalGeo.setAttribute('position', new THREE.BufferAttribute(avalPos, 3));
  const avalMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex?.leafSprite?.('snow') || null,
    color: 0xf0f9ff,
    size: 0.30,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  }));
  const avalPoints = new THREE.Points(avalGeo, avalMat);
  avalPoints.visible = false;
  group.add(avalPoints);

  /* ==========================================================================
   * 出口锚点（严格调用 H.buildPortalsFromMeta）与 4 个微交互
   * P0-2：默认空闲态 100% 隐藏全部 FloorMarker（visible = false, uOpacity = 0），100% 保留触发功能！
   * ========================================================================== */
  function silenceFloorMarker(mk) {
    if (!mk || !mk.group) return;
    mk.group.visible = false;
    mk.group.userData.isFloorMarker = true;
    if (mk.ring) {
      mk.ring.visible = false;
      if (mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
        mk.ring.material.uniforms.uOpacity.value = 0;
      }
    }
    if (mk.gem) mk.gem.visible = false;
    mk.group.traverse((ch) => {
      ch.visible = false;
      if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ch.material.uniforms.uOpacity.value = 0;
      }
    });
  }

  const portalOverrides = {
    northwind_tavern: { x: -17.2, z: 0.6, spawnX: -15.2, spawnZ: 0.8, radius: 2.25, color: 0xffb36c },
    wind_god_altar: { x: 0.2, z: -2.0, spawnX: 0.2, spawnZ: -0.3, radius: 2.2, color: 0x38bdf8 },
    requiem_basin: { x: 17.2, z: 0.2, spawnX: 15.2, spawnZ: 0.5, radius: 2.25, color: 0x818cf8 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  for (let i = 0; i < markers.length; i++) silenceFloorMarker(markers[i]);
  // 默认出生点置于栈道西侧视野极佳处，一眼尽览冰隙铁桥、烽火、极光与艾诺！
  spawns.default = [-8.6, 0.9];

  // 互动运行时状态变量
  let beaconAlertLevel = 0; // 0 = 常规守军警戒火，1.0 = 点火报警狂燃高潮
  let beaconSurgeTimer = 0;
  let beaconTriggerCount = 0;

  let iceWallActive = false;
  let iceWallOpen = 0; // 0..1 平滑展开进度

  let hankyInspectGlow = 0;
  let hornEchoTimer = 0;
  let avalancheActive = 0;

  // 触发崖顶雪崩粉雪下落辅助函数
  function triggerAvalancheBurst() {
    avalancheActive = 1.0;
    avalPoints.visible = true;
    for (let i = 0; i < avalCount; i++) {
      const d = avalData[i];
      d.x = d.ox;
      d.y = d.oy;
      d.z = d.oz;
      d.life = d.maxLife * (0.65 + rng() * 0.45);
    }
  }

  // 4 个微交互定义（全部坐标严格位于 walkBounds 内，FloorMarker 默认空闲态 100% 隐藏）
  const interactMarkers = [];
  const interactSpecs = [
    {
      id: 'ignite_war_beacons',
      label: '前线烽火台点火报警',
      prompt: '按 [E] 倾倒火油 · 点燃前线双烽火台',
      x: -6.8,
      z: -0.8,
      radius: 2.35,
      color: 0xff7a2f,
      onInteract(actCtx) {
        beaconTriggerCount++;
        beaconAlertLevel = 1.0;
        beaconSurgeTimer = 18.0;
        actCtx.playSfx('fire');
        actCtx.playSfx('thunder');
        actCtx.triggerAtmospherePulse({ color: 0xff6b2b, intensity: 4.2, x: -6.8, y: 5.2, z: -1.6 });
        if (beaconTriggerCount === 1) {
          actCtx.notify(
            '火油倾入铸铁盆的刹那，两道四米高的炽金火柱轰然冲破暴雪！千仞蓝白冰川在冰与火的交替光潮中骤然苏醒——「赫兰防线，全员戒备！」',
            4600
          );
        } else {
          actCtx.notify(
            '再添一桶滚烫火油，双烽火台烈焰翻腾着直卷极光天幕，漫天火星雨化作温暖屏障驱散极北刺骨寒意！',
            4200
          );
        }
      },
    },
    {
      id: 'raise_aurora_icewall',
      label: '极光霜墙协防演练',
      prompt: '按 [E] 注入冰系魔力 · 展开/收拢极光霜墙',
      x: 4.8,
      z: -0.5,
      radius: 2.35,
      color: 0x38bdf8,
      onInteract(actCtx) {
        iceWallActive = !iceWallActive;
        if (typeof chasmWater.triggerWave === 'function') {
          chasmWater.triggerWave(0.4, -1.8, { strength: iceWallActive ? 1.15 : 0.75 });
        }
        if (iceWallActive) {
          actCtx.playSfx('crystal');
          actCtx.playSfx('magic');
          actCtx.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 4.2, x: 4.8, y: 3.6, z: -1.6 });
          actCtx.notify(
            '希尔维亚指尖冰光轻点晶桩——伴随清冽晶鸣，九根透明蓝冰晶壁垒破雪擎天而起，流光霜幕与高空极光同频共振！',
            4600
          );
        } else {
          actCtx.playSfx('crystal');
          actCtx.playSfx('wind');
          actCtx.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: 4.8, y: 2.4, z: -1.6 });
          actCtx.notify(
            '冰系魔力轻缓收回，九柱极光霜墙化作漫天银蓝晶雾沉回冻土之下，魔导晶桩重归静谧待命。',
            3800
          );
        }
      },
    },
    {
      id: 'inspect_aino_handkerchief',
      label: '检视雪中艾诺的雪花手帕与巡逻标记',
      prompt: '按 [E] 俯身检视雪中雪花手帕与巡逻标记',
      x: -3.55,
      z: 1.25,
      radius: 1.95,
      color: 0xbae6fd,
      onInteract(actCtx) {
        hankyInspectGlow = 1.0;
        actCtx.playSfx('chime');
        actCtx.playSfx('paper');
        actCtx.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 3.8, x: -3.85, y: 1.4, z: 1.35 });
        actCtx.notify(
          '标桩上系着一块绣着细密冰蓝雪花的素白手帕，木身刻着赫兰巡逻安全暗记——艾诺早已默默顶着暴雪在前方替你探明险路。',
          4600
        );
      },
    },
    {
      id: 'blow_hulan_horn',
      label: '吹响赫兰守军号角',
      prompt: '按 [E] 举起古铜冰纹战角 · 吹响赫兰号角',
      x: 11.4,
      z: -0.9,
      radius: 2.25,
      color: 0x67e8f9,
      onInteract(actCtx) {
        hornEchoTimer = 4.6;
        for (const sw of sonicWaves) {
          sw.age = -sw.delay;
          sw.mesh.visible = true;
        }
        triggerAvalancheBurst();
        if (typeof chasmWater.triggerWave === 'function') {
          chasmWater.triggerWave(-0.6, -1.4, { strength: 1.1 });
          chasmWater.triggerWave(1.5, -0.2, { strength: 0.95 });
        }
        actCtx.playSfx('organ');
        actCtx.playSfx('wind');
        actCtx.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.0, x: 11.4, y: 3.2, z: -1.5 });
        actCtx.notify(
          '苍凉浑厚的战角长鸣刺破极北风雪，三道青白声波回荡千仞冰崖！崖顶积雪扑簌震落如银瀑倾泻，四面赫兰战旗在疾风中猎猎狂舞！',
          4600
        );
      },
    },
  ];

  const interactables = interactSpecs.map((spec) => {
    const mk = H.createFloorMarker(tracker, { color: spec.color, radius: 0.65, isPortal: false, opacity: 0 });
    mk.group.position.set(spec.x, 0, spec.z);
    silenceFloorMarker(mk);
    group.add(mk.group);
    interactMarkers.push(mk);
    return {
      id: spec.id,
      label: spec.label,
      prompt: spec.prompt,
      x: spec.x,
      z: spec.z,
      radius: spec.radius,
      onInteract: spec.onInteract,
    };
  });

  // NPC 艾诺前线彩蛋（位置严格落在 walkBounds 内，紧邻西侧哨塔安全哨位）
  const npcs = [
    {
      spriteId: 'aino',
      name: '艾诺',
      x: -11.6,
      z: -0.6,
      height: 2.38,
      facing: 1,
      greeting: '风雪越来越急了，魔剑士。别离烽火太远——前面的冰谷和风崖，可不是闹着玩的。',
    },
  ];

  // P1-1：希尔维亚与守卫艾诺双靴正下方深冷蓝灰双椭圆 Contact AO（核心 opacity = 0.60, depthWrite = false，根除冰面轻飘贴纸感）
  const dualBootAoTex = createDualBootContactAoTex(THREE, tracker);
  function createCharacterDualBootAO(tag, initX, initZ, scaleW = 0.96, scaleD = 0.44) {
    const cg = new THREE.Group();
    cg.name = `${tag}_dual_boot_contact_ao`;
    cg.position.set(initX, 0.017, initZ);
    cg.userData.isDualBootContactAO = true;
    cg.userData.character = tag;

    const coreMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0b182e,
      map: dualBootAoTex,
      transparent: true,
      opacity: 0.60,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }));
    const coreGeo = tracker.geo(new THREE.PlaneGeometry(scaleW, scaleD));
    coreGeo.rotateX(-Math.PI * 0.5);
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.name = `${tag}_dual_boot_core`;
    coreMesh.renderOrder = 2;
    cg.add(coreMesh);

    // 紧贴左、右靴底的独立双深椭圆接地核（保障双靴位置在无贴图退化场景下同样扎实双点接地）
    const singleBootGeo = tracker.geo(new THREE.CircleGeometry(0.145, 16));
    singleBootGeo.rotateX(-Math.PI * 0.5);
    singleBootGeo.scale(1.05, 1.0, 0.58);
    const singleBootMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x091529,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    }));
    for (const bx of [-0.155, 0.155]) {
      const bootOval = new THREE.Mesh(singleBootGeo, singleBootMat);
      bootOval.position.set(bx, 0.002, 0.01);
      bootOval.renderOrder = 2;
      cg.add(bootOval);
    }

    group.add(cg);
    return { group: cg, coreMat, singleBootMat };
  }

  const sylviaBootAO = createCharacterDualBootAO('sylvia', spawns.default[0], spawns.default[1], 0.94, 0.44);
  const ainoBootAO = createCharacterDualBootAO('aino', -11.6, -0.6, 0.98, 0.46);

  // 预分配干燥极寒环境对象（供 chasmWater 复用，强制 rainIntensity = 0 杜绝深渊寒溪夏季雨滴涟漪，零每帧 GC）
  const dryChasmEnv = {
    sunFactor: 0.3,
    duskFactor: 1.0,
    nightFactor: 0.25,
    windStrength: 0.85,
    fogDensity: 0.0,
    lightningFlash: 0.0,
    rainIntensity: 0.0,
    weather: 'clear',
  };

  /* ==========================================================================
   * 实时动态主循环 update(dt, elapsed, env)（零每帧垃圾分配 + 极值 dt 防护）
   * ========================================================================== */
  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.05);
    const wind = safeEnv.windStrength !== undefined ? safeEnv.windStrength : 0.85;
    const night = safeEnv.nightFactor || 0;
    const dusk = safeEnv.duskFactor || 0;
    const flash = safeEnv.lightningFlash || 0;

    // 1. P0-2：默认空闲态保持全部出口与 [E] 微交互 FloorMarker 100% 隐藏（visible = false, uOpacity = 0）
    for (let i = 0; i < markers.length; i++) {
      if (markers[i].group && markers[i].group.visible) silenceFloorMarker(markers[i]);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      if (interactMarkers[i].group && interactMarkers[i].group.visible) silenceFloorMarker(interactMarkers[i]);
    }
    leftLamp.update(elapsed, safeEnv);
    for (let i = 0; i < leftLampGlassMats.length; i++) {
      leftLampGlassMats[i].emissiveIntensity = Math.min(0.86, leftLampGlassMats[i].emissiveIntensity * 0.62);
    }

    // 同步希尔维亚双靴 Contact AO 紧贴当前位置冰面/桥面
    const curPx = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : spawns.default[0];
    const curPz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : spawns.default[1];
    const onBridge = curPx > -2.85 && curPx < 3.65;
    const bridgeDrop = onBridge ? -Math.sin(Math.max(0, Math.min(1, (curPx + 2.85) / 6.5)) * Math.PI) * 0.05 : 0;
    sylviaBootAO.group.position.set(curPx, 0.018 + bridgeDrop, curPz);

    // 2. 号角回声与暴风增益（极北风雪底风保底 0.72，保证暴风雪动感不衰减）
    if (hornEchoTimer > 0) {
      hornEchoTimer = Math.max(0, hornEchoTimer - safeDt);
    }
    const hornGust = hornEchoTimer > 0 ? Math.sin(Math.min(1, hornEchoTimer / 4.6) * Math.PI) * 1.35 : 0;
    const effectiveWind = Math.max(0.72, wind) + hornGust;

    // 3. 悬空铁链吊桥随暴风与号角微微摇荡（铁链紧锚两端铁栓，仅中段轻摆）
    const bridgeSway = Math.sin(elapsed * (1.7 + effectiveWind * 1.1)) * (0.012 + effectiveWind * 0.020);
    bridgeDeckGroup.rotation.x = bridgeSway;
    bridgeDeckGroup.position.y = Math.sin(elapsed * 2.2) * (0.014 + effectiveWind * 0.016);
    for (let i = 0; i < bridgeChains.length; i++) {
      const bc = bridgeChains[i];
      bc.group.rotation.x = Math.sin(elapsed * (2.2 + effectiveWind * 1.2) + bc.phase) * (0.024 + effectiveWind * 0.036);
    }

    // 4. 冰隙深渊寒溪（严格零雨滴涟漪）、高空柔风丝带与冻道冰晶微光覆层
    dryChasmEnv.sunFactor = typeof safeEnv.sunFactor === 'number' ? safeEnv.sunFactor : 0.35;
    dryChasmEnv.duskFactor = dusk;
    dryChasmEnv.nightFactor = night;
    dryChasmEnv.windStrength = effectiveWind;
    dryChasmEnv.fogDensity = safeEnv.fogDensity || 0;
    dryChasmEnv.lightningFlash = flash;
    dryChasmEnv.rainIntensity = 0;
    dryChasmEnv.weather = 'clear';
    chasmWater.update(elapsed, dryChasmEnv);
    for (let i = 0; i < arcticBirchTrees.length; i++) {
      arcticBirchTrees[i].update(elapsed, dryChasmEnv);
    }
    if (chasmWater.uniforms && chasmWater.uniforms.uWind) {
      chasmWater.uniforms.uWind.value = Math.min(2.0, effectiveWind);
    }
    glacialSheenMat.uniforms.uTime.value = elapsed;
    glacialSheenMat.uniforms.uSun.value = dryChasmEnv.sunFactor;
    glacialSheenMat.uniforms.uDusk.value = dusk;
    glacialSheenMat.uniforms.uNight.value = night;
    for (let i = 0; i < windRibbons.length; i++) {
      const wr = windRibbons[i];
      wr.mat.uniforms.uTime.value = elapsed;
      wr.mesh.rotation.y = elapsed * (wr.speed + effectiveWind * 0.22) + wr.phase;
      wr.mesh.position.y = wr.baseY + Math.sin(elapsed * 1.2 + wr.phase) * 0.28;
    }
    steleRuneMat.emissiveIntensity = Math.min(0.86, 0.50 + 0.16 * Math.sin(elapsed * 2.4) + flash * 0.18);
    requiemGlow.intensity = 1.4 + 0.4 * Math.sin(elapsed * 1.9) + night * 0.65;

    // 5. 创意亮点 ①：双烽火台烈焰报警与「冰火双色光潮」映照冰川断崖
    if (beaconSurgeTimer > 0) {
      beaconSurgeTimer = Math.max(0, beaconSurgeTimer - safeDt);
      if (beaconSurgeTimer <= 0) {
        beaconAlertLevel = 0.25;
      }
    }
    const targetSurge = beaconSurgeTimer > 0 ? 1.0 : beaconAlertLevel;
    const curSurge = beacons[0].flameMat.uniforms.uSurge.value;
    const nextSurge = curSurge + (targetSurge - curSurge) * (1 - Math.exp(-safeDt * 4.5));

    // 深渊寒溪 3D 火盆/烽火/极光倒影强度实时联动（零 GC 复用 uLanternPos.w，防过曝限幅）
    const chasmLanternPos = chasmWater.uniforms && chasmWater.uniforms.uLanternPos && chasmWater.uniforms.uLanternPos.value;
    if (chasmLanternPos && chasmLanternPos.length >= 5) {
      const brazierInt = Math.min(0.68, 0.36 + nextSurge * 0.28);
      const beaconInt = Math.min(0.82, 0.24 + nextSurge * 0.54);
      const auroraInt = Math.min(0.86, 0.22 + iceWallOpen * 0.48 + flash * 0.32);
      chasmLanternPos[0].w = brazierInt;
      chasmLanternPos[1].w = brazierInt;
      chasmLanternPos[2].w = beaconInt;
      chasmLanternPos[3].w = beaconInt;
      chasmLanternPos[4].w = auroraInt;
    }

    // 冰川断崖与切面冰拱材质在冰冷极光蓝与炽烈烽火橙之间呈现动态「冰火双色光潮」
    const fireTide = nextSurge * (0.55 + 0.45 * Math.sin(elapsed * 4.2));
    tmpColorA.setHex(0x0d3a68);
    tmpColorB.setHex(0xc2410c);
    cliffIceMat.emissive.copy(tmpColorA).lerp(tmpColorB, fireTide * 0.66);
    cliffIceMat.emissiveIntensity = Math.min(0.86, 0.22 + night * 0.14 + nextSurge * 0.26 + flash * 0.22);

    tmpColorA.setHex(0x0b6fb0);
    tmpColorB.setHex(0xea580c);
    crystalIceArchMat.emissive.copy(tmpColorA).lerp(tmpColorB, fireTide * 0.32);
    crystalIceArchMat.emissiveIntensity = Math.min(0.86, 0.30 + iceWallOpen * 0.22 + nextSurge * 0.16 + flash * 0.20);

    // P0-4：哥特铁艺火盆（严格防过曝：emberMat <= 0.86, halo <= 0.24）
    for (let i = 0; i < gothicBraziers.length; i++) {
      const gb = gothicBraziers[i];
      const bf = 0.90 + 0.10 * Math.sin(elapsed * 12.2 + gb.phase) + 0.05 * Math.cos(elapsed * 19.6 + gb.phase);
      gb.fShaderMat.uniforms.uTime.value = elapsed;
      gb.fShaderMat.uniforms.uSurge.value = nextSurge;
      gb.fShaderMat.uniforms.uWind.value = effectiveWind;
      gb.fGroup.scale.set(0.94 + nextSurge * 0.18, (0.90 + nextSurge * 0.38) * bf, 0.94 + nextSurge * 0.18);
      gb.emberMat.emissiveIntensity = Math.min(0.86, (0.62 + nextSurge * 0.20) * bf);
      gb.haloMat.opacity = Math.min(0.24, (0.14 + nextSurge * 0.07 + night * 0.04) * bf);
      const hs = 1.38 + nextSurge * 0.36;
      gb.halo.scale.set(hs, hs, 1);
    }

    // P0-4：双烽火台（严格防过曝：coalMat <= 0.86, halo <= 0.24, light <= 4.2）
    for (let i = 0; i < beacons.length; i++) {
      const b = beacons[i];
      const flk = 0.90 + 0.12 * Math.sin(elapsed * 11.4 + i * 2.3) + 0.06 * Math.cos(elapsed * 19.2 + i);
      b.flameMat.uniforms.uTime.value = elapsed + i * 1.7;
      b.flameMat.uniforms.uSurge.value = nextSurge;
      const scaleY = (0.82 + nextSurge * 1.32) * flk;
      const scaleXZ = 0.86 + nextSurge * 0.44;
      b.flameGroup.scale.set(scaleXZ, scaleY, scaleXZ);
      b.coalMat.emissiveIntensity = Math.min(0.86, (0.64 + nextSurge * 0.20) * flk);
      b.haloMat.opacity = Math.min(0.24, (0.14 + nextSurge * 0.08) * flk);
      const hScale = 2.45 + nextSurge * 1.35;
      b.halo.scale.set(hScale, hScale * (1.0 + nextSurge * 0.18), 1);
      b.heatShaft.setState(
        nextSurge > 0.4 ? 0xd9681c : 0xe58638,
        Math.min(0.14, (0.05 + nextSurge * 0.08) * flk),
        elapsed
      );
      b.light.intensity = Math.min(4.2, (2.1 + nextSurge * 1.7) * flk);
      b.cliffFireLight.intensity = Math.min(3.6, (0.88 + nextSurge * 2.4 * (0.74 + 0.26 * Math.sin(elapsed * 5.2 + i * Math.PI))) * flk);
    }

    // 天然蓝冰晶簇随冰火光潮折射变辉（克制防过曝）
    for (let i = 0; i < crystalClusters.length; i++) {
      const cl = crystalClusters[i];
      const shimmer = 0.38 + 0.14 * Math.sin(elapsed * 2.1 + i * 0.9) + iceWallOpen * 0.26;
      tmpColorA.setHex(0x0284c7);
      tmpColorB.setHex(0xf97316);
      cl.mat.emissive.copy(tmpColorA).lerp(tmpColorB, nextSurge * (i % 2 === 0 ? 0.36 : 0.18));
      cl.mat.emissiveIntensity = Math.min(0.86, shimmer + nextSurge * 0.14 + flash * 0.18);
    }

    // 烽火漫天火星雨更新
    const spArr = sparkGeo.attributes.position.array;
    const sparkSpeedMul = 1.0 + nextSurge * 1.9;
    sparkMat.size = 0.24 + nextSurge * 0.18;
    sparkMat.opacity = Math.min(0.86, 0.52 + nextSurge * 0.32);
    for (let i = 0; i < sparkCount; i++) {
      const m = sparkMeta[i];
      m.y += m.vy * sparkSpeedMul * safeDt;
      m.x += (m.vx - effectiveWind * (1.2 + nextSurge * 2.2) + Math.sin(elapsed * 3.5 + m.phase) * 0.8) * safeDt;
      m.z += Math.cos(elapsed * 2.8 + m.phase) * 0.45 * safeDt;
      const maxY = 7.2 + nextSurge * 9.5;
      if (m.y > maxY || m.x < -20 || m.x > 20) {
        const bp = beaconPositions[m.bIdx];
        m.x = bp.x + (Math.sin(elapsed * 7.1 + i) * 0.55);
        m.y = 2.65 + (i % 5) * 0.14;
        m.z = bp.z + (Math.cos(elapsed * 6.3 + i) * 0.55);
      }
      spArr[i * 3] = m.x;
      spArr[i * 3 + 1] = m.y;
      spArr[i * 3 + 2] = m.z;
    }
    sparkGeo.attributes.position.needsUpdate = true;

    // 6. 赫兰四面深蓝战旗暴风猎动
    for (let i = 0; i < bannerShaderMats.length; i++) {
      const bm = bannerShaderMats[i];
      bm.uniforms.uTime.value = elapsed;
      bm.uniforms.uWind.value = 0.55 + effectiveWind * 1.25;
      bm.uniforms.uFireGlow.value = nextSurge * 0.72;
    }

    // 7. 创意亮点 ②：九柱透明蓝冰晶壁垒与流光极光霜墙平滑破雪升降
    const targetWall = iceWallActive ? 1.0 : 0.0;
    iceWallOpen += (targetWall - iceWallOpen) * (1 - Math.exp(-safeDt * 3.8));
    if (Math.abs(targetWall - iceWallOpen) < 0.002) iceWallOpen = targetWall;

    pylonCrystal.rotation.y = elapsed * (1.2 + iceWallOpen * 2.4);
    pylonCrystal.position.y = 1.38 + Math.sin(elapsed * 2.8) * 0.1 + iceWallOpen * 0.25;
    pylonRing.rotation.z = elapsed * (1.6 + iceWallOpen * 3.0);
    pylonCrystalMat.emissiveIntensity = Math.min(0.86, 0.46 + iceWallOpen * 0.34 + Math.sin(elapsed * 4.0) * 0.06);
    runeFloor.visible = iceWallOpen > 0.02;
    runeFloorMat.opacity = runeFloor.visible ? Math.min(0.45, iceWallOpen * 0.40 + Math.sin(elapsed * 3.2) * 0.03) : 0.0;
    iceWallLight.intensity = Math.min(3.8, iceWallOpen * (3.4 + Math.sin(elapsed * 4.5) * 0.35));

    for (let i = 0; i < iceWallPillars.length; i++) {
      const p = iceWallPillars[i];
      const goal = iceWallActive ? 1.0 : 0.0;
      const rate = iceWallActive ? 5.2 : 4.2;
      const delayedGoal = iceWallActive
        ? Math.max(0, Math.min(1, (iceWallOpen - p.delay * 0.55) / Math.max(0.25, 1.0 - p.delay * 0.55)))
        : goal;
      p.progress += (delayedGoal - p.progress) * (1 - Math.exp(-safeDt * rate));
      const vis = p.progress > 0.015;
      p.mesh.visible = vis;
      p.collar.visible = vis;
      if (vis) {
        const ease = 1 - Math.pow(1 - p.progress, 3);
        p.mesh.position.y = p.hiddenY + (p.targetY - p.hiddenY) * ease;
        p.collar.position.y = -0.65 + ease * 0.92;
        p.collar.scale.setScalar(0.4 + ease * 0.72);
      }
    }
    frostCurtain.visible = iceWallOpen > 0.03;
    frostCurtainMat.uniforms.uTime.value = elapsed;
    frostCurtainMat.uniforms.uOpen.value = iceWallOpen;

    // 8. 高空流动极光天幕
    const auroraTimeBoost = 0.64 + dusk * 0.44 + night * 0.56;
    for (let i = 0; i < auroraMats.length; i++) {
      const a = auroraMats[i];
      a.mat.uniforms.uTime.value = elapsed;
      a.mat.uniforms.uOpacity.value = a.baseOp * auroraTimeBoost;
      a.mat.uniforms.uResonance.value = iceWallOpen;
      a.mat.uniforms.uFlash.value = flash;
    }

    // 9. 微交互 ③：雪中艾诺雪花手帕迎风轻颤、检视柔光与 24 颗升腾雪花微尘
    hankyMesh.rotation.z = Math.sin(elapsed * (3.4 + effectiveWind * 2.1)) * (0.09 + effectiveWind * 0.10);
    hankyMesh.rotation.x = Math.cos(elapsed * 2.7) * 0.07;
    if (hankyInspectGlow > 0.005) {
      hankyInspectGlow = Math.max(0, hankyInspectGlow - safeDt * 0.24);
    }
    hankyMat.emissiveIntensity = 0.14 + hankyInspectGlow * 0.62;
    notchMat.emissiveIntensity = Math.min(0.86, 0.34 + hankyInspectGlow * 0.48);
    hankyHaloMat.opacity = Math.min(0.46, hankyInspectGlow * 0.44);
    hankyHalo.scale.setScalar(1.0 + (1.0 - hankyInspectGlow) * 0.65);
    hankyHalo.rotation.z = elapsed * 1.8;

    hankyMotes.visible = hankyInspectGlow > 0.02;
    if (hankyMotes.visible) {
      hankyMoteMat.opacity = hankyInspectGlow * 0.85;
      for (let i = 0; i < hankyMoteCount; i++) {
        const ang = (i / hankyMoteCount) * Math.PI * 2 + elapsed * (1.5 + (i % 3) * 0.35);
        const rad = 0.28 + (1.0 - hankyInspectGlow) * 0.65 + (i % 4) * 0.12;
        const hY = 0.35 + ((1.0 - hankyInspectGlow) * 1.75 + (i % 5) * 0.28) % 2.1;
        dummy.position.set(0.15 + Math.cos(ang) * rad, hY, Math.sin(ang) * rad);
        dummy.rotation.set(elapsed * 2.2 + i, elapsed * 1.7 + i, 0);
        dummy.scale.setScalar(0.55 + hankyInspectGlow * 0.75);
        dummy.updateMatrix();
        hankyMotes.setMatrixAt(i, dummy.matrix);
      }
      hankyMotes.instanceMatrix.needsUpdate = true;
    }

    // P0-1 + P0-4：极北轻盈斜掠暴风雪微粒更新（小巧清透斜掠飘雪 + 近相机淡隐）
    const dArr = driftGeo.attributes.position.array;
    const driftMul = 0.55 + effectiveWind * 0.88;
    driftMat.uniforms.uTime.value = elapsed;
    driftMat.uniforms.uOpacity.value = Math.min(0.56, 0.32 + effectiveWind * 0.16);
    for (let i = 0; i < driftCount; i++) {
      const dr = driftData[i];
      dr.x -= dr.spdX * driftMul * safeDt;
      if (dr.isHigh) {
        dr.y += dr.spdY * (0.85 + effectiveWind * 0.35) * safeDt;
        if (dr.y < 0.25) {
          dr.y = 11.5 + (i % 5) * 0.45;
          dr.x = 18 + (i % 7) * 1.1;
        }
      } else {
        dr.y = 0.20 + Math.abs(Math.sin(elapsed * 2.0 + dr.phase)) * 1.05;
      }
      if (dr.x < -22) dr.x = 22;
      dArr[i * 3] = dr.x;
      dArr[i * 3 + 1] = dr.y;
      dArr[i * 3 + 2] = dr.z + Math.sin(elapsed * 1.3 + dr.phase) * 0.28;
    }
    driftGeo.attributes.position.needsUpdate = true;

    // 10. 微交互 ④：古铜战角震颤、三道青白声波光环扩张与崖顶雪崩粉雪下落
    if (hornEchoTimer > 0) {
      const vib = Math.sin(elapsed * 38.0) * 0.045 * Math.min(1, hornEchoTimer / 2.0);
      hornPivot.rotation.z = vib;
    } else {
      hornPivot.rotation.z = Math.sin(elapsed * 1.5) * 0.015;
    }
    for (let i = 0; i < sonicWaves.length; i++) {
      const sw = sonicWaves[i];
      if (!sw.mesh.visible) continue;
      sw.age += safeDt;
      if (sw.age < 0) {
        sw.mat.opacity = 0;
        continue;
      }
      const dur = 1.65;
      const t = sw.age / dur;
      if (t >= 1.0) {
        sw.mesh.visible = false;
        sw.mat.opacity = 0;
      } else {
        const sc = 0.6 + t * 9.5;
        sw.mesh.scale.setScalar(sc);
        sw.mat.opacity = (1.0 - t) * (1.0 - t) * 0.78;
      }
    }

    // 崖顶震落雪崩粉雪更新
    if (avalancheActive > 0.01) {
      avalPoints.visible = true;
      let alive = 0;
      const aArr = avalGeo.attributes.position.array;
      for (let i = 0; i < avalCount; i++) {
        const d = avalData[i];
        if (d.life > 0) {
          d.life -= safeDt;
          d.x += (d.vx - effectiveWind * 2.6) * safeDt;
          d.y += d.vy * safeDt;
          d.z += d.vz * safeDt;
          if (d.y < 0.05) d.life = 0;
          else alive++;
        } else {
          d.y = -25;
        }
        aArr[i * 3] = d.x;
        aArr[i * 3 + 1] = d.y;
        aArr[i * 3 + 2] = d.z;
      }
      avalGeo.attributes.position.needsUpdate = true;
      avalancheActive = alive > 0 ? Math.min(1.0, avalancheActive) : Math.max(0, avalancheActive - safeDt * 1.6);
      avalMat.opacity = Math.min(0.75, (alive / avalCount) * 1.25);
    } else {
      avalMat.opacity = 0;
      avalPoints.visible = false;
    }
  }

  function dispose() {
    leftLampGlassMats.length = 0;
    arcticBirchTrees.length = 0;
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
