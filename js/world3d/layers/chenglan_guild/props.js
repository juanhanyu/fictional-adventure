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

/** 高精委托任务木板 CanvasTexture（贴满火漆印羊皮委托单与玛莎木章） */
function createQuestRackBoardTex(THREE, tracker) {
  const c = makeSafeCanvas(512, 640);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  // 深色岁橡木背板与木板拼缝
  const bg = g.createLinearGradient(0, 0, 0, 640);
  bg.addColorStop(0, '#4d301d');
  bg.addColorStop(0.5, '#3e2516');
  bg.addColorStop(1, '#311c10');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 640);
  g.strokeStyle = 'rgba(20, 10, 4, 0.42)';
  g.lineWidth = 3;
  for (let y = 64; y < 640; y += 64) {
    g.beginPath(); g.moveTo(16, y); g.lineTo(496, y); g.stroke();
  }
  g.strokeStyle = '#d4a64a';
  g.lineWidth = 6;
  g.strokeRect(12, 12, 488, 616);

  // 顶栏木刻铭文
  g.fillStyle = '#24140b';
  g.fillRect(26, 24, 460, 64);
  g.strokeStyle = '#c89b44';
  g.lineWidth = 2;
  g.strokeRect(26, 24, 460, 64);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fde68a';
  g.font = 'bold 26px "Microsoft YaHei", Georgia, serif';
  g.fillText('澄岚支部 · 急件与散工悬赏架', 256, 56);

  // 4 张叠放羊皮委托单（含红火漆印与玛莎木章）
  const cards = [
    {
      x: 138, y: 214, w: 204, h: 210, rot: -0.05,
      bg: '#f5e7c9', band: '#8c1d24', title: '北林魔兽清剿',
      lines: ['目标：霜狼群 / 雪角鹿', '交割：狼刺与鹿角为凭', '赏金：18 银（可双接）'],
      stamp: '三日内交差', seal: '#b91c1c',
    },
    {
      x: 370, y: 222, w: 204, h: 206, rot: 0.04,
      bg: '#eef1dc', band: '#1f5d38', title: '寒雾药草采集',
      lines: ['目标：寒雾冰蓝草五束', '要求：带晨露霜纹完整', '赏金：12 银 · 药师铺'],
      stamp: '急需鲜株', seal: '#15803d',
    },
    {
      x: 146, y: 468, w: 212, h: 206, rot: 0.03,
      bg: '#f6ebd4', band: '#a15210', title: '北境商队护卫',
      lines: ['路线：澄岚 → 雪松驿', '备注：外围狼患已清', '赏金：25 银附热麦酒'],
      stamp: '拂晓启程', seal: '#c2410c',
    },
    {
      x: 368, y: 472, w: 202, h: 198, rot: -0.06,
      bg: '#ece0c4', band: '#3a4b68', title: '寻回遗失行李',
      lines: ['失主：东水桥布匹货郎', '特征：蓝布包袱铜搭扣', '赏金：6 银 · 谢礼另计'],
      stamp: '铜级可接', seal: '#991b1b',
    },
  ];

  for (let i = 0; i < cards.length; i++) {
    const cd = cards[i];
    g.save();
    g.translate(cd.x, cd.y);
    g.rotate(cd.rot);
    g.shadowColor = 'rgba(12, 7, 3, 0.45)';
    g.shadowBlur = 10;
    g.fillStyle = cd.bg;
    g.fillRect(-cd.w * 0.5, -cd.h * 0.5, cd.w, cd.h);
    g.shadowBlur = 0;

    g.strokeStyle = '#8b6d47';
    g.lineWidth = 2.5;
    g.strokeRect(-cd.w * 0.5 + 4, -cd.h * 0.5 + 4, cd.w - 8, cd.h - 8);

    // 标题色带
    g.fillStyle = cd.band;
    g.fillRect(-cd.w * 0.5 + 10, -cd.h * 0.5 + 14, cd.w - 20, 34);
    g.fillStyle = '#fffbeb';
    g.textAlign = 'center';
    g.font = 'bold 20px "Microsoft YaHei", Georgia, serif';
    g.fillText(cd.title, 0, -cd.h * 0.5 + 32);

    // 正文条款
    g.fillStyle = '#2d1c10';
    g.textAlign = 'left';
    g.font = '15px "Microsoft YaHei", sans-serif';
    for (let l = 0; l < cd.lines.length; l++) {
      g.fillText(cd.lines[l], -cd.w * 0.5 + 16, -24 + l * 28);
    }

    // 玛莎斜盖木章
    g.save();
    g.translate(-26, cd.h * 0.5 - 32);
    g.rotate(-0.12);
    g.strokeStyle = 'rgba(153, 27, 27, 0.72)';
    g.lineWidth = 2;
    g.strokeRect(-48, -14, 96, 28);
    g.fillStyle = 'rgba(153, 27, 27, 0.82)';
    g.textAlign = 'center';
    g.font = 'bold 13px "Microsoft YaHei", serif';
    g.fillText(cd.stamp, 0, 1);
    g.restore();

    // 右下角火漆蜡印
    g.fillStyle = cd.seal;
    g.beginPath();
    g.arc(cd.w * 0.5 - 30, cd.h * 0.5 - 30, 16, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#fde68a';
    g.lineWidth = 1.8;
    g.stroke();

    // 顶部图钉
    g.fillStyle = '#d8ad56';
    g.beginPath();
    g.arc(0, -cd.h * 0.5 + 10, 6, 0, Math.PI * 2);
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
      color: 0x9b9184,
      bumpMap: ashlarBump,
      bumpScale: 0.028,
      roughness: 0.84,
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
      roughness: 0.42,
      metalness: 0.08,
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

      // (b) 3 处木桌蜡烛 & 2 盏既有吊灯的 20 枚硬圆锥烛火 → 原位替换为柔和泪滴烛焰 + 暖光晕
      const isTableCandle = tmpW.y > 0.85 && tmpW.y < 1.35;
      const isChandelierCandle = tmpW.y > 6.1 && tmpW.y < 7.0;
      if ((isTableCandle || isChandelierCandle) && obj.parent) {
        const prevVis = obj.visible;
        obj.visible = false;
        const replacement = createSoftCandleFlame(isChandelierCandle ? 1.05 : 0.88, flameIdx * 1.17);
        replacement.position.copy(obj.position);
        replacement.position.y -= isChandelierCandle ? 0.065 : 0.055;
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
  const sparkMat = tracker.mat(new THREE.PointsMaterial({
    map: glowDiscTex || null,
    color: 0xffcc62,
    size: 0.16,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  hearthFireGroup.add(sparkPoints);

  // =========================================================================
  // 2. R5 英雄级招牌物 ①：高悬铁艺双层大吊灯增强组（零新增 PointLight！）
  //    悬于大厅正中拱顶 (0.1, 6.22, -0.35)，严格高于四机位视线并居中补全双吊灯阵列
  // =========================================================================
  const grandChandelier = new THREE.Group();
  grandChandelier.name = 'guild_hero_double_tier_chandelier';
  grandChandelier.position.set(0.1, 6.22, -0.35);
  group.add(grandChandelier);

  // 车床锻铁主轴 + 底端铁艺吊坠 + 垂吊铁链环直抵屋脊横梁
  const stemPts = [
    new THREE.Vector2(0.002, -0.58),
    new THREE.Vector2(0.065, -0.44),
    new THREE.Vector2(0.036, -0.26),
    new THREE.Vector2(0.145, -0.06),
    new THREE.Vector2(0.115, 0.14),
    new THREE.Vector2(0.065, 0.38),
    new THREE.Vector2(0.118, 0.66),
    new THREE.Vector2(0.072, 0.92),
    new THREE.Vector2(0.048, 1.32),
    new THREE.Vector2(0.002, 1.42),
  ];
  const stemMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stemPts, 16)), mats.forgedIron);
  const crownCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.025, 8, 18)), mats.brass);
  crownCollar.rotation.x = Math.PI * 0.5;
  crownCollar.position.y = 0.04;
  grandChandelier.add(stemMesh, crownCollar);

  // 铁链环直达屋脊 (y_local = 1.4..7.5 => world y = 7.6..13.7)
  const linkGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.017, 6, 12));
  const linkCount = 26;
  const linkInst = new THREE.InstancedMesh(linkGeo, mats.forgedIron, linkCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < linkCount; i++) {
    dummy.position.set(0, 1.48 + i * 0.23, 0);
    dummy.rotation.set(0, (i % 2) * (Math.PI * 0.5), 0);
    dummy.scale.set(0.82, 1.35, 0.82);
    dummy.updateMatrix();
    linkInst.setMatrixAt(i, dummy.matrix);
  }
  linkInst.instanceMatrix.needsUpdate = true;
  grandChandelier.add(linkInst);

  // 双层锻铁轮毂（下层 R=1.46 含 12 支滴蜡白烛，上层 R=0.90 含 8 支滴蜡白烛）
  const saucerGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.062, 0.028, 10));
  const candleStickGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.26, 8));
  const waxDripGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.006, 0.11, 6));
  const rivetKnobGeo = tracker.geo(new THREE.SphereGeometry(0.024, 6, 6));

  function buildChandelierTier(radius, yPos, candleCount, spokeCount, phaseOffset) {
    const rim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius, 0.055, 10, 32)),
      mats.forgedIron
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = yPos;
    const brassFillet = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius + 0.046, 0.014, 6, 32)),
      mats.brass
    );
    brassFillet.rotation.x = Math.PI * 0.5;
    brassFillet.position.y = yPos;
    grandChandelier.add(rim, brassFillet);

    // 放射辐条与斜吊铁索
    const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, radius, 6));
    spokeGeo.rotateZ(Math.PI * 0.5);
    const guyLen = Math.hypot(radius * 0.94, 1.24 - yPos);
    const guyGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, guyLen, 6));
    for (let s = 0; s < spokeCount; s++) {
      const a = (s / spokeCount) * Math.PI * 2;
      const sp = new THREE.Mesh(spokeGeo, mats.forgedIron);
      sp.position.set(Math.cos(a) * radius * 0.5, yPos, Math.sin(a) * radius * 0.5);
      sp.rotation.y = -a;
      grandChandelier.add(sp);

      const guy = new THREE.Mesh(guyGeo, mats.forgedIron);
      guy.position.set(Math.cos(a) * radius * 0.47, (yPos + 1.24) * 0.5, Math.sin(a) * radius * 0.47);
      const dx = -Math.cos(a) * radius * 0.94;
      const dy = 1.24 - yPos;
      const dz = -Math.sin(a) * radius * 0.94;
      guy.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(dx, dy, dz).normalize()
      );
      grandChandelier.add(guy);
    }

    // 滴蜡白烛 + 黄铜烛盘 + 柔和跃动暖焰精灵
    for (let c = 0; c < candleCount; c++) {
      const a = (c / candleCount) * Math.PI * 2;
      const cx = Math.cos(a) * radius;
      const cz = Math.sin(a) * radius;

      const saucer = new THREE.Mesh(saucerGeo, mats.brass);
      saucer.position.set(cx, yPos + 0.06, cz);
      const stick = new THREE.Mesh(candleStickGeo, mats.waxIvory);
      const hScale = 0.88 + (c % 3) * 0.14;
      stick.scale.set(1, hScale, 1);
      stick.position.set(cx, yPos + 0.07 + 0.13 * hScale, cz);
      const drip = new THREE.Mesh(waxDripGeo, mats.waxIvory);
      drip.position.set(cx + Math.cos(a) * 0.038, yPos + 0.16, cz + Math.sin(a) * 0.038);
      const rivet = new THREE.Mesh(rivetKnobGeo, mats.brass);
      rivet.position.set(Math.cos(a) * (radius + 0.055), yPos, Math.sin(a) * (radius + 0.055));

      const flame = createSoftCandleFlame(0.95, phaseOffset + c * 0.82);
      flame.position.set(cx, yPos + 0.07 + 0.26 * hScale, cz);
      grandChandelier.add(saucer, stick, drip, rivet, flame);
    }
  }

  buildChandelierTier(1.46, 0.0, 12, 6, 0.5);
  buildChandelierTier(0.90, 0.72, 8, 4, 2.3);

  // 3 处吊灯投射于中央绯红迎宾长毯上的柔和暖光池（glowDisc 零 PointLight！）
  const floorWarmPools = [];
  if (glowDiscTex) {
    const poolGeo = tracker.geo(new THREE.CircleGeometry(2.75, 28));
    poolGeo.rotateX(-Math.PI * 0.5);
    const poolCoords = [
      { x: -4.6, z: -0.4, scale: 0.92, baseOp: 0.17, phase: 0.4 },
      { x: 0.1, z: -0.35, scale: 1.12, baseOp: 0.21, phase: 1.7 },
      { x: 4.8, z: -0.4, scale: 0.92, baseOp: 0.17, phase: 3.1 },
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
      pMesh.position.set(pc.x, 0.036, pc.z);
      pMesh.scale.setScalar(pc.scale);
      group.add(pMesh);
      floorWarmPools.push({ mat: pMat, baseOp: pc.baseOp, phase: pc.phase });
    }
  }

  // =========================================================================
  // 3. R5 英雄级招牌物 ②：精雕委托任务木板强化架 + 悬垂铜铃 + 旁侧挂剑架 + 荣誉画框
  //    位于 (1.05, 0, -3.55)，居中衔接悬赏板(-2.2)与玛莎前台(4.8)，双侧皆留净空
  // =========================================================================
  const questRackGroup = new THREE.Group();
  questRackGroup.name = 'guild_hero_quest_rack';
  questRackGroup.position.set(1.05, 0, -3.55);
  questRackGroup.rotation.y = -0.10;
  group.add(questRackGroup);

  questRackGroup.add(H.createContactShadowDecal(tracker, {
    w: 2.15,
    d: 1.08,
    opacity: 0.46,
    shape: 'rect',
    y: 0.009,
  }));

  // 雕花立柱、粗石柱础、斜撑与铜边小雨檐
  [-0.78, 0.78].forEach((px) => {
    const stoneFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.22, 0.64)), mats.stoneBase);
    stoneFoot.position.set(px, 0.11, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.52, 0.14)), mats.darkOak);
    post.position.set(px, 1.38, 0);
    post.castShadow = true;
    const ironCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.10, 0.18)), mats.forgedIron);
    ironCollar.position.set(px, 0.42, 0);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 10, 8)), mats.brass);
    finial.position.set(px, 2.70, 0);
    questRackGroup.add(stoneFoot, post, ironCollar, finial);
  });

  const rackBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 1.78, 0.10)), mats.darkOak);
  rackBack.position.set(0, 1.62, 0);
  rackBack.castShadow = true;
  const rackLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.09, 0.28)), mats.warmOak);
  rackLedge.position.set(0, 0.72, 0.07);
  const rackHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.14, 0.34)), mats.darkOak);
  rackHeader.position.set(0, 2.58, 0.04);
  const rackEave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.07, 0.46)), mats.copper);
  rackEave.position.set(0, 2.72, 0.10);
  rackEave.rotation.x = 0.24;
  questRackGroup.add(rackBack, rackLedge, rackHeader, rackEave);

  // 高精细火漆委托单木板面
  const questRackTex = createQuestRackBoardTex(THREE, tracker);
  const questRackFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.38, 1.66)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: questRackTex, roughness: 0.74 }))
  );
  questRackFace.position.set(0, 1.62, 0.058);
  questRackGroup.add(questRackFace);

  // 3D 立体红火漆图钉 + 轻微翘起的羊皮委托角片
  const waxSealCoords = [
    [-0.14, 1.70], [0.50, 1.66], [-0.10, 1.06], [0.48, 1.04],
  ];
  const sealGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, 0.018, 10));
  sealGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < waxSealCoords.length; i++) {
    const [sx, sy] = waxSealCoords[i];
    const seal = new THREE.Mesh(sealGeo, mats.waxRed);
    seal.position.set(sx, sy, 0.068);
    questRackGroup.add(seal);
  }

  // 右上角悬垂锻铁钩与接单小铜铃（[E] 交互时轻晃鸣响）
  const rackHook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.04, 0.04)), mats.forgedIron);
  rackHook.position.set(0.96, 2.38, 0.06);
  const rackBellPivot = new THREE.Group();
  rackBellPivot.position.set(1.08, 2.36, 0.06);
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
  questAura.position.set(0, 1.65, 0.25);
  questAura.scale.set(2.1, 2.1, 1);
  questRackGroup.add(questAura);

  // 旁侧冒险者挂剑架（(2.04, 0, -3.18)，陈列双柄精钢长剑与革鞘）
  const swordRack = new THREE.Group();
  swordRack.position.set(2.04, 0, -3.18);
  swordRack.rotation.y = -0.32;
  swordRack.add(H.createContactShadowDecal(tracker, { w: 0.96, d: 0.62, opacity: 0.42, shape: 'rect', y: 0.009 }));
  [-0.32, 0.32].forEach((sx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 1.18, 0.28)), mats.darkOak);
    leg.position.set(sx, 0.59, 0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.08, 0.42)), mats.forgedIron);
    foot.position.set(sx, 0.04, 0);
    swordRack.add(leg, foot);
  });
  const srBarTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.06, 0.08)), mats.warmOak);
  srBarTop.position.set(0, 0.96, 0);
  const srBarBot = srBarTop.clone();
  srBarBot.position.y = 0.28;
  swordRack.add(srBarTop, srBarBot);
  // 两柄斜倚长剑（剑刃、护手、皮革剑柄、黄铜配重球）
  [-0.14, 0.14].forEach((swx, idx) => {
    const sw = new THREE.Group();
    sw.position.set(swx, 0.68, 0.08);
    sw.rotation.x = -0.14;
    sw.rotation.z = idx === 0 ? 0.05 : -0.06;
    const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.02, 0.016)), mats.steel);
    blade.position.y = -0.12;
    const guard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.032, 0.04)), mats.brass);
    guard.position.y = 0.39;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.02, 0.22, 8)), mats.leather);
    grip.position.y = 0.51;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), mats.brass);
    pommel.position.y = 0.64;
    sw.add(blade, guard, grip, pommel);
    swordRack.add(sw);
  });
  group.add(swordRack);

  // 2 幅巴洛克描金框公会荣誉画作/北境山林舆图（H.createOrnateFramePainting，withPointLight: false）
  const ornatePaintings = [];
  const wallFrameSpecs = [
    { x: -14.2, y: 2.58, z: -5.88, w: 1.28, h: 1.04, subject: 'alpine', seed: 11 },
    { x: 14.3, y: 2.58, z: -5.88, w: 1.28, h: 1.04, subject: 'estate', seed: 19 },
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

  const tabletop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.60, 0.58, 0.065, 28)), mats.warmOak);
  tabletop.position.y = 0.752;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  const tableRimIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.602, 0.015, 8, 32)), mats.forgedIron);
  tableRimIron.rotation.x = Math.PI * 0.5;
  tableRimIron.position.y = 0.756;
  heroTableGroup.add(footRing, tabletop, tableRimIron);

  const tableSurfaceY = 0.785;

  // 两侧车床木腿圆凳（各配接触阴影）
  const stoolLegGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.44, 8));
  const stoolSeatGeo = tracker.geo(new THREE.CylinderGeometry(0.21, 0.19, 0.05, 16));
  const stoolRingGeo = tracker.geo(new THREE.TorusGeometry(0.145, 0.01, 6, 16));
  stoolRingGeo.rotateX(Math.PI * 0.5);

  function buildOakStool(lx, lz) {
    const sg = new THREE.Group();
    sg.position.set(lx, 0, lz);
    sg.add(H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.38, y: 0.009 }));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const leg = new THREE.Mesh(stoolLegGeo, mats.darkOak);
      leg.position.set(Math.cos(a) * 0.13, 0.22, Math.sin(a) * 0.13);
      leg.rotation.z = Math.cos(a) * 0.10;
      leg.rotation.x = -Math.sin(a) * 0.10;
      sg.add(leg);
    }
    const seat = new THREE.Mesh(stoolSeatGeo, mats.warmOak);
    seat.position.y = 0.455;
    seat.castShadow = true;
    const rung = new THREE.Mesh(stoolRingGeo, mats.forgedIron);
    rung.position.y = 0.16;
    sg.add(seat, rung);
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

  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.036, 0.065, 10)), mats.forgedIron);
  inkBottle.position.set(0.24, tableSurfaceY + 0.033, -0.26);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.24, 5)), mats.waxIvory);
  quillShaft.position.set(0.26, tableSurfaceY + 0.14, -0.26);
  quillShaft.rotation.z = -0.34;
  heroTableGroup.add(inkBottle, quillShaft);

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
  // 5. R5 辅助灯具：2 盏落地雕花锻铁烛台（H.createCarvedLanternPost，withLight: false）
  // =========================================================================
  const lanternPosts = [];
  const lanternSpecs = [
    { x: -4.45, z: -2.55, ry: 0.12 },
    { x: 7.55, z: -2.65, ry: -0.14 },
  ];
  const lPoolGeo = tracker.geo(new THREE.CircleGeometry(1.18, 20));
  lPoolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: 2.38,
      style: 'standing',
      color: 0xffcf78,
      ironColor: 0x22262f,
      goldTrim: true,
      withLight: false, // 严格零新增 PointLight
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    post.rotation.y = ls.ry;
    group.add(post);

    let pMat = null;
    if (glowDiscTex) {
      pMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowDiscTex,
        color: 0xffcf78,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const pool = new THREE.Mesh(lPoolGeo, pMat);
      pool.position.set(ls.x, 0.014, ls.z);
      group.add(pool);
    }
    lanternPosts.push({ post, poolMat: pMat, phase: i * 1.9 });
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

  // 墙角橡木酒桶组（吧台旁、地图墙左缘、西南休憩角）
  group.add(
    buildOakBarrel(-12.45, -3.72, 1.0),
    buildOakBarrel(-11.72, -3.98, 0.92),
    buildOakBarrel(-12.12, -3.86, 0.62, { addShadow: false, y: 0.92 }),
    buildOakBarrel(9.05, -4.85, 0.98),
    buildOakBarrel(8.38, -5.05, 0.86),
    buildOakBarrel(-8.55, 3.18, 0.96)
  );
  // 西南角橡木桶顶放一只锡杯作烟火点缀
  const cornerMug = buildPewterTankard(-8.55, 3.18, 0.8, false);
  cornerMug.position.y = 0.90 * 0.96;
  group.add(cornerMug);

  // 垂挂常春藤/干花壁挂花槽（二层木栏前）+ 东西门侧橡木绿植花桶（H.createLayeredFoliageCluster）
  const foliageItems = [];
  const planterBoxGeo = tracker.geo(new THREE.BoxGeometry(1.08, 0.24, 0.32));
  const planterXs = [-11.5, -8.8, 2.4, 8.2, 13.6];
  for (let i = 0; i < planterXs.length; i++) {
    const px = planterXs[i];
    const pg = new THREE.Group();
    pg.position.set(px, 5.10, -4.08);
    const box = new THREE.Mesh(planterBoxGeo, mats.darkOak);
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.05, 0.35)), mats.forgedIron);
    strap.position.y = -0.05;
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.98,
      height: 0.86,
      depth: 0.22,
      layers: 5,
      seed: 121 + i * 17,
      swayAmp: 0.032,
      withShadow: false,
    });
    vine.position.set(0, 0.04, 0.14);
    const bushTop = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: i % 2 === 0 ? 'frostBloom' : 'rose',
      width: 0.96,
      height: 0.42,
      depth: 0.32,
      layers: 5,
      seed: 211 + i * 19,
      swayAmp: 0.022,
      withShadow: false,
    });
    bushTop.position.set(0, 0.10, 0.02);
    pg.add(box, strap, vine, bushTop);
    group.add(pg);
    foliageItems.push(vine, bushTop);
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

  // 自然地面散落细节（H.createGroundScatterCluster，严格避开 0.03m 高中央地毯）
  const scatterClusters = [];
  const scatterSpecs = [
    // 委托板与任务架脚下飘落的过期羊皮委托单与火漆信封
    { x: -1.85, z: -3.55, opts: { type: 'papers', count: 8, width: 2.6, depth: 0.95, scale: 0.88, color: 0x9b1c24, y: 0.016, seed: 401 } },
    { x: 0.98, z: -2.85, opts: { type: 'letters', count: 6, width: 1.6, depth: 0.82, scale: 0.84, color: 0xb91c1c, y: 0.016, seed: 409 } },
    // 粗石壁炉石台前沿炭灰碎石
    { x: -6.4, z: -3.92, opts: { type: 'stones', count: 16, width: 3.1, depth: 0.65, scale: 0.68, color: 0x5c554e, y: 0.012, seed: 419 } },
    // 正门与北林出击门内侧鞋底带进来的澄岚落叶（严避中央地毯）
    { x: -13.75, z: 2.28, opts: { type: 'leaves', count: 16, width: 2.8, depth: 0.88, scale: 0.84, seed: 431 } },
    { x: 13.75, z: -1.45, opts: { type: 'leaves', count: 14, width: 2.4, depth: 0.86, scale: 0.82, seed: 443 } },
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
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push(mk);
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
      if (sparkLife[i] <= 0 || sArr[i3 + 1] > 3.05) {
        resetSpark(i, false);
        continue;
      }
      const ph = sparkPhase[i];
      sArr[i3] += (sparkVel[i3] + Math.sin(elapsed * 3.8 + ph) * 0.26) * safeDt;
      sArr[i3 + 1] += sparkVel[i3 + 1] * safeDt;
      sArr[i3 + 2] += (sparkVel[i3 + 2] + Math.cos(elapsed * 2.9 + ph) * 0.12) * safeDt;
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

    // 8d. 落地锻铁烛台、巴洛克荣誉画框、茶具热气与账本书签更新
    for (let i = 0; i < lanternPosts.length; i++) {
      const lp = lanternPosts[i];
      lp.post.update(elapsed + lp.phase, indoorEnv);
      if (lp.poolMat) {
        const flk = 0.90 + 0.10 * Math.sin(elapsed * 6.2 + lp.phase);
        lp.poolMat.opacity = Math.min(0.36, (0.14 + dusk * 0.08 + night * 0.12) * flk);
      }
    }

    for (let i = 0; i < ornatePaintings.length; i++) {
      ornatePaintings[i].update(elapsed + i * 0.6, indoorEnv);
    }

    teaSteamClock += safeDt * (1.0 + fxState.ledgerPulse * 0.9);
    marthaTeaSet.update(teaSteamClock);
    guildLedger.update(elapsed);

    // 8e. 绿植微摆、地面散落物与交互光印更新
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, indoorEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, indoorEnv);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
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
    lanternPosts.length = 0;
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
