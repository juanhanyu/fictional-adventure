(function(global){
'use strict';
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

const SCENE_META = {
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
function buildScene(THREE, ctx) {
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["manor_escape_night"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["manor_escape_night"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/manor_escape_night/far.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 远景精修层（R1 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与 headless Node 安全退化铁律：
 *   1. 可逆掩隐原场景 backdropGroup 中 z <= -24 的非 Cone 远山墙（farAlpineRidge / midAlpineRidge）、
 *      低模圆锥山体、粗糙占位主堡方块与错位火幕，dispose() 时 100% 复原，绝不触碰庄园锻铁大门、
 *      可走雪地、中景雪松、出口、微交互、动态火光光源与前景火星。
 *   2. 挂载 GPT 高清手绘全景远景弧幕 assets/world3d/backdrops/manor_escape_night_far.webp，
 *      共享同心弧心（ARC_CENTER_Z = 21.2），精调弧幕高度对齐暴雪蓝夜、左侧冲天火光庄园与右上银月地平线；
 *      使用极细外缘柔化遮罩与同心大气雾融合幕，完整保留左翼火海、主殿灯火与右上满月壮阔可见度。
 *   3. 叠加同心多层远景纵深：轻柔火映谷雾层 + 谷底飘行暴雪雾带 + 被下层烈焰染成琥珀绯红的双层暴雪浓烟云带。
 *   4. 叠加对齐原画左翼火场的动态呼吸火光晕、公爵府远窗与火焰星点微闪、右上冷月光晕，
 *      以及 GPU 驱动的高空斜飞暖橙余烬与暴雪雪沫双色微粒流。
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
 * 构建与全景弧幕共享同心弧心（Z_center = zPos + radius）的弧面几何，
 * 确保各远景层次在任意横移与视角下永不相交穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 4) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.24, Math.min(1.24, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 极细四周柔边遮罩：仅在最外 5.5% 左右边缘与最顶 6.5% 天顶微羽化，
 * 确保左翼火场（u≈0.13..0.35）、滚滚烟柱与右上银月（u≈0.885, v≈0.90）100% 清晰可见。
 */
function createGentleVistaAlphaMask(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // 左右极窄柔边，平滑融进夜空
  const lg = ctx.createLinearGradient(0, 0, w * 0.055, 0);
  lg.addColorStop(0, '#000000');
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, w * 0.055, h);

  const rg = ctx.createLinearGradient(w, 0, w * 0.945, 0);
  rg.addColorStop(0, '#000000');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(w * 0.945, 0, w * 0.055, h);

  // 顶部极薄天际羽化（保留满月与浓烟顶部轮廓）
  const tg = ctx.createLinearGradient(0, 0, 0, h * 0.065);
  tg.addColorStop(0, '#000000');
  tg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, w, h * 0.065);

  // 底部极薄柔和消边，避免大俯角出现硬底边
  const bg = ctx.createLinearGradient(0, h, 0, h * 0.955);
  bg.addColorStop(0, '#000000');
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, h * 0.955, w, h * 0.045);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建下缘大气雾融合幕（将雪坡山脚平滑化入场景 FogExp2，并保留左翼微弱火光散射）
 */
function createHorizonFogVeil(THREE, tracker, { width, height, radius }) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, radius, 32, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uFogColor: { value: new THREE.Color(0x21355e) },
      uFireColor: { value: new THREE.Color(0xd95826) },
      uOpacity: { value: 0.30 },
      uFireGlow: { value: 0.18 },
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
      uniform vec3 uFireColor;
      uniform float uOpacity;
      uniform float uFireGlow;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        float bottomRise = smoothstep(0.0, 0.14, vUv.y);
        float vertical = exp(-pow(max(0.0, vUv.y - 0.10) * 2.55, 1.65)) * bottomRise;
        float fireZone = exp(-pow((vUv.x - 0.24) / 0.20, 2.0));
        vec3 col = mix(uFogColor, uFireColor, fireZone * uFireGlow * (0.4 + 0.6 * vUv.y));
        float alpha = clamp(vertical * sideFade * uOpacity, 0.0, 0.72);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -9;
  return { mesh, mat };
}

/**
 * 绘制火映浓烟远岭与雪谷柔雾贴图（左侧受火海映成暗橙红，右侧保冷月钴蓝雪松脊）
 */
function createFirelitSnowRidgeTex(THREE, tracker, seed = 317) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 连续山脊线（中央微微下凹，为公爵府主堡留出完整景窗）
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + 0.5) * 0.16 +
      Math.sin(u * Math.PI * 8.0 + 1.4) * 0.09 +
      Math.cos(u * Math.PI * 19.0) * 0.035;
    // 左右山岭微起，中间河谷下沉让出庄园台基
    const valleyDip = Math.exp(-Math.pow((u - 0.50) / 0.28, 2)) * 0.34;
    const leftSlope = Math.exp(-Math.pow((u - 0.14) / 0.16, 2)) * 0.28;
    const rightSlope = Math.exp(-Math.pow((u - 0.87) / 0.16, 2)) * 0.32;
    elev += leftSlope + rightSlope - valleyDip;
    const y = h * (0.58 - Math.max(-0.22, Math.min(0.38, elev * 0.48)));
    ridgeYs[x] = Math.max(h * 0.18, Math.min(h * 0.84, y));
  }

  // 1. 山体暗夜剪影 + 冷蓝/火橙左右双色渐变
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) ctx.lineTo(x, ridgeYs[x]);
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.20, 0, h);
  bodyGrad.addColorStop(0.0, 'rgba(18, 28, 52, 0.78)');
  bodyGrad.addColorStop(0.55, 'rgba(14, 24, 48, 0.62)');
  bodyGrad.addColorStop(0.86, 'rgba(42, 68, 114, 0.28)');
  bodyGrad.addColorStop(1.0, 'rgba(42, 68, 114, 0.0)');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 锯齿状远方寒松林冠剪影点缀
  ctx.fillStyle = 'rgba(12, 20, 38, 0.72)';
  for (let x = 24; x < w - 24; x += 9) {
    const u = x / w;
    if (u > 0.34 && u < 0.68 && rng() > 0.35) continue; // 中央保持通透
    const base = ridgeYs[x] + 4;
    const th = 10 + rng() * 18;
    const tw = 4 + rng() * 4;
    ctx.beginPath();
    ctx.moveTo(x - tw, base + 6);
    ctx.lineTo(x, base - th);
    ctx.lineTo(x + tw, base + 6);
    ctx.closePath();
    ctx.fill();
  }

  // 2. 山脊天际双色边缘光（左段琥珀火橙，右段冷月霜青）
  const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
  rimGrad.addColorStop(0.0, 'rgba(255, 116, 46, 0.42)');
  rimGrad.addColorStop(0.24, 'rgba(255, 148, 68, 0.68)');
  rimGrad.addColorStop(0.45, 'rgba(235, 112, 62, 0.34)');
  rimGrad.addColorStop(0.65, 'rgba(147, 197, 253, 0.32)');
  rimGrad.addColorStop(1.0, 'rgba(186, 230, 253, 0.48)');
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();

  // 3. 谷底半透明霜雾团（左映暖橙、右泛冷蓝）
  for (let i = 0; i < 34; i++) {
    const cx = rng() * w;
    const u = cx / w;
    const idx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[idx] + h * (0.04 + rng() * 0.30);
    const rx = 68 + rng() * 140;
    const ry = 16 + rng() * 32;
    const fireMix = Math.exp(-Math.pow((u - 0.24) / 0.22, 2));
    const r = Math.round(92 + fireMix * 158);
    const gCol = Math.round(132 - fireMix * 36);
    const b = Math.round(196 - fireMix * 144);
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, `rgba(${r},${gCol},${b},${(0.24 + rng() * 0.18).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${r},${gCol},${b},${(0.11 + rng() * 0.10).toFixed(3)})`);
    g.addColorStop(1.0, `rgba(${r},${gCol},${b},0)`);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 四周柔边消隐
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.09, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.91, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.14, 'rgba(255,255,255,1)');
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
 * 绘制无缝水平循环的暴雪浓烟云带贴图（供 GLSL 着色器按左右分区染红火与冷月）
 */
function createSeamlessStormSmokeTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusters = 12;
  for (let cl = 0; cl < clusters; cl++) {
    const bx = (cl / clusters) * w + (rng() - 0.5) * 60;
    const by = h * (0.34 + rng() * 0.36);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((bx + (rng() - 0.5) * 130) % w + w) % w,
        cy: by + (rng() - 0.5) * 46,
        rx: 46 + rng() * 88,
        ry: 18 + rng() * 34,
        alpha: 0.16 + rng() * 0.24,
        underGlow: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 浓烟/暴雪云体主密度层（冷灰白灰度编码，便于着色器精细双色着色）
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.14);
      ctx.scale(1, p.ry / p.rx);
      const gBody = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gBody.addColorStop(0.0, `rgba(218, 226, 240, ${(p.alpha * 1.05).toFixed(3)})`);
      gBody.addColorStop(0.55, `rgba(148, 164, 194, ${(p.alpha * 0.58).toFixed(3)})`);
      gBody.addColorStop(1.0, 'rgba(148, 164, 194, 0)');
      ctx.fillStyle = gBody;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云底受火光/月光散射高亮腹缘
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.34);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.06, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(255, 242, 224, ${(p.alpha * p.underGlow * 0.78).toFixed(3)})`);
      gRim.addColorStop(0.62, `rgba(240, 214, 196, ${(p.alpha * p.underGlow * 0.30).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(240, 214, 196, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边消隐（左右保持无缝循环）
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
 * 构建对齐原画左翼冲天烈焰的动态呼吸火光晕 Shader（零额外光源）
 */
function createFirePulseGlowMesh(THREE, tracker, { width, height, radius, centerU = 0.24, centerV = 0.38 }) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, radius, 24, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.42 },
      uWind: { value: 0.65 },
      uCenter: { value: new THREE.Vector2(centerU, centerV) },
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
      uniform vec2 uCenter;
      varying vec2 vUv;

      void main() {
        vec2 d = vUv - uCenter;
        // 烈焰随北风微微向右上方倾斜拉长（收束径向扩散，避免与手绘火场叠加烧白）
        d.x -= max(0.0, d.y) * (0.28 + uWind * 0.16);
        float dist = length(vec2(d.x * 2.75, d.y * 1.72));
        float turb = sin(vUv.x * 16.0 - uTime * 3.1 + vUv.y * 9.0) * 0.14
                   + cos(vUv.y * 14.0 - uTime * 4.8) * 0.10;
        float glow = exp(-dist * dist * (4.8 - turb * 0.85));
        float flicker = 0.82 + 0.11 * sin(uTime * 5.7) + 0.07 * cos(uTime * 11.3 + vUv.x * 6.0);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x)
                   * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.78, vUv.y);

        vec3 cCrimson = vec3(0.84, 0.16, 0.04);
        vec3 cAmber   = vec3(0.96, 0.42, 0.08);
        vec3 cGold    = vec3(0.98, 0.76, 0.32);

        vec3 col = mix(cCrimson, cAmber, smoothstep(0.14, 0.56, glow));
        col = mix(col, cGold, smoothstep(0.62, 0.96, glow));

        float alpha = clamp(glow * edge * flicker * uIntensity * 0.34, 0.0, 0.38);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -6;
  return { mesh, mat };
}

/**
 * 构建远处燃烧公爵府火焰跃动星点 + 未陷落主殿暖窗微光（GLSL Shader Points）
 */
function createDistantManorLightStars(THREE, tracker, rng, { baseX, zBase }) {
  const clusters = [
    // 左翼烈焰塔楼与火舌跳动光芯（对齐原画 u = 0.13..0.34）
    { cx: baseX - 24.5, cy: 6.1, cz: zBase + 3.2, sx: 6.0, sy: 4.4, sz: 1.6, count: 34, mode: 'fire' },
    { cx: baseX - 16.0, cy: 4.9, cz: zBase + 1.8, sx: 5.2, sy: 3.3, sz: 1.4, count: 28, mode: 'fire' },
    // 主殿正面暖窗与露台守夜灯火（对齐原画 u = 0.38..0.82）
    { cx: baseX - 3.5, cy: 3.7, cz: zBase + 0.6, sx: 7.6, sy: 2.0, sz: 1.0, count: 24, mode: 'window' },
    { cx: baseX + 10.5, cy: 4.1, cz: zBase + 1.2, sx: 8.4, sy: 2.3, sz: 1.2, count: 26, mode: 'window' },
    { cx: baseX + 24.0, cy: 3.4, cz: zBase + 3.4, sx: 6.2, sy: 1.8, sz: 1.4, count: 16, mode: 'window' },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cFireHot = new THREE.Color(0xffe082);
  const cFireOrg = new THREE.Color(0xff7824);
  const cFireRed = new THREE.Color(0xf43f1c);
  const cWinGold = new THREE.Color(0xffd584);
  const cWinIce = new THREE.Color(0x93c5fd);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2 * cl.sx;
      positions[idx * 3 + 1] = Math.max(1.2, cl.cy + (rng() - 0.5) * 2 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2 * cl.sz;

      const pick = rng();
      if (cl.mode === 'fire') {
        if (pick < 0.34) tmpCol.copy(cFireRed);
        else if (pick < 0.72) tmpCol.copy(cFireOrg);
        else tmpCol.copy(cFireHot);
        sizes[idx] = 4.8 + rng() * 7.2;
        speeds[idx] = 4.2 + rng() * 5.8;
      } else {
        tmpCol.copy(pick > 0.88 ? cWinIce : cWinGold);
        sizes[idx] = 3.6 + rng() * 5.0;
        speeds[idx] = 1.2 + rng() * 2.1;
      }

      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;
      phases[idx] = rng() * Math.PI * 2;
      idx++;
    }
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
      uIntensity: { value: 0.56 },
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
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = cos(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.30 * w1 + 0.14 * w2;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (44.0 / dist) * (0.88 + 0.22 * vTwinkle), 1.6, 16.0);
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
        float halo = smoothstep(0.5, 0.03, d) * 0.26;
        float alpha = clamp((core * 0.78 + halo) * vTwinkle * uIntensity, 0.0, 0.68);
        vec3 col = mix(vColor, vec3(1.0, 0.94, 0.80), core * 0.36);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = -4;
  return { points, material: mat };
}

/**
 * P1-2：绘制 3D 雪坡后缘与 2D 远景火海城堡之间的中景剪影寒松灌木过渡带 + 微暖低雾贴图
 * 中央大门方向自然下凹保持通透，左右错落剪影寒松与迎火暖琥珀薄雾完美软化坡缘断层硬线。
 */
function createMidgroundPineTransitionTex(THREE, tracker, seed = 889) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 底层极柔微暖低雾过渡带（左迎火侧柔和琥珀橙，右侧寒夜深靛蓝，彻底软化地平硬线）
  for (let i = 0; i < 28; i++) {
    const cx = rng() * w;
    const u = cx / w;
    const cy = h * (0.58 + rng() * 0.28);
    const rx = 74 + rng() * 135;
    const ry = 18 + rng() * 28;
    const fireWarm = Math.exp(-Math.pow((u - 0.34) / 0.26, 2));
    const r = Math.round(44 + fireWarm * 172);
    const g = Math.round(68 + fireWarm * 44);
    const b = Math.round(118 - fireWarm * 68);
    const fogGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    fogGrad.addColorStop(0.0, `rgba(${r},${g},${b},${(0.18 + rng() * 0.12).toFixed(3)})`);
    fogGrad.addColorStop(0.6, `rgba(${r},${g},${b},${(0.08 + rng() * 0.06).toFixed(3)})`);
    fogGrad.addColorStop(1.0, `rgba(${r},${g},${b},0)`);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = fogGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. 错落低矮寒松与覆雪灌木剪影带（中央 u ∈ [0.36, 0.62] 下凹留出通透主堡景窗）
  for (let x = 18; x < w - 18; x += 11) {
    const u = x / w;
    const gateNotch = Math.exp(-Math.pow((u - 0.49) / 0.16, 2));
    const maxH = h * (0.52 - gateNotch * 0.36);
    const th = maxH * (0.48 + rng() * 0.56);
    const tw = 9 + rng() * 14;
    const baseY = h * 0.88;
    const fireEdge = Math.exp(-Math.pow((u - 0.32) / 0.24, 2));

    // 多层锯齿针叶树冠暗剪影
    ctx.fillStyle = 'rgba(13, 21, 38, 0.84)';
    for (let tier = 0; tier < 3; tier++) {
      const tf = tier / 3;
      const ty = baseY - th * (0.30 + tf * 0.66);
      const tSpan = tw * (1.0 - tf * 0.42);
      const tBase = baseY - th * (tf * 0.48);
      ctx.beginPath();
      ctx.moveTo(x - tSpan, tBase);
      ctx.lineTo(x, ty);
      ctx.lineTo(x + tSpan, tBase);
      ctx.closePath();
      ctx.fill();
    }

    // 迎火侧极细暖琥珀反光微边 / 右侧冷月雪冠微光
    ctx.strokeStyle = fireEdge > 0.28
      ? `rgba(255, 148, 72, ${(0.24 + fireEdge * 0.34).toFixed(3)})`
      : 'rgba(186, 224, 255, 0.26)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - tw * 0.52, baseY - th * 0.46);
    ctx.lineTo(x, baseY - th);
    ctx.lineTo(x + tw * 0.42, baseY - th * 0.54);
    ctx.stroke();
  }

  // 四周羽化遮罩（零边界切线）
  ctx.globalCompositeOperation = 'destination-in';
  const mx = ctx.createLinearGradient(0, 0, w, 0);
  mx.addColorStop(0.0, 'rgba(255,255,255,0)');
  mx.addColorStop(0.08, 'rgba(255,255,255,1)');
  mx.addColorStop(0.92, 'rgba(255,255,255,1)');
  mx.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = mx;
  ctx.fillRect(0, 0, w, h);

  const my = ctx.createLinearGradient(0, 0, 0, h);
  my.addColorStop(0.0, 'rgba(255,255,255,0)');
  my.addColorStop(0.18, 'rgba(255,255,255,1)');
  my.addColorStop(0.76, 'rgba(255,255,255,1)');
  my.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = my;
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
 * 构建 GPU 驱动的高空斜飞细小暖橙火星余烬 + 细腻圆点微雪双色微粒流（P1-1：粒子尺寸缩至原 35%，零塑料星芒）
 */
function createFarEmberAndSnowStream(THREE, tracker, rng, count = 165) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count * 3); // x: phase, y: speed, z: kind (0=snow, 1=ember)

  const cEmberA = new THREE.Color(0xff5a1a);
  const cEmberB = new THREE.Color(0xff9c38);
  const cEmberC = new THREE.Color(0xffe082);
  const cSnowA = new THREE.Color(0xe0f2fe);
  const cSnowB = new THREE.Color(0x93c5fd);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const isEmber = i < Math.floor(count * 0.54);
    positions[i * 3] = (rng() - 0.5) * 84;
    positions[i * 3 + 1] = 1.5 + rng() * 24;
    positions[i * 3 + 2] = -33.5 + rng() * 14.0;

    if (isEmber) {
      const p = rng();
      tmpCol.copy(p < 0.35 ? cEmberA : p < 0.76 ? cEmberB : cEmberC);
      sizes[i] = 2.0 + rng() * 3.2;
    } else {
      tmpCol.copy(rng() > 0.4 ? cSnowA : cSnowB);
      sizes[i] = 1.5 + rng() * 2.3;
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
    seeds[i * 3] = rng();
    seeds[i * 3 + 1] = 0.65 + rng() * 0.95;
    seeds[i * 3 + 2] = isEmber ? 1.0 : 0.0;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.72 },
      uEmberIntensity: { value: 0.68 },
      uSnowIntensity: { value: 0.56 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uWind;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        float phase = aSeed.x;
        float spd = aSeed.y;
        float kind = aSeed.z;
        vKind = kind;
        vColor = aColor;

        vec3 p = position;
        float w = 0.65 + uWind * 1.15;
        if (kind > 0.5) {
          // 火星余烬：自左翼火场向右上方随风斜飞
          float cycle = fract(phase + uTime * 0.065 * spd * w);
          p.x = mix(-36.0, 38.0, fract(phase * 1.37 + cycle * 0.85)) + sin(uTime * 1.9 + phase * 18.0) * 1.6;
          p.y = 2.0 + cycle * 22.5 + cos(uTime * 2.3 + phase * 12.0) * 0.9;
          vAlpha = sin(cycle * 3.14159) * (0.65 + 0.35 * sin(uTime * 9.5 + phase * 30.0));
        } else {
          // 细柔微雪：自右上方斜掠向左下方
          float cycle = fract(phase + uTime * 0.095 * spd * w);
          p.x = mix(42.0, -42.0, fract(phase * 1.71 + cycle * 0.72)) + sin(uTime * 1.4 + phase * 15.0) * 1.2;
          p.y = 26.0 - cycle * 24.5;
          vAlpha = sin(cycle * 3.14159) * 0.70;
        }

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(12.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / dist), 1.2, 7.6);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uEmberIntensity;
      uniform float uSnowIntensity;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        // 火星轻微斜拉丝，雪花纯细柔圆点（零星芒）
        vec2 shaped = vKind > 0.5 ? vec2(c.x * 0.85 + c.y * 0.52, (-c.x * 0.52 + c.y * 0.85) * 2.15) : c;
        float d = length(shaped);
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.06, d);
        float hot = exp(-d * d * 28.0);
        float mult = vKind > 0.5 ? uEmberIntensity : uSnowIntensity;
        float alpha = clamp((core * 0.58 + hot * 0.55) * vAlpha * mult, 0.0, 0.92);
        vec3 col = mix(vColor, vec3(1.0, 0.96, 0.88), hot * 0.40);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = -3;
  return { points, material: mat };
}

/**
 * 可逆掩隐原场景 backdropGroup 中 z <= -24 的非 Cone 纯色远山墙（farAlpineRidge / midAlpineRidge）、
 * 低模远山圆锥、粗糙占位主堡与错位火幕，释放高清手绘全景弧幕 manor_escape_night_far.webp 的壮阔视野。
 * 严格避开 z > -24 的一切近中景结构（庄园锻铁大门 z=-7.6、可走雪坡 groundMesh z=-3.0、松林与出口）。
 */
function maskClashingFarPlaceholders(THREE, built) {
  const masked = [];
  if (!built || !built.group || !Array.isArray(built.group.children)) return masked;

  try {
    built.group.updateMatrixWorld(true);
  } catch (_) {}

  const seen = new Set();
  const wp = new THREE.Vector3();
  const hideObj = (obj) => {
    if (!obj || seen.has(obj)) return;
    seen.add(obj);
    masked.push({ obj, prevVisible: obj.visible });
    obj.visible = false;
  };

  const isFarMountainMesh = (obj, zVal) => {
    if (!obj || !obj.isMesh || obj.isPoints || obj.isInstancedMesh) return false;
    if (zVal > -24) return false;
    const geoType = obj.geometry ? obj.geometry.type : '';
    const gw = obj.geometry && obj.geometry.parameters ? (obj.geometry.parameters.width || 0) : 0;
    const hasVertexCols = !!(obj.material && obj.material.vertexColors);
    if (hasVertexCols) return true;
    if (geoType === 'ConeGeometry') return true;
    if ((geoType === 'PlaneGeometry' || geoType === 'BufferGeometry') && (gw >= 60 || zVal <= -26)) {
      return true;
    }
    return false;
  };

  const rootChildren = built.group.children;
  for (let i = 0; i < rootChildren.length; i++) {
    const child = rootChildren[i];
    if (!child) continue;

    // 防御兜底：若远景非 Cone 纯色远山直接挂在根组且 worldZ <= -24，则精准可逆隐藏
    if (child.isMesh && !child.isPoints && !child.isInstancedMesh) {
      child.getWorldPosition(wp);
      if (wp.z <= -24 && child.material && child.material.vertexColors) {
        hideObj(child);
      }
      continue;
    }

    if (!child.isGroup || !Array.isArray(child.children)) continue;

    // 精确识别原场景远景 backdropGroup：含 z <= -24 的占位主堡组、远山圆锥或程序化远山墙（farAlpineRidge/midAlpineRidge）
    let looksLikeFarBackdropGroup = false;
    for (let j = 0; j < child.children.length; j++) {
      const sub = child.children[j];
      if (!sub || !sub.position) continue;
      sub.getWorldPosition(wp);
      if (sub.isGroup && wp.z <= -24) {
        looksLikeFarBackdropGroup = true;
        break;
      }
      if (isFarMountainMesh(sub, wp.z)) {
        looksLikeFarBackdropGroup = true;
        break;
      }
    }

    if (!looksLikeFarBackdropGroup) continue;

    for (let j = 0; j < child.children.length; j++) {
      const sub = child.children[j];
      if (!sub || !sub.position) continue;
      sub.getWorldPosition(wp);
      const isFarRidgeWall = isFarMountainMesh(sub, wp.z);
      const isFarFireSky = !!(
        sub.isMesh &&
        sub.geometry &&
        sub.geometry.type === 'PlaneGeometry' &&
        wp.z <= -33
      );
      const isFarManorGroup = !!(sub.isGroup && wp.z <= -24);
      if (isFarRidgeWall || isFarFireSky || isFarManorGroup) {
        hideObj(sub);
      }
    }
  }

  return masked;
}

