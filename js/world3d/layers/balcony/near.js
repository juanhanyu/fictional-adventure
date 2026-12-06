/**
 * js/world3d/layers/balcony/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 近景框景与中景建筑精修层（Near Layer · R2 / R3 / R4 / R7）
 *
 * 契约：
 *   - 严格零外部模块引入，仅导出 enhanceNear(THREE, ctx, built)
 *   - 新增 PointLight = 0（预算全数留予 props.js 精工冰蓝星灯柱）
 *   - 前景框景严格位于 z > walkBounds.maxZ + 0.5（z >= 3.42），中央 x ∈ [-4.9, +4.9] 全净空，
 *     确保 hero / near / props / far 四机位零遮挡且可行走区完全畅通
 *   - 对原场景花钵粗糙多面体低模花团实行可逆隐藏并于 dispose() 100% 复原，原位精换分层冰白月季花丛
 */

function hideChunkyUrnBlobs(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') return hidden;
  try {
    built.group.updateMatrixWorld(true);
  } catch (_) {}

  const wp = new THREE.Vector3();
  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.visible || !obj.geometry) return;
    if (obj.geometry.type !== 'DodecahedronGeometry') return;
    obj.getWorldPosition(wp);
    // 仅隐藏栏杆 5 座石花盆顶部（z <= -2.65, y ∈ [1.45, 2.05]）与前翼 2 座花盆（|x| >= 13.6, z >= 2.85）的粗糙多面体花团
    const isPierUrnBlob = wp.z <= -2.65 && wp.y >= 1.45 && wp.y <= 2.05;
    const isFrontPotBlob = Math.abs(wp.x) >= 13.6 && wp.z >= 2.85 && wp.y <= 1.15;
    if (isPierUrnBlob || isFrontPotBlob) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

