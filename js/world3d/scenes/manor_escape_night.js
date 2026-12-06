/**
 * manor_escape_night.js
 * 转折点 · 逃亡雪夜与火光庄园（卷二终幕史诗级高潮场景）
 *
 * 三层冰火对撞构图：
 *   近景：起伏厚雪坡、凌乱打滑的逃生马车双辙、覆雪寒松密林、倾倒黑铁提灯与留信木桩、
 *         崩断马车残轮与皮箱、风雪中轻颤的维斯特利亚蓝银家族缎带
 *   中景：左侧峭壁幽蓝密道暗门（secret）、中后覆雪石路标西林荒径（graveyard_manor）、
 *         右侧风雪木桩与北境远行雪道（road）
 *   远景：火光冲天的维斯特利亚公爵府哥特主堡剪影、GLSL 红染雪夜天穹与体积冲天烈焰、
 *         翻滚升腾的炭黑烟云以及 160 颗随夜风横扫全场的炽热火星余烬
 */

export const SCENE_META = {
  id: 'manor_escape_night',
  defaultTime: 'night',
  defaultWeather: 'clear',
  leafType: 'ember',
  wetGroundOverlay: false,
  walkBounds: { minX: -20, maxX: 20, minZ: -2.4, maxZ: 3.0 },
  camera: { height: 5.3, dist: 15.6, fov: 38, lookY: 2.6, minX: -14.5, maxX: 14.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['回望火光庄园·漫天火星与霜盾誓言', '雪地提灯与留信木桩·扶灯照痕'],
};

/* ============================================================================
 * 本地确定性伪随机工具（保证地形、树木与纹理每次加载完全一致）
 * ============================================================================ */
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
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

/* ============================================================================
 * Pass 3 · 高质量化：本场景定制程序化 CanvasTexture 套件
 * 均交由 tracker.tex() 追踪销毁，绝不污染共享 worldTex / texLib
 * ============================================================================ */
function createCustomTextures(THREE, tracker) {
  function wrapTex(canvas, { repeat = true, rx = 1, ry = 1, srgb = true } = {}) {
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
    if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 1. 寒夜厚雪地貌贴图（雪白高光 + 冷蓝风蚀雪沟 + 冰晶微粒）
  const snowC = makeCanvas(512, 512);
  const snowRC = makeCanvas(512, 512);
  if (snowC && snowRC) {
    const sCtx = snowC.getContext('2d');
    const srCtx = snowRC.getContext('2d');
    const rngS = makeRng(202604);
    sCtx.fillStyle = '#d4e4f7';
    sCtx.fillRect(0, 0, 512, 512);
    srCtx.fillStyle = '#c8c8c8';
    srCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 42; i++) {
      const x = rngS() * 512;
      const y = rngS() * 512;
      const rx = 55 + rngS() * 115;
      const ry = 18 + rngS() * 36;
      const bright = rngS() > 0.42;
      const grad = sCtx.createRadialGradient(x, y, 4, x, y, rx);
      grad.addColorStop(0, bright ? 'rgba(244,250,255,0.42)' : 'rgba(130,162,204,0.34)');
      grad.addColorStop(1, 'rgba(212,228,247,0)');
      sCtx.save();
      sCtx.translate(x, y);
      sCtx.scale(1, ry / rx);
      sCtx.fillStyle = grad;
      sCtx.beginPath();
      sCtx.arc(0, 0, rx, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.restore();
    }
    // 细碎冰晶高光闪烁点
    for (let i = 0; i < 1100; i++) {
      const px = rngS() * 512;
      const py = rngS() * 512;
      const sz = 1 + rngS() * 2.2;
      sCtx.fillStyle = rngS() > 0.3 ? 'rgba(255,255,255,0.65)' : 'rgba(165,212,255,0.45)';
      sCtx.fillRect(px, py, sz, sz);
      const rv = rngS() > 0.72 ? 42 : 168 + Math.floor(rngS() * 50);
      srCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      srCtx.fillRect(px, py, sz + 1, sz + 1);
    }
  }
  const snowMap = snowC ? wrapTex(snowC, { repeat: true, rx: 10, ry: 5, srgb: true }) : null;
  const snowRough = snowRC ? wrapTex(snowRC, { repeat: true, rx: 10, ry: 5, srgb: false }) : null;

  // 2. 仓促凌乱的逃生马车深雪双辙 + 自然错落马蹄与逃亡靴印贴花（柔边无接缝、无机械等距点阵）
  const rutC = makeCanvas(1024, 256);
  if (rutC) {
    const rCtx = rutC.getContext('2d');
    const rngR = makeRng(88412);
    rCtx.clearRect(0, 0, 1024, 256);

    const sampleTrackY = (x, baseY, wobbleAmp, phase) => (
      baseY
      + Math.sin(x * 0.0095 + phase) * wobbleAmp
      + Math.cos(x * 0.023 - phase * 1.4) * 4.5
      + Math.sin(x * 0.047 + phase * 0.7) * 1.8
    );

    // 绘制带有风雪局部填埋起伏与松软压雪脊的深雪车辙
    const drawOrganicRut = (baseY, wobbleAmp, phase) => {
      for (let x = 24; x <= 1000; x += 6) {
        const y = sampleTrackY(x, baseY, wobbleAmp, phase);
        const driftBreak = 0.55 + 0.45 * Math.sin(x * 0.017 + phase * 3.1) * Math.cos(x * 0.006 + phase);
        const widthMod = 0.82 + 0.34 * Math.sin(x * 0.029 + phase * 2.0);
        const edgeAlpha = Math.min(1, (x - 24) / 96, (1000 - x) / 96);

        // 车辙双侧压出的蓬松月白雪脊
        for (const side of [-1, 1]) {
          const by = y + side * (12.5 * widthMod);
          const bg = rCtx.createRadialGradient(x, by, 1.5, x, by, 15 * widthMod);
          bg.addColorStop(0.0, `rgba(232,244,255,${(0.18 * edgeAlpha * (0.65 + 0.35 * driftBreak)).toFixed(3)})`);
          bg.addColorStop(1.0, 'rgba(232,244,255,0)');
          rCtx.fillStyle = bg;
          rCtx.beginPath();
          rCtx.arc(x, by, 15 * widthMod, 0, Math.PI * 2);
          rCtx.fill();
        }

        // 中央压实蓝灰深雪暗沟（柔化多层次叠加，自然深浅过渡）
        const depthA = (0.28 + 0.24 * driftBreak) * edgeAlpha;
        const dg = rCtx.createRadialGradient(x, y, 1.2, x, y, 13.5 * widthMod);
        dg.addColorStop(0.0, `rgba(34,48,74,${depthA.toFixed(3)})`);
        dg.addColorStop(0.55, `rgba(56,78,112,${(depthA * 0.58).toFixed(3)})`);
        dg.addColorStop(1.0, 'rgba(56,78,112,0)');
        rCtx.fillStyle = dg;
        rCtx.beginPath();
        rCtx.arc(x, y, 13.5 * widthMod, 0, Math.PI * 2);
        rCtx.fill();

        // 偶尔刮露出的细微深暗冻土/冰痕
        if (driftBreak > 0.72 && rngR() > 0.45) {
          rCtx.fillStyle = `rgba(22,30,46,${(0.18 * edgeAlpha).toFixed(3)})`;
          rCtx.beginPath();
          rCtx.ellipse(x + (rngR() - 0.5) * 3, y + (rngR() - 0.5) * 2.5, 5.5 + rngR() * 4, 2.2 + rngR() * 1.4, (rngR() - 0.5) * 0.22, 0, Math.PI * 2);
          rCtx.fill();
        }
      }
    };

    drawOrganicRut(76, 11, 0.22);
    drawOrganicRut(176, 12, 0.52);

    // 几段车轮急转打滑的副辙擦痕
    for (let s = 0; s < 3; s++) {
      const sx0 = 160 + s * 270 + rngR() * 60;
      const sy0 = s % 2 === 0 ? 92 : 162;
      for (let t = 0; t <= 1; t += 0.04) {
        const px = sx0 + t * (95 + rngR() * 25);
        const py = sy0 + Math.sin(t * Math.PI) * (s % 2 === 0 ? 10 : -12);
        const fade = Math.sin(t * Math.PI);
        const sg = rCtx.createRadialGradient(px, py, 1, px, py, 9);
        sg.addColorStop(0, `rgba(44,62,92,${(0.24 * fade).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(44,62,92,0)');
        rCtx.fillStyle = sg;
        rCtx.beginPath();
        rCtx.arc(px, py, 9, 0, Math.PI * 2);
        rCtx.fill();
      }
    }

    // 自然不规则的逃亡奔跑靴印与马蹄坑（随机步幅、交错成簇、绝无机械缝纫机点阵）
    let walkX = 68;
    let footSide = 1;
    while (walkX < 940) {
      const stride = 26 + rngR() * 34 + (rngR() > 0.78 ? 22 : 0);
      walkX += stride;
      if (walkX > 940) break;
      footSide = -footSide;
      const edgeFade = Math.min(1, (walkX - 40) / 110, (980 - walkX) / 110);
      const centerDrift = 126 + Math.sin(walkX * 0.011) * 14 + footSide * (8 + rngR() * 11) + (rngR() - 0.5) * 10;
      const yaw = (rngR() - 0.5) * 0.42 + Math.cos(walkX * 0.011) * 0.14;
      const isHoof = rngR() > 0.52;

      rCtx.save();
      rCtx.translate(walkX, centerDrift);
      rCtx.rotate(yaw);
      if (isHoof) {
        // 半月形马蹄踏雪凹印 + 踢起碎雪痕
        const hg = rCtx.createRadialGradient(0, 0, 1, 0, 0, 9.5);
        hg.addColorStop(0, `rgba(38,54,82,${(0.42 * edgeFade).toFixed(3)})`);
        hg.addColorStop(0.7, `rgba(58,80,115,${(0.22 * edgeFade).toFixed(3)})`);
        hg.addColorStop(1, 'rgba(58,80,115,0)');
        rCtx.fillStyle = hg;
        rCtx.beginPath();
        rCtx.ellipse(0, 0, 7.2 + rngR() * 2.5, 5.4 + rngR() * 1.8, 0, 0, Math.PI * 2);
        rCtx.fill();
        // 踢雪微光边
        rCtx.strokeStyle = `rgba(224,240,255,${(0.28 * edgeFade).toFixed(3)})`;
        rCtx.lineWidth = 2.2;
        rCtx.beginPath();
        rCtx.arc(2, 0, 6.2, -0.95, 0.95);
        rCtx.stroke();
      } else {
        // 急促奔跑的雪地靴印（拖擦雪痕 + 脚掌微凹）
        const bg = rCtx.createRadialGradient(-2, 0, 1, 0, 0, 11);
        bg.addColorStop(0, `rgba(42,58,88,${(0.36 * edgeFade).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(42,58,88,0)');
        rCtx.fillStyle = bg;
        rCtx.beginPath();
        rCtx.ellipse(-1.5, 0, 8.8 + rngR() * 3.0, 3.6 + rngR() * 1.3, 0, 0, Math.PI * 2);
        rCtx.fill();
      }
      rCtx.restore();
    }

    // 边缘全向羽化遮罩（杜绝任何直边切割线）
    rCtx.globalCompositeOperation = 'destination-in';
    const mx = rCtx.createLinearGradient(0, 0, 1024, 0);
    mx.addColorStop(0.0, 'rgba(255,255,255,0)');
    mx.addColorStop(0.11, 'rgba(255,255,255,1)');
    mx.addColorStop(0.89, 'rgba(255,255,255,1)');
    mx.addColorStop(1.0, 'rgba(255,255,255,0)');
    rCtx.fillStyle = mx;
    rCtx.fillRect(0, 0, 1024, 256);

    const my = rCtx.createLinearGradient(0, 0, 0, 256);
    my.addColorStop(0.0, 'rgba(255,255,255,0)');
    my.addColorStop(0.14, 'rgba(255,255,255,1)');
    my.addColorStop(0.86, 'rgba(255,255,255,1)');
    my.addColorStop(1.0, 'rgba(255,255,255,0)');
    rCtx.fillStyle = my;
    rCtx.fillRect(0, 0, 1024, 256);
    rCtx.globalCompositeOperation = 'source-over';
  }
  const wagonRutMap = wrapTex(rutC, { repeat: false, srgb: true });

  // 3. 贝阿特丽丝留信木桩削面纹理 + 发光刻痕箭标掩膜
  const signC = makeCanvas(256, 256);
  const signEC = makeCanvas(256, 256);
  if (signC && signEC) {
    const sgCtx = signC.getContext('2d');
    const sgeCtx = signEC.getContext('2d');
    sgCtx.fillStyle = '#8b6848';
    sgCtx.fillRect(0, 0, 256, 256);
    const rngW = makeRng(9123);
    for (let i = 0; i < 42; i++) {
      sgCtx.fillStyle = i % 2 === 0 ? 'rgba(60,38,22,0.22)' : 'rgba(215,180,140,0.16)';
      sgCtx.fillRect(rngW() * 256, 0, 3 + rngW() * 7, 256);
    }
    sgCtx.strokeStyle = '#3b2414';
    sgCtx.lineWidth = 10;
    sgCtx.strokeRect(5, 5, 246, 246);
    sgeCtx.fillStyle = '#000000';
    sgeCtx.fillRect(0, 0, 256, 256);
    const drawCarving = (ctx2d, strokeCol, widthMul) => {
      ctx2d.strokeStyle = strokeCol;
      ctx2d.fillStyle = strokeCol;
      ctx2d.lineWidth = 7 * widthMul;
      ctx2d.lineCap = 'round';
      ctx2d.lineJoin = 'round';
      ctx2d.beginPath();
      ctx2d.moveTo(42, 84);
      ctx2d.lineTo(206, 84);
      ctx2d.moveTo(166, 52);
      ctx2d.lineTo(210, 84);
      ctx2d.lineTo(166, 116);
      ctx2d.stroke();
      ctx2d.lineWidth = 4.5 * widthMul;
      ctx2d.beginPath();
      ctx2d.moveTo(56, 152);
      ctx2d.lineTo(198, 152);
      ctx2d.moveTo(74, 184);
      ctx2d.lineTo(182, 184);
      ctx2d.moveTo(128, 132);
      ctx2d.lineTo(128, 212);
      ctx2d.moveTo(106, 206);
      ctx2d.lineTo(128, 224);
      ctx2d.lineTo(150, 206);
      ctx2d.stroke();
    };
    drawCarving(sgCtx, '#2f1c0e', 1.15);
    drawCarving(sgeCtx, '#ffcc66', 1.0);
  }
  const stakeCarveMap = wrapTex(signC, { repeat: false, srgb: true });
  const stakeCarveEmissive = wrapTex(signEC, { repeat: false, srgb: true });

  // 4. 维斯特利亚家族皇家蓝银丝绒缎带纹理
  const ribC = makeCanvas(256, 64);
  if (ribC) {
    const rbCtx = ribC.getContext('2d');
    const rbGrad = rbCtx.createLinearGradient(0, 0, 0, 64);
    rbGrad.addColorStop(0, '#122b66');
    rbGrad.addColorStop(0.5, '#1e4db7');
    rbGrad.addColorStop(1, '#0f2354');
    rbCtx.fillStyle = rbGrad;
    rbCtx.fillRect(0, 0, 256, 64);
    rbCtx.fillStyle = '#dbeafe';
    rbCtx.fillRect(0, 5, 256, 5);
    rbCtx.fillRect(0, 54, 256, 5);
    rbCtx.fillStyle = 'rgba(186,230,253,0.7)';
    for (let x = 22; x < 248; x += 38) {
      rbCtx.beginPath();
      rbCtx.moveTo(x, 20);
      rbCtx.lineTo(x + 9, 32);
      rbCtx.lineTo(x, 44);
      rbCtx.lineTo(x - 9, 32);
      rbCtx.closePath();
      rbCtx.fill();
    }
  }
  const ribbonMap = wrapTex(ribC, { repeat: false, srgb: true });

  // 5. 远景燃烧的维斯特利亚公爵府哥特焦黑立面与喷火高窗纹理
  const mC = makeCanvas(512, 256);
  const mEC = makeCanvas(512, 256);
  if (mC && mEC) {
    const mCtx = mC.getContext('2d');
    const meCtx = mEC.getContext('2d');
    mCtx.fillStyle = '#12151f';
    mCtx.fillRect(0, 0, 512, 256);
    meCtx.fillStyle = '#000000';
    meCtx.fillRect(0, 0, 512, 256);
    const rngM = makeRng(6651);
    const winRows = [68, 168];
    winRows.forEach((wy, rIdx) => {
      for (let c = 0; c < 11; c++) {
        const wx = 26 + c * 44;
        const lit = rngM() > 0.12;
        if (!lit) continue;
        const intensity = 0.72 + rngM() * 0.28;
        const wg = meCtx.createRadialGradient(wx + 12, wy + 22, 2, wx + 12, wy + 22, 30);
        wg.addColorStop(0, '#fff7cc');
        wg.addColorStop(0.35, '#ff981a');
        wg.addColorStop(0.75, `rgba(235,52,16,${intensity})`);
        wg.addColorStop(1, 'rgba(120,16,8,0)');
        meCtx.fillStyle = wg;
        meCtx.beginPath();
        meCtx.moveTo(wx, wy + 44);
        meCtx.lineTo(wx, wy + 12);
        meCtx.quadraticCurveTo(wx + 12, wy - 10, wx + 24, wy + 12);
        meCtx.lineTo(wx + 24, wy + 44);
        meCtx.closePath();
        meCtx.fill();
        mCtx.fillStyle = '#ff7b24';
        mCtx.fillRect(wx + 2, wy + 8, 20, 34);
        meCtx.strokeStyle = '#1a0a06';
        meCtx.lineWidth = rIdx === 0 ? 2.5 : 3;
        meCtx.beginPath();
        meCtx.moveTo(wx + 12, wy);
        meCtx.lineTo(wx + 12, wy + 44);
        meCtx.moveTo(wx, wy + 24);
        meCtx.lineTo(wx + 24, wy + 24);
        meCtx.stroke();
      }
    });
  }
  const manorFacadeMap = wrapTex(mC, { repeat: false, srgb: true });
  const manorFacadeEmissive = wrapTex(mEC, { repeat: false, srgb: true });

  // 6. 翻滚浓烟云团柔边贴图
  const smkC = makeCanvas(128, 128);
  if (smkC) {
    const skCtx = smkC.getContext('2d');
    const rngK = makeRng(4419);
    for (let i = 0; i < 8; i++) {
      const cx = 64 + (rngK() - 0.5) * 34;
      const cy = 64 + (rngK() - 0.5) * 30;
      const rr = 28 + rngK() * 26;
      const g = skCtx.createRadialGradient(cx, cy, 4, cx, cy, rr);
      g.addColorStop(0, 'rgba(42,36,44,0.68)');
      g.addColorStop(0.55, 'rgba(28,24,32,0.34)');
      g.addColorStop(1, 'rgba(20,18,26,0)');
      skCtx.fillStyle = g;
      skCtx.beginPath();
      skCtx.arc(cx, cy, rr, 0, Math.PI * 2);
      skCtx.fill();
    }
  }
  const smokePuffMap = wrapTex(smkC, { repeat: false, srgb: true });

  // 8. 维斯特利亚公爵府石雕门柱香槟金浮雕家徽盾牌贴图（512x512 皇家蓝底 + 香槟金浮雕八芒霜晶）
  const crC = makeCanvas(512, 512);
  if (crC) {
    const cCtx = crC.getContext('2d');
    const bgG = cCtx.createRadialGradient(256, 236, 32, 256, 256, 252);
    bgG.addColorStop(0.0, '#223d74');
    bgG.addColorStop(0.68, '#14264d');
    bgG.addColorStop(1.0, '#0b1630');
    cCtx.fillStyle = bgG;
    cCtx.fillRect(0, 0, 512, 512);

    // 外圈双道香槟金浮雕滚边与暗槽投影
    cCtx.strokeStyle = 'rgba(10,16,32,0.72)';
    cCtx.lineWidth = 26;
    cCtx.beginPath();
    cCtx.arc(256, 256, 224, 0, Math.PI * 2);
    cCtx.stroke();
    cCtx.strokeStyle = '#e5cb82';
    cCtx.lineWidth = 18;
    cCtx.beginPath();
    cCtx.arc(256, 256, 224, 0, Math.PI * 2);
    cCtx.stroke();
    cCtx.strokeStyle = 'rgba(255,244,206,0.68)';
    cCtx.lineWidth = 4;
    cCtx.beginPath();
    cCtx.arc(256, 256, 198, 0, Math.PI * 2);
    cCtx.stroke();

    // 内圈细密香槟金联珠纹
    cCtx.fillStyle = '#e6cc86';
    for (let d = 0; d < 24; d++) {
      const da = (d / 24) * Math.PI * 2;
      cCtx.beginPath();
      cCtx.arc(256 + Math.cos(da) * 208, 256 + Math.sin(da) * 208, 4.5, 0, Math.PI * 2);
      cCtx.fill();
    }

    // 中央浮雕维斯特利亚八芒香槟金冰晶星徽
    cCtx.save();
    cCtx.translate(256, 256);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const major = i % 2 === 0;
      const len = major ? 156 : 102;
      const halfW = major ? 24 : 14;
      cCtx.save();
      cCtx.rotate(a);
      cCtx.beginPath();
      cCtx.moveTo(0, -len);
      cCtx.lineTo(halfW, -28);
      cCtx.lineTo(0, 0);
      cCtx.lineTo(-halfW, -28);
      cCtx.closePath();
      const spG = cCtx.createLinearGradient(-halfW, 0, halfW, 0);
      spG.addColorStop(0.0, major ? '#b99345' : '#96783b');
      spG.addColorStop(0.48, major ? '#f6e2a4' : '#e0c276');
      spG.addColorStop(1.0, major ? '#a8843c' : '#806530');
      cCtx.fillStyle = spG;
      cCtx.fill();
      cCtx.strokeStyle = '#5c441c';
      cCtx.lineWidth = 2.6;
      cCtx.stroke();
      if (major) {
        cCtx.strokeStyle = '#f8e6b4';
        cCtx.lineWidth = 5;
        cCtx.beginPath();
        cCtx.moveTo(0, -98);
        cCtx.lineTo(28, -124);
        cCtx.moveTo(0, -98);
        cCtx.lineTo(-28, -124);
        cCtx.stroke();
      }
      cCtx.restore();
    }
    // 中心冰晶蓝宝石芯与香槟金箍
    const gemG = cCtx.createRadialGradient(-8, -8, 4, 0, 0, 36);
    gemG.addColorStop(0.0, '#e0f7ff');
    gemG.addColorStop(0.45, '#38bdf8');
    gemG.addColorStop(1.0, '#1d4ed8');
    cCtx.beginPath();
    cCtx.arc(0, 0, 35, 0, Math.PI * 2);
    cCtx.fillStyle = gemG;
    cCtx.fill();
    cCtx.strokeStyle = '#edd289';
    cCtx.lineWidth = 8;
    cCtx.stroke();
    cCtx.restore();
  }
  const vesteriaCrestMap = wrapTex(crC, { repeat: false, srgb: true });

  // 9. 柔和拉丝炽热余烬火星贴图（热白金芯 → 炽橙红拖尾 → 全向柔羽化）
  const emC = makeCanvas(128, 64);
  if (emC) {
    const eCtx = emC.getContext('2d');
    eCtx.clearRect(0, 0, 128, 64);
    eCtx.save();
    eCtx.translate(64, 32);
    eCtx.scale(1.0, 0.30);
    const tailG = eCtx.createRadialGradient(18, 0, 2, 0, 0, 56);
    tailG.addColorStop(0.0, 'rgba(255,244,210,1.0)');
    tailG.addColorStop(0.24, 'rgba(255,168,62,0.85)');
    tailG.addColorStop(0.58, 'rgba(235,74,20,0.38)');
    tailG.addColorStop(1.0, 'rgba(180,28,8,0.0)');
    eCtx.fillStyle = tailG;
    eCtx.beginPath();
    eCtx.arc(0, 0, 56, 0, Math.PI * 2);
    eCtx.fill();
    eCtx.restore();
    const coreG = eCtx.createRadialGradient(84, 32, 1, 84, 32, 12);
    coreG.addColorStop(0.0, 'rgba(255,252,235,1.0)');
    coreG.addColorStop(0.45, 'rgba(255,212,118,0.78)');
    coreG.addColorStop(1.0, 'rgba(255,140,40,0.0)');
    eCtx.fillStyle = coreG;
    eCtx.beginPath();
    eCtx.arc(84, 32, 12, 0, Math.PI * 2);
    eCtx.fill();
  }
  const emberStreakMap = wrapTex(emC, { repeat: false, srgb: true });

  // 10. 踏步石专属深青灰凿痕花岗石纹贴图（P0-5：清晰青灰石纹与边缘霜纹，彻底消除死白过曝）
  const fsC = makeCanvas(512, 512);
  if (fsC) {
    const fCtx = fsC.getContext('2d');
    const rngF = makeRng(51923);
    const bgF = fCtx.createRadialGradient(256, 256, 30, 256, 256, 280);
    bgF.addColorStop(0.0, '#627086');
    bgF.addColorStop(0.65, '#4c5a70');
    bgF.addColorStop(1.0, '#364256');
    fCtx.fillStyle = bgF;
    fCtx.fillRect(0, 0, 512, 512);
    // 风化花岗岩斑点与凿痕肌理
    for (let i = 0; i < 1600; i++) {
      const px = rngF() * 512;
      const py = rngF() * 512;
      const sz = 1.5 + rngF() * 5.2;
      const tone = rngF();
      fCtx.fillStyle = tone < 0.45
        ? 'rgba(22,30,44,0.22)'
        : tone < 0.85
          ? 'rgba(130,148,176,0.16)'
          : 'rgba(208,224,242,0.14)';
      fCtx.fillRect(px, py, sz, sz * (0.6 + rngF() * 0.8));
    }
    // 自然岩石细微裂隙与边沿薄积霜
    fCtx.strokeStyle = 'rgba(18,24,38,0.42)';
    fCtx.lineWidth = 2.2;
    for (let c = 0; c < 11; c++) {
      let cx = 70 + rngF() * 370;
      let cy = 70 + rngF() * 370;
      fCtx.beginPath();
      fCtx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rngF() - 0.5) * 44;
        cy += (rngF() - 0.5) * 44;
        fCtx.lineTo(cx, cy);
      }
      fCtx.stroke();
    }
    // 外缘风霜轻嵌（柔边不刺眼）
    const rimF = fCtx.createRadialGradient(256, 256, 170, 256, 256, 256);
    rimF.addColorStop(0.0, 'rgba(200,222,244,0)');
    rimF.addColorStop(0.82, 'rgba(188,214,240,0.10)');
    rimF.addColorStop(1.0, 'rgba(212,232,250,0.28)');
    fCtx.fillStyle = rimF;
    fCtx.fillRect(0, 0, 512, 512);
  }
  const flagstoneStepMap = wrapTex(fsC, { repeat: false, srgb: true });

  // 11. 希尔维亚双靴 Contact AO 双椭圆接触阴影贴图（P0-6：深冷蓝紫核心 0.62 + 柔边羽化）
  const shC = makeCanvas(256, 256);
  if (shC) {
    const scCtx = shC.getContext('2d');
    scCtx.clearRect(0, 0, 256, 256);
    // 整体双足下方极柔合拢环境遮蔽轻晕
    scCtx.save();
    scCtx.translate(128, 128);
    scCtx.scale(1.0, 0.54);
    const ambientG = scCtx.createRadialGradient(0, 0, 12, 0, 0, 114);
    ambientG.addColorStop(0.0, 'rgba(14, 22, 54, 0.34)');
    ambientG.addColorStop(0.55, 'rgba(18, 28, 66, 0.16)');
    ambientG.addColorStop(1.0, 'rgba(18, 28, 66, 0.0)');
    scCtx.fillStyle = ambientG;
    scCtx.beginPath();
    scCtx.arc(0, 0, 114, 0, Math.PI * 2);
    scCtx.fill();
    scCtx.restore();
    // 左右双靴独立椭圆深冷蓝紫接触阴影（贴合左右脚位）
    for (const bx of [96, 160]) {
      scCtx.save();
      scCtx.translate(bx, 130);
      scCtx.scale(1.0, 0.56);
      const bootG = scCtx.createRadialGradient(0, 0, 4, 0, 0, 46);
      bootG.addColorStop(0.0, 'rgba(10, 16, 44, 0.88)');
      bootG.addColorStop(0.48, 'rgba(14, 22, 56, 0.60)');
      bootG.addColorStop(0.82, 'rgba(20, 32, 74, 0.18)');
      bootG.addColorStop(1.0, 'rgba(20, 32, 74, 0.0)');
      scCtx.fillStyle = bootG;
      scCtx.beginPath();
      scCtx.arc(0, 0, 46, 0, Math.PI * 2);
      scCtx.fill();
      scCtx.restore();
    }
  }
  const sylviaContactShadowMap = wrapTex(shC, { repeat: false, srgb: true });

  // 12. 细柔微圆点雪花贴图（P1-1：纯粹柔边小圆点，100% 弃用巨型十字大星芒！）
  const dotC = makeCanvas(64, 64);
  if (dotC) {
    const dCtx = dotC.getContext('2d');
    dCtx.clearRect(0, 0, 64, 64);
    const dg = dCtx.createRadialGradient(32, 32, 1.5, 32, 32, 26);
    dg.addColorStop(0.0, 'rgba(255,255,255,0.96)');
    dg.addColorStop(0.45, 'rgba(224,242,255,0.68)');
    dg.addColorStop(0.82, 'rgba(186,226,255,0.16)');
    dg.addColorStop(1.0, 'rgba(186,226,255,0.0)');
    dCtx.fillStyle = dg;
    dCtx.beginPath();
    dCtx.arc(32, 32, 26, 0, Math.PI * 2);
    dCtx.fill();
  }
  const softSnowDotMap = wrapTex(dotC, { repeat: false, srgb: true });

  return {
    snowMap,
    snowRough,
    wagonRutMap,
    stakeCarveMap,
    stakeCarveEmissive,
    ribbonMap,
    manorFacadeMap,
    manorFacadeEmissive,
    smokePuffMap,
    vesteriaCrestMap,
    emberStreakMap,
    flagstoneStepMap,
    sylviaContactShadowMap,
    softSnowDotMap,
  };
}

/* ============================================================================
 * Pass 3 · 自定义 GLSL 着色器构建器（火海天穹 + 冲天烈焰 + 六芒霜纹冰盾）
 * ============================================================================ */
function createFireSkyShader(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uWind: { value: 0.65 },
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
      uniform float uWind;
      varying vec2 vUv;
      float waveNoise(vec2 p) {
        return sin(p.x * 3.1 + uTime * 0.7) * cos(p.y * 2.7 - uTime * 0.9) * 0.5
             + sin(p.x * 7.4 - uTime * 1.4 + p.y * 4.2) * 0.25
             + cos(p.x * 13.0 + p.y * 8.5 - uTime * 2.1) * 0.15;
      }
      void main() {
        vec2 c = vUv - vec2(0.52, 0.06);
        float radial = length(vec2(c.x * 1.22, c.y * 1.45));
        float n = waveNoise(vec2(vUv.x * 3.2 - uTime * 0.14 * uWind, vUv.y * 2.8 - uTime * 0.28));
        float glow = exp(-radial * radial * (3.1 - n * 0.55));
        float horizFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float topFade = smoothstep(1.0, 0.18, vUv.y);
        float pulse = 0.88 + 0.12 * sin(uTime * 3.7 + n * 2.5);
        vec3 colDeep = vec3(0.75, 0.11, 0.04);
        vec3 colMid  = vec3(1.00, 0.36, 0.07);
        vec3 colCore = vec3(1.00, 0.78, 0.32);
        vec3 col = mix(colDeep, colMid, smoothstep(0.12, 0.58, glow));
        col = mix(col, colCore, smoothstep(0.58, 0.95, glow));
        float alpha = clamp(glow * horizFade * topFade * pulse * 0.56 * uIntensity, 0.0, 0.62);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

function createVolumetricFlameShader(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uWind: { value: 0.65 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWind;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = pow(uv.y, 1.55);
        p.x += sin(uTime * 3.4 + position.y * 0.45) * 0.65 * sway + uWind * 1.35 * sway;
        p.z += cos(uTime * 2.9 + position.x * 0.5) * 0.25 * sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float x = (vUv.x - 0.5) * 2.0;
        float y = vUv.y;
        float turb = sin(x * 7.5 + y * 9.0 - uTime * 6.2) * 0.16
                   + cos(x * 13.0 - y * 14.0 + uTime * 8.4) * 0.09;
        float width = mix(0.86, 0.12, pow(y, 0.78));
        float shape = 1.0 - smoothstep(width * 0.45, width, abs(x + turb * (0.35 + y)));
        float vMask = smoothstep(0.0, 0.14, y) * (1.0 - smoothstep(0.52, 1.0, y + turb * 0.4));
        float licks = 0.65 + 0.35 * sin(y * 16.0 - uTime * 9.5 + x * 6.0);
        float core = shape * vMask * licks;
        vec3 cRed = vec3(0.95, 0.18, 0.03);
        vec3 cOrg = vec3(1.00, 0.52, 0.10);
        vec3 cHot = vec3(1.00, 0.92, 0.62);
        vec3 col = mix(cRed, cOrg, smoothstep(0.15, 0.55, core));
        col = mix(col, cHot, smoothstep(0.62, 0.96, core * (1.15 - y * 0.65)));
        float alpha = clamp(core * 0.62 * uIntensity, 0.0, 0.68);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

function createFrostShieldShader(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
      uPower: { value: 1.0 },
      uImpact0: { value: new THREE.Vector4(0, 1.5, -2.5, -10) },
      uImpact1: { value: new THREE.Vector4(1.4, 2.0, -2.0, -10) },
      uImpact2: { value: new THREE.Vector4(-1.3, 1.8, -2.1, -10) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vLocalPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uPower;
      uniform vec4 uImpact0;
      uniform vec4 uImpact1;
      uniform vec4 uImpact2;
      varying vec3 vLocalPos;
      varying vec3 vNormalV;
      varying vec3 vViewPos;

      // 精确六边形蜂窝距离场
      float hexDist(vec2 p) {
        p = abs(p);
        return max(dot(p, normalize(vec2(1.0, 1.73205))), p.x);
      }
      float hexGrid(vec2 uv) {
        vec2 r = vec2(1.0, 1.73205);
        vec2 h = r * 0.5;
        vec2 a = mod(uv, r) - h;
        vec2 b = mod(uv - h, r) - h;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b;
        float d = 0.5 - hexDist(gv);
        return smoothstep(0.08, 0.015, d);
      }
      float impactWave(vec3 p, vec4 imp) {
        float age = uTime - imp.w;
        if (age < 0.0 || age > 1.35) return 0.0;
        float dist = distance(p, imp.xyz);
        float radius = age * 2.6;
        float ring = smoothstep(0.26, 0.0, abs(dist - radius));
        float flash = exp(-dist * dist * 3.8) * max(0.0, 1.0 - age * 2.6);
        return (ring * (1.0 - age / 1.35) + flash * 1.4);
      }

      void main() {
        if (uOpacity <= 0.004) discard;
        vec3 N = normalize(vNormalV);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(N, V)), 2.15);

        // 球面展开六角冰晶网格坐标
        float ang = atan(vLocalPos.x, vLocalPos.z);
        vec2 hexUv = vec2(ang * 3.6 + uTime * 0.14, vLocalPos.y * 2.55);
        float hexEdge = hexGrid(hexUv);
        float scan = 0.72 + 0.28 * sin(vLocalPos.y * 5.0 - uTime * 4.2);

        // 火星撞击激发的炽金-冰蓝冲击涟漪
        float imp = impactWave(vLocalPos, uImpact0)
                  + impactWave(vLocalPos, uImpact1)
                  + impactWave(vLocalPos, uImpact2);

        vec3 iceBase = vec3(0.24, 0.76, 1.00);
        vec3 iceHot  = vec3(0.84, 0.97, 1.00);
        vec3 goldHit = vec3(1.00, 0.72, 0.28);

        vec3 col = mix(iceBase, iceHot, clamp(fresnel * 0.8 + hexEdge * 0.65, 0.0, 1.0));
        col = mix(col, goldHit, clamp(imp * 0.72, 0.0, 0.85));
        col *= (0.95 + 0.28 * uPower);

        float baseFade = smoothstep(-0.05, 0.38, vLocalPos.y);
        float alpha = (fresnel * 0.72 + hexEdge * 0.42 * scan + 0.1 + imp * 0.78) * baseFade * uOpacity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
  }));
}

/**
 * 无砖缝寒夜霜雪微光覆层 Shader（P0-4：贴合地形起伏、自然柔边消隐、零浴室砖缝）
 * 挂载 userData.isWetGroundOverlay = true，接管野外雪地夜光折射与冰晶闪烁
 */
function createSnowGlintOverlayShader(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: {
      uTime: { value: 0 },
      uNight: { value: 0.85 },
      uFirePulse: { value: 0.9 },
      uMoonColor: { value: new THREE.Color(0x9ed0ff) },
      uFireColor: { value: new THREE.Color(0xff7f36) },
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
      uniform float uNight;
      uniform float uFirePulse;
      uniform vec3 uMoonColor;
      uniform vec3 uFireColor;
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
        // 柔和有机边界羽化（绝无直边矩形截断）
        float nEdge = vnoise(vWorldPos.xz * 0.24) * 0.12;
        float fx = smoothstep(0.02, 0.22, vUv.x + nEdge) * smoothstep(0.98, 0.78, vUv.x - nEdge);
        float fz = smoothstep(0.02, 0.24, vUv.y + nEdge) * smoothstep(0.98, 0.74, vUv.y - nEdge);
        float edgeMask = fx * fz;
        if (edgeMask < 0.005) discard;

        // 风蚀薄冰微光层（纯有机自然流体噪声，零网格零砖缝）
        vec2 p = vWorldPos.xz;
        float glazeA = vnoise(p * vec2(0.36, 0.62) + vec2(0.4, -0.2));
        float glazeB = vnoise(p * vec2(0.92, 1.15) - vec2(1.3, 0.7));
        float frostSheen = smoothstep(0.42, 0.88, glazeA * 0.65 + glazeB * 0.35);

        // 细碎雪面冰晶钻石微闪（随夜风与视角微妙呼吸闪烁）
        vec2 cell = floor(p * 7.8);
        vec2 f = fract(p * 7.8) - 0.5;
        float h = hash21(cell);
        float glint = 0.0;
        if (h > 0.74) {
          float tw = 0.5 + 0.5 * sin(uTime * (2.6 + h * 4.5) + h * 62.83);
          float spark = exp(-dot(f, f) * 34.0) * pow(tw, 3.2);
          glint = spark * 0.52;
        }

        // 靠近中景火海大门方向染一丝微弱琥珀暖反光，其余保冷月冰蓝（p 为 vec2(vWorldPos.xz)，用 p.y 代表世界 Z 轴！）
        float fireBias = exp(-pow((p.x - 1.6) / 13.5, 2.0)) * smoothstep(3.8, -6.5, p.y) * 0.34 * uFirePulse;
        vec3 tint = mix(uMoonColor, uFireColor, clamp(fireBias, 0.0, 0.42));
        vec3 col = mix(tint * 0.68, vec3(0.90, 0.96, 1.0), clamp(glint * 1.25, 0.0, 0.78));

        float alpha = (frostSheen * 0.068 + glint * 0.17) * edgeMask * (0.62 + 0.38 * uNight);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.24));
      }
    `,
  }));
}

/* ============================================================================
 * 有机雕刻几何工具：多面棱角覆雪冰岩、自然青石踏板、贴地低平置换雪垄、贴檐起伏雪帽
 * ============================================================================ */
function createAngularIceCragGeo(THREE, seed, sx, sy, sz) {
  // R3 P0-B：高细分自然风化冰岩丘（Icosahedron subdiv=3 + 连续平滑位移 + 顶点位置焊接平滑法线 + 柔和平滑雪顶→暗蓝灰岩面渐变，彻底消灭低模黑白足球切面！）
  const geo = new THREE.IcosahedronGeometry(1.0, 3);
  const pos = geo.attributes.position;
  const p1 = seed * 1.73 + 0.4;
  const p2 = seed * 2.91 + 1.1;
  const p3 = seed * 4.17 + 2.3;

  // 1. 记录单位球拓扑焊接键并施加连续光滑多八度自然岩丘位移（保证重合顶点位移 100% 同步零裂缝）
  const vCount = pos.count;
  const weldKeys = new Array(vCount);
  const uvs = new Float32Array(vCount * 2);

  for (let i = 0; i < vCount; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);
    weldKeys[i] = `${Math.round(ux * 10000)},${Math.round(uy * 10000)},${Math.round(uz * 10000)}`;

    // 球面平滑 UV（供细腻岩纹法线贴图均匀铺展）
    uvs[i * 2] = 0.5 + Math.atan2(uz, ux) / (Math.PI * 2);
    uvs[i * 2 + 1] = 0.5 - Math.asin(Math.max(-1, Math.min(1, uy))) / Math.PI;

    // 多八度连续平滑风化地形噪波（无尖锐 abs 折痕，呈现自然风化冰岩丘廓）
    const n1 = Math.sin(ux * 2.3 + p1) * Math.cos(uz * 2.1 + p2) * 0.17;
    const n2 = Math.sin((ux + uz) * 3.8 + uy * 2.7 + p3) * 0.085;
    const n3 = Math.cos((ux - uy) * 5.4 - uz * 4.6 + p1 * 1.7) * 0.042;
    const strata = Math.sin(uy * 4.8 + ux * 1.5 + p2) * 0.045;
    const disp = 0.88 + n1 + n2 + n3 + strata;

    // 顶侧自然微缓收丘，底缘平稳埋入雪地
    const peakTaper = uy > 0.12 ? (1.0 - (uy - 0.12) * 0.16) : 1.0;
    const x = ux * disp * sx * peakTaper;
    const z = uz * disp * sz * peakTaper;
    let y = uy * disp * sy;
    if (y < -sy * 0.28) {
      y = -sy * 0.28 + (y + sy * 0.28) * 0.26;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  // 2. 对非索引二十面体按原始重合顶点累加面积加权法线并归一化，生成 100% 连续平滑顶点法线（彻底杜绝硬三角面边界！）
  const accNormals = new Map();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const fn = new THREE.Vector3();

  const indexAttr = geo.index;
  if (indexAttr) {
    for (let i = 0; i < indexAttr.count; i += 3) {
      const i0 = indexAttr.getX(i);
      const i1 = indexAttr.getX(i + 1);
      const i2 = indexAttr.getX(i + 2);
      a.fromBufferAttribute(pos, i0);
      b.fromBufferAttribute(pos, i1);
      c.fromBufferAttribute(pos, i2);
      ab.subVectors(b, a);
      ac.subVectors(c, a);
      fn.crossVectors(ab, ac);
      const ks = [weldKeys[i0], weldKeys[i1], weldKeys[i2]];
      for (let k = 0; k < 3; k++) {
        let sum = accNormals.get(ks[k]);
        if (!sum) {
          sum = [0, 0, 0];
          accNormals.set(ks[k], sum);
        }
        sum[0] += fn.x;
        sum[1] += fn.y;
        sum[2] += fn.z;
      }
    }
  } else {
    for (let i = 0; i < vCount; i += 3) {
      a.fromBufferAttribute(pos, i);
      b.fromBufferAttribute(pos, i + 1);
      c.fromBufferAttribute(pos, i + 2);
      ab.subVectors(b, a);
      ac.subVectors(c, a);
      fn.crossVectors(ab, ac);
      const ks = [weldKeys[i], weldKeys[i + 1], weldKeys[i + 2]];
      for (let k = 0; k < 3; k++) {
        let sum = accNormals.get(ks[k]);
        if (!sum) {
          sum = [0, 0, 0];
          accNormals.set(ks[k], sum);
        }
        sum[0] += fn.x;
        sum[1] += fn.y;
        sum[2] += fn.z;
      }
    }
  }

  const normals = new Float32Array(vCount * 3);
  for (let i = 0; i < vCount; i++) {
    const sum = accNormals.get(weldKeys[i]);
    if (sum) {
      const len = Math.hypot(sum[0], sum[1], sum[2]) || 1;
      normals[i * 3] = sum[0] / len;
      normals[i * 3 + 1] = sum[1] / len;
      normals[i * 3 + 2] = sum[2] / len;
    } else {
      normals[i * 3] = 0;
      normals[i * 3 + 1] = 1;
      normals[i * 3 + 2] = 0;
    }
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

  // 3. 基于平滑顶点法线 normal.y + 柔和高度权重写入暗蓝灰岩面 → 霜青过渡 → 柔和雪顶连续渐变（零黑白棋盘硬切面、零死白顶面！）
  const norm = geo.attributes.normal;
  const colors = new Float32Array(vCount * 3);
  const cRockDark = new THREE.Color(0x253247);
  const cRockMid = new THREE.Color(0x3f516c);
  const cFrostBand = new THREE.Color(0x768faf);
  const cSnowTop = new THREE.Color(0xcfdff0);
  const cTmp = new THREE.Color();

  for (let i = 0; i < vCount; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ny = norm.getY(i);

    const strata = 0.5 + 0.5 * Math.sin(vy * 4.2 + vx * 1.4 + vz * 1.1 + p1);
    cTmp.copy(cRockDark).lerp(cRockMid, strata * 0.72);

    // 宽过渡区间平滑积雪渐变：先经冷青霜过渡带，再缓升至哑光雪顶
    const softNoise = Math.sin(vx * 2.4 + vz * 2.1 + p2) * 0.085 + Math.cos(vx * 4.1 - vz * 3.5 + p3) * 0.04;
    const hWeight = THREE.MathUtils.smoothstep(vy / Math.max(0.2, sy), -0.30, 0.45);
    const frostMask = THREE.MathUtils.smoothstep(ny + softNoise, 0.18, 0.62) * (0.42 + 0.58 * hWeight);
    const snowMask = THREE.MathUtils.smoothstep(ny + softNoise, 0.42, 0.88) * (0.28 + 0.72 * hWeight);

    cTmp.lerp(cFrostBand, frostMask * 0.62);
    cTmp.lerp(cSnowTop, snowMask * 0.86);

    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function createChamferedBlockGeo(THREE, w, h, d, bevel = 0.026) {
  const b = Math.min(bevel, w * 0.22, h * 0.22, d * 0.22);
  const iw = Math.max(0.01, w - b * 2);
  const ih = Math.max(0.01, h - b * 2);
  const id = Math.max(0.01, d - b * 2);
  const hw = iw * 0.5;
  const hh = ih * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -id * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function createNaturalFlagstoneGeo(THREE, seed, rx, rz, thickness = 0.085) {
  const geo = new THREE.CylinderGeometry(1, 1.08, thickness, 26, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    if (r > 0.001) {
      const warp = 1.0
        + Math.sin(ang * 3.0 + seed * 1.7) * 0.095
        + Math.cos(ang * 5.0 - seed * 2.3) * 0.055;
      x *= rx * warp;
      z *= rz * warp;
    }
    if (y > 0) {
      const crown = Math.max(0, 1.0 - r * r) * 0.014;
      const micro = Math.sin(x * 4.2 + z * 3.7 + seed) * 0.005;
      y += crown + micro;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createSnowSkirtGeo(THREE, seed, rx, rz, h = 0.12) {
  // 低起伏多面置换风蚀雪垄（四周柔和沉入雪地，绝不鼓成塑料蓝馒头）
  const geo = new THREE.PlaneGeometry(rx * 2.15, rz * 2.15, 16, 16);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / rx;
    const nz = z / rz;
    const r2 = nx * nx + nz * nz;
    const ang = Math.atan2(nz, nx);
    const asym = 1.0
      + 0.22 * Math.sin(ang * 2.0 + seed)
      + 0.12 * Math.cos(ang * 3.0 - seed * 1.4)
      + 0.07 * Math.sin(ang * 5.0 + seed * 0.7);
    const mound = Math.max(0, 1.0 - r2 / (asym * asym));
    const windRidge = 0.84 + 0.16 * Math.sin(nx * 4.2 - nz * 2.6 + seed);
    const py = -0.028 + Math.pow(mound, 1.85) * h * windRidge;
    pos.setY(i, py);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createBeveledSnowCapGeo(THREE, radius = 0.22, height = 0.085, seed = 11.3) {
  // 贴合圆木桩顶的柔边自然起伏垂檐雪帽
  const geo = new THREE.CylinderGeometry(radius * 0.88, radius * 1.12, height, 18, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    const rimWave = 1.0 + 0.11 * Math.sin(ang * 3.0 + seed) + 0.06 * Math.cos(ang * 5.0 - seed);
    x *= rimWave;
    z *= rimWave;
    const rNorm = Math.min(1, r / Math.max(0.01, radius));
    if (y > 0) {
      const dome = (1.0 - rNorm * rNorm) * height * 0.65;
      const drift = Math.sin(ang + seed * 0.5) * 0.016 * rNorm;
      y = y * 0.55 + dome + drift;
    } else {
      // 迎风侧微微自然垂檐
      const overhang = rNorm > 0.72 ? -0.032 * Math.max(0, Math.sin(ang * 2.0 + seed) * 0.5 + 0.5) : 0;
      y += overhang;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/* ============================================================================
 * 场景主体构建入口
 * ============================================================================ */
export function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeRng(40927);

  const tex = createCustomTextures(THREE, tracker);
  const glowTex = worldTex?.glowDisc?.() || null; // 共享贴图：绝不传入 tracker.tex()

  // 安全读取共享 PBR 纹理通道（可选链兜底，共享贴图绝不写入 tracker.tex）
  const safePbr = (kind) => (typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null) || {};
  const ashlarPbr = safePbr('ashlar');
  const cobblePbr = safePbr('cobble');
  const walnutPbr = safePbr('walnut');
  const ironPbr = safePbr('iron');
  const marblePbr = safePbr('marble');
  const plasterPbr = safePbr('plaster');
  const stoneNormFallback = texLib?.courtyardStone?.normalMap || null;
  const marbleLib = texLib?.marble || null;

  const resolveCarvedSuite = (methodName, fallbackPbr, fallbackLib) => {
    let raw = null;
    try {
      if (typeof worldTex?.[methodName] === 'function') raw = worldTex[methodName]();
    } catch (_) {
      raw = null;
    }
    const map = raw?.isTexture ? raw : (raw?.map || fallbackLib?.map || null);
    return {
      map,
      normalMap: raw?.normalMap || raw?.userData?.normalMap || worldTex?.normals?.[methodName] || fallbackPbr?.normalMap || fallbackLib?.normalMap || null,
      roughnessMap: raw?.roughnessMap || raw?.userData?.roughnessMap || worldTex?.roughness?.[methodName] || fallbackPbr?.roughnessMap || fallbackLib?.roughnessMap || null,
    };
  };
  const carvedLimestoneSuite = resolveCarvedSuite('carvedLimestone', plasterPbr, null);
  const carvedMarbleSuite = resolveCarvedSuite('carvedMarble', marblePbr, marbleLib);

  const pbrProps = (pbr, { normalScale = 0.55, useRoughness = true, fallbackNorm = null } = {}) => {
    const out = {};
    const nm = pbr?.normalMap || fallbackNorm;
    if (nm) {
      out.normalMap = nm;
      out.normalScale = new THREE.Vector2(normalScale, normalScale);
    }
    if (useRoughness && pbr?.roughnessMap) {
      out.roughnessMap = pbr.roughnessMap;
    }
    return out;
  };

  // 通用 PBR 材质（均经 tracker.mat 追踪；雪地严格维持 roughness >= 0.86 低镜面防塑料反光）
  const snowTerrainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4effc,
    map: tex.snowMap,
    roughnessMap: tex.snowRough,
    roughness: 0.88,
    metalness: 0.02,
  }));
  // 寒山玄武岩材质
  const cliffRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x384760,
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.42, fallbackNorm: plasterPbr?.normalMap }),
    roughness: 0.88,
    metalness: 0.04,
    flatShading: false,
  }));
  // R3 P0-B：高细分平滑自然覆雪冰岩丘材质（彻底关闭 flatShading，细腻岩纹法线 + roughness 0.90 / metalness 0.0 / envMapIntensity 0.25，杜绝黑白棋盘切面与死白反光块！）
  const boulderSnowRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.44, useRoughness: false, fallbackNorm: ashlarPbr?.normalMap || plasterPbr?.normalMap }),
    roughness: 0.90,
    metalness: 0.0,
    envMapIntensity: 0.25,
    flatShading: false,
  }));
  // 哑光风吹自然积雪材质（roughness 0.90，极低镜面高光）
  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3effc,
    roughness: 0.90,
    metalness: 0.01,
  }));
  // Option A 寒松顶面雪瓷白松枝雪篷材质（略带冷青阴影对比）
  const pineSnowDeckMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xebf4ff,
    roughness: 0.90,
    metalness: 0.01,
  }));
  // P0-5：踏步石专属深青灰花岗石板材质（roughness 0.90 >= 0.85，保留清晰石纹，绝不再烤成死白电磁炉盘！）
  const flagstoneStepMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2d0e4,
    ...(tex.flagstoneStepMap ? { map: tex.flagstoneStepMap } : {}),
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.36, useRoughness: false, fallbackNorm: plasterPbr?.normalMap }),
    roughness: 0.91,
    metalness: 0.02,
  }));
  // 风化雕花青灰石灰岩（供界碑方尖柱、半埋雪瓷石缘使用，压高粗糙度防反光）
  const weatheredLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7e90ab,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.44, fallbackNorm: marblePbr?.normalMap }),
    roughness: 0.86,
    metalness: 0.04,
  }));
  // 庄园石雕门柱与柱础：纯净整石 carvedLimestone / carvedMarble
  const gateStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x95a8c4,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.48, fallbackNorm: marblePbr?.normalMap }),
    roughness: 0.72,
    metalness: 0.06,
  }));
  const gateTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbfd0e6,
    ...(carvedMarbleSuite.map ? { map: carvedMarbleSuite.map } : {}),
    ...pbrProps(carvedMarbleSuite, { normalScale: 0.38, fallbackNorm: marblePbr?.normalMap }),
    roughness: 0.60,
    metalness: 0.08,
  }));
  const secretArchMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x485a76,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.52, fallbackNorm: plasterPbr?.normalMap }),
    roughness: 0.78,
    metalness: 0.06,
  }));
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4a3324,
    ...pbrProps(walnutPbr, { normalScale: 0.52 }),
    roughness: 0.86,
  }));
  const splinterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9c7652,
    ...pbrProps(walnutPbr, { normalScale: 0.42 }),
    roughness: 0.84,
  }));
  const charredWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x281e1a,
    ...pbrProps(walnutPbr, { normalScale: 0.65 }),
    roughness: 0.92,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    ...pbrProps(ironPbr, { normalScale: 0.48 }),
    roughness: 0.40,
    metalness: 0.86,
  }));
  // R3 P1-1：大门左右双扇底部深炭黑哑光锻铁底框/栅栏专属材质（抑制高金属火光红偏，保持纯正深炭黑）
  const gateCharcoalIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x141923,
    ...pbrProps(ironPbr, { normalScale: 0.42, useRoughness: false }),
    roughness: 0.62,
    metalness: 0.54,
    envMapIntensity: 0.42,
  }));
  const agedBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e6b3e,
    ...pbrProps(ironPbr, { normalScale: 0.30, useRoughness: false }),
    roughness: 0.48,
    metalness: 0.78,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc99c4a,
    ...pbrProps(ironPbr, { normalScale: 0.25 }),
    roughness: 0.34,
    metalness: 0.86,
  }));
  // P1-4：大门门柱徽章专属香槟金薄浮雕材质
  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2c782,
    ...pbrProps(ironPbr, { normalScale: 0.18 }),
    roughness: 0.28,
    metalness: 0.88,
  }));
  const royalBlueWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b3a7a,
    ...pbrProps(walnutPbr, { normalScale: 0.35 }),
    roughness: 0.68,
    metalness: 0.12,
  }));

  // 戏剧电影级雪夜冷月主光（与远景冲天火海形成强烈冷暖明暗 Chiaroscuro 对撞）
  const moonHemiLight = new THREE.HemisphereLight(0x5282c8, 0x0b1020, 0.58);
  const moonDirLight = new THREE.DirectionalLight(0x9bc5ff, 0.86);
  moonDirLight.position.set(-14, 18, 16);
  group.add(moonHemiLight, moonDirLight);

  /* --------------------------------------------------------------------------
   * Pass 1 · 精制：起伏厚雪地貌、马车双辙、三层寒松密林与悬崖视野布局
   * -------------------------------------------------------------------------- */
  // 统一世界坐标雪坡高度采样函数：确保 walkBounds [-20..20, -2.4..3.0] 平整可走，
  // 同时让松林、巨石与悬崖观望台精准贴合起伏地貌
  const GROUND_Z_OFFSET = -3.0;
  function sampleGroundY(wx, wz) {
    let y = 0;
    if (wz < -2.65) {
      const d = -2.65 - wz;
      // 正中悬崖观望窗口 (x in [-4, 8]) 略微下切形成观望崖沿，两侧高起为寒松雪岭
      const viewNotch = Math.exp(-Math.pow((wx - 1.8) / 6.8, 2));
      y += Math.min(2.6, d * 0.24) * (1.0 - viewNotch * 0.72);
      if (wz < -6.2) y -= (-6.2 - wz) * 0.18 * viewNotch;
    } else if (wz > 3.25) {
      y += Math.min(1.4, (wz - 3.25) * 0.22);
    }
    if (wx < -19.6) {
      y += Math.min(3.8, (-19.6 - wx) * 0.42);
    }
    // 步行主径内抑制起伏防止遮挡脚面与地面光环
    const pathMask = (wz >= -2.55 && wz <= 3.15 && wx >= -19.5 && wx <= 19.6) ? 0.1 : 1.0;
    y += (Math.sin(wx * 0.38 + wz * 0.55) * 0.14 + Math.cos(wx * 0.82 - wz * 0.45) * 0.07) * pathMask;
    return y;
  }

  const groundGeo = tracker.geo(new THREE.PlaneGeometry(66, 30, 76, 30));
  groundGeo.rotateX(-Math.PI * 0.5);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const wx = gPos.getX(i);
    const wz = gPos.getZ(i) + GROUND_Z_OFFSET;
    gPos.setY(i, sampleGroundY(wx, wz));
  }
  groundGeo.computeVertexNormals();
  const groundMesh = new THREE.Mesh(groundGeo, snowTerrainMat);
  groundMesh.position.set(0, -0.02, GROUND_Z_OFFSET);
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // P0-4：贴合地形的无砖缝寒夜霜雪微光覆层（标记 isWetGroundOverlay = true，取代浴室砖缝湿地贴片）
  const snowGlintMat = createSnowGlintOverlayShader(THREE, tracker);
  const snowGlintGeo = tracker.geo(new THREE.PlaneGeometry(60, 26, 72, 26));
  snowGlintGeo.rotateX(-Math.PI * 0.5);
  const sgPos = snowGlintGeo.attributes.position;
  for (let i = 0; i < sgPos.count; i++) {
    const wx = sgPos.getX(i);
    const wz = sgPos.getZ(i) + GROUND_Z_OFFSET;
    sgPos.setY(i, sampleGroundY(wx, wz) + 0.016);
  }
  snowGlintGeo.computeVertexNormals();
  const snowGlintOverlay = new THREE.Mesh(snowGlintGeo, snowGlintMat);
  snowGlintOverlay.name = 'snow_glint_micro_sparkle_overlay';
  snowGlintOverlay.position.set(0, -0.008, GROUND_Z_OFFSET);
  snowGlintOverlay.renderOrder = 1;
  snowGlintOverlay.userData.isWetGroundOverlay = true;
  snowGlintOverlay.userData.isWetGroundSheenOverlay = true;
  snowGlintOverlay.userData.update = (elapsed, env) => {
    const e = env || {};
    snowGlintMat.uniforms.uTime.value = typeof elapsed === 'number' ? elapsed : 0;
    snowGlintMat.uniforms.uNight.value = typeof e.nightFactor === 'number' ? e.nightFactor : 0.85;
    snowGlintMat.uniforms.uFirePulse.value = 0.84 + 0.16 * Math.sin((elapsed || 0) * 5.8);
  };
  group.add(snowGlintOverlay);

  // 逃生马车双辙与自然逃亡足印（贴合地形曲面、全向柔边，零直边截断）
  const rutMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tex.wagonRutMap,
    transparent: true,
    opacity: 0.90,
    roughness: 0.88,
    metalness: 0.02,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  }));
  const rutSegs = [
    { x: -13.0, z: 0.15, w: 12.6, d: 2.55, ry: -0.045 },
    { x: -1.4, z: 0.52, w: 13.4, d: 2.65, ry: -0.018 },
    { x: 10.6, z: 0.48, w: 14.0, d: 2.55, ry: 0.036 },
  ];
  rutSegs.forEach((s) => {
    const rGeo = tracker.geo(new THREE.PlaneGeometry(s.w, s.d, 24, 6));
    rGeo.rotateX(-Math.PI * 0.5);
    const cosR = Math.cos(s.ry);
    const sinR = Math.sin(s.ry);
    const rPos = rGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const lx = rPos.getX(i);
      const lz = rPos.getZ(i);
      const wx = s.x + lx * cosR - lz * sinR;
      const wz = s.z + lx * sinR + lz * cosR;
      rPos.setY(i, sampleGroundY(wx, wz) + 0.014);
    }
    rPos.needsUpdate = true;
    rGeo.computeVertexNormals();
    const plane = new THREE.Mesh(rGeo, rutMat);
    plane.rotation.y = -s.ry;
    plane.position.set(s.x, 0, s.z);
    group.add(plane);
  });

  // 22 棵错落高精 Option A 寒夜林带（18 棵覆雪寒松 + 外围/中远景 3 棵银白白桦 birch 与 1 棵寒霜蓝枫 mapleBlue 交错，
  // 严格沿用 U10 验收通过的安全坐标，远离庄园大门、西林密道、石门、链条墩、枯木与围栏，让月光与远火映照出银白黑纹白桦电影剪影！）
  const pineTrees = [];
  const pineSkirts = [];
  const pineSpecs = [
    [-22.4, -8.4, 1.16], [-17.8, -5.2, 1.15], [-15.2, -4.6, 1.26],
    [-15.8, -8.4, 1.18, 'birch'], [-16.6, -6.6, 1.12], [-14.2, -6.2, 1.04],
    [-15.6, 4.4, 0.92], [-11.2, 5.1, 0.90], [5.8, 4.7, 0.88],
    [13.8, 4.5, 0.95], [11.8, -7.0, 1.12], [12.4, -4.5, 1.26],
    [15.2, -6.6, 1.16], [17.8, -4.8, 1.30], [21.2, -3.5, 1.24],
    [22.4, -7.2, 1.38], [-19.4, -9.0, 1.35], [11.2, -9.6, 1.12],
    [-13.8, -11.8, 1.48, 'birch'], [-16.8, -12.6, 1.36, 'mapleBlue'],
    [14.4, -12.0, 1.45, 'birch'], [18.8, -11.2, 1.50],
  ];

  pineSpecs.forEach(([tx, tz, sc, treeStyle = 'snowPine'], idx) => {
    const gy = sampleGroundY(tx, tz);
    const tree = H.createStylizedTree(tracker, { style: treeStyle, scale: sc, seed: idx + 7 });
    tree.group.position.set(tx, gy - 0.12, tz);

    // 树根极低平哑光风雪环裙（无缝融入雪坡）
    const rootDrift = new THREE.Mesh(
      tracker.geo(createSnowSkirtGeo(THREE, idx + 3.1, 1.05 * sc, 0.96 * sc, 0.14 * sc)),
      snowCapMat
    );
    rootDrift.position.set(tx, gy - 0.02, tz);
    group.add(tree.group, rootDrift);
    pineTrees.push(tree);
  });

  // R3 P0-A：彻底废弃后坡雪岭裸 ConeGeometry 黑圆锥+白三角帽假树！
  // 外翼采用 H.createStylizedTree（snowPine / pine）立体雪松，紧邻矮石墙/黑铁栅栏正后方、火海城堡正前方的中段
  // 采用低矮丰满多层 H.createLayeredFoliageCluster（snowPine bush）立体寒松灌木带，彻底杜绝圆锥帽且 100% 畅通火海主堡主视线！
  const ridgePineSpecs = [
    { x: -21.0, z: -16.8, kind: 'tree', style: 'snowPine', scale: 0.74 },
    { x: -17.5, z: -17.2, kind: 'tree', style: 'pine',     scale: 0.68 },
    { x: -14.2, z: -16.6, kind: 'tree', style: 'snowPine', scale: 0.60 },
    { x: -10.8, z: -17.0, kind: 'shrubTree', style: 'snowPine', scale: 0.46, bw: 2.9, bh: 1.55 },
    { x: -7.6,  z: -17.4, kind: 'shrubBand', bw: 3.1, bh: 1.68 },
    { x: -4.8,  z: -17.8, kind: 'shrubBand', bw: 2.6, bh: 1.28 },
    { x: 8.2,   z: -17.6, kind: 'shrubBand', bw: 2.8, bh: 1.48 },
    { x: 11.4,  z: -17.0, kind: 'shrubTree', style: 'snowPine', scale: 0.48, bw: 3.0, bh: 1.62 },
    { x: 14.8,  z: -16.8, kind: 'tree', style: 'snowPine', scale: 0.62 },
    { x: 18.2,  z: -17.2, kind: 'tree', style: 'pine',     scale: 0.70 },
    { x: 21.6,  z: -16.6, kind: 'tree', style: 'snowPine', scale: 0.76 },
  ];
  const hasFoliageCluster = typeof H.createLayeredFoliageCluster === 'function';
  ridgePineSpecs.forEach((spec, si) => {
    const gy = sampleGroundY(spec.x, Math.max(-17.8, spec.z));
    if (spec.kind === 'tree' || spec.kind === 'shrubTree') {
      const rTree = H.createStylizedTree(tracker, {
        style: spec.style || 'snowPine',
        scale: spec.scale,
        seed: 311 + si * 17,
        withGroundMound: false,
        withCreepingRoots: false,
      });
      rTree.group.position.set(spec.x, gy - 0.16, spec.z);
      rTree.group.rotation.y = si * 1.27;
      group.add(rTree.group);
      pineTrees.push(rTree);
      if (spec.kind === 'shrubTree' && hasFoliageCluster) {
        const baseBush = H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: 'snowPine',
          width: spec.bw,
          height: spec.bh,
          depth: spec.bw * 0.76,
          layers: 6,
          swayAmp: 0.030,
          seed: 1520 + si * 19,
          withShadow: false,
        });
        baseBush.position.set(spec.x + (si % 2 === 0 ? 0.22 : -0.22), gy - 0.12, spec.z + 0.18);
        group.add(baseBush);
        pineSkirts.push(baseBush);
      }
    } else if (hasFoliageCluster) {
      // 中景雪坡低矮丰满多层立体雪松灌木簇（双丛错落叠合，彻底零圆锥假树且不挡主堡视野）
      const mainBush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'snowPine',
        width: spec.bw,
        height: spec.bh,
        depth: spec.bw * 0.78,
        layers: 7,
        swayAmp: 0.032,
        seed: 1610 + si * 23,
        withShadow: false,
      });
      mainBush.position.set(spec.x, gy - 0.12, spec.z);
      const subBush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'snowPine',
        width: spec.bw * 0.74,
        height: spec.bh * 0.78,
        depth: spec.bw * 0.62,
        layers: 5,
        swayAmp: 0.036,
        seed: 1710 + si * 29,
        withShadow: false,
      });
      subBush.position.set(spec.x + (si % 2 === 0 ? -0.95 : 0.95), gy - 0.14, spec.z + 0.42);
      group.add(mainBush, subBush);
      pineSkirts.push(mainBush, subBush);
    } else {
      const lowTree = H.createStylizedTree(tracker, {
        style: 'snowPine',
        scale: 0.34,
        seed: 391 + si * 13,
        withGroundMound: false,
        withCreepingRoots: false,
      });
      lowTree.group.position.set(spec.x, gy - 0.14, spec.z);
      group.add(lowTree.group);
      pineTrees.push(lowTree);
    }
  });

  // P0-3：棱角分明的多面覆雪冰岩簇 + 低平自然置换雪垄（彻底避开右侧残垣拱门与南侧木栅栏！）
  const rockSpecs = [
    [-16.4, 0.22, -3.5, 1.24, 0.76, 0.98], [-13.4, 0.18, -4.3, 1.02, 0.62, 0.86],
    [-6.3, 0.16, -3.7, 0.86, 0.50, 0.76], [5.7, 0.20, -3.8, 1.08, 0.58, 0.86],
    [13.8, 0.20, -3.65, 1.06, 0.60, 0.86], [15.6, 0.20, -3.3, 1.08, 0.62, 0.84],
    [-13.7, 0.14, 4.05, 0.84, 0.46, 0.74], [3.2, 0.14, 4.10, 0.76, 0.40, 0.68],
    [16.6, 0.16, 4.05, 0.94, 0.50, 0.78],
  ];
  rockSpecs.forEach(([rx, ry, rz, sx, sy, sz], i) => {
    const baseY = sampleGroundY(rx, rz) + ry - 0.18;
    const cragGroup = new THREE.Group();
    cragGroup.position.set(rx, baseY, rz);
    cragGroup.rotation.y = i * 1.15;
    // 主棱岩
    const mainCrag = new THREE.Mesh(
      tracker.geo(createAngularIceCragGeo(THREE, i + 11.7, sx, sy, sz)),
      boulderSnowRockMat
    );
    mainCrag.castShadow = true;
    mainCrag.receiveShadow = true;
    // 伴生侧棱碎岩（打破单一团块轮廓）
    const subCrag = new THREE.Mesh(
      tracker.geo(createAngularIceCragGeo(THREE, i + 37.3, sx * 0.56, sy * 0.62, sz * 0.58)),
      boulderSnowRockMat
    );
    subCrag.position.set((i % 2 === 0 ? 0.58 : -0.58) * sx, -sy * 0.14, 0.24 * sz);
    subCrag.rotation.y = i * 2.1 + 0.8;
    subCrag.castShadow = true;
    subCrag.receiveShadow = true;
    // 贴地极低平哑光融合雪垄
    const baseDrift = new THREE.Mesh(
      tracker.geo(createSnowSkirtGeo(THREE, i + 51.2, sx * 1.32, sz * 1.24, 0.12)),
      snowCapMat
    );
    baseDrift.position.y = -ry + 0.16;
    baseDrift.receiveShadow = true;
    cragGroup.add(mainCrag, subCrag, baseDrift);
    group.add(cragGroup);
  });

  // 折断的枯松枝（精准按地形高度贴地，绝不浮空；严格避开木桩左侧与主角视野通道）
  const branchSpecs = [
    [-14.8, -2.0, 0.35],
    [6.1, 2.35, 0.78],
    [14.2, -1.85, -0.25],
  ];
  branchSpecs.forEach(([bx, bz, rot]) => {
    const bGroup = new THREE.Group();
    const gy = sampleGroundY(bx, bz);
    const main = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.058, 1.32, 7)), darkWoodMat);
    main.rotation.z = Math.PI * 0.5;
    main.position.y = 0.025;
    const fork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.034, 0.52, 6)), darkWoodMat);
    fork.position.set(0.24, 0.065, 0.12);
    fork.rotation.set(0.22, 0.28, 1.22);
    bGroup.add(main, fork);
    bGroup.position.set(bx, gy, bz);
    bGroup.rotation.y = rot;
    group.add(bGroup);
  });

  // P0-4 #1：观望悬崖边缘的八角斜切哥特石护桩与整洁铁链（铁链严格只连接相邻石柱并在终端石柱收口，彻底清除斜插雪堆断链！）
  const bollardProfile = [
    new THREE.Vector2(0.002, -0.22),
    new THREE.Vector2(0.21, -0.22),
    new THREE.Vector2(0.21, 0.12),
    new THREE.Vector2(0.17, 0.18),
    new THREE.Vector2(0.145, 0.22),
    new THREE.Vector2(0.132, 0.72),
    new THREE.Vector2(0.165, 0.78),
    new THREE.Vector2(0.155, 0.85),
    new THREE.Vector2(0.085, 0.94),
    new THREE.Vector2(0.002, 0.98),
  ];
  const bollardGeoRaw = new THREE.LatheGeometry(bollardProfile, 8);
  bollardGeoRaw.rotateY(Math.PI / 8);
  const bollardGeo = tracker.geo(bollardGeoRaw);
  const rustedChainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2b2526,
    ...pbrProps(ironPbr, { normalScale: 0.55 }),
    roughness: 0.62,
    metalness: 0.76,
  }));
  const eyeRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.012, 6, 12));
  const chainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.0085, 5, 10));

  const bollardCoords = [];
  for (let i = 0; i < 4; i++) {
    const px = 0.25 + i * 1.45;
    const pz = -2.95;
    const gy = sampleGroundY(px, pz);
    bollardCoords.push([px, gy, pz]);
    const post = new THREE.Mesh(bollardGeo, gateStoneMat);
    post.position.set(px, gy, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    // 顶部柔边薄覆雪帽
    const pSnow = new THREE.Mesh(
      tracker.geo(createBeveledSnowCapGeo(THREE, 0.135, 0.045, 41 + i * 7)),
      snowCapMat
    );
    pSnow.position.set(px, gy + 0.94, pz);
    group.add(post, pSnow);

    // 侧面挂链锻铁环耳（第 0 根仅右侧有环，第 3 根仅左侧有环，干净收口！）
    if (i > 0) {
      const eyeL = new THREE.Mesh(eyeRingGeo, rustedChainMat);
      eyeL.position.set(px - 0.145, gy + 0.64, pz);
      eyeL.rotation.y = Math.PI * 0.5;
      group.add(eyeL);
    }
    if (i < 3) {
      const eyeR = new THREE.Mesh(eyeRingGeo, rustedChainMat);
      eyeR.position.set(px + 0.145, gy + 0.64, pz);
      eyeR.rotation.y = Math.PI * 0.5;
      group.add(eyeR);
    }
  }
  // 三跨护桩铁链全部完整连接相邻两根石柱，自然弧垂，绝不斜插进右侧雪堆！
  for (let i = 0; i < 3; i++) {
    const [x0, y0, z0] = bollardCoords[i];
    const [x1, y1, z1] = bollardCoords[i + 1];
    const midX = (x0 + x1) * 0.5;
    const sagY = Math.min(y0, y1) + (i === 1 ? 0.38 : 0.43);
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0 + 0.15, y0 + 0.64, z0),
      new THREE.Vector3(x0 + (x1 - x0) * 0.28, sagY + 0.08, z0 + 0.015),
      new THREE.Vector3(midX, sagY, z0 + 0.025),
      new THREE.Vector3(x0 + (x1 - x0) * 0.72, sagY + 0.08, z1 + 0.015),
      new THREE.Vector3(x1 - 0.15, y1 + 0.64, z1),
    ]);
    const chainCore = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(chainCurve, 18, 0.010, 6, false)), rustedChainMat);
    group.add(chainCore);
    for (let k = 1; k < 12; k++) {
      const t = k / 12;
      const pt = chainCurve.getPoint(t);
      const tan = chainCurve.getTangent(t);
      const lk = new THREE.Mesh(chainLinkGeo, rustedChainMat);
      lk.position.copy(pt);
      lk.rotation.set(k % 2 === 0 ? 0 : Math.PI * 0.5, Math.atan2(tan.x, tan.z), 0);
      group.add(lk);
    }
  }

  // P0-3：将原 3 处「光滑塑料蓝馒头+顶部莫名蓝灰小圆钮」彻底替换为棱角冰岩碎簇与细锐晶棱（零圆馒头！第 2 簇后退彻底避开矮铁链护栏弧线与投影！）
  const crystalCragSpecs = [
    [-17.2, -1.9, 0.56],
    [0.95, -4.55, 0.42],
    [5.55, -3.85, 0.46],
  ];
  crystalCragSpecs.forEach(([cx, cz, sc], idx) => {
    const gy = sampleGroundY(cx, cz);
    const cg = new THREE.Group();
    cg.position.set(cx, gy, cz);
    // 棱角分明的小冰岩基座（彻底取代光滑圆馒头）
    const rockBase = new THREE.Mesh(
      tracker.geo(createAngularIceCragGeo(THREE, 83 + idx * 19, 0.62 * sc, 0.34 * sc, 0.54 * sc)),
      boulderSnowRockMat
    );
    rockBase.position.y = 0.06 * sc;
    rockBase.rotation.y = idx * 1.4;
    // 细锐多棱寒冰晶尖簇（斜插于岩缝，绝非圆馒头顶小圆钮）
    const cr = H.createCrystalCluster(tracker, { scale: sc * 0.82, color: 0x7ec8f5, emissive: 0x075985 });
    if (cr.mat) {
      cr.mat.opacity = 0.72;
      cr.mat.emissiveIntensity = 0.28;
      cr.mat.roughness = 0.16;
    }
    cr.group.position.set(0.14 * sc, 0.08 * sc, 0.05 * sc);
    cr.group.rotation.z = idx % 2 === 0 ? -0.18 : 0.16;
    cg.add(rockBase, cr.group);
    group.add(cg);
  });

  /* --------------------------------------------------------------------------
   * 3 个权威出口实体建筑（与 H.buildPortalsFromMeta 坐标 100% 精准对齐）
   * -------------------------------------------------------------------------- */
  const portalOverrides = {
    secret: { x: -18.8, z: -0.6, spawnX: -16.6, spawnZ: 0.2, color: 0x7dd3fc, radius: 2.3 },
    graveyard_manor: { x: -1.8, z: -2.1, spawnX: -1.8, spawnZ: -0.5, color: 0xa5b4fc, radius: 2.3 },
    road: { x: 18.8, z: 0.5, spawnX: 16.4, spawnZ: 0.7, color: 0xfbbf24, radius: 2.3 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  // P0-6：首次加载时站于中央纯雪径平稳处（彻底远离黑冰水洼边缘），一眼直击远方燃烧公爵府、左侧提灯与右侧雪辙
  spawns.default = [-3.6, 0.75];

  // P0-6：希尔维亚双靴 Contact AO 接触阴影（紧贴雪面 y = groundY + 0.008，深冷蓝紫核心 0.62 柔边羽化）
  const sylviaContactShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: tex.sylviaContactShadowMap,
    color: 0xffffff,
    transparent: true,
    opacity: 0.72, // 乘以纹理中心 0.88 -> 实际双靴核心不透明度约 0.63（严格落在 0.58~0.66）
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const sylviaContactShadow = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.18, 0.74)),
    sylviaContactShadowMat
  );
  sylviaContactShadow.name = 'sylvia_boots_contact_ao';
  sylviaContactShadow.rotation.x = -Math.PI * 0.5;
  sylviaContactShadow.renderOrder = 2;
  sylviaContactShadow.position.set(
    spawns.default[0],
    sampleGroundY(spawns.default[0], spawns.default[1]) + 0.008,
    spawns.default[1]
  );
  group.add(sylviaContactShadow);

  // 出口 1 实体：左侧半山岩崖被厚雪与垂藤半遮的隐秘石暗门（secret）
  // P0-1：按 sampleGroundY(-20.4, -0.75) 统一抬高密道石门与石基，消除门基埋地，并标注基础圆拱供近景层可逆替换
  const secretDoorGroup = new THREE.Group();
  secretDoorGroup.name = 'secret_door_group';
  const secretGroundY = sampleGroundY(-20.4, -0.75);
  secretDoorGroup.position.set(-20.4, secretGroundY, -0.75);
  secretDoorGroup.rotation.y = Math.PI * 0.42;
  const cliffBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 6.2, 3.4)), cliffRockMat);
  cliffBlock.position.set(0, 2.5, -1.2);
  const cliffSnowTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.8, 0.65, 3.6)), snowCapMat);
  cliffSnowTop.position.set(0, 5.65, -1.15);
  // 深入雪坡的厚重石门槛基座（防止抬高后北侧与门前坡低处露缝）
  const secretDoorBasePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.4, 0.56, 1.45)), secretArchMat);
  secretDoorBasePlinth.position.set(0, -0.26, 0.45);
  secretDoorBasePlinth.receiveShadow = true;
  const archFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.34, 8, 18, Math.PI)), secretArchMat);
  archFrame.name = 'secret_base_arch_torus';
  archFrame.userData.isSecretBaseArch = true;
  archFrame.position.set(0, 2.15, 0.45);
  const jambGeo = tracker.geo(new THREE.BoxGeometry(0.46, 2.3, 0.65));
  const jL = new THREE.Mesh(jambGeo, secretArchMat);
  jL.name = 'secret_base_jamb_l';
  jL.userData.isSecretBaseArch = true;
  jL.position.set(-1.38, 1.15, 0.45);
  const jR = jL.clone();
  jR.name = 'secret_base_jamb_r';
  jR.userData.isSecretBaseArch = true;
  jR.position.x = 1.38;
  // 半推开的厚重石门扉
  const stoneDoorLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.2, 2.75, 0.28)), secretArchMat);
  stoneDoorLeaf.position.set(-0.28, 1.45, 0.52);
  stoneDoorLeaf.rotation.y = 0.26;
  // 门缝中透出的地下魔晶幽蓝冷光
  const secretGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crackPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.68, 2.65)), secretGlowMat);
  crackPlane.position.set(0.74, 1.42, 0.38);
  const secretHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x5fd4ff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const secretHalo = new THREE.Sprite(secretHaloMat);
  secretHalo.position.set(0.74, 1.5, 0.72);
  secretHalo.scale.set(2.8, 3.2, 1);
  const secretLight = new THREE.PointLight(0x5fd4ff, 2.1, 10, 1.6);
  secretLight.position.set(0.7, 1.6, 1.1);
  // 门楣垂落覆霜藤蔓（标记 isSecretBaseVine 供近景层可逆隐藏并按哥特拱腹真曲线重建）
  const vineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a454d, roughness: 0.86 }));
  for (let v = 0; v < 5; v++) {
    const vine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.015, 1.0 + (v % 3) * 0.45, 5)), vineMat);
    vine.name = `secret_base_vine_${v}`;
    vine.userData.isSecretBaseVine = true;
    vine.position.set(-1.1 + v * 0.52, 3.15 - (v % 2) * 0.25, 0.72);
    vine.rotation.z = (v - 2) * 0.08;
    secretDoorGroup.add(vine);
  }
  // 门缝溢出飘浮的幽蓝魔晶微尘（呼应地下暗河秘道）
  const secretMotes = [];
  const secretMoteMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  for (let m = 0; m < 10; m++) {
    const sp = new THREE.Sprite(secretMoteMat);
    const sc = 0.22 + (m % 3) * 0.1;
    sp.scale.set(sc, sc, 1);
    secretDoorGroup.add(sp);
    secretMotes.push({ sp, phase: m / 10, seed: m * 1.73 });
  }
  secretDoorGroup.add(cliffBlock, cliffSnowTop, secretDoorBasePlinth, archFrame, jL, jR, stoneDoorLeaf, crackPlane, secretHalo, secretLight);
  group.add(secretDoorGroup);

  // 出口 2 实体：中后西林荒径岔口 + 哥特雕花石灰岩路标方尖碑 + 欧式锻铁石柱灯（graveyard_manor）
  const westPathGroup = new THREE.Group();
  westPathGroup.position.set(-1.8, 0, -2.55);

  // P0-5：自然嵌入式风化深青灰花岗岩踏步石径（roughness 0.91 >= 0.85，清晰青灰石纹绝不过曝死白！）
  for (let s = 0; s < 5; s++) {
    const lx = Math.sin(s * 0.72) * 0.34;
    const lz = -s * 1.12;
    const wx = -1.8 + lx;
    const wz = -2.55 + lz;
    const gy = sampleGroundY(wx, wz);
    const rx = 0.52 - s * 0.035;
    const rz = 0.42 - s * 0.025;
    const stepStone = new THREE.Mesh(
      tracker.geo(createNaturalFlagstoneGeo(THREE, 21 + s * 7.3, rx, rz, 0.085)),
      flagstoneStepMat
    );
    stepStone.position.set(lx, gy + 0.015, lz);
    stepStone.rotation.y = (s % 2 === 0 ? 0.22 : -0.34);
    stepStone.receiveShadow = true;
    westPathGroup.add(stepStone);
  }

  // P0-4 #2：精修纤雅比例的风化哥特雕花石灰岩里程方尖柱（对照 1.65m 主角校准收分、倒角花瓣阶梯基座与顶部哥特石十字饰）
  const waymarkerGroup = new THREE.Group();
  const wmGy = sampleGroundY(-2.95, -2.90);
  waymarkerGroup.position.set(-1.15, wmGy, -0.35);

  const obeliskProfile = [
    new THREE.Vector2(0.002, -0.22),
    new THREE.Vector2(0.36, -0.22),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.31, 0.20),
    new THREE.Vector2(0.28, 0.23),
    new THREE.Vector2(0.27, 0.34),
    new THREE.Vector2(0.22, 0.40),
    new THREE.Vector2(0.185, 0.46),
    new THREE.Vector2(0.145, 1.92),
    new THREE.Vector2(0.215, 2.00),
    new THREE.Vector2(0.228, 2.08),
    new THREE.Vector2(0.175, 2.15),
    new THREE.Vector2(0.105, 2.34),
    new THREE.Vector2(0.025, 2.48),
    new THREE.Vector2(0.002, 2.52),
  ];
  const obeliskGeoRaw = new THREE.LatheGeometry(obeliskProfile, 8);
  obeliskGeoRaw.rotateY(Math.PI / 8);
  const obeliskBody = new THREE.Mesh(tracker.geo(obeliskGeoRaw), weatheredLimestoneMat);
  obeliskBody.castShadow = true;
  obeliskBody.receiveShadow = true;
  waymarkerGroup.add(obeliskBody);

  // 倒角方形石基座 + 四向哥特棱肋线脚 + 同色浅雕花箍环 + 顶冠哥特小十字
  const obeliskPlinth = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.72, 0.20, 0.72, 0.032)), gateStoneMat);
  obeliskPlinth.position.y = 0.08;
  obeliskPlinth.castShadow = true;
  obeliskPlinth.receiveShadow = true;
  const obeliskCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.235, 0.212, 0.075, 8)), gateTrimMat);
  obeliskCollar.rotation.y = Math.PI / 8;
  obeliskCollar.position.y = 2.04;
  const obeliskMidBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.184, 0.190, 0.055, 8)), gateTrimMat);
  obeliskMidBand.rotation.y = Math.PI / 8;
  obeliskMidBand.position.y = 1.06;
  const obeliskCrossV = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.052, 0.24, 0.052, 0.01)), gateTrimMat);
  obeliskCrossV.position.y = 2.60;
  const obeliskCrossH = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.16, 0.048, 0.048, 0.01)), gateTrimMat);
  obeliskCrossH.position.y = 2.62;
  // 尖顶风雪细薄覆边（贴合坡面绝不浮成圆球）
  const obeliskSnowCap = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.19, 0.24, 8)),
    snowCapMat
  );
  obeliskSnowCap.rotation.y = Math.PI / 8;
  obeliskSnowCap.position.set(-0.012, 2.38, 0.012);
  obeliskSnowCap.scale.set(1.02, 0.78, 1.02);
  const obeliskBaseSnow = new THREE.Mesh(
    tracker.geo(createSnowSkirtGeo(THREE, 97.4, 0.62, 0.56, 0.10)),
    snowCapMat
  );
  obeliskBaseSnow.position.y = 0.01;
  waymarkerGroup.add(obeliskPlinth, obeliskCollar, obeliskMidBand, obeliskCrossV, obeliskCrossH, obeliskSnowCap, obeliskBaseSnow);

  // （已移除指向木箭牌及配套锻铁抱箍托架，保留风化哥特雕花石灰岩里程方尖柱本体）

  // P0-5：欧式哥特石灰岩锻铁庄园石柱灯（严格控曝：emissiveIntensity <= 0.85，PointLight 强度 <= 0.72，彻底消除踏步石与提灯死白过曝！）
  const buildGothicEstatePillarLantern = (colorHex = 0x8db8f2) => {
    const lg = new THREE.Group();
    // 阶梯斜切石灰岩石墩底座
    const pedProfile = [
      new THREE.Vector2(0.002, -0.18),
      new THREE.Vector2(0.38, -0.18),
      new THREE.Vector2(0.38, 0.14),
      new THREE.Vector2(0.32, 0.20),
      new THREE.Vector2(0.28, 0.26),
      new THREE.Vector2(0.24, 0.96),
      new THREE.Vector2(0.31, 1.04),
      new THREE.Vector2(0.33, 1.12),
      new THREE.Vector2(0.22, 1.18),
      new THREE.Vector2(0.002, 1.20),
    ];
    const pedGeoRaw = new THREE.LatheGeometry(pedProfile, 8);
    pedGeoRaw.rotateY(Math.PI / 8);
    const pedMesh = new THREE.Mesh(tracker.geo(pedGeoRaw), gateStoneMat);
    pedMesh.castShadow = true;
    pedMesh.receiveShadow = true;
    lg.add(pedMesh);

    // 锻铁四卷草底座支架
    for (let k = 0; k < 4; k++) {
      const ka = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const ca = Math.cos(ka);
      const sa = Math.sin(ka);
      const sCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.18, 1.16, sa * 0.18),
        new THREE.Vector3(ca * 0.24, 1.26, sa * 0.24),
        new THREE.Vector3(ca * 0.16, 1.34, sa * 0.16),
      ]);
      lg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sCurve, 10, 0.015, 6, false)), wroughtIronMat));
    }

    // 6 棱镂空锻铁灯笼笼框 + 柔和磨砂玻璃 + 精致暖微芯 + 欧式钟形铁穹顶 + 铜尖顶饰
    const cageBaseY = 1.32;
    const cageH = 0.42;
    const rBot = 0.135;
    const rTop = 0.195;
    const pan = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rBot * 1.15, rBot * 0.78, 0.06, 6)), wroughtIronMat);
    pan.position.y = cageBaseY;
    lg.add(pan);
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const ribCurve = new THREE.LineCurve3(
        new THREE.Vector3(Math.cos(a) * rBot, cageBaseY + 0.02, Math.sin(a) * rBot),
        new THREE.Vector3(Math.cos(a) * rTop, cageBaseY + 0.02 + cageH, Math.sin(a) * rTop)
      );
      lg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 2, 0.013, 5, false)), wroughtIronMat));
    }
    const topRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rTop, 0.014, 6, 6)), wroughtIronMat);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.rotation.y = Math.PI / 6;
    topRim.position.y = cageBaseY + 0.02 + cageH;
    lg.add(topRim);

    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e8fa,
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 0.64,
      transparent: true,
      opacity: 0.62,
      roughness: 0.28,
    }));
    const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rTop * 0.86, rBot * 0.84, cageH * 0.90, 6)), glassMat);
    glass.position.y = cageBaseY + 0.02 + cageH * 0.5;
    const wickCore = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.036, 0.11, 6)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xffe4b5,
        emissive: new THREE.Color(0xffb454),
        emissiveIntensity: 0.78,
        roughness: 0.35,
      }))
    );
    wickCore.position.y = cageBaseY + 0.16;
    lg.add(glass, wickCore);

    const hood = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.24, 0),
      new THREE.Vector2(0.19, 0.07),
      new THREE.Vector2(0.10, 0.18),
      new THREE.Vector2(0.032, 0.26),
      new THREE.Vector2(0.002, 0.34),
    ], 6)), wroughtIronMat);
    hood.position.y = cageBaseY + 0.03 + cageH;
    const finial = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.036, 0.03),
      new THREE.Vector2(0.018, 0.09),
      new THREE.Vector2(0.002, 0.16),
    ], 8)), brassMat);
    finial.position.y = cageBaseY + 0.36 + cageH;
    lg.add(hood, finial);

    // 大幅降低 PointLight 强度与照射衰减，只为周边踏步石洒下极柔和边缘暖冷微光，绝不烤白！
    const light = new THREE.PointLight(0xe6be8a, 0.56, 5.8, 2.0);
    light.position.set(0, cageBaseY + 0.24, 0.10);
    lg.add(light);

    let haloMat = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: colorHex,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(0, cageBaseY + 0.24, 0);
      halo.scale.set(1.25, 1.25, 1);
      lg.add(halo);
    }

    return {
      group: lg,
      update(elapsed, env) {
        const nf = (env && typeof env.nightFactor === 'number') ? env.nightFactor : 0.85;
        const df = (env && typeof env.duskFactor === 'number') ? env.duskFactor : 0;
        const boost = 0.58 + nf * 0.34 + df * 0.14;
        const fl = 0.92 + 0.08 * Math.sin(elapsed * 4.8 + 1.1);
        glassMat.emissiveIntensity = Math.min(0.84, 0.68 * boost * fl);
        light.intensity = Math.min(0.72, 0.58 * boost * fl);
        if (haloMat) haloMat.opacity = Math.min(0.22, 0.18 * boost * fl);
      },
    };
  };

  const westLantern = buildGothicEstatePillarLantern(0x9fc2f5);
  westLantern.group.position.set(0.96, sampleGroundY(-0.84, -3.00), -0.45);
  westPathGroup.add(waymarkerGroup, westLantern.group);
  group.add(westPathGroup);

  // 出口 3 实体：右侧远行雪道 + 两盏被风吹斜的木路桩与倔强风灯（road）
  const roadExitGroup = new THREE.Group();
  roadExitGroup.position.set(19.6, 0, 0.45);
  const roadRibbons = [];
  const clothTieMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbba891, roughness: 0.92 }));
  [
    { x: -0.3, z: -1.55, tiltZ: -0.16, h: 2.85, lamp: true, phase: 0.35 },
    { x: 0.35, z: 1.65, tiltZ: -0.22, h: 2.55, lamp: false, phase: 2.15 },
  ].forEach((cfg) => {
    const pGrp = new THREE.Group();
    const pGy = sampleGroundY(19.6 + cfg.x, 0.45 + cfg.z);
    pGrp.position.set(cfg.x, pGy - 0.04, cfg.z);
    pGrp.rotation.z = cfg.tiltZ;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, cfg.h, 7)), darkWoodMat);
    pole.position.y = cfg.h * 0.5;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.85, 0.08, 0.08)), darkWoodMat);
    arm.position.set(0.32, cfg.h - 0.35, 0);
    const knotRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.017, 6, 12)), clothTieMat);
    knotRing.rotation.x = Math.PI * 0.5;
    knotRing.position.set(0, cfg.h - 0.46, 0);
    pGrp.add(pole, arm, knotRing);
    // P1：将刚性旋转布条升级为微弧曲面麻布飘带（系结锚端锁于柱身 x=0，自由端呈柔和弧面风波摆动）
    const clothLen = 0.84;
    const clothGeo = tracker.geo(new THREE.PlaneGeometry(clothLen, 0.19, 14, 3));
    clothGeo.translate(-clothLen * 0.5, 0, 0);
    const cPos = clothGeo.attributes.position;
    for (let vi = 0; vi < cPos.count; vi++) {
      const vx = cPos.getX(vi);
      const vy = cPos.getY(vi);
      const t = THREE.MathUtils.clamp(-vx / clothLen, 0, 1);
      const vNorm = vy / 0.095; // -1..+1
      // 自由端略收窄并形成自然风吹垂弯与横向微拱
      const taper = 1.0 - 0.24 * t * t;
      const drapeY = -0.15 * Math.pow(t, 1.38) + 0.016 * Math.sin(t * Math.PI);
      const curveZ = 0.055 * Math.sin(t * Math.PI * 1.15) - 0.024 * Math.sin(t * Math.PI * 2.2)
        + (1.0 - vNorm * vNorm) * 0.016 * (0.25 + 0.75 * t);
      cPos.setXYZ(vi, vx, vy * taper + drapeY, curveZ);
    }
    cPos.needsUpdate = true;
    clothGeo.computeVertexNormals();
    const clothBasePos = new Float32Array(cPos.array);
    const cloth = new THREE.Mesh(
      clothGeo,
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.9, side: THREE.DoubleSide }))
    );
    cloth.position.set(-0.05, cfg.h - 0.46, 0);
    pGrp.add(cloth);
    roadRibbons.push({ mesh: cloth, geo: clothGeo, basePos: clothBasePos, phase: cfg.phase, len: clothLen });
    if (cfg.lamp) {
      const lampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xfff0cc,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 0.80,
        roughness: 0.24,
        transparent: true,
        opacity: 0.78,
      }));
      const lCage = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.1, 0.34, 6)), lampGlassMat);
      lCage.position.set(0.62, cfg.h - 0.62, 0);
      const lCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.2, 0.16, 6)), wroughtIronMat);
      lCap.position.set(0.62, cfg.h - 0.4, 0);
      const lLight = new THREE.PointLight(0xfbbf24, 1.05, 10, 1.8);
      lLight.position.set(0.62, cfg.h - 0.62, 0.25);
      const lHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      lHalo.position.set(0.62, cfg.h - 0.62, 0);
      lHalo.scale.set(1.55, 1.55, 1);
      pGrp.add(lCage, lCap, lLight, lHalo);
      roadExitGroup.userData.roadLight = lLight;
      roadExitGroup.userData.roadHalo = lHalo;
      roadExitGroup.userData.lampGlassMat = lampGlassMat;
    }
    roadExitGroup.add(pGrp);
  });
  group.add(roadExitGroup);

  /* --------------------------------------------------------------------------
   * 中景戏剧取景框：维斯特利亚公爵府锻铁庄园大门（卷草铁艺矛头 + 石雕门柱 + 残垣围墙）
   * 选址 x: 2.4, z: -7.6（完美避开左侧 x: -1.8 西林踏石与前景全部通行区，将燃烧主堡框于门洞中央）
   * -------------------------------------------------------------------------- */
  const manorGateGroup = new THREE.Group();
  const gateBaseY = Math.min(sampleGroundY(-0.8, -7.6), sampleGroundY(5.6, -7.6));
  manorGateGroup.position.set(2.4, gateBaseY, -7.6);
  group.add(manorGateGroup);

  // P0-4 #4：连续斜切石灰岩大门门槛石基与坡面托雪台（精准托举向南敞开的左右门扇下方，确保门底离雪 <= 0.04m 零悬空！）
  const gateThresholdBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.8, 2.2, 2.2)), gateStoneMat);
  gateThresholdBase.position.set(0, -1.08, 0.10);
  gateThresholdBase.receiveShadow = true;
  const gateThresholdStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.2, 0.16, 1.72)), gateTrimMat);
  gateThresholdStep.position.set(0, -0.02, 0.18);
  gateThresholdStep.receiveShadow = true;
  const gateApronGeo = tracker.geo(new THREE.PlaneGeometry(8.8, 3.8, 22, 12));
  gateApronGeo.rotateX(-Math.PI * 0.5);
  const gaPos = gateApronGeo.attributes.position;
  for (let i = 0; i < gaPos.count; i++) {
    const lx = gaPos.getX(i);
    const lz = gaPos.getZ(i) + 1.45; // 覆盖门洞及向南敞开双扇扫描区 z ∈ [-0.45 .. +3.35]
    const worldY = sampleGroundY(2.4 + lx, -7.6 + lz);
    const localGroundY = worldY - gateBaseY;
    // 在右门扇下方 (lx ∈ [-0.4, 3.2], lz ∈ [-0.2, 2.2]) 维持平整托雪高度 0.025，随后柔和落向自然雪坡
    const inLeafZone = Math.exp(-Math.pow(Math.max(0, lz - 1.95) / 1.05, 2))
      * THREE.MathUtils.smoothstep(4.2 - Math.abs(lx), 0, 1.1);
    const tFront = THREE.MathUtils.clamp((lz + 0.45) / 3.6, 0, 1);
    const baseApron = THREE.MathUtils.lerp(0.035, localGroundY - 0.03, Math.pow(tFront, 1.35));
    const targetY = Math.max(localGroundY - 0.04, baseApron * (1 - inLeafZone * 0.65) + 0.025 * (inLeafZone * 0.65));
    gaPos.setY(i, targetY);
  }
  gateApronGeo.computeVertexNormals();
  const gateSnowApron = new THREE.Mesh(gateApronGeo, snowCapMat);
  gateSnowApron.position.set(0, 0, 1.45);
  gateSnowApron.receiveShadow = true;
  manorGateGroup.add(gateThresholdBase, gateThresholdStep, gateSnowApron);

  const gateLanterns = [];
  const gateRivetGeo = tracker.geo(new THREE.SphereGeometry(0.032, 6, 5));

  // P1-1：公共车削石雕瓮形顶饰几何（16 段高精 Lathe，取代 Sims 菱形八面体）
  const urnFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.40, 0.0),
    new THREE.Vector2(0.40, 0.10),
    new THREE.Vector2(0.28, 0.18),
    new THREE.Vector2(0.20, 0.30),
    new THREE.Vector2(0.26, 0.38),
    new THREE.Vector2(0.36, 0.56),
    new THREE.Vector2(0.34, 0.72),
    new THREE.Vector2(0.21, 0.86),
    new THREE.Vector2(0.25, 0.92),
    new THREE.Vector2(0.14, 1.04),
    new THREE.Vector2(0.06, 1.18),
    new THREE.Vector2(0.002, 1.28),
  ], 16));

  // 维斯特利亚家徽盾牌浮雕材质（P1-1：实绘霜晶盾纹，彻底消灭空白镜面圆盘）
  const shieldFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tex.vesteriaCrestMap,
    color: 0xffffff,
    roughness: 0.44,
    metalness: 0.22,
  }));

  // 辅助构建锻铁对称 S 卷草曲线（两端牢牢焊入上下横梁与竖杆，彻底消除悬浮半环）
  const buildWeldedSScrollGeo = (spanW, spanH, tubeR = 0.022) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-spanW * 0.46, -spanH * 0.48, 0),
      new THREE.Vector3(-spanW * 0.18, -spanH * 0.46, 0),
      new THREE.Vector3(-spanW * 0.34, -spanH * 0.16, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(spanW * 0.34, spanH * 0.16, 0),
      new THREE.Vector3(spanW * 0.18, spanH * 0.46, 0),
      new THREE.Vector3(spanW * 0.46, spanH * 0.48, 0),
    ]);
    return tracker.geo(new THREE.TubeGeometry(curve, 20, tubeR, 6, false));
  };
  const sScrollMidGeo = buildWeldedSScrollGeo(0.62, 1.46, 0.023);
  const sScrollLowGeo = buildWeldedSScrollGeo(0.56, 0.98, 0.020);
  const sScrollTopGeo = buildWeldedSScrollGeo(0.56, 0.56, 0.018);

  // 辅助构建锻铁立体鸢尾花纹章（取代裸八面体）
  const buildFleurDeLisCrest = (scale = 1.0) => {
    const fg = new THREE.Group();
    const lance = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, -0.26 * scale),
      new THREE.Vector2(0.042 * scale, -0.10 * scale),
      new THREE.Vector2(0.068 * scale, 0.08 * scale),
      new THREE.Vector2(0.036 * scale, 0.24 * scale),
      new THREE.Vector2(0.002, 0.36 * scale),
    ], 8)), brassMat);
    fg.add(lance);
    for (const side of [-1, 1]) {
      const petalCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.06 * scale, 0),
        new THREE.Vector3(side * 0.10 * scale, 0.04 * scale, 0),
        new THREE.Vector3(side * 0.24 * scale, 0.14 * scale, 0),
        new THREE.Vector3(side * 0.26 * scale, 0.01 * scale, 0),
        new THREE.Vector3(side * 0.17 * scale, -0.10 * scale, 0),
      ]);
      fg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(petalCurve, 14, 0.026 * scale, 6, false)), brassMat));
    }
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24 * scale, 0.055 * scale, 0.07 * scale)), wroughtIronMat);
    band.position.y = -0.08 * scale;
    fg.add(band);
    return fg;
  };

  // 构建高大 4.4m 哥特石雕门柱（倒角阶梯底座 + 精雕倒角交错隅石 + 侧面哥特凹龛 + 实绘霜晶盾纹 + 车削瓮形石顶饰 + 6棱卷草锻铁壁灯）
  const buildCarvedGatePier = (px, sideSign) => {
    const pier = new THREE.Group();
    pier.position.set(px, 0, 0);
    const subFooting = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 2.2, 1.58)), secretArchMat);
    subFooting.position.y = -1.1;
    const baseStep1 = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 1.48, 0.42, 1.48, 0.042)), gateStoneMat);
    baseStep1.position.y = 0.21;
    baseStep1.castShadow = true;
    baseStep1.receiveShadow = true;
    const baseStep2 = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 1.24, 0.32, 1.24, 0.036)), gateTrimMat);
    baseStep2.position.y = 0.56;
    baseStep2.castShadow = true;
    baseStep2.receiveShadow = true;
    const baseMolding = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 1.12, 0.12, 1.12, 0.024)), gateTrimMat);
    baseMolding.position.y = 0.76;
    const shaft = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 1.02, 2.98, 1.02, 0.028)), gateStoneMat);
    shaft.position.y = 2.26;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pier.add(subFooting, baseStep1, baseStep2, baseMolding, shaft);

    // 门柱四角精雕倒角交错隅石（Quoins，克制雅致的出挑厚度彻底告别粗糙方块感）
    const quoinWideGeo = tracker.geo(createChamferedBlockGeo(THREE, 0.29, 0.26, 0.19, 0.022));
    const quoinTallGeo = tracker.geo(createChamferedBlockGeo(THREE, 0.19, 0.26, 0.29, 0.022));
    for (let qi = 0; qi < 7; qi++) {
      const qy = 0.96 + qi * 0.43;
      const wideX = qi % 2 === 0;
      const qGeo = wideX ? quoinWideGeo : quoinTallGeo;
      const offX = wideX ? 0.39 : 0.44;
      const offZ = wideX ? 0.44 : 0.39;
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
        const qb = new THREE.Mesh(qGeo, gateTrimMat);
        qb.position.set(sx * offX, qy, sz * offZ);
        qb.castShadow = true;
        qb.receiveShadow = true;
        pier.add(qb);
      });
    }
    // 门柱外侧面与背面装饰性哥特凹框线脚（消除素面方块观感）
    for (const faceDir of ['outer', 'back']) {
      const fFrame = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.56, 1.68, 0.06, 0.015)), gateTrimMat);
      const fInner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 1.50, 0.072)), secretArchMat);
      if (faceDir === 'outer') {
        fFrame.rotation.y = Math.PI * 0.5;
        fInner.rotation.y = Math.PI * 0.5;
        fFrame.position.set(sideSign * 0.51, 2.25, 0);
        fInner.position.set(sideSign * 0.518, 2.25, 0);
      } else {
        fFrame.position.set(0, 2.25, -0.51);
        fInner.position.set(0, 2.25, -0.518);
      }
      pier.add(fFrame, fInner);
    }

    // P1-4：门柱正面雕石凹框 + 香槟金立体薄浮雕维斯特利亚八芒霜晶家徽盾牌
    const panelFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 1.66, 0.07)), gateTrimMat);
    panelFrame.position.set(0, 2.25, 0.50);
    const panelRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 1.50, 0.09)), secretArchMat);
    panelRecess.position.set(0, 2.25, 0.515);
    const shieldBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.285, 0.268, 0.075, 24)), gateTrimMat);
    shieldBack.rotation.x = Math.PI * 0.5;
    shieldBack.position.set(0, 2.38, 0.56);
    const shieldMedallion = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.268, 28)), shieldFaceMat);
    shieldMedallion.position.set(0, 2.38, 0.602);
    // 香槟金双道立体薄浮雕外环与内滚边
    const shieldOuterRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.278, 0.024, 8, 28)), champagneGoldMat);
    shieldOuterRim.position.set(0, 2.38, 0.606);
    const shieldInnerRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.232, 0.009, 6, 28)), champagneGoldMat);
    shieldInnerRim.position.set(0, 2.38, 0.610);
    // 立体香槟金八芒星薄浮雕星棱 + 中央冰蓝宝石芯
    const crestRelief = new THREE.Group();
    crestRelief.position.set(0, 2.38, 0.612);
    for (let r = 0; r < 8; r++) {
      const ang = (r / 8) * Math.PI * 2;
      const major = r % 2 === 0;
      const rayLen = major ? 0.195 : 0.128;
      const rayW = major ? 0.026 : 0.016;
      const ray = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(rayW, rayLen, 4)), champagneGoldMat);
      ray.scale.set(1.0, 1.0, 0.26); // 薄浮雕截面
      ray.position.set(Math.sin(ang) * rayLen * 0.48, Math.cos(ang) * rayLen * 0.48, 0.004);
      ray.rotation.z = -ang;
      crestRelief.add(ray);
    }
    const centerBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.011, 6, 16)), champagneGoldMat);
    centerBezel.position.z = 0.008;
    const centerGem = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.042, 12, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x1d4ed8),
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.18,
      }))
    );
    centerGem.scale.set(1.0, 1.0, 0.38);
    centerGem.position.z = 0.008;
    const crestCrownTop = buildFleurDeLisCrest(0.28);
    crestCrownTop.position.set(0, 0.31, 0.002);
    crestRelief.add(centerBezel, centerGem, crestCrownTop);
    pier.add(panelFrame, panelRecess, shieldBack, shieldMedallion, shieldOuterRim, shieldInnerRim, crestRelief);

    // P0-4 #4：石柱内壁 3 组重型锻铁锚固铰链座（紧贴石柱内侧壁 x = -sideSign * 0.52，零悬空承托门轴！）
    const innerWallX = -sideSign * 0.52;
    for (const hy of [0.36, 1.82, 3.22]) {
      const anchorPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.22, 0.20)), wroughtIronMat);
      anchorPlate.position.set(innerWallX - sideSign * 0.015, hy, 0);
      const hingeStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.068, 0.088)), wroughtIronMat);
      hingeStrap.position.set(innerWallX - sideSign * 0.055, hy, 0);
      const knuckle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.13, 10)), wroughtIronMat);
      knuckle.position.set(innerWallX - sideSign * 0.095, hy, 0);
      const pinCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 6)), brassMat);
      pinCap.position.set(innerWallX - sideSign * 0.095, hy + 0.072, 0);
      pier.add(anchorPlate, hingeStrap, knuckle, pinCap);
    }

    // 多层挑出倒角雕花檐口帽石 + 16段车削哥特石雕瓮形顶饰 + 贴合覆雪
    const neck = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 1.18, 0.16, 1.18, 0.028)), gateTrimMat);
    neck.position.y = 3.79;
    const cornice = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 1.44, 0.22, 1.44, 0.042)), gateTrimMat);
    cornice.position.y = 3.98;
    const plinthCap = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 1.02, 0.22, 1.02, 0.032)), gateStoneMat);
    plinthCap.position.y = 4.20;
    const finialUrn = new THREE.Mesh(urnFinialGeo, gateTrimMat);
    finialUrn.position.y = 4.30;
    finialUrn.castShadow = true;
    const pierSnow = new THREE.Mesh(
      tracker.geo(createSnowSkirtGeo(THREE, 12.4 + px, 0.78, 0.78, 0.11)),
      snowCapMat
    );
    pierSnow.position.y = 4.10;
    pier.add(neck, cornice, plinthCap, finialUrn, pierSnow);

    // P1-4：大门两侧门柱前侧锻铁卷草壁挂支架 + 6棱镂空暖琥珀芯壁灯（双侧提亮暖芯，严格控曝 <= 0.90 绝不烧白！）
    const wallPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.52, 0.06)), wroughtIronMat);
    wallPlate.position.set(0, 3.22, 0.52);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.38, 0.54),
      new THREE.Vector3(0, 3.44, 0.76),
      new THREE.Vector3(0, 3.36, 0.96),
      new THREE.Vector3(0, 3.28, 1.00),
    ]);
    const lBracket = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.024, 6, false)), wroughtIronMat);
    const braceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.00, 0.54),
      new THREE.Vector3(0, 3.08, 0.72),
      new THREE.Vector3(0, 3.26, 0.78),
      new THREE.Vector3(0, 3.36, 0.88),
    ]);
    const lScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 14, 0.016, 6, false)), wroughtIronMat);
    const curlCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.10, 0.66),
      new THREE.Vector3(0, 3.19, 0.60),
      new THREE.Vector3(0, 3.25, 0.67),
      new THREE.Vector3(0, 3.21, 0.73),
    ]);
    const lCurl = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curlCurve, 12, 0.012, 5, false)), wroughtIronMat);

    const lampPivot = new THREE.Group();
    lampPivot.position.set(0, 3.28, 1.00);
    const lampColorHex = sideSign < 0 ? 0xffa43c : 0xffb34e;
    const lampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffe9c8,
      emissive: new THREE.Color(lampColorHex),
      emissiveIntensity: 0.78,
      roughness: 0.24,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }));
    const lBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.155, 0.11, 0.36, 6)), lampGlassMat);
    lBody.position.y = -0.25;
    // 内置清晰可见的暖琥珀火芯与黄铜灯托
    const lCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff0c4,
      emissive: new THREE.Color(0xffaa38),
      emissiveIntensity: 0.88,
      roughness: 0.28,
    }));
    const lCore = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.044, 0.13, 6)), lCoreMat);
    lCore.position.y = -0.28;
    const lHolder = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.062, 0.05, 8)), brassMat);
    lHolder.position.y = -0.37;
    // 6 根锻铁护笼棱条 + 底座接盘 + 垂坠铜饰 + 钟形顶盖
    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const ribC = new THREE.LineCurve3(
        new THREE.Vector3(Math.cos(a) * 0.118, -0.43, Math.sin(a) * 0.118),
        new THREE.Vector3(Math.cos(a) * 0.168, -0.06, Math.sin(a) * 0.168)
      );
      lampPivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribC, 2, 0.011, 5, false)), wroughtIronMat));
    }
    const lPan = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.075, 0.06, 6)), wroughtIronMat);
    lPan.position.y = -0.45;
    const lDrop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.09, 6)), brassMat);
    lDrop.rotation.x = Math.PI;
    lDrop.position.y = -0.52;
    const lRoof = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.22, 0),
      new THREE.Vector2(0.16, 0.07),
      new THREE.Vector2(0.07, 0.16),
      new THREE.Vector2(0.002, 0.21),
    ], 6)), wroughtIronMat);
    lRoof.position.y = -0.07;
    const lGlow = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: lampColorHex,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    lGlow.position.y = -0.25;
    lGlow.scale.set(1.55, 1.55, 1);
    lampPivot.add(lBody, lCore, lHolder, lPan, lDrop, lRoof, lGlow);
    pier.add(wallPlate, lBracket, lScroll, lCurl, lampPivot);
    gateLanterns.push({ pivot: lampPivot, glassMat: lampGlassMat, coreMat: lCoreMat, glow: lGlow, isWarm: true });

    manorGateGroup.add(pier);
  };
  buildCarvedGatePier(-3.4, -1);
  buildCarvedGatePier(3.4, 1);

  // P0-4 #4：构建精雕锻铁庄园门扇（铰链立柱精准套入石柱门轴，底部增设厚重踢脚下梁精准落低贴近雪面 <= 0.04m！）
  const buildIronGateLeaf = (width = 2.92, height = 3.55, hingeSide = -1) => {
    const pivot = new THREE.Group();
    const dir = -hingeSide; // 从铰链指向门中缝的方向 (+1 左扇, -1 右扇)
    const cx = dir * (width * 0.5);

    // 贯穿门扇铰链立柱的锻铁转轴杆与外框立柱（底端精准下探至 y = 0.025）
    const hingePinRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, height + 0.08, 8)), wroughtIronMat);
    hingePinRod.position.set(0, height * 0.5 + 0.04, 0);
    const stileHinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, height + 0.06, 0.10)), wroughtIronMat);
    stileHinge.position.set(dir * 0.06, height * 0.5 + 0.05, 0);
    const stileMeet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, height + 0.34, 0.10)), wroughtIronMat);
    stileMeet.position.set(dir * (width - 0.05), height * 0.5 + 0.19, 0);
    // 门扇铰链侧 3 个扣套环，严丝合缝咬合石柱铰链座
    for (const hy of [0.34, 1.80, 3.20]) {
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.072, 0.105)), wroughtIronMat);
      collar.position.set(dir * 0.055, hy, 0);
      pivot.add(collar);
    }
    pivot.add(hingePinRod, stileHinge, stileMeet);

    // 五道横梁（底部两道使用深炭黑锻铁底框材质，底缘 0.020 离雪 <= 0.04m；统一配细香槟金铆钉！）
    const fineGateRivetGeo = tracker.geo(new THREE.SphereGeometry(0.021, 6, 5));
    [0.065, 0.36, 1.38, 2.96, height + 0.04].forEach((ry, idx) => {
      const isBottomFrame = idx === 0 || idx === 1;
      const hRail = idx === 0 ? 0.09 : (idx === 4 ? 0.09 : 0.075);
      const rail = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(width, hRail, isBottomFrame ? 0.092 : 0.085)),
        isBottomFrame ? gateCharcoalIronMat : wroughtIronMat
      );
      rail.position.set(cx, ry, 0);
      pivot.add(rail);
      const rivetCount = isBottomFrame ? 8 : 4;
      for (let rv = 1; rv <= rivetCount; rv++) {
        const rx = dir * (width * (rv / (rivetCount + 1)));
        const rivetF = new THREE.Mesh(isBottomFrame ? fineGateRivetGeo : gateRivetGeo, champagneGoldMat);
        rivetF.position.set(rx, ry, isBottomFrame ? 0.048 : 0.046);
        pivot.add(rivetF);
        if (isBottomFrame) {
          const rivetB = new THREE.Mesh(fineGateRivetGeo, champagneGoldMat);
          rivetB.position.set(rx, ry, -0.048);
          pivot.add(rivetB);
        }
      }
    });
    // R3 P1-1：废除易被火光映成暗红棕纯色平板的实心 kickPlate，左右双扇统一升级为深炭黑锻铁镂空底框栅栏 + 细香槟金铆钉
    const baseSubBarGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.019, 0.295, 6));
    const baseRingGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.015, 6, 14));
    const baseBays = 9;
    for (let bi = 0; bi < baseBays; bi++) {
      const bxMid = dir * (((bi + 0.5) / baseBays) * width);
      const subBar = new THREE.Mesh(baseSubBarGeo, gateCharcoalIronMat);
      subBar.position.set(bxMid, 0.212, 0);
      const ringOrn = new THREE.Mesh(baseRingGeo, gateCharcoalIronMat);
      ringOrn.position.set(bxMid, 0.212, 0);
      const centerStudF = new THREE.Mesh(fineGateRivetGeo, champagneGoldMat);
      centerStudF.position.set(bxMid, 0.212, 0.022);
      const centerStudB = new THREE.Mesh(fineGateRivetGeo, champagneGoldMat);
      centerStudB.position.set(bxMid, 0.212, -0.022);
      pivot.add(subBar, ringOrn, centerStudF, centerStudB);
    }

    // 9 根立杆 + 顶部弧升高度的锻铁鸢尾花矛头（Fleur-de-lis spearheads）
    const barCount = 9;
    for (let i = 1; i < barCount; i++) {
      const t = i / barCount;
      const bx = dir * (t * width);
      const archLift = t * 0.36;
      const barH = height + archLift;
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.028, barH, 6)), wroughtIronMat);
      bar.position.set(bx, barH * 0.5 + 0.04, 0);
      const spearY = barH + 0.14;
      const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.28, 4)), wroughtIronMat);
      tip.position.set(bx, spearY, 0);
      const petalL = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.16, 4)), wroughtIronMat);
      petalL.position.set(bx - 0.055, spearY - 0.08, 0);
      petalL.rotation.z = 0.62;
      const petalR = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.16, 4)), wroughtIronMat);
      petalR.position.set(bx + 0.055, spearY - 0.08, 0);
      petalR.rotation.z = -0.62;
      const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.012, 5, 10)), brassMat);
      neckRing.rotation.x = Math.PI * 0.5;
      neckRing.position.set(bx, spearY - 0.15, 0);
      pivot.add(bar, tip, petalL, petalR, neckRing);
    }

    // 严丝合缝焊接于横梁之间的对称 S 型卷草铁艺
    for (let s = 0; s < 4; s++) {
      const sx = dir * (0.38 + s * 0.72);
      const mirror = s % 2 === 0 ? 1 : -1;
      const scLow = new THREE.Mesh(sScrollLowGeo, wroughtIronMat);
      scLow.position.set(sx, 0.87, 0);
      scLow.scale.x = mirror;
      const scMid = new THREE.Mesh(sScrollMidGeo, wroughtIronMat);
      scMid.position.set(sx, 2.17, 0);
      scMid.scale.x = -mirror;
      const scTop = new THREE.Mesh(sScrollTopGeo, wroughtIronMat);
      scTop.position.set(sx, 3.24, 0);
      scTop.scale.x = mirror;
      pivot.add(scLow, scMid, scTop);
    }
    const crestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.038, 8, 24)), wroughtIronMat);
    crestRing.position.set(cx, 2.18, 0.02);
    const crestFleur = buildFleurDeLisCrest(1.02);
    crestFleur.position.set(cx, 2.18, 0.03);
    pivot.add(crestRing, crestFleur);

    return pivot;
  };

  // 左扇仓促撞开大敞，右扇半掩微晃；枢轴精准咬合石柱内壁铰链座 x = ±2.785，门底精准落低至 y = 0.02（离雪 <= 0.04m）！
  const gateLeafL = buildIronGateLeaf(2.86, 3.48, -1);
  gateLeafL.position.set(-2.785, 0.02, 0);
  gateLeafL.rotation.y = 1.08;
  const gateLeafR = buildIronGateLeaf(2.86, 3.48, 1);
  gateLeafR.position.set(2.785, 0.02, 0);
  gateLeafR.rotation.y = -0.68;
  manorGateGroup.add(gateLeafL, gateLeafR);

  // 门柱顶跨越门洞的宏伟锻铁卷草门额拱顶（Overthrow Arch，焊接连续对称S卷草 + 锻金鸢尾冠饰）
  const overthrowArch = new THREE.Group();
  overthrowArch.position.set(0, 4.18, 0);
  const ovCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-3.0, 0, 0),
    new THREE.Vector3(0, 1.85, 0),
    new THREE.Vector3(3.0, -0.08, 0)
  );
  const ovMain = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ovCurve, 28, 0.065, 8, false)), wroughtIronMat);
  const ovSubCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-2.75, -0.22, 0),
    new THREE.Vector3(0, 1.38, 0),
    new THREE.Vector3(2.75, -0.28, 0)
  );
  const ovSub = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ovSubCurve, 26, 0.04, 6, false)), wroughtIronMat);
  overthrowArch.add(ovMain, ovSub);
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const t = (i + 3.5) / 7;
    const pTop = ovCurve.getPoint(t);
    const pBot = ovSubCurve.getPoint(t);
    const mid = pTop.clone().lerp(pBot, 0.5);
    const side = i < 0 ? -1 : 1;
    const archScrollCurve = new THREE.CatmullRomCurve3([
      pBot,
      new THREE.Vector3(mid.x - side * 0.16, pBot.y + (pTop.y - pBot.y) * 0.32, 0),
      new THREE.Vector3(mid.x + side * 0.16, pBot.y + (pTop.y - pBot.y) * 0.68, 0),
      pTop,
    ]);
    overthrowArch.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(archScrollCurve, 14, 0.022, 6, false)), wroughtIronMat));
  }
  // 门额顶心维斯特利亚锻铁花环与立体锻金鸢尾王冠饰（取代 Sims 八面体）
  const ovCrestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.48, 0.055, 8, 24)), wroughtIronMat);
  ovCrestRing.position.set(0, 1.35, 0);
  const ovInnerFleur = buildFleurDeLisCrest(1.12);
  ovInnerFleur.position.set(0, 1.34, 0);
  const ovCrownGroup = new THREE.Group();
  ovCrownGroup.position.set(0, 1.88, 0);
  const crownCirclet = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.20, 0.12, 12)), brassMat);
  const crownFleurCenter = buildFleurDeLisCrest(0.95);
  crownFleurCenter.position.y = 0.22;
  const crownFleurL = buildFleurDeLisCrest(0.58);
  crownFleurL.position.set(-0.20, 0.16, 0);
  crownFleurL.rotation.z = 0.28;
  const crownFleurR = buildFleurDeLisCrest(0.58);
  crownFleurR.position.set(0.20, 0.16, 0);
  crownFleurR.rotation.z = -0.28;
  ovCrownGroup.add(crownCirclet, crownFleurCenter, crownFleurL, crownFleurR);
  overthrowArch.add(ovCrestRing, ovInnerFleur, ovCrownGroup);
  manorGateGroup.add(overthrowArch);

  // P0-4 #3：跟随地形斜坡的精雕倒角石墙基座 + 卷草三瓣鸢尾锻铁栏杆 + 哥特雕花终端收口石墩（彻底告别素直铁棍与粗糙方墙！）
  const wallSpearPetalGeo = tracker.geo(new THREE.ConeGeometry(0.022, 0.11, 4));
  const wallSpearTipGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.19, 4));
  const wallSpearCollarGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.0085, 5, 10));
  const wallFriezeRingGeo = tracker.geo(new THREE.TorusGeometry(0.072, 0.013, 6, 14));
  const wallPierFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.21, 0.06),
    new THREE.Vector2(0.13, 0.12),
    new THREE.Vector2(0.18, 0.24),
    new THREE.Vector2(0.16, 0.34),
    new THREE.Vector2(0.07, 0.42),
    new THREE.Vector2(0.002, 0.48),
  ], 10));

  const buildEstateWallSpan = (startX, spanLen, damaged = false, capStartPier = false, capEndPier = false) => {
    const wg = new THREE.Group();
    const segCount = Math.max(2, Math.round(spanLen / 1.8));
    const segW = spanLen / segCount;
    const baseWallH = damaged ? 1.04 : 1.36;

    const addEndPier = (lx) => {
      const wx = 2.4 + lx;
      const localGy = sampleGroundY(wx, -7.6) - gateBaseY;
      const pH = baseWallH + 0.55;
      const pierSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 1.25, 0.84)), secretArchMat);
      pierSub.position.set(lx, localGy - 0.58, 0);
      const pierBase = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.80, 0.26, 0.88, 0.028)), gateTrimMat);
      pierBase.position.set(lx, localGy + 0.13, 0);
      const pierMesh = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.68, pH, 0.76, 0.024)), gateStoneMat);
      pierMesh.position.set(lx, localGy + pH * 0.5, 0);
      pierMesh.castShadow = true;
      pierMesh.receiveShadow = true;
      const pierNeck = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.74, 0.10, 0.82, 0.018)), gateTrimMat);
      pierNeck.position.set(lx, localGy + pH - 0.02, 0);
      const pierCap = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.84, 0.16, 0.92, 0.030)), gateTrimMat);
      pierCap.position.set(lx, localGy + pH + 0.09, 0);
      const pierFinial = new THREE.Mesh(wallPierFinialGeo, gateTrimMat);
      pierFinial.position.set(lx, localGy + pH + 0.16, 0);
      pierFinial.castShadow = true;
      const pierSnow = new THREE.Mesh(
        tracker.geo(createBeveledSnowCapGeo(THREE, 0.34, 0.08, lx * 3.1)),
        snowCapMat
      );
      pierSnow.position.set(lx, localGy + pH + 0.18, 0);
      wg.add(pierSub, pierBase, pierMesh, pierNeck, pierCap, pierFinial, pierSnow);
    };
    if (capStartPier) addEndPier(startX);
    if (capEndPier) addEndPier(startX + spanLen);

    for (let s = 0; s < segCount; s++) {
      const segX0 = startX + s * segW;
      const segMidX = segX0 + segW * 0.5;
      const wxMid = 2.4 + segMidX;
      const localGy = sampleGroundY(wxMid, -7.6) - gateBaseY;
      const segH = damaged && s === segCount - 1 ? baseWallH * 0.78 : baseWallH;

      // 深扎地形 1.25m 的连续倒角矮石墙基座 + 正面装饰性凹框线脚 + 斜坡倒角盖顶石
      const wallSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW + 0.08, 1.25, 0.70)), secretArchMat);
      wallSub.position.set(segMidX, localGy - 0.58, 0);
      const wallBody = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, segW + 0.08, segH, 0.66, 0.022)), gateStoneMat);
      wallBody.position.set(segMidX, localGy + segH * 0.5, 0);
      wallBody.castShadow = true;
      wallBody.receiveShadow = true;
      const wallInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW * 0.72, segH * 0.56, 0.04)), secretArchMat);
      wallInset.position.set(segMidX, localGy + segH * 0.52, 0.33);
      const wallCap = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, segW + 0.12, 0.16, 0.82, 0.032)), gateTrimMat);
      wallCap.position.set(segMidX, localGy + segH + 0.06, 0);
      wallCap.receiveShadow = true;
      const wallSnow = new THREE.Mesh(
        tracker.geo(createSnowSkirtGeo(THREE, segMidX * 2.3 + s, segW * 0.48, 0.38, 0.085)),
        snowCapMat
      );
      wallSnow.position.set(segMidX, localGy + segH + 0.15, 0);
      wg.add(wallSub, wallBody, wallInset, wallCap, wallSnow);

      // 精雕锻铁栏杆：底横梁 + 双道上横梁卷草圆环饰带 + 三瓣鸢尾花锻铁矛头（带黄铜颈环）
      const fenceBaseY = localGy + segH + 0.11;
      const fenceH = damaged && s === segCount - 1 ? 0.94 : 1.20;
      const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW + 0.02, 0.052, 0.052)), wroughtIronMat);
      railBot.position.set(segMidX, fenceBaseY + 0.05, 0);
      const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW + 0.02, 0.044, 0.046)), wroughtIronMat);
      railMid.position.set(segMidX, fenceBaseY + fenceH - 0.19, 0);
      const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW + 0.02, 0.056, 0.056)), wroughtIronMat);
      railTop.position.set(segMidX, fenceBaseY + fenceH, 0);
      if (damaged && s === segCount - 1) {
        railTop.rotation.z = -0.07;
        railMid.rotation.z = -0.05;
      }
      wg.add(railBot, railMid, railTop);

      const barCnt = Math.max(4, Math.floor(segW * 2.6));
      for (let i = 0; i < barCnt; i++) {
        const fx = segX0 + ((i + 0.5) / barCnt) * segW;
        const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.019, 0.021, fenceH + 0.08, 6)), wroughtIronMat);
        bar.position.set(fx, fenceBaseY + fenceH * 0.5, 0);
        const spY = fenceBaseY + fenceH + 0.12;
        const sp = new THREE.Mesh(wallSpearTipGeo, wroughtIronMat);
        sp.position.set(fx, spY, 0);
        const pL = new THREE.Mesh(wallSpearPetalGeo, wroughtIronMat);
        pL.position.set(fx - 0.036, spY - 0.055, 0);
        pL.rotation.z = 0.58;
        const pR = new THREE.Mesh(wallSpearPetalGeo, wroughtIronMat);
        pR.position.set(fx + 0.036, spY - 0.055, 0);
        pR.rotation.z = -0.58;
        const neckR = new THREE.Mesh(wallSpearCollarGeo, brassMat);
        neckR.rotation.x = Math.PI * 0.5;
        neckR.position.set(fx, spY - 0.105, 0);
        wg.add(bar, sp, pL, pR, neckR);

        // 相邻竖杆之间焊接锻铁圆环卷草饰带
        if (i < barCnt - 1) {
          const midRingX = segX0 + ((i + 1.0) / barCnt) * segW;
          const fRing = new THREE.Mesh(wallFriezeRingGeo, wroughtIronMat);
          fRing.position.set(midRingX, fenceBaseY + fenceH - 0.095, 0);
          wg.add(fRing);
        }
      }
    }
    manorGateGroup.add(wg);
  };
  buildEstateWallSpan(4.0, 5.4, false, false, true);
  buildEstateWallSpan(9.4, 3.8, true, false, true);
  // 左侧斜坡庄园围墙精准收束于 local x ∈ [-11.8, -6.6]（worldX ∈ [-9.4, -4.2]），两端配完整收口石墩，彻底避开西林踏石与外移雪松！
  buildEstateWallSpan(-11.8, 5.2, true, true, true);

  // 庄园大门与围墙断口处的贴地风化崩裂砌石与伴生碎岩（倒角石块 + 棱角碎岩，彻底告别纯 BoxGeometry 积木块）
  [
    [-4.6, 0.65, 0.84, 0.44, 0.58, 0.14, 0.48, -0.18],
    [13.8, 0.58, 0.90, 0.46, 0.64, 0.12, -0.52, 0.18],
    [14.6, -0.28, 0.70, 0.38, 0.52, -0.16, 0.34, -0.22],
  ].forEach(([bx, bz, sx, sy, sz, rx, ry, rz], ri) => {
    const localGy = sampleGroundY(2.4 + bx, -7.6 + bz) - gateBaseY;
    const blk = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, sx, sy, sz, 0.048)), gateStoneMat);
    blk.position.set(bx, localGy + sy * 0.34, bz);
    blk.rotation.set(rx, ry, rz);
    blk.castShadow = true;
    blk.receiveShadow = true;
    const chip = new THREE.Mesh(
      tracker.geo(createAngularIceCragGeo(THREE, 141 + ri * 17, sx * 0.42, sy * 0.46, sz * 0.42)),
      boulderSnowRockMat
    );
    chip.position.set(bx + (ri % 2 === 0 ? 0.44 : -0.44), localGy + sy * 0.16, bz + 0.24);
    chip.rotation.y = ry + 0.9;
    manorGateGroup.add(blk, chip);
  });

  // 门洞前雪地的微弱暖琥珀火光漫反射晕染层（严控 opacity <= 0.09 绝不过曝糊白）
  const snowFireBounceMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xff6b26,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowFireBounce = new THREE.Sprite(snowFireBounceMat);
  snowFireBounce.position.set(2.4, 0.72, -6.4);
  snowFireBounce.scale.set(11.5, 3.2, 1);
  group.add(snowFireBounce);

  /* --------------------------------------------------------------------------
   * 远景天际线核心奇观：连续起伏雪山脉（零 6 边圆锥！）+ 燃烧公爵府哥特立体建筑立面 + 红染天穹
   * -------------------------------------------------------------------------- */
  const backdropGroup = new THREE.Group();
  group.add(backdropGroup);

  // 连续程序化多峰雪山脊构建器（高细分起伏地形 + 冰蓝/火红冷暖顶点色渐变，彻底消灭 5/6 边圆锥路障！）
  const createAlpineRidgeMesh = ({
    width = 112,
    depth = 20,
    segX = 96,
    segZ = 16,
    baseY = -1.2,
    zPos = -32.5,
    peakScale = 12.5,
    seedOff = 0,
    fireBias = 1.0,
  }) => {
    const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, segX, segZ));
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cValley = new THREE.Color(0x0c1324);
    const cSlope = new THREE.Color(0x1d2b48);
    const cSnowMoon = new THREE.Color(0x88b4e8);
    const cFireGlow = new THREE.Color(0xc93b1a);
    const cTmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const nz = (z + depth * 0.5) / depth; // 0(后) .. 1(前)
      const ridgeEnv = Math.sin(Math.min(1, Math.max(0, nz)) * Math.PI);
      // 正中公爵府视野位置略成优雅鞍部，左右高耸雄伟阿尔卑斯式锯齿峰峦
      const valleyDip = 1.0 - 0.56 * Math.exp(-Math.pow((x - 1.5) / 14.5, 2));
      const h1 = Math.abs(Math.sin(x * 0.085 + seedOff) * 0.62 + Math.cos(x * 0.175 - seedOff * 0.7) * 0.38);
      const h2 = Math.abs(Math.sin(x * 0.31 + z * 0.14 + seedOff * 1.4)) * 0.26;
      const h3 = (Math.cos(x * 0.64 - z * 0.28 + seedOff * 2.1) * 0.5 + 0.5) * 0.11;
      const elev = Math.pow(h1 + h2 + h3, 1.28) * peakScale * ridgeEnv * valleyDip;
      pos.setY(i, elev);

      // 冷暖明暗层次顶点色：山脚深靛黑蓝 → 山腰冷岩 → 雪顶月白冰蓝，朝向中心火海侧映染炽橙绯红
      const hNorm = Math.min(1, elev / (peakScale * 0.92));
      cTmp.copy(cValley).lerp(cSlope, Math.min(1, hNorm * 1.65));
      if (hNorm > 0.45) {
        cTmp.lerp(cSnowMoon, (hNorm - 0.45) * 1.35);
      }
      const fireProximity = Math.exp(-Math.pow((x - 1.5) / 23.0, 2)) * (0.28 + 0.72 * hNorm) * fireBias;
      cTmp.lerp(cFireGlow, Math.min(0.68, fireProximity * 0.72));
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.05,
      flatShading: true,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, baseY, zPos);
    return mesh;
  };

  // 双层连绵雪山脉（远峰高耸宏阔 + 近岭低伏过渡）
  const farAlpineRidge = createAlpineRidgeMesh({
    width: 118, depth: 22, segX: 100, segZ: 16, baseY: -0.8, zPos: -32.8, peakScale: 13.8, seedOff: 0.6, fireBias: 1.0,
  });
  const midAlpineRidge = createAlpineRidgeMesh({
    width: 96, depth: 14, segX: 76, segZ: 12, baseY: -1.4, zPos: -27.5, peakScale: 7.4, seedOff: 2.35, fireBias: 0.85,
  });
  backdropGroup.add(farAlpineRidge, midAlpineRidge);

  // 1. 红染雪夜天穹幕布（定制 GLSL ShaderMaterial）
  const fireSkyMat = createFireSkyShader(THREE, tracker);
  const fireSkyCurved = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(78, 36)), fireSkyMat);
  fireSkyCurved.position.set(1.5, 13.5, -36.5);
  backdropGroup.add(fireSkyCurved);

  // 2. 火光冲天的维斯特利亚公爵府立体哥特建筑群（深凹尖拱窗 + 隅石 + 雕花檐口 + 烧穿坡顶 + 碎裂斜石块）
  const manorGroup = new THREE.Group();
  manorGroup.position.set(1.5, 1.5, -26);

  const manorSilhouetteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161926,
    map: worldTex?.stoneWall?.('dark') || null,
    ...pbrProps(ashlarPbr, { normalScale: 0.72, fallbackNorm: stoneNormFallback }),
    emissive: new THREE.Color(0x4a1208),
    emissiveIntensity: 0.34,
    roughness: 0.84,
    metalness: 0.08,
  }));
  const manorTowerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2334,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.48, fallbackNorm: plasterPbr?.normalMap }),
    emissive: new THREE.Color(0x52150a),
    emissiveIntensity: 0.34,
    roughness: 0.76,
    metalness: 0.10,
  }));
  const manorTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2d3245,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.42, fallbackNorm: marblePbr?.normalMap }),
    emissive: new THREE.Color(0x6b1d0c),
    emissiveIntensity: 0.36,
    roughness: 0.68,
    metalness: 0.12,
  }));
  const manorRecessMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0b0a10,
    roughness: 0.96,
  }));
  const manorFacadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1c1b24,
    map: tex.manorFacadeMap,
    emissiveMap: tex.manorFacadeEmissive,
    emissive: new THREE.Color(0xff7722),
    emissiveIntensity: 1.2,
    roughness: 0.7,
  }));
  const windowFireCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffd280,
    emissive: new THREE.Color(0xff6b1a),
    emissiveIntensity: 1.25,
    roughness: 0.22,
  }));
  const scorchedRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x141a2b,
    map: worldTex?.slateRoof?.('#1d2a44') || null,
    emissive: new THREE.Color(0x3b0f06),
    emissiveIntensity: 0.26,
    roughness: 0.78,
    metalness: 0.16,
  }));

  // 庄园自然起伏覆雪岩石山坡高台（替代呆板圆柱）
  const hillGeo = tracker.geo(new THREE.PlaneGeometry(36, 18, 36, 16));
  hillGeo.rotateX(-Math.PI * 0.5);
  const hPos = hillGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const hx = hPos.getX(i);
    const hz = hPos.getZ(i);
    const radial = Math.hypot(hx / 17.0, hz / 8.8);
    const mound = Math.max(0, 1.0 - radial * radial);
    const crag = Math.sin(hx * 0.45 + hz * 0.55) * 0.42 + Math.cos(hx * 0.95 - hz * 0.7) * 0.22;
    hPos.setY(i, -3.6 + mound * 3.85 + crag * mound);
  }
  hillGeo.computeVertexNormals();
  const manorHill = new THREE.Mesh(hillGeo, cliffRockMat);
  manorGroup.add(manorHill);

  // 辅助函数：公爵府立面深凹立体哥特尖拱窗（外挑石框 + 深凹壁 + 尖拱眉檐 + 锁心石 + 立体Y窗棂 + 灼烧火芯）
  const addGothicRecessedWindow = (parent, x, y, z, w = 1.45, h = 2.65, broken = false) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    // 深凹暗壁与内嵌炽烈火芯（严格分层：背板 0.02 → 火芯 0.08 → 窗棂 0.22 → 外挑石框 0.0..0.48）
    const recessBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.14, h + 0.18, 0.08)), manorRecessMat);
    recessBack.position.z = 0.02;
    const fireCore = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w * 0.9, h * 0.88)), windowFireCoreMat);
    fireCore.position.set(0, -0.02, 0.08);
    // 左右深凹石框壁与外凸附柱
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.24, h + 0.16, 0.48));
    const jL = new THREE.Mesh(jambGeo, manorTrimMat);
    jL.position.set(-w * 0.5 - 0.1, 0, 0.24);
    const jR = new THREE.Mesh(jambGeo, manorTrimMat);
    jR.position.set(w * 0.5 + 0.1, 0, 0.24);
    // 凸出石窗台与雕花托座
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.62, 0.24, 0.56)), manorTrimMat);
    sill.position.set(0, -h * 0.5 - 0.12, 0.28);
    // 哥特双斜弧尖拱眉檐（Pointed Arch Hood-Mould）+ 锁心石
    const archSpan = w * 0.68;
    const archL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(archSpan, 0.22, 0.52)), manorTrimMat);
    archL.position.set(-w * 0.26, h * 0.5 + 0.28, 0.26);
    archL.rotation.z = 0.64;
    const archR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(archSpan, 0.22, 0.52)), manorTrimMat);
    archR.position.set(w * 0.26, h * 0.5 + 0.28, 0.26);
    archR.rotation.z = -0.64;
    const keystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.44, 0.56)), manorTrimMat);
    keystone.position.set(0, h * 0.5 + 0.48, 0.3);
    // 立体哥特石窗棂（悬于火芯前方、石框内部，若被烈火炸裂则部分扭断缺失）
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, broken ? h * 0.62 : h, 0.14)), manorTrimMat);
    mullion.position.set(0, broken ? -h * 0.18 : 0, 0.22);
    if (broken) mullion.rotation.z = 0.12;
    const transom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.96, 0.1, 0.14)), manorTrimMat);
    transom.position.set(0, h * 0.12, 0.22);
    if (broken) transom.rotation.z = -0.18;
    wg.add(recessBack, fireCore, jL, jR, sill, archL, archR, keystone, mullion, transom);
    parent.add(wg);
  };

  // 辅助函数：立面立体交错隅石列（Alternating Ashlar Quoins）
  const addManorQuoins = (parent, x, z, y0, y1, sx, sz) => {
    const step = 0.68;
    const n = Math.floor((y1 - y0) / step);
    for (let i = 0; i < n; i++) {
      const wide = i % 2 === 0;
      const qw = wide ? 0.64 : 0.38;
      const qd = wide ? 0.38 : 0.64;
      const q = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(qw, 0.52, qd)), manorTrimMat);
      q.position.set(x + sx * (0.12 - qw * 0.5), y0 + i * step + 0.28, z + sz * (0.12 - qd * 0.5));
      parent.add(q);
    }
  };

  // (A) 主殿宏阔体量 + 勒脚底座 + 前凸中心礼仪主廊 + 雕花檐口 + 密集托座 + 崩缺雉堞
  const mainPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(15.2, 1.35, 5.2)), cliffRockMat);
  mainPlinth.position.set(0, 0.68, 0);
  const mainKeep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.2, 6.8, 4.6)), manorSilhouetteMat);
  mainKeep.position.set(0, 4.0, 0);
  const mainFacade = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(13.6, 5.9)), manorFacadeMat);
  mainFacade.position.set(0, 3.8, 2.315);
  // 水平层间雕花腰线 + 多层外挑雕花檐口
  const mainBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.8, 0.28, 5.05)), manorTrimMat);
  mainBelt.position.set(0, 3.75, 0);
  const mainCorniceLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(14.8, 0.24, 5.1)), manorTrimMat);
  mainCorniceLower.position.set(0, 7.22, 0);
  const mainCorniceUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(15.4, 0.38, 5.5)), manorTrimMat);
  mainCorniceUpper.position.set(0, 7.52, 0);
  manorGroup.add(mainPlinth, mainKeep, mainFacade, mainBelt, mainCorniceLower, mainCorniceUpper);

  // 密集檐口石托座（Corbel Frieze）与残破哥特雉堞垛口（中段被火炸崩）
  for (let cx = -6.8; cx <= 6.8; cx += 0.85) {
    const corb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.36, 0.4)), manorTrimMat);
    corb.position.set(cx, 7.05, 2.48);
    manorGroup.add(corb);
    // 跳过中段已炸塌的 3 块雉堞，并在边缘做出微倾崩裂感
    if (Math.abs(cx - 0.8) > 1.4 && Math.round((cx + 6.8) / 0.85) % 2 === 0) {
      const merlon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.72, 0.42)), manorTrimMat);
      merlon.position.set(cx, 8.02, 2.45);
      if (Math.abs(cx - 0.8) < 2.4) merlon.rotation.z = cx > 0 ? -0.22 : 0.18;
      manorGroup.add(merlon);
    }
  }

  // 主殿深凹尖拱窗阵列（上下两排，部分窗棂炸断喷火）+ 阶梯扶壁柱 + 四角交错隅石
  [-4.6, -2.2, 0, 2.2, 4.6].forEach((wx, wi) => {
    addGothicRecessedWindow(manorGroup, wx, 5.45, 2.34, 1.38, 2.45, wi === 2 || wi === 3);
    if (wx !== 0) addGothicRecessedWindow(manorGroup, wx, 2.05, 2.34, 1.25, 2.05, wi === 1);
  });
  // 墙面阶梯哥特扶壁柱
  [-6.8, -3.4, 3.4, 6.8].forEach((bx) => {
    const btLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 4.2, 0.9)), manorTrimMat);
    btLow.position.set(bx, 2.1, 2.48);
    const btHigh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 3.1, 0.56)), manorTrimMat);
    btHigh.position.set(bx, 5.65, 2.36);
    manorGroup.add(btLow, btHigh);
  });
  addManorQuoins(manorGroup, -7.1, 2.3, 1.2, 7.1, -1, 1);
  addManorQuoins(manorGroup, 7.1, 2.3, 1.2, 7.1, 1, 1);

  // (B) 真正双坡石板瓦屋顶（东西两段尚存，中段烧穿坍塌裸露焦黑倾斜屋架椽木！）
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.65, 0);
  gableShape.lineTo(2.65, 0);
  gableShape.lineTo(0, 3.65);
  gableShape.closePath();
  const buildRoofSegment = (xStart, segLen) => {
    const rg = tracker.geo(new THREE.ExtrudeGeometry(gableShape, {
      depth: segLen,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 2,
    }));
    rg.rotateY(Math.PI * 0.5);
    rg.translate(xStart, 7.62, 0);
    manorGroup.add(new THREE.Mesh(rg, scorchedRoofMat));
  };
  buildRoofSegment(-7.2, 5.2);
  buildRoofSegment(2.6, 4.6);
  // 中段烧穿缺口处裸露的 6 根焦黑断裂椽木（Rafters）
  for (let r = 0; r < 6; r++) {
    const rx = -1.6 + r * 0.78;
    const rafterL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 3.4, 0.22)), charredWoodMat);
    rafterL.position.set(rx, 9.15, 1.05);
    rafterL.rotation.set(-0.62, 0, (r % 2 === 0 ? 0.14 : -0.18));
    const rafterR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 3.1, 0.22)), charredWoodMat);
    rafterR.position.set(rx + 0.12, 9.0, -1.0);
    rafterR.rotation.set(0.64, 0, (r % 2 === 0 ? -0.12 : 0.2));
    manorGroup.add(rafterL, rafterR);
  }

  // (C) 左右侧翼哥特建筑立面（深凹尖拱窗 + 交错隅石 + 雕花檐口 + 斜坡瓦顶）
  [-9.8, 9.8].forEach((wx, wIdx) => {
    const side = wx < 0 ? -1 : 1;
    const wingPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.0, 1.15, 4.2)), cliffRockMat);
    wingPlinth.position.set(wx, 0.58, 0.2);
    const wing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 5.4, 3.8)), manorSilhouetteMat);
    wing.position.set(wx, 3.25, 0.2);
    const wCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.1, 0.34, 4.35)), manorTrimMat);
    wCornice.position.set(wx, 6.02, 0.2);
    const wBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.9, 0.22, 4.1)), manorTrimMat);
    wBelt.position.set(wx, 3.15, 0.2);
    manorGroup.add(wingPlinth, wing, wCornice, wBelt);

    // 侧翼双坡石板瓦屋顶（右翼半边焦裂歪斜）
    const wRoofShape = new THREE.Shape();
    wRoofShape.moveTo(-2.2, 0);
    wRoofShape.lineTo(2.2, 0);
    wRoofShape.lineTo(0, 2.55);
    wRoofShape.closePath();
    const wRoofGeo = tracker.geo(new THREE.ExtrudeGeometry(wRoofShape, {
      depth: 5.8,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.08,
      bevelSegments: 2,
    }));
    wRoofGeo.rotateY(Math.PI * 0.5);
    const wRoofMesh = new THREE.Mesh(wRoofGeo, scorchedRoofMat);
    wRoofMesh.position.set(wx - 2.9, 6.18, 0.2);
    if (wIdx === 1) wRoofMesh.rotation.z = -0.05;
    manorGroup.add(wRoofMesh);

    // 侧翼深凹尖拱高窗 + 外角交错隅石
    addGothicRecessedWindow(manorGroup, wx - 1.25, 4.42, 2.12, 1.22, 2.15, wIdx === 1);
    addGothicRecessedWindow(manorGroup, wx + 1.25, 4.42, 2.12, 1.22, 2.15, wIdx === 0);
    addGothicRecessedWindow(manorGroup, wx, 1.85, 2.12, 1.32, 1.75, true);
    addManorQuoins(manorGroup, wx + side * 2.8, 2.1, 1.1, 5.8, side, 1);
  });

  // (D) 三座哥特八角高塔（带石腰线、挑檐雉堞回廊、深凹钟楼尖拱窗与歪斜焦黑瓦尖）
  const towerSpecs = [
    { x: 0, h: 12.6, r: 1.55, spireH: 5.6, tilt: 0.04 },
    { x: -6.8, h: 9.6, r: 1.22, spireH: 4.3, tilt: -0.025 },
    { x: 6.8, h: 10.0, r: 1.22, spireH: 4.5, tilt: 0.05 },
  ];
  towerSpecs.forEach((tw) => {
    const tBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tw.r * 0.94, tw.r * 1.1, tw.h, 8)), manorTowerMat);
    tBody.position.set(tw.x, tw.h * 0.5, -0.35);
    const tBelt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tw.r * 1.12, tw.r * 1.12, 0.3, 8)), manorTrimMat);
    tBelt.position.set(tw.x, tw.h * 0.55, -0.35);
    const tGallery = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tw.r * 1.24, tw.r * 0.98, 0.85, 8)), manorTrimMat);
    tGallery.position.set(tw.x, tw.h - 0.15, -0.35);
    const tSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(tw.r * 1.22, tw.spireH, 8)), scorchedRoofMat);
    tSpire.position.set(tw.x, tw.h + tw.spireH * 0.5 + 0.18, -0.35);
    tSpire.rotation.z = tw.tilt;
    manorGroup.add(tBody, tBelt, tGallery, tSpire);
    addGothicRecessedWindow(manorGroup, tw.x, tw.h * 0.72, tw.r * 0.9 - 0.35, tw.r * 0.72, tw.h * 0.24, true);
  });

  // (E) 公爵府外墙脚下崩塌碎裂斜石块、半截断柱与余烬瓦砾群
  [
    [-11.8, 0.45, 2.75, 1.5, 0.85, 1.1, 0.24, 0.42, -0.38],
    [-8.6, 0.35, 2.95, 1.25, 0.72, 0.95, -0.18, -0.55, 0.32],
    [-3.6, 0.4, 3.25, 1.65, 0.78, 1.15, 0.16, 0.28, -0.26],
    [1.4, 0.5, 3.35, 1.8, 0.92, 1.2, -0.28, 0.65, 0.34],
    [4.9, 0.38, 3.1, 1.4, 0.76, 0.98, 0.32, -0.4, -0.28],
    [8.8, 0.42, 2.85, 1.55, 0.82, 1.05, -0.22, 0.35, 0.44],
    [11.6, 0.36, 2.65, 1.35, 0.7, 0.92, 0.26, -0.7, -0.32],
  ].forEach(([rx, ry, rz, sx, sy, sz, ax, ay, az]) => {
    const slab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sx, sy, sz)), manorTrimMat);
    slab.position.set(rx, ry, rz);
    slab.rotation.set(ax, ay, az);
    manorGroup.add(slab);
  });

  // 3. 多道冲天体积烈焰光柱（自定义 GLSL ShaderMaterial）
  const flameMat = createVolumetricFlameShader(THREE, tracker);
  const flameSpecs = [
    [0, 8.8, -1.8, 12.5, 16.5, 0],
    [-4.8, 7.6, -1.2, 8.6, 13.5, 0.25],
    [5.2, 7.9, -1.4, 9.2, 14.2, -0.22],
    [-1.8, 6.8, 1.4, 7.4, 10.6, 0.15],
    [3.1, 6.5, 1.5, 6.8, 9.8, -0.18],
    [8.2, 5.8, -0.4, 6.2, 9.5, 0.1],
    [-9.6, 5.6, 0.4, 5.6, 8.4, -0.15],
  ];
  flameSpecs.forEach(([fx, fy, fz, fw, fh, ry]) => {
    const fl = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fw, fh, 6, 14)), flameMat);
    fl.position.set(fx, fy, fz);
    fl.rotation.y = ry;
    manorGroup.add(fl);
  });

  // 4. 18 团翻滚升腾的炭黑浓烟云团（底部泛红反光）
  const smokePuffs = [];
  for (let i = 0; i < 18; i++) {
    const smMat = tracker.mat(new THREE.SpriteMaterial({
      map: tex.smokePuffMap,
      color: i % 3 === 0 ? 0x5c2b22 : 0x26212a,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(smMat);
    const phase = i / 18;
    const baseX = (rng() - 0.5) * 16;
    sp.position.set(baseX, 6.5 + phase * 18, -2.5 - (i % 4) * 1.1);
    const sc = 7.5 + phase * 11;
    sp.scale.set(sc, sc * 0.72, 1);
    manorGroup.add(sp);
    smokePuffs.push({ sp, mat: smMat, baseX, phase, speed: 0.042 + rng() * 0.025, baseScale: 7 + rng() * 4 });
  }
  // 5. 两道冲天火光体积光束（自燃烧公爵府后方斜刺雪夜天穹，克制叠加防过曝）
  const fireShaftL = H.createVolumetricShaft(tracker, { topR: 3.4, botR: 7.2, height: 28, color: 0xff6b2b, opacity: 0.14 });
  fireShaftL.mesh.position.set(-3.2, 13.5, -2.5);
  fireShaftL.mesh.rotation.set(0.08, 0, -0.22);
  const fireShaftR = H.createVolumetricShaft(tracker, { topR: 3.0, botR: 6.4, height: 26, color: 0xff9a3c, opacity: 0.12 });
  fireShaftR.mesh.position.set(4.6, 13.0, -2.8);
  fireShaftR.mesh.rotation.set(0.06, 0, 0.18);
  manorGroup.add(fireShaftL.mesh, fireShaftR.mesh);
  backdropGroup.add(manorGroup);

  // P1-2：来自远方左翼火海方向的克制暖琥珀边缘补光（轻轻勾勒铁门石柱、锻铁卷草与松冠迎火面轮廓，绝不烤白雪地）
  const manorFireLightFar = new THREE.PointLight(0xff6b2c, 1.65, 64, 1.2);
  manorFireLightFar.position.set(-4.5, 10.5, -17);
  const manorFireRimLight = new THREE.DirectionalLight(0xff8e3c, 0.92);
  manorFireRimLight.position.set(-11.5, 8.2, -22.5);
  const gateFireBounceLight = new THREE.PointLight(0xff7230, 1.25, 18, 1.6);
  gateFireBounceLight.position.set(2.4, 3.4, -10.2);
  group.add(manorFireLightFar, manorFireRimLight, gateFireBounceLight);

  /* --------------------------------------------------------------------------
   * P1-1：粒子去脏去塑料 — 92 颗缩小至 35% 的细小暖橙拉丝余烬火星 + 96 颗纯细柔圆点微雪（零十字大星芒！）
   * -------------------------------------------------------------------------- */
  const EMBER_COUNT = 92;
  const emberGeo = tracker.geo(new THREE.PlaneGeometry(0.115, 0.044));
  const emberMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: tex.emberStreakMap || glowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const emberMesh = new THREE.InstancedMesh(emberGeo, emberMat, EMBER_COUNT);
  emberMesh.frustumCulled = false;
  const emberData = [];
  const tmpDummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const emberPalette = [0xff5a18, 0xff862b, 0xffb347, 0xffd978];
  for (let i = 0; i < EMBER_COUNT; i++) {
    emberData.push({
      x: (rng() - 0.5) * 44,
      y: 0.6 + rng() * 14,
      z: -24 + rng() * 29,
      vx: 1.8 + rng() * 3.4,
      vy: -0.25 + rng() * 1.05,
      vz: 2.0 + rng() * 3.5,
      scale: 0.55 + rng() * 0.95,
      phase: rng() * Math.PI * 2,
      targetShield: i < 48, // 霜盾开启时约半数火星直冲护盾表面激射碰撞
    });
    tmpCol.setHex(emberPalette[i % emberPalette.length]);
    emberMesh.setColorAt(i, tmpCol);
  }
  if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
  group.add(emberMesh);

  // 细柔微圆点飘雪（纯柔和圆点贴图，零十字大星芒、零糊屏白片）
  const SNOW_DOT_COUNT = 96;
  const snowDotGeo = tracker.geo(new THREE.PlaneGeometry(0.068, 0.068));
  const snowDotMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: tex.softSnowDotMap || glowTex,
    color: 0xe6f3ff,
    transparent: true,
    opacity: 0.66,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const snowDotMesh = new THREE.InstancedMesh(snowDotGeo, snowDotMat, SNOW_DOT_COUNT);
  snowDotMesh.frustumCulled = false;
  const snowDotData = [];
  for (let i = 0; i < SNOW_DOT_COUNT; i++) {
    snowDotData.push({
      x: (rng() - 0.5) * 42,
      y: 0.4 + rng() * 12.5,
      z: -15 + rng() * 21,
      vx: -0.9 - rng() * 1.1,
      vy: -0.85 - rng() * 0.75,
      scale: 0.55 + rng() * 0.85,
      phase: rng() * Math.PI * 2,
    });
  }
  group.add(snowDotMesh);

  /* --------------------------------------------------------------------------
   * Pass 4 · 创意化：4 个高完成度微交互实体 & 2 项独创视觉奇观
   * -------------------------------------------------------------------------- */
  // P1-4：所有静态地面提示环默认彻底隐藏（待机零黄环、零悬浮菱形宝石），仅在玩家靠近时平滑浮现
  const proximityMarkers = [];
  function registerProximityMarker(marker, mx, mz, fadeOuter = 2.15, fadeInner = 1.15, maxOpacity = 0.26) {
    if (!marker || !marker.group) return;
    let ringMesh = null;
    marker.group.traverse((ch) => {
      if (!ch || !ch.isMesh) return;
      if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
      } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ringMesh = ch;
        ch.material.uniforms.uOpacity.value = 0;
        ch.visible = false;
      }
    });
    proximityMarkers.push({ marker, ringMesh, mx, mz, fadeOuter, fadeInner, maxOpacity });
  }
  // 将 3 处传送出口地面环纳入近距离渐显（待机距离均 > fadeOuter，零闲置黄环与悬浮宝石）
  for (let i = 0; i < markers.length; i++) {
    const mk = markers[i];
    const p = portals[i];
    const mx = p ? p.x : mk.group.position.x;
    const mz = p ? p.z : mk.group.position.z;
    registerProximityMarker(mk, mx, mz, 3.05, 1.75, 0.28);
  }

  // ==== 【创意亮点 1】回望火光庄园 · 漫天火星与霜盾誓言 (x: 1.8, z: -1.1) ====
  const oathPos = new THREE.Vector3(1.8, 0, -1.1);
  const oathGroup = new THREE.Group();
  oathGroup.position.copy(oathPos);
  group.add(oathGroup);

  // P0-2：彻底消除直径 2.76m 的光滑蓝色塑料大飞盘！替换为被厚雪半埋的自然雪瓷白雕花风化石缘残角（roughness 0.89，绝无光滑同心圆盘！）
  const oathGy = sampleGroundY(1.8, -1.1);
  const oathCarvedStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd0ddec,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.34, useRoughness: false, fallbackNorm: plasterPbr?.normalMap }),
    roughness: 0.89,
    metalness: 0.02,
  }));
  const buriedEdgePieces = [
    { x: -0.58, z: -0.34, rx: 0.52, rz: 0.24, ry: 0.42, s: 11.4 },
    { x: 0.54, z: -0.28, rx: 0.46, rz: 0.22, ry: -0.58, s: 23.7 },
    { x: 0.08, z: 0.44, rx: 0.48, rz: 0.20, ry: 0.14, s: 39.1 },
  ];
  buriedEdgePieces.forEach((ep) => {
    const stoneShard = new THREE.Mesh(
      tracker.geo(createNaturalFlagstoneGeo(THREE, ep.s, ep.rx, ep.rz, 0.072)),
      oathCarvedStoneMat
    );
    stoneShard.position.set(ep.x, oathGy + 0.004, ep.z);
    stoneShard.rotation.y = ep.ry;
    stoneShard.receiveShadow = true;
    oathGroup.add(stoneShard);
  });
  // 厚雪自然半埋掩覆（哑光低起伏置换雪脊，自然过渡融入地面）
  const oathSnowCover = new THREE.Mesh(
    tracker.geo(createSnowSkirtGeo(THREE, 55.2, 1.18, 0.96, 0.085)),
    snowCapMat
  );
  oathSnowCover.position.set(0.04, oathGy - 0.005, -0.04);
  oathSnowCover.receiveShadow = true;
  oathGroup.add(oathSnowCover);

  // 定制 GLSL 蜂窝六角冰晶护盾穹罩
  const shieldShaderMat = createFrostShieldShader(THREE, tracker);
  const shieldDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(3.15, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    shieldShaderMat
  );
  shieldDome.position.y = -0.15;
  shieldDome.visible = false;
  oathGroup.add(shieldDome);

  // 内外双层旋转六芒冰符环 + 地面扩散霜花冰棱阵列
  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const runeOuter = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(2.65, 2.95, 6)), runeRingMat);
  runeOuter.rotation.x = -Math.PI * 0.5;
  runeOuter.position.y = 0.09;
  runeOuter.visible = false;
  const runeInner = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.65, 1.88, 6)), runeRingMat);
  runeInner.rotation.x = -Math.PI * 0.5;
  runeInner.position.y = 0.11;
  runeInner.visible = false;
  const frostPillarGroup = new THREE.Group();
  frostPillarGroup.visible = false;
  const frostSpikeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.90,
    roughness: 0.14,
    transparent: true,
    opacity: 0,
    clearcoat: 1.0,
  }));
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 1.45, 5)), frostSpikeMat);
    spike.position.set(Math.cos(ang) * 2.55, 0.55, Math.sin(ang) * 2.55);
    spike.rotation.set(Math.sin(ang) * 0.35, 0, -Math.cos(ang) * 0.35);
    frostPillarGroup.add(spike);
  }
  const shieldLight = new THREE.PointLight(0x5fd4ff, 0, 16, 1.4);
  shieldLight.position.set(0, 1.9, 0.2);
  oathGroup.add(runeOuter, runeInner, frostPillarGroup, shieldLight);

  // 96 颗冰蓝与炽金交织的护盾撞击柔光火花粒子（InstancedMesh）
  const SPARK_COUNT = 96;
  const sparkGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.10));
  const sparkMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: tex.emberStreakMap || glowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
  sparkMesh.frustumCulled = false;
  const sparks = [];
  for (let i = 0; i < SPARK_COUNT; i++) {
    sparks.push({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.65, size: 1 });
    tmpCol.setHex(i % 2 === 0 ? 0x7dd3fc : 0xffb347);
    sparkMesh.setColorAt(i, tmpCol);
  }
  if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
  oathGroup.add(sparkMesh);

  let sparkCursor = 0;
  let impactSlot = 0;
  function spawnShieldImpact(localX, localY, localZ, nowTime) {
    // 写入 GLSL 护盾 3 通道涟漪（折算至 shieldDome 自身局部坐标系以精准对齐火花）
    const uniformName = impactSlot === 0 ? 'uImpact0' : impactSlot === 1 ? 'uImpact1' : 'uImpact2';
    shieldShaderMat.uniforms[uniformName].value.set(localX, localY - shieldDome.position.y, localZ, nowTime);
    impactSlot = (impactSlot + 1) % 3;
    // 溅射 12 颗冰蓝+炽金双色爆裂火花
    const nx = localX / 3.15;
    const ny = localY / 3.15;
    const nz = localZ / 3.15;
    for (let k = 0; k < 12; k++) {
      const sp = sparks[sparkCursor];
      sparkCursor = (sparkCursor + 1) % SPARK_COUNT;
      sp.x = localX;
      sp.y = localY;
      sp.z = localZ;
      const spd = 2.0 + rng() * 3.8;
      sp.vx = nx * spd + (rng() - 0.5) * 3.4;
      sp.vy = ny * spd + 0.8 + rng() * 2.4;
      sp.vz = nz * spd + (rng() - 0.5) * 3.4;
      sp.maxLife = 0.42 + rng() * 0.45;
      sp.life = sp.maxLife;
      sp.size = 0.7 + rng() * 1.15;
    }
  }

  let shieldStage = 0; // 0: 休眠, 1: 霜纹守护, 2: 冰穹绝誓
  let shieldTimer = 0;
  let shieldOpacity = 0;
  let lastElapsed = 0;

  const oathMarker = H.createFloorMarker(tracker, { color: 0x5fd4ff, radius: 0.72, isPortal: false, opacity: 0 });
  oathMarker.group.position.set(1.8, sampleGroundY(1.8, -1.1) + 0.02, -1.1);
  group.add(oathMarker.group);
  registerProximityMarker(oathMarker, 1.8, -1.1, 3.1, 1.7, 0.26);

  // ==== 【创意亮点 2】雪地提灯与留信木桩 · 扶灯照痕 (x: -9.2, z: -0.9) ====
  const stakeGroup = new THREE.Group();
  const stakeGroundY = sampleGroundY(-9.2, -0.9);
  stakeGroup.position.set(-9.2, stakeGroundY, -0.9);
  group.add(stakeGroup);

  // 精雕八角削棱松木路桩（对照 1.65m 主角校准细度与高度）+ 倒角石靴基座 + 双道锻铁箍 + 镶嵌木铭牌框 + 卷草铁托臂
  const stakeStoneBoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.185, 0.225, 0.22, 8)), gateStoneMat);
  stakeStoneBoot.rotation.y = Math.PI / 8;
  stakeStoneBoot.position.y = 0.09;
  stakeStoneBoot.receiveShadow = true;
  const stakeTrunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.122, 0.155, 1.66, 8)), darkWoodMat);
  stakeTrunk.rotation.y = Math.PI / 8;
  stakeTrunk.position.y = 0.83;
  stakeTrunk.castShadow = true;
  stakeTrunk.receiveShadow = true;
  const stakeCapBevel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.132, 0.10, 8)), darkWoodMat);
  stakeCapBevel.rotation.y = Math.PI / 8;
  stakeCapBevel.position.y = 1.70;
  const stakeIronBandTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.015, 6, 12)), wroughtIronMat);
  stakeIronBandTop.rotation.x = Math.PI * 0.5;
  stakeIronBandTop.position.y = 1.54;
  const stakeIronBandLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.150, 0.014, 6, 12)), wroughtIronMat);
  stakeIronBandLow.rotation.x = Math.PI * 0.5;
  stakeIronBandLow.position.y = 0.42;
  const stakeSnowTop = new THREE.Mesh(
    tracker.geo(createBeveledSnowCapGeo(THREE, 0.155, 0.072, 61.3)),
    snowCapMat
  );
  stakeSnowTop.position.y = 1.74;
  const carveFrame = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.36, 0.62, 0.048, 0.012)), darkWoodMat);
  carveFrame.position.set(0, 1.02, 0.140);
  const carveMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tex.stakeCarveMap,
    emissiveMap: tex.stakeCarveEmissive,
    emissive: new THREE.Color(0xffb84d),
    emissiveIntensity: 0.06,
    roughness: 0.84,
  }));
  const carvePlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.30, 0.54)), carveMat);
  carvePlate.position.set(0, 1.02, 0.168);
  // 侧面锻铁卷曲挂钩（带 S 型优雅卷草斜撑）
  const ironHook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.042, 0.042)), wroughtIronMat);
  ironHook.position.set(0.32, 1.54, 0.02);
  const hookBraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.13, 1.22, 0.02),
    new THREE.Vector3(0.28, 1.34, 0.02),
    new THREE.Vector3(0.35, 1.46, 0.02),
    new THREE.Vector3(0.47, 1.53, 0.02),
  ]);
  const hookBrace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hookBraceCurve, 12, 0.013, 6, false)), wroughtIronMat);
  const hookScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.21, 1.32, 0.02),
    new THREE.Vector3(0.17, 1.41, 0.02),
    new THREE.Vector3(0.24, 1.47, 0.02),
    new THREE.Vector3(0.29, 1.43, 0.02),
  ]);
  const hookScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hookScrollCurve, 10, 0.010, 5, false)), wroughtIronMat);
  const hookTip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.016, 6, 12, Math.PI)), wroughtIronMat);
  hookTip.position.set(0.56, 1.48, 0.02);
  hookTip.rotation.z = Math.PI;
  stakeGroup.add(stakeStoneBoot, stakeTrunk, stakeCapBevel, stakeIronBandTop, stakeIronBandLow, stakeSnowTop, carveFrame, carvePlate, ironHook, hookBrace, hookScroll, hookTip);

  // P0-3：倒地提灯向外侧自然倾倒（rotZ = -1.42），彻底消除灯顶倒插进木桩主干穿模，并加配贴雪接触阴影！
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0.58, 0.135, 0.36);
  lanternPivot.rotation.set(0.16, -0.32, -1.42);
  const stakeLanternGroundSh = H.createContactShadowDecal(tracker, { w: 0.72, d: 0.38, opacity: 0.44, y: 0.012, color: 0x0b152c });
  stakeLanternGroundSh.position.set(0.84, 0.012, 0.42);
  stakeLanternGroundSh.rotation.y = -0.32;
  stakeGroup.add(stakeLanternGroundSh);

  // 1. 车削多层阶梯锻铁底座与防风脚环
  const lBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.162, 0.028),
    new THREE.Vector2(0.132, 0.052),
    new THREE.Vector2(0.142, 0.072),
    new THREE.Vector2(0.115, 0.088),
  ], 6)), wroughtIronMat);
  const lTray = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.014, 6, 6)), wroughtIronMat);
  lTray.rotation.x = Math.PI * 0.5;
  lTray.position.y = 0.088;
  // 2. 六角镂空锻铁护笼框架（6 根斜角外扩锻铁立柱 + 中段横箍 + 顶部六角框环）
  const cageBotR = 0.116;
  const cageTopR = 0.152;
  const cageY0 = 0.088;
  const cageY1 = 0.395;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ribCurve = new THREE.LineCurve3(
      new THREE.Vector3(Math.cos(a) * cageBotR, cageY0, Math.sin(a) * cageBotR),
      new THREE.Vector3(Math.cos(a) * cageTopR, cageY1, Math.sin(a) * cageTopR)
    );
    const rib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 2, 0.011, 5, false)), wroughtIronMat);
    lanternPivot.add(rib);
    // 顶部对角装饰铁铆
    const cornerPin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 6, 5)), brassMat);
    cornerPin.position.set(Math.cos(a) * cageTopR, cageY1, Math.sin(a) * cageTopR);
    lanternPivot.add(cornerPin);
  }
  const cageTopRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(cageTopR, 0.014, 6, 6)), wroughtIronMat);
  cageTopRing.rotation.x = Math.PI * 0.5;
  cageTopRing.position.y = cageY1;
  const cageMidRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry((cageBotR + cageTopR) * 0.5, 0.008, 5, 6)), wroughtIronMat);
  cageMidRing.rotation.x = Math.PI * 0.5;
  cageMidRing.position.y = (cageY0 + cageY1) * 0.5;
  // 3. 清晰半透明水晶玻璃灯罩（通透可见内部灯盏与暖琥珀余烬芯，绝非实心白灰保温杯）
  const lGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4ece0,
    emissive: new THREE.Color(0xff9b32),
    emissiveIntensity: 0.34,
    roughness: 0.16,
    metalness: 0.08,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  }));
  const lGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(cageTopR * 0.88, cageBotR * 0.88, (cageY1 - cageY0) * 0.94, 6)), lGlassMat);
  lGlass.position.y = (cageY0 + cageY1) * 0.5;
  // 4. 内部黄铜油灯盏 + 柔和暖琥珀余烬芯（即使初始倾倒状态也散发微弱温暖余烬，扶正后柔和燃亮）
  const lCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.062, 0.065, 8)), brassMat);
  lCup.position.y = 0.125;
  const lEmberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffd788,
    emissive: new THREE.Color(0xff8c24),
    emissiveIntensity: 0.72,
    roughness: 0.30,
  }));
  const lEmberCoal = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 6)), lEmberMat);
  lEmberCoal.scale.set(1.0, 0.72, 1.0);
  lEmberCoal.position.y = 0.168;
  const lFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffcf66, transparent: true, opacity: 0.42 }));
  const lFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.115, 6)), lFlameMat);
  lFlame.position.y = 0.22;
  // 5. 分层钟形锻铁烟囱灯盖 + 黄铜通风帽 + 锻铁提环
  const lCrown = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.165, 0.035),
    new THREE.Vector2(0.105, 0.095),
    new THREE.Vector2(0.075, 0.145),
    new THREE.Vector2(0.095, 0.165),
    new THREE.Vector2(0.042, 0.205),
    new THREE.Vector2(0.002, 0.22),
  ], 6)), wroughtIronMat);
  lCrown.position.y = cageY1;
  const lVentBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.076, 0.035, 8)), brassMat);
  lVentBand.position.y = cageY1 + 0.13;
  const lRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.013, 6, 14)), wroughtIronMat);
  lRing.position.y = cageY1 + 0.265;
  const lHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffa63d,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const lHalo = new THREE.Sprite(lHaloMat);
  lHalo.position.y = 0.22;
  lHalo.scale.set(1.35, 1.35, 1);
  const lanternLight = new THREE.PointLight(0xffa642, 0.35, 7.5, 1.8);
  lanternLight.position.set(0, 0.24, 0.12);
  lanternPivot.add(lBase, lTray, cageTopRing, cageMidRing, lGlass, lCup, lEmberCoal, lFlame, lCrown, lVentBand, lRing, lHalo, lanternLight);
  stakeGroup.add(lanternPivot);

  // P1-1：压低近景寒雾云团不透明度至 <= 0.10 并退居木桩侧后低位（绝不在木桩正前方糊白块！）
  const stakeMistMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7da4cc,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
  }));
  const stakeMists = [];
  for (let m = 0; m < 3; m++) {
    const sp = new THREE.Sprite(stakeMistMat);
    sp.position.set((m - 1) * 1.15, 0.42 + (m % 2) * 0.18, -0.85 - (m % 2) * 0.35);
    sp.scale.set(2.2, 0.95, 1);
    stakeGroup.add(sp);
    stakeMists.push(sp);
  }

  let lanternLit = false;
  let lanternAnim = 0; // 0 = 倾倒余烬微燃, 1 = 扶正挂钩柔和燃亮
  let lanternReads = 0;

  const stakeMarker = H.createFloorMarker(tracker, { color: 0xffb84d, radius: 0.68, isPortal: false, opacity: 0 });
  stakeMarker.group.position.set(-9.2, sampleGroundY(-9.2, 0.2) + 0.02, 0.2);
  group.add(stakeMarker.group);
  registerProximityMarker(stakeMarker, -9.2, 0.2, 2.8, 1.5, 0.24);

  // ==== 微交互 3：倾覆的厚实包铁马车残轮、崩断车轴、车厢残板与旧皮箱 (x: 7.4, z: -1.4，P0-4 #5 + P1-4) ====
  const wheelGroup = new THREE.Group();
  const wheelGroundY = sampleGroundY(7.4, -1.4);
  wheelGroup.position.set(7.4, wheelGroundY, -1.4);
  group.add(wheelGroup);

  const wheelAssembly = new THREE.Group();
  wheelAssembly.position.set(-0.32, 0.44, -0.06);
  wheelAssembly.rotation.set(0.68, 0.36, 0.42);
  // 厚实双层木辋 + 包铁外箍 + 锻铁铆钉夹板
  const rimWood = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.088, 10, 26, Math.PI * 1.62)), darkWoodMat);
  const rimIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.785, 0.036, 8, 26, Math.PI * 1.62)), wroughtIronMat);
  const rimInnerIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.655, 0.018, 6, 26, Math.PI * 1.62)), wroughtIronMat);
  const wheelHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.155, 0.175, 0.34, 10)), wroughtIronMat);
  wheelHub.rotation.x = Math.PI * 0.5;
  const hubBrassCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.11, 0.38, 10)), brassMat);
  hubBrassCap.rotation.x = Math.PI * 0.5;
  wheelAssembly.add(rimWood, rimIron, rimInnerIron, wheelHub, hubBrassCap);
  for (let s = 0; s < 10; s++) {
    const a = (s / 10) * Math.PI * 2;
    const isSnapped = s === 7 || s === 8;
    const len = isSnapped ? 0.34 : 0.68;
    const spoke = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.026, 0.036, len, 7)),
      isSnapped ? splinterWoodMat : darkWoodMat
    );
    spoke.position.set(Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.5, 0);
    spoke.rotation.z = a - Math.PI * 0.5;
    wheelAssembly.add(spoke);
    if (!isSnapped && s < 7) {
      // 包铁外箍上的锻铁夹片与铜铆钉
      const clamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.12, 0.11)), wroughtIronMat);
      clamp.position.set(Math.cos(a) * 0.74, Math.sin(a) * 0.74, 0);
      clamp.rotation.z = a;
      wheelAssembly.add(clamp);
    }
  }
  // 粗壮崩断车轴（带铁轴套与裂木茬，斜插雪地）
  const brokenAxle = new THREE.Group();
  brokenAxle.position.set(-0.78, 0.24, 0.34);
  brokenAxle.rotation.set(0.18, 0.45, -0.32);
  const axleBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.12, 0.12)), darkWoodMat);
  const axleCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 8)), wroughtIronMat);
  axleCollar.rotation.z = Math.PI * 0.5;
  axleCollar.position.x = 0.52;
  const axleSplinter = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.28, 5)), splinterWoodMat);
  axleSplinter.rotation.z = Math.PI * 0.5;
  axleSplinter.position.x = -0.82;
  brokenAxle.add(axleBeam, axleCollar, axleSplinter);

  // 倾倒的破损马车厢残板（多条分缝漆木拼板 + 断裂浅棕木茬 + 做旧铜包角与铆钉，彻底告别裸 BoxGeometry）
  const carriagePlank = new THREE.Group();
  carriagePlank.position.set(-0.22, 0.09, -0.86);
  carriagePlank.rotation.set(-0.22, 0.32, 0.12);
  const cpSpecs = [
    { len: 1.16, z: -0.22, dy: 0.002, rz: 0.015 },
    { len: 1.04, z: -0.07, dy: -0.003, rz: -0.020 },
    { len: 0.92, z: 0.08,  dy: 0.004, rz: 0.018 },
    { len: 1.08, z: 0.23,  dy: -0.002, rz: -0.012 },
  ];
  cpSpecs.forEach((ps, pi) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.len, 0.044, 0.132)), royalBlueWoodMat);
    slat.position.set(-0.58 + ps.len * 0.5, ps.dy, ps.z);
    slat.rotation.z = ps.rz;
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.026, 0.16 + (pi % 2) * 0.05, 5)), splinterWoodMat);
    tip.rotation.set((pi % 2 === 0 ? 0.18 : -0.14), 0.12 * (pi - 1.5), -Math.PI * 0.5 + ps.rz);
    tip.position.set(-0.58 + ps.len + 0.05, ps.dy, ps.z + (pi % 2 === 0 ? 0.02 : -0.02));
    carriagePlank.add(slat, tip);
  });
  for (const bx of [-0.42, 0.12]) {
    const batten = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.036, 0.58)), darkWoodMat);
    batten.position.set(bx, -0.032, 0.005);
    carriagePlank.add(batten);
  }
  const cpEdgeTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.058, 0.62)), agedBronzeMat);
  cpEdgeTrim.position.set(-0.57, 0.002, 0.005);
  const cpCornerA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.056, 0.055)), agedBronzeMat);
  cpCornerA.position.set(-0.48, 0.003, 0.29);
  const cpCornerB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.056, 0.055)), agedBronzeMat);
  cpCornerB.position.set(-0.48, 0.003, -0.28);
  carriagePlank.add(cpEdgeTrim, cpCornerA, cpCornerB);

  // 滚落的复古贵族旅行皮箱（倒角箱身 + 微弧盖顶 + 双道深棕皮绑带 + 黄铜包角护片 + 锁扣提手，彻底告别纯 BoxGeometry 方块！）
  const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b3f26, roughness: 0.72, metalness: 0.06 }));
  const trunkStrapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2114, roughness: 0.78 }));
  const luggageGroup = new THREE.Group();
  luggageGroup.position.set(1.08, 0.23, 0.42);
  luggageGroup.rotation.set(0.06, -0.52, -0.08);
  const luggageBase = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.86, 0.36, 0.52, 0.028)), trunkMat);
  luggageBase.position.y = -0.04;
  luggageBase.castShadow = true;
  luggageBase.receiveShadow = true;
  const luggageLid = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.88, 0.13, 0.54, 0.032)), trunkMat);
  luggageLid.position.y = 0.175;
  luggageLid.castShadow = true;
  const lidSeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.89, 0.026, 0.55)), brassMat);
  lidSeam.position.y = 0.115;
  luggageGroup.add(luggageBase, luggageLid, lidSeam);
  // 双道环绕皮带 + 正面黄铜搭扣
  for (const sx of [-0.25, 0.25]) {
    const strapLoop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.48, 0.555)), trunkStrapMat);
    strapLoop.position.set(sx, 0.02, 0);
    const strapBuckle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.008, 6, 10)), brassMat);
    strapBuckle.position.set(sx, 0.08, 0.285);
    luggageGroup.add(strapLoop, strapBuckle);
  }
  // 8 枚做旧黄铜护角 + 正面黄铜锁板与提手
  const cornerGuardGeo = tracker.geo(createChamferedBlockGeo(THREE, 0.095, 0.095, 0.095, 0.012));
  for (const cx of [-0.41, 0.41]) {
    for (const cy of [-0.19, 0.20]) {
      for (const cz of [-0.24, 0.24]) {
        const cg = new THREE.Mesh(cornerGuardGeo, brassMat);
        cg.position.set(cx, cy, cz);
        luggageGroup.add(cg);
      }
    }
  }
  const lockPlate = new THREE.Mesh(tracker.geo(createChamferedBlockGeo(THREE, 0.09, 0.095, 0.026, 0.008)), brassMat);
  lockPlate.position.set(0, 0.105, 0.276);
  const handleArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.014, 6, 14, Math.PI)), trunkStrapMat);
  handleArc.position.set(0, 0.24, 0);
  luggageGroup.add(lockPlate, handleArc);
  // 勘查时浮现的冷蓝洞察光环与指向官道的线索光带
  const inspectRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const inspectRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.25, 1.48, 28)), inspectRingMat);
  inspectRing.rotation.x = -Math.PI * 0.5;
  inspectRing.position.set(0.1, 0.06, 0.35);
  const clueTrail = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.8, 0.32)), inspectRingMat);
  clueTrail.rotation.x = -Math.PI * 0.5;
  clueTrail.rotation.z = -0.18;
  clueTrail.position.set(2.5, 0.05, 0.85);
  wheelGroup.add(wheelAssembly, brokenAxle, carriagePlank, luggageGroup, inspectRing, clueTrail);

  let inspectPulse = 0;
  let inspectCount = 0;

  const wheelMarker = H.createFloorMarker(tracker, { color: 0x93c5fd, radius: 0.68, isPortal: false, opacity: 0 });
  wheelMarker.group.position.set(7.4, sampleGroundY(7.4, -0.2) + 0.02, -0.2);
  group.add(wheelMarker.group);
  registerProximityMarker(wheelMarker, 7.4, -0.2, 2.8, 1.5, 0.24);

  // ==== 微交互 4：雪中蓝银缎带 · 拾起家族遗物 (x: 12.6, z: 0.9) ====
  const ribbonGroup = new THREE.Group();
  const ribbonGroundY = sampleGroundY(12.6, 0.9);
  ribbonGroup.position.set(12.6, ribbonGroundY, 0.9);
  group.add(ribbonGroup);

  const snowMound = new THREE.Mesh(
    tracker.geo(createSnowSkirtGeo(THREE, 73.1, 0.72, 0.58, 0.22)),
    snowCapMat
  );
  ribbonGroup.add(snowMound);

  // 多细分微弧曲面缎带条（初始带柔和垂弧贴合雪丘并用于实时顶点风曳飘动动画）
  const ribbonGeo = tracker.geo(new THREE.PlaneGeometry(1.48, 0.24, 18, 3));
  ribbonGeo.translate(0.74, 0, 0);
  {
    const rbPos = ribbonGeo.attributes.position;
    for (let vi = 0; vi < rbPos.count; vi++) {
      const rx = rbPos.getX(vi);
      const ry = rbPos.getY(vi);
      const t = THREE.MathUtils.clamp(rx / 1.48, 0, 1);
      const vNorm = ry / 0.12;
      const archY = Math.sin(t * Math.PI * 0.85) * 0.065 - 0.08 * t * t;
      const curlZ = Math.sin(t * Math.PI * 1.3) * 0.055 + (1.0 - vNorm * vNorm) * 0.015 * t;
      rbPos.setXYZ(vi, rx, ry * (1.0 - 0.16 * t) + archY, curlZ);
    }
    rbPos.needsUpdate = true;
    ribbonGeo.computeVertexNormals();
  }
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tex.ribbonMap,
    emissive: new THREE.Color(0x2563eb),
    emissiveIntensity: 0.36,
    roughness: 0.45,
    metalness: 0.28,
    side: THREE.DoubleSide,
  }));
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.position.set(-0.08, 0.22, 0);
  ribbonMesh.rotation.y = 0.24;
  ribbonGroup.add(ribbonMesh);

  // 拾起后展开绕身收拢的淡蓝光带与永恒雪花微光印记
  const swirlBandMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const swirlBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.78, 0.055, 8, 32)), swirlBandMat);
  swirlBand.rotation.x = Math.PI * 0.42;
  swirlBand.position.y = 0.6;
  const sigilMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const frostSigil = new THREE.Group();
  frostSigil.position.y = 0.06;
  const sigilRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.56, 6)), sigilMat);
  sigilRing.rotation.x = -Math.PI * 0.5;
  frostSigil.add(sigilRing);
  for (let arm = 0; arm < 3; arm++) {
    const bar = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.95, 0.055)), sigilMat);
    bar.rotation.x = -Math.PI * 0.5;
    bar.rotation.z = (arm * Math.PI) / 3;
    frostSigil.add(bar);
  }
  ribbonGroup.add(swirlBand, frostSigil);

  let ribbonCollected = false;
  let ribbonSwirlTimer = 0;

  const ribbonMarker = H.createFloorMarker(tracker, { color: 0x60a5fa, radius: 0.66, isPortal: false, opacity: 0 });
  ribbonMarker.group.position.set(12.6, sampleGroundY(12.6, 1.3) + 0.02, 1.3);
  group.add(ribbonMarker.group);
  registerProximityMarker(ribbonMarker, 12.6, 1.3, 2.65, 1.4, 0.24);

  /* --------------------------------------------------------------------------
   * 微交互注册表（全部坐标均严格位于 walkBounds 内）
   * -------------------------------------------------------------------------- */
  const interactables = [
    {
      id: 'manor_fire_oath',
      label: '回望火光庄园 · 展开霜盾誓言',
      prompt: '按 [E] 回望火光庄园 · 展开冰蓝霜纹护盾',
      x: 1.8,
      z: -1.1,
      radius: 2.6,
      onInteract(api) {
        shieldStage = (shieldStage + 1) % 3;
        if (shieldStage === 1) {
          shieldTimer = 14.0;
          api.playSfx('crystal');
          api.playSfx('fire');
          api.playSfx('wind');
          api.triggerAtmospherePulse({ color: 0x5fd4ff, intensity: 7.2, x: 1.8, y: 3.0, z: -1.1 });
          spawnShieldImpact(0.2, 1.9, -2.5, lastElapsed);
          api.notify(
            '璀璨的冰蓝六芒霜盾迎着漫天火星轰然展开，火星撞碎在冰壁上迸出冰金流萤。希尔维亚望着远方火海轻声立誓：「别回头太久……总有一天，我会把维斯特利亚失去的一切亲手讨回来。」',
            5600
          );
        } else if (shieldStage === 2) {
          shieldTimer = 16.0;
          api.playSfx('crystal');
          api.playSfx('magic');
          api.playSfx('wind');
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 8.6, x: 1.8, y: 3.4, z: -1.1 });
          spawnShieldImpact(-1.2, 2.1, -2.1, lastElapsed);
          spawnShieldImpact(1.3, 1.7, -2.2, lastElapsed);
          api.notify(
            '二重冰穹绝誓共鸣绽放！旋转的双层霜符将滚烫余烬尽数挡在风雪之外。希尔维亚敛去眼角微涩的寒意：「哭泣换不来明天。既然这双手能护住此刻，就一定能护住姐妹们走过北境漫冬。」',
            5600
          );
        } else {
          shieldTimer = 0;
          api.playSfx('wind');
          api.playSfx('chime');
          api.notify(
            '六芒霜盾化作细碎冰尘缓缓收敛，火光映亮她沉静的银发。希尔维亚收回视线：「该动身了，绝不能辜负姐姐断后换来的生机。」',
            4400
          );
        }
      },
    },
    {
      id: 'snow_lantern_stake',
      label: '雪地提灯与留信木桩 · 扶灯照痕',
      prompt: '按 [E] 扶正雪中黑铁提灯 · 照亮木桩留信刻痕',
      x: -9.2,
      z: 0.2,
      radius: 2.3,
      onInteract(api) {
        lanternLit = !lanternLit;
        lanternReads += 1;
        if (lanternLit) {
          api.playSfx('wood');
          api.playSfx('fire');
          api.triggerAtmospherePulse({ color: 0xffb84d, intensity: 5.0, x: -9.2, y: 1.9, z: -0.9 });
          api.notify(
            '你扶正倾倒在雪里的黑铁提灯挂回木桩，暖琥珀火光驱散周遭寒雾，照亮被短剑削平树皮上的发光箭标与急切刻痕——那是贝阿特丽丝留下的暗号：「往北境官道汇合，切勿回头。」',
            5400
          );
        } else {
          api.playSfx('wood');
          api.playSfx('wind');
          api.notify(
            lanternReads > 2
              ? '希尔维亚将灯焰暂时掩息藏入雪影，免得火光引来后方追骑：「暗号已经记牢，往东直行便是北境官道。」'
              : '暖光暂歇，提灯轻轻垂落回木桩旁。雪夜寒风中，你把姐姐留下的暗号深深铭记在心。',
            4200
          );
        }
      },
    },
    {
      id: 'overturned_wheel',
      label: '倾覆车轮与凌乱雪辙 · 勘查逃亡痕迹',
      prompt: '按 [E] 勘查崩断车轮与凌乱逃亡雪辙',
      x: 7.4,
      z: -0.2,
      radius: 2.3,
      onInteract(api) {
        inspectCount += 1;
        inspectPulse = 5.5;
        api.playSfx('step');
        api.playSfx('paper');
        api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: 7.4, y: 1.4, z: -1.0 });
        if (inspectCount % 2 === 1) {
          api.notify(
            '冷蓝洞察微光沿雪辙蔓延——残轮虽崩断在雪沟边，但轻装车马急转后迅速向东疾驰，未留血迹。「家人与仆从应当已在追兵合围前先一步突围了。」',
            5000
          );
        } else {
          api.notify(
            '你在旧皮箱角下拂去积雪，细辨马蹄压痕的新旧与风向：「追骑尚在庄园南侧被火势牵制，至少落后半刻钟。顺着右侧雪道加速北上，还能拉开安全距离。」',
            5000
          );
        }
      },
    },
    {
      id: 'family_ribbon',
      label: '雪中蓝银缎带 · 拾起家族遗物',
      prompt: '按 [E] 拾起雪中维斯特利亚蓝银家族缎带',
      x: 12.6,
      z: 1.3,
      radius: 2.2,
      onInteract(api) {
        ribbonSwirlTimer = 2.8;
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.8, x: 12.6, y: 1.6, z: 0.9 });
        if (!ribbonCollected) {
          ribbonCollected = true;
          api.notify(
            '覆霜的皇家蓝银丝绒缎带化作轻柔光带收进袖中，雪面留下一枚微光雪花印记。希尔维亚指尖轻攥丝绒：「府邸可以化作焦土，可维斯特利亚的名字与羁绊，还握在我们手里。」',
            5400
          );
        } else {
          api.notify(
            '永恒的银蓝雪花印记在夜风与红光间静静旋亮。袖中那截带着旧日暖香的家族缎带，提醒着这场孤旅绝非终点。',
            4500
          );
        }
      },
    },
  ];

  /* --------------------------------------------------------------------------
   * 每帧实时动画与昼夜/天气/冰火对撞动态联动
   * -------------------------------------------------------------------------- */
  const ribbonBasePos = new Float32Array(ribbonGeo.attributes.position.array);

  function update(dt, elapsed, env) {
    lastElapsed = elapsed;
    const wind = env.windStrength || 0.62;
    const nightBoost = 0.55 + (env.nightFactor || 0) * 0.55 + (env.duskFactor || 0) * 0.25;
    const flicker = 0.86 + 0.14 * Math.sin(elapsed * 7.8) * Math.cos(elapsed * 4.3);

    // 1. 仅在玩家接近时平滑显现地面微交互与出口霜环（待机零黄环零浮菱）+ 实时同步希尔维亚双靴接触阴影 Contact AO
    const pX = typeof env.playerX === 'number' ? env.playerX : spawns.default[0];
    const pZ = typeof env.playerZ === 'number' ? env.playerZ : spawns.default[1];
    sylviaContactShadow.position.set(pX, sampleGroundY(pX, pZ) + 0.008, pZ);
    for (let i = 0; i < proximityMarkers.length; i++) {
      const pm = proximityMarkers[i];
      const dist = Math.hypot(pX - pm.mx, pZ - pm.mz);
      if (dist >= pm.fadeOuter) {
        if (pm.ringMesh) {
          pm.ringMesh.visible = false;
          pm.ringMesh.material.uniforms.uOpacity.value = 0;
        }
      } else {
        pm.marker.update(elapsed);
        const fade = THREE.MathUtils.smoothstep(pm.fadeOuter - dist, 0, pm.fadeOuter - pm.fadeInner);
        if (pm.ringMesh) {
          pm.ringMesh.visible = fade > 0.01;
          pm.ringMesh.material.uniforms.uOpacity.value = pm.maxOpacity * fade;
        }
      }
    }

    // 2. 寒松与内层针叶裙摇曳 & 西林哥特柱灯 & 秘道幽蓝门缝 & 右侧风灯摇曳
    for (let i = 0; i < pineTrees.length; i++) pineTrees[i].update(elapsed, env);
    for (let i = 0; i < pineSkirts.length; i++) pineSkirts[i].update(elapsed, env);
    westLantern.update(elapsed, env);

    const secretPulse = 0.72 + 0.28 * Math.sin(elapsed * 2.4);
    secretGlowMat.opacity = Math.min(0.76, 0.50 + 0.20 * secretPulse);
    secretHaloMat.opacity = Math.min(0.32, 0.20 + 0.10 * secretPulse);
    secretLight.intensity = Math.min(1.55, (1.10 + 0.35 * secretPulse) * nightBoost);
    secretMoteMat.opacity = 0.36 + 0.22 * secretPulse;
    for (let m = 0; m < secretMotes.length; m++) {
      const mt = secretMotes[m];
      const p = (mt.phase + elapsed * 0.26) % 1.0;
      mt.sp.position.set(
        0.65 + Math.sin(elapsed * 1.9 + mt.seed) * 0.32 + p * 0.45,
        0.35 + p * 2.6,
        0.52 + p * 1.15
      );
    }

    // P1：微弧曲面麻布飘带行进风波顶点动画（零刚体旋转、锚端稳系木桩）
    const ribbonSpd = 4.6 + wind * 3.4;
    const ribbonAmp = 0.085 + wind * 0.095;
    for (let i = 0; i < roadRibbons.length; i++) {
      const rb = roadRibbons[i];
      const rPos = rb.geo.attributes.position;
      const base = rb.basePos;
      const invLen = 1.0 / rb.len;
      for (let vi = 0; vi < rPos.count; vi++) {
        const bx = base[vi * 3];
        const by = base[vi * 3 + 1];
        const bz = base[vi * 3 + 2];
        const t = Math.max(0, Math.min(1, -bx * invLen));
        const tPow = t * Math.sqrt(t);
        const w1 = Math.sin(elapsed * ribbonSpd - t * 4.8 + rb.phase);
        const w2 = Math.cos(elapsed * (ribbonSpd * 1.48) - t * 8.2 + rb.phase * 1.7);
        const dz = (w1 * ribbonAmp + w2 * ribbonAmp * 0.32) * tPow;
        const dy = Math.cos(elapsed * (ribbonSpd * 0.72) - t * 3.6 + rb.phase) * (0.042 + wind * 0.036) * tPow;
        rPos.setXYZ(vi, bx, by + dy, bz + dz);
      }
      rPos.needsUpdate = true;
      rb.geo.computeVertexNormals();
    }
    if (roadExitGroup.userData.roadLight) {
      const rFl = 0.88 + 0.12 * Math.sin(elapsed * 9.1);
      roadExitGroup.userData.roadLight.intensity = Math.min(1.25, 1.08 * nightBoost * rFl);
      roadExitGroup.userData.roadHalo.material.opacity = Math.min(0.28, 0.22 * nightBoost * rFl);
      roadExitGroup.userData.lampGlassMat.emissiveIntensity = Math.min(0.88, 0.78 * nightBoost * rFl);
    }

    // 3. 远景燃烧公爵府、红染天穹、冲天火焰、大门火海暖琥珀回光与壁灯暖芯控曝（<= 0.90 绝不烧白）
    const fireInt = (0.68 + (env.nightFactor || 0) * 0.42 + (env.duskFactor || 0) * 0.20) * flicker;
    fireSkyMat.uniforms.uTime.value = elapsed;
    fireSkyMat.uniforms.uIntensity.value = Math.min(0.95, fireInt * 0.82);
    fireSkyMat.uniforms.uWind.value = wind;
    flameMat.uniforms.uTime.value = elapsed;
    flameMat.uniforms.uIntensity.value = Math.min(0.98, fireInt * 0.86);
    flameMat.uniforms.uWind.value = wind;
    fireShaftL.setState(0xff6b2b, Math.min(0.15, 0.12 * fireInt), elapsed);
    fireShaftR.setState(0xff9a3c, Math.min(0.13, 0.10 * fireInt), elapsed + 1.4);
    manorFacadeMat.emissiveIntensity = Math.min(1.15, (0.94 + 0.18 * Math.sin(elapsed * 9.4)) * fireInt + (env.lightningFlash || 0) * 0.28);
    windowFireCoreMat.emissiveIntensity = Math.min(1.20, (0.98 + 0.18 * Math.sin(elapsed * 10.6 + 0.8)) * fireInt);
    manorFireLightFar.intensity = Math.min(1.85, (1.45 + 0.28 * Math.sin(elapsed * 5.6)) * fireInt);
    manorFireRimLight.intensity = Math.min(1.08, (0.86 + 0.18 * Math.cos(elapsed * 6.4)) * fireInt);
    gateFireBounceLight.intensity = Math.min(1.42, (1.15 + 0.24 * Math.sin(elapsed * 7.2 + 1.1)) * fireInt);
    snowFireBounceMat.opacity = Math.min(0.10, (0.065 + 0.025 * Math.sin(elapsed * 6.8)) * fireInt);
    moonDirLight.intensity = 0.62 + (env.nightFactor || 0) * 0.36;
    // 锻铁庄园右门扇与两侧暖芯石柱壁灯随雪夜寒风轻晃（壁灯严格控曝 <= 0.90）
    gateLeafR.rotation.y = -0.68 + Math.sin(elapsed * (1.5 + wind * 1.6)) * (0.025 + wind * 0.028);
    for (let i = 0; i < gateLanterns.length; i++) {
      const gl = gateLanterns[i];
      gl.pivot.rotation.z = Math.sin(elapsed * (2.6 + wind * 2.1) + i * 1.8) * (0.06 + wind * 0.06);
      const lf = 0.86 + 0.14 * Math.sin(elapsed * 10.2 + i * 1.9);
      gl.glassMat.emissiveIntensity = Math.min(0.84, 0.74 * nightBoost * lf);
      if (gl.coreMat) gl.coreMat.emissiveIntensity = Math.min(0.90, 0.86 * nightBoost * lf);
      gl.glow.material.opacity = Math.min(0.28, 0.23 * nightBoost * lf);
    }

    for (let i = 0; i < smokePuffs.length; i++) {
      const sm = smokePuffs[i];
      sm.phase = (sm.phase + dt * sm.speed * (0.8 + wind * 0.6)) % 1.0;
      const p = sm.phase;
      sm.sp.position.set(
        sm.baseX + p * (5.5 + wind * 7.5) + Math.sin(elapsed * 0.9 + i) * 1.1,
        5.8 + p * 19.5,
        -2.5 - (i % 4) * 1.1 + p * 2.2
      );
      const sc = sm.baseScale + p * 12.5;
      sm.sp.scale.set(sc, sc * 0.72, 1);
      sm.mat.opacity = Math.sin(p * Math.PI) * 0.44 * (0.75 + (env.nightFactor || 0) * 0.3);
    }

    // 4. 创意亮点 1：霜纹护盾穹罩动画 + 火星撞击判定 + 双色爆裂火花
    if (shieldStage > 0) {
      shieldTimer = Math.max(0, shieldTimer - dt);
      if (shieldTimer <= 0) shieldStage = 0;
    }
    const targetShieldOp = shieldStage === 2 ? 1.0 : shieldStage === 1 ? 0.82 : 0.0;
    shieldOpacity += (targetShieldOp - shieldOpacity) * Math.min(1, dt * 4.2);
    const shieldVis = shieldOpacity > 0.01;
    shieldDome.visible = shieldVis;
    runeOuter.visible = shieldVis;
    runeInner.visible = shieldVis;
    frostPillarGroup.visible = shieldVis;
    shieldShaderMat.uniforms.uTime.value = elapsed;
    shieldShaderMat.uniforms.uOpacity.value = shieldOpacity;
    shieldShaderMat.uniforms.uPower.value = shieldStage === 2 ? 1.65 : 1.0;

    runeRingMat.opacity = shieldOpacity * 0.78;
    runeOuter.rotation.z = elapsed * (shieldStage === 2 ? 0.95 : 0.48);
    runeInner.rotation.z = -elapsed * (shieldStage === 2 ? 1.35 : 0.72);
    frostSpikeMat.opacity = shieldOpacity * 0.82;
    frostPillarGroup.scale.setScalar(0.35 + shieldOpacity * 0.65);
    frostPillarGroup.rotation.y = elapsed * 0.22;
    shieldLight.intensity = Math.min(2.4, shieldOpacity * (shieldStage === 2 ? 2.35 : 1.95));

    // 5. 92 颗细小暖橙拉丝火星随夜风掠过 + 96 颗纯柔和微圆点飘雪（零十字大星芒）
    const shieldActive = shieldOpacity > 0.35;
    for (let i = 0; i < EMBER_COUNT; i++) {
      const e = emberData[i];
      if (shieldActive && e.targetShield) {
        const dx = oathPos.x - e.x;
        const dy = 1.6 + Math.sin(e.phase + elapsed) * 0.9 - e.y;
        const dz = oathPos.z - e.z;
        const dist = Math.hypot(dx, dy, dz) || 1;
        const pull = 7.4;
        e.x += (dx / dist) * pull * dt;
        e.y += (dy / dist) * pull * dt;
        e.z += (dz / dist) * pull * dt;
        if (dist < 3.22) {
          spawnShieldImpact(e.x - oathPos.x, Math.max(0.25, e.y), e.z - oathPos.z, elapsed);
          e.x = 1.5 + (rng() - 0.5) * 20;
          e.y = 2.0 + rng() * 9.5;
          e.z = -23 - rng() * 4;
        }
      } else {
        e.x += (e.vx * (0.65 + wind * 0.95)) * dt + Math.sin(elapsed * 2.2 + e.phase) * 0.55 * dt;
        e.y += (e.vy + Math.sin(elapsed * 1.9 + e.phase) * 0.55) * dt;
        e.z += e.vz * dt;
        if (e.z > 5.5 || e.x > 25 || e.y < -0.4 || e.y > 17.5) {
          e.x = -12 + rng() * 28;
          e.y = 1.5 + rng() * 11.0;
          e.z = -25 + rng() * 6;
        }
      }
      const emberPulse = (0.72 + 0.28 * Math.sin(elapsed * 11.0 + e.phase)) * e.scale;
      const moveVx = e.vx * (0.65 + wind * 0.95);
      const moveVy = e.vy + Math.sin(elapsed * 1.9 + e.phase) * 0.55;
      const streakAngle = Math.atan2(moveVy, moveVx);
      tmpDummy.position.set(e.x, e.y, e.z);
      tmpDummy.rotation.set(0, Math.sin(elapsed * 1.4 + e.phase) * 0.18, streakAngle);
      tmpDummy.scale.set(emberPulse * 1.25, emberPulse * 0.78, 1.0);
      tmpDummy.updateMatrix();
      emberMesh.setMatrixAt(i, tmpDummy.matrix);
    }
    emberMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < SNOW_DOT_COUNT; i++) {
      const sd = snowDotData[i];
      sd.x += (sd.vx * (0.6 + wind * 0.9)) * dt + Math.sin(elapsed * 1.7 + sd.phase) * 0.35 * dt;
      sd.y += sd.vy * dt;
      if (sd.y < 0.05 || sd.x < -22 || sd.x > 22) {
        sd.x = (rng() - 0.38) * 42;
        sd.y = 9.5 + rng() * 4.5;
        sd.z = -15 + rng() * 21;
      }
      const sc = sd.scale * (0.85 + 0.15 * Math.sin(elapsed * 3.1 + sd.phase));
      tmpDummy.position.set(sd.x, sd.y, sd.z);
      tmpDummy.rotation.set(0, 0, 0);
      tmpDummy.scale.setScalar(sc);
      tmpDummy.updateMatrix();
      snowDotMesh.setMatrixAt(i, tmpDummy.matrix);
    }
    snowDotMesh.instanceMatrix.needsUpdate = true;

    // 更新霜盾撞击爆裂柔光火花粒子
    for (let i = 0; i < SPARK_COUNT; i++) {
      const sp = sparks[i];
      if (sp.life > 0) {
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        sp.vy -= 5.8 * dt;
        const frac = Math.max(0, sp.life / sp.maxLife);
        tmpDummy.position.set(sp.x, sp.y, sp.z);
        tmpDummy.rotation.set(0, 0, Math.atan2(sp.vy, sp.vx));
        tmpDummy.scale.set(sp.size * frac * 0.95, sp.size * frac * 0.65, 1.0);
      } else {
        tmpDummy.position.set(0, -30, 0);
        tmpDummy.scale.setScalar(0.001);
      }
      tmpDummy.updateMatrix();
      sparkMesh.setMatrixAt(i, tmpDummy.matrix);
    }
    sparkMesh.instanceMatrix.needsUpdate = true;

    // 6. 创意亮点 2：雪地提灯扶正挂载平滑动画 + 倾倒余烬微亮与扶正暖火（严格控曝 <= 0.88，近雾 <= 0.10）
    const targetLantern = lanternLit ? 1 : 0;
    lanternAnim += (targetLantern - lanternAnim) * Math.min(1, dt * 3.8);
    const ease = lanternAnim * lanternAnim * (3 - 2 * lanternAnim);
    lanternPivot.position.set(
      0.58 + (0.56 - 0.58) * ease,
      0.135 + (0.86 - 0.135) * ease,
      0.36 + (0.02 - 0.36) * ease
    );
    const swing = lanternAnim > 0.5 ? Math.sin(elapsed * 2.6) * (0.05 + wind * 0.08) * ease : 0;
    lanternPivot.rotation.set(
      0.16 * (1 - ease),
      -0.32 * (1 - ease),
      -1.42 * (1 - ease) + swing
    );
    if (stakeLanternGroundSh && stakeLanternGroundSh.material) {
      stakeLanternGroundSh.material.opacity = 0.44 * (1 - ease * 0.72);
    }
    const lFlicker = 0.90 + 0.10 * Math.sin(elapsed * 10.5);
    lGlassMat.emissiveIntensity = Math.min(0.84, (0.30 + ease * 0.52) * lFlicker);
    lEmberMat.emissiveIntensity = Math.min(0.88, (0.64 + ease * 0.24) * lFlicker);
    lFlameMat.opacity = 0.36 + ease * 0.52;
    lFlame.scale.set(0.72 + ease * 0.28, (0.55 + ease * 0.45) * (0.88 + 0.18 * Math.sin(elapsed * 13.5)), 0.72 + ease * 0.28);
    lHaloMat.opacity = Math.min(0.28, (0.11 + ease * 0.16) * lFlicker);
    lanternLight.intensity = Math.min(1.45, (0.32 + ease * 1.10) * lFlicker);
    carveMat.emissiveIntensity = 0.06 + ease * 0.82 * lFlicker;
    // 极轻薄侧后方寒雾在点亮后退散（严控 <= 0.10 绝不糊白块）
    stakeMistMat.opacity = (1 - ease * 0.86) * 0.09;
    for (let m = 0; m < stakeMists.length; m++) {
      stakeMists[m].position.x = (m - 1) * (1.15 + ease * 0.75) + Math.sin(elapsed * 0.7 + m) * 0.22;
    }

    // 7. 车轮残骸冷蓝洞察微光衰减动画
    if (inspectPulse > 0) {
      inspectPulse = Math.max(0, inspectPulse - dt);
      const frac = Math.min(1, inspectPulse / 1.2);
      inspectRingMat.opacity = frac * (0.42 + 0.22 * Math.sin(elapsed * 5.2));
      inspectRing.rotation.z = elapsed * 1.1;
    } else {
      inspectRingMat.opacity = 0;
    }

    // 8. 家族蓝银缎带实时风曳飘动 & 拾起收拢光带/永恒雪花印记
    if (!ribbonCollected) {
      const rPos = ribbonGeo.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        const bx = ribbonBasePos[i * 3];
        const by = ribbonBasePos[i * 3 + 1];
        const bz = ribbonBasePos[i * 3 + 2];
        const t = Math.max(0, bx / 1.48);
        const waveZ = Math.sin(elapsed * (4.4 + wind * 3.5) - bx * 3.2) * 0.20 * t;
        const waveY = Math.cos(elapsed * 3.2 - bx * 2.4) * 0.08 * t;
        rPos.setY(i, by + waveY);
        rPos.setZ(i, bz + waveZ);
      }
      rPos.needsUpdate = true;
      ribbonGeo.computeVertexNormals();
      ribbonMesh.visible = true;
    } else {
      ribbonMesh.visible = false;
      sigilMat.opacity = 0.45 + 0.22 * Math.sin(elapsed * 2.8);
      frostSigil.rotation.y = elapsed * 0.45;
    }
    if (ribbonSwirlTimer > 0) {
      ribbonSwirlTimer = Math.max(0, ribbonSwirlTimer - dt);
      const p = 1 - ribbonSwirlTimer / 2.8;
      swirlBandMat.opacity = Math.sin(p * Math.PI) * 0.85;
      swirlBand.position.y = 0.35 + p * 1.55;
      swirlBand.scale.setScalar(1.25 - p * 0.72);
      swirlBand.rotation.z = elapsed * 4.8;
    } else {
      swirlBandMat.opacity = 0;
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
    npcs: [],
    update,
    dispose,
  };
}