/**
 * 逃亡雪夜与火光庄园 — 远景精修入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'manor_escape_night_far_layer';
  const rng = makeSeededRng(20261205);

  /* ==========================================================================
   * 1. 可逆隐藏原场景非 Cone 远山墙（farAlpineRidge/midAlpineRidge）及占位主堡（dispose 100% 复原）
   * ========================================================================== */
  const maskedObjects = maskClashingFarPlaceholders(THREE, built);

  /* ==========================================================================
   * 2. 挂载 GPT 高清手绘全景远景弧幕（manor_escape_night_far.webp）
   *    P1-5：微调 BACKDROP_BASE_X = 13.8、BACKDROP_BASE_Y = 5.8、width = 108，
   *    配合中景左侧松林视野缺口，让熊熊燃烧的西翼塔楼、冲天火光天穹与灯火主殿
   *    在出生点（-4.2）与中心观望视角下同时壮阔穿透并高悬于锻铁庄园大门上方！
   * ========================================================================== */
  const ARC_CENTER_Z = 21.2;
  const BACKDROP_BASE_X = 13.8;
  const BACKDROP_BASE_Y = 5.8;
  const BACKDROP_Z = -40.8;

  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(BACKDROP_BASE_X, BACKDROP_BASE_Y, BACKDROP_Z);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/manor_escape_night_far.webp',
    fallbackType: 'night',
    width: 108,
    height: 36.8,
    curveRadius: ARC_CENTER_Z - BACKDROP_Z,
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: false,
    emissiveMap: null,
    emissiveIntensity: 0.84,
    parallax: 0.12,
    segsX: 44,
    segsY: 8,
    depthWrite: false,
  });

  // 应用极细四周羽化遮罩（绝不削弱左翼火场与右上满月）
  const gentleMask = createGentleVistaAlphaMask(THREE, tracker);
  if (gentleMask && backdrop.material) {
    backdrop.material.alphaMap = gentleMask;
    backdrop.material.transparent = true;
    backdrop.material.needsUpdate = true;
  }
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -12;
  }
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 2.5 同心下缘大气雾融合幕（将山脚雪松坡平滑融入 scene.fog 大气透视）
   * ========================================================================== */
  const horizonFogVeil = createHorizonFogVeil(THREE, tracker, {
    width: 100,
    height: 18.0,
    radius: ARC_CENTER_Z - (-38.2),
  });
  horizonFogVeil.mesh.position.set(BACKDROP_BASE_X * 0.6, 1.4, -38.2);
  group.add(horizonFogVeil.mesh);

  /* ==========================================================================
   * 3. 轻柔同心火映谷雾岭层（z = -34.2，低调不遮挡燃烧公爵府立面）
   * ========================================================================== */
  const ridgeTex = createFirelitSnowRidgeTex(THREE, tracker, 317);
  let firelitRidge = null;
  if (ridgeTex) {
    const ridgeGeo = createConcentricArcGeo(THREE, tracker, 94, 10.2, ARC_CENTER_Z - (-34.2), 34, 2);
    const ridgeMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: ridgeTex,
      color: new THREE.Color(0xc8daf4),
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      fog: false,
    }));
    const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
    ridgeMesh.position.set(2.0, 0.75, -34.2);
    ridgeMesh.renderOrder = -8;
    group.add(ridgeMesh);
    firelitRidge = { mesh: ridgeMesh, mat: ridgeMat, baseX: 2.0, baseY: 0.75 };
  }

  /* ==========================================================================
   * 4. 被下层火光染成琥珀绯红的双层暴雪浓烟云带 + 谷底飘雪雾带（GLSL 无缝卷动）
   * ========================================================================== */
  const smokeTexA = createSeamlessStormSmokeTex(THREE, tracker, 613);
  const smokeTexB = createSeamlessStormSmokeTex(THREE, tracker, 947);
  const cloudBands = [];

  function buildFirelitCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity, fireBias, renderOrder }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: rng() },
        uRepeatX: { value: repeatX },
        uColdTint: { value: new THREE.Color(0x2d4e8a) },
        uFireTint: { value: new THREE.Color(0xff5b22) },
        uFireCore: { value: new THREE.Color(0xffb454) },
        uFireStrength: { value: fireBias },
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
        uniform vec3 uColdTint;
        uniform vec3 uFireTint;
        uniform vec3 uFireCore;
        uniform float uFireStrength;
        uniform float uOpacity;
        varying vec2 vUv;

        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.80, vUv.y);

          // 左侧火场（u≈0.14..0.48）下腹被火海染成琥珀绯红，右侧回归冷蓝月夜风暴云
          float fireZone = exp(-pow((vUv.x - 0.30) / 0.22, 2.0));
          float underLit = (1.0 - vUv.y * 0.72) * fireZone * uFireStrength;
          vec3 col = texel.rgb * uColdTint;
          col = mix(col, texel.rgb * uFireTint, clamp(underLit * 0.88, 0.0, 0.88));
          col += uFireCore * pow(clamp(underLit, 0.0, 1.0), 2.0) * texel.a * 0.26;

          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(8.2, yPos, zPos);
    mesh.renderOrder = renderOrder;
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, fireBias, baseX: 8.2, offset: rng() };
  }

  if (smokeTexA) {
    // 高空翻滚火映浓烟云带
    cloudBands.push(buildFirelitCloudBand({
      zPos: -36.8,
      yPos: 18.4,
      width: 96,
      height: 12.2,
      tex: smokeTexA,
      repeatX: 1.5,
      speed: -0.012,
      baseOpacity: 0.38,
      fireBias: 0.78,
      renderOrder: -7,
    }));
  }
  if (smokeTexB) {
    // 中高空绯红烟缕 + 右侧寒云带
    cloudBands.push(buildFirelitCloudBand({
      zPos: -35.2,
      yPos: 13.6,
      width: 92,
      height: 9.2,
      tex: smokeTexB,
      repeatX: 1.8,
      speed: -0.017,
      baseOpacity: 0.28,
      fireBias: 0.84,
      renderOrder: -6,
    }));
    // 谷底冷雾与火光微映飘带（严控不透明度 <= 0.12，绝不在近景糊白块）
    cloudBands.push(buildFirelitCloudBand({
      zPos: -28.6,
      yPos: 0.75,
      width: 84,
      height: 5.4,
      tex: smokeTexB,
      repeatX: 2.1,
      speed: 0.014,
      baseOpacity: 0.11,
      fireBias: 0.58,
      renderOrder: -5,
    }));
  }

  /* ==========================================================================
   * 4.5 P1-2：3D 雪坡后缘与 2D 远景火海城堡之间的中景剪影寒松灌木+微暖低雾过渡幕（z = -22.8）
   * ========================================================================== */
  const midPineTransTex = createMidgroundPineTransitionTex(THREE, tracker, 889);
  let midPineTransition = null;
  if (midPineTransTex) {
    const transGeo = createConcentricArcGeo(THREE, tracker, 68, 7.2, ARC_CENTER_Z - (-22.8), 32, 2);
    const transMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: midPineTransTex,
      color: 0xdbe6f6,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      fog: true,
    }));
    const transMesh = new THREE.Mesh(transGeo, transMat);
    transMesh.position.set(1.8, 1.65, -22.8);
    transMesh.renderOrder = -4;
    group.add(transMesh);
    midPineTransition = { mesh: transMesh, mat: transMat, baseX: 1.8 };
  }

  /* ==========================================================================
   * 5. 左翼冲天火光呼吸脉动晕 + 远方公爵府灯火/焰芯星点 + 右上银月微晕
   * ========================================================================== */
  const firePulseGlow = createFirePulseGlowMesh(THREE, tracker, {
    width: 96,
    height: 31,
    radius: ARC_CENTER_Z - (-36.0),
    centerU: 0.25,
    centerV: 0.44,
  });
  firePulseGlow.mesh.position.set(BACKDROP_BASE_X, 8.2, -36.0);
  group.add(firePulseGlow.mesh);

  const manorLightStars = createDistantManorLightStars(THREE, tracker, rng, {
    baseX: BACKDROP_BASE_X,
    zBase: -35.6,
  });
  group.add(manorLightStars.points);

  // 右上冷银满月柔和光环（使用共享 glowDisc，绝不传入 tracker.tex）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let moonHalo = null;
  if (glowTex) {
    const moonMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const moonSp = new THREE.Sprite(moonMat);
    moonSp.position.set(BACKDROP_BASE_X + 35.0, 20.2, -32.2);
    moonSp.scale.set(14.5, 14.5, 1);
    moonSp.renderOrder = -5;
    group.add(moonSp);
    moonHalo = { sprite: moonSp, mat: moonMat, baseX: BACKDROP_BASE_X + 35.0 };
  }

  /* ==========================================================================
   * 6. 高空随风斜飞细小火星余烬与柔和圆点微雪双色微粒流（P1-1）
   * ========================================================================== */
  const emberSnowStream = createFarEmberAndSnowStream(THREE, tracker, rng, 165);
  group.add(emberSnowStream.points);

  /* ==========================================================================
   * 7. 动态更新循环 update(dt, elapsed, env)（零每帧 GC，四档气候兼容）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || (meta && meta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色彩（热循环零 GC，严格对齐 world-atmosphere.js 四时雾色）
  const cNightTint = new THREE.Color(0xf6f9ff);
  const cDuskTint = new THREE.Color(0xffe6d2);
  const cDawnTint = new THREE.Color(0xdce8fa);
  const cFogNight = new THREE.Color(0x21355e);
  const cFogDusk = new THREE.Color(0xb87c74);
  const cFogDay = new THREE.Color(0xd8e8f8);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudColdNight = new THREE.Color(0x284982);
  const cCloudColdDusk = new THREE.Color(0x464b7c);
  const cCloudColdDawn = new THREE.Color(0x5d7eb2);
  const cCloudFireNight = new THREE.Color(0xff5a1f);
  const cCloudFireDusk = new THREE.Color(0xff7434);
  const cCloudFireDawn = new THREE.Color(0xd9683b);

  const cRidgeNight = new THREE.Color(0xa6c4ec);
  const cRidgeDusk = new THREE.Color(0xc8a4a6);
  const cRidgeDawn = new THREE.Color(0xcde0f8);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpFogCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor ?? 0.85, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0.15, e.windStrength ?? 0.68);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 相机水平视差平滑跟踪
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !safeDt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    const fireBreath = 0.86 + 0.10 * Math.sin(elapsed * 4.9) + 0.04 * Math.cos(elapsed * 11.7);
    const nightWeight = Math.max(0.35, night * 0.9 + dusk * 0.45);

    // 动态计算四时同步大气雾色
    tmpFogCol.copy(cFogNight);
    if (dusk > 0.01) tmpFogCol.lerp(cFogDusk, dusk * 0.72);
    if (sun > 0.01) tmpFogCol.lerp(cFogDay, sun * 0.78);
    if (lightning > 0.01) tmpFogCol.lerp(cFlash, lightning * 0.35);

    // 1. 主手绘全景弧幕动态融合（暴雪蓝夜 × 冲天火光高清晰度常亮 + 大气雾同步）
    backdropPivot.position.x = BACKDROP_BASE_X + smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, null, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cNightTint);
      if (sun > 0.01) tmpColA.lerp(cDawnTint, sun * 0.28);
      if (dusk > 0.01) tmpColA.lerp(cDuskTint, dusk * 0.34);
      const hazeMix = Math.min(0.40, 0.05 + fog * 0.32 + rain * 0.06);
      tmpColA.lerp(tmpFogCol, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.36);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // 保持暴雪夜全景庄园与火光壮阔可见度，随火势微颤呼吸并严格防过曝
      const baseEmit = 0.78 + night * 0.10 + dusk * 0.06 - fog * 0.12;
      backdrop.material.emissiveIntensity = Math.min(1.18, baseEmit * (0.96 + 0.04 * fireBreath) + lightning * 0.28);
    }

    // 1.5 同心下缘大气雾融合幕
    horizonFogVeil.mat.uniforms.uFogColor.value.copy(tmpFogCol);
    horizonFogVeil.mat.uniforms.uOpacity.value = THREE.MathUtils.clamp(
      0.24 + fog * 0.40 + rain * 0.08,
      0.16,
      0.66
    );
    horizonFogVeil.mat.uniforms.uFireGlow.value = (0.15 + nightWeight * 0.09) * fireBreath * (1.0 - fog * 0.35);
    horizonFogVeil.mesh.position.x = BACKDROP_BASE_X * 0.6 + smoothCamX * 0.22;

    // 2. 同心火映雪岭谷雾层（轻柔衬托不遮盖主殿）
    if (firelitRidge) {
      tmpColA.copy(cRidgeNight);
      if (dusk > 0.01) tmpColA.lerp(cRidgeDusk, dusk * 0.65);
      if (sun > 0.01) tmpColA.lerp(cRidgeDawn, sun * 0.55);
      tmpColA.lerp(tmpFogCol, Math.min(0.45, fog * 0.45));
      firelitRidge.mat.color.copy(tmpColA);
      firelitRidge.mat.opacity = THREE.MathUtils.clamp(
        (0.20 + fog * 0.22 + rain * 0.06) * (0.94 + 0.06 * Math.sin(elapsed * 0.55)),
        0.12,
        0.44
      );
      firelitRidge.mesh.position.x = firelitRidge.baseX + smoothCamX * 0.20;
      firelitRidge.mesh.position.y = firelitRidge.baseY + Math.sin(elapsed * 0.28) * 0.05;
    }

    // 3. 火染暴雪浓烟云带 & 谷底雪雾卷动
    tmpColA.copy(cCloudColdNight);
    if (dusk > 0.01) tmpColA.lerp(cCloudColdDusk, dusk * 0.65);
    if (sun > 0.01) tmpColA.lerp(cCloudColdDawn, sun * 0.52);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.45);

    tmpColB.copy(cCloudFireNight);
    if (dusk > 0.01) tmpColB.lerp(cCloudFireDusk, dusk * 0.55);
    if (sun > 0.01) tmpColB.lerp(cCloudFireDawn, sun * 0.45);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.75 + wind * 1.35)) % 1.0;
      if (cb.offset < 0) cb.offset += 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uColdTint.value.copy(tmpColA);
      cb.mat.uniforms.uFireTint.value.copy(tmpColB);
      cb.mat.uniforms.uFireStrength.value = cb.fireBias * fireBreath * (0.72 + nightWeight * 0.38);
      cb.mat.uniforms.uOpacity.value = THREE.MathUtils.clamp(
        cb.baseOpacity * (0.86 + fog * 0.28) + lightning * 0.08,
        0.08,
        i === 2 ? 0.14 : 0.56
      );
      cb.mesh.position.x = cb.baseX + smoothCamX * (0.22 - i * 0.04);
    }
    if (midPineTransition) {
      midPineTransition.mesh.position.x = midPineTransition.baseX + smoothCamX * 0.08;
      midPineTransition.mat.opacity = THREE.MathUtils.clamp(0.74 - fog * 0.16, 0.45, 0.82);
    }

    // 4. 左翼火海呼吸光晕 + 远景灯火/焰芯星点 + 冷月光晕（收敛加法叠加强度防止远庄园火海烧白）
    firePulseGlow.mat.uniforms.uTime.value = elapsed;
    firePulseGlow.mat.uniforms.uWind.value = wind;
    firePulseGlow.mat.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.36 + night * 0.20 + dusk * 0.10) * fireBreath * (1.0 - fog * 0.24),
      0.18,
      0.62
    );
    firePulseGlow.mesh.position.x = BACKDROP_BASE_X + smoothCamX * 0.35;

    manorLightStars.material.uniforms.uTime.value = elapsed;
    manorLightStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.38 + night * 0.26 + dusk * 0.14) * fireBreath * (1.0 - fog * 0.32),
      0.18,
      0.72
    );
    manorLightStars.points.position.x = smoothCamX * 0.34;

    if (moonHalo) {
      const moonPulse = 0.88 + 0.12 * Math.sin(elapsed * 0.85);
      moonHalo.mat.opacity = THREE.MathUtils.clamp(
        (0.18 + night * 0.24) * (1.0 - fog * 0.50) * moonPulse + lightning * 0.22,
        0.04,
        0.52
      );
      moonHalo.sprite.position.x = moonHalo.baseX + smoothCamX * 0.36;
    }

    // 5. 高空斜飞火星余烬与暴雪雪沫双色流
    emberSnowStream.material.uniforms.uTime.value = elapsed;
    emberSnowStream.material.uniforms.uWind.value = wind;
    emberSnowStream.material.uniforms.uEmberIntensity.value = THREE.MathUtils.clamp(
      (0.58 + night * 0.22 + dusk * 0.10) * fireBreath,
      0.28,
      0.88
    );
    emberSnowStream.material.uniforms.uSnowIntensity.value = THREE.MathUtils.clamp(
      0.56 + rain * 0.42 + fog * 0.22,
      0.30,
      1.05
    );
  }

  function dispose() {
    for (let i = 0; i < maskedObjects.length; i++) {
      try {
        maskedObjects[i].obj.visible = maskedObjects[i].prevVisible;
      } catch (_) {}
    }
    maskedObjects.length = 0;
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
 * js/world3d/layers/manor_escape_night/near.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 前景框景与中景地貌精修层（R2 + R3 + R4 + R6 + R7）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与四机位零遮挡铁律：
 *   - R2 前景电影级框景（z > walkBounds.maxZ = 3.0）：左右对称暴雪压折断枝雪松、锯齿挂雪枯枝、
 *        低矮残损雪地木栅栏（InstancedMesh 合批）、前景斜掠暖橙火星与风雪丝带；严留中央雪径与四机位视野。
 *   - R3 中景石构解积木化：为密道岩门与庄园外围断壁叠加风化哥特尖拱石框（H.createExtrudedGothicArch）、
 *        PBR ashlar 凹凸/粗糙度贴图、积雪压檐与半透明冰凌，中轴火光庄园视野完全畅通。
 *   - R4 地坪、半冻黑冰水洼与接触阴影：4 处黑冰融雪水洼（H.createWetPuddleMirror，冷月蓝与远火橙双色微映 +
 *        踏水涟漪）、雪辙路缘石修边，以及全场景松树/巨石/石碑/断木/出口接触阴影彻底去悬浮。
 *   - R6 & R7 猎猎作响的深蓝残旗、低矮覆雪冷杉灌丛、双色雪沫/火星体积光尘。
 */

