/**
 * js/world3d/layers/memorial/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 毕业生纪念林（memorial）— 细致物品景与学院回忆微交互层（Props Layer）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、无 DOM 安全兜底与全量 tracker 释放规范：
 *   1. 英雄物品景 ①「雕花铁艺白石祈愿丝带拱架」（x: -5.35, z: -3.55）：
 *      两级倒角八角雪瓷白石基座 + 雕花白石柱与镂空铁艺卷草尖拱 + 9 条自然波浪垂坠褶皱丝绸祈愿带
 *      （自定义波浪垂褶几何体 + 丝结 + 实时微风波纹，彻底告别 5 根冰棍棒直条塑料布！）。
 *   2. 英雄物品景 ②「历届毕业生刻名白石纪念碑」（移至 x: 14.15, z: -3.25，彻底避免默认构图最右侧硬裁半截漏光）：
 *      精雕尖顶雪瓷大理石碑座 + H.createOrnateFramePainting（withLightBar: false, withPointLight: false），
 *      严格压低自发光保障字迹锐利绝不过曝，两侧花钵升级翠绿弯叶 + 立体六瓣白百合花束。
 *   3. 英雄物品景 ③「林径白石长凳与毕业生手记书堆」（x: -8.55, z: 2.38）：
 *      倒角雕花雪瓷白石长凳 + H.createDetailedBookstack + 系蓝丝带毕业手记 + 精致立体白百合铃兰花束。
 *   4. 英雄物品景 ④ 4 座雕花复古铸铁纪念林灯柱（strictly withLight: false），
 *      左侧灯柱外移至 x: -13.65 / -15.75，彻底解除与左侧白拱门、路牌及石碑的三车连环撞！
 *   5. 次级微细节：立体翠绿弧叶 + 精致垂钟北极铃兰与小型蓝绣球花丛（彻底删除 frostBloom 深蓝碎布纸片球！）、
 *      地面自然散落微细节、瘦身精致星芒光尘（7.5px 暖香槟金 + 冰青）、克制柔和接地 AO 阴影。
 *   6. 保留全部 3 处原著感 [E] 微交互（坐标严格在 walkBounds 内且与全部既有出口/交互点间距 >= 2.45m）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function safeGetMarblePbr(worldTex) {
  if (!worldTex) return { map: null, normalMap: null, bumpMap: null, roughnessMap: null };
  try {
    const raw = typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble('porcelain') : null;
    if (raw && raw.isTexture) {
      return {
        map: raw,
        normalMap: raw.userData?.normalMap || worldTex.normals?.marble || null,
        bumpMap: raw.userData?.normalMap ? null : (worldTex.bumps?.marble || null),
        roughnessMap: raw.userData?.roughnessMap || worldTex.roughness?.marble || null,
      };
    }
    if (raw && typeof raw === 'object') {
      return {
        map: raw.map || null,
        normalMap: raw.normalMap || raw.map?.userData?.normalMap || worldTex.normals?.marble || null,
        bumpMap: raw.normalMap ? null : (worldTex.bumps?.marble || null),
        roughnessMap: raw.roughnessMap || raw.map?.userData?.roughnessMap || worldTex.roughness?.marble || null,
      };
    }
    const pbr = typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('marble') : null;
    return {
      map: null,
      normalMap: worldTex.normals?.marble || null,
      bumpMap: pbr?.bumpMap || worldTex.bumps?.marble || null,
      roughnessMap: pbr?.roughnessMap || worldTex.roughness?.marble || null,
    };
  } catch (_) {
    return { map: null, normalMap: null, bumpMap: null, roughnessMap: null };
  }
}

function safeGetGlowDisc(worldTex) {
  if (!worldTex || typeof worldTex.glowDisc !== 'function') return null;
  try {
    return worldTex.glowDisc();
  } catch (_) {
    return null;
  }
}

function safeGetLeafClusterTex(worldTex, style) {
  if (!worldTex) return null;
  try {
    if (typeof worldTex.serratedLeafCluster === 'function') {
      const t = worldTex.serratedLeafCluster(style);
      if (t) return t;
    }
    if (typeof worldTex.foliageCluster === 'function') {
      return worldTex.foliageCluster(style);
    }
  } catch (_) {}
  return null;
}

/** 倒角白石方体几何体 */
function createBeveledBoxGeo(THREE, tracker, w, h, d, bevel = 0.022) {
  const b = Math.min(bevel, Math.min(w, h, d) * 0.26);
  const iw = Math.max(0.02, w - b * 2);
  const ih = Math.max(0.02, h - b * 2);
  const id = Math.max(0.02, d - b * 2);
  const sh = new THREE.Shape();
  sh.moveTo(-iw * 0.5, -ih * 0.5);
  sh.lineTo(iw * 0.5, -ih * 0.5);
  sh.lineTo(iw * 0.5, ih * 0.5);
  sh.lineTo(-iw * 0.5, ih * 0.5);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.center();
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 立体自然弯曲阔叶（供白百合/铃兰献花束与林下花丛使用） */
function createCurvedBotanicalLeafGeo(THREE, tracker, w = 0.12, h = 0.34) {
  const g = new THREE.PlaneGeometry(w, h, 2, 5);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + h * 0.5) / h));
    const prof = Math.sin(Math.pow(t, 0.62) * Math.PI);
    const nx = x * prof * 1.15;
    const ny = t * h * 0.88 - Math.pow(t, 2.2) * h * 0.24;
    const nz = Math.pow(t, 1.55) * h * 0.46 + Math.abs(nx) * 0.20;
    pos.setXYZ(i, nx, ny, nz);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

/** 立体六瓣舒展雪白百合花几何体（带柔和弧瓣与中心金蕊托，彻底告别白大葱与乒乓球！） */
function buildSculptedWhiteLily(THREE, tracker, sharedPetalGeo, petalMat, stamenMat, scale = 1.0) {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(sharedPetalGeo, petalMat);
    p.rotation.y = a;
    p.rotation.x = i % 2 === 0 ? 0.62 : 0.46;
    p.scale.setScalar(i % 2 === 0 ? 1.0 : 0.88);
    g.add(p);
  }
  const core = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 6, 6)), stamenMat);
  core.position.y = 0.025;
  g.add(core);
  if (scale !== 1.0) g.scale.setScalar(scale);
  return g;
}

/** 单个弧形百合花瓣几何体 */
function createLilyPetalGeo(THREE, tracker) {
  const g = new THREE.PlaneGeometry(0.048, 0.115, 2, 4);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.0575) / 0.115));
    const prof = Math.sin(Math.pow(t, 0.68) * Math.PI);
    const nx = x * prof * 1.15;
    const ny = t * 0.115;
    const nz = Math.pow(t, 1.7) * 0.036 - Math.abs(nx) * 0.18;
    pos.setXYZ(i, nx, ny, nz);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

/** 精致波浪垂坠丝绸祈愿带几何体（自然 S 形垂褶 + 微微扭转 + 燕尾缺口，告别冰棍棒塑料直条！） */
function createWaveDrapedRibbonGeo(THREE, tracker, width, length, phaseSeed = 0) {
  const segsX = 4;
  const segsY = 20;
  const geo = new THREE.PlaneGeometry(width, length, segsX, segsY);
  // 原点置于顶端系结处 y = 0
  geo.translate(0, -length * 0.5, 0);
  const pos = geo.attributes.position;
  const restPos = new Float32Array(pos.array.length);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const downT = Math.max(0, Math.min(1, -y / length)); // 0 顶端 -> 1 垂尾
    const u = (x / width) + 0.5;

    // 优雅收束 + 微弧褶皱 + 柔和 S 形自然垂坠扭转
    const widthScale = 0.72 + Math.sin(downT * Math.PI * 0.85) * 0.32;
    const twistAngle = Math.sin(downT * 2.8 + phaseSeed) * 0.36 * downT;
    const pleatZ = Math.sin(u * Math.PI * 2.0) * 0.014 * (0.3 + 0.7 * downT);
    const swayX = Math.sin(downT * 4.2 + phaseSeed) * 0.055 * downT + Math.sin(phaseSeed * 1.7) * 0.04 * downT * downT;
    const swayZ = Math.cos(downT * 3.4 + phaseSeed * 1.3) * 0.048 * downT;

    const lx = x * widthScale;
    const rx = lx * Math.cos(twistAngle) + swayX;
    const rz = lx * Math.sin(twistAngle) + pleatZ + swayZ;

    // 底部轻盈燕尾 V 缺口
    if (downT > 0.84) {
      const hemT = (downT - 0.84) / 0.16;
      const centerDist = Math.abs(u - 0.5) * 2.0;
      y += (1.0 - centerDist) * length * 0.095 * hemT;
    }

    pos.setXYZ(i, rx, y, rz);
    restPos[i * 3] = rx;
    restPos[i * 3 + 1] = y;
    restPos[i * 3 + 2] = rz;
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return { geo: tracker.geo(geo), restPos, length };
}

/** 丝绸光泽细纹祈愿带贴图（轻盈织锦缎面 + 淡金滚边与微星点） */
function createSilkRibbonTex(THREE, tracker, baseHex, trimHex) {
  const w = 64;
  const h = 256;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0.0, trimHex);
  g.addColorStop(0.10, baseHex);
  g.addColorStop(0.45, baseHex);
  g.addColorStop(0.60, '#ffffff');
  g.addColorStop(0.74, baseHex);
  g.addColorStop(0.90, baseHex);
  g.addColorStop(1.0, trimHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 柔和丝绸纵纹高光叠加
  ctx.fillStyle = baseHex;
  ctx.globalAlpha = 0.62;
  ctx.fillRect(6, 0, w - 12, h);
  ctx.globalAlpha = 1.0;

  // 淡金边线与微细书迹纹理
  ctx.fillStyle = trimHex;
  ctx.fillRect(3, 0, 2.5, h);
  ctx.fillRect(w - 5.5, 0, 2.5, h);
  ctx.fillStyle = 'rgba(255, 252, 240, 0.35)';
  for (let y = 36; y < h - 42; y += 22) {
    ctx.fillRect(w * 0.34, y, w * 0.32, 2.2);
    ctx.fillRect(w * 0.28, y + 7, w * 0.44, 1.5);
  }

  const rollTex = createCanvasTex(THREE, tracker, canvas);
  if (rollTex) rollTex.anisotropy = 16;
  return rollTex;
}