/** 轻量无缝颗粒石材粗糙度贴图（严格零外部引入；宝瓶石栏 0.65–0.80、精磨地坪饰圈 0.42–0.58，零塑料反光） */
function createNearStoneRoughnessMap(THREE, tracker, minR, maxR, seed, repeatX = 2, repeatY = 2) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  let s = (seed >>> 0) || 1;
  const rng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const lo = Math.max(0, Math.min(255, Math.round(minR * 255)));
  const hi = Math.max(lo + 1, Math.min(255, Math.round(maxR * 255)));
  const mid = Math.round((lo + hi) * 0.5);
  ctx.fillStyle = `rgb(${mid},${mid},${mid})`;
  ctx.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 38; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 14 + rng() * 36;
    const v = Math.round(lo + rng() * (hi - lo));
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const cx = px + ox * sz;
        const cy = py + oy * sz;
        if (cx + pr < 0 || cx - pr > sz || cy + pr < 0 || cy - pr > sz) continue;
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, pr);
        g.addColorStop(0, `rgba(${v},${v},${v},0.48)`);
        g.addColorStop(1, `rgba(${v},${v},${v},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (let v = 0; v < 42; v++) {
    let vx = rng() * sz;
    let vy = rng() * sz;
    const rv = Math.round(lo + (0.45 + rng() * 0.55) * (hi - lo));
    ctx.strokeStyle = `rgba(${rv},${rv},${rv},0.32)`;
    ctx.lineWidth = 0.8 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    for (let k = 0; k < 4; k++) {
      vx += (rng() - 0.5) * 44;
      vy += (rng() - 0.5) * 44;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 3800; i++) {
    const gx = rng() * sz;
    const gy = rng() * sz;
    const gw = 1 + rng() * 2.2;
    const gv = Math.round(lo + rng() * (hi - lo));
    ctx.fillStyle = `rgba(${gv},${gv},${gv},0.45)`;
    ctx.fillRect(gx, gy, gw, gw);
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'balcony_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14.5,
    maxX: 14.5,
    minZ: -2.0,
    maxZ: 2.6,
  };
  const fgMinZ = Math.max(3.15, (walkBounds.maxZ || 2.6) + 0.55);

  const hiddenUrnBlobs = hideChunkyUrnBlobs(THREE, built);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const balustRoughMain = createNearStoneRoughnessMap(THREE, tracker, 0.65, 0.78, 88511, 2, 2);
  const balustRoughPlinth = createNearStoneRoughnessMap(THREE, tracker, 0.68, 0.80, 88523, 2, 2);
  const floorTrimRough = createNearStoneRoughnessMap(THREE, tracker, 0.42, 0.58, 88537, 2, 2);

  // =========================================================================
  // 共享 PBR 微浮雕材质库（全数归 tracker 托管释放；宝瓶石栏 0.65–0.80、地坪石圈 0.42–0.58）
  // =========================================================================
  const mats = {
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f6ff,
      bumpMap: marbleBump,
      bumpScale: 0.028,
      roughnessMap: balustRoughMain || marbleRough,
      roughness: balustRoughMain ? 1.0 : 0.72,
      metalness: 0.03,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe7f6,
      bumpMap: cloneRepeatMap(marbleBump, 2, 2),
      bumpScale: 0.032,
      roughnessMap: balustRoughPlinth || cloneRepeatMap(marbleRough, 2, 2),
      roughness: balustRoughPlinth ? 1.0 : 0.75,
      metalness: 0.03,
    })),
    floorMarbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effa,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: floorTrimRough || marbleRough,
      roughness: floorTrimRough ? 1.0 : 0.50,
      metalness: 0.04,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd6e3f4,
      bumpMap: ashlarBump,
      bumpScale: 0.038,
      roughnessMap: balustRoughPlinth || ashlarRough,
      roughness: balustRoughPlinth ? 1.0 : 0.76,
      metalness: 0.03,
    })),
    ashlarDentil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3edf9,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 1),
      bumpScale: 0.034,
      roughnessMap: balustRoughMain || cloneRepeatMap(ashlarRough, 2, 1),
      roughness: balustRoughMain ? 1.0 : 0.74,
      metalness: 0.03,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4a6288,
      emissive: new THREE.Color(0x1e3354),
      emissiveIntensity: 0.30,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.40,
      metalness: 0.42,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0d58c,
      emissive: new THREE.Color(0x7c5b1e),
      emissiveIntensity: 0.34,
      roughness: 0.28,
      metalness: 0.54,
    })),
    brightGoldFringe: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4dc96,
      emissive: new THREE.Color(0x886420),
      emissiveIntensity: 0.44,
      roughness: 0.32,
      metalness: 0.46,
    })),
    iceCrystalCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4fbff,
      emissive: new THREE.Color(0x93d5ff),
      emissiveIntensity: 0.96,
      roughness: 0.08,
      metalness: 0.06,
    })),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbde6ff,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.28,
      roughness: 0.04,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 1.0,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })),
    vineStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4d6b58,
      emissive: new THREE.Color(0x243c30),
      emissiveIntensity: 0.20,
      roughness: 0.88,
      metalness: 0.01,
      envMapIntensity: 0.35,
    })),
    vineShoot: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5a8c76,
      emissive: new THREE.Color(0x284b3e),
      emissiveIntensity: 0.20,
      roughness: 0.86,
      metalness: 0.01,
      envMapIntensity: 0.35,
    })),
    vineLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b7a6a,
      emissive: new THREE.Color(0x1f4f46),
      emissiveIntensity: 0.28,
      roughness: 0.44,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    vineLeafSage: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5b9b8d,
      emissive: new THREE.Color(0x2d5f5b),
      emissiveIntensity: 0.30,
      roughness: 0.46,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    vineLeafSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8ac4bb,
      emissive: new THREE.Color(0x41747a),
      emissiveIntensity: 0.34,
      roughness: 0.38,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    whiteRose: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7faff,
      emissive: new THREE.Color(0xcce0fa),
      emissiveIntensity: 0.30,
      roughness: 0.50,
      metalness: 0.0,
      sheen: 0.42,
      sheenColor: new THREE.Color(0xeef6ff),
      side: THREE.DoubleSide,
    })),
    frostBlueRose: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff0ff,
      emissive: new THREE.Color(0x7cb6f5),
      emissiveIntensity: 0.32,
      roughness: 0.48,
      metalness: 0.0,
      sheen: 0.44,
      sheenColor: new THREE.Color(0xbae6fd),
      side: THREE.DoubleSide,
    })),
    innerCupRose: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xb8d4f6,
      emissive: new THREE.Color(0x4b82cc),
      emissiveIntensity: 0.22,
      roughness: 0.56,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })),
    starBudGlow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbeed0,
      emissive: new THREE.Color(0xe6c372),
      emissiveIntensity: 0.78,
      roughness: 0.28,
    })),
    goldStamenGlow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffe9b5,
      emissive: new THREE.Color(0xf0bc54),
      emissiveIntensity: 0.85,
      roughness: 0.26,
    })),
    silkGoldTassel: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xebd08c,
      emissive: new THREE.Color(0x7c5a1e),
      emissiveIntensity: 0.34,
      roughness: 0.62,
      metalness: 0.16,
      sheen: 0.55,
      sheenColor: new THREE.Color(0xfef0c7),
    })),
  };

  // 为前景月光玫瑰花瓣与三裂常春藤叶片补齐安全程序化叶脉/丝绒纹理（零外部依赖，无 canvas 环境自动退化）
  if (typeof document !== 'undefined' && document.createElement) {
    try {
      const lCol = document.createElement('canvas');
      lCol.width = 128; lCol.height = 128;
      const lCtx = lCol.getContext('2d');
      const lBmp = document.createElement('canvas');
      lBmp.width = 128; lBmp.height = 128;
      const bCtx = lBmp.getContext('2d');
      if (lCtx && bCtx) {
        const lg = lCtx.createLinearGradient(0, 128, 0, 0);
        lg.addColorStop(0.0, '#6a827c');
        lg.addColorStop(0.42, '#9eb8b0');
        lg.addColorStop(0.84, '#c4dbd5');
        lg.addColorStop(1.0, '#dff0ec');
        lCtx.fillStyle = lg;
        lCtx.fillRect(0, 0, 128, 128);
        bCtx.fillStyle = '#686868';
        bCtx.fillRect(0, 0, 128, 128);
        lCtx.strokeStyle = 'rgba(226, 244, 240, 0.40)';
        lCtx.lineWidth = 2.2;
        lCtx.beginPath(); lCtx.moveTo(64, 126); lCtx.lineTo(64, 8); lCtx.stroke();
        bCtx.strokeStyle = '#eaeaea';
        bCtx.lineWidth = 3.0;
        bCtx.beginPath(); bCtx.moveTo(64, 126); bCtx.lineTo(64, 10); bCtx.stroke();
        for (let i = 1; i <= 5; i++) {
          const t = i / 6;
          const y0 = 114 - t * 90;
          const span = 54 * Math.sin(t * Math.PI * 0.88 + 0.18);
          [-1, 1].forEach((side) => {
            lCtx.strokeStyle = 'rgba(218, 240, 236, 0.28)';
            lCtx.lineWidth = 1.25;
            lCtx.beginPath(); lCtx.moveTo(64, y0); lCtx.quadraticCurveTo(64 + side * span * 0.55, y0 - span * 0.16, 64 + side * span, y0 - span * 0.60); lCtx.stroke();
            bCtx.strokeStyle = '#c4c4c4';
            bCtx.lineWidth = 1.7;
            bCtx.beginPath(); bCtx.moveTo(64, y0); bCtx.quadraticCurveTo(64 + side * span * 0.55, y0 - span * 0.16, 64 + side * span, y0 - span * 0.60); bCtx.stroke();
          });
        }
        const leafMap = tracker.tex(new THREE.CanvasTexture(lCol));
        if ('SRGBColorSpace' in THREE) leafMap.colorSpace = THREE.SRGBColorSpace;
        const leafBump = tracker.tex(new THREE.CanvasTexture(lBmp));
        [mats.vineLeaf, mats.vineLeafSage, mats.vineLeafSilver].forEach((m) => {
          m.map = leafMap;
          m.bumpMap = leafBump;
          m.bumpScale = 0.011;
          m.needsUpdate = true;
        });
      }

      const pCol = document.createElement('canvas');
      pCol.width = 128; pCol.height = 128;
      const pCtx = pCol.getContext('2d');
      if (pCtx) {
        const pg = pCtx.createLinearGradient(0, 128, 0, 0);
        pg.addColorStop(0.0, '#9db3cf');
        pg.addColorStop(0.24, '#cad8eb');
        pg.addColorStop(0.60, '#ebf2fa');
        pg.addColorStop(1.0, '#ffffff');
        pCtx.fillStyle = pg;
        pCtx.fillRect(0, 0, 128, 128);
        const petalMap = tracker.tex(new THREE.CanvasTexture(pCol));
        if ('SRGBColorSpace' in THREE) petalMap.colorSpace = THREE.SRGBColorSpace;
        [mats.whiteRose, mats.frostBlueRose, mats.innerCupRose].forEach((m) => {
          m.map = petalMap;
          m.needsUpdate = true;
        });
      }
    } catch (_) {}
  }

  const swayingFabrics = [];
  const foliageClusters = [];
  const wetPuddles = [];
  const starCrystalFinials = [];
  const fgHangingTendrils = [];
  const leafTierMats = [mats.vineLeaf, mats.vineLeafSage, mats.vineLeafSilver];

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0e1729 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // 植物学级三维微卷月光玫瑰花瓣、五裂花萼、三裂常春藤叶与微锯齿月季叶（与 balcony.js 统一高精语言）
  function buildNearCurvedPetalGeo(maxHalfW, height, cupDepth, curlOut, segU = 5, segV = 5) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const baseTap = Math.pow(Math.sin(Math.min(1, v * 1.06) * Math.PI * 0.86), 0.72);
      const topNotch = v > 0.82 ? 1.0 - Math.pow((v - 0.82) / 0.18, 2.0) * 0.42 : 1.0;
      const halfW = maxHalfW * (0.12 + 0.88 * baseTap) * topNotch;
      const curlT = Math.max(0, (v - 0.52) / 0.48);
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const us = u * 2 - 1;
        const px = us * halfW;
        const py = v * height;
        const cup = -cupDepth * (1.0 - us * us) * Math.sin(v * Math.PI);
        const curl = curlOut * Math.pow(curlT, 1.8) * (0.62 + 0.38 * us * us);
        positions.push(px, py, cup + curl);
        uvs.push(u, v);
      }
    }
    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 与 balcony.js 对齐的英雄可读比例（花瓣 ~2.3x、常春藤三裂叶 ~1.85x、花蕊 ~2.4x）
  const nearOuterPetalGeo = buildNearCurvedPetalGeo(0.050, 0.094, 0.019, 0.026, 5, 5);
  const nearInnerPetalGeo = buildNearCurvedPetalGeo(0.036, 0.068, 0.023, 0.010, 4, 4);

  const nearCalyxGeo = (() => {
    const pos = [];
    const idx = [];
    let vBase = 0;
    const cs = 2.3;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const tx = -sa;
      const tz = ca;
      const pts = [
        [(ca * 0.003 + tx * 0.0042) * cs, -0.005 * cs, (sa * 0.003 + tz * 0.0042) * cs],
        [(ca * 0.003 - tx * 0.0042) * cs, -0.005 * cs, (sa * 0.003 - tz * 0.0042) * cs],
        [(ca * 0.014 + tx * 0.0035) * cs, -0.001 * cs, (sa * 0.014 + tz * 0.0035) * cs],
        [(ca * 0.014 - tx * 0.0035) * cs, -0.001 * cs, (sa * 0.014 - tz * 0.0035) * cs],
        [ca * 0.024 * cs, -0.007 * cs, sa * 0.024 * cs],
      ];
      for (let i = 0; i < pts.length; i++) pos.push(pts[i][0], pts[i][1], pts[i][2]);
      idx.push(vBase, vBase + 1, vBase + 3, vBase, vBase + 3, vBase + 2, vBase + 2, vBase + 3, vBase + 4);
      vBase += 5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();

  const ivyLeafShape = new THREE.Shape();
  ivyLeafShape.moveTo(0, 0.008);
  ivyLeafShape.quadraticCurveTo(0.018, -0.005, 0.036, 0.012);
  ivyLeafShape.quadraticCurveTo(0.050, 0.028, 0.046, 0.048);
  ivyLeafShape.quadraticCurveTo(0.032, 0.046, 0.024, 0.056);
  ivyLeafShape.quadraticCurveTo(0.022, 0.082, 0, 0.110);
  ivyLeafShape.quadraticCurveTo(-0.022, 0.082, -0.024, 0.056);
  ivyLeafShape.quadraticCurveTo(-0.032, 0.046, -0.046, 0.048);
  ivyLeafShape.quadraticCurveTo(-0.050, 0.028, -0.036, 0.012);
  ivyLeafShape.quadraticCurveTo(-0.018, -0.005, 0, 0.008);
  const sculptedLeafGeo = tracker.geo(new THREE.ShapeGeometry(ivyLeafShape, 4));
  {
    const lp = sculptedLeafGeo.attributes.position;
    const luv = sculptedLeafGeo.attributes.uv;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const vn = THREE.MathUtils.clamp((ly + 0.005) / 0.115, 0, 1);
      const un = THREE.MathUtils.clamp((lx + 0.050) / 0.100, 0, 1);
      if (luv) luv.setXY(i, un, vn);
      lp.setZ(i, Math.sin(vn * Math.PI) * 0.014 - vn * vn * 0.012 - Math.abs(lx) * 0.24);
    }
    lp.needsUpdate = true;
    if (luv) luv.needsUpdate = true;
    sculptedLeafGeo.scale(1.85, 1.85, 1.85);
    sculptedLeafGeo.computeVertexNormals();
  }
  const stamenCoreGeo = tracker.geo(new THREE.OctahedronGeometry(0.0185, 0));
  const nearUpAxis = new THREE.Vector3(0, 1, 0);
  const _nearFaceTmp = new THREE.Vector3();
  const _nearSpinQ = new THREE.Quaternion();

  function buildNearTaperedVineGeo(curve, tubularSegs, rStart, rEnd, radialSegs = 6) {
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const positions = [];
    const normals = [];
    const indices = [];
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();
    const B = new THREE.Vector3();
    const vert = new THREE.Vector3();
    const norm = new THREE.Vector3();
    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, P);
      N.copy(frames.normals[i]);
      B.copy(frames.binormals[i]);
      const r = rStart + (rEnd - rStart) * Math.pow(t, 0.85);
      for (let j = 0; j <= radialSegs; j++) {
        const v = (j / radialSegs) * Math.PI * 2;
        const sinV = Math.sin(v);
        const cosV = -Math.cos(v);
        norm.set(
          cosV * N.x + sinV * B.x,
          cosV * N.y + sinV * B.y,
          cosV * N.z + sinV * B.z
        ).normalize();
        vert.copy(P).addScaledVector(norm, r);
        positions.push(vert.x, vert.y, vert.z);
        normals.push(norm.x, norm.y, norm.z);
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setIndex(indices);
    return tracker.geo(geo);
  }

  function addNearSingleRose(parent, x, y, z, scale = 0.80, isBlue = false, isBud = false, faceVec = null, spinAngle = 0) {
    const bloom = new THREE.Group();
    bloom.position.set(x, y, z);
    if (faceVec && faceVec.lengthSq() > 1e-6) {
      _nearFaceTmp.copy(faceVec).normalize();
      bloom.quaternion.setFromUnitVectors(nearUpAxis, _nearFaceTmp);
      _nearSpinQ.setFromAxisAngle(nearUpAxis, spinAngle);
      bloom.quaternion.multiply(_nearSpinQ);
    } else {
      bloom.rotation.set(Math.sin(spinAngle) * 0.28, spinAngle, -Math.cos(spinAngle) * 0.28);
    }
    bloom.scale.setScalar(scale);

    bloom.add(new THREE.Mesh(nearCalyxGeo, mats.vineLeaf));
    if (isBud) {
      for (let p = 0; p < 3; p++) {
        const pa = (p / 3) * Math.PI * 2 + 0.35;
        const pet = new THREE.Mesh(nearInnerPetalGeo, p === 0 ? mats.innerCupRose : (isBlue ? mats.frostBlueRose : mats.whiteRose));
        pet.rotation.y = pa;
        pet.rotation.x = 0.18 + p * 0.03;
        pet.scale.set(0.78, 0.96, 0.78);
        pet.position.set(Math.sin(pa) * 0.005, 0.007, Math.cos(pa) * 0.005);
        bloom.add(pet);
      }
    } else {
      const outerCnt = (Math.round(spinAngle * 3) & 1) === 0 ? 6 : 5;
      for (let p = 0; p < outerCnt; p++) {
        const pa = (p / outerCnt) * Math.PI * 2;
        const pet = new THREE.Mesh(nearOuterPetalGeo, isBlue ? mats.frostBlueRose : mats.whiteRose);
        pet.rotation.y = pa;
        pet.rotation.x = 1.02 + (p % 2) * 0.10;
        pet.position.set(Math.sin(pa) * 0.012, 0.005, Math.cos(pa) * 0.012);
        bloom.add(pet);
      }
      for (let p = 0; p < 4; p++) {
        const pa = (p / 4) * Math.PI * 2 + 0.45;
        const pet = new THREE.Mesh(nearInnerPetalGeo, isBlue ? mats.innerCupRose : mats.frostBlueRose);
        pet.rotation.y = pa;
        pet.rotation.x = 0.34 + (p % 2) * 0.08;
        pet.position.set(Math.sin(pa) * 0.007, 0.012, Math.cos(pa) * 0.007);
        bloom.add(pet);
      }
      const core = new THREE.Mesh(stamenCoreGeo, isBlue ? mats.starBudGlow : mats.goldStamenGlow);
      core.scale.set(1.08, 0.80, 1.08);
      core.position.y = 0.020;
      bloom.add(core);
    }
    parent.add(bloom);
    return bloom;
  }

  function addSculptedMoonRoses(parent, cx, cy, cz, count = 6, spread = 0.20, seed = 1, faceVec = null, scaleMult = 0.84) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + seed * 0.41;
      const r = spread * (0.36 + ((i * 37 + seed * 13) % 10) * 0.062);
      const rx = cx + Math.cos(a) * r;
      const rz = cz + Math.sin(a) * r;
      const ry = cy + (i % 3) * 0.042;
      const isBlue = i % 3 === 1;
      const isBud = count >= 3 && i % 3 === 2;
      const sc = (0.68 + (i % 3) * 0.13) * scaleMult;
      addNearSingleRose(parent, rx, ry, rz, sc, isBlue, isBud, faceVec, a);

      const lf = new THREE.Mesh(sculptedLeafGeo, leafTierMats[(i + seed) % 3]);
      lf.position.set(rx + Math.cos(a) * 0.038, ry - 0.016, rz + Math.sin(a) * 0.038);
      lf.rotation.set(0.92 + (i % 2) * 0.22, -a + Math.PI * 0.5, (i % 2 === 0 ? 1 : -1) * 0.24);
      lf.scale.setScalar((0.72 + (i % 3) * 0.14) * scaleMult);
      parent.add(lf);
    }
  }

  // 精雕鎏金四爪莲花托座 + 多层六棱切面冰晶柱簇构建器（彻底取代裸八面体水晶！）
  const lotusBowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.105, 0.024),
    new THREE.Vector2(0.068, 0.048),
    new THREE.Vector2(0.135, 0.095),
    new THREE.Vector2(0.148, 0.115),
    new THREE.Vector2(0.118, 0.118),
  ], 20));
  const lotusClawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.095, 0.085, 0),
    new THREE.Vector3(0.152, 0.165, 0),
    new THREE.Vector3(0.132, 0.255, 0),
    new THREE.Vector3(0.092, 0.295, 0),
  ]);
  const lotusClawGeo = tracker.geo(new THREE.TubeGeometry(lotusClawCurve, 12, 0.013, 6, false));
  const crystalMainShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.070, 0.25, 6));
  const crystalMainTipGeo = tracker.geo(new THREE.ConeGeometry(0.056, 0.115, 6));
  const crystalShardShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.042, 0.155, 6));
  const crystalShardTipGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.072, 6));

  function buildLotusCrystalCluster(scale = 1.0) {
    const cg = new THREE.Group();
    cg.scale.setScalar(scale);

    // 鎏金莲花碗座与 4 枚上抱莲瓣鎏金爪
    const bowl = new THREE.Mesh(lotusBowlGeo, mats.champagneGold);
    cg.add(bowl);
    for (let k = 0; k < 4; k++) {
      const claw = new THREE.Mesh(lotusClawGeo, mats.champagneGold);
      claw.rotation.y = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      cg.add(claw);
    }

    // 双层切面折射冰晶柱簇（内芯亮核 + 半透冰蓝外壳 opacity: 0.62，1 根主六棱柱 + 5 根斜生副晶柱）
    const cluster = new THREE.Group();
    cluster.position.y = 0.095;
    const mainCoreShaft = new THREE.Mesh(crystalMainShaftGeo, mats.iceCrystalCore);
    mainCoreShaft.position.y = 0.118;
    mainCoreShaft.scale.set(0.54, 0.86, 0.54);
    mainCoreShaft.renderOrder = 1;
    const mainCoreTip = new THREE.Mesh(crystalMainTipGeo, mats.iceCrystalCore);
    mainCoreTip.position.y = 0.222 + 0.046;
    mainCoreTip.scale.set(0.54, 0.82, 0.54);
    mainCoreTip.renderOrder = 1;

    const mainShaft = new THREE.Mesh(crystalMainShaftGeo, mats.iceCrystal);
    mainShaft.position.y = 0.125;
    mainShaft.renderOrder = 2;
    const mainTip = new THREE.Mesh(crystalMainTipGeo, mats.iceCrystal);
    mainTip.position.y = 0.25 + 0.0575;
    mainTip.renderOrder = 2;
    cluster.add(mainCoreShaft, mainCoreTip, mainShaft, mainTip);

    const shardConfigs = [
      { a: 0.2,  tilt: 0.34, sc: 1.00, r: 0.068 },
      { a: 1.45, tilt: 0.42, sc: 0.86, r: 0.072 },
      { a: 2.75, tilt: 0.30, sc: 0.94, r: 0.065 },
      { a: 4.00, tilt: 0.46, sc: 0.80, r: 0.074 },
      { a: 5.25, tilt: 0.36, sc: 0.90, r: 0.068 },
    ];
    for (let i = 0; i < shardConfigs.length; i++) {
      const scf = shardConfigs[i];
      const sh = new THREE.Group();
      sh.position.set(Math.cos(scf.a) * scf.r, 0.02, Math.sin(scf.a) * scf.r);
      sh.rotation.y = -scf.a;
      sh.rotation.z = -scf.tilt;
      sh.scale.setScalar(scf.sc);

      const sCoreShaft = new THREE.Mesh(crystalShardShaftGeo, mats.iceCrystalCore);
      sCoreShaft.position.y = 0.072;
      sCoreShaft.scale.set(0.50, 0.84, 0.50);
      sCoreShaft.renderOrder = 1;
      const sCoreTip = new THREE.Mesh(crystalShardTipGeo, mats.iceCrystalCore);
      sCoreTip.position.y = 0.136 + 0.028;
      sCoreTip.scale.set(0.50, 0.80, 0.50);
      sCoreTip.renderOrder = 1;

      const sShaft = new THREE.Mesh(crystalShardShaftGeo, mats.iceCrystal);
      sShaft.position.y = 0.0775;
      sShaft.renderOrder = 2;
      const sTip = new THREE.Mesh(crystalShardTipGeo, mats.iceCrystal);
      sTip.position.y = 0.155 + 0.036;
      sTip.renderOrder = 2;
      sh.add(sCoreShaft, sCoreTip, sShaft, sTip);
      cluster.add(sh);
    }

    cg.add(cluster);
    return { group: cg, cluster };
  }

  // =========================================================================
  // R2. 前景电影级框景（严格位于 z > walkBounds.maxZ + 0.5，中央 x ∈ [-4.9, +4.9] 全净空）
  //     左右哥特拱角石柱 + 冰雕雪瓷栏柱墩 + 垂落夜光星藤花蔓 + 晚风冰丝银纱帷幔
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'balcony_near_foreground_frame';
  group.add(fgGroup);

  // 2.1 左右前景哥特拱角石柱（外扩至 x = ±9.4, z = 4.05，内柱中心落于 x = ±6.52, z = 3.585；关闭投射阴影消除 1024px 锯齿黑影）
  const fgArchZ = Math.max(fgMinZ + 0.90, 4.05);
  const fgArchAngle = 0.16;
  const fgArchCos = Math.cos(fgArchAngle);
  const fgArchSin = Math.sin(fgArchAngle);
  const fgArchSpecs = [
    { side: -1, x: -9.4, z: fgArchZ, ry: fgArchAngle },
    { side: 1,  x: 9.4,  z: fgArchZ, ry: -fgArchAngle },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: 5.4,
      height: 8.4,
      frameWidth: 0.44,
      depth: 0.52,
      springRatio: 0.62,
      color: 0xeef5ff,
      accentColor: 0xf0d58c,
      tracery: false,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    // 关闭前景拱门阴影图投射彻底消灭锯齿大弯刀黑影，石面同步 0.65–0.80 颗粒粗糙度，并提亮香槟金嵌饰防夜色发黑
    arch.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = false;
      if (obj.material && obj.material.metalness > 0.65) {
        obj.material.color.setHex(0xf0d58c);
        obj.material.emissive = new THREE.Color(0x7c5b1e);
        obj.material.emissiveIntensity = 0.34;
        obj.material.metalness = 0.54;
        obj.material.roughness = 0.28;
      } else if (obj.material && (obj.material.metalness || 0) <= 0.22) {
        if (balustRoughMain) {
          obj.material.roughnessMap = balustRoughMain;
          obj.material.roughness = 1.0;
        } else {
          obj.material.roughness = 0.72;
        }
        obj.material.metalness = 0.03;
      }
    });
    arch.position.set(sp.x, 0, sp.z);
    arch.rotation.y = sp.ry;
    fgGroup.add(arch);

    // 为外扩后的哥特内/外柱脚补充柔和接触阴影贴片
    const innerWorldX = sp.side * (9.4 - 2.92 * fgArchCos);
    const innerWorldZ = fgArchZ - 2.92 * fgArchSin;
    addContactShadow(innerWorldX, innerWorldZ, 1.24, 1.24, 0.36, { shape: 'oval' });
  }

  // 2.2 左右前景高段数雕刻雪瓷石墩 + 鎏金四爪莲花双层冰晶簇 + 宝瓶石栏/巴洛克鎏金卷草栏板
  const fgPierProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.20, 0.12),
    new THREE.Vector2(0.175, 0.22),
    new THREE.Vector2(0.165, 0.68),
    new THREE.Vector2(0.195, 0.78),
    new THREE.Vector2(0.235, 0.86),
    new THREE.Vector2(0.220, 0.90),
    new THREE.Vector2(0.002, 0.90),
  ];
  const fgPierGeo = tracker.geo(new THREE.LatheGeometry(fgPierProfile, 24));
  const fgPlinthBaseGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.14, 0.58));
  const fgCapBoxGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.09, 0.56));
  const fgGoldCollarGeo = tracker.geo(new THREE.TorusGeometry(0.205, 0.016, 8, 24));
  fgGoldCollarGeo.rotateX(Math.PI * 0.5);

  const fgPierXs = [-13.6, -10.6, -5.85, 5.85, 10.6, 13.6];
  const fgRailZ = Math.max(fgMinZ + 0.97, 4.12);
  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const plinth = new THREE.Mesh(fgPlinthBaseGeo, mats.marblePlinth);
    plinth.position.set(px, 0.07, fgRailZ);
    const pier = new THREE.Mesh(fgPierGeo, mats.marbleRelief);
    pier.position.set(px, 0.10, fgRailZ);
    pier.castShadow = false;
    const capBox = new THREE.Mesh(fgCapBoxGeo, mats.marbleRelief);
    capBox.position.set(px, 1.02, fgRailZ);
    const collarLow = new THREE.Mesh(fgGoldCollarGeo, mats.champagneGold);
    collarLow.position.set(px, 0.24, fgRailZ);
    const collarHigh = new THREE.Mesh(fgGoldCollarGeo, mats.champagneGold);
    collarHigh.position.set(px, 0.93, fgRailZ);

    // 鎏金四爪莲花托座 + 双层折射切面冰晶柱簇
    const crystalUnit = buildLotusCrystalCluster(1.0);
    crystalUnit.group.position.set(px, 1.065, fgRailZ);
    starCrystalFinials.push({ mesh: crystalUnit.cluster, phase: i * 0.85, baseY: 0.095 });

    fgGroup.add(plinth, pier, capBox, collarLow, collarHigh, crystalUnit.group);
    addContactShadow(px, fgRailZ, 0.82, 0.82, 0.40, { shape: 'oval' });
  }

  // 外翼雪瓷雕花宝瓶石栏 + 巴洛克鎏金卷草花饰（彻底废除 Φ 圆圈+竖棍线框！）
  const fgBalusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.088, 0.05),
    new THREE.Vector2(0.068, 0.09),
    new THREE.Vector2(0.048, 0.15),
    new THREE.Vector2(0.088, 0.30),
    new THREE.Vector2(0.092, 0.38),
    new THREE.Vector2(0.062, 0.50),
    new THREE.Vector2(0.046, 0.58),
    new THREE.Vector2(0.072, 0.67),
    new THREE.Vector2(0.086, 0.74),
  ], 18));
  const baroqueScrollCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.22, 0),
    new THREE.Vector3(-0.24, 0.54, 0),
    new THREE.Vector3(-0.08, 0.62, 0),
    new THREE.Vector3(-0.02, 0.48, 0),
    new THREE.Vector3(-0.14, 0.34, 0),
  ]);
  const baroqueScrollGeoL = tracker.geo(new THREE.TubeGeometry(baroqueScrollCurveL, 18, 0.017, 8, false));
  const baroqueScrollCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.34, 0.22, 0),
    new THREE.Vector3(0.24, 0.54, 0),
    new THREE.Vector3(0.08, 0.62, 0),
    new THREE.Vector3(0.02, 0.48, 0),
    new THREE.Vector3(0.14, 0.34, 0),
  ]);
  const baroqueScrollGeoR = tracker.geo(new THREE.TubeGeometry(baroqueScrollCurveR, 18, 0.017, 8, false));
  const baroqueCrestGeo = tracker.geo(new THREE.OctahedronGeometry(0.058, 0));

  const fgRailSpans = [
    { x0: -13.6, x1: -10.6 },
    { x0: -10.6, x1: -5.85 },
    { x0: 5.85,  x1: 10.6 },
    { x0: 10.6,  x1: 13.6 },
  ];
  for (let i = 0; i < fgRailSpans.length; i++) {
    const sp = fgRailSpans[i];
    const len = sp.x1 - sp.x0 - 0.36;
    const midX = (sp.x0 + sp.x1) * 0.5;
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.11, 0.28)), mats.marbleRelief);
    topRail.position.set(midX, 0.90, fgRailZ);
    const botPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.14, 0.26)), mats.marblePlinth);
    botPlinth.position.set(midX, 0.07, fgRailZ);
    const goldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.028, 0.18)), mats.champagneGold);
    goldFillet.position.set(midX, 0.97, fgRailZ);
    fgGroup.add(topRail, botPlinth, goldFillet);

    // 栏板中央嵌入巴洛克鎏金双卷草花饰，两侧排布高段数雪瓷宝瓶石柱
    const scrollG = new THREE.Group();
    scrollG.position.set(midX, 0.09, fgRailZ);
    const sL = new THREE.Mesh(baroqueScrollGeoL, mats.champagneGold);
    const sR = new THREE.Mesh(baroqueScrollGeoR, mats.champagneGold);
    const sCrest = new THREE.Mesh(baroqueCrestGeo, mats.champagneGold);
    sCrest.scale.set(0.95, 1.35, 0.45);
    sCrest.position.set(0, 0.44, 0);
    scrollG.add(sL, sR, sCrest);
    fgGroup.add(scrollG);

    const innerStart = sp.x0 + 0.44;
    const innerEnd = sp.x1 - 0.44;
    const step = 0.38;
    for (let bx = innerStart; bx <= innerEnd + 0.01; bx += step) {
      if (Math.abs(bx - midX) < 0.40) continue;
      const bal = new THREE.Mesh(fgBalusterGeo, mats.marbleRelief);
      bal.position.set(bx, 0.14, fgRailZ);
      fgGroup.add(bal);
    }
  }

  // 精确映射前景哥特拱（width=5.4, height=8.4, frameWidth=0.44, depth=0.52, springRatio=0.62）内拱腹二次贝塞尔曲面到世界坐标
  const FG_INNER_HALF_W = 2.70;
  const FG_SPRING_Y = 8.4 * 0.62; // 5.208
  const FG_INNER_APEX_Y = 8.4 - 0.44 * 1.15; // 7.894
  const FG_INNER_RISE = FG_INNER_APEX_Y - FG_SPRING_Y; // 2.686
  function sampleFgArchIntrados(side, t, zLocal = 0.22, inOff = 0.015) {
    const archCenterX = side * 9.4;
    const ry = -side * fgArchAngle;
    const cosR = Math.cos(ry);
    const sinR = Math.sin(ry);
    const omt = 1 - t;
    const lx = -side * FG_INNER_HALF_W * (1 - t * t) + side * inOff;
    const ly = omt * omt * FG_SPRING_Y + 2 * omt * t * (FG_SPRING_Y + FG_INNER_RISE * 0.62) + t * t * FG_INNER_APEX_Y - inOff;
    const wx = archCenterX + lx * cosR + zLocal * sinR;
    const wz = fgArchZ - lx * sinR + zLocal * cosR;
    return new THREE.Vector3(wx, ly, wz);
  }

  // 2.3 前景左右攀柱深褐绿木质星藤 + 渐细副蔓 + 轻柔垂须与精致月光玫瑰（起于地面 y=0.0 零浮空，拱肩藤严贴哥特拱腹零脱缝！）
  [-1, 1].forEach((side, sIdx) => {
    const archCenterX = side * 9.4;
    const ry = -side * fgArchAngle;
    const cosR = Math.cos(ry);
    const sinR = Math.sin(ry);
    const innerLocalX = -side * 2.92;
    const stemPts = [];
    const shootPts = [];
    for (let k = 0; k <= 18; k++) {
      const t = k / 18;
      // 由柱础地坪 y=0.0 扎地起步，沿内柱朝露台一侧（localZ = -0.342）柔缓 S 弯攀升至拱脚 y=5.24，严守柱壁零浮空零穿帷幔
      const lx = innerLocalX + Math.sin(t * Math.PI * 2.5 + sIdx) * 0.16 + side * t * 0.14;
      const lz = -0.342 + Math.cos(t * Math.PI * 2.5) * 0.012;
      const wx = archCenterX + lx * cosR + lz * sinR;
      const wz = fgArchZ - lx * sinR + lz * cosR;
      stemPts.push(new THREE.Vector3(wx, t * 5.24, wz));
      if (k <= 15) {
        const slx = lx + Math.cos(t * Math.PI * 4.2 + sIdx) * 0.055;
        const slz = lz - 0.014;
        shootPts.push(new THREE.Vector3(
          archCenterX + slx * cosR + slz * sinR,
          0.02 + t * 5.06,
          fgArchZ - slx * sinR + slz * cosR
        ));
      }
    }
    const vineCurve = new THREE.CatmullRomCurve3(stemPts);
    fgGroup.add(new THREE.Mesh(buildNearTaperedVineGeo(vineCurve, 34, 0.026, 0.013, 7), mats.vineStem));
    const shootCurve = new THREE.CatmullRomCurve3(shootPts);
    fgGroup.add(new THREE.Mesh(buildNearTaperedVineGeo(shootCurve, 26, 0.014, 0.007, 5), mats.vineShoot));

    const inwardFace = new THREE.Vector3(-side * 0.35, 0.18, -0.92);
    const fgNodeKs = [3, 6, 10, 14];
    for (let ni = 0; ni < fgNodeKs.length; ni++) {
      const k = fgNodeKs[ni];
      const p = stemPts[k];
      addSculptedMoonRoses(fgGroup, p.x, p.y, p.z - 0.036, ni % 2 === 0 ? 3 : 2, 0.16, k + sIdx * 9, inwardFace, 0.76);
    }

    // 前景柱侧两缕柔润垂落的常春藤垂枝（含三裂带脉尖叶，微风中自然轻摆）
    [8, 13].forEach((dk, di) => {
      const dp = stemPts[dk];
      const tPivot = new THREE.Group();
      tPivot.position.set(dp.x, dp.y, dp.z - 0.025);
      fgGroup.add(tPivot);
      const dropLen = 0.48 - di * 0.08;
      const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-side * 0.05, -dropLen * 0.45, -0.04),
        new THREE.Vector3(-side * 0.09, -dropLen, -0.02),
      ]);
      tPivot.add(new THREE.Mesh(buildNearTaperedVineGeo(tCurve, 12, 0.011, 0.005, 5), mats.vineShoot));
      [0.30, 0.62, 0.88].forEach((lt, li) => {
        const lp = tCurve.getPointAt(lt);
        const lf = new THREE.Mesh(sculptedLeafGeo, leafTierMats[(li + di) % 3]);
        lf.position.copy(lp);
        lf.rotation.set(1.25, side * 0.5 + (li % 2 === 0 ? 0.5 : -0.5), (li % 2 === 0 ? 1 : -1) * 0.35);
        lf.scale.setScalar(0.62 - lt * 0.20);
        tPivot.add(lf);
      });
      fgHangingTendrils.push({ pivot: tPivot, phase: sIdx * 2.7 + di * 1.9, amp: 0.048 });
    });

    // 上角前景哥特拱肩立体 3D 常春藤藤蔓与弯瓣月光玫瑰垂枝（严格沿哥特内拱腹贝塞尔曲线 sampleFgArchIntrados 贴合，0cm 悬空、距蓝帷幔 >= 0.40m 零穿布！）
    const spandrelMainCurve = new THREE.CatmullRomCurve3([
      sampleFgArchIntrados(side, 0.06, 0.22, 0.012),
      sampleFgArchIntrados(side, 0.34, 0.23, 0.012),
      sampleFgArchIntrados(side, 0.64, 0.23, 0.012),
      sampleFgArchIntrados(side, 0.94, 0.22, 0.012),
    ]);
    fgGroup.add(new THREE.Mesh(buildNearTaperedVineGeo(spandrelMainCurve, 30, 0.026, 0.012, 7), mats.vineStem));

    const spandrelShootCurve = new THREE.CatmullRomCurve3([
      sampleFgArchIntrados(side, 0.10, 0.25, 0.018),
      sampleFgArchIntrados(side, 0.48, 0.25, 0.016),
      sampleFgArchIntrados(side, 0.84, 0.24, 0.014),
    ]);
    fgGroup.add(new THREE.Mesh(buildNearTaperedVineGeo(spandrelShootCurve, 22, 0.015, 0.007, 5), mats.vineShoot));

    const spandrelFace = new THREE.Vector3(-side * 0.22, -0.14, 0.96);
    for (let li = 0; li < 12; li++) {
      const lu = 0.04 + (li / 11) * 0.90;
      const lp = spandrelMainCurve.getPointAt(lu);
      const sideFlip = li % 2 === 0 ? 1 : -1;
      const lf = new THREE.Mesh(sculptedLeafGeo, leafTierMats[(li + sIdx) % 3]);
      lf.position.set(lp.x + side * 0.03 * sideFlip, lp.y + sideFlip * 0.035, lp.z + 0.022);
      lf.rotation.set(1.18 + sideFlip * 0.22, -side * 0.35 + sideFlip * 0.48, sideFlip * 0.34);
      lf.scale.setScalar(0.84 - lu * 0.18 + (li % 3) * 0.08);
      fgGroup.add(lf);
    }

    const spandrelBlooms = [
      { u: 0.14, sc: 0.94, blue: false, bud: false, oy: -0.02, oz: 0.055 },
      { u: 0.32, sc: 0.80, blue: true,  bud: false, oy: 0.03,  oz: 0.058 },
      { u: 0.46, sc: 0.72, blue: false, bud: true,  oy: -0.04, oz: 0.048 },
      { u: 0.62, sc: 0.88, blue: false, bud: false, oy: 0.02,  oz: 0.055 },
      { u: 0.80, sc: 0.74, blue: true,  bud: false, oy: -0.03, oz: 0.052 },
      { u: 0.90, sc: 0.68, blue: true,  bud: true,  oy: 0.02,  oz: 0.046 },
    ];
    for (let bi = 0; bi < spandrelBlooms.length; bi++) {
      const sb = spandrelBlooms[bi];
      const bp = spandrelMainCurve.getPointAt(sb.u);
      addNearSingleRose(
        fgGroup,
        bp.x,
        bp.y + sb.oy,
        bp.z + sb.oz,
        sb.sc,
        sb.blue,
        sb.bud,
        spandrelFace,
        bi * 1.15 + sIdx * 2.1
      );
    }

    // 3 缕自贴拱主藤直接萌发的立体常春藤垂蔓（起点严格取自 spandrelMainCurve 零浮空！）
    const spandrelTendrils = [
      { u: 0.20, len: 1.12, withRose: true },
      { u: 0.48, len: 1.04, withRose: true },
      { u: 0.76, len: 0.90, withRose: false },
    ];
    for (let ti = 0; ti < spandrelTendrils.length; ti++) {
      const st = spandrelTendrils[ti];
      const stAnchor = spandrelMainCurve.getPointAt(st.u);
      const tp = new THREE.Group();
      tp.position.copy(stAnchor);
      fgGroup.add(tp);
      const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.04, -st.len * 0.34, 0.04),
        new THREE.Vector3(-side * 0.02, -st.len * 0.68, 0.05),
        new THREE.Vector3(side * 0.03, -st.len, 0.02),
      ]);
      tp.add(new THREE.Mesh(buildNearTaperedVineGeo(tCurve, 18, 0.013, 0.0055, 5), mats.vineShoot));

      const tipBase = tCurve.getPointAt(1.0);
      const curlPts = [];
      for (let c = 0; c <= 8; c++) {
        const ct = c / 8;
        const ca = ct * Math.PI * 2.4 + ti * 1.3;
        const cr = 0.020 * (1 - ct * 0.45);
        curlPts.push(new THREE.Vector3(
          tipBase.x + Math.cos(ca) * cr,
          tipBase.y - ct * 0.09,
          tipBase.z + Math.sin(ca) * cr
        ));
      }
      tp.add(new THREE.Mesh(buildNearTaperedVineGeo(new THREE.CatmullRomCurve3(curlPts), 10, 0.0055, 0.0028, 4), mats.vineShoot));

      const leafFracs = [0.16, 0.36, 0.56, 0.74, 0.90];
      for (let li = 0; li < leafFracs.length; li++) {
        const lt = leafFracs[li];
        const lp = tCurve.getPointAt(lt);
        const sFlip = li % 2 === 0 ? 1 : -1;
        const lf = new THREE.Mesh(sculptedLeafGeo, leafTierMats[(li + ti) % 3]);
        lf.position.set(lp.x + sFlip * 0.018, lp.y, lp.z + 0.014);
        lf.rotation.set(1.26, -side * 0.22 + sFlip * 0.55, sFlip * 0.36);
        lf.scale.setScalar(0.76 - lt * 0.24);
        tp.add(lf);
      }

      const midPt = tCurve.getPointAt(0.44);
      if (st.withRose) {
        addNearSingleRose(tp, midPt.x, midPt.y, midPt.z + 0.034, 0.72, ti % 2 === 1, false, spandrelFace, ti * 1.7 + sIdx);
      }
      const lowPt = tCurve.getPointAt(0.76);
      addNearSingleRose(tp, lowPt.x, lowPt.y, lowPt.z + 0.028, 0.64, ti % 2 === 0, true, spandrelFace, ti * 2.3 + sIdx);

      fgHangingTendrils.push({ pivot: tp, phase: sIdx * 3.1 + ti * 1.45, amp: 0.040 + st.len * 0.020 });
    }
  });

  // 2.4 前景晚风冰丝银纱帷幔（R9 P0：内移至 x = ±5.66, z = 3.40 并收幅 0.68，与外扩哥特内柱石壁保留 >= 0.18m 清晰空气净距零穿模！）
  const curtainZ = 3.40;
  const wallBracketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.088, 0.035),
    new THREE.Vector2(0.048, 0.085),
    new THREE.Vector2(0.056, 0.155),
    new THREE.Vector2(0.032, 0.22),
    new THREE.Vector2(0.002, 0.25),
  ], 14));
  // 丰盈编织金线与簇状柔滑丝绸流苏轮廓（LatheGeometry 织结金珠头 + 柔蓬钟形丝穗裙，彻底取代牙签尖锥！）
  const silkTasselSkirtGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.024, 0.005),
    new THREE.Vector2(0.030, 0.024),
    new THREE.Vector2(0.026, 0.056),
    new THREE.Vector2(0.015, 0.078),
    new THREE.Vector2(0.010, 0.088),
    new THREE.Vector2(0.001, 0.092),
  ], 12));
  const silkTasselKnotGeo = tracker.geo(new THREE.SphereGeometry(0.019, 10, 8));
  const braidCordBeadGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));

  function buildWovenBraidAndTassels(width, yPos, tasselCount, pleatWaveAmp = 0.026) {
    const trimG = new THREE.Group();
    trimG.position.set(0, yPos, 0.022);
    // 双股织金嵌边与珠粒编结滚边
    const topBand = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width, 0.026, 0.026)),
      mats.brightGoldFringe
    );
    topBand.position.y = 0.012;
    const lowerCord = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, width, 8)),
      mats.brightGoldFringe
    );
    lowerCord.rotation.z = Math.PI * 0.5;
    lowerCord.position.y = -0.008;
    trimG.add(topBand, lowerCord);

    const beadCount = Math.max(8, Math.round(width * 18));
    for (let b = 0; b < beadCount; b++) {
      const u = b / Math.max(1, beadCount - 1);
      const bx = (u - 0.5) * (width - 0.03);
      const bead = new THREE.Mesh(braidCordBeadGeo, mats.champagneGold);
      bead.scale.set(1.15, 0.72, 0.85);
      bead.position.set(bx, 0.002, Math.sin(u * Math.PI * 4) * pleatWaveAmp * 0.45);
      trimG.add(bead);
    }

    for (let t = 0; t < tasselCount; t++) {
      const u = tasselCount > 1 ? t / (tasselCount - 1) : 0.5;
      const tx = (u - 0.5) * (width - 0.08);
      const tz = Math.sin(t * 1.45) * pleatWaveAmp;
      const knot = new THREE.Mesh(silkTasselKnotGeo, mats.brightGoldFringe);
      knot.scale.set(0.95, 0.85, 0.95);
      knot.position.set(tx, -0.024, tz);
      const skirt = new THREE.Mesh(silkTasselSkirtGeo, mats.silkGoldTassel);
      skirt.position.set(tx, -0.114, tz);
      trimG.add(knot, skirt);
    }
    return trimG;
  }

  [-1, 1].forEach((side, idx) => {
    const curtainX = side * 5.66;
    const pillarInnerFaceX = side * 6.19;
    const pillarInnerFaceZ = 3.52;
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.68,
      height: 4.80,
      primaryColor: '#3668bd',
      accentColor: '#f0d58c',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.10,
      tieBack: true,
      fringe: false,
      withRod: false,
      anchor: 'center',
    });
    curtain.position.set(curtainX, 3.00, curtainZ);
    curtain.rotation.y = -side * fgArchAngle;
    if (curtain.clothMesh && curtain.clothMesh.material) {
      curtain.clothMesh.castShadow = false;
      curtain.clothMesh.material.transparent = false;
      curtain.clothMesh.material.opacity = 1.0;
      curtain.clothMesh.material.depthWrite = true;
      curtain.clothMesh.material.emissive = new THREE.Color(0x21447e);
      curtain.clothMesh.material.emissiveIntensity = 0.26;
    }

    // 编织香槟金双股底边滚边与 7 枚蓬松簇状丝绸流苏
    curtain.add(buildWovenBraidAndTassels(0.66, -2.40, 7, 0.028));

    fgGroup.add(curtain);
    swayingFabrics.push({ handle: curtain, phase: 0.9 + idx * 2.1, windScale: 0.72 });

    // 贴柱鎏金壁装悬挑帘杆托（精准铆接于外扩哥特内柱内侧石壁 x = ±6.19，向内悬挑 0.92m 托起内移帷幔，零穿柱零悬空！）
    const topMount = new THREE.Group();
    topMount.position.set(pillarInnerFaceX, 5.42, pillarInnerFaceZ);
    topMount.rotation.y = -side * fgArchAngle;
    const bracket = new THREE.Mesh(wallBracketGeo, mats.champagneGold);
    bracket.rotation.z = side * Math.PI * 0.5;
    const rosette = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), mats.champagneGold);
    rosette.scale.set(0.55, 1.15, 1.15);
    rosette.position.set(-side * 0.015, 0, 0);
    // 悬挑香槟金细帘杆 + 末端鎏金宝珠顶饰（自柱内壁向外延伸 0.92m 完整承托内移至 x=±5.66 的帷幔上沿）
    const cantileverRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.92, 12)), mats.champagneGold);
    cantileverRod.rotation.z = Math.PI * 0.5;
    cantileverRod.position.set(-side * 0.46, 0.0, 0);
    const rodFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.champagneGold);
    rodFinial.scale.set(1.25, 0.88, 0.88);
    rodFinial.position.set(-side * 0.93, 0.0, 0);
    topMount.add(bracket, rosette, cantileverRod, rodFinial);
    fgGroup.add(topMount);

    // 束腰香槟金丝绳环与紧贴内柱侧壁的壁挂拉扣（精确对齐 downT = 0.62 束腰位 y = 2.42）
    const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.022, 8, 18)), mats.brightGoldFringe);
    tie.rotation.x = Math.PI * 0.5;
    tie.scale.set(1.10, 0.54, 1.0);
    tie.position.set(curtainX, 2.42, curtainZ + 0.03);
    const tieHook = new THREE.Mesh(wallBracketGeo, mats.champagneGold);
    tieHook.scale.setScalar(0.68);
    tieHook.rotation.z = side * Math.PI * 0.5;
    tieHook.position.set(pillarInnerFaceX, 2.42, pillarInnerFaceZ);
    const tieCord = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.52, 8)),
      mats.brightGoldFringe
    );
    tieCord.rotation.z = Math.PI * 0.5;
    tieCord.position.set(side * 5.93, 2.42, (curtainZ + pillarInnerFaceZ) * 0.5);
    fgGroup.add(tie, tieHook, tieCord);

    // 上角拱肩后侧斜挂皇家蓝冰纱垂幔（精准贴合 fgArch 内背石面 + 香槟金横杆与双石壁托臂铆接入拱，零浮空零穿柱！）
    const swagAnchor = sampleFgArchIntrados(side, 0.46, -0.355, -0.04);
    const swagGroup = new THREE.Group();
    swagGroup.position.copy(swagAnchor);
    swagGroup.rotation.y = -side * fgArchAngle;
    swagGroup.rotation.z = side * 0.56;

    const swagRod = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.50, 10)),
      mats.champagneGold
    );
    swagRod.rotation.z = Math.PI * 0.5;
    swagRod.position.set(0, 0.012, 0);
    swagGroup.add(swagRod);
    [-0.76, 0.76].forEach((fx) => {
      const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.040, 0)), mats.champagneGold);
      finial.position.set(fx, 0.012, 0);
      swagGroup.add(finial);
    });
    // 双鎏金托臂向 +Z 伸入 fgArch 背面石框 10cm 稳固锚定
    [-0.56, 0.56].forEach((bx) => {
      const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.14, 8)), mats.champagneGold);
      arm.rotation.x = Math.PI * 0.5;
      arm.position.set(bx, 0.012, 0.068);
      const flange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.018, 10)), mats.champagneGold);
      flange.rotation.x = Math.PI * 0.5;
      flange.position.set(bx, 0.012, 0.025);
      swagGroup.add(arm, flange);
    });

    const swag = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.42,
      height: 0.66,
      primaryColor: '#2555b5',
      accentColor: '#f0d58c',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.048,
      tieBack: false,
      fringe: false,
      withRod: false,
      anchor: 'center',
    });
    if (swag.clothMesh && swag.clothMesh.material) {
      swag.clothMesh.castShadow = false;
      swag.clothMesh.material.emissive = new THREE.Color(0x1b3f88);
      swag.clothMesh.material.emissiveIntensity = 0.24;
    }
    swag.add(buildWovenBraidAndTassels(1.38, -0.33, 6, 0.016));
    swag.position.set(0, -0.33, 0);
    swagGroup.add(swag);
    fgGroup.add(swagGroup);
    swayingFabrics.push({ handle: swag, phase: 2.4 + idx * 1.7, windScale: 0.45 });
  });

  // =========================================================================
  // R3. 中景建筑立面解积木化（双出口建筑立面紧贴 ±15.50 主墙面 + 宝瓶柱帽/齿饰，零浮空零叠窗！）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'balcony_near_midground_architecture';
  group.add(midGroup);

  // 3.2 左右双出口建筑立面哥特石框、窗花肋与大理石浮雕护墙板精修（精确贴合 ±15.50 墙面，护墙板严格置于窗下与画下零叠窗！）
  const exitFacades = [
    { x: -15.50, rotY: Math.PI * 0.5,  isStudy: false },
    { x:  15.50, rotY: -Math.PI * 0.5, isStudy: true },
  ];
  const dadoLowOuterGeo = tracker.geo(new THREE.BoxGeometry(1.30, 0.78, 0.08));
  const dadoLowInnerGeo = tracker.geo(new THREE.BoxGeometry(1.10, 0.58, 0.10));
  const dadoArtOuterGeo = tracker.geo(new THREE.BoxGeometry(1.22, 1.56, 0.08));
  const dadoArtInnerGeo = tracker.geo(new THREE.BoxGeometry(1.02, 1.36, 0.10));
  const doorDentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.16));

  for (let i = 0; i < exitFacades.length; i++) {
    const ef = exitFacades[i];
    const fg = new THREE.Group();
    fg.position.set(ef.x, 0, 0.6);
    fg.rotation.y = ef.rotY;
    midGroup.add(fg);

    // 出口门洞斜角哥特尖拱石框（背面深入主墙 7cm 严丝合缝，零浮空！）
    const portalArch = H.createExtrudedGothicArch(tracker, {
      width: 2.52,
      height: 5.34,
      frameWidth: 0.28,
      depth: 0.42,
      springRatio: 0.66,
      color: 0xeaf2fc,
      accentColor: 0xe6c678,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    portalArch.position.set(0, 0, 0.14);
    fg.add(portalArch);

    // 窗下与星夜画下的贴墙大理石微浮雕护墙板（背面严贴 localZ=0.0 主墙，完全避开哥特窗与挂画区域零叠窗！）
    const winBayX = ef.isStudy ? -2.45 : 2.45;
    const artBayX = -winBayX;
    {
      const outer = new THREE.Mesh(dadoLowOuterGeo, mats.marblePlinth);
      outer.position.set(winBayX, 0.54, 0.04);
      const inner = new THREE.Mesh(dadoLowInnerGeo, mats.marbleRelief);
      inner.position.set(winBayX, 0.54, 0.05);
      fg.add(outer, inner);
    }
    {
      const outer = new THREE.Mesh(dadoArtOuterGeo, mats.marblePlinth);
      outer.position.set(artBayX, 0.94, 0.04);
      const inner = new THREE.Mesh(dadoArtInnerGeo, mats.marbleRelief);
      inner.position.set(artBayX, 0.94, 0.05);
      const pin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), mats.champagneGold);
      pin.position.set(artBayX, 1.54, 0.11);
      fg.add(outer, inner, pin);
    }

    // 门楣檐口下排哥特石雕齿饰（严贴 hwPediment/stCanopy 檐底 y=5.27..5.33）
    for (let dx = -1.56; dx <= 1.57; dx += 0.39) {
      const dent = new THREE.Mesh(doorDentilGeo, mats.ashlarDentil);
      dent.position.set(dx, 5.25, 0.42);
      fg.add(dent);
    }

    // 右出口书房落地彩窗增加手锻铸铁放射状门楣窗肋（严贴 stFanlight 玻璃面 localZ=0.05 -> 0.072，零悬空！）
    if (ef.isStudy) {
      for (let r = 1; r <= 5; r++) {
        const ang = (r / 6) * Math.PI;
        const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.12, 6)), mats.wroughtIron);
        rib.position.set(Math.cos(ang) * 0.56, 4.2 + Math.sin(ang) * 0.56, 0.072);
        rib.rotation.z = ang - Math.PI * 0.5;
        fg.add(rib);
      }
      const fanRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.022, 6, 18, Math.PI)), mats.wroughtIron);
      fanRing.position.set(0, 4.2, 0.072);
      fg.add(fanRing);
    }

    // 出口石阶雪瓷斜切压边与香槟金防滑嵌条（严对齐 hwStep/stStep 顶面 localZ=0.44, 前沿 localZ=0.88）
    const stepTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.90, 0.045, 0.90)), mats.marbleRelief);
    stepTrim.position.set(0, 0.145, 0.44);
    const stepGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.92, 0.025, 0.048)), mats.champagneGold);
    stepGold.position.set(0, 0.155, 0.88);
    fg.add(stepTrim, stepGold);
  }

  // 3.3 宝瓶石栏 8 座对称方墩 PBR 大理石浮雕柱帽、基座线脚、鎏金星徽（R9 同步校准至 1.14m 柱帽顶面零浮空！）
  const pierXs = [-15.6, -12, -8, -4, 4, 8, 12, 15.6];
  const pierCollarGeo = tracker.geo(new THREE.BoxGeometry(0.70, 0.16, 0.70));
  const pierCrownGeo = tracker.geo(new THREE.BoxGeometry(0.74, 0.06, 0.74));
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.040, 0.62));
  const pierBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.078, 0));

  for (let i = 0; i < pierXs.length; i++) {
    const px = pierXs[i];
    const isUrnPier = Math.abs(px) >= 11.5;
    const baseCollar = new THREE.Mesh(pierCollarGeo, mats.marblePlinth);
    baseCollar.position.set(px, 0.08, -3.1);
    const crown = new THREE.Mesh(pierCrownGeo, mats.marbleRelief);
    crown.position.set(px, 1.115, -3.1);
    const goldBand = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 1.028, -3.1);
    const boss = new THREE.Mesh(pierBossGeo, mats.champagneGold);
    boss.scale.set(1.0, 1.0, 0.35);
    boss.position.set(px, 0.61, -2.81);
    midGroup.add(baseCollar, crown, goldBand, boss);

    // 仅在外翼 ±15.6 / ±12.0 花瓮顶部叠加立体常春藤与月光玫瑰（同步 1.14m 柱帽高度零浮空！）
    if (isUrnPier) {
      addSculptedMoonRoses(midGroup, px, 1.76, -3.1, 4, 0.20, 511 + i * 17, null, 0.64);
    } else {
      // ±4.0 / ±8.0 修长雪瓷花蕾柱顶饰底座镶金颈环（同步 1.18m）
      const finialRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.015, 8, 20)), mats.champagneGold);
      finialRing.rotation.x = Math.PI * 0.5;
      finialRing.position.set(px, 1.18, -3.1);
      midGroup.add(finialRing);
    }
  }

  // 前翼 2 座低矮月季石盆同步精配高精立体月光月季与香槟金口环（零 frostBloom 噪点云！）
  [-14.4, 14.4].forEach((fx, idx) => {
    addSculptedMoonRoses(midGroup, fx, 0.72, 3.25, 5, 0.26, 73 + idx * 11, null, 0.70);

    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.022, 8, 24)), mats.champagneGold);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.set(fx, 0.55, 3.25);
    midGroup.add(potRim);
  });

  // 3.4 露台后沿挑檐石雕齿饰（InstancedMesh 52 枚；彻底移除宝瓶石栏后方制造黑线噪点的 filigreeRingGeo 黑铁丝圆环！）
  {
    const dentGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.22));
    const dentCount = 52;
    const dentInst = new THREE.InstancedMesh(dentGeo, mats.ashlarDentil, dentCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentCount; i++) {
      const dx = -15.3 + (i / (dentCount - 1)) * 30.6;
      dummy.position.set(dx, -0.24, -3.62);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentInst.setMatrixAt(i, dummy.matrix);
    }
    dentInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentInst);
  }

  // =========================================================================
  // R4. 扁平嵌地星盘鎏金宽刻环、雨天限定水镜（晴天 0 透明）、主角双靴接触阴影与全场景阴影贴片
  // =========================================================================

  // 4.1 中央观星罗盘扁平嵌地鎏金宽刻环 + 雪瓷石嵌边（与主角出生点 z = 0.40 同心对齐）
  const compassZ = 0.40;
  const compassWideGoldBand = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(2.14, 2.30, 64)),
    mats.champagneGold
  );
  compassWideGoldBand.rotation.x = -Math.PI * 0.5;
  compassWideGoldBand.position.set(0, 0.0135, compassZ);
  compassWideGoldBand.receiveShadow = true;
  compassWideGoldBand.renderOrder = 1;

  const compassInnerTrim = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(2.11, 2.14, 64)),
    mats.floorMarbleTrim
  );
  compassInnerTrim.rotation.x = -Math.PI * 0.5;
  compassInnerTrim.position.set(0, 0.013, compassZ);
  compassInnerTrim.receiveShadow = true;
  compassInnerTrim.renderOrder = 1;

  const compassOuterStone = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(2.30, 2.48, 64)),
    mats.floorMarbleTrim
  );
  compassOuterStone.rotation.x = -Math.PI * 0.5;
  compassOuterStone.position.set(0, 0.012, compassZ);
  compassOuterStone.receiveShadow = true;
  compassOuterStone.renderOrder = 1;
  group.add(compassWideGoldBand, compassInnerTrim, compassOuterStone);

  // 4.15 主角希尔维亚双靴高对比双层接地 Contact Shadow（严格压在星盘地砖与金银罗盘指针之上，y = 0.016, renderOrder >= 8, polygonOffsetFactor = -2）
  const sylviaShadowGroup = new THREE.Group();
  sylviaShadowGroup.name = 'balcony_sylvia_boot_contact_shadow';
  sylviaShadowGroup.position.set(0, 0, compassZ);

  // 为双靴内层核心生成紧致实心径向 alphaMap（中心 0..0.44 保持 1.0 实心踩地核心，边缘丝滑羽化，无 canvas 时安全降级）
  let bootCoreAlphaTex = null;
  if (typeof document !== 'undefined' && document.createElement) {
    try {
      const bc = document.createElement('canvas');
      bc.width = 128;
      bc.height = 128;
      const bctx = bc.getContext('2d');
      if (bctx) {
        bctx.fillStyle = '#000000';
        bctx.fillRect(0, 0, 128, 128);
        const bg = bctx.createRadialGradient(64, 64, 2, 64, 64, 60);
        bg.addColorStop(0.0, 'rgba(255,255,255,1.0)');
        bg.addColorStop(0.44, 'rgba(255,255,255,0.98)');
        bg.addColorStop(0.70, 'rgba(255,255,255,0.68)');
        bg.addColorStop(0.88, 'rgba(255,255,255,0.20)');
        bg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
        bctx.fillStyle = bg;
        bctx.fillRect(0, 0, 128, 128);
        bootCoreAlphaTex = tracker.tex(new THREE.CanvasTexture(bc));
        bootCoreAlphaTex.minFilter = THREE.LinearFilter;
        bootCoreAlphaTex.magFilter = THREE.LinearFilter;
        bootCoreAlphaTex.generateMipmaps = false;
        if ('NoColorSpace' in THREE) bootCoreAlphaTex.colorSpace = THREE.NoColorSpace;
        bootCoreAlphaTex.needsUpdate = true;
      }
    } catch (_) {}
  }

  // 外层柔和扩散半影（#0c101d, opacity: 0.26, y = 0.016, renderOrder = 8）
  const sylviaOuterPenumbra = H.createContactShadowDecal(tracker, {
    w: 1.06,
    d: 0.48,
    opacity: 0.26,
    y: 0.016,
    shape: 'oval',
    color: 0x0c101d,
  });
  sylviaOuterPenumbra.name = 'balcony_sylvia_contact_penumbra';
  sylviaOuterPenumbra.position.set(0, 0.016, 0.015);
  sylviaOuterPenumbra.renderOrder = 8;
  if (sylviaOuterPenumbra.material) {
    sylviaOuterPenumbra.material.depthWrite = false;
    sylviaOuterPenumbra.material.polygonOffset = true;
    sylviaOuterPenumbra.material.polygonOffsetFactor = -2;
    sylviaOuterPenumbra.material.polygonOffsetUnits = -2;
  }

  // 内层紧贴左右双靴底缘的双椭圆深蓝黑核心（#0c101d, opacity: 0.62, y = 0.0165, renderOrder = 9）
  function makeBootCoreDecal(name, ox) {
    let mesh;
    if (bootCoreAlphaTex) {
      const geo = tracker.geo(new THREE.PlaneGeometry(0.30, 0.19));
      geo.rotateX(-Math.PI * 0.5);
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        color: 0x0c101d,
        alphaMap: bootCoreAlphaTex,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      mesh = new THREE.Mesh(geo, mat);
    } else {
      mesh = H.createContactShadowDecal(tracker, {
        w: 0.30,
        d: 0.19,
        opacity: 0.62,
        y: 0.0165,
        shape: 'oval',
        color: 0x0c101d,
      });
      if (mesh.material) {
        mesh.material.depthWrite = false;
        mesh.material.polygonOffset = true;
        mesh.material.polygonOffsetFactor = -2;
        mesh.material.polygonOffsetUnits = -2;
      }
    }
    mesh.name = name;
    mesh.position.set(ox, 0.0165, 0.015);
    mesh.renderOrder = 9;
    mesh.userData.isSylviaBootContactCore = true;
    return mesh;
  }
  const bootShadowL = makeBootCoreDecal('balcony_sylvia_boot_core_L', -0.155);
  const bootShadowR = makeBootCoreDecal('balcony_sylvia_boot_core_R', 0.155);
  sylviaShadowGroup.add(sylviaOuterPenumbra, bootShadowL, bootShadowR);
  group.add(sylviaShadowGroup);

  // 4.2 露台边缘 4 处雨天水镜（严格绑定 weather === 'clear' 透明度为 0，仅雨天渐显，彻底清除晴夜幽蓝油污水洼！）
  const puddleSpecs = [
    { x: -3.25, z: 0.85,  rx: 1.12, rz: 0.62, col: 0x99c8f5, op: 0.58, seed: 101 },
    { x: 5.85,  z: 0.35,  rx: 1.08, rz: 0.60, col: 0xa6d0fa, op: 0.56, seed: 202 },
    { x: -7.95, z: -1.62, rx: 1.38, rz: 0.72, col: 0x8ab8eb, op: 0.54, seed: 303 },
    { x: 8.65,  z: -1.88, rx: 1.28, rz: 0.68, col: 0x93c5fd, op: 0.52, seed: 404 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: ps.op,
      ripples: true,
      alwaysRipple: false,
      y: 0.011,
      seed: ps.seed,
    });
    puddle.position.set(ps.x, 0, ps.z);
    // 收集水镜与暗边所有子材质，晴天初始化完全隐藏（opacity = 0, visible = false）
    const childMats = [];
    puddle.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const baseOp = typeof obj.material.opacity === 'number' ? obj.material.opacity : ps.op;
        childMats.push({ mat: obj.material, baseOp, isMain: obj.material === puddle.material });
        obj.material.opacity = 0;
      }
    });
    puddle.visible = false;
    group.add(puddle);
    wetPuddles.push({ handle: puddle, childMats, baseOp: ps.op });
  }

  // 4.3 全场景既有柱脚、栏杆墩、望远镜、双出口与前翼花盆接触阴影贴片（同步清理已删除道具的残留阴影）
  // 三座统一 48 段星藤石拱门 6 处单柱基座
  [-10.25, -6.55, -2.4, 2.4, 6.55, 10.25].forEach((ax) => {
    addContactShadow(ax, -2.88, 1.36, 1.26, 0.44, { shape: 'rect' });
  });
  // 后沿 8 座对称宝瓶石墩（无 px=0）与连续栏杆底槛柔和阴影带
  pierXs.forEach((px) => {
    addContactShadow(px, -3.0, 1.05, 0.88, 0.38, { shape: 'rect' });
  });
  for (let sx = -12.0; sx <= 12.01; sx += 6.0) {
    addContactShadow(sx, -2.92, 6.4, 0.48, 0.28, { shape: 'rect', y: 0.007 });
  }
  // 左右双出口石阶与门柱
  addContactShadow(-14.95, 0.6, 1.45, 3.45, 0.42, { shape: 'rect' });
  addContactShadow(14.95, 0.6, 1.45, 3.45, 0.42, { shape: 'rect' });
  // 主香槟古铜金天文望远镜红木三脚架（同步 balcony.js R9 坐标 (-4.42, -1.50) scale 0.76）
  addContactShadow(-4.42, -1.50, 1.36, 1.36, 0.40, { shape: 'oval' });
  // 左右前景铁艺双头宫灯（同步 balcony.js R9 坐标 ±13.28, z=2.20）与月季石盆
  [-13.28, 13.28].forEach((lx) => addContactShadow(lx, 2.20, 1.15, 1.15, 0.42, { shape: 'oval' }));
  [-14.4, 14.4].forEach((fx) => addContactShadow(fx, 3.25, 1.25, 1.25, 0.44, { shape: 'oval' }));

  // =========================================================================
  // 零每帧 GC 动态呼吸更新 update(dt, elapsed, env)
  // =========================================================================
  const breezeEnv = { windStrength: 0.25 };
  let frameTick = 0;
  let puddleWetAlpha = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const night = e.nightFactor ?? 1;
    const weather = e.weather || 'clear';
    const rain = typeof e.rainIntensity === 'number' ? e.rainIntensity : 0;

    // 0. 主角希尔维亚双靴接触阴影实时贴地追踪
    const px = typeof e.playerX === 'number' ? e.playerX : 0;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : compassZ;
    sylviaShadowGroup.position.set(px, 0, pz);

    // 1. 晚风拂动前景冰丝银纱帷幔（软渲染环境隔帧分批更新）
    const fCount = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < fCount; i += stride) {
      const item = swayingFabrics[i];
      breezeEnv.windStrength = (0.24 + wind * 0.65) * item.windScale;
      item.handle.update(elapsed + item.phase, breezeEnv);
    }

    // 2. 前景垂落月光星藤、细嫩卷须垂枝与花钵冰白月季微风摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(elapsed + i * 0.55, e);
    }
    for (let i = 0; i < fgHangingTendrils.length; i++) {
      const ht = fgHangingTendrils[i];
      const bAmp = (0.55 + wind * 1.1) * ht.amp;
      ht.pivot.rotation.z = Math.sin(elapsed * 1.55 + ht.phase) * bAmp;
      ht.pivot.rotation.x = Math.cos(elapsed * 1.2 + ht.phase) * bAmp * 0.5;
    }

    // 3. 莲花托双层冰晶柱簇星芒柔光呼吸（内芯亮核 + 半透外壳）
    const crystalPulse = Math.sin(elapsed * 1.9);
    mats.iceCrystalCore.emissiveIntensity = 0.74 + night * 0.36 + crystalPulse * 0.12;
    mats.iceCrystal.emissiveIntensity = 0.18 + night * 0.20 + crystalPulse * 0.05;
    for (let i = 0; i < starCrystalFinials.length; i++) {
      const sc = starCrystalFinials[i];
      sc.mesh.rotation.y = elapsed * 0.28 + sc.phase;
    }

    // 4. 严格按天气控制水镜：weather === 'clear' 或无雨时强制透明为 0 并隐藏，仅雨天渐显！
    const isRainy = weather !== 'clear' && rain > 0.02;
    const targetWet = isRainy ? Math.min(1.0, rain * 1.25) : 0.0;
    if (targetWet === 0 && puddleWetAlpha < 0.005) {
      puddleWetAlpha = 0;
    } else {
      puddleWetAlpha += (targetWet - puddleWetAlpha) * Math.min(1, safeDt * 3.5);
      if (targetWet === 0 && puddleWetAlpha < 0.005) puddleWetAlpha = 0;
    }

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      if (puddleWetAlpha <= 0.001) {
        if (wp.handle.visible) wp.handle.visible = false;
        for (let m = 0; m < wp.childMats.length; m++) {
          wp.childMats[m].mat.opacity = 0;
        }
      } else {
        if (!wp.handle.visible) wp.handle.visible = true;
        wp.handle.update(elapsed + i * 0.6, e);
        for (let m = 0; m < wp.childMats.length; m++) {
          const cm = wp.childMats[m];
          const targetOp = cm.isMain ? wp.baseOp : cm.mat.opacity;
          cm.mat.opacity = targetOp * puddleWetAlpha;
        }
      }
    }

    frameTick++;
  }

  function dispose() {
    for (let i = 0; i < hiddenUrnBlobs.length; i++) {
      const item = hiddenUrnBlobs[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenUrnBlobs.length = 0;
    swayingFabrics.length = 0;
    foliageClusters.length = 0;
    wetPuddles.length = 0;
    starCrystalFinials.length = 0;
    fgHangingTendrils.length = 0;
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
