(function(global){
'use strict';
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

const SCENE_META = {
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

function buildScene(THREE, ctx) {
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

  // 工具函数：生成并自动登记 CanvasTexture（含 sRGB / 线性色彩空间适配）
  function makeCanvasTex(w, h, drawFn, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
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

  // 安全可选链读取 PBR 法线 / 粗糙度贴图（零空指针、兼容 texLib & worldTex）
  function resolvePbrNormal(fallbackKey, rx = 1, ry = 1, preferredTex = null) {
    const raw = preferredTex || worldTex?.normals?.[fallbackKey] || null;
    return raw ? cloneWorldTex(raw, rx, ry, { srgb: false }) : null;
  }

  function resolvePbrRough(fallbackKey, rx = 1, ry = 1, preferredTex = null) {
    const raw = preferredTex || worldTex?.roughness?.[fallbackKey] || null;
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

  // 1. 深绿教室粉笔黑板纹理（几何圆弧、课程表、放学后值日、窗外槐花涂鸦）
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

    // 左侧：几何圆弧与三角形定理板书
    c.strokeStyle = 'rgba(244, 248, 244, 0.86)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(195, 235, 96, 0, Math.PI * 2);
    c.stroke();

    c.beginPath();
    c.moveTo(99, 235);
    c.lineTo(291, 235);
    c.lineTo(240, 150);
    c.closePath();
    c.stroke();

    // 黄色辅助圆弧
    c.strokeStyle = 'rgba(253, 224, 130, 0.85)';
    c.lineWidth = 2.4;
    c.setLineDash([7, 6]);
    c.beginPath();
    c.moveTo(195, 235);
    c.lineTo(240, 150);
    c.stroke();
    c.setLineDash([]);

    c.fillStyle = 'rgba(244, 248, 244, 0.88)';
    c.font = 'bold 22px "Microsoft YaHei", sans-serif';
    c.fillText('A', 80, 240);
    c.fillText('B', 298, 240);
    c.fillText('C', 244, 140);
    c.fillText('O', 186, 260);
    c.font = '20px Georgia, serif';
    c.fillText('∠ACB = 90°', 118, 372);
    c.fillStyle = 'rgba(253, 224, 130, 0.9)';
    c.fillText('sin²θ + cos²θ = 1', 102, 408);
    c.fillStyle = 'rgba(220, 245, 235, 0.72)';
    c.font = '22px "Microsoft YaHei", sans-serif';
    c.fillText('第五章 · 圆与轨迹', 108, 92);

    // 分隔虚线
    c.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(372, 46);
    c.lineTo(372, h - 46);
    c.moveTo(725, 46);
    c.lineTo(725, h - 46);
    c.stroke();

    // 中央：课程表与放学后值日栏
    c.fillStyle = 'rgba(255, 247, 214, 0.94)';
    c.font = 'bold 28px "Microsoft YaHei", sans-serif';
    c.fillText('星期五 · 课程表', 442, 86);

    c.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    c.lineWidth = 2;
    c.strokeRect(410, 108, 276, 178);
    const lessons = ['1. 语文 · 散文选读', '2. 数学 · 几何解析', '3. 外语 · 阅读', '4. 历史 · 近代史', '5. 晚自习 · 自由整理'];
    c.fillStyle = 'rgba(242, 248, 245, 0.85)';
    c.font = '20px "Microsoft YaHei", sans-serif';
    lessons.forEach((line, idx) => {
      c.fillText(line, 428, 140 + idx * 32);
    });

    // 值日与提醒粉笔框
    c.strokeStyle = 'rgba(251, 191, 168, 0.85)';
    c.lineWidth = 2.6;
    c.strokeRect(410, 314, 276, 142);
    c.fillStyle = 'rgba(253, 186, 168, 0.96)';
    c.font = 'bold 24px "Microsoft YaHei", sans-serif';
    c.fillText('★ 放学后值日', 462, 352);
    c.fillStyle = 'rgba(245, 250, 246, 0.9)';
    c.font = '21px "Microsoft YaHei", sans-serif';
    c.fillText('擦黑板 · 扫地：林晚 / 周宁', 426, 392);
    c.fillStyle = 'rgba(253, 230, 138, 0.9)';
    c.font = '19px "Microsoft YaHei", sans-serif';
    c.fillText('※ 离开前记得关好窗边推拉窗', 424, 430);

    // 右侧：窗外古槐枝叶与槐花小涂鸦
    c.fillStyle = 'rgba(187, 247, 208, 0.85)';
    c.font = '22px "Microsoft YaHei", sans-serif';
    c.fillText('窗外的槐树开了 ♪', 762, 88);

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

    // 角落小太阳与日落签名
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
    c.fillStyle = 'rgba(248, 250, 252, 0.72)';
    c.font = '18px "Microsoft YaHei", sans-serif';
    c.fillText('17:28 · 夕阳真暖和', 788, 456);
  });

  // 2. 摊开的手写白色笔记本页面纹理（主角课桌特写）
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

    // 蓝钢笔手写字迹模拟波纹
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
    for (let row = 0; row < 5; row++) {
      const y = 39 + row * 26;
      c.beginPath();
      c.moveTo(w * 0.55, y);
      for (let x = w * 0.56; x < w - 34 - (row % 2) * 32; x += 12) {
        c.lineTo(x, y + Math.cos(x * 0.35 + row) * 2.5);
      }
      c.stroke();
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

  // 3. 24小时霓虹便利店灯箱招牌纹理（青蓝 + 品红 + 暖白条纹）
  const storeSignTex = makeCanvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#09111f';
    c.fillRect(0, 0, w, h);

    // 顶部青蓝霓虹灯带
    const topBand = c.createLinearGradient(0, 0, w, 0);
    topBand.addColorStop(0, '#06b6d4');
    topBand.addColorStop(0.5, '#38bdf8');
    topBand.addColorStop(1, '#22d3ee');
    c.fillStyle = topBand;
    c.fillRect(14, 16, w - 28, 34);

    // 中段暖白亮面底条
    c.fillStyle = '#fff9ec';
    c.fillRect(14, 58, w - 28, 134);

    // 底部品红霓虹灯带
    const botBand = c.createLinearGradient(0, 0, w, 0);
    botBand.addColorStop(0, '#ec4899');
    botBand.addColorStop(0.5, '#f43f5e');
    botBand.addColorStop(1, '#e879f9');
    c.fillStyle = botBand;
    c.fillRect(14, 200, w - 28, 38);

    // 左侧 24H 圆徽章
    c.fillStyle = '#0ea5e9';
    c.beginPath();
    c.arc(118, 125, 52, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#f43f5e';
    c.lineWidth = 6;
    c.stroke();
    c.fillStyle = '#ffffff';
    c.font = 'bold 42px Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('24H', 118, 126);

    // 主店名
    c.textAlign = 'left';
    c.fillStyle = '#0f172a';
    c.font = 'bold 62px "Microsoft YaHei", sans-serif';
    c.fillText('青槐 24H 便利店', 198, 114);
    c.fillStyle = '#0284c7';
    c.font = 'bold 26px Arial, sans-serif';
    c.fillText('AOKAI MART  ·  COFFEE  ·  HOT DRINKS  ·  OPEN', 202, 166);

    // 右侧霓虹红粉 OPEN 徽标
    c.fillStyle = '#be123c';
    c.fillRect(840, 86, 144, 78);
    c.strokeStyle = '#fda4af';
    c.lineWidth = 4;
    c.strokeRect(844, 90, 136, 70);
    c.fillStyle = '#fff1f2';
    c.font = 'bold 40px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('OPEN', 912, 127);
  });

  // 4. 24小时便利店玻璃橱窗内景纹理（货架、暖白日光灯、冷饮柜、雨夜反光）
  const storeWindowTex = makeCanvasTex(1024, 512, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#e0f2fe');
    bg.addColorStop(0.22, '#fff9eb');
    bg.addColorStop(0.65, '#f3e7d0');
    bg.addColorStop(1, '#334155');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 天花板冷暖双排日光灯管
    c.fillStyle = '#ffffff';
    for (let x = 40; x < w - 60; x += 220) {
      c.fillRect(x, 22, 165, 16);
      const glow = c.createRadialGradient(x + 82, 30, 8, x + 82, 30, 115);
      glow.addColorStop(0, 'rgba(255,255,255,0.82)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = glow;
      c.fillRect(x - 40, 0, 245, 130);
      c.fillStyle = '#ffffff';
    }

    // 后排货架与缤纷商品剪影
    const shelfColors = ['#ef4444', '#38bdf8', '#f59e0b', '#22c55e', '#f472b6', '#a78bfa', '#fde047'];
    const rng = mulberry32(8821);
    for (let bay = 0; bay < 4; bay++) {
      const bx = 36 + bay * 242;
      c.fillStyle = '#1e293b';
      c.fillRect(bx, 135, 212, 265);
      c.fillStyle = bay === 3 ? '#bae6fd' : '#f8fafc';
      c.fillRect(bx + 8, 145, 196, 245);

      for (let row = 0; row < 4; row++) {
        const ry = 196 + row * 52;
        c.fillStyle = '#475569';
        c.fillRect(bx + 8, ry, 196, 7);
        for (let px = bx + 14; px < bx + 190; px += 22) {
          const bh = 22 + rng() * 18;
          c.fillStyle = shelfColors[Math.floor(rng() * shelfColors.length)];
          c.fillRect(px, ry - bh, 16, bh);
        }
      }
    }

    // 底部蓝色促销海报与玻璃窗框
    c.fillStyle = 'rgba(15, 23, 42, 0.85)';
    c.fillRect(0, 412, w, 100);
    c.fillStyle = '#38bdf8';
    c.fillRect(58, 428, 210, 56);
    c.fillStyle = '#ffffff';
    c.font = 'bold 26px "Microsoft YaHei", sans-serif';
    c.fillText('热饮 · 关东煮', 82, 466);

    c.fillStyle = '#f43f5e';
    c.fillRect(745, 428, 210, 56);
    c.fillStyle = '#fff1f2';
    c.fillText('透明雨伞 · 贩售', 762, 466);

    // 玻璃竖向铝合金分格与斜向雨滴反光条
    c.fillStyle = '#1e293b';
    for (let x = 0; x <= w; x += 256) {
      c.fillRect(x - 5, 0, 10, h);
    }
    c.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    c.lineWidth = 18;
    c.beginPath();
    c.moveTo(140, 0); c.lineTo(40, h);
    c.moveTo(640, 0); c.lineTo(520, h);
    c.stroke();
  });

  // 5. 自动贩卖机发光面板纹理
  const vendingTex = makeCanvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#e2e8f0';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#0ea5e9';
    c.fillRect(16, 18, w - 32, 48);
    c.fillStyle = '#ffffff';
    c.font = 'bold 24px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('HOT & COLD', w * 0.5, 50);

    // 发光饮品陈列窗
    c.fillStyle = '#f0f9ff';
    c.fillRect(18, 80, w - 36, 252);
    const cols = ['#ef4444', '#f59e0b', '#38bdf8', '#22c55e', '#fb7185', '#6366f1'];
    for (let r = 0; r < 3; r++) {
      const y = 148 + r * 78;
      c.fillStyle = r === 2 ? '#ef4444' : '#0284c7';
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

  // 7. 路口路牌纹理（青槐通 · 十字路口）
  const roadSignTex = makeCanvasTex(512, 128, (c, w, h) => {
    c.fillStyle = '#0c4a6e';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 6;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#ffffff';
    c.font = 'bold 42px "Microsoft YaHei", sans-serif';
    c.textAlign = 'center';
    c.fillText('青槐通 · 十字路口', w * 0.5, 62);
    c.fillStyle = '#bae6fd';
    c.font = 'bold 22px Arial, sans-serif';
    c.fillText('AOKAI-DORI  CROSSWALK', w * 0.5, 102);
  });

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

  // 11. 远景都市纵式霓虹招牌纹理（深夜珈琲 / 青槐駅）
  const bladeNeonTex = makeCanvasTex(128, 384, (c, w, h) => {
    c.fillStyle = '#0f172a';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 8;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#f472b6';
    c.font = 'bold 54px "Microsoft YaHei", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    ['青', '槐', '夜', '街'].forEach((ch, i) => {
      c.fillText(ch, w * 0.5, 68 + i * 82);
    });
  });

  // 12. 东京写实人行道透水方砖混凝土纹理 + Sobel PBR 法线贴图
  const sidewalkTileTex = makeCanvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#3a4250';
    c.fillRect(0, 0, w, h);
    const rng = mulberry32(64011);
    const rows = 4, cols = 4;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const v = 96 + Math.floor((rng() - 0.5) * 18);
        c.fillStyle = `rgb(${v - 4}, ${v}, ${v + 8})`;
        c.fillRect(k * cw + 3, r * rh + 3, cw - 6, rh - 6);
        // 砖面细微倒角高光与雨润深边
        c.strokeStyle = 'rgba(215, 228, 245, 0.14)';
        c.lineWidth = 2;
        c.strokeRect(k * cw + 5, r * rh + 5, cw - 10, rh - 10);
      }
    }
    // 细腻水泥骨料与微湿雨斑
    for (let i = 0; i < 2400; i++) {
      const px = rng() * w, py = rng() * h;
      c.fillStyle = rng() > 0.5 ? 'rgba(235,244,255,0.06)' : 'rgba(15,23,42,0.09)';
      c.fillRect(px, py, 2 + rng() * 2, 2 + rng() * 2);
    }
  }, { repeat: true, rx: 14, ry: 2.2 });

  const sidewalkTileNorm = makeProceduralNormal(512, 512, (c, w, h) => {
    c.fillStyle = '#1a1a1a';
    c.fillRect(0, 0, w, h);
    const rng = mulberry32(64012);
    const rows = 4, cols = 4;
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const v = 186 + Math.floor((rng() - 0.5) * 20);
        c.fillStyle = `rgb(${v},${v},${v})`;
        c.fillRect(k * cw + 4, r * rh + 4, cw - 8, rh - 8);
      }
    }
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      c.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, { strength: 2.6, repeat: true, rx: 14, ry: 2.2, fallbackKey: 'ashlar' });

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

  // 16A. 临街商铺独立门头灯箱招牌纹理（严格安装于雨棚上方，100% 完整可读零遮切！）
  function makeShopFasciaSignTex({ title, sub, accent = '#f59e0b', bgHex = '#151c28' }) {
    return makeCanvasTex(1024, 256, (c, w, h) => {
      c.fillStyle = bgHex;
      c.fillRect(0, 0, w, h);
      // 精致双细线镶边与顶部微光灯槽
      c.strokeStyle = accent;
      c.lineWidth = 6;
      c.strokeRect(14, 14, w - 28, h - 28);
      c.fillStyle = accent;
      c.fillRect(14, h - 24, w - 28, 10);

      c.fillStyle = '#fffdf7';
      c.font = 'bold 68px "Microsoft YaHei", "PingFang SC", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(title, w * 0.5, h * 0.42);

      c.fillStyle = accent;
      c.font = 'bold 28px Arial, sans-serif';
      c.fillText(sub, w * 0.5, h * 0.76);
    });
  }
  const cafeSignTex = makeShopFasciaSignTex({
    title: '青槐珈琲 · BAKERY',
    sub: 'ARTISAN BREAD  ·  HAND-DRIP COFFEE  ·  OPEN 07:00-23:00',
    accent: '#f59e0b',
    bgHex: '#1c1512',
  });
  const bookSignTex = makeShopFasciaSignTex({
    title: '星霜堂书房 · BOOKS',
    sub: 'LITERATURE  ·  MAGAZINE  ·  STATIONERY  ·  READING CAFE',
    accent: '#38bdf8',
    bgHex: '#0f1c2e',
  });

  // 16B. 临街商铺精绘温暖内景玻璃橱窗纹理（1024×512：吊灯暖晕、原木分层烘焙/书架、法棍可颂与意式咖啡吧台剪影、雨珠玻璃反光）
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
        // 右侧手写黑板菜单
        c.fillStyle = '#1b2621';
        c.fillRect(654, 142, 290, 148);
        c.strokeStyle = '#925c2e';
        c.lineWidth = 6;
        c.strokeRect(654, 142, 290, 148);
        c.fillStyle = '#fef3c7';
        c.font = 'bold 24px Georgia, serif';
        c.textAlign = 'center';
        c.fillText('FRESH BAKED DAILY', 799, 182);
        c.font = '18px Arial, sans-serif';
        c.fillStyle = '#fde68a';
        c.fillText('CROISSANT · BAGUETTE', 799, 220);
        c.fillText('HAND-DRIP · CAFE LATTE', 799, 252);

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

  // 16D. 信号控制箱写实金属门板纹理（喷漆编号、折边门缝、黑黄 45° 斜条纹警示带与雨渍）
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

    // 顶部信号控制箱管理编号铭牌与喷印字样
    c.fillStyle = '#1e293b';
    c.fillRect(54, 52, 232, 74);
    c.strokeStyle = '#cbd5e1';
    c.lineWidth = 3;
    c.strokeRect(58, 56, 224, 66);
    c.fillStyle = '#f8fafc';
    c.font = 'bold 26px "Microsoft YaHei", sans-serif';
    c.textAlign = 'left';
    c.fillText('信号制御機', 74, 86);
    c.fillStyle = '#93c5fd';
    c.font = 'bold 20px monospace';
    c.fillText('ID: T-042  青槐通', 74, 114);

    // 高压小心微标贴
    c.fillStyle = '#facc15';
    c.beginPath();
    c.moveTo(394, 54); c.lineTo(432, 118); c.lineTo(356, 118); c.closePath(); c.fill();
    c.strokeStyle = '#0f172a'; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#0f172a';
    c.font = 'bold 34px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('!', 394, 108);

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

  // 16E. 日本现代红色邮筒正面「〒」徽标与取信时刻表纹理
  const postboxFrontTex = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#dc2626';
    c.fillRect(0, 0, w, h);
    // 顶部白色 〒 邮政徽标
    c.fillStyle = '#ffffff';
    c.fillRect(74, 34, 108, 16);
    c.fillRect(74, 62, 108, 15);
    c.fillRect(119, 66, 18, 66);
    c.font = 'bold 20px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('POST', 128, 154);
    // 底部白色取信时刻表铭牌
    c.fillStyle = '#f8fafc';
    c.fillRect(58, 174, 140, 62);
    c.strokeStyle = '#991b1b';
    c.lineWidth = 3;
    c.strokeRect(58, 174, 140, 62);
    c.fillStyle = '#0f172a';
    c.font = 'bold 14px "Microsoft YaHei", sans-serif';
    c.fillText('取集時刻  10:30 / 16:30', 128, 200);
    c.font = '12px Arial, sans-serif';
    c.fillText('AOKAI-DORI NO.07', 128, 224);
  });

  // 16F. 日本写实白底绿字轿车车牌纹理（品川 302 さ 51-28）
  const licensePlateTex = makeCanvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#f1f5f9';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 10;
    c.strokeRect(8, 8, w - 16, h - 16);
    // 两侧固定螺栓
    c.fillStyle = '#cbd5e1';
    c.beginPath(); c.arc(92, 46, 11, 0, Math.PI * 2); c.arc(w - 92, 46, 11, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#64748b'; c.lineWidth = 3; c.stroke();
    // 绿色日系牌照字样
    c.fillStyle = '#14532d';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 54px "Microsoft YaHei", sans-serif';
    c.fillText('品川 302', w * 0.52, 68);
    c.font = 'bold 50px "Microsoft YaHei", sans-serif';
    c.fillText('さ', 86, 174);
    c.font = 'bold 108px Arial, sans-serif';
    c.fillText('51-28', w * 0.56, 178);
  });

  // 16G. 课桌写实教科书封面纹理生成器
  function makeTextbookCoverTex(title, sub, baseHex, bandHex) {
    return makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = baseHex;
      c.fillRect(0, 0, w, h);
      c.fillStyle = bandHex;
      c.fillRect(0, 0, 26, h);
      c.fillRect(26, 46, w - 26, 56);
      c.fillStyle = '#f8fafc';
      c.font = 'bold 28px "Microsoft YaHei", sans-serif';
      c.textAlign = 'center';
      c.fillText(title, 140, 84);
      c.fillStyle = 'rgba(255,255,255,0.82)';
      c.font = '16px Arial, sans-serif';
      c.fillText(sub, 140, 148);
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 3;
      c.strokeRect(42, 176, 194, 48);
    });
  }
  const textbookTexList = [
    makeTextbookCoverTex('现代文学', 'LITERATURE II', '#2563eb', '#1d4ed8'),
    makeTextbookCoverTex('解析几何', 'GEOMETRY', '#059669', '#047857'),
    makeTextbookCoverTex('近代史选读', 'HISTORY', '#d97706', '#b45309'),
  ];

  // 17. 东京蓝白交通标识牌 & 行人倒计时 LED 面板
  const crosswalkSignTex = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#0369a1';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 12;
    c.strokeRect(10, 10, w - 20, h - 20);
    // 白色三角形与行人斑马线符号
    c.fillStyle = '#f8fafc';
    c.beginPath();
    c.moveTo(w * 0.5, 34);
    c.lineTo(w - 34, h - 42);
    c.lineTo(34, h - 42);
    c.closePath();
    c.fill();
    c.fillStyle = '#0f172a';
    c.beginPath(); c.arc(w * 0.5, 106, 14, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#0f172a';
    c.lineWidth = 11;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(w * 0.5, 124); c.lineTo(w * 0.48, 160);
    c.moveTo(w * 0.48, 134); c.lineTo(w * 0.36, 154);
    c.moveTo(w * 0.5, 134); c.lineTo(w * 0.64, 152);
    c.moveTo(w * 0.48, 160); c.lineTo(w * 0.37, 194);
    c.moveTo(w * 0.48, 160); c.lineTo(w * 0.62, 192);
    c.stroke();
    for (let i = 0; i < 4; i++) {
      c.fillRect(62 + i * 36, 198, 22, 8);
    }
  });

  const pedTimerTex = makeCanvasTex(128, 64, (c, w, h) => {
    c.fillStyle = '#070b14';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1e293b';
    c.lineWidth = 4;
    c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#38bdf8';
    c.font = 'bold 42px monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('18', w * 0.5, h * 0.54);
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

  // ---------- A. 左半段：夕阳斜照的现代中学教室 (x: -18.5 ~ -1.0) ----------
  const classroomGroup = new THREE.Group();
  group.add(classroomGroup);

  const floorWoodTex = cloneWorldTex(worldTex?.woodPlanks?.('pale')?.map, 6.8, 6.8);
  const classroomFloorMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: floorWoodTex,
    color: 0xf4dec0,
    roughness: 0.52,
    metalness: 0.04,
  }, {
    normalMap: resolvePbrNormal('walnut', 6.8, 6.8),
    normalScale: 0.45,
    roughnessMap: resolvePbrRough('walnut', 6.8, 6.8),
  })));
  const classroomFloor = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(19.0, 0.16, 17.8)),
    classroomFloorMat
  );
  classroomFloor.position.set(-9.7, -0.08, 3.6);
  classroomFloor.receiveShadow = true;
  classroomGroup.add(classroomFloor);

  // 教室地板上被夕阳窗光映暖的柔光斑片
  const floorSunPatchMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xffb662,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  [-8.0, -5.4, -3.0].forEach((px, idx) => {
    const patch = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.4, 5.2)), floorSunPatchMat);
    patch.rotation.x = -Math.PI * 0.5;
    patch.rotation.z = -0.22;
    patch.position.set(px + 0.8, 0.014, -0.8 + idx * 0.12);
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
    map: cloneWorldTex(worldTex?.woodPlanks?.('warm')?.map, 4, 1),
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

  // 教室天花板悬挑 + 建筑檐口线脚、铝合金雨槽与室内木质过梁 + 日光灯管
  const ceilingMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xeae2d6, roughness: 0.9 }));
  const eaveTrimMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.44, metalness: 0.62 }));
  const ceilingSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(16.8, 0.22, 7.6)), ceilingMat);
  ceilingSlab.position.set(-10.1, 6.25, -1.4);
  const classRoofCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.15, 0.16, 7.92)), plasterMat);
  classRoofCornice.position.set(-10.1, 6.42, -1.4);
  const classRoofFascia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.28, 0.14, 0.12)), eaveTrimMat);
  classRoofFascia.position.set(-10.1, 6.38, 2.52);
  const classRoofGutter = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.065, 17.26, 10, 1, false, 0, Math.PI)), eaveTrimMat);
  classRoofGutter.rotation.z = Math.PI * 0.5;
  classRoofGutter.rotation.x = Math.PI;
  classRoofGutter.position.set(-10.1, 6.28, 2.60);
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

  // 高大现代铝合金推拉窗 + 暖橙夕阳玻璃幕 Shader + 飘动白纱窗帘
  const sunsetWindowShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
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
        vec3 bot = vec3(1.0, 0.62, 0.28);
        vec3 mid = vec3(0.99, 0.78, 0.48);
        vec3 top = vec3(0.45, 0.54, 0.78);
        vec3 sky = mix(bot, mid, smoothstep(0.0, 0.52, vUv.y));
        sky = mix(sky, top, smoothstep(0.48, 1.0, vUv.y));
        // 晚霞柔云流纹
        float cloud = 0.5 + 0.5 * sin(vUv.x * 7.5 + uTime * 0.14 + sin(vUv.y * 5.0));
        sky += vec3(1.0, 0.72, 0.42) * cloud * 0.16 * uWarmth;
        // 太阳落晖核心
        float sunD = length(vUv - vec2(0.38, 0.36));
        float sunGlow = exp(-sunD * sunD * 6.5) * (0.65 + uBoost * 0.45);
        sky += vec3(1.0, 0.88, 0.65) * sunGlow;
        sky *= (0.76 + 0.34 * uWarmth + uBoost * 0.25);
        sky += vec3(0.7, 0.85, 1.0) * uFlash * 0.5;
        // 半透明以便透过窗玻璃看到窗外的古槐树干与树冠
        gl_FragColor = vec4(sky, 0.34);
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

  // 3 道斜照教室地板的温暖夕阳体积丁达尔光束（窄端贴靠推拉窗，宽端斜铺至课桌与木地板）
  const sunsetShafts = [];
  const shaftSpecs = [
    { x: -8.0, y: 2.55, z: -2.4, rotX: -0.68, rotZ: -0.24, topR: 0.72, botR: 2.25, h: 7.8 },
    { x: -5.6, y: 2.60, z: -2.35, rotX: -0.66, rotZ: -0.22, topR: 0.78, botR: 2.45, h: 8.0 },
    { x: -3.2, y: 2.55, z: -2.4, rotX: -0.64, rotZ: -0.18, topR: 0.70, botR: 2.20, h: 7.8 },
  ];
  shaftSpecs.forEach((sp) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: sp.topR,
      botR: sp.botR,
      height: sp.h,
      color: 0xffb969,
      opacity: 0.24,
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
    map: worldTex.glowDisc(),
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
  const deskWoodTex = cloneWorldTex(worldTex?.woodPlanks?.('pale')?.map, 1.4, 1.0);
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

  function makeRoundedRectGeo(w, d, h, r) {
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
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }));
    geo.rotateX(-Math.PI * 0.5);
    return geo;
  }

  const deskTopGeo = makeRoundedRectGeo(1.16, 0.70, 0.038, 0.055);
  const chairSeatGeo = makeRoundedRectGeo(0.50, 0.45, 0.028, 0.05);
  const chairBackGeo = makeRoundedRectGeo(0.48, 0.22, 0.024, 0.045);
  let heroNotebookPage = null;

  function buildModernDeskSet(x, z, { isHero = false, chairRot = 0.08 } = {}) {
    const dg = new THREE.Group();
    dg.position.set(x, 0, z);

    // 圆角倒棱胶合板桌面 + 冲压烤漆开放书斗
    const top = new THREE.Mesh(deskTopGeo, deskWoodMat);
    top.position.y = 0.74;
    top.castShadow = true;
    top.receiveShadow = true;
    const drawerBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.022, 0.54)), deskSteelMat);
    drawerBottom.position.set(0, 0.59, 0);
    const drawerBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.14, 0.02)), deskSteelMat);
    drawerBack.position.set(0, 0.66, -0.26);
    [-0.48, 0.48].forEach((dx) => {
      const side = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.02, 0.14, 0.54)), deskSteelMat);
      side.position.set(dx, 0.66, 0);
      dg.add(side);
    });
    dg.add(top, drawerBottom, drawerBack);

    // 4 根烤漆钢管脚 + 黑色防滑脚垫 + 侧方书包挂钩
    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.73, 8));
    const capGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.025, 0.032, 8));
    [[-0.49, -0.27], [0.49, -0.27], [-0.49, 0.27], [0.49, 0.27]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, deskSteelMat);
      leg.position.set(lx, 0.37, lz);
      const foot = new THREE.Mesh(capGeo, rubberCapMat);
      foot.position.set(lx, 0.016, lz);
      dg.add(leg, foot);
    });
    [-0.49, 0.49].forEach((lx) => {
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.54, 8)), deskSteelMat);
      bar.rotation.x = Math.PI * 0.5;
      bar.position.set(lx, 0.15, 0);
      dg.add(bar);
    });
    const bagHook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 10, Math.PI * 1.2)), alumMat);
    bagHook.position.set(0.555, 0.64, 0.02);
    bagHook.rotation.z = -Math.PI * 0.4;
    dg.add(bagHook);

    // 圆角木质座椅 + 贴合靠背 + 钢管框架
    const chair = new THREE.Group();
    chair.position.set(0.04, 0, 0.54);
    chair.rotation.y = chairRot;
    const seat = new THREE.Mesh(chairSeatGeo, deskWoodMat);
    seat.position.y = 0.43;
    const back = new THREE.Mesh(chairBackGeo, deskWoodMat);
    back.rotation.x = Math.PI * 0.5 - 0.14;
    back.position.set(0, 0.77, 0.22);
    chair.add(seat, back);
    [[-0.21, -0.18], [0.21, -0.18], [-0.21, 0.18], [0.21, 0.18]].forEach(([cx, cz]) => {
      const cl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.43, 8)), deskSteelMat);
      cl.position.set(cx, 0.22, cz);
      const cf = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.019, 0.020, 0.026, 8)), rubberCapMat);
      cf.position.set(cx, 0.013, cz);
      chair.add(cl, cf);
    });
    [-0.21, 0.21].forEach((cx) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.40, 8)), deskSteelMat);
      post.position.set(cx, 0.63, 0.21);
      post.rotation.x = -0.10;
      chair.add(post);
    });
    dg.add(chair);

    if (isHero) {
      // 主角课桌专属道具：摊开的白色手写笔记本、蓝钢笔、文具盒、多部件精雕挂侧帆布书包
      const nbBase = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.46, 0.022, 0.34)),
        tracker.mat(new THREE.MeshStandardMaterial({ map: notebookTex, roughness: 0.72 }))
      );
      nbBase.position.set(-0.08, 0.798, 0.04);
      nbBase.rotation.y = 0.12;
      dg.add(nbBase);

      // 会随风轻翻的右页纸
      const flutterGeo = tracker.geo(new THREE.PlaneGeometry(0.22, 0.32));
      flutterGeo.translate(0.11, 0, 0);
      const flutterMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xfffcf5,
        roughness: 0.7,
        side: THREE.DoubleSide,
      }));
      heroNotebookPage = new THREE.Mesh(flutterGeo, flutterMat);
      heroNotebookPage.rotation.x = -Math.PI * 0.5;
      heroNotebookPage.position.set(-0.08, 0.814, 0.04);
      dg.add(heroNotebookPage);

      // 蓝钢笔（金属笔身 + 金笔尖）
      const penBody = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.21, 8)),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.22, metalness: 0.65 }))
      );
      penBody.rotation.set(Math.PI * 0.5, 0, -0.42);
      penBody.position.set(0.24, 0.80, 0.09);
      const penNib = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.01, 0.045, 6)),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf5c451, roughness: 0.25, metalness: 0.9 }))
      );
      penNib.rotation.set(Math.PI * 0.5, 0, -0.42);
      penNib.position.set(0.19, 0.80, -0.01);
      dg.add(penBody, penNib);

      // 圆角奶油蓝拉链文具盒
      const pencilCase = new THREE.Mesh(
        makeRoundedRectGeo(0.22, 0.085, 0.045, 0.02),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.58 }))
      );
      pencilCase.position.set(0.32, 0.785, -0.17);
      pencilCase.rotation.y = -0.24;
      dg.add(pencilCase);

      // 挂在课桌右侧挂钩上的多部件精雕帆布书包（包身、滚边、翻盖、前袋、银扣与挂带）
      const satchelGrp = new THREE.Group();
      satchelGrp.position.set(0.61, 0.44, 0.02);
      satchelGrp.rotation.z = 0.07;
      const bagBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.33, 0.30)), deskBagMat);
      const bagFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.145, 0.13, 0.31)), deskBagTrimMat);
      bagFlap.position.set(0.01, 0.11, 0);
      const bagPocket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.14, 0.22)), deskBagTrimMat);
      bagPocket.position.set(0.078, -0.06, 0);
      const bagHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.055, 0.010, 6, 12, Math.PI)), deskBagTrimMat);
      bagHandle.position.set(-0.02, 0.18, 0);
      bagHandle.rotation.y = Math.PI * 0.5;
      [-0.08, 0.08].forEach((bz) => {
        const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.032, 0.024)), alumMat);
        clasp.position.set(0.082, 0.035, bz);
        satchelGrp.add(clasp);
      });
      satchelGrp.add(bagBody, bagFlap, bagPocket, bagHandle);
      dg.add(satchelGrp);
    } else {
      // 其他课桌上的带封面印字与白色内页厚度的精装教科书叠
      for (let idx = 0; idx < 3; idx++) {
        const bookGrp = new THREE.Group();
        bookGrp.position.set(-0.26 + idx * 0.03, 0.792 + idx * 0.034, -0.11);
        bookGrp.rotation.y = (idx - 1) * 0.16;
        const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.252, 0.024, 0.182)), pageBlockMat);
        const topCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.262, 0.005, 0.192)), textbookMats[idx % textbookMats.length]);
        topCover.position.y = 0.014;
        const botCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.262, 0.005, 0.192)), textbookMats[idx % textbookMats.length]);
        botCover.position.y = -0.014;
        const spine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.032, 0.192)), textbookMats[idx % textbookMats.length]);
        spine.position.x = -0.128;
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

  // 角落教师讲台（位于黑板左侧远端，不挡行走）与放学值日木柄扫帚
  const podium = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.96, 0.68)), wainscotMat);
  podium.position.set(-15.2, 0.48, -3.7);
  const podiumRoll = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.32, 0.03, 0.22)),
    textbookMats[0]
  );
  podiumRoll.position.set(-15.05, 0.98, -3.68);
  podiumRoll.rotation.y = 0.18;

  // 靠在黑板侧墙的值日木柄扫帚（呼应黑板「放学后值日」板书）
  const broomStick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.38, 6)), trimWoodMat);
  broomStick.position.set(-14.3, 0.68, -4.68);
  broomStick.rotation.set(0.14, 0, -0.12);
  const broomHead = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.28, 0.18, 0.06)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.95 }))
  );
  broomHead.position.set(-14.22, 0.12, -4.58);
  classroomGroup.add(podium, podiumRoll, broomStick, broomHead);

  // ---------- B. 窗外繁茂现代古槐树（弯曲自然 CatmullRomCurve3 + TubeGeometry 树皮 PBR 苍劲枝干，严格位于玻璃窗外侧远景层 z = -10.8！） ----------
  const locustTreeGroup = new THREE.Group();
  locustTreeGroup.position.set(-5.6, 0, -10.8);
  group.add(locustTreeGroup);

  const barkTex = cloneWorldTex(worldTex?.bark?.()?.map || worldTex?.woodPlanks?.('dark')?.map, 2.0, 4.0);
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: barkTex,
    color: 0x4b3626,
    roughness: 0.90,
    metalness: 0.03,
  }, {
    normalMap: resolvePbrNormal('walnut', 2.2, 4.5),
    normalScale: 0.95,
    roughnessMap: resolvePbrRough('walnut', 2.2, 4.5),
  })));

  function addCurvedLimb(parent, pts, rStart, rEnd, tubularSegs = 16, radialSegs = 9) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const geo = tracker.geo(new THREE.TubeGeometry(curve, tubularSegs, 1.0, radialSegs, false));
    const pos = geo.attributes.position;
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const tmpP = new THREE.Vector3();
    const tmpV = new THREE.Vector3();
    const ringStride = radialSegs + 1;
    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      const rad = THREE.MathUtils.lerp(rStart, rEnd, t);
      curve.getPointAt(t, tmpP);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      for (let j = 0; j <= radialSegs; j++) {
        const idx = i * ringStride + j;
        const a = (j / radialSegs) * Math.PI * 2;
        tmpV.copy(tmpP).addScaledVector(N, Math.cos(a) * rad).addScaledVector(B, Math.sin(a) * rad);
        pos.setXYZ(idx, tmpV.x, tmpV.y, tmpV.z);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, barkMat);
    parent.add(mesh);
    return mesh;
  }

  // 苍劲微曲古槐主干（带自然根颈外扩）与 5 条舒展弯曲主/次大枝干（全部严格约束在窗外 z <= -8.2）
  addCurvedLimb(locustTreeGroup, [
    [0.08, -0.1, 0.0],
    [0.02, 1.6, 0.08],
    [-0.12, 3.3, 0.14],
    [-0.08, 4.85, 0.04],
    [0.06, 5.85, -0.12],
  ], 0.62, 0.24, 18, 10);

  // 左侧伸展主枝 + 细叉枝
  addCurvedLimb(locustTreeGroup, [
    [-0.08, 3.85, 0.08],
    [-0.95, 4.62, 0.18],
    [-2.05, 5.42, 0.22],
    [-2.85, 5.95, 0.12],
  ], 0.28, 0.085, 14, 8);
  // 右侧斜探主枝（朝窗外东侧舒展，前端仍距玻璃窗 > 2.6m）
  addCurvedLimb(locustTreeGroup, [
    [-0.05, 4.05, 0.10],
    [0.88, 4.78, 0.36],
    [1.92, 5.45, 0.52],
    [2.72, 5.92, 0.42],
  ], 0.26, 0.08, 14, 8);
  // 向上托举树冠中央主枝
  addCurvedLimb(locustTreeGroup, [
    [-0.04, 4.75, 0.02],
    [-0.32, 5.72, -0.26],
    [0.18, 6.72, -0.45],
  ], 0.24, 0.075, 12, 8);
  // 前下垂逸花枝（托起窗外最清晰的一串奶油白槐花）
  addCurvedLimb(locustTreeGroup, [
    [0.45, 4.35, 0.28],
    [1.22, 4.58, 0.86],
    [1.85, 4.42, 1.28],
  ], 0.14, 0.045, 12, 7);
  addCurvedLimb(locustTreeGroup, [
    [-0.65, 4.48, 0.22],
    [-1.45, 4.82, 0.72],
    [-2.12, 4.68, 1.05],
  ], 0.13, 0.045, 12, 7);

  // 蓬松多层古槐叶冠（无 Far 层时的兼容占位，加载 far.js 后自动可逆替换为手绘羽状槐叶与奶油白槐花穗）
  const locustCanopy = new THREE.Group();
  locustCanopy.position.set(0, 5.2, 0);
  locustTreeGroup.add(locustCanopy);

  const canopyPalette = [0x15803d, 0x22c55e, 0x4ade80, 0x84cc16, 0xd9b84a, 0xf2c96b];
  const canopyBlobs = [
    [0.0, 1.5, -0.2, 2.05, 0], [-2.1, 0.95, 0.15, 1.65, 1], [2.1, 1.1, 0.25, 1.72, 2],
    [-1.2, 2.3, -0.5, 1.55, 3], [1.3, 2.2, -0.4, 1.50, 4], [0.2, 0.5, 0.85, 1.40, 2],
    [-2.8, 0.3, 0.45, 1.25, 5], [2.6, 0.15, 0.85, 1.28, 4], [1.85, -0.45, 1.35, 1.05, 5],
    [0.95, -0.55, 1.40, 0.88, 3], [-0.4, 1.85, 0.85, 1.32, 5], [-1.5, -0.25, 1.15, 0.96, 2],
  ];
  canopyBlobs.forEach(([bx, by, bz, rad, ci]) => {
    const col = canopyPalette[ci % canopyPalette.length];
    const m = tracker.mat(new THREE.MeshStandardMaterial({
      color: col,
      emissive: ci >= 4 ? 0x7a4c14 : 0x0b2e16,
      emissiveIntensity: ci >= 4 ? 0.32 : 0.14,
      roughness: 0.78,
      flatShading: true,
    }));
    const blob = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(rad, 1)), m);
    blob.position.set(bx, by, bz);
    blob.scale.set(1.22, 0.74, 0.96);
    locustCanopy.add(blob);
  });

  // 淡雅垂坠的槐花穗点缀（随树冠位于窗外远景层）
  const blossomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.35,
    roughness: 0.65,
  }));
  const blossomPos = [
    [-1.5, 0.05, 1.15], [0.55, -0.18, 1.35], [1.85, -0.82, 1.55],
    [1.1, -0.92, 1.52], [-2.3, -0.22, 0.95], [2.45, -0.28, 1.25],
  ];
  blossomPos.forEach(([fx, fy, fz]) => {
    const cluster = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.56, 6)), blossomMat);
    cluster.rotation.x = Math.PI;
    cluster.position.set(fx, fy, fz);
    locustCanopy.add(cluster);
  });

  // 窗外远景第二株斜阳陪衬槐树（弯曲自然主干与叉枝，绝不穿进教室屋顶）
  const farLocustGroup = new THREE.Group();
  farLocustGroup.position.set(-9.6, 0, -13.2);
  addCurvedLimb(farLocustGroup, [
    [0.0, -0.1, 0.0],
    [-0.14, 1.8, 0.06],
    [0.08, 3.6, 0.12],
    [0.16, 4.95, 0.04],
  ], 0.46, 0.18, 14, 8);
  addCurvedLimb(farLocustGroup, [
    [-0.02, 3.2, 0.08],
    [-0.85, 4.05, 0.22],
    [-1.55, 4.65, 0.30],
  ], 0.18, 0.06, 10, 7);
  addCurvedLimb(farLocustGroup, [
    [0.06, 3.4, 0.10],
    [0.88, 4.22, 0.26],
    [1.62, 4.78, 0.38],
  ], 0.17, 0.055, 10, 7);
  [[0, 5.2, 0, 1.85, 0x166534], [-1.4, 4.6, 0.3, 1.35, 0x22c55e], [1.5, 4.8, 0.4, 1.45, 0xd9b84a]].forEach(([fx, fy, fz, fr, fc]) => {
    const fm = new THREE.Mesh(
      tracker.geo(new THREE.IcosahedronGeometry(fr, 1)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: fc, roughness: 0.82, flatShading: true }))
    );
    fm.position.set(fx, fy, fz);
    fm.scale.set(1.28, 0.72, 0.95);
    farLocustGroup.add(fm);
  });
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
        col = mix(col, whiteCore, clamp(core * (1.15 + uBurst * 0.6), 0.0, 1.0));
        float alpha = clamp((rim * 0.78 + core * 0.95) * frostWave, 0.0, 1.0);
        gl_FragColor = vec4(col * (1.25 + uBurst * 0.85 + uProximity * 0.3), alpha);
      }
    `,
  }));

  const riftPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.4, 4.7)), riftShaderMat);
  riftGroup.add(riftPlane);

  // 裂隙背后的深邃冰宫虚空椭圆光晕
  const riftGlowSprite = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.65,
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

  // ---------- D. 中央记忆断裂过渡带 (x: -1.0 ~ 1.5) ----------
  const transitionGroup = new THREE.Group();
  group.add(transitionGroup);

  // 轻盈精致的记忆裂隙浮散细屑：微卷金蓝散页 + 纤薄不规则木晶碎棱（0.08~0.26m，depthWrite:false，严禁侵入主角 2.2m 净空与 BAKERY 主视线！）
  const shardPageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: notebookTex,
    color: 0xfff3dc,
    emissive: 0xffc672,
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.58,
  }));
  const shardPrismMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcbeeff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.58,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    roughness: 0.12,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  }));
  const shardSplinterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4d8b2,
    emissive: 0xb97a38,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    roughness: 0.52,
    side: THREE.DoubleSide,
  }));

  // 纤薄微卷漂浮书页几何体 + 纤细不规则三角碎棱几何体
  const curvedPageGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.24, 4, 4));
  const cpPos = curvedPageGeo.attributes.position;
  for (let vi = 0; vi < cpPos.count; vi++) {
    const px = cpPos.getX(vi);
    const py = cpPos.getY(vi);
    cpPos.setZ(vi, Math.sin(px * 14.0) * 0.018 + Math.cos(py * 10.0) * 0.012);
  }
  cpPos.needsUpdate = true;
  curvedPageGeo.computeVertexNormals();

  const splinterShape = new THREE.Shape();
  splinterShape.moveTo(-0.09, -0.02);
  splinterShape.lineTo(0.11, -0.01);
  splinterShape.lineTo(0.05, 0.032);
  splinterShape.lineTo(-0.06, 0.024);
  splinterShape.closePath();
  const splinterGeo = tracker.geo(new THREE.ExtrudeGeometry(splinterShape, { depth: 0.014, bevelEnabled: false }));
  const slimPrismGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  slimPrismGeo.scale(0.45, 1.55, 0.35);

  const floatingDebris = [];
  const debrisRng = mulberry32(3390);
  for (let i = 0; i < 18; i++) {
    const kind = i % 3;
    const mesh = new THREE.Mesh(
      kind === 0 ? slimPrismGeo : kind === 1 ? curvedPageGeo : splinterGeo,
      kind === 0 ? shardPrismMat : kind === 1 ? shardPageMat : shardSplinterMat
    );
    const sc = 0.65 + debrisRng() * 0.45; // 严格落在 0.08 ~ 0.26m 纤细尺度
    mesh.scale.setScalar(sc);

    // 严格沿教室断裂缘分布，确保距希尔维亚出生点 (0.35, 0.95) >= 2.25m 且绝不遮挡 BAKERY 视线！
    let bx = -1.30 + debrisRng() * 1.45;
    let by = 2.65 + debrisRng() * 3.05;
    let bz = -4.55 + debrisRng() * 2.75;
    if (i % 4 === 0) {
      // 后景窗缝深处飘浮细棱（远离玩家且偏左不挡 BAKERY）
      bx = -1.25 + debrisRng() * 1.15;
      by = 1.05 + debrisRng() * 1.95;
      bz = -4.65 + debrisRng() * 1.45;
    }
    if (Math.hypot(bx - 0.35, bz - 0.95) < 2.35) {
      bx = -1.15 - debrisRng() * 0.35;
      bz = -3.4 - debrisRng() * 1.2;
      by = Math.max(by, 2.8);
    }
    mesh.position.set(bx, by, bz);
    mesh.rotation.set((debrisRng() - 0.5) * 0.9, debrisRng() * Math.PI, (debrisRng() - 0.5) * 0.9);
    transitionGroup.add(mesh);
    floatingDebris.push({ mesh, bx, by, bz, phase: debrisRng() * Math.PI * 2, amp: 0.08 + debrisRng() * 0.14 });
  }

  // 暖金与冷蓝交融的竖向记忆光帷 Shader（不挡视野，塑造电影转场分隔感）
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
        float xFade = exp(-pow((vUv.x - 0.5) * 3.8, 2.0));
        float yFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float ribbon = 0.6 + 0.4 * sin(vUv.y * 12.0 - uTime * 1.4 + vUv.x * 8.0);
        vec3 warm = vec3(1.0, 0.70, 0.34);
        vec3 cool = vec3(0.28, 0.72, 1.0);
        vec3 col = mix(warm, cool, smoothstep(0.32, 0.68, vUv.x));
        float alpha = xFade * yFade * ribbon * (0.20 + uPlayerNear * 0.24);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const memoryVeil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.4, 6.8)), veilShaderMat);
  memoryVeil.position.set(0.25, 3.3, -3.5);
  transitionGroup.add(memoryVeil);

  // 地板交界缝发光带（完整延展至画面最底缘，彻底消除中下蓝隙）
  const seamStrip = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(2.1, 19.0)),
    tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float wave = sin(vUv.y * 22.0 + uTime * 1.8) * 0.08;
          float d = abs(vUv.x - 0.5 + wave);
          float glow = exp(-d * d * 42.0);
          vec3 col = mix(vec3(1.0, 0.72, 0.35), vec3(0.38, 0.84, 1.0), smoothstep(0.3, 0.7, vUv.x));
          gl_FragColor = vec4(col, glow * 0.52);
        }
      `,
    }))
  );
  seamStrip.rotation.x = -Math.PI * 0.5;
  seamStrip.position.set(0.05, 0.022, 3.6);
  transitionGroup.add(seamStrip);

  // ---------- E. 右半段：湿滑雨夜现代都市十字路口 (x: 1.5 ~ 21.5) ----------
  const cityGroup = new THREE.Group();
  group.add(cityGroup);

  // 专属 GLSL 湿滑沥青雨路着色器（白斑马线、停止线、动态雨滴涟漪、霓虹与信号灯倒影、冰蓝时间冻结护盾纹）
  const wetAsphaltMat = tracker.mat(new THREE.ShaderMaterial({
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
      uPlayerPos: { value: new THREE.Vector2(0.0, 0.5) },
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

      void main() {
        vec2 wp = vWorldPos.xz;
        // 细腻湿沥青颗粒、法线坡度微反光与水洼光泽分布
        float grainA = noise(wp * 9.5);
        float grainB = noise(wp * 26.0);
        float grain = grainA * 0.55 + grainB * 0.45;
        float gx = noise((wp + vec2(0.04, 0.0)) * 22.0) - noise((wp - vec2(0.04, 0.0)) * 22.0);
        float gz = noise((wp + vec2(0.0, 0.04)) * 22.0) - noise((wp - vec2(0.0, 0.04)) * 22.0);
        vec3 asphaltN = normalize(vec3(-gx * 1.45, 1.0, -gz * 1.45));
        float microGlint = pow(max(0.0, dot(asphaltN, normalize(vec3(0.32, 0.88, -0.35)))), 14.0);
        float puddle = smoothstep(0.32, 0.72, noise(wp * 0.48 + vec2(2.3, 1.7)));
        float wetness = clamp(0.38 + uRain * 0.62, 0.25, 1.0) * (0.58 + 0.42 * puddle);

        // 沥青基色（昼夜自然过渡 + 路缘雨槽 AO 暗带 + 骨料微法线高光）
        vec3 dayBase = vec3(0.20, 0.23, 0.28);
        vec3 nightBase = vec3(0.045, 0.055, 0.085);
        float gutterAo = 1.0 - 0.34 * smoothstep(-2.75, -3.45, wp.y);
        vec3 col = mix(dayBase, nightBase, uNight) * (0.80 + 0.38 * grain) * gutterAo;
        col += vec3(0.32, 0.46, 0.68) * microGlint * wetness * (0.16 + 0.14 * uNight);

        // 醒目白色斑马线（x: 4.4 ~ 9.6，沿 z 分布多条清晰条纹，位于定格轿车车头正前方）
        float inZebraX = smoothstep(4.2, 4.5, wp.x) * (1.0 - smoothstep(9.5, 9.8, wp.x));
        float inZebraZ = smoothstep(-3.15, -2.9, wp.y) * (1.0 - smoothstep(3.2, 3.45, wp.y));
        float stripeWave = fract((wp.y + 3.2) * 0.92);
        float stripeMask = smoothstep(0.14, 0.20, stripeWave) * (1.0 - smoothstep(0.64, 0.70, stripeWave));
        float zebra = inZebraX * inZebraZ * stripeMask * (0.82 + 0.18 * grain);

        // 路口粗白停止线（x ≈ 10.2）与左右贯通双黄车道分隔线（在强远光下保持鲜明对比）
        float stopLine = smoothstep(10.0, 10.12, wp.x) * (1.0 - smoothstep(10.52, 10.64, wp.x))
                       * smoothstep(-3.2, -2.9, wp.y) * (1.0 - smoothstep(3.2, 3.5, wp.y));
        float yellowXLeft = smoothstep(1.2, 1.7, wp.x) * (1.0 - smoothstep(4.05, 4.28, wp.x));
        float yellowXRight = smoothstep(10.75, 11.0, wp.x) * (1.0 - smoothstep(22.0, 23.0, wp.x));
        float yellowStripes = smoothstep(0.095, 0.025, abs(wp.y + 0.16)) + smoothstep(0.095, 0.025, abs(wp.y - 0.16));
        float yellowLane = clamp(yellowXLeft + yellowXRight, 0.0, 1.0) * yellowStripes;

        vec3 paintWhite = mix(vec3(0.90, 0.93, 0.97), vec3(0.72, 0.77, 0.84), uNight * 0.52);
        col = mix(col, paintWhite, clamp(zebra + stopLine, 0.0, 1.0) * 0.92);
        col = mix(col, vec3(0.95, 0.72, 0.14), clamp(yellowLane, 0.0, 1.0) * 0.86);

        // 多频旋转抖动 Voronoi 动态雨滴涟漪（彻底打破规则方格棋盘格，并严格排除 24H 便利店雨棚下干燥区！）
        float rightRainArea = smoothstep(0.8, 2.6, wp.x);
        float underStoreCanopy = (step(6.85, wp.x) * step(wp.x, 15.95)) * step(wp.y, -4.48);
        float exposedRain = rightRainArea * (1.0 - underStoreCanopy);
        if (uRain > 0.04 && exposedRain > 0.01) {
          float rippleAcc = 0.0;
          // 频层 1：旋转 0.58 rad、3×3 邻域抖动 Voronoi 中心
          mat2 rotA = mat2(0.836, -0.548, 0.548, 0.836);
          vec2 uvA = (rotA * wp) * 1.28;
          vec2 idA = floor(uvA);
          vec2 gvA = fract(uvA);
          for (int dy = -1; dy <= 1; dy++) {
            for (int dx = -1; dx <= 1; dx++) {
              vec2 off = vec2(float(dx), float(dy));
              vec2 cid = idA + off;
              vec2 jit = vec2(hash21(cid + vec2(3.1, 7.7)), hash21(cid + vec2(19.3, 5.2)));
              float rnd = hash21(cid + vec2(41.7, 11.9));
              float ph = fract(uRainTime * (0.62 + rnd * 0.52) + rnd * 6.28);
              float dist = length(gvA - (off + 0.14 + jit * 0.72));
              float r1 = smoothstep(0.030, 0.0, abs(dist - ph * 0.42)) * (1.0 - ph);
              float r2 = smoothstep(0.022, 0.0, abs(dist - max(0.0, ph - 0.14) * 0.42)) * (1.0 - ph) * 0.52;
              rippleAcc += (r1 + r2) * step(0.28, rnd);
            }
          }
          // 频层 2：反向旋转 -0.44 rad 细密高频雨滴（2×2 邻域）
          mat2 rotB = mat2(0.905, 0.426, -0.426, 0.905);
          vec2 uvB = (rotB * wp + vec2(7.3, -4.1)) * 2.05;
          vec2 idB = floor(uvB);
          vec2 gvB = fract(uvB);
          for (int dy = 0; dy <= 1; dy++) {
            for (int dx = 0; dx <= 1; dx++) {
              vec2 off = vec2(float(dx), float(dy)) - 0.5;
              vec2 cid = idB + off;
              vec2 jit = vec2(hash21(cid + vec2(11.4, 23.8)), hash21(cid + vec2(29.1, 13.5)));
              float rnd = hash21(cid + vec2(67.2, 31.4));
              float ph = fract(uRainTime * (0.85 + rnd * 0.65) + rnd * 9.42);
              float dist = length(gvB - (off + jit * 0.80));
              rippleAcc += smoothstep(0.026, 0.0, abs(dist - ph * 0.36)) * (1.0 - ph) * 0.58 * step(0.42, rnd);
            }
          }
          col += vec3(0.54, 0.76, 1.0) * min(rippleAcc, 1.35) * uRain * wetness * exposedRain * 0.36;
        }

        // 便利店青蓝 + 品红霓虹倒影（纵向拉长的水面高光柱）
        float wobble = sin(wp.y * 5.2 + uRainTime * 2.4) * 0.25 + (grain - 0.5) * 0.35;
        float cyanRef = exp(-pow((wp.x - 9.8 + wobble * 0.45) / 2.6, 2.0)) * exp(-pow((wp.y + 2.2) / 3.8, 2.0));
        float pinkRef = exp(-pow((wp.x - 13.0 - wobble * 0.4) / 2.1, 2.0)) * exp(-pow((wp.y + 2.0) / 3.5, 2.0));
        float neonGain = (0.28 + 0.56 * uNight + uNeonPulse * 0.42) * wetness;
        col += vec3(0.08, 0.78, 0.96) * cyanRef * neonGain * 0.52;
        col += vec3(0.96, 0.22, 0.58) * pinkRef * neonGain * 0.46;

        // 交通信号灯动态水面倒影（红/黄/绿实时变色，压抑过曝保持清晰水波色泽）
        float sigRef = exp(-pow((wp.x - 8.2 + wobble * 0.3) / 3.0, 2.0)) * exp(-pow((wp.y + 0.8) / 3.6, 2.0));
        col += uSignalColor * sigRef * uSignalPower * wetness * (0.36 + 0.42 * uNight) * 0.52;

        // V3 精修：定格浅蓝轿车左右分离双远光地面清透反光束（拆分为左右两道独立窄光带并压低强度 58%，确保黑白斑马线与双黄线清晰可见！）
        float beamDist = smoothstep(10.2, 9.2, wp.x) * smoothstep(2.2, 8.9, wp.x);
        float fwd = max(0.0, 9.5 - wp.x);
        float beamHalfW = 0.34 + fwd * 0.052;
        float zLeftCenter = -2.26 + fwd * 0.055;
        float zRightCenter = -0.82 + fwd * 0.105;
        float beamLeft = exp(-pow((wp.y - zLeftCenter) / beamHalfW, 2.0));
        float beamRight = exp(-pow((wp.y - zRightCenter) / beamHalfW, 2.0));
        float dualBeam = min(1.0, beamLeft + beamRight);
        // 压抑在黑色沥青暗带上的泛白，保留黑白斑马线强烈明暗反差
        float contrastGuard = mix(0.68, 0.92, clamp(zebra + yellowLane, 0.0, 1.0));
        vec3 headCol = mix(vec3(0.95, 0.94, 0.88), vec3(0.72, 0.91, 1.0), uFreeze);
        vec3 headAdd = headCol * beamDist * dualBeam * uHeadlightPower * (0.34 + 0.24 * wetness) * 0.42 * contrastGuard;
        col += min(headAdd, vec3(0.36));

        // 交互触发的霓虹青红雨面涟漪波纹（微交互③）
        float rdt = uTime - uRippleTime;
        if (rdt > 0.0 && rdt < 3.4) {
          float dist = length(wp - uRipplePos);
          float rad1 = rdt * 2.2;
          float rad2 = max(0.0, rdt - 0.35) * 1.9;
          float w1 = smoothstep(0.22, 0.0, abs(dist - rad1)) * (1.0 - rdt / 3.4);
          float w2 = smoothstep(0.18, 0.0, abs(dist - rad2)) * (1.0 - rdt / 3.4);
          col += vec3(0.22, 0.92, 1.0) * w1 * 1.15;
          col += vec3(0.98, 0.32, 0.68) * w2 * 0.95;
        }

        // 玩家踏上湿沥青时的细腻足畔微涟漪反光
        float pDist = length(wp - uPlayerPos);
        float footSheen = smoothstep(1.35, 0.0, pDist) * wetness;
        float footRing = smoothstep(0.09, 0.0, abs(pDist - fract(uTime * 0.85) * 1.1)) * (1.0 - fract(uTime * 0.85));
        col += vec3(0.55, 0.82, 1.0) * (footSheen * 0.16 + footRing * 0.25 * uRain);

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
          float frostPattern = (ring1 * 1.3 + ring2 * 0.9 + spokes * 0.75 + frostNoise * 0.45 * hex * 0.4) * uFreeze;
          col += vec3(0.46, 0.88, 1.0) * frostPattern * 1.15;
        }

        // 雷暴闪电高光
        col += vec3(0.58, 0.75, 1.0) * uFlash * wetness * 0.65;

        // 左边缘柔和淡入过渡（与教室地板自然融合）
        float leftEdge = smoothstep(-0.3, 1.6, wp.x);
        col = mix(vec3(0.14, 0.13, 0.16), col, leftEdge);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));

  const roadGeo = tracker.geo(new THREE.PlaneGeometry(26.4, 26.0, 48, 32));
  roadGeo.rotateX(-Math.PI * 0.5);
  const roadMesh = new THREE.Mesh(roadGeo, wetAsphaltMat);
  roadMesh.position.set(12.2, 0.004, 3.2);
  cityGroup.add(roadMesh);

  // 路沿石、倒角人行道缘石、透水混凝土铺装与黄色盲道砖（全挂混凝土/石材 PBR 法线）
  const concreteMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    map: sidewalkTileTex,
    color: 0x9aa5b4,
    roughness: 0.68,
    metalness: 0.06,
  }, {
    normalMap: sidewalkTileNorm,
    normalScale: 0.85,
    roughnessMap: resolvePbrRough('ashlar', 14, 2.2),
  })));
  const curbMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x7c8899,
    roughness: 0.56,
    metalness: 0.08,
  }, {
    normalMap: resolvePbrNormal('ashlar', 2.0, 0.6),
    normalScale: 0.95,
    roughnessMap: resolvePbrRough('ashlar', 2.0, 0.6),
  })));
  const concreteGutterMat = tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
    color: 0x475569,
    roughness: 0.52,
    metalness: 0.12,
  }, {
    normalMap: resolvePbrNormal('cobble', 10, 1.0),
    normalScale: 0.75,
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
    // 斑马线正对区域（x: 5.0 ~ 8.8）采用无障碍低坡倒角缘石
    const isCrosswalkCut = cx >= 5.0 && cx <= 8.8;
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
  const tactileGuideLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(19.2, 0.016, 0.42)), tactileStripMat);
  tactileGuideLine.position.set(11.8, 0.188, -4.18);
  tactileGuideLine.receiveShadow = true;
  // 斑马线正对入口加宽警示圆点盲道带
  const tactileWarningPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.6, 0.018, 0.72)), tactileDotMat);
  tactileWarningPad.position.set(7.0, 0.19, -3.86);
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

  // 路口双语反光指示牌（青槐通·十字路口，带双抱箍不锈钢背架）
  const roadSignPlate = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.82, 0.46, 0.06)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: roadSignTex,
      emissiveMap: roadSignTex,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.25,
    }))
  );
  roadSignPlate.position.set(1.32, 6.26, 0.14);
  const signRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.51, 0.04)), alumMat);
  signRim.position.set(1.32, 6.26, 0.11);
  [0.72, 1.92].forEach((bx) => {
    const clamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.42, 0.16)), darkMetalMat);
    clamp.position.set(bx, 6.08, 0.06);
    trafficGroup.add(clamp);
  });
  trafficGroup.add(signRim, roadSignPlate);

  // 三色主交通信号灯箱（钢吊装抱箍 + 背面加强筋 + 独立加深防眩斜切遮阳罩）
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
      map: worldTex.glowDisc(),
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

  // 杆侧精雕金属信号控制箱（严格坐落于人行道顶面 y = 0.18, z = -4.14 <= -3.75；含喷漆编号门板、45°黑黄警示带、金属门锁与散热百叶）
  const controlBox = new THREE.Group();
  controlBox.name = 'prologue_traffic_control_box';
  controlBox.position.set(-0.62, 0.74, -0.04);
  const boxPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.16, 0.54)), rawConcreteMat);
  boxPlinth.position.y = -0.66;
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

  // 24H 便利店底座 + 上方 3 层写实东京商住大厦（彻底告别孤立平顶方盒，后缩店身形成真实内凹高亮发光橱窗！）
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
  // 后缩主墙体至 z = -0.15（前表面位于 z = +1.55），让发光大橱窗（z = +1.715）完整清晰外显于壁龛框中！
  const storeBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.9, 4.35, 3.4)), storeShellMat);
  storeBody.name = 'prologue_24h_store_body';
  storeBody.position.set(0, 2.175, -0.15);
  storeGroup.add(storeBody);

  // 两侧实体门框砖柱与顶部门头结构梁（包裹内凹发光便利店大橱窗）
  [-4.28, 4.28].forEach((px) => {
    const sidePier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 4.35, 0.36)), storeShellMat);
    sidePier.position.set(px, 2.175, 1.66);
    storeGroup.add(sidePier);
  });
  const fasciaBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.94, 0.24, 0.34)), darkMetalMat);
  fasciaBeam.position.set(0, 3.06, 1.66);
  storeGroup.add(fasciaBeam);

  // 顶部发亮霓虹灯箱招牌 + 不锈钢金属包边框（清晰高悬于雨棚之上，零拉杆穿切文字！）
  const storeSignMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: storeSignTex,
    emissiveMap: storeSignTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.78,
    roughness: 0.24,
  }));
  const storeSignBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.08, 1.20, 0.30)), darkMetalMat);
  storeSignBox.position.set(0, 3.74, 1.64);
  const storeSignMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.95, 1.08, 0.34)), storeSignMat);
  storeSignMesh.position.set(0, 3.74, 1.68);
  storeGroup.add(storeSignBox, storeSignMesh);

  // 招牌上方细品红霓虹灯管
  const neonTubeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe11d48 }));
  const neonTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 8.7, 8)), neonTubeMat);
  neonTube.rotation.z = Math.PI * 0.5;
  neonTube.position.set(0, 4.36, 1.82);
  storeGroup.add(neonTube);

  // 清晰外显的 1024×512 温暖发光便利店大橱窗（z = +1.715，完整位于店体前表面 z = +1.55 之前！）
  const storeWindowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: storeWindowTex,
    emissiveMap: storeWindowTex,
    emissive: 0xfff8ea,
    emissiveIntensity: 0.68,
    roughness: 0.14,
    metalness: 0.15,
  }));
  const storeWindow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(8.16, 2.86)), storeWindowMat);
  storeWindow.name = 'prologue_24h_store_window';
  storeWindow.position.set(0, 1.54, 1.715);
  storeGroup.add(storeWindow);

  // 立体铝合金橱窗竖梃与自动门门楣（紧贴橱窗前缘 z = 1.76，与 near.js z = -5.42 门柱无缝齐平）
  [-4.08, -2.05, -0.78, 0.78, 2.05, 4.08].forEach((mx) => {
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 2.94, 0.10)), alumMat);
    mullion.position.set(mx, 1.54, 1.755);
    storeGroup.add(mullion);
  });
  const doorHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.14, 0.14)), darkMetalMat);
  doorHeader.position.set(0, 2.54, 1.77);
  const doorSensor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.055, 0.08)), darkMetalMat);
  doorSensor.position.set(0, 2.63, 1.84);
  storeGroup.add(doorHeader, doorSensor);

  // 便利店精雕玻璃金属悬挑雨棚 + 檐下钢结构悬臂托架与柔和照明灯条（完全锚固于 y <= 3.06 梁下，零斜杆切过 24H 招牌字！）
  const awningFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.06, 0.10, 1.08)), darkMetalMat);
  awningFrame.position.set(0, 3.02, 2.18);
  const awningGlass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.88, 0.036, 0.96)), glassCanopyMat);
  awningGlass.position.set(0, 3.07, 2.18);
  const awningLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.10, 0.12, 0.07)), alumMat);
  awningLip.position.set(0, 3.02, 2.71);
  const underCanopyLed = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(7.8, 0.025, 0.08)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff7e6 }))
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
      map: worldTex.glowDisc(),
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

  // 便利店旁精雕东京双联自动贩卖机（3D 凹进灯箱框 + 小雨檐 + 取物凹槽 + 旁侧饮料瓶回收箱）
  const vendingGroup = new THREE.Group();
  vendingGroup.position.set(16.25, 0.18, -5.65);
  const vendMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: vendingTex,
    emissiveMap: vendingTex,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.52,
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
  const vendPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.10, 0.84)), darkMetalMat);
  vendPlinth.position.y = 0.05;
  const vendBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 2.04, 0.78)), vendShellMat);
  vendBody.position.y = 1.10;
  const vendFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.96, 1.88)), vendMat);
  vendFront.position.set(0, 1.12, 0.398);
  // 3D 凸出外边框与顶部小防雨檐
  const vendHood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.07, 0.94)), darkMetalMat);
  vendHood.position.set(0, 2.15, 0.08);
  [-0.52, 0.52].forEach((vx) => {
    const vTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.04, 0.08)), darkMetalMat);
    vTrim.position.set(vx, 1.10, 0.41);
    vendingGroup.add(vTrim);
  });
  // 取物口深凹暗框 + 投币按钮面板 + 冷热 LED 细条
  const vendPickupFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.28, 0.06)), darkMetalMat);
  vendPickupFlap.position.set(0, 0.42, 0.41);
  const vendWarmBar = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.36, 0.032, 0.03)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf43f5e }))
  );
  vendWarmBar.position.set(-0.22, 0.88, 0.41);
  const vendColdBar = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.36, 0.032, 0.03)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  vendColdBar.position.set(0.22, 0.88, 0.41);
  // 旁侧饮料空瓶分类回收箱
  const binBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.84, 0.48)), concreteMat);
  binBody.position.set(0.84, 0.42, 0.05);
  const binTop = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.48, 0.14, 0.50)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42 }))
  );
  binTop.position.set(0.84, 0.89, 0.05);
  const binHole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12)), darkMetalMat);
  binHole.position.set(0.84, 0.96, 0.08);
  vendingGroup.add(vendPlinth, vendBody, vendFront, vendHood, vendPickupFlap, vendWarmBar, vendColdBar, binBody, binTop, binHole);
  cityGroup.add(vendingGroup);

  // 街角东京蓝白人行横道反光交通路牌（位于斑马线东侧人行道 x: 10.1, z: -3.72）
  const streetSignGroup = new THREE.Group();
  streetSignGroup.position.set(10.15, 0.18, -3.72);
  const signPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 3.05, 10)), alumMat);
  signPost.position.y = 1.525;
  const signFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.11, 0.08, 8)), steelPoleMat);
  signFoot.position.y = 0.04;
  const signBoard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.56, 0.56, 0.036)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: crosswalkSignTex,
      emissiveMap: crosswalkSignTex,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.22,
      roughness: 0.3,
      metalness: 0.25,
    }))
  );
  signBoard.position.set(0, 2.72, 0.04);
  const signBackRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.60, 0.025)), alumMat);
  signBackRim.position.set(0, 2.72, 0.02);
  streetSignGroup.add(signFoot, signPost, signBackRim, signBoard);
  cityGroup.add(streetSignGroup);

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

  // 精雕现代日本红色双投口邮筒（圆拱防雨顶罩 + 双投信口 + 清晰白色「〒」徽标与取信时刻表）
  const postboxGroup = new THREE.Group();
  postboxGroup.position.set(4.15, 0.18, -3.95);
  const postRedMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.22,
    metalness: 0.26,
    clearcoat: 0.90,
  }));
  const pbPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.18, 0.07, 12)), steelPoleMat);
  pbPlinth.position.y = 0.035;
  const pbLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.125, 0.58, 12)), darkMetalMat);
  pbLeg.position.y = 0.34;
  const pbBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.72, 0.42)), postRedMat);
  pbBox.position.y = 0.96;
  // 圆拱一体防雨顶帽（沿 X 拱起，前后带防雨挑檐）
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
  pbCap.position.set(0, 1.31, 0.02);
  // 双联防雨不锈钢投信口（左：普通信件 / 右：速达大型）
  [-0.12, 0.12].forEach((sx) => {
    const slotRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.055, 0.03)), darkMetalMat);
    slotRecess.position.set(sx, 1.21, 0.214);
    const slotLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.024, 0.06)), alumMat);
    slotLip.position.set(sx, 1.245, 0.232);
    slotLip.rotation.x = 0.32;
    postboxGroup.add(slotRecess, slotLip);
  });
  // 正面清晰「〒」徽标与取集时刻铭牌贴图
  const pbFrontBadge = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.42, 0.46)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: postboxFrontTex, roughness: 0.32, metalness: 0.12 }))
  );
  pbFrontBadge.position.set(0, 0.90, 0.213);
  postboxGroup.add(pbPlinth, pbLeg, pbBox, pbCap, pbFrontBadge);
  cityGroup.add(postboxGroup);

  // 精雕东京人行道白色防撞护栏（两端弯管顺滑折向下接地闭环，彻底告别悬空米奇耳朵！）
  const whiteRailMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.26,
    metalness: 0.32,
    clearcoat: 0.82,
  }));
  const railReflectMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  const railPostGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.66, 10));
  const railFootGeo = tracker.geo(new THREE.CylinderGeometry(0.072, 0.082, 0.048, 8));
  const railBandGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.075, 10));
  const railSpindleGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6));
  const railElbowGeo = tracker.geo(new THREE.TorusGeometry(0.10, 0.030, 8, 12, Math.PI * 0.5));

  function addGuardRail(startX, count) {
    const segStep = 1.38;
    const endX = startX + (count - 1) * segStep;
    for (let i = 0; i < count; i++) {
      const gx = startX + i * segStep;
      const isEnd = i === 0 || i === count - 1;
      const foot = new THREE.Mesh(railFootGeo, steelPoleMat);
      foot.position.set(gx, 0.204, -3.56);
      const postH = isEnd ? 0.66 : 0.76;
      const post = new THREE.Mesh(
        isEnd ? railPostGeo : tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, postH, 10)),
        whiteRailMat
      );
      post.position.set(gx, 0.18 + postH * 0.5, -3.56);
      const refBand = new THREE.Mesh(railBandGeo, railReflectMat);
      refBand.position.set(gx, 0.76, -3.56);
      cityGroup.add(foot, post, refBand);

      if (i < count - 1) {
        // 顶部横管（首尾各内缩 0.10m 与两端下弯肘管严丝合缝闭环）
        const segStart = i === 0 ? gx + 0.10 : gx;
        const segEnd = i === count - 2 ? gx + segStep - 0.10 : gx + segStep;
        const topLen = segEnd - segStart;
        const topBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.030, topLen, 8)), whiteRailMat);
        topBar.rotation.z = Math.PI * 0.5;
        topBar.position.set((segStart + segEnd) * 0.5, 0.94, -3.56);
        const lowBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, segStep, 8)), whiteRailMat);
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
    leftElbow.rotation.z = Math.PI * 0.5; // 弧段由 (+0, +0.10) 平顺弯折至 (-0.10, 0) 接住左端柱
    const rightElbow = new THREE.Mesh(railElbowGeo, whiteRailMat);
    rightElbow.position.set(endX - 0.10, 0.84, -3.56); // 弧段由 (+0.10, 0) 平顺弯折至 (0, +0.10) 接住右端柱
    cityGroup.add(leftElbow, rightElbow);
  }
  addGuardRail(2.1, 3);
  addGuardRail(13.8, 4);

  // 现代混凝土电线杆（左杆移至建筑接缝 x = 1.25 让出完整 BAKERY 门面视野！）+ 流线弯臂路灯 + 悬垂电线
  const utilPolePositions = [[1.25, -4.65], [17.4, -5.1]];
  const streetLampHalos = [];
  const insulatorMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.1 }));
  utilPolePositions.forEach(([ux, uz], idx) => {
    const up = new THREE.Group();
    up.position.set(ux, 0.18, uz);
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.17, 7.8, 12)), rawConcreteMat);
    shaft.position.y = 3.9;
    const poleBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.165, 0.172, 0.42, 12)), railReflectMat);
    poleBand.position.y = 1.45;
    const cross1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.08, 0.08)), steelPoleMat);
    cross1.position.y = 7.15;
    const cross2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.07, 0.07)), steelPoleMat);
    cross2.position.y = 6.55;
    // 横担瓷瓶绝缘子
    [-0.72, -0.36, 0.36, 0.72].forEach((ix) => {
      const ins = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.04, 0.12, 8)), insulatorMat);
      ins.position.set(ix, 7.25, 0);
      up.add(ins);
    });
    const transformer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 12)), steelPoleMat);
    transformer.position.set(idx === 0 ? -0.28 : 0.28, 5.4, 0);
    const transCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 12)), darkMetalMat);
    transCap.position.set(idx === 0 ? -0.28 : 0.28, 5.79, 0);

    // 优雅流线弯管灯臂 + 现代铝合金 LED 路灯壳 + 暖橙发光面与灯晕
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 4.95, 0.08),
      new THREE.Vector3(0, 5.48, 0.42),
      new THREE.Vector3(0, 5.72, 1.02),
      new THREE.Vector3(0, 5.66, 1.38),
    ]);
    const lArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.032, 8, false)), alumMat);
    const lShell = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.09, 0.56)), alumMat);
    lShell.position.set(0, 5.68, 1.44);
    const lHead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.28, 0.04, 0.44)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff3d1, emissive: 0xffc66e, emissiveIntensity: 2.2 }))
    );
    lHead.position.set(0, 5.62, 1.44);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcc78,
      transparent: true,
      opacity: 0.62,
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

  // 跨越雨夜天际线的微垂电线（与移位后的电线杆精准衔接）
  const wireMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x111827 }));
  [7.15, 6.55].forEach((wy, wi) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.25, wy + 0.18, -4.65 + wi * 0.25),
      new THREE.Vector3(9.35, wy - 0.58, -4.88 + wi * 0.20),
      new THREE.Vector3(17.4, wy + 0.18, -5.10 + wi * 0.25),
    ]);
    const wire = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 20, 0.016, 4, false)), wireMat);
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
      // 檐下极简铁艺支撑托臂（不向上伸出遮挡门头招牌）
      [-w * 0.36, w * 0.36].forEach((sx) => {
        const bracket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.68, 6)), darkMetalMat);
        bracket.position.set(sx, 2.64, frontZ + 0.36);
        bracket.rotation.x = -1.10;
        bg.add(bracket);
      });

      // 独立背光 3D 门头招牌灯箱：精准高悬于雨棚之上 y ∈ [3.14, 3.82]，100% 完整呈现「青槐珈琲 · BAKERY」/「星霜堂书房 · BOOKS」！
      if (shopSignTex) {
        const signMat = tracker.mat(new THREE.MeshStandardMaterial({
          map: shopSignTex,
          emissiveMap: shopSignTex,
          emissive: 0xfff8eb,
          emissiveIntensity: 0.68,
          roughness: 0.24,
          metalness: 0.12,
        }));
        shopWindowMats.push(signMat);
        const signFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.16, 0.72, 0.20)), darkMetalMat);
        signFrame.position.set(0, 3.48, frontZ + 0.14);
        const signPlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w - 0.28, 0.62)), signMat);
        signPlate.position.set(0, 3.48, frontZ + 0.25);
        bg.add(signFrame, signPlate);
      }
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

  // 临街中景商业大厦 + 远景东京天际线高层群（零侵入左翼教室，层次分明，招牌与幕墙 1:1 精准对齐）
  const towerSpecs = [
    { x: 3.1,  z: -12.6, w: 4.4, h: 12.6, d: 3.6, floors: 4, bays: 3, warmStone: true,  useCurtainA: true,  shopTex: cafeShopTex, shopSignTex: cafeSignTex, awningHex: 0x7c2d12, hasAntenna: false, hasWaterTank: true,  seed: 4117 },
    { x: 19.8, z: -10.4, w: 4.8, h: 15.6, d: 3.8, floors: 5, bays: 4, warmStone: false, useCurtainA: false, shopTex: bookShopTex, shopSignTex: bookSignTex, awningHex: 0x1e3a8a, hasAntenna: true,  hasWaterTank: false, seed: 4231 },
    { x: 6.8,  z: -17.8, w: 4.8, h: 17.4, d: 4.0, floors: 6, bays: 4, warmStone: false, useCurtainA: true,  shopTex: null,        shopSignTex: null,        awningHex: 0x1d4ed8, hasAntenna: true,  hasWaterTank: true,  seed: 4397 },
    { x: 12.2, z: -20.6, w: 5.6, h: 21.2, d: 4.4, floors: 7, bays: 5, warmStone: false, useCurtainA: false, shopTex: null,        shopSignTex: null,        awningHex: 0x1d4ed8, hasAntenna: true,  hasWaterTank: false, seed: 4519 },
    { x: 17.6, z: -18.2, w: 4.4, h: 16.4, d: 3.8, floors: 5, bays: 4, warmStone: true,  useCurtainA: true,  shopTex: null,        shopSignTex: null,        awningHex: 0x1d4ed8, hasAntenna: false, hasWaterTank: true,  seed: 4651 },
    { x: 24.4, z: -17.2, w: 5.0, h: 18.6, d: 4.2, floors: 6, bays: 4, warmStone: false, useCurtainA: false, shopTex: null,        shopSignTex: null,        awningHex: 0x1d4ed8, hasAntenna: true,  hasWaterTank: true,  seed: 4783 },
    { x: -0.4, z: -19.8, w: 3.6, h: 11.4, d: 3.4, floors: 4, bays: 3, warmStone: true,  useCurtainA: true,  shopTex: null,        shopSignTex: null,        awningHex: 0x1d4ed8, hasAntenna: false, hasWaterTank: false, seed: 4919 },
  ];
  towerSpecs.forEach((ts) => buildTokyoBuilding(ts));

  // 临街大厦侧挂纵式霓虹招牌（「青槐夜街」——下移至安全视域避开右上角 HUD 遮挡，配金属支架，压低自发光防过曝）
  const bladeNeonMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bladeNeonTex,
    emissiveMap: bladeNeonTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.78,
    roughness: 0.25,
  }));
  const bladeNeon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 2.65, 0.22)), bladeNeonMat);
  bladeNeon.position.set(5.55, 5.15, -10.75);
  const bladeMountA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.08, 0.10)), darkMetalMat);
  bladeMountA.position.set(5.05, 5.95, -10.75);
  const bladeMountB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.08, 0.10)), darkMetalMat);
  bladeMountB.position.set(5.05, 4.35, -10.75);
  skylineGroup.add(bladeNeon, bladeMountA, bladeMountB);

  // ---------- H. 精雕现代日系三厢流线浅蓝轿车（倒角 ExtrudeGeometry 流线车身 + 溜背座舱/ABC柱 + 凹进轮拱 + 五辐合金轮毂 + 日系白绿车牌 + 电影级双远光体积光锥） ----------
  const carBaseX = 11.45;
  const carGroup = new THREE.Group();
  carGroup.name = 'prologue_sedan';
  carGroup.position.set(carBaseX, 0, -1.55);
  carGroup.rotation.y = 0.08;
  cityGroup.add(carGroup);

  const carBodyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x5c8dc4,
    emissive: 0x162d4d,
    emissiveIntensity: 0.28,
    roughness: 0.20,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));
  const carGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x162c48,
    emissive: 0x0c1e36,
    emissiveIntensity: 0.22,
    roughness: 0.05,
    metalness: 0.42,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));
  const carTrimBlackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.44,
    metalness: 0.48,
  }));
  const chromeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6eef8, roughness: 0.16, metalness: 0.94 }));
  const alloyMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.88 }));
  const grilleDarkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.62, metalness: 0.35 }));
  const tireMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.86 }));

  // 1. 倒角 ExtrudeGeometry 流线型三厢轿车下车身（含流畅下斜引擎盖、后备箱小鸭尾与前后真实半圆轮拱镂空！）
  const lowerProfile = new THREE.Shape();
  lowerProfile.moveTo(-1.96, 0.22);
  lowerProfile.quadraticCurveTo(-2.08, 0.38, -2.02, 0.66);
  lowerProfile.quadraticCurveTo(-1.94, 0.78, -1.72, 0.82);
  lowerProfile.lineTo(-0.56, 0.94);
  lowerProfile.lineTo(1.80, 0.98);
  lowerProfile.lineTo(2.44, 0.95);
  lowerProfile.quadraticCurveTo(2.58, 0.91, 2.58, 0.62);
  lowerProfile.quadraticCurveTo(2.56, 0.30, 2.44, 0.25);
  lowerProfile.lineTo(1.98, 0.24);
  // 后轮拱圆弧镂空（圆心 x = 1.55, y = 0.36, R = 0.415）
  for (let i = 0; i <= 12; i++) {
    const a = -0.22 + (i / 12) * (Math.PI + 0.44);
    const ax = 1.55 + Math.cos(a) * 0.415;
    const ay = Math.max(0.22, 0.36 + Math.sin(a) * 0.415);
    lowerProfile.lineTo(ax, ay);
  }
  lowerProfile.lineTo(-0.58, 0.22);
  // 前轮拱圆弧镂空（圆心 x = -1.00, y = 0.36, R = 0.415）
  for (let i = 0; i <= 12; i++) {
    const a = -0.22 + (i / 12) * (Math.PI + 0.44);
    const ax = -1.00 + Math.cos(a) * 0.415;
    const ay = Math.max(0.22, 0.36 + Math.sin(a) * 0.415);
    lowerProfile.lineTo(ax, ay);
  }
  lowerProfile.closePath();

  const lowerBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(lowerProfile, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.085,
    bevelSize: 0.06,
    bevelSegments: 4,
  }));
  lowerBodyGeo.translate(0, 0, -0.86);
  const lowerBodyMesh = new THREE.Mesh(lowerBodyGeo, carBodyMat);
  carGroup.add(lowerBodyMesh);

  // 2. 内收流线型座舱顶棚（带倾斜前风挡、优雅拱顶与快背后窗轮廓，比下车身腰线更收窄尽显真实轿车比例！）
  const cabinProfile = new THREE.Shape();
  cabinProfile.moveTo(-0.52, 0.88);
  cabinProfile.lineTo(0.16, 1.43);
  cabinProfile.quadraticCurveTo(0.62, 1.50, 1.06, 1.46);
  cabinProfile.lineTo(1.86, 0.94);
  cabinProfile.lineTo(1.86, 0.88);
  cabinProfile.closePath();
  const cabinGeo = tracker.geo(new THREE.ExtrudeGeometry(cabinProfile, {
    depth: 1.38,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.055,
    bevelSegments: 4,
  }));
  cabinGeo.translate(0, 0, -0.69);
  const cabinMesh = new THREE.Mesh(cabinGeo, carBodyMat);
  carGroup.add(cabinMesh);

  // 前后倾斜夹胶玻璃（宽 1.28m 沿车宽 Z、斜高 0.78m/0.84m 精准贴合座舱外倒角法线，零 Z-fighting！）+ A/B/C 柱窗框与镀铬窗边饰条
  const frontGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.28, 0.78)), carGlassMat);
  frontGlass.rotation.y = -Math.PI * 0.5;
  const frontGlassPivot = new THREE.Group();
  frontGlassPivot.position.set(-0.222, 1.206, 0);
  frontGlassPivot.rotation.z = -0.89;
  frontGlassPivot.add(frontGlass);

  // 左右前挡 A 柱立体包框
  [-0.67, 0.67].forEach((az) => {
    const aPillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.86, 0.075)), carBodyMat);
    aPillar.position.set(-0.20, 1.18, az);
    aPillar.rotation.z = -0.89;
    const cPillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.92, 0.085)), carBodyMat);
    cPillar.position.set(1.48, 1.22, az);
    cPillar.rotation.z = 0.99;
    carGroup.add(aPillar, cPillar);
  });

  const rearGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.26, 0.84)), carGlassMat);
  rearGlass.rotation.y = Math.PI * 0.5;
  const rearGlassPivot = new THREE.Group();
  rearGlassPivot.position.set(1.496, 1.254, 0);
  rearGlassPivot.rotation.z = 0.99;
  rearGlassPivot.add(rearGlass);
  carGroup.add(frontGlassPivot, rearGlassPivot);

  // 两侧车窗多边形玻璃 + 亮黑 B 柱隔框 + 镀铬下窗线饰条 + 门把手
  const sideWinShape = new THREE.Shape();
  sideWinShape.moveTo(-0.34, 0.98);
  sideWinShape.lineTo(0.20, 1.39);
  sideWinShape.lineTo(1.02, 1.40);
  sideWinShape.lineTo(1.66, 0.99);
  sideWinShape.closePath();
  const sideWinGeo = tracker.geo(new THREE.ShapeGeometry(sideWinShape));
  [-0.770, 0.770].forEach((sz) => {
    const sWin = new THREE.Mesh(sideWinGeo, carGlassMat);
    sWin.position.z = sz;
    if (sz < 0) sWin.rotation.y = Math.PI;
    // B 柱立框与车窗镀铬腰线
    const bPillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.44, 0.032)), carTrimBlackMat);
    bPillar.position.set(0.60, 1.19, sz * 1.006);
    const beltChrome = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.024, 0.026)), chromeMat);
    beltChrome.position.set(0.66, 0.965, sz * 1.012);
    const skirtTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.045, 0.04)), carTrimBlackMat);
    skirtTrim.position.set(0.28, 0.23, sz > 0 ? 0.935 : -0.935);
    // 前后镀铬门把手
    [0.24, 1.06].forEach((hx) => {
      const handle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.028, 0.032)), chromeMat);
      handle.position.set(hx, 0.85, sz > 0 ? 0.945 : -0.945);
      carGroup.add(handle);
    });
    carGroup.add(sWin, bPillar, beltChrome, skirtTrim);
  });

  // 前风挡双雨刮器（贴合风挡下缘雨刮槽）
  [-0.24, 0.26].forEach((wz) => {
    const wiperArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.020, 0.44)), carTrimBlackMat);
    wiperArm.position.set(-0.50, 0.985, wz);
    wiperArm.rotation.y = 0.24;
    wiperArm.rotation.z = -0.32;
    carGroup.add(wiperArm);
  });

  // 流线型双色后视镜（细斜镜脚 + 弧形流线罩壳 + 银白转向灯条）
  [-1, 1].forEach((side) => {
    const mGrp = new THREE.Group();
    mGrp.position.set(-0.28, 0.99, side * 0.88);
    const stalk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.05, 0.11)), carTrimBlackMat);
    stalk.position.set(0, -0.02, side * 0.03);
    const shell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 10, 8)), carBodyMat);
    shell.scale.set(1.25, 0.78, 1.35);
    shell.position.set(0.02, 0.02, side * 0.11);
    const signalStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.02, 0.018, 0.14)), chromeMat);
    signalStrip.position.set(-0.085, 0.02, side * 0.11);
    mGrp.add(stalk, shell, signalStrip);
    carGroup.add(mGrp);
  });

  // 3. 精细现代日系轿车前脸：深黑凹进六边形进气格栅 + 镀铬翼形中网 + 中央徽标 + 下进气坝 + 白绿日系车牌（品川 302 さ 51-28）
  const grille = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.25, 0.88)), grilleDarkMat);
  grille.position.set(-2.03, 0.61, 0);
  const grilleTopBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.030, 0.94)), chromeMat);
  grilleTopBar.position.set(-2.065, 0.735, 0);
  const grilleBotBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.026, 0.84)), chromeMat);
  grilleBotBar.position.set(-2.065, 0.485, 0);
  [0.54, 0.61, 0.68].forEach((gy) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.035, 0.015, 0.84)), chromeMat);
    slat.position.set(-2.072, gy, 0);
    carGroup.add(slat);
  });
  const carEmblem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.035, 14)), chromeMat);
  carEmblem.rotation.z = Math.PI * 0.5;
  carEmblem.position.set(-2.085, 0.62, 0);
  const lowerIntake = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.13, 1.32)), grilleDarkMat);
  lowerIntake.position.set(-2.02, 0.34, 0);

  // 日本写实白底绿字号牌（CanvasTexture）
  const plateFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.185, 0.38)), chromeMat);
  plateFrame.position.set(-2.07, 0.36, 0);
  const licensePlate = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.36, 0.17)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: licensePlateTex, roughness: 0.34, metalness: 0.12 }))
  );
  licensePlate.rotation.y = -Math.PI * 0.5;
  licensePlate.position.set(-2.088, 0.36, 0);
  carGroup.add(grille, grilleTopBar, grilleBotBar, carEmblem, lowerIntake, plateFrame, licensePlate);

  // 车尾 LED 贯穿式尾灯 + 双边镀铬排气尾喉
  const tailMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
  [-0.66, 0.66].forEach((tz) => {
    const tail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.13, 0.36)), tailMat);
    tail.position.set(2.61, 0.78, tz);
    const exhaust = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 0.12, 10)), chromeMat);
    exhaust.rotation.z = Math.PI * 0.5;
    exhaust.position.set(2.58, 0.28, tz * 0.78);
    carGroup.add(tail, exhaust);
  });
  const tailBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.035, 1.24)), tailMat);
  tailBar.position.set(2.61, 0.78, 0);
  carGroup.add(tailBar);

  // 4. 凹进深黑轮罩腔 + 弧形黑边轮眉 + 4 只倒角圆肩橡胶轮胎与五辐铝合金轮毂！
  [-1.00, 1.55].forEach((ax) => {
    const wellDrum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.395, 0.395, 1.70, 16)), grilleDarkMat);
    wellDrum.rotation.x = Math.PI * 0.5;
    wellDrum.position.set(ax, 0.36, 0);
    carGroup.add(wellDrum);
    [-0.935, 0.935].forEach((az) => {
      const archLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.415, 0.022, 6, 16, Math.PI)), carTrimBlackMat);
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

  // 5. 电影级雨夜穿透双远光灯芯与高可见度双独立渐变体积光锥（清晰划破雨夜却绝不过曝洗白斑马线！）
  const headlightCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfffef8 }));
  const headlightDrlMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xcbeeff }));
  const headlightHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff4dd,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 外层清晰雨夜体积光锥 Shader（柔和菲涅尔 + 暖白/冰青双态 + 细腻雨丝散射，电影感十足且保全斑马线反差）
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
      uColor: { value: new THREE.Color(0xfff1d2) },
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
        float fresnel = pow(ndv, 1.25);
        // vUv.y = 1.0 贴近灯芯，0.0 射向斑马线远端顺滑淡出
        float distFade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.93, vUv.y);
        float hotCore = pow(vUv.y, 2.2) * 0.34;
        // 细腻斜向雨幕散射条纹（时间冻结时静止！）
        float rainScatter = 0.82 + 0.18 * sin(vUv.y * 30.0 + vUv.x * 24.0 - uRainTime * 10.5) * (0.35 + uRain * 0.65);
        float pulse = 0.96 + 0.04 * sin(uTime * 12.0);
        vec3 freezeTint = vec3(0.62, 0.90, 1.0);
        vec3 col = mix(uColor, freezeTint, uFreeze * 0.78) + vec3(0.24, 0.28, 0.34) * hotCore;
        float alpha = fresnel * distFade * rainScatter * pulse * (0.26 + uRain * 0.14 + uFreeze * 0.14) * uIntensity;
        gl_FragColor = vec4(col * (0.86 + uFreeze * 0.22), clamp(alpha, 0.0, 0.54));
      }
    `,
  }));

  // 内层锐利高亮双光轴 Shader（两束独立锐利灯芯射线，立体划破雨夜）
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
      uColor: { value: new THREE.Color(0xfff9ea) },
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
        float fresnel = pow(abs(dot(normalize(vNormalV), V)), 1.45);
        float distFade = smoothstep(0.0, 0.86, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        float rainScatter = 0.86 + 0.14 * sin(vUv.y * 34.0 - uRainTime * 11.0) * (0.3 + uRain * 0.7);
        vec3 freezeTint = vec3(0.72, 0.95, 1.0);
        vec3 col = mix(uColor, freezeTint, uFreeze * 0.78);
        float alpha = fresnel * distFade * rainScatter * (0.30 + uRain * 0.12 + uFreeze * 0.14) * uIntensity;
        gl_FragColor = vec4(col * (0.94 + uFreeze * 0.22), clamp(alpha, 0.0, 0.58));
      }
    `,
  }));

  const beamConeGeo = tracker.geo(new THREE.CylinderGeometry(0.115, 0.94, 9.6, 22, 1, true));
  beamConeGeo.translate(0, -4.8, 0);
  beamConeGeo.rotateZ(-Math.PI * 0.5);

  const beamCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.058, 0.38, 7.6, 16, 1, true));
  beamCoreGeo.translate(0, -3.8, 0);
  beamCoreGeo.rotateZ(-Math.PI * 0.5);

  const headlightCones = [];
  const headlightHalos = [];
  [-0.66, 0.66].forEach((hz) => {
    const lampBezel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.18, 0.38)), grilleDarkMat);
    lampBezel.position.set(-1.98, 0.67, hz);
    lampBezel.rotation.y = hz > 0 ? -0.14 : 0.14;
    const bulbHousing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.14, 0.32)), chromeMat);
    bulbHousing.position.set(-2.01, 0.67, hz);
    bulbHousing.rotation.y = hz > 0 ? -0.14 : 0.14;
    const bulb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 14)), headlightCoreMat);
    bulb.rotation.z = Math.PI * 0.5;
    bulb.position.set(-2.055, 0.67, hz + (hz > 0 ? 0.05 : -0.05));
    const innerLens = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.045, 12)), headlightCoreMat);
    innerLens.rotation.z = Math.PI * 0.5;
    innerLens.position.set(-2.055, 0.665, hz + (hz > 0 ? -0.07 : 0.07));
    const drlStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.020, 0.34)), headlightDrlMat);
    drlStrip.position.set(-2.06, 0.745, hz);

    const halo = new THREE.Sprite(headlightHaloMat);
    halo.position.set(-2.10, 0.67, hz);
    halo.scale.set(1.18, 0.94, 1);

    const cone = new THREE.Mesh(beamConeGeo, headlightBeamMat);
    cone.position.set(-2.06, 0.67, hz);
    cone.rotation.set(0, hz > 0 ? 0.024 : -0.024, 0.026);
    const coreCone = new THREE.Mesh(beamCoreGeo, headlightCoreBeamMat);
    coreCone.position.set(-2.06, 0.67, hz);
    coreCone.rotation.set(0, hz > 0 ? 0.024 : -0.024, 0.022);

    carGroup.add(lampBezel, bulbHousing, bulb, innerLens, drlStrip, halo, cone, coreCone);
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
    emissiveIntensity: 1.35,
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

  // 右前外缘统一风格暗钢防撞柱（精准退至道路两侧画框外缘 x = 2.65 & 14.85, z = 4.35，完全不切割斑马线！）
  const bollardMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x18202c, roughness: 0.36, metalness: 0.80 }));
  const reflectorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4c67a,
    emissive: 0xe5a24a,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.35,
  }));
  [2.65, 14.85].forEach((bx) => {
    const baseFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.12, 0.055, 10)), steelPoleMat);
    baseFlange.position.set(bx, 0.028, 4.35);
    const bol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.060, 0.82, 10)), bollardMat);
    bol.position.set(bx, 0.44, 4.35);
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 10, 8)), chromeMat);
    cap.position.set(bx, 0.85, 4.35);
    const refRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.058, 0.085, 10)), reflectorMat);
    refRing.position.set(bx, 0.68, 4.35);
    fgGroup.add(baseFlange, bol, cap, refRing);
  });

  // 窗外远景外围弯曲延伸枝干与叶冠占位（严格位于玻璃窗外侧 z = -11.4，绝不穿进教室屋顶与玻璃窗）
  addCurvedLimb(fgGroup, [
    [-4.2, 4.35, -11.45],
    [-3.1, 4.88, -11.38],
    [-2.1, 5.18, -11.35],
  ], 0.11, 0.045, 10, 7);
  const fgLeafBlob = new THREE.Mesh(
    tracker.geo(new THREE.IcosahedronGeometry(0.82, 1)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e5c34, roughness: 0.85, flatShading: true }))
  );
  fgLeafBlob.position.set(-2.2, 5.2, -11.4);
  fgLeafBlob.scale.set(1.4, 0.65, 0.8);
  fgGroup.add(fgLeafBlob);

  // =========================================================================
  // 四、精选 5 盏动态主光源（性能丝滑，兼顾暖夕阳与冷霓虹戏剧对比）
  // =========================================================================
  const sunsetClassroomLight = new THREE.PointLight(0xffa952, 3.6, 18, 1.5);
  sunsetClassroomLight.position.set(-6.8, 4.1, -1.6);

  const riftLight = new THREE.PointLight(0x38bdf8, 2.6, 12, 1.6);
  riftLight.position.set(-16.6, 2.3, 0.2);

  const signalLight = new THREE.PointLight(0x22c55e, 1.8, 16, 1.6);
  signalLight.position.set(9.1, 5.1, -2.4);

  const storeNeonLight = new THREE.PointLight(0x67e8f9, 1.45, 14, 1.7);
  storeNeonLight.position.set(11.4, 3.1, -4.4);

  const headlightPointLight = new THREE.PointLight(0xeef6ff, 1.55, 14, 1.7);
  headlightPointLight.position.set(8.6, 1.32, -1.52);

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

  // 所有微交互引导光环
  const interMarkers = [];
  function makeInteractable({ id, label, prompt, x, z, radius = 2.3, color = 0xfde68a, onInteract }) {
    const marker = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    marker.group.position.set(x, 0, z);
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

  function update(dt, elapsed, env) {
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

    // 3. 更新传送门与全部微交互地面引导光环
    for (const m of portalPack.markers) m.update(elapsed);
    for (const m of interMarkers) m.update(elapsed);

    // 4. 左半段：夕阳教室动态光照、窗景、体积丁达尔光束、窗帘与挂钟
    const classroomWarmth = 0.62 + dusk * 0.42 + sun * 0.26 + sunsetBoost * 0.45;
    sunsetWindowShaderMat.uniforms.uTime.value = elapsed;
    sunsetWindowShaderMat.uniforms.uWarmth.value = classroomWarmth;
    sunsetWindowShaderMat.uniforms.uBoost.value = sunsetBoost;
    sunsetWindowShaderMat.uniforms.uFlash.value = flash;

    const shaftOpacity = (0.16 + dusk * 0.12 + sun * 0.08 + sunsetBoost * 0.18 + fog * 0.06) * (1.0 - freezeFactor * 0.12);
    const shaftColor = sunsetBoost > 0.15 ? 0xffcc72 : (dusk > 0.35 ? 0xffad5a : (night > 0.5 ? 0xffbe74 : 0xffe0a6));
    for (let i = 0; i < sunsetShafts.length; i++) {
      sunsetShafts[i].setState(shaftColor, shaftOpacity * (0.9 + 0.1 * Math.sin(elapsed * 1.1 + i)), elapsed);
    }
    floorSunPatchMat.opacity = 0.22 + classroomWarmth * 0.16 + sunsetBoost * 0.2;
    sunsetClassroomLight.intensity = 2.6 + classroomWarmth * 1.45 + sunsetBoost * 1.8;
    tubeMat.emissiveIntensity = 0.25 + night * 0.72;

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

    // 5. 窗外古槐树冠摇曳 + 110 枚翠绿鎏金槐叶雨更新
    const treeSway = (0.02 + wind * 0.045 + locustGust * 0.11) * timeScale;
    locustCanopy.rotation.z = Math.sin(elapsed * (1.8 + locustGust * 5.2)) * treeSway;
    locustCanopy.rotation.x = Math.cos(elapsed * (1.5 + locustGust * 4.4)) * treeSway * 0.65;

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

    // 6. 左侧冰晶时空裂隙、16 片碎镜星环与星芒冲击波
    const riftProx = THREE.MathUtils.clamp(1.0 - Math.abs(px - (-16.2)) / 6.5, 0, 1);
    riftShaderMat.uniforms.uTime.value = elapsed;
    riftShaderMat.uniforms.uBurst.value = riftBurst;
    riftShaderMat.uniforms.uProximity.value = riftProx;
    riftLight.intensity = 2.2 + riftProx * 1.4 + riftBurst * 4.5 + Math.sin(elapsed * 3.4) * 0.3;
    riftGlowSprite.material.opacity = 0.52 + riftProx * 0.22 + riftBurst * 0.35;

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
    mirrorShardMat.emissiveIntensity = 0.55 + riftBurst * 1.6 + riftProx * 0.35;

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

    // 7. 中央记忆断裂过渡带碎片浮动 & 玩家经过感应
    const centerNear = THREE.MathUtils.clamp(1.0 - Math.abs(px - 0.25) / 4.2, 0, 1);
    veilShaderMat.uniforms.uTime.value = elapsed;
    veilShaderMat.uniforms.uPlayerNear.value = centerNear;
    seamStrip.material.uniforms.uTime.value = elapsed;

    for (let i = 0; i < floatingDebris.length; i++) {
      const d = floatingDebris[i];
      d.mesh.position.y = d.by + Math.sin(elapsed * 1.2 + d.phase) * d.amp + centerNear * 0.22;
      d.mesh.rotation.y += clampDt * 0.18 * (1 + centerNear * 1.2);
    }

    // 8. 右半段：交通信号灯状态机（绿灯 / 黄灯高频闪烁 / 红灯炽亮）
    const yellowBlink = Math.sin(elapsed * 18.0) > -0.15 ? 1.0 : 0.15;
    let sigPower = 1.0;
    if (trafficState === 0) {
      tmpSignalColor.setHex(0x22c55e);
      sigPower = 1.05;
      pedGreenMat.color.setHex(0x22c55e);
      pedRedMat.color.setHex(0x3b0b14);
      statusLedMat.color.setHex(0x22c55e);
    } else if (trafficState === 1) {
      tmpSignalColor.setHex(0xfacc15);
      sigPower = 0.45 + yellowBlink * 1.35;
      pedGreenMat.color.setHex(yellowBlink > 0.5 ? 0xfacc15 : 0x3a2c08);
      pedRedMat.color.setHex(0x3b0b14);
      statusLedMat.color.setHex(yellowBlink > 0.5 ? 0xfacc15 : 0x523b08);
    } else {
      tmpSignalColor.setHex(0xff2b4f);
      sigPower = 1.65 + Math.sin(elapsed * 6.0) * 0.18;
      pedGreenMat.color.setHex(0x093320);
      pedRedMat.color.setHex(0xff2b4f);
      statusLedMat.color.setHex(0xff2b4f);
    }

    // 更新三色信号灯头与光晕（配合径向 LED 点阵贴图，严控 emissiveIntensity <= 0.88 杜绝泛白失真！）
    const activeKey = trafficState === 0 ? 'green' : trafficState === 1 ? 'yellow' : 'red';
    Object.keys(signalLenses).forEach((k) => {
      const item = signalLenses[k];
      const on = k === activeKey;
      const mult = on ? (k === 'yellow' ? (0.30 + yellowBlink * 0.72) : 0.94) : 0.0;
      item.mat.color.setHex(on ? item.def.onHex : item.def.offHex);
      item.mat.emissiveIntensity = on ? 0.88 * mult : 0.06;
      item.haloMat.opacity = on ? Math.min(0.38, 0.30 * mult * (0.64 + night * 0.36 + fog * 0.22)) : 0.0;
      const hs = 1.32 + mult * 0.32;
      item.halo.scale.set(hs, hs, 1);
    });
    signalLight.color.copy(tmpSignalColor);
    signalLight.intensity = (1.28 + night * 0.98 + fog * 0.48) * sigPower;

    // 9. 24H 便利店霓虹、电线杆街灯与远景高楼天际线（压低便利店约 45% 过曝，还原招牌字迹与货架层次）
    const neonGlowFactor = 0.38 + night * 0.65 + dusk * 0.35 + neonPulse * 0.55;
    const neonFlicker = 0.96 + 0.04 * Math.sin(elapsed * 23.0);
    storeSignMat.emissiveIntensity = (0.56 + night * 0.42 + neonPulse * 0.46) * neonFlicker;
    storeWindowMat.emissiveIntensity = 0.42 + night * 0.35 + neonPulse * 0.24;
    storeNeonLight.intensity = (0.95 + night * 0.98 + neonPulse * 1.15) * neonFlicker;
    vendMat.emissiveIntensity = 0.38 + night * 0.44 + neonPulse * 0.32;
    storeGlowSprites.forEach((sm, i) => {
      sm.opacity = Math.min(0.45, (0.10 + night * 0.14 + fog * 0.09 + neonPulse * 0.14) * (0.9 + 0.1 * Math.sin(elapsed * 4 + i)));
    });
    streetLampHalos.forEach((hm, i) => {
      hm.opacity = Math.min(0.72, (0.18 + dusk * 0.30 + night * 0.42 + fog * 0.20) * (0.94 + 0.06 * Math.sin(elapsed * 6 + i * 2)));
    });
    towerMat.emissiveIntensity = 0.22 + dusk * 0.38 + night * 0.64 + flash * 0.85;
    for (let i = 0; i < curtainWallMats.length; i++) {
      curtainWallMats[i].emissiveIntensity = 0.24 + dusk * 0.36 + night * 0.56 + flash * 0.65;
    }
    for (let i = 0; i < shopWindowMats.length; i++) {
      shopWindowMats[i].emissiveIntensity = 0.36 + dusk * 0.24 + night * 0.34 + neonPulse * 0.22;
    }
    bladeNeonMat.emissiveIntensity = (0.30 + dusk * 0.34 + night * 0.62 + neonPulse * 0.42) * neonFlicker;
    beacons.forEach((b, i) => {
      b.visible = Math.sin(elapsed * 2.6 + i * 1.3) > 0.1;
    });

    // 10. 迎面浅蓝轿车与左右分离双远光锥形光束（V3 精修：压低巨型白雾 55%–60%，清晰呈现格栅、双灯芯、双独立光锥与斑马线/双黄线）
    let beamLengthScale = 1.0;
    let beamIntensity = 0.78 + night * 0.22 + fog * 0.14;
    let carXOffset = 0.0;
    let carJitter = 0.0;

    if (trafficState === 0) {
      beamLengthScale = 0.98 + 0.03 * Math.sin(elapsed * 3.8);
      carXOffset = 0.22;
      carJitter = Math.sin(elapsed * 18.0) * 0.006;
    } else if (trafficState === 1) {
      beamLengthScale = 1.16 + yellowBlink * 0.10;
      beamIntensity *= 1.18 + yellowBlink * 0.16;
      carXOffset = -0.35;
      carJitter = Math.sin(elapsed * 34.0) * 0.022;
    } else {
      beamLengthScale = 1.24 + freezeFactor * 0.12;
      beamIntensity *= 1.32 + freezeFactor * 0.28;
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
      cMesh.scale.set(beamLengthScale, 1.0 + freezeFactor * 0.10, 1.0 + freezeFactor * 0.10);
    });
    headlightHalos.forEach((hSp) => {
      const hsW = 0.92 + beamIntensity * 0.18 + freezeFactor * 0.22;
      const hsH = 0.74 + beamIntensity * 0.14 + freezeFactor * 0.18;
      hSp.scale.set(hsW, hsH, 1);
    });
    headlightHaloMat.opacity = Math.min(0.52, 0.30 + beamIntensity * 0.10 + freezeFactor * 0.09);
    headlightHaloMat.color.setHex(freezeFactor > 0.35 ? 0xdbf4ff : 0xf2f7ff);
    headlightPointLight.color.setHex(freezeFactor > 0.35 ? 0xbae6fd : 0xeef6ff);
    headlightPointLight.intensity = (1.05 + night * 0.62) * beamIntensity;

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
    update,
    dispose() {
      disposed = true;
      for (const id of timers) clearTimeout(id);
      timers.length = 0;
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["prologue_crosswalk"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["prologue_crosswalk"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/prologue_crosswalk/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 前世记忆 · 槐树教室与雨夜十字路口（prologue_crosswalk）— 远景精修层（Far Layer）
 *
 * 严格遵循双幕电影分裂架构与零 import 规范：
 *   1. 挂载全景远景弧幕 assets/world3d/backdrops/prologue_crosswalk_far.webp（fallbackType: 'dusk'）
 *      精准对齐地平线与 1080p 视口，让夏日暮光都市天际线与老槐树远景在教室窗外、屋檐上方与街道缝隙壮阔露头，
 *      renderOrder = -10 柔和羽化融入基底双幕分裂天穹（renderOrder = -12），零穿帮零打架。
 *   2. 可逆替换窗外两株古槐与枝梢的 16 枚粗糙低模球体树冠与 6 枚硬圆锥花穗占位（严禁触碰古槐主干与枝干），
 *      在原位重建手绘夏日绿槐树冠与垂坠奶油白槐花簇（H.createLayeredFoliageCluster），dispose() 100% 复原。
 *   3. 严格分域远景光雾与光尘：
 *      - 左翼（x < 0）：夏日夕阳暖橙晚霞柔雾飘带 + 琥珀斜晖微光 + 暖金浮尘与白槐花絮（H.createSunbeamDustMotes）；
 *      - 右翼（x > 2.5）：雨夜都市克制深蓝灰柔雾与远方柔焦青粉霓虹光晕带 + 冷青雨雾微尘（严禁侵入教室）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 柔和远景分域晚霞/雨夜光雾飘带贴图（四边全羽化，零硬边） */
function createDomainMistRibbonTex(THREE, tracker, mode) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const isWarm = mode === 'warm';
  const blobs = isWarm
    ? [
        [0.22, 0.56, 0.24, 0.38, 0.44, 'rgba(255, 206, 138, 0.46)', 'rgba(255, 166, 92, 0.20)'],
        [0.45, 0.48, 0.28, 0.42, 0.56, 'rgba(255, 224, 168, 0.52)', 'rgba(251, 174, 102, 0.22)'],
        [0.68, 0.54, 0.24, 0.36, 0.40, 'rgba(255, 214, 152, 0.40)', 'rgba(244, 158, 96, 0.16)'],
      ]
    : [
        [0.24, 0.54, 0.24, 0.38, 0.38, 'rgba(72, 118, 172, 0.42)', 'rgba(30, 58, 102, 0.18)'],
        [0.48, 0.50, 0.28, 0.40, 0.46, 'rgba(94, 168, 212, 0.40)', 'rgba(38, 72, 122, 0.16)'],
        [0.72, 0.55, 0.24, 0.36, 0.36, 'rgba(196, 114, 162, 0.30)', 'rgba(42, 64, 110, 0.14)'],
      ];

  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, rx, ry, _a, c0, c1] = blobs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const g = ctx.createRadialGradient(0, 0, 0.04, 0, 0, 1.0);
    g.addColorStop(0.0, c0);
    g.addColorStop(0.52, c1);
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 右翼远景都市柔焦青/粉微光天际散射带贴图（克制低饱和，杜绝过曝） */
function createDistantNeonBokehTex(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const dots = [
    [0.14, 0.58, 56, 'rgba(56, 189, 248, 0.26)'],
    [0.28, 0.48, 44, 'rgba(125, 211, 252, 0.24)'],
    [0.42, 0.62, 52, 'rgba(236, 72, 153, 0.20)'],
    [0.56, 0.52, 60, 'rgba(56, 189, 248, 0.24)'],
    [0.70, 0.58, 48, 'rgba(244, 114, 182, 0.20)'],
    [0.84, 0.50, 50, 'rgba(147, 197, 253, 0.22)'],
  ];
  for (let i = 0; i < dots.length; i++) {
    const [nx, ny, rad, col] = dots[i];
    const cx = nx * w;
    const cy = ny * h;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    g.addColorStop(0.0, col);
    g.addColorStop(0.55, col.replace(/0\.\d+\)$/, '0.07)'));
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 可逆隐藏窗外古槐的粗糙低模球体树冠（IcosahedronGeometry）与硬圆锥花穗（ConeGeometry r≈0.16），
 * 严格保留所有古槐主干/大枝干（CylinderGeometry）及教室/路口全部主体元素，dispose() 100% 复原。
 */
function hideCoarseLocustCanopyPlaceholders(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  built.group.updateMatrixWorld(true);
  const wp = new THREE.Vector3();

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry) return;
    const gType = obj.geometry.type;
    const params = obj.geometry.parameters || {};
    obj.getWorldPosition(wp);

    // 仅限定于窗外左半远景树冠区域（z <= -8.0 且 x <= 0.0）
    if (wp.z > -8.0 || wp.x > 0.0) return;

    const isCoarseCrownBlob = gType === 'IcosahedronGeometry';
    const isCoarseBlossomCone =
      gType === 'ConeGeometry' &&
      Math.abs((params.radius || 0) - 0.16) < 0.025 &&
      Math.abs((params.height || 0) - 0.56) < 0.05;

    if (isCoarseCrownBlob || isCoarseBlossomCone) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });

  return hidden;
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'prologue_crosswalk_far_layer';

  // 1. 可逆隐藏窗外古槐粗糙球体树冠与硬圆锥花穗占位（主干/枝干 100% 保留）
  const hiddenPlaceholders = hideCoarseLocustCanopyPlaceholders(THREE, built);

  // 2. 挂载全景远景弧幕（夏日暮光都市天际线与老槐树远景）
  //    放置于 z = -46, curveRadius = 72：弧端仍退居 z <= -26.7（全在都市高楼 z = -21 与远槐 z = -13.2 之后），
  //    且远小于基底分裂天空穹顶半径 96；height = 42, y = 17.8（覆盖 y ∈ [-3.2, +38.8]），
  //    确保 1080p 主镜头与 far 仰拍镜头下，教室窗外、屋檐上方与街道缝隙清晰壮阔露头。
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/prologue_crosswalk_far.webp',
    fallbackType: 'dusk',
    width: 108,
    height: 42,
    curveRadius: 72,
    fog: false,
    edgeFade: true,
    opacity: 0.94,
    tint: 0xf4eee8,
    emissiveIntensity: 0.42,
    parallax: 0.22,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdrop.position.set(0, 17.8, -46.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 3. 在窗外原古槐主干/枝干原位重建高精手绘夏日翠绿羽状槐叶冠与垂坠奶油白槐花穗
  //    严禁使用 cherry（粉樱）或 frostBloom（蓝冰藤），纯正五月夏日翠绿羽状复叶 + 奶油白垂坠槐花簇
  function makeRng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createSummerLocustLeafTex() {
    const sz = 512;
    const canvas = makeSafeCanvas(sz, sz);
    if (!canvas) return null;
    const c = canvas.getContext('2d');
    if (!c) return null;
    c.clearRect(0, 0, sz, sz);
    const rng = makeRng(74011);
    const leafGreens = ['#15803d', '#16a34a', '#22c55e', '#4ade80', '#65a30d', '#a3e635'];

    // 绘制多组自然放射状的五月羽状槐叶小枝（深绿底层阴影 + 中绿主体 + 夕阳金绿高光）
    for (let s = 0; s < 13; s++) {
      const angle = (s / 13) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const dist = 48 + rng() * 112;
      const sx = sz * 0.5 + Math.cos(angle) * dist * 0.45;
      const sy = sz * 0.5 + Math.sin(angle) * dist * 0.42;
      const ex = sz * 0.5 + Math.cos(angle) * (dist + 68);
      const ey = sz * 0.5 + Math.sin(angle) * (dist + 62);

      c.strokeStyle = 'rgba(38, 72, 34, 0.82)';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(ex, ey);
      c.stroke();

      const pairs = 5 + Math.floor(rng() * 3);
      for (let p = 0; p <= pairs; p++) {
        const u = p / pairs;
        const bx = sx + (ex - sx) * u;
        const by = sy + (ey - sy) * u;
        const perp = angle + Math.PI * 0.5;
        const sides = p === pairs ? [0] : [-1, 1];
        for (let k = 0; k < sides.length; k++) {
          const sd = sides[k];
          const lx = bx + Math.cos(perp) * sd * (15 + rng() * 6);
          const ly = by + Math.sin(perp) * sd * (15 + rng() * 6);
          const rx = 18 + rng() * 10;
          const ry = 10 + rng() * 5;
          const ci = Math.min(leafGreens.length - 1, Math.floor((u * 0.55 + rng() * 0.55) * leafGreens.length));
          c.save();
          c.translate(lx, ly);
          c.rotate(angle + sd * 0.65 + (rng() - 0.5) * 0.25);
          const lg = c.createLinearGradient(-rx, 0, rx, 0);
          lg.addColorStop(0, leafGreens[Math.max(0, ci - 1)]);
          lg.addColorStop(0.65, leafGreens[ci]);
          lg.addColorStop(1, '#dcfce7');
          c.fillStyle = lg;
          c.beginPath();
          c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = 'rgba(236, 253, 210, 0.42)';
          c.lineWidth = 1.1;
          c.beginPath();
          c.moveTo(-rx * 0.72, 0);
          c.lineTo(rx * 0.72, 0);
          c.stroke();
          c.restore();
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function createWhiteLocustRacemeTex() {
    const w = 320;
    const h = 448;
    const canvas = makeSafeCanvas(w, h);
    if (!canvas) return null;
    const c = canvas.getContext('2d');
    if (!c) return null;
    c.clearRect(0, 0, w, h);
    const rng = makeRng(74099);

    // 顶部一簇嫩绿羽状槐叶托住垂坠花穗
    const topLeaves = ['#166534', '#16a34a', '#22c55e', '#4ade80', '#86efac'];
    for (let i = 0; i < 24; i++) {
      const lx = w * (0.14 + rng() * 0.72);
      const ly = h * (0.06 + rng() * 0.24);
      c.save();
      c.translate(lx, ly);
      c.rotate((rng() - 0.5) * 1.6);
      c.fillStyle = topLeaves[Math.floor(rng() * topLeaves.length)];
      c.beginPath();
      c.ellipse(0, 0, 22 + rng() * 14, 10 + rng() * 6, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // 5 串自然垂坠的奶油白洋槐花穗（象牙白/奶油黄花瓣 + 淡青绿花萼，零粉色/零蓝紫色）
    const racemeXs = [0.22, 0.36, 0.50, 0.64, 0.78];
    const floretCols = ['#fffef7', '#fefce8', '#fdf8dc', '#f7f2cf', '#ffffff'];
    for (let r = 0; r < racemeXs.length; r++) {
      const rx0 = w * racemeXs[r] + (rng() - 0.5) * 16;
      const topY = h * (0.14 + rng() * 0.08);
      const len = h * (0.50 + (r === 2 ? 0.22 : rng() * 0.18));

      c.strokeStyle = 'rgba(101, 148, 76, 0.85)';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(rx0, topY);
      c.quadraticCurveTo(rx0 + (rng() - 0.5) * 18, topY + len * 0.5, rx0 + (rng() - 0.5) * 12, topY + len);
      c.stroke();

      const steps = 11 + Math.floor(rng() * 5);
      for (let s = 0; s < steps; s++) {
        const u = s / steps;
        const fy = topY + u * len;
        const spread = (1.0 - u * 0.62) * 20;
        const fx = rx0 + (rng() - 0.5) * spread * 1.4;
        const fRad = (13.5 - u * 4.5) * (0.85 + rng() * 0.3);

        // 淡青绿小花萼
        c.fillStyle = '#a3c977';
        c.beginPath();
        c.ellipse(fx, fy - fRad * 0.55, fRad * 0.42, fRad * 0.32, 0, 0, Math.PI * 2);
        c.fill();

        // 蝶形奶油白槐花瓣
        c.save();
        c.translate(fx, fy);
        c.rotate((rng() - 0.5) * 0.6);
        const fg = c.createRadialGradient(-fRad * 0.2, -fRad * 0.2, 1, 0, 0, fRad * 1.25);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.65, floretCols[Math.floor(rng() * floretCols.length)]);
        fg.addColorStop(1, '#ece5be');
        c.fillStyle = fg;
        c.beginPath();
        c.ellipse(0, 0, fRad * 1.05, fRad * 0.78, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const locustLeafTex = createSummerLocustLeafTex();
  const locustRacemeTex = createWhiteLocustRacemeTex();

  function createLocustFoliageCluster({
    tex, width, height, depth, layers, color, seed, swayAmp, isRaceme = false,
  }) {
    const g = new THREE.Group();
    const rng = makeRng(seed * 271 + 19);
    const geo = tracker.geo(new THREE.PlaneGeometry(1, 1));
    if (isRaceme) geo.translate(0, -0.45, 0);
    const baseCol = new THREE.Color(color);
    const count = Math.max(3, Math.min(12, isSoftware ? Math.max(3, layers - 2) : layers));
    const cards = [];

    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const shade = 0.84 + t * 0.22;
      const mat = tracker.mat(new THREE.MeshStandardMaterial({
        map: tex,
        color: baseCol.clone().multiplyScalar(shade),
        emissive: new THREE.Color(isRaceme ? 0xffe8b0 : 0x1c4a24),
        emissiveIntensity: isRaceme ? 0.16 : 0.08,
        transparent: true,
        alphaTest: 0.28,
        side: THREE.DoubleSide,
        roughness: 0.80,
        metalness: 0.02,
      }));
      const mesh = new THREE.Mesh(geo, mat);
      const scaleW = width * (0.62 + rng() * 0.42);
      const scaleH = height * (0.66 + rng() * 0.40);
      mesh.scale.set(scaleW, scaleH, 1);
      mesh.position.set(
        (rng() - 0.5) * width * 0.48,
        isRaceme ? (rng() - 0.3) * height * 0.22 : (rng() - 0.45) * height * 0.44,
        (rng() - 0.5) * depth * 0.52
      );
      const baseRx = (rng() - 0.5) * (isRaceme ? 0.18 : 0.42);
      const baseRy = (i / count) * Math.PI + (rng() - 0.5) * 0.55;
      const baseRz = (rng() - 0.5) * (isRaceme ? 0.14 : 0.36);
      mesh.rotation.set(baseRx, baseRy, baseRz);
      g.add(mesh);
      cards.push({ mesh, baseRx, baseRz, phase: rng() * Math.PI * 2, spd: 1.2 + rng() * 0.9 });
    }

    g.update = (elapsed, env = {}) => {
      const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.25;
      const amp = swayAmp * (0.7 + wind * 1.4);
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        c.mesh.rotation.z = c.baseRz + Math.sin(elapsed * c.spd + c.phase) * amp;
        c.mesh.rotation.x = c.baseRx + Math.cos(elapsed * c.spd * 0.8 + c.phase) * amp * 0.6;
      }
    };
    return g;
  }

  const outdoorLocustGroup = new THREE.Group();
  outdoorLocustGroup.name = 'prologue_crosswalk_outdoor_locust_crowns';
  group.add(outdoorLocustGroup);

  const locustClusters = [];
  const outdoorCrownSpecs = [
    // 主古槐翠绿羽状复叶树冠（原位 center (-5.6, 5.2, -10.8) 周围，严格在窗外远景层）
    { x: -5.6, y: 6.75, z: -10.9, kind: 'leaf', w: 5.2, h: 3.1, d: 3.6, layers: 10, color: 0xc8f4b6, seed: 701, sway: 0.042 },
    { x: -7.5, y: 6.05, z: -10.6, kind: 'leaf', w: 3.8, h: 2.5, d: 2.9, layers: 8, color: 0xdaf8c2, seed: 709, sway: 0.048 },
    { x: -3.7, y: 6.25, z: -10.4, kind: 'leaf', w: 3.9, h: 2.6, d: 2.9, layers: 8, color: 0xe8f4b0, seed: 719, sway: 0.050 },
    { x: -5.3, y: 7.65, z: -11.2, kind: 'leaf', w: 4.1, h: 2.4, d: 3.0, layers: 8, color: 0xf5e8a2, seed: 727, sway: 0.045 },
    { x: -4.2, y: 4.85, z: -9.55, kind: 'leaf', w: 2.9, h: 1.9, d: 2.2, layers: 7, color: 0xd4f6ba, seed: 733, sway: 0.056 },
    // 主古槐垂坠奶油白槐花穗（纯正象牙奶油白花簇，透过教室玻璃窗清晰摇曳）
    { x: -6.7, y: 5.85, z: -9.85, kind: 'raceme', w: 1.85, h: 1.85, d: 1.15, layers: 6, color: 0xfffef4, seed: 743, sway: 0.058 },
    { x: -4.75, y: 5.55, z: -9.52, kind: 'raceme', w: 1.95, h: 1.90, d: 1.15, layers: 6, color: 0xfefce8, seed: 751, sway: 0.060 },
    { x: -3.55, y: 5.15, z: -9.45, kind: 'raceme', w: 1.50, h: 1.68, d: 0.75, layers: 5, color: 0xfffdf2, seed: 757, sway: 0.064 },
    { x: -6.15, y: 5.65, z: -9.65, kind: 'raceme', w: 1.55, h: 1.65, d: 0.75, layers: 5, color: 0xfffef2, seed: 761, sway: 0.062 },
    // 第二株远景陪衬古槐（原位 (-9.6, 5.0, -13.2)）
    { x: -9.6, y: 5.35, z: -13.2, kind: 'leaf', w: 4.4, h: 2.8, d: 3.1, layers: 8, color: 0xbeebb2, seed: 769, sway: 0.038 },
    { x: -8.3, y: 4.95, z: -12.8, kind: 'leaf', w: 3.1, h: 2.1, d: 2.3, layers: 6, color: 0xebe6a8, seed: 773, sway: 0.044 },
    { x: -10.5, y: 5.35, z: -12.7, kind: 'raceme', w: 1.75, h: 1.70, d: 1.05, layers: 5, color: 0xfffdf0, seed: 787, sway: 0.052 },
    // 窗外侧枝梢叶冠（原位 (-2.2, 5.2, -11.4)）
    { x: -2.25, y: 5.25, z: -11.35, kind: 'leaf', w: 2.75, h: 1.75, d: 1.9, layers: 6, color: 0xcdf0b6, seed: 797, sway: 0.054 },
  ];

  for (let i = 0; i < outdoorCrownSpecs.length; i++) {
    const sp = outdoorCrownSpecs[i];
    const isRaceme = sp.kind === 'raceme';
    const clusterTex = isRaceme ? locustRacemeTex : locustLeafTex;
    const cluster = clusterTex
      ? createLocustFoliageCluster({
          tex: clusterTex,
          width: sp.w,
          height: sp.h,
          depth: sp.d,
          layers: sp.layers,
          color: sp.color,
          seed: sp.seed,
          swayAmp: sp.sway,
          isRaceme,
        })
      : H.createLayeredFoliageCluster(tracker, {
          variant: 'canopy',
          style: 'oak',
          width: sp.w,
          height: sp.h,
          depth: sp.d,
          layers: isSoftware ? Math.max(4, sp.layers - 2) : sp.layers,
          color: sp.color,
          seed: sp.seed,
          swayAmp: sp.sway,
          withShadow: false,
        });
    cluster.position.set(sp.x, sp.y, sp.z);
    outdoorLocustGroup.add(cluster);
    locustClusters.push(cluster);
  }

  // 4. 双幕分域远景光雾飘带（左暖橙晚霞 vs 右雨夜深蓝灰 + 远方克制霓虹柔焦）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const warmRibbonTex = createDomainMistRibbonTex(THREE, tracker, 'warm');
  const coolRibbonTex = createDomainMistRibbonTex(THREE, tracker, 'cool');
  const neonBokehTex = createDistantNeonBokehTex(THREE, tracker);

  const warmRibbons = [];
  const coolRibbons = [];

  if (warmRibbonTex) {
    // 严格约束在左翼 x <= -2.0，绝不溢入右侧雨夜
    const warmSpecs = [
      { x: -18.5, y: 7.4, z: -37.5, w: 28, h: 6.4, baseOp: 0.22, speed: 0.28, phase: 0.4 },
      { x: -10.5, y: 11.8, z: -39.5, w: 24, h: 7.2, baseOp: 0.18, speed: 0.22, phase: 2.1 },
      { x: -24.0, y: 14.6, z: -41.0, w: 30, h: 7.6, baseOp: 0.15, speed: -0.18, phase: 3.8 },
    ];
    for (let i = 0; i < warmSpecs.length; i++) {
      const sp = warmSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: warmRibbonTex,
        color: 0xffd5a2,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -6;
      group.add(mesh);
      warmRibbons.push({ mesh, mat, spec: sp });
    }
  }

  if (coolRibbonTex) {
    // 严格约束在右翼 x >= +4.0，绝不侵入左侧教室
    const coolSpecs = [
      { x: 16.5, y: 8.6, z: -36.5, w: 28, h: 6.6, baseOp: 0.20, speed: -0.26, phase: 1.1 },
      { x: 24.5, y: 13.8, z: -39.0, w: 30, h: 7.4, baseOp: 0.16, speed: -0.20, phase: 2.9 },
      { x: 11.5, y: 16.2, z: -40.5, w: 22, h: 6.8, baseOp: 0.13, speed: 0.16, phase: 4.6 },
    ];
    for (let i = 0; i < coolSpecs.length; i++) {
      const sp = coolSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: coolRibbonTex,
        color: 0x8fb5db,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -6;
      group.add(mesh);
      coolRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 右翼远方雨夜柔焦都市霓虹光晕带（克制低透明，不抢景、不泛白）
  let distantNeonMesh = null;
  let distantNeonMat = null;
  if (neonBokehTex) {
    distantNeonMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: neonBokehTex,
      color: 0xc8e4ff,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    distantNeonMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(28, 7.2)), distantNeonMat);
    distantNeonMesh.position.set(17.5, 6.2, -33.5);
    distantNeonMesh.renderOrder = -5;
    group.add(distantNeonMesh);
  }

  // 左翼夕阳落晖暖金光晕（位于窗外槐树远后方，透过窗隙柔和漫射）
  let sunsetAura = null;
  let sunsetAuraMat = null;
  if (glowTex) {
    sunsetAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc06e,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    sunsetAura = new THREE.Sprite(sunsetAuraMat);
    sunsetAura.position.set(-12.5, 11.2, -39.0);
    sunsetAura.scale.set(28, 17, 1);
    sunsetAura.renderOrder = -5;
    group.add(sunsetAura);
  }

  // 5. 双幕分域 H.createSunbeamDustMotes（左暖金浮尘与白槐花絮 / 右冷青雨雾微尘）
  const leftSunMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 44 : 92,
    width: 14.5,
    height: 7.4,
    depth: 7.2,
    colors: [0xffe8a3, 0xffc46b, 0xfffef2, 0xd8f8b8],
    size: 22,
    opacity: 0.66,
    speed: 0.24,
    seed: 317,
  });
  leftSunMotes.position.set(-9.2, 4.3, -7.6);
  if (leftSunMotes.points) leftSunMotes.points.renderOrder = 1;
  group.add(leftSunMotes);

  const rightRainMistMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 36 : 76,
    width: 16.0,
    height: 8.2,
    depth: 8.4,
    colors: [0xbae6fd, 0x7dd3fc, 0x94a3b8, 0xe0f2fe],
    size: 19,
    opacity: 0.42,
    speed: 0.30,
    seed: 541,
  });
  rightRainMistMotes.position.set(11.6, 4.6, -8.2);
  if (rightRainMistMotes.points) rightRainMistMotes.points.renderOrder = 1;
  group.add(rightRainMistMotes);

  // ==========================================================================
  // 预分配每帧复用色板对象（零每帧 GC）
  // ==========================================================================
  const warmDayCol = new THREE.Color(0xffdfa8);
  const warmDuskCol = new THREE.Color(0xffb56c);
  const warmNightCol = new THREE.Color(0xdba068);
  const coolDayCol = new THREE.Color(0x94b8dc);
  const coolNightCol = new THREE.Color(0x5277a8);
  const fogTintCol = new THREE.Color(0xc8d8ea);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const duskF = env.duskFactor ?? 0.25;
    const nightF = env.nightFactor ?? 0.85;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.25;
    const flash = env.lightningFlash ?? 0;

    // 1. 全景远景弧幕视差与昼夜调色（保持双幕暮光基调，不被夜晚过度压黑）
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-12, Math.min(12, env.playerX || 0));
    backdrop.update(t, env, camX);

    if (backdrop.material) {
      // 保留夏日暮光清晰可见度，即使默认 night 时段也呈现温和轮廓与天光层次
      backdrop.material.emissiveIntensity = Math.min(
        0.78,
        0.38 + duskF * 0.18 + (env.sunFactor || 0) * 0.14 + flash * 0.35
      );
      if (fog > 0.02) {
        backdrop.material.color.lerp(fogTintCol, Math.min(0.32, fog * 0.32));
      }
    }

    // 2. 窗外夏日绿槐树冠微风摇曳
    for (let i = 0; i < locustClusters.length; i++) {
      locustClusters[i].update(t, env);
    }

    // 3. 左翼夕阳暖橙晚霞柔雾与斜晖光晕
    tmpCol.copy(warmDayCol);
    if (duskF > 0.01) tmpCol.lerp(warmDuskCol, duskF * 0.72);
    if (nightF > 0.01) tmpCol.lerp(warmNightCol, nightF * 0.35);

    const windBoost = 0.75 + wind * 1.3;
    for (let i = 0; i < warmRibbons.length; i++) {
      const r = warmRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(t * 0.14 * windBoost + sp.phase) * 2.2;
      // 严锁左翼坐标上限，防止飘入右半雨夜
      r.mesh.position.x = Math.min(-4.0, sp.x + drift + camX * 0.12);
      r.mesh.position.y = sp.y + Math.cos(t * 0.22 + sp.phase) * 0.28;
      r.mat.color.copy(tmpCol);
      r.mat.opacity = Math.min(0.32, sp.baseOp * (0.88 + duskF * 0.32 + fog * 0.55) + flash * 0.08);
    }

    if (sunsetAura && sunsetAuraMat) {
      const breath = 0.90 + 0.10 * Math.sin(t * 0.85);
      sunsetAuraMat.opacity = Math.min(0.36, (0.20 + duskF * 0.10 + (env.sunFactor || 0) * 0.06) * breath);
      sunsetAura.position.x = Math.min(-6.0, -12.5 + camX * 0.14);
    }

    // 4. 右翼雨夜都市柔雾与远方柔焦霓虹带
    tmpCol.copy(coolDayCol).lerp(coolNightCol, Math.min(1, nightF * 0.85 + duskF * 0.25));
    for (let i = 0; i < coolRibbons.length; i++) {
      const r = coolRibbons[i];
      const sp = r.spec;
      const drift = Math.cos(t * 0.15 * windBoost + sp.phase) * 2.4;
      // 严锁右翼坐标下限，绝不越过断裂带侵入教室
      r.mesh.position.x = Math.max(5.5, sp.x + drift + camX * 0.12);
      r.mesh.position.y = sp.y + Math.sin(t * 0.24 + sp.phase) * 0.24;
      r.mat.color.copy(tmpCol);
      r.mat.opacity = Math.min(0.30, sp.baseOp * (0.85 + nightF * 0.25 + fog * 0.85) + flash * 0.14);
    }

    if (distantNeonMesh && distantNeonMat) {
      const neonPulse = 0.92 + 0.08 * Math.sin(t * 2.1);
      distantNeonMesh.position.x = Math.max(11.0, 17.5 + camX * 0.14);
      distantNeonMat.opacity = Math.min(0.36, (0.14 + nightF * 0.16 + duskF * 0.08 + fog * 0.08) * neonPulse + flash * 0.10);
    }

    // 5. 双幕分域浮尘与雨雾微尘
    leftSunMotes.update(safeDt, t, env);
    rightRainMistMotes.update(safeDt, t, env);
  }

  function dispose() {
    for (let i = 0; i < hiddenPlaceholders.length; i++) {
      const item = hiddenPlaceholders[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenPlaceholders.length = 0;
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
 * js/world3d/layers/prologue_crosswalk/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 前世记忆 · 槐树教室与雨夜十字路口（prologue_crosswalk）— 近景框景与中景精修层（Near Layer）
 *
 * 严格遵循零 import、零新增 PointLight、不遮挡中央行走通道与四机位（hero/near/props/far）及斑马线/双黄线规范：
 *   1. R2 前景克制框景（严保教室 17:28 挂钟、斑马线与主红绿灯 100% 通透无遮挡，仅在右缘安全边角保留现代暗钢护栏段）。
 *   2. R3 中景立面解积木化（接入 worldTex.pbrMaps('walnut'|'plaster'|'cobble')）：
 *      - 左侧教室胡桃木窗框线脚、窗台挑檐托口、与铜挂环严丝合缝的立体米白薄纱窗帘及布艺束带与黄铜挂钩；
 *      - 中央断裂带（x ≈ -1.02）锯齿倒角撕裂饰边与微光裂隙檐缘；
 *      - 右侧人行道花岗岩路缘压顶（斑马线低坡段严格避让）、防撞钢柱、排水格栅与齐平 z = -5.42 的便利店门框立柱。
 *   3. R4 深夜雨后深靛霓虹倒影水洼（专属暗夜 Shader：深靛沥青底 + 超柔羽化边 + 青/粉/红绿霓虹水波倒影，含主角踏水涟漪）+
 *      全场课桌椅、讲台、红绿灯柱、便利店、护栏、邮筒、电线杆与流线轿车底盘/四轮接触阴影（H.createContactShadowDecal）。
 */

/** 安全获取程序化 PBR 凹凸/粗糙度贴图组（无 DOM 或旧库环境下自动降级） */
function safePbr(worldTex, kind) {
  if (!worldTex || typeof worldTex.pbrMaps !== 'function') return {};
  try {
    const maps = worldTex.pbrMaps(kind) || {};
    const out = {};
    if (maps.bumpMap) out.bumpMap = maps.bumpMap;
    if (maps.roughnessMap) out.roughnessMap = maps.roughnessMap;
    return out;
  } catch (_) {
    return {};
  }
}

/**
 * 可逆隐藏基底教室窗畔的 2 片平直单面窗帘（PlaneGeometry 1.15×3.9 at z≈-4.74），
 * 以便用高精立体折褶米白薄纱窗帘（H.createDrapedFabricBanner）无重影替换，dispose() 100% 复原。
 */
function hideBaseFlatCurtains(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') return hidden;
  built.group.updateMatrixWorld(true);
  const wp = new THREE.Vector3();

  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry || obj.geometry.type !== 'PlaneGeometry') return;
    const p = obj.geometry.parameters || {};
    if (Math.abs((p.width || 0) - 1.15) < 0.03 && Math.abs((p.height || 0) - 3.9) < 0.05) {
      obj.getWorldPosition(wp);
      if (wp.z < -4.2 && wp.x < 0) {
        hidden.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  });
  return hidden;
}

/** 只读定位基底静止浅蓝轿车 Group（用于让轮底接触阴影精准随黄/红灯微移贴合，零改动原节点） */
function findCarGroupReadOnly(built) {
  if (!built || !built.group || typeof built.group.traverse !== 'function') return null;
  let found = null;
  built.group.traverse((obj) => {
    if (found || !obj || !obj.isGroup || !obj.position) return;
    if (
      Math.abs(obj.position.x - 11.45) < 0.9 &&
      Math.abs(obj.position.z - (-1.55)) < 0.15 &&
      Math.abs(obj.rotation.y - 0.08) < 0.04 &&
      obj.children &&
      obj.children.length >= 18
    ) {
      found = obj;
    }
  });
  return found;
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'prologue_crosswalk_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -18,
    maxX: 18,
    minZ: -2.8,
    maxZ: 2.8,
  };
  const fgMinZ = walkBounds.maxZ + 0.60; // >= 3.40m，所有前景框景严格置于此前方

  // 可逆隐藏基底平直窗帘，并只读引用轿车 Group 以精准联动轮底阴影
  const hiddenCurtains = hideBaseFlatCurtains(THREE, built);
  const carGroupRef = findCarGroupReadOnly(built);

  // PBR 凹凸与粗糙度贴图组
  const pbrWalnut = safePbr(worldTex, 'walnut');
  const pbrPlaster = safePbr(worldTex, 'plaster');
  const pbrCobble = safePbr(worldTex, 'cobble');

  // 共享精修材质（全交 tracker 管理）
  const mats = {
    locustBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3a281d,
      ...pbrWalnut,
      bumpScale: 0.028,
      roughness: 0.90,
      metalness: 0.03,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x734b2e,
      ...pbrWalnut,
      bumpScale: 0.018,
      roughness: 0.56,
      metalness: 0.05,
    })),
    warmCedar: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x996a42,
      ...pbrWalnut,
      bumpScale: 0.014,
      roughness: 0.62,
      metalness: 0.04,
    })),
    agedPlaster: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xede0cc,
      ...pbrPlaster,
      bumpScale: 0.024,
      roughness: 0.88,
      metalness: 0.02,
    })),
    fractureBrick: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f5b46,
      ...pbrCobble,
      bumpScale: 0.026,
      roughness: 0.86,
      metalness: 0.04,
    })),
    fractureEdgeGlow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.28,
      roughness: 0.35,
      metalness: 0.15,
    })),
    brassRing: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4b06a,
      roughness: 0.30,
      metalness: 0.84,
    })),
    wetGranite: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x556275,
      ...pbrCobble,
      bumpScale: 0.022,
      roughness: 0.42,
      metalness: 0.10,
    })),
    darkSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x18202c,
      roughness: 0.34,
      metalness: 0.84,
    })),
    gunmetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2b3648,
      roughness: 0.38,
      metalness: 0.78,
    })),
    chromeBand: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe5f0,
      roughness: 0.20,
      metalness: 0.90,
    })),
    reflectorWarm: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4c67a,
      emissive: new THREE.Color(0xe5a24a),
      emissiveIntensity: 0.42,
      roughness: 0.25,
      metalness: 0.35,
    })),
    tiebackLinen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6d4b2,
      roughness: 0.78,
      metalness: 0.04,
    })),
    drainDark: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x05080f,
    })),
  };

  const curtains = [];
  const wetPuddles = [];
  const contactShadows = [];

  // ==========================================================================
  // 一、R2 前景克制框景（严格清除室内侵入枝叶与遮挡主红绿灯的前景灯罩，仅在右缘安全边角保留现代护栏）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'prologue_crosswalk_foreground_frame';
  group.add(fgGroup);

  const fgZRight = Math.max(fgMinZ + 1.25, 4.65);

  // 右下安全边角现代漆黑反光人行护栏段（严格位于斑马线东侧外缘 x ∈ [12.35, 13.95]，绝不切割斑马线与红绿灯视野）
  const fgUrbanGroup = new THREE.Group();
  fgGroup.add(fgUrbanGroup);

  const fgRailXs = [12.35, 13.95];
  for (let i = 0; i < fgRailXs.length; i++) {
    const rx = fgRailXs[i];
    const baseFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.10, 0.12, 0.055, 10)), mats.gunmetal);
    baseFlange.position.set(rx, 0.028, fgZRight);
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.88, 10)), mats.darkSteel);
    post.position.set(rx, 0.47, fgZRight);
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.054, 10, 8)), mats.chromeBand);
    cap.position.set(rx, 0.91, fgZRight);
    const reflectBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.08, 10)), mats.reflectorWarm);
    reflectBand.position.set(rx, 0.72, fgZRight);
    fgUrbanGroup.add(baseFlange, post, cap, reflectBand);

    const rSh = H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.40, y: 0.011, color: 0x070c16, shape: 'oval' });
    rSh.position.set(rx, 0.011, fgZRight);
    fgUrbanGroup.add(rSh);
    contactShadows.push({ decal: rSh, baseOp: 0.40 });
  }
  [0.80, 0.44].forEach((ry) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 1.60, 8)), mats.gunmetal);
    bar.rotation.z = Math.PI * 0.5;
    bar.position.set(13.15, ry, fgZRight);
    fgUrbanGroup.add(bar);
  });

  // ==========================================================================
  // 二、R3 中景立面解积木化（教室窗框木线、折褶薄纱窗帘、断裂带碎墙、人行道缘石/防撞柱/排水格栅）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'prologue_crosswalk_midground_polish';
  group.add(midGroup);

  // 2.1 左半教室窗框胡桃木线脚、窗台挑檐托木与窗帘挂杆（x: -8.9 ~ -1.0, z ≈ -4.90）
  const winMoldGroup = new THREE.Group();
  winMoldGroup.position.set(-4.95, 0, -4.86);
  midGroup.add(winMoldGroup);

  // 窗台胡桃木倒角厚挑檐与底托线脚
  const sillNose = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.12, 0.075, 0.16)), mats.walnutTrim);
  sillNose.position.set(0, 1.355, 0.20);
  const sillApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.96, 0.11, 0.08)), mats.warmCedar);
  sillApron.position.set(0, 1.24, 0.06);
  // 窗台底 5 枚木托牙
  for (let b = -3.4; b <= 3.41; b += 1.7) {
    const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.14, 0.14)), mats.walnutTrim);
    corbel.position.set(b, 1.21, 0.12);
    winMoldGroup.add(corbel);
  }
  // 左右竖向木贴脸窗框柱与顶冠线脚
  [-3.94, 3.92].forEach((wx) => {
    const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 4.38, 0.12)), mats.walnutTrim);
    jamb.position.set(wx, 3.46, 0.03);
    const bead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 4.32, 0.15)), mats.warmCedar);
    bead.position.set(wx + (wx < 0 ? 0.06 : -0.06), 3.46, 0.05);
    winMoldGroup.add(jamb, bead);
  });
  const headCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.24, 0.14, 0.18)), mats.walnutTrim);
  headCornice.position.set(0, 5.62, 0.05);
  const curtainRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 8.15, 10)), mats.walnutTrim);
  curtainRail.rotation.z = Math.PI * 0.5;
  curtainRail.position.set(0, 5.49, 0.15);
  // 窗帘杆端头圆木饰、挂杆托架与精准对齐每幅窗帘波峰的铜挂环 + 挂钩
  [-4.10, 4.10].forEach((fx) => {
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 8, 8)), mats.brassRing);
    finial.position.set(fx, 5.49, 0.15);
    const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.05, 0.16)), mats.brassRing);
    bracket.position.set(fx * 0.94, 5.49, 0.08);
    winMoldGroup.add(finial, bracket);
  });
  const ringXs = [-3.85, -3.60, -3.35, -3.10, -2.85, 2.75, 3.00, 3.25, 3.50, 3.75];
  const ringGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.007, 6, 12));
  const clipGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.038, 6));
  ringXs.forEach((rx) => {
    const ring = new THREE.Mesh(ringGeo, mats.brassRing);
    ring.rotation.y = Math.PI * 0.5;
    ring.position.set(rx, 5.49, 0.15);
    const clip = new THREE.Mesh(clipGeo, mats.brassRing);
    clip.position.set(rx, 5.448, 0.15);
    winMoldGroup.add(ring, clip);
  });
  winMoldGroup.add(sillNose, sillApron, headCornice, curtainRail);

  // 教室实墙竖向木饰柱线与墙顶石膏阴角线（破除大平面墙体积木感）
  [-18.22, -14.66, -9.00].forEach((px) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 6.18, 0.10)), mats.warmCedar);
    pil.position.set(px, 3.09, -4.88);
    midGroup.add(pil);
  });
  const ceilingCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(17.5, 0.14, 0.16)), mats.agedPlaster);
  ceilingCrown.position.set(-9.8, 6.12, -4.88);
  midGroup.add(ceilingCrown);

  // 2.2 左半教室窗畔立体米白薄纱窗帘（零偏航精准挂合铜环 + 立体布艺束带与窗框黄铜挂钩）
  const curtainSpecs = [
    { x: -8.30, y: 5.445, z: -4.71, jambX: -8.84, dir: -1, phase: 0.0 },
    { x: -1.70, y: 5.445, z: -4.71, jambX: -1.08, dir: 1, phase: 1.85 },
  ];
  for (let i = 0; i < curtainSpecs.length; i++) {
    const cs = curtainSpecs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.16,
      height: 3.92,
      primaryColor: '#fbf5e6',
      accentColor: '#d9bc8c',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.11,
      swallowtail: false,
      tieBack: true,
      fringe: false,
      withRod: false,
      anchor: 'top',
    });
    if (curtain.clothMesh && curtain.clothMesh.material) {
      curtain.clothMesh.material.transparent = true;
      curtain.clothMesh.material.opacity = 0.84;
      curtain.clothMesh.material.emissive = new THREE.Color(0xffd699);
      curtain.clothMesh.material.emissiveIntensity = 0.14;
      curtain.clothMesh.material.roughness = 0.82;
    }
    curtain.position.set(cs.x, cs.y, cs.z);
    midGroup.add(curtain);
    curtains.push({ banner: curtain, phase: cs.phase });

    // 真实束腰布艺绑带（在 downT=0.62 束腰处 y ≈ 3.015 紧裹纱帘并牵向窗框柱黄铜挂钩）
    const waistY = cs.y - 3.92 * 0.62;
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cs.jambX, waistY + 0.04, -4.81),
      new THREE.Vector3(cs.x + cs.dir * 0.30, waistY - 0.02, -4.56),
      new THREE.Vector3(cs.x, waistY - 0.05, -4.53),
      new THREE.Vector3(cs.x - cs.dir * 0.34, waistY - 0.01, -4.64),
      new THREE.Vector3(cs.jambX, waistY + 0.01, -4.80),
    ]);
    const tieStrap = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(strapCurve, 20, 0.022, 8, false)),
      mats.tiebackLinen
    );
    // 窗框木柱上的黄铜束带挂钩底座与圆钮
    const hookBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.024, 10)), mats.brassRing);
    hookBase.rotation.x = Math.PI * 0.5;
    hookBase.position.set(cs.jambX, waistY + 0.025, -4.81);
    const hookStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.012, 0.085, 8)), mats.brassRing);
    hookStem.rotation.x = Math.PI * 0.5;
    hookStem.position.set(cs.jambX, waistY + 0.025, -4.77);
    const hookKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), mats.brassRing);
    hookKnob.position.set(cs.jambX, waistY + 0.035, -4.725);
    midGroup.add(tieStrap, hookBase, hookStem, hookKnob);
  }

  // 2.3 中央断裂带锯齿倒角撕裂边缘精修（用优雅倒角 ExtrudeGeometry 替代堆叠矩形砖块）
  const fractureGroup = new THREE.Group();
  fractureGroup.position.set(-1.02, 0, -5.04);
  midGroup.add(fractureGroup);

  // 窗下墙体与窗上楣墙的流线锯齿状倒角撕裂饰边
  function createJaggedTearMesh(points2D, depth, mat) {
    const sh = new THREE.Shape();
    sh.moveTo(points2D[0][0], points2D[0][1]);
    for (let i = 1; i < points2D.length; i++) sh.lineTo(points2D[i][0], points2D[i][1]);
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    }));
    geo.translate(0, 0, -depth * 0.5);
    return new THREE.Mesh(geo, mat);
  }

  const lowerWallTear = createJaggedTearMesh([
    [-0.06, 0.0], [0.22, 0.0], [0.14, 0.24], [0.28, 0.48], [0.16, 0.72],
    [0.24, 0.98], [0.10, 1.20], [0.18, 1.36], [-0.06, 1.36],
  ], 0.26, mats.agedPlaster);
  const lowerEdgeGlow = createJaggedTearMesh([
    [0.14, 0.0], [0.23, 0.0], [0.15, 0.24], [0.29, 0.48], [0.17, 0.72],
    [0.25, 0.98], [0.11, 1.20], [0.19, 1.36], [0.12, 1.36], [0.08, 1.20],
    [0.20, 0.98], [0.12, 0.72], [0.23, 0.48], [0.10, 0.24],
  ], 0.29, mats.fractureEdgeGlow);
  const upperWallTear = createJaggedTearMesh([
    [-0.06, 5.52], [0.18, 5.52], [0.12, 5.74], [0.26, 5.96], [0.16, 6.22], [-0.06, 6.22],
  ], 0.26, mats.agedPlaster);
  const upperEdgeGlow = createJaggedTearMesh([
    [0.14, 5.52], [0.20, 5.52], [0.14, 5.74], [0.28, 5.96], [0.18, 6.22], [0.12, 6.22],
    [0.22, 5.96], [0.09, 5.74],
  ], 0.29, mats.fractureEdgeGlow);
  fractureGroup.add(lowerWallTear, lowerEdgeGlow, upperWallTear, upperEdgeGlow);

  // 天花板右断口流线锯齿倒角撕裂檐边（紧贴 ceilingSlab 右缘 x = -1.70，y = 6.25）
  const ceilTearShape = new THREE.Shape();
  ceilTearShape.moveTo(-0.08, -3.72);
  ceilTearShape.lineTo(0.18, -3.72);
  ceilTearShape.lineTo(0.06, -2.55);
  ceilTearShape.lineTo(0.24, -1.45);
  ceilTearShape.lineTo(0.08, -0.35);
  ceilTearShape.lineTo(0.26, 0.85);
  ceilTearShape.lineTo(0.10, 2.05);
  ceilTearShape.lineTo(0.20, 3.30);
  ceilTearShape.lineTo(-0.08, 3.72);
  ceilTearShape.closePath();
  const ceilTearGeo = tracker.geo(new THREE.ExtrudeGeometry(ceilTearShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  }));
  ceilTearGeo.rotateX(Math.PI * 0.5);
  const ceilTearMesh = new THREE.Mesh(ceilTearGeo, mats.agedPlaster);
  ceilTearMesh.position.set(-0.66, 6.33, 3.64);
  const ceilRimMesh = new THREE.Mesh(ceilTearGeo, mats.fractureEdgeGlow);
  ceilRimMesh.scale.set(1.06, 0.35, 1.005);
  ceilRimMesh.position.set(-0.62, 6.24, 3.64);
  fractureGroup.add(ceilTearMesh, ceilRimMesh);

  // 2.4 右半段人行道精细化：花岗岩路缘压顶（斑马线低坡段严格避让零悬空）、防撞柱、排水格栅与便利店门框立柱
  const urbanTrimGroup = new THREE.Group();
  midGroup.add(urbanTrimGroup);

  // 路缘花岗岩压顶条（严格跳过斑马线无障碍低坡段 x ∈ [4.8, 9.0]，零悬空滑板砖！）
  for (let cx = 2.0; cx <= 21.4; cx += 1.54) {
    if (cx + 0.74 > 4.75 && cx - 0.74 < 9.10) continue;
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.028, 0.18)), mats.wetGranite);
    coping.position.set(cx, 0.214, -3.42);
    urbanTrimGroup.add(coping);
  }

  // 3 处道路边缘铸铁雨水排水格栅（全部避开斑马线 x ∈ [4.4, 9.6]！）
  const drainXs = [2.65, 10.75, 16.45];
  const drainFrameGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.022, 0.40));
  const drainWellGeo = tracker.geo(new THREE.PlaneGeometry(0.66, 0.30));
  drainWellGeo.rotateX(-Math.PI * 0.5);
  const drainBarGeo = tracker.geo(new THREE.BoxGeometry(0.028, 0.026, 0.32));

  for (let i = 0; i < drainXs.length; i++) {
    const dg = new THREE.Group();
    dg.position.set(drainXs[i], 0.008, -3.12);
    const frame = new THREE.Mesh(drainFrameGeo, mats.gunmetal);
    const well = new THREE.Mesh(drainWellGeo, mats.drainDark);
    well.position.y = 0.012;
    dg.add(frame, well);
    for (let b = -3; b <= 3; b++) {
      const bar = new THREE.Mesh(drainBarGeo, mats.darkSteel);
      bar.position.set(b * 0.09, 0.014, 0);
      dg.add(bar);
    }
    urbanTrimGroup.add(dg);
  }

  // 人行道缘侧 3 根现代暗钢防撞柱（精准位于护栏衔接节点 x = 4.92, 13.75, 18.20，绝不挡斑马线低坡与控制箱）
  const curbBollardXs = [4.92, 13.75, 18.20];
  for (let i = 0; i < curbBollardXs.length; i++) {
    const bx = curbBollardXs[i];
    const bg = new THREE.Group();
    bg.position.set(bx, 0.18, -3.55);
    const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.10, 0.07, 10)), mats.gunmetal);
    collar.position.y = 0.035;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.068, 0.78, 10)), mats.darkSteel);
    shaft.position.y = 0.42;
    const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.066, 0.066, 0.065, 10)), mats.chromeBand);
    band.position.y = 0.68;
    const dome = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.062, 10, 8)), mats.darkSteel);
    dome.position.y = 0.81;
    bg.add(collar, shaft, band, dome);
    urbanTrimGroup.add(bg);

    const bSh = H.createContactShadowDecal(tracker, { w: 0.44, d: 0.44, opacity: 0.36, y: 0.188, color: 0x070c16, shape: 'oval' });
    bSh.position.set(bx, 0.188, -3.55);
    urbanTrimGroup.add(bSh);
    contactShadows.push({ decal: bSh, baseOp: 0.36 });
  }

  // 24H 便利店门面铝合金立柱与金属门槛踢脚板（精准齐平 z = -5.42，完整让出内凹发光橱窗）
  [7.16, 10.56, 12.24, 15.64].forEach((sx) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 2.98, 0.12)), mats.gunmetal);
    pil.position.set(sx, 1.67, -5.42);
    urbanTrimGroup.add(pil);
  });
  const storeKickplate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.64, 0.16, 0.10)), mats.darkSteel);
  storeKickplate.position.set(11.4, 0.26, -5.42);
  urbanTrimGroup.add(storeKickplate);

  // ==========================================================================
  // 三、R4 深夜雨后深靛霓虹倒影水洼（专属暗夜 Shader：深靛湿沥青底 + 极柔羽化边缘 + 细长青/粉/红绿霓虹水波倒影，零白昼蓝天白云！）
  // ==========================================================================
  function createMidnightNeonPuddle({ radiusX, radiusZ, y, seed, neonTintA, neonTintB, sigTint, opacity }) {
    const g = new THREE.Group();
    const geo = tracker.geo(new THREE.PlaneGeometry(radiusX * 2.4, radiusZ * 2.4));
    geo.rotateX(-Math.PI * 0.5);

    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      uniforms: {
        uTime: { value: 0 },
        uSeed: { value: seed * 0.137 },
        uOpacity: { value: opacity },
        uNight: { value: 0.88 },
        uFlash: { value: 0.0 },
        uNeonA: { value: new THREE.Color(neonTintA) },
        uNeonB: { value: new THREE.Color(neonTintB) },
        uSigCol: { value: new THREE.Color(sigTint) },
        uStepPos: { value: new THREE.Vector2(0, 0) },
        uStepTime: { value: -20.0 },
        uRadii: { value: new THREE.Vector2(radiusX, radiusZ) },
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
        uniform float uSeed;
        uniform float uOpacity;
        uniform float uNight;
        uniform float uFlash;
        uniform vec3 uNeonA;
        uniform vec3 uNeonB;
        uniform vec3 uSigCol;
        uniform vec2 uStepPos;
        uniform float uStepTime;
        uniform vec2 uRadii;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        void main() {
          vec2 p = (vUv - 0.5) * 2.4;
          float ang = atan(p.y, p.x);
          // 有机不规则水洼轮廓（多谐波扰动，零硬切椭圆边）
          float shapeMod = 1.0
            + 0.14 * sin(ang * 2.0 + uSeed * 3.1)
            + 0.09 * cos(ang * 3.0 - uSeed * 5.7)
            + 0.05 * sin(ang * 5.0 + uSeed * 1.9);
          float r = length(p) / shapeMod;

          // 超柔羽化透明外缘，自然融进深色湿沥青
          float edgeMask = 1.0 - smoothstep(0.28, 1.02, r);
          if (edgeMask <= 0.002) discard;

          // 极细微的雨滴水面涟漪扰动
          float waveA = sin(p.y * 18.0 + uTime * 2.4 + sin(p.x * 9.0 + uSeed)) * 0.5 + 0.5;
          float waveB = cos(p.y * 27.0 - uTime * 3.1 + p.x * 11.0) * 0.5 + 0.5;
          float rippleWarp = (waveA - 0.5) * 0.10 + (waveB - 0.5) * 0.06;

          // 深夜镜面深靛黑底色（绝不反射白昼晴空白云）
          vec3 baseCol = vec3(0.018, 0.028, 0.054) * (0.85 + 0.25 * (1.0 - r));

          // 纵向拉长的柔和霓虹/信号灯湿润倒影光柱
          float streakA = exp(-pow((p.x + 0.28 + rippleWarp) / 0.24, 2.0)) * (0.48 + 0.52 * waveA);
          float streakB = exp(-pow((p.x - 0.34 - rippleWarp) / 0.22, 2.0)) * (0.46 + 0.54 * waveB);
          float streakSig = exp(-pow((p.x - 0.02 + rippleWarp * 1.3) / 0.28, 2.0)) * (0.42 + 0.58 * sin(p.y * 14.0 + uTime * 2.0) * 0.5 + 0.25);
          float vFade = 1.0 - smoothstep(0.15, 0.92, abs(p.y));

          float nightBoost = 0.55 + 0.55 * uNight;
          vec3 col = baseCol;
          col += uNeonA * streakA * vFade * 0.34 * nightBoost;
          col += uNeonB * streakB * vFade * 0.28 * nightBoost;
          col += uSigCol * streakSig * vFade * 0.24 * nightBoost;

          // 细微雨点同心微圈
          vec2 cell = floor((p + uSeed) * 3.2);
          vec2 loc = fract((p + uSeed) * 3.2) - 0.5;
          float rnd = hash21(cell);
          float ph = fract(uTime * (0.55 + rnd * 0.45) + rnd * 6.28);
          float dr = length(loc - (vec2(hash21(cell + 7.1), hash21(cell + 13.7)) - 0.5) * 0.45);
          float rainRing = smoothstep(0.045, 0.0, abs(dr - ph * 0.38)) * (1.0 - ph);
          col += vec3(0.28, 0.48, 0.68) * rainRing * 0.28;

          // 主角踏水涟漪（若有触发）
          float sdt = uTime - uStepTime;
          if (sdt > 0.0 && sdt < 2.2) {
            vec2 spNorm = uStepPos / max(uRadii, vec2(0.1));
            float sd = length(p - spNorm);
            float sr = sdt * 0.85;
            float sRing = smoothstep(0.08, 0.0, abs(sd - sr)) * (1.0 - sdt / 2.2);
            col += vec3(0.42, 0.76, 0.96) * sRing * 0.55;
          }

          col += vec3(0.24, 0.36, 0.52) * uFlash * 0.38;
          float alpha = edgeMask * edgeMask * uOpacity;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
        }
      `,
    }));

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = y;
    mesh.renderOrder = 1;
    g.add(mesh);

    g.update = (elapsed, env = {}) => {
      mat.uniforms.uTime.value = elapsed || 0;
      mat.uniforms.uNight.value = typeof env.nightFactor === 'number' ? env.nightFactor : 0.88;
      mat.uniforms.uFlash.value = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0.0;
    };
    g.triggerRipple = (lx, lz) => {
      mat.uniforms.uStepPos.value.set(lx, lz);
      mat.uniforms.uStepTime.value = mat.uniforms.uTime.value;
    };
    return g;
  }

  const puddleSpecs = [
    // ① 过渡带右缘路边水洼（可行走区内，靠深蓝书包侧，映照微弱冷青/暖黄光痕）
    { x: 2.45, z: -2.38, rx: 1.15, rz: 0.55, ry: 0.14, y: 0.012, neonTintA: 0x0ea5e9, neonTintB: 0xf59e0b, sigTint: 0x22c55e, opacity: 0.58, seed: 109, walkable: true },
    // ② 斑马线南缘路外暗夜水洼（严格 z > 3.35，承接红绿灯微光倒影）
    { x: 6.45, z: 3.65, rx: 1.42, rz: 0.52, ry: -0.07, y: 0.012, neonTintA: 0x22c55e, neonTintB: 0x06b6d4, sigTint: 0x38bdf8, opacity: 0.56, seed: 217, walkable: false },
    // ③ 便利店门前人行道湿润暗镜滩（坐落于人行道顶面 y = 0.18，倒映青/粉霓虹丝）
    { x: 12.15, z: -4.32, rx: 1.38, rz: 0.50, ry: 0.05, y: 0.190, neonTintA: 0x06b6d4, neonTintB: 0xec4899, sigTint: 0xfde68a, opacity: 0.54, seed: 331, walkable: false },
    // ④ 东侧路缘水洼（可行走区内，避开双黄线与轿车轮胎）
    { x: 15.85, z: -2.58, rx: 1.22, rz: 0.50, ry: -0.14, y: 0.012, neonTintA: 0xec4899, neonTintB: 0x0ea5e9, sigTint: 0x60a5fa, opacity: 0.56, seed: 443, walkable: true },
  ];

  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = createMidnightNeonPuddle({
      radiusX: ps.rx,
      radiusZ: ps.rz,
      y: ps.y,
      seed: ps.seed,
      neonTintA: ps.neonTintA,
      neonTintB: ps.neonTintB,
      sigTint: ps.sigTint,
      opacity: ps.opacity,
    });
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    midGroup.add(puddle);
    wetPuddles.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      walkable: ps.walkable,
      lastStepTime: -10,
    });
  }

  // ==========================================================================
  // 四、R4 全场环境光遮蔽接触阴影（H.createContactShadowDecal）彻底去悬浮
  // ==========================================================================
  const warmAo = 0x261a10; // 左半夕阳教室暖褐阴影
  const coolAo = 0x070c16; // 右半雨夜都市冷靛阴影

  const staticShadowSpecs = [
    // --- 左半段：教室 3 组课桌与座椅、讲台、扫帚、墙根、冰晶裂隙 ---
    { x: -9.60, z: -1.45, w: 1.48, d: 0.96, op: 0.36, y: 0.009, color: warmAo, shape: 'rect' },
    { x: -9.54, z: -0.90, w: 0.78, d: 0.72, op: 0.30, y: 0.009, color: warmAo, shape: 'oval', ry: 0.16 },
    { x: -6.20, z: -2.55, w: 1.46, d: 0.94, op: 0.35, y: 0.009, color: warmAo, shape: 'rect' },
    { x: -6.16, z: -2.01, w: 0.76, d: 0.70, op: 0.28, y: 0.009, color: warmAo, shape: 'oval', ry: -0.12 },
    { x: -12.70, z: -2.55, w: 1.46, d: 0.94, op: 0.35, y: 0.009, color: warmAo, shape: 'rect' },
    { x: -12.66, z: -2.01, w: 0.76, d: 0.70, op: 0.28, y: 0.009, color: warmAo, shape: 'oval', ry: 0.08 },
    // 讲台与靠墙值日扫帚
    { x: -15.20, z: -3.70, w: 1.48, d: 1.02, op: 0.40, y: 0.009, color: warmAo, shape: 'rect' },
    { x: -14.22, z: -4.58, w: 0.56, d: 0.42, op: 0.30, y: 0.009, color: warmAo, shape: 'oval' },
    // 教室后墙踢脚线沿线柔和压地阴影
    { x: -13.60, z: -4.76, w: 9.8, d: 0.62, op: 0.24, y: 0.008, color: warmAo, shape: 'rect' },
    { x: -4.95, z: -4.76, w: 7.9, d: 0.62, op: 0.22, y: 0.008, color: warmAo, shape: 'rect' },
    // 左侧冰晶裂隙双晶簇与左前角霜晶
    { x: -17.65, z: -1.05, w: 1.45, d: 1.45, op: 0.36, y: 0.010, color: 0x0b2038, shape: 'oval' },
    { x: -17.35, z: 1.18, w: 1.25, d: 1.25, op: 0.34, y: 0.010, color: 0x0b2038, shape: 'oval' },
    { x: -16.20, z: 4.35, w: 1.10, d: 1.10, op: 0.32, y: 0.010, color: 0x0b2038, shape: 'oval' },
    // --- 右半段：人行道红绿灯柱与控制箱、便利店门面、伞架、自动贩卖机、邮筒、电线杆、护栏、前缘警示柱 ---
    { x: 5.80, z: -4.10, w: 1.10, d: 1.10, op: 0.46, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 5.18, z: -4.14, w: 1.05, d: 0.82, op: 0.44, y: 0.188, color: coolAo, shape: 'rect' },
    { x: 11.40, z: -5.36, w: 9.00, d: 0.90, op: 0.40, y: 0.187, color: coolAo, shape: 'rect' },
    { x: 9.52, z: -5.18, w: 0.68, d: 0.48, op: 0.36, y: 0.188, color: coolAo, shape: 'rect' },
    { x: 16.25, z: -5.65, w: 1.55, d: 1.22, op: 0.44, y: 0.188, color: coolAo, shape: 'rect' },
    { x: 4.15, z: -3.95, w: 0.88, d: 0.88, op: 0.42, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 1.25, z: -4.65, w: 0.95, d: 0.95, op: 0.44, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 17.40, z: -5.10, w: 0.95, d: 0.95, op: 0.44, y: 0.188, color: coolAo, shape: 'oval' },
    { x: 3.48, z: -3.56, w: 3.25, d: 0.48, op: 0.32, y: 0.187, color: coolAo, shape: 'rect' },
    { x: 15.85, z: -3.56, w: 4.50, d: 0.48, op: 0.32, y: 0.187, color: coolAo, shape: 'rect' },
    { x: 2.65, z: 4.35, w: 0.62, d: 0.62, op: 0.42, y: 0.010, color: coolAo, shape: 'oval' },
    { x: 14.85, z: 4.35, w: 0.62, d: 0.62, op: 0.42, y: 0.010, color: coolAo, shape: 'oval' },
  ];

  for (let i = 0; i < staticShadowSpecs.length; i++) {
    const s = staticShadowSpecs[i];
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: s.color,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // 浅蓝静止轿车专属底盘 + 4 轮胎接触阴影组（每帧只读跟随 carGroupRef.position.x 精准贴地）
  const carShadowGroup = new THREE.Group();
  carShadowGroup.position.set(11.45, 0, -1.55);
  carShadowGroup.rotation.y = 0.08;
  midGroup.add(carShadowGroup);

  const carBodyShadow = H.createContactShadowDecal(tracker, {
    w: 4.90,
    d: 2.26,
    opacity: 0.56,
    y: 0.010,
    color: coolAo,
    shape: 'rect',
  });
  carBodyShadow.position.x = 0.26;
  carShadowGroup.add(carBodyShadow);
  contactShadows.push({ decal: carBodyShadow, baseOp: 0.56 });

  const tireOffsets = [
    [-1.00, 0.88],
    [-1.00, -0.88],
    [1.55, 0.88],
    [1.55, -0.88],
  ];
  for (let i = 0; i < tireOffsets.length; i++) {
    const [tx, tz] = tireOffsets[i];
    const tireSh = H.createContactShadowDecal(tracker, {
      w: 0.84,
      d: 0.42,
      opacity: 0.58,
      y: 0.012,
      color: 0x04070d,
      shape: 'oval',
    });
    tireSh.position.set(tx, 0.012, tz);
    carShadowGroup.add(tireSh);
    contactShadows.push({ decal: tireSh, baseOp: 0.58 });
  }

  // ==========================================================================
  // 五、R7 每帧动画联动（零每帧 GC）与 dispose() 完整释放/复原
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const t = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.26;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.35;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0.25;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0.85;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 教室立体米白薄纱窗帘夏日微风拂动
    const curtainStrength = 0.42 + wind * 1.35;
    for (let i = 0; i < curtains.length; i++) {
      const c = curtains[i];
      c.banner.sway(t + c.phase, curtainStrength);
    }

    // 2. 雨后路缘与人行道暗夜霓虹水洼倒影与主角踏水涟漪
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.update(t, env);
      if (wp.walkable && playerMoved && t - wp.lastStepTime > 0.32) {
        const dx = env.playerX - wp.x;
        const dz = env.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.92) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = t;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }

    // 3. 轿车接触阴影精准跟随基底轿车微移
    if (carGroupRef) {
      carShadowGroup.position.x = carGroupRef.position.x;
    }

    // 4. 反光条微弱脉动 & 接触阴影自然呼吸
    mats.reflectorWarm.emissiveIntensity = 0.30 + nightF * 0.22 + duskF * 0.14;
    mats.fractureEdgeGlow.emissiveIntensity = 0.22 + 0.08 * Math.sin(t * 1.9) + flash * 0.35;

    const shadowScale = 0.84 + 0.16 * Math.max(sunF, duskF);
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
  }

  function dispose() {
    for (let i = 0; i < hiddenCurtains.length; i++) {
      const item = hiddenCurtains[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenCurtains.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/prologue_crosswalk/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 前世记忆 · 槐树教室与雨夜十字路口（prologue_crosswalk）— 细致物品景与原著感微交互层（Props Layer）
 *
 * 严格遵循零 import、零新增 PointLight、全器物配接触阴影（H.createContactShadowDecal）与双幕色彩隔离规范：
 *   1. R5 英雄级器物①：路缘遗落的深蓝帆布书包与散落微湿笔记（x = 3.15, z = -2.90）
 *      多部件精雕帆布主袋、斜搭肩带、金属拉链扣与一枚淡蓝雪花挂饰 + H.createDetailedBookstack 摊开笔记与课本。
 *   2. R5 英雄级器物②：夏日教室窗边细节组与值日课表公告木架
 *      - 窗台现代校园玻璃茶杯与不锈钢保温杯 + 折叠素白手帕与风吹落的白槐花枝；
 *      - 教室窗间清爽原木铝合金校园公告课表板（1024×768 高对比清晰手写夏日课表）。
 *   3. R5 英雄级器物③：雨夜街角现代日式极简铝合金 LED 路灯与人行照明矮柱（零 PointLight）
 *      克制冷白雾晕映照雨夜人行道，100% 契合现代东京霓虹十字路口。
 *   4. R6 次级微细节与记忆烟火气：
 *      左半飘落白槐花瓣与散页（H.createGroundScatterCluster petals/papers）+ 窗外矮灌丛；
 *      右半湿落叶与碎石（leaves/pebbles）+ 街角湿润水泥花坛灌丛，并配柔和羽化奶油白槐花瓣微粒。
 *   5. R8 3 处克制清淡的原著感 [E] 微交互（全部严格位于 walkBounds 内且与既有出口/交互点间距 >= 3.0m）：
 *      - 「人行道旁遗落的深蓝书包」(3.25, -2.15)
 *      - 「窗台风里落下的白色槐花」(-3.85, -2.35)
 *      - 「教室墙上的夏日值日课表」(-8.45, -2.45)
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createCanvasTex(THREE, tracker, canvas) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 程序化绘制：高清晰高对比现代中学夏日课表与值日公告栏 CanvasTexture（1024×768）
 */
function createSummerTimetableTexture(THREE, tracker) {
  const w = 1024;
  const h = 768;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 温润软木公告底板 + 细腻木颗粒纹理
  ctx.fillStyle = '#c59c6d';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const px = ((i * 397) % 1024);
    const py = ((i * 613) % 768);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 86, 44, 0.12)' : 'rgba(255, 240, 212, 0.10)';
    ctx.fillRect(px, py, 5, 3);
  }

  // 左侧主白纸：高二（三）班夏日课表（高对比大字排版）
  ctx.fillStyle = 'rgba(42, 26, 12, 0.18)';
  ctx.fillRect(42, 46, 588, 686);
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(34, 36, 588, 686);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 36, 588, 686);

  // 顶部深蓝校园标题横条
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(48, 50, 560, 78);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('高二（三）班 · 夏日课表', 328, 90);

  // 表格线
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.5;
  for (let r = 0; r <= 6; r++) {
    const y = 152 + r * 80;
    ctx.beginPath();
    ctx.moveTo(52, y);
    ctx.lineTo(604, y);
    ctx.stroke();
  }
  [52, 138, 294, 449, 604].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 152);
    ctx.lineTo(x, 632);
    ctx.stroke();
  });

  // 表头淡蓝底色
  ctx.fillStyle = 'rgba(219, 234, 254, 0.72)';
  ctx.fillRect(54, 154, 548, 76);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
  ctx.fillText('节次', 95, 192);
  ctx.fillText('周三', 216, 192);
  ctx.fillText('周四', 372, 192);
  ctx.fillText('周五', 526, 192);

  const rows = [
    ['一', '语文', '外语', '语文'],
    ['二', '数学', '数学', '几何'],
    ['三', '物理', '历史', '外语'],
    ['四', '历史', '地理', '历史'],
    ['五', '自习', '体活', '值日'],
  ];
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 26px "Microsoft YaHei", sans-serif';
  for (let i = 0; i < rows.length; i++) {
    const ry = 272 + i * 80;
    ctx.fillText(rows[i][0], 95, ry);
    ctx.fillText(rows[i][1], 216, ry);
    ctx.fillText(rows[i][2], 372, ry);
    ctx.fillStyle = i === 4 ? '#b91c1c' : '#1e293b';
    ctx.fillText(rows[i][3], 526, ry);
    ctx.fillStyle = '#1e293b';
  }
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 23px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('注：五月放学延迟十五分钟，离室关窗。', 54, 678);

  // 右上淡绿卡片：周五值日安排
  ctx.fillStyle = 'rgba(42, 26, 12, 0.16)';
  ctx.fillRect(662, 56, 332, 336);
  ctx.fillStyle = '#f0fdf4';
  ctx.fillRect(654, 46, 332, 336);
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 3;
  ctx.strokeRect(654, 46, 332, 336);

  // 红色图钉
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(820, 72, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 32px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('周五值日安排', 820, 126);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 25px "Microsoft YaHei", sans-serif';
  ctx.fillText('• 擦黑板：林晚', 682, 188);
  ctx.fillText('• 窗台浇花：周宁', 682, 240);
  ctx.fillText('• 锁推拉窗：值日长', 682, 292);
  ctx.fillStyle = '#15803d';
  ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  ctx.fillText('窗外白槐花开了', 688, 346);

  // 右下暖黄便签：气象提醒
  ctx.fillStyle = 'rgba(42, 26, 12, 0.16)';
  ctx.fillRect(662, 424, 332, 304);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(654, 414, 332, 304);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 3;
  ctx.strokeRect(654, 414, 332, 304);
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.arc(820, 440, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#713f12';
  ctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('傍晚小记', 820, 492);
  ctx.font = 'bold 25px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#1e293b';
  ctx.fillText('晚间多阵雨，回家', 820, 552);
  ctx.fillText('过青槐通记得带伞', 820, 598);
  ctx.fillStyle = '#3f6212';
  ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  ctx.fillText('—— 五月下旬', 820, 666);

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：柔和羽化奶油白洋槐花瓣透明贴图（消除生硬白色方块纸屑）
 */
function createLocustPetalTex(THREE, tracker) {
  const sz = 128;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.clearRect(0, 0, sz, sz);

  c.save();
  c.translate(sz * 0.5, sz * 0.5);
  c.rotate(-0.22);
  const g = c.createRadialGradient(-4, -10, 4, 0, 2, 52);
  g.addColorStop(0.0, 'rgba(255, 255, 252, 0.98)');
  g.addColorStop(0.55, 'rgba(254, 250, 224, 0.92)');
  g.addColorStop(0.85, 'rgba(246, 238, 198, 0.55)');
  g.addColorStop(1.0, 'rgba(246, 238, 198, 0.0)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, -48);
  c.bezierCurveTo(36, -34, 42, 16, 12, 46);
  c.quadraticCurveTo(0, 54, -12, 46);
  c.bezierCurveTo(-42, 16, -36, -34, 0, -48);
  c.closePath();
  c.fill();

  // 柔和花瓣中心浅黄嫩脉
  c.strokeStyle = 'rgba(232, 220, 162, 0.45)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 42);
  c.quadraticCurveTo(2, 6, 0, -28);
  c.stroke();
  c.restore();

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建英雄级道具①：路缘遗落的深蓝帆布书包与淡蓝雪花小挂饰 + 旁侧微湿笔记课本
 */
function buildCurbsideSatchelEnsemble(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 接地接触阴影（主书包 + 散落课本）
  const bagShadow = H.createContactShadowDecal(tracker, {
    w: 1.05,
    d: 0.86,
    opacity: 0.52,
    y: 0.008,
    color: 0x050912,
    shape: 'oval',
  });
  bagShadow.position.set(0.0, 0.008, 0.02);
  root.add(bagShadow);

  // --- 1. 多部件精雕立体深蓝帆布书包（微斜靠在湿润路缘） ---
  const bagGroup = new THREE.Group();
  bagGroup.rotation.set(0.18, 0.34, -0.22);
  bagGroup.position.set(0, 0.21, 0);
  root.add(bagGroup);

  // 书包主袋身 + 湿润深色底包边
  const mainBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.36, 0.20)), mats.navyCanvas);
  const wetBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.47, 0.09, 0.21)), mats.navyCanvasWet);
  wetBottom.position.y = -0.145;
  // 圆润两侧滚边
  const sidePipeGeo = tracker.geo(new THREE.CylinderGeometry(0.098, 0.098, 0.35, 10));
  [-0.22, 0.22].forEach((sx) => {
    const sideRoll = new THREE.Mesh(sidePipeGeo, mats.navyCanvas);
    sideRoll.position.set(sx, 0, 0);
    bagGroup.add(sideRoll);
  });
  // 顶盖翻盖 + 两条搭扣帆布带
  const topFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.065, 0.22)), mats.navyCanvas);
  topFlap.position.set(0, 0.175, 0.01);
  topFlap.rotation.x = 0.08;
  const frontLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.15, 0.032)), mats.navyCanvas);
  frontLip.position.set(0, 0.10, 0.112);
  frontLip.rotation.x = -0.10;

  // 前拉链兜 + 金属拉链齿条与双拉头
  const frontPocket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.17, 0.055)), mats.navyCanvasWet);
  frontPocket.position.set(0, -0.06, 0.115);
  const zipTrack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.016, 0.016)), mats.silverZip);
  zipTrack.position.set(0, 0.015, 0.145);
  const zipPullA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.042, 0.012)), mats.silverZip);
  zipPullA.position.set(-0.04, -0.005, 0.154);
  zipPullA.rotation.z = 0.22;
  const zipPullB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.038, 0.012)), mats.silverZip);
  zipPullB.position.set(0.05, -0.004, 0.154);
  zipPullB.rotation.z = -0.18;

  // 双金属扣环与顶部手提耳
  [-0.13, 0.13].forEach((bx) => {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.19, 0.018)), mats.strapTrim);
    strap.position.set(bx, 0.085, 0.125);
    const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.054, 0.038, 0.026)), mats.brassBuckle);
    buckle.position.set(bx, 0.015, 0.132);
    bagGroup.add(strap, buckle);
  });
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, 0.205, -0.01),
    new THREE.Vector3(-0.05, 0.275, -0.02),
    new THREE.Vector3(0.05, 0.275, -0.02),
    new THREE.Vector3(0.09, 0.205, -0.01),
  ]);
  const handleMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 12, 0.014, 6, false)), mats.strapTrim);

  bagGroup.add(mainBody, wetBottom, topFlap, frontLip, frontPocket, zipTrack, zipPullA, zipPullB, handleMesh);

  // 斜搭垂落在湿沥青上的两条帆布肩带（世界接地自然贴合）
  const strapCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, 0.28, -0.06),
    new THREE.Vector3(-0.34, 0.14, 0.14),
    new THREE.Vector3(-0.38, 0.028, 0.34),
    new THREE.Vector3(-0.18, 0.022, 0.42),
  ]);
  const strapCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 0.26, -0.06),
    new THREE.Vector3(0.28, 0.10, -0.20),
    new THREE.Vector3(0.12, 0.024, -0.26),
  ]);
  root.add(
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurveL, 16, 0.022, 6, false)), mats.strapTrim),
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurveR, 12, 0.020, 6, false)), mats.strapTrim)
  );

  // 挂在书包右侧 D 环上的淡蓝雪花小挂饰（柔和冷冰蓝，轻小说式伏笔）
  const charmPivot = new THREE.Group();
  charmPivot.position.set(0.25, 0.05, 0.11);
  bagGroup.add(charmPivot);

  const dRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.005, 6, 12)), mats.silverZip);
  const chainLink = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.055, 6)), mats.silverZip);
  chainLink.position.y = -0.035;

  const snowflakeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf4ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.48,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const flakeRig = new THREE.Group();
  flakeRig.position.y = -0.095;
  const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.095, 0.013, 0.010));
  for (let k = 0; k < 3; k++) {
    const sp = new THREE.Mesh(spokeGeo, snowflakeMat);
    sp.rotation.z = (k / 3) * Math.PI;
    flakeRig.add(sp);
  }
  const flakeCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.022, 0)), snowflakeMat);
  flakeRig.add(flakeCore);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const charmHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93d5ff,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const charmHalo = new THREE.Sprite(charmHaloMat);
  charmHalo.position.y = -0.095;
  charmHalo.scale.set(0.32, 0.32, 1);
  charmPivot.add(dRing, chainLink, flakeRig, charmHalo);

  // --- 2. 旁侧微湿摊开的笔记本与散落精装课本（H.createDetailedBookstack） ---
  const booksAnchor = new THREE.Group();
  booksAnchor.position.set(0.56, 0.0, 0.10);
  booksAnchor.rotation.y = -0.42;
  root.add(booksAnchor);

  const booksShadow = H.createContactShadowDecal(tracker, {
    w: 1.02,
    d: 0.82,
    opacity: 0.44,
    y: 0.008,
    color: 0x050912,
    shape: 'oval',
  });
  booksShadow.position.set(0.14, 0.008, 0.05);
  booksAnchor.add(booksShadow);

  const bookstack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.86,
    seed: 42,
    withShadow: false,
  });
  booksAnchor.add(bookstack);

  // 落在一旁的一支银蓝自动铅笔与微湿松页
  const looseSheet = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.22, 0.28)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6edf4, roughness: 0.62, side: THREE.DoubleSide }))
  );
  looseSheet.rotation.set(-Math.PI * 0.5, 0, 0.35);
  looseSheet.position.set(0.26, 0.015, 0.34);
  const pencil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.17, 6)), mats.silverZip);
  pencil.rotation.set(Math.PI * 0.5, 0, 0.88);
  pencil.position.set(0.32, 0.018, 0.30);
  root.add(looseSheet, pencil);

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      bookstack.update(elapsed);
      inspectPulse = Math.max(0, inspectPulse - dt * 0.65);
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const nightF = (env && env.nightFactor) || 0.85;

      charmPivot.rotation.z = Math.sin(elapsed * 2.3) * (0.07 + wind * 0.10 + inspectPulse * 0.24);
      flakeRig.rotation.y = elapsed * (0.85 + inspectPulse * 2.8);
      snowflakeMat.emissiveIntensity = 0.42 + nightF * 0.35 + inspectPulse * 1.15;
      charmHaloMat.opacity = Math.min(0.75, 0.20 + nightF * 0.14 + inspectPulse * 0.42);
      const hs = 0.28 + inspectPulse * 0.24 + 0.03 * Math.sin(elapsed * 3.1);
      charmHalo.scale.set(hs, hs, 1);

      looseSheet.rotation.x = -Math.PI * 0.5 + Math.sin(elapsed * 3.4) * (0.02 + inspectPulse * 0.08);
    },
  };
}

/**
 * 构建英雄级道具②-A：夏日教室窗台细节组（现代校园玻璃水杯与不锈钢保温杯 + 落下的白槐花枝）
 */
function buildWindowsillSummerSet(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 窗台简约浅木杯垫托盘（含接触阴影）
  const trayShadow = H.createContactShadowDecal(tracker, {
    w: 0.64,
    d: 0.36,
    opacity: 0.28,
    y: 0.004,
    color: 0x2a1b0e,
    shape: 'rect',
  });
  root.add(trayShadow);

  const tray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.018, 0.28)), mats.cedarWood);
  tray.position.y = 0.009;
  root.add(tray);

  // 现代校园淡冰蓝不锈钢保温杯（彻底告别欧式贵族瓷茶壶）
  const thermosGroup = new THREE.Group();
  thermosGroup.position.set(-0.11, 0.018, -0.02);
  const thermosBodyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbad9ef,
    roughness: 0.26,
    metalness: 0.42,
    clearcoat: 0.65,
  }));
  const steelTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.90,
  }));
  const rubberBaseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.85,
    metalness: 0.05,
  }));
  const tBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.014, 16)), rubberBaseMat);
  tBase.position.y = 0.007;
  const tBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.043, 0.044, 0.225, 18)), thermosBodyMat);
  tBody.position.y = 0.126;
  const tCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.041, 0.043, 0.018, 18)), steelTrimMat);
  tCollar.position.y = 0.246;
  const tCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.039, 0.041, 0.052, 18)), steelTrimMat);
  tCap.position.y = 0.280;
  const tLidTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.039, 0.008, 18)), thermosBodyMat);
  tLidTop.position.y = 0.308;
  thermosGroup.add(tBase, tBody, tCollar, tCap, tLidTop);
  root.add(thermosGroup);

  // 现代透明学校玻璃直筒茶杯（内盛微温淡琥珀麦茶 + 淡淡水汽）
  const tumblerGroup = new THREE.Group();
  tumblerGroup.position.set(0.11, 0.018, 0.01);
  const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0f9ff,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  }));
  const teaMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd99b43,
    emissive: new THREE.Color(0x9a5b12),
    emissiveIntensity: 0.16,
    roughness: 0.18,
    transparent: true,
    opacity: 0.84,
  }));
  const cupBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.034, 0.016, 16)), glassMat);
  cupBase.position.y = 0.008;
  const cupWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.036, 0.125, 18, 1, true)), glassMat);
  cupWall.position.y = 0.072;
  const cupRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.003, 6, 18)), glassMat);
  cupRim.rotation.x = Math.PI * 0.5;
  cupRim.position.y = 0.135;
  const teaLiquid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.037, 0.033, 0.074, 16)), teaMat);
  teaLiquid.position.y = 0.052;
  tumblerGroup.add(cupBase, cupWall, cupRim, teaLiquid);
  root.add(tumblerGroup);

  const steamTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const steamWisps = [];
  if (steamTex) {
    for (let s = 0; s < 3; s++) {
      const sm = tracker.mat(new THREE.SpriteMaterial({
        map: steamTex,
        color: 0xfff8eb,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(sm);
      sp.position.set(0.11 + (s - 1) * 0.015, 0.18 + s * 0.06, 0.01);
      sp.scale.set(0.08 + s * 0.02, 0.11 + s * 0.02, 1);
      root.add(sp);
      steamWisps.push({ sp, sm, phase: s * 2.1 });
    }
  }

  // 窗台旁侧：叠好的素白手帕与微风吹落的白色槐花嫩枝（位置相对 root 偏移 -0.68m）
  const blossomRoot = new THREE.Group();
  blossomRoot.position.set(-0.68, 0.0, 0.02);
  root.add(blossomRoot);

  const hankyShadow = H.createContactShadowDecal(tracker, {
    w: 0.36,
    d: 0.30,
    opacity: 0.24,
    y: 0.004,
    color: 0x2a1b0e,
    shape: 'rect',
  });
  const hanky = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.24, 0.012, 0.20)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfdfaf2, roughness: 0.88 }))
  );
  hanky.position.y = 0.007;
  hanky.rotation.y = 0.16;
  blossomRoot.add(hankyShadow, hanky);

  const sprigRig = new THREE.Group();
  sprigRig.position.set(0, 0.016, 0);
  blossomRoot.add(sprigRig);

  const twigCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 0.006, 0.04),
    new THREE.Vector3(-0.02, 0.018, 0.01),
    new THREE.Vector3(0.08, 0.024, -0.02),
    new THREE.Vector3(0.15, 0.014, -0.05),
  ]);
  const twigMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4d6b3c, roughness: 0.82 }));
  const twigMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(twigCurve, 12, 0.006, 5, false)), twigMat);
  sprigRig.add(twigMesh);

  // 9 朵奶油白槐花小花苞 + 4 枚嫩绿槐叶
  const floretMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffef4,
    emissive: new THREE.Color(0xffe7a8),
    emissiveIntensity: 0.18,
    roughness: 0.56,
  }));
  const calyxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd8d688, roughness: 0.72 }));
  const leafletMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.64 }));
  const floretGeo = tracker.geo(new THREE.SphereGeometry(0.018, 7, 6));
  const calyxGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 5));
  const leafletGeo = tracker.geo(new THREE.SphereGeometry(0.022, 7, 5));

  const floretCoords = [
    [-0.04, 0.028, 0.03], [0.0, 0.034, 0.01], [0.03, 0.036, -0.01],
    [0.06, 0.034, 0.02], [0.08, 0.032, -0.03], [0.11, 0.028, -0.01],
    [0.13, 0.024, -0.04], [0.02, 0.026, -0.04], [-0.07, 0.020, 0.05],
  ];
  for (let i = 0; i < floretCoords.length; i++) {
    const [fx, fy, fz] = floretCoords[i];
    const fl = new THREE.Mesh(floretGeo, floretMat);
    fl.scale.set(1.25, 0.85, 0.92);
    fl.position.set(fx, fy, fz);
    const cal = new THREE.Mesh(calyxGeo, calyxMat);
    cal.position.set(fx - 0.01, fy - 0.006, fz);
    sprigRig.add(fl, cal);
  }
  const leafCoords = [
    [-0.09, 0.018, 0.01, 0.3], [-0.06, 0.016, 0.07, -0.4],
    [-0.02, 0.022, -0.04, 0.5], [0.05, 0.020, 0.06, -0.3],
  ];
  for (let i = 0; i < leafCoords.length; i++) {
    const [lx, ly, lz, ry] = leafCoords[i];
    const lf = new THREE.Mesh(leafletGeo, leafletMat);
    lf.scale.set(1.35, 0.24, 0.68);
    lf.rotation.y = ry;
    lf.position.set(lx, ly, lz);
    sprigRig.add(lf);
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const sunGlintMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sunGlint = new THREE.Sprite(sunGlintMat);
  sunGlint.position.set(0.02, 0.14, 0);
  sunGlint.scale.set(0.46, 0.46, 1);
  blossomRoot.add(sunGlint);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.4;
    },
    update(dt, elapsed, env) {
      for (let i = 0; i < steamWisps.length; i++) {
        const w = steamWisps[i];
        const cycle = ((elapsed * 0.42 + w.phase) % 1);
        w.sp.position.y = 0.16 + cycle * 0.22;
        w.sp.position.x = 0.11 + Math.sin(elapsed * 1.8 + w.phase) * 0.018;
        w.sm.opacity = Math.sin(cycle * Math.PI) * 0.18;
      }
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const pulse = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.4) * Math.PI) : 0;
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;

      sprigRig.position.y = 0.016 + pulse * 0.045;
      sprigRig.rotation.z = Math.sin(elapsed * 2.8) * (0.025 + wind * 0.04 + pulse * 0.12);
      floretMat.emissiveIntensity = 0.16 + pulse * 0.55;
      sunGlintMat.opacity = 0.16 + 0.06 * Math.sin(elapsed * 2.1) + pulse * 0.36;
      const sc = 0.42 + pulse * 0.35;
      sunGlint.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 构建英雄级道具②-B：现代原木与拉丝铝合金中学教室公告课表架（清爽现代校园制式，彻底移除巴洛克雕花画框）
 */
function buildClassroomTimetableStand(THREE, tracker, H, mats) {
  const root = new THREE.Group();

  // 接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.24,
    d: 0.86,
    opacity: 0.40,
    y: 0.009,
    color: 0x261a10,
    shape: 'rect',
  });
  root.add(shadow);

  const brushedAlumMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd5dde8,
    roughness: 0.30,
    metalness: 0.82,
  }));
  const birchMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc99c6b,
    roughness: 0.56,
    metalness: 0.04,
  }));
  const darkCorkBackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6b4c30,
    roughness: 0.85,
  }));

  // 简洁现代原木 A 字公告画架（前双斜腿 + 后撑腿 + 横撑 + 粉笔搁板）
  const legGeo = tracker.geo(new THREE.BoxGeometry(0.056, 1.88, 0.056));
  [-0.39, 0.39].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, birchMat);
    leg.position.set(lx, 0.92, 0.05);
    leg.rotation.x = -0.09;
    root.add(leg);
  });
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.054, 1.82, 0.054)), birchMat);
  backLeg.position.set(0, 0.87, -0.32);
  backLeg.rotation.x = 0.30;
  const shelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.044, 0.14)), birchMat);
  shelf.position.set(0, 0.97, 0.11);
  const crossLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.044, 0.044)), birchMat);
  crossLow.position.set(0, 0.36, 0.10);
  // 搁架上的粉笔盒与木直尺
  const chalkBox = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.15, 0.055, 0.095)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.85 }))
  );
  chalkBox.position.set(-0.28, 1.02, 0.12);
  const ruler = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.40, 0.012, 0.040)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a462, roughness: 0.65 }))
  );
  ruler.position.set(0.16, 0.998, 0.12);
  ruler.rotation.y = 0.08;
  root.add(backLeg, shelf, crossLow, chalkBox, ruler);

  // 清爽现代铝合金包边 + 原木内框中学公告栏
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 1.44, 0.03);
  boardGroup.rotation.x = -0.09;
  root.add(boardGroup);

  const boardW = 1.02;
  const boardH = 0.78;
  const backing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(boardW, boardH, 0.036)), darkCorkBackMat);
  boardGroup.add(backing);

  // 四边拉丝铝合金细框 + 四角连接护角
  const railHGeo = tracker.geo(new THREE.BoxGeometry(boardW + 0.05, 0.032, 0.052));
  const railVGeo = tracker.geo(new THREE.BoxGeometry(0.032, boardH + 0.05, 0.052));
  const topRail = new THREE.Mesh(railHGeo, brushedAlumMat);
  topRail.position.set(0, boardH * 0.5 + 0.014, 0.004);
  const botRail = new THREE.Mesh(railHGeo, brushedAlumMat);
  botRail.position.set(0, -boardH * 0.5 - 0.014, 0.004);
  const leftRail = new THREE.Mesh(railVGeo, brushedAlumMat);
  leftRail.position.set(-boardW * 0.5 - 0.014, 0, 0.004);
  const rightRail = new THREE.Mesh(railVGeo, brushedAlumMat);
  rightRail.position.set(boardW * 0.5 + 0.014, 0, 0.004);
  boardGroup.add(topRail, botRail, leftRail, rightRail);

  const timetableTex = createSummerTimetableTexture(THREE, tracker);
  let boardFaceMat = null;
  if (timetableTex) {
    boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: timetableTex,
      emissiveMap: timetableTex,
      emissive: new THREE.Color(0xfff1d2),
      emissiveIntensity: 0.14,
      roughness: 0.64,
      metalness: 0.02,
    }));
    const face = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(boardW - 0.02, boardH - 0.02)), boardFaceMat);
    face.position.z = 0.022;
    boardGroup.add(face);
  }

  // 侧边悬挂的简约原木「值日生」小牌（交互时轻摆）
  const tagPivot = new THREE.Group();
  tagPivot.position.set(0.55, 1.44, 0.05);
  const tagCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 5)), mats.brassBuckle);
  tagCord.position.y = -0.045;
  const tagPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.17, 0.014)), birchMat);
  tagPlate.position.y = -0.16;
  tagPivot.add(tagCord, tagPlate);
  root.add(tagPivot);

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      inspectPulse = Math.max(0, inspectPulse - dt * 0.72);
      const duskF = (env && env.duskFactor) || 0.25;
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;

      if (boardFaceMat) {
        boardFaceMat.emissiveIntensity = 0.12 + duskF * 0.10 + inspectPulse * 0.34;
      }
      tagPivot.rotation.z = Math.sin(elapsed * 2.5) * (0.04 + wind * 0.06 + inspectPulse * 0.26);
    },
  };
}

/**
 * 构建英雄级道具③：现代日式极简铝合金 LED 街角路灯与人行道照明柱（零 PointLight，100% 契合现代东京街头）
 */
function buildModernTokyoStreetLamp(THREE, tracker, H, worldTex, { height = 3.85, idx = 0, isBollard = false } = {}) {
  const root = new THREE.Group();

  const charcoalAlumMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263142,
    roughness: 0.34,
    metalness: 0.82,
  }));
  const satinSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.88,
  }));
  const ledPanelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    emissive: new THREE.Color(isBollard ? 0xffe4b0 : 0xc8e4ff),
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.08,
  }));

  const shadow = H.createContactShadowDecal(tracker, {
    w: isBollard ? 0.56 : 0.92,
    d: isBollard ? 0.56 : 0.92,
    opacity: 0.42,
    y: 0.008,
    color: 0x060b14,
    shape: 'oval',
  });
  root.add(shadow);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let mistConeMat = null;
  let mistHalo = null;

  if (isBollard) {
    // 现代极简铝合金人行道矮柱照明灯（格栅百叶发光口）
    const basePlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.125, 0.04, 14)), charcoalAlumMat);
    basePlate.position.y = 0.02;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.084, 0.64, 16)), charcoalAlumMat);
    shaft.position.y = 0.36;
    const diffuser = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.072, 0.14, 16)), ledPanelMat);
    diffuser.position.y = 0.74;
    // 防眩水平百叶遮光环
    for (let k = 0; k < 3; k++) {
      const louver = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.077, 0.006, 6, 16)), charcoalAlumMat);
      louver.rotation.x = Math.PI * 0.5;
      louver.position.y = 0.70 + k * 0.04;
      root.add(louver);
    }
    const topCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.082, 0.045, 16)), satinSilverMat);
    topCap.position.y = 0.835;
    root.add(basePlate, shaft, diffuser, topCap);

    if (glowTex) {
      mistConeMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe4b0,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      mistHalo = new THREE.Sprite(mistConeMat);
      mistHalo.position.set(0, 0.74, 0);
      mistHalo.scale.set(0.95, 0.95, 1);
      root.add(mistHalo);
    }
  } else {
    // 现代日式极简纤细铝合金悬臂 LED 街灯柱（无任何维多利亚卷草铁艺）
    const flange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.19, 0.07, 12)), charcoalAlumMat);
    flange.position.y = 0.035;
    const baseSleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.115, 0.72, 12)), charcoalAlumMat);
    baseSleeve.position.y = 0.42;
    const trimRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.098, 0.098, 0.04, 12)), satinSilverMat);
    trimRing.position.y = 0.78;
    const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.078, height - 0.78, 12)), charcoalAlumMat);
    mast.position.y = 0.78 + (height - 0.78) * 0.5;
    const topCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.060, 0.056, 0.06, 12)), satinSilverMat);
    topCap.position.y = height + 0.02;

    // 极简水平铝合金平板 LED 灯头悬臂
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.055, 0.075)), charcoalAlumMat);
    arm.position.set(0.38, height - 0.06, 0);
    const housing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.052, 0.22)), satinSilverMat);
    housing.position.set(0.74, height - 0.055, 0);
    const ledFace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.018, 0.17)), ledPanelMat);
    ledFace.position.set(0.74, height - 0.088, 0);

    root.add(flange, baseSleeve, trimRing, mast, topCap, arm, housing, ledFace);

    if (glowTex) {
      mistConeMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xc6e2ff,
        transparent: true,
        opacity: 0.20,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      mistHalo = new THREE.Sprite(mistConeMat);
      mistHalo.position.set(0.74, height - 0.16, 0);
      mistHalo.scale.set(2.10, 2.10, 1);
      root.add(mistHalo);
    }
  }

  return {
    group: root,
    update(elapsed, env) {
      const nightF = (env && env.nightFactor) ?? 0.85;
      const fogF = (env && env.fogDensity) || 0;
      const breath = 0.94 + 0.06 * Math.sin(elapsed * 2.1 + idx * 1.9);
      ledPanelMat.emissiveIntensity = (0.55 + nightF * 0.52) * breath;
      if (mistConeMat && mistHalo) {
        mistConeMat.opacity = Math.min(0.32, (0.08 + nightF * 0.14 + fogF * 0.09) * breath);
        const sc = (isBollard ? 0.90 : 1.95) + breath * 0.18;
        mistHalo.scale.set(sc, sc, 1);
      }
    },
  };
}

/* ============================================================================
 * Props 增强层入口：enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'prologue_crosswalk_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  // 共享精雕材质库
  const mats = {
    navyCanvas: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b3256,
      roughness: 0.82,
      metalness: 0.05,
    })),
    navyCanvasWet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x11213a,
      roughness: 0.48,
      metalness: 0.12,
    })),
    strapTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x263b5a,
      roughness: 0.78,
      metalness: 0.06,
    })),
    silverZip: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e2ee,
      roughness: 0.24,
      metalness: 0.90,
    })),
    brassBuckle: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc9a35b,
      roughness: 0.30,
      metalness: 0.86,
    })),
    cedarWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f6239,
      roughness: 0.62,
      metalness: 0.04,
    })),
    planterConcrete: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.76,
      metalness: 0.06,
    })),
  };

  // ==========================================================================
  // 1. R5 英雄级器物①：路缘遗落的深蓝帆布书包与散落微湿笔记（x = 3.15, z = -2.90）
  // ==========================================================================
  const satchelEnsemble = buildCurbsideSatchelEnsemble(THREE, tracker, H, worldTex, mats);
  satchelEnsemble.group.position.set(3.15, 0.005, -2.90);
  group.add(satchelEnsemble.group);

  // ==========================================================================
  // 2. R5 英雄级器物②：夏日教室窗台茶具与白槐花枝 + 窗间木架夏日值日课表
  // ==========================================================================
  const windowsillSet = buildWindowsillSummerSet(THREE, tracker, H, worldTex, mats);
  windowsillSet.group.position.set(-3.82, 1.39, -4.80);
  group.add(windowsillSet.group);

  const timetableStand = buildClassroomTimetableStand(THREE, tracker, H, mats);
  timetableStand.group.position.set(-8.62, 0.0, -4.08);
  timetableStand.group.rotation.y = 0.14;
  group.add(timetableStand.group);

  // ==========================================================================
  // 3. R5 英雄级器物③：现代日式极简铝合金 LED 路灯与人行照明矮柱（彻底替代维多利亚铸铁路灯）
  // ==========================================================================
  const cornerLanternSpecs = [
    { x: 1.95, y: 0.18, z: -4.75, ry: -Math.PI * 0.5, height: 3.85, isBollard: false },
    { x: 18.05, y: 0.18, z: -4.78, ry: -Math.PI * 0.5, height: 3.85, isBollard: false },
    { x: 10.05, y: 0.18, z: -4.58, ry: 0.0, height: 0.86, isBollard: true },
  ];
  const cornerLanterns = cornerLanternSpecs.map((sp, idx) => {
    const ln = buildModernTokyoStreetLamp(THREE, tracker, H, worldTex, {
      height: sp.height,
      idx,
      isBollard: sp.isBollard,
    });
    ln.group.position.set(sp.x, sp.y, sp.z);
    ln.group.rotation.y = sp.ry;
    group.add(ln.group);
    return ln;
  });

  // ==========================================================================
  // 4. R6 次级微细节与记忆烟火气（分域落花/书页/湿落叶/碎石/窗外矮灌丛/街角花坛）
  // ==========================================================================
  const scatters = [];
  const bushes = [];

  // 4.1 左半教室：窗下与课桌边微风飘落的白色槐花瓣 & 讲台侧滑落讲义纸页
  const leftScatterSpecs = [
    { type: 'petals', x: -5.25, z: -3.45, count: 26, width: 4.8, depth: 2.2, scale: 0.92, color: 0xfffef2, seed: 301, y: 0.012 },
    { type: 'petals', x: -8.35, z: -1.65, count: 16, width: 3.2, depth: 1.9, scale: 0.84, color: 0xfefce8, seed: 313, y: 0.012 },
    { type: 'papers', x: -13.65, z: -3.25, count: 6, width: 1.8, depth: 1.2, scale: 0.88, color: 0x3b82f6, seed: 331, y: 0.013 },
  ];
  // 4.2 右半雨夜路缘：避开斑马线（x ∈ [4.4, 9.6]）的雨后湿落叶与细碎石
  const rightScatterSpecs = [
    { type: 'leaves', x: 2.45, z: -3.02, count: 14, width: 1.8, depth: 0.72, scale: 0.82, color: 0x6f827c, seed: 401, y: 0.011 },
    { type: 'leaves', x: 16.05, z: -3.02, count: 16, width: 2.4, depth: 0.72, scale: 0.82, color: 0x677974, seed: 419, y: 0.011 },
    { type: 'pebbles', x: 3.85, z: -3.14, count: 10, width: 1.1, depth: 0.42, scale: 0.72, color: 0x5c6b7c, seed: 433, y: 0.010 },
    { type: 'pebbles', x: 14.35, z: -3.16, count: 12, width: 1.6, depth: 0.44, scale: 0.72, color: 0x586678, seed: 449, y: 0.010 },
  ];
  const allScatterSpecs = leftScatterSpecs.concat(rightScatterSpecs);
  for (let i = 0; i < allScatterSpecs.length; i++) {
    const sp = allScatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: sp.type,
      count: sp.count,
      width: sp.width,
      depth: sp.depth,
      scale: sp.scale,
      color: sp.color,
      seed: sp.seed,
      y: sp.y,
    });
    sc.position.set(sp.x, 0, sp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 4.3 左侧窗外矮灌丛（严格位于窗外 z <= -7.0，透过玻璃窗下缘呼应古槐树根）
  const outdoorBushSpecs = [
    { x: -7.25, y: 0, z: -7.15, w: 2.6, h: 1.65, d: 1.8, color: 0xcbf5b8, seed: 601 },
    { x: -3.05, y: 0, z: -7.45, w: 2.4, h: 1.50, d: 1.7, color: 0xdaf6be, seed: 613 },
  ];
  for (let i = 0; i < outdoorBushSpecs.length; i++) {
    const b = outdoorBushSpecs[i];
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'oak',
      width: b.w,
      height: b.h,
      depth: b.d,
      layers: isSoftware ? 5 : 7,
      color: b.color,
      seed: b.seed,
      swayAmp: 0.036,
      withShadow: true,
    });
    cl.position.set(b.x, b.y, b.z);
    group.add(cl);
    bushes.push(cl);
  }

  // 4.4 右侧街角湿润水泥花坛灌丛（x = 18.65, z = -4.45，位于自动贩卖机与电线杆外侧）
  const streetPlanter = new THREE.Group();
  streetPlanter.position.set(18.65, 0.18, -4.45);
  const planterShadow = H.createContactShadowDecal(tracker, {
    w: 1.82,
    d: 1.16,
    opacity: 0.42,
    y: 0.008,
    color: 0x060b14,
    shape: 'rect',
  });
  const planterBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.42, 0.84)), mats.planterConcrete);
  planterBox.position.y = 0.21;
  const planterRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.07, 0.92)), mats.planterConcrete);
  planterRim.position.y = 0.43;
  const streetHedge = H.createLayeredFoliageCluster(tracker, {
    variant: 'bush',
    style: 'oak',
    width: 1.38,
    height: 0.88,
    depth: 0.78,
    layers: isSoftware ? 5 : 6,
    color: 0x5c7f72,
    seed: 647,
    swayAmp: 0.032,
    withShadow: false,
  });
  streetHedge.position.y = 0.42;
  streetPlanter.add(planterShadow, planterBox, planterRim, streetHedge);
  group.add(streetPlanter);
  bushes.push(streetHedge);

  // ==========================================================================
  // 5. R7 左半段缓缓飘落的奶油白槐花瓣微粒系统（柔和羽化透明花瓣贴图，零生硬白方块）
  // ==========================================================================
  const PETAL_COUNT = isSoftware ? 20 : 36;
  const locustPetalTex = createLocustPetalTex(THREE, tracker);
  const petalGeo = tracker.geo(new THREE.PlaneGeometry(0.13, 0.11));
  const petalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: locustPetalTex,
    color: 0xfffef4,
    transparent: true,
    opacity: 0.88,
    alphaTest: 0.04,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const driftingPetals = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_COUNT);
  const petalData = [];
  const petalDummy = new THREE.Object3D();

  for (let i = 0; i < PETAL_COUNT; i++) {
    const f1 = ((i * 0.6180339887) % 1);
    const f2 = ((i * 0.3819660113) % 1);
    const f3 = ((i * 0.7548776662) % 1);
    petalData.push({
      x: -8.3 + f1 * 6.8,
      y: 1.2 + f2 * 3.8,
      z: -4.85 + f3 * 4.2,
      vx: -0.18 - f2 * 0.26,
      vy: -0.20 - f3 * 0.24,
      vz: 0.32 + f1 * 0.42,
      rx: f1 * Math.PI * 2,
      ry: f2 * Math.PI * 2,
      rz: f3 * Math.PI * 2,
      phase: f3 * Math.PI * 2,
      scale: 0.72 + f1 * 0.56,
    });
  }
  group.add(driftingPetals);

  let blossomBurst = 0;
  function triggerBlossomDriftBurst() {
    blossomBurst = 1.0;
    for (let i = 0; i < PETAL_COUNT; i++) {
      if (i % 2 === 0) {
        const p = petalData[i];
        p.x = -5.4 + ((i * 0.37) % 1) * 2.8;
        p.y = 1.6 + ((i * 0.53) % 1) * 2.2;
        p.z = -4.82 + ((i * 0.29) % 1) * 0.4;
      }
    }
  }

  // ==========================================================================
  // 6. R8 3 处克制清淡的原著感 [E] 微交互（全部位于 walkBounds 内且间距 >= 3.0m）
  // ==========================================================================
  const satchelLore = [
    '深蓝帆布书包靠在微湿的路沿边，底部沾着雨渍。拉链头旁挂着一枚在车站小店随手买来的淡蓝雪花挂饰，在路口余光里静静反着微亮。',
    '摊开的笔记本边角已被细雨打软，蓝墨字迹顺着纸纹晕开了一点——最后一页只列着几样回程顺手要买的日用品，没来得及画上勾。',
    '隔着不过几步的距离，教室里的晚风和街角的细雨互不打扰。你把被风掀起的一页纸轻轻按平，留在这段不再继续的归途旁。',
  ];

  const blossomLore = [
    '被五月傍晚晒暖的木窗台上，落着一小枝刚被风折下的白槐花，旁边摆着半杯早就放温的清茶。花瓣带着极淡的清甜，像放学后空荡教室里最寻常的气味。',
    '薄纱窗帘贴着窗棂轻轻鼓起又落下。那时候总觉得这样平淡无事的午后还会有很多个，连伸手把槐花夹进书页里都慢悠悠的。',
    '微风拂过素白手帕，带起几瓣奶油色的槐花往课桌间飘去。没有什么告别仪式，只是把这一缕干净的暖阳留在了旧时光里。',
  ];

  const timetableLore = [
    '软木架上的夏日课表写得工工整整，周五最后一格用铅笔添了“值日”二字。右下角便签上留着一句随手记下的提醒：晚间多阵雨，过青槐通记得带伞。',
    '粉笔盒里还剩着半截白粉笔，木直尺压在搁架一端。窗台浇花、擦黑板、离开前合上推拉窗——原来以前每天操心的，不过是这些很轻的小事。',
    '木质值日牌在穿堂风里轻轻晃了一下。旧世界的日程就停在五月下旬的这一页，而下一段漫长又悠闲的日子，已在雪色彼岸展开。',
  ];

  let satchelIdx = 0;
  let blossomIdx = 0;
  let timetableIdx = 0;

  const interactables = [
    {
      id: 'curbside_dropped_satchel',
      label: '人行道旁遗落的深蓝书包',
      prompt: '按 [E] 俯身看一眼路缘的深蓝帆布书包',
      x: 3.25,
      z: -2.15,
      radius: 1.9,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        satchelEnsemble.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 2.8, x: 3.15, y: 0.85, z: -2.90 });
        msg(satchelLore[satchelIdx % satchelLore.length], 4600);
        satchelIdx++;
      },
    },
    {
      id: 'windowsill_locust_blossom',
      label: '窗台风里落下的白色槐花',
      prompt: '按 [E] 轻拾窗台边被风吹落的白色槐花',
      x: -3.85,
      z: -2.35,
      radius: 1.9,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('wind');
        windowsillSet.triggerInspect();
        triggerBlossomDriftBurst();
        pulse({ color: 0xffd78a, intensity: 3.0, x: -4.15, y: 1.85, z: -4.65 });
        msg(blossomLore[blossomIdx % blossomLore.length], 4600);
        blossomIdx++;
      },
    },
    {
      id: 'classroom_summer_timetable',
      label: '教室墙上的夏日值日课表',
      prompt: '按 [E] 细看木架上的夏日值日课表',
      x: -8.45,
      z: -2.45,
      radius: 1.9,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        timetableStand.triggerInspect();
        pulse({ color: 0xffe29e, intensity: 2.6, x: -8.95, y: 1.65, z: -4.15 });
        msg(timetableLore[timetableIdx % timetableLore.length], 4600);
        timetableIdx++;
      },
    },
  ];

  // 为 3 处新增微交互配置呼应左右双幕色温的地面引导光环
  const markerColors = [0x93c5fd, 0xffe29a, 0xf7c97e];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx] || 0xfde68a,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 7. 每帧动态联动 update(dt, elapsed, env) 与 dispose() 完整释放
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const t = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.25;

    satchelEnsemble.update(safeDt, t, env);
    windowsillSet.update(safeDt, t, env);
    timetableStand.update(safeDt, t, env);

    for (let i = 0; i < cornerLanterns.length; i++) {
      cornerLanterns[i].update(t, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(t, env);
    }
    for (let i = 0; i < bushes.length; i++) {
      bushes[i].update(t, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(t);
    }

    // 左半段飘落白槐花瓣更新（严格约束在左半教室 x < -1.1，绝不越界）
    blossomBurst = Math.max(0, blossomBurst - safeDt * 0.42);
    const windBoost = 0.72 + wind * 1.15 + blossomBurst * 1.35;
    for (let i = 0; i < PETAL_COUNT; i++) {
      const p = petalData[i];
      p.x += (p.vx * windBoost + Math.sin(t * 1.8 + p.phase) * 0.22) * safeDt;
      p.y += (p.vy + Math.cos(t * 1.4 + p.phase) * 0.06) * safeDt;
      p.z += (p.vz * windBoost + Math.cos(t * 1.6 + p.phase) * 0.16) * safeDt;
      p.rx += 1.2 * safeDt;
      p.ry += 0.9 * safeDt;
      p.rz += Math.sin(t * 2.0 + p.phase) * 0.8 * safeDt;

      if (p.y < 0.06 || p.z > 2.6 || p.x < -15.5 || p.x > -1.1) {
        p.x = -8.3 + ((i * 0.618 + t * 0.07) % 1) * 6.7;
        p.y = 2.4 + ((i * 0.381) % 1) * 2.8;
        p.z = -4.88 + ((i * 0.237) % 1) * 0.55;
      }

      petalDummy.position.set(p.x, p.y, p.z);
      petalDummy.rotation.set(p.rx, p.ry, p.rz);
      petalDummy.scale.setScalar(p.scale);
      petalDummy.updateMatrix();
      driftingPetals.setMatrixAt(i, petalDummy.matrix);
    }
    driftingPetals.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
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