/**
 * 程序化绘制：「阿斯拉历届毕业生刻名白石铭文」高清纹理
 * 清透雪白石底 + 深蓝石刻阴文 + 香槟金细框与八芒冰晶校徽（低自发光绝不过曝）
 */
function createAlumniRollTabletTexture(THREE, tracker, H) {
  const w = 512;
  const h = 640;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#ebf2fa');
  bg.addColorStop(0.5, '#dee8f3');
  bg.addColorStop(1.0, '#cedceb');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  let s = 31907;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let v = 0; v < 6; v++) {
    ctx.strokeStyle = v % 2 === 0 ? 'rgba(255, 255, 255, 0.34)' : 'rgba(130, 158, 198, 0.10)';
    ctx.lineWidth = 1.6 + rng() * 1.6;
    ctx.beginPath();
    let vx = rng() * w * 0.35;
    let vy = 60 + rng() * (h - 120);
    ctx.moveTo(vx, vy);
    for (let k = 0; k < 5; k++) {
      vx += 64 + rng() * 58;
      vy += (rng() - 0.45) * 36;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = '#c59e50';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = '#1e40af';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  const cx = w * 0.5;
  const crestY = 82;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, crestY, 26, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#b88f3d';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 22 : 14;
    ctx.beginPath();
    ctx.moveTo(cx, crestY);
    ctx.lineTo(cx + Math.cos(a) * len, crestY + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.arc(cx, crestY, 5, 0, Math.PI * 2);
  ctx.fill();

  // 顶部《原神》枫丹风异世界花体碑题 + 三星饰线（零汉字零年份）
  const drawMiniStar = (sx, sy, rOut, rIn, fillCol) => {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      const r = i % 2 === 0 ? rOut : rIn;
      const px = sx + Math.cos(a) * r;
      const py = sy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fillCol;
    ctx.fill();
  };
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 134, 340, {
      size: 22,
      color: '#142952',
      accentColor: '#c59e50',
      align: 'center',
      seed: 3501,
      density: 0.78,
      withFlourish: true,
    });
    H.drawFantasyScript(ctx, cx, 160, 280, {
      size: 12,
      color: '#3b598a',
      accentColor: '#c59e50',
      align: 'center',
      seed: 3507,
      density: 0.74,
    });
  } else {
    drawMiniStar(cx - 108, 134, 12, 5, '#c59e50');
    drawMiniStar(cx, 134, 16, 6, '#1658eb');
    drawMiniStar(cx + 108, 134, 12, 5, '#c59e50');
  }

  ctx.strokeStyle = '#c59e50';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(64, 180);
  ctx.lineTo(w - 64, 180);
  ctx.stroke();

  // 中央五排枫丹风石刻异世界花体名录 + 左侧星徽（零汉字/英文字母）
  for (let i = 0; i < 5; i++) {
    const rowY = 228 + i * 70;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(22, 88, 235, 0.05)' : 'rgba(201, 164, 88, 0.06)';
    ctx.fillRect(52, rowY - 24, w - 104, 52);

    // 左侧菱形星徽
    drawMiniStar(76, rowY, 9, 4, i % 2 === 0 ? '#1658eb' : '#c59e50');
    if (typeof H?.drawFantasyScript === 'function') {
      H.drawFantasyScript(ctx, 98, rowY - 8, w - 168, {
        size: 14,
        color: '#142952',
        accentColor: '#1658eb',
        align: 'left',
        seed: 3520 + i * 23,
        density: 0.80,
      });
      H.drawFantasyScript(ctx, 108, rowY + 13, w - 196, {
        size: 11,
        color: '#475b78',
        accentColor: '#c59e50',
        align: 'left',
        seed: 3570 + i * 29,
        density: 0.72,
      });
    } else {
      ctx.strokeStyle = 'rgba(42, 74, 132, 0.42)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(118, rowY - 4);
      ctx.lineTo(w - 92, rowY - 4);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(22, 88, 235, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, 576);
  ctx.lineTo(w - 96, 576);
  ctx.stroke();
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 600, 260, {
      size: 13,
      color: '#29487a',
      accentColor: '#c59e50',
      align: 'center',
      seed: 3699,
      density: 0.76,
      withFlourish: true,
    });
  } else {
    drawMiniStar(cx, 598, 12, 5, '#c59e50');
  }

  const rollTex = createCanvasTex(THREE, tracker, canvas);
  if (rollTex) rollTex.anisotropy = 16;
  return rollTex;
}

/**
 * 程序化绘制：「毕业生林间手记」皇家蓝烫金皮革封面贴图（原神/枫丹风异世界烫金花体，零文字）
 */
function createGraduateDiaryCoverTexture(THREE, tracker, H) {
  const w = 256;
  const h = 320;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1e40af');
  g.addColorStop(0.55, '#173282');
  g.addColorStop(1, '#0f2057');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const cx = w * 0.5;
  const cy = 122;
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.quadraticCurveTo(cx + 22, cy, cx, cy + 26);
  ctx.quadraticCurveTo(cx - 22, cy, cx, cy - 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 24);
  ctx.lineTo(cx, cy + 24);
  ctx.stroke();

  // 下方烫金枫丹风异世界花体书封（零汉字/英文字母）
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 206, 178, {
      size: 18,
      color: '#fef3c7',
      accentColor: '#e5c16b',
      align: 'center',
      seed: 3711,
      density: 0.78,
      withFlourish: true,
    });
    H.drawFantasyScript(ctx, cx, 240, 156, {
      size: 11,
      color: '#bae6fd',
      accentColor: '#e5c16b',
      align: 'center',
      seed: 3723,
      density: 0.74,
    });
    H.drawFantasyScript(ctx, cx, 268, 134, {
      size: 10,
      color: '#e5c16b',
      align: 'center',
      seed: 3735,
      density: 0.68,
    });
  } else {
    ctx.strokeStyle = '#e5c16b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(52, 206);
    ctx.lineTo(w - 52, 206);
    ctx.stroke();
  }

  const rollTex = createCanvasTex(THREE, tracker, canvas);
  if (rollTex) rollTex.anisotropy = 16;
  return rollTex;
}

/**
 * 英雄物品景 ①：雕花铁艺白石祈愿丝带拱架（彻底告别 5 根冰棍棒直条塑料布与弯水管！）
 *   - 倒角八角雪瓷白石基座 + 雕花白石双柱 + 镂空铸铁哥特卷草尖拱 + 淡金横杆
 *   - 9 条错落有致、波浪褶皱自然垂坠的轻盈丝绸祈愿带（实时风浪波动 + 顶端丝结）
 *   - 两枚精致黄铜风铃 + 胡桃木祈愿笺小篮 + 顶部细密微叶点缀
 */
