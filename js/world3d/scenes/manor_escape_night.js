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

  // 7. 西林荒径指向木箭牌高清风化木纹与刻字贴图（P0-6）
  const wsC = makeCanvas(512, 160);
  if (wsC) {
    const wCtx = wsC.getContext('2d');
    const rngWS = makeRng(33107);
    const woodGrad = wCtx.createLinearGradient(0, 0, 0, 160);
    woodGrad.addColorStop(0.0, '#785a3e');
    woodGrad.addColorStop(0.5, '#644830');
    woodGrad.addColorStop(1.0, '#4c3522');
    wCtx.fillStyle = woodGrad;
    wCtx.fillRect(0, 0, 512, 160);
    for (let i = 0; i < 46; i++) {
      const y = rngWS() * 160;
      wCtx.fillStyle = i % 2 === 0 ? 'rgba(38,24,14,0.24)' : 'rgba(186,154,116,0.14)';
      wCtx.fillRect(0, y, 512, 1.8 + rngWS() * 3.2);
    }
    wCtx.strokeStyle = 'rgba(28,18,10,0.65)';
    wCtx.lineWidth = 6;
    wCtx.strokeRect(6, 6, 500, 148);
    wCtx.textAlign = 'center';
    wCtx.textBaseline = 'middle';
    wCtx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", Georgia, serif';
    wCtx.fillStyle = 'rgba(18, 12, 8, 0.85)';
    wCtx.fillText('← 西林引水渠 · 墓园', 250, 66);
    wCtx.fillStyle = '#eef5ff';
    wCtx.fillText('← 西林引水渠 · 墓园', 252, 64);
    wCtx.font = 'bold 17px Georgia, serif';
    wCtx.fillStyle = 'rgba(18, 12, 8, 0.78)';
    wCtx.fillText('WEST AQUEDUCT & GRAVEYARD', 250, 114);
    wCtx.fillStyle = '#d3e4f8';
    wCtx.fillText('WEST AQUEDUCT & GRAVEYARD', 252, 112);
    // 牌面顶端细微霜雪覆边
    const fTop = wCtx.createLinearGradient(0, 0, 0, 30);
    fTop.addColorStop(0, 'rgba(232,244,255,0.72)');
    fTop.addColorStop(1, 'rgba(232,244,255,0)');
    wCtx.fillStyle = fTop;
    wCtx.fillRect(0, 0, 512, 30);
  }
  const westSignMap = wrapTex(wsC, { repeat: false, srgb: true });

  // 8. 维斯特利亚公爵府石雕门柱浮雕家徽盾牌贴图（八芒霜晶纹章 + 鸢尾花枝，P1-1）
  const crC = makeCanvas(256, 256);
  if (crC) {
    const cCtx = crC.getContext('2d');
    const bgG = cCtx.createRadialGradient(128, 120, 18, 128, 128, 126);
    bgG.addColorStop(0.0, '#2a4270');
    bgG.addColorStop(0.7, '#192a4c');
    bgG.addColorStop(1.0, '#0f1b34');
    cCtx.fillStyle = bgG;
    cCtx.fillRect(0, 0, 256, 256);

    // 外圈镀金浮雕滚边
    cCtx.strokeStyle = '#d8b464';
    cCtx.lineWidth = 10;
    cCtx.beginPath();
    cCtx.arc(128, 128, 114, 0, Math.PI * 2);
    cCtx.stroke();
    cCtx.strokeStyle = 'rgba(219,234,254,0.45)';
    cCtx.lineWidth = 3;
    cCtx.beginPath();
    cCtx.arc(128, 128, 98, 0, Math.PI * 2);
    cCtx.stroke();

    // 中央浮雕维斯特利亚八芒冰晶星徽
    cCtx.save();
    cCtx.translate(128, 128);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const major = i % 2 === 0;
      const len = major ? 76 : 48;
      const halfW = major ? 12 : 7;
      cCtx.save();
      cCtx.rotate(a);
      cCtx.beginPath();
      cCtx.moveTo(0, -len);
      cCtx.lineTo(halfW, -14);
      cCtx.lineTo(0, 0);
      cCtx.lineTo(-halfW, -14);
      cCtx.closePath();
      cCtx.fillStyle = major ? '#e2f1ff' : '#93c5fd';
      cCtx.fill();
      cCtx.strokeStyle = '#4f6d9e';
      cCtx.lineWidth = 1.6;
      cCtx.stroke();
      if (major) {
        cCtx.strokeStyle = '#dbeafe';
        cCtx.lineWidth = 3;
        cCtx.beginPath();
        cCtx.moveTo(0, -48);
        cCtx.lineTo(14, -60);
        cCtx.moveTo(0, -48);
        cCtx.lineTo(-14, -60);
        cCtx.stroke();
      }
      cCtx.restore();
    }
    // 中心冰蓝宝石芯与金箍
    cCtx.beginPath();
    cCtx.arc(0, 0, 17, 0, Math.PI * 2);
    cCtx.fillStyle = '#38bdf8';
    cCtx.fill();
    cCtx.strokeStyle = '#e5c16c';
    cCtx.lineWidth = 4;
    cCtx.stroke();
    cCtx.restore();
  }
  const vesteriaCrestMap = wrapTex(crC, { repeat: false, srgb: true });

  // 9. 柔和拉丝炽热余烬火星贴图（热白金芯 → 炽橙红拖尾 → 全向柔羽化，彻底消除方形纸屑感，P1-5）
  const emC = makeCanvas(128, 64);
  if (emC) {
    const eCtx = emC.getContext('2d');
    eCtx.clearRect(0, 0, 128, 64);
    // 细长拖尾光晕
    eCtx.save();
    eCtx.translate(64, 32);
    eCtx.scale(1.0, 0.36);
    const tailG = eCtx.createRadialGradient(18, 0, 2, 0, 0, 58);
    tailG.addColorStop(0.0, 'rgba(255,250,224,1.0)');
    tailG.addColorStop(0.24, 'rgba(255,184,72,0.88)');
    tailG.addColorStop(0.58, 'rgba(244,82,22,0.42)');
    tailG.addColorStop(1.0, 'rgba(180,28,8,0.0)');
    eCtx.fillStyle = tailG;
    eCtx.beginPath();
    eCtx.arc(0, 0, 58, 0, Math.PI * 2);
    eCtx.fill();
    eCtx.restore();
    // 高亮火芯针点
    const coreG = eCtx.createRadialGradient(84, 32, 1, 84, 32, 14);
    coreG.addColorStop(0.0, 'rgba(255,255,245,1.0)');
    coreG.addColorStop(0.45, 'rgba(255,220,128,0.82)');
    coreG.addColorStop(1.0, 'rgba(255,140,40,0.0)');
    eCtx.fillStyle = coreG;
    eCtx.beginPath();
    eCtx.arc(84, 32, 14, 0, Math.PI * 2);
    eCtx.fill();
  }
  const emberStreakMap = wrapTex(emC, { repeat: false, srgb: true });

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
    westSignMap,
    vesteriaCrestMap,
    emberStreakMap,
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
        float alpha = clamp(glow * horizFade * topFade * pulse * 0.88 * uIntensity, 0.0, 0.95);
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
        float alpha = clamp(core * 0.92 * uIntensity, 0.0, 0.96);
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

        // 靠近中景火海大门方向染一丝微弱琥珀暖反光，其余保冷月冰蓝
        float fireBias = exp(-pow((p.x - 1.6) / 13.5, 2.0)) * smoothstep(3.8, -6.5, p.z) * 0.42 * uFirePulse;
        vec3 tint = mix(uMoonColor, uFireColor, clamp(fireBias, 0.0, 0.48));
        vec3 col = mix(tint * 0.72, vec3(0.92, 0.97, 1.0), clamp(glint * 1.4, 0.0, 0.85));

        float alpha = (frostSheen * 0.085 + glint * 0.22) * edgeMask * (0.65 + 0.45 * uNight);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.32));
      }
    `,
  }));
}

/* ============================================================================
 * 有机雕刻几何工具：自然覆雪巨石、自然踏石、贴地风雪坡裙、哥特石雕锻铁灯柱
 * ============================================================================ */
function createOrganicSnowBoulderGeo(THREE, seed, sx, sy, sz) {
  const geo = new THREE.SphereGeometry(1, 20, 14);
  const pos = geo.attributes.position;
  const p1 = seed * 1.73 + 0.4;
  const p2 = seed * 2.91 + 1.1;
  const p3 = seed * 4.17 + 2.3;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const n1 = Math.sin(x * 2.4 + p1) * Math.cos(y * 2.2 + p2) * Math.sin(z * 2.5 + p3);
    const n2 = Math.sin(x * 4.8 - z * 4.1 + p2) * Math.cos(y * 4.4 + p1) * 0.45;
    const n3 = Math.cos((x + y - z) * 6.5 + p3) * 0.16;
    const disp = 1.0 + n1 * 0.20 + n2 * 0.11 + n3 * 0.06;

    x *= disp * sx;
    y *= disp * sy;
    z *= disp * sz;

    // 底部自然平压贴合地面，杜绝倒锥或悬浮感
    if (y < -sy * 0.36) {
      y = -sy * 0.36 + (y + sy * 0.36) * 0.35;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  // 基于真实平滑法线写入逐顶点雪岩自然过渡色（彻底告别球帽拼贴）
  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const cRockDark = new THREE.Color(0x36465f);
  const cRockMid = new THREE.Color(0x526582);
  const cSnow = new THREE.Color(0xddebfa);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ny = norm.getY(i);

    const strata = 0.5 + 0.5 * Math.sin(vy * 4.2 + vx * 1.4 + p1);
    cTmp.copy(cRockDark).lerp(cRockMid, strata * 0.72);

    const snowNoise = Math.sin(vx * 3.1 + vz * 2.7 + p2) * 0.12 + Math.cos(vx * 5.6 - vz * 4.8 + p3) * 0.06;
    const snowMask = THREE.MathUtils.smoothstep(ny + snowNoise, 0.34, 0.72);
    cTmp.lerp(cSnow, snowMask * 0.94);

    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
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
        + Math.sin(ang * 3.0 + seed * 1.7) * 0.085
        + Math.cos(ang * 5.0 - seed * 2.3) * 0.045;
      x *= rx * warp;
      z *= rz * warp;
    }
    if (y > 0) {
      const crown = Math.max(0, 1.0 - r * r) * 0.022;
      const micro = Math.sin(x * 4.2 + z * 3.7 + seed) * 0.006;
      y += crown + micro;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createSnowSkirtGeo(THREE, seed, rx, rz, h = 0.18) {
  const geo = new THREE.PlaneGeometry(rx * 2, rz * 2, 16, 16);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / rx;
    const nz = z / rz;
    const r2 = nx * nx + nz * nz;
    const ang = Math.atan2(nz, nx);
    const asym = 1.0 + 0.16 * Math.sin(ang * 2.0 + seed) + 0.09 * Math.cos(ang * 3.0 - seed * 1.4);
    const mound = Math.max(0, 1.0 - r2 / (asym * asym));
    const py = -0.025 + Math.pow(mound, 1.65) * h;
    pos.setY(i, py);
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

  // 通用 PBR 材质（均经 tracker.mat 追踪）
  const snowTerrainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f0fc,
    map: tex.snowMap,
    roughnessMap: tex.snowRough,
    roughness: 0.78,
    metalness: 0.04,
  }));
  // 平滑寒山玄武岩材质（彻底禁用 cobblePbr 砖缝与 flatShading 折纸块）
  const cliffRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3c4b64,
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.42, fallbackNorm: plasterPbr?.normalMap }),
    roughness: 0.86,
    metalness: 0.06,
    flatShading: false,
  }));
  // 平滑逐顶点覆雪巨石材质（自然雪岩渐变、零球帽）
  const boulderSnowRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.34, fallbackNorm: plasterPbr?.normalMap }),
    roughness: 0.86,
    metalness: 0.04,
    flatShading: false,
  }));
  // 哑光风吹自然积雪材质（绝不使用高光肥皂光泽）
  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3effc,
    roughness: 0.88,
    metalness: 0.02,
  }));
  // 风化雕花青灰石灰岩（供观望石台、自然踏石、界碑方尖柱使用，零砖缝）
  const weatheredLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8799b4,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.44, fallbackNorm: marblePbr?.normalMap }),
    roughness: 0.68,
    metalness: 0.06,
  }));
  // 庄园石雕门柱与柱础：纯净整石 carvedLimestone / carvedMarble（绝不使用 stoneWall 砖缝）
  const gateStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x99adc8,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.48, fallbackNorm: marblePbr?.normalMap }),
    roughness: 0.58,
    metalness: 0.08,
  }));
  const gateTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2d3e8,
    ...(carvedMarbleSuite.map ? { map: carvedMarbleSuite.map } : {}),
    ...pbrProps(carvedMarbleSuite, { normalScale: 0.38, fallbackNorm: marblePbr?.normalMap }),
    roughness: 0.46,
    metalness: 0.10,
  }));
  const secretArchMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x485a76,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...pbrProps(carvedLimestoneSuite, { normalScale: 0.52, fallbackNorm: plasterPbr?.normalMap }),
    roughness: 0.72,
    metalness: 0.08,
  }));
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b281d,
    ...pbrProps(walnutPbr, { normalScale: 0.52 }),
    roughness: 0.84,
  }));
  const charredWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x221916,
    ...pbrProps(walnutPbr, { normalScale: 0.65 }),
    roughness: 0.92,
  }));
  const wroughtIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    ...pbrProps(ironPbr, { normalScale: 0.48 }),
    roughness: 0.38,
    metalness: 0.86,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc99c4a,
    ...pbrProps(ironPbr, { normalScale: 0.25 }),
    roughness: 0.32,
    metalness: 0.86,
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

  // 22 棵错落高精覆雪寒松（补充内层饱满针叶裙摆遮盖裸枝鱼骨，并留出左侧远景燃烧庄园视野缺口）
  const pineTrees = [];
  const pineSkirts = [];
  const pineSpecs = [
    [-21.5, -3.4, 1.25], [-17.8, -5.2, 1.15], [-14.2, -4.4, 1.32],
    [-13.4, -7.6, 1.14], [-15.4, -6.4, 1.12], [-12.2, -5.2, 1.02],
    [-15.6, 4.4, 0.92], [-11.2, 5.1, 0.90], [5.8, 4.7, 0.88],
    [13.8, 4.5, 0.95], [8.8, -5.6, 1.12], [11.6, -4.5, 1.28],
    [14.8, -6.4, 1.16], [17.6, -4.6, 1.3], [21.2, -3.5, 1.24],
    [22.4, -7.2, 1.38], [-19.4, -8.8, 1.35], [10.4, -9.2, 1.1],
    [-13.5, -11.4, 1.48], [-16.2, -12.2, 1.36], [14.2, -11.8, 1.45], [18.8, -11.0, 1.5],
  ];
  pineSpecs.forEach(([tx, tz, sc], idx) => {
    const gy = sampleGroundY(tx, tz);
    const tree = H.createStylizedTree(tracker, { style: 'snowPine', scale: sc, seed: idx + 7 });
    tree.group.position.set(tx, gy - 0.12, tz);

    // P1-5：中近景寒松增补内层蓬松针叶覆雪裙摆，彻底消除裸干鱼骨感
    if (typeof H.createLayeredFoliageCluster === 'function' && tz > -10.5) {
      const lowerSkirt = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: 'snowPine',
        width: 2.55 * sc,
        height: 1.55 * sc,
        depth: 2.15 * sc,
        layers: 6,
        swayAmp: 0.036,
        seed: 910 + idx * 13,
        withShadow: false,
      });
      lowerSkirt.position.set(0, 1.75 * sc, 0.12 * sc);
      const midCore = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: 'snowPine',
        width: 1.92 * sc,
        height: 1.38 * sc,
        depth: 1.68 * sc,
        layers: 5,
        swayAmp: 0.044,
        seed: 1210 + idx * 17,
        withShadow: false,
      });
      midCore.position.set(0, 3.12 * sc, 0.08 * sc);
      tree.group.add(lowerSkirt, midCore);
      pineSkirts.push(lowerSkirt, midCore);
    }

    // 树根哑光贴地风雪环裙
    const rootDrift = new THREE.Mesh(
      tracker.geo(createSnowSkirtGeo(THREE, idx + 3.1, 1.05 * sc, 0.96 * sc, 0.24 * sc)),
      snowCapMat
    );
    rootDrift.position.set(tx, gy - 0.02, tz);
    group.add(tree.group, rootDrift);
    pineTrees.push(tree);
  });

  // P0-3：高细分自然噪声置换覆雪巨石（平滑法线 + 逐顶点雪岩过渡，彻底告别 12 面折纸块与球帽！）
  const rockSpecs = [
    [-16.4, 0.32, -3.4, 1.42, 0.88, 1.12], [-12.2, 0.24, -3.8, 1.12, 0.70, 0.96],
    [-6.2, 0.20, -3.4, 0.96, 0.60, 0.86], [4.6, 0.26, -3.5, 1.24, 0.68, 0.96],
    [9.8, 0.28, -3.4, 1.34, 0.80, 1.06], [15.4, 0.24, -3.2, 1.22, 0.72, 0.94],
    [-13.8, 0.16, 3.6, 0.92, 0.54, 0.82], [3.2, 0.18, 3.8, 0.84, 0.48, 0.76],
    [16.2, 0.20, 3.7, 1.06, 0.58, 0.86],
  ];
  rockSpecs.forEach(([rx, ry, rz, sx, sy, sz], i) => {
    const baseY = sampleGroundY(rx, rz) + ry - 0.14;
    const boulderGeo = tracker.geo(createOrganicSnowBoulderGeo(THREE, i + 11.7, sx, sy, sz));
    const rock = new THREE.Mesh(boulderGeo, boulderSnowRockMat);
    rock.position.set(rx, baseY, rz);
    rock.rotation.y = i * 1.15;
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  });

  // 折断的枯松枝（移出希尔维亚正面视线通道）
  const branchSpecs = [
    [-14.5, 0.08, -1.9, 0.35], [-8.2, 0.08, 2.35, -0.52],
    [5.8, 0.08, 2.25, 0.78], [14.2, 0.08, -1.85, -0.25],
  ];
  branchSpecs.forEach(([bx, by, bz, rot]) => {
    const bGroup = new THREE.Group();
    const main = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.072, 1.45, 7)), darkWoodMat);
    main.rotation.z = Math.PI * 0.48;
    const fork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.042, 0.62, 6)), darkWoodMat);
    fork.position.set(0.28, 0.14, 0.12);
    fork.rotation.set(0.3, 0.2, 0.9);
    bGroup.add(main, fork);
    bGroup.position.set(bx, sampleGroundY(bx, bz) + by, bz);
    bGroup.rotation.y = rot;
    group.add(bGroup);
  });

  // P1-3：观望悬崖边缘的八角斜切哥特石护桩与松弛锈铁链（替代粗糙方块）
  const bollardProfile = [
    new THREE.Vector2(0.002, -0.18),
    new THREE.Vector2(0.21, -0.18),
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
    color: 0x332b28,
    ...pbrProps(ironPbr, { normalScale: 0.55 }),
    roughness: 0.62,
    metalness: 0.74,
  }));
  const eyeRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.012, 6, 12));
  const chainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.009, 5, 10));

  const bollardCoords = [];
  for (let i = 0; i < 4; i++) {
    const px = -0.1 + i * 1.45;
    const pz = -2.95;
    const gy = sampleGroundY(px, pz);
    bollardCoords.push([px, gy, pz]);
    const post = new THREE.Mesh(bollardGeo, gateStoneMat);
    post.position.set(px, gy, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    // 顶部薄覆风雪帽缘
    const pSnow = new THREE.Mesh(
      tracker.geo(createSnowSkirtGeo(THREE, 41 + i * 7, 0.16, 0.16, 0.055)),
      snowCapMat
    );
    pSnow.position.set(px, gy + 0.92, pz);
    group.add(post, pSnow);

    // 侧面挂链锻铁环耳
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
  // 护桩间自然垂挂的松弛锈铁链（中段断裂半垂入雪，强化劫后氛围）
  for (let i = 0; i < 3; i++) {
    const [x0, y0, z0] = bollardCoords[i];
    const [x1, y1, z1] = bollardCoords[i + 1];
    if (i === 1) {
      // 断裂垂入雪地的半截铁链
      const brokenCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x0 + 0.16, y0 + 0.63, z0),
        new THREE.Vector3(x0 + 0.34, y0 + 0.36, z0 + 0.04),
        new THREE.Vector3(x0 + 0.42, y0 + 0.05, z0 + 0.08),
      ]);
      const brokenCore = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(brokenCurve, 12, 0.012, 6, false)), rustedChainMat);
      group.add(brokenCore);
      for (let k = 1; k < 8; k++) {
        const pt = brokenCurve.getPoint(k / 8);
        const lk = new THREE.Mesh(chainLinkGeo, rustedChainMat);
        lk.position.copy(pt);
        lk.rotation.y = k % 2 === 0 ? 0 : Math.PI * 0.5;
        group.add(lk);
      }
      continue;
    }
    const midX = (x0 + x1) * 0.5;
    const sagY = Math.min(y0, y1) + (i === 2 ? 0.34 : 0.42);
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0 + 0.16, y0 + 0.63, z0),
      new THREE.Vector3(x0 + (x1 - x0) * 0.28, sagY + 0.09, z0 + 0.02),
      new THREE.Vector3(midX, sagY, z0 + 0.03),
      new THREE.Vector3(x0 + (x1 - x0) * 0.72, sagY + 0.08, z1 + 0.02),
      new THREE.Vector3(x1 - 0.16, y1 + 0.63, z1),
    ]);
    const chainCore = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(chainCurve, 18, 0.011, 6, false)), rustedChainMat);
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

  // P1-3：三处半埋于哑光霜雪裙中的幽蓝寒冰晶簇（精准错开石护桩底座、柔和晶透质感）
  const crystalPositions = [[-17.2, -1.9, 0.68], [0.58, -2.55, 0.54], [3.62, -2.58, 0.52]];
  crystalPositions.forEach(([cx, cz, sc], idx) => {
    const gy = sampleGroundY(cx, cz);
    const cr = H.createCrystalCluster(tracker, { scale: sc, color: 0x93d5fd, emissive: 0x0369a1 });
    if (cr.mat) {
      cr.mat.opacity = 0.74;
      cr.mat.emissiveIntensity = 0.36;
      cr.mat.roughness = 0.12;
    }
    cr.group.position.set(cx, gy - 0.16 * sc, cz);
    const skirt = new THREE.Mesh(
      tracker.geo(createSnowSkirtGeo(THREE, 83 + idx * 19, 0.85 * sc, 0.78 * sc, 0.22 * sc)),
      snowCapMat
    );
    skirt.position.set(cx, gy - 0.01, cz);
    group.add(cr.group, skirt);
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
  // 首次加载时站于中央偏左雪径，一眼直击远方燃烧公爵府、左侧提灯与右侧雪辙
  spawns.default = [-4.2, 0.8];

  // 出口 1 实体：左侧半山岩崖被厚雪与垂藤半遮的隐秘石暗门（secret）
  const secretDoorGroup = new THREE.Group();
  secretDoorGroup.position.set(-20.4, 0, -0.75);
  secretDoorGroup.rotation.y = Math.PI * 0.42;
  const cliffBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 5.8, 3.4)), cliffRockMat);
  cliffBlock.position.set(0, 2.7, -1.2);
  const cliffSnowTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.8, 0.65, 3.6)), snowCapMat);
  cliffSnowTop.position.set(0, 5.65, -1.15);
  const archFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.34, 8, 18, Math.PI)), secretArchMat);
  archFrame.position.set(0, 2.15, 0.45);
  const jambGeo = tracker.geo(new THREE.BoxGeometry(0.46, 2.3, 0.65));
  const jL = new THREE.Mesh(jambGeo, secretArchMat);
  jL.position.set(-1.38, 1.15, 0.45);
  const jR = jL.clone();
  jR.position.x = 1.38;
  // 半推开的厚重石门扉
  const stoneDoorLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.2, 2.75, 0.28)), secretArchMat);
  stoneDoorLeaf.position.set(-0.28, 1.45, 0.52);
  stoneDoorLeaf.rotation.y = 0.26;
  // 门缝中透出的地下魔晶幽蓝冷光
  const secretGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crackPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.68, 2.65)), secretGlowMat);
  crackPlane.position.set(0.74, 1.42, 0.38);
  const secretHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x5fd4ff,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const secretHalo = new THREE.Sprite(secretHaloMat);
  secretHalo.position.set(0.74, 1.5, 0.72);
  secretHalo.scale.set(3.2, 3.6, 1);
  const secretLight = new THREE.PointLight(0x5fd4ff, 2.6, 10, 1.6);
  secretLight.position.set(0.7, 1.6, 1.1);
  // 门楣垂落覆霜藤蔓
  const vineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a454d, roughness: 0.86 }));
  for (let v = 0; v < 5; v++) {
    const vine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.015, 1.0 + (v % 3) * 0.45, 5)), vineMat);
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
    opacity: 0.75,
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
  secretDoorGroup.add(cliffBlock, cliffSnowTop, archFrame, jL, jR, stoneDoorLeaf, crackPlane, secretHalo, secretLight);
  group.add(secretDoorGroup);

  // 出口 2 实体：中后西林荒径岔口 + 哥特雕花石灰岩路标方尖碑 + 欧式锻铁石柱灯（graveyard_manor）
  const westPathGroup = new THREE.Group();
  westPathGroup.position.set(-1.8, 0, -2.55);

  // P0-3：自然嵌入式平滑青石踏石径（26 细分微弧石板，绝无 7 边华夫饼）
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
      weatheredLimestoneMat
    );
    stepStone.position.set(lx, gy + 0.015, lz);
    stepStone.rotation.y = (s % 2 === 0 ? 0.22 : -0.34);
    stepStone.receiveShadow = true;
    westPathGroup.add(stepStone);
  }

  // P0-6：精致风化哥特雕花石灰岩里程方尖柱（阶梯斜角基座 + 线脚柱身 + 四坡石尖顶 + 锻铁箍木箭牌）
  const waymarkerGroup = new THREE.Group();
  const wmGy = sampleGroundY(-2.95, -2.90);
  waymarkerGroup.position.set(-1.15, wmGy, -0.35);

  const obeliskProfile = [
    new THREE.Vector2(0.002, -0.22),
    new THREE.Vector2(0.46, -0.22),
    new THREE.Vector2(0.46, 0.16),
    new THREE.Vector2(0.41, 0.22),
    new THREE.Vector2(0.37, 0.24),
    new THREE.Vector2(0.36, 0.38),
    new THREE.Vector2(0.30, 0.44),
    new THREE.Vector2(0.26, 0.50),
    new THREE.Vector2(0.22, 1.98),
    new THREE.Vector2(0.28, 2.05),
    new THREE.Vector2(0.29, 2.13),
    new THREE.Vector2(0.23, 2.19),
    new THREE.Vector2(0.14, 2.40),
    new THREE.Vector2(0.03, 2.58),
    new THREE.Vector2(0.002, 2.64),
  ];
  const obeliskGeoRaw = new THREE.LatheGeometry(obeliskProfile, 8);
  obeliskGeoRaw.rotateY(Math.PI / 8);
  const obeliskBody = new THREE.Mesh(tracker.geo(obeliskGeoRaw), weatheredLimestoneMat);
  obeliskBody.castShadow = true;
  obeliskBody.receiveShadow = true;
  waymarkerGroup.add(obeliskBody);

  // 柱身浮雕凹面与檐口雕花箍环
  const obeliskCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.295, 0.275, 0.08, 8)), gateTrimMat);
  obeliskCollar.rotation.y = Math.PI / 8;
  obeliskCollar.position.y = 2.09;
  const obeliskPlaque = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.88, 0.04)), secretArchMat);
  obeliskPlaque.position.set(0, 1.15, 0.22);
  // 尖顶风雪细薄覆边（贴合坡面绝不浮成圆球）
  const obeliskSnowCap = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.26, 0.30, 8)),
    snowCapMat
  );
  obeliskSnowCap.rotation.y = Math.PI / 8;
  obeliskSnowCap.position.set(-0.02, 2.48, 0.02);
  obeliskSnowCap.scale.set(1.04, 0.82, 1.04);
  const obeliskBaseSnow = new THREE.Mesh(
    tracker.geo(createSnowSkirtGeo(THREE, 97.4, 0.68, 0.62, 0.14)),
    snowCapMat
  );
  obeliskBaseSnow.position.y = 0.01;
  waymarkerGroup.add(obeliskCollar, obeliskPlaque, obeliskSnowCap, obeliskBaseSnow);

  // 指向西林引水渠与墓园的削尖橡木箭牌（ExtrudeGeometry 尖尾木板 + 锻铁双箍带 + 清晰路标铭文）
  const signAssembly = new THREE.Group();
  signAssembly.position.set(0.04, 1.72, 0.06);
  signAssembly.rotation.y = -0.26;

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.74, 0.0);
  arrowShape.lineTo(-0.52, 0.155);
  arrowShape.lineTo(0.62, 0.145);
  arrowShape.lineTo(0.66, 0.08);
  arrowShape.lineTo(0.66, -0.08);
  arrowShape.lineTo(0.62, -0.145);
  arrowShape.lineTo(-0.52, -0.155);
  arrowShape.closePath();
  const arrowGeo = tracker.geo(new THREE.ExtrudeGeometry(arrowShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  arrowGeo.translate(0, 0, -0.028);
  const arrowWoodMesh = new THREE.Mesh(arrowGeo, darkWoodMat);
  arrowWoodMesh.position.set(0.32, 0, 0.21);
  arrowWoodMesh.castShadow = true;

  const arrowTextMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tex.westSignMap,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const arrowFaceFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.06, 0.26)), arrowTextMat);
  arrowFaceFront.position.set(0.36, 0, 0.254);
  const arrowFaceBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.06, 0.26)), arrowTextMat);
  arrowFaceBack.position.set(0.36, 0, 0.168);
  arrowFaceBack.rotation.y = Math.PI;

  // 双道锻铁扣箍与铜铆钉（把箭牌牢牢紧固于石柱）
  for (const sy of [-0.075, 0.075]) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.036, 0.48)), wroughtIronMat);
    strap.position.set(0, sy, 0);
    const boltL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 6, 5)), brassMat);
    boltL.position.set(-0.12, sy, 0.255);
    const boltR = boltL.clone();
    boltR.position.x = 0.14;
    signAssembly.add(strap, boltL, boltR);
  }
  signAssembly.add(arrowWoodMesh, arrowFaceFront, arrowFaceBack);
  waymarkerGroup.add(signAssembly);

  // P0-3：欧式哥特石灰岩锻铁庄园石柱灯（彻底取代日式石灯笼 H.createStoneLantern）
  const buildGothicEstatePillarLantern = (colorHex = 0xa5b4fc) => {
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

    // 6 棱镂空锻铁灯笼笼框 + 磨砂幽蓝月光玻璃 + 欧式钟形铁穹顶 + 铜尖顶饰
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
      lg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribCurve, 2, 0.012, 5, false)), wroughtIronMat));
    }
    const topRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rTop, 0.014, 6, 6)), wroughtIronMat);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.rotation.y = Math.PI / 6;
    topRim.position.y = cageBaseY + 0.02 + cageH;
    lg.add(topRim);

    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6f0ff,
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 1.8,
      transparent: true,
      opacity: 0.78,
      roughness: 0.18,
    }));
    const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rTop * 0.88, rBot * 0.86, cageH * 0.92, 6)), glassMat);
    glass.position.y = cageBaseY + 0.02 + cageH * 0.5;
    lg.add(glass);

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

    const light = new THREE.PointLight(colorHex, 2.2, 10, 1.6);
    light.position.set(0, cageBaseY + 0.24, 0.12);
    lg.add(light);

    let haloMat = null;
    if (glowTex) {
      haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: colorHex,
        transparent: true,
        opacity: 0.54,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(0, cageBaseY + 0.24, 0);
      halo.scale.set(2.1, 2.1, 1);
      lg.add(halo);
    }

    return {
      group: lg,
      update(elapsed, env) {
        const nf = (env && typeof env.nightFactor === 'number') ? env.nightFactor : 0.85;
        const df = (env && typeof env.duskFactor === 'number') ? env.duskFactor : 0;
        const boost = 0.55 + nf * 0.55 + df * 0.25;
        const fl = 0.90 + 0.10 * Math.sin(elapsed * 5.2 + 1.1);
        glassMat.emissiveIntensity = 1.75 * boost * fl;
        light.intensity = 2.2 * boost * fl;
        if (haloMat) haloMat.opacity = 0.52 * boost * fl;
      },
    };
  };

  const westLantern = buildGothicEstatePillarLantern(0xa5b4fc);
  westLantern.group.position.set(1.22, sampleGroundY(-0.58, -3.00), -0.45);
  westPathGroup.add(waymarkerGroup, westLantern.group);
  group.add(westPathGroup);

  // 出口 3 实体：右侧远行雪道 + 两盏被风吹斜的木路桩与倔强风灯（road）
  const roadExitGroup = new THREE.Group();
  roadExitGroup.position.set(19.6, 0, 0.45);
  const roadRibbons = [];
  [
    { x: -0.3, z: -1.55, tiltZ: -0.16, h: 2.85, lamp: true },
    { x: 0.35, z: 1.65, tiltZ: -0.22, h: 2.55, lamp: false },
  ].forEach((cfg) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(cfg.x, 0, cfg.z);
    pGrp.rotation.z = cfg.tiltZ;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, cfg.h, 7)), darkWoodMat);
    pole.position.y = cfg.h * 0.5;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.85, 0.08, 0.08)), darkWoodMat);
    arm.position.set(0.32, cfg.h - 0.35, 0);
    pGrp.add(pole, arm);
    // 随狂风猎猎摆动的指引麻布条
    const cloth = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.75, 0.18, 6, 1)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.9, side: THREE.DoubleSide }))
    );
    cloth.position.set(-0.36, cfg.h - 0.58, 0);
    pGrp.add(cloth);
    roadRibbons.push(cloth);
    if (cfg.lamp) {
      const lampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xfff5d6,
        emissive: new THREE.Color(0xfbbf24),
        emissiveIntensity: 2.2,
      }));
      const lCage = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.1, 0.34, 6)), lampGlassMat);
      lCage.position.set(0.62, cfg.h - 0.62, 0);
      const lCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.2, 0.16, 6)), wroughtIronMat);
      lCap.position.set(0.62, cfg.h - 0.4, 0);
      const lLight = new THREE.PointLight(0xfbbf24, 2.8, 12, 1.6);
      lLight.position.set(0.62, cfg.h - 0.62, 0.25);
      const lHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      lHalo.position.set(0.62, cfg.h - 0.62, 0);
      lHalo.scale.set(2.4, 2.4, 1);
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

  // P1-1：连续斜切石灰岩大门门槛石基与坡面雪丘托底（彻底杜绝右侧敞开门扇悬空！）
  const gateThresholdBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.8, 2.1, 2.0)), gateStoneMat);
  gateThresholdBase.position.set(0, -1.04, 0.05);
  gateThresholdBase.receiveShadow = true;
  const gateThresholdStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.2, 0.18, 1.55)), gateTrimMat);
  gateThresholdStep.position.set(0, 0.05, 0.12);
  gateThresholdStep.receiveShadow = true;
  const gateApronGeo = tracker.geo(new THREE.PlaneGeometry(8.6, 3.6, 18, 10));
  gateApronGeo.rotateX(-Math.PI * 0.5);
  const gaPos = gateApronGeo.attributes.position;
  for (let i = 0; i < gaPos.count; i++) {
    const lx = gaPos.getX(i);
    const lz = gaPos.getZ(i) + 1.35; // 覆盖门洞及向南敞开双扇正下方 z ∈ [-0.45 .. +3.15]
    const worldY = sampleGroundY(2.4 + lx, -7.6 + lz);
    const localGroundY = worldY - gateBaseY;
    const tFront = THREE.MathUtils.clamp((lz + 0.45) / 3.4, 0, 1);
    const apronY = THREE.MathUtils.lerp(0.10, localGroundY - 0.04, Math.pow(tFront, 1.15));
    const sideDrop = 1.0 - Math.pow(Math.min(1, Math.abs(lx) / 4.3), 3.0);
    gaPos.setY(i, Math.max(localGroundY - 0.06, apronY * sideDrop + (localGroundY - 0.04) * (1 - sideDrop)));
  }
  gateApronGeo.computeVertexNormals();
  const gateSnowApron = new THREE.Mesh(gateApronGeo, snowCapMat);
  gateSnowApron.position.set(0, 0, 1.35);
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

  // 构建高大 4.4m 哥特石雕门柱（阶梯底座 + 交错隅石 + 实绘霜晶盾纹 + 车削瓮形石顶饰 + 6棱卷草锻铁壁灯）
  const buildCarvedGatePier = (px, sideSign) => {
    const pier = new THREE.Group();
    pier.position.set(px, 0, 0);
    const subFooting = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 2.2, 1.58)), secretArchMat);
    subFooting.position.y = -1.1;
    const baseStep1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.42, 1.48)), gateStoneMat);
    baseStep1.position.y = 0.21;
    const baseStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.34, 1.26)), gateTrimMat);
    baseStep2.position.y = 0.58;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 3.05, 1.04)), gateStoneMat);
    shaft.position.y = 2.22;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pier.add(subFooting, baseStep1, baseStep2, shaft);

    // 门柱四角交错立体隅石（Quoins）
    for (let qi = 0; qi < 6; qi++) {
      const qy = 0.94 + qi * 0.48;
      const wideX = qi % 2 === 0;
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
        const qb = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(wideX ? 0.38 : 0.24, 0.34, wideX ? 0.24 : 0.38)),
          gateTrimMat
        );
        qb.position.set(sx * 0.44, qy, sz * 0.44);
        pier.add(qb);
      });
    }

    // 门柱正面雕石凹框 + 实绘维斯特利亚八芒霜晶家徽圆盾（P1-1）
    const panelFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 1.66, 0.07)), gateTrimMat);
    panelFrame.position.set(0, 2.25, 0.50);
    const panelRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 1.50, 0.09)), secretArchMat);
    panelRecess.position.set(0, 2.25, 0.515);
    const shieldBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.26, 0.08, 24)), gateTrimMat);
    shieldBack.rotation.x = Math.PI * 0.5;
    shieldBack.position.set(0, 2.38, 0.56);
    const shieldMedallion = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.265, 24)), shieldFaceMat);
    shieldMedallion.position.set(0, 2.38, 0.606);
    const shieldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.026, 8, 24)), brassMat);
    shieldRim.position.set(0, 2.38, 0.605);
    pier.add(panelFrame, panelRecess, shieldBack, shieldMedallion, shieldRim);

    // 多层挑出雕花檐口帽石 + 16段车削哥特石雕瓮形顶饰（彻底替代八面体）+ 贴合覆雪
    const neck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.18, 1.18)), gateTrimMat);
    neck.position.y = 3.78;
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 1.42)), gateTrimMat);
    cornice.position.y = 3.98;
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.22, 1.06)), gateStoneMat);
    plinthCap.position.y = 4.20;
    const finialUrn = new THREE.Mesh(urnFinialGeo, gateTrimMat);
    finialUrn.position.y = 4.30;
    finialUrn.castShadow = true;
    const pierSnow = new THREE.Mesh(
      tracker.geo(createSnowSkirtGeo(THREE, 12.4 + px, 0.78, 0.78, 0.14)),
      snowCapMat
    );
    pierSnow.position.y = 4.10;
    pier.add(neck, cornice, plinthCap, finialUrn, pierSnow);

    // P1-1：门柱前侧锻铁卷草壁挂支架 + 6棱镂空锻铁灯笼壁灯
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
    const lampColorHex = sideSign < 0 ? 0xff9b38 : 0x7dd3fc;
    const lampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: sideSign < 0 ? 0xffedd5 : 0xe0f2fe,
      emissive: new THREE.Color(lampColorHex),
      emissiveIntensity: sideSign < 0 ? 2.2 : 1.5,
      roughness: 0.2,
      transparent: true,
      opacity: 0.82,
    }));
    const lBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.155, 0.11, 0.36, 6)), lampGlassMat);
    lBody.position.y = -0.25;
    // 6 根锻铁护笼棱条 + 底座接盘 + 垂坠铜饰 + 钟形顶盖
    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const ribC = new THREE.LineCurve3(
        new THREE.Vector3(Math.cos(a) * 0.118, -0.43, Math.sin(a) * 0.118),
        new THREE.Vector3(Math.cos(a) * 0.168, -0.06, Math.sin(a) * 0.168)
      );
      lampPivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribC, 2, 0.010, 5, false)), wroughtIronMat));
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
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    lGlow.position.y = -0.24;
    lGlow.scale.set(2.1, 2.1, 1);
    lampPivot.add(lBody, lPan, lDrop, lRoof, lGlow);
    pier.add(wallPlate, lBracket, lScroll, lCurl, lampPivot);
    gateLanterns.push({ pivot: lampPivot, glassMat: lampGlassMat, glow: lGlow, isWarm: sideSign < 0 });

    manorGateGroup.add(pier);
  };
  buildCarvedGatePier(-3.4, -1);
  buildCarvedGatePier(3.4, 1);

  // 构建精雕锻铁庄园门扇（厚铁外框 + 9根竖栏 + 鸢尾花立体矛头 + 焊接对称S卷草铁艺 + 锻铜鸢尾家徽）
  const buildIronGateLeaf = (width = 3.05, height = 3.55, hingeSide = -1) => {
    const pivot = new THREE.Group();
    const dir = -hingeSide; // 从铰链指向门中缝的方向 (+1 左扇, -1 右扇)
    const cx = dir * (width * 0.5);

    // 外框立柱与四道横梁
    const stileHinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, height, 0.1)), wroughtIronMat);
    stileHinge.position.set(dir * 0.05, height * 0.5 + 0.12, 0);
    const stileMeet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, height + 0.28, 0.1)), wroughtIronMat);
    stileMeet.position.set(dir * (width - 0.05), height * 0.5 + 0.26, 0);
    pivot.add(stileHinge, stileMeet);

    [0.26, 1.38, 2.96, height + 0.08].forEach((ry, idx) => {
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, idx === 3 ? 0.09 : 0.075, 0.08)), wroughtIronMat);
      rail.position.set(cx, ry, 0);
      pivot.add(rail);
      for (let rv = 1; rv <= 4; rv++) {
        const rivet = new THREE.Mesh(gateRivetGeo, brassMat);
        rivet.position.set(dir * (width * (rv / 5)), ry, 0.045);
        pivot.add(rivet);
      }
    });

    // 9 根立杆 + 顶部弧升高度的锻铁鸢尾花矛头（Fleur-de-lis spearheads）
    const barCount = 9;
    for (let i = 1; i < barCount; i++) {
      const t = i / barCount;
      const bx = dir * (t * width);
      const archLift = t * 0.36; // 靠近门中缝逐渐抬高呈哥特拱势
      const barH = height + archLift;
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.028, barH, 6)), wroughtIronMat);
      bar.position.set(bx, barH * 0.5 + 0.12, 0);
      const spearY = barH + 0.22;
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

    // P1-1：严丝合缝焊接于横梁之间的对称 S 型卷草铁艺（彻底替换悬浮 C 形半环）
    for (let s = 0; s < 4; s++) {
      const sx = dir * (0.38 + s * 0.72);
      const mirror = s % 2 === 0 ? 1 : -1;
      const scLow = new THREE.Mesh(sScrollLowGeo, wroughtIronMat);
      scLow.position.set(sx, 0.82, 0);
      scLow.scale.x = mirror;
      const scMid = new THREE.Mesh(sScrollMidGeo, wroughtIronMat);
      scMid.position.set(sx, 2.17, 0);
      scMid.scale.x = -mirror;
      const scTop = new THREE.Mesh(sScrollTopGeo, wroughtIronMat);
      scTop.position.set(sx, 3.26, 0);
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

  // 左扇仓促撞开大敞，右扇半掩微晃（在 update 中随寒风微微咯吱摆动）
  const gateLeafL = buildIronGateLeaf(2.92, 3.45, -1);
  gateLeafL.position.set(-2.82, 0.10, 0);
  gateLeafL.rotation.y = 1.08;
  const gateLeafR = buildIronGateLeaf(2.92, 3.45, 1);
  gateLeafR.position.set(2.82, 0.10, 0);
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

  // 右侧衔接庄园矮石围墙与锻铁矛头栅栏（x: +4.1 .. +10.4）+ 崩塌缺口碎石块
  const buildEstateWallSpan = (startX, spanLen, damaged = false) => {
    const wg = new THREE.Group();
    wg.position.set(startX + spanLen * 0.5, 0, 0);
    const wallH = damaged ? 1.12 : 1.48;
    const wallBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen, wallH + 1.4, 0.66)), gateStoneMat);
    wallBody.position.y = (wallH - 1.4) * 0.5;
    const wallCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen + 0.1, 0.18, 0.82)), gateTrimMat);
    wallCap.position.y = wallH + 0.06;
    const wallSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen, 0.1, 0.72)), snowCapMat);
    wallSnow.position.y = wallH + 0.18;
    wg.add(wallBody, wallCap, wallSnow);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen, 0.06, 0.06)), wroughtIronMat);
    railTop.position.y = wallH + 1.32;
    if (damaged) railTop.rotation.z = -0.14;
    wg.add(railTop);
    const cnt = Math.max(4, Math.floor(spanLen * 2.1));
    for (let i = 0; i < cnt; i++) {
      const fx = -spanLen * 0.45 + (i / Math.max(1, cnt - 1)) * (spanLen * 0.9);
      if (damaged && i > cnt - 3) continue;
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 1.32, 6)), wroughtIronMat);
      bar.position.set(fx, wallH + 0.72, 0);
      const sp = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.044, 0.18, 4)), wroughtIronMat);
      sp.position.set(fx, wallH + 1.44, 0);
      wg.add(bar, sp);
    }
    manorGateGroup.add(wg);
  };
  buildEstateWallSpan(4.0, 5.4, false);
  buildEstateWallSpan(9.4, 4.2, true);
  // 左侧远段庄园围墙（严格绕开 x = -1.8 的西林荒径出口，起于 local x = -7.8 即 world x = -5.4 以西）
  buildEstateWallSpan(-13.4, 5.4, true);

  // 庄园大门与围墙断口处的倾斜碎裂石块（Shattered Tilted Masonry Blocks）
  [
    [-4.3, 0.25, 0.65, 0.95, 0.56, 0.68, 0.22, 0.48, -0.35],
    [-4.95, 0.18, -0.45, 0.72, 0.44, 0.54, -0.3, -0.2, 0.42],
    [11.4, 0.28, 0.72, 1.15, 0.62, 0.78, 0.18, -0.62, 0.28],
    [12.3, 0.2, -0.32, 0.84, 0.5, 0.64, -0.25, 0.34, -0.46],
    [13.0, 0.16, 0.55, 0.66, 0.42, 0.58, 0.32, 0.85, 0.22],
  ].forEach(([bx, by, bz, sx, sy, sz, rx, ry, rz]) => {
    const blk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sx, sy, sz)), gateStoneMat);
    blk.position.set(bx, by, bz);
    blk.rotation.set(rx, ry, rz);
    blk.castShadow = true;
    blk.receiveShadow = true;
    manorGateGroup.add(blk);
  });

  // 门洞前雪地的红橙火光漫反射晕染层（强化雪夜冰火冷暖层次）
  const snowFireBounceMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xff5a1f,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowFireBounce = new THREE.Sprite(snowFireBounceMat);
  snowFireBounce.position.set(2.4, 0.85, -5.8);
  snowFireBounce.scale.set(16.5, 4.8, 1);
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
    emissiveIntensity: 2.35,
    roughness: 0.7,
  }));
  const windowFireCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffd280,
    emissive: new THREE.Color(0xff6b1a),
    emissiveIntensity: 3.1,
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
  // 5. 两道冲天火光体积光束（自燃烧公爵府后方斜刺雪夜天穹）
  const fireShaftL = H.createVolumetricShaft(tracker, { topR: 3.4, botR: 7.2, height: 28, color: 0xff6b2b, opacity: 0.24 });
  fireShaftL.mesh.position.set(-3.2, 13.5, -2.5);
  fireShaftL.mesh.rotation.set(0.08, 0, -0.22);
  const fireShaftR = H.createVolumetricShaft(tracker, { topR: 3.0, botR: 6.4, height: 26, color: 0xff9a3c, opacity: 0.22 });
  fireShaftR.mesh.position.set(4.6, 13.0, -2.8);
  fireShaftR.mesh.rotation.set(0.06, 0, 0.18);
  manorGroup.add(fireShaftL.mesh, fireShaftR.mesh);
  backdropGroup.add(manorGroup);

  // 赤红远景动态呼吸火光 + 穿透庄园大门的跃动暖红反射补光（与前方冷月光构建极端冰火层次）
  const manorFireLightFar = new THREE.PointLight(0xff521b, 8.2, 72, 1.32);
  manorFireLightFar.position.set(1.5, 11.5, -16);
  const manorFireRimLight = new THREE.DirectionalLight(0xff6b2c, 1.32);
  manorFireRimLight.position.set(2.5, 9.5, -24);
  const gateFireBounceLight = new THREE.PointLight(0xff5b1f, 4.4, 24, 1.55);
  gateFireBounceLight.position.set(2.4, 3.2, -9.8);
  group.add(manorFireLightFar, manorFireRimLight, gateFireBounceLight);

  /* --------------------------------------------------------------------------
   * P1-5：160 颗随夜风横扫全场的柔光炽热火星拖尾余烬（柔边流光片，彻底告别白色方形纸屑）
   * -------------------------------------------------------------------------- */
  const EMBER_COUNT = 160;
  const emberGeo = tracker.geo(new THREE.PlaneGeometry(0.32, 0.13));
  const emberMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: tex.emberStreakMap || glowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const emberMesh = new THREE.InstancedMesh(emberGeo, emberMat, EMBER_COUNT);
  emberMesh.frustumCulled = false;
  const emberData = [];
  const tmpDummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const emberPalette = [0xff4d0a, 0xff7e1f, 0xffb347, 0xffd978];
  for (let i = 0; i < EMBER_COUNT; i++) {
    emberData.push({
      x: (rng() - 0.5) * 44,
      y: 0.6 + rng() * 14,
      z: -24 + rng() * 29,
      vx: 1.8 + rng() * 3.6,
      vy: -0.25 + rng() * 1.1,
      vz: 2.2 + rng() * 3.8,
      scale: 0.55 + rng() * 1.15,
      phase: rng() * Math.PI * 2,
      targetShield: i < 76, // 霜盾开启时约半数火星直冲护盾表面激射碰撞
    });
    tmpCol.setHex(emberPalette[i % emberPalette.length]);
    emberMesh.setColorAt(i, tmpCol);
  }
  if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
  group.add(emberMesh);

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

  // P0-3：高细分（36段）风化雕花石灰岩悬崖观望石板（零砖缝、零6边井盖）+ 外缘柔雪羽化
  const oathSlabProfile = [
    new THREE.Vector2(0.002, -0.08),
    new THREE.Vector2(1.38, -0.08),
    new THREE.Vector2(1.36, 0.03),
    new THREE.Vector2(1.26, 0.085),
    new THREE.Vector2(1.18, 0.10),
    new THREE.Vector2(0.002, 0.105),
  ];
  const oathStone = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(oathSlabProfile, 36)), weatheredLimestoneMat);
  oathStone.position.y = sampleGroundY(1.8, -1.1) - 0.01;
  oathStone.receiveShadow = true;
  const oathCarvedRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.022, 8, 36)), gateTrimMat);
  oathCarvedRing.rotation.x = Math.PI * 0.5;
  oathCarvedRing.position.y = oathStone.position.y + 0.102;
  const oathRimSnow = new THREE.Mesh(
    tracker.geo(createSnowSkirtGeo(THREE, 55.2, 1.74, 1.62, 0.11)),
    snowCapMat
  );
  oathRimSnow.position.y = oathStone.position.y - 0.005;
  oathGroup.add(oathStone, oathCarvedRing, oathRimSnow);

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
  const runeInner = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.65, 1.88, 6)), runeRingMat);
  runeInner.rotation.x = -Math.PI * 0.5;
  runeInner.position.y = 0.11;
  const frostPillarGroup = new THREE.Group();
  const frostSpikeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.1,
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
  oathMarker.group.position.set(1.8, 0.02, -1.1);
  group.add(oathMarker.group);
  registerProximityMarker(oathMarker, 1.8, -1.1, 3.1, 1.7, 0.26);

  // ==== 【创意亮点 2】雪地提灯与留信木桩 · 扶灯照痕 (x: -9.2, z: -0.9) ====
  const stakeGroup = new THREE.Group();
  stakeGroup.position.set(-9.2, 0, -0.9);
  group.add(stakeGroup);

  // 削平树皮的松木桩与刻痕牌面
  const stakeTrunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.23, 1.75, 8)), darkWoodMat);
  stakeTrunk.position.y = 0.86;
  stakeTrunk.castShadow = true;
  const stakeSnowTop = new THREE.Mesh(
    tracker.geo(createSnowSkirtGeo(THREE, 61.3, 0.23, 0.21, 0.075)),
    snowCapMat
  );
  stakeSnowTop.position.y = 1.73;
  const carveMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tex.stakeCarveMap,
    emissiveMap: tex.stakeCarveEmissive,
    emissive: new THREE.Color(0xffb84d),
    emissiveIntensity: 0.04,
    roughness: 0.82,
  }));
  const carvePlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.36, 0.62)), carveMat);
  carvePlate.position.set(0, 1.02, 0.195);
  // 侧面铁艺挂钩
  const ironHook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.05, 0.05)), wroughtIronMat);
  ironHook.position.set(0.34, 1.54, 0.02);
  const hookTip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.07, 0.02, 6, 12, Math.PI)), wroughtIronMat);
  hookTip.position.set(0.58, 1.48, 0.02);
  hookTip.rotation.z = Math.PI;
  stakeGroup.add(stakeTrunk, stakeSnowTop, carvePlate, ironHook, hookTip);

  // 黄铜黑铁提灯（初始倾倒半埋积雪，交互后平滑扶正悬上挂钩并点亮琥珀暖火！）
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0.68, 0.18, 0.32);
  lanternPivot.rotation.set(0.35, 0.4, 1.38);
  const lBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 6)), wroughtIronMat);
  const lGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce6f2,
    emissive: new THREE.Color(0xffae38),
    emissiveIntensity: 0.0,
    roughness: 0.18,
    transparent: true,
    opacity: 0.88,
  }));
  const lGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.11, 0.34, 6)), lGlassMat);
  lGlass.position.y = 0.21;
  const lCrown = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.16, 6)), brassMat);
  lCrown.position.y = 0.45;
  const lRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.08, 0.018, 6, 12)), brassMat);
  lRing.position.y = 0.56;
  const lFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd56b, transparent: true, opacity: 0 }));
  const lFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.15, 6)), lFlameMat);
  lFlame.position.y = 0.2;
  const lHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffb84d,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const lHalo = new THREE.Sprite(lHaloMat);
  lHalo.position.y = 0.22;
  lHalo.scale.set(2.4, 2.4, 1);
  const lanternLight = new THREE.PointLight(0xffb84d, 0, 12.5, 1.5);
  lanternLight.position.set(0, 0.24, 0.15);
  lanternPivot.add(lBase, lGlass, lCrown, lRing, lFlame, lHalo, lanternLight);
  stakeGroup.add(lanternPivot);

  // 提灯周围的寒雾云团（点亮提灯后暖光驱散寒雾）
  const stakeMistMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x8fb4dc,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }));
  const stakeMists = [];
  for (let m = 0; m < 4; m++) {
    const sp = new THREE.Sprite(stakeMistMat);
    sp.position.set((m - 1.5) * 0.9, 0.55 + (m % 2) * 0.35, 0.3 + (m % 2) * 0.45);
    sp.scale.set(3.2, 1.6, 1);
    stakeGroup.add(sp);
    stakeMists.push(sp);
  }

  let lanternLit = false;
  let lanternAnim = 0; // 0 = 倾倒熄灭, 1 = 扶正挂钩燃亮
  let lanternReads = 0;

  const stakeMarker = H.createFloorMarker(tracker, { color: 0xffb84d, radius: 0.68, isPortal: false, opacity: 0 });
  stakeMarker.group.position.set(-9.2, 0.02, 0.2);
  group.add(stakeMarker.group);
  registerProximityMarker(stakeMarker, -9.2, 0.2, 2.8, 1.5, 0.24);

  // ==== 微交互 3：倾覆的半只马车残轮与散落行李箱角 (x: 7.4, z: -1.4) ====
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(7.4, 0, -1.4);
  group.add(wheelGroup);

  const wheelAssembly = new THREE.Group();
  wheelAssembly.position.set(-0.2, 0.42, 0);
  wheelAssembly.rotation.set(0.72, 0.38, 0.45);
  const rimWood = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.075, 8, 22, Math.PI * 1.62)), darkWoodMat);
  const rimIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.032, 6, 22, Math.PI * 1.62)), wroughtIronMat);
  const wheelHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 0.28, 8)), wroughtIronMat);
  wheelHub.rotation.x = Math.PI * 0.5;
  wheelAssembly.add(rimWood, rimIron, wheelHub);
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    const len = (s === 6 || s === 7) ? 0.36 : 0.7;
    const spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, len, 6)), s === 6 ? charredWoodMat : darkWoodMat);
    spoke.position.set(Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.5, 0);
    spoke.rotation.z = a - Math.PI * 0.5;
    wheelAssembly.add(spoke);
  }
  // 滚落的旧皮行李箱与断辕木
  const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3621, roughness: 0.76 }));
  const luggage = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.52, 0.58)), trunkMat);
  luggage.position.set(0.88, 0.24, 0.28);
  luggage.rotation.set(0.18, -0.52, -0.22);
  const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.07, 0.61)), brassMat);
  buckle.position.copy(luggage.position);
  buckle.rotation.copy(luggage.rotation);
  const brokenShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.6, 0.1, 0.12)), charredWoodMat);
  brokenShaft.position.set(-0.65, 0.1, 0.52);
  brokenShaft.rotation.y = 0.42;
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
  inspectRing.position.set(0.1, 0.08, 0.35);
  const clueTrail = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.8, 0.32)), inspectRingMat);
  clueTrail.rotation.x = -Math.PI * 0.5;
  clueTrail.rotation.z = -0.18;
  clueTrail.position.set(2.5, 0.07, 0.85);
  wheelGroup.add(wheelAssembly, luggage, buckle, brokenShaft, inspectRing, clueTrail);

  let inspectPulse = 0;
  let inspectCount = 0;

  const wheelMarker = H.createFloorMarker(tracker, { color: 0x93c5fd, radius: 0.68, isPortal: false, opacity: 0 });
  wheelMarker.group.position.set(7.4, 0.02, -0.2);
  group.add(wheelMarker.group);
  registerProximityMarker(wheelMarker, 7.4, -0.2, 2.8, 1.5, 0.24);

  // ==== 微交互 4：雪中蓝银缎带 · 拾起家族遗物 (x: 12.6, z: 0.9) ====
  const ribbonGroup = new THREE.Group();
  ribbonGroup.position.set(12.6, 0, 0.9);
  group.add(ribbonGroup);

  const snowMound = new THREE.Mesh(
    tracker.geo(createSnowSkirtGeo(THREE, 73.1, 0.72, 0.58, 0.22)),
    snowCapMat
  );
  ribbonGroup.add(snowMound);

  // 多细分缎带条（用于实时顶点风曳飘动动画）
  const ribbonGeo = tracker.geo(new THREE.PlaneGeometry(1.48, 0.24, 18, 2));
  ribbonGeo.translate(0.74, 0, 0);
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tex.ribbonMap,
    emissive: new THREE.Color(0x2563eb),
    emissiveIntensity: 0.36,
    roughness: 0.45,
    metalness: 0.28,
    side: THREE.DoubleSide,
  }));
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.position.set(-0.08, 0.32, 0);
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
  ribbonMarker.group.position.set(12.6, 0.02, 1.3);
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
            '六芒霜盾化作细碎冰尘缓缓收敛，火光映亮她沉静的银发。希尔维亚收回视线：「该动身了，不能让姐姐们在官道上等太久。」',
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

    // 1. 仅在玩家接近时平滑显现地面微交互与出口霜环（待机零黄环零浮菱）
    const pX = typeof env.playerX === 'number' ? env.playerX : spawns.default[0];
    const pZ = typeof env.playerZ === 'number' ? env.playerZ : spawns.default[1];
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
    secretGlowMat.opacity = 0.65 + 0.25 * secretPulse;
    secretHaloMat.opacity = 0.42 + 0.25 * secretPulse;
    secretLight.intensity = (2.1 + 0.8 * secretPulse) * nightBoost;
    secretMoteMat.opacity = 0.48 + 0.3 * secretPulse;
    for (let m = 0; m < secretMotes.length; m++) {
      const mt = secretMotes[m];
      const p = (mt.phase + elapsed * 0.26) % 1.0;
      mt.sp.position.set(
        0.65 + Math.sin(elapsed * 1.9 + mt.seed) * 0.32 + p * 0.45,
        0.35 + p * 2.6,
        0.52 + p * 1.15
      );
    }

    for (let i = 0; i < roadRibbons.length; i++) {
      roadRibbons[i].rotation.y = Math.sin(elapsed * (5.2 + wind * 4.0) + i) * (0.28 + wind * 0.35);
      roadRibbons[i].rotation.z = -0.18 + Math.cos(elapsed * 6.5 + i) * 0.14;
    }
    if (roadExitGroup.userData.roadLight) {
      const rFl = 0.88 + 0.12 * Math.sin(elapsed * 9.1);
      roadExitGroup.userData.roadLight.intensity = 2.6 * nightBoost * rFl;
      roadExitGroup.userData.roadHalo.material.opacity = 0.58 * nightBoost * rFl;
      roadExitGroup.userData.lampGlassMat.emissiveIntensity = 1.9 * nightBoost * rFl;
    }

    // 3. 远景燃烧公爵府、红染天穹、冲天火焰、大门火光反弹与冷暖明暗层次联动
    const fireInt = (0.68 + (env.nightFactor || 0) * 0.45 + (env.duskFactor || 0) * 0.22) * flicker;
    fireSkyMat.uniforms.uTime.value = elapsed;
    fireSkyMat.uniforms.uIntensity.value = fireInt;
    fireSkyMat.uniforms.uWind.value = wind;
    flameMat.uniforms.uTime.value = elapsed;
    flameMat.uniforms.uIntensity.value = fireInt * 1.08;
    flameMat.uniforms.uWind.value = wind;
    fireShaftL.setState(0xff6b2b, 0.24 * fireInt, elapsed);
    fireShaftR.setState(0xff9a3c, 0.21 * fireInt, elapsed + 1.4);
    manorFacadeMat.emissiveIntensity = (2.1 + 0.55 * Math.sin(elapsed * 9.4)) * fireInt + (env.lightningFlash || 0) * 1.2;
    windowFireCoreMat.emissiveIntensity = (2.8 + 0.72 * Math.sin(elapsed * 10.6 + 0.8)) * fireInt;
    manorFireLightFar.intensity = (7.4 + 1.9 * Math.sin(elapsed * 5.6)) * fireInt;
    manorFireRimLight.intensity = (1.12 + 0.35 * Math.cos(elapsed * 6.4)) * fireInt;
    gateFireBounceLight.intensity = (3.8 + 1.25 * Math.sin(elapsed * 7.2 + 1.1)) * fireInt;
    snowFireBounceMat.opacity = (0.18 + 0.08 * Math.sin(elapsed * 6.8)) * fireInt;
    moonDirLight.intensity = 0.65 + (env.nightFactor || 0) * 0.45;
    // 锻铁庄园右门扇与石柱壁灯随雪夜寒风轻晃
    gateLeafR.rotation.y = -0.68 + Math.sin(elapsed * (1.5 + wind * 1.6)) * (0.03 + wind * 0.035);
    for (let i = 0; i < gateLanterns.length; i++) {
      const gl = gateLanterns[i];
      gl.pivot.rotation.z = Math.sin(elapsed * (2.6 + wind * 2.1) + i * 1.8) * (0.07 + wind * 0.08);
      const lf = 0.82 + 0.18 * Math.sin(elapsed * (gl.isWarm ? 11.4 : 4.2) + i);
      gl.glassMat.emissiveIntensity = (gl.isWarm ? 2.2 : 1.55) * nightBoost * lf;
      gl.glow.material.opacity = (gl.isWarm ? 0.62 : 0.48) * nightBoost * lf;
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
      sm.mat.opacity = Math.sin(p * Math.PI) * 0.48 * (0.75 + (env.nightFactor || 0) * 0.3);
    }

    // 4. 创意亮点 1：霜纹护盾穹罩动画 + 火星撞击判定 + 双色爆裂火花
    if (shieldStage > 0) {
      shieldTimer = Math.max(0, shieldTimer - dt);
      if (shieldTimer <= 0) shieldStage = 0;
    }
    const targetShieldOp = shieldStage === 2 ? 1.0 : shieldStage === 1 ? 0.82 : 0.0;
    shieldOpacity += (targetShieldOp - shieldOpacity) * Math.min(1, dt * 4.2);
    shieldDome.visible = shieldOpacity > 0.01;
    shieldShaderMat.uniforms.uTime.value = elapsed;
    shieldShaderMat.uniforms.uOpacity.value = shieldOpacity;
    shieldShaderMat.uniforms.uPower.value = shieldStage === 2 ? 1.65 : 1.0;

    runeRingMat.opacity = shieldOpacity * 0.78;
    runeOuter.rotation.z = elapsed * (shieldStage === 2 ? 0.95 : 0.48);
    runeInner.rotation.z = -elapsed * (shieldStage === 2 ? 1.35 : 0.72);
    frostSpikeMat.opacity = shieldOpacity * 0.82;
    frostPillarGroup.scale.setScalar(0.35 + shieldOpacity * 0.65);
    frostPillarGroup.rotation.y = elapsed * 0.22;
    shieldLight.intensity = shieldOpacity * (shieldStage === 2 ? 5.8 : 3.8);

    // 5. 160 颗滚烫火星余烬随夜风横扫全场，并在霜盾展开时激射撞击冰壁！
    const shieldActive = shieldOpacity > 0.35;
    for (let i = 0; i < EMBER_COUNT; i++) {
      const e = emberData[i];
      if (shieldActive && e.targetShield) {
        // 导向霜盾正面高速掠射
        const dx = oathPos.x - e.x;
        const dy = 1.6 + Math.sin(e.phase + elapsed) * 0.9 - e.y;
        const dz = oathPos.z - e.z;
        const dist = Math.hypot(dx, dy, dz) || 1;
        const pull = 7.4;
        e.x += (dx / dist) * pull * dt;
        e.y += (dy / dist) * pull * dt;
        e.z += (dz / dist) * pull * dt;
        if (dist < 3.22) {
          // 命中冰盾表面：触发 GLSL 涟漪与双色爆裂火花，并重置火星回后景火海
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
      tmpDummy.scale.set(emberPulse * 1.35, emberPulse * 0.85, 1.0);
      tmpDummy.updateMatrix();
      emberMesh.setMatrixAt(i, tmpDummy.matrix);
    }
    emberMesh.instanceMatrix.needsUpdate = true;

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
        tmpDummy.scale.set(sp.size * frac * 1.25, sp.size * frac * 0.85, 1.0);
      } else {
        tmpDummy.position.set(0, -30, 0);
        tmpDummy.scale.setScalar(0.001);
      }
      tmpDummy.updateMatrix();
      sparkMesh.setMatrixAt(i, tmpDummy.matrix);
    }
    sparkMesh.instanceMatrix.needsUpdate = true;

    // 6. 创意亮点 2：雪地提灯扶正挂载平滑动画 + 暖火驱雾 + 木桩刻痕发光
    const targetLantern = lanternLit ? 1 : 0;
    lanternAnim += (targetLantern - lanternAnim) * Math.min(1, dt * 3.8);
    const ease = lanternAnim * lanternAnim * (3 - 2 * lanternAnim);
    lanternPivot.position.set(
      0.68 + (0.58 - 0.68) * ease,
      0.18 + (0.94 - 0.18) * ease,
      0.32 + (0.02 - 0.32) * ease
    );
    const swing = lanternAnim > 0.5 ? Math.sin(elapsed * 2.6) * (0.05 + wind * 0.08) * ease : 0;
    lanternPivot.rotation.set(
      0.35 * (1 - ease),
      0.4 * (1 - ease),
      1.38 * (1 - ease) + swing
    );
    const lFlicker = 0.9 + 0.1 * Math.sin(elapsed * 10.5);
    lGlassMat.emissiveIntensity = ease * 2.4 * lFlicker;
    lFlameMat.opacity = ease * 0.95;
    lFlame.scale.set(1, 0.85 + 0.25 * Math.sin(elapsed * 13.5), 1);
    lHaloMat.opacity = ease * 0.72 * lFlicker;
    lanternLight.intensity = ease * 4.4 * lFlicker;
    carveMat.emissiveIntensity = 0.04 + ease * 1.45 * lFlicker;
    // 暖光照亮后周遭寒雾缓缓退散
    stakeMistMat.opacity = (1 - ease * 0.86) * 0.34;
    for (let m = 0; m < stakeMists.length; m++) {
      stakeMists[m].position.x = (m - 1.5) * (0.9 + ease * 0.85) + Math.sin(elapsed * 0.7 + m) * 0.28;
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
        const t = Math.max(0, bx / 1.48);
        const waveZ = Math.sin(elapsed * (4.4 + wind * 3.5) - bx * 3.2) * 0.22 * t;
        const waveY = Math.cos(elapsed * 3.2 - bx * 2.4) * 0.09 * t;
        rPos.setY(i, by + waveY);
        rPos.setZ(i, waveZ);
      }
      rPos.needsUpdate = true;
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