function sampleGroundY(wx, wz) {
  let y = 0;
  if (wz < -2.65) {
    const d = -2.65 - wz;
    const viewNotch = Math.exp(-Math.pow((wx - 1.8) / 6.8, 2));
    y += Math.min(2.6, d * 0.24) * (1.0 - viewNotch * 0.72);
    if (wz < -6.2) y -= (-6.2 - wz) * 0.18 * viewNotch;
  } else if (wz > 3.25) {
    y += Math.min(1.4, (wz - 3.25) * 0.22);
  }
  if (wx < -19.6) {
    y += Math.min(3.8, (-19.6 - wx) * 0.42);
  }
  const pathMask = (wz >= -2.55 && wz <= 3.15 && wx >= -19.5 && wx <= 19.6) ? 0.1 : 1.0;
  y += (Math.sin(wx * 0.38 + wz * 0.55) * 0.14 + Math.cos(wx * 0.82 - wz * 0.45) * 0.07) * pathMask;
  return y;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 构建连续平滑渐细树干/枝干几何（Bishop 平行传输标架、底部板根扩张与树皮纵沟，杜绝双圆柱阶梯接缝）
 */
function buildTaperedBarkSplineGeo(THREE, curve, rStart, rEnd, tubularSegs = 14, radialSegs = 10, rootFlare = 0, seedPhase = 0) {
  const tSegs = Math.max(4, tubularSegs);
  const rSegs = Math.max(6, radialSegs);
  const ringVerts = rSegs + 1;
  const rings = tSegs + 1;
  const positions = new Float32Array((rings * ringVerts + 1) * 3);
  const uvs = new Float32Array((rings * ringVerts + 1) * 2);
  const indices = [];

  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const lastP = new THREE.Vector3();
  const lastT = new THREE.Vector3(0, 1, 0);
  const curveLen = Math.max(0.2, curve.getLength());
  const uvScaleV = curveLen / Math.max(0.18, rStart * Math.PI * 2);

  for (let i = 0; i <= tSegs; i++) {
    const t = i / tSegs;
    curve.getPoint(t, P);
    curve.getTangent(t, T);
    if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
    else T.normalize();

    if (i === 0) {
      if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
      else tmp.set(1, 0, 0);
      N.crossVectors(tmp, T).normalize();
      B.crossVectors(T, N).normalize();
    } else {
      N.addScaledVector(T, -N.dot(T));
      if (N.lengthSq() < 1e-10) {
        if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
        else tmp.set(1, 0, 0);
        N.crossVectors(tmp, T).normalize();
      } else {
        N.normalize();
      }
      B.crossVectors(T, N).normalize();
    }

    if (i === tSegs) {
      lastP.copy(P);
      lastT.copy(T);
    }

    const baseR = rStart * Math.pow(Math.max(0.05, rEnd / rStart), Math.pow(t, 0.9));
    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      let rad = baseR * (1.0 + 0.04 * Math.sin(t * Math.PI * 3.0 + seedPhase));
      if (rootFlare > 0 && t < 0.34) {
        const ft = 1.0 - t / 0.34;
        const lobe = 0.5 + 0.5 * Math.cos(theta * 5.0 + seedPhase);
        rad *= 1.0 + rootFlare * ft * ft * ft * (0.45 + 0.85 * lobe);
      }
      const furrow = Math.sin(theta * 6.0 + t * 2.2 + seedPhase) * 0.045;
      rad = Math.max(0.006, rad * (1.0 + furrow));

      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const vi = i * ringVerts + j;
      positions[vi * 3] = P.x + (N.x * c + B.x * s) * rad;
      positions[vi * 3 + 1] = P.y + (N.y * c + B.y * s) * rad;
      positions[vi * 3 + 2] = P.z + (N.z * c + B.z * s) * rad;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = t * uvScaleV;
    }
  }

  for (let i = 0; i < tSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const tipIdx = rings * ringVerts;
  positions[tipIdx * 3] = lastP.x + lastT.x * Math.min(rEnd * 0.6, 0.06);
  positions[tipIdx * 3 + 1] = lastP.y + lastT.y * Math.min(rEnd * 0.6, 0.06);
  positions[tipIdx * 3 + 2] = lastP.z + lastT.z * Math.min(rEnd * 0.6, 0.06);
  uvs[tipIdx * 2] = 0.5;
  uvs[tipIdx * 2 + 1] = uvScaleV;
  const lastStart = tSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(lastStart + j, tipIdx, lastStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建贴地柔和风吹哑光雪坡环裙 / 贴合石檐垂雪帽（零光滑球蛋）
 */
function createMatteSnowCollarGeo(THREE, seed, rx, rz, h = 0.16) {
  const geo = new THREE.PlaneGeometry(rx * 2, rz * 2, 14, 14);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / rx;
    const nz = z / rz;
    const r2 = nx * nx + nz * nz;
    const ang = Math.atan2(nz, nx);
    const asym = 1.0 + 0.15 * Math.sin(ang * 2.0 + seed) + 0.08 * Math.cos(ang * 3.0 - seed);
    const mound = Math.max(0, 1.0 - r2 / (asym * asym));
    pos.setY(i, -0.02 + Math.pow(mound, 1.55) * h);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createOverhangingSnowCapGeo(THREE, width, depth, thickness = 0.16, seed = 1.0) {
  const geo = new THREE.BoxGeometry(width + 0.12, thickness, depth + 0.12, 10, 3, 10);
  const pos = geo.attributes.position;
  const hw = (width + 0.12) * 0.5;
  const hd = (depth + 0.12) * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.min(1, Math.abs(x) / Math.max(0.01, hw));
    const az = Math.min(1, Math.abs(z) / Math.max(0.01, hd));
    const edge = Math.max(ax, az);
    const drift = Math.sin(x * 3.6 + seed) * 0.022 + Math.cos(z * 4.1 - seed) * 0.018;
    if (y > 0) {
      // 顶面自然微拱并向迎风侧倾斜，边缘收薄
      const crown = (1.0 - edge * edge) * thickness * 0.42;
      pos.setY(i, y + crown + drift - edge * edge * thickness * 0.35);
    } else {
      // 下缘形成贴檐微垂雪唇（自然覆盖石檐，绝不鼓成圆面包）
      const lip = edge > 0.72 ? -0.038 * (edge - 0.72) / 0.28 * (0.65 + 0.35 * Math.sin(x * 7.5 + z * 6.0 + seed)) : 0;
      pos.setY(i, y + lip);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createAngularCurbSlateGeo(THREE, seed = 13.7) {
  // P0-3：自然棱角风化薄石片（彻底替换光滑圆球黑豆！）
  const raw = new THREE.IcosahedronGeometry(0.42, 1);
  const geo = raw.index && raw.toNonIndexed ? raw.toNonIndexed() : raw;
  if (geo !== raw) raw.dispose();
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const n = 0.85 + Math.abs(Math.sin(x * 5.1 + seed) * Math.cos(z * 4.3 - seed)) * 0.34;
    x *= n;
    z *= n * 0.78;
    y = y < -0.10 ? -0.10 + (y + 0.10) * 0.2 : y * 0.42 * n;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createBeveledFenceSnowGeo(THREE, seed = 5.4) {
  // P0-3 + P1-4：替换木栅栏上的 SphereGeometry 塑料球雪帽，改为不规则多面起伏压雪块
  const geo = new THREE.BoxGeometry(1.0, 1.0, 1.0, 5, 2, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const edge = Math.max(Math.abs(x) * 2.0, Math.abs(z) * 2.0);
    const wave = Math.sin(x * 6.8 + seed) * 0.14 + Math.cos(z * 7.2 - seed) * 0.10;
    if (y > 0) {
      y = y * (1.0 - edge * edge * 0.45) + wave;
    } else {
      y = y - (edge > 0.7 ? 0.16 * (0.5 + 0.5 * Math.sin(x * 9.0 + seed)) : 0);
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createChamferedStoneGeo(THREE, w, h, d, bevel = 0.025) {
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

function createFacetedTimberPostGeo(THREE) {
  const profile = [
    new THREE.Vector2(0.002, -0.50),
    new THREE.Vector2(0.088, -0.50),
    new THREE.Vector2(0.084, -0.20),
    new THREE.Vector2(0.076, 0.34),
    new THREE.Vector2(0.080, 0.38),
    new THREE.Vector2(0.068, 0.42),
    new THREE.Vector2(0.066, 0.46),
    new THREE.Vector2(0.028, 0.50),
    new THREE.Vector2(0.002, 0.515),
  ];
  const geo = new THREE.LatheGeometry(profile, 8);
  geo.rotateY(Math.PI / 8);
  geo.computeVertexNormals();
  return geo;
}

/**
 * P1-3 + P0-7：定制有机不规则半冻黑冰水洼（多八度 FBM 域扭曲有机轮廓 + 微冰裂纹 + 深蓝冰底 +
 * 迎火侧暖琥珀/橙红流动倒影，彻底告别规整椭圆贴纸白边与任何下雨白环扩散涟漪！）
 */
function createOrganicBlackIcePuddle(THREE, tracker, { x, z, rx, rz, baseOp = 0.84, fireBias = 0.52, seed = 19 }) {
  const spanX = rx * 2.45;
  const spanZ = rz * 2.45;
  const geo = tracker.geo(new THREE.PlaneGeometry(spanX, spanZ, 22, 14));
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const baseGy = sampleGroundY(x, z);
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const gy = sampleGroundY(x + lx, z + lz);
    pos.setY(i, (gy - baseGy) + 0.019);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed * 1.37 },
      uBaseOpacity: { value: baseOp },
      uFireBias: { value: fireBias },
      uFirePulse: { value: 0.9 },
      uNight: { value: 0.85 },
      uStepGlow: { value: 0.0 },
      uStepPos: { value: new THREE.Vector2(0.0, 0.0) },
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
      uniform float uSeed;
      uniform float uBaseOpacity;
      uniform float uFireBias;
      uniform float uFirePulse;
      uniform float uNight;
      uniform float uStepGlow;
      uniform vec2 uStepPos;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7) + uSeed);
        p += dot(p, p + 34.5);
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

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p = p * 2.07 + vec2(1.7, -1.3);
          a *= 0.5;
        }
        return v;
      }

      // 细微冰面折线裂纹距离场（Voronoi 细胞脊）
      float iceCrack(vec2 p) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float d1 = 8.0;
        float d2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(19.3, 7.1)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < d1) {
              d2 = d1;
              d1 = d;
            } else if (d < d2) {
              d2 = d;
            }
          }
        }
        float edgeDist = sqrt(d2) - sqrt(d1);
        return 1.0 - smoothstep(0.007, 0.036, edgeDist);
      }

      void main() {
        vec2 q = (vUv - 0.5) * 2.0; // -1 .. +1
        // 域扭曲有机边缘噪波（彻底消除任何规整椭圆与贴纸白边！）
        vec2 warp = vec2(
          fbm(q * 2.4 + vec2(uSeed * 0.3, 1.2)),
          fbm(q * 2.4 + vec2(-2.1, uSeed * 0.5))
        ) - 0.5;
        vec2 qOrg = q + warp * 0.44;
        float ang = atan(qOrg.y, qOrg.x);
        float lobe = 0.74
          + 0.13 * sin(ang * 2.0 + uSeed)
          + 0.09 * cos(ang * 3.0 - uSeed * 1.4)
          + 0.06 * sin(ang * 5.0 + uSeed * 0.7);
        float dist = length(qOrg) / lobe;

        // 柔和自然融雪冰缘羽化
        float bodyMask = 1.0 - smoothstep(0.74, 1.00, dist);
        if (bodyMask < 0.004) discard;

        // 清晰深邃的黑冰深海蓝底色 + 中心更深邃
        float depthFrac = smoothstep(1.0, 0.18, dist);
        vec3 colDeepIce = vec3(0.032, 0.072, 0.165);
        vec3 colMidIce  = vec3(0.085, 0.175, 0.345);
        vec3 colEdgeFrost = vec3(0.56, 0.72, 0.88);
        vec3 baseCol = mix(colMidIce, colDeepIce, depthFrac);

        // 边缘极薄自然霜晶过渡带（无生硬白线！）
        float frostBand = smoothstep(0.62, 0.92, dist) * (0.45 + 0.55 * fbm(vWorldPos.xz * 4.2));
        baseCol = mix(baseCol, colEdgeFrost, frostBand * 0.46);

        // 冰面微裂纹脉络（细腻低饱和冰丝裂纹，自然透亮绝不糊成白网格！）
        float crackA = iceCrack(vWorldPos.xz * 2.15 + warp * 0.62);
        float crackB = iceCrack(vWorldPos.xz * 4.40 - warp * 0.40) * 0.38;
        float cracks = clamp(crackA * 0.68 + crackB, 0.0, 1.0) * smoothstep(0.96, 0.32, dist);
        baseCol += vec3(0.42, 0.66, 0.88) * cracks * 0.145;

        // 视角菲涅尔反射与远方火海暖橙红细碎倒影（零雨滴白环！）
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.22 + 0.78 * pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 2.4);
        float waveA = sin(vWorldPos.x * 5.4 + vWorldPos.z * 3.8 + uTime * 0.9 + uSeed);
        float waveB = cos(vWorldPos.x * 9.2 - vWorldPos.z * 7.6 - uTime * 1.1);
        float glintTex = smoothstep(0.12, 0.95, 0.5 + 0.32 * waveA + 0.24 * waveB + fbm(vWorldPos.xz * 3.6 + vec2(0.0, uTime * 0.12)) * 0.5);

        // 左半与偏北面承接远方燃烧公爵府的暖橙红倒影，右半面映出冷银月光
        float fireSide = smoothstep(0.52, -0.58, q.x) * smoothstep(0.62, -0.45, q.y);
        float fireShimm = glintTex * (0.58 + 0.42 * pow(max(0.0, waveA * waveB), 1.6));
        vec3 cFireDeep = vec3(0.88, 0.26, 0.08);
        vec3 cFireWarm = vec3(1.00, 0.58, 0.20);
        vec3 fireRefl = mix(cFireDeep, cFireWarm, smoothstep(0.28, 0.85, fireShimm))
          * fireSide * fireShimm * uFireBias * uFirePulse * (0.48 + 0.42 * uNight) * fresnel;

        float moonSide = smoothstep(-0.35, 0.78, q.x);
        vec3 moonRefl = vec3(0.42, 0.68, 0.96) * moonSide * (0.28 + 0.45 * glintTex) * fresnel * 0.34;

        // 仅在玩家踩踏时产生极柔微青冰面颤光（绝无下雨白环！）
        float stepDist = length(q - uStepPos);
        float stepShimmer = exp(-stepDist * stepDist * 14.0) * uStepGlow * 0.28;

        vec3 finalCol = baseCol + fireRefl + moonRefl + vec3(0.55, 0.82, 1.0) * stepShimmer;
        float alpha = clamp(bodyMask * uBaseOpacity * (0.76 + 0.24 * depthFrac), 0.0, 0.92);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, baseGy, z);
  mesh.renderOrder = 2;
  return { mesh, material: mat };
}

/**
 * 构建前景深度带斜飞的细小暖橙拉丝火星余烬 + 细腻圆点微雪（P1-1：尺寸缩至原 35%，零十字星芒）
 */
function createForegroundEmberSnowSweep(THREE, tracker, rng, count = 74) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count * 3);

  const cEmber1 = new THREE.Color(0xff5e1a);
  const cEmber2 = new THREE.Color(0xff9f38);
  const cEmber3 = new THREE.Color(0xffe082);
  const cSnow1 = new THREE.Color(0xe0f2fe);
  const cSnow2 = new THREE.Color(0x93c5fd);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const isEmber = i < Math.floor(count * 0.50);
    positions[i * 3] = (rng() - 0.5) * 32;
    positions[i * 3 + 1] = 0.4 + rng() * 5.8;
    positions[i * 3 + 2] = 3.55 + rng() * 4.4;

    if (isEmber) {
      const p = rng();
      tmpCol.copy(p < 0.35 ? cEmber1 : p < 0.78 ? cEmber2 : cEmber3);
      sizes[i] = 3.0 + rng() * 4.2;
    } else {
      tmpCol.copy(rng() > 0.4 ? cSnow1 : cSnow2);
      sizes[i] = 2.0 + rng() * 2.8;
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
    seeds[i * 3] = rng();
    seeds[i * 3 + 1] = 0.75 + rng() * 0.9;
    seeds[i * 3 + 2] = isEmber ? 1.0 : 0.0;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.72 },
      uIntensity: { value: 0.72 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uWind;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;

      void main() {
        float phase = aSeed.x;
        float spd = aSeed.y;
        float isEmber = aSeed.z;
        vKind = isEmber;
        vColor = aColor;

        vec3 p = position;
        float w = 0.6 + uWind * 1.3;
        if (isEmber > 0.5) {
          float cyc = fract(phase + uTime * 0.11 * spd * w);
          p.x = mix(-18.0, 18.0, cyc);
          p.y = 0.45 + fract(phase * 1.7 + cyc * 0.55) * 5.2 + sin(uTime * 3.2 + phase * 19.0) * 0.35;
          vAlpha = sin(cyc * 3.14159) * (0.64 + 0.32 * sin(uTime * 10.5 + phase * 24.0));
        } else {
          float cyc = fract(phase + uTime * 0.16 * spd * w);
          p.x = mix(19.0, -19.0, cyc);
          p.y = 6.4 - fract(phase * 1.3 + cyc * 0.85) * 6.0;
          vAlpha = sin(cyc * 3.14159) * 0.56;
        }

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(2.5, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (9.5 / dist), 1.4, 8.2);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vKind;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        vec2 shaped = vKind > 0.5 ? vec2(c.x * 0.88 + c.y * 0.48, (-c.x * 0.48 + c.y * 0.88) * 2.2) : c;
        float d = length(shaped);
        if (d > 0.5) discard;
        float halo = smoothstep(0.5, 0.06, d);
        float hot = exp(-d * d * 28.0);
        float a = clamp((halo * 0.52 + hot * 0.55) * vAlpha * uIntensity, 0.0, 0.88);
        gl_FragColor = vec4(mix(vColor, vec3(1.0, 0.96, 0.88), hot * 0.38), a);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'manor_escape_night_near_layer';
  const rng = makeSeededRng(20260491);

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -20, maxX: 20, minZ: -2.4, maxZ: 3.0,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.54; // 3.54（贴合南侧雪坡前沿，不侵占步行区）

  // 共享 PBR 凹凸与粗糙度贴图（严禁传入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const glowTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // P0-2：月光冷褐松树皮材质（接入古木树皮 PBR，提亮暗部色阶杜绝 #060608 死黑电线杆！）
  let barkDiffTex = null;
  try {
    if (worldTex && typeof worldTex.bark === 'function') {
      const bRaw = worldTex.bark('ancient');
      barkDiffTex = bRaw && bRaw.isTexture ? bRaw : (bRaw && bRaw.map) || null;
    }
  } catch (_) {
    barkDiffTex = null;
  }
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: barkDiffTex ? 0x8e796b : 0x675447,
    ...(barkDiffTex ? { map: barkDiffTex } : {}),
    bumpMap: bumpWood,
    bumpScale: 0.030,
    roughnessMap: roughWood,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const splinterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e6b4c,
    bumpMap: bumpWood,
    bumpScale: 0.018,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x677790,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.78,
    metalness: 0.07,
  }));

  const darkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b5b74,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.07,
  }));

  // P0-3：纯粹哑光自然风雪材质（roughness 0.90 >= 0.82，极低镜面高光，彻底禁用肥皂光泽）
  const snowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3effc,
    roughness: 0.90,
    metalness: 0.01,
  }));

  // P1-2：晶莹纤细半透明冰凌材质（彻底告别粗钝白鲨牙）
  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe2f5ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.10,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2432,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughness: 0.42,
    metalness: 0.84,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const maskedBaseEntries = [];
  const shiftedBaseEntries = [];

  // 辅助函数：挂一排纤细晶透冰棱（针状比例 r = 0.014）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.014, 1.0, 6));
  icicleGeo.rotateX(Math.PI);
  function addIcicleRow(parent, x0, x1, y, z, count, lenMin = 0.16, lenMax = 0.40) {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0.5;
      const len = lenMin + rng() * (lenMax - lenMin);
      const ic = new THREE.Mesh(icicleGeo, icicleMat);
      ic.position.set(x0 + (x1 - x0) * t + (rng() - 0.5) * 0.04, y - len * 0.48, z + (rng() - 0.5) * 0.03);
      const radSc = 0.65 + rng() * 0.45;
      ic.scale.set(radSc, len, radSc);
      parent.add(ic);
    }
  }

  /* ==========================================================================
   * 【一】R2 前景电影级框景（z > walkBounds.maxZ，严格避开中央雪径与四机位视线）
   *   1. 左右对称暴雪压折断枝雪松主干 + 锯齿挂雪枯枝 + snowPine 叶簇
   *   2. 南坡残损低矮木栅栏分段（InstancedMesh 合批）
   *   3. 前景斜飞暖橙余烬与暴雪飞雪丝带
   * ========================================================================== */

  // P0-2：连续平滑渐细松干 + 自然覆雪寒松繁茂枝叶框景（彻底消灭阶梯双圆柱与白 PVC 管！）
  function addBrokenSnowPineWing({ x, z, dirSign, trunkH = 6.2, reach = 2.45, seedBase = 101 }) {
    const gy = sampleGroundY(x, z);
    const wing = new THREE.Group();
    wing.position.set(x, gy - 0.14, z);

    // 1. 一体成型有机弯弧渐细树干（带底部板根扩张 + 树皮沟壑，绝无两段圆柱错位）
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.18, 0),
      new THREE.Vector3(dirSign * 0.18, trunkH * 0.30, -0.04),
      new THREE.Vector3(dirSign * 0.44, trunkH * 0.66, -0.12),
      new THREE.Vector3(dirSign * 0.62, trunkH * 0.98, -0.18),
    ]);
    const trunkMesh = new THREE.Mesh(
      tracker.geo(buildTaperedBarkSplineGeo(THREE, trunkCurve, 0.33, 0.12, 16, 12, 0.58, seedBase * 0.37)),
      barkMat
    );
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    wing.add(trunkMesh);

    // 顶端自然劈裂折茬（紧贴树干顶端延伸）
    const topPt = trunkCurve.getPoint(0.98);
    for (let s = 0; s < 3; s++) {
      const sh = 0.32 + s * 0.12;
      const splinter = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.038, sh, 6)),
        s === 1 ? splinterWoodMat : barkMat
      );
      splinter.position.set(
        topPt.x + (s - 1) * 0.045,
        topPt.y + sh * 0.35,
        topPt.z + (s % 2) * 0.04
      );
      splinter.rotation.z = -dirSign * 0.14 + (s - 1) * 0.18;
      wing.add(splinter);
    }

    // 根部哑光贴地风雪环裙 + 接触阴影
    const rootSnow = new THREE.Mesh(
      tracker.geo(createMatteSnowCollarGeo(THREE, seedBase + 1.9, 1.08, 0.96, 0.24)),
      snowMat
    );
    rootSnow.position.y = 0.08;
    wing.add(rootSnow);

    const sh = H.createContactShadowDecal(tracker, { w: 2.35, d: 2.15, opacity: 0.46, y: 0.14 });
    wing.add(sh);

    // 2. 向画面边缘优雅伸展的渐细寒松主侧枝 + 丰满多层雪松针叶枝簇（彻底移除白色 PVC 管！）
    const boughOrigin = trunkCurve.getPoint(0.76);
    const boughPivot = new THREE.Group();
    boughPivot.position.copy(boughOrigin);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.06, 0.04),
      new THREE.Vector3(dirSign * reach * 0.36, -0.06, -0.08),
      new THREE.Vector3(dirSign * reach * 0.72, -0.28, -0.20),
      new THREE.Vector3(dirSign * reach, -0.34, -0.28),
    ]);
    const mainBough = new THREE.Mesh(
      tracker.geo(buildTaperedBarkSplineGeo(THREE, mainCurve, 0.082, 0.018, 12, 8, 0, seedBase + 5.1)),
      barkMat
    );

    const forkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.28, -0.02, -0.06),
      new THREE.Vector3(dirSign * reach * 0.54, -0.46, -0.22),
      new THREE.Vector3(dirSign * reach * 0.76, -0.72, -0.32),
    ]);
    const forkBough = new THREE.Mesh(
      tracker.geo(buildTaperedBarkSplineGeo(THREE, forkCurve, 0.052, 0.014, 10, 7, 0, seedBase + 9.3)),
      barkMat
    );
    boughPivot.add(mainBough, forkBough);

    // 稀疏纤细晶透冰凌微饰
    addIcicleRow(boughPivot, dirSign * reach * 0.26, dirSign * reach * 0.74, -0.22, -0.18, 3, 0.14, 0.28);

    // 3. 三组错落饱满的覆雪寒松针叶枝冠（自然托覆松枝，完全隐藏枯棍感）
    const pineClusterShoulder = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.35,
      height: 1.52,
      depth: 1.48,
      layers: 7,
      swayAmp: 0.048,
      seed: seedBase + 0,
      withShadow: false,
    });
    pineClusterShoulder.position.set(dirSign * reach * 0.16, 0.12, -0.06);

    const pineClusterA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.65,
      height: 1.68,
      depth: 1.55,
      layers: 8,
      swayAmp: 0.058,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineClusterA.position.set(dirSign * reach * 0.62, -0.16, -0.18);

    const pineClusterB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.05,
      height: 1.38,
      depth: 1.25,
      layers: 6,
      swayAmp: 0.064,
      seed: seedBase + 2,
      withShadow: false,
    });
    pineClusterB.position.set(dirSign * reach * 0.34, -0.78, -0.26);

    boughPivot.add(pineClusterShoulder, pineClusterA, pineClusterB);
    foliageAnimators.push(pineClusterShoulder, pineClusterA, pineClusterB);
    wing.add(boughPivot);
    group.add(wing);

    boughSwayers.push({ pivot: boughPivot, seed: seedBase * 0.67, dirSign });
  }

  // P0-2：将左侧前景寒松彻底退让至极左画框外缘 x = -12.85（校准 spawns.default[0] = -4.2），绝不切割画面左 1/3！
  addBrokenSnowPineWing({ x: -12.85, z: 5.85, dirSign: 1, trunkH: 6.1, reach: 2.20, seedBase: 111 });
  addBrokenSnowPineWing({ x: 11.40, z: 5.85, dirSign: -1, trunkH: 6.2, reach: 2.20, seedBase: 211 });
  // 东西远端漫游框景雪松
  addBrokenSnowPineWing({ x: -19.4, z: 5.45, dirSign: 1, trunkH: 5.8, reach: 2.10, seedBase: 311 });
  addBrokenSnowPineWing({ x: 19.2, z: 5.35, dirSign: -1, trunkH: 5.9, reach: 2.10, seedBase: 411 });

  // P1-4 + P0-4 #6：南坡厚实残损雪地木栅栏分段（加粗截面 + 锯齿木纹断茬 + 哑光多面覆雪 + 彻底消除断柱悬空上横梁！）
  const fenceBays = [
    [-18.6, -14.8],
    [-12.6, -8.2],
    [4.4, 9.0],
    [11.4, 15.6],
  ];
  const postList = [];
  const splinterTipList = [];
  const railList = [];
  const snowCapList = [];
  const bracketList = [];

  for (let b = 0; b < fenceBays.length; b++) {
    const [x0, x1] = fenceBays[b];
    const span = x1 - x0;
    const postCount = Math.max(3, Math.round(span / 1.35) + 1);
    const step = span / (postCount - 1);
    const bayPosts = [];

    for (let i = 0; i < postCount; i++) {
      const px = x0 + i * step;
      const pz = fgEdgeZ + (rng() - 0.5) * 0.12;
      const gy = sampleGroundY(px, pz);
      const broken = (i === 1 && b % 2 === 0);
      const h = broken ? 0.54 + rng() * 0.10 : 0.82 + rng() * 0.12;
      const tiltZ = (rng() - 0.5) * 0.16 + (broken ? 0.12 : 0);
      const tiltX = (rng() - 0.5) * 0.08;
      bayPosts.push({ x: px, y: gy, z: pz, h, broken, tiltZ });
      postList.push({ x: px, y: gy + h * 0.44, z: pz, h: h + 0.18, rx: tiltX, rz: tiltZ });

      const topX = px - Math.sin(tiltZ) * h * 0.48;
      if (broken) {
        // 断柱暴露浅棕木纹劈裂斜茬（P1-4）
        splinterTipList.push({ x: topX, y: gy + h * 0.90, z: pz, rx: tiltX + 0.12, rz: tiltZ + 0.18, sx: 0.072, sy: 0.18, sz: 0.068 });
        snowCapList.push({ x: topX + 0.015, y: gy + h * 0.92, z: pz, sx: 0.15, sy: 0.055, sz: 0.15, rz: tiltZ + 0.22 });
      } else {
        snowCapList.push({ x: topX, y: gy + h * 0.93, z: pz, sx: 0.19, sy: 0.072, sz: 0.18, rz: tiltZ });
      }
    }

    for (let i = 0; i < postCount - 1; i++) {
      const p0 = bayPosts[i];
      const p1 = bayPosts[i + 1];
      const midX = (p0.x + p1.x) * 0.5;
      const midZ = (p0.z + p1.z) * 0.5;
      const midY = sampleGroundY(midX, midZ);
      const anyBroken = p0.broken || p1.broken;
      const dropTop = anyBroken || (b === 2 && i === 1) || (b === 3 && i === 2);

      // 上横梁：遇到断柱时绝不悬空飘在上方，而是沿斜角稳稳一端搭柱、一端斜扎雪地！
      if (!anyBroken) {
        const y0 = p0.y + (dropTop ? 0.64 : 0.70);
        const y1 = p1.y + (dropTop ? 0.22 : 0.70);
        const dx = p1.x - p0.x;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy) * 1.02;
        const rz = Math.atan2(dy, dx);
        railList.push({
          x: midX,
          y: (y0 + y1) * 0.5,
          z: midZ + 0.04,
          len,
          rz,
        });
        if (!dropTop) {
          snowCapList.push({
            x: midX,
            y: (y0 + y1) * 0.5 + 0.062,
            z: midZ + 0.04,
            sx: len * 0.88,
            sy: 0.058,
            sz: 0.095,
            rz,
          });
        }
        bracketList.push({ x: p0.x, y: y0, z: p0.z + 0.075 });
      } else {
        // 断柱侧的折断上横梁斜落入雪（带断面木茬）
        const goodP = p0.broken ? p1 : p0;
        const dirToBroken = p0.broken ? -1 : 1;
        const yStart = goodP.y + 0.66;
        const xEnd = goodP.x + dirToBroken * step * 0.62;
        const yEnd = sampleGroundY(xEnd, midZ) + 0.03;
        const dx = xEnd - goodP.x;
        const dy = yEnd - yStart;
        const len = Math.hypot(dx, dy);
        const rz = Math.atan2(dy, dx);
        railList.push({
          x: (goodP.x + xEnd) * 0.5,
          y: (yStart + yEnd) * 0.5,
          z: midZ + 0.04,
          len,
          rz,
        });
        bracketList.push({ x: goodP.x, y: yStart, z: goodP.z + 0.075 });
      }

      // 下横梁始终连接两根柱身中下部（离地 0.32m，绝不悬空！）
      const ly0 = p0.y + 0.32;
      const ly1 = p1.y + 0.32;
      const ldx = p1.x - p0.x;
      const ldy = ly1 - ly0;
      railList.push({
        x: midX,
        y: (ly0 + ly1) * 0.5,
        z: midZ + 0.03,
        len: Math.hypot(ldx, ldy) * 1.02,
        rz: Math.atan2(ldy, ldx),
      });
    }
  }

  const tmpObj = new THREE.Object3D();
  function buildInst(geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i]);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    return inst;
  }

  buildInst(createFacetedTimberPostGeo(THREE), barkMat, postList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(it.rx, 0, it.rz);
    o.scale.set(1, it.h, 1);
  });
  buildInst(new THREE.ConeGeometry(1.0, 1.0, 5), splinterWoodMat, splinterTipList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(it.rx, 0, it.rz);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInst(createChamferedStoneGeo(THREE, 1.0, 0.092, 0.072, 0.014), splinterWoodMat, railList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, 0, it.rz);
    o.scale.set(it.len, 1, 1);
  });
  buildInst(createBeveledFenceSnowGeo(THREE, 5.4), snowMat, snowCapList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, 0, it.rz);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInst(createChamferedStoneGeo(THREE, 0.115, 0.056, 0.044, 0.008), ironMat, bracketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 前景斜飞细小火星余烬与微圆点飘雪丝带（P1-1）
  const fgSweep = createForegroundEmberSnowSweep(THREE, tracker, rng, 74);
  group.add(fgSweep.points);

  /* ==========================================================================
   * 【二】R3 中景石墙残构与密道古石界门解积木化（H.createExtrudedGothicArch + PBR 凹凸 + 积雪冰凌）
   * ========================================================================== */

  // P0-1：左侧密道石暗门外覆斜角风化哥特拱框与积雪压檐（可逆隐藏基底重叠圆拱/门框柱，并统一按 sampleGroundY 抬高消除穿模与埋地）
  const secretGroundY = sampleGroundY(-20.4, -0.75);
  if (built && built.group && Array.isArray(built.group.children)) {
    for (let i = 0; i < built.group.children.length; i++) {
      const ch = built.group.children[i];
      if (!ch || !ch.isGroup) continue;
      const isSecretGroup = ch.name === 'secret_door_group'
        || (Math.abs(ch.position.x + 20.4) < 0.65 && Math.abs(ch.position.z + 0.75) < 0.65);
      if (!isSecretGroup) continue;

      if (Math.abs(ch.position.y - secretGroundY) > 0.001) {
        shiftedBaseEntries.push({ obj: ch, prevY: ch.position.y });
        ch.position.y = secretGroundY;
      }
      for (let j = 0; j < ch.children.length; j++) {
        const sub = ch.children[j];
        if (!sub || !sub.isMesh) continue;
        const geoType = sub.geometry ? sub.geometry.type : '';
        const params = sub.geometry && sub.geometry.parameters ? sub.geometry.parameters : null;
        const isBaseArch = Boolean(sub.userData && sub.userData.isSecretBaseArch)
          || geoType === 'TorusGeometry'
          || (geoType === 'BoxGeometry' && params && Math.abs(params.width - 0.46) < 0.05 && Math.abs(params.height - 2.3) < 0.12);
        const isBaseVine = Boolean(sub.userData && sub.userData.isSecretBaseVine)
          || (geoType === 'CylinderGeometry' && params
            && Math.abs((params.radiusTop || 0) - 0.03) < 0.008
            && Math.abs((params.radiusBottom || 0) - 0.015) < 0.008);
        if (isBaseArch || isBaseVine) {
          maskedBaseEntries.push({ obj: sub, prevVisible: sub.visible });
          sub.visible = false;
        }
      }
      break;
    }
  }

  const secretArchWrap = new THREE.Group();
  secretArchWrap.position.set(-20.4, secretGroundY, -0.75);
  secretArchWrap.rotation.y = Math.PI * 0.42;

  // 深入雪坡的哥特石门槛基座与前出踏步石阶（彻底消除抬高后的北侧底缝与埋地感）
  const secretPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.24, 0.56, 1.48)), darkStoneMat);
  secretPlinth.position.set(0, -0.25, 0.42);
  secretPlinth.receiveShadow = true;
  const secretStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.36, 0.38, 0.68)), weatheredStoneMat);
  secretStep.position.set(0, -0.17, 1.12);
  secretStep.receiveShadow = true;
  secretArchWrap.add(secretPlinth, secretStep);

  const secretGothicArch = H.createExtrudedGothicArch(tracker, {
    width: 3.10,
    height: 4.45,
    frameWidth: 0.36,
    depth: 0.56,
    springRatio: 0.58,
    color: 0x62738c,
    accentColor: 0x94a3b8,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: true,
  });
  secretGothicArch.position.set(0, 0, 0.68);
  secretArchWrap.add(secretGothicArch);

  // 沿 secretGothicArch 真实二次尖拱内腹曲线（innerHalfW=1.55, springY=2.581, innerApexY=4.036）重建贴拱覆霜藤蔓，
  // 彻底替换基底 5 根穿拱/悬空直圆柱藤（零穿外拱、零悬空）
  {
    const archInnerHalfW = 1.55;
    const archSpringY = 4.45 * 0.58;
    const archInnerApexY = 4.45 - 0.36 * 1.15;
    const archInnerRise = archInnerApexY - archSpringY;
    const evalIntradosY = (xVal) => {
      const ax = Math.min(archInnerHalfW, Math.abs(xVal));
      const u = Math.sqrt(Math.max(0, 1 - ax / archInnerHalfW));
      return archSpringY + archInnerRise * (1.24 * u - 0.24 * u * u);
    };
    const archVineMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x26434d,
      roughness: 0.84,
      metalness: 0.02,
    }));
    const frostLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4d7484,
      emissive: 0x162b38,
      emissiveIntensity: 0.12,
      roughness: 0.72,
    }));
    const frostLeafGeo = tracker.geo(new THREE.DodecahedronGeometry(0.048, 0));

    // 左右两枝紧贴尖拱内腹边缘攀援的主藤
    for (const side of [-1, 1]) {
      const climbPts = [];
      const steps = 7;
      for (let s = 0; s <= steps; s++) {
        const frac = s / steps;
        const cx = side * (1.48 - frac * 1.32);
        const cy = evalIntradosY(cx) - 0.022;
        const cz = 0.945 + Math.sin(frac * Math.PI) * 0.018;
        climbPts.push(new THREE.Vector3(cx, cy, cz));
      }
      const climbCurve = new THREE.CatmullRomCurve3(climbPts);
      const climbMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(climbCurve, 18, 0.022, 6, false)),
        archVineMat
      );
      secretArchWrap.add(climbMesh);
    }

    // 5 缕从拱腹石面直接生出自然垂落的覆霜藤须（顶端深锚入拱腹 1.5cm，严守内开口零穿外拱）
    const hangVineSpecs = [
      { x: -1.16, len: 0.72, driftX: 0.06, z: 0.93 },
      { x: -0.66, len: 0.88, driftX: -0.04, z: 0.94 },
      { x: -0.18, len: 0.64, driftX: 0.03, z: 0.95 },
      { x: 0.42,  len: 0.82, driftX: -0.05, z: 0.94 },
      { x: 0.96,  len: 0.70, driftX: -0.06, z: 0.93 },
    ];
    for (let v = 0; v < hangVineSpecs.length; v++) {
      const hs = hangVineSpecs[v];
      const yRoot = evalIntradosY(hs.x) - 0.005;
      const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hs.x, yRoot, hs.z),
        new THREE.Vector3(hs.x + hs.driftX * 0.45, yRoot - hs.len * 0.36, hs.z + 0.025),
        new THREE.Vector3(hs.x + hs.driftX * 0.85, yRoot - hs.len * 0.72, hs.z + 0.045),
        new THREE.Vector3(hs.x + hs.driftX, yRoot - hs.len, hs.z + 0.055),
      ]);
      const tMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(tCurve, 10, 0.016, 5, false)),
        archVineMat
      );
      secretArchWrap.add(tMesh);
      for (let k = 0; k < 3; k++) {
        const pt = tCurve.getPoint(0.24 + k * 0.28);
        const leaf = new THREE.Mesh(frostLeafGeo, frostLeafMat);
        leaf.position.set(pt.x + (k % 2 === 0 ? 0.028 : -0.028), pt.y, pt.z + 0.018);
        leaf.scale.set(1.15, 0.72, 0.55);
        leaf.rotation.set(0.3, v + k * 1.1, (k % 2 === 0 ? 0.4 : -0.4));
        secretArchWrap.add(leaf);
      }
    }
  }

  // 两侧风化扶壁石墩（向下扎入基座、顶部阶梯错落高出门楣，彻底消除与门楣雪块穿插重叠）
  [-2.25, 2.25].forEach((bx) => {
    const buttress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 5.25, 1.05)), weatheredStoneMat);
    buttress.position.set(bx, 2.42, 0.36);
    buttress.castShadow = true;
    buttress.receiveShadow = true;
    const bCap = new THREE.Mesh(
      tracker.geo(createOverhangingSnowCapGeo(THREE, 0.78, 1.10, 0.15, 11.2 + bx)),
      snowMat
    );
    bCap.position.set(bx, 5.10, 0.36);
    secretArchWrap.add(buttress, bCap);
  });
  const archCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.82, 0.30, 0.96)), darkStoneMat);
  archCornice.position.set(0, 4.68, 0.56);
  const archSnowDrift = new THREE.Mesh(
    tracker.geo(createOverhangingSnowCapGeo(THREE, 3.74, 0.98, 0.15, 4.2)),
    snowMat
  );
  archSnowDrift.position.set(0, 4.90, 0.56);
  secretArchWrap.add(archCornice, archSnowDrift);
  addIcicleRow(secretArchWrap, -1.72, 1.72, 4.53, 0.92, 9, 0.24, 0.58);
  group.add(secretArchWrap);

  // P0-4 #3 + #6：精雕倒角庄园外围残垣哥特双墩拱门与跟随地形连续矮石墙基座（带雕花柱头石顶饰与卷草鸢尾锻铁栏杆！）
  const ruinPierFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.20, 0.06),
    new THREE.Vector2(0.12, 0.12),
    new THREE.Vector2(0.17, 0.24),
    new THREE.Vector2(0.15, 0.34),
    new THREE.Vector2(0.06, 0.42),
    new THREE.Vector2(0.002, 0.48),
  ], 10));
  const ruinSpearTipGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.145, 4));
  const ruinSpearPetalGeo = tracker.geo(new THREE.ConeGeometry(0.019, 0.088, 4));
  const ruinFriezeRingGeo = tracker.geo(new THREE.TorusGeometry(0.062, 0.011, 5, 12));

  function buildRuinedEstateGatePier({ x, z, sideSign }) {
    const gy = sampleGroundY(x, z);
    const pg = new THREE.Group();
    pg.position.set(x, gy - 0.06, z);

    // 主内侧精雕风化石墩（深扎地形 0.85m 零悬空 + 倒角阶梯底座 + 哥特正面凹雕框 + 多层柱头檐口与石瓶顶饰）
    const subPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.90, 1.10)), darkStoneMat);
    subPlinth.position.y = -0.42;
    const plinth = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 1.06, 0.36, 1.02, 0.034)), darkStoneMat);
    plinth.position.y = 0.18;
    const plinthMolding = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.90, 0.12, 0.86, 0.022)), darkStoneMat);
    plinthMolding.position.y = 0.40;
    const shaft = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.78, 1.56, 0.76, 0.024)), weatheredStoneMat);
    shaft.position.y = 1.20;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    // 主石墩正面与外侧精致哥特凹雕线脚框
    const pierInsetF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 1.06, 0.04)), darkStoneMat);
    pierInsetF.position.set(0, 1.20, 0.375);
    const neck = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.86, 0.12, 0.84, 0.020)), darkStoneMat);
    neck.position.y = 1.98;
    const collar = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.96, 0.17, 0.94, 0.030)), darkStoneMat);
    collar.position.y = 2.10;
    const finial = new THREE.Mesh(ruinPierFinialGeo, weatheredStoneMat);
    finial.position.y = 2.18;
    finial.castShadow = true;
    const capSnow = new THREE.Mesh(
      tracker.geo(createOverhangingSnowCapGeo(THREE, 0.94, 0.92, 0.12, x * 0.7)),
      snowMat
    );
    capSnow.position.y = 2.21;
    pg.add(subPlinth, plinth, plinthMolding, shaft, pierInsetF, neck, collar, finial, capSnow);

    // 侧翼完整落地哥特残拱（两端稳稳落于主石墩与外侧收口副石墩之间，带柱头线脚绝无断头！）
    const archGroup = new THREE.Group();
    const archCenterX = sideSign * 1.16;
    const archLocalGy = sampleGroundY(x + archCenterX, z - 0.08) - gy;
    archGroup.position.set(archCenterX, archLocalGy, -0.08);
    archGroup.rotation.y = sideSign * -0.10;
    const archBasePlinth = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 1.96, 0.88, 0.68, 0.028)), darkStoneMat);
    archBasePlinth.position.set(0, -0.40, 0);
    const ruinArch = H.createExtrudedGothicArch(tracker, {
      width: 1.44,
      height: 2.12,
      frameWidth: 0.24,
      depth: 0.42,
      springRatio: 0.58,
      color: 0x677790,
      accentColor: 0x94a3b8,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    // 外侧完整收口副石墩（倒角底座 + 倒角石身 + 双层柱头帽石 + 小尖顶饰）
    const outerSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.88, 0.76)), darkStoneMat);
    outerSub.position.set(sideSign * 0.98, -0.40, 0);
    const outerBase = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.74, 0.28, 0.80, 0.026)), darkStoneMat);
    outerBase.position.set(sideSign * 0.98, 0.14, 0);
    const outerPier = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.62, 1.76, 0.70, 0.022)), weatheredStoneMat);
    outerPier.position.set(sideSign * 0.98, 1.14, 0);
    outerPier.castShadow = true;
    const outerNeck = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.70, 0.10, 0.76, 0.018)), darkStoneMat);
    outerNeck.position.set(sideSign * 0.98, 2.00, 0);
    const outerCap = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.80, 0.16, 0.86, 0.028)), darkStoneMat);
    outerCap.position.set(sideSign * 0.98, 2.11, 0);
    const outerFinial = new THREE.Mesh(ruinPierFinialGeo, weatheredStoneMat);
    outerFinial.scale.setScalar(0.76);
    outerFinial.position.set(sideSign * 0.98, 2.18, 0);
    const outerSnow = new THREE.Mesh(
      tracker.geo(createOverhangingSnowCapGeo(THREE, 0.78, 0.84, 0.11, x * 1.3)),
      snowMat
    );
    outerSnow.position.set(sideSign * 0.98, 2.21, 0);
    archGroup.add(archBasePlinth, ruinArch, outerSub, outerBase, outerPier, outerNeck, outerCap, outerFinial, outerSnow);
    pg.add(archGroup);

    // 跟随斜坡地形的精雕倒角残断矮石界墙（底部深扎地形 0.85m + 倒角墙盖 + 双道横梁卷草锻铁栏与三瓣鸢尾矛头！）
    const wallSpanX = sideSign * 3.10;
    const wallSpanZ = -0.26;
    const wallLocalGy = sampleGroundY(x + wallSpanX, z + wallSpanZ) - gy;
    const wallGrp = new THREE.Group();
    wallGrp.position.set(wallSpanX, wallLocalGy, wallSpanZ);
    wallGrp.rotation.y = sideSign * -0.14;
    const lowWallSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 0.82, 0.50)), darkStoneMat);
    lowWallSub.position.y = -0.36;
    const lowWall = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 2.10, 1.12, 0.48, 0.022)), weatheredStoneMat);
    lowWall.position.y = 0.56;
    lowWall.castShadow = true;
    lowWall.receiveShadow = true;
    const lowWallCap = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 2.20, 0.14, 0.58, 0.028)), darkStoneMat);
    lowWallCap.position.y = 1.15;
    const wallSnow = new THREE.Mesh(
      tracker.geo(createOverhangingSnowCapGeo(THREE, 2.12, 0.50, 0.095, x * 1.1)),
      snowMat
    );
    wallSnow.position.y = 1.25;
    // 末端倒角矮石柱收口 + 雕花帽石
    const wallEndPost = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.48, 1.44, 0.56, 0.022)), darkStoneMat);
    wallEndPost.position.set(sideSign * 1.05, 0.66, 0);
    const wallEndCap = new THREE.Mesh(tracker.geo(createChamferedStoneGeo(THREE, 0.56, 0.13, 0.64, 0.024)), weatheredStoneMat);
    wallEndCap.position.set(sideSign * 1.05, 1.42, 0);
    wallGrp.add(lowWallSub, lowWall, lowWallCap, wallSnow, wallEndPost, wallEndCap);

    // 墙头精雕锻铁栏：双道上横梁 + 圆环卷草饰带 + 三瓣锻铁鸢尾矛头（深扎帽石零浮空）
    const wallRailTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.044, 0.044)), ironMat);
    wallRailTop.position.set(-sideSign * 0.06, 1.62, 0);
    const wallRailMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.036, 0.038)), ironMat);
    wallRailMid.position.set(-sideSign * 0.06, 1.46, 0);
    wallGrp.add(wallRailTop, wallRailMid);
    const barCnt = 5;
    for (let k = 0; k < barCnt; k++) {
      const sx = -0.74 + k * 0.36;
      const sp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.68, 6)), ironMat);
      sp.position.set(sx, 1.36, 0);
      const tip = new THREE.Mesh(ruinSpearTipGeo, ironMat);
      tip.position.set(sx, 1.74, 0);
      const pL = new THREE.Mesh(ruinSpearPetalGeo, ironMat);
      pL.position.set(sx - 0.030, 1.69, 0);
      pL.rotation.z = 0.58;
      const pR = new THREE.Mesh(ruinSpearPetalGeo, ironMat);
      pR.position.set(sx + 0.030, 1.69, 0);
      pR.rotation.z = -0.58;
      wallGrp.add(sp, tip, pL, pR);
      if (k < barCnt - 1) {
        const ring = new THREE.Mesh(ruinFriezeRingGeo, ironMat);
        ring.position.set(sx + 0.18, 1.54, 0);
        wallGrp.add(ring);
      }
    }
    pg.add(wallGrp);

    addIcicleRow(pg, -0.36, 0.36, 2.02, 0.45, 4, 0.12, 0.24);
    pg.add(H.createContactShadowDecal(tracker, { w: 2.5, d: 1.65, opacity: 0.40, y: 0.08, shape: 'rect' }));
    group.add(pg);
  }

  buildRuinedEstateGatePier({ x: -8.65, z: -4.15, sideSign: -1 });
  buildRuinedEstateGatePier({ x: 8.95, z: -4.15, sideSign: 1 });

  // P1-3：观望悬崖八角哥特石护桩底缘哑光风雪坡裙与接触阴影（同步右移至 px = 0.25 + i * 1.45 彻底清开西林石柱灯！）
  for (let i = 0; i < 4; i++) {
    const px = 0.25 + i * 1.45;
    const pz = -2.95;
    const gy = sampleGroundY(px, pz);
    const frostDrift = new THREE.Mesh(
      tracker.geo(createMatteSnowCollarGeo(THREE, 31 + i * 9, 0.40, 0.34, 0.075)),
      snowMat
    );
    frostDrift.position.set(px, gy + 0.01, pz + 0.04);
    const sh = H.createContactShadowDecal(tracker, { w: 0.62, d: 0.58, opacity: 0.36, y: gy + 0.014 });
    sh.position.set(px, gy + 0.014, pz);
    group.add(frostDrift, sh);
  }

  /* ==========================================================================
   * 【三】R4 4 处有机半冻黑冰水洼（彻底零雨滴白环、零椭圆白边）+ 自然薄石片 + 全场景接触阴影
   * ========================================================================== */

  // P1-3 + P0-6 + P0-7：重做 4 处有机半冻结黑冰水洼（避开主角默认站位 (-3.6, 0.75)，清晰冰裂纹 + 深蓝底色 + 火光橙红倒影，彻底零下雨白环！）
  const puddleSpecs = [
    { x: -6.45, z: 1.25, rx: 1.24, rz: 0.62, baseOp: 0.84, fireBias: 0.50, seed: 19 },
    { x: -0.85, z: 1.65, rx: 1.68, rz: 0.82, baseOp: 0.88, fireBias: 0.62, seed: 37 }, // 英雄主水洼（联动 R8 交互）
    { x: 4.85, z: 1.05, rx: 1.38, rz: 0.68, baseOp: 0.82, fireBias: 0.46, seed: 53 },
    { x: 10.20, z: -0.55, rx: 1.32, rz: 0.64, baseOp: 0.80, fireBias: 0.40, seed: 71 },
  ];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const icePuddle = createOrganicBlackIcePuddle(THREE, tracker, ps);
    group.add(icePuddle.mesh);
    puddleEntries.push({
      mesh: icePuddle.mesh,
      material: icePuddle.material,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOp: ps.baseOp,
      fireBias: ps.fireBias,
      phase: i * 1.65,
      stepGlow: 0,
      lastStepTime: -10,
    });
  }

  // P0-3：彻底清除原均匀排列的黑豆圆球（curbList），仅保留 8 处自然非均匀、半埋雪缘的棱角风化薄石片
  const naturalSlates = [
    { x: -16.8, z: -2.48, sx: 0.58, sy: 0.14, sz: 0.36, ry: 0.35 },
    { x: -11.4, z: 2.98, sx: 0.48, sy: 0.12, sz: 0.30, ry: -0.52 },
    { x: -7.9, z: -2.52, sx: 0.52, sy: 0.13, sz: 0.32, ry: 0.24 },
    { x: 5.4, z: 2.92, sx: 0.56, sy: 0.14, sz: 0.34, ry: -0.38 },
    { x: 8.6, z: -2.46, sx: 0.50, sy: 0.12, sz: 0.32, ry: 0.61 },
    { x: 13.8, z: 2.88, sx: 0.60, sy: 0.14, sz: 0.36, ry: -0.26 },
    { x: 16.5, z: -2.42, sx: 0.48, sy: 0.12, sz: 0.30, ry: 0.48 },
    { x: -15.2, z: 2.96, sx: 0.54, sy: 0.13, sz: 0.34, ry: -0.44 },
  ];
  buildInst(createAngularCurbSlateGeo(THREE, 19.3), darkStoneMat, naturalSlates, (o, it) => {
    o.position.set(it.x, sampleGroundY(it.x, it.z) + 0.015, it.z);
    o.rotation.set(0, it.ry, 0);
    o.scale.set(it.sx, it.sy, it.sz);
  });

  // 3. 全场景接触阴影扎根（与更新后坐标严格同步）
  function addGroundedShadow(x, z, w, d, opacity = 0.40, shape = 'oval') {
    const gy = sampleGroundY(x, z);
    const sh = H.createContactShadowDecal(tracker, {
      w,
      d,
      opacity,
      y: gy + 0.015,
      shape,
      color: 0x0b1224,
    });
    sh.position.set(x, gy + 0.015, z);
    group.add(sh);
  }

  // 原场景 18 棵雪松树根接触阴影（与更新后 pineSpecs 坐标严格同步）
  const basePineCoords = [
    [-22.4, -8.4, 1.16], [-17.8, -5.2, 1.15], [-15.2, -4.6, 1.26],
    [-15.8, -8.4, 1.18], [-16.6, -6.6, 1.12], [-14.2, -6.2, 1.04],
    [-15.6, 4.4, 0.92], [-11.2, 5.1, 0.90], [5.8, 4.7, 0.88],
    [13.8, 4.5, 0.95], [11.8, -7.0, 1.12], [12.4, -4.5, 1.26],
    [15.2, -6.6, 1.16], [17.8, -4.8, 1.30], [21.2, -3.5, 1.24],
    [22.4, -7.2, 1.38], [-19.4, -9.0, 1.35], [11.2, -9.6, 1.12],
  ];
  for (let i = 0; i < basePineCoords.length; i++) {
    const [tx, tz, sc] = basePineCoords[i];
    addGroundedShadow(tx, tz, 2.35 * sc, 2.15 * sc, 0.38, 'oval');
  }

  // 原场景 9 处多面冰岩群接触阴影（与更新后 rockSpecs 坐标严格同步）
  const baseRockCoords = [
    [-16.4, -3.5, 1.24], [-13.4, -4.3, 1.02], [-6.3, -3.7, 0.86],
    [5.7, -3.8, 1.08], [13.8, -3.65, 1.06], [15.6, -3.3, 1.08],
    [-13.7, 4.05, 0.84], [3.2, 4.10, 0.76], [16.6, 4.05, 0.94],
  ];
  for (let i = 0; i < baseRockCoords.length; i++) {
    const [rx, rz, sc] = baseRockCoords[i];
    addGroundedShadow(rx, rz, 2.0 * sc, 1.70 * sc, 0.40, 'oval');
  }

  // 原场景既有石碑、石灯、提灯木桩、马车残轮、半埋雪瓷石缘、蓝银缎带与北境木桩阴影
  addGroundedShadow(-2.95, -2.90, 1.35, 1.15, 0.42, 'rect');  // 西林旧石路标
  addGroundedShadow(-0.84, -3.00, 1.10, 1.10, 0.40, 'oval');  // 西林石柱灯（同步西移至 x=-0.84）
  addGroundedShadow(1.80, -1.10, 1.45, 1.18, 0.22, 'oval');   // 半埋雪瓷石缘（告别原 2.75m 大黑圈）
  addGroundedShadow(-9.20, -0.90, 1.45, 1.35, 0.44, 'oval');  // 留信木桩与提灯
  addGroundedShadow(7.40, -1.40, 2.65, 2.05, 0.46, 'oval');   // 倾覆残轮与皮箱
  addGroundedShadow(12.60, 0.90, 1.38, 1.14, 0.34, 'oval');   // 雪丘缎带
  addGroundedShadow(19.30, -1.10, 1.15, 1.15, 0.38, 'oval');  // 右侧路桩风灯
  addGroundedShadow(19.95, 2.10, 1.05, 1.05, 0.36, 'oval');   // 右侧南路桩

  /* ==========================================================================
   * 【四】R6 & R7 寒风残破深蓝旅旗 + 低矮覆雪冷杉灌丛 + 双色雪沫/火星光尘
   * ========================================================================== */

  // P1：寒风中猎猎作响的残破深蓝维斯特利亚旅旗（与更新后石墩 (-8.65, -4.15) & (8.95, -4.15) 严格对齐锚固零悬空）
  const pierGyL = sampleGroundY(-8.65, -4.15);
  const pierGyR = sampleGroundY(8.95, -4.15);
  const eastPoleGy = sampleGroundY(16.55, -2.28);
  const bannerSpecs = [
    { x: -8.65, y: pierGyL - 0.06 + 1.98, z: -3.68, ry: 0.14, w: 0.64, h: 1.48, p: '#163a8a', a: '#cbd5e1', emblem: 'crystal', fringe: true, wallMounted: true },
    { x: 8.95, y: pierGyR - 0.06 + 1.98, z: -3.68, ry: -0.14, w: 0.64, h: 1.48, p: '#163a8a', a: '#cbd5e1', emblem: 'crest', fringe: true, wallMounted: true },
    { x: 16.66, y: eastPoleGy + 2.38, z: -2.20, ry: -0.28, w: 0.54, h: 1.44, p: '#1e3a8a', a: '#e2c57e', emblem: 'fleur', fringe: true, wallMounted: false },
  ];
  // 为东侧路标残旗立一根微斜铁木旗杆（按 sampleGroundY 扎入雪地 + 风雪环裙 + 顶部横挑托臂物理衔接旗杆）
  const eastFlagPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.056, 2.74, 8)), barkMat);
  eastFlagPole.position.set(16.55, eastPoleGy + 1.24, -2.28);
  eastFlagPole.rotation.z = -0.10;
  eastFlagPole.castShadow = true;
  const eastPoleFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.062, 8, 7)), ironMat);
  eastPoleFinial.position.set(16.55 + Math.sin(0.10) * 1.38, eastPoleGy + 2.60, -2.28);
  const eastPoleArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.055, 0.16)), ironMat);
  eastPoleArm.position.set(16.66, eastPoleGy + 2.40, -2.24);
  const eastPoleSnow = new THREE.Mesh(
    tracker.geo(createMatteSnowCollarGeo(THREE, 92.4, 0.36, 0.34, 0.10)),
    snowMat
  );
  eastPoleSnow.position.set(16.55, eastPoleGy + 0.01, -2.28);
  group.add(eastFlagPole, eastPoleFinial, eastPoleArm, eastPoleSnow);
  addGroundedShadow(16.55, -2.28, 0.85, 0.85, 0.38, 'oval');

  const weatheredHemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x162d68,
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bs.w,
      height: bs.h,
      primaryColor: bs.p,
      accentColor: bs.a,
      emblem: bs.emblem,
      pleats: 5,
      foldDepth: 0.105,
      swallowtail: true,
      fringe: bs.fringe,
      withRod: true,
      anchor: 'top',
    });
    // 为墙柱挂旗补充双道锻铁壁挂托臂，锚固于残垣石柱正面消除悬空缝隙
    if (bs.wallMounted) {
      for (const side of [-1, 1]) {
        const mountArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.048, 0.18)), ironMat);
        mountArm.position.set(side * (bs.w * 0.38), 0.03, -0.09);
        banner.add(mountArm);
      }
    }
    // P1：将刚性旋转残破下摆升级为贴合燕尾曲线的微弧曲面碎布绺（3×6 细分 + 逐顶点柔波动画）
    const shredStrips = [];
    for (let s = 0; s < 5; s++) {
      const u = (s + 0.5) / 5;
      const sx = (u - 0.5) * bs.w * 0.84;
      const centerDist = Math.abs(u - 0.5) * 2.0;
      const hemY = -bs.h + (1.0 - centerDist) * bs.h * 0.13 + 0.03;
      const slen = 0.16 + ((s * 3 + i) % 4) * 0.055;
      const sw = 0.052 + (s % 2) * 0.026;
      const stripGeo = tracker.geo(new THREE.PlaneGeometry(sw, slen, 3, 6));
      stripGeo.translate(0, -slen * 0.5, 0);
      const sPos = stripGeo.attributes.position;
      const pleatBaseZ = Math.sin(u * 5 * Math.PI * 2) * 0.088;
      for (let vi = 0; vi < sPos.count; vi++) {
        const vx = sPos.getX(vi);
        const vy = sPos.getY(vi);
        const downT = THREE.MathUtils.clamp(-vy / slen, 0, 1);
        const xNorm = vx / (sw * 0.5);
        // 底部呈风蚀锯齿渐尖撕裂轮廓 + 柔和微弧纵弯与横向杯弧
        const taper = 1.0 - 0.42 * downT * downT;
        const archZ = Math.sin(downT * Math.PI * 0.85) * 0.032 + (1.0 - xNorm * xNorm) * 0.012 * downT;
        const swayX = Math.sin(downT * Math.PI * 1.1 + s * 0.9) * 0.012 * downT;
        sPos.setXYZ(vi, vx * taper + swayX, vy, archZ);
      }
      sPos.needsUpdate = true;
      stripGeo.computeVertexNormals();
      const restPos = new Float32Array(sPos.array);
      const strip = new THREE.Mesh(stripGeo, weatheredHemMat);
      strip.position.set(sx, hemY, pleatBaseZ);
      banner.add(strip);
      shredStrips.push({ geo: stripGeo, restPos, len: slen, u, phase: i * 1.15 + s * 0.62 });
    }
    banner.position.set(bs.x, bs.y, bs.z);
    banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, shredStrips, phase: i * 1.15 });
  }

  // 2. 低矮覆雪冷杉灌丛（与左/右残墙、拱门、南侧前景木栅栏与雪松保持清晰净空零穿插！）
  const bushCoords = [
    [-15.2, -3.15, 1.55, 0.96],
    [-7.1, -3.55, 1.38, 0.88],
    [12.4, -3.05, 1.46, 0.92],
    [15.2, -3.00, 1.52, 0.94],
    [-11.6, 4.72, 1.48, 0.90],
    [-8.2, 4.78, 1.42, 0.86],
    [6.2, 4.72, 1.46, 0.88],
    [14.6, 4.75, 1.52, 0.92],
  ];
  for (let i = 0; i < bushCoords.length; i++) {
    const [bx, bz, bw, bh] = bushCoords[i];
    const gy = sampleGroundY(bx, bz);
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: bw,
      height: bh,
      depth: bw * 0.78,
      layers: 6,
      swayAmp: 0.055,
      seed: 601 + i * 17,
      withShadow: true,
    });
    bush.position.set(bx, gy - 0.05, bz);
    group.add(bush);
    foliageAnimators.push(bush);
  }

  // P1-1：细柔双色微粒光尘（尺寸缩小至原有 35%：size 6.0~6.6，彻底告别大颗粒脏塑料！）
  const dustConfigs = [
    {
      x: -6.2, y: 2.85, z: -0.6, rz: -0.34,
      opts: { count: 40, width: 11.5, height: 5.4, depth: 5.2, colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xffffff], size: 6.0, opacity: 0.40, speed: 0.44, seed: 801 },
    },
    {
      x: 7.4, y: 2.95, z: -0.5, rz: -0.32,
      opts: { count: 38, width: 11.5, height: 5.4, depth: 5.2, colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xffffff], size: 6.0, opacity: 0.38, speed: 0.42, seed: 802 },
    },
    {
      x: 0.6, y: 2.65, z: -1.65, rz: 0.24,
      opts: { count: 42, width: 9.8, height: 5.2, depth: 4.8, colors: [0xff5a1f, 0xff8c2b, 0xffc15e, 0xffe4a0], size: 6.6, opacity: 0.46, speed: 0.38, seed: 803 },
    },
    {
      x: -11.4, y: 2.55, z: -1.25, rz: 0.20,
      opts: { count: 32, width: 8.4, height: 4.8, depth: 4.2, colors: [0xff6b26, 0xff9e3c, 0xffd27a], size: 6.4, opacity: 0.44, speed: 0.35, seed: 804 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()（零每帧 GC）
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = Math.max(0.25, typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72);
    const rain = THREE.MathUtils.clamp(safeEnv.rainIntensity || 0, 0, 1);
    const night = THREE.MathUtils.clamp(safeEnv.nightFactor ?? 0.85, 0, 1);
    const dusk = THREE.MathUtils.clamp(safeEnv.duskFactor || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(safeEnv.lightningFlash || 0, 0, 1);
    const fireFlicker = 0.84 + 0.12 * Math.sin(elapsed * 6.3) + 0.04 * Math.cos(elapsed * 13.1);

    // 1. 前景与中景覆雪冷杉叶簇迎风剧烈摇摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.022 + wind * 0.044;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 1.9) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 1.25 + bs.seed) * boughAmp * 0.42;
    }

    // 2. 寒风残破深蓝旅旗猎猎作响（同步逐顶点驱动碎裂下摆微弧曲面波浪，零刚性翻转与零 GC）
    const bannerWind = 1.25 + wind * 2.15;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      const swTime = elapsed * 1.35 + ba.phase;
      ba.banner.sway(swTime, bannerWind);
      const strips = ba.shredStrips;
      if (strips && strips.length) {
        const amp = (0.042 + wind * 0.046) * (0.75 + 0.25 * Math.sin(elapsed * 1.9 + ba.phase));
        for (let s = 0; s < strips.length; s++) {
          const st = strips[s];
          const sPos = st.geo.attributes.position;
          const rest = st.restPos;
          const invLen = 1.0 / st.len;
          // 锚端随主旗底缘同频轻移，尾端叠加二阶风卷弧浪
          const hemWave = Math.sin(swTime * 1.7 + st.u * 3.1) * 0.045 * Math.min(1.4, bannerWind * 0.45);
          for (let vi = 0; vi < sPos.count; vi++) {
            const rx = rest[vi * 3];
            const ry = rest[vi * 3 + 1];
            const rz = rest[vi * 3 + 2];
            const dtFrac = Math.max(0, Math.min(1, -ry * invLen));
            const curl = dtFrac * dtFrac;
            const dz = hemWave + (Math.sin(elapsed * (3.6 + wind * 2.8) - dtFrac * 4.2 + st.phase) * amp
              + Math.cos(elapsed * 5.8 - dtFrac * 6.5 + st.phase) * amp * 0.28) * curl;
            const dx = Math.sin(elapsed * 2.6 + st.phase - dtFrac * 2.4) * 0.018 * curl;
            sPos.setXYZ(vi, rx + dx, ry, rz + dz);
          }
          sPos.needsUpdate = true;
        }
      }
    }

    // 3. 4 处有机半冻结黑冰水洼：火光倒影呼吸 + 冰裂微辉（100% 彻底零下雨白环扩散涟漪！）
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      const u = pe.material.uniforms;
      u.uTime.value = elapsed;
      u.uNight.value = night;
      const pulse = 0.86 + 0.14 * Math.sin(elapsed * 4.8 + pe.phase);
      u.uFirePulse.value = fireFlicker * pulse * (0.85 + dusk * 0.15) + lightning * 0.22;
      if (playerMoved && (elapsed - pe.lastStepTime) > 0.45) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        const nx = lx / Math.max(0.2, pe.rx);
        const nz = lz / Math.max(0.2, pe.rz);
        if (nx * nx + nz * nz < 0.86) {
          u.uStepPos.value.set(nx * 0.72, nz * 0.72);
          pe.stepGlow = 1.0;
          pe.lastStepTime = elapsed;
        }
      }
      if (pe.stepGlow > 0) {
        pe.stepGlow = Math.max(0, pe.stepGlow - safeDt * 1.4);
      }
      u.uStepGlow.value = pe.stepGlow;
    }

    // 4. 前景细小斜飞余烬雪丝 + 瘦身双色体积光尘
    fgSweep.material.uniforms.uTime.value = elapsed;
    fgSweep.material.uniforms.uWind.value = wind;
    fgSweep.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.58 + night * 0.22) * fireFlicker,
      0.34,
      0.88
    );

    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }

    // 5. 冰凌冷蓝与雷电微折射
    icicleMat.emissiveIntensity = 0.12 + night * 0.14 + lightning * 0.55;
  }

  function dispose() {
    for (let i = 0; i < maskedBaseEntries.length; i++) {
      try {
        maskedBaseEntries[i].obj.visible = maskedBaseEntries[i].prevVisible;
      } catch (_) {}
    }
    maskedBaseEntries.length = 0;
    for (let i = 0; i < shiftedBaseEntries.length; i++) {
      try {
        shiftedBaseEntries[i].obj.position.y = shiftedBaseEntries[i].prevY;
      } catch (_) {}
    }
    shiftedBaseEntries.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/manor_escape_night/props.js
 * 转折点 · 逃亡雪夜与火光庄园（manor_escape_night）— 英雄道具小景与原著微交互层（R5 + R6 + R7 + R8）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、零每帧 GC 与 headless Node 安全退化铁律：
 *   - R5 英雄级核心细致物品景：
 *       1) 仓促逃亡行囊遗迹组（-5.75, -1.68）：倒伏雪松断木、半埋马鞍棕缝线皮行囊、维斯特利亚银质斗篷扣、
 *          倾倒微亮黄铜防风提灯（withLight: false，残焰颤动 + 雪面暖晕）、火漆折地图、匆忙捆扎的账簿契据；
 *       2) 风雪界碑与倾斜守夜灯柱（-11.80, -2.18）：退让至北侧雪径边缘（彻底清出主角正面视线），
 *          定制 ExtrudeGeometry 哥特斜角刻字里程界碑 + 贴檐垂雪帽 + 微倾 H.createCarvedLanternPost；
 *       3) 深雪车辙与断辕木轮残痕（2.72, 2.12）：高抬清晰辨识的铁箍马车断轮、劈裂板根树桩与残破辕木。
 *   - R6 次级微细节：焦黑飘灰羊皮纸残片、哑光风蚀贴地雪脊、断松枝、冻土碎石与覆雪矮冷杉灌丛。
 *   - R8 3 处克制催泪的原著转折点 [E] 微交互（近距离渐显霜环、待机零黄环零浮菱，与出口/原交互零重叠）。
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

