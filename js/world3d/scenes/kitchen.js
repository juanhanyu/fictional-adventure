/**
 * kitchen.js
 * 《转生千金～到了异世界就要悠闲地生活》HD-2D 3D 场景模块
 * 场景：公爵府 · 暖炉大厨房（砖砌烤炉、铜锅列阵与焦糖麦香）
 *
 * 严格遵循五阶段只增不减创作法：
 *   1. 精制：三层纵深厨房空间、红陶格纹地砖、雪瓷护墙+蓝白公爵府釉面背板、橡木桁架与三座实体出口门廊
 *   2. 再精细化：红砖拱形烘焙烤炉、7件抛光红铜挂锅阵、百年橡木备餐长案、碗柜水池柴堆与满格细节道具
 *   3. 高质量化：GLSL 炭火余烬/火焰/寒雾着色器、丁达尔晨光柱、6套专属动态粒子系统与昼夜天气实时联动
 *   4. 创意化：焦糖布丁烘焙炉机关、香料调配魔导秤、红铜锅阵打击乐、偷尝冰糖苹果派、添薪旺炉与靠近感应
 *   5. 检查：零泄漏 tracker 全量资源托管、精准对齐 world-map-registry 双向出口与语法零错校验
 */

export const SCENE_META = {
  id: 'kitchen',
  name: '公爵府 · 暖炉大厨房',
  subtitle: '砖砌烤炉、铜锅列阵与焦糖麦香',
  isInterior: true,
  defaultTime: 'dawn',
  defaultWeather: 'clear',
  leafType: 'ember',
  walkBounds: { minX: -15.5, maxX: 15.5, minZ: -2.2, maxZ: 2.6 },
  camera: { height: 4.8, dist: 14.2, fov: 36, lookY: 2.2, minX: -10.5, maxX: 10.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '焦糖布丁烘焙炉机关（铰链铁门开合、滑轨出炉与焦糖香气涡旋）',
    '香料调配魔导秤（物理摆动双盘天平、秘方切换与五彩香料火花喷泉）',
    '红铜锅阵打击乐（七件抛光铜器分阶阻尼摇摆与金色音波光环）',
  ],
};