function buildPrayerRibbonBirchArbor(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.05,
    d: 1.52,
    opacity: 0.22,
    y: 0.010,
    color: 0x1b303a,
    shape: 'oval',
  });
  root.add(shadow);

  // 1. 精巧两级八角雪瓷大理石低台基（0.92m / 0.80m，八角相位对齐 Math.PI/8）+ 外缘 +0.015m 淡金细镶环（零断头金毛刺！）
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.92, 0.14, 8)), mats.ashlarStone);
  plinthA.position.y = 0.07;
  plinthA.rotation.y = Math.PI / 8;
  plinthA.receiveShadow = true;
  const plinthB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.76, 0.80, 0.08, 8)), mats.marbleTrim);
  plinthB.position.y = 0.18;
  plinthB.rotation.y = Math.PI / 8;
  const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.815, 0.014, 6, 8)), mats.gold);
  goldRim.rotation.x = Math.PI * 0.5;
  goldRim.rotation.z = Math.PI / 8;
  goldRim.position.y = 0.155;
  root.add(plinthA, plinthB, goldRim);

  // 2. 左右雕花白石底座短柱 + 纤秀锻造铁艺双立柱 + 哥特卷草铁艺尖拱（稳落于 0.80m 台基之内）
  const stonePedGeo = createBeveledBoxGeo(THREE, tracker, 0.24, 0.56, 0.24, 0.020);
  const stoneCapGeo = createBeveledBoxGeo(THREE, tracker, 0.30, 0.085, 0.30, 0.014);
  const ironPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 1.72, 10));
  const ironSubPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, 1.66, 8));

  for (const side of [-1, 1]) {
    const sx = side * 0.62;
    const ped = new THREE.Mesh(stonePedGeo, mats.ashlarStone);
    ped.position.set(sx, 0.50, 0);
    ped.castShadow = true;
    const cap = new THREE.Mesh(stoneCapGeo, mats.marbleTrim);
    cap.position.set(sx, 0.81, 0);
    const gRing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.026, 0.26)), mats.gold);
    gRing.position.set(sx, 0.755, 0);

    const pole = new THREE.Mesh(ironPoleGeo, mats.wroughtIron);
    pole.position.set(sx, 1.71, 0);
    pole.castShadow = true;
    const subIn = new THREE.Mesh(ironSubPoleGeo, mats.wroughtIron);
    subIn.position.set(sx - side * 0.08, 1.69, 0);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.040, 0.011, 6, 12)), mats.gold);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(sx, 2.53, 0);

    // 两侧外卷铁艺 S 形花饰
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 2.47, 0),
      new THREE.Vector3(sx + side * 0.14, 2.64, 0),
      new THREE.Vector3(sx + side * 0.23, 2.55, 0),
      new THREE.Vector3(sx + side * 0.19, 2.42, 0),
    ]);
    const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.014, 6, false)), mats.wroughtIron);

    // 立柱内部铁艺镂空花格细圈
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.008, 5, 10)), mats.wroughtIron);
      ring.position.set(sx - side * 0.040, 1.18 + r * 0.52, 0);
      root.add(ring);
    }
    root.add(ped, cap, gRing, pole, subIn, collar, scrollMesh);
  }

  // 哥特双层镂空铁艺尖拱门头 + 鎏金挂丝带横杆
  const outerArchPts = [];
  const innerArchPts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const u = (t - 0.5) * 2; // -1..1
    const ax = u * 0.62;
    const ay = 2.53 + (1 - Math.abs(u)) * 0.44 + Math.sin(t * Math.PI) * 0.20;
    outerArchPts.push(new THREE.Vector3(ax, ay + 0.11, 0));
    innerArchPts.push(new THREE.Vector3(ax * 0.88, ay - 0.02, 0));
  }
  const outerArchCurve = new THREE.CatmullRomCurve3(outerArchPts);
  const innerArchCurve = new THREE.CatmullRomCurve3(innerArchPts);
  const outerArch = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerArchCurve, 22, 0.024, 8, false)), mats.wroughtIron);
  const innerArch = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerArchCurve, 22, 0.017, 7, false)), mats.wroughtIron);
  outerArch.castShadow = true;

  // 水平鎏金挂带细杆（丝带整齐系挂于此）
  const hangBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.38, 10)), mats.gold);
  hangBar.rotation.z = Math.PI * 0.5;
  hangBar.position.set(0, 2.51, 0);

  // 尖拱顶雪晶鎏金徽饰与拱肩镂空卷花
  const crestStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.090, 0)), mats.gold);
  crestStar.scale.set(0.85, 1.45, 0.85);
  crestStar.position.set(0, 3.34, 0);
  const crestHaloRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.108, 0.012, 6, 16)), mats.gold);
  crestHaloRing.position.set(0, 3.12, 0);
  root.add(outerArch, innerArch, hangBar, crestStar, crestHaloRing);

  // 拱肩攀援立体 3D 花枝藤蔓（缠绕藤茎 + 弯曲翠绿小叶 + 立体四瓣樱粉/雪白小花朵与淡金花蕊，彻底取代 3 张平面粉卡！）
  const crownSprigs = new THREE.Group();
  const vineStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x265e3a, roughness: 0.72 }));
  const vineLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x35884e,
    emissive: new THREE.Color(0x10301b),
    emissiveIntensity: 0.12,
    roughness: 0.60,
    side: THREE.DoubleSide,
  }));
  const vineBlossomPinkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbcfe8,
    emissive: new THREE.Color(0xf4a8cc),
    emissiveIntensity: 0.08,
    roughness: 0.44,
    side: THREE.DoubleSide,
  }));
  const vineBlossomWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7fb,
    emissive: new THREE.Color(0xe0f2fe),
    emissiveIntensity: 0.08,
    roughness: 0.42,
    side: THREE.DoubleSide,
  }));
  const vineLeafGeo = createCurvedBotanicalLeafGeo(THREE, tracker, 0.068, 0.16);
  const vineFloretGeo = createPropsFloretGeo(THREE, tracker);
  const vineStamenGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 5));

  [
    { tStart: 0.05, tEnd: 0.36, side: -1 },
    { tStart: 0.64, tEnd: 0.95, side: 1 },
  ].forEach((vs, vIdx) => {
    const vinePts = [];
    const steps = 10;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const t = vs.tStart + (vs.tEnd - vs.tStart) * f;
      const basePt = outerArchCurve.getPoint(t);
      const spiral = f * Math.PI * 3.2 + vIdx * 1.4;
      vinePts.push(new THREE.Vector3(
        basePt.x + Math.cos(spiral) * 0.032,
        basePt.y + Math.sin(spiral) * 0.022,
        basePt.z + Math.sin(spiral) * 0.038
      ));
    }
    const vineCurve = new THREE.CatmullRomCurve3(vinePts);
    const vineMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 18, 0.009, 6, false)), vineStemMat);
    crownSprigs.add(vineMesh);

    // 沿藤茎生长 8 片立体翠绿小叶
    for (let l = 0; l < 8; l++) {
      const u = 0.08 + (l / 7) * 0.84;
      const pt = vineCurve.getPoint(u);
      const lf = new THREE.Mesh(vineLeafGeo, vineLeafMat);
      lf.position.copy(pt);
      lf.rotation.set(
        0.35 + (l % 3) * 0.22,
        vs.side * (0.6 + l * 0.85),
        (l % 2 === 0 ? 1 : -1) * (0.38 + (l % 3) * 0.16)
      );
      lf.scale.setScalar(0.72 + (l % 3) * 0.16);
      crownSprigs.add(lf);
    }

    // 沿藤茎点缀 5 朵立体四瓣粉白花朵 + 金色花蕊
    for (let b = 0; b < 5; b++) {
      const u = 0.14 + (b / 4) * 0.72;
      const pt = vineCurve.getPoint(u);
      const blossom = new THREE.Group();
      blossom.position.set(
        pt.x + (b % 2 === 0 ? 0.018 : -0.016),
        pt.y + 0.018,
        pt.z + (b % 2 === 0 ? 0.030 : -0.026)
      );
      const fl = new THREE.Mesh(vineFloretGeo, (b + vIdx) % 2 === 0 ? vineBlossomPinkMat : vineBlossomWhiteMat);
      fl.scale.setScalar(1.05 + (b % 2) * 0.24);
      const st = new THREE.Mesh(vineStamenGeo, mats.gold);
      st.position.z = 0.014;
      blossom.add(fl, st);
      blossom.rotation.set(-0.22 + (b % 3) * 0.18, (b % 2 === 0 ? 0.18 : Math.PI - 0.18), b * 0.5);
      crownSprigs.add(blossom);
    }
  });
  root.add(crownSprigs);

  // 3. 9 条错落自然的波浪褶皱丝绸祈愿带（彻底告别 5 根冰棍棒直条塑料布！）
  const ribbonSpecs = [
    { x: -0.49, w: 0.060, h: 1.04, pCol: '#1658eb', aCol: '#e5c16b', ry: 0.18, phase: 0.3 },
    { x: -0.37, w: 0.054, h: 1.22, pCol: '#93c5fd', aCol: '#f8fafc', ry: -0.14, phase: 1.1 },
    { x: -0.25, w: 0.070, h: 1.34, pCol: '#f0f7ff', aCol: '#60a5fa', ry: 0.12, phase: 2.0 },
    { x: -0.12, w: 0.058, h: 1.16, pCol: '#e5c16b', aCol: '#fff8dc', ry: -0.20, phase: 2.8 },
    { x: 0.00,  w: 0.076, h: 1.40, pCol: '#1658eb', aCol: '#f3d482', ry: 0.06, phase: 3.6 },
    { x: 0.13,  w: 0.056, h: 1.20, pCol: '#f0b8ca', aCol: '#fde8ef', ry: 0.22, phase: 4.3 },
    { x: 0.25,  w: 0.068, h: 1.30, pCol: '#7dd3fc', aCol: '#f4f9ff', ry: -0.12, phase: 5.1 },
    { x: 0.37,  w: 0.054, h: 1.14, pCol: '#e5c16b', aCol: '#fff8e2', ry: 0.16, phase: 5.9 },
    { x: 0.49,  w: 0.060, h: 1.00, pCol: '#e8f3ff', aCol: '#93c5fd', ry: -0.18, phase: 6.7 },
  ];

  const ribbons = [];
  const knotRingGeo = tracker.geo(new THREE.TorusGeometry(0.023, 0.007, 6, 10));
  const bowLoopGeo = tracker.geo(new THREE.TorusGeometry(0.020, 0.006, 5, 10));

  for (let i = 0; i < ribbonSpecs.length; i++) {
    const rs = ribbonSpecs[i];
    const rTex = createSilkRibbonTex(THREE, tracker, rs.pCol, rs.aCol);
    const rMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: rTex ? 0xffffff : rs.pCol,
      ...(rTex ? { map: rTex } : {}),
      roughness: 0.48,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }));
    const wave = createWaveDrapedRibbonGeo(THREE, tracker, rs.w, rs.h, rs.phase);
    const mesh = new THREE.Mesh(wave.geo, rMat);
    mesh.position.set(rs.x, 2.50, (i % 2 === 0 ? 0.012 : -0.012));
    mesh.rotation.y = rs.ry;
    mesh.castShadow = true;
    root.add(mesh);

    // 系在横杆上的丝带缠结与双耳蝴蝶结
    const knotMat = tracker.mat(new THREE.MeshStandardMaterial({ color: rs.pCol, roughness: 0.52 }));
    const knotRing = new THREE.Mesh(knotRingGeo, knotMat);
    knotRing.rotation.y = Math.PI * 0.5;
    knotRing.position.set(rs.x, 2.51, 0);
    const bowL = new THREE.Mesh(bowLoopGeo, knotMat);
    bowL.position.set(rs.x - 0.020, 2.525, 0.015);
    bowL.rotation.z = 0.45;
    const bowR = new THREE.Mesh(bowLoopGeo, knotMat);
    bowR.position.set(rs.x + 0.020, 2.525, 0.015);
    bowR.rotation.z = -0.45;
    root.add(knotRing, bowL, bowR);

    ribbons.push({
      mesh,
      posAttr: wave.geo.attributes.position,
      restPos: wave.restPos,
      length: wave.length,
      phase: rs.phase,
    });
  }

  // 4. 两枚小巧黄铜风铃悬于外卷铁艺末端
  const chimes = [];
  const bellGeo = tracker.geo(new THREE.ConeGeometry(0.038, 0.088, 10, 1, true));
  const cordGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 5));
  for (const side of [-1, 1]) {
    const chimePivot = new THREE.Group();
    chimePivot.position.set(side * 0.82, 2.45, 0);
    const cord = new THREE.Mesh(cordGeo, mats.gold);
    cord.position.y = -0.11;
    const bell = new THREE.Mesh(bellGeo, mats.gold);
    bell.position.y = -0.25;
    chimePivot.add(cord, bell);
    root.add(chimePivot);
    chimes.push({ pivot: chimePivot, side });
  }

  // 基座前缘香槟金镶边雪瓷白祈愿香炉 / 丝带篮（替代暗棕胡桃木小桶，融入雪瓷+皇家蓝+香槟金审美！）
  const wishCenser = new THREE.Group();
  wishCenser.name = 'arbor_porcelain_wish_censer';
  wishCenser.position.set(0.32, 0.22, 0.28);

  const censerFoot = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.24, 0.024, 0.24, 0.007), mats.marbleTrim);
  censerFoot.position.y = 0.012;
  const censerBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.110, 0.022),
    new THREE.Vector2(0.084, 0.048),
    new THREE.Vector2(0.132, 0.098),
    new THREE.Vector2(0.146, 0.142),
    new THREE.Vector2(0.156, 0.168),
    new THREE.Vector2(0.134, 0.172),
    new THREE.Vector2(0.120, 0.148),
    new THREE.Vector2(0.002, 0.138),
  ], 18));
  const censerBody = new THREE.Mesh(censerBodyGeo, mats.marbleTrim);
  censerBody.position.y = 0.024;
  censerBody.castShadow = true;
  censerBody.receiveShadow = true;

  const censerRimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.148, 0.011, 8, 22)), mats.gold);
  censerRimGold.rotation.x = Math.PI * 0.5;
  censerRimGold.position.y = 0.192;
  const censerWaistGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.0075, 6, 22)), mats.gold);
  censerWaistGold.rotation.x = Math.PI * 0.5;
  censerWaistGold.position.y = 0.118;
  const censerBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.108, 0.007, 6, 20)), mats.gold);
  censerBaseGold.rotation.x = Math.PI * 0.5;
  censerBaseGold.position.y = 0.040;

  // 正面皇家蓝珐琅小徽章与左右镂空金提环
  const censerMedallion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 12)), mats.royalBlue);
  censerMedallion.rotation.x = Math.PI * 0.5;
  censerMedallion.position.set(0, 0.118, 0.132);
  const censerMedRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.005, 6, 14)), mats.gold);
  censerMedRim.position.set(0, 0.118, 0.138);
  const censerHandleGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.007, 6, 14));
  const handleL = new THREE.Mesh(censerHandleGeo, mats.gold);
  handleL.position.set(-0.152, 0.136, 0);
  handleL.rotation.z = 0.25;
  const handleR = new THREE.Mesh(censerHandleGeo, mats.gold);
  handleR.position.set(0.152, 0.136, 0);
  handleR.rotation.z = -0.25;
  wishCenser.add(censerFoot, censerBody, censerRimGold, censerWaistGold, censerBaseGold, censerMedallion, censerMedRim, handleL, handleR);

  // 篮内整洁斜插的象牙白祈愿笺与卷折皇家蓝 / 冰晶青丝带卷
  const scrollPaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.78 }));
  const ribbonRollBlueMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1658eb, roughness: 0.46, metalness: 0.12 }));
  const ribbonRollIceMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.46, metalness: 0.10 }));
  const scrollGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.014, 0.145, 8));
  const tieGeo = tracker.geo(new THREE.TorusGeometry(0.016, 0.0035, 5, 10));
  const scrollOffsets = [
    [-0.048, 0.21, -0.018, 0.18, 0.22, scrollPaperMat],
    [-0.012, 0.22, 0.024, -0.14, 0.08, ribbonRollBlueMat],
    [0.026, 0.215, -0.022, 0.16, -0.18, scrollPaperMat],
    [0.056, 0.205, 0.018, -0.18, -0.26, ribbonRollIceMat],
  ];
  for (let k = 0; k < scrollOffsets.length; k++) {
    const [sx, sy, sz, rx, rz, sMat] = scrollOffsets[k];
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.set(rx, k * 0.6, rz);
    sg.add(new THREE.Mesh(scrollGeo, sMat));
    const tie = new THREE.Mesh(tieGeo, mats.gold);
    tie.rotation.x = Math.PI * 0.5;
    sg.add(tie);
    wishCenser.add(sg);
  }
  root.add(wishCenser);

  // 克制柔和的共鸣微光（无 PointLight，常态极克制）
  const glowTex = safeGetGlowDisc(worldTex);
  const auraMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let auraSprite = null;
  if (auraMat) {
    auraSprite = new THREE.Sprite(auraMat);
    auraSprite.position.set(0, 2.0, 0.14);
    auraSprite.scale.set(1.8, 1.6, 1);
    root.add(auraSprite);
  }

  let wishWaveTimer = 0;

  return {
    group: root,
    triggerWishWave() {
      wishWaveTimer = 3.2;
    },
    update(dt, elapsed, env) {
      if (wishWaveTimer > 0) wishWaveTimer = Math.max(0, wishWaveTimer - dt);
      const waveBoost = wishWaveTimer > 0 ? Math.sin(Math.min(1, wishWaveTimer / 3.2) * Math.PI) : 0;
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;

      // 实时丝绸风浪波动（零 GC，直接更新顶点）
      const amp = 0.042 + wind * 0.075 + waveBoost * 0.11;
      const spd = 2.0 + wind * 1.4 + waveBoost * 2.2;
      for (let i = 0; i < ribbons.length; i++) {
        const rb = ribbons[i];
        const pos = rb.posAttr;
        const rest = rb.restPos;
        const len = rb.length;
        const ph = rb.phase;
        for (let v = 0; v < pos.count; v++) {
          const rx = rest[v * 3];
          const ry = rest[v * 3 + 1];
          const rz = rest[v * 3 + 2];
          const downT = Math.max(0, Math.min(1, -ry / len));
          const w = downT * downT;
          const dx = Math.sin(elapsed * spd - downT * 4.2 + ph) * amp * w + wind * 0.06 * w;
          const dz = Math.cos(elapsed * (spd * 0.82) - downT * 3.4 + ph * 1.3) * amp * 0.72 * w;
          pos.setXYZ(v, rx + dx, ry, rz + dz);
        }
        pos.needsUpdate = true;
      }

      crownSprigs.rotation.z = Math.sin(elapsed * 1.5) * (0.02 + wind * 0.03);
      for (let i = 0; i < chimes.length; i++) {
        const ch = chimes[i];
        ch.pivot.rotation.z = Math.sin(elapsed * (2.4 + waveBoost * 4.5) + ch.side) * (0.06 + wind * 0.08 + waveBoost * 0.24);
      }
      crestStar.rotation.y = elapsed * (0.65 + waveBoost * 2.2);

      if (auraMat && auraSprite) {
        auraMat.opacity = Math.min(0.42, 0.06 + duskF * 0.05 + nightF * 0.09 + waveBoost * 0.28);
        const sc = 1.65 + waveBoost * 0.65 + Math.sin(elapsed * 1.8) * 0.08;
        auraSprite.scale.set(sc, sc * 0.9, 1);
      }
    },
  };
}

