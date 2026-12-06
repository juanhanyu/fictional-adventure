/**
 * js/world3d/layers/northwind_tavern/props.js
 * 北风堡炉火酒馆（northwind_tavern）— 英雄物品景、烟火微细节、动态呼吸与微交互层（R5 + R6 + R7 + R8）
 *
 * 核心职责：
 * 1. 可逆替换粗糙占位：隐藏原壁炉硬圆锥火焰、窗台方盒冬青枝、炉架倒锥草药束（dispose() 100% 复原），
 *    原位替换为多层 GLSL 炙烤炽焰火舌、层次松枝冬青花簇与捆绳干香草束。
 * 2. R5 三组英雄级核心细致物品景：
 *    ① 壁炉炙烤暖火与 LatheGeometry 铸铁双耳大炖锅（GLSL 滚沸炖汤 + 锻铁悬架 + 跃动炽焰 + 袅袅热气）；
 *    ② 热麦酒与炖锅橡木长桌（黄金构图位 (-2.35, 0, 1.92)：泡沫麦酒杯、铁皮炖汤钵、热麦包盘、三头烛台、
 *       H.createTeaServiceSet 雪瓷热茶变体、H.createDetailedBookstack 旅人账簿、H.createCarvedLanternPost 暖灯）；
 *    ③ 悬壁北风堡银狼铁木盾牌与交叉佩剑 + H.createOrnateFramePainting 赫兰雪原狩猎油画
 *       + CanvasTexture 手绘「北风堡悬赏与热汤菜单板」（带安全 document 防护）。
 * 3. R6 + R7：松枝花环与干香草束、木屑/酒单/雪碴散落、靠墙铜箍橡木酒桶、酒馆暖金光尘与全动态呼吸。
 * 4. R8：新增 2 处原著第三卷北风堡风情 [E] 微交互（炉边热麦酒炖锅长桌 / 悬壁北境银狼盾）。
 * 5. 严格零 import、零新增 PointLight、绝不托管 worldTex 共享贴图、明亮通透日系奇幻色彩、零每帧 GC。
 */

const ALE_TABLE_LINES = [
  '掀开铁皮炖锅盖子，滚烫的鹿肉根茎汤裹着迷迭香扑面而来。木杯里的热麦酒顶着一层绵密乳白泡沫，喝前先捂一捂冰凉的指尖。',
  '长桌角落摊着旅人留下的北境行军图与雪瓷热茶杯——茶壶里泡着微甜的干果红茶，在这座暴雪围城的小酒馆里，难得偷得片刻松快。',
  '烤得外壳酥脆的黑麦圆包旁放着切好的奶酪块。炉火烤得背脊发暖，若是外头没有风崖和峡谷等着，真想就这么坐到雪停。',
];

const WOLF_SHIELD_LINES = [
  '墙上那面铁包边橡木鸢盾早已磨出几道深浅剑痕，盾心的银狼徽记却擦得发亮——听老板说，那是早年驻守赫兰北线的老佣兵团留下的。',
  '壁炉火光掠过盾后交叉的长剑，剑脊映出清冷微光。刚才邻桌的斥候压低声音念叨，说冰封峡谷北口近来总能听见古怪的风啸声。',
  '伸手轻拂盾缘的银铆钉，铁木上还留着淡淡松脂与烟火气。北境佣兵们总爱把旧盾挂在炉火边，权当作给后来人的平安符。',
];

/** 多层有机流动暖琥珀火舌着色器（NormalBlending 保留明暗层次，色调严格控制于深炭红 #8F1C06 -> 暖琥珀 #FF9E3D -> 柔金 #FFB85C，绝不发死白！） */
function createHearthFlameShaderMat(THREE, tracker, seed = 0) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uBoost: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float tip = uv.y * uv.y;
        p.x += sin(uTime * 6.8 + uv.y * 5.8 + uSeed) * 0.075 * tip;
        p.z += cos(uTime * 5.6 + uv.y * 4.8 + uSeed * 1.7) * 0.048 * tip;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      uniform float uBoost;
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
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.12 + vec2(7.3, 11.1);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float t = uTime;
        // 卷曲上升的湍流扰动（将平滑圆锥拆解为多股灵动舔舐火舌）
        float n1 = fbm(vec2(uv.x * 3.8 + uSeed, uv.y * 3.2 - t * 2.8));
        float n2 = fbm(vec2(uv.x * 7.6 - uSeed * 1.4 + (n1 - 0.5) * 1.2, uv.y * 6.4 - t * 4.8));
        float turb = n1 * 0.55 + n2 * 0.45;

        // 三股分离舔舐火舌轮廓（左/中/右错峰跃动，彻底告别平滑三角锥！）
        float sway = (turb - 0.5) * 0.28 * pow(uv.y, 0.8);
        float x0 = uv.x + sway;
        float wMain = mix(0.24, 0.03, pow(uv.y, 0.78)) * (0.78 + 0.44 * n2);
        float tMain = smoothstep(wMain, wMain * 0.14, abs(x0 - 0.50)) * smoothstep(0.98, 0.62, uv.y + (n1 - 0.5) * 0.24);

        float wL = mix(0.18, 0.02, pow(uv.y, 0.72)) * (0.74 + 0.48 * n1);
        float tLeft = smoothstep(wL, wL * 0.16, abs(x0 - 0.27 - sin(t * 5.2 + uSeed) * 0.04 * uv.y)) * smoothstep(0.76, 0.42, uv.y + (n2 - 0.5) * 0.22);

        float wR = mix(0.18, 0.02, pow(uv.y, 0.72)) * (0.74 + 0.48 * n2);
        float tRight = smoothstep(wR, wR * 0.16, abs(x0 - 0.73 + cos(t * 4.7 + uSeed) * 0.04 * uv.y)) * smoothstep(0.80, 0.44, uv.y + (n1 - 0.5) * 0.22);

        float body = clamp(max(tMain, max(tLeft * 0.92, tRight * 0.92)), 0.0, 1.0);
        // 内部涡旋镂空层次 + 左右及底缘柔和衰减（杜绝任何平面边界硬切）
        float carve = smoothstep(0.22, 0.78, turb + (1.0 - uv.y) * 0.42);
        float edgeSoft = smoothstep(0.0, 0.11, uv.x) * smoothstep(1.0, 0.89, uv.x) * smoothstep(0.0, 0.14, uv.y);
        float mask = body * carve * edgeSoft;

        // 克制柔暖四阶火色：深焰红 #8C1E06 -> 暖橘 #E05614 -> 柔暖琥珀 #FF9E3D -> 焰心 #FFB85C（严禁发死白！）
        float coreDist = length((vec2(x0, uv.y) - vec2(0.5, 0.22)) * vec2(2.3, 1.55));
        float innerCore = smoothstep(0.62, 0.06, coreDist) * smoothstep(0.32, 0.76, n2);
        vec3 cEdge = vec3(0.56, 0.12, 0.03);
        vec3 cMid  = vec3(0.92, 0.38, 0.09);
        vec3 cAmb  = vec3(1.00, 0.62, 0.24); // #FF9E3D
        vec3 cCore = vec3(1.00, 0.72, 0.36); // #FFB85C

        float grad = clamp(mask * 0.85 + (1.0 - uv.y) * 0.28 + (n2 - 0.45) * 0.32, 0.0, 1.0);
        vec3 col = mix(cEdge, cMid, smoothstep(0.08, 0.48, grad));
        col = mix(col, cAmb, smoothstep(0.45, 0.82, grad));
        col = mix(col, cCore, innerCore * 0.72);
        col *= clamp(0.86 + 0.16 * uBoost, 0.82, 1.05);

        float alpha = clamp(mask * (0.78 + 0.14 * n2) * min(1.05, uBoost), 0.0, 0.88);
        if (alpha < 0.03) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** 铸铁炖锅滚沸浓汤 GLSL 着色器（压暗浓郁焦褐炖鹿肉高汤 + 漂浮炖肉/胡萝卜/香草微粒纹理，绝不发亮橘！） */
function createSimmeringStewShaderMat(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 1.0 },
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
      uniform float uHeat;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.7, 289.3))) * 43758.5453);
      }
      float vnoise(vec2 p) {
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
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float swirl = vnoise(vec2(p.x * 3.8 + sin(uTime * 0.45) * 0.35, p.y * 3.8 + cos(uTime * 0.38) * 0.35));

        // 压暗浓郁醇厚炖肉高汤色（边缘深焦褐 -> 锅心醇厚琥珀酱汁）
        vec3 deepStew   = vec3(0.16, 0.06, 0.02);
        vec3 richBroth  = vec3(0.38, 0.15, 0.048);
        vec3 oilSheen   = vec3(0.56, 0.27, 0.09);
        vec3 col = mix(richBroth, deepStew, smoothstep(0.18, 0.96, r));
        col = mix(col, oilSheen, smoothstep(0.52, 0.86, swirl) * 0.42 * (1.0 - r * 0.4));

        // 浮沉深褐炖肉纹理斑与碎迷迭香绿叶微点
        vec2 rotP = vec2(
          p.x * cos(uTime * 0.14) - p.y * sin(uTime * 0.14),
          p.x * sin(uTime * 0.14) + p.y * cos(uTime * 0.14)
        );
        float meatMask = smoothstep(0.68, 0.82, vnoise(rotP * 6.5 + vec2(2.1, 4.7))) * (1.0 - smoothstep(0.65, 0.92, r));
        float herbMask = smoothstep(0.76, 0.88, vnoise(rotP * 11.0 + vec2(9.3, 1.4))) * (1.0 - smoothstep(0.70, 0.94, r));
        col = mix(col, vec3(0.18, 0.065, 0.025), meatMask * 0.65);
        col = mix(col, vec3(0.14, 0.28, 0.12), herbMask * 0.72);

        // 克制慢炖翻滚微泡环（柔暖焦糖高光，不过曝）
        float bubbles = 0.0;
        for (int i = 0; i < 4; i++) {
          float fi = float(i);
          vec2 cell = vec2(cos(fi * 2.1 + 0.4), sin(fi * 2.7 + 0.9)) * (0.20 + fi * 0.12);
          float cycle = fract(uTime * (0.55 + fi * 0.15) + fi * 0.31);
          float rad = 0.025 + cycle * 0.095;
          float d = length(p - cell);
          float ring = smoothstep(0.022, 0.0, abs(d - rad)) * (1.0 - cycle);
          bubbles += ring;
        }
        col += vec3(0.68, 0.42, 0.18) * bubbles * 0.44 * min(1.15, uHeat);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
}