// 确定性伪随机数，用于保证程序化纹理与陈设细节稳定一致
function createSeededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_kitchen';

  // 辅助快捷函数：登记 CanvasTexture
  function makeCanvasTex(width, height, drawFn, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const c2d = canvas.getContext('2d');
    drawFn(c2d, width, height);
    const tex = tracker.tex(new THREE.CanvasTexture(canvas));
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
    }
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  // 安全克隆贴图 + 独立平铺
  function cloneRepeat(baseTex, rx = 1, ry = 1) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全可选链 PBR 通道装填（绝不污染共享缓存贴图）
  function safePbr(kind, rx = 1, ry = 1, normalScaleVal = 0.85) {
    const out = {};
    try {
      const maps = typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null;
      const nSrc = maps?.normalMap || worldTex?.normals?.[kind] || null;
      const rSrc = maps?.roughnessMap || worldTex?.roughness?.[kind] || null;
      const bSrc = maps?.bumpMap || worldTex?.bumps?.[kind] || null;
      const nTex = cloneRepeat(nSrc, rx, ry);
      const rTex = cloneRepeat(rSrc, rx, ry);
      if (nTex) {
        out.normalMap = nTex;
        out.normalScale = new THREE.Vector2(normalScaleVal, normalScaleVal);
      } else {
        const bTex = cloneRepeat(bSrc, rx, ry);
        if (bTex) {
          out.bumpMap = bTex;
          out.bumpScale = 0.026 * normalScaleVal;
        }
      }
      if (rTex) out.roughnessMap = rTex;
    } catch (_) {}
    return out;
  }

  // 从本场景 CanvasTexture 安全派生 Sobel 法线贴图（带可选链兜底）
  function safeNormalFromTex(srcTex, strength = 1.8, rx = 1, ry = 1, normalScaleVal = 0.85) {
    const out = {};
    try {
      if (srcTex && typeof worldTex?.createNormalFromCanvas === 'function') {
        const nTex = worldTex.createNormalFromCanvas(srcTex, strength, { repeat: true, rx, ry });
        if (nTex) {
          tracker.tex(nTex);
          out.normalMap = nTex;
          out.normalScale = new THREE.Vector2(normalScaleVal, normalScaleVal);
        }
      }
    } catch (_) {}
    return out;
  }

  // 安全 LatheGeometry 构造器（防零半径与重复点 NaN 法线）
  function makeSafeLathe(pairs, segments = 18) {
    const pts = [];
    for (let i = 0; i < pairs.length; i++) {
      const rx = Math.max(0.002, Number(pairs[i][0]) || 0.002);
      const ry = Number(pairs[i][1]) || 0;
      if (pts.length > 0) {
        const prev = pts[pts.length - 1];
        if (Math.hypot(rx - prev.x, ry - prev.y) < 1e-4) continue;
      }
      pts.push(new THREE.Vector2(rx, ry));
    }
    return tracker.geo(new THREE.LatheGeometry(pts, Math.max(6, segments)));
  }

  // =========================================================================
  // 阶段一 · 专属程序化纹理套装（全部在 buildScene 内生成并由 tracker 托管）
  // =========================================================================

  // 1. 米黄与红陶拼接厨房格纹石砖地（漫反射 + 粗糙度）
  const floorRng = createSeededRng(202601);
  const floorMap = makeCanvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#5e4b3c';
    c.fillRect(0, 0, w, h);
    const cells = 8;
    const step = w / cells;
    for (let gy = 0; gy < cells; gy++) {
      for (let gx = 0; gx < cells; gx++) {
        const isTerracotta = (gx + gy) % 2 === 0;
        const jitter = (floorRng() - 0.5) * 18;
        if (isTerracotta) {
          const r = Math.min(240, Math.max(115, 178 + jitter));
          const g = Math.min(200, Math.max(70, 108 + jitter * 0.75));
          const b = Math.min(160, Math.max(50, 74 + jitter * 0.55));
          c.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
        } else {
          const r = Math.min(250, Math.max(180, 228 + jitter));
          const g = Math.min(242, Math.max(165, 211 + jitter * 0.9));
          const b = Math.min(220, Math.max(135, 176 + jitter * 0.8));
          c.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
        }
        const x0 = gx * step + 2.5;
        const y0 = gy * step + 2.5;
        const sw = step - 5;
        c.fillRect(x0, y0, sw, sw);

        // 釉面边缘微高光与岁月石纹
        c.fillStyle = 'rgba(255,248,232,0.16)';
        c.fillRect(x0 + 2, y0 + 2, sw - 4, 3);
        c.fillStyle = 'rgba(56,34,20,0.12)';
        c.fillRect(x0 + 2, y0 + sw - 4, sw - 4, 2.5);
        for (let d = 0; d < 10; d++) {
          c.fillStyle = floorRng() > 0.5 ? 'rgba(255,245,220,0.09)' : 'rgba(65,40,24,0.08)';
          c.fillRect(x0 + floorRng() * (sw - 4), y0 + floorRng() * (sw - 4), 3 + floorRng() * 5, 2 + floorRng() * 4);
        }
      }
    }
  }, { repeat: true, rx: 6.5, ry: 3.4, srgb: true });

  const floorRoughMap = makeCanvasTex(256, 256, (c, w, h) => {
    const rng = createSeededRng(202602);
    c.fillStyle = '#dcdcdc';
    c.fillRect(0, 0, w, h);
    const cells = 8;
    const step = w / cells;
    for (let gy = 0; gy < cells; gy++) {
      for (let gx = 0; gx < cells; gx++) {
        const isTerracotta = (gx + gy) % 2 === 0;
        const v = (isTerracotta ? 148 : 112) + Math.floor((rng() - 0.5) * 32);
        c.fillStyle = `rgb(${v},${v},${v})`;
        c.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
      }
    }
  }, { repeat: true, rx: 6.5, ry: 3.4, srgb: false });

  // 2. 公爵府蓝白釉面瓷砖拼花背板
  const ceramicBackTex = makeCanvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#d6dee8';
    c.fillRect(0, 0, w, h);
    const cols = 8;
    const rows = 4;
    const tw = w / cols;
    const th = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * tw;
        const y = r * th;
        const cx = x + tw * 0.5;
        const cy = y + th * 0.5;
        // 雪瓷白釉底
        const grd = c.createLinearGradient(x, y, x + tw, y + th);
        grd.addColorStop(0, '#f8fbff');
        grd.addColorStop(1, '#e6eef8');
        c.fillStyle = grd;
        c.fillRect(x + 2, y + 2, tw - 4, th - 4);

        // 皇家蓝四角花边与中心鸢尾麦穗纹
        c.strokeStyle = '#2554b0';
        c.lineWidth = 2;
        c.strokeRect(x + 6, y + 6, tw - 12, th - 12);

        if ((r + col) % 2 === 0) {
          c.fillStyle = '#1e40af';
          for (let k = 0; k < 4; k++) {
            const ang = (k * Math.PI) * 0.5;
            c.save();
            c.translate(cx, cy);
            c.rotate(ang);
            c.beginPath();
            c.moveTo(0, -4);
            c.quadraticCurveTo(8, -14, 0, -21);
            c.quadraticCurveTo(-8, -14, 0, -4);
            c.fill();
            c.restore();
          }
          // 香槟金中心星点
          c.fillStyle = '#d9a441';
          c.beginPath();
          c.arc(cx, cy, 4.5, 0, Math.PI * 2);
          c.fill();
        } else {
          // 浅冰蓝菱形窗花
          c.strokeStyle = '#3b82f6';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(cx, cy - 18);
          c.lineTo(cx + 18, cy);
          c.lineTo(cx, cy + 18);
          c.lineTo(cx - 18, cy);
          c.closePath();
          c.stroke();
          c.fillStyle = '#93c5fd';
          c.beginPath();
          c.arc(cx, cy, 5, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
    // 顶部与底部皇家蓝鎏金装饰腰线
    c.fillStyle = '#1d4ed8';
    c.fillRect(0, 0, w, 10);
    c.fillRect(0, h - 10, w, 10);
    c.fillStyle = '#eab308';
    c.fillRect(0, 10, w, 3);
    c.fillRect(0, h - 13, w, 3);
  }, { repeat: true, rx: 5, ry: 1, srgb: true });

  // 3. 老红砖拱炉砖墙贴图
  const ovenBrickTex = makeCanvasTex(512, 512, (c, w, h) => {
    const rng = createSeededRng(77188);
    c.fillStyle = '#5c4d44';
    c.fillRect(0, 0, w, h);
    const rows = 14;
    const cols = 6;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * cw * 0.5;
      for (let k = -1; k <= cols; k++) {
        const bx = k * cw + off;
        const by = r * rh;
        const tone = (rng() - 0.5) * 34;
        const soot = rng() * 18;
        const red = Math.min(220, Math.max(95, 162 + tone - soot));
        const grn = Math.min(130, Math.max(45, 76 + tone * 0.5 - soot * 0.7));
        const blu = Math.min(105, Math.max(35, 56 + tone * 0.35 - soot * 0.6));
        c.fillStyle = `rgb(${red | 0},${grn | 0},${blu | 0})`;
        c.fillRect(bx + 2.5, by + 2.5, cw - 5, rh - 5);
        c.fillStyle = 'rgba(255,215,180,0.11)';
        c.fillRect(bx + 3, by + 3, cw - 6, 3);
      }
    }
  }, { repeat: true, rx: 2.2, ry: 2.2, srgb: true });

  // 4. 暖象牙灰泥上墙贴图
  const plasterTex = makeCanvasTex(256, 256, (c, w, h) => {
    const rng = createSeededRng(4419);
    c.fillStyle = '#ece2d0';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(255,252,244,0.14)' : 'rgba(128,104,78,0.08)';
      c.fillRect(rng() * w, rng() * h, 2 + rng() * 6, 2 + rng() * 5);
    }
  }, { repeat: true, rx: 4, ry: 2, srgb: true });

  // 5. 深橡木横梁与备餐台木纹贴图（独立克隆不污染共享 worldTex）
  const oakWoodTex = makeCanvasTex(512, 256, (c, w, h) => {
    const rng = createSeededRng(8842);
    c.fillStyle = '#5a3922';
    c.fillRect(0, 0, w, h);
    const planks = 6;
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * ph;
      const d = (rng() - 0.5) * 22;
      c.fillStyle = `rgb(${(106 + d) | 0},${(68 + d * 0.75) | 0},${(42 + d * 0.55) | 0})`;
      c.fillRect(0, y + 1.5, w, ph - 3);
      for (let g = 0; g < 18; g++) {
        c.fillStyle = rng() > 0.4 ? 'rgba(38,20,10,0.12)' : 'rgba(218,172,118,0.08)';
        c.fillRect(0, y + 2 + rng() * (ph - 4), w, 1.5);
      }
    }
  }, { repeat: true, rx: 2, ry: 1, srgb: true });

  // 6. 冰糖苹果派金黄网格派皮贴图
  const applePieTex = makeCanvasTex(256, 256, (c, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    // 焦糖苹果内馅底色
    const bg = c.createRadialGradient(cx, cy, 12, cx, cy, 120);
    bg.addColorStop(0, '#c86a1c');
    bg.addColorStop(0.65, '#9e4710');
    bg.addColorStop(1, '#73310a');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // 烤至金黄酥脆的交叉格栅派皮
    c.lineWidth = 17;
    for (let i = -w; i <= w * 2; i += 38) {
      c.strokeStyle = '#e7a94e';
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + h, h);
      c.stroke();
      c.strokeStyle = '#f5ca78';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(i - 2, 0);
      c.lineTo(i + h - 2, h);
      c.stroke();
      c.lineWidth = 17;
    }
    for (let i = -w; i <= w * 2; i += 38) {
      c.strokeStyle = '#dc993c';
      c.beginPath();
      c.moveTo(i, h);
      c.lineTo(i + h, 0);
      c.stroke();
    }
    // 表面晶莹冰糖碎粒
    const rng = createSeededRng(5521);
    c.fillStyle = 'rgba(255,253,242,0.88)';
    for (let i = 0; i < 65; i++) {
      const rx = 35 + rng() * 186;
      const ry = 35 + rng() * 186;
      c.fillRect(rx, ry, 3.5, 3.5);
    }
    // 波浪花边派缘
    c.strokeStyle = '#cf852c';
    c.lineWidth = 18;
    c.beginPath();
    c.arc(cx, cy, 114, 0, Math.PI * 2);
    c.stroke();
  }, { repeat: false, srgb: true });

  // 7. 焦糖布丁琥珀镜面顶部贴图
  const puddingTopTex = makeCanvasTex(256, 256, (c, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const g = c.createRadialGradient(cx - 24, cy - 26, 8, cx, cy, 122);
    g.addColorStop(0, '#fff2b2');
    g.addColorStop(0.24, '#e68a24');
    g.addColorStop(0.68, '#9a3d0a');
    g.addColorStop(0.92, '#5c1e04');
    g.addColorStop(1, '#f7d37e');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, 126, 0, Math.PI * 2);
    c.fill();
    // 镜面焦糖高光弧
    c.fillStyle = 'rgba(255,252,235,0.52)';
    c.beginPath();
    c.ellipse(cx - 32, cy - 36, 36, 16, -0.5, 0, Math.PI * 2);
    c.fill();
  }, { repeat: false, srgb: true });

  // 8. 厨房每日甜点与下午茶手写黑板贴图
  const menuBoardTex = makeCanvasTex(512, 320, (c, w, h) => {
    c.fillStyle = '#1f292e';
    c.fillRect(0, 0, w, h);
    // 粉笔边框
    c.strokeStyle = 'rgba(248,240,210,0.65)';
    c.lineWidth = 4;
    c.strokeRect(16, 16, w - 32, h - 32);
    c.strokeStyle = 'rgba(234,179,8,0.5)';
    c.lineWidth = 2;
    c.strokeRect(24, 24, w - 48, h - 48);

    c.textAlign = 'center';
    c.fillStyle = '#fde68a';
    c.font = 'bold 30px Georgia, serif';
    c.fillText('✦ 维斯特利亚公爵府 · 今日菜单 ✦', w * 0.5, 68);

    c.fillStyle = '#f8fafc';
    c.font = '24px sans-serif';
    c.fillText('· 炉烤琥珀焦糖布丁（小姐最爱）', w * 0.5, 122);
    c.fillText('· 热气冰糖肉桂苹果派', w * 0.5, 166);
    c.fillText('· 巴依星茴蜜配红茶酥饼', w * 0.5, 210);
    c.fillStyle = '#93c5fd';
    c.font = 'italic 21px sans-serif';
    c.fillText('※ 严禁某位银发大小姐饭前偷吃 ※', w * 0.5, 266);
  }, { repeat: false, srgb: true });

  // 9. 柔边高亮粒子贴图（火花、香气、水汽、寒雾通用）
  const softDiscTex = makeCanvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 60);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.32, 'rgba(255,250,235,0.75)');
    g.addColorStop(0.7, 'rgba(255,230,190,0.22)');
    g.addColorStop(1, 'rgba(255,220,170,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }, { repeat: false, srgb: true });

  // =========================================================================
  // 共享 PBR 材质库（全面安全挂接法线与粗糙度通道，全部登记 tracker）
  // =========================================================================
  const stonePorcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('ashlar', 3.0, 2.0, 0.72),
    color: 0xe6dfd3,
    roughness: 0.68,
    metalness: 0.06,
  }));
  const darkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('ashlar', 2.4, 2.0, 0.85),
    color: 0x5c5b5e,
    roughness: 0.84,
    metalness: 0.08,
  }));
  const oakDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 2.4, 1.4, 0.78),
    color: 0x4b2f1c,
    map: oakWoodTex,
    roughness: 0.72,
    metalness: 0.05,
  }));
  const oakWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 2.2, 1.4, 0.66),
    color: 0x9b6b42,
    map: oakWoodTex,
    roughness: 0.58,
    metalness: 0.04,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.2, 2.2, 0.45),
    color: 0x20242c,
    roughness: 0.44,
    metalness: 0.84,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.0, 2.0, 0.24),
    color: 0xe0b553,
    roughness: 0.24,
    metalness: 0.9,
  }));
  const copperBrightMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2.0, 2.0, 0.28),
    color: 0xe3844e,
    roughness: 0.18,
    metalness: 0.92,
  }));
  const tinLiningMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 1.8, 1.8, 0.16),
    color: 0xdbe3ee,
    roughness: 0.22,
    metalness: 0.88,
  }));
  const porcelainWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7f9fc,
    roughness: 0.18,
    metalness: 0.04,
  }));
  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.34,
    metalness: 0.12,
  }));

  // =========================================================================
  // 阶段一 · 宏伟三层纵深建筑骨架（地面、三段后墙、左右侧墙、橡木桁架顶棚）
  // =========================================================================

  // 1.1 红陶格纹石砖地面 + 中央厨房织布防滑长毯
  const floorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: floorMap,
    ...safeNormalFromTex(floorMap, 1.7, 6.5, 3.4, 0.72),
    roughnessMap: floorRoughMap,
    roughness: 0.76,
    metalness: 0.05,
  }));
  const floorMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36, 18)), floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, 0, 1.2);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // 暖陶红与香槟金边长毯，勾勒动线又不遮挡地砖美感
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.royalCarpet?.('#8c2d25', '#e7c26f'),
    ...safePbr('tapestry', 6, 1.2, 0.45),
    roughness: 0.88,
    metalness: 0.02,
  }));
  const runnerMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(23.5, 2.35)), runnerMat);
  runnerMesh.rotation.x = -Math.PI * 0.5;
  runnerMesh.position.set(-0.2, 0.014, 0.55);
  runnerMesh.receiveShadow = true;
  root.add(runnerMesh);

  // 1.2 后墙三段式结构（z = -6.0）
  const wallWidth = 34.4;
  // 底部雪瓷石踢脚与护墙基座
  const dadoWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth, 1.35, 0.5)), stonePorcelainMat);
  dadoWall.position.set(0, 0.675, -6.15);
  dadoWall.receiveShadow = true;
  root.add(dadoWall);

  // 踢脚线深石压边
  const baseboard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth, 0.24, 0.62)), darkStoneMat);
  baseboard.position.set(0, 0.12, -6.08);
  root.add(baseboard);

  // 中段蓝白公爵府釉面瓷砖拼花背板（带釉面砖缝法线）
  const ceramicWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ceramicBackTex,
    ...safeNormalFromTex(ceramicBackTex, 1.35, 5, 1, 0.55),
    roughness: 0.22,
    metalness: 0.08,
  }));
  const ceramicWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(wallWidth, 2.25)), ceramicWallMat);
  ceramicWall.position.set(0, 2.45, -5.88);
  ceramicWall.receiveShadow = true;
  root.add(ceramicWall);

  // 瓷砖上下橡木雕花压条（双阶线脚）
  [1.35, 3.58].forEach((my) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth, 0.14, 0.2)), oakDarkMat);
    rail.position.set(0, my, -5.84);
    const railLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth, 0.045, 0.26)), oakWarmMat);
    railLip.position.set(0, my + 0.075, -5.82);
    root.add(rail, railLip);
  });

  // 上段暖象牙灰泥高墙（严格保持 BoxGeometry(34.4, 4.8, 0.5) @ (0, 5.95, -6.15) 供 far.js 探针开窗）
  const plasterWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plasterTex,
    ...safePbr('plaster', 4, 2, 0.62),
    roughness: 0.84,
    metalness: 0.02,
  }));
  const upperWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth, 4.8, 0.5)), plasterWallMat);
  upperWall.position.set(0, 5.95, -6.15);
  upperWall.receiveShadow = true;
  root.add(upperWall);

  // 后墙 6 根雪瓷白石雕花壁柱（阶梯柱础 + 凹槽主石柱 + 多阶柱头线脚）
  const pilasterXs = [-14.2, -8.2, -1.6, 5.2, 11.2, 14.8];
  const pilGeo = tracker.geo(new THREE.BoxGeometry(0.68, 7.6, 0.62));
  const pilCoreRibGeo = tracker.geo(new THREE.BoxGeometry(0.42, 6.5, 0.14));
  const capGeo = tracker.geo(new THREE.BoxGeometry(0.96, 0.24, 0.84));
  const capNeckGeo = tracker.geo(new THREE.BoxGeometry(0.82, 0.18, 0.72));
  const baseGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.45, 0.78));
  const baseStepGeo = tracker.geo(new THREE.BoxGeometry(0.78, 0.18, 0.7));
  pilasterXs.forEach((px) => {
    const pil = new THREE.Mesh(pilGeo, stonePorcelainMat);
    pil.position.set(px, 3.8, -5.82);
    pil.castShadow = true;
    pil.receiveShadow = true;
    const pilRib = new THREE.Mesh(pilCoreRibGeo, stonePorcelainMat);
    pilRib.position.set(px, 3.9, -5.49);
    const cap = new THREE.Mesh(capGeo, stonePorcelainMat);
    cap.position.set(px, 7.42, -5.76);
    const capNeck = new THREE.Mesh(capNeckGeo, darkStoneMat);
    capNeck.position.set(px, 7.22, -5.78);
    const bs = new THREE.Mesh(baseGeo, darkStoneMat);
    bs.position.set(px, 0.22, -5.78);
    const bsStep = new THREE.Mesh(baseStepGeo, stonePorcelainMat);
    bsStep.position.set(px, 0.52, -5.78);
    root.add(pil, pilRib, cap, capNeck, bs, bsStep);
  });

  // 1.3 左右侧墙围合（精准退位让三座实体门廊拥有深邃立体门洞，绝无墙体遮挡或穿模）
  const sideWallGeo = tracker.geo(new THREE.BoxGeometry(0.5, 8.4, 15.8));
  const leftWall = new THREE.Mesh(sideWallGeo, plasterWallMat);
  leftWall.position.set(-16.35, 4.2, 1.1);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(sideWallGeo, plasterWallMat);
  rightWall.position.set(16.35, 4.2, 1.1);
  rightWall.receiveShadow = true;
  root.add(leftWall, rightWall);

  // 左右侧墙护墙石基（内表面位于 ±16.00，位于三座门廊背板之后，零穿模）
  const sideDadoGeo = tracker.geo(new THREE.BoxGeometry(0.5, 1.38, 15.6));
  const leftDado = new THREE.Mesh(sideDadoGeo, stonePorcelainMat);
  leftDado.position.set(-16.25, 0.69, 1.1);
  const rightDado = new THREE.Mesh(sideDadoGeo, stonePorcelainMat);
  rightDado.position.set(16.25, 0.69, 1.1);
  root.add(leftDado, rightDado);

  // 1.4 粗壮百年深橡木天花承重横梁与欧式弧形牛腿桁架屋顶
  const ceilingPlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(36, 18)), oakDarkMat);
  ceilingPlate.rotation.x = Math.PI * 0.5;
  ceilingPlate.position.set(0, 7.85, 1.0);
  root.add(ceilingPlate);

  // 纵向主大梁（贯穿左右）
  [-4.4, -1.2, 2.2, 5.4].forEach((bz) => {
    const longBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.4, 0.36, 0.36)), oakDarkMat);
    longBeam.position.set(0, 7.38, bz);
    root.add(longBeam);
  });

  // 欧式曲线木托臂牛腿几何体（ExtrudeGeometry 弧形切肩斜撑）
  const trussCorbelShape = new THREE.Shape();
  trussCorbelShape.moveTo(0, 0);
  trussCorbelShape.lineTo(0, -1.45);
  trussCorbelShape.lineTo(0.24, -1.45);
  trussCorbelShape.quadraticCurveTo(0.36, -0.58, 1.28, -0.22);
  trussCorbelShape.lineTo(1.28, 0);
  trussCorbelShape.closePath();
  const trussCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(trussCorbelShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  trussCorbelGeo.translate(0, 0, -0.14);
  const beamBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.54, 6));
  beamBoltGeo.rotateZ(Math.PI * 0.5);

  // 6 根横向承重桁架主梁 + 弧形牛腿托臂 + 锻铁铆钉抱箍
  [-13.2, -7.8, -2.4, 3.0, 8.4, 13.4].forEach((bx) => {
    const crossBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.5, 14.4)), oakDarkMat);
    crossBeam.position.set(bx, 7.12, 0.8);
    crossBeam.castShadow = true;
    root.add(crossBeam);

    // 贴后墙的雕花曲线橡木牛腿托架
    const corbel = new THREE.Mesh(trussCorbelGeo, oakDarkMat);
    corbel.rotation.y = -Math.PI * 0.5;
    corbel.position.set(bx, 6.92, -5.85);
    root.add(corbel);

    // 锻铁加固铁箍与穿心螺栓
    [-3.2, 1.2].forEach((iz) => {
      const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, 0.55, 0.22)), ironMat);
      strap.position.set(bx, 7.12, iz);
      const bolt1 = new THREE.Mesh(beamBoltGeo, brassMat);
      bolt1.position.set(bx, 7.26, iz);
      const bolt2 = new THREE.Mesh(beamBoltGeo, brassMat);
      bolt2.position.set(bx, 6.98, iz);
      root.add(strap, bolt1, bolt2);
    });
  });

  // 1.5 两扇暖阳方格玻璃高窗 + 斜射丁达尔晨光柱
  const kitchenWindows = [];
  function createKitchenHighWindow(wx, wy, wz, shaftZRot) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);

    //  recessed 深木外框
    const frameMat = oakDarkMat;
    const wW = 2.8;
    const wH = 2.35;
    const topF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wW + 0.34, 0.2, 0.34)), frameMat);
    topF.position.y = wH * 0.5 + 0.08;
    const botSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wW + 0.56, 0.22, 0.54)), stonePorcelainMat);
    botSill.position.set(0, -wH * 0.5 - 0.08, 0.16);
    const sideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, wH, 0.32)), frameMat);
    sideL.position.x = -wW * 0.5 - 0.07;
    const sideR = sideL.clone();
    sideR.position.x = wW * 0.5 + 0.07;
    wg.add(topF, botSill, sideL, sideR);

    // 发光玻璃背板（随昼夜动态变色）
    const paneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff4d4,
      emissive: new THREE.Color(0xffdfa0),
      emissiveIntensity: 1.85,
      roughness: 0.14,
      metalness: 0.05,
    }));
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(wW, wH)), paneMat);
    pane.position.z = -0.02;
    wg.add(pane);

    // 方格木窗棂（3列2行）
    [-wW * 0.17, wW * 0.17].forEach((mx) => {
      const mBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, wH, 0.12)), frameMat);
      mBar.position.set(mx, 0, 0.05);
      wg.add(mBar);
    });
    const hBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wW, 0.07, 0.12)), frameMat);
    hBar.position.set(0, 0.06, 0.05);
    wg.add(hBar);

    // 窗台小陶盆香草
    const potMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb45332, roughness: 0.78 }));
    const herbMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.8 }));
    [-0.78, 0.72].forEach((px, idx) => {
      const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.1, 0.22, 10)), potMat);
      pot.position.set(px, -wH * 0.5 + 0.14, 0.24);
      wg.add(pot);
      for (let b = 0; b < 4; b++) {
        const leaf = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.1 + (b % 2) * 0.03, 0)), herbMat);
        leaf.position.set(px + (b - 1.5) * 0.06, -wH * 0.5 + 0.32 + (idx % 2) * 0.03, 0.24 + (b % 2 - 0.5) * 0.08);
        wg.add(leaf);
      }
    });

    // 体积丁达尔斜射光束
    const shaft = H.createVolumetricShaft(tracker, {
      topR: 1.05,
      botR: 2.55,
      height: 11.4,
      color: 0xffe6b8,
      opacity: 0.2,
    });
    shaft.mesh.position.set(Math.sin(shaftZRot) * 2.2, -3.1, 4.1);
    shaft.mesh.rotation.set(0.58, 0, shaftZRot);
    wg.add(shaft.mesh);

    root.add(wg);
    kitchenWindows.push({ paneMat, shaft });
  }
  createKitchenHighWindow(-11.1, 5.05, -5.85, -0.22);
  createKitchenHighWindow(8.2, 5.05, -5.85, -0.18);

  // =========================================================================
  // 阶段一 · 三座实体出口门廊（严格与 buildPortalsFromMeta 对齐）
  // =========================================================================
  const portalOverrides = {
    dining: { x: -14.2, z: -0.9, spawnX: -12.3, spawnZ: -0.8, radius: 2.15, color: 0xfbbf24 },
    hallway: { x: -14.2, z: 1.5, spawnX: -12.3, spawnZ: 1.4, radius: 2.15, color: 0x60a5fa },
    cellar: { x: 14.2, z: 0.4, spawnX: 12.2, spawnZ: 0.5, radius: 2.2, color: 0x38bdf8 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0.2, 1.05];

  // 出口实体 1：左侧偏后 · 配餐拱门与鎏金传菜窗台（dining: x=-14.2, z=-0.9）
  const diningDoorGroup = new THREE.Group();
  diningDoorGroup.position.set(-15.72, 0, -1.05);
  diningDoorGroup.rotation.y = Math.PI * 0.5;
  root.add(diningDoorGroup);

  const diningGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd584 }));
  const diningBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.75, 3.05)), diningGlowMat);
  diningBack.position.set(0, 1.55, -0.12);
  diningDoorGroup.add(diningBack);

  // 白石门柱 + 半圆石拱
  [-0.96, 0.96].forEach((sx) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 2.75, 0.44)), stonePorcelainMat);
    col.position.set(sx, 1.38, 0.08);
    diningDoorGroup.add(col);
  });
  const diningArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.16, 10, 22, Math.PI)), stonePorcelainMat);
  diningArch.position.set(0, 2.68, 0.12);
  diningDoorGroup.add(diningArch);

  // 鎏金传菜窗台与银质保温餐罩
  const passCounter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.14, 0.62)), brassMat);
  passCounter.position.set(0, 1.06, 0.32);
  const clocheMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdce4ef, roughness: 0.14, metalness: 0.94 }));
  const clocheBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 16)), clocheMat);
  clocheBase.position.set(-0.28, 1.15, 0.34);
  const clocheDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    clocheMat
  );
  clocheDome.position.set(-0.28, 1.17, 0.34);
  const clocheKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.045, 8, 8)), brassMat);
  clocheKnob.position.set(-0.28, 1.47, 0.34);
  const callBell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.09, 0.08, 12)), brassMat);
  callBell.position.set(0.45, 1.17, 0.36);
  diningDoorGroup.add(passCounter, clocheBase, clocheDome, clocheKnob, callBell);

  const diningLight = new THREE.PointLight(0xffcb6e, 2.4, 10, 1.7);
  diningLight.position.set(-14.6, 2.3, -0.95);
  root.add(diningLight);

  // 出口实体 2：左侧偏前 · 公爵府白石门框后廊木门（hallway: x=-14.2, z=1.5）
  const hallwayDoorGroup = new THREE.Group();
  hallwayDoorGroup.position.set(-15.72, 0, 1.65);
  hallwayDoorGroup.rotation.y = Math.PI * 0.5;
  root.add(hallwayDoorGroup);

  const hFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 3.25, 0.42)), stonePorcelainMat);
  hFrameL.position.set(-0.92, 1.625, 0.08);
  const hFrameR = hFrameL.clone();
  hFrameR.position.x = 0.92;
  const hLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 0.32, 0.52)), stonePorcelainMat);
  hLintel.position.set(0, 3.32, 0.12);
  const hDoorLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 3.12, 0.16)), oakDarkMat);
  hDoorLeaf.position.set(0, 1.56, -0.02);
  // 门板镶框与黄铜门环
  const hInsetTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 1.05, 0.05)), oakWarmMat);
  hInsetTop.position.set(0, 2.25, 0.07);
  const hInsetBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 1.05, 0.05)), oakWarmMat);
  hInsetBot.position.set(0, 0.9, 0.07);
  const hRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.022, 8, 16)), brassMat);
  hRing.position.set(0.52, 1.48, 0.14);
  // 门楣公爵府蓝银纹章盾
  const crestShield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.06, 0.34, 6)), royalBlueMat);
  crestShield.position.set(0, 3.34, 0.4);
  crestShield.rotation.x = Math.PI * 0.5;
  hallwayDoorGroup.add(hFrameL, hFrameR, hLintel, hDoorLeaf, hInsetTop, hInsetBot, hRing, crestShield);

  // 出口实体 3：右侧 · 铆钉橡木地窖斜坡拱门、下沉石阶与冷雾对比（cellar: x=14.2, z=0.4）
  const cellarDoorGroup = new THREE.Group();
  cellarDoorGroup.position.set(15.72, 0, 0.4);
  cellarDoorGroup.rotation.y = -Math.PI * 0.5;
  root.add(cellarDoorGroup);

  // 深邃幽蓝拱洞背景
  const cellarVoidMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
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
      varying vec2 vUv;
      void main() {
        float mist = 0.5 + 0.5 * sin(vUv.x * 7.0 + uTime * 1.1) * cos(vUv.y * 5.0 - uTime * 0.8);
        vec3 deep = vec3(0.04, 0.10, 0.22);
        vec3 chill = vec3(0.20, 0.54, 0.84);
        float lower = smoothstep(0.95, 0.05, vUv.y);
        vec3 col = mix(deep, chill, lower * (0.48 + 0.28 * mist));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const cellarBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.15, 3.25)), cellarVoidMat);
  cellarBack.position.set(0, 1.62, -0.18);
  cellarDoorGroup.add(cellarBack);

  // 粗犷暗石拱门框与拱券石块
  [-1.12, 1.12].forEach((cx) => {
    const jam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 2.55, 0.64)), darkStoneMat);
    jam.position.set(cx, 1.275, 0.08);
    cellarDoorGroup.add(jam);
  });
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    const vx = Math.cos(a) * 1.12;
    const vy = 2.48 + Math.sin(a) * 1.04;
    const voussoir = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.28, 0.68)), darkStoneMat);
    voussoir.position.set(vx, vy, 0.08);
    voussoir.rotation.z = a - Math.PI * 0.5;
    cellarDoorGroup.add(voussoir);
  }

  // 半虚掩向厨房微敞的厚重铆钉铁箍橡木门（露出幽蓝石拱与下沉石阶，绝不穿墙）
  const cellarLeafPivot = new THREE.Group();
  cellarLeafPivot.position.set(-0.92, 0, 0.16);
  cellarLeafPivot.rotation.y = -0.44;
  const cellarLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 2.95, 0.18)), oakDarkMat);
  cellarLeaf.position.set(0.86, 1.475, 0);
  cellarLeafPivot.add(cellarLeaf);
  // 三道锻铁箍与圆头铆钉
  [0.55, 1.55, 2.45].forEach((sy) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.12, 0.22)), ironMat);
    band.position.set(0.86, sy, 0);
    cellarLeafPivot.add(band);
    for (let r = 0; r < 5; r++) {
      const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 6, 6)), ironMat);
      rivet.position.set(0.22 + r * 0.32, sy, 0.12);
      cellarLeafPivot.add(rivet);
    }
  });
  const cellarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 8, 14)), ironMat);
  cellarRing.position.set(1.48, 1.42, 0.14);
  cellarLeafPivot.add(cellarRing);
  cellarDoorGroup.add(cellarLeafPivot);

  // 下沉感石阶门槛
  for (let s = 0; s < 3; s++) {
    const stepMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92 - s * 0.12, 0.14, 0.34)), darkStoneMat);
    stepMesh.position.set(0, 0.07 - s * 0.035, 0.25 - s * 0.22);
    cellarDoorGroup.add(stepMesh);
  }

  // 地窖幽蓝冷光与厨房主体暖火形成鲜明冷暖对比
  const cellarChillLight = new THREE.PointLight(0x38bdf8, 2.6, 10.5, 1.6);
  cellarChillLight.position.set(14.6, 1.7, 0.4);
  root.add(cellarChillLight);

  // =========================================================================
  // 阶段二 · 核心地标 1：欧式古灶（立体楔形石拱券块 Voussoirs + 雕花烟罩托架，x = -4.5, z = -4.6）
  // =========================================================================
  const ovenGroup = new THREE.Group();
  ovenGroup.position.set(-4.5, 0, -4.6);
  root.add(ovenGroup);

  const ovenBrickMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: ovenBrickTex,
    ...safeNormalFromTex(ovenBrickTex, 2.2, 2.2, 2.2, 0.92),
    ...(() => {
      const r = safePbr('ashlar', 2.2, 2.2, 0.5).roughnessMap;
      return r ? { roughnessMap: r } : {};
    })(),
    roughness: 0.82,
    metalness: 0.04,
  }));

  // 辅助构造倒角楔形立体拱券块（Voussoir）
  function makeVoussoirGeo(innerW, outerW, h, depth) {
    const s = new THREE.Shape();
    s.moveTo(-innerW * 0.5, -h * 0.5);
    s.lineTo(innerW * 0.5, -h * 0.5);
    s.lineTo(outerW * 0.5, h * 0.5);
    s.lineTo(-outerW * 0.5, h * 0.5);
    s.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 2,
    }));
    g.translate(0, 0, -depth * 0.5);
    return g;
  }

  // 2.1 石砌基座（两侧支柱 + 切石转角隅石 Quoins + 立体小石拱储柴洞）
  const baseSideGeo = tracker.geo(new THREE.BoxGeometry(1.25, 1.08, 2.35));
  const baseL = new THREE.Mesh(baseSideGeo, stonePorcelainMat);
  baseL.position.set(-1.38, 0.54, 0);
  baseL.castShadow = true;
  baseL.receiveShadow = true;
  const baseR = baseL.clone();
  baseR.position.x = 1.38;
  const baseBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.6, 1.08, 0.65)), darkStoneMat);
  baseBack.position.set(0, 0.54, -0.82);
  ovenGroup.add(baseL, baseR, baseBack);

  // 基座外角交替咬合切石隅石（Corner Quoins）+ 储柴洞 7 块小石拱券
  const quoinWideGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.24, 0.32));
  const quoinNarrowGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.24, 0.36));
  [-1, 1].forEach((side) => {
    for (let r = 0; r < 4; r++) {
      const q = new THREE.Mesh(r % 2 === 0 ? quoinWideGeo : quoinNarrowGeo, r % 2 === 0 ? darkStoneMat : stonePorcelainMat);
      q.position.set(side * 1.92, 0.14 + r * 0.26, 1.08);
      ovenGroup.add(q);
    }
  });
  const subVoussoirGeo = makeVoussoirGeo(0.18, 0.25, 0.2, 0.28);
  for (let i = 0; i < 7; i++) {
    const a = 0.2 + (i / 6) * (Math.PI - 0.4);
    const sv = new THREE.Mesh(subVoussoirGeo, i === 3 ? darkStoneMat : stonePorcelainMat);
    sv.position.set(Math.cos(a) * 0.78, 0.54 + Math.sin(a) * 0.48, 1.09);
    sv.rotation.z = a - Math.PI * 0.5;
    ovenGroup.add(sv);
  }

  // 基座下方储柴洞叠放劈柴
  const logMat = tracker.mat(new THREE.MeshStandardMaterial({ ...safePbr('walnut', 1.5, 1.5, 0.7), color: 0x5c3820, roughness: 0.9 }));
  const logCutMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a976, roughness: 0.85 }));
  const logGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 0.82, 8));
  const logCapGeo = tracker.geo(new THREE.CircleGeometry(0.082, 8));
  for (let row = 0; row < 3; row++) {
    const cnt = 5 - row;
    for (let k = 0; k < cnt; k++) {
      const lx = (k - (cnt - 1) * 0.5) * 0.21;
      const ly = 0.14 + row * 0.17;
      const log = new THREE.Mesh(logGeo, logMat);
      log.rotation.x = Math.PI * 0.5;
      log.position.set(lx, ly, 0.22);
      const cut = new THREE.Mesh(logCapGeo, logCutMat);
      cut.position.set(lx, ly, 0.64);
      ovenGroup.add(log, cut);
    }
  }

  // 厚实青石炉前操作台板（双阶倒角边沿 + 黄铜锻铁炉前护栏杆）
  const hearthSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.42, 0.2, 2.78)), darkStoneMat);
  hearthSlab.position.set(0, 1.19, 0.2);
  hearthSlab.castShadow = true;
  hearthSlab.receiveShadow = true;
  const hearthSubEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.24, 0.09, 2.62)), stonePorcelainMat);
  hearthSubEdge.position.set(0, 1.07, 0.16);
  const fenderBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 3.85, 8)), brassMat);
  fenderBar.rotation.z = Math.PI * 0.5;
  fenderBar.position.set(0, 1.24, 1.64);
  [-1.75, 0, 1.75].forEach((fx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.05, 0.14)), ironMat);
    post.position.set(fx, 1.24, 1.58);
    ovenGroup.add(post);
  });
  ovenGroup.add(hearthSlab, hearthSubEdge, fenderBar);

  // 2.2 红砖古灶主体 + 两侧切石隅石 + 13 块立体楔形石拱券（Voussoirs）与浮雕拱心石
  const bodySideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 2.38, 2.25)), ovenBrickMat);
  bodySideL.position.set(-1.38, 2.46, -0.05);
  bodySideL.castShadow = true;
  const bodySideR = bodySideL.clone();
  bodySideR.position.x = 1.38;
  const bodyBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 2.38, 0.52)), ovenBrickMat);
  bodyBack.position.set(0, 2.46, -0.92);
  const bodyTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.08, 0.85, 2.32)), ovenBrickMat);
  bodyTop.position.set(0, 3.7, -0.05);
  bodyTop.castShadow = true;
  ovenGroup.add(bodySideL, bodySideR, bodyBack, bodyTop);

  // 炉体正面两侧切石转角隅石与拱脚承托石（Impost Blocks）
  [-1, 1].forEach((side) => {
    for (let r = 0; r < 7; r++) {
      const q = new THREE.Mesh(r % 2 === 0 ? quoinWideGeo : quoinNarrowGeo, r % 2 === 0 ? stonePorcelainMat : darkStoneMat);
      q.position.set(side * 1.92, 1.46 + r * 0.34, 0.98);
      ovenGroup.add(q);
    }
    const impost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.18, 0.42)), stonePorcelainMat);
    impost.position.set(side * 0.98, 2.12, 1.06);
    const jambPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.84, 0.32)), stonePorcelainMat);
    jambPier.position.set(side * 0.96, 1.66, 1.04);
    ovenGroup.add(impost, jambPier);
  });

  // 13 块立体倒角楔形拱券块（红砖与雪瓷石交替排布）+ 突出浮雕梯形拱心石（Keystone）+ 外圈护拱石肋
  const stdVoussoirGeo = makeVoussoirGeo(0.19, 0.31, 0.38, 0.34);
  const keystoneGeo = makeVoussoirGeo(0.24, 0.42, 0.52, 0.44);
  const voussoirCount = 13;
  for (let i = 0; i < voussoirCount; i++) {
    const a = (i / (voussoirCount - 1)) * Math.PI;
    const isKey = i === 6;
    const isStone = isKey || (i % 2 === 0);
    const radX = isKey ? 0.99 : 0.96;
    const radY = isKey ? 0.95 : 0.91;
    const block = new THREE.Mesh(
      isKey ? keystoneGeo : stdVoussoirGeo,
      isKey ? stonePorcelainMat : (isStone ? stonePorcelainMat : ovenBrickMat)
    );
    block.position.set(Math.cos(a) * radX, 2.18 + Math.sin(a) * radY, isKey ? 1.11 : 1.06);
    block.rotation.z = a - Math.PI * 0.5;
    block.castShadow = true;
    ovenGroup.add(block);
  }
  // 拱心石正面黄铜麦穗纹章铆饰 + 拱券外沿立体石雕护拱线脚（Hood Mold）
  const keyCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), brassMat);
  keyCrest.scale.set(0.9, 1.3, 0.42);
  keyCrest.position.set(0, 3.16, 1.36);
  const hoodMold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.16, 0.055, 8, 28, Math.PI)), darkStoneMat);
  hoodMold.position.set(0, 2.18, 1.1);
  ovenGroup.add(keyCrest, hoodMold);

  // 烤炉两侧铁艺挂钩与长柄木烤铲（Baker's Peel）+ 锻铁火钳
  const peelGroup = new THREE.Group();
  peelGroup.position.set(-2.14, 1.32, 0.65);
  peelGroup.rotation.z = 0.06;
  const peelPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 2.15, 8)), oakWarmMat);
  peelPole.position.y = 1.05;
  const peelPaddle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.52, 0.028)), oakWarmMat);
  peelPaddle.position.set(0, 0.14, 0);
  peelGroup.add(peelPole, peelPaddle);
  ovenGroup.add(peelGroup);

  const pokerGroup = new THREE.Group();
  pokerGroup.position.set(2.14, 1.28, 0.65);
  pokerGroup.rotation.z = -0.05;
  const pokerRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 1.65, 8)), ironMat);
  pokerRod.position.y = 0.82;
  const pokerTip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.03, 0.03)), ironMat);
  pokerTip.position.set(-0.06, 0.06, 0);
  const pokerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.012, 6, 12)), brassMat);
  pokerRing.position.y = 1.68;
  pokerGroup.add(pokerRod, pokerTip, pokerRing);
  ovenGroup.add(pokerGroup);

  // 2.2B 欧式古灶多阶烟罩 + 4 组 S 形雕花托架（Corbelled Chimneypiece & Carved Brackets）
  const hoodBracketShape = new THREE.Shape();
  hoodBracketShape.moveTo(0, 0);
  hoodBracketShape.lineTo(0, -0.78);
  hoodBracketShape.lineTo(0.14, -0.78);
  hoodBracketShape.bezierCurveTo(0.18, -0.52, 0.44, -0.44, 0.48, -0.22);
  hoodBracketShape.quadraticCurveTo(0.56, -0.06, 0.64, 0);
  hoodBracketShape.closePath();
  const hoodBracketGeo = tracker.geo(new THREE.ExtrudeGeometry(hoodBracketShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  hoodBracketGeo.translate(0, 0, -0.12);
  const bracketVoluteGeo = tracker.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.3, 12));
  bracketVoluteGeo.rotateZ(Math.PI * 0.5);

  // 4 组烟罩 S 形雕花石托架（撑起厚重多阶烟罩檐台，避开中央温度表盘 x=0）
  [-1.78, -1.06, 1.06, 1.78].forEach((bx) => {
    const br = new THREE.Mesh(hoodBracketGeo, stonePorcelainMat);
    br.rotation.y = -Math.PI * 0.5;
    br.position.set(bx, 4.02, 0.96);
    br.castShadow = true;
    const volTop = new THREE.Mesh(bracketVoluteGeo, brassMat);
    volTop.position.set(bx, 3.88, 1.48);
    const volBot = new THREE.Mesh(bracketVoluteGeo, darkStoneMat);
    volBot.scale.set(0.75, 0.95, 0.75);
    volBot.position.set(bx, 3.38, 1.14);
    ovenGroup.add(br, volTop, volBot);
  });

  // 多阶烟罩檐台线脚（烟罩挑檐 + 深橡木厚实炉台大梁 + 锻铁铆钉饰带）
  const mantelBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.46, 0.24, 2.82)), oakDarkMat);
  mantelBeam.position.set(0, 4.14, 0.14);
  mantelBeam.castShadow = true;
  const mantelStoneLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.62, 0.14, 2.94)), stonePorcelainMat);
  mantelStoneLip.position.set(0, 4.32, 0.16);
  const mantelIronBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.5, 0.07, 2.86)), ironMat);
  mantelIronBand.position.set(0, 4.14, 0.14);
  ovenGroup.add(mantelBeam, mantelStoneLip, mantelIronBand);
  // 炉台前缘锻铁铆钉阵列
  const mantelRivetGeo = tracker.geo(new THREE.SphereGeometry(0.028, 7, 6));
  for (let r = -6; r <= 6; r++) {
    const rv = new THREE.Mesh(mantelRivetGeo, brassMat);
    rv.position.set(r * 0.34, 4.14, 1.58);
    ovenGroup.add(rv);
  }

  // 锥形收口石砌大烟罩 + 四角斜向锻铁压角带 + 上部红砖烟囱井 + 锻铁烟囱箍
  const chimneyHood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.02, 2.02, 1.72, 4)), stonePorcelainMat);
  chimneyHood.rotation.y = Math.PI * 0.25;
  chimneyHood.position.set(0, 5.2, -0.05);
  chimneyHood.castShadow = true;
  const chimneyCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.68, 0.22, 1.58)), darkStoneMat);
  chimneyCollar.position.set(0, 6.08, -0.14);
  const chimneyShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.46, 2.25, 1.36)), ovenBrickMat);
  chimneyShaft.position.set(0, 7.12, -0.18);
  const chimneyIronStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.54, 0.12, 1.44)), ironMat);
  chimneyIronStrap.position.set(0, 6.72, -0.18);
  ovenGroup.add(chimneyHood, chimneyCollar, chimneyShaft, chimneyIronStrap);

  // 烟罩正面锻铁纹章浮雕牌与两侧锻铁斜压角条
  [-1, 1].forEach((side) => {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 1.4, 4.38, 1.32),
      new THREE.Vector3(side * 0.72, 6.04, 0.62),
    ]);
    const cornerStrap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurve, 8, 0.042, 6, false)), ironMat);
    ovenGroup.add(cornerStrap);
  });
  const hoodCrest = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.24, 0.08, 6)), brassMat);
  hoodCrest.rotation.x = Math.PI * 0.5 - 0.36;
  hoodCrest.position.set(0, 5.15, 1.04);
  const hoodCrestInner = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.16, 0.09, 6)), royalBlueMat);
  hoodCrestInner.rotation.x = Math.PI * 0.5 - 0.36;
  hoodCrestInner.position.set(0, 5.15, 1.06);
  ovenGroup.add(hoodCrest, hoodCrestInner);

  // 烟囱正面黄铜测温表盘（指针可随炉温动态偏转！）
  const dialRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.035, 8, 20)), brassMat);
  dialRing.position.set(0, 3.68, 1.16);
  const dialFace = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.22, 20)), porcelainWhiteMat);
  dialFace.position.set(0, 3.68, 1.15);
  const thermoNeedlePivot = new THREE.Group();
  thermoNeedlePivot.position.set(0, 3.68, 1.18);
  const thermoNeedle = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.028, 0.17, 0.02)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xdc2626 }))
  );
  thermoNeedle.position.y = 0.06;
  thermoNeedlePivot.add(thermoNeedle);
  ovenGroup.add(dialRing, dialFace, thermoNeedlePivot);

  // 2.3 深邃炭火炉膛 + GLSL 脉动炭火床 + 5 束动态着色器火焰舌
  const chamberDark = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.7, 1.75, 1.35)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x160b07, roughness: 0.96 }))
  );
  chamberDark.position.set(0, 2.15, -0.05);
  ovenGroup.add(chamberDark);

  const emberBedMat = tracker.mat(new THREE.ShaderMaterial({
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
      void main() {
        vec2 p = vUv * 8.5;
        float n = sin(p.x + uTime * 2.2) * cos(p.y - uTime * 1.7) * 0.5 + 0.5;
        float n2 = sin(p.x * 2.3 - uTime * 3.4 + p.y * 1.8) * 0.5 + 0.5;
        float glow = clamp((n * 0.55 + n2 * 0.45) * uHeat, 0.0, 1.6);
        vec3 ash = vec3(0.14, 0.04, 0.02);
        vec3 coal = vec3(0.92, 0.22, 0.04);
        vec3 core = vec3(1.0, 0.78, 0.28);
        vec3 col = mix(ash, coal, smoothstep(0.15, 0.65, glow));
        col = mix(col, core, smoothstep(0.65, 1.35, glow));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const emberBed = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.56, 1.24)), emberBedMat);
  emberBed.rotation.x = -Math.PI * 0.5;
  emberBed.position.set(0, 1.31, -0.02);
  ovenGroup.add(emberBed);

  // GLSL 动态火焰舌群
  const ovenFlameMat = tracker.mat(new THREE.ShaderMaterial({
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
        vec3 pos = position;
        float sway = sin(uTime * 9.5 + pos.y * 4.5 + pos.x * 6.0) * 0.08 * uv.y;
        pos.x += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      varying vec2 vUv;
      void main() {
        float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float shape = smoothstep(0.0, 0.55, edge * (1.0 - vUv.y * 0.78));
        float flick = 0.78 + 0.22 * sin(uTime * 15.0 + vUv.y * 10.0);
        vec3 bot = vec3(1.0, 0.92, 0.45);
        vec3 mid = vec3(1.0, 0.42, 0.08);
        vec3 tip = vec3(0.85, 0.12, 0.02);
        vec3 col = mix(bot, mid, smoothstep(0.0, 0.55, vUv.y));
        col = mix(col, tip, smoothstep(0.5, 0.95, vUv.y));
        float alpha = shape * (1.0 - smoothstep(0.65, 1.0, vUv.y)) * flick * clamp(0.7 + 0.3 * uHeat, 0.7, 1.0);
        gl_FragColor = vec4(col * (0.95 + 0.35 * uHeat), alpha);
      }
    `,
  }));
  const flameTongues = [];
  const flameSpecs = [
    [-0.42, 1.72, -0.34, 0.42, 0.88, 0.2],
    [-0.14, 1.84, -0.45, 0.54, 1.12, -0.1],
    [0.16, 1.82, -0.42, 0.48, 1.04, 0.18],
    [0.44, 1.7, -0.32, 0.4, 0.85, -0.22],
    [0.0, 1.75, -0.22, 0.52, 0.92, 0.0],
  ];
  flameSpecs.forEach(([fx, fy, fz, fw, fh, ry]) => {
    const fMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fw, fh, 4, 8)), ovenFlameMat);
    fMesh.position.set(fx, fy, fz);
    fMesh.rotation.y = ry;
    ovenGroup.add(fMesh);
    flameTongues.push({ mesh: fMesh, baseY: fy });
  });

  // 2.4 可真实绕铰链旋转开合的铸铁烤炉门
  const ovenDoorPivot = new THREE.Group();
  ovenDoorPivot.position.set(-0.82, 1.32, 1.14);
  ovenGroup.add(ovenDoorPivot);

  // 铸铁门板（下方实心铁板 + 上半镂空格栅窥视窗透出炉火！）
  const doorBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.82, 0.09)), ironMat);
  doorBottom.position.set(0.82, 0.41, 0);
  const doorLeftStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.92, 0.09)), ironMat);
  doorLeftStile.position.set(0.12, 1.24, 0);
  const doorRightStile = doorLeftStile.clone();
  doorRightStile.position.x = 1.52;
  const doorArchTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.78, 0.09, 8, 18, Math.PI)), ironMat);
  doorArchTop.position.set(0.82, 0.96, 0);
  ovenDoorPivot.add(doorBottom, doorLeftStile, doorRightStile, doorArchTop);

  // 铸铁窥视栅条（透出暖红火光）
  for (let b = 0; b < 5; b++) {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.82, 6)), ironMat);
    bar.position.set(0.36 + b * 0.23, 1.25, 0);
    ovenDoorPivot.add(bar);
  }
  // 左侧两枚锻铁铰链与右侧弯曲黄铜隔热把手
  [0.28, 0.95].forEach((hy) => {
    const hinge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 8)), brassMat);
    hinge.position.set(0.02, hy, 0.04);
    ovenDoorPivot.add(hinge);
  });
  const doorHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.024, 8, 14, Math.PI)), brassMat);
  doorHandle.position.set(1.44, 0.68, 0.08);
  doorHandle.rotation.y = Math.PI * 0.5;
  ovenDoorPivot.add(doorHandle);

  // 2.5 炉膛可滑动焦糖布丁烘焙托盘（触发机关后滑出炉膛！）
  const puddingTrayGroup = new THREE.Group();
  puddingTrayGroup.position.set(0, 1.36, 0.12); // 关闭时收于炉内，开门滑出至 z = 1.38
  ovenGroup.add(puddingTrayGroup);

  const trayPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.05, 0.86)), ironMat);
  trayPlate.castShadow = true;
  puddingTrayGroup.add(trayPlate);

  // 三只烤盅 + 金光流光焦糖布丁
  const puddingTopMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: puddingTopTex,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));
  const custardMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde293,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.18,
    roughness: 0.25,
  }));
  const puddingSpecs = [
    [0.0, 0.0, 0.24, 0.2],
    [-0.36, 0.1, 0.15, 0.14],
    [0.36, 0.08, 0.15, 0.14],
  ];
  puddingSpecs.forEach(([px, pz, rad, h]) => {
    const ramekin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad * 1.1, rad * 0.92, h * 0.62, 16)), porcelainWhiteMat);
    ramekin.position.set(px, 0.025 + h * 0.31, pz);
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad * 0.86, rad * 0.98, h, 16)), custardMat);
    body.position.set(px, 0.025 + h * 0.68, pz);
    const caramelCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad * 0.88, rad * 0.9, 0.04, 16)), puddingTopMat);
    caramelCap.position.set(px, 0.025 + h * 1.18, pz);
    puddingTrayGroup.add(ramekin, body, caramelCap);
  });

  // 焦糖布丁出炉金色微光光晕
  const puddingGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: softDiscTex,
    color: 0xffcf6e,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const puddingGlow = new THREE.Sprite(puddingGlowMat);
  puddingGlow.position.set(0, 0.45, 0);
  puddingGlow.scale.set(1.9, 1.4, 1);
  puddingTrayGroup.add(puddingGlow);

  // 烤炉主动态火光
  const ovenFireLight = new THREE.PointLight(0xff7e2e, 4.2, 16, 1.5);
  ovenFireLight.position.set(-4.5, 2.25, -3.1);
  root.add(ovenFireLight);

  // =========================================================================
  // 阶段二 · 核心地标 2：锻铁雕花挂架 + LatheGeometry 曲线铜锅平底锅与铆钉长柄阵（x = 0.2, z = -2.6）
  // =========================================================================
  const potRackGroup = new THREE.Group();
  potRackGroup.position.set(0.2, 4.58, -2.6);
  root.add(potRackGroup);

  // 锻铁双轨框架 + 铁艺卷草角饰 + 环环相扣立体吊链
  const rackLength = 5.4;
  [-0.22, 0.22].forEach((rz) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(rackLength, 0.085, 0.075)), ironMat);
    bar.position.z = rz;
    const brassStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(rackLength - 0.12, 0.022, 0.088)), brassMat);
    brassStrip.position.z = rz;
    potRackGroup.add(bar, brassStrip);
  });
  [-2.52, -1.26, 0, 1.26, 2.52].forEach((rx) => {
    const tie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.085, 0.56)), ironMat);
    tie.position.x = rx;
    potRackGroup.add(tie);
  });
  // 挂架两端锻铁 C 形卷草端饰与顶拱饰
  const rackScrollGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.022, 8, 16, Math.PI * 1.55));
  const chainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.048, 0.014, 6, 12));
  [-2.2, 2.2].forEach((cx) => {
    const sign = cx > 0 ? 1 : -1;
    // 环环相扣的立体锻铁吊链（每侧 2 条，共 18 节交替 90° 锁环）
    [-0.18, 0.18].forEach((cz) => {
      for (let lk = 0; lk < 19; lk++) {
        const link = new THREE.Mesh(chainLinkGeo, ironMat);
        link.position.set(cx, 0.12 + lk * 0.125, cz);
        link.rotation.y = lk % 2 === 0 ? 0 : Math.PI * 0.5;
        link.scale.set(0.72, 1.25, 0.72);
        potRackGroup.add(link);
      }
    });
    // 天花大梁锚座与黄铜装饰螺帽
    const anchor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.12, 0.52)), ironMat);
    anchor.position.set(cx, 2.52, 0);
    const scrollA = new THREE.Mesh(rackScrollGeo, ironMat);
    scrollA.position.set(sign * (rackLength * 0.5 + 0.08), 0.06, 0);
    scrollA.rotation.z = sign > 0 ? -0.4 : Math.PI - 0.4;
    const scrollFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), brassMat);
    scrollFinial.position.set(sign * (rackLength * 0.5 + 0.2), 0.12, 0);
    potRackGroup.add(anchor, scrollA, scrollFinial);
  });
  // 中央铁艺弧形拱撑
  const rackCrownCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.2, 0.04, 0),
    new THREE.Vector3(-1.1, 0.42, 0),
    new THREE.Vector3(0, 0.54, 0),
    new THREE.Vector3(1.1, 0.42, 0),
    new THREE.Vector3(2.2, 0.04, 0),
  ]);
  const rackCrown = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rackCrownCurve, 24, 0.028, 7, false)), ironMat);
  const rackCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.095, 0)), brassMat);
  rackCrest.position.set(0, 0.54, 0);
  potRackGroup.add(rackCrown, rackCrest);

  // S 形锻铁挂钩与铆钉共享几何体
  const sHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.06, 0.03),
    new THREE.Vector3(0, 0.04, -0.025),
    new THREE.Vector3(0, -0.02, 0.0),
    new THREE.Vector3(0, -0.075, 0.032),
    new THREE.Vector3(0, -0.105, -0.015),
  ]);
  const sHookGeo = tracker.geo(new THREE.TubeGeometry(sHookCurve, 14, 0.012, 6, false));
  const rivetHeadGeo = tracker.geo(new THREE.SphereGeometry(0.016, 7, 6));
  const potPbrSpec = safePbr('iron', 1.8, 1.8, 0.24);

  // 7 件大小递进抛光红铜平底锅、炖锅、漏勺与铁汤勺（全部 LatheGeometry 曲线锅体 + 铆钉长柄，支持独立敲击摆动！）
  const hangingPots = [];
  const potConfigs = [
    { x: -2.15, z: -0.1, kind: 'pan', r: 0.42, d: 0.12, hLen: 0.52, color: 0xe3844e, freq: 6.2 },
    { x: -1.42, z: 0.14, kind: 'pot', r: 0.34, d: 0.3, hLen: 0.42, color: 0xd9733f, freq: 7.1 },
    { x: -0.72, z: -0.08, kind: 'pan', r: 0.35, d: 0.1, hLen: 0.48, color: 0xec9760, freq: 7.8 },
    { x: 0.0, z: 0.12, kind: 'pan', r: 0.29, d: 0.09, hLen: 0.44, color: 0xe3844e, freq: 8.6 },
    { x: 0.72, z: -0.1, kind: 'pot', r: 0.24, d: 0.22, hLen: 0.38, color: 0xf0a068, freq: 9.4 },
    { x: 1.4, z: 0.1, kind: 'skimmer', r: 0.18, d: 0.045, hLen: 0.56, color: 0xd68c48, freq: 10.6 },
    { x: 2.02, z: -0.06, kind: 'ladle', r: 0.15, d: 0.11, hLen: 0.58, color: 0x4b5563, freq: 11.4 },
  ];

  potConfigs.forEach((cfg, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(cfg.x, -0.04, cfg.z);
    potRackGroup.add(pivot);

    // 锻铁 S 形挂钩
    const hook = new THREE.Mesh(sHookGeo, ironMat);
    pivot.add(hook);

    // 独立铜材（带手工锤纹 PBR 法线，敲击时独立点亮暖金自发光波纹）
    const pMat = tracker.mat(new THREE.MeshStandardMaterial({
      ...potPbrSpec,
      color: cfg.color,
      emissive: new THREE.Color(0xffb84d),
      emissiveIntensity: 0.0,
      roughness: cfg.kind === 'ladle' ? 0.34 : 0.18,
      metalness: 0.92,
    }));

    // 扁平弧面铆钉长柄（锻铁/黄铜柄身 + 顶部挂孔环 + 与锅体结合处的铆接固定垫片与 3 枚凸起圆头铆钉）
    const handleMat = cfg.kind === 'ladle' ? ironMat : brassMat;
    const handleGroup = new THREE.Group();
    const hFlat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, cfg.hLen, 0.016)), handleMat);
    hFlat.position.set(0, -0.1 - cfg.hLen * 0.5, 0.02);
    const hSpine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.016, cfg.hLen * 0.86, 8)), handleMat);
    hSpine.position.set(0, -0.1 - cfg.hLen * 0.5, 0.028);
    const hEye = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.01, 6, 12)), handleMat);
    hEye.position.set(0, -0.095, 0.02);
    // 锅壁结合处三角铆接垫片 + 3 枚立体圆头铜铆钉
    const bolsterY = -0.1 - cfg.hLen - 0.015;
    const bolster = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.068, 0.09, 4)), handleMat);
    bolster.rotation.y = Math.PI * 0.25;
    bolster.scale.set(1.2, 1, 0.32);
    bolster.position.set(0, bolsterY, 0.026);
    [[-0.026, bolsterY - 0.018], [0.026, bolsterY - 0.018], [0, bolsterY + 0.022]].forEach(([rx, ry]) => {
      const rv = new THREE.Mesh(rivetHeadGeo, copperBrightMat);
      rv.position.set(rx, ry, 0.044);
      handleGroup.add(rv);
    });
    handleGroup.add(hFlat, hSpine, hEye, bolster);
    pivot.add(handleGroup);

    const bodyY = -0.1 - cfg.hLen - cfg.r * 0.84;
    if (cfg.kind === 'pan') {
      // LatheGeometry 曲线外弧红铜平底煎锅（厚底 -> 流畅圆弧斜壁 -> 外翻卷边锅沿）+ 内衬亮银镀锡层
      const r = cfg.r;
      const d = cfg.d;
      const panOuterGeo = makeSafeLathe([
        [0.004, -d * 0.5],
        [r * 0.72, -d * 0.5],
        [r * 0.82, -d * 0.42],
        [r * 0.92, -d * 0.12],
        [r * 0.98, d * 0.34],
        [r * 1.04, d * 0.48],
        [r * 0.96, d * 0.52],
      ], 24);
      const panInnerGeo = makeSafeLathe([
        [0.004, -d * 0.36],
        [r * 0.7, -d * 0.36],
        [r * 0.88, d * 0.02],
        [r * 0.95, d * 0.48],
      ], 22);
      const panOuter = new THREE.Mesh(panOuterGeo, pMat);
      panOuter.rotation.x = Math.PI * 0.5;
      panOuter.position.y = bodyY;
      panOuter.castShadow = true;
      const panInner = new THREE.Mesh(panInnerGeo, tinLiningMat);
      panInner.rotation.x = Math.PI * 0.5;
      panInner.position.set(0, bodyY, 0.008);
      const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r * 0.64, 0.014, 7, 22)), brassMat);
      baseRing.position.set(0, bodyY, -d * 0.48);
      pivot.add(panOuter, panInner, baseRing);
    } else if (cfg.kind === 'pot') {
      // LatheGeometry 欧式鼓腹收颈深红铜炖锅 + 外翻卷沿 + 底部铆钉助提副耳
      const r = cfg.r;
      const d = cfg.d;
      const potOuterGeo = makeSafeLathe([
        [0.004, -d * 0.5],
        [r * 0.84, -d * 0.5],
        [r * 0.96, -d * 0.32],
        [r * 1.02, 0.0],
        [r * 0.96, d * 0.32],
        [r * 1.05, d * 0.48],
        [r * 0.95, d * 0.52],
      ], 22);
      const potInnerGeo = makeSafeLathe([
        [0.004, -d * 0.38],
        [r * 0.84, -d * 0.38],
        [r * 0.92, d * 0.46],
      ], 18);
      const potMesh = new THREE.Mesh(potOuterGeo, pMat);
      potMesh.rotation.x = Math.PI * 0.5;
      potMesh.position.y = bodyY;
      potMesh.castShadow = true;
      const potLiner = new THREE.Mesh(potInnerGeo, tinLiningMat);
      potLiner.rotation.x = Math.PI * 0.5;
      potLiner.position.set(0, bodyY, 0.01);
      const helperEar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.018, 7, 14, Math.PI)), brassMat);
      helperEar.rotation.z = Math.PI;
      helperEar.position.set(0, bodyY - r * 0.98, 0.02);
      pivot.add(potMesh, potLiner, helperEar);
    } else if (cfg.kind === 'skimmer') {
      // LatheGeometry 浅弧红铜漏勺盘 + 镂空小孔点阵
      const r = cfg.r;
      const skimGeo = makeSafeLathe([
        [0.004, -0.026], [r * 0.48, -0.022], [r * 0.86, -0.005], [r * 1.02, 0.016], [r * 0.95, 0.022],
      ], 20);
      const skimMesh = new THREE.Mesh(skimGeo, pMat);
      skimMesh.rotation.x = Math.PI * 0.5;
      skimMesh.position.y = bodyY;
      skimMesh.castShadow = true;
      const skimRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r * 0.98, 0.014, 7, 20)), brassMat);
      skimRim.position.set(0, bodyY, 0.016);
      pivot.add(skimMesh, skimRim);
    } else {
      // LatheGeometry 深肚锻铁长柄汤勺
      const r = cfg.r;
      const ladleGeo = makeSafeLathe([
        [0.004, -r * 0.72], [r * 0.5, -r * 0.64], [r * 0.85, -r * 0.34], [r * 0.98, 0.04], [r * 1.04, 0.12],
      ], 18);
      const bowl = new THREE.Mesh(ladleGeo, pMat);
      bowl.rotation.x = Math.PI * 0.55;
      bowl.position.set(0, bodyY, 0.03);
      pivot.add(bowl);
    }

    // 敲击时的金色音波扩散光环
    const waveMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffdf7a,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const waveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.18, 0.28, 22)), waveMat);
    waveRing.position.set(0, bodyY, 0.12);
    pivot.add(waveRing);

    hangingPots.push({
      pivot,
      mat: pMat,
      waveRing,
      waveMat,
      freq: cfg.freq,
      idx,
      amp: 0,
      phase: idx * 0.9,
      glow: 0,
      waveAge: 99,
    });
  });

  // =========================================================================
  // 阶段二 · 核心地标 3：百年橡木备餐岛台（斜撑牛腿 + 交叉端撑 + 实木条板搁板，x = 1.8, z = -2.9）
  // =========================================================================
  const tableGroup = new THREE.Group();
  tableGroup.position.set(1.8, 0, -2.9);
  root.add(tableGroup);

  const tableW = 6.2;
  const tableD = 1.68;
  const tableY = 0.96;

  // 宽大厚重屠夫块橡木台面 + 阶梯倒角护边 + 四角锻铁包角铆钉
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(tableW, 0.13, tableD)), oakWarmMat);
  tableTop.position.y = tableY;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableUnderLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(tableW - 0.12, 0.045, tableD - 0.1)), oakDarkMat);
  tableUnderLip.position.y = tableY - 0.085;
  tableGroup.add(tableTop, tableUnderLip);

  const cornerBracketGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.14, 0.22));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const brk = new THREE.Mesh(cornerBracketGeo, ironMat);
    brk.position.set(sx * (tableW * 0.5 - 0.08), tableY, sz * (tableD * 0.5 - 0.08));
    const rv = new THREE.Mesh(rivetHeadGeo, brassMat);
    rv.position.set(sx * (tableW * 0.5 - 0.05), tableY, sz * (tableD * 0.5 + 0.032));
    tableGroup.add(brk, rv);
  });

  // 桌裙边框与 3 只雕花镶框黄铜杯形拉手抽屉
  const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(tableW - 0.34, 0.25, tableD - 0.22)), oakDarkMat);
  apron.position.y = tableY - 0.2;
  tableGroup.add(apron);
  const cupPullGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.015, 7, 14, Math.PI));
  [-1.9, 0, 1.9].forEach((dx) => {
    const drawerTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.2, 0.035)), oakDarkMat);
    drawerTrim.position.set(dx, tableY - 0.2, tableD * 0.5 - 0.095);
    const drawerFace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.16, 0.045)), oakWarmMat);
    drawerFace.position.set(dx, tableY - 0.2, tableD * 0.5 - 0.082);
    const pullPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.065, 0.016)), brassMat);
    pullPlate.position.set(dx, tableY - 0.2, tableD * 0.5 - 0.052);
    const pullArc = new THREE.Mesh(cupPullGeo, brassMat);
    pullArc.rotation.x = Math.PI * 0.35;
    pullArc.rotation.z = Math.PI;
    pullArc.position.set(dx, tableY - 0.195, tableD * 0.5 - 0.042);
    tableGroup.add(drawerTrim, drawerFace, pullPlate, pullArc);
  });

  // 6 根重型车腰橡木桌腿 + 黄铜脚套 + 45° 实木斜撑牛腿（Knee Braces）
  const legGeo = tracker.geo(new THREE.BoxGeometry(0.18, tableY - 0.07, 0.18));
  const legBandGeo = tracker.geo(new THREE.BoxGeometry(0.21, 0.08, 0.21));
  const kneeBraceGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.44, 0.1));
  const legPositions = [
    [-tableW * 0.45, -tableD * 0.42],
    [tableW * 0.45, -tableD * 0.42],
    [-tableW * 0.45, tableD * 0.42],
    [tableW * 0.45, tableD * 0.42],
    [0, -tableD * 0.42],
    [0, tableD * 0.42],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, oakDarkMat);
    leg.position.set(lx, (tableY - 0.07) * 0.5, lz);
    leg.castShadow = true;
    const footShoe = new THREE.Mesh(legBandGeo, ironMat);
    footShoe.position.set(lx, 0.04, lz);
    const midCollar = new THREE.Mesh(legBandGeo, oakWarmMat);
    midCollar.position.set(lx, 0.34, lz);
    tableGroup.add(leg, footShoe, midCollar);

    // 纵向与横向 45° 承重斜撑牛腿（稳固支撑桌面与围裙）
    const braceDirX = lx < -0.5 ? 1 : lx > 0.5 ? -1 : 0;
    if (braceDirX !== 0) {
      const kbX = new THREE.Mesh(kneeBraceGeo, oakWarmMat);
      kbX.position.set(lx + braceDirX * 0.18, tableY - 0.44, lz);
      kbX.rotation.z = -braceDirX * 0.78;
      tableGroup.add(kbX);
    } else {
      [-1, 1].forEach((dir) => {
        const kbC = new THREE.Mesh(kneeBraceGeo, oakWarmMat);
        kbC.position.set(dir * 0.18, tableY - 0.44, lz);
        kbC.rotation.z = -dir * 0.78;
        tableGroup.add(kbC);
      });
    }
    const braceDirZ = lz < 0 ? 1 : -1;
    const kbZ = new THREE.Mesh(kneeBraceGeo, oakWarmMat);
    kbZ.position.set(lx, tableY - 0.44, lz + braceDirZ * 0.18);
    kbZ.rotation.x = braceDirZ * 0.78;
    tableGroup.add(kbZ);
  });

  // 岛台左右两端交叉 X 形橡木斜撑架（Cross X-Bracing）+ 右端黄铜毛巾挂杆与白亚麻巾
  const xBraceLen = Math.hypot(tableD * 0.78, 0.48);
  const xBraceGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.09, xBraceLen));
  [-tableW * 0.45, tableW * 0.45].forEach((ex) => {
    [-1, 1].forEach((sign) => {
      const xb = new THREE.Mesh(xBraceGeo, oakDarkMat);
      xb.position.set(ex, 0.54, 0);
      xb.rotation.x = sign * 0.36;
      tableGroup.add(xb);
    });
    const ironHub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.13, 0.13)), ironMat);
    ironHub.position.set(ex, 0.54, 0);
    tableGroup.add(ironHub);
  });
  // 右端黄铜厨房毛巾挂杆
  const towelBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 8)), brassMat);
  towelBar.rotation.x = Math.PI * 0.5;
  towelBar.position.set(tableW * 0.5 + 0.12, tableY - 0.16, 0);
  const towelCloth = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.05, 0.42, 0.44)),
    tracker.mat(new THREE.MeshStandardMaterial({ ...safePbr('tapestry', 2, 2, 0.35), color: 0xf1f5f9, roughness: 0.85 }))
  );
  towelCloth.position.set(tableW * 0.5 + 0.12, tableY - 0.36, 0.08);
  tableGroup.add(towelBar, towelCloth);

  // 下层透气实木条板搁板（纵横托木 + 9 条独立橡木搁板条）
  [-tableD * 0.38, tableD * 0.38].forEach((rz) => {
    const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(tableW - 0.36, 0.09, 0.09)), oakDarkMat);
    rail.position.set(0, 0.25, rz);
    tableGroup.add(rail);
  });
  const slatGeo = tracker.geo(new THREE.BoxGeometry(tableW - 0.48, 0.045, 0.115));
  for (let s = 0; s < 9; s++) {
    const sz = -tableD * 0.36 + (s / 8) * (tableD * 0.72);
    const slat = new THREE.Mesh(slatGeo, s % 2 === 0 ? oakDarkMat : oakWarmMat);
    slat.position.set(0, 0.295, sz);
    slat.receiveShadow = true;
    tableGroup.add(slat);
  }

  // 下层搁板道具：堆叠白瓷盘、Lathe 曲线大红铜盆、面粉罐与黄铜提耳
  for (let p = 0; p < 5; p++) {
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.18, 0.032, 16)), porcelainWhiteMat);
    plate.position.set(-2.1, 0.34 + p * 0.036, 0.08);
    tableGroup.add(plate);
  }
  const copperBasinGeo = makeSafeLathe([
    [0.004, 0.0], [0.24, 0.0], [0.33, 0.09], [0.37, 0.21], [0.39, 0.25], [0.35, 0.26],
  ], 20);
  const copperBasin = new THREE.Mesh(copperBasinGeo, copperBrightMat);
  copperBasin.position.set(-1.1, 0.32, 0.0);
  [-0.37, 0.37].forEach((hx) => {
    const handle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.06, 0.014, 6, 12)), brassMat);
    handle.position.set(-1.1 + hx, 0.5, 0.0);
    tableGroup.add(handle);
  });
  const flourJar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 14)), porcelainWhiteMat);
  flourJar.position.set(1.15, 0.53, -0.05);
  const jarLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 14)), oakWarmMat);
  jarLid.position.set(1.15, 0.76, -0.05);
  tableGroup.add(copperBasin, flourJar, jarLid);

  // --- 案面道具 A（左区）：原木切菜板、发酵蓬松面团与擀面杖 ---
  const boardMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc5935f, roughness: 0.65 }));
  const cuttingBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.055, 0.76)), boardMat);
  cuttingBoard.position.set(-2.22, tableY + 0.098, 0.12);
  tableGroup.add(cuttingBoard);

  // 撒落雪白面粉薄层
  const flourDust = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.34, 18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfdfbf5, roughness: 0.96, transparent: true, opacity: 0.85 }))
  );
  flourDust.rotation.x = -Math.PI * 0.5;
  flourDust.position.set(-2.3, tableY + 0.129, 0.12);
  tableGroup.add(flourDust);

  // 发酵面团（呼吸般轻微起伏）
  const doughMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7e7c4, roughness: 0.88 }));
  const doughMesh = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 16, 12)), doughMat);
  doughMesh.scale.set(1.25, 0.62, 1.12);
  doughMesh.position.set(-2.32, tableY + 0.22, 0.12);
  tableGroup.add(doughMesh);

  // 擀面杖
  const pinGroup = new THREE.Group();
  pinGroup.position.set(-1.82, tableY + 0.165, 0.24);
  pinGroup.rotation.y = 0.42;
  const pinBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.46, 12)), boardMat);
  pinBody.rotation.z = Math.PI * 0.5;
  const pinH1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 10)), oakDarkMat);
  pinH1.rotation.z = Math.PI * 0.5;
  pinH1.position.x = -0.29;
  const pinH2 = pinH1.clone();
  pinH2.position.x = 0.29;
  pinGroup.add(pinBody, pinH1, pinH2);
  tableGroup.add(pinGroup);

  // --- 案面道具 B（中左区）：刚出炉的金黄冰糖苹果派（微交互 4 实体！）---
  // 全局 x ≈ 1.8 - 0.45 = 1.35, z ≈ -2.9 + 0.22 = -2.68
  const pieGroup = new THREE.Group();
  pieGroup.position.set(-0.45, tableY + 0.07, 0.22);
  tableGroup.add(pieGroup);

  const pieDish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.36, 0.12, 24)), porcelainWhiteMat);
  pieDish.position.y = 0.06;
  pieGroup.add(pieDish);

  const pieTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: applePieTex,
    emissive: new THREE.Color(0xb45309),
    emissiveIntensity: 0.14,
    roughness: 0.44,
  }));
  const pieFillingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: new THREE.Color(0x92400e),
    emissiveIntensity: 0.22,
    roughness: 0.3,
  }));

  // 派主体（缺角扇形：5/6 圆）+ 独立可偷尝的 1/6 派角！
  const pieMainBody = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.41, 0.37, 0.11, 24, 1, false, Math.PI / 3, Math.PI * 5 / 3)),
    pieTopMat
  );
  pieMainBody.position.y = 0.115;
  const pieInnerFill = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.35, 0.08, 20)), pieFillingMat);
  pieInnerFill.position.y = 0.092;

  const pieSliceGroup = new THREE.Group();
  const pieSlice = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.41, 0.37, 0.112, 10, 1, false, 0, Math.PI / 3)),
    pieTopMat
  );
  pieSlice.position.y = 0.116;
  pieSliceGroup.add(pieSlice);

  // 旁边放着银色甜品小叉
  const forkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.95 }));
  const silverFork = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.012, 0.28)), forkMat);
  silverFork.position.set(0.54, 0.02, 0.18);
  silverFork.rotation.y = -0.3;

  pieGroup.add(pieMainBody, pieInnerFill, pieSliceGroup, silverFork);

  // --- 案面道具 C（中右区）：编织莓果篮 + 多彩玻璃香料罐阵 ---
  const basketGroup = new THREE.Group();
  basketGroup.position.set(0.76, tableY + 0.07, -0.18);
  tableGroup.add(basketGroup);

  const wickerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa67844, roughness: 0.86 }));
  const basketBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.26, 0.24, 16)), wickerMat);
  basketBody.position.y = 0.12;
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.032, 8, 20)), wickerMat);
  basketRim.rotation.x = Math.PI * 0.5;
  basketRim.position.y = 0.24;
  const basketHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.024, 8, 18, Math.PI)), wickerMat);
  basketHandle.position.y = 0.24;
  basketGroup.add(basketBody, basketRim, basketHandle);

  // 满满一篮红草莓/覆盆子与蓝莓球群
  const berryRedMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }));
  const berryBlueMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.32 }));
  const berryGeo = tracker.geo(new THREE.SphereGeometry(0.056, 10, 8));
  const berryRng = createSeededRng(3319);
  for (let b = 0; b < 22; b++) {
    const ang = berryRng() * Math.PI * 2;
    const rad = berryRng() * 0.24;
    const by = 0.2 + (1 - rad / 0.28) * 0.11 + berryRng() * 0.04;
    const berry = new THREE.Mesh(berryGeo, b % 2 === 0 ? berryRedMat : berryBlueMat);
    berry.position.set(Math.cos(ang) * rad, by, Math.sin(ang) * rad);
    basketGroup.add(berry);
  }

  // 6 只玻璃香料罐阵（肉桂/藏红花/星茴/薄荷/霜糖/香草）
  const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0f9ff,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.44,
    clearcoat: 1.0,
  }));
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9c6e44, roughness: 0.9 }));
  const spiceColors = [0x9a3412, 0xf59e0b, 0xa855f7, 0x10b981, 0x38bdf8, 0xfef08a];
  spiceColors.forEach((sc, i) => {
    const gx = 0.38 + (i % 3) * 0.28;
    const gz = 0.32 + Math.floor(i / 3) * 0.26;
    const jh = 0.24 + (i % 2) * 0.06;
    const powderMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: sc,
      emissive: new THREE.Color(sc),
      emissiveIntensity: 0.15,
      roughness: 0.72,
    }));
    const powder = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, jh * 0.68, 12)), powderMat);
    powder.position.set(gx, tableY + 0.08 + jh * 0.34, gz);
    const jar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.082, jh, 12)), glassMat);
    jar.position.set(gx, tableY + 0.08 + jh * 0.5, gz);
    const cork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.048, 0.06, 10)), corkMat);
    cork.position.set(gx, tableY + 0.08 + jh + 0.02, gz);
    tableGroup.add(powder, jar, cork);
  });

  // --- 案面道具 D（最右区 · 创意亮点②）：黄铜魔导双盘天平秤 ---
  // 全局 x ≈ 1.8 + 2.15 = 3.95, z ≈ -2.9 + 0.12 = -2.78
  const scaleGroup = new THREE.Group();
  scaleGroup.position.set(2.15, tableY + 0.07, 0.12);
  tableGroup.add(scaleGroup);

  // 雕花圆阶底座 + 黄铜中柱 + 顶部弧形刻度环
  const scaleBase1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.32, 0.08, 18)), brassMat);
  scaleBase1.position.y = 0.04;
  const scaleBase2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.22, 0.08, 16)), brassMat);
  scaleBase2.position.y = 0.12;
  const scalePillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.055, 0.92, 12)), brassMat);
  scalePillar.position.y = 0.6;
  const scaleArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.016, 8, 18, Math.PI)), brassMat);
  scaleArc.position.y = 0.96;
  scaleGroup.add(scaleBase1, scaleBase2, scalePillar, scaleArc);

  // 中央魔导晶核（随调配秘方实时变色闪耀！）
  const scaleCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa78bfa,
    emissive: new THREE.Color(0x8b5cf6),
    emissiveIntensity: 1.4,
    roughness: 0.12,
    metalness: 0.2,
  }));
  const scaleCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), scaleCoreMat);
  scaleCore.position.y = 1.15;
  scaleGroup.add(scaleCore);

  // 可真实摇摆的天平横梁 pivot
  const scaleBeamPivot = new THREE.Group();
  scaleBeamPivot.position.y = 1.02;
  scaleGroup.add(scaleBeamPivot);

  const scaleBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.042, 0.042)), brassMat);
  const scalePointer = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.025, 0.18, 6)), brassMat);
  scalePointer.rotation.z = Math.PI;
  scalePointer.position.y = -0.11;
  scaleBeamPivot.add(scaleBeam, scalePointer);

  // 左右垂挂红铜秤盘（通过反旋转始终保持水平！）
  function createScalePan(sideX, hasWeights) {
    const panPivot = new THREE.Group();
    panPivot.position.set(sideX, 0, 0);
    scaleBeamPivot.add(panPivot);

    // 3 根垂吊铜链
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2;
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 6)), brassMat);
      chain.position.set(Math.cos(a) * 0.1, -0.28, Math.sin(a) * 0.1);
      chain.rotation.z = Math.cos(a) * 0.34;
      chain.rotation.x = -Math.sin(a) * 0.34;
      panPivot.add(chain);
    }

    const panDish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.23, 0.15, 0.048, 18)), copperBrightMat);
    panDish.position.y = -0.55;
    panPivot.add(panDish);

    if (hasWeights) {
      // 右盘：阶梯黄铜砝码 + 魔导水晶石
      [[-0.06, 0.08, 0.04], [0.07, 0.055, -0.04]].forEach(([wx, wh, wz]) => {
        const wt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, wh, 10)), brassMat);
        wt.position.set(wx, -0.525 + wh * 0.5, wz);
        panPivot.add(wt);
      });
      const crystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), scaleCoreMat);
      crystal.position.set(0.01, -0.46, 0.05);
      panPivot.add(crystal);
    } else {
      // 左盘：发光异国香料粉末小丘
      const mound = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.095, 14)), scaleCoreMat);
      mound.position.y = -0.49;
      panPivot.add(mound);
    }
    return panPivot;
  }
  const scalePanL = createScalePan(-0.54, false);
  const scalePanR = createScalePan(0.54, true);

  // 案台后上方倒挂的 6 束风干草药（迷迭香/薰衣草/鼠尾草/干红椒/麦穗）
  const hangingHerbs = [];
  const herbSpecs = [
    { x: -0.4, color: 0x3b6e38, tip: 0x4d8c46 },
    { x: 0.45, color: 0x6d4c9c, tip: 0xa78bfa },
    { x: 1.3, color: 0x5c7c66, tip: 0x86a890 },
    { x: 2.15, color: 0xb91c1c, tip: 0xef4444 },
    { x: 3.0, color: 0xca8a04, tip: 0xfacc15 },
    { x: 3.85, color: 0x6d4c9c, tip: 0xc4b5fd },
  ];
  const herbBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 5.2, 8)), oakDarkMat);
  herbBar.rotation.z = Math.PI * 0.5;
  herbBar.position.set(1.75, 5.18, -4.45);
  root.add(herbBar);

  herbSpecs.forEach((hs, i) => {
    const hg = new THREE.Group();
    hg.position.set(hs.x, 5.15, -4.45);
    const twine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.32, 6)), corkMat);
    twine.position.y = -0.16;
    hg.add(twine);
    const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: hs.color, roughness: 0.85 }));
    const tipMat = tracker.mat(new THREE.MeshStandardMaterial({ color: hs.tip, roughness: 0.8 }));
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const sprig = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.075, 0.48, 6)), s % 2 === 0 ? stemMat : tipMat);
      sprig.position.set(Math.cos(a) * 0.055, -0.52, Math.sin(a) * 0.055);
      sprig.rotation.z = Math.cos(a) * 0.22;
      hg.add(sprig);
    }
    root.add(hg);
    hangingHerbs.push({ group: hg, phase: i * 1.15 });
  });

  // =========================================================================
  // 阶段二 · 周边满格精致陈设（碗柜、水缸水槽、面粉麻袋、柴堆、黑板、吊灯、烛台）
  // =========================================================================

  // 2.6 右后方橡木餐具碗柜（x = 10.6, z = -5.1）
  const cupboardGroup = new THREE.Group();
  cupboardGroup.position.set(10.6, 0, -5.1);
  root.add(cupboardGroup);

  const cupBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4, 1.15, 0.92)), oakDarkMat);
  cupBase.position.y = 0.575;
  cupBase.castShadow = true;
  const cupBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.32, 2.55, 0.14)), oakDarkMat);
  cupBack.position.set(0, 2.42, -0.36);
  const cupCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.62, 0.2, 0.92)), oakDarkMat);
  cupCrown.position.set(0, 3.75, -0.04);
  [-1.62, 1.62].forEach((sx) => {
    const side = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 2.55, 0.72)), oakDarkMat);
    side.position.set(sx, 2.42, -0.06);
    cupboardGroup.add(side);
  });
  cupboardGroup.add(cupBase, cupBack, cupCrown);

  // 三层置物板：白瓷盘阵、蓝纹茶壶组、红酒瓶
  const wineGreenMat = tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x14532d, roughness: 0.14, clearcoat: 1.0 }));
  const wineRedMat = tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x7f1d1d, roughness: 0.14, clearcoat: 1.0 }));
  [1.75, 2.45, 3.12].forEach((sy, sIdx) => {
    const shelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.08, 0.64)), oakWarmMat);
    shelf.position.set(0, sy, -0.08);
    cupboardGroup.add(shelf);
    if (sIdx === 0) {
      // 第一层：蓝纹陶瓷茶壶与茶杯
      [-1.05, 0.05, 1.0].forEach((tx, ti) => {
        const pot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18, 14, 12)), ti === 1 ? royalBlueMat : porcelainWhiteMat);
        pot.position.set(tx, sy + 0.2, -0.04);
        const lid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 8, 8)), brassMat);
        lid.position.set(tx, sy + 0.39, -0.04);
        cupboardGroup.add(pot, lid);
      });
    } else if (sIdx === 1) {
      // 第二层：一字排开竖立描金白瓷餐盘
      for (let p = 0; p < 7; p++) {
        const px = -1.26 + p * 0.42;
        const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.15, 0.03, 16)), porcelainWhiteMat);
        dish.rotation.x = Math.PI * 0.44;
        dish.position.set(px, sy + 0.22, -0.14);
        cupboardGroup.add(dish);
      }
    } else {
      // 第三层：优雅排列的酒瓶与高脚铜杯
      for (let b = 0; b < 6; b++) {
        const bx = -1.15 + b * 0.46;
        const bMat = b % 2 === 0 ? wineGreenMat : wineRedMat;
        const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.08, 0.34, 10)), bMat);
        body.position.set(bx, sy + 0.21, -0.05);
        const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.04, 0.16, 8)), bMat);
        neck.position.set(bx, sy + 0.44, -0.05);
        cupboardGroup.add(body, neck);
      }
    }
  });

  // 2.7 靠左后方石砌洗菜水槽、铜鹅颈水龙头与大陶土水缸（x = -11.0, z = -4.95）
  const sinkGroup = new THREE.Group();
  sinkGroup.position.set(-11.0, 0, -4.95);
  root.add(sinkGroup);

  const sinkBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.96, 1.05)), stonePorcelainMat);
  sinkBase.position.y = 0.48;
  sinkBase.castShadow = true;
  const sinkWaterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.25,
  }));
  const sinkWater = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.92, 0.68)), sinkWaterMat);
  sinkWater.rotation.x = -Math.PI * 0.5;
  sinkWater.position.set(0, 0.97, 0.04);
  // 铜鹅颈水龙头
  const faucetPipe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.48, 10)), brassMat);
  faucetPipe.position.set(0, 1.2, -0.34);
  const faucetArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.028, 8, 14, Math.PI)), brassMat);
  faucetArc.rotation.y = Math.PI * 0.5;
  faucetArc.position.set(0, 1.42, -0.2);
  sinkGroup.add(sinkBase, sinkWater, faucetPipe, faucetArc);

  // 旁边硕大的红陶釉面大水缸
  const clayMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa45435, roughness: 0.62, metalness: 0.06 }));
  const vatPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.48, 0.46),
    new THREE.Vector2(0.46, 0.86),
    new THREE.Vector2(0.38, 1.02),
    new THREE.Vector2(0.42, 1.08),
  ];
  const waterVat = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(vatPts, 20)), clayMat);
  waterVat.position.set(-1.75, 0, 0.15);
  waterVat.castShadow = true;
  const vatWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.36, 16)), sinkWaterMat);
  vatWater.rotation.x = -Math.PI * 0.5;
  vatWater.position.set(-1.75, 0.96, 0.15);
  sinkGroup.add(waterVat, vatWater);

  // 2.8 烤炉左侧劈柴堆与面粉麻袋（微交互 5：柴堆添薪实体！x = -8.2, z = -3.85）
  const firewoodGroup = new THREE.Group();
  firewoodGroup.position.set(-8.2, 0, -3.85);
  root.add(firewoodGroup);

  // 锻铁柴架 + 整齐层叠松木柴
  const rackFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 1.05, 0.64)), ironMat);
  rackFrameL.position.set(-0.62, 0.525, 0);
  const rackFrameR = rackFrameL.clone();
  rackFrameR.position.x = 0.62;
  const rackFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.07, 0.64)), ironMat);
  rackFloor.position.y = 0.12;
  firewoodGroup.add(rackFrameL, rackFrameR, rackFloor);

  for (let row = 0; row < 4; row++) {
    const cnt = 5 - (row % 2);
    for (let k = 0; k < cnt; k++) {
      const lx = (k - (cnt - 1) * 0.5) * 0.22;
      const ly = 0.24 + row * 0.18;
      const log = new THREE.Mesh(logGeo, logMat);
      log.rotation.x = Math.PI * 0.5;
      log.position.set(lx, ly, 0);
      const cut = new THREE.Mesh(logCapGeo, logCutMat);
      cut.position.set(lx, ly, 0.42);
      firewoodGroup.add(log, cut);
    }
  }

  // 鼓鼓的面粉亚麻袋组（分别放在左后与右后）
  const burlapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcab087, roughness: 0.94 }));
  const flourFillMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfefcf5, roughness: 0.95 }));
  function addFlourSack(sx, sz, sc = 1.0) {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    const body = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.42 * sc, 14, 12)), burlapMat);
    body.scale.set(1.0, 1.28, 0.88);
    body.position.y = 0.46 * sc;
    body.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28 * sc, 0.22 * sc, 0.18 * sc, 12)), burlapMat);
    collar.position.y = 0.92 * sc;
    const topFlour = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.24 * sc, 12)), flourFillMat);
    topFlour.rotation.x = -Math.PI * 0.5;
    topFlour.position.y = 0.99 * sc;
    sg.add(body, collar, topFlour);
    root.add(sg);
  }
  addFlourSack(-9.35, -3.55, 1.0);
  addFlourSack(-9.95, -3.05, 0.82);
  addFlourSack(7.35, -4.65, 1.04);
  addFlourSack(8.1, -4.4, 0.86);

  // 2.9 每日甜点手写黑板挂牌（后墙居中偏右 x = 2.6, y = 2.65, z = -5.82）
  const boardFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.65, 1.72, 0.1)), oakDarkMat);
  boardFrame.position.set(2.6, 2.72, -5.82);
  const boardFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(2.44, 1.52)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: menuBoardTex, roughness: 0.85 }))
  );
  boardFace.position.set(2.6, 2.72, -5.76);
  root.add(boardFrame, boardFace);

  // 2.10 两盏暖光铁艺吊灯 + 四组挂壁铸铁双头烛台
  const chandeliers = [];
  [-5.2, 6.2].forEach((cx) => {
    const ch = H.createChandelier(tracker, { radius: 1.25, candles: 8, withLight: true });
    ch.group.position.set(cx, 5.25, -0.55);
    root.add(ch.group);
    chandeliers.push(ch);
  });

  // 挂壁铸铁烛台
  const wallCandles = [];
  const sconceXs = [-8.2, -1.6, 5.2, 11.2];
  const flameBasicMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf78 }));
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 }));
  sconceXs.forEach((sx, i) => {
    const sc = new THREE.Group();
    sc.position.set(sx, 3.05, -5.42);
    const plate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.44, 0.06)), ironMat);
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.05, 0.24)), ironMat);
    arm.position.set(0, -0.05, 0.14);
    sc.add(plate, arm);
    [-0.17, 0.17].forEach((ox) => {
      const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.22, 6)), waxMat);
      wax.position.set(ox, 0.08, 0.22);
      const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.038, 0.13, 6)), flameBasicMat);
      fl.position.set(ox, 0.24, 0.22);
      sc.add(wax, fl);
      wallCandles.push({ fl, phase: i * 1.7 + ox * 5 });
    });
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: softDiscTex,
      color: 0xffcb72,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.24, 0.26);
    halo.scale.set(1.45, 1.45, 1);
    sc.add(halo);
    root.add(sc);
  });

  // 2.11 备餐长案与铜锅区上方暖金补光点光源
  const tableWarmLight = new THREE.PointLight(0xffd794, 2.2, 14, 1.6);
  tableWarmLight.position.set(1.8, 3.6, -1.6);
  root.add(tableWarmLight);

  // 2.12 前景左右低矮装饰（z = 3.8..5.0，营造电影级 HD-2D 前景景深，绝不遮挡玩家！）
  const barrelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5d3b24, roughness: 0.78 }));
  function addOakBarrel(bx, bz, scale = 1.0) {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42 * scale, 0.46 * scale, 0.96 * scale, 14)), barrelMat);
    body.position.y = 0.48 * scale;
    body.castShadow = true;
    bg.add(body);
    [0.2, 0.76].forEach((hy) => {
      const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45 * scale, 0.022 * scale, 6, 16)), ironMat);
      hoop.rotation.x = Math.PI * 0.5;
      hoop.position.y = hy * scale;
      bg.add(hoop);
    });
    root.add(bg);
  }
  addOakBarrel(-12.6, 4.15, 0.95);
  addOakBarrel(-11.4, 4.6, 0.76);
  addOakBarrel(12.2, 4.25, 0.92);
  addFlourSack(11.1, 4.55, 0.78);

  // =========================================================================
  // 阶段三 · 6 套专属动态 3D 粒子系统（火星、焦糖香气、五彩香料火花、热气、寒雾、晨光微尘）
  // =========================================================================

  // 粒子辅助构造器
  function createParticlePool(count, { size = 0.25, opacity = 0.85, color = 0xffffff, vertexColors = false, blending = THREE.AdditiveBlending } = {}) {
    const positions = new Float32Array(count * 3);
    const colors = vertexColors ? new Float32Array(count * 3) : null;
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    if (colors) geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = tracker.mat(new THREE.PointsMaterial({
      size,
      map: softDiscTex,
      color,
      vertexColors,
      transparent: true,
      opacity,
      depthWrite: false,
      blending,
    }));
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    root.add(points);
    return { geo, mat, points, positions, colors };
  }

  // 3.1 烤炉火星上升粒子（64 颗）
  const emberCount = 64;
  const emberPool = createParticlePool(emberCount, { size: 0.22, opacity: 0.92, color: 0xff9b38 });
  const emberState = Array.from({ length: emberCount }, () => ({
    x: -4.5 + (Math.random() - 0.5) * 1.1,
    y: 1.45 + Math.random() * 4.4,
    z: -4.4 + (Math.random() - 0.5) * 0.8,
    vy: 0.7 + Math.random() * 1.2,
    phase: Math.random() * Math.PI * 2,
  }));

  // 3.2 焦糖香气金色涡旋粒子（96 颗，开门出炉时猛烈螺旋上升！）
  const aromaCount = 96;
  const aromaPool = createParticlePool(aromaCount, { size: 0.36, opacity: 0.0, color: 0xffd670 });
  const aromaState = Array.from({ length: aromaCount }, (_, i) => ({
    angle: (i / aromaCount) * Math.PI * 6,
    radius: 0.2 + Math.random() * 0.85,
    y: 1.55 + Math.random() * 4.2,
    speed: 0.55 + Math.random() * 0.75,
    spin: 1.2 + Math.random() * 1.4,
  }));

  // 3.3 五彩异国香料火花粒子喷泉（110 颗，围绕魔导秤 x=3.95, y=2.1, z=-2.78 爆发！）
  const spiceSparkCount = 110;
  const spiceSparkPool = createParticlePool(spiceSparkCount, {
    size: 0.3,
    opacity: 0.95,
    color: 0xffffff,
    vertexColors: true,
  });
  const spicePalette = [
    new THREE.Color(0xf43f5e), // 玫瑰红
    new THREE.Color(0xfbbf24), // 藏红花金
    new THREE.Color(0x34d399), // 北境薄荷翠
    new THREE.Color(0xc084fc), // 巴依星茴紫
    new THREE.Color(0x38bdf8), // 冰晶霜蓝
  ];
  const spiceSparkState = Array.from({ length: spiceSparkCount }, (_, i) => {
    const col = spicePalette[i % spicePalette.length];
    spiceSparkPool.colors[i * 3] = col.r;
    spiceSparkPool.colors[i * 3 + 1] = col.g;
    spiceSparkPool.colors[i * 3 + 2] = col.b;
    return {
      x: 3.95, y: -10, z: -2.78,
      vx: 0, vy: 0, vz: 0,
      life: 0, maxLife: 1,
    };
  });
  spiceSparkPool.geo.attributes.color.needsUpdate = true;

  function triggerSpiceFountain(themeHex) {
    const accent = new THREE.Color(themeHex);
    for (let i = 0; i < spiceSparkCount; i++) {
      const st = spiceSparkState[i];
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.65 + Math.random() * 2.1;
      st.x = 3.95 + (Math.random() - 0.5) * 0.95;
      st.y = 1.85 + Math.random() * 0.35;
      st.z = -2.78 + (Math.random() - 0.5) * 0.45;
      st.vx = Math.cos(ang) * spd;
      st.vy = 2.0 + Math.random() * 2.8;
      st.vz = Math.sin(ang) * spd * 0.75;
      st.maxLife = 1.4 + Math.random() * 1.4;
      st.life = st.maxLife;
      // 混合五彩基底与当次秘方主色
      const baseCol = i % 3 === 0 ? accent : spicePalette[i % spicePalette.length];
      spiceSparkPool.colors[i * 3] = baseCol.r;
      spiceSparkPool.colors[i * 3 + 1] = baseCol.g;
      spiceSparkPool.colors[i * 3 + 2] = baseCol.b;
    }
    spiceSparkPool.geo.attributes.color.needsUpdate = true;
  }

  // 3.4 苹果派热气与烟囱炊烟（48 颗温柔白金微光蒸汽）
  const steamCount = 48;
  const steamPool = createParticlePool(steamCount, {
    size: 0.46,
    opacity: 0.34,
    color: 0xfff5e0,
    blending: THREE.NormalBlending,
  });
  const steamState = Array.from({ length: steamCount }, (_, i) => {
    const isPie = i < 28;
    return {
      isPie,
      x: isPie ? 1.35 + (Math.random() - 0.5) * 0.42 : -4.5 + (Math.random() - 0.5) * 0.55,
      y: isPie ? 1.22 + Math.random() * 1.65 : 5.6 + Math.random() * 2.0,
      z: isPie ? -2.68 + (Math.random() - 0.5) * 0.42 : -4.6 + (Math.random() - 0.5) * 0.4,
      vy: isPie ? 0.32 + Math.random() * 0.25 : 0.45 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
    };
  });

  // 3.5 地窖冰蓝冷雾粒子（52 颗，在右侧 x ≈ 14.5 拱门低空流动，冷暖对照！）
  const chillMistCount = 52;
  const chillMistPool = createParticlePool(chillMistCount, {
    size: 0.92,
    opacity: 0.42,
    color: 0x7dd3fc,
    blending: THREE.AdditiveBlending,
  });
  const chillMistState = Array.from({ length: chillMistCount }, () => ({
    x: 13.3 + Math.random() * 2.2,
    y: 0.18 + Math.random() * 2.0,
    z: -0.9 + Math.random() * 2.6,
    vx: -0.35 - Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2,
  }));

  // 3.6 晨光面粉悬浮微尘粒子（85 颗）
  const dustCount = 85;
  const dustPool = createParticlePool(dustCount, { size: 0.16, opacity: 0.5, color: 0xffeec2 });
  const dustState = Array.from({ length: dustCount }, () => ({
    x: -13.5 + Math.random() * 26.0,
    y: 0.6 + Math.random() * 5.8,
    z: -4.5 + Math.random() * 7.2,
    phase: Math.random() * Math.PI * 2,
    speed: 0.3 + Math.random() * 0.5,
  }));

  // =========================================================================
  // 阶段四 · 5 个高表现力微交互 + 2 项独家机关奇观状态机
  // =========================================================================
  const interactMarkers = [];
  function registerInteractMarker(x, z, color) {
    const mk = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    mk.group.position.set(x, 0, z);
    root.add(mk.group);
    interactMarkers.push(mk);
  }

  // 交互状态变量
  let ovenOpen = false;
  let ovenDoorAngle = 0; // 当前角度（0 .. 1.95 rad）
  let ovenTrayZ = 0.12;  // 托盘 Z 位置（0.12 炉内 .. 1.38 出炉）
  let ovenHeatBoost = 0; // 额外火力跃升
  let aromaBurst = 0;    // 焦糖香气爆发强度
  let ovenBakeCount = 0;

  let scaleAngle = 0;
  let scaleVel = 0;
  let scaleRecipeIdx = -1;
  let scaleCoreGlow = 0;
  const SPICE_RECIPES = [
    {
      name: '巴依星茴蜜',
      color: 0xc084fc,
      line: '魔导天平精准停在黄金刻度！紫色星辉与甜辛香气同时迸发——原来学院食堂最神秘的「巴依星茴蜜」配方，公爵府厨房早就藏着一罐。',
    },
    {
      name: '北境薄荷霜糖',
      color: 0x38bdf8,
      line: '冰蓝色结晶火花如细雪飞舞，薄荷清冽直冲鼻尖！希尔维亚眼睛一亮：「这股凉意，和我的冰系魔力简直绝配……」',
    },
    {
      name: '维斯特利亚红茶香料',
      color: 0xfbbf24,
      line: '藏红花与佛手柑的暖金光尘在铜盘上旋舞，满室顿时弥漫起三姐妹午后茶会最熟悉的典雅香气。',
    },
    {
      name: '龙息肉桂粉',
      color: 0xf43f5e,
      line: '赤红暖光火花啪地炸开！辛甜醇厚的肉桂热气扑面而来，撒在热可可或苹果派上准能暖透一整个寒冬。',
    },
  ];

  // 红铜锅阵打击乐节拍队列（纯时间驱动，无 setTimeout 泄漏）
  const potStrikeQueue = [];
  let potSongIdx = 0;

  // 冰糖苹果派偷尝状态
  let pieBitten = false;
  let pieTasteCount = 0;
  let pieSparkBoost = 0;

  // 添薪状态
  let firewoodStokeCount = 0;
  let firewoodShake = 0;

  // 注册 5 个地面微交互光环
  registerInteractMarker(-4.5, -1.6, 0xff9f43); // 焦糖布丁烘焙炉机关
  registerInteractMarker(3.8, -1.4, 0xc084fc);  // 香料调配魔导秤
  registerInteractMarker(-0.2, -1.5, 0xe89b5a); // 红铜锅阵打击乐
  registerInteractMarker(1.4, -1.4, 0xfcd34d);  // 偷尝冰糖苹果派
  registerInteractMarker(-8.2, -1.4, 0xf97316); // 柴堆添薪与暖炉祈暖

  const interactables = [
    // 创意亮点①：焦糖布丁烘焙炉机关
    {
      id: 'caramel_oven',
      label: '焦糖布丁烘焙炉机关',
      prompt: '按 [E] 拉开铸铁烤炉门 · 出炉焦糖布丁',
      x: -4.5,
      z: -1.6,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        ovenOpen = !ovenOpen;
        if (ovenOpen) {
          ovenBakeCount++;
          ovenHeatBoost = 1.65;
          aromaBurst = 1.45;
          playSfx('fire');
          playSfx('chime');
          triggerAtmospherePulse({ color: 0xffa94d, intensity: 6.5, x: -4.5, y: 2.2, z: -2.0 });
          const lines = [
            '「咔哒——」铸铁炉门豁然洞开，炙热炉火映亮烤盘！三盅琥珀镜面焦糖布丁滑出炉膛，浓郁的焦糖奶香瞬间席卷了整间厨房！',
            '金黄脆壳在暖光下泛着诱人微光，希尔维亚悄悄咽了口唾沫：「就趁热试一口温度……这也是为了确保妹妹们的下午茶万无一失嘛。」',
            '又一炉完美火候的焦糖布丁出炉！甜暖的焦糖香气如金色丝带般盘旋升空，连冷冽的晨风都被烘得软绵绵的。',
          ];
          notify(lines[(ovenBakeCount - 1) % lines.length], 4600);
          this.prompt = '按 [E] 合上烤炉门 · 闷烤焦糖脆皮';
        } else {
          ovenHeatBoost = 0.65;
          playSfx('door');
          playSfx('fire');
          triggerAtmospherePulse({ color: 0xff7b29, intensity: 3.4, x: -4.5, y: 2.0, z: -2.6 });
          notify('「哐当」一声合拢厚重的铸铁炉门，炭火透过铁栅格低低跃动，静静把下一批布丁闷出酥脆的琥珀糖衣。', 3800);
          this.prompt = '按 [E] 拉开铸铁烤炉门 · 出炉焦糖布丁';
        }
      },
    },

    // 创意亮点②：香料调配魔导秤
    {
      id: 'spice_scale',
      label: '香料调配魔导秤',
      prompt: '按 [E] 拨动黄铜魔导秤 · 调配异国香料',
      x: 3.8,
      z: -1.4,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        scaleRecipeIdx = (scaleRecipeIdx + 1) % SPICE_RECIPES.length;
        const recipe = SPICE_RECIPES[scaleRecipeIdx];
        scaleVel = (scaleRecipeIdx % 2 === 0 ? 1 : -1) * 3.8;
        scaleCoreGlow = 1.8;
        scaleCoreMat.color.setHex(recipe.color);
        scaleCoreMat.emissive.setHex(recipe.color);
        triggerSpiceFountain(recipe.color);
        playSfx('magic');
        triggerAtmospherePulse({ color: recipe.color, intensity: 5.8, x: 4.0, y: 2.2, z: -2.2 });
        notify(`✦ 魔导秘方调配成功【${recipe.name}】——${recipe.line}`, 4800);
      },
    },

    // 微交互 3：红铜锅阵打击乐
    {
      id: 'copper_pots',
      label: '红铜锅阵打击乐',
      prompt: '按 [E] 敲响悬垂红铜锅阵 · 演奏厨房协奏曲',
      x: -0.2,
      z: -1.5,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        potSongIdx++;
        const mode = potSongIdx % 3;
        potStrikeQueue.length = 0;
        const order = mode === 1
          ? [0, 1, 2, 3, 4, 5, 6]
          : mode === 2
            ? [6, 5, 4, 3, 2, 1, 0]
            : [0, 2, 4, 6, 5, 3, 1];
        order.forEach((potIdx, step) => {
          potStrikeQueue.push({
            delay: step * 0.125,
            potIdx,
            sfx: step % 2 === 0 ? 'bell' : 'chime',
            playSfx,
          });
        });
        triggerAtmospherePulse({ color: 0xffd27d, intensity: 4.5, x: 0.2, y: 4.0, z: -2.2 });
        const lines = [
          '叮——咚——锵！希尔维亚用木勺轻快地从大铜锅一路敲到小奶勺，七声由厚重到清亮的金属泛音在拱顶下欢快回荡！',
          '反向敲响铜锅协奏曲！一圈圈金色余音荡开，挂在横梁上的干薰衣草都跟着节拍轻轻晃动起来。',
          '跳音节奏敲击铜锅阵！清脆欢快的旋律让整间公爵府大厨房仿佛变成了精灵的甜点音乐厅。',
        ];
        notify(lines[(potSongIdx - 1) % lines.length], 4200);
      },
    },

    // 微交互 4：偷尝冰糖苹果派
    {
      id: 'apple_pie',
      label: '冰糖苹果派',
      prompt: '按 [E] 偷尝刚出炉的冰糖苹果派',
      x: 1.4,
      z: -1.4,
      radius: 2.05,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        pieBitten = !pieBitten;
        pieTasteCount++;
        pieSparkBoost = 1.4;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xfde047, intensity: 4.2, x: 1.4, y: 1.6, z: -2.4 });
        if (pieBitten) {
          const lines = [
            '趁厨娘玛莎去酒窖取黄油的空档，希尔维亚飞快用银叉挖走一小角热乎乎的苹果派！冰糖脆皮咔嚓作响，酸甜果肉暖到心坎里。',
            '「唔——肉桂与苹果的焦香太犯规了！」希尔维亚满足地眯起冰蓝色眼睛，顺手把银叉擦得亮晶晶销毁证据。',
          ];
          notify(lines[pieTasteCount % lines.length], 4400);
          this.prompt = '按 [E] 悄悄抹平糖霜补好派角';
        } else {
          notify('希尔维亚一本正经地舀了一勺焦糖奶油补在缺口处，再撒上细碎冰糖——「完美伪装，这下黑板上那条警告就抓不到我啦。」', 4200);
          this.prompt = '按 [E] 偷尝刚出炉的冰糖苹果派';
        }
      },
    },

    // 微交互 5（加分）：柴堆添薪与暖炉祈暖
    {
      id: 'firewood_stoke',
      label: '松木柴堆',
      prompt: '按 [E] 抱起松木添薪 · 让暖炉更旺',
      x: -8.2,
      z: -1.4,
      radius: 2.1,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        firewoodStokeCount++;
        firewoodShake = 1.0;
        ovenHeatBoost = Math.min(2.2, ovenHeatBoost + 1.35);
        aromaBurst = Math.max(aromaBurst, 0.75);
        playSfx('wood');
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xff8533, intensity: 5.5, x: -5.2, y: 2.1, z: -3.2 });
        const lines = [
          '往炉膛添入两根干燥的北境松木，炭火「噼啪」爆出一串橘红火星！淡淡的松脂暖香混着麦香扑面而来，驱散了指尖的凉意。',
          '烤炉温度表指针欢快地向右一跳！柴火熊熊燃烧，整座公爵府大厨房仿佛都被一层金红色的温柔怀抱轻轻裹住。',
        ];
        notify(lines[(firewoodStokeCount - 1) % lines.length], 4200);
      },
    },
  ];

  // =========================================================================
  // 实时更新循环：动画、物理阻尼、粒子系统、昼夜天气响应与靠近感应
  // =========================================================================
  function update(dt, elapsed, env) {
    const stepDt = Math.min(dt, 0.06);
    const sunF = env.sunFactor ?? 0.8;
    const duskF = env.duskFactor ?? 0.0;
    const nightF = env.nightFactor ?? 0.0;
    const fogD = env.fogDensity ?? 0.0;
    const flash = env.lightningFlash ?? 0.0;
    const px = env.playerX ?? 0;
    const pz = env.playerZ ?? 1;

    // 1. 更新全部出口与微交互地面光环
    for (const m of portalMarkers) m.update(elapsed);
    for (const m of interactMarkers) m.update(elapsed);

    // 2. 玩家靠近自动呼应（Passive Proximity Magic）
    const distOven = Math.hypot(px - (-4.5), pz - (-2.2));
    const nearOven = Math.max(0, 1 - distOven / 4.8);
    const distScale = Math.hypot(px - 3.9, pz - (-1.6));
    const nearScale = Math.max(0, 1 - distScale / 4.2);
    const nearCellar = Math.max(0, (px - 10.2) / 5.0);

    // 3. 高窗背光、丁达尔光柱、吊灯与挂壁烛台随昼夜天气动态呼吸
    const winCol = duskF > 0.4
      ? 0xffb36c
      : nightF > 0.5
        ? 0x6ea8fe
        : 0xfff3cf;
    const shaftOp = (0.16 + sunF * 0.14 + duskF * 0.14 + nightF * 0.07 + flash * 0.28) * (1 - fogD * 0.35);
    kitchenWindows.forEach((kw) => {
      kw.paneMat.emissive.setHex(winCol);
      kw.paneMat.emissiveIntensity = 1.05 + sunF * 0.85 + duskF * 0.65 + nightF * 0.25 + flash * 2.2;
      kw.shaft.setState(winCol, shaftOp, elapsed);
    });

    const indoorWarmBoost = 0.92 + duskF * 0.25 + nightF * 0.48 + ovenHeatBoost * 0.16;
    chandeliers.forEach((ch) => {
      ch.setBoost(indoorWarmBoost);
      ch.update(elapsed);
    });
    wallCandles.forEach((wc) => {
      wc.fl.scale.y = (0.86 + 0.24 * Math.sin(elapsed * 10.5 + wc.phase)) * indoorWarmBoost;
      wc.fl.scale.x = 0.9 + 0.12 * Math.cos(elapsed * 8.2 + wc.phase);
    });

    diningLight.intensity = (2.1 + 0.22 * Math.sin(elapsed * 4.5)) * (0.9 + duskF * 0.25 + nightF * 0.35);
    tableWarmLight.intensity = (1.95 + 0.15 * Math.sin(elapsed * 3.1) + pieSparkBoost * 0.9) * indoorWarmBoost;
    cellarChillLight.intensity = 2.2 + nearCellar * 1.45 + 0.35 * Math.sin(elapsed * 2.4);
    cellarVoidMat.uniforms.uTime.value = elapsed;

    // 4. 焦糖布丁烘焙炉动画（门铰链旋转、滑轨出炉、火焰着色器、测温指针）
    const targetDoor = ovenOpen ? -1.94 : 0.0;
    ovenDoorAngle += (targetDoor - ovenDoorAngle) * (1 - Math.exp(-stepDt * 5.8));
    ovenDoorPivot.rotation.y = ovenDoorAngle;

    const targetTrayZ = ovenOpen ? 1.42 : 0.12;
    ovenTrayZ += (targetTrayZ - ovenTrayZ) * (1 - Math.exp(-stepDt * 4.4));
    puddingTrayGroup.position.z = ovenTrayZ;
    puddingGlowMat.opacity = ovenOpen
      ? 0.42 + 0.22 * Math.sin(elapsed * 4.2) + aromaBurst * 0.25
      : Math.max(0, puddingGlowMat.opacity - stepDt * 1.5);
    puddingTopMat.emissiveIntensity = ovenOpen ? (0.48 + 0.2 * Math.sin(elapsed * 3.8)) : 0.18;

    ovenHeatBoost = Math.max(0, ovenHeatBoost - stepDt * 0.32);
    aromaBurst = Math.max(0, aromaBurst - stepDt * 0.18);
    const totalHeat = 1.0 + (ovenOpen ? 0.48 : 0.0) + ovenHeatBoost + nearOven * 0.32;

    emberBedMat.uniforms.uTime.value = elapsed;
    emberBedMat.uniforms.uHeat.value = totalHeat;
    ovenFlameMat.uniforms.uTime.value = elapsed;
    ovenFlameMat.uniforms.uHeat.value = totalHeat;
    flameTongues.forEach((ft, i) => {
      const sY = (0.86 + 0.24 * Math.sin(elapsed * 12.2 + i * 1.7)) * Math.min(1.85, totalHeat);
      ft.mesh.scale.set(0.95 + 0.14 * Math.cos(elapsed * 9.3 + i), sY, 1);
    });
    const fireFlicker = 0.9 + 0.1 * Math.sin(elapsed * 14.5) + 0.06 * Math.sin(elapsed * 23.1);
    ovenFireLight.intensity = (3.4 + (ovenOpen ? 2.1 : 0) + ovenHeatBoost * 2.2 + nearOven * 0.9) * fireFlicker;
    // 温度表指针平滑偏转
    const targetNeedle = -0.75 + Math.min(1.65, (totalHeat - 0.8) * 0.72) + Math.sin(elapsed * 5.2) * 0.04;
    thermoNeedlePivot.rotation.z += (targetNeedle - thermoNeedlePivot.rotation.z) * (1 - Math.exp(-stepDt * 4.0));

    // 5. 香料调配魔导秤物理阻尼摆动 + 秤盘保持重力水平
    const scaleSpring = -18.5 * scaleAngle - 2.35 * scaleVel;
    scaleVel += scaleSpring * stepDt;
    scaleAngle += scaleVel * stepDt;
    const idleBias = Math.sin(elapsed * 1.5) * (0.02 + nearScale * 0.055);
    scaleBeamPivot.rotation.z = scaleAngle + idleBias;
    scalePanL.rotation.z = -(scaleAngle + idleBias);
    scalePanR.rotation.z = -(scaleAngle + idleBias);
    scaleCore.rotation.y = elapsed * (1.2 + scaleCoreGlow * 3.5);
    scaleCoreGlow = Math.max(0, scaleCoreGlow - stepDt * 0.65);
    scaleCoreMat.emissiveIntensity = 1.0 + nearScale * 0.8 + scaleCoreGlow * 2.2 + 0.25 * Math.sin(elapsed * 4.0);

    // 6. 红铜锅阵打击乐节拍器 + 独立阻尼摆动 + 金色音波扩散
    for (let i = potStrikeQueue.length - 1; i >= 0; i--) {
      const ev = potStrikeQueue[i];
      ev.delay -= stepDt;
      if (ev.delay <= 0) {
        const pot = hangingPots[ev.potIdx];
        if (pot) {
          pot.amp = 0.34;
          pot.glow = 1.0;
          pot.waveAge = 0;
        }
        ev.playSfx(ev.sfx);
        potStrikeQueue.splice(i, 1);
      }
    }
    hangingPots.forEach((p) => {
      p.amp *= Math.exp(-stepDt * 1.55);
      p.glow = Math.max(0, p.glow - stepDt * 1.25);
      const ambientSway = Math.sin(elapsed * 1.2 + p.idx * 0.85) * 0.018;
      p.pivot.rotation.z = ambientSway + Math.sin(elapsed * p.freq + p.phase) * p.amp;
      p.pivot.rotation.x = Math.cos(elapsed * p.freq * 0.8 + p.phase) * p.amp * 0.55;
      p.mat.emissiveIntensity = p.glow * 1.35;
      if (p.waveAge < 0.85) {
        p.waveAge += stepDt;
        const t = p.waveAge / 0.85;
        p.waveRing.scale.setScalar(1 + t * 2.8);
        p.waveMat.opacity = (1 - t) * 0.72;
      } else {
        p.waveMat.opacity = 0;
      }
    });

    // 7. 苹果派偷尝动画 + 发酵面团呼吸 + 倒挂干草药微摆 + 柴堆轻颤
    const sliceTargetScale = pieBitten ? 0.001 : 1.0;
    const scNow = pieSliceGroup.scale.x + (sliceTargetScale - pieSliceGroup.scale.x) * (1 - Math.exp(-stepDt * 9.0));
    pieSliceGroup.scale.setScalar(scNow);
    pieSliceGroup.visible = scNow > 0.02;
    pieSparkBoost = Math.max(0, pieSparkBoost - stepDt * 0.7);
    pieTopMat.emissiveIntensity = 0.14 + pieSparkBoost * 0.45;

    const doughPulse = 1 + 0.028 * Math.sin(elapsed * 1.6);
    doughMesh.scale.set(1.25 * doughPulse, 0.62 * doughPulse, 1.12 * doughPulse);

    hangingHerbs.forEach((h) => {
      h.group.rotation.z = Math.sin(elapsed * 1.1 + h.phase) * 0.04;
    });

    if (firewoodShake > 0.01) {
      firewoodShake = Math.max(0, firewoodShake - stepDt * 2.6);
      firewoodGroup.rotation.z = Math.sin(elapsed * 32) * 0.035 * firewoodShake;
    } else {
      firewoodGroup.rotation.z = 0;
    }

    // 8. 更新 6 套专属 3D 粒子系统
    // 8.1 烤炉火星上升
    const ePos = emberPool.positions;
    const emberSpdMult = 1.0 + ovenHeatBoost * 0.85 + (ovenOpen ? 0.45 : 0);
    for (let i = 0; i < emberCount; i++) {
      const st = emberState[i];
      st.y += st.vy * emberSpdMult * stepDt;
      st.x += Math.sin(elapsed * 3.2 + st.phase) * 0.25 * stepDt;
      if (st.y > 6.2) {
        st.y = 1.4 + Math.random() * 0.5;
        st.x = -4.5 + (Math.random() - 0.5) * 1.15;
        st.z = ovenOpen ? (-3.55 + Math.random() * 0.6) : (-4.4 + (Math.random() - 0.5) * 0.6);
      }
      ePos[i * 3] = st.x;
      ePos[i * 3 + 1] = st.y;
      ePos[i * 3 + 2] = st.z;
    }
    emberPool.geo.attributes.position.needsUpdate = true;

    // 8.2 焦糖香气金色涡旋粒子
    const targetAromaOp = ovenOpen ? Math.min(0.92, 0.52 + aromaBurst * 0.35) : aromaBurst * 0.45;
    aromaPool.mat.opacity += (targetAromaOp - aromaPool.mat.opacity) * (1 - Math.exp(-stepDt * 3.5));
    if (aromaPool.mat.opacity > 0.01) {
      const aPos = aromaPool.positions;
      for (let i = 0; i < aromaCount; i++) {
        const st = aromaState[i];
        st.y += st.speed * (1.0 + aromaBurst * 0.7) * stepDt;
        st.angle += st.spin * stepDt;
        if (st.y > 5.8) {
          st.y = 1.55 + Math.random() * 0.35;
          st.radius = 0.22 + Math.random() * 0.65;
        }
        const spread = st.radius + (st.y - 1.55) * 0.36;
        aPos[i * 3] = -4.5 + Math.cos(st.angle) * spread;
        aPos[i * 3 + 1] = st.y;
        aPos[i * 3 + 2] = -3.2 + Math.sin(st.angle) * spread * 0.65;
      }
      aromaPool.geo.attributes.position.needsUpdate = true;
    }

    // 8.3 五彩异国香料火花喷泉
    let anySpark = false;
    const spPos = spiceSparkPool.positions;
    for (let i = 0; i < spiceSparkCount; i++) {
      const st = spiceSparkState[i];
      if (st.life > 0) {
        anySpark = true;
        st.life -= stepDt;
        st.vy -= 3.2 * stepDt;
        st.x += st.vx * stepDt;
        st.y += st.vy * stepDt;
        st.z += st.vz * stepDt;
        if (st.y < 1.04) {
          st.y = 1.04;
          st.vy = Math.abs(st.vy) * 0.32;
          st.vx *= 0.75;
          st.vz *= 0.75;
        }
        spPos[i * 3] = st.x;
        spPos[i * 3 + 1] = st.y;
        spPos[i * 3 + 2] = st.z;
      } else {
        spPos[i * 3 + 1] = -20;
      }
    }
    spiceSparkPool.points.visible = anySpark;
    if (anySpark) spiceSparkPool.geo.attributes.position.needsUpdate = true;

    // 8.4 苹果派热气与烟囱炊烟
    const smPos = steamPool.positions;
    for (let i = 0; i < steamCount; i++) {
      const st = steamState[i];
      const boost = st.isPie ? (1 + pieSparkBoost * 1.2) : (1 + ovenHeatBoost * 0.5);
      st.y += st.vy * boost * stepDt;
      st.x += Math.sin(elapsed * 1.9 + st.phase) * 0.14 * stepDt;
      const limitY = st.isPie ? 2.95 : 7.6;
      if (st.y > limitY) {
        st.y = st.isPie ? 1.18 : 5.55;
        st.x = st.isPie ? 1.35 + (Math.random() - 0.5) * 0.36 : -4.5 + (Math.random() - 0.5) * 0.55;
        st.z = st.isPie ? -2.68 + (Math.random() - 0.5) * 0.36 : -4.6 + (Math.random() - 0.5) * 0.4;
      }
      smPos[i * 3] = st.x;
      smPos[i * 3 + 1] = st.y;
      smPos[i * 3 + 2] = st.z;
    }
    steamPool.geo.attributes.position.needsUpdate = true;

    // 8.5 右侧地窖冰蓝冷雾粒子
    const cmPos = chillMistPool.positions;
    const chillMult = 1.0 + nearCellar * 0.75 + fogD * 0.65;
    chillMistPool.mat.opacity = 0.34 + nearCellar * 0.18 + fogD * 0.14;
    for (let i = 0; i < chillMistCount; i++) {
      const st = chillMistState[i];
      st.x += st.vx * chillMult * stepDt;
      st.y += Math.sin(elapsed * 1.4 + st.phase) * 0.12 * stepDt;
      if (st.x < 12.1) {
        st.x = 15.15 + Math.random() * 0.45;
        st.y = 0.18 + Math.random() * 2.1;
        st.z = -0.8 + Math.random() * 2.4;
      }
      cmPos[i * 3] = st.x;
      cmPos[i * 3 + 1] = st.y;
      cmPos[i * 3 + 2] = st.z;
    }
    chillMistPool.geo.attributes.position.needsUpdate = true;

    // 8.6 晨光面粉悬浮微尘
    const dPos = dustPool.positions;
    dustPool.mat.color.setHex(nightF > 0.5 ? 0xbad7ff : duskF > 0.4 ? 0xffd29b : 0xfff0c8);
    for (let i = 0; i < dustCount; i++) {
      const st = dustState[i];
      st.x += Math.sin(elapsed * 0.55 + st.phase) * 0.16 * stepDt;
      st.y += Math.cos(elapsed * 0.68 + st.phase * 1.2) * 0.1 * stepDt;
      dPos[i * 3] = st.x;
      dPos[i * 3 + 1] = st.y;
      dPos[i * 3 + 2] = st.z;
    }
    dustPool.geo.attributes.position.needsUpdate = true;
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      potStrikeQueue.length = 0;
      tracker.dispose();
    },
  };
}