/**
 * 英雄物品景 ②：精雕「刻名白石毕业生纪念碑」（东迁至 x: 14.15 避开右画幅硬裁，关掉过曝灯条）
 */
function buildWhiteStoneAlumniMonument(THREE, tracker, H, worldTex, mats, flowerAssets) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.35,
    d: 1.42,
    opacity: 0.22,
    y: 0.010,
    color: 0x1b303a,
    shape: 'oval',
  });
  root.add(shadow);

  // 两级倒角雪瓷碑座 + 淡金饰线
  const stepA = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 2.12, 0.18, 1.06, 0.024), mats.ashlarStone);
  stepA.position.y = 0.09;
  stepA.receiveShadow = true;
  const stepB = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 1.84, 0.16, 0.86, 0.022), mats.marbleTrim);
  stepB.position.y = 0.26;
  stepB.receiveShadow = true;
  const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.032, 0.90)), mats.gold);
  goldBand.position.y = 0.20;
  root.add(stepA, stepB, goldBand);

  // 主白石碑体、左右雕花小石柱与哥特尖顶碑帽
  const steleBody = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 1.48, 2.15, 0.34, 0.026), mats.ashlarStone);
  steleBody.position.set(0, 1.42, 0);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  root.add(steleBody);

  for (const sx of [-0.78, 0.78]) {
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.108, 2.16, 10)), mats.marbleTrim);
    col.position.set(sx, 1.43, 0.06);
    col.castShadow = true;
    const colCap = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.24, 0.12, 0.26, 0.018), mats.marbleTrim);
    colCap.position.set(sx, 2.52, 0.06);
    const colGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.102, 0.015, 6, 12)), mats.gold);
    colGold.rotation.x = Math.PI * 0.5;
    colGold.position.set(sx, 2.44, 0.06);
    root.add(col, colCap, colGold);
  }

  const cornice = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 1.82, 0.14, 0.48, 0.022), mats.marbleTrim);
  cornice.position.set(0, 2.56, 0.02);
  const gableGeo = tracker.geo(new THREE.ConeGeometry(0.94, 0.66, 4));
  gableGeo.rotateY(Math.PI * 0.25);
  const gable = new THREE.Mesh(gableGeo, mats.ashlarStone);
  gable.scale.set(1.26, 1.0, 0.38);
  gable.position.set(0, 2.94, 0.02);
  gable.castShadow = true;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), mats.gold);
  finial.scale.set(0.8, 1.4, 0.8);
  finial.position.set(0, 3.40, 0.02);
  root.add(cornice, gable, finial);

  // 核心组件：关闭刺眼 withLightBar，严控 withPointLight: false，彻底杜绝过曝白光！
  const ornateFrame = H.createOrnateFramePainting(tracker, {
    width: 1.32,
    height: 1.66,
    frameWidth: 0.09,
    subject: 'alpine',
    seed: 712,
    frameColor: 0xdcb45c,
    withLightBar: false,
    withPointLight: false,
  });
  ornateFrame.position.set(0, 1.46, 0.175);

  const rollTex = createAlumniRollTabletTexture(THREE, tracker, H);
  let tabletFaceMat = null;
  if (rollTex) {
    tabletFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: rollTex,
      emissiveMap: rollTex,
      emissive: new THREE.Color(0xcce4ff),
      // 严控低自发光，清晰锐利绝不过曝！
      emissiveIntensity: 0.025,
      roughness: 0.60,
      metalness: 0.04,
    }));
    const tabletFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.06, 1.40)), tabletFaceMat);
    tabletFace.position.z = 0.036;
    ornateFrame.add(tabletFace);
  }
  root.add(ornateFrame);

  // 碑前左右白石花钵：翠绿弯叶 + 立体六瓣白百合花束（告别 3 颗乒乓球！）
  const urnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.075, 0.08),
    new THREE.Vector2(0.145, 0.20),
    new THREE.Vector2(0.135, 0.26),
    new THREE.Vector2(0.155, 0.29),
    new THREE.Vector2(0.11, 0.29),
  ], 12));

  const urnSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.112, 0.095, 0.032, 10));
  const urnSoilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d241d, roughness: 0.94 }));
  const lilyCalyxGeo = tracker.geo(new THREE.ConeGeometry(0.016, 0.028, 6));
  lilyCalyxGeo.rotateX(Math.PI);

  for (const sx of [-0.74, 0.74]) {
    const urn = new THREE.Mesh(urnGeo, mats.marbleTrim);
    urn.position.set(sx, 0.34, 0.30);
    const urnSoil = new THREE.Mesh(urnSoilGeo, urnSoilMat);
    urnSoil.position.set(sx, 0.59, 0.30);
    root.add(urn, urnSoil);
    // 6 片翠绿舒展弧叶 + 3 朵带弯曲花茎插入花钵的精致立体六瓣白百合
    for (let l = 0; l < 6; l++) {
      const la = (l / 6) * Math.PI * 2 + 0.3;
      const lf = new THREE.Mesh(flowerAssets.leafGeo, flowerAssets.leafMat);
      lf.position.set(sx + Math.cos(la) * 0.04, 0.61, 0.30 + Math.sin(la) * 0.04);
      lf.rotation.set(0.32, la, 0);
      lf.scale.setScalar(0.68);
      root.add(lf);
    }
    for (let k = 0; k < 3; k++) {
      const ka = (k / 3) * Math.PI * 2 + 0.5;
      const lx = sx + Math.cos(ka) * 0.05;
      const ly = 0.68 + (k === 0 ? 0.05 : 0.01);
      const lz = 0.30 + Math.sin(ka) * 0.05;
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx + Math.cos(ka) * 0.016, 0.54, 0.30 + Math.sin(ka) * 0.016),
        new THREE.Vector3(sx + Math.cos(ka) * 0.036, 0.625, 0.30 + Math.sin(ka) * 0.036),
        new THREE.Vector3(lx, ly + 0.010, lz),
      ]);
      const stem = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0065, 6, false)),
        flowerAssets.leafMat
      );
      const calyx = new THREE.Mesh(lilyCalyxGeo, flowerAssets.leafLightMat);
      calyx.position.set(lx, ly - 0.004, lz);
      calyx.rotation.set(0.24, ka, 0);
      const lily = buildSculptedWhiteLily(THREE, tracker, flowerAssets.petalGeo, flowerAssets.lilyMat, flowerAssets.stamenMat, k === 0 ? 1.05 : 0.88);
      lily.position.set(lx, ly, lz);
      lily.rotation.set(0.24, ka, 0);
      root.add(stem, calyx, lily);
    }
  }

  // 极柔和顶饰星晕（克制绝不漏白光）
  const glowTex = safeGetGlowDisc(worldTex);
  const crestHaloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.07,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let crestHalo = null;
  if (crestHaloMat) {
    crestHalo = new THREE.Sprite(crestHaloMat);
    crestHalo.position.set(0, 3.40, 0.08);
    crestHalo.scale.set(0.85, 0.85, 1);
    root.add(crestHalo);
  }

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      ornateFrame.update(elapsed, env);
      inspectPulse = Math.max(0, inspectPulse - dt * 0.65);
      const duskF = (env && env.duskFactor) || 0;
      const nightF = (env && env.nightFactor) || 0;

      if (tabletFaceMat) {
        tabletFaceMat.emissiveIntensity = Math.min(0.16, 0.02 + duskF * 0.025 + nightF * 0.06 + inspectPulse * 0.08);
      }
      finial.rotation.y = elapsed * (0.7 + inspectPulse * 2.6);
      if (crestHaloMat && crestHalo) {
        crestHaloMat.opacity = Math.min(0.36, 0.06 + duskF * 0.04 + nightF * 0.08 + inspectPulse * 0.24);
        const sc = 0.82 + inspectPulse * 0.42;
        crestHalo.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * 英雄物品景 ③：林径雪瓷白石长凳 + 毕业生手记书堆 + 立体白百合铃兰花束
 */
function buildMemorialBenchAndNotes(THREE, tracker, H, worldTex, mats, flowerAssets) {
  const root = new THREE.Group();

  const benchShadow = H.createContactShadowDecal(tracker, {
    w: 2.02,
    d: 0.96,
    opacity: 0.20,
    y: 0.009,
    color: 0x1b303a,
    shape: 'oval',
  });
  root.add(benchShadow);

  // 精雕古典欧式卷草狮脚雪瓷白石长凳（ExtrudeGeometry S 形曲线雕花石腿 + 雕花垂边座面 + 香槟金菱花浮雕，告别两块方砖顶平板！）
  const scrollLegShape = new THREE.Shape();
  scrollLegShape.moveTo(-0.26, 0.0);
  scrollLegShape.lineTo(0.26, 0.0);
  scrollLegShape.quadraticCurveTo(0.28, 0.07, 0.20, 0.11);
  scrollLegShape.quadraticCurveTo(0.14, 0.20, 0.21, 0.30);
  scrollLegShape.quadraticCurveTo(0.28, 0.37, 0.24, 0.42);
  scrollLegShape.lineTo(-0.24, 0.42);
  scrollLegShape.quadraticCurveTo(-0.28, 0.37, -0.21, 0.30);
  scrollLegShape.quadraticCurveTo(-0.14, 0.20, -0.20, 0.11);
  scrollLegShape.quadraticCurveTo(-0.28, 0.07, -0.26, 0.0);
  scrollLegShape.closePath();
  const scrollLegGeo = tracker.geo(new THREE.ExtrudeGeometry(scrollLegShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  scrollLegGeo.translate(0, 0, -0.07);
  scrollLegGeo.rotateY(Math.PI * 0.5);
  const legStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));

  for (const lx of [-0.56, 0.56]) {
    const foot = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.28, 0.06, 0.58, 0.014), mats.ashlarStone);
    foot.position.set(lx, 0.03, 0);
    foot.receiveShadow = true;
    const pier = new THREE.Mesh(scrollLegGeo, mats.marbleTrim);
    pier.position.set(lx, 0.04, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.026, 0.50)), mats.gold);
    goldBand.position.set(lx, 0.445, 0);
    // 卷草腿前后精致鎏金圆花饰
    [-0.23, 0.23].forEach((sz) => {
      const stud = new THREE.Mesh(legStudGeo, mats.gold);
      stud.scale.set(0.85, 0.85, 0.55);
      stud.position.set(lx, 0.34, sz);
      root.add(stud);
    });
    root.add(foot, pier, goldBand);
  }
  const tieCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.54, 0.18, 0),
    new THREE.Vector3(-0.24, 0.24, 0),
    new THREE.Vector3(0.0, 0.26, 0),
    new THREE.Vector3(0.24, 0.24, 0),
    new THREE.Vector3(0.54, 0.18, 0),
  ]);
  const tieBeam = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tieCurve, 16, 0.042, 8, false)), mats.ashlarStone);
  const tieCenterGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.045, 0)), mats.gold);
  tieCenterGem.scale.set(1.2, 0.85, 0.7);
  tieCenterGem.position.set(0, 0.26, 0.035);
  const seatBase = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 1.54, 0.055, 0.56, 0.014), mats.ashlarStone);
  seatBase.position.y = 0.47;
  const seatTop = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 1.66, 0.080, 0.64, 0.020), mats.marbleTrim);
  seatTop.position.y = 0.515;
  seatTop.castShadow = true;
  seatTop.receiveShadow = true;
  const goldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.022, 0.635)), mats.gold);
  goldTrim.position.y = 0.492;
  // 座面正前中央香槟金菱花装饰扣
  const seatFrontGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), mats.gold);
  seatFrontGem.scale.set(1.35, 0.72, 0.45);
  seatFrontGem.position.set(0, 0.492, 0.322);
  root.add(tieBeam, tieCenterGem, seatBase, seatTop, goldTrim, seatFrontGem);

  // 1. 长凳左端精装毕业生手记书堆
  const seatBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 1,
    scale: 0.84,
    seed: 73,
    withShadow: false,
  });
  seatBookstack.position.set(-0.42, 0.552, -0.02);
  seatBookstack.rotation.y = 0.26;
  root.add(seatBookstack);

  // 2. 长凳中央系着冰蓝丝带的「林间毕业手记」可交互单本
  const diaryRig = new THREE.Group();
  diaryRig.position.set(0.14, 0.554, 0.04);
  diaryRig.rotation.y = -0.18;

  const coverTex = createGraduateDiaryCoverTexture(THREE, tracker, H);
  const diaryCoverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: coverTex ? 0xffffff : 0x1658eb,
    ...(coverTex ? { map: coverTex } : {}),
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.04,
    roughness: 0.44,
    metalness: 0.12,
  }));
  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x15368a, roughness: 0.55 }));
  const pageMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.85 }));

  const bw = 0.24;
  const bd = 0.31;
  const bh = 0.048;
  const botB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.008, bd)), leatherMat);
  botB.position.y = 0.004;
  const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw - 0.016, bh - 0.016, bd - 0.018)), pageMat);
  pages.position.set(0.004, bh * 0.5, 0);
  const topB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.009, bd)), leatherMat);
  topB.position.y = bh - 0.0045;
  const coverFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bw * 0.96, bd * 0.96)), diaryCoverMat);
  coverFace.rotation.x = -Math.PI * 0.5;
  coverFace.position.y = bh + 0.0015;

  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.16,
    roughness: 0.48,
  }));
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, bh * 0.55, 0.04),
    new THREE.Vector3(0.04, bh * 0.48, bd * 0.52),
    new THREE.Vector3(0.05, 0.01, bd * 0.62),
    new THREE.Vector3(0.06, -0.05, bd * 0.70),
  ]);
  const ribbon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribbonCurve, 10, 0.005, 6, false)), ribbonMat);
  diaryRig.add(botB, pages, topB, coverFace, ribbon);

  const glowTex = safeGetGlowDisc(worldTex);
  const glintMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf6df9c,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let glint = null;
  if (glintMat) {
    glint = new THREE.Sprite(glintMat);
    glint.position.set(0, 0.14, 0);
    glint.scale.set(0.36, 0.36, 1);
    diaryRig.add(glint);
  }
  root.add(diaryRig);

  // 3. 长凳右端系皇家蓝丝带的精致立体白百合与绿叶花束（有机弯曲花茎，告别直圆柱棍！）
  const bouquet = new THREE.Group();
  bouquet.position.set(0.50, 0.568, -0.06);
  bouquet.rotation.set(0.10, -0.45, 0.05);
  for (let k = 0; k < 4; k++) {
    const a = (k - 1.5) * 0.20;
    const oz = (k - 1.5) * 0.022;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.13, 0.010, oz * 0.6),
      new THREE.Vector3(0.05, 0.018, oz * 0.9),
      new THREE.Vector3(-0.04, 0.024 + (k % 2) * 0.008, oz * 1.1),
      new THREE.Vector3(-0.13 - (k % 2) * 0.025, 0.032 + (k % 2) * 0.014, (k - 1.5) * 0.034),
    ]);
    const st = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0065, 6, false)), flowerAssets.leafMat);
    const lf = new THREE.Mesh(flowerAssets.leafGeo, flowerAssets.leafMat);
    lf.position.set(0.04, 0.018, oz);
    lf.rotation.set(Math.PI * 0.44, a - 0.5, 0.35);
    lf.scale.setScalar(0.56);
    const lily = buildSculptedWhiteLily(THREE, tracker, flowerAssets.petalGeo, flowerAssets.lilyMat, flowerAssets.stamenMat, 0.78);
    lily.position.set(-0.13 - (k % 2) * 0.025, 0.032 + (k % 2) * 0.014, (k - 1.5) * 0.034);
    lily.rotation.z = Math.PI * 0.42;
    bouquet.add(st, lf, lily);
  }
  const tieBow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.010, 6, 12)), mats.royalBlue);
  tieBow.rotation.y = Math.PI * 0.5;
  tieBow.position.set(0.04, 0.02, 0);
  bouquet.add(tieBow);
  root.add(bouquet);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.4;
    },
    update(dt, elapsed, env) {
      seatBookstack.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.4) * Math.PI) : 0;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;

      diaryRig.position.y = 0.554 + lift * 0.15 + (lift > 0.01 ? Math.sin(elapsed * 5.0) * 0.014 : 0);
      diaryRig.rotation.z = Math.sin(elapsed * 3.2) * 0.06 * lift;
      diaryRig.rotation.x = -0.14 * lift;
      diaryCoverMat.emissiveIntensity = 0.04 + duskF * 0.04 + nightF * 0.09 + lift * 0.30;

      if (glintMat && glint) {
        glintMat.opacity = Math.min(0.55, 0.10 + 0.05 * Math.sin(elapsed * 2.6) + nightF * 0.10 + lift * 0.36);
        const sc = 0.34 + lift * 0.38 + 0.04 * Math.sin(elapsed * 3.0);
        glint.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * 英雄物品景 ④：雕花复古铸铁纪念林灯柱（H.createCarvedLanternPost, withLight: false）
 */
function buildMemorialLanternPost(THREE, tracker, H, worldTex, mats, { height = 3.25, style = 'curved', idx = 0 } = {}) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.22,
    d: 1.22,
    opacity: 0.21,
    y: 0.009,
    color: 0x1b303a,
    shape: 'oval',
  });
  root.add(shadow);

  // 八角雪瓷白石灯座 + 地下稳固延伸石础（确保岸坡处绝不悬脚！）+ 淡金腰环
  const subFooting = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.40, 0.44, 0.28, 8)), mats.ashlarStone);
  subFooting.position.y = -0.14;
  subFooting.receiveShadow = true;
  const basePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.40, 0.24, 8)), mats.ashlarStone);
  basePlinth.position.y = 0.12;
  basePlinth.receiveShadow = true;
  const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.055, 8)), mats.marbleTrim);
  collar.position.y = 0.18;
  const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.016, 6, 8)), mats.gold);
  goldRing.rotation.x = Math.PI * 0.5;
  goldRing.rotation.z = Math.PI / 8;
  goldRing.position.y = 0.24;
  root.add(subFooting, basePlinth, collar, goldRing);

  const post = H.createCarvedLanternPost(tracker, {
    height,
    style,
    color: 0xffd78a,
    ironColor: 0x202d42,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  post.position.y = 0.24;
  root.add(post);

  // 遍历 post 中全部 Sprite 光晕，彻底压制黄昏晴天过曝纯白死斑（scale 0.65..0.85m, opacity <= 0.24）
  const postSprites = [];
  post.traverse((ch) => {
    if (ch.isSprite && ch.material) {
      const isOuter = ch.renderOrder >= 3 || ch.scale.x > 1.0;
      const initSc = isOuter ? 0.78 : 0.66;
      ch.scale.set(initSc, initSc, 1);
      ch.material.opacity = isOuter ? 0.18 : 0.20;
      postSprites.push({ sprite: ch, mat: ch.material, isOuter });
    } else if (ch.isMesh && ch.material && ch.material.toneMapped === false) {
      ch.material.toneMapped = true;
    }
  });
  if (post.glassMat) {
    post.glassMat.emissiveIntensity = 0.76;
  }

  // 柔和暖金地面光池（零额外 PointLight，随黄昏/夜色轻柔晕染石径与草缘）
  const glowDiscTex = typeof worldTex?.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let groundPoolMat = null;
  if (glowDiscTex) {
    const poolGeo = tracker.geo(new THREE.CircleGeometry(1.26, 22));
    poolGeo.rotateX(-Math.PI * 0.5);
    groundPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc86e,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const groundPool = new THREE.Mesh(poolGeo, groundPoolMat);
    groundPool.position.set(style === 'curved' ? 0.42 : 0, 0.016, 0);
    groundPool.renderOrder = 2;
    root.add(groundPool);
  }

  return {
    group: root,
    update(elapsed, env) {
      post.update(elapsed, env);
      const dF = (env && env.duskFactor) || 0;
      const nF = (env && env.nightFactor) || 0;
      const pureNight = Math.max(0, Math.min(1, (nF - dF * 0.30) / 0.70));
      const breath = 0.95 + 0.05 * Math.sin(elapsed * 4.2 + idx * 1.7);
      if (post.glassMat) {
        post.glassMat.emissiveIntensity = Math.min(1.02, (0.64 + dF * 0.16 + pureNight * 0.24) * breath);
      }
      for (let s = 0; s < postSprites.length; s++) {
        const ps = postSprites[s];
        const baseSc = ps.isOuter ? (0.76 + pureNight * 0.06) : (0.66 + pureNight * 0.05);
        const clampedSc = Math.max(0.65, Math.min(0.85, baseSc * breath));
        ps.sprite.scale.set(clampedSc, clampedSc, 1);
        const targetOp = ps.isOuter
          ? (0.14 + dF * 0.05 + pureNight * 0.05) * breath
          : (0.15 + dF * 0.06 + pureNight * 0.04) * breath;
        ps.mat.opacity = Math.min(0.24, targetOp);
      }
      if (groundPoolMat) {
        groundPoolMat.opacity = Math.min(0.30, (0.10 + dF * 0.10 + pureNight * 0.12) * breath);
      }
    },
  };
}

/**
 * 次级微细节：立体翠绿弧叶 + 精致北极铃兰花丛 + 淡蓝绣球花团
 * （彻底删除 frostBloom 深蓝碎布五角星纸片球，全程立体 3D 植物花叶建模！）
 */
function buildLilyOfTheValleyPatch(THREE, tracker, H, mats, flowerAssets, { width = 1.25, depth = 0.85, seed = 1 } = {}) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: width + 0.18,
    d: depth + 0.18,
    opacity: 0.18,
    y: 0.009,
    color: 0x1b303a,
    shape: 'oval',
  });
  root.add(shadow);

  let s = (seed * 2654435761) >>> 0;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // 1. 14 片舒展弯曲的翠绿铃兰阔叶底托（真实植物层次，零碎布纸片！）
  const leafCount = 14;
  for (let i = 0; i < leafCount; i++) {
    const a = (i / leafCount) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const ox = Math.cos(a) * width * (0.14 + rng() * 0.26);
    const oz = Math.sin(a) * depth * (0.14 + rng() * 0.26);
    const lf = new THREE.Mesh(flowerAssets.leafGeo, i % 2 === 0 ? flowerAssets.leafMat : flowerAssets.leafLightMat);
    lf.position.set(ox, 0.02, oz);
    lf.rotation.set(0.24 + rng() * 0.28, a, (rng() - 0.5) * 0.18);
    const sc = 0.82 + rng() * 0.45;
    lf.scale.set(sc, sc, sc);
    root.add(lf);
  }

  // 2. 3 团精致立体冰蓝/雪白小绣球花球（下移落座于翠绿叶簇表面 + 补建弯曲木质花茎与托叶扎根泥土，零凌空悬浮！）
  const headCount = 3;
  for (let h = 0; h < headCount; h++) {
    const ha = (h / headCount) * Math.PI * 2 + seed * 0.7;
    const hx = Math.cos(ha) * width * 0.28;
    const hz = Math.sin(ha) * depth * 0.24;
    const hy = 0.165 + rng() * 0.055;
    const hydStemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx * 0.45, -0.02, hz * 0.45),
      new THREE.Vector3(hx * 0.78, hy * 0.54, hz * 0.78),
      new THREE.Vector3(hx, hy, hz),
    ]);
    const hydStem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(hydStemCurve, 7, 0.0085, 5, false)),
      flowerAssets.leafMat
    );
    root.add(hydStem);
    for (let cl = 0; cl < 2; cl++) {
      const cla = ha + (cl === 0 ? 0.85 : -0.85);
      const collarLeaf = new THREE.Mesh(flowerAssets.leafGeo, cl === 0 ? flowerAssets.leafMat : flowerAssets.leafLightMat);
      collarLeaf.position.set(hx * 0.88, Math.max(0.02, hy - 0.075), hz * 0.88);
      collarLeaf.rotation.set(0.46, cla, 0);
      collarLeaf.scale.setScalar(0.56);
      root.add(collarLeaf);
    }
    const headG = new THREE.Group();
    headG.position.set(hx, hy, hz);
    const headR = 0.095;
    const core = new THREE.Mesh(flowerAssets.hydCoreGeo, flowerAssets.hydCoreMat);
    headG.add(core);
    const floretCount = 34;
    for (let f = 0; f < floretCount; f++) {
      const ff = (f + 0.5) / floretCount;
      const phi = Math.acos(Math.max(-1, Math.min(1, 1 - 1.60 * ff)));
      const th = f * 2.3999632 + h * 1.17;
      const radJ = headR * (0.78 + rng() * 0.24);
      const fx = Math.sin(phi) * Math.cos(th) * radJ;
      const fy = Math.cos(phi) * radJ * 0.90;
      const fz = Math.sin(phi) * Math.sin(th) * radJ;
      const fMat = ff > 0.62
        ? flowerAssets.hydRoyalMat
        : (ff > 0.22 ? ((f + h) % 3 === 0 ? flowerAssets.hydRoyalMat : flowerAssets.hydBlueMat) : ((f + h) % 2 === 0 ? flowerAssets.hydIceMat : flowerAssets.hydBlueMat));
      const fl = new THREE.Mesh(flowerAssets.floretGeo, fMat);
      fl.position.set(fx, fy, fz);
      fl.lookAt(fx * 4, fy * 4, fz * 4);
      fl.rotateZ(rng() * Math.PI * 0.5);
      fl.scale.setScalar(0.92 + rng() * 0.30);
      headG.add(fl);
    }
    root.add(headG);
  }

  // 3. 5 枝纤细拱垂北极铃兰花茎（每枝悬垂 4 朵精巧娇小雪瓷小铃铛，绝不发大如白大葱！）
  const bellGeo = flowerAssets.bellGeo;
  const stems = [];
  const count = 5;
  for (let i = 0; i < count; i++) {
    const sg = new THREE.Group();
    const ox = ((i / (count - 1)) - 0.5) * width * 0.58;
    const oz = (i % 2 === 0 ? 1 : -1) * depth * 0.16;
    const sh = 0.34 + (i % 3) * 0.07;
    const dir = i % 2 === 0 ? 1 : -1;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(dir * 0.04, sh * 0.68, 0.02),
      new THREE.Vector3(dir * 0.12, sh, 0.05),
      new THREE.Vector3(dir * 0.17, sh - 0.06, 0.08),
    ]);
    const stemMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 10, 0.0055, 5, false)), flowerAssets.leafMat);
    sg.add(stemMesh);

    const bellT = [0.56, 0.72, 0.86, 0.98];
    for (let b = 0; b < bellT.length; b++) {
      const pt = curve.getPoint(bellT[b]);
      const bell = new THREE.Mesh(bellGeo, flowerAssets.bellMat);
      bell.position.set(pt.x, pt.y - 0.026, pt.z);
      bell.rotation.z = -dir * 0.18;
      bell.scale.setScalar(0.82 + (1 - b * 0.12) * 0.25);
      sg.add(bell);
    }

    sg.position.set(ox, 0, oz);
    root.add(sg);
    stems.push({ group: sg, phase: seed * 1.3 + i * 1.4 });
  }

  return {
    group: root,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const duskF = (env && env.duskFactor) || 0;
      const nightF = (env && env.nightFactor) || 0;
      flowerAssets.bellMat.emissiveIntensity = 0.16 + duskF * 0.10 + nightF * 0.24 + 0.04 * Math.sin(elapsed * 2.1 + seed);
      const amp = 0.04 + wind * 0.085;
      for (let i = 0; i < stems.length; i++) {
        const st = stems[i];
        st.group.rotation.z = Math.sin(elapsed * 2.0 + st.phase) * amp;
        st.group.rotation.x = Math.cos(elapsed * 1.55 + st.phase) * amp * 0.55;
      }
    },
  };
}

