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

  // 15. 3D 凹进玻璃幕墙内透办公室/居家灯火纹理（写实东京百叶窗与克制暖冷光层）
  function makeCurtainGlassTex(seed = 101, warmBias = 0.55) {
    return makeCanvasTex(256, 512, (c, w, h) => {
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0c162b');
      bg.addColorStop(0.5, '#13213c');
      bg.addColorStop(1, '#091122');
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      const rng = mulberry32(seed);
      const rows = 10, cols = 4;
      const cw = w / cols, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let k = 0; k < cols; k++) {
          const lit = rng();
          const x = k * cw + 4, y = r * rh + 5, bw = cw - 8, bh = rh - 10;
          if (lit > 0.36) {
            const isWarm = rng() < warmBias;
            const g = c.createLinearGradient(x, y, x, y + bh);
            if (isWarm) {
              g.addColorStop(0, '#fde68a');
              g.addColorStop(0.45, '#f59e0b');
              g.addColorStop(1, '#78350f');
            } else {
              g.addColorStop(0, '#e0f2fe');
              g.addColorStop(0.45, '#7dd3fc');
              g.addColorStop(1, '#1e3a5f');
            }
            c.fillStyle = g;
            c.fillRect(x, y, bw, bh);
            // 办公室天花板灯带与半拉百叶窗细节
            c.fillStyle = 'rgba(255,255,255,0.65)';
            c.fillRect(x + 4, y + 3, bw - 8, 4);
            const blindH = bh * (0.18 + rng() * 0.42);
            c.fillStyle = 'rgba(12, 20, 38, 0.42)';
            c.fillRect(x, y, bw, blindH);
            c.fillStyle = 'rgba(15, 23, 42, 0.25)';
            for (let by = y + 3; by < y + blindH; by += 4) {
              c.fillRect(x, by, bw, 1.5);
            }
          } else {
            // 暗窗倒映东京暮蓝天光斜影
            c.fillStyle = '#182846';
            c.fillRect(x, y, bw, bh);
            c.fillStyle = 'rgba(125, 211, 252, 0.14)';
            c.beginPath();
            c.moveTo(x, y); c.lineTo(x + bw * 0.65, y); c.lineTo(x, y + bh * 0.65);
            c.closePath(); c.fill();
          }
        }
      }
    }, { repeat: false });
  }
  const curtainGlassTexA = makeCurtainGlassTex(4117, 0.58);
  const curtainGlassTexB = makeCurtainGlassTex(8923, 0.42);

  // 16. 临街商铺发光橱窗 & 招牌纹理生成器
  function makeShopShowcaseTex({ title, sub, accent = '#38bdf8', warmHex = '#fef3c7', bgTop = '#1e293b' }) {
    return makeCanvasTex(512, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, bgTop);
      g.addColorStop(0.28, warmHex);
      g.addColorStop(0.84, '#d9c5a3');
      g.addColorStop(1, '#1e293b');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // 顶部商铺门头灯箱条
      c.fillStyle = '#0f172a';
      c.fillRect(0, 0, w, 64);
      c.fillStyle = accent;
      c.fillRect(0, 58, w, 6);
      c.fillStyle = '#f8fafc';
      c.font = 'bold 28px "Microsoft YaHei", sans-serif';
      c.textAlign = 'left';
      c.fillText(title, 22, 39);
      c.fillStyle = accent;
      c.font = 'bold 16px Arial, sans-serif';
      c.textAlign = 'right';
      c.fillText(sub, w - 22, 38);
      // 室内陈列柜、吊灯与暖影
      for (let i = 0; i < 3; i++) {
        const lx = 86 + i * 170;
        c.fillStyle = 'rgba(255, 248, 220, 0.88)';
        c.beginPath(); c.arc(lx, 90, 14, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#334155';
        c.fillRect(lx - 58, 148, 116, 76);
        c.fillStyle = 'rgba(255, 250, 235, 0.72)';
        c.fillRect(lx - 52, 154, 104, 58);
      }
      // 橱窗玻璃竖框与斜向雨夜反光
      c.fillStyle = '#0f172a';
      c.fillRect(168, 64, 8, h - 64);
      c.fillRect(336, 64, 8, h - 64);
      c.strokeStyle = 'rgba(255,255,255,0.24)';
      c.lineWidth = 14;
      c.beginPath();
      c.moveTo(95, 64); c.lineTo(25, h);
      c.moveTo(410, 64); c.lineTo(340, h);
      c.stroke();
    });
  }
  const cafeShopTex = makeShopShowcaseTex({ title: '青槐珈琲 · BAKERY', sub: 'OPEN 07:00-23:00', accent: '#f59e0b', warmHex: '#fff3d6' });
  const bookShopTex = makeShopShowcaseTex({ title: '星霜堂书房 · BOOKS', sub: 'MAGAZINE · CAFE', accent: '#38bdf8', warmHex: '#e0f2fe' });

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

  // 教室天花板悬挑与日光灯管
  const ceilingMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xeae2d6, roughness: 0.9 }));
  const ceilingSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(16.8, 0.22, 7.6)), ceilingMat);
  ceilingSlab.position.set(-10.1, 6.25, -1.4);
  classroomGroup.add(ceilingSlab);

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

  // 窗台盆栽多肉与叠放课本
  const potMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.78 }));
  const plantPot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 10)), potMat);
  plantPot.position.set(-7.6, 1.48, -4.84);
  const plantLeaf = new THREE.Mesh(
    tracker.geo(new THREE.DodecahedronGeometry(0.13, 0)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7, flatShading: true }))
  );
  plantLeaf.position.set(-7.6, 1.63, -4.84);
  classroomGroup.add(plantPot, plantLeaf);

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

  // 3 组精致现代中学木课桌与铁脚座椅 + 讲台
  const deskWoodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd9ae7c, roughness: 0.56 }));
  const deskSteelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.76 }));
  const deskBagMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.82 }));
  let heroNotebookPage = null;

  function buildModernDeskSet(x, z, { isHero = false, chairRot = 0.08 } = {}) {
    const dg = new THREE.Group();
    dg.position.set(x, 0, z);

    // 桌面与抽屉斗
    const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.055, 0.72)), deskWoodMat);
    top.position.y = 0.76;
    top.castShadow = true;
    top.receiveShadow = true;
    const drawer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.16, 0.58)), deskSteelMat);
    drawer.position.set(0, 0.65, 0);
    dg.add(top, drawer);

    // 4 根铁脚与横撑
    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.74, 8));
    [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, deskSteelMat);
      leg.position.set(lx, 0.37, lz);
      dg.add(leg);
    });
    [-0.5, 0.5].forEach((lx) => {
      const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 0.03, 0.58)), deskSteelMat);
      bar.position.set(lx, 0.14, 0);
      dg.add(bar);
    });

    // 铁脚木座椅
    const chair = new THREE.Group();
    chair.position.set(0.04, 0, 0.54);
    chair.rotation.y = chairRot;
    const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.04, 0.48)), deskWoodMat);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.24, 0.04)), deskWoodMat);
    back.position.set(0, 0.78, 0.22);
    chair.add(seat, back);
    [[-0.22, -0.19], [0.22, -0.19], [-0.22, 0.19], [0.22, 0.19]].forEach(([cx, cz]) => {
      const cl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 6)), deskSteelMat);
      cl.position.set(cx, 0.22, cz);
      chair.add(cl);
    });
    [-0.22, 0.22].forEach((cx) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 6)), deskSteelMat);
      post.position.set(cx, 0.65, 0.22);
      chair.add(post);
    });
    dg.add(chair);

    if (isHero) {
      // 主角课桌专属道具：摊开的白色手写笔记本、蓝钢笔、文具盒、挂侧帆布书包
      const nbBase = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.46, 0.022, 0.34)),
        tracker.mat(new THREE.MeshStandardMaterial({ map: notebookTex, roughness: 0.72 }))
      );
      nbBase.position.set(-0.08, 0.80, 0.04);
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
      heroNotebookPage.position.set(-0.08, 0.816, 0.04);
      dg.add(heroNotebookPage);

      // 蓝钢笔（金属笔身 + 银夹 + 金笔尖）
      const penBody = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.21, 8)),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.22, metalness: 0.65 }))
      );
      penBody.rotation.set(Math.PI * 0.5, 0, -0.42);
      penBody.position.set(0.24, 0.802, 0.09);
      const penNib = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.01, 0.045, 6)),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf5c451, roughness: 0.25, metalness: 0.9 }))
      );
      penNib.rotation.set(Math.PI * 0.5, 0, -0.42);
      penNib.position.set(0.19, 0.802, -0.01);
      dg.add(penBody, penNib);

      // 奶油蓝文具盒
      const pencilCase = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.24, 0.055, 0.09)),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.62 }))
      );
      pencilCase.position.set(0.32, 0.815, -0.17);
      pencilCase.rotation.y = -0.24;
      dg.add(pencilCase);

      // 挂在课桌右侧挂钩上的深蓝帆布书包
      const satchel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.36, 0.32)), deskBagMat);
      satchel.position.set(0.62, 0.44, 0.02);
      satchel.rotation.z = 0.08;
      dg.add(satchel);
    } else {
      // 其他课桌上的叠放教科书
      [0x3b82f6, 0x10b981, 0xf59e0b].forEach((bc, idx) => {
        const bk = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(0.26, 0.032, 0.19)),
          tracker.mat(new THREE.MeshStandardMaterial({ color: bc, roughness: 0.72 }))
        );
        bk.position.set(-0.28 + idx * 0.03, 0.805 + idx * 0.033, -0.12);
        bk.rotation.y = (idx - 1) * 0.15;
        dg.add(bk);
      });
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
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.7 }))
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

  // ---------- B. 窗外繁茂现代古槐树（严格位于玻璃窗外侧远景层 z = -10.8，室内零穿模！） ----------
  const locustTreeGroup = new THREE.Group();
  locustTreeGroup.position.set(-5.6, 0, -10.8);
  group.add(locustTreeGroup);

  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.92 }));
  const trunkMain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.40, 0.66, 5.2, 10)), barkMat);
  trunkMain.position.y = 2.6;
  trunkMain.rotation.z = -0.05;
  locustTreeGroup.add(trunkMain);

  // 多叉深褐古槐大枝干（全部严格约束在窗外 z <= -7.6 范围，绝不穿过教室屋顶与玻璃窗）
  const boughSpecs = [
    { pos: [-1.15, 4.7, 0.15], rot: [0.06, 0, 0.62], rT: 0.15, rB: 0.28, len: 3.3 },
    { pos: [1.25, 4.9, 0.35], rot: [0.12, 0, -0.58], rT: 0.14, rB: 0.26, len: 3.5 },
    { pos: [0.1, 5.4, -0.45], rot: [-0.20, 0, 0.1], rT: 0.16, rB: 0.30, len: 3.0 },
    // 优雅朝向窗外侧方舒展的槐枝（最前端仍距玻璃窗 > 2.6m）
    { pos: [1.4, 4.25, 0.95], rot: [0.36, 0.22, -0.52], rT: 0.08, rB: 0.15, len: 2.4 },
  ];
  boughSpecs.forEach((b) => {
    const limb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(b.rT, b.rB, b.len, 8)), barkMat);
    limb.position.set(b.pos[0], b.pos[1], b.pos[2]);
    limb.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
    locustTreeGroup.add(limb);
  });

  // 蓬松多层古槐叶冠（翠绿与夕阳金边交织 + 淡奶油色槐花穗，全部留在窗外景深层）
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

  // 窗外远景第二株斜阳陪衬槐树（进一步丰富窗外校园绿荫纵深，绝不穿进教室屋顶）
  const farLocustGroup = new THREE.Group();
  farLocustGroup.position.set(-9.6, 0, -13.2);
  const farTrunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.48, 4.8, 8)), barkMat);
  farTrunk.position.y = 2.4;
  farLocustGroup.add(farTrunk);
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

  // 漂浮半透明断裂木地板片与墙体碎片
  const shardWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: floorWoodTex,
    color: 0xf6d8b0,
    emissive: 0x9a5b20,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.78,
    roughness: 0.48,
  }));
  const shardFrostMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.65,
    roughness: 0.12,
    clearcoat: 1.0,
  }));
  const floatingDebris = [];
  const debrisRng = mulberry32(3390);
  for (let i = 0; i < 22; i++) {
    const isIce = i % 3 === 0;
    const g = tracker.geo(new THREE.BoxGeometry(
      0.35 + debrisRng() * 0.85,
      0.06 + debrisRng() * 0.14,
      0.28 + debrisRng() * 0.65
    ));
    const mesh = new THREE.Mesh(g, isIce ? shardFrostMat : shardWoodMat);
    const bx = -1.25 + debrisRng() * 2.8;
    const by = 0.22 + debrisRng() * 5.2;
    const bz = -4.6 + debrisRng() * 7.8;
    mesh.position.set(bx, by, bz);
    mesh.rotation.set((debrisRng() - 0.5) * 0.9, debrisRng() * Math.PI, (debrisRng() - 0.5) * 0.9);
    transitionGroup.add(mesh);
    floatingDebris.push({ mesh, bx, by, bz, phase: debrisRng() * Math.PI * 2, amp: 0.12 + debrisRng() * 0.22 });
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

        // 动态雨滴同心涟漪（仅在右侧雨夜区 x >= 1.2，时间冻结时随 uRainTime 停止而定格）
        float rightRainArea = smoothstep(0.6, 2.0, wp.x);
        if (uRain > 0.04) {
          vec2 cell = floor(wp * 1.45);
          vec2 local = fract(wp * 1.45) - 0.5;
          float rnd = hash21(cell);
          float phase = fract(uRainTime * (0.75 + rnd * 0.55) + rnd * 6.28);
          float r = length(local);
          float ring = smoothstep(0.032, 0.0, abs(r - phase * 0.44)) * (1.0 - phase);
          col += vec3(0.55, 0.76, 1.0) * ring * uRain * wetness * rightRainArea * 0.44;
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

  const trafficGroup = new THREE.Group();
  trafficGroup.position.set(6.2, 0, -3.15);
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
    tracker.geo(new THREE.BoxGeometry(0.66, 1.72, 0.05)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }))
  );
  signalBorderTrim.position.set(0, 0, -0.195);
  signalHead.add(hangerArmTop, hangerArmBot, signalBackplate, signalBorderTrim, signalHousing);

  const lensDefs = [
    { key: 'red', y: 0.50, onHex: 0xff2b4f, offHex: 0x3b0b14, glowHex: 0xff3b5c },
    { key: 'yellow', y: 0.0, onHex: 0xffcf24, offHex: 0x3a2c08, glowHex: 0xfacc15 },
    { key: 'green', y: -0.50, onHex: 0x10f582, offHex: 0x093320, glowHex: 0x22c55e },
  ];
  const visorMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.42,
    metalness: 0.78,
    side: THREE.DoubleSide,
  }));
  // 加深弧形遮阳防眩罩 + 金属安装圈
  const visorGeo = tracker.geo(new THREE.CylinderGeometry(0.195, 0.185, 0.36, 16, 1, true, Math.PI * 0.42, Math.PI * 1.16));
  visorGeo.rotateX(Math.PI * 0.5);
  const lensBezelGeo = tracker.geo(new THREE.TorusGeometry(0.185, 0.022, 8, 22));

  const signalLenses = {};
  lensDefs.forEach((ld) => {
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      color: ld.offHex,
      emissive: ld.onHex,
      emissiveIntensity: 0.12,
      roughness: 0.18,
    }));
    const lens = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.175, 22)), mat);
    lens.position.set(0, ld.y, 0.242);
    const bezel = new THREE.Mesh(lensBezelGeo, darkMetalMat);
    bezel.position.set(0, ld.y, 0.242);
    // 加深顶部圆弧防雨遮阳罩
    const hood = new THREE.Mesh(visorGeo, visorMat);
    hood.position.set(0, ld.y + 0.015, 0.40);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: ld.glowHex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, ld.y, 0.44);
    halo.scale.set(2.4, 2.4, 1);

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

  // 杆脚精雕金属信号控制箱（散热百叶、防雨坡顶、锁扣与状态 LED，创意亮点①地标）
  const controlBox = new THREE.Group();
  controlBox.position.set(0.0, 0.72, 0.65);
  const boxPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.16, 0.54)), rawConcreteMat);
  boxPlinth.position.y = -0.66;
  const boxBody = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.68, 1.32, 0.46)),
    tracker.mat(new THREE.MeshStandardMaterial(pbrParams({
      color: 0x94a3b8,
      roughness: 0.42,
      metalness: 0.66,
    }, {
      normalMap: resolvePbrNormal('iron', 1.5, 2.0),
      normalScale: 0.4,
    })))
  );
  const boxDoorSeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 1.18, 0.02)), steelPoleMat);
  boxDoorSeam.position.set(0, 0.02, 0.232);
  const boxTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.10, 0.54)), steelPoleMat);
  boxTop.position.y = 0.69;
  const statusLedMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  const statusLed = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.055, 14)), statusLedMat);
  statusLed.position.set(0.16, 0.36, 0.246);
  const hazardStripe = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.60, 0.12)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }))
  );
  hazardStripe.position.set(0, -0.45, 0.246);
  // 控制箱散热百叶条
  for (let lv = 0; lv < 5; lv++) {
    const louver = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.022, 0.025)), darkMetalMat);
    louver.position.set(-0.08, 0.12 - lv * 0.065, 0.244);
    controlBox.add(louver);
  }
  controlBox.add(boxPlinth, boxBody, boxDoorSeam, boxTop, statusLed, hazardStripe);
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

  // 动态联动的商铺橱窗与高层幕墙玻璃材质列表（在 update() 中响应昼夜/闪电/霓虹脉冲）
  const curtainWallMats = [];
  const shopWindowMats = [];
  const curtainMatA = tracker.mat(new THREE.MeshStandardMaterial({
    map: curtainGlassTexA,
    emissiveMap: curtainGlassTexA,
    emissive: 0xfff5dc,
    emissiveIntensity: 0.62,
    roughness: 0.14,
    metalness: 0.52,
  }));
  const curtainMatB = tracker.mat(new THREE.MeshStandardMaterial({
    map: curtainGlassTexB,
    emissiveMap: curtainGlassTexB,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.58,
    roughness: 0.14,
    metalness: 0.56,
  }));
  curtainWallMats.push(curtainMatA, curtainMatB);

  // 24H 便利店底座 + 上方 3 层写实东京商住大厦（彻底告别孤立平顶方盒！）
  const storeGroup = new THREE.Group();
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
  const storeBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.9, 4.35, 3.4)), storeShellMat);
  storeBody.position.y = 2.175;
  storeGroup.add(storeBody);

  // 顶部发亮霓虹灯箱招牌 + 不锈钢金属包边框（压低自发光防过曝，确保「青槐 24H 便利店」清晰可读）
  const storeSignMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: storeSignTex,
    emissiveMap: storeSignTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.78,
    roughness: 0.24,
  }));
  const storeSignBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.08, 1.24, 0.30)), darkMetalMat);
  storeSignBox.position.set(0, 3.68, 1.62);
  const storeSignMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.95, 1.12, 0.34)), storeSignMat);
  storeSignMesh.position.set(0, 3.68, 1.66);
  storeGroup.add(storeSignBox, storeSignMesh);

  // 招牌上方细品红霓虹灯管 + 安装支架
  const neonTubeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe11d48 }));
  const neonTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 8.7, 8)), neonTubeMat);
  neonTube.rotation.z = Math.PI * 0.5;
  neonTube.position.set(0, 4.34, 1.78);
  storeGroup.add(neonTube);

  // 3D 凹进便利店大橱窗 + 铝合金双扇自动门框 + 门顶红外感应器
  const storeWindowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: storeWindowTex,
    emissiveMap: storeWindowTex,
    emissive: 0xfff8ea,
    emissiveIntensity: 0.58,
    roughness: 0.14,
    metalness: 0.18,
  }));
  const storeWindow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(8.1, 2.85)), storeWindowMat);
  storeWindow.position.set(0, 1.52, 1.68);
  storeGroup.add(storeWindow);

  // 立体铝合金橱窗竖梃与自动门门楣
  [-4.12, -2.05, -0.78, 0.78, 2.05, 4.12].forEach((mx) => {
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 2.95, 0.14)), alumMat);
    mullion.position.set(mx, 1.52, 1.72);
    storeGroup.add(mullion);
  });
  const doorHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.16, 0.18)), darkMetalMat);
  doorHeader.position.set(0, 2.52, 1.74);
  const doorSensor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.06, 0.08)), darkMetalMat);
  doorSensor.position.set(0, 2.62, 1.84);
  storeGroup.add(doorHeader, doorSensor);

  // 便利店精雕玻璃金属悬挑雨棚 + 斜拉不锈钢拉杆与檐下柔和照明条
  const awningFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.06, 0.11, 1.08)), darkMetalMat);
  awningFrame.position.set(0, 3.04, 2.12);
  const awningGlass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.88, 0.04, 0.96)), glassCanopyMat);
  awningGlass.position.set(0, 3.09, 2.12);
  const awningLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.10, 0.14, 0.08)), alumMat);
  awningLip.position.set(0, 3.04, 2.66);
  storeGroup.add(awningFrame, awningGlass, awningLip);
  [-3.8, -1.3, 1.3, 3.8].forEach((rx) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.05, 6)), alumMat);
    rod.position.set(rx, 3.36, 2.15);
    rod.rotation.x = 0.85;
    storeGroup.add(rod);
  });

  // 便利店上方 3 层写实商住楼体（3D 凹进玻璃幕墙框格 + 腰线檐口 + 阳台栏杆 + 女儿墙与楼顶设备间）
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
    // 楼层挑出倒角腰线檐口
    const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.05, 0.22, 3.68)), corniceStoneMat);
    ledge.position.set(0, fy + 0.06, 0.04);
    storeGroup.add(ledge);

    // 室内微亮幕墙玻璃面（后缩 0.24m 形成真实 3D 窗洞凹槽）
    const winRibbon = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.72, uFloorH - 0.52)), fl % 2 === 0 ? curtainMatA : curtainMatB);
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

  // 便利店门口斜倚的透明塑料雨伞（沾满雨珠反光的现代都市细节）
  const umbGroup = new THREE.Group();
  umbGroup.position.set(8.25, 0.18, -5.25);
  umbGroup.rotation.set(0.22, 0.4, -0.35);
  const umbShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 6)), alumMat);
  umbShaft.position.y = 0.46;
  const umbHandle = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.055, 0.015, 6, 12, Math.PI)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }))
  );
  umbHandle.position.set(0.055, 0.92, 0);
  const umbCanopy = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.22, 0.62, 8, 1, true)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
    }))
  );
  umbCanopy.position.y = 0.36;
  umbCanopy.rotation.x = Math.PI;
  umbGroup.add(umbShaft, umbHandle, umbCanopy);
  cityGroup.add(umbGroup);

  // 路边红色邮筒 (x: 4.15, z: -3.95)
  const postboxGroup = new THREE.Group();
  postboxGroup.position.set(4.15, 0.18, -3.95);
  const postRedMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.24,
    metalness: 0.28,
    clearcoat: 0.85,
  }));
  const pbLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 0.62, 10)), darkMetalMat);
  pbLeg.position.y = 0.31;
  const pbBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.72, 0.42)), postRedMat);
  pbBox.position.y = 0.96;
  const pbCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.08, 0.48)), postRedMat);
  pbCap.position.y = 1.34;
  const pbSlot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.05, 0.04)), darkMetalMat);
  pbSlot.position.set(0, 1.15, 0.21);
  postboxGroup.add(pbLeg, pbBox, pbCap, pbSlot);
  cityGroup.add(postboxGroup);

  // 精雕东京人行道白色防撞护栏（雪白烤漆管、法兰底座、弧形端头、密集竖撑与橘白反光环）
  const whiteRailMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.26,
    metalness: 0.32,
    clearcoat: 0.82,
  }));
  const railReflectMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  const railPostGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.04, 0.84, 10));
  const railFootGeo = tracker.geo(new THREE.CylinderGeometry(0.075, 0.085, 0.05, 8));
  const railBandGeo = tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 10));
  const railSpindleGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6));
  const railBendGeo = tracker.geo(new THREE.TorusGeometry(0.10, 0.032, 8, 12, Math.PI * 0.5));

  function addGuardRail(startX, count) {
    const segStep = 1.38;
    for (let i = 0; i < count; i++) {
      const gx = startX + i * segStep;
      const foot = new THREE.Mesh(railFootGeo, steelPoleMat);
      foot.position.set(gx, 0.205, -3.56);
      const post = new THREE.Mesh(railPostGeo, whiteRailMat);
      post.position.set(gx, 0.62, -3.56);
      const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038, 8, 6)), whiteRailMat);
      cap.position.set(gx, 1.04, -3.56);
      const refBand = new THREE.Mesh(railBandGeo, railReflectMat);
      refBand.position.set(gx, 0.84, -3.56);
      cityGroup.add(foot, post, cap, refBand);

      if (i < count - 1) {
        [0.94, 0.50].forEach((ry) => {
          const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, segStep, 8)), whiteRailMat);
          bar.rotation.z = Math.PI * 0.5;
          bar.position.set(gx + segStep * 0.5, ry, -3.56);
          cityGroup.add(bar);
        });
        // 栏片中间 4 根精致白色竖管栏杆
        for (let s = 1; s <= 4; s++) {
          const sp = new THREE.Mesh(railSpindleGeo, whiteRailMat);
          sp.position.set(gx + (s / 5) * segStep, 0.72, -3.56);
          cityGroup.add(sp);
        }
      }
    }
    // 两端圆弧收尾弯管
    const leftBend = new THREE.Mesh(railBendGeo, whiteRailMat);
    leftBend.position.set(startX, 0.84, -3.56);
    leftBend.rotation.z = Math.PI * 0.5;
    const rightBend = new THREE.Mesh(railBendGeo, whiteRailMat);
    rightBend.position.set(startX + (count - 1) * segStep, 0.84, -3.56);
    cityGroup.add(leftBend, rightBend);
  }
  addGuardRail(2.1, 3);
  addGuardRail(13.8, 4);

  // 现代混凝土电线杆 + 精雕流线弯臂路灯 + 绝缘瓷瓶 + 悬垂电线
  const utilPolePositions = [[2.8, -4.55], [17.4, -5.1]];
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

  // 跨越雨夜天际线的微垂电线
  const wireMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x111827 }));
  [7.15, 6.55].forEach((wy, wi) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.8, wy + 0.18, -4.55 + wi * 0.25),
      new THREE.Vector3(10.1, wy - 0.55, -4.85 + wi * 0.2),
      new THREE.Vector3(17.4, wy + 0.18, -5.1 + wi * 0.25),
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
    awningHex = 0x1d4ed8,
    hasAntenna = false,
    hasWaterTank = true,
  }) {
    const bg = new THREE.Group();
    bg.position.set(x, -0.25, z);
    const wallM = warmStone ? concreteWarmMat : concreteWallMat;
    const glassM = useCurtainA ? curtainMatA : curtainMatB;
    const groundH = shopTex ? 3.5 : 2.6;
    const upperH = Math.max(2.6, h - groundH);

    // 1. 建筑核心结构柱体（向后略缩 0.18m 供前方构造真实 3D 凹进玻璃幕墙窗洞）
    const coreMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), wallM);
    coreMesh.position.y = h * 0.5;
    bg.add(coreMesh);

    const frontZ = d * 0.5;

    // 2. 一楼商铺深凹发光橱窗 + 铝合金窗框 + 斜倾雨棚与拉杆（临街重点楼宇）
    if (shopTex) {
      const sWinMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: shopTex,
        emissiveMap: shopTex,
        emissive: 0xfff7e6,
        emissiveIntensity: 0.55,
        roughness: 0.18,
        metalness: 0.15,
      }));
      shopWindowMats.push(sWinMat);

      const shopFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w - 0.52, groundH - 0.58)), sWinMat);
      shopFace.position.set(0, groundH * 0.48 + 0.18, frontZ + 0.02);
      bg.add(shopFace);

      // 一楼立面门柱框
      [-w * 0.5 + 0.18, w * 0.5 - 0.18].forEach((px) => {
        const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, groundH, 0.34)), corniceStoneMat);
        pier.position.set(px, groundH * 0.5, frontZ + 0.12);
        bg.add(pier);
      });
      // 斜倾商铺雨棚（带前垂帘与斜拉撑杆）
      const awningMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: awningHex,
        roughness: 0.62,
        metalness: 0.12,
      }));
      const canopy = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.16, 0.10, 1.05)), awningMat);
      canopy.position.set(0, groundH - 0.12, frontZ + 0.52);
      canopy.rotation.x = 0.24;
      const valence = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.16, 0.20, 0.05)), awningMat);
      valence.position.set(0, groundH - 0.32, frontZ + 1.02);
      bg.add(canopy, valence);
      [-w * 0.35, w * 0.35].forEach((sx) => {
        const tie = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.98, 6)), alumMat);
        tie.position.set(sx, groundH + 0.16, frontZ + 0.55);
        tie.rotation.x = 0.78;
        bg.add(tie);
      });
    }

    // 3. 中高层 3D 凹进玻璃幕墙框格 + 凸出实体立柱 + 楼层腰线檐口
    const flH = upperH / Math.max(1, floors);
    const innerW = w - 0.56;
    const bayW = innerW / Math.max(1, bays);

    // 整幅内凹玻璃幕墙底面（位于 frontZ + 0.02，前方以立柱和腰线形成 0.24m 真实三维凹进框格！）
    const curtainBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(innerW, upperH - 0.22)), glassM);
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
    // 设备间金属百叶格栅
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
      // 屋顶双联冷水空调机组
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

  // 临街中景商业大厦 + 远景东京天际线高层群（零侵入左翼教室，层次分明）
  const towerSpecs = [
    { x: 3.1,  z: -12.6, w: 4.4, h: 12.6, d: 3.6, floors: 4, bays: 3, warmStone: true,  useCurtainA: true,  shopTex: cafeShopTex, awningHex: 0x7c2d12, hasAntenna: false, hasWaterTank: true },
    { x: 19.8, z: -10.4, w: 4.8, h: 15.6, d: 3.8, floors: 5, bays: 4, warmStone: false, useCurtainA: false, shopTex: bookShopTex, awningHex: 0x1e3a8a, hasAntenna: true,  hasWaterTank: false },
    { x: 6.8,  z: -17.8, w: 4.8, h: 17.4, d: 4.0, floors: 6, bays: 4, warmStone: false, useCurtainA: true,  shopTex: null,        awningHex: 0x1d4ed8, hasAntenna: true,  hasWaterTank: true },
    { x: 12.2, z: -20.6, w: 5.6, h: 21.2, d: 4.4, floors: 7, bays: 5, warmStone: false, useCurtainA: false, shopTex: null,        awningHex: 0x1d4ed8, hasAntenna: true,  hasWaterTank: false },
    { x: 17.6, z: -18.2, w: 4.4, h: 16.4, d: 3.8, floors: 5, bays: 4, warmStone: true,  useCurtainA: true,  shopTex: null,        awningHex: 0x1d4ed8, hasAntenna: false, hasWaterTank: true },
    { x: 24.4, z: -17.2, w: 5.0, h: 18.6, d: 4.2, floors: 6, bays: 4, warmStone: false, useCurtainA: false, shopTex: null,        awningHex: 0x1d4ed8, hasAntenna: true,  hasWaterTank: true },
    { x: -0.4, z: -19.8, w: 3.6, h: 11.4, d: 3.4, floors: 4, bays: 3, warmStone: true,  useCurtainA: true,  shopTex: null,        awningHex: 0x1d4ed8, hasAntenna: false, hasWaterTank: false },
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

  // ---------- H. 定格在碰撞前一瞬的浅蓝现代轿车（精细格栅 + 左右明显分开的双远光灯芯 + 两道独立清透渐变锥形光束） ----------
  const carBaseX = 11.45;
  const carGroup = new THREE.Group();
  carGroup.position.set(carBaseX, 0, -1.55);
  carGroup.rotation.y = 0.08;
  cityGroup.add(carGroup);

  const carBodyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x5c8dc4,
    emissive: 0x162d4d,
    emissiveIntensity: 0.30,
    roughness: 0.22,
    metalness: 0.68,
    clearcoat: 1.0,
    clearcoatRoughness: 0.10,
  }));
  const carRimHighlightMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbfe3ff,
    emissive: 0x60a5fa,
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.88,
  }));
  const carGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1e385c,
    emissive: 0x122642,
    emissiveIntensity: 0.24,
    roughness: 0.06,
    metalness: 0.35,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  const chromeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.95 }));
  const grilleDarkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.62, metalness: 0.35 }));
  const tireMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0f1218, roughness: 0.88 }));

  // 车头引擎盖、前保险杠、精细多层进气格栅、前挡风玻璃、车厢轮廓、反光后视镜与清晰轮廓边缘线
  const hood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.05, 0.64, 1.96)), carBodyMat);
  hood.position.set(-0.78, 0.76, 0);
  hood.rotation.z = 0.06;
  const bumper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.35, 0.46, 2.02)), carBodyMat);
  bumper.position.set(-1.82, 0.56, 0);

  // V3 精修：清晰锐利的浅蓝轿车前脸进气格栅（深黑凹腔 + 镀铬外框 + 4 根水平镀铬横栅 + 中央车标 + 下进气口）
  const grille = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.30, 0.98)), grilleDarkMat);
  grille.position.set(-1.98, 0.72, 0);
  const grilleFrameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.036, 1.06)), chromeMat);
  grilleFrameTop.position.set(-2.02, 0.875, 0);
  const grilleFrameBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.034, 1.04)), chromeMat);
  grilleFrameBot.position.set(-2.02, 0.565, 0);
  [-0.51, 0.51].forEach((gz) => {
    const sideTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.31, 0.036)), chromeMat);
    sideTrim.position.set(-2.02, 0.72, gz);
    carGroup.add(sideTrim);
  });
  [0.62, 0.69, 0.76, 0.82].forEach((gy) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.018, 0.94)), chromeMat);
    slat.position.set(-2.028, gy, 0);
    carGroup.add(slat);
  });
  const carEmblem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 12)), chromeMat);
  carEmblem.rotation.z = Math.PI * 0.5;
  carEmblem.position.set(-2.04, 0.74, 0);
  const lowerIntake = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.14, 1.36)), grilleDarkMat);
  lowerIntake.position.set(-1.99, 0.42, 0);
  const licensePlate = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.04, 0.14, 0.44)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }))
  );
  licensePlate.position.set(-2.02, 0.44, 0);

  const cabin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.74, 1.82)), carBodyMat);
  cabin.position.set(1.22, 1.38, 0);
  const roofRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.48, 0.045, 1.84)), carRimHighlightMat);
  roofRim.position.set(1.22, 1.76, 0);
  const hoodRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.06, 0.035, 1.98)), carRimHighlightMat);
  hoodRim.position.set(-0.78, 1.08, 0);
  hoodRim.rotation.z = 0.06;
  const windshield = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.68, 1.72)), carGlassMat);
  windshield.position.set(0.02, 1.32, 0);
  windshield.rotation.z = 0.58;
  const lowerBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.2, 0.62, 1.96)), carBodyMat);
  lowerBody.position.set(0.55, 0.72, 0);
  // 左右后视镜与尾灯红芒
  [-1.08, 1.08].forEach((mz) => {
    const mirror = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.12, 0.22)), carBodyMat);
    mirror.position.set(-0.08, 1.16, mz);
    carGroup.add(mirror);
  });
  const tailMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
  [-0.72, 0.72].forEach((tz) => {
    const tail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.16, 0.34)), tailMat);
    tail.position.set(2.66, 0.88, tz);
    carGroup.add(tail);
  });
  carGroup.add(
    hood, bumper, grille, grilleFrameTop, grilleFrameBot, carEmblem, lowerIntake,
    licensePlate, cabin, roofRim, hoodRim, windshield, lowerBody
  );

  // 左右前轮与轮毂
  [[-0.95, 0.98], [-0.95, -0.98], [1.75, 0.98], [1.75, -0.98]].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 16)), tireMat);
    tire.rotation.x = Math.PI * 0.5;
    tire.position.set(wx, 0.38, wz);
    const rim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12)), chromeMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(wx, 0.38, wz);
    carGroup.add(tire, rim);
  });

  // V3 精修：清晰锐利的「左右双远光灯芯 + 两道分离清透渐变锥形光束」（压低原巨型白雾叠加光晕 55%–60%）
  const headlightCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf8fbff }));
  const headlightDrlMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xcbe9ff }));
  const headlightHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 外层清透渐变锥形光束 Shader（透明度与强度下调 58%，边缘柔滑不糊白斑马线）
  const headlightBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uRainTime: { value: 0 },
      uRain: { value: 0.55 },
      uIntensity: { value: 0.92 },
      uFreeze: { value: 0.0 },
      uColor: { value: new THREE.Color(0xfff5e0) },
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
        float fresnel = pow(abs(dot(normalize(vNormalV), V)), 1.85);
        // vUv.y = 1.0 靠近灯芯，0.0 射向斑马线远端自然渐隐
        float distFade = smoothstep(0.0, 0.88, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        float hotCore = pow(vUv.y, 2.8) * 0.24;
        // 细腻空气雨丝散射条纹（时间冻结时静止！）
        float rainScatter = 0.84 + 0.16 * sin(vUv.y * 28.0 + vUv.x * 22.0 - uRainTime * 9.5) * (0.3 + uRain * 0.75);
        float pulse = 0.96 + 0.04 * sin(uTime * 14.0);
        vec3 freezeTint = vec3(0.70, 0.92, 1.0);
        vec3 col = mix(uColor, freezeTint, uFreeze * 0.75) + vec3(0.22, 0.26, 0.30) * hotCore;
        float alpha = fresnel * distFade * rainScatter * pulse * (0.115 + uRain * 0.055 + uFreeze * 0.095) * uIntensity;
        gl_FragColor = vec4(col * (0.76 + uFreeze * 0.24), clamp(alpha, 0.0, 0.38));
      }
    `,
  }));

  // 内层纤细锐利光轴 Shader（突出两道彼此分离的独立远光束芯，绝不与相邻灯束糊成一片）
  const headlightCoreBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uRainTime: { value: 0 },
      uRain: { value: 0.55 },
      uIntensity: { value: 0.92 },
      uFreeze: { value: 0.0 },
      uColor: { value: new THREE.Color(0xfff9eb) },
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
        float fresnel = pow(abs(dot(normalize(vNormalV), V)), 2.1);
        float distFade = smoothstep(0.0, 0.90, vUv.y) * smoothstep(1.0, 0.95, vUv.y);
        float rainScatter = 0.88 + 0.12 * sin(vUv.y * 32.0 - uRainTime * 10.5) * (0.25 + uRain * 0.7);
        vec3 freezeTint = vec3(0.76, 0.95, 1.0);
        vec3 col = mix(uColor, freezeTint, uFreeze * 0.75);
        float alpha = fresnel * distFade * rainScatter * (0.13 + uRain * 0.04 + uFreeze * 0.08) * uIntensity;
        gl_FragColor = vec4(col * (0.82 + uFreeze * 0.22), clamp(alpha, 0.0, 0.34));
      }
    `,
  }));

  // 独立收窄双锥形光束几何体：确保两束远光全程清晰分离、中间留出雨夜暗缝，且透过光束清晰看见斑马线与双黄线！
  const beamConeGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.80, 9.4, 22, 1, true));
  beamConeGeo.translate(0, -4.7, 0); // 顶点落在灯芯原点
  beamConeGeo.rotateZ(-Math.PI * 0.5); // 指向 -X 方向

  const beamCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.30, 7.2, 16, 1, true));
  beamCoreGeo.translate(0, -3.6, 0);
  beamCoreGeo.rotateZ(-Math.PI * 0.5);

  const headlightCones = [];
  const headlightHalos = [];
  [-0.75, 0.75].forEach((hz) => {
    // 深炭黑立体灯腔 + 镀铬反光碗 + 锐利主远光灯芯 + 纤细日行灯眉线
    const lampBezel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.24, 0.40)), grilleDarkMat);
    lampBezel.position.set(-1.94, 0.80, hz);
    const bulbHousing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.18, 0.34)), chromeMat);
    bulbHousing.position.set(-1.98, 0.80, hz);
    const bulb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 14)), headlightCoreMat);
    bulb.rotation.z = Math.PI * 0.5;
    bulb.position.set(-2.03, 0.80, hz + (hz > 0 ? 0.06 : -0.06));
    const innerLens = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 0.05, 12)), headlightCoreMat);
    innerLens.rotation.z = Math.PI * 0.5;
    innerLens.position.set(-2.03, 0.79, hz + (hz > 0 ? -0.08 : 0.08));
    const drlStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.024, 0.34)), headlightDrlMat);
    drlStrip.position.set(-2.035, 0.895, hz);

    // 紧凑分离的灯芯柔光晕（绝不遮盖中央进气格栅！）
    const halo = new THREE.Sprite(headlightHaloMat);
    halo.position.set(-2.08, 0.80, hz);
    halo.scale.set(1.05, 0.85, 1);

    // 两道彼此清晰分离的独立锥形光束（微向外侧略偏 0.022 rad，全程保持分束清晰）
    const cone = new THREE.Mesh(beamConeGeo, headlightBeamMat);
    cone.position.set(-2.04, 0.80, hz);
    cone.rotation.set(0, hz > 0 ? 0.022 : -0.022, 0.028);
    const coreCone = new THREE.Mesh(beamCoreGeo, headlightCoreBeamMat);
    coreCone.position.set(-2.04, 0.80, hz);
    coreCone.rotation.set(0, hz > 0 ? 0.022 : -0.022, 0.024);

    carGroup.add(lampBezel, bulbHousing, bulb, innerLens, drlStrip, halo, cone, coreCone);
    headlightCones.push(cone, coreCone);
    headlightHalos.push(halo);
  });

  // ---------- I0. 严格限定在时空裂隙右侧的现代雨夜降雨系统 (x ∈ [1.5, 22.8]) ----------
  const RIGHT_RAIN_COUNT = 640;
  const rightRainPos = new Float32Array(RIGHT_RAIN_COUNT * 6);
  const rightRainSpeeds = new Float32Array(RIGHT_RAIN_COUNT);
  const rightRainRng = mulberry32(80412);
  for (let i = 0; i < RIGHT_RAIN_COUNT; i++) {
    const rx = 1.6 + rightRainRng() * 21.0;
    const ry = rightRainRng() * 14.5;
    const rz = -9.5 + rightRainRng() * 15.5;
    rightRainPos[i * 6] = rx;
    rightRainPos[i * 6 + 1] = ry;
    rightRainPos[i * 6 + 2] = rz;
    rightRainPos[i * 6 + 3] = rx - 0.22;
    rightRainPos[i * 6 + 4] = ry - 0.92;
    rightRainPos[i * 6 + 5] = rz;
    rightRainSpeeds[i] = 14.5 + rightRainRng() * 10.5;
  }
  const rightRainGeo = tracker.geo(new THREE.BufferGeometry());
  rightRainGeo.setAttribute('position', new THREE.BufferAttribute(rightRainPos, 3));
  const rightRainMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0xcbe4ff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));
  const rightRainLines = new THREE.LineSegments(rightRainGeo, rightRainMat);
  cityGroup.add(rightRainLines);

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

  // 右前角路边反光警示柱与积水反光带
  const bollardMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 }));
  const reflectorMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  [3.4, 15.2].forEach((bx) => {
    const bol = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 0.78, 10)), bollardMat);
    bol.position.set(bx, 0.39, 4.15);
    const refRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.086, 0.086, 0.12, 10)), reflectorMat);
    refRing.position.set(bx, 0.62, 4.15);
    fgGroup.add(bol, refRing);
  });

  // 窗外远景外围延伸枝叶剪影（严格位于玻璃窗外侧 z = -11.4，绝不穿进教室屋顶与玻璃窗）
  const fgBranch = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.10, 2.6, 6)), barkMat);
  fgBranch.position.set(-3.1, 4.9, -11.4);
  fgBranch.rotation.z = -1.05;
  const fgLeafBlob = new THREE.Mesh(
    tracker.geo(new THREE.IcosahedronGeometry(0.82, 1)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e5c34, roughness: 0.85, flatShading: true }))
  );
  fgLeafBlob.position.set(-2.2, 5.2, -11.4);
  fgLeafBlob.scale.set(1.4, 0.65, 0.8);
  fgGroup.add(fgBranch, fgLeafBlob);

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

    // 1c. 更新右侧限定雨夜降雨系统（严格限定于 x ∈ [1.5, 22.8]，教室侧永远晴朗温暖无雨！）
    const effectiveRightRain = Math.max(0.55, rain);
    rightRainLines.visible = effectiveRightRain > 0.02;
    if (rightRainLines.visible) {
      rightRainMat.opacity = Math.min(0.62, effectiveRightRain * (0.44 + night * 0.16) * (1.0 - freezeFactor * 0.45));
      const rArr = rightRainGeo.attributes.position.array;
      const slant = 0.24 + wind * 0.62;
      const segLen = 0.72 + effectiveRightRain * 0.45;
      const rDt = clampDt * timeScale;
      for (let i = 0; i < RIGHT_RAIN_COUNT; i++) {
        const idx = i * 6;
        const dy = rightRainSpeeds[i] * rDt;
        const dx = slant * dy * 0.30;
        rArr[idx] -= dx;
        rArr[idx + 1] -= dy;
        if (rArr[idx + 1] < 0.05 || rArr[idx] < 1.5) {
          rArr[idx] = 1.65 + ((i * 0.6180339 + elapsed * 0.13) % 1) * 21.0;
          rArr[idx + 1] = 12.5 + ((i * 0.381966) % 1) * 3.8;
          rArr[idx + 2] = -9.2 + ((i * 0.754877) % 1) * 15.0;
        }
        rArr[idx + 3] = Math.max(1.45, rArr[idx] - slant * 0.35);
        rArr[idx + 4] = rArr[idx + 1] - segLen;
        rArr[idx + 5] = rArr[idx + 2];
      }
      rightRainGeo.attributes.position.needsUpdate = true;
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

    // 更新三色信号灯头与光晕（压低约 45% 过曝自发光，恢复灯芯清晰轮廓与鲜明色彩）
    const activeKey = trafficState === 0 ? 'green' : trafficState === 1 ? 'yellow' : 'red';
    Object.keys(signalLenses).forEach((k) => {
      const item = signalLenses[k];
      const on = k === activeKey;
      const mult = on ? (k === 'yellow' ? (0.28 + yellowBlink * 0.90) : 0.95) : 0.0;
      item.mat.color.setHex(on ? item.def.onHex : item.def.offHex);
      item.mat.emissiveIntensity = on ? 1.55 * mult : 0.08;
      item.haloMat.opacity = on ? Math.min(0.56, 0.40 * mult * (0.62 + night * 0.38 + fog * 0.25)) : 0.0;
      const hs = 1.48 + mult * 0.42;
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
