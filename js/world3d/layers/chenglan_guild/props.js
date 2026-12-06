/**
 * js/world3d/layers/chenglan_guild/props.js
 * 区域 8 · 澄岚镇冒险者公会大厅（chenglan_guild）英雄级器物、壁炉柔和火焰与原著微交互层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R4 + R5 + R6 + R7 + R8 + 1080p 实机纠偏）：
 * 1. 无损可逆替换粗糙硬圆锥火焰：精准定位 chenglan_guild.js 中壁炉硬圆锥火焰、餐桌与双吊灯硬圆锥烛火，
 *    临时隐藏（dispose 100% 复原），原位替换为多层次柔和体积壁炉火苗、炽热炭床、72 粒升腾火星（Points）
 *    与车床泪滴状柔和烛焰 + 暖琥珀光晕。
 * 2. R5 英雄级招牌物 ①：高悬铁艺双层大吊灯增强组（LatheGeometry 链环+双层锻铁轮毂+20 支滴蜡白烛与暖焰，
 *    零新增 PointLight！高悬中央拱顶不挡四机位视线，投下地面柔和暖光池）。
 * 3. R5 英雄级招牌物 ②：精雕委托任务木板强化架（高精火漆羊皮委托单 CanvasTexture + 悬垂铜铃 + 旁侧挂剑架
 *    + 魔兽舆图/荣誉徽章巴洛克画框 H.createOrnateFramePainting，withPointLight: false）。
 * 4. R5 英雄级招牌物 ③：酒杯账本橡木圆桌组（车床橡木桌凳 + LatheGeometry 锡制麦酒杯与琥珀泡沫酒液/酒壶
 *    + H.createDetailedBookstack 公会出纳账本与羽毛笔墨水瓶 + H.createTeaServiceSet 玛莎待客热茶点心盘）。
 * 5. R5 辅助灯具：2 盏雕花落地锻铁烛台（H.createCarvedLanternPost，withLight: false）。
 * 6. R6 次级烟火气：墙角橡木酒桶组 + 二层木栏与墙角绿植/干花槽（H.createLayeredFoliageCluster）+
 *    自然地面散落（H.createGroundScatterCluster：过期委托单/炭灰碎石/澄岚落叶）。
 * 7. R8 原著剧情 [E] 微交互（2 处，间距 >= 3.1m 避开所有既有 5 交互与 3 出口，零 AI 腔轻小说口吻）。
 */

const QUEST_RACK_LINES = [
  '霜狼与雪鹿两张委托单钉在一块，右下角还盖着玛莎大姐那枚略微歪斜的橡木章——“三天内交差，过期作废”。她连最后那句“死了自负”都念得像报菜名一样顺口。',
  '角落压着一张新贴的寒雾冰蓝草采摘单，赏金标得比上周高了三成。药师铺大概又被北林深处的寒流冻坏了存货，明天练完剑顺路去溪口摘一捆好了。',
  '护送商队去雪松驿的羊皮单边角已经卷了起来，旁边用炭笔添了一行小字：“近日林中常有独行剑士清野，外围已无狼患，护卫费酌情减半。”……看来“北林哑巴幽灵”的传闻，连商队都听说了。',
  '最底下压着一张寻回遗失行囊的旧委托，红火漆印早裂开了细纹。铜级铭牌虽然接不了金级大单，不过胜在清静省心，也不必和人凑什么小队。',
];

