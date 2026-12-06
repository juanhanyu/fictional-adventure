/**
 * js/world3d/layers/academy_gate/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * Step B 细致物品景与学院器物增强层 · 阿斯拉学院正门雪庭广场 (academy_gate)
 *
 * 严格遵循只增不减、不挡主路、全器物配接触阴影（H.createContactShadowDecal）与零 import 规范：
 *   1. 4 盏对称阿斯拉银蓝魔晶灯柱（H.createCarvedLanternPost + 顶悬冰青水晶，夜/晨自动呼吸）
 *   2. 东侧入学迎新告示亭与鎏金木框公告画板（H.createOrnateFramePainting + 学院星穹纹章与新生分院公告）
 *   3. 雪瓷雕花石凳 + 遗留的新生精装魔导教材书堆与皮带（H.createDetailedBookstack）+ 石凳上的《水系咏唱入门》
 *   4. 广场两侧 4 座石砌花坛中的耐寒雪松与冰蓝风铃草丛（H.createLayeredFoliageCluster flowerbed）
 *   5. 广场边缘自然落雪堆、散落新生信笺与冬日寒霜花瓣（H.createGroundScatterCluster snow / papers / winter petals，绝无突兀亮粉）
 *   6. R6–R8 精修增补：可逆替换基底 6 座火炬硬圆锥火焰为柔光精雕魔导火焰、东侧测魔晶球试测小架、西侧新生手提书袋与校图、
 *      石阶两侧覆雪小冬青雪瓷花钵、灯柱环绕冰晶微粒与告示亭微光星尘、系蓝丝带新生小皮箱与第 3 处原著感 [E] 微交互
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
 * 程序化绘制：阿斯拉星穹纹章与十二岁新生魔导分院公告板贴图
 */
function createSortingBoardTexture(THREE, tracker, H) {
  const w = 512;
  const h = 384;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 深皇家蓝星穹丝绒底衬
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0c1d4c');
  bg.addColorStop(0.42, '#143380');
  bg.addColorStop(1, '#102459');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 鎏金双线细边框与四角冰晶星饰
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // 顶部星穹天幕与阿斯拉星穹纹章
  const cx = w * 0.5;
  const cy = 78;
  const skyGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 180);
  skyGrad.addColorStop(0, 'rgba(96, 165, 250, 0.36)');
  skyGrad.addColorStop(0.55, 'rgba(22, 88, 235, 0.16)');
  skyGrad.addColorStop(1, 'rgba(12, 29, 76, 0)');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(20, 20, w - 40, 118);

  // 星穹微星点缀
  for (let i = 0; i < 36; i++) {
    const sx = 28 + ((i * 73) % (w - 56));
    const sy = 26 + ((i * 41) % 98);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 199, 0.85)' : 'rgba(186, 230, 253, 0.78)';
    ctx.beginPath();
    ctx.arc(sx, sy, i % 4 === 0 ? 2.1 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 星穹纹章同心星环
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy - 8, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy - 8, 27, 0, Math.PI * 2);
  ctx.stroke();

  // 八芒冰蓝星徽
  ctx.save();
  ctx.translate(cx, cy - 8);
  ctx.fillStyle = '#eef6ff';
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 24 : 9;
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 横额提瓦特/枫丹风鎏金星穹花体标题（零汉字/拉丁字）
  const hasFS = Boolean(H && typeof H.drawFantasyScript === 'function');
  const hasFGB = Boolean(H && typeof H.drawFantasyGlyphBlock === 'function');
  if (hasFS) {
    H.drawFantasyScript(ctx, cx, 124, w - 88, {
      size: 17, color: '#fef3c7', accentColor: '#e5c16b', align: 'center', seed: 1120, density: 0.76, withFlourish: true, glowColor: 'rgba(253, 230, 138, 0.4)',
    });
  }

  // 左右两张精致提瓦特风羊皮纸告示单（顶部蓝金饰带 + 异世界花体公文 + 首字星徽与火漆蜡封）
  function drawParchmentCard(x, y, cw, ch, accentColor, seedOffset) {
    ctx.fillStyle = '#f8f2e4';
    ctx.fillRect(x, y, cw, ch);
    ctx.strokeStyle = '#cfa968';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, cw, ch);
    ctx.fillStyle = accentColor;
    ctx.fillRect(x + 8, y + 8, cw - 16, 24);
    if (hasFS) {
      H.drawFantasyScript(ctx, x + cw * 0.5, y + 20, cw - 36, {
        size: 12, color: '#f8fbff', accentColor: '#e5c16b', align: 'center', seed: 1130 + seedOffset, density: 0.74, withFlourish: true,
      });
    }
  }

  // 左卡：皇家蓝首字星徽 + 提瓦特花体分院公文
  drawParchmentCard(28, 146, 220, 206, '#1658eb', 1);
  if (hasFGB) {
    H.drawFantasyGlyphBlock(ctx, 40, 182, 196, 158, {
      size: 11.5,
      lineHeight: 20,
      lines: 6,
      color: '#253555',
      titleColor: '#14317d',
      accentColor: '#3b82f6',
      seed: 1141,
      withHeader: false,
      withDivider: false,
      withInitialCrest: true,
      crestBg: '#1658eb',
      withWaxSeal: false,
    });
  }

  // 右卡：提瓦特花体迎新须知 + 右下角皇家蓝鎏金火漆蜡封
  drawParchmentCard(264, 146, 220, 206, '#1d4ed8', 2);
  if (hasFGB) {
    H.drawFantasyGlyphBlock(ctx, 276, 182, 196, 158, {
      size: 11.5,
      lineHeight: 21,
      lines: 6,
      color: '#2e3f5e',
      titleColor: '#1d4ed8',
      accentColor: '#e5c16b',
      seed: 1142,
      withHeader: false,
      withDivider: false,
      withInitialCrest: false,
      withWaxSeal: true,
      sealColor: '#1658eb',
    });
  }

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 程序化绘制：《水系咏唱入门》精装蓝金封面贴图（提瓦特/枫丹风烫金水纹与异世界花体书铭，零汉字/拉丁字）
 */
function createWaterPrimerCoverTexture(THREE, tracker, H) {
  const w = 256;
  const h = 320;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 皇家蓝烫金皮革封面
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1d4ed8');
  g.addColorStop(0.55, '#153a9e');
  g.addColorStop(1, '#0d2366');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 双层香槟金烫金线框
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(254, 240, 199, 0.72)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // 中央水纹与冰晶法阵徽记
  const cx = w * 0.5;
  const cy = 128;
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 37, 0, Math.PI * 2);
  ctx.stroke();

  // 水滴冰晶核心
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 28);
  ctx.quadraticCurveTo(cx + 22, cy + 4, cx, cy + 26);
  ctx.quadraticCurveTo(cx - 22, cy + 4, cx, cy - 28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#eef6ff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 下方烫金提瓦特花体书名与星芒副铭（零汉字/拉丁字）
  if (H && typeof H.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 218, w - 68, {
      size: 19, color: '#fef3c7', accentColor: '#e5c16b', align: 'center', seed: 1181, density: 0.76, withFlourish: true,
    });
    H.drawFantasyScript(ctx, cx, 250, w - 88, {
      size: 11, color: '#bae6fd', accentColor: '#e5c16b', align: 'center', seed: 1182, density: 0.74,
    });
    H.drawFantasyScript(ctx, cx, 274, w - 104, {
      size: 10, color: '#e5c16b', accentColor: '#fef3c7', align: 'center', seed: 1183, density: 0.68, withFlourish: true,
    });
  }

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 构建单座：阿斯拉银蓝魔晶灯柱（H.createCarvedLanternPost + 顶悬冰青水晶 + 接触阴影）
 */
function buildSilverBlueCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 3.5, idx = 0 } = {}) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.52,
    d: 1.52,
    opacity: 0.44,
    y: 0.008,
    shape: 'oval',
  });
  root.add(shadow);

  // 八角雪瓷石础与鎏金腰环
  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.46, 0.24, 8)), mats.porcelain);
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const plinthBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.40, 0.07, 8)), mats.royalBlue);
  plinthBand.position.y = 0.16;
  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.022, 8, 8)), mats.gold);
  plinthGold.rotation.x = Math.PI * 0.5;
  plinthGold.rotation.z = Math.PI / 8;
  plinthGold.position.y = 0.24;
  // 底座边缘薄雪点缀
  const baseSnow = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18, 8, 6)), mats.snow);
  baseSnow.scale.set(1.4, 0.34, 1.1);
  baseSnow.position.set(0.24, 0.05, 0.18);
  root.add(plinth, plinthBand, plinthGold, baseSnow);

  // 银蓝雕花锻铁灯柱主体（复用 H.createCarvedLanternPost）
  const lantern = H.createCarvedLanternPost(tracker, {
    height,
    style: 'standing',
    color: 0x7dd3fc,
    ironColor: 0x2c4775,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  lantern.position.y = 0.24;
  root.add(lantern);

  // 顶部悬浮冰青水晶微光 + 星穹金环 + 柔光 Halo（夜/晨自动呼吸）
  const crystalAnchorY = 0.24 + height + 1.12;
  const crystalRig = new THREE.Group();
  crystalRig.position.y = crystalAnchorY;

  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbfe9ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.95,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const coreCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.145, 0)), crystalMat);
  coreCrystal.scale.set(0.84, 1.48, 0.84);
  crystalRig.add(coreCrystal);

  const orbitRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.014, 8, 24)), mats.gold);
  orbitRing.rotation.x = Math.PI * 0.36;
  crystalRig.add(orbitRing);

  // 2 枚微小伴生冰晶碎钻
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  const shards = [];
  for (let s = 0; s < 2; s++) {
    const sh = new THREE.Mesh(shardGeo, crystalMat);
    crystalRig.add(sh);
    shards.push({ mesh: sh, phase: s * Math.PI + idx * 0.9 });
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.55, 1.55, 1);
  crystalRig.add(halo);

  // R7：灯柱顶冠环绕冰晶微粒（ShaderMaterial 驱动，零每帧 JS 对象分配）
  const moteCount = 12;
  const mPos = new Float32Array(moteCount * 3);
  const mPhase = new Float32Array(moteCount);
  const mRadius = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const a = (i / moteCount) * Math.PI * 2;
    const rad = 0.28 + (i % 3) * 0.08;
    mPos[i * 3] = Math.cos(a) * rad;
    mPos[i * 3 + 1] = ((i % 4) - 1.5) * 0.14;
    mPos[i * 3 + 2] = Math.sin(a) * rad;
    mPhase[i] = a + idx * 1.1;
    mRadius[i] = rad;
  }
  const moteGeo = tracker.geo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  moteGeo.setAttribute('aPhase', new THREE.BufferAttribute(mPhase, 1));
  moteGeo.setAttribute('aRad', new THREE.BufferAttribute(mRadius, 1));
  const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const moteMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.55 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aRad;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vTwinkle;
      void main() {
        float ang = aPhase + uTime * 1.15;
        vec3 p = vec3(
          cos(ang) * aRad,
          position.y + sin(uTime * 1.7 + aPhase * 2.0) * 0.09,
          sin(ang) * aRad
        );
        vTwinkle = 0.45 + 0.55 * sin(uTime * 3.1 + aPhase * 3.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(12.0 * uPixelRatio * (8.0 / max(1.0, -mv.z)), 2.0, 16.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float glow = pow(1.0 - d, 2.2);
        gl_FragColor = vec4(0.76, 0.93, 1.0, glow * vTwinkle * uOpacity);
      }
    `,
  }));
  const motePoints = new THREE.Points(moteGeo, moteMat);
  crystalRig.add(motePoints);

  root.add(crystalRig);

  return {
    group: root,
    update(elapsed, env) {
      lantern.update(elapsed, env);

      const isDawn = env && env.timeOfDay === 'dawn' ? 1.0 : 0.0;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;
      const fogF = (env && env.fogDensity) || 0;
      const flash = (env && env.lightningFlash) || 0;

      // 夜/晨自动呼吸加强，正午维持澄澈冰晶光泽
      const autoActive = Math.min(1.25, Math.max(nightF * 1.15, isDawn * 0.92, duskF * 0.72) + fogF * 0.35);
      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.15 + idx * 1.45);
      const fineShimmer = 0.94 + 0.06 * Math.sin(elapsed * 6.4 + idx * 2.3);

      crystalRig.position.y = crystalAnchorY + Math.sin(elapsed * 2.25 + idx * 1.2) * 0.065;
      coreCrystal.rotation.y = elapsed * (0.95 + autoActive * 0.55) + idx;
      orbitRing.rotation.z = -elapsed * 0.85 + idx;
      orbitRing.rotation.y = elapsed * 0.65;

      for (let i = 0; i < shards.length; i++) {
        const sh = shards[i];
        const a = elapsed * 1.85 + sh.phase;
        sh.mesh.position.set(Math.cos(a) * 0.25, Math.sin(a * 1.6) * 0.07, Math.sin(a) * 0.25);
        sh.mesh.rotation.y = elapsed * 2.8;
      }

      const glowLevel = (0.42 + breath * 0.24) + autoActive * (0.95 + breath * 0.85);
      crystalMat.emissiveIntensity = glowLevel * 1.35 * fineShimmer + flash * 1.6;
      haloMat.opacity = Math.min(0.92, (0.24 + autoActive * 0.44) * (0.72 + breath * 0.38) * fineShimmer);
      const hScale = 1.28 + autoActive * 0.52 + breath * (0.14 + autoActive * 0.24);
      halo.scale.set(hScale, hScale, 1);
      moteMat.uniforms.uTime.value = elapsed;
      moteMat.uniforms.uOpacity.value = Math.min(0.92, (0.34 + autoActive * 0.46) * fineShimmer);
    },
  };
}

/**
 * 构建东侧：入学迎新告示亭与木框公告画板（H.createOrnateFramePainting + 接触阴影）
 */
function buildWelcomePavilion(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.92,
    d: 1.56,
    opacity: 0.44,
    y: 0.008,
    shape: 'rect',
  });
  root.add(shadow);

  // 阶梯雪瓷石台底座
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.14, 1.06)), mats.porcelainStone);
  plinthA.position.y = 0.07;
  plinthA.receiveShadow = true;
  const plinthB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.16, 0.10, 0.88)), mats.porcelain);
  plinthB.position.y = 0.19;
  plinthB.receiveShadow = true;
  const plinthTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.22, 0.035, 0.92)), mats.royalBlue);
  plinthTrim.position.y = 0.145;
  root.add(plinthA, plinthB, plinthTrim);

  // 两侧八棱倒角胡桃木精雕立柱、石柱袜与锻铁 S 卷草角撑托架（直抵屋顶承重横梁，杜绝方块柱与浮空！）
  [-0.98, 0.98].forEach((px) => {
    const sock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.34, 0.26)), mats.porcelain);
    sock.position.set(px, 0.40, 0);
    const sockGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.036, 0.28)), mats.gold);
    sockGold.position.set(px, 0.58, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.090, 2.40, 8)), mats.walnut);
    post.position.set(px, 1.76, 0);
    post.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.09, 0.24)), mats.gold);
    cap.position.set(px, 2.86, 0);
    // 锻铁卷草角撑托架 + 香槟金圆花
    const dirIn = px < 0 ? 1 : -1;
    const scCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px + dirIn * 0.04, 2.50, 0),
      new THREE.Vector3(px + dirIn * 0.16, 2.68, 0),
      new THREE.Vector3(px + dirIn * 0.30, 2.82, 0),
    ]);
    const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scCurve, 10, 0.017, 6, false)), mats.iron);
    const braceRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.011, 6, 14)), mats.gold);
    braceRing.position.set(px + dirIn * 0.16, 2.70, 0);
    root.add(sock, sockGold, post, cap, brace, braceRing);
  });

  // 厚实胡桃木公告背板与上下横枋
  const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 1.44, 0.11)), mats.walnut);
  backBoard.position.set(0, 1.72, 0);
  backBoard.castShadow = true;
  const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.18, 0.11, 0.20)), mats.walnut);
  topRail.position.set(0, 2.84, 0);
  const lowRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.98, 0.09, 0.18)), mats.walnut);
  lowRail.position.set(0, 0.96, 0);
  root.add(backBoard, topRail, lowRail);

  // 核心资产：H.createOrnateFramePainting 展示学院星穹纹章与新生分院公告
  const ornateBoard = H.createOrnateFramePainting(tracker, {
    width: 1.78,
    height: 1.32,
    frameWidth: 0.10,
    subject: 'starry',
    seed: 12,
    frameColor: 0xe5c16b,
    withLightBar: true,
    withPointLight: false,
  });
  ornateBoard.position.set(0, 1.72, 0.064);

  // 在巴洛克鎏金框与丝绒内衬之中嵌入纯无字星穹羊皮卷告示画板（移除顶部文字小匾）
  const sortingTex = createSortingBoardTexture(THREE, tracker, H);
  let boardFaceMat = null;
  if (sortingTex) {
    boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: sortingTex,
      emissiveMap: sortingTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.12,
      roughness: 0.48,
      metalness: 0.05,
    }));
    const boardFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.48, 1.11)), boardFaceMat);
    boardFace.name = 'academy_gate_welcome_board';
    boardFace.position.z = 0.036;
    ornateBoard.add(boardFace);
  }
  root.add(ornateBoard);

  // 双坡皇家蓝瓦小亭屋顶 + 香槟金脊饰 + 严密坐实柱顶的横梁/山墙封板/承脊柱（零浮空！）
  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, 2.88, 0);
  const slopeGeo = tracker.geo(new THREE.BoxGeometry(2.58, 0.10, 0.88));
  const roofFront = new THREE.Mesh(slopeGeo, mats.slateRoof);
  roofFront.position.set(0, 0.14, 0.34);
  roofFront.rotation.x = 0.44;
  roofFront.castShadow = true;
  const roofBack = new THREE.Mesh(slopeGeo, mats.slateRoof);
  roofBack.position.set(0, 0.14, -0.34);
  roofBack.rotation.x = -0.44;
  const ridge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.64, 0.10, 0.13)), mats.gold);
  ridge.position.set(0, 0.35, 0);
  const crestFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.34, 12)), mats.gold);
  crestFinial.position.set(0, 0.54, 0);
  const eaveTrimF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.06, 0.08)), mats.walnut);
  eaveTrimF.position.set(0, -0.04, 0.72);
  const eaveGoldF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.62, 0.026, 0.045)), mats.gold);
  eaveGoldF.position.set(0, -0.07, 0.75);
  const eaveTrimB = eaveTrimF.clone();
  eaveTrimB.position.z = -0.72;
  const eaveGoldB = eaveGoldF.clone();
  eaveGoldB.position.z = -0.75;
  // 哥特挑檐齿饰与屋脊两端金莲尖饰
  const pDentilGeo = tracker.geo(new THREE.BoxGeometry(0.056, 0.056, 0.07));
  for (let d = -5; d <= 5; d++) {
    const dt = new THREE.Mesh(pDentilGeo, mats.porcelain);
    dt.position.set(d * 0.22, -0.09, 0.68);
    roofGroup.add(dt);
  }
  [-1.24, 1.24].forEach((fx) => {
    const endFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.24, 8)), mats.gold);
    endFinial.position.set(fx, 0.48, 0);
    roofGroup.add(endFinial);
  });
  // 压实柱顶 cap (y=2.86) 与 topRail (y=2.84) 的承重主横梁 + 两侧三角胡桃木山墙板 + 承脊柱 + 前后横挑梁
  const roofTieBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 0.11, 0.22)), mats.walnut);
  roofTieBeam.position.set(0, 0.01, 0);
  const pavGableShape = new THREE.Shape();
  pavGableShape.moveTo(-0.72, -0.03);
  pavGableShape.lineTo(0, 0.33);
  pavGableShape.lineTo(0.72, -0.03);
  pavGableShape.closePath();
  const pavGableGeo = tracker.geo(new THREE.ExtrudeGeometry(pavGableShape, { depth: 0.12, bevelEnabled: false }));
  pavGableGeo.translate(0, 0, -0.06);
  const kingPostGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.34, 0.14));
  const crossBeamGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.08, 1.44));
  [-0.98, 0.98].forEach((gx) => {
    const gable = new THREE.Mesh(pavGableGeo, mats.walnut);
    gable.rotation.y = Math.PI * 0.5;
    gable.position.set(gx, 0, 0);
    const kingPost = new THREE.Mesh(kingPostGeo, mats.walnut);
    kingPost.position.set(gx, 0.17, 0);
    const crossBeam = new THREE.Mesh(crossBeamGeo, mats.walnut);
    crossBeam.position.set(gx, -0.01, 0);
    roofGroup.add(gable, kingPost, crossBeam);
  });
  roofGroup.add(roofFront, roofBack, ridge, crestFinial, eaveTrimF, eaveGoldF, eaveTrimB, eaveGoldB, roofTieBeam);
  root.add(roofGroup);

  // 前侧迎新导览搁架（放一叠入学折页与黄铜小镇纸）
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.07, 0.28)), mats.walnut);
  ledge.position.set(0, 0.92, 0.19);
  const paperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.84 }));
  for (let i = 0; i < 4; i++) {
    const leaflet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.012, 0.17)), paperMat);
    leaflet.position.set(-0.46 + i * 0.008, 0.962 + i * 0.012, 0.21);
    leaflet.rotation.y = (i - 1.5) * 0.06;
    root.add(leaflet);
  }
  const paperWeight = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 8)), mats.gold);
  paperWeight.scale.set(1.0, 0.72, 1.0);
  paperWeight.position.set(-0.44, 1.025, 0.21);
  // 搁架右侧小枚冰蓝晶石迎新镇座
  const welcomeGemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.65,
    roughness: 0.12,
    clearcoat: 1.0,
  }));
  const welcomeGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.065, 0)), welcomeGemMat);
  welcomeGem.scale.set(0.85, 1.35, 0.85);
  welcomeGem.position.set(0.54, 1.02, 0.21);
  root.add(ledge, paperWeight, welcomeGem);

  // 交互高亮瞬息光晕
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const crestHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crestHalo = new THREE.Sprite(crestHaloMat);
  crestHalo.position.set(0, 2.02, 0.24);
  crestHalo.scale.set(1.65, 1.25, 1);
  root.add(crestHalo);

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      ornateBoard.update(elapsed, env);
      inspectPulse = Math.max(0, inspectPulse - dt * 0.85);
      const nightBoost = ((env && env.nightFactor) || 0) * 0.32 + ((env && env.duskFactor) || 0) * 0.22;
      const isDawn = env && env.timeOfDay === 'dawn' ? 0.22 : 0;
      if (boardFaceMat) {
        boardFaceMat.emissiveIntensity = 0.12 + nightBoost + isDawn + inspectPulse * 0.52;
      }
      welcomeGem.rotation.y = elapsed * (1.1 + inspectPulse * 3.2);
      welcomeGemMat.emissiveIntensity = 0.55 + nightBoost * 1.1 + inspectPulse * 1.4;
      crestHaloMat.opacity = Math.min(0.75, 0.14 + nightBoost * 0.24 + inspectPulse * 0.45);
    },
  };
}

/**
 * 构建前景欧式雕花铸铁弯弧扶手 + 带倒角雪瓷大理石/雪松木座面 + 镂空校徽靠背长椅（彻底删除座面扁白大饼雪！）
 */
function buildPorcelainStoneBench(THREE, tracker, H, mats) {
  const g = new THREE.Group();
  const ironMat = mats.iron || tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.44,
    metalness: 0.52,
  }));

  // 柔和椭圆形贴地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.08,
    d: 1.12,
    opacity: 0.42,
    y: 0.018,
    shape: 'oval',
  });
  g.add(shadow);

  // 1. 按 1.65m 主角人体工学重校座高（座面顶 0.476m）：带倒角雪瓷大理石外框 + 精刨胡桃木条座面
  const seatW = 1.54;
  const seatD = 0.56;
  const marbleFrameProfile = new THREE.Shape();
  marbleFrameProfile.moveTo(-seatD * 0.5, 0);
  marbleFrameProfile.lineTo(seatD * 0.5, 0);
  marbleFrameProfile.lineTo(seatD * 0.5, 0.044);
  marbleFrameProfile.lineTo(seatD * 0.44, 0.076);
  marbleFrameProfile.lineTo(-seatD * 0.44, 0.076);
  marbleFrameProfile.lineTo(-seatD * 0.5, 0.044);
  marbleFrameProfile.closePath();
  const marbleSeatGeo = tracker.geo(new THREE.ExtrudeGeometry(marbleFrameProfile, {
    depth: seatW,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.013,
    bevelSegments: 2,
  }));
  marbleSeatGeo.translate(0, 0, -seatW * 0.5);
  marbleSeatGeo.rotateY(Math.PI * 0.5);
  const marbleSeat = new THREE.Mesh(marbleSeatGeo, mats.porcelain);
  marbleSeat.position.y = 0.368;
  marbleSeat.castShadow = true;
  marbleSeat.receiveShadow = true;
  g.add(marbleSeat);

  // 嵌于倒角石框顶部并高出石框顶面(0.457)的 4 条精刨胡桃木条座面（slat y=0.464，座面顶 0.476m！）
  for (let s = 0; s < 4; s++) {
    const sz = -0.174 + s * 0.116;
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(seatW - 0.12, 0.024, 0.094)), mats.walnut);
    slat.name = 'bench_walnut_slat_' + s;
    slat.position.set(0, 0.464, sz);
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);
  }
  const seatGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(seatW + 0.02, 0.018, seatD + 0.01)), mats.gold);
  seatGoldTrim.position.y = 0.390;
  g.add(seatGoldTrim);

  // 2. 两侧欧式雕花铸铁弯弧扶手、厚实卷草桌腿与香槟金狮爪底环
  [-0.63, 0.63].forEach((lx) => {
    const footPadF = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.076, 0.05, 12)), mats.porcelainStone);
    footPadF.position.set(lx, 0.025, -0.23);
    const footRingF = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.012, 6, 12)), mats.gold);
    footRingF.rotation.x = Math.PI * 0.5;
    footRingF.position.set(lx, 0.052, -0.23);
    const footPadB = footPadF.clone();
    footPadB.position.z = 0.24;
    const footRingB = footRingF.clone();
    footRingB.position.z = 0.24;
    g.add(footPadF, footRingF, footPadB, footRingB);

    // 前后 S 形弯弧铸铁腿（加粗至 0.026 消除 1080p 下细黑铁丝观感）
    const legF = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.04, -0.23),
      new THREE.Vector3(lx, 0.18, -0.19),
      new THREE.Vector3(lx, 0.38, -0.21),
      new THREE.Vector3(lx, 0.60, -0.21),
    ]);
    const legB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.04, 0.24),
      new THREE.Vector3(lx, 0.19, 0.20),
      new THREE.Vector3(lx, 0.40, 0.23),
      new THREE.Vector3(lx, 0.86, 0.29),
    ]);
    // 优雅卷涡弯弧扶手
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.63, 0.25),
      new THREE.Vector3(lx, 0.61, 0.02),
      new THREE.Vector3(lx, 0.60, -0.21),
      new THREE.Vector3(lx, 0.54, -0.27),
      new THREE.Vector3(lx, 0.48, -0.21),
      new THREE.Vector3(lx, 0.51, -0.15),
    ]);
    // 侧框内部 C 形卷草铁艺
    const sideScroll = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.14, -0.17),
      new THREE.Vector3(lx, 0.25, 0.02),
      new THREE.Vector3(lx, 0.14, 0.17),
    ]);
    const armScroll = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.44, -0.14),
      new THREE.Vector3(lx, 0.53, -0.02),
      new THREE.Vector3(lx, 0.48, 0.14),
    ]);
    g.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legF, 14, 0.026, 8, false)), ironMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legB, 16, 0.026, 8, false)), ironMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 18, 0.024, 8, false)), ironMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sideScroll, 12, 0.016, 6, false)), ironMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armScroll, 12, 0.015, 6, false)), mats.gold)
    );
  });

  // 3. 优雅通透镂空阿斯拉校徽靠背（按 1.65m 比例调校至 0.86–1.00m）
  const backTopCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.65, 0.86, 0.29),
    new THREE.Vector3(0, 1.00, 0.31),
    new THREE.Vector3(0.65, 0.86, 0.29)
  );
  const backLowBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.032, 0.032)), ironMat);
  backLowBar.position.set(0, 0.54, 0.25);
  g.add(
    new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(backTopCurve, 22, 0.024, 8, false)), ironMat),
    backLowBar
  );

  // 靠背中央镂空香槟金阿斯拉星徽环 + 左右对称 S 卷草花饰
  const crestOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.15, 0.016, 8, 22)), mats.gold);
  crestOuter.position.set(0, 0.74, 0.28);
  const crestInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.011, 6, 18)), ironMat);
  crestInner.position.set(0, 0.74, 0.28);
  const crestCrossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, 0.22, 0.014)), mats.gold);
  crestCrossV.position.set(0, 0.74, 0.28);
  const crestCrossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.018, 0.014)), mats.gold);
  crestCrossH.position.set(0, 0.74, 0.28);
  g.add(crestOuter, crestInner, crestCrossV, crestCrossH);

  [-1, 1].forEach((side) => {
    const bScroll = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.17, 0.74, 0.28),
      new THREE.Vector3(side * 0.35, 0.84, 0.285),
      new THREE.Vector3(side * 0.53, 0.72, 0.28),
      new THREE.Vector3(side * 0.41, 0.58, 0.265),
      new THREE.Vector3(side * 0.23, 0.64, 0.27),
    ]);
    g.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bScroll, 16, 0.015, 6, false)), ironMat));
  });

  // 底部加固横铁杆
  const underTie = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.017, 1.26, 6)), ironMat);
  underTie.rotation.z = Math.PI * 0.5;
  underTie.position.set(0, 0.20, 0);
  g.add(underTie);

  return g;
}

/**
 * 构建石凳上遗忘的精装《水系咏唱入门》（带冰蓝丝带书签与交互微光浮动）
 */
function buildForgottenWaterPrimer(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 坐面微弱接触阴影
  const seatShadow = H.createContactShadowDecal(tracker, {
    w: 0.44,
    d: 0.52,
    opacity: 0.28,
    y: 0.004,
    shape: 'rect',
  });
  root.add(seatShadow);

  const bookRig = new THREE.Group();
  const bw = 0.26;
  const bd = 0.34;
  const bh = 0.056;

  const coverTex = createWaterPrimerCoverTexture(THREE, tracker, H);
  const topCoverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    ...(coverTex ? { map: coverTex } : { color: 0x1658eb }),
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.08,
    roughness: 0.42,
    metalness: 0.14,
  }));
  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1641a6,
    roughness: 0.52,
    metalness: 0.12,
  }));
  const pageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7efe0,
    roughness: 0.84,
  }));

  // 上下封板、书页块、圆润书脊与四条鎏金脊线
  const botBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.009, bd)), leatherMat);
  botBoard.position.y = 0.005;
  const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw - 0.016, bh - 0.018, bd - 0.02)), pageMat);
  pages.position.set(0.004, bh * 0.5, 0);
  const topBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.010, bd)), leatherMat);
  topBoard.position.y = bh - 0.005;

  const coverFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bw * 0.96, bd * 0.96)), topCoverMat);
  coverFace.rotation.x = -Math.PI * 0.5;
  coverFace.position.y = bh + 0.0015;

  const spineGeo = tracker.geo(new THREE.CylinderGeometry(bh * 0.5, bh * 0.5, bd, 10, 1, false, 0, Math.PI));
  spineGeo.rotateX(Math.PI * 0.5);
  spineGeo.rotateZ(Math.PI * 0.5);
  const spine = new THREE.Mesh(spineGeo, leatherMat);
  spine.position.set(-bw * 0.5, bh * 0.5, 0);

  for (let b = 0; b < 4; b++) {
    const bz = -bd * 0.34 + (b / 3) * (bd * 0.68);
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(bh * 0.51, 0.0035, 6, 12, Math.PI)), mats.gold);
    band.rotation.z = Math.PI * 0.5;
    band.position.set(-bw * 0.5, bh * 0.5, bz);
    bookRig.add(band);
  }

  // 垂出书页外的冰蓝丝带书签
  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.25,
    roughness: 0.48,
  }));
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, bh * 0.56, 0.04),
    new THREE.Vector3(0.04, bh * 0.52, bd * 0.52),
    new THREE.Vector3(0.05, 0.015, bd * 0.64),
    new THREE.Vector3(0.06, -0.055, bd * 0.72),
  ]);
  const ribbon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribbonCurve, 12, 0.0055, 6, false)), ribbonMat);
  bookRig.add(botBoard, pages, topBoard, coverFace, spine, ribbon);

  // 书本上方水系微光符印与星尘微光
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const glintMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const glint = new THREE.Sprite(glintMat);
  glint.position.set(0, 0.16, 0);
  glint.scale.set(0.55, 0.55, 1);
  bookRig.add(glint);

  root.add(bookRig);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.4;
    },
    update(dt, elapsed, env) {
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const liftRatio = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.4) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.22;

      bookRig.position.y = liftRatio * 0.16 + (liftRatio > 0.01 ? Math.sin(elapsed * 5.2) * 0.015 : 0);
      bookRig.rotation.z = Math.sin(elapsed * 3.4) * 0.06 * liftRatio;
      bookRig.rotation.x = -0.14 * liftRatio;

      topCoverMat.emissiveIntensity = 0.08 + nightBoost + liftRatio * 0.55;
      glintMat.opacity = 0.20 + 0.10 * Math.sin(elapsed * 2.8) + nightBoost * 0.4 + liftRatio * 0.58;
      const sc = 0.50 + liftRatio * 0.55 + 0.06 * Math.sin(elapsed * 3.2);
      glint.scale.set(sc, sc, 1);
    },
  };
}

/**
 * 构建石凳旁遗留的新生精装魔导教材书堆与皮带（H.createDetailedBookstack + 皮带搭扣 + 接触阴影）
 */
function buildStrappedBookstack(THREE, tracker, H, mats) {
  const root = new THREE.Group();

  // 必配接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.02,
    d: 0.84,
    opacity: 0.42,
    y: 0.016,
    shape: 'oval',
  });
  shadow.position.set(0.20, 0.016, 0.06);
  root.add(shadow);

  // 核心资产：H.createDetailedBookstack（精装教材书堆 + 摊开插图魔导手稿 + 铜书签，零左侧凸出避让西长椅腿）
  const bookstack = H.createDetailedBookstack(tracker, {
    count: 5,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.94,
    seed: 12,
    withShadow: false,
  });

  // 为主书堆精密捆扎深棕牛皮书带与黄铜搭扣（挂在 bookstack 本地坐标下随 scale 同步缩放）
  const strapGroup = new THREE.Group();
  const stackH = 0.34;
  const strapW = 0.36;
  const strapD = 0.45;
  const bandT = 0.016;
  const bandW = 0.036;

  // 沿 X 方向环绕皮带（左/右竖带 + 顶带）
  [-strapW * 0.5, strapW * 0.5].forEach((sx) => {
    const vStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bandT, stackH, bandW)), mats.leather);
    vStrap.position.set(sx, stackH * 0.5, 0);
    strapGroup.add(vStrap);
  });
  const topStrapX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(strapW + bandT, bandT, bandW)), mats.leather);
  topStrapX.position.set(0, stackH, 0);

  // 沿 Z 方向十字交叉皮带（前/后竖带 + 顶带）
  [-strapD * 0.5, strapD * 0.5].forEach((sz) => {
    const vStrapZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bandW, stackH, bandT)), mats.leather);
    vStrapZ.position.set(0, stackH * 0.5, sz);
    strapGroup.add(vStrapZ);
  });
  const topStrapZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bandW, bandT, strapD + bandT)), mats.leather);
  topStrapZ.position.set(0, stackH + 0.008, 0);

  // 黄铜搭扣与松散皮带尾端
  const buckleRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 0.014, 0.056)), mats.gold);
  buckleRim.position.set(0, stackH + 0.018, 0);
  const bucklePin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.018, 0.008)), mats.gold);
  bucklePin.position.set(0, stackH + 0.020, 0);

  // 皮带拱形手提环
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, stackH + 0.012, 0),
    new THREE.Vector3(-0.05, stackH + 0.095, 0.015),
    new THREE.Vector3(0.05, stackH + 0.095, -0.015),
    new THREE.Vector3(0.08, stackH + 0.012, 0),
  ]);
  const handleLoop = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 14, 0.010, 6, false)), mats.leather);

  // 垂落皮带尾巴
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, stackH + 0.012, 0.02),
    new THREE.Vector3(0.11, stackH + 0.016, 0.06),
    new THREE.Vector3(0.17, stackH - 0.02, 0.09),
  ]);
  const strapTail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurve, 10, 0.008, 6, false)), mats.leather);

  strapGroup.add(topStrapX, topStrapZ, buckleRim, bucklePin, handleLoop, strapTail);
  bookstack.add(strapGroup);
  root.add(bookstack);

  return {
    group: root,
    update(elapsed) {
      bookstack.update(elapsed);
    },
  };
}

/**
 * 共享微弯双翼针叶/寒霜花簇几何（全角度蓬松饱满，彻底替代橡胶球 DodecahedronGeometry！）
 */
function createCuppedTwinSprigGeo(THREE, tracker) {
  const buildVane = (rotY, rotX, sx, sy) => {
    const p = new THREE.PlaneGeometry(sx, sy, 2, 2);
    const pos = p.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, (0.24 - (x * x + y * y)) * 0.16);
    }
    if (rotX) p.rotateX(rotX);
    if (rotY) p.rotateY(rotY);
    p.computeVertexNormals();
    return p;
  };
  const a = buildVane(0, 0.08, 1.0, 1.0);
  const b = buildVane(1.04, 0.34, 0.94, 0.92);
  const posA = a.attributes.position.array;
  const posB = b.attributes.position.array;
  const normA = a.attributes.normal.array;
  const normB = b.attributes.normal.array;
  const uvA = a.attributes.uv.array;
  const uvB = b.attributes.uv.array;
  const idxA = a.index.array;
  const idxB = b.index.array;
  const vertA = posA.length / 3;

  const mergedPos = new Float32Array(posA.length + posB.length);
  mergedPos.set(posA, 0);
  mergedPos.set(posB, posA.length);
  const mergedNorm = new Float32Array(normA.length + normB.length);
  mergedNorm.set(normA, 0);
  mergedNorm.set(normB, normA.length);
  const mergedUv = new Float32Array(uvA.length + uvB.length);
  mergedUv.set(uvA, 0);
  mergedUv.set(uvB, uvA.length);
  const mergedIdx = new Uint16Array(idxA.length + idxB.length);
  mergedIdx.set(idxA, 0);
  for (let i = 0; i < idxB.length; i++) mergedIdx[idxA.length + i] = idxB[i] + vertA;

  a.dispose();
  b.dispose();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
  geo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
  return tracker.geo(geo);
}

/**
 * 构建石砌花坛中的高密度霜松针叶簇与冰蓝风铃草丛（零橡胶球堆叠、微缩深绿内芯 <=0.28×！）
 */
function buildStoneFlowerbed(THREE, tracker, H, mats, {
  width = 1.85,
  depth = 1.0,
  height = 0.44,
  seed = 1,
  worldTex = null,
} = {}) {
  const root = new THREE.Group();

  // 必配接地接触阴影（y = 0.018 确保清晰不埋地）
  const shadow = H.createContactShadowDecal(tracker, {
    w: width + 0.58,
    d: depth + 0.58,
    opacity: 0.42,
    y: 0.018,
    shape: 'rect',
  });
  root.add(shadow);

  // 石砌花坛基座、四壁与雪瓷倒角压顶
  const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.14, 0.10, depth + 0.14)), mats.porcelainStone);
  foot.position.y = 0.05;
  foot.receiveShadow = true;

  const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height - 0.10, depth)), mats.porcelain);
  body.position.y = 0.10 + (height - 0.10) * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;

  const blueBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.03, 0.08, depth + 0.03)), mats.royalBlue);
  blueBand.position.y = height * 0.56;

  const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.16, 0.09, depth + 0.16)), mats.porcelain);
  coping.position.y = height;
  coping.castShadow = true;
  coping.receiveShadow = true;

  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a322e,
    roughness: 0.94,
  }));
  const soil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.16, 0.05, depth - 0.16)), soilMat);
  soil.position.y = height + 0.015;
  root.add(foot, body, blueBand, coping, soil);

  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, height + 0.02, 0.16)), mats.porcelainStone);
    pil.position.set(sx * (width * 0.5 - 0.02), height * 0.5, sz * (depth * 0.5 - 0.02));
    const stud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 8, 6)), mats.gold);
    stud.position.set(sx * (width * 0.5 + 0.04), height * 0.56, sz * (depth * 0.5 + 0.04));
    root.add(pil, stud);
  });

  const bedY = height + 0.03;

  // 1. 高密度多层霜松针叶 + 寒霜花簇小灌木（彻底消灭橡胶球堆砌，微缩隐藏深绿内芯 <=0.28×！）
  const pineTrunkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c4c42, roughness: 0.90 }));
  const pineSprigTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('snowPine')
    : null;
  const frostBloomTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('frostBloom')
    : null;
  const sprigGeo = mats._twinSprigGeo || createCuppedTwinSprigGeo(THREE, tracker);
  const pineDeepCardMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0x2b554e }),
    color: 0x98bbb0,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.84,
  }));
  const pineMidCardMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0x467970 }),
    color: 0xd0e8e0,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.80,
  }));
  const pineFrostCardMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0xc2d8ec }),
    color: 0xf0f8ff,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.76,
  }));
  const frostAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(frostBloomTex ? { map: frostBloomTex } : { color: 0xbfe2fc }),
    color: 0xe6f4ff,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.76,
  }));

  const shrubGroup = new THREE.Group();
  shrubGroup.position.set(-width * 0.22, bedY, -depth * 0.04);
  const pineTrunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.056, 0.30, 7)), pineTrunkMat);
  pineTrunk.position.y = 0.15;
  shrubGroup.add(pineTrunk);

  const sW = Math.min(0.92, width * 0.50);
  const sH = 0.78;
  const sD = Math.min(0.72, depth * 0.72);
  let rState = (seed * 733 + 17) >>> 0;
  const rnd = () => { rState = (rState * 1664525 + 1013904223) >>> 0; return rState / 4294967296; };

  // 微缩隐藏深松绿核心（<= 0.26×，藏于针叶丛底绝不露球形！）
  const coreMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d3f35, roughness: 0.94 }));
  const core = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1, 8, 6)), coreMat);
  core.position.set(0, sH * 0.30, 0);
  core.scale.set(sW * 0.24, sH * 0.22, sD * 0.24);
  shrubGroup.add(core);

  const shrubTiers = [
    { n: 8, yf: 0.28, rf: 0.38, sc: 0.54, pitch: 0.34, mat: pineDeepCardMat },
    { n: 7, yf: 0.54, rf: 0.26, sc: 0.48, pitch: 0.22, mat: pineMidCardMat },
    { n: 5, yf: 0.76, rf: 0.12, sc: 0.38, pitch: 0.10, mat: pineFrostCardMat },
  ];
  const baseSpan = Math.max(sW, sD);
  for (const tCfg of shrubTiers) {
    for (let k = 0; k < tCfg.n; k++) {
      const a = (k / tCfg.n) * Math.PI * 2 + seed * 0.7 + tCfg.yf * 3.1 + (rnd() - 0.5) * 0.35;
      const r = tCfg.rf * (0.58 + rnd() * 0.52);
      const sprig = new THREE.Mesh(sprigGeo, tCfg.mat);
      sprig.position.set(
        Math.cos(a) * sW * r,
        sH * (tCfg.yf + (rnd() - 0.5) * 0.08),
        Math.sin(a) * sD * r
      );
      const sc = baseSpan * tCfg.sc * (0.82 + rnd() * 0.30);
      sprig.scale.set(sc, sc * (0.76 + rnd() * 0.18), sc * 0.86);
      sprig.rotation.set(
        (rnd() - 0.5) * 0.38 + tCfg.pitch * Math.sin(a),
        a + (rnd() - 0.5) * 0.7,
        (rnd() - 0.5) * 0.34 - tCfg.pitch * Math.cos(a)
      );
      sprig.castShadow = true;
      shrubGroup.add(sprig);
    }
  }
  for (let f = 0; f < 3; f++) {
    const a = (f / 3) * Math.PI * 2 + seed * 0.45;
    const bloom = new THREE.Mesh(sprigGeo, frostAccentMat);
    bloom.position.set(Math.cos(a) * sW * 0.24, sH * (0.56 + f * 0.08), Math.sin(a) * sD * 0.24);
    const bSc = baseSpan * 0.34;
    bloom.scale.set(bSc, bSc * 0.85, bSc * 0.85);
    bloom.rotation.set((rnd() - 0.5) * 0.4, a + 0.5, (rnd() - 0.5) * 0.35);
    shrubGroup.add(bloom);
  }
  root.add(shrubGroup);

  // 2. 立体弯茎铃兰 / 冰蓝风铃草丛（3D 拱弯狭长带状绿叶 + 多花弯茎垂坠铃兰花冠，零交叉硬纸板！）
  const leafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x356c58, roughness: 0.76, side: THREE.DoubleSide }));
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2e6b56, roughness: 0.78 }));
  const bellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f4ff,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.22,
    roughness: 0.20,
    clearcoat: 0.75,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  }));
  const stamenMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));

  // 3D 拱弯铃兰宽长叶几何体
  const bladeGeo = tracker.geo(new THREE.PlaneGeometry(0.085, 0.38, 1, 6));
  {
    const bp = bladeGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const t = (bp.getY(i) + 0.19) / 0.38; // 0..1
      const wScale = Math.sin(Math.min(1, t * 0.92 + 0.08) * Math.PI);
      bp.setX(i, bp.getX(i) * (0.25 + wScale * 0.95));
      bp.setY(i, t * 0.34);
      bp.setZ(i, Math.pow(t, 1.8) * 0.16);
    }
    bladeGeo.computeVertexNormals();
  }

  const bellProfile = [
    new THREE.Vector2(0.004, 0.078),
    new THREE.Vector2(0.022, 0.066),
    new THREE.Vector2(0.036, 0.034),
    new THREE.Vector2(0.052, 0.008),
    new THREE.Vector2(0.058, 0.0),
  ];
  const bellGeo = tracker.geo(new THREE.LatheGeometry(bellProfile, 10));
  const stamenGeo = tracker.geo(new THREE.SphereGeometry(0.012, 6, 6));

  const leafCount = width > 1.6 ? 14 : 10;
  for (let l = 0; l < leafCount; l++) {
    const a = (l / leafCount) * Math.PI * 2 + seed * 0.5;
    const rad = 0.06 + (l % 3) * 0.08;
    const blade = new THREE.Mesh(bladeGeo, leafMat);
    blade.position.set(width * 0.18 + Math.cos(a) * rad * 1.4, bedY, Math.sin(a) * rad);
    blade.rotation.y = a;
    blade.rotation.x = 0.15 + (l % 3) * 0.12;
    blade.scale.setScalar(0.82 + (l % 4) * 0.14);
    root.add(blade);
  }

  const bellStems = [];
  const stemCount = width > 1.6 ? 8 : 6;
  for (let i = 0; i < stemCount; i++) {
    const t = stemCount === 1 ? 0 : (i / (stemCount - 1)) - 0.5;
    const stemGroup = new THREE.Group();
    const ox = width * 0.18 + t * (width * 0.42);
    const oz = ((i % 2 === 0 ? 1 : -1) * depth * 0.16);
    const stemH = 0.42 + (i % 3) * 0.10;
    const archDir = i % 2 === 0 ? 1 : -1;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(archDir * 0.05, stemH * 0.58, 0.03),
      new THREE.Vector3(archDir * 0.15, stemH, 0.07),
      new THREE.Vector3(archDir * 0.24, stemH - 0.07, 0.11),
    ]);
    const stemMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 12, 0.008, 6, false)), stemMat);
    stemGroup.add(stemMesh);

    // 每枝弯茎自然垂挂 3 朵晶莹珍珠/冰蓝铃兰花钟！
    [0.62, 0.80, 0.98].forEach((bt, bi) => {
      const pt = curve.getPoint(bt);
      const bell = new THREE.Mesh(bellGeo, bellMat);
      const bSc = 0.92 - bi * 0.12;
      bell.scale.setScalar(bSc);
      bell.position.set(pt.x, pt.y - 0.068 * bSc, pt.z);
      bell.rotation.z = -archDir * (0.14 + bi * 0.08);
      const stamen = new THREE.Mesh(stamenGeo, stamenMat);
      stamen.position.set(pt.x, pt.y - 0.068 * bSc, pt.z);
      stemGroup.add(bell, stamen);
    });

    stemGroup.position.set(ox, bedY, oz);
    root.add(stemGroup);
    bellStems.push({ group: stemGroup, phase: seed * 1.7 + i * 1.35 });
  }

  return {
    group: root,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.40 + (env && env.timeOfDay === 'dawn' ? 0.18 : 0);
      bellMat.emissiveIntensity = 0.18 + nightBoost + 0.08 * Math.sin(elapsed * 2.2 + seed);
      const amp = 0.035 + wind * 0.08;
      shrubGroup.rotation.z = Math.sin(elapsed * 1.5 + seed) * amp * 0.35;
      for (let i = 0; i < bellStems.length; i++) {
        const bs = bellStems[i];
        bs.group.rotation.z = Math.sin(elapsed * 2.1 + bs.phase) * amp;
        bs.group.rotation.x = Math.cos(elapsed * 1.65 + bs.phase) * amp * 0.6;
      }
    },
  };
}

/**
 * 程序化绘制冬日寒霜冰花瓣贴图（纯粹雪白/冰蓝微晶质感，彻底替代默认亮粉花瓣）
 */
function createWinterFrostPetalTexture(THREE, tracker) {
  const sz = 128;
  const cx = 64;
  const cy = 64;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  const grad = ctx.createRadialGradient(cx, cy - 8, 4, cx, cy, 48);
  grad.addColorStop(0.0, '#ffffff');
  grad.addColorStop(0.55, '#e0f2fe');
  grad.addColorStop(0.88, '#93c5fd');
  grad.addColorStop(1.0, '#60a5fa');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 40);
  ctx.bezierCurveTo(cx - 40, cy + 10, cx - 30, cy - 40, cx, cy - 30);
  ctx.bezierCurveTo(cx + 30, cy - 40, cx + 40, cy + 10, cx, cy + 40);
  ctx.closePath();
  ctx.fill();

  // 细腻霜晶脉络
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 32);
  ctx.lineTo(cx, cy - 22);
  ctx.moveTo(cx, cy + 8);
  ctx.lineTo(cx - 16, cy - 10);
  ctx.moveTo(cx, cy + 8);
  ctx.lineTo(cx + 16, cy - 10);
  ctx.stroke();

  return createCanvasTex(THREE, tracker, canvas);
}

/**
 * 1080p 纠偏：可逆隐藏基底 6 座火炬的硬 7 棱圆锥火焰（prevVisible 记录并在 dispose() 还原），
 * 原位替换为柔光 Fresnel 体积水滴火焰 + 双螺旋魔导流光丝带 + 上浮冰晶火星，完全联动报到碑波次点火！
 */
function replaceHardConeTorchFlames(THREE, tracker, built) {
  const hidden = [];
  const torchRefs = [];
  const root = new THREE.Group();
  root.name = 'academy_gate_sculpted_torch_flames';

  if (built && built.group && typeof built.group.traverse === 'function') {
    const seenFlameGroups = new Set();
    built.group.traverse((obj) => {
      if (
        !obj ||
        !obj.isMesh ||
        !obj.geometry ||
        obj.geometry.type !== 'ConeGeometry' ||
        !obj.material ||
        obj.material.type !== 'MeshBasicMaterial' ||
        obj.material.blending !== THREE.AdditiveBlending
      ) {
        return;
      }
      const flameGrp = obj.parent;
      const torchGrp = flameGrp && flameGrp.parent;
      if (
        !flameGrp ||
        !torchGrp ||
        Math.abs(flameGrp.position.y - 4.45) > 0.25 ||
        Math.abs(torchGrp.position.z - (-6.15)) > 0.45
      ) {
        return;
      }
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
      if (!seenFlameGroups.has(flameGrp)) {
        seenFlameGroups.add(flameGrp);
        torchRefs.push({
          flameGrp,
          x: torchGrp.position.x,
          y: flameGrp.position.y,
          z: torchGrp.position.z,
        });
      }
    });
  }

  // 共享精雕流线水滴焰体几何（零棱角圆锥）
  const outerProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.08),
    new THREE.Vector2(0.31, 0.26),
    new THREE.Vector2(0.25, 0.56),
    new THREE.Vector2(0.14, 0.88),
    new THREE.Vector2(0.04, 1.12),
    new THREE.Vector2(0.002, 1.24),
  ];
  const outerGeo = tracker.geo(new THREE.LatheGeometry(outerProfile, 20));
  const innerProfile = [
    new THREE.Vector2(0.002, 0.02),
    new THREE.Vector2(0.12, 0.09),
    new THREE.Vector2(0.16, 0.24),
    new THREE.Vector2(0.11, 0.48),
    new THREE.Vector2(0.03, 0.72),
    new THREE.Vector2(0.002, 0.82),
  ];
  const innerGeo = tracker.geo(new THREE.LatheGeometry(innerProfile, 16));

  // 双螺旋魔导流光焰带
  const helixPtsA = [];
  const helixPtsB = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const rad = (0.28 * (1 - t * 0.72)) * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.85 + 0.15);
    const ang = t * Math.PI * 2.6;
    const y = 0.06 + t * 1.06;
    helixPtsA.push(new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad));
    helixPtsB.push(new THREE.Vector3(Math.cos(ang + Math.PI) * rad, y, Math.sin(ang + Math.PI) * rad));
  }
  const helixGeoA = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPtsA), 20, 0.022, 6, false));
  const helixGeoB = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPtsB), 20, 0.018, 6, false));

  const flameUnits = [];
  for (let i = 0; i < torchRefs.length; i++) {
    const tr = torchRefs[i];
    const rig = new THREE.Group();
    rig.position.set(tr.x, tr.y, tr.z);

    const outerMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uLevel: { value: 0.35 },
        uPhase: { value: i * 1.37 },
        uWind: { value: 0.25 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uWind;
        varying vec2 vUv;
        varying vec3 vNormV;
        varying vec3 vView;
        void main() {
          vUv = uv;
          vec3 p = position;
          float tip = smoothstep(0.08, 1.15, p.y);
          p.x += (sin(uTime * 4.8 + p.y * 5.2 + uPhase) * 0.075 + uWind * 0.14) * tip;
          p.z += cos(uTime * 4.1 + p.y * 4.6 + uPhase) * 0.055 * tip;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = -mv.xyz;
          vNormV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uLevel;
        uniform float uPhase;
        varying vec2 vUv;
        varying vec3 vNormV;
        varying vec3 vView;
        void main() {
          vec3 V = normalize(vView);
          float fres = pow(abs(dot(normalize(vNormV), V)), 1.35);
          float h = clamp(vUv.y, 0.0, 1.0);
          float wave = 0.78 + 0.22 * sin(h * 14.0 - uTime * 7.2 + uPhase + vUv.x * 12.566);
          vec3 baseCol = mix(vec3(0.10, 0.40, 0.98), vec3(0.42, 0.84, 1.0), smoothstep(0.08, 0.62, h));
          baseCol = mix(baseCol, vec3(0.95, 0.99, 1.0), smoothstep(0.50, 0.92, h) * 0.76);
          float vFade = smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.56, h);
          float alpha = clamp(fres * vFade * wave * (0.44 + uLevel * 0.52), 0.0, 0.94);
          gl_FragColor = vec4(baseCol, alpha);
        }
      `,
    }));
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);

    const innerMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xe6f7ff,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);

    const ribbonMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const helixA = new THREE.Mesh(helixGeoA, ribbonMat);
    const helixB = new THREE.Mesh(helixGeoB, ribbonMat);

    rig.add(outerMesh, innerMesh, helixA, helixB);
    root.add(rig);
    flameUnits.push({ rig, refGrp: tr.flameGrp, outerMat, innerMat, ribbonMat, helixA, helixB, idx: i });
  }

  return {
    group: root,
    hidden,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.25 + ((env && env.duskFactor) || 0) * 0.15;
      for (let i = 0; i < flameUnits.length; i++) {
        const u = flameUnits[i];
        const sy = u.refGrp ? u.refGrp.scale.y : 0.45;
        const sx = u.refGrp ? u.refGrp.scale.x : 0.55;
        const level = Math.max(0.38, Math.min(1.45, (sy - 0.14) / 1.02 + nightBoost));
        const flameSx = Math.max(0.68, sx * 1.18);
        const flameSy = Math.max(0.62, sy * 1.32);
        u.rig.scale.set(flameSx, flameSy, flameSx);
        u.outerMat.uniforms.uTime.value = elapsed;
        u.outerMat.uniforms.uLevel.value = level;
        u.outerMat.uniforms.uWind.value = wind;
        u.innerMat.opacity = Math.min(0.96, 0.46 + level * 0.48);
        u.ribbonMat.opacity = Math.min(0.88, 0.30 + level * 0.46);
        u.helixA.rotation.y = elapsed * (2.4 + level * 1.1) + u.idx;
        u.helixB.rotation.y = -elapsed * (1.9 + level * 0.85) + u.idx * 1.5;
      }
    },
    restore() {
      for (let i = 0; i < hidden.length; i++) {
        try {
          if (hidden[i].obj) hidden[i].obj.visible = hidden[i].prevVisible;
        } catch (_) {}
      }
      hidden.length = 0;
    },
  };
}

