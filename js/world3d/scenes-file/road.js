(function(global){
'use strict';
/**
 * road.js
 * 【区域 8 · 澄岚镇与北境旅途】场景 1：北境旅途 · 冻土官道与雪松驿站
 *
 * 严格遵循 5 阶段只增不减打磨法：
 *   Pass 1 · 精制     —— 辽阔冻土车辙官道、三层苍蓝雪山天际线、雪松驿站茶棚、拴马桩、古石里程碑、澄岚牌坊与北境哨门
 *   Pass 2 · 再精细化 —— InstancedMesh 霜石路牙/积雪团/枯枝/冰凌、旅人手推车与柴火垛、茶桌烤饼粗陶具、专属「眷寒渔」雪堆与自绘招牌
 *   Pass 3 · 高质量化 —— 暖冷对比多光源体系、GLSL 体积晨光柱、袅袅炊烟与茶雾粒子、动态昼夜雪山色温与风雪摇曳联动
 *   Pass 4 · 创意化   —— 驿站热茶炭炉拨火演出、古石里程碑 3D 行途星盘光弧、拴马桩防风铜铃音波、雪面冰晶墨名「眷寒渔」渐现
 *   Pass 5 · 检查     —— 零纹理泄漏（共享 worldTex 克隆追踪）、6 传送门全对齐、Node 语法与边界零缺陷校验
 */

const SCENE_META = Object.freeze({
  id: 'road',
  name: '北境旅途 · 冻土官道与雪松驿站',
  subtitle: '白桦霜径、古石里程碑、驿站茶棚与遥望北境雪山',
  region: 'journey',
  squad: 8,
  isInterior: false,
  defaultTime: 'dawn',
  defaultWeather: 'rain_leaves',
  leafType: 'snow',
  walkBounds: { minX: -24, maxX: 24, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 5.2, dist: 15.2, fov: 37, lookY: 2.2, minX: -18.5, maxX: 18.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['驿站茶棚热茶炭炉与袅袅炊烟', '北境古石里程碑·3D行途星盘光弧'],
});

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_road';

  // 确定性伪随机数生成器，保证每次进入场景的景致排布一致且自然
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 安全克隆共享 worldTex 并按需调整 repeat（绝不修改或释放共享原纹理）
  function cloneTex(baseTex, rx = 1, ry = 1) {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  function makeCanvasTex(width, height, drawFn, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
    const cv = document.createElement('canvas');
    cv.width = width;
    cv.height = height;
    const c = cv.getContext('2d');
    drawFn(c, width, height);
    const tex = new THREE.CanvasTexture(cv);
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
    return tracker.tex(tex);
  }

  // =========================================================================
  // 专属程序化 CanvasTexture 资产套件（所有新建纹理均由 tracker.tex 托管）
  // =========================================================================

  // 1. 冻土官道车辙+碎石+两侧薄雪漫反射与粗糙度贴图
  function createFrozenRoadTextures() {
    const rng = makeRng(80119);
    const map = makeCanvasTex(1024, 512, (c, w, h) => {
      // 冻土深棕与霜灰基调
      const baseGrad = c.createLinearGradient(0, 0, 0, h);
      baseGrad.addColorStop(0.0, '#dce7f3');
      baseGrad.addColorStop(0.14, '#b8c4d0');
      baseGrad.addColorStop(0.24, '#6e6257');
      baseGrad.addColorStop(0.5, '#594e45');
      baseGrad.addColorStop(0.76, '#6b5e54');
      baseGrad.addColorStop(0.88, '#c2cedb');
      baseGrad.addColorStop(1.0, '#e3edf7');
      c.fillStyle = baseGrad;
      c.fillRect(0, 0, w, h);

      // 细碎砾石与冻土斑驳颗粒
      for (let i = 0; i < 4200; i++) {
        const px = rng() * w;
        const py = rng() * h;
        const edge = Math.abs(py / h - 0.5) * 2;
        if (edge > 0.72) {
          c.fillStyle = rng() > 0.35 ? 'rgba(244,250,255,0.42)' : 'rgba(182,198,216,0.34)';
        } else {
          const v = 78 + Math.floor(rng() * 58);
          c.fillStyle = `rgba(${v + 12},${v + 5},${v - 2},${0.2 + rng() * 0.3})`;
        }
        c.fillRect(px, py, 2 + rng() * 6, 1.5 + rng() * 4);
      }

      // 中央两条压实马车车辙印与霜冰反光带
      const rutYs = [h * 0.38, h * 0.62];
      rutYs.forEach((ry) => {
        c.fillStyle = 'rgba(42,35,30,0.52)';
        c.fillRect(0, ry - 18, w, 36);
        c.fillStyle = 'rgba(155,178,205,0.22)';
        c.fillRect(0, ry - 6, w, 12);
        // 车辙边缘略微隆起的冻土与薄霜
        c.fillStyle = 'rgba(218,230,242,0.26)';
        c.fillRect(0, ry - 22, w, 5);
        c.fillRect(0, ry + 17, w, 5);
      });

      // 随机零星碎石板与路中残雪块
      for (let i = 0; i < 240; i++) {
        const sx = rng() * w;
        const sy = h * 0.2 + rng() * h * 0.6;
        const rw = 5 + rng() * 14;
        const rh = 3 + rng() * 8;
        c.fillStyle = rng() > 0.25 ? 'rgba(130,136,144,0.48)' : 'rgba(228,238,248,0.45)';
        c.beginPath();
        c.ellipse(sx, sy, rw * 0.5, rh * 0.5, (rng() - 0.5) * 0.6, 0, Math.PI * 2);
        c.fill();
      }
    }, { repeat: true, rx: 6, ry: 1, srgb: true });

    const rough = makeCanvasTex(512, 256, (c, w, h) => {
      c.fillStyle = '#cfcfcf';
      c.fillRect(0, 0, w, h);
      // 车辙中结霜薄冰更光滑（较暗粗糙度值）
      [h * 0.38, h * 0.62].forEach((ry) => {
        const g = c.createLinearGradient(0, ry - 14, 0, ry + 14);
        g.addColorStop(0, '#c8c8c8');
        g.addColorStop(0.5, '#464646');
        g.addColorStop(1, '#c8c8c8');
        c.fillStyle = g;
        c.fillRect(0, ry - 14, w, 28);
      });
      for (let i = 0; i < 650; i++) {
        const shade = 120 + Math.floor(rng() * 110);
        c.fillStyle = `rgb(${shade},${shade},${shade})`;
        c.fillRect(rng() * w, rng() * h, 4 + rng() * 10, 3 + rng() * 6);
      }
    }, { repeat: true, rx: 6, ry: 1, srgb: false });

    return { map, rough };
  }

  // 2. 雪松驿站茶棚木招牌：「北风歇脚茶棚 · 热茶烤饼」
  const teahouseSignTex = makeCanvasTex(512, 192, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#432919');
    bg.addColorStop(0.5, '#352013');
    bg.addColorStop(1, '#26160d');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // 木纹纹理
    for (let y = 6; y < h; y += 9) {
      c.fillStyle = 'rgba(255,220,170,0.04)';
      c.fillRect(0, y, w, 2);
    }
    // 锻铁镶边与边角铆钉
    c.strokeStyle = '#c89b4b';
    c.lineWidth = 6;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.strokeStyle = 'rgba(255,234,185,0.45)';
    c.lineWidth = 2;
    c.strokeRect(18, 18, w - 36, h - 36);
    [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]].forEach(([rx, ry]) => {
      c.fillStyle = '#e5be6e';
      c.beginPath();
      c.arc(rx, ry, 5, 0, Math.PI * 2);
      c.fill();
    });
    // 招牌大字与副题
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fde6b2';
    c.font = 'bold 46px "Microsoft YaHei", "PingFang SC", serif';
    c.fillText('北风歇脚茶棚', w * 0.5, h * 0.41);
    c.fillStyle = '#f5b963';
    c.font = 'bold 24px "Microsoft YaHei", "PingFang SC", sans-serif';
    c.fillText('热茶 · 炭火烤饼 · 避风歇马', w * 0.5, h * 0.74);
    // 右侧朱红小印章
    c.fillStyle = '#b91c1c';
    c.fillRect(w - 64, 42, 26, 52);
    c.fillStyle = '#fef2f2';
    c.font = 'bold 16px serif';
    c.fillText('北', w - 51, 58);
    c.fillText('驿', w - 51, 80);
    // 顶檐积霜点缀
    c.fillStyle = 'rgba(232,245,255,0.75)';
    c.fillRect(10, 0, w - 20, 8);
  });

  // 3. 多向指路木牌贴图生成器
  function makeSignPlaqueTex(text, tint = '#4a3220') {
    return makeCanvasTex(384, 96, (c, w, h) => {
      c.fillStyle = tint;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        c.fillStyle = i % 2 === 0 ? 'rgba(255,235,205,0.06)' : 'rgba(20,10,4,0.12)';
        c.fillRect(0, i * 6, w, 3);
      }
      c.strokeStyle = '#d6b685';
      c.lineWidth = 4;
      c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#f8efd8';
      c.font = 'bold 31px "Microsoft YaHei", "PingFang SC", serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, w * 0.5, h * 0.52);
      c.fillStyle = 'rgba(235,245,255,0.55)';
      c.fillRect(0, 0, w, 6);
    });
  }

  // 4. 古石里程碑风化铭文贴图 + 蓝金发光符文贴图
  const milestoneTex = makeCanvasTex(256, 512, (c, w, h) => {
    const rng = makeRng(44109);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#9aa8b8');
    g.addColorStop(0.45, '#7e8b9a');
    g.addColorStop(1, '#5d6774');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const shade = 90 + Math.floor(rng() * 75);
      c.fillStyle = `rgba(${shade},${shade + 6},${shade + 12},0.22)`;
      c.fillRect(rng() * w, rng() * h, 2 + rng() * 7, 2 + rng() * 6);
    }
    // 顶部星盘圆雕凹纹
    c.strokeStyle = '#334155';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(w * 0.5, 108, 54, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(w * 0.5, 108, 30, 0, Math.PI * 2);
    c.stroke();
    // 竖排古碑刻字
    c.fillStyle = '#243040';
    c.font = 'bold 30px "KaiTi", "STKaiti", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const chars = ['北', '境', '官', '道', '·', '百', '二', '十', '里'];
    chars.forEach((ch, idx) => {
      c.fillText(ch, w * 0.5, 200 + idx * 31);
    });
    // 霜雪与裂痕
    c.strokeStyle = 'rgba(235,245,255,0.45)';
    c.lineWidth = 2;
    c.strokeRect(14, 14, w - 28, h - 28);
  });

  const milestoneRuneEmissiveTex = makeCanvasTex(256, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = '#7dd3fc';
    c.shadowColor = '#38bdf8';
    c.shadowBlur = 12;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(w * 0.5, 108, 54, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#fde68a';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(w * 0.5, 108, 30, 0, Math.PI * 2);
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath();
      c.moveTo(w * 0.5 + Math.cos(a) * 18, 108 + Math.sin(a) * 18);
      c.lineTo(w * 0.5 + Math.cos(a) * 58, 108 + Math.sin(a) * 58);
      c.stroke();
    }
    c.fillStyle = '#bae6fd';
    c.font = 'bold 30px "KaiTi", "STKaiti", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const chars = ['北', '境', '官', '道', '·', '百', '二', '十', '里'];
    chars.forEach((ch, idx) => {
      c.fillText(ch, w * 0.5, 200 + idx * 31);
    });
  });

  // 5. 澄岚镇岔口木拱牌坊匾额
  const chenglanArchTex = makeCanvasTex(512, 144, (c, w, h) => {
    c.fillStyle = '#1e322c';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#6ee7b7';
    c.lineWidth = 5;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.strokeStyle = '#d4af37';
    c.lineWidth = 2;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ecfdf5';
    c.font = 'bold 48px "KaiTi", "STKaiti", serif';
    c.fillText('澄岚谷道', w * 0.5, h * 0.44);
    c.fillStyle = '#a7f3d0';
    c.font = '20px "Microsoft YaHei", sans-serif';
    c.fillText('清溪水街 · 草叶渡口', w * 0.5, h * 0.78);
  });

  // 6. 路旁大雪堆「眷寒渔」冰晶墨名贴图
  const snowCalligraphyTex = makeCanvasTex(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    // 轻微雪面刻痕阴影
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'italic bold 118px "KaiTi", "STKaiti", "FangSong", serif';
    c.lineWidth = 10;
    c.strokeStyle = 'rgba(30, 88, 156, 0.75)';
    c.strokeText('眷 寒 渔', w * 0.5 + 3, h * 0.54 + 4);
    // 淡蓝冰晶墨迹主笔锋
    const ink = c.createLinearGradient(60, 40, w - 60, h - 40);
    ink.addColorStop(0, '#38bdf8');
    ink.addColorStop(0.5, '#e0f2fe');
    ink.addColorStop(1, '#7dd3fc');
    c.fillStyle = ink;
    c.shadowColor = '#38bdf8';
    c.shadowBlur = 16;
    c.fillText('眷 寒 渔', w * 0.5, h * 0.52);
    // 底部细小雪枝划痕装饰线
    c.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(86, h * 0.82);
    c.quadraticCurveTo(w * 0.5, h * 0.74, w - 86, h * 0.83);
    c.stroke();
  });

  // 7. 柔和炊烟云团精灵贴图
  const smokePuffTex = makeCanvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 60);
    g.addColorStop(0, 'rgba(255,248,238,0.86)');
    g.addColorStop(0.42, 'rgba(226,232,240,0.48)');
    g.addColorStop(0.75, 'rgba(203,213,225,0.16)');
    g.addColorStop(1, 'rgba(203,213,225,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });

  // =========================================================================
  // PASS 1 · 精制（Architecture & Spatial Composition）
  // =========================================================================
  const roadTexSet = createFrozenRoadTextures();

  // 1.1 辽阔冻土官道（宽 96 × 深 10.6，确保平移至 ±24 绝不露底）
  const roadMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: roadTexSet.map,
    roughnessMap: roadTexSet.rough,
    roughness: 0.86,
    metalness: 0.04,
  }));
  const roadMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(96, 10.6, 24, 6)), roadMat);
  roadMesh.rotation.x = -Math.PI * 0.5;
  roadMesh.position.set(0, 0, 0.2);
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  // 1.2 官道南北两侧连绵覆雪原野（宽 136 × 深 56，带自然丘陵坡度起伏；以世界坐标 wz 精确计算）
  const snowGroundZ = -10.5;
  const snowGroundGeo = tracker.geo(new THREE.PlaneGeometry(136, 56, 84, 36));
  snowGroundGeo.rotateX(-Math.PI * 0.5);
  const sgPos = snowGroundGeo.attributes.position;
  for (let i = 0; i < sgPos.count; i++) {
    const x = sgPos.getX(i);
    const wz = sgPos.getZ(i) + snowGroundZ;
    // 官道通行区 wz ∈ [-4.2, +4.6] 压平略低于官道面，绝不穿模遮挡官道
    const distFromRoad = Math.max(0, Math.abs(wz - 0.2) - 4.4);
    let h = -0.07;
    if (distFromRoad > 0) {
      const hill = Math.sin(x * 0.09 + wz * 0.14) * 0.72 + Math.cos(x * 0.045 - wz * 0.08) * 1.1;
      const slopeUp = wz < -4.2 ? Math.min(5.2, distFromRoad * 0.15) : Math.min(0.85, distFromRoad * 0.06);
      // 澄岚镇谷口通道（x ≈ -1.5, wz < -3.2）保持平缓谷道
      const valleyMask = wz < -3.2 ? (1.0 - Math.exp(-Math.pow((x + 1.5) / 5.4, 2)) * 0.92) : 1.0;
      // 驿站茶棚、拴马桩、里程碑与大雪堆基地区域平滑压平，确保建筑稳固落地
      const stationFlat = 1.0 - Math.exp(-Math.pow((x - 7.8) / 8.2, 2) - Math.pow((wz + 5.0) / 4.8, 2)) * 0.94;
      const mileFlat = 1.0 - Math.exp(-Math.pow((x + 8.5) / 5.2, 2) - Math.pow((wz + 4.4) / 3.8, 2)) * 0.92;
      const driftFlat = 1.0 - Math.exp(-Math.pow((x + 14.2) / 4.2, 2) - Math.pow((wz + 3.2) / 3.2, 2)) * 0.9;
      h = Math.max(-0.05, (slopeUp + Math.max(0, hill * 0.52)) * valleyMask * stationFlat * mileFlat * driftFlat);
    }
    sgPos.setY(i, h);
  }
  snowGroundGeo.computeVertexNormals();
  const snowGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe8f5,
    roughness: 0.9,
    metalness: 0.02,
  }));
  const snowGround = new THREE.Mesh(snowGroundGeo, snowGroundMat);
  snowGround.position.set(0, 0, snowGroundZ);
  snowGround.receiveShadow = true;
  root.add(snowGround);

  // 1.3 通往澄岚谷地的青石分岔小径（x = -1.5, z = -1.6 .. -12）
  const cobbleClone = cloneTex(worldTex.wetCobble().map, 1.5, 4);
  const branchPathMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cobbleClone,
    color: 0xcbd5e1,
    roughness: 0.78,
  }));
  const branchPath = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.4, 11.2)), branchPathMat);
  branchPath.rotation.x = -Math.PI * 0.5;
  branchPath.position.set(-1.5, 0.02, -7.2);
  branchPath.receiveShadow = true;
  root.add(branchPath);

  // 1.4 远景史诗雪山脉群（3 层景深，横跨 x: -92 .. +92，带山脊雪帽与漂浮云雾带）
  const mountainGroup = new THREE.Group();
  const mtnRockFarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c688c,
    roughness: 0.92,
    flatShading: true,
  }));
  const mtnRockMidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b5374,
    roughness: 0.9,
    flatShading: true,
  }));
  const mtnSnowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf4ff,
    roughness: 0.74,
    flatShading: true,
  }));

  const mountainSpecs = [
    // [x, z, radius, height, isFar]
    [-82, -64, 22, 26, true], [-58, -68, 25, 34, true], [-32, -62, 24, 30, true],
    [-4, -70, 28, 39, true], [24, -64, 26, 35, true], [52, -66, 25, 32, true],
    [80, -60, 23, 27, true],
    [-70, -45, 16, 17, false], [-44, -42, 18, 21, false], [-18, -46, 17, 18, false],
    [12, -44, 19, 22, false], [38, -43, 18, 20, false], [65, -45, 17, 19, false],
    [-28, -33, 12, 10.5, false], [28, -32, 13, 11.5, false], [54, -34, 12, 10.8, false],
  ];
  mountainSpecs.forEach(([mx, mz, mr, mh, isFar], idx) => {
    const segs = 6 + (idx % 3);
    const body = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(mr, mh, segs)),
      isFar ? mtnRockFarMat : mtnRockMidMat
    );
    body.position.set(mx, mh * 0.44, mz);
    body.rotation.y = idx * 0.72;
    mountainGroup.add(body);

    // 峰顶覆雪帽
    const capH = mh * 0.44;
    const cap = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(mr * 0.46, capH, segs)),
      mtnSnowCapMat
    );
    cap.position.set(mx, mh * 0.72, mz);
    cap.rotation.y = idx * 0.72;
    mountainGroup.add(cap);
  });

  // 远山山腰缓缓飘移的云雾带
  const cloudBands = [];
  const cloudBandMat = tracker.mat(new THREE.SpriteMaterial({
    map: smokePuffTex,
    color: 0xdceafb,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  }));
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(cloudBandMat);
    const bx = -72 + i * 11.5;
    sp.position.set(bx, 6.2 + (i % 3) * 2.4, -40 - (i % 2) * 14);
    sp.scale.set(24 + (i % 4) * 5, 5.2 + (i % 3) * 1.4, 1);
    mountainGroup.add(sp);
    cloudBands.push({ sp, baseX: bx, speed: 0.35 + (i % 4) * 0.14 });
  }
  root.add(mountainGroup);

  // 1.5 公共木材 / 石材 / 积雪 / 铁艺材质
  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTex(worldTex.woodPlanks('dark').map, 2, 2),
    color: 0x8b674d,
    roughness: 0.82,
  }));
  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTex(worldTex.woodPlanks('warm').map, 2, 1),
    color: 0xb7885e,
    roughness: 0.76,
  }));
  const timberPostMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b3222, roughness: 0.85 }));
  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf1f7ff, roughness: 0.72 }));
  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneTex(worldTex.stoneWall('dark'), 2, 2),
    color: 0xa2aebc,
    roughness: 0.86,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x222936, roughness: 0.42, metalness: 0.78 }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd6a64d, roughness: 0.32, metalness: 0.82 }));
  const brickMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8a3d2b, roughness: 0.88 }));

  // 1.6 核心中景建筑①：雪松驿站茶棚（x: 6.5, z: -4.8）
  const teahouse = new THREE.Group();
  teahouse.position.set(6.5, 0, -4.8);
  root.add(teahouse);

  // 石砌夯土地基台与踏步石阶
  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.2, 0.34, 4.8)), weatheredStoneMat);
  plinth.position.set(0, 0.17, 0);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  teahouse.add(plinth);
  const frontStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.4, 0.16, 0.56)), weatheredStoneMat);
  frontStep.position.set(-0.3, 0.08, 2.26);
  frontStep.receiveShadow = true;
  teahouse.add(frontStep);

  // 6 根原木支柱 + 柱础石 + 梁枋斜撑
  const postCoords = [
    [-3.2, -1.95], [0.0, -1.95], [3.2, -1.95],
    [-3.2, 1.95], [0.0, 1.95], [3.2, 1.95],
  ];
  postCoords.forEach(([px, pz]) => {
    const baseStone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 8)), weatheredStoneMat);
    baseStone.position.set(px, 0.42, pz);
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 3.25, 8)), timberPostMat);
    post.position.set(px, 2.02, pz);
    post.castShadow = true;
    teahouse.add(baseStone, post);
  });
  // 横梁与纵向檩条
  [-1.95, 1.95].forEach((bz) => {
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.2, 0.22, 0.22)), timberPostMat);
    beam.position.set(0, 3.55, bz);
    beam.castShadow = true;
    teahouse.add(beam);
  });
  [-3.2, 0.0, 3.2].forEach((bx) => {
    const tie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.2, 4.3)), timberPostMat);
    tie.position.set(bx, 3.55, 0);
    teahouse.add(tie);
  });

  // 背墙与东侧挡风木板墙
  const backWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.6, 2.85, 0.16)), darkWoodMat);
  backWall.position.set(0, 1.78, -2.02);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  const sideWallR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 2.45, 3.9)), darkWoodMat);
  sideWallR.position.set(3.26, 1.58, 0);
  sideWallR.castShadow = true;
  teahouse.add(backWall, sideWallR);

  // 挡风半开窗格（后墙小暖窗）
  const warmWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.windowPanes(true),
    emissiveMap: worldTex.windowPanes(true),
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 0.9,
    roughness: 0.25,
  }));
  const backWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.4, 1.05)), warmWinMat);
  backWin.position.set(-1.3, 2.0, -1.92);
  teahouse.add(backWin);

  // 左侧迎风面挂起的厚实麻布挡风帆帘（会在 update 中随风摆动）
  const curtainGroup = new THREE.Group();
  curtainGroup.position.set(-3.26, 3.42, 0);
  const curtainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcab698,
    roughness: 0.94,
    side: THREE.DoubleSide,
  }));
  const curtainMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.6, 2.25, 6, 4)), curtainMat);
  curtainMesh.rotation.y = Math.PI * 0.5;
  curtainMesh.position.set(0, -1.12, 0);
  curtainGroup.add(curtainMesh);
  teahouse.add(curtainGroup);

  // 斜坡覆雪瓦顶（使用克隆 slateRoof + 厚实蓬松积雪层）
  const roofTex = cloneTex(worldTex.slateRoof('#2c3e55'), 4, 2);
  const roofMat = tracker.mat(new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.78 }));
  const roofFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.2, 0.18, 3.25)), roofMat);
  roofFront.position.set(0, 4.18, 1.28);
  roofFront.rotation.x = 0.34;
  roofFront.castShadow = true;
  const roofBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.2, 0.18, 3.25)), roofMat);
  roofBack.position.set(0, 4.18, -1.28);
  roofBack.rotation.x = -0.34;
  roofBack.castShadow = true;
  const roofSnowF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.28, 0.16, 3.15)), snowCapMat);
  roofSnowF.position.set(0, 4.32, 1.24);
  roofSnowF.rotation.x = 0.34;
  const roofSnowB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.28, 0.16, 3.15)), snowCapMat);
  roofSnowB.position.set(0, 4.32, -1.24);
  roofSnowB.rotation.x = -0.34;
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.14, 8.5, 8)), timberPostMat);
  ridgeBeam.rotation.z = Math.PI * 0.5;
  ridgeBeam.position.set(0, 4.78, 0);
  teahouse.add(roofFront, roofBack, roofSnowF, roofSnowB, ridgeBeam);

  // 茶棚正檐悬挂招牌：「北风歇脚茶棚 · 热茶烤饼」
  const signBoard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(2.85, 1.04, 0.12)),
    [
      timberPostMat, timberPostMat, timberPostMat, timberPostMat,
      tracker.mat(new THREE.MeshStandardMaterial({ map: teahouseSignTex, roughness: 0.65 })),
      timberPostMat,
    ]
  );
  signBoard.position.set(-0.2, 3.55, 2.32);
  teahouse.add(signBoard);

  // 驿站棚内砖砌炭火茶炉 + 黑铁大水壶 + 铜烤饼盘 + 高耸铁皮烟囱
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(1.85, 0.34, -0.55);
  teahouse.add(hearthGroup);

  const stoveBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.55, 1.02, 1.35)), brickMat);
  stoveBase.position.y = 0.51;
  stoveBase.castShadow = true;
  const stoveTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.12, 1.44)), ironMat);
  stoveTop.position.y = 1.04;
  const fireboxBack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.86, 0.56, 0.14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x160c08, roughness: 0.95 }))
  );
  fireboxBack.position.set(0, 0.48, 0.63);
  hearthGroup.add(stoveBase, stoveTop, fireboxBack);

  // 炽红炭块与跃动炭炉火舌
  const emberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    emissive: 0xff5a1f,
    emissiveIntensity: 1.9,
    roughness: 0.65,
  }));
  for (let i = 0; i < 5; i++) {
    const coal = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.11 + (i % 2) * 0.03, 0)), emberMat);
    coal.position.set((i - 2) * 0.14, 0.34 + (i % 2) * 0.04, 0.56);
    hearthGroup.add(coal);
  }
  const hearthFlames = [];
  [0xff5722, 0xff9800, 0xffe082].forEach((fc, idx) => {
    const fm = tracker.mat(new THREE.MeshBasicMaterial({
      color: fc,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const fCone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18 - idx * 0.035, 0.44 - idx * 0.06, 7)), fm);
    fCone.position.set((idx - 1) * 0.11, 0.52, 0.58 + idx * 0.015);
    hearthGroup.add(fCone);
    hearthFlames.push(fCone);
  });

  // 铁烧水壶 + 铜烤饼平盘 + 穿顶铁烟囱
  const kettleBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.26, 12, 10)), ironMat);
  kettleBody.scale.set(1.08, 0.85, 1.08);
  kettleBody.position.set(-0.34, 1.28, 0.05);
  const kettleLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.16, 0.08, 10)), ironMat);
  kettleLid.position.set(-0.34, 1.5, 0.05);
  const kettleSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.055, 0.24, 6)), ironMat);
  kettleSpout.position.set(-0.56, 1.32, 0.1);
  kettleSpout.rotation.z = 0.82;
  const copperPan = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.28, 0.07, 14)), brassMat);
  copperPan.position.set(0.34, 1.13, 0.12);
  // 烤饼平盘上的金黄麦饼
  const biscuitMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.72 }));
  [[-0.1, 0.06], [0.11, -0.05], [0.02, 0.14]].forEach(([bx, bz]) => {
    const cake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.1, 0.05, 10)), biscuitMat);
    cake.position.set(0.34 + bx, 1.18, 0.12 + bz);
    hearthGroup.add(cake);
  });
  const chimney = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.19, 4.95, 10)), ironMat);
  chimney.position.set(0.28, 3.5, -0.34);
  const chimneyCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.3, 0.24, 8)), ironMat);
  chimneyCap.position.set(0.28, 6.14, -0.34);
  hearthGroup.add(kettleBody, kettleLid, kettleSpout, copperPan, chimney, chimneyCap);

  // 棚内旅人长凳（H.createWoodenBench）与檐角垂挂小风灯（保持在走道 z <= -2.5 以外）
  const benchInside = H.createWoodenBench(tracker, { scale: 0.95 });
  benchInside.position.set(-1.45, 0.34, -0.78);
  const benchFront = H.createWoodenBench(tracker, { scale: 0.9 });
  benchFront.position.set(-1.4, 0.34, 1.62);
  benchFront.rotation.y = Math.PI;
  teahouse.add(benchInside, benchFront);

  // 驿站左右檐角悬垂暖橙风灯与摇曳红穗
  const eaveLanterns = [];
  [-3.35, 3.35].forEach((lx, idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 3.36, 2.25);
    const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6)), ironMat);
    chain.position.y = -0.21;
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.2, 0.16, 6)), ironMat);
    cap.position.y = -0.42;
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff7dc,
      emissive: 0xffb347,
      emissiveIntensity: 2.0,
      roughness: 0.18,
    }));
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.1, 0.32, 6)), glassMat);
    body.position.y = -0.62;
    const tassel = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.02, 0.035, 0.24, 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 }))
    );
    tassel.position.y = -0.9;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc069,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.62;
    halo.scale.set(1.75, 1.75, 1);
    lg.add(chain, cap, body, tassel, halo);
    teahouse.add(lg);
    eaveLanterns.push({ group: lg, glassMat, haloMat, phase: idx * 1.8 });
  });

  // 1.7 核心中景建筑②：驿站拴马桩、草料槽与防风铜铃（x: 11.8, z: -3.2）
  const hitchGroup = new THREE.Group();
  hitchGroup.position.set(11.8, 0, -3.2);
  root.add(hitchGroup);

  [-1.05, 1.05].forEach((hx) => {
    const p = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 2.25, 8)), timberPostMat);
    p.position.set(hx, 1.12, 0);
    p.castShadow = true;
    hitchGroup.add(p);
  });
  const hitchBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.075, 2.55, 8)), timberPostMat);
  hitchBar.rotation.z = Math.PI * 0.5;
  hitchBar.position.set(0, 1.18, 0);
  // 防雪顶棚遮板
  const hitchRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.75, 0.12, 1.05)), darkWoodMat);
  hitchRoof.position.set(0, 2.34, 0);
  hitchRoof.rotation.x = 0.22;
  const hitchSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.8, 0.11, 1.02)), snowCapMat);
  hitchSnow.position.set(0, 2.44, 0);
  hitchSnow.rotation.x = 0.22;
  // 铁环与垂挂拴马麻绳
  const ringL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.1, 0.022, 8, 16)), ironMat);
  ringL.position.set(-0.58, 1.18, 0.1);
  const ropeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb7996e, roughness: 0.95 }));
  const ropeHang = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 6)), ropeMat);
  ropeHang.position.set(-0.58, 0.82, 0.12);
  ropeHang.rotation.z = 0.08;
  // 干草料槽 + 金黄干草束
  const trough = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.44, 0.64)), warmWoodMat);
  trough.position.set(0, 0.48, 0.35);
  const hayMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd6b057, roughness: 0.92 }));
  for (let i = 0; i < 6; i++) {
    const hay = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.24, 0)), hayMat);
    hay.scale.set(1.2, 0.62, 0.9);
    hay.position.set(-0.55 + i * 0.22, 0.72, 0.35 + ((i % 2) - 0.5) * 0.12);
    hitchGroup.add(hay);
  }
  hitchGroup.add(hitchBar, hitchRoof, hitchSnow, ringL, ropeHang, trough);

  // 防风黄铜铃枢轴组（交互触发真实摆动与扩散金色声波光环）
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0.32, 2.24, 0.24);
  const bellCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 6)), ironMat);
  bellCord.position.y = -0.13;
  const bellCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.26, 12, 1, true)), brassMat);
  bellCup.position.y = -0.34;
  const bellRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.022, 8, 16)), brassMat);
  bellRim.rotation.x = Math.PI * 0.5;
  bellRim.position.y = -0.46;
  const bellClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.045, 8, 8)), brassMat);
  bellClapper.position.y = -0.48;
  const bellTassel = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.018, 0.032, 0.26, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.85 }))
  );
  bellTassel.position.y = -0.66;
  bellPivot.add(bellCord, bellCup, bellRim, bellClapper, bellTassel);
  hitchGroup.add(bellPivot);

  // 1.8 核心中景建筑③：北境古石里程碑 + 多向指路木牌（x: -8.5, z: -4.2）
  const milestoneGroup = new THREE.Group();
  milestoneGroup.position.set(-8.5, 0, -4.2);
  root.add(milestoneGroup);

  const msBase1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.28, 1.5)), weatheredStoneMat);
  msBase1.position.y = 0.14;
  const msBase2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.24, 1.12)), weatheredStoneMat);
  msBase2.position.y = 0.4;
  const msRuneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: milestoneTex,
    emissiveMap: milestoneRuneEmissiveTex,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.16,
    roughness: 0.82,
  }));
  const msStoneBody = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.92, 2.25, 0.64)),
    [weatheredStoneMat, weatheredStoneMat, weatheredStoneMat, weatheredStoneMat, msRuneMat, weatheredStoneMat]
  );
  msStoneBody.position.y = 1.62;
  msStoneBody.castShadow = true;
  const msCrown = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.66, 0.56, 4)), weatheredStoneMat);
  msCrown.rotation.y = Math.PI * 0.25;
  msCrown.position.y = 3.02;
  const msSnowCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.56, 0.34, 4)), snowCapMat);
  msSnowCap.rotation.y = Math.PI * 0.25;
  msSnowCap.position.y = 3.16;
  const msGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.75,
    roughness: 0.12,
  }));
  const msGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.17, 0)), msGemMat);
  msGem.position.y = 3.55;
  milestoneGroup.add(msBase1, msBase2, msStoneBody, msCrown, msSnowCap, msGem);

  // 里程碑右侧多向木指路牌
  const signPostGroup = new THREE.Group();
  signPostGroup.position.set(1.35, 0, 0.22);
  const spPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.11, 2.95, 8)), timberPostMat);
  spPole.position.y = 1.48;
  spPole.castShadow = true;
  signPostGroup.add(spPole);

  const plaqueSpecs = [
    { text: '← 利维莫尔 / 王都', y: 2.52, rotY: 0.16, offX: -0.35 },
    { text: '↑ 澄岚镇 · 水街', y: 2.08, rotY: -0.22, offX: 0.28 },
    { text: '→ 北风堡 / 赫兰', y: 1.64, rotY: 0.08, offX: 0.38 },
  ];
  plaqueSpecs.forEach(({ text, y, rotY, offX }) => {
    const tex = makeSignPlaqueTex(text);
    const board = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.62, 0.34, 0.07)),
      [
        timberPostMat, timberPostMat, timberPostMat, timberPostMat,
        tracker.mat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })),
        timberPostMat,
      ]
    );
    board.position.set(offX, y, 0.06);
    board.rotation.y = rotY;
    signPostGroup.add(board);
  });
  milestoneGroup.add(signPostGroup);

  // 1.9 中央通往澄岚镇木构拱门牌坊（x: -1.5, z: -4.8）
  const chenglanArch = new THREE.Group();
  chenglanArch.position.set(-1.5, 0, -4.8);
  root.add(chenglanArch);

  [-2.05, 2.05].forEach((ax) => {
    const colBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.45, 0.56)), weatheredStoneMat);
    colBase.position.set(ax, 0.22, 0);
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.17, 0.21, 4.45, 8)), timberPostMat);
    col.position.set(ax, 2.45, 0);
    col.castShadow = true;
    chenglanArch.add(colBase, col);
  });
  const archBeam1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.1, 0.28, 0.32)), timberPostMat);
  archBeam1.position.y = 3.92;
  const archBeam2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.8, 0.24, 0.38)), timberPostMat);
  archBeam2.position.y = 4.68;
  const archRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.3, 0.22, 1.55)), roofMat);
  archRoof.position.y = 5.02;
  const archSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.36, 0.16, 1.48)), snowCapMat);
  archSnow.position.y = 5.18;
  const archPlaque = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(2.35, 0.68, 0.1)),
    [
      timberPostMat, timberPostMat, timberPostMat, timberPostMat,
      tracker.mat(new THREE.MeshStandardMaterial({ map: chenglanArchTex, roughness: 0.62 })),
      timberPostMat,
    ]
  );
  archPlaque.position.set(0, 4.28, 0.2);
  chenglanArch.add(archBeam1, archBeam2, archRoof, archSnow, archPlaque);

  // 牌坊两侧悬挂青翠微光引路灯笼
  const archLanternMats = [];
  [-1.65, 1.65].forEach((lx) => {
    const lMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      emissive: 0x34d399,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    }));
    const lMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.12, 0.36, 6)), lMat);
    lMesh.position.set(lx, 3.45, 0.22);
    chenglanArch.add(lMesh);
    archLanternMats.push(lMat);
  });

  // 1.10 右侧北境雪松哨门（x: 24.4, z: -1.4，呼应 northwind_tavern 出口）
  const northGate = new THREE.Group();
  northGate.position.set(24.4, 0, -1.4);
  root.add(northGate);
  [-1.9, 1.9].forEach((gz) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.28, 4.9, 8)), timberPostMat);
    post.position.set(0, 2.45, gz);
    post.castShadow = true;
    northGate.add(post);
  });
  const ngBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, 0.34, 4.8)), timberPostMat);
  ngBeam.position.set(0, 4.45, 0);
  const ngRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.22, 5.2)), roofMat);
  ngRoof.position.set(0, 4.92, 0);
  const ngSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.8, 0.18, 5.25)), snowCapMat);
  ngSnow.position.set(0, 5.08, 0);
  const northBannerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.8,
  }));
  const northBanner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.72, 1.85)), northBannerMat);
  northBanner.position.set(-0.28, 3.25, -1.35);
  northBanner.rotation.y = -Math.PI * 0.5;
  const northGatePlaque = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.1, 0.44, 2.15)),
    [
      timberPostMat,
      tracker.mat(new THREE.MeshStandardMaterial({ map: makeSignPlaqueTex('北境哨门 · 往北风堡 →', '#25354c'), roughness: 0.7 })),
      timberPostMat, timberPostMat, timberPostMat, timberPostMat,
    ]
  );
  northGatePlaque.position.set(-0.32, 4.12, 0);
  northGate.add(ngBeam, ngRoof, ngSnow, northBanner, northGatePlaque);

  // 1.11 左侧 4 个南来/岔道地标（呼应 town / market / graveyard_manor / manor_escape_night）
  // 利维莫尔镇南返石界墩
  const southCairn = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.38, 1.35, 7)), weatheredStoneMat);
  southCairn.position.set(-24.2, 0.67, 2.2);
  // 王都大道双界石柱
  [-0.95, 0.85].forEach((cz) => {
    const mp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 2.2, 0.46)), weatheredStoneMat);
    mp.position.set(-24.4, 1.1, cz);
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.38, 0.35, 4)), snowCapMat);
    cap.rotation.y = Math.PI * 0.25;
    cap.position.set(-24.4, 2.38, cz);
    root.add(mp, cap);
  });
  // 西林引水渠与墓园雾径古碑柱
  const westStele = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 2.05, 0.26)), weatheredStoneMat);
  westStele.position.set(-20.2, 1.02, -3.5);
  westStele.rotation.z = -0.05;
  // 逃亡雪夜后径木栅界桩与左侧南返多向路牌
  const escapePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 2.35, 7)), timberPostMat);
  escapePost.position.set(-24.1, 1.17, -2.85);
  const westBoard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.75, 0.34, 0.07)),
    [
      timberPostMat, timberPostMat, timberPostMat, timberPostMat,
      tracker.mat(new THREE.MeshStandardMaterial({ map: makeSignPlaqueTex('← 利维莫尔 · 王都 · 西林'), roughness: 0.76 })),
      timberPostMat,
    ]
  );
  westBoard.position.set(-23.6, 2.05, -2.75);
  westBoard.rotation.y = 0.24;
  root.add(southCairn, westStele, escapePost, westBoard);

  // 1.12 白桦霜林与覆雪针叶松（18 棵高大乔木，打造辽阔纵深森林廊道）
  const trees = [];
  const treeSpecs = [
    // [x, z, style, scale, seed]
    [-28.5, -5.8, 'snowPine', 1.25, 11],
    [-23.5, -6.2, 'birch', 1.08, 12],
    [-19.2, -7.4, 'snowPine', 1.32, 13],
    [-16.4, -5.4, 'birch', 1.05, 14],
    [-12.2, -6.8, 'birch', 1.16, 15],
    [-10.4, -9.5, 'snowPine', 1.38, 16],
    [-5.8, -6.4, 'birch', 1.02, 17],
    [2.6, -7.6, 'birch', 1.14, 18],
    [4.4, -10.8, 'snowPine', 1.42, 19],
    [10.8, -7.2, 'snowPine', 1.24, 20],
    [14.6, -5.5, 'birch', 1.12, 21],
    [17.5, -7.8, 'snowPine', 1.35, 22],
    [20.6, -5.8, 'birch', 1.04, 23],
    [24.2, -6.6, 'snowPine', 1.36, 24],
    [28.8, -5.4, 'snowPine', 1.28, 25],
    [-26.2, 6.2, 'birch', 0.92, 26],
    [16.8, 6.4, 'snowPine', 0.96, 27],
    [26.5, 5.8, 'birch', 0.94, 28],
  ];
  treeSpecs.forEach(([tx, tz, style, scale, seed]) => {
    const t = H.createStylizedTree(tracker, { style, scale, seed });
    t.group.position.set(tx, 0, tz);
    root.add(t.group);
    trees.push(t);
  });

  // 冰霜枯草与冬雪芒草丛（避开官道与澄岚青石岔道）
  const frostMeadow = H.createWildflowerMeadow(tracker, {
    minX: -32,
    maxX: 32,
    minZ: -11,
    maxZ: 6.5,
    count: 580,
    grassColor: 0x8b7e66,
    flowerColors: [0xe2e8f0, 0xcbd5e1, 0xd6c7a9, 0xbae6fd],
    excludePath: (x, z) => (
      (z > -3.1 && z < 3.4) ||
      (Math.abs(x + 1.5) < 2.5 && z < -2.0) ||
      (x > 2.2 && x < 10.8 && z > -7.8 && z < -1.8)
    ),
  });
  root.add(frostMeadow.group);

  // =========================================================================
  // PASS 2 · 再精细化（Artisan Props & Storytelling Micro-Details）
  // =========================================================================
  const propRng = makeRng(202608);
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  // 2.1 InstancedMesh：128 块覆霜官道石路牙与散落砾石
  const curbGeo = tracker.geo(new THREE.DodecahedronGeometry(0.26, 0));
  const curbMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, flatShading: true }));
  const curbCount = 128;
  const curbMesh = new THREE.InstancedMesh(curbGeo, curbMat, curbCount);
  let cIdx = 0;
  for (let i = 0; i < curbCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = -29 + (i / curbCount) * 58 + (propRng() - 0.5) * 0.9;
    // 避开澄岚镇岔口
    const z = side < 0
      ? (Math.abs(x + 1.5) < 2.2 ? -5.8 - propRng() * 3.0 : -2.85 - propRng() * 0.85)
      : (3.15 + propRng() * 0.95);
    dummy.position.set(x, 0.08 + propRng() * 0.08, z);
    dummy.rotation.set(propRng() * 2, propRng() * 3.14, propRng() * 2);
    dummy.scale.set(0.75 + propRng() * 0.95, 0.45 + propRng() * 0.55, 0.7 + propRng() * 0.8);
    dummy.updateMatrix();
    curbMesh.setMatrixAt(cIdx, dummy.matrix);
    const v = 0.56 + propRng() * 0.24;
    tmpCol.setRGB(v, v + 0.03, v + 0.08);
    curbMesh.setColorAt(cIdx, tmpCol);
    cIdx++;
  }
  curbMesh.instanceMatrix.needsUpdate = true;
  if (curbMesh.instanceColor) curbMesh.instanceColor.needsUpdate = true;
  root.add(curbMesh);

  // 2.2 InstancedMesh：68 处松软路边积雪团与雪枕
  const snowMoundGeo = tracker.geo(new THREE.IcosahedronGeometry(0.45, 1));
  const snowMoundMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xeef6ff, roughness: 0.82 }));
  const moundCount = 68;
  const moundMesh = new THREE.InstancedMesh(snowMoundGeo, snowMoundMat, moundCount);
  for (let i = 0; i < moundCount; i++) {
    const isFront = i % 3 === 0;
    const x = -30 + propRng() * 60;
    const z = isFront ? (3.8 + propRng() * 3.2) : (-3.4 - propRng() * 6.5);
    dummy.position.set(x, 0.05, z);
    dummy.rotation.set(0, propRng() * Math.PI, 0);
    dummy.scale.set(1.1 + propRng() * 1.6, 0.32 + propRng() * 0.42, 0.9 + propRng() * 1.2);
    dummy.updateMatrix();
    moundMesh.setMatrixAt(i, dummy.matrix);
  }
  moundMesh.instanceMatrix.needsUpdate = true;
  root.add(moundMesh);

  // 2.3 InstancedMesh：44 根零落枯枝与檐下冰凌（茶棚与牌坊前檐挂冰凌！）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.42, 5));
  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbf0ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.16,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  }));
  const icicleCount = 34;
  const icicleMesh = new THREE.InstancedMesh(icicleGeo, icicleMat, icicleCount);
  for (let i = 0; i < icicleCount; i++) {
    if (i < 22) {
      // 驿站茶棚前檐冰凌
      const ix = 6.5 - 3.8 + (i / 21) * 7.6;
      dummy.position.set(ix, 3.44 - (i % 3) * 0.04, -2.2);
      dummy.rotation.set(Math.PI, 0, 0);
      dummy.scale.set(0.75 + propRng() * 0.5, 0.65 + propRng() * 0.95, 0.75 + propRng() * 0.5);
    } else {
      // 澄岚牌坊前檐冰凌
      const k = i - 22;
      const ix = -1.5 - 2.6 + (k / 11) * 5.2;
      dummy.position.set(ix, 4.78, -4.08);
      dummy.rotation.set(Math.PI, 0, 0);
      dummy.scale.set(0.7 + propRng() * 0.4, 0.65 + propRng() * 0.8, 0.7 + propRng() * 0.4);
    }
    dummy.updateMatrix();
    icicleMesh.setMatrixAt(i, dummy.matrix);
  }
  icicleMesh.instanceMatrix.needsUpdate = true;
  root.add(icicleMesh);

  // 2.3b InstancedMesh：42 根散落冬日覆霜枯枝（点缀白桦林脚与路缘雪堆）
  const twigGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.036, 0.72, 5));
  const twigMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.92 }));
  const twigCount = 42;
  const twigInst = new THREE.InstancedMesh(twigGeo, twigMat, twigCount);
  for (let i = 0; i < twigCount; i++) {
    const isFront = i % 3 === 0;
    const tx = -26 + propRng() * 52;
    const tz = isFront ? (3.5 + propRng() * 2.4) : (-3.3 - propRng() * 5.2);
    dummy.position.set(tx, 0.05, tz);
    dummy.rotation.set(Math.PI * 0.5 + (propRng() - 0.5) * 0.25, propRng() * Math.PI, (propRng() - 0.5) * 0.2);
    dummy.scale.set(1, 0.65 + propRng() * 0.85, 1);
    dummy.updateMatrix();
    twigInst.setMatrixAt(i, dummy.matrix);
  }
  twigInst.instanceMatrix.needsUpdate = true;
  root.add(twigInst);

  // 2.4 沿线木质护栏桩（左右两段勾勒官道边界与前景层次）
  const fencePostGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.085, 0.92, 6));
  const fencePositions = [];
  for (let x = -22; x <= 22; x += 3.2) {
    if (Math.abs(x + 1.5) < 3.2) continue;
    if (x > 2.0 && x < 13.5) continue;
    if (Math.abs(x + 8.5) < 2.2) continue;
    if (Math.abs(x + 14.2) < 2.2) continue;
    fencePositions.push([x, -3.15]);
  }
  for (let x = -20; x <= 20; x += 4.8) {
    fencePositions.push([x, 3.95]);
  }
  const fenceMesh = new THREE.InstancedMesh(fencePostGeo, timberPostMat, fencePositions.length);
  fencePositions.forEach(([fx, fz], idx) => {
    dummy.position.set(fx, 0.44, fz);
    dummy.rotation.set((propRng() - 0.5) * 0.08, propRng() * 3, (propRng() - 0.5) * 0.08);
    dummy.scale.set(1, 0.9 + propRng() * 0.25, 1);
    dummy.updateMatrix();
    fenceMesh.setMatrixAt(idx, dummy.matrix);
  });
  fenceMesh.instanceMatrix.needsUpdate = true;
  root.add(fenceMesh);

  // 2.5 旅人半覆雪木手推车与行囊（x: 2.1, z: -4.1）
  const cartGroup = new THREE.Group();
  cartGroup.position.set(2.1, 0, -4.1);
  cartGroup.rotation.y = 0.28;
  root.add(cartGroup);

  const cartBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.22, 1.05)), warmWoodMat);
  cartBed.position.y = 0.62;
  cartBed.rotation.z = -0.1;
  const cartSideF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.42, 0.08)), darkWoodMat);
  cartSideF.position.set(0, 0.88, 0.5);
  cartSideF.rotation.z = -0.1;
  const cartSideB = cartSideF.clone();
  cartSideB.position.z = -0.5;
  [-0.58, 0.58].forEach((wz) => {
    const wheelRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.055, 8, 16)), darkWoodMat);
    wheelRim.position.set(-0.22, 0.48, wz);
    const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 8)), ironMat);
    hub.rotation.x = Math.PI * 0.5;
    hub.position.set(-0.22, 0.48, wz);
    cartGroup.add(wheelRim, hub);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.04, 0.04)), timberPostMat);
      spoke.position.set(-0.22, 0.48, wz);
      spoke.rotation.z = (s / 4) * Math.PI;
      cartGroup.add(spoke);
    }
  });
  [-0.36, 0.36].forEach((hz) => {
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.07, 0.07)), timberPostMat);
    shaft.position.set(1.25, 0.46, hz);
    shaft.rotation.z = -0.22;
    cartGroup.add(shaft);
  });
  // 车斗内的帆布包裹、旧皮箱与覆雪顶
  const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3622, roughness: 0.72 }));
  const trunk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.44, 0.52)), trunkMat);
  trunk.position.set(-0.25, 0.96, 0.02);
  const sack = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.32, 10, 8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc2b296, roughness: 0.95 }))
  );
  sack.scale.set(1.2, 0.85, 0.95);
  sack.position.set(0.36, 0.94, -0.05);
  const cartSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.08, 0.54)), snowCapMat);
  cartSnow.position.set(-0.25, 1.2, 0.02);
  cartGroup.add(cartBed, cartSideF, cartSideB, trunk, sack, cartSnow);

  // 2.6 驿站东侧柴火垛与箍铁橡木桶（x: 9.75, z: -4.7）
  const woodpileGroup = new THREE.Group();
  woodpileGroup.position.set(9.75, 0, -4.7);
  root.add(woodpileGroup);
  const logGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.09, 0.88, 7));
  const logMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b472d, roughness: 0.88 }));
  const logInst = new THREE.InstancedMesh(logGeo, logMat, 24);
  let li = 0;
  for (let row = 0; row < 4; row++) {
    const cols = 7 - row;
    for (let col = 0; col < cols && li < 24; col++) {
      dummy.position.set((col - (cols - 1) * 0.5) * 0.19, 0.1 + row * 0.155, 0);
      dummy.rotation.set(Math.PI * 0.5, 0, (propRng() - 0.5) * 0.08);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      logInst.setMatrixAt(li++, dummy.matrix);
    }
  }
  logInst.count = li;
  logInst.instanceMatrix.needsUpdate = true;
  const pileSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.1, 0.1, 0.82)), snowCapMat);
  pileSnow.position.set(0, 0.68, 0);
  // 橡木储水桶（桶口薄冰层）
  const barrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.3, 0.78, 10)), darkWoodMat);
  barrel.position.set(1.05, 0.39, 0.25);
  const barrelIce = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.3, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.18, metalness: 0.1 }))
  );
  barrelIce.rotation.x = -Math.PI * 0.5;
  barrelIce.position.set(1.05, 0.79, 0.25);
  // 劈柴树桩与插在树桩上的铁斧
  const chopStump = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.54, 9)), timberPostMat);
  chopStump.position.set(-0.95, 0.27, 0.42);
  const axeHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.028, 0.62, 6)), warmWoodMat);
  axeHandle.position.set(-0.85, 0.76, 0.44);
  axeHandle.rotation.z = -0.58;
  const axeBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.14, 0.035)), ironMat);
  axeBlade.position.set(-1.02, 0.58, 0.44);
  axeBlade.rotation.z = 0.28;
  woodpileGroup.add(logInst, pileSnow, barrel, barrelIce, chopStump, axeHandle, axeBlade);

  // 2.7 驿站茶桌、粗陶茶壶、茶杯、烤麦饼篮与油纸包（在茶棚内）
  const teaTable = new THREE.Group();
  teaTable.position.set(-1.35, 0.34, 0.52);
  teahouse.add(teaTable);
  const tblTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.1, 0.96)), warmWoodMat);
  tblTop.position.y = 0.76;
  tblTop.castShadow = true;
  teaTable.add(tblTop);
  [[-0.78, -0.36], [0.78, -0.36], [-0.78, 0.36], [0.78, 0.36]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.76, 0.1)), timberPostMat);
    leg.position.set(lx, 0.38, lz);
    teaTable.add(leg);
  });
  const potteryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7a4a33, roughness: 0.62 }));
  const teapot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 10, 8)), potteryMat);
  teapot.scale.set(1.1, 0.85, 1.1);
  teapot.position.set(-0.35, 0.91, 0.04);
  const teacup1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.05, 0.1, 8)), potteryMat);
  teacup1.position.set(-0.08, 0.86, 0.18);
  const teacup2 = teacup1.clone();
  teacup2.position.set(-0.56, 0.86, -0.16);
  const basket = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.24, 0.18, 0.11, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb68b52, roughness: 0.9 }))
  );
  basket.position.set(0.32, 0.86, -0.05);
  for (let b = 0; b < 4; b++) {
    const cake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.08, 0.045, 8)), biscuitMat);
    cake.position.set(0.26 + (b % 2) * 0.12, 0.93 + Math.floor(b / 2) * 0.035, -0.09 + Math.floor(b / 2) * 0.08);
    teaTable.add(cake);
  }
  const oilPack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.26, 0.12, 0.2)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdcc39b, roughness: 0.86 }))
  );
  oilPack.position.set(0.66, 0.87, 0.2);
  oilPack.rotation.y = 0.35;
  teaTable.add(teapot, teacup1, teacup2, basket, oilPack);

  // 2.8 路旁洁白松软完整大雪堆（x: -14.2, z: -2.6，供写下「眷寒渔」三字墨名）
  const snowDriftGroup = new THREE.Group();
  snowDriftGroup.position.set(-14.2, 0, -2.85);
  root.add(snowDriftGroup);

  const driftMain = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1.95, 22, 16)), snowCapMat);
  driftMain.scale.set(1.38, 0.44, 0.95);
  driftMain.position.set(0, 0.22, 0);
  driftMain.receiveShadow = true;
  const driftSubL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1.15, 16, 12)), snowCapMat);
  driftSubL.scale.set(1.2, 0.38, 0.9);
  driftSubL.position.set(-1.55, 0.12, 0.25);
  const driftSubR = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1.05, 16, 12)), snowCapMat);
  driftSubR.scale.set(1.15, 0.35, 0.85);
  driftSubR.position.set(1.58, 0.1, 0.18);
  // 斜插在雪堆旁的白桦细树枝（书写工具）
  const birchTwig = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.018, 0.032, 1.05, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.82 }))
  );
  birchTwig.position.set(1.42, 0.56, 0.58);
  birchTwig.rotation.set(0.18, 0.2, -0.34);
  snowDriftGroup.add(driftMain, driftSubL, driftSubR, birchTwig);

  // 自定义 GLSL 雪面冰晶墨迹渐现图层（「眷寒渔」三字随进度左→右书写显现）
  const snowInkMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: snowCalligraphyTex },
      uProgress: { value: 0.0 },
      uTime: { value: 0.0 },
      uShimmer: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uProgress;
      uniform float uTime;
      uniform float uShimmer;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float reveal = smoothstep(vUv.x - 0.08, vUv.x + 0.04, uProgress * 1.12);
        float spark = 0.82 + 0.18 * sin(vUv.x * 26.0 + vUv.y * 18.0 - uTime * 4.5);
        vec3 col = tex.rgb * (1.05 + uShimmer * 0.55) * spark;
        float alpha = tex.a * reveal;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  // 曲面贴花网格：按椭球方程精确贴合大雪堆朝镜头坡面外侧 +0.045，绝不穿模或悬空
  const snowInkGeo = tracker.geo(new THREE.PlaneGeometry(2.45, 1.18, 20, 10));
  const inkPos = snowInkGeo.attributes.position;
  const ellA = 1.95 * 1.38;
  const ellB = 1.95 * 0.44;
  const ellC = 1.95 * 0.95;
  for (let i = 0; i < inkPos.count; i++) {
    const lx = inkPos.getX(i);
    const ly = inkPos.getY(i); // +0.59 (字顶) .. -0.59 (字底)
    const pz = 0.88 - ly * 0.68; // 字顶靠雪堆中上，字底靠雪堆前坡下沿
    const normSq = (lx / ellA) * (lx / ellA) + (pz / ellC) * (pz / ellC);
    const py = 0.22 + ellB * Math.sqrt(Math.max(0.06, 1.0 - Math.min(0.92, normSq))) + 0.045;
    inkPos.setXYZ(i, lx, py, pz);
  }
  snowInkGeo.computeVertexNormals();
  const snowInkPlane = new THREE.Mesh(snowInkGeo, snowInkMat);
  snowDriftGroup.add(snowInkPlane);

  // =========================================================================
  // PASS 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
  // =========================================================================

  // 3.1 驿站炭炉主暖光 + 茶棚暖黄补光
  const hearthLight = new THREE.PointLight(0xff7b29, 3.6, 15, 1.5);
  hearthLight.position.set(6.5 + 1.85, 1.45, -4.8 + 0.35);
  const teaWarmLight = new THREE.PointLight(0xffcf7d, 2.2, 13, 1.6);
  teaWarmLight.position.set(6.5 - 0.9, 2.9, -4.8 + 1.45);
  root.add(hearthLight, teaWarmLight);

  // 3.2 沿路铁艺风灯（H.createWroughtIronLamp）与古旧石灯笼（H.createStoneLantern）
  const ironLamps = [];
  [
    { x: 2.9, z: -2.95, h: 4.1, doubleHead: true, color: 0xffcf7d, withLight: true },
    { x: -4.2, z: -3.2, h: 3.9, doubleHead: false, color: 0xffd28a, withLight: true },
    { x: 21.8, z: -2.85, h: 4.2, doubleHead: false, color: 0x93c5fd, withLight: true },
  ].forEach((cfg) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: cfg.h,
      doubleHead: cfg.doubleHead,
      color: cfg.color,
      withLight: cfg.withLight,
    });
    lamp.group.position.set(cfg.x, 0, cfg.z);
    root.add(lamp.group);
    ironLamps.push(lamp);
  });

  const stoneLanterns = [];
  [
    { x: -21.8, z: -2.9, h: 1.7, color: 0xffcf7d, withLight: true },
    { x: -12.1, z: -3.3, h: 1.6, color: 0xffd27d, withLight: false },
    { x: -6.2, z: -3.4, h: 1.65, color: 0xbae6fd, withLight: false },
    { x: 14.5, z: -3.2, h: 1.68, color: 0xffcf7d, withLight: true },
    { x: -16.5, z: 3.45, h: 1.5, color: 0xffd27d, withLight: false },
  ].forEach((cfg) => {
    const sl = H.createStoneLantern(tracker, {
      height: cfg.h,
      color: cfg.color,
      withLight: cfg.withLight,
    });
    sl.group.position.set(cfg.x, 0, cfg.z);
    root.add(sl.group);
    stoneLanterns.push(sl);
  });

  // 3.3 官道上空斜射清冷晨光/暮光体积光柱（H.createVolumetricShaft）
  const shafts = [];
  [
    { x: -13.5, y: 7.4, z: -4.2, topR: 1.1, botR: 3.6, h: 16.5, rz: -0.26, rx: 0.24 },
    { x: -1.5, y: 7.8, z: -5.4, topR: 1.25, botR: 4.1, h: 17.5, rz: -0.22, rx: 0.26 },
    { x: 8.8, y: 7.6, z: -4.8, topR: 1.15, botR: 3.8, h: 17.0, rz: -0.25, rx: 0.24 },
    { x: 19.2, y: 7.4, z: -4.5, topR: 1.0, botR: 3.4, h: 16.2, rz: -0.28, rx: 0.22 },
  ].forEach((sc) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: sc.topR,
      botR: sc.botR,
      height: sc.h,
      color: 0xe6f2ff,
      opacity: 0.16,
    });
    sh.mesh.position.set(sc.x, sc.y, sc.z);
    sh.mesh.rotation.set(sc.rx, 0, sc.rz);
    root.add(sh.mesh);
    shafts.push(sh);
  });

  // 3.4 驿站烟囱袅袅炊烟 + 热茶蒸汽粒子系统
  const smokeGroup = new THREE.Group();
  root.add(smokeGroup);
  const chimneyOrigin = new THREE.Vector3(6.5 + 1.85 + 0.28, 6.32, -4.8 - 0.55 - 0.34);
  const smokePuffs = [];
  for (let i = 0; i < 26; i++) {
    const mat = tracker.mat(new THREE.SpriteMaterial({
      map: smokePuffTex,
      color: 0xebe6df,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mat);
    smokeGroup.add(sp);
    smokePuffs.push({
      sp,
      mat,
      life: i / 26,
      driftSeed: i * 1.37,
    });
  }

  // 茶壶与茶杯升起的细腻热茶蒸汽
  const steamOrigin = new THREE.Vector3(6.5 - 1.35 - 0.35, 1.38, -4.8 + 0.52);
  const teaSteamPuffs = [];
  for (let i = 0; i < 12; i++) {
    const mat = tracker.mat(new THREE.SpriteMaterial({
      map: smokePuffTex,
      color: 0xfff8eb,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mat);
    smokeGroup.add(sp);
    teaSteamPuffs.push({
      sp,
      mat,
      life: i / 12,
      seed: i * 2.1,
    });
  }

  // =========================================================================
  // PASS 4 · 创意化（Signature Innovations & 4+ Deep Micro-Interactions）
  // =========================================================================

  // --- 创意亮点① 专属特效对象：拨旺炭炉爆出的暖橙火星与浓郁茶香金雾 ---
  let hearthBoost = 0.0;
  let hearthInteractCount = 0;
  const sparkCount = 36;
  const sparkParticles = [];
  const sparkGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  for (let i = 0; i < sparkCount; i++) {
    const sm = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xffe082 : 0xff7b29,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(sparkGeo, sm);
    m.visible = false;
    root.add(m);
    sparkParticles.push({
      mesh: m,
      mat: sm,
      vx: 0, vy: 0, vz: 0,
      life: 0,
      maxLife: 1.0,
    });
  }
  const teaAromaHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffc069,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const teaAromaHalo = new THREE.Sprite(teaAromaHaloMat);
  teaAromaHalo.position.set(6.5, 2.2, -4.1);
  teaAromaHalo.scale.set(6.2, 4.2, 1);
  root.add(teaAromaHalo);

  function burstHearthSparks() {
    hearthBoost = 1.0;
    const ox = 6.5 + 1.85;
    const oy = 1.05;
    const oz = -4.8 - 0.15;
    for (let i = 0; i < sparkCount; i++) {
      const p = sparkParticles[i];
      p.mesh.position.set(ox + (Math.random() - 0.5) * 0.65, oy + Math.random() * 0.3, oz + (Math.random() - 0.5) * 0.4);
      p.vx = (Math.random() - 0.5) * 2.2;
      p.vy = 1.6 + Math.random() * 2.6;
      p.vz = 0.2 + Math.random() * 1.4;
      p.life = 0.001;
      p.maxLife = 1.0 + Math.random() * 1.1;
      p.mesh.visible = true;
    }
  }

  // --- 创意亮点② 专属特效对象：北境古石里程碑·3D 行途星盘光弧 ---
  const astrolabeGroup = new THREE.Group();
  astrolabeGroup.position.set(-8.5, 4.35, -3.95);
  astrolabeGroup.visible = false;
  root.add(astrolabeGroup);

  let astrolabeActive = false;
  let astrolabeOpen = 0.0;
  let astrolabePulse = 0.0;

  // 旋转星盘双光环
  const astroRingMat1 = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astroRingMat2 = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astroRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.65, 0.032, 10, 48)), astroRingMat1);
  astroRingOuter.rotation.x = Math.PI * 0.38;
  const astroRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.72, 0.025, 10, 36)), astroRingMat2);
  astroRingInner.rotation.x = -Math.PI * 0.28;
  astrolabeGroup.add(astroRingOuter, astroRingInner);

  // 四大行途节点（维斯特利亚 → 王都 → 澄岚 → 赫兰）+ 3 条 3D 发光高拱光弧
  const routeNodes = [
    { name: '维斯特利亚', pos: new THREE.Vector3(-2.6, -0.35, 0.2), col: 0xfbbf24 },
    { name: '王都', pos: new THREE.Vector3(-0.9, 0.35, -0.25), col: 0xfde68a },
    { name: '澄岚', pos: new THREE.Vector3(0.85, 0.15, 0.28), col: 0x34d399 },
    { name: '赫兰', pos: new THREE.Vector3(2.65, 0.78, -0.15), col: 0x7dd3fc },
  ];
  const routeOrbs = [];
  routeNodes.forEach((nd) => {
    const om = tracker.mat(new THREE.MeshBasicMaterial({
      color: nd.col,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const orb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 1)), om);
    orb.position.copy(nd.pos);
    const halo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: nd.col,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    halo.position.copy(nd.pos);
    halo.scale.set(1.15, 1.15, 1);
    astrolabeGroup.add(orb, halo);
    routeOrbs.push({ orb, halo, basePos: nd.pos.clone() });
  });

  // 自定义流光 Shader 连接 3 段 3D 立体拱形光弧
  const arcShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColorA: { value: new THREE.Color(0xfde68a) },
      uColorB: { value: new THREE.Color(0x7dd3fc) },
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
      uniform float uOpacity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float pulse = exp(-pow(fract(vUv.x - uTime * 0.55) - 0.5, 2.0) * 28.0);
        vec3 col = mix(uColorA, uColorB, vUv.x) * (0.9 + pulse * 1.45);
        float alpha = (0.42 + pulse * 0.58) * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  for (let i = 0; i < routeNodes.length - 1; i++) {
    const a = routeNodes[i].pos;
    const b = routeNodes[i + 1].pos;
    const mid = a.clone().lerp(b, 0.5);
    mid.y += 0.95;
    mid.z += (i % 2 === 0 ? 0.35 : -0.35);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const tubeGeo = tracker.geo(new THREE.TubeGeometry(curve, 24, 0.036, 8, false));
    const tube = new THREE.Mesh(tubeGeo, arcShaderMat);
    astrolabeGroup.add(tube);
  }
  // 里程碑星盘专属冰蓝点光源
  const astroLight = new THREE.PointLight(0x7dd3fc, 0, 14, 1.5);
  astroLight.position.set(-8.5, 4.4, -3.6);
  root.add(astroLight);

  // --- 微交互③ 专属特效：拴马桩铜铃摆动与 3 道金色声波扩散光环 ---
  let bellAngle = 0;
  let bellVel = 0;
  const bellWaves = [];
  for (let i = 0; i < 3; i++) {
    const wm = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const wMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.18, 0.25, 28)), wm);
    wMesh.position.set(11.8 + 0.32, 1.85, -3.2 + 0.24);
    wMesh.visible = false;
    root.add(wMesh);
    bellWaves.push({ mesh: wMesh, mat: wm, age: -1 });
  }
  function triggerBellChime() {
    bellVel = 5.4;
    bellWaves.forEach((bw, idx) => {
      bw.age = -idx * 0.16;
      bw.mesh.visible = true;
    });
  }

  // --- 微交互④ 专属特效：「眷寒渔」雪堆墨迹渐现 + 28 颗冰晶闪光粒子 ---
  let snowInkTarget = 0.0;
  let snowInkProgress = 0.0;
  let snowInkShimmer = 0.0;
  const frostCrystals = [];
  for (let i = 0; i < 28; i++) {
    const fm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.leafSprite('crystal'),
      color: i % 2 === 0 ? 0xbae6fd : 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(fm);
    sp.visible = false;
    root.add(sp);
    frostCrystals.push({ sp, mat: fm, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.2 });
  }
  function burstSnowCalligraphy() {
    snowInkTarget = 1.0;
    snowInkShimmer = 1.0;
    if (snowInkProgress >= 0.98) snowInkProgress = 0.12; // 再次互动时如重描墨锋再现
    for (let i = 0; i < frostCrystals.length; i++) {
      const c = frostCrystals[i];
      c.sp.position.set(-14.2 + (Math.random() - 0.5) * 2.2, 0.85 + Math.random() * 0.35, -2.1 + (Math.random() - 0.5) * 0.8);
      c.vx = (Math.random() - 0.5) * 0.65;
      c.vy = 0.55 + Math.random() * 0.95;
      c.vz = (Math.random() - 0.5) * 0.5;
      c.life = 0.001;
      c.maxLife = 1.1 + Math.random() * 1.0;
      c.sp.scale.setScalar(0.24 + Math.random() * 0.22);
      c.sp.visible = true;
    }
  }

  // 4 个微交互地面引导光环 + 交互清单（严格落在 walkBounds 内）
  const interMarkers = [];
  const interactSpecs = [
    {
      id: 'teahouse_hearth',
      label: '拨旺驿站炭炉·品热茶烤饼',
      prompt: '按 [E] 拨旺驿站茶棚炭炉·温一壶热茶',
      x: 6.5,
      z: -1.8,
      radius: 2.3,
      markerColor: 0xffa94d,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        hearthInteractCount++;
        burstHearthSparks();
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xffa94d, intensity: 6.2, x: 6.5, y: 3.2, z: -3.5 });
        const lines = [
          '拨旺赤红炭火，粗陶茶壶立刻咕嘟沸腾——热茶与焦香麦饼的暖意驱散了北境冻土的凛冽寒风。',
          '火星沿着烟囱跃上雪空，驿站老茶棚的烤饼香气四溢：“再远的北境路，歇口热茶便能继续走下去。”',
          '暖橙炭光映亮檐下冰凌，手心捧着滚烫粗陶杯，连眉梢沾染的雪霜也悄悄融化了。',
        ];
        notify(lines[(hearthInteractCount - 1) % lines.length], 4400);
      },
    },
    {
      id: 'milestone_astrolabe',
      label: '轻触古石里程碑·展开北境星盘',
      prompt: '按 [E] 轻触北境古石里程碑·展开3D行途星盘',
      x: -8.5,
      z: -1.6,
      radius: 2.3,
      markerColor: 0x7dd3fc,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        astrolabeActive = true;
        astrolabePulse = 1.0;
        astrolabeGroup.visible = true;
        playSfx('magic');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.4, x: -8.5, y: 4.5, z: -3.6 });
        notify('风化界碑骤然亮起蓝金星纹，半空绽开北境行途星盘：维斯特利亚 → 王都 → 澄岚 → 赫兰，一路风霜皆化作流光星弧。', 4800);
      },
    },
    {
      id: 'hitching_post_bell',
      label: '摇响拴马桩防风铜铃',
      prompt: '按 [E] 轻拨拴马桩防风铜铃',
      x: 11.8,
      z: -1.5,
      radius: 2.2,
      markerColor: 0xfde047,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        triggerBellChime();
        playSfx('bell');
        triggerAtmospherePulse({ color: 0xfde047, intensity: 4.2, x: 11.8, y: 2.6, z: -2.8 });
        notify('清越的黄铜铃声荡过冻原白桦林，金色涟漪轻轻震落木檐积雪，为风雪夜归人指引驿站的方向。', 4000);
      },
    },
    {
      id: 'snow_calligraphy',
      label: '在洁白雪堆写下「眷寒渔」',
      prompt: '按 [E] 以白桦枝在雪堆写下「眷寒渔」三字',
      x: -14.2,
      z: -1.4,
      radius: 2.2,
      markerColor: 0xbae6fd,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        burstSnowCalligraphy();
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.8, x: -14.2, y: 2.2, z: -2.2 });
        notify('雪面上浮现淡蓝冰晶勾勒的「眷寒渔」三字——辞别旧日姓氏，从此只作悠闲行旅的北境过客。', 4500);
      },
    },
  ];

  const interactables = interactSpecs.map((spec) => {
    const mk = H.createFloorMarker(tracker, { color: spec.markerColor, radius: 0.72, isPortal: false });
    mk.group.position.set(spec.x, 0, spec.z);
    root.add(mk.group);
    interMarkers.push(mk);
    return {
      id: spec.id,
      label: spec.label,
      prompt: spec.prompt,
      x: spec.x,
      z: spec.z,
      radius: spec.radius,
      onInteract: spec.onInteract,
    };
  });

  // =========================================================================
  // 6 个出口传送门精准映射（100% 同步 world-map-registry.js connections）
  // =========================================================================
  const portalOverrides = {
    town: { x: -23.0, z: 1.8, spawnX: -20.8, spawnZ: 1.5, color: 0xf59e0b },
    market: { x: -22.6, z: -0.2, spawnX: -20.4, spawnZ: 0.0, color: 0xfbbf24 },
    graveyard_manor: { x: -20.2, z: -1.9, spawnX: -18.8, spawnZ: -0.7, color: 0x94a3b8 },
    manor_escape_night: { x: -23.2, z: -1.8, spawnX: -21.0, spawnZ: -1.2, color: 0x7dd3fc },
    chenglan_town: { x: -1.5, z: -2.1, spawnX: -1.5, spawnZ: -0.4, color: 0x34d399 },
    northwind_tavern: { x: 22.8, z: 0.4, spawnX: 20.6, spawnZ: 0.5, color: 0x60a5fa },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0.0, 0.7];

  // =========================================================================
  // 实时昼夜 / 天气 / 粒子 / 微交互动画主循环 update(dt, elapsed, env)
  // =========================================================================
  const cDawnFar = new THREE.Color(0x52739e);
  const cDuskFar = new THREE.Color(0x6d4a64);
  const cNightFar = new THREE.Color(0x182746);
  const cSnowDawn = new THREE.Color(0xeef6ff);
  const cSnowDusk = new THREE.Color(0xffd7ba);
  const cSnowNight = new THREE.Color(0x6b85b3);
  const tmpMtnCol = new THREE.Color();
  const tmpSnowCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const clampDt = Math.min(dt, 0.08);
    const wind = env.windStrength || 0.3;
    const dusk = env.duskFactor || 0;
    const night = env.nightFactor || 0;
    const sun = env.sunFactor || 0;
    const flash = env.lightningFlash || 0;

    // 1. 远景雪山与山岚云雾色温随昼夜与闪电实时响应
    tmpMtnCol.copy(cDawnFar).lerp(cDuskFar, dusk * 0.85).lerp(cNightFar, night * 0.9);
    if (flash > 0.05) tmpMtnCol.lerp(cSnowDawn, flash * 0.45);
    mtnRockFarMat.color.copy(tmpMtnCol);
    mtnRockMidMat.color.copy(tmpMtnCol).multiplyScalar(0.84);

    tmpSnowCol.copy(cSnowDawn).lerp(cSnowDusk, dusk * 0.72).lerp(cSnowNight, night * 0.82);
    if (flash > 0.05) tmpSnowCol.lerp(cSnowDawn, flash * 0.55);
    mtnSnowCapMat.color.copy(tmpSnowCol);

    cloudBandMat.color.copy(tmpSnowCol);
    cloudBandMat.opacity = (0.26 + (env.fogDensity || 0) * 0.26) * (1.0 - night * 0.22);
    for (const cb of cloudBands) {
      cb.sp.position.x = ((cb.baseX + elapsed * cb.speed * (0.7 + wind * 1.6) + 84) % 168) - 84;
    }

    // 2. 体积晨光/暮光/月光柱响应昼夜与天气
    const shaftCol = dusk > 0.4 ? 0xffc68a : night > 0.45 ? 0x93c5fd : 0xf2f8ff;
    const shaftOp = Math.max(
      0.04,
      (0.14 + sun * 0.09 + dusk * 0.1 + night * 0.05 + flash * 0.22) * (1.0 - (env.fogDensity || 0) * 0.45)
    );
    for (const sh of shafts) sh.setState(shaftCol, shaftOp, elapsed);

    // 3. 沿路铁艺灯、石灯笼、牌坊灯笼、茶棚风灯与暖窗联动
    for (const l of ironLamps) l.update(elapsed, env);
    for (const sl of stoneLanterns) sl.update(elapsed, env);

    const nightWarm = 0.45 + dusk * 0.65 + night * 0.95 + (env.fogDensity || 0) * 0.35;
    warmWinMat.emissiveIntensity = 0.65 + nightWarm * 0.85 + hearthBoost * 0.6;
    for (const am of archLanternMats) {
      am.emissiveIntensity = 0.85 + nightWarm * 1.15 + Math.sin(elapsed * 4.2) * 0.12;
    }
    for (const el of eaveLanterns) {
      const sway = Math.sin(elapsed * (2.2 + wind * 3.1) + el.phase) * (0.04 + wind * 0.14);
      el.group.rotation.z = sway;
      const fl = 0.93 + 0.07 * Math.sin(elapsed * 7.8 + el.phase);
      el.glassMat.emissiveIntensity = (1.1 + nightWarm * 1.2 + hearthBoost * 0.4) * fl;
      el.haloMat.opacity = Math.min(0.92, (0.34 + nightWarm * 0.34) * fl);
    }

    // 茶棚挡风帆帘与北境哨旗随风鼓动
    curtainGroup.rotation.z = 0.04 + Math.sin(elapsed * (2.4 + wind * 3.2)) * (0.04 + wind * 0.13);
    northBanner.rotation.z = Math.sin(elapsed * (3.0 + wind * 3.5)) * (0.05 + wind * 0.16);

    // 4. 白桦林、雪松林与霜雪芒草随风摆动
    for (const t of trees) t.update(elapsed, env);
    frostMeadow.update(elapsed, env);

    // 5. 创意亮点①：驿站炭炉火焰、暖光、火星与袅袅炊烟/茶雾
    hearthBoost = Math.max(0, hearthBoost - clampDt * 0.24);
    const fireScale = 1.0 + hearthBoost * 1.25;
    hearthFlames.forEach((f, idx) => {
      f.scale.set(
        (0.9 + 0.18 * Math.sin(elapsed * 12.2 + idx * 1.9)) * (1 + hearthBoost * 0.45),
        (0.85 + 0.32 * Math.sin(elapsed * 15.1 + idx * 1.4)) * fireScale,
        0.9 + 0.16 * Math.cos(elapsed * 11.3 + idx)
      );
    });
    emberMat.emissiveIntensity = 1.6 + Math.sin(elapsed * 6.5) * 0.3 + hearthBoost * 2.4;
    hearthLight.intensity = (3.2 + nightWarm * 1.3 + Math.sin(elapsed * 13.5) * 0.45) * (1.0 + hearthBoost * 1.15);
    teaWarmLight.intensity = 1.6 + nightWarm * 1.2 + hearthBoost * 1.8;
    teaAromaHaloMat.opacity = hearthBoost * 0.42 * (0.85 + 0.15 * Math.sin(elapsed * 5.0));

    // 炊烟粒子持续升腾并受风力斜飘
    const smokeSpeed = 0.24 + hearthBoost * 0.28;
    for (const sf of smokePuffs) {
      sf.life = (sf.life + clampDt * smokeSpeed) % 1.0;
      const t = sf.life;
      const windPush = (0.8 + wind * 3.2) * t * t;
      sf.sp.position.set(
        chimneyOrigin.x - windPush + Math.sin(elapsed * 1.6 + sf.driftSeed) * (0.18 + t * 0.55),
        chimneyOrigin.y + t * (4.6 + hearthBoost * 1.8),
        chimneyOrigin.z + Math.cos(elapsed * 1.3 + sf.driftSeed) * (0.15 + t * 0.4)
      );
      const sc = (0.48 + t * (2.35 + hearthBoost * 0.95));
      sf.sp.scale.set(sc, sc * 0.92, 1);
      const fade = Math.sin(t * Math.PI);
      sf.mat.opacity = fade * (0.34 + hearthBoost * 0.22);
      sf.mat.color.setHex(hearthBoost > 0.25 ? 0xffe8cc : (night > 0.5 ? 0x94a3b8 : 0xebe8e4));
    }

    // 热茶壶口白气
    for (const ts of teaSteamPuffs) {
      ts.life = (ts.life + clampDt * (0.42 + hearthBoost * 0.35)) % 1.0;
      const t = ts.life;
      ts.sp.position.set(
        steamOrigin.x + Math.sin(elapsed * 2.4 + ts.seed) * 0.12 - wind * t * 0.25,
        steamOrigin.y + t * (0.95 + hearthBoost * 0.55),
        steamOrigin.z + Math.cos(elapsed * 2.1 + ts.seed) * 0.08
      );
      const sc = 0.18 + t * (0.42 + hearthBoost * 0.28);
      ts.sp.scale.set(sc, sc, 1);
      ts.mat.opacity = Math.sin(t * Math.PI) * (0.24 + hearthBoost * 0.28);
    }

    // 炭炉火星飞溅更新
    for (const p of sparkParticles) {
      if (p.life <= 0) continue;
      p.life += clampDt;
      if (p.life >= p.maxLife) {
        p.life = 0;
        p.mesh.visible = false;
        continue;
      }
      const frac = p.life / p.maxLife;
      p.mesh.position.x += (p.vx - wind * 0.9) * clampDt;
      p.mesh.position.y += p.vy * clampDt;
      p.mesh.position.z += p.vz * clampDt;
      p.vy -= 1.6 * clampDt;
      p.mesh.rotation.x += clampDt * 6;
      p.mesh.rotation.y += clampDt * 8;
      p.mat.opacity = (1.0 - frac) * 0.95;
    }

    // 6. 创意亮点②：古石里程碑·3D 行途星盘光弧动画
    if (astrolabeActive) {
      astrolabeOpen = Math.min(1.0, astrolabeOpen + clampDt * 1.45);
    }
    astrolabePulse = Math.max(0, astrolabePulse - clampDt * 0.55);
    msRuneMat.emissiveIntensity = astrolabeActive
      ? (0.95 + Math.sin(elapsed * 3.4) * 0.25 + astrolabePulse * 1.4)
      : (0.14 + night * 0.22);
    msGemMat.emissiveIntensity = astrolabeActive
      ? (2.2 + Math.sin(elapsed * 4.5) * 0.4 + astrolabePulse * 1.5)
      : (0.65 + night * 0.45);
    msGem.rotation.y = elapsed * (astrolabeActive ? 2.4 : 0.7);
    msGem.position.y = 3.55 + Math.sin(elapsed * 2.2) * 0.08;

    if (astrolabeOpen > 0.005) {
      const ease = 1.0 - Math.pow(1.0 - astrolabeOpen, 3);
      astrolabeGroup.scale.setScalar(0.15 + ease * 0.85);
      astrolabeGroup.position.y = 4.15 + ease * 0.65 + Math.sin(elapsed * 1.4) * 0.1;
      astroRingOuter.rotation.z = elapsed * 0.52;
      astroRingInner.rotation.y = -elapsed * 0.78;
      astroRingMat1.opacity = (0.55 + astrolabePulse * 0.35) * ease;
      astroRingMat2.opacity = (0.48 + astrolabePulse * 0.35) * ease;
      arcShaderMat.uniforms.uTime.value = elapsed;
      arcShaderMat.uniforms.uOpacity.value = ease * (0.82 + astrolabePulse * 0.18);
      routeOrbs.forEach((ro, i) => {
        ro.orb.position.y = ro.basePos.y + Math.sin(elapsed * 2.6 + i * 1.2) * 0.09;
        ro.orb.rotation.y = elapsed * 2.2 + i;
        ro.halo.position.y = ro.orb.position.y;
        const hScale = 1.05 + 0.25 * Math.sin(elapsed * 3.8 - i * 0.9) + astrolabePulse * 0.45;
        ro.halo.scale.set(hScale, hScale, 1);
      });
      astroLight.intensity = (2.6 + astrolabePulse * 3.0) * ease;
    }

    // 7. 微交互③：拴马桩防风铜铃阻尼物理摆动 + 金色音波光环
    const ambientWindForce = Math.sin(elapsed * (2.6 + wind * 3.0)) * (0.35 + wind * 0.85);
    const accel = -14.5 * bellAngle - 1.35 * bellVel + ambientWindForce;
    bellVel += accel * clampDt;
    bellAngle += bellVel * clampDt;
    bellPivot.rotation.z = THREE.MathUtils.clamp(bellAngle, -0.95, 0.95);

    for (const bw of bellWaves) {
      if (!bw.mesh.visible) continue;
      bw.age += clampDt;
      if (bw.age < 0) continue;
      if (bw.age > 1.35) {
        bw.mesh.visible = false;
        bw.mat.opacity = 0;
        continue;
      }
      const f = bw.age / 1.35;
      const sc = 0.6 + f * 7.8;
      bw.mesh.scale.setScalar(sc);
      bw.mat.opacity = (1.0 - f) * 0.68;
    }

    // 8. 微交互④：「眷寒渔」雪堆冰晶墨名渐现 + 冰晶粒子上升
    if (snowInkProgress < snowInkTarget) {
      snowInkProgress = Math.min(snowInkTarget, snowInkProgress + clampDt * 0.58);
    }
    snowInkShimmer = Math.max(0, snowInkShimmer - clampDt * 0.42);
    snowInkMat.uniforms.uProgress.value = snowInkProgress;
    snowInkMat.uniforms.uTime.value = elapsed;
    snowInkMat.uniforms.uShimmer.value = snowInkShimmer;
    birchTwig.rotation.z = -0.34 + Math.sin(elapsed * 6.5) * (snowInkProgress < snowInkTarget ? 0.14 : 0.01);

    for (const c of frostCrystals) {
      if (c.life <= 0) continue;
      c.life += clampDt;
      if (c.life >= c.maxLife) {
        c.life = 0;
        c.sp.visible = false;
        continue;
      }
      const f = c.life / c.maxLife;
      c.sp.position.x += c.vx * clampDt;
      c.sp.position.y += c.vy * clampDt;
      c.sp.position.z += c.vz * clampDt;
      c.mat.opacity = Math.sin(f * Math.PI) * 0.92;
    }

    // 9. 所有地面微交互光环与 6 个传送门光环脉动
    for (const mk of interMarkers) mk.update(elapsed);
    for (const pm of portalMarkers) pm.update(elapsed);
  }

  // =========================================================================
  // PASS 5 · 检查（资源零泄漏清理：仅释放本场景自建/克隆资源，不碰共享 worldTex）
  // =========================================================================
  function dispose() {
    tracker.dispose();
    root.clear();
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["road"] = { SCENE_META: SCENE_META, buildScene: buildScene };
})(window);
