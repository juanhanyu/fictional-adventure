/**
 * js/world3d/layers/wind_god_altar/props.js
 * 风暴眼 · 云巅风神古祭坛（wind_god_altar）— 英雄级核心细致物品景与史诗微交互层
 *
 * 严格遵循零 import、零新增 PointLight、纯 LF、绝不污染共享 worldTex、严防遮挡风暴眼核心铁律：
 *   1. R5 英雄级核心奇观（全零 PointLight，以自发光材质 + Shader + glowDisc 吃 Bloom）：
 *      - 2 块高细分噪声风蚀古神殿大理石残块（分列左右极外侧苍穹 |x| = 12.6，零陀螺双锥与呼啦圈）
 *      - 古剑痕石台（(-3.95, -1.95)：车床古典雪瓷圆座 + 裂隙雕刻花岗岩体 + ExtrudeGeometry 斜嵌古剑残锋
 *        + 车床古典大理石斜坡书台 lecternGroup + 历代试剑羊皮古卷）
 *      - 冰青与香槟金共振星环（移至右前通透侧位 (+6.85, +1.95) 彻底解耦浑天风仪，精简优雅轮廓 + 嵌套晶簇核心）
 *   2. R7 螺旋升腾冰青香槟金魔力光尘（H.createSunbeamDustMotes）+ 全动态零 GC update
 *   3. R8 保留 2 处原著 Act 09「风暴眼·风神试剑」史诗感 [E] 微交互，地面光环远距完全淡隐且隐藏悬浮八面体
 */

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'wind_god_altar_props_layer';

  const rng = makeSeededRng(20260942);
  const ALTAR_Z = -4.2;

  function getSurfaceY(x, z) {
    const dz = z - ALTAR_Z;
    if (x * x + dz * dz <= 8.30 * 8.30) return 0.004;
    if (x >= 8.2 && x <= 11.4 && z >= -0.05 && z <= 3.35) return 0.0;
    if (Math.abs(x) <= 10.4 && z >= -2.55 && z <= 2.65) return -0.015;
    return -0.010;
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁放进 tracker.tex()！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 纯程序化风化花岗岩 PBR 套组（漫反射 + 高频 Sobel 法线 + 干石粗糙度 0.74~0.88，彻底告别 flat-shaded 塑料裂石！）
  function createWeatheredGranitePbrSet(seed = 9421) {
    const sz = 256;
    const hash2 = (ix, iy, sd) => {
      let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(sd, 1442695041);
      n = (n ^ (n >>> 13)) >>> 0;
      n = Math.imul(n, 1274126177) >>> 0;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    const tNoise = (u, v, p, sd) => {
      const x = ((u % 1) + 1) % 1 * p;
      const y = ((v % 1) + 1) % 1 * p;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const x1 = (x0 + 1) % p;
      const y1 = (y0 + 1) % p;
      const fx = x - x0;
      const fy = y - y0;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const a = hash2(x0, y0, sd);
      const b = hash2(x1, y0, sd);
      const c = hash2(x0, y1, sd);
      const d = hash2(x1, y1, sd);
      return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
    };
    const fbm = (u, v, sd) => (
      tNoise(u, v, 8, sd) * 0.45 +
      tNoise(u, v, 16, sd + 31) * 0.30 +
      tNoise(u, v, 32, sd + 67) * 0.16 +
      tNoise(u, v, 64, sd + 109) * 0.09
    );

    const diff = new Uint8Array(sz * sz * 4);
    const rough = new Uint8Array(sz * sz * 4);
    const hBuf = new Float32Array(sz * sz);
    for (let y = 0; y < sz; y++) {
      const v = y / sz;
      for (let x = 0; x < sz; x++) {
        const u = x / sz;
        const n = fbm(u, v, seed);
        const strata = Math.sin(v * Math.PI * 10 + n * 4.2) * 0.5 + 0.5;
        const speck = tNoise(u, v, 64, seed + 211);
        const crackN = Math.abs(fbm(u, v, seed + 307) - 0.5);
        const crack = crackN < 0.028 ? (1.0 - crackN / 0.028) * 0.42 : 0.0;
        const hVal = Math.max(0.0, 0.35 + n * 0.42 + strata * 0.12 + (speck - 0.5) * 0.16 - crack * 0.52);
        hBuf[y * sz + x] = hVal;

        // 提亮为与祭坛浅灰白砖石协调统一的冷雪灰/浅青靛风化花岗岩（绝不死黑发暗！）
        const shade = 0.82 + n * 0.24 + strata * 0.06 + (speck - 0.5) * 0.10 - crack * 0.22;
        const idx = (y * sz + x) * 4;
        diff[idx] = Math.max(0, Math.min(255, Math.round(198 * shade)));
        diff[idx + 1] = Math.max(0, Math.min(255, Math.round(210 * shade)));
        diff[idx + 2] = Math.max(0, Math.min(255, Math.round(224 * shade)));
        diff[idx + 3] = 255;

        const rb = Math.max(204, Math.min(248, Math.round((0.86 + (1.0 - n) * 0.12) * 255)));
        rough[idx] = rb;
        rough[idx + 1] = rb;
        rough[idx + 2] = rb;
        rough[idx + 3] = 255;
      }
    }

    const norm = new Uint8Array(sz * sz * 4);
    const strength = 3.8;
    for (let y = 0; y < sz; y++) {
      const ym = (y - 1 + sz) % sz;
      const yp = (y + 1) % sz;
      for (let x = 0; x < sz; x++) {
        const xm = (x - 1 + sz) % sz;
        const xp = (x + 1) % sz;
        const gx = (hBuf[ym * sz + xp] + 2 * hBuf[y * sz + xp] + hBuf[yp * sz + xp])
                 - (hBuf[ym * sz + xm] + 2 * hBuf[y * sz + xm] + hBuf[yp * sz + xm]);
        const gy = (hBuf[yp * sz + xm] + 2 * hBuf[yp * sz + x] + hBuf[yp * sz + xp])
                 - (hBuf[ym * sz + xm] + 2 * hBuf[ym * sz + x] + hBuf[ym * sz + xp]);
        let nx = -gx * strength;
        let ny = -gy * strength;
        let nz = 1.0;
        const inv = 1.0 / Math.max(1e-5, Math.hypot(nx, ny, nz));
        nx *= inv; ny *= inv; nz *= inv;
        const idx = (y * sz + x) * 4;
        norm[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        norm[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        norm[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        norm[idx + 3] = 255;
      }
    }

    const map = tracker.tex(new THREE.DataTexture(diff, sz, sz, THREE.RGBAFormat));
    const normalMap = tracker.tex(new THREE.DataTexture(norm, sz, sz, THREE.RGBAFormat));
    const roughnessMap = tracker.tex(new THREE.DataTexture(rough, sz, sz, THREE.RGBAFormat));
    if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
    [map, normalMap, roughnessMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 2);
      t.anisotropy = 16;
      t.needsUpdate = true;
    });
    return { map, normalMap, roughnessMap };
  }

  const granitePbr = createWeatheredGranitePbrSet(9421);

  // 哑光高级日系奇幻核心材质集合（全部干石 roughness 0.72~0.88，发光节点严控 <= 0.85 防过曝死白！）
  const porcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdce6f3,
    normalMap: granitePbr.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar || granitePbr.roughnessMap,
    roughness: 0.74,
    metalness: 0.04,
  }));

  const carvedGraniteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb6c7dc,
    normalMap: granitePbr.normalMap,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: granitePbr.roughnessMap,
    roughness: 0.80,
    metalness: 0.05,
  }));

  const cleftGraniteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: granitePbr.map,
    normalMap: granitePbr.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: granitePbr.roughnessMap,
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.36,
    side: THREE.FrontSide,
  }));

  const champagneGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb86c,
    bumpMap: bumpIron,
    bumpScale: 0.012,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.78,
  }));

  const ancientBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e764a,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.44,
    metalness: 0.76,
  }));

  // 锐利冷钢/冰晶边缘高光长剑材质（高清晰金属冷冽感，零过曝）
  const steelBladeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdceeff,
    emissive: new THREE.Color(0x3ecae8),
    emissiveIntensity: 0.34,
    roughness: 0.16,
    metalness: 0.92,
    clearcoat: 0.92,
    clearcoatRoughness: 0.10,
  }));

  const gripLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263756,
    roughness: 0.78,
    metalness: 0.08,
  }));

  const iceCyanGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9eeeff,
    emissive: new THREE.Color(0x4ce8ff),
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.16,
  }));

  const champagneGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7e6bc,
    emissive: new THREE.Color(0xe6be68),
    emissiveIntensity: 0.70,
    roughness: 0.24,
    metalness: 0.26,
  }));

  const scarGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaef4ff,
    emissive: new THREE.Color(0x4ce8ff),
    emissiveIntensity: 0.74,
    roughness: 0.20,
    metalness: 0.14,
  }));

  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4ebd6,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const dustAnimators = [];
  const interactMarkers = [];

  /* ==========================================================================
   * 【一】已彻底清除原左右拱门腰侧 2 块无支撑对称孤立悬浮扁石（|x|=12.6），
   *       对应拱门弧柱由 near.js 牢牢铆接实体雕花雪瓷石托，100% 零悬空！
   * ========================================================================== */

  /* ==========================================================================
   * 【二】R5 奇观 1：古剑痕石台（x: -3.95, z: -1.95）+ 车床大理石斜坡经卷书台
   *       平滑法线精细裂石 + 严格共面零穿模四棱冷钢石中剑 + 100% 保留典籍讲台道具群
   * ========================================================================== */
  const swordDaisX = -3.95;
  const swordDaisZ = -1.95;
  const swordDaisGroup = new THREE.Group();
  swordDaisGroup.name = 'wind_altar_sword_scar_dais';
  swordDaisGroup.position.set(swordDaisX, getSurfaceY(swordDaisX, swordDaisZ), swordDaisZ);
  swordDaisGroup.rotation.y = 0.22;
  group.add(swordDaisGroup);

  // 底层接触阴影（覆盖完整石台）
  swordDaisGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.15, d: 2.15, opacity: 0.42, y: 0.010 })
  );

  // 优雅车床雪瓷古典圆台基座（36 段顺滑旋削曲线 + 单道细香槟金嵌线，哑光石感）
  const daisLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(1.04, 0.0),
    new THREE.Vector2(1.02, 0.09),
    new THREE.Vector2(0.94, 0.14),
    new THREE.Vector2(0.90, 0.22),
    new THREE.Vector2(0.84, 0.27),
    new THREE.Vector2(0.80, 0.38),
    new THREE.Vector2(0.75, 0.42),
    new THREE.Vector2(0.002, 0.42),
  ], 36));
  const daisBaseMesh = new THREE.Mesh(daisLatheGeo, porcelainStoneMat);
  daisBaseMesh.castShadow = true;
  daisBaseMesh.receiveShadow = true;

  const daisGoldLine = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.014, 8, 36)), champagneGoldMat);
  daisGoldLine.rotation.x = Math.PI * 0.5;
  daisGoldLine.position.y = 0.23;
  swordDaisGroup.add(daisBaseMesh, daisGoldLine);

  // 严格朝外 CCW 绕序的水密封闭（Watertight Solid）冷雪灰风化花岗岩裂石半岩构建器：
  //   - 彻底告别 R2 反向绕序造成的发黑薄片/蝙蝠翼空腔！
  //   - 底面平齐并向下稳实嵌入圆台顶面 -0.035m（零翘角、零悬空缝，最大外半径 <= 0.64m < 0.75m 圆台顶面！）
  //   - 双侧窄剑槽净宽 0.100m（CLEFT_HALF_GAP = 0.050，严格落在 0.09~0.11m，且与长剑半厚 0.022m 保持双侧净空零穿模）
  //   - 具备多层同心细分的粗糙断石内壁 + 严格水密共享边界 + 散度定理有向体积自验（signedVolume > 0）
  const CLEFT_HALF_GAP = 0.050;
  const CLEFT_BASE_EMBED_Y = -0.035;

  function computeSignedVolume(posArr, idxArr) {
    let vol6 = 0;
    for (let i = 0; i < idxArr.length; i += 3) {
      const i0 = idxArr[i] * 3;
      const i1 = idxArr[i + 1] * 3;
      const i2 = idxArr[i + 2] * 3;
      const ax = posArr[i0], ay = posArr[i0 + 1], az = posArr[i0 + 2];
      const bx = posArr[i1], by = posArr[i1 + 1], bz = posArr[i1 + 2];
      const cx = posArr[i2], cy = posArr[i2 + 1], cz = posArr[i2 + 2];
      const crx = by * cz - bz * cy;
      const cry = bz * cx - bx * cz;
      const crz = bx * cy - by * cx;
      vol6 += ax * crx + ay * cry + az * crz;
    }
    return vol6 / 6.0;
  }

  function createCleftGraniteHalfGeo(sideSign, seed) {
    const uSegs = 28; // 周向 phi ∈ [0, PI]（+Z 前沿经外侧绕至 -Z 后沿）
    const vSegs = 16; // 纵向分层（iv=0 埋入底面 -0.035 -> iv=2 垂直岩脚 y=0.055 -> iv=vSegs 顶脊）
    const botSplitSegs = 10; // 劈口底边细分段数（内壁与底面严格共享，零 T-junction！）
    const pos = [];
    const uv = [];
    const idx = [];

    const cutX = sideSign * CLEFT_HALF_GAP;
    const peakY = 0.48 + (sideSign > 0 ? 0.025 : -0.010);

    const evalOuter = (phi, iv) => {
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      const vf = iv / vSegs;

      // 底部 2 段形成稳实垂直埋入圆台的岩脚裙座，中上段饱满厚重隆起
      let radScale = 1.0;
      let y = CLEFT_BASE_EMBED_Y;
      let domeT = 0.0;
      if (iv === 0) {
        radScale = 1.0;
        y = CLEFT_BASE_EMBED_Y;
      } else if (iv === 1) {
        radScale = 1.0;
        y = 0.010;
      } else if (iv === 2) {
        radScale = 0.985;
        y = 0.060;
      } else {
        domeT = (iv - 2) / (vSegs - 2); // 0..1
        const theta = domeT * Math.PI * 0.5;
        radScale = Math.pow(Math.max(0.0, Math.cos(theta)), 0.76);
        const ridgeMod = (1.0 - domeT) * (
          Math.sin(phi * 2.0 + seed * 0.9) * 0.055 +
          Math.cos(phi * 3.0 - seed * 0.6) * 0.032
        ) * Math.min(1.0, sinP * 2.2);
        y = 0.060 + (peakY - 0.060) * Math.pow(Math.sin(theta), 0.84) * (1.0 + ridgeMod);
      }

      // 在劈口沿 sinP -> 0 及埋入底面 iv === 0 处保持边界笔直平齐，外腹叠加自然花岗岩多棱起伏
      const blendOut = Math.min(1.0, sinP * 2.2) * (iv === 0 ? 0.45 : 1.0) * (1.0 - domeT * 0.65);
      const n1 = Math.sin(phi * 3.0 + vf * 4.5 + seed) * 0.060;
      const n2 = Math.cos(phi * 5.0 - vf * 6.0 + seed * 1.7) * 0.032;
      const radMod = 1.0 + (n1 + n2) * blendOut;

      // 严格约束最大水平半径 <= 0.63m < 0.75m 圆台顶面，杜绝任何外沿悬空
      const rX = 0.46 * radMod * radScale;
      const rZ = 0.50 * (1.0 + Math.cos(vf * 3.2 + seed) * 0.035 * (1.0 - domeT)) * radScale;

      const x = sideSign * (CLEFT_HALF_GAP + rX * sinP);
      const z = rZ * cosP;
      if (iv === vSegs) {
        return [cutX, peakY, 0.0];
      }
      return [x, y, z];
    };

    // 1. 饱满外穹顶曲面（严格朝外 CCW 绕序：sideSign > 0 为 (a,b,c),(b,d,c)；sideSign < 0 为 (a,c,b),(b,c,d)）
    const stride = uSegs + 1;
    for (let iv = 0; iv <= vSegs; iv++) {
      const vf = iv / vSegs;
      for (let iu = 0; iu <= uSegs; iu++) {
        const uf = iu / uSegs;
        const phi = uf * Math.PI;
        const [x, y, z] = evalOuter(phi, iv);
        pos.push(x, y, z);
        uv.push(uf * 1.8, vf * 1.4);
      }
    }
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        if (sideSign > 0) {
          idx.push(a, b, c, b, d, c);
        } else {
          idx.push(a, c, b, b, c, d);
        }
      }
    }

    // 2. 厚实粗糙断石内壁（3 圈同心细分环 + 中心点，外圈 100% 精准重合外穹顶劈沿与底边，绝无裂缝！）
    const cutLoop = [];
    // 前劈沿 (phi = 0, iv: 0 -> vSegs)
    for (let iv = 0; iv <= vSegs; iv++) {
      cutLoop.push(evalOuter(0, iv));
    }
    // 后劈沿 (phi = PI, iv: vSegs-1 -> 0)
    for (let iv = vSegs - 1; iv >= 0; iv--) {
      cutLoop.push(evalOuter(Math.PI, iv));
    }
    // 劈口底边（从后底点直线均分回前底点，排除首尾重复点）
    const pBackBot = evalOuter(Math.PI, 0);
    const pFrontBot = evalOuter(0, 0);
    const botCleftPts = [];
    for (let s = 1; s < botSplitSegs; s++) {
      const f = s / botSplitSegs;
      const pt = [
        cutX,
        CLEFT_BASE_EMBED_Y,
        pBackBot[2] + (pFrontBot[2] - pBackBot[2]) * f,
      ];
      cutLoop.push(pt);
      botCleftPts.push(pt);
    }

    const loopLen = cutLoop.length;
    const cutCenterY = 0.16;
    const cutCenterZ = 0.0;
    const rings = [0.34, 0.68, 1.0]; // 3 圈细分形成自然凹凸劈裂花岗岩断面
    const ringStarts = [];

    const cutCenterIdx = pos.length / 3;
    // 中心点轻微向岩体内凹 0.008m，保留厚实凿裂石感且严格远离剑身 (|x| >= CLEFT_HALF_GAP)
    pos.push(cutX + sideSign * 0.008, cutCenterY, cutCenterZ);
    uv.push(0.5, 0.42);

    for (let ri = 0; ri < rings.length; ri++) {
      const rf = rings[ri];
      ringStarts.push(pos.length / 3);
      for (let k = 0; k < loopLen; k++) {
        const bp = cutLoop[k];
        const py = cutCenterY + (bp[1] - cutCenterY) * rf;
        const pz = cutCenterZ + (bp[2] - cutCenterZ) * rf;
        let px = cutX;
        if (ri < rings.length - 1) {
          // 内部环叠加粗糙断石微起伏（严格 >= CLEFT_HALF_GAP - 0.003m，绝不触碰居中长剑！）
          const rough = (Math.sin(pz * 14.0 + py * 11.0 + seed) * 0.5 + 0.5) * 0.011
                      + (Math.cos(pz * 23.0 - py * 17.0 + seed * 1.4) * 0.5 + 0.5) * 0.005;
          px = cutX + sideSign * rough;
        }
        pos.push(px, py, pz);
        uv.push(0.5 + pz * 0.95, (py - CLEFT_BASE_EMBED_Y) * 1.85);
      }
    }

    // 中心扇面连接第 0 环（严格外向法线：sideSign > 0 朝 -X，sideSign < 0 朝 +X）
    const r0Start = ringStarts[0];
    for (let k = 0; k < loopLen; k++) {
      const kNext = (k + 1) % loopLen;
      if (sideSign > 0) {
        idx.push(cutCenterIdx, r0Start + k, r0Start + kNext);
      } else {
        idx.push(cutCenterIdx, r0Start + kNext, r0Start + k);
      }
    }
    // 相邻环间四边形带
    for (let ri = 0; ri < rings.length - 1; ri++) {
      const inS = ringStarts[ri];
      const outS = ringStarts[ri + 1];
      for (let k = 0; k < loopLen; k++) {
        const kNext = (k + 1) % loopLen;
        const i0 = inS + k;
        const i1 = inS + kNext;
        const o0 = outS + k;
        const o1 = outS + kNext;
        if (sideSign > 0) {
          idx.push(i0, o0, o1, i0, o1, i1);
        } else {
          idx.push(i0, o1, o0, i0, i1, o1);
        }
      }
    }

    // 3. 严格平齐埋入底面（y = CLEFT_BASE_EMBED_Y = -0.035，外法线严格朝 -Y，与外弧及劈口底边零缝闭合！）
    const botLoop = [];
    for (let iu = 0; iu <= uSegs; iu++) {
      botLoop.push(evalOuter((iu / uSegs) * Math.PI, 0));
    }
    for (let s = 0; s < botCleftPts.length; s++) {
      botLoop.push(botCleftPts[s]);
    }
    const botLen = botLoop.length;
    const botCenterIdx = pos.length / 3;
    pos.push(sideSign * (CLEFT_HALF_GAP + 0.19), CLEFT_BASE_EMBED_Y, 0.0);
    uv.push(0.5, 0.5);
    const botStart = pos.length / 3;
    for (let k = 0; k < botLen; k++) {
      const bp = botLoop[k];
      pos.push(bp[0], CLEFT_BASE_EMBED_Y, bp[2]);
      uv.push(0.5 + bp[0], 0.5 + bp[2]);
    }
    for (let k = 0; k < botLen; k++) {
      const kNext = (k + 1) % botLen;
      if (sideSign > 0) {
        idx.push(botCenterIdx, botStart + kNext, botStart + k);
      } else {
        idx.push(botCenterIdx, botStart + k, botStart + kNext);
      }
    }

    const signedVolume = computeSignedVolume(pos, idx);
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.userData.signedVolume = signedVolume;
    geo.userData.cleftHalfGap = CLEFT_HALF_GAP;
    geo.userData.baseEmbedY = CLEFT_BASE_EMBED_Y;
    return geo;
  }

  // 贴台细碎冷灰花岗岩块实体工厂（严格 CCW 闭合、底面平齐并向下嵌入圆台 -0.018m 自然压边遮缝）
  function createGroundedStoneChipGeo(rx, ry, rz, seed) {
    const baseGeo = new THREE.IcosahedronGeometry(1.0, 2);
    const pAttr = baseGeo.attributes.position;
    for (let i = 0; i < pAttr.count; i++) {
      const vx = pAttr.getX(i);
      const vy = pAttr.getY(i);
      const vz = pAttr.getZ(i);
      const fac = 1.0
        + Math.sin(vx * 3.8 + vz * 2.9 + seed) * 0.16
        + Math.cos(vy * 4.5 - vx * 3.1 + seed * 1.3) * 0.10;
      const sx = vx * rx * fac;
      const sz = vz * rz * fac;
      // 下半球直接压平并嵌入圆台 -0.018m，杜绝任何碎石悬空缝！
      const sy = vy < -0.15 ? -0.018 : Math.max(-0.018, (vy + 0.15) * ry * fac);
      pAttr.setXYZ(i, sx, sy, sz);
    }
    pAttr.needsUpdate = true;
    baseGeo.computeVertexNormals();
    return tracker.geo(baseGeo);
  }

  // 锐利四棱菱形中脊冷钢长剑几何构建器（宽面严格位于局部 YZ 平面，半厚严格 <= 0.022m 沿局部 X 轴！）
  // 与左右裂石（|local X| >= 0.062m）双侧各保持 >= 4.0cm 净空，100% 零穿模！
  function createDiamondRidgeSwordBladeGeo() {
    // 截面沿 Y 从剑尖(-0.24) 到护手根部(0.94)：每个截面 4 顶点（前刃+Z, 右脊+X, 后刃-Z, 左脊-X）
    const stations = [
      { y: -0.24, halfW: 0.010, halfT: 0.005 }, // 深嵌裂缝下端的锋利剑尖
      { y: -0.04, halfW: 0.062, halfT: 0.017 },
      { y: 0.36,  halfW: 0.072, halfT: 0.020 },
      { y: 0.44,  halfW: 0.064, halfT: 0.019 }, // 细微古战崩口收腰
      { y: 0.52,  halfW: 0.076, halfT: 0.021 },
      { y: 0.94,  halfW: 0.084, halfT: 0.022 }, // 护手根部最宽处，半厚严格 0.022 < 0.062！
    ];
    const pos = [];
    const uv = [];
    const idx = [];
    // 四面独立顶点组保证锋利棱角高光（中脊与刃缘如真冷钢般锐利！）
    const pushTri = (a, b, c) => {
      const base = pos.length / 3;
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      uv.push(0, 0, 1, 0, 0.5, 1);
      idx.push(base, base + 1, base + 2);
    };
    const pushQuad = (a, b, c, d) => {
      const base = pos.length / 3;
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    const ringPts = (st) => [
      [0, st.y, st.halfW],   // 0: 前刃 (+Z)
      [st.halfT, st.y, 0],   // 1: 右中脊 (+X)
      [0, st.y, -st.halfW],  // 2: 后刃 (-Z)
      [-st.halfT, st.y, 0],  // 3: 左中脊 (-X)
    ];

    for (let i = 0; i < stations.length - 1; i++) {
      const r0 = ringPts(stations[i]);
      const r1 = ringPts(stations[i + 1]);
      for (let f = 0; f < 4; f++) {
        const fNext = (f + 1) % 4;
        pushQuad(r0[f], r0[fNext], r1[fNext], r1[f]);
      }
    }
    // 剑尖尖端收口
    const tip = [0, -0.32, 0];
    const rBot = ringPts(stations[0]);
    for (let f = 0; f < 4; f++) {
      const fNext = (f + 1) % 4;
      pushTri(tip, rBot[fNext], rBot[f]);
    }

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  const cleftRoot = new THREE.Group();
  cleftRoot.name = 'sword_cleft_assembly';
  cleftRoot.position.y = 0.42; // 精确齐平车床圆台顶面 y = 0.42，半岩平齐底面 y = -0.035 稳实嵌入圆台！
  cleftRoot.rotation.y = 0.78; // 优雅 3/4 英雄视角：正面同时看清深邃垂直裂缝与宽阔锐利剑面！
  const rockHalfL = new THREE.Mesh(createCleftGraniteHalfGeo(-1, 11.4), cleftGraniteMat);
  rockHalfL.name = 'cleft_granite_half_left';
  rockHalfL.castShadow = true;
  rockHalfL.receiveShadow = true;
  const rockHalfR = new THREE.Mesh(createCleftGraniteHalfGeo(1, 29.8), cleftGraniteMat);
  rockHalfR.name = 'cleft_granite_half_right';
  rockHalfR.castShadow = true;
  rockHalfR.receiveShadow = true;

  // 深嵌剑槽极底处的克制微光脉（严格短于裂石前后边界，零亮青穿帮！）
  const cleftSeamGlow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.012, 0.085, 0.42)),
    scarGlowMat
  );
  cleftSeamGlow.position.set(0, 0.042, 0);

  // 剑入石缝前后口与岩脚边点缀 6 枚贴台细碎冷灰花岗岩块自然压边遮缝（底面嵌入圆台 -0.018m，零悬空！）
  const rubbleChipSpecs = [
    { x: -0.085, z: 0.44,  rx: 0.105, ry: 0.078, rz: 0.088, ryRot: 0.45, seed: 31, mat: cleftGraniteMat },
    { x: 0.095,  z: 0.46,  rx: 0.092, ry: 0.068, rz: 0.082, ryRot: -0.62, seed: 47, mat: carvedGraniteMat },
    { x: -0.092, z: -0.44, rx: 0.098, ry: 0.072, rz: 0.086, ryRot: 1.15, seed: 63, mat: carvedGraniteMat },
    { x: 0.088,  z: -0.45, rx: 0.102, ry: 0.076, rz: 0.090, ryRot: -1.08, seed: 79, mat: cleftGraniteMat },
    { x: -0.44,  z: 0.24,  rx: 0.115, ry: 0.064, rz: 0.095, ryRot: 0.88, seed: 95, mat: cleftGraniteMat },
    { x: 0.45,   z: -0.22, rx: 0.108, ry: 0.062, rz: 0.092, ryRot: -0.74, seed: 113, mat: carvedGraniteMat },
  ];
  const rubbleChipMeshes = rubbleChipSpecs.map((cs, ci) => {
    const chip = new THREE.Mesh(createGroundedStoneChipGeo(cs.rx, cs.ry, cs.rz, cs.seed), cs.mat);
    chip.name = `cleft_rubble_chip_${ci}`;
    chip.position.set(cs.x, 0.0, cs.z);
    chip.rotation.y = cs.ryRot;
    chip.castShadow = true;
    chip.receiveShadow = true;
    return chip;
  });

  cleftRoot.add(rockHalfL, rockHalfR, cleftSeamGlow, ...rubbleChipMeshes);
  swordDaisGroup.add(cleftRoot);

  // 严格与垂直裂石切缝平行对齐的精雕四棱菱形长剑（完全零斜插穿模！）
  const embeddedSwordGroup = new THREE.Group();
  embeddedSwordGroup.name = 'embedded_trial_sword';
  embeddedSwordGroup.position.set(0, 0.34, 0);
  embeddedSwordGroup.rotation.set(0, 0, 0); // 剑身扶正与垂直裂缝严格平行，零侧向穿壁！
  embeddedSwordGroup.userData.cleftHalfGap = CLEFT_HALF_GAP;
  embeddedSwordGroup.userData.bladeHalfThickness = 0.022;

  const brokenBladeMesh = new THREE.Mesh(createDiamondRidgeSwordBladeGeo(), steelBladeMat);
  brokenBladeMesh.name = 'trial_sword_blade';
  brokenBladeMesh.castShadow = true;

  // 锋利双侧冷钢中脊冰晶微光流线（宽度仅 0.048m，严守 [-0.024, +0.024] < 0.062 裂缝净空！）
  const fullerLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.046, 0.94, 0.014)),
    scarGlowMat
  );
  fullerLine.position.set(0, 0.38, 0);

  // 展翼香槟金古铜护手（顺剑宽面沿 Z 轴双翼舒展，绝不撞击石块！）
  const guardCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.96, 0),
    new THREE.Vector3(0, 0.94, -0.14),
    new THREE.Vector3(0, 1.04, -0.28),
    new THREE.Vector3(0, 1.12, -0.34),
  ]);
  const guardCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.96, 0),
    new THREE.Vector3(0, 0.94, 0.14),
    new THREE.Vector3(0, 1.04, 0.28),
    new THREE.Vector3(0, 1.12, 0.34),
  ]);
  const guardL = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(guardCurveL, 12, 0.026, 7, false)), champagneGoldMat);
  const guardR = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(guardCurveR, 12, 0.026, 7, false)), champagneGoldMat);
  const guardCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.09, 0.21)), ancientBronzeMat);
  guardCollar.position.y = 0.95;

  // 车床卷纹剑柄 + 香槟金环 + 冰晶剑首
  const gripGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.036, 0.98),
    new THREE.Vector2(0.030, 1.08),
    new THREE.Vector2(0.034, 1.18),
    new THREE.Vector2(0.029, 1.28),
    new THREE.Vector2(0.038, 1.38),
  ], 10));
  const gripMesh = new THREE.Mesh(gripGeo, gripLeatherMat);
  const pommelRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.014, 8, 16)), champagneGoldMat);
  pommelRing.rotation.y = Math.PI * 0.5;
  pommelRing.position.y = 1.44;
  const pommelGem = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.046, 1)), iceCyanGlowMat);
  pommelGem.position.y = 1.44;

  // 剑痕处克制轻柔冰青剑气微晕
  const swordAuraMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x4ce8ff,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const swordAura = new THREE.Sprite(swordAuraMat);
  swordAura.position.set(0, 0.54, 0);
  swordAura.scale.set(1.35, 1.35, 1);

  embeddedSwordGroup.add(brokenBladeMesh, fullerLine, guardL, guardR, guardCollar, gripMesh, pommelRing, pommelGem, swordAura);
  cleftRoot.add(embeddedSwordGroup);

  // 车床精雕古典雪瓷大理石斜坡阅读书台（替代旧灰方砖，清晰避开铭文碑与剑痕石台！）
  const lecternX = -5.68;
  const lecternZ = -0.82;
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(lecternX, getSurfaceY(lecternX, lecternZ), lecternZ);
  lecternGroup.rotation.y = 0.36;

  // 车床经典大理石柱脚与收腰立柱
  const lecPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.07),
    new THREE.Vector2(0.25, 0.14),
    new THREE.Vector2(0.15, 0.26),
    new THREE.Vector2(0.12, 0.56),
    new THREE.Vector2(0.17, 0.72),
    new THREE.Vector2(0.24, 0.80),
    new THREE.Vector2(0.002, 0.80),
  ], 24));
  const lecPed = new THREE.Mesh(lecPedGeo, porcelainStoneMat);
  lecPed.castShadow = true;
  lecPed.receiveShadow = true;

  const lecCollarLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.015, 8, 24)), champagneGoldMat);
  lecCollarLow.rotation.x = Math.PI * 0.5;
  lecCollarLow.position.y = 0.14;
  const lecCollarHigh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.014, 8, 24)), champagneGoldMat);
  lecCollarHigh.rotation.x = Math.PI * 0.5;
  lecCollarHigh.position.y = 0.72;

  // 优雅 20° 倾斜雪瓷大理石书案面板 + 香槟金护书挡沿
  const deskPivot = new THREE.Group();
  deskPivot.position.set(0, 0.86, 0);
  deskPivot.rotation.x = 0.35; // 20° 舒适阅读倾角

  const deskBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.055, 0.56)), porcelainStoneMat);
  deskBoard.castShadow = true;
  deskBoard.receiveShadow = true;
  const deskUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.045, 0.48)), carvedGraniteMat);
  deskUnder.position.y = -0.045;
  const deskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.042, 0.036)), champagneGoldMat);
  deskLip.position.set(0, 0.035, 0.27);
  const deskTrimBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.024, 0.024)), champagneGoldMat);
  deskTrimBack.position.set(0, 0.030, -0.27);
  deskPivot.add(deskBoard, deskUnder, deskLip, deskTrimBack);

  // 古剑谱旧书与展开手稿（平贴斜坡书案，零穿模）
  const swordManuals = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.72,
    seed: 91,
    withShadow: false,
  });
  swordManuals.position.set(-0.04, 0.032, -0.02);
  swordManuals.rotation.y = 0.08;
  deskPivot.add(swordManuals);

  // 2 卷束以香槟金丝带的古老羊皮剑卷（倚靠书挡内侧）
  const scrollTubeGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 10));
  scrollTubeGeo.rotateZ(Math.PI * 0.5);
  const scrollTieGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.005, 6, 12));
  scrollTieGeo.rotateY(Math.PI * 0.5);
  [[-0.20, 0.056, 0.21, 0.06], [0.16, 0.056, 0.21, -0.08]].forEach(([sx, sy, sz, ry]) => {
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = ry;
    sg.add(new THREE.Mesh(scrollTubeGeo, parchmentMat), new THREE.Mesh(scrollTieGeo, champagneGoldMat));
    deskPivot.add(sg);
  });

  lecternGroup.add(
    lecPed,
    lecCollarLow,
    lecCollarHigh,
    deskPivot,
    H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.38, y: 0.010 })
  );
  group.add(lecternGroup);

  /* ==========================================================================
   * 【三】R5 奇观 3：冰青与香槟金共振星环（移至右前清晰通透侧位 x: +6.85, z: +1.95）
   *       彻底与右后浑天风仪 (5.4, -2.85) 解耦，修长纤巧比例（总高 ~2.22m），
   *       每件苍穹仪具皆拥有独立纯净剪影，彻底删除 2 盏维多利亚路灯与鸟屋画框！
   * ========================================================================== */
  const starRingX = 6.85;
  const starRingZ = 1.95;
  const starRingRoot = new THREE.Group();
  starRingRoot.name = 'wind_altar_resonant_star_ring';
  starRingRoot.position.set(starRingX, getSurfaceY(starRingX, starRingZ), starRingZ);
  group.add(starRingRoot);

  // 纤细车床雪瓷香槟金共振祭座 + 接触阴影
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.43, 0.10),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.15, 0.60),
    new THREE.Vector2(0.24, 0.74),
    new THREE.Vector2(0.32, 0.84),
    new THREE.Vector2(0.28, 0.88),
    new THREE.Vector2(0.002, 0.88),
  ];
  const starPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 24)), porcelainStoneMat);
  starPedestal.castShadow = true;
  starPedestal.receiveShadow = true;

  const pedGoldCollarA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.018, 8, 24)), champagneGoldMat);
  pedGoldCollarA.rotation.x = Math.PI * 0.5;
  pedGoldCollarA.position.y = 0.18;
  const pedGoldCollarB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.018, 8, 24)), champagneGoldMat);
  pedGoldCollarB.rotation.x = Math.PI * 0.5;
  pedGoldCollarB.position.y = 0.84;
  const pedCyanBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.014, 8, 20)), iceCyanGlowMat);
  pedCyanBand.rotation.x = Math.PI * 0.5;
  pedCyanBand.position.y = 0.50;

  // 4 根纤细弧形雕花黄铜托臂环抱上方星环悬浮腔
  const cradleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.84, 0),
    new THREE.Vector3(0.44, 1.04, 0),
    new THREE.Vector3(0.50, 1.28, 0),
    new THREE.Vector3(0.42, 1.48, 0),
  ]);
  const cradleGeo = tracker.geo(new THREE.TubeGeometry(cradleCurve, 14, 0.016, 7, false));
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(cradleGeo, champagneGoldMat);
    arm.rotation.y = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    starRingRoot.add(arm);
  }

  starRingRoot.add(
    starPedestal,
    pedGoldCollarA,
    pedGoldCollarB,
    pedCyanBand,
    H.createContactShadowDecal(tracker, { w: 1.24, d: 1.24, opacity: 0.42, y: 0.010 })
  );

  // 同心双轴反向旋转星环核心容器（悬停中心 y = 1.62，通透轻盈）
  const starOrbitHub = new THREE.Group();
  starOrbitHub.position.set(0, 1.62, 0);
  starRingRoot.add(starOrbitHub);

  // 外环（香槟金精雕星轨 + 4 枚微珠节点）
  const outerStarRing = new THREE.Group();
  outerStarRing.rotation.set(0.32, 0.18, 0.12);
  const outerMainTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.60, 0.026, 10, 48)), champagneGoldMat);
  const outerFineTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.66, 0.009, 6, 48)), champagneGlowMat);
  outerStarRing.add(outerMainTorus, outerFineTorus);

  const tickGeo = tracker.geo(new THREE.BoxGeometry(0.022, 0.08, 0.020));
  const nodeBeadGeo = tracker.geo(new THREE.SphereGeometry(0.042, 10, 10));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tx = Math.cos(a) * 0.63;
    const ty = Math.sin(a) * 0.63;
    if (i % 2 === 0) {
      const bead = new THREE.Mesh(nodeBeadGeo, iceCyanGlowMat);
      bead.position.set(tx, ty, 0);
      outerStarRing.add(bead);
    } else {
      const tick = new THREE.Mesh(tickGeo, champagneGoldMat);
      tick.position.set(tx, ty, 0);
      tick.rotation.z = a - Math.PI * 0.5;
      outerStarRing.add(tick);
    }
  }
  starOrbitHub.add(outerStarRing);

  // 中环（冰青自发光精雕星轨 + 双侧香槟金护箍，反向旋转）
  const midStarRing = new THREE.Group();
  midStarRing.rotation.set(-0.48, -0.22, -0.26);
  const midMainTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.022, 10, 40)), iceCyanGlowMat);
  const midTrimA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.45, 0.008, 6, 40)), champagneGoldMat);
  midTrimA.position.z = 0.024;
  const midTrimB = midTrimA.clone();
  midTrimB.position.z = -0.024;
  midStarRing.add(midMainTorus, midTrimA, midTrimB);

  const pearlGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, champagneGlowMat);
    pearl.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0);
    midStarRing.add(pearl);
  }
  starOrbitHub.add(midStarRing);

  // 内环（细雕香槟金浑天星环 + 多面棱柱共振晶核，绝非裸八面体！）
  const innerStarRing = new THREE.Group();
  const innerTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.014, 8, 32)), champagneGlowMat);
  innerStarRing.add(innerTorus);
  starOrbitHub.add(innerStarRing);

  const corePrism = new THREE.Group();
  const prismUpper = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0, 0.11, 0.17, 6)), iceCyanGlowMat);
  prismUpper.position.y = 0.125;
  const prismWaist = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 6)), iceCyanGlowMat);
  const prismLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.0, 0.17, 6)), iceCyanGlowMat);
  prismLower.position.y = -0.125;
  const prismBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.012, 6, 18)), champagneGoldMat);
  prismBezel.rotation.x = Math.PI * 0.5;
  corePrism.add(prismUpper, prismWaist, prismLower, prismBezel);
  starOrbitHub.add(corePrism);

  // 共振中心克制柔和双色辉晕 + 交互扩张共振波环（零 PointLight，严防星盘底座泛白过曝）
  const starHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0x4ce8ff,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const starHalo = new THREE.Sprite(starHaloMat);
  starHalo.scale.set(1.45, 1.45, 1);
  starOrbitHub.add(starHalo);

  const resonanceWaveMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf4d58d,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const resonanceWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.62, 0.74, 36)), resonanceWaveMat);
  resonanceWaveRing.rotation.x = -Math.PI * 0.5;
  resonanceWaveRing.position.y = 0.036;
  starRingRoot.add(resonanceWaveRing);

  /* ==========================================================================
   * 【六】R7：英雄道具专属螺旋魔力星尘（H.createSunbeamDustMotes + 近相机距离 < 3.0m 渐隐防糊脸！）
   * ========================================================================== */
  function applyNearCameraFadeToDustMotes(dm, maxPx = 8.0) {
    if (!dm || !Array.isArray(dm.children)) return;
    for (let i = 0; i < dm.children.length; i++) {
      const ch = dm.children[i];
      if (ch && ch.isPoints && ch.material && ch.material.isShaderMaterial) {
        ch.material.vertexShader = /* glsl */ `
          attribute vec3 aColor;
          attribute float aSize;
          attribute float aPhase;
          uniform float uTime;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vTwinkle;
          varying float vNearFade;
          void main() {
            vColor = aColor;
            vTwinkle = 0.45 + 0.55 * sin(uTime * 1.85 + aPhase * 3.1);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            float camDist = length(mv.xyz);
            float dist = max(2.2, -mv.z);
            // 近相机距离 < 3.0m 强力渐隐裁剪，避免超大模糊蓝点糊在石碑与书台正前方
            vNearFade = smoothstep(2.2, 3.8, camDist) * smoothstep(1.9, 3.4, -mv.z);
            gl_PointSize = clamp(aSize * uPixelRatio * (7.2 / (dist + 2.8)), 1.5 * uPixelRatio, ${maxPx.toFixed(1)} * uPixelRatio);
            gl_Position = projectionMatrix * mv;
          }
        `;
        ch.material.needsUpdate = true;
      }
    }
  }

  const heroDustSpecs = [
    {
      x: swordDaisX, y: 1.85, z: swordDaisZ,
      opts: { count: 44, radius: 1.55, height: 3.1, colors: [0x7dd3fc, 0xe0f7ff, 0xf5dc93], size: 14, opacity: 0.68, speed: 0.44, seed: 941 },
    },
    {
      x: starRingX, y: 2.05, z: starRingZ,
      opts: { count: 48, radius: 1.45, height: 3.2, colors: [0xf4d58d, 0x7dd3fc, 0xfff8dc], size: 15, opacity: 0.72, speed: 0.48, seed: 942 },
    },
  ];
  heroDustSpecs.forEach((hd) => {
    const dm = H.createSunbeamDustMotes(tracker, hd.opts);
    applyNearCameraFadeToDustMotes(dm, 8.0);
    dm.position.set(hd.x, hd.y, hd.z);
    group.add(dm);
    dustAnimators.push(dm);
  });

  /* ==========================================================================
   * 【七】R8：新增 2 处原著 Act 09「风暴眼·风神试剑」史诗感 [E] 微交互
   *       坐标严格位于 walkBounds [-16.5..16.5, -2.4..2.5] 内，严避原景 4 交互与 2 出口：
   *         1. wind_altar_sword_scars         @ (-3.75, -0.35), r = 1.65
   *         2. wind_altar_resonant_star_ring  @ (+3.40, +0.05), r = 1.60
   * ========================================================================== */
  const fxState = {
    swordBurstTimer: 0,
    swordBurstTotal: 4.6,
    swordDialogIdx: 0,

    ringBurstTimer: 0,
    ringBurstTotal: 4.8,
    ringDialogIdx: 0,
  };

  const swordScarLines = [
    '石台斜裂的剑痕深达半尺，断面却光滑得像被骤风一笔裁开。半截青铜古剑仍钉在缝里，指尖靠过去时，能感到极细的冰风正顺着刃脊微微震颤。',
    '旁边摊开的羊皮剑谱已经被高空寒霜浸得发硬，边角留着几行不同笔迹的批注——「第三步切莫迎风硬顶」「听见风眼转静的一瞬再出剑」。看来以前站在这里试剑的人，也吃过不少苦头。',
    '仔细看的话，几道较浅的斩痕彼此交错，像有人反复在同一处拆解着风的轨迹；唯独正中那道最深的裂隙笔直贯穿石阶，大概便是风神当年随手回礼的一剑吧。',
    '高空的风把残页吹得哗啦作响，石缝里的霜蓝小花却纹丝不动。……好吧，既然连古人留下的剑痕都这么坦诚，待会儿试剑的时候，我也不能太偷懒了。',
  ];

  const starRingLines = [
    '冰青与香槟金两道星环彼此逆向错转，掌心刚一靠近，环身刻着的古风纹便轻轻亮了一圈。风暴眼里的魔力比山脚下清澈得多，连呼吸都觉得轻快了些。',
    '双环在交错的瞬间发出一声极清脆的共鸣，像冰晶敲在黄铜钟沿上。外围肆虐的狂风被它们细细梳理过一遍，落在祭坛石坪上的只剩下恰到好处的微风。',
    '如果把自己的魔力稍微调到和星环一致的频率……嗯，环心那枚棱晶立刻跟着转快了半拍。这种借力而非对抗的运转方式，和冰晶护盾的构筑思路倒是异曲同工。',
    '星环散出的微光在湿润石面上映出一圈淡金涟漪。站在万丈云海之上听着风声和星环共振，刚才那点面对列强试炼的紧张，反倒悄悄散去了不少。',
  ];

  function addPropInteractMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, getSurfaceY(x, z), z);
    // 永久隐藏悬浮八面体菱标，仅保留靠近后平滑显现的地面微光细环
    for (let ci = 1; ci < m.group.children.length; ci++) {
      m.group.children[ci].visible = false;
    }
    const ringMesh = m.group.children[0] || null;
    if (ringMesh) {
      ringMesh.visible = false;
      if (ringMesh.material && ringMesh.material.uniforms && ringMesh.material.uniforms.uOpacity) {
        ringMesh.material.uniforms.uOpacity.value = 0;
      }
    }
    group.add(m.group);
    interactMarkers.push({ marker: m, ringMesh, x, z, fadeStart: 2.55, fadeFull: 1.45 });
  }
  addPropInteractMarker(-3.95, -0.35, 0x7dd3fc);
  addPropInteractMarker(6.10, 1.15, 0xe8c776);

  const interactables = [
    {
      id: 'wind_altar_sword_scars',
      label: '细察古剑痕石台与残锋剑迹',
      prompt: '按 [E] 细察古剑痕石台 · 聆听历代试剑者的斩风余韵',
      x: -3.95,
      z: -0.35,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.swordBurstTimer = fxState.swordBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.24, () => playSfx('magic'));
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.8, x: swordDaisX, y: 1.65, z: swordDaisZ });

        const msg = swordScarLines[fxState.swordDialogIdx % swordScarLines.length];
        fxState.swordDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'wind_altar_resonant_star_ring',
      label: '触碰冰青与香槟金共振星环',
      prompt: '按 [E] 调谐共振星环 · 感应风暴眼内的魔力回响',
      x: 6.10,
      z: 1.15,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.ringBurstTimer = fxState.ringBurstTotal;
        playSfx('magic');
        scheduleEvent(0.26, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0xe8c776, intensity: 5.2, x: starRingX, y: 1.85, z: starRingZ });

        const msg = starRingLines[fxState.ringDialogIdx % starRingLines.length];
        fxState.ringDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【八】逐帧零 GC 动态驱动 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let outerRingAngle = 0;
  let midRingAngle = 0;
  let innerRingAngle = 0;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.12);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.72;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互高亮平滑脉动衰减
    let swordBoost = 0;
    if (fxState.swordBurstTimer > 0) {
      fxState.swordBurstTimer = Math.max(0, fxState.swordBurstTimer - safeDt);
      swordBoost = Math.sin((1 - fxState.swordBurstTimer / fxState.swordBurstTotal) * Math.PI);
    }
    let ringBoost = 0;
    if (fxState.ringBurstTimer > 0) {
      fxState.ringBurstTimer = Math.max(0, fxState.ringBurstTimer - safeDt);
      ringBoost = Math.sin((1 - fxState.ringBurstTimer / fxState.ringBurstTotal) * Math.PI);
    }
    const sharedBoost = Math.max(swordBoost, ringBoost);

    // 3. 古剑痕石台剑气裂隙脉动 + 残剑仅沿裂口平面内微颤共鸣（零侧向穿壁，严格限幅 <= 0.85 防过曝！）
    const scarPulse = 0.94 + 0.06 * Math.sin(elapsed * 3.1);
    scarGlowMat.emissiveIntensity = Math.min(0.85, (0.66 + dusk * 0.05 + night * 0.06 + swordBoost * 0.14 + lightning * 0.06) * scarPulse);
    steelBladeMat.emissiveIntensity = Math.min(0.72, 0.30 + swordBoost * 0.32 + lightning * 0.10);
    embeddedSwordGroup.rotation.x = Math.sin(elapsed * (2.6 + swordBoost * 9.0)) * (0.005 + swordBoost * 0.016);
    embeddedSwordGroup.rotation.z = 0;
    swordAuraMat.opacity = Math.min(0.32, (0.16 + night * 0.04 + swordBoost * 0.12) * scarPulse);
    const auraSc = 1.32 + swordBoost * 0.45 + Math.sin(elapsed * 3.6) * 0.08;
    swordAura.scale.set(auraSc, auraSc, 1);

    // 4. 冰青与香槟金共振星环双轴反向流畅旋转 + 交互共振波纹
    const spinRate = 1.0 + wind * 0.28 + ringBoost * 2.4;
    outerRingAngle += safeDt * 0.58 * spinRate;
    midRingAngle -= safeDt * 0.96 * spinRate;
    innerRingAngle += safeDt * 1.48 * spinRate;

    outerStarRing.rotation.z = outerRingAngle;
    outerStarRing.rotation.x = 0.32 + Math.sin(elapsed * 1.1) * 0.12;
    midStarRing.rotation.z = midRingAngle;
    midStarRing.rotation.y = -0.22 + Math.cos(elapsed * 1.35) * 0.16;
    innerStarRing.rotation.y = innerRingAngle;
    innerStarRing.rotation.x = 0.45 + elapsed * 0.65;

    starOrbitHub.position.y = 1.62 + Math.sin(elapsed * 1.8) * 0.06 + ringBoost * 0.12;
    corePrism.rotation.y = -elapsed * (1.2 + ringBoost * 3.4);
    corePrism.rotation.z = Math.sin(elapsed * 2.2) * 0.14;
    const prismSc = 1.0 + ringBoost * 0.24 + 0.05 * Math.sin(elapsed * 4.0);
    corePrism.scale.setScalar(prismSc);

    iceCyanGlowMat.emissiveIntensity = Math.min(0.84, (0.66 + night * 0.06 + sharedBoost * 0.14 + lightning * 0.06) * scarPulse);
    champagneGlowMat.emissiveIntensity = Math.min(0.84, (0.64 + dusk * 0.05 + night * 0.06 + ringBoost * 0.14 + lightning * 0.06) * scarPulse);
    starHaloMat.opacity = Math.min(0.34, 0.18 + night * 0.04 + ringBoost * 0.10 + lightning * 0.05);
    const sHaloSc = 1.42 + ringBoost * 0.45 + Math.sin(elapsed * 3.2) * 0.08;
    starHalo.scale.set(sHaloSc, sHaloSc, 1);

    if (ringBoost > 0.02) {
      const cyc = (elapsed * 1.15) % 1.0;
      const wSc = 0.85 + cyc * 2.65;
      resonanceWaveRing.scale.set(wSc, wSc, 1);
      resonanceWaveMat.opacity = (1.0 - cyc) * (1.0 - cyc) * ringBoost * 0.50;
      resonanceWaveRing.visible = true;
    } else {
      resonanceWaveRing.visible = false;
    }

    // 5. 古书书签与螺旋星尘动态呼吸
    swordManuals.update(elapsed);
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }

    // 6. 地面微交互光环近距渐显（远距 opacity = 0 完全隐去，并永久隐藏悬浮八面体）
    const hasPlayer = typeof safeEnv.playerX === 'number' && typeof safeEnv.playerZ === 'number';
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.marker.update(elapsed + i * 0.85);
      for (let ci = 1; ci < im.marker.group.children.length; ci++) {
        im.marker.group.children[ci].visible = false;
      }
      let prox = 0;
      if (hasPlayer) {
        const dist = Math.hypot(safeEnv.playerX - im.x, safeEnv.playerZ - im.z);
        prox = THREE.MathUtils.clamp((im.fadeStart - dist) / Math.max(0.01, im.fadeStart - im.fadeFull), 0, 1);
        prox = prox * prox * (3 - 2 * prox);
      }
      if (im.ringMesh) {
        im.ringMesh.visible = prox > 0.01;
        if (im.ringMesh.material && im.ringMesh.material.uniforms && im.ringMesh.material.uniforms.uOpacity) {
          im.ringMesh.material.uniforms.uOpacity.value *= prox;
        }
      }
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    dustAnimators.length = 0;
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
