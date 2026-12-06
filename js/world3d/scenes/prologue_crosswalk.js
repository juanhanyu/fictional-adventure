/**
 * prologue_crosswalk.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 序章灵魂场景：前世记忆 · 槐树教室与雨夜十字路口
 *
 * 双幕电影级无缝衔接架构：
 *   左半段 (x: -18.5 ~ -1.0) —— 夕阳斜照的现代中学窗边教室 + 窗外古槐 + 左侧冰晶时空裂隙
 *   中央带 (x: -1.0  ~  1.5) —— 记忆断裂过渡带（悬浮木板/墙体碎片 + 暖金/冷蓝光尘交融）
 *   右半段 (x:  1.5  ~ 21.0) —— 湿滑雨夜现代都市十字路口 + 红绿信号灯 + 24H霓虹便利店 + 定格远光车灯
 * 终章精修增补：古槐全数深退窗外远景零穿模、双幕定制分裂天穹+右侧限定雨幕、底板延伸消除下缘蓝隙、
 *               压低便利店与信号灯过曝自发光、下移竖排霓虹避开HUD、V3 终极精修浅蓝轿车精细格栅+左右分离高亮双远光灯芯+两道清透渐变独立锥形光束（压低巨型白雾 55%–60% 保全黑白斑马线与双黄线）
 */

export const SCENE_META = {
  id: 'prologue_crosswalk',
  isInterior: true, // 关闭全屏室外降雨，由本场景自定义「左暖阳晴空 / 右限定雨幕」双幕天气系统！
  leafType: 'petal', // 五月初夏场景：覆盖 registry 默认 maple，杜绝深秋红枫叶飘入雨夜！
  walkBounds: { minX: -18, maxX: 18, minZ: -2.8, maxZ: 2.8 },
  camera: { height: 4.9, dist: 16.2, fov: 38, lookY: 2.3, minX: -12, maxX: 12 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['红绿灯与时间冻结开关', '夕阳教室课桌·飘落槐叶'],
};

// 确定性伪随机数生成器，确保布局与纹理在每次载入时稳定一致
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildScene(THREE, ctx) {
  const { worldTex, texLib, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const timers = [];
  let disposed = false;

  const scheduleTimer = (fn, ms) => {
    const id = setTimeout(() => {
      if (!disposed) fn();
    }, ms);
    timers.push(id);
  };

  // 工具函数：生成并自动登记 CanvasTexture（含无 DOM 环境安全兜底与 sRGB / 线性色彩空间适配）
  function makeCanvasTex(w, h, drawFn, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (g) drawFn(g, w, h);
    const tex = new THREE.CanvasTexture(c);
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
    } else if (!srgb && 'NoColorSpace' in THREE) {
      tex.colorSpace = THREE.NoColorSpace;
    }
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function safeWorldTexCall(fn) {
    try {
      return fn();
    } catch (_) {
      return null;
    }
  }
  const glowDiscTex = safeWorldTexCall(() => (worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null));

  // 安全克隆复用共享贴图，避免篡改全局贴图缓存的 repeat 参数（兼容 sRGB 与非颜色 PBR 通道）
  function cloneWorldTex(srcTex, rx = 1, ry = 1, { srgb = true } = {}) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (srgb && 'SRGBColorSpace' in THREE) {
      t.colorSpace = THREE.SRGBColorSpace;
    } else if (!srgb && 'NoColorSpace' in THREE) {
      t.colorSpace = THREE.NoColorSpace;
    }
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全可选链读取 PBR 法线 / 粗糙度贴图（零空指针、兼容 texLib & worldTex，且在无 DOM 环境下优雅降级）
  function resolvePbrNormal(fallbackKey, rx = 1, ry = 1, preferredTex = null) {
    const raw = preferredTex || safeWorldTexCall(() => worldTex?.normals?.[fallbackKey]) || null;
    return raw ? cloneWorldTex(raw, rx, ry, { srgb: false }) : null;
  }

  function resolvePbrRough(fallbackKey, rx = 1, ry = 1, preferredTex = null) {
    const raw = preferredTex || safeWorldTexCall(() => worldTex?.roughness?.[fallbackKey]) || null;
    return raw ? cloneWorldTex(raw, rx, ry, { srgb: false }) : null;
  }

  // 由程序化高度 Canvas 安全生成 Sobel 法线贴图（支持无 createNormalFromCanvas 环境优雅降级）
  function makeProceduralNormal(w, h, drawHeightFn, {
    strength = 2.4,
    repeat = true,
    rx = 1,
    ry = 1,
    fallbackKey = 'ashlar',
  } = {}) {
    if (typeof document !== 'undefined' && typeof worldTex?.createNormalFromCanvas === 'function') {
      const hc = document.createElement('canvas');
      hc.width = w;
      hc.height = h;
      const g = hc.getContext('2d');
      if (g) {
        drawHeightFn(g, w, h);
        const nTex = worldTex.createNormalFromCanvas(hc, strength, { repeat, rx, ry });
        if (nTex) return tracker.tex(nTex);
      }
    }
    return resolvePbrNormal(fallbackKey, rx, ry);
  }

  // 安全组装标准 PBR 材质参数（过滤 null/undefined 通道避免 Shader 异常）
  function pbrParams(baseOpts, { normalMap = null, normalScale = 0.85, roughnessMap = null, bumpMap = null, bumpScale = 0.02 } = {}) {
    const out = Object.assign({}, baseOpts);
    if (normalMap) {
      out.normalMap = normalMap;
      out.normalScale = new THREE.Vector2(normalScale, normalScale);
    }
    if (roughnessMap) out.roughnessMap = roughnessMap;
    if (bumpMap && !normalMap) {
      out.bumpMap = bumpMap;
      out.bumpScale = bumpScale;
    }
    return out;
  }

  // =========================================================================
  // 一、专属高精度程序化 Canvas 纹理套件
  // =========================================================================

  // 1. 深绿教室粉笔黑板纹理（几何圆弧简图、原神/枫丹风异世界花体粉笔板书、窗外古槐枝叶与小太阳涂鸦，零汉字/英文/数字）
  const chalkboardTex = makeCanvasTex(1024, 512, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#18362a');
    bg.addColorStop(0.5, '#1e4234');
    bg.addColorStop(1, '#142d23');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 粉笔擦拭产生的柔和白灰粉尘痕
    const rng = mulberry32(4109);
    for (let i = 0; i < 65; i++) {
      c.fillStyle = `rgba(235, 246, 240, ${0.015 + rng() * 0.032})`;
      c.fillRect(rng() * w, rng() * h, 40 + rng() * 140, 14 + rng() * 38);
    }

    c.lineCap = 'round';
    c.lineJoin = 'round';

    // 左侧：几何圆弧与三角形简图 + 粉笔异世界花体批注（零字母数字）
    if (typeof H?.drawFantasyScript === 'function') {
      H.drawFantasyScript(c, 195, 86, 240, {
        size: 20,
        color: 'rgba(220, 245, 235, 0.80)',
        accentColor: 'rgba(253, 224, 130, 0.85)',
        align: 'center',
        seed: 4101,
        density: 0.78,
        withFlourish: true,
      });
    }
    c.strokeStyle = 'rgba(244, 248, 244, 0.86)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(195, 232, 92, 0, Math.PI * 2);
    c.stroke();

    c.beginPath();
    c.moveTo(103, 232);
    c.lineTo(287, 232);
    c.lineTo(238, 150);
    c.closePath();
    c.stroke();

    // 黄色辅助半径与直角记号
    c.strokeStyle = 'rgba(253, 224, 130, 0.85)';
    c.lineWidth = 2.4;
    c.setLineDash([7, 6]);
    c.beginPath();
    c.moveTo(195, 232);
    c.lineTo(238, 150);
    c.stroke();
    c.setLineDash([]);
    // 圆心与三顶点粉笔小圆点
    [[195, 232], [103, 232], [287, 232], [238, 150]].forEach(([px, py]) => {
      c.fillStyle = 'rgba(253, 224, 130, 0.90)';
      c.beginPath(); c.arc(px, py, 4.2, 0, Math.PI * 2); c.fill();
    });
    if (typeof H?.drawFantasyScript === 'function') {
      H.drawFantasyScript(c, 195, 368, 230, {
        size: 16,
        color: 'rgba(244, 248, 244, 0.84)',
        align: 'center',
        seed: 4102,
        density: 0.76,
      });
      H.drawFantasyScript(c, 195, 408, 250, {
        size: 16,
        color: 'rgba(253, 224, 130, 0.88)',
        align: 'center',
        seed: 4103,
        density: 0.82,
      });
    }

    // 分隔虚线
    c.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(372, 46);
    c.lineTo(372, h - 46);
    c.moveTo(725, 46);
    c.lineTo(725, h - 46);
    c.stroke();

    // 中央：枫丹风粉笔花体板书框（零中英文字）
    c.strokeStyle = 'rgba(255, 255, 255, 0.44)';
    c.lineWidth = 2;
    c.strokeRect(408, 114, 280, 174);
    if (typeof H?.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(c, 420, 62, 256, 218, {
        size: 16,
        lineHeight: 30,
        lines: 5,
        color: 'rgba(242, 248, 245, 0.84)',
        titleColor: 'rgba(255, 247, 214, 0.92)',
        accentColor: 'rgba(253, 224, 130, 0.82)',
        seed: 4110,
        withHeader: true,
        withDivider: true,
      });
    }

    // 下方粉笔便签框 + 暖粉异世界花体笔记
    c.strokeStyle = 'rgba(251, 191, 168, 0.82)';
    c.lineWidth = 2.6;
    c.strokeRect(408, 314, 280, 142);
    if (typeof H?.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(c, 426, 330, 244, 112, {
        size: 15,
        lineHeight: 28,
        lines: 2,
        color: 'rgba(245, 250, 246, 0.86)',
        titleColor: 'rgba(253, 186, 168, 0.94)',
        accentColor: 'rgba(253, 230, 138, 0.86)',
        seed: 4125,
        withHeader: true,
        withDivider: false,
      });
    }

    // 右侧：窗外古槐枝叶与槐花小涂鸦 + 粉笔花体题眉
    if (typeof H?.drawFantasyScript === 'function') {
      H.drawFantasyScript(c, 868, 86, 210, {
        size: 18,
        color: 'rgba(187, 247, 208, 0.84)',
        accentColor: 'rgba(254, 240, 138, 0.86)',
        align: 'center',
        seed: 4140,
        density: 0.74,
        withFlourish: true,
      });
    }

    c.strokeStyle = 'rgba(220, 245, 224, 0.85)';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(758, 220);
    c.quadraticCurveTo(845, 170, 965, 192);
    c.moveTo(832, 184);
    c.quadraticCurveTo(875, 138, 932, 132);
    c.moveTo(860, 188);
    c.quadraticCurveTo(902, 238, 956, 256);
    c.stroke();

    // 粉笔小槐叶与小花簇
    const leafSpots = [
      [795, 198], [824, 170], [858, 152], [892, 138], [928, 130],
      [888, 184], [932, 188], [964, 194], [898, 224], [938, 248],
    ];
    leafSpots.forEach(([lx, ly], i) => {
      c.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(167, 243, 208, 0.82)';
      c.beginPath();
      c.ellipse(lx, ly, 12, 6, (i % 2 ? 0.5 : -0.45), 0, Math.PI * 2);
      c.fill();
    });

    // 角落小太阳与花体小落款
    c.strokeStyle = 'rgba(253, 186, 116, 0.86)';
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(870, 365, 34, 0, Math.PI * 2);
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath();
      c.moveTo(870 + Math.cos(a) * 42, 365 + Math.sin(a) * 42);
      c.lineTo(870 + Math.cos(a) * 54, 365 + Math.sin(a) * 54);
      c.stroke();
    }
    if (typeof H?.drawFantasyScript === 'function') {
      H.drawFantasyScript(c, 870, 452, 190, {
        size: 15,
        color: 'rgba(248, 250, 252, 0.72)',
        align: 'center',
        seed: 4155,
        density: 0.72,
      });
    }
  });

  // 2. 摊开的手写白色笔记本页面纹理（主角课桌特写，枫丹风手写异世界花体笔记 + 槐叶标本）
  const notebookTex = makeCanvasTex(512, 384, (c, w, h) => {
    c.fillStyle = '#fbf8f1';
    c.fillRect(0, 0, w, h);

    // 书脊阴影
    const spine = c.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
    spine.addColorStop(0, 'rgba(120, 95, 70, 0)');
    spine.addColorStop(0.5, 'rgba(90, 70, 50, 0.34)');
    spine.addColorStop(1, 'rgba(120, 95, 70, 0)');
    c.fillStyle = spine;
    c.fillRect(w * 0.44, 0, w * 0.12, h);

    // 横格浅蓝线
    c.strokeStyle = 'rgba(147, 197, 253, 0.55)';
    c.lineWidth = 1.4;
    for (let y = 44; y < h - 24; y += 26) {
      c.beginPath();
      c.moveTo(22, y); c.lineTo(w * 0.47, y);
      c.moveTo(w * 0.53, y); c.lineTo(w - 22, y);
      c.stroke();
    }

    // 蓝钢笔异世界花体手写笔记（原神/枫丹风纯矢量，零文字）
    if (typeof H?.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(c, 28, 30, w * 0.41, h - 64, {
        size: 13,
        lineHeight: 26,
        lines: 8,
        color: 'rgba(30, 64, 145, 0.80)',
        titleColor: 'rgba(20, 48, 120, 0.90)',
        accentColor: '#c89e4b',
        seed: 4201,
        withHeader: true,
        withDivider: true,
      });
      H.drawFantasyGlyphBlock(c, w * 0.56, 30, w * 0.38, h * 0.48, {
        size: 13,
        lineHeight: 26,
        lines: 4,
        color: 'rgba(30, 64, 145, 0.76)',
        accentColor: '#60a5fa',
        seed: 4209,
        withHeader: false,
      });
    } else {
      c.strokeStyle = 'rgba(30, 64, 145, 0.78)';
      c.lineWidth = 2.2;
      for (let row = 0; row < 9; row++) {
        const y = 39 + row * 26;
        c.beginPath();
        c.moveTo(30, y);
        for (let x = 36; x < w * 0.44 - (row % 3) * 26; x += 12) {
          c.lineTo(x, y + Math.sin(x * 0.4 + row) * 2.5);
        }
        c.stroke();
      }
    }

    // 右下页压夹的翠绿槐叶标本与小圆圈标注
    c.save();
    c.translate(w * 0.74, h * 0.68);
    c.rotate(-0.35);
    c.fillStyle = '#4ade80';
    c.beginPath();
    c.ellipse(0, 0, 32, 16, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#15803d';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-30, 0); c.lineTo(30, 0);
    c.stroke();
    c.restore();
  });

  // 3. 便利店顶部柔和三色无字暖光装饰檐板纹理（零店名/零24H/零OPEN文字，保留都市雨夜暖冷层次）
  const storeSignTex = makeCanvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#0a1426';
    c.fillRect(0, 0, w, h);

    // 顶部克制冰晶青蓝霓虹灯带
    const topBand = c.createLinearGradient(0, 0, w, 0);
    topBand.addColorStop(0, '#0891b2');
    topBand.addColorStop(0.5, '#2563eb');
    topBand.addColorStop(1, '#0891b2');
    c.fillStyle = topBand;
    c.fillRect(14, 16, w - 28, 34);

    // 中段柔和磨砂珍珠暖白光带（压降亮度防过曝，零任何文字）
    const midBand = c.createLinearGradient(0, 58, 0, 192);
    midBand.addColorStop(0, '#c8dceb');
    midBand.addColorStop(0.52, '#dbe6ee');
    midBand.addColorStop(1, '#c2d5e6');
    c.fillStyle = midBand;
    c.fillRect(14, 58, w - 28, 134);
    c.strokeStyle = 'rgba(15, 23, 42, 0.20)';
    c.lineWidth = 3;
    c.strokeRect(16, 60, w - 32, 130);

    // 柔和水平分格装饰细条（纯现代建筑灯箱肌理）
    c.fillStyle = 'rgba(14, 116, 144, 0.16)';
    c.fillRect(18, 116, w - 36, 18);

    // 左侧极简几何双叶星圆图标（无字纯图形）
    c.fillStyle = '#0369a1';
    c.beginPath();
    c.arc(118, 125, 44, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#e11d48';
    c.lineWidth = 4.5;
    c.stroke();
    c.fillStyle = '#e0f2fe';
    c.beginPath();
    c.moveTo(118, 96); c.lineTo(128, 115); c.lineTo(147, 125); c.lineTo(128, 135);
    c.lineTo(118, 154); c.lineTo(108, 135); c.lineTo(89, 125); c.lineTo(108, 115);
    c.closePath();
    c.fill();

    // 右侧极简柔和暖粉光胶囊灯徽（无字）
    c.fillStyle = '#9f1239';
    c.beginPath();
    c.arc(912, 125, 26, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#fda4af';
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = '#ffe4e6';
    c.beginPath();
    c.arc(912, 125, 9, 0, Math.PI * 2);
    c.fill();

    // 底部柔和品红/玫瑰霓虹灯带
    const botBand = c.createLinearGradient(0, 0, w, 0);
    botBand.addColorStop(0, '#be185d');
    botBand.addColorStop(0.5, '#e11d48');
    botBand.addColorStop(1, '#a21caf');
    c.fillStyle = botBand;
    c.fillRect(14, 200, w - 28, 36);
  });

  // 4. 便利店半透明落地橱窗玻璃微反光纹理（移除全部促销字条，主体清透展示 3D 货架纵深）
  const storeGlassOverlayTex = makeCanvasTex(1024, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);

    // 极柔和斜向雨夜玻璃微反光条带（不糊白、不挡内部货架）
    const reflA = c.createLinearGradient(0, 0, w * 0.35, h);
    reflA.addColorStop(0, 'rgba(186, 224, 250, 0.14)');
    reflA.addColorStop(0.5, 'rgba(218, 238, 255, 0.05)');
    reflA.addColorStop(1, 'rgba(186, 224, 250, 0.0)');
    c.fillStyle = reflA;
    c.beginPath();
    c.moveTo(85, 0); c.lineTo(185, 0); c.lineTo(75, h); c.lineTo(0, h);
    c.closePath();
    c.fill();

    c.beginPath();
    c.moveTo(640, 0); c.lineTo(720, 0); c.lineTo(595, h); c.lineTo(525, h);
    c.closePath();
    c.fill();

    // 自动门中段横向安全磨砂警示细条（日系便利店标志细节，零文字）
    c.fillStyle = 'rgba(210, 232, 248, 0.24)';
    c.fillRect(w * 0.38, h * 0.56, w * 0.24, 8);
    c.fillStyle = 'rgba(56, 189, 248, 0.38)';
    c.fillRect(w * 0.38, h * 0.585, w * 0.24, 4);

    // 玻璃外侧细腻雨珠反光微粒
    const rng = mulberry32(8827);
    c.fillStyle = 'rgba(205, 234, 255, 0.26)';
    for (let i = 0; i < 90; i++) {
      const rx = rng() * w;
      const ry = rng() * h;
      const rr = 1.2 + rng() * 2.0;
      c.beginPath();
      c.arc(rx, ry, rr, 0, Math.PI * 2);
      c.fill();
    }
  });

  // 5. 自动贩卖机发光面板纹理（柔化白底防过曝，顶部纯冷暖色标无文字）
  const vendingTex = makeCanvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#c8d3e0';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#0369a1';
    c.fillRect(16, 18, w - 32, 48);
    // 左冷冰蓝雪点 + 右暖红波纹图标（零文字）
    c.fillStyle = '#7dd3fc';
    c.beginPath(); c.arc(76, 42, 13, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fb7185';
    c.beginPath(); c.arc(180, 42, 13, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(240, 249, 255, 0.72)';
    c.fillRect(102, 39, 52, 6);

    // 发光饮品陈列窗
    c.fillStyle = '#cfe0ee';
    c.fillRect(18, 80, w - 36, 252);
    const cols = ['#dc2626', '#d97706', '#0284c7', '#16a34a', '#db2777', '#4f46e5'];
    for (let r = 0; r < 3; r++) {
      const y = 148 + r * 78;
      c.fillStyle = r === 2 ? '#dc2626' : '#0369a1';
      c.fillRect(22, y + 6, w - 44, 12);
      for (let k = 0; k < 6; k++) {
        c.fillStyle = cols[(r * 2 + k) % cols.length];
        c.fillRect(28 + k * 34, y - 34, 22, 36);
      }
    }
    // 取物口
    c.fillStyle = '#1e293b';
    c.fillRect(26, 392, w - 52, 82);
  });

  // 6. 远景都市夜楼窗灯剪影纹理
  const skylineWindowTex = makeCanvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#090e1c';
    c.fillRect(0, 0, w, h);
    const rng = mulberry32(9137);
    const cols = 8, rows = 20;
    const cw = w / cols, rh = h / rows;
    for (let r = 1; r < rows - 1; r++) {
      for (let k = 1; k < cols - 1; k++) {
        const p = rng();
        if (p > 0.62) {
          c.fillStyle = p > 0.88 ? '#fef08a' : p > 0.76 ? '#7dd3fc' : '#fed7aa';
          c.fillRect(k * cw + 5, r * rh + 5, cw - 10, rh - 10);
        } else if (p > 0.45) {
          c.fillStyle = 'rgba(51, 65, 85, 0.65)';
          c.fillRect(k * cw + 5, r * rh + 5, cw - 10, rh - 10);
        }
      }
    }
  }, { repeat: true, rx: 1, ry: 1 });

  // 8. 教室墙报与挂钟钟面纹理
  const bulletinTex = makeCanvasTex(512, 320, (c, w, h) => {
    c.fillStyle = '#b48b5a';
    c.fillRect(0, 0, w, h);
    const papers = [
      [26, 26, 138, 126, '#fffbeb'],
      [184, 34, 142, 110, '#e0f2fe'],
      [346, 24, 136, 132, '#ffe4e6'],
      [40, 174, 170, 116, '#dcfce7'],
      [234, 168, 240, 122, '#fef9c3'],
    ];
    papers.forEach(([px, py, pw, ph, col]) => {
      c.fillStyle = col;
      c.fillRect(px, py, pw, ph);
      c.fillStyle = '#ef4444';
      c.beginPath(); c.arc(px + pw * 0.5, py + 10, 5, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(51, 65, 85, 0.5)';
      for (let ly = py + 28; ly < py + ph - 16; ly += 16) {
        c.fillRect(px + 14, ly, pw - 28, 4);
      }
    });
  });

  const classroomClockTex = makeCanvasTex(256, 256, (c, w, h) => {
    const cx = w * 0.5, cy = h * 0.5;
    c.fillStyle = '#f8fafc';
    c.beginPath(); c.arc(cx, cy, 118, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#334155';
    c.lineWidth = 10;
    c.stroke();
    c.fillStyle = '#0f172a';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.beginPath();
      c.arc(cx + Math.cos(a) * 94, cy + Math.sin(a) * 94, i % 3 === 0 ? 6 : 3.5, 0, Math.PI * 2);
      c.fill();
    }
    // 固定在 17:28 的时针与分针
    c.strokeStyle = '#0f172a';
    c.lineCap = 'round';
    c.lineWidth = 7;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 28, cy + 56); c.stroke();
    c.lineWidth = 5;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 12, cy + 84); c.stroke();
  });

  // 9. 槐树小叶纹理（用于 110 枚飘落槐叶粒子）
  const locustLeafTex = makeCanvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const g = c.createLinearGradient(24, 16, 104, 112);
    g.addColorStop(0, '#bbf7d0');
    g.addColorStop(0.45, '#4ade80');
    g.addColorStop(1, '#15803d');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(64, 12);
    c.bezierCurveTo(106, 36, 104, 88, 64, 116);
    c.bezierCurveTo(24, 88, 22, 36, 64, 12);
    c.fill();
    c.strokeStyle = 'rgba(255, 251, 214, 0.72)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(64, 18); c.lineTo(64, 112);
    c.stroke();
  });

  // 10. 人行横道小人图标纹理（红灯立人 / 绿灯行人）
  function makePedIconTex(isWalk) {
    return makeCanvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#070b14';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.strokeStyle = '#ffffff';
      c.lineCap = 'round';
      // 头部
      c.beginPath();
      c.arc(64, 28, 12, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 11;
      if (isWalk) {
        // 迈步行走剪影
        c.beginPath();
        c.moveTo(64, 44); c.lineTo(62, 78);
        c.moveTo(62, 52); c.lineTo(40, 68);
        c.moveTo(64, 52); c.lineTo(86, 66);
        c.moveTo(62, 78); c.lineTo(44, 108);
        c.moveTo(62, 78); c.lineTo(84, 106);
        c.stroke();
      } else {
        // 站立停止剪影
        c.beginPath();
        c.moveTo(64, 44); c.lineTo(64, 80);
        c.moveTo(46, 54); c.lineTo(82, 54);
        c.moveTo(46, 54); c.lineTo(44, 78);
        c.moveTo(82, 54); c.lineTo(84, 78);
        c.moveTo(56, 80); c.lineTo(54, 110);
        c.moveTo(72, 80); c.lineTo(74, 110);
        c.stroke();
      }
    });
  }
  const pedStopTex = makePedIconTex(false);
  const pedWalkTex = makePedIconTex(true);

  // 12. 东京写实人行道透水方砖混凝土纹理 + Sobel PBR 法线贴图 + 0.78..0.92 粗砺哑光粗糙度贴图
  const sidewalkTileTex = makeCanvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#252c38';
    c.fillRect(0, 0, w, h);
    const rng = mulberry32(64011);
    const rows = 4, cols = 4;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const v = 94 + Math.floor((rng() - 0.5) * 26);
        const warm = Math.floor((rng() - 0.5) * 8);
        c.fillStyle = `rgb(${v - 4 + warm}, ${v}, ${v + 8 - Math.round(warm * 0.4)})`;
        c.fillRect(k * cw + 3.5, r * rh + 3.5, cw - 7, rh - 7);
        // 砖面细微倒角高光与背光深缝压暗
        c.strokeStyle = 'rgba(215, 228, 245, 0.16)';
        c.lineWidth = 2;
        c.strokeRect(k * cw + 5, r * rh + 5, cw - 10, rh - 10);
        c.fillStyle = 'rgba(14, 20, 32, 0.34)';
        c.fillRect(k * cw + 4, (r + 1) * rh - 5.5, cw - 8, 2.5);
      }
    }
    // 细腻水泥骨料与微湿雨斑
    for (let i = 0; i < 2800; i++) {
      const px = rng() * w, py = rng() * h;
      c.fillStyle = rng() > 0.5 ? 'rgba(235,244,255,0.07)' : 'rgba(12,18,34,0.12)';
      c.fillRect(px, py, 1.8 + rng() * 2.2, 1.8 + rng() * 2.2);
    }
  }, { repeat: true, rx: 14, ry: 2.2 });

  const sidewalkTileNorm = makeProceduralNormal(512, 512, (c, w, h) => {
    c.fillStyle = '#121212';
    c.fillRect(0, 0, w, h);
    const rng = mulberry32(64012);
    const rows = 4, cols = 4;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const v = 186 + Math.floor((rng() - 0.5) * 26);
        const bevel = Math.max(96, v - 42);
        c.fillStyle = `rgb(${bevel},${bevel},${bevel})`;
        c.fillRect(k * cw + 3.5, r * rh + 3.5, cw - 7, rh - 7);
        c.fillStyle = `rgb(${v},${v},${v})`;
        c.fillRect(k * cw + 6, r * rh + 6, cw - 12, rh - 12);
      }
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, { strength: 3.1, repeat: true, rx: 14, ry: 2.2, fallbackKey: 'ashlar' });

  const sidewalkTileRough = makeCanvasTex(512, 512, (c, w, h) => {
    // 透水砖缝哑光 0.95 | 干态多孔混凝土砖面 0.78..0.92 | 临缘微潮浅斑 0.48..0.60（彻底消灭塑料反光）
    c.fillStyle = 'rgb(242,242,242)';
    c.fillRect(0, 0, w, h);
    const rng = mulberry32(64013);
    const rows = 4, cols = 4;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const rv = Math.round(199 + rng() * 36); // 0.78..0.92
        c.fillStyle = `rgb(${rv},${rv},${rv})`;
        c.fillRect(k * cw + 4, r * rh + 4, cw - 8, rh - 8);
      }
    }
    for (let i = 0; i < 24; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const rad = 18 + rng() * 44;
      const g = c.createRadialGradient(px, py, 2, px, py, rad);
      g.addColorStop(0, 'rgba(134,134,134,0.48)');
      g.addColorStop(1, 'rgba(216,216,216,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(px, py, rad, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 2200; i++) {
      const rv = rng() > 0.5 ? 236 : 188;
      c.fillStyle = `rgba(${rv},${rv},${rv},0.34)`;
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, { repeat: true, rx: 14, ry: 2.2, srgb: false });
  if (sidewalkTileRough && 'NoColorSpace' in THREE) sidewalkTileRough.colorSpace = THREE.NoColorSpace;

  // 13. 东京规范黄色盲道砖（导盲条纹砖 + 路口圆点警示砖）含立体压花 Sobel 法线
  const tactileStripTex = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#ca8a04';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#eab308';
    c.fillRect(5, 5, w - 10, h - 10);
    // 4 条平行凸起导盲条纹（沿 X 方向延伸）
    for (let i = 0; i < 4; i++) {
      const y = 26 + i * 58;
      c.fillStyle = '#fef08a';
      c.fillRect(14, y, w - 28, 22);
      c.fillStyle = '#facc15';
      c.fillRect(14, y + 4, w - 28, 14);
      c.fillStyle = 'rgba(113, 63, 18, 0.42)';
      c.fillRect(14, y + 22, w - 28, 4);
    }
  }, { repeat: true, rx: 28, ry: 1 });

  const tactileStripNorm = makeProceduralNormal(256, 256, (c, w, h) => {
    c.fillStyle = '#484848';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#909090';
    c.fillRect(6, 6, w - 12, h - 12);
    for (let i = 0; i < 4; i++) {
      const y = 26 + i * 58;
      c.fillStyle = '#f2f2f2';
      c.fillRect(14, y + 2, w - 28, 18);
    }
  }, { strength: 3.4, repeat: true, rx: 28, ry: 1, fallbackKey: 'ashlar' });

  const tactileDotTex = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#ca8a04';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#eab308';
    c.fillRect(5, 5, w - 10, h - 10);
    for (let r = 0; r < 5; r++) {
      for (let k = 0; k < 5; k++) {
        const cx = 32 + k * 48;
        const cy = 32 + r * 48;
        c.fillStyle = 'rgba(113, 63, 18, 0.35)';
        c.beginPath(); c.arc(cx + 2, cy + 3, 13, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fef08a';
        c.beginPath(); c.arc(cx, cy, 12, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#facc15';
        c.beginPath(); c.arc(cx, cy, 8, 0, Math.PI * 2); c.fill();
      }
    }
  }, { repeat: true, rx: 9, ry: 2 });

  const tactileDotNorm = makeProceduralNormal(256, 256, (c, w, h) => {
    c.fillStyle = '#505050';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#888888';
    c.fillRect(6, 6, w - 12, h - 12);
    for (let r = 0; r < 5; r++) {
      for (let k = 0; k < 5; k++) {
        const cx = 32 + k * 48;
        const cy = 32 + r * 48;
        const g = c.createRadialGradient(cx, cy, 2, cx, cy, 13);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.75, '#dadada');
        g.addColorStop(1, '#888888');
        c.fillStyle = g;
        c.beginPath(); c.arc(cx, cy, 13, 0, Math.PI * 2); c.fill();
      }
    }
  }, { strength: 3.6, repeat: true, rx: 9, ry: 2, fallbackKey: 'ashlar' });

  // 14. 现代东京建筑清水混凝土/外墙釉面砖纹理 + PBR 法线
  const buildingConcreteTex = makeCanvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#2c3647';
    c.fillRect(0, 0, w, h);
    const rng = mulberry32(72109);
    const rows = 8, cols = 4;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const v = 54 + Math.floor((rng() - 0.5) * 14);
        c.fillStyle = `rgb(${v - 4}, ${v + 4}, ${v + 16})`;
        c.fillRect(k * cw + 2, r * rh + 2, cw - 4, rh - 4);
        // 预制混凝土拉结螺栓小凹孔
        c.fillStyle = 'rgba(15, 23, 42, 0.45)';
        c.beginPath();
        c.arc(k * cw + 16, r * rh + rh * 0.5, 2.5, 0, Math.PI * 2);
        c.arc(k * cw + cw - 16, r * rh + rh * 0.5, 2.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(200,220,245,0.04)' : 'rgba(8,12,24,0.08)';
      c.fillRect(rng() * w, rng() * h, 2, 3 + rng() * 5);
    }
  }, { repeat: true, rx: 2, ry: 4 });

  const buildingConcreteNorm = makeProceduralNormal(512, 512, (c, w, h) => {
    c.fillStyle = '#303030';
    c.fillRect(0, 0, w, h);
    const rows = 8, cols = 4;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        c.fillStyle = '#c8c8c8';
        c.fillRect(k * cw + 3, r * rh + 3, cw - 6, rh - 6);
        c.fillStyle = '#404040';
        c.beginPath();
        c.arc(k * cw + 16, r * rh + rh * 0.5, 3, 0, Math.PI * 2);
        c.arc(k * cw + cw - 16, r * rh + rh * 0.5, 3, 0, Math.PI * 2);
        c.fill();
      }
    }
  }, { strength: 2.2, repeat: true, rx: 2, ry: 4, fallbackKey: 'ashlar' });

  // 15. 3D 凹进玻璃幕墙内透办公室/居家灯火纹理（按实际楼层 rows × 跨数 cols 1:1 生成，杜绝 10 层压进 1 层！）
  function makeCurtainGlassTex(seed = 101, warmBias = 0.55, rows = 4, cols = 4) {
    const safeRows = Math.max(1, rows);
    const safeCols = Math.max(1, cols);
    const texW = Math.min(512, safeCols * 128);
    const texH = Math.min(1024, safeRows * 128);
    return makeCanvasTex(texW, texH, (c, w, h) => {
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0b1528');
      bg.addColorStop(0.5, '#12203a');
      bg.addColorStop(1, '#091122');
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      const rng = mulberry32(seed);
      const cw = w / safeCols, rh = h / safeRows;
      for (let r = 0; r < safeRows; r++) {
        for (let k = 0; k < safeCols; k++) {
          const lit = rng();
          const padX = Math.max(4, cw * 0.05);
          const padY = Math.max(6, rh * 0.08);
          const x = k * cw + padX, y = r * rh + padY;
          const bw = cw - padX * 2, bh = rh - padY * 2;
          if (lit > 0.34) {
            const isWarm = rng() < warmBias;
            const g = c.createLinearGradient(x, y, x, y + bh);
            if (isWarm) {
              g.addColorStop(0, '#fef0c7');
              g.addColorStop(0.45, '#e8a246');
              g.addColorStop(1, '#683814');
            } else {
              g.addColorStop(0, '#e0f2fe');
              g.addColorStop(0.48, '#7cc4ea');
              g.addColorStop(1, '#1d375c');
            }
            c.fillStyle = g;
            c.fillRect(x, y, bw, bh);
            // 办公室天花板灯带与半拉百叶窗细节
            c.fillStyle = 'rgba(255,255,255,0.62)';
            c.fillRect(x + bw * 0.08, y + bh * 0.05, bw * 0.84, Math.max(3, bh * 0.055));
            // 室内书柜/隔断剪影增加进深真实感
            c.fillStyle = 'rgba(15, 23, 42, 0.24)';
            c.fillRect(x + bw * (0.12 + rng() * 0.4), y + bh * 0.56, bw * 0.34, bh * 0.44);
            const blindH = bh * (0.16 + rng() * 0.38);
            c.fillStyle = 'rgba(12, 20, 38, 0.38)';
            c.fillRect(x, y, bw, blindH);
            c.fillStyle = 'rgba(15, 23, 42, 0.22)';
            const slatStep = Math.max(4, bh * 0.055);
            for (let by = y + slatStep; by < y + blindH; by += slatStep) {
              c.fillRect(x, by, bw, 1.5);
            }
          } else {
            // 暗窗倒映东京雨夜蓝天光斜影
            c.fillStyle = '#162540';
            c.fillRect(x, y, bw, bh);
            c.fillStyle = 'rgba(125, 211, 252, 0.14)';
            c.beginPath();
            c.moveTo(x, y); c.lineTo(x + bw * 0.65, y); c.lineTo(x, y + bh * 0.65);
            c.closePath(); c.fill();
          }
          // 室内玻璃中挺细框
          c.strokeStyle = 'rgba(15, 23, 42, 0.55)';
          c.lineWidth = 2;
          c.strokeRect(x, y, bw, bh);
        }
      }
    }, { repeat: false });
  }
  const curtainWallMats = [];
  const curtainGlassTexCache = new Map();
  function getMatchedCurtainMat(floors, bays, useA, seedBase) {
    const key = `${floors}x${bays}_${useA ? 'A' : 'B'}_${seedBase}`;
    if (curtainGlassTexCache.has(key)) return curtainGlassTexCache.get(key);
    const tex = makeCurtainGlassTex(seedBase, useA ? 0.58 : 0.42, floors, bays);
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: useA ? 0xfff5dc : 0xdbeafe,
      emissiveIntensity: useA ? 0.60 : 0.56,
      roughness: 0.14,
      metalness: 0.54,
    }));
    curtainWallMats.push(mat);
    curtainGlassTexCache.set(key, mat);
    return mat;
  }

  // 16B. 临街商铺精绘温暖内景玻璃橱窗纹理（1024×512：吊灯暖晕、原木分层烘焙/书架、法棍可颂与意式咖啡吧台剪影、雨珠玻璃反光，零文字招牌）
  function makeShopShowcaseTex({ mode = 'bakery' } = {}) {
    return makeCanvasTex(1024, 512, (c, w, h) => {
      const isBakery = mode === 'bakery';
      // 温暖深邃室内空间渐变
      const bg = c.createLinearGradient(0, 0, 0, h);
      if (isBakery) {
        bg.addColorStop(0, '#3a2214');
        bg.addColorStop(0.28, '#8a5224');
        bg.addColorStop(0.68, '#d49a52');
        bg.addColorStop(1, '#2a1a10');
      } else {
        bg.addColorStop(0, '#132238');
        bg.addColorStop(0.26, '#2a4a6d');
        bg.addColorStop(0.68, '#7ba2bf');
        bg.addColorStop(1, '#121c2c');
      }
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);

      // 3 盏黄铜吊灯与温暖柔光扩散光锥
      const lampXs = [180, 512, 844];
      for (let i = 0; i < lampXs.length; i++) {
        const lx = lampXs[i];
        const cone = c.createRadialGradient(lx, 118, 12, lx, 220, 260);
        cone.addColorStop(0, isBakery ? 'rgba(255, 245, 210, 0.92)' : 'rgba(240, 249, 255, 0.85)');
        cone.addColorStop(0.45, isBakery ? 'rgba(251, 191, 102, 0.42)' : 'rgba(147, 197, 253, 0.34)');
        cone.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = cone;
        c.fillRect(lx - 260, 40, 520, 430);

        // 吊线与黄铜伞形灯罩
        c.strokeStyle = '#1e1b18';
        c.lineWidth = 4;
        c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx, 76); c.stroke();
        c.fillStyle = isBakery ? '#b4742a' : '#475569';
        c.beginPath();
        c.moveTo(lx - 38, 106); c.quadraticCurveTo(lx, 62, lx + 38, 106);
        c.closePath(); c.fill();
        c.fillStyle = '#fffbeb';
        c.beginPath(); c.arc(lx, 108, 12, 0, Math.PI * 2); c.fill();
      }

      if (isBakery) {
        // 后墙三层暖橡木烘焙陈列架 + 法棍篮、金黄可颂、圆欧包与玻璃蛋糕罩
        for (let row = 0; row < 3; row++) {
          const sy = 192 + row * 78;
          c.fillStyle = '#4e2c15';
          c.fillRect(46, sy, 560, 12);
          c.fillStyle = '#8b572a';
          c.fillRect(46, sy, 560, 4);
          for (let px = 68; px < 570; px += 62) {
            if (row === 0) {
              // 柳编篮与斜插金黄法棍
              c.fillStyle = '#c88735';
              for (let k = 0; k < 3; k++) {
                c.save();
                c.translate(px + k * 11, sy - 26);
                c.rotate(-0.22 + k * 0.14);
                c.beginPath(); c.ellipse(0, 0, 8, 28, 0, 0, Math.PI * 2); c.fill();
                c.restore();
              }
              c.fillStyle = '#78441d';
              c.fillRect(px - 8, sy - 22, 42, 22);
            } else if (row === 1) {
              // 蓬松金黄可颂与吐司列
              c.fillStyle = '#d9892b';
              c.beginPath(); c.ellipse(px + 14, sy - 12, 22, 11, 0, 0, Math.PI * 2); c.fill();
              c.fillStyle = '#f5be6b';
              c.beginPath(); c.ellipse(px + 14, sy - 15, 14, 6, 0, 0, Math.PI * 2); c.fill();
            } else {
              // 玻璃罩圆蛋糕与点心盘
              c.fillStyle = '#f8fafc';
              c.fillRect(px - 4, sy - 6, 42, 6);
              c.fillStyle = '#f3d1a4';
              c.fillRect(px + 3, sy - 24, 28, 18);
              c.fillStyle = '#fff7ed';
              c.fillRect(px + 3, sy - 26, 28, 5);
              c.strokeStyle = 'rgba(255, 255, 255, 0.45)';
              c.lineWidth = 2;
              c.beginPath(); c.arc(px + 17, sy - 6, 22, Math.PI, 0); c.stroke();
            }
          }
        }
        // 右侧装饰性烘焙手绘花体小黑板（原神/枫丹风纯矢量，零英文字母）
        c.fillStyle = '#1b2621';
        c.fillRect(654, 142, 290, 148);
        c.strokeStyle = '#925c2e';
        c.lineWidth = 6;
        c.strokeRect(654, 142, 290, 148);
        if (typeof H?.drawFantasyGlyphBlock === 'function') {
          H.drawFantasyGlyphBlock(c, 676, 158, 246, 118, {
            size: 16,
            lineHeight: 30,
            lines: 2,
            color: '#fde68a',
            titleColor: '#fef3c7',
            accentColor: '#f59e0b',
            seed: 4301,
            withHeader: true,
            withDivider: true,
          });
        }

        // 前景深胡桃木咖啡吧台 + 黄铜意式咖啡机与热气咖啡杯剪影
        c.fillStyle = '#261710';
        c.fillRect(0, 386, w, 126);
        c.fillStyle = '#6c4223';
        c.fillRect(0, 382, w, 14);
        // 意式咖啡机
        c.fillStyle = '#334155';
        c.fillRect(720, 304, 128, 78);
        c.fillStyle = '#d4a657';
        c.fillRect(732, 314, 104, 16);
        c.fillStyle = '#94a3b8';
        c.fillRect(746, 344, 18, 22);
        c.fillRect(796, 344, 18, 22);
        // 吧台暖白咖啡杯与蛋糕托盘
        c.fillStyle = '#fffbeb';
        c.fillRect(210, 356, 28, 26);
        c.fillRect(256, 356, 28, 26);
        c.fillStyle = '#d97706';
        c.beginPath(); c.arc(415, 366, 26, Math.PI, 0); c.fill();
      } else {
        // 书房书店：顶天立地雪松木书架与缤纷精装书脊 + 阅读木桌与绿罩台灯
        const spineCols = ['#b91c1c', '#1d4ed8', '#0f766e', '#a16207', '#4338ca', '#c2410c', '#334155', '#e2e8f0'];
        const rng = mulberry32(6619);
        for (let row = 0; row < 4; row++) {
          const sy = 158 + row * 68;
          c.fillStyle = '#3b2414';
          c.fillRect(36, sy, w - 72, 10);
          for (let bx = 46; bx < w - 58; ) {
            const bw = 12 + Math.floor(rng() * 14);
            const bh = 38 + Math.floor(rng() * 18);
            c.fillStyle = spineCols[Math.floor(rng() * spineCols.length)];
            c.fillRect(bx, sy - bh, bw - 2, bh);
            c.fillStyle = 'rgba(255,255,255,0.28)';
            c.fillRect(bx + 2, sy - bh + 8, bw - 6, 3);
            bx += bw;
          }
        }
        // 前景阅读展台与绿罩银行家阅读灯
        c.fillStyle = '#1e293b';
        c.fillRect(0, 404, w, 108);
        c.fillStyle = '#7c4d2b';
        c.fillRect(120, 386, 784, 20);
        c.fillStyle = '#15803d';
        c.beginPath(); c.ellipse(512, 336, 34, 15, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#eab308';
        c.fillRect(508, 348, 8, 38);
      }

      // 细窄铝合金玻璃分格窗梃 + 柔和斜向反光与雨滴水痕
      c.fillStyle = '#111827';
      c.fillRect(338, 0, 10, h);
      c.fillRect(676, 0, 10, h);
      c.fillRect(0, 0, w, 8);
      c.fillRect(0, h - 10, w, 10);

      c.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      c.lineWidth = 24;
      c.beginPath();
      c.moveTo(190, 0); c.lineTo(50, h);
      c.moveTo(760, 0); c.lineTo(610, h);
      c.stroke();

      // 玻璃外侧细腻雨珠反光点
      const dropRng = mulberry32(isBakery ? 441 : 449);
      c.fillStyle = 'rgba(224, 242, 254, 0.34)';
      for (let d = 0; d < 75; d++) {
        const dx = dropRng() * w;
        const dy = dropRng() * h;
        const dr = 1.6 + dropRng() * 2.4;
        c.beginPath(); c.arc(dx, dy, dr, 0, Math.PI * 2); c.fill();
      }
    });
  }
  const cafeShopTex = makeShopShowcaseTex({ mode: 'bakery' });
  const bookShopTex = makeShopShowcaseTex({ mode: 'books' });

  // 16C. 交通信号灯同心 LED 点阵渐变灯芯纹理（保持高饱和度、杜绝泛白过曝！）
  function makeSignalLedLensTex(coreHex, midHex, edgeHex) {
    return makeCanvasTex(256, 256, (c, w, h) => {
      const cx = w * 0.5, cy = h * 0.5;
      c.fillStyle = '#070a10';
      c.fillRect(0, 0, w, h);
      const rg = c.createRadialGradient(cx, cy, 8, cx, cy, 118);
      rg.addColorStop(0.0, coreHex);
      rg.addColorStop(0.58, midHex);
      rg.addColorStop(0.92, edgeHex);
      rg.addColorStop(1.0, '#070a10');
      c.fillStyle = rg;
      c.beginPath(); c.arc(cx, cy, 118, 0, Math.PI * 2); c.fill();

      // 日本信号灯真实同心圆 LED 颗粒点阵微网格
      c.strokeStyle = 'rgba(4, 8, 16, 0.38)';
      c.lineWidth = 3;
      for (let r = 18; r <= 108; r += 16) {
        c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
      }
      c.fillStyle = 'rgba(255, 255, 255, 0.48)';
      for (let ring = 1; ring <= 5; ring++) {
        const rad = ring * 18;
        const count = ring * 7;
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2;
          c.beginPath();
          c.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 3.2, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.fillStyle = 'rgba(255, 255, 255, 0.72)';
      c.beginPath(); c.arc(cx, cy, 4.5, 0, Math.PI * 2); c.fill();
    });
  }
  const signalLedTexMap = {
    red: makeSignalLedLensTex('#ff7a8a', '#f41f46', '#7a0c20'),
    yellow: makeSignalLedLensTex('#fef08a', '#eab308', '#784806'),
    green: makeSignalLedLensTex('#6ee7b7', '#10b981', '#064e3b'),
  };

  // 16D. 信号控制箱写实金属门板纹理（纯金属折边门缝、散热百叶、黑黄 45° 警示带与无字闪电标）
  const controlBoxDoorTex = makeCanvasTex(512, 512, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#a6b2c2');
    bg.addColorStop(0.55, '#8c99aa');
    bg.addColorStop(1, '#6f7d8f');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 细腻金属拉丝与底部雨水斑痕
    const rng = mulberry32(2484);
    for (let i = 0; i < 600; i++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.06)';
      c.fillRect(rng() * w, rng() * h, 2, 12 + rng() * 28);
    }

    // 嵌入式柜门边框与左侧双合页
    c.strokeStyle = '#334155';
    c.lineWidth = 7;
    c.strokeRect(26, 24, w - 52, h - 48);
    c.strokeStyle = 'rgba(241, 245, 249, 0.45)';
    c.lineWidth = 2;
    c.strokeRect(32, 30, w - 64, h - 60);

    // 顶部金属散热百叶窗格（纯机械工业细节，零铭牌文字）
    c.fillStyle = '#334155';
    for (let v = 0; v < 5; v++) {
      c.fillRect(58, 56 + v * 14, 210, 6);
    }

    // 高压闪电图标三角贴（无字无感叹号）
    c.fillStyle = '#facc15';
    c.beginPath();
    c.moveTo(394, 54); c.lineTo(432, 118); c.lineTo(356, 118); c.closePath(); c.fill();
    c.strokeStyle = '#0f172a'; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.moveTo(398, 70); c.lineTo(384, 94); c.lineTo(396, 94);
    c.lineTo(388, 112); c.lineTo(405, 88); c.lineTo(393, 88);
    c.closePath();
    c.fill();

    // 底部 45° 黑黄斜纹反光警示带
    c.save();
    c.beginPath();
    c.rect(36, 404, w - 72, 62);
    c.clip();
    c.fillStyle = '#eab308';
    c.fillRect(36, 404, w - 72, 62);
    c.fillStyle = '#0f172a';
    for (let sx = -40; sx < w + 80; sx += 44) {
      c.beginPath();
      c.moveTo(sx, 466); c.lineTo(sx + 22, 466); c.lineTo(sx + 54, 404); c.lineTo(sx + 32, 404);
      c.closePath(); c.fill();
    }
    c.restore();
    c.strokeStyle = '#1e293b';
    c.lineWidth = 3;
    c.strokeRect(36, 404, w - 72, 62);
  });

  // 16E. 日本现代红色邮筒正面纯白色信封几何图标纹理（零文字零时刻牌）
  const postboxFrontTex = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#dc2626';
    c.fillRect(0, 0, w, h);
    // 简约白色信封几何图标（纯图形无字）
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 8;
    c.strokeRect(66, 76, 124, 84);
    c.beginPath();
    c.moveTo(66, 78);
    c.lineTo(128, 126);
    c.lineTo(190, 78);
    c.stroke();
    // 下方极简金属细饰线
    c.fillStyle = 'rgba(255, 255, 255, 0.42)';
    c.fillRect(88, 184, 80, 5);
  });

  // 16F. 现代轿车无字极简银白车牌托纹理（零字符零数字）
  const licensePlateTex = makeCanvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#e2e8f0';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 10;
    c.strokeRect(8, 8, w - 16, h - 16);
    // 两侧固定螺栓 + 中央简约细横饰线
    c.fillStyle = '#cbd5e1';
    c.beginPath(); c.arc(92, 54, 11, 0, Math.PI * 2); c.arc(w - 92, 54, 11, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#64748b'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#94a3b8';
    c.fillRect(110, 122, w - 220, 14);
  });

  // 16G. 课桌写实教科书封面纹理生成器（原神/枫丹风异世界花体烫白书封，零汉字/英文字母）
  function makeTextbookCoverTex(seed, baseHex, bandHex) {
    return makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = baseHex;
      c.fillRect(0, 0, w, h);
      c.fillStyle = bandHex;
      c.fillRect(0, 0, 26, h);
      c.fillRect(26, 44, w - 26, 56);
      if (typeof H?.drawFantasyScript === 'function') {
        H.drawFantasyScript(c, 140, 72, 168, {
          size: 20,
          color: '#f8fafc',
          accentColor: '#fde68a',
          align: 'center',
          seed,
          density: 0.76,
          withFlourish: true,
        });
        H.drawFantasyScript(c, 140, 144, 148, {
          size: 13,
          color: 'rgba(255,255,255,0.82)',
          align: 'center',
          seed: seed + 17,
          density: 0.70,
        });
      }
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 3;
      c.strokeRect(42, 176, 194, 48);
    });
  }
  const textbookTexList = [
    makeTextbookCoverTex(4501, '#2563eb', '#1d4ed8'),
    makeTextbookCoverTex(4511, '#059669', '#047857'),
    makeTextbookCoverTex(4521, '#d97706', '#b45309'),
  ];

  // 17. 行人 LED 冰青光条面板（纯光点进度格，零数字）
  const pedTimerTex = makeCanvasTex(128, 64, (c, w, h) => {
    c.fillStyle = '#070b14';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1e293b';
    c.lineWidth = 4;
    c.strokeRect(4, 4, w - 8, h - 8);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i < 4 ? '#38bdf8' : 'rgba(56, 189, 248, 0.25)';
      c.fillRect(14 + i * 17, 18, 12, 28);
    }
  });

  // =========================================================================
  // 二、阶段一（精制）& 阶段三（高质量化）：主体双幕空间与专属 GLSL 着色器
  // =========================================================================

  // ---------- 0. 双幕分裂天空穹顶（左暖阳夕阳晴空 vs 右冰冷霓虹雨夜层云星空） ----------
  const splitSkyMat = tracker.mat(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFlash: { value: 0 },
      uNight: { value: 0.9 },
      uDusk: { value: 0.2 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFlash;
      uniform float uNight;
      uniform float uDusk;
      varying vec3 vWorldPos;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        // 沿世界 X 在时空裂隙处平滑切分：左暖阳晴朗黄昏 vs 右深邃霓虹雨夜
        float rightMask = smoothstep(-2.0, 5.5, vWorldPos.x);

        // 左半暖阳晴朗夕阳天空
        vec3 leftHor = vec3(1.0, 0.66, 0.34);
        vec3 leftMid = vec3(0.96, 0.72, 0.46);
        vec3 leftTop = vec3(0.38, 0.48, 0.74);
        vec3 leftSky = mix(leftHor, leftMid, smoothstep(0.0, 0.26, h));
        leftSky = mix(leftSky, leftTop, smoothstep(0.24, 0.78, h));
        float warmCloud = 0.5 + 0.5 * sin(vDir.x * 8.0 + uTime * 0.08 + sin(vDir.y * 12.0));
        leftSky += vec3(1.0, 0.78, 0.48) * warmCloud * 0.12 * smoothstep(0.05, 0.4, h);

        // 右半冷峻雨夜都市层云与微弱霓虹天光映照
        vec3 rightHor = mix(vec3(0.14, 0.22, 0.36), vec3(0.06, 0.10, 0.20), uNight);
        vec3 rightMid = mix(vec3(0.10, 0.16, 0.30), vec3(0.04, 0.07, 0.15), uNight);
        vec3 rightTop = vec3(0.02, 0.035, 0.085);
        vec3 rightSky = mix(rightHor, rightMid, smoothstep(0.0, 0.28, h));
        rightSky = mix(rightSky, rightTop, smoothstep(0.26, 0.80, h));
        float rainClouds = 0.5 + 0.5 * sin(vDir.x * 11.0 - uTime * 0.16 + cos(vDir.y * 9.0) * 1.4);
        rightSky += vec3(0.08, 0.15, 0.28) * rainClouds * 0.22;
        // 城市低空青粉霓虹散射辉光
        rightSky += vec3(0.06, 0.22, 0.32) * exp(-h * 7.5) * 0.45;
        rightSky += vec3(0.75, 0.85, 1.0) * uFlash * 0.55;

        vec3 col = mix(leftSky, rightSky, rightMask);
        // 地平线以下统一深色防穿帮底色，绝不出现刺眼纯蓝底洞
        if (vDir.y < 0.0) {
          col = mix(vec3(0.14, 0.11, 0.10), vec3(0.03, 0.045, 0.075), rightMask);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const splitSkyDome = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(96, 36, 22)), splitSkyMat);
  splitSkyDome.renderOrder = -12;
  group.add(splitSkyDome);

  // 全场无缝深色兜底基座板（彻底防止任何视角下缘露出天空空洞）
  const underBaseFloor = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(80, 52)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x0b1019 }))
  );
  underBaseFloor.rotation.x = -Math.PI * 0.5;
  underBaseFloor.position.set(0, -0.22, 2.0);
  group.add(underBaseFloor);

  // 共享确定性「异界时空裂缝」地面不规则撕裂中心线函数（同时驱动教室断裂木板、深渊裂隙与沥青破碎边界，100% 严丝合缝零灰带！）
  // 在 z = -5.05（后墙断口）居中约 x = -0.82；在主角出生点 z = 0.95 居中约 x = -0.26（裂隙右缘约 -0.06，希尔维亚双靴稳踏 x = 0.35 湿润破损沥青边沿！）
  function riftCenterX(z) {
    return -0.44
      + (z + 1.0) * 0.062
      + Math.sin(z * 0.72 + 0.45) * 0.14
      + Math.sin(z * 1.65 - 0.90) * 0.065
      + Math.cos(z * 3.10 + 0.25) * 0.032;
  }
  function riftHalfWidth(z) {
    return 0.165 + 0.042 * Math.sin(z * 1.25 + 0.8) + 0.022 * Math.cos(z * 2.9 - 0.4);
  }

  // ---------- A. 左半段：夕阳斜照的现代中学教室 (x: -18.5 ~ 不规则撕裂裂缝左缘) ----------
  const classroomGroup = new THREE.Group();
  group.add(classroomGroup);

  const floorWoodTex = cloneWorldTex(safeWorldTexCall(() => worldTex?.woodPlanks?.('pale')?.map), 6.8, 6.8);
  const classroomFloorMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: floorWoodTex,
    color: 0xf4dec0,
    roughness: 0.72,
    metalness: 0.02,
    envMapIntensity: 0.45,
  }, {
    normalMap: resolvePbrNormal('walnut', 6.8, 6.8),
    normalScale: 0.56,
    roughnessMap: resolvePbrRough('walnut', 6.8, 6.8),
  })));
  const classroomFloor = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(17.9, 0.16, 17.8)),
    classroomFloorMat
  );
  classroomFloor.position.set(-10.15, -0.08, 3.6);
  classroomFloor.receiveShadow = true;
  classroomGroup.add(classroomFloor);

  // 教室地板右侧不规则撕裂延伸面（沿 riftCenterX(z) - riftHalfWidth(z) 精准切出木地板锯齿断缘，带真实 0.14m 侧断面厚度）
  const tornFloorShape = new THREE.Shape();
  const riftZMin = -5.3;
  const riftZMax = 12.5;
  const tornSegs = 46;
  tornFloorShape.moveTo(-1.35, -riftZMin);
  for (let i = 0; i <= tornSegs; i++) {
    const z = riftZMin + (i / tornSegs) * (riftZMax - riftZMin);
    const jag = Math.sin(i * 2.7 + 0.4) * 0.055 + Math.cos(i * 4.9) * 0.028;
    const edgeX = riftCenterX(z) - riftHalfWidth(z) + jag;
    // Shape 在 XY 平面，随后 rotateX(-PI/2) 将 +Y 映射到 -Z，因此 shapeY = -z
    tornFloorShape.lineTo(edgeX, -z);
  }
  tornFloorShape.lineTo(-1.35, -riftZMax);
  tornFloorShape.closePath();
  const tornFloorGeo = tracker.geo(new THREE.ExtrudeGeometry(tornFloorShape, {
    depth: 0.14,
    bevelEnabled: false,
  }));
  tornFloorGeo.rotateX(-Math.PI * 0.5);
  // 匹配主地板 UV 比例避免拉伸
  const tfPos = tornFloorGeo.attributes.position;
  const tfUv = tornFloorGeo.attributes.uv;
  if (tfPos && tfUv) {
    for (let i = 0; i < tfPos.count; i++) {
      tfUv.setXY(i, (tfPos.getX(i) + 19.1) / 18.0, (tfPos.getZ(i) + 5.3) / 17.8);
    }
    tfUv.needsUpdate = true;
  }
  const tornFloorMesh = new THREE.Mesh(tornFloorGeo, classroomFloorMat);
  tornFloorMesh.position.y = -0.1408; // 顶面位于 -0.0008，避开主地板 y = 0 共面闪烁且与木板茬严丝合缝
  tornFloorMesh.receiveShadow = true;
  classroomGroup.add(tornFloorMesh);

  // 教室地板上被夕阳窗光映暖的柔光斑片（柔和暖金，严控过曝）
  const floorSunPatchMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xf4a854,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  [-8.0, -5.4, -3.0].forEach((px, idx) => {
    const patch = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.2, 4.8)), floorSunPatchMat);
    patch.rotation.x = -Math.PI * 0.5;
    patch.rotation.z = -0.22;
    patch.position.set(px + 0.8, 0.012, -0.8 + idx * 0.12);
    classroomGroup.add(patch);
  });

  // 暖米色教室墙面 + 木质护墙板（挂载安全可选链 PBR 法线）
  const plasterMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0xf1e5d3,
    roughness: 0.86,
  }, {
    normalMap: resolvePbrNormal('plaster', 5.0, 2.2),
    normalScale: 0.38,
    roughnessMap: resolvePbrRough('plaster', 5.0, 2.2),
  })));
  const wainscotMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: cloneWorldTex(safeWorldTexCall(() => worldTex?.woodPlanks?.('warm')?.map), 4, 1),
    color: 0xc89e72,
    roughness: 0.68,
  }, {
    normalMap: resolvePbrNormal('walnut', 4, 1),
    normalScale: 0.5,
    roughnessMap: resolvePbrRough('walnut', 4, 1),
  })));
  const trimWoodMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x7c5334,
    roughness: 0.62,
  }, {
    normalMap: resolvePbrNormal('walnut', 2, 1),
    normalScale: 0.42,
  })));
  const alumMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.78,
  }, {
    normalMap: resolvePbrNormal('iron', 2, 2),
    normalScale: 0.32,
  })));

  // 后墙实墙段（黑板与墙报区域 x: -18.5 ~ -8.8）
  const backWallLeft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.8, 6.2, 0.28)), plasterMat);
  backWallLeft.position.set(-13.6, 3.1, -5.05);
  backWallLeft.receiveShadow = true;
  classroomGroup.add(backWallLeft);

  // 窗下矮墙（x: -8.8 ~ -1.1, y: 0 ~ 1.35）与窗上楣墙（y: 5.55 ~ 6.25）
  const backWallUnderWin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.8, 1.35, 0.28)), plasterMat);
  backWallUnderWin.position.set(-4.9, 0.675, -5.05);
  const backWallOverWin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.8, 0.72, 0.28)), plasterMat);
  backWallOverWin.position.set(-4.9, 5.88, -5.05);
  classroomGroup.add(backWallUnderWin, backWallOverWin);

  // 护墙板与踢脚线
  const wainscot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.4, 1.24, 0.08)), wainscotMat);
  wainscot.position.set(-9.8, 0.62, -4.88);
  const wainscotRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.5, 0.08, 0.12)), trimWoodMat);
  wainscotRail.position.set(-9.8, 1.26, -4.87);
  classroomGroup.add(wainscot, wainscotRail);

  // 教室左侧残墙（为冰晶时空裂隙留出撕裂豁口）
  const sideWallBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 6.2, 3.6)), plasterMat);
  sideWallBack.position.set(-18.4, 3.1, -3.2);
  const sideWallFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 6.2, 2.2)), plasterMat);
  sideWallFront.position.set(-18.4, 3.1, 3.3);
  classroomGroup.add(sideWallBack, sideWallFront);

  // 教室天花板悬挑 + 建筑檐口线脚、铝合金雨槽与室内木质过梁 + 日光灯管（右断口统一齐平至 x = -1.05，彻底消除右侧杂乱错层灰折板！）
  const ceilingMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.9 }));
  const eaveTrimMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.44, metalness: 0.62 }));
  const ceilingSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.5, 0.22, 7.6)), ceilingMat);
  ceilingSlab.position.set(-9.80, 6.25, -1.4);
  const classRoofCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.5, 0.14, 7.82)), plasterMat);
  classRoofCornice.position.set(-9.80, 6.43, -1.4);
  const classRoofFascia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.5, 0.14, 0.12)), eaveTrimMat);
  classRoofFascia.position.set(-9.80, 6.38, 2.52);
  const classRoofGutter = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.062, 17.5, 10, 1, false, 0, Math.PI)), eaveTrimMat);
  classRoofGutter.rotation.z = Math.PI * 0.5;
  classRoofGutter.rotation.x = Math.PI;
  classRoofGutter.position.set(-9.80, 6.28, 2.60);
  classroomGroup.add(ceilingSlab, classRoofCornice, classRoofFascia, classRoofGutter);
  [-16.2, -11.8, -7.4, -3.2].forEach((bx) => {
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.14, 7.35)), trimWoodMat);
    beam.position.set(bx, 6.08, -1.45);
    classroomGroup.add(beam);
  });

  const tubeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    emissive: 0xffdfaa,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  }));
  [-14.2, -9.8, -5.4].forEach((tx) => {
    const housing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.2, 0.08, 0.26)), alumMat);
    housing.position.set(tx, 6.1, -1.5);
    const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.05, 8)), tubeMat);
    tube.rotation.z = Math.PI * 0.5;
    tube.position.set(tx, 6.03, -1.5);
    classroomGroup.add(housing, tube);
  });

  // 深绿粉笔黑板 + 铝框 + 粉笔槽 + 彩色粉笔与板擦
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-11.8, 2.75, -4.86);
  const boardMat = tracker.mat(new THREE.MeshStandardMaterial({ map: chalkboardTex, roughness: 0.88 }));
  const boardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.1, 2.15)), boardMat);
  boardFace.position.z = 0.04;
  const boardFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.28, 2.32, 0.06)), alumMat);
  const chalkTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.24, 0.07, 0.18)), alumMat);
  chalkTray.position.set(0, -1.14, 0.09);
  boardGroup.add(boardFrame, boardFace, chalkTray);

  // 粉笔与木柄毛毡板擦
  const eraserWood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.07, 0.11)), trimWoodMat);
  eraserWood.position.set(1.45, -1.07, 0.12);
  const eraserFelt = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.24, 0.03, 0.11)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.95 }))
  );
  eraserFelt.position.set(1.45, -1.02, 0.12);
  boardGroup.add(eraserWood, eraserFelt);

  [0xffffff, 0xfef08a, 0xfda4af].forEach((cc, i) => {
    const chalk = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: cc, roughness: 0.9 }))
    );
    chalk.rotation.z = Math.PI * 0.5 + (i - 1) * 0.08;
    chalk.position.set(0.65 + i * 0.18, -1.09, 0.12);
    boardGroup.add(chalk);
  });
  classroomGroup.add(boardGroup);

  // 黑板上方教室挂钟（秒针可在时间静止时凝固）
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-11.8, 4.55, -4.86);
  const clockDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.36, 28)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: classroomClockTex, roughness: 0.35 }))
  );
  clockDisc.position.z = 0.04;
  const clockRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.035, 10, 28)), alumMat);
  clockRim.position.z = 0.04;
  const secondHand = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.016, 0.27, 0.01)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xdc2626 }))
  );
  secondHand.geometry.translate(0, 0.11, 0);
  secondHand.position.z = 0.055;
  clockGroup.add(clockDisc, clockRim, secondHand);
  classroomGroup.add(clockGroup);

  // 教室左侧墙报栏 + 储物柜
  const bulletin = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(2.35, 1.48)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: bulletinTex, roughness: 0.82 }))
  );
  bulletin.position.set(-16.1, 2.75, -4.87);
  const bulletinFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 1.6, 0.05)), trimWoodMat);
  bulletinFrame.position.set(-16.1, 2.75, -4.9);
  classroomGroup.add(bulletinFrame, bulletin);

  // 高大现代铝合金推拉窗 + 柔和暖橙夕阳玻璃幕 Shader（压低白黄过曝辉光，让窗外多层立体槐树枝叶剪影清晰可读！）
  const sunsetWindowShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uWarmth: { value: 1.0 },
      uBoost: { value: 0.0 },
      uFlash: { value: 0.0 },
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
      uniform float uWarmth;
      uniform float uBoost;
      uniform float uFlash;
      varying vec2 vUv;
      void main() {
        vec3 bot = vec3(0.92, 0.52, 0.24);
        vec3 mid = vec3(0.90, 0.66, 0.38);
        vec3 top = vec3(0.36, 0.44, 0.68);
        vec3 sky = mix(bot, mid, smoothstep(0.0, 0.52, vUv.y));
        sky = mix(sky, top, smoothstep(0.48, 1.0, vUv.y));
        // 晚霞柔云流纹
        float cloud = 0.5 + 0.5 * sin(vUv.x * 7.5 + uTime * 0.14 + sin(vUv.y * 5.0));
        sky += vec3(0.92, 0.62, 0.34) * cloud * 0.09 * uWarmth;
        // 柔和夕阳落晖（压低白黄过曝，防洗白窗外槐树轮廓）
        float sunD = length(vUv - vec2(0.38, 0.34));
        float sunGlow = exp(-sunD * sunD * 9.5) * (0.26 + uBoost * 0.22);
        sky += vec3(0.96, 0.72, 0.40) * sunGlow;
        sky *= (0.64 + 0.22 * uWarmth + uBoost * 0.16);
        sky += vec3(0.55, 0.72, 0.90) * uFlash * 0.32;
        // 轻透暖阳玻璃镀膜（0.20 透明度，清晰透出窗外多层立体古槐枝叶）
        gl_FragColor = vec4(min(sky, vec3(0.96, 0.78, 0.54)), 0.20);
      }
    `,
  }));

  const winPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.5, 4.18)), sunsetWindowShaderMat);
  winPane.position.set(-4.95, 3.45, -5.06);
  classroomGroup.add(winPane);

  // 铝合金三联推拉窗框与窗台
  const winFrameGroup = new THREE.Group();
  winFrameGroup.position.set(-4.95, 3.45, -4.98);
  const sillMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.9, 0.16, 0.46)), trimWoodMat);
  sillMesh.position.set(0, -2.14, 0.12);
  winFrameGroup.add(sillMesh);
  // 上下横框
  [-2.08, 2.08, 0.72].forEach((wy) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.7, 0.1, 0.16)), alumMat);
    bar.position.y = wy;
    winFrameGroup.add(bar);
  });
  // 竖梃与推拉扇内框
  [-3.82, -1.28, 1.28, 3.82].forEach((wx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 4.24, 0.18)), alumMat);
    post.position.x = wx;
    winFrameGroup.add(post);
  });
  [-2.55, 0.0, 2.55].forEach((sx) => {
    const sash = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.8, 0.1)), alumMat);
    sash.position.set(sx, -0.68, 0.03);
    winFrameGroup.add(sash);
  });
  classroomGroup.add(winFrameGroup);

  // 窗台精致红陶盆与三层莲座弯曲多肉植物（彻底告别粗糙十二面体足球！）
  const succulentGroup = new THREE.Group();
  succulentGroup.position.set(-7.6, 1.39, -4.84);
  const potMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc96b4b, roughness: 0.76 }));
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.95 }));
  const plantPot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.076, 0.155, 14)), potMat);
  plantPot.position.y = 0.078;
  const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.104, 0.015, 8, 16)), potMat);
  potRim.rotation.x = Math.PI * 0.5;
  potRim.position.y = 0.152;
  const potSoil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.095, 0.014, 12)), soilMat);
  potSoil.position.y = 0.146;
  succulentGroup.add(plantPot, potRim, potSoil);

  // 三层弧形肉质莲座叶片（外层深灰绿 -> 中层翡翠嫩绿 -> 芯层粉边浅玉绿）
  const leafPalette = [0x2d7a4f, 0x4ca96c, 0x8ad69a];
  const leafMats = leafPalette.map((hex) => tracker.mat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.54 })));
  const succLeafShape = new THREE.Shape();
  succLeafShape.moveTo(0, 0);
  succLeafShape.quadraticCurveTo(0.026, 0.024, 0.018, 0.062);
  succLeafShape.quadraticCurveTo(0, 0.088, -0.018, 0.062);
  succLeafShape.quadraticCurveTo(-0.026, 0.024, 0, 0);
  const succLeafGeo = tracker.geo(new THREE.ExtrudeGeometry(succLeafShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
  }));
  succLeafGeo.translate(0, 0, -0.006);
  const rosetteTiers = [
    { count: 8, tilt: 1.05, scale: 1.12, y: 0.158, r: 0.026, mIdx: 0 },
    { count: 6, tilt: 0.68, scale: 0.88, y: 0.168, r: 0.016, mIdx: 1 },
    { count: 5, tilt: 0.36, scale: 0.64, y: 0.176, r: 0.008, mIdx: 2 },
  ];
  rosetteTiers.forEach((tier, ti) => {
    for (let k = 0; k < tier.count; k++) {
      const ang = (k / tier.count) * Math.PI * 2 + ti * 0.42;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(ang) * tier.r, tier.y, Math.sin(ang) * tier.r);
      pivot.rotation.y = -ang + Math.PI * 0.5;
      const leaf = new THREE.Mesh(succLeafGeo, leafMats[tier.mIdx]);
      leaf.rotation.x = tier.tilt;
      leaf.scale.setScalar(tier.scale);
      pivot.add(leaf);
      succulentGroup.add(pivot);
    }
  });
  classroomGroup.add(succulentGroup);

  // 随风轻拂的白纱窗帘（左右两片）
  const curtainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8ee,
    emissive: 0xffd199,
    emissiveIntensity: 0.18,
    roughness: 0.85,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  }));
  const curtainGeo = tracker.geo(new THREE.PlaneGeometry(1.15, 3.9, 6, 10));
  curtainGeo.translate(0, -1.95, 0);
  const curtains = [];
  [-8.35, -1.65].forEach((cx, idx) => {
    const curtain = new THREE.Mesh(curtainGeo, curtainMat);
    curtain.position.set(cx, 5.42, -4.74);
    curtain.rotation.y = idx === 0 ? 0.16 : -0.16;
    classroomGroup.add(curtain);
    curtains.push(curtain);
  });

  // 3 道斜照教室地板的克制琥珀夕阳体积丁达尔光束（降曝 ~50% 杜绝窗面烧白糊光柱，保留温暖斜辉层次）
  const sunsetShafts = [];
  const shaftSpecs = [
    { x: -8.0, y: 2.48, z: -2.35, rotX: -0.68, rotZ: -0.24, topR: 0.56, botR: 1.82, h: 7.4 },
    { x: -5.6, y: 2.52, z: -2.30, rotX: -0.66, rotZ: -0.22, topR: 0.62, botR: 1.96, h: 7.6 },
    { x: -3.2, y: 2.48, z: -2.35, rotX: -0.64, rotZ: -0.18, topR: 0.54, botR: 1.78, h: 7.4 },
  ];
  shaftSpecs.forEach((sp) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: sp.topR,
      botR: sp.botR,
      height: sp.h,
      color: 0xe89e4e,
      opacity: 0.11,
      readabilityBoost: 0.92,
      streakIntensity: 0.72,
    });
    sh.mesh.position.set(sp.x, sp.y, sp.z);
    sh.mesh.rotation.set(sp.rotX, 0, sp.rotZ);
    classroomGroup.add(sh.mesh);
    sunsetShafts.push(sh);
  });

  // 教室夕阳金色微光浮尘粒子（140 颗）
  const dustCount = 140;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustBase = [];
  const dustRng = mulberry32(2026);
  for (let i = 0; i < dustCount; i++) {
    const dx = -14.2 + dustRng() * 12.8;
    const dy = 0.4 + dustRng() * 4.8;
    const dz = -4.3 + dustRng() * 6.5;
    dustPositions[i * 3] = dx;
    dustPositions[i * 3 + 1] = dy;
    dustPositions[i * 3 + 2] = dz;
    dustBase.push({ x: dx, y: dy, z: dz, phase: dustRng() * Math.PI * 2, spd: 0.35 + dustRng() * 0.65 });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: glowDiscTex,
    color: 0xffd79a,
    size: 0.24,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const classroomDust = new THREE.Points(dustGeo, dustMat);
  classroomGroup.add(classroomDust);

  // 3 组精致现代中学圆角胶合板课桌与弧背铁脚座椅 + 讲台
  const deskWoodTex = cloneWorldTex(safeWorldTexCall(() => worldTex?.woodPlanks?.('pale')?.map), 1.4, 1.0);
  const deskWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: deskWoodTex,
    color: 0xe2ba8c,
    roughness: 0.50,
    metalness: 0.03,
  }));
  const deskSteelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b485b, roughness: 0.38, metalness: 0.78 }));
  const rubberCapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.90 }));
  const deskBagMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.80 }));
  const deskBagTrimMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x152946, roughness: 0.72 }));
  const pageBlockMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8f5eb, roughness: 0.85 }));
  const textbookMats = textbookTexList.map((tex) => tracker.mat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.64 })));

  function makeRoundedRectGeo(w, d, h, r, bevel = 0.006) {
    const hw = w * 0.5, hd = d * 0.5;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + r, -hd);
    sh.lineTo(hw - r, -hd);
    sh.quadraticCurveTo(hw, -hd, hw, -hd + r);
    sh.lineTo(hw, hd - r);
    sh.quadraticCurveTo(hw, hd, hw - r, hd);
    sh.lineTo(-hw + r, hd);
    sh.quadraticCurveTo(-hw, hd, -hw, hd - r);
    sh.lineTo(-hw, -hd + r);
    sh.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: h,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    geo.rotateX(-Math.PI * 0.5);
    return geo;
  }

  // 严格对标 1.65m 主角校准标准现代中学课桌（顶面严格 0.740m）与课椅（座顶严格 0.430m）！
  // deskTopGeo Y 范围 [-0.006, +0.032]，放置于 y = 0.708 -> 桌面顶面严格 = 0.740m，底面 = 0.702m！
  const deskTopGeo = makeRoundedRectGeo(1.10, 0.64, 0.026, 0.048, 0.006);
  // chairSeatGeo Y 范围 [-0.005, +0.025]，放置于 y = 0.405 -> 座面顶面严格 = 0.430m，底面 = 0.400m！
  const chairSeatGeo = makeRoundedRectGeo(0.46, 0.42, 0.020, 0.046, 0.005);
  // 人体工学微弯弧面胶合板靠背（沿 X 向微拱弧贴合背部，告别平直方板）
  const chairBackGeo = tracker.geo(new THREE.BoxGeometry(0.44, 0.21, 0.020, 10, 2, 1));
  {
    const bp = chairBackGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const bx = bp.getX(i);
      const u = bx / 0.22;
      bp.setZ(i, bp.getZ(i) - (1.0 - u * u) * 0.024);
    }
    bp.needsUpdate = true;
    chairBackGeo.computeVertexNormals();
  }
  const deskRimMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb68652, roughness: 0.56 }));
  let heroNotebookPage = null;

  function buildModernDeskSet(x, z, { isHero = false, chairRot = 0.08 } = {}) {
    const dg = new THREE.Group();
    dg.position.set(x, 0, z);

    // 1. 圆角倒棱橡木桌面（顶面严格 y = 0.740m）+ 前缘凹槽笔槽 + 冲压烤漆开放金属书斗（严贴桌底 y = 0.702 零穿模）
    const top = new THREE.Mesh(deskTopGeo, deskWoodMat);
    top.position.y = 0.708;
    top.castShadow = true;
    top.receiveShadow = true;
    const penGroove = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.003, 0.018)), deskRimMat);
    penGroove.position.set(0, 0.7405, -0.255);

    const drawerBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.018, 0.48)), deskSteelMat);
    drawerBottom.position.set(0, 0.578, -0.01);
    const drawerLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.026, 0.014)), deskSteelMat);
    drawerLip.position.set(0, 0.588, 0.232);
    const drawerBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.122, 0.018)), deskSteelMat);
    drawerBack.position.set(0, 0.640, -0.242);
    [-0.452, 0.452].forEach((dx) => {
      const side = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.122, 0.48)), deskSteelMat);
      side.position.set(dx, 0.640, -0.01);
      dg.add(side);
    });
    // 书斗内隐约可见的一本浅蓝练习册，增添校园生活烟火气
    const inDrawerBook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.022, 0.18)), textbookMats[1 % textbookMats.length]);
    inDrawerBook.position.set(-0.20, 0.598, 0.03);
    inDrawerBook.rotation.y = 0.08;
    dg.add(top, penGroove, drawerBottom, drawerLip, drawerBack, inDrawerBook);

    // 2. 12 边光滑烤漆一体化钢架腿 + 侧下横管 + 后防晃撑杆 + 4 只黑色防滑橡胶脚套
    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.019, 0.675, 12));
    const capGeo = tracker.geo(new THREE.CylinderGeometry(0.023, 0.024, 0.032, 12));
    [[-0.465, -0.245], [0.465, -0.245], [-0.465, 0.245], [0.465, 0.245]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, deskSteelMat);
      leg.position.set(lx, 0.365, lz);
      const foot = new THREE.Mesh(capGeo, rubberCapMat);
      foot.position.set(lx, 0.016, lz);
      dg.add(leg, foot);
    });
    [-0.465, 0.465].forEach((lx) => {
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.49, 10)), deskSteelMat);
      bar.rotation.x = Math.PI * 0.5;
      bar.position.set(lx, 0.135, 0);
      dg.add(bar);
    });
    const backCrossbar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.93, 10)), deskSteelMat);
    backCrossbar.rotation.z = Math.PI * 0.5;
    backCrossbar.position.set(0, 0.22, -0.245);
    dg.add(backCrossbar);

    // 3. 焊接于右侧书斗侧板 (x = 0.461) 的不锈钢书包挂钩（100% 物理锚固零悬空）
    const bagHookPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.068, 0.038)), alumMat);
    bagHookPlate.position.set(0.472, 0.638, 0.01);
    const bagHookNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.032, 8)), alumMat);
    bagHookNeck.rotation.z = Math.PI * 0.5;
    bagHookNeck.position.set(0.492, 0.635, 0.01);
    const bagHook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.0065, 8, 14, Math.PI * 1.2)), alumMat);
    bagHook.position.set(0.512, 0.622, 0.01);
    bagHook.rotation.z = -Math.PI * 0.45;
    dg.add(bagHookPlate, bagHookNeck, bagHook);

    // 4. 严格校准座高 0.430m 的现代中学课椅（圆角座面 + 弧弯靠背 + 弯管靠背臂 + 座下加固撑 + 铆钉）
    const chair = new THREE.Group();
    chair.position.set(0.04, 0, 0.53);
    chair.rotation.y = chairRot;
    const seat = new THREE.Mesh(chairSeatGeo, deskWoodMat);
    seat.position.y = 0.405; // 顶面严格 0.430m！
    const back = new THREE.Mesh(chairBackGeo, deskWoodMat);
    back.position.set(0, 0.725, 0.215);
    back.rotation.x = -0.11;
    chair.add(seat, back);
    // 4 枚靠背固定亮银铆钉
    [[-0.16, 0.755], [0.16, 0.755], [-0.16, 0.695], [0.16, 0.695]].forEach(([rx, ry]) => {
      const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.006, 8, 6)), alumMat);
      rivet.position.set(rx, ry, 0.204);
      chair.add(rivet);
    });
    [[-0.195, -0.17], [0.195, -0.17], [-0.195, 0.17], [0.195, 0.17]].forEach(([cx, cz]) => {
      const cl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.39, 10)), deskSteelMat);
      cl.position.set(cx, 0.21, cz);
      const cf = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.019, 0.026, 10)), rubberCapMat);
      cf.position.set(cx, 0.013, cz);
      chair.add(cl, cf);
    });
    [-0.195, 0.195].forEach((cx) => {
      const sideBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 8)), deskSteelMat);
      sideBar.rotation.x = Math.PI * 0.5;
      sideBar.position.set(cx, 0.145, 0);
      const backArmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx, 0.398, 0.17),
        new THREE.Vector3(cx, 0.48, 0.195),
        new THREE.Vector3(cx, 0.735, 0.222),
      ]);
      const post = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(backArmCurve, 12, 0.0125, 8, false)), deskSteelMat);
      chair.add(sideBar, post);
    });
    const chairCross = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.39, 8)), deskSteelMat);
    chairCross.rotation.z = Math.PI * 0.5;
    chairCross.position.set(0, 0.145, -0.17);
    chair.add(chairCross);
    dg.add(chair);

    const deskSurfaceY = 0.740;

    if (isHero) {
      // 主角课桌专属道具：全部严格贴合 y = 0.740m 桌面（零悬浮！零穿桌！）
      const nbBase = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.42, 0.020, 0.30)),
        tracker.mat(new THREE.MeshStandardMaterial({ map: notebookTex, roughness: 0.72 }))
      );
      nbBase.position.set(-0.08, deskSurfaceY + 0.010, 0.04);
      nbBase.rotation.y = 0.12;
      dg.add(nbBase);

      // 会随风轻翻的右页纸（严密贴合笔记本顶面 y = 0.761m）
      const flutterGeo = tracker.geo(new THREE.PlaneGeometry(0.20, 0.28));
      flutterGeo.translate(0.10, 0, 0);
      const flutterMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xfffcf5,
        roughness: 0.7,
        side: THREE.DoubleSide,
      }));
      heroNotebookPage = new THREE.Mesh(flutterGeo, flutterMat);
      heroNotebookPage.rotation.x = -Math.PI * 0.5;
      heroNotebookPage.position.set(-0.08, deskSurfaceY + 0.021, 0.04);
      dg.add(heroNotebookPage);

      // 蓝钢笔（金属笔身 + 笔夹 + 金笔尖，平放贴合桌面 y = 0.748m）
      const penBody = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.17, 10)),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.22, metalness: 0.65 }))
      );
      penBody.rotation.set(Math.PI * 0.5, 0, -0.42);
      penBody.position.set(0.22, deskSurfaceY + 0.008, 0.08);
      const penNib = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.0075, 0.036, 8)),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf5c451, roughness: 0.25, metalness: 0.9 }))
      );
      penNib.rotation.set(Math.PI * 0.5, 0, -0.42);
      penNib.position.set(0.18, deskSurfaceY + 0.008, -0.005);
      dg.add(penBody, penNib);

      // 圆角奶油蓝拉链文具盒（底面严格坐落于 y = 0.740m）
      const pencilCase = new THREE.Mesh(
        makeRoundedRectGeo(0.21, 0.080, 0.040, 0.018, 0.005),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.56 }))
      );
      pencilCase.position.set(0.30, deskSurfaceY + 0.005, -0.15);
      pencilCase.rotation.y = -0.24;
      dg.add(pencilCase);

      // 挂在课桌右侧挂钩上的多部件精雕帆布书包（提环精准套扣于 bagHook x=0.512, y=0.605，与桌腿 0.465 净距充裕零穿模！）
      const satchelGrp = new THREE.Group();
      satchelGrp.position.set(0.565, 0.395, 0.01);
      satchelGrp.rotation.z = 0.05;
      const bagBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.125, 0.32, 0.29)), deskBagMat);
      const bagFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.140, 0.125, 0.30)), deskBagTrimMat);
      bagFlap.position.set(0.01, 0.105, 0);
      const bagPocket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.038, 0.135, 0.21)), deskBagTrimMat);
      bagPocket.position.set(0.075, -0.055, 0);
      const bagHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.054, 0.010, 8, 14, Math.PI)), deskBagTrimMat);
      bagHandle.position.set(-0.046, 0.172, 0);
      bagHandle.rotation.y = Math.PI * 0.5;
      [-0.078, 0.078].forEach((bz) => {
        const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.032, 0.024)), alumMat);
        clasp.position.set(0.078, 0.035, bz);
        satchelGrp.add(clasp);
      });
      satchelGrp.add(bagBody, bagFlap, bagPocket, bagHandle);
      dg.add(satchelGrp);
    } else {
      // 其他课桌上的带封面印字与白色内页厚度的精装教科书叠（严密落于 y = 0.740m 逐本叠放零悬空！）
      for (let idx = 0; idx < 3; idx++) {
        const bookGrp = new THREE.Group();
        bookGrp.position.set(-0.24 + idx * 0.028, deskSurfaceY + 0.017 + idx * 0.033, -0.09);
        bookGrp.rotation.y = (idx - 1) * 0.16;
        const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.242, 0.023, 0.176)), pageBlockMat);
        const topCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.252, 0.005, 0.186)), textbookMats[idx % textbookMats.length]);
        topCover.position.y = 0.014;
        const botCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.252, 0.005, 0.186)), textbookMats[idx % textbookMats.length]);
        botCover.position.y = -0.014;
        const spine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.032, 0.186)), textbookMats[idx % textbookMats.length]);
        spine.position.x = -0.124;
        bookGrp.add(pages, topCover, botCover, spine);
        dg.add(bookGrp);
      }
    }

    classroomGroup.add(dg);
    return dg;
  }

  buildModernDeskSet(-9.6, -1.45, { isHero: true, chairRot: 0.16 });
  buildModernDeskSet(-6.2, -2.55, { isHero: false, chairRot: -0.12 });
  buildModernDeskSet(-12.7, -2.55, { isHero: false, chairRot: 0.08 });

  // 3A 精雕日系中学教师木讲台（彻底告别单一方块！含踢脚底座 + 凹陷框线饰板 + 出挑斜倾台面 + 防滑挡条 + 点名册/粉笔盒/木板擦/教鞭）
  const podium = new THREE.Group();
  podium.name = 'prologue_classroom_podium';
  podium.position.set(-15.2, 0, -3.7);
  const podPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.08, 0.66)), trimWoodMat);
  podPlinth.position.y = 0.04;
  const podCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.84, 0.58)), wainscotMat);
  podCore.position.y = 0.50;
  // 正面凹陷框线木饰框与双侧装饰立柱
  const podFrontRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.58, 0.022)), deskWoodMat);
  podFrontRecess.position.set(0, 0.50, 0.292);
  [-0.48, 0.48].forEach((px) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.84, 0.61)), trimWoodMat);
    pil.position.set(px, 0.50, 0);
    podium.add(pil);
  });
  const podTopSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.046, 0.72)), deskWoodMat);
  podTopSlab.position.set(0, 0.945, 0.02);
  const podSlantDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.026, 0.44)), deskWoodMat);
  podSlantDesk.position.set(-0.14, 0.995, -0.02);
  podSlantDesk.rotation.x = 0.12;
  const podStopLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.028, 0.018)), trimWoodMat);
  podStopLip.position.set(-0.14, 0.985, 0.20);
  // 讲台桌面细节：点名册 + 粉笔盒 + 木板擦 + 细长木教鞭
  const podiumRoll = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.026, 0.22)), textbookMats[0]);
  podiumRoll.position.set(0.28, 0.981, 0.04);
  podiumRoll.rotation.y = 0.18;
  const podChalkBox = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.13, 0.046, 0.085)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.85 }))
  );
  podChalkBox.position.set(0.36, 0.991, -0.18);
  const podEraser = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.036, 0.052)), trimWoodMat);
  podEraser.position.set(0.16, 0.986, -0.20);
  const podPointer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.008, 0.72, 8)), trimWoodMat);
  podPointer.rotation.set(0, 0.22, Math.PI * 0.5);
  podPointer.position.set(-0.12, 0.978, 0.24);
  podium.add(podPlinth, podCore, podFrontRecess, podTopSlab, podSlantDesk, podStopLip, podiumRoll, podChalkBox, podEraser, podPointer);

  // 3A 精雕靠墙值日绑扎高粱扫帚 + 立式铁皮簸箕（彻底告别砖头扫帚！扫帚顶端精准倚靠护墙板 z=-4.82，零穿墙零悬空）
  const broomGrp = new THREE.Group();
  broomGrp.name = 'prologue_classroom_broom_and_dustpan';
  broomGrp.position.set(-14.24, 0.0, -4.60);
  const broomBody = new THREE.Group();
  broomBody.rotation.set(-0.155, 0, -0.05);
  const strawMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a45c, roughness: 0.92 }));
  const bindMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.74 }));
  // 5 束扇形阶梯状高粱刷毛，真实呈现手工扎制日系教室扫帚轮廓
  [-0.10, -0.05, 0, 0.05, 0.10].forEach((bx, bi) => {
    const tuftH = 0.28 - Math.abs(bx) * 0.22;
    const tuft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.034, tuftH, 8)), strawMat);
    tuft.position.set(bx, tuftH * 0.5, 0);
    tuft.rotation.z = -bx * 1.15;
    tuft.scale.set(1.0, 1.0, 0.55);
    broomBody.add(tuft);
  });
  // 2 道手工深红扎带 + 金属卡箍 + 12 边圆润木长柄 + 顶绳挂环
  [0.16, 0.22].forEach((by, bi) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20 - bi * 0.04, 0.022, 0.046)), bindMat);
    band.position.set(0, by, 0);
    broomBody.add(band);
  });
  const broomFerrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.036, 0.07, 10)), alumMat);
  broomFerrule.position.set(0, 0.275, 0);
  const broomStick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, 1.16, 12)), trimWoodMat);
  broomStick.position.set(0, 0.87, 0);
  const broomLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.004, 6, 14)), bindMat);
  broomLoop.position.set(0, 1.465, 0);
  broomBody.add(broomFerrule, broomStick, broomLoop);
  broomGrp.add(broomBody);

  // 旁置经典教室灰色立式铁皮簸箕（稳踏地板 y = 0）
  const dustpan = new THREE.Group();
  dustpan.position.set(0.32, 0.0, -0.08);
  dustpan.rotation.y = -0.18;
  const panMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.46, metalness: 0.62 }));
  const panScoop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.012, 0.22)), panMat);
  panScoop.position.set(0, 0.006, 0);
  const panBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.14, 0.014)), panMat);
  panBack.position.set(0, 0.07, -0.105);
  [-0.135, 0.135].forEach((sx) => {
    const pSide = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.10, 0.22)), panMat);
    pSide.position.set(sx, 0.05, 0);
    dustpan.add(pSide);
  });
  const panHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.74, 10)), panMat);
  panHandle.position.set(0, 0.44, -0.11);
  panHandle.rotation.x = -0.06;
  dustpan.add(panScoop, panBack, panHandle);
  broomGrp.add(dustpan);

  classroomGroup.add(podium, broomGrp);

  // ---------- B. 窗外繁茂现代古槐树 & 青槐通行道树（方案 A 3A 标杆：一体成形 5 瓣星形板根张口 + inPlanter 防穿石边 + 暖栗树皮 PBR + 弯曲 3×2 弧壳 + foliageAtlas('broadleaf') + 双层球面法线 + IGN 掠射消隐） ----------
  const isSoftwareMode = !!(ctx && ctx.isSoftware);
  const GOLDEN_ANGLE = 2.399963229728653;

  // 共享同步风场与昼夜光照 Uniform（树干、内部柔影核、3×2 弧壳叶冠 100% 同源同步，红灯时间冻结时风弯同步凝固）
  const locustTreeUniforms = {
    uTime: { value: 0 },
    uWind: { value: 0.30 },
    uGust: { value: 0.0 },
    uSunFactor: { value: 0.45 },
    uDuskFactor: { value: 0.40 },
    uNightFactor: { value: 0.55 },
    uFlash: { value: 0.0 },
    uSunDir: { value: new THREE.Vector3(-0.52, 0.58, -0.62).normalize() },
  };

  const GLSL_LOCUST_SYNC_WIND = /* glsl */ `
    uniform float uLocustTime;
    uniform float uLocustWind;
    uniform float uLocustGust;
    uniform float uLocustHeight;
    uniform float uLocustPhase;
    uniform float uLocustGustMask;

    vec3 calcLocustTrunkWind(vec3 localPos) {
      float hNorm = clamp(localPos.y / max(0.5, uLocustHeight), 0.0, 1.35);
      float bend = pow(hNorm, 1.65);
      float effWind = clamp(uLocustWind + uLocustGust * 0.95 * uLocustGustMask, 0.05, 2.2);
      float t = uLocustTime * (1.20 + uLocustGust * 1.15 * uLocustGustMask) + uLocustPhase;
      float gustWave = 0.58 * sin(t) + 0.28 * sin(t * 2.13 + 1.4) + 0.14 * cos(t * 0.57 - 0.8);
      float swayX = (0.042 + 0.072 * gustWave) * effWind * bend * max(0.45, uLocustHeight * 0.14);
      float swayZ = 0.026 * sin(t * 1.43 + 2.1 + localPos.y * 0.32) * effWind * bend;
      float droopY = -(swayX * swayX + swayZ * swayZ) * 0.20;
      return vec3(swayX, droopY, swayZ);
    }
  `;

  // 合并多个 BufferGeometry 为单次 Draw Call，支持携带自定义属性（aGeoNormal / aLeafMeta）并带零 NaN 守卫
  function mergeLocustGeometries(parts, extraAttrDefs = []) {
    const valid = [];
    let totalVerts = 0;
    let totalIndices = 0;
    let hasColor = false;

    for (let i = 0; i < parts.length; i++) {
      const g = parts[i];
      if (!g || !g.attributes || !g.attributes.position || g.attributes.position.count === 0) continue;
      if (!g.attributes.normal) g.computeVertexNormals();
      if (g.attributes.color) hasColor = true;
      const vc = g.attributes.position.count;
      valid.push(g);
      totalVerts += vc;
      totalIndices += g.index ? g.index.count : vc;
    }

    if (valid.length === 0 || totalVerts === 0) {
      return new THREE.BufferGeometry();
    }

    const pos = new Float32Array(totalVerts * 3);
    const norm = new Float32Array(totalVerts * 3);
    const uv = new Float32Array(totalVerts * 2);
    const col = hasColor ? new Float32Array(totalVerts * 3) : null;
    const idx = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

    const extraBuffers = extraAttrDefs.map((def) => ({
      name: def.name,
      itemSize: def.itemSize,
      defaultVal: def.defaultVal || [0, 0, 0, 0],
      arr: new Float32Array(totalVerts * def.itemSize),
    }));

    let vOff = 0;
    let iOff = 0;
    for (let k = 0; k < valid.length; k++) {
      const g = valid[k];
      const pA = g.attributes.position;
      const nA = g.attributes.normal;
      const uA = g.attributes.uv;
      const cA = g.attributes.color;
      const vc = pA.count;

      for (let i = 0; i < vc; i++) {
        const i3 = (vOff + i) * 3;
        const px = pA.getX(i), py = pA.getY(i), pz = pA.getZ(i);
        pos[i3] = Number.isFinite(px) ? px : 0;
        pos[i3 + 1] = Number.isFinite(py) ? py : 0;
        pos[i3 + 2] = Number.isFinite(pz) ? pz : 0;

        let nx = nA ? nA.getX(i) : 0;
        let ny = nA ? nA.getY(i) : 1;
        let nz = nA ? nA.getZ(i) : 0;
        if (!Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz) || nx * nx + ny * ny + nz * nz < 1e-10) {
          nx = 0; ny = 1; nz = 0;
        }
        norm[i3] = nx;
        norm[i3 + 1] = ny;
        norm[i3 + 2] = nz;

        const i2 = (vOff + i) * 2;
        const uu = uA ? uA.getX(i) : 0;
        const vv = uA ? uA.getY(i) : 0;
        uv[i2] = Number.isFinite(uu) ? uu : 0;
        uv[i2 + 1] = Number.isFinite(vv) ? vv : 0;

        if (col) {
          if (cA) {
            const r = cA.getX(i), gg = cA.getY(i), b = cA.getZ(i);
            col[i3] = Number.isFinite(r) ? r : 1;
            col[i3 + 1] = Number.isFinite(gg) ? gg : 1;
            col[i3 + 2] = Number.isFinite(b) ? b : 1;
          } else {
            col[i3] = 1; col[i3 + 1] = 1; col[i3 + 2] = 1;
          }
        }

        for (let e = 0; e < extraBuffers.length; e++) {
          const eb = extraBuffers[e];
          const srcA = g.attributes[eb.name];
          const base = (vOff + i) * eb.itemSize;
          for (let c = 0; c < eb.itemSize; c++) {
            const val = srcA ? srcA.array[i * eb.itemSize + c] : (eb.defaultVal[c] ?? 0);
            eb.arr[base + c] = Number.isFinite(val) ? val : 0;
          }
        }
      }

      if (g.index) {
        const gIdx = g.index.array;
        for (let i = 0; i < gIdx.length; i++) {
          idx[iOff + i] = gIdx[i] + vOff;
        }
        iOff += gIdx.length;
      } else {
        for (let i = 0; i < vc; i++) {
          idx[iOff + i] = vOff + i;
        }
        iOff += vc;
      }

      vOff += vc;
      try { g.dispose(); } catch (_) {}
    }

    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (let e = 0; e < extraBuffers.length; e++) {
      out.setAttribute(extraBuffers[e].name, new THREE.BufferAttribute(extraBuffers[e].arr, extraBuffers[e].itemSize));
    }
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    out.computeBoundingSphere();
    out.computeBoundingBox();
    return out;
  }

  // 暖栗树皮 PBR 贴图（严格杜绝发黑炭化：优先读取 worldTex.bark('ancient')，若无 DOM/贴图则用暖栗程序化树皮兜底）
  const barkPbrPack = safeWorldTexCall(() => worldTex?.bark?.('ancient')) || null;
  const fallbackWarmBarkTex = !barkPbrPack?.map
    ? makeCanvasTex(256, 512, (c, w, h) => {
        const bg = c.createLinearGradient(0, 0, w, 0);
        bg.addColorStop(0, '#7a5c44');
        bg.addColorStop(0.5, '#8c6b4f');
        bg.addColorStop(1, '#7a5c44');
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
        const rng = mulberry32(81923);
        for (let i = 0; i < 64; i++) {
          const x = rng() * w;
          const bw = 3 + rng() * 9;
          c.fillStyle = rng() > 0.42 ? 'rgba(176, 144, 114, 0.30)' : 'rgba(64, 44, 30, 0.34)';
          c.fillRect(x, 0, bw, h);
        }
        for (let i = 0; i < 240; i++) {
          c.strokeStyle = rng() > 0.5 ? 'rgba(56, 38, 25, 0.28)' : 'rgba(196, 166, 134, 0.22)';
          c.lineWidth = 1.2 + rng() * 2.2;
          const sx = rng() * w;
          const sy = rng() * h;
          c.beginPath();
          c.moveTo(sx, sy);
          c.quadraticCurveTo(sx + (rng() - 0.5) * 14, sy + 28 + rng() * 44, sx + (rng() - 0.5) * 10, sy + 64 + rng() * 72);
          c.stroke();
        }
      }, { repeat: true, rx: 1.6, ry: 3.0 })
    : null;
  const warmBarkMap = barkPbrPack?.map
    ? cloneWorldTex(barkPbrPack.map, 1.5, 2.8, { srgb: true })
    : fallbackWarmBarkTex;
  const warmBarkNorm = resolvePbrNormal('walnut', 1.5, 2.8, barkPbrPack?.normalMap || null);
  const warmBarkRough = resolvePbrRough('walnut', 1.5, 2.8, barkPbrPack?.roughnessMap || null);

  // 方案 A 2×2 无枝干蓬松阔叶图集：首选 worldTex?.foliageAtlas?.('broadleaf')（直用原对象以支持异步 WebP 热替换，不放入 tracker.tex 防止破坏全局缓存）
  const sharedBroadleafAtlas = safeWorldTexCall(() => worldTex?.foliageAtlas?.('broadleaf')) || null;
  const fallbackBroadleafAtlas = !sharedBroadleafAtlas
    ? makeCanvasTex(512, 512, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        const rng = mulberry32(55281);
        const pal = ['#5c9a4c', '#74b45a', '#90cc6c', '#b0e084', '#d2f0a6', '#eaf8cb'];
        const cell = w * 0.5;
        for (let qy = 0; qy < 2; qy++) {
          for (let qx = 0; qx < 2; qx++) {
            const cx = qx * cell + cell * 0.5;
            const cy = qy * cell + cell * 0.5;
            for (let i = 0; i < 64; i++) {
              const a = rng() * Math.PI * 2;
              const r = Math.pow(rng(), 0.65) * (cell * 0.37);
              const lx = cx + Math.cos(a) * r;
              const ly = cy + Math.sin(a) * r * 0.92;
              const ci = Math.min(pal.length - 1, Math.floor((1.0 - (ly - qy * cell) / cell) * 3.8 + rng() * 2.2));
              c.save();
              c.translate(lx, ly);
              c.rotate(a + (rng() - 0.5) * 0.9);
              c.fillStyle = pal[Math.max(0, ci)];
              c.beginPath();
              c.ellipse(0, 0, 15 + rng() * 11, 8 + rng() * 6, 0, 0, Math.PI * 2);
              c.fill();
              c.restore();
            }
          }
        }
      }, { repeat: false, srgb: true })
    : null;
  const broadleafAtlasTex = sharedBroadleafAtlas || fallbackBroadleafAtlas;

  // 窗外五月奶油白洋槐花簇 2×2 蓬松图集（纯象牙白与嫩翠花萼，供 3×2 柔弧花簇壳使用，彻底消灭硬圆锥 ConeGeometry！）
  const locustBlossomAtlasTex = makeCanvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const rng = mulberry32(74129);
    const cell = w * 0.5;
    const petalCols = ['#fffef6', '#fefbe4', '#fcf5d4', '#f6ecbe', '#ffffff'];
    for (let qy = 0; qy < 2; qy++) {
      for (let qx = 0; qx < 2; qx++) {
        const cx = qx * cell + cell * 0.5;
        const cy = qy * cell + cell * 0.5;
        // 顶部柔和嫩绿叶托
        for (let l = 0; l < 10; l++) {
          const lx = cx + (rng() - 0.5) * cell * 0.44;
          const ly = qy * cell + cell * (0.20 + rng() * 0.22);
          c.fillStyle = l % 2 === 0 ? '#74b85e' : '#96d476';
          c.beginPath();
          c.ellipse(lx, ly, 9 + rng() * 5, 5 + rng() * 3, (rng() - 0.5) * 1.2, 0, Math.PI * 2);
          c.fill();
        }
        // 垂坠柔和蝶形奶油白槐花小簇
        for (let f = 0; f < 34; f++) {
          const u = rng();
          const spread = (1.0 - u * 0.55) * cell * 0.30;
          const fx = cx + (rng() - 0.5) * spread * 2.0;
          const fy = qy * cell + cell * (0.24 + u * 0.58);
          const rad = 5.5 + (1.0 - u * 0.35) * 4.5;
          c.fillStyle = '#a8cb78';
          c.beginPath();
          c.ellipse(fx, fy - rad * 0.45, rad * 0.42, rad * 0.32, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = petalCols[Math.floor(rng() * petalCols.length)];
          c.beginPath();
          c.ellipse(fx, fy, rad, rad * 0.76, (rng() - 0.5) * 0.5, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
  }, { repeat: false, srgb: true });

  // Bishop 平行传输变径弯曲树枝/一体成形 5 瓣星形板根张口主干构造器（零 Frenet 翻转、零 NaN、支持 inPlanter 严控不穿石边）
  function buildBishopSplineBranch(curve, {
    tubularSegments = 10,
    radialSegments = 8,
    radiusStart = 0.28,
    radiusEnd = 0.05,
    collarFlare = 0.0,
    starButtress = false,
    buttressLobes = 5,
    buttressFlare = 0.82,
    inPlanter = false,
    planterInnerRadius = 0.56,
    barkRidge = 0.045,
    aoStart = 0.76,
    aoEnd = 0.98,
    uvRepeatY = 2.4,
    twist = 0.42,
    seedPhase = 0.0,
    capTip = true,
  } = {}) {
    // 若为主干一体星形板根，采用底部加密的非均匀 t 采样，让星形板根张口过渡顺滑浑然一体
    const tSamples = [];
    if (starButtress) {
      const lowerSegs = Math.max(7, Math.round(tubularSegments * 0.5));
      const upperSegs = Math.max(6, tubularSegments - lowerSegs);
      for (let i = 0; i < lowerSegs; i++) {
        tSamples.push((i / lowerSegs) * 0.36);
      }
      for (let i = 0; i <= upperSegs; i++) {
        tSamples.push(0.36 + (i / upperSegs) * 0.64);
      }
    } else {
      for (let i = 0; i <= tubularSegments; i++) {
        tSamples.push(i / tubularSegments);
      }
    }

    const rings = tSamples.length;
    const ringVerts = radialSegments + 1;
    const vertCount = rings * ringVerts + (capTip ? 1 : 0);
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const colors = new Float32Array(vertCount * 3);
    const indices = [];

    const P = new THREE.Vector3();
    const T = new THREE.Vector3();
    const N = new THREE.Vector3();
    const B = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const nVec = new THREE.Vector3();

    const safePlanterLim = Math.max(radiusStart * 1.18, planterInnerRadius * 0.84);

    for (let i = 0; i < rings; i++) {
      const t = tSamples[i];
      curve.getPointAt(t, P);
      curve.getTangentAt(t, T);
      if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
      else T.normalize();

      if (i === 0) {
        if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
        else tmp.set(1, 0, 0);
        N.crossVectors(tmp, T);
        if (N.lengthSq() < 1e-10) N.set(1, 0, 0);
        else N.normalize();
        B.crossVectors(T, N).normalize();
      } else {
        const dot = N.dot(T);
        N.addScaledVector(T, -dot);
        if (N.lengthSq() < 1e-10) {
          if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
          else tmp.set(1, 0, 0);
          N.crossVectors(tmp, T).normalize();
        } else {
          N.normalize();
        }
        B.crossVectors(T, N).normalize();
      }

      let baseR = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(t, 0.82));
      if (collarFlare > 0 && t < 0.24) {
        const ct = 1.0 - t / 0.24;
        baseR *= 1.0 + collarFlare * ct * ct * (3.0 - 2.0 * ct);
      }
      const baseAO = THREE.MathUtils.lerp(aoStart, aoEnd, THREE.MathUtils.smoothstep(t, 0.0, 0.42));

      for (let j = 0; j <= radialSegments; j++) {
        const u = j / radialSegments;
        const theta = u * Math.PI * 2 + t * twist;
        let rLocal = baseR;

        // 一体成形 5 瓣星形板根张口（Monolithic Star-Buttress Root Flare）
        if (starButtress && t < 0.36) {
          const ft = Math.max(0.0, 1.0 - t / 0.36);
          const flareEnv = Math.pow(ft, 2.05);
          const starCos = 0.5 + 0.5 * Math.cos(theta * buttressLobes + seedPhase + t * 0.72);
          const starRidge = Math.pow(starCos, 1.72);
          // 树池内精准约束外扩倍率，保证 5 瓣星形板根张口既有雕塑感又 100% 严丝合缝不穿石边！
          const effFlare = inPlanter
            ? Math.min(buttressFlare, Math.max(0.28, (safePlanterLim / Math.max(0.05, baseR)) - 1.0))
            : buttressFlare;
          rLocal *= 1.0 + effFlare * flareEnv * (0.20 + 0.80 * starRidge);
          if (inPlanter) {
            rLocal = Math.min(rLocal, safePlanterLim);
          }
        }

        if (barkRidge > 0) {
          const furrow = Math.sin(theta * 5.0 + t * 3.4 + seedPhase) * 0.6 + Math.cos(theta * 3.0 - t * 2.1 + seedPhase * 1.5) * 0.4;
          rLocal *= 1.0 + barkRidge * furrow * (1.0 - 0.5 * t);
          if (starButtress && inPlanter && t < 0.36) {
            rLocal = Math.min(rLocal, safePlanterLim);
          }
        }
        rLocal = Math.max(0.004, rLocal);

        const c = Math.cos(theta);
        const s = Math.sin(theta);
        nVec.set(N.x * c + B.x * s, N.y * c + B.y * s, N.z * c + B.z * s).normalize();

        const vi = i * ringVerts + j;
        const v3 = vi * 3;
        positions[v3] = P.x + nVec.x * rLocal;
        positions[v3 + 1] = P.y + nVec.y * rLocal;
        positions[v3 + 2] = P.z + nVec.z * rLocal;

        const v2 = vi * 2;
        uvs[v2] = u * (starButtress ? 1.5 : 1.15);
        uvs[v2 + 1] = t * uvRepeatY;

        // 暖栗木质柔影 AO（严守 >= 0.70 杜绝底部发黑炭化！）
        const grooveAO = starButtress && t < 0.36
          ? 0.90 + 0.10 * (0.5 + 0.5 * Math.cos(theta * buttressLobes + seedPhase + t * 0.72))
          : 1.0;
        const downAO = 1.0 - Math.max(0, -nVec.y) * 0.10;
        const ao = THREE.MathUtils.clamp(baseAO * grooveAO * downAO, 0.70, 1.06);
        colors[v3] = ao * 1.03;
        colors[v3 + 1] = ao * 0.98;
        colors[v3 + 2] = ao * 0.93;
      }
    }

    for (let i = 0; i < rings - 1; i++) {
      for (let j = 0; j < radialSegments; j++) {
        const a = i * ringVerts + j;
        const b = (i + 1) * ringVerts + j;
        const c = (i + 1) * ringVerts + (j + 1);
        const d = i * ringVerts + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    if (capTip) {
      const tipIdx = rings * ringVerts;
      const endPt = curve.getPointAt(1.0);
      const endTan = curve.getTangentAt(1.0).normalize();
      const tipPos = endPt.clone().addScaledVector(endTan, Math.max(0.012, radiusEnd * 1.05));
      positions[tipIdx * 3] = tipPos.x;
      positions[tipIdx * 3 + 1] = tipPos.y;
      positions[tipIdx * 3 + 2] = tipPos.z;
      uvs[tipIdx * 2] = 0.5;
      uvs[tipIdx * 2 + 1] = uvRepeatY + 0.05;
      colors[tipIdx * 3] = aoEnd;
      colors[tipIdx * 3 + 1] = aoEnd * 0.98;
      colors[tipIdx * 3 + 2] = aoEnd * 0.94;
      const lastRing = (rings - 1) * ringVerts;
      for (let j = 0; j < radialSegments; j++) {
        indices.push(lastRing + j, tipIdx, lastRing + j + 1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // 方案 A 弯曲 3×2 双拱弧弯叶壳构造器（零 90° X 十字纸片，含解析几何法线 aGeoNormal + aLeafMeta）
  function buildPlanACurvedShellQuad({
    width = 1.0,
    height = 0.92,
    archU = 0.28,
    archV = 0.22,
    tileIdx = 0,
    flipU = false,
    phase = 0.0,
    outerMask = 0.72,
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

    const tx = tileIdx & 1;
    const ty = (tileIdx >> 1) & 1;
    const pad = 0.014;
    const uMin = tx * 0.5 + pad;
    const uMax = (tx + 1) * 0.5 - pad;
    const vMin = ty * 0.5 + pad;
    const vMax = (ty + 1) * 0.5 - pad;

    for (let iv = 0; iv < rows; iv++) {
      const fv = iv / segV;
      const sv = (fv - 0.5) * 2.0;
      for (let iu = 0; iu < cols; iu++) {
        const fu = iu / segU;
        const su = (fu - 0.5) * 2.0;

        const x = su * width * 0.5;
        const y = sv * height * 0.5;
        const z = (1.0 - su * su) * archU * width * 0.5
          + (1.0 - sv * sv) * archV * height * 0.5
          - (archU * width + archV * height) * 0.25;

        const dzdx = -2.0 * su * archU;
        const dzdy = -2.0 * sv * archV;
        let nx = -dzdx;
        let ny = -dzdy;
        let nz = 1.0;
        const nLen = Math.hypot(nx, ny, nz) || 1.0;
        nx /= nLen; ny /= nLen; nz /= nLen;

        const vi = iv * cols + iu;
        pos[vi * 3] = x;
        pos[vi * 3 + 1] = y;
        pos[vi * 3 + 2] = z;

        geoNorm[vi * 3] = nx;
        geoNorm[vi * 3 + 1] = ny;
        geoNorm[vi * 3 + 2] = nz;

        uv[vi * 2] = flipU ? THREE.MathUtils.lerp(uMax, uMin, fu) : THREE.MathUtils.lerp(uMin, uMax, fu);
        uv[vi * 2 + 1] = THREE.MathUtils.lerp(vMin, vMax, fv);

        const rimEdge = THREE.MathUtils.clamp(Math.hypot(su, sv) * 0.72, 0.0, 1.0);
        const vLift = THREE.MathUtils.lerp(0.94, 1.05, fv);
        color[vi * 3] = tintColor[0] * vLift;
        color[vi * 3 + 1] = tintColor[1] * vLift;
        color[vi * 3 + 2] = tintColor[2] * vLift;

        meta[vi * 3] = flutterWeight * (0.35 + 0.65 * rimEdge);
        meta[vi * 3 + 1] = THREE.MathUtils.clamp(outerMask * (0.75 + 0.25 * rimEdge), 0.0, 1.0);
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

  // 创建同步风弯暖栗树皮 PBR 材质（彻底消除死黑炭化）
  function createWarmChestnutBarkMaterial({
    treeHeight = 6.2,
    treePhase = 0.0,
    gustMask = 1.0,
    isStreet = false,
  } = {}) {
    const baseHex = warmBarkMap
      ? (isStreet ? 0xd2b79c : 0xe0c5a8)
      : (isStreet ? 0x826146 : 0x926e4f);
    const mat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
      map: warmBarkMap,
      color: baseHex,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.02,
      emissive: isStreet ? 0x261d17 : 0x2f2014,
      emissiveIntensity: isStreet ? 0.16 : 0.18,
    }, {
      normalMap: warmBarkNorm,
      normalScale: 0.95,
      roughnessMap: warmBarkRough,
    })));
    const uHeight = { value: treeHeight };
    const uPhase = { value: treePhase };
    const uGustMask = { value: gustMask };
    mat.customProgramCacheKey = () => `prologue_locust_bark_v1_${isStreet ? 'st' : 'cp'}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLocustTime = locustTreeUniforms.uTime;
      shader.uniforms.uLocustWind = locustTreeUniforms.uWind;
      shader.uniforms.uLocustGust = locustTreeUniforms.uGust;
      shader.uniforms.uLocustHeight = uHeight;
      shader.uniforms.uLocustPhase = uPhase;
      shader.uniforms.uLocustGustMask = uGustMask;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${GLSL_LOCUST_SYNC_WIND}`)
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
          mvPosition.xyz += calcLocustTrunkWind( mvPosition.xyz );
          mvPosition = modelViewMatrix * mvPosition;
          gl_Position = projectionMatrix * mvPosition;
          `
        );
    };
    return mat;
  }

  // 创建方案 A 同步风弯缩进内部柔影体积核材质（哑光冷翠青柔影，绝不死黑）
  function createLocustInnerCoreMaterial({
    colorHex = 0x2b6a52,
    treeHeight = 6.2,
    treePhase = 0.0,
    gustMask = 1.0,
    isStreet = false,
  } = {}) {
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      color: colorHex,
      vertexColors: true,
      roughness: 0.95,
      metalness: 0.0,
      emissive: isStreet ? 0x102826 : 0x163820,
      emissiveIntensity: isStreet ? 0.16 : 0.14,
    }));
    const uHeight = { value: treeHeight };
    const uPhase = { value: treePhase };
    const uGustMask = { value: gustMask };
    mat.customProgramCacheKey = () => `prologue_locust_core_v1_${isStreet ? 'st' : 'cp'}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLocustTime = locustTreeUniforms.uTime;
      shader.uniforms.uLocustWind = locustTreeUniforms.uWind;
      shader.uniforms.uLocustGust = locustTreeUniforms.uGust;
      shader.uniforms.uLocustHeight = uHeight;
      shader.uniforms.uLocustPhase = uPhase;
      shader.uniforms.uLocustGustMask = uGustMask;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${GLSL_LOCUST_SYNC_WIND}`)
        .replace(
          '#include <project_vertex>',
          /* glsl */ `
          vec4 mvPosition = vec4( transformed, 1.0 );
          mvPosition.xyz += calcLocustTrunkWind( mvPosition.xyz );
          mvPosition = modelViewMatrix * mvPosition;
          gl_Position = projectionMatrix * mvPosition;
          `
        );
    };
    return mat;
  }

  // 创建方案 A 3A 弧壳材质：双层球面法线 + 顶点切向掠射柔隐 + 1 行 IGN 屏幕空间抖动 + 同步风弯 + 动态逆光 SSS
  function createLocustPlanAShellMaterial({
    atlasTex = broadleafAtlasTex,
    sssHex = 0xdff694,
    wrapShadowHex = 0x2c6e54,
    sssStrength = 0.50,
    treeHeight = 6.2,
    treePhase = 0.0,
    gustMask = 1.0,
    isStreet = false,
    isBlossom = false,
  } = {}) {
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      map: atlasTex,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: isBlossom ? 0.72 : 0.76,
      metalness: 0.0,
      alphaTest: 0.34,
    }));
    const uHeight = { value: treeHeight };
    const uPhase = { value: treePhase };
    const uGustMask = { value: gustMask };
    const uSssCol = { value: new THREE.Color(sssHex) };
    const uWrapShadow = { value: new THREE.Color(wrapShadowHex) };
    const uSssStr = { value: sssStrength };
    const uIsStreet = { value: isStreet ? 1.0 : 0.0 };

    mat.customProgramCacheKey = () => `prologue_planA_shell_v1_${isBlossom ? 'fl' : (isStreet ? 'st' : 'cp')}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLocustTime = locustTreeUniforms.uTime;
      shader.uniforms.uLocustWind = locustTreeUniforms.uWind;
      shader.uniforms.uLocustGust = locustTreeUniforms.uGust;
      shader.uniforms.uLocustSunDir = locustTreeUniforms.uSunDir;
      shader.uniforms.uLocustSunFactor = locustTreeUniforms.uSunFactor;
      shader.uniforms.uLocustDuskFactor = locustTreeUniforms.uDuskFactor;
      shader.uniforms.uLocustNightFactor = locustTreeUniforms.uNightFactor;
      shader.uniforms.uLocustFlash = locustTreeUniforms.uFlash;
      shader.uniforms.uLocustHeight = uHeight;
      shader.uniforms.uLocustPhase = uPhase;
      shader.uniforms.uLocustGustMask = uGustMask;
      shader.uniforms.uLocustSssColor = uSssCol;
      shader.uniforms.uLocustWrapShadow = uWrapShadow;
      shader.uniforms.uLocustSssStrength = uSssStr;
      shader.uniforms.uLocustIsStreet = uIsStreet;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          attribute vec3 aGeoNormal;
          attribute vec3 aLeafMeta;
          varying float vLocustGrazing;
          varying float vLocustOuter;
          varying vec3 vLocustWorldPos;
          varying vec3 vLocustWorldNormal;
          ${GLSL_LOCUST_SYNC_WIND}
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
          // 1. 与树干 100% 同步低频主风弯
          mvPosition.xyz += calcLocustTrunkWind( mvPosition.xyz );
          // 2. 叶缘高频微颤
          float effW = clamp(uLocustWind + uLocustGust * 1.15 * uLocustGustMask, 0.05, 2.2);
          float fltT = uLocustTime * 3.15 + aLeafMeta.z * 6.28318 + dot(mvPosition.xz, vec2(1.12, 0.88));
          float flutter = (sin(fltT) * 0.65 + cos(fltT * 1.73 + 1.1) * 0.35) * aLeafMeta.x * (0.016 + 0.032 * effW);
          vec3 safeGeoN = length(aGeoNormal) > 1e-5 ? normalize(aGeoNormal) : vec3(0.0, 1.0, 0.0);
          mvPosition.xyz += safeGeoN * flutter;

          vec4 locWPos = modelMatrix * mvPosition;
          vLocustWorldPos = locWPos.xyz;
          vec3 rawWN = mat3(modelMatrix) * objectNormal;
          vLocustWorldNormal = length(rawWN) > 1e-5 ? normalize(rawWN) : vec3(0.0, 1.0, 0.0);
          vLocustOuter = aLeafMeta.y;

          mvPosition = modelViewMatrix * mvPosition;
          // 顶点平滑切向掠射柔隐（采用真实几何壳面法线 aGeoNormal）
          vec3 geoNView = normalize(normalMatrix * safeGeoN);
          vec3 vDirView = -mvPosition.xyz / max(1e-5, length(mvPosition.xyz));
          vLocustGrazing = smoothstep(0.08, 0.36, abs(dot(geoNView, vDirView)));

          gl_Position = projectionMatrix * mvPosition;
          `
        )
        .replace(
          '#include <worldpos_vertex>',
          /* glsl */ `
          #if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
            vec4 worldPosition = locWPos;
          #endif
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          varying float vLocustGrazing;
          varying float vLocustOuter;
          varying vec3 vLocustWorldPos;
          varying vec3 vLocustWorldNormal;
          uniform vec3 uLocustSunDir;
          uniform float uLocustSunFactor;
          uniform float uLocustDuskFactor;
          uniform float uLocustNightFactor;
          uniform float uLocustFlash;
          uniform vec3 uLocustSssColor;
          uniform vec3 uLocustWrapShadow;
          uniform float uLocustSssStrength;
          uniform float uLocustIsStreet;
          `
        )
        .replace(
          '#include <alphatest_fragment>',
          /* glsl */ `
          // 顶点切向掠射柔隐 + 1 行 Jorge Jimenez IGN 屏幕空间抖动消隐（彻底告别 1px 刀锋硬切）
          float locIgn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          float locAlpha = diffuseColor.a * mix(0.24, 1.0, vLocustGrazing);
          float locCut = mix(0.30, 0.56, locIgn);
          if (locAlpha < locCut) discard;
          diffuseColor.a = 1.0;
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          #include <normal_fragment_maps>
          // 双面强制保持双层球面外法线，彻底消除背面法线反转造成的黑十字缝！
          #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
            vec3 locSphN = normalize(vNormal);
            normal = locSphN;
            nonPerturbedNormal = locSphN;
          #endif
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          #include <emissivemap_fragment>
          {
            vec3 wn = normalize(vLocustWorldNormal);
            vec3 sunDir = normalize(uLocustSunDir);
            vec3 viewW = (cameraPosition - vLocustWorldPos) / max(1e-5, length(cameraPosition - vLocustWorldPos));

            // 校园左翼承暖金夕阳，雨夜右翼承冷青霓虹 + 香槟金街灯柔光
            vec3 keyCol = mix(vec3(1.0, 0.84, 0.54), vec3(0.56, 0.84, 0.98), uLocustIsStreet * (0.45 + 0.45 * uLocustNightFactor));
            float ndl = dot(wn, sunDir);
            float wrapDiff = clamp((ndl + 0.54) / 1.54, 0.0, 1.0);
            float shadowFill = (1.0 - wrapDiff) * (0.14 + 0.08 * uLocustNightFactor);
            vec3 wrapLift = mix(uLocustWrapShadow, keyCol * 0.88, wrapDiff) * (0.14 + 0.10 * uLocustSunFactor + 0.08 * uLocustDuskFactor);

            float backDot = clamp(dot(-viewW, sunDir), 0.0, 1.0);
            float forwardSss = pow(backDot, 2.8) * (0.38 + 0.62 * vLocustOuter);
            float rimSss = pow(1.0 - clamp(abs(dot(wn, viewW)), 0.0, 1.0), 2.2) * smoothstep(-0.2, 0.85, wn.y) * 0.26;
            float envGate = mix(
              clamp(0.45 + 0.45 * uLocustSunFactor + 0.35 * uLocustDuskFactor, 0.32, 1.05),
              clamp(0.28 + 0.32 * uLocustNightFactor + 0.25 * uLocustDuskFactor, 0.22, 0.72),
              uLocustIsStreet
            );
            vec3 sssTint = mix(uLocustSssColor, keyCol, 0.34);
            vec3 sssGlow = diffuseColor.rgb * sssTint * (forwardSss * 0.76 + rimSss) * uLocustSssStrength * envGate;
            vec3 flashLift = vec3(0.18, 0.26, 0.36) * uLocustFlash * uLocustIsStreet;

            // 严控总自发光上限防过曝烧白
            totalEmissiveRadiance += clamp(diffuseColor.rgb * (wrapLift + shadowFill * uLocustWrapShadow * 0.50) + sssGlow + flashLift, vec3(0.0), vec3(0.58));
          }
          `
        );
    };

    const depthMat = tracker.mat(new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: atlasTex,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
    }));
    depthMat.customProgramCacheKey = () => 'prologue_planA_shell_depth_v1';
    depthMat.onBeforeCompile = (shader) => {
      shader.uniforms.uLocustTime = locustTreeUniforms.uTime;
      shader.uniforms.uLocustWind = locustTreeUniforms.uWind;
      shader.uniforms.uLocustGust = locustTreeUniforms.uGust;
      shader.uniforms.uLocustHeight = uHeight;
      shader.uniforms.uLocustPhase = uPhase;
      shader.uniforms.uLocustGustMask = uGustMask;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec3 aGeoNormal;\nattribute vec3 aLeafMeta;\n${GLSL_LOCUST_SYNC_WIND}`)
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
          mvPosition.xyz += calcLocustTrunkWind( mvPosition.xyz );
          float effW = clamp(uLocustWind + uLocustGust * 1.15 * uLocustGustMask, 0.05, 2.2);
          float fltT = uLocustTime * 3.15 + aLeafMeta.z * 6.28318 + dot(mvPosition.xz, vec2(1.12, 0.88));
          float flutter = (sin(fltT) * 0.65 + cos(fltT * 1.73 + 1.1) * 0.35) * aLeafMeta.x * (0.016 + 0.032 * effW);
          vec3 safeGeoN = length(aGeoNormal) > 1e-5 ? normalize(aGeoNormal) : vec3(0.0, 1.0, 0.0);
          mvPosition.xyz += safeGeoN * flutter;
          mvPosition = modelViewMatrix * mvPosition;
          gl_Position = projectionMatrix * mvPosition;
          `
        );
    };

    return { mat, depthMat };
  }

  /**
   * 方案 A 3A 工业标杆国槐构造器：
   * - 一体成形 5 瓣星形板根张口（inPlanter: true 时严格约束在树池内径，严丝合缝防穿石边）
   * - 暖栗树皮 PBR + 3 级有机弯曲分枝骨架（L0/L1/L2/L3）
   * - 缩进柔影内部体积核（0.43×~0.48×）+ 弯曲 3×2 双拱弧壳 + worldTex.foliageAtlas('broadleaf')
   * - 双层球面法线转移（62% 整冠 + 38% 局部云团）+ 顶点掠射柔隐 + 1 行 IGN 屏幕空间抖动消隐
   */
  function buildPlanALocustTree({
    seed = 5001,
    height = 6.2,
    trunkRadius = 0.34,
    spreadScale = 1.0,
    inPlanter = true,
    planterInnerRadius = 0.56,
    isStreet = false,
    gustMask = 1.0,
    shellCount = 148,
    withBlossoms = false,
    extraEastLimb = false,
    maxLocalZ = 2.6,
    maxLocalX = Infinity,
  } = {}) {
    const rng = mulberry32(seed);
    const treeGroup = new THREE.Group();
    const treePhase = rng() * Math.PI * 2;
    const barkParts = [];
    const clouds = [];

    // 1. L0 一体成形 5 瓣星形板根张口弯曲主干
    const trunkTopY = height * (isStreet ? 0.58 : 0.61);
    const leanX = (rng() - 0.5) * 0.32 * spreadScale;
    const leanZ = Math.min(0.18, (rng() - 0.5) * 0.24 * spreadScale);
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, inPlanter ? -0.12 : -0.18, 0),
      new THREE.Vector3(leanX * 0.22, trunkTopY * 0.28, leanZ * 0.20),
      new THREE.Vector3(leanX * 0.72, trunkTopY * 0.64, leanZ * 0.58),
      new THREE.Vector3(leanX, trunkTopY, leanZ),
    ]);
    barkParts.push(buildBishopSplineBranch(trunkCurve, {
      tubularSegments: isSoftwareMode ? 12 : 16,
      radialSegments: isSoftwareMode ? 14 : 20,
      radiusStart: trunkRadius,
      radiusEnd: trunkRadius * 0.46,
      starButtress: true,
      buttressLobes: 5,
      buttressFlare: inPlanter ? 0.64 : 0.92,
      inPlanter,
      planterInnerRadius,
      barkRidge: 0.048,
      aoStart: 0.74,
      aoEnd: 0.96,
      uvRepeatY: 2.8,
      twist: 0.36,
      seedPhase: seed * 0.37,
      capTip: true,
    }));

    // 自然大地模式（非树池）沿 5 瓣星形板根脊脉延展 5 条低伏贴地延伸根（起始深嵌主干根盘，无插管生硬接缝）
    if (!inPlanter) {
      const rootPhase = seed * 0.37;
      for (let r = 0; r < 5; r++) {
        const az = (r / 5) * Math.PI * 2 - rootPhase / 5;
        const rLen = trunkRadius * (2.35 + rng() * 0.72);
        const dx = Math.cos(az);
        const dz = Math.sin(az);
        const rCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(dx * trunkRadius * 0.42, 0.34 + rng() * 0.14, dz * trunkRadius * 0.42),
          new THREE.Vector3(dx * rLen * 0.48, 0.14, dz * rLen * 0.48),
          new THREE.Vector3(dx * rLen * 0.84, 0.02, dz * rLen * 0.84),
          new THREE.Vector3(dx * rLen, -0.18, dz * rLen),
        ]);
        barkParts.push(buildBishopSplineBranch(rCurve, {
          tubularSegments: 7,
          radialSegments: 6,
          radiusStart: trunkRadius * 0.38,
          radiusEnd: trunkRadius * 0.08,
          collarFlare: 0.18,
          barkRidge: 0.035,
          aoStart: 0.76,
          aoEnd: 0.70,
          uvRepeatY: 1.1,
          seedPhase: r * 1.7 + seed,
          capTip: true,
        }));
      }
    }

    // 2. L1 黄金角主枝（带枝领节瘤）+ L2 次级枝 + L3 纤细枝梢
    const l1Count = isStreet ? 5 : 6;
    const l1AzBase = rng() * Math.PI * 2;
    for (let i = 0; i < l1Count; i++) {
      const frac = l1Count > 1 ? i / (l1Count - 1) : 0.5;
      const attachT = THREE.MathUtils.clamp(0.50 + frac * 0.46 + (rng() - 0.5) * 0.04, 0.46, 0.96);
      const startPt = trunkCurve.getPointAt(attachT);
      const az = l1AzBase + i * GOLDEN_ANGLE + (rng() - 0.5) * 0.22;
      const elev = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(28, 56, frac) + (rng() - 0.5) * 7);
      const len = height * THREE.MathUtils.lerp(0.38, 0.25, frac) * spreadScale * (0.90 + rng() * 0.18);

      const dirX = Math.cos(az) * Math.cos(elev);
      const dirY = Math.sin(elev);
      const dirZ = Math.sin(az) * Math.cos(elev);
      const sideX = -Math.sin(az);
      const sideZ = Math.cos(az);
      const sway = (rng() - 0.5) * 0.36 * spreadScale;
      const lift = 0.13 * len;

      const clampZPt = (v) => {
        if (v.z > maxLocalZ) v.z = maxLocalZ;
        if (v.x > maxLocalX) v.x = maxLocalX;
        return v;
      };
      const p0 = startPt.clone().add(new THREE.Vector3(-dirX * 0.04, -0.02, -dirZ * 0.04));
      const p1 = clampZPt(startPt.clone().add(new THREE.Vector3(dirX * len * 0.36 + sideX * sway * 0.45, dirY * len * 0.40 + lift * 0.45, dirZ * len * 0.36 + sideZ * sway * 0.45)));
      const p2 = clampZPt(startPt.clone().add(new THREE.Vector3(dirX * len * 0.72 + sideX * sway, dirY * len * 0.78 + lift * 0.55, dirZ * len * 0.72 + sideZ * sway)));
      const p3 = clampZPt(startPt.clone().add(new THREE.Vector3(dirX * len, dirY * len * 0.98, dirZ * len)));

      const l1Curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
      const rL1Start = trunkRadius * THREE.MathUtils.lerp(0.45, 0.30, frac);
      const rL1End = Math.max(0.032, rL1Start * 0.28);
      barkParts.push(buildBishopSplineBranch(l1Curve, {
        tubularSegments: isSoftwareMode ? 6 : 8,
        radialSegments: 6,
        radiusStart: rL1Start,
        radiusEnd: rL1End,
        collarFlare: 0.32,
        barkRidge: 0.032,
        aoStart: 0.76,
        aoEnd: 0.96,
        uvRepeatY: 1.7,
        seedPhase: i * 1.9 + seed,
        capTip: true,
      }));

      const l1Rad = THREE.MathUtils.lerp(1.16, 0.88, frac) * (0.90 + spreadScale * 0.10);
      clouds.push({
        center: p3.clone().add(new THREE.Vector3(0, 0.14, 0)),
        rx: l1Rad * 1.08,
        ry: l1Rad * 0.82,
        rz: l1Rad * 0.98,
      });

      const nL2 = isSoftwareMode ? 2 : (i % 2 === 0 ? 3 : 2);
      for (let j = 0; j < nL2; j++) {
        const t2 = THREE.MathUtils.clamp(0.38 + (j / Math.max(1, nL2 - 1)) * 0.50 + (rng() - 0.5) * 0.06, 0.32, 0.92);
        const s2 = l1Curve.getPointAt(t2);
        const tan2 = l1Curve.getTangentAt(t2).normalize();
        const sideSign = j % 2 === 0 ? 1 : -1;
        const az2 = Math.atan2(tan2.z, tan2.x) + sideSign * (0.48 + rng() * 0.42);
        const elev2 = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(tan2.y, -0.8, 0.9)) + (rng() - 0.35) * 0.46, -0.05, 0.92);
        const len2 = len * THREE.MathUtils.lerp(0.56, 0.40, t2) * (0.86 + rng() * 0.22);
        const d2 = new THREE.Vector3(Math.cos(az2) * Math.cos(elev2), Math.sin(elev2), Math.sin(az2) * Math.cos(elev2)).normalize();
        const m2 = clampZPt(s2.clone().addScaledVector(d2, len2 * 0.52).add(new THREE.Vector3(0, len2 * 0.09, 0)));
        const e2 = clampZPt(s2.clone().addScaledVector(d2, len2));
        const l2Curve = new THREE.CatmullRomCurve3([s2, m2, e2]);
        const rL2Start = THREE.MathUtils.lerp(rL1Start, rL1End, t2) * 0.70;
        const rL2End = Math.max(0.018, rL2Start * 0.34);

        barkParts.push(buildBishopSplineBranch(l2Curve, {
          tubularSegments: 5,
          radialSegments: 5,
          radiusStart: rL2Start,
          radiusEnd: rL2End,
          collarFlare: 0.22,
          barkRidge: 0.02,
          aoStart: 0.80,
          aoEnd: 0.98,
          uvRepeatY: 1.2,
          seedPhase: i * 3.1 + j,
          capTip: true,
        }));

        if (j === nL2 - 1 || (i + j) % 2 === 0) {
          const r2 = THREE.MathUtils.lerp(0.92, 0.72, frac) * (0.90 + rng() * 0.16);
          clouds.push({
            center: e2.clone().add(new THREE.Vector3(0, 0.10, 0)),
            rx: r2 * 1.06,
            ry: r2 * 0.78,
            rz: r2 * 0.96,
          });
        }

        // L3 纤细枝梢
        const t3 = 0.52 + rng() * 0.36;
        const s3 = l2Curve.getPointAt(t3);
        const tan3 = l2Curve.getTangentAt(t3).normalize();
        const az3 = Math.atan2(tan3.z, tan3.x) - sideSign * (0.45 + rng() * 0.42);
        const elev3 = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(tan3.y, -0.7, 0.8)) + (rng() - 0.4) * 0.45, -0.18, 0.88);
        const len3 = len2 * (0.48 + rng() * 0.22);
        const d3 = new THREE.Vector3(Math.cos(az3) * Math.cos(elev3), Math.sin(elev3), Math.sin(az3) * Math.cos(elev3)).normalize();
        const e3 = clampZPt(s3.clone().addScaledVector(d3, len3));
        const l3Curve = new THREE.CatmullRomCurve3([s3, s3.clone().lerp(e3, 0.54).add(new THREE.Vector3(0, 0.05, 0)), e3]);
        barkParts.push(buildBishopSplineBranch(l3Curve, {
          tubularSegments: 4,
          radialSegments: 4,
          radiusStart: Math.max(0.015, rL2Start * 0.58),
          radiusEnd: 0.008,
          collarFlare: 0.12,
          barkRidge: 0.01,
          aoStart: 0.86,
          aoEnd: 1.0,
          uvRepeatY: 0.8,
          seedPhase: i * 5.3 + j,
          capTip: true,
        }));
      }
    }

    // 顶冠中轴收尖枝，让树顶圆润饱满不秃心
    const crownTopBase = trunkCurve.getPointAt(0.96);
    const crownTopTip = crownTopBase.clone().add(new THREE.Vector3(leanX * 0.16, height * 0.26, leanZ * 0.12));
    const topCurve = new THREE.CatmullRomCurve3([
      crownTopBase,
      crownTopBase.clone().lerp(crownTopTip, 0.52).add(new THREE.Vector3(0.06, 0.05, -0.04)),
      crownTopTip,
    ]);
    barkParts.push(buildBishopSplineBranch(topCurve, {
      tubularSegments: 6,
      radialSegments: 5,
      radiusStart: trunkRadius * 0.34,
      radiusEnd: 0.028,
      collarFlare: 0.18,
      aoStart: 0.82,
      aoEnd: 1.0,
      uvRepeatY: 1.4,
      seedPhase: seed * 1.1,
      capTip: true,
    }));
    clouds.push({
      center: crownTopTip.clone().add(new THREE.Vector3(0, 0.22, 0)),
      rx: 1.24 * spreadScale,
      ry: 0.94 * spreadScale,
      rz: 1.12 * spreadScale,
    });

    // 窗外主古槐东侧自然延伸的舒展大枝梢（严守窗框内侧，绝不穿透教室右侧深棕立柱与顶棚右角边梁！）
    if (extraEastLimb) {
      const eastCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.12, height * 0.62, -0.06),
        new THREE.Vector3(0.95, height * 0.69, -0.26),
        new THREE.Vector3(1.65, height * 0.74, -0.44),
        new THREE.Vector3(Math.min(maxLocalX - 0.55, 2.15), height * 0.76, -0.62),
      ]);
      barkParts.push(buildBishopSplineBranch(eastCurve, {
        tubularSegments: 10,
        radialSegments: 6,
        radiusStart: trunkRadius * 0.40,
        radiusEnd: 0.036,
        collarFlare: 0.28,
        barkRidge: 0.028,
        aoStart: 0.78,
        aoEnd: 0.98,
        uvRepeatY: 2.0,
        seedPhase: 901,
        capTip: true,
      }));
      clouds.push({
        center: new THREE.Vector3(Math.min(maxLocalX - 0.60, 2.05), height * 0.77, -0.62),
        rx: 0.92,
        ry: 0.72,
        rz: 0.86,
      });
    }

    const barkGeo = tracker.geo(mergeLocustGeometries(barkParts));
    const barkMat = createWarmChestnutBarkMaterial({ treeHeight: height, treePhase, gustMask, isStreet });
    const trunkMesh = new THREE.Mesh(barkGeo, barkMat);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    treeGroup.add(trunkMesh);

    // 计算整树大冠中心（供双层球面法线转移 62%/38% 使用）
    const crownCenter = new THREE.Vector3();
    for (let i = 0; i < clouds.length; i++) crownCenter.add(clouds[i].center);
    if (clouds.length > 0) crownCenter.divideScalar(clouds.length);
    crownCenter.y += 0.14;

    const canopyGroup = new THREE.Group();
    treeGroup.add(canopyGroup);

    // 3. 缩进柔影内部体积核（严格 0.43×~0.48× 半径，消除镂空见骨与任何塑料球边，哑光柔影绝不死黑）
    const coreParts = [];
    for (let ci = 0; ci < clouds.length; ci++) {
      const cl = clouds[ci];
      const shrink = THREE.MathUtils.lerp(0.43, 0.48, rng());
      const g = new THREE.IcosahedronGeometry(1.0, isSoftwareMode ? 1 : 2);
      const pAttr = g.attributes.position;
      const cArr = new Float32Array(pAttr.count * 3);
      for (let vi = 0; vi < pAttr.count; vi++) {
        let vx = pAttr.getX(vi), vy = pAttr.getY(vi), vz = pAttr.getZ(vi);
        const wobble = 0.86 + 0.16 * Math.sin(vx * 3.1 + ci * 1.9) * Math.cos(vy * 2.7 - vz * 2.3);
        vx *= cl.rx * shrink * wobble;
        vy *= cl.ry * shrink * wobble;
        vz *= cl.rz * shrink * wobble;
        pAttr.setXYZ(
          vi,
          Math.min(maxLocalX, vx + cl.center.x),
          vy + cl.center.y,
          Math.min(maxLocalZ, vz + cl.center.z)
        );
        const hAO = THREE.MathUtils.clamp(0.76 + (vy / Math.max(0.2, cl.ry)) * 0.24, 0.68, 1.04);
        cArr[vi * 3] = hAO * (isStreet ? 0.82 : 0.90);
        cArr[vi * 3 + 1] = hAO * 1.00;
        cArr[vi * 3 + 2] = hAO * (isStreet ? 1.06 : 0.92);
      }
      g.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
      g.computeVertexNormals();
      coreParts.push(g);
    }
    const coreGeo = tracker.geo(mergeLocustGeometries(coreParts));
    const coreMat = createLocustInnerCoreMaterial({
      colorHex: isStreet ? 0x24584e : 0x2a6b48,
      treeHeight: height,
      treePhase,
      gustMask,
      isStreet,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.castShadow = true;
    coreMesh.receiveShadow = true;
    canopyGroup.add(coreMesh);

    // 4. 弯曲 3×2 双拱弧弯叶壳（20% 内过渡 + 58% 外主壳 + 22% 外轮廓碎叶冠尖，双层球面法线 + IGN 掠射消隐）
    const totalShells = isSoftwareMode ? Math.round(shellCount * 0.78) : shellCount;
    const shellParts = [];
    const tmpMat4 = new THREE.Matrix4();
    const tmpQuat = new THREE.Quaternion();
    const tmpUp = new THREE.Vector3(0, 1, 0);
    const tmpDir = new THREE.Vector3();
    const tmpPos = new THREE.Vector3();
    const tmpNrmMat = new THREE.Matrix3();
    const vTmp = new THREE.Vector3();
    const sRight = new THREE.Vector3();
    const sUp = new THREE.Vector3();
    const tiltAxis = new THREE.Vector3();
    const spinQ = new THREE.Quaternion();
    const tiltQ = new THREE.Quaternion();
    const unitScale = new THREE.Vector3(1, 1, 1);

    for (let s = 0; s < totalShells; s++) {
      const clIdx = s % clouds.length;
      const cl = clouds[clIdx];
      const layerRoll = s / totalShells;

      let radialMul;
      let shellScale;
      let outerMask;
      let layerTint;
      if (layerRoll < 0.20) {
        radialMul = THREE.MathUtils.lerp(0.58, 0.76, rng());
        shellScale = THREE.MathUtils.lerp(0.86, 1.06, rng());
        outerMask = 0.25;
        layerTint = isStreet ? [0.68, 0.84, 0.86] : [0.76, 0.88, 0.80];
      } else if (layerRoll < 0.78) {
        radialMul = THREE.MathUtils.lerp(0.82, 1.02, rng());
        shellScale = THREE.MathUtils.lerp(0.94, 1.22, rng());
        outerMask = 0.72;
        layerTint = isStreet ? [0.84, 0.96, 0.94] : [0.96, 1.02, 0.90];
      } else {
        radialMul = THREE.MathUtils.lerp(1.04, 1.18, rng());
        shellScale = THREE.MathUtils.lerp(0.64, 0.86, rng());
        outerMask = 1.0;
        layerTint = isStreet ? [0.92, 1.04, 0.98] : [1.08, 1.08, 0.88];
      }

      const localIdx = Math.floor(s / clouds.length);
      const localMax = Math.ceil(totalShells / clouds.length);
      const uFib = (localIdx + 0.5) / Math.max(1, localMax);
      const cosPhi = THREE.MathUtils.clamp(THREE.MathUtils.lerp(-0.46, 0.96, uFib) + (rng() - 0.5) * 0.18, -0.66, 0.99);
      const sinPhi = Math.sqrt(Math.max(0.0, 1.0 - cosPhi * cosPhi));
      const theta = localIdx * GOLDEN_ANGLE + clIdx * 1.17 + (rng() - 0.5) * 0.34;

      const ox = sinPhi * Math.cos(theta);
      const oy = cosPhi;
      const oz = sinPhi * Math.sin(theta);

      tmpPos.set(
        Math.min(maxLocalX - 0.35, cl.center.x + ox * cl.rx * radialMul),
        cl.center.y + oy * cl.ry * radialMul,
        Math.min(maxLocalZ - 0.25, cl.center.z + oz * cl.rz * radialMul)
      );

      tmpDir.set(ox / Math.max(0.2, cl.rx), (oy / Math.max(0.2, cl.ry)) + 0.24, oz / Math.max(0.2, cl.rz));
      if (tmpDir.lengthSq() < 1e-6) tmpDir.set(0, 1, 0);
      else tmpDir.normalize();
      sRight.crossVectors(tmpUp, tmpDir);
      if (sRight.lengthSq() < 1e-4) sRight.set(1, 0, 0);
      sRight.normalize();
      sUp.crossVectors(tmpDir, sRight).normalize();
      tmpMat4.makeBasis(sRight, sUp, tmpDir);
      tmpQuat.setFromRotationMatrix(tmpMat4);
      spinQ.setFromAxisAngle(tmpDir, (rng() * 2.0 - 1.0) * 0.50);
      tmpQuat.premultiply(spinQ);
      if (layerRoll >= 0.78) {
        tiltAxis.crossVectors(tmpDir, tmpUp);
        if (tiltAxis.lengthSq() > 1e-4) {
          tiltAxis.normalize();
          tiltQ.setFromAxisAngle(tiltAxis, 0.15 + rng() * 0.14);
          tmpQuat.premultiply(tiltQ);
        }
      }

      const w = (0.72 + cl.rx * 0.36) * shellScale;
      const h = w * THREE.MathUtils.lerp(0.84, 1.02, rng());
      const shellGeo = buildPlanACurvedShellQuad({
        width: w,
        height: h,
        archU: 0.28,
        archV: 0.22,
        tileIdx: Math.floor(rng() * 4),
        flipU: rng() > 0.5,
        phase: rng(),
        outerMask,
        flutterWeight: THREE.MathUtils.lerp(0.55, 1.12, outerMask),
        tintColor: layerTint,
      });

      tmpMat4.compose(tmpPos, tmpQuat, unitScale);
      shellGeo.applyMatrix4(tmpMat4);
      tmpNrmMat.getNormalMatrix(tmpMat4);
      const gNAttr = shellGeo.attributes.aGeoNormal;
      for (let vi = 0; vi < gNAttr.count; vi++) {
        vTmp.fromBufferAttribute(gNAttr, vi).applyMatrix3(tmpNrmMat);
        if (vTmp.lengthSq() < 1e-8) vTmp.set(0, 1, 0);
        else vTmp.normalize();
        gNAttr.setXYZ(vi, vTmp.x, vTmp.y, vTmp.z);
      }

      // 写入双层球面法线转移（62% 整树大冠半球 + 38% 局部云团球）+ 体积柔影 AO
      const pAttr = shellGeo.attributes.position;
      const nAttr = shellGeo.attributes.normal;
      const cAttr = shellGeo.attributes.color;
      for (let vi = 0; vi < pAttr.count; vi++) {
        const vx = pAttr.getX(vi), vy = pAttr.getY(vi), vz = pAttr.getZ(vi);
        let gx = vx - crownCenter.x;
        let gy = (vy - crownCenter.y) + 0.62;
        let gz = vz - crownCenter.z;
        const gLen = Math.hypot(gx, gy, gz) || 1.0;
        gx /= gLen; gy /= gLen; gz /= gLen;

        let lx = vx - cl.center.x;
        let ly = (vy - cl.center.y) + 0.24;
        let lz = vz - cl.center.z;
        const lLen = Math.hypot(lx, ly, lz) || 1.0;
        lx /= lLen; ly /= lLen; lz /= lLen;

        const nx = gx * 0.62 + lx * 0.38;
        const ny = gy * 0.62 + ly * 0.38;
        const nz = gz * 0.62 + lz * 0.38;
        const nLen = Math.hypot(nx, ny, nz) || 1.0;
        nAttr.setXYZ(vi, nx / nLen, ny / nLen, nz / nLen);

        const rCrown = THREE.MathUtils.clamp(Math.hypot(vx - crownCenter.x, (vy - crownCenter.y) * 1.12, vz - crownCenter.z) / (2.5 * spreadScale), 0, 1);
        const hCrown = THREE.MathUtils.clamp((vy - (height * 0.34)) / (height * 0.66), 0, 1);
        const ao = THREE.MathUtils.lerp(0.76, 1.06, THREE.MathUtils.smoothstep(rCrown * 0.50 + hCrown * 0.50, 0.0, 1.0));
        cAttr.setXYZ(
          vi,
          THREE.MathUtils.clamp(cAttr.getX(vi) * ao * THREE.MathUtils.lerp(isStreet ? 0.86 : 0.92, isStreet ? 0.98 : 1.06, hCrown), 0.48, 1.14),
          THREE.MathUtils.clamp(cAttr.getY(vi) * ao * THREE.MathUtils.lerp(0.96, 1.04, hCrown), 0.48, 1.14),
          THREE.MathUtils.clamp(cAttr.getZ(vi) * ao * THREE.MathUtils.lerp(isStreet ? 1.06 : 0.94, isStreet ? 1.00 : 0.90, hCrown), 0.48, 1.14)
        );
      }

      shellParts.push(shellGeo);
    }

    const shellsGeo = tracker.geo(mergeLocustGeometries(shellParts, [
      { name: 'aGeoNormal', itemSize: 3, defaultVal: [0, 1, 0] },
      { name: 'aLeafMeta', itemSize: 3, defaultVal: [0.6, 0.7, 0] },
    ]));
    const { mat: shellMat, depthMat: shellDepth } = createLocustPlanAShellMaterial({
      atlasTex: broadleafAtlasTex,
      sssHex: isStreet ? 0xb4ead8 : 0xe4f596,
      wrapShadowHex: isStreet ? 0x204e54 : 0x2d6e52,
      sssStrength: isStreet ? 0.42 : 0.54,
      treeHeight: height,
      treePhase,
      gustMask,
      isStreet,
      isBlossom: false,
    });
    const shellsMesh = new THREE.Mesh(shellsGeo, shellMat);
    shellsMesh.castShadow = true;
    shellsMesh.receiveShadow = true;
    shellsMesh.customDepthMaterial = shellDepth;
    canopyGroup.add(shellsMesh);

    // 5. 窗外五月古槐垂坠奶油白槐花簇（3×2 柔弧小壳，彻底替代粗糙硬圆锥 ConeGeometry！）
    if (withBlossoms && locustBlossomAtlasTex) {
      const blossomParts = [];
      const bAnchors = [
        [-1.65, height * 0.76, 0.95], [-0.45, height * 0.74, 1.18], [0.85, height * 0.72, 1.16],
        [1.45, height * 0.70, 1.02], [-2.25, height * 0.78, 0.76], [1.85, height * 0.74, 0.80],
        [-0.95, height * 0.84, 0.92], [1.05, height * 0.82, 0.94], [0.15, height * 0.80, 1.12],
      ];
      for (let bi = 0; bi < bAnchors.length; bi++) {
        const [bx, by, bz] = bAnchors[bi];
        if (bx > maxLocalX - 0.45) continue;
        for (let k = 0; k < 2; k++) {
          const bGeo = buildPlanACurvedShellQuad({
            width: 0.74 + rng() * 0.24,
            height: 0.96 + rng() * 0.28,
            archU: 0.24,
            archV: 0.16,
            tileIdx: (bi + k) % 4,
            flipU: k === 1,
            phase: rng(),
            outerMask: 0.92,
            flutterWeight: 1.08,
            tintColor: [1.0, 0.99, 0.94],
          });
          tmpPos.set(
            Math.min(maxLocalX - 0.42, bx + (k === 0 ? -0.14 : 0.14)),
            by - k * 0.12,
            Math.min(maxLocalZ - 0.25, bz + (k === 0 ? 0.06 : -0.06))
          );
          tmpDir.set((k === 0 ? -0.22 : 0.22) + bx * 0.08, 0.18, 0.96).normalize();
          sRight.crossVectors(tmpUp, tmpDir);
          if (sRight.lengthSq() < 1e-4) sRight.set(1, 0, 0);
          sRight.normalize();
          sUp.crossVectors(tmpDir, sRight).normalize();
          tmpMat4.makeBasis(sRight, sUp, tmpDir);
          tmpQuat.setFromRotationMatrix(tmpMat4);
          tmpMat4.compose(tmpPos, tmpQuat, unitScale);
          bGeo.applyMatrix4(tmpMat4);
          tmpNrmMat.getNormalMatrix(tmpMat4);
          const gNA = bGeo.attributes.aGeoNormal;
          const nA = bGeo.attributes.normal;
          const pA = bGeo.attributes.position;
          for (let vi = 0; vi < pA.count; vi++) {
            vTmp.fromBufferAttribute(gNA, vi).applyMatrix3(tmpNrmMat).normalize();
            gNA.setXYZ(vi, vTmp.x, vTmp.y, vTmp.z);
            vTmp.set(pA.getX(vi) - crownCenter.x, (pA.getY(vi) - crownCenter.y) + 0.45, pA.getZ(vi) - crownCenter.z).normalize();
            nA.setXYZ(vi, vTmp.x, vTmp.y, vTmp.z);
          }
          blossomParts.push(bGeo);
        }
      }
      const bMerged = tracker.geo(mergeLocustGeometries(blossomParts, [
        { name: 'aGeoNormal', itemSize: 3, defaultVal: [0, 1, 0] },
        { name: 'aLeafMeta', itemSize: 3, defaultVal: [0.8, 0.9, 0] },
      ]));
      const { mat: bMat, depthMat: bDepth } = createLocustPlanAShellMaterial({
        atlasTex: locustBlossomAtlasTex,
        sssHex: 0xffe8a8,
        wrapShadowHex: 0x8a9c68,
        sssStrength: 0.36,
        treeHeight: height,
        treePhase,
        gustMask,
        isStreet: false,
        isBlossom: true,
      });
      const bMesh = new THREE.Mesh(bMerged, bMat);
      bMesh.customDepthMaterial = bDepth;
      canopyGroup.add(bMesh);
    }

    return { group: treeGroup, canopy: canopyGroup };
  }

  // 精雕花岗岩倒角方形树池构造器（石边框 + 暗湿培土床 + 可选铸铁透气护树格栅，与 inPlanter: true 星形板根严丝合缝！）
  function buildGraniteTreePlanter({
    outerSize = 1.44,
    rimWidth = 0.14,
    rimHeight = 0.15,
    withGrate = true,
    grateHoleRadius = 0.47,
    warmStone = false,
  } = {}) {
    const pg = new THREE.Group();
    const innerSize = outerSize - rimWidth * 2;
    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
      color: warmStone ? 0x8e867c : 0x6f7c8e,
      roughness: warmStone ? 0.72 : 0.56,
      metalness: 0.08,
    }, {
      normalMap: resolvePbrNormal('ashlar', 2.0, 0.8),
      normalScale: 0.82,
      roughnessMap: resolvePbrRough('ashlar', 2.0, 0.8),
    })));
    const wetSoilMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
      color: warmStone ? 0x3f3126 : 0x26201c,
      roughness: 0.94,
      metalness: 0.02,
    }, {
      normalMap: resolvePbrNormal('cobble', 3.0, 3.0),
      normalScale: 0.65,
    })));

    // 四边倒角花岗岩石框（高出地台 rimHeight，顶缘设微斜面压顶条）
    const halfSpan = (outerSize - rimWidth) * 0.5;
    const longEdgeGeo = tracker.geo(new THREE.BoxGeometry(outerSize, rimHeight, rimWidth));
    const shortEdgeGeo = tracker.geo(new THREE.BoxGeometry(rimWidth, rimHeight, innerSize));
    const topCapLongGeo = tracker.geo(new THREE.BoxGeometry(outerSize + 0.02, 0.026, rimWidth + 0.02));
    const topCapShortGeo = tracker.geo(new THREE.BoxGeometry(rimWidth + 0.02, 0.026, innerSize - 0.02));
    [[-1, 1], [1, 1]].forEach(([sz]) => {
      const m = new THREE.Mesh(longEdgeGeo, stoneMat);
      m.position.set(0, rimHeight * 0.5, sz * halfSpan);
      m.receiveShadow = true;
      const cap = new THREE.Mesh(topCapLongGeo, stoneMat);
      cap.position.set(0, rimHeight + 0.013, sz * halfSpan);
      pg.add(m, cap);
    });
    [-1, 1].forEach((sx) => {
      const m = new THREE.Mesh(shortEdgeGeo, stoneMat);
      m.position.set(sx * halfSpan, rimHeight * 0.5, 0);
      m.receiveShadow = true;
      const cap = new THREE.Mesh(topCapShortGeo, stoneMat);
      cap.position.set(sx * halfSpan, rimHeight + 0.013, 0);
      pg.add(m, cap);
    });

    // 暗湿培土床（比石框顶面低 0.045m，稳稳承托星形板根张口）
    const soilBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(innerSize + 0.01, rimHeight * 0.72, innerSize + 0.01)), wetSoilMat);
    soilBed.position.y = rimHeight * 0.36;
    soilBed.receiveShadow = true;
    pg.add(soilBed);

    // 现代日系铸铁护树透气格栅（外方内圆，中心开口严格大于星形板根，杜绝任何铁片切入树皮！）
    if (withGrate) {
      const grateMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
        color: 0x222c3c,
        roughness: 0.44,
        metalness: 0.78,
      }, {
        normalMap: resolvePbrNormal('iron', 2.0, 2.0),
        normalScale: 0.45,
      })));
      const halfIn = innerSize * 0.5 - 0.015;
      const grateShape = new THREE.Shape();
      grateShape.moveTo(-halfIn, -halfIn);
      grateShape.lineTo(halfIn, -halfIn);
      grateShape.lineTo(halfIn, halfIn);
      grateShape.lineTo(-halfIn, halfIn);
      grateShape.closePath();
      const hole = new THREE.Path();
      const safeHoleR = Math.min(halfIn - 0.06, Math.max(0.32, grateHoleRadius));
      hole.absarc(0, 0, safeHoleR, 0, Math.PI * 2, true);
      grateShape.holes.push(hole);
      const grateGeo = tracker.geo(new THREE.ExtrudeGeometry(grateShape, { depth: 0.022, bevelEnabled: false }));
      grateGeo.rotateX(-Math.PI * 0.5);
      const grateMesh = new THREE.Mesh(grateGeo, grateMat);
      grateMesh.position.y = rimHeight - 0.026;
      grateMesh.receiveShadow = true;
      // 中心圆口铸铁加强护环
      const innerCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(safeHoleR, 0.014, 6, 24)), grateMat);
      innerCollar.rotation.x = Math.PI * 0.5;
      innerCollar.position.y = rimHeight - 0.014;
      pg.add(grateMesh, innerCollar);
    }

    return pg;
  }

  // 1) 窗外主古槐（严格退居玻璃窗外侧远景层 z = -11.20，向后向左微收并硬钳位右侧花叶，绝不穿透教室右侧深棕立柱与顶棚右角边梁！）
  const locustTreeGroup = new THREE.Group();
  locustTreeGroup.name = 'prologue_campus_main_locust';
  locustTreeGroup.position.set(-6.15, 0, -11.20);
  group.add(locustTreeGroup);

  const campusPlanter = buildGraniteTreePlanter({
    outerSize: 2.28,
    rimWidth: 0.20,
    rimHeight: 0.24,
    withGrate: false,
    warmStone: true,
  });
  locustTreeGroup.add(campusPlanter);

  const mainLocust = buildPlanALocustTree({
    seed: 5107,
    height: 5.70,
    trunkRadius: 0.40,
    spreadScale: 1.06,
    inPlanter: true,
    planterInnerRadius: 0.90,
    isStreet: false,
    gustMask: 1.0,
    shellCount: 176,
    withBlossoms: true,
    extraEastLimb: true,
    maxLocalZ: 2.30,
    maxLocalX: 2.50,
  });
  mainLocust.group.position.y = 0.16;
  locustTreeGroup.add(mainLocust.group);
  const locustCanopy = mainLocust.canopy;

  // 1b) 窗外前景逆光层次侧槐树（向 -Z 与 -X 微移并严控右侧越界花叶 x <= -2.15，确保窗外枝叶绝不切入教室右侧立柱与雨夜街道！）
  const windowFrameLocustSpecs = [
    { name: 'prologue_campus_window_locust_left', x: -8.10, z: -8.85, seed: 5347, height: 4.90, trunkRadius: 0.24, spreadScale: 0.90, shellCount: 96, maxLocalZ: 1.25, maxLocalX: 2.40 },
    { name: 'prologue_campus_window_locust_right', x: -4.45, z: -9.65, seed: 5483, height: 4.70, trunkRadius: 0.22, spreadScale: 0.68, shellCount: 84, maxLocalZ: 1.25, maxLocalX: 1.10 },
  ];
  windowFrameLocustSpecs.forEach((sp) => {
    const wg = new THREE.Group();
    wg.name = sp.name;
    wg.position.set(sp.x, 0, sp.z);
    const wt = buildPlanALocustTree({
      seed: sp.seed,
      height: sp.height,
      trunkRadius: sp.trunkRadius,
      spreadScale: sp.spreadScale,
      inPlanter: false,
      planterInnerRadius: 0.72,
      isStreet: false,
      gustMask: 0.86,
      shellCount: sp.shellCount,
      withBlossoms: true,
      extraEastLimb: false,
      maxLocalZ: sp.maxLocalZ,
      maxLocalX: sp.maxLocalX,
    });
    wg.add(wt.group);
    group.add(wg);
  });

  // 2) 窗外远景第二株斜阳陪衬古槐（自然舒展 5 瓣星形板根张口，方案 A 3×2 弧壳树冠，严守窗外远景 z <= -10.4 零穿屋顶）
  const farLocustGroup = new THREE.Group();
  farLocustGroup.name = 'prologue_campus_far_locust';
  farLocustGroup.position.set(-9.6, 0, -13.2);
  const farLocust = buildPlanALocustTree({
    seed: 5233,
    height: 5.55,
    trunkRadius: 0.34,
    spreadScale: 0.94,
    inPlanter: false,
    planterInnerRadius: 0.90,
    isStreet: false,
    gustMask: 0.72,
    shellCount: 118,
    withBlossoms: false,
    extraEastLimb: false,
    maxLocalZ: 2.40,
  });
  farLocustGroup.add(farLocust.group);
  group.add(farLocustGroup);

  // 110 枚 3D 翠绿与鎏金槐叶雨系统（创意亮点②核心演出！）
  const LOCUST_LEAF_COUNT = 110;
  const locustLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.32, 0.32));
  const locustLeafMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: locustLeafTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const locustLeavesInst = new THREE.InstancedMesh(locustLeafGeo, locustLeafMat, LOCUST_LEAF_COUNT);
  const locustLeafData = [];
  const leafRng = mulberry32(5528);
  const leafColorPalette = [0x4ade80, 0x22c55e, 0x86efac, 0xfacc15, 0xfde047, 0xffc86b];
  const tmpLeafColor = new THREE.Color();
  const leafDummy = new THREE.Object3D();

  for (let i = 0; i < LOCUST_LEAF_COUNT; i++) {
    const isGilded = leafRng() > 0.52;
    tmpLeafColor.setHex(leafColorPalette[isGilded ? 3 + Math.floor(leafRng() * 3) : Math.floor(leafRng() * 3)]);
    locustLeavesInst.setColorAt(i, tmpLeafColor);

    const startX = -8.4 + leafRng() * 6.8;
    const startY = 1.6 + leafRng() * 3.8;
    const startZ = -4.9 + leafRng() * 0.8;
    locustLeafData.push({
      x: startX,
      y: startY,
      z: startZ,
      vx: -0.45 - leafRng() * 0.9,
      vy: -0.32 - leafRng() * 0.55,
      vz: 0.65 + leafRng() * 1.15,
      rx: leafRng() * Math.PI * 2,
      ry: leafRng() * Math.PI * 2,
      rz: leafRng() * Math.PI * 2,
      spin: (leafRng() - 0.5) * 3.6,
      scale: 0.55 + leafRng() * 0.72,
      phase: leafRng() * Math.PI * 2,
      active: i < 16, // 平时有十余片慵懒飘入，触发交互时全 110 枚轰然涌入！
      life: leafRng() * 6.0,
    });
  }
  if (locustLeavesInst.instanceColor) locustLeavesInst.instanceColor.needsUpdate = true;
  group.add(locustLeavesInst);

  // ---------- C. 最左侧：冰晶时空裂隙（返回 ice_palace_mind 超现实锚点） ----------
  const riftGroup = new THREE.Group();
  riftGroup.position.set(-17.45, 2.35, 0.15);
  riftGroup.rotation.y = 0.42;
  group.add(riftGroup);

  // 专属 GLSL 冰裂流光时空裂缝着色器
  const riftShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBurst: { value: 0 },
      uProximity: { value: 0 },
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
      uniform float uBurst;
      uniform float uProximity;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        // 不规则锯齿状时空裂痕轮廓
        float jag = sin(p.y * 11.0 + uTime * 1.1) * 0.11 + sin(p.y * 23.0 - uTime * 0.7) * 0.05;
        float width = (0.34 + 0.14 * uBurst + 0.08 * uProximity) * (1.0 - smoothstep(0.15, 0.98, abs(p.y)));
        float d = abs(p.x - jag);
        float core = exp(-pow(d / max(0.035, width * 0.48), 2.0));
        float rim = smoothstep(width * 1.45, width * 0.32, d) * (1.0 - smoothstep(0.75, 1.0, abs(p.y)));
        float vein = 0.55 + 0.45 * sin(p.y * 19.0 - uTime * 3.8 + d * 14.0);
        float frostWave = 0.65 + 0.35 * cos(p.y * 9.0 + uTime * 2.1);

        vec3 deepIce = vec3(0.06, 0.38, 0.85);
        vec3 cyanIce = vec3(0.28, 0.82, 1.0);
        vec3 whiteCore = vec3(0.92, 0.98, 1.0);
        vec3 col = mix(deepIce, cyanIce, rim * vein);
        col = mix(col, whiteCore, clamp(core * (1.05 + uBurst * 0.45), 0.0, 1.0));
        float alpha = clamp((rim * 0.78 + core * 0.95) * frostWave, 0.0, 1.0);
        gl_FragColor = vec4(col * (1.05 + uBurst * 0.40 + uProximity * 0.18), alpha);
      }
    `,
  }));

  const riftPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.4, 4.7)), riftShaderMat);
  riftGroup.add(riftPlane);

  // 裂隙背后的深邃冰宫虚空椭圆光晕
  const riftGlowSprite = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  riftGlowSprite.scale.set(4.2, 5.8, 1);
  riftGlowSprite.position.z = -0.15;
  riftGroup.add(riftGlowSprite);

  // 裂隙基座冰晶簇
  const riftCrystalA = H.createCrystalCluster(tracker, { scale: 0.95, color: 0x7dd3fc, emissive: 0x0284c7 });
  riftCrystalA.group.position.set(-17.65, 0, -1.05);
  const riftCrystalB = H.createCrystalCluster(tracker, { scale: 0.78, color: 0xbae6fd, emissive: 0x0369a1 });
  riftCrystalB.group.position.set(-17.35, 0, 1.18);
  riftCrystalB.group.rotation.y = 1.2;
  group.add(riftCrystalA.group, riftCrystalB.group);

  // 16 片环绕裂隙悬浮的碎镜片（微交互④可展开成高速旋转星环！）
  const mirrorShardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.85,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  }));
  const mirrorShardGeo = tracker.geo(new THREE.ConeGeometry(0.19, 0.56, 3));
  const mirrorShards = [];
  const shardRng = mulberry32(7711);
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(mirrorShardGeo, mirrorShardMat);
    const angle = (i / 16) * Math.PI * 2;
    const baseR = 1.15 + (i % 3) * 0.42;
    const baseY = (shardRng() - 0.5) * 3.1;
    m.scale.set(0.6 + shardRng() * 0.7, 0.7 + shardRng() * 0.9, 0.22);
    riftGroup.add(m);
    mirrorShards.push({ mesh: m, angle, baseR, baseY, spd: 0.42 + (i % 4) * 0.14, phase: shardRng() * Math.PI * 2 });
  }

  // 冰晶星芒冲击光波环（微交互④触发时横扫教室与雨夜交界）
  const riftWaveMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const riftShockwave = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.85, 1.28, 40)), riftWaveMat);
  riftShockwave.position.set(-16.8, 2.2, 0.1);
  riftShockwave.rotation.y = Math.PI * 0.5;
  riftShockwave.visible = false;
  group.add(riftShockwave);

  // ---------- D. 中央「异界时空裂缝」物理撕裂过渡带（断裂翘起木板茬 × 深邃皇家蓝星渊裂隙 × 破碎沥青碎块，彻底废除平滑死灰硅胶过渡带！） ----------
  const transitionGroup = new THREE.Group();
  transitionGroup.name = 'prologue_spacetime_rift_transition';
  group.add(transitionGroup);

  // 1. 教室侧参差翘起的断裂木板茬（24 块独立 3D 撕裂木板，具真实截面厚度与木纹，沿 riftCenterX(z) - riftHalfWidth(z) 自然参差伸出）
  const splinterWoodTopMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: floorWoodTex,
    color: 0xe6c79c,
    roughness: 0.60,
    metalness: 0.03,
  }, {
    normalMap: resolvePbrNormal('walnut', 2.0, 1.0),
    normalScale: 0.55,
  })));
  const splinterWoodRawMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8a5d3b,
    roughness: 0.88,
    metalness: 0.02,
  }));
  const woodSplinterGroup = new THREE.Group();
  woodSplinterGroup.name = 'prologue_rift_wood_splinters';
  transitionGroup.add(woodSplinterGroup);

  const splinterRng = mulberry32(4419);
  for (let i = 0; i < 20; i++) {
    // 非等距自然错落分布，打破僵硬多米诺木齿感，并在主角出生点 z ≈ 0.95 处自然疏朗让出平顺足底净空
    const baseT = (i + 0.15 + (splinterRng() - 0.5) * 0.42) / 20;
    const z = -4.95 + THREE.MathUtils.clamp(baseT, 0.01, 0.99) * 10.55;
    const cx = riftCenterX(z);
    const hw = riftHalfWidth(z);
    const nearPlayer = Math.abs(z - 0.95) < 0.82;
    const plankLen = (nearPlayer ? 0.24 : 0.30) + splinterRng() * (nearPlayer ? 0.18 : 0.42);
    const plankW = 0.12 + splinterRng() * 0.20;
    const plankH = nearPlayer ? 0.018 : (0.024 + splinterRng() * 0.014);
    // 尖锐不规则断裂木板外形（右侧为锯齿撕裂木茬尖端）
    const pShape = new THREE.Shape();
    pShape.moveTo(-plankLen * 0.65, -plankW * 0.5);
    pShape.lineTo(plankLen * 0.18, -plankW * 0.48);
    pShape.lineTo(plankLen * (0.34 + splinterRng() * 0.18), -plankW * 0.16);
    pShape.lineTo(plankLen * 0.22, plankW * 0.08);
    pShape.lineTo(plankLen * (0.38 + splinterRng() * 0.16), plankW * 0.28);
    pShape.lineTo(plankLen * 0.12, plankW * 0.50);
    pShape.lineTo(-plankLen * 0.65, plankW * 0.50);
    pShape.closePath();
    const pGeo = tracker.geo(new THREE.ExtrudeGeometry(pShape, {
      depth: plankH,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 1,
    }));
    pGeo.rotateX(-Math.PI * 0.5);
    const pMesh = new THREE.Mesh(pGeo, [splinterWoodTopMat, splinterWoodRawMat]);
    const liftAngle = nearPlayer ? (0.012 + splinterRng() * 0.022) : (0.03 + splinterRng() * 0.09);
    pMesh.position.set(cx - hw - 0.04 + (splinterRng() - 0.5) * 0.06, 0.002 + (nearPlayer ? 0.001 : splinterRng() * 0.008), z);
    pMesh.rotation.set((splinterRng() - 0.5) * 0.05, (splinterRng() - 0.5) * 0.16, liftAngle);
    woodSplinterGroup.add(pMesh);
  }

  // 2. 街道侧破碎沥青边缘碎块（26 块多边形撕裂沥青碎块，深炭蓝灰面 + 粗糙断裂混凝土底侧，紧扣裂隙右沿）
  const brokenAsphaltTopMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x1a2232,
    roughness: 0.58,
    metalness: 0.12,
  }, {
    normalMap: resolvePbrNormal('cobble', 2.0, 2.0),
    normalScale: 0.72,
  })));
  const brokenAsphaltEdgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.88,
    metalness: 0.04,
  }));
  const asphaltChunkGroup = new THREE.Group();
  asphaltChunkGroup.name = 'prologue_rift_asphalt_chunks';
  transitionGroup.add(asphaltChunkGroup);

  const chunkRng = mulberry32(4789);
  for (let i = 0; i < 26; i++) {
    const z = -4.90 + (i / 25) * 10.6;
    const cx = riftCenterX(z);
    const hw = riftHalfWidth(z);
    const nearPlayer = Math.abs(z - 0.95) < 0.65;
    const rx = (nearPlayer ? 0.08 : 0.11) + chunkRng() * (nearPlayer ? 0.06 : 0.13);
    const rz = 0.11 + chunkRng() * 0.16;
    const chH = nearPlayer ? 0.016 : (0.024 + chunkRng() * 0.032);
    const cShape = new THREE.Shape();
    const sides = 5 + Math.floor(chunkRng() * 3);
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2 + (chunkRng() - 0.5) * 0.35;
      const radMod = 0.72 + chunkRng() * 0.42;
      const vx = Math.cos(a) * rx * radMod;
      const vy = Math.sin(a) * rz * radMod;
      if (s === 0) cShape.moveTo(vx, vy);
      else cShape.lineTo(vx, vy);
    }
    cShape.closePath();
    const cGeo = tracker.geo(new THREE.ExtrudeGeometry(cShape, {
      depth: chH,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 1,
    }));
    cGeo.rotateX(-Math.PI * 0.5);
    const cMesh = new THREE.Mesh(cGeo, [brokenAsphaltTopMat, brokenAsphaltEdgeMat]);
    // 放置在裂隙右缘 (cx + hw) 外侧，绝不侵入主角双靴立足点 (0.35, 0.95)
    const offsetX = nearPlayer ? 0.04 : (0.05 + chunkRng() * 0.14);
    cMesh.position.set(cx + hw + offsetX, 0.002, z);
    cMesh.rotation.set((chunkRng() - 0.5) * 0.08, chunkRng() * Math.PI, -(0.02 + chunkRng() * 0.08));
    asphaltChunkGroup.add(cMesh);
  }

  // 3. 中缝狭长深邃的「皇家蓝 #1658EB → 冰晶青微光星渊裂隙」（NormalBlending 深邃暗核，绝不泛白糊平！）
  const riftRibbonSegsZ = 84;
  const riftRibbonVerts = (riftRibbonSegsZ + 1) * 2;
  const riftRibbonPos = new Float32Array(riftRibbonVerts * 3);
  const riftRibbonUv = new Float32Array(riftRibbonVerts * 2);
  const riftRibbonIdx = [];
  for (let i = 0; i <= riftRibbonSegsZ; i++) {
    const v = i / riftRibbonSegsZ;
    const z = riftZMin + v * (riftZMax - riftZMin);
    const cx = riftCenterX(z);
    // 宽度略超出撕裂木板/沥青边 0.09m 以便压在地板下方无缝衔接
    const hw = riftHalfWidth(z) + 0.10;
    const vi = i * 2;
    riftRibbonPos[vi * 3] = cx - hw;
    riftRibbonPos[vi * 3 + 1] = -0.012;
    riftRibbonPos[vi * 3 + 2] = z;
    riftRibbonUv[vi * 2] = 0.0;
    riftRibbonUv[vi * 2 + 1] = v;

    riftRibbonPos[(vi + 1) * 3] = cx + hw;
    riftRibbonPos[(vi + 1) * 3 + 1] = -0.012;
    riftRibbonPos[(vi + 1) * 3 + 2] = z;
    riftRibbonUv[(vi + 1) * 2] = 1.0;
    riftRibbonUv[(vi + 1) * 2 + 1] = v;

    if (i < riftRibbonSegsZ) {
      const a = vi;
      const b = vi + 1;
      const c = vi + 2;
      const d = vi + 3;
      riftRibbonIdx.push(a, c, b, b, c, d);
    }
  }
  const riftChasmGeo = tracker.geo(new THREE.BufferGeometry());
  riftChasmGeo.setAttribute('position', new THREE.BufferAttribute(riftRibbonPos, 3));
  riftChasmGeo.setAttribute('uv', new THREE.BufferAttribute(riftRibbonUv, 2));
  riftChasmGeo.setIndex(riftRibbonIdx);
  riftChasmGeo.computeVertexNormals();

  const seamStripMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uPlayerNear: { value: 0 },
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
      uniform float uPlayerNear;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      void main() {
        // 横向归一化坐标 u ∈ [-1, 1]（0 为星渊裂隙中轴，±1 为两侧断崖壁）
        float u = (vUv.x - 0.5) * 2.0;
        float au = abs(u);
        float zCoord = vWorldPos.z;

        // 视差深度偏移：随相机角度营造深不见底的星渊纵深
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec2 parallax = viewDir.xz / max(0.35, abs(viewDir.y)) * 0.28;

        // 深邃暗夜星渊底色（#020614）→ 皇家蓝 #1658EB 裂隙内壁辉光
        vec3 abyssVoid = vec3(0.010, 0.022, 0.068);
        vec3 royalBlue = vec3(0.086, 0.345, 0.922);
        vec3 iceCyan   = vec3(0.36, 0.84, 0.98);

        // 内部星云丝缕（皇家蓝缓慢涌动，绝不泛白）
        float nebulaA = 0.5 + 0.5 * sin((zCoord + parallax.y) * 2.8 - uTime * 0.55 + sin(u * 4.5 + zCoord * 1.1));
        float nebulaB = 0.5 + 0.5 * cos((zCoord - parallax.y * 0.6) * 5.4 + uTime * 0.72 + u * 6.0);
        float coreDepth = 1.0 - smoothstep(0.0, 0.82, au);

        // 裂隙双侧悬崖边缘冰晶青微光细线（紧贴锯齿断口，极细锐利不泛白）
        float rimWave = sin(zCoord * 6.5 - uTime * 1.4) * 0.04;
        float edgeDist = abs(au - (0.72 + rimWave));
        float edgeRim = exp(-pow(edgeDist / 0.11, 2.0));
        float hairline = exp(-pow(edgeDist / 0.036, 2.0));

        // 裂隙深处稀疏细微闪烁星点（视差偏移 + 严格微光克制）
        vec2 starGrid = vec2((u + parallax.x * 0.6) * 6.5, (zCoord + parallax.y) * 3.8);
        vec2 sId = floor(starGrid);
        vec2 sLoc = fract(starGrid) - 0.5;
        float sRnd = hash21(sId);
        vec2 sOff = (vec2(hash21(sId + 11.3), hash21(sId + 27.9)) - 0.5) * 0.62;
        float sDist = length(sLoc - sOff);
        float twinkle = 0.45 + 0.55 * sin(uTime * (2.2 + sRnd * 3.0) + sRnd * 19.0);
        float star = smoothstep(0.11, 0.0, sDist) * step(0.76, sRnd) * twinkle * coreDepth;

        vec3 col = abyssVoid;
        col += royalBlue * (0.34 + 0.24 * nebulaA) * coreDepth * (0.75 + 0.25 * nebulaB);
        col += mix(royalBlue, iceCyan, 0.55) * edgeRim * (0.44 + uPlayerNear * 0.12);
        col += iceCyan * hairline * 0.36;
        col += vec3(0.76, 0.92, 1.0) * star * 0.78;

        // 严控峰值上限防过曝烧白，外缘微羽化压在撕裂地板下
        col = min(col, vec3(0.58, 0.86, 1.0));
        float alpha = 1.0 - smoothstep(0.88, 1.0, au);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const seamStrip = new THREE.Mesh(riftChasmGeo, seamStripMat);
  seamStrip.name = 'prologue_spacetime_rift_chasm';
  seamStrip.renderOrder = 0;
  transitionGroup.add(seamStrip);

  // 4. 少量克制悬浮微晶与极轻细碎片（14 枚皇家蓝/冰晶青纤细微晶沿裂缝缓缓悬浮，距主角出生点 >= 1.1m 绝不糊白！）
  const shardPageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: notebookTex,
    color: 0xe8d9be,
    emissive: 0x9a6d38,
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.62,
  }));
  const shardPrismMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6,
    emissive: 0x1658eb,
    emissiveIntensity: 0.58,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    roughness: 0.14,
    metalness: 0.25,
    clearcoat: 0.9,
    side: THREE.DoubleSide,
  }));
  const shardCyanMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x93e5ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.52,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
    roughness: 0.14,
    clearcoat: 0.85,
    side: THREE.DoubleSide,
  }));

  const curvedPageGeo = tracker.geo(new THREE.PlaneGeometry(0.16, 0.21, 4, 4));
  const cpPos = curvedPageGeo.attributes.position;
  for (let vi = 0; vi < cpPos.count; vi++) {
    const px = cpPos.getX(vi);
    const py = cpPos.getY(vi);
    cpPos.setZ(vi, Math.sin(px * 14.0) * 0.016 + Math.cos(py * 10.0) * 0.010);
  }
  cpPos.needsUpdate = true;
  curvedPageGeo.computeVertexNormals();

  const slimPrismGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 0));
  slimPrismGeo.scale(0.38, 1.65, 0.34);

  const floatingDebris = [];
  const debrisRng = mulberry32(3397);
  for (let i = 0; i < 14; i++) {
    const kind = i % 5 === 4 ? 2 : (i % 2);
    const mesh = new THREE.Mesh(
      kind === 2 ? curvedPageGeo : slimPrismGeo,
      kind === 2 ? shardPageMat : (kind === 0 ? shardPrismMat : shardCyanMat)
    );
    const sc = 0.58 + debrisRng() * 0.42;
    mesh.scale.setScalar(sc);

    let bz = -4.55 + (i / 13) * 8.1;
    let bx = riftCenterX(bz) + (debrisRng() - 0.5) * 0.24;
    let by = i < 6 ? (0.32 + debrisRng() * 1.15) : (1.55 + debrisRng() * 3.45);
    // 严格避开主角出生点 (0.35, 0.95) 净空与 BAKERY 招牌视线
    if (Math.hypot(bx - 0.35, bz - 0.95) < 1.35) {
      bz = -2.45 - debrisRng() * 1.8;
      bx = riftCenterX(bz) + (debrisRng() - 0.5) * 0.18;
      by = Math.max(by, 0.48);
    }
    mesh.position.set(bx, by, bz);
    mesh.rotation.set((debrisRng() - 0.5) * 0.7, debrisRng() * Math.PI, (debrisRng() - 0.5) * 0.7);
    transitionGroup.add(mesh);
    floatingDebris.push({ mesh, bx, by, bz, phase: debrisRng() * Math.PI * 2, amp: 0.06 + debrisRng() * 0.10 });
  }

  // 极其克制的狭长竖向裂隙空间微光帷（贴近后墙断口，低透明绝不泛白糊雾）
  const veilShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPlayerNear: { value: 0 },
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
      uniform float uPlayerNear;
      varying vec2 vUv;
      void main() {
        float xFade = exp(-pow((vUv.x - 0.5) * 5.2, 2.0));
        float yFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.76, vUv.y);
        float ribbon = 0.6 + 0.4 * sin(vUv.y * 14.0 - uTime * 1.3 + vUv.x * 6.0);
        vec3 royal = vec3(0.086, 0.345, 0.922);
        vec3 cyan = vec3(0.32, 0.80, 0.98);
        vec3 col = mix(royal, cyan, smoothstep(0.35, 0.72, vUv.x));
        float alpha = xFade * yFade * ribbon * (0.09 + uPlayerNear * 0.08);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const memoryVeil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.55, 6.1)), veilShaderMat);
  memoryVeil.position.set(-0.72, 3.1, -4.15);
  transitionGroup.add(memoryVeil);

  // ---------- E. 右半段：湿滑雨夜现代都市十字路口 (x: 不规则撕裂裂隙右缘 ~ 21.5) ----------
  const cityGroup = new THREE.Group();
  group.add(cityGroup);

  // 专属 GLSL 深炭蓝灰细颗粒湿柏油着色器（不规则撕裂断缘零灰带、柔焦霓虹微倒影、稀疏细涟漪、微磨损双黄线、克制暖金车灯路面反射）
  const wetAsphaltMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uRainTime: { value: 0 },
      uRain: { value: 0.55 },
      uNight: { value: 0.9 },
      uFlash: { value: 0.0 },
      uSignalColor: { value: new THREE.Color(0x22c55e) },
      uSignalPower: { value: 1.0 },
      uHeadlightPower: { value: 1.0 },
      uFreeze: { value: 0.0 },
      uRipplePos: { value: new THREE.Vector2(10.6, 0.8) },
      uRippleTime: { value: -20.0 },
      uPlayerPos: { value: new THREE.Vector2(0.35, 0.95) },
      uNeonPulse: { value: 0.0 },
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
      uniform float uRainTime;
      uniform float uRain;
      uniform float uNight;
      uniform float uFlash;
      uniform vec3 uSignalColor;
      uniform float uSignalPower;
      uniform float uHeadlightPower;
      uniform float uFreeze;
      uniform vec2 uRipplePos;
      uniform float uRippleTime;
      uniform vec2 uPlayerPos;
      uniform float uNeonPulse;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      // 与 JS riftCenterX / riftHalfWidth 100% 同步的破碎沥青撕裂左边界
      float calcAsphaltTearX(float z) {
        float cx = -0.44
          + (z + 1.0) * 0.062
          + sin(z * 0.72 + 0.45) * 0.14
          + sin(z * 1.65 - 0.90) * 0.065
          + cos(z * 3.10 + 0.25) * 0.032;
        float hw = 0.165 + 0.042 * sin(z * 1.25 + 0.8) + 0.022 * cos(z * 2.9 - 0.4);
        float crumble = (noise(vec2(z * 5.2, 1.7)) - 0.5) * 0.075 + (noise(vec2(z * 14.5, 4.3)) - 0.5) * 0.032;
        return cx + hw + crumble;
      }

      void main() {
        vec2 wp = vWorldPos.xz;
        float tearEdgeX = calcAsphaltTearX(wp.y);
        if (wp.x < tearEdgeX - 0.015) discard;
        float tearAlpha = smoothstep(tearEdgeX - 0.015, tearEdgeX + 0.020, wp.x);

        // 深炭蓝灰多尺度细颗粒沥青骨料（干态粗砺颗粒粗糙度 0.78..0.92 vs 路缘排水沟/浅水洼微润湿边 0.22..0.38，彻底杜绝塑料感！）
        float fineA = noise(wp * 34.0);
        float fineB = noise(wp * 78.0);
        float fineC = noise(wp * 156.0);
        float macroVar = noise(wp * 1.35 + vec2(4.1, 2.7));
        float grain = fineA * 0.44 + fineB * 0.34 + fineC * 0.22;

        float gx = noise((wp + vec2(0.022, 0.0)) * 54.0) - noise((wp - vec2(0.022, 0.0)) * 54.0);
        float gz = noise((wp + vec2(0.0, 0.022)) * 54.0) - noise((wp - vec2(0.0, 0.022)) * 54.0);
        vec3 asphaltN = normalize(vec3(-gx * 0.42, 1.0, -gz * 0.42));
        vec3 viewDirA = normalize(cameraPosition - vWorldPos);
        vec3 lightDirA = normalize(vec3(0.28, 0.90, -0.32));
        float microGlint = pow(max(0.0, dot(asphaltN, normalize(viewDirA + lightDirA))), 22.0);
        float grazingA = pow(1.0 - clamp(dot(asphaltN, viewDirA), 0.0, 1.0), 3.6);

        // 雨棚干燥区排除 + 路缘潮湿排水带 + 有机浅水洼边缘
        float underStoreCanopy = (step(6.85, wp.x) * step(wp.x, 15.95)) * step(wp.y, -4.48);
        float puddle = smoothstep(0.42, 0.78, noise(wp * 0.46 + vec2(2.3, 1.7)));
        float gutterDamp = smoothstep(-2.25, -3.38, wp.y);
        float dampEdge = clamp(
          puddle * (0.36 + 0.64 * uRain) + gutterDamp * (0.56 + 0.36 * uRain),
          0.0, 1.0
        ) * (1.0 - underStoreCanopy * 0.88);
        float dryAsphaltRough = clamp(0.78 + (1.0 - grain) * 0.14 + (macroVar - 0.5) * 0.04, 0.78, 0.92);
        float dampRough = mix(0.36, 0.22, clamp(puddle * 0.65 + gutterDamp * 0.35, 0.0, 1.0));
        float surfaceRough = mix(dryAsphaltRough, dampRough, dampEdge);
        float wetness = clamp((1.0 - surfaceRough) * 1.15, 0.06, 0.92);

        // 深炭蓝灰基色（干态粗砺颗粒微微泛灰、湿缘深沉压暗，零灰白虫纹与均质塑料反光）
        vec3 dayBase = vec3(0.142, 0.162, 0.200);
        vec3 nightBase = vec3(0.027, 0.036, 0.056);
        float gutterAo = 1.0 - 0.34 * smoothstep(-2.72, -3.45, wp.y);
        float wetDarken = 1.0 - 0.22 * dampEdge;
        vec3 col = mix(dayBase, nightBase, uNight)
                 * (0.85 + 0.22 * grain)
                 * (0.89 + 0.20 * macroVar)
                 * gutterAo
                 * wetDarken;
        // 仅在骨料微晶与潮湿边缘泛出克制冷高光，干态 0.78..0.92 沥青保持纯哑光质感
        float drySpecSuppress = clamp(1.0 - surfaceRough, 0.06, 0.82);
        col += vec3(0.22, 0.34, 0.52) * microGlint * drySpecSuppress * (0.048 + 0.042 * uNight);
        col += vec3(0.14, 0.24, 0.38) * grazingA * dampEdge * (0.08 + 0.06 * uNight);

        // 紧贴裂隙断缘的破损沥青压暗碎边 + 极克制皇家蓝/冰晶青边缘微反光（绝不泛白）
        float distToTear = wp.x - tearEdgeX;
        float crumbleBand = exp(-pow(distToTear / 0.18, 2.0));
        col *= (1.0 - 0.24 * crumbleBand);
        col += vec3(0.086, 0.36, 0.88) * exp(-pow(distToTear / 0.065, 2.0)) * 0.16;

        // 醒目白色斑马线（x: 4.4 ~ 9.6，融入粗砺沥青骨料透底磨损与 0.78..0.90 哑光涂料质感）
        float inZebraX = smoothstep(4.2, 4.5, wp.x) * (1.0 - smoothstep(9.5, 9.8, wp.x));
        float inZebraZ = smoothstep(-3.15, -2.9, wp.y) * (1.0 - smoothstep(3.2, 3.45, wp.y));
        float stripeWave = fract((wp.y + 3.2) * 0.92);
        float stripeMask = smoothstep(0.14, 0.20, stripeWave) * (1.0 - smoothstep(0.64, 0.70, stripeWave));
        float paintWear = (0.76 + 0.24 * grain) * (0.86 + 0.14 * noise(wp * 5.8));
        float zebra = inZebraX * inZebraZ * stripeMask * paintWear;

        // 路口粗白停止线（x ≈ 10.2）与微磨损双黄车道分隔线（左侧自然延展并在裂缝断口处真实断裂收尾！）
        float stopLine = smoothstep(10.0, 10.12, wp.x) * (1.0 - smoothstep(10.52, 10.64, wp.x))
                       * smoothstep(-3.2, -2.9, wp.y) * (1.0 - smoothstep(3.2, 3.5, wp.y)) * paintWear;
        float yellowTearCut = smoothstep(tearEdgeX + 0.04, tearEdgeX + 0.16, wp.x);
        float yellowXLeft = yellowTearCut * (1.0 - smoothstep(4.05, 4.28, wp.x));
        float yellowXRight = smoothstep(10.75, 11.0, wp.x) * (1.0 - smoothstep(22.0, 23.0, wp.x));
        float yellowStripes = smoothstep(0.092, 0.024, abs(wp.y + 0.16)) + smoothstep(0.092, 0.024, abs(wp.y - 0.16));
        float yellowWear = (0.70 + 0.30 * grain) * (0.84 + 0.16 * noise(wp * 7.2 + vec2(3.1, 1.4)));
        // 临近裂缝边缘增加细碎剥落磨损感
        float edgeChip = smoothstep(0.02, 0.28, distToTear + (noise(wp * 16.0) - 0.5) * 0.10);
        float yellowLane = clamp(yellowXLeft * edgeChip + yellowXRight, 0.0, 1.0) * yellowStripes * yellowWear;

        float paintMask = clamp(zebra + stopLine + yellowLane, 0.0, 1.0);
        // 涂料区叠加微骨料凹凸明暗并轻度拉升粗糙度层次（无光滑贴纸感）
        float paintMicro = 0.90 + 0.16 * grain - 0.10 * dampEdge;
        vec3 paintWhite = mix(vec3(0.84, 0.87, 0.92), vec3(0.64, 0.69, 0.76), uNight * 0.52) * paintMicro;
        vec3 paintYellow = mix(vec3(0.84, 0.63, 0.15), vec3(0.66, 0.48, 0.12), uNight * 0.45) * paintMicro;
        col = mix(col, paintWhite, clamp(zebra + stopLine, 0.0, 1.0) * 0.85);
        col = mix(col, paintYellow, clamp(yellowLane, 0.0, 1.0) * 0.78);
        surfaceRough = mix(surfaceRough, mix(0.82, 0.38, dampEdge), paintMask * 0.55);

        // 稀疏克制细雨滴涟漪（单层旋转抖动 Voronoi，稀疏优雅零杂乱灰圈，排除 24H 雨棚干燥区）
        float rightRainArea = smoothstep(tearEdgeX + 0.25, tearEdgeX + 1.35, wp.x);
        float exposedRain = rightRainArea * (1.0 - underStoreCanopy);
        if (uRain > 0.04 && exposedRain > 0.01) {
          float rippleAcc = 0.0;
          mat2 rotA = mat2(0.836, -0.548, 0.548, 0.836);
          vec2 uvA = (rotA * wp) * 1.05;
          vec2 idA = floor(uvA);
          vec2 gvA = fract(uvA);
          for (int dy = -1; dy <= 1; dy++) {
            for (int dx = -1; dx <= 1; dx++) {
              vec2 off = vec2(float(dx), float(dy));
              vec2 cid = idA + off;
              vec2 jit = vec2(hash21(cid + vec2(3.1, 7.7)), hash21(cid + vec2(19.3, 5.2)));
              float rnd = hash21(cid + vec2(41.7, 11.9));
              float ph = fract(uRainTime * (0.52 + rnd * 0.38) + rnd * 6.28);
              float dist = length(gvA - (off + 0.16 + jit * 0.68));
              float r1 = smoothstep(0.018, 0.0, abs(dist - ph * 0.36)) * (1.0 - ph);
              rippleAcc += r1 * step(0.66, rnd);
            }
          }
          col += vec3(0.42, 0.64, 0.88) * min(rippleAcc, 0.75) * uRain * (0.32 + 0.68 * dampEdge) * exposedRain * 0.14;
        }

        // 便利店柔焦青蓝 + 品红霓虹微倒影（受潮湿边与 surfaceRough 物理调制，干沥青克制哑光、湿路缘清晰拉丝）
        float wobble = sin(wp.y * 3.6 + uRainTime * 1.8) * 0.07 + (fineA - 0.5) * 0.08;
        float cyanRef = exp(-pow((wp.x - 9.8 + wobble) / 2.8, 2.0)) * exp(-pow((wp.y + 2.2) / 3.9, 2.0));
        float pinkRef = exp(-pow((wp.x - 13.0 - wobble) / 2.3, 2.0)) * exp(-pow((wp.y + 2.0) / 3.6, 2.0));
        float reflResponse = clamp((1.0 - surfaceRough) * 1.25, 0.10, 0.92);
        float neonGain = (0.20 + 0.42 * uNight + uNeonPulse * 0.28) * reflResponse;
        col += vec3(0.08, 0.62, 0.84) * cyanRef * neonGain * 0.34;
        col += vec3(0.84, 0.22, 0.52) * pinkRef * neonGain * 0.28;

        // 交通信号灯柔焦湿润倒影
        float sigRef = exp(-pow((wp.x - 8.2 + wobble * 0.8) / 3.2, 2.0)) * exp(-pow((wp.y + 0.8) / 3.8, 2.0));
        col += uSignalColor * sigRef * uSignalPower * reflResponse * (0.22 + 0.28 * uNight) * 0.34;

        // P0-1 外科精修：车灯路面高光亮度压降 >55%，采用柔和暖白/淡金渐变衰减并在 x = 4.2 之前温和收束，
        // 彻底保全斑马线后半段黑白对比与路边书包暗影清晰度！
        float beamDist = smoothstep(10.1, 9.2, wp.x) * smoothstep(4.2, 8.8, wp.x);
        float fwd = max(0.0, 9.5 - wp.x);
        float beamHalfW = 0.30 + fwd * 0.044;
        float zLeftCenter = -2.24 + fwd * 0.050;
        float zRightCenter = -0.84 + fwd * 0.095;
        float beamLeft = exp(-pow((wp.y - zLeftCenter) / beamHalfW, 2.0));
        float beamRight = exp(-pow((wp.y - zRightCenter) / beamHalfW, 2.0));
        float dualBeam = min(1.0, beamLeft + beamRight);
        float contrastGuard = mix(0.55, 0.88, clamp(zebra + yellowLane, 0.0, 1.0));
        vec3 headCol = mix(vec3(0.95, 0.84, 0.62), vec3(0.68, 0.88, 1.0), uFreeze);
        vec3 headAdd = headCol * beamDist * dualBeam * uHeadlightPower * (0.18 + 0.14 * wetness) * 0.30 * contrastGuard;
        col += min(headAdd, vec3(0.14));

        // 交互触发的霓虹青红雨面涟漪波纹（微交互③）
        float rdt = uTime - uRippleTime;
        if (rdt > 0.0 && rdt < 3.4) {
          float dist = length(wp - uRipplePos);
          float rad1 = rdt * 2.2;
          float rad2 = max(0.0, rdt - 0.35) * 1.9;
          float w1 = smoothstep(0.22, 0.0, abs(dist - rad1)) * (1.0 - rdt / 3.4);
          float w2 = smoothstep(0.18, 0.0, abs(dist - rad2)) * (1.0 - rdt / 3.4);
          col += vec3(0.18, 0.82, 0.96) * w1 * 0.85;
          col += vec3(0.92, 0.28, 0.62) * w2 * 0.72;
        }

        // P0-3 外科精修：大幅收束主角脚周亮青白雾晕（降幅 >85%，彻底把脚底暗接触影还给地面！）
        float pDist = length(wp - uPlayerPos);
        float footSheen = smoothstep(0.42, 0.0, pDist) * wetness;
        float footRing = smoothstep(0.05, 0.0, abs(pDist - fract(uTime * 0.75) * 0.55)) * (1.0 - fract(uTime * 0.75));
        col += vec3(0.32, 0.56, 0.78) * (footSheen * 0.015 + footRing * 0.035 * uRain);

        // 红灯·时间静止时在斑马线上绽放的晶莹冰蓝霜冻护盾光纹！
        if (uFreeze > 0.01) {
          vec2 fp = wp - vec2(10.8, 0.45);
          float fr = length(fp);
          float fa = atan(fp.y, fp.x);
          float hex = abs(cos(fa * 3.0)) + abs(sin(fa * 3.0));
          float ring1 = smoothstep(0.14, 0.0, abs(fr - (2.4 * uFreeze)));
          float ring2 = smoothstep(0.12, 0.0, abs(fr - (4.4 * uFreeze)));
          float spokes = smoothstep(0.94, 0.99, abs(cos(fa * 6.0))) * smoothstep(5.4 * uFreeze, 0.2, fr);
          float frostNoise = smoothstep(0.42, 0.78, noise(wp * 3.2)) * smoothstep(6.2 * uFreeze, 0.5, fr);
          float frostPattern = (ring1 * 1.1 + ring2 * 0.8 + spokes * 0.65 + frostNoise * 0.35 * hex * 0.4) * uFreeze;
          col += vec3(0.36, 0.78, 0.98) * frostPattern * 0.92;
        }

        // 雷暴闪电高光
        col += vec3(0.48, 0.66, 0.92) * uFlash * wetness * 0.52;

        gl_FragColor = vec4(col, tearAlpha);
      }
    `,
  }));

  const roadGeo = tracker.geo(new THREE.PlaneGeometry(26.4, 26.0, 48, 32));
  roadGeo.rotateX(-Math.PI * 0.5);
  const roadMesh = new THREE.Mesh(roadGeo, wetAsphaltMat);
  roadMesh.position.set(12.2, 0.001, 3.2);
  cityGroup.add(roadMesh);

  // 显式接管并抑制引擎全局室外石砖湿地贴片（右半马路已有专属 26.4m 湿沥青 GLSL，绝不能覆盖左半夕阳教室木地板）
  const wetGroundDisabledSentinel = new THREE.Group();
  wetGroundDisabledSentinel.name = 'prologue_crosswalk_disable_global_wet_overlay';
  wetGroundDisabledSentinel.visible = false;
  wetGroundDisabledSentinel.userData = {
    isWetGroundOverlay: true,
    isWetGroundSheenOverlay: true,
    update: null,
  };
  group.add(wetGroundDisabledSentinel);

  // 路沿石、倒角人行道缘石、透水混凝土铺装与黄色盲道砖（全挂混凝土/石材 PBR 法线 + 0.78..0.92 粗砺哑光粗糙度）
  const concreteMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: sidewalkTileTex,
    color: 0x9aa5b4,
    roughness: 0.96,
    metalness: 0.03,
  }, {
    normalMap: sidewalkTileNorm,
    normalScale: 0.98,
    roughnessMap: sidewalkTileRough || resolvePbrRough('ashlar', 14, 2.2),
  })));
  const curbMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x7c8899,
    roughness: 0.84,
    metalness: 0.04,
  }, {
    normalMap: resolvePbrNormal('ashlar', 2.0, 0.6),
    normalScale: 1.05,
    roughnessMap: resolvePbrRough('ashlar', 2.0, 0.6),
  })));
  const concreteGutterMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x475569,
    roughness: 0.70,
    metalness: 0.06,
  }, {
    normalMap: resolvePbrNormal('cobble', 10, 1.0),
    normalScale: 0.85,
    roughnessMap: resolvePbrRough('cobble', 10, 1.0),
  })));

  const sidewalk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(21.4, 0.18, 3.2)), concreteMat);
  sidewalk.position.set(12.0, 0.09, -4.98);
  sidewalk.receiveShadow = true;
  cityGroup.add(sidewalk);

  // 紧贴人行道脚下的浅凹混凝土排水槽带（衔接沥青路面与倒角缘石）
  const gutterStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(21.0, 0.025, 0.34)), concreteGutterMat);
  gutterStrip.position.set(11.8, 0.012, -3.22);
  gutterStrip.receiveShadow = true;
  cityGroup.add(gutterStrip);

  // 真实倒角断面人行道缘石（ExtrudeGeometry 45°/圆角倒棱，逐段拼缝 + 斑马线无障碍低坡段；rotateY(PI/2) 后 z' = -x，故 -x 面向马路 +Z）
  const curbShapeFull = new THREE.Shape();
  curbShapeFull.moveTo(-0.13, 0.0);
  curbShapeFull.lineTo(0.13, 0.0);
  curbShapeFull.lineTo(0.13, 0.195);
  curbShapeFull.lineTo(0.09, 0.215);
  curbShapeFull.lineTo(-0.075, 0.215);
  curbShapeFull.lineTo(-0.13, 0.155);
  curbShapeFull.closePath();
  const curbBlockGeo = tracker.geo(new THREE.ExtrudeGeometry(curbShapeFull, {
    depth: 1.46,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  }));
  curbBlockGeo.rotateY(Math.PI * 0.5);
  curbBlockGeo.translate(-0.73, 0, 0);

  const curbShapeDropped = new THREE.Shape();
  curbShapeDropped.moveTo(-0.13, 0.0);
  curbShapeDropped.lineTo(0.13, 0.0);
  curbShapeDropped.lineTo(0.13, 0.175);
  curbShapeDropped.lineTo(0.08, 0.175);
  curbShapeDropped.lineTo(-0.06, 0.09);
  curbShapeDropped.lineTo(-0.13, 0.055);
  curbShapeDropped.closePath();
  const curbDroppedGeo = tracker.geo(new THREE.ExtrudeGeometry(curbShapeDropped, {
    depth: 1.46,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  }));
  curbDroppedGeo.rotateY(Math.PI * 0.5);
  curbDroppedGeo.translate(-0.73, 0, 0);

  for (let cx = 2.0; cx <= 21.4; cx += 1.54) {
    // 斑马线正对区域（覆盖全宽 x ∈ [4.4, 9.6]）采用无障碍低坡倒角缘石
    const isCrosswalkCut = cx >= 4.8 && cx <= 9.8;
    const curb = new THREE.Mesh(isCrosswalkCut ? curbDroppedGeo : curbBlockGeo, curbMat);
    curb.position.set(cx, 0.0, -3.44);
    curb.receiveShadow = true;
    cityGroup.add(curb);
  }

  // 东京规范黄色盲道砖系统（导盲条纹砖长带 + 斑马线入口警示圆点砖，附立体 Sobel 法线）
  const tactileStripMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: tactileStripTex,
    color: 0xfde047,
    roughness: 0.54,
    metalness: 0.04,
  }, {
    normalMap: tactileStripNorm,
    normalScale: 1.35,
  })));
  const tactileDotMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: tactileDotTex,
    color: 0xfde047,
    roughness: 0.52,
    metalness: 0.04,
  }, {
    normalMap: tactileDotNorm,
    normalScale: 1.45,
  })));
  // 清除左侧银色护栏后方 (x < 6.35) 多余突兀的土黄色横板段，并改为贴地薄砖仅铺于斑马线东侧畅通人行道，彻底零穿邮筒/控制箱/红绿灯底座！
  if (tactileStripTex && tactileStripTex.repeat) tactileStripTex.repeat.set(16.5, 1);
  if (tactileStripNorm && tactileStripNorm.repeat) tactileStripNorm.repeat.set(16.5, 1);
  if (tactileDotTex && tactileDotTex.repeat) tactileDotTex.repeat.set(6, 1.4);
  if (tactileDotNorm && tactileDotNorm.repeat) tactileDotNorm.repeat.set(6, 1.4);
  const tactileGuideLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.3, 0.006, 0.36)), tactileStripMat);
  tactileGuideLine.position.set(12.0, 0.183, -4.22);
  tactileGuideLine.receiveShadow = true;
  // 斑马线正对入口加宽警示圆点盲道带（精准收于斑马线畅通入口 x ∈ [6.35, 9.35]，零穿红绿灯柱与控制箱）
  const tactileWarningPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.0, 0.006, 0.46)), tactileDotMat);
  tactileWarningPad.position.set(7.85, 0.1835, -3.74);
  tactileWarningPad.receiveShadow = true;
  cityGroup.add(tactileGuideLine, tactileWarningPad);

  // ---------- F. 东京精雕钢结构悬臂红绿灯龙门架、行人信号灯箱与控制箱 (x: 6.2, z: -3.15) ----------
  const steelPoleMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x475569,
    roughness: 0.34,
    metalness: 0.84,
  }, {
    normalMap: resolvePbrNormal('iron', 2.0, 4.0),
    normalScale: 0.55,
    roughnessMap: resolvePbrRough('iron', 2.0, 4.0),
  })));
  const darkMetalMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x151d2b,
    roughness: 0.38,
    metalness: 0.80,
  }, {
    normalMap: resolvePbrNormal('iron', 2.0, 2.0),
    normalScale: 0.45,
    roughnessMap: resolvePbrRough('iron', 2.0, 2.0),
  })));
  const rawConcreteMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x6b7280,
    roughness: 0.78,
    metalness: 0.04,
  }, {
    normalMap: resolvePbrNormal('plaster', 2.0, 2.0),
    normalScale: 0.82,
    roughnessMap: resolvePbrRough('plaster', 2.0, 2.0),
  })));

  // 严格退回高出路面的人行道上（y = 0.18, z = -4.10 <= -3.75），彻底让出斑马线与沥青机动车道！
  const trafficGroup = new THREE.Group();
  trafficGroup.name = 'prologue_traffic_signal_group';
  trafficGroup.position.set(5.80, 0.18, -4.10);
  cityGroup.add(trafficGroup);

  // 八角混凝土护墩 + 镀锌钢法兰底盘 + 8 颗锚固地脚螺栓 + 加强筋肋板
  const poleBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.36, 0.42, 8)), rawConcreteMat);
  poleBase.position.y = 0.21;
  const flangePlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.29, 0.06, 8)), steelPoleMat);
  flangePlate.position.y = 0.45;
  trafficGroup.add(poleBase, flangePlate);

  const boltGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6));
  const gussetGeo = tracker.geo(new THREE.BoxGeometry(0.03, 0.26, 0.12));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, darkMetalMat);
    bolt.position.set(Math.cos(a) * 0.22, 0.495, Math.sin(a) * 0.22);
    trafficGroup.add(bolt);
    if (i % 2 === 0) {
      const gus = new THREE.Mesh(gussetGeo, steelPoleMat);
      gus.position.set(Math.cos(a) * 0.18, 0.58, Math.sin(a) * 0.18);
      gus.rotation.y = -a;
      trafficGroup.add(gus);
    }
  }

  // 阶梯变径镀锌主立杆 + 法兰接箍环 + 顶帽
  const poleLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.165, 2.8, 14)), steelPoleMat);
  poleLower.position.y = 1.85;
  const poleJointRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.175, 0.175, 0.09, 14)), darkMetalMat);
  poleJointRing.position.y = 3.25;
  const poleUpper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 3.65, 14)), steelPoleMat);
  poleUpper.position.y = 5.05;
  const poleCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.115, 0.10, 12)), darkMetalMat);
  poleCap.position.y = 6.92;
  const poleFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.09, 10, 8)), steelPoleMat);
  poleFinial.position.y = 7.0;
  trafficGroup.add(poleLower, poleJointRing, poleUpper, poleCap, poleFinial);

  // 精细双弦管钢桁架悬臂龙门架（上/下双管 + 法兰抱箍 + 锯齿斜腹杆 + 端封板 + 电缆穿线管）
  const trussLen = 4.75;
  const trussBotY = 5.38;
  const trussTopY = 5.96;
  const chordGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, trussLen, 10));
  chordGeo.rotateZ(Math.PI * 0.5);
  const lowerChord = new THREE.Mesh(chordGeo, steelPoleMat);
  lowerChord.position.set(trussLen * 0.5, trussBotY, 0);
  const upperChord = new THREE.Mesh(chordGeo, steelPoleMat);
  upperChord.position.set(trussLen * 0.5, trussTopY, 0);
  trafficGroup.add(lowerChord, upperChord);

  // 主立杆抱箍与悬臂端封板
  [trussBotY, trussTopY].forEach((cy) => {
    const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.165, 0.165, 0.14, 14)), darkMetalMat);
    collar.position.y = cy;
    trafficGroup.add(collar);
  });
  const trussEndPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, trussTopY - trussBotY + 0.14, 0.15)), darkMetalMat);
  trussEndPlate.position.set(trussLen, (trussBotY + trussTopY) * 0.5, 0);
  trafficGroup.add(trussEndPlate);

  // 锯齿状焊接钢桁架斜腹杆与竖撑
  const bayCount = 6;
  const bayStep = (trussLen - 0.35) / bayCount;
  const trussH = trussTopY - trussBotY;
  const diagLen = Math.hypot(bayStep, trussH);
  const diagAngle = Math.atan2(trussH, bayStep);
  const strutGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, diagLen, 6));
  const vertStrutGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, trussH, 6));
  for (let b = 0; b < bayCount; b++) {
    const bx0 = 0.25 + b * bayStep;
    const bxMid = bx0 + bayStep * 0.5;
    const diag = new THREE.Mesh(strutGeo, steelPoleMat);
    diag.position.set(bxMid, (trussBotY + trussTopY) * 0.5, 0);
    diag.rotation.z = (b % 2 === 0 ? 1 : -1) * (Math.PI * 0.5 - diagAngle);
    const vStrut = new THREE.Mesh(vertStrutGeo, steelPoleMat);
    vStrut.position.set(bx0 + bayStep, (trussBotY + trussTopY) * 0.5, 0);
    trafficGroup.add(diag, vStrut);
  }
  // 顶部斜拉钢缆牵引筋（从立杆顶端拉向桁架中远端）
  const tieRodLen = Math.hypot(2.6, 0.88);
  const tieRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, tieRodLen, 6)), darkMetalMat);
  tieRod.position.set(1.35, 6.40, 0);
  tieRod.rotation.z = Math.PI * 0.5 + Math.atan2(0.88, 2.6);
  trafficGroup.add(tieRod);

  // 三色主交通信号灯箱（钢吊装抱箍 + 背面加强筋 + 独立加深防眩斜切遮阳罩，零文字路牌）
  const signalHead = new THREE.Group();
  signalHead.position.set(3.25, 5.52, 0.24);
  signalHead.rotation.y = -0.18;
  trafficGroup.add(signalHead);

  // 龙门吊装抱箍与连接短臂
  const hangerArmTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.12, 0.32)), darkMetalMat);
  hangerArmTop.position.set(0, 0.46, -0.22);
  const hangerArmBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.12, 0.32)), darkMetalMat);
  hangerArmBot.position.set(0, -0.14, -0.22);
  const signalHousing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 1.62, 0.46)), darkMetalMat);
  const signalBackplate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 1.76, 0.04)), steelPoleMat);
  signalBackplate.position.set(0, 0, -0.21);
  const signalBorderTrim = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.64, 1.70, 0.045)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.34,
      metalness: 0.76,
    }))
  );
  signalBorderTrim.position.set(0, 0, -0.195);
  signalHead.add(hangerArmTop, hangerArmBot, signalBackplate, signalBorderTrim, signalHousing);

  const lensDefs = [
    { key: 'red', y: 0.50, onHex: 0xff2b4f, offHex: 0x320912, glowHex: 0xff3b5c },
    { key: 'yellow', y: 0.0, onHex: 0xf5be18, offHex: 0x332606, glowHex: 0xfacc15 },
    { key: 'green', y: -0.50, onHex: 0x10d878, offHex: 0x072b1c, glowHex: 0x22c55e },
  ];
  const visorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.42,
    metalness: 0.78,
    side: THREE.DoubleSide,
  }));
  // 精准上拱防雨遮阳眉檐（严格限定于灯芯赤道以上 theta ∈ [0.62π, 1.38π]、进深 0.20m，零下沿黑弧裁切绿灯！）
  const visorGeo = tracker.geo(new THREE.CylinderGeometry(0.198, 0.190, 0.20, 16, 1, true, Math.PI * 0.62, Math.PI * 0.76));
  visorGeo.rotateX(Math.PI * 0.5);
  const lensBezelGeo = tracker.geo(new THREE.TorusGeometry(0.185, 0.020, 8, 22));

  const signalLenses = {};
  lensDefs.forEach((ld) => {
    const ledTex = signalLedTexMap[ld.key] || null;
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      map: ledTex,
      emissiveMap: ledTex,
      color: ld.offHex,
      emissive: ld.onHex,
      emissiveIntensity: 0.08,
      roughness: 0.22,
      metalness: 0.08,
    }));
    const lens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.175, 22)), mat);
    lens.position.set(0, ld.y, 0.242);
    const bezel = new THREE.Mesh(lensBezelGeo, darkMetalMat);
    bezel.position.set(0, ld.y, 0.242);
    // 上拱防雨遮阳檐（后缘贴紧灯箱正面 z = 0.24，仅向前伸出 0.20m，绝不遮切灯芯下部）
    const hood = new THREE.Mesh(visorGeo, visorMat);
    hood.position.set(0, ld.y + 0.015, 0.34);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: ld.glowHex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, ld.y, 0.42);
    halo.scale.set(1.65, 1.65, 1);

    signalHead.add(lens, bezel, hood, halo);
    signalLenses[ld.key] = { mat, haloMat, halo, def: ld };
  });

  // 精雕行人信号灯箱（独立金属双支架 + 方形遮阳檐罩 + 红立人/绿行人 + LED 过街倒计时 + 行人按钮小黄盒）
  const pedAssembly = new THREE.Group();
  pedAssembly.position.set(0.32, 3.18, 0.18);
  trafficGroup.add(pedAssembly);

  const pedMountArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.08, 0.10)), steelPoleMat);
  pedMountArm.position.set(-0.22, 0.25, -0.06);
  const pedMountArmB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.08, 0.10)), steelPoleMat);
  pedMountArmB.position.set(-0.22, -0.25, -0.06);
  const pedBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.96, 0.30)), darkMetalMat);
  const pedRedMat = tracker.mat(new THREE.MeshBasicMaterial({ map: pedStopTex, color: 0x45121c }));
  const pedGreenMat = tracker.mat(new THREE.MeshBasicMaterial({ map: pedWalkTex, color: 0x22c55e }));
  const pedRedLens = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.28, 0.28)), pedRedMat);
  pedRedLens.position.set(0, 0.27, 0.156);
  const pedGreenLens = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.28, 0.28)), pedGreenMat);
  pedGreenLens.position.set(0, -0.07, 0.156);
  const pedTimerPanel = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.28, 0.14)),
    tracker.mat(new THREE.MeshBasicMaterial({ map: pedTimerTex }))
  );
  pedTimerPanel.position.set(0, -0.34, 0.156);
  // 行人信号灯箱两层独立方形遮阳罩（顶檐+左右挡板）
  [0.27, -0.07].forEach((py) => {
    const pTopVisor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.025, 0.20)), visorMat);
    pTopVisor.position.set(0, py + 0.15, 0.24);
    const pSideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.22, 0.16)), visorMat);
    pSideL.position.set(-0.15, py + 0.05, 0.22);
    const pSideR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.22, 0.16)), visorMat);
    pSideR.position.set(0.15, py + 0.05, 0.22);
    pedAssembly.add(pTopVisor, pSideL, pSideR);
  });
  pedAssembly.add(pedMountArm, pedMountArmB, pedBox, pedRedLens, pedGreenLens, pedTimerPanel);

  // 杆身中下部黄色过街请求按钮盒（日本路口标志细节）
  const pedPushBox = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.16, 0.24, 0.12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42, metalness: 0.25 }))
  );
  pedPushBox.position.set(0.18, 1.28, 0.08);
  const pedPushBtn = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.8 }))
  );
  pedPushBtn.rotation.x = Math.PI * 0.5;
  pedPushBtn.position.set(0.18, 1.26, 0.15);
  trafficGroup.add(pedPushBox, pedPushBtn);

  // 杆侧精雕金属信号控制箱（左移至局部 x = -0.84 -> 世界 x = 4.96，底座右缘 5.34 严离红绿灯护墩左缘 5.44 共 +0.10m 零穿模！并配电缆连接弯管）
  const controlBox = new THREE.Group();
  controlBox.name = 'prologue_traffic_control_box';
  controlBox.position.set(-0.84, 0.74, -0.04);
  const boxPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.16, 0.54)), rawConcreteMat);
  boxPlinth.position.y = -0.66;
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.34, -0.20, 0.0),
    new THREE.Vector3(0.56, -0.20, 0.02),
    new THREE.Vector3(0.72, -0.02, 0.04),
  ]);
  const conduitPipe = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(conduitCurve, 10, 0.024, 8, false)), darkMetalMat);
  controlBox.add(conduitPipe);
  const boxBody = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.68, 1.32, 0.46)),
    tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
      color: 0x8e9bab,
      roughness: 0.42,
      metalness: 0.66,
    }, {
      normalMap: resolvePbrNormal('iron', 1.5, 2.0),
      normalScale: 0.4,
    })))
  );
  // 正面写实金属箱门贴图面板（编号 T-042 + 45° 黑黄斜纹反光警示带 + 门缝压线）
  const boxDoorPanel = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.64, 1.24)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: controlBoxDoorTex,
      roughness: 0.40,
      metalness: 0.54,
    }))
  );
  boxDoorPanel.position.set(0, 0.0, 0.233);
  // 立体金属 T 形门锁扣与左侧双合页轴
  const latchPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.14, 0.022)), darkMetalMat);
  latchPlate.position.set(0.24, 0.0, 0.24);
  const latchHandle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.095, 0.036)), alumMat);
  latchHandle.position.set(0.24, -0.01, 0.258);
  [-0.36, 0.36].forEach((hy) => {
    const hinge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.085, 8)), steelPoleMat);
    hinge.position.set(-0.315, hy, 0.236);
    controlBox.add(hinge);
  });
  // 斜坡防雨顶盖
  const boxTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.08, 0.56)), steelPoleMat);
  boxTop.position.set(0, 0.69, 0.01);
  boxTop.rotation.x = 0.06;
  const statusLedMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  const statusLed = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.042, 14)), statusLedMat);
  statusLed.position.set(0.22, 0.46, 0.24);
  const statusLedBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.008, 6, 14)), darkMetalMat);
  statusLedBezel.position.set(0.22, 0.46, 0.238);
  // 控制箱立体散热百叶条
  for (let lv = 0; lv < 5; lv++) {
    const louver = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.020, 0.022)), darkMetalMat);
    louver.position.set(-0.08, 0.08 - lv * 0.062, 0.242);
    controlBox.add(louver);
  }
  controlBox.add(boxPlinth, boxBody, boxDoorPanel, latchPlate, latchHandle, boxTop, statusLed, statusLedBezel);
  trafficGroup.add(controlBox);

  // ---------- G. 东京写实临街大厦群（3D 凹进玻璃幕墙 + 楼层腰线檐口 + 一楼商铺雨棚与橱窗 + 楼顶女儿墙设备间） ----------
  const concreteWallMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: buildingConcreteTex,
    color: 0x64748b,
    roughness: 0.76,
    metalness: 0.08,
  }, {
    normalMap: buildingConcreteNorm,
    normalScale: 0.9,
    roughnessMap: resolvePbrRough('ashlar', 2, 4),
  })));
  const concreteWarmMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: buildingConcreteTex,
    color: 0x7c746a,
    roughness: 0.78,
    metalness: 0.06,
  }, {
    normalMap: buildingConcreteNorm,
    normalScale: 0.85,
    roughnessMap: resolvePbrRough('plaster', 2, 4),
  })));
  const corniceStoneMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x94a3b8,
    roughness: 0.62,
    metalness: 0.14,
  }, {
    normalMap: resolvePbrNormal('ashlar', 3, 1),
    normalScale: 0.72,
  })));
  const mullionMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x1e293b,
    roughness: 0.28,
    metalness: 0.82,
  }, {
    normalMap: resolvePbrNormal('iron', 2, 2),
    normalScale: 0.35,
  })));
  const glassCanopyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.12,
    metalness: 0.18,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.56,
  }));

  // 动态联动的商铺橱窗材质列表（幕墙材质由 getMatchedCurtainMat 按楼层与跨数 1:1 自动注册到 curtainWallMats）
  const shopWindowMats = [];

  // 24H 便利店底座 + 真实 3D 纵深室内空间（至少 3 排立体货架与冷藏冷饮柜 + 立体瓶罐/盒装/便当商品 + 克制暖白顶棚灯带 + 半透微反光 3 扇落地橱窗玻璃，彻底废除死白底 2D 简笔画！）
  const storeGroup = new THREE.Group();
  storeGroup.name = 'prologue_24h_store_group';
  storeGroup.position.set(11.4, 0.18, -7.2);
  cityGroup.add(storeGroup);

  const storeShellMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: buildingConcreteTex,
    color: 0x334155,
    roughness: 0.66,
    metalness: 0.12,
  }, {
    normalMap: buildingConcreteNorm,
    normalScale: 0.82,
  })));

  // 实体外围围护结构（后墙退至 z = -1.25，两侧实墙 + 顶板 + 上楣梁，围出 8.18m × 2.94m × 2.88m 真实 3D 室内空间！）
  const storeBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.9, 4.35, 0.62)), storeShellMat);
  storeBody.name = 'prologue_24h_store_body';
  storeBody.position.set(0, 2.175, -1.56);
  const storeUpperFasciaBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.9, 1.42, 3.44)), storeShellMat);
  storeUpperFasciaBlock.position.set(0, 3.64, -0.14);
  storeGroup.add(storeBody, storeUpperFasciaBlock);

  [-4.28, 4.28].forEach((px) => {
    const sideWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 3.12, 3.48)), storeShellMat);
    sideWall.position.set(px, 1.56, 0.10);
    storeGroup.add(sideWall);
  });
  const fasciaBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.94, 0.24, 0.34)), darkMetalMat);
  fasciaBeam.position.set(0, 3.06, 1.66);
  storeGroup.add(fasciaBeam);

  // 真实 3D 便利店室内空间组（纵深 z ∈ [-1.22, +1.68]，总深 2.90m！）
  const storeInteriorGroup = new THREE.Group();
  storeInteriorGroup.name = 'prologue_24h_store_interior';
  storeGroup.add(storeInteriorGroup);

  const intFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6c7582,
    roughness: 0.56,
    metalness: 0.08,
    emissive: 0x1b212c,
    emissiveIntensity: 0.18,
  }));
  const intWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa4b0,
    roughness: 0.80,
    metalness: 0.04,
    emissive: 0x2c2822,
    emissiveIntensity: 0.20,
  }));
  const intCeilingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x767f8a,
    roughness: 0.88,
    emissive: 0x2a241c,
    emissiveIntensity: 0.18,
  }));
  const intCeilingLedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4e8d2,
    emissive: 0xffe4b8,
    emissiveIntensity: 0.56, // 较旧版死白橱窗压暗 40%+，柔和暖白零烧穿
    roughness: 0.24,
  }));
  const shelfFrameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x232d3d,
    roughness: 0.44,
    metalness: 0.62,
  }));
  const shelfDeckMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb6bec8,
    roughness: 0.52,
    metalness: 0.22,
    emissive: 0x262a32,
    emissiveIntensity: 0.14,
  }));
  const coolerGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb8d4e8,
    emissive: 0x7ab8dc,
    emissiveIntensity: 0.34,
    roughness: 0.32,
  }));
  const counterWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c5838,
    roughness: 0.58,
    metalness: 0.06,
    emissive: 0x261a10,
    emissiveIntensity: 0.18,
  }));

  // 室内地坪、内墙面、吊顶与 3 条克制暖白嵌入式顶棚灯带
  const intFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.22, 0.06, 2.98)), intFloorMat);
  intFloor.position.set(0, 0.03, 0.22);
  const intBackWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(8.20, 2.94)), intWallMat);
  intBackWall.position.set(0, 1.50, -1.22);
  const intCeiling = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.22, 0.06, 2.98)), intCeilingMat);
  intCeiling.position.set(0, 2.93, 0.22);
  storeInteriorGroup.add(intFloor, intBackWall, intCeiling);

  const storeInteriorLights = [intCeilingLedMat, coolerGlowMat];
  [-0.72, 0.18, 1.02].forEach((lz) => {
    [-2.45, 0.0, 2.45].forEach((lx) => {
      const stripHousing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.04, 0.14)), shelfFrameMat);
      stripHousing.position.set(lx, 2.885, lz);
      const stripLed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.62, 0.018, 0.09)), intCeilingLedMat);
      stripLed.position.set(lx, 2.862, lz);
      storeInteriorGroup.add(stripHousing, stripLed);
    });
  });

  // 真实 3D 立体货架集群（前排货架 z = +0.76 + 中排货架 z = -0.14 + 后排冷藏饮品便当柜 z = -0.96，共 3 层纵深！）
  const shelvesGroup = new THREE.Group();
  shelvesGroup.name = 'prologue_24h_store_shelves';
  storeInteriorGroup.add(shelvesGroup);

  const bottlePlacements = [];
  const boxPlacements = [];
  const bentoPlacements = [];
  const storeRng = mulberry32(8831);

  function addGondolaShelf({ cx, cz, w, h, d, tiers = 4, kind = 'mixed' }) {
    const sg = new THREE.Group();
    sg.position.set(cx, 0.06, cz);
    // 货架底座踢脚、背板与两侧深灰钢立柱
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.14, d)), shelfFrameMat);
    plinth.position.y = 0.07;
    const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.04, h - 0.08, 0.03)), shelfFrameMat);
    backBoard.position.set(0, h * 0.5, -d * 0.42);
    [-w * 0.48, 0, w * 0.48].forEach((ux) => {
      const upright = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, h, d * 0.88)), shelfFrameMat);
      upright.position.set(ux, h * 0.5, 0);
      sg.add(upright);
    });
    const topCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.02, 0.04, d + 0.02)), shelfFrameMat);
    topCap.position.y = h;
    sg.add(plinth, backBoard, topCap);

    // 多层搁板与前缘价签条 + 3D 瓶罐/盒装/便当商品点位采集
    for (let t = 0; t < tiers; t++) {
      const ty = 0.22 + t * ((h - 0.38) / Math.max(1, tiers - 1));
      const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.04, 0.028, d)), shelfDeckMat);
      deck.position.set(0, ty, 0);
      const priceRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.04, 0.026, 0.015)), t % 2 === 0 ? shelfFrameMat : counterWoodMat);
      priceRail.position.set(0, ty - 0.004, d * 0.505);
      sg.add(deck, priceRail);

      // 在每层搁板前排摆放立体商品轮廓（面向街道 +Z 清晰可读）
      const itemY = 0.06 + ty + 0.014;
      const startX = cx - w * 0.42;
      const endX = cx + w * 0.42;
      for (let ix = startX; ix <= endX; ix += 0.165) {
        const iz = cz + d * 0.16 + (storeRng() - 0.5) * 0.08;
        if (kind === 'cooler' || (kind === 'mixed' && t >= 2)) {
          bottlePlacements.push({
            x: ix + (storeRng() - 0.5) * 0.025,
            y: itemY,
            z: iz,
            h: 0.16 + storeRng() * 0.09,
            r: 0.032 + storeRng() * 0.014,
            cIdx: Math.floor(storeRng() * 7),
          });
        } else if (kind === 'bento' || (kind === 'mixed' && t === 0)) {
          bentoPlacements.push({
            x: ix + (storeRng() - 0.5) * 0.02,
            y: itemY,
            z: iz,
            w: 0.125 + storeRng() * 0.035,
            h: 0.055 + storeRng() * 0.035,
            d: 0.14 + storeRng() * 0.04,
            cIdx: Math.floor(storeRng() * 5),
          });
        } else {
          boxPlacements.push({
            x: ix + (storeRng() - 0.5) * 0.025,
            y: itemY,
            z: iz,
            w: 0.095 + storeRng() * 0.048,
            h: 0.14 + storeRng() * 0.11,
            d: 0.085 + storeRng() * 0.055,
            cIdx: Math.floor(storeRng() * 7),
          });
        }
      }
    }
    shelvesGroup.add(sg);
  }

  // Row 1（前排近窗低矮陈列架 z = +0.86，左窗与右窗对称布景，中间留空让自动门视线直穿店内纵深！）
  addGondolaShelf({ cx: -2.56, cz: 0.86, w: 2.30, h: 1.38, d: 0.44, tiers: 3, kind: 'mixed' });
  addGondolaShelf({ cx: 2.56, cz: 0.86, w: 2.30, h: 1.38, d: 0.44, tiers: 3, kind: 'bento' });

  // Row 2（中排纵深主货架 z = -0.08，左右双高货架 + 中央收银台与热气关东煮保温柜）
  addGondolaShelf({ cx: -2.52, cz: -0.08, w: 2.42, h: 1.82, d: 0.46, tiers: 4, kind: 'mixed' });
  addGondolaShelf({ cx: 2.52, cz: -0.08, w: 2.42, h: 1.82, d: 0.46, tiers: 4, kind: 'mixed' });

  // 中央后侧木纹收银吧台 + POS 机 + 关东煮暖光保温槽（透过中间自动门玻璃清晰呈现日系便利店烟火气）
  const counterGrp = new THREE.Group();
  counterGrp.position.set(0.0, 0.06, -0.32);
  const counterBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.92, 0.56)), counterWoodMat);
  counterBase.position.y = 0.46;
  const counterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.05, 0.62)), shelfDeckMat);
  counterTop.position.y = 0.945;
  const posBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.028, 0.18)), shelfFrameMat);
  posBase.position.set(-0.46, 0.984, 0.02);
  const posStand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.17, 0.042)), shelfFrameMat);
  posStand.position.set(-0.46, 1.075, 0.015);
  const posMonitor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.24, 0.05)), shelfFrameMat);
  posMonitor.position.set(-0.46, 1.16, 0.04);
  posMonitor.rotation.x = -0.15;
  const posScreen = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.26, 0.18)), coolerGlowMat);
  posScreen.position.set(-0.46, 1.16, 0.068);
  posScreen.rotation.x = -0.15;
  const odenBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.20, 0.36)), alumMat);
  odenBox.position.set(0.38, 1.07, 0.02);
  const odenBroth = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.50, 0.025, 0.30)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc28a42, emissive: 0x8f591a, emissiveIntensity: 0.28, roughness: 0.35 }))
  );
  odenBroth.position.set(0.38, 1.175, 0.02);
  counterGrp.add(counterBase, counterTop, posBase, posStand, posMonitor, posScreen, odenBox, odenBroth);
  shelvesGroup.add(counterGrp);

  // Row 3（后排整面冷藏饮品冷柜墙 z = -0.96，4 联深框冷柜 + 柔和冷蓝背灯 + 立体瓶罐阵列）
  [-2.85, -0.95, 0.95, 2.85].forEach((bx) => {
    const backGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.66, 2.18)), coolerGlowMat);
    backGlow.position.set(bx, 1.24, -1.16);
    shelvesGroup.add(backGlow);
    addGondolaShelf({ cx: bx, cz: -0.96, w: 1.72, h: 2.28, d: 0.36, tiers: 5, kind: 'cooler' });
  });

  // 用 3 组 InstancedMesh 批量渲染 3D 瓶罐 / 盒装零食 / 便当餐盒轮廓（高辨识度、低 Draw Call、零死白）
  const prodColorPal = [0xc2413b, 0x2563eb, 0xd97706, 0x15803d, 0xbe185d, 0x4f46e5, 0xd4b483];
  const bentoColorPal = [0x92400e, 0xb91c1c, 0x1e293b, 0xca8a04, 0x166534];
  const prodDummy = new THREE.Object3D();
  const prodCol = new THREE.Color();

  if (bottlePlacements.length > 0) {
    const bottleGeo = tracker.geo(new THREE.CylinderGeometry(0.76, 1.0, 1.0, 8));
    bottleGeo.translate(0, 0.5, 0);
    const bottleMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8dfe8,
      roughness: 0.34,
      metalness: 0.14,
      emissive: 0x262e3a,
      emissiveIntensity: 0.12,
    }));
    const bottleInst = new THREE.InstancedMesh(bottleGeo, bottleMat, bottlePlacements.length);
    bottlePlacements.forEach((p, idx) => {
      prodDummy.position.set(p.x, p.y, p.z);
      prodDummy.rotation.set(0, 0, 0);
      prodDummy.scale.set(p.r, p.h, p.r);
      prodDummy.updateMatrix();
      bottleInst.setMatrixAt(idx, prodDummy.matrix);
      prodCol.setHex(prodColorPal[p.cIdx % prodColorPal.length]);
      bottleInst.setColorAt(idx, prodCol);
    });
    bottleInst.instanceMatrix.needsUpdate = true;
    if (bottleInst.instanceColor) bottleInst.instanceColor.needsUpdate = true;
    shelvesGroup.add(bottleInst);
  }

  if (boxPlacements.length > 0) {
    const boxGeo = tracker.geo(new THREE.BoxGeometry(1.0, 1.0, 1.0));
    boxGeo.translate(0, 0.5, 0);
    const boxMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcd6cc,
      roughness: 0.62,
      metalness: 0.04,
      emissive: 0x28231c,
      emissiveIntensity: 0.12,
    }));
    const boxInst = new THREE.InstancedMesh(boxGeo, boxMat, boxPlacements.length);
    boxPlacements.forEach((p, idx) => {
      prodDummy.position.set(p.x, p.y, p.z);
      prodDummy.rotation.set(0, (idx % 3 - 1) * 0.06, 0);
      prodDummy.scale.set(p.w, p.h, p.d);
      prodDummy.updateMatrix();
      boxInst.setMatrixAt(idx, prodDummy.matrix);
      prodCol.setHex(prodColorPal[(p.cIdx + 2) % prodColorPal.length]);
      boxInst.setColorAt(idx, prodCol);
    });
    boxInst.instanceMatrix.needsUpdate = true;
    if (boxInst.instanceColor) boxInst.instanceColor.needsUpdate = true;
    shelvesGroup.add(boxInst);
  }

  if (bentoPlacements.length > 0) {
    const bentoGeo = tracker.geo(new THREE.BoxGeometry(1.0, 1.0, 1.0));
    bentoGeo.translate(0, 0.5, 0);
    const bentoMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xded6c8,
      roughness: 0.50,
      metalness: 0.06,
      emissive: 0x282018,
      emissiveIntensity: 0.14,
    }));
    const bentoInst = new THREE.InstancedMesh(bentoGeo, bentoMat, bentoPlacements.length);
    bentoPlacements.forEach((p, idx) => {
      prodDummy.position.set(p.x, p.y, p.z);
      prodDummy.rotation.set(0, (idx % 2 === 0 ? 0.04 : -0.04), 0);
      prodDummy.scale.set(p.w, p.h, p.d);
      prodDummy.updateMatrix();
      bentoInst.setMatrixAt(idx, prodDummy.matrix);
      prodCol.setHex(bentoColorPal[p.cIdx % bentoColorPal.length]);
      bentoInst.setColorAt(idx, prodCol);
    });
    bentoInst.instanceMatrix.needsUpdate = true;
    if (bentoInst.instanceColor) bentoInst.instanceColor.needsUpdate = true;
    shelvesGroup.add(bentoInst);
  }

  // 顶部发亮霓虹灯箱招牌 + 不锈钢金属包边框（压低自发光 <= 0.85 确保字迹锐利不泛白！）
  const storeSignMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: storeSignTex,
    emissiveMap: storeSignTex,
    emissive: 0xeaf4ff,
    emissiveIntensity: 0.64,
    roughness: 0.28,
    metalness: 0.06,
  }));
  const storeSignBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.08, 1.20, 0.30)), darkMetalMat);
  storeSignBox.position.set(0, 3.74, 1.64);
  const storeSignMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.95, 1.08, 0.34)), storeSignMat);
  storeSignMesh.position.set(0, 3.74, 1.68);
  storeGroup.add(storeSignBox, storeSignMesh);

  // 招牌上方细品红霓虹灯管
  const neonTubeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0xe11d48,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  }));
  const neonTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 8.7, 8)), neonTubeMat);
  neonTube.rotation.z = Math.PI * 0.5;
  neonTube.position.set(0, 4.36, 1.82);
  storeGroup.add(neonTube);

  // 3 扇半透微反光落地橱窗玻璃（左展示窗 / 中自动滑门 / 右展示窗，零 transmission，清晰透出真实 3D 立体货架纵深！）
  const storeWindowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xa6cbe2,
    roughness: 0.10,
    metalness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.20,
    depthWrite: false,
  }));
  const storeGlassDecalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: storeGlassOverlayTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  }));
  const storeWindow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(8.16, 2.86)), storeWindowMat);
  storeWindow.name = 'prologue_24h_store_window';
  storeWindow.position.set(0, 1.54, 1.715);
  const storeGlassDecal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(8.16, 2.86)), storeGlassDecalMat);
  storeGlassDecal.position.set(0, 1.54, 1.725);
  storeGroup.add(storeWindow, storeGlassDecal);

  // 立体铝合金 3 扇落地窗竖梃与标准净高 2.20m 自动玻璃滑门（精准对齐 1.65m 主角黄金门高比例，带门顶亮窗横梃、水平防撞条、不锈钢门槛与红外感应器！）
  [-4.06, -1.04, 1.04, 4.06].forEach((mx) => {
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 2.94, 0.10)), alumMat);
    mullion.position.set(mx, 1.54, 1.755);
    storeGroup.add(mullion);
  });
  // 左右大橱窗下缘防撞低横梃
  [-2.55, 2.55].forEach((wx) => {
    const winSillBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.96, 0.08, 0.10)), alumMat);
    winSillBar.position.set(wx, 0.12, 1.755);
    storeGroup.add(winSillBar);
  });
  // 中央双开自动玻璃门细中缝、净高 2.20m 门楣横梁、红外感应器、防滑不锈钢门槛板与水平安全磨砂横条
  const doorSeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.030, 2.20, 0.06)), darkMetalMat);
  doorSeam.position.set(0, 1.14, 1.748);
  const doorHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 0.13, 0.14)), darkMetalMat);
  doorHeader.position.set(0, 2.28, 1.77);
  const doorSensor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.055, 0.08)), darkMetalMat);
  doorSensor.position.set(0, 2.37, 1.84);
  const doorThreshold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.06, 0.018, 0.24)), alumMat);
  doorThreshold.position.set(0, 0.012, 1.76);
  const doorSafetyStripe = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.96, 0.055, 0.012)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.25, roughness: 0.35 }))
  );
  doorSafetyStripe.position.set(0, 1.12, 1.735);
  [-0.14, 0.14].forEach((hx) => {
    const handle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8)), alumMat);
    handle.position.set(hx, 1.06, 1.77);
    storeGroup.add(handle);
  });
  storeGroup.add(doorSeam, doorHeader, doorSensor, doorThreshold, doorSafetyStripe);

  // 便利店精雕玻璃金属悬挑雨棚 + 檐下钢结构悬臂托架与柔和照明灯条（完全锚固于 y <= 3.06 梁下，零斜杆切过 24H 招牌字！）
  const awningFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.06, 0.10, 1.08)), darkMetalMat);
  awningFrame.position.set(0, 3.02, 2.18);
  const awningGlass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.88, 0.036, 0.96)), glassCanopyMat);
  awningGlass.position.set(0, 3.07, 2.18);
  const awningLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.10, 0.12, 0.07)), alumMat);
  awningLip.position.set(0, 3.02, 2.71);
  const underCanopyLed = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.8, 0.025, 0.08)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dac2, emissive: 0xffe2b0, emissiveIntensity: 0.58, roughness: 0.3 }))
  );
  underCanopyLed.position.set(0, 2.955, 2.05);
  storeGroup.add(awningFrame, awningGlass, awningLip, underCanopyLed);

  // 4 组檐下三角悬臂支撑钢托架（严格位于雨棚下方 y = 2.68 ~ 2.98，绝不触碰上方 24H 灯箱）
  [-3.8, -1.3, 1.3, 3.8].forEach((rx) => {
    const wallMount = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.34, 0.05)), darkMetalMat);
    wallMount.position.set(rx, 2.83, 1.79);
    const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 6)), alumMat);
    strut.position.set(rx, 2.84, 2.10);
    strut.rotation.x = -1.16;
    storeGroup.add(wallMount, strut);
  });

  // 便利店上方 3 层写实商住楼体（每层独立 1×4 单层窗带贴图，杜绝 10 层贴图压扁进 1 层！）
  const upperTowerH = 7.6;
  const upperBaseY = 4.35;
  const upperCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.6, upperTowerH, 3.25)), concreteWallMat);
  upperCore.position.set(0, upperBaseY + upperTowerH * 0.5, -0.05);
  storeGroup.add(upperCore);

  // 3 层 3D 凹进玻璃窗格 + 窗间实体立柱 + 挑出腰线檐口
  const upperFloors = 3;
  const uFloorH = upperTowerH / upperFloors;
  const uBays = 4;
  const uBayW = 7.8 / uBays;
  for (let fl = 0; fl < upperFloors; fl++) {
    const fy = upperBaseY + fl * uFloorH;
    const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.05, 0.22, 3.68)), corniceStoneMat);
    ledge.position.set(0, fy + 0.06, 0.04);
    storeGroup.add(ledge);

    // 专属 1 行 × 4 跨单层幕墙玻璃材质（1:1 严格匹配每层高度与 4 跨立柱！）
    const singleFloorMat = getMatchedCurtainMat(1, uBays, fl % 2 === 0, 5101 + fl * 97);
    const winRibbon = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.72, uFloorH - 0.52)), singleFloorMat);
    winRibbon.position.set(0, fy + uFloorH * 0.52, 1.59);
    storeGroup.add(winRibbon);

    // 凸出窗间实体混凝土立柱与铝合金竖梃
    for (let b = 0; b <= uBays; b++) {
      const px = -3.9 + b * uBayW;
      const pilaster = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, uFloorH - 0.18, 0.34)), corniceStoneMat);
      pilaster.position.set(px, fy + uFloorH * 0.52, 1.66);
      storeGroup.add(pilaster);
      if (b < uBays) {
        const subMul = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, uFloorH - 0.48, 0.10)), mullionMat);
        subMul.position.set(px + uBayW * 0.5, fy + uFloorH * 0.52, 1.65);
        storeGroup.add(subMul);
      }
    }
    // 窗下金属栏杆与空调外机点缀
    const balcBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.76, 0.05, 0.06)), alumMat);
    balcBar.position.set(0, fy + 0.66, 1.78);
    storeGroup.add(balcBar);
    if (fl < 2) {
      const acBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.44, 0.26)), alumMat);
      acBox.position.set(fl === 0 ? -3.2 : 3.2, fy + 0.42, 1.76);
      storeGroup.add(acBox);
    }
  }

  // 便利店大厦顶部围合女儿墙 + 金属压顶 + 楼顶设备间与水箱
  const storeRoofY = upperBaseY + upperTowerH;
  const roofCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.18, 0.24, 3.74)), corniceStoneMat);
  roofCornice.position.set(0, storeRoofY + 0.12, 0.02);
  const parapetFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.92, 0.72, 0.26)), concreteWallMat);
  parapetFront.position.set(0, storeRoofY + 0.58, 1.62);
  const parapetCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.02, 0.08, 0.34)), alumMat);
  parapetCap.position.set(0, storeRoofY + 0.96, 1.62);
  const penthouse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.8, 1.75, 2.1)), concreteWallMat);
  penthouse.position.set(-1.8, storeRoofY + 1.05, -0.35);
  const penthouseCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.96, 0.12, 2.24)), corniceStoneMat);
  penthouseCap.position.set(-1.8, storeRoofY + 1.96, -0.35);
  const waterTank = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.68, 1.45, 14)), alumMat);
  waterTank.position.set(2.2, storeRoofY + 1.05, -0.25);
  const tankStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.62, 0.42, 8)), steelPoleMat);
  tankStand.position.set(2.2, storeRoofY + 0.28, -0.25);
  storeGroup.add(roofCornice, parapetFront, parapetCap, penthouse, penthouseCap, waterTank, tankStand);

  const storeGlowSprites = [];
  [-2.8, 0, 2.8].forEach((gx) => {
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: gx === 2.8 ? 0xf472b6 : 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(gx, 3.4, 2.0);
    sp.scale.set(3.8, 2.1, 1);
    storeGroup.add(sp);
    storeGlowSprites.push(spMat);
  });

  // 便利店旁 3A 精雕东京自动贩卖机（右移至 x = 16.46, z = -5.82 严离便利店右墙 15.87 零穿模！总高严格校准 1.85m 对标 1.65m 主角！）
  const vendingGroup = new THREE.Group();
  vendingGroup.name = 'prologue_tokyo_vending_machine';
  vendingGroup.position.set(16.46, 0.18, -5.82);
  const vendMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: vendingTex,
    emissiveMap: vendingTex,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.50,
    roughness: 0.24,
  }));
  const vendShellMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0xe2e8f0,
    roughness: 0.34,
    metalness: 0.48,
  }, {
    normalMap: resolvePbrNormal('iron', 1, 2),
    normalScale: 0.28,
  })));
  const vendGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 0.92,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  }));
  // 精准高度配比：底座 0.08m + 机身 1.71m (顶 1.79m) + 防雨顶檐 0.06m -> 总高严格 = 1.85m！
  const vendPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.08, 0.72)), darkMetalMat);
  vendPlinth.position.y = 0.04;
  const vendBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.00, 1.71, 0.68)), vendShellMat);
  vendBody.position.y = 0.935;
  const vendFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.88, 1.56)), vendMat);
  vendFront.position.set(0, 0.96, 0.343);
  const vendHood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.06, 0.80)), darkMetalMat);
  vendHood.position.set(0, 1.82, 0.05);
  [-0.47, 0.47].forEach((vx) => {
    const vTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.71, 0.065)), darkMetalMat);
    vTrim.position.set(vx, 0.935, 0.352);
    vendingGroup.add(vTrim);
  });
  // 立体深凹展示柜透明玻璃罩 + 3 排微型立体 3D 饮料罐阵列 + 选品按钮排
  const vendGlassPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.84, 0.78)), vendGlassMat);
  vendGlassPane.position.set(0, 1.32, 0.376);
  const canGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.095, 8));
  const canColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xea580c, 0x0284c7, 0xd97706];
  const btnGeo = tracker.geo(new THREE.BoxGeometry(0.048, 0.018, 0.016));
  const vendCanMats = canColors.map((hex) => tracker.mat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.30, metalness: 0.45 })));
  [1.56, 1.32, 1.08].forEach((rowY, ri) => {
    const shelfBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.016, 0.045)), alumMat);
    shelfBar.position.set(0, rowY - 0.058, 0.355);
    vendingGroup.add(shelfBar);
    for (let ci = 0; ci < 7; ci++) {
      const cx = -0.33 + ci * 0.11;
      const can = new THREE.Mesh(canGeo, vendCanMats[(ri * 3 + ci) % vendCanMats.length]);
      can.position.set(cx, rowY, 0.355);
      const btn = new THREE.Mesh(btnGeo, alumMat);
      btn.position.set(cx, rowY - 0.072, 0.362);
      vendingGroup.add(can, btn);
    }
  });
  // 冷热 LED 细条 + 投币口/纸币口/找零退币口 + 深凹取物挡板 + 底部散热百叶
  const vendWarmBar = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.32, 0.026, 0.024)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf43f5e }))
  );
  vendWarmBar.position.set(-0.20, 0.91, 0.358);
  const vendColdBar = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.32, 0.026, 0.024)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  vendColdBar.position.set(0.20, 0.91, 0.358);
  const coinPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.24, 0.032)), darkMetalMat);
  coinPanel.position.set(0.30, 0.72, 0.356);
  const billSlot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.018, 0.016)), alumMat);
  billSlot.position.set(0.30, 0.78, 0.372);
  const vendPickupFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.24, 0.05)), darkMetalMat);
  vendPickupFrame.position.set(-0.04, 0.38, 0.356);
  const vendPickupFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.18, 0.02)), alumMat);
  vendPickupFlap.position.set(-0.04, 0.38, 0.378);
  for (let lv = 0; lv < 3; lv++) {
    const vent = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.014, 0.018)), darkMetalMat);
    vent.position.set(0, 0.19 - lv * 0.032, 0.352);
    vendingGroup.add(vent);
  }
  // 旁侧饮料空瓶分类回收箱（x = +0.74 -> 世界 17.20, z = -5.77，严离电线杆 2 零穿模！）
  const binBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.78, 0.44)), concreteMat);
  binBody.position.set(0.74, 0.39, 0.05);
  const binTop = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.44, 0.13, 0.46)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42 }))
  );
  binTop.position.set(0.74, 0.84, 0.05);
  const binHole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.074, 0.074, 0.04, 14)), darkMetalMat);
  binHole.position.set(0.74, 0.905, 0.07);
  vendingGroup.add(
    vendPlinth, vendBody, vendFront, vendHood, vendGlassPane,
    vendWarmBar, vendColdBar, coinPanel, billSlot, vendPickupFrame, vendPickupFlap,
    binBody, binTop, binHole
  );
  cityGroup.add(vendingGroup);

  // 便利店门口不锈钢立式雨伞架 + 稳妥插放的透明乙烯雨伞与深蓝折伞（彻底告别反重力悬空针尖！）
  const umbStandGroup = new THREE.Group();
  umbStandGroup.position.set(9.52, 0.18, -5.18);
  const standTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.05, 0.26)), darkMetalMat);
  standTray.position.y = 0.025;
  const standTopRingF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.025, 0.025)), alumMat);
  standTopRingF.position.set(0, 0.48, 0.115);
  const standTopRingB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.025, 0.025)), alumMat);
  standTopRingB.position.set(0, 0.48, -0.115);
  [-0.215, 0.215].forEach((sx) => {
    const sideRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.025, 0.025, 0.25)), alumMat);
    sideRail.position.set(sx, 0.48, 0);
    umbStandGroup.add(sideRail);
    [-0.115, 0.115].forEach((sz) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.46, 8)), alumMat);
      leg.position.set(sx, 0.25, sz);
      umbStandGroup.add(leg);
    });
  });
  const standDivider = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, 0.02, 0.23)), alumMat);
  standDivider.position.set(0, 0.48, 0);
  umbStandGroup.add(standTray, standTopRingF, standTopRingB, standDivider);

  // 插放在伞架左侧格内的透明便利店雨伞（伞尖稳稳落在接水盘内，柄身斜倚不锈钢框）
  const umbGroup = new THREE.Group();
  umbGroup.position.set(-0.10, 0.045, 0.01);
  umbGroup.rotation.set(0.05, 0.25, -0.09);
  const umbShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.86, 8)), alumMat);
  umbShaft.position.y = 0.43;
  const umbHandle = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.048, 0.013, 6, 12, Math.PI)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.36 }))
  );
  umbHandle.position.set(0.048, 0.86, 0);
  const umbCanopy = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.068, 0.62, 10, 1, true)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
    }))
  );
  umbCanopy.position.y = 0.38;
  umbCanopy.rotation.x = Math.PI;
  umbGroup.add(umbShaft, umbHandle, umbCanopy);

  // 右侧格内陪伴的深靛蓝长柄雨伞
  const umbGroupB = new THREE.Group();
  umbGroupB.position.set(0.11, 0.045, -0.01);
  umbGroupB.rotation.set(-0.04, -0.3, 0.08);
  const umbShaftB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.82, 8)), darkMetalMat);
  umbShaftB.position.y = 0.41;
  const umbHandleB = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.046, 0.013, 6, 12, Math.PI)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.5 }))
  );
  umbHandleB.position.set(0.046, 0.82, 0);
  const umbCanopyB = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.062, 0.58, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.65 }))
  );
  umbCanopyB.position.y = 0.36;
  umbCanopyB.rotation.x = Math.PI;
  umbGroupB.add(umbShaftB, umbHandleB, umbCanopyB);

  umbStandGroup.add(umbGroup, umbGroupB);
  cityGroup.add(umbStandGroup);

  // 精雕现代日本红色双投口邮筒（标准日本邮政 13 号尺幅：总高精准校准 1.38m，含铸铁螺栓底盘、圆角倒棱箱体与侧取集框）
  const postboxGroup = new THREE.Group();
  postboxGroup.name = 'prologue_red_postbox';
  postboxGroup.position.set(3.25, 0.18, -4.85);
  const postRedMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.22,
    metalness: 0.26,
    clearcoat: 0.90,
  }));
  const pbPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.185, 0.06, 16)), steelPoleMat);
  pbPlinth.position.y = 0.03;
  const pbCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.145, 0.06, 14)), darkMetalMat);
  pbCollar.position.y = 0.085;
  const pbLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.098, 0.118, 0.48, 16)), darkMetalMat);
  pbLeg.position.y = 0.30;
  const pbBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.68, 0.42)), postRedMat);
  pbBox.position.y = 0.88;
  // 侧面金属取集时刻表装饰框与箱门锁孔
  const pbSideFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.24, 0.18)), alumMat);
  pbSideFrame.position.set(0.244, 0.86, 0.02);
  const pbLock = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 10)), alumMat);
  pbLock.rotation.x = Math.PI * 0.5;
  pbLock.position.set(0.18, 0.68, 0.214);
  // 圆拱一体防雨顶帽（总顶高 1.22 + 0.15 = 1.37m ~ 1.38m，精确写实比例！）
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-0.27, 0);
  hoodShape.lineTo(0.27, 0);
  hoodShape.quadraticCurveTo(0.26, 0.13, 0, 0.15);
  hoodShape.quadraticCurveTo(-0.26, 0.13, -0.27, 0);
  const pbHoodGeo = tracker.geo(new THREE.ExtrudeGeometry(hoodShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  pbHoodGeo.translate(0, 0, -0.24);
  const pbCap = new THREE.Mesh(pbHoodGeo, postRedMat);
  pbCap.position.set(0, 1.21, 0.02);
  // 双联防雨不锈钢投信口（左：普通信件 / 右：速达大型）
  [-0.12, 0.12].forEach((sx) => {
    const slotRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.052, 0.03)), darkMetalMat);
    slotRecess.position.set(sx, 1.12, 0.214);
    const slotLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.022, 0.06)), alumMat);
    slotLip.position.set(sx, 1.152, 0.232);
    slotLip.rotation.x = 0.32;
    postboxGroup.add(slotRecess, slotLip);
  });
  // 正面清晰纹徽贴图（零文字）
  const pbFrontBadge = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.42, 0.44)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: postboxFrontTex, roughness: 0.32, metalness: 0.12 }))
  );
  pbFrontBadge.position.set(0, 0.82, 0.213);
  postboxGroup.add(pbPlinth, pbCollar, pbLeg, pbBox, pbSideFrame, pbLock, pbCap, pbFrontBadge);
  cityGroup.add(postboxGroup);

  // 精雕东京人行道白色防撞护栏（高分段圆润烤漆管 + 法兰螺栓底盘 + 两端 90° 弯管顺滑接地闭环）
  const whiteRailMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.26,
    metalness: 0.32,
    clearcoat: 0.82,
  }));
  const railReflectMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  const railPostGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.66, 14));
  const railMidPostGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.76, 14));
  const railFootGeo = tracker.geo(new THREE.CylinderGeometry(0.074, 0.084, 0.048, 12));
  const railBandGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.075, 14));
  const railSpindleGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 10));
  const railElbowGeo = tracker.geo(new THREE.TorusGeometry(0.10, 0.030, 10, 16, Math.PI * 0.5));

  function addGuardRail(startX, count) {
    const segStep = 1.38;
    const endX = startX + (count - 1) * segStep;
    for (let i = 0; i < count; i++) {
      const gx = startX + i * segStep;
      const isEnd = i === 0 || i === count - 1;
      const foot = new THREE.Mesh(railFootGeo, steelPoleMat);
      foot.position.set(gx, 0.204, -3.56);
      const postH = isEnd ? 0.66 : 0.76;
      const post = new THREE.Mesh(isEnd ? railPostGeo : railMidPostGeo, whiteRailMat);
      post.position.set(gx, 0.18 + postH * 0.5, -3.56);
      const refBand = new THREE.Mesh(railBandGeo, railReflectMat);
      refBand.position.set(gx, 0.76, -3.56);
      cityGroup.add(foot, post, refBand);

      if (i < count - 1) {
        // 顶部横管（首尾各内缩 0.10m 与两端下弯肘管严丝合缝闭环）
        const segStart = i === 0 ? gx + 0.10 : gx;
        const segEnd = i === count - 2 ? gx + segStep - 0.10 : gx + segStep;
        const topLen = segEnd - segStart;
        const topBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, topLen, 12)), whiteRailMat);
        topBar.rotation.z = Math.PI * 0.5;
        topBar.position.set((segStart + segEnd) * 0.5, 0.94, -3.56);
        const lowBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, segStep, 12)), whiteRailMat);
        lowBar.rotation.z = Math.PI * 0.5;
        lowBar.position.set(gx + segStep * 0.5, 0.50, -3.56);
        cityGroup.add(topBar, lowBar);

        for (let s = 1; s <= 4; s++) {
          const sp = new THREE.Mesh(railSpindleGeo, whiteRailMat);
          sp.position.set(gx + (s / 5) * segStep, 0.72, -3.56);
          cityGroup.add(sp);
        }
      }
    }
    // 两端 90° 圆弧肘管：从顶横管 (y=0.94) 顺滑折向下精准接进左右端柱顶口 (y=0.84) 形成完美闭合护栏！
    const leftElbow = new THREE.Mesh(railElbowGeo, whiteRailMat);
    leftElbow.position.set(startX + 0.10, 0.84, -3.56);
    leftElbow.rotation.z = Math.PI * 0.5;
    const rightElbow = new THREE.Mesh(railElbowGeo, whiteRailMat);
    rightElbow.position.set(endX - 0.10, 0.84, -3.56);
    cityGroup.add(leftElbow, rightElbow);
  }
  addGuardRail(2.1, 3);
  addGuardRail(13.8, 4);

  // 「青槐通」雨夜人行道花岗岩树池行道国槐树（方案 A + 一体成形 5 瓣星形板根张口 + inPlanter: true 防穿石边 + 暖栗树皮 + 3×2 弧壳 + 双层球面法线 + IGN 掠射消隐）
  // 精准避让 24H 便利店门面、盲道、自动贩卖机、props 街角花坛与星霜堂书房墙体/招牌，经 3D AABB 验算 100% 零穿模零遮挡！
  const streetLocustSpecs = [
    {
      name: 'prologue_street_locust_east',
      x: 21.75,
      y: 0.18,
      z: -5.50,
      seed: 6109,
      height: 5.75,
      trunkRadius: 0.26,
      spreadScale: 0.72,
      outerSize: 1.42,
      rimWidth: 0.14,
      planterInnerRadius: 0.54,
      grateHoleRadius: 0.47,
      shellCount: 136,
      maxLocalZ: 1.90,
      padConfig: null,
    },
    {
      name: 'prologue_street_locust_corner',
      x: 24.85,
      y: 0.18,
      z: -7.35,
      seed: 6277,
      height: 6.05,
      trunkRadius: 0.27,
      spreadScale: 0.72,
      outerSize: 1.42,
      rimWidth: 0.14,
      planterInnerRadius: 0.54,
      grateHoleRadius: 0.47,
      shellCount: 140,
      maxLocalZ: 2.05,
      // 衔接东段人行道 (x <= 22.7, z >= -6.58) 的街角透水砖延展地台（左缘严卡 x = 22.70 与人行道端面无缝零共面重叠，100% 零穿墙零悬空）
      padConfig: { w: 3.20, d: 3.60, ox: -0.55, oz: 0.75 },
    },
  ];
  streetLocustSpecs.forEach((sp) => {
    const sg = new THREE.Group();
    sg.name = sp.name;
    sg.position.set(sp.x, sp.y, sp.z);
    if (sp.padConfig) {
      const pad = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(sp.padConfig.w, 0.18, sp.padConfig.d)),
        concreteMat
      );
      pad.position.set(sp.padConfig.ox, -0.09, sp.padConfig.oz);
      pad.receiveShadow = true;
      sg.add(pad);
    }
    const planter = buildGraniteTreePlanter({
      outerSize: sp.outerSize,
      rimWidth: sp.rimWidth,
      rimHeight: 0.15,
      withGrate: true,
      grateHoleRadius: sp.grateHoleRadius,
      warmStone: false,
    });
    sg.add(planter);
    if (typeof H.createContactShadowDecal === 'function') {
      const sh = H.createContactShadowDecal(tracker, {
        w: sp.outerSize + 0.42,
        d: sp.outerSize + 0.42,
        opacity: 0.42,
        y: 0.008,
        color: 0x060b14,
        shape: 'rect',
      });
      sg.add(sh);
    }
    const streetTree = buildPlanALocustTree({
      seed: sp.seed,
      height: sp.height,
      trunkRadius: sp.trunkRadius,
      spreadScale: sp.spreadScale,
      inPlanter: true,
      planterInnerRadius: sp.planterInnerRadius,
      isStreet: true,
      gustMask: 0.28,
      shellCount: sp.shellCount,
      withBlossoms: false,
      extraEastLimb: false,
      maxLocalZ: sp.maxLocalZ,
    });
    // 树干根盘坐落于树池培土顶面 y = 0.11，根底深埋 -0.12m 严密锁在培土与护树格栅开口内
    streetTree.group.position.y = 0.11;
    sg.add(streetTree.group);
    cityGroup.add(sg);
  });

  // 现代东京混凝土电线杆（右杆调至 x = 17.52, z = -5.12 严避回收箱与花坛零穿模！）+ 爬梯踏钉 + 变压器套管 + 4 根高弧垂天际电线
  const utilPolePositions = [[1.25, -4.65], [17.52, -5.12]];
  const streetLampHalos = [];
  const insulatorMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.1 }));
  const stepBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.16, 6));
  stepBoltGeo.rotateZ(Math.PI * 0.5);
  utilPolePositions.forEach(([ux, uz], idx) => {
    const up = new THREE.Group();
    up.position.set(ux, 0.18, uz);
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.17, 7.95, 14)), rawConcreteMat);
    shaft.position.y = 3.975;
    const poleBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.165, 0.172, 0.42, 14)), railReflectMat);
    poleBand.position.y = 1.45;
    // 东京电线杆标志性交错镀锌脚踏爬钉
    for (let st = 0; st < 8; st++) {
      const bolt = new THREE.Mesh(stepBoltGeo, steelPoleMat);
      bolt.position.set(st % 2 === 0 ? -0.17 : 0.17, 2.4 + st * 0.45, 0);
      up.add(bolt);
    }
    const cross1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.085, 0.085)), steelPoleMat);
    cross1.position.y = 7.35;
    const cross2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.075, 0.075)), steelPoleMat);
    cross2.position.y = 6.78;
    // 横担斜撑铁角架
    for (const sgn of [-1, 1]) {
      const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.52, 0.03)), steelPoleMat);
      brace.position.set(sgn * 0.34, 7.12, 0);
      brace.rotation.z = sgn * 0.65;
      up.add(brace);
    }
    // 上下横担瓷瓶绝缘子
    [-0.72, -0.34, 0.34, 0.72].forEach((ix) => {
      const ins = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.042, 0.13, 10)), insulatorMat);
      ins.position.set(ix, 7.46, 0);
      up.add(ins);
    });
    [-0.54, 0.54].forEach((ix) => {
      const ins2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 0.12, 10)), insulatorMat);
      ins2.position.set(ix, 6.88, 0);
      up.add(ins2);
    });
    const transSide = idx === 0 ? -0.30 : 0.30;
    const transformer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 14)), steelPoleMat);
    transformer.position.set(transSide, 5.45, 0);
    const transCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 14)), darkMetalMat);
    transCap.position.set(transSide, 5.84, 0);
    // 变压器双高压瓷套管
    [-0.08, 0.08].forEach((bz) => {
      const bush = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.026, 0.16, 8)), insulatorMat);
      bush.position.set(transSide, 5.95, bz);
      up.add(bush);
    });

    // 优雅流线弯管灯臂 + 现代铝合金 LED 路灯壳 + 暖橙发光面与灯晕
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 4.95, 0.08),
      new THREE.Vector3(0, 5.48, 0.42),
      new THREE.Vector3(0, 5.72, 1.02),
      new THREE.Vector3(0, 5.66, 1.38),
    ]);
    const lArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.032, 10, false)), alumMat);
    const lShell = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.09, 0.56)), alumMat);
    lShell.position.set(0, 5.68, 1.44);
    const lHead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.28, 0.04, 0.44)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf5e5c2, emissive: 0xffc66e, emissiveIntensity: 0.82 }))
    );
    lHead.position.set(0, 5.62, 1.44);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffcc78,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const lHalo = new THREE.Sprite(haloMat);
    lHalo.position.set(0, 5.56, 1.44);
    lHalo.scale.set(2.9, 2.9, 1);
    streetLampHalos.push(haloMat);

    up.add(shaft, poleBand, cross1, cross2, transformer, transCap, lArm, lShell, lHead, lHalo);
    cityGroup.add(up);
  });

  // 跨越雨夜天际线的 4 根分层自然弧垂东京架空电线（锚点严格对齐两杆瓷瓶中心，最低点 y >= 6.46m 远高于红绿灯桁架，零穿模！）
  const wireMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x111827 }));
  const wireAnchorSpecs = [
    { wy: 7.46 + 0.18, xOff: 0.72, sag: 0.52, r: 0.015 },
    { wy: 7.46 + 0.18, xOff: 0.34, sag: 0.42, r: 0.013 },
    { wy: 6.88 + 0.18, xOff: 0.54, sag: 0.58, r: 0.016 },
    { wy: 6.88 + 0.18, xOff: -0.54, sag: 0.48, r: 0.012 },
  ];
  wireAnchorSpecs.forEach(({ wy, xOff, sag, r }) => {
    const p0 = new THREE.Vector3(1.25 + xOff, wy, -4.65);
    const p2 = new THREE.Vector3(17.52 - Math.abs(xOff) * 0.9, wy, -5.12);
    const mid = new THREE.Vector3((p0.x + p2.x) * 0.5, wy - sag, (p0.z + p2.z) * 0.5);
    const curve = new THREE.CatmullRomCurve3([p0, mid, p2]);
    const wire = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 24, r, 5, false)), wireMat);
    cityGroup.add(wire);
  });

  // 高精度东京临街大厦与天际线大厦群生成器（彻底告别光秃方盒！含 3D 凹进玻璃幕墙框格、楼层腰线檐口、一楼商铺雨棚与发光橱窗、楼顶女儿墙与设备间）
  const skylineGroup = new THREE.Group();
  cityGroup.add(skylineGroup);
  const towerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: skylineWindowTex,
    emissiveMap: skylineWindowTex,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.72,
    roughness: 0.42,
    metalness: 0.35,
  }));
  const beaconMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xff2a4b }));
  const beacons = [];

  function buildTokyoBuilding({
    x, z, w, h, d,
    floors = 5,
    bays = 4,
    warmStone = false,
    useCurtainA = true,
    shopTex = null,
    shopSignTex = null,
    awningHex = 0x1d4ed8,
    hasAntenna = false,
    hasWaterTank = true,
    seed = 4117,
  }) {
    const bg = new THREE.Group();
    bg.position.set(x, -0.25, z);
    const wallM = warmStone ? concreteWarmMat : concreteWallMat;
    // 幕墙玻璃纹理严格按本栋大楼 floors × bays 1:1 匹配生成！
    const glassM = getMatchedCurtainMat(floors, bays, useCurtainA, seed);
    const groundH = shopTex ? 3.92 : 2.6;
    const upperH = Math.max(2.6, h - groundH);

    // 1. 建筑核心结构柱体
    const coreMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), wallM);
    coreMesh.position.y = h * 0.5;
    bg.add(coreMesh);

    const frontZ = d * 0.5;

    // 2. 一楼商铺：下方精绘温暖内景大橱窗 + 中段斜倾织物雨棚（下置铁艺托架）+ 雨棚上方独立发光门头招牌（100% 完整可读零裁切！）
    if (shopTex) {
      const sWinMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: shopTex,
        emissiveMap: shopTex,
        emissive: 0xfff5e0,
        emissiveIntensity: 0.62,
        roughness: 0.16,
        metalness: 0.14,
      }));
      shopWindowMats.push(sWinMat);

      // 一楼玻璃橱窗位于雨棚下方 y ∈ [0.22, 2.74]
      const shopFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w - 0.54, 2.52)), sWinMat);
      shopFace.position.set(0, 1.48, frontZ + 0.03);
      bg.add(shopFace);

      // 一楼立面门柱框与窗台基座
      [-w * 0.5 + 0.18, w * 0.5 - 0.18].forEach((px) => {
        const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, groundH, 0.34)), corniceStoneMat);
        pier.position.set(px, groundH * 0.5, frontZ + 0.12);
        bg.add(pier);
      });
      const sillBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.36, 0.24, 0.22)), corniceStoneMat);
      sillBase.position.set(0, 0.12, frontZ + 0.08);
      bg.add(sillBase);

      // 斜倾商铺雨棚（安装于 y = 2.86，完全位于上方招牌之下，绝不裁切文字！）
      const awningMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: awningHex,
        roughness: 0.62,
        metalness: 0.12,
      }));
      const canopy = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.24, 0.09, 0.92)), awningMat);
      canopy.position.set(0, 2.84, frontZ + 0.46);
      canopy.rotation.x = 0.22;
      const valence = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.24, 0.18, 0.045)), awningMat);
      valence.position.set(0, 2.66, frontZ + 0.90);
      bg.add(canopy, valence);
      // 檐下极简铁艺支撑托臂（商铺门头零招牌灯箱，保留洁净雨棚与暖光橱窗）
      [-w * 0.36, w * 0.36].forEach((sx) => {
        const bracket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.68, 6)), darkMetalMat);
        bracket.position.set(sx, 2.64, frontZ + 0.36);
        bracket.rotation.x = -1.10;
        bg.add(bracket);
      });
    }

    // 3. 中高层 3D 凹进玻璃幕墙框格 + 凸出实体立柱 + 楼层腰线檐口
    const flH = upperH / Math.max(1, floors);
    const innerW = w - 0.56;
    const bayW = innerW / Math.max(1, bays);

    // 整幅内凹玻璃幕墙底面（rows × cols 1:1 严格对齐 floors × bays！）
    const curtainBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(innerW, upperH - 0.14)), glassM);
    curtainBack.position.set(0, groundH + upperH * 0.5, frontZ + 0.02);
    bg.add(curtainBack);

    // 侧面玻璃窗带，保证斜视角依然立体有层次
    const sideWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(d - 0.55, upperH - 0.35)), towerMat);
    sideWin.rotation.y = -Math.PI * 0.5;
    sideWin.position.set(-w * 0.5 - 0.02, groundH + upperH * 0.5, 0);
    bg.add(sideWin);

    // 垂直立柱（混凝土主柱 + 铝合金幕墙竖梃）
    const mainPilGeo = tracker.geo(new THREE.BoxGeometry(0.32, upperH + 0.1, 0.30));
    const subMulGeo = tracker.geo(new THREE.BoxGeometry(0.085, upperH, 0.18));
    for (let b = 0; b <= bays; b++) {
      const px = -innerW * 0.5 + b * bayW;
      const isEdge = b === 0 || b === bays;
      const pil = new THREE.Mesh(isEdge ? mainPilGeo : subMulGeo, isEdge ? corniceStoneMat : mullionMat);
      pil.position.set(px, groundH + upperH * 0.5, frontZ + (isEdge ? 0.14 : 0.10));
      bg.add(pil);
    }

    // 水平层间梁与向外挑出的楼层腰线檐口
    const spandrelGeo = tracker.geo(new THREE.BoxGeometry(w + 0.12, 0.26, 0.28));
    const beltCorniceGeo = tracker.geo(new THREE.BoxGeometry(w + 0.34, 0.22, d + 0.34));
    for (let fl = 0; fl <= floors; fl++) {
      const fy = groundH + fl * flH;
      const isBelt = fl === 0 || fl === floors || fl % 2 === 0;
      if (isBelt) {
        const belt = new THREE.Mesh(beltCorniceGeo, corniceStoneMat);
        belt.position.set(0, fy, 0.04);
        bg.add(belt);
      } else {
        const sp = new THREE.Mesh(spandrelGeo, mullionMat);
        sp.position.set(0, fy, frontZ + 0.14);
        bg.add(sp);
      }
    }

    // 4. 楼顶四面实体女儿墙 + 金属压顶 + 电梯设备间/通风百叶 + 蓄水塔/冷却风机 + 航空障碍红灯
    const roofY = h;
    const paraH = 0.85;
    const paraF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.06, paraH, 0.26)), wallM);
    paraF.position.set(0, roofY + paraH * 0.5, frontZ - 0.08);
    const paraB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.06, paraH, 0.26)), wallM);
    paraB.position.set(0, roofY + paraH * 0.5, -frontZ + 0.08);
    const paraCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.18, 0.09, 0.34)), alumMat);
    paraCap.position.set(0, roofY + paraH + 0.04, frontZ - 0.08);
    bg.add(paraF, paraB, paraCap);

    // 楼顶机房设备间
    const phW = Math.min(w * 0.48, 2.5);
    const phH = 1.65 + (floors % 3) * 0.35;
    const phD = Math.min(d * 0.54, 2.2);
    const ph = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(phW, phH, phD)), wallM);
    ph.position.set(-w * 0.16, roofY + phH * 0.5, -0.15);
    const phRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(phW + 0.18, 0.12, phD + 0.18)), corniceStoneMat);
    phRoof.position.set(-w * 0.16, roofY + phH + 0.06, -0.15);
    const phVent = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(phW * 0.58, phH * 0.36, 0.08)), darkMetalMat);
    phVent.position.set(-w * 0.16, roofY + phH * 0.56, -0.15 + phD * 0.5 + 0.02);
    bg.add(ph, phRoof, phVent);

    if (hasWaterTank) {
      const tank = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.56, 1.35, 12)), alumMat);
      tank.position.set(w * 0.22, roofY + 0.92, -0.1);
      const tLegs = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.45, 0.52, 0.38, 8)), steelPoleMat);
      tLegs.position.set(w * 0.22, roofY + 0.22, -0.1);
      bg.add(tank, tLegs);
    } else {
      const chiller = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.35, 0.85, 0.92)), alumMat);
      chiller.position.set(w * 0.20, roofY + 0.55, -0.05);
      bg.add(chiller);
    }

    if (hasAntenna) {
      const mastH = 2.4;
      const ant = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.065, mastH, 6)), darkMetalMat);
      ant.position.set(-w * 0.16, roofY + phH + mastH * 0.5, -0.15);
      const redDot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 8, 8)), beaconMat);
      redDot.position.set(-w * 0.16, roofY + phH + mastH + 0.08, -0.15);
      bg.add(ant, redDot);
      beacons.push(redDot);
    }

    skylineGroup.add(bg);
    return bg;
  }

  // 临街中景商业大厦 + 远景东京天际线高层群（零侵入左翼教室，洁净玻璃幕墙与暖光橱窗，零文字招牌）
  const towerSpecs = [
    { x: 3.1,  z: -12.6, w: 4.4, h: 12.6, d: 3.6, floors: 4, bays: 3, warmStone: true,  useCurtainA: true,  shopTex: cafeShopTex, shopSignTex: null, awningHex: 0x7c2d12, hasAntenna: false, hasWaterTank: true,  seed: 4117 },
    { x: 19.8, z: -10.4, w: 4.8, h: 15.6, d: 3.8, floors: 5, bays: 4, warmStone: false, useCurtainA: false, shopTex: bookShopTex, shopSignTex: null, awningHex: 0x1e3a8a, hasAntenna: true,  hasWaterTank: false, seed: 4231 },
    { x: 6.8,  z: -17.8, w: 4.8, h: 17.4, d: 4.0, floors: 6, bays: 4, warmStone: false, useCurtainA: true,  shopTex: null,        shopSignTex: null, awningHex: 0x1d4ed8, hasAntenna: true,  hasWaterTank: true,  seed: 4397 },
    { x: 12.2, z: -20.6, w: 5.6, h: 21.2, d: 4.4, floors: 7, bays: 5, warmStone: false, useCurtainA: false, shopTex: null,        shopSignTex: null, awningHex: 0x1d4ed8, hasAntenna: true,  hasWaterTank: false, seed: 4519 },
    { x: 17.6, z: -18.2, w: 4.4, h: 16.4, d: 3.8, floors: 5, bays: 4, warmStone: true,  useCurtainA: true,  shopTex: null,        shopSignTex: null, awningHex: 0x1d4ed8, hasAntenna: false, hasWaterTank: true,  seed: 4651 },
    { x: 24.4, z: -17.2, w: 5.0, h: 18.6, d: 4.2, floors: 6, bays: 4, warmStone: false, useCurtainA: false, shopTex: null,        shopSignTex: null, awningHex: 0x1d4ed8, hasAntenna: true,  hasWaterTank: true,  seed: 4783 },
    { x: -0.4, z: -19.8, w: 3.6, h: 11.4, d: 3.4, floors: 4, bays: 3, warmStone: true,  useCurtainA: true,  shopTex: null,        shopSignTex: null, awningHex: 0x1d4ed8, hasAntenna: false, hasWaterTank: false, seed: 4919 },
  ];
  towerSpecs.forEach((ts) => buildTokyoBuilding(ts));

  // ---------- H. P0-1 外科重塑：多面体曲面精模现代日系轿车（立体收尖弧面引擎盖 + 雕塑前保险杠 + 金属进气格栅 + 独立投影大灯罩 + 雨刷 + 空气动力后视镜 + 弧面深色半透挡风玻璃与可见驾驶舱剪影 + 压暗 55%+ 暖金渐变双远光光束） ----------
  const carBaseX = 11.45;
  const carGroup = new THREE.Group();
  carGroup.name = 'prologue_sedan';
  carGroup.position.set(carBaseX, 0, -1.55);
  carGroup.rotation.y = 0.08;
  cityGroup.add(carGroup);

  // 沉稳写实的深夜雨湿钢蓝金属车漆（彻底告别亮塑料肥皂盒感）
  const carBodyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x2c4b72,
    emissive: 0x071120,
    emissiveIntensity: 0.08,
    roughness: 0.30,
    metalness: 0.66,
    clearcoat: 0.52,
    clearcoatRoughness: 0.24,
  }));
  // 弧面深色半透夹胶车窗玻璃（低高光、零死白反光板、透出深暗驾驶舱仪表台与座椅轮廓！）
  const carGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x0a1322,
    emissive: 0x03070f,
    emissiveIntensity: 0.04,
    roughness: 0.26,
    metalness: 0.14,
    clearcoat: 0.24,
    clearcoatRoughness: 0.36,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
  }));
  // 独立熏黑透明大灯外罩（零 transmission，清晰透出内部双透镜与日行灯导光条）
  const headlampLensMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }));
  const carTrimBlackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x111722,
    roughness: 0.48,
    metalness: 0.42,
  }));
  const carInteriorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x141a24,
    roughness: 0.88,
    metalness: 0.06,
  }));
  const chromeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcfdbe8, roughness: 0.22, metalness: 0.90 }));
  const alloyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbac6d4, roughness: 0.26, metalness: 0.86 }));
  const grilleDarkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.66, metalness: 0.32 }));
  const tireMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.88 }));

  // 辅助构造器：沿车长 X 多截面参数化曲面放样（Lofted Multi-Station Sculpted Shell，自动补全前后封口端盖杜绝低角透空！）
  function buildLoftedCarBody(stations, profileSteps = 12) {
    // 每个 station: { x, halfW, yBot, yWaist, yTop, topHalfW, crownY, sideBulge }
    const ringPts = profileSteps * 2; // 闭合环截面点数（从底中 -> 右侧 -> 顶中 -> 左侧 -> 底中）
    const stCount = stations.length;
    const stride = ringPts + 1;
    const totalVerts = stCount * stride + 2; // +2 分别为前端面中心点与后端面中心点
    const positions = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const indices = [];

    // 固定截面环采样模板（半侧由底部中心顺时针至顶部中心）
    function sampleStationPoint(st, sIdx) {
      const side = sIdx <= profileSteps ? 1 : -1;
      const k = side > 0 ? sIdx : (ringPts - sIdx);
      const u = k / profileSteps; // 0: 底中, 0.25: 下裙边角, 0.55: 腰线最宽点, 0.80: 引擎盖/顶棚肩线, 1.0: 顶中
      let y;
      let z;
      if (u <= 0.22) {
        const t = u / 0.22;
        y = THREE.MathUtils.lerp(st.yBot, st.yBot + 0.04, t * t);
        z = st.halfW * 0.84 * t;
      } else if (u <= 0.56) {
        const t = (u - 0.22) / 0.34;
        const bulge = Math.sin(t * Math.PI) * (st.sideBulge || 0.04);
        y = THREE.MathUtils.lerp(st.yBot + 0.04, st.yWaist, t);
        z = THREE.MathUtils.lerp(st.halfW * 0.84, st.halfW, Math.pow(t, 0.65)) + bulge;
      } else if (u <= 0.82) {
        const t = (u - 0.56) / 0.26;
        const smooth = t * t * (3 - 2 * t);
        y = THREE.MathUtils.lerp(st.yWaist, st.yTop, smooth);
        z = THREE.MathUtils.lerp(st.halfW, st.topHalfW, smooth);
      } else {
        const t = (u - 0.82) / 0.18;
        const arch = Math.cos((1.0 - t) * Math.PI * 0.5);
        y = st.yTop + (st.crownY || 0.045) * arch;
        z = THREE.MathUtils.lerp(st.topHalfW, 0.0, t);
      }
      return [st.x, y, side * z];
    }

    for (let i = 0; i < stCount; i++) {
      const st = stations[i];
      for (let j = 0; j <= ringPts; j++) {
        const [px, py, pz] = sampleStationPoint(st, j % ringPts);
        const vi = i * stride + j;
        positions[vi * 3] = px;
        positions[vi * 3 + 1] = py;
        positions[vi * 3 + 2] = pz;
        uvs[vi * 2] = i / Math.max(1, stCount - 1);
        uvs[vi * 2 + 1] = j / ringPts;
      }
    }

    for (let i = 0; i < stCount - 1; i++) {
      for (let j = 0; j < ringPts; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + j + 1;
        const d = i * stride + j + 1;
        indices.push(a, d, b, b, d, c);
      }
    }

    // 封闭前后端面（防止低角透视看到车体内部镂空）
    const frontCenterIdx = stCount * stride;
    const backCenterIdx = frontCenterIdx + 1;
    const st0 = stations[0];
    const stN = stations[stCount - 1];
    positions[frontCenterIdx * 3] = st0.x;
    positions[frontCenterIdx * 3 + 1] = (st0.yBot + st0.yTop) * 0.5;
    positions[frontCenterIdx * 3 + 2] = 0;
    uvs[frontCenterIdx * 2] = 0;
    uvs[frontCenterIdx * 2 + 1] = 0.5;

    positions[backCenterIdx * 3] = stN.x;
    positions[backCenterIdx * 3 + 1] = (stN.yBot + stN.yTop) * 0.5;
    positions[backCenterIdx * 3 + 2] = 0;
    uvs[backCenterIdx * 2] = 1;
    uvs[backCenterIdx * 2 + 1] = 0.5;

    const backBase = (stCount - 1) * stride;
    for (let j = 0; j < ringPts; j++) {
      indices.push(frontCenterIdx, j, j + 1);
      indices.push(backCenterIdx, backBase + j + 1, backBase + j);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 1. 曲面放样下车身 + 收尖弧面引擎盖 + 前后雕塑轮眉肩线（彻底告别平板挤压肥皂盒！）
  const lowerHullStations = [
    { x: -2.14, halfW: 0.56, yBot: 0.30, yWaist: 0.44, yTop: 0.50, topHalfW: 0.42, crownY: 0.015, sideBulge: 0.01 },
    { x: -2.06, halfW: 0.78, yBot: 0.25, yWaist: 0.56, yTop: 0.68, topHalfW: 0.62, crownY: 0.032, sideBulge: 0.03 },
    { x: -1.86, halfW: 0.90, yBot: 0.24, yWaist: 0.68, yTop: 0.78, topHalfW: 0.72, crownY: 0.048, sideBulge: 0.045 },
    { x: -1.42, halfW: 0.94, yBot: 0.24, yWaist: 0.76, yTop: 0.85, topHalfW: 0.76, crownY: 0.056, sideBulge: 0.05 },
    { x: -0.96, halfW: 0.95, yBot: 0.24, yWaist: 0.82, yTop: 0.90, topHalfW: 0.78, crownY: 0.058, sideBulge: 0.045 },
    { x: -0.52, halfW: 0.93, yBot: 0.23, yWaist: 0.85, yTop: 0.94, topHalfW: 0.77, crownY: 0.042, sideBulge: 0.035 },
    { x: 0.35,  halfW: 0.93, yBot: 0.23, yWaist: 0.87, yTop: 0.96, topHalfW: 0.77, crownY: 0.025, sideBulge: 0.03 },
    { x: 1.25,  halfW: 0.94, yBot: 0.24, yWaist: 0.89, yTop: 0.98, topHalfW: 0.78, crownY: 0.030, sideBulge: 0.04 },
    { x: 1.92,  halfW: 0.93, yBot: 0.25, yWaist: 0.88, yTop: 0.99, topHalfW: 0.76, crownY: 0.036, sideBulge: 0.04 },
    { x: 2.42,  halfW: 0.85, yBot: 0.28, yWaist: 0.80, yTop: 0.94, topHalfW: 0.68, crownY: 0.028, sideBulge: 0.025 },
    { x: 2.58,  halfW: 0.66, yBot: 0.34, yWaist: 0.66, yTop: 0.78, topHalfW: 0.52, crownY: 0.012, sideBulge: 0.01 },
  ];
  const lowerBodyMesh = new THREE.Mesh(buildLoftedCarBody(lowerHullStations, 12), carBodyMat);
  carGroup.add(lowerBodyMesh);

  // 引擎盖雕塑双折筋线（强化日系轿跑立体光影）
  [-0.36, 0.36].forEach((cz) => {
    const creaseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.98, 0.71, cz * 0.84),
      new THREE.Vector3(-1.42, 0.88, cz * 0.95),
      new THREE.Vector3(-0.62, 0.965, cz * 1.04),
    ]);
    const crease = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(creaseCurve, 10, 0.018, 6, false)), carBodyMat);
    carGroup.add(crease);
  });

  // 2. 独立雕塑前保险杠总成（环绕式前唇下扰流、双侧雾灯进气风道与中央梯形进气坝）
  const frontLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.055, 1.56)), carTrimBlackMat);
  frontLip.position.set(-2.06, 0.24, 0);
  const bumperCenter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 1.46)), carBodyMat);
  bumperCenter.position.set(-2.08, 0.44, 0);
  [-0.64, 0.64].forEach((fz) => {
    const cornerWrap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.15, 0.36, 10)), carBodyMat);
    cornerWrap.position.set(-1.96, 0.44, fz * 1.15);
    const fogIntake = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.14, 0.28)), grilleDarkMat);
    fogIntake.position.set(-2.04, 0.36, fz);
    fogIntake.rotation.y = fz > 0 ? -0.24 : 0.24;
    const fogFin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.018, 0.24)), chromeMat);
    fogFin.position.set(-2.09, 0.36, fz);
    fogFin.rotation.y = fz > 0 ? -0.24 : 0.24;
    carGroup.add(cornerWrap, fogIntake, fogFin);
  });
  carGroup.add(frontLip, bumperCenter);

  // 3. 弧形内收座舱顶棚框架 + 可见暗色驾驶舱内景（仪表台、方向盘、前排双座椅头枕与车内后视镜，令半透深色前挡极具立体真实感！）
  const cabinRoofStations = [
    { x: 0.12, halfW: 0.68, yBot: 1.38, yWaist: 1.41, yTop: 1.43, topHalfW: 0.56, crownY: 0.036, sideBulge: 0.01 },
    { x: 0.64, halfW: 0.70, yBot: 1.41, yWaist: 1.45, yTop: 1.47, topHalfW: 0.58, crownY: 0.042, sideBulge: 0.01 },
    { x: 1.14, halfW: 0.68, yBot: 1.38, yWaist: 1.42, yTop: 1.44, topHalfW: 0.56, crownY: 0.035, sideBulge: 0.01 },
  ];
  const roofShell = new THREE.Mesh(buildLoftedCarBody(cabinRoofStations, 10), carBodyMat);
  // 现代日系轿车车顶鲨鱼鳍天线 + 前挡顶沿密封胶条
  const sharkFin = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.036, 0.14, 4)), carBodyMat);
  sharkFin.scale.set(1.85, 0.58, 0.45);
  sharkFin.rotation.z = -0.35;
  sharkFin.position.set(1.00, 1.505, 0);
  const roofSealFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.025, 1.24)), carTrimBlackMat);
  roofSealFront.position.set(0.10, 1.43, 0);
  carGroup.add(roofShell, sharkFin, roofSealFront);

  // 驾驶舱暗色内景剪影（透过深色半透挡风玻璃依稀可见，绝不出现死白反光板）
  const dashTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.18, 1.24)), carInteriorMat);
  dashTop.position.set(-0.22, 1.00, 0);
  const steeringWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.020, 6, 14)), carTrimBlackMat);
  steeringWheel.rotation.y = Math.PI * 0.5;
  steeringWheel.rotation.z = 0.28;
  steeringWheel.position.set(0.02, 1.12, -0.34); // 日系右舵驾驶位
  const innerMirror = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.06, 0.18)), carTrimBlackMat);
  innerMirror.position.set(0.08, 1.33, 0);
  [-0.34, 0.34].forEach((sz) => {
    const seatBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.40, 0.38)), carInteriorMat);
    seatBack.position.set(0.46, 1.12, sz);
    seatBack.rotation.z = 0.16;
    const headrest = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.14, 0.20)), carInteriorMat);
    headrest.position.set(0.50, 1.35, sz);
    carGroup.add(seatBack, headrest);
  });
  carGroup.add(dashTop, steeringWheel, innerMirror);

  // 弧面弯曲前风挡与后风挡玻璃（沿 Z 车宽方向向外柔和拱曲 0.075m，消除平面镜死白反光！）
  function makeCurvedWindshieldGeo(widthZ, slopeLen, bowOut = 0.075) {
    const g = new THREE.PlaneGeometry(widthZ, slopeLen, 10, 4);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (widthZ * 0.5); // -1..1
      const v = p.getY(i) / (slopeLen * 0.5);
      p.setZ(i, (1.0 - u * u) * bowOut + (1.0 - v * v) * bowOut * 0.25);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return tracker.geo(g);
  }
  const frontGlass = new THREE.Mesh(makeCurvedWindshieldGeo(1.30, 0.80, 0.078), carGlassMat);
  frontGlass.rotation.y = -Math.PI * 0.5;
  const frontGlassPivot = new THREE.Group();
  frontGlassPivot.position.set(-0.22, 1.19, 0);
  frontGlassPivot.rotation.z = -0.88;
  frontGlassPivot.add(frontGlass);

  const rearGlass = new THREE.Mesh(makeCurvedWindshieldGeo(1.26, 0.82, 0.068), carGlassMat);
  rearGlass.rotation.y = Math.PI * 0.5;
  const rearGlassPivot = new THREE.Group();
  rearGlassPivot.position.set(1.48, 1.22, 0);
  rearGlassPivot.rotation.z = 0.96;
  rearGlassPivot.add(rearGlass);
  carGroup.add(frontGlassPivot, rearGlassPivot);

  // 左右立体 A / B / C 柱包框与深色侧窗玻璃 + 镀铬窗线 + 门把手
  [-0.68, 0.68].forEach((az) => {
    const aPillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.84, 0.072)), carBodyMat);
    aPillar.position.set(-0.20, 1.18, az);
    aPillar.rotation.z = -0.88;
    const cPillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.86, 0.078)), carBodyMat);
    cPillar.position.set(1.46, 1.20, az);
    cPillar.rotation.z = 0.96;
    carGroup.add(aPillar, cPillar);
  });

  const sideWinShape = new THREE.Shape();
  sideWinShape.moveTo(-0.36, 0.96);
  sideWinShape.lineTo(0.18, 1.39);
  sideWinShape.lineTo(1.06, 1.40);
  sideWinShape.lineTo(1.64, 0.98);
  sideWinShape.closePath();
  const sideWinGeo = tracker.geo(new THREE.ShapeGeometry(sideWinShape));
  [-0.71, 0.71].forEach((sz) => {
    const sWin = new THREE.Mesh(sideWinGeo, carGlassMat);
    sWin.position.z = sz;
    if (sz < 0) sWin.rotation.y = Math.PI;
    const bPillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.44, 0.036)), carTrimBlackMat);
    bPillar.position.set(0.60, 1.19, sz * 1.01);
    const beltChrome = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.022, 0.026)), chromeMat);
    beltChrome.position.set(0.64, 0.955, sz * 1.04);
    const skirtTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.045, 0.04)), carTrimBlackMat);
    skirtTrim.position.set(0.28, 0.23, sz > 0 ? 0.90 : -0.90);
    [0.24, 1.06].forEach((hx) => {
      const handle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.028, 0.032)), chromeMat);
      handle.position.set(hx, 0.84, sz > 0 ? 0.94 : -0.94);
      carGroup.add(handle);
    });
    carGroup.add(sWin, bPillar, beltChrome, skirtTrim);
  });

  // 前风挡双段式雨刷（支臂 + 刮水胶条精准贴合弧形前挡下缘）
  [-0.25, 0.25].forEach((wz) => {
    const wiperPivot = new THREE.Group();
    wiperPivot.position.set(-0.54, 0.96, wz);
    wiperPivot.rotation.set(0.08, 0.22, -0.34);
    const wiperArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.020, 0.018, 0.24)), carTrimBlackMat);
    const wiperBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.014, 0.42)), carTrimBlackMat);
    wiperBlade.position.set(0.02, 0.015, 0.16);
    wiperPivot.add(wiperArm, wiperBlade);
    carGroup.add(wiperPivot);
  });

  // 空气动力学双色后视镜（斜掠镜臂 + 流线外罩 + 暗面镜片 + 转向灯细条）
  [-1, 1].forEach((side) => {
    const mGrp = new THREE.Group();
    mGrp.position.set(-0.30, 0.97, side * 0.84);
    const stalk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.045, 0.12)), carTrimBlackMat);
    stalk.position.set(0, -0.02, side * 0.04);
    const shell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.092, 10, 8)), carBodyMat);
    shell.scale.set(1.32, 0.72, 1.38);
    shell.position.set(0.02, 0.025, side * 0.13);
    const mirrorFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.14, 0.085)), carGlassMat);
    mirrorFace.rotation.y = Math.PI * 0.5;
    mirrorFace.position.set(0.12, 0.025, side * 0.13);
    const signalStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.02, 0.016, 0.14)), chromeMat);
    signalStrip.position.set(-0.092, 0.025, side * 0.13);
    mGrp.add(stalk, shell, mirrorFace, signalStrip);
    carGroup.add(mGrp);
  });

  // 4. 立体六边形金属进气格栅（深黑蜂窝背板 + 镀铬六边外框 + 4 道金属水平饰条 + 立体徽标 + 白绿日系车牌）
  const grilleGroup = new THREE.Group();
  grilleGroup.position.set(-2.09, 0.57, 0);
  const grilleShape = new THREE.Shape();
  grilleShape.moveTo(-0.48, 0.12);
  grilleShape.lineTo(0.48, 0.12);
  grilleShape.lineTo(0.42, -0.11);
  grilleShape.lineTo(-0.42, -0.11);
  grilleShape.closePath();
  const grilleBackGeo = tracker.geo(new THREE.ExtrudeGeometry(grilleShape, { depth: 0.07, bevelEnabled: false }));
  grilleBackGeo.rotateY(-Math.PI * 0.5);
  const grilleBack = new THREE.Mesh(grilleBackGeo, grilleDarkMat);
  grilleBack.position.x = 0.05;
  grilleGroup.add(grilleBack);

  const grilleTopBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.028, 0.98)), chromeMat);
  grilleTopBar.position.set(-0.02, 0.125, 0);
  const grilleBotBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.024, 0.86)), chromeMat);
  grilleBotBar.position.set(-0.02, -0.115, 0);
  [-0.06, -0.005, 0.05, 0.092].forEach((gy, gi) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.013, 0.84 + gi * 0.03)), chromeMat);
    slat.position.set(-0.024, gy, 0);
    grilleGroup.add(slat);
  });
  const carEmblem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.054, 0.036, 16)), chromeMat);
  carEmblem.rotation.z = Math.PI * 0.5;
  carEmblem.position.set(-0.035, 0.025, 0);
  const lowerIntake = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.12, 1.02)), grilleDarkMat);
  lowerIntake.position.set(0.02, -0.24, 0);
  grilleGroup.add(grilleTopBar, grilleBotBar, carEmblem, lowerIntake);
  carGroup.add(grilleGroup);

  // 日本写实白底绿字号牌（品川 302 さ 51-28）
  const plateFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.185, 0.38)), chromeMat);
  plateFrame.position.set(-2.13, 0.36, 0);
  const licensePlate = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.36, 0.17)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: licensePlateTex, roughness: 0.38, metalness: 0.10 }))
  );
  licensePlate.rotation.y = -Math.PI * 0.5;
  licensePlate.position.set(-2.148, 0.36, 0);
  carGroup.add(plateFrame, licensePlate);

  // 车尾 LED 贯穿式尾灯 + 双边镀铬排气尾喉
  const tailMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  }));
  [-0.62, 0.62].forEach((tz) => {
    const tail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.12, 0.34)), tailMat);
    tail.position.set(2.58, 0.76, tz);
    const exhaust = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 0.12, 10)), chromeMat);
    exhaust.rotation.z = Math.PI * 0.5;
    exhaust.position.set(2.54, 0.28, tz * 0.78);
    carGroup.add(tail, exhaust);
  });
  const tailBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.032, 1.18)), tailMat);
  tailBar.position.set(2.58, 0.76, 0);
  carGroup.add(tailBar);

  // 5. 凹进深黑轮罩腔 + 弧形黑边轮眉 + 4 只倒角圆肩橡胶轮胎与五辐铝合金轮毂！
  [-1.00, 1.55].forEach((ax) => {
    const wellDrum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.395, 0.395, 1.66, 16)), grilleDarkMat);
    wellDrum.rotation.x = Math.PI * 0.5;
    wellDrum.position.set(ax, 0.36, 0);
    carGroup.add(wellDrum);
    [-0.935, 0.935].forEach((az) => {
      const archLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.415, 0.024, 6, 16, Math.PI)), carTrimBlackMat);
      archLip.position.set(ax, 0.36, az);
      carGroup.add(archLip);
    });
  });

  const tireTreadGeo = tracker.geo(new THREE.CylinderGeometry(0.355, 0.355, 0.21, 20));
  tireTreadGeo.rotateX(Math.PI * 0.5);
  const tireShoulderGeo = tracker.geo(new THREE.TorusGeometry(0.305, 0.052, 8, 20));
  const rimLipGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.020, 8, 20));
  const rimDishGeo = tracker.geo(new THREE.CylinderGeometry(0.215, 0.215, 0.12, 16));
  rimDishGeo.rotateX(Math.PI * 0.5);
  const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.40, 0.028));
  const hubGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.052, 0.18, 12));
  hubGeo.rotateX(Math.PI * 0.5);

  [[-1.00, 0.84], [-1.00, -0.84], [1.55, 0.84], [1.55, -0.84]].forEach(([wx, wz]) => {
    const wheelGrp = new THREE.Group();
    wheelGrp.position.set(wx, 0.36, wz);
    const tread = new THREE.Mesh(tireTreadGeo, tireMat);
    const shoulderOut = new THREE.Mesh(tireShoulderGeo, tireMat);
    shoulderOut.position.z = wz > 0 ? 0.075 : -0.075;
    const shoulderIn = new THREE.Mesh(tireShoulderGeo, tireMat);
    shoulderIn.position.z = wz > 0 ? -0.075 : 0.075;
    const dish = new THREE.Mesh(rimDishGeo, grilleDarkMat);
    const rimLip = new THREE.Mesh(rimLipGeo, alloyMat);
    rimLip.position.z = wz > 0 ? 0.105 : -0.105;
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    wheelGrp.add(tread, shoulderOut, shoulderIn, dish, rimLip, hub);
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Mesh(spokeGeo, alloyMat);
      sp.rotation.z = (s / 5) * Math.PI;
      sp.position.z = wz > 0 ? 0.095 : -0.095;
      wheelGrp.add(sp);
    }
    carGroup.add(wheelGrp);
  });

  // 6. P0-1 外科精修：独立灯罩大灯 + 压暗 55%+ 柔和暖白/淡金渐变体积光束（彻底告别烧白糊雾，斑马线后半段与路边书包清晰可读！）
  const headlightCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: 0xffe2a8,
    emissiveIntensity: 0.84,
    roughness: 0.18,
  }));
  const headlightDrlMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.72,
    roughness: 0.22,
  }));
  const headlightHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffebc2,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 外层柔和暖白/淡金渐变雨夜体积光锥（强度下调 ~60%，柔和衰减绝不洗白斑马线与路边书包！）
  const headlightBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uRainTime: { value: 0 },
      uRain: { value: 0.55 },
      uIntensity: { value: 1.0 },
      uFreeze: { value: 0.0 },
      uColor: { value: new THREE.Color(0xffe7b8) },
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
      uniform float uRainTime;
      uniform float uRain;
      uniform float uIntensity;
      uniform float uFreeze;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec3 V = normalize(vViewPos);
        float ndv = abs(dot(normalize(vNormalV), V));
        float fresnel = pow(ndv, 1.45);
        // 贴近灯芯柔和起光、向斑马线方向自然呈淡金衰减消散
        float distFade = pow(smoothstep(0.0, 0.90, vUv.y), 1.45) * smoothstep(1.0, 0.93, vUv.y);
        float rainScatter = 0.86 + 0.14 * sin(vUv.y * 26.0 + vUv.x * 20.0 - uRainTime * 9.5) * (0.35 + uRain * 0.65);
        float pulse = 0.97 + 0.03 * sin(uTime * 11.0);
        vec3 warmFar = vec3(0.86, 0.72, 0.48);
        vec3 freezeTint = vec3(0.56, 0.84, 0.98);
        vec3 baseCol = mix(warmFar, uColor, vUv.y);
        vec3 col = mix(baseCol, freezeTint, uFreeze * 0.72);
        float alpha = fresnel * distFade * rainScatter * pulse * (0.10 + uRain * 0.045 + uFreeze * 0.07) * uIntensity;
        gl_FragColor = vec4(col * (0.76 + uFreeze * 0.18), clamp(alpha, 0.0, 0.21));
      }
    `,
  }));

  // 内层细长暖金灯芯射线（压低至克制透明度，勾勒清晰双束光轴而不糊雾）
  const headlightCoreBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uRainTime: { value: 0 },
      uRain: { value: 0.55 },
      uIntensity: { value: 1.0 },
      uFreeze: { value: 0.0 },
      uColor: { value: new THREE.Color(0xfff1cf) },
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
      uniform float uRainTime;
      uniform float uRain;
      uniform float uIntensity;
      uniform float uFreeze;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec3 V = normalize(vViewPos);
        float fresnel = pow(abs(dot(normalize(vNormalV), V)), 1.65);
        float distFade = pow(smoothstep(0.0, 0.88, vUv.y), 1.40) * smoothstep(1.0, 0.94, vUv.y);
        float rainScatter = 0.88 + 0.12 * sin(vUv.y * 30.0 - uRainTime * 10.0) * (0.3 + uRain * 0.7);
        vec3 freezeTint = vec3(0.66, 0.90, 1.0);
        vec3 col = mix(uColor, freezeTint, uFreeze * 0.74);
        float alpha = fresnel * distFade * rainScatter * (0.11 + uRain * 0.045 + uFreeze * 0.07) * uIntensity;
        gl_FragColor = vec4(col * (0.82 + uFreeze * 0.16), clamp(alpha, 0.0, 0.23));
      }
    `,
  }));

  // 缩短收束双光锥（6.2m / 4.4m），微微向路面俯射，绝不冲刷斑马线后半段与路边书包！
  const beamConeGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.60, 6.2, 20, 1, true));
  beamConeGeo.translate(0, -3.1, 0);
  beamConeGeo.rotateZ(-Math.PI * 0.5);

  const beamCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.24, 4.4, 14, 1, true));
  beamCoreGeo.translate(0, -2.2, 0);
  beamCoreGeo.rotateZ(-Math.PI * 0.5);

  const headlightCones = [];
  const headlightHalos = [];
  [-0.64, 0.64].forEach((hz) => {
    const podGrp = new THREE.Group();
    podGrp.position.set(-1.99, 0.65, hz);
    podGrp.rotation.y = hz > 0 ? -0.22 : 0.22;

    const lampBezel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.17, 0.40)), grilleDarkMat);
    const reflectorBowl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.13, 0.34)), chromeMat);
    reflectorBowl.position.x = -0.02;
    const bulb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 0.05, 14)), headlightCoreMat);
    bulb.rotation.z = Math.PI * 0.5;
    bulb.position.set(-0.075, 0.0, hz > 0 ? 0.06 : -0.06);
    const innerLens = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.045, 12)), headlightCoreMat);
    innerLens.rotation.z = Math.PI * 0.5;
    innerLens.position.set(-0.075, -0.005, hz > 0 ? -0.06 : 0.06);
    const drlStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.035, 0.018, 0.35)), headlightDrlMat);
    drlStrip.position.set(-0.085, 0.068, 0);
    // 独立透明曲面灯罩（斜掠包覆大灯腔体）
    const lensCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.175, 0.41)), headlampLensMat);
    lensCover.position.set(-0.105, 0.005, 0);
    podGrp.add(lampBezel, reflectorBowl, bulb, innerLens, drlStrip, lensCover);
    carGroup.add(podGrp);

    const halo = new THREE.Sprite(headlightHaloMat);
    halo.position.set(-2.12, 0.65, hz);
    halo.scale.set(0.66, 0.54, 1);

    const cone = new THREE.Mesh(beamConeGeo, headlightBeamMat);
    cone.position.set(-2.08, 0.65, hz);
    cone.rotation.set(0, hz > 0 ? 0.020 : -0.020, -0.042);
    const coreCone = new THREE.Mesh(beamCoreGeo, headlightCoreBeamMat);
    coreCone.position.set(-2.08, 0.65, hz);
    coreCone.rotation.set(0, hz > 0 ? 0.020 : -0.020, -0.046);

    carGroup.add(halo, cone, coreCone);
    headlightCones.push(cone, coreCone);
    headlightHalos.push(halo);
  });

  // ---------- I0. 柔和锥形羽化雨丝系统（InstancedMesh 替代锯齿 1px LineSegments；x ∈ [0.8, 2.6] 平滑羽化并自动避让 24H 雨棚下干燥区！） ----------
  const RIGHT_RAIN_COUNT = 540;
  const rainStreakGeo = tracker.geo(new THREE.PlaneGeometry(0.026, 1.0));
  const rightRainMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0.44 },
      uColor: { value: new THREE.Color(0xcde6ff) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vec4 wp = modelMatrix * vec4(position, 1.0);
        #endif
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        // 纤柔水平羽化与水滴锥形拖尾渐变（底部雨滴头微亮，顶部丝尾柔和消隐）
        float horiz = exp(-pow((vUv.x - 0.5) * 4.4, 2.0));
        float vert = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
        // 沿时空断裂带 x ∈ [0.8, 2.6] 丝滑羽化淡入，绝无生硬垂直切割线！
        float xFeather = smoothstep(0.8, 2.6, vWorldPos.x);
        // 严格遮罩排除 24H 便利店玻璃雨棚下方的干燥区域（x ∈ [6.85, 15.95], z < -4.5, y < 3.1）
        float inCanopyX = smoothstep(6.75, 7.05, vWorldPos.x) * (1.0 - smoothstep(15.75, 16.05, vWorldPos.x));
        float inCanopyZ = 1.0 - smoothstep(-4.65, -4.35, vWorldPos.z);
        float inCanopyY = 1.0 - smoothstep(2.95, 3.22, vWorldPos.y);
        float dryMask = 1.0 - inCanopyX * inCanopyZ * inCanopyY;
        float alpha = horiz * vert * xFeather * dryMask * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const rightRainInst = new THREE.InstancedMesh(rainStreakGeo, rightRainMat, RIGHT_RAIN_COUNT);
  rightRainInst.frustumCulled = false;
  const rightRainData = [];
  const rainDummy = new THREE.Object3D();
  const rightRainRng = mulberry32(80412);
  for (let i = 0; i < RIGHT_RAIN_COUNT; i++) {
    rightRainData.push({
      x: 0.9 + rightRainRng() * 21.8,
      y: rightRainRng() * 14.5,
      z: -9.5 + rightRainRng() * 15.5,
      speed: 14.0 + rightRainRng() * 10.0,
      len: 0.72 + rightRainRng() * 0.52,
      width: 0.75 + rightRainRng() * 0.55,
    });
  }
  cityGroup.add(rightRainInst);

  // ---------- I. 时间冻结专属：220 颗悬浮定格雨珠系统 (InstancedMesh) ----------
  const FROZEN_DROP_COUNT = 220;
  const frozenDropGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 1));
  frozenDropGeo.scale(0.65, 1.45, 0.65);
  const frozenDropMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.82,
    roughness: 0.05,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.0,
  }));
  const frozenDropsInst = new THREE.InstancedMesh(frozenDropGeo, frozenDropMat, FROZEN_DROP_COUNT);
  const frozenDropData = [];
  const dropRng = mulberry32(9981);
  const dropDummy = new THREE.Object3D();
  for (let i = 0; i < FROZEN_DROP_COUNT; i++) {
    frozenDropData.push({
      x: 3.2 + dropRng() * 13.8,
      y: 0.35 + dropRng() * 4.6,
      z: -3.2 + dropRng() * 6.4,
      baseY: 0,
      vy: 0,
      scale: 0.55 + dropRng() * 1.15,
      phase: dropRng() * Math.PI * 2,
    });
    frozenDropData[i].baseY = frozenDropData[i].y;
  }
  group.add(frozenDropsInst);

  // 霓虹雨面互动水花粒子（微交互③触发时自斑马线中心迸溅）
  const SPLASH_COUNT = 42;
  const splashGeo = tracker.geo(new THREE.SphereGeometry(0.045, 6, 6));
  const splashMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const splashInst = new THREE.InstancedMesh(splashGeo, splashMat, SPLASH_COUNT);
  const splashData = [];
  const splashRng = mulberry32(6142);
  for (let i = 0; i < SPLASH_COUNT; i++) {
    const a = (i / SPLASH_COUNT) * Math.PI * 2 + splashRng() * 0.2;
    const spd = 1.2 + splashRng() * 2.4;
    splashData.push({
      x: 10.6, y: 0.08, z: 0.8,
      vx: Math.cos(a) * spd, vy: 1.8 + splashRng() * 2.4, vz: Math.sin(a) * spd,
      life: 0,
    });
  }
  group.add(splashInst);

  // =========================================================================
  // 三、阶段二（再精细化）：前景微景深点缀（不挡视线，强化 HD-2D 电影层次）
  // =========================================================================
  const fgGroup = new THREE.Group();
  group.add(fgGroup);

  // 左前角低矮霜晶碎棱
  const fgCrystal = H.createCrystalCluster(tracker, { scale: 0.62, color: 0x93c5fd, emissive: 0x0284c7 });
  fgCrystal.group.position.set(-16.2, 0, 4.35);
  fgCrystal.group.rotation.y = 0.8;
  fgGroup.add(fgCrystal.group);

  // P1-1 精修：加粗精化路缘黑黄防撞警示柱（重型铸铁螺栓法兰底座 + 加粗暗炭黑钢柱 + 双道高辨识黑黄反光环 + 圆弧顶帽）
  const bollardMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x161d28, roughness: 0.36, metalness: 0.78 }));
  const reflectorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeab308,
    emissive: 0xd99616,
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.24,
  }));
  [2.65, 14.85].forEach((bx) => {
    const bolGrp = new THREE.Group();
    bolGrp.position.set(bx, 0, 4.35);
    const baseFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.165, 0.065, 14)), steelPoleMat);
    baseFlange.position.y = 0.0325;
    for (let bi = 0; bi < 4; bi++) {
      const ba = (bi / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bolt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.028, 6)), chromeMat);
      bolt.position.set(Math.cos(ba) * 0.125, 0.072, Math.sin(ba) * 0.125);
      bolGrp.add(bolt);
    }
    const bol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.090, 0.86, 16)), bollardMat);
    bol.position.y = 0.49;
    const refRingHi = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.086, 0.11, 16)), reflectorMat);
    refRingHi.position.y = 0.74;
    const refRingLo = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.087, 0.088, 0.10, 16)), reflectorMat);
    refRingLo.position.y = 0.50;
    const grooveHi = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.008, 6, 16)), chromeMat);
    grooveHi.rotation.x = Math.PI * 0.5;
    grooveHi.position.y = 0.82;
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.082, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), bollardMat);
    cap.position.y = 0.91;
    bolGrp.add(baseFlange, bol, refRingHi, refRingLo, grooveHi, cap);
    fgGroup.add(bolGrp);
  });

  // 窗外东侧延伸枝叶已由主古槐（prologue_campus_main_locust）方案 A 真实弯曲分枝与 3×2 弧壳叶冠自然覆盖，彻底消除孤立断枝与粗糙二十面体球！

  // =========================================================================
  // 四、精选 5 盏动态主光源（性能丝滑，兼顾暖夕阳与冷霓虹戏剧对比，严控防过曝）
  // =========================================================================
  const sunsetClassroomLight = new THREE.PointLight(0xffa952, 3.1, 18, 1.5);
  sunsetClassroomLight.position.set(-6.8, 4.1, -1.6);

  const riftLight = new THREE.PointLight(0x38bdf8, 2.4, 12, 1.6);
  riftLight.position.set(-16.6, 2.3, 0.2);

  const signalLight = new THREE.PointLight(0x22c55e, 1.55, 15, 1.6);
  signalLight.position.set(9.1, 5.1, -2.4);

  const storeNeonLight = new THREE.PointLight(0x67e8f9, 0.98, 12, 1.8);
  storeNeonLight.position.set(11.4, 3.1, -4.4);

  const headlightPointLight = new THREE.PointLight(0xffe7bd, 0.72, 10.5, 2.0);
  headlightPointLight.position.set(8.8, 1.15, -1.52);

  group.add(sunsetClassroomLight, riftLight, signalLight, storeNeonLight, headlightPointLight);

  // =========================================================================
  // 五、阶段四（创意化）：传送门锚点 + 5 处微交互（含 2 项独一无二多阶段演出）
  // =========================================================================
  const portalPack = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      ice_palace_mind: {
        x: -16.8,
        z: 0.2,
        spawnX: -14.8,
        spawnZ: 0.65,
        radius: 2.05,
        color: 0x38bdf8,
      },
    },
    SCENE_META.walkBounds
  );
  // P0-2：默认 100% 隐藏全部地面裸露发光圆环（100% 保留传送门与 [E] 交互触发功能！）
  function hideFloorMarkerHard(mk) {
    if (!mk) return;
    if (mk.group) {
      mk.group.visible = false;
      mk.group.userData = Object.assign({}, mk.group.userData, { isFloorMarker: true });
    }
    if (mk.ring) {
      mk.ring.visible = false;
      if (mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
        mk.ring.material.uniforms.uOpacity.value = 0;
      }
    }
    if (mk.gem) mk.gem.visible = false;
  }
  for (const pm of portalPack.markers) hideFloorMarkerHard(pm);
  // 默认出生点落在夕阳教室与雨夜十字路口交界线正中，一眼尽览暖阳教室、斑马线、定格轿车与双远光光束！
  portalPack.spawns.default = [0.35, 0.95];

  // 交互状态机变量
  let trafficState = 0; // 0: 绿灯通行, 1: 黄灯警报, 2: 红灯·碰撞前一瞬时间静止
  let freezeFactor = 0.0;
  let freezeTarget = 0.0;
  let rainSimTime = 0.0;
  let clockAngle = 0.0;

  let locustGust = 0.0;
  let sunsetBoost = 0.0;
  let notebookStoryIdx = 0;

  let splashTimer = 0.0;
  let crosswalkStoryIdx = 0;
  let neonPulse = 0.0;

  let riftBurst = 0.0;
  let riftWaveProgress = -1.0;

  const notebookStories = [
    '翻开晒暖的白色笔记本：「五月的风总带着槐花的甜味。如果能一直这样趴在课桌上晒太阳、什么也不急着赶路就好了。」（窗外古槐沙沙摇落 110 枚翠绿与鎏金槐叶穿窗涌入教室！）',
    '夹在扉页的槐叶书签微微颤动：「放学后去街角 24 小时便利店买杯热可可吧……下辈子的愿望，大概只是想悠闲地活一次。」（夕阳丁达尔光束愈发明亮，满室槐叶翩跹翻飞）',
    '蓝钢笔墨痕旁画着一株小槐树：「在跌入冰蓝梦境之前，我最后记住的，是这间永远停在 17:28 的夕阳教室。」（温暖风声伴着纸页轻颤，鎏金槐叶掠过黑板缓缓飘落）',
  ];

  const crosswalkStories = [
    '驻足湿滑霓虹斑马线，细雨敲打伞面的沙沙声与远方城市车流的低鸣交织，脚下青红霓虹在积水中荡开层层涟漪。',
    '24 小时便利店的灯光暖白而安静，倒映在被细雨冲刷的斑马线上——这座不眠的现代都市，即将成为彼岸遥远的旧梦。',
  ];

  // 激活 110 枚槐叶雨脉冲发射
  function triggerLocustLeafShower() {
    locustGust = 1.0;
    sunsetBoost = 1.0;
    for (let i = 0; i < LOCUST_LEAF_COUNT; i++) {
      const d = locustLeafData[i];
      d.active = true;
      d.x = -8.5 + leafRng() * 7.2;
      d.y = 1.8 + leafRng() * 3.8;
      d.z = -5.1 + leafRng() * 0.9;
      d.vx = -0.55 - leafRng() * 1.45;
      d.vy = -0.18 - leafRng() * 0.62;
      d.vz = 1.15 + leafRng() * 1.85;
      d.life = 5.5 + leafRng() * 4.5;
    }
  }

  // 触发斑马线水花迸溅
  function triggerCrosswalkSplash(cx, cz) {
    splashTimer = 1.25;
    for (let i = 0; i < SPLASH_COUNT; i++) {
      const s = splashData[i];
      const a = (i / SPLASH_COUNT) * Math.PI * 2 + (splashRng() - 0.5) * 0.25;
      const spd = 1.1 + splashRng() * 2.5;
      s.x = cx;
      s.y = 0.08;
      s.z = cz;
      s.vx = Math.cos(a) * spd;
      s.vy = 1.6 + splashRng() * 2.4;
      s.vz = Math.sin(a) * spd;
      s.life = 1.0;
    }
  }

  // 所有微交互引导光环（P0-2：默认 100% 隐藏裸环 visible = false / uOpacity = 0，完整保留 [E] 交互触发半径与热区！）
  const interMarkers = [];
  function makeInteractable({ id, label, prompt, x, z, radius = 2.3, color = 0xfde68a, onInteract }) {
    const marker = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false, opacity: 0 });
    marker.group.position.set(x, 0, z);
    hideFloorMarkerHard(marker);
    group.add(marker.group);
    interMarkers.push(marker);
    return { id, label, prompt, x, z, radius, onInteract };
  }

  const interactables = [
    // 创意亮点①：红绿灯与时间冻结开关
    makeInteractable({
      id: 'traffic_signal_freeze',
      label: '红绿灯与时间冻结开关',
      prompt: '按 [E] 切换红绿灯与时间冻结状态',
      x: 6.2,
      z: -1.4,
      radius: 2.4,
      color: 0xf43f5e,
      onInteract(api) {
        trafficState = (trafficState + 1) % 3;
        if (trafficState === 1) {
          freezeTarget = 0.0;
          api.playSfx('bell');
          api.triggerAtmospherePulse({ color: 0xfacc15, intensity: 4.8, x: 9.0, y: 4.8, z: -1.5 });
          api.notify('【黄灯警报】黄灯高频急闪，远光灯体积光锥骤然拉长逼近，雨夜空气紧绷欲裂！（再按 [E] 触发碰撞前一瞬时间静止）', 4200);
        } else if (trafficState === 2) {
          freezeTarget = 1.0;
          // 激活 220 颗悬浮静止雨珠
          for (let i = 0; i < FROZEN_DROP_COUNT; i++) {
            frozenDropData[i].y = frozenDropData[i].baseY;
            frozenDropData[i].vy = 0;
          }
          api.playSfx('thunder');
          scheduleTimer(() => api.playSfx('crystal'), 180);
          api.triggerAtmospherePulse({ color: 0xe0f2fe, intensity: 9.5, x: 12.2, y: 2.5, z: 0.35 });
          api.notify('【红灯 · 碰撞前一瞬时间静止】红灯炽亮，白炽远光爆发出圣洁白蓝逆光，220颗雨珠定格半空，冰蓝霜冻护盾光纹在斑马线上悄然绽开！', 4800);
        } else {
          freezeTarget = 0.0;
          api.playSfx('chime');
          api.triggerAtmospherePulse({ color: 0x34d399, intensity: 3.6, x: 8.8, y: 4.8, z: -2.0 });
          api.notify('【绿灯通行】凝固的雨珠重新坠落溅响，交通绿灯平稳亮起，湿滑的十字路口恢复流动。', 3600);
        }
      },
    }),

    // 创意亮点②：夕阳教室课桌·飘落槐叶
    makeInteractable({
      id: 'classroom_desk_locust',
      label: '夕阳教室课桌·飘落槐叶',
      prompt: '按 [E] 轻触旧笔记本 · 唤起窗外槐叶雨',
      x: -9.6,
      z: 0.4,
      radius: 2.4,
      color: 0xffb969,
      onInteract(api) {
        triggerLocustLeafShower();
        api.playSfx('wind');
        scheduleTimer(() => api.playSfx('paper'), 160);
        api.triggerAtmospherePulse({ color: 0xffc470, intensity: 5.4, x: -7.8, y: 3.4, z: -1.6 });
        const line = notebookStories[notebookStoryIdx % notebookStories.length];
        notebookStoryIdx++;
        api.notify(line, 4600);
      },
    }),

    // 微交互③：霓虹雨夜斑马线·静听雨声
    makeInteractable({
      id: 'neon_crosswalk_rain',
      label: '霓虹雨夜斑马线·静听雨声',
      prompt: '按 [E] 驻足霓虹斑马线 · 静听细雨',
      x: 7.4,
      z: 1.0,
      radius: 2.35,
      color: 0x38bdf8,
      onInteract(api) {
        const rx = api.playerPos ? THREE.MathUtils.clamp(api.playerPos.x, 4.4, 9.6) : 7.4;
        const rz = api.playerPos ? THREE.MathUtils.clamp(api.playerPos.z, -2.2, 2.4) : 1.0;
        wetAsphaltMat.uniforms.uRipplePos.value.set(rx, rz);
        wetAsphaltMat.uniforms.uRippleTime.value = wetAsphaltMat.uniforms.uTime.value;
        neonPulse = 1.0;
        triggerCrosswalkSplash(rx, rz);
        api.playSfx('water');
        api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 4.0, x: rx, y: 1.4, z: rz });
        const text = crosswalkStories[crosswalkStoryIdx % crosswalkStories.length];
        crosswalkStoryIdx++;
        api.notify(text, 4200);
      },
    }),

    // 微交互④：冰晶时空裂隙·转生瞬间
    makeInteractable({
      id: 'spacetime_rift_reincarnation',
      label: '冰晶时空裂隙·转生瞬间',
      prompt: '按 [E] 触碰冰晶时空裂隙 · 重溯转生瞬间',
      x: -14.2,
      z: -1.2,
      radius: 2.3,
      color: 0x7dd3fc,
      onInteract(api) {
        riftBurst = 1.0;
        riftWaveProgress = 0.0;
        api.playSfx('magic');
        scheduleTimer(() => api.playSfx('crystal'), 220);
        api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 7.4, x: -16.4, y: 2.5, z: 0.1 });
        api.notify('环绕裂隙的碎镜高速旋转展开成星环，冰蓝星芒光波横扫教室与雨夜交界——「旧世界落幕，异世界公爵千金的新生，就此开启。」', 4800);
      },
    }),

    // 微交互⑤：24小时便利店霓虹橱窗
    makeInteractable({
      id: 'convenience_store_window',
      label: '24H霓虹便利店橱窗',
      prompt: '按 [E] 驻足 24H 便利店暖光橱窗',
      x: 14.4,
      z: -1.9,
      radius: 2.25,
      color: 0xf472b6,
      onInteract(api) {
        neonPulse = 1.1;
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xf472b6, intensity: 3.6, x: 12.6, y: 2.8, z: -4.2 });
        api.notify('便利店自动门仿佛响起熟悉的双音提示铃，橱窗内的关东煮热气与热饮贩卖机暖光，在微凉雨夜里散发着令人安心的烟火气。', 4200);
      },
    }),
  ];

  // =========================================================================
  // 六、动态主循环：全昼夜三时段、五天气模式、玩家感应与核心演出编排
  // =========================================================================
  const tmpSignalColor = new THREE.Color(0x22c55e);

  function update(dt, elapsed, env = {}) {
    const clampDt = Math.min(dt, 0.08);
    const rain = env.rainIntensity || 0;
    const wind = env.windStrength || 0.25;
    const fog = env.fogDensity || 0;
    const flash = env.lightningFlash || 0;
    const night = env.nightFactor || 0;
    const dusk = env.duskFactor || 0;
    const sun = env.sunFactor || 0;
    const px = env.playerX || 0;
    const pz = env.playerZ || 0;

    // 1. 时间冻结插值（红灯状态下骤然凝固时间！）
    const freezeRate = freezeTarget > freezeFactor ? 5.8 : 3.2;
    freezeFactor += (freezeTarget - freezeFactor) * (1 - Math.exp(-clampDt * freezeRate));
    const timeScale = Math.max(0.0, 1.0 - freezeFactor * 0.99);
    rainSimTime += clampDt * timeScale;

    // 1b. 更新双幕分裂天空穹顶（左暖阳晴朗 / 右霓虹雨夜）
    splitSkyMat.uniforms.uTime.value = elapsed;
    splitSkyMat.uniforms.uFlash.value = flash;
    splitSkyMat.uniforms.uNight.value = THREE.MathUtils.clamp(night + dusk * 0.35, 0, 1);
    splitSkyMat.uniforms.uDusk.value = dusk;

    // 1c. 更新右侧柔和羽化雨丝系统（x ∈ [0.8, 2.6] 丝滑羽化，自动跳过 24H 雨棚下干燥区！）
    const effectiveRightRain = Math.max(0.55, rain);
    rightRainInst.visible = effectiveRightRain > 0.02;
    if (rightRainInst.visible) {
      rightRainMat.uniforms.uOpacity.value = Math.min(0.64, effectiveRightRain * (0.46 + night * 0.18) * (1.0 - freezeFactor * 0.45));
      const slant = 0.18 + wind * 0.46;
      const tiltAngle = Math.atan2(slant * 0.30, 1.0);
      const rDt = clampDt * timeScale;
      const lenBoost = 0.85 + effectiveRightRain * 0.45;
      for (let i = 0; i < RIGHT_RAIN_COUNT; i++) {
        const rd = rightRainData[i];
        const dy = rd.speed * rDt;
        const dx = slant * dy * 0.30;
        rd.x -= dx;
        rd.y -= dy;
        if (rd.y < 0.05 || rd.x < 0.8) {
          rd.x = 0.95 + ((i * 0.6180339 + elapsed * 0.13) % 1) * 21.8;
          rd.y = 12.2 + ((i * 0.381966) % 1) * 3.8;
          rd.z = -9.2 + ((i * 0.754877) % 1) * 15.0;
        }
        rainDummy.position.set(rd.x, rd.y, rd.z);
        rainDummy.rotation.set(0, 0, -tiltAngle);
        rainDummy.scale.set(rd.width, rd.len * lenBoost, 1.0);
        rainDummy.updateMatrix();
        rightRainInst.setMatrixAt(i, rainDummy.matrix);
      }
      rightRainInst.instanceMatrix.needsUpdate = true;
    }

    // 2. 衰减交互脉冲量
    locustGust = Math.max(0, locustGust - clampDt * 0.36);
    sunsetBoost = Math.max(0, sunsetBoost - clampDt * 0.28);
    neonPulse = Math.max(0, neonPulse - clampDt * 0.55);
    riftBurst = Math.max(0, riftBurst - clampDt * 0.34);

    // 3. P0-2：保持全部地面裸露引导光环默认隐藏（visible = false, uOpacity = 0，完整保留传送门与 [E] 交互触发）
    for (const m of portalPack.markers) hideFloorMarkerHard(m);
    for (const m of interMarkers) hideFloorMarkerHard(m);

    // 4. 左半段：夕阳教室动态光照、窗景、克制体积丁达尔光束、窗帘与挂钟
    const classroomWarmth = 0.56 + dusk * 0.34 + sun * 0.22 + sunsetBoost * 0.36;
    sunsetWindowShaderMat.uniforms.uTime.value = elapsed;
    sunsetWindowShaderMat.uniforms.uWarmth.value = classroomWarmth;
    sunsetWindowShaderMat.uniforms.uBoost.value = sunsetBoost;
    sunsetWindowShaderMat.uniforms.uFlash.value = flash;

    const shaftOpacity = (0.08 + dusk * 0.06 + sun * 0.04 + sunsetBoost * 0.09 + fog * 0.03) * (1.0 - freezeFactor * 0.12);
    const shaftColor = sunsetBoost > 0.15 ? 0xf2b563 : (dusk > 0.35 ? 0xe59648 : (night > 0.5 ? 0xeaa65c : 0xf5c882));
    for (let i = 0; i < sunsetShafts.length; i++) {
      sunsetShafts[i].setState(shaftColor, shaftOpacity * (0.9 + 0.1 * Math.sin(elapsed * 1.1 + i)), elapsed);
    }
    floorSunPatchMat.opacity = Math.min(0.26, 0.12 + classroomWarmth * 0.09 + sunsetBoost * 0.10);
    sunsetClassroomLight.intensity = 2.4 + classroomWarmth * 1.25 + sunsetBoost * 1.4;
    tubeMat.emissiveIntensity = Math.min(0.82, 0.22 + night * 0.56);

    // 挂钟秒针走动（时间冻结时静止！）
    clockAngle -= clampDt * 0.65 * timeScale;
    secondHand.rotation.z = clockAngle;

    // 窗帘微风拂动 & 笔记本页轻颤
    const breeze = 0.08 + wind * 0.16 + locustGust * 0.38;
    curtains.forEach((cMesh, idx) => {
      cMesh.rotation.x = Math.sin(elapsed * (2.2 + locustGust * 3.5) + idx * 1.5) * breeze + locustGust * 0.18;
      cMesh.rotation.z = Math.cos(elapsed * 1.7 + idx) * breeze * 0.45;
    });
    if (heroNotebookPage) {
      heroNotebookPage.rotation.z = Math.abs(Math.sin(elapsed * 4.2)) * (0.04 + locustGust * 0.65);
    }

    // 教室金色浮尘粒子缓慢飘荡
    const dustArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const db = dustBase[i];
      const sw = 1.0 + locustGust * 2.2;
      dustArr[i * 3] = db.x + Math.sin(elapsed * 0.5 * db.spd + db.phase) * 0.45 * sw;
      dustArr[i * 3 + 1] = db.y + Math.cos(elapsed * 0.42 * db.spd + db.phase) * 0.32;
      dustArr[i * 3 + 2] = db.z + Math.sin(elapsed * 0.38 + db.phase) * 0.38;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = 0.52 + classroomWarmth * 0.22 + sunsetBoost * 0.22;

    // 5. 窗外古槐 & 青槐通行道国槐同步风弯/光影更新 + 110 枚翠绿鎏金槐叶雨更新
    //    树干与 3×2 弧壳树冠通过共享顶点风场 100% 同步柔弯，且随红灯时间冻结同步凝固（零叶冠脱节）
    locustTreeUniforms.uTime.value = rainSimTime;
    locustTreeUniforms.uWind.value = 0.24 + wind * 0.78;
    locustTreeUniforms.uGust.value = locustGust;
    locustTreeUniforms.uSunFactor.value = Math.max(0.32, sun);
    locustTreeUniforms.uDuskFactor.value = Math.max(0.28, dusk);
    locustTreeUniforms.uNightFactor.value = night;
    locustTreeUniforms.uFlash.value = flash;
    if (locustCanopy) {
      locustCanopy.rotation.set(0, 0, 0);
    }

    for (let i = 0; i < LOCUST_LEAF_COUNT; i++) {
      const d = locustLeafData[i];
      if (!d.active) {
        leafDummy.position.set(-999, -999, -999);
        leafDummy.scale.setScalar(0.001);
        leafDummy.updateMatrix();
        locustLeavesInst.setMatrixAt(i, leafDummy.matrix);
        continue;
      }
      const ldt = clampDt * (0.2 + 0.8 * timeScale);
      d.x += (d.vx * (0.65 + locustGust * 1.1) + Math.sin(elapsed * 2.3 + d.phase) * 0.42) * ldt;
      d.y += (d.vy + Math.cos(elapsed * 1.9 + d.phase) * 0.14) * ldt;
      d.z += (d.vz * (0.6 + locustGust * 0.85) + Math.cos(elapsed * 2.1 + d.phase) * 0.25) * ldt;
      d.rx += d.spin * ldt;
      d.ry += d.spin * 0.8 * ldt;
      d.rz += Math.sin(elapsed * 3.0 + d.phase) * ldt;
      d.life -= ldt;

      // 落地或飘远后：前 16 片持续循环作为常驻微风飘叶，其余在脉冲结束后温柔休眠
      if (d.y < 0.08 || d.z > 3.6 || d.x < -16.8 || d.life <= 0) {
        if (i < 16 || locustGust > 0.18) {
          d.x = -8.4 + ((i * 0.618) % 1) * 6.8;
          d.y = 2.6 + ((i * 0.381) % 1) * 2.8;
          d.z = -5.0 + ((i * 0.237) % 1) * 0.6;
          d.life = 5.0 + (i % 5);
        } else {
          d.active = false;
        }
      }
      leafDummy.position.set(d.x, d.y, d.z);
      leafDummy.rotation.set(d.rx, d.ry, d.rz);
      leafDummy.scale.setScalar(d.scale);
      leafDummy.updateMatrix();
      locustLeavesInst.setMatrixAt(i, leafDummy.matrix);
    }
    locustLeavesInst.instanceMatrix.needsUpdate = true;

    // 6. 左侧冰晶时空裂隙、16 片碎镜星环与星芒冲击波（严格防过曝：riftLight <= 4.5，脉冲自发光 <= 1.65）
    const riftProx = THREE.MathUtils.clamp(1.0 - Math.abs(px - (-16.2)) / 6.5, 0, 1);
    riftShaderMat.uniforms.uTime.value = elapsed;
    riftShaderMat.uniforms.uBurst.value = riftBurst;
    riftShaderMat.uniforms.uProximity.value = riftProx;
    riftLight.intensity = Math.min(4.5, 1.9 + riftProx * 0.85 + riftBurst * 1.45 + Math.sin(elapsed * 3.4) * 0.22);
    riftGlowSprite.material.opacity = Math.min(0.76, 0.44 + riftProx * 0.16 + riftBurst * 0.16);

    const shardExpand = 1.0 + riftBurst * 1.35 + riftProx * 0.18;
    const shardSpinBoost = 1.0 + riftBurst * 4.6 + riftProx * 0.65;
    for (let i = 0; i < mirrorShards.length; i++) {
      const s = mirrorShards[i];
      s.angle += clampDt * s.spd * shardSpinBoost;
      const r = s.baseR * shardExpand;
      // 爆发时全部碎镜收束为倾斜展开的璀璨星环
      const yFlat = THREE.MathUtils.lerp(s.baseY + Math.sin(elapsed * 1.8 + s.phase) * 0.24, Math.sin(s.angle) * 0.85, riftBurst);
      s.mesh.position.set(Math.cos(s.angle) * r, yFlat, Math.sin(s.angle) * (0.42 + riftBurst * 0.85));
      s.mesh.rotation.set(elapsed * 1.1 + s.phase, s.angle + elapsed * 0.9, s.phase);
    }
    mirrorShardMat.emissiveIntensity = Math.min(1.65, 0.52 + riftBurst * 0.88 + riftProx * 0.22);

    // 星芒冲击光波横扫推进
    if (riftWaveProgress >= 0.0) {
      riftShockwave.visible = true;
      riftWaveProgress += clampDt * 0.72;
      if (riftWaveProgress >= 1.0) {
        riftWaveProgress = -1.0;
        riftWaveMat.opacity = 0.0;
        riftShockwave.visible = false;
      } else {
        riftShockwave.position.x = THREE.MathUtils.lerp(-16.8, 7.5, riftWaveProgress);
        const sc = 1.0 + riftWaveProgress * 5.2;
        riftShockwave.scale.set(sc, sc, 1);
        riftWaveMat.opacity = (1.0 - riftWaveProgress) * 0.82;
      }
    }

    // 7. 中央异界时空裂缝微晶浮动 & 玩家经过感应
    const centerNear = THREE.MathUtils.clamp(1.0 - Math.abs(px - (-0.15)) / 3.8, 0, 1);
    veilShaderMat.uniforms.uTime.value = elapsed;
    veilShaderMat.uniforms.uPlayerNear.value = centerNear;
    seamStripMat.uniforms.uTime.value = elapsed;
    seamStripMat.uniforms.uPlayerNear.value = centerNear;

    for (let i = 0; i < floatingDebris.length; i++) {
      const d = floatingDebris[i];
      d.mesh.position.y = d.by + Math.sin(elapsed * 1.2 + d.phase) * d.amp + centerNear * 0.14;
      d.mesh.rotation.y += clampDt * 0.18 * (1 + centerNear * 0.9);
    }

    // 8. 右半段：交通信号灯状态机（绿灯 / 黄灯高频闪烁 / 红灯炽亮）
    const yellowBlink = Math.sin(elapsed * 18.0) > -0.15 ? 1.0 : 0.15;
    let sigPower = 1.0;
    if (trafficState === 0) {
      tmpSignalColor.setHex(0x22c55e);
      sigPower = 1.02;
      pedGreenMat.color.setHex(0x22c55e);
      pedRedMat.color.setHex(0x3b0b14);
      statusLedMat.color.setHex(0x22c55e);
    } else if (trafficState === 1) {
      tmpSignalColor.setHex(0xfacc15);
      sigPower = 0.45 + yellowBlink * 1.25;
      pedGreenMat.color.setHex(yellowBlink > 0.5 ? 0xfacc15 : 0x3a2c08);
      pedRedMat.color.setHex(0x3b0b14);
      statusLedMat.color.setHex(yellowBlink > 0.5 ? 0xfacc15 : 0x523b08);
    } else {
      tmpSignalColor.setHex(0xff2b4f);
      sigPower = 1.48 + Math.sin(elapsed * 6.0) * 0.16;
      pedGreenMat.color.setHex(0x093320);
      pedRedMat.color.setHex(0xff2b4f);
      statusLedMat.color.setHex(0xff2b4f);
    }

    // 更新三色信号灯头与光晕（配合径向 LED 点阵贴图，严控 emissiveIntensity <= 0.85 杜绝泛白失真！）
    const activeKey = trafficState === 0 ? 'green' : trafficState === 1 ? 'yellow' : 'red';
    Object.keys(signalLenses).forEach((k) => {
      const item = signalLenses[k];
      const on = k === activeKey;
      const mult = on ? (k === 'yellow' ? (0.30 + yellowBlink * 0.70) : 0.94) : 0.0;
      item.mat.color.setHex(on ? item.def.onHex : item.def.offHex);
      item.mat.emissiveIntensity = on ? Math.min(0.85, 0.85 * mult) : 0.06;
      item.haloMat.opacity = on ? Math.min(0.32, 0.26 * mult * (0.64 + night * 0.36 + fog * 0.20)) : 0.0;
      const hs = 1.26 + mult * 0.28;
      item.halo.scale.set(hs, hs, 1);
    });
    signalLight.color.copy(tmpSignalColor);
    signalLight.intensity = (1.12 + night * 0.84 + fog * 0.42) * sigPower;

    // 9. P0-1 严格防过曝：24H 便利店招牌 <= 0.85、室内顶棚灯带克制暖白（压暗 40%+），所有霓虹与商铺灯箱严格 <= 0.85！
    const neonGlowFactor = 0.34 + night * 0.52 + dusk * 0.28 + neonPulse * 0.40;
    const neonFlicker = 0.97 + 0.03 * Math.sin(elapsed * 23.0);
    storeSignMat.emissiveIntensity = Math.min(0.85, (0.48 + night * 0.25 + neonPulse * 0.14) * neonFlicker);
    intCeilingLedMat.emissiveIntensity = Math.min(0.62, 0.44 + night * 0.12 + neonPulse * 0.08);
    coolerGlowMat.emissiveIntensity = Math.min(0.42, 0.26 + night * 0.10 + neonPulse * 0.06);
    storeNeonLight.intensity = Math.min(1.45, (0.68 + night * 0.56 + neonPulse * 0.48) * neonFlicker);
    vendMat.emissiveIntensity = Math.min(0.76, 0.32 + night * 0.32 + neonPulse * 0.18);
    storeGlowSprites.forEach((sm, i) => {
      sm.opacity = Math.min(0.24, (0.06 + night * 0.08 + fog * 0.05 + neonPulse * 0.08) * (0.9 + 0.1 * Math.sin(elapsed * 4 + i)));
    });
    streetLampHalos.forEach((hm, i) => {
      hm.opacity = Math.min(0.36, (0.12 + dusk * 0.16 + night * 0.20 + fog * 0.10) * (0.94 + 0.06 * Math.sin(elapsed * 6 + i * 2)));
    });
    towerMat.emissiveIntensity = Math.min(0.80, 0.20 + dusk * 0.30 + night * 0.50 + flash * 0.32);
    for (let i = 0; i < curtainWallMats.length; i++) {
      curtainWallMats[i].emissiveIntensity = Math.min(0.76, 0.22 + dusk * 0.28 + night * 0.46 + flash * 0.28);
    }
    for (let i = 0; i < shopWindowMats.length; i++) {
      shopWindowMats[i].emissiveIntensity = Math.min(0.74, 0.32 + dusk * 0.20 + night * 0.26 + neonPulse * 0.14);
    }
    beacons.forEach((b, i) => {
      b.visible = Math.sin(elapsed * 2.6 + i * 1.3) > 0.1;
    });

    // 10. P0-1 外科精修：迎面精模轿车与压暗 55%+ 的柔和暖金渐变双远光光束（绝不洗白斑马线后半段与路边书包！）
    let beamLengthScale = 1.0;
    let beamIntensity = 0.62 + night * 0.16 + fog * 0.08;
    let carXOffset = 0.0;
    let carJitter = 0.0;

    if (trafficState === 0) {
      beamLengthScale = 0.96 + 0.025 * Math.sin(elapsed * 3.8);
      carXOffset = 0.22;
      carJitter = Math.sin(elapsed * 18.0) * 0.006;
    } else if (trafficState === 1) {
      beamLengthScale = 1.12 + yellowBlink * 0.08;
      beamIntensity *= 1.12 + yellowBlink * 0.12;
      carXOffset = -0.35;
      carJitter = Math.sin(elapsed * 34.0) * 0.022;
    } else {
      beamLengthScale = 1.18 + freezeFactor * 0.10;
      beamIntensity *= 1.20 + freezeFactor * 0.18;
      carXOffset = -0.62;
      carJitter = Math.sin(elapsed * 6.0) * 0.004;
    }

    carGroup.position.x += ((carBaseX + carXOffset) - carGroup.position.x) * (1 - Math.exp(-clampDt * 5.0));
    carGroup.position.y = Math.abs(carJitter);
    headlightPointLight.position.x = carGroup.position.x - 2.6;

    headlightBeamMat.uniforms.uTime.value = elapsed;
    headlightBeamMat.uniforms.uRainTime.value = rainSimTime;
    headlightBeamMat.uniforms.uRain.value = effectiveRightRain;
    headlightBeamMat.uniforms.uIntensity.value = beamIntensity;
    headlightBeamMat.uniforms.uFreeze.value = freezeFactor;

    headlightCoreBeamMat.uniforms.uTime.value = elapsed;
    headlightCoreBeamMat.uniforms.uRainTime.value = rainSimTime;
    headlightCoreBeamMat.uniforms.uRain.value = effectiveRightRain;
    headlightCoreBeamMat.uniforms.uIntensity.value = beamIntensity;
    headlightCoreBeamMat.uniforms.uFreeze.value = freezeFactor;

    headlightCones.forEach((cMesh) => {
      cMesh.scale.set(beamLengthScale, 1.0 + freezeFactor * 0.08, 1.0 + freezeFactor * 0.08);
    });
    headlightHalos.forEach((hSp) => {
      const hsW = 0.56 + beamIntensity * 0.12 + freezeFactor * 0.14;
      const hsH = 0.46 + beamIntensity * 0.10 + freezeFactor * 0.12;
      hSp.scale.set(hsW, hsH, 1);
    });
    headlightHaloMat.opacity = Math.min(0.28, 0.14 + beamIntensity * 0.06 + freezeFactor * 0.05);
    headlightHaloMat.color.setHex(freezeFactor > 0.35 ? 0xd2efff : 0xffe8be);
    headlightPointLight.color.setHex(freezeFactor > 0.35 ? 0xbae6fd : 0xffe7bd);
    headlightPointLight.intensity = (0.48 + night * 0.28) * beamIntensity;

    // 11. 更新湿滑沥青雨路 GLSL Uniforms
    wetAsphaltMat.uniforms.uTime.value = elapsed;
    wetAsphaltMat.uniforms.uRainTime.value = rainSimTime;
    wetAsphaltMat.uniforms.uRain.value = effectiveRightRain;
    wetAsphaltMat.uniforms.uNight.value = THREE.MathUtils.clamp(night + dusk * 0.45, 0, 1);
    wetAsphaltMat.uniforms.uFlash.value = flash;
    wetAsphaltMat.uniforms.uSignalColor.value.copy(tmpSignalColor);
    wetAsphaltMat.uniforms.uSignalPower.value = sigPower;
    wetAsphaltMat.uniforms.uHeadlightPower.value = beamIntensity;
    wetAsphaltMat.uniforms.uFreeze.value = freezeFactor;
    wetAsphaltMat.uniforms.uPlayerPos.value.set(px, pz);
    wetAsphaltMat.uniforms.uNeonPulse.value = neonPulse + neonGlowFactor * 0.12;

    // 12. 220 颗时间冻结悬浮雨珠演出（冻结时悬停闪烁，解冻时加速坠落消失！）
    frozenDropsInst.visible = freezeFactor > 0.02;
    if (frozenDropsInst.visible) {
      frozenDropMat.opacity = Math.min(0.92, freezeFactor * 1.05);
      for (let i = 0; i < FROZEN_DROP_COUNT; i++) {
        const d = frozenDropData[i];
        if (freezeTarget < 0.5) {
          d.vy -= 14.5 * clampDt;
          d.y = Math.max(-0.5, d.y + d.vy * clampDt);
        } else {
          // 零重力微悬停闪烁
          d.y = d.baseY + Math.sin(elapsed * 2.2 + d.phase) * 0.035;
        }
        dropDummy.position.set(d.x, d.y, d.z);
        dropDummy.rotation.set(0, elapsed * 0.5 + d.phase, 0.14);
        dropDummy.scale.setScalar(d.scale * (0.4 + 0.6 * freezeFactor));
        dropDummy.updateMatrix();
        frozenDropsInst.setMatrixAt(i, dropDummy.matrix);
      }
      frozenDropsInst.instanceMatrix.needsUpdate = true;
    }

    // 13. 霓虹斑马线水花迸溅更新（微交互③）
    if (splashTimer > 0) {
      splashTimer = Math.max(0, splashTimer - clampDt);
      splashInst.visible = true;
      splashMat.opacity = Math.min(0.9, splashTimer * 1.1);
      for (let i = 0; i < SPLASH_COUNT; i++) {
        const s = splashData[i];
        s.x += s.vx * clampDt;
        s.y += s.vy * clampDt;
        s.z += s.vz * clampDt;
        s.vy -= 8.8 * clampDt;
        if (s.y < 0.03) s.y = 0.03;
        dropDummy.position.set(s.x, s.y, s.z);
        dropDummy.rotation.set(0, 0, 0);
        dropDummy.scale.setScalar(0.5 + splashTimer * 0.9);
        dropDummy.updateMatrix();
        splashInst.setMatrixAt(i, dropDummy.matrix);
      }
      splashInst.instanceMatrix.needsUpdate = true;
    } else {
      splashInst.visible = false;
    }
  }

  return {
    group,
    portals: portalPack.portals,
    spawns: portalPack.spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      disposed = true;
      for (const id of timers) clearTimeout(id);
      timers.length = 0;
      if (group.parent) group.parent.remove(group);
      tracker.dispose();
    },
  };
}
