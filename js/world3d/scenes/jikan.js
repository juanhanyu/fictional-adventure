/**
 * jikan.js
 * 区域 8 · 澄岚镇与北境旅途 · 第 3 场景：澄岚镇 · 霁馆剑道庭院
 * 严格遵循 5 阶段只增不减打磨法（精制 → 再精细化 → 高质量化 → 创意化 → 检查）
 * 电影级 Ultra-Detailed HD-2D 3D 场景 ES 模块
 */

export const SCENE_META = Object.freeze({
  id: 'jikan',
  name: '澄岚镇 · 霁馆剑道庭院',
  subtitle: '木构剑馆、围炉茶香、竹剑架、草叶风铃与暖雪廊檐',
  region: 'journey',
  squad: 8,
  isInterior: true,
  defaultTime: 'dusk',
  defaultWeather: 'clear',
  leafType: 'snow',
  walkBounds: { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 4.7, dist: 13.8, fov: 36, lookY: 2.0, minX: -11.0, maxX: 11.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['竹剑素振演练·剑风弧光与旋雪清音', '围炉煎茶与十五岁生日麦饼暖光'],
});

export function buildScene(THREE, ctx) {
  const { worldTex, texLib, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_jikan';

  // ---------------------------------------------------------------------------
  // 内部辅助函数：确定性随机、共享纹理安全克隆（绝不污染/销毁 worldTex/texLib）与 PBR 贴图工具
  // ---------------------------------------------------------------------------
  let rngState = 20250815;
  const rand = () => {
    rngState = (rngState * 16807) % 2147483647;
    return (rngState - 1) / 2147483646;
  };

  function cloneTexRepeat(srcTex, rx, ry) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  function makeCanvasTex(w, h, drawFn, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    if (g) drawFn(g, w, h);
    const tex = new THREE.CanvasTexture(cv);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    else if (!srgb && 'NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 安全读取 worldTex / texLib 的 PBR 法线与粗糙度通道（全链路可选链，零污染共享源贴图）
  const pbrWalnut = worldTex?.pbrMaps?.('walnut') || {
    normalMap: worldTex?.normals?.walnut || null,
    roughnessMap: worldTex?.roughness?.walnut || null,
    bumpMap: worldTex?.bumps?.walnut || null,
  };
  const pbrAshlar = worldTex?.pbrMaps?.('ashlar') || {
    normalMap: worldTex?.normals?.ashlar || null,
    roughnessMap: worldTex?.roughness?.ashlar || null,
    bumpMap: worldTex?.bumps?.ashlar || null,
  };
  const pbrCobble = worldTex?.pbrMaps?.('cobble') || {
    normalMap: worldTex?.normals?.cobble || null,
    roughnessMap: worldTex?.roughness?.cobble || null,
    bumpMap: worldTex?.bumps?.cobble || null,
  };
  const pbrPlaster = worldTex?.pbrMaps?.('plaster') || {
    normalMap: worldTex?.normals?.plaster || null,
    roughnessMap: worldTex?.roughness?.plaster || null,
    bumpMap: worldTex?.bumps?.plaster || null,
  };
  const pbrIron = worldTex?.pbrMaps?.('iron') || {
    normalMap: worldTex?.normals?.iron || null,
    roughnessMap: worldTex?.roughness?.iron || null,
    bumpMap: worldTex?.bumps?.iron || null,
  };
  const pbrMarble = worldTex?.pbrMaps?.('marble') || {
    normalMap: worldTex?.normals?.marble || null,
    roughnessMap: worldTex?.roughness?.marble || null,
    bumpMap: worldTex?.bumps?.marble || null,
  };
  const libStone = texLib?.courtyardStone || null;
  const libMarble = texLib?.marble || null;
  const libSnow = texLib?.snowGround || null;
  const libBark = texLib?.darkBark || null;

  function resolveCarvedStoneSuite(methodName, fallbackPbr, fallbackLib) {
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
      bumpMap: raw?.bumpMap || raw?.userData?.bumpMap || worldTex?.bumps?.[methodName] || fallbackPbr?.bumpMap || null,
    };
  }
  const carvedLimestoneSuite = resolveCarvedStoneSuite('carvedLimestone', pbrPlaster, null);
  const carvedMarbleSuite = resolveCarvedStoneSuite('carvedMarble', pbrMarble, libMarble);

  function pbrMatChannels(pbrSrc, rx, ry, nx = 0.85, ny = 0.85, fallbackNormal = null, fallbackRough = null) {
    const out = {};
    const nSrc = pbrSrc?.normalMap || fallbackNormal || null;
    const rSrc = pbrSrc?.roughnessMap || fallbackRough || null;
    const bSrc = pbrSrc?.bumpMap || null;
    const nMap = cloneTexRepeat(nSrc, rx, ry);
    const rMap = cloneTexRepeat(rSrc, rx, ry);
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(nx, ny);
    } else if (bSrc) {
      const bMap = cloneTexRepeat(bSrc, rx, ry);
      if (bMap) {
        out.bumpMap = bMap;
        out.bumpScale = 0.025;
      }
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  // 动态构件更新集合（供 PASS 5 update 零 GC 驱动）
  const porchLanterns = [];
  const signboardSwings = [];
  const chimneySmokePuffs = [];
  const recessedWinGlowMats = [];
  const norenFlaps = [];

  // 霁馆东方雪瓷茶寮家纹（GPT 唯一稳定 heraldryTexture('crest_jikan_teahouse')，共享缓存绝不传入 tracker.tex）
  const jikanCrestTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('crest_jikan_teahouse')
    : null;
  const jikanCrestNormal = (jikanCrestTex && jikanCrestTex.userData && jikanCrestTex.userData.normalMap) || null;
  const jikanCrestRough = (jikanCrestTex && jikanCrestTex.userData && jikanCrestTex.userData.roughnessMap) || null;

  // ===========================================================================
  // PASS 1 · 精制（Architecture & Spatial Composition）
  // 澄岚·霁馆温润雅致木构剑道庭院 + 雪瓷清霜东方奇幻美学（零欧式都铎斜叉/塑料感）
  // ===========================================================================

  // 1.1 自绘高清无钉孔旧桧木地板三通道（错缝宽板 + 0.52~0.68 温润木蜡粗糙度微差破平 + 精准对齐 Sobel 法线，零黑点钉孔、零塑料反光！）
  const hinokiFloorSuite = (() => {
    const sz = 1024;
    let fs = 90127;
    const frand = () => { fs = (fs * 16807) % 2147483647; return (fs - 1) / 2147483646; };

    const diffC = (typeof document !== 'undefined' && document.createElement) ? document.createElement('canvas') : null;
    if (!diffC) return { map: null, roughnessMap: null, bumpMap: null, normalMap: null, verandaMap: null, verandaRough: null, verandaNormal: null };
    diffC.width = sz; diffC.height = sz;
    const roughC = document.createElement('canvas');
    roughC.width = sz; roughC.height = sz;
    const bumpC = document.createElement('canvas');
    bumpC.width = sz; bumpC.height = sz;

    const dg = diffC.getContext('2d');
    const rg = roughC.getContext('2d');
    const bg = bumpC.getContext('2d');

    const planks = 8;
    const ph = sz / planks;
    const rowOffsets = [0, 328, 164, 512, 240, 616, 112, 424];
    const rowWidths = [
      [352, 344, 328],
      [384, 316, 324],
      [320, 380, 324],
      [360, 336, 328],
      [312, 392, 320],
      [372, 324, 328],
      [340, 348, 336],
      [396, 308, 320],
    ];

    // 深嵌缝与微尘基底（缝隙哑光 ~0.92，深 V 槽谷底）
    dg.fillStyle = '#3a2515';
    dg.fillRect(0, 0, sz, sz);
    rg.fillStyle = 'rgb(236,236,236)';
    rg.fillRect(0, 0, sz, sz);
    bg.fillStyle = 'rgb(28,28,28)';
    bg.fillRect(0, 0, sz, sz);

    for (let p = 0; p < planks; p++) {
      const y0 = Math.round(p * ph);
      const bh = Math.round((p + 1) * ph) - y0;
      const widths = rowWidths[p];
      let curX = -rowOffsets[p];

      for (let c = 0; c < widths.length; c++) {
        const pw = widths[c];
        // 每块旧桧木板细微自然色差（温润浅蜂蜜木色，零刺眼灰白/塑料漆感）
        const toneShift = (frand() - 0.5) * 24;
        const warmShift = (frand() - 0.5) * 10;
        const rBase = Math.max(150, Math.min(228, Math.round(198 + toneShift + warmShift * 0.5)));
        const gBase = Math.max(118, Math.min(194, Math.round(160 + toneShift * 0.85)));
        const bBase = Math.max(82, Math.min(148, Math.round(116 + toneShift * 0.68 - warmShift * 0.4)));

        // 精准物理粗糙度区间：板面主体严格落在 0.52~0.68 (133..174)，板边微粗 0.72~0.79，零塑料高光！
        const rMid = Math.round(142 + frand() * 20);      // 0.557..0.635 单板基线
        const rWorn = Math.max(133, rMid - Math.round(6 + frand() * 7));  // 0.522..0.588 磨润木心
        const rDry = Math.min(174, rMid + Math.round(10 + frand() * 9));  // 0.616..0.682 风化粗纤维区
        const rBevel = Math.min(202, rDry + 22);          // 0.72..0.79 倒角边沿
        const hBase = Math.round(166 + (frand() - 0.5) * 20);
        const waveFreq = 0.008 + frand() * 0.006;
        const wavePhase = frand() * Math.PI * 2;
        const waveAmp = 2.4 + frand() * 4.4;
        const wearCenterRel = 0.28 + frand() * 0.44;
        const pSeed = p * 53 + c * 29 + 11;

        const drawSeg = (ox) => {
          const bx = ox + 2;
          const by = y0 + 2;
          const bw = pw - 4;
          const h = bh - 4;
          if (bw <= 8 || h <= 8) return;

          // 1) 高度场：清晰倒角坡面 + 单板微拱
          bg.fillStyle = `rgb(${Math.round(hBase * 0.56)},${Math.round(hBase * 0.56)},${Math.round(hBase * 0.56)})`;
          bg.fillRect(bx - 1, by - 1, bw + 2, h + 2);
          const bGrad = bg.createLinearGradient(bx, by, bx, by + h);
          bGrad.addColorStop(0.0, `rgb(${Math.max(44, hBase - 42)},${Math.max(44, hBase - 42)},${Math.max(44, hBase - 42)})`);
          bGrad.addColorStop(0.07, `rgb(${hBase - 8},${hBase - 8},${hBase - 8})`);
          bGrad.addColorStop(0.50, `rgb(${Math.min(234, hBase + 8)},${Math.min(234, hBase + 8)},${Math.min(234, hBase + 8)})`);
          bGrad.addColorStop(0.93, `rgb(${hBase - 10},${hBase - 10},${hBase - 10})`);
          bGrad.addColorStop(1.0, `rgb(${Math.max(40, hBase - 46)},${Math.max(40, hBase - 46)},${Math.max(40, hBase - 46)})`);
          bg.fillStyle = bGrad;
          bg.fillRect(bx, by, bw, h);

          // 2) 漫反射旧桧木基底 + 端头错缝微暗自然磨损
          const pg = dg.createLinearGradient(bx, by, bx, by + h);
          pg.addColorStop(0.0, `rgb(${rBase - 12},${gBase - 10},${bBase - 8})`);
          pg.addColorStop(0.12, `rgb(${Math.min(242, rBase + 6)},${Math.min(212, gBase + 5)},${Math.min(168, bBase + 4)})`);
          pg.addColorStop(0.84, `rgb(${rBase},${gBase},${bBase})`);
          pg.addColorStop(1.0, `rgb(${rBase - 14},${gBase - 12},${bBase - 10})`);
          dg.fillStyle = pg;
          dg.fillRect(bx, by, bw, h);

          const endL = dg.createLinearGradient(bx, by, bx + 22, by);
          endL.addColorStop(0, 'rgba(68, 42, 22, 0.24)');
          endL.addColorStop(1, 'rgba(68, 42, 22, 0)');
          dg.fillStyle = endL;
          dg.fillRect(bx, by, 22, h);
          const endR = dg.createLinearGradient(bx + bw - 22, by, bx + bw, by);
          endR.addColorStop(0, 'rgba(68, 42, 22, 0)');
          endR.addColorStop(1, 'rgba(68, 42, 22, 0.24)');
          dg.fillStyle = endR;
          dg.fillRect(bx + bw - 22, by, 22, h);

          // 3) 横纵双轴粗糙度破平（Y 向板边磨砂 0.68..0.78 + X 向踏磨柔光 0.52..0.64 叠层，绝无死板拉丝！）
          const rGradY = rg.createLinearGradient(bx, by, bx, by + h);
          rGradY.addColorStop(0.0, `rgb(${rBevel},${rBevel},${rBevel})`);
          rGradY.addColorStop(0.12, `rgb(${rDry},${rDry},${rDry})`);
          rGradY.addColorStop(0.45, `rgb(${rMid},${rMid},${rMid})`);
          rGradY.addColorStop(0.88, `rgb(${rDry},${rDry},${rDry})`);
          rGradY.addColorStop(1.0, `rgb(${rBevel},${rBevel},${rBevel})`);
          rg.fillStyle = rGradY;
          rg.fillRect(bx, by, bw, h);

          dg.save(); rg.save(); bg.save();
          dg.beginPath(); dg.rect(bx, by, bw, h); dg.clip();
          rg.beginPath(); rg.rect(bx, by, bw, h); rg.clip();
          bg.beginPath(); bg.rect(bx, by, bw, h); bg.clip();

          // 沿板长有机踩踏柔光斑与端头微哑光区（确保板面粗糙度丰富破平在 0.52~0.68）
          const wx = bx + bw * wearCenterRel;
          const wy = by + h * 0.5;
          const wearGrad = rg.createRadialGradient(wx, wy, h * 0.12, wx, wy, bw * 0.44);
          wearGrad.addColorStop(0.0, `rgba(${rWorn},${rWorn},${rWorn},0.72)`);
          wearGrad.addColorStop(0.55, `rgba(${rMid},${rMid},${rMid},0.35)`);
          wearGrad.addColorStop(1.0, `rgba(${rDry},${rDry},${rDry},0.0)`);
          rg.fillStyle = wearGrad;
          rg.fillRect(bx, by, bw, h);

          const dryEndL = rg.createLinearGradient(bx, by, bx + 44, by);
          dryEndL.addColorStop(0.0, `rgba(${rBevel},${rBevel},${rBevel},0.65)`);
          dryEndL.addColorStop(1.0, `rgba(${rDry},${rDry},${rDry},0.0)`);
          rg.fillStyle = dryEndL;
          rg.fillRect(bx, by, 44, h);
          const dryEndR = rg.createLinearGradient(bx + bw - 44, by, bx + bw, by);
          dryEndR.addColorStop(0.0, `rgba(${rDry},${rDry},${rDry},0.0)`);
          dryEndR.addColorStop(1.0, `rgba(${rBevel},${rBevel},${rBevel},0.65)`);
          rg.fillStyle = dryEndR;
          rg.fillRect(bx + bw - 44, by, 44, h);

          // 4) 细腻顺直桧木纤维纹理与柔缓山纹（三通道同步对齐，绝对不画任何黑点钉头！）
          for (let k = 0; k < 24; k++) {
            const ly = by + 4 + (k / 24) * (h - 8);
            const dark = k % 3 === 0;
            const grainVar = ((pSeed * 19 + k * 37) % 17) / 17;
            dg.strokeStyle = dark
              ? `rgba(104, 68, 36, ${0.10 + grainVar * 0.08})`
              : `rgba(244, 220, 184, ${0.06 + grainVar * 0.05})`;
            dg.lineWidth = 1.1 + grainVar * 1.6;

            // 早晚材粗糙度对比：深导管纤维略粗 (170..186 ≈ 0.67..0.73)，浅木脊温润 (136..148 ≈ 0.53..0.58)
            rg.strokeStyle = dark
              ? `rgba(${Math.min(194, rDry + 14)},${Math.min(194, rDry + 14)},${Math.min(194, rDry + 14)},0.42)`
              : `rgba(${Math.max(134, rWorn)},${Math.max(134, rWorn)},${Math.max(134, rWorn)},0.30)`;
            rg.lineWidth = dark ? 2.1 : 1.7;

            bg.strokeStyle = dark ? 'rgba(92,92,92,0.38)' : 'rgba(196,196,196,0.26)';
            bg.lineWidth = 1.6;

            dg.beginPath(); rg.beginPath(); bg.beginPath();
            for (let sx = 0; sx <= bw; sx += 24) {
              const wyCurve = ly + Math.sin((bx + sx) * waveFreq + wavePhase + k * 0.35) * waveAmp;
              if (sx === 0) {
                dg.moveTo(bx + sx, wyCurve); rg.moveTo(bx + sx, wyCurve); bg.moveTo(bx + sx, wyCurve);
              } else {
                dg.lineTo(bx + sx, wyCurve); rg.lineTo(bx + sx, wyCurve); bg.lineTo(bx + sx, wyCurve);
              }
            }
            dg.stroke(); rg.stroke(); bg.stroke();
          }

          // 5) 细微道场剑履擦痕与手工推刨肌理（进一步打散连续镜面反射，杜绝塑料感）
          for (let s = 0; s < 14; s++) {
            const sx = bx + 10 + ((pSeed * 67 + s * 43) % Math.max(12, bw - 20));
            const sy = by + 7 + ((pSeed * 31 + s * 23) % Math.max(8, h - 14));
            const sl = 14 + (s % 4) * 9;
            const dy = ((s % 3) - 1) * 2.2;
            dg.strokeStyle = s % 2 === 0 ? 'rgba(92, 60, 32, 0.12)' : 'rgba(232, 206, 170, 0.08)';
            dg.lineWidth = 1.0;
            dg.beginPath(); dg.moveTo(sx, sy); dg.lineTo(sx + sl, sy + dy); dg.stroke();
            rg.strokeStyle = s % 2 === 0 ? 'rgba(176,176,176,0.44)' : 'rgba(144,144,144,0.30)';
            rg.lineWidth = 1.6;
            rg.beginPath(); rg.moveTo(sx, sy); rg.lineTo(sx + sl, sy + dy); rg.stroke();
            bg.strokeStyle = 'rgba(74,74,74,0.22)';
            bg.lineWidth = 1.1;
            bg.beginPath(); bg.moveTo(sx, sy); bg.lineTo(sx + sl, sy + dy); bg.stroke();
          }

          dg.restore(); rg.restore(); bg.restore();
        };

        drawSeg(curX);
        if (curX < 0) drawSeg(curX + sz);
        if (curX + pw > sz) drawSeg(curX - sz);
        curX += pw;
      }
    }

    const wrap = (cv, rx, ry, srgb) => {
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      if (srgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!srgb && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return tracker.tex(t);
    };
    const makeNorm = (rx, ry) => {
      if (typeof worldTex?.createNormalFromCanvas !== 'function') return null;
      const n = worldTex.createNormalFromCanvas(bumpC, 2.15, { repeat: true, rx, ry });
      return n ? tracker.tex(n) : null;
    };
    return {
      map: wrap(diffC, 6.5, 2.6, true),
      roughnessMap: wrap(roughC, 6.5, 2.6, false),
      bumpMap: wrap(bumpC, 6.5, 2.6, false),
      normalMap: makeNorm(6.5, 2.6),
      verandaMap: wrap(diffC, 7.5, 1.3, true),
      verandaRough: wrap(roughC, 7.5, 1.3, false),
      verandaNormal: makeNorm(7.5, 1.3),
    };
  })();

  // 1.1b 和风雪梅庭院「乱張り青石板・延段」1024×1024 三通道（单块青石明暗冷暖微差 + 深石缝暗泥/寒苔 AO + 粗石粒粗糙度 + 对齐 Sobel 法线）
  const jikanBluestoneSuite = (() => {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, roughnessMap: null, normalMap: null, bumpMap: null };
    }
    const sz = 1024;
    let bs = 77319;
    const brand = () => { bs = (bs * 16807) % 2147483647; return (bs - 1) / 2147483646; };

    const diffC = document.createElement('canvas');
    diffC.width = sz; diffC.height = sz;
    const roughC = document.createElement('canvas');
    roughC.width = sz; roughC.height = sz;
    const heightC = document.createElement('canvas');
    heightC.width = sz; heightC.height = sz;

    const dg = diffC.getContext('2d');
    const rg = roughC.getContext('2d');
    const hg = heightC.getContext('2d');
    if (!dg || !rg || !hg) return { map: null, roughnessMap: null, normalMap: null, bumpMap: null };

    // 深邃潮湿庭院暗泥石缝基底（彻底压出石板厚重接地感）
    dg.fillStyle = '#201e1b';
    dg.fillRect(0, 0, sz, sz);
    rg.fillStyle = 'rgb(246,246,246)'; // 石缝暗泥极哑光 ~0.96
    rg.fillRect(0, 0, sz, sz);
    hg.fillStyle = 'rgb(24,24,24)'; // 深石缝低谷
    hg.fillRect(0, 0, sz, sz);

    // 暗泥缝底细碎砂砾与潮湿微纹理
    for (let i = 0; i < 2200; i++) {
      const mx = brand() * sz;
      const my = brand() * sz;
      const mv = 24 + Math.floor(brand() * 24);
      dg.fillStyle = `rgb(${mv + 3},${mv + 1},${mv - 2})`;
      dg.fillRect(mx, my, 2 + brand() * 3, 2 + brand() * 3);
      const hv = 18 + Math.floor(brand() * 22);
      hg.fillStyle = `rgb(${hv},${hv},${hv})`;
      hg.fillRect(mx, my, 2 + brand() * 2, 2 + brand() * 2);
    }

    // 6 行交错乱形和风青石板（循环无缝拼接：行高总和严格等于 sz，列宽总和严格等于 sz 并做横向 wrap 偏移）
    const rowWeights = [0.155, 0.180, 0.150, 0.178, 0.162, 0.175];
    const rowY = [0];
    for (let r = 0; r < rowWeights.length; r++) {
      rowY.push(r === rowWeights.length - 1 ? sz : Math.round(rowY[r] + rowWeights[r] * sz));
    }

    // 辅助：构建略带自然手凿起伏的圆角石板多边形路径
    function traceStonePoly(ctx, x0, y0, bw, bh, seedVal, inset = 0) {
      const lx = x0 + inset;
      const rx = x0 + bw - inset;
      const ty = y0 + inset;
      const by = y0 + bh - inset;
      if (rx <= lx + 6 || by <= ty + 6) return false;
      const ch = Math.min(10, (rx - lx) * 0.08, (by - ty) * 0.10);
      const j = (k) => Math.sin(seedVal * 13.7 + k * 4.3) * 2.4;
      ctx.beginPath();
      ctx.moveTo(lx + ch, ty + j(1));
      ctx.lineTo((lx + rx) * 0.5, ty + j(2));
      ctx.lineTo(rx - ch, ty + j(3));
      ctx.lineTo(rx + j(4), ty + ch);
      ctx.lineTo(rx + j(5), (ty + by) * 0.5);
      ctx.lineTo(rx + j(6), by - ch);
      ctx.lineTo(rx - ch, by + j(7));
      ctx.lineTo((lx + rx) * 0.5, by + j(8));
      ctx.lineTo(lx + ch, by + j(9));
      ctx.lineTo(lx + j(10), by - ch);
      ctx.lineTo(lx + j(11), (ty + by) * 0.5);
      ctx.lineTo(lx + j(12), ty + ch);
      ctx.closePath();
      return true;
    }

    const rowColPatterns = [
      [0.21, 0.18, 0.23, 0.19, 0.19],
      [0.17, 0.24, 0.19, 0.22, 0.18],
      [0.23, 0.17, 0.21, 0.18, 0.21],
      [0.19, 0.22, 0.17, 0.24, 0.18],
      [0.22, 0.19, 0.22, 0.17, 0.20],
      [0.18, 0.21, 0.20, 0.23, 0.18],
    ];
    const rowOffsets = [0, 94, 42, 138, 68, 118];

    const mossSpots = [];
    for (let r = 0; r < rowWeights.length; r++) {
      const y0 = rowY[r];
      const rh = rowY[r + 1] - y0;
      const pattern = rowColPatterns[r];
      let curX = -rowOffsets[r];
      for (let c = 0; c < pattern.length; c++) {
        const bw = Math.round(pattern[c] * sz);
        const stoneSeed = r * 31 + c * 17 + 7;
        // 单块青石板显著而克制的明暗与冷暖微差（青灰 / 墨青 / 微铁暖灰 / 霜青）
        const toneRoll = brand();
        const lum = 88 + Math.round((brand() - 0.48) * 34);
        const coolShift = toneRoll < 0.35 ? 10 : (toneRoll > 0.72 ? -5 : 4);
        const rC = Math.max(54, Math.min(148, lum - 5 - Math.round(coolShift * 0.35)));
        const gC = Math.max(60, Math.min(154, lum + 2));
        const bC = Math.max(68, Math.min(168, lum + 12 + coolShift));
        const stoneH = Math.round(176 + (brand() - 0.5) * 32); // 单块石板微高度差
        const centerRough = Math.round(166 + brand() * 28); // 踩踏微润 0.65..0.76
        const edgeRough = Math.min(234, centerRough + 38); // 外圈粗凿 0.80..0.92
        const gap = 8 + Math.round(brand() * 3.5);

        // 跨边界循环绘制（确保 x=0 / x=sz 无缝衔接）
        const drawAt = (ox) => {
          // 1) 石缝外圈深暗泥土接触 AO 晕影
          if (traceStonePoly(dg, ox, y0, bw, rh, stoneSeed, Math.max(2, gap - 4))) {
            dg.fillStyle = 'rgba(14, 15, 16, 0.58)';
            dg.fill();
          }

          // 2) 高度场：从石缝坡起 -> 石板外倒角 -> 石面主体
          if (traceStonePoly(hg, ox, y0, bw, rh, stoneSeed, gap - 2)) {
            hg.fillStyle = `rgb(${Math.round(stoneH * 0.56)},${Math.round(stoneH * 0.56)},${Math.round(stoneH * 0.56)})`;
            hg.fill();
          }
          if (traceStonePoly(hg, ox, y0, bw, rh, stoneSeed, gap + 3)) {
            hg.fillStyle = `rgb(${stoneH},${stoneH},${stoneH})`;
            hg.fill();
          }

          // 3) 漫反射石板主体 + 柔和斜向受光/风化明暗梯度
          dg.save();
          if (traceStonePoly(dg, ox, y0, bw, rh, stoneSeed, gap)) {
            dg.clip();
            const sg = dg.createLinearGradient(ox, y0, ox + bw, y0 + rh);
            sg.addColorStop(0.0, `rgb(${Math.min(255, rC + 10)},${Math.min(255, gC + 11)},${Math.min(255, bC + 12)})`);
            sg.addColorStop(0.55, `rgb(${rC},${gC},${bC})`);
            sg.addColorStop(1.0, `rgb(${Math.max(0, rC - 12)},${Math.max(0, gC - 11)},${Math.max(0, bC - 9)})`);
            dg.fillStyle = sg;
            dg.fillRect(ox, y0, bw, rh);

            // 石面风化云斑与微湿水渍层次
            for (let b = 0; b < 5; b++) {
              const bx = ox + gap + ((stoneSeed * 43 + b * 71) % Math.max(12, bw - gap * 2));
              const by = y0 + gap + ((stoneSeed * 29 + b * 53) % Math.max(12, rh - gap * 2));
              const br = 22 + ((stoneSeed + b * 19) % 34);
              const bl = dg.createRadialGradient(bx, by, 3, bx, by, br);
              bl.addColorStop(0, b % 2 === 0 ? 'rgba(26, 32, 40, 0.16)' : 'rgba(198, 212, 226, 0.12)');
              bl.addColorStop(1, 'rgba(0,0,0,0)');
              dg.fillStyle = bl;
              dg.beginPath(); dg.arc(bx, by, br, 0, Math.PI * 2); dg.fill();
            }

            // 手工浅凿石纹与细密安山岩矿粒
            dg.lineWidth = 1.2;
            for (let k = 0; k < 20; k++) {
              const hx = ox + gap + ((stoneSeed * 67 + k * 41) % Math.max(8, bw - gap * 2));
              const hy = y0 + gap + ((stoneSeed * 59 + k * 23) % Math.max(8, rh - gap * 2));
              dg.strokeStyle = k % 2 === 0 ? 'rgba(22, 26, 32, 0.15)' : 'rgba(216, 226, 238, 0.11)';
              dg.beginPath(); dg.moveTo(hx, hy); dg.lineTo(hx + 10, hy + 4); dg.stroke();
            }
            for (let p = 0; p < 120; p++) {
              const px = ox + gap + ((stoneSeed * 97 + p * 37) % Math.max(4, bw - gap * 2));
              const py = y0 + gap + ((stoneSeed * 83 + p * 29) % Math.max(4, rh - gap * 2));
              const ps = 1.4 + (p % 3) * 0.9;
              dg.fillStyle = p % 3 === 0 ? 'rgba(18, 22, 28, 0.24)' : (p % 3 === 1 ? 'rgba(220, 232, 244, 0.16)' : 'rgba(72, 82, 92, 0.18)');
              dg.fillRect(px, py, ps, ps);
            }

            // 石板边缘倒角磨损浅亮棱 + 底部深缝阴影缘
            dg.strokeStyle = 'rgba(208, 222, 236, 0.18)';
            dg.lineWidth = 3.2;
            traceStonePoly(dg, ox, y0, bw, rh, stoneSeed, gap + 2);
            dg.stroke();
            dg.strokeStyle = 'rgba(18, 20, 24, 0.38)';
            dg.lineWidth = 4.5;
            traceStonePoly(dg, ox, y0, bw, rh, stoneSeed, gap);
            dg.stroke();
          }
          dg.restore();

          // 4) 同步粗糙度贴图（外圈粗凿哑光 + 板心微润踩踏磨光 + 矿物颗粒粗糙度微噪）
          rg.save();
          if (traceStonePoly(rg, ox, y0, bw, rh, stoneSeed, gap)) {
            rg.clip();
            rg.fillStyle = `rgb(${edgeRough},${edgeRough},${edgeRough})`;
            rg.fillRect(ox, y0, bw, rh);
            const rRad = rg.createRadialGradient(ox + bw * 0.5, y0 + rh * 0.5, 8, ox + bw * 0.5, y0 + rh * 0.5, Math.max(bw, rh) * 0.56);
            rRad.addColorStop(0.0, `rgb(${centerRough},${centerRough},${centerRough})`);
            rRad.addColorStop(0.68, `rgb(${Math.round((centerRough + edgeRough) * 0.5)},${Math.round((centerRough + edgeRough) * 0.5)},${Math.round((centerRough + edgeRough) * 0.5)})`);
            rRad.addColorStop(1.0, `rgb(${edgeRough},${edgeRough},${edgeRough})`);
            rg.fillStyle = rRad;
            rg.fillRect(ox, y0, bw, rh);
            for (let p = 0; p < 110; p++) {
              const px = ox + gap + ((stoneSeed * 97 + p * 37) % Math.max(4, bw - gap * 2));
              const py = y0 + gap + ((stoneSeed * 83 + p * 29) % Math.max(4, rh - gap * 2));
              rg.fillStyle = p % 2 === 0 ? 'rgba(248,248,248,0.22)' : 'rgba(130,130,130,0.16)';
              rg.fillRect(px, py, 2.5, 2.5);
            }
          }
          rg.restore();

          // 5) 高度场石面细颗粒凹凸与微凹蚀坑
          hg.save();
          if (traceStonePoly(hg, ox, y0, bw, rh, stoneSeed, gap + 2)) {
            hg.clip();
            for (let p = 0; p < 135; p++) {
              const px = ox + gap + ((stoneSeed * 97 + p * 37) % Math.max(4, bw - gap * 2));
              const py = y0 + gap + ((stoneSeed * 83 + p * 29) % Math.max(4, rh - gap * 2));
              hg.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.18)';
              hg.fillRect(px, py, 2 + (p % 3), 2 + (p % 2));
            }
          }
          hg.restore();
        };

        drawAt(curX);
        if (curX < 0) drawAt(curX + sz);
        if (curX + bw > sz) drawAt(curX - sz);

        // 记录石缝交叉角坐标，供下一步点缀克制和风寒苔与微雪霜粒
        mossSpots.push({ x: ((curX % sz) + sz) % sz, y: y0, s: 0.7 + brand() * 0.8 });
        mossSpots.push({ x: (((curX + bw * 0.5) % sz) + sz) % sz, y: y0, s: 0.5 + brand() * 0.5 });
        curX += bw;
      }
    }

    // 在深石缝转角点缀柔和寒苔绒斑与极少量残雪微霜（和风冬雪庭院灵魂细节！）
    for (let i = 0; i < mossSpots.length; i++) {
      const sp = mossSpots[i];
      const isMoss = (i % 3 !== 1);
      const drawAccent = (ax, ay) => {
        if (isMoss) {
          const rad = 11 * sp.s;
          const mg = dg.createRadialGradient(ax, ay, 1, ax, ay, rad);
          mg.addColorStop(0.0, 'rgba(56, 78, 48, 0.72)');
          mg.addColorStop(0.55, 'rgba(42, 60, 38, 0.42)');
          mg.addColorStop(1.0, 'rgba(34, 46, 30, 0.0)');
          dg.fillStyle = mg;
          dg.beginPath(); dg.arc(ax, ay, rad, 0, Math.PI * 2); dg.fill();
          rg.fillStyle = 'rgba(248, 248, 248, 0.75)';
          rg.beginPath(); rg.arc(ax, ay, rad * 0.85, 0, Math.PI * 2); rg.fill();
          hg.fillStyle = 'rgba(78, 78, 78, 0.45)';
          hg.beginPath(); hg.arc(ax, ay, rad * 0.75, 0, Math.PI * 2); hg.fill();
        } else {
          // 极淡嵌缝薄雪霜晶（雪霁微融感）
          const rad = 8 * sp.s;
          const fg = dg.createRadialGradient(ax, ay, 1, ax, ay, rad);
          fg.addColorStop(0.0, 'rgba(206, 220, 236, 0.36)');
          fg.addColorStop(1.0, 'rgba(206, 220, 236, 0.0)');
          dg.fillStyle = fg;
          dg.beginPath(); dg.arc(ax, ay, rad, 0, Math.PI * 2); dg.fill();
        }
      };
      drawAccent(sp.x, sp.y);
      if (sp.x < 24) drawAccent(sp.x + sz, sp.y);
      if (sp.x > sz - 24) drawAccent(sp.x - sz, sp.y);
      if (sp.y < 24) drawAccent(sp.x, sp.y + sz);
      if (sp.y > sz - 24) drawAccent(sp.x, sp.y - sz);
    }

    const wrap = (cv, rx, ry, srgb) => {
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      if (srgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!srgb && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return tracker.tex(t);
    };
    const normTex = typeof worldTex?.createNormalFromCanvas === 'function'
      ? (() => {
          const n = worldTex.createNormalFromCanvas(heightC, 2.9, { repeat: true, rx: 14, ry: 2.8 });
          return n ? tracker.tex(n) : null;
        })()
      : null;
    return {
      map: wrap(diffC, 14, 2.8, true),
      roughnessMap: wrap(roughC, 14, 2.8, false),
      bumpMap: wrap(heightC, 14, 2.8, false),
      normalMap: normTex,
    };
  })();

  // 1.1c 和风庭院白砂霜雪地三通道（细石英砂粒 + 柔缓枯山水/风雪波痕 + 霜晶微润粗糙度对比，彻底破除平板纯白）
  const jikanSnowSandSuite = (() => {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, roughnessMap: null, normalMap: null, sideMap: null, sideRough: null, sideNormal: null };
    }
    const sz = 512;
    let ss = 51923;
    const srand = () => { ss = (ss * 16807) % 2147483647; return (ss - 1) / 2147483646; };

    const diffC = document.createElement('canvas');
    diffC.width = sz; diffC.height = sz;
    const roughC = document.createElement('canvas');
    roughC.width = sz; roughC.height = sz;
    const heightC = document.createElement('canvas');
    heightC.width = sz; heightC.height = sz;

    const dg = diffC.getContext('2d');
    const rg = roughC.getContext('2d');
    const hg = heightC.getContext('2d');
    if (!dg || !rg || !hg) {
      return { map: null, roughnessMap: null, normalMap: null, sideMap: null, sideRough: null, sideNormal: null };
    }

    dg.fillStyle = '#e4edf7';
    dg.fillRect(0, 0, sz, sz);
    rg.fillStyle = 'rgb(228,228,228)';
    rg.fillRect(0, 0, sz, sz);
    hg.fillStyle = 'rgb(128,128,128)';
    hg.fillRect(0, 0, sz, sz);

    // 柔缓循环周期白砂耙纹与风雪微涟漪（严格整数周期，确保 RepeatWrapping 零接缝！）
    const rows = 16;
    const rowH = sz / rows;
    for (let r = 0; r < rows; r++) {
      const yMid = (r + 0.5) * rowH;
      // 凹谷浅冰蓝青影 + 脊线雪白微高光
      dg.strokeStyle = 'rgba(154, 174, 198, 0.22)';
      dg.lineWidth = rowH * 0.42;
      dg.beginPath();
      for (let x = 0; x <= sz; x += 16) {
        const wy = yMid + Math.sin((x / sz) * Math.PI * 2 * 2 + r * 0.35) * 4.2;
        if (x === 0) dg.moveTo(x, wy); else dg.lineTo(x, wy);
      }
      dg.stroke();

      dg.strokeStyle = 'rgba(248, 252, 255, 0.38)';
      dg.lineWidth = rowH * 0.24;
      dg.beginPath();
      for (let x = 0; x <= sz; x += 16) {
        const wy = yMid - rowH * 0.28 + Math.sin((x / sz) * Math.PI * 2 * 2 + r * 0.35) * 4.2;
        if (x === 0) dg.moveTo(x, wy); else dg.lineTo(x, wy);
      }
      dg.stroke();

      hg.strokeStyle = 'rgba(72, 72, 72, 0.48)';
      hg.lineWidth = rowH * 0.40;
      hg.beginPath();
      for (let x = 0; x <= sz; x += 16) {
        const wy = yMid + Math.sin((x / sz) * Math.PI * 2 * 2 + r * 0.35) * 4.2;
        if (x === 0) hg.moveTo(x, wy); else hg.lineTo(x, wy);
      }
      hg.stroke();

      hg.strokeStyle = 'rgba(205, 205, 205, 0.44)';
      hg.lineWidth = rowH * 0.26;
      hg.beginPath();
      for (let x = 0; x <= sz; x += 16) {
        const wy = yMid - rowH * 0.28 + Math.sin((x / sz) * Math.PI * 2 * 2 + r * 0.35) * 4.2;
        if (x === 0) hg.moveTo(x, wy); else hg.lineTo(x, wy);
      }
      hg.stroke();
    }

    // 柔和风雪浅暗云斑层次
    for (let i = 0; i < 36; i++) {
      const cx = srand() * sz;
      const cy = srand() * sz;
      const cr = 28 + srand() * 52;
      const g = dg.createRadialGradient(cx, cy, 4, cx, cy, cr);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(182, 198, 218, 0.14)' : 'rgba(255, 255, 255, 0.18)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      dg.fillStyle = g;
      dg.beginPath(); dg.arc(cx, cy, cr, 0, Math.PI * 2); dg.fill();
    }

    // 密集细石英白砂骨料、微灰小砾石与冰晶微闪粗糙度点
    for (let i = 0; i < 4200; i++) {
      const px = srand() * sz;
      const py = srand() * sz;
      const roll = srand();
      const ps = 1.2 + srand() * 1.8;
      if (roll < 0.24) {
        dg.fillStyle = 'rgba(132, 148, 168, 0.24)'; // 细灰白砂砾点
        rg.fillStyle = 'rgba(244, 244, 244, 0.55)';
        hg.fillStyle = 'rgba(64, 64, 64, 0.32)';
      } else if (roll < 0.42) {
        dg.fillStyle = 'rgba(255, 255, 255, 0.42)'; // 细雪霜冰晶微闪
        rg.fillStyle = 'rgba(148, 148, 148, 0.65)';
        hg.fillStyle = 'rgba(218, 218, 218, 0.35)';
      } else {
        dg.fillStyle = 'rgba(210, 222, 236, 0.26)'; // 细腻白砂颗粒
        rg.fillStyle = 'rgba(222, 222, 222, 0.40)';
        hg.fillStyle = 'rgba(156, 156, 156, 0.25)';
      }
      dg.fillRect(px, py, ps, ps);
      rg.fillRect(px, py, ps, ps);
      hg.fillRect(px, py, ps, ps);
    }

    const wrap = (cv, rx, ry, srgb) => {
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      if (srgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!srgb && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return tracker.tex(t);
    };
    const makeNorm = (rx, ry) => {
      if (typeof worldTex?.createNormalFromCanvas !== 'function') return null;
      const n = worldTex.createNormalFromCanvas(heightC, 1.85, { repeat: true, rx, ry });
      return n ? tracker.tex(n) : null;
    };
    return {
      map: wrap(diffC, 18, 3.2, true),
      roughnessMap: wrap(roughC, 18, 3.2, false),
      normalMap: makeNorm(18, 3.2),
      sideMap: wrap(diffC, 4.5, 8.0, true),
      sideRough: wrap(roughC, 4.5, 8.0, false),
      sideNormal: makeNorm(4.5, 8.0),
    };
  })();

  // 温润老木柱清晰纵纹纹理（提亮防死黑，纹理清晰可读）
  const timberGrainTex = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6c4932';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      const x = (i / 120) * w;
      g.fillStyle = i % 3 === 0 ? 'rgba(38,22,12,0.22)' : 'rgba(186,142,98,0.14)';
      g.fillRect(x, 0, 2 + rand() * 4, h);
    }
    for (let k = 0; k < 28; k++) {
      g.strokeStyle = k % 2 === 0 ? 'rgba(34,20,10,0.24)' : 'rgba(208,166,120,0.12)';
      g.lineWidth = 1.6;
      const bx = rand() * w;
      g.beginPath();
      g.moveTo(bx, 0);
      g.bezierCurveTo(bx + (rand() - 0.5) * 18, h * 0.33, bx + (rand() - 0.5) * 18, h * 0.66, bx, h);
      g.stroke();
    }
  }, { repeat: true, rx: 2, ry: 3 });

  // 素雅雪瓷白/暖灰漆喰灰泥壁（彻底替代欧式都铎斜叉 halfTimberWall！）
  const shikkuiWallTex = makeCanvasTex(512, 512, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#eef1f4');
    bg.addColorStop(0.55, '#e8e7e1');
    bg.addColorStop(1, '#ddd9cf');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // 手抹漆喰灰泥柔和泥刀弧痕与微颗粒（绝无斜叉木条）
    for (let i = 0; i < 65; i++) {
      const ax = rand() * w;
      const ay = rand() * h;
      const ar = 28 + rand() * 58;
      g.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.20)' : 'rgba(148,144,136,0.08)';
      g.lineWidth = 7 + rand() * 11;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(ax, ay, ar, rand() * Math.PI, rand() * Math.PI + 1.4);
      g.stroke();
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(128,124,116,0.06)';
      g.fillRect(rand() * w, rand() * h, 2.5, 2.5);
    }
  }, { repeat: true, rx: 3, ry: 1.5 });

  // 竖向桧木羽目板纹理（神龛下段护墙与素雅木壁）
  const hinokiPanelTex = makeCanvasTex(512, 512, (g, w, h) => {
    const boards = 10;
    const bw = w / boards;
    for (let b = 0; b < boards; b++) {
      const x0 = b * bw;
      const dt = (rand() - 0.5) * 14;
      g.fillStyle = `rgb(${Math.round(182 + dt)}, ${Math.round(142 + dt * 0.85)}, ${Math.round(102 + dt * 0.65)})`;
      g.fillRect(x0, 0, bw, h);
      for (let k = 0; k < 10; k++) {
        g.strokeStyle = k % 2 === 0 ? 'rgba(104,70,38,0.12)' : 'rgba(238,210,174,0.12)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(x0 + 4 + (k / 10) * (bw - 8), 0);
        g.lineTo(x0 + 4 + (k / 10) * (bw - 8) + (rand() - 0.5) * 4, h);
        g.stroke();
      }
      g.fillStyle = 'rgba(66,42,24,0.52)';
      g.fillRect(x0, 0, 2.5, h);
    }
  }, { repeat: true, rx: 3.5, ry: 1 });

  const cobbleMapTex = cloneTexRepeat(worldTex?.wetCobble?.()?.map, 10, 3);
  const cobbleRoughTex = cloneTexRepeat(worldTex?.wetCobble?.()?.roughnessMap, 10, 3);
  const carvedLimestoneTex = cloneTexRepeat(carvedLimestoneSuite.map, 2, 1.5);
  const carvedMarbleTex = cloneTexRepeat(carvedMarbleSuite.map, 2, 2);
  const darkStoneTex = cloneTexRepeat(worldTex?.stoneWall?.('dark'), 2.6, 1.0);

  // 高精叠鳞青灰石板瓦（东方雪霁青瓦韵味）
  const slateShingleCanvas = (typeof document !== 'undefined' && document.createElement)
    ? (() => {
        const cv = document.createElement('canvas');
        cv.width = 512;
        cv.height = 512;
        const g = cv.getContext('2d');
        if (g) {
          g.fillStyle = '#1d2635';
          g.fillRect(0, 0, 512, 512);
          const rows = 10;
          const cols = 8;
          const rh = 512 / rows;
          const cw = 512 / cols;
          for (let r = 0; r < rows; r++) {
            const off = (r % 2) * (cw * 0.5);
            for (let c = -1; c <= cols; c++) {
              const x = c * cw + off;
              const y = r * rh;
              const v = 42 + Math.floor(rand() * 24);
              const bl = 62 + Math.floor(rand() * 28);
              g.fillStyle = `rgb(${v},${v + 10},${bl})`;
              g.beginPath();
              g.moveTo(x + 2, y);
              g.lineTo(x + cw - 2, y);
              g.lineTo(x + cw - 2, y + rh * 0.72);
              g.quadraticCurveTo(x + cw * 0.5, y + rh + 4, x + 2, y + rh * 0.72);
              g.closePath();
              g.fill();
              g.strokeStyle = 'rgba(10,14,22,0.72)';
              g.lineWidth = 2.5;
              g.stroke();
              g.strokeStyle = `rgba(186,214,242,${0.14 + rand() * 0.14})`;
              g.lineWidth = 1.4;
              g.beginPath();
              g.moveTo(x + 6, y + rh * 0.68);
              g.quadraticCurveTo(x + cw * 0.5, y + rh - 1, x + cw - 6, y + rh * 0.68);
              g.stroke();
            }
          }
        }
        return cv;
      })()
    : null;

  const customSlateDiffTex = slateShingleCanvas
    ? (() => {
        const t = new THREE.CanvasTexture(slateShingleCanvas);
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(11, 2.8);
        if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        t.needsUpdate = true;
        return tracker.tex(t);
      })()
    : cloneTexRepeat(worldTex?.slateRoof?.('#222a38'), 12, 3);

  const customSlateNormRaw = slateShingleCanvas && typeof worldTex?.createNormalFromCanvas === 'function'
    ? worldTex.createNormalFromCanvas(slateShingleCanvas, 2.8, { repeat: true, rx: 11, ry: 2.8 })
    : null;
  const customSlateNormTex = customSlateNormRaw
    ? cloneTexRepeat(customSlateNormRaw, 11, 2.8)
    : cloneTexRepeat(pbrAshlar?.normalMap, 11, 2.8);

  // 半哑光打蜡旧桧木剑道地板（0.52~0.68 温润木蜡粗糙度微差 + 零金属度低 envMapIntensity，绝对零黑点钉孔与塑料高光！）
  const paleWoodFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: hinokiFloorSuite.map,
    roughnessMap: hinokiFloorSuite.roughnessMap,
    ...(hinokiFloorSuite.normalMap
      ? { normalMap: hinokiFloorSuite.normalMap, normalScale: new THREE.Vector2(0.76, 0.76) }
      : { bumpMap: hinokiFloorSuite.bumpMap, bumpScale: 0.015 }),
    color: 0xe8d4b6,
    roughness: hinokiFloorSuite.roughnessMap ? 1.0 : 0.60,
    metalness: 0.0,
    envMapIntensity: 0.34,
  }));
  // 前廊缘侧旧桧木专属地板材质（独立法线与 0.52~0.68 木蜡粗糙度，不动小物件共用 warmWoodMat）
  const verandaWoodFloorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: hinokiFloorSuite.verandaMap,
    roughnessMap: hinokiFloorSuite.verandaRough,
    ...(hinokiFloorSuite.verandaNormal
      ? { normalMap: hinokiFloorSuite.verandaNormal, normalScale: new THREE.Vector2(0.82, 0.82) }
      : { bumpMap: hinokiFloorSuite.bumpMap, bumpScale: 0.016 }),
    color: 0xdab990,
    roughness: hinokiFloorSuite.verandaRough ? 1.0 : 0.62,
    metalness: 0.0,
    envMapIntensity: 0.32,
  }));
  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: hinokiFloorSuite.verandaMap,
    roughnessMap: hinokiFloorSuite.verandaRough,
    color: 0xdab990,
    roughness: hinokiFloorSuite.verandaRough ? 0.96 : 0.60,
    metalness: 0.0,
    envMapIntensity: 0.34,
  }));
  const carvedOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(timberGrainTex, 2, 1),
    color: 0xa6774e,
    emissive: new THREE.Color(0x180f08),
    emissiveIntensity: 0.10,
    roughness: 0.58,
    metalness: 0.04,
  }));
  // 适度提亮温润胡桃木与老梁，清晰可读木纹，彻底消除暗木死黑！
  const darkCedarMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: timberGrainTex,
    color: 0x75533b,
    emissive: new THREE.Color(0x20140c),
    emissiveIntensity: 0.16,
    roughness: 0.64,
    metalness: 0.04,
  }));
  const agedBeamMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(timberGrainTex, 3, 1),
    color: 0x634430,
    emissive: new THREE.Color(0x1b110a),
    emissiveIntensity: 0.15,
    roughness: 0.68,
    metalness: 0.04,
  }));
  const agedVermilionMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6a2c26,
    roughness: 0.54,
    metalness: 0.04,
  }));
  const hinokiPanelMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: hinokiPanelTex,
    color: 0xe6cda8,
    roughness: 0.56,
    metalness: 0.02,
  }));
  // 屋顶内面温润桧木望板内衬材质（抬头见暖木望板，彻底杜绝室内见黑瓦白线！）
  const roofLiningMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(hinokiPanelTex, 6, 2),
    color: 0xc89d6c,
    emissive: new THREE.Color(0x1c120a),
    emissiveIntensity: 0.12,
    roughness: 0.64,
    metalness: 0.02,
  }));
  // 素雅雪瓷白/暖灰漆喰壁（彻底取代欧式都铎斜叉墙！）
  const plasterWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shikkuiWallTex,
    color: 0xf1f0eb,
    roughness: 0.88,
    metalness: 0.01,
    ...pbrMatChannels(pbrPlaster, 3, 1.5, 0.36, 0.36),
  }));
  const plainPlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(shikkuiWallTex, 2.2, 1.0),
    color: 0xecebe6,
    roughness: 0.90,
    metalness: 0.01,
    ...pbrMatChannels(pbrPlaster, 5, 1.6, 0.38, 0.38),
  }));
  const roofSlateMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: customSlateDiffTex,
    color: 0x5c708e,
    roughness: 0.66,
    metalness: 0.14,
    ...(customSlateNormTex ? { normalMap: customSlateNormTex, normalScale: new THREE.Vector2(1.05, 1.05) } : {}),
    ...(pbrAshlar?.roughnessMap ? { roughnessMap: cloneTexRepeat(pbrAshlar.roughnessMap, 11, 2.8) } : {}),
  }));
  const stonePlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneTex ? { map: carvedLimestoneTex } : {}),
    color: 0xbec5cf,
    roughness: 0.78,
    metalness: 0.04,
    ...pbrMatChannels(carvedLimestoneSuite, 2, 1.5, 0.62, 0.62, pbrMarble?.normalMap, pbrMarble?.roughnessMap),
  }));
  const chimneyStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(darkStoneTex ? { map: darkStoneTex } : {}),
    color: 0x7c8796,
    roughness: 0.86,
    metalness: 0.04,
    ...pbrMatChannels(pbrAshlar, 2.6, 1.0, 0.85, 0.85, libStone?.normalMap, libStone?.roughnessMap),
  }));
  const chimneyQuoinMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedMarbleTex ? { map: carvedMarbleTex } : (carvedLimestoneTex ? { map: carvedLimestoneTex } : {})),
    color: 0xc8c4bc,
    roughness: 0.68,
    metalness: 0.04,
    ...pbrMatChannels(carvedMarbleSuite, 2, 2, 0.52, 0.52, pbrPlaster?.normalMap, pbrPlaster?.roughnessMap),
  }));
  const courtyardCobbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: jikanBluestoneSuite.map || cobbleMapTex,
    roughnessMap: jikanBluestoneSuite.roughnessMap || cobbleRoughTex || cloneTexRepeat(pbrCobble?.roughnessMap, 14, 2.8),
    color: 0xdce4ee,
    roughness: 0.94,
    metalness: 0.04,
    ...(jikanBluestoneSuite.normalMap
      ? { normalMap: jikanBluestoneSuite.normalMap, normalScale: new THREE.Vector2(1.12, 1.12) }
      : (pbrCobble?.normalMap
          ? { normalMap: cloneTexRepeat(pbrCobble.normalMap, 14, 2.8), normalScale: new THREE.Vector2(1.05, 1.05) }
          : (jikanBluestoneSuite.bumpMap ? { bumpMap: jikanBluestoneSuite.bumpMap, bumpScale: 0.026 } : {}))),
  }));
  const snowGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf2fc,
    roughness: 0.78,
    metalness: 0.03,
    ...(libSnow?.normalMap ? { normalMap: cloneTexRepeat(libSnow.normalMap, 8, 3), normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
    ...(libSnow?.roughnessMap ? { roughnessMap: cloneTexRepeat(libSnow.roughnessMap, 8, 3) } : {}),
  }));
  // 后院与左右庭院专属白砂霜雪地材质（枯山水细砂波痕 + 石英/冰晶颗粒粗糙度对比，绝不影响建筑屋脊积雪）
  const courtyardSnowSandMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(jikanSnowSandSuite.map ? { map: jikanSnowSandSuite.map } : {}),
    color: 0xf4f8fd,
    roughness: 0.92,
    metalness: 0.03,
    ...(jikanSnowSandSuite.normalMap
      ? { normalMap: jikanSnowSandSuite.normalMap, normalScale: new THREE.Vector2(0.68, 0.68) }
      : (libSnow?.normalMap ? { normalMap: cloneTexRepeat(libSnow.normalMap, 16, 3), normalScale: new THREE.Vector2(0.52, 0.52) } : {})),
    ...(jikanSnowSandSuite.roughnessMap
      ? { roughnessMap: jikanSnowSandSuite.roughnessMap }
      : (libSnow?.roughnessMap ? { roughnessMap: cloneTexRepeat(libSnow.roughnessMap, 16, 3) } : {})),
  }));
  const sideSnowSandMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(jikanSnowSandSuite.sideMap ? { map: jikanSnowSandSuite.sideMap } : {}),
    color: 0xf2f7fc,
    roughness: 0.92,
    metalness: 0.03,
    ...(jikanSnowSandSuite.sideNormal
      ? { normalMap: jikanSnowSandSuite.sideNormal, normalScale: new THREE.Vector2(0.66, 0.66) }
      : (libSnow?.normalMap ? { normalMap: cloneTexRepeat(libSnow.normalMap, 4, 8), normalScale: new THREE.Vector2(0.50, 0.50) } : {})),
    ...(jikanSnowSandSuite.sideRough
      ? { roughnessMap: jikanSnowSandSuite.sideRough }
      : (libSnow?.roughnessMap ? { roughnessMap: cloneTexRepeat(libSnow.roughnessMap, 4, 8) } : {})),
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a2f38,
    roughness: 0.48,
    metalness: 0.78,
    ...pbrMatChannels(pbrIron, 2, 2, 0.55, 0.55),
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4a955,
    roughness: 0.32,
    metalness: 0.86,
    ...pbrMatChannels(pbrIron, 2, 2, 0.35, 0.35),
  }));
  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb87344,
    roughness: 0.38,
    metalness: 0.78,
    ...pbrMatChannels(pbrIron, 2, 2, 0.42, 0.42),
  }));

  // 1.2 演武松木地板、外延暖木廊道与前后石砌庭院台基（留足安全余量，绝不露底穿帮）
  const dojoFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(34.6, 8.2)), paleWoodFloorMat);
  dojoFloor.rotation.x = -Math.PI * 0.5;
  dojoFloor.position.set(0, 0, -1.6);
  dojoFloor.receiveShadow = true;
  root.add(dojoFloor);

  // 前廊暖色木板（与演武地板柔化色差衔接，z=1.775 增设东方木构门槛压边条！）
  const frontVeranda = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.16, 1.95)), verandaWoodFloorMat);
  frontVeranda.position.set(0, -0.072, 2.75);
  frontVeranda.receiveShadow = true;
  root.add(frontVeranda);

  // 东方木构门槛压边条（敷设于演武木地板与前廊交界 z = 1.775，倒角实木压条 + 双道细铜嵌线）
  const shikiiShape = new THREE.Shape();
  shikiiShape.moveTo(-0.085, 0);
  shikiiShape.lineTo(0.085, 0);
  shikiiShape.lineTo(0.072, 0.018);
  shikiiShape.lineTo(-0.072, 0.018);
  shikiiShape.closePath();
  const shikiiGeo = tracker.geo(new THREE.ExtrudeGeometry(shikiiShape, {
    depth: 34.8,
    bevelEnabled: false,
  }));
  shikiiGeo.translate(0, 0, -17.4);
  shikiiGeo.rotateY(Math.PI * 0.5);
  const floorThresholdBar = new THREE.Mesh(shikiiGeo, carvedOakMat);
  floorThresholdBar.position.set(0, 0.001, 1.775);
  floorThresholdBar.receiveShadow = true;
  const thresholdGrooveA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 0.005, 0.016)), agedBeamMat);
  thresholdGrooveA.position.set(0, 0.0195, 1.748);
  const thresholdGrooveB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.6, 0.005, 0.016)), agedBeamMat);
  thresholdGrooveB.position.set(0, 0.0195, 1.802);
  root.add(floorThresholdBar, thresholdGrooveA, thresholdGrooveB);

  const frontFasciaTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.6, 0.12, 0.14)), carvedOakMat);
  frontFasciaTrim.position.set(0, -0.06, 3.74);
  root.add(frontFasciaTrim);

  // 后廊临雪缘侧横梁与木台边
  const rearVerandaEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(35.0, 0.28, 0.44)), darkCedarMat);
  rearVerandaEdge.position.set(0, -0.11, -5.58);
  rearVerandaEdge.receiveShadow = true;
  root.add(rearVerandaEdge);

  // 前景石砌庭院宽台基（向相机下方自然延展，杜绝露黑底）
  const frontStoneApron = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(72, 14)), courtyardCobbleMat);
  frontStoneApron.rotation.x = -Math.PI * 0.5;
  frontStoneApron.position.set(0, -0.18, 9.2);
  frontStoneApron.receiveShadow = true;
  root.add(frontStoneApron);

  // 为 37.6m 宽前廊石阶缘独立克隆 repeat(24, 1) 石材贴图与 PBR 通道，彻底消灭横向百叶窗拉丝
  const frontStepCurbTex = cloneTexRepeat(carvedLimestoneSuite.map, 24, 1);
  const frontStepCurbMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(frontStepCurbTex ? { map: frontStepCurbTex } : {}),
    color: 0xb2bcc8,
    roughness: 0.88,
    metalness: 0.04,
    ...pbrMatChannels(carvedLimestoneSuite, 24, 1, 0.88, 0.88, pbrAshlar?.normalMap || pbrMarble?.normalMap, pbrAshlar?.roughnessMap || pbrMarble?.roughnessMap),
  }));
  const frontStepCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.6, 0.22, 0.55)), frontStepCurbMat);
  frontStepCurb.position.set(0, -0.09, 3.88);
  frontStepCurb.receiveShadow = true;
  root.add(frontStepCurb);

  // 左右外延石雪过渡地面（覆盖两侧门廊之外视野）
  [-25.5, 25.5].forEach((sx) => {
    const sideApron = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(19, 34)), sideSnowSandMat);
    sideApron.rotation.x = -Math.PI * 0.5;
    sideApron.position.set(sx, -0.22, -1.5);
    sideApron.receiveShadow = true;
    root.add(sideApron);
  });

  // 1.3 阿尔卑斯木石精工屋架：雕花托架阳台木栏杆 + 三角形山墙 + 深出檐弧切木椽头 + 叠鳞石板瓦坡屋顶
  const roofGroup = new THREE.Group();
  root.add(roofGroup);

  // 共享精细雕花木托架几何体（S 形卷草阶梯阿尔卑斯木托架，带倒角）
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0, 0);
  corbelShape.lineTo(0, -0.78);
  corbelShape.quadraticCurveTo(0.14, -0.74, 0.22, -0.58);
  corbelShape.quadraticCurveTo(0.32, -0.34, 0.56, -0.24);
  corbelShape.quadraticCurveTo(0.76, -0.16, 0.86, 0);
  corbelShape.closePath();
  const carvedCorbelGeo = tracker.geo(new THREE.ExtrudeGeometry(corbelShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  }));
  carvedCorbelGeo.translate(0, 0, -0.065);

  // 弧切斜撑雕花雀替（梁柱交接处木作工艺）
  const braceShape = new THREE.Shape();
  braceShape.moveTo(0, 0);
  braceShape.lineTo(0.95, 0);
  braceShape.lineTo(0.95, -0.16);
  braceShape.quadraticCurveTo(0.45, -0.22, 0.16, -0.95);
  braceShape.lineTo(0, -0.95);
  braceShape.closePath();
  const kneeBraceGeo = tracker.geo(new THREE.ExtrudeGeometry(braceShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  kneeBraceGeo.translate(0, 0, -0.07);

  // 雕花车床木栏杆柱头（松果/橡实轮廓 LatheGeometry）
  const finialPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.095, 0.06),
    new THREE.Vector2(0.065, 0.10),
    new THREE.Vector2(0.092, 0.18),
    new THREE.Vector2(0.072, 0.26),
    new THREE.Vector2(0.032, 0.32),
    new THREE.Vector2(0.0, 0.36),
  ];
  const finialGeo = tracker.geo(new THREE.LatheGeometry(finialPts, 10));

  // 阿尔卑斯镂空雕花阳台扁木栏板（中段菱花切口轮廓）
  const balusterShape = new THREE.Shape();
  balusterShape.moveTo(-0.055, 0);
  balusterShape.lineTo(0.055, 0);
  balusterShape.lineTo(0.062, 0.18);
  balusterShape.lineTo(0.034, 0.34);
  balusterShape.lineTo(0.064, 0.48);
  balusterShape.lineTo(0.052, 0.72);
  balusterShape.lineTo(-0.052, 0.72);
  balusterShape.lineTo(-0.064, 0.48);
  balusterShape.lineTo(-0.034, 0.34);
  balusterShape.lineTo(-0.062, 0.18);
  balusterShape.closePath();
  const alpineBalusterGeo = tracker.geo(new THREE.ExtrudeGeometry(balusterShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 1,
  }));
  alpineBalusterGeo.translate(0, 0, -0.016);

  // 弧切深出檐木椽头几何体（ExtrudeGeometry 呈现地道欧陆木屋挑檐椽尾）
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(1.25, 0);
  tailShape.lineTo(1.25, 0.07);
  tailShape.quadraticCurveTo(1.06, 0.04, 0.92, 0.13);
  tailShape.lineTo(0.76, 0.15);
  tailShape.lineTo(0, 0.16);
  tailShape.closePath();
  const carvedRafterTailGeo = tracker.geo(new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  }));
  carvedRafterTailGeo.translate(0, -0.08, -0.0475);

  const pillarXs = [-16.3, -12.6, -9.2, -3.55, 3.55, 8.5, 12.6, 16.3];
  // 切角八面精制桧木檐柱（告别光面直角方盒木柱！）
  function createChamferedPillarGeo(w, h, chamfer = 0.045) {
    const hw = w * 0.5;
    const s = new THREE.Shape();
    s.moveTo(-hw + chamfer, -hw);
    s.lineTo(hw - chamfer, -hw);
    s.lineTo(hw, -hw + chamfer);
    s.lineTo(hw, hw - chamfer);
    s.lineTo(hw - chamfer, hw);
    s.lineTo(-hw + chamfer, hw);
    s.lineTo(-hw, hw - chamfer);
    s.lineTo(-hw, -hw + chamfer);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, steps: 1 });
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, -h * 0.5, 0);
    return tracker.geo(g);
  }
  const pillarGeo = createChamferedPillarGeo(0.38, 5.7, 0.048);
  const pillarFrontGeo = createChamferedPillarGeo(0.38, 6.28, 0.048);
  const pillarCapGeo = createChamferedPillarGeo(0.50, 0.14, 0.055);
  const pillarAbacusGeo = createChamferedPillarGeo(0.62, 0.09, 0.06);
  const pillarCollarGeo = createChamferedPillarGeo(0.43, 0.08, 0.046);
  const pillarBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.33, 0.07),
    new THREE.Vector2(0.28, 0.15),
    new THREE.Vector2(0.29, 0.21),
    new THREE.Vector2(0.24, 0.28),
    new THREE.Vector2(0.21, 0.30),
  ], 8));
  const pillarPlinthBlockGeo = createChamferedPillarGeo(0.58, 0.13, 0.06);
  const baseBrassRingGeo = tracker.geo(new THREE.TorusGeometry(0.225, 0.014, 6, 8));
  baseBrassRingGeo.rotateX(Math.PI * 0.5);
  baseBrassRingGeo.rotateY(Math.PI / 8);

  pillarXs.forEach((px, pIdx) => {
    // 后廊柱列（八角莲瓣柱础 + 铜箍 + 切角柱身 + 锻铁抱箍 + 二重外挑斗拱柱头 + 两侧弧形木雀替）
    const pRear = new THREE.Mesh(pillarGeo, darkCedarMat);
    pRear.position.set(px, 2.85, -5.35);
    pRear.castShadow = true;
    const baseRear = new THREE.Mesh(pillarBaseGeo, stonePlinthMat);
    baseRear.position.set(px, 0.09, -5.35);
    baseRear.rotation.y = Math.PI / 8;
    const plinthRear = new THREE.Mesh(pillarPlinthBlockGeo, stonePlinthMat);
    plinthRear.position.set(px, 0.05, -5.35);
    const ringRear = new THREE.Mesh(baseBrassRingGeo, brassMat);
    ringRear.position.set(px, 0.40, -5.35);
    const capRear = new THREE.Mesh(pillarCapGeo, carvedOakMat);
    capRear.position.set(px, 5.36, -5.35);
    const abacusRear = new THREE.Mesh(pillarAbacusGeo, agedBeamMat);
    abacusRear.position.set(px, 5.47, -5.35);
    const strapRear = new THREE.Mesh(pillarCollarGeo, ironMat);
    strapRear.position.set(px, 5.20, -5.35);
    roofGroup.add(pRear, baseRear, plinthRear, ringRear, capRear, abacusRear, strapRear);

    // 柱顶左右雕花斜撑雀替
    if (pIdx > 0) {
      const brL = new THREE.Mesh(kneeBraceGeo, carvedOakMat);
      brL.position.set(px - 0.18, 5.32, -5.35);
      brL.rotation.y = Math.PI;
      roofGroup.add(brL);
    }
    if (pIdx < pillarXs.length - 1) {
      const brR = new THREE.Mesh(kneeBraceGeo, carvedOakMat);
      brR.position.set(px + 0.18, 5.32, -5.35);
      roofGroup.add(brR);
    }

    // 外露向厅内探出的雕花阳台托架（支承二层木作阳台枋）
    const hallCorbel = new THREE.Mesh(carvedCorbelGeo, carvedOakMat);
    hallCorbel.position.set(px, 4.46, -5.16);
    hallCorbel.rotation.y = -Math.PI * 0.5;
    roofGroup.add(hallCorbel);

    // 外露向后院探出的深出檐雕花木托架
    const rearEaveCorbel = new THREE.Mesh(carvedCorbelGeo, carvedOakMat);
    rearEaveCorbel.position.set(px, 5.38, -5.54);
    rearEaveCorbel.rotation.y = Math.PI * 0.5;
    roofGroup.add(rearEaveCorbel);

    // 前廊檐柱（避开中景视野，保留两侧与中偏角支撑，随前檐同步抬高至 6.28m 彻底解放中央金匾！）
    if (Math.abs(px) >= 8.4) {
      const pFront = new THREE.Mesh(pillarFrontGeo, darkCedarMat);
      pFront.position.set(px, 3.14, 3.55);
      pFront.castShadow = true;
      const baseFront = new THREE.Mesh(pillarBaseGeo, stonePlinthMat);
      baseFront.position.set(px, 0.01, 3.55);
      baseFront.rotation.y = Math.PI / 8;
      const plinthFront = new THREE.Mesh(pillarPlinthBlockGeo, stonePlinthMat);
      plinthFront.position.set(px, -0.04, 3.55);
      const ringFront = new THREE.Mesh(baseBrassRingGeo, brassMat);
      ringFront.position.set(px, 0.32, 3.55);
      const capFront = new THREE.Mesh(pillarCapGeo, carvedOakMat);
      capFront.position.set(px, 6.10, 3.55);
      const abacusFront = new THREE.Mesh(pillarAbacusGeo, agedBeamMat);
      abacusFront.position.set(px, 6.21, 3.55);
      const strapFront = new THREE.Mesh(pillarCollarGeo, ironMat);
      strapFront.position.set(px, 5.92, 3.55);
      const frontEaveCorbel = new THREE.Mesh(carvedCorbelGeo, carvedOakMat);
      frontEaveCorbel.position.set(px, 6.10, 3.74);
      frontEaveCorbel.rotation.y = -Math.PI * 0.5;
      const frontBraceIn = new THREE.Mesh(kneeBraceGeo, carvedOakMat);
      frontBraceIn.position.set(px + (px < 0 ? 0.18 : -0.18), 6.08, 3.55);
      if (px > 0) frontBraceIn.rotation.y = Math.PI;
      roofGroup.add(pFront, baseFront, plinthFront, ringFront, capFront, abacusFront, strapFront, frontEaveCorbel, frontBraceIn);
    }

    // 纵向过梁与人字屋架斜梁（中轴 |px| < 4 区域抬高挑檐，确保从相机到主匾绝对畅通！）
    const tieY = Math.abs(px) < 4.0 ? 6.18 : 5.82;
    const tieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.34, 10.6)), agedBeamMat);
    tieBeam.position.set(px, tieY, -0.75);
    const kingPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 2.38, 0.26)), agedBeamMat);
    kingPost.position.set(px, 7.12, -0.7);
    const collarTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.22, 4.4)), darkCedarMat);
    collarTie.position.set(px, 7.22, -0.7);
    const jointIron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.40, 0.40)), ironMat);
    jointIron.position.set(px, tieY, -0.7);
    roofGroup.add(tieBeam, kingPost, collarTie, jointIron);

    // 后坡斜梁
    const rafterBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.26, 7.2)), agedBeamMat);
    rafterBack.position.set(px, 6.95, -3.65);
    rafterBack.rotation.x = -0.42;
    roofGroup.add(rafterBack);
    // 前坡挑高斜梁（整体抬高 +0.68m 并放缓倾角，释放「霁馆」金匾上方充沛呼吸净空！）
    const rafterFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.26, 7.0)), agedBeamMat);
    rafterFront.position.set(px, 7.42, 2.15);
    rafterFront.rotation.x = 0.32;
    roofGroup.add(rafterFront);

    [-1, 1].forEach((dir) => {
      const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 1.45, 0.16)), carvedOakMat);
      strut.position.set(px, 6.68, -0.7 + dir * 1.12);
      strut.rotation.x = -dir * 0.65;
      roofGroup.add(strut);
    });
  });

  // 贯通横向大梁与屋脊大檩（前檐横梁整体抬高 +0.70m 至 y = 6.35，彻底告别遮挡主匾！）
  const purlinSpecs = [
    [0, 5.45, -5.35, 36.2, 0.36, 0.38],
    [0, 6.35, 3.65, 36.6, 0.36, 0.40],
    [0, 8.38, -0.7, 36.8, 0.42, 0.42],
    [0, 7.02, -3.15, 36.4, 0.28, 0.3],
    [0, 7.46, 1.85, 36.4, 0.28, 0.3],
  ];
  purlinSpecs.forEach(([x, y, z, w, h, d]) => {
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), agedBeamMat);
    beam.position.set(x, y, z);
    roofGroup.add(beam);
  });

  // 细密檐椽排布 + 外露深出檐弧切木椽头（前檐整体抬高 +0.82m 且中轴明间 |rx| < 3.45 采用退檐挑高结构，绝对零劈脸红椽木！）
  const rafterCount = 48;
  const rafterSmallGeo = tracker.geo(new THREE.BoxGeometry(0.095, 0.13, 7.2));
  const rafterInst = new THREE.InstancedMesh(rafterSmallGeo, darkCedarMat, rafterCount * 2);
  const rafterTailInst = new THREE.InstancedMesh(carvedRafterTailGeo, darkCedarMat, rafterCount * 2);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rafterCount; i++) {
    const rx = -17.8 + (i / (rafterCount - 1)) * 35.6;
    const isCenterBay = Math.abs(rx) < 3.45;

    // 后坡细椽
    dummy.position.set(rx, 6.96, -3.72);
    dummy.rotation.set(-0.42, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rafterInst.setMatrixAt(i * 2, dummy.matrix);

    // 前坡细椽（整体抬高 +0.76m，中轴明间退檐挑高）
    dummy.position.set(rx, isCenterBay ? 7.92 : 7.56, isCenterBay ? 1.55 : 2.15);
    dummy.rotation.set(0.32, 0, 0);
    dummy.scale.set(1, 1, isCenterBay ? 0.72 : 0.94);
    dummy.updateMatrix();
    rafterInst.setMatrixAt(i * 2 + 1, dummy.matrix);

    // 后檐外露雕花椽头
    dummy.position.set(rx, 5.26, -6.12);
    dummy.rotation.set(0, Math.PI * 0.5, -0.42);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rafterTailInst.setMatrixAt(i * 2, dummy.matrix);

    // 前檐外露椽头：中轴 |rx| < 3.45 彻底退檐省略（scale 0），左右两翼抬高至 y = 6.14！
    if (isCenterBay) {
      dummy.position.set(rx, 9.0, 3.6);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.0001, 0.0001, 0.0001);
    } else {
      dummy.position.set(rx, 6.14, 4.18);
      dummy.rotation.set(0, -Math.PI * 0.5, -0.32);
      dummy.scale.set(1, 1, 1);
    }
    dummy.updateMatrix();
    rafterTailInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  rafterInst.instanceMatrix.needsUpdate = true;
  rafterTailInst.instanceMatrix.needsUpdate = true;
  roofGroup.add(rafterInst, rafterTailInst);

  // 双坡青灰叠鳞石板瓦屋顶（下表面 100% 贴温润桧木望板内衬，彻底消除室内抬头见黑瓦白线！）+ 脊瓦 + 铜挡雪栏 + 檐雪
  const roofSlopeMats = [roofSlateMat, roofSlateMat, roofSlateMat, roofLiningMat, roofSlateMat, roofSlateMat];
  const backRoofSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(39.4, 0.24, 7.9)), roofSlopeMats);
  backRoofSlope.position.set(0, 7.08, -3.85);
  backRoofSlope.rotation.x = -0.42;
  const frontRoofSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(39.4, 0.24, 7.8)), roofSlopeMats);
  frontRoofSlope.position.set(0, 7.56, 2.38);
  frontRoofSlope.rotation.x = 0.32;
  // 屋脊内顶木封口板（严封前后坡交脊处，室内仰望浑然一体）
  const ridgeSoffitBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.8, 0.16, 0.68)), roofLiningMat);
  ridgeSoffitBoard.position.set(0, 8.46, -0.68);
  const ridgeCapBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 39.6, 10)), roofSlateMat);
  ridgeCapBeam.rotation.z = Math.PI * 0.5;
  ridgeCapBeam.position.set(0, 8.64, -0.68);
  const ridgeSnowLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(39.0, 0.14, 0.44)), snowGroundMat);
  ridgeSnowLine.position.set(0, 8.84, -0.68);
  const snowGuardBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 37.8, 8)), copperMat);
  snowGuardBack.rotation.z = Math.PI * 0.5;
  snowGuardBack.position.set(0, 5.74, -6.58);
  const eaveSnowBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(38.6, 0.18, 0.72)), snowGroundMat);
  eaveSnowBack.position.set(0, 5.56, -6.92);
  eaveSnowBack.rotation.x = -0.32;
  const backFascia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(39.2, 0.20, 0.1)), darkCedarMat);
  backFascia.position.set(0, 5.26, -7.28);
  const frontOverhangSeal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 10)), roofLiningMat);
  frontOverhangSeal.rotation.x = Math.PI * 0.5;
  frontOverhangSeal.position.set(0, 6.95, 9.2);
  roofGroup.add(backRoofSlope, frontRoofSlope, ridgeSoffitBoard, ridgeCapBeam, ridgeSnowLine, snowGuardBack, eaveSnowBack, backFascia, frontOverhangSeal);

  // [P0-4] 横跨中堂两侧立柱纵梁（x ∈ [-3.55, +3.55], y = 6.18, z = -2.45）的实木承重横梁与锻铁吊环
  // 与前移 +0.50m 后的围炉「自在钩」吊杆（x = 1.68, z = -2.45）100% 物理挂实零悬空，同时彻底避开「霁馆」金匾外框！
  const jizaiCrossBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.42, 0.30, 0.32)), agedBeamMat);
  jizaiCrossBeam.position.set(0, 6.18, -2.45);
  roofGroup.add(jizaiCrossBeam);
  [-3.55, 3.55].forEach((bx) => {
    const beamBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.36, 0.38)), ironMat);
    beamBracket.position.set(bx, 6.18, -2.45);
    roofGroup.add(beamBracket);
  });
  const jizaiIronCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.34, 0.36)), ironMat);
  jizaiIronCollar.position.set(1.68, 6.18, -2.45);
  const jizaiHangRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.016, 8, 16)), ironMat);
  jizaiHangRing.position.set(1.68, 6.00, -2.45);
  roofGroup.add(jizaiIronCollar, jizaiHangRing);

  // ---------------------------------------------------------------------------
  // 1.3b 东方木构檐廊格栅栏间与沉稳深胡桃木/暗朱旧漆缘侧横栏（彻底移除欧式红果花槽与鲜红糖葫芦塑料栏杆！）
  // ---------------------------------------------------------------------------
  const balconyGroup = new THREE.Group();
  root.add(balconyGroup);

  function buildOrientalUpperGallery({ x0, x1, y, z }) {
    const bg = new THREE.Group();
    const len = Math.max(0.8, x1 - x0);
    const cx = (x0 + x1) * 0.5;
    // 简洁沉稳的深胡桃木二层水平檐枋与细密竖向格栅栏间（无欧式花槽、无红果球）
    const lowerBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.12, 0.12, 0.16)), agedBeamMat);
    lowerBeam.position.set(cx, y + 0.06, z + 0.08);
    const upperBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.12, 0.10, 0.14)), darkCedarMat);
    upperBeam.position.set(cx, y + 0.68, z + 0.08);
    const vermilionInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len - 0.08, 0.04, 0.10)), agedVermilionMat);
    vermilionInlay.position.set(cx, y + 0.16, z + 0.08);
    bg.add(lowerBeam, upperBeam, vermilionInlay);

    const slatCnt = Math.max(6, Math.floor(len / 0.24));
    const slatGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.52, 0.048));
    const slatInst = new THREE.InstancedMesh(slatGeo, carvedOakMat, slatCnt);
    for (let i = 0; i < slatCnt; i++) {
      const px = x0 + 0.16 + ((len - 0.32) * i) / Math.max(1, slatCnt - 1);
      dummy.position.set(px, y + 0.40, z + 0.08);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      slatInst.setMatrixAt(i, dummy.matrix);
    }
    slatInst.instanceMatrix.needsUpdate = true;
    bg.add(slatInst);
    balconyGroup.add(bg);
    return bg;
  }

  buildOrientalUpperGallery({ x0: -15.85, x1: -9.45, y: 4.58, z: -5.28 });
  buildOrientalUpperGallery({ x0: -8.95, x1: -3.82, y: 4.58, z: -5.28 });
  buildOrientalUpperGallery({ x0: 3.82, x1: 8.28, y: 4.58, z: -5.28 });
  buildOrientalUpperGallery({ x0: 8.78, x1: 15.85, y: 4.58, z: -5.28 });

  // 主堂后廊左右开间「霁馆三联靛青茶寮暖帘（Noren）」：紧贴二层檐枋下缘物理挂实，短幅仅下垂 0.76m 保留 3.0m 完整观梅大景，中幅 1:1 嵌霜月仙鹤茶烟家纹！
  const norenSideTex = makeCanvasTex(256, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#13214f');
    bg.addColorStop(0.52, '#182b66');
    bg.addColorStop(1, '#101d46');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // 淡雅靛青织锦青海波暗纹
    g.strokeStyle = 'rgba(196, 218, 250, 0.14)';
    g.lineWidth = 1.4;
    for (let row = 0; row < 8; row++) {
      const cy = row * 36 + 18;
      const ox = (row % 2) * 24;
      for (let col = -1; col <= 6; col++) {
        const cx = col * 48 + ox;
        for (let r = 10; r <= 22; r += 6) {
          g.beginPath();
          g.arc(cx, cy, r, Math.PI, 0);
          g.stroke();
        }
      }
    }
    // 粗麻织布经纬肌理
    g.fillStyle = 'rgba(232, 242, 255, 0.045)';
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1, h);

    // 顶挂耳（3 处）下方柔和纵向垂皱暗影与褶脊微光（去硬纸板感！）
    const topShade = g.createLinearGradient(0, 0, 0, 42);
    topShade.addColorStop(0, 'rgba(6, 12, 30, 0.34)');
    topShade.addColorStop(1, 'rgba(6, 12, 30, 0.0)');
    g.fillStyle = topShade;
    g.fillRect(0, 0, w, 42);
    [36, 128, 220].forEach((lx) => {
      const foldSh = g.createRadialGradient(lx, 12, 4, lx, 86, 44);
      foldSh.addColorStop(0, 'rgba(7, 13, 32, 0.28)');
      foldSh.addColorStop(0.55, 'rgba(7, 13, 32, 0.10)');
      foldSh.addColorStop(1, 'rgba(7, 13, 32, 0.0)');
      g.fillStyle = foldSh;
      g.fillRect(lx - 44, 0, 88, 175);
    });
    [82, 174].forEach((hx) => {
      const foldHi = g.createLinearGradient(hx - 24, 0, hx + 24, 0);
      foldHi.addColorStop(0, 'rgba(180, 208, 246, 0.0)');
      foldHi.addColorStop(0.5, 'rgba(180, 208, 246, 0.11)');
      foldHi.addColorStop(1, 'rgba(180, 208, 246, 0.0)');
      g.fillStyle = foldHi;
      g.fillRect(hx - 24, 24, 48, h - 42);
    });

    // 仅底缘饰双道清雅细横金线与柔淡波纹暗纹（彻底去除四边闭合硬矩形金框！）
    g.strokeStyle = 'rgba(218, 196, 136, 0.24)';
    g.lineWidth = 1.2;
    for (let col = -1; col <= 7; col++) {
      const cx = col * 36 + 18;
      g.beginPath();
      g.arc(cx, h - 28, 14, Math.PI, 0);
      g.stroke();
    }
    g.fillStyle = 'rgba(222, 192, 118, 0.72)';
    g.fillRect(0, h - 22, w, 2.5);
    g.fillStyle = 'rgba(222, 192, 118, 0.42)';
    g.fillRect(0, h - 14, w, 1.4);
  });
  const norenSideMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: norenSideTex,
    color: 0xffffff,
    emissive: new THREE.Color(0x162854),
    emissiveIntensity: 0.15,
    roughness: 0.88,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const norenCrestMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: jikanCrestTex || norenSideTex,
    ...(jikanCrestNormal ? { normalMap: jikanCrestNormal, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
    ...(jikanCrestRough ? { roughnessMap: jikanCrestRough } : {}),
    color: 0xffffff,
    emissive: new THREE.Color(0xf6ecd8),
    emissiveMap: jikanCrestTex || norenSideTex,
    emissiveIntensity: 0.22,
    roughness: 0.82,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const norenLoopMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x182a5e,
    roughness: 0.88,
    metalness: 0.02,
  }));

  function createNorenFlapGeo(w, h, foldAmp = 0.032) {
    const geo = new THREE.PlaneGeometry(w, h, 16, 14);
    geo.translate(0, -h * 0.5, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const u = vx / w + 0.5;
      const down = Math.min(1, Math.max(0, -vy / h));
      const drapeEnv = Math.pow(down, 1.15);
      // 顺应顶部 3 枚挂耳垂坠的中下段柔顺波浪垂褶（振幅 0.028–0.034m）+ 微风轻鼓
      const primaryFold = Math.sin((u - 0.14) * Math.PI * 2.8) * (foldAmp * 0.78) * drapeEnv;
      const secondaryFold = Math.cos(u * Math.PI * 5.0 + down * 1.4) * (foldAmp * 0.22) * drapeEnv;
      const breezeBelly = Math.sin(down * Math.PI * 0.88) * 0.011;
      pos.setZ(i, primaryFold + secondaryFold + breezeBelly);
      // 下摆柔和波浪微起伏（顶边稳贴木杆与挂耳）
      const hemWaveY = (Math.sin(u * Math.PI * 3.0) * 0.011 + Math.cos(u * Math.PI * 5.0) * 0.004) * Math.pow(down, 1.8);
      pos.setY(i, vy + hemWaveY);
    }
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const norenCenterGeo = createNorenFlapGeo(0.76, 0.76, 0.028);
  const norenSideGeo = createNorenFlapGeo(0.74, 0.76, 0.033);
  const norenLoopGeo = tracker.geo(new THREE.BoxGeometry(0.032, 0.075, 0.052));
  const norenRodGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 2.66, 10));
  norenRodGeo.rotateZ(Math.PI * 0.5);
  const norenCapGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.055, 10));
  norenCapGeo.rotateZ(Math.PI * 0.5);
  const norenBracketGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.14, 0.12));

  function buildTeahouseNorenSet(cx, rodY, rodZ, phaseBase) {
    const ng = new THREE.Group();
    ng.position.set(cx, rodY, rodZ);
    // 胡桃木横杆 + 双黄铜端帽 + 锚定二层檐枋底缘的木托架（零悬浮）
    const rod = new THREE.Mesh(norenRodGeo, carvedOakMat);
    const capL = new THREE.Mesh(norenCapGeo, brassMat);
    capL.position.x = -1.34;
    const capR = new THREE.Mesh(norenCapGeo, brassMat);
    capR.position.x = 1.34;
    ng.add(rod, capL, capR);
    [-1.24, 1.24].forEach((bx) => {
      const br = new THREE.Mesh(norenBracketGeo, darkCedarMat);
      br.position.set(bx, 0.07, -0.05);
      ng.add(br);
    });
    // 三幅分片暖帘（左右靛青暗纹 + 中幅 1:1 霁馆霜月仙鹤家纹，各带 3 枚挂耳）
    [
      { x: -0.80, geo: norenSideGeo, mat: norenSideMat, w: 0.74, ph: phaseBase },
      { x: 0.0, geo: norenCenterGeo, mat: norenCrestMat, w: 0.76, ph: phaseBase + 0.65 },
      { x: 0.80, geo: norenSideGeo, mat: norenSideMat, w: 0.74, ph: phaseBase + 1.30 },
    ].forEach((spec) => {
      const pivot = new THREE.Group();
      pivot.position.set(spec.x, -0.015, 0);
      const cloth = new THREE.Mesh(spec.geo, spec.mat);
      cloth.position.y = -0.028;
      cloth.castShadow = true;
      pivot.add(cloth);
      [-0.36, 0, 0.36].forEach((rf) => {
        const loop = new THREE.Mesh(norenLoopGeo, norenLoopMat);
        loop.position.set(rf * spec.w, 0.004, 0);
        pivot.add(loop);
      });
      ng.add(pivot);
      norenFlaps.push({ pivot, phase: spec.ph });
    });
    balconyGroup.add(ng);
  }
  buildTeahouseNorenSet(-6.38, 4.50, -5.06, 0.4);
  buildTeahouseNorenSet(6.05, 4.50, -5.06, 2.1);

  // 后廊临雪缘侧低矮横栏（沉稳深胡桃木主体 + 暗朱旧漆细饰横枋 + 疏朗平直望柱与暗铜帽，彻底告别鲜红糖葫芦塑料栏杆！）
  const railPostGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.78, 0.11));
  const railCapGeo = tracker.geo(new THREE.BoxGeometry(0.135, 0.045, 0.135));
  const railSlatGeo = tracker.geo(new THREE.BoxGeometry(0.038, 0.44, 0.038));
  [[-12.35, -9.45], [-8.95, -3.85], [3.85, 8.25]].forEach(([x0, x1]) => {
    const len = x1 - x0;
    const cx = (x0 + x1) * 0.5;
    // 上下三道沉稳水平横栏（深胡桃木扶手 + 暗朱旧漆细饰腰枋 + 深木底枋）
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.12, 0.075, 0.12)), darkCedarMat);
    topBar.position.set(cx, 0.74, -5.42);
    const midAccentBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.042, 0.075)), agedVermilionMat);
    midAccentBar.position.set(cx, 0.48, -5.42);
    const lowBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.06, 0.09)), agedBeamMat);
    lowBar.position.set(cx, 0.20, -5.42);
    balconyGroup.add(topBar, midAccentBar, lowBar);

    // 两端及中点稳重方望柱 + 暗铜柱顶帽
    const posts = len > 4.0 ? [x0 + 0.06, cx, x1 - 0.06] : [x0 + 0.06, x1 - 0.06];
    posts.forEach((px) => {
      const p = new THREE.Mesh(railPostGeo, agedBeamMat);
      p.position.set(px, 0.39, -5.42);
      const cap = new THREE.Mesh(railCapGeo, brassMat);
      cap.position.set(px, 0.80, -5.42);
      balconyGroup.add(p, cap);
    });

    // 疏朗平直细方木短棂（非葫芦形）
    const cnt = Math.max(4, Math.floor(len / 0.42));
    const inst = new THREE.InstancedMesh(railSlatGeo, darkCedarMat, cnt);
    for (let i = 0; i < cnt; i++) {
      const px = x0 + 0.28 + ((len - 0.56) * i) / Math.max(1, cnt - 1);
      dummy.position.set(px, 0.46, -5.42);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    balconyGroup.add(inst);
  });

  // ---------------------------------------------------------------------------
  // 1.3c 东方木构雪瓷漆喰山墙（去欧式斜叉半木撑杆，保留优雅双坡青瓦与悬鱼博风板）
  // ---------------------------------------------------------------------------
  function buildOrientalTimberGable({ x, y, z, width, height, depth = 1.55, rotY = 0, withAtticWindow = true }) {
    const gg = new THREE.Group();
    gg.position.set(x, y, z);
    gg.rotation.y = rotY;

    const hw = width * 0.5;
    const triShape = new THREE.Shape();
    triShape.moveTo(-hw, 0);
    triShape.lineTo(hw, 0);
    triShape.lineTo(0, height);
    triShape.closePath();
    const triGeo = tracker.geo(new THREE.ExtrudeGeometry(triShape, { depth: 0.26, bevelEnabled: false }));
    triGeo.translate(0, 0, -0.13);
    const triMesh = new THREE.Mesh(triGeo, plasterWallMat);
    gg.add(triMesh);

    // 简洁东方承重横梁与竖向脊柱（彻底去除欧式斜叉木撑！）
    const baseBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.42, 0.20, 0.34)), agedBeamMat);
    baseBeam.position.set(0, 0.06, 0.04);
    const king = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, height - 0.1, 0.30)), darkCedarMat);
    king.position.set(0, height * 0.5, 0.04);
    gg.add(baseBeam, king);

    // 双坡青瓦屋面 + 博风板 + 屋檐积雪
    const slopeLen = Math.hypot(hw + 0.54, height + 0.20);
    const slopeAng = Math.atan2(height, hw);
    [-1, 1].forEach((side) => {
      const slope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen, 0.16, depth)), roofSlopeMats);
      slope.position.set(side * (hw * 0.5 + 0.16), height * 0.5 + 0.1, 0.15);
      slope.rotation.z = -side * slopeAng;
      const barge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen + 0.10, 0.20, 0.09)), darkCedarMat);
      barge.position.set(side * (hw * 0.5 + 0.16), height * 0.5 + 0.02, depth * 0.5 + 0.16);
      barge.rotation.z = -side * slopeAng;
      const snowSl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen * 0.94, 0.10, depth * 0.86)), snowGroundMat);
      snowSl.position.set(side * (hw * 0.5 + 0.15), height * 0.5 + 0.21, 0.15);
      snowSl.rotation.z = -side * slopeAng;
      gg.add(slope, barge, snowSl);
    });

    // 悬鱼木饰（东方传统山墙尖顶装饰）
    const gegyo = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.48, 4)), darkCedarMat);
    gegyo.rotation.z = Math.PI;
    gegyo.scale.set(1.0, 1.0, 0.32);
    gegyo.position.set(0, height - 0.16, depth * 0.5 + 0.14);
    const gegyoGold = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 8, 8)), brassMat);
    gegyoGold.position.set(0, height - 0.12, depth * 0.5 + 0.18);
    gg.add(gegyo, gegyoGold);

    // 素雅和纸格栅气窗（pane 前移至 z=0.24 > frame 前面 0.23，格栅前移至 z=0.255，透亮和纸真实露面！）
    if (withAtticWindow) {
      const awW = Math.min(1.02, width * 0.24);
      const awH = Math.min(0.76, height * 0.36);
      const awY = height * 0.32;
      const frame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(awW + 0.16, awH + 0.16, 0.22)), darkCedarMat);
      frame.position.set(0, awY, 0.12);
      const glowMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xfff6e0,
        emissive: new THREE.Color(0xffc26e),
        emissiveIntensity: 0.90,
        roughness: 0.46,
      }));
      recessedWinGlowMats.push(glowMat);
      const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(awW - 0.02, awH - 0.02)), glowMat);
      pane.position.set(0, awY, 0.24);
      for (let gx = -1; gx <= 1; gx++) {
        const mV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, awH, 0.032)), darkCedarMat);
        mV.position.set(gx * awW * 0.26, awY, 0.255);
        gg.add(mV);
      }
      const mH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(awW, 0.036, 0.032)), darkCedarMat);
      mH.position.set(0, awY, 0.255);
      // 四周凸起木窗框压边，让发光和纸气窗立体通透
      [-1, 1].forEach((s) => {
        const rimV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, awH + 0.14, 0.036)), agedBeamMat);
        rimV.position.set(s * (awW * 0.5 + 0.03), awY, 0.252);
        const rimH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(awW + 0.14, 0.065, 0.036)), agedBeamMat);
        rimH.position.set(0, awY + s * (awH * 0.5 + 0.03), 0.252);
        gg.add(rimV, rimH);
      });
      gg.add(frame, pane, mH);
    }

    roofGroup.add(gg);
    return gg;
  }

  buildOrientalTimberGable({ x: 0, y: 5.58, z: -5.26, width: 7.4, height: 2.25, depth: 1.50, rotY: 0, withAtticWindow: true });
  buildOrientalTimberGable({ x: -10.9, y: 5.56, z: -5.28, width: 4.5, height: 1.65, depth: 1.32, rotY: 0, withAtticWindow: true });
  buildOrientalTimberGable({ x: 10.6, y: 5.56, z: -5.28, width: 4.5, height: 1.65, depth: 1.32, rotY: 0, withAtticWindow: true });
  buildOrientalTimberGable({ x: -16.45, y: 5.52, z: -0.7, width: 9.8, height: 2.85, depth: 0.72, rotY: Math.PI * 0.5, withAtticWindow: true });
  buildOrientalTimberGable({ x: 16.45, y: 5.52, z: -0.7, width: 9.8, height: 2.85, depth: 0.72, rotY: -Math.PI * 0.5, withAtticWindow: true });

  // 1.4 左右包裹墙面、细密暖光障子格栅门与 4 个出口建筑门廊
  const shojiTex = makeCanvasTex(256, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#fff3cf');
    grad.addColorStop(0.55, '#f6c878');
    grad.addColorStop(1, '#d99848');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // 宣纸微纤维质感
    for (let i = 0; i < 420; i++) {
      g.fillStyle = 'rgba(255,250,235,0.14)';
      g.fillRect(rand() * w, rand() * h, 14, 1.4);
    }
    // 纵横木格栅
    g.fillStyle = '#3b2618';
    for (let x = 0; x <= w; x += 32) g.fillRect(x - 2, 0, 4, h);
    for (let y = 0; y <= h; y += 32) g.fillRect(0, y - 2, w, 4);
    g.lineWidth = 10;
    g.strokeStyle = '#2d1c12';
    g.strokeRect(5, 5, w - 10, h - 10);
  });

  const shojiWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shojiTex,
    emissiveMap: shojiTex,
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 0.72,
    roughness: 0.65,
  }));

  // 遵循全域零门匾/招牌规范：已移除茶亭门头招牌、悬吊双面招牌与各出口门牌（保留全部白鹤梅花家纹 crest_jikan_teahouse、门帘、挂旗与雪庭风铃灯笼）

  // ---------------------------------------------------------------------------
  // 真 3D 凹进百叶花窗构建器（深凹窗框 + 菱格铅条暖光玻璃 + 真 3D 斜板百叶木窗扇 + 窗下木雕花槽）
  // ---------------------------------------------------------------------------
  const leadedWindowTex = makeCanvasTex(256, 256, (g, w, h) => {
    const grad = g.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.5, w * 0.68);
    grad.addColorStop(0, '#fff7dc');
    grad.addColorStop(0.52, '#f9cc7c');
    grad.addColorStop(1, '#c87e34');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // 铅条菱形花窗网格
    g.strokeStyle = 'rgba(42,28,20,0.68)';
    g.lineWidth = 3;
    const step = 32;
    for (let k = -h; k < w + h; k += step) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k + h, h);
      g.stroke();
      g.beginPath();
      g.moveTo(k, h);
      g.lineTo(k + h, 0);
      g.stroke();
    }
    // 四角雪晶淡蓝点缀
    g.fillStyle = 'rgba(186,230,253,0.34)';
    [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]].forEach(([cx, cy]) => {
      g.beginPath();
      g.arc(cx, cy, 14, 0, Math.PI * 2);
      g.fill();
    });
  });

  const recessedGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: leadedWindowTex || shojiTex,
    emissiveMap: leadedWindowTex || shojiTex,
    emissive: new THREE.Color(0xffb858),
    emissiveIntensity: 0.88,
    roughness: 0.28,
    metalness: 0.1,
  }));
  recessedWinGlowMats.push(recessedGlassMat);

  // 东方雪见障子木格栅深凹窗构建器（深胡桃木厚框 + 细密纵横木格栅 + 透润和纸暖光 + 窗台薄雪，零欧式绿百叶与红果花槽！）
  function buildRecessedLouverWindow({
    x,
    y,
    z,
    rotY = 0,
    width = 1.72,
    height = 2.05,
    depth = 0.24,
  }) {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    const hw = width * 0.5;
    const hh = height * 0.5;
    const frameT = 0.10;

    // 1. 深凹东方木构窗套与檐口薄雪
    const jambGeo = tracker.geo(new THREE.BoxGeometry(frameT, height + frameT * 2, depth));
    [-1, 1].forEach((s) => {
      const jb = new THREE.Mesh(jambGeo, darkCedarMat);
      jb.position.set(s * (hw + frameT * 0.5), 0, depth * 0.32);
      wg.add(jb);
    });
    const headTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.38, 0.14, depth + 0.16)), agedBeamMat);
    headTrim.position.set(0, hh + 0.09, depth * 0.44);
    const headCapSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.34, 0.055, depth * 0.78)), snowGroundMat);
    headCapSnow.position.set(0, hh + 0.18, depth * 0.44);
    const sillBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.32, 0.10, depth + 0.16)), darkCedarMat);
    sillBoard.position.set(0, -hh - 0.07, depth * 0.42);
    wg.add(headTrim, headCapSnow, sillBoard);

    // 2. 透润和纸障子暖光面（温和优雅，不刺眼）
    const shojiPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, height)), shojiWarmMat);
    shojiPane.position.set(0, 0, -0.01);
    wg.add(shojiPane);

    // 3. 精致 3D 东方纵横细木格栅（Kumiko / Shoji lattice + 组子菱纹亮格 + 雕花窗台托架）
    const vCols = 5;
    for (let c = 1; c < vCols; c++) {
      const lx = -hw + (c / vCols) * width;
      const isCenter = c === Math.floor(vCols / 2);
      const bar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(isCenter ? 0.046 : 0.022, height, 0.042)),
        darkCedarMat
      );
      bar.position.set(lx, 0, 0.025);
      wg.add(bar);
    }
    const hRows = 6;
    for (let r = 1; r < hRows; r++) {
      const ly = -hh + (r / hRows) * height;
      const isTransom = r === hRows - 1;
      const bar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(width, isTransom ? 0.040 : 0.022, 0.042)),
        darkCedarMat
      );
      bar.position.set(0, ly, 0.025);
      wg.add(bar);
    }
    // 顶部亮格组子菱形雕花（Kumiko 麻叶菱纹）与左右中格角饰
    const topBandY = -hh + ((hRows - 0.5) / hRows) * height;
    const cellW = width / vCols;
    const cellH = height / hRows;
    const diagLen = Math.hypot(cellW * 0.48, cellH * 0.48);
    const diagAng = Math.atan2(cellH, cellW);
    const kumikoDiagGeo = tracker.geo(new THREE.BoxGeometry(diagLen, 0.014, 0.028));
    for (let c = 0; c < vCols; c++) {
      const cx = -hw + (c + 0.5) * cellW;
      [-1, 1].forEach((sgn) => {
        const dBar = new THREE.Mesh(kumikoDiagGeo, carvedOakMat);
        dBar.position.set(cx, topBandY, 0.026);
        dBar.rotation.z = sgn * diagAng;
        wg.add(dBar);
      });
    }
    // 窗下素雅桧木裙板（带凹凸嵌框与黄铜角钉）及窗台下双雕花托架
    const waistH = height * 0.22;
    const waistBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.04, waistH, 0.048)), hinokiPanelMat);
    waistBoard.position.set(0, -hh + waistH * 0.5, 0.032);
    const waistInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.22, waistH - 0.12, 0.020)), warmWoodMat);
    waistInset.position.set(0, -hh + waistH * 0.5, 0.052);
    wg.add(waistBoard, waistInset);
    [-hw * 0.68, hw * 0.68].forEach((bx) => {
      const sillBr = new THREE.Mesh(carvedCorbelGeo, darkCedarMat);
      sillBr.scale.set(0.55, 0.52, 0.52);
      sillBr.position.set(bx, -hh - 0.14, depth * 0.42);
      sillBr.rotation.y = -Math.PI * 0.5;
      wg.add(sillBr);
    });

    root.add(wg);
    return wg;
  }

  // 构造带暖黄灯笼门廊、石板瓦小山墙顶与精致雕花木门扇的出口门廊（防过曝限幅）
  const porchLanternGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff4d4,
    emissive: new THREE.Color(0xffb244),
    emissiveIntensity: 1.15,
    roughness: 0.34,
  }));
  recessedWinGlowMats.push(porchLanternGlassMat);

  function buildCourtyardDoorway({ x, z, rotY, title, sub, accentHex, style = 'gate' }) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    // 门框切角石柱础 + 双木柱 + 弧形木雀替 + 雕花过梁（严格控宽 2.26m，使东西双门檐间留出清晰呼吸缝零互穿！）
    [-1.02, 1.02].forEach((px) => {
      const pBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.24, 0.32)), stonePlinthMat);
      pBase.position.set(px, 0.12, 0);
      const p = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 3.12, 0.24)), darkCedarMat);
      p.position.set(px, 1.66, 0);
      const br = new THREE.Mesh(kneeBraceGeo, carvedOakMat);
      br.position.set(px + (px < 0 ? 0.1 : -0.1), 3.08, 0.04);
      br.scale.set(0.48, 0.48, 0.78);
      if (px > 0) br.rotation.y = Math.PI;
      g.add(pBase, p, br);
    });
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.30, 0.24, 0.36)), agedBeamMat);
    lintel.position.set(0, 3.20, 0);
    const ridgeCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.14, 1.24)), darkCedarMat);
    ridgeCap.position.set(0, 3.92, 0.22);
    g.add(lintel, ridgeCap);

    // 门廊小双坡石板瓦雨棚（单坡宽 1.26m -> 总投影宽 2.28m，相邻门距 2.50m 零穿模！）
    [-1, 1].forEach((side) => {
      const slope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.12, 1.24)), roofSlateMat);
      slope.position.set(side * 0.55, 3.66, 0.22);
      slope.rotation.z = -side * 0.38;
      const snowSl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.075, 1.08)), snowGroundMat);
      snowSl.position.set(side * 0.55, 3.75, 0.22);
      snowSl.rotation.z = -side * 0.38;
      g.add(slope, snowSl);
    });
    for (let r = -2; r <= 2; r++) {
      const tail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.095, 1.32)), carvedOakMat);
      tail.position.set(r * 0.46, 3.38, 0.22);
      g.add(tail);
    }

    // 门后透出柔和引路光幕
    const glowMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    }));
    const backdrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.78, 2.95)), glowMat);
    backdrop.position.set(0, 1.48, -0.18);
    g.add(backdrop);

    // 半掩双扇凹凸镶板木门（带格栅亮窗、锻铁包角与黄铜门环）
    const leafMat = style === 'wicket' ? warmWoodMat : darkCedarMat;
    [-1, 1].forEach((s) => {
      const leafGrp = new THREE.Group();
      leafGrp.position.set(s * 0.9, 1.44, 0.02);
      leafGrp.rotation.y = s * 0.58;
      const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 2.86, 0.085)), leafMat);
      leaf.position.set(-s * 0.38, 0, 0);
      const insetTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.92, 0.10)), carvedOakMat);
      insetTop.position.set(-s * 0.38, 0.62, 0);
      const insetBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.86, 0.10)), carvedOakMat);
      insetBot.position.set(-s * 0.38, -0.68, 0);
      const ironBandT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.052, 0.105)), ironMat);
      ironBandT.position.set(-s * 0.34, 1.12, 0);
      const ironBandB = ironBandT.clone();
      ironBandB.position.y = -1.12;
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.013, 6, 12)), brassMat);
      ring.position.set(-s * 0.62, 0.02, 0.062);
      leafGrp.add(leaf, insetTop, insetBot, ironBandT, ironBandB, ring);
      g.add(leafGrp);
    });

    // 门槛与台阶
    if (style === 'steps') {
      for (let i = 0; i < 3; i++) {
        const st = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.12, 0.38)), warmWoodMat);
        st.position.set(0, 0.06 + i * 0.06, -0.12 + i * 0.28);
        g.add(st);
      }
    } else {
      const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.15, 0.58)), stonePlinthMat);
      sill.position.set(0, 0.075, 0.14);
      g.add(sill);
    }

    // 门廊两侧锻铁卷花灯架 + 3D 六角暖黄宫灯（紧贴门柱 ±0.96，确保双门内侧宫灯留足 25cm+ 净距零互碰！）
    [-1, 1].forEach((side, lIdx) => {
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.045, 0.44)), ironMat);
      arm.position.set(side * 0.96, 2.86, 0.26);
      const scroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.10, 0.015, 6, 12, Math.PI * 1.3)), ironMat);
      scroll.position.set(side * 0.96, 2.74, 0.22);
      scroll.rotation.y = Math.PI * 0.5;
      g.add(arm, scroll);

      const lPivot = new THREE.Group();
      lPivot.position.set(side * 0.96, 2.82, 0.44);
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 6)), ironMat);
      chain.position.y = -0.08;
      const roofCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.165, 0.14, 6)), ironMat);
      roofCap.position.y = -0.24;
      const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.10, 0.32, 6)), porchLanternGlassMat);
      body.position.y = -0.45;
      const botCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.065, 0.065, 6)), ironMat);
      botCap.position.y = -0.64;
      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex?.glowDisc?.() || null,
        color: 0xffc668,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = -0.46;
      halo.scale.set(0.72, 0.72, 1);
      lPivot.add(chain, roofCap, body, botCap, halo);
      g.add(lPivot);
      porchLanterns.push({ pivot: lPivot, haloMat, phase: x * 0.31 + z * 0.47 + lIdx * 1.9 });
    });

    root.add(g);
    return g;
  }

  // 左右侧墙封堵（留门洞且外部再包覆外墙防穿帮，侧窗全面升级为真 3D 凹进百叶花窗！）
  [-16.55, 16.55].forEach((wx) => {
    const signX = wx < 0 ? 1 : -1;
    // 上半泥灰木构墙体
    const upperWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 3.2, 10.6)), plasterWallMat);
    upperWall.position.set(wx, 4.9, -0.6);
    root.add(upperWall);

    // 两侧夹道中柱段墙体 + 石砌护墙裙脚
    const midWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.3, 3.3, 1.2)), plasterWallMat);
    midWall.position.set(wx, 1.65, -0.25);
    const dadoWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.92, 2.85)), stonePlinthMat);
    dadoWall.position.set(wx, 0.46, -3.95);
    const backPierWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 4.2, 2.85)), plasterWallMat);
    backPierWall.position.set(wx, 2.6, -3.95);
    root.add(midWall, dadoWall, backPierWall);

    // 侧壁后段真 3D 凹进百叶花窗（替代平面 sideShoji！）
    buildRecessedLouverWindow({
      x: wx + signX * 0.14,
      y: 2.38,
      z: -3.95,
      rotY: signX * Math.PI * 0.5,
      width: 1.85,
      height: 2.05,
      depth: 0.26,
      openAngle: 0.34,
      withFlowerBox: true,
    });

    // 门外再封一层深蓝夜雪背景壁（确保斜视门洞永不漏黑）
    const outerBoxWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, 11.5, 22)), plainPlasterMat);
    outerBoxWall.position.set(wx - signX * 5.8, 5.2, -3.5);
    root.add(outerBoxWall);
  });

  // 4 个出口精准呼应暖黄灯笼建筑门廊
  buildCourtyardDoorway({ x: -16.2, z: 0.9, rotY: Math.PI * 0.5, title: '澄岚水街', sub: '前院木廊门', accentHex: 0xf59e0b, style: 'gate' });
  buildCourtyardDoorway({ x: -16.2, z: -1.6, rotY: Math.PI * 0.5, title: '冒险者公会', sub: '侧廊石径门', accentHex: 0xfbbf24, style: 'gate' });
  buildCourtyardDoorway({ x: 16.2, z: -1.4, rotY: -Math.PI * 0.5, title: '澄岚北林', sub: '东侧后门木阶', accentHex: 0x34d399, style: 'steps' });
  buildCourtyardDoorway({ x: 16.2, z: 1.5, rotY: -Math.PI * 0.5, title: '萤尾羊山丘', sub: '后坡梅林小门', accentHex: 0xa7f3d0, style: 'wicket' });

  // 1.5 景深后方「暮雪映梅后院景观幕墙」（完全封闭的雪院盒子 + GLSL 动态暮空寒月背板）
  const gardenGroup = new THREE.Group();
  root.add(gardenGroup);

  // 平缓连续雪坡起伏高度采样器（供雪地网格、4 棵古梅连续谐波板根贴地与庭院灌木共用，确保零悬空！）
  function sampleSnowFieldLocalY(wx, wz) {
    const sz = wz - (-12.3);
    // 温和连续的宽波冬雪坡起伏（墙脚与檐侧略厚、中庭步径柔缓微凹）
    const wallBank = Math.exp(-Math.pow((wz - (-13.6)) / 1.45, 2)) * 0.24;
    const eaveBank = Math.exp(-Math.pow((wz - (-5.95)) / 1.15, 2)) * 0.14;
    const roll = Math.sin(wx * 0.22 + 0.5) * 0.10 + Math.cos(sz * 0.45 + wx * 0.12) * 0.08 + Math.sin(wx * 0.48 - sz * 0.35) * 0.04;
    // 后院水洼 (-2.40, -7.25) 周边自然下凹避让，严禁雪面穿出水面
    const pdx = (wx - (-2.40)) / 2.25;
    const pdz = (wz - (-7.25)) / 1.35;
    const puddleDip = Math.exp(-(pdx * pdx + pdz * pdz) * 1.6);
    return (wallBank + eaveBank + roll) * (1.0 - 0.85 * puddleDip) - 0.05 * puddleDip;
  }
  function sampleSnowFieldWorldY(wx, wz) {
    return -0.28 + sampleSnowFieldLocalY(wx, wz);
  }
  root.userData.sampleSnowY = sampleSnowFieldWorldY;

  // 平缓连续雪坡起伏的雪地庭院地面（64x24 高细分自然起伏雪坡，环绕水洼柔缓下凹，彻底取代圆鼓大白馒头雪团！）
  const snowFieldGeo = tracker.geo(new THREE.PlaneGeometry(78, 13.8, 64, 24));
  snowFieldGeo.rotateX(-Math.PI * 0.5);
  const sfPos = snowFieldGeo.attributes.position;
  for (let i = 0; i < sfPos.count; i++) {
    const sx = sfPos.getX(i);
    const sz = sfPos.getZ(i); // 世界 z = -12.3 + sz
    const wz = -12.3 + sz;
    sfPos.setY(i, sampleSnowFieldLocalY(sx, wz));
  }
  snowFieldGeo.computeVertexNormals();
  const snowField = new THREE.Mesh(snowFieldGeo, courtyardSnowSandMat);
  snowField.position.set(0, -0.28, -12.3);
  snowField.receiveShadow = true;
  gardenGroup.add(snowField);

  // 半开放低矮青瓦压顶灰泥石基花格雪墙（总高仅 1.38m，从 y=-0.28 到压顶瓦 y=1.10，彻底告别纯米黄高泡沫板，全面释放雪山暮空远景！）
  const gardenWallGroup = new THREE.Group();
  gardenWallGroup.position.set(0, -0.28, -14.1);
  gardenGroup.add(gardenWallGroup);

  // 真实抹灰与石基纹理（底层青灰石基 + 墙脚微湿雪痕 + 手抹雪瓷灰泥，绝不平涂死板！）
  const wallPlasterDetailedTex = makeCanvasTex(512, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#eef1f5');
    bg.addColorStop(0.58, '#e3e4e0');
    bg.addColorStop(0.84, '#cdd1d6');
    bg.addColorStop(1.0, '#aeb6c0');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      g.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(110,118,128,0.10)';
      g.lineWidth = 6 + rand() * 10;
      g.beginPath();
      g.arc(rand() * w, rand() * h, 18 + rand() * 44, 0, 1.6);
      g.stroke();
    }
    for (let i = 0; i < 550; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(92,98,108,0.08)';
      g.fillRect(rand() * w, rand() * h, 2.5, 2.5);
    }
  }, { repeat: true, rx: 14, ry: 1 });
  const gardenWallPlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: wallPlasterDetailedTex,
    roughness: 0.90,
    metalness: 0.01,
    ...pbrMatChannels(pbrPlaster, 14, 1, 0.45, 0.45),
  }));

  // 1. 贯通底层青灰乱石基座（高 0.46m）
  const wallStoneBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.46, 0.48)), chimneyStoneMat);
  wallStoneBase.position.y = 0.23;
  wallStoneBase.receiveShadow = true;
  const wallStoneSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58.2, 0.08, 0.54)), stonePlinthMat);
  wallStoneSill.position.y = 0.48;
  gardenWallGroup.add(wallStoneBase, wallStoneSill);

  // 2. 中段灰泥矮墙分段 + 3 处对称半开放木花格雪景漏窗（中央 [-2.2, 2.2] 与左右 [-8.6, -4.8] / [4.8, 8.6] 镂空透景！）
  const wallSolidSegs = [
    [-29.0, -8.6],
    [-4.8, -2.2],
    [2.2, 4.8],
    [8.6, 29.0],
  ];
  wallSolidSegs.forEach(([x0, x1]) => {
    const segW = x1 - x0;
    const segMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, 0.72, 0.36)), gardenWallPlasterMat);
    segMesh.position.set((x0 + x1) * 0.5, 0.86, 0);
    segMesh.receiveShadow = true;
    gardenWallGroup.add(segMesh);
  });

  // 3 处半开放东方直棂花格漏窗（透出后方雪山暮色与微光）
  [[-8.6, -4.8], [-2.2, 2.2], [4.8, 8.6]].forEach(([x0, x1]) => {
    const w = x1 - x0;
    const cx = (x0 + x1) * 0.5;
    const frameBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.07, 0.32)), darkCedarMat);
    frameBot.position.set(cx, 0.54, 0);
    const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.07, 0.32)), darkCedarMat);
    frameTop.position.set(cx, 1.18, 0);
    const midCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.04, 0.06)), darkCedarMat);
    midCross.position.set(cx, 0.86, 0);
    gardenWallGroup.add(frameBot, frameTop, midCross);
    const bars = Math.max(5, Math.floor(w / 0.34));
    for (let i = 0; i <= bars; i++) {
      const bx = x0 + (i / bars) * w;
      const vbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.62, 0.06)), darkCedarMat);
      vbar.position.set(bx, 0.86, 0);
      gardenWallGroup.add(vbar);
    }
  });

  // 3. 墙体分段石木收分壁柱（每 ~4.4m 一座）
  for (let px = -22.0; px <= 22.0; px += 4.4) {
    const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 1.24, 0.46)), stonePlinthMat);
    pier.position.set(px, 0.62, 0);
    const pierCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.08, 0.56)), roofSlateMat);
    pierCap.position.set(px, 1.28, 0);
    gardenWallGroup.add(pier, pierCap);
  }

  // 4. 双坡青瓦压顶 + 自然波状起伏积雪覆顶（总顶高 y ≈ 1.14m，完全释放远景！）
  [-1, 1].forEach((side) => {
    const tileSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58.6, 0.08, 0.42)), roofSlateMat);
    tileSlope.position.set(0, 1.28, side * 0.16);
    tileSlope.rotation.x = side * 0.28;
    gardenWallGroup.add(tileSlope);
  });
  const wallRidge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.075, 58.6, 8)), roofSlateMat);
  wallRidge.rotation.z = Math.PI * 0.5;
  wallRidge.position.set(0, 1.35, 0);
  gardenWallGroup.add(wallRidge);

  // 沿墙脊连续贴合起伏雪带 + 墙脚缓坡积雪裙（彻底取代 36 颗圆鼓“大白馒头”雪球！）
  const wallRidgeSnowGeo = tracker.geo(new THREE.BoxGeometry(58.4, 0.12, 0.58, 96, 2, 4));
  const wrsPos = wallRidgeSnowGeo.attributes.position;
  for (let i = 0; i < wrsPos.count; i++) {
    const vx = wrsPos.getX(i);
    const vy = wrsPos.getY(i);
    const vz = wrsPos.getZ(i);
    const edgeFade = Math.max(0, 1.0 - Math.pow(Math.abs(vz) / 0.29, 2));
    const driftWave = 0.045 * Math.sin(vx * 0.42 + 0.6) + 0.025 * Math.cos(vx * 0.95 - 0.3);
    if (vy > 0) {
      wrsPos.setY(i, vy * (0.45 + 0.85 * edgeFade) + driftWave * (0.4 + 0.6 * edgeFade));
    } else {
      // 底面顺瓦坡微垂贴合双坡青瓦压顶
      wrsPos.setY(i, vy - Math.abs(vz) * 0.24);
    }
  }
  wallRidgeSnowGeo.computeVertexNormals();
  const wallRidgeSnow = new THREE.Mesh(wallRidgeSnowGeo, snowGroundMat);
  wallRidgeSnow.position.set(0, 1.38, 0.0);
  wallRidgeSnow.receiveShadow = true;

  // 墙脚连续缓坡积雪带（柔和衔接石基与后院雪坡）
  const wallFootDriftGeo = tracker.geo(new THREE.PlaneGeometry(58.0, 1.45, 72, 6));
  wallFootDriftGeo.rotateX(-Math.PI * 0.5);
  const wfdPos = wallFootDriftGeo.attributes.position;
  for (let i = 0; i < wfdPos.count; i++) {
    const vx = wfdPos.getX(i);
    const vz = wfdPos.getZ(i); // [-0.725, +0.725]，-0.725 靠墙、+0.725 没入雪地
    const t = Math.max(0, Math.min(1, (0.725 - vz) / 1.45));
    const wave = 0.78 + 0.22 * Math.sin(vx * 0.34 + 1.1) + 0.12 * Math.cos(vx * 0.78);
    wfdPos.setY(i, Math.pow(t, 1.55) * 0.28 * wave - 0.03 * (1 - t));
  }
  wallFootDriftGeo.computeVertexNormals();
  const wallFootDrift = new THREE.Mesh(wallFootDriftGeo, snowGroundMat);
  wallFootDrift.position.set(0, 0.02, 0.96);
  wallFootDrift.receiveShadow = true;
  gardenWallGroup.add(wallRidgeSnow, wallFootDrift);

  // 远景雪山剪影（在庭院围墙与暮空幕墙之间营造映画纵深）
  const ridgeMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x243456 }));
  const ridgeSpecs = [
    [-22, 4.2, -15.9, 18, 6.2],
    [-8, 5.1, -16.1, 22, 7.6],
    [7, 4.6, -15.8, 20, 6.8],
    [22, 5.4, -16.2, 22, 8.0],
  ];
  ridgeSpecs.forEach(([rx, ry, rz, rw, rh]) => {
    const cone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(rw * 0.55, rh, 4)), ridgeMat);
    cone.position.set(rx, ry, rz);
    cone.rotation.y = Math.PI * 0.25;
    cone.scale.set(1.5, 1, 0.25);
    gardenGroup.add(cone);
  });

  // 全包围暮雪天穹幕墙（自定义 GLSL Shader，响应昼夜与闪电，完全取代被关闭的 skyDome！）
  const skyWallMat = tracker.mat(new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTop: { value: new THREE.Color(0x162246) },
      uMid: { value: new THREE.Color(0x4b426c) },
      uHor: { value: new THREE.Color(0xd99b88) },
      uTime: { value: 0 },
      uNight: { value: 0.35 },
      uFlash: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHor;
      uniform float uTime;
      uniform float uNight;
      uniform float uFlash;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      void main() {
        float h = clamp(vUv.y, 0.0, 1.0);
        vec3 col = mix(uHor, uMid, smoothstep(0.05, 0.42, h));
        col = mix(col, uTop, smoothstep(0.38, 0.92, h));
        // 柔和飘动云霭
        float cloud = sin(vUv.x * 16.0 + uTime * 0.08) * cos(vUv.y * 9.0 - uTime * 0.04);
        col += vec3(0.08, 0.09, 0.14) * max(0.0, cloud) * smoothstep(0.18, 0.65, h);
        // 寒月与冷辉光晕
        vec2 moonPos = vec2(0.62, 0.62);
        vec2 d = (vUv - moonPos) * vec2(2.6, 1.0);
        float mr = length(d);
        float moonHalo = exp(-mr * mr * 36.0) * (0.28 + uNight * 0.55);
        float moonDisc = (1.0 - smoothstep(0.045, 0.055, mr)) * (0.35 + uNight * 0.65);
        col += vec3(0.86, 0.93, 1.0) * (moonHalo + moonDisc * 0.95);
        // 繁星闪烁
        vec2 grid = floor(vUv * vec2(120.0, 52.0));
        float st = hash(grid);
        if (st > 0.985 && h > 0.36) {
          float tw = 0.55 + 0.45 * sin(uTime * 2.4 + st * 90.0);
          col += vec3(0.85, 0.93, 1.0) * tw * (0.22 + uNight * 0.78);
        }
        col += vec3(0.65, 0.78, 0.96) * uFlash * 0.55;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const rearSkyBackdrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(88, 28)), skyWallMat);
  rearSkyBackdrop.position.set(0, 10.5, -17.4);
  const skyCap = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(88, 16)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0x162246, side: THREE.DoubleSide })));
  skyCap.rotation.x = Math.PI * 0.5;
  skyCap.position.set(0, 19.5, -10.5);
  gardenGroup.add(rearSkyBackdrop, skyCap);

  // ---------------------------------------------------------------------------
  // 1.5a 4 棵庭院古梅（一体成形连续谐波板根张口 + barkFlutedCedar 褐红/银霜苔藓树皮 + 方案 A 3×2 弧壳树冠）
  // ---------------------------------------------------------------------------
  // 安全解析 worldTex?.barkFlutedCedar?.() 通道（兼容直接 Texture 或 PBR 套件对象，零污染共享缓存）
  const rawFlutedCedar = (() => {
    try {
      return typeof worldTex?.barkFlutedCedar === 'function' ? worldTex.barkFlutedCedar() : null;
    } catch (_) {
      return null;
    }
  })();
  const rawCedarFallback = (() => {
    try {
      return !rawFlutedCedar && typeof worldTex?.bark === 'function' ? worldTex.bark('cedar') : null;
    } catch (_) {
      return null;
    }
  })();

  // 若运行时尚未注册 barkFlutedCedar，则自绘 512x512 纵向深沟古梅/雪杉树皮 + Sobel 法线（明度清朗古梅褐红 + 银霜苔藓，绝不死黑！）
  const proceduralFlutedPlumBark = (() => {
    if (rawFlutedCedar) return null;
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 512;
    const cv = document.createElement('canvas');
    cv.width = sz;
    cv.height = sz;
    const g = cv.getContext('2d');
    if (!g) return null;

    // 明朗古梅褐红基底（避免暗木乘暗色导致黑炭树皮）
    const baseGrad = g.createLinearGradient(0, 0, sz, 0);
    baseGrad.addColorStop(0.0, '#9a6e5c');
    baseGrad.addColorStop(0.35, '#ae816d');
    baseGrad.addColorStop(0.7, '#946858');
    baseGrad.addColorStop(1.0, '#9a6e5c');
    g.fillStyle = baseGrad;
    g.fillRect(0, 0, sz, sz);

    // 纵向连贯板根沟槽与老梅纤维棱脊
    for (let i = 0; i < 96; i++) {
      const bx = (i / 96) * sz + (rand() - 0.5) * 6;
      const isFurrow = i % 3 === 0;
      g.strokeStyle = isFurrow
        ? `rgba(72, 46, 38, ${0.34 + rand() * 0.22})`
        : `rgba(214, 178, 158, ${0.24 + rand() * 0.20})`;
      g.lineWidth = isFurrow ? (2.2 + rand() * 4.2) : (1.8 + rand() * 3.6);
      g.beginPath();
      g.moveTo(bx, 0);
      g.bezierCurveTo(
        bx + (rand() - 0.5) * 20, sz * 0.33,
        bx + (rand() - 0.5) * 20, sz * 0.67,
        bx, sz
      );
      g.stroke();
    }
    // 古梅特有的横向细皮孔与柔和老皮剥鳞
    for (let i = 0; i < 64; i++) {
      const lx = rand() * sz;
      const ly = rand() * sz;
      const lw = 10 + rand() * 24;
      g.strokeStyle = i % 2 === 0 ? 'rgba(64, 40, 34, 0.32)' : 'rgba(224, 194, 178, 0.22)';
      g.lineWidth = 1.4 + rand() * 1.6;
      g.beginPath();
      g.moveTo(lx, ly);
      g.lineTo(lx + lw, ly + (rand() - 0.5) * 3);
      g.stroke();
    }
    // 柔润清雅青苔斑与银霜微渍（贴合庭院雪地与青石苔坡）
    for (let i = 0; i < 42; i++) {
      const isFrost = i % 2 === 0;
      g.fillStyle = isFrost ? 'rgba(228, 238, 248, 0.16)' : 'rgba(138, 166, 146, 0.18)';
      g.beginPath();
      g.ellipse(rand() * sz, rand() * sz, 7 + rand() * 18, 4 + rand() * 10, rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }

    const diffTex = new THREE.CanvasTexture(cv);
    diffTex.wrapS = THREE.RepeatWrapping;
    diffTex.wrapT = THREE.RepeatWrapping;
    if ('SRGBColorSpace' in THREE) diffTex.colorSpace = THREE.SRGBColorSpace;
    diffTex.anisotropy = 4;
    diffTex.needsUpdate = true;

    const normRaw = typeof worldTex?.createNormalFromCanvas === 'function'
      ? worldTex.createNormalFromCanvas(cv, 2.4, { repeat: true, rx: 1, ry: 1 })
      : null;
    const normTex = normRaw ? cloneTexRepeat(normRaw, 1, 1) : null;
    return { map: tracker.tex(diffTex), normalMap: normTex };
  })();

  const flutedBarkMap = (rawFlutedCedar?.isTexture ? rawFlutedCedar : rawFlutedCedar?.map)
    || proceduralFlutedPlumBark?.map
    || rawCedarFallback
    || null;
  const flutedBarkNorm = rawFlutedCedar?.normalMap
    || rawFlutedCedar?.userData?.normalMap
    || worldTex?.normals?.barkFlutedCedar
    || proceduralFlutedPlumBark?.normalMap
    || rawCedarFallback?.userData?.normalMap
    || pbrWalnut?.normalMap
    || libBark?.normalMap
    || null;
  const flutedBarkRough = rawFlutedCedar?.roughnessMap
    || rawFlutedCedar?.userData?.roughnessMap
    || worldTex?.roughness?.barkFlutedCedar
    || rawCedarFallback?.userData?.roughnessMap
    || pbrWalnut?.roughnessMap
    || libBark?.roughnessMap
    || null;

  // 供室内青瓷梅瓶细枝使用（不含 vertexColors，兼容原生 TubeGeometry；明度清朗古梅褐红）
  const plumBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(flutedBarkMap ? { map: flutedBarkMap } : {}),
    ...(flutedBarkNorm ? { normalMap: flutedBarkNorm, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
    ...(flutedBarkRough ? { roughnessMap: flutedBarkRough } : {}),
    color: rawFlutedCedar ? 0xddb9aa : 0xe4c2b4,
    emissive: new THREE.Color(0x281813),
    emissiveIntensity: 0.14,
    roughness: 0.86,
    metalness: 0.02,
  }));

  // 供庭院 4 棵古梅一体成形板根主干与虬枝使用（携带古梅褐红/银霜/青苔柔缓顶点色过渡，彻底告别黑炭树皮！）
  const plumGardenBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(flutedBarkMap ? { map: flutedBarkMap } : {}),
    ...(flutedBarkNorm ? { normalMap: flutedBarkNorm, normalScale: new THREE.Vector2(0.92, 0.92) } : {}),
    ...(flutedBarkRough ? { roughnessMap: flutedBarkRough } : {}),
    color: rawFlutedCedar ? 0xe0bfb2 : 0xead0c4,
    emissive: new THREE.Color(0x2a1a15),
    emissiveIntensity: 0.14,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
  }));

  // 安全合并多个 BufferGeometry（支持额外顶点属性 aGeoNormal / aLeafMeta，全通道 NaN 防护，合并后自动释放临时件）
  function mergePlumGeos(parts, extraAttrDefs = []) {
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
    const extras = extraAttrDefs.map((def) => ({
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

        for (let e = 0; e < extras.length; e++) {
          const eb = extras[e];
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
        for (let i = 0; i < gIdx.length; i++) idx[iOff + i] = gIdx[i] + vOff;
        iOff += gIdx.length;
      } else {
        for (let i = 0; i < vc; i++) idx[iOff + i] = vOff + i;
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
    for (let e = 0; e < extras.length; e++) {
      out.setAttribute(extras[e].name, new THREE.BufferAttribute(extras[e].arr, extras[e].itemSize));
    }
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    out.computeBoundingSphere();
    out.computeBoundingBox();
    return out;
  }

  // 一体成形连续谐波板根张口主干构建器（38 非均匀纵环 × 28 径向细分 + Bishop 平行标架 + 贴雪坡底埋 y <= -0.16，彻底告别圆柱侧插假根！）
  function createHarmonicFlutedTrunkGeo({
    trunkCurve,
    rStart,
    rMid,
    rEnd,
    scale,
    dir,
    seed,
    worldX,
    worldZ,
    groundY,
    rootPhase = 0,
  }) {
    // 非均匀纵环采样：底部板根张口区密布 18 环，中上苍劲老干 20 环，共 38 段平滑过渡
    const tSamples = [];
    const lowerRings = 18;
    const upperRings = 20;
    for (let i = 0; i <= lowerRings; i++) {
      const f = i / lowerRings;
      tSamples.push(0.36 * Math.pow(f, 1.18));
    }
    for (let i = 1; i <= upperRings; i++) {
      const f = i / upperRings;
      tSamples.push(0.36 + 0.64 * f);
    }

    const tubularSegs = tSamples.length - 1;
    const radialSegs = 28;
    const ringStride = radialSegs + 1;
    const vertCount = tSamples.length * ringStride + 1; // +1 顶部平滑封口顶点

    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const colors = new Float32Array(vertCount * 3);
    const ridgeMeta = new Float32Array(vertCount);
    const rootEnvMeta = new Float32Array(vertCount);
    const indices = [];

    const P = new THREE.Vector3();
    const T = new THREE.Vector3();
    const N = new THREE.Vector3();
    const B = new THREE.Vector3();
    const tmpV = new THREE.Vector3();
    const curveLen = Math.max(0.5, trunkCurve.getLength());
    const uvScaleV = curveLen / Math.max(0.25, rStart * Math.PI * 2) * 1.45;

    for (let i = 0; i <= tubularSegs; i++) {
      const t = tSamples[i];
      trunkCurve.getPointAt(t, P);
      trunkCurve.getTangentAt(t, T);
      if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
      else T.normalize();

      if (i === 0) {
        if (Math.abs(T.y) < 0.92) tmpV.set(0, 1, 0);
        else tmpV.set(1, 0, 0);
        N.crossVectors(tmpV, T);
        if (N.lengthSq() < 1e-10) N.set(1, 0, 0);
        else N.normalize();
        B.crossVectors(T, N).normalize();
      } else {
        N.addScaledVector(T, -N.dot(T));
        if (N.lengthSq() < 1e-10) {
          if (Math.abs(T.y) < 0.92) tmpV.set(0, 1, 0);
          else tmpV.set(1, 0, 0);
          N.crossVectors(tmpV, T).normalize();
        } else {
          N.normalize();
        }
        B.crossVectors(T, N).normalize();
      }

      // 主干基础变径（下段微鼓、中段收束、上段承托四级分枝）
      let baseR;
      if (t <= 0.5) {
        baseR = THREE.MathUtils.lerp(rStart, rMid, Math.pow(t * 2.0, 0.78));
      } else {
        baseR = THREE.MathUtils.lerp(rMid, rEnd, Math.pow((t - 0.5) * 2.0, 0.88));
      }

      const localYNorm = P.y / Math.max(0.2, scale); // 约 [-0.24, +2.46]
      const s = THREE.MathUtils.clamp((1.02 - localYNorm) / 1.22, 0.0, 1.0);
      const flareSmooth = s * s * (3.0 - 2.0 * s);
      const flareRoot = Math.pow(s, 2.25);
      const skirtW = THREE.MathUtils.clamp((0.38 - localYNorm) / 0.48, 0.0, 1.0);
      const skirtSmooth = skirtW * skirtW * (3.0 - 2.0 * skirtW);

      for (let j = 0; j < ringStride; j++) {
        const u = j / radialSegs;
        // 严控闭合接缝 j === radialSegs 与 j === 0 角度完全一致
        const theta = (j === radialSegs ? 0.0 : u) * Math.PI * 2;
        const twistAng = theta + (1.0 - s) * 0.48 * dir + rootPhase;

        // 连续多阶谐波板根张口（5 主板根脊 + 3 不对称抓地副根 + 7 竖向雪杉状棱沟 + 2 轻微老梅椭偏）
        const h5 = 0.5 + 0.5 * Math.cos(5.0 * twistAng);
        const h3 = 0.5 + 0.5 * Math.cos(3.0 * twistAng - 1.12 + seed * 0.85);
        const h7 = 0.5 + 0.5 * Math.cos(7.0 * twistAng + 1.95 - seed * 0.55);
        const h2 = 0.5 + 0.5 * Math.cos(2.0 * twistAng + 0.62 + seed * 1.25);
        const primaryRidge = Math.pow(h5, 1.62) * 0.68 + Math.pow(h3, 1.48) * 0.34;
        const secondaryFlute = Math.pow(h7, 1.38) * 0.16 + h2 * 0.10;
        const ridgeEnergy = primaryRidge + secondaryFlute;

        // 上干保留柔和老梅纵沟与苍劲结节，下干平滑过渡为自然舒展的一体板根裙边
        const upperFlute = 0.055 * (Math.cos(5.0 * twistAng) * 0.6 + Math.sin(3.0 * twistAng + t * 9.0) * 0.4) * (1.0 - t * 0.45);
        const knotSwell = 0.042 * Math.sin(t * 13.5 + theta * 2.0 + seed * 1.1) * (1.0 - flareSmooth * 0.6);
        const buttressGain = flareRoot * (0.28 + 1.82 * ridgeEnergy) + flareSmooth * (0.14 + 0.24 * secondaryFlute);
        const rLocal = Math.max(0.015, baseR * (1.0 + buttressGain + upperFlute + knotSwell));

        const cosA = Math.cos(theta);
        const sinA = Math.sin(theta);
        const ox = (cosA * N.x + sinA * B.x) * rLocal;
        const oy = (cosA * N.y + sinA * B.y) * rLocal;
        const oz = (cosA * N.z + sinA * B.z) * rLocal;

        let vx = P.x + ox;
        let vy = P.y + oy;
        let vz = P.z + oz;

        // 连续板根贴合庭院雪地/青石苔坡起伏，且底缘深埋 localY <= -0.16*scale（严格 y <= -0.10 零悬空！）
        if (skirtSmooth > 0.001) {
          const slopeDelta = sampleSnowFieldWorldY(worldX + vx, worldZ + vz) - groundY;
          const ridgeArch = -flareRoot * primaryRidge * 0.068 * scale;
          vy += slopeDelta * skirtSmooth + ridgeArch;
          if (i === 0) {
            vy = Math.min(vy, slopeDelta - 0.16 * scale);
          }
        }

        const vi = i * ringStride + j;
        positions[vi * 3] = vx;
        positions[vi * 3 + 1] = vy;
        positions[vi * 3 + 2] = vz;
        uvs[vi * 2] = u * 1.6;
        uvs[vi * 2 + 1] = t * uvScaleV;
        ridgeMeta[vi] = ridgeEnergy;
        rootEnvMeta[vi] = s;
      }
    }

    // 逆时针外向面绕序：(a, d, b) 与 (d, c, b) 严格朝外
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * ringStride + j;
        const b = (i + 1) * ringStride + j;
        const c = (i + 1) * ringStride + (j + 1);
        const d = i * ringStride + (j + 1);
        indices.push(a, d, b, d, c, b);
      }
    }

    // 顶口收尖封顶（零中空管口）
    const tipIdx = (tubularSegs + 1) * ringStride;
    trunkCurve.getPointAt(1.0, P);
    trunkCurve.getTangentAt(1.0, T);
    if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
    else T.normalize();
    positions[tipIdx * 3] = P.x + T.x * rEnd * 0.85;
    positions[tipIdx * 3 + 1] = P.y + T.y * rEnd * 0.85;
    positions[tipIdx * 3 + 2] = P.z + T.z * rEnd * 0.85;
    uvs[tipIdx * 2] = 0.5;
    uvs[tipIdx * 2 + 1] = uvScaleV + 0.08;
    ridgeMeta[tipIdx] = 0.5;
    rootEnvMeta[tipIdx] = 0.0;

    const lastRing = tubularSegs * ringStride;
    for (let j = 0; j < radialSegs; j++) {
      indices.push(lastRing + j, lastRing + j + 1, tipIdx);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    // 烘焙柔和古梅褐红 / 根沟青苔 / 根脊与阳面银霜顶点色过渡（明度清朗绝不发黑！）
    const nAttr = geo.attributes.normal;
    for (let vi = 0; vi < vertCount; vi++) {
      const ny = nAttr.getY(vi);
      const s = rootEnvMeta[vi];
      const ridge = ridgeMeta[vi];
      const vy = positions[vi * 3 + 1] / Math.max(0.2, scale);

      // 基底：清朗温润古梅褐红
      let r = 1.02;
      let gg = 0.93;
      let b = 0.90;

      // 板根沟槽处柔和青石苔藓过渡（damp mossy root hollows）
      const mossW = THREE.MathUtils.clamp(s * 1.15 * (1.0 - THREE.MathUtils.clamp((ridge - 0.18) / 0.52, 0.0, 1.0)), 0.0, 0.72);
      r = THREE.MathUtils.lerp(r, 0.82, mossW);
      gg = THREE.MathUtils.lerp(gg, 0.98, mossW);
      b = THREE.MathUtils.lerp(b, 0.86, mossW);

      // 朝天根脊与老干向阳肩部淡淡雪瓷银霜（snow-kissed silver frost rime）
      const upFrost = THREE.MathUtils.smoothstep(ny, 0.28, 0.86);
      const rootFrost = upFrost * (0.24 + 0.42 * s * THREE.MathUtils.clamp(ridge, 0.0, 1.0));
      r = THREE.MathUtils.lerp(r, 1.08, rootFrost);
      gg = THREE.MathUtils.lerp(gg, 1.10, rootFrost);
      b = THREE.MathUtils.lerp(b, 1.14, rootFrost);

      // 极温和贴地与背阴 AO（严格 >= 0.76，零死黑炭化）
      const groundAO = THREE.MathUtils.lerp(0.84, 1.00, THREE.MathUtils.smoothstep(vy, -0.14, 0.34));
      const shadeAO = 1.0 - Math.max(0.0, -ny) * 0.12;
      const ao = THREE.MathUtils.clamp(groundAO * shadeAO, 0.76, 1.04);

      colors[vi * 3] = THREE.MathUtils.clamp(r * ao, 0.64, 1.14);
      colors[vi * 3 + 1] = THREE.MathUtils.clamp(gg * ao, 0.64, 1.14);
      colors[vi * 3 + 2] = THREE.MathUtils.clamp(b * ao, 0.64, 1.16);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }

  // 高细分 Bishop 平行标架变径古梅枝构建器（零 Frenet 翻转 + 枝领微鼓 + 尖端收口 + 阳面微霜顶点色）
  function createTaperedBranchGeo(pts, rStart, rEnd, tubularSegs = 20, radialSegs = 8, taperTip = true, rMid = null) {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.45);
    const ringStride = radialSegs + 1;
    const vertCount = (tubularSegs + 1) * ringStride + 1;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const colors = new Float32Array(vertCount * 3);
    const tMeta = new Float32Array(vertCount);
    const indices = [];

    const P = new THREE.Vector3();
    const T = new THREE.Vector3();
    const N = new THREE.Vector3();
    const B = new THREE.Vector3();
    const tmpV = new THREE.Vector3();
    const curveLen = Math.max(0.12, curve.getLength());
    const uvScaleV = curveLen / Math.max(0.08, rStart * Math.PI * 2);

    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, P);
      curve.getTangentAt(t, T);
      if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
      else T.normalize();

      if (i === 0) {
        if (Math.abs(T.y) < 0.92) tmpV.set(0, 1, 0);
        else tmpV.set(1, 0, 0);
        N.crossVectors(tmpV, T);
        if (N.lengthSq() < 1e-10) N.set(1, 0, 0);
        else N.normalize();
        B.crossVectors(T, N).normalize();
      } else {
        N.addScaledVector(T, -N.dot(T));
        if (N.lengthSq() < 1e-10) {
          if (Math.abs(T.y) < 0.92) tmpV.set(0, 1, 0);
          else tmpV.set(1, 0, 0);
          N.crossVectors(tmpV, T).normalize();
        } else {
          N.normalize();
        }
        B.crossVectors(T, N).normalize();
      }

      let rad;
      if (typeof rMid === 'number') {
        if (t <= 0.5) {
          rad = THREE.MathUtils.lerp(rStart, rMid, Math.pow(t * 2.0, 0.82));
        } else {
          rad = THREE.MathUtils.lerp(rMid, rEnd, Math.pow((t - 0.5) * 2.0, 0.88));
        }
        if (t < 0.14) {
          const cf = 1.0 - t / 0.14;
          rad *= 1.0 + 0.16 * cf * cf;
        }
      } else {
        rad = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.80));
      }
      if (taperTip && t > 0.84) {
        const tipU = (t - 0.84) / 0.16;
        rad *= THREE.MathUtils.lerp(1.0, 0.34, tipU * tipU);
      }

      for (let j = 0; j < ringStride; j++) {
        const u = j / radialSegs;
        const ang = (j === radialSegs ? 0.0 : u) * Math.PI * 2;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        const gnarl = 1.0 + 0.070 * Math.sin(t * 15.0 + ang * 2.0) * (1.0 - t * 0.45);
        const rLocal = Math.max(0.004, rad * gnarl);

        const vi = i * ringStride + j;
        positions[vi * 3] = P.x + rLocal * (cosA * N.x + sinA * B.x);
        positions[vi * 3 + 1] = P.y + rLocal * (cosA * N.y + sinA * B.y);
        positions[vi * 3 + 2] = P.z + rLocal * (cosA * N.z + sinA * B.z);
        uvs[vi * 2] = u;
        uvs[vi * 2 + 1] = t * uvScaleV;
        tMeta[vi] = t;
      }
    }

    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * ringStride + j;
        const b = (i + 1) * ringStride + j;
        const c = (i + 1) * ringStride + (j + 1);
        const d = i * ringStride + (j + 1);
        indices.push(a, d, b, d, c, b);
      }
    }

    const tipIdx = (tubularSegs + 1) * ringStride;
    curve.getPointAt(1.0, P);
    curve.getTangentAt(1.0, T);
    if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
    else T.normalize();
    const tipR = Math.max(0.004, rEnd * 0.6);
    positions[tipIdx * 3] = P.x + T.x * tipR;
    positions[tipIdx * 3 + 1] = P.y + T.y * tipR;
    positions[tipIdx * 3 + 2] = P.z + T.z * tipR;
    uvs[tipIdx * 2] = 0.5;
    uvs[tipIdx * 2 + 1] = uvScaleV + 0.05;
    tMeta[tipIdx] = 1.0;

    const lastRing = tubularSegs * ringStride;
    for (let j = 0; j < radialSegs; j++) {
      indices.push(lastRing + j, lastRing + j + 1, tipIdx);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const nAttr = geo.attributes.normal;
    for (let vi = 0; vi < vertCount; vi++) {
      const ny = nAttr.getY(vi);
      const t = tMeta[vi];
      const collarAO = THREE.MathUtils.lerp(0.84, 1.00, THREE.MathUtils.smoothstep(t, 0.0, 0.22));
      const topFrost = THREE.MathUtils.smoothstep(ny, 0.45, 0.90) * 0.34;
      const r = THREE.MathUtils.lerp(1.02, 1.10, topFrost) * collarAO;
      const gg = THREE.MathUtils.lerp(0.93, 1.10, topFrost) * collarAO;
      const b = THREE.MathUtils.lerp(0.90, 1.14, topFrost) * collarAO;
      colors[vi * 3] = THREE.MathUtils.clamp(r, 0.70, 1.14);
      colors[vi * 3 + 1] = THREE.MathUtils.clamp(gg, 0.70, 1.14);
      colors[vi * 3 + 2] = THREE.MathUtils.clamp(b, 0.70, 1.16);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }

  // ---------------------------------------------------------------------------
  // 方案 A 古梅树冠体系：
  //   - 优先接入 worldTex?.foliageAtlas?.('sakura') 2×2 无枝干蓬松花团图集
  //   - 3×2 双拱弯曲穹顶叶壳 + 0.36× 缩小柔和体积内芯 + 双层球面法线
  //   - 顶点真实几何法线 aGeoNormal + IGN 掠射消隐 + 真实 env.sunDir 透光 SSS
  // ---------------------------------------------------------------------------
  const plumAtlasTex = (worldTex && typeof worldTex.foliageAtlas === 'function')
    ? worldTex.foliageAtlas('sakura')
    : ((worldTex && typeof worldTex.foliageCluster === 'function') ? worldTex.foliageCluster('cherry') : null);
  const isPlumAtlas2x2 = Boolean(
    plumAtlasTex &&
    plumAtlasTex.userData &&
    Array.isArray(plumAtlasTex.userData.atlasGrid) &&
    plumAtlasTex.userData.atlasGrid[0] === 2 &&
    plumAtlasTex.userData.atlasGrid[1] === 2
  );

  // 共享动态环境 Uniform（update() 零 GC 同步真实 env.sunDir / 昼夜色温 / 风速）
  const plumCanopyUniforms = {
    uPlumTime: { value: 0.0 },
    uPlumWind: { value: 0.25 },
    uPlumSunDir: { value: new THREE.Vector3(-0.35, 0.58, -0.73).normalize() },
    uPlumSunColor: { value: new THREE.Color(0xffcfa8) },
    uPlumSunFactor: { value: 0.35 },
    uPlumDuskFactor: { value: 0.65 },
    uPlumNightFactor: { value: 0.20 },
  };
  const plumSunDirTmp = new THREE.Vector3();

  // 方案 A 3×2 双拱弯曲穹顶花壳材质（双面不翻转球面法线 + IGN 掠射消隐 + 真实 sunDir 逆光透光 SSS）
  const plumShellMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(plumAtlasTex ? { map: plumAtlasTex } : {}),
    color: 0xffffff,
    vertexColors: true,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0,
    envMapIntensity: 0.56,
  }));
  plumShellMat.customProgramCacheKey = () => 'jikan_plum_planA_shell_v1';
  plumShellMat.onBeforeCompile = (shader) => {
    shader.uniforms.uPlumTime = plumCanopyUniforms.uPlumTime;
    shader.uniforms.uPlumWind = plumCanopyUniforms.uPlumWind;
    shader.uniforms.uPlumSunDir = plumCanopyUniforms.uPlumSunDir;
    shader.uniforms.uPlumSunColor = plumCanopyUniforms.uPlumSunColor;
    shader.uniforms.uPlumSunFactor = plumCanopyUniforms.uPlumSunFactor;
    shader.uniforms.uPlumDuskFactor = plumCanopyUniforms.uPlumDuskFactor;
    shader.uniforms.uPlumNightFactor = plumCanopyUniforms.uPlumNightFactor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        attribute vec3 aGeoNormal;
        attribute vec3 aLeafMeta;
        uniform float uPlumTime;
        uniform float uPlumWind;
        varying float vPlumGrazing;
        varying float vPlumOuter;
        varying vec3 vPlumWorldPos;
        varying vec3 vPlumWorldNormal;
        `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        float plumFltT = uPlumTime * 2.85 + aLeafMeta.z * 6.28318 + dot(transformed.xz, vec2(1.15, 0.92));
        float plumFltAmp = (sin(plumFltT) * 0.65 + cos(plumFltT * 1.73 + 1.1) * 0.35) * aLeafMeta.x * (0.014 + 0.032 * clamp(uPlumWind, 0.0, 2.0));
        vec3 plumGeoNSafe = aGeoNormal / max(1e-5, length(aGeoNormal));
        transformed += plumGeoNSafe * plumFltAmp;
        `
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        #include <project_vertex>
        vec4 plumWPos = modelMatrix * vec4(transformed, 1.0);
        vPlumWorldPos = plumWPos.xyz;
        vec3 plumWN = mat3(modelMatrix) * objectNormal;
        vPlumWorldNormal = plumWN / max(1e-5, length(plumWN));
        vPlumOuter = aLeafMeta.y;
        vec3 plumGeoNV = normalMatrix * plumGeoNSafe;
        plumGeoNV = plumGeoNV / max(1e-5, length(plumGeoNV));
        vec3 plumViewV = -mvPosition.xyz / max(1e-5, length(mvPosition.xyz));
        vPlumGrazing = smoothstep(0.08, 0.36, abs(dot(plumGeoNV, plumViewV)));
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying float vPlumGrazing;
        varying float vPlumOuter;
        varying vec3 vPlumWorldPos;
        varying vec3 vPlumWorldNormal;
        uniform vec3 uPlumSunDir;
        uniform vec3 uPlumSunColor;
        uniform float uPlumSunFactor;
        uniform float uPlumDuskFactor;
        uniform float uPlumNightFactor;
        `
      )
      .replace(
        '#include <alphatest_fragment>',
        /* glsl */ `
        // 方案 A：顶点几何法线平滑掠射柔隐 + Jorge Jimenez IGN 抖动柔边（彻底消灭 1px 侧视刀锋纸片边）
        float plumIgn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float plumAlpha = diffuseColor.a * mix(0.22, 1.0, vPlumGrazing);
        float plumCut = mix(0.30, 0.56, plumIgn);
        if (plumAlpha < plumCut) discard;
        diffuseColor.a = 1.0;
        `
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `
        #include <normal_fragment_maps>
        // 双面强制保持双层球面外法线，彻底消灭背面翻转黑缝
        #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
          vec3 plumSphN = vNormal / max(1e-5, length(vNormal));
          normal = plumSphN;
          nonPerturbedNormal = plumSphN;
        #endif
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        #include <emissivemap_fragment>
        {
          vec3 wn = vPlumWorldNormal / max(1e-5, length(vPlumWorldNormal));
          vec3 sDir = uPlumSunDir / max(1e-5, length(uPlumSunDir));
          vec3 vW = (cameraPosition - vPlumWorldPos);
          vW = vW / max(1e-5, length(vW));

          // 真实 sunDir Wrap Diffuse（柔抬寒梅背阴绯紫柔影，绝不发黑）
          float ndl = dot(wn, sDir);
          float wrapDiff = clamp((ndl + 0.52) / 1.52, 0.0, 1.0);
          vec3 wrapShadowCol = mix(vec3(0.58, 0.38, 0.54), vec3(0.38, 0.48, 0.72), clamp(uPlumNightFactor, 0.0, 1.0));
          float shadowFill = (1.0 - wrapDiff) * (0.14 + 0.10 * uPlumNightFactor);
          vec3 wrapLift = mix(wrapShadowCol, uPlumSunColor * 0.90, wrapDiff) * (0.15 * uPlumSunFactor + 0.10 * uPlumDuskFactor + 0.06);

          // 真实 sunDir 前向逆光次表面透光 SSS（雪压寒梅瓣缘清透微光，严格防过曝烧白）
          float backDot = clamp(dot(-vW, sDir), 0.0, 1.0);
          float forwardSss = pow(backDot, 3.0) * (0.42 + 0.58 * vPlumOuter);
          float rimSss = pow(1.0 - clamp(abs(dot(wn, vW)), 0.0, 1.0), 2.2) * smoothstep(-0.2, 0.85, wn.y) * 0.28;
          float sunGate = clamp(0.24 + 0.76 * uPlumSunFactor + 0.44 * uPlumDuskFactor + 0.20 * uPlumNightFactor, 0.18, 1.10);
          vec3 sssTint = mix(vec3(1.0, 0.84, 0.92), uPlumSunColor, 0.34 + 0.24 * uPlumDuskFactor);
          vec3 sssGlow = diffuseColor.rgb * sssTint * (forwardSss * 0.86 + rimSss) * 0.52 * sunGate;

          totalEmissiveRadiance += clamp(diffuseColor.rgb * (wrapLift + shadowFill * wrapShadowCol * 0.46) + sssGlow, vec3(0.0), vec3(0.56));
        }
        `
      );
  };

  // 同步微颤阴影深度材质（落雪庭院斑驳梅影）
  const plumShellDepthMat = tracker.mat(new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    ...(plumAtlasTex ? { map: plumAtlasTex } : {}),
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  }));
  plumShellDepthMat.customProgramCacheKey = () => 'jikan_plum_planA_depth_v1';
  plumShellDepthMat.onBeforeCompile = (shader) => {
    shader.uniforms.uPlumTime = plumCanopyUniforms.uPlumTime;
    shader.uniforms.uPlumWind = plumCanopyUniforms.uPlumWind;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        attribute vec3 aGeoNormal;
        attribute vec3 aLeafMeta;
        uniform float uPlumTime;
        uniform float uPlumWind;
        `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        float plumFltT = uPlumTime * 2.85 + aLeafMeta.z * 6.28318 + dot(transformed.xz, vec2(1.15, 0.92));
        float plumFltAmp = (sin(plumFltT) * 0.65 + cos(plumFltT * 1.73 + 1.1) * 0.35) * aLeafMeta.x * (0.014 + 0.032 * clamp(uPlumWind, 0.0, 2.0));
        vec3 plumGeoNSafe = aGeoNormal / max(1e-5, length(aGeoNormal));
        transformed += plumGeoNSafe * plumFltAmp;
        `
      );
  };

  // 方案 A 缩进 0.36× 柔和体积内芯材质（高哑光绯紫霜影，同步真实 sunDir 轻柔散射，绝不死黑穿帮）
  const plumCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9829d,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.32,
  }));
  plumCoreMat.customProgramCacheKey = () => 'jikan_plum_planA_core_v1';
  plumCoreMat.onBeforeCompile = (shader) => {
    shader.uniforms.uPlumSunDir = plumCanopyUniforms.uPlumSunDir;
    shader.uniforms.uPlumSunColor = plumCanopyUniforms.uPlumSunColor;
    shader.uniforms.uPlumSunFactor = plumCanopyUniforms.uPlumSunFactor;
    shader.uniforms.uPlumDuskFactor = plumCanopyUniforms.uPlumDuskFactor;
    shader.uniforms.uPlumNightFactor = plumCanopyUniforms.uPlumNightFactor;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlumCoreWN;\n')
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        #include <project_vertex>
        vec3 pCoreWN = mat3(modelMatrix) * objectNormal;
        vPlumCoreWN = pCoreWN / max(1e-5, length(pCoreWN));
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vPlumCoreWN;
        uniform vec3 uPlumSunDir;
        uniform vec3 uPlumSunColor;
        uniform float uPlumSunFactor;
        uniform float uPlumDuskFactor;
        uniform float uPlumNightFactor;
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        #include <emissivemap_fragment>
        {
          vec3 wn = vPlumCoreWN / max(1e-5, length(vPlumCoreWN));
          vec3 sDir = uPlumSunDir / max(1e-5, length(uPlumSunDir));
          float wDiff = clamp((dot(wn, sDir) + 0.55) / 1.55, 0.0, 1.0);
          vec3 shCol = mix(vec3(0.48, 0.30, 0.44), vec3(0.30, 0.40, 0.62), clamp(uPlumNightFactor, 0.0, 1.0));
          vec3 lift = mix(shCol, uPlumSunColor * 0.78, wDiff) * (0.12 * uPlumSunFactor + 0.08 * uPlumDuskFactor + 0.05);
          totalEmissiveRadiance += clamp(diffuseColor.rgb * lift, vec3(0.0), vec3(0.24));
        }
        `
      );
  };

  // 单枚 3×2 双拱弯曲穹顶叶壳构造器（零平直交叉纸片，精确解析几何法线 aGeoNormal + 2×2 图集象限防渗边 UV）
  function buildPlumDomeShellGeo({
    width = 1.0,
    height = 0.92,
    archU = 0.28,
    archV = 0.22,
    tileIdx = 0,
    flipU = false,
    phase = 0.0,
    outerMask = 0.72,
    flutterWeight = 0.85,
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

    let uMin = 0.02, uMax = 0.98, vMin = 0.02, vMax = 0.98;
    if (isPlumAtlas2x2) {
      const tx = tileIdx & 1;
      const ty = (tileIdx >> 1) & 1;
      const pad = 0.014;
      uMin = tx * 0.5 + pad;
      uMax = (tx + 1) * 0.5 - pad;
      vMin = ty * 0.5 + pad;
      vMax = (ty + 1) * 0.5 - pad;
    }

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
        let nx = -dzdx, ny = -dzdy, nz = 1.0;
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

  // 傲雪古梅树构建函数（一体连续谐波板根主干 + 折腕虬枝 + 方案 A 3×2 弧壳树冠 + 0.36× 柔和内芯）
  const plumCanopies = [];
  const plumGoldenAngle = 2.399963229728653;
  const plumWorldUp = new THREE.Vector3(0, 1, 0);
  const plumTmpMat4 = new THREE.Matrix4();
  const plumTmpQuat = new THREE.Quaternion();
  const plumTmpDir = new THREE.Vector3();
  const plumTmpRight = new THREE.Vector3();
  const plumTmpUp = new THREE.Vector3();
  const plumTmpPos = new THREE.Vector3();
  const plumTmpAxis = new THREE.Vector3();
  const plumTmpSpinQ = new THREE.Quaternion();
  const plumTmpTiltQ = new THREE.Quaternion();
  const plumTmpNrmMat = new THREE.Matrix3();
  const plumTmpVec = new THREE.Vector3();
  const plumUnitScale = new THREE.Vector3(1, 1, 1);

  function createSnowPlumTree(x, z, scale = 1.0, seed = 1, rootPhase = 0.0) {
    const g = new THREE.Group();
    const groundY = sampleSnowFieldWorldY(x, z);
    g.position.set(x, groundY, z);
    const dir = seed % 2 === 0 ? 1 : -1;

    // 确定性每树 PRNG（保障 4 棵古梅姿态与花云形态各具禅意且复现一致）
    let tRng = (seed * 7919 + 104729) >>> 0;
    const trand = () => {
      tRng = (tRng * 1664525 + 1013904223) >>> 0;
      return tRng / 4294967296;
    };

    // 1. 一体成形连续谐波板根主干（底部深埋 localY <= -0.16*scale，彻底根除圆柱侧插假根与浮空！）
    const trunkPts = [
      new THREE.Vector3(0, -0.24 * scale, 0),
      new THREE.Vector3(dir * 0.03 * scale, 0.06 * scale, 0.02 * scale),
      new THREE.Vector3(dir * 0.16 * scale, 0.68 * scale, 0.08 * scale),
      new THREE.Vector3(-dir * 0.09 * scale, 1.38 * scale, -0.05 * scale),
      new THREE.Vector3(dir * 0.10 * scale, 1.96 * scale, 0.04 * scale),
      new THREE.Vector3(dir * 0.16 * scale, 2.46 * scale, 0.02 * scale),
    ];
    const trunkCurve = new THREE.CatmullRomCurve3(trunkPts, false, 'centripetal', 0.45);
    const trunkGeo = tracker.geo(createHarmonicFlutedTrunkGeo({
      trunkCurve,
      rStart: 0.215 * scale,
      rMid: 0.132 * scale,
      rEnd: 0.066 * scale,
      scale,
      dir,
      seed,
      worldX: x,
      worldZ: z,
      groundY,
      rootPhase,
    }));
    const trunkMesh = new THREE.Mesh(trunkGeo, plumGardenBarkMat);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    g.add(trunkMesh);

    // 根冠雪地柔和接触阴影（自然锚定雪坡与青石苔缘）
    const rootShadow = H.createContactShadowDecal(tracker, {
      w: 1.85 * scale,
      d: 1.72 * scale,
      opacity: 0.34,
      y: 0.015,
      color: 0x162236,
    });
    g.add(rootShadow);

    const canopyOrigin = new THREE.Vector3(dir * 0.14 * scale, 2.18 * scale, 0.04 * scale);
    const canopy = new THREE.Group();
    canopy.position.copy(canopyOrigin);
    g.add(canopy);

    // 根据 canopy 相对高度 yOff 精确吸附老干中心线，确保 4 根一级主叉逐级错位生根、零悬空！
    function trunkCanopyAnchor(yOff) {
      const targetY = (2.18 + yOff) * scale;
      let lo = 0.0;
      let hi = 1.0;
      const tmp = new THREE.Vector3();
      for (let it = 0; it < 16; it++) {
        const mid = (lo + hi) * 0.5;
        trunkCurve.getPointAt(mid, tmp);
        if (tmp.y < targetY) lo = mid; else hi = mid;
      }
      trunkCurve.getPointAt((lo + hi) * 0.5, tmp);
      return tmp.sub(canopyOrigin);
    }

    // 2. 4 支真虬曲古梅一级主叉 + 二级折腕分支 + 细挑 L3 梅梢（单网格合批降低 DrawCall）
    const boughSpecs = [
      {
        y0: -0.35,
        p1: [-0.70, -0.52, 0.26], p2: [-1.42, -0.04, 0.40], p3: [-1.92, 0.84, 0.14],
        sub: [[-1.16, 0.42, -0.14], [-0.94, 1.12, -0.26]],
        r0: 0.084, rMid: 0.044, r1: 0.013, cScale: 1.00, midScale: 0.64,
      },
      {
        y0: -0.10,
        p1: [0.74, -0.22, -0.22], p2: [1.44, 0.32, -0.36], p3: [1.86, 1.26, -0.04],
        sub: [[1.34, 0.76, 0.14], [1.08, 1.48, 0.34]],
        r0: 0.082, rMid: 0.042, r1: 0.012, cScale: 1.04, midScale: 0.66,
      },
      {
        y0: 0.05,
        p1: [-0.56, 0.18, -0.34], p2: [-1.14, 0.94, -0.56], p3: [-0.76, 1.88, -0.26],
        sub: [[-1.28, 1.32, -0.16], [-1.52, 1.74, 0.10]],
        r0: 0.078, rMid: 0.040, r1: 0.012, cScale: 0.96, midScale: 0.56,
      },
      {
        y0: 0.20,
        p1: [0.58, 0.42, 0.30], p2: [1.00, 1.18, 0.48], p3: [0.50, 2.02, 0.18],
        sub: [[1.18, 1.46, 0.06], [1.48, 1.84, -0.16]],
        r0: 0.076, rMid: 0.039, r1: 0.011, cScale: 0.94, midScale: 0.54,
      },
    ];

    const droopSpecs = [
      {
        y0: -0.46,
        pts: [[-0.54, -0.56, 0.24], [-1.06, -0.72, 0.34], [-1.42, -0.54, 0.28]],
        r0: 0.048, rMid: 0.025, r1: 0.010, midR: 0.50, tipR: 0.58,
      },
      {
        y0: -0.22,
        pts: [[0.56, -0.32, 0.20], [1.04, -0.44, 0.28], [1.38, -0.26, 0.18]],
        r0: 0.046, rMid: 0.024, r1: 0.010, midR: 0.46, tipR: 0.56,
      },
    ];

    const branchParts = [];
    const cloudAnchors = [];
    const sVec = (arr) => new THREE.Vector3(arr[0] * scale * dir, arr[1] * scale, arr[2] * scale);

    boughSpecs.forEach((b, idx) => {
      const p0 = trunkCanopyAnchor(b.y0);
      const p1 = sVec(b.p1);
      const p2 = sVec(b.p2);
      const p3 = sVec(b.p3);
      const mainPts = [p0, p1, p2, p3];
      branchParts.push(createTaperedBranchGeo(mainPts, b.r0 * scale, b.r1 * scale, 22, 8, true, b.rMid * scale));

      // 二级折腕分支
      const subOrigin = p1.clone().lerp(p2, 0.52);
      const subMid = sVec(b.sub[0]);
      const tipSub = sVec(b.sub[1]);
      branchParts.push(createTaperedBranchGeo([subOrigin, subMid, tipSub], b.rMid * 0.86 * scale, b.r1 * 0.72 * scale, 14, 7, true, b.rMid * 0.48 * scale));

      // 2 支写意 L3 细梅梢，在雪梅花云下缘轻盈露锋
      const twigA0 = p2.clone().lerp(p3, 0.38);
      const twigA1 = twigA0.clone().add(new THREE.Vector3((idx % 2 === 0 ? -0.32 : 0.32) * scale * dir, 0.14 * scale, (idx < 2 ? 0.22 : -0.22) * scale));
      const twigA2 = twigA1.clone().add(new THREE.Vector3((idx % 2 === 0 ? -0.26 : 0.26) * scale * dir, 0.24 * scale, 0.10 * scale));
      branchParts.push(createTaperedBranchGeo([twigA0, twigA1, twigA2], b.r1 * 1.45 * scale, b.r1 * 0.48 * scale, 8, 5, true));

      const twigB0 = subMid.clone().lerp(tipSub, 0.48);
      const twigB1 = twigB0.clone().add(new THREE.Vector3((idx % 2 === 0 ? 0.22 : -0.22) * scale * dir, 0.20 * scale, (idx % 2 === 0 ? -0.18 : 0.18) * scale));
      branchParts.push(createTaperedBranchGeo([twigB0, twigB1], b.r1 * 1.25 * scale, b.r1 * 0.46 * scale, 7, 5, true));

      // 花云锚点：折腕中段 + 主梢 + 二级梢（紧扣枝梢不向上漂移，杜绝 UFO 浮空花瓣）
      const midPt = p2.clone().lerp(p1, 0.28);
      cloudAnchors.push({ cx: midPt.x, cy: midPt.y, cz: midPt.z, r: b.midScale * scale, weight: 7 });
      cloudAnchors.push({ cx: p3.x, cy: p3.y, cz: p3.z, r: 0.94 * b.cScale * scale, weight: 11 });
      cloudAnchors.push({ cx: tipSub.x, cy: tipSub.y, cz: tipSub.z, r: 0.80 * b.cScale * scale, weight: 9 });
    });

    droopSpecs.forEach((ds) => {
      const dPts = [trunkCanopyAnchor(ds.y0), ...ds.pts.map(sVec)];
      branchParts.push(createTaperedBranchGeo(dPts, ds.r0 * scale, ds.r1 * scale, 16, 7, true, ds.rMid * scale));
      const dMid = dPts[2];
      const dTip = dPts[3];
      cloudAnchors.push({ cx: dMid.x, cy: dMid.y + 0.04 * scale, cz: dMid.z, r: ds.midR * scale, weight: 6 });
      cloudAnchors.push({ cx: dTip.x, cy: dTip.y - 0.02 * scale, cz: dTip.z, r: ds.tipR * scale, weight: 7 });
    });

    // 分叉枢纽前侧轻盈小花云 + 偏顶错落云冠
    cloudAnchors.push({ cx: dir * -0.28 * scale, cy: -0.16 * scale, cz: 0.36 * scale, r: 0.48 * scale, weight: 6 });
    cloudAnchors.push({ cx: dir * 0.30 * scale, cy: 0.08 * scale, cz: 0.32 * scale, r: 0.46 * scale, weight: 6 });
    cloudAnchors.push({ cx: dir * -0.05 * scale, cy: 0.34 * scale, cz: 0.38 * scale, r: 0.44 * scale, weight: 6 });
    cloudAnchors.push({ cx: dir * 0.14 * scale, cy: 1.98 * scale, cz: -0.06 * scale, r: 1.00 * scale, weight: 12 });

    const mergedBranchGeo = tracker.geo(mergePlumGeos(branchParts));
    const branchMesh = new THREE.Mesh(mergedBranchGeo, plumGardenBarkMat);
    branchMesh.castShadow = true;
    branchMesh.receiveShadow = true;
    canopy.add(branchMesh);

    // 计算整冠质心与纵深范围（供双层球面法线转移与雪压红梅层次着色）
    let crownX = 0, crownY = 0, crownZ = 0;
    let minCY = Infinity, maxCY = -Infinity;
    for (let i = 0; i < cloudAnchors.length; i++) {
      const ca = cloudAnchors[i];
      crownX += ca.cx; crownY += ca.cy; crownZ += ca.cz;
      minCY = Math.min(minCY, ca.cy - ca.r * 0.8);
      maxCY = Math.max(maxCY, ca.cy + ca.r * 0.8);
    }
    const nClouds = Math.max(1, cloudAnchors.length);
    crownX /= nClouds; crownY /= nClouds; crownZ /= nClouds;
    const crownSpanY = Math.max(0.5, maxCY - minCY);

    // 3. 方案 A 缩小 0.36× 柔和体积内芯（合并为单一 BufferGeometry，避开 props.js 对裸 IcosahedronGeometry 的隐藏判断！）
    const coreParts = [];
    for (let ci = 0; ci < cloudAnchors.length; ci++) {
      const cl = cloudAnchors[ci];
      const coreScale = 0.36;
      const rx = cl.r * coreScale * 1.06;
      const ry = cl.r * coreScale * 0.80;
      const rz = cl.r * coreScale * 1.06;
      const ico = new THREE.IcosahedronGeometry(1.0, 2);
      const pAttr = ico.attributes.position;
      const nAttr = ico.attributes.normal;
      const cArr = new Float32Array(pAttr.count * 3);

      for (let vi = 0; vi < pAttr.count; vi++) {
        let vx = pAttr.getX(vi), vy = pAttr.getY(vi), vz = pAttr.getZ(vi);
        const wave = 0.88
          + 0.08 * Math.sin(vx * 3.4 + ci * 1.9 + seed)
          + 0.06 * Math.cos(vy * 3.9 - vz * 3.1 + ci * 2.7);
        vx = cl.cx + vx * rx * wave;
        vy = cl.cy + vy * ry * wave;
        vz = cl.cz + vz * rz * wave;
        pAttr.setXYZ(vi, vx, vy, vz);

        // 双层球面法线（62% 整树冠 + 38% 局部花团）
        let gx = vx - crownX, gy = (vy - crownY) + 0.45 * scale, gz = vz - crownZ;
        const gL = Math.hypot(gx, gy, gz) || 1.0;
        gx /= gL; gy /= gL; gz /= gL;
        let lx = vx - cl.cx, ly = (vy - cl.cy) + 0.18 * cl.r, lz = vz - cl.cz;
        const lL = Math.hypot(lx, ly, lz) || 1.0;
        lx /= lL; ly /= lL; lz /= lL;
        let nx = gx * 0.62 + lx * 0.38;
        let ny = gy * 0.62 + ly * 0.38;
        let nz = gz * 0.62 + lz * 0.38;
        const nL = Math.hypot(nx, ny, nz) || 1.0;
        nx /= nL; ny /= nL; nz /= nL;
        nAttr.setXYZ(vi, nx, ny, nz);

        const hT = THREE.MathUtils.clamp((vy - minCY) / crownSpanY, 0.0, 1.0);
        const topFrost = THREE.MathUtils.smoothstep(ny, 0.35, 0.85) * (0.20 + 0.35 * hT);
        const ao = THREE.MathUtils.lerp(0.78, 1.02, hT);
        cArr[vi * 3] = THREE.MathUtils.clamp(ao * THREE.MathUtils.lerp(0.98, 1.04, topFrost), 0.62, 1.08);
        cArr[vi * 3 + 1] = THREE.MathUtils.clamp(ao * THREE.MathUtils.lerp(0.80, 1.02, topFrost), 0.58, 1.08);
        cArr[vi * 3 + 2] = THREE.MathUtils.clamp(ao * THREE.MathUtils.lerp(0.90, 1.06, topFrost), 0.64, 1.10);
      }
      ico.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
      coreParts.push(ico);
    }
    const coreGeo = tracker.geo(mergePlumGeos(coreParts));
    const coreMesh = new THREE.Mesh(coreGeo, plumCoreMat);
    coreMesh.receiveShadow = true;
    canopy.add(coreMesh);

    // 4. 方案 A 弯曲 3×2 穹顶花壳（黄金角斐波那契三层排布：18% 内过渡 + 58% 外主壳 + 24% 雪压红梅冠尖，零平直交叉纸片！）
    const shellParts = [];
    for (let ci = 0; ci < cloudAnchors.length; ci++) {
      const cl = cloudAnchors[ci];
      const shellCount = cl.weight;
      for (let s = 0; s < shellCount; s++) {
        const layerRoll = (s + 0.5) / shellCount;
        let radialMul, shellScale, outerMask, baseTint;

        if (layerRoll < 0.18) {
          // 内过渡层：深润绯梅底韵
          radialMul = THREE.MathUtils.lerp(0.54, 0.68, trand());
          shellScale = THREE.MathUtils.lerp(0.86, 1.04, trand());
          outerMask = 0.25;
          baseTint = [0.96, 0.64, 0.75];
        } else if (layerRoll < 0.76) {
          // 外主壳层：清雅寒梅淡绯/霜红过渡（贴合内芯饱满不脱壳）
          radialMul = THREE.MathUtils.lerp(0.70, 0.86, trand());
          shellScale = THREE.MathUtils.lerp(0.92, 1.16, trand());
          outerMask = 0.72;
          baseTint = [1.03, 0.79, 0.87];
        } else {
          // 外轮廓蕾丝冠尖层：收紧至 0.78..0.90 取消向上漂移与外翻，令梅花冠饱满不悬空
          radialMul = THREE.MathUtils.lerp(0.78, 0.90, trand());
          shellScale = THREE.MathUtils.lerp(0.72, 0.92, trand());
          outerMask = 0.96;
          baseTint = [1.06, 0.94, 0.98];
        }

        const uFib = (s + 0.5) / Math.max(1, shellCount);
        const cosPhi = THREE.MathUtils.clamp(THREE.MathUtils.lerp(-0.46, 0.92, uFib) + (trand() - 0.5) * 0.16, -0.62, 0.96);
        const sinPhi = Math.sqrt(Math.max(0.0, 1.0 - cosPhi * cosPhi));
        const theta = s * plumGoldenAngle + ci * 1.19 + seed * 0.83 + (trand() - 0.5) * 0.30;

        const ox = sinPhi * Math.cos(theta);
        const oy = cosPhi;
        const oz = sinPhi * Math.sin(theta);

        const rx = cl.r * 1.02;
        const ry = cl.r * 0.78;
        const rz = cl.r * 1.02;
        plumTmpPos.set(
          cl.cx + ox * rx * radialMul,
          cl.cy + oy * ry * radialMul,
          cl.cz + oz * rz * radialMul
        );

        // 壳面凸面顺花团切向朝外，紧裹树冠零向上漂移
        plumTmpDir.set(ox / Math.max(0.1, rx), oy / Math.max(0.1, ry), oz / Math.max(0.1, rz));
        if (plumTmpDir.lengthSq() < 1e-6) plumTmpDir.set(0, 1, 0);
        else plumTmpDir.normalize();

        plumTmpRight.crossVectors(plumWorldUp, plumTmpDir);
        if (plumTmpRight.lengthSq() < 1e-4) plumTmpRight.set(1, 0, 0);
        else plumTmpRight.normalize();
        plumTmpUp.crossVectors(plumTmpDir, plumTmpRight).normalize();

        plumTmpMat4.makeBasis(plumTmpRight, plumTmpUp, plumTmpDir);
        plumTmpQuat.setFromRotationMatrix(plumTmpMat4);
        plumTmpSpinQ.setFromAxisAngle(plumTmpDir, (trand() * 2.0 - 1.0) * 0.42);
        plumTmpQuat.premultiply(plumTmpSpinQ);

        const sw = cl.r * (1.02 + trand() * 0.22) * shellScale;
        const sh = sw * THREE.MathUtils.lerp(0.84, 1.00, trand());
        const sg = buildPlumDomeShellGeo({
          width: sw,
          height: sh,
          archU: 0.28,
          archV: 0.22,
          tileIdx: (s + ci + seed) & 3,
          flipU: trand() > 0.5,
          phase: trand(),
          outerMask,
          flutterWeight: THREE.MathUtils.lerp(0.55, 1.15, outerMask),
          tintColor: baseTint,
        });

        plumTmpMat4.compose(plumTmpPos, plumTmpQuat, plumUnitScale);
        sg.applyMatrix4(plumTmpMat4);

        // 同步变换真实曲面几何法线 aGeoNormal（供 IGN 掠射消隐使用）
        plumTmpNrmMat.getNormalMatrix(plumTmpMat4);
        const gNAttr = sg.attributes.aGeoNormal;
        const pAttr = sg.attributes.position;
        const nAttr = sg.attributes.normal;
        const cAttr = sg.attributes.color;

        for (let vi = 0; vi < pAttr.count; vi++) {
          plumTmpVec.fromBufferAttribute(gNAttr, vi).applyMatrix3(plumTmpNrmMat);
          if (plumTmpVec.lengthSq() < 1e-8) plumTmpVec.set(0, 1, 0);
          else plumTmpVec.normalize();
          gNAttr.setXYZ(vi, plumTmpVec.x, plumTmpVec.y, plumTmpVec.z);

          // 写入双层球面外法线（62% 整树大冠半球 + 38% 局部花团球面）
          const vx = pAttr.getX(vi), vy = pAttr.getY(vi), vz = pAttr.getZ(vi);
          let gx = vx - crownX, gy = (vy - crownY) + 0.55 * scale, gz = vz - crownZ;
          const gLen = Math.hypot(gx, gy, gz) || 1.0;
          gx /= gLen; gy /= gLen; gz /= gLen;

          let lx = vx - cl.cx, ly = (vy - cl.cy) + 0.22 * cl.r, lz = vz - cl.cz;
          const lLen = Math.hypot(lx, ly, lz) || 1.0;
          lx /= lLen; ly /= lLen; lz /= lLen;

          let nx = gx * 0.62 + lx * 0.38;
          let ny = gy * 0.62 + ly * 0.38;
          let nz = gz * 0.62 + lz * 0.38;
          const nLen = Math.hypot(nx, ny, nz) || 1.0;
          nx /= nLen; ny /= nLen; nz /= nLen;
          nAttr.setXYZ(vi, nx, ny, nz);

          // 径向体积 AO + 「雪压红梅」顶霜与寒梅淡绯渐层着色
          const rCrown = THREE.MathUtils.clamp(Math.hypot(vx - crownX, (vy - crownY) * 1.12, vz - crownZ) / Math.max(0.5, 2.35 * scale), 0.0, 1.0);
          const hCrown = THREE.MathUtils.clamp((vy - minCY) / crownSpanY, 0.0, 1.0);
          const aoT = THREE.MathUtils.smoothstep(rCrown * 0.48 + hCrown * 0.52, 0.0, 1.0);
          const ao = THREE.MathUtils.lerp(0.76, 1.05, aoT);

          // 朝天雪霜轻覆（ny > 0.38 且中高位花冠转为优雅雪白霜梅，下侧与中层保留红梅淡绯！）
          const snowFrost = THREE.MathUtils.smoothstep(ny, 0.36, 0.86) * THREE.MathUtils.smoothstep(hCrown, 0.32, 0.92) * (layerRoll >= 0.76 ? 0.85 : 0.56);
          const cr = THREE.MathUtils.lerp(cAttr.getX(vi) * ao * THREE.MathUtils.lerp(0.95, 1.04, hCrown), 1.07, snowFrost);
          const cg = THREE.MathUtils.lerp(cAttr.getY(vi) * ao * THREE.MathUtils.lerp(0.84, 0.98, hCrown), 1.04, snowFrost);
          const cb = THREE.MathUtils.lerp(cAttr.getZ(vi) * ao * THREE.MathUtils.lerp(0.96, 1.02, hCrown), 1.08, snowFrost);

          cAttr.setXYZ(
            vi,
            THREE.MathUtils.clamp(cr, 0.54, 1.12),
            THREE.MathUtils.clamp(cg, 0.50, 1.10),
            THREE.MathUtils.clamp(cb, 0.56, 1.12)
          );
        }

        shellParts.push(sg);
      }
    }

    const shellsGeo = tracker.geo(mergePlumGeos(shellParts, [
      { name: 'aGeoNormal', itemSize: 3, defaultVal: [0, 1, 0] },
      { name: 'aLeafMeta', itemSize: 3, defaultVal: [0.65, 0.72, 0] },
    ]));
    const shellsMesh = new THREE.Mesh(shellsGeo, plumShellMat);
    shellsMesh.castShadow = true;
    shellsMesh.receiveShadow = true;
    shellsMesh.customDepthMaterial = plumShellDepthMat;
    canopy.add(shellsMesh);

    gardenGroup.add(g);
    plumCanopies.push({ canopy, seed });
    return g;
  }

  // 古红梅位置精调：彻底避让后屋檐 (z=-7.51) 与两侧春日石灯笼，枝干自然舒展零穿模！
  createSnowPlumTree(-7.40, -10.35, 1.10, 1, 0.35);
  createSnowPlumTree(-1.40, -11.45, 1.05, 2, 1.10);
  createSnowPlumTree(8.45, -10.85, 1.10, 3, 2.25);
  createSnowPlumTree(11.85, -11.30, 1.06, 4, 0.85);

  // 两侧廊外点缀雪松（精确贴合雪坡高度）
  const snowPineL = H.createStylizedTree(tracker, { style: 'snowPine', scale: 1.05, seed: 11 });
  snowPineL.group.position.set(-13.8, sampleSnowFieldWorldY(-13.8, -11.6) - 0.04, -11.6);
  const snowPineR = H.createStylizedTree(tracker, { style: 'snowPine', scale: 1.1, seed: 17 });
  snowPineR.group.position.set(14.8, sampleSnowFieldWorldY(14.8, -12.0) - 0.04, -12.0);
  gardenGroup.add(snowPineL.group, snowPineR.group);

  // 庭院实墙脚低矮霜冬灌木（统一走 3A H.createLayeredFoliageCluster，严避 3 处镂空花格漏窗、踏脚石、水洼与石灯笼，零十字纸片！）
  const courtyardShrubs = [];
  if (typeof H.createLayeredFoliageCluster === 'function') {
    const shrubSpecs = [
      { x: -10.4, z: -12.55, style: 'frostBloom', w: 1.72, h: 0.90, d: 1.32, col: 0xebf5ff, seed: 81 },
      { x: -3.65, z: -12.85, style: 'snowPine', w: 1.62, h: 0.84, d: 1.24, col: 0xdeeeec, seed: 82 },
      { x: 3.65, z: -12.85, style: 'frostBloom', w: 1.64, h: 0.86, d: 1.24, col: 0xedf6ff, seed: 83 },
      { x: 10.2, z: -12.65, style: 'snowPine', w: 1.74, h: 0.88, d: 1.34, col: 0xe2f0ee, seed: 84 },
    ];
    for (let i = 0; i < shrubSpecs.length; i++) {
      const ss = shrubSpecs[i];
      const sh = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: ss.style,
        width: ss.w,
        height: ss.h,
        depth: ss.d,
        layers: 7,
        color: ss.col,
        swayAmp: 0.036,
        seed: ss.seed,
        withShadow: true,
      });
      sh.position.set(ss.x, sampleSnowFieldWorldY(ss.x, ss.z) - 0.06, ss.z);
      gardenGroup.add(sh);
      courtyardShrubs.push(sh);
    }
  }

  // 后廊木框格栅、旅馆两翼石砌护墙 + 真 3D 凹进百叶花窗（留出中景雪梅庭院如流动水墨画卷）
  const backTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.6, 0.68, 0.22)), darkCedarMat);
  backTransom.position.set(0, 5.05, -5.32);
  root.add(backTransom);

  // 左右翼实体半木石砌外墙 + 真 3D 凹进百叶花窗（替代单薄平面 shoji 门板）
  [-14.4, -10.9, 14.4].forEach((sx) => {
    const stoneBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.35, 1.05, 0.34)), stonePlinthMat);
    stoneBase.position.set(sx, 0.52, -5.34);
    const plasterBay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.35, 3.65, 0.28)), plasterWallMat);
    plasterBay.position.set(sx, 2.86, -5.36);
    root.add(stoneBase, plasterBay);
    buildRecessedLouverWindow({
      x: sx,
      y: 2.52,
      z: -5.22,
      rotY: 0,
      width: 1.72,
      height: 1.98,
      depth: 0.26,
      openAngle: 0.36,
      withFlowerBox: true,
    });
  });

  // ---------------------------------------------------------------------------
  // 1.5b 彻底移除左侧欧式“乐高披萨烤炉”壁炉与石烟囱（彻底解放左翼雪梅景深！），
  //      仅在右侧汤屋屋顶设一座雅致东方青瓦木构通风蒸汽气楼，温柔升腾热泉白汽！
  //      同时彻底拆除左侧重复的「霁馆」小牌及其顶部白板雨帽穿帮件！
  // ---------------------------------------------------------------------------
  const smokePuffTex = makeCanvasTex(128, 128, (g, w, h) => {
    const rg = g.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.48);
    rg.addColorStop(0.0, 'rgba(248, 250, 255, 0.72)');
    rg.addColorStop(0.45, 'rgba(224, 234, 246, 0.36)');
    rg.addColorStop(1.0, 'rgba(205, 220, 240, 0.0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
  });

  // 右侧浴房上方雅致东方青瓦木构通风蒸汽气楼 @ (12.4, 7.6, -5.6)
  const bathVentGroup = new THREE.Group();
  bathVentGroup.position.set(12.4, 7.55, -5.55);
  const ventBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.55, 0.62, 1.15)), darkCedarMat);
  ventBase.position.y = 0.31;
  [-1, 1].forEach((s) => {
    const roof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.09, 0.86)), roofSlateMat);
    roof.position.set(0, 0.74, s * 0.34);
    roof.rotation.x = s * 0.38;
    const snow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.06, 0.72)), snowGroundMat);
    snow.position.set(0, 0.80, s * 0.34);
    snow.rotation.x = s * 0.38;
    bathVentGroup.add(roof, snow);
  });
  bathVentGroup.add(ventBase);
  root.add(bathVentGroup);

  for (let i = 0; i < 10; i++) {
    const smMat = tracker.mat(new THREE.SpriteMaterial({
      map: smokePuffTex || worldTex?.glowDisc?.() || null,
      color: 0xf2f6fc,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(smMat);
    sp.position.set(12.4, 8.4, -5.55);
    root.add(sp);
    chimneySmokePuffs.push({
      sp,
      mat: smMat,
      ox: 12.4,
      oy: 8.4,
      oz: -5.55,
      phase: i / 10,
      speed: 0.14 + (i % 4) * 0.024,
      seed: 5.7 + i * 1.37,
    });
  }

  // ---------------------------------------------------------------------------
  // 1.5d 门前柴棚（单坡石板瓦劈柴棚 + 满仓堆叠圆木柴垛 + 左侧劈柴墩与锻钢板斧）
  //      前移至 (-9.55, -0.18, 5.26)，彻底脱离前檐廊、台阶路缘 (z=4.16)、前柱 (-9.2, 3.55) 与前左石灯笼！
  // ---------------------------------------------------------------------------
  const woodshedGroup = new THREE.Group();
  woodshedGroup.position.set(-9.55, -0.18, 5.26);
  woodshedGroup.rotation.y = 0.04;
  root.add(woodshedGroup);

  const wsW = 2.35;
  const wsD = 1.18;
  const wsHFront = 1.88;
  const wsHBack = 1.52;

  // 4 根杉木立柱 + 石垫脚 + 底部木枕梁 + 角隅斜撑（防潮架空柴垛）
  [
    [-wsW * 0.5, wsD * 0.5, wsHFront],
    [wsW * 0.5, wsD * 0.5, wsHFront],
    [-wsW * 0.5, -wsD * 0.5, wsHBack],
    [wsW * 0.5, -wsD * 0.5, wsHBack],
  ].forEach(([px, pz, ph]) => {
    const pad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.16, 0.11, 8)), stonePlinthMat);
    pad.position.set(px, 0.055, pz);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, ph, 0.13)), darkCedarMat);
    post.position.set(px, ph * 0.5 + 0.06, pz);
    post.castShadow = true;
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.075, 0.075)), agedBeamMat);
    brace.position.set(px - Math.sign(px) * 0.14, ph - 0.14, pz);
    brace.rotation.z = Math.sign(px) * 0.72;
    woodshedGroup.add(pad, post, brace);
  });

  // 柴棚两侧通风木板条围栏与斜撑木臂
  [-wsW * 0.5, wsW * 0.5].forEach((sx) => {
    for (let r = 0; r < 5; r++) {
      const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.12, wsD - 0.1)), warmWoodMat);
      slat.position.set(sx, 0.26 + r * 0.27, 0);
      woodshedGroup.add(slat);
    }
    const sideTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.12, wsD + 0.45)), agedBeamMat);
    sideTop.position.set(sx, (wsHFront + wsHBack) * 0.5 + 0.08, 0);
    sideTop.rotation.x = Math.atan2(wsHFront - wsHBack, wsD);
    woodshedGroup.add(sideTop);
  });
  // 背板透气横条 + 底部防潮双枕木
  for (let r = 0; r < 4; r++) {
    const bSlat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wsW - 0.1, 0.14, 0.045)), warmWoodMat);
    bSlat.position.set(0, 0.28 + r * 0.32, -wsD * 0.5);
    woodshedGroup.add(bSlat);
  }
  [-0.32, 0.32].forEach((rz) => {
    const sleeper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wsW - 0.14, 0.1, 0.12)), agedBeamMat);
    sleeper.position.set(0, 0.11, rz);
    woodshedGroup.add(sleeper);
  });

  // 柴棚单坡石板瓦顶 + 外露椽头 + 蓬松积雪顶盖 + 檐口晶莹小冰凌
  const shedRoofAng = Math.atan2(wsHFront - wsHBack, wsD);
  const shedRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wsW + 0.54, 0.11, wsD + 0.66)), roofSlateMat);
  shedRoof.position.set(0, (wsHFront + wsHBack) * 0.5 + 0.18, 0.04);
  shedRoof.rotation.x = shedRoofAng;
  const shedSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wsW + 0.42, 0.09, wsD + 0.48)), snowGroundMat);
  shedSnow.position.set(0, (wsHFront + wsHBack) * 0.5 + 0.27, 0.04);
  shedSnow.rotation.x = shedRoofAng;
  woodshedGroup.add(shedRoof, shedSnow);

  for (let r = 0; r < 7; r++) {
    const rx = -wsW * 0.5 + (r / 6) * wsW;
    const rft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.085, wsD + 0.62)), carvedOakMat);
    rft.position.set(rx, (wsHFront + wsHBack) * 0.5 + 0.1, 0.04);
    rft.rotation.x = shedRoofAng;
    woodshedGroup.add(rft);
  }
  // 檐口晶莹冰柱（6 枚）
  const icicleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8f0ff,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.18,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.84,
  }));
  for (let ic = 0; ic < 6; ic++) {
    const icH = 0.14 + (ic % 3) * 0.07;
    const ice = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, icH, 5)), icicleMat);
    ice.position.set(-wsW * 0.44 + (ic / 5) * wsW * 0.88, wsHFront + 0.12 - icH * 0.5, wsD * 0.5 + 0.3);
    ice.rotation.x = Math.PI;
    woodshedGroup.add(ice);
  }

  // 满仓堆叠劈柴圆木（InstancedMesh 64 根：深棕树皮侧壁 + 浅暖年轮端面）
  const logBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3c26,
    roughness: 0.88,
    ...pbrMatChannels(pbrWalnut, 1, 1, 0.8, 0.8, libBark?.normalMap, libBark?.roughnessMap),
  }));
  const logEndMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe4c694,
    roughness: 0.72,
    ...pbrMatChannels(pbrWalnut, 1, 1, 0.4, 0.4),
  }));
  const logCylGeo = tracker.geo(new THREE.CylinderGeometry(0.082, 0.088, 0.86, 7));
  logCylGeo.rotateX(Math.PI * 0.5);
  const logCount = 64;
  const logInst = new THREE.InstancedMesh(logCylGeo, [logBarkMat, logEndMat, logEndMat], logCount);
  let logIdx = 0;
  for (let row = 0; row < 6 && logIdx < logCount; row++) {
    const cols = row % 2 === 0 ? 11 : 10;
    for (let col = 0; col < cols && logIdx < logCount; col++) {
      const lx = -wsW * 0.43 + (col + (row % 2) * 0.5) * (wsW * 0.86 / 10.6);
      const ly = 0.24 + row * 0.155;
      const lz = (rand() - 0.5) * 0.09;
      dummy.position.set(lx, ly, lz);
      dummy.rotation.set(0, (rand() - 0.5) * 0.06, rand() * Math.PI * 2);
      const s = 0.86 + rand() * 0.24;
      dummy.scale.set(s, s, 0.94 + rand() * 0.12);
      dummy.updateMatrix();
      logInst.setMatrixAt(logIdx++, dummy.matrix);
    }
  }
  logInst.instanceMatrix.needsUpdate = true;
  woodshedGroup.add(logInst);

  // 柴棚左侧老橡木劈柴墩 + 斜嵌其上的锻钢板斧（迁至柴棚左侧，彻底远离 hero 左下角取景框！）
  const stump = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.54, 10)), [logBarkMat, logEndMat, logEndMat]);
  stump.position.set(-wsW * 0.5 - 0.42, 0.27, 0.20);
  const axeGroup = new THREE.Group();
  axeGroup.position.set(-wsW * 0.5 - 0.40, 0.56, 0.20);
  axeGroup.rotation.set(0.10, -0.28, 0.42);
  const axeHead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.14, 0.045)), ironMat);
  axeHead.position.set(0, 0.02, 0);
  const axeHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.68, 7)), warmWoodMat);
  axeHandle.position.set(-0.26, 0.24, 0);
  axeHandle.rotation.z = 0.82;
  axeGroup.add(axeHead, axeHandle);
  woodshedGroup.add(stump, axeGroup);

  // ---------------------------------------------------------------------------
  // 1.6 五大核心叙事主体建筑群
  // ---------------------------------------------------------------------------

  // ① 堂前正中（x: 0, z: -4.85）：素雅雪瓷漆喰/竖向桧木羽目板和纸格栅神龛 + 解放净空「霁馆」大匾 + 高精「静水映霜」立轴 + 冰裂青瓷梅瓶与须弥座铜香炉
  const shrineGroup = new THREE.Group();
  shrineGroup.position.set(0, 0, -4.85);
  root.add(shrineGroup);

  // 神龛正后方背景壁：彻底告别高频杂乱欧式都铎斜叉墙！
  // 下段竖向桧木羽目板护墙（y: 0..1.16）+ 上段清雅雪瓷暖白漆喰主壁（凸显主角与水墨立轴！）
  const alcoveBackUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.9, 4.05, 0.24)), plasterWallMat);
  alcoveBackUpper.position.set(0, 3.18, -0.28);
  const alcoveWainscot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.88, 1.18, 0.28)), hinokiPanelMat);
  alcoveWainscot.position.set(0, 0.59, -0.26);
  const alcoveChairRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.92, 0.075, 0.32)), darkCedarMat);
  alcoveChairRail.position.set(0, 1.19, -0.24);
  shrineGroup.add(alcoveBackUpper, alcoveWainscot, alcoveChairRail);

  // 左右两侧对称嵌设温润雪瓷和纸细格装饰壁窗（轻雅留白，绝不抢中央水墨立轴风头）
  const quietShojiTex = makeCanvasTex(256, 512, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#f4f6f9');
    bg.addColorStop(1, '#ebe8df');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(116, 86, 58, 0.42)';
    g.lineWidth = 3;
    for (let x = 0; x <= w; x += 42) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 56) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#5a3d28';
    g.lineWidth = 10;
    g.strokeRect(5, 5, w - 10, h - 10);
  });
  const quietShojiMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: quietShojiTex,
    roughness: 0.84,
    metalness: 0.01,
  }));
  [-2.22, 2.22].forEach((sx) => {
    const panel = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.38, 1.92)), quietShojiMat);
    panel.position.set(sx, 2.28, -0.15);
    shrineGroup.add(panel);
  });

  // 神龛左右对称「霁馆霜月仙鹤」漆木鎏金家纹徽匾（同高 y = 4.18 呼应正中「霁馆」金匾，距主匾净空 0.38m 绝不挡字牌！）
  const shrineCrestFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: jikanCrestTex || quietShojiTex,
    ...(jikanCrestNormal ? { normalMap: jikanCrestNormal, normalScale: new THREE.Vector2(0.40, 0.40) } : {}),
    ...(jikanCrestRough ? { roughnessMap: jikanCrestRough } : {}),
    color: 0xffffff,
    emissive: new THREE.Color(0xf7ead2),
    emissiveMap: jikanCrestTex || quietShojiTex,
    emissiveIntensity: 0.24,
    roughness: 0.48,
    metalness: 0.14,
  }));
  const crestFrameOuterW = 0.78;
  const crestFrameBorder = 0.052;
  const crestFaceSize = crestFrameOuterW - crestFrameBorder * 2;
  const crestOuterShape = new THREE.Shape();
  const chf = crestFrameOuterW * 0.5;
  crestOuterShape.moveTo(-chf, -chf);
  crestOuterShape.lineTo(chf, -chf);
  crestOuterShape.lineTo(chf, chf);
  crestOuterShape.lineTo(-chf, chf);
  crestOuterShape.closePath();
  const crestHole = new THREE.Path();
  const cih = crestFaceSize * 0.5;
  crestHole.moveTo(-cih, -cih);
  crestHole.lineTo(cih, -cih);
  crestHole.lineTo(cih, cih);
  crestHole.lineTo(-cih, cih);
  crestHole.closePath();
  crestOuterShape.holes.push(crestHole);
  const shrineCrestFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(crestOuterShape, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  }));
  const shrineCrestBackGeo = tracker.geo(new THREE.BoxGeometry(crestFrameOuterW - 0.02, crestFrameOuterW - 0.02, 0.020));
  const shrineCrestTrimGeo = tracker.geo(new THREE.BoxGeometry(crestFaceSize + 0.018, crestFaceSize + 0.018, 0.026));
  const shrineCrestFaceGeo = tracker.geo(new THREE.PlaneGeometry(crestFaceSize, crestFaceSize));
  const crestCornerBarH = tracker.geo(new THREE.BoxGeometry(0.11, 0.024, 0.058));
  const crestCornerBarV = tracker.geo(new THREE.BoxGeometry(0.024, 0.11, 0.058));

  [-2.36, 2.36].forEach((cx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 4.18, -0.158);
    const frameMesh = new THREE.Mesh(shrineCrestFrameGeo, agedBeamMat);
    frameMesh.castShadow = true;
    const backSlab = new THREE.Mesh(shrineCrestBackGeo, darkCedarMat);
    backSlab.position.z = 0.012;
    const goldInlay = new THREE.Mesh(shrineCrestTrimGeo, brassMat);
    goldInlay.position.z = 0.022;
    const faceMesh = new THREE.Mesh(shrineCrestFaceGeo, shrineCrestFaceMat);
    faceMesh.position.z = 0.0365;
    cg.add(frameMesh, backSlab, goldInlay, faceMesh);
    // 四角 L 形暗铜护角包边（典雅方正东方漆木工艺，绝不圆框套圆框）
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      const bh = new THREE.Mesh(crestCornerBarH, brassMat);
      bh.position.set(sx * (chf - 0.048), sy * (chf - 0.006), 0.026);
      const bv = new THREE.Mesh(crestCornerBarV, brassMat);
      bv.position.set(sx * (chf - 0.006), sy * (chf - 0.048), 0.026);
      cg.add(bh, bv);
    });
    shrineGroup.add(cg);
  });

  // 木雕须弥座线脚地台与供案（阶梯束腰 + 卷云翘头案面 + 镂空牙板 + 暗铜包角）
  const daisLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.74, 0.14, 1.28)), agedBeamMat);
  daisLower.position.set(0, 0.07, 0.34);
  const daisUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.52, 0.14, 1.14)), darkCedarMat);
  daisUpper.position.set(0, 0.21, 0.32);
  const daisLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.62, 0.036, 1.20)), carvedOakMat);
  daisLip.position.set(0, 0.29, 0.32);
  shrineGroup.add(daisLower, daisUpper, daisLip);

  // 须弥座木雕供案（顶面高度精准维持在 y = 0.84，与两侧烛台及花瓶精准坐落零悬浮！）
  const altarBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.64, 0.10, 0.72)), agedBeamMat);
  altarBase.position.set(0, 0.34, 0.24);
  const altarWaist = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.30, 0.58)), darkCedarMat);
  altarWaist.position.set(0, 0.54, 0.24);
  const altarShoulder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.54, 0.08, 0.66)), carvedOakMat);
  altarShoulder.position.set(0, 0.72, 0.24);
  const altarTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.075, 0.74)), agedBeamMat);
  altarTop.position.set(0, 0.805, 0.24);
  const altarTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.44, 0.024, 0.62)), brassMat);
  altarTrim.position.set(0, 0.68, 0.24);
  // 两侧卷云翘头案耳
  [-1.40, 1.40].forEach((ex) => {
    const ear = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.13, 0.74)), agedBeamMat);
    ear.position.set(ex, 0.84, 0.24);
    ear.rotation.z = ex < 0 ? 0.24 : -0.24;
    shrineGroup.add(ear);
  });
  shrineGroup.add(altarBase, altarWaist, altarShoulder, altarTop, altarTrim);

  // 高精重绘雪梅素月水墨立轴（768x1536：宣纸纤维 + 浓淡墨韵远山 + 虬曲枯笔老梅枝 + 多瓣层次红梅 + 银月霜花 + 宋锦天地头 + 白玉轴头，严守零文字规范！）
  const scrollTex = makeCanvasTex(768, 1536, (g, w, h) => {
    // 1. 宋锦天地头装裱（淡冰青灰宋锦 + 暗回纹 + 惊燕淡金细边）
    const mountG = g.createLinearGradient(0, 0, 0, h);
    mountG.addColorStop(0, '#c8d1d9');
    mountG.addColorStop(0.16, '#d6dce0');
    mountG.addColorStop(0.84, '#d3d7d9');
    mountG.addColorStop(1, '#c2cbd4');
    g.fillStyle = mountG;
    g.fillRect(0, 0, w, h);

    // 宋锦织纹
    g.strokeStyle = 'rgba(92, 112, 134, 0.13)';
    g.lineWidth = 1.5;
    for (let y = 12; y < h; y += 22) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }
    for (let x = 16; x < w; x += 28) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke();
      g.beginPath(); g.moveTo(x, h - 128); g.lineTo(x, h); g.stroke();
    }

    // 隔水锦绫与淡金包边
    g.fillStyle = '#ddd3be';
    g.fillRect(34, 116, w - 68, h - 232);
    g.strokeStyle = '#9a8052';
    g.lineWidth = 5;
    g.strokeRect(34, 116, w - 68, h - 232);
    g.strokeStyle = 'rgba(196, 162, 98, 0.65)';
    g.lineWidth = 2;
    g.strokeRect(48, 132, w - 96, h - 264);

    // 2. 高精古宣纸画芯与纤维肌理
    const px0 = 58, py0 = 142, pw = w - 116, ph = h - 284;
    const paperG = g.createLinearGradient(0, py0, 0, py0 + ph);
    paperG.addColorStop(0, '#f8f4e9');
    paperG.addColorStop(0.55, '#f2ebdc');
    paperG.addColorStop(1, '#e8dec7');
    g.fillStyle = paperG;
    g.fillRect(px0, py0, pw, ph);

    g.save();
    g.beginPath();
    g.rect(px0, py0, pw, ph);
    g.clip();

    // 细腻宣纸纤维丝与古宣淡斑
    for (let i = 0; i < 1200; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(255,254,248,0.34)' : 'rgba(140,124,96,0.06)';
      g.fillRect(px0 + rand() * pw, py0 + rand() * ph, 8 + rand() * 34, 1.3);
    }

    // 3. 多层浓淡墨韵晕染远山与云雾留白
    const drawInkMountain = (pts, topCol, botCol) => {
      const mg = g.createLinearGradient(0, 740, 0, 1200);
      mg.addColorStop(0, topCol);
      mg.addColorStop(1, botCol);
      g.fillStyle = mg;
      g.beginPath();
      g.moveTo(px0, py0 + ph);
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) g.lineTo(pts[0][0], pts[0][1]);
        else {
          const prev = pts[i - 1];
          const cur = pts[i];
          g.quadraticCurveTo((prev[0] + cur[0]) * 0.5, prev[1] - 28, cur[0], cur[1]);
        }
      }
      g.lineTo(px0 + pw, py0 + ph);
      g.closePath();
      g.fill();
    };
    drawInkMountain(
      [[px0, 930], [220, 790], [385, 865], [565, 755], [px0 + pw, 880]],
      'rgba(62, 84, 108, 0.24)', 'rgba(236, 228, 210, 0.02)'
    );
    drawInkMountain(
      [[px0, 1030], [180, 945], [330, 995], [520, 895], [px0 + pw, 985]],
      'rgba(46, 62, 82, 0.34)', 'rgba(232, 222, 200, 0.06)'
    );

    // 柔和静水霜溪墨波与倒影留白
    for (let r = 0; r < 11; r++) {
      const wy = 1090 + r * 26;
      g.strokeStyle = `rgba(56, 78, 102, ${0.26 - r * 0.016})`;
      g.lineWidth = 2.6 - r * 0.12;
      g.beginPath();
      g.moveTo(px0 + 36 + (r % 3) * 28, wy);
      g.bezierCurveTo(w * 0.36, wy - 8, w * 0.64, wy + 9, px0 + pw - 36 - (r % 2) * 30, wy - 2);
      g.stroke();
    }

    // 4. 虬曲苍劲枯笔老梅枝（多层飞白笔触 + 浓墨老结 + 细梢）
    const drawBrushBranch = (pts, wStart, wEnd) => {
      const steps = 42;
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const interp = (t) => {
          const mt = 1 - t;
          const x = mt * mt * mt * pts[0][0] + 3 * mt * mt * t * pts[1][0] + 3 * mt * t * t * pts[2][0] + t * t * t * pts[3][0];
          const y = mt * mt * mt * pts[0][1] + 3 * mt * mt * t * pts[1][1] + 3 * mt * t * t * pts[2][1] + t * t * t * pts[3][1];
          return [x, y];
        };
        const a = interp(t0);
        const b = interp(t1);
        const lw = wStart + (wEnd - wStart) * t0;
        g.strokeStyle = i % 5 === 0 ? 'rgba(42, 32, 28, 0.72)' : '#231b18';
        g.lineWidth = lw;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
        g.stroke();
        // 枯笔飞白高光丝
        if (lw > 6 && i % 2 === 0) {
          g.strokeStyle = 'rgba(244, 238, 224, 0.24)';
          g.lineWidth = lw * 0.24;
          g.beginPath();
          g.moveTo(a[0] + 1.5, a[1] - 1.5);
          g.lineTo(b[0] + 1.5, b[1] - 1.5);
          g.stroke();
        }
      }
    };
    // 老干从右壁虬曲横斜探入
    drawBrushBranch([[px0 + pw + 10, 470], [600, 490], [510, 585], [390, 685]], 24, 9);
    // 上挑刚劲主枝
    drawBrushBranch([[568, 520], [520, 420], [472, 358], [385, 295]], 13, 4.5);
    // 下垂写意侧枝
    drawBrushBranch([[465, 622], [420, 695], [358, 760], [292, 835]], 10, 3.2);
    // 细韧小梢
    drawBrushBranch([[495, 398], [548, 336], [596, 296], [648, 268]], 6.5, 2.2);
    drawBrushBranch([[420, 665], [475, 725], [528, 760], [584, 795]], 6.0, 2.0);
    drawBrushBranch([[442, 340], [390, 368], [344, 412], [308, 452]], 5.5, 2.0);

    // 苍墨苔点
    for (let m = 0; m < 18; m++) {
      g.fillStyle = 'rgba(28, 24, 22, 0.65)';
      g.beginPath();
      g.ellipse(420 + rand() * 240, 340 + rand() * 340, 3 + rand() * 4, 2 + rand() * 2.5, rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }

    // 5. 多瓣层次红梅花簇（5 瓣渐变茜红朱砂花瓣 + 金黄细花蕊 + 墨绿萼片 + 枝头点雪）
    const drawPlumBlossom = (cx, cy, r, rot, pale = false) => {
      for (let p = 0; p < 5; p++) {
        const a = rot + (p / 5) * Math.PI * 2;
        const bx = cx + Math.cos(a) * r * 0.60;
        const by = cy + Math.sin(a) * r * 0.60;
        const pg = g.createRadialGradient(bx - r * 0.12, by - r * 0.12, 1, bx, by, r * 0.68);
        if (pale) {
          pg.addColorStop(0, '#ffe4ec');
          pg.addColorStop(0.55, '#f47290');
          pg.addColorStop(1, 'rgba(190, 24, 60, 0.78)');
        } else {
          pg.addColorStop(0, '#fb7185');
          pg.addColorStop(0.58, '#be123c');
          pg.addColorStop(1, 'rgba(136, 19, 55, 0.85)');
        }
        g.fillStyle = pg;
        g.beginPath();
        g.ellipse(bx, by, r * 0.54, r * 0.45, a, 0, Math.PI * 2);
        g.fill();
      }
      // 花心暗红与金黄细须蕊
      g.fillStyle = '#881337';
      g.beginPath(); g.arc(cx, cy, r * 0.22, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#fde68a';
      g.lineWidth = 1.4;
      for (let st = 0; st < 7; st++) {
        const sa = rot + (st / 7) * Math.PI * 2;
        const sx = cx + Math.cos(sa) * r * 0.42;
        const sy = cy + Math.sin(sa) * r * 0.42;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(sx, sy); g.stroke();
        g.fillStyle = '#fef3c7';
        g.beginPath(); g.arc(sx, sy, 2.0, 0, Math.PI * 2); g.fill();
      }
    };

    const blossoms = [
      [392, 682, 24, 0.2, false], [442, 646, 28, 0.9, true], [496, 594, 22, 1.4, false],
      [554, 535, 25, 0.5, true], [608, 488, 20, 1.1, false],
      [482, 382, 26, 0.3, false], [435, 336, 22, 1.2, true], [388, 298, 18, 0.7, false],
      [548, 338, 20, 0.6, true], [602, 294, 17, 1.5, false], [644, 270, 14, 0.4, true],
      [364, 756, 22, 1.0, true], [312, 818, 18, 0.2, false], [488, 738, 21, 0.8, false],
      [548, 774, 17, 1.3, true], [344, 412, 19, 0.5, true], [312, 448, 15, 1.1, false],
    ];
    blossoms.forEach(([bx, by, br, brot, pale]) => drawPlumBlossom(bx, by, br, brot, pale));

    // 点缀未绽红萼花苞与雪霜微白点
    [[424, 280], [516, 368], [626, 326], [336, 782], [572, 792], [362, 648]].forEach(([bx, by]) => {
      g.fillStyle = '#9f1239';
      g.beginPath(); g.ellipse(bx, by, 7, 5, 0.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.65)';
      g.beginPath(); g.arc(bx - 2, by - 2, 2.2, 0, Math.PI * 2); g.fill();
    });

    // 6. 左上素淡寒月光晕与飘落红梅瓣（纯水墨意境，零文字）
    const moonG = g.createRadialGradient(212, 340, 12, 212, 340, 118);
    moonG.addColorStop(0, 'rgba(255, 253, 245, 0.92)');
    moonG.addColorStop(0.55, 'rgba(226, 236, 244, 0.42)');
    moonG.addColorStop(1, 'rgba(226, 236, 244, 0.0)');
    g.fillStyle = moonG;
    g.beginPath();
    g.arc(212, 340, 118, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(130, 148, 168, 0.28)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(212, 340, 74, 0, Math.PI * 2);
    g.stroke();

    // 几瓣随风飘落的淡红梅瓣
    [[236, 520, 0.4], [190, 610, -0.5], [254, 690, 0.8], [162, 740, -0.3]].forEach(([px, py, prot]) => {
      g.save();
      g.translate(px, py);
      g.rotate(prot);
      g.fillStyle = 'rgba(206, 54, 88, 0.72)';
      g.beginPath();
      g.ellipse(0, 0, 11, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    });

    // 7. 纯几何朱红梅花图案闲章（零文字）
    g.fillStyle = '#b42318';
    g.fillRect(184, 868, 54, 54);
    g.strokeStyle = '#f8f2e4';
    g.lineWidth = 2.6;
    g.strokeRect(189, 873, 44, 44);
    g.fillStyle = '#fbf6ea';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 - Math.PI * 0.5;
      g.beginPath();
      g.arc(211 + Math.cos(a) * 10, 895 + Math.sin(a) * 10, 5.2, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#b42318';
    g.beginPath();
    g.arc(211, 895, 3.6, 0, Math.PI * 2);
    g.fill();

    g.restore();
  });

  const scrollMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.52, 2.72)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: scrollTex, roughness: 0.80, metalness: 0.01 }))
  );
  scrollMesh.position.set(0, 2.38, -0.14);
  const scrollRollerTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 1.66, 12)), agedBeamMat);
  scrollRollerTop.rotation.z = Math.PI * 0.5;
  scrollRollerTop.position.set(0, 3.74, -0.12);
  const scrollRollerBot = scrollRollerTop.clone();
  scrollRollerBot.position.y = 1.02;
  // 温润雪瓷白玉轴头 + 细铜挂绳
  const jadeCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0xecf4f8, roughness: 0.20, clearcoat: 0.80 }));
  [-0.86, 0.86].forEach((jx) => {
    const capT = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.08, 12)), jadeCapMat);
    capT.rotation.z = Math.PI * 0.5;
    capT.position.set(jx, 3.74, -0.12);
    const capB = capT.clone();
    capB.position.y = 1.02;
    shrineGroup.add(capT, capB);
  });
  shrineGroup.add(scrollMesh, scrollRollerTop, scrollRollerBot);

  // 重塑宋式冰裂青瓷梅瓶（LatheGeometry + 冰裂开片釉纹理）+ TubeGeometry 曲折老梅枝 + 16 朵立体五瓣红梅花簇（告别塑料红球！）
  const celadonCrackleTex = makeCanvasTex(256, 256, (g, w, h) => {
    const cg = g.createLinearGradient(0, 0, 0, h);
    cg.addColorStop(0, '#c8dfd8');
    cg.addColorStop(0.48, '#a4c8be');
    cg.addColorStop(1, '#7ea89e');
    g.fillStyle = cg;
    g.fillRect(0, 0, w, h);
    // 金丝铁线冰裂开片纹
    g.strokeStyle = 'rgba(72, 92, 86, 0.36)';
    g.lineWidth = 1.1;
    for (let i = 0; i < 46; i++) {
      const sx = rand() * w, sy = rand() * h;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (rand() - 0.5) * 48, sy + (rand() - 0.5) * 48);
      g.lineTo(sx + (rand() - 0.5) * 64, sy + (rand() - 0.5) * 64);
      g.stroke();
    }
  }, { repeat: true, rx: 1, ry: 1 });
  const celadonVaseMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: celadonCrackleTex,
    color: 0xd8eee8,
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14,
  }));

  const vaseGroup = new THREE.Group();
  vaseGroup.position.set(-1.06, 0.84, 0.24);
  shrineGroup.add(vaseGroup);

  // 雕木花瓶底座托
  const vaseStand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.13, 0.045, 16)), agedBeamMat);
  vaseStand.position.y = 0.022;
  // 宋式梅瓶经典丰肩敛腹曲线
  const meipingProfile = [
    new THREE.Vector2(0.002, 0.04),
    new THREE.Vector2(0.078, 0.04),
    new THREE.Vector2(0.088, 0.10),
    new THREE.Vector2(0.118, 0.22),
    new THREE.Vector2(0.152, 0.36),
    new THREE.Vector2(0.146, 0.44),
    new THREE.Vector2(0.086, 0.51),
    new THREE.Vector2(0.044, 0.54),
    new THREE.Vector2(0.056, 0.58),
    new THREE.Vector2(0.048, 0.59),
  ];
  const vaseMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(meipingProfile, 24)), celadonVaseMat);
  vaseMesh.castShadow = true;
  vaseGroup.add(vaseStand, vaseMesh);

  // 3 支曲折苍劲老梅枝（TubeGeometry）
  const vaseBranchSpecs = [
    [[0, 0.52, 0], [0.08, 0.78, 0.03], [0.24, 0.98, 0.06], [0.36, 1.16, 0.02]],
    [[0, 0.52, 0], [-0.07, 0.76, -0.02], [-0.22, 0.92, 0.04], [-0.30, 1.04, 0.08]],
    [[0.07, 0.76, 0.03], [-0.02, 0.96, -0.04], [0.06, 1.18, -0.02]],
  ];
  const vaseBlossomAnchors = [];
  vaseBranchSpecs.forEach((arr, bIdx) => {
    const pts = arr.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(pts);
    vaseGroup.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(curve, 12, bIdx === 0 ? 0.014 : 0.010, 6, false)),
      plumBarkMat
    ));
    for (let k = 1; k <= 5; k++) {
      const p = curve.getPointAt(0.32 + (k / 5) * 0.66);
      vaseBlossomAnchors.push([p.x, p.y, p.z, 0.030 + (k % 2) * 0.010, bIdx * 1.3 + k]);
    }
  });

  // 立体五瓣层次红梅花簇 + 淡金花蕊（彻底取代塑料红球！）
  const petalRedMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc81e46, emissive: 0x580c22, emissiveIntensity: 0.14, roughness: 0.55 }));
  const petalPinkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf47292, emissive: 0x6b152d, emissiveIntensity: 0.12, roughness: 0.55 }));
  const stamenGoldMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.45 }));
  const microPetalGeo = tracker.geo(new THREE.SphereGeometry(0.018, 7, 6));
  microPetalGeo.scale(1.15, 0.42, 0.88);
  const microCoreGeo = tracker.geo(new THREE.SphereGeometry(0.008, 6, 6));

  vaseBlossomAnchors.forEach(([bx, by, bz, sc, rot], idx) => {
    const fg = new THREE.Group();
    fg.position.set(bx, by, bz);
    fg.rotation.set(0.55 + (idx % 3) * 0.25, rot, (idx % 2 === 0 ? 1 : -1) * 0.35);
    const pMat = idx % 2 === 0 ? petalRedMat : petalPinkMat;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(microPetalGeo, pMat);
      pet.position.set(Math.cos(a) * 0.018, 0.004, Math.sin(a) * 0.018);
      pet.rotation.y = -a;
      fg.add(pet);
    }
    const core = new THREE.Mesh(microCoreGeo, stamenGoldMat);
    core.position.y = 0.008;
    fg.add(core);
    fg.scale.setScalar(sc / 0.032);
    vaseGroup.add(fg);
  });

  // 供案正中：三足双耳精铸古铜宣德香炉 + 三炷暗香
  const censerGroup = new THREE.Group();
  censerGroup.position.set(0, 0.84, 0.26);
  const bronzeAgedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c5b34,
    roughness: 0.42,
    metalness: 0.76,
    ...pbrMatChannels(pbrIron, 2, 2, 0.35, 0.35),
  }));
  const censerProfile = [
    new THREE.Vector2(0.002, 0.03),
    new THREE.Vector2(0.088, 0.035),
    new THREE.Vector2(0.132, 0.095),
    new THREE.Vector2(0.126, 0.165),
    new THREE.Vector2(0.106, 0.195),
    new THREE.Vector2(0.124, 0.212),
    new THREE.Vector2(0.108, 0.216),
    new THREE.Vector2(0.096, 0.175),
    new THREE.Vector2(0.002, 0.175),
  ];
  censerGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(censerProfile, 22)), bronzeAgedMat));
  // 三乳足
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.014, 0.055, 8)), bronzeAgedMat);
    foot.position.set(Math.cos(a) * 0.082, 0.025, Math.sin(a) * 0.082);
    censerGroup.add(foot);
  }
  // 双桥耳
  [-0.128, 0.128].forEach((ex) => {
    const ear = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.009, 6, 12, Math.PI)), bronzeAgedMat);
    ear.position.set(ex, 0.192, 0);
    ear.rotation.z = ex < 0 ? Math.PI * 0.42 : -Math.PI * 0.42;
    censerGroup.add(ear);
  });
  // 炉内细腻香灰与三炷微红暗香
  const incenseAsh = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.098, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbcb6aa, roughness: 0.96 }))
  );
  incenseAsh.rotation.x = -Math.PI * 0.5;
  incenseAsh.position.y = 0.184;
  censerGroup.add(incenseAsh);
  [-0.024, 0, 0.024].forEach((ix, k) => {
    const stick = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.003, 0.003, 0.16, 5)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6c4c34, roughness: 0.85 }))
    );
    stick.position.set(ix, 0.255, (k - 1) * 0.008);
    stick.rotation.z = ix * 2.2;
    const tip = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.0055, 6, 6)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xff6b35 }))
    );
    tip.position.set(ix - Math.sin(ix * 2.2) * 0.08, 0.335, (k - 1) * 0.008);
    censerGroup.add(stick, tip);
  });
  shrineGroup.add(censerGroup);

  // 两侧车削古铜烛台与白蜡烛（焰心精准对齐 props.js 柔美泪滴暖焰替身 @ (±0.36, 1.095, -4.55)！）
  const candleStickProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.052, 0.025),
    new THREE.Vector2(0.022, 0.045),
    new THREE.Vector2(0.016, 0.115),
    new THREE.Vector2(0.046, 0.132),
    new THREE.Vector2(0.042, 0.145),
    new THREE.Vector2(0.002, 0.142),
  ];
  const candleStickGeo = tracker.geo(new THREE.LatheGeometry(candleStickProfile, 16));
  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.62 }));
  const shrineCandles = [];
  [-0.64, 0.64].forEach((cx) => {
    const stick = new THREE.Mesh(candleStickGeo, brassMat);
    stick.position.set(cx, 0.84, 0.30);
    const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.115, 10)), waxMat);
    wax.position.set(cx, 1.038, 0.30);
    const fl = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.032, 0.11, 7)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf7a }))
    );
    fl.position.set(cx, 1.15, 0.30);
    shrineGroup.add(stick, wax, fl);
    shrineCandles.push(fl);
  });

  // ② 左侧演武区（x: -6.2, z: -3.6）：四拼竹缝竹剑架 + 镂空精雕胡桃木四足几「乌木鞘铁剑」（清除神秘黑方块箱！）
  const shinaiBambooTex = makeCanvasTex(128, 512, (g, w, h) => {
    g.fillStyle = '#ddc484';
    g.fillRect(0, 0, w, h);
    // 四拼竹片清晰纵缝与细微竹节横纹
    for (let s = 0; s < 4; s++) {
      const sx = (s / 4) * w;
      const tone = (s % 2 === 0) ? 'rgba(255,244,205,0.16)' : 'rgba(138,108,52,0.12)';
      g.fillStyle = tone;
      g.fillRect(sx + 2, 0, w / 4 - 4, h);
      g.fillStyle = 'rgba(54,38,18,0.68)';
      g.fillRect(sx, 0, 2.6, h);
    }
    // 几道细竹节横线
    g.fillStyle = 'rgba(92,68,34,0.34)';
    [96, 232, 368].forEach((ny) => g.fillRect(0, ny, w, 3));
  });
  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shinaiBambooTex,
    color: 0xe6d298,
    roughness: 0.50,
    metalness: 0.04,
  }));
  const gripWrapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4eee1, roughness: 0.86 }));
  const leatherGuardMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3621, roughness: 0.72 }));

  function createShinaiMesh() {
    const sg = new THREE.Group();
    const blade = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.023, 0.032, 1.48, 12)), bambooMat);
    blade.position.y = 0.96;
    const handle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.033, 0.036, 0.44, 10)), gripWrapMat);
    handle.position.y = 0.08;
    const guard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.092, 0.024, 14)), leatherGuardMat);
    guard.position.y = 0.31;
    // 细竹剑中结皮带（Nakayui）、剑先皮套（Sakigawa）与紧绷细弦（Tsuru）
    const midKnot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.031, 0.031, 0.068, 10)), gripWrapMat);
    midKnot.position.y = 1.15;
    const tipCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.028, 0.11, 10)), gripWrapMat);
    tipCap.position.y = 1.72;
    const tsuruCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 1.44, 5)), gripWrapMat);
    tsuruCord.position.set(0, 1.00, 0.032);
    sg.add(blade, handle, guard, midKnot, tipCap, tsuruCord);
    return sg;
  }

  const shinaiRack = new THREE.Group();
  shinaiRack.name = 'jikan_standing_shinai_rack';
  shinaiRack.position.set(-6.2, 0, -3.65);
  root.add(shinaiRack);

  [-1.15, 1.15].forEach((rx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 1.45, 0.13)), darkCedarMat);
    post.position.set(rx, 0.72, 0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.10, 0.64)), agedBeamMat);
    foot.position.set(rx, 0.05, 0);
    shinaiRack.add(post, foot);
  });
  // 底部深棕横木托槽（顶面精确在 y = 0.285，前探托板 z ∈ [-0.04, +0.20] + 前缘防滑挡条，稳稳托住 6 把竹剑底端！）
  const railBottom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.09, 0.24)), carvedOakMat);
  railBottom.position.set(0, 0.24, 0.08);
  const railBottomLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.036, 0.026)), darkCedarMat);
  railBottomLip.position.set(0, 0.303, 0.187);
  // 上部深棕横木靠栏（y = 1.24, 前缘 z = +0.06，供 6 把竹剑上段自然斜靠不穿模）
  const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.09, 0.12)), carvedOakMat);
  railTop.position.set(0, 1.24, 0.0);
  shinaiRack.add(railBottom, railBottomLip, railTop);

  // 6 把竹剑精算定位：柄底最低点稳稳坐落于底横木托槽顶面 y = 0.285（scaleY = 0.94 => 柄底局部 y = -0.1316，
  // 精调 sy = 0.418..0.419 并向后微倾 rx ∈ [-0.058, -0.054] 轻靠上横木前缘 z = +0.06，实测底面 0mm 贴合、零捅穿零悬空！）
  const shinaiTweaks = [
    [-0.90, 0.419, 0.132, -0.056,  0.05, -0.028],
    [-0.54, 0.418, 0.134, -0.058, -0.04, -0.016],
    [-0.18, 0.419, 0.130, -0.054,  0.03, -0.008],
    [ 0.18, 0.418, 0.134, -0.058, -0.05,  0.012],
    [ 0.54, 0.419, 0.131, -0.055,  0.04,  0.020],
    [ 0.90, 0.419, 0.133, -0.057, -0.03,  0.028],
  ];
  const rackShinais = [];
  shinaiTweaks.forEach(([sx, sy, sz, rx, ry, rz]) => {
    const sh = createShinaiMesh();
    sh.scale.set(1.0, 0.94, 1.0);
    sh.position.set(sx, sy, sz);
    sh.rotation.set(rx, ry, rz);
    shinaiRack.add(sh);
    rackShinais.push(sh);
  });

  // 镂空精雕胡桃木四足刀几 + 黑漆弯月剑枕 + 老霁赠予「乌木鞘铁剑」（彻底消除实心神秘黑方块箱！）
  const ebonyStand = new THREE.Group();
  ebonyStand.position.set(-8.6, 0, -3.45);
  root.add(ebonyStand);

  const lacquerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2c2a,
    emissive: new THREE.Color(0x120b0a),
    emissiveIntensity: 0.12,
    roughness: 0.34,
    metalness: 0.22,
  }));
  // 镂空精雕胡桃木四足刀几 + 黑漆弯月剑枕 + 弧度反曲乌木鞘打刀（彻底告别直尺方条剑！）
  const standTopShape = new THREE.Shape();
  standTopShape.moveTo(-0.84, -0.30);
  standTopShape.lineTo(0.84, -0.30);
  standTopShape.lineTo(0.84, 0.30);
  standTopShape.lineTo(-0.84, 0.30);
  standTopShape.closePath();
  const standTableTopGeo = tracker.geo(new THREE.ExtrudeGeometry(standTopShape, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.016,
    bevelSegments: 2,
  }));
  standTableTopGeo.rotateX(-Math.PI * 0.5);
  const standTableTop = new THREE.Mesh(standTableTopGeo, darkCedarMat);
  standTableTop.position.y = 0.51;
  standTableTop.castShadow = true;
  const standApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.08, 0.50)), carvedOakMat);
  standApron.position.y = 0.46;
  const standStretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.048, 0.056)), darkCedarMat);
  standStretcher.position.set(0, 0.16, 0);
  [[-0.76, -0.24], [0.76, -0.24], [-0.76, 0.24], [0.76, 0.24]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.036, 0.50, 8)), agedBeamMat);
    leg.position.set(lx, 0.26, lz);
    const footCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.040, 0.038, 0.045, 8)), brassMat);
    footCap.position.set(lx, 0.024, lz);
    ebonyStand.add(leg, footCap);
  });
  const standBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.058, 0.28)), lacquerMat);
  standBase.position.y = 0.61;
  [-0.40, 0.40].forEach((cx) => {
    const cradle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.072, 0.40, 0.18)), lacquerMat);
    cradle.position.set(cx, 0.81, 0);
    const cradleFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.045, 0.24)), lacquerMat);
    cradleFoot.position.set(cx, 0.64, 0);
    const notchGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.010, 6, 12, Math.PI)), brassMat);
    notchGold.rotation.z = Math.PI;
    notchGold.position.set(cx, 1.01, 0.02);
    ebonyStand.add(cradle, cradleFoot, notchGold);
  });
  ebonyStand.add(standTableTop, standApron, standStretcher, standBase);

  // 优雅微弯反曲乌木刀鞘（CatmullRomCurve3 曲面鞘身 + 鲤口铜环 + 栗形绳结 + 鞘尻）
  const scabbardMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26212e,
    emissive: new THREE.Color(0x0d0b14),
    emissiveIntensity: 0.12,
    roughness: 0.28,
    metalness: 0.36,
  }));
  const scabbardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, 1.09, 0.02),
    new THREE.Vector3(-0.42, 1.055, 0.02),
    new THREE.Vector3(0.0, 1.045, 0.02),
    new THREE.Vector3(0.38, 1.06, 0.02),
  ]);
  const scabbardGeo = tracker.geo(new THREE.TubeGeometry(scabbardCurve, 18, 0.032, 10, false));
  scabbardGeo.scale(1, 1.15, 0.72);
  const ebonyScabbard = new THREE.Mesh(scabbardGeo, scabbardMat);
  const scabbardBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 0.055, 12)), brassMat);
  scabbardBand.rotation.z = Math.PI * 0.5;
  scabbardBand.scale.set(1.15, 1, 0.76);
  scabbardBand.position.set(0.36, 1.06, 0.02);
  const scabbardTipCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.034, 0.06, 12)), ironMat);
  scabbardTipCap.rotation.z = Math.PI * 0.5 + 0.09;
  scabbardTipCap.scale.set(1.1, 1, 0.72);
  scabbardTipCap.position.set(-0.77, 1.088, 0.02);
  ebonyStand.add(ebonyScabbard, scabbardBand, scabbardTipCap);

  const ebonySwordSlide = new THREE.Group();
  ebonySwordSlide.position.set(0.40, 1.06, 0.02);
  ebonyStand.add(ebonySwordSlide);

  const steelBladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.22,
    roughness: 0.14,
    metalness: 0.94,
  }));
  const bladeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.88, 0.026, 0),
    new THREE.Vector3(-0.46, 0.004, 0),
    new THREE.Vector3(0.0, 0.0, 0),
  ]);
  const bladeGeo = tracker.geo(new THREE.TubeGeometry(bladeCurve, 14, 0.020, 6, false));
  bladeGeo.scale(1, 1.15, 0.32);
  const ironBlade = new THREE.Mesh(bladeGeo, steelBladeMat);
  const habaki = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.042, 0.022)), brassMat);
  habaki.position.set(-0.02, 0, 0);
  const tsubaGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.022, -0.008),
    new THREE.Vector2(0.072, -0.011),
    new THREE.Vector2(0.078, 0.0),
    new THREE.Vector2(0.072, 0.011),
    new THREE.Vector2(0.022, 0.008),
  ], 18));
  const ironTsuba = new THREE.Mesh(tsubaGeo, ironMat);
  ironTsuba.rotation.z = Math.PI * 0.5;
  ironTsuba.position.x = 0.018;
  const hempGripMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c4f41, roughness: 0.88 }));
  const hempGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.34, 10)), hempGripMat);
  hempGrip.rotation.z = Math.PI * 0.5;
  hempGrip.scale.set(1.22, 1, 0.82);
  hempGrip.position.set(0.20, 0.004, 0);
  // 菱形柄卷细环（tsuka-ito）与头金具
  for (let w = 0; w < 7; w++) {
    const wrap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.025, 0.0045, 5, 10)), brassMat);
    wrap.rotation.y = Math.PI * 0.5;
    wrap.scale.set(0.84, 1.24, 1);
    wrap.position.set(0.065 + w * 0.044, 0.004, 0);
    ebonySwordSlide.add(wrap);
  }
  const pommel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.023, 0.042, 10)), ironMat);
  pommel.rotation.z = Math.PI * 0.5;
  pommel.scale.set(1.24, 1, 0.84);
  pommel.position.set(0.38, 0.006, 0);
  ebonySwordSlide.add(ironBlade, habaki, ironTsuba, hempGrip, pommel);

  const bladeGlintMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const bladeGlint = new THREE.Sprite(bladeGlintMat);
  bladeGlint.position.set(-0.18, 0.02, 0.06);
  bladeGlint.scale.set(1.2, 0.55, 1);
  ebonySwordSlide.add(bladeGlint);

  // ③ 中央核心「围炉」（x: 1.48, z: -2.45）：整体向前景前移 +0.50m，与后方神龛一级木台阶前缘（z = -3.87）留出 0.47m 清晰人行缝隙！
  const hearthGroup = new THREE.Group();
  hearthGroup.name = 'jikan_central_hearth';
  hearthGroup.position.set(1.48, 0, -2.45);
  root.add(hearthGroup);

  const charredTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTexRepeat(timberGrainTex, 2, 1),
    color: 0x704f38,
    emissive: new THREE.Color(0x3b1f0e),
    emissiveIntensity: 0.24,
    roughness: 0.56,
    metalness: 0.06,
  }));
  const blueSlateRimMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(darkStoneTex ? { map: darkStoneTex } : {}),
    color: 0x6d7989,
    roughness: 0.82,
    metalness: 0.06,
    ...pbrMatChannels(pbrAshlar, 2, 1, 0.72, 0.72),
  }));

  // 1. 倒角炭化木外框 + 细铜包角高光与铆钉 + 倒角青灰天然石板内围边（告别死黑无倒角方条盒！）
  const outerBarShape = new THREE.Shape();
  outerBarShape.moveTo(-0.072, 0.0);
  outerBarShape.lineTo(0.072, 0.0);
  outerBarShape.lineTo(0.072, 0.312);
  outerBarShape.lineTo(0.054, 0.330);
  outerBarShape.lineTo(-0.054, 0.330);
  outerBarShape.lineTo(-0.072, 0.312);
  outerBarShape.closePath();

  const outerTimberGeoX = tracker.geo(new THREE.ExtrudeGeometry(outerBarShape, {
    depth: 1.90,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  outerTimberGeoX.translate(0, 0, -0.95);
  outerTimberGeoX.rotateY(Math.PI * 0.5);
  [-0.84, 0.84].forEach((sz) => {
    const blk = new THREE.Mesh(outerTimberGeoX, charredTimberMat);
    blk.position.set(0, 0, sz);
    blk.castShadow = true;
    blk.receiveShadow = true;
    // 围炉外框顶缘细铜嵌条捕捉炉火暖反光
    const rimStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.70, 0.010, 0.018)), copperMat);
    rimStrip.position.set(0, 0.343, sz - Math.sign(sz) * 0.048);
    hearthGroup.add(blk, rimStrip);
  });

  const outerTimberGeoZ = tracker.geo(new THREE.ExtrudeGeometry(outerBarShape, {
    depth: 1.52,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  outerTimberGeoZ.translate(0, 0, -0.76);
  [-0.88, 0.88].forEach((sx) => {
    const blk = new THREE.Mesh(outerTimberGeoZ, charredTimberMat);
    blk.position.set(sx, 0, 0);
    blk.castShadow = true;
    blk.receiveShadow = true;
    const rimStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.010, 1.54)), copperMat);
    rimStrip.position.set(sx - Math.sign(sx) * 0.048, 0.343, 0);
    hearthGroup.add(blk, rimStrip);
  });

  // 四角细锻铁护角 + 上下暖铜包边高光与圆顶铜铆钉
  const hearthCornerCapGeo = tracker.geo(new THREE.BoxGeometry(0.184, 0.022, 0.184));
  const hearthRivetGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 6));
  [[-0.90, -0.86], [0.90, -0.86], [-0.90, 0.86], [0.90, 0.86]].forEach(([cx, cz]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.172, 0.345, 0.172)), ironMat);
    body.position.y = 0.174;
    const capTop = new THREE.Mesh(hearthCornerCapGeo, brassMat);
    capTop.position.y = 0.342;
    const capMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.180, 0.014, 0.180)), copperMat);
    capMid.position.y = 0.18;
    const capBot = new THREE.Mesh(hearthCornerCapGeo, copperMat);
    capBot.position.y = 0.022;
    cg.add(body, capTop, capMid, capBot);
    const sx = Math.sign(cx);
    const sz = Math.sign(cz);
    [0.09, 0.26].forEach((ry) => {
      const rvX = new THREE.Mesh(hearthRivetGeo, brassMat);
      rvX.position.set(sx * 0.088, ry, 0);
      const rvZ = new THREE.Mesh(hearthRivetGeo, brassMat);
      rvZ.position.set(0, ry, sz * 0.088);
      cg.add(rvX, rvZ);
    });
    hearthGroup.add(cg);
  });
  // 内圈倒角青灰石板围边（ExtrudeGeometry 真实倒角切面）
  const stoneBarShape = new THREE.Shape();
  stoneBarShape.moveTo(-0.085, 0);
  stoneBarShape.lineTo(0.085, 0);
  stoneBarShape.lineTo(0.085, 0.34);
  stoneBarShape.lineTo(0.055, 0.37);
  stoneBarShape.lineTo(-0.055, 0.37);
  stoneBarShape.lineTo(-0.085, 0.34);
  stoneBarShape.closePath();
  const stoneSideGeoX = tracker.geo(new THREE.ExtrudeGeometry(stoneBarShape, { depth: 1.54, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.010, bevelSegments: 2 }));
  stoneSideGeoX.translate(0, 0, -0.77);
  stoneSideGeoX.rotateY(Math.PI * 0.5);
  [-0.69, 0.69].forEach((sz) => {
    const m = new THREE.Mesh(stoneSideGeoX, blueSlateRimMat);
    m.position.set(0, 0, sz);
    m.receiveShadow = true;
    hearthGroup.add(m);
  });
  const stoneSideGeoZ = tracker.geo(new THREE.ExtrudeGeometry(stoneBarShape, { depth: 1.24, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.010, bevelSegments: 2 }));
  stoneSideGeoZ.translate(0, 0, -0.62);
  [-0.70, 0.70].forEach((sx) => {
    const m = new THREE.Mesh(stoneSideGeoZ, blueSlateRimMat);
    m.position.set(sx, 0, 0);
    m.receiveShadow = true;
    hearthGroup.add(m);
  });

  // 2. 真实凹凸木炭灰床纹理 + 起伏细腻炉灰曲面
  const ashBedTex = makeCanvasTex(256, 256, (g, w, h) => {
    const rg = g.createRadialGradient(w * 0.5, h * 0.5, 16, w * 0.5, h * 0.5, w * 0.52);
    rg.addColorStop(0.0, '#46261a');
    rg.addColorStop(0.35, '#4b4542');
    rg.addColorStop(0.75, '#6a6560');
    rg.addColorStop(1.0, '#55504c');
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = i % 3 === 0 ? 'rgba(218,210,198,0.22)' : 'rgba(28,24,22,0.28)';
      g.beginPath();
      g.arc(rand() * w, rand() * h, 1.5 + rand() * 4.5, 0, Math.PI * 2);
      g.fill();
    }
  });
  const ashPitGeo = tracker.geo(new THREE.PlaneGeometry(1.24, 1.24, 14, 14));
  ashPitGeo.rotateX(-Math.PI * 0.5);
  const apPos = ashPitGeo.attributes.position;
  for (let i = 0; i < apPos.count; i++) {
    const ax = apPos.getX(i), az = apPos.getZ(i);
    const r = Math.hypot(ax, az);
    const mound = Math.exp(-r * r * 4.2) * 0.075 + Math.sin(ax * 9.0) * Math.cos(az * 9.0) * 0.012;
    apPos.setY(i, mound);
  }
  ashPitGeo.computeVertexNormals();
  const ashPit = new THREE.Mesh(
    ashPitGeo,
    tracker.mat(new THREE.MeshStandardMaterial({ map: ashBedTex, roughness: 0.96, metalness: 0.0 }))
  );
  ashPit.position.y = 0.14;
  hearthGroup.add(ashPit);

  // 3. 黑炭底 + 灼红裂纹程序贴图木炭堆 + 半燃炭化薪柴（告别均一亮橙纯色块！）
  const charcoalDiffTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#141110';
    g.fillRect(0, 0, w, h);
    // 炭块木纹纵裂与浅灰木灰斑驳
    for (let i = 0; i < 95; i++) {
      const y = rand() * h;
      g.fillStyle = i % 4 === 0 ? 'rgba(132, 126, 120, 0.22)' : 'rgba(34, 28, 26, 0.45)';
      g.fillRect(0, y, w, 2 + rand() * 5);
    }
    for (let i = 0; i < 240; i++) {
      g.fillStyle = i % 3 === 0 ? 'rgba(156, 148, 140, 0.18)' : 'rgba(10, 8, 8, 0.55)';
      g.beginPath();
      g.ellipse(rand() * w, rand() * h, 2 + rand() * 7, 1.5 + rand() * 4, rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  }, { repeat: true, rx: 1, ry: 1 });

  const charcoalCrackPaths = (() => {
    const paths = [];
    for (let c = 0; c < 26; c++) {
      let cx = rand() * 256;
      let cy = rand() * 256;
      const pts = [[cx, cy]];
      const segs = 4 + Math.floor(rand() * 4);
      const baseA = (c % 2 === 0 ? 0.0 : Math.PI * 0.5) + (rand() - 0.5) * 0.8;
      for (let s = 0; s < segs; s++) {
        cx += Math.cos(baseA + (rand() - 0.5) * 0.95) * (16 + rand() * 24);
        cy += Math.sin(baseA + (rand() - 0.5) * 0.95) * (14 + rand() * 22);
        pts.push([cx, cy]);
      }
      paths.push(pts);
    }
    return paths;
  })();

  const charcoalEmissiveTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#040100';
    g.fillRect(0, 0, w, h);
    // 灼红底炽热暗斑
    for (let i = 0; i < 16; i++) {
      const gx = rand() * w;
      const gy = rand() * h;
      const gr = 18 + rand() * 34;
      const rad = g.createRadialGradient(gx, gy, 2, gx, gy, gr);
      rad.addColorStop(0.0, 'rgba(255, 76, 14, 0.62)');
      rad.addColorStop(0.45, 'rgba(180, 28, 6, 0.28)');
      rad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      g.fillStyle = rad;
      g.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // 三层叠绘炽热裂纹：外层暗红辉 -> 中层橘红 -> 裂心金白灼光
    const drawCracks = (stroke, lw) => {
      g.strokeStyle = stroke;
      g.lineWidth = lw;
      charcoalCrackPaths.forEach((pts) => {
        g.beginPath();
        pts.forEach(([px, py], idx) => { if (idx === 0) g.moveTo(px, py); else g.lineTo(px, py); });
        g.stroke();
      });
    };
    drawCracks('rgba(205, 32, 8, 0.72)', 8.5);
    drawCracks('rgba(255, 92, 18, 0.92)', 4.2);
    drawCracks('rgba(255, 224, 124, 0.96)', 1.7);
  }, { repeat: true, rx: 1, ry: 1 });

  const charcoalBumpTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a4a4a4';
    g.fillRect(0, 0, w, h);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = '#181818';
    g.lineWidth = 4.6;
    charcoalCrackPaths.forEach((pts) => {
      g.beginPath();
      pts.forEach(([px, py], idx) => { if (idx === 0) g.moveTo(px, py); else g.lineTo(px, py); });
      g.stroke();
    });
  }, { repeat: true, rx: 1, ry: 1, srgb: false });

  const charcoalMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: charcoalDiffTex,
    emissive: new THREE.Color(0xff5a18),
    emissiveMap: charcoalEmissiveTex,
    emissiveIntensity: 1.18,
    bumpMap: charcoalBumpTex,
    bumpScale: 0.022,
    roughness: 0.92,
    metalness: 0.04,
  }));
  const darkCharMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: charcoalDiffTex,
    emissive: new THREE.Color(0xd93a0c),
    emissiveMap: charcoalEmissiveTex,
    emissiveIntensity: 0.62,
    bumpMap: charcoalBumpTex,
    bumpScale: 0.018,
    roughness: 0.94,
    metalness: 0.03,
  }));
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + 0.2;
    const rad = i < 4 ? 0.09 : 0.22 + (i % 3) * 0.05;
    const coalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.075 + (i % 3) * 0.022, 1));
    const coal = new THREE.Mesh(coalGeo, i % 3 === 0 ? darkCharMat : charcoalMat);
    coal.scale.set(1.35, 0.65 + (i % 2) * 0.25, 0.85);
    coal.position.set(Math.cos(ang) * rad, 0.18 + (i < 4 ? 0.05 : 0.01), Math.sin(ang) * rad);
    coal.rotation.set(rand() * 2, rand() * 3, rand() * 2);
    hearthGroup.add(coal);
  }
  // 3 根交叉半燃炭柴段
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2 + 0.5;
    const charLog = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.044, 0.48, 7)), darkCharMat);
    charLog.position.set(Math.cos(a) * 0.16, 0.21, Math.sin(a) * 0.16);
    charLog.rotation.set(Math.sin(a) * 1.15, a, Math.cos(a) * 1.15);
    hearthGroup.add(charLog);
  }

  // 占位硬火苗（保持精确坐标供 props.js 可逆接管替换为多层柔和 GLSL 暖焰与火星！）
  const hearthFlames = [];
  [
    [0, 0.36, 0, 0.24, 0.56, 0xff5a1f],
    [-0.14, 0.32, 0.08, 0.17, 0.44, 0xff9a2e],
    [0.14, 0.32, -0.07, 0.16, 0.42, 0xffd25a],
    [0.02, 0.38, 0.04, 0.12, 0.36, 0xfff3b0],
  ].forEach(([fx, fy, fz, fr, fh, fc]) => {
    const fm = tracker.mat(new THREE.MeshBasicMaterial({ color: fc, transparent: true, opacity: 0.9 }));
    const cone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(fr, fh, 7)), fm);
    cone.position.set(fx, fy, fz);
    hearthGroup.add(cone);
    hearthFlames.push(cone);
  });

  // 4. 传统东方「自在钩（Jizaikagi）」+ 南部铁器锤纹铸铁吊锅（横向偏移至世界 x=1.68 彻底避开「霁馆」金匾，吊杆上延严实挂接屋梁锻铁吊环！）
  const jizaiGroup = new THREE.Group();
  jizaiGroup.position.set(0.20, 0, 0);
  // 从屋梁承重横梁 y=6.00 锻铁吊环垂直悬垂至暗竹筒 y=2.70 的加长锻铁调节杆（100% 物理挂实零悬空！）
  const jizaiUpperRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 3.36, 8)), ironMat);
  jizaiUpperRod.position.y = 4.38;
  const jizaiBambooTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, 1.35, 10)), charredTimberMat);
  jizaiBambooTube.position.y = 2.08;
  [1.62, 2.05, 2.50].forEach((ny) => {
    const nodeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.008, 6, 12)), brassMat);
    nodeRing.rotation.x = Math.PI * 0.5;
    nodeRing.position.y = ny;
    jizaiGroup.add(nodeRing);
  });
  const jizaiLowerHook = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 8)), ironMat);
  jizaiLowerHook.position.y = 1.24;
  // 雕木横木鱼形卡扣（自在钩灵魂标识）
  const yokogiShape = new THREE.Shape();
  yokogiShape.moveTo(-0.22, 0);
  yokogiShape.quadraticCurveTo(-0.08, 0.085, 0.14, 0.045);
  yokogiShape.lineTo(0.24, 0.09);
  yokogiShape.lineTo(0.20, 0);
  yokogiShape.lineTo(0.24, -0.09);
  yokogiShape.lineTo(0.14, -0.045);
  yokogiShape.quadraticCurveTo(-0.08, -0.085, -0.22, 0);
  const yokogiGeo = tracker.geo(new THREE.ExtrudeGeometry(yokogiShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 }));
  yokogiGeo.translate(0, 0, -0.02);
  const yokogi = new THREE.Mesh(yokogiGeo, carvedOakMat);
  yokogi.position.set(0.02, 1.56, 0);
  jizaiGroup.add(jizaiUpperRod, jizaiBambooTube, jizaiLowerHook, yokogi);
  hearthGroup.add(jizaiGroup);

  // 南部铁器锤纹/霰纹铸铁纹理
  const hammeredIronBumpTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#787878';
    g.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 14) {
      for (let x = 8; x < w; x += 14) {
        const ox = x + ((y / 14) % 2) * 7;
        const gr = g.createRadialGradient(ox, y, 1, ox, y, 6);
        gr.addColorStop(0, '#c8c8c8');
        gr.addColorStop(0.65, '#686868');
        gr.addColorStop(1, '#444444');
        g.fillStyle = gr;
        g.beginPath(); g.arc(ox, y, 6, 0, Math.PI * 2); g.fill();
      }
    }
  }, { repeat: true, rx: 3, ry: 2, srgb: false });
  const castIronPotMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a3e47,
    emissive: new THREE.Color(0x160f0c),
    emissiveIntensity: 0.12,
    bumpMap: hammeredIronBumpTex,
    bumpScale: 0.018,
    roughness: 0.54,
    metalness: 0.64,
  }));

  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(0.20, 0.72, 0);
  // 宽口折沿带腰楞南部铁器铸铁吊锅/铁釜（LatheGeometry 24段，告别光滑球！）
  const potProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.14, 0.008),
    new THREE.Vector2(0.245, 0.068),
    new THREE.Vector2(0.275, 0.142),
    new THREE.Vector2(0.295, 0.154), // 经典铁釜羽缘腰楞
    new THREE.Vector2(0.258, 0.168),
    new THREE.Vector2(0.235, 0.242),
    new THREE.Vector2(0.188, 0.274),
    new THREE.Vector2(0.198, 0.288),
    new THREE.Vector2(0.178, 0.292),
  ];
  const kettleBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(potProfile, 24)), castIronPotMat);
  kettleBody.castShadow = true;
  // 老木圆锅盖 + 铜提钮 + 锻铁大拱提梁
  const kettleLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.172, 0.185, 0.032, 18)), darkCedarMat);
  kettleLid.position.y = 0.295;
  const lidBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.022, 0.042)), agedBeamMat);
  lidBar.position.y = 0.320;
  const kettleKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 10, 8)), brassMat);
  kettleKnob.position.y = 0.342;
  const kettleHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.014, 8, 22, Math.PI)), ironMat);
  kettleHandle.position.y = 0.21;
  kettleGroup.add(kettleBody, kettleLid, lidBar, kettleKnob, kettleHandle);
  hearthGroup.add(kettleGroup);

  // 5. 镂空细铁丝烤网（左置平衡吊锅布局，真镂空透火 + 4 只短铁脚）与两块手工焦斑膨松弧面麦饼（十五岁生日饼！）
  const grillGroup = new THREE.Group();
  grillGroup.position.set(-0.26, 0.38, 0.34);
  // 四边框
  [[-0.30, 0, 0.02, 0.44], [0.30, 0, 0.02, 0.44], [0, -0.22, 0.62, 0.02], [0, 0.22, 0.62, 0.02]].forEach(([gx, gz, gw, gd]) => {
    const f = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(gw, 0.018, gd)), ironMat);
    f.position.set(gx, 0, gz);
    grillGroup.add(f);
  });
  // 纵横交错细铁丝网条
  for (let i = -3; i <= 3; i++) {
    const wireZ = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.43, 5)), ironMat);
    wireZ.rotation.x = Math.PI * 0.5;
    wireZ.position.set(i * 0.082, 0, 0);
    grillGroup.add(wireZ);
  }
  for (let j = -2; j <= 2; j++) {
    const wireX = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.59, 5)), ironMat);
    wireX.rotation.z = Math.PI * 0.5;
    wireX.position.set(0, 0, j * 0.082);
    grillGroup.add(wireX);
  }
  // 4 只短铁脚扎入灰床
  [[-0.27, -0.19], [0.27, -0.19], [-0.27, 0.19], [0.27, 0.19]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 6)), ironMat);
    leg.position.set(lx, -0.12, lz);
    grillGroup.add(leg);
  });
  hearthGroup.add(grillGroup);

  // 高精手工焦香烤麦饼贴图（金黄酥脆表面 + 烘焙焦斑 + 铁烤网焦痕 + 麦粉微点）
  const wheatCakeTex = makeCanvasTex(256, 256, (g, w, h) => {
    const rg = g.createRadialGradient(w * 0.48, h * 0.46, 12, w * 0.5, h * 0.5, w * 0.50);
    rg.addColorStop(0.0, '#fae09e');
    rg.addColorStop(0.50, '#e2a346');
    rg.addColorStop(0.84, '#b86c22');
    rg.addColorStop(1.0, '#7c3f12');
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
    // 淡淡铁烤网炙烤烙痕
    g.strokeStyle = 'rgba(92, 42, 12, 0.28)';
    g.lineWidth = 6;
    for (let k = 42; k < 224; k += 44) {
      g.beginPath(); g.moveTo(20, k); g.lineTo(236, k - 12); g.stroke();
    }
    // 手工烘焙焦斑与轻微膨松气泡
    for (let i = 0; i < 48; i++) {
      const a = rand() * Math.PI * 2;
      const r = rand() * 98;
      g.fillStyle = i % 3 === 0 ? 'rgba(84,36,10,0.42)' : (i % 3 === 1 ? 'rgba(255,244,210,0.28)' : 'rgba(138,68,20,0.26)');
      g.beginPath();
      g.ellipse(w * 0.5 + Math.cos(a) * r, h * 0.5 + Math.sin(a) * r, 4 + rand() * 12, 3 + rand() * 8, rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  });
  const cakeMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: wheatCakeTex,
    emissive: new THREE.Color(0xff9c3b),
    emissiveIntensity: 0.14,
    roughness: 0.68,
  }));
  // 饱满膨松手工圆弧烤饼 LatheGeometry（告别平直薄圆柱！）
  const puffedCakeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.118, 0.004),
    new THREE.Vector2(0.148, 0.022),
    new THREE.Vector2(0.142, 0.044),
    new THREE.Vector2(0.112, 0.064),
    new THREE.Vector2(0.062, 0.074),
    new THREE.Vector2(0.002, 0.078),
  ], 22));
  const birthdayCakes = [];
  [[-0.40, 0.39, 0.30, 0.04], [-0.12, 0.39, 0.38, -0.05]].forEach(([cx, cy, cz, rz]) => {
    const cake = new THREE.Mesh(puffedCakeGeo, cakeMat);
    cake.position.set(cx, cy, cz);
    cake.rotation.set(rz * 0.5, cx * 5, rz);
    cake.castShadow = true;
    hearthGroup.add(cake);
    birthdayCakes.push(cake);
  });

  // 矮脚老霁茶桌（倒角胡桃木桌面 + 铜套锥脚 + 严格对照 1.65m 角色校准尺寸的精细瓷器汤吞茶杯与茶叶枣罐）
  const teaTable = new THREE.Group();
  teaTable.position.set(1.60, 0, 0.12);
  hearthGroup.add(teaTable);
  const teaTopShape = new THREE.Shape();
  teaTopShape.moveTo(-0.57, -0.37);
  teaTopShape.lineTo(0.57, -0.37);
  teaTopShape.lineTo(0.57, 0.37);
  teaTopShape.lineTo(-0.57, 0.37);
  teaTopShape.closePath();
  const tableTopGeo = tracker.geo(new THREE.ExtrudeGeometry(teaTopShape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.015,
    bevelSegments: 2,
  }));
  tableTopGeo.rotateX(-Math.PI * 0.5);
  const tableTop = new THREE.Mesh(tableTopGeo, darkCedarMat);
  tableTop.position.y = 0.394; // 顶面严格齐平 0.458m（与烛台/杯底无缝贴合！）
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.055, 0.66)), agedBeamMat);
  tableTrim.position.y = 0.36;
  teaTable.add(tableTop, tableTrim);
  [[-0.48, -0.29], [0.48, -0.29], [-0.48, 0.29], [0.48, 0.29]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.030, 0.39, 8)), agedBeamMat);
    leg.position.set(lx, 0.195, lz);
    const legShoe = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.032, 0.038, 8)), brassMat);
    legShoe.position.set(lx, 0.019, lz);
    teaTable.add(leg, legShoe);
  });
  // LatheGeometry 车削雪瓷青釉汤吞茶杯（严格校准 1.65m 比例：直径 7.8cm × 高 6.8cm + 漆木茶托！）
  const ceramicMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6eff4,
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
  }));
  const cupRimGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4a95a,
    roughness: 0.32,
    metalness: 0.75,
  }));
  const teaLiquidMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xb4621e,
    roughness: 0.10,
    clearcoat: 0.92,
  }));
  const latheCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.024, 0.009),
    new THREE.Vector2(0.035, 0.026),
    new THREE.Vector2(0.039, 0.052),
    new THREE.Vector2(0.041, 0.068),
    new THREE.Vector2(0.036, 0.069),
    new THREE.Vector2(0.031, 0.022),
    new THREE.Vector2(0.002, 0.014),
  ], 20));
  const saucerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.038, 0.0),
    new THREE.Vector2(0.056, 0.007),
    new THREE.Vector2(0.058, 0.012),
    new THREE.Vector2(0.052, 0.012),
    new THREE.Vector2(0.030, 0.006),
    new THREE.Vector2(0.002, 0.005),
  ], 20));
  const cupGoldLipGeo = tracker.geo(new THREE.TorusGeometry(0.039, 0.0022, 6, 20));
  cupGoldLipGeo.rotateX(Math.PI * 0.5);
  [[-0.28, 0.14], [0.16, -0.06], [-0.04, -0.22]].forEach(([tx, tz]) => {
    const saucer = new THREE.Mesh(saucerGeo, lacquerMat);
    saucer.position.set(tx, 0.458, tz);
    const cup = new THREE.Mesh(latheCupGeo, ceramicMat);
    cup.position.set(tx, 0.463, tz);
    cup.castShadow = true;
    const goldLip = new THREE.Mesh(cupGoldLipGeo, cupRimGoldMat);
    goldLip.position.set(tx, 0.531, tz);
    const tea = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.034, 16)), teaLiquidMat);
    tea.rotation.x = -Math.PI * 0.5;
    tea.position.set(tx, 0.517, tz);
    teaTable.add(saucer, cup, goldLip, tea);
  });
  // LatheGeometry 车削青灰陶釉茶叶罐（校准至真实 1.65m 比例：直径 10.6cm × 总高 13.8cm）
  const teaCaddyGlazeTex = makeCanvasTex(128, 256, (g, w, h) => {
    const cg = g.createLinearGradient(0, 0, 0, h);
    cg.addColorStop(0.0, '#365042');
    cg.addColorStop(0.32, '#476554');
    cg.addColorStop(0.76, '#395244');
    cg.addColorStop(0.87, '#584a3d');
    cg.addColorStop(1.0, '#78614c'); // 底部露胎粗陶足圈
    g.fillStyle = cg;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 48; i++) {
      const gx = rand() * w;
      g.fillStyle = i % 2 === 0 ? 'rgba(182, 212, 194, 0.14)' : 'rgba(24, 34, 28, 0.18)';
      g.fillRect(gx, 10 + rand() * 140, 2 + rand() * 4, 22 + rand() * 58);
    }
  });
  const teaCaddyGlazeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: teaCaddyGlazeTex,
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.78,
    clearcoatRoughness: 0.20,
  }));
  const teaCaddySeamMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d1916,
    roughness: 0.84,
  }));
  const teaCaddy = new THREE.Group();
  teaCaddy.position.set(0.36, 0.458, 0.14);
  const caddyBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.038, 0.0),
    new THREE.Vector2(0.042, 0.010),
    new THREE.Vector2(0.052, 0.032),
    new THREE.Vector2(0.056, 0.062),
    new THREE.Vector2(0.053, 0.086),
    new THREE.Vector2(0.042, 0.100), // 圆润收肩
    new THREE.Vector2(0.036, 0.108),
    new THREE.Vector2(0.036, 0.114),
  ], 24));
  const caddyBodyMesh = new THREE.Mesh(caddyBodyGeo, teaCaddyGlazeMat);
  caddyBodyMesh.castShadow = true;
  const caddySeamRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.0026, 6, 22)), teaCaddySeamMat);
  caddySeamRing.rotation.x = Math.PI * 0.5;
  caddySeamRing.position.y = 0.112;
  const caddyBrassBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.041, 0.0020, 6, 22)), brassMat);
  caddyBrassBand.rotation.x = Math.PI * 0.5;
  caddyBrassBand.position.y = 0.106;
  const caddyLidGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.039, 0.112),
    new THREE.Vector2(0.042, 0.117),
    new THREE.Vector2(0.036, 0.128),
    new THREE.Vector2(0.020, 0.135),
    new THREE.Vector2(0.008, 0.137),
    new THREE.Vector2(0.002, 0.138),
  ], 22));
  const caddyLidMesh = new THREE.Mesh(caddyLidGeo, teaCaddyGlazeMat);
  caddyLidMesh.castShadow = true;
  const caddyKnobGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.006, 0.006),
    new THREE.Vector2(0.011, 0.013),
    new THREE.Vector2(0.008, 0.019),
    new THREE.Vector2(0.002, 0.021),
  ], 14));
  const caddyKnobMesh = new THREE.Mesh(caddyKnobGeo, brassMat);
  caddyKnobMesh.position.y = 0.136;
  teaCaddy.add(caddyBodyMesh, caddySeamRing, caddyBrassBand, caddyLidMesh, caddyKnobMesh);

  // 黄铜烛台底座 + 白蜡烛（保持世界坐标 2.72, 0.64, -2.49 与 props.js 精火无缝对接）
  const candleDish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.036, 0.014, 14)), brassMat);
  candleDish.position.set(-0.36, 0.465, -0.16);
  const tableCandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.13, 12)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 })));
  tableCandle.position.set(-0.36, 0.535, -0.16);
  const tableFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.075, 6)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe07d })));
  tableFlame.position.set(-0.36, 0.64, -0.16);
  teaTable.add(teaCaddy, candleDish, tableCandle, tableFlame);

  // ④ 廊檐正中偏右（x: 6.2, z: -2.45）：全场景唯一精致「草叶风铃」（精巧短铜檐钩 + 纤细挂丝接屋椽 + Lathe 古铜小钟 + 3 片柔美草叶 + 和纸短册！）
  const chimeAnchor = new THREE.Group();
  chimeAnchor.position.set(6.2, 4.18, -2.45);
  root.add(chimeAnchor);

  // 纤细铜挂丝向上直插屋顶木椽与内衬望板（顶高世界 y = 7.72 > backRoofSlope 底面 7.57），配横跨相邻屋椽的实木挂托块与锻铁吊环，彻底消除 92cm 悬空！
  const chimeWire = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 3.38, 6)), brassMat);
  chimeWire.position.set(0, 1.85, 0);
  const chimeRoofCleat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.14, 0.20)), agedBeamMat);
  chimeRoofCleat.position.set(0, 3.34, 0);
  chimeRoofCleat.rotation.x = -0.42;
  const chimeTopEye = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), ironMat);
  chimeTopEye.position.set(0, 3.25, 0);
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.18, 0),
    new THREE.Vector3(0.026, 0.10, 0),
    new THREE.Vector3(0.032, 0.03, 0),
    new THREE.Vector3(0, -0.02, 0),
  ]);
  const shortCopperHook = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hookCurve, 12, 0.008, 7, false)), copperMat);
  const hookCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 8, 8)), brassMat);
  hookCap.position.set(0, 0.18, 0);
  const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.0055, 6, 12)), brassMat);
  hookRing.position.set(0, -0.02, 0);
  chimeAnchor.add(chimeWire, chimeRoofCleat, chimeTopEye, shortCopperHook, hookCap, hookRing);

  const chimeSwingGroup = new THREE.Group();
  chimeSwingGroup.position.set(0, -0.02, 0);
  chimeAnchor.add(chimeSwingGroup);

  const hempCordMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbb892, roughness: 0.92 }));
  const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.50, 6)), hempCordMat);
  cord.position.y = -0.25;
  // 精车古铜风铃钟体
  const bellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.18),
    new THREE.Vector2(0.036, 0.168),
    new THREE.Vector2(0.072, 0.115),
    new THREE.Vector2(0.102, 0.022),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.108, 0.0),
    new THREE.Vector2(0.092, 0.028),
  ], 18));
  const bellDome = new THREE.Mesh(bellGeo, brassMat);
  bellDome.position.y = -0.66;
  chimeSwingGroup.add(cord, bellDome);

  // 3 片薄片半透明柔美草叶（自然微弯叶面 + 手绘叶脉，绝非荧光绿粗管章鱼触手！emissiveIntensity <= 0.08）
  const grassBladeTex = makeCanvasTex(64, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const lg = g.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0.0, '#629a7c');
    lg.addColorStop(0.55, '#8bc2a4');
    lg.addColorStop(1.0, '#b5dec6');
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(w * 0.5, 4);
    g.bezierCurveTo(w * 0.88, h * 0.28, w * 0.82, h * 0.72, w * 0.5, h - 6);
    g.bezierCurveTo(w * 0.18, h * 0.72, w * 0.12, h * 0.28, w * 0.5, 4);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(235, 250, 240, 0.55)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(w * 0.5, 10);
    g.lineTo(w * 0.5, h - 14);
    g.stroke();
  });
  const glassLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: grassBladeTex,
    color: 0xdaf2e4,
    emissive: new THREE.Color(0x4a8f72),
    emissiveIntensity: 0.04,
    roughness: 0.32,
    metalness: 0.06,
    transparent: true,
    alphaTest: 0.15,
    opacity: 0.84,
    side: THREE.DoubleSide,
  }));
  // 轻轻向内卷曲的薄草叶几何
  const curvedLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.068, 0.30, 2, 8));
  const clPos = curvedLeafGeo.attributes.position;
  for (let i = 0; i < clPos.count; i++) {
    const vy = clPos.getY(i);
    const t = (0.15 - vy) / 0.30; // 0 top -> 1 bottom
    clPos.setZ(i, Math.sin(t * Math.PI) * 0.026 + t * t * 0.018);
  }
  curvedLeafGeo.computeVertexNormals();

  const chimeLeaves = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leaf = new THREE.Mesh(curvedLeafGeo, glassLeafMat);
    leaf.position.set(Math.cos(a) * 0.088, -0.80 - (i % 2) * 0.03, Math.sin(a) * 0.088);
    leaf.rotation.set(0.08, a, (i - 1) * 0.10);
    chimeSwingGroup.add(leaf);
    chimeLeaves.push(leaf);
  }

  // 雅致竹韵和纸风铃短册（零汉字，绘青竹剪影与提瓦特花体短纹）
  const slipTex = makeCanvasTex(128, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#f4faf7');
    bg.addColorStop(1, '#e2f0e8');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6da68c';
    g.lineWidth = 3;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.strokeStyle = '#366855';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(w * 0.62, 224);
    g.quadraticCurveTo(w * 0.56, 130, w * 0.44, 38);
    g.stroke();
    [[48, 72, -0.5], [76, 108, 0.45], [54, 152, -0.4], [78, 188, 0.5]].forEach(([bx, by, rot]) => {
      g.save();
      g.translate(bx, by);
      g.rotate(rot);
      g.fillStyle = '#4e8a70';
      g.beginPath();
      g.ellipse(0, 0, 14, 4.5, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    });
    if (H && typeof H.drawFantasyScript === 'function') {
      H.drawFantasyScript(g, w * 0.5, 58, 86, { size: 12, color: '#23443a', accentColor: '#b48a3e', align: 'center', seed: 4912, density: 0.78 });
      H.drawFantasyScript(g, w * 0.5, 206, 82, { size: 11, color: '#23443a', accentColor: '#b48a3e', align: 'center', seed: 4913, density: 0.74 });
    }
  });
  const lowerCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0035, 0.0035, 0.32, 5)), hempCordMat);
  lowerCord.position.y = -0.82;
  const poemSlip = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.15, 0.48)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: slipTex, side: THREE.DoubleSide, roughness: 0.78 }))
  );
  poemSlip.position.set(0, -1.20, 0);
  chimeSwingGroup.add(lowerCord, poemSlip);

  // ⑤ 右后侧（x: 10.6, z: -4.35）：雾气氤氲的「浴房竹帘」隔间（升级竖木缝纹理 + 双道黄铜箍 + 波动温泉水面！）
  const bathGroup = new THREE.Group();
  bathGroup.position.set(10.6, 0, -4.35);
  root.add(bathGroup);

  const bathBackWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.1, 4.7, 0.22)), plasterWallMat);
  bathBackWall.position.set(0, 2.35, -0.95);
  const bathSideL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 4.7, 1.85)), darkCedarMat);
  bathSideL.position.set(-1.98, 2.35, 0);
  const bathSideR = bathSideL.clone();
  bathSideR.position.x = 1.98;
  const bathHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.16, 0.36, 0.24)), agedBeamMat);
  bathHeader.position.set(0, 4.45, 0.88);
  bathGroup.add(bathBackWall, bathSideL, bathSideR, bathHeader);

  // 温润竖木条拼接缝桧木浴桶纹理
  const tubStaveTex = makeCanvasTex(512, 256, (g, w, h) => {
    const staves = 22;
    const sw = w / staves;
    for (let s = 0; s < staves; s++) {
      const x0 = s * sw;
      const tone = (rand() - 0.5) * 16;
      g.fillStyle = `rgb(${Math.round(206 + tone)}, ${Math.round(162 + tone * 0.85)}, ${Math.round(112 + tone * 0.65)})`;
      g.fillRect(x0, 0, sw, h);
      for (let k = 0; k < 5; k++) {
        g.strokeStyle = k % 2 === 0 ? 'rgba(122,82,42,0.16)' : 'rgba(246,222,188,0.16)';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x0 + 3 + (k / 5) * (sw - 6), 0);
        g.lineTo(x0 + 3 + (k / 5) * (sw - 6), h);
        g.stroke();
      }
      g.fillStyle = 'rgba(64, 40, 22, 0.68)';
      g.fillRect(x0, 0, 2.2, h);
    }
  }, { repeat: true, rx: 1, ry: 1 });
  const hinokiMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: tubStaveTex,
    roughness: 0.52,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const tubWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.76, 0.86, 26, 1, true)), hinokiMat);
  tubWall.position.set(-0.22, 0.43, -0.05);
  const tubRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.855, 0.032, 8, 28)), hinokiMat);
  tubRim.rotation.x = Math.PI * 0.5;
  tubRim.position.set(-0.22, 0.86, -0.05);

  // 桶内深湿青石底垫（防止温泉水贴近桧木桶壁羽化透出外地板缝）
  const tubBottomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b484c,
    roughness: 0.68,
    metalness: 0.04,
  }));
  const tubBottom = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.755, 24)), tubBottomMat);
  tubBottom.rotation.x = -Math.PI * 0.5;
  tubBottom.position.set(-0.22, 0.08, -0.05);

  // 3A 物理光学桧木温泉桶水面（H.createWaterPlane · hotspring 预设 + 石砌池底 + 浴房暖灯倒影）
  const tubWater = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 0.82,
    preset: 'hotspring',
    bedStyle: 'stone',
    maxDepth: 0.65,
    waveAmp: 0.14,
    moonPath: false,
    lanterns: [
      { x: 10.2, y: 2.5, z: -3.2, color: 0xffb45c, intensity: 0.92 },
    ],
  });
  tubWater.mesh.position.set(-0.22, 0.74, -0.05);

  // 双道拉丝黄铜箍带（带铜搭扣细节）
  [[0.24, 0.795], [0.64, 0.842]].forEach(([hy, hr]) => {
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hr, 0.022, 8, 28)), brassMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.set(-0.22, hy, -0.05);
    const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.05, 0.04)), brassMat);
    buckle.position.set(-0.22, hy, -0.05 + hr);
    bathGroup.add(hoop, buckle);
  });
  const towelRack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.06, 0.08)), darkCedarMat);
  towelRack.position.set(1.18, 1.24, -0.15);
  [0.74, 1.62].forEach((rx) => {
    const rp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 1.24, 0.08)), darkCedarMat);
    rp.position.set(rx, 0.62, -0.15);
    bathGroup.add(rp);
  });
  const towelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7f3e8, roughness: 0.92 }));
  const towel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.52, 0.14)), towelMat);
  towel.position.set(1.18, 1.02, -0.15);
  bathGroup.add(tubWall, tubRim, tubBottom, tubWater.mesh, towelRack, towel);

  // 青竹编织卷帘
  const bambooCurtainTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#384b2a';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      const shade = 110 + Math.floor(rand() * 34);
      g.fillStyle = `rgb(${shade}, ${shade + 22}, ${shade - 32})`;
      g.fillRect(0, y, w, 4.2);
      g.fillStyle = 'rgba(20,28,12,0.45)';
      g.fillRect(0, y + 4.2, w, 1.8);
    }
    g.fillStyle = '#d6c39c';
    for (let x = 24; x < w; x += 48) g.fillRect(x, 0, 3, h);
  });
  const bathCurtainMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bambooCurtainTex,
    emissive: new THREE.Color(0xffb562),
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
    roughness: 0.78,
  }));
  const bathCurtainPivot = new THREE.Group();
  bathCurtainPivot.position.set(0, 4.26, 0.88);
  const bathCurtainMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.75, 2.75)), bathCurtainMat);
  bathCurtainMesh.position.y = -1.38;
  const curtainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 3.88, 10)), bambooMat);
  curtainRod.rotation.z = Math.PI * 0.5;
  curtainRod.position.y = -2.74;
  bathCurtainPivot.add(bathCurtainMesh, curtainRod);
  bathGroup.add(bathCurtainPivot);

  // ===========================================================================
  // PASS 2 · 再精细化（Artisan Props & Storytelling Micro-Details）
  // 外移零穿模厚实鼓面方形座布団、木屐鞋台、旧护具架、实木铁箍劈柴桶、哑光粗陶大水缸、收光和纸灯笼、平滑雪堆（彻底删除地板黑钉头！）
  // ===========================================================================

  // 2.1 厚实布纹鼓面方形座布団（Zabuton）：全部外移至远离红漆/胡桃木矮茶几桌腿 >= 0.72m 的安全坐席位，彻底根除穿模！
  const zabutonTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2b4062';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(226, 236, 248, 0.14)';
    g.lineWidth = 1.2;
    for (let i = 0; i < w; i += 8) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
    }
    g.strokeStyle = 'rgba(218, 186, 118, 0.42)';
    g.lineWidth = 5;
    g.strokeRect(14, 14, w - 28, h - 28);
  });
  const zabutonWarmTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7c5d42';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(246, 232, 206, 0.16)';
    g.lineWidth = 1.2;
    for (let i = 0; i < w; i += 8) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
    }
    g.strokeStyle = 'rgba(46, 62, 92, 0.45)';
    g.lineWidth = 5;
    g.strokeRect(14, 14, w - 28, h - 28);
  });
  const cushionMat = tracker.mat(new THREE.MeshStandardMaterial({ map: zabutonWarmTex, roughness: 0.90 }));
  const cushionIndigoMat = tracker.mat(new THREE.MeshStandardMaterial({ map: zabutonTex, roughness: 0.90 }));
  const cushionTrimMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6d6b0, roughness: 0.85 }));

  const zabutonGeo = (() => {
    const w = 0.72, d = 0.72, h = 0.115;
    const geo = new THREE.BoxGeometry(w, h, d, 10, 4, 10);
    const gp = geo.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      const x = gp.getX(i), y = gp.getY(i), z = gp.getZ(i);
      const nx = x / (w * 0.5), nz = z / (d * 0.5);
      const r2 = Math.min(1.0, (nx * nx + nz * nz) * 0.58);
      const puff = Math.cos(r2 * Math.PI * 0.5);
      const dimple = Math.exp(-(nx * nx + nz * nz) * 14.0) * 0.24;
      gp.setY(i, y > 0 ? y * (0.48 + 0.74 * puff - dimple) : y * (0.64 + 0.36 * puff));
      const shrink = 1.0 - 0.06 * Math.abs(nx * nz);
      gp.setX(i, x * shrink);
      gp.setZ(i, z * shrink);
    }
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();

  // 安全坐标校核：围炉同步前移至 (1.48, -2.45)，茶桌同步前移至 (3.08, -2.33) 宽 1.18x0.78
  // 以下 3 只座布団同步前移 +0.50m，距桌腿与围炉均留足净距，彻底零穿模！
  [
    [-0.08, -2.22, 0.16, cushionIndigoMat],
    [2.95, -1.22, -0.08, cushionMat],
    [4.22, -2.34, 0.12, cushionIndigoMat],
  ].forEach(([cx, cz, ry, mat]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0.008, cz);
    cg.rotation.y = ry;
    const pad = new THREE.Mesh(zabutonGeo, mat);
    pad.position.y = 0.060;
    pad.castShadow = true;
    pad.receiveShadow = true;
    cg.add(pad);
    [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]].forEach(([tx, tz]) => {
      const tassel = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 7, 6)), cushionTrimMat);
      tassel.position.set(tx, 0.048, tz);
      cg.add(tassel);
    });
    cg.add(H.createContactShadowDecal(tracker, { w: 0.90, d: 0.90, opacity: 0.36, shape: 'rect' }));
    root.add(cg);
  });

  // 2.2 木屐鞋台（倒角式台踏板 + 精致雕齿桐木木屐与人字织锦鼻绪）
  const shoeStep = new THREE.Group();
  shoeStep.position.set(-12.4, 0, 2.45);
  root.add(shoeStep);
  const stepPlank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 0.10, 0.50)), darkCedarMat);
  stepPlank.position.y = 0.06;
  const stepLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.50, 0.028, 0.54)), carvedOakMat);
  stepLip.position.y = 0.115;
  shoeStep.add(stepPlank, stepLip);
  [[-0.35, 0x7c2d2d], [-0.14, 0x7c2d2d], [0.22, 0x1e3a8a], [0.43, 0x1e3a8a]].forEach(([gx, strapCol]) => {
    const strapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: strapCol, roughness: 0.68 }));
    const sole = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.115, 0.028, 0.25)), warmWoodMat);
    sole.position.set(gx, 0.175, 0);
    const tooth1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.112, 0.036, 0.024)), darkCedarMat);
    tooth1.position.set(gx, 0.147, -0.065);
    const tooth2 = tooth1.clone();
    tooth2.position.z = 0.065;
    [-1, 1].forEach((side) => {
      const hanao = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.009, 0.11, 6)), strapMat);
      hanao.position.set(gx + side * 0.026, 0.198, -0.01);
      hanao.rotation.set(0.95, 0, -side * 0.42);
      shoeStep.add(hanao);
    });
    const knot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 8, 6)), strapMat);
    knot.position.set(gx, 0.196, -0.055);
    shoeStep.add(sole, tooth1, tooth2, knot);
  });

  // 2.3 旧剑道护具架与草靶（细雕面金格栅面具 + 漆胴甲 + 三片垂护腰 + 麻绳绕扎卷藁）
  const boguRack = new THREE.Group();
  boguRack.position.set(-12.50, 0, -3.65);
  root.add(boguRack);
  const boguPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 1.70, 0.11)), darkCedarMat);
  boguPost.position.y = 0.85;
  const boguCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.085, 0.095)), darkCedarMat);
  boguCross.position.y = 1.46;
  const boguBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.09, 0.52)), darkCedarMat);
  boguBase.position.y = 0.045;
  const boguLacquerMat = tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x2d2028, roughness: 0.30, metalness: 0.24, clearcoat: 0.65 }));
  const boguIndigoMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e324a, roughness: 0.72 }));
  const boguDo = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.26, 0.24, 0.52, 16, 1, false, -0.35, Math.PI + 0.7)),
    boguLacquerMat
  );
  boguDo.position.set(0, 1.06, 0.04);
  const boguMune = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.18, 0.06)), boguIndigoMat);
  boguMune.position.set(0, 1.32, 0.24);
  // 护腰三瓣垂（Tare）
  [-0.17, 0, 0.17].forEach((tx) => {
    const tare = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.26, 0.045)), boguIndigoMat);
    tare.position.set(tx, 0.68, 0.22);
    tare.rotation.x = -0.08;
    boguRack.add(tare);
  });
  // 剑道面具（蓝染头盔 + 弧面锻铁面金格栅 men-gane）
  const boguMen = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.185, 14, 12)), boguIndigoMat);
  boguMen.scale.set(0.92, 1.08, 1.04);
  boguMen.position.set(0, 1.65, 0.02);
  const menRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.015, 6, 16)), ironMat);
  menRim.scale.set(0.84, 1.08, 1);
  menRim.position.set(0, 1.64, 0.185);
  for (let g = -3; g <= 3; g++) {
    const barW = Math.sqrt(Math.max(0.02, 1 - (g / 3.6) * (g / 3.6))) * 0.23;
    const grilleBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0055, 0.0055, barW, 6)), ironMat);
    grilleBar.rotation.z = Math.PI * 0.5;
    grilleBar.position.set(0, 1.64 + g * 0.036, 0.195);
    boguRack.add(grilleBar);
  }
  const grilleVert = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.26, 6)), brassMat);
  grilleVert.position.set(0, 1.64, 0.198);
  const makiwaraPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.14, 1.42, 12)), darkCedarMat);
  makiwaraPost.position.set(-1.05, 0.71, 0.25);
  const strawWrap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.165, 0.165, 0.60, 14)), cushionMat);
  strawWrap.position.set(-1.05, 1.12, 0.25);
  // 卷藁五道麻绳扎箍
  for (let r = 0; r < 5; r++) {
    const rope = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168, 0.011, 6, 16)), agedBeamMat);
    rope.rotation.x = Math.PI * 0.5;
    rope.position.set(-1.05, 0.88 + r * 0.12, 0.25);
    boguRack.add(rope);
  }
  boguRack.add(boguPost, boguCross, boguBase, boguDo, boguMune, boguMen, menRim, grilleVert, makiwaraPost, strawWrap);

  // 2.4 实木铁箍劈柴桶（地炉旁 x: -1.65, z: -3.45：木条分缝实木桶 + 双铁箍 + 12 根不规则真实劈柴！）
  const firewoodGroup = new THREE.Group();
  firewoodGroup.position.set(-1.65, 0, -3.45);
  root.add(firewoodGroup);

  const woodBucketTex = makeCanvasTex(256, 256, (g, w, h) => {
    const staves = 14;
    const sw = w / staves;
    for (let s = 0; s < staves; s++) {
      const x0 = s * sw;
      const dt = (rand() - 0.5) * 18;
      g.fillStyle = `rgb(${Math.round(118 + dt)}, ${Math.round(82 + dt * 0.8)}, ${Math.round(52 + dt * 0.6)})`;
      g.fillRect(x0, 0, sw, h);
      g.fillStyle = 'rgba(32, 18, 8, 0.72)';
      g.fillRect(x0, 0, 2.5, h);
    }
  });
  const bucketWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: woodBucketTex,
    roughness: 0.84,
    side: THREE.DoubleSide,
  }));
  const bucketWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.34, 0.48, 18, 1, true)), bucketWoodMat);
  bucketWall.position.y = 0.24;
  bucketWall.castShadow = true;
  const bucketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.415, 0.018, 6, 20)), bucketWoodMat);
  bucketRim.rotation.x = Math.PI * 0.5;
  bucketRim.position.y = 0.48;
  const bucketBot = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.34, 16)), bucketWoodMat);
  bucketBot.rotation.x = -Math.PI * 0.5;
  bucketBot.position.y = 0.03;
  firewoodGroup.add(bucketWall, bucketRim, bucketBot);
  // 双道锻铁箍带
  [[0.12, 0.362], [0.38, 0.404]].forEach(([hy, hr]) => {
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hr, 0.014, 6, 22)), ironMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = hy;
    firewoodGroup.add(hoop);
  });
  // 12 根扇形/楔形不规则真实劈柴（浅暖木芯剖面 + 粗糙暗树皮外弧）
  const splitWoodHeartMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdab987, roughness: 0.86 }));
  const splitLogWedgeGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.076, 0.58, 4, 1, false, 0, Math.PI * 1.15));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + (i % 3) * 0.25;
    const rad = i < 4 ? 0.06 + (i % 2) * 0.05 : 0.16 + (i % 3) * 0.04;
    const log = new THREE.Mesh(
      splitLogWedgeGeo,
      [i % 2 === 0 ? logBarkMat : splitWoodHeartMat, splitWoodHeartMat, splitWoodHeartMat]
    );
    log.position.set(Math.cos(a) * rad, 0.32 + (i % 3) * 0.05, Math.sin(a) * rad);
    log.rotation.set((rand() - 0.5) * 0.34, a + rand() * 1.8, (rand() - 0.5) * 0.34);
    log.scale.set(0.82 + (i % 3) * 0.18, 0.86 + (i % 4) * 0.12, 0.78 + (i % 2) * 0.24);
    firewoodGroup.add(log);
  }

  // 哑光粗陶釉面大水缸（浴房旁 x: 7.9, z: -3.55：LatheGeometry 经典厚唇粗陶缸 + 哑光窑变粗陶纹理 roughness 0.68，告别黑烤漆保龄球！）
  const urnGroup = new THREE.Group();
  urnGroup.position.set(7.9, 0, -3.55);
  root.add(urnGroup);

  const stonewareTex = makeCanvasTex(256, 256, (g, w, h) => {
    const ug = g.createLinearGradient(0, 0, 0, h);
    ug.addColorStop(0.0, '#726256');
    ug.addColorStop(0.32, '#806e60');
    ug.addColorStop(0.68, '#6a5b51');
    ug.addColorStop(1.0, '#544840');
    g.fillStyle = ug;
    g.fillRect(0, 0, w, h);
    // 窑变粗陶自然流釉与陶土颗粒
    for (let i = 0; i < 480; i++) {
      g.fillStyle = i % 3 === 0 ? 'rgba(176,158,138,0.22)' : 'rgba(38,30,24,0.20)';
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 3, 2 + rand() * 5);
    }
    for (let s = 0; s < 16; s++) {
      g.fillStyle = 'rgba(154,142,126,0.22)';
      g.fillRect(rand() * w, 0, 6 + rand() * 12, 42 + rand() * 88);
    }
  });
  const urnMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stonewareTex,
    color: 0xc2b5a8,
    emissive: new THREE.Color(0x1a1410),
    emissiveIntensity: 0.12,
    bumpMap: pbrAshlar?.bumpMap || null,
    bumpScale: 0.014,
    roughness: 0.66,
    metalness: 0.04,
  }));
  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.36, 0.16),
    new THREE.Vector2(0.45, 0.44),
    new THREE.Vector2(0.44, 0.68),
    new THREE.Vector2(0.36, 0.82),
    new THREE.Vector2(0.40, 0.89),
    new THREE.Vector2(0.36, 0.91),
    new THREE.Vector2(0.32, 0.84),
    new THREE.Vector2(0.31, 0.74),
  ];
  const urnBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 24)), urnMat);
  urnBody.castShadow = true;
  const urnWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.32, 18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x264254, roughness: 0.12, metalness: 0.28 }))
  );
  urnWater.rotation.x = -Math.PI * 0.5;
  urnWater.position.y = 0.78;
  // 完整竹节水瓢（细竹柄 + 圆竹筒舀斗）
  const dipperStick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.014, 0.76, 8)), bambooMat);
  dipperStick.rotation.z = Math.PI * 0.5;
  dipperStick.position.set(0.06, 0.92, 0);
  const dipperCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.062, 0.11, 12)), bambooMat);
  dipperCup.position.set(-0.28, 0.91, 0);
  urnGroup.add(urnBody, urnWater, dipperStick, dipperCup);

  // 2.5 挂在柱上的暖黄和纸灯笼（大幅收束 halo 尺寸至 0.76、低透明度，彻底根除墙面 PPT 大黄光饼！）
  const washiLanterns = [];
  const washiPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: new THREE.Color(0xffb858),
    emissiveIntensity: 1.15,
    roughness: 0.48,
  }));
  // 灯笼正前透光和纸家纹徽贴片材质（贴合圆柱弧面且嵌入四角木肋之间零穿模）
  const washiCrestPatchGeo = tracker.geo(new THREE.CylinderGeometry(0.163, 0.163, 0.21, 10, 1, true, -0.58, 1.16));
  const washiCrestMat = jikanCrestTex
    ? tracker.mat(new THREE.MeshStandardMaterial({
        map: jikanCrestTex,
        color: 0xfff4dd,
        emissive: new THREE.Color(0xffca7a),
        emissiveMap: jikanCrestTex,
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.86,
        roughness: 0.52,
        metalness: 0.04,
      }))
    : null;
  const tasselMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.78 }));
  // 挂在廊柱与空廊处的暖黄和纸灯笼（精准避开中央神龛 ±3.45 与灶台左壁 8.53，彻底零穿模！）
  [
    [-12.6, 3.65, -4.92],
    [-3.88, 3.72, -4.92],
    [3.88, 3.72, -4.92],
    [8.05, 3.65, -4.92],
    [-12.6, 3.68, 3.15],
    [12.6, 3.68, 3.15],
  ].forEach(([lx, ly, lz], idx) => {
    const wallDirZ = lz < 0 ? -0.35 : 0.35;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.045, 0.42)), ironMat);
    arm.position.set(lx, ly + 0.36, lz + wallDirZ * 0.5);
    const armScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.015, 6, 12, Math.PI * 1.25)), ironMat);
    armScroll.position.set(lx, ly + 0.25, lz + wallDirZ * 0.62);
    armScroll.rotation.y = Math.PI * 0.5;
    root.add(arm, armScroll);

    const lg = new THREE.Group();
    // 枢轴精准锚定于横臂底面 (ly + 0.34)，补建 0.068m 锻铁挂链与灯顶环物理衔接，彻底消除 5.25cm 悬空且摆动不脱钩！
    lg.position.set(lx, ly + 0.34, lz);
    const armEye = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.005, 6, 10)), ironMat);
    armEye.position.y = 0.002;
    const chainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.068, 6)), ironMat);
    chainRod.position.y = -0.024;
    const topLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.022, 0.0055, 6, 12)), brassMat);
    topLoop.position.y = -0.056;

    const dropY = -0.34;
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.16, 0.44, 12)), washiPaperMat);
    body.position.y = dropY;
    const capT = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.19, 0.07, 12)), agedBeamMat);
    capT.position.y = dropY + 0.25;
    const capB = capT.clone();
    capB.position.y = dropY - 0.25;
    const brassRingT = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168, 0.012, 6, 14)), brassMat);
    brassRingT.rotation.x = Math.PI * 0.5;
    brassRingT.position.y = dropY + 0.14;
    const brassRingB = brassRingT.clone();
    brassRingB.position.y = dropY - 0.14;
    for (let r = 0; r < 4; r++) {
      const ra = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.020, 0.44, 0.020)), darkCedarMat);
      rib.position.set(Math.cos(ra) * 0.166, dropY, Math.sin(ra) * 0.166);
      lg.add(rib);
    }
    if (washiCrestMat) {
      const crestPatch = new THREE.Mesh(washiCrestPatchGeo, washiCrestMat);
      crestPatch.position.y = dropY;
      lg.add(crestPatch);
    }
    const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.20, 6)), tasselMat);
    tassel.position.y = dropY - 0.38;
    // 克制柔和微光晕（直径 0.76m，透明度 0.20，彻底消灭墙面大黄光饼！）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc876,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = dropY;
    halo.scale.set(0.76, 0.76, 1);
    lg.add(armEye, chainRod, topLoop, body, capT, capB, brassRingT, brassRingB, tassel, halo);
    root.add(lg);
    washiLanterns.push({ group: lg, haloMat, phase: idx * 1.17 });
  });

  // 庭院 3A 精雕和风春日石灯笼（带八角阶梯基座 + 收腰石竿 + 仰莲中台 + 六柱镂空火袋 + 翘角六角雪覆石笠 + 宝珠顶！）
  const kasugaStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(darkStoneTex ? { map: darkStoneTex } : {}),
    color: 0xaab4c0,
    roughness: 0.86,
    metalness: 0.04,
    ...pbrMatChannels(pbrAshlar, 1.4, 1.4, 0.52, 0.52),
  }));
  const kasugaMossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x607368,
    roughness: 0.90,
    metalness: 0.02,
  }));
  function buildCarvedKasugaLantern(height = 1.55, seedOffset = 0) {
    const s = height / 1.55;
    const g = new THREE.Group();
    // 1. 阶梯六角基座（kiso）+ 覆莲座（kaeribana）
    const kiso = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28 * s, 0.34 * s, 0.14 * s, 6)), kasugaStoneMat);
    kiso.position.y = 0.07 * s;
    kiso.castShadow = true;
    kiso.receiveShadow = true;
    const kaeri = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.25 * s, 0.0),
      new THREE.Vector2(0.23 * s, 0.05 * s),
      new THREE.Vector2(0.16 * s, 0.11 * s),
      new THREE.Vector2(0.13 * s, 0.14 * s),
    ], 12)), kasugaStoneMat);
    kaeri.position.y = 0.14 * s;
    // 2. 收腰八角石竿（sao）带中节饰环（fushi）
    const sao = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.125 * s, 0.0),
      new THREE.Vector2(0.098 * s, 0.18 * s),
      new THREE.Vector2(0.116 * s, 0.28 * s),
      new THREE.Vector2(0.092 * s, 0.36 * s),
      new THREE.Vector2(0.112 * s, 0.56 * s),
    ], 8)), kasugaStoneMat);
    sao.position.y = 0.28 * s;
    sao.castShadow = true;
    // 3. 仰莲中台（chudai）
    const chudai = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.11 * s, 0.0),
      new THREE.Vector2(0.19 * s, 0.05 * s),
      new THREE.Vector2(0.26 * s, 0.11 * s),
      new THREE.Vector2(0.27 * s, 0.15 * s),
      new THREE.Vector2(0.24 * s, 0.16 * s),
    ], 12)), kasugaStoneMat);
    chudai.position.y = 0.84 * s;
    chudai.castShadow = true;
    // 4. 六柱镂空火袋（hibukuro）+ 防过曝柔光和纸芯
    const fireH = 0.27 * s;
    const fireBaseY = 1.00 * s;
    const pillarR = 0.165 * s;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024 * s, 0.028 * s, fireH, 6)), kasugaStoneMat);
      post.position.set(Math.cos(a) * pillarR, fireBaseY + fireH * 0.5, Math.sin(a) * pillarR);
      g.add(post);
    }
    const fireCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: new THREE.Color(0xffb44c),
      emissiveIntensity: 1.05,
      roughness: 0.46,
    }));
    const fireCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125 * s, 0.125 * s, fireH * 0.86, 6)), fireCoreMat);
    fireCore.position.y = fireBaseY + fireH * 0.5;
    // 5. 翘角六角石笠（kasa）+ 积雪顶帽 + 莲蕾宝珠（hoju）
    const kasaBaseY = fireBaseY + fireH;
    const kasa = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.38 * s, -0.02 * s),
      new THREE.Vector2(0.36 * s, 0.02 * s),
      new THREE.Vector2(0.28 * s, 0.09 * s),
      new THREE.Vector2(0.16 * s, 0.17 * s),
      new THREE.Vector2(0.08 * s, 0.22 * s),
    ], 6)), kasugaStoneMat);
    kasa.position.y = kasaBaseY;
    kasa.castShadow = true;
    const kasaSnow = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.35 * s, 0.015 * s),
      new THREE.Vector2(0.26 * s, 0.095 * s),
      new THREE.Vector2(0.15 * s, 0.175 * s),
      new THREE.Vector2(0.075 * s, 0.225 * s),
    ], 6)), snowGroundMat);
    kasaSnow.position.y = kasaBaseY + 0.012 * s;
    const hoju = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.072 * s, 0.015 * s),
      new THREE.Vector2(0.056 * s, 0.055 * s),
      new THREE.Vector2(0.068 * s, 0.10 * s),
      new THREE.Vector2(0.036 * s, 0.16 * s),
      new THREE.Vector2(0.004, 0.21 * s),
    ], 10)), kasugaStoneMat);
    hoju.position.y = kasaBaseY + 0.21 * s;
    // 底座角隅苔痕点缀
    const mossAccent = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.29 * s, 0.345 * s, 0.045 * s, 6)), kasugaMossMat);
    mossAccent.position.y = 0.022 * s;
    g.add(kiso, mossAccent, kaeri, sao, chudai, fireCore, kasa, kasaSnow, hoju);
    return {
      group: g,
      update(el, env) {
        const nf = env?.nightFactor ?? 0.3;
        const df = env?.duskFactor ?? 0.5;
        const flick = 0.94 + 0.06 * Math.sin(el * 5.2 + seedOffset) + 0.03 * Math.cos(el * 9.1 + seedOffset * 1.7);
        fireCoreMat.emissiveIntensity = Math.min(1.25, (0.72 + df * 0.24 + nf * 0.32) * flick);
      },
    };
  }

  // 后院 2 座精准避让古红梅枝干与雪见灯笼；前院 2 座稳坐 -0.18 青石面且远离柴棚与前景柱
  const stoneLanterns = [
    [-4.15, sampleSnowFieldWorldY(-4.15, -7.75) - 0.04, -7.75, 1.56],
    [5.65, sampleSnowFieldWorldY(5.65, -8.85) - 0.04, -8.85, 1.62],
    [-12.4, -0.18, 4.35, 1.48],
    [11.2, -0.18, 4.15, 1.48],
  ].map(([x, y, z, h], idx) => {
    const sl = buildCarvedKasugaLantern(h, idx * 1.73);
    sl.group.position.set(x, y, z);
    root.add(sl.group);
    return sl;
  });

  // 2.6 平缓连续起伏雪坡（彻底告别 76 颗圆鼓“大白馒头”雪饼！）、散落红梅花瓣、16 段倒角自然青石踏脚石（严格避让水洼与台阶！）
  // (a) 3 片边缘无痕没入地面的低缓连绵雪坡带（后檐雪裙叠加 sampleSnowFieldWorldY 贴地无缝）
  function buildSoftSnowBlanket(w, d, peakH, segX, segZ, seedVal, baseOffsetFn = null) {
    const geo = tracker.geo(new THREE.PlaneGeometry(w, d, segX, segZ));
    geo.rotateX(-Math.PI * 0.5);
    const p = geo.attributes.position;
    const hw = w * 0.5;
    const hd = d * 0.5;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vz = p.getZ(i);
      const ex = Math.max(0, 1.0 - Math.pow(Math.abs(vx) / hw, 2.2));
      const ez = Math.max(0, 1.0 - Math.pow(Math.abs(vz) / hd, 2.2));
      const mask = ex * ez;
      const undul = 0.72 + 0.28 * Math.sin(vx * 0.48 + seedVal) * Math.cos(vz * 1.1 - seedVal * 0.7);
      const baseY = baseOffsetFn ? baseOffsetFn(vx, vz) : 0;
      p.setY(i, baseY + mask * peakH * undul - (1.0 - mask) * 0.045);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, snowGroundMat);
    mesh.receiveShadow = true;
    return mesh;
  }
  const rearEaveSnowBlanket = buildSoftSnowBlanket(32.5, 1.85, 0.14, 48, 8, 1.3, (vx, vz) => sampleSnowFieldWorldY(vx, -6.15 + vz));
  rearEaveSnowBlanket.position.set(0, 0, -6.15);
  const frontSnowBankL = buildSoftSnowBlanket(9.5, 2.5, 0.13, 20, 8, 2.7);
  frontSnowBankL.position.set(-15.5, -0.17, 5.15);
  const frontSnowBankR = buildSoftSnowBlanket(9.5, 2.5, 0.13, 20, 8, 4.1);
  frontSnowBankR.position.set(15.5, -0.17, 5.15);
  root.add(rearEaveSnowBlanket, frontSnowBankL, frontSnowBankR);

  // (b) 散落红梅花瓣 (130 片，后院严格按 sampleSnowFieldWorldY(px, pz) + 0.012 动态贴雪，绝不悬浮！)
  const petalGeo = tracker.geo(new THREE.CircleGeometry(0.075, 5));
  petalGeo.rotateX(-Math.PI * 0.5);
  const petalInstMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, side: THREE.DoubleSide }));
  const petalInst = new THREE.InstancedMesh(petalGeo, petalInstMat, 130);
  const tmpCol = new THREE.Color();
  const petalHexes = [0xe11d48, 0xf43f5e, 0xfb7185, 0xfda4af, 0xfecdd3];
  for (let i = 0; i < 130; i++) {
    const onVeranda = i < 34;
    const px = onVeranda ? (rand() - 0.5) * 26 : (rand() - 0.5) * 28;
    const pz = onVeranda ? -5.15 + rand() * 1.25 : -6.1 - rand() * 6.8;
    const py = onVeranda ? 0.015 : sampleSnowFieldWorldY(px, pz) + 0.012 + rand() * 0.008;
    dummy.position.set(px, py, pz);
    dummy.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.75 + rand() * 0.85);
    dummy.updateMatrix();
    petalInst.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(petalHexes[i % petalHexes.length]);
    petalInst.setColorAt(i, tmpCol);
  }
  petalInst.instanceMatrix.needsUpdate = true;
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  root.add(petalInst);

  // (c) 彻底清除原 112 枚地板黑色圆钉头 nailInst（杜绝木地板芝麻黑点噪点！）

  // (d) 16 细分倒角不规则自然青石踏脚石（彻底删去落在两处水洼与中央台阶上的踏脚石，告别 7 边形粗糙大圆饼！）
  const stoneSlabShape = new THREE.Shape();
  const slabSegs = 16;
  for (let s = 0; s < slabSegs; s++) {
    const a = (s / slabSegs) * Math.PI * 2;
    const r = 0.44 + 0.048 * Math.sin(a * 3.0 + 0.4) + 0.030 * Math.cos(a * 5.0 - 0.9);
    const sx = Math.cos(a) * r;
    const sy = Math.sin(a) * r * 0.82;
    if (s === 0) stoneSlabShape.moveTo(sx, sy);
    else stoneSlabShape.lineTo(sx, sy);
  }
  stoneSlabShape.closePath();
  const stepStoneGeo = tracker.geo(new THREE.ExtrudeGeometry(stoneSlabShape, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.024,
    bevelSegments: 2,
  }));
  stepStoneGeo.rotateX(-Math.PI * 0.5);
  // 天然手凿和风青石踏脚石（飛び石）专属 512×512 三通道（无砖缝、踏面微润 + 外缘粗凿与暗苔/暗泥 AO + 对齐 Sobel 法线）
  const jikanStepStoneSuite = (() => {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, roughnessMap: null, normalMap: null };
    }
    const sz = 512;
    let ts = 63149;
    const trand = () => { ts = (ts * 16807) % 2147483647; return (ts - 1) / 2147483646; };
    const dc = document.createElement('canvas'); dc.width = sz; dc.height = sz;
    const rc = document.createElement('canvas'); rc.width = sz; rc.height = sz;
    const hc = document.createElement('canvas'); hc.width = sz; hc.height = sz;
    const dg = dc.getContext('2d');
    const rg = rc.getContext('2d');
    const hg = hc.getContext('2d');
    if (!dg || !rg || !hg) return { map: null, roughnessMap: null, normalMap: null };

    // 整块天然安山岩青石板底色（中心温润踩踏青灰 -> 外圈风化深青与暗泥微苔缘）
    const baseG = dg.createRadialGradient(sz * 0.5, sz * 0.5, 24, sz * 0.5, sz * 0.5, sz * 0.56);
    baseG.addColorStop(0.0, '#7e8c9c');
    baseG.addColorStop(0.58, '#697787');
    baseG.addColorStop(0.86, '#525f6d');
    baseG.addColorStop(1.0, '#3a434a');
    dg.fillStyle = baseG;
    dg.fillRect(0, 0, sz, sz);

    const rBase = rg.createRadialGradient(sz * 0.5, sz * 0.5, 24, sz * 0.5, sz * 0.5, sz * 0.54);
    rBase.addColorStop(0.0, 'rgb(164,164,164)'); // 中心踩踏微润 ~0.64
    rBase.addColorStop(0.62, 'rgb(206,206,206)'); // 外围粗石 ~0.81
    rBase.addColorStop(1.0, 'rgb(242,242,242)'); // 边缘苔泥 ~0.95
    rg.fillStyle = rBase;
    rg.fillRect(0, 0, sz, sz);

    hg.fillStyle = 'rgb(168,168,168)';
    hg.fillRect(0, 0, sz, sz);

    // 柔和矿物云斑与天然石纹节理
    for (let i = 0; i < 42; i++) {
      const cx = trand() * sz;
      const cy = trand() * sz;
      const cr = 18 + trand() * 44;
      const bg = dg.createRadialGradient(cx, cy, 2, cx, cy, cr);
      bg.addColorStop(0, i % 3 === 0 ? 'rgba(30,38,48,0.20)' : (i % 3 === 1 ? 'rgba(202,216,232,0.14)' : 'rgba(66,78,60,0.14)'));
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      dg.fillStyle = bg;
      dg.beginPath(); dg.arc(cx, cy, cr, 0, Math.PI * 2); dg.fill();
    }
    // 细密粗凿石粒与微浅裂纹
    for (let i = 0; i < 3200; i++) {
      const px = trand() * sz;
      const py = trand() * sz;
      const ps = 1.4 + trand() * 2.2;
      const dark = trand() < 0.45;
      dg.fillStyle = dark ? 'rgba(20,26,34,0.24)' : 'rgba(222,234,246,0.16)';
      dg.fillRect(px, py, ps, ps);
      rg.fillStyle = dark ? 'rgba(245,245,245,0.24)' : 'rgba(135,135,135,0.18)';
      rg.fillRect(px, py, ps, ps);
      hg.fillStyle = dark ? 'rgba(46,46,46,0.26)' : 'rgba(232,232,232,0.22)';
      hg.fillRect(px, py, ps, ps);
    }
    // 天然微细石理浅纹
    for (let v = 0; v < 7; v++) {
      const x0 = trand() * sz;
      const y0 = trand() * sz;
      const ang = trand() * Math.PI * 2;
      const len = 70 + trand() * 140;
      dg.strokeStyle = 'rgba(24,30,38,0.26)';
      dg.lineWidth = 1.5;
      dg.beginPath();
      dg.moveTo(x0, y0);
      dg.quadraticCurveTo(x0 + Math.cos(ang + 0.3) * len * 0.5, y0 + Math.sin(ang + 0.3) * len * 0.5, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
      dg.stroke();
      hg.strokeStyle = 'rgba(36,36,36,0.45)';
      hg.lineWidth = 2.0;
      hg.beginPath();
      hg.moveTo(x0, y0);
      hg.quadraticCurveTo(x0 + Math.cos(ang + 0.3) * len * 0.5, y0 + Math.sin(ang + 0.3) * len * 0.5, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
      hg.stroke();
    }

    const wrap = (cv, srgb) => {
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1.15, 1.15);
      if (srgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!srgb && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return tracker.tex(t);
    };
    const norm = typeof worldTex?.createNormalFromCanvas === 'function'
      ? (() => {
          const n = worldTex.createNormalFromCanvas(hc, 2.5, { repeat: true, rx: 1.15, ry: 1.15 });
          return n ? tracker.tex(n) : null;
        })()
      : null;
    return { map: wrap(dc, true), roughnessMap: wrap(rc, false), normalMap: norm };
  })();

  const stepStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(jikanStepStoneSuite.map ? { map: jikanStepStoneSuite.map } : (darkStoneTex ? { map: darkStoneTex } : {})),
    color: 0xd0dce8,
    roughness: 0.94,
    metalness: 0.04,
    ...(jikanStepStoneSuite.normalMap
      ? { normalMap: jikanStepStoneSuite.normalMap, normalScale: new THREE.Vector2(0.98, 0.98) }
      : pbrMatChannels(pbrAshlar, 1.5, 1.5, 0.85, 0.85)),
    ...(jikanStepStoneSuite.roughnessMap ? { roughnessMap: jikanStepStoneSuite.roughnessMap } : {}),
  }));

  // 严格避让：前西水洼 (-3.20, 4.82)、前东水洼 (3.48, 4.92)、后院水洼 (-2.40, -7.25)、中央台阶 ([-2.75,2.75]×[3.65,4.85]) 及柴棚/行灯
  const safeStoneCoords = [];
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const x = -9.5 + t * 19.0;
    let z = -6.7 - Math.sin(t * Math.PI * 2) * 1.45;
    // 避开后院水洼 (-2.40, -7.25, rx=1.62, rz=0.90)
    const pdx = (x - (-2.40)) / 2.15;
    const pdz = (z - (-7.25)) / 1.32;
    if (pdx * pdx + pdz * pdz < 1.0) continue;
    safeStoneCoords.push({ x, y: sampleSnowFieldWorldY(x, z) - 0.025, z, s: 0.82 + (i % 3) * 0.14 });
  }
  // 前院踏脚石：完全移除砸水洼的 k=4 (-3.60) / k=7 (3.45) 与砸台阶的 k=5 / k=6，仅保留清晰外侧步径 + 台阶正前方迎宾青石！
  [
    { x: -13.2, y: -0.19, z: 5.15, s: 0.92 },
    { x: -7.15, y: -0.19, z: 5.18, s: 0.90 },
    { x: -0.10, y: -0.19, z: 5.26, s: 1.04 },
    { x: 1.05, y: -0.19, z: 5.62, s: 0.88 },
    { x: 6.45, y: -0.19, z: 5.05, s: 0.92 },
    { x: 8.65, y: -0.19, z: 4.92, s: 0.96 },
    { x: 10.85, y: -0.19, z: 5.08, s: 0.90 },
    { x: 13.05, y: -0.19, z: 4.95, s: 0.94 },
  ].forEach((st) => safeStoneCoords.push(st));

  const stepStoneInst = new THREE.InstancedMesh(stepStoneGeo, stepStoneMat, safeStoneCoords.length);
  const stepStoneTints = [0xdce6f0, 0xc8d4e2, 0xe4ecf4, 0xbfd0de, 0xd4dde6, 0xcbd8e4];
  for (let i = 0; i < safeStoneCoords.length; i++) {
    const st = safeStoneCoords[i];
    dummy.position.set(st.x, st.y, st.z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(st.s * 1.12, 1.0, st.s * 0.96);
    dummy.updateMatrix();
    stepStoneInst.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(stepStoneTints[i % stepStoneTints.length]);
    stepStoneInst.setColorAt(i, tmpCol);
  }
  stepStoneInst.instanceMatrix.needsUpdate = true;
  if (stepStoneInst.instanceColor) stepStoneInst.instanceColor.needsUpdate = true;
  stepStoneInst.receiveShadow = true;
  root.add(stepStoneInst);

  // ===========================================================================
  // PASS 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
  // 室内暖橙炭火与灯笼琥珀光 vs 后院雪梅月蓝斜光体积柱 + 蒸汽/茶烟/院雪粒子
  // ===========================================================================

  // 3.1 映画冷暖对比光源组
  const hearthLight = new THREE.PointLight(0xff8432, 4.4, 15.5, 1.45);
  hearthLight.position.set(1.48, 1.35, -1.75);
  root.add(hearthLight);

  const leftLanternLight = new THREE.PointLight(0xffbd64, 2.3, 14, 1.6);
  leftLanternLight.position.set(-8.8, 3.4, -1.2);
  root.add(leftLanternLight);

  const bathWarmLight = new THREE.PointLight(0xffb45c, 2.2, 12.5, 1.6);
  bathWarmLight.position.set(10.2, 2.5, -3.2);
  root.add(bathWarmLight);

  const shrineLight = new THREE.PointLight(0xffd794, 1.5, 9.5, 1.7);
  shrineLight.position.set(0, 3.65, -3.55);
  root.add(shrineLight);

  const gardenMoonLight = new THREE.PointLight(0x8ec5ff, 3.4, 26, 1.35);
  gardenMoonLight.position.set(-1.5, 6.2, -9.8);
  root.add(gardenMoonLight);

  // 3.2 后廊外檐清冷月蓝斜光体积柱（后移至 z ≈ -6.8..-7.4 外檐外侧、抬高 Y 将顶口严实藏入屋檐上方、低透明度 0.08，彻底消灭顶底白斑圆盘！）
  const moonShafts = [
    { x: -7.2, y: 4.85, z: -6.8, rz: 0.18, rx: -0.26, topR: 0.72, botR: 1.95, h: 12.8 },
    { x: -4.8, y: 4.95, z: -7.4, rz: 0.14, rx: -0.26, topR: 0.68, botR: 1.85, h: 12.8 },
    { x: 5.9, y: 4.85, z: -6.8, rz: 0.16, rx: -0.26, topR: 0.74, botR: 2.00, h: 12.8 },
  ].map((cfg) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: cfg.topR,
      botR: cfg.botR,
      height: cfg.h,
      color: 0x9ecbff,
      opacity: 0.08,
      readabilityBoost: 0.85,
    });
    sh.mesh.position.set(cfg.x, cfg.y, cfg.z);
    sh.mesh.rotation.set(cfg.rx, 0, cfg.rz);
    root.add(sh.mesh);
    return sh;
  });

  // 3.3 浴房温润水汽粒子与茶壶口细密茶烟
  const steamMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xf4f9ff,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }));
  const bathSteamPuffs = [];
  for (let i = 0; i < 20; i++) {
    const sp = new THREE.Sprite(steamMat);
    const phase = i / 20;
    const lowSurface = i < 5;
    sp.position.set(
      10.38 + (rand() - 0.5) * (lowSurface ? 0.95 : 1.75),
      (lowSurface ? 0.80 : 0.90) + phase * (lowSurface ? 0.95 : 3.0),
      -4.38 + (rand() - 0.5) * (lowSurface ? 0.75 : 0.9)
    );
    root.add(sp);
    bathSteamPuffs.push({
      sp,
      phase,
      ox: sp.position.x,
      oz: sp.position.z,
      speed: lowSurface ? (0.16 + rand() * 0.08) : (0.22 + rand() * 0.14),
      lowSurface,
    });
  }

  const teaSteamMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff5e4,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  }));
  const teaSteamPuffs = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(teaSteamMat);
    const phase = i / 10;
    sp.position.set(1.68, 0.95 + phase * 1.45, -2.45);
    root.add(sp);
    teaSteamPuffs.push({ sp, phase, speed: 0.38 + rand() * 0.18 });
  }

  // 3.4 后院静谧飞雪（常驻冬雪氛围，与创意亮点①旋雪联动）
  const yardSnowCount = 72;
  const yardSnowGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.24));
  const yardSnowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('snow'),
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const yardSnowInst = new THREE.InstancedMesh(yardSnowGeo, yardSnowMat, yardSnowCount);
  const yardSnowData = [];
  for (let i = 0; i < yardSnowCount; i++) {
    yardSnowData.push({
      x: (rand() - 0.5) * 32,
      y: rand() * 7.5,
      z: -6.0 - rand() * 8.5,
      vy: 0.48 + rand() * 0.52,
      phase: rand() * Math.PI * 2,
      scale: 0.55 + rand() * 0.75,
    });
  }
  root.add(yardSnowInst);

  // ===========================================================================
  // PASS 4 · 创意化（Signature Innovations & Rich Micro-Interactions）
  // 2 项招牌创意演出 + 5 处高密度微交互（全部配 FloorMarker 与专属 3D 动态视觉演出）
  // ===========================================================================

  // 4.1 【创意亮点①】竹剑素振演练：腾空虚影竹剑 + 自定义 GLSL 青白剑风月牙弧光 + 54 片旋雪红梅龙卷
  const spiritShinai = createShinaiMesh();
  spiritShinai.visible = false;
  spiritShinai.position.set(-6.2, 1.55, -2.2);
  root.add(spiritShinai);

  // 3D 剑风月牙弧光（自定义 GLSL Additive Shader）
  const slashGeo = tracker.geo(new THREE.RingGeometry(1.15, 2.35, 36, 1, -Math.PI * 0.38, Math.PI * 0.92));
  const slashMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
      uColorInner: { value: new THREE.Color(0xffffff) },
      uColorOuter: { value: new THREE.Color(0x7dd3fc) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocal;
      void main() {
        vUv = uv;
        vLocal = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uOpacity;
      uniform vec3 uColorInner;
      uniform vec3 uColorOuter;
      varying vec2 vUv;
      varying vec3 vLocal;
      void main() {
        float r = length(vLocal.xy);
        float radial = smoothstep(1.15, 1.95, r) * (1.0 - smoothstep(2.05, 2.35, r));
        float ang = atan(vLocal.y, vLocal.x);
        float normA = clamp((ang + 1.2) / 2.9, 0.0, 1.0);
        float edgeMask = smoothstep(0.0, 0.25, normA) * (1.0 - smoothstep(0.75, 1.0, normA));
        float streak = 0.72 + 0.28 * sin(r * 22.0 - uProgress * 18.0);
        vec3 col = mix(uColorOuter, uColorInner, smoothstep(1.45, 2.15, r));
        float alpha = radial * edgeMask * streak * uOpacity;
        gl_FragColor = vec4(col * 1.45, alpha);
      }
    `,
  }));
  const slashArcMesh = new THREE.Mesh(slashGeo, slashMat);
  slashArcMesh.position.set(-6.2, 1.78, -2.05);
  slashArcMesh.rotation.set(0.18, -0.22, -0.45);
  slashArcMesh.visible = false;
  root.add(slashArcMesh);

  // 剑风激起的 54 片螺旋飞雪与梅瓣粒子
  const swirlCount = 54;
  const swirlGeo = tracker.geo(new THREE.PlaneGeometry(0.28, 0.28));
  const swirlMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('snow'),
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const swirlInst = new THREE.InstancedMesh(swirlGeo, swirlMat, swirlCount);
  const swirlData = [];
  for (let i = 0; i < swirlCount; i++) {
    swirlData.push({
      angle: (i / swirlCount) * Math.PI * 2,
      radius: 0.65 + rand() * 3.8,
      height: 0.2 + rand() * 2.8,
      speed: 2.8 + rand() * 3.4,
      isPlum: i % 3 === 0,
      scale: 0.55 + rand() * 0.75,
    });
    tmpCol.setHex(i % 3 === 0 ? 0xfda4af : 0xe0f2fe);
    swirlInst.setColorAt(i, tmpCol);
  }
  if (swirlInst.instanceColor) swirlInst.instanceColor.needsUpdate = true;
  swirlInst.visible = false;
  root.add(swirlInst);

  // 4.2 【创意亮点②】围炉煎茶与十五岁生日麦饼暖光：琥珀暖光晕环 + 36 枚上升祝福金尘
  const hearthAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffb35c,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const hearthAuraRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.6, 1.45, 36)), hearthAuraMat);
  hearthAuraRing.rotation.x = -Math.PI * 0.5;
  hearthAuraRing.position.set(1.48, 0.06, -2.45);
  hearthAuraRing.visible = false;
  root.add(hearthAuraRing);

  const goldMoteCount = 36;
  const goldMoteGeo = tracker.geo(new THREE.PlaneGeometry(0.22, 0.22));
  const goldMoteMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd680,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const goldMoteInst = new THREE.InstancedMesh(goldMoteGeo, goldMoteMat, goldMoteCount);
  const goldMoteData = [];
  for (let i = 0; i < goldMoteCount; i++) {
    goldMoteData.push({
      angle: rand() * Math.PI * 2,
      rad: 0.35 + rand() * 3.4,
      y0: 0.25 + rand() * 0.9,
      vy: 0.85 + rand() * 1.15,
      scale: 0.5 + rand() * 0.95,
    });
  }
  goldMoteInst.visible = false;
  root.add(goldMoteInst);

  // 4.3 草叶风铃声波涟漪（4 道碧绿与浅金同心声波环）
  const chimeRipples = [0x6ee7b7, 0xfde68a, 0x34d399, 0xfef08a].map((hex, idx) => {
    const rm = tracker.mat(new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const mesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.22, 0.32, 32)), rm);
    mesh.position.set(6.2, 3.45, -2.35);
    mesh.visible = false;
    root.add(mesh);
    return { mesh, mat: rm, delay: idx * 0.22 };
  });

  // 4.4 乌木鞘铁剑寒芒霜星（28 枚冰蓝星点）
  const frostSparkCount = 28;
  const frostSparkGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.18));
  const frostSparkMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const frostSparkInst = new THREE.InstancedMesh(frostSparkGeo, frostSparkMat, frostSparkCount);
  const frostSparkData = [];
  for (let i = 0; i < frostSparkCount; i++) {
    frostSparkData.push({
      ox: (rand() - 0.5) * 1.6,
      oy: (rand() - 0.3) * 0.95,
      oz: (rand() - 0.5) * 0.6,
      vx: (rand() - 0.5) * 0.45,
      vy: 0.25 + rand() * 0.55,
      phase: rand() * Math.PI * 2,
    });
  }
  frostSparkInst.visible = false;
  root.add(frostSparkInst);

  // 4.5 交互演出状态机变量
  const fxState = {
    suburiTime: -1,
    suburiCount: 0,
    hearthBoost: 1.0,
    hearthPulseTime: -1,
    hearthCount: 0,
    chimeTime: -1,
    chimeSwingAmp: 0,
    ebonyDrawTime: -1,
    bathCurtainTime: -1,
  };

  // 【P0-3】主角希尔维亚 & 紫发剑士霁岚 脚底双层柔和强接地接触阴影（内核心浓影 + 外漫射AO软影，彻底杜绝角色漂浮感！）
  function createActorDualContactShadow(initX, initZ) {
    const g = new THREE.Group();
    g.position.set(initX, 0, initZ);
    const inner = H.createContactShadowDecal(tracker, {
      w: 0.80,
      d: 0.38,
      opacity: 0.64,
      y: 0.012,
      color: 0x100c08,
      shape: 'oval',
    });
    const outer = H.createContactShadowDecal(tracker, {
      w: 1.52,
      d: 0.72,
      opacity: 0.36,
      y: 0.009,
      color: 0x161210,
      shape: 'oval',
    });
    g.add(outer, inner);
    root.add(g);
    return g;
  }
  // NPC 紫发剑士霁岚固定接地影 @ (4.6, -1.4)
  createActorDualContactShadow(4.6, -1.4);
  // 主角希尔维亚动态跟随接地影（在 update 中零 GC 跟随 env.playerX, env.playerZ）
  const playerContactShadow = createActorDualContactShadow(0, 0.5);

  // [P1-3] 隐藏全部交互与传送门悬浮八面体菱晶，地面光环实行「远离隐藏、走近柔显」
  function bindProximityMarker(fm, x, z, maxOp, showDist, fullDist) {
    let ringMesh = null;
    fm.group.traverse((ch) => {
      if (!ch || !ch.isMesh) return;
      if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
      } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ringMesh = ch;
        ch.material.uniforms.uOpacity.value = 0;
        ch.visible = false;
      }
    });
    return { fm, ringMesh, x, z, maxOp, showDist, fullDist };
  }

  const interMarkers = [
    { x: -6.2, z: -1.4, color: 0x7dd3fc },
    { x: 1.48, z: -1.1, color: 0xffb35c },
    { x: 6.2, z: -1.3, color: 0x6ee7b7 },
    { x: -8.6, z: -1.5, color: 0x93c5fd },
    { x: 10.6, z: -1.5, color: 0xfde68a },
  ].map((m) => {
    const fm = H.createFloorMarker(tracker, { color: m.color, radius: 0.52, isPortal: false, opacity: 0.22 });
    fm.group.position.set(m.x, 0, m.z);
    root.add(fm.group);
    return bindProximityMarker(fm, m.x, m.z, 0.22, 2.05, 1.15);
  });

  // 5 处高质感微交互定义
  const interactables = [
    {
      id: 'jikan_shinai_suburi',
      label: '竹剑素振演练',
      prompt: '按 [E] 提竹剑演练素振（剑风弧光与旋雪）',
      x: -6.2,
      z: -1.4,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.suburiTime = 0;
        fxState.suburiCount++;
        playSfx('wood');
        triggerAtmospherePulse({ color: 0xbae6fd, intensity: 6.2, x: -6.2, y: 2.8, z: -1.8 });
        const lines = [
          '竹剑破空劈落，青白剑风掠过松木地板，激起廊外落雪与红梅旋舞——「沉肩、定息、剑随心走。」老霁低沉的叮嘱仿佛仍在耳畔回响。',
          '又是一记利落的斜劈素振，清脆木击声在廊檐下久久不散。从今日起，这一双曾只握魔杖与茶杯的手，也有了护住前路的分量。',
        ];
        notify(lines[fxState.suburiCount % lines.length], 4600);
      },
    },
    {
      id: 'jikan_hearth_birthday',
      label: '围炉煎茶与十五岁生日麦饼',
      prompt: '按 [E] 拨旺围炉·烤十五岁生日麦饼煎茶',
      x: 1.48,
      z: -1.1,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.hearthBoost = 2.15;
        fxState.hearthPulseTime = 0;
        fxState.hearthCount++;
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xffa85c, intensity: 6.8, x: 1.48, y: 2.4, z: -1.6 });
        const lines = [
          '拨旺石砌地炉的通红炭火，烤网上的两块圆麦饼渐渐泛出焦金香气，铁壶茶雾袅袅升起——十五岁的生日虽身在千里异乡，霁馆这一炉暖火却把满院寒雪都融成了温柔。',
          '金黄麦饼与热茶的焦香漫过廊檐，细碎金尘随着暖雾升向木梁。霁岚笑着添了把新炭，异世界的悠闲时光，原来真的藏在这样朴素的烟火气里。',
        ];
        notify(lines[fxState.hearthCount % lines.length], 4800);
      },
    },
    {
      id: 'jikan_grass_chime',
      label: '拨动廊檐草叶风铃',
      prompt: '按 [E] 轻拨廊檐草叶风铃',
      x: 6.2,
      z: -1.3,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.chimeTime = 0;
        fxState.chimeSwingAmp = 1.0;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0x6ee7b7, intensity: 4.8, x: 6.2, y: 3.4, z: -2.1 });
        notify('指尖轻触青翠琉璃草叶，细铜风铃漾出清泠涟漪——恍惚又听见澄岚溪畔晚风轻拂、草叶小船随波漂远的温柔声响。', 4400);
      },
    },
    {
      id: 'jikan_ebony_sword',
      label: '轻触乌木剑鞘铁剑',
      prompt: '按 [E] 轻触乌木鞘铁剑（微出鞘三寸）',
      x: -8.6,
      z: -1.5,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.ebonyDrawTime = 0;
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 5.4, x: -8.6, y: 2.2, z: -2.6 });
        notify('乌木铁剑微出鞘三寸，素铁锋刃掠过一道凛冽寒芒，细碎霜星随息而落。老霁赠剑未曾多言，只道北境风雪深重，愿它伴你平安走过每一程。', 4600);
      },
    },
    {
      id: 'jikan_bath_curtain',
      label: '轻拂浴房青竹卷帘',
      prompt: '按 [E] 轻拂浴房青竹帘·感受暖泉水汽',
      x: 10.6,
      z: -1.5,
      radius: 2.15,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.bathCurtainTime = 0;
        tubWater.triggerRipple(0.5, 0.5);
        playSfx('water');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.2, x: 10.6, y: 2.2, z: -3.2 });
        notify('青竹帘轻轻晃动，桧木浴桶里腾起温润白雾与淡淡柏木清香。练完剑若能泡上一池热汤，再远的风雪路途也不算辛苦了。', 4200);
      },
    },
  ];

  // 4.6 使用 H.buildPortalsFromMeta 构建 4 个精准双向同步出口（同步隐藏悬浮八面体，走近柔显光环）
  const { portals, spawns, markers: rawPortalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    {
      chenglan_town: { x: -14.8, z: 0.9, spawnX: -12.6, spawnZ: 0.8, color: 0xf59e0b },
      chenglan_guild: { x: -14.4, z: -1.6, spawnX: -12.4, spawnZ: -0.9, color: 0xfbbf24 },
      northforest: { x: 14.8, z: -1.4, spawnX: 12.6, spawnZ: -0.8, color: 0x34d399 },
      glow_sheep_hill: { x: 14.6, z: 1.5, spawnX: 12.6, spawnZ: 1.3, color: 0xa7f3d0 },
    },
    SCENE_META.walkBounds
  );
  const portalMarkers = rawPortalMarkers.map((fm, idx) => {
    const pt = portals[idx];
    return bindProximityMarker(fm, pt ? pt.x : fm.group.position.x, pt ? pt.z : fm.group.position.z, 0.28, 3.2, 1.6);
  });

  // ===========================================================================
  // PASS 5 · 检查（Live Loop, Time/Weather Sync & Zero-Leak Disposal）
  // ===========================================================================
  const cTopDawn = new THREE.Color(0x4b85d9);
  const cMidDawn = new THREE.Color(0x9bc4f2);
  const cHorDawn = new THREE.Color(0xf6e6d6);
  const cTopDusk = new THREE.Color(0x1b234d);
  const cMidDusk = new THREE.Color(0x623f68);
  const cHorDusk = new THREE.Color(0xe69578);
  const cTopNight = new THREE.Color(0x091128);
  const cMidNight = new THREE.Color(0x162952);
  const cHorNight = new THREE.Color(0x2a4578);
  const tmpTop = new THREE.Color();
  const tmpMid = new THREE.Color();
  const tmpHor = new THREE.Color();

  function update(dt, elapsed, env) {
    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor || 0;
    const wind = env.windStrength || 0.25;
    const fogD = env.fogDensity || 0;
    const flash = env.lightningFlash || 0;

    // 1. 更新封闭雪院暮空幕墙昼夜色彩与星月
    const sumW = Math.max(0.001, sunF + duskF + nightF);
    tmpTop.setRGB(
      (cTopDawn.r * sunF + cTopDusk.r * duskF + cTopNight.r * nightF) / sumW,
      (cTopDawn.g * sunF + cTopDusk.g * duskF + cTopNight.g * nightF) / sumW,
      (cTopDawn.b * sunF + cTopDusk.b * duskF + cTopNight.b * nightF) / sumW
    );
    tmpMid.setRGB(
      (cMidDawn.r * sunF + cMidDusk.r * duskF + cMidNight.r * nightF) / sumW,
      (cMidDawn.g * sunF + cMidDusk.g * duskF + cMidNight.g * nightF) / sumW,
      (cMidDawn.b * sunF + cMidDusk.b * duskF + cMidNight.b * nightF) / sumW
    );
    tmpHor.setRGB(
      (cHorDawn.r * sunF + cHorDusk.r * duskF + cHorNight.r * nightF) / sumW,
      (cHorDawn.g * sunF + cHorDusk.g * duskF + cHorNight.g * nightF) / sumW,
      (cHorDawn.b * sunF + cHorDusk.b * duskF + cHorNight.b * nightF) / sumW
    );
    skyWallMat.uniforms.uTop.value.copy(tmpTop);
    skyWallMat.uniforms.uMid.value.copy(tmpMid);
    skyWallMat.uniforms.uHor.value.copy(tmpHor);
    skyWallMat.uniforms.uTime.value = elapsed;
    skyWallMat.uniforms.uNight.value = nightF + duskF * 0.45;
    skyWallMat.uniforms.uFlash.value = flash;

    // 2. 地炉火焰跃动、麦饼暖光与室内暖冷灯光响应昼夜（同步主角脚底双层接触阴影 & 温泉水微波）
    if (typeof env.playerX === 'number' && typeof env.playerZ === 'number') {
      playerContactShadow.position.set(env.playerX, 0, env.playerZ);
    }
    tubWater.update(elapsed, env);

    fxState.hearthBoost += (1.0 - fxState.hearthBoost) * Math.min(1, dt * 1.4);
    const fireFlicker = 0.9 + 0.14 * Math.sin(elapsed * 12.6) + 0.06 * Math.cos(elapsed * 21.3);
    hearthFlames.forEach((f, idx) => {
      f.scale.set(
        0.92 + 0.16 * Math.sin(elapsed * 10.5 + idx * 1.9),
        (0.84 + 0.34 * Math.sin(elapsed * 15.2 + idx * 2.3)) * fxState.hearthBoost,
        0.92 + 0.14 * Math.cos(elapsed * 9.8 + idx)
      );
    });
    charcoalMat.emissiveIntensity = Math.min(1.38, (0.96 + 0.24 * Math.sin(elapsed * 4.8)) * Math.min(1.22, fxState.hearthBoost));
    cakeMat.emissiveIntensity = 0.10 + (fxState.hearthBoost - 1.0) * 0.45;
    kettleGroup.rotation.z = Math.sin(elapsed * 2.1) * 0.016 * fxState.hearthBoost;

    const cozyBoost = 0.72 + duskF * 0.36 + nightF * 0.48 + fogD * 0.22;
    hearthLight.intensity = 3.4 * fireFlicker * fxState.hearthBoost * (0.85 + nightF * 0.25);
    leftLanternLight.intensity = 1.85 * cozyBoost * (0.95 + 0.05 * Math.sin(elapsed * 6.4));
    bathWarmLight.intensity = 1.85 * cozyBoost;
    shrineLight.intensity = 1.35 * cozyBoost;
    shojiWarmMat.emissiveIntensity = Math.min(1.18, 0.40 + duskF * 0.34 + nightF * 0.44);
    washiPaperMat.emissiveIntensity = Math.min(1.25, 0.76 + duskF * 0.26 + nightF * 0.34);
    if (washiCrestMat) {
      washiCrestMat.emissiveIntensity = Math.min(1.05, 0.50 + duskF * 0.24 + nightF * 0.32);
    }
    shrineCrestFaceMat.emissiveIntensity = 0.18 + duskF * 0.10 + nightF * 0.14;
    norenCrestMat.emissiveIntensity = 0.16 + duskF * 0.09 + nightF * 0.12;
    const winEmissive = Math.min(1.22, 0.42 + duskF * 0.38 + nightF * 0.46);
    for (let i = 0; i < recessedWinGlowMats.length; i++) {
      recessedWinGlowMats[i].emissiveIntensity = winEmissive;
    }

    // 后院月蓝斜光与体积光柱
    gardenMoonLight.color.setHex(sunF > 0.55 ? 0xdbeafe : duskF > 0.45 ? 0xa5b4fc : 0x7dd3fc);
    gardenMoonLight.intensity = 2.4 + nightF * 1.6 + duskF * 0.8 + flash * 3.5;
    const shaftHex = sunF > 0.55 ? 0xdceeff : duskF > 0.45 ? 0xb4c8ff : 0x7dd3fc;
    const shaftOp = 0.055 + sunF * 0.025 + duskF * 0.030 + nightF * 0.035 + flash * 0.08;
    moonShafts.forEach((sh) => sh.setState(shaftHex, shaftOp, elapsed));

    // 3. 烛火、克制柔和灯笼微晕（绝不拉回大黄光饼！）、汤屋热汽、石灯笼、樱梅树冠微颤
    shrineCandles.forEach((fl, i) => {
      fl.scale.y = 0.88 + 0.22 * Math.sin(elapsed * 11.4 + i * 2.1);
    });
    tableFlame.scale.y = 0.9 + 0.2 * Math.sin(elapsed * 13.0);

    washiLanterns.forEach((w) => {
      w.group.rotation.z = Math.sin(elapsed * (1.35 + wind * 1.4) + w.phase) * (0.028 + wind * 0.045);
      w.haloMat.opacity = Math.min(0.26, (0.12 + duskF * 0.09 + nightF * 0.12) * (0.94 + 0.06 * Math.sin(elapsed * 5.2 + w.phase)));
    });
    for (let i = 0; i < norenFlaps.length; i++) {
      const nf = norenFlaps[i];
      nf.pivot.rotation.x = Math.sin(elapsed * (1.45 + wind * 1.5) + nf.phase) * (0.018 + wind * 0.036);
    }
    for (let i = 0; i < porchLanterns.length; i++) {
      const pl = porchLanterns[i];
      pl.pivot.rotation.z = Math.sin(elapsed * (1.55 + wind * 1.6) + pl.phase) * (0.035 + wind * 0.055);
      pl.pivot.rotation.x = Math.cos(elapsed * 1.2 + pl.phase) * (0.018 + wind * 0.03);
      pl.haloMat.opacity = Math.min(0.28, (0.12 + duskF * 0.10 + nightF * 0.13) * (0.92 + 0.08 * Math.sin(elapsed * 5.8 + pl.phase)));
    }
    for (let i = 0; i < signboardSwings.length; i++) {
      const sb = signboardSwings[i];
      sb.pivot.rotation.x = Math.sin(elapsed * (1.25 + wind * 1.35) + sb.phase) * (0.025 + wind * 0.055);
    }
    const safeDt = Math.min(Math.max(dt || 0.016, 0.0001), 0.06);
    for (let i = 0; i < chimneySmokePuffs.length; i++) {
      const sm = chimneySmokePuffs[i];
      sm.phase = (sm.phase + safeDt * sm.speed * (0.85 + fxState.hearthBoost * 0.25)) % 1;
      const t = sm.phase;
      const riseY = t * 4.2;
      const driftX = Math.sin(elapsed * 0.85 + sm.seed + t * 3.8) * (0.35 + t * 0.9) - wind * t * 3.0;
      const driftZ = Math.cos(elapsed * 0.72 + sm.seed + t * 2.6) * (0.22 + t * 0.55);
      sm.sp.position.set(sm.ox + driftX, sm.oy + riseY, sm.oz + driftZ);
      const sc = 0.65 + t * 2.25;
      sm.sp.scale.set(sc * 1.15, sc * 0.92, 1);
      sm.mat.opacity = Math.sin(t * Math.PI) * (0.26 + duskF * 0.08 + nightF * 0.05);
    }
    stoneLanterns.forEach((sl) => sl.update(elapsed, env));
    snowPineL.update(elapsed, env);
    snowPineR.update(elapsed, env);
    for (let i = 0; i < courtyardShrubs.length; i++) {
      courtyardShrubs[i].update(elapsed, env);
    }

    // 同步方案 A 古梅 3×2 弧壳与 0.36× 内芯的实时 sunDir 透光 SSS、昼夜色温与微颤风场（零每帧 GC）
    plumCanopyUniforms.uPlumTime.value = elapsed;
    plumCanopyUniforms.uPlumWind.value = wind;
    plumCanopyUniforms.uPlumSunFactor.value = sunF;
    plumCanopyUniforms.uPlumDuskFactor.value = duskF;
    plumCanopyUniforms.uPlumNightFactor.value = nightF;
    if (
      env && env.sunDir &&
      Number.isFinite(Number(env.sunDir.x)) &&
      Number.isFinite(Number(env.sunDir.y)) &&
      Number.isFinite(Number(env.sunDir.z))
    ) {
      plumSunDirTmp.set(Number(env.sunDir.x), Number(env.sunDir.y), Number(env.sunDir.z));
      if (plumSunDirTmp.lengthSq() > 1e-6) {
        plumCanopyUniforms.uPlumSunDir.value.copy(plumSunDirTmp.normalize());
      }
    } else {
      plumSunDirTmp.set(-0.35, 0.58, -0.73).normalize();
      plumCanopyUniforms.uPlumSunDir.value.copy(plumSunDirTmp);
    }
    const sunW = Math.max(0.001, sunF + duskF + nightF);
    plumCanopyUniforms.uPlumSunColor.value.setRGB(
      (1.00 * sunF + 1.00 * duskF + 0.62 * nightF) / sunW,
      (0.96 * sunF + 0.80 * duskF + 0.78 * nightF) / sunW,
      (0.89 * sunF + 0.64 * duskF + 0.96 * nightF) / sunW
    );

    plumCanopies.forEach(({ canopy, seed }) => {
      const sway = 0.012 + wind * 0.032;
      canopy.rotation.z = Math.sin(elapsed * (1.40 + wind * 1.8) + seed * 1.7) * sway;
      canopy.rotation.x = Math.cos(elapsed * 1.08 + seed) * sway * 0.45;
    });

    // 4. 浴房温润蒸汽与茶壶口细密茶烟
    const bathBoost = fxState.bathCurtainTime >= 0 ? 1.0 + Math.sin(Math.min(1, fxState.bathCurtainTime / 2.2) * Math.PI) * 0.9 : 1.0;
    bathSteamPuffs.forEach((p) => {
      p.phase = (p.phase + dt * p.speed * bathBoost) % 1;
      const t = p.phase;
      p.sp.position.set(
        p.ox + Math.sin(elapsed * 1.1 + t * 5.0) * (p.lowSurface ? 0.16 : 0.28) + wind * t * (p.lowSurface ? 0.25 : 0.6),
        (p.lowSurface ? 0.80 : 0.95) + t * (p.lowSurface ? 0.95 : 3.2),
        p.oz + Math.cos(elapsed * 0.9 + t * 4.0) * (p.lowSurface ? 0.12 : 0.18)
      );
      const sc = (p.lowSurface ? (0.48 + t * 0.68) : (0.75 + t * 1.65)) * (0.85 + (bathBoost - 1.0) * 0.4);
      p.sp.scale.set(sc, sc * 0.85, 1);
    });
    steamMat.opacity = (0.24 + nightF * 0.08 + fogD * 0.1) * Math.min(1.4, bathBoost);

    teaSteamPuffs.forEach((p) => {
      p.phase = (p.phase + dt * p.speed * fxState.hearthBoost) % 1;
      const t = p.phase;
      p.sp.position.set(
        1.68 + Math.sin(elapsed * 2.2 + t * 6.0) * 0.10 + wind * t * 0.18,
        1.02 + t * 1.45,
        -2.45 + Math.cos(elapsed * 1.8 + t * 4.5) * 0.08
      );
      const sc = 0.24 + t * 0.58;
      p.sp.scale.set(sc, sc, 1);
    });
    teaSteamMat.opacity = Math.min(0.54, 0.24 * fxState.hearthBoost);

    // 5. 后院飘雪动画
    for (let i = 0; i < yardSnowCount; i++) {
      const s = yardSnowData[i];
      s.y -= s.vy * (0.75 + wind * 0.6) * dt;
      s.x += (Math.sin(elapsed * 1.4 + s.phase) * 0.45 - wind * 0.95) * dt;
      if (s.y < -0.2 || s.x < -18 || s.x > 18) {
        s.x = (rand() - 0.5) * 32;
        s.y = 6.8 + rand() * 1.4;
        s.z = -6.0 - rand() * 8.5;
      }
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(elapsed + s.phase, elapsed * 1.5, 0);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      yardSnowInst.setMatrixAt(i, dummy.matrix);
    }
    yardSnowInst.instanceMatrix.needsUpdate = true;

    // 6. 唯一精致草叶风铃随风摇曳（草叶 emissiveIntensity 严格 <= 0.08，温润柔美！）
    fxState.chimeSwingAmp = Math.max(0, fxState.chimeSwingAmp - dt * 0.42);
    const chimeSwing = (0.045 + wind * 0.14) + fxState.chimeSwingAmp * 0.36;
    chimeSwingGroup.rotation.z = Math.sin(elapsed * (2.6 + fxState.chimeSwingAmp * 3.8)) * chimeSwing;
    chimeSwingGroup.rotation.x = Math.cos(elapsed * 2.1) * chimeSwing * 0.48;
    glassLeafMat.emissiveIntensity = Math.min(0.08, 0.04 + fxState.chimeSwingAmp * 0.04);

    if (fxState.chimeTime >= 0) {
      fxState.chimeTime += dt;
      let anyAlive = false;
      chimeRipples.forEach((rp) => {
        const localT = fxState.chimeTime - rp.delay;
        if (localT > 0 && localT < 1.85) {
          anyAlive = true;
          const p = localT / 1.85;
          rp.mesh.visible = true;
          rp.mesh.scale.setScalar(1.0 + p * 8.2);
          rp.mat.opacity = Math.sin(p * Math.PI) * 0.72;
        } else {
          rp.mesh.visible = false;
        }
      });
      if (!anyAlive && fxState.chimeTime > 2.6) fxState.chimeTime = -1;
    }

    // 7. 【创意亮点①】竹剑素振演练：虚影挥斩 + 剑风月牙弧光 + 满院旋雪梅瓣龙卷
    if (fxState.suburiTime >= 0) {
      fxState.suburiTime += dt;
      const t = fxState.suburiTime;
      if (t < 1.35) {
        spiritShinai.visible = true;
        const p = Math.min(1, t / 0.52);
        const ease = 1 - Math.pow(1 - p, 3);
        spiritShinai.position.set(-6.2 + ease * 0.45, 1.85 - Math.sin(ease * Math.PI * 0.85) * 0.35, -2.15 + ease * 0.35);
        spiritShinai.rotation.set(0.25 + ease * 1.1, 0.2, 1.35 - ease * 2.65);

        slashArcMesh.visible = true;
        slashMat.uniforms.uProgress.value = t;
        slashMat.uniforms.uOpacity.value = Math.sin(Math.min(1, t / 0.95) * Math.PI) * 0.96;
        slashArcMesh.scale.setScalar(0.82 + Math.min(1, t / 0.65) * 0.68);
        slashArcMesh.rotation.z = -0.35 - t * 0.55;
      } else {
        spiritShinai.visible = false;
        slashArcMesh.visible = false;
      }

      if (t < 3.6) {
        swirlInst.visible = true;
        const fade = t < 0.35 ? t / 0.35 : Math.max(0, 1 - (t - 1.8) / 1.8);
        swirlMat.opacity = fade * 0.94;
        for (let i = 0; i < swirlCount; i++) {
          const d = swirlData[i];
          const ang = d.angle + t * d.speed;
          const r = d.radius + t * 1.15;
          const y = d.height + Math.sin(t * 2.8 + d.angle) * 0.55 + t * 0.42;
          dummy.position.set(-5.8 + Math.cos(ang) * r, Math.max(0.15, y), -1.9 + Math.sin(ang) * r * 0.55);
          dummy.rotation.set(t * 4.5 + d.angle, t * 5.2, d.angle);
          dummy.scale.setScalar(d.scale * (0.65 + fade * 0.5));
          dummy.updateMatrix();
          swirlInst.setMatrixAt(i, dummy.matrix);
        }
        swirlInst.instanceMatrix.needsUpdate = true;
      } else {
        swirlInst.visible = false;
        fxState.suburiTime = -1;
      }
    }

    // 8. 【创意亮点②】围炉十五岁生日麦饼暖光与祝福金尘上升
    if (fxState.hearthPulseTime >= 0) {
      fxState.hearthPulseTime += dt;
      const t = fxState.hearthPulseTime;
      if (t < 3.4) {
        const p = t / 3.4;
        hearthAuraRing.visible = true;
        hearthAuraRing.scale.setScalar(1.0 + p * 4.2);
        hearthAuraMat.opacity = Math.sin(p * Math.PI) * 0.55;

        goldMoteInst.visible = true;
        goldMoteMat.opacity = Math.sin(p * Math.PI) * 0.88;
        for (let i = 0; i < goldMoteCount; i++) {
          const gm = goldMoteData[i];
          const a = gm.angle + t * 0.95;
          const rad = gm.rad * (0.6 + p * 0.65);
          dummy.position.set(1.48 + Math.cos(a) * rad, gm.y0 + t * gm.vy, -2.35 + Math.sin(a) * rad * 0.6);
          dummy.rotation.set(0, 0, t * 1.8);
          dummy.scale.setScalar(gm.scale * (0.7 + 0.3 * Math.sin(t * 5 + i)));
          dummy.updateMatrix();
          goldMoteInst.setMatrixAt(i, dummy.matrix);
        }
        goldMoteInst.instanceMatrix.needsUpdate = true;
      } else {
        hearthAuraRing.visible = false;
        goldMoteInst.visible = false;
        fxState.hearthPulseTime = -1;
      }
    }

    // 9. 乌木鞘铁剑微出鞘三寸与霜星寒芒
    if (fxState.ebonyDrawTime >= 0) {
      fxState.ebonyDrawTime += dt;
      const t = fxState.ebonyDrawTime;
      if (t < 2.8) {
        const drawCurve = t < 0.5 ? t / 0.5 : t < 1.85 ? 1.0 : Math.max(0, 1 - (t - 1.85) / 0.95);
        ebonySwordSlide.position.x = 0.4 + drawCurve * 0.38;
        steelBladeMat.emissiveIntensity = 0.22 + drawCurve * 1.45;
        bladeGlintMat.opacity = drawCurve * (0.78 + 0.22 * Math.sin(elapsed * 16));

        frostSparkInst.visible = true;
        frostSparkMat.opacity = Math.sin(Math.min(1, t / 2.8) * Math.PI) * 0.92;
        for (let i = 0; i < frostSparkCount; i++) {
          const fs = frostSparkData[i];
          dummy.position.set(
            -8.45 + fs.ox + fs.vx * t,
            1.1 + fs.oy + fs.vy * t,
            -3.35 + fs.oz
          );
          dummy.rotation.set(0, 0, elapsed * 3.0 + fs.phase);
          dummy.scale.setScalar(0.65 + 0.45 * Math.sin(elapsed * 8 + fs.phase));
          dummy.updateMatrix();
          frostSparkInst.setMatrixAt(i, dummy.matrix);
        }
        frostSparkInst.instanceMatrix.needsUpdate = true;
      } else {
        ebonySwordSlide.position.x = 0.4;
        steelBladeMat.emissiveIntensity = 0.22;
        bladeGlintMat.opacity = 0;
        frostSparkInst.visible = false;
        fxState.ebonyDrawTime = -1;
      }
    }

    // 10. 浴房青竹帘轻拂波动
    if (fxState.bathCurtainTime >= 0) {
      fxState.bathCurtainTime += dt;
      const t = fxState.bathCurtainTime;
      if (t < 2.6) {
        bathCurtainPivot.rotation.x = -Math.sin((t / 2.6) * Math.PI) * 0.28 + Math.sin(t * 7.5) * 0.05 * (1 - t / 2.6);
      } else {
        bathCurtainPivot.rotation.x = 0;
        fxState.bathCurtainTime = -1;
      }
    } else {
      bathCurtainPivot.rotation.x = Math.sin(elapsed * 1.2) * (0.014 + wind * 0.025);
    }

    // 11. 更新全部门户与微交互地标光环（悬浮八面体恒隐，远离全隐、走近柔显）
    const px = typeof env.playerX === 'number' ? env.playerX : null;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : null;
    const updateProxMarker = (m) => {
      m.fm.update(elapsed);
      if (m.ringMesh && m.ringMesh.material && m.ringMesh.material.uniforms) {
        let prox = 0;
        if (px !== null && pz !== null) {
          const dist = Math.hypot(px - m.x, pz - m.z);
          if (dist < m.showDist) {
            const t = THREE.MathUtils.clamp((m.showDist - dist) / (m.showDist - m.fullDist), 0, 1);
            prox = t * t * (3 - 2 * t);
          }
        }
        const op = prox * (m.maxOp + 0.02 * Math.sin(elapsed * 2.4));
        m.ringMesh.material.uniforms.uOpacity.value = op;
        m.ringMesh.visible = op > 0.004;
      }
    };
    portalMarkers.forEach(updateProxMarker);
    interMarkers.forEach(updateProxMarker);
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [
      {
        spriteId: 'jilan',
        name: '霁岚',
        x: 4.6,
        z: -1.4,
        height: 2.4,
        facing: -1,
        greeting: '炉上的麦饼快烤好啦，渔先把竹剑放下，趁热喝口茶暖暖手吧。',
      },
    ],
    update,
    dispose() {
      tracker.dispose();
    },
  };
}