const LEDGER_TABLE_LINES = [
  '摊开的旧账本里密密麻麻记着近半年的赏金流水，墨迹在“霜脊影豺耳尖”那一行顿了一笔，旁边括注着“铜级·渔·单人交割”。玛莎大姐记账倒是真仔细。',
  '旁边的锡制麦酒杯还剩小半杯琥珀色的酒液，泡沫早散得差不多了。大概是哪支刚从北林回来的小队急着去柜台领赏，连杯子都忘在桌沿。',
  '桌角摆着玛莎顺手搁下的热红茶和两块蜂蜜麦饼，壶嘴正冒着细细的白气。比起大厅里喧闹的麦酒味，还是安安静静喝口热茶更合心意。',
  '账本夹页里夹着一张皱巴巴的北境风雪日程表，末尾标注着赫兰方向的商路近来少了半数车队。……等在澄岚再把步法练稳些，迟早也得往更北边去看看吧。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// 共享急件卡片元数据（2D 贴图与 3D 火漆蜡封 100% 同源 UV 换算，绝不错位重影！）
const QUEST_RACK_CARDS = [
  {
    x: 274, y: 366, w: 416, h: 360, rot: -0.035,
    bg: '#f5e7c9', band: '#8c1d24', title: '北林魔兽清剿',
    lines: ['目标：霜狼群 / 雪角鹿', '交割：狼耳与冰鹿角', '赏金：18 枚银币'],
    stamp: '三日内交差', sealKey: 'waxRed',
  },
  {
    x: 748, y: 374, w: 416, h: 356, rot: 0.03,
    bg: '#eef2dc', band: '#1b5e36', title: '寒雾药草采集',
    lines: ['目标：冰蓝草五束', '要求：带晨露霜纹', '赏金：12 枚银币'],
    stamp: '急需鲜株', sealKey: 'waxGreen',
  },
  {
    x: 280, y: 766, w: 420, h: 354, rot: 0.025,
    bg: '#f6ebd4', band: '#9a4a0c', title: '北境商队护卫',
    lines: ['路线：澄岚 → 雪松驿', '备注：外围狼患已清', '赏金：25 银附热酒'],
    stamp: '拂晓启程', sealKey: 'waxAmber',
  },
  {
    x: 746, y: 770, w: 414, h: 348, rot: -0.04,
    bg: '#ece1c6', band: '#244780', title: '寻回遗失行李',
    lines: ['失主：东水桥货郎', '特征：蓝布铜扣旅囊', '赏金：6 枚银币'],
    stamp: '铜级可接', sealKey: 'waxBlue',
  },
];

/** 1024×1024 超清急件与散工悬赏小黑板/木架贴图（高辨识度粗体字、火漆压纸微影与玛莎红章） */
function createQuestRackBoardTex(THREE, tracker) {
  const c = makeSafeCanvas(1024, 1024);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  // 深色岁橡木背板与暗石板底
  const bg = g.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, '#3d2618');
  bg.addColorStop(0.5, '#2e1d13');
  bg.addColorStop(1, '#23150d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 1024, 1024);

  // 细木拼缝与深青石板内嵌
  g.fillStyle = '#1e242b';
  g.fillRect(36, 134, 952, 854);
  g.strokeStyle = 'rgba(214, 174, 88, 0.35)';
  g.lineWidth = 3;
  g.strokeRect(42, 140, 940, 842);

  g.strokeStyle = '#d4a64a';
  g.lineWidth = 12;
  g.strokeRect(18, 18, 988, 988);

  // 顶栏木刻铭文
  g.fillStyle = '#20120a';
  g.fillRect(42, 34, 940, 88);
  g.strokeStyle = '#d8ad56';
  g.lineWidth = 4;
  g.strokeRect(42, 34, 940, 88);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fef08a';
  g.font = 'bold 46px "Noto Serif SC", "Microsoft YaHei", Georgia, serif';
  g.fillText('✦ 澄岚支部 · 今日急件与散工榜 ✦', 512, 78);

  for (let i = 0; i < QUEST_RACK_CARDS.length; i++) {
    const cd = QUEST_RACK_CARDS[i];
    g.save();
    g.translate(cd.x, cd.y);
    g.rotate(cd.rot);
    g.shadowColor = 'rgba(8, 4, 2, 0.52)';
    g.shadowBlur = 18;
    g.fillStyle = cd.bg;
    g.fillRect(-cd.w * 0.5, -cd.h * 0.5, cd.w, cd.h);
    g.shadowBlur = 0;

    g.strokeStyle = '#7c5d38';
    g.lineWidth = 4;
    g.strokeRect(-cd.w * 0.5 + 8, -cd.h * 0.5 + 8, cd.w - 16, cd.h - 16);

    // 标题色带
    g.fillStyle = cd.band;
    g.fillRect(-cd.w * 0.5 + 18, -cd.h * 0.5 + 24, cd.w - 36, 62);
    g.fillStyle = '#fffbeb';
    g.textAlign = 'center';
    g.font = 'bold 38px "Noto Serif SC", "Microsoft YaHei", Georgia, serif';
    g.fillText(cd.title, 0, -cd.h * 0.5 + 56);

    // 清晰大号正文条款
    g.fillStyle = '#24140a';
    g.textAlign = 'left';
    g.font = 'bold 30px "Microsoft YaHei", sans-serif';
    for (let l = 0; l < cd.lines.length; l++) {
      g.fillText(cd.lines[l], -cd.w * 0.5 + 28, -46 + l * 50);
    }

    // 玛莎斜盖木章
    g.save();
    g.translate(-52, cd.h * 0.5 - 52);
    g.rotate(-0.10);
    g.strokeStyle = 'rgba(153, 27, 27, 0.80)';
    g.lineWidth = 3.5;
    g.strokeRect(-90, -24, 180, 48);
    g.fillStyle = 'rgba(153, 27, 27, 0.88)';
    g.textAlign = 'center';
    g.font = 'bold 26px "Microsoft YaHei", serif';
    g.fillText(cd.stamp, 0, 2);
    g.restore();

    // 右下角仅留极微妙的 3D 火漆压纸软影（彻底去除 2D 实心彩圆，告别双糖豆重影！）
    const sx = cd.w * 0.5 - 58;
    const sy = cd.h * 0.5 - 52;
    const sealShadow = g.createRadialGradient(sx + 3, sy + 4, 4, sx + 2, sy + 3, 34);
    sealShadow.addColorStop(0.0, 'rgba(36, 20, 10, 0.34)');
    sealShadow.addColorStop(0.65, 'rgba(36, 20, 10, 0.14)');
    sealShadow.addColorStop(1.0, 'rgba(36, 20, 10, 0.0)');
    g.fillStyle = sealShadow;
    g.beginPath();
    g.arc(sx + 2, sy + 3, 34, 0, Math.PI * 2);
    g.fill();

    // 顶部黄铜图钉
    g.fillStyle = '#d8ad56';
    g.beginPath();
    g.arc(0, -cd.h * 0.5 + 18, 10, 0, Math.PI * 2);
    g.fill();

    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_guild_layer_props';

  const restorers = [];
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkOakMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmOakMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5)
    : null;
  const ashlarNorm = worldTex && worldTex.normals ? worldTex.normals.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;

  function makeCanvasTex(w, h, drawFn, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
    const cv = makeSafeCanvas(w, h);
    if (!cv) return null;
    const g = cv.getContext('2d');
    if (!g) return null;
    drawFn(g, w, h);
    const t = new THREE.CanvasTexture(cv);
    if (repeat) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
    } else {
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
    }
    if (srgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 1) 青石/花岗岩精雕石座凿石纹理（512×512：云母矿斑 + 45° 斜凿纹 + 边缘磨圆提亮，彻底告别素灰方块！）
  const graniteStoneTex = makeCanvasTex(512, 512, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0.0, '#7d807e');
    bg.addColorStop(0.5, '#6f7372');
    bg.addColorStop(1.0, '#5d6060');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 56; i++) {
      const rx = (i * 97 + 23) % w;
      const ry = (i * 71 + 37) % h;
      const rr = 18 + (i % 5) * 13;
      const gr = g.createRadialGradient(rx, ry, 2, rx, ry, rr);
      gr.addColorStop(0, i % 3 === 0 ? 'rgba(34,38,44,0.22)' : (i % 3 === 1 ? 'rgba(176,182,174,0.16)' : 'rgba(104,96,82,0.14)'));
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.beginPath(); g.arc(rx, ry, rr, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 1800; i++) {
      const px = (i * 193 + 11) % w;
      const py = (i * 131 + 29) % h;
      g.fillStyle = i % 4 === 0 ? 'rgba(24,26,30,0.32)' : (i % 4 === 1 ? 'rgba(224,228,222,0.22)' : 'rgba(74,70,64,0.20)');
      g.fillRect(px, py, 1.5 + (i % 3), 1.5 + ((i + 1) % 3));
    }
    g.lineWidth = 1.6;
    for (let y = 14; y < h - 14; y += 22) {
      for (let x = 10; x < w - 10; x += 26) {
        const j = ((x * 13 + y * 7) % 7) - 3;
        g.strokeStyle = 'rgba(24,26,28,0.22)';
        g.beginPath(); g.moveTo(x + j, y); g.lineTo(x + j + 12, y + 7); g.stroke();
        g.strokeStyle = 'rgba(218,222,216,0.14)';
        g.beginPath(); g.moveTo(x + j, y + 2); g.lineTo(x + j + 12, y + 9); g.stroke();
      }
    }
    g.strokeStyle = 'rgba(214,220,214,0.24)';
    g.lineWidth = 6;
    g.strokeRect(8, 8, w - 16, h - 16);
    const bot = g.createLinearGradient(0, h - 72, 0, h);
    bot.addColorStop(0, 'rgba(18,20,22,0)');
    bot.addColorStop(1, 'rgba(18,20,22,0.36)');
    g.fillStyle = bot; g.fillRect(0, h - 72, w, 72);
  }, { repeat: true, rx: 1.0, ry: 1.0 });

  // 2) 立式橡木酒桶清晰板缝纹理（512×256，破除光滑塑料木桶）
  const barrelStaveTex = makeCanvasTex(512, 256, (g, w, h) => {
    const staves = 16;
    const sw = w / staves;
    for (let i = 0; i < staves; i++) {
      const x = i * sw;
      const sh = ((i * 41) % 5) - 2;
      const r = 122 + sh * 8, gr = 78 + sh * 6, b = 44 + sh * 4;
      const lg = g.createLinearGradient(x, 0, x + sw, 0);
      lg.addColorStop(0.0, `rgb(${r - 22},${gr - 16},${b - 10})`);
      lg.addColorStop(0.22, `rgb(${r},${gr},${b})`);
      lg.addColorStop(0.58, `rgb(${r + 12},${gr + 8},${b + 5})`);
      lg.addColorStop(1.0, `rgb(${r - 28},${gr - 20},${b - 14})`);
      g.fillStyle = lg;
      g.fillRect(x, 0, sw + 1, h);
      for (let k = 0; k < 5; k++) {
        g.fillStyle = k % 2 === 0 ? 'rgba(28,14,6,0.14)' : 'rgba(226,184,130,0.06)';
        g.fillRect(x + 3 + k * (sw / 5.5), 0, 1.5, h);
      }
      g.fillStyle = 'rgba(18,9,4,0.72)';
      g.fillRect(x, 0, 2.5, h);
    }
    [0.10, 0.32, 0.68, 0.90].forEach((hy) => {
      g.fillStyle = 'rgba(20,10,5,0.24)';
      g.fillRect(0, hy * h - 6, w, 12);
    });
    const bot = g.createLinearGradient(0, h - 42, 0, h);
    bot.addColorStop(0, 'rgba(18,10,5,0)');
    bot.addColorStop(1, 'rgba(18,10,5,0.40)');
    g.fillStyle = bot; g.fillRect(0, h - 42, w, 42);
  }, { repeat: true, rx: 1, ry: 1 });

  // 3) 暖鹅黄 #FFE0A3 -> 琥珀 #FFB85C 壁挂灯笼玻璃渐变贴图（内置暖黄烛芯轮廓，绝不死白 #FFFFFF！）
  const sconceLanternGlassTex = makeCanvasTex(256, 256, (g, w, h) => {
    const vg = g.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0.0, '#c2742c');
    vg.addColorStop(0.18, '#ffb85c');
    vg.addColorStop(0.52, '#ffe0a3');
    vg.addColorStop(0.84, '#ffb85c');
    vg.addColorStop(1.0, '#b56624');
    g.fillStyle = vg;
    g.fillRect(0, 0, w, h);
    const rg = g.createRadialGradient(w * 0.5, h * 0.54, 6, w * 0.5, h * 0.54, w * 0.44);
    rg.addColorStop(0.0, 'rgba(255,232,172,0.86)');
    rg.addColorStop(0.45, 'rgba(255,206,118,0.50)');
    rg.addColorStop(0.82, 'rgba(255,174,78,0.16)');
    rg.addColorStop(1.0, 'rgba(176,94,32,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      g.fillStyle = x % 16 === 0 ? 'rgba(255,236,190,0.08)' : 'rgba(138,72,22,0.08)';
      g.fillRect(x, 0, 2, h);
    }
    g.save();
    g.translate(w * 0.5, h * 0.56);
    g.fillStyle = 'rgba(255,238,186,0.74)';
    g.beginPath();
    g.moveTo(0, -34);
    g.bezierCurveTo(16, -8, 17, 22, 0, 32);
    g.bezierCurveTo(-17, 22, -16, -8, 0, -34);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(92,58,28,0.44)';
    g.fillRect(-5, 30, 10, 48);
    g.restore();
    const smoke = g.createLinearGradient(0, 0, 0, 46);
    smoke.addColorStop(0, 'rgba(78,38,12,0.48)');
    smoke.addColorStop(1, 'rgba(78,38,12,0)');
    g.fillStyle = smoke; g.fillRect(0, 0, w, 46);
  });

  // 4) 前景圆桌：锤打古铜/棕陶釉酒壶颜色与微凹凸贴图（告别塑料纯色酒壶！）
  const hammeredPitcherTex = makeCanvasTex(256, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#7c4522');
    bg.addColorStop(0.28, '#96562a');
    bg.addColorStop(0.62, '#6d3b1c');
    bg.addColorStop(1.0, '#452411');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // 手工锤打金属/陶釉凹点与暖铜反光微斑
    for (let i = 0; i < 190; i++) {
      const hx = (i * 53 + 11) % w;
      const hy = (i * 37 + 17) % h;
      const hr = 7 + (i % 4) * 2.4;
      const rg = g.createRadialGradient(hx - 2, hy - 2, 1, hx, hy, hr);
      rg.addColorStop(0.0, 'rgba(232,172,108,0.22)');
      rg.addColorStop(0.60, 'rgba(66,32,14,0.18)');
      rg.addColorStop(1.0, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.fill();
    }
    // 车坯与窑变水平釉带
    for (let y = 0; y < h; y += 5) {
      g.fillStyle = y % 10 === 0 ? 'rgba(246,198,136,0.05)' : 'rgba(24,10,4,0.08)';
      g.fillRect(0, y, w, 2);
    }
  }, { repeat: true, rx: 1, ry: 1 });
  const hammeredPitcherBumpTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 190; i++) {
      const hx = (i * 53 + 11) % w;
      const hy = (i * 37 + 17) % h;
      const hr = 7 + (i % 4) * 2.4;
      const rg = g.createRadialGradient(hx, hy, 1, hx, hy, hr);
      rg.addColorStop(0.0, '#505050');
      rg.addColorStop(0.75, '#a8a8a8');
      rg.addColorStop(1.0, 'rgba(128,128,128,0)');
      g.fillStyle = rg;
      g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.fill();
    }
  }, { repeat: true, rx: 1, ry: 1, srgb: false });

  // 5) 前景圆桌：灰蓝窑变陶釉/锤打老锡马克杯颜色与微凹凸贴图（细腻釉面光泽层次，零光滑塑料感！）
  const glazeMugTex = makeCanvasTex(256, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#9cb6c9');
    bg.addColorStop(0.16, '#7692a8');
    bg.addColorStop(0.52, '#5a748a');
    bg.addColorStop(0.82, '#525f6d');
    bg.addColorStop(1.0, '#6a5849'); // 杯底温润陶土窑变过渡
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // 手工拉坯细腻旋纹与锤打釉滴斑点
    for (let y = 0; y < h; y += 4) {
      g.fillStyle = y % 8 === 0 ? 'rgba(230,244,255,0.06)' : 'rgba(22,34,48,0.09)';
      g.fillRect(0, y, w, 1.8);
    }
    for (let i = 0; i < 160; i++) {
      const mx = (i * 67 + 13) % w;
      const my = (i * 43 + 19) % h;
      const mr = 5 + (i % 4) * 2.5;
      const rg = g.createRadialGradient(mx - 1.5, my - 1.5, 1, mx, my, mr);
      rg.addColorStop(0, i % 2 === 0 ? 'rgba(208,232,248,0.18)' : 'rgba(34,46,60,0.16)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
    }
    // 杯口垂流浅冰青窑变釉泪
    for (let x = 8; x < w; x += 22) {
      const dl = 24 + ((x * 19) % 34);
      const dg = g.createLinearGradient(x, 0, x, dl);
      dg.addColorStop(0, 'rgba(218,238,252,0.34)');
      dg.addColorStop(1, 'rgba(130,170,200,0)');
      g.fillStyle = dg;
      g.fillRect(x, 0, 9, dl);
    }
  }, { repeat: true, rx: 1, ry: 1 });
  const glazeMugBumpTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 5) {
      g.fillStyle = y % 10 === 0 ? '#989898' : '#686868';
      g.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 120; i++) {
      const mx = (i * 67 + 13) % w;
      const my = (i * 43 + 19) % h;
      g.fillStyle = i % 2 === 0 ? '#a4a4a4' : '#5c5c5c';
      g.beginPath(); g.arc(mx, my, 4 + (i % 3) * 2, 0, Math.PI * 2); g.fill();
    }
  }, { repeat: true, rx: 1, ry: 1, srgb: false });

  // 6) 前景圆桌精装古籍：烫金皮纹封面贴图 + 泛黄书页切口纹理 + 摊开公会出纳手写账本双页贴图
  function createGildedLeatherCoverTex(baseHex, edgeHex, emblemIdx) {
    return makeCanvasTex(256, 320, (g, w, h) => {
      const bg = g.createRadialGradient(w * 0.48, h * 0.46, 18, w * 0.5, h * 0.5, w * 0.82);
      bg.addColorStop(0.0, baseHex);
      bg.addColorStop(1.0, edgeHex);
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      // 细腻手工摩洛哥皮革颗粒纹理
      for (let i = 0; i < 1400; i++) {
        const px = (i * 97 + emblemIdx * 29) % w;
        const py = (i * 131 + emblemIdx * 41) % h;
        g.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,240,210,0.06)';
        g.fillRect(px, py, 2, 2);
      }
      // 左侧书脊压折暗槽线
      g.fillStyle = 'rgba(0,0,0,0.34)';
      g.fillRect(18, 0, 6, h);
      g.fillStyle = 'rgba(235,196,112,0.42)';
      g.fillRect(25, 0, 2, h);
      // 双层香槟金烫金巴洛克边框与四角菱花
      g.strokeStyle = '#d9b15f';
      g.lineWidth = 4;
      g.strokeRect(32, 20, w - 50, h - 40);
      g.strokeStyle = 'rgba(232,196,116,0.72)';
      g.lineWidth = 1.8;
      g.strokeRect(42, 30, w - 70, h - 60);
      [[42, 30], [w - 28, 30], [42, h - 30], [w - 28, h - 30]].forEach(([cx, cy]) => {
        g.fillStyle = '#e5c170';
        g.beginPath();
        g.moveTo(cx, cy - 8); g.lineTo(cx + 8, cy); g.lineTo(cx, cy + 8); g.lineTo(cx - 8, cy);
        g.closePath(); g.fill();
      });
      // 封面中央烫金星霜/公会压印纹章与装饰标题条
      const mx = w * 0.5 + 8, my = h * 0.44;
      g.strokeStyle = '#e0ba68';
      g.lineWidth = 2.6;
      g.beginPath(); g.arc(mx, my, 34, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(mx, my, 25, 0, Math.PI * 2); g.stroke();
      for (let k = 0; k < (emblemIdx % 2 === 0 ? 8 : 6); k++) {
        const a = (k / (emblemIdx % 2 === 0 ? 8 : 6)) * Math.PI * 2;
        g.beginPath();
        g.moveTo(mx + Math.cos(a) * 6, my + Math.sin(a) * 6);
        g.lineTo(mx + Math.cos(a) * 22, my + Math.sin(a) * 22);
        g.stroke();
      }
      g.fillStyle = '#e8c778';
      g.fillRect(mx - 42, my + 56, 84, 5);
      g.fillRect(mx - 28, my + 68, 56, 3);
    });
  }
  const parchmentEdgeTex = makeCanvasTex(256, 128, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#bfa476');
    bg.addColorStop(0.18, '#e3d0a8');
    bg.addColorStop(0.50, '#ecdcb8');
    bg.addColorStop(0.84, '#d9c396');
    bg.addColorStop(1.0, '#ad9062');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // 密集细微泛黄书页叠加层线
    for (let y = 2; y < h; y += 3) {
      const dark = (y % 9 === 0) ? 0.30 : 0.14;
      g.fillStyle = `rgba(74,48,22,${dark})`;
      g.fillRect(0, y, w, 1.2);
    }
    // 边角岁月茶渍与翻阅指纹阴影
    for (let i = 0; i < 18; i++) {
      const rx = (i * 59 + 17) % w;
      const ry = (i * 31 + 13) % h;
      const rg = g.createRadialGradient(rx, ry, 2, rx, ry, 22);
      rg.addColorStop(0, 'rgba(116,78,38,0.16)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.beginPath(); g.arc(rx, ry, 22, 0, Math.PI * 2); g.fill();
    }
  }, { repeat: true, rx: 1, ry: 1 });
  const openLedgerSpreadTex = makeCanvasTex(512, 384, (g, w, h) => {
    const pg = g.createLinearGradient(0, 0, w, 0);
    pg.addColorStop(0.0, '#c8af84');
    pg.addColorStop(0.12, '#e4d3ae');
    pg.addColorStop(0.45, '#dfd0aa');
    pg.addColorStop(0.50, '#7c5f3c');
    pg.addColorStop(0.55, '#dfd0aa');
    pg.addColorStop(0.88, '#e2d0aa');
    pg.addColorStop(1.0, '#c2a87b');
    g.fillStyle = pg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a2212';
    g.fillRect(w * 0.5 - 3, 0, 6, h);
    g.strokeStyle = 'rgba(84,54,28,0.45)';
    g.lineWidth = 2.5;
    g.strokeRect(14, 14, w * 0.5 - 28, h - 28);
    g.strokeRect(w * 0.5 + 14, 14, w * 0.5 - 28, h - 28);
    g.strokeStyle = 'rgba(138,34,36,0.65)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(22, 52); g.lineTo(w * 0.5 - 22, 52);
    g.moveTo(w * 0.5 + 22, 52); g.lineTo(w - 22, 52);
    g.stroke();
    g.fillStyle = '#2d1a0d';
    g.font = 'bold 17px Georgia, serif';
    g.fillText('Chenglan Guild · Bounty Log', 26, 40);
    g.fillText('North Forest Tally', w * 0.5 + 26, 40);
    g.strokeStyle = '#342012';
    g.lineWidth = 2;
    for (let r = 0; r < 10; r++) {
      const y = 78 + r * 26;
      g.beginPath(); g.moveTo(26, y);
      for (let s = 0; s < 10; s++) g.lineTo(36 + s * 16, y + Math.sin(r * 2.3 + s * 1.5) * 3.2);
      g.stroke();
      g.fillRect(w * 0.5 - 48, y - 3, 22, 4);
      if (r < 8) {
        g.beginPath(); g.moveTo(w * 0.5 + 26, y);
        for (let s = 0; s < 9; s++) g.lineTo(w * 0.5 + 36 + s * 16, y + Math.cos(r * 1.9 + s * 1.7) * 3.0);
        g.stroke();
      }
    }
    g.strokeStyle = 'rgba(148,28,36,0.84)';
    g.lineWidth = 3;
    g.beginPath(); g.arc(w - 64, h - 62, 22, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(148,28,36,0.84)';
    g.font = 'bold 15px serif';
    g.textAlign = 'center';
    g.fillText('玛莎', w - 64, h - 57);
  });

  const mats = {
    darkOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x472d1c,
      map: darkOakMap,
      bumpMap: walnutBump,
      bumpScale: 0.016,
      roughnessMap: walnutRough,
      roughness: 0.68,
      metalness: 0.05,
    })),
    warmOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x764d2f,
      map: warmOakMap,
      bumpMap: walnutBump,
      bumpScale: 0.014,
      roughnessMap: walnutRough,
      roughness: 0.62,
      metalness: 0.05,
    })),
    barrelOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0ad86,
      map: barrelStaveTex,
      bumpMap: walnutBump,
      bumpScale: 0.024,
      roughness: 0.76,
      metalness: 0.04,
    })),
    barrelOakDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa27e5c,
      map: barrelStaveTex,
      bumpMap: walnutBump,
      bumpScale: 0.026,
      roughness: 0.80,
      metalness: 0.04,
    })),
    barrelOakAged: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb9946e,
      map: barrelStaveTex,
      bumpMap: walnutBump,
      bumpScale: 0.024,
      roughness: 0.78,
      metalness: 0.04,
    })),
    hempRope: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb69668,
      roughness: 0.94,
      metalness: 0.02,
    })),
    burlapSack: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb2966e,
      roughness: 0.94,
      metalness: 0.02,
    })),
    graniteDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f9390,
      map: graniteStoneTex,
      ...(ashlarNorm ? { normalMap: ashlarNorm, normalScale: new THREE.Vector2(0.64, 0.64) } : (ashlarBump ? { bumpMap: ashlarBump, bumpScale: 0.030 } : {})),
      ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
      roughness: 0.86,
      metalness: 0.05,
      vertexColors: true,
    })),
    graniteMid: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa4a8a4,
      map: graniteStoneTex,
      ...(ashlarNorm ? { normalMap: ashlarNorm, normalScale: new THREE.Vector2(0.58, 0.58) } : (ashlarBump ? { bumpMap: ashlarBump, bumpScale: 0.028 } : {})),
      ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
      roughness: 0.82,
      metalness: 0.05,
      vertexColors: true,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9b763e,
      bumpMap: ironBump,
      bumpScale: 0.012,
      roughness: 0.36,
      metalness: 0.84,
    })),
    stoneBase: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8d918e,
      map: graniteStoneTex,
      bumpMap: ashlarBump,
      bumpScale: 0.028,
      roughness: 0.86,
      metalness: 0.04,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x20252f,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.40,
      metalness: 0.86,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8ad56,
      roughness: 0.27,
      metalness: 0.88,
    })),
    copper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb96c3c,
      roughness: 0.34,
      metalness: 0.84,
    })),
    hammeredPitcher: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: hammeredPitcherTex,
      bumpMap: hammeredPitcherBumpTex,
      bumpScale: 0.016,
      roughness: 0.34,
      metalness: 0.36,
      clearcoat: 0.48,
      clearcoatRoughness: 0.24,
    })),
    glazeMug: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: glazeMugTex,
      bumpMap: glazeMugBumpTex,
      bumpScale: 0.014,
      roughness: 0.26,
      metalness: 0.14,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
    })),
    pewter: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9aa6b4,
      bumpMap: glazeMugBumpTex,
      bumpScale: 0.012,
      roughness: 0.36,
      metalness: 0.80,
    })),
    steel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd2dce8,
      roughness: 0.22,
      metalness: 0.92,
    })),
    leather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2a19,
      roughness: 0.80,
      metalness: 0.04,
    })),
    leatherBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1d3f7a,
      roughness: 0.74,
      metalness: 0.06,
    })),
    leatherCrimson: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6e1f27,
      roughness: 0.76,
      metalness: 0.05,
    })),
    leatherForest: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x204733,
      roughness: 0.78,
      metalness: 0.04,
    })),
    pageEdge: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: parchmentEdgeTex,
      roughness: 0.86,
      metalness: 0.01,
    })),
    waxIvory: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbf2da,
      roughness: 0.56,
      metalness: 0.02,
    })),
    aleAmber: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc26e1a,
      emissive: new THREE.Color(0x5c2b06),
      emissiveIntensity: 0.24,
      roughness: 0.12,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.90,
    })),
    aleFoam: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbf0d8,
      roughness: 0.78,
    })),
    waxRed: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa61d24,
      roughness: 0.38,
      metalness: 0.08,
    })),
    waxGreen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.40,
      metalness: 0.08,
    })),
    waxAmber: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.38,
      metalness: 0.10,
    })),
    waxBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      roughness: 0.40,
      metalness: 0.10,
    })),
    flameCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.96,
    })),
    flameOuter: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffa638,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  // 青石花岗岩多级倒角基座几何构建器（三平面凿石 UV + 垂直凹隙 AO，彻底废除素模灰方块！）
  function buildBeveledGranitePlinthGeo(w, h, d, bevel = 0.018) {
    const ch = Math.min(bevel * 1.4, w * 0.15, d * 0.15);
    const hw = w * 0.5;
    const hd = d * 0.5;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + ch, -hd);
    sh.lineTo(hw - ch, -hd);
    sh.lineTo(hw, -hd + ch);
    sh.lineTo(hw, hd - ch);
    sh.lineTo(hw - ch, hd);
    sh.lineTo(-hw + ch, hd);
    sh.lineTo(-hw, hd - ch);
    sh.lineTo(-hw, -hd + ch);
    sh.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.02, h - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    }));
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, -(h * 0.5 - bevel), 0);
    g.computeVertexNormals();
    const pos = g.attributes.position;
    const nrm = g.attributes.normal;
    const uv = g.attributes.uv;
    if (pos && nrm && uv) {
      const tile = 1.9;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
        const ax = Math.abs(nrm.getX(i)), ay = Math.abs(nrm.getY(i)), az = Math.abs(nrm.getZ(i));
        if (ay >= ax && ay >= az) uv.setXY(i, (px + hw) * tile, (pz + hd) * tile);
        else if (ax >= az) uv.setXY(i, (pz + hd) * tile, (py + h * 0.5) * tile);
        else uv.setXY(i, (px + hw) * tile, (py + h * 0.5) * tile);
      }
      uv.needsUpdate = true;
    }
    if (typeof H.applyVerticalCavityAO === 'function') {
      H.applyVerticalCavityAO(g, {
        shadowColor: 0x22201d,
        minY: -h * 0.5,
        maxY: h * 0.5,
        bottomBand: 0.30,
        bottomStrength: 0.28,
        topBand: 0.16,
        topStrength: 0.10,
        downwardStrength: 0.18,
        maxDarken: 0.36,
      });
    }
    return g;
  }

  // 柔和泪滴状烛焰车床几何（取代硬圆锥烛火）
  const teardropPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.020, 0.016),
    new THREE.Vector2(0.028, 0.044),
    new THREE.Vector2(0.022, 0.082),
    new THREE.Vector2(0.010, 0.118),
    new THREE.Vector2(0.001, 0.145),
  ];
  const teardropGeo = tracker.geo(new THREE.LatheGeometry(teardropPts, 10));
  const softCandleHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex || null,
    color: 0xffc864,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const animatedFlames = [];
  function createSoftCandleFlame(scale = 1.0, phase = 0) {
    const fg = new THREE.Group();
    const core = new THREE.Mesh(teardropGeo, mats.flameCore);
    core.scale.setScalar(0.68 * scale);
    const outer = new THREE.Mesh(teardropGeo, mats.flameOuter);
    outer.scale.set(1.05 * scale, 1.12 * scale, 1.05 * scale);
    outer.position.y = -0.006 * scale;
    fg.add(core, outer);
    if (glowDiscTex) {
      const sp = new THREE.Sprite(softCandleHaloMat);
      sp.position.y = 0.065 * scale;
      sp.scale.set(0.42 * scale, 0.42 * scale, 1);
      fg.add(sp);
    }
    animatedFlames.push({ group: fg, core, outer, phase, baseScale: scale });
    return fg;
  }

  // =========================================================================
  // 1. 1080p 审图纠偏：无损可逆替换壁炉硬圆锥火焰 & 吊灯/餐桌硬圆锥烛火
  //    dispose() 100% 卸除替换体并恢复 chenglan_guild.js 原始网格可见性
  // =========================================================================
  const hearthFirePos = new THREE.Vector3(-6.4, 0, -5.32);

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    let flameIdx = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry || !obj.material) return;
      if (obj.geometry.type !== 'ConeGeometry' || !obj.material.isMeshBasicMaterial) return;
      obj.getWorldPosition(tmpW);

      // (a) 粗石大壁炉内部 3 个硬圆锥火焰 (-6.4, ~0.52, ~-5.32)
      if (
        Math.abs(tmpW.x - (-6.4)) < 0.65 &&
        tmpW.y > 0.1 && tmpW.y < 1.15 &&
        Math.abs(tmpW.z - (-5.30)) < 0.65
      ) {
        const prevVis = obj.visible;
        obj.visible = false;
        restorers.push(() => { obj.visible = prevVis; });
        return;
      }

      // (b) 3 处木桌蜡烛 & 2 盏统一系列侧吊灯的硬圆锥烛火 → 原位替换为柔和泪滴烛焰 + 暖光晕
      const isTableCandle = tmpW.y > 0.85 && tmpW.y < 1.55;
      const isChandelierCandle = tmpW.y > 5.0 && tmpW.y < 7.0;
      if ((isTableCandle || isChandelierCandle) && obj.parent) {
        const prevVis = obj.visible;
        obj.visible = false;
        const replacement = createSoftCandleFlame(isChandelierCandle ? 0.98 : 0.86, flameIdx * 1.17);
        replacement.position.copy(obj.position);
        replacement.position.y -= isChandelierCandle ? 0.055 : 0.048;
        obj.parent.add(replacement);
        restorers.push(() => {
          if (replacement.parent) replacement.parent.remove(replacement);
          obj.visible = prevVis;
        });
        flameIdx++;
      }
    });
  }

  // 多层次柔和壁炉火焰 + 炽热余烬炭床 + 升腾暖金火星微粒（R7，零新增 PointLight）
  const hearthFireGroup = new THREE.Group();
  hearthFireGroup.position.copy(hearthFirePos);
  group.add(hearthFireGroup);

  const hearthFireShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 5.8 + p.y * 4.5 + p.x * 3.0) * 0.08 * uv.y;
        p.x += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 uv = vUv;
        float dx = (uv.x - 0.5) * 2.0;
        float n1 = noise(vec2(uv.x * 4.2, uv.y * 3.6 - uTime * 3.2));
        float n2 = noise(vec2(uv.x * 8.6 + 2.1, uv.y * 7.2 - uTime * 5.4));
        float turb = (n1 * 0.62 + n2 * 0.38) - 0.45;
        float widthMask = 1.0 - smoothstep(0.08, 0.92 - uv.y * 0.58, abs(dx + turb * 0.46));
        float heightMask = smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.22, uv.y + turb * 0.28);
        float core = widthMask * heightMask;
        vec3 deepCol = vec3(0.95, 0.26, 0.05);
        vec3 midCol = vec3(1.0, 0.58, 0.14);
        vec3 hotCol = vec3(1.0, 0.94, 0.68);
        vec3 col = mix(deepCol, midCol, smoothstep(0.15, 0.65, core));
        col = mix(col, hotCol, smoothstep(0.58, 0.95, core * (1.1 - uv.y * 0.55)));
        float alpha = clamp(core * 0.92 * uHeat, 0.0, 0.95);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  // 3 层交叉柔和火舌片（正面与双斜角，任意镜头均蓬松立体）
  const flameRibbonSpecs = [
    { x: 0, y: 0.64, z: 0.05, w: 1.28, h: 1.18, ry: 0 },
    { x: -0.18, y: 0.56, z: 0.0, w: 0.92, h: 0.96, ry: 0.48 },
    { x: 0.18, y: 0.56, z: 0.0, w: 0.92, h: 0.96, ry: -0.48 },
  ];
  for (let i = 0; i < flameRibbonSpecs.length; i++) {
    const fr = flameRibbonSpecs[i];
    const m = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fr.w, fr.h, 4, 8)), hearthFireShaderMat);
    m.position.set(fr.x, fr.y, fr.z);
    m.rotation.y = fr.ry;
    hearthFireGroup.add(m);
  }

  // 炽热木炭余烬床（8 颗发光炭块 + 柔软底火晕光）
  const emberCoalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2b140a,
    emissive: new THREE.Color(0xff5a18),
    emissiveIntensity: 1.55,
    roughness: 0.88,
  }));
  const coalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.11, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = 0.14 + (i % 3) * 0.14;
    const coal = new THREE.Mesh(coalGeo, emberCoalMat);
    coal.position.set(Math.cos(a) * r, 0.12 + (i % 2) * 0.04, Math.sin(a) * r * 0.55);
    coal.scale.set(1.25, 0.65, 1.0);
    hearthFireGroup.add(coal);
  }

  let hearthCoreSpriteMat = null;
  if (glowDiscTex) {
    hearthCoreSpriteMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffa43c,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const hearthGlow = new THREE.Sprite(hearthCoreSpriteMat);
    hearthGlow.position.set(0, 0.68, 0.18);
    hearthGlow.scale.set(2.3, 1.8, 1);
    hearthFireGroup.add(hearthGlow);
  }

  // R7 壁炉口升腾细碎暖金火星微粒系统（THREE.Points，零每帧 GC）
  const sparkCount = isSoftware ? 46 : 72;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkVel = new Float32Array(sparkCount * 3);
  const sparkLife = new Float32Array(sparkCount);
  const sparkPhase = new Float32Array(sparkCount);
  let sparkSeed = 61903;
  const nextSparkRng = () => {
    sparkSeed = (sparkSeed * 1664525 + 1013904223) >>> 0;
    return sparkSeed / 4294967296;
  };
  function resetSpark(i, randomY) {
    const i3 = i * 3;
    sparkPos[i3] = (nextSparkRng() - 0.5) * 1.15;
    sparkPos[i3 + 1] = randomY ? 0.25 + nextSparkRng() * 2.6 : 0.22 + nextSparkRng() * 0.28;
    sparkPos[i3 + 2] = (nextSparkRng() - 0.5) * 0.42 + 0.12;
    sparkVel[i3] = (nextSparkRng() - 0.5) * 0.22;
    sparkVel[i3 + 1] = 0.55 + nextSparkRng() * 0.85;
    sparkVel[i3 + 2] = 0.08 + nextSparkRng() * 0.18;
    sparkLife[i] = randomY ? nextSparkRng() * 2.2 : 1.6 + nextSparkRng() * 1.4;
    sparkPhase[i] = nextSparkRng() * Math.PI * 2;
  }
  for (let i = 0; i < sparkCount; i++) resetSpark(i, true);

  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  let sparkSoftTex = glowDiscTex || null;
  const scCv = makeSafeCanvas(64, 64);
  if (scCv) {
    const scG = scCv.getContext('2d');
    if (scG) {
      const rg = scG.createRadialGradient(32, 32, 0, 32, 32, 31);
      rg.addColorStop(0.0, 'rgba(255,248,210,1)');
      rg.addColorStop(0.35, 'rgba(255,204,98,0.62)');
      rg.addColorStop(1.0, 'rgba(255,140,40,0)');
      scG.fillStyle = rg;
      scG.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(scCv);
      if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      sparkSoftTex = tracker.tex(t);
    }
  }
  const sparkMat = tracker.mat(new THREE.PointsMaterial({
    map: sparkSoftTex,
    color: 0xffe2a4,
    size: 0.055,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  hearthFireGroup.add(sparkPoints);

  // =========================================================================
  // 2. R5 英雄级招牌物 ①：同系列「锻铁 + 暖金雕花 + 车床垂饰尖」中央双层主吊灯（零新增 PointLight！）
  //    与 chenglan_guild.js 左右吊灯 100% 同风格同系，彻底替换低模灰八面体！
  // =========================================================================
  const grandChandelier = new THREE.Group();
  grandChandelier.name = 'guild_hero_double_tier_chandelier';
  grandChandelier.position.set(-0.15, 5.38, -0.65);
  group.add(grandChandelier);

  // 车床锻铁主轴 + 精雕锻铁/黄铜车床垂饰尖 + 垂吊铁链环直抵屋脊横梁
  const stemPts = [
    new THREE.Vector2(0.002, -0.34),
    new THREE.Vector2(0.060, -0.24),
    new THREE.Vector2(0.036, -0.14),
    new THREE.Vector2(0.135, -0.02),
    new THREE.Vector2(0.110, 0.14),
    new THREE.Vector2(0.062, 0.32),
    new THREE.Vector2(0.108, 0.52),
    new THREE.Vector2(0.066, 0.74),
    new THREE.Vector2(0.044, 1.08),
    new THREE.Vector2(0.002, 1.16),
  ];
  const stemMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stemPts, 16)), mats.forgedIron);
  const crownCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.022, 8, 18)), mats.brass);
  crownCollar.rotation.x = Math.PI * 0.5;
  crownCollar.position.y = 0.04;
  // 精雕车床宝葫芦垂饰尖（彻底替代哑灰八面体！）
  const finialPts = [
    new THREE.Vector2(0.001, -0.44),
    new THREE.Vector2(0.016, -0.36),
    new THREE.Vector2(0.012, -0.31),
    new THREE.Vector2(0.056, -0.22),
    new THREE.Vector2(0.072, -0.14),
    new THREE.Vector2(0.042, -0.06),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.002, 0.02),
  ];
  const centerFinial = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(finialPts, 16)), mats.forgedIron);
  centerFinial.position.y = -0.32;
  const finialRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.012, 6, 16)), mats.brass);
  finialRingTop.rotation.x = Math.PI * 0.5;
  finialRingTop.position.y = -0.32;
  const finialRingMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.073, 0.010, 6, 16)), mats.brass);
  finialRingMid.rotation.x = Math.PI * 0.5;
  finialRingMid.position.y = -0.46;
  const finialTipBead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 8)), mats.brass);
  finialTipBead.position.y = -0.77;
  grandChandelier.add(stemMesh, crownCollar, centerFinial, finialRingTop, finialRingMid, finialTipBead);

  // 铁链环直达屋脊 (y_local = 1.2..8.2 => world y = 6.58..13.58)
  const linkGeo = tracker.geo(new THREE.TorusGeometry(0.062, 0.016, 6, 12));
  const linkCount = 30;
  const linkInst = new THREE.InstancedMesh(linkGeo, mats.forgedIron, linkCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < linkCount; i++) {
    dummy.position.set(0, 1.22 + i * 0.23, 0);
    dummy.rotation.set(0, (i % 2) * (Math.PI * 0.5), 0);
    dummy.scale.set(0.82, 1.35, 0.82);
    dummy.updateMatrix();
    linkInst.setMatrixAt(i, dummy.matrix);
  }
  linkInst.instanceMatrix.needsUpdate = true;
  grandChandelier.add(linkInst);

  // 双层锻铁暖金雕花轮毂 + 黄铜车床垂饰小坠（下层 R=1.24 含 10 支滴蜡白烛，上层 R=0.74 含 6 支滴蜡白烛）
  const saucerGeo = tracker.geo(new THREE.CylinderGeometry(0.088, 0.056, 0.026, 10));
  const candleStickGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.22, 8));
  const waxDripGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.005, 0.09, 6));
  const rivetKnobGeo = tracker.geo(new THREE.SphereGeometry(0.022, 6, 6));
  const smallDropPts = [
    new THREE.Vector2(0.001, -0.075),
    new THREE.Vector2(0.012, -0.055),
    new THREE.Vector2(0.024, -0.024),
    new THREE.Vector2(0.014, 0.018),
    new THREE.Vector2(0.001, 0.032),
  ];
  const brassDropGeo = tracker.geo(new THREE.LatheGeometry(smallDropPts, 10));

  function buildChandelierTier(radius, yPos, candleCount, spokeCount, phaseOffset) {
    const rim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius, 0.048, 10, 32)),
      mats.forgedIron
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = yPos;
    const brassFilletTop = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius + 0.038, 0.014, 6, 32)),
      mats.brass
    );
    brassFilletTop.rotation.x = Math.PI * 0.5;
    brassFilletTop.position.y = yPos + 0.032;
    const brassFilletBot = brassFilletTop.clone();
    brassFilletBot.position.y = yPos - 0.032;
    grandChandelier.add(rim, brassFilletTop, brassFilletBot);

    // 放射辐条、暖金卷纹雕花与斜吊铁索
    const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, radius, 6));
    spokeGeo.rotateZ(Math.PI * 0.5);
    const guyLen = Math.hypot(radius * 0.94, 1.04 - yPos);
    const guyGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, guyLen, 6));
    for (let s = 0; s < spokeCount; s++) {
      const a = (s / spokeCount) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const sp = new THREE.Mesh(spokeGeo, mats.forgedIron);
      sp.position.set(ca * radius * 0.5, yPos, sa * radius * 0.5);
      sp.rotation.y = -a;
      const scrollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.14, yPos + 0.06, sa * 0.14),
        new THREE.Vector3(ca * radius * 0.48, yPos + 0.20, sa * radius * 0.48),
        new THREE.Vector3(ca * radius * 0.86, yPos + 0.04, sa * radius * 0.86),
      ]);
      const scroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 10, 0.012, 6, false)), mats.brass);
      grandChandelier.add(sp, scroll);

      const guy = new THREE.Mesh(guyGeo, mats.forgedIron);
      guy.position.set(ca * radius * 0.47, (yPos + 1.04) * 0.5, sa * radius * 0.47);
      const dx = -ca * radius * 0.94;
      const dy = 1.04 - yPos;
      const dz = -sa * radius * 0.94;
      guy.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(dx, dy, dz).normalize()
      );
      grandChandelier.add(guy);
    }

    // 滴蜡白烛 + 黄铜烛盘 + 柔和跃动暖焰精灵 + 烛盘下方淡冰晶小坠
    for (let c = 0; c < candleCount; c++) {
      const a = (c / candleCount) * Math.PI * 2;
      const cx = Math.cos(a) * radius;
      const cz = Math.sin(a) * radius;

      const saucer = new THREE.Mesh(saucerGeo, mats.brass);
      saucer.position.set(cx, yPos + 0.055, cz);
      const stick = new THREE.Mesh(candleStickGeo, mats.waxIvory);
      const hScale = 0.88 + (c % 3) * 0.12;
      stick.scale.set(1, hScale, 1);
      stick.position.set(cx, yPos + 0.065 + 0.11 * hScale, cz);
      const drip = new THREE.Mesh(waxDripGeo, mats.waxIvory);
      drip.position.set(cx + Math.cos(a) * 0.034, yPos + 0.14, cz + Math.sin(a) * 0.034);
      const rivet = new THREE.Mesh(rivetKnobGeo, mats.brass);
      rivet.position.set(Math.cos(a) * (radius + 0.048), yPos, Math.sin(a) * (radius + 0.048));
      const brassDrop = new THREE.Mesh(brassDropGeo, mats.brass);
      brassDrop.position.set(cx, yPos - 0.075, cz);

      const flame = createSoftCandleFlame(0.90, phaseOffset + c * 0.82);
      flame.position.set(cx, yPos + 0.065 + 0.22 * hScale, cz);
      grandChandelier.add(saucer, stick, drip, rivet, brassDrop, flame);
    }
  }

  buildChandelierTier(1.24, 0.0, 10, 5, 0.5);
  buildChandelierTier(0.74, 0.50, 6, 4, 2.3);

  // 3 处吊灯投射于中央绯红迎宾长毯上的克制柔和暖光池（置于 y = 0.015，renderOrder = 0，绝不冲淡主角脚底双层接地影！）
  const floorWarmPools = [];
  if (glowDiscTex) {
    const poolGeo = tracker.geo(new THREE.CircleGeometry(2.65, 28));
    poolGeo.rotateX(-Math.PI * 0.5);
    const poolCoords = [
      { x: -5.15, z: -0.65, scale: 0.90, baseOp: 0.11, phase: 0.4 },
      { x: -0.15, z: -0.65, scale: 1.05, baseOp: 0.12, phase: 1.7 },
      { x: 4.55, z: -0.65, scale: 0.90, baseOp: 0.11, phase: 3.1 },
    ];
    for (let i = 0; i < poolCoords.length; i++) {
      const pc = poolCoords[i];
      const pMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowDiscTex,
        color: 0xffcf78,
        transparent: true,
        opacity: pc.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const pMesh = new THREE.Mesh(poolGeo, pMat);
      pMesh.position.set(pc.x, 0.015, pc.z);
      pMesh.scale.setScalar(pc.scale);
      pMesh.renderOrder = 0;
      group.add(pMesh);
      floorWarmPools.push({ mat: pMat, baseOp: pc.baseOp, phase: pc.phase });
    }
  }

  // =========================================================================
  // 3. R5 英雄级招牌物 ②：1024×1024 超清急件小黑板委托架 + 悬垂铜铃 + 精工三剑挂剑架 + 荣誉画框
  //    向左平移 0.14m 至 (1.30, 0, -3.74) 并收窄多级倒角花岗岩石座，确保右石座与玛莎柜台净距 >= 0.08m 零挤压！
  // =========================================================================
  const questRackGroup = new THREE.Group();
  questRackGroup.name = 'guild_hero_quest_rack';
  questRackGroup.position.set(1.30, 0, -3.64);
  questRackGroup.rotation.y = -0.05;
  group.add(questRackGroup);

  // 整体柔和底座影 + 左右石座独立紧贴接触 AO
  questRackGroup.add(H.createContactShadowDecal(tracker, {
    w: 2.04,
    d: 0.88,
    opacity: 0.36,
    shape: 'rect',
    y: 0.008,
    color: 0x160e08,
  }));

  // 雕花立柱、青石花岗岩多级倒角石座 + 古铜包角铆钉（彻底废除素模灰方块！）
  const qrPlinthBotGeo = buildBeveledGranitePlinthGeo(0.24, 0.10, 0.44, 0.016);
  const qrPlinthTopGeo = buildBeveledGranitePlinthGeo(0.19, 0.11, 0.36, 0.014);
  const qrCornerFrontGeo = tracker.geo(new THREE.BoxGeometry(0.050, 0.080, 0.014));
  const qrCornerSideGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.080, 0.050));
  const qrRivetGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 6));
  [-0.75, 0.75].forEach((px) => {
    const plinthGrp = new THREE.Group();
    plinthGrp.name = px > 0 ? 'quest_rack_right_plinth' : 'quest_rack_left_plinth';
    plinthGrp.position.set(px, 0, 0);
    const stoneFootBot = new THREE.Mesh(qrPlinthBotGeo, mats.graniteDark);
    stoneFootBot.position.set(0, 0.05, 0);
    const stoneFootTop = new THREE.Mesh(qrPlinthTopGeo, mats.graniteMid);
    stoneFootTop.position.set(0, 0.155, 0);
    const bronzeCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.022, 0.20)), mats.bronze);
    bronzeCap.position.set(0, 0.220, 0);
    plinthGrp.add(stoneFootBot, stoneFootTop, bronzeCap);
    // 下级石座四角古铜包角与铆钉
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const cx = sx * 0.106;
      const cz = sz * 0.206;
      const cf = new THREE.Mesh(qrCornerFrontGeo, mats.bronze);
      cf.position.set(cx - sx * 0.014, 0.052, cz + sz * 0.014);
      const cs = new THREE.Mesh(qrCornerSideGeo, mats.bronze);
      cs.position.set(cx + sx * 0.014, 0.052, cz - sz * 0.014);
      const rv = new THREE.Mesh(qrRivetGeo, mats.brass);
      rv.position.set(cx - sx * 0.014, 0.062, cz + sz * 0.024);
      plinthGrp.add(cf, cs, rv);
    });
    // 单侧石座紧贴地面核心 AO 接触影
    const footAo = H.createContactShadowDecal(tracker, {
      w: 0.38,
      d: 0.60,
      opacity: 0.52,
      shape: 'rect',
      y: 0.010,
      color: 0x100804,
    });
    plinthGrp.add(footAo);

    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.82, 0.14)), mats.darkOak);
    post.position.set(px, 1.56, 0);
    post.castShadow = true;
    const ironCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.10, 0.18)), mats.forgedIron);
    ironCollar.position.set(px, 0.42, 0);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 10, 8)), mats.brass);
    finial.position.set(px, 3.04, 0);
    questRackGroup.add(plinthGrp, post, ironCollar, finial);
  });

  const rackBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 1.72, 0.10)), mats.darkOak);
  rackBack.position.set(0, 1.98, 0);
  rackBack.castShadow = true;
  const rackLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.09, 0.28)), mats.warmOak);
  rackLedge.position.set(0, 1.10, 0.07);
  const rackHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.14, 0.34)), mats.darkOak);
  rackHeader.position.set(0, 2.92, 0.04);
  const rackEave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.07, 0.46)), mats.copper);
  rackEave.position.set(0, 3.06, 0.10);
  rackEave.rotation.x = 0.24;
  questRackGroup.add(rackBack, rackLedge, rackHeader, rackEave);

  // 下方雕花胡桃木三格凹框护裙镶板（移除贴地重复的公会徽印 rackGuildSeal，与大厅护墙/柜台工艺浑然一体！）
  const rackApronGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.72, 0.08));
  if (typeof H.applyVerticalCavityAO === 'function') {
    H.applyVerticalCavityAO(rackApronGeo, {
      shadowColor: 0x20120a,
      bottomBand: 0.22,
      bottomStrength: 0.22,
      topBand: 0.20,
      topStrength: 0.22,
      downwardStrength: 0.16,
    });
  }
  const rackApronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x452b1a,
    map: darkOakMap,
    bumpMap: walnutBump,
    bumpScale: 0.018,
    roughnessMap: walnutRough,
    roughness: 0.70,
    metalness: 0.05,
    vertexColors: true,
  }));
  const rackPanelInsetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2b1a10,
    map: darkOakMap,
    bumpMap: walnutBump,
    bumpScale: 0.018,
    roughnessMap: walnutRough,
    roughness: 0.78,
    metalness: 0.04,
  }));
  const rackApron = new THREE.Mesh(rackApronGeo, rackApronMat);
  rackApron.position.set(0, 0.64, 0);
  rackApron.castShadow = true;
  rackApron.receiveShadow = true;
  const rackApronRailTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.065, 0.115)), mats.warmOak);
  rackApronRailTop.position.set(0, 1.00, 0.012);
  const rackApronRailBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 0.075, 0.125)), mats.warmOak);
  rackApronRailBot.position.set(0, 0.27, 0.012);
  questRackGroup.add(rackApron, rackApronRailTop, rackApronRailBot);

  // 三格对称凹框雕花胡桃木镶板 + 竖向分隔棂条 + 精致古铜饰钉
  const panelCellXs = [-0.44, 0.0, 0.44];
  const cellRecessGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.50, 0.024));
  const cellBossGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.38, 0.028));
  const cellStudGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));
  const cellStileGeo = tracker.geo(new THREE.BoxGeometry(0.052, 0.64, 0.040));
  for (let i = 0; i < panelCellXs.length; i++) {
    const cx = panelCellXs[i];
    const recess = new THREE.Mesh(cellRecessGeo, rackPanelInsetMat);
    recess.position.set(cx, 0.64, 0.040);
    const boss = new THREE.Mesh(cellBossGeo, mats.warmOak);
    boss.position.set(cx, 0.64, 0.050);
    const stud = new THREE.Mesh(cellStudGeo, mats.brass);
    stud.position.set(cx, 0.64, 0.066);
    questRackGroup.add(recess, boss, stud);
  }
  [-0.22, 0.22].forEach((sx) => {
    const stile = new THREE.Mesh(cellStileGeo, mats.darkOak);
    stile.position.set(sx, 0.64, 0.044);
    questRackGroup.add(stile);
  });

  // GPT 二次元动漫风悬赏告示板面（sign_market_board 4:3 精确 1.36×1.02）+ 顶额精雕透明橡木牌（plaque_medieval_town 2:1 1.28×0.64）
  const marketBoardTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('sign_market_board')
    : null;
  if (marketBoardTex) {
    marketBoardTex.wrapS = THREE.ClampToEdgeWrapping;
    marketBoardTex.wrapT = THREE.ClampToEdgeWrapping;
    marketBoardTex.repeat.set(1, 1);
    marketBoardTex.offset.set(0, 0);
    marketBoardTex.anisotropy = Math.max(marketBoardTex.anisotropy || 1, 8);
  }
  const questRackFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.36, 1.02)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: marketBoardTex || createQuestRackBoardTex(THREE, tracker),
      normalMap: (marketBoardTex && marketBoardTex.userData && marketBoardTex.userData.normalMap) || null,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: (marketBoardTex && marketBoardTex.userData && marketBoardTex.userData.roughnessMap) || null,
      roughness: 0.62,
      metalness: 0.05,
    }))
  );
  questRackFace.position.set(0, 1.66, 0.058);
  questRackGroup.add(questRackFace);

  const rackPlaqueTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('plaque_medieval_town')
    : null;
  if (rackPlaqueTex) {
    rackPlaqueTex.wrapS = THREE.ClampToEdgeWrapping;
    rackPlaqueTex.wrapT = THREE.ClampToEdgeWrapping;
    rackPlaqueTex.repeat.set(1, 1);
    rackPlaqueTex.offset.set(0, 0);
    rackPlaqueTex.anisotropy = Math.max(rackPlaqueTex.anisotropy || 1, 8);
    const rackPlaqueMesh = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(1.28, 0.64)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: rackPlaqueTex,
        normalMap: (rackPlaqueTex.userData && rackPlaqueTex.userData.normalMap) || null,
        normalScale: new THREE.Vector2(0.36, 0.36),
        roughness: 0.44,
        metalness: 0.14,
        transparent: true,
        alphaTest: 0.14,
      }))
    );
    rackPlaqueMesh.position.set(0, 2.50, 0.064);
    questRackGroup.add(rackPlaqueMesh);

    const rc = makeSafeCanvas(1024, 512);
    if (rc) {
      const rctx = rc.getContext && rc.getContext('2d');
      if (rctx) {
        rctx.clearRect(0, 0, 1024, 512);
        rctx.textAlign = 'center';
        rctx.textBaseline = 'middle';
        rctx.font = '700 62px "Noto Serif SC", "Microsoft YaHei", Georgia, serif';
        rctx.fillStyle = 'rgba(10, 5, 2, 0.88)';
        rctx.fillText('澄岚急件 · 散工榜', 515, 277, 680);
        rctx.fillStyle = '#fef3c7';
        rctx.fillText('澄岚急件 · 散工榜', 512, 274, 680);
      }
      const rackTitleTex = tracker.tex(new THREE.CanvasTexture(rc));
      rackTitleTex.wrapS = THREE.ClampToEdgeWrapping;
      rackTitleTex.wrapT = THREE.ClampToEdgeWrapping;
      if ('SRGBColorSpace' in THREE) rackTitleTex.colorSpace = THREE.SRGBColorSpace;
      rackTitleTex.anisotropy = 8;
      rackTitleTex.needsUpdate = true;
      const rackTitleMesh = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(1.28, 0.64)),
        tracker.mat(new THREE.MeshBasicMaterial({
          map: rackTitleTex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }))
      );
      rackTitleMesh.position.set(0, 2.50, 0.076);
      rackTitleMesh.renderOrder = 2;
      questRackGroup.add(rackTitleMesh);
    }
  }

  // 右上角悬垂锻铁钩与接单小铜铃（[E] 交互时轻晃鸣响）
  const rackHook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.04, 0.04)), mats.forgedIron);
  rackHook.position.set(0.96, 2.72, 0.06);
  const rackBellPivot = new THREE.Group();
  rackBellPivot.position.set(1.08, 2.70, 0.06);
  const smallBellPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.035, -0.02),
    new THREE.Vector2(0.052, -0.09),
    new THREE.Vector2(0.088, -0.17),
    new THREE.Vector2(0.098, -0.19),
    new THREE.Vector2(0.078, -0.19),
  ];
  const smallBell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(smallBellPts, 14)), mats.brass);
  const smallClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 8)), mats.copper);
  smallClapper.position.y = -0.20;
  rackBellPivot.add(smallBell, smallClapper);
  questRackGroup.add(rackHook, rackBellPivot);

  // 委托架互动暖金脉冲光晕
  const questAuraMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex || null,
    color: 0xffd98a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const questAura = new THREE.Sprite(questAuraMat);
  questAura.position.set(0, 1.98, 0.25);
  questAura.scale.set(2.1, 2.1, 1);
  questRackGroup.add(questAura);

  // 精工挂剑架迁往东侧北林出击整备带 (10.62, 0, -3.86)：3 把配色与工艺迥异的长剑+差异化剑鞘，彻底破除复制粘贴！
  const swordRack = new THREE.Group();
  swordRack.position.set(10.62, 0, -3.86);
  swordRack.rotation.y = -0.22;
  swordRack.add(H.createContactShadowDecal(tracker, { w: 1.18, d: 0.68, opacity: 0.44, shape: 'rect', y: 0.009 }));
  [-0.42, 0.42].forEach((sx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 1.22, 0.26)), mats.darkOak);
    leg.position.set(sx, 0.61, 0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.08, 0.44)), mats.forgedIron);
    foot.position.set(sx, 0.04, 0);
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), mats.brass);
    cap.position.set(sx, 1.24, 0);
    swordRack.add(leg, foot, cap);
  });
  const srBarTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.065, 0.085)), mats.warmOak);
  srBarTop.position.set(0, 0.98, 0);
  const srBarBot = srBarTop.clone();
  srBarBot.position.y = 0.28;
  swordRack.add(srBarTop, srBarBot);

  // 渐细双刃倒角长剑几何（带剑尖与血槽）
  const longBladeShape = new THREE.Shape();
  longBladeShape.moveTo(-0.032, 0.0);
  longBladeShape.lineTo(0.032, 0.0);
  longBladeShape.lineTo(0.022, 0.86);
  longBladeShape.lineTo(0.0, 1.04);
  longBladeShape.lineTo(-0.022, 0.86);
  longBladeShape.closePath();
  const longBladeGeo = tracker.geo(new THREE.ExtrudeGeometry(longBladeShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));
  longBladeGeo.translate(0, -1.04, -0.005);

  // 3 把不同阵营与工艺配色的长剑（游侠棕革+古铜 / 王都皇家蓝丝+鎏金 / 绯红佣兵+乌钢红铜）+ 各自剑鞘差异化
  const swordVariants = [
    {
      swx: -0.24, rotZ: 0.05, scaleY: 0.96,
      gripMat: mats.leather, guardMat: mats.bronze, pommelMat: mats.bronze,
      sheathMat: mats.leatherForest, sheathTrimMat: mats.bronze, scX: -0.34, scRotZ: 0.14,
    },
    {
      swx: 0.00, rotZ: -0.02, scaleY: 1.04,
      gripMat: mats.leatherBlue, guardMat: mats.brass, pommelMat: mats.brass,
      sheathMat: mats.leatherBlue, sheathTrimMat: mats.brass, scX: 0.04, scRotZ: -0.05,
    },
    {
      swx: 0.24, rotZ: -0.06, scaleY: 0.98,
      gripMat: mats.leatherCrimson, guardMat: mats.forgedIron, pommelMat: mats.copper,
      sheathMat: mats.leatherCrimson, sheathTrimMat: mats.copper, scX: 0.36, scRotZ: -0.15,
    },
  ];
  swordVariants.forEach((sv, idx) => {
    const sw = new THREE.Group();
    sw.position.set(sv.swx, 1.02 + (idx === 1 ? 0.04 : 0), 0.08);
    sw.rotation.x = -0.14;
    sw.rotation.z = sv.rotZ;
    const blade = new THREE.Mesh(longBladeGeo, mats.steel);
    blade.scale.y = sv.scaleY;
    const fuller = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.68 * sv.scaleY, 0.022)), mats.forgedIron);
    fuller.position.y = -0.44 * sv.scaleY;
    const guardArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.016, 6, 14, Math.PI * 0.72)), sv.guardMat);
    guardArc.position.y = 0.10;
    guardArc.rotation.z = -Math.PI * 0.86;
    const guardCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.042, 0.036)), sv.guardMat);
    guardCollar.position.y = 0.0;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.021, 0.24, 10)), sv.gripMat);
    grip.position.y = 0.14;
    const gripRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.021, 0.0045, 5, 10)), sv.pommelMat);
    gripRing.rotation.x = Math.PI * 0.5;
    gripRing.position.y = 0.14;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.038, 0)), sv.pommelMat);
    pommel.scale.set(1.0, 1.15, 0.72);
    pommel.position.y = 0.285;
    sw.add(blade, fuller, guardArc, guardCollar, grip, gripRing, pommel);
    swordRack.add(sw);

    // 配套差异化配色剑鞘（左墨绿铜鞘 / 中深蓝金鞘靠后 / 右绯红铜箍鞘）
    const scabbard = new THREE.Group();
    scabbard.position.set(sv.scX, 0.50, idx === 1 ? -0.09 : 0.11);
    scabbard.rotation.set(idx === 1 ? 0.12 : -0.16, 0, sv.scRotZ);
    const scBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.86, 0.026)), sv.sheathMat);
    const scLocket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.064, 0.08, 0.032)), sv.sheathTrimMat);
    scLocket.position.y = 0.40;
    const scMidBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.062, 0.045, 0.030)), sv.sheathTrimMat);
    scMidBand.position.y = 0.06;
    const scChape = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.12, 4)), sv.sheathTrimMat);
    scChape.rotation.z = Math.PI;
    scChape.position.y = -0.48;
    scabbard.add(scBody, scLocket, scMidBand, scChape);
    swordRack.add(scabbard);
  });
  group.add(swordRack);

  // 2 幅巴洛克描金框公会荣誉画作/北境山林舆图（急件板上方画框精准上移 0.12m 至 y = 3.80，留出充裕墙面呼吸感！）
  const ornatePaintings = [];
  const wallFrameSpecs = [
    { x: -14.2, y: 3.64, z: -5.80, w: 1.28, h: 1.04, subject: 'alpine', seed: 11 },
    { x: 1.72, y: 3.80, z: -5.80, w: 1.28, h: 1.04, subject: 'estate', seed: 19 },
  ];
  for (let i = 0; i < wallFrameSpecs.length; i++) {
    const wf = wallFrameSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.10,
      subject: wf.subject,
      seed: wf.seed,
      frameColor: 0xd8ad56,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(wf.x, wf.y, wf.z);
    group.add(p);
    ornatePaintings.push(p);
  }

  // =========================================================================
  // 4. R5 英雄级招牌物 ③：酒杯账本橡木圆桌组（(1.85, 0, 2.75)，hero/props 近景黄金焦位！）
  //    圆桌四岔脚 & 矮凳脚贴地核心接触 AO + 锤打陶釉酒壶与厚沿灰蓝釉马克杯 + 零互插烫金皮纹古籍书堆与手写账本
  // =========================================================================
  const heroTableGroup = new THREE.Group();
  heroTableGroup.name = 'guild_hero_ledger_round_table';
  heroTableGroup.position.set(1.85, 0, 2.75);
  group.add(heroTableGroup);

  heroTableGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.68,
    d: 1.68,
    opacity: 0.42,
    y: 0.008,
    color: 0x160e08,
  }));
  // 中央底盘核心深暗接触 AO
  heroTableGroup.add(H.createContactShadowDecal(tracker, {
    w: 0.62,
    d: 0.62,
    opacity: 0.54,
    y: 0.010,
    color: 0x0f0804,
  }));

  // 车床旋削粗橡木桌腿 + 四岔脚撑 + 黄铜踏脚环 + 厚橡木包铁圆桌面 (top y = 0.785)
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.20, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.082, 0.28),
    new THREE.Vector2(0.125, 0.42),
    new THREE.Vector2(0.088, 0.58),
    new THREE.Vector2(0.18, 0.72),
    new THREE.Vector2(0.002, 0.74),
  ];
  const pedMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 18)), mats.darkOak);
  pedMesh.castShadow = true;
  heroTableGroup.add(pedMesh);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.07, 0.09)), mats.darkOak);
    foot.position.set(Math.cos(a) * 0.21, 0.036, Math.sin(a) * 0.21);
    foot.rotation.y = -a;
    // 每条四岔木脚紧贴地面的狭长接触 AO
    const footShadow = H.createContactShadowDecal(tracker, {
      w: 0.48,
      d: 0.22,
      opacity: 0.48,
      shape: 'rect',
      y: 0.010,
      color: 0x100804,
    });
    footShadow.position.set(Math.cos(a) * 0.22, 0.010, Math.sin(a) * 0.22);
    footShadow.rotation.y = -a;
    heroTableGroup.add(foot, footShadow);
  }
  const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.014, 8, 22)), mats.brass);
  footRing.rotation.x = Math.PI * 0.5;
  footRing.position.y = 0.18;
  // 中央木柱黄铜束箍环 + 4 根水平放射拉杆 + 4 根四岔脚斜撑托杆精准铆接（100% 消灭悬浮呼啦圈！）
  const pedCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.104, 0.013, 6, 18)), mats.brass);
  pedCollar.rotation.x = Math.PI * 0.5;
  pedCollar.position.y = 0.18;
  const spokeRadGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.19, 8));
  spokeRadGeo.rotateZ(Math.PI * 0.5);
  const diagLen = Math.hypot(0.055, 0.114);
  const diagBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.012, diagLen, 8));
  const rivetJointGeo = tracker.geo(new THREE.SphereGeometry(0.019, 8, 6));
  const footAnchorGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.016, 8));
  const upVec = new THREE.Vector3(0, 1, 0);
  const braceDir = new THREE.Vector3();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const radSpoke = new THREE.Mesh(spokeRadGeo, mats.brass);
    radSpoke.position.set(ca * 0.185, 0.18, sa * 0.185);
    radSpoke.rotation.y = -a;
    const joint = new THREE.Mesh(rivetJointGeo, mats.brass);
    joint.position.set(ca * 0.28, 0.18, sa * 0.28);
    const dBrace = new THREE.Mesh(diagBraceGeo, mats.forgedIron);
    dBrace.position.set(ca * 0.308, 0.123, sa * 0.308);
    braceDir.set(-ca * 0.055, 0.114, -sa * 0.055).normalize();
    dBrace.quaternion.setFromUnitVectors(upVec, braceDir);
    const anchor = new THREE.Mesh(footAnchorGeo, mats.forgedIron);
    anchor.position.set(ca * 0.335, 0.072, sa * 0.335);
    heroTableGroup.add(radSpoke, joint, dBrace, anchor);
  }

  const tabletop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.60, 0.58, 0.065, 28)), mats.warmOak);
  tabletop.position.y = 0.752;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  const tableRimIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.602, 0.015, 8, 32)), mats.forgedIron);
  tableRimIron.rotation.x = Math.PI * 0.5;
  tableRimIron.position.y = 0.756;
  heroTableGroup.add(footRing, pedCollar, tabletop, tableRimIron);

  const tableSurfaceY = 0.785;

  // 两侧车床木腿圆凳（榫卯木横档 + 每条凳脚独立点状核心接触 AO + 踏脚铁环）
  const stoolLegGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.45, 8));
  const stoolSeatGeo = tracker.geo(new THREE.CylinderGeometry(0.215, 0.195, 0.052, 18));
  const stoolRungGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.295, 8));
  const stoolRingGeo = tracker.geo(new THREE.TorusGeometry(0.142, 0.009, 6, 18));
  stoolRingGeo.rotateX(Math.PI * 0.5);

  function buildOakStool(lx, lz) {
    const sg = new THREE.Group();
    sg.position.set(lx, 0, lz);
    sg.add(H.createContactShadowDecal(tracker, { w: 0.64, d: 0.64, opacity: 0.36, y: 0.008, color: 0x160e08 }));
    const legAngs = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    for (let i = 0; i < 4; i++) {
      const a = legAngs[i];
      const leg = new THREE.Mesh(stoolLegGeo, mats.darkOak);
      leg.position.set(Math.cos(a) * 0.135, 0.222, Math.sin(a) * 0.135);
      leg.rotation.z = Math.cos(a) * 0.095;
      leg.rotation.x = -Math.sin(a) * 0.095;
      // 凳脚触地点独立紧实 AO 影
      const legAo = H.createContactShadowDecal(tracker, {
        w: 0.17,
        d: 0.17,
        opacity: 0.52,
        shape: 'oval',
        y: 0.010,
        color: 0x0f0804,
      });
      legAo.position.set(Math.cos(a) * 0.156, 0.010, Math.sin(a) * 0.156);
      sg.add(leg, legAo);
    }
    // 4 根精准榫接木横档（南北低档 y=0.145，东西高档 y=0.205，严密穿接相邻两腿！）
    [-0.102, 0.102].forEach((oz) => {
      const rungX = new THREE.Mesh(stoolRungGeo, mats.warmOak);
      rungX.rotation.z = Math.PI * 0.5;
      rungX.scale.y = 0.76;
      rungX.position.set(0, 0.145, oz);
      sg.add(rungX);
    });
    [-0.098, 0.098].forEach((ox) => {
      const rungZ = new THREE.Mesh(stoolRungGeo, mats.warmOak);
      rungZ.rotation.x = Math.PI * 0.5;
      rungZ.scale.y = 0.74;
      rungZ.position.set(ox, 0.205, 0);
      sg.add(rungZ);
    });
    const seat = new THREE.Mesh(stoolSeatGeo, mats.warmOak);
    seat.position.y = 0.456;
    seat.castShadow = true;
    const seatTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.206, 0.008, 6, 20)), mats.darkOak);
    seatTrim.rotation.x = Math.PI * 0.5;
    seatTrim.position.y = 0.434;
    const rung = new THREE.Mesh(stoolRingGeo, mats.forgedIron);
    rung.position.y = 0.175;
    sg.add(seat, seatTrim, rung);
    return sg;
  }
  heroTableGroup.add(buildOakStool(-0.80, -0.02), buildOakStool(0.80, 0.04));

  // 3A 精雕灰蓝窑变陶釉/锤打老锡马克杯（加厚圆润杯沿 + 收束圈足 + 双环浮雕 + 立体卷耳提手 + 拇指托，彻底告别光滑塑料低模！）
  const tankardPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.062, 0.010),
    new THREE.Vector2(0.056, 0.024),
    new THREE.Vector2(0.060, 0.072),
    new THREE.Vector2(0.058, 0.132),
    new THREE.Vector2(0.054, 0.162),
    new THREE.Vector2(0.061, 0.173), // 加厚翻边杯沿外廓
    new THREE.Vector2(0.055, 0.180), // 厚边圆润杯口顶
    new THREE.Vector2(0.046, 0.176), // 厚边杯口内沿
    new THREE.Vector2(0.046, 0.026),
    new THREE.Vector2(0.002, 0.024),
  ];
  const tankardGeo = tracker.geo(new THREE.LatheGeometry(tankardPts, 24));
  const mugHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.054, 0.148, 0),
    new THREE.Vector3(0.092, 0.150, 0),
    new THREE.Vector3(0.104, 0.106, 0),
    new THREE.Vector3(0.092, 0.056, 0),
    new THREE.Vector3(0.056, 0.040, 0),
  ]);
  const tankardHandleGeo = tracker.geo(new THREE.TubeGeometry(mugHandleCurve, 16, 0.0095, 8, false));

  function buildPewterTankard(x, z, ry, fullFoam) {
    const mg = new THREE.Group();
    mg.position.set(x, tableSurfaceY, z);
    mg.rotation.y = ry;
    const body = new THREE.Mesh(tankardGeo, mats.glazeMug);
    const lipTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.0555, 0.0042, 8, 22)), mats.bronze);
    lipTrim.rotation.x = Math.PI * 0.5;
    lipTrim.position.y = 0.176;
    const bandLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.0595, 0.0046, 6, 20)), mats.bronze);
    bandLow.rotation.x = Math.PI * 0.5;
    bandLow.position.y = 0.048;
    const bandHi = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.0585, 0.0046, 6, 20)), mats.bronze);
    bandHi.rotation.x = Math.PI * 0.5;
    bandHi.position.y = 0.132;
    const handle = new THREE.Mesh(tankardHandleGeo, mats.glazeMug);
    // 拇指按压黄铜托片与底部铆接扣
    const thumbRest = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.012, 8, 6)), mats.brass);
    thumbRest.scale.set(1.2, 0.55, 0.9);
    thumbRest.position.set(0.082, 0.156, 0);
    const aleH = fullFoam ? 0.146 : 0.094;
    const ale = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, aleH, 16)), mats.aleAmber);
    ale.position.y = 0.025 + aleH * 0.5;
    mg.add(body, lipTrim, bandLow, bandHi, handle, thumbRest, ale);
    if (fullFoam) {
      [
        [0, 0.176, 0, 0.042],
        [0.018, 0.181, 0.014, 0.025],
        [-0.018, 0.180, -0.012, 0.024],
        [0.012, 0.179, -0.018, 0.020],
      ].forEach(([fx, fy, fz, fr]) => {
        const pf = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(fr, 10, 8)), mats.aleFoam);
        pf.scale.set(1.0, 0.54, 1.0);
        pf.position.set(fx, fy, fz);
        mg.add(pf);
      });
    }
    mg.add(H.createContactShadowDecal(tracker, { w: 0.17, d: 0.17, opacity: 0.36, y: 0.003, color: 0x160e08 }));
    return mg;
  }
  heroTableGroup.add(
    buildPewterTankard(-0.31, 0.31, 0.42, false),
    buildPewterTankard(-0.12, 0.40, -0.35, true)
  );

  // 3A 精雕锤打古铜/棕陶釉大酒壶（收腰圈足 + 锤纹鼓腹 + 雕花倾倒壶嘴 + S 形锻铜卷耳提手 + 微掀带钮壶盖！）
  const pitcherPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.074, 0.014),
    new THREE.Vector2(0.062, 0.032),
    new THREE.Vector2(0.094, 0.096),
    new THREE.Vector2(0.090, 0.156),
    new THREE.Vector2(0.068, 0.214),
    new THREE.Vector2(0.054, 0.244),
    new THREE.Vector2(0.066, 0.278),
    new THREE.Vector2(0.070, 0.288), // 厚边卷口外沿
    new THREE.Vector2(0.056, 0.290),
    new THREE.Vector2(0.048, 0.242),
  ];
  const pitcher = new THREE.Group();
  pitcher.name = 'hero_table_artisan_pitcher';
  pitcher.position.set(-0.41, tableSurfaceY, 0.09);
  pitcher.rotation.y = 2.45;
  const pBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pitcherPts, 24)), mats.hammeredPitcher);
  const pHoopBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.0055, 6, 22)), mats.bronze);
  pHoopBot.rotation.x = Math.PI * 0.5;
  pHoopBot.position.y = 0.022;
  const pHoopMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.094, 0.0062, 6, 24)), mats.brass);
  pHoopMid.rotation.x = Math.PI * 0.5;
  pHoopMid.position.y = 0.104;
  const pHoopNeck = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.0055, 6, 20)), mats.brass);
  pHoopNeck.rotation.x = Math.PI * 0.5;
  pHoopNeck.position.y = 0.242;
  const pRimLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.0052, 8, 22)), mats.brass);
  pRimLip.rotation.x = Math.PI * 0.5;
  pRimLip.position.y = 0.286;
  // 雕花外伸倾倒壶嘴（-X 方向优雅探出，带收尖口缘）
  const pSpoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.052, 0.248, 0),
    new THREE.Vector3(-0.078, 0.272, 0),
    new THREE.Vector3(-0.096, 0.292, 0),
  ]);
  const pSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(pSpoutCurve, 10, 0.015, 8, false)), mats.hammeredPitcher);
  pSpout.scale.set(1.0, 0.85, 0.65);
  const pSpoutRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.013, 0.0032, 6, 12)), mats.brass);
  pSpoutRim.position.set(-0.096, 0.292, 0);
  pSpoutRim.rotation.y = Math.PI * 0.5;
  // S 形锻铜卷耳提手 + 上下铆钉贴片
  const pHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.056, 0.258, 0),
    new THREE.Vector3(0.118, 0.264, 0),
    new THREE.Vector3(0.136, 0.194, 0),
    new THREE.Vector3(0.118, 0.118, 0),
    new THREE.Vector3(0.090, 0.096, 0),
  ]);
  const pHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(pHandleCurve, 18, 0.010, 8, false)), mats.bronze);
  const pHandleMountTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 8, 6)), mats.brass);
  pHandleMountTop.position.set(0.062, 0.258, 0);
  const pHandleMountBot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 8, 6)), mats.brass);
  pHandleMountBot.position.set(0.090, 0.096, 0);
  // 拱形微掀黄铜壶盖与提钮
  const pLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.056, 0.020, 16)), mats.bronze);
  pLid.position.set(0.008, 0.296, 0);
  pLid.rotation.z = -0.10;
  const pLidKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 10, 8)), mats.brass);
  pLidKnob.position.set(0.010, 0.314, 0);
  pitcher.add(
    pBody, pHoopBot, pHoopMid, pHoopNeck, pRimLip,
    pSpout, pSpoutRim, pHandle, pHandleMountTop, pHandleMountBot, pLid, pLidKnob,
    H.createContactShadowDecal(tracker, { w: 0.22, d: 0.22, opacity: 0.38, y: 0.003, color: 0x160e08 })
  );
  heroTableGroup.add(pitcher);

  // 3A 精雕零互插古籍书堆（4 本烫金皮纹+立体书脊棱线+泛黄书页纹理，彻底消除原 leaning 畸形穿插书脊与纯色塑料块！）
  const bookstackGroup = new THREE.Group();
  bookstackGroup.name = 'hero_table_bookstack';
  bookstackGroup.position.set(-0.19, tableSurfaceY, -0.23);
  bookstackGroup.rotation.y = 0.12;

  const bookDefs = [
    { w: 0.196, h: 0.044, d: 0.264, rotY: 0.05,  ox: 0.000, oz: 0.000, c0: '#213e72', c1: '#122447', ribs: 5 }, // 皇家蓝烫金精装册
    { w: 0.176, h: 0.038, d: 0.238, rotY: -0.09, ox: 0.004, oz: 0.002, c0: '#6e212a', c1: '#421218', ribs: 4 }, // 深绯红烫金精装册
    { w: 0.156, h: 0.034, d: 0.212, rotY: 0.11,  ox: -0.003, oz: -0.002, c0: '#234c38', c1: '#142d21', ribs: 4 }, // 松墨绿鎏金花纹册
    { w: 0.136, h: 0.028, d: 0.184, rotY: -0.06, ox: 0.002, oz: 0.002, c0: '#6c4728', c1: '#3f2714', ribs: 3 }, // 古铜褐手抄日记册
  ];

  let stackCurY = 0;
  for (let bi = 0; bi < bookDefs.length; bi++) {
    const bd = bookDefs[bi];
    const bGrp = new THREE.Group();
    bGrp.name = `hero_book_${bi}`;
    bGrp.position.set(bd.ox, stackCurY, bd.oz);
    bGrp.rotation.y = bd.rotY;

    const coverTex = createGildedLeatherCoverTex(bd.c0, bd.c1, bi);
    const coverMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: coverTex,
      bumpMap: walnutBump,
      bumpScale: 0.006,
      roughness: 0.56,
      metalness: 0.08,
    }));
    const spineMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: bd.c0,
      bumpMap: walnutBump,
      bumpScale: 0.007,
      roughness: 0.54,
      metalness: 0.08,
    }));

    const boardT = 0.0055;
    const innerH = bd.h - boardT * 2;
    const boardGeo = tracker.geo(new THREE.BoxGeometry(bd.w, boardT, bd.d));
    const botBoard = new THREE.Mesh(boardGeo, coverMat);
    botBoard.position.y = boardT * 0.5;
    const topBoard = new THREE.Mesh(boardGeo, coverMat);
    topBoard.position.y = bd.h - boardT * 0.5;
    // 精细泛黄书页切口块（严格内缩于上下封面内，无 Z-fighting）
    const pageBlock = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(bd.w - 0.014, innerH, bd.d - 0.016)),
      mats.pageEdge
    );
    pageBlock.position.set(0.004, bd.h * 0.5, 0);
    // 圆弧皮革书脊（严格收于 [0, bd.h] 内，半径 = bd.h * 0.49，绝不侵入上下相邻书籍！）
    const spineR = bd.h * 0.49;
    const spineGeo = tracker.geo(new THREE.CylinderGeometry(spineR, spineR, bd.d, 12, 1, false, 0, Math.PI));
    spineGeo.rotateX(Math.PI * 0.5);
    spineGeo.rotateZ(Math.PI * 0.5);
    const spineMesh = new THREE.Mesh(spineGeo, spineMat);
    spineMesh.position.set(-bd.w * 0.5, bd.h * 0.5, 0);
    bGrp.add(botBoard, topBoard, pageBlock, spineMesh);

    // 立体凸起皮革书脊棱线（精确收于半圆脊弧内侧，半径+管径 < bd.h * 0.5，零穿插！）
    const ribTube = 0.0022;
    const ribR = Math.max(0.006, bd.h * 0.5 - ribTube - 0.0005);
    for (let r = 0; r < bd.ribs; r++) {
      const rz = -bd.d * 0.36 + (r / Math.max(1, bd.ribs - 1)) * (bd.d * 0.72);
      const rib = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(ribR, ribTube, 6, 12, Math.PI)),
        mats.brass
      );
      rib.rotation.z = Math.PI * 0.5;
      rib.position.set(-bd.w * 0.5 - 0.001, bd.h * 0.5, rz);
      bGrp.add(rib);
    }
    // 封面外角古铜护角扣（严格齐平封面顶面，不越界！）
    [-1, 1].forEach((cz) => {
      const corner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, boardT, 0.018)), mats.bronze);
      corner.position.set(bd.w * 0.5 - 0.0085, bd.h - boardT * 0.5, cz * (bd.d * 0.5 - 0.0085));
      bGrp.add(corner);
    });

    bookstackGroup.add(bGrp);
    stackCurY += bd.h + 0.0004; // 数学精确逐层叠放（0.4mm 接触微隙），绝对零互插、零悬空！
  }
  bookstackGroup.add(H.createContactShadowDecal(tracker, { w: 0.31, d: 0.35, opacity: 0.38, y: 0.003, color: 0x160e08 }));
  heroTableGroup.add(bookstackGroup);

  // 旁侧摊开的公会出纳账本（与书堆留出 >= 0.06m 清晰桌面间距，微弧双页 + 手写账目 + 铜丝绸书签）
  const openLedgerGroup = new THREE.Group();
  openLedgerGroup.name = 'hero_table_open_ledger';
  openLedgerGroup.position.set(0.18, tableSurfaceY, -0.21);
  openLedgerGroup.rotation.y = -0.20;
  const openCoverMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.68, metalness: 0.06 }));
  const olw = 0.122, old = 0.180;
  [-1, 1].forEach((sd) => {
    const ob = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(olw, 0.008, old)), openCoverMat);
    ob.position.set(sd * (olw * 0.5 + 0.002), 0.008, 0);
    ob.rotation.z = -sd * 0.05;
    const obPages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(olw * 0.92, 0.014, old * 0.92)), mats.pageEdge);
    obPages.position.set(sd * (olw * 0.48), 0.015, 0);
    openLedgerGroup.add(ob, obPages);
  });
  const spreadGeo = tracker.geo(new THREE.PlaneGeometry(olw * 1.92, old * 0.92, 20, 4));
  spreadGeo.rotateX(-Math.PI * 0.5);
  const spAttr = spreadGeo.attributes.position;
  for (let i = 0; i < spAttr.count; i++) {
    const sx = spAttr.getX(i);
    const halfT = Math.abs(sx) / (olw * 0.96);
    spAttr.setY(i, 0.018 + Math.sin(halfT * Math.PI) * 0.016 + halfT * 0.004);
  }
  spAttr.needsUpdate = true;
  spreadGeo.computeVertexNormals();
  const spreadMesh = new THREE.Mesh(
    spreadGeo,
    tracker.mat(new THREE.MeshStandardMaterial({ map: openLedgerSpreadTex, roughness: 0.84, side: THREE.DoubleSide }))
  );
  const ledgerBookmark = new THREE.Group();
  const bmStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.002, 0.16)), mats.copper);
  bmStrip.position.set(0.032, 0.036, 0.035);
  bmStrip.rotation.y = 0.22;
  const bmRibbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.018, 0.02),
    new THREE.Vector3(0.012, 0.022, old * 0.48),
    new THREE.Vector3(0.030, 0.007, old * 0.62),
    new THREE.Vector3(0.052, 0.004, old * 0.72),
  ]);
  const bmRibbon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bmRibbonCurve, 10, 0.0034, 6, false)), mats.leatherCrimson);
  ledgerBookmark.add(bmStrip, bmRibbon);
  openLedgerGroup.add(
    spreadMesh,
    ledgerBookmark,
    H.createContactShadowDecal(tracker, { w: 0.36, d: 0.26, opacity: 0.34, y: 0.003, color: 0x160e08 })
  );
  heroTableGroup.add(openLedgerGroup);
  const guildLedger = {
    update(elapsed = 0) {
      ledgerBookmark.rotation.y = Math.sin(elapsed * 1.2) * 0.016;
    },
  };

  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.034, 0.062, 10)), mats.forgedIron);
  inkBottle.position.set(0.37, tableSurfaceY + 0.031, -0.17);
  const inkLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.005, 6, 12)), mats.brass);
  inkLip.rotation.x = Math.PI * 0.5;
  inkLip.position.set(0.37, tableSurfaceY + 0.062, -0.17);
  // 精工弯杆曲面羽片鹅毛笔（彻底告别倒插白萝卜圆锥！）
  const heroQuillGroup = new THREE.Group();
  heroQuillGroup.position.set(0.372, tableSurfaceY + 0.046, -0.17);
  heroQuillGroup.rotation.set(0.10, 0.35, -0.34);
  const qCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.006, 0.08, 0.005),
    new THREE.Vector3(0.022, 0.17, 0.012),
    new THREE.Vector3(0.048, 0.25, 0.018),
  ]);
  const qShaft = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(qCurve, 12, 0.0042, 6, false)), mats.waxIvory);
  const qNib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.0015, 0.032, 6)), mats.brass);
  qNib.position.y = 0.014;
  const vaneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4ecdc,
    roughness: 0.76,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const vaneShapeL = new THREE.Shape();
  vaneShapeL.moveTo(0, 0.075);
  vaneShapeL.quadraticCurveTo(-0.026, 0.125, -0.020, 0.168);
  vaneShapeL.lineTo(-0.009, 0.175);
  vaneShapeL.lineTo(-0.024, 0.188);
  vaneShapeL.quadraticCurveTo(-0.022, 0.228, 0.002, 0.258);
  vaneShapeL.lineTo(0, 0.075);
  const vaneShapeR = new THREE.Shape();
  vaneShapeR.moveTo(0, 0.085);
  vaneShapeR.quadraticCurveTo(0.038, 0.135, 0.032, 0.192);
  vaneShapeR.lineTo(0.014, 0.198);
  vaneShapeR.lineTo(0.028, 0.212);
  vaneShapeR.quadraticCurveTo(0.020, 0.242, 0.002, 0.258);
  vaneShapeR.lineTo(0, 0.085);
  const vaneGeoL = tracker.geo(new THREE.ShapeGeometry(vaneShapeL, 8));
  const vaneGeoR = tracker.geo(new THREE.ShapeGeometry(vaneShapeR, 8));
  const vanePivot = new THREE.Group();
  vanePivot.position.set(0.008, 0.002, 0.004);
  vanePivot.rotation.z = -0.14;
  const vaneL = new THREE.Mesh(vaneGeoL, vaneMat);
  vaneL.rotation.y = 0.28;
  const vaneR = new THREE.Mesh(vaneGeoR, vaneMat);
  vaneR.rotation.y = -0.26;
  vanePivot.add(vaneL, vaneR);
  heroQuillGroup.add(qShaft, qNib, vanePivot);
  heroTableGroup.add(inkBottle, inkLip, heroQuillGroup);

  // 玛莎待客热茶点心盘（H.createTeaServiceSet，暖瓷琥珀金配色，适度收尺绝不与账本/马克杯碰边！）
  const marthaTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.48,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xfbf6ec,
    goldColor: 0xd8ad56,
    accentBlue: 0x1b4798,
  });
  marthaTeaSet.position.set(0.22, tableSurfaceY, 0.18);
  marthaTeaSet.rotation.y = -0.32;
  heroTableGroup.add(marthaTeaSet);

  // 翻阅账本互动暖光精灵
  const ledgerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex || null,
    color: 0xffdf96,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ledgerGlow = new THREE.Sprite(ledgerGlowMat);
  ledgerGlow.position.set(0.02, tableSurfaceY + 0.34, 0.02);
  ledgerGlow.scale.set(1.4, 1.15, 1);
  heroTableGroup.add(ledgerGlow);

  // =========================================================================
  // 5. R5 室内暖琥珀护栏壁挂灯笼（5 盏主柱壁灯 + 2 盏东侧双开木门门侧补挂灯笼 + 2 盏落地黄铜烛台）
  //    玻璃严格采用暖鹅黄 #FFE0A3 -> 琥珀 #FFB85C 渐变，外包细黑锻铁十字/菱格护栏，全时段 emissiveIntensity <= 1.25！
  // =========================================================================
  const sconceGlowMats = [];
  const sconceGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe0a3,
    map: sconceLanternGlassTex,
    emissiveMap: sconceLanternGlassTex,
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 1.04,
    roughness: 0.34,
    metalness: 0.04,
    transparent: true,
    opacity: 0.90,
  }));
  const sconceWickCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe39a }));
  const sconceWickOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  }));
  const sconceCageRibGeo = tracker.geo(new THREE.CylinderGeometry(0.0055, 0.0055, 0.275, 5));
  const sconceCageDiagGeo = tracker.geo(new THREE.CylinderGeometry(0.0042, 0.0042, 0.245, 5));
  const sconceCageRingTopGeo = tracker.geo(new THREE.TorusGeometry(0.076, 0.0075, 6, 14));
  sconceCageRingTopGeo.rotateX(Math.PI * 0.5);
  const sconceCageRingMidGeo = tracker.geo(new THREE.TorusGeometry(0.073, 0.0055, 6, 14));
  sconceCageRingMidGeo.rotateX(Math.PI * 0.5);
  const sconceCageRingBotGeo = tracker.geo(new THREE.TorusGeometry(0.067, 0.0075, 6, 14));
  sconceCageRingBotGeo.rotateX(Math.PI * 0.5);

  function buildIronCagedWallLantern(x, y, z, phaseIdx, { scale = 1.0, haloOp = 0.12 } = {}) {
    const sg = new THREE.Group();
    sg.name = `guild_wall_lantern_${phaseIdx}`;
    sg.position.set(x, y, z);
    sg.scale.setScalar(scale);

    const backPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.46, 0.04)), mats.forgedIron);
    const scrollArm = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.14, 0.016, 6, 12, Math.PI * 0.85)),
      mats.forgedIron
    );
    scrollArm.rotation.y = Math.PI * 0.5;
    scrollArm.position.set(0, -0.04, 0.14);
    const cupDish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.055, 0.032, 10)), mats.brass);
    cupDish.position.set(0, 0.04, 0.26);
    const glassChimney = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.062, 0.26, 8)), sconceGlassMat);
    glassChimney.position.set(0, 0.18, 0.26);
    const capHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.115, 0.115, 8)), mats.forgedIron);
    capHood.position.set(0, 0.355, 0.26);
    const capFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 8, 6)), mats.brass);
    capFinial.position.set(0, 0.425, 0.26);

    // 显式细黑锻铁十字/菱格护栏笼（上下中三铁环 + 4 根竖筋 + 正侧交叉菱格护条，清晰可读不糊白！）
    const ringTop = new THREE.Mesh(sconceCageRingTopGeo, mats.forgedIron);
    ringTop.position.set(0, 0.305, 0.26);
    const ringMid = new THREE.Mesh(sconceCageRingMidGeo, mats.forgedIron);
    ringMid.position.set(0, 0.18, 0.26);
    const ringBot = new THREE.Mesh(sconceCageRingBotGeo, mats.forgedIron);
    ringBot.position.set(0, 0.055, 0.26);
    sg.add(backPlate, scrollArm, cupDish, glassChimney, capHood, capFinial, ringTop, ringMid, ringBot);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(sconceCageRibGeo, mats.forgedIron);
      rib.position.set(Math.cos(a) * 0.072, 0.18, 0.26 + Math.sin(a) * 0.072);
      sg.add(rib);
    }
    // 正面与两侧细黑铁交叉菱格护条
    [0, Math.PI * 0.5, -Math.PI * 0.5].forEach((fa) => {
      const ox = Math.sin(fa) * 0.072;
      const oz = 0.26 + Math.cos(fa) * 0.072;
      [-1, 1].forEach((dir) => {
        const diag = new THREE.Mesh(sconceCageDiagGeo, mats.forgedIron);
        diag.position.set(ox, 0.18, oz);
        diag.rotation.y = fa;
        diag.rotation.z = dir * 0.38;
        sg.add(diag);
      });
    });

    // 内部柔和暖黄烛芯轮廓（不叠加强 Additive 爆白球，杜绝灯罩烧死！）
    const candleWax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.020, 0.095, 8)), mats.waxIvory);
    candleWax.position.set(0, 0.102, 0.26);
    const wickCore = new THREE.Mesh(teardropGeo, sconceWickCoreMat);
    wickCore.scale.setScalar(0.46);
    wickCore.position.set(0, 0.145, 0.26);
    const wickOuter = new THREE.Mesh(teardropGeo, sconceWickOuterMat);
    wickOuter.scale.set(0.68, 0.72, 0.68);
    wickOuter.position.set(0, 0.142, 0.26);
    sg.add(candleWax, wickCore, wickOuter);

    if (glowDiscTex) {
      const hMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffb85c,
        transparent: true,
        opacity: haloOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(hMat);
      halo.position.set(0, 0.19, 0.31);
      halo.scale.set(0.84, 0.84, 1);
      sg.add(halo);
      sconceGlowMats.push({ mat: hMat, baseOp: haloOp, phase: phaseIdx * 1.3 });
    }
    group.add(sg);
    return sg;
  }

  // 5 盏贴柱暖琥珀壁挂灯笼（吧台、委托榜两侧、急件板旁、地图墙左上、东端主柱）
  const sconceXs = [-10.4, -5.0, 0.2, 10.4, 15.4];
  for (let i = 0; i < sconceXs.length; i++) {
    buildIronCagedWallLantern(sconceXs[i], 3.28, -5.38, i, { scale: 1.0, haloOp: 0.12 });
  }
  // 东侧双开木门立面两侧补挂 2 盏低亮暖光门侧灯笼（x = 7.36 / 9.84，居中映亮腾空后的通透门洞！）
  buildIronCagedWallLantern(7.36, 2.48, -5.78, 5, { scale: 0.92, haloOp: 0.11 });
  buildIronCagedWallLantern(9.84, 2.48, -5.78, 6, { scale: 0.92, haloOp: 0.11 });

  // 2 盏矮型复古黄铜三头落地烛台（增补紧贴金属底盘核心接触 AO，稳稳咬合地面！）
  const candStemPts = [
    new THREE.Vector2(0.002, 0.0), new THREE.Vector2(0.19, 0.0), new THREE.Vector2(0.16, 0.045),
    new THREE.Vector2(0.065, 0.11), new THREE.Vector2(0.036, 0.34), new THREE.Vector2(0.054, 0.48),
    new THREE.Vector2(0.028, 0.72), new THREE.Vector2(0.056, 0.84), new THREE.Vector2(0.002, 0.86),
  ];
  const candStemGeo = tracker.geo(new THREE.LatheGeometry(candStemPts, 14));
  const lowCandelabraSpots = [
    // 左烛台置于壁炉右前与公告板左前开阔区（彻底避开柴火堆与吧台夹缝！）
    { x: -4.32, z: -3.22, ry: 0.28 },
    // 右烛台置于玛莎前台右翼外侧开阔区（距所有橡木酒桶净空 >= 0.95m！）
    { x: 7.75, z: -4.28, ry: -0.26 },
  ];
  for (let i = 0; i < lowCandelabraSpots.length; i++) {
    const cs = lowCandelabraSpots[i];
    const cg = new THREE.Group();
    cg.position.set(cs.x, 0, cs.z);
    cg.rotation.y = cs.ry;
    // 外圈柔和投影 + 内层紧贴铜底盘核心深暗接触 AO
    cg.add(H.createContactShadowDecal(tracker, { w: 0.68, d: 0.68, opacity: 0.34, y: 0.008, color: 0x160e08 }));
    cg.add(H.createContactShadowDecal(tracker, { w: 0.42, d: 0.42, opacity: 0.56, y: 0.010, color: 0x0f0804 }));
    cg.add(new THREE.Mesh(candStemGeo, mats.brass));
    // 三支精致微弧分支烛盘
    [-0.14, 0, 0.14].forEach((ox, bi) => {
      const cy = bi === 1 ? 0.86 : 0.81;
      if (ox !== 0) {
        const arm = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.009, 6, 10, Math.PI)), mats.brass);
        arm.rotation.z = Math.PI;
        arm.position.set(ox * 0.5, 0.80, 0);
        cg.add(arm);
      }
      const pan = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.030, 0.018, 10)), mats.brass);
      pan.position.set(ox, cy, 0);
      const taper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.14, 8)), mats.waxIvory);
      taper.position.set(ox, cy + 0.075, 0);
      const fl = createSoftCandleFlame(0.68, 4.2 + i * 2.1 + bi * 0.9);
      fl.position.set(ox, cy + 0.145, 0);
      cg.add(pan, taper, fl);
    });
    group.add(cg);
  }

  // =========================================================================
  // 6. R6 次级微细节与公会烟火气：移开堵门木桶 + 差异化板缝立桶 + 二层木栏立体花箱垂藤
  // =========================================================================
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.35, 0.24),
    new THREE.Vector2(0.37, 0.48),
    new THREE.Vector2(0.35, 0.72),
    new THREE.Vector2(0.30, 0.94),
    new THREE.Vector2(0.28, 0.94),
    new THREE.Vector2(0.28, 0.90),
    new THREE.Vector2(0.002, 0.90),
  ];
  const barrelGeo = tracker.geo(new THREE.LatheGeometry(barrelProfile, 18));
  const hoopBigGeo = tracker.geo(new THREE.TorusGeometry(0.355, 0.015, 6, 20));
  hoopBigGeo.rotateX(Math.PI * 0.5);
  const hoopEndGeo = tracker.geo(new THREE.TorusGeometry(0.312, 0.014, 6, 20));
  hoopEndGeo.rotateX(Math.PI * 0.5);

  function buildOakBarrel(x, z, scale = 1.0, {
    addShadow = true,
    y = 0,
    woodVariant = 0,
    hoopStyle = 'iron',
    rotY = 0,
    tiltX = 0,
    tiltZ = 0,
    withRope = false,
    withSack = false,
    withLidCloth = false,
  } = {}) {
    const bg = new THREE.Group();
    bg.name = 'guild_oak_barrel';
    bg.position.set(x, y, z);
    bg.rotation.set(tiltX, rotY, tiltZ);
    bg.scale.setScalar(scale);
    const bMat = woodVariant === 1 ? mats.barrelOakDark : (woodVariant === 2 ? mats.barrelOakAged : mats.barrelOak);
    const body = new THREE.Mesh(barrelGeo, bMat);
    body.castShadow = true;
    const hMatEnd = hoopStyle === 'bronze_mix' ? mats.bronze : mats.forgedIron;
    const hMatMid = hoopStyle === 'copper_mid' ? mats.copper : (hoopStyle === 'bronze_mix' ? mats.forgedIron : mats.forgedIron);
    const h1 = new THREE.Mesh(hoopEndGeo, hMatEnd); h1.position.y = 0.09;
    const h2 = new THREE.Mesh(hoopBigGeo, hMatMid); h2.position.y = 0.30;
    const h3 = new THREE.Mesh(hoopBigGeo, hMatMid); h3.position.y = 0.64;
    const h4 = new THREE.Mesh(hoopEndGeo, hMatEnd); h4.position.y = 0.85;
    const bung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8)), mats.brass);
    bung.position.set(0.12, 0.92, 0.05);
    bg.add(body, h1, h2, h3, h4, bung);
    if (withRope) {
      // 桶顶盘绕两圈天然麻绳
      [0.92, 0.95].forEach((ry, ri) => {
        const ropeCoil = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16 - ri * 0.028, 0.018, 6, 16)), mats.hempRope);
        ropeCoil.rotation.x = Math.PI * 0.5;
        ropeCoil.position.set(-0.04, ry, 0.02);
        bg.add(ropeCoil);
      });
    }
    if (withSack) {
      // 桶侧斜靠绑绳麻布粮袋（破除复制粘贴单调感）
      const sack = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 12, 10)), mats.burlapSack);
      sack.scale.set(0.95, 1.35, 0.78);
      sack.position.set(-0.34, 0.28, 0.16);
      sack.rotation.z = -0.26;
      const sackTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.014, 6, 12)), mats.hempRope);
      sackTie.rotation.x = Math.PI * 0.5;
      sackTie.position.set(-0.40, 0.52, 0.16);
      bg.add(sack, sackTie);
    }
    if (withLidCloth) {
      const cloth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.30, 0.05, 12)), mats.leatherCrimson);
      cloth.position.y = 0.92;
      bg.add(cloth);
    }
    if (addShadow) {
      bg.add(H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.46, y: 0.009, color: 0x120a05 }));
    }
    return bg;
  }

  // 墙角差异化橡木酒桶组：原堵在东侧双开木门正前 [7.25..9.9] 的 2 只立桶挪至东柱外侧墙角 (10.12, -5.12) 与 (11.18, -5.22)，彻底腾空通透门洞！
  group.add(
    buildOakBarrel(-12.45, -3.72, 1.00, { woodVariant: 0, hoopStyle: 'iron',       rotY: 0.4,  tiltZ: 0.015, withRope: true }),
    buildOakBarrel(-11.72, -3.98, 0.92, { woodVariant: 1, hoopStyle: 'bronze_mix', rotY: -0.7, tiltX: 0.018, withSack: true }),
    buildOakBarrel(-12.12, -3.86, 0.62, { addShadow: false, y: 0.92, woodVariant: 2, hoopStyle: 'copper_mid', rotY: 1.1 }),
    buildOakBarrel(10.12, -5.12,  0.94, { woodVariant: 2, hoopStyle: 'bronze_mix', rotY: 0.85, tiltZ: -0.022, withRope: true }),
    buildOakBarrel(11.18, -5.22,  0.84, { woodVariant: 1, hoopStyle: 'copper_mid', rotY: -1.1, tiltX: -0.016, withSack: true }),
    buildOakBarrel(-8.55, 3.18,   0.96, { woodVariant: 0, hoopStyle: 'iron',       rotY: 0.25, withLidCloth: true })
  );
  // 西南角橡木桶顶放一只陶釉锡杯作烟火点缀
  const cornerMug = buildPewterTankard(-8.55, 3.18, 0.8, false);
  cornerMug.position.y = 0.93 * 0.96;
  group.add(cornerMug);

  // 二层木栏 3 组错落立体花箱垂藤（坚持 H.createLayeredFoliageCluster 杜绝纸片，提亮叶尖晨光受光色，严避所有挂旗与徽牌！）
  const foliageItems = [];
  const vineSwayers = [];
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x332216, roughness: 0.96 }));
  const blossomBudMatBlue = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc2e9ff, roughness: 0.48 }));
  const blossomBudMatWarm = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff0d4, roughness: 0.50 }));
  const budGeo = tracker.geo(new THREE.DodecahedronGeometry(0.032, 0));

  // 主视区二层木栏 3 组黄金错落花箱（左 -3.45 / 中右 2.35 / 右 8.45），严格避开二层挂旗与下方牌匾！
  const planterSpecs = [
    { x: -3.45, y: 5.16, w: 1.04, vineH: 0.64, tintBush: 0xbce692, tintVine: 0xb2e188, seed: 511 },
    { x:  2.35, y: 5.20, w: 1.10, vineH: 0.74, tintBush: 0xc4ec9a, tintVine: 0xb8e58e, seed: 547 },
    { x:  8.45, y: 5.16, w: 1.02, vineH: 0.60, tintBush: 0xb6e28c, tintVine: 0xacdc82, seed: 587 },
  ];

  for (let i = 0; i < planterSpecs.length; i++) {
    const ps = planterSpecs[i];
    const pg = new THREE.Group();
    pg.name = `mezzanine_planter_${i}`;
    pg.position.set(ps.x, ps.y, -3.94);

    // 端正榫卯深橡木花槽（加厚正面可见高度与暖木挑沿 + 锻铁束带与双道弯弧墙托架，稳托绿植根部清晰可读！）
    const boxBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.w + 0.08, 0.28, 0.34)), mats.darkOak);
    const boxRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.w + 0.16, 0.062, 0.40)), mats.warmOak);
    boxRim.position.y = 0.145;
    const boxBaseLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.w + 0.12, 0.048, 0.36)), mats.warmOak);
    boxBaseLip.position.y = -0.145;
    const boxSoil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.w - 0.04, 0.04, 0.26)), soilMat);
    boxSoil.position.y = 0.125;
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.w + 0.11, 0.046, 0.365)), mats.forgedIron);
    strap.position.y = -0.02;
    pg.add(boxBody, boxRim, boxBaseLip, boxSoil, strap);
    [-ps.w * 0.40, ps.w * 0.40].forEach((bx) => {
      const brkV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.28, 0.052)), mats.forgedIron);
      brkV.position.set(bx, -0.20, -0.15);
      const brkDiag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.046, 0.32, 0.046)), mats.forgedIron);
      brkDiag.position.set(bx, -0.21, -0.03);
      brkDiag.rotation.x = 0.72;
      const frontClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.24, 0.032)), mats.brass);
      frontClasp.position.set(bx, 0.0, 0.175);
      pg.add(brkV, brkDiag, frontClasp);
    });

    // 饱满立体层叠绿植冠（H.createLayeredFoliageCluster，稳坐暗橡木花槽土壤之上）
    const bushCrown = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: ps.w * 1.02,
      height: 0.44,
      depth: 0.36,
      layers: 7,
      color: ps.tintBush,
      seed: ps.seed,
      swayAmp: 0.022,
      withShadow: false,
    });
    bushCrown.position.set(0, 0.18, 0.0);
    pg.add(bushCrown);
    foliageItems.push(bushCrown);

    // 错落自然垂坠立体常春藤（自花槽前缘下垂，并让花槽主体从正前清晰托住根部！）
    const vineCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: ps.w * 0.88,
      height: ps.vineH,
      depth: 0.20,
      layers: 5,
      color: ps.tintVine,
      seed: ps.seed + 19,
      swayAmp: 0.032,
      withShadow: false,
    });
    vineCluster.position.set(0, -0.02, 0.18);
    pg.add(vineCluster);
    foliageItems.push(vineCluster);

    // 晨光淡冰蓝/暖白立体小花苞点缀
    const budMat = i % 2 === 0 ? blossomBudMatBlue : blossomBudMatWarm;
    for (let bi = 0; bi < 6; bi++) {
      const bud = new THREE.Mesh(budGeo, budMat);
      bud.position.set(-ps.w * 0.35 + bi * (ps.w * 0.14), 0.28 + (bi % 3) * 0.05, 0.05 + ((bi % 2) - 0.5) * 0.10);
      pg.add(bud);
    }

    group.add(pg);
  }

  // 东西墙边雕花橡木绿植桶（严避 3 处传送门与行进通道）
  const tubSpots = [
    { x: -15.55, z: -0.62, seed: 307 },
    { x: 15.55, z: -2.08, seed: 331 },
  ];
  for (let i = 0; i < tubSpots.length; i++) {
    const ts = tubSpots[i];
    const tg = new THREE.Group();
    tg.position.set(ts.x, 0, ts.z);
    const tub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.26, 0.56, 12)), mats.barrelOak);
    tub.position.y = 0.28;
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.015, 6, 16)), mats.forgedIron);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = 0.42;
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 0.96,
      height: 0.92,
      depth: 0.88,
      layers: 7,
      seed: ts.seed,
      swayAmp: 0.026,
      withShadow: false,
    });
    bush.position.y = 0.50;
    tg.add(
      tub,
      hoop,
      bush,
      H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.42, y: 0.009 })
    );
    group.add(tg);
    foliageItems.push(bush);
  }

  // 自然地面散落细节（彻底清除主角脚后杂乱“白色创可贴”纸片/信封，仅保留壁炉石缘炭灰小石与门隅微落叶！）
  const scatterClusters = [];
  const scatterSpecs = [
    // 粗石壁炉石台前沿克制炭灰碎石
    { x: -6.4, z: -4.10, opts: { type: 'stones', count: 8, width: 2.6, depth: 0.46, scale: 0.50, color: 0x4e4842, y: 0.012, seed: 419 } },
    // 东西外门隅极克制落叶（远离中央视区与红毯）
    { x: -15.1, z: 2.20, opts: { type: 'leaves', count: 10, width: 1.8, depth: 0.72, scale: 0.74, seed: 431 } },
    { x: 15.1, z: -1.40, opts: { type: 'leaves', count: 9, width: 1.8, depth: 0.72, scale: 0.74, seed: 443 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // =========================================================================
  // 7. R8 新增 2 处原著氛围 [E] 微交互（位于 walkBounds 内，与所有既有交互/出口间距 >= 3.1m）
  //    ① chenglan_quest_rack_sealed @ (1.25, -1.45)  r=1.50
  //    ② chenglan_oak_ledger_table  @ (1.85,  1.65)  r=1.50
  // =========================================================================
  const fxState = {
    questIdx: 0,
    questPulse: 0,
    bellSwing: 0,
    ledgerIdx: 0,
    ledgerPulse: 0,
  };

  const interactDefs = [
    {
      id: 'chenglan_quest_rack_sealed',
      label: '细看火漆封口的北林委托单',
      prompt: '按 [E] 细看委托木架 · 翻阅红火漆封口的北林悬赏',
      x: 1.25,
      z: -1.45,
      radius: 1.50,
      markerColor: 0xe5b856,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const msg = QUEST_RACK_LINES[fxState.questIdx % QUEST_RACK_LINES.length];
        fxState.questIdx++;
        fxState.questPulse = 1.0;
        fxState.bellSwing = 0.62;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.22, () => playSfx('bell'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xf6c96e, intensity: 4.0, x: 1.05, y: 2.1, z: -3.45 });
        }
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
    {
      id: 'chenglan_oak_ledger_table',
      label: '翻看橡木桌上的公会旧账本与麦酒杯',
      prompt: '按 [E] 翻看公会旧账本 · 嗅一嗅尚温的麦酒与热茶',
      x: 1.85,
      z: 1.65,
      radius: 1.50,
      markerColor: 0x7dd3fc,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const msg = LEDGER_TABLE_LINES[fxState.ledgerIdx % LEDGER_TABLE_LINES.length];
        fxState.ledgerIdx++;
        fxState.ledgerPulse = 1.0;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.25, () => playSfx('chime'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xffd584, intensity: 3.8, x: 1.85, y: 1.25, z: 2.75 });
        }
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    let ringMat = null;
    const hiddenGems = [];
    mk.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.material) return;
      if (obj.material.uniforms && obj.material.uniforms.uOpacity) ringMat = obj.material;
      else if ((obj.geometry && obj.geometry.type === 'OctahedronGeometry') || obj.position.y > 0.3) {
        obj.visible = false;
        obj.scale.setScalar(0.0001);
        hiddenGems.push(obj);
      }
    });
    if (ringMat) ringMat.uniforms.uOpacity.value = 0;
    mk.group.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z, radius: d.radius, ringMat, hiddenGems });
    return {
      id: d.id,
      label: d.label,
      prompt: d.prompt,
      x: d.x,
      z: d.z,
      radius: d.radius,
      onInteract: d.onInteract,
    };
  });

  // =========================================================================
  // 8. R7 零每帧 GC 动态驱动循环 update(dt, elapsed, env)
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.5,
    duskFactor: 0.35,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.18,
  };
  let teaSteamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.18;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(dusk, 0.36);
    indoorEnv.nightFactor = night;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = wind;

    // 8a. 延迟音效队列（零 setTimeout 泄漏）
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 8b. 柔和壁炉火焰 + 炭床余烬脉动 + 升腾暖金火星微粒（零 GC）
    hearthFireShaderMat.uniforms.uTime.value = elapsed;
    hearthFireShaderMat.uniforms.uHeat.value = 0.94 + night * 0.24 + dusk * 0.14;
    emberCoalMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 7.2) * 0.32 + night * 0.4;
    if (hearthCoreSpriteMat) {
      hearthCoreSpriteMat.opacity = 0.44 + night * 0.18 + Math.sin(elapsed * 9.4) * 0.07;
    }

    const sAttr = sparkGeo.attributes.position;
    const sArr = sAttr.array;
    for (let i = 0; i < sparkCount; i++) {
      sparkLife[i] -= safeDt;
      const i3 = i * 3;
      if (sparkLife[i] <= 0 || sArr[i3 + 1] > 2.35) {
        resetSpark(i, false);
        continue;
      }
      const ph = sparkPhase[i];
      sArr[i3] += (sparkVel[i3] + Math.sin(elapsed * 3.8 + ph) * 0.22) * safeDt;
      sArr[i3 + 1] += sparkVel[i3 + 1] * safeDt;
      sArr[i3 + 2] += (sparkVel[i3 + 2] + Math.cos(elapsed * 2.9 + ph) * 0.10) * safeDt;
    }
    sAttr.needsUpdate = true;

    // 8c. 中央双层大吊灯舒缓微晃 + 全部柔和泪滴烛焰微颤 + 地面暖光池呼吸
    grandChandelier.rotation.z = Math.sin(elapsed * 0.78 + 0.9) * (0.011 + wind * 0.008);
    grandChandelier.rotation.y = Math.sin(elapsed * 0.32) * 0.03;

    const candleBoost = 0.94 + dusk * 0.14 + night * 0.24;
    for (let i = 0; i < animatedFlames.length; i++) {
      const af = animatedFlames[i];
      const f1 = Math.sin(elapsed * 11.2 + af.phase);
      const f2 = Math.cos(elapsed * 8.4 + af.phase * 1.3);
      af.outer.scale.set(
        af.baseScale * (1.02 + f2 * 0.08),
        af.baseScale * (1.08 + f1 * 0.18) * candleBoost,
        af.baseScale * (1.02 - f2 * 0.08)
      );
      af.core.scale.y = af.baseScale * (0.68 + f1 * 0.12) * candleBoost;
    }

    for (let i = 0; i < floorWarmPools.length; i++) {
      const fp = floorWarmPools[i];
      const flk = 0.91 + 0.09 * Math.sin(elapsed * 5.8 + fp.phase);
      fp.mat.opacity = Math.min(0.42, (fp.baseOp + dusk * 0.07 + night * 0.11) * flk);
    }

    // 8d. 贴柱与门侧暖琥珀护栏壁灯控曝呼吸（严格锁定 emissiveIntensity ∈ [0.95, 1.24] <= 1.30）、画框、茶具与书签更新
    const lanternTarget = (1.02 + dusk * 0.09 + night * 0.14) * (0.96 + 0.04 * Math.sin(elapsed * 5.6));
    sconceGlassMat.emissiveIntensity = Math.min(1.25, Math.max(0.95, lanternTarget));
    const sconceBoost = 0.90 + dusk * 0.14 + night * 0.22;
    for (let i = 0; i < sconceGlowMats.length; i++) {
      const sc = sconceGlowMats[i];
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 6.2 + sc.phase);
      sc.mat.opacity = Math.min(0.19, sc.baseOp * sconceBoost * flk);
    }

    for (let i = 0; i < ornatePaintings.length; i++) {
      ornatePaintings[i].update(elapsed + i * 0.6, indoorEnv);
    }

    teaSteamClock += safeDt * (1.0 + fxState.ledgerPulse * 0.9);
    marthaTeaSet.update(teaSteamClock);
    guildLedger.update(elapsed);

    // 8e. 3D 垂藤微摆、绿植桶、地面散落物与近距柔和淡入交互光印（远距隐藏零 Debug 圆圈！）
    const vineDraft = 0.024 + wind * 0.036;
    for (let i = 0; i < vineSwayers.length; i++) {
      const vs = vineSwayers[i];
      vs.pivot.rotation.x = Math.sin(elapsed * 1.45 + vs.phase) * vineDraft;
      vs.pivot.rotation.z = Math.cos(elapsed * 1.15 + vs.phase * 1.3) * vineDraft * 0.65;
    }
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, indoorEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, indoorEnv);
    }
    const px = typeof e.playerX === 'number' ? e.playerX : 0.4;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : 0.7;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = Math.hypot(px - im.x, pz - im.z);
      const fadeStart = im.radius;
      if (dist >= fadeStart) {
        im.mk.group.visible = false;
        continue;
      }
      const rawT = THREE.MathUtils.clamp((fadeStart - dist) / 0.72, 0, 1);
      const prox = rawT * rawT * (3 - 2 * rawT);
      im.mk.group.visible = true;
      im.mk.update(elapsed + i * 0.9);
      for (let g = 0; g < im.hiddenGems.length; g++) im.hiddenGems[g].visible = false;
      if (im.ringMat) im.ringMat.uniforms.uOpacity.value = prox * 0.18;
    }

    // 8f. 两处 [E] 微交互动态反馈（委托架铜铃微晃与暖光脉冲 / 账本暖光呼吸）
    if (fxState.bellSwing > 0.004) {
      fxState.bellSwing *= Math.exp(-2.2 * safeDt);
      rackBellPivot.rotation.z = Math.sin(elapsed * 14.5) * fxState.bellSwing;
    } else {
      rackBellPivot.rotation.z = Math.sin(elapsed * 1.6) * 0.012;
    }

    if (fxState.questPulse > 0.001) {
      fxState.questPulse = Math.max(0, fxState.questPulse - safeDt * 0.65);
      questAuraMat.opacity = Math.sin(fxState.questPulse * Math.PI) * 0.44;
    } else if (questAuraMat.opacity > 0) {
      questAuraMat.opacity = 0;
    }

    if (fxState.ledgerPulse > 0.001) {
      fxState.ledgerPulse = Math.max(0, fxState.ledgerPulse - safeDt * 0.68);
      const p = Math.sin(fxState.ledgerPulse * Math.PI);
      ledgerGlowMat.opacity = p * 0.46;
      const sc = 1.25 + (1 - fxState.ledgerPulse) * 0.35;
      ledgerGlow.scale.set(sc, sc * 0.85, 1);
    } else if (ledgerGlowMat.opacity > 0) {
      ledgerGlowMat.opacity = 0;
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    animatedFlames.length = 0;
    floorWarmPools.length = 0;
    sconceGlowMats.length = 0;
    vineSwayers.length = 0;
    ornatePaintings.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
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
