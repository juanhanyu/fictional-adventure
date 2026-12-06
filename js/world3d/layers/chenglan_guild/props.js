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
      color: 0x623d23,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughness: 0.74,
      metalness: 0.04,
    })),
    stoneBase: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7a6f62,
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
    pewter: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xaab4c0,
      roughness: 0.30,
      metalness: 0.86,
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
      color: 0xfff8e7,
      roughness: 0.72,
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
  // 3. R5 英雄级招牌物 ②：1024×1024 超清急件小黑板委托架 + 悬垂铜铃 + 精工双刃挂剑架 + 荣誉画框
  //    右移并抬高板面至 (1.44, y=1.98, -3.82)，完全避开主角站位遮挡、字迹清晰锐利！
  // =========================================================================
  const questRackGroup = new THREE.Group();
  questRackGroup.name = 'guild_hero_quest_rack';
  questRackGroup.position.set(1.44, 0, -3.82);
  questRackGroup.rotation.y = -0.10;
  group.add(questRackGroup);

  questRackGroup.add(H.createContactShadowDecal(tracker, {
    w: 2.15,
    d: 1.08,
    opacity: 0.46,
    shape: 'rect',
    y: 0.009,
  }));

  // 雕花立柱、暖灰阶梯石柱础与铜边小雨檐（配合抬高后的急件板高度 y = 1.98）
  [-0.78, 0.78].forEach((px) => {
    const stoneFootBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.12, 0.66)), mats.stoneBase);
    stoneFootBot.position.set(px, 0.06, 0);
    const stoneFootTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.12, 0.56)), mats.stoneBase);
    stoneFootTop.position.set(px, 0.17, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.86, 0.14)), mats.darkOak);
    post.position.set(px, 1.54, 0);
    post.castShadow = true;
    const ironCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.10, 0.18)), mats.forgedIron);
    ironCollar.position.set(px, 0.44, 0);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 10, 8)), mats.brass);
    finial.position.set(px, 3.04, 0);
    questRackGroup.add(stoneFootBot, stoneFootTop, post, ironCollar, finial);
  });

  const rackBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 1.72, 0.10)), mats.darkOak);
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

  // 1024×1024 超清急件委托单板面
  const questRackTex = createQuestRackBoardTex(THREE, tracker);
  const questRackFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.38, 1.60)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: questRackTex, roughness: 0.70 }))
  );
  questRackFace.position.set(0, 1.98, 0.058);
  questRackGroup.add(questRackFace);

  // 4 枚 3D 立体火漆蜡封：严格按 questRackFace (1.38×1.60, center y=1.98) UV 精确换算并匹配红/绿/橙/蓝四色！
  const sealGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.040, 0.016, 14));
  sealGeo.rotateX(Math.PI * 0.5);
  const sealRimGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.007, 6, 14));
  const sealStampGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.006, 8));
  sealStampGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < QUEST_RACK_CARDS.length; i++) {
    const cd = QUEST_RACK_CARDS[i];
    const lx = cd.w * 0.5 - 58;
    const ly = cd.h * 0.5 - 52;
    const cosR = Math.cos(cd.rot);
    const sinR = Math.sin(cd.rot);
    const px = cd.x + lx * cosR - ly * sinR;
    const py = cd.y + lx * sinR + ly * cosR;
    const sx = (px / 1024 - 0.5) * 1.38;
    const sy = 1.98 + (0.5 - py / 1024) * 1.60;
    const wMat = mats[cd.sealKey] || mats.waxRed;
    const sealDisc = new THREE.Mesh(sealGeo, wMat);
    sealDisc.position.set(sx, sy, 0.066);
    const sealRim = new THREE.Mesh(sealRimGeo, wMat);
    sealRim.position.set(sx, sy, 0.074);
    const sealStamp = new THREE.Mesh(sealStampGeo, mats.brass);
    sealStamp.position.set(sx, sy, 0.075);
    questRackGroup.add(sealDisc, sealRim, sealStamp);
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

  // 精工挂剑架迁往东侧北林出击整备带 (10.62, 0, -3.86)，彻底释放急件架与玛莎前台间的舒展呼吸空间！
  const swordRack = new THREE.Group();
  swordRack.position.set(10.62, 0, -3.86);
  swordRack.rotation.y = -0.22;
  swordRack.add(H.createContactShadowDecal(tracker, { w: 1.02, d: 0.64, opacity: 0.42, shape: 'rect', y: 0.009 }));
  [-0.34, 0.34].forEach((sx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 1.22, 0.26)), mats.darkOak);
    leg.position.set(sx, 0.61, 0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.08, 0.44)), mats.forgedIron);
    foot.position.set(sx, 0.04, 0);
    const cap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), mats.brass);
    cap.position.set(sx, 1.24, 0);
    swordRack.add(leg, foot, cap);
  });
  const srBarTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.065, 0.085)), mats.warmOak);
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

  [-0.16, 0.16].forEach((swx, idx) => {
    const sw = new THREE.Group();
    sw.position.set(swx, 1.02, 0.08);
    sw.rotation.x = -0.14;
    sw.rotation.z = idx === 0 ? 0.06 : -0.06;
    const blade = new THREE.Mesh(longBladeGeo, mats.steel);
    const fuller = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.012, 0.68, 0.022)), mats.forgedIron);
    fuller.position.y = -0.44;
    // 弧形黄铜护手（双翼微弯）+ 缠革棱纹剑柄 + 切面配重球
    const guardArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.016, 6, 14, Math.PI * 0.72)), mats.brass);
    guardArc.position.y = 0.10;
    guardArc.rotation.z = -Math.PI * 0.86;
    const guardCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.042, 0.036)), mats.brass);
    guardCollar.position.y = 0.0;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.021, 0.24, 10)), mats.leather);
    grip.position.y = 0.14;
    const gripRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.021, 0.0045, 5, 10)), mats.brass);
    gripRing.rotation.x = Math.PI * 0.5;
    gripRing.position.y = 0.14;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.038, 0)), mats.brass);
    pommel.scale.set(1.0, 1.15, 0.72);
    pommel.position.y = 0.285;
    sw.add(blade, fuller, guardArc, guardCollar, grip, gripRing, pommel);
    swordRack.add(sw);

    // 剑架旁斜靠深棕革鞘（带黄铜鞘口与鞘尾箍）
    if (idx === 1) {
      const scabbard = new THREE.Group();
      scabbard.position.set(0.32, 0.52, 0.10);
      scabbard.rotation.set(-0.18, 0, -0.14);
      const scBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.88, 0.026)), mats.leather);
      const scLocket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.064, 0.08, 0.032)), mats.brass);
      scLocket.position.y = 0.41;
      const scChape = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.032, 0.12, 4)), mats.brass);
      scChape.rotation.z = Math.PI;
      scChape.position.y = -0.49;
      scabbard.add(scBody, scLocket, scChape);
      swordRack.add(scabbard);
    }
  });
  group.add(swordRack);

  // 2 幅巴洛克描金框公会荣誉画作/北境山林舆图（上移至 y = 3.64 护墙线以上，绝不被腰线穿模！）
  const ornatePaintings = [];
  const wallFrameSpecs = [
    { x: -14.2, y: 3.64, z: -5.80, w: 1.28, h: 1.04, subject: 'alpine', seed: 11 },
    { x: 1.72, y: 3.68, z: -5.80, w: 1.28, h: 1.04, subject: 'estate', seed: 19 },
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
  // 4. R5 英雄级招牌物 ③：酒杯账本橡木圆桌组（(1.85, 0, 2.75)，hero/props 黄金焦位）
  //    车床厚橡木圆桌 + 锡制麦酒杯与琥珀泡沫酒液/酒壶 + 公会出纳账本与羽毛笔 + 玛莎热茶点心盘
  // =========================================================================
  const heroTableGroup = new THREE.Group();
  heroTableGroup.name = 'guild_hero_ledger_round_table';
  heroTableGroup.position.set(1.85, 0, 2.75);
  group.add(heroTableGroup);

  heroTableGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.66,
    d: 1.66,
    opacity: 0.48,
    y: 0.009,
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
    heroTableGroup.add(foot);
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

  // 两侧车床木腿圆凳（榫卯木横档精准铆接四条斜腿 + 踏脚铁环 + 倒角木座，零悬空浮环！）
  const stoolLegGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.45, 8));
  const stoolSeatGeo = tracker.geo(new THREE.CylinderGeometry(0.215, 0.195, 0.052, 18));
  const stoolRungGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.295, 8));
  const stoolRingGeo = tracker.geo(new THREE.TorusGeometry(0.142, 0.009, 6, 18));
  stoolRingGeo.rotateX(Math.PI * 0.5);

  function buildOakStool(lx, lz) {
    const sg = new THREE.Group();
    sg.position.set(lx, 0, lz);
    sg.add(H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.38, y: 0.009 }));
    const legAngs = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    for (let i = 0; i < 4; i++) {
      const a = legAngs[i];
      const leg = new THREE.Mesh(stoolLegGeo, mats.darkOak);
      leg.position.set(Math.cos(a) * 0.135, 0.222, Math.sin(a) * 0.135);
      leg.rotation.z = Math.cos(a) * 0.095;
      leg.rotation.x = -Math.sin(a) * 0.095;
      sg.add(leg);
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

  // 定制 LatheGeometry 锡制麦酒杯（2 只：一只满泡，一只留半杯琥珀酒液呼应剧情）+ 橡木包铜酒壶
  const tankardPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.056, 0.025),
    new THREE.Vector2(0.052, 0.135),
    new THREE.Vector2(0.046, 0.168),
    new THREE.Vector2(0.050, 0.175),
    new THREE.Vector2(0.042, 0.175),
    new THREE.Vector2(0.044, 0.028),
  ];
  const tankardGeo = tracker.geo(new THREE.LatheGeometry(tankardPts, 16));
  const tankardHandleGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.009, 6, 14, Math.PI * 1.15));

  function buildPewterTankard(x, z, ry, fullFoam) {
    const mg = new THREE.Group();
    mg.position.set(x, tableSurfaceY, z);
    mg.rotation.y = ry;
    const body = new THREE.Mesh(tankardGeo, mats.pewter);
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.053, 0.005, 6, 16)), mats.brass);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.085;
    const handle = new THREE.Mesh(tankardHandleGeo, mats.pewter);
    handle.position.set(0.052, 0.095, 0);
    handle.rotation.z = -Math.PI * 0.55;
    const aleH = fullFoam ? 0.155 : 0.095;
    const ale = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.043, aleH, 12)), mats.aleAmber);
    ale.position.y = 0.02 + aleH * 0.5;
    mg.add(body, band, handle, ale);
    if (fullFoam) {
      const foam = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.047, 10, 8)), mats.aleFoam);
      foam.scale.set(1.0, 0.55, 1.0);
      foam.position.y = 0.176;
      mg.add(foam);
    }
    return mg;
  }
  heroTableGroup.add(
    buildPewterTankard(-0.34, 0.18, 0.45, false),
    buildPewterTankard(-0.20, 0.30, -0.30, true)
  );

  // 橡木包铜大酒壶（LatheGeometry）
  const pitcherPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.092, 0.09),
    new THREE.Vector2(0.084, 0.18),
    new THREE.Vector2(0.058, 0.25),
    new THREE.Vector2(0.068, 0.285),
    new THREE.Vector2(0.056, 0.288),
  ];
  const pitcher = new THREE.Group();
  pitcher.position.set(-0.36, tableSurfaceY, -0.06);
  const pBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pitcherPts, 16)), mats.barrelOak);
  const pHoop1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.091, 0.006, 6, 18)), mats.brass);
  pHoop1.rotation.x = Math.PI * 0.5;
  pHoop1.position.y = 0.09;
  const pHoop2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.081, 0.006, 6, 18)), mats.brass);
  pHoop2.rotation.x = Math.PI * 0.5;
  pHoop2.position.y = 0.185;
  const pHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.01, 6, 14, Math.PI * 1.1)), mats.brass);
  pHandle.position.set(0.08, 0.15, 0);
  pHandle.rotation.z = -Math.PI * 0.55;
  pitcher.add(pBody, pHoop1, pHoop2, pHandle);
  heroTableGroup.add(pitcher);

  // 公会出纳账本与摊开的冒险者登记册（H.createDetailedBookstack）+ 墨水瓶羽毛笔
  const guildLedger = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.62,
    seed: 29,
    withShadow: true,
  });
  guildLedger.position.set(-0.02, tableSurfaceY, -0.14);
  guildLedger.rotation.y = 0.16;
  heroTableGroup.add(guildLedger);

  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.036, 0.065, 10)), mats.forgedIron);
  inkBottle.position.set(0.24, tableSurfaceY + 0.033, -0.26);
  const inkLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.005, 6, 12)), mats.brass);
  inkLip.rotation.x = Math.PI * 0.5;
  inkLip.position.set(0.24, tableSurfaceY + 0.065, -0.26);
  // 精工弯杆曲面羽片鹅毛笔（彻底告别倒插白萝卜圆锥！）
  const heroQuillGroup = new THREE.Group();
  heroQuillGroup.position.set(0.242, tableSurfaceY + 0.048, -0.26);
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

  // 玛莎待客热茶点心盘（H.createTeaServiceSet，暖瓷琥珀金配色）
  const marthaTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.54,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xfbf6ec,
    goldColor: 0xd8ad56,
    accentBlue: 0x1b4798,
  });
  marthaTeaSet.position.set(0.22, tableSurfaceY, 0.16);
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
  // 5. R5 室内暖琥珀灯具：彻底拆除两根挡视线的 2.38m 黑公园户外路灯！
  //    改用 5 盏贴柱锻铁雕花暖琥珀壁灯 + 2 盏靠柱边矮型黄铜落地烛台（零 PointLight，100% 释放主视线！）
  // =========================================================================
  const sconceGlowMats = [];
  const sconceGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffe4ad,
    emissive: new THREE.Color(0xffb44c),
    emissiveIntensity: 1.05,
    roughness: 0.24,
    transparent: true,
    opacity: 0.78,
  }));

  // 5 盏贴壁锻铁雕花暖琥珀壁灯（移除卡死在玛莎顶檐与拱门夹角的 x=5.4，补位东端主柱 x=15.4！）
  const sconceXs = [-10.4, -5.0, 0.2, 10.4, 15.4];
  for (let i = 0; i < sconceXs.length; i++) {
    const sx = sconceXs[i];
    const sg = new THREE.Group();
    sg.position.set(sx, 3.28, -5.38);

    const backPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.46, 0.04)), mats.forgedIron);
    const scrollArm = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.14, 0.016, 6, 12, Math.PI * 0.85)),
      mats.forgedIron
    );
    scrollArm.rotation.y = Math.PI * 0.5;
    scrollArm.position.set(0, -0.04, 0.14);
    const cupDish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.055, 0.032, 10)), mats.brass);
    cupDish.position.set(0, 0.04, 0.26);
    const glassChimney = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.062, 0.26, 10)), sconceGlassMat);
    glassChimney.position.set(0, 0.18, 0.26);
    const capHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.11, 8)), mats.forgedIron);
    capHood.position.set(0, 0.35, 0.26);
    const flame = createSoftCandleFlame(0.76, i * 1.45);
    flame.position.set(0, 0.16, 0.26);
    sg.add(backPlate, scrollArm, cupDish, glassChimney, capHood, flame);

    if (glowDiscTex) {
      const hMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffc872,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(hMat);
      halo.position.set(0, 0.20, 0.32);
      halo.scale.set(1.25, 1.25, 1);
      sg.add(halo);
      sconceGlowMats.push({ mat: hMat, baseOp: 0.32, phase: i * 1.3 });
    }
    group.add(sg);
  }

  // 2 盏矮型复古黄铜三头落地烛台（总高仅 1.02m，静置边柱角落完全不挡任何主视线！）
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
    cg.add(H.createContactShadowDecal(tracker, { w: 0.64, d: 0.64, opacity: 0.42, y: 0.009 }));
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
  // 6. R6 次级微细节与公会烟火气：墙角橡木酒桶 + 壁挂/墙角绿植花槽 + 地面散落物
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
  const barrelGeo = tracker.geo(new THREE.LatheGeometry(barrelProfile, 16));
  const hoopBigGeo = tracker.geo(new THREE.TorusGeometry(0.355, 0.015, 6, 20));
  hoopBigGeo.rotateX(Math.PI * 0.5);
  const hoopEndGeo = tracker.geo(new THREE.TorusGeometry(0.312, 0.014, 6, 20));
  hoopEndGeo.rotateX(Math.PI * 0.5);

  function buildOakBarrel(x, z, scale = 1.0, { addShadow = true, y = 0 } = {}) {
    const bg = new THREE.Group();
    bg.position.set(x, y, z);
    bg.scale.setScalar(scale);
    const body = new THREE.Mesh(barrelGeo, mats.barrelOak);
    body.castShadow = true;
    const h1 = new THREE.Mesh(hoopEndGeo, mats.forgedIron); h1.position.y = 0.09;
    const h2 = new THREE.Mesh(hoopBigGeo, mats.forgedIron); h2.position.y = 0.30;
    const h3 = new THREE.Mesh(hoopBigGeo, mats.forgedIron); h3.position.y = 0.64;
    const h4 = new THREE.Mesh(hoopEndGeo, mats.forgedIron); h4.position.y = 0.85;
    const bung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8)), mats.brass);
    bung.position.set(0.12, 0.92, 0.05);
    bg.add(body, h1, h2, h3, h4, bung);
    if (addShadow) {
      bg.add(H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.44, y: 0.009 }));
    }
    return bg;
  }

  // 墙角橡木酒桶组（吧台旁、东墙角、西南休憩角；与右烛台保持 >= 0.95m 净空！）
  group.add(
    buildOakBarrel(-12.45, -3.72, 1.0),
    buildOakBarrel(-11.72, -3.98, 0.92),
    buildOakBarrel(-12.12, -3.86, 0.62, { addShadow: false, y: 0.92 }),
    buildOakBarrel(9.58, -4.86, 0.98),
    buildOakBarrel(8.90, -5.18, 0.86),
    buildOakBarrel(-8.55, 3.18, 0.96)
  );
  // 西南角橡木桶顶放一只锡杯作烟火点缀
  const cornerMug = buildPewterTankard(-8.55, 3.18, 0.8, false);
  cornerMug.position.y = 0.90 * 0.96;
  group.add(cornerMug);

  // 二层木栏端正铁艺托架木花箱 + 立体交错 3D 叶簇与自然垂藤（精准居中于开间避让全部二层蓝旗，彻底消除斜浮平面卡片与穿模！）
  const foliageItems = [];
  const vineSwayers = [];
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x332216, roughness: 0.96 }));
  const vineStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d4a26, roughness: 0.86 }));
  const leafMats3D = [
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2f5e34, roughness: 0.78, side: THREE.DoubleSide })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f733e, roughness: 0.76, side: THREE.DoubleSide })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x25492c, roughness: 0.82, side: THREE.DoubleSide })),
  ];
  const blossomBudMatBlue = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb9e2ff, roughness: 0.56 }));
  const blossomBudMatWarm = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7e3c4, roughness: 0.58 }));

  // 立体心形/常春藤弯折 3D 叶片几何
  const ivyLeafShape = new THREE.Shape();
  ivyLeafShape.moveTo(0, 0);
  ivyLeafShape.bezierCurveTo(0.055, 0.025, 0.068, 0.085, 0, 0.135);
  ivyLeafShape.bezierCurveTo(-0.068, 0.085, -0.055, 0.025, 0, 0);
  const ivyLeafGeo = tracker.geo(new THREE.ShapeGeometry(ivyLeafShape, 6));
  const budGeo = tracker.geo(new THREE.DodecahedronGeometry(0.030, 0));

  // 严格移除遮挡公会蓝盾正脸的 x=-2.4 与遮挡等级勋牌的 x=7.6，仅在开阔无遮挡开间保留 3 处端正花箱！
  const planterXs = [-12.9, 2.2, 12.9];
  let vSeed = 3191;
  const nextVRng = () => { vSeed = (vSeed * 16807) % 2147483647; return (vSeed - 1) / 2147483646; };

  for (let i = 0; i < planterXs.length; i++) {
    const px = planterXs[i];
    const pg = new THREE.Group();
    pg.position.set(px, 5.16, -4.00);

    // 端正榫卯深橡木花箱（带顶沿翻边、锻铁束带与双道弯弧墙托架，严密坐实于二层木栏缘！）
    const boxBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.24, 0.30)), mats.darkOak);
    const boxRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.055, 0.36)), mats.warmOak);
    boxRim.position.y = 0.125;
    const boxSoil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.04, 0.24)), soilMat);
    boxSoil.position.y = 0.105;
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.045, 0.33)), mats.forgedIron);
    strap.position.y = -0.04;
    pg.add(boxBody, boxRim, boxSoil, strap);
    [-0.38, 0.38].forEach((bx) => {
      const brkV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.26, 0.05)), mats.forgedIron);
      brkV.position.set(bx, -0.18, -0.13);
      const brkDiag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.30, 0.045)), mats.forgedIron);
      brkDiag.position.set(bx, -0.19, -0.02);
      brkDiag.rotation.x = 0.72;
      pg.add(brkV, brkDiag);
    });

    // 花箱顶部丰满立体交错 3D 叶簇（多角度叶丛 + 淡蓝/暖白花苞）
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.14, 0.02);
    for (let li = 0; li < 24; li++) {
      const lx = (nextVRng() - 0.5) * 0.88;
      const lz = (nextVRng() - 0.5) * 0.20;
      const ly = nextVRng() * 0.14;
      const leaf = new THREE.Mesh(ivyLeafGeo, leafMats3D[(li + i) % leafMats3D.length]);
      leaf.position.set(lx, ly, lz);
      leaf.rotation.set(0.35 + (nextVRng() - 0.5) * 0.9, (nextVRng() - 0.5) * Math.PI * 2, (nextVRng() - 0.5) * 0.6);
      leaf.scale.setScalar(0.85 + nextVRng() * 0.65);
      crownGroup.add(leaf);
    }
    const budMat = i % 2 === 0 ? blossomBudMatBlue : blossomBudMatWarm;
    for (let bi = 0; bi < 6; bi++) {
      const bud = new THREE.Mesh(budGeo, budMat);
      bud.position.set(-0.36 + bi * 0.145 + (nextVRng() - 0.5) * 0.04, 0.14 + nextVRng() * 0.12, (nextVRng() - 0.5) * 0.14);
      crownGroup.add(bud);
    }
    pg.add(crownGroup);

    // 5 束自然垂坠 3D 常春藤枝条（CatmullRomCurve3 实体细茎 + 交错 3D 心形叶片，零平板穿模！）
    const strandPivot = new THREE.Group();
    strandPivot.position.set(0, 0.11, 0.16);
    for (let s = 0; s < 5; s++) {
      const sx = -0.38 + s * 0.19 + (nextVRng() - 0.5) * 0.05;
      const len = 0.34 + nextVRng() * 0.24;
      const driftX = (nextVRng() - 0.5) * 0.10;
      const vineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.02, -0.02),
        new THREE.Vector3(sx + driftX * 0.3, -len * 0.30, 0.07),
        new THREE.Vector3(sx - driftX * 0.4, -len * 0.68, 0.05),
        new THREE.Vector3(sx + driftX * 0.5, -len, 0.03),
      ]);
      const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 8, 0.009, 5, false)), vineStemMat);
      strandPivot.add(stem);
      const leafNodes = 6;
      for (let k = 1; k <= leafNodes; k++) {
        const t = k / (leafNodes + 0.5);
        const pt = vineCurve.getPointAt(t);
        const sideSign = k % 2 === 0 ? 1 : -1;
        const lf = new THREE.Mesh(ivyLeafGeo, leafMats3D[(s + k) % leafMats3D.length]);
        lf.position.copy(pt);
        lf.rotation.set(0.3 + nextVRng() * 0.5, sideSign * (0.45 + nextVRng() * 0.45), sideSign * (1.8 + nextVRng() * 0.5));
        lf.scale.setScalar((1.05 - t * 0.35) * (0.78 + nextVRng() * 0.30));
        strandPivot.add(lf);
      }
    }
    pg.add(strandPivot);
    vineSwayers.push({ pivot: strandPivot, phase: i * 1.4 });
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

    // 8d. 贴柱暖琥珀壁灯、巴洛克荣誉画框、茶具热气与账本书签更新
    const sconceBoost = 0.90 + dusk * 0.18 + night * 0.26;
    for (let i = 0; i < sconceGlowMats.length; i++) {
      const sc = sconceGlowMats[i];
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 6.2 + sc.phase);
      sc.mat.opacity = Math.min(0.48, sc.baseOp * sconceBoost * flk);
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