function sampleGroundY(wx, wz) {
  let y = 0;
  if (wz < -2.65) {
    const d = -2.65 - wz;
    const viewNotch = Math.exp(-Math.pow((wx - 1.8) / 6.8, 2));
    y += Math.min(2.6, d * 0.24) * (1.0 - viewNotch * 0.72);
    if (wz < -6.2) y -= (-6.2 - wz) * 0.18 * viewNotch;
  } else if (wz > 3.25) {
    y += Math.min(1.4, (wz - 3.25) * 0.22);
  }
  if (wx < -19.6) {
    y += Math.min(3.8, (-19.6 - wx) * 0.42);
  }
  const pathMask = (wz >= -2.55 && wz <= 3.15 && wx >= -19.5 && wx <= 19.6) ? 0.1 : 1.0;
  y += (Math.sin(wx * 0.38 + wz * 0.55) * 0.14 + Math.cos(wx * 0.82 - wz * 0.45) * 0.07) * pathMask;
  return y;
}

/**
 * P1-4：绘制 768x1024 超高清风化刻字里程界碑贴图：「维斯特利亚公爵领 · 往北境官道」
 */
function createMilestoneInscriptionTex(THREE, tracker, helpers = null) {
  const W = 768;
  const H = 1024;
  const c = makeSafeCanvas(W, H);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(7741);

  // 风化花岗青灰石面底色
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0.0, '#6a7992');
  bg.addColorStop(0.48, '#53627a');
  bg.addColorStop(1.0, '#3a465c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 石材风化斑驳颗粒与自然凿痕裂纹
  for (let i = 0; i < 1600; i++) {
    const px = rng() * W;
    const py = rng() * H;
    const sz = 2.0 + rng() * 6.5;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(220,236,255,0.08)' : 'rgba(14,20,34,0.13)';
    ctx.fillRect(px, py, sz, sz);
  }
  ctx.strokeStyle = 'rgba(18, 25, 40, 0.28)';
  ctx.lineWidth = 2.4;
  for (let k = 0; k < 8; k++) {
    let lx = 60 + rng() * (W - 120);
    let ly = 80 + rng() * (H - 160);
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    for (let s = 0; s < 4; s++) {
      lx += (rng() - 0.5) * 65;
      ly += (rng() - 0.5) * 55;
      ctx.lineTo(lx, ly);
    }
    ctx.stroke();
  }

  // 双层深凿石框线与高光内槽
  ctx.strokeStyle = 'rgba(18, 26, 42, 0.80)';
  ctx.lineWidth = 12;
  ctx.strokeRect(38, 42, W - 76, H - 84);
  ctx.strokeStyle = 'rgba(222, 238, 255, 0.44)';
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 58, W - 108, H - 116);

  // 顶部维斯特利亚八芒冰晶纹章深浮雕
  const cx = W * 0.5;
  const cy = 206;
  ctx.strokeStyle = 'rgba(14, 22, 38, 0.82)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx - 2, cy - 2, 84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e2effe';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 84, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 96 : 58;
    ctx.strokeStyle = 'rgba(14, 22, 38, 0.72)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 2);
    ctx.lineTo(cx - 2 + Math.cos(a) * len, cy - 2 + Math.sin(a) * len);
    ctx.stroke();
    ctx.strokeStyle = i % 2 === 0 ? '#eef7ff' : '#bae0ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e5c678';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 石刻深槽暗影 + 提瓦特/枫丹风纯矢量石刻花体铭文与双线石箭标（零中英文/数字）
  if (typeof helpers?.drawFantasyScript === 'function') {
    const drawChiseledFantasy = (cy, maxW, { size, seed, density = 0.76, withFlourish = true }) => {
      const lw = Math.max(4.0, size * 0.12);
      helpers.drawFantasyScript(ctx, cx - 3, cy - 3, maxW, {
        size,
        color: 'rgba(10, 16, 30, 0.92)',
        accentColor: 'rgba(10, 16, 30, 0.92)',
        align: 'center',
        seed,
        density,
        weight: lw + 2.4,
        withFlourish,
      });
      helpers.drawFantasyScript(ctx, cx + 2, cy + 3, maxW, {
        size,
        color: 'rgba(10, 16, 30, 0.85)',
        accentColor: 'rgba(10, 16, 30, 0.85)',
        align: 'center',
        seed,
        density,
        weight: lw + 1.6,
        withFlourish,
      });
      helpers.drawFantasyScript(ctx, cx, cy, maxW, {
        size,
        color: '#f2f8ff',
        accentColor: '#bae0ff',
        align: 'center',
        seed,
        density,
        weight: lw,
        withFlourish,
      });
    };

    // 上段：公爵领界碑主铭文
    drawChiseledFantasy(392, 560, { size: 50, seed: 7743, density: 0.76, withFlourish: true });

    // 中横石刻分隔线
    ctx.strokeStyle = 'rgba(18, 26, 42, 0.78)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(104, 466);
    ctx.lineTo(W - 104, 466);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(104, 470);
    ctx.lineTo(W - 104, 470);
    ctx.stroke();

    // 中段：主副两行北境官道古铭
    drawChiseledFantasy(568, 540, { size: 56, seed: 7789, density: 0.72, withFlourish: true });
    drawChiseledFantasy(668, 520, { size: 32, seed: 7823, density: 0.74, withFlourish: true });
  } else {
    ctx.strokeStyle = '#e6f2ff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(118, 412);
    ctx.quadraticCurveTo(cx, 330, W - 118, 412);
    ctx.stroke();
  }

  // 指向东侧官道的深凿双线纯几何石箭标
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(10, 16, 30, 0.85)';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(170, 782);
  ctx.lineTo(574, 782);
  ctx.moveTo(492, 730);
  ctx.lineTo(582, 782);
  ctx.lineTo(492, 834);
  ctx.stroke();

  ctx.strokeStyle = '#eef8ff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(174, 786);
  ctx.lineTo(578, 786);
  ctx.moveTo(496, 734);
  ctx.lineTo(586, 786);
  ctx.lineTo(496, 838);
  ctx.stroke();

  // 底部里程花体古铭（替代原里程文字）
  if (typeof helpers?.drawFantasyScript === 'function') {
    helpers.drawFantasyScript(ctx, cx - 2.5, 893.5, 500, {
      size: 34,
      color: 'rgba(10, 16, 30, 0.90)',
      accentColor: 'rgba(10, 16, 30, 0.90)',
      align: 'center',
      seed: 7877,
      density: 0.68,
      weight: 5.5,
      withFlourish: true,
    });
    helpers.drawFantasyScript(ctx, cx, 896, 500, {
      size: 34,
      color: '#e8f4ff',
      accentColor: '#bae0ff',
      align: 'center',
      seed: 7877,
      density: 0.68,
      weight: 4.0,
      withFlourish: true,
    });
  }

  // 顶部积雪挂霜覆盖与石缝雪痕
  const frostTop = ctx.createLinearGradient(0, 0, 0, 136);
  frostTop.addColorStop(0.0, 'rgba(236, 246, 255, 0.82)');
  frostTop.addColorStop(0.55, 'rgba(220, 238, 255, 0.28)');
  frostTop.addColorStop(1.0, 'rgba(220, 238, 255, 0.0)');
  ctx.fillStyle = frostTop;
  ctx.fillRect(0, 0, W, 136);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * P0-4 #5：绘制带绯红火漆蜡封的高精羊皮纸逃亡信笺贴图（512x384）
 */