/** 共享立体四瓣绣球小花几何体 */
function createPropsFloretGeo(THREE, tracker) {
  const p = new THREE.PlaneGeometry(0.048, 0.048, 1, 1);
  const pPos = p.attributes.position;
  const pNorm = p.attributes.normal;
  const pIdx = p.index;
  const vPer = pPos.count;
  const outPos = new Float32Array(vPer * 4 * 3);
  const outNorm = new Float32Array(vPer * 4 * 3);
  const outIdx = [];
  const dummy = new THREE.Object3D();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nMat = new THREE.Matrix3();
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    dummy.position.set(Math.cos(a) * 0.023, Math.sin(a) * 0.023, 0.007);
    dummy.rotation.set(0.28 * Math.sin(a), -0.28 * Math.cos(a), a);
    dummy.scale.set(1.06, 0.90, 1.0);
    dummy.updateMatrix();
    nMat.getNormalMatrix(dummy.matrix);
    const off = k * vPer;
    for (let i = 0; i < vPer; i++) {
      v.fromBufferAttribute(pPos, i).applyMatrix4(dummy.matrix);
      outPos[(off + i) * 3] = v.x;
      outPos[(off + i) * 3 + 1] = v.y;
      outPos[(off + i) * 3 + 2] = v.z;
      n.fromBufferAttribute(pNorm, i).applyMatrix3(nMat).normalize();
      outNorm[(off + i) * 3] = n.x;
      outNorm[(off + i) * 3 + 1] = n.y;
      outNorm[(off + i) * 3 + 2] = n.z;
    }
    for (let j = 0; j < pIdx.count; j++) outIdx.push(pIdx.getX(j) + off);
  }
  p.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
  geo.setIndex(outIdx);
  return tracker.geo(geo);
}