/**
 * R6 + R8 核心器物：东侧雪瓷石凳旁「系蓝丝带的十二岁新生手提小皮箱与维斯特利亚入学徽章匣」
 * 呼应第二卷 12 岁希尔维亚离家初赴阿斯拉学院，带铰链启合匣盖与星光微粒回馈
 */
function buildFreshmanValiseAndBadgeCase(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  // 接地接触阴影（紧贴皮箱底面）
  const shadow = H.createContactShadowDecal(tracker, {
    w: 0.80,
    d: 0.62,
    opacity: 0.42,
    y: 0.016,
    shape: 'rect',
  });
  root.add(shadow);

  const navyLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b2d52,
    roughness: 0.58,
    metalness: 0.10,
  }));
  const silkRibbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.18,
    roughness: 0.38,
    metalness: 0.08,
  }));
  const tagMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7efe0,
    roughness: 0.82,
  }));

  // 1. 精雕圆角倒角复古旅途手提皮箱主体（ExtrudeGeometry 柔润圆角箱壳 + 压缝皮边 + 球面铜钉护角，告别硬棱方盒子！）
  const vw = 0.52;
  const vh = 0.36;
  const vd = 0.32;
  const valise = new THREE.Group();
  const vr = 0.042;
  const vHalfW = vw * 0.5 - 0.016;
  const vHalfH = vh * 0.5 - 0.016;
  const valiseShape = new THREE.Shape();
  valiseShape.moveTo(-vHalfW + vr, -vHalfH);
  valiseShape.lineTo(vHalfW - vr, -vHalfH);
  valiseShape.quadraticCurveTo(vHalfW, -vHalfH, vHalfW, -vHalfH + vr);
  valiseShape.lineTo(vHalfW, vHalfH - vr);
  valiseShape.quadraticCurveTo(vHalfW, vHalfH, vHalfW - vr, vHalfH);
  valiseShape.lineTo(-vHalfW + vr, vHalfH);
  valiseShape.quadraticCurveTo(-vHalfW, vHalfH, -vHalfW, vHalfH - vr);
  valiseShape.lineTo(-vHalfW, -vHalfH + vr);
  valiseShape.quadraticCurveTo(-vHalfW, -vHalfH, -vHalfW + vr, -vHalfH);
  const valiseBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(valiseShape, {
    depth: vd - 0.032,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 8,
  }));
  valiseBodyGeo.translate(0, 0, -(vd - 0.032) * 0.5);
  const body = new THREE.Mesh(valiseBodyGeo, navyLeatherMat);
  body.position.y = vh * 0.5 + 0.014;
  body.castShadow = true;
  body.receiveShadow = true;
  valise.add(body);

  // 箱身前后压线棕色滚边皮框与四颗落地黄铜圆脚钉
  const seamRimGeo = tracker.geo(new THREE.BoxGeometry(vw - 0.04, vh - 0.04, 0.014));
  [-1, 1].forEach((sz) => {
    const seamRim = new THREE.Mesh(seamRimGeo, mats.leather);
    seamRim.position.set(0, vh * 0.5 + 0.014, sz * (vd * 0.5 - 0.012));
    valise.add(seamRim);
  });
  const footStudGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.020, 0.016, 10));
  for (const fx of [-0.19, 0.19]) {
    for (const fz of [-0.11, 0.11]) {
      const fStud = new THREE.Mesh(footStudGeo, mats.gold);
      fStud.position.set(fx, 0.008, fz);
      valise.add(fStud);
    }
  }

  // 圆润包铜护角帽（球冠倒角替代粗糙小方丁）
  const cornerGeo = tracker.geo(new THREE.SphereGeometry(0.038, 10, 8));
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const c = new THREE.Mesh(cornerGeo, mats.gold);
        c.scale.set(1.15, 0.95, 0.95);
        c.position.set(sx * (vw * 0.5 - 0.024), vh * 0.5 + 0.014 + sy * (vh * 0.5 - 0.024), sz * (vd * 0.5 - 0.022));
        valise.add(c);
      }
    }
  }

  // 两条棕皮束箱皮带、黄铜日字扣与正中雕花锁舌
  for (const bx of [-0.15, 0.15]) {
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, vh + 0.014, vd + 0.014)), mats.leather);
    strap.position.set(bx, vh * 0.5 + 0.014, 0);
    const buckle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.006, 6, 12)), mats.gold);
    buckle.position.set(bx, vh * 0.54, vd * 0.5 + 0.009);
    valise.add(strap, buckle);
  }
  const claspPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.056, 0.014)), mats.gold);
  claspPlate.position.set(0, vh * 0.62, vd * 0.5 + 0.008);
  const claspStud = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 10)), mats.gold);
  claspStud.rotation.x = Math.PI * 0.5;
  claspStud.position.set(0, vh * 0.62, vd * 0.5 + 0.014);
  valise.add(claspPlate, claspStud);

  // 弧形手提皮柄 + 系在提柄一侧的皇家蓝丝带蝴蝶结与羊皮行李牌
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, vh + 0.014, 0),
    new THREE.Vector3(-0.065, vh + 0.092, 0),
    new THREE.Vector3(0.065, vh + 0.092, 0),
    new THREE.Vector3(0.09, vh + 0.014, 0),
  ]);
  valise.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 14, 0.012, 7, false)), mats.leather));

  const ribbonKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), silkRibbonMat);
  ribbonKnot.position.set(0.075, vh + 0.056, 0.022);
  const bowL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.009, 6, 12)), silkRibbonMat);
  bowL.position.set(0.048, vh + 0.062, 0.032);
  bowL.rotation.set(0.2, 0.45, 0.35);
  const bowR = bowL.clone();
  bowR.position.set(0.102, vh + 0.062, 0.032);
  bowR.rotation.set(0.2, -0.45, -0.35);
  const tailCurveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.072, vh + 0.045, 0.025),
    new THREE.Vector3(0.058, vh - 0.025, 0.085),
    new THREE.Vector3(0.046, vh - 0.088, 0.145),
  ]);
  const tailCurveB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.080, vh + 0.045, 0.025),
    new THREE.Vector3(0.108, vh - 0.020, 0.095),
    new THREE.Vector3(0.125, vh - 0.078, 0.155),
  ]);
  const ribTailA = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurveA, 10, 0.007, 6, false)), silkRibbonMat);
  const ribTailB = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tailCurveB, 10, 0.007, 6, false)), silkRibbonMat);
  const tagCard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.082, 0.006)), tagMat);
  tagCard.position.set(0.118, vh - 0.04, 0.168);
  tagCard.rotation.set(0.12, 0.24, -0.18);
  valise.add(ribbonKnot, bowL, bowR, ribTailA, ribTailB, tagCard);

  // 2. 置放于皮箱顶面的「阿斯拉入学徽章匣」（胡桃木镶金 + 可启合铰链匣盖 + 银蓝冰晶校徽）
  const caseGroup = new THREE.Group();
  caseGroup.position.set(-0.075, vh + 0.015, 0.01);
  caseGroup.rotation.y = 0.22;

  const caseBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.042, 0.15)), mats.walnut);
  caseBase.position.y = 0.021;
  const velvetMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x102556, roughness: 0.92 }));
  const velvetBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.165, 0.010, 0.125)), velvetMat);
  velvetBed.position.y = 0.042;
  const caseGoldRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.198, 0.010, 0.158)), mats.gold);
  caseGoldRim.position.y = 0.040;
  caseGroup.add(caseBase, velvetBed, caseGoldRim);

  // 匣内银蓝冰晶校徽别针
  const badgeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf4ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.55,
    roughness: 0.10,
    metalness: 0.24,
    clearcoat: 1.0,
  }));
  const badgeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.006, 6, 18)), mats.gold);
  badgeRing.rotation.x = Math.PI * 0.5;
  badgeRing.position.set(0, 0.052, 0);
  const badgeGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.024, 0)), badgeMat);
  badgeGem.scale.set(1.0, 0.45, 1.25);
  badgeGem.position.set(0, 0.056, 0);
  caseGroup.add(badgeRing, badgeGem);

  // 铰链匣盖（交互时优雅缓启）
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.044, -0.075);
  const lidMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.194, 0.024, 0.154)), mats.walnut);
  lidMesh.position.set(0, 0.012, 0.075);
  const lidCrest = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.006, 0.10)), mats.gold);
  lidCrest.position.set(0, 0.026, 0.075);
  lidPivot.add(lidMesh, lidCrest);
  caseGroup.add(lidPivot);
  valise.add(caseGroup);

  // 3. 精修行李箱旁小物件：移至皮箱 -X 侧与右长椅腿保持 >=0.55m 宽裕净空，同步更新椭圆接触阴影！
  const teaSet = new THREE.Group();
  teaSet.position.set(-0.46, 0.0, 0.08);
  const teaShadow = H.createContactShadowDecal(tracker, { w: 0.50, d: 0.46, opacity: 0.38, y: 0.016, shape: 'oval' });
  teaShadow.position.set(0.01, 0.016, 0.06);
  teaSet.add(teaShadow);

  // 雕花雪瓷托盘碟
  const saucer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.072, 0.016, 20)), mats.porcelain);
  saucer.position.y = 0.008;
  const saucerGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.005, 6, 22)), mats.gold);
  saucerGold.rotation.x = Math.PI * 0.5;
  saucerGold.position.y = 0.016;
  // 圆润贵族雪瓷茶壶身 + 鹅颈壶嘴 + 弯耳壶柄 + 穹盖金珠
  const potProfile = [
    new THREE.Vector2(0.002, 0.016),
    new THREE.Vector2(0.056, 0.016),
    new THREE.Vector2(0.088, 0.068),
    new THREE.Vector2(0.090, 0.118),
    new THREE.Vector2(0.062, 0.168),
    new THREE.Vector2(0.048, 0.184),
    new THREE.Vector2(0.056, 0.194),
    new THREE.Vector2(0.044, 0.214),
    new THREE.Vector2(0.002, 0.224),
  ];
  const pot = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(potProfile, 22)), mats.porcelain);
  pot.castShadow = true;
  const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.006, 8, 22)), mats.royalBlue);
  potBand.rotation.x = Math.PI * 0.5;
  potBand.position.y = 0.105;
  const potGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.089, 0.004, 6, 22)), mats.gold);
  potGold.rotation.x = Math.PI * 0.5;
  potGold.position.y = 0.116;
  const potKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 10, 8)), mats.gold);
  potKnob.position.y = 0.236;
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.072, 0.078, 0),
    new THREE.Vector3(0.118, 0.105, 0),
    new THREE.Vector3(0.132, 0.162, 0),
    new THREE.Vector3(0.150, 0.174, 0),
  ]);
  const spout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 12, 0.012, 8, false)), mats.porcelain);
  const earCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.062, 0.165, 0),
    new THREE.Vector3(-0.125, 0.155, 0),
    new THREE.Vector3(-0.122, 0.085, 0),
    new THREE.Vector3(-0.072, 0.065, 0),
  ]);
  const ear = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earCurve, 12, 0.009, 6, false)), mats.gold);

  // 配套精致迷你雪瓷茶杯 + 丝带旅行手札与入学卷轴
  const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.024, 0.056, 16)), mats.porcelain);
  cup.position.set(0.145, 0.030, 0.085);
  const cupGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.035, 0.0035, 6, 16)), mats.gold);
  cupGold.rotation.x = Math.PI * 0.5;
  cupGold.position.set(0.145, 0.056, 0.085);
  const journal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.028, 0.21)), mats.leather);
  journal.position.set(-0.06, 0.015, 0.19);
  journal.rotation.y = 0.32;
  const jRibbon = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.166, 0.031, 0.022)), silkRibbonMat);
  jRibbon.position.set(-0.06, 0.015, 0.19);
  jRibbon.rotation.y = 0.32;
  const scrollTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.20, 10)), tagMat);
  scrollTube.rotation.z = Math.PI * 0.5;
  scrollTube.rotation.y = -0.24;
  scrollTube.position.set(-0.05, 0.044, 0.18);
  const scrollTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.017, 0.004, 6, 12)), mats.royalBlue);
  scrollTie.rotation.y = Math.PI * 0.5 - 0.24;
  scrollTie.position.set(-0.05, 0.044, 0.18);

  teaSet.add(saucer, saucerGold, pot, potBand, potGold, potKnob, spout, ear, cup, cupGold, journal, jRibbon, scrollTube, scrollTie);
  valise.add(teaSet);

  // 4. 交互柔光光晕与升腾星尘 Shader 点阵（零每帧 GC）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const badgeHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const badgeHalo = new THREE.Sprite(badgeHaloMat);
  badgeHalo.position.set(-0.075, vh + 0.14, 0.01);
  badgeHalo.scale.set(0.52, 0.52, 1);
  valise.add(badgeHalo);

  const burstCount = 14;
  const bPos = new Float32Array(burstCount * 3);
  const bPhase = new Float32Array(burstCount);
  for (let i = 0; i < burstCount; i++) {
    const a = (i / burstCount) * Math.PI * 2;
    const r = 0.06 + (i % 3) * 0.05;
    bPos[i * 3] = -0.075 + Math.cos(a) * r;
    bPos[i * 3 + 1] = vh + 0.08 + (i % 4) * 0.04;
    bPos[i * 3 + 2] = 0.01 + Math.sin(a) * r;
    bPhase[i] = a;
  }
  const bGeo = tracker.geo(new THREE.BufferGeometry());
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  bGeo.setAttribute('aPhase', new THREE.BufferAttribute(bPhase, 1));
  const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const bMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBurst: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      uniform float uTime;
      uniform float uBurst;
      uniform float uPixelRatio;
      varying float vFade;
      void main() {
        float lift = uBurst * (0.28 + 0.14 * sin(aPhase * 2.0 + uTime * 3.0));
        vec3 p = position + vec3(cos(uTime * 1.8 + aPhase) * 0.05 * uBurst, lift, sin(uTime * 1.8 + aPhase) * 0.05 * uBurst);
        vFade = uBurst * (0.55 + 0.45 * sin(uTime * 4.5 + aPhase * 3.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((10.0 + uBurst * 8.0) * uPixelRatio * (6.0 / max(1.0, -mv.z)), 2.0, 18.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vFade;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float g = pow(1.0 - d, 2.0);
        gl_FragColor = vec4(0.80, 0.94, 1.0, g * vFade);
      }
    `,
  }));
  valise.add(new THREE.Points(bGeo, bMat));
  root.add(valise);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 3.0;
    },
    update(dt, elapsed, env) {
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const openRatio = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 3.0) * Math.PI) : 0;
      const nightBoost = ((env && env.nightFactor) || 0) * 0.28 + ((env && env.duskFactor) || 0) * 0.15;

      // 匣盖柔和掀开约 76°，校徽微悬轻旋
      lidPivot.rotation.x = -0.18 - openRatio * 1.15;
      badgeGem.position.y = 0.056 + openRatio * 0.065;
      badgeGem.rotation.y = elapsed * (0.8 + openRatio * 3.4);
      badgeMat.emissiveIntensity = 0.48 + nightBoost + openRatio * 1.45;
      badgeHaloMat.opacity = Math.min(0.82, 0.14 + nightBoost * 0.28 + openRatio * 0.56);
      const sc = 0.44 + openRatio * 0.52 + 0.05 * Math.sin(elapsed * 2.6);
      badgeHalo.scale.set(sc, sc, 1);

      bMat.uniforms.uTime.value = elapsed;
      bMat.uniforms.uBurst.value = openRatio;
    },
  };
}

/**
 * R6 增补：东侧迎新告示亭旁「新生魔导测魔晶球试测小架」（胡桃木三足架 + 黄铜星弧 + 折射冰蓝晶球）
 */
function buildManaAffinityStand(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  const shadow = H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.40, y: 0.008, shape: 'oval' });
  root.add(shadow);

  // 雕花雪瓷八角底座 + 胡桃木旋柱 + 3 支拱形撑足
  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.30, 0.14, 8)), mats.porcelain);
  plinth.position.y = 0.07;
  const stemProfile = [
    new THREE.Vector2(0.002, 0.14),
    new THREE.Vector2(0.14, 0.14),
    new THREE.Vector2(0.065, 0.36),
    new THREE.Vector2(0.088, 0.52),
    new THREE.Vector2(0.052, 0.78),
    new THREE.Vector2(0.16, 0.94),
    new THREE.Vector2(0.19, 0.98),
    new THREE.Vector2(0.002, 0.99),
  ];
  const stem = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stemProfile, 12)), mats.walnut);
  stem.castShadow = true;
  const dishRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.016, 8, 20)), mats.gold);
  dishRim.rotation.x = Math.PI * 0.5;
  dishRim.position.y = 0.985;
  root.add(plinth, stem, dishRim);

  // 精雕加厚香槟金双交浑天仪测量弧环（清晰星仪轮廓，彻底告别过曝白蛋！）
  const armillaryGroup = new THREE.Group();
  armillaryGroup.position.y = 1.18;
  const arcRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.022, 10, 28)), mats.gold);
  arcRingOuter.rotation.z = 0.34;
  const arcRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.018, 10, 28)), mats.gold);
  arcRingInner.rotation.x = Math.PI * 0.42;
  arcRingInner.rotation.y = 0.55;
  const studGeo = tracker.geo(new THREE.SphereGeometry(0.024, 8, 6));
  for (let st = 0; st < 4; st++) {
    const sa = (st / 4) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, mats.gold);
    stud.position.set(Math.cos(sa) * 0.245, Math.sin(sa) * 0.245, 0);
    arcRingOuter.add(stud);
  }
  armillaryGroup.add(arcRingOuter, arcRingInner);
  root.add(armillaryGroup);

  // 测魔晶球（浓郁半透明蓝宝石色 0x3b82f6 / opacity 0.72 + 柔和内核心，绝不泛白过曝！）
  const orbMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.24,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.72,
  }));
  const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.155, 18, 16)), orbMat);
  orb.position.y = 1.18;
  const coreStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.062, 0)), mats.gold);
  coreStar.position.y = 1.18;
  root.add(orb, coreStar);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const orbHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const orbHalo = new THREE.Sprite(orbHaloMat);
  orbHalo.position.y = 1.18;
  orbHalo.scale.set(0.62, 0.62, 1);
  root.add(orbHalo);

  return {
    group: root,
    update(elapsed, env) {
      const nightBoost = ((env && env.nightFactor) || 0) * 0.45 + ((env && env.duskFactor) || 0) * 0.25;
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 2.2);
      arcRingOuter.rotation.y = elapsed * 0.52;
      arcRingInner.rotation.y = -elapsed * 0.38;
      coreStar.rotation.y = -elapsed * 1.4;
      coreStar.rotation.x = Math.sin(elapsed * 1.1) * 0.25;
      orbMat.emissiveIntensity = (0.22 + nightBoost * 0.65) * pulse;
      orbHaloMat.opacity = Math.min(0.45, (0.14 + nightBoost * 0.28) * pulse);
    },
  };
}

/**
 * R6 增补：石阶两侧「覆雪小冬青雪瓷花钵」（旋体雪瓷花钵 + 高密度霜松针叶与寒霜花簇 + 珍珠霜果 + 接触阴影）
 */
function buildSnowHollyPlanterUrn(THREE, tracker, H, mats, { seed = 1, worldTex = null } = {}) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: 0.94,
    d: 0.94,
    opacity: 0.42,
    y: 0.009,
    shape: 'oval',
  });
  root.add(shadow);

  // 精雕旋体雪瓷高脚花钵
  const urnProfile = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.22, 0.08),
    new THREE.Vector2(0.14, 0.18),
    new THREE.Vector2(0.16, 0.28),
    new THREE.Vector2(0.28, 0.46),
    new THREE.Vector2(0.32, 0.62),
    new THREE.Vector2(0.34, 0.68),
    new THREE.Vector2(0.28, 0.70),
    new THREE.Vector2(0.24, 0.64),
  ];
  const urn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 16)), mats.porcelain);
  urn.castShadow = true;
  urn.receiveShadow = true;
  const blueTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.295, 0.018, 8, 20)), mats.royalBlue);
  blueTrim.rotation.x = Math.PI * 0.5;
  blueTrim.position.y = 0.54;
  const goldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.335, 0.015, 8, 22)), mats.gold);
  goldTrim.rotation.x = Math.PI * 0.5;
  goldTrim.position.y = 0.68;
  const rimSnow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.020, 8, 16)), mats.snow);
  rimSnow.rotation.x = Math.PI * 0.5;
  rimSnow.scale.set(1, 1, 0.48);
  rimSnow.position.y = 0.695;
  root.add(urn, blueTrim, goldTrim, rimSnow);

  // 钵中蓬松霜松针叶 + 寒霜花簇（彻底告别薄荷冰淇淋 DodecahedronGeometry 球！）
  const pineSprigTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('snowPine')
    : null;
  const frostBloomTex = worldTex && typeof worldTex.serratedLeafCluster === 'function'
    ? worldTex.serratedLeafCluster('frostBloom')
    : null;
  const sprigGeo = mats._twinSprigGeo || createCuppedTwinSprigGeo(THREE, tracker);
  const urnDeepMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0x2b554e }),
    color: 0x96bab0,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.84,
  }));
  const urnMidMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0x467970 }),
    color: 0xd0e8e0,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.80,
  }));
  const urnFrostMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(pineSprigTex ? { map: pineSprigTex } : { color: 0xc2d8ec }),
    color: 0xf2f8ff,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.76,
  }));
  const urnBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(frostBloomTex ? { map: frostBloomTex } : { color: 0xbfe2fc }),
    color: 0xe6f4ff,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.76,
  }));

  const urnCrown = new THREE.Group();
  urnCrown.position.y = 0.66;

  // 微缩隐藏深松绿核心（<= 0.28× 花冠径，藏于钵口针叶中心）
  const urnCoreMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d3f35, roughness: 0.94 }));
  const urnCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 8, 6)), urnCoreMat);
  urnCore.position.y = 0.14;
  urnCore.scale.set(1.05, 0.85, 1.05);
  urnCrown.add(urnCore);

  let uState = (seed * 911 + 23) >>> 0;
  const uRnd = () => { uState = (uState * 1664525 + 1013904223) >>> 0; return uState / 4294967296; };

  const urnTiers = [
    { n: 7, y: 0.14, r: 0.18, s: 0.36, pitch: 0.36, mat: urnDeepMat },
    { n: 6, y: 0.28, r: 0.13, s: 0.32, pitch: 0.22, mat: urnMidMat },
    { n: 4, y: 0.42, r: 0.06, s: 0.25, pitch: 0.10, mat: urnFrostMat },
  ];
  for (const t of urnTiers) {
    for (let k = 0; k < t.n; k++) {
      const a = (k / t.n) * Math.PI * 2 + seed * 0.6 + t.y * 4.5 + (uRnd() - 0.5) * 0.3;
      const p = new THREE.Mesh(sprigGeo, t.mat);
      p.position.set(Math.cos(a) * t.r, t.y + (uRnd() - 0.5) * 0.04, Math.sin(a) * t.r);
      const sc = t.s * (0.86 + uRnd() * 0.28);
      p.scale.set(sc, sc * 0.84, sc * 0.88);
      p.rotation.set(t.pitch * Math.sin(a) + (uRnd() - 0.5) * 0.3, a + 0.4, -t.pitch * Math.cos(a));
      urnCrown.add(p);
    }
  }
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + seed * 0.33;
    const bloom = new THREE.Mesh(sprigGeo, urnBloomMat);
    bloom.position.set(Math.cos(a) * 0.15, 0.26 + (b % 2) * 0.10, Math.sin(a) * 0.15);
    bloom.scale.set(0.24, 0.22, 0.22);
    bloom.rotation.set(0.22, a, -0.18);
    urnCrown.add(bloom);
  }
  root.add(urnCrown);

  const berryWhiteMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.18,
    roughness: 0.16,
    clearcoat: 1.0,
  }));
  const berryGeo = tracker.geo(new THREE.SphereGeometry(0.024, 8, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + seed * 0.5;
    const rad = 0.14 + (i % 2) * 0.08;
    const b = new THREE.Mesh(berryGeo, berryWhiteMat);
    b.position.set(Math.cos(a) * rad, 0.84 + (i % 3) * 0.08, Math.sin(a) * rad);
    root.add(b);
  }

  return {
    group: root,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      urnCrown.rotation.z = Math.sin(elapsed * 1.6 + seed) * (0.015 + wind * 0.028);
    },
  };
}

/**
 * R6 增补：西侧雪瓷石凳旁「新生冬日手提书袋」（配卷轴羊皮纸、冰蓝流苏与接触阴影）
 */
function buildFreshmanSatchel(THREE, tracker, H, mats) {
  const root = new THREE.Group();
  const shadow = H.createContactShadowDecal(tracker, { w: 0.52, d: 0.42, opacity: 0.36, y: 0.008, shape: 'oval' });
  root.add(shadow);

  const bagMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a6e, roughness: 0.72, metalness: 0.06 }));
  const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.25, 0.14)), bagMat);
  body.position.y = 0.125;
  body.rotation.x = -0.14;
  body.castShadow = true;
  const flap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.33, 0.12, 0.04)), mats.leather);
  flap.position.set(0, 0.19, 0.065);
  flap.rotation.x = -0.22;
  const clasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.036, 0.016)), mats.gold);
  clasp.position.set(0, 0.135, 0.092);

  // 书袋口斜探出的一卷羊皮纸课程手稿
  const scrollMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.85 }));
  const scroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 10)), scrollMat);
  scroll.position.set(0.09, 0.27, -0.02);
  scroll.rotation.z = -0.32;
  const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.005, 6, 12)), mats.royalBlue);
  tie.rotation.x = Math.PI * 0.5;
  tie.position.set(0.09, 0.27, -0.02);
  tie.rotation.z = -0.32;
  root.add(body, flap, clasp, scroll, tie);
  return root;
}

/* ============================================================================
 * Step B 增强层入口：enhanceProps(THREE, ctx, built)
 * ============================================================================ */
export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, texLib, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'academy_gate_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  // 共享纯净整石 carvedMarble / marble PBR + 皇家蓝 / 香槟金 / 胡桃木 / 皮革材质库（彻底移除 stoneWall 砖缝）
  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };
  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? safeTex(() => worldTex.carvedMarble()) : null;
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('marble')) : null;
  const marbleLib = texLib && texLib.marble ? texLib.marble : null;
  const carvedMarbleMap = (carvedMarbleRaw && (carvedMarbleRaw.isTexture ? carvedMarbleRaw : carvedMarbleRaw.map))
    || (marbleLib && marbleLib.map) || null;
  const marbleNormal = (carvedMarbleRaw && (carvedMarbleRaw.normalMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.normalMap)))
    || (marblePbr && marblePbr.normalMap) || (marbleLib && marbleLib.normalMap) || null;
  const marbleBump = (carvedMarbleRaw && (carvedMarbleRaw.bumpMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.bumpMap)))
    || (marblePbr && marblePbr.bumpMap) || null;
  const marbleRough = (carvedMarbleRaw && (carvedMarbleRaw.roughnessMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.roughnessMap)))
    || (marblePbr && marblePbr.roughnessMap) || (marbleLib && marbleLib.roughnessMap) || null;
  const slateTex = worldTex && typeof worldTex.slateRoof === 'function' ? safeTex(() => worldTex.slateRoof('#1e3d78')) : null;
  const woodRaw = worldTex && typeof worldTex.woodPlanks === 'function' ? safeTex(() => worldTex.woodPlanks('dark')) : null;

  const mats = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4e1f0,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.45, 0.45) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.62,
      metalness: 0.01,
      envMapIntensity: 0.32,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.0,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2d3e8,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.56, 0.56) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.022 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.80,
      metalness: 0.0,
      envMapIntensity: 0.24,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1652d6,
      roughness: 0.44,
      metalness: 0.14,
    })),
    slateRoof: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2c56aa,
      ...(slateTex ? { map: slateTex } : {}),
      roughness: 0.88,
      metalness: 0.02,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0d284,
      roughness: 0.28,
      metalness: 0.72,
      emissive: new THREE.Color(0x6b4c14),
      emissiveIntensity: 0.12,
    })),
    iron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.44,
      metalness: 0.52,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6c4429,
      ...(woodRaw && woodRaw.map ? { map: woodRaw.map } : {}),
      roughness: 0.62,
      metalness: 0.04,
    })),
    leather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c331c,
      roughness: 0.72,
      metalness: 0.08,
    })),
    snow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f6,
      roughness: 0.80,
      metalness: 0.01,
      emissive: new THREE.Color(0xbcd6f4),
      emissiveIntensity: 0.0,
    })),
    _twinSprigGeo: createCuppedTwinSprigGeo(THREE, tracker),
  };

  // ==========================================================================
  // 1. 已精简冗余次排蓝色单头路灯（彻底解除双排灯柱杂乱与 NPC/红榜视线遮挡！）
  // ==========================================================================
  const crystalLanterns = [];
  void buildSilverBlueCrystalLantern;

  // ==========================================================================
  // 2. 东侧入学迎新告示亭与木框公告画板（H.createOrnateFramePainting）+ 亭周星尘 + 测魔晶球试测小架
  // ==========================================================================
  const welcomePavilion = buildWelcomePavilion(THREE, tracker, H, worldTex, mats);
  welcomePavilion.group.position.set(11.55, 0, -3.55);
  welcomePavilion.group.rotation.y = -0.22;
  group.add(welcomePavilion.group);

  // R7：东侧迎新告示亭柔光星尘带
  let pavilionStardust = null;
  if (typeof H.createSunbeamDustMotes === 'function') {
    pavilionStardust = H.createSunbeamDustMotes(tracker, {
      count: isSoftware ? 16 : 30,
      width: 2.5,
      height: 2.1,
      depth: 1.3,
      colors: [0xf0f9ff, 0xbae6fd, 0xfef3c7, 0x93c5fd],
      size: 16,
      opacity: 0.48,
      speed: 0.18,
      seed: 419,
    });
    pavilionStardust.position.set(11.55, 1.85, -3.25);
    if (pavilionStardust.points) pavilionStardust.points.renderOrder = 3;
    group.add(pavilionStardust);
  }

  // R6：东侧迎新告示亭旁魔导测魔晶球试测小架（外移至 13.65, -2.45 彻底避让告示亭屋檐与东花坛！）
  const manaAffinityStand = buildManaAffinityStand(THREE, tracker, H, worldTex, mats);
  manaAffinityStand.group.position.set(13.65, 0, -2.45);
  manaAffinityStand.group.rotation.y = -0.35;
  group.add(manaAffinityStand.group);

  // ==========================================================================
  // 3. 对称雪瓷雕花石凳 + 石凳上《水系咏唱入门》 + 石凳旁书堆/皮带 + 新生蓝丝带手提皮箱与徽章匣 + 西侧手提书袋
  // ==========================================================================
  const westBench = buildPorcelainStoneBench(THREE, tracker, H, mats, { snowCorner: -1 });
  westBench.position.set(-4.28, 0, 3.60);
  westBench.rotation.y = 0.08;
  // R6：西侧石凳左侧轻放一份折页阿斯拉校园地图与黄铜镇纸（同步校高后的胡桃木条顶面 y=0.476）
  const campusMapMesh = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.24, 0.008, 0.18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf6eedf, roughness: 0.84 }))
  );
  campusMapMesh.position.set(-0.26, 0.482, -0.02);
  campusMapMesh.rotation.y = 0.18;
  const mapWeight = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.016, 10)), mats.gold);
  mapWeight.position.set(-0.22, 0.494, -0.03);
  westBench.add(campusMapMesh, mapWeight);
  group.add(westBench);

  const eastBench = buildPorcelainStoneBench(THREE, tracker, H, mats, { snowCorner: 1 });
  eastBench.position.set(4.28, 0, 3.60);
  eastBench.rotation.y = -0.08;
  // 东侧石凳轻放一封系着淡蓝缎带的入学欢迎信封作为对称雅致点缀
  const eastLetter = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.22, 0.012, 0.16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8f1e3, roughness: 0.84 }))
  );
  eastLetter.position.set(-0.26, 0.484, -0.02);
  eastLetter.rotation.y = -0.26;
  const eastSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 10)), mats.royalBlue);
  eastSeal.position.set(-0.26, 0.492, -0.02);
  eastBench.add(eastLetter, eastSeal);
  group.add(eastBench);

  // 石凳上遗忘的《水系咏唱入门》
  const waterPrimer = buildForgottenWaterPrimer(THREE, tracker, H, worldTex, mats);
  waterPrimer.group.position.set(0.18, 0.477, 0.02);
  waterPrimer.group.rotation.y = 0.24;
  westBench.add(waterPrimer.group);

  // 石凳旁遗留的新生精装魔导教材书堆与皮带（对称内移至 -3.04 彻底避让西长椅！）
  const strappedBooks = buildStrappedBookstack(THREE, tracker, H, mats);
  strappedBooks.group.position.set(-3.04, 0, 3.44);
  strappedBooks.group.rotation.y = -0.62;
  group.add(strappedBooks.group);

  // R6：西侧石凳外侧安静斜放的新生冬日手提书袋
  const freshmanSatchel = buildFreshmanSatchel(THREE, tracker, H, mats);
  freshmanSatchel.position.set(-5.25, 0, 3.45);
  freshmanSatchel.rotation.y = 0.34;
  group.add(freshmanSatchel);

  // R6 + R8：东侧石凳旁系蓝丝带的新生手提小皮箱与维斯特利亚入学徽章匣（内移至 3.04 与右长椅腿保持宽裕净空！）
  const freshmanValise = buildFreshmanValiseAndBadgeCase(THREE, tracker, H, worldTex, mats);
  freshmanValise.group.position.set(3.04, 0, 3.48);
  freshmanValise.group.rotation.y = -0.08;
  group.add(freshmanValise.group);

  // ==========================================================================
  // 4. 广场两侧 4 座石砌花坛 + 石阶两侧一对覆雪小冬青雪瓷花钵（严密净距排布，零穿模！）
  // ==========================================================================
  const flowerbedSpecs = [
    { x: -5.78, z: 4.35, width: 1.04, depth: 0.72, height: 0.40, seed: 11 },
    { x: 5.78, z: 4.35, width: 1.04, depth: 0.72, height: 0.40, seed: 23 },
    { x: -14.20, z: -4.30, width: 1.84, depth: 0.94, height: 0.46, seed: 37 },
    { x: 14.95, z: -4.35, width: 1.84, depth: 0.94, height: 0.46, seed: 53 },
  ];
  const flowerbeds = flowerbedSpecs.map((spec) => {
    const fb = buildStoneFlowerbed(THREE, tracker, H, mats, { ...spec, worldTex });
    fb.group.position.set(spec.x, 0, spec.z);
    group.add(fb.group);
    return fb;
  });

  // R6：石阶两侧覆雪小冬青雪瓷花钵（精准居中于蓝金长毯 ±1.325 与护边墩 ±2.36 之间，零碰擦！）
  const hollyUrns = [
    { x: -1.76, z: -4.76, seed: 19 },
    { x: 1.76, z: -4.76, seed: 29 },
  ].map((spec) => {
    const urn = buildSnowHollyPlanterUrn(THREE, tracker, H, mats, { seed: spec.seed, worldTex });
    urn.group.position.set(spec.x, 0, spec.z);
    group.add(urn.group);
    return urn;
  });

  // ==========================================================================
  // 4.5 1080p 纠偏：可逆隐藏基底 4 座火炬硬圆锥火焰并原位替换为柔光精雕魔导火焰
  // ==========================================================================
  const sculptedTorchFlames = replaceHardConeTorchFlames(THREE, tracker, built);
  group.add(sculptedTorchFlames.group);

  // ==========================================================================
  // 5. 精致火漆羊皮纸信笺（大幅精简避免满地白纸屑）与冬日寒霜冰花瓣
  // ==========================================================================
  const paperScatterSpecs = [
    { x: 11.45, z: -2.42, count: 3, width: 0.88, depth: 0.56, scale: 0.72, color: 0x991b1b, seed: 211 },
    { x: -3.72, z: 3.05, count: 3, width: 0.82, depth: 0.52, scale: 0.70, color: 0x991b1b, seed: 223 },
  ];
  const frostPetalSpecs = [
    { x: 0.0, z: -4.55, count: 22, width: 5.2, depth: 1.5, scale: 0.95, seed: 311 },
    { x: -4.45, z: 2.15, count: 16, radius: 1.85, scale: 0.90, seed: 317 },
    { x: 4.15, z: 2.20, count: 16, radius: 1.85, scale: 0.90, seed: 331 },
    { x: -6.20, z: 3.85, count: 14, radius: 1.50, scale: 0.88, seed: 347 },
    { x: 6.20, z: 3.85, count: 14, radius: 1.50, scale: 0.88, seed: 353 },
  ];

  const scatters = [];
  for (const pp of paperScatterSpecs) {
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'papers',
      count: pp.count,
      width: pp.width,
      depth: pp.depth,
      scale: pp.scale,
      color: pp.color,
      seed: pp.seed,
      y: 0.014,
    });
    if (sc.mesh && sc.mesh.material && sc.mesh.material.color) {
      sc.mesh.material.color.setHex(0xdec496);
    }
    sc.position.set(pp.x, 0, pp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // R6 + 1080p 纠偏：散落冬日寒霜冰花瓣（覆盖为纯净雪白/冰蓝贴图与实例色，绝无亮粉）
  const frostPetalTex = createWinterFrostPetalTexture(THREE, tracker);
  const winterPetalPalette = [0xf8fcff, 0xe0f2fe, 0xbae6fd, 0xdbeafe, 0xeef6ff];
  const initPetalCol = new THREE.Color();
  for (const fp of frostPetalSpecs) {
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: fp.count,
      ...(fp.width !== undefined ? { width: fp.width, depth: fp.depth } : { radius: fp.radius }),
      scale: fp.scale,
      color: 0xffffff,
      seed: fp.seed,
      y: 0.015,
    });
    if (sc.mesh) {
      if (frostPetalTex && sc.mesh.material) {
        sc.mesh.material.map = frostPetalTex;
        sc.mesh.material.needsUpdate = true;
      }
      if (typeof sc.mesh.setColorAt === 'function') {
        for (let i = 0; i < sc.mesh.count; i++) {
          initPetalCol.setHex(winterPetalPalette[(i + fp.seed) % winterPetalPalette.length]);
          sc.mesh.setColorAt(i, initPetalCol);
        }
        if (sc.mesh.instanceColor) sc.mesh.instanceColor.needsUpdate = true;
      }
    }
    sc.position.set(fp.x, 0, fp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // ==========================================================================
  // 6. 3 处呼应第二卷希尔维亚 12 岁入学阿斯拉学院的原著感 [E] 微交互
  // ==========================================================================
  const sortingLore = [
    '【新生魔导分院告示】十二岁新生希尔维亚·维斯特利亚已编入水系基础班（安娜·贝尔导师），并特批冰系静室旁听资格。',
    '【阿斯拉入学迎新】报到后请先领齐基础魔导教材与校徽；暮色与清晨时，雪庭四座银蓝魔晶灯柱会自动点亮指引学路。',
    '【星穹纹章铭文】“愿星穹与寒霜见证初踏学院的十二岁旅途——真理不问门第，只回应沉静而澄澈的魔力。”',
  ];

  const primerLore = [
    '拾起石凳上被遗忘的《水系咏唱入门》，扉页工整写着：“阿斯拉十二岁新生教材 · 安娜·贝尔导师审定——先倾听魔力如溪流，再凝形。”',
    '书页间夹着一条冰蓝丝带书签，旁注着细小清秀的笔迹：“缩减咏唱前务必稳住水核律动，不然在教室里容易弄湿袖口……”',
    '你替这位粗心的新生把《水系咏唱入门》与皮带捆好的教材理齐放回雪瓷石凳——十二岁初入学院的雪庭午后，连纸页都带着清冽霜香。',
  ];

  const valiseLore = [
    '手提皮箱提柄系着维斯特利亚家惯用的浅蓝丝带，轻启胡桃木匣，深蓝绒垫上静躺着崭新的银蓝冰晶校徽——十二岁离家赴学，往后在阿斯拉的时光，总算能按自己的步调慢慢过了。',
    '箱角铜扣仍沾着马车北上的细霜，羊皮行李牌背面写着临行前的家书叮嘱：“早晚天寒莫忘添衣；课业之余，也记得在雪庭松下歇口气。”',
    '合上铜扣时，一缕淡青微光从匣缝间缓缓敛去。抬头望见门楼狮鹫与远处的钟塔，十二岁新生的悠闲学院生活，便从这一步安稳启程。',
  ];

  let sortingIdx = 0;
  let primerIdx = 0;
  let valiseIdx = 0;

  const interactables = [
    {
      id: 'asra_freshman_sorting_notice',
      label: '新生魔导分院告示',
      prompt: '按 [E] 查看 · 新生魔导分院告示',
      x: 11.75,
      z: -1.65,
      radius: 1.85,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('paper');
        welcomePavilion.triggerInspect();
        pulse({ color: 0x7dd3fc, intensity: 3.4, x: 11.75, y: 2.2, z: -3.2 });
        msg(sortingLore[sortingIdx % sortingLore.length], 4600);
        sortingIdx++;
      },
    },
    {
      id: 'forgotten_water_chant_primer',
      label: '被遗忘的《水系咏唱入门》',
      prompt: '按 [E] 拾起石凳上被遗忘的《水系咏唱入门》',
      x: -3.85,
      z: 2.38,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('crystal');
        waterPrimer.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 3.2, x: -4.1, y: 1.2, z: 3.5 });
        msg(primerLore[primerIdx % primerLore.length], 4600);
        primerIdx++;
      },
    },
    {
      id: 'sylvia_freshman_valise_crest',
      label: '系蓝丝带的新生手提皮箱与入学徽章匣',
      prompt: '按 [E] 轻启皮箱上的入学徽章匣 · 细看阿斯拉校徽',
      x: 3.85,
      z: 2.38,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        sfx('chime');
        freshmanValise.triggerInspect();
        pulse({ color: 0xbae6fd, intensity: 3.1, x: 3.04, y: 0.9, z: 3.48 });
        msg(valiseLore[valiseIdx % valiseLore.length], 4600);
        valiseIdx++;
      },
    },
  ];

  // 为 3 处 [E] 微交互配置统一风格地面光环符印
  const interactMarkers = interactables.map((item) => {
    const mk = H.createFloorMarker(tracker, {
      color: 0x7dd3fc,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    group.add(mk.group);
    return mk;
  });

  // ==========================================================================
  // 每帧动画联动 update(dt, elapsed, env) 与零泄漏可逆回收 dispose() —— 零每帧 GC
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;

    for (let i = 0; i < crystalLanterns.length; i++) {
      crystalLanterns[i].update(safeElapsed, env);
    }
    welcomePavilion.update(safeDt, safeElapsed, env);
    if (pavilionStardust) {
      pavilionStardust.update(safeDt, safeElapsed, env);
    }
    manaAffinityStand.update(safeElapsed, env);
    waterPrimer.update(safeDt, safeElapsed, env);
    strappedBooks.update(safeElapsed);
    freshmanValise.update(safeDt, safeElapsed, env);
    sculptedTorchFlames.update(safeElapsed, env);
    for (let i = 0; i < flowerbeds.length; i++) {
      flowerbeds[i].update(safeElapsed, env);
    }
    for (let i = 0; i < hollyUrns.length; i++) {
      hollyUrns[i].update(safeElapsed, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(safeElapsed);
    }
  }

  function dispose() {
    sculptedTorchFlames.restore();
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}