function createWaxSealedLetterTex(THREE, tracker, variant = 0, helpers = null) {
  const c = makeSafeCanvas(512, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(variant === 0 ? 9421 : 9817);

  const bg = ctx.createLinearGradient(0, 0, 512, 384);
  bg.addColorStop(0.0, '#f4ead2');
  bg.addColorStop(0.55, '#e8d8b7');
  bg.addColorStop(1.0, '#d6c198');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 384);

  // 纸面微妙肌理与纸角焦痕
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(120,90,54,0.06)' : 'rgba(255,250,236,0.08)';
    ctx.fillRect(rng() * 512, rng() * 384, 2 + rng() * 5, 2 + rng() * 4);
  }
  const burnX = variant === 0 ? 44 : 466;
  const burnG = ctx.createRadialGradient(burnX, 34, 6, burnX, 34, 96);
  burnG.addColorStop(0.0, 'rgba(26, 14, 8, 0.72)');
  burnG.addColorStop(0.5, 'rgba(110, 48, 18, 0.28)');
  burnG.addColorStop(1.0, 'rgba(110, 48, 18, 0)');
  ctx.fillStyle = burnG;
  ctx.fillRect(0, 0, 512, 160);

  // 淡金贵族信笺内框与折痕
  ctx.strokeStyle = 'rgba(126, 98, 56, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 464, 336);
  ctx.strokeStyle = 'rgba(92, 68, 42, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 192);
  ctx.lineTo(512, 192);
  ctx.stroke();

  // 枫丹贵族信笺提瓦特风手写花体段落（零中英文/数字，保留右下大绯红火漆章）
  if (typeof helpers?.drawFantasyGlyphBlock === 'function') {
    helpers.drawFantasyGlyphBlock(ctx, 50, 46, 396, 274, {
      size: 16,
      lineHeight: 32,
      lines: 6,
      color: 'rgba(38, 28, 22, 0.84)',
      titleColor: '#1e3562',
      accentColor: '#b58d42',
      seed: variant === 0 ? 9431 : 9829,
      withHeader: true,
      withDivider: true,
      withInitialCrest: true,
      withWaxSeal: false,
    });
  } else {
    ctx.strokeStyle = 'rgba(38, 28, 22, 0.76)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let row = 0; row < 6; row++) {
      const ry = 76 + row * 40;
      const xEnd = row === 5 ? 290 : (360 + (row % 2) * 58);
      ctx.beginPath();
      ctx.moveTo(58, ry);
      for (let x = 78; x < xEnd; x += 26) {
        ctx.quadraticCurveTo(x - 10, ry + (rng() - 0.5) * 9, x, ry + (rng() - 0.5) * 4);
      }
      ctx.stroke();
    }
  }

  // 醒目绯红火漆蜡封章（立体高光与浮雕环）
  const wx = variant === 0 ? 396 : 382;
  const wy = variant === 0 ? 296 : 284;
  ctx.fillStyle = 'rgba(42, 10, 12, 0.42)';
  ctx.beginPath();
  ctx.arc(wx + 4, wy + 5, 42, 0, Math.PI * 2);
  ctx.fill();

  const sealG = ctx.createRadialGradient(wx - 10, wy - 10, 4, wx, wy, 40);
  sealG.addColorStop(0.0, '#e11d48');
  sealG.addColorStop(0.55, '#9f1239');
  sealG.addColorStop(1.0, '#6b0b22');
  ctx.fillStyle = sealG;
  ctx.beginPath();
  ctx.arc(wx, wy, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 212, 192, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(wx, wy, 25, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建带柔和四角微卷折弧度的贴地信纸几何（确保边缘微微自然翘起、主体贴雪 y = groundY + 0.008）
 */
function createCurledLetterGeo(THREE, w = 0.36, d = 0.27, curlAmp = 0.014, seed = 1.0) {
  const geo = new THREE.PlaneGeometry(w, d, 8, 6);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const hw = w * 0.5;
  const hd = d * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / hw;
    const nz = z / hd;
    // 柔和中拱 + 边角自然轻微上卷（最大 <= 1.6cm，视觉清晰且绝不悬空）
    const cornerCurl = Math.pow(Math.max(0, nx * nx + nz * nz - 0.35), 1.45) * curlAmp;
    const wave = Math.sin(nx * 2.6 + seed) * Math.cos(nz * 2.2 - seed) * (curlAmp * 0.24);
    pos.setY(i, Math.max(0, cornerCurl + wave));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制散开一角的火漆折地图贴图（公爵府、西林引水渠与北境官道炭笔急圈路线）
 */
function createEscapeMapTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 旧羊皮纸折痕基底
  const bg = ctx.createLinearGradient(0, 0, 384, 256);
  bg.addColorStop(0.0, '#efe3c6');
  bg.addColorStop(0.5, '#e2d1ae');
  bg.addColorStop(1.0, '#cab58d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 256);

  // 纸边火燎焦黑痕
  const charGrad = ctx.createRadialGradient(34, 28, 4, 34, 28, 72);
  charGrad.addColorStop(0.0, 'rgba(24, 14, 10, 0.82)');
  charGrad.addColorStop(0.55, 'rgba(92, 42, 18, 0.35)');
  charGrad.addColorStop(1.0, 'rgba(92, 42, 18, 0)');
  ctx.fillStyle = charGrad;
  ctx.fillRect(0, 0, 120, 110);

  // 十字折痕阴影
  ctx.strokeStyle = 'rgba(84, 62, 38, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(192, 0); ctx.lineTo(192, 256);
  ctx.moveTo(0, 128); ctx.lineTo(384, 128);
  ctx.stroke();

  // 手绘等高线、河谷与北境官道路线
  ctx.strokeStyle = 'rgba(66, 52, 36, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 178);
  ctx.bezierCurveTo(118, 160, 176, 112, 246, 108);
  ctx.bezierCurveTo(290, 104, 326, 78, 356, 58);
  ctx.stroke();

  // 炭笔匆忙画出的双圈与逃亡虚线
  ctx.strokeStyle = '#8b1e24';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(74, 168);
  ctx.quadraticCurveTo(190, 144, 322, 74);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(322, 74, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(322, 74, 16, 0, Math.PI * 2);
  ctx.stroke();

  // 右下角裂开的绯红维斯特利亚火漆印
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.arc(324, 206, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 180, 0.52)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(324, 206, 15, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制可读性极佳的做旧马鞍棕缝线皮革纹理（P1-4）
 */
function createSaddleLeatherTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(4109);

  const bg = ctx.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0.0, '#9a603a');
  bg.addColorStop(0.5, '#834e2c');
  bg.addColorStop(1.0, '#6b3e22');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // 皮革细微颗粒与折痕擦亮痕迹
  for (let i = 0; i < 420; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const sz = 1.2 + rng() * 3.2;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(205,152,104,0.12)' : 'rgba(42,20,10,0.14)';
    ctx.fillRect(x, y, sz, sz);
  }
  // 边缘旧化磨亮浅棕高光
  ctx.strokeStyle = 'rgba(210,162,112,0.36)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);

  // 精细米白马鞍双道锁边车线（Saddle Stitching）
  ctx.strokeStyle = 'rgba(244,228,198,0.82)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(16, 16, 224, 224);
  ctx.strokeRect(24, 24, 208, 208);
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * R3 P1-2：绘制破损皇家蓝漆木马车厢残板高清拼缝、剥漆露木纹与风霜烟熏贴图（512x384）
 */
function createBrokenCoachPlankTex(THREE, tracker) {
  const W = 512;
  const H = 384;
  const c = makeSafeCanvas(W, H);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(6519);

  // 皇家蓝旧漆木底色（暗沉稳重，告别高饱和平涂蓝方块）
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0.0, '#183260');
  bg.addColorStop(0.5, '#1e3c72');
  bg.addColorStop(1.0, '#14284e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 细密纵向木纤维与风化漆纹
  for (let i = 0; i < 240; i++) {
    const y = rng() * H;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(10, 18, 38, 0.22)' : 'rgba(128, 166, 224, 0.08)';
    ctx.fillRect(0, y, W, 1.2 + rng() * 2.8);
  }

  // 3 道深凿清晰木板水平拼缝沟槽（深色阴缝 + 边缘磨损亮边）
  const seamYs = [96, 192, 288];
  for (let s = 0; s < seamYs.length; s++) {
    const sy = seamYs[s];
    ctx.fillStyle = 'rgba(8, 12, 22, 0.88)';
    ctx.fillRect(0, sy - 3, W, 6);
    ctx.fillStyle = 'rgba(148, 118, 84, 0.34)';
    ctx.fillRect(0, sy + 3, W, 2.5);
  }

  // 局部剥漆露出的浅褐原生旧橡木擦痕与断裂端木纹
  for (let p = 0; p < 22; p++) {
    const px = 40 + rng() * (W - 60);
    const py = 12 + rng() * (H - 24);
    const pw = 24 + rng() * 78;
    const ph = 5 + rng() * 14;
    ctx.fillStyle = `rgba(116, 84, 54, ${(0.24 + rng() * 0.32).toFixed(3)})`;
    ctx.fillRect(px, py, pw, ph);
  }
  const splitFade = ctx.createLinearGradient(W * 0.72, 0, W, 0);
  splitFade.addColorStop(0.0, 'rgba(118, 86, 54, 0.0)');
  splitFade.addColorStop(0.65, 'rgba(104, 74, 46, 0.46)');
  splitFade.addColorStop(1.0, 'rgba(86, 58, 36, 0.78)');
  ctx.fillStyle = splitFade;
  ctx.fillRect(W * 0.72, 0, W * 0.28, H);

  // 残缺做旧香槟金车厢装饰细双线框（磨损不连续）
  ctx.strokeStyle = 'rgba(196, 164, 102, 0.52)';
  ctx.lineWidth = 4;
  ctx.setLineDash([42, 10, 26, 14]);
  ctx.strokeRect(26, 26, W - 92, H - 52);
  ctx.setLineDash([]);

  // 边缘轻度焦黑火熏 + 角落雪霜
  const charG = ctx.createRadialGradient(W * 0.84, H * 0.22, 12, W * 0.84, H * 0.22, 150);
  charG.addColorStop(0.0, 'rgba(16, 12, 10, 0.62)');
  charG.addColorStop(0.6, 'rgba(32, 22, 16, 0.22)');
  charG.addColorStop(1.0, 'rgba(32, 22, 16, 0)');
  ctx.fillStyle = charG;
  ctx.fillRect(0, 0, W, H);

  const frostG = ctx.createRadialGradient(64, H - 54, 10, 64, H - 54, 130);
  frostG.addColorStop(0.0, 'rgba(222, 238, 255, 0.42)');
  frostG.addColorStop(1.0, 'rgba(222, 238, 255, 0)');
  ctx.fillStyle = frostG;
  ctx.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建贴地柔和风蚀哑光雪脊几何（四周平滑压入地面，零光滑肥皂蛋）
 */
function createWindDriftSnowGeo(THREE, width, depth, height, seed = 1.0, worldX = null, worldZ = null) {
  const geo = new THREE.PlaneGeometry(width, depth, 20, 10);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const baseGroundY = (worldX !== null && worldZ !== null) ? sampleGroundY(worldX, worldZ) : 0;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / hw;
    const nz = z / hd;
    const r2 = nx * nx + nz * nz;
    const wave = 1.0 + 0.16 * Math.sin(nx * 3.2 + seed) + 0.10 * Math.cos(nz * 2.8 - seed * 1.3);
    const env = Math.max(0, 1.0 - r2 / (wave * wave));
    const ridge = Math.pow(env, 1.7) * height * (0.82 + 0.18 * Math.sin(nx * 5.2 + seed * 2.1));
    const terrainDelta = (worldX !== null && worldZ !== null)
      ? (sampleGroundY(worldX + x, worldZ + z) - baseGroundY)
      : 0;
    pos.setY(i, terrainDelta - 0.022 + ridge);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建贴合哥特尖顶界碑轮廓的外垂 sculpted 雪帽（彻底取代圆面包球）
 */
function createFittedGothicSteleSnowCapGeo(THREE) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.37, 0.90);
  shape.quadraticCurveTo(-0.31, 1.21, 0, 1.38);
  shape.quadraticCurveTo(0.31, 1.21, 0.37, 0.90);
  shape.lineTo(0.31, 0.87);
  shape.quadraticCurveTo(0.24, 1.12, 0, 1.26);
  shape.quadraticCurveTo(-0.24, 1.12, -0.31, 0.87);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0.34, -0.16);
  return geo;
}

/**
 * 构建带板根扩张与锯齿劈裂茬口的自然断树桩（彻底消除圆柱+圆球蘑菇造型）
 */
function createSplitTreeStumpGeo(THREE, seed = 7.3) {
  const rSegs = 16;
  const hSegs = 8;
  const ringVerts = rSegs + 1;
  const positions = new Float32Array(((hSegs + 1) * ringVerts + 1) * 3);
  const uvs = new Float32Array(((hSegs + 1) * ringVerts + 1) * 2);
  const indices = [];

  for (let i = 0; i <= hSegs; i++) {
    const t = i / hSegs;
    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      // 底部 4 条强壮伸展板根（buttress root flare）
      const rootWave = 0.5 + 0.5 * Math.cos(theta * 4.0 + seed);
      const flare = Math.pow(1.0 - t, 2.4) * (0.09 + 0.16 * Math.pow(rootWave, 1.6));
      const baseR = 0.175 - t * 0.028 + flare + Math.sin(theta * 7.0 + seed) * 0.008;
      // 顶部参差锯齿劈裂高度（一侧劈高、一侧斜裂低凹）
      const splitH = 0.42 + 0.17 * Math.sin(theta + 0.6) + 0.065 * Math.cos(theta * 3.0 - seed) + 0.035 * Math.sin(theta * 5.0);
      const y = -0.06 + t * splitH;
      const vi = i * ringVerts + j;
      positions[vi * 3] = Math.cos(theta) * baseR;
      positions[vi * 3 + 1] = y;
      positions[vi * 3 + 2] = Math.sin(theta) * baseR;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = t;
    }
  }
  for (let i = 0; i < hSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  // 凹陷劈裂心材顶面
  const centerIdx = (hSegs + 1) * ringVerts;
  positions[centerIdx * 3] = 0;
  positions[centerIdx * 3 + 1] = 0.34;
  positions[centerIdx * 3 + 2] = 0;
  uvs[centerIdx * 2] = 0.5;
  uvs[centerIdx * 2 + 1] = 0.5;
  const topStart = hSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(topStart + j, centerIdx, topStart + j + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建带凹凸树皮纵沟置换、粗细渐细与锯齿裂茬断面的雕塑倒伏枯松干（彻底取代光滑裸圆柱！）
 */
function createSculptedFallenLogGeo(THREE, len = 1.85, rTop = 0.135, rBot = 0.195, seed = 17.3) {
  const hSegs = 18;
  const rSegs = 16;
  const ringVerts = rSegs + 1;
  const positions = new Float32Array(((hSegs + 1) * ringVerts + 2) * 3);
  const uvs = new Float32Array(((hSegs + 1) * ringVerts + 2) * 2);
  const indices = [];

  for (let i = 0; i <= hSegs; i++) {
    const t = i / hSegs; // 0 = 根端(-len/2), 1 = 断梢端(+len/2)
    const baseY = (t - 0.5) * len;
    const baseR = rBot * (1 - t) + rTop * t;
    // 轻微自然弯弓 + 根端板根微胀
    const bendX = Math.sin(t * Math.PI) * 0.045;
    const bendZ = Math.cos(t * Math.PI * 1.15 + seed) * 0.025;
    const rootFlare = t < 0.18 ? (1.0 - t / 0.18) * 0.14 : 0;

    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      const ridge = Math.sin(theta * 7.0 + t * 2.8 + seed) * 0.085
        + Math.cos(theta * 11.0 - t * 4.2 + seed * 1.7) * 0.045;
      const knot = Math.exp(-Math.pow(t - 0.62, 2) * 55) * Math.exp(-Math.pow(Math.sin(theta - 0.9), 2) * 14) * 0.16;
      const rad = Math.max(0.05, baseR * (1.0 + ridge + rootFlare * (0.4 + 0.6 * Math.cos(theta * 5.0 + seed)) + knot));

      // 两端锯齿状自然劈裂断茬边缘
      let endJagged = 0;
      if (i === 0) {
        endJagged = -(0.03 + 0.045 * Math.sin(theta * 3.0 + seed) + 0.025 * Math.cos(theta * 5.0 - seed));
      } else if (i === hSegs) {
        endJagged = 0.04 + 0.065 * Math.sin(theta * 3.0 + seed * 1.4) + 0.035 * Math.cos(theta * 7.0 + seed);
      }

      const vi = i * ringVerts + j;
      positions[vi * 3] = bendX + Math.cos(theta) * rad;
      positions[vi * 3 + 1] = baseY + endJagged;
      positions[vi * 3 + 2] = bendZ + Math.sin(theta) * rad;
      uvs[vi * 2] = u * 2.0;
      uvs[vi * 2 + 1] = t * 3.2;
    }
  }

  for (let i = 0; i < hSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  // 两端略凹陷的断裂心材封口
  const botCenter = (hSegs + 1) * ringVerts;
  const topCenter = botCenter + 1;
  positions[botCenter * 3] = 0;
  positions[botCenter * 3 + 1] = -len * 0.5 - 0.015;
  positions[botCenter * 3 + 2] = 0;
  uvs[botCenter * 2] = 0.5;
  uvs[botCenter * 2 + 1] = 0.5;

  positions[topCenter * 3] = 0;
  positions[topCenter * 3 + 1] = len * 0.5 + 0.02;
  positions[topCenter * 3 + 2] = 0;
  uvs[topCenter * 2] = 0.5;
  uvs[topCenter * 2 + 1] = 0.5;

  const topStart = hSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(botCenter, j, j + 1);
    indices.push(topStart + j, topCenter, topStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createChamferedPlinthGeo(THREE, w, h, d, bevel = 0.024) {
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

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'manor_escape_night_props_layer';
  const rng = makeSeededRng(20261255);

  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁传入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowTex = (worldTex && typeof worldTex.glowDisc === 'function') ? worldTex.glowDisc() : null;

  // 精制材质库
  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c4232,
    bumpMap: bumpWood,
    bumpScale: 0.026,
    roughnessMap: roughWood,
    roughness: 0.86,
  }));

  const splinterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b744f,
    bumpMap: bumpWood,
    bumpScale: 0.018,
    roughness: 0.80,
  }));

  const charredWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a1f1c,
    bumpMap: bumpWood,
    bumpScale: 0.02,
    roughness: 0.92,
  }));

  // P1-4：可读马鞍棕做旧缝线皮革材质（彻底告别漆黑难辨行囊）
  const saddleLeatherTex = createSaddleLeatherTex(THREE, tracker);
  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: saddleLeatherTex ? 0xffffff : 0x8e5734,
    ...(saddleLeatherTex ? { map: saddleLeatherTex } : {}),
    bumpMap: bumpWood,
    bumpScale: 0.010,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const leatherDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5e371f,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const silverMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6effa,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.24,
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 1.0,
  }));

  const royalEnamelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1658eb,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 1.0,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4a652,
    bumpMap: bumpIron,
    bumpScale: 0.010,
    roughness: 0.30,
    metalness: 0.88,
  }));

  // R3 P1-2：做旧古铜包角材质（温润哑光古铜，取代刺眼亮黄纯金条）
  const agedBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8d6a3e,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.48,
    metalness: 0.78,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2432,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.40,
    metalness: 0.84,
  }));

  const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x71819a,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.76,
    metalness: 0.07,
  }));

  // P0-3：纯粹哑光自然风雪材质（roughness 0.90 >= 0.82，极低镜面高光，彻底消灭肥皂塑料感）
  const snowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3effc,
    roughness: 0.90,
    metalness: 0.01,
  }));

  // P1-2：晶莹纤细半透明冰凌材质
  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe2f5ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.10,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const watchLanterns = [];

  /* ==========================================================================
   * 【一】R5 英雄景 1：仓促逃亡行囊遗迹组（x: -5.75, z: -1.68）
   *   倒伏雪松旁半埋雪中的皮质行囊、维斯特利亚银质斗篷扣、倾倒微亮黄铜防风提灯(withLight: false)、
   *   散开一角的火漆折地图、匆忙捆扎的账簿契据（H.createDetailedBookstack）
   * ========================================================================== */
  const satchelGroup = new THREE.Group();
  satchelGroup.name = 'escape_satchel_vignette';
  const satchelY = sampleGroundY(-5.75, -1.68);
  satchelGroup.position.set(-5.75, satchelY, -1.68);
  group.add(satchelGroup);

  satchelGroup.add(H.createContactShadowDecal(tracker, { w: 2.85, d: 2.05, opacity: 0.46, y: 0.016 }));

  // 1. 精雕凹凸树皮倒伏雪松残干（缩至 1.85m + 树皮纵沟置换 + 两端锯齿木心裂茬 + 短残枝节，彻底告别光滑裸圆柱并远离西侧灌木零穿插！）
  const logGroup = new THREE.Group();
  logGroup.position.set(-0.18, 0.185, -0.78);
  logGroup.rotation.set(0.05, 0.22, Math.PI * 0.48);
  const logBody = new THREE.Mesh(tracker.geo(createSculptedFallenLogGeo(THREE, 1.85, 0.132, 0.192, 17.3)), darkBarkMat);
  logBody.castShadow = true;
  logBody.receiveShadow = true;
  // 断梢与根端外露的浅棕劈裂心材锯齿木茬
  for (let s = 0; s < 3; s++) {
    const shLen = 0.14 + s * 0.045;
    const topShard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, shLen, 5)), splinterWoodMat);
    topShard.position.set((s - 1) * 0.042, 0.94 + shLen * 0.28, (s === 1 ? 0.04 : -0.03));
    topShard.rotation.set((s - 1) * 0.14, s * 1.1, (s - 1) * 0.16);
    logGroup.add(topShard);
  }
  for (let s = 0; s < 2; s++) {
    const botShard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.15 + s * 0.04, 5)), splinterWoodMat);
    botShard.position.set((s === 0 ? -0.04 : 0.045), -0.95, (s === 0 ? 0.035 : -0.04));
    botShard.rotation.set(Math.PI + (s === 0 ? 0.12 : -0.14), s * 1.5, 0.15);
    logGroup.add(botShard);
  }
  // 一截斜生断裂的残枝短节（增加真实枯木轮廓细节）
  const stubBranch = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.054, 0.36, 7)), darkBarkMat);
  stubBranch.position.set(0.11, 0.22, 0.14);
  stubBranch.rotation.set(0.75, 0.25, -0.58);
  const stubTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.10, 5)), splinterWoodMat);
  stubTip.position.set(0.19, 0.34, 0.25);
  stubTip.rotation.set(0.75, 0.25, -0.58);
  // 贴附枯木向风上侧的柔和起伏薄雪带
  const logSnow = new THREE.Mesh(tracker.geo(createWindDriftSnowGeo(THREE, 1.54, 0.26, 0.068, 41.2)), snowMat);
  logSnow.rotation.z = -Math.PI * 0.5;
  logSnow.position.set(-0.155, -0.02, 0.015);
  logGroup.add(logBody, stubBranch, stubTip, logSnow);
  satchelGroup.add(logGroup);

  // 2. 半埋积雪的皮质逃亡行囊（增加做旧黄铜护角铆钉、侧口袋与搭扣精雕，前移至 z = 0.22 彻底远离枯木！）
  const bagGroup = new THREE.Group();
  bagGroup.position.set(-0.34, 0.015, 0.22);
  bagGroup.rotation.set(0.08, 0.40, -0.14);

  const bagShape = new THREE.Shape();
  bagShape.moveTo(-0.28, 0);
  bagShape.lineTo(0.28, 0);
  bagShape.quadraticCurveTo(0.34, 0.02, 0.33, 0.12);
  bagShape.lineTo(0.30, 0.34);
  bagShape.quadraticCurveTo(0.28, 0.42, 0.20, 0.43);
  bagShape.lineTo(-0.20, 0.43);
  bagShape.quadraticCurveTo(-0.28, 0.42, -0.30, 0.34);
  bagShape.lineTo(-0.33, 0.12);
  bagShape.quadraticCurveTo(-0.34, 0.02, -0.28, 0);
  const bagGeo = tracker.geo(new THREE.ExtrudeGeometry(bagShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  }));
  bagGeo.translate(0, 0, -0.12);
  const bagBody = new THREE.Mesh(bagGeo, leatherMat);
  bagBody.castShadow = true;

  // 敞开半掀的倒角皮质翻盖、双道皮扣带、侧方小副袋与做旧黄铜包角
  const bagFlap = new THREE.Mesh(tracker.geo(createChamferedPlinthGeo(THREE, 0.60, 0.036, 0.30, 0.010)), leatherDarkMat);
  bagFlap.position.set(0, 0.44, 0.08);
  bagFlap.rotation.x = 0.52;
  const bagHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.013, 6, 14, Math.PI)), leatherDarkMat);
  bagHandle.position.set(0, 0.45, -0.02);
  bagGroup.add(bagHandle);
  for (const sx of [-0.16, 0.16]) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.32, 0.022)), leatherDarkMat);
    strap.position.set(sx, 0.22, 0.145);
    const buckle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), brassMat);
    buckle.position.set(sx, 0.18, 0.16);
    const tongue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.034, 5)), brassMat);
    tongue.position.set(sx, 0.18, 0.165);
    const cornerStud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 6, 5)), brassMat);
    cornerStud.position.set(sx * 1.85, 0.075, 0.142);
    bagGroup.add(strap, buckle, tongue, cornerStud);
  }
  const sidePouch = new THREE.Mesh(tracker.geo(createChamferedPlinthGeo(THREE, 0.08, 0.20, 0.16, 0.014)), leatherDarkMat);
  sidePouch.position.set(0.34, 0.18, 0);
  const sideBuckle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.005, 5, 10)), brassMat);
  sideBuckle.rotation.y = Math.PI * 0.5;
  sideBuckle.position.set(0.382, 0.19, 0);
  bagGroup.add(sidePouch, sideBuckle);
  // 贴地铺展于雪面的皮肩带（挂在 satchelGroup 地面坐标系中，100% 紧贴雪面零悬浮！）
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.60, 0.28, 0.12),
    new THREE.Vector3(-0.76, 0.11, 0.26),
    new THREE.Vector3(-0.84, 0.020, 0.44),
    new THREE.Vector3(-0.64, 0.016, 0.64),
    new THREE.Vector3(-0.40, 0.016, 0.68),
  ]);
  const shoulderStrap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurve, 18, 0.017, 6, false)), leatherDarkMat);
  const bagSnowPile = new THREE.Mesh(
    tracker.geo(createWindDriftSnowGeo(THREE, 0.92, 0.68, 0.11, 11.4)),
    snowMat
  );
  bagSnowPile.position.set(-0.56, 0.008, 0.04);
  bagGroup.add(bagBody, bagFlap);
  satchelGroup.add(bagGroup, shoulderStrap, bagSnowPile);

  // 3. 滑落雪面的维斯特利亚银质斗篷扣（八角银徽 + 平滑蛋面蓝宝石珐琅芯 + 冷银微闪）
  const claspGroup = new THREE.Group();
  claspGroup.position.set(0.32, 0.036, 0.56);
  claspGroup.rotation.set(0.10, -0.35, 0.06);
  const claspRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.105, 0.022, 8)), silverMat);
  const claspGem = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.052, 14, 10)), royalEnamelMat);
  claspGem.scale.set(1.0, 0.36, 1.0);
  claspGem.position.y = 0.014;
  const claspPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6)), silverMat);
  claspPin.rotation.z = Math.PI * 0.5;
  claspPin.position.set(0.02, 0.005, 0.04);
  claspGroup.add(claspRim, claspGem, claspPin);
  satchelGroup.add(claspGroup);

  // 4. R3 P0-C / P1：倾倒微亮的黄铜防风提灯（平移至远离希尔维亚站位 (-3.6, 0.75) 达 3.30m 的开阔纯雪地 (-6.73, -0.30)，
  //    彻底避开主角左裙摆剪影，灯体自然贴实雪面 + 双层椭圆落地接触阴影绝不显浮空！）
  const tlLocalX = -0.98;
  const tlLocalZ = 1.38;
  const tlLocalGroundY = sampleGroundY(-5.75 + tlLocalX, -1.68 + tlLocalZ) - satchelY;
  const tippedLantern = new THREE.Group();
  tippedLantern.name = 'satchel_tipped_lantern';
  tippedLantern.position.set(tlLocalX, tlLocalGroundY + 0.102, tlLocalZ);
  tippedLantern.rotation.set(0.06, 0.36, -1.48);

  const tlBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.12, 0),
    new THREE.Vector2(0.13, 0.04),
    new THREE.Vector2(0.095, 0.08),
  ], 8)), brassMat);
  const tlGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0cfa2,
    emissive: new THREE.Color(0xff9a2e),
    emissiveIntensity: 0.68,
    roughness: 0.20,
    clearcoat: 0.6,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  }));
  const tlGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.088, 0.26, 6)), tlGlassMat);
  tlGlass.position.y = 0.20;
  const tlHood = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.10, 0.07),
    new THREE.Vector2(0.035, 0.15),
    new THREE.Vector2(0.002, 0.18),
  ], 6)), brassMat);
  tlHood.position.y = 0.33;
  const tlFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd56b, transparent: true, opacity: 0.85 }));
  const tlFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.030, 0.090, 6)), tlFlameMat);
  tlFlame.position.y = 0.19;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 5)), ironMat);
    rib.position.set(Math.cos(a) * 0.10, 0.20, Math.sin(a) * 0.10);
    tippedLantern.add(rib);
  }
  tippedLantern.add(tlBase, tlGlass, tlHood, tlFlame);
  // 贴实卧倒灯体正下方的双层自然椭圆落地接触阴影（外圈柔散雪影 + 内核紧贴底缘暗影，彻底去浮空）
  const tlShadow = H.createContactShadowDecal(tracker, { w: 0.78, d: 0.42, opacity: 0.56, y: tlLocalGroundY + 0.008, color: 0x0b152c });
  tlShadow.position.set(tlLocalX + 0.21, tlLocalGroundY + 0.008, tlLocalZ - 0.08);
  tlShadow.rotation.y = 0.36;
  const tlShadowCore = H.createContactShadowDecal(tracker, { w: 0.52, d: 0.24, opacity: 0.68, y: tlLocalGroundY + 0.010, color: 0x070d1c });
  tlShadowCore.position.set(tlLocalX + 0.21, tlLocalGroundY + 0.010, tlLocalZ - 0.08);
  tlShadowCore.rotation.y = 0.36;
  satchelGroup.add(tlShadow, tlShadowCore, tippedLantern);

  // 倒地提灯雪面柔和暖橙晕（同步对齐移位后提灯罩正下方，严控 <= 0.24 防过曝）
  let tippedGlowMat = null;
  if (glowTex) {
    tippedGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffa43b,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowPlane = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.05, 22)), tippedGlowMat);
    glowPlane.rotation.x = -Math.PI * 0.5;
    glowPlane.position.set(tlLocalX + 0.20, tlLocalGroundY + 0.016, tlLocalZ - 0.07);
    satchelGroup.add(glowPlane);
  }

  // 5. 散开一角的火漆折地图（精准贴雪 y = groundY + 0.008，柔和微卷折 + 独立接触阴影）
  const escapeMapTex = createEscapeMapTex(THREE, tracker);
  const mapGeo = tracker.geo(createCurledLetterGeo(THREE, 0.58, 0.42, 0.015, 2.3));
  const mapMesh = new THREE.Mesh(mapGeo, tracker.mat(new THREE.MeshStandardMaterial({
    map: escapeMapTex,
    roughness: 0.88,
    side: THREE.DoubleSide,
  })));
  const mapWx = -5.75 - 0.02;
  const mapWz = -1.68 + 0.64;
  const mapLocalY = sampleGroundY(mapWx, mapWz) - satchelY;
  mapMesh.position.set(-0.02, mapLocalY + 0.008, 0.64);
  mapMesh.rotation.y = 0.28;
  const mapShadow = H.createContactShadowDecal(tracker, { w: 0.64, d: 0.48, opacity: 0.34, y: mapLocalY + 0.004, shape: 'rect' });
  mapShadow.position.set(-0.02, mapLocalY + 0.004, 0.64);
  mapShadow.rotation.y = 0.28;
  satchelGroup.add(mapShadow, mapMesh);

  // 6. P0-4 #5：两张英雄级带红蜡封的逃亡信纸（紧贴雪面 y = groundY + 0.008 + 柔和微卷折 + 立体红蜡封 + 接触阴影）
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa6152f,
    roughness: 0.42,
    metalness: 0.08,
  }));
  const letterTexA = createWaxSealedLetterTex(THREE, tracker, 0, H);
  const letterTexB = createWaxSealedLetterTex(THREE, tracker, 1, H);
  const heroLetters = [
    { wx: -5.32, wz: -0.96, w: 0.38, d: 0.28, ry: 0.46, tex: letterTexA, sealOff: [0.10, 0.075], seed: 3.1 },
    { wx: -4.92, wz: -0.98, w: 0.36, d: 0.27, ry: -0.62, tex: letterTexB, sealOff: [0.09, 0.068], seed: 7.4 },
  ];
  heroLetters.forEach((hl) => {
    const gy = sampleGroundY(hl.wx, hl.wz);
    const lg = new THREE.Group();
    lg.position.set(hl.wx, gy, hl.wz);
    lg.rotation.y = hl.ry;
    const lSh = H.createContactShadowDecal(tracker, { w: hl.w * 1.18, d: hl.d * 1.18, opacity: 0.38, y: 0.004, shape: 'rect' });
    const lMesh = new THREE.Mesh(
      tracker.geo(createCurledLetterGeo(THREE, hl.w, hl.d, 0.013, hl.seed)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: hl.tex,
        roughness: 0.88,
        side: THREE.DoubleSide,
      }))
    );
    lMesh.position.y = 0.008;
    const waxBtn = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.030, 0.009, 12)), waxSealMat);
    waxBtn.position.set(hl.sealOff[0], 0.014, hl.sealOff[1]);
    lg.add(lSh, lMesh, waxBtn);
    group.add(lg);
  });

  // 7. 匆忙捆扎的账簿契据（稳放于倒木与行囊之间清爽位置，与右侧倒地提灯保持 >= 0.32m Box3 净距，彻底零穿模）
  const deedBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.76,
    seed: 29,
    withShadow: true,
  });
  deedBooks.name = 'satchel_deed_books';
  deedBooks.position.set(0.34, 0.012, -0.24);
  deedBooks.rotation.y = -0.38;
  satchelGroup.add(deedBooks);

  /* ==========================================================================
   * 【二】R5 英雄景 2：风雪里程界碑与倾斜守夜灯柱（P0-1：迁移至北侧雪径 (-11.80, -2.18)）
   *   彻底退让出希尔维亚正面视线通道 x ∈ [-6.5, -1.5], z > 0.8，同步 [E] 交互与守夜灯柱！
   * ========================================================================== */
  const milestoneGroup = new THREE.Group();
  milestoneGroup.name = 'northern_milestone_vignette';
  const MILE_X = -11.80;
  const MILE_Z = -2.18;
  const mileY = sampleGroundY(MILE_X, MILE_Z);
  milestoneGroup.position.set(MILE_X, mileY, MILE_Z);
  milestoneGroup.rotation.y = 0.22;
  group.add(milestoneGroup);

  milestoneGroup.add(H.createContactShadowDecal(tracker, { w: 1.55, d: 1.25, opacity: 0.46, y: 0.014, shape: 'rect' }));

  // 精雕倒角双层风化基座 + 碑侧哥特小壁柱线脚
  const steleBase1 = new THREE.Mesh(tracker.geo(createChamferedPlinthGeo(THREE, 0.96, 0.22, 0.62, 0.028)), stoneMat);
  steleBase1.position.y = 0.11;
  steleBase1.castShadow = true;
  steleBase1.receiveShadow = true;
  const steleBase2 = new THREE.Mesh(tracker.geo(createChamferedPlinthGeo(THREE, 0.80, 0.16, 0.48, 0.024)), stoneMat);
  steleBase2.position.y = 0.29;
  steleBase2.castShadow = true;
  steleBase2.receiveShadow = true;
  for (const side of [-1, 1]) {
    const sideCol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.90, 8)), stoneMat);
    sideCol.position.set(side * 0.355, 0.82, 0);
    const sideCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.034, 0.06, 8)), stoneMat);
    sideCap.position.set(side * 0.355, 1.29, 0);
    milestoneGroup.add(sideCol, sideCap);
  }
  milestoneGroup.add(steleBase1, steleBase2);

  // 定制 ExtrudeGeometry 哥特尖顶风化界碑石身
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.34, 0);
  steleShape.lineTo(0.34, 0);
  steleShape.lineTo(0.32, 0.92);
  steleShape.quadraticCurveTo(0.28, 1.18, 0, 1.32);
  steleShape.quadraticCurveTo(-0.28, 1.18, -0.32, 0.92);
  steleShape.closePath();

  const steleGeo = tracker.geo(new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.026,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  steleGeo.translate(0, 0.34, -0.12);
  const steleBody = new THREE.Mesh(steleGeo, stoneMat);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  milestoneGroup.add(steleBody);

  // 高清 CanvasTexture 石刻铭文面（「维斯特利亚公爵领 · 往北境官道」）
  const mileTex = createMilestoneInscriptionTex(THREE, tracker, H);
  const milePlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mileTex,
    bumpMap: bumpAshlar,
    bumpScale: 0.014,
    roughness: 0.74,
    metalness: 0.05,
  }));
  const mileFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 0.84)), milePlateMat);
  mileFront.position.set(0, 0.88, 0.156);
  const mileBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 0.84)), milePlateMat);
  mileBack.position.set(0, 0.88, -0.156);
  mileBack.rotation.y = Math.PI;
  milestoneGroup.add(mileFront, mileBack);

  // P0-5：贴合哥特尖顶轮廓的外垂哑光风雪帽（彻底取代圆面包球）+ 纤细晶透冰凌
  const steleSnow = new THREE.Mesh(tracker.geo(createFittedGothicSteleSnowCapGeo(THREE)), snowMat);
  milestoneGroup.add(steleSnow);

  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.013, 1.0, 6));
  icicleGeo.rotateX(Math.PI);
  for (let i = 0; i < 5; i++) {
    const len = 0.12 + rng() * 0.18;
    const ic = new THREE.Mesh(icicleGeo, icicleMat);
    const ix = -0.22 + i * 0.11;
    const archY = 1.56 - Math.abs(ix) * 0.65;
    ic.position.set(ix, archY - len * 0.45, 0.15);
    ic.scale.set(0.75, len, 0.75);
    milestoneGroup.add(ic);
  }

  // 倾斜守夜灯柱（H.createCarvedLanternPost withLight: false + 纤细挂冰凌 + 雪面暖橙反光池）
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  function addWatchmanLanternPost(x, z, ry, tiltZ, height = 2.55, tag = 'mile') {
    const gy = sampleGroundY(x, z);
    const post = H.createCarvedLanternPost(tracker, {
      height,
      style: 'curved',
      color: 0xffb347,
      ironColor: 0x1b2230,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(x, gy, z);
    post.rotation.set(0.04, ry, tiltZ);

    // 3 根纤细迷你冰凌严密挂在弧形灯帽下沿实位（同步 world-helpers Bug #5 修复后的灯帽底檐高：armEndY(h+0.18) - headTopRingY(0.965) + hoodY(0.52) = h - 0.265）
    const lanternH = Math.max(1.8, height);
    const hoodEaveY = lanternH - 0.265;
    for (let k = 0; k < 3; k++) {
      const len = 0.11 + k * 0.035;
      const ic = new THREE.Mesh(icicleGeo, icicleMat);
      const ix = 0.68 + (k - 1) * 0.10;
      const iz = k === 1 ? 0.215 : 0.162;
      ic.position.set(ix, hoodEaveY - len * 0.5 + 0.008, iz);
      ic.scale.set(0.68, len, 0.68);
      post.add(ic);
    }
    group.add(post);

    let poolMat = null;
    if (glowTex) {
      poolMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xffb454,
        transparent: true,
        opacity: 0.20,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const poolX = x + Math.cos(ry) * 0.62;
      const poolZ = z - Math.sin(ry) * 0.62;
      const pool = new THREE.Mesh(poolGeo, poolMat);
      pool.position.set(poolX, sampleGroundY(poolX, poolZ) + 0.018, poolZ);
      group.add(pool);
    }
    watchLanterns.push({ post, poolMat, baseTiltZ: tiltZ, phase: x * 0.37, tag });
  }

  // P0-1：主界碑旁西侧守夜灯柱西移至 (-13.50, -2.26) 彻底避开界碑 (-11.80, -2.18) 顶部压切与底座投影 + 东侧北境官道入口呼应守夜灯柱 (16.10, -1.68)
  addWatchmanLanternPost(-13.50, -2.26, -0.32, -0.09, 2.55, 'mile');
  addWatchmanLanternPost(16.10, -1.68, -2.55, 0.10, 2.75, 'east');

  /* ==========================================================================
   * 【三】R5 英雄景 3：深雪车辙与厚实包铁断车轮、断轴、车厢残板残痕（x: 2.72, z: 2.12，P1-4）
   * ========================================================================== */
  const debrisGroup = new THREE.Group();
  debrisGroup.name = 'snow_wheel_debris_vignette';
  const debY = sampleGroundY(2.72, 2.12);
  debrisGroup.position.set(2.72, debY, 2.12);
  debrisGroup.rotation.y = -0.32;
  group.add(debrisGroup);

  debrisGroup.add(H.createContactShadowDecal(tracker, { w: 2.85, d: 1.95, opacity: 0.44, y: 0.012 }));

  // 退居车轮后方的低矮哑光风雪脊（绝不淹没木轮辐条与厚实铁箍）
  const debSnow = new THREE.Mesh(
    tracker.geo(createWindDriftSnowGeo(THREE, 2.25, 1.38, 0.13, 22.8)),
    snowMat
  );
  debSnow.position.set(0.18, 0.005, 0.28);
  debrisGroup.add(debSnow);

  // P1-4：厚实双层包铁木辋崩断马车轮（加粗木辋 + 铁箍外圈 + 内铁圈 + 锻铁铆钉夹片 + 劈裂辐条）
  const wheelFrag = new THREE.Group();
  wheelFrag.position.set(-0.28, 0.48, -0.06);
  wheelFrag.rotation.set(0.32, 0.34, -0.20);
  const wWoodRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.072, 10, 26, Math.PI * 1.42)), darkBarkMat);
  const wIronTire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.635, 0.028, 8, 26, Math.PI * 1.42)), ironMat);
  const wInnerTire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.525, 0.015, 6, 26, Math.PI * 1.42)), ironMat);
  const wHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.118, 0.138, 0.28, 12)), ironMat);
  wHub.rotation.x = Math.PI * 0.5;
  const wHubBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.130, 0.018, 6, 16)), brassMat);
  const wHubCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.074, 0.096, 0.32, 10)), brassMat);
  wHubCap.rotation.x = Math.PI * 0.5;
  wheelFrag.add(wWoodRim, wIronTire, wInnerTire, wHub, wHubBand, wHubCap);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 1.56;
    const isSnapped = k === 6 || k === 7;
    const len = isSnapped ? (k === 6 ? 0.34 : 0.24) : 0.56;
    const spoke = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, len, 7)),
      isSnapped ? splinterWoodMat : darkBarkMat
    );
    spoke.position.set(Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.5, 0);
    spoke.rotation.z = a - Math.PI * 0.5;
    wheelFrag.add(spoke);
    if (!isSnapped && k % 2 === 0) {
      const tireClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.11, 0.095)), ironMat);
      tireClamp.position.set(Math.cos(a) * 0.60, Math.sin(a) * 0.60, 0);
      tireClamp.rotation.z = a;
      wheelFrag.add(tireClamp);
    }
  }
  debrisGroup.add(wheelFrag);

  // P1-4：粗壮崩断车轴（带铁轴套、铁插销与劈裂木茬，一端紧接轮毂方向、另一端稳扎雪地）
  const snappedAxle = new THREE.Group();
  snappedAxle.position.set(0.32, 0.16, -0.26);
  snappedAxle.rotation.set(0.06, 0.46, -0.15);
  const axleMain = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.105, 0.11)), darkBarkMat);
  const axleSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.072, 0.22, 8)), ironMat);
  axleSleeve.rotation.z = Math.PI * 0.5;
  axleSleeve.position.x = -0.52;
  const axleShard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.24, 5)), splinterWoodMat);
  axleShard.rotation.z = -Math.PI * 0.5;
  axleShard.position.x = 0.80;
  snappedAxle.add(axleMain, axleSleeve, axleShard);

  // R3 P1-2：右下角断车轮旁的破损马车厢残板（清晰木板拼缝纹理 + 4 条独立参差断裂拼板 + 断裂浅棕木茬 + 做旧古铜折角包角与铆钉 + 局部覆雪，彻底告别蓝面金边平板方块！）
  const brokenCoachTex = createBrokenCoachPlankTex(THREE, tracker);
  const coachPanelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: brokenCoachTex ? 0xffffff : 0x1b3768,
    ...(brokenCoachTex ? { map: brokenCoachTex } : {}),
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughnessMap: roughWood,
    roughness: 0.80,
    metalness: 0.06,
  }));
  const coachPanel = new THREE.Group();
  coachPanel.name = 'broken_carriage_door_panel';
  coachPanel.position.set(-1.10, 0.075, 0.38);
  coachPanel.rotation.set(0.14, 0.38, -0.15);

  // 1. 4 块真实独立分离的参差断裂皇家蓝漆木条（清晰拼缝间距 0.014m + 断裂端参差长短）
  const plankSlats = [
    { len: 0.94, z: -0.20, dy: 0.002, rz: 0.012, splinters: [0.14, 0.19] },
    { len: 0.82, z: -0.068, dy: -0.003, rz: -0.018, splinters: [0.17, 0.11] },
    { len: 0.72, z: 0.064, dy: 0.004, rz: 0.022, splinters: [0.21, 0.13] },
    { len: 0.87, z: 0.196, dy: -0.002, rz: -0.014, splinters: [0.15, 0.18] },
  ];
  plankSlats.forEach((ps, pi) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.len, 0.042, 0.118)), coachPanelMat);
    slat.position.set(-0.46 + ps.len * 0.5, ps.dy, ps.z);
    slat.rotation.z = ps.rz;
    slat.castShadow = true;
    slat.receiveShadow = true;
    coachPanel.add(slat);

    // 断裂端参差劈裂的浅棕心材木茬（打破一切规整直边方块轮廓！）
    for (let si = 0; si < ps.splinters.length; si++) {
      const sLen = ps.splinters[si];
      const shard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.020 + si * 0.005, sLen, 5)), splinterWoodMat);
      shard.rotation.set((si === 0 ? 0.16 : -0.18), (pi - 1.5) * 0.12, -Math.PI * 0.5 + ps.rz + (si === 0 ? 0.08 : -0.10));
      shard.position.set(
        -0.46 + ps.len + sLen * 0.34,
        ps.dy + (si === 0 ? 0.004 : -0.006),
        ps.z + (si === 0 ? -0.028 : 0.030)
      );
      coachPanel.add(shard);
    }
  });

  // 2. 背面双道横向深色橡木加强背楞（Batten）+ 断裂端外露木筋
  for (const bx of [-0.34, 0.08]) {
    const batten = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.032, 0.50)), darkBarkMat);
    batten.position.set(bx, -0.028, -0.002);
    coachPanel.add(batten);
  }
  const crackedFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.048, 0.044)), darkBarkMat);
  crackedFrame.position.set(-0.12, 0.004, 0.268);
  coachPanel.add(crackedFrame);

  // 3. 做旧古铜折角包角铁皮 + 细窄古铜边条 + 8 颗精致圆头古铜铆钉（彻底取代刺眼大金条！）
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.012, 6, 5));
  const leftBronzeRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.046, 0.052, 0.54)), agedBronzeMat);
  leftBronzeRail.position.set(-0.465, 0.003, -0.002);
  coachPanel.add(leftBronzeRail);

  const cornerSpecs = [
    { zSign: -1, armX: 0.21, armZ: 0.18 },
    { zSign: 1, armX: 0.24, armZ: 0.18 },
  ];
  cornerSpecs.forEach(({ zSign, armX, armZ }) => {
    const cArmX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(armX, 0.054, 0.050)), agedBronzeMat);
    cArmX.position.set(-0.465 + armX * 0.5, 0.004, zSign * 0.245);
    const cArmZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.054, armZ)), agedBronzeMat);
    cArmZ.position.set(-0.465, 0.004, zSign * (0.270 - armZ * 0.5));
    coachPanel.add(cArmX, cArmZ);
    // 每只古铜包角钉 4 颗细圆头铆钉
    for (const [rx, rz] of [[-0.455, zSign * 0.242], [-0.39, zSign * 0.245], [-0.31, zSign * 0.245], [-0.462, zSign * 0.15]]) {
      const rv = new THREE.Mesh(rivetGeo, agedBronzeMat);
      rv.position.set(rx, 0.032, rz);
      coachPanel.add(rv);
    }
  });
  // 断裂边缘一处半掀歪斜的古铜残扣片
  const bentCorner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.046, 0.052)), agedBronzeMat);
  bentCorner.position.set(0.32, 0.010, -0.22);
  bentCorner.rotation.set(0.08, -0.32, 0.18);
  coachPanel.add(bentCorner);

  // 4. 残板左下方一角自然积覆的哑光薄雪，无缝衔接雪地
  const panelSnow = new THREE.Mesh(tracker.geo(createWindDriftSnowGeo(THREE, 0.36, 0.24, 0.045, 31.7)), snowMat);
  panelSnow.position.set(-0.30, 0.024, 0.14);
  coachPanel.add(panelSnow);

  const stumpGroup = new THREE.Group();
  stumpGroup.position.set(0.92, 0.0, 0.22);
  const stumpOuter = new THREE.Mesh(tracker.geo(createSplitTreeStumpGeo(THREE, 7.3)), darkBarkMat);
  stumpOuter.castShadow = true;
  stumpOuter.receiveShadow = true;
  // 劈裂豁口内露出的浅棕心材尖木茬
  for (let sp = 0; sp < 3; sp++) {
    const sh = 0.16 + sp * 0.06;
    const shard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, sh, 5)), splinterWoodMat);
    shard.position.set(-0.04 + sp * 0.055, 0.38 + sh * 0.38, (sp - 1) * 0.04);
    shard.rotation.set((sp - 1) * 0.14, sp * 1.2, (sp - 1) * 0.22);
    stumpGroup.add(shard);
  }
  const stumpSnow = new THREE.Mesh(tracker.geo(createWindDriftSnowGeo(THREE, 0.32, 0.26, 0.060, 9.1)), snowMat);
  stumpSnow.position.set(-0.02, 0.39, 0.02);
  stumpSnow.rotation.z = 0.24;
  stumpGroup.add(stumpOuter, stumpSnow);
  debrisGroup.add(snappedAxle, coachPanel, stumpGroup);

  // P1-4：从断车轮延伸向东的双道深陷逃亡雪辙贴片（逐顶点精准贴合雪坡起伏）
  const spurRutCanvas = makeSafeCanvas(512, 128);
  if (spurRutCanvas) {
    const srCtx = spurRutCanvas.getContext('2d');
    srCtx.clearRect(0, 0, 512, 128);
    for (const ry of [38, 90]) {
      for (let rx = 18; rx <= 494; rx += 5) {
        const yOff = Math.sin(rx * 0.022) * 5.0;
        const fade = Math.min(1, (rx - 18) / 72, (494 - rx) / 72);
        const g = srCtx.createRadialGradient(rx, ry + yOff, 1, rx, ry + yOff, 11);
        g.addColorStop(0.0, `rgba(28, 42, 68, ${(0.42 * fade).toFixed(3)})`);
        g.addColorStop(0.6, `rgba(48, 70, 104, ${(0.22 * fade).toFixed(3)})`);
        g.addColorStop(1.0, 'rgba(48, 70, 104, 0)');
        srCtx.fillStyle = g;
        srCtx.beginPath();
        srCtx.arc(rx, ry + yOff, 11, 0, Math.PI * 2);
        srCtx.fill();
      }
    }
    const spurRutTex = tracker.tex(new THREE.CanvasTexture(spurRutCanvas));
    if ('SRGBColorSpace' in THREE) spurRutTex.colorSpace = THREE.SRGBColorSpace;
    spurRutTex.needsUpdate = true;
    const spurGeo = tracker.geo(new THREE.PlaneGeometry(6.8, 1.55, 20, 6));
    spurGeo.rotateX(-Math.PI * 0.5);
    const spPos = spurGeo.attributes.position;
    for (let i = 0; i < spPos.count; i++) {
      const lx = spPos.getX(i);
      const lz = spPos.getZ(i);
      spPos.setY(i, sampleGroundY(5.6 + lx, 1.45 + lz) + 0.015);
    }
    spPos.needsUpdate = true;
    spurGeo.computeVertexNormals();
    const spurMesh = new THREE.Mesh(
      spurGeo,
      tracker.mat(new THREE.MeshStandardMaterial({
        map: spurRutTex,
        transparent: true,
        opacity: 0.86,
        roughness: 0.90,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }))
    );
    spurMesh.position.set(5.6, 0, 1.45);
    spurMesh.rotation.y = 0.24;
    group.add(spurMesh);
  }

  /* ==========================================================================
   * 【四】黑冰水洼边沿互动视觉点缀（-0.85, 1.65）+ R6 次级微细节（零肥皂蛋零鲨鱼鳍）
   * ========================================================================== */
  const puddleFxGroup = new THREE.Group();
  puddleFxGroup.position.set(-0.85, sampleGroundY(-0.85, 1.65) + 0.032, 1.65);
  const iceBurstRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffb454,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceBurstRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.68, 0.86, 28)), iceBurstRingMat);
  iceBurstRing.rotation.x = -Math.PI * 0.5;
  const iceBurstBlueMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceBurstBlue = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.42, 0.54, 24)), iceBurstBlueMat);
  iceBurstBlue.rotation.x = -Math.PI * 0.5;

  // P0-5：平贴水洼冰岸的薄霜结冰冰膜片（彻底删除凸起鲨鱼鳍圆锥）
  const rimePatchMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.32,
    metalness: 0.04,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));
  [
    [-1.46, 0.005, 0.36, 0.32, 0.16, 0.42],
    [-1.18, 0.005, 0.56, 0.26, 0.14, -0.35],
    [1.38, 0.005, -0.32, 0.30, 0.15, 0.65],
  ].forEach(([sx, sy, sz, rx, rz, ry]) => {
    const patch = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1, 14)), rimePatchMat);
    patch.rotation.set(-Math.PI * 0.5, 0, ry);
    patch.scale.set(rx, rz, 1);
    patch.position.set(sx, sy, sz);
    puddleFxGroup.add(patch);
  });
  const wetScrap = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.24, 0.18)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: escapeMapTex, color: 0xb8c4d8, roughness: 0.42, side: THREE.DoubleSide }))
  );
  wetScrap.rotation.set(-Math.PI * 0.5, 0.48, 0);
  wetScrap.position.set(-0.92, 0.008, 0.62);
  puddleFxGroup.add(iceBurstRing, iceBurstBlue, wetScrap);
  group.add(puddleFxGroup);

  // P0-3 + P0-4 #5：彻底移除浮空 papers 散片与均匀黑豆 pebbles！改用 4 片逐片精确贴地 (y = groundY + 0.008) 的焦边羊皮纸残页 + 接触阴影
  const looseParchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: escapeMapTex,
    color: 0xd8cdb6,
    roughness: 0.88,
    side: THREE.DoubleSide,
  }));
  const loosePapers = [
    { x: -6.15, z: -1.18, w: 0.24, d: 0.18, ry: 0.82, seed: 11.2 },
    { x: -4.26, z: -1.86, w: 0.22, d: 0.16, ry: -0.45, seed: 19.6 },
    { x: 2.38, z: 1.62, w: 0.25, d: 0.19, ry: 0.34, seed: 27.3 },
    { x: 3.18, z: 1.88, w: 0.21, d: 0.16, ry: -0.92, seed: 35.8 },
  ];
  loosePapers.forEach((lp) => {
    const gy = sampleGroundY(lp.x, lp.z);
    const pg = new THREE.Group();
    pg.position.set(lp.x, gy, lp.z);
    pg.rotation.y = lp.ry;
    const pSh = H.createContactShadowDecal(tracker, { w: lp.w * 1.16, d: lp.d * 1.16, opacity: 0.30, y: 0.004, shape: 'rect' });
    const pMesh = new THREE.Mesh(tracker.geo(createCurledLetterGeo(THREE, lp.w, lp.d, 0.011, lp.seed)), looseParchmentMat);
    pMesh.position.y = 0.008;
    pg.add(pSh, pMesh);
    group.add(pg);
  });

  // P0-5：贴合地形的低矮哑光风蚀雪脊（完全避开全部 4 处黑冰水洼与希尔维亚正面视线）
  const snowDriftRidges = [
    { x: -10.8, z: -2.55, w: 6.2, d: 1.55, h: 0.14, ry: 0.06, seed: 601 },
    { x: -14.2, z: 2.85, w: 5.4, d: 1.45, h: 0.13, ry: -0.05, seed: 602 },
    { x: 9.8, z: 2.65, w: 7.4, d: 1.55, h: 0.14, ry: 0.04, seed: 603 },
    { x: 14.6, z: -2.45, w: 6.4, d: 1.50, h: 0.13, ry: -0.06, seed: 604 },
  ];
  for (let i = 0; i < snowDriftRidges.length; i++) {
    const dr = snowDriftRidges[i];
    const drift = new THREE.Mesh(
      tracker.geo(createWindDriftSnowGeo(THREE, dr.w, dr.d, dr.h, dr.seed, dr.x, dr.z)),
      snowMat
    );
    drift.position.set(dr.x, sampleGroundY(dr.x, dr.z), dr.z);
    drift.rotation.y = dr.ry;
    drift.receiveShadow = true;
    group.add(drift);
  }

  // P0-4 #6：稀疏贴地断松枝（彻底避开木桩周边 [-12.5, -7.2]、破马车残轮上方雪地与主角正面通道，零孤立细木条！）
  const twigCoords = [
    [-16.2, -1.95], [-15.1, 2.55], [-13.4, 2.72],
    [6.8, 2.45], [8.9, -2.12],
    [11.4, 2.52], [13.2, -2.02], [15.4, 2.48], [16.8, -1.98],
  ];
  const twigGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.026, 0.62, 5));
  twigGeo.rotateZ(Math.PI * 0.5);
  const twigInst = new THREE.InstancedMesh(twigGeo, darkBarkMat, twigCoords.length);
  const tmpDummy = new THREE.Object3D();
  for (let i = 0; i < twigCoords.length; i++) {
    const [tx, tz] = twigCoords[i];
    tmpDummy.position.set(tx, sampleGroundY(tx, tz) + 0.014, tz);
    tmpDummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const sc = 0.72 + rng() * 0.52;
    tmpDummy.scale.set(sc, sc, sc);
    tmpDummy.updateMatrix();
    twigInst.setMatrixAt(i, tmpDummy.matrix);
  }
  twigInst.instanceMatrix.needsUpdate = true;
  group.add(twigInst);

  // R6 道具旁低矮覆雪冷杉灌丛点缀（与倒伏枯松干、北境界碑及断轮树桩保持 >= 0.72m 清晰净距，零穿模！）
  [
    [-7.55, -2.25, 1.24, 0.80, 701],
    [-10.25, -2.72, 1.22, 0.76, 702],
    [4.95, 2.82, 1.24, 0.78, 703],
  ].forEach(([bx, bz, bw, bh, sd]) => {
    const b = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: bw,
      height: bh,
      depth: bw * 0.8,
      layers: 5,
      swayAmp: 0.05,
      seed: sd,
      withShadow: true,
    });
    b.position.set(bx, sampleGroundY(bx, bz) - 0.04, bz);
    group.add(b);
    foliageItems.push(b);
  });

  /* ==========================================================================
   * 【五】R8 3 处克制催泪的原著转折点 [E] 微交互（与既有出口/交互严格零重叠）
   *   1. escape_satchel_clasp       @ (-5.55, -1.05) r=1.45
   *   2. northern_milestone_stele   @ (-3.95,  1.68) r=1.35
   *   3. black_ice_fire_reflection  @ (-0.92,  1.98) r=1.32
   * ========================================================================== */
  const fxState = {
    satchelTimer: 0,
    satchelIdx: 0,
    mileTimer: 0,
    mileIdx: 0,
    iceTimer: 0,
    iceIdx: 0,
  };

  const satchelLines = [
    '半埋在积雪里的皮行囊没来得及系紧，敞开的夹层滚出几册捆得匆忙的领地契据。旁边落着一枚磨亮的维斯特利亚银扣，扣背还沾着一点没来得及擦净的炉灰。',
    '倒在雪里的黄铜风灯只剩一点将熄未熄的灯芯。大概是有人匆忙换马时绊到了树根，连捡起斗篷扣的半息工夫都没敢耽搁。',
    '折开一角的羊皮地图上，通往北境官道的驿站被炭笔急急圈了两道。火漆压得歪斜，却把每一处能避开大路追骑的岔口都标了出来。',
  ];

  const milestoneLines = [
    '指尖扫去石槽里的冻雪，「维斯特利亚公爵领 · 往北境官道」的刻字在远火微光里显出轮廓。往常坐马车出远门时，这块界碑总是在打盹间一晃而过。',
    '碑顶结了一排细长冰凌，在夜风里被远处火光映得发红。跨过这条界线，身后便不再是能安心喝茶看书的领地，而是一路向北的漫长冬途。',
    '倾斜的铁艺灯柱在暴雪里咯吱作响，灯罩结着薄霜却仍稳稳亮着微光。希尔维亚把领口拢紧了些：「至少风雪还没把北上的路彻底封死。」',
  ];

  const blackIceLines = [
    '车辙碾出的浅洼结了半层薄黑冰，冰下残水里同时映着两片天——左侧是吞没公爵府西翼的赤红火云，右侧却悬着一轮冷得发白的圆月。',
    '一枚飘落的余烬坠在黑冰边缘，「嗤」地化开一小圈水汽便熄了。冰面微微颤动，把火光与雪影揉成细碎的橘蓝波纹。',
    '水洼映出她被冷风吹乱的银发。希尔维亚站起身，没有再多看那片摇晃的红光：「等走过这个冬天，总会有重新安稳下来的一天。」',
  ];

  // P1-4：隐藏所有悬浮 Octahedron 菱形宝石并近距离淡入地面环（待机零黄色调试光环！）
  function addInteractMarker(x, z, color, fadeOuter = 1.92, fadeInner = 1.05, maxOpacity = 0.24) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false, opacity: 0 });
    m.group.position.set(x, sampleGroundY(x, z) + 0.02, z);
    let ringMesh = null;
    m.group.traverse((ch) => {
      if (!ch || !ch.isMesh) return;
      if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
      } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ringMesh = ch;
        ch.material.uniforms.uOpacity.value = 0;
        ch.visible = false;
      }
    });
    group.add(m.group);
    interactMarkers.push({ marker: m, ringMesh, mx: x, mz: z, fadeOuter, fadeInner, maxOpacity });
  }
  // escape_satchel_clasp 距初始点(-4.2, 0.8)约 2.29m，设定 fadeOuter = 1.92 确保待机 100% 隐藏零黄环
  addInteractMarker(-5.55, -1.05, 0xfbbf24, 1.92, 1.05, 0.24);
  addInteractMarker(-11.75, -1.55, 0x93c5fd, 2.25, 1.20, 0.24);
  addInteractMarker(-0.92, 1.98, 0x7dd3fc, 2.20, 1.15, 0.24);

  const interactables = [
    {
      id: 'escape_satchel_clasp',
      label: '雪中遗落的银扣与皮行囊',
      prompt: '按 [E] 拾看雪中银质斗篷扣与散落行囊',
      x: -5.55,
      z: -1.05,
      radius: 1.45,
      onInteract(api) {
        fxState.satchelTimer = 4.2;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          scheduleEvent(0.24, () => api.playSfx('chime'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffb454, intensity: 4.0, x: -5.75, y: 1.3, z: -1.68 });
        }
        const msg = satchelLines[fxState.satchelIdx % satchelLines.length];
        fxState.satchelIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
    {
      id: 'northern_milestone_stele',
      label: '映着远火的北境里程界碑',
      prompt: '按 [E] 拂去界碑积雪 · 辨认刻铭与路标',
      x: -11.75,
      z: -1.55,
      radius: 1.45,
      onInteract(api) {
        fxState.mileTimer = 4.4;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('step');
          scheduleEvent(0.22, () => api.playSfx('wind'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.8, x: MILE_X, y: 1.7, z: MILE_Z });
        }
        const msg = milestoneLines[fxState.mileIdx % milestoneLines.length];
        fxState.mileIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
    {
      id: 'black_ice_fire_reflection',
      label: '半冻黑冰水洼中的火光倒影',
      prompt: '按 [E] 俯看半冻黑冰水洼 · 映照火光与月影',
      x: -0.92,
      z: 1.98,
      radius: 1.32,
      onInteract(api) {
        fxState.iceTimer = 3.8;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('crystal');
          scheduleEvent(0.20, () => api.playSfx('fire'));
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xff8c38, intensity: 4.2, x: -0.85, y: 0.9, z: 1.65 });
        }
        const msg = blackIceLines[fxState.iceIdx % blackIceLines.length];
        fxState.iceIdx++;
        if (api && typeof api.notify === 'function') api.notify(msg, 5000);
      },
    },
  ];

  /* ==========================================================================
   * 【六】每帧实时动画与资源回收（零每帧 GC）
   * ========================================================================== */
  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = Math.max(0.25, typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72);
    const night = THREE.MathUtils.clamp(safeEnv.nightFactor ?? 0.85, 0, 1);
    const dusk = THREE.MathUtils.clamp(safeEnv.duskFactor || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    // 1. 驱动延迟音效事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互视觉脉冲衰减
    let satchelBoost = 0;
    if (fxState.satchelTimer > 0) {
      fxState.satchelTimer = Math.max(0, fxState.satchelTimer - safeDt);
      satchelBoost = Math.sin((1 - fxState.satchelTimer / 4.2) * Math.PI);
    }
    let mileBoost = 0;
    if (fxState.mileTimer > 0) {
      fxState.mileTimer = Math.max(0, fxState.mileTimer - safeDt);
      mileBoost = Math.sin((1 - fxState.mileTimer / 4.4) * Math.PI);
    }
    if (fxState.iceTimer > 0) {
      fxState.iceTimer = Math.max(0, fxState.iceTimer - safeDt);
      const p = 1 - fxState.iceTimer / 3.8;
      const envFade = Math.sin(p * Math.PI);
      iceBurstRingMat.opacity = envFade * 0.62;
      iceBurstRing.scale.setScalar(0.65 + p * 1.15);
      iceBurstBlueMat.opacity = envFade * 0.56;
      iceBurstBlue.scale.setScalar(0.55 + p * 1.35);
    } else {
      iceBurstRingMat.opacity = 0;
      iceBurstBlueMat.opacity = 0;
    }

    // 3. 倒地黄铜风灯残焰颤动（严控玻璃 emissiveIntensity <= 0.86 防过曝）+ 维斯特利亚银扣微闪
    const wickJitter = 0.80 + 0.12 * Math.sin(elapsed * 12.6) + 0.08 * Math.cos(elapsed * 21.3);
    const warmBase = 0.56 + night * 0.28 + dusk * 0.12 + satchelBoost * 0.20;
    tlGlassMat.emissiveIntensity = Math.min(0.86, 0.74 * warmBase * wickJitter);
    tlFlame.scale.set(0.9 + 0.14 * Math.sin(elapsed * 15.0), (0.78 + 0.28 * wickJitter) * (1 + satchelBoost * 0.34), 0.9);
    tlFlameMat.opacity = Math.min(0.88, 0.76 * wickJitter + satchelBoost * 0.12);
    if (tippedGlowMat) {
      tippedGlowMat.opacity = Math.min(0.26, (0.14 + night * 0.08 + satchelBoost * 0.08) * wickJitter);
    }
    silverMat.emissiveIntensity = 0.20 + 0.12 * Math.sin(elapsed * 2.9) + satchelBoost * 0.55;
    royalEnamelMat.emissiveIntensity = 0.36 + 0.16 * Math.cos(elapsed * 2.4) + satchelBoost * 0.62;

    // 4. 倾斜守夜灯柱随暴雪微晃 + 柔和暖晕呼吸（控曝）
    for (let i = 0; i < watchLanterns.length; i++) {
      const wl = watchLanterns[i];
      const boost = wl.tag === 'mile' ? mileBoost : 0;
      wl.post.setForcedOn(boost > 0.12);
      wl.post.update(elapsed, safeEnv);
      wl.post.rotation.z = wl.baseTiltZ + Math.sin(elapsed * (2.2 + wind * 1.8) + wl.phase) * (0.012 + wind * 0.016);
      if (wl.poolMat) {
        const br = 0.86 + 0.14 * Math.sin(elapsed * 5.8 + wl.phase);
        wl.poolMat.opacity = Math.min(0.26, (0.13 + night * 0.09 + dusk * 0.05 + boost * 0.10) * br);
      }
    }

    // 5. 账簿铜书签微动、覆雪灌丛与散落纸页风拂、交互地标近距离渐显（待机零黄环，默认出生点同步 (-3.6, 0.75)）
    deedBooks.update(elapsed);
    for (let i = 0; i < foliageItems.length; i++) foliageItems[i].update(elapsed, safeEnv);
    for (let i = 0; i < scatterClusters.length; i++) scatterClusters[i].update(elapsed, safeEnv);
    const pX = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -3.6;
    const pZ = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 0.75;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = Math.hypot(pX - im.mx, pZ - im.mz);
      if (dist >= im.fadeOuter) {
        if (im.ringMesh) {
          im.ringMesh.visible = false;
          im.ringMesh.material.uniforms.uOpacity.value = 0;
        }
      } else {
        im.marker.update(elapsed);
        const fade = THREE.MathUtils.smoothstep(im.fadeOuter - dist, 0, im.fadeOuter - im.fadeInner);
        if (im.ringMesh) {
          im.ringMesh.visible = fade > 0.01;
          im.ringMesh.material.uniforms.uOpacity.value = im.maxOpacity * fade;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    watchLanterns.length = 0;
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

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
