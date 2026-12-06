(function(global){
'use strict';
/**
 * graveyard_manor.js
 * 场景 5：白昼里的夜 · 西林引水渠与公爵墓园（间章悬疑推理核心场景）
 *
 * 空间结构：
 * - 左半区（x: -19..-1）：湿润泥径、新建石砌西林引水渠、青石拱桥、带刺荆棘丛与案发线索
 * - 中景后径（x: -1..1）：通往庄园后山雪林的幽暗松林夹道与铁艺小边门
 * - 右半区（x: 1..19）：墨黑铁艺矛尖围栏、维斯特利亚公爵雕花主碑、哀悼天使石雕、群碑与寒鸦
 * - 天穹异象：墓园上空隐现可触发的自定义 GLSL 银紫静止日蚀与月影迟滞光柱
 */

const SCENE_META = {
  id: 'graveyard_manor',
  leafType: 'crystal',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.4, maxZ: 3.0 },
  camera: { height: 5.1, dist: 15.2, fov: 37, lookY: 2.3, minX: -14.5, maxX: 14.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['冰晶宫殿·案发现场时间凝滞复盘', '静止日蚀·月影迟滞异象'],
};

/* ============================================================================
 * 本场景专属程序化 CanvasTexture 生成器（均由 tracker.tex 独立托管释放）
 * ============================================================================ */

/** 生成维斯特利亚公爵家族主碑高清提瓦特花体碑铭与阴刻凹凸贴图（512×768，零中英文/数字） */
function createMainSteleTexture(THREE, tracker, helpers = null) {
  if (typeof document === 'undefined' || !document.createElement) return { map: null, bumpMap: null };
  const W = 512;
  const H = 768;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) return { map: null, bumpMap: null };

  const bc = document.createElement('canvas');
  bc.width = W;
  bc.height = H;
  const bgCtx = bc.getContext('2d');

  // 1. 明润雪瓷冷灰大理石底色与细腻风化雨渍
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#e3eaf3');
  bg.addColorStop(0.56, '#ced8e6');
  bg.addColorStop(1.0, '#9aa8bc');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  if (bgCtx) {
    bgCtx.fillStyle = '#c8c8c8';
    bgCtx.fillRect(0, 0, W, H);
  }

  // 大理石细脉与底部克制微苔
  for (let i = 0; i < 950; i++) {
    const px = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * W;
    const py = Math.abs((Math.sin(i * 78.233) * 19341.123) % 1) * H;
    const rw = 3 + (i % 6);
    const rh = 2 + (i % 5);
    g.fillStyle = py > 610 ? 'rgba(54,82,70,0.14)' : 'rgba(56,70,92,0.065)';
    g.fillRect(px, py, rw, rh);
    if (bgCtx) {
      bgCtx.fillStyle = (i & 1) ? 'rgba(220,220,220,0.14)' : 'rgba(155,155,155,0.14)';
      bgCtx.fillRect(px, py, rw, rh);
    }
  }

  // 2. 哥特尖拱雕花内框（同步写入阴刻凹凸槽）
  const traceArch = (ctx, pad, topY, springY, botY) => {
    ctx.beginPath();
    ctx.moveTo(pad, botY);
    ctx.lineTo(pad, springY);
    ctx.quadraticCurveTo(pad, topY + 42, W * 0.5, topY);
    ctx.quadraticCurveTo(W - pad, topY + 42, W - pad, springY);
    ctx.lineTo(W - pad, botY);
    ctx.closePath();
  };
  g.strokeStyle = '#2c3a4f';
  g.lineWidth = 9;
  traceArch(g, 40, 34, 210, 724);
  g.stroke();
  g.strokeStyle = 'rgba(248,252,255,0.82)';
  g.lineWidth = 3.5;
  traceArch(g, 52, 48, 216, 712);
  g.stroke();
  if (bgCtx) {
    bgCtx.strokeStyle = '#383838';
    bgCtx.lineWidth = 10;
    traceArch(bgCtx, 40, 34, 210, 724);
    bgCtx.stroke();
    bgCtx.strokeStyle = '#f2f2f2';
    bgCtx.lineWidth = 4;
    traceArch(bgCtx, 52, 48, 216, 712);
    bgCtx.stroke();
  }

  // 3. 顶部维斯特利亚雪花百合盾徽浮雕
  const cx = 256;
  const cy = 192;
  g.fillStyle = 'rgba(232,240,252,0.52)';
  g.strokeStyle = '#1f2d42';
  g.lineWidth = 4.5;
  g.beginPath();
  g.moveTo(cx, cy - 66);
  g.lineTo(cx + 58, cy - 42);
  g.quadraticCurveTo(cx + 56, cy + 28, cx, cy + 68);
  g.quadraticCurveTo(cx - 56, cy + 28, cx - 58, cy - 42);
  g.closePath();
  g.fill();
  g.stroke();
  if (bgCtx) {
    bgCtx.fillStyle = '#e4e4e4';
    bgCtx.strokeStyle = '#2c2c2c';
    bgCtx.lineWidth = 5;
    bgCtx.beginPath();
    bgCtx.moveTo(cx, cy - 66);
    bgCtx.lineTo(cx + 58, cy - 42);
    bgCtx.quadraticCurveTo(cx + 56, cy + 28, cx, cy + 68);
    bgCtx.quadraticCurveTo(cx - 56, cy + 28, cx - 58, cy - 42);
    bgCtx.closePath();
    bgCtx.fill();
    bgCtx.stroke();
  }

  g.strokeStyle = '#24344c';
  g.lineWidth = 3.6;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
    g.stroke();
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26, 10, 4.5, a, 0, Math.PI * 2);
    g.fillStyle = 'rgba(244,249,255,0.88)';
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.arc(cx, cy, 10, 0, Math.PI * 2);
  g.fillStyle = '#e0f2fe';
  g.fill();
  g.stroke();

  // 4. 高对比深炭蓝阴刻提瓦特/枫丹风纯矢量古碑花体铭文（双偏移斜面受光 + 同步凹凸槽，零中英文/数字）
  if (typeof helpers?.drawFantasyScript === 'function') {
    const drawChiseledFantasy = (cy, maxW, { size, seed, density = 0.78, withFlourish = false }) => {
      const lw = Math.max(2.0, size * 0.115);
      helpers.drawFantasyScript(g, 256 + 2.2, cy + 2.2, maxW, {
        size,
        color: 'rgba(248, 252, 255, 0.88)',
        accentColor: 'rgba(248, 252, 255, 0.88)',
        align: 'center',
        seed,
        density,
        weight: lw + 0.6,
        withFlourish,
      });
      helpers.drawFantasyScript(g, 256, cy, maxW, {
        size,
        color: '#0e1726',
        accentColor: '#1e324a',
        align: 'center',
        seed,
        density,
        weight: lw,
        withFlourish,
      });
      if (bgCtx) {
        helpers.drawFantasyScript(bgCtx, 256 + 2.0, cy + 2.0, maxW, {
          size,
          color: '#f0f0f0',
          accentColor: '#f0f0f0',
          align: 'center',
          seed,
          density,
          weight: lw + 0.8,
          withFlourish,
        });
        helpers.drawFantasyScript(bgCtx, 256, cy, maxW, {
          size,
          color: '#181818',
          accentColor: '#181818',
          align: 'center',
          seed,
          density,
          weight: lw + 0.4,
          withFlourish,
        });
      }
    };

    // 顶部三行庄严主副铭题
    drawChiseledFantasy(312, 336, { size: 30, seed: 2101, density: 0.74, withFlourish: true });
    drawChiseledFantasy(360, 356, { size: 32, seed: 2143, density: 0.78, withFlourish: true });
    drawChiseledFantasy(402, 310, { size: 20, seed: 2189, density: 0.72, withFlourish: false });

    g.strokeStyle = '#2c3c54';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(104, 434);
    g.lineTo(408, 434);
    g.stroke();
    if (bgCtx) {
      bgCtx.strokeStyle = '#282828';
      bgCtx.lineWidth = 4;
      bgCtx.beginPath();
      bgCtx.moveTo(104, 434);
      bgCtx.lineTo(408, 434);
      bgCtx.stroke();
    }

    // 下段四行古碑花体悼铭（末行带星芒饰线）
    const bodySpecs = [
      { y: 486, size: 22, maxW: 344, seed: 2231, density: 0.80, flourish: false },
      { y: 538, size: 22, maxW: 332, seed: 2273, density: 0.76, flourish: false },
      { y: 590, size: 22, maxW: 324, seed: 2319, density: 0.74, flourish: false },
      { y: 644, size: 24, maxW: 292, seed: 2371, density: 0.66, flourish: true },
    ];
    for (let idx = 0; idx < bodySpecs.length; idx++) {
      const sp = bodySpecs[idx];
      drawChiseledFantasy(sp.y, sp.maxW, {
        size: sp.size,
        seed: sp.seed,
        density: sp.density,
        withFlourish: sp.flourish,
      });
    }
  } else {
    g.strokeStyle = '#2c3c54';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(104, 434);
    g.lineTo(408, 434);
    g.stroke();
  }

  // 细微岁月石纹裂痕
  g.strokeStyle = 'rgba(24,34,50,0.34)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(412, 134);
  g.lineTo(386, 186);
  g.lineTo(398, 232);
  g.lineTo(372, 276);
  g.stroke();

  const map = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;
  return { map: tracker.tex(map), bumpMap: tracker.tex(bumpMap) };
}

/** 生成左侧利维莫尔镇旧石柱界碑高清提瓦特花体碑铭与阴刻凹凸贴图（512×768，零中英文/数字） */
function createBoundaryMarkerTexture(THREE, tracker, helpers = null) {
  if (typeof document === 'undefined' || !document.createElement) return { map: null, bumpMap: null };
  const W = 512;
  const H = 768;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) return { map: null, bumpMap: null };

  const bc = document.createElement('canvas');
  bc.width = W;
  bc.height = H;
  const bgCtx = bc.getContext('2d');

  // 明润风化雪瓷石灰岩底色（冷月夜雾下保证极佳铭文对比度与石雕高级感）
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#dce5f0');
  bg.addColorStop(0.58, '#c4d0df');
  bg.addColorStop(1.0, '#92a2b6');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  if (bgCtx) {
    bgCtx.fillStyle = '#c8c8c8';
    bgCtx.fillRect(0, 0, W, H);
  }

  // 细密石材晶粒与底部轻苔斑点
  for (let i = 0; i < 1100; i++) {
    const px = Math.abs((Math.sin(i * 41.3) * 9871) % 1) * W;
    const py = Math.abs((Math.cos(i * 17.9) * 4321) % 1) * H;
    const rw = 3 + (i % 5);
    const rh = 3 + (i % 4);
    g.fillStyle = py > 610 ? 'rgba(46,78,62,0.18)' : 'rgba(30,42,60,0.065)';
    g.fillRect(px, py, rw, rh);
    if (bgCtx) {
      bgCtx.fillStyle = (i & 1) ? 'rgba(218,218,218,0.15)' : 'rgba(150,150,150,0.15)';
      bgCtx.fillRect(px, py, rw, rh);
    }
  }

  // 双重立体倒角阴刻石框（同步写入凹凸槽）
  g.strokeStyle = '#1e2c40';
  g.lineWidth = 11;
  g.strokeRect(26, 26, W - 52, H - 52);
  g.strokeStyle = 'rgba(248,252,255,0.84)';
  g.lineWidth = 4;
  g.strokeRect(40, 40, W - 80, H - 80);
  if (bgCtx) {
    bgCtx.strokeStyle = '#242424';
    bgCtx.lineWidth = 12;
    bgCtx.strokeRect(26, 26, W - 52, H - 52);
    bgCtx.strokeStyle = '#f2f2f2';
    bgCtx.lineWidth = 4;
    bgCtx.strokeRect(40, 40, W - 80, H - 80);
  }

  // 顶部维斯特利亚雪花百合小纹章与雕刻花饰分隔线
  const drawDivider = (y) => {
    g.strokeStyle = '#26364d';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(74, y);
    g.lineTo(222, y);
    g.moveTo(290, y);
    g.lineTo(438, y);
    g.stroke();
    g.beginPath();
    g.moveTo(256, y - 12);
    g.lineTo(272, y);
    g.lineTo(256, y + 12);
    g.lineTo(240, y);
    g.closePath();
    g.fillStyle = '#26364d';
    g.fill();
    if (bgCtx) {
      bgCtx.strokeStyle = '#222222';
      bgCtx.lineWidth = 5;
      bgCtx.beginPath();
      bgCtx.moveTo(74, y);
      bgCtx.lineTo(222, y);
      bgCtx.moveTo(290, y);
      bgCtx.lineTo(438, y);
      bgCtx.stroke();
    }
  };

  // 顶部家族冰晶菱徽
  g.strokeStyle = '#1e2d42';
  g.lineWidth = 4.5;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
    g.beginPath();
    g.moveTo(256, 108);
    g.lineTo(256 + Math.cos(a) * 34, 108 + Math.sin(a) * 34);
    g.stroke();
  }
  g.beginPath();
  g.arc(256, 108, 12, 0, Math.PI * 2);
  g.fillStyle = '#e0f2fe';
  g.fill();
  g.stroke();

  drawDivider(168);
  drawDivider(314);
  drawDivider(534);

  // 纯矢量石雕左向箭纹 + 提瓦特风界碑花体石刻（双偏移斜面阴刻 + 凹凸槽，零中英文/数字）
  const strokeBoundaryRelief = (drawFn, lw = 4.6) => {
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(248, 253, 255, 0.88)';
    g.lineWidth = lw + 1.6;
    g.translate(2.5, 2.5);
    drawFn(g);
    g.stroke();
    g.restore();

    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = '#132033';
    g.lineWidth = lw;
    drawFn(g);
    g.stroke();
    g.restore();

    if (bgCtx) {
      bgCtx.save();
      bgCtx.lineCap = 'round';
      bgCtx.lineJoin = 'round';
      bgCtx.strokeStyle = '#f2f2f2';
      bgCtx.lineWidth = lw + 1.5;
      bgCtx.translate(2.2, 2.2);
      drawFn(bgCtx);
      bgCtx.stroke();
      bgCtx.restore();

      bgCtx.save();
      bgCtx.lineCap = 'round';
      bgCtx.lineJoin = 'round';
      bgCtx.strokeStyle = '#181818';
      bgCtx.lineWidth = lw + 0.8;
      drawFn(bgCtx);
      bgCtx.stroke();
      bgCtx.restore();
    }
  };

  // 上栏：纯几何左向风化石雕指向箭纹
  strokeBoundaryRelief((ctx2) => {
    ctx2.beginPath();
    ctx2.moveTo(396, 242);
    ctx2.lineTo(124, 242);
    ctx2.moveTo(174, 204);
    ctx2.lineTo(120, 242);
    ctx2.lineTo(174, 280);
    ctx2.moveTo(356, 224);
    ctx2.lineTo(396, 242);
    ctx2.lineTo(356, 260);
  }, 6.0);

  if (typeof helpers?.drawFantasyScript === 'function') {
    const drawBoundFantasy = (cy, maxW, { size, seed, density = 0.78, withFlourish = true }) => {
      const lw = Math.max(2.4, size * 0.12);
      helpers.drawFantasyScript(g, 256 + 2.6, cy + 2.6, maxW, {
        size,
        color: 'rgba(248, 253, 255, 0.90)',
        accentColor: 'rgba(248, 253, 255, 0.90)',
        align: 'center',
        seed,
        density,
        weight: lw + 0.7,
        withFlourish,
      });
      helpers.drawFantasyScript(g, 256, cy, maxW, {
        size,
        color: '#09111f',
        accentColor: '#1b2b42',
        align: 'center',
        seed,
        density,
        weight: lw,
        withFlourish,
      });
      if (bgCtx) {
        helpers.drawFantasyScript(bgCtx, 256 + 2.4, cy + 2.4, maxW, {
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
          weight: lw + 0.5,
          withFlourish,
        });
      }
    };

    // 中栏：两行大号提瓦特古界碑铭文
    drawBoundFantasy(386, 356, { size: 38, seed: 2609, density: 0.76, withFlourish: true });
    drawBoundFantasy(468, 344, { size: 36, seed: 2657, density: 0.72, withFlourish: true });
    // 下栏：两行领地古铭
    drawBoundFantasy(598, 336, { size: 28, seed: 2707, density: 0.74, withFlourish: true });
    drawBoundFantasy(660, 312, { size: 22, seed: 2753, density: 0.68, withFlourish: false });
  }

  const map = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;
  return { map: tracker.tex(map), bumpMap: tracker.tex(bumpMap) };
}

/** 生成提灯铅框玻璃柔光纹理（中心暖琥珀/月蓝烛芯渐变，外缘铅格暗框，杜绝过曝纯白） */
function createLanternGlassTexture(THREE, tracker, { warm = true } = {}) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const g = c.getContext('2d');
  if (!g) return null;

  // 柔和径向芯光渐变（从内芯暖金/冷冰渐变至外框深琥珀/深蓝）
  const rad = g.createRadialGradient(64, 102, 8, 64, 96, 92);
  if (warm) {
    rad.addColorStop(0.0, '#fff2c6');
    rad.addColorStop(0.32, '#f5ba58');
    rad.addColorStop(0.70, '#b5631e');
    rad.addColorStop(1.0, '#5a2e0e');
  } else {
    rad.addColorStop(0.0, '#e6f6ff');
    rad.addColorStop(0.34, '#8cc8f5');
    rad.addColorStop(0.72, '#3d6ea3');
    rad.addColorStop(1.0, '#1e3554');
  }
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 192);

  // 顶部与底部熏暗渐晕
  const vGrad = g.createLinearGradient(0, 0, 0, 192);
  vGrad.addColorStop(0.0, 'rgba(18, 22, 32, 0.56)');
  vGrad.addColorStop(0.18, 'rgba(18, 22, 32, 0.0)');
  vGrad.addColorStop(0.82, 'rgba(18, 22, 32, 0.0)');
  vGrad.addColorStop(1.0, 'rgba(18, 22, 32, 0.52)');
  g.fillStyle = vGrad;
  g.fillRect(0, 0, 128, 192);

  // 欧式细铅框菱格窗棂
  g.strokeStyle = 'rgba(20, 24, 34, 0.72)';
  g.lineWidth = 4;
  g.strokeRect(2, 2, 124, 188);
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(0, 96);
  g.lineTo(128, 96);
  g.moveTo(64, 0);
  g.lineTo(64, 192);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 生成案发现场湿泥径与隐约靴痕贴花纹理 */
function createMudTrailTexture(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, 512, 256);

  const mud = g.createRadialGradient(256, 128, 20, 256, 128, 240);
  mud.addColorStop(0, 'rgba(34,28,24,0.82)');
  mud.addColorStop(0.65, 'rgba(42,36,30,0.48)');
  mud.addColorStop(1, 'rgba(30,28,26,0.0)');
  g.fillStyle = mud;
  g.fillRect(0, 0, 512, 256);

  // 隐约湿泥车辙与凌乱浅泥印
  g.strokeStyle = 'rgba(18,16,15,0.42)';
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(24, 152);
  g.quadraticCurveTo(230, 124, 488, 146);
  g.moveTo(32, 192);
  g.quadraticCurveTo(240, 166, 482, 188);
  g.stroke();

  for (let i = 0; i < 6; i++) {
    const px = 86 + i * 62;
    const py = 104 + (i % 2) * 26;
    g.fillStyle = 'rgba(20,24,32,0.34)';
    g.beginPath();
    g.ellipse(px, py, 14, 7, -0.14, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/* ============================================================================
 * 自定义 GLSL ShaderMaterial 构建器（Pass 3 高质量化核心）
 * ============================================================================ */

/** 冰晶宫殿 · 时间凝滞旋转时钟刻盘着色器 */
function createDeductionClockMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uActive: { value: 0.0 },
      uStage: { value: 0.0 },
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
      uniform float uActive;
      uniform float uStage;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);

        // 双层反向旋转刻度环
        float ringOuter = smoothstep(0.025, 0.0, abs(r - 0.92));
        float ringMid = smoothstep(0.022, 0.0, abs(r - 0.68));
        float ringInner = smoothstep(0.018, 0.0, abs(r - 0.36));

        float ticks12 = smoothstep(0.92, 0.99, cos((ang + uTime * 0.22) * 12.0)) * step(0.70, r) * step(r, 0.90);
        float ticks36 = smoothstep(0.88, 0.98, cos((ang - uTime * 0.45) * 36.0)) * step(0.58, r) * step(r, 0.66);

        // 六芒冰晶几何连线与凝滞扫描针
        float hex = smoothstep(0.94, 0.995, abs(cos((ang + uTime * 0.14) * 3.0))) * step(0.14, r) * step(r, 0.67);
        float hand = exp(-pow(abs(sin(ang - uTime * (0.5 + uStage * 0.35))), 2.0) * 120.0) * step(0.05, r) * step(r, 0.88);
        float pulse = smoothstep(0.06, 0.0, abs(r - fract(uTime * 0.28) * 0.95)) * (0.4 + 0.6 * uStage);

        float pattern = ringOuter + ringMid * 0.85 + ringInner * 0.7 + ticks12 * 0.95 + ticks36 * 0.65 + hex * 0.45 + hand * 0.75 + pulse * 0.8;
        float coreGlow = exp(-r * r * 5.2) * 0.32;
        float edgeFade = 1.0 - smoothstep(0.90, 1.0, r);

        vec3 iceCol = mix(vec3(0.22, 0.74, 0.97), vec3(0.85, 0.96, 1.0), clamp(pattern * 0.7 + uStage * 0.25, 0.0, 1.0));
        float alpha = clamp((pattern + coreGlow) * edgeFade * uActive, 0.0, 0.95);
        gl_FragColor = vec4(iceCol * (1.25 + uStage * 0.45), alpha);
      }
    `,
  }));
}

/** 静止日蚀 · 银紫黑日内核与迟滞重影月晕着色器 */
function createStaticEclipseMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.22 },
      uPulse: { value: 0.0 },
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
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);

        // 吞噬天光的漆黑日蚀内核
        float blackCore = 1.0 - smoothstep(0.26, 0.30, r);
        // 旋转银紫日冕与放射针芒
        float turb = sin(ang * 9.0 + uTime * 0.9) * 0.025 + cos(ang * 17.0 - uTime * 1.4) * 0.015;
        float corona = exp(-pow((r - (0.31 + turb)) * 10.5, 2.0)) * (1.15 + 0.25 * sin(uTime * 2.4 + ang * 3.0));
        float rays = pow(max(0.0, cos(ang * 6.0 - uTime * 0.35)), 8.0) * exp(-abs(r - 0.46) * 5.2) * 0.65;

        // 标志性「月影迟滞」错位重影月晕
        vec2 lagP = p - vec2(0.055 * cos(uTime * 0.65), 0.045 * sin(uTime * 0.65));
        float lagR = length(lagP);
        float lagRing = exp(-pow((lagR - 0.41) * 22.0, 2.0)) * (0.7 + 0.3 * sin(uTime * 3.0));
        float shock = exp(-pow((r - (0.34 + uPulse * 0.62)) * 16.0, 2.0)) * (1.0 - uPulse) * 1.2;

        float outerHalo = exp(-r * r * 3.4) * 0.42;
        vec3 violet = vec3(0.66, 0.34, 0.97);
        vec3 silver = vec3(0.89, 0.93, 0.98);
        vec3 col = mix(violet, silver, clamp(corona * 0.85 + rays, 0.0, 1.0)) * (corona * 1.55 + rays + lagRing * 0.95 + outerHalo + shock);
        // 内核保持深渊墨黑以凸显日蚀吞噬感
        col = mix(col, vec3(0.02, 0.02, 0.05), blackCore);

        float alpha = clamp((blackCore * 0.96 + corona + rays + lagRing + outerHalo + shock) * uIntensity, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/* ============================================================================
 * 精细几何与欧式哥特建筑/墓雕工坊（全石铁 PBR、零纯灰方砖墓碑、零 NaN）
 * ============================================================================ */

/** 生成风化哥特墓碑高清提瓦特花体碑铭与阴刻凹凸贴图（512×768，零中英文/数字） */
function createHeadstoneEpitaphTexture(THREE, tracker, variant = 0, helpers = null) {
  if (typeof document === 'undefined' || !document.createElement) return { map: null, bumpMap: null };
  const W = 512;
  const H = 768;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) return { map: null, bumpMap: null };

  const bc = document.createElement('canvas');
  bc.width = W;
  bc.height = H;
  const bgCtx = bc.getContext('2d');

  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, variant % 2 === 0 ? '#d8e1ec' : '#c0ccdc');
  bg.addColorStop(0.62, variant % 2 === 0 ? '#bac6d6' : '#a2b0c2');
  bg.addColorStop(1, '#788898');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  if (bgCtx) {
    bgCtx.fillStyle = '#c8c8c8';
    bgCtx.fillRect(0, 0, W, H);
  }

  // 风化颗粒、雨渍与青苔斑点
  for (let i = 0; i < 920; i++) {
    const px = Math.abs((Math.sin(i * 19.7 + variant * 7.3) * 43758.5) % 1) * W;
    const py = Math.abs((Math.cos(i * 41.3 + variant * 3.1) * 19341.2) % 1) * H;
    const rw = 3 + (i % 6);
    const rh = 2 + (i % 5);
    g.fillStyle = py > 580 ? 'rgba(42,74,58,0.18)' : 'rgba(26,34,48,0.075)';
    g.fillRect(px, py, rw, rh);
    if (bgCtx) {
      bgCtx.fillStyle = (i & 1) ? 'rgba(215,215,215,0.14)' : 'rgba(155,155,155,0.14)';
      bgCtx.fillRect(px, py, rw, rh);
    }
  }

  // 双层内刻哥特三叶尖拱装饰框
  const traceGothicFrame = (ctx, pad, topY, spY, botY) => {
    ctx.beginPath();
    ctx.moveTo(pad, botY);
    ctx.lineTo(pad, spY);
    ctx.quadraticCurveTo(pad, topY + 46, W * 0.5, topY);
    ctx.quadraticCurveTo(W - pad, topY + 46, W - pad, spY);
    ctx.lineTo(W - pad, botY);
    ctx.closePath();
  };
  g.strokeStyle = '#253347';
  g.lineWidth = 8;
  traceGothicFrame(g, 42, 36, 236, 718);
  g.stroke();
  g.strokeStyle = 'rgba(246,251,255,0.78)';
  g.lineWidth = 3;
  traceGothicFrame(g, 54, 52, 244, 706);
  g.stroke();
  if (bgCtx) {
    bgCtx.strokeStyle = '#2c2c2c';
    bgCtx.lineWidth = 9;
    traceGothicFrame(bgCtx, 42, 36, 236, 718);
    bgCtx.stroke();
    bgCtx.strokeStyle = '#eeeeee';
    bgCtx.lineWidth = 3.5;
    traceGothicFrame(bgCtx, 54, 52, 244, 706);
    bgCtx.stroke();
  }

  // 顶饰维斯特利亚十字或六瓣雪花百合盾徽
  g.strokeStyle = '#1e2c40';
  g.lineWidth = 5;
  if (variant % 2 === 0) {
    g.beginPath();
    g.moveTo(256, 118);
    g.lineTo(256, 244);
    g.moveTo(206, 166);
    g.lineTo(306, 166);
    g.stroke();
    g.beginPath();
    g.arc(256, 166, 32, 0, Math.PI * 2);
    g.stroke();
  } else {
    g.beginPath();
    g.arc(256, 180, 46, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
      g.beginPath();
      g.moveTo(256, 180);
      g.lineTo(256 + Math.cos(a) * 42, 180 + Math.sin(a) * 42);
      g.stroke();
    }
  }

  // 高对比深炭蓝阴刻提瓦特/枫丹风纯矢量墓碑花体铭文（3 套差异化 seed + 同步凹凸槽，零中英文/数字）
  if (typeof helpers?.drawFantasyScript === 'function') {
    const vSeed = 5100 + (variant % 3) * 211;
    const drawEpitaphFantasy = (cy, maxW, { size, seed, density = 0.78, withFlourish = false }) => {
      const lw = Math.max(2.0, size * 0.115);
      helpers.drawFantasyScript(g, 256 + 2.2, cy + 2.2, maxW, {
        size,
        color: 'rgba(246, 251, 255, 0.84)',
        accentColor: 'rgba(246, 251, 255, 0.84)',
        align: 'center',
        seed,
        density,
        weight: lw + 0.6,
        withFlourish,
      });
      helpers.drawFantasyScript(g, 256, cy, maxW, {
        size,
        color: '#0e1726',
        accentColor: '#1f3248',
        align: 'center',
        seed,
        density,
        weight: lw,
        withFlourish,
      });
      if (bgCtx) {
        helpers.drawFantasyScript(bgCtx, 256 + 2.0, cy + 2.0, maxW, {
          size,
          color: '#f0f0f0',
          accentColor: '#f0f0f0',
          align: 'center',
          seed,
          density,
          weight: lw + 0.8,
          withFlourish,
        });
        helpers.drawFantasyScript(bgCtx, 256, cy, maxW, {
          size,
          color: '#181818',
          accentColor: '#181818',
          align: 'center',
          seed,
          density,
          weight: lw + 0.4,
          withFlourish,
        });
      }
    };

    // 主副两行墓碑古体标题
    drawEpitaphFantasy(332, 336, { size: 34, seed: vSeed + 11, density: 0.74, withFlourish: true });
    drawEpitaphFantasy(388, 320, { size: 24, seed: vSeed + 37, density: 0.76, withFlourish: false });

    g.strokeStyle = '#2a3950';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(112, 428);
    g.lineTo(400, 428);
    g.stroke();
    if (bgCtx) {
      bgCtx.strokeStyle = '#262626';
      bgCtx.lineWidth = 4;
      bgCtx.beginPath();
      bgCtx.moveTo(112, 428);
      bgCtx.lineTo(400, 428);
      bgCtx.stroke();
    }

    // 4 排提瓦特古碑悼文
    for (let row = 0; row < 4; row++) {
      const ly = 486 + row * 52;
      drawEpitaphFantasy(ly, row === 3 ? 286 : 336, {
        size: row === 3 ? 22 : 20,
        seed: vSeed + 71 + row * 41,
        density: row === 3 ? 0.64 : (0.76 + (row % 2) * 0.08),
        withFlourish: row === 3,
      });
    }
  } else {
    g.strokeStyle = '#2a3950';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(112, 428);
    g.lineTo(400, 428);
    g.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;
  return { map: tracker.tex(map), bumpMap: tracker.tex(bumpMap) };
}

/** 倒角条石几何（ExtrudeGeometry 真实斜面倒角，自动归一化 UV） */
function createChamferedBlockGeo(THREE, tracker, w, h, d, bevel = 0.036) {
  const bv = Math.min(bevel, w * 0.2, h * 0.24, d * 0.24);
  const hw = Math.max(0.015, w * 0.5 - bv);
  const hh = Math.max(0.015, h * 0.5 - bv);
  const innerD = Math.max(0.015, d - bv * 2);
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
    curveSegments: 4,
  });
  geo.translate(0, 0, -innerD * 0.5);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const invW = 1 / Math.max(0.05, w);
  const invH = 1 / Math.max(0.05, h);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w * 0.5) * invW, (pos.getY(i) + h * 0.5) * invH);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 欧式石墙双坡倒角压顶石几何（五边形马鞍脊截面沿 Z 挤出） */
function createSaddleCopingGeo(THREE, tracker, width, height, length, bevel = 0.022) {
  const hw = width * 0.5;
  const sh = new THREE.Shape();
  sh.moveTo(-hw, 0);
  sh.lineTo(hw, 0);
  sh.lineTo(hw, height * 0.52);
  sh.lineTo(0, height);
  sh.lineTo(-hw, height * 0.52);
  sh.closePath();
  const bv = Math.min(bevel, width * 0.12, height * 0.2, length * 0.05);
  const innerL = Math.max(0.05, length - bv * 2);
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: innerL,
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv * 0.75,
    bevelSegments: 2,
    curveSegments: 2,
  });
  geo.translate(0, 0, -innerL * 0.5);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 沿 CatmullRomCurve3 扫掠光滑变径管道（零 NaN 防护，用于锻铁卷草、荆棘与枯柳） */
function createTaperedTubeGeo(THREE, tracker, curve, {
  tubularSegs = 18,
  radialSegs = 8,
  rStart = 0.14,
  rEnd = 0.04,
  baseFlare = 0.0,
  fluteAmp = 0.0,
  fluteFreq = 5,
  uvRepeatU = 1.5,
  uvRepeatV = 3.0,
  capStart = false,
  capEnd = false,
} = {}) {
  const segT = Math.max(4, Math.floor(tubularSegs));
  const segR = Math.max(5, Math.floor(radialSegs));
  const frames = curve.computeFrenetFrames(segT, false);
  const ringVerts = segR + 1;
  const positions = [];
  const uvs = [];
  const indices = [];
  const safeN = new THREE.Vector3(1, 0, 0);
  const safeB = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= segT; i++) {
    const t = i / segT;
    const pt = curve.getPointAt(t);
    const nRaw = frames.normals[i];
    const bRaw = frames.binormals[i];
    const N = (nRaw && Number.isFinite(nRaw.x) && nRaw.lengthSq() > 1e-6) ? nRaw : safeN;
    const B = (bRaw && Number.isFinite(bRaw.x) && bRaw.lengthSq() > 1e-6) ? bRaw : safeB;

    const rawR = (rStart + (rEnd - rStart) * t) + baseFlare * Math.pow(Math.max(0, 1 - t * 3.0), 2.0);
    const safeR = Math.max(0.005, Number.isFinite(rawR) ? rawR : 0.03);
    for (let j = 0; j <= segR; j++) {
      const u = j / segR;
      const ang = u * Math.PI * 2;
      const flute = fluteAmp > 0 ? (1 + fluteAmp * Math.sin(ang * fluteFreq + t * 3.6)) : 1;
      const r = safeR * flute;
      const cx = -Math.cos(ang);
      const sy = Math.sin(ang);
      positions.push(
        pt.x + r * (cx * N.x + sy * B.x),
        pt.y + r * (cx * N.y + sy * B.y),
        pt.z + r * (cx * N.z + sy * B.z)
      );
      uvs.push(u * uvRepeatU, t * uvRepeatV);
    }
  }
  for (let i = 0; i < segT; i++) {
    for (let j = 0; j < segR; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  if (capStart) {
    const cIdx = positions.length / 3;
    const p0 = curve.getPointAt(0);
    positions.push(p0.x, p0.y, p0.z);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < segR; j++) indices.push(cIdx, j + 1, j);
  }
  if (capEnd) {
    const cIdx = positions.length / 3;
    const p1 = curve.getPointAt(1);
    const baseRing = segT * ringVerts;
    positions.push(p1.x, p1.y, p1.z);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < segR; j++) indices.push(cIdx, baseRing + j, baseRing + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 自然风化哑光青苔石块（带方向性岩面起伏与底部扎根削平 + 顶苔顶点色，告别油亮冰壶饼） */
function createOrganicBoulderGeo(THREE, tracker, { radius = 0.42, segW = 14, segH = 10, seed = 1 } = {}) {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const s1 = seed * 1.93;
  const s2 = seed * 3.17;
  const s3 = seed * 5.41;
  const cBase = new THREE.Color(0x46525a);
  const cMid = new THREE.Color(0x5c6970);
  const cMoss = new THREE.Color(0x5a7364);
  const tmpC = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const ridge = Math.abs(Math.sin(nx * 2.6 + nz * 1.9 + s1)) * 0.16;
    const facet = Math.sin(nx * 4.2 - ny * 3.1 + s2) * Math.cos(nz * 3.7 + s3) * 0.09;
    const disp = 0.90 + ridge + facet;
    let ox = x * disp;
    let oy = y * disp;
    let oz = z * disp;
    // 自然斜切岩顶（避免规则球面镜反射）
    if (ny > 0.35) {
      oy -= (ny - 0.35) * radius * 0.18;
    }
    // 底部稳固贴地压平
    if (ny < -0.18) {
      const ft = Math.min(1, (-ny - 0.18) / 0.82);
      oy = oy * (1 - ft * 0.56) - radius * 0.34 * ft;
    }
    pos.setXYZ(i, ox, oy, oz);

    const mossMask = THREE.MathUtils.clamp((ny - 0.12) * 1.4 + Math.sin(nx * 5.0 + s2) * 0.22, 0, 1);
    const heightMask = THREE.MathUtils.clamp((ny + 0.5) * 0.8, 0, 1);
    tmpC.copy(cBase).lerp(cMid, heightMask).lerp(cMoss, mossMask * 0.65);
    colors[i * 3] = tmpC.r;
    colors[i * 3 + 1] = tmpC.g;
    colors[i * 3 + 2] = tmpC.b;
  }
  pos.needsUpdate = true;
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 柔和雾谷远山山脊曲面（零圆锥，克制高度不遮远景银月与高架引水渠） */
function createMistyRidgeGeo(THREE, tracker, { width = 92, depth = 12, maxHeight = 5.2, seed = 1 } = {}) {
  const geo = new THREE.PlaneGeometry(width, depth, 68, 12);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const u = x / (width * 0.5);
    const v = z / (depth * 0.5);
    const cross = Math.pow(Math.max(0, Math.cos(v * Math.PI * 0.5)), 1.3);
    const h = 0.5 + 0.34 * Math.sin(x * 0.09 + seed * 1.7) + 0.16 * Math.cos(x * 0.21 - seed * 2.4 + z * 0.15);
    const edge = Math.pow(Math.max(0, Math.cos(u * Math.PI * 0.48)), 0.45);
    pos.setY(i, -0.8 + maxHeight * Math.max(0, h) * cross * edge);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 欧式古典修长棱纹花瓮（LatheGeometry，优雅细颈+敞口卷沿，告别大蒜球廓形） */
function createStoneUrnGeo(THREE, tracker, scale = 1.0) {
  const pts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.150, 0.045),
    new THREE.Vector2(0.115, 0.085),
    new THREE.Vector2(0.068, 0.155),
    new THREE.Vector2(0.062, 0.245),
    new THREE.Vector2(0.092, 0.305),
    new THREE.Vector2(0.148, 0.415),
    new THREE.Vector2(0.164, 0.525),
    new THREE.Vector2(0.138, 0.615),
    new THREE.Vector2(0.095, 0.680),
    new THREE.Vector2(0.132, 0.745),
    new THREE.Vector2(0.172, 0.790),
    new THREE.Vector2(0.152, 0.815),
    new THREE.Vector2(0.115, 0.775),
    new THREE.Vector2(0.004, 0.755),
  ].map((p) => new THREE.Vector2(p.x * scale, p.y * scale));
  const geo = new THREE.LatheGeometry(pts, 16);
  // 细微古典竖向棱槽起伏
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.03 * scale && y > 0.28 * scale && y < 0.66 * scale) {
      const a = Math.atan2(z, x);
      const flute = 1.0 + 0.038 * Math.cos(a * 12.0);
      pos.setX(i, x * flute);
      pos.setZ(i, z * flute);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 锻铁哥特鸢尾花/菱形矛头（ExtrudeGeometry，挂 InstancedMesh） */
function createFleurSpearGeo(THREE, tracker) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.30);
  sh.quadraticCurveTo(0.045, 0.20, 0.036, 0.11);
  // 右卷翅
  sh.quadraticCurveTo(0.098, 0.16, 0.105, 0.10);
  sh.quadraticCurveTo(0.088, 0.04, 0.034, 0.06);
  sh.lineTo(0.042, 0.015);
  sh.lineTo(0.022, 0.0);
  sh.lineTo(-0.022, 0.0);
  sh.lineTo(-0.042, 0.015);
  sh.lineTo(-0.034, 0.06);
  // 左卷翅
  sh.quadraticCurveTo(-0.088, 0.04, -0.105, 0.10);
  sh.quadraticCurveTo(-0.098, 0.16, -0.036, 0.11);
  sh.quadraticCurveTo(-0.045, 0.20, 0, 0.30);
  sh.closePath();

  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.014);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 锻铁对生 S 卷草花饰（一对对称优雅卷涡曲线） */
function createIronScrollworkGeo(THREE, tracker, span = 0.44, height = 0.34) {
  const hw = span * 0.48;
  const hh = height * 0.44;
  const sCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-hw * 0.65, -hh * 0.35, 0),
    new THREE.Vector3(-hw, -hh * 0.88, 0),
    new THREE.Vector3(-hw * 0.42, -hh, 0),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(hw * 0.42, hh, 0),
    new THREE.Vector3(hw, hh * 0.88, 0),
    new THREE.Vector3(hw * 0.65, hh * 0.35, 0),
  ]);
  return tracker.geo(new THREE.TubeGeometry(sCurve, 18, 0.017, 6, false));
}

/** 倒角三叶端哥特石十字架组件 */
function buildBeveledGothicCross(THREE, tracker, mat, { height = 0.72, armSpan = 0.48, thickness = 0.11 } = {}) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, thickness * 2.4, thickness * 0.9, thickness * 2.4, 0.02), mat);
  base.position.y = thickness * 0.45;
  const stem = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, thickness, height, thickness, 0.022), mat);
  stem.position.y = thickness * 0.8 + height * 0.5;
  const arm = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, armSpan, thickness * 0.92, thickness * 0.96, 0.022), mat);
  arm.position.y = thickness * 0.8 + height * 0.68;
  // 三叶端装饰石球
  const budGeo = tracker.geo(new THREE.OctahedronGeometry(thickness * 0.56, 1));
  const budTop = new THREE.Mesh(budGeo, mat);
  budTop.position.y = thickness * 0.8 + height + thickness * 0.25;
  const budL = new THREE.Mesh(budGeo, mat);
  budL.position.set(-armSpan * 0.5 - thickness * 0.2, arm.position.y, 0);
  const budR = new THREE.Mesh(budGeo, mat);
  budR.position.set(armSpan * 0.5 + thickness * 0.2, arm.position.y, 0);
  g.add(base, stem, arm, budTop, budL, budR);
  return g;
}

/** 雕刻哥特石柱墩（倒角阶台 + 四面内凹线脚石墩 + 檐口压顶 + 顶饰石瓮或石十字） */
function buildCarvedStonePier(THREE, tracker, pbr, {
  width = 0.62,
  height = 2.75,
  finial = 'urn', // 'urn' | 'cross' | 'none'
  urnGeo = null,
} = {}) {
  const g = new THREE.Group();
  // 1. 双层倒角底座
  const foot = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.24, 0.26, width + 0.24, 0.036), pbr.carvedDarkMat);
  foot.position.y = 0.13;
  foot.receiveShadow = true;
  const plinth = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.12, 0.24, width + 0.12, 0.03), pbr.carvedLimestoneMat);
  plinth.position.y = 0.36;

  // 2. 主柱身与四面立体雕槽框边
  const shaftH = Math.max(1.2, height - 0.82);
  const shaft = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width, shaftH, width, 0.036), pbr.carvedLimestoneMat);
  shaft.position.y = 0.48 + shaftH * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  // 四面内嵌雕花阴槽石板（制造真实建筑层次阴影）
  const insetW = width * 0.58;
  const insetH = shaftH * 0.68;
  const panelGeo = createChamferedBlockGeo(THREE, tracker, insetW, insetH, 0.05, 0.015);
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) * 0.5;
    const panel = new THREE.Mesh(panelGeo, pbr.carvedDarkMat);
    panel.position.set(Math.sin(a) * (width * 0.49), shaft.position.y, Math.cos(a) * (width * 0.49));
    panel.rotation.y = a;
    g.add(panel);
  }

  // 3. 多级线脚柱头檐口与四坡倒角压顶
  const neckY = 0.48 + shaftH;
  const neck = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.10, 0.14, width + 0.10, 0.025), pbr.carvedDarkMat);
  neck.position.y = neckY + 0.07;
  const cornice = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.24, 0.18, width + 0.24, 0.035), pbr.paleStoneMat);
  cornice.position.y = neckY + 0.22;
  const cap = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, width + 0.04, 0.12, width + 0.04, 0.03), pbr.carvedLimestoneMat);
  cap.position.y = neckY + 0.36;
  g.add(foot, plinth, shaft, neck, cornice, cap);

  // 4. 顶饰雕刻石瓮或哥特石十字
  const topY = neckY + 0.41;
  if (finial === 'urn') {
    const uGeo = urnGeo || createStoneUrnGeo(THREE, tracker, 0.92);
    const urn = new THREE.Mesh(uGeo, pbr.paleStoneMat);
    urn.position.y = topY;
    urn.castShadow = true;
    g.add(urn);
  } else if (finial === 'cross') {
    const cross = buildBeveledGothicCross(THREE, tracker, pbr.paleStoneMat, { height: 0.72, armSpan: 0.46, thickness: 0.10 });
    cross.position.y = topY;
    g.add(cross);
  }
  return g;
}

/** 欧式哥特精细锻铁门扇（拱起弧形上横梁 + 鸢尾矛头 + 双层 S 卷草花饰 + 门环） */
function buildWroughtIronGateLeaf(THREE, tracker, pbr, {
  width = 1.42,
  minHeight = 2.08,
  maxHeight = 2.58,
  axis = 'z', // 'z' 沿 +dir*Z 延伸，或 'x' 沿 +dir*X 延伸
  dir = 1,
  spearGeo = null,
  scrollGeo = null,
} = {}) {
  const leaf = new THREE.Group();
  const sGeo = spearGeo || createFleurSpearGeo(THREE, tracker);
  const scGeo = scrollGeo || createIronScrollworkGeo(THREE, tracker, 0.36, 0.32);

  const toPt = (u, y) => (axis === 'z' ? new THREE.Vector3(0, y, dir * u) : new THREE.Vector3(dir * u, y, 0));
  const rotScrollY = axis === 'z' ? Math.PI * 0.5 : 0;

  // 铰链立柱与门闩立柱
  const hingeStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, minHeight, 0.065)), pbr.ironMat);
  hingeStile.position.copy(toPt(0.04, minHeight * 0.5 + 0.16));
  const latchStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, maxHeight, 0.065)), pbr.ironMat);
  latchStile.position.copy(toPt(width, maxHeight * 0.5 + 0.16));
  leaf.add(hingeStile, latchStile);

  // 优雅上扬的弧形顶栏（从铰链端拱升至中缝）
  const topCurve = new THREE.CatmullRomCurve3([
    toPt(0.04, minHeight + 0.14),
    toPt(width * 0.45, minHeight + (maxHeight - minHeight) * 0.36 + 0.14),
    toPt(width, maxHeight + 0.14),
  ]);
  const topArcBar = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(topCurve, 16, 0.036, 6, false)), pbr.ironMat);
  const subTopCurve = new THREE.CatmullRomCurve3([
    toPt(0.04, minHeight - 0.24),
    toPt(width * 0.45, minHeight - 0.24 + (maxHeight - minHeight) * 0.36),
    toPt(width, maxHeight - 0.24),
  ]);
  const subTopBar = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subTopCurve, 16, 0.026, 6, false)), pbr.ironMat);
  leaf.add(topArcBar, subTopBar);

  // 下横梁与中横梁
  [0.34, 0.78].forEach((ry) => {
    const rail = new THREE.Mesh(
      tracker.geo(axis === 'z' ? new THREE.BoxGeometry(0.06, 0.055, width) : new THREE.BoxGeometry(width, 0.055, 0.06)),
      pbr.ironMat
    );
    rail.position.copy(toPt(width * 0.52, ry));
    leaf.add(rail);
  });

  // 垂直锻铁栅条、鸢尾花矛头与上下 S 卷草花饰
  const picketCount = Math.max(4, Math.round(width / 0.23));
  for (let k = 1; k < picketCount; k++) {
    const t = k / picketCount;
    const u = 0.04 + t * (width - 0.08);
    const topY = minHeight + Math.pow(t, 1.25) * (maxHeight - minHeight) + 0.14;
    const rodH = topY - 0.24;
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.022, rodH, 6)), pbr.ironMat);
    rod.position.copy(toPt(u, 0.24 + rodH * 0.5));
    const spear = new THREE.Mesh(sGeo, pbr.ironHighlightMat);
    spear.position.copy(toPt(u, topY + 0.02));
    spear.rotation.y = rotScrollY;
    leaf.add(rod, spear);

    if (k % 2 === 1 && k < picketCount) {
      const scTop = new THREE.Mesh(scGeo, pbr.ironMat);
      scTop.position.copy(toPt(u, topY - 0.19));
      scTop.rotation.y = rotScrollY;
      scTop.scale.set(0.68, 0.72, 1);
      const scBot = new THREE.Mesh(scGeo, pbr.ironMat);
      scBot.position.copy(toPt(u, 0.56));
      scBot.rotation.y = rotScrollY;
      scBot.scale.set(0.68, 0.85, 1);
      leaf.add(scTop, scBot);
    }
  }

  // 门扇中央哥特蔷薇锻铁环与圆门环
  const rosette = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.020, 7, 16)), pbr.ironHighlightMat);
  rosette.position.copy(toPt(width * 0.54, 1.38));
  rosette.rotation.y = rotScrollY;
  const handleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.078, 0.017, 6, 14)), pbr.ironHighlightMat);
  handleRing.position.copy(toPt(width - 0.12, 1.22));
  if (axis === 'z') handleRing.position.x = 0.055;
  else handleRing.position.z = 0.055;
  leaf.add(rosette, handleRing);

  return leaf;
}

/** 立体维斯特利亚家族盾徽浮雕组件（倒角哥特盾牌 + 雪花百合六芒冰晶浮雕） */
function buildVesteriaShieldRelief(THREE, tracker, shieldMat, crestMat, scale = 1.0) {
  const g = new THREE.Group();
  const s = scale;
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.22 * s);
  sh.lineTo(0.18 * s, 0.16 * s);
  sh.quadraticCurveTo(0.17 * s, -0.06 * s, 0, -0.22 * s);
  sh.quadraticCurveTo(-0.17 * s, -0.06 * s, -0.18 * s, 0.16 * s);
  sh.closePath();

  const shieldGeo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
    depth: 0.036 * s,
    bevelEnabled: true,
    bevelThickness: 0.014 * s,
    bevelSize: 0.012 * s,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  shieldGeo.translate(0, 0, -0.018 * s);
  const shield = new THREE.Mesh(shieldGeo, shieldMat);
  g.add(shield);

  // 六芒雪花百合浮雕徽记
  const rayGeo = tracker.geo(new THREE.BoxGeometry(0.018 * s, 0.21 * s, 0.022 * s));
  for (let k = 0; k < 3; k++) {
    const ray = new THREE.Mesh(rayGeo, crestMat);
    ray.position.z = 0.028 * s;
    ray.rotation.z = (k * Math.PI) / 3;
    g.add(ray);
  }
  const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044 * s, 0)), crestMat);
  gem.scale.set(1.0, 1.2, 0.55);
  gem.position.z = 0.036 * s;
  g.add(gem);
  return g;
}

/** 欧式哥特全套精雕墓碑工厂（尖拱雕花碑 / 凯尔特环十字碑 / 盲拱石棺 / 倒角方尖碑 / 哥特献花石龛） */
function buildCarvedTombstone(THREE, tracker, pbr, epitaphTextures, urnGeo, spec, idx) {
  const tg = new THREE.Group();
  tg.position.set(spec.x, 0, spec.z);
  tg.rotation.z = spec.tilt || 0;
  if (spec.yaw) tg.rotation.y = spec.yaw;

  const mainMat = idx % 2 === 0 ? pbr.tombPaleMat : pbr.tombAgedMat;
  const trimMat = idx % 2 === 0 ? pbr.tombAgedMat : pbr.paleStoneMat;
  const epitaphSuite = epitaphTextures[idx % epitaphTextures.length] || { map: null, bumpMap: null };
  const epitaphTex = epitaphSuite && epitaphSuite.map ? epitaphSuite.map : epitaphSuite;
  const epitaphBump = epitaphSuite && epitaphSuite.bumpMap ? epitaphSuite.bumpMap : null;

  if (spec.type === 'cross') {
    // 凯尔特高十字碑（双阶倒角石基 + 渐变倒角十字碑身 + 雕刻凯尔特光轮环 + 五枚石雕凸饰）
    const base1 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.18, 0.24, 0.78, 0.036), pbr.carvedDarkMat);
    base1.position.y = 0.12;
    base1.receiveShadow = true;
    const base2 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.84, 0.30, 0.56, 0.032), mainMat);
    base2.position.y = 0.37;

    // 渐变收束的哥特倒角十字立柱
    const shaftH = spec.h;
    const shaftShape = new THREE.Shape();
    shaftShape.moveTo(-0.18, 0);
    shaftShape.lineTo(0.18, 0);
    shaftShape.lineTo(0.13, shaftH);
    shaftShape.lineTo(-0.13, shaftH);
    shaftShape.closePath();
    const shaftGeo = tracker.geo(new THREE.ExtrudeGeometry(shaftShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 2,
    }));
    shaftGeo.translate(0, 0.50, -0.09);
    const shaft = new THREE.Mesh(shaftGeo, mainMat);
    shaft.castShadow = true;

    // 端部微展的凯尔特横臂
    const armY = 0.50 + shaftH * 0.71;
    const armShape = new THREE.Shape();
    armShape.moveTo(-0.62, -0.14);
    armShape.lineTo(-0.22, -0.105);
    armShape.lineTo(0.22, -0.105);
    armShape.lineTo(0.62, -0.14);
    armShape.lineTo(0.62, 0.14);
    armShape.lineTo(0.22, 0.105);
    armShape.lineTo(-0.22, 0.105);
    armShape.lineTo(-0.62, 0.14);
    armShape.closePath();
    const armGeo = tracker.geo(new THREE.ExtrudeGeometry(armShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.022,
      bevelSegments: 2,
    }));
    armGeo.translate(0, armY, -0.08);
    const arm = new THREE.Mesh(armGeo, mainMat);
    arm.castShadow = true;

    // 雕刻凯尔特穿插石环（Nimbus Ring）+ 中央与四象限浮雕圆钉
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.37, 0.062, 10, 24)), trimMat);
    ring.position.set(0, armY, 0);
    const innerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.022, 8, 22)), pbr.carvedDarkMat);
    innerRing.position.set(0, armY, 0.02);
    const bossGeo = tracker.geo(new THREE.SphereGeometry(0.082, 10, 8));
    const centerBoss = new THREE.Mesh(bossGeo, trimMat);
    centerBoss.position.set(0, armY, 0.10);
    centerBoss.scale.set(1.1, 1.1, 0.55);
    tg.add(base1, base2, shaft, arm, ring, innerRing, centerBoss);
    for (let q = 0; q < 4; q++) {
      const a = (q / 4) * Math.PI * 2 + Math.PI * 0.25;
      const qb = new THREE.Mesh(bossGeo, mainMat);
      qb.position.set(Math.cos(a) * 0.37, armY + Math.sin(a) * 0.37, 0.05);
      qb.scale.set(0.55, 0.55, 0.42);
      tg.add(qb);
    }
    return tg;
  }

  if (spec.type === 'obelisk') {
    // 精雕哥特八角倒角方尖纪念碑（四面凹槽石座 + 挑檐腰线 + 8 棱优雅收分碑身 + 雕花颈环 + 尖冠与小十字球饰）
    const b1 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.12, 0.22, 1.12, 0.036), pbr.carvedDarkMat);
    b1.position.y = 0.11;
    b1.receiveShadow = true;
    const b2 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.94, 0.12, 0.94, 0.026), trimMat);
    b2.position.y = 0.27;
    const dado = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.78, 0.56, 0.78, 0.032), mainMat);
    dado.position.y = 0.60;
    dado.castShadow = true;
    // 基座四面哥特阴槽饰板
    const dadoPanGeo = createChamferedBlockGeo(THREE, tracker, 0.44, 0.36, 0.036, 0.010);
    for (let s = 0; s < 4; s++) {
      const a = s * Math.PI * 0.5;
      const dp = new THREE.Mesh(dadoPanGeo, pbr.carvedDarkMat);
      dp.position.set(Math.sin(a) * 0.388, 0.60, Math.cos(a) * 0.388);
      dp.rotation.y = a;
      tg.add(dp);
    }
    const cornice = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.94, 0.14, 0.94, 0.030), trimMat);
    cornice.position.y = 0.94;
    const plinthCap = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.68, 0.10, 0.68, 0.022), pbr.carvedDarkMat);
    plinthCap.position.y = 1.05;

    // 渐变八角倒角方尖碑身（带底环、雕花腰环与优雅尖顶）
    const obH = Math.min(2.15, spec.h);
    const obProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.30, 0.0),
      new THREE.Vector2(0.27, 0.08),
      new THREE.Vector2(0.24, 0.14),
      new THREE.Vector2(0.145, obH * 0.84),
      new THREE.Vector2(0.185, obH * 0.87),
      new THREE.Vector2(0.145, obH * 0.90),
      new THREE.Vector2(0.035, obH + 0.24),
      new THREE.Vector2(0.002, obH + 0.28),
    ];
    const obGeo = tracker.geo(new THREE.LatheGeometry(obProfile, 8));
    obGeo.rotateY(Math.PI / 8);
    const shaft = new THREE.Mesh(obGeo, mainMat);
    shaft.position.y = 1.09;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    const collar = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.44, 0.09, 0.44, 0.02), trimMat);
    collar.position.y = 1.09 + obH * 0.18;
    const apexOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 1)), pbr.paleStoneMat);
    apexOrb.position.y = 1.09 + obH + 0.32;

    tg.add(b1, b2, dado, cornice, plinthCap, shaft, collar, apexOrb);
    return tg;
  }

  if (spec.type === 'sarcophagus') {
    // 哥特盲拱雕花石棺台座（阶台 + 侧面四联哥特尖拱雕槽 + 人字斜坡倒角棺盖 + 顶面浮雕长十字）
    const dais = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 2.48, 0.22, 1.38, 0.04), pbr.carvedDarkMat);
    dais.position.y = 0.11;
    dais.receiveShadow = true;
    const bodyH = spec.h * 0.68;
    const chest = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 2.12, bodyH, 1.04, 0.036), mainMat);
    chest.position.y = 0.22 + bodyH * 0.5;
    chest.castShadow = true;
    tg.add(dais, chest);

    // 棺身前后两侧哥特小附柱与盲拱凹槽
    const miniColGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, bodyH * 0.86, 7));
    const recessGeo = createChamferedBlockGeo(THREE, tracker, 0.34, bodyH * 0.64, 0.06, 0.014);
    [-0.52, 0.52].forEach((sz) => {
      for (let c = 0; c < 5; c++) {
        const cx = -0.92 + c * 0.46;
        const mc = new THREE.Mesh(miniColGeo, trimMat);
        mc.position.set(cx, 0.22 + bodyH * 0.5, sz);
        tg.add(mc);
        if (c < 4) {
          const rec = new THREE.Mesh(recessGeo, pbr.carvedDarkMat);
          rec.position.set(cx + 0.23, 0.22 + bodyH * 0.5, sz * 0.99);
          tg.add(rec);
        }
      }
    });

    // 双坡倒角人字石棺盖（SaddleCoping 旋转 90° 沿 X 轴延展）
    const lid = new THREE.Mesh(createSaddleCopingGeo(THREE, tracker, 1.24, 0.34, 2.34, 0.03), pbr.paleStoneMat);
    lid.rotation.y = Math.PI * 0.5;
    lid.position.y = 0.22 + bodyH - 0.02;
    lid.castShadow = true;

    // 棺盖脊背浮雕长十字
    const crossLong = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.65, 0.07, 0.14, 0.016), trimMat);
    crossLong.position.y = 0.22 + bodyH + 0.32;
    const crossBar = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.14, 0.07, 0.62, 0.016), trimMat);
    crossBar.position.set(-0.34, 0.22 + bodyH + 0.31, 0);
    tg.add(lid, crossLong, crossBar);
    return tg;
  }

  // 真正的哥特尖拱雕花墓碑（arch 与 shrine）
  const isShrine = spec.type === 'shrine';
  const slabW = isShrine ? 1.18 : 0.98;
  const slabH = spec.h;
  const springY = slabH * 0.62;
  const halfW = slabW * 0.5;

  // 三阶倒角线脚石座（告别单调直棱方块底）
  const base1 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, slabW + 0.48, 0.16, 0.74, 0.032), pbr.carvedDarkMat);
  base1.position.y = 0.08;
  base1.receiveShadow = true;
  const baseMid = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, slabW + 0.32, 0.12, 0.60, 0.026), pbr.carvedLimestoneMat);
  baseMid.position.y = 0.21;
  baseMid.receiveShadow = true;
  const base2 = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, slabW + 0.18, 0.14, 0.48, 0.026), trimMat);
  base2.position.y = 0.33;
  tg.add(base1, baseMid, base2);

  // 外层哥特尖拱倒角碑体
  const outerShape = new THREE.Shape();
  outerShape.moveTo(-halfW, 0);
  outerShape.lineTo(halfW, 0);
  outerShape.lineTo(halfW, springY);
  outerShape.quadraticCurveTo(halfW * 0.96, springY + (slabH - springY) * 0.68, 0, slabH);
  outerShape.quadraticCurveTo(-halfW * 0.96, springY + (slabH - springY) * 0.68, -halfW, springY);
  outerShape.closePath();
  const slabGeo = tracker.geo(new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.032,
    bevelSegments: 2,
    curveSegments: 18,
  }));
  slabGeo.translate(0, 0.38, -0.11);
  const slab = new THREE.Mesh(slabGeo, mainMat);
  slab.castShadow = true;
  slab.receiveShadow = true;
  tg.add(slab);

  // 前立面凸起哥特尖拱券眉框（形成真实深凹碑面层次）
  const fw = 0.11;
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-halfW, 0);
  frameShape.lineTo(-halfW, springY);
  frameShape.quadraticCurveTo(-halfW * 0.96, springY + (slabH - springY) * 0.68, 0, slabH);
  frameShape.quadraticCurveTo(halfW * 0.96, springY + (slabH - springY) * 0.68, halfW, springY);
  frameShape.lineTo(halfW, 0);
  frameShape.lineTo(halfW - fw, 0);
  frameShape.lineTo(halfW - fw, springY);
  frameShape.quadraticCurveTo((halfW - fw) * 0.95, springY + (slabH - fw - springY) * 0.66, 0, slabH - fw * 1.15);
  frameShape.quadraticCurveTo(-(halfW - fw) * 0.95, springY + (slabH - fw - springY) * 0.66, -(halfW - fw), springY);
  frameShape.lineTo(-(halfW - fw), 0);
  frameShape.closePath();
  const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  frameGeo.translate(0, 0.38, 0.115);
  const archFrame = new THREE.Mesh(frameGeo, trimMat);
  tg.add(archFrame);

  // 内嵌风化拉丁铭文与哥特雕花浮雕面（ShapeGeometry 精确裁切尖拱轮廓）
  const insetW = halfW - fw - 0.015;
  const insetShape = new THREE.Shape();
  insetShape.moveTo(-insetW, 0.04);
  insetShape.lineTo(insetW, 0.04);
  insetShape.lineTo(insetW, springY);
  insetShape.quadraticCurveTo(insetW * 0.95, springY + (slabH - fw - springY) * 0.65, 0, slabH - fw * 1.2);
  insetShape.quadraticCurveTo(-insetW * 0.95, springY + (slabH - fw - springY) * 0.65, -insetW, springY);
  insetShape.closePath();
  const insetGeo = tracker.geo(new THREE.ShapeGeometry(insetShape, 16));
  const iPos = insetGeo.attributes.position;
  const iUv = insetGeo.attributes.uv;
  for (let k = 0; k < iPos.count; k++) {
    iUv.setXY(k, (iPos.getX(k) + insetW) / (insetW * 2), iPos.getY(k) / Math.max(0.2, slabH - fw));
  }
  iUv.needsUpdate = true;
  const faceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: epitaphTex,
    bumpMap: epitaphBump,
    bumpScale: 0.022,
    roughness: 0.72,
    metalness: 0.04,
  }));
  const insetFace = new THREE.Mesh(insetGeo, faceMat);
  insetFace.position.set(0, 0.38, 0.152);
  tg.add(insetFace);

  // 哥特山花檐眉与维斯特利亚家族小盾徽浮雕
  const crestShield = buildVesteriaShieldRelief(THREE, tracker, trimMat, pbr.paleStoneMat, isShrine ? 0.62 : 0.48);
  crestShield.position.set(0, 0.38 + slabH - 0.16, 0.165);
  tg.add(crestShield);

  // 哥特小尖顶十字/三叶顶饰 + 侧翼小石柱
  const topFinial = buildBeveledGothicCross(THREE, tracker, trimMat, {
    height: isShrine ? 0.44 : 0.32,
    armSpan: isShrine ? 0.30 : 0.22,
    thickness: 0.062,
  });
  topFinial.position.set(0, 0.38 + slabH - 0.02, 0);
  tg.add(topFinial);

  if (isShrine) {
    // 献花石龛专属：两侧大理石小廊柱 + 哥特双坡庇护顶 + 精准对齐花束的倒角献花石台
    [-halfW - 0.08, halfW + 0.08].forEach((cx) => {
      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.078, springY + 0.18, 9)), pbr.paleStoneMat);
      col.position.set(cx, 0.38 + (springY + 0.18) * 0.5, 0.14);
      const miniUrn = new THREE.Mesh(urnGeo, pbr.paleStoneMat);
      miniUrn.position.set(cx, 0.38 + springY + 0.18, 0.14);
      miniUrn.scale.setScalar(0.42);
      tg.add(col, miniUrn);
    });
    const altar = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.44, 0.18, 0.82, 0.032), pbr.paleStoneMat);
    altar.position.set(0, 0.09, 0.62);
    altar.receiveShadow = true;
    tg.add(altar);
  }
  return tg;
}

/** 石雕哥特家族灵堂（带深凹尖拱石门、锻铁卷草墓室铁栅、四柱廊、三角山花与雕刻纹章） */
function buildFamilyMausoleum(THREE, tracker, pbr, urnGeo, {
  x,
  z,
  rotY = 0,
  scale = 1.0,
  inscription = 'DOMUS VESTERIA',
} = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  const bodyW = 4.25;
  const bodyH = 3.75;
  const bodyD = 3.85;
  const porticoD = 1.05;

  // 1. 三级倒角条石祭台与正前入口石阶
  const stepSpecs = [
    [bodyW + 1.15, 0.22, bodyD + porticoD + 0.95, 0.11, 0.25],
    [bodyW + 0.72, 0.22, bodyD + porticoD + 0.52, 0.33, 0.18],
    [bodyW + 0.34, 0.22, bodyD + porticoD + 0.12, 0.55, 0.12],
  ];
  stepSpecs.forEach(([sw, sh, sd, sy, sz], i) => {
    const step = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, sw, sh, sd, 0.04), i === 0 ? pbr.darkStoneMat : pbr.stoneMat);
    step.position.set(0, sy, sz);
    step.receiveShadow = true;
    step.castShadow = true;
    g.add(step);
  });
  const baseY = 0.66;

  // 2. 灵堂厚重石砌殿体（两侧墙、后墙与带深凹尖拱门洞的前墙）
  const wallT = 0.44;
  const sideWallGeo = createChamferedBlockGeo(THREE, tracker, wallT, bodyH, bodyD, 0.045);
  [-bodyW * 0.5 + wallT * 0.5, bodyW * 0.5 - wallT * 0.5].forEach((wx) => {
    const sw = new THREE.Mesh(sideWallGeo, pbr.stoneMat);
    sw.position.set(wx, baseY + bodyH * 0.5, -porticoD * 0.42);
    sw.castShadow = true;
    sw.receiveShadow = true;
    g.add(sw);

    // 侧墙哥特扶壁柱与内凹条窗
    [-0.95, 0.65].forEach((bz) => {
      const pilaster = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.22, bodyH + 0.08, 0.36, 0.03), pbr.paleStoneMat);
      pilaster.position.set(wx + (wx > 0 ? 0.22 : -0.22), baseY + bodyH * 0.5, bz - porticoD * 0.42);
      g.add(pilaster);
    });
    const sideRecess = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.08, 1.85, 0.66, 0.02), pbr.cryptVoidMat);
    sideRecess.position.set(wx + (wx > 0 ? 0.20 : -0.20), baseY + bodyH * 0.55, -0.15 - porticoD * 0.42);
    g.add(sideRecess);
  });

  const backWall = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, bodyW, bodyH, wallT, 0.045), pbr.darkStoneMat);
  backWall.position.set(0, baseY + bodyH * 0.5, -bodyD * 0.5 - porticoD * 0.42 + wallT * 0.5);
  backWall.castShadow = true;
  g.add(backWall);

  // 前立面实心石墙体（带尖拱开口的 ExtrudeGeometry）
  const frontZ = bodyD * 0.5 - porticoD * 0.42;
  const doorHalfW = 0.88;
  const doorSpringY = 1.92;
  const doorApexY = 2.98;

  const frontWallShape = new THREE.Shape();
  frontWallShape.moveTo(-bodyW * 0.5, 0);
  frontWallShape.lineTo(bodyW * 0.5, 0);
  frontWallShape.lineTo(bodyW * 0.5, bodyH);
  frontWallShape.lineTo(-bodyW * 0.5, bodyH);
  frontWallShape.closePath();

  const doorHole = new THREE.Path();
  doorHole.moveTo(-doorHalfW, 0.01);
  doorHole.lineTo(-doorHalfW, doorSpringY);
  doorHole.quadraticCurveTo(-doorHalfW, doorSpringY + 0.68, 0, doorApexY);
  doorHole.quadraticCurveTo(doorHalfW, doorSpringY + 0.68, doorHalfW, doorSpringY);
  doorHole.lineTo(doorHalfW, 0.01);
  doorHole.closePath();
  frontWallShape.holes.push(doorHole);

  const frontWallGeo = tracker.geo(new THREE.ExtrudeGeometry(frontWallShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 18,
  }));
  frontWallGeo.translate(0, baseY, frontZ - 0.48);
  const frontWall = new THREE.Mesh(frontWallGeo, pbr.stoneMat);
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;
  g.add(frontWall);

  // 3. 深凹三重阶梯哥特尖拱石门券（Stepped Pointed Archivolts + 拱心石 + 深邃墓室与锻铁花栅）
  const orderSpecs = [
    { outW: doorHalfW + 0.44, inW: doorHalfW + 0.20, apexOut: doorApexY + 0.42, apexIn: doorApexY + 0.18, depth: 0.24, zOff: 0.12, mat: pbr.paleStoneMat },
    { outW: doorHalfW + 0.22, inW: doorHalfW + 0.02, apexOut: doorApexY + 0.20, apexIn: doorApexY + 0.02, depth: 0.26, zOff: -0.06, mat: pbr.carvedLimestoneMat },
    { outW: doorHalfW + 0.04, inW: doorHalfW - 0.12, apexOut: doorApexY + 0.02, apexIn: doorApexY - 0.14, depth: 0.28, zOff: -0.26, mat: pbr.carvedDarkMat },
  ];
  orderSpecs.forEach((od) => {
    const sh = new THREE.Shape();
    sh.moveTo(-od.outW, 0);
    sh.lineTo(-od.outW, doorSpringY);
    sh.quadraticCurveTo(-od.outW, doorSpringY + (od.apexOut - doorSpringY) * 0.64, 0, od.apexOut);
    sh.quadraticCurveTo(od.outW, doorSpringY + (od.apexOut - doorSpringY) * 0.64, od.outW, doorSpringY);
    sh.lineTo(od.outW, 0);
    sh.lineTo(od.inW, 0);
    sh.lineTo(od.inW, doorSpringY);
    sh.quadraticCurveTo(od.inW, doorSpringY + (od.apexIn - doorSpringY) * 0.64, 0, od.apexIn);
    sh.quadraticCurveTo(-od.inW, doorSpringY + (od.apexIn - doorSpringY) * 0.64, -od.inW, doorSpringY);
    sh.lineTo(-od.inW, 0);
    sh.closePath();

    const oGeo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: od.depth,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 18,
    }));
    oGeo.translate(0, baseY, frontZ + od.zOff - od.depth * 0.5);
    g.add(new THREE.Mesh(oGeo, od.mat));
  });

  // 雕花拱心石
  const keystone = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.34, 0.46, 0.34, 0.032), pbr.paleStoneMat);
  keystone.position.set(0, baseY + doorApexY + 0.24, frontZ + 0.14);
  g.add(keystone);

  // 灵堂内部幽暗墓室背板与微弱长明烛影（零新增 PointLight，纯材质暖辉）
  const cryptInterior = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bodyW - 0.9, bodyH - 0.3, bodyD - 0.9)), pbr.cryptVoidMat);
  cryptInterior.position.set(0, baseY + (bodyH - 0.3) * 0.5, -porticoD * 0.42 - 0.12);
  g.add(cryptInterior);

  const vigilEmberMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffd28a,
    transparent: true,
    opacity: 0.68,
  }));
  const vigilGlow = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.42, 16)), vigilEmberMat);
  vigilGlow.position.set(0, baseY + 1.35, frontZ - 1.15);
  g.add(vigilGlow);

  // 深凹石门内的锻铁栅门与卷草纹饰
  const cryptGrilleZ = frontZ - 0.32;
  for (let bx = -0.68; bx <= 0.69; bx += 0.17) {
    const barH = Math.min(doorApexY - 0.12, doorSpringY + (1 - Math.abs(bx) / doorHalfW) * (doorApexY - doorSpringY));
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, barH, 6)), pbr.ironMat);
    bar.position.set(bx, baseY + barH * 0.5, cryptGrilleZ);
    g.add(bar);
  }
  [0.75, 1.88].forEach((ry) => {
    const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(doorHalfW * 1.9, 0.055, 0.055)), pbr.ironMat);
    hBar.position.set(0, baseY + ry, cryptGrilleZ);
    g.add(hBar);
  });
  const doorMedallion = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 7, 18)), pbr.ironHighlightMat);
  doorMedallion.position.set(0, baseY + 1.32, cryptGrilleZ + 0.02);
  g.add(doorMedallion);

  // 4. 古典-哥特前柱廊（4 根车削柱础+棱柱身+柱头石柱，围合庄严前廊）
  const colZ = frontZ + porticoD - 0.24;
  const colProfile = [
    new THREE.Vector2(0.25, 0.0),
    new THREE.Vector2(0.25, 0.14),
    new THREE.Vector2(0.20, 0.24),
    new THREE.Vector2(0.165, 0.34),
    new THREE.Vector2(0.145, bodyH - 0.42),
    new THREE.Vector2(0.19, bodyH - 0.26),
    new THREE.Vector2(0.25, bodyH - 0.12),
    new THREE.Vector2(0.25, bodyH),
  ];
  const colGeo = tracker.geo(new THREE.LatheGeometry(colProfile, 12));
  [-1.88, -1.16, 1.16, 1.88].forEach((cx) => {
    const col = new THREE.Mesh(colGeo, pbr.paleStoneMat);
    col.position.set(cx, baseY, colZ);
    col.castShadow = true;
    col.receiveShadow = true;
    g.add(col);
  });

  // 5. 檐部额枋、齿饰（Dentils）与厚重檐口（已移除门楣铭文石匾，保持纯净石雕柱廊额枋）
  const entabY = baseY + bodyH;
  const architrave = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, bodyW + 0.28, 0.24, bodyD + porticoD + 0.18, 0.03), pbr.carvedLimestoneMat);
  architrave.position.set(0, entabY + 0.12, 0.10);
  const frieze = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, bodyW + 0.16, 0.34, bodyD + porticoD + 0.06, 0.028), pbr.carvedDarkMat);
  frieze.position.set(0, entabY + 0.38, 0.10);
  const corniceMain = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, bodyW + 0.56, 0.22, bodyD + porticoD + 0.42, 0.038), pbr.paleStoneMat);
  corniceMain.position.set(0, entabY + 0.64, 0.12);
  g.add(architrave, frieze, corniceMain);

  // 檐口下方雕刻齿饰
  const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.10, 0.12));
  for (let dx = -bodyW * 0.48; dx <= bodyW * 0.49; dx += 0.24) {
    const den = new THREE.Mesh(dentilGeo, pbr.paleStoneMat);
    den.position.set(dx, entabY + 0.52, colZ + 0.32);
    g.add(den);
  }

  // 6. 雕刻三角山花（Triangular Pediment + 深凹三角山花芯 + 雪花百合石雕玫瑰纹章 + 双坡石脊屋顶）
  const pedY = entabY + 0.74;
  const pedHalfW = bodyW * 0.5 + 0.28;
  const pedH = 1.48;
  const roofDepth = bodyD + porticoD + 0.28;

  const pedShape = new THREE.Shape();
  pedShape.moveTo(-pedHalfW, 0);
  pedShape.lineTo(pedHalfW, 0);
  pedShape.lineTo(0, pedH);
  pedShape.closePath();
  const roofGeo = tracker.geo(new THREE.ExtrudeGeometry(pedShape, {
    depth: roofDepth,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 2,
  }));
  roofGeo.translate(0, pedY, -roofDepth * 0.5 + 0.12);
  const roofMesh = new THREE.Mesh(roofGeo, pbr.stoneMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  // 正立面深凹三角山花芯（Tympanum）与凸起斜檐线脚
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-(pedHalfW - 0.34), 0.12);
  tympShape.lineTo(pedHalfW - 0.34, 0.12);
  tympShape.lineTo(0, pedH - 0.26);
  tympShape.closePath();
  const tympGeo = tracker.geo(new THREE.ExtrudeGeometry(tympShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  const pedFrontZ = roofDepth * 0.5 + 0.12;
  tympGeo.translate(0, pedY, pedFrontZ - 0.03);
  g.add(new THREE.Mesh(tympGeo, pbr.carvedDarkMat));

  // 山花中心立体雕刻玫瑰花窗纹章
  const medRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.055, 10, 24)), pbr.paleStoneMat);
  medRing.position.set(0, pedY + 0.54, pedFrontZ + 0.08);
  g.add(medRing);
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.52, 0.05)), pbr.paleStoneMat);
    spoke.position.set(0, pedY + 0.54, pedFrontZ + 0.07);
    spoke.rotation.z = a;
    g.add(spoke);
  }

  // 山花两角古典石瓮与山花顶哥特石十字
  [-pedHalfW + 0.14, pedHalfW - 0.14].forEach((ux) => {
    const cUrn = new THREE.Mesh(urnGeo, pbr.paleStoneMat);
    cUrn.position.set(ux, pedY + 0.04, pedFrontZ - 0.10);
    cUrn.scale.setScalar(0.76);
    g.add(cUrn);
  });
  const apexCross = buildBeveledGothicCross(THREE, tracker, pbr.paleStoneMat, { height: 0.94, armSpan: 0.62, thickness: 0.12 });
  apexCross.position.set(0, pedY + pedH - 0.02, pedFrontZ - 0.14);
  g.add(apexCross);

  return { group: g, vigilEmberMat };
}

/** 创建单张弯曲立体花瓣几何（供立体多层白玫瑰与霜雪百合复用，零平片纸花） */
function createCurvedPetalGeo(THREE, tracker, {
  width = 0.056,
  length = 0.095,
  cupDepth = 0.022,
  tipCurl = 0.018,
} = {}) {
  const segU = 4;
  const segV = 5;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 (花蒂) -> 1 (花瓣尖)
    const wProfile = Math.sin(Math.pow(v, 0.72) * Math.PI) * (0.28 + 0.72 * Math.sin(v * Math.PI * 0.85));
    const halfW = Math.max(0.002, width * 0.5 * wProfile);
    const y = v * length;
    const archZ = Math.sin(v * Math.PI) * cupDepth - Math.pow(v, 2.4) * tipCurl;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const su = (u - 0.5) * 2.0; // -1..1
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

/** 构造饱满多层立体白玫瑰与霜雪百合献花花束（零 2D 纸片、零悬空、带柔和接触影） */
function buildSculptedWhiteFlowerBouquet(THREE, tracker, { scale = 1.0, withShadow = true } = {}) {
  const g = new THREE.Group();
  g.name = 'sculpted_white_rose_lily_bouquet';

  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a5444,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x356452,
    emissive: new THREE.Color(0x142b26),
    emissiveIntensity: 0.16,
    roughness: 0.68,
    side: THREE.DoubleSide,
  }));
  const roseOuterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8fe,
    emissive: new THREE.Color(0xbfd9f8),
    emissiveIntensity: 0.18,
    roughness: 0.46,
    side: THREE.DoubleSide,
  }));
  const roseInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfefcf6,
    emissive: new THREE.Color(0xe6eefc),
    emissiveIntensity: 0.22,
    roughness: 0.42,
    side: THREE.DoubleSide,
  }));
  const lilyMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    emissive: new THREE.Color(0xcde4ff),
    emissiveIntensity: 0.22,
    roughness: 0.40,
    side: THREE.DoubleSide,
  }));
  const stamenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c882,
    emissive: new THREE.Color(0xc99f48),
    emissiveIntensity: 0.22,
    roughness: 0.52,
  }));
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ea9cc,
    roughness: 0.66,
    metalness: 0.06,
  }));

  const rosePetalGeo = createCurvedPetalGeo(THREE, tracker, { width: 0.056, length: 0.078, cupDepth: 0.024, tipCurl: 0.014 });
  const lilyPetalGeo = createCurvedPetalGeo(THREE, tracker, { width: 0.050, length: 0.132, cupDepth: 0.020, tipCurl: 0.032 });
  const leafBladeGeo = createCurvedPetalGeo(THREE, tracker, { width: 0.062, length: 0.165, cupDepth: 0.012, tipCurl: 0.028 });
  const stemGeo = tracker.geo(new THREE.CylinderGeometry(0.0085, 0.011, 0.30, 6));
  const antherGeo = tracker.geo(new THREE.SphereGeometry(0.010, 6, 5));

  // 柔和贴地接触影，确保花束稳落石阶/石台零发飘
  if (withShadow) {
    const shGeo = tracker.geo(new THREE.CircleGeometry(0.32, 20));
    shGeo.rotateX(-Math.PI * 0.5);
    const shMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x09101d,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const sh = new THREE.Mesh(shGeo, shMat);
    sh.position.set(0, 0.004, 0.02);
    g.add(sh);
  }

  // 贴台半卧式丝带扎束基座 + 双飘垂弯曲丝带尾 + 8 片立体弯曲托叶
  const knot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.014, 6, 16)), ribbonMat);
  knot.position.set(0, 0.052, 0.12);
  knot.rotation.x = Math.PI * 0.46;
  g.add(knot);

  const ribbonTailGeo = createCurvedPetalGeo(THREE, tracker, { width: 0.032, length: 0.135, cupDepth: 0.012, tipCurl: 0.024 });
  [-1, 1].forEach((side) => {
    const tail = new THREE.Mesh(ribbonTailGeo, ribbonMat);
    tail.position.set(side * 0.028, 0.038, 0.125);
    tail.rotation.set(1.24, side * 0.40, side * 0.18);
    g.add(tail);
  });

  for (let i = 0; i < 8; i++) {
    const a = -1.15 + (i / 7) * 2.30;
    const lf = new THREE.Mesh(leafBladeGeo, leafMat);
    lf.position.set(Math.sin(a) * 0.05, 0.026 + (i % 2) * 0.014, 0.08);
    lf.rotation.set(-1.18 - (i % 3) * 0.10, a * 0.85, (i % 2 === 0 ? 1 : -1) * 0.18);
    g.add(lf);
  }

  // 构造单朵 3 层 14 瓣立体卷边白玫瑰
  const makeRose = (rScale = 1.0) => {
    const rg = new THREE.Group();
    const tiers = [
      { count: 4, tilt: 0.34, r: 0.010, s: 0.62, mat: roseInnerMat },
      { count: 5, tilt: 0.68, r: 0.020, s: 0.84, mat: roseInnerMat },
      { count: 6, tilt: 1.04, r: 0.030, s: 1.05, mat: roseOuterMat },
    ];
    tiers.forEach((tier, ti) => {
      for (let k = 0; k < tier.count; k++) {
        const a = (k / tier.count) * Math.PI * 2 + ti * 0.58;
        const p = new THREE.Mesh(rosePetalGeo, tier.mat);
        p.position.set(Math.cos(a) * tier.r, 0.005, Math.sin(a) * tier.r);
        p.rotation.order = 'YXZ';
        p.rotation.y = -a + Math.PI * 0.5;
        p.rotation.x = tier.tilt;
        p.scale.setScalar(tier.s);
        rg.add(p);
      }
    });
    const bud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 7, 6)), roseInnerMat);
    bud.position.y = 0.024;
    rg.add(bud);
    rg.scale.setScalar(rScale);
    return rg;
  };

  // 构造单朵 6 瓣卷边霜雪白百合（配香槟金花蕊）
  const makeLily = (lScale = 1.0) => {
    const lg = new THREE.Group();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const p = new THREE.Mesh(lilyPetalGeo, lilyMat);
      p.position.set(Math.cos(a) * 0.012, 0.006, Math.sin(a) * 0.012);
      p.rotation.order = 'YXZ';
      p.rotation.y = -a + Math.PI * 0.5;
      p.rotation.x = 0.78 + (k % 2) * 0.14;
      lg.add(p);
    }
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2 + 0.4;
      const st = new THREE.Mesh(antherGeo, stamenMat);
      st.position.set(Math.cos(a) * 0.018, 0.068, Math.sin(a) * 0.018);
      lg.add(st);
    }
    lg.scale.setScalar(lScale);
    return lg;
  };

  // 3 朵饱满立体白玫瑰 + 3 朵修长霜雪白百合（斜卧聚拢于花束内，底部稳稳接触 y=0）
  const blooms = [
    { kind: 'rose', x: -0.11, y: 0.105, z: -0.02, rx: 0.65, ry: -0.35, s: 1.08 },
    { kind: 'rose', x: 0.02, y: 0.125, z: -0.05, rx: 0.56, ry: 0.08, s: 1.15 },
    { kind: 'rose', x: 0.13, y: 0.098, z: 0.01, rx: 0.72, ry: 0.42, s: 1.00 },
    { kind: 'lily', x: -0.17, y: 0.135, z: -0.09, rx: 0.48, ry: -0.52, s: 0.96 },
    { kind: 'lily', x: 0.01, y: 0.170, z: -0.12, rx: 0.36, ry: 0.04, s: 1.04 },
    { kind: 'lily', x: 0.16, y: 0.132, z: -0.08, rx: 0.50, ry: 0.48, s: 0.95 },
  ];
  blooms.forEach((b) => {
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.set(b.x * 0.52, b.y * 0.52, (b.z + 0.14) * 0.5);
    stem.rotation.set(1.18, 0, -b.x * 1.45);
    g.add(stem);

    const head = b.kind === 'rose' ? makeRose(b.s) : makeLily(b.s);
    head.position.set(b.x, b.y, b.z);
    head.rotation.set(b.rx, b.ry, 0);
    g.add(head);
  });

  if (scale !== 1.0) g.scale.setScalar(scale);
  return g;
}

/** 生成 512×512 古石拱桥砖缝漫反射 + 凹凸法线 + 青苔风化脏迹纹理套组（彻底告别光滑塑料积木） */
function createBridgeMasonrySuite(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, bumpMap: null, trimMap: null, trimBumpMap: null };
  }
  const sz = 512;

  // 1. 主拱桥条石砌筑漫反射与凹凸（错缝古青石 + 灰浆深槽 + 微青苔风化脏迹）
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas');
  bc.width = sz;
  bc.height = sz;
  const bg = bc.getContext('2d');

  if (g && bg) {
    g.fillStyle = '#4a5565';
    g.fillRect(0, 0, sz, sz);
    bg.fillStyle = '#282828';
    bg.fillRect(0, 0, sz, sz);

    const rows = 8;
    const cols = 4;
    const rh = sz / rows;
    const cw = sz / cols;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = col * cw + shift;
        const by = r * rh;
        const seed = r * 17 + col * 31 + 7;
        const v = Math.abs((Math.sin(seed * 12.9898) * 43758.5453) % 1);
        const shade = 148 + Math.floor((v - 0.5) * 34);
        const cr = shade - 10;
        const cg = shade - 2;
        const cb = shade + 12;
        const pad = 4;
        g.fillStyle = `rgb(${cr},${cg},${cb})`;
        g.fillRect(bx + pad, by + pad, cw - pad * 2, rh - pad * 2);

        // 顶部柔和受光斜棱 + 底部暗槽阴影
        g.fillStyle = 'rgba(235,244,255,0.22)';
        g.fillRect(bx + pad, by + pad, cw - pad * 2, 4);
        g.fillStyle = 'rgba(24,32,46,0.26)';
        g.fillRect(bx + pad, by + rh - pad - 4, cw - pad * 2, 4);

        bg.fillStyle = `rgb(${182 + Math.floor((v - 0.5) * 30)},${182 + Math.floor((v - 0.5) * 30)},${182 + Math.floor((v - 0.5) * 30)})`;
        bg.fillRect(bx + pad, by + pad, cw - pad * 2, rh - pad * 2);
      }
    }

    // 石面细颗粒、微裂纹与砖缝风化青苔脏迹
    for (let i = 0; i < 1400; i++) {
      const px = Math.abs((Math.sin(i * 23.1) * 9187.3) % 1) * sz;
      const py = Math.abs((Math.cos(i * 57.7) * 6213.9) % 1) * sz;
      const isMoss = (i % 7 === 0) && ((py % rh) < 12 || (py % rh) > rh - 12);
      g.fillStyle = isMoss ? 'rgba(56,88,72,0.34)' : ((i & 1) ? 'rgba(30,40,56,0.11)' : 'rgba(220,232,248,0.08)');
      g.fillRect(px, py, 3 + (i % 7), 2 + (i % 5));
      bg.fillStyle = (i & 1) ? 'rgba(130,130,130,0.18)' : 'rgba(225,225,225,0.16)';
      bg.fillRect(px, py, 3 + (i % 5), 3 + (i % 4));
    }
  }

  // 2. 宝瓶柱与拱圈楔石专用细雕石灰岩风化脏迹纹理（微青苔 + 雨渍 + 石纹）
  const tc = document.createElement('canvas');
  tc.width = sz;
  tc.height = sz;
  const tg = tc.getContext('2d');
  const tbc = document.createElement('canvas');
  tbc.width = sz;
  tbc.height = sz;
  const tbg = tbc.getContext('2d');

  if (tg && tbg) {
    const grd = tg.createLinearGradient(0, 0, 0, sz);
    grd.addColorStop(0.0, '#c2cfde');
    grd.addColorStop(0.55, '#aebcce');
    grd.addColorStop(1.0, '#8191a4');
    tg.fillStyle = grd;
    tg.fillRect(0, 0, sz, sz);
    tbg.fillStyle = '#c4c4c4';
    tbg.fillRect(0, 0, sz, sz);

    // 柔和块石分缝线
    tg.strokeStyle = 'rgba(38,48,64,0.36)';
    tg.lineWidth = 3;
    tbg.strokeStyle = '#404040';
    tbg.lineWidth = 4;
    for (let y = 64; y < sz; y += 64) {
      tg.beginPath();
      tg.moveTo(0, y);
      tg.lineTo(sz, y);
      tg.stroke();
      tbg.beginPath();
      tbg.moveTo(0, y);
      tbg.lineTo(sz, y);
      tbg.stroke();
    }
    for (let i = 0; i < 1200; i++) {
      const px = Math.abs((Math.sin(i * 37.9) * 8191.7) % 1) * sz;
      const py = Math.abs((Math.cos(i * 19.3) * 5381.1) % 1) * sz;
      const isMoss = py > 340 && (i % 5 === 0);
      tg.fillStyle = isMoss ? 'rgba(52,84,70,0.24)' : ((i & 1) ? 'rgba(34,44,62,0.10)' : 'rgba(236,244,254,0.09)');
      tg.fillRect(px, py, 4 + (i % 6), 3 + (i % 5));
      tbg.fillStyle = (i & 1) ? 'rgba(145,145,145,0.18)' : 'rgba(220,220,220,0.16)';
      tbg.fillRect(px, py, 3 + (i % 5), 3 + (i % 4));
    }
  }

  const wrap = (cv, isSrgb) => {
    const tx = new THREE.CanvasTexture(cv);
    tx.wrapS = THREE.RepeatWrapping;
    tx.wrapT = THREE.RepeatWrapping;
    if (isSrgb && 'SRGBColorSpace' in THREE) tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    tx.needsUpdate = true;
    return tracker.tex(tx);
  };
  return {
    map: wrap(c, true),
    bumpMap: wrap(bc, false),
    trimMap: wrap(tc, true),
    trimBumpMap: wrap(tbc, false),
  };
}

/** 像素级辅助：从周期浮点高度场生成 3x3 Sobel 切线空间法线 Canvas */
function buildGraveyardSobelNormalCanvas(height, sz, strength = 4.4) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const nc = document.createElement('canvas');
  nc.width = sz;
  nc.height = sz;
  const nCtx = nc.getContext('2d');
  if (!nCtx || typeof nCtx.createImageData !== 'function') return null;
  const nImg = nCtx.createImageData(sz, sz);
  const dst = nImg.data;
  const sampleH = (x, y) => height[((y + sz) % sz) * sz + ((x + sz) % sz)];
  for (let y = 0; y < sz; y++) {
    const row = y * sz;
    for (let x = 0; x < sz; x++) {
      const tl = sampleH(x - 1, y - 1);
      const tc = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const ml = sampleH(x - 1, y);
      const mr = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const bc = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);
      const dx = ((tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl)) * strength;
      const dy = ((bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const inv = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const p = (row + x) << 2;
      dst[p] = Math.max(0, Math.min(255, Math.round((nx * 0.5 + 0.5) * 255)));
      dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * 0.5 + 0.5) * 255)));
      dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * 0.5 + 0.5) * 255)));
      dst[p + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  return nc;
}

/**
 * 512×512 墓园风化青石步道 / 庭院石板 3A PBR 套件
 * - 深陷冷灰/苔土砖缝高度场 + 3x3 Sobel 法线（4.4–4.5 立体浮雕咬合）
 * - 单砖 ±10% 确定性明暗微差 + 微妙冷暖矿石色温与倾斜微差（彻底防平铺）
 * - 干燥石面哑光颗粒粗糙度严格校准于 [0.74, 0.92]（砖缝 0.90–0.96，零塑料油光！）
 */
function createGraveyardFlagstoneSuite(THREE, tracker, { variant = 'path', rx = 9.5, ry = 1.8 } = {}) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, normalMap: null, roughnessMap: null };
  }
  const sz = 512;
  const mapC = document.createElement('canvas');
  mapC.width = sz;
  mapC.height = sz;
  const roughC = document.createElement('canvas');
  roughC.width = sz;
  roughC.height = sz;
  const ctx = mapC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  if (!ctx || !rCtx || typeof ctx.createImageData !== 'function') {
    return { map: null, normalMap: null, roughnessMap: null };
  }

  const isCourtyard = variant === 'courtyard';
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const fract = (x) => x - Math.floor(x);
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const hash2i = (ix, iy, seed) => {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const makePeriodicGrid = (gx, gy, seed) => {
    const arr = new Float32Array(gx * gy);
    for (let j = 0; j < gy; j++) {
      for (let i = 0; i < gx; i++) arr[j * gx + i] = hash2i(i, j, seed);
    }
    return (u, v) => {
      const fx = fract(u) * gx;
      const fy = fract(v) * gy;
      const x0 = Math.floor(fx) % gx;
      const y0 = Math.floor(fy) % gy;
      const x1 = (x0 + 1) % gx;
      const y1 = (y0 + 1) % gy;
      const tx = fx - Math.floor(fx);
      const ty = fy - Math.floor(fy);
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      return lerp(
        lerp(arr[y0 * gx + x0], arr[y0 * gx + x1], sx),
        lerp(arr[y1 * gx + x0], arr[y1 * gx + x1], sx),
        sy
      );
    };
  };
  const makePeriodicFBM = (gx, gy, octaves, gain, seed) => {
    const layers = [];
    let amp = 1.0;
    let total = 0;
    for (let o = 0; o < octaves; o++) {
      layers.push({ fn: makePeriodicGrid(gx << o, gy << o, seed + o * 97), amp });
      total += amp;
      amp *= gain;
    }
    const inv = 1 / total;
    return (u, v) => {
      let s = 0;
      for (let o = 0; o < layers.length; o++) s += layers[o].fn(u, v) * layers[o].amp;
      return s * inv;
    };
  };
  const makePeriodicWorley = (cx, cy, seed) => {
    const px = new Float32Array(cx * cy);
    const py = new Float32Array(cx * cy);
    for (let j = 0; j < cy; j++) {
      for (let i = 0; i < cx; i++) {
        const idx = j * cx + i;
        px[idx] = 0.10 + hash2i(i, j, seed) * 0.80;
        py[idx] = 0.10 + hash2i(i, j, seed + 53) * 0.80;
      }
    }
    return (u, v) => {
      const fu = fract(u) * cx;
      const fv = fract(v) * cy;
      const ix = Math.floor(fu);
      const iy = Math.floor(fv);
      const rx = fu - ix;
      const ry = fv - iy;
      let dMin = 9.0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = ((iy + dy) % cy + cy) % cy;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = ((ix + dx) % cx + cx) % cx;
          const idx = ny * cx + nx;
          const ddx = dx + px[idx] - rx;
          const ddy = dy + py[idx] - ry;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < dMin) dMin = d2;
        }
      }
      return Math.sqrt(dMin);
    };
  };

  const rows = isCourtyard ? 6 : 8;
  const cols = isCourtyard ? 4 : 5;
  const rowSplits = isCourtyard
    ? [
        [0.03, 0.28, 0.55, 0.79],
        [0.14, 0.41, 0.66, 0.91],
        [0.06, 0.33, 0.59, 0.84],
        [0.18, 0.45, 0.71, 0.94],
        [0.02, 0.27, 0.52, 0.77],
        [0.13, 0.39, 0.64, 0.89],
      ]
    : [
        [0.02, 0.22, 0.41, 0.63, 0.82],
        [0.11, 0.32, 0.51, 0.72, 0.91],
        [0.05, 0.25, 0.46, 0.66, 0.86],
        [0.14, 0.35, 0.54, 0.75, 0.94],
        [0.01, 0.20, 0.42, 0.61, 0.81],
        [0.09, 0.29, 0.49, 0.70, 0.89],
        [0.04, 0.24, 0.44, 0.65, 0.85],
        [0.13, 0.33, 0.53, 0.74, 0.93],
      ];

  const anchors = isCourtyard
    ? [
        [164, 173, 184],
        [152, 162, 175],
        [176, 181, 188],
        [148, 155, 164],
      ]
    : [
        [192, 198, 208],
        [178, 186, 200],
        [204, 206, 212],
        [174, 178, 186],
      ];

  const seedOff = isCourtyard ? 91200 : 81400;
  const total = rows * cols;
  const bR = new Float32Array(total);
  const bG = new Float32Array(total);
  const bB = new Float32Array(total);
  const bElev = new Float32Array(total);
  const bTiltX = new Float32Array(total);
  const bTiltY = new Float32Array(total);
  const bWear = new Float32Array(total);
  const bCornerR = new Float32Array(total);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = r * cols + c;
      const h1 = hash2i(c * 7 + 3, r * 11 + 5, seedOff + 109);
      const h2 = hash2i(c * 13 + 7, r * 17 + 11, seedOff + 181);
      const h3 = hash2i(c * 19 + 13, r * 23 + 17, seedOff + 243);
      const h4 = hash2i(c * 29 + 19, r * 31 + 23, seedOff + 309);
      const h5 = hash2i(c * 37 + 29, r * 41 + 31, seedOff + 363);
      const h6 = hash2i(c * 43 + 37, r * 47 + 41, seedOff + 417);
      const idxA = (r * 3 + c * 5 + Math.floor(h1 * 4)) & 3;
      const idxB = (idxA + 1 + Math.floor(h2 * 3)) & 3;
      const ar = lerp(anchors[idxA][0], anchors[idxB][0], h2 * 0.54);
      const ag = lerp(anchors[idxA][1], anchors[idxB][1], h2 * 0.54);
      const ab = lerp(anchors[idxA][2], anchors[idxB][2], h2 * 0.54);
      // 确定性单砖 ±10% 明暗随机微差 + 微妙风化冷暖色温差
      const lumMul = 0.90 + h1 * 0.20;
      const temp = (h4 - 0.5) * 12.0;
      bR[id] = clamp(ar * lumMul + temp * 0.78, 118, 224);
      bG[id] = clamp(ag * lumMul + temp * 0.24, 124, 228);
      bB[id] = clamp(ab * lumMul - temp * 0.72, 132, 234);
      bElev[id] = (h3 - 0.5) * 0.105;
      bTiltX[id] = (h5 - 0.5) * 0.16;
      bTiltY[id] = (h6 - 0.5) * 0.16;
      bWear[id] = hash2i(id, 53, seedOff + 471);
      bCornerR[id] = (isCourtyard ? 0.0095 : 0.0080) + hash2i(id, 67, seedOff + 523) * 0.0046;
    }
  }

  const warpX = makePeriodicGrid(12, 12, seedOff + 1003);
  const warpY = makePeriodicGrid(12, 12, seedOff + 1077);
  const chipN = makePeriodicGrid(56, 56, seedOff + 1159);
  const edgeWearN = makePeriodicGrid(32, 32, seedOff + 1187);
  const macroFBM = makePeriodicFBM(4, 4, 3, 0.55, seedOff + 1209);
  const grainFBM = makePeriodicFBM(16, 16, 3, 0.54, seedOff + 1311);
  const fineSpeckN = makePeriodicGrid(128, 128, seedOff + 1413);
  const pitWorley = makePeriodicWorley(26, 26, seedOff + 1509);
  const seamMossFBM = makePeriodicFBM(7, 7, 3, 0.56, seedOff + 1603);

  const mapImg = ctx.createImageData(sz, sz);
  const mapDst = mapImg.data;
  const roughImg = rCtx.createImageData(sz, sz);
  const roughDst = roughImg.data;
  const height = new Float32Array(sz * sz);
  const invSz = 1 / sz;
  const mortarHalf = isCourtyard ? 0.0068 : 0.0054;
  const baseBevelW = isCourtyard ? 0.0155 : 0.0138;

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const rowBase = y * sz;
    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const uw = fract(u + (warpX(u, v) - 0.5) * 0.0056);
      const vw = fract(v + (warpY(u, v) - 0.5) * 0.0056);

      const vScaled = vw * rows;
      const rIdx = Math.floor(vScaled) % rows;
      const lv = vScaled - Math.floor(vScaled);
      const distTop = lv / rows;
      const distBot = (1.0 - lv) / rows;
      const distY = distTop < distBot ? distTop : distBot;

      const sp = rowSplits[rIdx];
      let cIdx = cols - 1;
      let left = sp[cols - 1] - 1.0;
      let right = sp[0];
      if (uw >= sp[0]) {
        let matched = false;
        for (let k = 1; k < cols; k++) {
          if (uw < sp[k]) {
            cIdx = k - 1;
            left = sp[k - 1];
            right = sp[k];
            matched = true;
            break;
          }
        }
        if (!matched) {
          cIdx = cols - 1;
          left = sp[cols - 1];
          right = sp[0] + 1.0;
        }
      }

      const spanW = Math.max(0.05, right - left);
      const lu = clamp01((uw - left) / spanW);
      const distLeft = uw - left;
      const distRight = right - uw;
      const distX = distLeft < distRight ? distLeft : distRight;
      const id = rIdx * cols + cIdx;

      const cr = bCornerR[id];
      const cx = cr - distX;
      const cy = cr - distY;
      const edgeDist = (cx > 0 && cy > 0)
        ? cr - Math.sqrt(cx * cx + cy * cy)
        : (distX < distY ? distX : distY);

      const chip = (chipN(u, v) - 0.5) * 0.0030 + (edgeWearN(u, v) - 0.5) * 0.0014;
      const groutEdge = mortarHalf + chip;
      const bevelW = baseBevelW + (edgeWearN(u, v) - 0.5) * 0.0030;
      const brickMask = smoothstep(groutEdge, groutEdge + bevelW, edgeDist);
      const bevelDome = Math.sqrt(clamp01(brickMask));
      const creviceAO = smoothstep(groutEdge * 0.42, groutEdge + bevelW * 2.25, edgeDist);

      const macro = macroFBM(u, v);
      const grain = grainFBM(u, v);
      const fine = fineSpeckN(u, v);
      const speck = hash2i(x, y, seedOff + 1709);
      const pitZone = smoothstep(0.34, 0.74, macro + (1.0 - bWear[id]) * 0.18);
      const pit = (pitZone > 0.04 && brickMask > 0.05)
        ? (1.0 - smoothstep(0.06, 0.28, pitWorley(u, v))) * pitZone
        : 0;
      const darkFleck = fine < 0.21 ? (0.21 - fine) * 3.5 : 0;
      const quartzSpark = speck > 0.92 ? (speck - 0.92) * 3.0 : 0;
      const crevice = 1.0 - brickMask;
      const mossThreshold = isCourtyard ? 0.48 : 0.60;
      const mossMask = smoothstep(mossThreshold, mossThreshold + 0.26, crevice * (0.56 + seamMossFBM(u, v) * 0.72));

      const tilt = (lu - 0.5) * bTiltX[id] + (lv - 0.5) * bTiltY[id];
      const innerDome = smoothstep(0.0, 0.036, Math.max(0, edgeDist - groutEdge)) * 0.075;
      const mortarH = (isCourtyard ? 0.030 : 0.035) + grain * 0.062 + mossMask * 0.042;
      const stoneH = (isCourtyard ? 0.75 : 0.76) + innerDome + bElev[id] + tilt
        + (macro - 0.5) * 0.070 + (grain - 0.5) * 0.060 + (fine - 0.5) * 0.028
        - pit * 0.165 - darkFleck * 0.042;
      height[rowBase + x] = clamp01(lerp(mortarH, stoneH, bevelDome));

      const surfVar = (macro - 0.5) * 22 + (grain - 0.5) * 16 + (fine - 0.5) * 10;
      let sr = bR[id] + surfVar - pit * 27 - darkFleck * 38 + quartzSpark * 12;
      let sg = bG[id] + surfVar * 0.98 - pit * 26 - darkFleck * 35 + quartzSpark * 12;
      let sb = bB[id] + surfVar * 0.96 - pit * 23 - darkFleck * 31 + quartzSpark * 14;

      const topLeftRim = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.15, Math.min(distTop, distLeft))) * brickMask;
      const botRightRim = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.15, Math.min(distBot, distRight))) * brickMask;
      const edgeLight = topLeftRim * 13.0 - botRightRim * 14.5;
      const ao = (isCourtyard ? 0.58 : 0.62) + creviceAO * (isCourtyard ? 0.42 : 0.38);
      sr = (sr + edgeLight) * ao;
      sg = (sg + edgeLight) * ao;
      sb = (sb + edgeLight * 1.03) * ao;

      // 深陷风化砂浆暗缝 AO（48%–55% 深于石面）+ 缝底微苔
      const mGrit = (grain - 0.5) * 16 + (fine - 0.5) * 10;
      const mr = (isCourtyard ? 42 : 48) + mGrit;
      const mg = (isCourtyard ? 50 : 56) + mGrit;
      const mb = (isCourtyard ? 58 : 68) + mGrit * 1.04;
      let r = lerp(mr, sr, brickMask);
      let g = lerp(mg, sg, brickMask);
      let b = lerp(mb, sb, brickMask);
      if (mossMask > 0.01) {
        const mStr = isCourtyard ? 0.72 : 0.60;
        r = lerp(r, 44 + grain * 16, mossMask * mStr);
        g = lerp(g, 76 + grain * 22, mossMask * mStr);
        b = lerp(b, 52 + grain * 14, mossMask * mStr);
      }

      // 干燥石面哑光颗粒粗糙度严格校准于 [0.76, 0.92]，砖缝砂浆/苔藓 [0.91, 0.96]，彻底零塑料反光！
      const centerWear = smoothstep(0.010, 0.038, edgeDist) * (0.45 + bWear[id] * 0.55);
      let stoneRough = (isCourtyard ? 0.84 : 0.825)
        - centerWear * 0.05
        + (1.0 - macro) * 0.065
        + (grain - 0.5) * 0.115
        + (fine - 0.5) * 0.055
        + pit * 0.115
        + darkFleck * 0.06
        - quartzSpark * 0.025
        + (1.0 - creviceAO) * 0.085
        + (bWear[id] - 0.5) * 0.04;
      stoneRough = clamp(stoneRough, 0.76, 0.92);
      const groutRough = clamp(0.93 + (fine - 0.5) * 0.032 + (1.0 - grain) * 0.024, 0.91, 0.96);
      let finalRough = lerp(groutRough, stoneRough, brickMask);
      if (mossMask > 0.01) finalRough = lerp(finalRough, 0.95, mossMask * 0.80);
      const rByte = (clamp01(finalRough) * 255 + 0.5) | 0;

      const p = (rowBase + x) << 2;
      mapDst[p] = clamp(r, 0, 232) | 0;
      mapDst[p + 1] = clamp(g, 0, 236) | 0;
      mapDst[p + 2] = clamp(b, 0, 240) | 0;
      mapDst[p + 3] = 255;

      roughDst[p] = rByte;
      roughDst[p + 1] = rByte;
      roughDst[p + 2] = rByte;
      roughDst[p + 3] = 255;
    }
  }

  ctx.putImageData(mapImg, 0, 0);
  rCtx.putImageData(roughImg, 0, 0);

  const normC = buildGraveyardSobelNormalCanvas(height, sz, isCourtyard ? 4.4 : 4.5);
  const wrap = (cv, isSrgb) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (isSrgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    else if (!isSrgb && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return tracker.tex(t);
  };
  return {
    map: wrap(mapC, true),
    normalMap: normC ? wrap(normC, false) : null,
    roughnessMap: wrap(roughC, false),
  };
}

/** 生成粗糙度严格钳制在 [0.74, 0.92] 的哑光颗粒青石板兜底粗糙度贴图（零塑料反光） */
function createCalibratedStoneRoughnessTex(THREE, tracker, rx = 10, ry = 4) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const g = c.getContext('2d');
  if (!g) return null;

  // 基准干燥哑光粗糙度 0.83 (~212)，颗粒起伏严格钳制于 [0.74..0.92] (~[189..235])
  g.fillStyle = 'rgb(212,212,212)';
  g.fillRect(0, 0, sz, sz);
  for (let i = 0; i < 650; i++) {
    const px = Math.abs((Math.sin(i * 19.3) * 7919) % 1) * sz;
    const py = Math.abs((Math.cos(i * 31.7) * 4391) % 1) * sz;
    const v = 189 + Math.floor(Math.abs((Math.sin(i * 7.1) * 997) % 1) * 46); // [189..235] => [0.74..0.92]
    g.fillStyle = `rgba(${v},${v},${v},0.46)`;
    g.fillRect(px, py, 8 + (i % 14), 6 + (i % 12));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.repeat.set(rx, ry);
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 创建双靴柔和深色 Contact AO 接触阴影（紧贴地面 y = groundY + 0.008，opacity = 0.64，彻底去漂浮） */
function createDualBootContactShadow(THREE, tracker, { opacity = 0.64, scale = 1.0 } = {}) {
  let tex = null;
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    if (g) {
      g.clearRect(0, 0, 256, 128);
      // 柔和整体连影底晕
      g.save();
      g.translate(128, 66);
      g.scale(1.0, 0.50);
      const wide = g.createRadialGradient(0, 0, 12, 0, 0, 114);
      wide.addColorStop(0.0, 'rgba(6,10,22,0.52)');
      wide.addColorStop(0.55, 'rgba(8,14,28,0.24)');
      wide.addColorStop(1.0, 'rgba(8,14,28,0.0)');
      g.fillStyle = wide;
      g.beginPath();
      g.arc(0, 0, 114, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // 左右双靴紧实双椭圆核心 Contact AO
      [88, 168].forEach((bx) => {
        g.save();
        g.translate(bx, 64);
        g.scale(1.0, 0.58);
        const bootGrad = g.createRadialGradient(0, 0, 4, 0, 0, 46);
        bootGrad.addColorStop(0.0, 'rgba(3,6,14,0.96)');
        bootGrad.addColorStop(0.45, 'rgba(6,10,22,0.72)');
        bootGrad.addColorStop(0.80, 'rgba(8,14,28,0.22)');
        bootGrad.addColorStop(1.0, 'rgba(8,14,28,0.0)');
        g.fillStyle = bootGrad;
        g.beginPath();
        g.arc(0, 0, 46, 0, Math.PI * 2);
        g.fill();
        g.restore();
      });
    }
    tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    tracker.tex(tex);
  }
  const geo = tracker.geo(new THREE.PlaneGeometry(1.06 * scale, 0.54 * scale));
  geo.rotateX(-Math.PI * 0.5);
  const mat = tracker.mat(new THREE.MeshBasicMaterial({
    map: tex,
    color: 0x050914,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'dual_boot_contact_shadow';
  mesh.renderOrder = 3;
  return mesh;
}

/** 专属清冷温润湿露石板叠加层（标注 isWetGroundOverlay 拦截引擎默认油腻死白叠加层，并自动绕开引水渠槽） */
function buildGentleDewOverlay(THREE, tracker) {
  const g = new THREE.Group();
  g.name = 'graveyard_gentle_dew_overlay';
  g.userData.isWetGroundOverlay = true;
  g.userData.isWetGroundSheenOverlay = true;

  const dewUniforms = {
    uTime: { value: 0 },
    uNight: { value: 0.9 },
    uRain: { value: 0.0 },
    uFog: { value: 0.6 },
  };
  const dewMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: dewUniforms,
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
      uniform float uRain;
      uniform float uFog;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        // 严格避开西林引水渠沟槽 x in [-11.55, -4.45]
        float canalMask = smoothstep(-11.8, -11.35, vWorldPos.x) * (1.0 - smoothstep(-4.65, -4.2, vWorldPos.x));
        float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x)
          * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        float mask = edge * (1.0 - canalMask);
        if (mask < 0.01) discard;

        vec2 wp = vWorldPos.xz;
        float dewPatch = vnoise(wp * 0.42 + vec2(1.7, 3.1)) * 0.65 + vnoise(wp * 1.15 - vec2(4.2, 1.9)) * 0.35;
        float sheenZone = smoothstep(0.46, 0.82, dewPatch);

        // 仅雨天显现湿露微芒，晴天严格零湿面油光！
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.6);
        vec3 moonDewCol = mix(vec3(0.44, 0.56, 0.74), vec3(0.54, 0.68, 0.86), clamp(uNight, 0.0, 1.0));
        float rainGate = smoothstep(0.02, 0.25, uRain);
        float strength = (0.085 * uRain + 0.025 * uFog * rainGate) * (0.50 + 0.50 * fresnel) * sheenZone;
        float alpha = clamp(strength * mask * rainGate, 0.0, 0.12);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(moonDewCol * 0.58, alpha);
      }
    `,
  }));

  const geo = tracker.geo(new THREE.PlaneGeometry(42, 6.2, 1, 1));
  geo.rotateX(-Math.PI * 0.5);
  const mesh = new THREE.Mesh(geo, dewMat);
  mesh.position.set(0, 0.017, 0.4);
  mesh.renderOrder = 1;
  g.visible = false;
  g.add(mesh);

  g.userData.update = (elapsed, env) => {
    const e = env || {};
    const weatherStr = String(e.weather || '').toLowerCase();
    const rainVal = typeof e.rainIntensity === 'number' ? e.rainIntensity : 0;
    const isWet = weatherStr !== 'clear' && rainVal >= 0.05;
    g.visible = isWet;
    dewUniforms.uTime.value = typeof elapsed === 'number' ? elapsed : 0;
    dewUniforms.uNight.value = typeof e.nightFactor === 'number' ? e.nightFactor : 0.9;
    dewUniforms.uRain.value = isWet ? rainVal : 0;
    dewUniforms.uFog.value = typeof e.fogDensity === 'number' ? e.fogDensity : 0.6;
  };
  return g;
}

/**
 * 3A 欧式风化青石拱桥（完全替换 H.createArchedBridge + 重复柱墩）：
 * - 17 块精雕倒角放射楔石 + 突出雕花拱心石 + 古石砖缝漫反射/凹凸/青苔脏迹材质（告别光滑塑料积木）
 * - 双侧古典 LatheGeometry 宝瓶柱栏杆 + 连续弧形压顶扶手
 * - 4 根居中对齐的精雕倒角桥头石柱 + 雕花方形瓶座 + 唯一居中高颈雪瓷石花瓶（彻底清零圆球与花瓶互插穿模！）
 */
function buildWeatheredStoneArchBridge(THREE, tracker, H, worldTex, pbr, sharedUrnGeo, {
  length = 7.4,
  width = 3.2,
  archHeight = 0.92,
  waterY = -0.58,
} = {}) {
  const g = new THREE.Group();
  g.name = 'graveyard_weathered_stone_bridge';

  const L = length;
  const W = width;
  const HArch = archHeight;
  const halfL = L * 0.5;
  const halfW = W * 0.5;
  const archY = (t) => Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * HArch;

  const masonrySuite = createBridgeMasonrySuite(THREE, tracker);
  const cobblePair = worldTex?.wetCobble?.() || null;
  const ashlarPbr = worldTex?.pbrMaps?.('ashlar') || null;
  const cloneBridgeTex = (tex, rx, ry) => {
    if (!tex) return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  };
  const sharedDeckSuite = pbr?.roadCobbleSuite || null;
  const deckMap = cloneBridgeTex(sharedDeckSuite?.map, 2.8, 1.4) || cobblePair?.map || masonrySuite.map || null;
  const deckNorm = cloneBridgeTex(sharedDeckSuite?.normalMap, 2.8, 1.4) || cobblePair?.normalMap || ashlarPbr?.normalMap || null;
  const deckRough = cloneBridgeTex(sharedDeckSuite?.roughnessMap, 2.8, 1.4) || createCalibratedStoneRoughnessTex(THREE, tracker, 2.8, 1.4);

  const deckMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaab7c8,
    map: deckMap,
    normalMap: deckNorm,
    normalScale: new THREE.Vector2(1.24, 1.24),
    roughnessMap: deckRough || null,
    roughness: deckRough ? 1.0 : 0.84,
    metalness: 0.02,
    envMapIntensity: 0.22,
  }));
  const bridgeWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xadb9ca,
    map: masonrySuite.map || null,
    normalMap: ashlarPbr?.normalMap || null,
    normalScale: new THREE.Vector2(0.75, 0.75),
    bumpMap: masonrySuite.bumpMap || ashlarPbr?.bumpMap || null,
    bumpScale: 0.036,
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.32,
  }));
  const bridgeTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2cedd,
    map: masonrySuite.trimMap || masonrySuite.map || null,
    normalMap: ashlarPbr?.normalMap || null,
    normalScale: new THREE.Vector2(0.55, 0.55),
    bumpMap: masonrySuite.trimBumpMap || masonrySuite.bumpMap || null,
    bumpScale: 0.028,
    roughness: 0.74,
    metalness: 0.04,
    envMapIntensity: 0.36,
  }));
  const bridgeUrnMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce4f0,
    map: masonrySuite.trimMap || null,
    bumpMap: masonrySuite.trimBumpMap || null,
    bumpScale: 0.016,
    roughness: 0.56,
    metalness: 0.05,
    envMapIntensity: 0.42,
  }));

  if (H && typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(bridgeWallMat, {
      waterY,
      below: 0.30,
      above: 0.68,
      darken: 0.48,
      wetRoughness: 0.38,
      mossColor: 0x26423d,
      mossStrength: 0.24,
      noiseAmp: 0.08,
      noiseFreq: 0.75,
      cacheTag: 'graveyard_bridge_wall_r2',
    });
    H.applyWetShoreShader(bridgeTrimMat, {
      waterY,
      below: 0.26,
      above: 0.56,
      darken: 0.54,
      wetRoughness: 0.42,
      mossColor: 0x2b4942,
      mossStrength: 0.22,
      noiseAmp: 0.075,
      noiseFreq: 0.80,
      cacheTag: 'graveyard_bridge_trim_r2',
    });
  }

  // 沿桥拱曲线扫掠带规整 UV 的石梁/桥面几何
  function buildArchRibbonGeo(segs, yTopFn, yBotFn, zCenter, ribbonW, uvLenScale = 1.0) {
    const n = Math.max(8, segs);
    const halfRW = ribbonW * 0.5;
    const z0 = zCenter - halfRW;
    const z1 = zCenter + halfRW;
    const pos = [];
    const uv = [];
    const idx = [];
    const pushQuad = (a, b, c, d, u0, u1, v0, v1) => {
      const base = pos.length / 3;
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
      uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const t1 = (i + 1) / n;
      const x0 = (t0 - 0.5) * L;
      const x1 = (t1 - 0.5) * L;
      const yt0 = yTopFn(t0);
      const yt1 = yTopFn(t1);
      const yb0 = yBotFn(t0);
      const yb1 = yBotFn(t1);
      const u0 = t0 * L * uvLenScale * 0.35;
      const u1 = t1 * L * uvLenScale * 0.35;
      pushQuad([x0, yt0, z1], [x1, yt1, z1], [x1, yt1, z0], [x0, yt0, z0], u0, u1, 0, ribbonW * 0.35);
      pushQuad([x0, yb0, z0], [x1, yb1, z0], [x1, yb1, z1], [x0, yb0, z1], u0, u1, 0, ribbonW * 0.35);
      pushQuad([x0, yb0, z1], [x1, yb1, z1], [x1, yt1, z1], [x0, yt0, z1], u0, u1, 0, Math.max(0.1, yt0 - yb0) * 0.55);
      pushQuad([x1, yb1, z0], [x0, yb0, z0], [x0, yt0, z0], [x1, yt1, z0], u0, u1, 0, Math.max(0.1, yt0 - yb0) * 0.55);
      if (i === 0) pushQuad([x0, yb0, z0], [x0, yb0, z1], [x0, yt0, z1], [x0, yt0, z0], 0, 1, 0, 1);
      if (i === n - 1) pushQuad([x1, yb1, z1], [x1, yb1, z0], [x1, yt1, z0], [x1, yt1, z1], 0, 1, 0, 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 1. 连续弧形青石桥面
  const deckMesh = new THREE.Mesh(
    buildArchRibbonGeo(32, (t) => archY(t) + 0.10, (t) => archY(t) - 0.16, 0, W * 0.94, 1.15),
    deckMat
  );
  deckMesh.receiveShadow = true;
  deckMesh.castShadow = true;
  g.add(deckMesh);

  // 2. 双侧拱墙 + 拱腹桶拱 + 水下实心石岸墩
  const vaultSpanFrac = 0.78;
  const vaultBotY = -0.68;
  const vaultTopY = Math.max(0.08, HArch - 0.28);
  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-halfL - 0.18, vaultBotY);
  spandrelShape.lineTo(-halfL - 0.18, 0.10);
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    spandrelShape.lineTo((t - 0.5) * L, archY(t) + 0.11);
  }
  spandrelShape.lineTo(halfL + 0.18, 0.10);
  spandrelShape.lineTo(halfL + 0.18, vaultBotY);
  spandrelShape.lineTo(halfL * vaultSpanFrac, vaultBotY);
  for (let i = 0; i <= 22; i++) {
    const u = i / 22;
    const vx = halfL * vaultSpanFrac * (1 - 2 * u);
    const vy = vaultBotY + Math.pow(Math.sin(u * Math.PI), 0.78) * (vaultTopY - vaultBotY);
    spandrelShape.lineTo(vx, vy);
  }
  spandrelShape.lineTo(-halfL * vaultSpanFrac, vaultBotY);
  spandrelShape.closePath();

  const wallThick = 0.24;
  [-1, 1].forEach((side) => {
    const spGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelShape, {
      depth: wallThick,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2,
    }));
    spGeo.translate(0, 0, side * (halfW - wallThick * 0.5) - wallThick * 0.5);
    const pos = spGeo.attributes.position;
    const uv = spGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + halfL) * 0.36, (pos.getY(i) + 0.7) * 0.48);
    }
    uv.needsUpdate = true;
    spGeo.computeVertexNormals();
    const spMesh = new THREE.Mesh(spGeo, bridgeWallMat);
    spMesh.castShadow = true;
    spMesh.receiveShadow = true;
    g.add(spMesh);
  });

  const soffitGeo = buildArchRibbonGeo(
    22,
    (t) => vaultBotY + Math.pow(Math.sin(t * Math.PI), 0.78) * (vaultTopY - vaultBotY) + 0.18,
    (t) => vaultBotY + Math.pow(Math.sin(t * Math.PI), 0.78) * (vaultTopY - vaultBotY),
    0,
    W - wallThick * 1.4,
    0.9
  );
  soffitGeo.scale(vaultSpanFrac, 1, 1);
  g.add(new THREE.Mesh(soffitGeo, bridgeWallMat));

  [-1, 1].forEach((sx) => {
    const abut = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, L * 0.16, 0.84, W + 0.26, 0.025), bridgeWallMat);
    abut.position.set(sx * (halfL + 0.02), -0.34, 0);
    abut.receiveShadow = true;
    g.add(abut);
  });

  // 3. 17 块倒角放射拱圈楔石（Voussoirs）+ 雕花拱心石 + 连续弧形栏基与扶手（带石纹砖缝与青苔风化）
  const voussoirCount = 17;
  const vSpan = L * vaultSpanFrac;
  const vEvenGeo = createChamferedBlockGeo(THREE, tracker, (vSpan / voussoirCount) * 0.94, 0.30, 0.10, 0.016);
  const vOddGeo = createChamferedBlockGeo(THREE, tracker, (vSpan / voussoirCount) * 0.92, 0.25, 0.09, 0.015);
  const vKeyGeo = createChamferedBlockGeo(THREE, tracker, (vSpan / voussoirCount) * 1.20, 0.44, 0.15, 0.022);

  [-1, 1].forEach((side) => {
    const vz = side * (halfW + 0.025);
    for (let i = 0; i < voussoirCount; i++) {
      const u = (i + 0.5) / voussoirCount;
      const vx = (u - 0.5) * vSpan;
      const vy = vaultBotY + Math.pow(Math.sin(u * Math.PI), 0.78) * (vaultTopY - vaultBotY) + 0.14;
      const du = 0.015;
      const uA = Math.max(0.01, u - du);
      const uB = Math.min(0.99, u + du);
      const dy = (Math.pow(Math.sin(uB * Math.PI), 0.78) - Math.pow(Math.sin(uA * Math.PI), 0.78)) * (vaultTopY - vaultBotY);
      const dx = (uB - uA) * vSpan;
      const tangAngle = Math.atan2(dy, dx);
      const isKeystone = i === Math.floor(voussoirCount / 2);

      const vm = new THREE.Mesh(
        isKeystone ? vKeyGeo : (i % 2 === 0 ? vEvenGeo : vOddGeo),
        isKeystone ? bridgeUrnMat : bridgeTrimMat
      );
      vm.position.set(vx, vy + (isKeystone ? 0.05 : 0), vz + side * (isKeystone ? 0.05 : 0.03));
      vm.rotation.z = tangAngle;
      vm.castShadow = true;
      vm.receiveShadow = true;
      g.add(vm);
    }

    const rz = side * (halfW - 0.14);
    const railScaleX = (L - 0.36) / L;
    const plinthRibbon = new THREE.Mesh(buildArchRibbonGeo(28, (t) => archY(t) + 0.24, (t) => archY(t) + 0.06, rz, 0.26, 0.9), bridgeTrimMat);
    plinthRibbon.scale.x = railScaleX;
    const railLow = new THREE.Mesh(buildArchRibbonGeo(28, (t) => archY(t) + 0.98, (t) => archY(t) + 0.86, rz, 0.24, 0.9), bridgeTrimMat);
    railLow.scale.x = railScaleX;
    const railCap = new THREE.Mesh(buildArchRibbonGeo(28, (t) => archY(t) + 1.04, (t) => archY(t) + 0.96, rz, 0.29, 0.9), bridgeUrnMat);
    railCap.scale.x = railScaleX;
    plinthRibbon.receiveShadow = true;
    railLow.castShadow = true;
    railCap.castShadow = true;
    g.add(plinthRibbon, railLow, railCap);
  });

  // 4. 古典车削宝瓶柱栏杆（InstancedMesh 28 根，带风化古石纹理与微青苔）
  const balProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.082, 0.0),
    new THREE.Vector2(0.082, 0.06),
    new THREE.Vector2(0.052, 0.12),
    new THREE.Vector2(0.088, 0.26),
    new THREE.Vector2(0.072, 0.40),
    new THREE.Vector2(0.044, 0.50),
    new THREE.Vector2(0.074, 0.58),
    new THREE.Vector2(0.080, 0.64),
    new THREE.Vector2(0.002, 0.64),
  ];
  const balGeo = tracker.geo(new THREE.LatheGeometry(balProfile, 12));
  const balPerSide = 14;
  const balInst = new THREE.InstancedMesh(balGeo, bridgeTrimMat, balPerSide * 2);
  balInst.castShadow = true;
  balInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let bIdx = 0;
  [-1, 1].forEach((side) => {
    const rz = side * (halfW - 0.14);
    for (let i = 0; i < balPerSide; i++) {
      const t = (i + 1) / (balPerSide + 1);
      const px = (t - 0.5) * (L - 0.56);
      const py = archY(px / L + 0.5);
      dummy.position.set(px, py + 0.23, rz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      balInst.setMatrixAt(bIdx++, dummy.matrix);
    }
  });
  balInst.instanceMatrix.needsUpdate = true;
  g.add(balInst);

  // 5. 4 根桥头精雕石柱（彻底去除任何圆球饰顶，唯一居中对齐雕花底座 + 雪瓷石花瓶，零互插穿模！）
  const pierFootGeo = createChamferedBlockGeo(THREE, tracker, 0.58, 0.16, 0.58, 0.026);
  const pierShaftGeo = createChamferedBlockGeo(THREE, tracker, 0.48, 0.86, 0.48, 0.028);
  const pierPanelGeo = createChamferedBlockGeo(THREE, tracker, 0.26, 0.56, 0.036, 0.010);
  const pierNeckGeo = createChamferedBlockGeo(THREE, tracker, 0.54, 0.09, 0.54, 0.020);
  const pierCapGeo = createChamferedBlockGeo(THREE, tracker, 0.62, 0.11, 0.62, 0.024);
  const urnPedestalGeo = createChamferedBlockGeo(THREE, tracker, 0.34, 0.07, 0.34, 0.016);

  let pierIdx = 0;
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((side) => {
      const nx = sx * (halfL - 0.08);
      const rz = side * (halfW - 0.14);
      const pg = new THREE.Group();
      pg.name = `bridge_newel_pier_${pierIdx++}`;
      pg.position.set(nx, 0, rz);

      const foot = new THREE.Mesh(pierFootGeo, pbr.carvedDarkMat);
      foot.position.y = 0.08;
      foot.receiveShadow = true;

      const shaft = new THREE.Mesh(pierShaftGeo, bridgeTrimMat);
      shaft.position.y = 0.58;
      shaft.castShadow = true;
      shaft.receiveShadow = true;

      for (let s = 0; s < 4; s++) {
        const a = s * Math.PI * 0.5;
        const pan = new THREE.Mesh(pierPanelGeo, pbr.carvedDarkMat);
        pan.position.set(Math.sin(a) * 0.235, 0.58, Math.cos(a) * 0.235);
        pan.rotation.y = a;
        pg.add(pan);
      }

      const neck = new THREE.Mesh(pierNeckGeo, pbr.carvedDarkMat);
      neck.position.y = 1.045;
      const cap = new THREE.Mesh(pierCapGeo, bridgeTrimMat);
      cap.position.y = 1.14;
      cap.castShadow = true;

      // 居中对齐柱帽的雕花底座 + 单只精雕高颈雪瓷石花瓶（零圆球！）
      const urnPlinth = new THREE.Mesh(urnPedestalGeo, pbr.carvedDarkMat);
      urnPlinth.position.y = 1.225;
      const urn = new THREE.Mesh(sharedUrnGeo, bridgeUrnMat);
      urn.name = 'bridge_pier_urn_finial';
      urn.position.y = 1.258;
      urn.scale.setScalar(0.60);
      urn.castShadow = true;

      pg.add(foot, shaft, neck, cap, urnPlinth, urn);
      g.add(pg);
    });
  });

  return g;
}

/** 构建贴地饱满冷月荆棘灌木丛（叶冠下沉贴地 + 根部立体宽叶裙填实空腔 + 冷月柔和受光，彻底告别浮空黑伞盖） */
function buildThornyBramblePatch(THREE, tracker, H, pbr, { x, z, scale = 1.0, seed = 1 }) {
  const g = new THREE.Group();
  g.name = `graveyard_grounded_bramble_${seed}`;
  g.position.set(x, 0, z);

  const vineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3b58,
    emissive: new THREE.Color(0x182236),
    emissiveIntensity: 0.16,
    normalMap: pbr.brambleVineMat?.normalMap || null,
    roughness: 0.80,
    metalness: 0.06,
  }));
  const thornMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x563d5c,
    roughness: 0.68,
    metalness: 0.12,
  }));

  // 1. 贴地有机苔藓微丘底座（y = -0.02..0.24，从泥土无缝隆起，彻底封死底部空腔！）
  const moundGeo = tracker.geo(new THREE.SphereGeometry(0.62 * scale, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
  moundGeo.scale(1.22, 0.44, 1.04);
  const moundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f4d4b,
    emissive: new THREE.Color(0x162b34),
    emissiveIntensity: 0.18,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const mound = new THREE.Mesh(moundGeo, moundMat);
  mound.position.y = -0.02;
  mound.receiveShadow = true;
  g.add(mound);

  // 2. 环绕根部的 8 组贴地立体弯曲宽叶裙（填实灌木脚部，带冷月蓝银边缘微光）
  const skirtLeafGeo = createCurvedPetalGeo(THREE, tracker, {
    width: 0.24 * scale,
    length: 0.46 * scale,
    cupDepth: 0.055 * scale,
    tipCurl: 0.045 * scale,
  });
  const skirtMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x42686c,
    emissive: new THREE.Color(0x213d4d),
    emissiveIntensity: 0.24,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + seed * 0.63;
    const tier = i % 2;
    const rad = (tier === 0 ? 0.24 : 0.44) * scale;
    const lf = new THREE.Mesh(skirtLeafGeo, skirtMat);
    lf.position.set(Math.cos(a) * rad, 0.015 + tier * 0.06 * scale, Math.sin(a) * rad * 0.88);
    lf.rotation.order = 'YXZ';
    lf.rotation.y = -a + Math.PI * 0.5;
    lf.rotation.x = tier === 0 ? 0.58 : 0.92;
    lf.scale.setScalar(0.88 + (i % 3) * 0.15);
    g.add(lf);
  }

  // 3. 主灌木叶冠严格下沉贴地（y = -0.10 * scale），叠加冷月青灰双层簇（告别纯黑死剪影）
  let foliage = null;
  if (H && typeof H.createLayeredFoliageCluster === 'function') {
    foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 1.56 * scale,
      height: 0.92 * scale,
      depth: 1.32 * scale,
      layers: 7,
      color: 0x4d747a,
      swayAmp: 0.026,
      seed: 420 + seed * 19,
      withShadow: true,
    });
    foliage.position.y = -0.10 * scale;
    if (typeof foliage.traverse === 'function') {
      foliage.traverse((ch) => {
        if (ch && ch.isMesh && ch.material && ch.material.isMeshStandardMaterial) {
          ch.material.emissive = new THREE.Color(0x1f394c);
          ch.material.emissiveIntensity = 0.22;
          ch.material.alphaTest = 0.34;
          ch.material.needsUpdate = true;
        }
      });
    }
    g.add(foliage);
  }

  // 4. 柔和缠绕于饱满叶冠表层的荆棘蔓枝与尖刺（贴冠而生，绝不架空当黑柴火棍撑伞！）
  const thornGeo = tracker.geo(new THREE.ConeGeometry(0.024 * scale, 0.12 * scale, 4));
  const thornInst = new THREE.InstancedMesh(thornGeo, thornMat, 30);
  const dummy = new THREE.Object3D();
  let tIdx = 0;

  for (let v = 0; v < 5; v++) {
    const ang = (v / 5) * Math.PI * 2 + seed * 0.72;
    const rad = (0.50 + (v % 3) * 0.14) * scale;
    const archH = (0.36 + (v % 2) * 0.20) * scale;
    const cCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.18 * scale, 0.01, Math.sin(ang) * 0.18 * scale),
      new THREE.Vector3(Math.cos(ang + 0.18) * rad * 0.56, archH, Math.sin(ang + 0.18) * rad * 0.56),
      new THREE.Vector3(Math.cos(ang - 0.12) * rad * 0.90, archH * 0.58, Math.sin(ang - 0.12) * rad * 0.90),
      new THREE.Vector3(Math.cos(ang) * rad * 1.02, 0.02, Math.sin(ang) * rad * 1.02),
    ]);
    const vine = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, cCurve, {
        tubularSegs: 12,
        radialSegs: 6,
        rStart: 0.028 * scale,
        rEnd: 0.012 * scale,
        capEnd: true,
      }),
      vineMat
    );
    vine.castShadow = true;
    g.add(vine);

    for (let k = 0; k < 6 && tIdx < 30; k++) {
      const pt = cCurve.getPointAt(0.18 + k * 0.12);
      dummy.position.copy(pt);
      dummy.rotation.set(k * 1.1, ang + k * 0.7, 0.85);
      dummy.updateMatrix();
      thornInst.setMatrixAt(tIdx++, dummy.matrix);
    }
  }
  thornInst.count = tIdx;
  thornInst.instanceMatrix.needsUpdate = true;
  g.add(thornInst);

  return { group: g, foliage };
}

/** 构建维斯特利亚公爵墓园哥特石龛主碑与展开石质羽翼的哀悼天使雕像（全倒角大理石 PBR） */
function buildGrandMonumentAndAngel(THREE, tracker, steleSuite, pbr, urnGeo) {
  const g = new THREE.Group();
  const paleMarble = pbr.marbleMat;
  const darkStone = pbr.carvedDarkMat;
  const steleTex = steleSuite && steleSuite.map ? steleSuite.map : steleSuite;
  const steleBump = steleSuite && steleSuite.bumpMap ? steleSuite.bumpMap : null;
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex,
    bumpMap: steleBump,
    bumpScale: 0.026,
    normalMap: !steleBump ? (pbr.marbleMat.normalMap || null) : null,
    roughness: 0.68,
    metalness: 0.04,
  }));

  // 三级倒角哥特祭台台阶
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(
      createChamferedBlockGeo(THREE, tracker, 5.3 - i * 0.68, 0.24, 3.35 - i * 0.44, 0.042),
      i === 0 ? darkStone : paleMarble
    );
    step.position.y = 0.12 + i * 0.24;
    step.receiveShadow = true;
    step.castShadow = true;
    g.add(step);
  }

  // 主碑厚重倒角基座与线脚
  const plinth = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 3.22, 0.86, 1.42, 0.045), paleMarble);
  plinth.position.set(0, 1.15, -0.15);
  plinth.castShadow = true;
  const molding = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 3.52, 0.18, 1.62, 0.036), darkStone);
  molding.position.set(0, 1.62, -0.15);
  g.add(plinth, molding);

  // 高耸哥特尖拱倒角大理石主碑身（Shape + ExtrudeGeometry，告别直盒+四棱锥帽）
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-1.34, 0);
  bodyShape.lineTo(1.34, 0);
  bodyShape.lineTo(1.34, 3.45);
  bodyShape.quadraticCurveTo(1.30, 4.45, 0, 5.15);
  bodyShape.quadraticCurveTo(-1.30, 4.45, -1.34, 3.45);
  bodyShape.closePath();
  const bodyGeo = tracker.geo(new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 22,
  }));
  bodyGeo.translate(0, 1.70, -0.53);
  const body = new THREE.Mesh(bodyGeo, paleMarble);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 主碑前立面凸起哥特尖拱边框线脚
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-1.32, 0);
  frameShape.lineTo(-1.32, 3.45);
  frameShape.quadraticCurveTo(-1.28, 4.45, 0, 5.12);
  frameShape.quadraticCurveTo(1.28, 4.45, 1.32, 3.45);
  frameShape.lineTo(1.32, 0);
  frameShape.lineTo(1.16, 0);
  frameShape.lineTo(1.16, 3.42);
  frameShape.quadraticCurveTo(1.12, 4.30, 0, 4.92);
  frameShape.quadraticCurveTo(-1.12, 4.30, -1.16, 3.42);
  frameShape.lineTo(-1.16, 0);
  frameShape.closePath();
  const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  frameGeo.translate(0, 1.70, 0.11);
  g.add(new THREE.Mesh(frameGeo, darkStone));

  const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.36, 3.52)), steleFaceMat);
  face.position.set(0, 3.55, 0.155);
  g.add(face);

  // 两侧车削大理石束柱与哥特小尖塔（Pinnacles + 雕花石瓮）
  const colProfile = [
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.22),
    new THREE.Vector2(0.19, 0.36),
    new THREE.Vector2(0.17, 3.72),
    new THREE.Vector2(0.24, 3.92),
    new THREE.Vector2(0.26, 4.08),
  ];
  const sideColGeo = tracker.geo(new THREE.LatheGeometry(colProfile, 12));
  [-1.56, 1.56].forEach((px) => {
    const col = new THREE.Mesh(sideColGeo, paleMarble);
    col.position.set(px, 1.66, -0.10);
    col.castShadow = true;
    const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.23, 1.05, 8)), paleMarble);
    spire.position.set(px, 6.26, -0.10);
    const finUrn = new THREE.Mesh(urnGeo, darkStone);
    finUrn.position.set(px, 6.72, -0.10);
    finUrn.scale.setScalar(0.38);
    g.add(col, spire, finUrn);
  });

  // 顶部倒角三叶哥特石十字尖饰与尖拱芯立体维斯特利亚家族盾徽浮雕
  const monumentShield = buildVesteriaShieldRelief(THREE, tracker, darkStone, paleMarble, 1.32);
  monumentShield.position.set(0, 6.08, 0.21);
  g.add(monumentShield);

  const apexCross = buildBeveledGothicCross(THREE, tracker, paleMarble, { height: 0.96, armSpan: 0.62, thickness: 0.125 });
  apexCross.position.set(0, 6.80, -0.22);
  g.add(apexCross);

  // 主墓碑三级石阶前缘右侧：常驻多层立体白玫瑰与霜雪百合献花花束（稳落台阶面 y=0.242，零悬空带接触影）
  const mainOfferingBouquet = buildSculptedWhiteFlowerBouquet(THREE, tracker, { scale: 1.28, withShadow: true });
  mainOfferingBouquet.position.set(1.18, 0.242, 1.24);
  mainOfferingBouquet.rotation.y = -0.32;
  g.add(mainOfferingBouquet);

  // 立体哥特哀悼天使雕像（立于主碑前上方基座，垂首合十、双翼舒展）
  const angel = new THREE.Group();
  angel.position.set(0, 1.72, 0.42);
  g.add(angel);

  // 垂褶长袍（车削曲线衣褶轮廓）与胸肩
  const robeProfile = [
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.48, 0.28),
    new THREE.Vector2(0.36, 0.85),
    new THREE.Vector2(0.26, 1.48),
    new THREE.Vector2(0.28, 1.78),
    new THREE.Vector2(0.22, 2.22),
  ];
  const robe = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(robeProfile, 14)), paleMarble);
  robe.castShadow = true;
  const hood = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.25, 14, 12)), paleMarble);
  hood.position.set(0, 2.48, 0.04);
  hood.rotation.x = 0.28; // 哀悼垂首姿态
  const halo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.030, 8, 24)), darkStone);
  halo.position.set(0, 2.62, -0.12);
  halo.rotation.x = 0.18;
  angel.add(robe, hood, halo);

  // 胸前合十祷告双臂
  [-1, 1].forEach((side) => {
    const upper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.085, 0.54, 8)), paleMarble);
    upper.position.set(side * 0.26, 1.92, 0.16);
    upper.rotation.set(0.75, 0, side * 0.36);
    const forearm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.07, 0.42, 8)), paleMarble);
    forearm.position.set(side * 0.1, 1.84, 0.36);
    forearm.rotation.set(-0.35, 0, -side * 0.58);
    angel.add(upper, forearm);
  });

  // 左右对称展开的 7 羽片雕刻石质哥特大羽翼（倒角弧形羽片）
  [-1, 1].forEach((side) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.22, 2.18, -0.12);
    for (let f = 0; f < 7; f++) {
      const len = 1.88 - f * 0.18;
      const w = 0.24 - f * 0.018;
      const feather = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, len, w, 0.09, 0.025), paleMarble);
      const a = 0.58 - f * 0.21;
      feather.position.set(side * (0.35 + len * 0.42), 0.38 - f * 0.23, -0.06 - f * 0.03);
      feather.rotation.set(0.08, -side * (0.24 + f * 0.03), side * a);
      feather.castShadow = true;
      wing.add(feather);
    }
    angel.add(wing);
  });

  return { group: g, angel };
}

/** 构建寒鸦 3D 弯折仿生羽翼几何（实心倒角飞羽轮廓 + 翼展弓拱弧度，告别平片纸翅） */
function createCurvedCrowWingGeo(THREE, tracker, side = 1) {
  const s = side >= 0 ? 1 : -1;
  const sh = new THREE.Shape();
  // 在 XY 平面绘制肩部(0,0)至翼尖(s*0.48, -0.05)的飞羽展形轮廓（随后旋平至 XZ 平面）
  sh.moveTo(0, 0.085);
  sh.quadraticCurveTo(s * 0.16, 0.115, s * 0.34, 0.075);
  sh.quadraticCurveTo(s * 0.45, 0.042, s * 0.48, -0.012);
  // 3 道飞羽尾缘锯齿弧切
  sh.lineTo(s * 0.41, -0.058);
  sh.lineTo(s * 0.37, -0.036);
  sh.lineTo(s * 0.31, -0.095);
  sh.lineTo(s * 0.25, -0.068);
  sh.lineTo(s * 0.18, -0.112);
  sh.quadraticCurveTo(s * 0.08, -0.102, 0, -0.082);
  sh.closePath();

  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
    curveSegments: 6,
  });
  geo.translate(0, 0, -0.008);
  geo.rotateX(-Math.PI * 0.5);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const t = Math.min(1, Math.abs(px) / 0.48);
    // 翼中上拱 + 翼尖轻垂 + 前缘微拱，呈现立体飞羽曲率
    const camber = Math.sin(t * Math.PI) * 0.044 - t * t * 0.030;
    const chordArch = Math.max(0, 1 - Math.abs(pz) / 0.115) * 0.012 * (1 - t * 0.5);
    pos.setY(i, py + camber + chordArch);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 构建自然卷曲 3D 立体秋叶几何（锯齿叶廓 + S 形翘边弯折 + 枯红褐渐变顶点色，告别纯色矩形纸片） */
function createCurledAutumnLeafGeo(THREE, tracker, len = 0.20, wid = 0.13) {
  const segU = 6;
  const segV = 4;
  const positions = [];
  const colors = [];
  const indices = [];
  const cStem = new THREE.Color(0x52221c);
  const cMid = new THREE.Color(0x7c3425);
  const cTip = new THREE.Color(0xa6542b);
  const tmpC = new THREE.Color();

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU; // 0 (叶柄) -> 1 (叶尖)
    const x = (u - 0.5) * len;
    const lobe = 1.0 + 0.14 * Math.sin(u * Math.PI * 5.0);
    const halfW = Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.72) * (wid * 0.5) * lobe;
    const spineY = Math.sin(u * Math.PI * 1.35) * 0.015 + u * u * 0.010;
    for (let iv = 0; iv <= segV; iv++) {
      const v = (iv / segV) * 2 - 1; // -1..+1
      const z = v * halfW;
      const edgeCurl = Math.pow(Math.abs(v), 1.6) * (0.024 + 0.010 * Math.sin(u * Math.PI));
      const y = spineY + edgeCurl;
      positions.push(x, y, z);

      tmpC.copy(cStem).lerp(cMid, Math.min(1, u * 1.4)).lerp(cTip, Math.max(0, (u - 0.45) * 1.5) * (0.55 + 0.45 * Math.abs(v)));
      colors.push(tmpC.r, tmpC.g, tmpC.b);
    }
  }
  const stride = segV + 1;
  for (let iu = 0; iu < segU; iu++) {
    for (let iv = 0; iv < segV; iv++) {
      const a = iu * stride + iv;
      const b = (iu + 1) * stride + iv;
      const c = (iu + 1) * stride + (iv + 1);
      const d = iu * stride + (iv + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 构建可振翅惊飞并回巢的立体 3D 寒鸦 */
function buildCrowActor(THREE, tracker, { perchX, perchY, perchZ, phase = 0 }) {
  const g = new THREE.Group();
  g.position.set(perchX, perchY, perchZ);

  const blackMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0d111a, roughness: 0.55, metalness: 0.25 }));
  const wingMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x161c2b, roughness: 0.58, metalness: 0.18 }));
  const eyeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: phase % 2 === 0 ? 0xf87171 : 0xe2e8f0 }));

  const body = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 8, 8)), blackMat);
  body.scale.set(0.9, 0.85, 1.55);
  body.position.y = 0.14;
  const tail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.28, 4)), blackMat);
  tail.rotation.x = -Math.PI * 0.62;
  tail.position.set(0, 0.12, -0.26);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.28, 0.16);
  const head = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 8, 8)), blackMat);
  const beak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, 0.16, 5)), blackMat);
  beak.rotation.x = Math.PI * 0.5;
  beak.position.set(0, -0.01, 0.13);
  const eyeL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 6, 6)), eyeMat);
  eyeL.position.set(-0.065, 0.025, 0.055);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.065;
  headGroup.add(head, beak, eyeL, eyeR);

  const wingGeoR = createCurvedCrowWingGeo(THREE, tracker, 1);
  const wingR = new THREE.Mesh(wingGeoR, wingMat);
  wingR.position.set(0.06, 0.18, 0.02);
  const wingGeoL = createCurvedCrowWingGeo(THREE, tracker, -1);
  const wingL = new THREE.Mesh(wingGeoL, wingMat);
  wingL.position.set(-0.06, 0.18, 0.02);

  g.add(body, tail, headGroup, wingL, wingR);

  return {
    group: g,
    headGroup,
    wingL,
    wingR,
    perch: new THREE.Vector3(perchX, perchY, perchZ),
    phase,
    flightT: -1, // >=0 表示被静止日蚀惊起盘旋
    orbitRadius: 2.8 + (phase % 3) * 1.15,
    orbitHeight: 3.6 + (phase % 4) * 0.85,
  };
}

/** 确定性伪随机生成器（专供古柳板根雕塑与方案 A 弧壳采样使用，零帧漂移） */
function makeWillowRng(seed) {
  let s = ((Math.floor(Number(seed) || 1) * 2654435761) >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 轻量 3D 确定性值噪声（专供古柳内部体积暗影核雕塑起伏） */
function willowNoise3D(x, y, z, seed = 131) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = x - xi;
  const yf = y - yi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const w = zf * zf * (3 - 2 * zf);
  const h3 = (ix, iy, iz) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(iz, 1442695041) ^ Math.imul(seed, 1597334677);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const n00 = lerp(h3(xi, yi, zi), h3(xi + 1, yi, zi), u);
  const n10 = lerp(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u);
  const n01 = lerp(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u);
  const n11 = lerp(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u);
  return lerp(lerp(n00, n10, v), lerp(n01, n11, v), w);
}

/** 安全合并索引 BufferGeometry（支持 aGeoNormal / aLeafMeta 自定义属性，合并后立即释放中间几何防泄漏） */
function mergeWillowGeos(THREE, parts, extraAttrDefs = []) {
  let totalVerts = 0;
  let totalIdx = 0;
  for (let p = 0; p < parts.length; p++) {
    const g = parts[p];
    const pos = g && g.attributes && g.attributes.position;
    if (!pos) continue;
    totalVerts += pos.count;
    totalIdx += g.index ? g.index.count : pos.count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = new Float32Array(totalVerts * 3);
  const extras = extraAttrDefs.map((def) => ({
    name: def.name,
    itemSize: def.itemSize,
    defaultVal: def.defaultVal,
    arr: new Float32Array(totalVerts * def.itemSize),
  }));
  const indices = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);

  let vOff = 0;
  let iOff = 0;
  for (let p = 0; p < parts.length; p++) {
    const g = parts[p];
    const pos = g && g.attributes && g.attributes.position;
    if (!pos) continue;
    const nrm = g.attributes.normal;
    const uv = g.attributes.uv;
    const col = g.attributes.color;
    const cnt = pos.count;

    for (let i = 0; i < cnt; i++) {
      const vi = vOff + i;
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      positions[vi * 3] = Number.isFinite(px) ? px : 0;
      positions[vi * 3 + 1] = Number.isFinite(py) ? py : 0;
      positions[vi * 3 + 2] = Number.isFinite(pz) ? pz : 0;

      if (nrm) {
        const nx = nrm.getX(i);
        const ny = nrm.getY(i);
        const nz = nrm.getZ(i);
        normals[vi * 3] = Number.isFinite(nx) ? nx : 0;
        normals[vi * 3 + 1] = Number.isFinite(ny) ? ny : 1;
        normals[vi * 3 + 2] = Number.isFinite(nz) ? nz : 0;
      } else {
        normals[vi * 3 + 1] = 1;
      }
      if (uv) {
        const u0 = uv.getX(i);
        const v0 = uv.getY(i);
        uvs[vi * 2] = Number.isFinite(u0) ? u0 : 0;
        uvs[vi * 2 + 1] = Number.isFinite(v0) ? v0 : 0;
      }
      if (col) {
        colors[vi * 3] = Number.isFinite(col.getX(i)) ? col.getX(i) : 1;
        colors[vi * 3 + 1] = Number.isFinite(col.getY(i)) ? col.getY(i) : 1;
        colors[vi * 3 + 2] = Number.isFinite(col.getZ(i)) ? col.getZ(i) : 1;
      } else {
        colors[vi * 3] = 1;
        colors[vi * 3 + 1] = 1;
        colors[vi * 3 + 2] = 1;
      }
      for (let e = 0; e < extras.length; e++) {
        const ex = extras[e];
        const attr = g.attributes[ex.name];
        const base = vi * ex.itemSize;
        if (attr) {
          for (let k = 0; k < ex.itemSize; k++) {
            const val = attr.array[i * ex.itemSize + k];
            ex.arr[base + k] = Number.isFinite(val) ? val : ex.defaultVal[k];
          }
        } else {
          for (let k = 0; k < ex.itemSize; k++) ex.arr[base + k] = ex.defaultVal[k];
        }
      }
    }

    if (g.index) {
      const idxArr = g.index.array;
      for (let k = 0; k < idxArr.length; k++) indices[iOff++] = idxArr[k] + vOff;
    } else {
      for (let k = 0; k < cnt; k++) indices[iOff++] = vOff + k;
    }
    vOff += cnt;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  for (let e = 0; e < extras.length; e++) {
    out.setAttribute(extras[e].name, new THREE.BufferAttribute(extras[e].arr, extras[e].itemSize));
  }
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  return out;
}

/**
 * 解析古树暖灰栗/冷月古木树皮 PBR（优先 worldTex.barkFlutedCedar()，严格共享复用不克隆不入 tracker.tex，绝不黑炭）
 */
function resolveWillowBarkPbr(worldTex, texLib, walnutPbr) {
  const unwrap = (raw) => {
    if (!raw) return null;
    if (raw.isTexture) {
      return {
        map: raw,
        normalMap: raw.userData?.normalMap || worldTex?.normals?.bark || walnutPbr?.normalMap || null,
        roughnessMap: raw.userData?.roughnessMap || worldTex?.roughness?.bark || walnutPbr?.roughnessMap || null,
        bumpMap: raw.userData?.bumpMap || null,
      };
    }
    if (raw.map) {
      return {
        map: raw.map,
        normalMap: raw.normalMap || raw.map.userData?.normalMap || worldTex?.normals?.bark || walnutPbr?.normalMap || null,
        roughnessMap: raw.roughnessMap || raw.map.userData?.roughnessMap || worldTex?.roughness?.bark || walnutPbr?.roughnessMap || null,
        bumpMap: raw.bumpMap || raw.map.userData?.bumpMap || null,
      };
    }
    return null;
  };

  let suite = null;
  try { suite = unwrap(worldTex?.barkFlutedCedar?.()); } catch (_) { suite = null; }
  if (suite) return suite;
  try { suite = unwrap(worldTex?.bark?.('cedar')); } catch (_) { suite = null; }
  if (suite) return suite;
  try { suite = unwrap(worldTex?.bark?.('ancient')); } catch (_) { suite = null; }
  if (suite) return suite;
  if (texLib?.darkBark?.map) {
    return {
      map: texLib.darkBark.map,
      normalMap: texLib.darkBark.normalMap || walnutPbr?.normalMap || null,
      roughnessMap: texLib.darkBark.roughnessMap || walnutPbr?.roughnessMap || null,
      bumpMap: null,
    };
  }
  return {
    map: null,
    normalMap: walnutPbr?.normalMap || null,
    roughnessMap: walnutPbr?.roughnessMap || null,
    bumpMap: walnutPbr?.bumpMap || null,
  };
}

/**
 * 大厂一体雕塑连续谐波板根主干（Bishop 平行传输框架零翻转、底部密环采样 + 5 主板根锐脊宽谷连续张口，彻底零章鱼脚！）
 */
function buildSculptedButtressTrunkGeo(THREE, curve, {
  tubularSegs = 24,
  radialSegs = 22,
  rBase = 0.275,
  rTop = 0.135,
  buttressStrength = 0.92,
  rootValleyAngle = 0.0,
  twistDir = 1.0,
  seedPhase = 0.0,
  uvRepeatU = 1.6,
  uvRepeatV = 3.4,
  scale = 1.0,
} = {}) {
  const segT = Math.max(8, Math.floor(tubularSegs));
  const segR = Math.max(12, Math.floor(radialSegs));
  const ringVerts = segR + 1;
  const totalVerts = (segT + 1) * ringVerts + 1;

  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = new Float32Array(totalVerts * 3);
  const indices = [];

  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const lastP = new THREE.Vector3();
  const lastT = new THREE.Vector3(0, 1, 0);

  // 让一道宽阔凹根谷精准朝向指定避让方向（防止板根与近旁灵堂/方尖碑穿模）
  const rootPhase = Math.PI - 5.0 * rootValleyAngle;
  const TWO_PI = Math.PI * 2;

  for (let i = 0; i <= segT; i++) {
    // 非均匀环分布：在底部板根张口区加密环数，雕塑过渡极致顺滑
    const frac = i / segT;
    const t = Math.pow(frac, 1.36);
    curve.getPointAt(t, P);
    curve.getTangentAt(t, T);
    if (!Number.isFinite(T.x) || T.lengthSq() < 1e-8) T.set(0, 1, 0);
    else T.normalize();

    if (i === 0) {
      if (Math.abs(T.z) < 0.92) tmp.set(0, 0, -1);
      else tmp.set(1, 0, 0);
      N.crossVectors(tmp, T);
      if (N.lengthSq() < 1e-8) N.set(1, 0, 0);
      else N.normalize();
      B.crossVectors(T, N).normalize();
    } else {
      const dDot = N.dot(T);
      N.addScaledVector(T, -dDot);
      if (N.lengthSq() < 1e-8) {
        if (Math.abs(T.z) < 0.92) tmp.set(0, 0, -1);
        else tmp.set(1, 0, 0);
        N.crossVectors(tmp, T).normalize();
      } else {
        N.normalize();
      }
      B.crossVectors(T, N).normalize();
    }
    if (i === segT) {
      lastP.copy(P);
      lastT.copy(T);
    }

    const ratio = Math.max(0.05, rTop / Math.max(0.01, rBase));
    const coreR = rBase * Math.pow(ratio, Math.pow(t, 0.85));
    const gnarl = 1.0 + 0.042 * Math.sin(t * Math.PI * 3.0 + seedPhase);

    // 底部 42% 树干高度平滑延展连续谐波板根张口（C2 Hermite + 贴地张口展翼）
    const rootT = Math.max(0, 1.0 - t / 0.42);
    const flareEnv = rootT * rootT * (3.0 - 2.0 * rootT);
    const sweepEnv = Math.pow(rootT, 2.05);

    for (let j = 0; j <= segR; j++) {
      const u = j / segR;
      const theta = u * TWO_PI;
      // 非对称相位微扭，打破正五边形机械感
      const twistA = theta + t * 0.44 * twistDir;
      const aWarp = twistA
        + 0.16 * Math.sin(twistA * 2.0 + seedPhase * 1.13)
        + 0.08 * Math.cos(twistA * 3.0 - seedPhase * 0.77);

      // 5 主板根锐脊宽谷谐波 + 3 次级过渡根棱 + 纵槽树皮肌理
      const mainButtress = Math.pow(0.5 + 0.5 * Math.cos(aWarp * 5.0 + rootPhase), 2.15);
      const subButtress = Math.pow(0.5 + 0.5 * Math.cos(aWarp * 3.0 - rootPhase * 0.65 + 0.9), 1.8) * 0.30;
      const barkFurrow = 0.58 * Math.sin(theta * 7.0 + t * 2.8 * twistDir + seedPhase)
        + 0.42 * Math.cos(theta * 11.0 - t * 2.1 + seedPhase * 1.7);

      const rootMult = 1.0
        + buttressStrength * flareEnv * (0.14 + 0.68 * mainButtress + 0.22 * subButtress)
        + buttressStrength * sweepEnv * (0.28 * mainButtress);
      const furrowMult = 1.0 + 0.045 * barkFurrow * (1.0 - 0.45 * t);
      const rad = Math.max(0.012, coreR * gnarl * rootMult * furrowMult);

      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const ox = N.x * c + B.x * s;
      const oy = N.y * c + B.y * s;
      const oz = N.z * c + B.z * s;
      // 板根脊缘贴地顺滑下抓入土
      const groundClawY = -sweepEnv * mainButtress * 0.065 * scale;

      const vi = i * ringVerts + j;
      positions[vi * 3] = P.x + ox * rad;
      positions[vi * 3 + 1] = P.y + oy * rad + groundClawY;
      positions[vi * 3 + 2] = P.z + oz * rad;

      uvs[vi * 2] = u * uvRepeatU;
      uvs[vi * 2 + 1] = t * uvRepeatV;

      // 柔和顶点色 AO：板根凹谷冷青微荫（绝不死黑）+ 贴地薄苔自然过渡 + 脊面暖灰栗月光受光
      const valleyAO = 1.0 - flareEnv * (1.0 - mainButtress) * 0.22;
      const baseAO = 0.80 + 0.22 * Math.min(1.0, t / 0.34);
      const mossT = Math.pow(Math.max(0, 1.0 - t / 0.24), 1.6) * (0.45 + 0.55 * (1.0 - mainButtress));
      const ao = Math.max(0.64, Math.min(1.06, valleyAO * baseAO * (0.97 + 0.05 * barkFurrow)));
      colors[vi * 3] = ao * (1.0 - mossT * 0.14);
      colors[vi * 3 + 1] = ao * (0.98 + mossT * 0.04);
      colors[vi * 3 + 2] = ao * (0.96 + mossT * 0.06);
    }
  }

  // 右手外法线绕序 (a, d, b), (b, d, c)
  for (let i = 0; i < segT; i++) {
    for (let j = 0; j < segR; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  // 顶冠封口
  const tipIdx = (segT + 1) * ringVerts;
  const tipExt = Math.max(0.02, rTop * 0.75);
  positions[tipIdx * 3] = lastP.x + lastT.x * tipExt;
  positions[tipIdx * 3 + 1] = lastP.y + lastT.y * tipExt;
  positions[tipIdx * 3 + 2] = lastP.z + lastT.z * tipExt;
  uvs[tipIdx * 2] = 0.5 * uvRepeatU;
  uvs[tipIdx * 2 + 1] = uvRepeatV + 0.08;
  colors[tipIdx * 3] = 0.96;
  colors[tipIdx * 3 + 1] = 0.96;
  colors[tipIdx * 3 + 2] = 0.98;
  const lastRing = segT * ringVerts;
  for (let j = 0; j < segR; j++) {
    indices.push(lastRing + j, lastRing + j + 1, tipIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 带枝领节瘤（Branch Collar）的弯曲有机枝干管体（Bishop 平行传输框架，与一体主干无缝融合） */
function buildCollaredBranchGeo(THREE, curve, {
  tubularSegs = 10,
  radialSegs = 7,
  rStart = 0.11,
  rEnd = 0.024,
  collarFlare = 0.34,
  seedPhase = 0.0,
  uvRepeatU = 1.1,
  uvRepeatV = 2.0,
} = {}) {
  const segT = Math.max(4, Math.floor(tubularSegs));
  const segR = Math.max(5, Math.floor(radialSegs));
  const ringVerts = segR + 1;
  const totalVerts = (segT + 1) * ringVerts + 1;

  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = new Float32Array(totalVerts * 3);
  const indices = [];

  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const lastP = new THREE.Vector3();
  const lastT = new THREE.Vector3(0, 1, 0);
  const TWO_PI = Math.PI * 2;

  for (let i = 0; i <= segT; i++) {
    const t = i / segT;
    curve.getPointAt(t, P);
    curve.getTangentAt(t, T);
    if (!Number.isFinite(T.x) || T.lengthSq() < 1e-8) T.set(0, 1, 0);
    else T.normalize();

    if (i === 0) {
      if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
      else tmp.set(1, 0, 0);
      N.crossVectors(tmp, T);
      if (N.lengthSq() < 1e-8) N.set(1, 0, 0);
      else N.normalize();
      B.crossVectors(T, N).normalize();
    } else {
      N.addScaledVector(T, -N.dot(T));
      if (N.lengthSq() < 1e-8) {
        if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
        else tmp.set(1, 0, 0);
        N.crossVectors(tmp, T).normalize();
      } else {
        N.normalize();
      }
      B.crossVectors(T, N).normalize();
    }
    if (i === segT) {
      lastP.copy(P);
      lastT.copy(T);
    }

    let rad = rStart + (rEnd - rStart) * Math.pow(t, 0.82);
    if (collarFlare > 0 && t < 0.24) {
      const ct = 1.0 - t / 0.24;
      rad *= 1.0 + collarFlare * ct * ct * (3.0 - 2.0 * ct);
    }
    rad = Math.max(0.006, rad);
    const baseAO = 0.82 + 0.18 * Math.min(1.0, t / 0.42);

    for (let j = 0; j <= segR; j++) {
      const u = j / segR;
      const theta = u * TWO_PI + t * 0.45;
      const rLocal = rad * (1.0 + 0.032 * Math.sin(theta * 5.0 + seedPhase));
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const ox = N.x * c + B.x * s;
      const oy = N.y * c + B.y * s;
      const oz = N.z * c + B.z * s;

      const vi = i * ringVerts + j;
      positions[vi * 3] = P.x + ox * rLocal;
      positions[vi * 3 + 1] = P.y + oy * rLocal;
      positions[vi * 3 + 2] = P.z + oz * rLocal;
      uvs[vi * 2] = u * uvRepeatU;
      uvs[vi * 2 + 1] = t * uvRepeatV;
      const downAO = 1.0 - Math.max(0, -oy) * 0.14;
      const ao = Math.max(0.68, Math.min(1.04, baseAO * downAO));
      colors[vi * 3] = ao * 0.97;
      colors[vi * 3 + 1] = ao * 0.98;
      colors[vi * 3 + 2] = ao * 1.01;
    }
  }

  for (let i = 0; i < segT; i++) {
    for (let j = 0; j < segR; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const tipIdx = (segT + 1) * ringVerts;
  positions[tipIdx * 3] = lastP.x + lastT.x * Math.max(0.012, rEnd * 0.9);
  positions[tipIdx * 3 + 1] = lastP.y + lastT.y * Math.max(0.012, rEnd * 0.9);
  positions[tipIdx * 3 + 2] = lastP.z + lastT.z * Math.max(0.012, rEnd * 0.9);
  uvs[tipIdx * 2] = 0.5 * uvRepeatU;
  uvs[tipIdx * 2 + 1] = uvRepeatV;
  colors[tipIdx * 3] = 0.98;
  colors[tipIdx * 3 + 1] = 0.99;
  colors[tipIdx * 3 + 2] = 1.01;
  const lastRing = segT * ringVerts;
  for (let j = 0; j < segR; j++) {
    indices.push(lastRing + j, lastRing + j + 1, tipIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 方案 A 弯曲 3×2 叶壳几何体（支持树冠拱壳与柳帘 S 弧垂帘双形态，彻底杜绝平直纸片卡！）
 * 携带 aGeoNormal（真实解析壳面法线供 IGN 掠射消隐）与 aLeafMeta（x=风颤/摆尾权重, y=外缘透光权重, z=随机相位）
 */
function buildPlanAWillowShellQuad(THREE, {
  width = 0.95,
  height = 1.65,
  archU = 0.26,
  archV = 0.18,
  drapeMode = false,
  drapeBow = 0.14,
  is2x2Atlas = true,
  tileIdx = 0,
  flipU = false,
  phase = 0.0,
  outerMask = 0.78,
  flutterWeight = 1.0,
  tintColor = [1, 1, 1],
} = {}) {
  const segU = 3;
  const segV = 2;
  const cols = segU + 1;
  const rows = segV + 1;
  const vCount = cols * rows;

  const pos = new Float32Array(vCount * 3);
  const geoNorm = new Float32Array(vCount * 3);
  const uv = new Float32Array(vCount * 2);
  const color = new Float32Array(vCount * 3);
  const meta = new Float32Array(vCount * 3);
  const idx = [];

  let uMin = 0.015;
  let uMax = 0.985;
  let vMin = 0.015;
  let vMax = 0.985;
  if (is2x2Atlas) {
    const tx = tileIdx & 1;
    const ty = (tileIdx >> 1) & 1;
    const pad = 0.015; // 严防 mipmap 跨格渗色
    uMin = tx * 0.5 + pad;
    uMax = (tx + 1) * 0.5 - pad;
    vMin = ty * 0.5 + pad;
    vMax = (ty + 1) * 0.5 - pad;
  }

  for (let iv = 0; iv < rows; iv++) {
    const fv = iv / segV; // 0 (底梢) -> 1 (顶锚)
    const sv = (fv - 0.5) * 2.0; // -1..+1
    for (let iu = 0; iu < cols; iu++) {
      const fu = iu / segU;
      const su = (fu - 0.5) * 2.0; // -1..+1

      const x = su * width * 0.5;
      // 垂帘模式顶部 (fv=1) 锚定于枝臂，向下延展；冠穹模式居中拱弯
      const y = drapeMode ? ((fv - 0.88) * height) : (sv * height * 0.5);

      let z;
      let dzdx;
      let dzdy;
      if (drapeMode) {
        const drop = 1.0 - fv; // 0 (顶枝锚点) -> 1 (下垂梢端)
        // 横向柱面拱包 + 纵向柳帘优雅 S 形外拱垂落
        const uArch = (1.0 - su * su) * archU * width * 0.5 - archU * width * 0.16;
        const vWave = Math.sin(drop * Math.PI) * drapeBow * height - drop * drop * drapeBow * 0.34 * height;
        z = uArch + vWave;
        dzdx = -2.0 * su * archU;
        const dWaveDdrop = Math.cos(drop * Math.PI) * Math.PI * drapeBow - 2.0 * drop * drapeBow * 0.34;
        dzdy = -dWaveDdrop;
      } else {
        z = (1.0 - su * su) * archU * width * 0.5 + (1.0 - sv * sv) * archV * height * 0.5
          - (archU * width + archV * height) * 0.25;
        dzdx = -2.0 * su * archU;
        dzdy = -2.0 * sv * archV;
      }

      let nx = -dzdx;
      let ny = -dzdy;
      let nz = 1.0;
      const nLen = Math.hypot(nx, ny, nz) || 1.0;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;

      const vi = iv * cols + iu;
      pos[vi * 3] = x;
      pos[vi * 3 + 1] = y;
      pos[vi * 3 + 2] = z;

      geoNorm[vi * 3] = nx;
      geoNorm[vi * 3 + 1] = ny;
      geoNorm[vi * 3 + 2] = nz;

      uv[vi * 2] = flipU ? (uMax + (uMin - uMax) * fu) : (uMin + (uMax - uMin) * fu);
      uv[vi * 2 + 1] = vMin + (vMax - vMin) * fv;

      // 顶冠受月光微亮、垂帘梢端通透柔亮
      const vShade = drapeMode ? (0.86 + 0.18 * fv) : (0.93 + 0.12 * fv);
      color[vi * 3] = tintColor[0] * vShade;
      color[vi * 3 + 1] = tintColor[1] * vShade;
      color[vi * 3 + 2] = tintColor[2] * vShade;

      if (drapeMode) {
        const dropW = 1.0 - fv; // 顶部枝挂处稳固，下垂帘梢随夜风摇曳
        meta[vi * 3] = flutterWeight * (0.18 + 0.92 * dropW * dropW);
        meta[vi * 3 + 1] = Math.min(1.0, outerMask * (0.68 + 0.32 * dropW));
      } else {
        const rimEdge = Math.min(1.0, Math.hypot(su, sv) * 0.72);
        meta[vi * 3] = flutterWeight * (0.35 + 0.65 * rimEdge);
        meta[vi * 3 + 1] = Math.min(1.0, outerMask * (0.75 + 0.25 * rimEdge));
      }
      meta[vi * 3 + 2] = phase;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(geoNorm.slice(), 3));
  geo.setAttribute('aGeoNormal', new THREE.BufferAttribute(geoNorm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geo.setAttribute('aLeafMeta', new THREE.BufferAttribute(meta, 3));
  geo.setIndex(idx);
  return geo;
}

/**
 * 构建墓园古柳方案 A 全套同步风场材质（树干 PBR + 缩进暗影体积核 + 3×2 垂帘叶壳 IGN 掠射消隐与真实月光透射 SSS）
 */
function createPlanAWillowMaterials(THREE, tracker, {
  barkPbr,
  atlasTex,
  treeHeight,
  treePhase,
}) {
  const sharedUniforms = {
    uWillowTime: { value: 0.0 },
    uWillowWind: { value: 0.30 },
    uWillowSunDir: { value: new THREE.Vector3(0.32, 0.78, -0.52).normalize() },
    uWillowSunColor: { value: new THREE.Color(0xc8dcf8) },
    uWillowSun: { value: 0.25 },
    uWillowDusk: { value: 0.15 },
    uWillowNight: { value: 0.85 },
    uWillowHeight: { value: Math.max(2.0, treeHeight) },
    uWillowPhase: { value: treePhase },
  };

  // 主干与树冠 100% 同源同步的低频风弯 GLSL 函数
  const GLSL_WILLOW_WIND = /* glsl */ `
    uniform float uWillowTime;
    uniform float uWillowWind;
    uniform float uWillowHeight;
    uniform float uWillowPhase;

    vec3 w3dWillowTrunkWind(vec3 lp) {
      float hNorm = clamp(lp.y / max(1.0, uWillowHeight), 0.0, 1.25);
      float bend = hNorm * hNorm;
      float wStr = clamp(uWillowWind, 0.0, 2.2);
      float tMain = uWillowTime * (1.05 + wStr * 0.45) + uWillowPhase;
      float gust = sin(tMain) * 0.72 + sin(tMain * 2.13 + 0.9) * 0.28;
      float amp = (0.048 + 0.145 * wStr) * bend;
      vec2 dir = vec2(0.84, 0.54);
      vec2 perp = vec2(-0.54, 0.84);
      float sway = cos(tMain * 0.86 + lp.x * 0.25) * 0.26 * amp;
      return vec3(
        dir.x * gust * amp + perp.x * sway,
        -0.06 * abs(gust) * amp,
        dir.y * gust * amp + perp.y * sway
      );
    }
  `;

  // 1. 暖灰栗/冷月古木树皮 PBR 材质（绝不黑炭）
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: barkPbr && barkPbr.map ? 0xc4bab2 : 0x8e837a,
    map: barkPbr?.map || null,
    normalMap: barkPbr?.normalMap || null,
    normalScale: new THREE.Vector2(0.92, 0.92),
    bumpMap: !barkPbr?.normalMap ? (barkPbr?.bumpMap || null) : null,
    bumpScale: 0.028,
    roughnessMap: barkPbr?.roughnessMap || null,
    vertexColors: true,
    roughness: 0.90,
    metalness: 0.02,
  }));
  barkMat.customProgramCacheKey = () => 'gm_willow_planA_bark_v1';
  barkMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWillowTime = sharedUniforms.uWillowTime;
    shader.uniforms.uWillowWind = sharedUniforms.uWillowWind;
    shader.uniforms.uWillowHeight = sharedUniforms.uWillowHeight;
    shader.uniforms.uWillowPhase = sharedUniforms.uWillowPhase;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL_WILLOW_WIND}`)
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_BATCHING
          mvPosition = batchingMatrix * mvPosition;
        #endif
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition.xyz += w3dWillowTrunkWind( mvPosition.xyz );
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
        `
      );
  };

  const barkDepthMat = tracker.mat(new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
  }));
  barkDepthMat.customProgramCacheKey = () => 'gm_willow_planA_bark_depth_v1';
  barkDepthMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWillowTime = sharedUniforms.uWillowTime;
    shader.uniforms.uWillowWind = sharedUniforms.uWillowWind;
    shader.uniforms.uWillowHeight = sharedUniforms.uWillowHeight;
    shader.uniforms.uWillowPhase = sharedUniforms.uWillowPhase;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL_WILLOW_WIND}`)
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_BATCHING
          mvPosition = batchingMatrix * mvPosition;
        #endif
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition.xyz += w3dWillowTrunkWind( mvPosition.xyz );
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
        `
      );
  };

  // 2. 缩进内部暗影体积核材质（冷月青黛柔影，与主干 100% 同步风弯，绝不死黑）
  const coreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c6e80,
    emissive: new THREE.Color(0x16293a),
    emissiveIntensity: 0.18,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
  }));
  coreMat.customProgramCacheKey = () => 'gm_willow_planA_core_v1';
  coreMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWillowTime = sharedUniforms.uWillowTime;
    shader.uniforms.uWillowWind = sharedUniforms.uWillowWind;
    shader.uniforms.uWillowHeight = sharedUniforms.uWillowHeight;
    shader.uniforms.uWillowPhase = sharedUniforms.uWillowPhase;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL_WILLOW_WIND}`)
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_BATCHING
          mvPosition = batchingMatrix * mvPosition;
        #endif
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition.xyz += w3dWillowTrunkWind( mvPosition.xyz );
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
        `
      );
  };

  // 3. 方案 A 3×2 垂帘叶壳主材质（球面法线 + 优化 alphaTest 抗锯齿平滑边 + 冷银月光透射 SSS）
  const shellMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: atlasTex || null,
    color: 0xffffff,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.76,
    metalness: 0.0,
    alphaTest: 0.36,
  }));
  shellMat.customProgramCacheKey = () => 'gm_willow_planA_shell_v2';
  shellMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWillowTime = sharedUniforms.uWillowTime;
    shader.uniforms.uWillowWind = sharedUniforms.uWillowWind;
    shader.uniforms.uWillowSunDir = sharedUniforms.uWillowSunDir;
    shader.uniforms.uWillowSunColor = sharedUniforms.uWillowSunColor;
    shader.uniforms.uWillowSun = sharedUniforms.uWillowSun;
    shader.uniforms.uWillowDusk = sharedUniforms.uWillowDusk;
    shader.uniforms.uWillowNight = sharedUniforms.uWillowNight;
    shader.uniforms.uWillowHeight = sharedUniforms.uWillowHeight;
    shader.uniforms.uWillowPhase = sharedUniforms.uWillowPhase;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        attribute vec3 aGeoNormal;
        attribute vec3 aLeafMeta;
        varying float vWillowGrazing;
        varying float vWillowOuter;
        varying vec3 vWillowWorldPos;
        varying vec3 vWillowWorldNormal;
        ${GLSL_WILLOW_WIND}
        `
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_BATCHING
          mvPosition = batchingMatrix * mvPosition;
        #endif
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        // 1. 与一体雕塑树干 100% 同步主风弯
        mvPosition.xyz += w3dWillowTrunkWind( mvPosition.xyz );
        // 2. 垂柳帘梢钟摆轻摇 + 叶缘高频微颤
        float wStrL = clamp(uWillowWind, 0.0, 2.2);
        float swayT = uWillowTime * (1.85 + wStrL * 0.85) + aLeafMeta.z * 6.28318 + dot(mvPosition.xz, vec2(0.82, 0.71));
        float pendAmp = aLeafMeta.x * (0.042 + 0.095 * wStrL);
        mvPosition.x += (sin(swayT) * 0.72 + cos(swayT * 1.67 + 0.8) * 0.28) * pendAmp;
        mvPosition.z += (cos(swayT * 0.92 + 0.4) * 0.65 - sin(swayT * 1.48) * 0.35) * pendAmp * 0.82;
        mvPosition.xyz += normalize(aGeoNormal + vec3(0.0001)) * (sin(swayT * 1.9) * pendAmp * 0.24);

        vec4 wWillowWPos = modelMatrix * mvPosition;
        vWillowWorldPos = wWillowWPos.xyz;
        vWillowWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        vWillowOuter = aLeafMeta.y;

        mvPosition = modelViewMatrix * mvPosition;
        // 真实壳面几何法线驱动平滑掠射角检测（消灭 1px 侧切刀片边）
        vec3 wGeoNView = normalize(normalMatrix * aGeoNormal);
        vec3 wVDirView = normalize(-mvPosition.xyz);
        vWillowGrazing = smoothstep(0.08, 0.36, abs(dot(wGeoNView, wVDirView)));

        gl_Position = projectionMatrix * mvPosition;
        `
      )
      .replace(
        '#include <worldpos_vertex>',
        /* glsl */ `
        #if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
          vec4 worldPosition = wWillowWPos;
        #endif
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying float vWillowGrazing;
        varying float vWillowOuter;
        varying vec3 vWillowWorldPos;
        varying vec3 vWillowWorldNormal;
        uniform vec3 uWillowSunDir;
        uniform vec3 uWillowSunColor;
        uniform float uWillowSun;
        uniform float uWillowDusk;
        uniform float uWillowNight;
        `
      )
      .replace(
        '#include <alphatest_fragment>',
        /* glsl */ `
        // 方案 A 优化：收窄 IGN 屏幕抖动区间 + 稳定 alphaTest 边界，消除高对比暗边锯齿噪点
        float wIgn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float wAlpha = diffuseColor.a * mix(0.32, 1.0, vWillowGrazing);
        float wCut = mix(0.34, 0.44, wIgn);
        if (wAlpha < wCut) discard;
        diffuseColor.a = 1.0;

        // 墓园清冷月光秋柳调色：柔和收束嫩春绿，转译为银雾青灰秋柳质感（略提冷银通透度告别死黑剪影）
        float wLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        vec3 moonAutumnTone = vec3(max(wLum, 0.18)) * vec3(0.84, 0.96, 1.12);
        diffuseColor.rgb = mix(diffuseColor.rgb, moonAutumnTone, clamp(0.36 + 0.22 * uWillowNight, 0.32, 0.58));
        `
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `
        #include <normal_fragment_maps>
        // 双面强制保持转移球面外法线，彻底消除背面法线反转产生的黑缝
        #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
          vec3 wSphN = normalize(vNormal);
          normal = wSphN;
          nonPerturbedNormal = wSphN;
        #endif
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        #include <emissivemap_fragment>
        {
          vec3 wn = normalize(vWillowWorldNormal);
          vec3 lightDir = normalize(uWillowSunDir);
          vec3 viewW = normalize(cameraPosition - vWillowWorldPos);

          // 真实动态光源方向 Wrap Diffuse（抬升冷夜阴面透气层次，柔和冷银月光受光绝不死黑）
          float ndl = dot(wn, lightDir);
          float wrapDiff = clamp((ndl + 0.58) / 1.58, 0.0, 1.0);
          vec3 moonCol = vec3(0.78, 0.90, 1.0);
          vec3 activeCol = mix(uWillowSunColor, moonCol, clamp(uWillowNight * 0.80, 0.0, 0.88));
          vec3 wrapShadow = mix(vec3(0.24, 0.38, 0.48), vec3(0.30, 0.44, 0.56), uWillowNight);
          vec3 wrapLift = mix(wrapShadow, activeCol * 0.86, wrapDiff) * (0.14 + 0.14 * uWillowSun + 0.14 * uWillowNight);
          float shadowFill = (1.0 - wrapDiff) * (0.14 + 0.12 * uWillowNight);

          // 真实逆光次表面光透射 SSS + 柔和冷银月光轮廓边（严控上限防过曝烧白）
          float backDot = clamp(dot(-viewW, lightDir), 0.0, 1.0);
          float forwardSss = pow(backDot, 2.6) * (0.42 + 0.58 * vWillowOuter);
          float rimSss = pow(1.0 - clamp(abs(dot(wn, viewW)), 0.0, 1.0), 2.0) * smoothstep(-0.45, 0.85, wn.y) * 0.46;
          float lightGate = clamp(0.38 + 0.62 * uWillowSun + 0.48 * uWillowDusk + 0.64 * uWillowNight, 0.34, 1.08);
          vec3 sssTint = mix(vec3(0.72, 0.90, 0.98), vec3(0.86, 0.80, 0.96), clamp(uWillowDusk * 0.55, 0.0, 0.6));
          sssTint = mix(sssTint, vec3(0.80, 0.92, 1.0), clamp(uWillowNight * 0.72, 0.0, 0.78));
          vec3 sssGlow = diffuseColor.rgb * sssTint * (forwardSss * 0.82 + rimSss) * 0.56 * lightGate;

          totalEmissiveRadiance += clamp(diffuseColor.rgb * (wrapLift + shadowFill * wrapShadow * 0.68) + sssGlow, vec3(0.0), vec3(0.54));
        }
        `
      );
  };

  // 同步风弯垂柳深度阴影材质
  const shellDepthMat = tracker.mat(new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: atlasTex || null,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  }));
  shellDepthMat.customProgramCacheKey = () => 'gm_willow_planA_shell_depth_v1';
  shellDepthMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWillowTime = sharedUniforms.uWillowTime;
    shader.uniforms.uWillowWind = sharedUniforms.uWillowWind;
    shader.uniforms.uWillowHeight = sharedUniforms.uWillowHeight;
    shader.uniforms.uWillowPhase = sharedUniforms.uWillowPhase;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 aGeoNormal;\nattribute vec3 aLeafMeta;\n${GLSL_WILLOW_WIND}`)
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_BATCHING
          mvPosition = batchingMatrix * mvPosition;
        #endif
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition.xyz += w3dWillowTrunkWind( mvPosition.xyz );
        float wStrL = clamp(uWillowWind, 0.0, 2.2);
        float swayT = uWillowTime * (1.85 + wStrL * 0.85) + aLeafMeta.z * 6.28318 + dot(mvPosition.xz, vec2(0.82, 0.71));
        float pendAmp = aLeafMeta.x * (0.042 + 0.095 * wStrL);
        mvPosition.x += (sin(swayT) * 0.72 + cos(swayT * 1.67 + 0.8) * 0.28) * pendAmp;
        mvPosition.z += (cos(swayT * 0.92 + 0.4) * 0.65 - sin(swayT * 1.48) * 0.35) * pendAmp * 0.82;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
        `
      );
  };

  return { sharedUniforms, barkMat, barkDepthMat, coreMat, shellMat, shellDepthMat };
}

/**
 * 构建墓园清冷月光秋柳（大厂一体雕塑连续谐波板根 + 枝领多级拱垂枝干 + 方案 A 弯曲 3×2 垂帘叶壳）
 * - 彻底零硬插章鱼脚管状根、零黑炭树皮、零平直纸片卡、零与周边墓殿/方尖碑/水渠穿模
 * - 使用 worldTex?.barkFlutedCedar?.() 暖灰栗冷月古木与 worldTex?.foliageAtlas?.('willow') 2×2 无枝垂柳图集
 */
function buildWeepingWillow(THREE, tracker, H, worldTex, pbr, {
  x,
  z,
  scale = 1.0,
  seed = 1,
  isSoftware = false,
  rootValleyAngle = 0.0,
  crowPerchLocal = null,
}) {
  const g = new THREE.Group();
  g.name = `graveyard_planA_willow_${seed}`;
  g.position.set(x, 0, z);

  const sc = Math.max(0.45, Number(scale) || 1.0);
  const rng = makeWillowRng(seed * 97 + 13);
  const treePhase = rng() * Math.PI * 2;
  const trunkTopY = 4.28 * sc;
  const approxHeight = 5.85 * sc;
  const leanSign = seed % 2 === 0 ? -1 : 1;
  const leanX = leanSign * (0.28 + rng() * 0.14) * sc;
  const leanZ = (rng() - 0.5) * 0.20 * sc;

  // 1. 一体成形连续谐波板根主干（深扎地面 y=-0.22*sc，无任何外插管状根！）
  const woodParts = [];
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.22 * sc, 0),
    new THREE.Vector3(leanX * 0.28, trunkTopY * 0.32, leanZ * 0.25),
    new THREE.Vector3(leanX * 0.88, trunkTopY * 0.68, leanZ * 0.72),
    new THREE.Vector3(leanX * 0.72, trunkTopY, leanZ * 0.55),
  ]);
  woodParts.push(buildSculptedButtressTrunkGeo(THREE, trunkCurve, {
    tubularSegs: isSoftware ? 18 : 26,
    radialSegs: isSoftware ? 18 : 24,
    rBase: 0.275 * sc,
    rTop: 0.135 * sc,
    buttressStrength: 0.90,
    rootValleyAngle,
    twistDir: leanSign,
    seedPhase: seed * 1.43,
    uvRepeatU: 1.6,
    uvRepeatV: 3.4,
    scale: sc,
  }));

  // 2. 6 根带枝领节瘤的拱垂主枝 + 12 根分叉垂丝次枝（共同构成优美伞状垂柳骨架）
  const primaryCount = 6;
  const boughClouds = [];
  const drapeAnchors = [];
  const goldenAngle = 2.399963229728653;
  const azBase = seed * 0.85 + rng() * 0.5;

  for (let b = 0; b < primaryCount; b++) {
    const attachT = 0.70 + (b / Math.max(1, primaryCount - 1)) * 0.27;
    const p0 = trunkCurve.getPointAt(Math.min(0.98, attachT));

    let p1;
    let p2;
    let p3;
    let ba;
    if (b === 0 && crowPerchLocal) {
      // 为墓园寒鸦 #5 精准留出实体栖枝点（绝不悬空！）
      const perch = new THREE.Vector3(crowPerchLocal[0], crowPerchLocal[1] - 0.04, crowPerchLocal[2]);
      ba = Math.atan2(perch.z - p0.z, perch.x - p0.x);
      p1 = p0.clone().lerp(perch, 0.52).add(new THREE.Vector3(0, 0.22 * sc, 0));
      p2 = perch.clone();
      p3 = perch.clone().add(new THREE.Vector3(Math.cos(ba) * 1.18 * sc, -0.32 * sc, Math.sin(ba) * 1.18 * sc));
    } else {
      ba = azBase + b * goldenAngle + (rng() - 0.5) * 0.26;
      const ca = Math.cos(ba);
      const sa = Math.sin(ba);
      const reach = (1.88 + rng() * 0.44) * sc;
      const archUp = (0.72 + rng() * 0.34) * sc;
      const tipDrop = (0.08 + rng() * 0.30) * sc;
      const sideBend = (rng() - 0.5) * 0.34 * sc;

      p1 = new THREE.Vector3(
        p0.x + ca * reach * 0.36 - sa * sideBend * 0.5,
        p0.y + archUp * 0.78,
        p0.z + sa * reach * 0.36 + ca * sideBend * 0.5
      );
      p2 = new THREE.Vector3(
        p0.x + ca * reach * 0.74 - sa * sideBend,
        p0.y + archUp * 0.88,
        p0.z + sa * reach * 0.74 + ca * sideBend
      );
      p3 = new THREE.Vector3(
        p0.x + ca * reach,
        p0.y + archUp * 0.16 - tipDrop,
        p0.z + sa * reach
      );
    }

    const bCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    const rMain = (0.112 - (b % 3) * 0.010) * sc;
    woodParts.push(buildCollaredBranchGeo(THREE, bCurve, {
      tubularSegs: isSoftware ? 8 : 11,
      radialSegs: isSoftware ? 6 : 7,
      rStart: rMain,
      rEnd: 0.024 * sc,
      collarFlare: 0.36,
      seedPhase: b * 2.1 + seed,
    }));

    boughClouds.push({
      center: p2.clone().add(new THREE.Vector3(0, 0.24 * sc, 0)),
      rx: (1.02 + rng() * 0.24) * sc,
      ry: (0.78 + rng() * 0.20) * sc,
      rz: (1.02 + rng() * 0.24) * sc,
    });
    drapeAnchors.push({ pos: p2.clone(), az: ba, tier: 0 });
    drapeAnchors.push({ pos: p3.clone(), az: ba, tier: 1 });

    // 每根主枝分叉 2 根向外垂弧的次枝，撑开垂柳外檐瀑布帘幕
    for (let f = 0; f < 2; f++) {
      const ft = 0.42 + f * 0.30 + rng() * 0.08;
      const fp0 = bCurve.getPointAt(Math.min(0.92, ft));
      const forkSign = f === 0 ? 1 : -1;
      const fa = ba + forkSign * (0.46 + rng() * 0.40);
      const fLen = (0.98 + rng() * 0.42) * sc;
      const caF = Math.cos(fa);
      const saF = Math.sin(fa);
      const fp1 = new THREE.Vector3(
        fp0.x + caF * fLen * 0.55,
        fp0.y + (0.16 - f * 0.10) * sc,
        fp0.z + saF * fLen * 0.55
      );
      const fp2 = new THREE.Vector3(
        fp0.x + caF * fLen,
        fp0.y - (0.34 + rng() * 0.26) * sc,
        fp0.z + saF * fLen
      );
      const fCurve = new THREE.CatmullRomCurve3([fp0, fp1, fp2]);
      woodParts.push(buildCollaredBranchGeo(THREE, fCurve, {
        tubularSegs: 6,
        radialSegs: 5,
        rStart: rMain * 0.48,
        rEnd: 0.012 * sc,
        collarFlare: 0.26,
        seedPhase: b * 3.7 + f * 1.3 + seed,
      }));
      drapeAnchors.push({ pos: fp1.clone(), az: fa, tier: 0 });
      drapeAnchors.push({ pos: fp2.clone(), az: fa, tier: 2 });
      if (f === 1) {
        boughClouds.push({
          center: fp1.clone().add(new THREE.Vector3(0, 0.14 * sc, 0)),
          rx: (0.86 + rng() * 0.20) * sc,
          ry: (0.68 + rng() * 0.18) * sc,
          rz: (0.86 + rng() * 0.20) * sc,
        });
      }
    }
  }

  // 冠顶 2 团饱满云团中心（构成经典垂柳穹顶）
  const crownApex = trunkCurve.getPointAt(0.98);
  boughClouds.push({
    center: crownApex.clone().add(new THREE.Vector3((rng() - 0.5) * 0.30 * sc, 0.92 * sc, (rng() - 0.5) * 0.30 * sc)),
    rx: 1.48 * sc,
    ry: 0.96 * sc,
    rz: 1.45 * sc,
  });
  boughClouds.push({
    center: crownApex.clone().add(new THREE.Vector3((rng() - 0.5) * 0.65 * sc, 0.58 * sc, (rng() - 0.5) * 0.65 * sc)),
    rx: 1.24 * sc,
    ry: 0.84 * sc,
    rz: 1.24 * sc,
  });

  // 合并树干与多级枝干为 1 个 DrawCall
  const woodGeo = tracker.geo(mergeWillowGeos(THREE, woodParts));

  // 解析 2×2 无枝垂柳叶图集（优先 worldTex.foliageAtlas('willow')）
  let atlasTex = null;
  try {
    atlasTex = worldTex?.foliageAtlas?.('willow')
      || worldTex?.foliageAtlas?.('broadleaf')
      || worldTex?.serratedLeafCluster?.('willow')
      || null;
  } catch (_) {
    atlasTex = null;
  }
  const is2x2Atlas = Boolean(
    atlasTex && atlasTex.userData && Array.isArray(atlasTex.userData.atlasGrid)
    && atlasTex.userData.atlasGrid[0] === 2 && atlasTex.userData.atlasGrid[1] === 2
  );

  const mats = createPlanAWillowMaterials(THREE, tracker, {
    barkPbr: pbr.barkPbr || null,
    atlasTex,
    treeHeight: approxHeight,
    treePhase,
  });

  const barkMesh = new THREE.Mesh(woodGeo, mats.barkMat);
  barkMesh.castShadow = true;
  barkMesh.receiveShadow = true;
  barkMesh.customDepthMaterial = mats.barkDepthMat;
  g.add(barkMesh);

  // 计算整树冠心，供双层级球面法线转移
  const crownC = new THREE.Vector3();
  for (let i = 0; i < boughClouds.length; i++) crownC.add(boughClouds[i].center);
  crownC.divideScalar(Math.max(1, boughClouds.length));

  // 3. 缩进内部体积暗影核（严格 0.44× 半径藏于冠穹内部，杜绝镂空露馅与橡皮球轮廓）
  const coreParts = [];
  for (let ci = 0; ci < boughClouds.length; ci++) {
    const cl = boughClouds[ci];
    const shrink = 0.42 + rng() * 0.06;
    const cg = new THREE.IcosahedronGeometry(1.0, isSoftware ? 1 : 2);
    const pAttr = cg.attributes.position;
    const cArr = new Float32Array(pAttr.count * 3);
    for (let vi = 0; vi < pAttr.count; vi++) {
      const vx = pAttr.getX(vi);
      const vy = pAttr.getY(vi);
      const vz = pAttr.getZ(vi);
      const n = willowNoise3D(vx * 1.5 + ci * 2.7, vy * 1.5, vz * 1.5, seed * 31 + ci);
      const disp = 0.85 + n * 0.28;
      const px = vx * cl.rx * shrink * disp + cl.center.x;
      const py = vy * cl.ry * shrink * disp + cl.center.y;
      const pz = vz * cl.rz * shrink * disp + cl.center.z;
      pAttr.setXYZ(vi, px, py, pz);
      const hAO = Math.max(0.68, Math.min(1.05, 0.78 + (vy * 0.22)));
      cArr[vi * 3] = hAO * 0.82;
      cArr[vi * 3 + 1] = hAO * 0.96;
      cArr[vi * 3 + 2] = hAO * 1.08;
    }
    cg.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    cg.computeVertexNormals();
    coreParts.push(cg);
  }
  const coreGeo = tracker.geo(mergeWillowGeos(THREE, coreParts));
  const coreMesh = new THREE.Mesh(coreGeo, mats.coreMat);
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  g.add(coreMesh);

  // 4. 方案 A 弯曲 3×2 树冠拱壳 + 瀑布式垂柳叶帘（单 DrawCall 合并 BufferGeometry，零 PlaneGeometry！）
  const shellParts = [];
  const tmpMat4 = new THREE.Matrix4();
  const tmpQuat = new THREE.Quaternion();
  const tmpUp = new THREE.Vector3(0, 1, 0);
  const tmpDir = new THREE.Vector3();
  const tmpPos = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpBasisUp = new THREE.Vector3();
  const tmpSpinQ = new THREE.Quaternion();
  const tmpNrmMat = new THREE.Matrix3();
  const vTmp = new THREE.Vector3();
  const unitScale = new THREE.Vector3(1, 1, 1);

  // 墓园清冷月光秋柳三阶调色因子（配合 2×2 图集呈现银雾青灰秋柳与冷月冰青透光）
  const crownCount = isSoftware ? 52 : 84;
  for (let s = 0; s < crownCount; s++) {
    const clIdx = s % boughClouds.length;
    const cl = boughClouds[clIdx];
    const roll = s / crownCount;

    let radialMul;
    let shellSc;
    let outerMask;
    let layerTint;
    if (roll < 0.18) {
      radialMul = 0.58 + rng() * 0.16;
      shellSc = 0.88 + rng() * 0.20;
      outerMask = 0.30;
      layerTint = [0.64, 0.80, 0.94];
    } else if (roll < 0.76) {
      radialMul = 0.80 + rng() * 0.22;
      shellSc = 0.96 + rng() * 0.26;
      outerMask = 0.74;
      layerTint = [0.80, 0.92, 1.02];
    } else {
      radialMul = 1.02 + rng() * 0.16;
      shellSc = 0.68 + rng() * 0.22;
      outerMask = 1.0;
      layerTint = rng() > 0.65 ? [0.96, 0.95, 0.98] : [0.88, 0.98, 1.08];
    }

    const localIdx = Math.floor(s / boughClouds.length);
    const localMax = Math.ceil(crownCount / boughClouds.length);
    const uFib = (localIdx + 0.5) / Math.max(1, localMax);
    const cosPhi = Math.max(-0.42, Math.min(0.98, (-0.32 + uFib * 1.24) + (rng() - 0.5) * 0.16));
    const sinPhi = Math.sqrt(Math.max(0, 1.0 - cosPhi * cosPhi));
    const theta = localIdx * goldenAngle + clIdx * 1.21 + (rng() - 0.5) * 0.32;

    const ox = sinPhi * Math.cos(theta);
    const oy = cosPhi;
    const oz = sinPhi * Math.sin(theta);

    tmpPos.set(
      cl.center.x + ox * cl.rx * radialMul,
      cl.center.y + oy * cl.ry * radialMul,
      cl.center.z + oz * cl.rz * radialMul
    );

    tmpDir.set(ox / cl.rx, (oy / cl.ry) + 0.26, oz / cl.rz);
    if (tmpDir.lengthSq() < 1e-6) tmpDir.set(0, 1, 0);
    else tmpDir.normalize();

    tmpRight.crossVectors(tmpUp, tmpDir);
    if (tmpRight.lengthSq() < 1e-4) tmpRight.set(1, 0, 0);
    tmpRight.normalize();
    tmpBasisUp.crossVectors(tmpDir, tmpRight).normalize();
    tmpMat4.makeBasis(tmpRight, tmpBasisUp, tmpDir);
    tmpQuat.setFromRotationMatrix(tmpMat4);
    tmpSpinQ.setFromAxisAngle(tmpDir, (rng() * 2.0 - 1.0) * 0.36);
    tmpQuat.premultiply(tmpSpinQ);

    const w = (0.72 + cl.rx * 0.34) * shellSc;
    const h = w * (0.94 + rng() * 0.22);
    const sq = buildPlanAWillowShellQuad(THREE, {
      width: w,
      height: h,
      archU: 0.28,
      archV: 0.22,
      drapeMode: false,
      is2x2Atlas,
      tileIdx: Math.floor(rng() * 4),
      flipU: rng() > 0.5,
      phase: rng(),
      outerMask,
      flutterWeight: 0.48 + outerMask * 0.52,
      tintColor: layerTint,
    });

    tmpMat4.compose(tmpPos, tmpQuat, unitScale);
    sq.applyMatrix4(tmpMat4);
    tmpNrmMat.getNormalMatrix(tmpMat4);
    const gNAttr = sq.attributes.aGeoNormal;
    for (let vi = 0; vi < gNAttr.count; vi++) {
      vTmp.fromBufferAttribute(gNAttr, vi).applyMatrix3(tmpNrmMat).normalize();
      gNAttr.setXYZ(vi, vTmp.x, vTmp.y, vTmp.z);
    }

    // 双层级球面外法线转移（62% 整树冠球 + 38% 局部枝云团）+ 体积柔影 AO
    const pAttr = sq.attributes.position;
    const nAttr = sq.attributes.normal;
    const cAttr = sq.attributes.color;
    for (let vi = 0; vi < pAttr.count; vi++) {
      const vx = pAttr.getX(vi);
      const vy = pAttr.getY(vi);
      const vz = pAttr.getZ(vi);
      let gx = vx - crownC.x;
      let gy = (vy - crownC.y) + 0.55 * sc;
      let gz = vz - crownC.z;
      const gLen = Math.hypot(gx, gy, gz) || 1.0;
      gx /= gLen; gy /= gLen; gz /= gLen;

      let lx = vx - cl.center.x;
      let ly = (vy - cl.center.y) + 0.22 * sc;
      let lz = vz - cl.center.z;
      const lLen = Math.hypot(lx, ly, lz) || 1.0;
      lx /= lLen; ly /= lLen; lz /= lLen;

      const nx = gx * 0.62 + lx * 0.38;
      const ny = gy * 0.62 + ly * 0.38;
      const nz = gz * 0.62 + lz * 0.38;
      const nLen = Math.hypot(nx, ny, nz) || 1.0;
      nAttr.setXYZ(vi, nx / nLen, ny / nLen, nz / nLen);

      const hNorm = Math.max(0, Math.min(1, (vy - 2.2 * sc) / (3.8 * sc)));
      const ao = 0.78 + 0.26 * hNorm;
      cAttr.setXYZ(
        vi,
        Math.min(1.12, cAttr.getX(vi) * ao),
        Math.min(1.12, cAttr.getY(vi) * ao),
        Math.min(1.15, cAttr.getZ(vi) * ao)
      );
    }
    shellParts.push(sq);
  }

  // 4b. 瀑布式垂柳 3×2 弧弯叶帘（环绕枝臂垂落三层同心轻纱，自然垂至 y ≈ 1.35*sc，零十字刀锋！）
  const drapeCount = isSoftware ? 72 : 116;
  for (let d = 0; d < drapeCount; d++) {
    const anchor = drapeAnchors[d % drapeAnchors.length];
    const ringRoll = d / drapeCount;
    const isOuter = ringRoll >= 0.42;
    const azJitter = (rng() - 0.5) * 0.72;
    const az = anchor.az + azJitter;
    const ca = Math.cos(az);
    const sa = Math.sin(az);

    const radialOff = (isOuter ? (0.18 + rng() * 0.56) : (-0.18 + rng() * 0.38)) * sc;
    const topY = anchor.pos.y + (0.28 - (anchor.tier === 2 ? 0.25 : 0.0) + (rng() - 0.5) * 0.42) * sc;
    // 确保下垂帘梢保持离地 >= 1.28*sc，飘逸舒展且绝不扫地穿碑
    const maxLen = Math.max(1.10 * sc, topY - (1.28 + rng() * 0.55) * sc);
    const drapeH = Math.min(maxLen, (isOuter ? (1.75 + rng() * 0.85) : (1.35 + rng() * 0.65)) * sc);
    const drapeW = (isOuter ? (0.76 + rng() * 0.32) : (0.84 + rng() * 0.28)) * sc;

    tmpPos.set(
      anchor.pos.x + ca * radialOff,
      topY,
      anchor.pos.z + sa * radialOff
    );

    // 垂帘切向环包树冠外周（+Z 朝外略仰），彻底避免垂直径向穿插纸片！
    const outX = tmpPos.x - crownC.x;
    const outZ = tmpPos.z - crownC.z;
    const outLen = Math.hypot(outX, outZ) || 1.0;
    tmpDir.set((outX / outLen) * 0.96, 0.14 + (rng() - 0.5) * 0.12, (outZ / outLen) * 0.96).normalize();
    tmpRight.crossVectors(tmpUp, tmpDir);
    if (tmpRight.lengthSq() < 1e-4) tmpRight.set(1, 0, 0);
    tmpRight.normalize();
    tmpBasisUp.crossVectors(tmpDir, tmpRight).normalize();
    tmpMat4.makeBasis(tmpRight, tmpBasisUp, tmpDir);
    tmpQuat.setFromRotationMatrix(tmpMat4);
    // 仅允许极轻的 ±12° 微倾，保证柳条始终自然下垂绝不倒挂！
    tmpSpinQ.setFromAxisAngle(tmpDir, (rng() - 0.5) * 0.22);
    tmpQuat.premultiply(tmpSpinQ);

    const tint = isOuter
      ? (rng() > 0.72 ? [0.92, 0.94, 0.98] : [0.80, 0.93, 1.04])
      : [0.66, 0.82, 0.95];

    const dq = buildPlanAWillowShellQuad(THREE, {
      width: drapeW,
      height: drapeH,
      archU: 0.26,
      drapeMode: true,
      drapeBow: 0.13 + rng() * 0.06,
      is2x2Atlas,
      tileIdx: Math.floor(rng() * 4),
      flipU: rng() > 0.5,
      phase: rng(),
      outerMask: isOuter ? (0.78 + rng() * 0.22) : (0.42 + rng() * 0.22),
      flutterWeight: isOuter ? (0.95 + rng() * 0.35) : (0.62 + rng() * 0.25),
      tintColor: tint,
    });

    tmpMat4.compose(tmpPos, tmpQuat, unitScale);
    dq.applyMatrix4(tmpMat4);
    tmpNrmMat.getNormalMatrix(tmpMat4);
    const gNAttr = dq.attributes.aGeoNormal;
    for (let vi = 0; vi < gNAttr.count; vi++) {
      vTmp.fromBufferAttribute(gNAttr, vi).applyMatrix3(tmpNrmMat).normalize();
      gNAttr.setXYZ(vi, vTmp.x, vTmp.y, vTmp.z);
    }

    // 柱面-球面混合外法线（确保垂柳瀑布帘受月光圆润柔和过渡）
    const pAttr = dq.attributes.position;
    const nAttr = dq.attributes.normal;
    const cAttr = dq.attributes.color;
    for (let vi = 0; vi < pAttr.count; vi++) {
      const vx = pAttr.getX(vi);
      const vy = pAttr.getY(vi);
      const vz = pAttr.getZ(vi);
      let nx = vx - crownC.x;
      let ny = (vy - crownC.y) * 0.42 + 0.36 * sc;
      let nz = vz - crownC.z;
      const nLen = Math.hypot(nx, ny, nz) || 1.0;
      nAttr.setXYZ(vi, nx / nLen, ny / nLen, nz / nLen);

      const hGrad = Math.max(0, Math.min(1, (vy - 1.2 * sc) / (3.8 * sc)));
      const ao = 0.74 + 0.28 * hGrad;
      cAttr.setXYZ(
        vi,
        Math.min(1.12, cAttr.getX(vi) * ao),
        Math.min(1.12, cAttr.getY(vi) * ao),
        Math.min(1.16, cAttr.getZ(vi) * ao)
      );
    }
    shellParts.push(dq);
  }

  const shellsGeo = tracker.geo(mergeWillowGeos(THREE, shellParts, [
    { name: 'aGeoNormal', itemSize: 3, defaultVal: [0, 1, 0] },
    { name: 'aLeafMeta', itemSize: 3, defaultVal: [0.6, 0.75, 0] },
  ]));
  const shellsMesh = new THREE.Mesh(shellsGeo, mats.shellMat);
  shellsMesh.castShadow = true;
  shellsMesh.receiveShadow = true;
  shellsMesh.customDepthMaterial = mats.shellDepthMat;
  g.add(shellsMesh);

  const u = mats.sharedUniforms;
  return {
    group: g,
    drapes: [],
    update(elapsed, env) {
      const e = env || {};
      u.uWillowTime.value = typeof elapsed === 'number' ? elapsed : 0;
      u.uWillowWind.value = typeof e.windStrength === 'number' ? e.windStrength : 0.30;
      u.uWillowDusk.value = typeof e.duskFactor === 'number' ? e.duskFactor : 0.12;
      u.uWillowNight.value = typeof e.nightFactor === 'number' ? e.nightFactor : 0.85;
      u.uWillowSun.value = typeof e.sunFactor === 'number'
        ? e.sunFactor
        : Math.max(0.08, 1.0 - u.uWillowNight.value * 0.82);
      if (e.sunDir && Number.isFinite(e.sunDir.x)) {
        u.uWillowSunDir.value.copy(e.sunDir).normalize();
      }
      if (e.sunColor && typeof e.sunColor.r === 'number') {
        u.uWillowSunColor.value.copy(e.sunColor);
      }
    },
  };
}

/** 构建欧式哥特石灰岩墓园灯柱（倒角哥特石座 + 雕槽石柱 + 锻铁铅格灯笼室 + 尖顶石罩与小十字，彻底替换日式石灯笼） */
function buildGothicChurchyardLantern(THREE, tracker, worldTex, pbr, glassTex, {
  height = 1.84,
  color = 0xffe0a3,
  withLight = false,
  phase = 0,
} = {}) {
  const g = new THREE.Group();
  const s = Math.max(0.7, height / 1.84);

  // 1. 双层倒角哥特石基座
  const foot = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.56 * s, 0.18 * s, 0.56 * s, 0.028 * s), pbr.carvedDarkMat);
  foot.position.y = 0.09 * s;
  foot.receiveShadow = true;
  const plinth = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.44 * s, 0.20 * s, 0.44 * s, 0.025 * s), pbr.carvedLimestoneMat);
  plinth.position.y = 0.27 * s;

  // 2. 倒角石灰岩柱身与四面阴槽饰板
  const shaftH = 0.82 * s;
  const shaft = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.28 * s, shaftH, 0.28 * s, 0.024 * s), pbr.carvedLimestoneMat);
  shaft.position.y = 0.37 * s + shaftH * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const panelGeo = createChamferedBlockGeo(THREE, tracker, 0.14 * s, shaftH * 0.68, 0.03 * s, 0.008 * s);
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI * 0.5;
    const pMesh = new THREE.Mesh(panelGeo, pbr.carvedDarkMat);
    pMesh.position.set(Math.sin(a) * 0.14 * s, shaft.position.y, Math.cos(a) * 0.14 * s);
    pMesh.rotation.y = a;
    g.add(pMesh);
  }

  // 3. 雕花托盘檐口
  const neckY = 0.37 * s + shaftH;
  const neck = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.38 * s, 0.10 * s, 0.38 * s, 0.02 * s), pbr.carvedDarkMat);
  neck.position.y = neckY + 0.05 * s;
  const corbel = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.46 * s, 0.09 * s, 0.46 * s, 0.022 * s), pbr.paleStoneMat);
  corbel.position.y = neckY + 0.14 * s;
  g.add(foot, plinth, shaft, neck, corbel);

  // 4. 锻铁铅格灯笼玻璃室（带柔和径向芯光纹理 + 内部摇曳烛焰）
  const chamberBaseY = neckY + 0.185 * s;
  const chamberH = 0.36 * s;
  const chamberW = 0.28 * s;

  const colObj = new THREE.Color(color);
  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: glassTex,
    color: 0xffffff,
    emissive: colObj.clone(),
    emissiveMap: glassTex,
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.06,
    transparent: true,
    opacity: 0.90,
  }));
  const glassPane = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(chamberW, chamberH, chamberW)), glassMat);
  glassPane.position.y = chamberBaseY + chamberH * 0.5;
  g.add(glassPane);

  // 4 根锻铁立棱 + 上下铁艺压框
  const mullionGeo = tracker.geo(new THREE.CylinderGeometry(0.014 * s, 0.016 * s, chamberH + 0.04 * s, 6));
  const halfC = chamberW * 0.51;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
    const m = new THREE.Mesh(mullionGeo, pbr.ironMat);
    m.position.set(sx * halfC, chamberBaseY + chamberH * 0.5, sz * halfC);
    g.add(m);
  });
  const ironCollarGeo = createChamferedBlockGeo(THREE, tracker, chamberW + 0.06 * s, 0.036 * s, chamberW + 0.06 * s, 0.008 * s);
  const ironBot = new THREE.Mesh(ironCollarGeo, pbr.ironMat);
  ironBot.position.y = chamberBaseY + 0.015 * s;
  const ironTop = new THREE.Mesh(ironCollarGeo, pbr.ironMat);
  ironTop.position.y = chamberBaseY + chamberH - 0.01 * s;
  g.add(ironBot, ironTop);

  // 4.5 四面哥特细铅格交棂饰条（增强灯笼近景透光雕塑感）
  const leadBarHGeo = tracker.geo(new THREE.BoxGeometry(chamberW + 0.014 * s, 0.016 * s, 0.014 * s));
  const leadBarVGeo = tracker.geo(new THREE.BoxGeometry(0.016 * s, chamberH * 0.92, 0.014 * s));
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI * 0.5;
    const faceR = chamberW * 0.506;
    const lbH = new THREE.Mesh(leadBarHGeo, pbr.ironMat);
    lbH.position.set(Math.sin(a) * faceR, chamberBaseY + chamberH * 0.52, Math.cos(a) * faceR);
    lbH.rotation.y = a;
    const lbV = new THREE.Mesh(leadBarVGeo, pbr.ironMat);
    lbV.position.set(Math.sin(a) * faceR, chamberBaseY + chamberH * 0.5, Math.cos(a) * faceR);
    lbV.rotation.y = a;
    g.add(lbH, lbV);
  }

  // 5. 精雕多层哥特曲线反翘石顶帽 + 四角尖顶小石芽（Crockets）+ 顶饰倒角石十字
  const hoodBaseY = chamberBaseY + chamberH;
  const eaves = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.50 * s, 0.075 * s, 0.50 * s, 0.02 * s), pbr.carvedDarkMat);
  eaves.position.y = hoodBaseY + 0.038 * s;
  const eavesTrim = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.42 * s, 0.05 * s, 0.42 * s, 0.015 * s), pbr.paleStoneMat);
  eavesTrim.position.y = hoodBaseY + 0.095 * s;
  const ogeeHoodGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.32 * s, 0.0),
    new THREE.Vector2(0.28 * s, 0.06 * s),
    new THREE.Vector2(0.20 * s, 0.16 * s),
    new THREE.Vector2(0.14 * s, 0.28 * s),
    new THREE.Vector2(0.11 * s, 0.34 * s),
    new THREE.Vector2(0.055 * s, 0.42 * s),
    new THREE.Vector2(0.002, 0.46 * s),
  ], 4));
  ogeeHoodGeo.rotateY(Math.PI * 0.25);
  const hood = new THREE.Mesh(ogeeHoodGeo, pbr.carvedLimestoneMat);
  hood.position.y = hoodBaseY + 0.10 * s;
  hood.castShadow = true;
  const crocketGeo = tracker.geo(new THREE.ConeGeometry(0.032 * s, 0.09 * s, 4));
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
    const cr = new THREE.Mesh(crocketGeo, pbr.paleStoneMat);
    cr.position.set(sx * 0.215 * s, hoodBaseY + 0.11 * s, sz * 0.215 * s);
    cr.rotation.y = Math.PI * 0.25;
    g.add(cr);
  });
  const finial = buildBeveledGothicCross(THREE, tracker, pbr.paleStoneMat, {
    height: 0.22 * s,
    armSpan: 0.15 * s,
    thickness: 0.036 * s,
  });
  finial.position.y = hoodBaseY + 0.54 * s;
  g.add(eaves, eavesTrim, hood, finial);

  // 柔和发光光晕精灵、贴地暖金/冷月地面光池与可选点光
  const glowTex = worldTex?.glowDisc?.() || null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: colObj.clone(),
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, chamberBaseY + chamberH * 0.5, 0);
  halo.scale.set(1.56 * s, 1.56 * s, 1);
  g.add(halo);

  let poolMat = null;
  if (glowTex) {
    const poolGeo = tracker.geo(new THREE.CircleGeometry(1.38 * s, 22));
    poolGeo.rotateX(-Math.PI * 0.5);
    poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowTex,
      color: colObj.clone(),
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const poolMesh = new THREE.Mesh(poolGeo, poolMat);
    poolMesh.position.set(0, 0.017, 0);
    poolMesh.renderOrder = 2;
    g.add(poolMesh);
  }

  let light = null;
  if (withLight) {
    light = new THREE.PointLight(color, 0.92, 8.5, 2.0);
    light.position.set(0, chamberBaseY + chamberH * 0.55, 0.24 * s);
    g.add(light);
  }

  return {
    group: g,
    update(elapsed, env) {
      const e = env || {};
      const night = e.nightFactor || 0;
      const dusk = e.duskFactor || 0;
      const fog = e.fogDensity || 0;
      const lvl = 0.40 + night * 0.72 + dusk * 0.48 + fog * 0.20;
      const flick = 0.93 + 0.07 * Math.sin(elapsed * 5.6 + phase);
      glassMat.emissiveIntensity = Math.min(1.16, lvl * 0.84 * flick);
      haloMat.opacity = Math.min(0.44, lvl * 0.30 * flick);
      if (poolMat) poolMat.opacity = Math.min(0.34, (0.12 + dusk * 0.10 + night * 0.14) * flick);
      if (light) light.intensity = Math.min(1.05, lvl * 0.86 * flick);
    },
  };
}

/** 构建倾倒的 6 棱铜艺手提灯（车削油壶底 + 6 棱铜柱 + 烟熏玻璃室 + 残蜡 + 铜顶罩 + 锻铁提环） */
function buildDetailedDroppedLantern(THREE, tracker, copperMat, ironMat, glassTex) {
  const g = new THREE.Group();

  // 车削古铜底座油壶
  const baseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.112, 0.036),
    new THREE.Vector2(0.090, 0.068),
    new THREE.Vector2(0.104, 0.088),
    new THREE.Vector2(0.084, 0.102),
  ], 12));
  const base = new THREE.Mesh(baseGeo, copperMat);
  base.castShadow = true;

  // 略带烟熏水雾的六角玻璃罩 + 内部熄灭短蜡烛
  const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: glassTex,
    color: 0x8f9ba8,
    emissive: new THREE.Color(0x523418),
    emissiveIntensity: 0.18,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.55,
    transparent: true,
    opacity: 0.72,
  }));
  const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.074, 0.21, 6)), glassMat);
  glass.position.y = 0.205;

  const stubMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd8ccb4, roughness: 0.72 }));
  const candleStub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.085, 8)), stubMat);
  candleStub.position.y = 0.145;
  const wick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.025, 5)), ironMat);
  wick.position.y = 0.196;

  // 6 根古铜角棱与上下六角压环
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.0075, 0.0075, 0.225, 5));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, copperMat);
    rib.position.set(Math.cos(a) * 0.086, 0.205, Math.sin(a) * 0.086);
    g.add(rib);
  }
  const galleryGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.011, 6, 6));
  const botRing = new THREE.Mesh(galleryGeo, copperMat);
  botRing.rotation.x = Math.PI * 0.5;
  botRing.position.y = 0.105;
  const topRing = new THREE.Mesh(galleryGeo, copperMat);
  topRing.rotation.x = Math.PI * 0.5;
  topRing.position.y = 0.312;

  // 阶梯弧面铜帽与排烟顶盖 + 弧形锻铁提环
  const hoodGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.102, 0.042),
    new THREE.Vector2(0.056, 0.095),
    new THREE.Vector2(0.036, 0.128),
    new THREE.Vector2(0.048, 0.142),
    new THREE.Vector2(0.003, 0.160),
  ], 10));
  const hood = new THREE.Mesh(hoodGeo, copperMat);
  hood.position.y = 0.310;
  hood.castShadow = true;

  const bail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.009, 6, 16, Math.PI)), ironMat);
  bail.position.y = 0.36;
  bail.rotation.x = 0.42;

  g.add(base, glass, candleStub, wick, botRing, topRing, hood, bail);
  return g;
}

/* ============================================================================
 * 场景主构建函数 buildScene(THREE, ctx)
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  /** 安全克隆共享贴图以自定义 repeat，绝不修改或误销毁共享纹理 */
  const cloneTex = (tex, rx = 1, ry = 1) => {
    if (!tex) return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  };

  // ==========================================================================
  // Pass 1 · 精制：全石铁 PBR 材质库、三层景深地形、西林引水渠、拱桥与墓园地坪
  // ==========================================================================
  const foliageSwayers = [];
  const mausoleumEmbers = [];

  const cobblePair = worldTex?.wetCobble?.() || null;
  const cobbleMap = cloneTex(cobblePair?.map, 10, 4);
  const cobbleRough = cloneTex(cobblePair?.roughnessMap, 10, 4);
  const stoneWallDark = cloneTex(worldTex?.stoneWall?.('dark'), 6, 2);
  const stoneWallPale = cloneTex(worldTex?.stoneWall?.('porcelain'), 3, 2);
  const courtyardMap = cloneTex(texLib?.courtyardStone?.map, 8, 3);
  const courtyardNorm = cloneTex(texLib?.courtyardStone?.normalMap, 8, 3);

  // 安全可选链提取共享 PBR 通道（未克隆引用严禁入 tracker.tex）
  const ashlarPbr = worldTex?.pbrMaps?.('ashlar') || null;
  const cobblePbr = worldTex?.pbrMaps?.('cobble') || null;
  const ironPbr = worldTex?.pbrMaps?.('iron') || null;
  const marblePbr = worldTex?.pbrMaps?.('marble') || null;
  const plasterPbr = worldTex?.pbrMaps?.('plaster') || null;
  const walnutPbr = worldTex?.pbrMaps?.('walnut') || null;
  const willowBarkPbr = resolveWillowBarkPbr(worldTex, texLib, walnutPbr);

  const resolveCarvedStoneSuite = (raw, fallbackPbr, rx = 1.5, ry = 1.5) => {
    const diffuseRaw = raw?.isTexture ? raw : (raw?.map || null);
    const normRaw = raw?.userData?.normalMap || raw?.normalMap || diffuseRaw?.userData?.normalMap || fallbackPbr?.normalMap || null;
    const roughRaw = raw?.userData?.roughnessMap || raw?.roughnessMap || diffuseRaw?.userData?.roughnessMap || fallbackPbr?.roughnessMap || null;
    return {
      map: diffuseRaw ? cloneTex(diffuseRaw, rx, ry) : null,
      normalMap: normRaw ? cloneTex(normRaw, rx, ry) : null,
      roughnessMap: roughRaw ? cloneTex(roughRaw, rx, ry) : null,
    };
  };
  const carvedMarbleSuite = resolveCarvedStoneSuite(worldTex?.carvedMarble?.(), marblePbr, 1.5, 1.5);
  const carvedLimestoneSuite = resolveCarvedStoneSuite(worldTex?.carvedLimestone?.(), plasterPbr || marblePbr, 1.5, 1.5);

  // 3A 像素级墓园石板地坪与主步道青石砖 PBR 套件（深陷砖缝 AO + 单砖 ±10% 随机明暗 + 干石哑光颗粒 roughnessMap 0.74–0.92，100% UV 锁步对齐，零塑料反光！）
  const courtyardFlagSuite = createGraveyardFlagstoneSuite(THREE, tracker, { variant: 'courtyard', rx: 11.0, ry: 10.5 });
  const roadCobbleSuite = createGraveyardFlagstoneSuite(THREE, tracker, { variant: 'path', rx: 9.5, ry: 1.8 });
  const calibratedRoadRough = roadCobbleSuite.roughnessMap || createCalibratedStoneRoughnessTex(THREE, tracker, 9.5, 1.8);
  const calibratedGroundRough = courtyardFlagSuite.roughnessMap || createCalibratedStoneRoughnessTex(THREE, tracker, 11.0, 10.5);
  const leftGroundMap = cloneTex(courtyardFlagSuite.map, 6.2, 10.5) || courtyardMap || cobbleMap || null;
  const leftGroundNorm = cloneTex(courtyardFlagSuite.normalMap, 6.2, 10.5) || courtyardNorm || cobblePbr?.normalMap || null;
  const leftGroundRough = cloneTex(courtyardFlagSuite.roughnessMap, 6.2, 10.5) || calibratedGroundRough || null;
  const leftRoadMap = cloneTex(roadCobbleSuite.map, 4.0, 1.8) || cobbleMap || null;
  const leftRoadNorm = cloneTex(roadCobbleSuite.normalMap, 4.0, 1.8) || cobblePbr?.normalMap || null;
  const leftRoadRough = cloneTex(roadCobbleSuite.roughnessMap, 4.0, 1.8) || calibratedRoadRough || null;

  const wetGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x445466,
    map: courtyardFlagSuite.map || courtyardMap || cobbleMap || null,
    normalMap: courtyardFlagSuite.normalMap || courtyardNorm || cobblePbr?.normalMap || null,
    normalScale: new THREE.Vector2(1.18, 1.18),
    roughnessMap: calibratedGroundRough || null,
    roughness: calibratedGroundRough ? 1.0 : 0.86,
    metalness: 0.015,
    envMapIntensity: 0.18,
  }));
  const leftWetGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x445466,
    map: leftGroundMap,
    normalMap: leftGroundNorm,
    normalScale: new THREE.Vector2(1.18, 1.18),
    roughnessMap: leftGroundRough,
    roughness: leftGroundRough ? 1.0 : 0.86,
    metalness: 0.015,
    envMapIntensity: 0.18,
  }));
  const pathStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c8ca1,
    map: roadCobbleSuite.map || cobbleMap || null,
    normalMap: roadCobbleSuite.normalMap || cobblePbr?.normalMap || null,
    normalScale: new THREE.Vector2(1.28, 1.28),
    roughnessMap: calibratedRoadRough || null,
    roughness: calibratedRoadRough ? 1.0 : 0.84,
    metalness: 0.02,
    envMapIntensity: 0.22,
  }));
  const leftPathStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c8ca1,
    map: leftRoadMap,
    normalMap: leftRoadNorm,
    normalScale: new THREE.Vector2(1.28, 1.28),
    roughnessMap: leftRoadRough,
    roughness: leftRoadRough ? 1.0 : 0.84,
    metalness: 0.02,
    envMapIntensity: 0.22,
  }));
  const canalWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b586d,
    map: stoneWallDark || null,
    normalMap: ashlarPbr?.normalMap || null,
    bumpMap: ashlarPbr?.bumpMap || null,
    bumpScale: 0.032,
    roughnessMap: ashlarPbr?.roughnessMap || null,
    roughness: 0.82,
    metalness: 0.08,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x161c28,
    normalMap: ironPbr?.normalMap || null,
    bumpMap: ironPbr?.bumpMap || null,
    bumpScale: 0.022,
    roughnessMap: ironPbr?.roughnessMap || null,
    roughness: 0.36,
    metalness: 0.88,
  }));
  const ironHighlightMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b485c,
    normalMap: ironPbr?.normalMap || null,
    roughnessMap: ironPbr?.roughnessMap || null,
    roughness: 0.30,
    metalness: 0.90,
  }));
  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa6b8,
    map: stoneWallPale || null,
    normalMap: ashlarPbr?.normalMap || null,
    bumpMap: ashlarPbr?.bumpMap || null,
    bumpScale: 0.028,
    roughnessMap: ashlarPbr?.roughnessMap || null,
    roughness: 0.78,
    metalness: 0.06,
  }));
  // 水渠专属临水石壁与压顶石材质（独立实例挂接 H.applyWetShoreShader，避免世界高度湿岸误染东侧陆地墓园石墙与灵堂）
  const CANAL_WATER_Y = -0.58;
  const canalMasonryWetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b586d,
    map: stoneWallDark || null,
    normalMap: ashlarPbr?.normalMap || null,
    bumpMap: ashlarPbr?.bumpMap || null,
    bumpScale: 0.032,
    roughnessMap: ashlarPbr?.roughnessMap || null,
    roughness: 0.82,
    metalness: 0.08,
  }));
  const canalCopingWetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa6b8,
    map: stoneWallPale || null,
    normalMap: ashlarPbr?.normalMap || null,
    bumpMap: ashlarPbr?.bumpMap || null,
    bumpScale: 0.028,
    roughnessMap: ashlarPbr?.roughnessMap || null,
    roughness: 0.78,
    metalness: 0.06,
  }));
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(canalMasonryWetMat, {
      waterY: CANAL_WATER_Y,
      below: 0.42,
      above: 0.86,
      darken: 0.46,
      wetRoughness: 0.16,
      mossColor: 0x243e3a,
      mossStrength: 0.24,
      noiseAmp: 0.095,
      noiseFreq: 0.70,
      cacheTag: 'graveyard_canal_wall',
    });
    H.applyWetShoreShader(canalCopingWetMat, {
      waterY: CANAL_WATER_Y,
      below: 0.32,
      above: 1.02,
      darken: 0.56,
      wetRoughness: 0.22,
      mossColor: 0x29443e,
      mossStrength: 0.22,
      noiseAmp: 0.085,
      noiseFreq: 0.78,
      cacheTag: 'graveyard_canal_coping',
    });
  }
  const carvedLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa0acbE,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    roughness: 0.76,
    metalness: 0.05,
  }));
  const carvedDarkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x56647a,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.5, 0.5) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    roughness: 0.82,
    metalness: 0.06,
  }));
  const tombStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbec9da,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    roughness: 0.74,
    metalness: 0.05,
  }));
  const oldTombMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7e8a9c,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    roughness: 0.84,
    metalness: 0.06,
  }));
  const marbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8dfe9,
    map: carvedMarbleSuite.map || texLib?.marble?.map || null,
    normalMap: carvedMarbleSuite.normalMap || texLib?.marble?.normalMap || marblePbr?.normalMap || null,
    roughnessMap: carvedMarbleSuite.roughnessMap || texLib?.marble?.roughnessMap || marblePbr?.roughnessMap || null,
    roughness: 0.54,
    metalness: 0.06,
  }));
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: willowBarkPbr.map ? 0xc4bab2 : 0x8e837a,
    map: willowBarkPbr.map || null,
    normalMap: willowBarkPbr.normalMap || walnutPbr?.normalMap || null,
    normalScale: new THREE.Vector2(0.92, 0.92),
    bumpMap: !willowBarkPbr.normalMap ? (willowBarkPbr.bumpMap || walnutPbr?.bumpMap || null) : null,
    bumpScale: 0.028,
    roughnessMap: willowBarkPbr.roughnessMap || walnutPbr?.roughnessMap || null,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const brambleVineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x34263d,
    normalMap: willowBarkPbr.normalMap || walnutPbr?.normalMap || null,
    roughness: 0.84,
    metalness: 0.05,
  }));
  const cryptVoidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x060912,
    roughness: 0.98,
    metalness: 0.02,
  }));

  const pbr = {
    stoneMat: weatheredStoneMat,
    darkStoneMat: canalWallMat,
    carvedLimestoneMat,
    carvedDarkMat: carvedDarkStoneMat,
    paleStoneMat: marbleMat,
    tombPaleMat: tombStoneMat,
    tombAgedMat: oldTombMat,
    marbleMat,
    ironMat,
    ironHighlightMat,
    barkMat,
    barkPbr: willowBarkPbr,
    brambleVineMat,
    cryptVoidMat,
    roadCobbleSuite,
  };

  // 共用精雕石瓮、鸢尾花矛头、S 卷草花饰几何与提灯铅格柔光贴图
  const sharedUrnGeo = createStoneUrnGeo(THREE, tracker, 0.92);
  const sharedSpearGeo = createFleurSpearGeo(THREE, tracker);
  const sharedScrollGeo = createIronScrollworkGeo(THREE, tracker, 0.44, 0.34);
  const warmGlassTex = createLanternGlassTexture(THREE, tracker, { warm: true });
  const coolGlassTex = createLanternGlassTexture(THREE, tracker, { warm: false });

  // 左岸（x: -30..-11.2）与右岸墓园区（x: -4.8..30）分离地面，中间留出真实下沉引水渠槽
  const leftGround = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(20, 1.4, 34)), leftWetGroundMat);
  leftGround.position.set(-21.2, -0.7, -4.0);
  leftGround.receiveShadow = true;
  const rightGround = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36, 1.4, 34)), wetGroundMat);
  rightGround.position.set(13.2, -0.7, -4.0);
  rightGround.receiveShadow = true;
  const canalBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.2, 0.4, 36)), canalMasonryWetMat);
  canalBed.position.set(-8.0, -1.25, -4.0);
  group.add(leftGround, rightGround, canalBed);

  // 北缘起伏青苔土坡护堤（z: -11.6..-20.8，彻底消灭 z=-21 刀切平直地平线！）
  const embankmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x203036,
    map: courtyardFlagSuite.map || courtyardMap || null,
    roughness: 0.96,
    metalness: 0.02,
  }));
  const buildRollingEmbankment = (xCenter, width, seed) => {
    const eGeo = tracker.geo(new THREE.PlaneGeometry(width, 9.6, 28, 10));
    eGeo.rotateX(-Math.PI * 0.5);
    const pos = eGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i); // +4.8 (near z=-11.6) to -4.8 (far z=-21.2)
      const backT = THREE.MathUtils.clamp((4.8 - lz) / 9.6, 0, 1);
      const sideT = 1.0 - Math.pow(Math.abs(lx) / (width * 0.5), 4.0);
      const undul = 0.65 + 0.35 * Math.sin((lx + xCenter) * 0.24 + seed) + 0.22 * Math.cos((lx + xCenter) * 0.55 - lz * 0.35 + seed * 1.7);
      const rise = Math.sin(backT * Math.PI * 0.88) * (1.25 + 0.55 * undul) * Math.max(0.15, sideT);
      pos.setY(i, -0.18 + rise);
    }
    pos.needsUpdate = true;
    eGeo.computeVertexNormals();
    const mesh = new THREE.Mesh(eGeo, embankmentMat);
    mesh.position.set(xCenter, 0, -16.2);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  buildRollingEmbankment(-21.2, 19.6, 1.3);
  buildRollingEmbankment(13.2, 35.4, 3.7);

  // 贯穿左右的主步道青石板（y = 0.006 稳低于引擎雨天动态水洼 y = 0.012，雨天水洼自然漫映石板，晴天完全哑光干石！）
  const leftRoad = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(10.5, 4.4)), leftPathStoneMat);
  leftRoad.rotation.x = -Math.PI * 0.5;
  leftRoad.position.set(-16.2, 0.006, 0.4);
  leftRoad.receiveShadow = true;
  const rightRoad = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(24.8, 4.4)), pathStoneMat);
  rightRoad.rotation.x = -Math.PI * 0.5;
  rightRoad.position.set(7.4, 0.006, 0.4);
  rightRoad.receiveShadow = true;
  group.add(leftRoad, rightRoad);

  // 案发现场潮湿泥径贴花（干态哑光泥土 roughness = 0.82，杜绝油腻柏油反光）
  const mudTex = createMudTrailTexture(THREE, tracker);
  const mudPatch = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(5.8, 3.2)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: mudTex,
      color: 0x7d848e,
      transparent: true,
      opacity: 0.74,
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: 0.16,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }))
  );
  mudPatch.rotation.x = -Math.PI * 0.5;
  mudPatch.position.set(-12.6, 0.009, 0.55);
  group.add(mudPatch);

  // 清冷温润湿露石板叠加层（拦截引擎默认油腻死白湿面叠加层，分段避开引水渠槽）
  const gentleDewOverlay = buildGentleDewOverlay(THREE, tracker);
  group.add(gentleDewOverlay);

  // 西林引水渠：厚重 PBR 条石渠壁、倒角双坡压顶石与斜坡收束砌石扶壁（紧贴渠壁承托压顶，绝不生硬外凸）
  const canalCopingGeo = createSaddleCopingGeo(THREE, tracker, 0.90, 0.24, 34, 0.032);
  const buttressShape = new THREE.Shape();
  buttressShape.moveTo(-0.26, -1.10);
  buttressShape.lineTo(0.18, -1.10);
  buttressShape.lineTo(0.06, 0.14);
  buttressShape.lineTo(-0.26, 0.14);
  buttressShape.closePath();
  const canalButtressGeo = tracker.geo(new THREE.ExtrudeGeometry(buttressShape, {
    depth: 0.40,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  canalButtressGeo.translate(0, 0, -0.20);
  canalButtressGeo.computeVertexNormals();

  [-11.35, -4.65].forEach((wx) => {
    const wall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 1.55, 34)), canalMasonryWetMat);
    wall.position.set(wx, -0.58, -4.0);
    wall.receiveShadow = true;
    const coping = new THREE.Mesh(canalCopingGeo, canalCopingWetMat);
    coping.position.set(wx, 0.16, -4.0);
    coping.receiveShadow = true;
    group.add(wall, coping);

    const isWest = wx < -8;
    for (let z = -10.8; z <= 6.2; z += 3.2) {
      if (Math.abs(z - 0.2) < 2.3) continue;
      // 避开东壁内嵌水位标尺位置（z ≈ -3.55）
      if (!isWest && Math.abs(z - (-3.55)) < 1.35) continue;
      const buttress = new THREE.Mesh(canalButtressGeo, canalMasonryWetMat);
      buttress.position.set(wx + (isWest ? 0.34 : -0.34), 0, z);
      if (!isWest) buttress.rotation.y = Math.PI;
      buttress.receiveShadow = true;
      group.add(buttress);
    }
  });

  // 上游单券欧式风化石拱引水涵洞（统一弧券 + 13 块放射楔形拱石 + 雕花拱心石 + 深凹筒形暗拱洞 + 贴合铁栅）
  const culvertGroup = new THREE.Group();
  culvertGroup.position.set(-8.0, 0, -12.6);

  const archR = 2.52;
  const spandrelH = 2.96;
  const spandrelHalfW = 4.25;
  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-spandrelHalfW, -0.95);
  spandrelShape.lineTo(-archR, -0.95);
  spandrelShape.lineTo(-archR, 0.0);
  spandrelShape.absarc(0, 0, archR, Math.PI, 0, true);
  spandrelShape.lineTo(archR, -0.95);
  spandrelShape.lineTo(spandrelHalfW, -0.95);
  spandrelShape.lineTo(spandrelHalfW, spandrelH);
  spandrelShape.lineTo(-spandrelHalfW, spandrelH);
  spandrelShape.closePath();

  const spandrelGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelShape, {
    depth: 1.90,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.045,
    bevelSegments: 2,
    curveSegments: 28,
  }));
  spandrelGeo.translate(0, 0, -0.95);
  spandrelGeo.computeVertexNormals();
  const spandrelWall = new THREE.Mesh(spandrelGeo, canalMasonryWetMat);
  spandrelWall.castShadow = true;
  spandrelWall.receiveShadow = true;
  culvertGroup.add(spandrelWall);

  // 13 块阶梯风化放射拱券楔石（Voussoirs）+ 中央突出梯形拱心石（Keystone）
  const voussoirCount = 13;
  const voussoirGeo = createChamferedBlockGeo(THREE, tracker, 0.44, 0.42, 0.42, 0.028);
  for (let vi = 0; vi < voussoirCount; vi++) {
    const t = (vi + 0.5) / voussoirCount;
    const ang = Math.PI - t * Math.PI;
    const isKeystone = vi === Math.floor(voussoirCount / 2);
    const vRad = archR + (isKeystone ? 0.24 : 0.19);
    const vMat = isKeystone ? marbleMat : (vi % 2 === 0 ? carvedLimestoneMat : weatheredStoneMat);
    const vMesh = new THREE.Mesh(
      isKeystone ? createChamferedBlockGeo(THREE, tracker, 0.54, 0.62, 0.52, 0.032) : voussoirGeo,
      vMat
    );
    vMesh.position.set(Math.cos(ang) * vRad, Math.sin(ang) * vRad, 0.90);
    vMesh.rotation.z = ang - Math.PI * 0.5;
    vMesh.castShadow = true;
    culvertGroup.add(vMesh);
  }

  // 真实深凹筒形拱腹（Barrel Vault）与暗邃水道背板
  const vaultGeo = tracker.geo(new THREE.CylinderGeometry(archR - 0.02, archR - 0.02, 3.8, 24, 1, true, -Math.PI * 0.5, Math.PI));
  vaultGeo.rotateX(-Math.PI * 0.5);
  const vaultMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x101824,
    roughness: 0.95,
    metalness: 0.04,
    side: THREE.BackSide,
  }));
  const vaultMesh = new THREE.Mesh(vaultGeo, vaultMat);
  vaultMesh.position.set(0, 0, -0.95);
  culvertGroup.add(vaultMesh);

  const tunnelBack = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(archR * 2.15, archR + 1.15)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x04070f }))
  );
  tunnelBack.position.set(0, 0.82, -2.72);
  culvertGroup.add(tunnelBack);

  // 退入拱券内侧的锻铁水闸栅条（按半圆拱精确裁切高度，绝不穿石而出）
  for (let bx = -2.0; bx <= 2.01; bx += 0.5) {
    const topY = Math.sqrt(Math.max(0.08, (archR - 0.06) * (archR - 0.06) - bx * bx));
    const botY = -0.68;
    const hBar = Math.max(0.4, topY - botY);
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, hBar, 6)), ironMat);
    bar.position.set(bx, botY + hBar * 0.5, 0.42);
    culvertGroup.add(bar);
  }
  [0.52, 1.32].forEach((hy) => {
    const spanW = Math.sqrt(Math.max(0.1, (archR - 0.08) * (archR - 0.08) - hy * hy)) * 2;
    const crossBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanW, 0.065, 0.065)), ironMat);
    crossBar.position.set(0, hy, 0.42);
    culvertGroup.add(crossBar);
  });

  // 涵洞顶精雕古典挑檐腰线 + 石雕女儿墙矮垛口栏板 + 左右哥特盲拱翼墙 + 翼墩古典石瓮（告别平直水泥块，完美呼应背景古高架引水渠！）
  const culvertNeck = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 8.76, 0.16, 2.14, 0.032), carvedDarkStoneMat);
  culvertNeck.position.set(0, spandrelH + 0.06, 0);
  const culvertCornice = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 8.98, 0.15, 2.30, 0.034), carvedLimestoneMat);
  culvertCornice.position.set(0, spandrelH + 0.20, 0);
  const culvertCoping = new THREE.Mesh(createSaddleCopingGeo(THREE, tracker, 1.18, 0.20, 8.86, 0.026), weatheredStoneMat);
  culvertCoping.rotation.y = Math.PI * 0.5;
  culvertCoping.position.set(0, spandrelH + 0.26, 0);
  culvertGroup.add(culvertNeck, culvertCornice, culvertCoping);

  // 顶部节奏错落的古典矮石垛口与宝瓶柱栏（打断平直屋顶轮廓线）
  const merlonGeo = createChamferedBlockGeo(THREE, tracker, 0.92, 0.46, 0.42, 0.028);
  const merlonCapGeo = createChamferedBlockGeo(THREE, tracker, 1.02, 0.10, 0.50, 0.020);
  [-2.65, -1.15, 0.0, 1.15, 2.65].forEach((mx) => {
    const ml = new THREE.Mesh(merlonGeo, canalCopingWetMat);
    ml.position.set(mx, spandrelH + 0.52, 0.72);
    ml.castShadow = true;
    const mc = new THREE.Mesh(merlonCapGeo, carvedLimestoneMat);
    mc.position.set(mx, spandrelH + 0.78, 0.72);
    culvertGroup.add(ml, mc);
  });

  // 左右翼墙哥特凹槽盲拱饰框 + 阶梯翼墩 + 顶饰古典雪瓷石瓮
  [-3.85, 3.85].forEach((wx) => {
    const wingPier = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.92, 3.38, 1.54, 0.042), canalCopingWetMat);
    wingPier.position.set(wx, 1.50, 0.40);
    wingPier.castShadow = true;
    wingPier.receiveShadow = true;
    const wingNiche = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.44, 1.48, 0.08, 0.016), carvedDarkStoneMat);
    wingNiche.position.set(wx, 1.48, 1.16);
    const wingNeck = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.04, 0.14, 1.66, 0.026), carvedDarkStoneMat);
    wingNeck.position.set(wx, 3.24, 0.40);
    const wingCap = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.14, 0.16, 1.76, 0.032), carvedLimestoneMat);
    wingCap.position.set(wx, 3.38, 0.40);
    const wingUrn = new THREE.Mesh(sharedUrnGeo, marbleMat);
    wingUrn.position.set(wx, 3.46, 0.40);
    wingUrn.scale.setScalar(0.76);
    wingUrn.castShadow = true;
    culvertGroup.add(wingPier, wingNiche, wingNeck, wingCap, wingUrn);
  });
  group.add(culvertGroup);

  // 西林引水渠 3A 水面引擎：沿岸灯源世界坐标 + 浸水桥拱柱/涵洞拱脚/水下残拱石墩障碍坐标
  const canalWaterLanternSpecs = [
    { x: -4.05, y: 2.45, z: -2.78, color: 0xaad4ff, baseIntensity: 0.56, phase: 0.6 }, // 东岸水位标旁弯臂守墓冷月灯柱
    { x: -12.80, y: 0.42, z: -0.45, color: 0xf4aa42, baseIntensity: 0.34, phase: 1.9 }, // 西岸案发泥径倾倒古铜手提灯
    { x: -15.35, y: 2.42, z: -4.12, color: 0xffcf7a, baseIntensity: 0.38, phase: 3.1 }, // 西岸线索角守墓铸铁弯臂提灯柱
    { x: -5.57, y: 2.36, z: 5.34, color: 0xf4c278, baseIntensity: 0.42, phase: 4.3 },   // 渠南水下残拱石柱壁灯
    { x: -18.28, y: 1.74, z: -1.35, color: 0xf6b952, baseIntensity: 0.28, phase: 5.2 }, // 利维莫尔镇旧界碑鹅颈悬灯
    { x: 0.88, y: 1.56, z: -7.35, color: 0x93c5fd, baseIntensity: 0.32, phase: 2.4 },   // 雪林小边门后径哥特引路灯柱
    { x: 2.40, y: 1.84, z: -2.60, color: 0xaad8ff, baseIntensity: 0.28, phase: 1.1 },   // 墓园西前庭哥特石灰岩灯柱
  ];
  const canalWaterObstacles = [
    // 跨渠青石拱桥（center x=-8.0, z=0.2）东西两侧浸水桥拱柱与拱脚壁
    { x: -10.92, z: -1.25, r: 0.68, kind: 0 },
    { x: -10.92, z: 0.20, r: 0.72, kind: 0 },
    { x: -10.92, z: 1.65, r: 0.68, kind: 0 },
    { x: -5.08, z: -1.25, r: 0.68, kind: 0 },
    { x: -5.08, z: 0.20, r: 0.72, kind: 0 },
    { x: -5.08, z: 1.65, r: 0.68, kind: 0 },
    // 上游石拱引水涵洞（z=-12.6, archR=2.52）东西浸水拱脚
    { x: -10.58, z: -11.85, r: 0.72, kind: 0 },
    { x: -5.42, z: -11.85, r: 0.72, kind: 0 },
    // 前景水下哥特残拱石柱墩（near.js inCanal:true @ -6.35, 5.40）
    { x: -6.35, z: 5.40, r: 1.05, kind: 0 },
    // 渠壁入水砌石扶壁与东壁水位石标底座
    { x: -10.92, z: -7.60, r: 0.36, kind: 0 },
    { x: -10.92, z: -4.40, r: 0.36, kind: 0 },
    { x: -5.08, z: -7.60, r: 0.36, kind: 0 },
    { x: -5.02, z: -3.55, r: 0.38, kind: 0 },
    { x: -10.92, z: 5.20, r: 0.36, kind: 0 },
  ];

  // 引水渠新版 3A 单通道流动水面（Gerstner 波浪 + 砌石渠底折射焦散 + Schlick 菲涅尔 + 真实沿岸灯柱倒影 + 桥拱柱接触波纹）
  const water = H.createWaterPlane(tracker, {
    width: 6.3,
    depth: 33.5,
    preset: 'canal',
    bedStyle: 'stone',
    banks: { left: true, right: true, near: false, far: false },
    flowDir: [0, 1],
    flowSpeed: 0.36,
    maxDepth: 1.55,
    moonPath: true,
    lanterns: canalWaterLanternSpecs.map((l) => ({
      x: l.x,
      y: l.y,
      z: l.z,
      color: l.color,
      intensity: l.baseIntensity,
    })),
    obstacles: canalWaterObstacles,
  });
  water.mesh.name = 'graveyard_manor_canal_water';
  water.mesh.position.set(-8.0, CANAL_WATER_Y, -4.0);
  group.add(water.mesh);

  // 跨渠 3A 欧式风化青石拱桥（自带古石砖缝/青苔纹理 + 17 块倒角楔石 + 宝瓶柱栏杆 + 4 根唯一居中花瓶桥柱，彻底零圆球互插！）
  const bridge = buildWeatheredStoneArchBridge(THREE, tracker, H, worldTex, pbr, sharedUrnGeo, {
    length: 7.4,
    width: 3.2,
    archHeight: 0.92,
    waterY: CANAL_WATER_Y,
  });
  bridge.position.set(-8.0, -0.02, 0.2);
  group.add(bridge);

  // ==========================================================================
  // Pass 2 · 再精细化：3 处哥特入口、锻铁卷草围栏大门、石雕家族灵堂、精雕群碑与寒鸦
  // ==========================================================================

  // 出口 1 实体（town · 左侧利维莫尔镇精雕哥特浮雕界碑 + 鹅颈卷草锻铁悬灯，对照 1.65m 主角校准纤雅比例总高 ~2.76m！）
  const townGate = new THREE.Group();
  townGate.name = 'graveyard_town_boundary_stele';
  townGate.position.set(-19.1, 0, -1.35);
  const boundSuite = createBoundaryMarkerTexture(THREE, tracker, H);

  // 三阶倒角线脚花瓣石底座（纤雅比例，告别胖方箱！）
  const boundFoot = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.98, 0.16, 0.80, 0.032), carvedDarkStoneMat);
  boundFoot.position.y = 0.08;
  boundFoot.receiveShadow = true;
  const boundPlinthMid = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.84, 0.14, 0.68, 0.026), carvedLimestoneMat);
  boundPlinthMid.position.y = 0.23;
  boundPlinthMid.receiveShadow = true;
  const boundPlinthLip = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.74, 0.10, 0.58, 0.020), carvedDarkStoneMat);
  boundPlinthLip.position.y = 0.35;

  // 纤雅倒角哥特碑身 + 左右对称细附壁柱 + 前立面立体浮雕边框
  const boundPillar = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.64, 1.56, 0.48, 0.034), carvedLimestoneMat);
  boundPillar.position.y = 1.18;
  boundPillar.castShadow = true;
  boundPillar.receiveShadow = true;

  const pilasterGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.052, 1.48, 10));
  const pilCapGeo = createChamferedBlockGeo(THREE, tracker, 0.13, 0.08, 0.13, 0.014);
  [-0.31, 0.31].forEach((px) => {
    const col = new THREE.Mesh(pilasterGeo, marbleMat);
    col.position.set(px, 1.18, 0.23);
    const colBase = new THREE.Mesh(pilCapGeo, carvedDarkStoneMat);
    colBase.position.set(px, 0.44, 0.23);
    const colCap = new THREE.Mesh(pilCapGeo, marbleMat);
    colCap.position.set(px, 1.92, 0.23);
    townGate.add(col, colBase, colCap);
  });

  // 前碑面立体边框与 512×768 高清高对比阴刻碑文面板（附阴刻凹凸贴图）
  const boundFrame = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.58, 1.28, 0.05, 0.014), carvedDarkStoneMat);
  boundFrame.position.set(0, 1.18, 0.240);
  const boundFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.52, 1.20)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: boundSuite.map,
      bumpMap: boundSuite.bumpMap,
      bumpScale: 0.028,
      roughness: 0.66,
      metalness: 0.04,
      envMapIntensity: 0.38,
    }))
  );
  boundFace.name = 'boundary_stele_inscription_face';
  boundFace.position.set(0, 1.18, 0.268);

  // 多级檐口 + 哥特尖顶山花（Pediment）+ 斜边小卷叶石芽 + 维斯特利亚盾徽浮雕 + 顶饰精雕哥特石十字
  const boundNeck = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.76, 0.09, 0.60, 0.018), carvedDarkStoneMat);
  boundNeck.position.y = 2.00;
  const boundCornice = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.88, 0.12, 0.70, 0.026), marbleMat);
  boundCornice.position.y = 2.10;

  const gableSh = new THREE.Shape();
  gableSh.moveTo(-0.42, 0);
  gableSh.lineTo(0.42, 0);
  gableSh.lineTo(0, 0.44);
  gableSh.closePath();
  const gableGeo = tracker.geo(new THREE.ExtrudeGeometry(gableSh, {
    depth: 0.54,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  gableGeo.translate(0, 2.15, -0.27);
  const boundGable = new THREE.Mesh(gableGeo, carvedLimestoneMat);
  boundGable.castShadow = true;

  // 山花两侧哥特尖角小石芽（Crockets）
  const gableCrocketGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.10, 4));
  [-1, 1].forEach((s) => {
    const gc1 = new THREE.Mesh(gableCrocketGeo, marbleMat);
    gc1.position.set(s * 0.36, 2.22, 0.25);
    gc1.rotation.z = -s * 0.35;
    const gc2 = new THREE.Mesh(gableCrocketGeo, marbleMat);
    gc2.position.set(s * 0.20, 2.40, 0.25);
    gc2.rotation.z = -s * 0.35;
    townGate.add(gc1, gc2);
  });

  const boundCrest = buildVesteriaShieldRelief(THREE, tracker, carvedDarkStoneMat, marbleMat, 0.62);
  boundCrest.position.set(0, 2.33, 0.305);

  const boundUrn = buildBeveledGothicCross(THREE, tracker, marbleMat, { height: 0.36, armSpan: 0.24, thickness: 0.048 });
  boundUrn.position.y = 2.58;

  // 锻铁壁板 + 优雅鹅颈弧形悬臂 + 下部 S 卷草斜撑（按比例校准至 1.88m 高度）
  const townMountPlate = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.05, 0.46, 0.14, 0.010), ironMat);
  townMountPlate.position.set(0.32, 1.86, 0);
  const townBracketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 1.92, 0),
    new THREE.Vector3(0.54, 2.10, 0),
    new THREE.Vector3(0.76, 2.14, 0),
    new THREE.Vector3(0.86, 2.04, 0),
    new THREE.Vector3(0.82, 1.96, 0),
  ]);
  const townArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(townBracketCurve, 18, 0.020, 8, false)), ironMat);
  const townStrutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.33, 1.66, 0),
    new THREE.Vector3(0.50, 1.74, 0),
    new THREE.Vector3(0.62, 1.92, 0),
    new THREE.Vector3(0.70, 2.10, 0),
  ]);
  const townStrut = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(townStrutCurve, 14, 0.014, 6, false)), ironMat);
  const townScroll = new THREE.Mesh(sharedScrollGeo, ironMat);
  townScroll.position.set(0.50, 1.86, 0);
  townScroll.scale.set(0.58, 0.56, 1);

  // 精雕六棱锻铁悬灯（吊环 + 6 根铁角棱 + 上下压环 + 柔和暖琥珀径向芯光玻璃 + 阶梯顶帽）
  const townLanternHead = new THREE.Group();
  townLanternHead.position.set(0.82, 1.74, 0);
  townLanternHead.scale.setScalar(0.86);
  const townHangRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.010, 6, 12)), ironMat);
  townHangRing.position.y = 0.28;
  const townCradle = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.24),
    new THREE.Vector2(0.055, -0.21),
    new THREE.Vector2(0.118, -0.16),
    new THREE.Vector2(0.105, -0.14),
  ], 6)), ironMat);
  const townBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmGlassTex,
    color: 0xffffff,
    emissive: new THREE.Color(0xf4aa42),
    emissiveMap: warmGlassTex,
    emissiveIntensity: 1.05,
    roughness: 0.22,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
  }));
  const townLanternGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.148, 0.102, 0.34, 6)), townBulbMat);
  townLanternGlass.position.y = 0.03;
  const townRibGeo = tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.36, 5));
  for (let ri = 0; ri < 6; ri++) {
    const a = (ri / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(townRibGeo, ironMat);
    rib.position.set(Math.sin(a) * 0.128, 0.03, Math.cos(a) * 0.128);
    rib.rotation.z = -Math.sin(a) * 0.13;
    rib.rotation.x = Math.cos(a) * 0.13;
    townLanternHead.add(rib);
  }
  const townTopRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.150, 0.013, 6, 6)), ironMat);
  townTopRim.rotation.x = Math.PI * 0.5;
  townTopRim.position.y = 0.195;
  const townLanternCap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.20, 0.0),
    new THREE.Vector2(0.16, 0.06),
    new THREE.Vector2(0.08, 0.14),
    new THREE.Vector2(0.025, 0.20),
    new THREE.Vector2(0.003, 0.24),
  ], 6)), ironMat);
  townLanternCap.position.y = 0.19;
  townLanternHead.add(townHangRing, townCradle, townLanternGlass, townTopRim, townLanternCap);

  const townLight = new THREE.PointLight(0xf6b952, 1.38, 10.2, 2.0);
  townLight.position.set(0.82, 1.72, 0.28);
  const townHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null, color: 0xf6b952, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const townHalo = new THREE.Sprite(townHaloMat);
  townHalo.position.set(0.82, 1.77, 0);
  townHalo.scale.set(1.52, 1.52, 1);
  townGate.add(
    boundFoot, boundPlinthMid, boundPlinthLip, boundPillar, boundFrame, boundFace,
    boundNeck, boundCornice, boundGable, boundCrest, boundUrn,
    townMountPlate, townArm, townStrut, townScroll, townLanternHead, townLight, townHalo
  );
  group.add(townGate);

  // 出口 2 实体（manor_escape_night · 中景后方松林夹道雕刻石墩与哥特卷草锻铁小边门）
  const sideGate = new THREE.Group();
  sideGate.position.set(-0.6, 0, -2.95);
  [-1.38, 1.38].forEach((px, idx) => {
    const pier = buildCarvedStonePier(THREE, tracker, pbr, {
      width: 0.58,
      height: 3.18,
      finial: idx === 0 ? 'urn' : 'urn',
      urnGeo: sharedUrnGeo,
    });
    pier.position.set(px, 0, 0);
    sideGate.add(pier);
  });
  // 锻铁双弧门楣与中央卷草十字冠饰
  const sideArchOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.42, 0.062, 8, 26, Math.PI)), ironMat);
  sideArchOuter.position.set(0, 3.16, 0);
  const sideArchInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.16, 0.036, 8, 24, Math.PI)), ironHighlightMat);
  sideArchInner.position.set(0, 3.16, 0);
  const sideOverScrollL = new THREE.Mesh(sharedScrollGeo, ironMat);
  sideOverScrollL.position.set(-0.65, 4.24, 0);
  sideOverScrollL.rotation.z = 0.42;
  const sideOverScrollR = new THREE.Mesh(sharedScrollGeo, ironMat);
  sideOverScrollR.position.set(0.65, 4.24, 0);
  sideOverScrollR.rotation.z = -0.42;
  const sideArchCross = buildBeveledGothicCross(THREE, tracker, ironHighlightMat, { height: 0.46, armSpan: 0.30, thickness: 0.052 });
  sideArchCross.position.set(0, 4.54, 0);
  sideGate.add(sideArchOuter, sideArchInner, sideOverScrollL, sideOverScrollR, sideArchCross);

  // 两扇微敞的精细卷草锻铁门扉（向右后与左后半开，引导视线通往雪松后径）
  [-1, 1].forEach((dir) => {
    const leaf = buildWroughtIronGateLeaf(THREE, tracker, pbr, {
      width: 1.06,
      minHeight: 2.15,
      maxHeight: 2.52,
      axis: 'x',
      dir: -dir,
      spearGeo: sharedSpearGeo,
      scrollGeo: sharedScrollGeo,
    });
    leaf.position.set(dir * 1.08, 0, 0);
    leaf.rotation.y = dir * 0.72;
    sideGate.add(leaf);
  });

  // 后方雪松林夹道霜径与欧式哥特石灰岩引路灯柱（替换日式石灯笼）
  const escapeTrail = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(2.5, 11.5)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x52657c, roughness: 0.88 }))
  );
  escapeTrail.rotation.x = -Math.PI * 0.5;
  escapeTrail.position.set(0, 0.02, -5.8);
  const escapeLamp = buildGothicChurchyardLantern(THREE, tracker, worldTex, pbr, coolGlassTex, {
    height: 1.56,
    color: 0x93c5fd,
    withLight: false,
    phase: 0.4,
  });
  escapeLamp.group.position.set(1.48, 0, -4.4);
  sideGate.add(escapeTrail, escapeLamp.group);
  group.add(sideGate);

  // 出口 3 实体（road · 右侧雾锁哥特石拱牌门，倒角石墩 + 顶饰石十字 + 卷草悬灯）
  const roadGate = new THREE.Group();
  roadGate.position.set(19.25, 0, 0.4);
  roadGate.rotation.y = Math.PI * 0.5;
  [-1.95, 1.95].forEach((px, idx) => {
    const pier = buildCarvedStonePier(THREE, tracker, pbr, {
      width: 0.92,
      height: 4.18,
      finial: 'urn',
      urnGeo: sharedUrnGeo,
    });
    pier.position.set(px, 0, 0);
    roadGate.add(pier);
    if (H && typeof H.createLayeredFoliageCluster === 'function') {
      const iv = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'ivy',
        width: 0.78,
        height: 2.25,
        depth: 0.35,
        layers: 4,
        color: 0x2c4b42,
        swayAmp: 0.036,
        seed: 551 + idx * 17,
        withShadow: false,
      });
      iv.position.set(px * 0.84, 3.95, 0.48);
      roadGate.add(iv);
      foliageSwayers.push(iv);
    }
  });
  const roadArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.96, 0.34, 10, 26, Math.PI)), carvedLimestoneMat);
  roadArch.position.set(0, 3.85, 0);
  const roadLintel = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 5.2, 0.48, 0.92, 0.048), carvedDarkStoneMat);
  roadLintel.position.set(0, 5.75, 0);
  const roadCrest = buildBeveledGothicCross(THREE, tracker, marbleMat, { height: 0.76, armSpan: 0.48, thickness: 0.11 });
  roadCrest.position.set(0, 5.96, 0.04);
  const roadChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6)), ironMat);
  roadChain.position.set(0, 5.18, 0);
  const roadBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: coolGlassTex,
    color: 0xffffff,
    emissive: new THREE.Color(0x8fa8f8),
    emissiveMap: coolGlassTex,
    emissiveIntensity: 1.05,
    roughness: 0.22,
    transparent: true,
    opacity: 0.92,
  }));
  const roadGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.12, 0.38, 6)), roadBulbMat);
  roadGlass.position.set(0, 4.68, 0);
  const roadCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.2, 6)), ironMat);
  roadCap.position.set(0, 4.94, 0);
  const roadHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null, color: 0x9db4fc, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const roadHalo = new THREE.Sprite(roadHaloMat);
  roadHalo.position.set(0, 4.68, 0);
  roadHalo.scale.set(2.0, 2.0, 1);
  const roadLight = new THREE.PointLight(0xa5b4fc, 1.38, 10.0, 2.0);
  roadLight.position.set(0, 4.9, 0.4);
  roadGate.add(roadArch, roadLintel, roadCrest, roadChain, roadGlass, roadCap, roadHalo, roadLight);
  group.add(roadGate);

  // 前景自然风化哑光青苔石块（roughness: 0.95 零镜面反光，多形态雕刻自然棱角与顶苔，彻底告别油亮黑冰壶饼）
  const mossRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd0dad8,
    vertexColors: true,
    bumpMap: ashlarPbr?.bumpMap || null,
    bumpScale: 0.036,
    roughness: 0.95,
    metalness: 0.0,
  }));
  const fgRockGeos = [
    createOrganicBoulderGeo(THREE, tracker, { radius: 0.40, seed: 13 }),
    createOrganicBoulderGeo(THREE, tracker, { radius: 0.38, seed: 29 }),
    createOrganicBoulderGeo(THREE, tracker, { radius: 0.42, seed: 47 }),
  ];
  [
    [-16.2, 4.38, 0.90, 1.16, 0.72, 0.92],
    [-12.1, 4.48, 0.78, 1.10, 0.80, 0.88],
    [-3.8, 4.42, 0.84, 1.20, 0.74, 0.90],
    [0.8, 4.42, 0.72, 1.08, 0.78, 0.88],
    [8.8, 4.38, 0.88, 1.24, 0.70, 0.94],
    [16.6, 4.25, 0.82, 1.14, 0.76, 0.86],
  ].forEach(([rx, rz, rs, sx, sy, sz], i) => {
    const rock = new THREE.Mesh(fgRockGeos[i % fgRockGeos.length], mossRockMat);
    rock.position.set(rx, 0.09 * rs, rz);
    rock.scale.set(sx * rs, sy * rs, sz * rs);
    rock.rotation.set(((i % 3) - 1) * 0.08, i * 1.17, (((i + 1) % 3) - 1) * 0.06);
    rock.receiveShadow = true;
    group.add(rock);
  });

  // 案发现场细节：贴地饱满冷月带刺荆棘灌木丛（5 簇严格避开桥柱、渠壁、界碑、主墓碑石阶前献花区与前景铁艺围栏，零穿模零浮空）与倾倒 6 棱铜艺手提灯
  [
    { x: -13.95, z: -2.05, scale: 1.02, seed: 1 },
    { x: -15.65, z: -2.55, scale: 0.94, seed: 2 },
    { x: -12.25, z: -2.92, scale: 0.76, seed: 3 },
    { x: -17.05, z: -2.15, scale: 0.88, seed: 4 },
    { x: -14.90, z: 4.72, scale: 0.78, seed: 5 },
  ].forEach((b) => {
    const br = buildThornyBramblePatch(THREE, tracker, H, pbr, b);
    group.add(br.group);
    if (br.foliage) foliageSwayers.push(br.foliage);
  });

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x855e40,
    normalMap: ironPbr?.normalMap || null,
    roughnessMap: ironPbr?.roughnessMap || null,
    roughness: 0.44,
    metalness: 0.76,
  }));
  const droppedLantern = buildDetailedDroppedLantern(THREE, tracker, copperMat, ironMat, warmGlassTex);
  droppedLantern.position.set(-12.8, 0.105, -0.45);
  droppedLantern.rotation.set(0.18, 0.72, 1.42);
  const droppedLanternShOuter = H.createContactShadowDecal(tracker, { w: 0.72, d: 0.36, opacity: 0.46, y: 0.011, color: 0x0a101e });
  droppedLanternShOuter.position.set(-12.95, 0.011, -0.34);
  droppedLanternShOuter.rotation.y = 0.72;
  const droppedLanternShCore = H.createContactShadowDecal(tracker, { w: 0.46, d: 0.22, opacity: 0.60, y: 0.013, color: 0x060a14 });
  droppedLanternShCore.position.set(-12.95, 0.013, -0.34);
  droppedLanternShCore.rotation.y = 0.72;
  group.add(droppedLanternShOuter, droppedLanternShCore, droppedLantern);
  if (typeof worldTex?.glowDisc === 'function') {
    const dropPoolGeo = tracker.geo(new THREE.CircleGeometry(0.95, 20));
    dropPoolGeo.rotateX(-Math.PI * 0.5);
    const dropPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc66e,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const dropPool = new THREE.Mesh(dropPoolGeo, dropPoolMat);
    dropPool.position.set(-12.82, 0.016, -0.42);
    dropPool.renderOrder = 2;
    group.add(dropPool);
  }

  // 右半区 · 公爵墓园倒角压顶石墙 + 精致鸢尾花矛头卷草锻铁围栏（全石铁挂 PBR）
  const spearBarGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.027, 1.88, 6));
  const barEntries = [];
  const scrollEntries = [];

  const addFenceSegment = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const rotY = Math.atan2(x1 - x0, z1 - z0);

    // 阶梯石墙基脚 + 砌石墙体 + 双坡倒角压顶石
    const baseFoot = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.46, 0.16, len, 0.025), canalWallMat);
    baseFoot.position.set(cx, 0.08, cz);
    baseFoot.rotation.y = rotY;
    baseFoot.receiveShadow = true;

    const baseWall = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.34, 0.40, len, 0.028), canalWallMat);
    baseWall.position.set(cx, 0.32, cz);
    baseWall.rotation.y = rotY;
    baseWall.castShadow = true;
    baseWall.receiveShadow = true;

    const stoneCoping = new THREE.Mesh(createSaddleCopingGeo(THREE, tracker, 0.46, 0.18, len, 0.024), weatheredStoneMat);
    stoneCoping.position.set(cx, 0.50, cz);
    stoneCoping.rotation.y = rotY;
    stoneCoping.castShadow = true;

    // 锻铁顶栏双横梁（夹嵌卷草花饰带）、中横梁与底栏
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.072, 0.065, len)), ironMat);
    topRail.position.set(cx, 2.22, cz);
    topRail.rotation.y = rotY;
    const friezeRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.052, len)), ironMat);
    friezeRail.position.set(cx, 1.84, cz);
    friezeRail.rotation.y = rotY;
    const midRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.05, len)), ironMat);
    midRail.position.set(cx, 0.96, cz);
    midRail.rotation.y = rotY;
    group.add(baseFoot, baseWall, stoneCoping, topRail, friezeRail, midRail);

    const steps = Math.max(2, Math.floor(len / 0.26));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      barEntries.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, rotY });
    }
    // 顶部花饰带精雕对生 S 卷草铁艺（InstancedMesh 合批）
    const scrollCount = Math.max(1, Math.floor(len / 0.56));
    for (let r = 0; r < scrollCount; r++) {
      const t = (r + 0.5) / scrollCount;
      scrollEntries.push({
        x: x0 + (x1 - x0) * t,
        y: 2.03,
        z: z0 + (z1 - z0) * t,
        rotY: rotY + Math.PI * 0.5,
      });
    }
  };

  // 后围栏与西/南围栏（保留主碑视野豁口与通道畅通）
  addFenceSegment(1.6, -3.35, 6.2, -3.35);
  addFenceSegment(13.4, -3.35, 18.6, -3.35);
  addFenceSegment(1.6, -3.35, 1.6, -1.35);
  addFenceSegment(1.6, 2.35, 1.6, 3.85);
  addFenceSegment(1.6, 3.85, 7.6, 3.85);
  addFenceSegment(11.8, 3.85, 18.6, 3.85);

  const barInst = new THREE.InstancedMesh(spearBarGeo, ironMat, barEntries.length);
  const tipInst = new THREE.InstancedMesh(sharedSpearGeo, ironHighlightMat, barEntries.length);
  const scrollInst = new THREE.InstancedMesh(sharedScrollGeo, ironMat, Math.max(1, scrollEntries.length));
  const dummyObj = new THREE.Object3D();
  barEntries.forEach(({ x: bx, z: bz, rotY }, i) => {
    dummyObj.position.set(bx, 1.44, bz);
    dummyObj.rotation.set(0, rotY + Math.PI * 0.5, 0);
    dummyObj.scale.set(1, 1, 1);
    dummyObj.updateMatrix();
    barInst.setMatrixAt(i, dummyObj.matrix);
    dummyObj.position.set(bx, 2.26, bz);
    dummyObj.updateMatrix();
    tipInst.setMatrixAt(i, dummyObj.matrix);
  });
  scrollEntries.forEach(({ x: sx, y: sy, z: sz, rotY }, i) => {
    dummyObj.position.set(sx, sy, sz);
    dummyObj.rotation.set(0, rotY, 0);
    dummyObj.scale.set(0.92, 0.82, 1);
    dummyObj.updateMatrix();
    scrollInst.setMatrixAt(i, dummyObj.matrix);
  });
  barInst.instanceMatrix.needsUpdate = true;
  tipInst.instanceMatrix.needsUpdate = true;
  scrollInst.instanceMatrix.needsUpdate = true;
  group.add(barInst, tipInst, scrollInst);

  // 8 座墓园雕刻石柱墩（倒角基座 + 四面阴槽雕板 + 交替顶饰古典石瓮/哥特石十字）
  const pillarSpecs = [
    { x: 1.6, z: -3.35, finial: 'cross' },
    { x: 6.2, z: -3.35, finial: 'urn' },
    { x: 13.4, z: -3.35, finial: 'urn' },
    { x: 18.6, z: -3.35, finial: 'cross' },
    { x: 1.6, z: -1.35, finial: 'urn' },   // 西入口大门北柱墩
    { x: 1.6, z: 2.35, finial: 'urn' },    // 西入口大门南柱墩
    { x: 7.6, z: 3.85, finial: 'cross' },
    { x: 11.8, z: 3.85, finial: 'cross' },
  ];
  pillarSpecs.forEach((ps) => {
    const pier = buildCarvedStonePier(THREE, tracker, pbr, {
      width: 0.62,
      height: 2.75,
      finial: ps.finial,
      urnGeo: sharedUrnGeo,
    });
    pier.position.set(ps.x, 0, ps.z);
    group.add(pier);
  });

  // 墓园西入口高架卷草锻铁拱冠门楣（横跨北柱 z=-1.35 至南柱 z=+2.35，净高 > 3.1m 无遮挡）
  const gateOverthrow = new THREE.Group();
  gateOverthrow.position.set(1.6, 2.98, 0.50);
  gateOverthrow.rotation.y = Math.PI * 0.5;
  const overArchOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.86, 0.055, 8, 28, Math.PI)), ironMat);
  const overArchInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.58, 0.036, 8, 26, Math.PI)), ironHighlightMat);
  const overCrestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.032, 8, 20)), ironHighlightMat);
  overCrestRing.position.set(0, 1.72, 0);
  const overCrestCross = buildBeveledGothicCross(THREE, tracker, ironHighlightMat, { height: 0.62, armSpan: 0.40, thickness: 0.06 });
  overCrestCross.position.set(0, 2.02, 0);
  gateOverthrow.add(overArchOuter, overArchInner, overCrestRing, overCrestCross);
  [-1.08, -0.58, 0.58, 1.08].forEach((ox) => {
    const sc = new THREE.Mesh(sharedScrollGeo, ironMat);
    const yOnArch = Math.sqrt(Math.max(0.04, 1.72 * 1.72 - ox * ox));
    sc.position.set(ox, yOnArch, 0);
    sc.rotation.z = -ox * 0.55;
    sc.scale.set(0.75, 0.68, 1);
    gateOverthrow.add(sc);
  });
  group.add(gateOverthrow);

  // 墓园西入口半敞哥特卷草锻铁双门扇（向内敞开不阻拦通行）
  [-1.25, 2.25].forEach((mz, idx) => {
    const gateLeaf = buildWroughtIronGateLeaf(THREE, tracker, pbr, {
      width: 1.56,
      minHeight: 2.05,
      maxHeight: 2.58,
      axis: 'z',
      dir: idx === 0 ? 1 : -1,
      spearGeo: sharedSpearGeo,
      scrollGeo: sharedScrollGeo,
    });
    gateLeaf.position.set(1.6, 0, mz);
    gateLeaf.rotation.y = idx === 0 ? -0.95 : 0.85;
    group.add(gateLeaf);
  });

  // 墓园中心主碑与立体哥特哀悼天使雕像（x: 9.8, z: -4.2，倒角大理石哥特尖拱主碑）
  const mainSteleTex = createMainSteleTexture(THREE, tracker, H);
  const monument = buildGrandMonumentAndAngel(THREE, tracker, mainSteleTex, pbr, sharedUrnGeo);
  monument.group.position.set(9.8, 0, -4.2);
  group.add(monument.group);

  // 石雕哥特家族灵堂（Mausoleum）双殿布局：东侧宏伟公爵家族灵堂 + 西侧哥特柱廊墓室（校准比例与北墙/群碑净空零穿模！）
  const eastMausoleum = buildFamilyMausoleum(THREE, tracker, pbr, sharedUrnGeo, {
    x: 16.4,
    z: -6.7,
    rotY: -0.18,
    scale: 0.90,
    inscription: 'MAUSOLEUM DOMUS VESTERIA',
  });
  group.add(eastMausoleum.group);
  mausoleumEmbers.push(eastMausoleum.vigilEmberMat);

  const westMausoleum = buildFamilyMausoleum(THREE, tracker, pbr, sharedUrnGeo, {
    x: 4.2,
    z: -10.15,
    rotY: 0.22,
    scale: 0.72,
    inscription: 'CAPELLA REQUIEM',
  });
  group.add(westMausoleum.group);
  mausoleumEmbers.push(westMausoleum.vigilEmberMat);

  // 错落林立的 16 座精雕欧式哥特尖拱碑、凯尔特环十字碑、盲拱石棺与倒角方尖碑
  // （全面重排净空，与主纪念碑 (9.8,-4.2)、双灵堂、灌木及围栏零穿模！）
  const epitaphTextures = [
    createHeadstoneEpitaphTexture(THREE, tracker, 0, H),
    createHeadstoneEpitaphTexture(THREE, tracker, 1, H),
    createHeadstoneEpitaphTexture(THREE, tracker, 2, H),
  ];
  const tombSpecs = [
    // 开场机位（hero camX=-13.5）直接可见的西岸旧墓地与桥东古十字墓碑群
    { x: -16.15, z: -5.75, type: 'cross', h: 2.02, tilt: 0.04, yaw: 0.12 },
    { x: -13.1, z: -4.8, type: 'arch', h: 1.76, tilt: -0.05, yaw: 0.08 },
    { x: -17.6, z: -8.2, type: 'arch', h: 1.84, tilt: 0.03, yaw: 0.18 },
    { x: -3.4, z: -4.4, type: 'cross', h: 2.05, tilt: -0.03, yaw: -0.22 },
    // 东半区公爵墓园主群碑（严守主纪念碑 x∈[7.15..12.45], z∈[-5.88..-2.42] 与双灵堂完整清晰净距）
    { x: 3.20, z: -4.85, type: 'arch', h: 1.92, tilt: 0.05, yaw: 0.06 },
    { x: 5.35, z: -6.75, type: 'cross', h: 2.15, tilt: -0.03, yaw: 0.04 },
    { x: 5.60, z: -4.95, type: 'sarcophagus', h: 1.05, tilt: 0, yaw: 0.02 },
    { x: 11.75, z: -10.85, type: 'obelisk', h: 2.15, tilt: 0.02, yaw: 0.08 },
    { x: 12.45, z: -6.95, type: 'cross', h: 1.92, tilt: 0.05, yaw: -0.05 },
    { x: 13.05, z: -10.65, type: 'arch', h: 2.02, tilt: -0.04, yaw: -0.08 },
    { x: 20.15, z: -4.45, type: 'obelisk', h: 2.10, tilt: 0.02, yaw: -0.10 },
    { x: 11.1, z: -8.1, type: 'sarcophagus', h: 1.12, tilt: 0, yaw: -0.04 },
    { x: 8.3, z: -8.4, type: 'arch', h: 1.85, tilt: -0.06, yaw: 0.05 },
    { x: 20.15, z: -8.65, type: 'cross', h: 2.05, tilt: 0.04, yaw: -0.14 },
    { x: 9.7, z: -9.85, type: 'arch', h: 1.56, tilt: -0.05, yaw: 0.08 },
    { x: 13.8, z: -2.45, type: 'shrine', h: 1.95, tilt: 0.01, yaw: 0 }, // 献花互动专属哥特石龛碑
  ];
  tombSpecs.forEach((t, idx) => {
    group.add(buildCarvedTombstone(THREE, tracker, pbr, epitaphTextures, sharedUrnGeo, t, idx));
  });

  // 西岸 HIC IACET 主墓碑（-13.1, -4.8）底层石阶前敞亮无遮挡处：饱满多层 3D 立体雪瓷白玫瑰 + 霜雪白百合献花（含接触暗影与丝带，绝不埋进石基或被草灌遮挡）
  const hicIacetBouquet = buildSculptedWhiteFlowerBouquet(THREE, tracker, { scale: 1.18, withShadow: true });
  hicIacetBouquet.name = 'hic_iacet_sculpted_white_bouquet';
  hicIacetBouquet.position.set(-13.05, 0.008, -4.14);
  hicIacetBouquet.rotation.y = 0.24;
  group.add(hicIacetBouquet);

  // 西岸墓坪风化矮石残墙 + 北界连续残石护墙与铁艺矛尖栏（z = -12.6，自然衔接涵洞与北坡雾林，消除地平线断层）
  const addLowRuinedStoneWall = (x0, x1, z, wallH = 0.88, withIronRail = false) => {
    const len = Math.abs(x1 - x0);
    const cx = (x0 + x1) * 0.5;
    const base = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, len, wallH, 0.44, 0.035), canalWallMat);
    base.position.set(cx, wallH * 0.5 - 0.04, z);
    base.receiveShadow = true;
    base.castShadow = true;
    const coping = new THREE.Mesh(createSaddleCopingGeo(THREE, tracker, 0.56, 0.16, len + 0.08, 0.024), weatheredStoneMat);
    coping.rotation.y = Math.PI * 0.5;
    coping.position.set(cx, wallH - 0.04, z);
    group.add(base, coping);

    if (withIronRail) {
      const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.05, 0.055)), ironMat);
      railTop.position.set(cx, wallH + 0.95, z);
      const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.045, 0.05)), ironMat);
      railMid.position.set(cx, wallH + 0.38, z);
      group.add(railTop, railMid);

      const nP = Math.max(4, Math.floor(len / 0.36));
      const picketG = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.98, 5));
      const pInst = new THREE.InstancedMesh(picketG, ironMat, nP);
      const spInst = new THREE.InstancedMesh(sharedSpearGeo, ironHighlightMat, nP);
      const dm = new THREE.Object3D();
      for (let i = 0; i < nP; i++) {
        const px = x0 + ((i + 0.5) / nP) * (x1 - x0);
        dm.position.set(px, wallH + 0.56, z);
        dm.rotation.set(0, 0, 0);
        dm.scale.set(1, 1, 1);
        dm.updateMatrix();
        pInst.setMatrixAt(i, dm.matrix);
        dm.position.set(px, wallH + 1.02, z);
        dm.scale.setScalar(0.82);
        dm.updateMatrix();
        spInst.setMatrixAt(i, dm.matrix);
      }
      pInst.instanceMatrix.needsUpdate = true;
      spInst.instanceMatrix.needsUpdate = true;
      group.add(pInst, spInst);
    }
  };

  // 西岸旧墓地矮青苔围墙（框出开场视觉墓地层次）
  addLowRuinedStoneWall(-18.6, -15.6, -6.5, 0.78, false);
  addLowRuinedStoneWall(-14.3, -12.0, -6.5, 0.68, false);
  // 北缘连绵墓园石护墙 + 锻铁围栏（z = -12.6，紧贴涵洞两翼并绕开雪林小径 x = -2.2..+1.0）
  addLowRuinedStoneWall(-26.5, -12.1, -12.6, 1.02, true);
  addLowRuinedStoneWall(-4.1, -2.1, -12.6, 1.02, true);
  addLowRuinedStoneWall(1.0, 23.8, -12.6, 1.02, true);

  [[-19.2, -12.6], [-12.1, -12.6], [-4.1, -12.6], [-2.1, -12.6], [1.0, -12.6], [9.8, -12.6], [18.5, -12.6]].forEach(([px, pz], idx) => {
    const p = buildCarvedStonePier(THREE, tracker, pbr, {
      width: 0.54,
      height: 2.28,
      finial: idx % 2 === 0 ? 'urn' : 'cross',
      urnGeo: sharedUrnGeo,
    });
    p.position.set(px, 0, pz);
    group.add(p);
  });

  // 北缘浓密冷雾灌篱与暗青松柏林剪影（z = -14.2..-19.2，彻底柔化地平线并留出涵洞上方高架引水渠视野）
  if (H && typeof H.createLayeredFoliageCluster === 'function') {
    const mistHedgeSpecs = [
      { x: -24.5, z: -15.4, w: 6.2, h: 3.8, d: 3.4, style: 'snowPine', col: 0x263e52, seed: 801 },
      { x: -19.2, z: -15.8, w: 6.6, h: 4.1, d: 3.6, style: 'snowPine', col: 0x243b4e, seed: 802 },
      { x: -14.4, z: -15.2, w: 5.2, h: 3.5, d: 3.0, style: 'ivy', col: 0x223846, seed: 803 },
      { x: -3.1, z: -15.4, w: 4.8, h: 3.6, d: 3.2, style: 'snowPine', col: 0x263f54, seed: 804 },
      { x: 3.2, z: -15.6, w: 6.8, h: 4.2, d: 3.6, style: 'snowPine', col: 0x233a4e, seed: 805 },
      { x: 9.6, z: -16.4, w: 7.4, h: 4.4, d: 3.8, style: 'snowPine', col: 0x253c52, seed: 806 },
      { x: 16.2, z: -15.8, w: 7.0, h: 4.2, d: 3.6, style: 'snowPine', col: 0x23384c, seed: 807 },
      { x: 22.8, z: -15.5, w: 6.4, h: 4.0, d: 3.4, style: 'snowPine', col: 0x22364a, seed: 808 },
    ];
    mistHedgeSpecs.forEach((hs) => {
      const hedge = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: hs.style,
        width: hs.w,
        height: hs.h,
        depth: hs.d,
        layers: 6,
        color: hs.col,
        swayAmp: 0.025,
        seed: hs.seed,
        withShadow: false,
      });
      hedge.position.set(hs.x, 1.55, hs.z);
      group.add(hedge);
      foliageSwayers.push(hedge);
    });
  }

  // 墓园清冷月光秋柳（大厂一体雕塑连续谐波板根 + 方案 A 弯曲 3×2 垂帘叶壳 + 精准原坐标与 near.js 接触影对齐，零穿模）
  const trees = [];
  const isSoftwareMode = Boolean(ctx && ctx.isSoftware);
  [
    // 凹根谷精准避让西侧灵堂 (4.2,-10.35) / 东侧主灵堂 (16.25,-6.25) / 方尖碑 (3.05,-7.35)，彻底零穿模
    { x: 6.4, z: -8.6, scale: 1.18, seed: 2, rootValleyAngle: 2.66, crowPerchLocal: null },
    { x: 16.25, z: -10.35, scale: 1.22, seed: 5, rootValleyAngle: -Math.PI * 0.5, crowPerchLocal: [0.0, 4.55, 0.30] },
    { x: 2.15, z: -6.15, scale: 0.96, seed: 8, rootValleyAngle: 1.11, crowPerchLocal: null },
  ].forEach((w) => {
    const wil = buildWeepingWillow(THREE, tracker, H, worldTex, pbr, {
      ...w,
      isSoftware: isSoftwareMode,
    });
    group.add(wil.group);
    trees.push(wil);
  });

  // 西岸林地、中景银白白桦/红枫/冰紫夹道与北缘远林多树种肃穆秋林（严守渠壁/墓碑/灵堂/围栏零穿模！）
  const treeSpecs = [
    { style: 'mapleRed',  x: -18.6,  z: -5.9,   scale: 1.10, seed: 1 },
    { style: 'birch',     x: -15.0,  z: -9.4,   scale: 1.08, seed: 31 },
    { style: 'birchGold', x: -13.2,  z: -7.8,   scale: 1.04, seed: 11 },
    { style: 'iceViolet', x: -12.85, z: -10.85, scale: 1.02, seed: 32 },
    { style: 'birch',     x: -3.45,  z: -8.15,  scale: 1.06, seed: 33 },
    { style: 'iceViolet', x: -3.35,  z: -10.85, scale: 1.02, seed: 36 },
    { style: 'snowPine',  x: -2.5,   z: -6.4,   scale: 1.14, seed: 3 },
    { style: 'birch',     x: 1.15,   z: -8.25,  scale: 1.12, seed: 4 },
    { style: 'spruce',    x: -1.6,   z: -9.5,   scale: 1.28, seed: 5 },
    { style: 'snowPine',  x: 1.45,   z: -11.35, scale: 1.22, seed: 6 },
    { style: 'mapleRed',  x: 2.95,   z: -7.85,  scale: 1.04, seed: 35 },
    { style: 'birchGold', x: 7.85,   z: -11.05, scale: 1.08, seed: 34 },
    { style: 'mapleRed',  x: 21.6,   z: -6.8,   scale: 1.10, seed: 7 },
    { style: 'birchGold', x: 11.8,   z: -13.95, scale: 1.22, seed: 9 },
    { style: 'cedar',     x: -18.5,  z: -9.6,   scale: 1.14, seed: 14 },
    // 北缘远端尖柏与银白秋桦交错剪影（破除水平线，单干与外弯双干均严格远离北墙 z=-12.6！）
    { style: 'cypress',   x: -21.8,  z: -14.8,  scale: 1.12, seed: 21 },
    { style: 'birch',     x: -15.2,  z: -15.4,  scale: 1.06, seed: 22 },
    { style: 'birch',     x: 5.4,    z: -15.2,  scale: 1.16, seed: 23 },
    { style: 'cypress',   x: 14.8,   z: -15.0,  scale: 1.18, seed: 24 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed });
    tr.group.name = `graveyard_tree_${ts.style}_${ts.seed}`;
    tr.group.position.set(ts.x, 0, ts.z);
    group.add(tr.group);
    trees.push(tr);
    // 中近景白桦/红枫/冰紫根际接触阴影 AO + 落叶苔石接地
    if (ts.z >= -12.0 && typeof H.createContactShadowDecal === 'function') {
      const sh = H.createContactShadowDecal(tracker, {
        w: 2.15 * ts.scale,
        d: 1.85 * ts.scale,
        opacity: 0.42,
        y: 0.011,
        color: 0x0b1220,
        shape: 'oval',
      });
      sh.position.set(ts.x, 0.011, ts.z);
      group.add(sh);
    }
  });
  if (typeof H.createGroundScatterCluster === 'function') {
    [
      { x: -15.0, z: -9.4,   type: 'leaves', color: 0xcab06a, count: 14, radius: 1.35, seed: 631 },
      { x: -13.2, z: -7.8,   type: 'leaves', color: 0xd4b25c, count: 14, radius: 1.35, seed: 632 },
      { x: -3.45, z: -8.15,  type: 'leaves', color: 0xcab06a, count: 14, radius: 1.25, seed: 633 },
      { x: 1.15,  z: -8.25,  type: 'leaves', color: 0xcab06a, count: 14, radius: 1.30, seed: 634 },
      { x: 2.95,  z: -7.85,  type: 'leaves', color: 0xb84632, count: 16, radius: 1.35, seed: 635 },
      { x: 7.85,  z: -11.05, type: 'leaves', color: 0xd4b25c, count: 14, radius: 1.35, seed: 636 },
      { x: -3.45, z: -8.05,  type: 'pebbles', color: 0x627082, count: 6, radius: 0.85, seed: 637 },
      { x: 1.15,  z: -8.15,  type: 'pebbles', color: 0x627082, count: 6, radius: 0.85, seed: 638 },
    ].forEach((rs) => {
      const cl = H.createGroundScatterCluster(tracker, {
        type: rs.type,
        count: rs.count,
        radius: rs.radius,
        scale: 0.80,
        color: rs.color,
        seed: rs.seed,
        y: 0.012,
      });
      cl.position.set(rs.x, 0, rs.z);
      group.add(cl);
    });
  }

  // 为左侧雪松(-18.5,-9.6)增补中下层衔接叶簇（柔和冷银月光提亮；西岸(-13.2,-7.8)已升级为银白金叶秋桦，完整展现银白树皮与原生金叶树冠！）
  if (H && typeof H.createLayeredFoliageCluster === 'function') {
    const cedarSkirt = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 3.85,
      height: 2.95,
      depth: 3.45,
      layers: 6,
      color: 0x4e7082,
      swayAmp: 0.032,
      seed: 914,
      withShadow: false,
    });
    cedarSkirt.position.set(-18.5, 2.65, -9.6);
    group.add(cedarSkirt);
    foliageSwayers.push(cedarSkirt);
  }

  // 欧式哥特石灰岩墓园灯柱（共 4 盏 + 后径 1 盏；门侧与神龛道采用暖金烛火形成冷月暖灯电影级对比！）
  const stoneLanterns = [escapeLamp];
  [
    { x: 2.4, z: -2.6, color: 0xffd288, withLight: true, warm: true },
    { x: 7.4, z: -3.1, color: 0xbae6fd, withLight: true, warm: false },
    { x: 12.2, z: -3.1, color: 0xffd288, withLight: false, warm: true },
    { x: 16.2, z: -2.5, color: 0xaad8ff, withLight: true, warm: false },
  ].forEach((lc, idx) => {
    const sl = buildGothicChurchyardLantern(THREE, tracker, worldTex, pbr, lc.warm ? warmGlassTex : coolGlassTex, {
      height: 1.84,
      color: lc.color,
      withLight: lc.withLight,
      phase: idx * 1.4,
    });
    sl.group.position.set(lc.x, 0, lc.z);
    group.add(sl.group);
    stoneLanterns.push(sl);
  });

  // 本场景专属低空流动青灰冷雾层（强化水渠与墓园之间的幽冷悬疑景深）
  const localFogMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0x4b5f7a,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  }));
  const fogBanks = [];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(localFogMat);
    const bx = -15 + i * 6.2;
    sp.position.set(bx, 0.72 + (i % 2) * 0.42, -3.2 + (i % 3) * 1.65);
    sp.scale.set(11.5, 3.1, 1);
    group.add(sp);
    fogBanks.push({ sp, baseX: bx, speed: 0.28 + (i % 3) * 0.14 });
  }

  // 6 只栖息于雕刻石柱墩、枯柳与凯尔特十字碑顶的 3D 寒鸦（同步最新石碑与枯柳坐标）
  const crows = [
    { perchX: 1.6, perchY: 3.45, perchZ: -1.35, phase: 0 },
    { perchX: 6.2, perchY: 3.45, perchZ: -3.35, phase: 1 },
    { perchX: 13.4, perchY: 3.45, perchZ: -3.35, phase: 2 },
    { perchX: 5.35, perchY: 2.66, perchZ: -6.75, phase: 3 },
    { perchX: 12.45, perchY: 2.44, perchZ: -6.95, phase: 4 },
    { perchX: 16.25, perchY: 4.55, perchZ: -10.05, phase: 5 },
  ].map((cfg) => {
    const crow = buildCrowActor(THREE, tracker, cfg);
    group.add(crow.group);
    return crow;
  });

  // 全场墓碑、祭坛石台、灵堂、桥头石柱与铁艺围栏严格植被排斥判定（草束边缘退距石基 >= 0.35m，彻底零穿模！）
  const pointToSegDist2D = (px, pz, x0, z0, x1, z1) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / lenSq)) : 0;
    return Math.hypot(px - (x0 + dx * t), pz - (z0 + dz * t));
  };
  const fenceExcludeSegs = [
    [1.6, -3.35, 6.2, -3.35],
    [13.4, -3.35, 18.6, -3.35],
    [1.6, -3.35, 1.6, -1.35],
    [1.6, 2.35, 1.6, 3.85],
    [1.6, 3.85, 7.6, 3.85],
    [11.8, 3.85, 18.6, 3.85],
    [-18.6, -6.5, -15.6, -6.5],
    [-14.3, -6.5, -12.0, -6.5],
    [-19.5, 3.57, 2.0, 3.57],
  ];
  const rectExclusions = [
    // 白色家族纪念碑祭坛 (graveyard_white_memorial @ 4.55, -2.79) + >= 0.48m 安全余量
    [3.05, 6.05, -3.65, -1.92],
    // 西岸推理线索书卷石祭台与灯柱 (clueGroup @ -14.95, -3.98) — 再退让 >= 0.20m
    [-16.75, -13.45, -5.20, -2.72],
    // 公爵主墓碑三级石阶基座 (9.8, -4.2) — 石阶前缘再退让 +0.26m 保持边界利落
    [6.55, 13.05, -6.45, -1.72],
    // 献花石龛与白色祭坛石台 (13.8, -2.45 / altar z=-1.83)
    [12.45, 15.15, -3.45, -0.88],
    // 东侧公爵家族灵堂 (16.4, -6.7, s=0.90) 与西侧家族灵堂 (4.2, -10.15, s=0.72)
    [13.10, 19.60, -10.00, -3.15],
    [1.80, 6.60, -12.60, -7.45],
    // 利维莫尔镇旧界碑 (-19.1, -1.35) 与雪林小边门 (-0.6, -2.95) — 右侧再退让 >= 0.25m
    [-20.4, -17.65, -2.80, -0.05],
    [-2.75, 1.55, -3.85, -2.05],
  ];
  const bridgeAndLampExclusions = [
    [-11.62, -1.26, 1.15], [-11.62, 1.66, 1.15], [-4.38, -1.26, 1.15], [-4.38, 1.66, 1.15],
    [2.4, -2.6, 0.95], [7.4, -3.1, 0.95], [12.2, -3.1, 0.95], [16.2, -2.5, 0.95],
    [-3.62, -2.78, 0.95], [2.30, 3.26, 0.95], [3.85, 3.24, 1.35],
    [1.6, -3.35, 0.95], [6.2, -3.35, 0.95], [13.4, -3.35, 0.95], [18.6, -3.35, 0.95],
    [1.6, -1.35, 0.95], [1.6, 2.35, 0.95], [7.6, 3.85, 0.95], [11.8, 3.85, 0.95],
  ];
  // 全场 5 簇带刺荆棘灌木丛 + props 层 5 簇冷月灌木球 + HIC IACET 碑前白花束排斥半径（彻底杜绝尖草穿出圆形灌木球中部！）
  const shrubAndBrambleExclusions = [
    [-13.95, -2.05, 1.42],
    [-15.65, -2.55, 1.34],
    [-12.25, -2.92, 1.18],
    [-17.05, -2.15, 1.30],
    [-14.90, 4.72, 1.18],
    [6.40, -6.65, 1.14],
    [2.10, -4.75, 1.14],
    [3.25, 4.88, 1.14],
    [-17.55, -3.72, 1.18],
    [14.75, 4.92, 1.14],
    [-13.05, -4.14, 0.92],
  ];

  const isExcludedFromMeadow = (x, z) => {
    // 1. 引水渠槽 + 渠壁压顶 + 东岸水位标 & 主步道全线 + 前景铁艺矮栏
    if ((x > -12.35 && x < -3.75) || (z > -2.05 && z < 2.88) || z > 2.88) return true;
    // 2. 全部铁艺围栏与矮石墙线脚排斥带（距离 < 0.72m 全清）
    for (let i = 0; i < fenceExcludeSegs.length; i++) {
      const s = fenceExcludeSegs[i];
      if (pointToSegDist2D(x, z, s[0], s[1], s[2], s[3]) < 0.72) return true;
    }
    // 3. 祭坛、灵堂、主碑与门墩矩形包络排斥区
    for (let i = 0; i < rectExclusions.length; i++) {
      const r = rectExclusions[i];
      if (x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]) return true;
    }
    // 4. 全部 16 座古墓碑、石棺、方尖碑基座再退让 >= 0.25m（主墓碑石阶前缘边界利落干净）
    for (let i = 0; i < tombSpecs.length; i++) {
      const t = tombSpecs[i];
      const rx = t.type === 'sarcophagus' ? 2.04 : (t.type === 'shrine' ? 1.50 : 1.48);
      const rz = t.type === 'sarcophagus' ? 1.52 : (t.type === 'shrine' ? 1.62 : 1.38);
      if (Math.abs(x - t.x) < rx && Math.abs(z - t.z) < rz) return true;
    }
    // 5. 桥头 4 根石柱、围栏柱、石灯柱与苔石长椅
    for (let i = 0; i < bridgeAndLampExclusions.length; i++) {
      const c = bridgeAndLampExclusions[i];
      if (Math.hypot(x - c[0], z - c[1]) < c[2]) return true;
    }
    // 6. 全部灌木球与带刺荆棘丛排斥半径（零草叶穿灌木球）
    for (let i = 0; i < shrubAndBrambleExclusions.length; i++) {
      const s = shrubAndBrambleExclusions[i];
      if (Math.hypot(x - s[0], z - s[1]) < s[2]) return true;
    }
    return false;
  };

  // 冷雾野草甸（彻底关闭悬空 2D 五瓣星形纸片白花，仅保留退距合规的柔美弯曲暗青野草束）
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -19.5,
    maxX: 19.5,
    minZ: -9.5,
    maxZ: 2.85,
    count: 340,
    grassColor: 0x2c4842,
    flowerColors: [0xdbeafe, 0xc4b5fd, 0x94a3b8],
    excludePath: isExcludedFromMeadow,
  });
  // 增补近景草叶自然垂弯弧度 + 根部深林绿到尖端霜雾绿柔和渐变（彻底柔化 2× 尖刺纸片感）
  if (meadow && meadow.mesh && meadow.mesh.geometry) {
    const gGeo = meadow.mesh.geometry;
    const gPos = gGeo.attributes && gGeo.attributes.position;
    const gCol = gGeo.attributes && gGeo.attributes.color;
    if (gPos && gPos.count >= 7 && gPos.count % 7 === 0) {
      const bladeCount = gPos.count / 7;
      for (let b = 0; b < bladeCount; b++) {
        const base = b * 7;
        const rx = (gPos.getX(base) + gPos.getX(base + 1)) * 0.5;
        const ry = (gPos.getY(base) + gPos.getY(base + 1)) * 0.5;
        const rz = (gPos.getZ(base) + gPos.getZ(base + 1)) * 0.5;
        const tipX = gPos.getX(base + 6);
        const tipY = gPos.getY(base + 6);
        const tipZ = gPos.getZ(base + 6);
        const bladeH = Math.max(0.05, tipY - ry);
        let dx = tipX - rx;
        let dz = tipZ - rz;
        const dLen = Math.hypot(dx, dz);
        if (dLen > 1e-4) {
          dx /= dLen;
          dz /= dLen;
        } else {
          const ang = (b / bladeCount) * Math.PI * 2;
          dx = Math.cos(ang);
          dz = Math.sin(ang);
        }
        for (let k = 0; k < 7; k++) {
          const vi = base + k;
          const x = gPos.getX(vi);
          const y = gPos.getY(vi);
          const z = gPos.getZ(vi);
          const t = Math.max(0, Math.min(1, (y - ry) / bladeH));
          // 二次抛物线外倾下垂弧度，把僵直尖刺柔化为优雅弯垂草叶
          const archOut = Math.pow(t, 2.15) * 0.088;
          const softY = ry + (y - ry) * (0.84 - 0.14 * Math.pow(t, 1.75));
          gPos.setXYZ(vi, x + dx * archOut, softY, z + dz * archOut);
          if (gCol) {
            // 根部湿润深墨绿 (#0f211e) -> 中段冷苔青 (#22423c) -> 叶尖月影灰绿 (#3e645b)
            const r = 0.048 + t * 0.145;
            const gr = 0.115 + Math.pow(t, 0.88) * 0.255;
            const bl = 0.105 + Math.pow(t, 0.92) * 0.220;
            gCol.setXYZ(vi, r, gr, bl);
          }
        }
      }
      gPos.needsUpdate = true;
      if (gCol) gCol.needsUpdate = true;
      gGeo.computeVertexNormals();
      gGeo.computeBoundingBox();
      gGeo.computeBoundingSphere();
    }
  }
  // 隐藏 H.createWildflowerMeadow 附带的细茎五瓣星形野花网格，避免远近景出现脱离草茎悬空漂浮的星形纸片白花！
  if (meadow && meadow.group && Array.isArray(meadow.group.children)) {
    for (let i = 0; i < meadow.group.children.length; i++) {
      const ch = meadow.group.children[i];
      if (ch && ch.isInstancedMesh && ch !== meadow.mesh) {
        ch.visible = false;
        ch.count = 0;
      }
    }
  }
  group.add(meadow.group);

  // 远景天际线：光滑柔美暗青雾谷远山（零圆锥！）+ 远方哥特公爵府钟楼剪影
  const ridgeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x152036, roughness: 0.96 }));
  const farHillA = new THREE.Mesh(createMistyRidgeGeo(THREE, tracker, { width: 96, depth: 12, maxHeight: 4.6, seed: 5 }), ridgeMat);
  farHillA.position.set(0, 0, -31.8);
  const farHillB = new THREE.Mesh(createMistyRidgeGeo(THREE, tracker, { width: 108, depth: 14, maxHeight: 5.6, seed: 13 }), ridgeMat);
  farHillB.position.set(0, 0, -37.2);
  group.add(farHillA, farHillB);

  const distantSpire = new THREE.Group();
  distantSpire.position.set(-2.5, 0, -29);
  const towerBody = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 3.2, 11.8, 2.4, 0.14), ridgeMat);
  towerBody.position.y = 5.9;
  const towerRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(2.55, 5.4, 8)), ridgeMat);
  towerRoof.position.y = 14.5;
  distantSpire.add(towerBody, towerRoof);
  group.add(distantSpire);

  // ==========================================================================
  // Pass 3 & 4 · 高质量化 & 创意化：两大独创视觉奇观 + 4 个高完成度微交互
  // ==========================================================================

  // --- 创意亮点 1：冰晶宫殿 · 案发现场时间凝滞复盘系统（待机完全隐藏，仅 [E] 激活时显影且半径不越界 z > 2.6） ---
  const deductionGroup = new THREE.Group();
  group.add(deductionGroup);

  const clockMat = createDeductionClockMaterial(THREE, tracker);
  const clockDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(4.4, 4.4)), clockMat);
  clockDisc.rotation.x = -Math.PI * 0.5;
  clockDisc.position.set(-13.0, 0.045, 0.25);
  clockDisc.visible = false;
  deductionGroup.add(clockDisc);

  // ① 干净靴底幽蓝全息足印链（6 枚发光立体鞋印 + 扫描光柱）
  const footprintsGroup = new THREE.Group();
  footprintsGroup.visible = false;
  const bootPrintMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  }));
  const bootBeamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  }));
  const bootCoords = [
    [-14.6, 1.35, -0.35], [-13.9, 0.92, -0.22], [-13.3, 0.72, -0.18],
    [-12.6, 0.44, -0.12], [-12.1, 0.12, -0.05], [-11.8, -0.32, 0.08],
  ];
  const bootMeshes = [];
  bootCoords.forEach(([bx, bz, rot], idx) => {
    const fg = new THREE.Group();
    fg.position.set(bx, 0.06, bz);
    fg.rotation.y = rot;
    const sole = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.46, 0.22)), bootPrintMat);
    sole.rotation.x = -Math.PI * 0.5;
    const heel = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.18, 0.2)), bootPrintMat);
    heel.rotation.x = -Math.PI * 0.5;
    heel.position.x = -0.32;
    const beam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.18, 1.45, 8, 1, true)), bootBeamMat);
    beam.position.y = 0.72;
    fg.add(sole, heel, beam);
    footprintsGroup.add(fg);
    bootMeshes.push({ group: fg, idx });
  });
  deductionGroup.add(footprintsGroup);

  // ② 指向完好荆棘丛的 3D 发光激光推理连线、移尸抛物弧线与悬浮疑点棱镜
  const laserGroup = new THREE.Group();
  laserGroup.visible = false;
  const laserMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0x7dd3fc, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending,
  }));
  const addLaserLink = (p1, p2) => {
    const geo = tracker.geo(new THREE.BufferGeometry().setFromPoints([p1, p2]));
    laserGroup.add(new THREE.Line(geo, laserMat));
  };
  const prismAnchor = new THREE.Vector3(-12.7, 2.35, -0.55);
  addLaserLink(prismAnchor, new THREE.Vector3(-13.95, 0.75, -2.05));
  addLaserLink(prismAnchor, new THREE.Vector3(-15.65, 0.72, -2.55));
  addLaserLink(prismAnchor, new THREE.Vector3(-12.1, 0.2, 0.12));
  addLaserLink(prismAnchor, new THREE.Vector3(-11.8, 0.18, -0.32));

  // 空中搬运移尸抛物虚影弧线
  const arcPts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    arcPts.push(new THREE.Vector3(-15.6 + t * 3.8, 0.25 + Math.sin(t * Math.PI) * 1.95, 1.4 - t * 1.95));
  }
  const arcLine = new THREE.Line(
    tracker.geo(new THREE.BufferGeometry().setFromPoints(arcPts)),
    tracker.mat(new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 }))
  );
  laserGroup.add(arcLine);

  // 悬浮双层冰晶疑点棱镜与荆棘圈选光环
  const prismMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd, emissive: new THREE.Color(0x0284c7), emissiveIntensity: 1.12, roughness: 0.10, transparent: true, opacity: 0.88,
  }));
  const suspectPrism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), prismMat);
  suspectPrism.position.copy(prismAnchor);
  const prismRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.68, 0.028, 8, 28)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending }))
  );
  prismRing.position.copy(prismAnchor);
  const thornCircle = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.95, 1.14, 28)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false }))
  );
  thornCircle.rotation.x = -Math.PI * 0.5;
  thornCircle.position.set(-13.95, 0.08, -2.05);
  laserGroup.add(suspectPrism, prismRing, thornCircle);
  deductionGroup.add(laserGroup);

  // 悬浮冰晶时间微粒系统（130 颗）
  const moteCount = 130;
  const motePos = new Float32Array(moteCount * 3);
  const moteBaseY = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const ang = (i / moteCount) * Math.PI * 2 * 5;
    const rad = 0.4 + ((i * 73) % 100) / 100 * 3.8;
    motePos[i * 3] = -12.4 + Math.cos(ang) * rad;
    moteBaseY[i] = 0.25 + ((i * 37) % 100) / 100 * 3.4;
    motePos[i * 3 + 1] = moteBaseY[i];
    motePos[i * 3 + 2] = 0.2 + Math.sin(ang) * rad * 0.78;
  }
  const moteGeo = tracker.geo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = tracker.mat(new THREE.PointsMaterial({
    color: 0xbae6fd, size: 0.16, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const iceMotes = new THREE.Points(moteGeo, moteMat);
  deductionGroup.add(iceMotes);

  let deductionStage = 0; // 0: 待机, 1: 展开全息靴印, 2: 深入锁定荆棘破绽
  let clockActiveCur = 0.0;

  // --- 创意亮点 2：静止日蚀 · 月影迟滞天穹异象系统 ---
  const eclipseMat = createStaticEclipseMaterial(THREE, tracker);
  const eclipseDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(11.6, 11.6)), eclipseMat);
  eclipseDisc.position.set(9.8, 12.2, -20.5);
  group.add(eclipseDisc);

  const eclipseShaft = H.createVolumetricShaft(tracker, {
    topR: 1.5, botR: 4.4, height: 18, color: 0xa855f7, opacity: 0.04,
  });
  eclipseShaft.mesh.position.set(9.8, 6.4, -4.4);
  eclipseShaft.mesh.rotation.set(0.14, 0, -0.06);
  group.add(eclipseShaft.mesh);

  // 主碑脚下「迟滞重影」暗紫光环
  const lagShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7e22ce, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const lagShadowRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.7, 2.75, 32)), lagShadowMat);
  lagShadowRing.rotation.x = -Math.PI * 0.5;
  lagShadowRing.position.set(9.8, 0.05, -2.5);
  lagShadowRing.visible = false;
  group.add(lagShadowRing);

  let eclipseState = 0; // 0: 潜伏微影, 1: 静止日蚀降临, 2: 深层月影迟滞共鸣
  let eclipseIntensityCur = 0.22;
  let eclipsePulseT = 1.0;

  // --- 微交互 3：古墓献花 · 拂去枯叶敬献白花与悼念烛火 ---
  const shrineGroup = new THREE.Group();
  shrineGroup.position.set(13.8, 0.18, -1.85);
  group.add(shrineGroup);

  // 初始覆盖石台的 12 片 3D 弯折卷曲枯叶（共享锯齿秋叶几何 + 渐变顶点色，彻底告别纯色矩形纸片）
  const dryLeaves = [];
  const dryLeafGeo = createCurledAutumnLeafGeo(THREE, tracker, 0.21, 0.14);
  const dryLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  for (let i = 0; i < 12; i++) {
    const lf = new THREE.Mesh(dryLeafGeo, dryLeafMat);
    const s = 0.86 + (i % 3) * 0.14;
    lf.scale.set(s, 0.9 + (i % 2) * 0.25, s);
    lf.rotation.set(((i % 3) - 1) * 0.09, i * 0.85, (((i + 1) % 3) - 1) * 0.08);
    const ox = -0.45 + (i % 4) * 0.28;
    const oz = -0.18 + Math.floor(i / 4) * 0.18;
    lf.position.set(ox, 0.015 + (i % 2) * 0.010, oz);
    shrineGroup.add(lf);
    dryLeaves.push({ mesh: lf, ox, oz, fly: 0 });
  }

  // 敬献绽放的多层立体白玫瑰与霜雪百合花束 + 双盏悼念白蜡烛（零平片纸花）
  const bouquetGroup = buildSculptedWhiteFlowerBouquet(THREE, tracker, { scale: 1.08, withShadow: true });
  bouquetGroup.position.set(0, 0.002, 0.04);
  bouquetGroup.scale.setScalar(0.001);
  bouquetGroup.visible = false;
  shrineGroup.add(bouquetGroup);

  const candleFlames = [];
  const candleLight = new THREE.PointLight(0xffe4b5, 0.0, 7.5, 1.8);
  candleLight.position.set(0, 0.52, 0.1);
  shrineGroup.add(candleLight);
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.6 }));
  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfde68a }));
  [-0.44, 0.44].forEach((cx) => {
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.05, 0.26, 7)), waxMat);
    wax.position.set(cx, 0.13, 0.08);
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.12, 6)), flameMat);
    fl.position.set(cx, 0.31, 0.08);
    fl.visible = false;
    shrineGroup.add(wax, fl);
    candleFlames.push(fl);
  });
  let flowersOffered = false;
  let flowerGrow = 0;

  // 献花后缓缓升腾的暖白悼念光尘粒子（28 颗）
  const dustCount = 28;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    const a = (i / dustCount) * Math.PI * 2;
    const rad = 0.15 + ((i * 29) % 100) / 100 * 0.55;
    dustPos[i * 3] = Math.cos(a) * rad;
    dustPos[i * 3 + 1] = ((i * 41) % 100) / 100 * 1.4;
    dustPos[i * 3 + 2] = Math.sin(a) * rad;
    dustSeed[i] = ((i * 53) % 100) / 100;
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    color: 0xfef3c7, size: 0.11, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const flowerDust = new THREE.Points(dustGeo, dustMat);
  flowerDust.position.y = 0.18;
  shrineGroup.add(flowerDust);

  // --- 微交互 4：引水渠石桥 · 投放小巧低饱和秋叶测算水流速度（尺寸缩小 65%+ 杜绝大红纸片穿帮） ---
  const floatingLeaves = [];
  const mapleLeafTex = worldTex?.leafSprite?.('maple') || null;
  const mapleLeafMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: mapleLeafTex,
    color: 0x8f5b52,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const mapleLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.16, 0.16, 4, 4));
  const mPos = mapleLeafGeo.attributes.position;
  for (let i = 0; i < mPos.count; i++) {
    const mx = mPos.getX(i);
    const my = mPos.getY(i);
    mPos.setZ(i, (mx * mx + my * my) * 0.65);
  }
  mPos.needsUpdate = true;
  mapleLeafGeo.computeVertexNormals();
  let leafDropCount = 0;

  function spawnFloatingMapleLeaf() {
    const mesh = new THREE.Mesh(mapleLeafGeo, mapleLeafMat);
    mesh.position.set(-8.0 + (Math.random() - 0.5) * 0.8, 1.25, 0.65);
    mesh.rotation.set(-Math.PI * 0.45, Math.random() * Math.PI, 0);
    group.add(mesh);
    floatingLeaves.push({
      mesh,
      phase: 'fall',
      vy: 0,
      driftX: (Math.random() - 0.5) * 0.18,
      age: 0,
      rippled: false,
    });
  }

  // ==========================================================================
  // 权威出口与交互点注册（全部落在 walkBounds 内，默认隐藏所有地面圆环，100% 保留传送门与 [E] 交互）
  // ==========================================================================
  const portalOverrides = {
    town: { x: -18.8, z: 0.4, spawnX: -16.6, spawnZ: 0.6, color: 0xfbbf24, radius: 2.2 },
    manor_escape_night: { x: -0.6, z: -2.1, spawnX: -0.6, spawnZ: -0.5, color: 0x93c5fd, radius: 2.2 },
    road: { x: 18.8, z: 0.4, spawnX: 16.4, spawnZ: 0.6, color: 0xa5b4fc, radius: 2.2 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [-13.5, 0.8];

  // 彻底隐藏全部默认地面出生/传送/交互圆环与浮空菱形（visible = false 且 uOpacity = 0，避免脚下残留发光圈）
  const prepCleanMarker = (mk, x, z, fadeDist) => {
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
    return { mk, x, z, fadeDist, ringMesh };
  };

  const portalMarkerEntries = markers.map((mk, idx) => {
    const pt = portals[idx] || { x: mk.group.position.x, z: mk.group.position.z };
    return prepCleanMarker(mk, pt.x, pt.z, 3.0);
  });

  const interMarkers = [];
  const addInterMarker = (x, y, z, color, activeKey = null) => {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    mk.group.position.set(x, y, z);
    group.add(mk.group);
    const entry = prepCleanMarker(mk, x, z, 1.15);
    entry.activeKey = activeKey;
    interMarkers.push(entry);
  };

  addInterMarker(-11.8, 0.0, 0.8, 0x38bdf8, 'deduction');
  addInterMarker(9.8, 0.0, -1.4, 0xa855f7, 'eclipse');
  addInterMarker(13.8, 0.0, -0.9, 0xfef3c7, 'flowers');
  // 拱桥测流交互标抬升至桥面高度 y = 0.92，严禁埋入桥底 y = 0！
  addInterMarker(-8.0, 0.92, 0.5, 0x60a5fa, null);

  // 希尔维亚双靴实时跟随 Contact AO 接触阴影（紧贴地面 y = groundY + 0.008，opacity = 0.64，彻底消除 2× 放大下靴底发飘感）
  const resolveRoadGroundY = (px, pz) => {
    const onRoadZ = pz >= -1.85 && pz <= 2.65;
    const onLeftOrRightSlab = (px <= -10.95 && px >= -21.5) || (px >= -5.0 && px <= 19.8);
    return (onRoadZ && onLeftOrRightSlab) ? 0.015 : 0.0;
  };
  const playerBootContactShadow = createDualBootContactShadow(THREE, tracker, { opacity: 0.64, scale: 1.0 });
  playerBootContactShadow.name = 'sylvia_dual_boot_contact_shadow';
  playerBootContactShadow.position.set(
    spawns.default[0],
    resolveRoadGroundY(spawns.default[0], spawns.default[1]) + 0.008,
    spawns.default[1]
  );
  group.add(playerBootContactShadow);

  // 罗文 NPC 双靴接触阴影（驻守东岸 (-3.2, 0.7)）
  const rowanBootShadow = createDualBootContactShadow(THREE, tracker, { opacity: 0.62, scale: 1.02 });
  rowanBootShadow.name = 'rowan_dual_boot_contact_shadow';
  rowanBootShadow.position.set(-3.2, resolveRoadGroundY(-3.2, 0.7) + 0.008, 0.7);
  group.add(rowanBootShadow);

  const interactables = [
    {
      id: 'ice_palace_deduction',
      label: '冰晶宫殿 · 案发现场时间凝滞复盘',
      prompt: '按 [E] 展开冰晶宫殿 · 复盘引水渠案发现场',
      x: -11.8,
      z: 0.8,
      radius: 1.85,
      onInteract(api) {
        deductionStage = (deductionStage + 1) % 3;
        if (deductionStage === 1) {
          footprintsGroup.visible = true;
          laserGroup.visible = false;
          this.prompt = '按 [E] 深入冰晶宫殿推演 · 锁定荆棘与移尸破绽';
          api.playSfx('crystal');
          api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 5.0, x: -11.8, y: 3.2, z: 0.8 });
          api.notify(
            '【冰晶宫殿 · 时间凝滞】昨夜整晚落雨，林道尽是湿泥；可重构出的靴印干干净净，竟不带半分泥渍——死者绝不是自己走进灌木后的。',
            5200
          );
        } else if (deductionStage === 2) {
          footprintsGroup.visible = true;
          laserGroup.visible = true;
          this.prompt = '按 [E] 收束冰晶宫殿思维空间';
          api.playSfx('magic');
          api.playSfx('crystal');
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.4, x: -12.7, y: 3.8, z: -0.6 });
          api.notify(
            '【推演加深 · 荆棘破绽】另一侧全是密刺荆棘，他的裤脚却完好无损。尸体是被人从别处搬来伪装兽袭的……而身侧那名深褐发色的侍卫，听完只极轻地笑了一下。',
            5600
          );
        } else {
          footprintsGroup.visible = false;
          laserGroup.visible = false;
          this.prompt = '按 [E] 展开冰晶宫殿 · 复盘引水渠案发现场';
          api.playSfx('chime');
          api.notify(
            '【收束冰晶宫殿】六岁的公爵千金，本不该对一具尸体流露出过多兴致。先把这帧画面封存进意识长廊的最深处吧。',
            4400
          );
        }
      },
    },
    {
      id: 'static_eclipse_omen',
      label: '静止日蚀 · 凝视月影迟滞异象',
      prompt: '按 [E] 仰望墓园夜空 · 窥视静止日蚀异象',
      x: 9.8,
      z: -1.4,
      radius: 1.95,
      onInteract(api) {
        eclipseState = (eclipseState + 1) % 3;
        eclipsePulseT = 0.0;
        api.playSfx('bell');
        api.playSfx('wind');
        if (eclipseState > 0) {
          crows.forEach((c) => { c.flightT = 0.001; });
          api.triggerAtmospherePulse({ color: 0xa855f7, intensity: 6.2, x: 9.8, y: 7.5, z: -4.2 });
          if (eclipseState === 1) {
            this.prompt = '按 [E] 深入凝视静止日蚀 · 映现月影迟滞破绽';
            api.notify(
              '【静止日蚀 · 白昼里的夜】墨黑日轮骤然吞没银月，群鸦惊起！「借月影者，月影亦借其身，其影迟于其身半拍，直至下一次月升。」',
              5600
            );
          } else {
            this.prompt = '按 [E] 移开视线 · 令日蚀异象隐入浓雾';
            api.notify(
              '【月影迟滞 · 破绽重现】银紫日冕脉冲穿透冷雾——正午长街阳光回落的那一瞬，他的手已离开剑柄，地面的影手却慢了整整半拍！',
              5600
            );
          }
        } else {
          this.prompt = '按 [E] 仰望墓园夜空 · 窥视静止日蚀异象';
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.2, x: 9.8, y: 5.2, z: -4.2 });
          api.notify(
            '银紫日冕渐渐隐入浓雾，群鸦重归碑顶寂静。影子不会站上证人席，能定夺结局的，从来只有冷静与准备。',
            4600
          );
        }
      },
    },
    {
      id: 'grave_white_flowers',
      label: '古墓献花 · 拂叶敬献白花',
      prompt: '按 [E] 拂去碑前枯叶 · 敬献白玫瑰与铃兰',
      x: 13.8,
      z: -0.9,
      radius: 1.85,
      onInteract(api) {
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xfef3c7, intensity: 3.4, x: 13.8, y: 1.6, z: -1.6 });
        if (!flowersOffered) {
          flowersOffered = true;
          bouquetGroup.visible = true;
          candleFlames.forEach((f) => { f.visible = true; });
          dryLeaves.forEach((dl) => { dl.fly = 0.001; });
          this.prompt = '按 [E] 轻拂碑前霜叶 · 静默致哀';
          api.notify(
            '轻拂去碑前湿冷的枯叶，一束晶莹的白玫瑰与北极铃兰悄然绽放，暖白烛火映亮了风化碑文。愿长眠之人今夜安宁。',
            4800
          );
        } else {
          api.notify(
            '你再次拢起袖口拂去飘落的霜叶，白花微微颤动，烛火在冷雾中平稳摇曳。无须多言，心意已足够清晰。',
            4200
          );
        }
      },
    },
    {
      id: 'canal_leaf_flow_test',
      label: '引水渠石桥 · 投叶测算流速',
      prompt: '按 [E] 从石桥投下枫叶 · 测算引水渠流速',
      x: -8.0,
      z: 0.5,
      radius: 1.75,
      onInteract(api) {
        leafDropCount++;
        spawnFloatingMapleLeaf();
        api.playSfx('water');
        if (leafDropCount === 1) {
          api.notify(
            '鲜红枫叶自石桥坠入深渠，顺流平稳漂向下游。你在心中默数：流速约 1.15 米/秒——足以冲淡落雨痕迹，却抹不掉搬移尸体的破绽。',
            5200
          );
        } else if (leafDropCount === 2) {
          api.notify(
            '第二片枫叶掠过桥洞水流。父亲曾答应等西林引水渠修好，就把南花园那块半死不活的草地重种一遍……可先来到这里的，却是暗涌。',
            5200
          );
        } else {
          api.notify(
            `第 ${leafDropCount} 次投叶复核：水流自北侧石拱涵洞稳定南下，昨夜涉水过渠的可能已可彻底排除。`,
            4400
          );
        }
      },
    },
  ];

  // NPC 彩蛋：罗文（驻守引水渠东岸，神色安静克制）
  const npcs = [
    {
      spriteId: 'rowan',
      name: '罗文',
      x: -3.2,
      z: 0.7,
      facing: -1,
      height: 2.4,
      greeting: '二小姐，西林引水渠刚修好，夜里雾重路滑，还是别在灌木和墓园一带久留。……您的记性一向好得惊人，但有些影子，不妨当作雾气晃了眼。',
    },
  ];

  // ==========================================================================
  // 实时帧动画更新循环 update(dt, elapsed, env)
  // ==========================================================================
  function update(dt, elapsed, env) {
    const safeDt = Math.min(dt, 0.08);
    const wind = env.windStrength || 0.25;

    // 1. 希尔维亚双靴 Contact AO 实时紧贴地面跟随 + 彻底隐藏默认地面出生/传送/交互光环
    const pX = typeof env.playerX === 'number' ? env.playerX : spawns.default[0];
    const pZ = typeof env.playerZ === 'number' ? env.playerZ : spawns.default[1];
    playerBootContactShadow.position.set(pX, resolveRoadGroundY(pX, pZ) + 0.008, pZ);
    if (gentleDewOverlay && gentleDewOverlay.userData && typeof gentleDewOverlay.userData.update === 'function') {
      gentleDewOverlay.userData.update(elapsed, env);
    }

    for (let i = 0; i < portalMarkerEntries.length; i++) {
      const pe = portalMarkerEntries[i];
      pe.mk.group.visible = false;
      if (pe.ringMesh) pe.ringMesh.material.uniforms.uOpacity.value = 0;
    }
    for (let i = 0; i < interMarkers.length; i++) {
      const ie = interMarkers[i];
      const forced = (ie.activeKey === 'deduction' && deductionStage > 0)
        || (ie.activeKey === 'eclipse' && eclipseState > 0);
      ie.mk.group.visible = forced;
      if (forced) {
        ie.mk.update(elapsed);
        if (ie.ringMesh) ie.ringMesh.material.uniforms.uOpacity.value *= 0.65;
      } else if (ie.ringMesh) {
        ie.ringMesh.material.uniforms.uOpacity.value = 0;
      }
    }

    // 2. 引水渠 3A 水面、沿岸灯柱倒影昼夜联动与投叶流速物理漂流
    const lanternEnvGain = THREE.MathUtils.clamp(
      0.26 + (env.duskFactor || 0) * 0.68 + (env.nightFactor || 0) * 0.94 + (env.fogDensity || 0) * 0.14,
      0.22,
      1.26
    );
    const canalLanternUniform = water.uniforms && water.uniforms.uLanternPos && water.uniforms.uLanternPos.value;
    if (Array.isArray(canalLanternUniform)) {
      for (let i = 0; i < canalWaterLanternSpecs.length && i < canalLanternUniform.length; i++) {
        const sp = canalWaterLanternSpecs[i];
        const flick = 0.94 + 0.06 * Math.sin(elapsed * 5.2 + sp.phase);
        canalLanternUniform[i].w = sp.baseIntensity * lanternEnvGain * flick;
      }
    }
    water.update(elapsed, env);

    for (let i = floatingLeaves.length - 1; i >= 0; i--) {
      const fl = floatingLeaves[i];
      fl.age += safeDt;
      if (fl.phase === 'fall') {
        fl.vy -= 4.8 * safeDt;
        fl.mesh.position.y += fl.vy * safeDt;
        fl.mesh.position.x += Math.sin(fl.age * 5.0) * 0.35 * safeDt;
        fl.mesh.rotation.z += safeDt * 2.1;
        if (fl.mesh.position.y <= -0.52) {
          fl.mesh.position.y = -0.52;
          fl.phase = 'float';
          fl.mesh.rotation.x = -Math.PI * 0.5;
          if (!fl.rippled) {
            fl.rippled = true;
            if (typeof water.triggerWave === 'function') {
              water.triggerWave(fl.mesh.position.x, fl.mesh.position.z, { strength: 1.15 });
            } else if (typeof water.triggerRipple === 'function') {
              water.triggerRipple(0.5, 0.36);
            }
          }
        }
      } else {
        fl.mesh.position.z += 1.48 * safeDt;
        fl.mesh.position.x += Math.sin(elapsed * 2.4 + i) * 0.14 * safeDt + fl.driftX * safeDt;
        fl.mesh.position.y = -0.52 + Math.sin(elapsed * 3.5 + fl.mesh.position.z) * 0.025;
        fl.mesh.rotation.z += safeDt * 0.55;
        if (fl.mesh.position.z > 11.2 || fl.age > 14) {
          group.remove(fl.mesh);
          floatingLeaves.splice(i, 1);
        }
      }
    }

    // 3. 植被、枯柳垂丝、藤蔓灌丛、灵堂长明烛影与哥特石灯联动昼夜天气
    for (const tr of trees) tr.update(elapsed, env);
    for (const sl of stoneLanterns) sl.update(elapsed, env);
    for (const fs of foliageSwayers) {
      if (fs && typeof fs.update === 'function') fs.update(elapsed, env);
    }
    for (let mi = 0; mi < mausoleumEmbers.length; mi++) {
      mausoleumEmbers[mi].opacity = 0.45 + 0.26 * (env.nightFactor || 0.5) + 0.12 * Math.sin(elapsed * 5.2 + mi * 2.3);
    }
    meadow.update(elapsed, env);
    const townFlicker = 0.94 + 0.06 * Math.sin(elapsed * 6.8);
    const lanternLvl = 0.42 + (env.nightFactor || 0) * 0.75 + (env.duskFactor || 0) * 0.52 + (env.fogDensity || 0) * 0.22;
    townBulbMat.emissiveIntensity = Math.min(1.18, lanternLvl * 0.88 * townFlicker);
    townLight.intensity = Math.min(1.52, lanternLvl * 1.32 * townFlicker);
    townHaloMat.opacity = Math.min(0.42, lanternLvl * 0.30 * townFlicker);
    roadBulbMat.emissiveIntensity = Math.min(1.14, lanternLvl * 0.84 * townFlicker);
    roadLight.intensity = Math.min(1.42, lanternLvl * 1.24 * townFlicker);
    roadHaloMat.opacity = Math.min(0.40, lanternLvl * 0.28 * townFlicker);

    localFogMat.opacity = 0.12 + (env.fogDensity || 0.35) * 0.24 + (env.nightFactor || 0) * 0.06;
    for (const fb of fogBanks) {
      fb.sp.position.x = fb.baseX + Math.sin(elapsed * fb.speed * (0.6 + wind) + fb.baseX) * 2.4;
    }

    // 4. 创意亮点 1：冰晶宫殿旋转时钟刻盘（待机 uActive = 0 完全隐形，[E] 激活时绽放）
    const targetClock = deductionStage === 0 ? 0.0 : deductionStage === 1 ? 0.82 : 1.0;
    clockActiveCur += (targetClock - clockActiveCur) * (1 - Math.exp(-safeDt * 4.5));
    clockDisc.visible = clockActiveCur > 0.01;
    if (clockDisc.visible) {
      clockMat.uniforms.uTime.value = elapsed;
      clockMat.uniforms.uActive.value = clockActiveCur;
      clockMat.uniforms.uStage.value = deductionStage === 2 ? 1.0 : deductionStage === 1 ? 0.5 : 0.0;
    }

    const targetMoteOp = deductionStage === 0 ? 0.0 : deductionStage === 1 ? 0.72 : 0.95;
    moteMat.opacity += (targetMoteOp - moteMat.opacity) * (1 - Math.exp(-safeDt * 4.0));
    if (moteMat.opacity > 0.02) {
      const posAttr = moteGeo.attributes.position;
      for (let i = 0; i < moteCount; i++) {
        const yOff = Math.sin(elapsed * (deductionStage === 2 ? 0.35 : 0.6) + i * 0.9) * 0.22;
        posAttr.array[i * 3 + 1] = moteBaseY[i] + yOff;
      }
      posAttr.needsUpdate = true;
      iceMotes.rotation.y = elapsed * (deductionStage === 2 ? 0.04 : 0.08);
    }
    if (footprintsGroup.visible) {
      bootMeshes.forEach(({ group: bg, idx }) => {
        bg.position.y = 0.06 + Math.sin(elapsed * 2.8 - idx * 0.55) * 0.02;
      });
    }
    if (laserGroup.visible) {
      suspectPrism.rotation.y = elapsed * 1.35;
      suspectPrism.position.y = 2.35 + Math.sin(elapsed * 2.1) * 0.14;
      prismRing.rotation.x = Math.PI * 0.4 + Math.sin(elapsed * 1.1) * 0.25;
      prismRing.rotation.y = -elapsed * 0.9;
      prismRing.position.y = suspectPrism.position.y;
      thornCircle.scale.setScalar(1.0 + Math.sin(elapsed * 3.2) * 0.07);
    }

    // 5. 创意亮点 2：静止日蚀、银紫光柱、月影迟滞环与 6 只寒鸦惊飞回巢
    const targetEc = eclipseState === 0 ? 0.24 : eclipseState === 1 ? 0.92 : 1.0;
    eclipseIntensityCur += (targetEc - eclipseIntensityCur) * (1 - Math.exp(-safeDt * 3.2));
    eclipsePulseT = Math.min(1.0, eclipsePulseT + safeDt * 0.55);
    eclipseMat.uniforms.uTime.value = elapsed;
    eclipseMat.uniforms.uIntensity.value = eclipseIntensityCur;
    eclipseMat.uniforms.uPulse.value = eclipsePulseT;
    eclipseDisc.scale.setScalar(eclipseState === 0 ? 0.88 : 1.0 + Math.sin(elapsed * 1.6) * 0.03);

    const shaftOp = eclipseState === 0
      ? 0.04 + (env.nightFactor || 0) * 0.05
      : (eclipseState === 1 ? 0.24 : 0.34) + Math.sin(elapsed * 2.2) * 0.04;
    eclipseShaft.setState(eclipseState === 2 ? 0xc084fc : 0xa855f7, shaftOp, elapsed);

    const targetLagOp = eclipseState === 0 ? 0.0 : eclipseState === 1 ? 0.42 : 0.65;
    lagShadowMat.opacity += (targetLagOp - lagShadowMat.opacity) * (1 - Math.exp(-safeDt * 3.6));
    lagShadowRing.visible = lagShadowMat.opacity > 0.01;
    // 刻意制造「迟于其身半拍」的迟滞摆动投影
    lagShadowRing.position.x = 9.8 + Math.sin(elapsed * 0.9 - 0.55) * 0.45;
    lagShadowRing.scale.setScalar(1.0 + Math.sin(elapsed * 2.1) * 0.08);

    // 寒鸦日常微动 / 日蚀惊飞旋绕一圈再落回原枝
    for (const c of crows) {
      if (c.flightT >= 0) {
        c.flightT += safeDt * 0.24;
        if (c.flightT >= 1.0) {
          c.flightT = -1;
          c.group.position.copy(c.perch);
          c.group.rotation.set(0, 0, 0);
          c.wingL.rotation.z = -0.35;
          c.wingR.rotation.z = 0.35;
        } else {
          const arc = Math.sin(c.flightT * Math.PI);
          const ang = c.flightT * Math.PI * 2 + c.phase * 1.05;
          c.group.position.set(
            c.perch.x + Math.sin(ang) * c.orbitRadius * arc,
            c.perch.y + arc * c.orbitHeight,
            c.perch.z + (Math.cos(ang) - 1) * c.orbitRadius * 0.65 * arc
          );
          c.group.rotation.y = Math.atan2(Math.cos(ang), -Math.sin(ang));
          const flap = Math.sin(elapsed * 18.0 + c.phase * 2.0) * 0.85;
          c.wingL.rotation.z = flap;
          c.wingR.rotation.z = -flap;
        }
      } else {
        c.headGroup.rotation.y = Math.sin(elapsed * 0.9 + c.phase * 2.1) * 0.42;
        c.headGroup.rotation.z = Math.cos(elapsed * 0.65 + c.phase) * 0.12;
        const twitch = Math.pow(Math.max(0, Math.sin(elapsed * 0.55 + c.phase * 1.7)), 14) * 0.32;
        c.wingL.rotation.z = -0.36 + twitch;
        c.wingR.rotation.z = 0.36 - twitch;
      }
    }

    // 6. 微交互 3：枯叶被拂散动画、白花束生长绽放、暖白光尘升腾与悼念烛火摇曳
    if (flowersOffered) {
      flowerGrow = Math.min(1.0, flowerGrow + safeDt * 2.4);
      bouquetGroup.scale.setScalar(0.001 + flowerGrow * 0.999);
      bouquetGroup.rotation.y = Math.sin(elapsed * 1.2) * 0.06;
      candleLight.intensity = 1.65 + Math.sin(elapsed * 9.2) * 0.25;
      candleFlames.forEach((f, idx) => {
        f.scale.set(1, 0.88 + 0.24 * Math.sin(elapsed * 11.5 + idx * 1.8), 1);
      });
      dustMat.opacity = Math.min(0.82, flowerGrow * 0.78);
      const dAttr = dustGeo.attributes.position;
      for (let i = 0; i < dustCount; i++) {
        dAttr.array[i * 3 + 1] = ((elapsed * 0.36 + dustSeed[i]) % 1.0) * 1.65;
      }
      dAttr.needsUpdate = true;
      flowerDust.rotation.y = elapsed * 0.35;
    }
    for (const dl of dryLeaves) {
      if (dl.fly > 0 && dl.fly < 1.6) {
        dl.fly += safeDt;
        dl.mesh.position.x = dl.ox + dl.fly * (dl.ox >= 0 ? 0.9 : -0.9);
        dl.mesh.position.y = 0.02 + Math.sin(Math.min(1, dl.fly) * Math.PI) * 0.55;
        dl.mesh.position.z = dl.oz + dl.fly * 0.45;
        dl.mesh.rotation.x += safeDt * 2.8;
        dl.mesh.rotation.y += safeDt * 3.6;
        dl.mesh.rotation.z += safeDt * 4.2;
        dl.mesh.visible = dl.fly < 1.35;
      }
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["graveyard_manor"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["graveyard_manor"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/graveyard_manor/far.js
 * 白昼里的夜 · 西林引水渠与公爵墓园（graveyard_manor）— 远景增强层
 *
 * 规范约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - R1: 挂载手绘全景弧幕 assets/world3d/backdrops/graveyard_manor_far.webp（银月高架古引水渠与薄雾墓林）
 *         精准校准地平线与仰角，使满银月、双层石拱高架引水渠与大理石墓殿在树冠与石碑上方壮阔呈现
 *   - R1: 可逆掩隐原场景 z <= -28 处遮挡弧幕的纯色远山墙（farHillA/farHillB at z=-31.8/-37.2）、粗糙尖塔占位组与旧圆锥（绝不触碰静止日蚀盘/墓碑/引水渠/建筑/出口/交互，dispose 100% 复原）
 *   - R1/R7: 同心弧面轻透银蓝幽雾林岭 + 慢速漂移苍蓝月雾云带 + 远方水渠银月反光细带 + 远空银蓝幽雾微尘与月光斜柱
 *   - 零新增 PointLight；update() 零每帧 GC；无 DOM 时 makeSafeCanvas 优雅退化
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
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 确保多层远景在任意视角与相机横移下永不穿模或互相相交。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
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
 * 绘制银蓝幽雾墓林山脊与连绵石拱引水渠剪影贴图（四周柔边羽化，绝无硬矩形边）
 */
function createAqueductMistRidgeTex(THREE, tracker, {
  seed = 203,
  baseYRatio = 0.60,
  ridgeAmp = 0.24,
  ridgeColor = '#2a3d66',
  mistColor = '#8fb6e8',
  rimColor = '#d4e8ff',
  mistOpacity = 0.78,
  drawAqueduct = false,
  drawCypressAndObelisks = false,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 连续起伏的远山林岭轮廓 y(x)（中央略低让出全景高架渠与银月视野，两侧抬升包裹墓林）
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 2.5 + seed * 0.41) * 0.22 +
      Math.sin(u * Math.PI * 6.5 + seed * 1.19) * 0.12 +
      Math.cos(u * Math.PI * 13.0 + seed * 2.31) * 0.05;
    // 左右翼林岭略高，中左河谷微陷以呼应引水渠峡谷地形
    const valleyDip = -0.32 * Math.exp(-Math.pow((u - 0.36) / 0.18, 2));
    const rightHill = 0.42 * Math.exp(-Math.pow((u - 0.80) / 0.20, 2));
    const leftHill = 0.30 * Math.exp(-Math.pow((u - 0.14) / 0.16, 2));
    elev += valleyDip + rightHill + leftHill;

    const y = h * (baseYRatio - Math.max(-0.22, Math.min(0.44, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.18, Math.min(h * 0.84, y));
  }

  // 山岭主剪影体
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.18, 0, h);
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.50, ridgeColor);
  bodyGrad.addColorStop(0.84, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(143, 182, 232, 0.0)');
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 银月空气散射山脊微光轮廓边
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.30;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // 2. 可选：远处连绵石拱古引水渠低对比剪影（横贯左侧至中谷，呼应西林引水渠上游延伸）
  if (drawAqueduct) {
    ctx.save();
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.54;
    const deckStartX = w * 0.08;
    const deckEndX = w * 0.62;
    const spanCount = 9;
    const spanW = (deckEndX - deckStartX) / spanCount;

    // 倾斜递远的渡槽顶梁
    ctx.beginPath();
    ctx.moveTo(deckStartX, h * 0.42);
    ctx.lineTo(deckEndX, h * 0.54);
    ctx.lineTo(deckEndX, h * 0.59);
    ctx.lineTo(deckStartX, h * 0.49);
    ctx.closePath();
    ctx.fill();

    // 连绵桥墩与石拱券
    for (let i = 0; i <= spanCount; i++) {
      const t = i / spanCount;
      const px = deckStartX + t * (deckEndX - deckStartX);
      const topY = h * (0.48 + t * 0.10);
      const pierW = (11 - t * 4.2);
      ctx.fillRect(px - pierW * 0.5, topY, pierW, h - topY);

      if (i < spanCount) {
        const nextTopY = h * (0.48 + ((i + 1) / spanCount) * 0.10);
        const midX = px + spanW * 0.5;
        const archR = spanW * 0.40;
        const archY = (topY + nextTopY) * 0.5 + archR * 0.25;
        ctx.beginPath();
        ctx.moveTo(px + pierW * 0.4, topY);
        ctx.lineTo(px + spanW - pierW * 0.4, nextTopY);
        ctx.lineTo(px + spanW - pierW * 0.4, archY + archR * 0.72);
        ctx.arc(midX, archY + archR * 0.72, archR, 0, Math.PI, true);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 渡槽顶部极淡银月边缘高光
    ctx.strokeStyle = rimColor;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(deckStartX, h * 0.42);
    ctx.lineTo(deckEndX, h * 0.54);
    ctx.stroke();
    ctx.restore();
  }

  // 3. 可选：远方尖柏林与墓园方尖碑微剪影（右侧与谷缘点缀，冷冽克制）
  if (drawCypressAndObelisks) {
    ctx.save();
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.58;
    const spireCoords = [
      { u: 0.11, h: 30, w: 6, kind: 'cypress' },
      { u: 0.16, h: 38, w: 7, kind: 'cypress' },
      { u: 0.22, h: 26, w: 5, kind: 'cypress' },
      { u: 0.56, h: 24, w: 5, kind: 'cypress' },
      { u: 0.64, h: 34, w: 6, kind: 'cypress' },
      { u: 0.71, h: 42, w: 6, kind: 'obelisk' },
      { u: 0.77, h: 36, w: 7, kind: 'cypress' },
      { u: 0.84, h: 46, w: 7, kind: 'obelisk' },
      { u: 0.90, h: 32, w: 6, kind: 'cypress' },
    ];
    for (let i = 0; i < spireCoords.length; i++) {
      const sc = spireCoords[i];
      const sx = Math.floor(sc.u * w);
      const base = ridgeYs[Math.min(w - 1, sx)] + 10;
      ctx.beginPath();
      if (sc.kind === 'obelisk') {
        ctx.moveTo(sx - sc.w * 0.7, base + 14);
        ctx.lineTo(sx - sc.w * 0.45, base - sc.h * 0.75);
        ctx.lineTo(sx, base - sc.h);
        ctx.lineTo(sx + sc.w * 0.45, base - sc.h * 0.75);
        ctx.lineTo(sx + sc.w * 0.7, base + 14);
      } else {
        ctx.moveTo(sx - sc.w, base + 14);
        ctx.quadraticCurveTo(sx - sc.w * 0.85, base - sc.h * 0.48, sx, base - sc.h);
        ctx.quadraticCurveTo(sx + sc.w * 0.85, base - sc.h * 0.48, sx + sc.w, base + 14);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  // 4. 绵软飘散的苍蓝谷底柔雾带（多层横向椭圆软雾）
  for (let i = 0; i < 32; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.34);
    const rx = 74 + rng() * 148;
    const ry = 18 + rng() * 32;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.52, mistColor);
    g.addColorStop(1.0, 'rgba(143, 182, 232, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.18);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. 四周柔边遮罩（destination-in 确保绝无生硬矩形边）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.11, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.89, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.14, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.82, 'rgba(255,255,255,1)');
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
 * 绘制无缝水平循环的苍蓝月雾云带贴图（供高空月雾与低空谷雾漫游使用）
 */
function createSeamlessMoonMistTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusterCount = 12;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 60;
    const baseCy = h * (0.34 + rng() * 0.36);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 40,
        rx: 46 + rng() * 84,
        ry: 14 + rng() * 24,
        alpha: 0.14 + rng() * 0.22,
        silver: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 冷蓝幽雾主体层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.15);
      ctx.scale(1, p.ry / p.rx);
      const gMain = ctx.createRadialGradient(0, 0, p.rx * 0.06, 0, 0, p.rx);
      gMain.addColorStop(0.0, `rgba(218, 236, 255, ${(p.alpha * 1.0).toFixed(3)})`);
      gMain.addColorStop(0.55, `rgba(130, 172, 224, ${(p.alpha * 0.56).toFixed(3)})`);
      gMain.addColorStop(1.0, 'rgba(130, 172, 224, 0)');
      ctx.fillStyle = gMain;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 银月受光底缘细镶边
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.28);
      ctx.scale(1, (p.ry * 0.65) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.04, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(232, 244, 255, ${(p.alpha * p.silver * 0.68).toFixed(3)})`);
      gRim.addColorStop(0.58, `rgba(165, 200, 245, ${(p.alpha * p.silver * 0.26).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(165, 200, 245, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.22, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.78, 'rgba(255,255,255,1)');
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
 * 构建远方水渠银月反光细带（GLSL Shader）
 * 沿西林引水渠上游（x = -8.0, z: -13.2 ~ -34.2, y = -0.525）向谷底延伸，
 * 在涵洞拱门背后映出冷冽起伏的银月水光，无缝衔接远景高架古引水渠。
 */
function createFarAqueductSilverBand(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(7.2, 21.0, 1, 1));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.3 },
      uMoonStrength: { value: 0.92 },
      uWaterDeep: { value: new THREE.Color(0x07182c) },
      uMoonReflect: { value: new THREE.Color(0xcde6ff) },
      uMistTint: { value: new THREE.Color(0x6d98cf) },
      uOpacity: { value: 0.82 },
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
      uniform float uWind;
      uniform float uMoonStrength;
      uniform vec3 uWaterDeep;
      uniform vec3 uMoonReflect;
      uniform vec3 uMistTint;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        float distFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float sideFade = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);

        float spd = 0.72 + uWind * 1.1;
        float flow = vWorldPos.z * 2.4 - uTime * (2.6 * spd);
        float rippleA = sin(flow + sin(vWorldPos.x * 1.1) * 1.2);
        float rippleB = cos(vWorldPos.z * 4.8 - uTime * (3.4 * spd) + vWorldPos.x * 1.6);
        float wave = 0.5 + 0.3 * rippleA + 0.2 * rippleB;

        // 渠心纤细蜿蜒的银月反光丝带
        float cx = (vUv.x - 0.5) + rippleA * 0.035;
        float silverRibbon = exp(-cx * cx * 26.0) * smoothstep(0.44, 0.94, wave);
        float microGlint = exp(-cx * cx * 62.0) * smoothstep(0.70, 0.98, 0.5 + 0.5 * sin(vWorldPos.z * 6.2 - uTime * 3.8));
        float mistBand = exp(-pow((vUv.y - 0.28) * 3.2, 2.0));

        vec3 col = mix(uWaterDeep, uMistTint, 0.25 + 0.38 * (1.0 - vUv.y));
        col += uMoonReflect * (silverRibbon * 0.88 + microGlint * 0.65) * uMoonStrength;
        col += uMistTint * mistBand * 0.24;

        float alpha = distFade * sideFade * clamp(uOpacity * (0.50 + silverRibbon * 0.42 + mistBand * 0.16), 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(-8.0, -0.525, -23.7);
  return { mesh, material: mat };
}

/**
 * 构建远空与谷雾上方的苍蓝幽雾微尘/月光星尘（GLSL Points，零每帧 GC）
 */
function createDistantMoonSporeMotes(THREE, tracker, rng) {
  const clusters = [
    // 左远方高架引水渠拱下冷雾灵尘
    { cx: -22.0, cy: 5.5, cz: -31.0, sx: 9.0, sy: 4.5, sz: 2.8, count: 28 },
    // 中央引水渠上游峡谷与月光斜射带
    { cx: -4.5, cy: 6.2, cz: -32.2, sx: 10.5, sy: 5.0, sz: 2.6, count: 32 },
    // 右远方大理石墓林与方尖碑冷月雾光
    { cx: 16.5, cy: 6.4, cz: -31.4, sx: 11.0, sy: 4.8, sz: 2.8, count: 30 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cSilver = new THREE.Color(0xe6f2ff);
  const cIce = new THREE.Color(0x93c5fd);
  const cPaleCyan = new THREE.Color(0xbae6fd);
  const cMoonViolet = new THREE.Color(0xc7d2fe);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(1.2, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < 0.35) tmpCol.copy(cSilver);
      else if (pick < 0.65) tmpCol.copy(cIce);
      else if (pick < 0.88) tmpCol.copy(cPaleCyan);
      else tmpCol.copy(cMoonViolet);

      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.0 + rng() * 8.5;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 0.75 + rng() * 1.45;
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
      uIntensity: { value: 0.72 },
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
        vec3 p = position;
        p.x += sin(uTime * 0.28 + aPhase) * 0.65;
        p.y += cos(uTime * 0.34 + aPhase * 1.3) * 0.38;
        vTwinkle = 0.50 + 0.36 * sin(uTime * aSpeed + aPhase) + 0.14 * cos(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(14.0, -mv.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist), 2.0, 22.0);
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
        float halo = smoothstep(0.5, 0.04, d) * 0.48;
        float alpha = clamp((core + halo) * vTwinkle * uIntensity, 0.0, 0.92);
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 定制护月边缘柔化遮罩贴图：
 *   - 左右 12% 柔和羽化衔接夜空，底部 4% 轻羽化；
 *   - 顶部仅收窄羽化至最上 4.5%（v ∈ [0.955, 1.0]），彻底避免默认 18% 顶部羽化吃掉满银月上半轮（v ≈ 0.81..0.96）。
 */
function createMoonSafeBackdropFadeTex(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const lg = ctx.createLinearGradient(0, 0, w * 0.12, 0);
  lg.addColorStop(0, '#000000');
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, w * 0.12, h);

  const rg = ctx.createLinearGradient(w, 0, w * 0.88, 0);
  rg.addColorStop(0, '#000000');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(w * 0.88, 0, w * 0.12, h);

  const tg = ctx.createLinearGradient(0, 0, 0, h * 0.042);
  tg.addColorStop(0, '#000000');
  tg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, w, h * 0.042);

  // 底部柔和羽化渐隐（h * 0.72..1.0），令弧幕底缘无接缝沉入雾谷与夜空地平雾色
  const bg = ctx.createLinearGradient(0, h, 0, h * 0.72);
  bg.addColorStop(0.0, '#000000');
  bg.addColorStop(0.45, 'rgba(0,0,0,0.65)');
  bg.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 判断材质是否具备漫反射贴图（用于严格区分带纹理墓园地面/建筑与无贴图纯色远山墙）
 */
function materialHasDiffuseMap(mat) {
  if (!mat) return false;
  if (Array.isArray(mat)) {
    for (let i = 0; i < mat.length; i++) {
      if (mat[i] && mat[i].map) return true;
    }
    return false;
  }
  return Boolean(mat.map);
}

/**
 * 公爵墓园与西林引水渠远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'graveyard_manor_far_layer';

  const rng = makeSeededRng(20260505);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -28 处挡在高清弧幕前方的纯色远山与低模占位
   *    - farHillA / farHillB（z = -31.8 / -37.2，宽 96–108m 的无贴图深蓝纯色山脊 PlaneGeometry）
   *    - 1 座 (-2.5, 0, -29) 处双构件粗糙尖塔占位组（distantSpire）
   *    - 兼容旧版 5 边形 ConeGeometry 远山（radius >= 8, z <= -28）
   *    绝不触碰静止日蚀盘 (9.8, 12.2, -20.5)、墓碑、灵堂、引水渠地面、出口与交互！
   * ========================================================================== */
  const maskedFarObjects = [];
  const maskedSet = new Set();
  if (built && built.group && typeof built.group.traverse === 'function') {
    if (typeof built.group.updateMatrixWorld === 'function') {
      built.group.updateMatrixWorld(true);
    }
    const tmpWorldPos = new THREE.Vector3();
    const tmpBox = new THREE.Box3();
    const tmpSize = new THREE.Vector3();
    const tmpCenter = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || obj === built.group || maskedSet.has(obj)) return;
      // 若祖先组已被掩隐（如 distantSpire），则不重复记录其子构件
      let ancestor = obj.parent;
      while (ancestor && ancestor !== built.group) {
        if (maskedSet.has(ancestor)) return;
        ancestor = ancestor.parent;
      }

      obj.getWorldPosition(tmpWorldPos);

      const isLowPolySpireGroup =
        obj.isGroup &&
        Math.abs(tmpWorldPos.x - (-2.5)) < 0.8 &&
        Math.abs(tmpWorldPos.z - (-29.0)) < 1.2 &&
        Array.isArray(obj.children) &&
        obj.children.length === 2;

      if (isLowPolySpireGroup) {
        maskedSet.add(obj);
        maskedFarObjects.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        return;
      }

      if (!obj.isMesh || obj.isInstancedMesh || !obj.geometry) return;
      const gType = obj.geometry.type;

      const isLowPolyMountain =
        gType === 'ConeGeometry' &&
        tmpWorldPos.z <= -28.0 &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius >= 8;

      let isPureFarRidgeWall = false;
      if (
        !isLowPolyMountain &&
        (gType === 'PlaneGeometry' || gType === 'BufferGeometry') &&
        !materialHasDiffuseMap(obj.material)
      ) {
        if (!obj.geometry.boundingBox && typeof obj.geometry.computeBoundingBox === 'function') {
          obj.geometry.computeBoundingBox();
        }
        if (obj.geometry.boundingBox) {
          tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
          tmpBox.getSize(tmpSize);
          tmpBox.getCenter(tmpCenter);
          if (
            tmpCenter.z <= -29.0 &&
            tmpBox.max.z <= -24.0 &&
            tmpSize.x >= 50.0 &&
            tmpSize.y >= 2.5
          ) {
            isPureFarRidgeWall = true;
          }
        }
      }

      if (isLowPolyMountain || isPureFarRidgeWall) {
        maskedSet.add(obj);
        maskedFarObjects.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    });
  }

  /* ==========================================================================
   * 2. 高清手绘全景弧幕（assets/world3d/backdrops/graveyard_manor_far.webp · 1600x900）
   *    同心弧心 ARC_CENTER_Z = 20.0，弧幕坐落 z = -41.0, curveRadius = 61.0
   *    P1-1 构图精调：backdropPivot 轻缓左下移 (-5.6, -1.55, -41.0), width = 92, height = 28.0：
   *      - 满银月完整避开右上角 HUD 控件区，稳居开场与漫游天穹黄金位
   *      - 双层石拱高架古引水渠与大理石墓殿从雾谷后壮阔腾起
   * ========================================================================== */
  const ARC_CENTER_Z = 20.0;
  const BACKDROP_OFFSET_X = -5.6;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(BACKDROP_OFFSET_X, -1.55, -41.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/graveyard_manor_far.webp',
    fallbackType: 'night',
    width: 92,
    height: 28.0,
    curveRadius: ARC_CENTER_Z - (-41.0),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.80,
    parallax: 0.14,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });
  const moonSafeFadeTex = createMoonSafeBackdropFadeTex(THREE, tracker);
  if (moonSafeFadeTex && backdrop.material) {
    backdrop.material.alphaMap = moonSafeFadeTex;
    backdrop.material.needsUpdate = true;
  }
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 2B. P0-4 地平雾墙融合过渡幕（z = -23.2）：
   *     以实时同步场景雾色的有机噪声翻涌雾纱无缝包裹 z = -21 地面后缘，
   *     彻底消灭「受雾地面与未受雾手绘弧幕之间的刀切水平断层」！
   * ========================================================================== */
  const horizonVeilGeo = createConcentricArcGeo(THREE, tracker, 90, 9.2, ARC_CENTER_Z - (-23.2), 40, 4);
  const horizonVeilMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uFogColor: { value: new THREE.Color(0x21355e) },
      uMistGlow: { value: new THREE.Color(0x527ab4) },
      uStrength: { value: 0.88 },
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
      uniform vec3 uFogColor;
      uniform vec3 uMistGlow;
      uniform float uStrength;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.2);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float sideFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);

        // 双重有机飘雾起伏（彻底打破任何平直水平线）
        float n1 = vnoise(vec2(vWorldPos.x * 0.095 + uTime * 0.032, vUv.y * 2.8));
        float n2 = vnoise(vec2(vWorldPos.x * 0.21 - uTime * 0.048 + 4.3, vUv.y * 5.2));
        float wisp = n1 * 0.62 + n2 * 0.38;

        // 引水渠谷心（x ≈ -8）略微降雾让古高架引水渠拱券清晰展现
        float valleyWindow = 1.0 - 0.16 * exp(-pow((vWorldPos.x + 8.0) / 9.0, 2.0));

        // 底部（vUv.y = 0.0..0.34，对应 y = -2.9..+0.25m）紧贴雾色无接缝衔接地面，向上随有机雾团渐隐
        float edgeH = (0.34 + (wisp - 0.5) * 0.26) * valleyWindow;
        float denseBase = 1.0 - smoothstep(edgeH - 0.14, edgeH + 0.36, vUv.y);
        float upperWisp = smoothstep(0.94, 0.24, vUv.y) * smoothstep(0.36, 0.82, wisp) * 0.36;
        float bottomTrim = smoothstep(0.0, 0.06, vUv.y);

        vec3 col = mix(uFogColor, uMistGlow, clamp(vUv.y * 0.72 + upperWisp * 0.45, 0.0, 0.68));
        float alpha = clamp((denseBase * 0.92 + upperWisp) * sideFade * bottomTrim * uStrength, 0.0, 0.94);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const horizonVeilMesh = new THREE.Mesh(horizonVeilGeo, horizonVeilMat);
  horizonVeilMesh.position.set(0, 1.65, -23.2);
  group.add(horizonVeilMesh);

  /* ==========================================================================
   * 3. 慢速漂移苍蓝月雾云带（2 层同心弧幕 GLSL，高空接缝薄云 + 强化谷底冷雾过渡带）
   * ========================================================================== */
  const mistTexA = createSeamlessMoonMistTex(THREE, tracker, 613);
  const mistTexB = createSeamlessMoonMistTex(THREE, tracker, 947);

  function buildMistCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0x9bc0ee) },
        uGlowTint: { value: new THREE.Color(0xe0f2fe) },
        uGlowMix: { value: 0.42 },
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
        uniform vec3 uTint;
        uniform vec3 uGlowTint;
        uniform float uGlowMix;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float vertFade = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.80, vUv.y);
          vec3 col = mix(texel.rgb * uTint, texel.rgb * uGlowTint, (1.0 - vUv.y) * uGlowMix);
          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const mistBands = [];
  if (mistTexA) {
    // 高空银月上缘薄云（柔和衔接地平线天幕顶缘 y≈12.5，完全让出完整银月盘面）
    mistBands.push(buildMistCloudBand({
      zPos: -36.8,
      yPos: 12.6,
      width: 88,
      height: 6.2,
      tex: mistTexA,
      repeatX: 1.65,
      speed: 0.0042,
      baseOpacity: 0.20,
    }));
  }
  if (mistTexB) {
    // 低空苍蓝谷雾过渡带（强化柔和衔接北坡护林与高架古引水渠底部雾谷）
    mistBands.push(buildMistCloudBand({
      zPos: -30.4,
      yPos: 1.65,
      width: 84,
      height: 6.8,
      tex: mistTexB,
      repeatX: 1.90,
      speed: 0.0068,
      baseOpacity: 0.36,
    }));
  }

  /* ==========================================================================
   * 4. 同心弧面银蓝谷雾林岭（z: -34.2 / -27.4）
   *    强化雾谷林线衔接并自然融合北缘冷雾灌篱与手绘高架古引水渠
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -34.2,
      yPos: 0.85,
      width: 84,
      height: 7.6,
      baseOpacity: 0.24,
      parallaxFactor: 0.26,
      dayHex: 0x9bbce6,
      duskHex: 0x7c86b8,
      nightHex: 0x3b5b92,
      texOpts: {
        seed: 211,
        baseYRatio: 0.66,
        ridgeAmp: 0.20,
        ridgeColor: '#253960',
        mistColor: '#7ea8dc',
        rimColor: '#dceeff',
        mistOpacity: 0.90,
        drawAqueduct: false,
        drawCypressAndObelisks: false,
      },
    },
    {
      zPos: -27.4,
      yPos: 0.45,
      width: 80,
      height: 6.4,
      baseOpacity: 0.30,
      parallaxFactor: 0.14,
      dayHex: 0x8eb0dc,
      duskHex: 0x6f7aa8,
      nightHex: 0x2c4778,
      texOpts: {
        seed: 547,
        baseYRatio: 0.68,
        ridgeAmp: 0.18,
        ridgeColor: '#1a2c4c',
        mistColor: '#6d99ce',
        rimColor: '#cce6ff',
        mistOpacity: 0.94,
        drawAqueduct: false,
        drawCypressAndObelisks: true,
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createAqueductMistRidgeTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.nightHex),
      transparent: true,
      opacity: rc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, rc.yPos, rc.zPos);
    group.add(mesh);
    mistRidges.push({
      mesh,
      mat,
      baseY: rc.yPos,
      baseOpacity: rc.baseOpacity,
      parallaxFactor: rc.parallaxFactor,
      dayCol: new THREE.Color(rc.dayHex),
      duskCol: new THREE.Color(rc.duskHex),
      nightCol: new THREE.Color(rc.nightHex),
      phase: i * 2.1,
    });
  }

  /* ==========================================================================
   * 5. 远方水渠银月反光细带 + 远景银月斜射柔雾光柱 + 远空幽雾灵尘
   * ========================================================================== */
  const farSilverCanal = createFarAqueductSilverBand(THREE, tracker);
  group.add(farSilverCanal.mesh);

  const farMoonMotes = createDistantMoonSporeMotes(THREE, tracker, rng);
  group.add(farMoonMotes.points);

  // 2 道自银月方向斜穿高架引水渠拱隙的极柔和银蓝月光柱（远距 z=-27，零喧宾夺主）
  const farMoonShaftA = H.createVolumetricShaft(tracker, {
    topR: 1.4,
    botR: 4.8,
    height: 19.5,
    color: 0xbfe2ff,
    opacity: 0.11,
  });
  farMoonShaftA.mesh.position.set(-1.5, 6.4, -27.5);
  farMoonShaftA.mesh.rotation.set(0.08, 0, -0.44);
  group.add(farMoonShaftA.mesh);

  const farMoonShaftB = H.createVolumetricShaft(tracker, {
    topR: 1.1,
    botR: 3.8,
    height: 17.5,
    color: 0x93c5fd,
    opacity: 0.09,
  });
  farMoonShaftB.mesh.position.set(5.2, 6.2, -26.2);
  farMoonShaftB.mesh.rotation.set(0.08, 0, -0.34);
  group.add(farMoonShaftB.mesh);

  /* ==========================================================================
   * 6. 动态更新循环 update(dt, elapsed, env)（零每帧 GC，四档气候平滑响应）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || (meta && meta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（零 GC）
  const cDayBackdrop = new THREE.Color(0xeaf4ff);
  const cDuskBackdrop = new THREE.Color(0xd5d2f2);
  const cNightBackdrop = new THREE.Color(0xd8e8ff); // 保持「白昼里的夜」冷冽高辨识度银月全景
  const cFogDay = new THREE.Color(0xc5daf2);
  const cFogDusk = new THREE.Color(0x8892be);
  const cFogNight = new THREE.Color(0x283f6c);
  const cFlash = new THREE.Color(0xe0f2fe);

  const cMistDay = new THREE.Color(0xd8ebff);
  const cMistDusk = new THREE.Color(0xa6b0da);
  const cMistNight = new THREE.Color(0x7ca4da);
  const cMistGlowDay = new THREE.Color(0xf0f8ff);
  const cMistGlowDusk = new THREE.Color(0xd4d8f8);
  const cMistGlowNight = new THREE.Color(0xcce6ff);

  const cWaterDeepDay = new THREE.Color(0x12325a);
  const cWaterDeepDusk = new THREE.Color(0x0c2142);
  const cWaterDeepNight = new THREE.Color(0x07152a);
  const cWaterMistDay = new THREE.Color(0x82b2e6);
  const cWaterMistDusk = new THREE.Color(0x6b84be);
  const cWaterMistNight = new THREE.Color(0x5282be);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.28);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-dt * 5.0));
    }

    // 1. 全景弧幕视差跟踪与气候融合（保持满银月避让右上 HUD 且与谷底雾色无缝衔接）
    backdropPivot.position.x = smoothCamX * 0.44 + BACKDROP_OFFSET_X;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    tmpColB.copy(cFogDay);
    if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.78);
    if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.90);

    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.65);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.85);

      // 克制雾融上限，防止 graveyard_manor 默认 fog 档把高架引水渠与银月糊没
      const hazeMix = Math.min(0.18, fog * 0.13 + rain * 0.05);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.80 + sun * 0.12;
      const duskLit = 0.78;
      const nightLit = 0.84;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.06);
      backdrop.material.emissiveIntensity = emit + lightning * 0.44;
    }

    // 1B. 地平雾墙融合过渡幕（同步精确场景雾色，彻底柔化 z=-21 地面后缘）
    horizonVeilMat.uniforms.uTime.value = elapsed;
    horizonVeilMat.uniforms.uFogColor.value.copy(tmpColB);
    tmpColA.copy(cMistDay);
    if (dusk > 0.01) tmpColA.lerp(cMistDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cMistNight, night * 0.85);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.45);
    horizonVeilMat.uniforms.uMistGlow.value.copy(tmpColA);
    horizonVeilMat.uniforms.uStrength.value = THREE.MathUtils.clamp(0.76 + fog * 0.24 + rain * 0.10, 0.72, 0.96);
    horizonVeilMesh.position.x = smoothCamX * 0.12;

    // 2. 慢速漂移苍蓝月雾云带
    tmpColA.copy(cMistDay);
    if (dusk > 0.01) tmpColA.lerp(cMistDusk, dusk * 0.75);
    if (night > 0.01) tmpColA.lerp(cMistNight, night * 0.82);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.48);

    tmpColB.copy(cMistGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cMistGlowDusk, dusk * 0.75);
    if (night > 0.01) tmpColB.lerp(cMistGlowNight, night * 0.84);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < mistBands.length; i++) {
      const mb = mistBands[i];
      mb.offset = (mb.offset + safeDt * mb.speed * (0.65 + wind * 1.4)) % 1.0;
      mb.mat.uniforms.uOffset.value = mb.offset;
      mb.mat.uniforms.uTint.value.copy(tmpColA);
      mb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      mb.mat.uniforms.uGlowMix.value = 0.34 + night * 0.28 + dusk * 0.16;
      mb.mat.uniforms.uOpacity.value = Math.min(
        0.54,
        mb.baseOpacity * (0.88 + fog * 0.42 + rain * 0.14) + lightning * 0.12
      );
      mb.mesh.position.x = smoothCamX * (0.34 - i * 0.08);
    }

    // 3. 同心银蓝幽雾林岭呼吸视差
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.80);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.88);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.32);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.34 + mr.phase);
      mr.mat.opacity = Math.min(0.42, mr.baseOpacity * (0.88 + fog * 0.44 + rain * 0.14) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.12 + mr.phase) * 0.38;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.19 + mr.phase) * 0.06;
    }

    // 4. 远方水渠银月反光细带（克制柔和，自然融入谷雾）
    const uCan = farSilverCanal.material.uniforms;
    uCan.uTime.value = elapsed;
    uCan.uWind.value = wind;
    uCan.uMoonStrength.value = THREE.MathUtils.clamp(0.42 + dusk * 0.28 + night * 0.48 + lightning * 0.38, 0.30, 1.05);

    tmpColA.copy(cWaterDeepDay);
    if (dusk > 0.01) tmpColA.lerp(cWaterDeepDusk, dusk * 0.80);
    if (night > 0.01) tmpColA.lerp(cWaterDeepNight, night * 0.88);
    uCan.uWaterDeep.value.copy(tmpColA);

    tmpColB.copy(cWaterMistDay);
    if (dusk > 0.01) tmpColB.lerp(cWaterMistDusk, dusk * 0.78);
    if (night > 0.01) tmpColB.lerp(cWaterMistNight, night * 0.86);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.55);
    uCan.uMistTint.value.copy(tmpColB);
    uCan.uOpacity.value = THREE.MathUtils.clamp(0.62 - fog * 0.14, 0.38, 0.68);

    // 5. 远空苍蓝幽雾灵尘 & 斜射银月柔光柱
    farMoonMotes.material.uniforms.uTime.value = elapsed;
    farMoonMotes.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(
      (0.42 + dusk * 0.28 + night * 0.56 + fog * 0.22) * (1.0 - rain * 0.25),
      0.22,
      1.05
    );

    const shaftCol = dusk > 0.45 ? 0xc7d2fe : (night > 0.35 ? 0xbfe2ff : 0xdbeafe);
    const shaftOpA = (0.07 + night * 0.07 + fog * 0.05 + lightning * 0.12) * (0.92 + 0.08 * Math.sin(elapsed * 0.45));
    const shaftOpB = (0.055 + night * 0.055 + fog * 0.04 + lightning * 0.10) * (0.92 + 0.08 * Math.cos(elapsed * 0.38));
    farMoonShaftA.setState(shaftCol, shaftOpA, elapsed);
    farMoonShaftB.setState(shaftCol, shaftOpB, elapsed);
  }

  function dispose() {
    for (let i = 0; i < maskedFarObjects.length; i++) {
      try {
        maskedFarObjects[i].obj.visible = maskedFarObjects[i].prevVisible;
      } catch (_) {}
    }
    maskedFarObjects.length = 0;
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
 * js/world3d/layers/graveyard_manor/near.js
 * 白昼里的夜 · 西林引水渠与公爵墓园（graveyard_manor）— 前景框景与中景建筑精修层
 *
 * 严格遵循零 import、零新增 PointLight、不遮挡中央步行通道与 hero/near/props/far 四机位铁律：
 *   - 纠偏替换：可逆隐藏原场景粗糙低模荆棘多面体球块与枯柳硬纸条，原位升级为暗青常春藤与雾柳垂帘（dispose 100% 复原）
 *   - R2 前景框景（z > walkBounds.maxZ）：4 座对称风化哥特残拱石柱 + 扭曲枯藤与暗青常春藤 + InstancedMesh 铸铁矛尖矮围栏
 *   - R3 中景解积木化：引水渠涵洞有机垂藤 + 精准锚定于基底石墩的悼念织带挂幡（零重叠石拱、零穿古墓）
 *   - R4 地坪与扎根：4 处清冷月映积水镜滩（联动踏水涟漪）+ 苔石墓道修边 + 全场石柱/墓碑/石灯/门墩接触阴影贴花
 *   - R7 体积光尘与低空缓行苍蓝幽雾带（update 零每帧 GC）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 生成贴地低空缓行苍蓝幽雾带的柔边羽化贴图 */
function createGroundMistVeilTex(THREE, tracker) {
  const c = makeSafeCanvas(512, 256);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, 512, 256);

  const puffs = [
    [130, 128, 125, 62, 0.34],
    [256, 118, 165, 72, 0.42],
    [382, 134, 120, 58, 0.32],
    [205, 148, 115, 52, 0.28],
    [315, 112, 110, 48, 0.26],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [cx, cy, rx, ry, al] = puffs[i];
    g.save();
    g.translate(cx, cy);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    grad.addColorStop(0.0, `rgba(186, 218, 252, ${al})`);
    grad.addColorStop(0.55, `rgba(116, 158, 212, ${(al * 0.55).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(116, 158, 212, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'graveyard_manor_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -20, maxX: 20, minZ: -2.4, maxZ: 3.0,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.55; // 3.55（步行区外缘）

  // 共享 PBR 凹凸与粗糙度贴图（严禁放入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;

  const mossStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f7f94,
    bumpMap: bumpAshlar,
    bumpScale: 0.036,
    roughnessMap: roughAshlar,
    roughness: roughAshlar ? 0.96 : 0.86,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));

  const paleTombStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2cedd,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.70,
    metalness: 0.04,
    envMapIntensity: 0.38,
  }));

  const wetMossCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x455b5a,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughness: 0.86,
    metalness: 0.03,
    envMapIntensity: 0.30,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x141a24,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.86,
  }));

  const coldSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9eb0c7,
    roughness: 0.36,
    metalness: 0.74,
  }));

  // 柔和冷月风化银灰古木（告别死黑剪影）
  const deadVineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4e5d70,
    emissive: new THREE.Color(0x162436),
    emissiveIntensity: 0.16,
    bumpMap: bumpWood,
    bumpScale: 0.026,
    roughness: 0.86,
    metalness: 0.03,
    envMapIntensity: 0.36,
  }));

  // 为前景垂柳/垂藤叶簇柔和提亮冷银月光边缘并优化 alphaTest 抗锯齿，彻底告别死黑锯齿剪影
  function applyMoonlitFoliageEdge(cluster, { emissiveHex = 0x2a4562, emissiveInt = 0.24, alphaTest = 0.36 } = {}) {
    if (!cluster || typeof cluster.traverse !== 'function') return;
    cluster.traverse((ch) => {
      if (ch && ch.isMesh && ch.material && ch.material.isMeshStandardMaterial) {
        ch.material.emissive = new THREE.Color(emissiveHex);
        ch.material.emissiveIntensity = emissiveInt;
        ch.material.alphaTest = alphaTest;
        ch.material.envMapIntensity = 0.44;
        ch.material.needsUpdate = true;
      }
    });
  }

  const sconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4c278,
    emissive: new THREE.Color(0xd9842c),
    emissiveIntensity: 0.85,
    roughness: 0.24,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const mistVeils = [];
  const maskedItems = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙低模占位物（dispose 100% 复原，绝不碰交互/出口/NPC）
   *   1) 5 簇荆棘丛内的多面体球块 (DodecahedronGeometry) → 暗青墨绿密叶灌丛
   *   2) 3 棵雾中枯柳的硬直矩形纸条 (PlaneGeometry) → 柔美多层雾柳垂帘
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const brambleCenters = [
      [-13.6, -1.45, 1.25], [-15.4, -2.25, 1.12], [-12.4, -2.65, 0.95],
      [-16.8, -1.10, 0.92], [-14.8, 2.85, 0.85],
    ];
    const willowCenters = [
      [6.4, -8.6, 1.18], [16.25, -10.35, 1.22], [2.15, -6.15, 0.96],
    ];

    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const grp = children[i];
      if (!grp || !grp.isGroup || !Array.isArray(grp.children)) continue;

      // 匹配 5 簇荆棘丛：仅在基底仍存在低模 Dodecahedron 球块时才可逆隐藏并替换（杜绝原地双重叠模）
      for (let b = 0; b < brambleCenters.length; b++) {
        const [bx, bz, bs] = brambleCenters[b];
        if (Math.abs(grp.position.x - bx) < 0.25 && Math.abs(grp.position.z - bz) < 0.25) {
          let hiddenCount = 0;
          for (let k = 0; k < grp.children.length; k++) {
            const ch = grp.children[k];
            if (ch && ch.isMesh && ch.geometry && ch.geometry.type === 'DodecahedronGeometry') {
              maskedItems.push({ obj: ch, prevVisible: ch.visible });
              ch.visible = false;
              hiddenCount++;
            }
          }
          if (hiddenCount > 0) {
            const bush = H.createLayeredFoliageCluster(tracker, {
              variant: 'bush',
              style: 'ivy',
              width: 1.85 * bs,
              height: 1.02 * bs,
              depth: 1.55 * bs,
              layers: 7,
              color: 0x4b686a,
              swayAmp: 0.032,
              seed: 710 + b * 17,
              withShadow: true,
            });
            bush.position.set(bx, 0, bz);
            group.add(bush);
            foliageAnimators.push(bush);
          }
          break;
        }
      }

      // 匹配 3 棵雾中枯柳：仅在基底仍存在硬直矩形 PlaneGeometry 垂片时才可逆隐藏并替换（杜绝原地双重叠模）
      for (let w = 0; w < willowCenters.length; w++) {
        const [wx, wz, ws] = willowCenters[w];
        if (Math.abs(grp.position.x - wx) < 0.3 && Math.abs(grp.position.z - wz) < 0.3) {
          let hiddenWillowPlanes = 0;
          for (let k = 0; k < grp.children.length; k++) {
            const ch = grp.children[k];
            if (ch && ch.isMesh && ch.geometry && ch.geometry.type === 'PlaneGeometry') {
              maskedItems.push({ obj: ch, prevVisible: ch.visible });
              ch.visible = false;
              hiddenWillowPlanes++;
            }
          }
          if (hiddenWillowPlanes > 0) {
            for (let cIdx = 0; cIdx < 3; cIdx++) {
              const ang = (cIdx / 3) * Math.PI * 2 + w * 0.9;
              const drape = H.createLayeredFoliageCluster(tracker, {
                variant: 'vine',
                style: 'ivy',
                width: 1.85 * ws,
                height: 3.15 * ws,
                depth: 0.85 * ws,
                layers: 6,
                color: 0x6f8d9c,
                swayAmp: 0.062,
                seed: 810 + w * 29 + cIdx,
                withShadow: false,
              });
              drape.position.set(wx + Math.cos(ang) * 1.05 * ws, 4.15 * ws, wz + Math.sin(ang) * 0.95 * ws);
              drape.rotation.y = ang;
              group.add(drape);
              foliageAnimators.push(drape);
            }
          }
          break;
        }
      }
    }
  }

  /* ==========================================================================
   * 【一】R2 电影级前景框景（z > walkBounds.maxZ = 3.0，绝对留空中央通道与四机位视线）
   *   - 4 座对称风化哥特墓园残拱石柱（左中 -6.15 水下古渠墩台 + 右中 +6.15 + 东西两端 ±19.75）
   *   - 缠绕石柱的扭曲枯藤与暗青常春藤叶簇 + 极左右上方探枝垂藤（严禁亮粉）
   *   - InstancedMesh 合批铸铁矛尖墓园矮围栏分段
   * ========================================================================== */

  // 前景残拱柱与石墩通用倒角条石辅助（零 import、严格托管于 tracker）
  function makeChamferedStone(w, h, d, bevel = 0.028) {
    const bv = Math.min(bevel, w * 0.2, h * 0.24, d * 0.24);
    const hw = Math.max(0.015, w * 0.5 - bv);
    const hh = Math.max(0.015, h * 0.5 - bv);
    const innerD = Math.max(0.015, d - bv * 2);
    const sh = new THREE.Shape();
    sh.moveTo(-hw, -hh);
    sh.lineTo(hw, -hh);
    sh.lineTo(hw, hh);
    sh.lineTo(-hw, hh);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: innerD,
      bevelEnabled: true,
      bevelThickness: bv,
      bevelSize: bv,
      bevelSegments: 2,
      curveSegments: 2,
    });
    g.translate(0, 0, -innerD * 0.5);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  // 三瓣锻铁鸢尾花矛尖（ExtrudeGeometry 倒角浮雕，彻底取代素四棱圆锥！）
  const fleurSpearGeo = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.145);
    sh.quadraticCurveTo(0.024, 0.085, 0.016, 0.036);
    sh.quadraticCurveTo(0.056, 0.068, 0.066, 0.014);
    sh.quadraticCurveTo(0.044, -0.012, 0.022, -0.004);
    sh.lineTo(0.024, -0.032);
    sh.lineTo(-0.024, -0.032);
    sh.lineTo(-0.022, -0.004);
    sh.quadraticCurveTo(-0.044, -0.012, -0.066, 0.014);
    sh.quadraticCurveTo(-0.056, 0.068, -0.016, 0.036);
    sh.quadraticCurveTo(-0.024, 0.085, 0, 0.145);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 1,
      curveSegments: 8,
    });
    g.translate(0, 0, -0.009);
    g.computeVertexNormals();
    return tracker.geo(g);
  })();

  // 锻铁 S 型优雅卷草饰件（用于前景矮围栏花饰带合批）
  const ironScrollGeo = (() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.125, -0.062, 0),
      new THREE.Vector3(-0.155, -0.012, 0),
      new THREE.Vector3(-0.092, 0.068, 0),
      new THREE.Vector3(0.0, 0.0, 0),
      new THREE.Vector3(0.092, -0.068, 0),
      new THREE.Vector3(0.155, 0.012, 0),
      new THREE.Vector3(0.125, 0.062, 0),
    ]);
    return tracker.geo(new THREE.TubeGeometry(curve, 16, 0.0115, 6, false));
  })();

  // 车削古典铁艺火焰/花苞端柱帽
  const urnFinialCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.056, 0.025),
    new THREE.Vector2(0.034, 0.048),
    new THREE.Vector2(0.052, 0.098),
    new THREE.Vector2(0.040, 0.142),
    new THREE.Vector2(0.014, 0.185),
    new THREE.Vector2(0.002, 0.210),
  ], 10));

  function addForegroundRuinPillarWing(x, z, rotY, opts = {}) {
    const {
      width = 1.86,
      height = 5.45,
      frameWidth = 0.30,
      depth = 0.42,
      inCanal = false,
      hasSconce = true,
      seed = 101,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, -0.10, z);
    wing.rotation.y = rotY;

    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.56,
      color: 0x7b8b9e,
      accentColor: 0x5c6e85,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    // 为残拱石身叠加风化条石凹凸肌理，告别光滑素色面
    if (bumpAshlar && arch && typeof arch.traverse === 'function') {
      arch.traverse((ch) => {
        if (ch && ch.isMesh && ch.material && ch.material.isMeshStandardMaterial && ch.material.metalness < 0.3) {
          ch.material.bumpMap = bumpAshlar;
          ch.material.bumpScale = 0.024;
          if (roughAshlar) ch.material.roughnessMap = roughAshlar;
          ch.material.roughness = 0.80;
          ch.material.needsUpdate = true;
        }
      });
    }
    wing.add(arch);

    // 实心倒角石砌基墩：若位于引水渠槽内则下探至 y = -1.25 直达渠底，彻底杜绝悬浮
    const spanW = width + frameWidth * 2 + 0.42;
    const pierH = inCanal ? 1.48 : 0.68;
    const pierBody = new THREE.Mesh(
      makeChamferedStone(spanW, pierH, depth + 0.44, 0.032),
      mossStoneMat
    );
    pierBody.position.set(0, -pierH * 0.5 + 0.08, 0);
    pierBody.receiveShadow = true;

    const pierCap = new THREE.Mesh(
      makeChamferedStone(spanW + 0.14, 0.14, depth + 0.54, 0.025),
      wetMossCapMat
    );
    pierCap.position.set(0, 0.12, 0);
    wing.add(pierBody, pierCap);

    // 残拱两侧起拱点（y = height * 0.56）增设哥特雕花柱头挑檐线脚 + 柱身正面凹框饰板（彻底告别无柱头素直残拱！）
    const springY = height * 0.56;
    const capBlockGeo = makeChamferedStone(frameWidth + 0.14, 0.14, depth + 0.14, 0.022);
    const neckBlockGeo = makeChamferedStone(frameWidth + 0.08, 0.09, depth + 0.08, 0.016);
    const jambPanelGeo = makeChamferedStone(frameWidth * 0.52, springY * 0.62, 0.04, 0.008);
    [-1, 1].forEach((side) => {
      const jx = side * (width * 0.5 + frameWidth * 0.5);
      const jNeck = new THREE.Mesh(neckBlockGeo, wetMossCapMat);
      jNeck.position.set(jx, springY - 0.06, 0);
      const jCap = new THREE.Mesh(capBlockGeo, mossStoneMat);
      jCap.position.set(jx, springY + 0.04, 0);
      const jPan = new THREE.Mesh(jambPanelGeo, wetMossCapMat);
      jPan.position.set(jx, springY * 0.48, depth * 0.5 + 0.015);
      wing.add(jNeck, jCap, jPan);
    });

    // 拱角底部精雕锻铁鸢尾矛尖栏栅（双道上横梁 + 圆环花饰 + 三瓣鸢尾矛尖）
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.052, 0.062)), ironMat);
    railTop.position.set(0, 0.86, 0);
    const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.038, 0.052)), ironMat);
    railMid.position.set(0, 0.68, 0);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.042, 0.055)), ironMat);
    railBot.position.set(0, 0.22, 0);
    wing.add(railTop, railMid, railBot);

    const pGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, 0.66, 6));
    const grillRingGeo = tracker.geo(new THREE.TorusGeometry(0.066, 0.011, 5, 12));
    for (let i = 0; i < 6; i++) {
      const fx = -width * 0.40 + (i / 5) * width * 0.80;
      const pk = new THREE.Mesh(pGeo, ironMat);
      pk.position.set(fx, 0.55, 0);
      const sp = new THREE.Mesh(fleurSpearGeo, coldSilverMat);
      sp.position.set(fx, 0.90, 0);
      sp.scale.setScalar(0.86);
      wing.add(pk, sp);
      if (i < 5) {
        const gr = new THREE.Mesh(grillRingGeo, ironMat);
        gr.position.set(fx + (width * 0.80) / 10, 0.77, 0);
        wing.add(gr);
      }
    }

    // 缠绕柱身的扭曲黑枯藤（紧贴石柱正面 z = depth*0.5 + 0.055 并沿哥特拱肋轨迹收拢，零离柱浮空与穿石）
    const innerSign = x < 0 ? 1 : -1;
    const jambX = innerSign * (width * 0.5 + frameWidth * 0.5);
    const safeVineZ = depth * 0.5 + 0.055;
    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(jambX + innerSign * 0.08, 0.24, safeVineZ),
      new THREE.Vector3(jambX - innerSign * 0.08, 1.52, safeVineZ + 0.015),
      new THREE.Vector3(jambX + innerSign * 0.07, 2.85, safeVineZ + 0.008),
      new THREE.Vector3(innerSign * (width * 0.5 + frameWidth * 0.08), 4.10, safeVineZ + 0.012),
      new THREE.Vector3(innerSign * (width * 0.29), height - 0.56, safeVineZ),
    ]);
    const vineStem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(vineCurve, 18, 0.036, 6, false)),
      deadVineMat
    );
    wing.add(vineStem);

    const pillarIvy = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.18,
      height: 2.25,
      depth: 0.36,
      layers: 6,
      color: 0x7498a2,
      swayAmp: 0.052,
      seed,
      withShadow: false,
    });
    applyMoonlitFoliageEdge(pillarIvy, { emissiveHex: 0x26415c, emissiveInt: 0.22, alphaTest: 0.36 });
    pillarIvy.position.set(jambX * 0.76, height * 0.78, depth * 0.5 + 0.08);
    wing.add(pillarIvy);
    foliageAnimators.push(pillarIvy);

    // 内侧柱身优雅弯臂暗铁壁灯（零 PointLight，背板与卷草斜撑深锚石柱表面，六棱护笼灯室 + 钟形顶盖，柔琥珀芯光防过曝）
    if (hasSconce) {
      const mountX = jambX - innerSign * 0.06;
      const wallZ = depth * 0.5;
      const sconceBackPlate = new THREE.Mesh(makeChamferedStone(0.14, 0.32, 0.06, 0.012), ironMat);
      sconceBackPlate.position.set(mountX, 2.42, wallZ + 0.025);
      const sCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(mountX, 2.48, wallZ + 0.02),
        new THREE.Vector3(jambX - innerSign * 0.22, 2.66, wallZ + 0.055),
        new THREE.Vector3(jambX - innerSign * 0.34, 2.70, wallZ + 0.065),
        new THREE.Vector3(jambX - innerSign * 0.34, 2.61, wallZ + 0.065),
      ]);
      const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sCurve, 12, 0.016, 6, false)), ironMat);
      const braceCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(mountX, 2.30, wallZ + 0.025),
        new THREE.Vector3(jambX - innerSign * 0.16, 2.38, wallZ + 0.045),
        new THREE.Vector3(jambX - innerSign * 0.24, 2.58, wallZ + 0.058),
      ]);
      const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 10, 0.011, 5, false)), ironMat);
      const lx = jambX - innerSign * 0.34;
      const lz = wallZ + 0.065;
      const cap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.125, 0.0),
        new THREE.Vector2(0.095, 0.045),
        new THREE.Vector2(0.042, 0.10),
        new THREE.Vector2(0.002, 0.135),
      ], 6)), ironMat);
      cap.position.set(lx, 2.55, lz);
      const flameCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.074, 0.054, 0.175, 6)), sconceGlowMat);
      flameCore.position.set(lx, 2.46, lz);
      const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.185, 5));
      for (let r = 0; r < 6; r++) {
        const ra = (r / 6) * Math.PI * 2;
        const rib = new THREE.Mesh(ribGeo, ironMat);
        rib.position.set(lx + Math.cos(ra) * 0.068, 2.46, lz + Math.sin(ra) * 0.068);
        wing.add(rib);
      }
      const baseCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.066, 0.068, 6)), ironMat);
      baseCup.rotation.x = Math.PI;
      baseCup.position.set(lx, 2.34, lz);
      wing.add(sconceBackPlate, arm, brace, cap, flameCore, baseCup);
    }

    group.add(wing);
    return wing;
  }

  // 主画面左右对称残拱柱（轻度收窄外推，构图利落且全 4 机位零遮挡、零藤穿石）
  addForegroundRuinPillarWing(-6.35, fgEdgeZ + 1.85, 0.50, { width: 1.84, height: 5.45, inCanal: true, seed: 111 });
  addForegroundRuinPillarWing(5.85, fgEdgeZ + 1.85, -0.50, { width: 1.84, height: 5.45, inCanal: false, seed: 121 });

  // 东西两端对称收边残拱柱（左柱适度外移至 -20.55 干净框边，绝不切进开场主视野）
  addForegroundRuinPillarWing(-20.55, fgEdgeZ + 1.65, 0.46, { width: 1.84, height: 5.35, hasSconce: false, seed: 131 });
  addForegroundRuinPillarWing(20.35, fgEdgeZ + 1.65, -0.46, { width: 1.84, height: 5.35, hasSconce: false, seed: 141 });

  // 极左右上方斜探入角的风化枯枝 + 暗青冷杉/常春藤垂藤（纯冷冽暗青与霜白，绝无亮粉）
  function addOverhangingDeadBough({ rootX, rootY, rootZ, dirSign, seedBase, reach = 3.25 }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.38, 0.20),
      new THREE.Vector3(dirSign * reach * 0.38, 0.08, 0.04),
      new THREE.Vector3(dirSign * reach * 0.72, -0.24, -0.16),
      new THREE.Vector3(dirSign * reach, -0.46, -0.32),
    ]);
    const mainB = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 12, 0.085, 6, false)), deadVineMat);
    pivot.add(mainB);

    const canopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.65,
      height: 1.65,
      depth: 1.48,
      layers: 7,
      color: 0x86aac0,
      swayAmp: 0.048,
      seed: seedBase + 1,
      withShadow: false,
    });
    applyMoonlitFoliageEdge(canopy, { emissiveHex: 0x2d4a69, emissiveInt: 0.24, alphaTest: 0.36 });
    canopy.position.set(dirSign * reach * 0.74, -0.22, -0.18);
    pivot.add(canopy);
    foliageAnimators.push(canopy);

    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.55,
      height: 2.45,
      depth: 0.44,
      layers: 6,
      color: 0x7aa0ac,
      swayAmp: 0.068,
      seed: seedBase + 2,
      withShadow: false,
    });
    applyMoonlitFoliageEdge(vine, { emissiveHex: 0x315070, emissiveInt: 0.26, alphaTest: 0.36 });
    vine.position.set(dirSign * reach * 0.86, -0.24, -0.30);
    pivot.add(vine);
    foliageAnimators.push(vine);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 枯枝根部精准锚固于 4 座前景残拱柱顶肩部外侧（彻底告别半空凭空生藤悬垂！）
  addOverhangingDeadBough({ rootX: -7.15, rootY: 5.18, rootZ: fgEdgeZ + 1.92, dirSign: 1, seedBase: 201, reach: 2.85 });
  addOverhangingDeadBough({ rootX: 6.65, rootY: 5.18, rootZ: fgEdgeZ + 1.92, dirSign: -1, seedBase: 211, reach: 2.80 });
  addOverhangingDeadBough({ rootX: -21.35, rootY: 5.05, rootZ: fgEdgeZ + 1.72, dirSign: 1, seedBase: 221, reach: 2.65 });
  addOverhangingDeadBough({ rootX: 21.15, rootY: 5.05, rootZ: fgEdgeZ + 1.72, dirSign: -1, seedBase: 231, reach: 2.65 });

  // 前景铸铁鸢尾矛尖卷草墓园矮围栏分段（对照 1.65m 主角校准至优雅齐腰 1.06m 高度 + 倒角石基压顶 + 双道上横梁夹嵌 S 卷草 + 三瓣鸢尾矛尖 + 车削古典铁艺花苞端柱帽！）
  const lowFenceBays = [
    [-18.6, -15.3],
    [-14.5, -11.9],
    [-4.25, -1.65],
    [-1.15, 1.35],
  ];
  const barList = [];
  const picketList = [];
  const spearList = [];
  const scrollList = [];
  const endPostList = [];
  const railZ = fgEdgeZ + 0.02;

  for (let b = 0; b < lowFenceBays.length; b++) {
    const [x0, x1] = lowFenceBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    // 阶梯倒角青石基座 + 压顶线脚（稳固承托铁艺栏栅，绝不裸插泥地）
    const stonePlinth = new THREE.Mesh(makeChamferedStone(len + 0.28, 0.16, 0.28, 0.024), mossStoneMat);
    stonePlinth.position.set(mid, 0.08, railZ);
    stonePlinth.receiveShadow = true;
    const stoneCap = new THREE.Mesh(makeChamferedStone(len + 0.22, 0.075, 0.24, 0.018), wetMossCapMat);
    stoneCap.position.set(mid, 0.19, railZ);
    stoneCap.receiveShadow = true;
    group.add(stonePlinth, stoneCap);

    // 三道锻铁横梁（顶栏 y=0.92、花饰下栏 y=0.72、底栏 y=0.28）
    barList.push({ x: mid, y: 0.92, z: railZ, sx: len, sy: 0.048, sz: 0.058 });
    barList.push({ x: mid, y: 0.72, z: railZ, sx: len, sy: 0.040, sz: 0.050 });
    barList.push({ x: mid, y: 0.28, z: railZ, sx: len, sy: 0.042, sz: 0.054 });
    endPostList.push({ x: x0, z: railZ });
    endPostList.push({ x: x1, z: railZ });

    const count = Math.max(7, Math.round(len / 0.26));
    const step = (len - 0.22) / Math.max(1, count - 1);
    for (let i = 0; i < count; i++) {
      const px = x0 + 0.11 + i * step;
      picketList.push({ x: px, y: 0.58, z: railZ });
      spearList.push({ x: px, y: 0.95, z: railZ });
      if (i < count - 1 && i % 2 === 0) {
        scrollList.push({ x: px + step * 0.5, y: 0.82, z: railZ });
      }
    }
  }

  const tmpObj = new THREE.Object3D();
  function buildInstanced(geo, mat, list, applyFn) {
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

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), ironMat, barList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.CylinderGeometry(0.015, 0.017, 0.72, 6), ironMat, picketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  // 注意 fleurSpearGeo 与 ironScrollGeo 已托管于 tracker.geo，直接构建 InstancedMesh 不重复注册
  if (spearList.length) {
    const spInst = new THREE.InstancedMesh(fleurSpearGeo, coldSilverMat, spearList.length);
    for (let i = 0; i < spearList.length; i++) {
      tmpObj.position.set(spearList[i].x, spearList[i].y, spearList[i].z);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.setScalar(0.92);
      tmpObj.updateMatrix();
      spInst.setMatrixAt(i, tmpObj.matrix);
    }
    spInst.instanceMatrix.needsUpdate = true;
    group.add(spInst);
  }
  if (scrollList.length) {
    const scInst = new THREE.InstancedMesh(ironScrollGeo, ironMat, scrollList.length);
    for (let i = 0; i < scrollList.length; i++) {
      tmpObj.position.set(scrollList[i].x, scrollList[i].y, scrollList[i].z);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(0.88, 1.05, 1.0);
      tmpObj.updateMatrix();
      scInst.setMatrixAt(i, tmpObj.matrix);
    }
    scInst.instanceMatrix.needsUpdate = true;
    group.add(scInst);
  }

  // 倒角铸铁端柱 + 线脚柱头 + 车削古典铁艺火焰花苞端帽（总高 ~1.20m，精致收束每段矮围栏）
  const endPostBaseGeo = makeChamferedStone(0.14, 0.14, 0.14, 0.018);
  const endPostBodyGeo = makeChamferedStone(0.102, 0.86, 0.102, 0.016);
  const endPostCollarGeo = makeChamferedStone(0.145, 0.075, 0.145, 0.016);
  for (let i = 0; i < endPostList.length; i++) {
    const ep = endPostList[i];
    const base = new THREE.Mesh(endPostBaseGeo, ironMat);
    base.position.set(ep.x, 0.24, ep.z);
    const post = new THREE.Mesh(endPostBodyGeo, ironMat);
    post.position.set(ep.x, 0.65, ep.z);
    const collar = new THREE.Mesh(endPostCollarGeo, ironMat);
    collar.position.set(ep.x, 1.02, ep.z);
    const cap = new THREE.Mesh(urnFinialCapGeo, coldSilverMat);
    cap.position.set(ep.x, 1.055, ep.z);
    group.add(base, post, collar, cap);
  }

  /* ==========================================================================
   * 【二】R3 中景建筑与引水渠结构精修（已移除冲突涵洞二券/平顶板与拱桥重拱，仅保留有机垂藤与门拱精修）
   * ========================================================================== */

  // 1. 西林引水渠上游单拱涵洞檐下垂落暗青湿藤（贴合 graveyard_manor.js 统一石拱涵洞 y≈3.08 压顶）
  const culvertIvyGroup = new THREE.Group();
  culvertIvyGroup.position.set(-8.0, 0, -11.55);
  [
    { x: -2.95, y: 3.04, h: 1.95, w: 1.25 },
    { x: 0.35, y: 3.12, h: 1.15, w: 1.10 },
    { x: 2.85, y: 3.04, h: 2.10, w: 1.32 },
  ].forEach((vc, idx) => {
    const cv = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: vc.w,
      height: vc.h,
      depth: 0.34,
      layers: 5,
      color: 0x3e5e5c,
      swayAmp: 0.044,
      seed: 310 + idx * 13,
      withShadow: false,
    });
    cv.position.set(vc.x, vc.y, 0.06);
    culvertIvyGroup.add(cv);
    foliageAnimators.push(cv);
  });
  group.add(culvertIvyGroup);

  // 2. R6 苍白与深蓝悼念织带挂幡（已彻底移除与基底 sideGate/roadGate 重叠的冲突双拱及穿古墓护翼，
  //    所有挂幡严格锚定于基底真实石墩立面，零重拱、零穿墓、零悬空）
  const mourningBanners = [
    // 东侧雾锁石拱牌门 roadGate 双石墩西立面（深午夜蓝 + 银白冰晶纹章，面向墓园内部）
    { x: 18.72, y: 3.38, z: -1.55, ry: -Math.PI * 0.5, w: 0.54, h: 1.88, p: '#18294d', a: '#cbd5e1', emblem: 'crystal' },
    { x: 18.72, y: 3.38, z: 2.35, ry: -Math.PI * 0.5, w: 0.54, h: 1.88, p: '#18294d', a: '#cbd5e1', emblem: 'crystal' },
    // 墓园后围栏豁口双石柱（苍白悼念织带 + 暗银蓝边）
    { x: 6.20, y: 2.52, z: -3.00, ry: 0.0, w: 0.44, h: 1.48, p: '#d5e0ee', a: '#475569', emblem: 'fleur' },
    { x: 13.40, y: 2.52, z: -3.00, ry: 0.0, w: 0.44, h: 1.48, p: '#d5e0ee', a: '#475569', emblem: 'fleur' },
    // 雪林小边门 sideGate 双石墩正面深蓝悼带
    { x: -1.98, y: 2.94, z: -2.62, ry: 0.0, w: 0.44, h: 1.56, p: '#1d325e', a: '#bfdbfe', emblem: 'crystal' },
    { x: 0.78, y: 2.94, z: -2.62, ry: 0.0, w: 0.44, h: 1.56, p: '#1d325e', a: '#bfdbfe', emblem: 'crystal' },
  ];
  for (let i = 0; i < mourningBanners.length; i++) {
    const bc = mourningBanners[i];
    const bn = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: bc.w,
      height: bc.h,
      primaryColor: bc.p,
      accentColor: bc.a,
      emblem: bc.emblem,
      swallowtail: true,
      fringe: bc.w >= 0.50,
      withRod: true,
      anchor: 'top',
    });
    bn.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) bn.rotation.y = bc.ry;
    group.add(bn);
    bannerAnimators.push({ banner: bn, phase: i * 1.05 });
  }

  /* ==========================================================================
   * 【三】R4 月映积水镜滩、苔石墓道修边与全场接触阴影扎根
   * ========================================================================== */

  // 1. 4 处清冷温润湿露水滩（粗糙度 >= 0.44、压低镜面清漆与环境反射，彻底消灭 props 左下石板死白过曝反光点与黑机油感）
  const puddleConfigs = [
    { x: -15.10, z: 1.62, rx: 1.24, rz: 0.58, col: 0x5c7ea8, lampCol: 0x4c6e98, baseOp: 0.24, seed: 41 },
    { x: -2.35, z: 1.65, rx: 1.38, rz: 0.68, col: 0x6488b4, lampCol: 0x5478a4, baseOp: 0.26, seed: 53 },
    { x: 6.35, z: 0.92, rx: 1.44, rz: 0.70, col: 0x688db8, lampCol: 0x587ca8, baseOp: 0.26, seed: 67 },
    { x: 15.65, z: 1.18, rx: 1.32, rz: 0.64, col: 0x5e82ae, lampCol: 0x5074a0, baseOp: 0.24, seed: 79 },
  ];
  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      lampColor: pc.lampCol,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.024,
    });
    // 强制提高粗糙度下限并压低 clearcoat / envMapIntensity，杜绝点光源在湿石板上烧出死白镜面点与黑机油斑块
    if (puddle.material) {
      puddle.material.roughness = 0.44;
      puddle.material.metalness = 0.04;
      puddle.material.clearcoat = 0.14;
      puddle.material.clearcoatRoughness = 0.48;
      puddle.material.reflectivity = 0.22;
      puddle.material.envMapIntensity = 0.24;
      puddle.material.opacity = 0;
      puddle.material.needsUpdate = true;
    }
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false;
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 2. 苔石墓道修边条石（InstancedMesh 合批，严格避开白色祭坛石台、界碑石座、门墩与桥柱，彻底清零蓝灰条石斜穿祭坛！）
  const curbBlocks = [];
  const addCurbRun = (x0, x1, z, skipRanges = []) => {
    const count = Math.max(2, Math.floor((x1 - x0) / 1.15));
    const step = (x1 - x0) / count;
    for (let i = 0; i < count; i++) {
      const cx = x0 + (i + 0.5) * step;
      const halfSpan = step * 0.48;
      let blocked = false;
      for (let s = 0; s < skipRanges.length; s++) {
        if (cx + halfSpan > skipRanges[s][0] && cx - halfSpan < skipRanges[s][1]) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      curbBlocks.push({
        x: cx,
        z: z + (((i * 19) % 5) - 2) * 0.008,
        sx: step * 0.90,
        sy: 0.085 + (i % 3) * 0.012,
        sz: 0.22 + (i % 2) * 0.02,
        ry: (((i * 7) % 5) - 2) * 0.010,
      });
    }
  };
  // 北缘条石：严格绕开利维莫尔镇旧界碑 [-19.8,-18.3]、西桥墩 [-12.2,-11.0]、西门北柱 [0.95,2.25]、献花石龛白色祭坛石台 [12.80,14.80]
  addCurbRun(-18.2, -12.15, -1.78);
  addCurbRun(-19.2, -12.15, 2.58);
  addCurbRun(-3.85, -2.15, -1.78);
  addCurbRun(2.30, 18.6, -1.78, [[12.80, 14.80]]);
  // 南缘条石：严格绕开西门南柱 [0.95,2.25] 与桥东柱 [-4.95,-3.85]
  addCurbRun(-3.85, 18.6, 2.58, [[0.95, 2.25]]);

  const curbStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8091a8,
    bumpMap: bumpAshlar,
    bumpScale: 0.038,
    roughnessMap: roughAshlar,
    roughness: roughAshlar ? 0.96 : 0.86,
    metalness: 0.02,
    envMapIntensity: 0.22,
  }));
  const curbInst = buildInstanced(new THREE.BoxGeometry(1, 1, 1), curbStoneMat, curbBlocks, (o, it) => {
    o.position.set(it.x, it.sy * 0.5, it.z);
    o.rotation.y = it.ry;
    o.scale.set(it.sx, it.sy, it.sz);
  });
  if (curbInst) {
    const curbCol = new THREE.Color();
    for (let i = 0; i < curbBlocks.length; i++) {
      const h1 = Math.abs(Math.sin(i * 12.9898 + 4.1414) * 43758.5453) % 1;
      const h2 = Math.abs(Math.sin(i * 78.233 + 1.618) * 19341.271) % 1;
      // 单块路缘条石 ±10% 确定性明暗微差 + 微妙冷青/风化灰暖温抖动
      const shade = 0.87 * (0.90 + h1 * 0.20);
      const temp = (h2 - 0.5) * 0.055;
      curbCol.setRGB(
        Math.min(1.0, shade * (0.96 + temp)),
        Math.min(1.0, shade * 0.98),
        Math.min(1.0, shade * (1.02 - temp))
      );
      curbInst.setColorAt(i, curbCol);
    }
    if (curbInst.instanceColor) curbInst.instanceColor.needsUpdate = true;
  }

  // 3. 全场关键石柱/墓碑/石灯/门墩/枯柳/苔石接触阴影贴花（彻底去悬浮）
  function addShadow(x, z, w, d, opacity = 0.44, shape = 'oval', y = 0.011) {
    const sh = H.createContactShadowDecal(tracker, { width: w, depth: d, opacity, y, shape, color: 0x0b1220 });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // 主碑三级石阶底
  addShadow(9.8, -4.2, 6.2, 4.1, 0.52, 'rect', 0.014);
  // 16 座古墓碑与石棺底（同步重排净空后的精确坐标）
  [
    [-16.15, -5.75, 1.4, 1.0], [-13.1, -4.8, 1.45, 0.9], [-17.6, -8.2, 1.45, 0.9], [-3.4, -4.4, 1.4, 1.0],
    [3.20, -4.85, 1.5, 0.9], [5.35, -6.75, 1.4, 1.0], [5.60, -4.95, 2.6, 1.5], [11.75, -10.85, 1.4, 1.4],
    [12.45, -6.95, 1.4, 1.0], [13.05, -10.65, 1.5, 0.9], [20.15, -4.45, 1.4, 1.4], [11.1, -8.1, 2.6, 1.5],
    [8.3, -8.4, 1.5, 0.9], [20.15, -8.65, 1.4, 1.0], [9.7, -9.85, 1.45, 0.9], [13.8, -2.45, 1.8, 1.65],
  ].forEach(([tx, tz, tw, td]) => addShadow(tx, tz, tw, td, 0.44, 'rect'));

  // 8 座墓园围栏石柱 + 3 处出口门墩 + 4 座桥头石墩（精准对齐新桥 4 角柱世界坐标）
  [
    [1.6, -3.35], [6.2, -3.35], [13.4, -3.35], [18.6, -3.35],
    [1.6, -1.35], [1.6, 2.35], [7.6, 3.85], [11.8, 3.85],
    [-19.1, -1.35], [-1.95, -2.95], [0.75, -2.95], [19.25, -1.55], [19.25, 2.35],
    [-11.62, -1.26], [-11.62, 1.66], [-4.38, -1.26], [-4.38, 1.66],
  ].forEach(([px, pz]) => addShadow(px, pz, 1.18, 1.18, 0.44, 'rect'));

  // 4 盏哥特墓园石灯柱（已移除碰撞的 -3.9,-1.8）+ 3 棵枯柳 + 6 块前景苔石底（同步避开前景铁围栏）
  [[2.4, -2.6], [7.4, -3.1], [12.2, -3.1], [16.2, -2.5]].forEach(([lx, lz]) => {
    addShadow(lx, lz, 0.96, 0.96, 0.40, 'rect');
  });
  [[6.4, -8.6], [16.25, -10.35], [2.15, -6.15]].forEach(([wx, wz]) => addShadow(wx, wz, 2.2, 2.2, 0.42, 'oval'));
  [[-16.2, 4.38], [-12.1, 4.48], [-3.8, 4.42], [0.8, 4.42], [8.8, 4.38], [16.6, 4.25]].forEach(([rx, rz]) => {
    addShadow(rx, rz, 1.35, 1.05, 0.36, 'oval');
  });
  // 西岸旧矮石墙与东侧锻铁石基围栏条状接地 AO
  addShadow(-17.1, -6.5, 3.3, 0.92, 0.42, 'rect');
  addShadow(-13.15, -6.5, 2.6, 0.90, 0.40, 'rect');
  addShadow(3.9, -3.35, 4.4, 0.84, 0.38, 'rect');
  addShadow(16.0, -3.35, 5.2, 0.84, 0.38, 'rect');

  /* ==========================================================================
   * 【四】R7 苍蓝幽雾微尘、银月光斑与低空缓行墓园地面幽雾带
   * ========================================================================== */

  const dustConfigs = [
    // 西林引水渠桥洞与案发泥径苍蓝微尘
    {
      x: -10.5, y: 2.55, z: -1.15, rz: -0.18,
      opts: { count: 72, width: 8.6, height: 4.8, depth: 4.4, colors: [0xbae6fd, 0xdbeafe, 0x93c5fd, 0xc7d2fe], size: 20, opacity: 0.66, speed: 0.24, seed: 901 },
    },
    // 中央雪林小边门与罗文东岸冷月微尘
    {
      x: -1.2, y: 2.75, z: -1.85, rz: -0.14,
      opts: { count: 56, width: 6.4, height: 4.6, depth: 3.8, colors: [0x93c5fd, 0xe0f2fe, 0xbae6fd, 0xdbeafe], size: 19, opacity: 0.62, speed: 0.22, seed: 902 },
    },
    // 公爵主碑与哀悼天使上方银蓝光尘
    {
      x: 9.8, y: 3.65, z: -3.25, rz: -0.12,
      opts: { count: 78, width: 7.8, height: 5.8, depth: 4.2, colors: [0xe0f2fe, 0xbae6fd, 0xc4b5fd, 0x93c5fd], size: 22, opacity: 0.72, speed: 0.26, seed: 903 },
    },
    // 墓园东段献花碑与古墓林冷雾尘
    {
      x: 15.2, y: 2.65, z: -2.25, rz: 0.14,
      opts: { count: 48, width: 5.8, height: 4.4, depth: 3.6, colors: [0xdbeafe, 0xbae6fd, 0xfef3c7, 0x93c5fd], size: 18, opacity: 0.60, speed: 0.22, seed: 904 },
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

  // 低空缓行墓园地面苍蓝幽雾带（3 层柔边水平漂移雾纱，贴地 y = 0.16..0.34）
  const veilTex = createGroundMistVeilTex(THREE, tracker);
  if (veilTex) {
    const veilGeo = tracker.geo(new THREE.PlaneGeometry(14.5, 5.2));
    veilGeo.rotateX(-Math.PI * 0.5);
    [
      { x: -12.5, y: 0.16, z: -1.35, speed: 0.22, amp: 2.2, baseOp: 0.26 },
      { x: 1.8, y: 0.22, z: -2.15, speed: 0.18, amp: 2.6, baseOp: 0.28 },
      { x: 11.4, y: 0.28, z: -3.05, speed: 0.16, amp: 2.4, baseOp: 0.30 },
    ].forEach((vc, idx) => {
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: veilTex,
        color: 0x8bb6e8,
        transparent: true,
        opacity: vc.baseOp,
        depthWrite: false,
      }));
      const mesh = new THREE.Mesh(veilGeo, mat);
      mesh.position.set(vc.x, vc.y, vc.z);
      group.add(mesh);
      mistVeils.push({ mesh, mat, baseX: vc.x, speed: vc.speed, amp: vc.amp, baseOp: vc.baseOp, phase: idx * 2.1 });
    });
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */

  let prevPlayerX = null;
  let prevPlayerZ = null;
  const puddleEnvScratch = { nightFactor: 0, duskFactor: 0, sunFactor: 0, rainIntensity: 0 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const fog = safeEnv.fogDensity || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景壁灯暖琥珀微光呼吸（克制不裁剪纯白）
    sconceGlowMat.emissiveIntensity = Math.min(1.08, 0.48 + dusk * 0.38 + night * 0.48 + lightning * 0.35
      + Math.sin(elapsed * 3.1) * 0.08);

    // 2. 暗青常春藤、冷杉枯枝与雾柳垂帘随夜风轻摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.028;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.05 + wind * 1.2) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.78 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 苍白与深蓝悼念织带挂幡微风摇曳
    const bannerStr = 0.42 + wind * 1.35;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStr);
    }

    // 4. 4 处清冷月映积水镜滩：柔化夜间暖黄反光条纹，联动雨势与主角踏水涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const weatherStr = String(safeEnv.weather || '').toLowerCase();
    const isWet = weatherStr !== 'clear' && rain >= 0.05;
    const wetBlend = isWet ? Math.min(1, (rain - 0.04) / 0.42) : 0;

    puddleEnvScratch.nightFactor = night * 0.10;
    puddleEnvScratch.duskFactor = dusk * 0.12;
    puddleEnvScratch.sunFactor = safeEnv.sunFactor || 0;
    puddleEnvScratch.rainIntensity = isWet ? rain : 0;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = isWet;
      if (!isWet) {
        if (pe.puddle.material) pe.puddle.material.opacity = 0;
        continue;
      }
      pe.puddle.update(elapsed, puddleEnvScratch);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.36, pe.baseOp * (0.76 + rain * 0.32 + night * 0.06) * wetBlend);
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 苍蓝幽雾微尘粒子与低空缓行地面幽雾带
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    for (let i = 0; i < mistVeils.length; i++) {
      const mv = mistVeils[i];
      mv.mesh.position.x = mv.baseX + Math.sin(elapsed * mv.speed * (0.65 + wind) + mv.phase) * mv.amp;
      mv.mat.opacity = Math.min(0.52, mv.baseOp * (0.72 + fog * 0.72 + night * 0.24));
    }
  }

  function dispose() {
    for (let i = 0; i < maskedItems.length; i++) {
      try {
        maskedItems[i].obj.visible = maskedItems[i].prevVisible;
      } catch (_) {}
    }
    maskedItems.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    mistVeils.length = 0;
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

function enhanceProps(THREE, ctx, built) {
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

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