/* ============================================================================
 * 物品景增强主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'memorial_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const marblePbr = safeGetMarblePbr(worldTex);

  // 共享雪瓷大理石 + 皇家蓝 + 淡金 + 锻铁材质库
  const mats = {
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xebf2fa,
      ...(marblePbr.map ? { map: marblePbr.map } : {}),
      ...(marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
      ...(marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.016 } : {}),
      ...(marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.52,
      metalness: 0.05,
    })),
    marbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5faff,
      ...(marblePbr.map ? { map: marblePbr.map } : {}),
      ...(marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.36,
      metalness: 0.07,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.38,
      metalness: 0.16,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3bf68,
      roughness: 0.28,
      metalness: 0.86,
      emissive: new THREE.Color(0x8a6420),
      emissiveIntensity: 0.05,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x243144,
      roughness: 0.38,
      metalness: 0.82,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5d3d27,
      roughness: 0.70,
      metalness: 0.04,
    })),
  };

  // 共享精细 3D 植物花叶资产（零乒乓球、零白大葱、零深蓝碎布！）
  const flowerAssets = {
    leafGeo: createCurvedBotanicalLeafGeo(THREE, tracker, 0.13, 0.36),
    petalGeo: createLilyPetalGeo(THREE, tracker),
    floretGeo: createPropsFloretGeo(THREE, tracker),
    bellGeo: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.042),
      new THREE.Vector2(0.013, 0.034),
      new THREE.Vector2(0.022, 0.016),
      new THREE.Vector2(0.030, 0.004),
      new THREE.Vector2(0.032, 0.0),
    ], 8)),
    leafMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x224f35, emissive: new THREE.Color(0x091d12), emissiveIntensity: 0.05, roughness: 0.74, side: THREE.DoubleSide })),
    leafLightMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x356447, emissive: new THREE.Color(0x0d2617), emissiveIntensity: 0.05, roughness: 0.72, side: THREE.DoubleSide })),
    lilyMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf8fbff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.10,
      roughness: 0.28,
      clearcoat: 0.5,
      side: THREE.DoubleSide,
    })),
    stamenMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5c85c,
      emissive: new THREE.Color(0xeab308),
      emissiveIntensity: 0.22,
      roughness: 0.42,
    })),
    bellMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf6fbff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.18,
      roughness: 0.24,
      clearcoat: 0.7,
      side: THREE.DoubleSide,
    })),
    hydCoreGeo: tracker.geo(new THREE.SphereGeometry(0.028, 7, 6)),
    hydCoreMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x132b5e, roughness: 0.88 })),
    hydRoyalMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: new THREE.Color(0x0f2260), emissiveIntensity: 0.09, roughness: 0.50, side: THREE.DoubleSide })),
    hydBlueMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.46, side: THREE.DoubleSide })),
    hydIceMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbe8ff, roughness: 0.44, side: THREE.DoubleSide })),
  };

  // ==========================================================================
  // 1. 英雄物品景 ①：雕花铁艺白石祈愿丝带拱架（西移至 x: -6.35, z: -3.35，与主碑亭 -5.05 净空 0.38m、西围墙 -7.65 净空 0.38m！）
  // ==========================================================================
  const prayerArbor = buildPrayerRibbonBirchArbor(THREE, tracker, H, worldTex, mats);
  prayerArbor.group.position.set(-6.35, 0, -3.35);
  prayerArbor.group.rotation.y = 0.14;
  group.add(prayerArbor.group);

  // ==========================================================================
  // 2. 英雄物品景 ②：历届毕业生刻名白石纪念碑（东移至 x: 14.15 彻底避免默认右边缘半截漏光！）
  // ==========================================================================
  const alumniMonument = buildWhiteStoneAlumniMonument(THREE, tracker, H, worldTex, mats, flowerAssets);
  alumniMonument.group.position.set(14.15, 0, -3.25);
  alumniMonument.group.rotation.y = -0.28;
  group.add(alumniMonument.group);

  // ==========================================================================
  // 3. 英雄物品景 ③：林径白石长凳与毕业生手记书堆（x: -8.55, z: 2.38）
  // ==========================================================================
  const benchNotes = buildMemorialBenchAndNotes(THREE, tracker, H, worldTex, mats, flowerAssets);
  benchNotes.group.position.set(-8.55, 0, 2.38);
  benchNotes.group.rotation.y = Math.PI - 0.10;
  group.add(benchNotes.group);

  // ==========================================================================
  // 4. 英雄物品景 ④：4 座雕花复古铸铁纪念林灯柱（strictly withLight: false）
  //    第 3 座铸铁灯右移至 (3.15, -3.65) 彻底告别从长椅 bench1 背后戳出，优雅侧照石径与长椅且脱离树冠！
  // ==========================================================================
  const lampSpecs = [
    { x: -16.15, z: -2.65, ry: -0.45, height: 3.16, style: 'curved' },
    { x: -14.85, z: -2.45, ry: -0.25, height: 3.24, style: 'standing' },
    { x: 3.15,   z: -3.65, ry: -1.75, height: 2.55, style: 'curved' },
    { x: 16.35,  z: -2.15, ry: -0.62, height: 3.16, style: 'curved' },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lampSpecs.length; i++) {
    const ls = lampSpecs[i];
    const lp = buildMemorialLanternPost(THREE, tracker, H, worldTex, mats, {
      height: ls.height,
      style: ls.style,
      idx: i,
    });
    lp.group.position.set(ls.x, 0, ls.z);
    lp.group.rotation.y = ls.ry;
    group.add(lp.group);
    lanternPosts.push(lp);
  }

  // ==========================================================================
  // 5. 次级微细节：立体翠绿北极铃兰与蓝绣球花丛 + 地面散落微细节 + 精致星芒微尘
  // ==========================================================================
  // 严格移除被祈愿架/碑亭活埋的原 [0]/[1] 花丛；所有花丛与石台、书堆 (-7.53, 2.24) 及石灯 (-6.3, 2.25) 保持充裕净空！
  const lilySpecs = [
    { x: 12.25,  z: -3.15, width: 1.08, depth: 0.74, seed: 37 },
    { x: 15.85,  z: -3.15, width: 1.08, depth: 0.74, seed: 53 },
    { x: -9.80,  z: 3.15,  width: 0.94, depth: 0.64, seed: 67 },
    { x: -7.25,  z: 3.50,  width: 0.94, depth: 0.64, seed: 79 },
    { x: -14.55, z: -3.10, width: 1.16, depth: 0.78, seed: 89 },
    { x: 16.95,  z: -3.00, width: 1.12, depth: 0.76, seed: 97 },
  ];
  const lilyPatches = [];
  for (let i = 0; i < lilySpecs.length; i++) {
    const lp = buildLilyOfTheValleyPatch(THREE, tracker, H, mats, flowerAssets, lilySpecs[i]);
    lp.group.position.set(lilySpecs[i].x, 0, lilySpecs[i].z);
    group.add(lp.group);
    lilyPatches.push(lp);
  }

  // 地面自然散落微细节（飘落光瓣 / 残雪 / 霜叶 / 祈愿纸笺）
  const scatters = [];
  const scatterDefs = [
    { type: 'petals', x: -2.0,  z: -1.85, count: 22, radius: 2.35, scale: 0.90, seed: 201 },
    { type: 'petals', x: -6.35, z: -2.45, count: 18, radius: 1.75, scale: 0.86, seed: 211 },
    { type: 'petals', x: 3.25,  z: 1.35,  count: 16, radius: 1.65, scale: 0.84, seed: 223 },
    { type: 'snow',   x: -13.0, z: -3.95, count: 10, radius: 1.45, scale: 0.68, color: 0xf2f8ff, seed: 307 },
    { type: 'snow',   x: 15.25, z: -3.55, count: 10, radius: 1.45, scale: 0.68, color: 0xf2f8ff, seed: 313 },
    { type: 'snow',   x: -12.8, z: 2.75,  count: 8,  radius: 1.30, scale: 0.64, color: 0xf2f8ff, seed: 331 },
    { type: 'snow',   x: 13.65, z: 2.65,  count: 8,  radius: 1.30, scale: 0.64, color: 0xf2f8ff, seed: 347 },
    { type: 'leaves', x: -9.45, z: 1.85,  count: 16, radius: 1.60, scale: 0.84, seed: 401 },
    { type: 'leaves', x: 14.35, z: -1.05, count: 16, radius: 1.60, scale: 0.84, seed: 409 },
  ];
  for (let i = 0; i < scatterDefs.length; i++) {
    const sd = scatterDefs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: sd.type,
      count: sd.count,
      ...(sd.width !== undefined ? { width: sd.width, depth: sd.depth } : { radius: sd.radius }),
      scale: sd.scale,
      ...(sd.color !== undefined ? { color: sd.color } : {}),
      seed: sd.seed,
      y: 0.015,
    });
    sc.position.set(sd.x, 0, sd.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 两束精致纤细的局部星芒微尘（瘦身至 7.5px，暖香槟金 + 冰青微光，杜绝大荧光彩灯圆饼！）
  const arborMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 22 : 42,
    width: 2.8,
    height: 3.5,
    depth: 1.8,
    colors: [0xf4f9ff, 0xa8e0ff, 0xf6df9c],
    size: 7.5,
    opacity: 0.36,
    speed: 0.24,
    seed: 811,
  });
  arborMotes.position.set(-6.35, 2.05, -3.15);
  group.add(arborMotes);

  const monumentMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 20 : 38,
    width: 3.0,
    height: 3.6,
    depth: 2.0,
    colors: [0xf4f9ff, 0xbae6fd, 0xf6df9c],
    size: 7.5,
    opacity: 0.34,
    speed: 0.22,
    seed: 827,
  });
  monumentMotes.position.set(14.15, 2.05, -2.85);
  group.add(monumentMotes);

  // ==========================================================================
  // 6. 3 处原著感 [E] 微交互（全避开基底交互与出口 >= 2.45m）
  // ==========================================================================
  const ribbonLore = [
    '几条皇家蓝与香槟金的丝带在雕花铁艺拱架下轻晃，最外侧系着一枚小小的铜铃——风一吹过，细碎清音便落进树影里。',
    '丝带背面用工整的细笔写着往届学子的心愿：有人盼着北境早春少下几场雪，也有人只写了一句「希望下个秋日还能和朋友同桌喝热可可」。',
    '你替被晚风吹缠的一缕浅青丝带轻轻理顺，指尖还沾着微凉的露气；身旁的白桦叶沙沙作响，像是替这片林子温柔地道了一声谢。',
  ];

  const monumentLore = [
    '白石刻名碑打磨得温润素净，借着暮色还能辨认出排在前列的熟悉名字——安娜导师、霍尔老师，以及姐姐贝阿特丽丝与艾诺学姐留下的那两行刻字。',
    '最末一行刻痕犹新，旁边留出了一小片尚待填满的空白石面：「星历 735 届 · 愿每一位从阿斯拉走出去的人，都能从容行路，也能悠闲度日。」',
    '石座两侧的白石花钵里插着清晨新采的白百合，花瓣上仍凝着一点融雪水珠，把刻在石面上的旧年星历映得清清亮亮。',
  ];

  const notesLore = [
    '白石长凳上放着一本系着冰蓝丝带的毕业生手记，翻开折角的那页写着：「林间西段石灯傍晚六点半亮起，七点前后林池边的萤火最静。」',
    '夹在书页间的干压铃兰散出淡淡草木香，旁注是一行略显潦草的小字：「听说在这里把烦恼讲给银桦树听，风就会顺路带去远山后面。」',
    '旁边的小花束用皇家蓝缎带收得整整齐齐——想必是哪位刚结束考核的毕业生留给下一位散步至此的学弟妹的小小礼物。',
  ];

  let ribbonIdx = 0;
  let monumentIdx = 0;
  let notesIdx = 0;

  const interactables = [
    {
      id: 'memorial_prayer_ribbons',
      label: '系满丝带的祈愿银桦架',
      prompt: '按 [E] 轻拂 · 系满丝带的祈愿丝带架',
      x: -6.35,
      z: -1.75,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        prayerArbor.triggerWishWave();
        sfx('chime');
        pulse({ color: 0x93c5fd, intensity: 3.4, x: -6.35, y: 2.3, z: -3.15 });
        msg(ribbonLore[ribbonIdx % ribbonLore.length], 4600);
        ribbonIdx++;
      },
    },
    {
      id: 'memorial_alumni_monument',
      label: '历届毕业生刻名白石碑',
      prompt: '按 [E] 驻足阅览 · 历届毕业生刻名白石碑',
      x: 13.85,
      z: -1.10,
      radius: 1.85,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        alumniMonument.triggerInspect();
        sfx('paper');
        pulse({ color: 0xbae6fd, intensity: 3.0, x: 14.15, y: 2.1, z: -3.0 });
        msg(monumentLore[monumentIdx % monumentLore.length], 4600);
        monumentIdx++;
      },
    },
    {
      id: 'memorial_graduate_notes',
      label: '林径石凳上的毕业手记',
      prompt: '按 [E] 翻阅 · 林径石凳上的毕业手记',
      x: -8.55,
      z: 1.35,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        benchNotes.triggerInspect();
        sfx('paper');
        pulse({ color: 0xf6df9c, intensity: 2.8, x: -8.55, y: 1.1, z: 2.25 });
        msg(notesLore[notesIdx % notesLore.length], 4600);
        notesIdx++;
      },
    },
  ];

  const markerColors = [0x93c5fd, 0xbae6fd, 0xf6df9c];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx] || 0x93c5fd,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    let gemMesh = null;
    let ringMesh = null;
    mk.group.traverse((ch) => {
      if (ch.isMesh && ch.geometry) {
        if (ch.geometry.type === 'OctahedronGeometry') gemMesh = ch;
        else if (ch.geometry.type === 'PlaneGeometry') ringMesh = ch;
      }
    });
    if (gemMesh) gemMesh.visible = false;
    mk.group.visible = false;
    group.add(mk.group);
    return { mk, x: item.x, z: item.z, gemMesh, ringMesh };
  });

  // ==========================================================================
  // 每帧动画联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const px = typeof env.playerX === 'number' ? env.playerX : -0.6;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 0.55;

    prayerArbor.update(safeDt, safeElapsed, env);
    alumniMonument.update(safeDt, safeElapsed, env);
    benchNotes.update(safeDt, safeElapsed, env);

    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(safeElapsed, env);
    }
    for (let i = 0; i < lilyPatches.length; i++) {
      lilyPatches[i].update(safeElapsed, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(safeElapsed);
      const dist = Math.hypot(px - im.x, pz - im.z);
      const rawT = Math.max(0, Math.min(1, (2.6 - dist) / 1.0));
      const fade = rawT * rawT * (3 - 2 * rawT);
      im.mk.group.visible = fade > 0.005;
      if (im.gemMesh) {
        im.gemMesh.visible = false;
      }
      if (im.ringMesh && im.ringMesh.material && im.ringMesh.material.uniforms && im.ringMesh.material.uniforms.uOpacity) {
        im.ringMesh.material.uniforms.uOpacity.value *= fade;
      }
    }
    arborMotes.update(safeDt, safeElapsed, env);
    monumentMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}