/** 丝缕状轻盈渐隐热气烟雾 GLSL 着色器（程序化卷曲细烟缕 + 首尾及边缘柔和消散，禁止硬边圆球/白片！） */
function createPropWispySteamShaderMat(THREE, tracker, { seed = 0.0, opacity = 0.18 } = {}) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uOpacity: { value: opacity },
      uSpeed: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float h = uv.y;
        p.x += sin(uTime * 1.45 + h * 4.4 + uSeed) * 0.048 * h;
        p.z += cos(uTime * 1.15 + h * 3.8 + uSeed * 1.5) * 0.036 * h;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      uniform float uOpacity;
      uniform float uSpeed;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p = p * 2.08 + vec2(4.7, 9.1);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float t = uTime * (0.50 * uSpeed);
        float n1 = fbm(vec2(uv.x * 3.6 + uSeed, uv.y * 2.8 - t * 1.2));
        float n2 = fbm(vec2(uv.x * 6.8 - uSeed * 1.3, uv.y * 4.4 - t * 1.8));
        float curl = (n1 - 0.5) * 0.24 * (0.25 + 0.75 * uv.y);

        float w1 = mix(0.046, 0.132, uv.y);
        float s1x = 0.50 + sin(uv.y * 5.6 - t * 2.2 + uSeed) * (0.06 + 0.09 * uv.y) + curl;
        float st1 = exp(-pow((uv.x - s1x) / w1, 2.0));

        float w2 = mix(0.036, 0.112, uv.y);
        float s2x = 0.36 + cos(uv.y * 6.8 - t * 2.5 + uSeed * 1.8) * (0.05 + 0.08 * uv.y) - curl * 0.78;
        float st2 = exp(-pow((uv.x - s2x) / w2, 2.0)) * 0.72;

        float w3 = mix(0.034, 0.104, uv.y);
        float s3x = 0.64 + sin(uv.y * 6.2 - t * 2.0 + uSeed * 2.4 + 1.2) * (0.05 + 0.08 * uv.y) + curl * 0.68;
        float st3 = exp(-pow((uv.x - s3x) / w3, 2.0)) * 0.62;

        float wisps = clamp(st1 + st2 + st3, 0.0, 1.0) * smoothstep(0.24, 0.78, n1 * 0.55 + n2 * 0.45 + 0.22);
        float vFade = smoothstep(0.0, 0.24, uv.y) * pow(smoothstep(1.0, 0.16, uv.y), 1.45);
        float hFade = pow(smoothstep(0.0, 0.22, uv.x) * smoothstep(1.0, 0.78, uv.x), 1.5);
        float alpha = wisps * vFade * hFade * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(vec3(1.0, 0.955, 0.89), clamp(alpha, 0.0, 0.28));
      }
    `,
  }));
}

/** 焦黑碳化薪柴贴图对（乌黑碳化裂皮 + 仅细缝露出深暗红余烬，彻底告别发光亮橘香肠木！） */
function createPropCharredLogTex(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return { map: null, emissiveMap: null };
  const cCol = document.createElement('canvas');
  const cEm = document.createElement('canvas');
  cCol.width = 256; cCol.height = 256;
  cEm.width = 256; cEm.height = 256;
  const gCol = cCol.getContext('2d');
  const gEm = cEm.getContext('2d');
  if (!gCol || !gEm) return { map: null, emissiveMap: null };

  gCol.fillStyle = '#19110d';
  gCol.fillRect(0, 0, 256, 256);
  gEm.fillStyle = '#000000';
  gEm.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 14) {
    gCol.fillStyle = (x % 28 === 0) ? '#261913' : '#140d0a';
    gCol.fillRect(x, 0, 11, 256);
    if (x > 44 && x < 212 && (x % 28 === 0)) {
      gEm.strokeStyle = 'rgba(208, 62, 14, 0.80)';
      gEm.lineWidth = 2.0;
      gEm.beginPath();
      gEm.moveTo(x + 11, 64);
      gEm.lineTo(x + 12, 192);
      gEm.stroke();
    }
  }
  for (let y = 26; y < 236; y += 22) {
    gCol.strokeStyle = 'rgba(8, 5, 3, 0.82)';
    gCol.lineWidth = 2.4;
    gCol.beginPath(); gCol.moveTo(0, y); gCol.lineTo(256, y + ((y % 44) - 22) * 0.18); gCol.stroke();
    if (y > 76 && y < 184) {
      gEm.strokeStyle = 'rgba(168, 36, 8, 0.56)';
      gEm.lineWidth = 1.6;
      gEm.beginPath(); gEm.moveTo(52, y); gEm.lineTo(204, y + 3); gEm.stroke();
    }
  }

  const map = new THREE.CanvasTexture(cCol);
  const emissiveMap = new THREE.CanvasTexture(cEm);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.needsUpdate = true;
  emissiveMap.needsUpdate = true;
  return { map: tracker.tex(map), emissiveMap: tracker.tex(emissiveMap) };
}

/** 安全构建手绘质感北境银狼纹章盾面 CanvasTexture（深皇家蓝 + 银金卷草饰边 + 多层次写实毛发狼首） */
function createWolfCrestTex(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');

  // 1. 深邃皇家蓝釉质盾底（中心微亮径向光泽 + 细微垂直盾木纹理）
  const bg = g.createRadialGradient(256, 224, 34, 256, 256, 320);
  bg.addColorStop(0.0, '#1d4ea3');
  bg.addColorStop(0.48, '#13326b');
  bg.addColorStop(0.84, '#0c2048');
  bg.addColorStop(1.0, '#07142e');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);

  g.strokeStyle = 'rgba(205, 232, 255, 0.05)';
  g.lineWidth = 2;
  for (let x = 18; x < 512; x += 22) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 512);
    g.stroke();
  }

  // 2. 银白卷草暗纹与北境八芒星背光（烘托狼首主视觉）
  g.save();
  g.translate(256, 248);
  const aura = g.createRadialGradient(0, -10, 20, 0, 0, 210);
  aura.addColorStop(0, 'rgba(147, 197, 253, 0.28)');
  aura.addColorStop(0.65, 'rgba(56, 189, 248, 0.08)');
  aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
  g.fillStyle = aura;
  g.beginPath();
  g.arc(0, 0, 210, 0, Math.PI * 2);
  g.fill();

  // 柔和银蓝放射光芒线
  g.strokeStyle = 'rgba(186, 230, 253, 0.18)';
  g.lineWidth = 2;
  for (let r = 0; r < 16; r++) {
    const a = (r / 16) * Math.PI * 2;
    const len = r % 2 === 0 ? 196 : 148;
    g.beginPath();
    g.moveTo(Math.cos(a) * 44, Math.sin(a) * 44);
    g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    g.stroke();
  }

  // 3. 银金双层纹章卷草边框
  g.strokeStyle = '#d4af5c';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(0, 2, 192, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = 'rgba(218, 236, 255, 0.55)';
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(0, 2, 180, 0, Math.PI * 2);
  g.stroke();

  // 4. 多层次写实绘法银霜巨狼首（暗钢底影 -> 银灰颈鬃 -> 颊毛簇 -> 霜白额梁与吻部 -> 凛冽冰瞳）
  // 4a. 外层暗蓝钢灰轮廓底影与竖耳
  const baseFurGrad = g.createLinearGradient(0, -140, 0, 155);
  baseFurGrad.addColorStop(0, '#64748b');
  baseFurGrad.addColorStop(0.5, '#475569');
  baseFurGrad.addColorStop(1, '#1e293b');
  g.fillStyle = baseFurGrad;
  g.beginPath();
  g.moveTo(-74, -138);
  g.quadraticCurveTo(-48, -108, -28, -76);
  g.quadraticCurveTo(0, -88, 28, -76);
  g.quadraticCurveTo(48, -108, 74, -138);
  g.quadraticCurveTo(86, -84, 88, -36);
  g.quadraticCurveTo(126, -12, 118, 18);
  g.quadraticCurveTo(106, 36, 86, 48);
  g.quadraticCurveTo(96, 80, 62, 102);
  g.quadraticCurveTo(42, 134, 0, 152);
  g.quadraticCurveTo(-42, 134, -62, 102);
  g.quadraticCurveTo(-96, 80, -86, 48);
  g.quadraticCurveTo(-106, 36, -118, 18);
  g.quadraticCurveTo(-126, -12, -88, -36);
  g.quadraticCurveTo(-86, -84, -74, -138);
  g.closePath();
  g.fill();

  // 4b. 中层银灰鬃毛与立体脸颊分面
  const midFurGrad = g.createLinearGradient(0, -116, 0, 134);
  midFurGrad.addColorStop(0, '#dbeafe');
  midFurGrad.addColorStop(0.45, '#94a3b8');
  midFurGrad.addColorStop(1, '#475569');
  g.fillStyle = midFurGrad;
  g.beginPath();
  g.moveTo(-64, -118);
  g.quadraticCurveTo(-36, -86, -20, -64);
  g.quadraticCurveTo(0, -74, 20, -64);
  g.quadraticCurveTo(36, -86, 64, -118);
  g.quadraticCurveTo(72, -64, 72, -26);
  g.quadraticCurveTo(106, -4, 98, 20);
  g.quadraticCurveTo(80, 38, 66, 54);
  g.quadraticCurveTo(56, 98, 0, 134);
  g.quadraticCurveTo(-56, 98, -66, 54);
  g.quadraticCurveTo(-80, 38, -98, 20);
  g.quadraticCurveTo(-106, -4, -72, -26);
  g.quadraticCurveTo(-72, -64, -64, -118);
  g.closePath();
  g.fill();

  // 双耳内侧暖暗灰绒影
  [-1, 1].forEach((s) => {
    g.fillStyle = '#1e293b';
    g.beginPath();
    g.moveTo(s * 60, -112);
    g.quadraticCurveTo(s * 42, -74, s * 34, -56);
    g.quadraticCurveTo(s * 54, -56, s * 62, -68);
    g.closePath();
    g.fill();
  });

  // 4c. 霜雪亮白额心、颊侧亮毛与立体鼻梁高光
  const lightFurGrad = g.createLinearGradient(0, -66, 0, 118);
  lightFurGrad.addColorStop(0, '#f8fafc');
  lightFurGrad.addColorStop(0.55, '#e2e8f0');
  lightFurGrad.addColorStop(1, '#cbd5e1');
  g.fillStyle = lightFurGrad;
  g.beginPath();
  g.moveTo(0, -66);
  g.quadraticCurveTo(36, -54, 48, -14);
  g.quadraticCurveTo(78, 8, 66, 44);
  g.quadraticCurveTo(42, 84, 24, 108);
  g.quadraticCurveTo(0, 124, -24, 108);
  g.quadraticCurveTo(-42, 84, -66, 44);
  g.quadraticCurveTo(-78, 8, -48, -14);
  g.quadraticCurveTo(-36, -54, 0, -66);
  g.closePath();
  g.fill();

  // 额头深银蓝眉弓阴影（塑造立体颅骨转折）
  g.fillStyle = 'rgba(30, 58, 108, 0.42)';
  g.beginPath();
  g.moveTo(-48, -32);
  g.quadraticCurveTo(-16, -24, 0, -4);
  g.quadraticCurveTo(16, -24, 48, -32);
  g.quadraticCurveTo(22, -48, 0, -42);
  g.quadraticCurveTo(-22, -48, -48, -32);
  g.closePath();
  g.fill();

  // 4d. 细密手绘毛发笔触（径向短笔刷勾勒狼鬃层次）
  g.lineCap = 'round';
  for (let side = -1; side <= 1; side += 2) {
    g.strokeStyle = 'rgba(241, 245, 249, 0.72)';
    g.lineWidth = 3;
    [
      [side * 24, -46, side * 52, -26],
      [side * 34, -18, side * 86, 4],
      [side * 42, 12, side * 88, 32],
      [side * 38, 42, side * 72, 68],
      [side * 24, 72, side * 48, 102],
    ].forEach(([x0, y0, x1, y1]) => {
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 6, x1, y1);
      g.stroke();
    });
    g.strokeStyle = 'rgba(30, 41, 59, 0.52)';
    g.lineWidth = 2.4;
    [
      [side * 44, -2, side * 96, 16],
      [side * 46, 28, side * 78, 52],
      [side * 28, 60, side * 54, 92],
    ].forEach(([x0, y0, x1, y1]) => {
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    });
  }

  // 4e. 立体鼻梁亮脊与吻部结构
  g.fillStyle = '#f8fafc';
  g.beginPath();
  g.moveTo(-14, -16);
  g.lineTo(14, -16);
  g.lineTo(22, 62);
  g.lineTo(0, 74);
  g.lineTo(-22, 62);
  g.closePath();
  g.fill();

  // 暗影鼻侧沟
  g.strokeStyle = 'rgba(30, 41, 59, 0.45)';
  g.lineWidth = 3.5;
  [-1, 1].forEach((s) => {
    g.beginPath();
    g.moveTo(s * 14, -12);
    g.quadraticCurveTo(s * 20, 26, s * 22, 62);
    g.stroke();
  });

  // 4f. 锐利冰蓝狼瞳（深黑眼眶 + 发光寒青虹膜 + 纯白眼神高光）
  [-1, 1].forEach((s) => {
    g.fillStyle = '#0f172a';
    g.beginPath();
    g.moveTo(s * 54, -22);
    g.quadraticCurveTo(s * 34, -26, s * 16, -6);
    g.quadraticCurveTo(s * 34, 4, s * 54, -10);
    g.closePath();
    g.fill();

    const eyeGrad = g.createRadialGradient(s * 34, -11, 2, s * 34, -11, 15);
    eyeGrad.addColorStop(0, '#e0f2fe');
    eyeGrad.addColorStop(0.45, '#38bdf8');
    eyeGrad.addColorStop(1, '#0369a1');
    g.fillStyle = eyeGrad;
    g.beginPath();
    g.moveTo(s * 48, -17);
    g.quadraticCurveTo(s * 34, -20, s * 21, -8);
    g.quadraticCurveTo(s * 34, -1, s * 48, -11);
    g.closePath();
    g.fill();

    g.fillStyle = '#090d16';
    g.beginPath();
    g.ellipse(s * 34, -11, 2.8, 5.2, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(s * 31, -14, 2.2, 0, Math.PI * 2);
    g.fill();
  });

  // 4g. 精致深墨色雕塑鼻头与下颌线（完全暴露在盾面中心，零凸脐遮挡！）
  const noseGrad = g.createLinearGradient(0, 62, 0, 96);
  noseGrad.addColorStop(0, '#334155');
  noseGrad.addColorStop(0.4, '#0f172a');
  noseGrad.addColorStop(1, '#020617');
  g.fillStyle = noseGrad;
  g.beginPath();
  g.moveTo(-21, 68);
  g.quadraticCurveTo(0, 58, 21, 68);
  g.quadraticCurveTo(16, 86, 0, 96);
  g.quadraticCurveTo(-16, 86, -21, 68);
  g.closePath();
  g.fill();

  // 鼻尖柔和高光与吻线
  g.fillStyle = 'rgba(226, 232, 240, 0.35)';
  g.beginPath();
  g.ellipse(0, 68, 10, 3.5, 0, 0, Math.PI * 2);
  g.fill();

  g.strokeStyle = '#1e293b';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(0, 95);
  g.lineTo(0, 110);
  g.moveTo(-28, 108);
  g.quadraticCurveTo(0, 118, 28, 108);
  g.stroke();

  g.restore();

  // 5. 盾面边缘金属做旧斜光与细微剑痕质感
  const patina = g.createLinearGradient(0, 0, 512, 512);
  patina.addColorStop(0, 'rgba(255, 248, 230, 0.14)');
  patina.addColorStop(0.5, 'rgba(255, 255, 255, 0.0)');
  patina.addColorStop(1, 'rgba(6, 12, 28, 0.30)');
  g.fillStyle = patina;
  g.fillRect(0, 0, 512, 512);

  g.strokeStyle = 'rgba(226, 238, 255, 0.16)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(120, 130); g.lineTo(192, 168);
  g.moveTo(318, 326); g.lineTo(376, 368);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 安全构建手绘粉笔「北风堡悬赏与热汤菜单板」CanvasTexture */
function createTavernMenuBoardTex(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const g = c.getContext('2d');

  // 温暖深胡桃黑板底（避免纯黑死黑，带暖灰木板肌理）
  const bg = g.createLinearGradient(0, 0, 0, 640);
  bg.addColorStop(0, '#2a2623');
  bg.addColorStop(0.5, '#24201e');
  bg.addColorStop(1, '#1e1a18');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 640);

  // 粉笔内双边框
  g.strokeStyle = '#e8c474';
  g.lineWidth = 6;
  g.strokeRect(20, 20, 472, 600);
  g.strokeStyle = 'rgba(248, 240, 220, 0.45)';
  g.lineWidth = 2;
  g.strokeRect(32, 32, 448, 576);

  // 标题
  g.fillStyle = '#fde68a';
  g.textAlign = 'center';
  g.font = 'bold 34px "Microsoft YaHei", Georgia, serif';
  g.fillText('北风堡 · 炉火菜单', 256, 86);
  g.fillStyle = '#bae6fd';
  g.font = 'italic 16px Georgia, serif';
  g.fillText('✦ WARM HEARTH & NORTHERN BOUNTIES ✦', 256, 116);

  // 分隔线
  g.strokeStyle = '#e8c474';
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(64, 136); g.lineTo(448, 136); g.stroke();

  // 今日热汤菜单
  g.textAlign = 'left';
  g.fillStyle = '#ffedd5';
  g.font = 'bold 24px "Microsoft YaHei", serif';
  g.fillText('【今日热食】', 56, 178);

  const items = [
    ['铁锅炖雪鹿肉浓汤', '4 铜'],
    ['肉桂蜂蜜热麦酒', '3 铜'],
    ['炙烤黑麦圆包配奶酪', '2 铜'],
    ['雪原干果热红茶（壶）', '5 铜'],
  ];
  g.font = '22px "Microsoft YaHei", serif';
  for (let i = 0; i < items.length; i++) {
    const y = 222 + i * 44;
    g.fillStyle = '#f5f0e4';
    g.textAlign = 'left';
    g.fillText('· ' + items[i][0], 60, y);
    g.fillStyle = '#fcd34d';
    g.textAlign = 'right';
    g.fillText(items[i][1], 448, y);
  }

  // 下半部悬赏通告纸片贴纸
  g.fillStyle = '#efe0be';
  g.fillRect(54, 396, 404, 184);
  g.strokeStyle = '#8a5a2b';
  g.lineWidth = 3;
  g.strokeRect(54, 396, 404, 184);

  // 四角红蜡印点缀
  g.fillStyle = '#b91c1c';
  g.beginPath(); g.arc(256, 404, 11, 0, Math.PI * 2); g.fill();

  g.fillStyle = '#5c2118';
  g.textAlign = 'center';
  g.font = 'bold 24px "Microsoft YaHei", serif';
  g.fillText('北境佣兵悬赏公告', 256, 444);

  g.fillStyle = '#2e2014';
  g.textAlign = 'left';
  g.font = '19px "Microsoft YaHei", serif';
  g.fillText('① 冰封峡谷北口·霜狼斥候动向', 76, 488);
  g.fillText('② 风崖前哨补给车队护送（急）', 76, 524);
  g.fillStyle = '#1e4e79';
  g.font = 'bold 18px "Microsoft YaHei", serif';
  g.fillText('—— 详情请询吧台或赫兰战情图', 76, 560);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'northwind_tavern_layer_props';

  const restorers = [];
  const updaters = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prev = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prev; });
  }

  // =========================================================================
  // 0. 可逆隐藏原场景重复占位件（基础壁炉吊锅吊臂 / 硬圆锥火苗 / 窗台绿方盒与红果 / 炉架倒锥草药）
  //    确保中央壁炉仅有 props.js 唯一精雕铸铁炖锅，且 dispose() 100% 原样复原！
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    const hiddenSet = new Set();
    const hideOnce = (obj) => {
      if (!obj || hiddenSet.has(obj)) return;
      hiddenSet.add(obj);
      hideTemporarily(obj);
    };

    built.group.traverse((obj) => {
      if (!obj) return;

      // (0) 原壁炉基础旋转吊臂 + 悬挂红铜锅整组与基础炉火整组（确保中央壁炉仅有唯一精雕炉火与炖锅！）
      if (obj.name === 'northwind_base_hearth_crane_pot' || obj.name === 'northwind_base_hearth_fire') {
        hideOnce(obj);
        return;
      }

      // (0b) 原双窗台冬青与红果整组（彻底杜绝与 props.js 精雕松枝冬青红果双层叠压）
      if (obj.name === 'northwind_base_sill_holly') {
        hideOnce(obj);
        return;
      }

      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // (0-fallback) 兜底检测未命名基础壁炉吊锅 (SphereGeometry r=0.27 位于炉膛内) 并隐藏其所属吊臂组
      if (
        gType === 'SphereGeometry' &&
        Math.abs((params.radius || 0) - 0.27) < 0.02 &&
        tmpWorld.x > -1.35 && tmpWorld.x < 0.25 &&
        tmpWorld.y > 0.5 && tmpWorld.y < 1.6 &&
        tmpWorld.z > -3.6 && tmpWorld.z < -2.6
      ) {
        if (obj.parent && obj.parent.parent && obj.parent.parent.isGroup) {
          hideOnce(obj.parent.parent);
        } else {
          hideOnce(obj);
        }
        return;
      }

      // (a) 原壁炉低模硬圆锥火焰 (ConeGeometry radialSegments=7, MeshBasicMaterial, 炉膛内)
      if (
        gType === 'ConeGeometry' &&
        (params.radialSegments || 0) === 7 &&
        obj.material &&
        obj.material.isMeshBasicMaterial &&
        tmpWorld.x > -1.35 && tmpWorld.x < 0.15 &&
        tmpWorld.y > 0.15 && tmpWorld.y < 1.35 &&
        tmpWorld.z > -3.7 && tmpWorld.z < -2.6
      ) {
        hideOnce(obj);
        return;
      }

      // (b) 原双窗台粗糙绿色方盒冬青枝与旧红果兜底隐藏
      if (
        (
          gType === 'BoxGeometry' &&
          Math.abs((params.width || 0) - 0.95) < 0.05 &&
          Math.abs((params.height || 0) - 0.08) < 0.02 &&
          Math.abs((params.depth || 0) - 0.16) < 0.03 &&
          tmpWorld.y > 1.3 && tmpWorld.y < 1.9
        ) ||
        (
          gType === 'SphereGeometry' &&
          Math.abs((params.radius || 0) - 0.032) < 0.005 &&
          tmpWorld.y > 1.35 && tmpWorld.y < 1.95 &&
          tmpWorld.z < -3.0
        )
      ) {
        hideOnce(obj);
        return;
      }

      // (c) 原壁炉架下缘两个粗糙倒圆锥草药束 (ConeGeometry r=0.09, h=0.34, radialSegments=6)
      if (
        gType === 'ConeGeometry' &&
        (params.radialSegments || 0) === 6 &&
        Math.abs((params.radius || 0) - 0.09) < 0.02 &&
        Math.abs((params.height || 0) - 0.34) < 0.04 &&
        tmpWorld.y > 1.9 && tmpWorld.y < 2.6 &&
        tmpWorld.z > -3.2 && tmpWorld.z < -2.3
      ) {
        hideOnce(obj);
      }
    });
  }

  // =========================================================================
  // 共享明亮通透 PBR 材质库（绝不将共享 worldTex 贴图传入 tracker.tex()）
  // =========================================================================
  const woodBump = (worldTex && worldTex.bumps ? (worldTex.bumps.wood || worldTex.bumps.walnut) : null) || null;
  const woodRough = (worldTex && worldTex.roughness ? (worldTex.roughness.wood || worldTex.roughness.walnut) : null) || null;
  const ironBump = (worldTex && worldTex.bumps ? worldTex.bumps.iron : null) || null;
  const ironRough = (worldTex && worldTex.roughness ? worldTex.roughness.iron : null) || null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const propCharredLogTex = createPropCharredLogTex(THREE, tracker);

  const mats = {
    oakTable: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x865632,
      emissive: new THREE.Color(0x221107),
      emissiveIntensity: 0.14,
      bumpMap: woodBump,
      bumpScale: 0.026,
      roughnessMap: woodRough,
      roughness: 0.56,
      metalness: 0.05,
    })),
    oakDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5d3920,
      emissive: new THREE.Color(0x1a0d05),
      emissiveIntensity: 0.12,
      bumpMap: woodBump,
      bumpScale: 0.022,
      roughness: 0.64,
      metalness: 0.05,
    })),
    castIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x343a46,
      emissive: new THREE.Color(0x1a1210),
      emissiveIntensity: 0.14,
      bumpMap: ironBump,
      bumpScale: 0.024,
      roughnessMap: ironRough,
      roughness: 0.42,
      metalness: 0.78,
    })),
    steelSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0dceb,
      roughness: 0.24,
      metalness: 0.90,
    })),
    brassGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6be68,
      emissive: new THREE.Color(0x302006),
      emissiveIntensity: 0.12,
      roughness: 0.28,
      metalness: 0.86,
    })),
    copper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd47d4a,
      roughness: 0.30,
      metalness: 0.82,
    })),
    foamCream: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbf1da,
      emissive: new THREE.Color(0xeddab2),
      emissiveIntensity: 0.05,
      roughness: 0.80,
    })),
    aleAmber: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f4610,
      emissive: new THREE.Color(0x5a2406),
      emissiveIntensity: 0.18,
      roughness: 0.18,
    })),
    breadCrust: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb66e30,
      roughness: 0.82,
    })),
    cheeseGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5cc4e,
      roughness: 0.54,
    })),
    stewLiquid: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6e2c12,
      emissive: new THREE.Color(0x461806),
      emissiveIntensity: 0.24,
      roughness: 0.20,
    })),
    stewMeat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b1e0f,
      roughness: 0.68,
    })),
    stewCarrot: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb84a18,
      roughness: 0.56,
    })),
    stewHerb: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2e5130,
      roughness: 0.82,
    })),
    wax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfef4d4,
      roughness: 0.56,
    })),
    flameCore: tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd27a })),
    charcoalGlow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x221410,
      ...(propCharredLogTex.map ? { map: propCharredLogTex.map } : {}),
      ...(propCharredLogTex.emissiveMap ? { emissiveMap: propCharredLogTex.emissiveMap } : {}),
      emissive: new THREE.Color(0xd9460e),
      emissiveIntensity: 0.86,
      roughness: 0.94,
    })),
    herbDry: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c7340,
      roughness: 0.86,
    })),
    herbFlower: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c97e,
      roughness: 0.74,
    })),
    berryRed: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: new THREE.Color(0x6b0f14),
      emissiveIntensity: 0.16,
      roughness: 0.36,
    })),
  };

  // =========================================================================
  // 1. R5 英雄级核心道具 ①：壁炉炙烤暖火 + 锻铁悬架 + LatheGeometry 铸铁双耳炖锅
  //    稳坐于中央石拱炉膛深处 (-0.6, 0.28, -3.22)，全场景唯一悬锅，严避石拱与铁护栏！
  // =========================================================================
  const hearthPotGroup = new THREE.Group();
  hearthPotGroup.name = 'northwind_props_hearth_cauldron_fire';
  hearthPotGroup.position.set(-0.6, 0.28, -3.22);
  group.add(hearthPotGroup);

  // 1a. 跨炉膛锻铁悬架（受炉火微暖反光提亮的暗银灰锻铁材质，加粗横梁 + 4 节交错扣环挂链 + 紧扣提梁的 S 铁钩，彻底消除视觉悬浮！）
  const cauldronHardwareMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x626a78,
    emissive: new THREE.Color(0x522810),
    emissiveIntensity: 0.30,
    bumpMap: ironBump,
    bumpScale: 0.022,
    roughnessMap: ironRough,
    roughness: 0.34,
    metalness: 0.80,
  }));
  const standPostGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.035, 1.52, 8));
  [-0.64, 0.64].forEach((sx) => {
    const post = new THREE.Mesh(standPostGeo, cauldronHardwareMat);
    post.position.set(sx, 0.76, 0.0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.092, 0.055, 8)), mats.castIron);
    foot.position.set(sx, 0.028, 0.0);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 8, 8)), mats.brassGold);
    finial.position.set(sx, 1.54, 0.0);
    hearthPotGroup.add(post, foot, finial);
  });
  const crossBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 1.38, 10)), cauldronHardwareMat);
  crossBar.rotation.z = Math.PI * 0.5;
  crossBar.position.set(0, 1.49, 0.0);
  // 顶部套梁铁箍 + 3 节加粗交错扣环挂链 + 直接扣住提梁顶弧的厚实挂钩环（y=1.49 -> 1.30 物理连续零断开！）
  const topCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.012, 8, 14)), cauldronHardwareMat);
  topCollar.rotation.y = Math.PI * 0.5;
  topCollar.position.set(0, 1.49, 0.0);
  hearthPotGroup.add(crossBar, topCollar);

  const chainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.0115, 8, 14));
  [1.435, 1.390, 1.345].forEach((cy, idx) => {
    const link = new THREE.Mesh(chainLinkGeo, cauldronHardwareMat);
    link.scale.set(0.86, 1.18, 1.0);
    link.position.set(0, cy, 0.0);
    if (idx % 2 === 1) link.rotation.y = Math.PI * 0.5;
    hearthPotGroup.add(link);
  });
  const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.014, 8, 14)), cauldronHardwareMat);
  hookRing.rotation.y = Math.PI * 0.5;
  hookRing.position.set(0, 1.305, 0.0);
  hearthPotGroup.add(hookRing);

  // 1b. LatheGeometry 铸铁双耳大炖锅（加粗拱形铸铁提梁受下方炉火微暖反光 + 翻边锅沿 + 双环耳与压暗浓郁炖肉汤）
  const cauldronPivot = new THREE.Group();
  cauldronPivot.position.set(0, 0.99, 0.0);

  const cauldronProfile = [
    new THREE.Vector2(0.002, -0.44),
    new THREE.Vector2(0.18, -0.43),
    new THREE.Vector2(0.32, -0.34),
    new THREE.Vector2(0.38, -0.18),
    new THREE.Vector2(0.35, -0.02),
    new THREE.Vector2(0.31, 0.06),
    new THREE.Vector2(0.36, 0.10),
    new THREE.Vector2(0.34, 0.12),
    new THREE.Vector2(0.28, 0.06),
  ];
  const cauldronMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cauldronProfile, 24)), mats.castIron);
  cauldronMesh.castShadow = true;
  cauldronPivot.add(cauldronMesh);

  // 锅身暖铜加固腰箍与双侧锻铁环耳
  const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.376, 0.014, 6, 24)), mats.copper);
  potBand.rotation.x = Math.PI * 0.5;
  potBand.position.y = -0.18;
  cauldronPivot.add(potBand);

  [-1, 1].forEach((side) => {
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.34, -0.06, 0),
      new THREE.Vector3(side * 0.45, -0.01, 0),
      new THREE.Vector3(side * 0.45, -0.14, 0),
      new THREE.Vector3(side * 0.36, -0.18, 0),
    ]);
    const ear = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earCurve, 12, 0.020, 7, false)), cauldronHardwareMat);
    const lugBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 8, 8)), mats.brassGold);
    lugBoss.position.set(side * 0.34, 0.055, 0);
    cauldronPivot.add(ear, lugBoss);
  });

  // 加粗拱形铸铁提梁（半径 0.023 + 炉火微暖反光暗银灰高光，顶点 y=0.315 严密套入上方挂钩环 y=1.305！）
  const bailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.055, 0),
    new THREE.Vector3(-0.24, 0.245, 0),
    new THREE.Vector3(0, 0.315, 0),
    new THREE.Vector3(0.24, 0.245, 0),
    new THREE.Vector3(0.34, 0.055, 0),
  ]);
  const bail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bailCurve, 20, 0.023, 8, false)), cauldronHardwareMat);
  cauldronPivot.add(bail);

  // 锅内压暗浓郁炖鹿肉 GLSL 液面 + 浮沉实体炖肉块、根茎块与迷迭香枝 + 斜靠长木汤勺
  const stewShaderMat = createSimmeringStewShaderMat(THREE, tracker);
  const stewDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.295, 22)), stewShaderMat);
  stewDisc.rotation.x = -Math.PI * 0.5;
  stewDisc.position.y = 0.05;
  const cauldronChunkGeo = tracker.geo(new THREE.DodecahedronGeometry(0.032, 0));
  [
    [-0.11, -0.06, 1.2, 0.52, 0.95, 0], [0.09, -0.09, 1.0, 0.50, 1.0, 1],
    [-0.03, 0.11, 1.15, 0.48, 0.90, 0], [0.12, 0.07, 0.95, 0.52, 0.95, 1],
    [-0.13, 0.06, 0.90, 0.46, 0.85, 0],
  ].forEach(([cx, cz, sx, sy, sz, kind], ci) => {
    const ch = new THREE.Mesh(cauldronChunkGeo, kind === 1 ? mats.stewCarrot : mats.stewMeat);
    ch.position.set(cx, 0.054, cz);
    ch.scale.set(sx, sy, sz);
    ch.rotation.y = ci * 1.1;
    cauldronPivot.add(ch);
  });
  [[-0.06, 0.02, 0.45], [0.07, -0.01, -0.82], [0.01, -0.13, 1.25]].forEach(([hx, hz, ry]) => {
    const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.008, 0.016)), mats.stewHerb);
    leaf.position.set(hx, 0.056, hz);
    leaf.rotation.y = ry;
    cauldronPivot.add(leaf);
  });
  const potLadle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.56, 7)), mats.oakTable);
  potLadle.position.set(0.16, 0.16, 0.04);
  potLadle.rotation.z = -0.44;
  cauldronPivot.add(stewDisc, potLadle);

  hearthPotGroup.add(cauldronPivot);

  // 1c. 焦黑交叉薪柴堆（5 根立体交叉焦炭木，仅裂隙暗红发光，绝不亮橘平涂！）+ 5 层有机柔暖琥珀火舌
  const charLogGeo = tracker.geo(new THREE.CylinderGeometry(0.062, 0.076, 0.86, 9));
  const charLogShortGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.064, 0.68, 8));
  const charLogSpecs = [
    { x: -0.26, y: 0.11, z: 0.06, rx: 0.14, ry: 0.38, rz: Math.PI * 0.5 - 0.18, short: false },
    { x: 0.28, y: 0.12, z: 0.02, rx: -0.12, ry: -0.34, rz: Math.PI * 0.5 + 0.20, short: false },
    { x: -0.04, y: 0.18, z: -0.06, rx: 0.18, ry: 0.12, rz: Math.PI * 0.5 + 0.06, short: false },
    { x: -0.16, y: 0.22, z: 0.10, rx: -0.22, ry: 0.52, rz: Math.PI * 0.5 - 0.34, short: true },
    { x: 0.18, y: 0.21, z: 0.09, rx: 0.16, ry: -0.48, rz: Math.PI * 0.5 + 0.32, short: true },
  ];
  for (let i = 0; i < charLogSpecs.length; i++) {
    const cl = charLogSpecs[i];
    const m = new THREE.Mesh(cl.short ? charLogShortGeo : charLogGeo, mats.charcoalGlow);
    m.position.set(cl.x, cl.y, cl.z);
    m.rotation.set(cl.rx, cl.ry, cl.rz);
    hearthPotGroup.add(m);
  }

  const flameMats = [];
  const flameSpecs = [
    { x: 0.0, y: 0.46, z: 0.10, w: 0.96, h: 0.82, ry: 0.0, seed: 0.0 },
    { x: -0.28, y: 0.42, z: 0.05, w: 0.72, h: 0.72, ry: 0.44, seed: 1.9 },
    { x: 0.28, y: 0.43, z: 0.05, w: 0.74, h: 0.74, ry: -0.46, seed: 3.7 },
    { x: -0.06, y: 0.48, z: -0.04, w: 0.88, h: 0.78, ry: 0.24, seed: 5.2 },
    { x: 0.12, y: 0.44, z: 0.14, w: 0.64, h: 0.64, ry: -0.22, seed: 7.1 },
  ];
  for (let i = 0; i < flameSpecs.length; i++) {
    const fs = flameSpecs[i];
    const fm = createHearthFlameShaderMat(THREE, tracker, fs.seed);
    const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fs.w, fs.h, 8, 12)), fm);
    mesh.position.set(fs.x, fs.y, fs.z);
    mesh.rotation.y = fs.ry;
    hearthPotGroup.add(mesh);
    flameMats.push(fm);
  }

  // 锅口丝缕状轻盈渐隐炖汤热气烟雾（4 缕交错 GLSL 卷曲细丝，绝不绕 Z 轴转风车、绝无硬边白片！）
  const potSteamWisps = [];
  [
    { x: 0.0, z: 0.0, w: 0.52, h: 0.96, ry: 0.0, op: 0.21, seed: 0.6 },
    { x: 0.0, z: 0.0, w: 0.48, h: 0.90, ry: Math.PI * 0.35, op: 0.18, seed: 2.3 },
    { x: -0.08, z: 0.05, w: 0.38, h: 0.80, ry: Math.PI * 0.68, op: 0.16, seed: 4.5 },
    { x: 0.09, z: -0.04, w: 0.38, h: 0.84, ry: -0.52, op: 0.16, seed: 6.8 },
  ].forEach((ws) => {
    const geo = tracker.geo(new THREE.PlaneGeometry(ws.w, ws.h, 4, 12));
    geo.translate(0, ws.h * 0.5, 0);
    const mat = createPropWispySteamShaderMat(THREE, tracker, { seed: ws.seed, opacity: ws.op });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(ws.x, 1.04, ws.z);
    mesh.rotation.y = ws.ry;
    mesh.renderOrder = 3;
    hearthPotGroup.add(mesh);
    potSteamWisps.push({ mat, baseOp: ws.op });
  });

  // =========================================================================
  // 2. R5 英雄级核心道具 ②：热麦酒与炖锅橡木长桌（黄金构图位 (-2.35, 0, 1.92)）
  //    完美容纳 hero & props 双机位焦点，并保持中央主横通道与出生点完全畅通！
  // =========================================================================

  /** 通用精雕道具装配器：带手柄雕花箍铁橡木麦酒杯（18 段 Lathe + 三道铁/黄铜雕箍 + 蓬松泡沫顶层） */
  const mugProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.068, 0.016),
    new THREE.Vector2(0.072, 0.065),
    new THREE.Vector2(0.068, 0.14),
    new THREE.Vector2(0.062, 0.185),
    new THREE.Vector2(0.067, 0.192),
    new THREE.Vector2(0.056, 0.192),
    new THREE.Vector2(0.052, 0.14),
  ];
  const aleMugGeo = tracker.geo(new THREE.LatheGeometry(mugProfile, 18));
  const aleHoopGeo = tracker.geo(new THREE.TorusGeometry(0.069, 0.0055, 6, 18));
  aleHoopGeo.rotateX(Math.PI * 0.5);
  const aleHandleGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.064, 0.155, 0),
    new THREE.Vector3(0.118, 0.146, 0),
    new THREE.Vector3(0.120, 0.074, 0),
    new THREE.Vector3(0.068, 0.044, 0),
  ]), 12, 0.010, 7, false));
  const foamCapGeo = tracker.geo(new THREE.SphereGeometry(0.064, 12, 8));
  const foamPuffGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 6));

  function createAleMug({ rotY = 0, scale = 1.0 } = {}) {
    const mg = new THREE.Group();
    const body = new THREE.Mesh(aleMugGeo, mats.oakTable);
    const h1 = new THREE.Mesh(aleHoopGeo, mats.castIron);
    h1.position.y = 0.038;
    const hMid = new THREE.Mesh(aleHoopGeo, mats.brassGold);
    hMid.position.y = 0.095;
    hMid.scale.setScalar(1.03);
    const h2 = new THREE.Mesh(aleHoopGeo, mats.castIron);
    h2.position.y = 0.148;
    const handle = new THREE.Mesh(aleHandleGeo, mats.oakDark);
    const foam = new THREE.Mesh(foamCapGeo, mats.foamCream);
    foam.scale.set(1.0, 0.48, 1.0);
    foam.position.y = 0.192;
    // 溢出杯沿的蓬松泡沫滴
    const drip = new THREE.Mesh(foamPuffGeo, mats.foamCream);
    drip.position.set(-0.052, 0.174, 0.024);
    drip.scale.set(0.85, 1.25, 0.85);
    mg.add(body, h1, hMid, h2, handle, foam, drip);
    mg.rotation.y = rotY;
    if (scale !== 1.0) mg.scale.setScalar(scale);
    return mg;
  }

  /** 通用精雕道具装配器：铸铁炖汤钵 + 暖橙肉汤 + 木勺 */
  const bowlProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.125, 0.036),
    new THREE.Vector2(0.145, 0.095),
    new THREE.Vector2(0.134, 0.098),
    new THREE.Vector2(0.115, 0.042),
  ];
  const stewBowlGeo = tracker.geo(new THREE.LatheGeometry(bowlProfile, 16));
  const stewDiscSmallGeo = tracker.geo(new THREE.CircleGeometry(0.128, 14));
  stewDiscSmallGeo.rotateX(-Math.PI * 0.5);

  function createStewBowl({ rotY = 0, scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    const bowl = new THREE.Mesh(stewBowlGeo, mats.castIron);
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.006, 6, 16)), mats.copper);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.095;
    const soup = new THREE.Mesh(stewDiscSmallGeo, mats.stewLiquid);
    soup.position.y = 0.082;
    const spoon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.012, 0.024)), mats.oakTable);
    spoon.position.set(0.09, 0.105, 0.02);
    spoon.rotation.set(0, 0.3, 0.34);
    bg.add(bowl, rim, soup, spoon);
    bg.rotation.y = rotY;
    if (scale !== 1.0) bg.scale.setScalar(scale);
    return bg;
  }

  /** 通用精雕道具装配器：热麦包与带蜡皮奶酪楔块木砧盘 */
  const cheeseRindMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.62 }));
  const cheeseWedgeShape = new THREE.Shape();
  cheeseWedgeShape.moveTo(0, 0);
  cheeseWedgeShape.lineTo(0.11, -0.025);
  cheeseWedgeShape.quadraticCurveTo(0.115, 0.025, 0.088, 0.068);
  cheeseWedgeShape.closePath();
  const cheeseWedgeGeo = tracker.geo(new THREE.ExtrudeGeometry(cheeseWedgeShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));
  cheeseWedgeGeo.rotateX(-Math.PI * 0.5);

  function createBreadPlatter({ rotY = 0, scale = 1.0 } = {}) {
    const pg = new THREE.Group();
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.19, 0.026, 18)), mats.oakTable);
    plate.position.y = 0.013;
    const loaf = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.108, 14, 10)), mats.breadCrust);
    loaf.scale.set(1.24, 0.62, 0.88);
    loaf.position.set(-0.048, 0.066, -0.024);
    // 麦包顶面斜向三道割纹烤痕
    [-0.048, 0.0, 0.048].forEach((ox) => {
      const score = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.010, 0.115)), mats.foamCream);
      score.position.set(-0.048 + ox, 0.128, -0.024);
      score.rotation.y = 0.42;
      pg.add(score);
    });
    // 带琥珀蜡皮弧背的雕刻奶酪楔块 + 精钢短餐刀
    const cheeseGrp = new THREE.Group();
    cheeseGrp.position.set(0.045, 0.028, 0.062);
    cheeseGrp.rotation.y = -0.35;
    const cheese = new THREE.Mesh(cheeseWedgeGeo, mats.cheeseGold);
    const rindArc = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.114, 0.114, 0.058, 12, 1, true, 1.34, 0.89)),
      cheeseRindMat
    );
    rindArc.position.y = 0.028;
    cheeseGrp.add(cheese, rindArc);
    const knifeBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.006, 0.020)), mats.steelSilver);
    knifeBlade.position.set(0.02, 0.032, 0.13);
    knifeBlade.rotation.y = -0.32;
    pg.add(plate, loaf, cheeseGrp, knifeBlade);
    pg.rotation.y = rotY;
    if (scale !== 1.0) pg.scale.setScalar(scale);
    return pg;
  }

  // 构建英雄级热麦酒与炖锅橡木长桌（移至南侧卡座黄金位 (-5.45, 0, 2.96)，彻底移出主步行走廊并离开壁炉地毯与出生点！）
  const heroTable = new THREE.Group();
  heroTable.name = 'northwind_props_hero_ale_stew_table';
  heroTable.position.set(-5.45, 0, 2.96);
  heroTable.rotation.y = 0.04;
  group.add(heroTable);

  const tbTopY = 0.78;
  // 倒角厚橡木桌面 + 锻铁包角 + 粗壮桌腿斜撑
  const topSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.04, 0.10, 0.94)), mats.oakTable);
  topSlab.position.y = tbTopY - 0.05;
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  heroTable.add(topSlab);

  // 桌面四角锻铁包角条
  [[-0.99, -0.44], [0.99, -0.44], [-0.99, 0.44], [0.99, 0.44]].forEach(([cx, cz]) => {
    const corner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.108, 0.10)), mats.castIron);
    corner.position.set(cx, tbTopY - 0.05, cz);
    heroTable.add(corner);
  });

  // 两侧厚实 H 型橡木桌脚 + 底部联撑横木
  const tLegGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.72, 0.12));
  [[-0.84, -0.34], [0.84, -0.34], [-0.84, 0.34], [0.84, 0.34]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tLegGeo, mats.oakDark);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    heroTable.add(leg);
  });
  const tStretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.075, 0.09)), mats.oakDark);
  tStretcher.position.y = 0.20;
  heroTable.add(tStretcher);

  // 南北矮橡木长凳（收紧贴合桌沿，北侧彻底留空主步行通廊与壁炉地毯）
  const benchPlankGeo = tracker.geo(new THREE.BoxGeometry(1.70, 0.065, 0.26));
  const benchFootGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.42, 0.22));
  [-0.58, 0.58].forEach((bz) => {
    const bp = new THREE.Mesh(benchPlankGeo, mats.oakTable);
    bp.position.set(0, 0.43, bz);
    heroTable.add(bp);
    [-0.64, 0.64].forEach((bx) => {
      const bf = new THREE.Mesh(benchFootGeo, mats.oakDark);
      bf.position.set(bx, 0.21, bz);
      heroTable.add(bf);
    });
  });

  // 长桌与长凳落地接触阴影
  heroTable.add(H.createContactShadowDecal(tracker, { w: 2.50, d: 1.72, opacity: 0.48, shape: 'rect', y: 0.009 }));

  // 桌面精雕物品阵（y = tbTopY；所有 9 件器物经精确半径校验，任意两件净距 >= 0.079m，彻底零重叠！）
  const mugA = createAleMug({ rotY: 0.45, scale: 0.98 });
  mugA.position.set(-0.78, tbTopY, 0.24);
  const mugB = createAleMug({ rotY: -0.95, scale: 0.94 });
  mugB.position.set(-0.28, tbTopY, -0.26);
  const mugC = createAleMug({ rotY: 2.15, scale: 0.96 });
  mugC.position.set(0.44, tbTopY, 0.24);
  heroTable.add(mugA, mugB, mugC);

  const bowlA = createStewBowl({ rotY: 0.35, scale: 0.98 });
  bowlA.position.set(0.12, tbTopY, 0.18);
  const bowlB = createStewBowl({ rotY: -1.35, scale: 0.90 });
  bowlB.position.set(0.38, tbTopY, -0.22);
  heroTable.add(bowlA, bowlB);

  const platter = createBreadPlatter({ rotY: 0.18, scale: 0.94 });
  platter.position.set(-0.34, tbTopY, 0.16);
  heroTable.add(platter);

  // 三头滴蜡黄铜烛台（含实体 S 形黄铜卷曲支臂物理连接主柱与两侧烛碟，零悬空浮蜡！）
  const candelabra = new THREE.Group();
  candelabra.position.set(0.04, tbTopY, -0.24);
  const candBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.086, 0.045, 12)), mats.brassGold);
  candBase.position.y = 0.022;
  const candStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.024, 0.24, 10)), mats.brassGold);
  candStem.position.y = 0.15;
  const candKnop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.030, 10, 8)), mats.brassGold);
  candKnop.scale.set(1.0, 0.78, 1.0);
  candKnop.position.y = 0.155;
  candelabra.add(candBase, candStem, candKnop);

  // 左右对称 S 形弧线黄铜卷曲支臂（从中央烛柱稳固托起左右外侧烛碟）
  [-1, 1].forEach((side) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.155, 0),
      new THREE.Vector3(side * 0.048, 0.135, 0),
      new THREE.Vector3(side * 0.092, 0.175, 0),
      new THREE.Vector3(side * 0.095, 0.236, 0),
    ]);
    const armMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.0095, 7, false)),
      mats.brassGold
    );
    const curlCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.036, 0.140, 0),
      new THREE.Vector3(side * 0.062, 0.105, 0),
      new THREE.Vector3(side * 0.082, 0.124, 0),
      new THREE.Vector3(side * 0.070, 0.144, 0),
    ]);
    const curlMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curlCurve, 10, 0.006, 6, false)),
      mats.brassGold
    );
    candelabra.add(armMesh, curlMesh);
  });

  const tableFlames = [];
  [[-0.095, 0.24, 0.125], [0, 0.285, 0.155], [0.095, 0.24, 0.12]].forEach(([cx, baseY, wh], idx) => {
    const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.022, 0.018, 10)), mats.brassGold);
    dish.position.set(cx, baseY, 0);
    const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.023, 0.021, 0.022, 8)), mats.brassGold);
    cup.position.set(cx, baseY + 0.014, 0);
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.021, wh, 8)), mats.wax);
    wax.position.set(cx, baseY + 0.012 + wh * 0.5, 0);
    const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.017, 0.064, 6)), mats.flameCore);
    fl.position.set(cx, baseY + 0.012 + wh + 0.032, 0);
    candelabra.add(dish, cup, wax, fl);
    tableFlames.push({ mesh: fl, phase: idx * 2.1 });
  });
  const tableCandHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffc660,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tableCandHalo = new THREE.Sprite(tableCandHaloMat);
  tableCandHalo.position.set(0, 0.44, 0);
  tableCandHalo.scale.set(1.08, 1.08, 1);
  candelabra.add(tableCandHalo);
  heroTable.add(candelabra);

  // 北境雪瓷热红茶变体（H.createTeaServiceSet）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.48,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe4bd64,
    accentBlue: 0x1e56a8,
  });
  teaSet.position.set(0.76, tbTopY + 0.002, 0.02);
  teaSet.rotation.y = -0.35;
  heroTable.add(teaSet);

  // 旅人账簿与北境行军地图（H.createDetailedBookstack）
  const ledgerStack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.46,
    seed: 19,
    withShadow: true,
  });
  ledgerStack.position.set(-0.75, tbTopY + 0.002, -0.21);
  ledgerStack.rotation.y = 0.22;
  heroTable.add(ledgerStack);

  // 交互时桌面暖金光晕与碗口热气
  const tablePulseHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffb84d,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const tablePulseHalo = new THREE.Sprite(tablePulseHaloMat);
  tablePulseHalo.position.set(0.06, tbTopY + 0.36, 0.06);
  tablePulseHalo.scale.set(1.8, 1.35, 1);
  heroTable.add(tablePulseHalo);

  // 室内温暖黄铜防风马灯（放置于战情案几右角，取代违和的 2m 户外维多利亚街灯柱！柔和暖琥珀玻璃，零 PointLight！）
  function createWarmHurricaneGlassTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0.0, '#b85a18');
    gr.addColorStop(0.45, '#f2a43c');
    gr.addColorStop(0.72, '#ffd478');
    gr.addColorStop(1.0, '#b55616');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const hurricaneTex = createWarmHurricaneGlassTex();
  const hurricaneGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffd592,
    ...(hurricaneTex ? { map: hurricaneTex, emissiveMap: hurricaneTex } : {}),
    emissive: new THREE.Color(0xe68420),
    emissiveIntensity: 0.88,
    roughness: 0.22,
    transparent: true,
    opacity: 0.90,
  }));
  const indoorLanternFlames = [];

  function createTabletopHurricaneLantern() {
    const lg = new THREE.Group();
    const baseGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.088, 0.0),
      new THREE.Vector2(0.092, 0.025),
      new THREE.Vector2(0.072, 0.065),
      new THREE.Vector2(0.058, 0.085),
    ], 14));
    const globeGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.054, 0.082),
      new THREE.Vector2(0.076, 0.145),
      new THREE.Vector2(0.068, 0.215),
      new THREE.Vector2(0.046, 0.255),
    ], 14));
    const base = new THREE.Mesh(baseGeo, mats.brassGold);
    const globe = new THREE.Mesh(globeGeo, hurricaneGlassMat);
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.078, 0.065, 12)), mats.castIron);
    cap.position.y = 0.285;
    const bailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.078, 0.065, 0),
      new THREE.Vector3(-0.098, 0.195, 0),
      new THREE.Vector3(0, 0.345, 0),
      new THREE.Vector3(0.098, 0.195, 0),
      new THREE.Vector3(0.078, 0.065, 0),
    ]);
    const bail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bailCurve, 16, 0.007, 6, false)), mats.castIron);
    const wick = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.016, 0.055, 6)), mats.flameCore);
    wick.position.y = 0.155;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb84d,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.165;
    halo.scale.set(0.92, 0.92, 1);
    lg.add(base, globe, cap, bail, wick, halo);
    indoorLanternFlames.push({ wick, haloMat, phase: indoorLanternFlames.length * 1.9 });
    return lg;
  }

  // 战情木案几右角摆放桌面黄铜防风马灯 + 左右侧山墙安装锻铁壁灯（完全取代违和的室内街灯柱）
  const deskHurricaneLantern = createTabletopHurricaneLantern();
  deskHurricaneLantern.position.set(-3.08, 0.87, -2.84);
  group.add(deskHurricaneLantern);

  [[-15.02, 2.62, -1.75, Math.PI * 0.5], [15.02, 2.62, -1.75, -Math.PI * 0.5]].forEach(([sx, sy, sz, ry]) => {
    const sconce = new THREE.Group();
    sconce.position.set(sx, sy, sz);
    sconce.rotation.y = ry;
    const plate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.34, 0.03)), mats.castIron);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, 0.02),
      new THREE.Vector3(0, -0.08, 0.16),
      new THREE.Vector3(0, 0.0, 0.24),
    ]);
    const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 10, 0.012, 6, false)), mats.castIron);
    const lanternUnit = createTabletopHurricaneLantern();
    lanternUnit.scale.setScalar(0.92);
    lanternUnit.position.set(0, 0.0, 0.24);
    sconce.add(plate, arm, lanternUnit);
    group.add(sconce);
  });

  // 为原场景左右两张酒桌 (tableSet1, tableSet2, 桌面顶 y=0.84) 同步补强泡沫麦酒杯与炖汤钵（同步移位至南侧卡座！）
  const sideTable1Props = new THREE.Group();
  sideTable1Props.position.set(-10.85, 0.84, 2.92);
  sideTable1Props.rotation.y = 0.04;
  const s1Bowl = createStewBowl({ rotY: 0.5, scale: 0.96 });
  s1Bowl.position.set(-0.18, 0, -0.26);
  const s1Platter = createBreadPlatter({ rotY: -0.4, scale: 0.90 });
  s1Platter.position.set(-0.78, 0, 0.24);
  const s1Mug = createAleMug({ rotY: 1.2, scale: 0.96 });
  s1Mug.position.set(0.32, 0, 0.28);
  sideTable1Props.add(s1Bowl, s1Platter, s1Mug);
  group.add(sideTable1Props);

  const sideTable2Props = new THREE.Group();
  sideTable2Props.position.set(10.85, 0.84, 2.92);
  sideTable2Props.rotation.y = -0.04;
  const s2Bowl = createStewBowl({ rotY: -0.6, scale: 0.96 });
  s2Bowl.position.set(-0.20, 0, -0.26);
  const s2Platter = createBreadPlatter({ rotY: 0.8, scale: 0.92 });
  s2Platter.position.set(0.66, 0, 0.20);
  const s2Mug = createAleMug({ rotY: -0.5, scale: 0.96 });
  s2Mug.position.set(-0.82, 0, 0.22);
  sideTable2Props.add(s2Bowl, s2Platter, s2Mug);
  group.add(sideTable2Props);

  // =========================================================================
  // 3. R5 英雄级核心道具 ③：悬壁北风堡银狼铁木盾牌与交叉佩剑 + 油画 + 手绘悬赏菜单板
  // =========================================================================

  // 3a. 悬壁银狼铁木盾牌与交叉佩剑挂架（位于 (2.45, 2.96, -3.50)，正对 hero/near 镜头！）
  const wolfShieldGroup = new THREE.Group();
  wolfShieldGroup.name = 'northwind_props_wolf_shield_rack';
  wolfShieldGroup.position.set(2.45, 2.96, -3.50);
  group.add(wolfShieldGroup);

  // 雕刻哥特轮廓深橡木壁挂背板（告别生硬 45° 方形平板！）
  const plaqueShape = new THREE.Shape();
  plaqueShape.moveTo(0, -0.82);
  plaqueShape.bezierCurveTo(0.42, -0.58, 0.64, -0.18, 0.62, 0.36);
  plaqueShape.quadraticCurveTo(0.46, 0.62, 0.22, 0.66);
  plaqueShape.quadraticCurveTo(0.08, 0.74, 0, 0.78);
  plaqueShape.quadraticCurveTo(-0.08, 0.74, -0.22, 0.66);
  plaqueShape.quadraticCurveTo(-0.46, 0.62, -0.62, 0.36);
  plaqueShape.bezierCurveTo(-0.64, -0.18, -0.42, -0.58, 0, -0.82);
  plaqueShape.closePath();
  const backPlaqueGeo = tracker.geo(new THREE.ExtrudeGeometry(plaqueShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  const backPlaque = new THREE.Mesh(backPlaqueGeo, mats.oakDark);
  backPlaque.position.z = -0.01;
  wolfShieldGroup.add(backPlaque);

  // 盾后两柄交叉精钢北境长剑（渐收剑刃 + 中央血槽 + 弧形黄铜护手 + 车旋握柄与圆盘剑首！）
  const fullerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x566478,
    roughness: 0.36,
    metalness: 0.85,
  }));
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.038, -0.52);
  bladeShape.lineTo(0.038, -0.52);
  bladeShape.lineTo(0.026, 0.86);
  bladeShape.lineTo(0, 1.12);
  bladeShape.lineTo(-0.026, 0.86);
  bladeShape.closePath();
  const taperedBladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
  }));
  taperedBladeGeo.translate(0, 0, -0.005);
  const fullerGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.96, 0.024));
  const quillonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.20, -0.50, 0),
    new THREE.Vector3(-0.10, -0.54, 0),
    new THREE.Vector3(0, -0.55, 0),
    new THREE.Vector3(0.10, -0.54, 0),
    new THREE.Vector3(0.20, -0.50, 0),
  ]);
  const quillonGeo = tracker.geo(new THREE.TubeGeometry(quillonCurve, 14, 0.018, 7, false));
  const gripProfile = [
    new THREE.Vector2(0.002, -0.82),
    new THREE.Vector2(0.022, -0.80),
    new THREE.Vector2(0.025, -0.68),
    new THREE.Vector2(0.021, -0.56),
    new THREE.Vector2(0.028, -0.55),
  ];
  const swordGripGeo = tracker.geo(new THREE.LatheGeometry(gripProfile, 10));

  function buildCrossedSword(angleZ) {
    const sg = new THREE.Group();
    sg.rotation.z = angleZ;
    const blade = new THREE.Mesh(taperedBladeGeo, mats.steelSilver);
    const fuller = new THREE.Mesh(fullerGeo, fullerMat);
    fuller.position.set(0, 0.10, 0);
    const guard = new THREE.Mesh(quillonGeo, mats.brassGold);
    const guardCenter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.052, 0.044)), mats.brassGold);
    guardCenter.position.y = -0.545;
    const grip = new THREE.Mesh(swordGripGeo, mats.oakDark);
    const pommel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.026, 12)), mats.brassGold);
    pommel.rotation.x = Math.PI * 0.5;
    pommel.position.y = -0.86;
    sg.add(blade, fuller, guard, guardCenter, grip, pommel);
    return sg;
  }
  const swordL = buildCrossedSword(0.56);
  swordL.position.z = 0.072;
  const swordR = buildCrossedSword(-0.56);
  swordR.position.z = 0.098;
  wolfShieldGroup.add(swordL, swordR);

  // ExtrudeGeometry 鸢盾形重装铁木盾牌
  const kiteShape = new THREE.Shape();
  kiteShape.moveTo(0, -0.68);
  kiteShape.quadraticCurveTo(0.46, -0.32, 0.50, 0.36);
  kiteShape.quadraticCurveTo(0.32, 0.56, 0, 0.60);
  kiteShape.quadraticCurveTo(-0.32, 0.56, -0.50, 0.36);
  kiteShape.quadraticCurveTo(-0.46, -0.32, 0, -0.68);
  kiteShape.closePath();

  const shieldRimGeo = tracker.geo(new THREE.ExtrudeGeometry(kiteShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  const shieldRimMesh = new THREE.Mesh(shieldRimGeo, mats.steelSilver);
  shieldRimMesh.position.z = 0.115;
  shieldRimMesh.castShadow = true;
  wolfShieldGroup.add(shieldRimMesh);

  // 盾面银狼纹章彩绘层（规范化 UV 到 [0..1]，彻底移除遮挡狼吻的凸脐球体！）
  const shieldFaceGeo = tracker.geo(new THREE.ShapeGeometry(kiteShape, 20));
  const sfPos = shieldFaceGeo.attributes.position;
  const sfUv = shieldFaceGeo.attributes.uv;
  for (let i = 0; i < sfPos.count; i++) {
    sfUv.setXY(i, (sfPos.getX(i) + 0.52) / 1.04, (sfPos.getY(i) + 0.70) / 1.32);
  }
  sfUv.needsUpdate = true;
  const wolfFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createWolfCrestTex(THREE, tracker),
    emissive: new THREE.Color(0x2563eb),
    emissiveIntensity: 0.12,
    roughness: 0.42,
    metalness: 0.22,
  }));
  const shieldFace = new THREE.Mesh(shieldFaceGeo, wolfFaceMat);
  shieldFace.scale.set(0.91, 0.91, 1);
  shieldFace.position.z = 0.204;
  wolfShieldGroup.add(shieldFace);

  const shieldRivetGeo = tracker.geo(new THREE.SphereGeometry(0.016, 6, 6));
  [
    [0, 0.52], [-0.26, 0.46], [0.26, 0.46], [-0.44, 0.28], [0.44, 0.28],
    [-0.42, 0.0], [0.42, 0.0], [-0.30, -0.28], [0.30, -0.28], [0, -0.58],
  ].forEach(([rx, ry]) => {
    const rv = new THREE.Mesh(shieldRivetGeo, mats.brassGold);
    rv.position.set(rx, ry, 0.206);
    wolfShieldGroup.add(rv);
  });

  // 端详银狼盾交互时的清冷霜蓝微光叠层
  const shieldAuraMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const shieldAura = new THREE.Sprite(shieldAuraMat);
  shieldAura.position.set(0, 0.0, 0.28);
  shieldAura.scale.set(1.85, 2.05, 1);
  wolfShieldGroup.add(shieldAura);

  // 3b. 赫兰雪原狩猎巴洛克描金油画（H.createOrnateFramePainting，左窗左侧空墙 (-9.42, 3.16, -3.52)）
  const huntPainting = H.createOrnateFramePainting(tracker, {
    width: 1.54,
    height: 1.24,
    frameWidth: 0.11,
    subject: 'alpine',
    seed: 14,
    frameColor: 0xe0b65e,
    withLightBar: true,
    withPointLight: false, // 严格零新增 PointLight
  });
  huntPainting.position.set(-9.42, 3.16, -3.52);
  const huntPaintingLampMats = [];
  huntPainting.traverse((o) => {
    if (o && o.isMesh && o.material && typeof o.material.emissiveIntensity === 'number' && o.material.emissiveIntensity > 0.5) {
      huntPaintingLampMats.push(o.material);
    }
  });
  group.add(huntPainting);

  // 3c. GPT 二次元动漫「今日菜单」挂牌（sign_kitchen_menu，4:3 精确比例，右窗右翼空墙 (13.05, 2.58, -3.50)）
  const fallbackMenuTex = createTavernMenuBoardTex(THREE, tracker);
  const kitchenMenuTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('sign_kitchen_menu')
    : null;
  if (kitchenMenuTex) {
    kitchenMenuTex.wrapS = THREE.ClampToEdgeWrapping;
    kitchenMenuTex.wrapT = THREE.ClampToEdgeWrapping;
    kitchenMenuTex.repeat.set(1, 1);
    kitchenMenuTex.offset.set(0, 0);
    kitchenMenuTex.anisotropy = Math.max(kitchenMenuTex.anisotropy || 1, 8);
  }
  const menuWallGroup = new THREE.Group();
  menuWallGroup.name = 'tavern_wall_kitchen_menu';
  menuWallGroup.position.set(13.05, 2.58, -3.50);
  const menuFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 1.44, 0.10)), mats.oakDark);
  const menuFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.72, 1.29)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: kitchenMenuTex || fallbackMenuTex,
      normalMap: (kitchenMenuTex && kitchenMenuTex.userData && kitchenMenuTex.userData.normalMap) || null,
      normalScale: new THREE.Vector2(0.30, 0.30),
      roughnessMap: (kitchenMenuTex && kitchenMenuTex.userData && kitchenMenuTex.userData.roughnessMap) || null,
      emissive: new THREE.Color(0x241a10),
      emissiveIntensity: 0.14,
      roughness: 0.56,
    }))
  );
  menuFace.position.z = 0.056;
  // 顶部锻铁吊环链条
  [-0.66, 0.66].forEach((hx) => {
    const ch = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.52, 6)), mats.castIron);
    ch.position.set(hx, 0.96, 0.02);
    menuWallGroup.add(ch);
  });
  menuWallGroup.add(menuFrame, menuFace);
  group.add(menuWallGroup);

  // 吧台右旁落地式折脚酒单立牌（位于 (9.38, 0, -1.62)，接入 sign_kitchen_menu 4:3 + plaque_medieval_town 透明顶眉牌）
  const easelStand = new THREE.Group();
  easelStand.name = 'tavern_bar_menu_easel';
  easelStand.position.set(9.38, 0, -1.62);
  easelStand.rotation.y = -0.36;
  const frontLegPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 1.12, 0.055)), mats.oakDark);
  frontLegPanel.position.set(0, 0.58, 0.12);
  frontLegPanel.rotation.x = -0.18;
  const backLegPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 1.10, 0.045)), mats.oakDark);
  backLegPanel.position.set(0, 0.57, -0.14);
  backLegPanel.rotation.x = 0.22;
  const standFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.68, 0.51)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: kitchenMenuTex || fallbackMenuTex,
      emissive: new THREE.Color(0x241a10),
      emissiveIntensity: 0.14,
      roughness: 0.58,
    }))
  );
  standFace.position.set(0, 0.54, 0.148);
  standFace.rotation.x = -0.18;
  const easelPlaqueTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('plaque_medieval_town')
    : null;
  if (easelPlaqueTex) {
    easelPlaqueTex.wrapS = THREE.ClampToEdgeWrapping;
    easelPlaqueTex.wrapT = THREE.ClampToEdgeWrapping;
    easelPlaqueTex.repeat.set(1, 1);
    easelPlaqueTex.offset.set(0, 0);
    easelPlaqueTex.anisotropy = Math.max(easelPlaqueTex.anisotropy || 1, 8);
    const topPlaque = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.72, 0.36)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: easelPlaqueTex,
        roughness: 0.44,
        metalness: 0.14,
        transparent: true,
        alphaTest: 0.14,
      }))
    );
    topPlaque.position.set(0, 0.96, 0.088);
    topPlaque.rotation.x = -0.18;
    easelStand.add(topPlaque);

    if (typeof document !== 'undefined' && document.createElement) {
      const mc = document.createElement('canvas');
      mc.width = 512;
      mc.height = 256;
      const mctx = mc.getContext && mc.getContext('2d');
      if (mctx) {
        mctx.clearRect(0, 0, 512, 256);
        mctx.textAlign = 'center';
        mctx.textBaseline = 'middle';
        mctx.font = '700 44px "Noto Serif SC", "Microsoft YaHei", Georgia, serif';
        mctx.fillStyle = 'rgba(10, 5, 2, 0.88)';
        mctx.fillText('炉火酒单', 258, 139, 340);
        mctx.fillStyle = '#fef3c7';
        mctx.fillText('炉火酒单', 256, 137, 340);
      }
      const mTex = tracker.tex(new THREE.CanvasTexture(mc));
      mTex.wrapS = THREE.ClampToEdgeWrapping;
      mTex.wrapT = THREE.ClampToEdgeWrapping;
      if ('SRGBColorSpace' in THREE) mTex.colorSpace = THREE.SRGBColorSpace;
      mTex.needsUpdate = true;
      const topText = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(0.72, 0.36)),
        tracker.mat(new THREE.MeshBasicMaterial({
          map: mTex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }))
      );
      topText.position.set(0, 0.962, 0.098);
      topText.rotation.x = -0.18;
      topText.renderOrder = 2;
      easelStand.add(topText);
    }
  }
  easelStand.add(
    frontLegPanel,
    backLegPanel,
    standFace,
    H.createContactShadowDecal(tracker, { w: 0.96, d: 0.72, opacity: 0.42, shape: 'rect', y: 0.009 })
  );
  group.add(easelStand);

  // =========================================================================
  // 4. R6 次级微细节与酒馆烟火气（干香草束、门口柔边哑光雪片、靠墙铜箍橡木酒桶）
  //    （已彻底清除左右窗台内侧低模灰绿冬青/雪肿块，仅保留玻璃外侧柔和雪瓷白积雪条！）
  // =========================================================================

  // 原位替换壁炉架下缘两束粗糙倒圆锥草药 -> 多分支捆绳干香草与小金花束（悬于壁炉架右悬挑外侧，避开石托座）
  const herbBundles = [];
  [1.06, 1.28].forEach((hx, hi) => {
    const bg = new THREE.Group();
    bg.position.set(hx, 2.56, -2.68);
    const twine = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.010, 6, 12)), mats.brassGold);
    twine.rotation.x = Math.PI * 0.5;
    twine.position.y = -0.06;
    bg.add(twine);
    for (let s = 0; s < 7; s++) {
      const ang = (s / 7) * Math.PI * 2 + hi * 0.5;
      const twig = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.018, 0.36, 5)), mats.herbDry);
      twig.position.set(Math.cos(ang) * 0.042, -0.22, Math.sin(ang) * 0.042);
      twig.rotation.set(Math.sin(ang) * 0.24, 0, -Math.cos(ang) * 0.24);
      const bud = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.022, 0)), mats.herbFlower);
      bud.position.set(Math.cos(ang) * 0.068, -0.39, Math.sin(ang) * 0.068);
      bg.add(twig, bud);
    }
    group.add(bg);
    herbBundles.push({ group: bg, phase: hi * 2.1 });
  });

  // 4b. 门口飘入的柔边哑光粉雪片（已彻底清除柴火架前地板鹅卵石/棕豆颗粒，保持清净木地板！）
  function createSoftMatteSnowPatchTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, 128, 128);
    const rg = g.createRadialGradient(64, 64, 6, 64, 64, 58);
    rg.addColorStop(0.0, 'rgba(238, 247, 255, 0.88)');
    rg.addColorStop(0.42, 'rgba(222, 238, 252, 0.54)');
    rg.addColorStop(0.75, 'rgba(205, 228, 248, 0.18)');
    rg.addColorStop(1.0, 'rgba(205, 228, 248, 0.0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fill();
    // 细微不规则粉雪颗粒边缘，呈现蓬松细雪质感
    g.fillStyle = 'rgba(246, 251, 255, 0.55)';
    for (let k = 0; k < 14; k++) {
      const a = k * 2.399;
      const r = 16 + (k % 4) * 10;
      g.beginPath();
      g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 4 + (k % 3) * 2.5, 0, Math.PI * 2);
      g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const softSnowTex = createSoftMatteSnowPatchTex()
    || (worldTex && typeof worldTex.leafSprite === 'function' ? worldTex.leafSprite('snow') : glowTex);
  const matteSnowFlakeGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.24));
  matteSnowFlakeGeo.rotateX(-Math.PI * 0.5);
  const matteSnowFlakeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f2ff,
    ...(softSnowTex ? { map: softSnowTex } : {}),
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  }));
  const snowPatchClusters = [
    { x: -14.15, z: 1.78, w: 1.15, d: 0.78, count: 14, seed: 48 },
    { x: 14.12, z: 1.32, w: 1.25, d: 0.82, count: 15, seed: 60 },
  ];
  const snowDummy = new THREE.Object3D();
  for (let ci = 0; ci < snowPatchClusters.length; ci++) {
    const sp = snowPatchClusters[ci];
    const inst = new THREE.InstancedMesh(matteSnowFlakeGeo, matteSnowFlakeMat, sp.count);
    let sRng = (sp.seed * 7919 + 31337) >>> 0;
    const nextR = () => {
      sRng = (sRng * 1664525 + 1013904223) >>> 0;
      return sRng / 4294967296;
    };
    for (let k = 0; k < sp.count; k++) {
      const lx = (nextR() - 0.5) * sp.w;
      const lz = (nextR() - 0.5) * sp.d;
      const scX = 0.55 + nextR() * 0.95;
      const scZ = 0.45 + nextR() * 0.85;
      snowDummy.position.set(lx, 0.015 + (k % 5) * 0.0008, lz);
      snowDummy.rotation.set(0, nextR() * Math.PI * 2, 0);
      snowDummy.scale.set(scX, 1, scZ);
      snowDummy.updateMatrix();
      inst.setMatrixAt(k, snowDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.position.set(sp.x, 0, sp.z);
    group.add(inst);
  }

  // 4c. 靠墙精雕弧腹橡木大酒桶与铜箍群组（严密落地 y=0.000、离后墙护墙板净距 >= 12.7cm、双桶零互插、卧桶贴合凹弧木鞍零穿模悬空！）
  const caskProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.40, 0.24),
    new THREE.Vector2(0.42, 0.48),
    new THREE.Vector2(0.40, 0.72),
    new THREE.Vector2(0.33, 0.94),
    new THREE.Vector2(0.30, 0.96),
    new THREE.Vector2(0.002, 0.92),
  ];
  const caskGeo = tracker.geo(new THREE.LatheGeometry(caskProfile, 18));
  const caskHoopGeo = tracker.geo(new THREE.TorusGeometry(0.405, 0.018, 6, 20));
  caskHoopGeo.rotateX(Math.PI * 0.5);

  // 凹弧木鞍支架（半圆托槽半径 r=0.312 精准吻合 scale=0.74 卧式酒桶最大腹径 0.311，底面 y=0.000 严密贴地！）
  const sideCaskScale = 0.74;
  const sideCaskCenterY = 0.440;
  const saddleRadius = 0.312;
  const saddleShape = new THREE.Shape();
  saddleShape.moveTo(-0.30, 0.0);
  saddleShape.lineTo(0.30, 0.0);
  saddleShape.lineTo(0.30, 0.26);
  saddleShape.lineTo(0.245, 0.26);
  // 弧心在 (0, sideCaskCenterY)，半径 saddleRadius，左右角对应 x = ±0.245 -> y ≈ 0.44 - sqrt(0.312^2 - 0.245^2) = 0.246
  const arcHalfAng = Math.asin(0.245 / saddleRadius);
  saddleShape.absarc(0, sideCaskCenterY, saddleRadius, -Math.PI * 0.5 + arcHalfAng, -Math.PI * 0.5 - arcHalfAng, true);
  saddleShape.lineTo(-0.30, 0.26);
  saddleShape.closePath();
  const saddleGeo = tracker.geo(new THREE.ExtrudeGeometry(saddleShape, {
    depth: 0.068,
    bevelEnabled: false,
    curveSegments: 14,
  }));
  saddleGeo.translate(0, 0, -0.034);
  const sideHoopGeo = tracker.geo(new THREE.TorusGeometry(0.302, 0.014, 6, 18));

  function buildWallCaskCluster(x, z, mirrorSign, tagName) {
    const cg = new THREE.Group();
    cg.name = tagName || 'northwind_props_wall_cask_cluster';
    cg.position.set(x, 0, z);

    // 立放主橡木大桶（y=0.000 贴地）+ 3 道亮铜/锻铁箍 + 顶面雕花麦酒杯
    const mainCask = new THREE.Mesh(caskGeo, mats.oakTable);
    mainCask.name = `${cg.name}_main`;
    mainCask.castShadow = true;
    mainCask.receiveShadow = true;
    cg.add(mainCask);
    [0.16, 0.48, 0.80].forEach((hy, hi) => {
      const hp = new THREE.Mesh(caskHoopGeo, hi === 1 ? mats.copper : mats.castIron);
      hp.position.y = hy;
      hp.scale.setScalar(hi === 1 ? 1.03 : 0.95);
      cg.add(hp);
    });
    const topMug = createAleMug({ rotY: 0.8 * mirrorSign, scale: 0.95 });
    topMug.position.set(0.08 * mirrorSign, 0.922, 0.05);
    cg.add(topMug);

    // 侧旁卧式小桶（横向间距 0.82m 确保与主立桶净距 7.4cm 彻底零互插！凹弧双木鞍严格贴地承托零穿模！）
    const sideX = 0.82 * mirrorSign;
    [-0.17, 0.17].forEach((sz) => {
      const saddle = new THREE.Mesh(saddleGeo, mats.oakDark);
      saddle.position.set(sideX, 0, sz);
      saddle.castShadow = true;
      cg.add(saddle);
    });
    [-0.24, 0.24].forEach((tx) => {
      const tie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.055, 0.42)), mats.oakDark);
      tie.position.set(sideX + tx, 0.028, 0);
      cg.add(tie);
    });
    const sideCask = new THREE.Mesh(caskGeo, mats.oakTable);
    sideCask.name = `${cg.name}_side`;
    sideCask.scale.setScalar(sideCaskScale);
    sideCask.rotation.x = Math.PI * 0.5;
    sideCask.position.set(sideX, sideCaskCenterY, -0.355);
    sideCask.castShadow = true;
    cg.add(sideCask);
    // 卧式小桶 3 道加固铁/铜箍（居中于 z = -0.355 + 0.48*0.74 = 0.000）
    [-0.22, 0.0, 0.22].forEach((hz, hi) => {
      const sh = new THREE.Mesh(sideHoopGeo, hi === 1 ? mats.copper : mats.castIron);
      sh.position.set(sideX, sideCaskCenterY, hz);
      sh.scale.setScalar(hi === 1 ? 1.04 : 0.96);
      cg.add(sh);
    });
    const tap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.022, 0.14, 8)), mats.brassGold);
    tap.rotation.x = Math.PI * 0.5;
    tap.position.set(sideX, sideCaskCenterY - 0.06, 0.39);
    const tapNozzle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.055, 6)), mats.brassGold);
    tapNozzle.position.set(sideX, sideCaskCenterY - 0.09, 0.45);
    cg.add(tap, tapNozzle);

    // 底部双影扎根
    cg.add(H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.46, y: 0.009 }));
    const sh2 = H.createContactShadowDecal(tracker, { w: 0.88, d: 0.86, opacity: 0.42, shape: 'rect', y: 0.009 });
    sh2.position.set(sideX, 0.009, 0.0);
    cg.add(sh2);

    group.add(cg);
  }
  // 靠墙酒桶簇：左翼 (-9.60, -2.92) + 右窗下净空区 (10.52, -2.92)，离后墙 >= 12.7cm、离柱础 >= 15.5cm、离吧台 >= 22cm、离右后楼梯 >= 80cm！
  buildWallCaskCluster(-9.60, -2.92, 1, 'northwind_props_wall_cask_left');
  buildWallCaskCluster(10.52, -2.92, -1, 'northwind_props_wall_cask_right');

  // =========================================================================
  // 5. R7 全场景唯一壁炉洞口余烬已统一收束于 scenes/northwind_tavern.js (northwind_hearth_ember_sparks)
  //    此处严禁再叠加任何漂浮暖橙光尘/Bokeh 粒子，确保 0 颗越界大橙球！
  // =========================================================================

  // =========================================================================
  // 6. R8 新增 2 处原著第三卷北风堡风情 [E] 微交互（严避全部既有点位与出口）
  // =========================================================================
  const interState = {
    aleIdx: 0,
    alePulse: 0,
    shieldIdx: 0,
    shieldPulse: 0,
  };

  const interactDefs = [
    {
      id: 'hearth_ale_stew_table',
      label: '品尝炉边热麦酒与炖锅',
      prompt: '按 [E] 凑近炉边长桌闻一闻炖锅与热麦酒',
      x: -5.45,
      z: 1.78,
      radius: 1.85,
      markerColor: 0xf59e0b,
      onInteract(api) {
        const msg = ALE_TABLE_LINES[interState.aleIdx % ALE_TABLE_LINES.length];
        interState.aleIdx++;
        interState.alePulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('fire');
          api.playSfx('wood');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffb24c, intensity: 4.0, x: -5.45, y: 1.45, z: 2.96 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'northwind_wolf_shield',
      label: '端详悬壁北境银狼盾',
      prompt: '按 [E] 端详壁炉旁悬挂的北境银狼盾牌',
      x: 2.45,
      z: -1.55,
      radius: 1.50,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = WOLF_SHIELD_LINES[interState.shieldIdx % WOLF_SHIELD_LINES.length];
        interState.shieldIdx++;
        interState.shieldPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('wood');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.5, x: 2.45, y: 2.95, z: -3.15 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  // 地面交互光环默认严格隐退（仅主角极近距离 < 1.3m 时柔和显现微晕，彻底杜绝出生点与常态地板刺眼发光圆环！）
  const PROP_RING_PROX_DIST = 1.3;
  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.44,
      isPortal: false,
      opacity: 0.0,
    });
    mk.group.name = `northwind_props_interact_marker_${d.id}`;
    mk.group.position.set(d.x, 0, d.z);
    mk.group.visible = false;
    if (mk.ring && mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
      mk.ring.material.uniforms.uOpacity.value = 0.0;
    }
    group.add(mk.group);
    interactMarkers.push({ marker: mk, x: d.x, z: d.z });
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
  // 7. 实时帧更新（单调递增时钟，零每帧 GC 对象分配）
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.25,
    duskFactor: 0.45,
    nightFactor: 0.65,
    fogDensity: 0.1,
    windStrength: 0.22,
  };
  let monoClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    monoClock += safeDt;
    const t = typeof elapsed === 'number' && elapsed >= monoClock ? elapsed : monoClock;
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.42);
    indoorEnv.nightFactor = e.nightFactor !== undefined ? e.nightFactor : 0.65;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = typeof e.windStrength === 'number' ? e.windStrength : 0.25;

    // 7a. 壁炉炙烤暖火 GLSL 火舌 + 滚沸炖锅 + 悬锅微晃 + 丝缕渐隐热气（严格控峰防烧白，emissiveIntensity <= 1.20！）
    const aleHeatBoost = 1.0 + interState.alePulse * 0.22;
    for (let i = 0; i < flameMats.length; i++) {
      flameMats[i].uniforms.uTime.value = t;
      flameMats[i].uniforms.uBoost.value = Math.min(1.12, (0.86 + 0.08 * Math.sin(t * 9.5 + i)) * aleHeatBoost);
    }
    stewShaderMat.uniforms.uTime.value = t;
    stewShaderMat.uniforms.uHeat.value = aleHeatBoost;
    mats.charcoalGlow.emissiveIntensity = Math.min(1.20, (0.86 + 0.14 * Math.sin(t * 7.8)) * aleHeatBoost);
    cauldronPivot.rotation.z = Math.sin(t * 1.15) * 0.016;
    cauldronPivot.rotation.x = Math.cos(t * 0.85) * 0.010;

    // 铸铁炖锅丝缕状轻盈渐隐烟雾（GLSL 卷曲细丝，绝不旋转白片）
    const potSteamSpd = 0.95 + interState.alePulse * 0.40;
    for (let i = 0; i < potSteamWisps.length; i++) {
      const pw = potSteamWisps[i];
      pw.mat.uniforms.uTime.value = t;
      pw.mat.uniforms.uSpeed.value = potSteamSpd;
      pw.mat.uniforms.uOpacity.value = Math.min(0.26, pw.baseOp * (1.0 + interState.alePulse * 0.35));
    }

    // 7b. 长桌三头烛台火焰微颤 + 雪瓷茶具热气 + 书签 + 室内防风马灯/壁灯 + 狩猎油画画灯
    const candFlick = 0.92 + 0.08 * Math.sin(t * 10.2) + 0.04 * Math.cos(t * 16.5);
    for (let i = 0; i < tableFlames.length; i++) {
      const tf = tableFlames[i];
      const f = 0.88 + 0.22 * Math.sin(t * 11.4 + tf.phase);
      tf.mesh.scale.set(0.95, Math.max(0.55, f * (1.0 + interState.alePulse * 0.25)), 0.95);
    }
    tableCandHaloMat.opacity = Math.min(0.68, (0.42 + interState.alePulse * 0.20) * candFlick);

    for (let i = 0; i < indoorLanternFlames.length; i++) {
      const il = indoorLanternFlames[i];
      const lf = 0.90 + 0.14 * Math.sin(t * 9.8 + il.phase);
      il.wick.scale.set(0.95, Math.max(0.6, lf), 0.95);
      il.haloMat.opacity = Math.min(0.52, 0.34 * lf);
    }
    hurricaneGlassMat.emissiveIntensity = 0.84 + 0.10 * Math.sin(t * 8.2);

    teaSet.update(t);
    ledgerStack.update(t);
    huntPainting.update(t, indoorEnv);
    for (let i = 0; i < huntPaintingLampMats.length; i++) {
      if (huntPaintingLampMats[i].emissiveIntensity > 1.18) {
        huntPaintingLampMats[i].emissiveIntensity = 1.18;
      }
    }

    // 7c. 干香草束微动
    for (let i = 0; i < herbBundles.length; i++) {
      const hb = herbBundles[i];
      hb.group.rotation.z = Math.sin(t * 1.45 + hb.phase) * 0.032;
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, t, indoorEnv);
    }
    const px = (typeof e.playerX === 'number' && Number.isFinite(e.playerX)) ? e.playerX : 0.5;
    const pz = (typeof e.playerZ === 'number' && Number.isFinite(e.playerZ)) ? e.playerZ : 1.35;
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      const mk = entry.marker;
      if (!mk || !mk.group) continue;
      const d = Math.hypot(px - entry.x, pz - entry.z);
      if (d < PROP_RING_PROX_DIST) {
        const prox = Math.pow(1.0 - d / PROP_RING_PROX_DIST, 1.45);
        mk.group.visible = prox > 0.015;
        mk.update(t + i * 0.9);
        if (mk.ring && mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
          mk.ring.material.uniforms.uOpacity.value = prox * (0.14 + 0.02 * Math.sin(t * 2.4));
        }
      } else {
        mk.group.visible = false;
        if (mk.ring && mk.ring.material && mk.ring.material.uniforms && mk.ring.material.uniforms.uOpacity) {
          mk.ring.material.uniforms.uOpacity.value = 0.0;
        }
      }
    }

    // 7d. 2 处新增微交互光晕脉动衰减
    if (interState.alePulse > 0.001) {
      interState.alePulse = Math.max(0, interState.alePulse - safeDt * 0.62);
      const p = Math.sin(interState.alePulse * Math.PI);
      tablePulseHaloMat.opacity = p * 0.48;
      const sc = 1.55 + (1.0 - interState.alePulse) * 0.55;
      tablePulseHalo.scale.set(sc, sc * 0.78, 1);
    } else if (tablePulseHaloMat.opacity > 0) {
      tablePulseHaloMat.opacity = 0;
    }

    if (interState.shieldPulse > 0.001) {
      interState.shieldPulse = Math.max(0, interState.shieldPulse - safeDt * 0.65);
      const p = Math.sin(interState.shieldPulse * Math.PI);
      shieldAuraMat.opacity = p * 0.52;
      wolfFaceMat.emissiveIntensity = 0.10 + p * 0.68;
      const sc = 1.65 + (1.0 - interState.shieldPulse) * 0.45;
      shieldAura.scale.set(sc, sc * 1.12, 1);
    } else if (shieldAuraMat.opacity > 0) {
      shieldAuraMat.opacity = 0;
      wolfFaceMat.emissiveIntensity = 0.10;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    updaters.length = 0;
    flameMats.length = 0;
    potSteamWisps.length = 0;
    huntPaintingLampMats.length = 0;
    tableFlames.length = 0;
    indoorLanternFlames.length = 0;
    herbBundles.length = 0;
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
