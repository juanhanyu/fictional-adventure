/**
 * world-helpers.js
 * Cinema-grade Ultra-Detailed HD-2D procedural geometry, volumetric shader,
 * dynamic lighting, and micro-interaction builders shared by all 45 scene modules.
 */

export function createWorldHelpers(THREE, texLib, worldTex) {
  function createTracker() {
    const geos = [];
    const mats = [];
    const texs = [];
    return {
      geo(g) { geos.push(g); return g; },
      mat(m) { mats.push(m); return m; },
      tex(t) { texs.push(t); return t; },
      mesh(g, m) {
        geos.push(g);
        mats.push(m);
        return new THREE.Mesh(g, m);
      },
      dispose() {
        for (const g of geos) { try { g.dispose(); } catch (_) {} }
        for (const m of mats) { try { m.dispose(); } catch (_) {} }
        for (const t of texs) { try { t.dispose(); } catch (_) {} }
        geos.length = 0; mats.length = 0; texs.length = 0;
      },
    };
  }

  /**
   * Volumetric Diagonal God-Ray Shaft (additive Fresnel-softened ShaderMaterial)
   * Reacts live to time of day & intensity!
   */
  function createVolumetricShaft(tracker, {
    topR = 0.7,
    botR = 2.6,
    height = 13,
    color = 0xffe4b8,
    opacity = 0.24,
  } = {}) {
    const geo = tracker.geo(new THREE.CylinderGeometry(topR, botR, height, 18, 1, true));
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormalV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          vec3 V = normalize(vViewPos);
          float fresnel = pow(abs(dot(normalize(vNormalV), V)), 2.0);
          float vFade = smoothstep(0.0, 0.36, vUv.y) * smoothstep(1.0, 0.64, vUv.y);
          float rays = 0.72 + 0.28 * sin(vUv.x * 37.699 + uTime * 0.45) * sin(vUv.x * 18.849 - uTime * 0.3);
          float dust = 0.85 + 0.15 * sin(vUv.y * 14.0 - uTime * 0.8 + vUv.x * 12.0);
          float alpha = fresnel * vFade * rays * dust * uOpacity * 0.78;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    return {
      mesh,
      setState(colHex, op, elapsed) {
        if (colHex !== undefined) mat.uniforms.uColor.value.set(colHex);
        if (op !== undefined) mat.uniforms.uOpacity.value = op;
        if (elapsed !== undefined) mat.uniforms.uTime.value = elapsed;
      },
    };
  }

  /**
   * Towering Gothic Lancet Stained-Glass Window + Recessed Stone Frame + Volumetric Shaft
   */
  function createGothicWindow(tracker, {
    width = 2.6,
    height = 6.2,
    theme = 'cobalt',
    shaft = true,
    shaftAngleX = 0.48,
    shaftAngleZ = 0.22,
    frameColor = 0xcbd5e1,
  } = {}) {
    const g = new THREE.Group();
    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: frameColor,
      roughness: 0.62,
      metalness: 0.08,
    }));
    const glassTex = worldTex.stainedGlass(theme);
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: glassTex,
      emissiveMap: glassTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 1.35,
      roughness: 0.16,
      metalness: 0.08,
    }));

    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, height)), glassMat);
    g.add(pane);

    // Side stone jambs + sill + Gothic pointed hood
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.28, height + 0.3, 0.36));
    const jL = new THREE.Mesh(jambGeo, stoneMat);
    jL.position.set(-width * 0.5 - 0.12, 0, 0.08);
    const jR = jL.clone();
    jR.position.x = width * 0.5 + 0.12;
    g.add(jL, jR);

    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.72, 0.26, 0.52)), stoneMat);
    sill.position.set(0, -height * 0.5 - 0.1, 0.14);
    g.add(sill);

    // Pointed arch crown
    const archTop = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(width * 0.52, 0.16, 10, 20, Math.PI)),
      stoneMat
    );
    archTop.position.set(0, height * 0.5 - 0.05, 0.12);
    g.add(archTop);

    // Inner cross tracery
    const vBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, height, 0.14)), stoneMat);
    vBar.position.z = 0.06;
    g.add(vBar);

    let shaftHandle = null;
    if (shaft) {
      shaftHandle = createVolumetricShaft(tracker, {
        topR: width * 0.42,
        botR: width * 0.96,
        height: height * 1.95,
        color: theme === 'crimson' ? 0xffb878 : theme === 'frost' ? 0xbae6fd : 0xc7d2fe,
        opacity: 0.22,
      });
      shaftHandle.mesh.position.set(Math.sin(shaftAngleZ) * 2.5, -height * 0.35, height * 0.58);
      shaftHandle.mesh.rotation.set(shaftAngleX, 0, shaftAngleZ);
      g.add(shaftHandle.mesh);
    }

    return {
      group: g,
      glassMat,
      shaft: shaftHandle,
      update(elapsed, env) {
        const sunBoost = 0.9 + env.sunFactor * 0.75 + env.duskFactor * 0.55 + env.lightningFlash * 1.8;
        glassMat.emissiveIntensity = 0.85 + sunBoost * 0.55;
        if (shaftHandle) {
          const shaftCol = env.duskFactor > 0.45
            ? 0xffb67a
            : env.nightFactor > 0.5
              ? (theme === 'crimson' ? 0xc084fc : 0x7dd3fc)
              : 0xfff0d4;
          const op = (0.14 + env.sunFactor * 0.14 + env.duskFactor * 0.16 + env.nightFactor * 0.09 + env.lightningFlash * 0.25);
          shaftHandle.setState(shaftCol, op, elapsed);
        }
      },
    };
  }

  /**
   * Circular Gothic Rose Window + Halo Shaft (Cathedral & Chapel Showstopper!)
   */
  function createRoseWindow(tracker, { radius = 2.6, theme = 'cobalt' } = {}) {
    const g = new THREE.Group();
    const tex = worldTex.roseWindow(theme);
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 1.5,
      transparent: true,
      roughness: 0.15,
    }));
    const disc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(radius, 36)), mat);
    g.add(disc);
    const rim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius + 0.12, 0.2, 12, 36)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55, metalness: 0.1 }))
    );
    g.add(rim);
    const shaft = createVolumetricShaft(tracker, {
      topR: radius * 0.55,
      botR: radius * 1.35,
      height: 15,
      color: 0xffe4b5,
      opacity: 0.24,
    });
    shaft.mesh.position.set(0, -3.2, 5.4);
    shaft.mesh.rotation.set(0.55, 0, -0.15);
    g.add(shaft.mesh);
    return {
      group: g,
      update(elapsed, env) {
        mat.emissiveIntensity = 1.0 + env.sunFactor * 0.7 + env.duskFactor * 0.8 + env.lightningFlash * 1.6;
        const col = env.duskFactor > 0.4 ? 0xffc882 : env.nightFactor > 0.5 ? 0x93c5fd : 0xfff2cc;
        shaft.setState(col, 0.16 + env.duskFactor * 0.16 + env.sunFactor * 0.12 + env.nightFactor * 0.08, elapsed);
      },
    };
  }

  /**
   * European Wrought-Iron Streetlamp with glowing glass head, halo sprite & dynamic PointLight
   */
  function createWroughtIronLamp(tracker, {
    height = 4.2,
    doubleHead = false,
    color = 0xffcf7d,
    withLight = true,
  } = {}) {
    const g = new THREE.Group();
    const ironMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.42, metalness: 0.82 }));
    const base = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.24, 0.65, 8)), ironMat);
    base.position.y = 0.32;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.09, height, 8)), ironMat);
    pole.position.y = height * 0.5;
    g.add(base, pole);

    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff7dc,
      emissive: new THREE.Color(color),
      emissiveIntensity: 2.0,
      roughness: 0.12,
    }));

    const halos = [];
    const offsets = doubleHead ? [-0.46, 0.46] : [0];
    if (doubleHead) {
      const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.07, 0.07)), ironMat);
      bar.position.y = height - 0.18;
      g.add(bar);
    }
    offsets.forEach((ox) => {
      const head = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.11, 0.42, 6)), glassMat);
      head.position.set(ox, height + 0.12, 0);
      const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.22, 6)), ironMat);
      cap.position.set(ox, height + 0.42, 0);
      g.add(head, cap);

      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(ox, height + 0.14, 0);
      sp.scale.set(2.1, 2.1, 1);
      g.add(sp);
      halos.push(spMat);
    });

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(color, 2.2, 14, 1.7);
      light.position.set(0, height + 0.05, 0.25);
      g.add(light);
    }

    let forcedOn = false;
    return {
      group: g,
      setForcedOn(v) { forcedOn = !!v; },
      isForcedOn() { return forcedOn; },
      update(elapsed, env) {
        const flicker = 0.94 + 0.06 * Math.sin(elapsed * 7.2 + g.position.x * 1.7);
        const level = forcedOn ? 1.35 : (0.28 + env.duskFactor * 0.72 + env.nightFactor * 1.05 + env.fogDensity * 0.45);
        glassMat.emissiveIntensity = level * 2.1 * flicker;
        for (const hm of halos) hm.opacity = Math.min(0.95, level * 0.58 * flicker);
        if (light) light.intensity = level * 2.8 * flicker;
      },
    };
  }

  /**
   * Carved Garden / Forest / Cliffside Stone Lantern (matching the video's iconic lanterns!)
   */
  function createStoneLantern(tracker, { height = 1.65, color = 0xffd27d, withLight = false } = {}) {
    const g = new THREE.Group();
    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb9c0cc, roughness: 0.85, metalness: 0.05 }));
    const pedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.24, 0.54)), stoneMat);
    pedestal.position.y = 0.12;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.18, height * 0.45, 6)), stoneMat);
    shaft.position.y = 0.24 + height * 0.22;
    const tray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, 0.14, 0.5)), stoneMat);
    tray.position.y = height * 0.65;

    const coreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: new THREE.Color(color),
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.34, 0.28)), coreMat);
    core.position.y = height * 0.82;

    const roof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.46, 0.32, 4)), stoneMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.y = height * 1.06;
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.08, 8, 8)), stoneMat);
    finial.position.y = height * 1.24;

    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(spMat);
    halo.position.y = height * 0.82;
    halo.scale.set(1.75, 1.75, 1);

    g.add(pedestal, shaft, tray, core, roof, finial, halo);

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(color, 1.8, 9, 1.8);
      light.position.y = height * 0.86;
      g.add(light);
    }
    return {
      group: g,
      update(elapsed, env) {
        const fl = 0.93 + 0.07 * Math.sin(elapsed * 6.5 + g.position.x * 2.1);
        const lv = 0.35 + env.duskFactor * 0.7 + env.nightFactor * 1.0 + env.fogDensity * 0.4;
        coreMat.emissiveIntensity = lv * 2.2 * fl;
        spMat.opacity = Math.min(0.92, lv * 0.56 * fl);
        if (light) light.intensity = lv * 2.1 * fl;
      },
    };
  }

  /**
   * Lush Painterly HD-2D Botanical Tree (Alpha-tested leaf cluster cards + branching limbs!)
   * Eliminates low-poly balloon spheres across ALL 45 scenes at once!
   */
  function createStylizedTree(tracker, {
    style = 'mapleRed',
    scale = 1.0,
    seed = 1,
  } = {}) {
    const g = new THREE.Group();
    const styles = {
      mapleRed: { trunk: 0x3b261d, tint: 0xfff0ec, pine: false },
      mapleBlue: { trunk: 0x3a3448, tint: 0xeef5ff, pine: false },
      birch: { trunk: 0xe2e8f0, tint: 0xf7fde8, pine: false },
      cherry: { trunk: 0x452726, tint: 0xfff0f6, pine: false },
      oak: { trunk: 0x422d1e, tint: 0xecfce8, pine: false },
      snowPine: { trunk: 0x3b2a20, tint: 0xf0f8ff, pine: true },
    };
    const cfg = styles[style] || styles.mapleRed;
    const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: cfg.trunk, roughness: 0.9 }));

    const trunkH = (cfg.pine ? 5.8 : 4.5) * scale;
    const trunk = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.12 * scale, 0.30 * scale, trunkH, 8)),
      trunkMat
    );
    trunk.position.y = trunkH * 0.5;
    trunk.castShadow = true;
    g.add(trunk);

    // Branching boughs for natural botanical silhouette
    if (!cfg.pine) {
      [[-0.7, 3.3, 0.15, 0.45], [0.75, 3.5, -0.1, -0.48], [0.1, 3.8, 0.55, 0.25]].forEach(([bx, by, bz, rz]) => {
        const limb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06 * scale, 0.12 * scale, 1.8 * scale, 6)), trunkMat);
        limb.position.set(bx * scale, by * scale, bz * scale);
        limb.rotation.z = rz;
        g.add(limb);
      });
    }

    const canopy = new THREE.Group();
    g.add(canopy);

    const clusterTex = typeof worldTex.foliageCluster === 'function' ? worldTex.foliageCluster(style) : null;
    const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: clusterTex,
      color: cfg.tint,
      transparent: true,
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.82,
      metalness: 0.02,
    }));

    const cardGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
    if (cfg.pine) {
      // Multi-tiered crossed feathery pine bough cards (zero harsh paper cones!)
      for (let tier = 0; tier < 5; tier++) {
        const y = (1.85 + tier * 1.12) * scale;
        const w = (3.9 - tier * 0.58) * scale;
        const h = (2.1 - tier * 0.18) * scale;
        for (let a = 0; a < 3; a++) {
          const card = new THREE.Mesh(cardGeo, leafMat);
          card.position.set(((a - 1) * 0.12) * scale, y, ((a % 2) * 0.1) * scale);
          card.scale.set(w, h, 1);
          card.rotation.y = (a / 3) * Math.PI + seed * 0.5 + tier * 0.4;
          card.rotation.x = 0.08;
          canopy.add(card);
        }
      }
    } else {
      // Rich layered painterly leaf clusters around the upper boughs (like the reference video!)
      const clusters = [
        [0.0, 4.9, 0.25, 3.8, 3.0, 0.0],
        [-1.45, 4.3, 0.35, 3.1, 2.5, 0.25],
        [1.45, 4.4, 0.15, 3.2, 2.55, -0.22],
        [-0.65, 5.65, -0.25, 2.9, 2.4, 0.12],
        [0.85, 5.5, 0.45, 2.8, 2.35, -0.15],
        [0.0, 4.15, 0.95, 2.6, 2.1, 0.08],
        [-1.1, 4.85, -0.65, 2.8, 2.3, 0.42],
        [1.1, 4.75, -0.6, 2.75, 2.25, -0.38],
      ];
      clusters.forEach(([ox, oy, oz, cw, ch, rotY], idx) => {
        const c1 = new THREE.Mesh(cardGeo, leafMat);
        c1.position.set(ox * scale, oy * scale, oz * scale);
        c1.scale.set(cw * scale, ch * scale, 1);
        c1.rotation.y = rotY + ((idx + seed) % 3) * 0.18;
        const c2 = new THREE.Mesh(cardGeo, leafMat);
        c2.position.copy(c1.position);
        c2.scale.set(cw * 0.92 * scale, ch * 0.95 * scale, 1);
        c2.rotation.y = c1.rotation.y + Math.PI * 0.38;
        canopy.add(c1, c2);
      });
    }

    return {
      group: g,
      update(elapsed, env) {
        const w = 0.015 + (env.windStrength || 0.3) * 0.04;
        canopy.rotation.z = Math.sin(elapsed * (1.3 + (env.windStrength || 0.3) * 2.0) + seed * 1.9) * w;
        canopy.rotation.x = Math.cos(elapsed * 1.0 + seed) * w * 0.45;
      },
    };
  }

  /**
   * Painterly Alpha-Tested Soft Swaying Wildflower & Grass Meadow (Replaces spiky cones globally!)
   */
  function createWildflowerMeadow(tracker, {
    minX = -18, maxX = 18, minZ = -6, maxZ = 4,
    count = 420,
    grassColor = 0x3f7d3a,
    flowerColors = [0xfef08a, 0x93c5fd, 0xffffff, 0xc4b5fd],
    excludePath = null,
  } = {}) {
    const g = new THREE.Group();
    const grassHex = '#' + new THREE.Color(grassColor).getHexString();
    const primaryFlHex = '#' + new THREE.Color(flowerColors[0] || 0xfef08a).getHexString();
    const tuftTex = typeof worldTex.wildflowerTuft === 'function'
      ? worldTex.wildflowerTuft(primaryFlHex, grassHex)
      : null;

    // Crossed billboard quad geometry for soft natural grass/flower clusters from every angle
    const q1 = new THREE.PlaneGeometry(0.68, 0.56);
    q1.translate(0, 0.27, 0);
    const q2 = q1.clone();
    q2.rotateY(Math.PI * 0.46);
    const pos1 = q1.attributes.position.array;
    const pos2 = q2.attributes.position.array;
    const uv1 = q1.attributes.uv.array;
    const uv2 = q2.attributes.uv.array;
    const idx1 = q1.index.array;
    const idx2 = q2.index.array;
    const mergedPos = new Float32Array(pos1.length + pos2.length);
    mergedPos.set(pos1, 0); mergedPos.set(pos2, pos1.length);
    const mergedUv = new Float32Array(uv1.length + uv2.length);
    mergedUv.set(uv1, 0); mergedUv.set(uv2, uv1.length);
    const vOff = q1.attributes.position.count;
    const mergedIdx = new Uint16Array(idx1.length + idx2.length);
    mergedIdx.set(idx1, 0);
    for (let i = 0; i < idx2.length; i++) mergedIdx[idx1.length + i] = idx2[i] + vOff;
    q1.dispose(); q2.dispose();

    const tuftGeo = tracker.geo(new THREE.BufferGeometry());
    tuftGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    tuftGeo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
    tuftGeo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
    tuftGeo.computeVertexNormals();

    const tuftMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tuftTex,
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.34,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0.0,
    }));

    const instCount = Math.min(count, 420);
    const mesh = new THREE.InstancedMesh(tuftGeo, tuftMat, instCount);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let placed = 0;
    let s = 48271;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    for (let i = 0; i < instCount * 2 && placed < instCount; i++) {
      const x = minX + rnd() * (maxX - minX);
      const z = minZ + rnd() * (maxZ - minZ);
      if (excludePath && excludePath(x, z)) continue;
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.08);
      const sc = 0.72 + rnd() * 0.68;
      dummy.scale.set(sc, sc * (0.78 + rnd() * 0.45), sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);
      // Gentle harmonious tint variation without garish neon spikes
      if (rnd() > 0.55) {
        col.setHex(flowerColors[Math.floor(rnd() * flowerColors.length)]).lerp(new THREE.Color(0xffffff), 0.58);
      } else {
        col.setHex(0xd8ebd0).offsetHSL((rnd() - 0.5) * 0.03, 0, (rnd() - 0.5) * 0.1);
      }
      mesh.setColorAt(placed, col);
      placed++;
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    g.add(mesh);

    return {
      group: g,
      update(elapsed, env) {
        const w = 0.02 + (env.windStrength || 0.3) * 0.05;
        g.rotation.z = Math.sin(elapsed * 2.0) * w * 0.28;
      },
    };
  }

  /**
   * Custom GLSL Animated Water / Pond / Canal / Ocean Plane
   * Features bank-edge depth occlusion, Fresnel sky sheen, multi-octave analytic wave sparkles,
   * dusk/night vertical warm lamp reflection columns, moonlight path, and rain/interactive ripples.
   */
  function createWaterPlane(tracker, {
    width = 30,
    depth = 16,
    deepColor = 0x0f2d52,
    shallowColor = 0x2563eb,
    moonPath = true,
  } = {}) {
    const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, 48, 24));
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: new THREE.Vector2(Math.max(0.5, width), Math.max(0.5, depth)) },
        uDeepColor: { value: new THREE.Color(deepColor) },
        uShallowColor: { value: new THREE.Color(shallowColor) },
        uReflectColor: { value: new THREE.Color(0xfff4df) },
        uSkyTint: { value: new THREE.Color(0x82a6d9) },
        uWarmGlowColor: { value: new THREE.Color(0xffb45c) },
        uSun: { value: 1.0 },
        uDusk: { value: 0.0 },
        uNight: { value: 0.0 },
        uRain: { value: 0 },
        uMoonPath: { value: moonPath ? 1.0 : 0.0 },
        uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uRippleTime: { value: -10.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uSize;
        varying vec2 vUv;
        varying vec2 vLocalXZ;
        varying vec3 vWorldPos;
        varying float vWave;
        void main() {
          vUv = uv;
          vec3 p = position;
          vLocalXZ = p.xz;
          float amp = clamp(min(uSize.x, uSize.y) / 10.0, 0.25, 1.0);
          float w1 = sin(p.x * 0.85 + p.z * 0.35 + uTime * 1.75) * 0.048;
          float w2 = cos(p.z * 1.25 - p.x * 0.42 - uTime * 1.35) * 0.036;
          float w3 = sin((p.x - p.z) * 1.9 + uTime * 2.3) * 0.016;
          float w = (w1 + w2 + w3) * amp;
          p.y += w;
          vWave = w;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uSize;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uReflectColor;
        uniform vec3 uSkyTint;
        uniform vec3 uWarmGlowColor;
        uniform float uSun;
        uniform float uDusk;
        uniform float uNight;
        uniform float uRain;
        uniform float uMoonPath;
        uniform vec2 uRippleCenter;
        uniform float uRippleTime;
        varying vec2 vUv;
        varying vec2 vLocalXZ;
        varying vec3 vWorldPos;
        varying float vWave;
        void main() {
          vec2 p = vLocalXZ;
          float t = uTime;

          // 1. Bank-edge & depth attenuation (eliminates flat plastic blue across canals, rivers & oceans)
          float minDim = max(min(uSize.x, uSize.y), 1.0);
          float bankScale = clamp(minDim * 0.28, 0.75, 4.2);
          float farBankWeight = 1.0 - smoothstep(32.0, 52.0, uSize.y);
          float distX = min(vUv.x, 1.0 - vUv.x) * uSize.x;
          float distZNear = vUv.y * uSize.y;
          float distZFar = mix(999.0, (1.0 - vUv.y) * uSize.y, farBankWeight);
          float edgeDist = min(distX, min(distZNear, distZFar));
          float shoreFactor = smoothstep(0.0, bankScale, edgeDist);
          float farDepth = smoothstep(0.05, 0.85, vUv.y);
          float depthMix = clamp(shoreFactor * 0.56 + farDepth * 0.52, 0.0, 1.0);

          // Rich jewel-toned water body + stone-embankment AO darkening at margins
          vec3 tunedShallow = mix(uShallowColor, uDeepColor, 0.34);
          vec3 waterBody = mix(tunedShallow, uDeepColor * 0.78, depthMix);
          float caustic = pow(max(0.0, sin(p.x * 1.45 + t * 0.85 + sin(p.y * 1.1 - t * 0.65)) * cos(p.y * 1.35 - t * 0.75 + cos(p.x * 0.95 + t * 0.55))), 2.0);
          waterBody += tunedShallow * caustic * (1.0 - depthMix * 0.62) * (0.10 + 0.14 * uSun);

          float bankAO = mix(0.42, 1.0, smoothstep(0.0, bankScale * 0.78, edgeDist));
          float duskNightDim = mix(1.0, 0.54, clamp(uNight + uDusk * 0.45, 0.0, 1.0));
          waterBody *= bankAO * duskNightDim;

          // 2. Multi-octave analytic wave normals (world-scaled for crisp ripples on any aspect ratio)
          float ph1 = p.x * 1.35 + p.y * 0.55 + t * 1.55;
          float ph2 = p.x * -0.78 + p.y * 1.95 - t * 1.25;
          float ph3 = p.x * 3.40 - p.y * 2.65 + t * 2.40;
          float ph4 = p.x * 5.80 + p.y * 4.90 - t * 3.10;
          float h1 = sin(ph1);
          float h2 = cos(ph2);
          float h3 = sin(ph3) * 0.55;
          float h4 = cos(ph4) * 0.30;

          float dHx = 1.35 * cos(ph1) + 0.78 * sin(ph2) + 3.40 * 0.55 * cos(ph3) - 5.80 * 0.30 * sin(ph4);
          float dHz = 0.55 * cos(ph1) - 1.95 * sin(ph2) - 2.65 * 0.55 * cos(ph3) - 4.90 * 0.30 * sin(ph4);
          float waveDetail = mix(0.068, 0.115, uRain);
          vec3 N = normalize(vec3(-dHx * waveDetail, 1.0, -dHz * waveDetail));

          // 3. Schlick Fresnel sky reflection + crisp sunlit/moonlit wave highlights
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndotv = clamp(dot(N, V), 0.0, 1.0);
          float fresnel = 0.06 + 0.62 * pow(1.0 - ndotv, 3.1);
          vec3 skyRefl = uSkyTint * mix(0.58, 0.94, farDepth);
          vec3 col = mix(waterBody, skyRefl, fresnel * mix(0.45, 0.78, shoreFactor));

          vec3 L = normalize(mix(vec3(-0.35, 0.58, -0.73), vec3(0.45, 0.30, -0.84), clamp(uDusk, 0.0, 1.0)));
          L = normalize(mix(L, vec3(0.22, 0.52, -0.82), clamp(uNight, 0.0, 1.0)));
          vec3 H = normalize(L + V);
          float specBroad = pow(max(dot(N, H), 0.0), 26.0) * 0.26;
          float specCrisp = pow(max(dot(N, H), 0.0), 135.0) * 0.95;
          float crestMix = max(0.0, h1 * 0.32 + h2 * 0.32 + h3 * 0.48 + h4 * 0.62 + vWave * 3.0);
          float crestSparkle = pow(crestMix, 2.8) * (0.18 + 0.32 * fresnel);
          col += uReflectColor * (specBroad + specCrisp + crestSparkle * 0.55) * mix(0.50, 1.0, shoreFactor);

          // Delicate shoreline water-lip shimmer right against embankments
          float bankLip = exp(-edgeDist * (2.8 / max(bankScale * 0.45, 0.45))) * smoothstep(0.0, 0.12, edgeDist);
          float lipBreak = 0.45 + 0.55 * sin(p.x * 2.4 + p.y * 2.1 + t * 1.8);
          col += mix(uSkyTint, uReflectColor, 0.45) * bankLip * lipBreak * 0.14 * mix(1.0, 0.55, uNight);

          // 4. Dusk & night vertical warm streetlamp / window reflection ribbons
          float oceanDampen = mix(1.0, 0.35, smoothstep(32.0, 56.0, uSize.y));
          float warmReflMask = clamp(uDusk * 0.92 + uNight * 1.0 + (1.0 - uSun) * 0.22, 0.0, 1.0) * oceanDampen;
          if (warmReflMask > 0.02) {
            float rx = p.x + N.x * 2.3 + sin(p.y * 2.2 - t * 2.1) * 0.14;
            float colA = pow(0.5 + 0.5 * cos(rx * 0.82 + 0.6), 14.0);
            float colB = pow(0.5 + 0.5 * cos(rx * 1.37 - 1.4), 18.0) * 0.72;
            float lanternCols = clamp(colA + colB, 0.0, 1.25);

            float streak1 = 0.5 + 0.5 * sin(p.y * 7.2 - t * 2.9 + N.z * 8.5 + rx * 0.65);
            float streak2 = 0.5 + 0.5 * cos(p.y * 13.2 + t * 3.7 - N.x * 10.5);
            float ribbon = smoothstep(0.22, 0.92, streak1 * 0.64 + streak2 * 0.46);
            float glintPeak = pow(max(0.0, streak1 * streak2), 3.0) * 0.85;

            float bankAnchor = smoothstep(0.02, 0.20, vUv.y) * smoothstep(1.0, 0.18, abs(vUv.y - 0.62));
            float sideFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(0.0, 0.08, 1.0 - vUv.x);
            float warmEnergy = lanternCols * (ribbon * 0.62 + glintPeak) * bankAnchor * sideFade * warmReflMask;

            vec3 warmCore = mix(uWarmGlowColor, vec3(1.0, 0.92, 0.72), clamp(glintPeak, 0.0, 0.75));
            col += warmCore * warmEnergy * 0.80;
          }

          // 5. Moonlight / Sun specular path down center (broken by wave normals)
          if (uMoonPath > 0.5) {
            float dx = abs(vUv.x - 0.5 + N.x * 0.16 + sin(vUv.y * 16.0 + t * 1.9) * 0.02);
            float beam = exp(-dx * dx * 52.0);
            float sparkle = 0.38 + 0.62 * pow(0.5 + 0.5 * sin(p.y * 5.0 - t * 3.1 + N.z * 6.5), 2.0);
            float pathScale = mix(0.40, 0.72, clamp(uNight + uDusk * 0.65, 0.0, 1.0));
            col += uReflectColor * beam * sparkle * pathScale * smoothstep(0.02, 0.24, shoreFactor);
          }

          // 6. World-scaled circular raindrop concentric ripples
          if (uRain > 0.05) {
            vec2 cellUv = p * 0.68;
            vec2 cellId = floor(cellUv);
            vec2 g = fract(cellUv) - 0.5;
            float r = length(g);
            float phase = fract(t * 1.25 + fract(sin(dot(cellId, vec2(12.9898, 78.233))) * 43758.5453));
            float ring = smoothstep(0.036, 0.0, abs(r - phase * 0.44)) * (1.0 - phase);
            col += vec3(0.76, 0.90, 1.0) * ring * uRain * 0.42;
          }

          // 7. Interactive stone-skipping / magic splash circular ripple
          float dt = t - uRippleTime;
          if (dt > 0.0 && dt < 3.0) {
            vec2 deltaM = (vUv - uRippleCenter) * uSize;
            float d = length(deltaM) / max(minDim, 2.0);
            float rad = dt * 0.28;
            float fade = 1.0 - dt / 3.0;
            float ring1 = smoothstep(0.032, 0.0, abs(d - rad)) * fade;
            float ring2 = smoothstep(0.024, 0.0, abs(d - rad * 0.68)) * fade * 0.55;
            col += vec3(0.86, 0.96, 1.0) * (ring1 + ring2) * 0.85;
          }

          // Gentle aerial horizon fusion on vast ocean planes
          float horizonHaze = smoothstep(26.0, 56.0, uSize.y) * smoothstep(0.76, 1.0, vUv.y) * 0.38;
          col = mix(col, uSkyTint * mix(0.86, 0.52, uNight), horizonHaze);

          float alpha = clamp(mix(0.86, 0.95, depthMix) + fresnel * 0.06, 0.86, 0.97);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    let lastTime = 0;
    const skyDay = new THREE.Color(0x82a6d9);
    const skyDusk = new THREE.Color(0xc27a88);
    const skyNight = new THREE.Color(0x1f3968);
    const reflDay = new THREE.Color(0xfff4df);
    const reflDusk = new THREE.Color(0xffbe7d);
    const reflNight = new THREE.Color(0xcfe4ff);
    const warmDusk = new THREE.Color(0xffa64d);
    const warmNight = new THREE.Color(0xffbe68);
    const tmpSky = new THREE.Color();
    const tmpRefl = new THREE.Color();
    const tmpWarm = new THREE.Color();
    return {
      mesh,
      triggerRipple(u = 0.5, v = 0.5) {
        mat.uniforms.uRippleCenter.value.set(u, v);
        mat.uniforms.uRippleTime.value = lastTime;
      },
      update(elapsed, env) {
        lastTime = elapsed;
        const e = env || {};
        const sun = e.sunFactor !== undefined ? e.sunFactor : 1.0;
        const dusk = e.duskFactor !== undefined ? e.duskFactor : 0.0;
        const night = e.nightFactor !== undefined ? e.nightFactor : 0.0;
        mat.uniforms.uTime.value = elapsed;
        mat.uniforms.uSun.value = sun;
        mat.uniforms.uDusk.value = dusk;
        mat.uniforms.uNight.value = night;
        mat.uniforms.uRain.value = e.rainIntensity || 0;

        tmpSky.copy(skyDay).lerp(skyDusk, Math.min(1, dusk)).lerp(skyNight, Math.min(1, night));
        mat.uniforms.uSkyTint.value.copy(tmpSky);
        tmpRefl.copy(reflDay).lerp(reflDusk, Math.min(1, dusk)).lerp(reflNight, Math.min(1, night));
        mat.uniforms.uReflectColor.value.copy(tmpRefl);
        tmpWarm.copy(warmDusk).lerp(warmNight, Math.min(1, night));
        mat.uniforms.uWarmGlowColor.value.copy(tmpWarm);
      },
    };
  }

  /**
   * Arched Cobblestone or Timber Bridge (Video's Plaza Stone Bridge & West Forest Timber Bridge!)
   */
  function createArchedBridge(tracker, {
    length = 7.2,
    width = 2.8,
    archHeight = 1.05,
    style = 'stone', // 'stone' | 'timber'
  } = {}) {
    const g = new THREE.Group();
    const deckMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: style === 'stone' ? 0xdbe4f0 : 0x5c3d28,
      map: style === 'stone' ? worldTex.wetCobble().map : worldTex.woodPlanks('dark').map,
      roughness: 0.72,
    }));
    const railMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: style === 'stone' ? 0xcad6e6 : 0x3f281a,
      roughness: 0.65,
    }));

    const segs = 12;
    const stepLen = length / segs;
    for (let i = 0; i < segs; i++) {
      const t = (i + 0.5) / segs;
      const x = (t - 0.5) * length;
      const y = Math.sin(t * Math.PI) * archHeight;
      const slope = Math.cos(t * Math.PI) * archHeight * Math.PI / length;
      const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stepLen * 1.06, 0.22, width)), deckMat);
      plank.position.set(x, y, 0);
      plank.rotation.z = Math.atan(slope);
      plank.receiveShadow = true;
      g.add(plank);

      if (i % 2 === 0 || i === segs - 1) {
        [-width * 0.46, width * 0.46].forEach((rz) => {
          const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.85, 0.14)), railMat);
          post.position.set(x, y + 0.48, rz);
          g.add(post);
        });
      }
    }
    return g;
  }

  /**
   * Park / Plaza Slatted Bench with Cast-Iron Armrests
   */
  function createWoodenBench(tracker, { scale = 1.0 } = {}) {
    const g = new THREE.Group();
    const wood = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6f472b, roughness: 0.74 }));
    const iron = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.42, metalness: 0.8 }));
    for (let i = 0; i < 3; i++) {
      const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 0.06, 0.16)), wood);
      seat.position.set(0, 0.46, -0.18 + i * 0.18);
      g.add(seat);
      const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 0.12, 0.05)), wood);
      back.position.set(0, 0.68 + i * 0.16, -0.28);
      back.rotation.x = -0.15;
      g.add(back);
    }
    [-0.78, 0.78].forEach((lx) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.48, 0.56)), iron);
      leg.position.set(lx, 0.24, 0);
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.52, 0.08)), iron);
      arm.position.set(lx, 0.74, -0.28);
      g.add(leg, arm);
    });
    g.scale.setScalar(scale);
    return g;
  }

  /**
   * Ornate Hanging Wrought-Iron & Gold Candle Chandelier (Cathedral / Manor / Auditorium)
   */
  function createChandelier(tracker, { radius = 1.45, candles = 8, withLight = true } = {}) {
    const g = new THREE.Group();
    const goldMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdcb45c, roughness: 0.28, metalness: 0.85 }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius, 0.06, 10, 28)), goldMat);
    ring.rotation.x = Math.PI * 0.5;
    g.add(ring);
    const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 4.2, 6)), goldMat);
    chain.position.y = 2.1;
    g.add(chain);

    const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf80 }));
    const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
    const flames = [];
    for (let i = 0; i < candles; i++) {
      const a = (i / candles) * Math.PI * 2;
      const cx = Math.cos(a) * radius, cz = Math.sin(a) * radius;
      const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.045, 0.24, 6)), waxMat);
      wax.position.set(cx, 0.14, cz);
      const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.14, 6)), flameMat);
      fl.position.set(cx, 0.33, cz);
      g.add(wax, fl);
      flames.push(fl);
    }
    let light = null;
    if (withLight) {
      light = new THREE.PointLight(0xffcf78, 3.0, 18, 1.6);
      light.position.y = -0.35;
      g.add(light);
    }
    let boost = 1.0;
    return {
      group: g,
      setBoost(v) { boost = v; },
      update(elapsed) {
        const s = 0.92 + 0.08 * Math.sin(elapsed * 8.5);
        for (let i = 0; i < flames.length; i++) {
          flames[i].scale.y = (0.88 + 0.22 * Math.sin(elapsed * 9.3 + i * 1.4)) * boost;
        }
        g.rotation.y = Math.sin(elapsed * 0.35) * 0.04;
        if (light) light.intensity = 2.8 * s * boost;
      },
    };
  }

  /**
   * Carved Stone Fireplace with Animated Glowing Flames & Flickering Hearth Light
   */
  function createFireplace(tracker, { width = 2.8, height = 2.4, color = 0xded5c8 } = {}) {
    const g = new THREE.Group();
    const stone = tracker.mat(new THREE.MeshStandardMaterial({ color, roughness: 0.72 }));
    const dark = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a1514, roughness: 0.92 }));
    const mantel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.4, 0.26, 0.95)), stone);
    mantel.position.y = height;
    const pilL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, height, 0.8)), stone);
    pilL.position.set(-width * 0.42, height * 0.5, 0);
    const pilR = pilL.clone(); pilR.position.x = width * 0.42;
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.72, height * 0.85, 0.2)), dark);
    back.position.set(0, height * 0.42, -0.25);
    g.add(mantel, pilL, pilR, back);

    // Logs & animated fire tongues
    const logMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2316, emissive: 0x7c2d12, emissiveIntensity: 0.6 }));
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.1, 0.9, 7)), logMat);
      log.rotation.z = Math.PI * 0.5 + (i - 1) * 0.18;
      log.position.set((i - 1) * 0.12, 0.22 + i * 0.05, 0.05);
      g.add(log);
    }
    const flames = [];
    [0xff5722, 0xff9800, 0xffe082].forEach((fc, idx) => {
      const fm = tracker.mat(new THREE.MeshBasicMaterial({ color: fc, transparent: true, opacity: 0.88 }));
      const cone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.28 - idx * 0.06, 0.78 - idx * 0.12, 7)), fm);
      cone.position.set((idx - 1) * 0.14, 0.52, 0.08 + idx * 0.02);
      g.add(cone);
      flames.push(cone);
    });
    const light = new THREE.PointLight(0xff8c38, 3.6, 15, 1.5);
    light.position.set(0, 0.9, 0.75);
    g.add(light);

    let stoked = 1.0;
    return {
      group: g,
      stoke(mult = 1.7) { stoked = mult; },
      update(elapsed) {
        stoked += (1.0 - stoked) * 0.015;
        flames.forEach((f, i) => {
          f.scale.set(
            0.9 + 0.18 * Math.sin(elapsed * 11 + i * 2.1),
            (0.85 + 0.35 * Math.sin(elapsed * 14.5 + i * 1.7)) * stoked,
            0.9 + 0.15 * Math.cos(elapsed * 10 + i)
          );
        });
        light.intensity = (3.4 + Math.sin(elapsed * 13.3) * 0.55) * stoked;
      },
    };
  }

  /**
   * Towering Carved Oak Bookshelf Filled with Books
   */
  function createBookshelf(tracker, { width = 2.6, height = 4.6, depth = 0.65 } = {}) {
    const g = new THREE.Group();
    const oak = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.72 }));
    const booksMat = tracker.mat(new THREE.MeshStandardMaterial({ map: worldTex.bookshelfFacade(), roughness: 0.68 }));
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height, depth)), oak);
    body.position.y = height * 0.5;
    const front = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width - 0.22, height - 0.28)), booksMat);
    front.position.set(0, height * 0.5, depth * 0.5 + 0.01);
    const crown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.2, 0.22, depth + 0.14)), oak);
    crown.position.y = height + 0.08;
    g.add(body, front, crown);
    return g;
  }

  /**
   * Glowing Ice Crystal Cluster (Snow-Porcelain / Ice Cyan Signature Motif)
   */
  function createCrystalCluster(tracker, { scale = 1.0, color = 0x7dd3fc, emissive = 0x0284c7 } = {}) {
    const g = new THREE.Group();
    const mat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color,
      emissive,
      emissiveIntensity: 0.55,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    }));
    const specs = [
      [0, 0.85, 0, 0.24, 1.7, 0, 0],
      [-0.26, 0.55, 0.14, 0.16, 1.1, 0.18, 0.22],
      [0.28, 0.62, -0.1, 0.17, 1.25, -0.14, -0.2],
      [0.05, 0.42, 0.25, 0.13, 0.85, 0.25, 0.05],
    ];
    specs.forEach(([x, y, z, r, h, rx, rz]) => {
      const m = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(r * scale, h * scale, 6)), mat);
      m.position.set(x * scale, y * scale, z * scale);
      m.rotation.set(rx, 0, rz);
      g.add(m);
    });
    return { group: g, mat };
  }

  /**
   * Subtle Diegetic Feathered Ice-Cyan / Pale-Gold Star-Ring Floor Sigil
   * Normal-blended hairline star-ring (default opacity 0.24-0.32) that preserves carpet & floor craft.
   */
  function createFloorMarker(tracker, { color = 0x60a5fa, radius = 0.72, isPortal = true, opacity } = {}) {
    const g = new THREE.Group();
    const srcCol = new THREE.Color(color);
    const isWarm = srcCol.r > srcCol.b + 0.10;
    const iceTone = new THREE.Color(0x6ec9f7);
    const goldTone = new THREE.Color(0xebd084);
    const ringCol = srcCol.clone().lerp(isWarm ? goldTone : iceTone, 0.55);
    const accentCol = new THREE.Color(isWarm ? 0xfef3c7 : 0xbae6fd);
    const baseOpacity = opacity !== undefined ? opacity : (isPortal ? 0.30 : 0.26);

    const visRadius = radius * (isPortal ? 0.88 : 0.78);
    const ringMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: ringCol },
        uAccent: { value: accentCol },
        uOpacity: { value: baseOpacity },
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
        uniform vec3 uColor;
        uniform vec3 uAccent;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 0.99) discard;

          // Single gossamer-fine feathered star-ring at r = 0.78 (no nested rings, no harsh clipped edges)
          float dRing = abs(r - 0.78);
          float coreLine = exp(-(dRing * dRing) / (0.024 * 0.024));
          float softHalo = exp(-(dRing * dRing) / (0.095 * 0.095)) * 0.34;

          // Gentle orbiting 4-point starlight shimmer + delicate diamond glints along ring perimeter
          float ang = uTime * 0.32;
          float ca = cos(ang);
          float sa = sin(ang);
          vec2 pr = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);
          float a = atan(pr.y, pr.x);
          float starWave = 0.76 + 0.24 * pow(0.5 + 0.5 * cos(a * 4.0), 2.0);

          vec2 q = abs(pr);
          if (q.y > q.x) q = q.yx;
          vec2 sp = q - vec2(0.78, 0.0);
          float starGlint = exp(-(abs(sp.x) * 15.0 + abs(sp.y) * 24.0)) * 0.82;

          vec2 pr45 = vec2(0.70710678 * (pr.x - pr.y), 0.70710678 * (pr.x + pr.y));
          vec2 q45 = abs(pr45);
          if (q45.y > q45.x) q45 = q45.yx;
          vec2 sp45 = q45 - vec2(0.78, 0.0);
          float minorDot = exp(-dot(sp45, sp45) / (0.036 * 0.036)) * 0.40;

          float edgeMask = 1.0 - smoothstep(0.88, 0.99, r);
          float innerWhisper = smoothstep(0.76, 0.18, r) * 0.045;

          float pattern = (coreLine * starWave + softHalo + starGlint + minorDot + innerWhisper) * edgeMask;
          float alpha = clamp(pattern * uOpacity, 0.0, 0.50);
          if (alpha < 0.004) discard;

          vec3 col = mix(uColor, uAccent, clamp(starGlint * 0.9 + minorDot * 0.6 + coreLine * 0.22, 0.0, 0.72));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(visRadius * 2.0, visRadius * 2.0, 1, 1)), ringMat);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.018;
    ring.renderOrder = 3;
    g.add(ring);

    const gemMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: isPortal ? 0x93d5fd : 0xf3d893,
      transparent: true,
      opacity: isPortal ? 0.54 : 0.44,
      depthWrite: false,
    }));
    const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(isPortal ? 0.11 : 0.085, 0)), gemMat);
    gem.scale.set(0.76, 1.18, 0.76);
    gem.position.y = isPortal ? 1.45 : 1.18;
    g.add(gem);

    const gemBaseOp = isPortal ? 0.54 : 0.44;
    return {
      group: g,
      update(elapsed) {
        gem.position.y = (isPortal ? 1.45 : 1.18) + Math.sin(elapsed * 2.4) * 0.10;
        gem.rotation.y = elapsed * 1.25;
        gemMat.opacity = gemBaseOp + 0.08 * Math.sin(elapsed * 2.4);
        ringMat.uniforms.uTime.value = elapsed;
        ringMat.uniforms.uOpacity.value = baseOpacity + 0.02 * Math.sin(elapsed * 2.4);
      },
    };
  }

  /**
   * Build authoritative portals + matching return spawns from meta.connections
   * positionOverrides: { [targetSceneId]: { x, z, spawnX?, spawnZ?, radius?, color? } }
   */
  function buildPortalsFromMeta(tracker, parentGroup, meta, positionOverrides = {}, walkBounds = { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.6 }) {
    const portals = [];
    const spawns = { default: [0, 0.5] };
    const markers = [];

    const conns = meta.connections || [];
    const sideBuckets = { left: [], right: [], center: [], back: [], front: [] };
    conns.forEach((c) => {
      const k = sideBuckets[c.side] ? c.side : 'center';
      sideBuckets[k].push(c);
    });

    const autoPos = (c) => {
      const bucket = sideBuckets[c.side] || sideBuckets.center;
      const idx = bucket.indexOf(c);
      const count = bucket.length;
      const frac = count > 1 ? idx / (count - 1) : 0.5;
      if (c.side === 'left') {
        return { x: walkBounds.minX + 1.0, z: walkBounds.minZ + 0.6 + frac * (walkBounds.maxZ - walkBounds.minZ - 1.2) };
      }
      if (c.side === 'right') {
        return { x: walkBounds.maxX - 1.0, z: walkBounds.minZ + 0.6 + frac * (walkBounds.maxZ - walkBounds.minZ - 1.2) };
      }
      if (c.side === 'back') {
        return { x: (walkBounds.minX * 0.55) + frac * ((walkBounds.maxX - walkBounds.minX) * 0.55), z: walkBounds.minZ + 0.4 };
      }
      return { x: (walkBounds.minX * 0.45) + frac * ((walkBounds.maxX - walkBounds.minX) * 0.45), z: walkBounds.minZ + 0.5 };
    };

    conns.forEach((c) => {
      const ov = positionOverrides[c.to] || {};
      const base = autoPos(c);
      const x = ov.x !== undefined ? ov.x : base.x;
      const z = ov.z !== undefined ? ov.z : base.z;
      const sx = ov.spawnX !== undefined ? ov.spawnX : (x < walkBounds.minX + 3 ? x + 1.8 : x > walkBounds.maxX - 3 ? x - 1.8 : x);
      const sz = ov.spawnZ !== undefined ? ov.spawnZ : Math.min(walkBounds.maxZ - 0.5, z + 1.0);

      spawns['from_' + c.to] = [sx, sz];

      const marker = createFloorMarker(tracker, { color: ov.color || 0x60a5fa, radius: 0.78, isPortal: true });
      marker.group.position.set(x, 0, z);
      parentGroup.add(marker.group);
      markers.push(marker);

      portals.push({
        id: 'portal_' + c.to,
        to: c.to,
        spawnId: 'from_' + meta.id,
        label: c.label,
        prompt: `按 [E] ${c.label}`,
        x,
        z,
        radius: ov.radius || 2.15,
      });
    });

    return { portals, spawns, markers };
  }

  // =========================================================================
  // Ultra-Detailed HD-2D Craft Utilities & 12 New Procedural Builders
  // =========================================================================
  function isTracker(obj) {
    return !!(obj && typeof obj === 'object' && typeof obj.geo === 'function' && typeof obj.mat === 'function');
  }

  function makeHelperRng(seed = 1) {
    let a = (Math.floor(Number(seed) || 1) * 2654435761) >>> 0;
    if (a === 0) a = 0x9e3779b9;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createLocalScope(extTracker) {
    const local = createTracker();
    return {
      geo(g) {
        local.geo(g);
        if (extTracker) extTracker.geo(g);
        return g;
      },
      mat(m) {
        local.mat(m);
        if (extTracker) extTracker.mat(m);
        return m;
      },
      tex(t) {
        local.tex(t);
        if (extTracker) extTracker.tex(t);
        return t;
      },
      mesh(g, m) {
        this.geo(g);
        this.mat(m);
        return new THREE.Mesh(g, m);
      },
      dispose() {
        local.dispose();
      },
    };
  }

  function resolveScopeAndOpts(arg1, arg2) {
    if (isTracker(arg1)) {
      const opts = (arg2 && typeof arg2 === 'object') ? arg2 : {};
      return { scope: createLocalScope(arg1), opts };
    }
    const opts = (arg1 && typeof arg1 === 'object') ? arg1 : {};
    const ext = isTracker(opts.tracker) ? opts.tracker : null;
    return { scope: createLocalScope(ext), opts };
  }

  function attachHelperApi(root, api = {}, disposeFn = null) {
    Object.defineProperty(root, 'group', {
      get() { return root; },
      enumerable: false,
      configurable: true,
    });
    for (const [k, v] of Object.entries(api)) {
      if (v !== undefined) root[k] = v;
    }
    if (typeof disposeFn === 'function') {
      root.dispose = disposeFn;
    }
    return root;
  }

  function makeSafeCanvas(w, h) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Reusable shared CanvasTextures owned by createWorldHelpers (never disposed by individual scenes)
  const sharedTexCache = Object.create(null);
  function getSharedCanvasTex(key, w, h, drawFn, { srgb = true, repeat = false, linear = false } = {}) {
    if (key in sharedTexCache) return sharedTexCache[key];
    const c = makeSafeCanvas(w, h);
    if (!c) return null;
    const ctx = c.getContext('2d');
    if (ctx) drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if (srgb && 'SRGBColorSpace' in THREE) {
      tex.colorSpace = THREE.SRGBColorSpace;
    } else if (!srgb && 'NoColorSpace' in THREE) {
      tex.colorSpace = THREE.NoColorSpace;
    }
    if (linear) {
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
    }
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    sharedTexCache[key] = tex;
    return tex;
  }

  function getBumpTex(kind) {
    return (worldTex && worldTex.bumps && worldTex.bumps[kind]) || null;
  }

  function getRoughTex(kind) {
    return (worldTex && worldTex.roughness && worldTex.roughness[kind]) || null;
  }

  function getContactShadowTex(shape = 'oval') {
    if (shape === 'rect') {
      return getSharedCanvasTex('ao_shadow_rect', 256, 256, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        // Layered blurred rounded rectangle for architectural pillars & tables
        for (let i = 10; i >= 1; i--) {
          const pad = 16 + i * 7.2;
          const alpha = 0.055 + (11 - i) * 0.016;
          ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
          const x = pad, y = pad, rw = w - pad * 2, rh = h - pad * 2, rr = 22;
          ctx.beginPath();
          ctx.moveTo(x + rr, y);
          ctx.lineTo(x + rw - rr, y);
          ctx.quadraticCurveTo(x + rw, y, x + rw, y + rr);
          ctx.lineTo(x + rw, y + rh - rr);
          ctx.quadraticCurveTo(x + rw, y + rh, x + rw - rr, y + rh);
          ctx.lineTo(x + rr, y + rh);
          ctx.quadraticCurveTo(x, y + rh, x, y + rh - rr);
          ctx.lineTo(x, y + rr);
          ctx.quadraticCurveTo(x, y, x + rr, y);
          ctx.closePath();
          ctx.fill();
        }
      }, { srgb: false, linear: true });
    }
    return getSharedCanvasTex('ao_shadow_oval', 256, 256, (ctx, w, h) => {
      const cx = w * 0.5, cy = h * 0.5;
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx * 0.96);
      g.addColorStop(0.0, 'rgba(255,255,255,0.96)');
      g.addColorStop(0.32, 'rgba(255,255,255,0.74)');
      g.addColorStop(0.62, 'rgba(255,255,255,0.32)');
      g.addColorStop(0.84, 'rgba(255,255,255,0.08)');
      g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }, { srgb: false, linear: true });
  }

  function getBackdropFadeMaskTex() {
    return getSharedCanvasTex('backdrop_fade_mask', 512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      // Soft feather left & right edges into sky/fog
      const lg = ctx.createLinearGradient(0, 0, w * 0.14, 0);
      lg.addColorStop(0, '#000000');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, w * 0.14, h);

      const rg = ctx.createLinearGradient(w, 0, w * 0.86, 0);
      rg.addColorStop(0, '#000000');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(w * 0.86, 0, w * 0.14, h);

      // Gentle upper sky feather
      const tg = ctx.createLinearGradient(0, 0, 0, h * 0.18);
      tg.addColorStop(0, '#000000');
      tg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = tg;
      ctx.fillRect(0, 0, w, h * 0.18);
    }, { srgb: false, linear: true });
  }

  function getNightTownWindowsTex() {
    return getSharedCanvasTex('backdrop_night_windows', 512, 256, (ctx, w, h) => {
      const rng = makeHelperRng(7079);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      // Warm distant town / tower lantern pinpoints clustered along lower horizon
      for (let i = 0; i < 115; i++) {
        const x = w * (0.08 + rng() * 0.84);
        const y = h * (0.64 + rng() * 0.24);
        const rw = 1.6 + rng() * 2.6;
        const rh = 2.0 + rng() * 3.4;
        const lum = 0.45 + rng() * 0.55;
        ctx.fillStyle = `rgba(255,${Math.round(195 + rng() * 48)},${Math.round(105 + rng() * 55)},${lum.toFixed(2)})`;
        ctx.fillRect(x, y, rw, rh);
        // Subtle bloom halo around brighter windows
        if (rng() > 0.6) {
          const g = ctx.createRadialGradient(x + rw * 0.5, y + rh * 0.5, 0.5, x + rw * 0.5, y + rh * 0.5, 6 + rng() * 6);
          g.addColorStop(0, 'rgba(255,212,128,0.45)');
          g.addColorStop(1, 'rgba(255,180,80,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(x + rw * 0.5, y + rh * 0.5, 10, 0, Math.PI * 2); ctx.fill();
        }
      }
    }, { srgb: true, linear: true });
  }

  function getBotanicalCardTex(variant = 'canopy', style = 'oak') {
    const existingTreeStyles = ['mapleRed', 'mapleBlue', 'birch', 'cherry', 'oak', 'snowPine'];
    if (variant !== 'vine' && existingTreeStyles.includes(style) && worldTex && typeof worldTex.foliageCluster === 'function') {
      return worldTex.foliageCluster(style);
    }
    const key = `botanical_${variant}_${style}`;
    const w = 256;
    const h = variant === 'vine' ? 384 : 256;
    return getSharedCanvasTex(key, w, h, (ctx, cw, ch) => {
      const seed = key.split('').reduce((a, chCode) => a * 33 + chCode.charCodeAt(0), 5381);
      const rng = makeHelperRng(seed);
      ctx.clearRect(0, 0, cw, ch);

      const palettes = {
        ivy: ['#133320', '#1e4d30', '#2d6b41', '#458a54', '#6fb06e', '#99cf8e'],
        wisteria: ['#2f285e', '#4c3e8f', '#7262bd', '#a395e6', '#d1c7fc', '#f3efff'],
        rose: ['#1b4228', '#2a623a', '#488854', '#c94364', '#f07494', '#ffd0de'],
        frostBloom: ['#1b3b5e', '#2d5c8a', '#4a85ba', '#7ec0ee', '#bfe6ff', '#f0f9ff'],
        mapleRed: ['#5e1419', '#8a1c22', '#b92b27', '#d9483b', '#f2785c', '#f5a962'],
        mapleBlue: ['#272c64', '#394696', '#5472c8', '#7ba4ec', '#b3d4fc', '#e2effe'],
        cherry: ['#9d3b66', '#c95c88', '#ea89b0', '#f7b7d2', '#fde2ee', '#fff5f9'],
        oak: ['#163822', '#205231', '#2f7242', '#499153', '#70b16a', '#9ecc84'],
      };
      const pal = palettes[style] || palettes.ivy;

      if (variant === 'vine') {
        // 5 cascading botanical tendrils with tapered pointed leaves & optional blossoms
        for (let s = 0; s < 5; s++) {
          const sx = cw * (0.16 + s * 0.17) + (rng() - 0.5) * 14;
          const len = ch * (0.64 + rng() * 0.32);
          ctx.strokeStyle = pal[0];
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(sx, 4);
          for (let y = 12; y <= len; y += 16) {
            const wx = sx + Math.sin(y * 0.045 + s * 1.4) * 10;
            ctx.lineTo(wx, y);
          }
          ctx.stroke();

          const count = 26;
          for (let i = 0; i < count; i++) {
            const t = i / count;
            const ly = 14 + t * (len - 18);
            const lx = sx + Math.sin(ly * 0.045 + s * 1.4) * 10 + (i % 2 === 0 ? -1 : 1) * (6 + rng() * 14);
            const sizeScale = 1.0 - t * 0.35;
            const ci = Math.min(pal.length - 1, Math.floor((1 - t * 0.35) * 0.5 * pal.length + rng() * (pal.length * 0.55)));
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate((i % 2 === 0 ? -0.65 : 0.65) + (rng() - 0.5) * 0.5);
            ctx.fillStyle = pal[ci];
            ctx.beginPath();
            ctx.ellipse(0, 0, (11 + rng() * 7) * sizeScale, (6 + rng() * 4) * sizeScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      } else {
        // Lush dome-clustered botanical shrub / blossom canopy
        const isFlowering = style === 'rose' || style === 'wisteria' || style === 'frostBloom';
        const leaves = 155;
        for (let i = 0; i < leaves; i++) {
          const ang = rng() * Math.PI * 2;
          const rad = Math.pow(rng(), 0.62) * 90;
          const lx = cw * 0.5 + Math.cos(ang) * rad * 1.06;
          const ly = ch * 0.52 + Math.sin(ang) * rad * 0.88;
          const hBias = (1 - ly / ch) * 0.68 + rng() * 0.32;
          const maxLeafIdx = isFlowering ? 3 : pal.length;
          const ci = Math.min(maxLeafIdx - 1, Math.max(0, Math.floor(hBias * maxLeafIdx)));
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(rng() * Math.PI * 2);
          ctx.fillStyle = pal[ci];
          ctx.beginPath();
          ctx.ellipse(0, 0, 11 + rng() * 12, 6 + rng() * 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (isFlowering) {
          for (let f = 0; f < 22; f++) {
            const ang = rng() * Math.PI * 2;
            const rad = Math.pow(rng(), 0.7) * 74;
            const fx = cw * 0.5 + Math.cos(ang) * rad;
            const fy = ch * 0.46 + Math.sin(ang) * rad * 0.8;
            const pr = 6 + rng() * 5;
            ctx.fillStyle = pal[3 + Math.floor(rng() * 3)];
            for (let p = 0; p < 5; p++) {
              const pa = (p / 5) * Math.PI * 2;
              ctx.beginPath();
              ctx.ellipse(fx + Math.cos(pa) * pr * 0.55, fy + Math.sin(pa) * pr * 0.55, pr * 0.52, pr * 0.38, pa, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#fffbeb';
            ctx.beginPath(); ctx.arc(fx, fy, pr * 0.28, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    }, { srgb: true });
  }

  function getLaceDoilyTex() {
    return getSharedCanvasTex('aristocrat_lace_doily', 256, 256, (ctx, w, h) => {
      const cx = w * 0.5, cy = h * 0.5;
      ctx.clearRect(0, 0, w, h);
      // Soft porcelain-ivory linen core
      const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 108);
      g.addColorStop(0, 'rgba(252,251,247,0.96)');
      g.addColorStop(0.72, 'rgba(244,242,236,0.92)');
      g.addColorStop(0.84, 'rgba(232,236,244,0.68)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2); ctx.fill();

      // Scalloped lace outer petals
      const scallops = 24;
      for (let i = 0; i < scallops; i++) {
        const a = (i / scallops) * Math.PI * 2;
        const px = cx + Math.cos(a) * 102;
        const py = cy + Math.sin(a) * 102;
        ctx.fillStyle = 'rgba(250,250,252,0.88)';
        ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(218,196,142,0.52)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        // Lace eyelet perforation
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }

      // Delicate champagne-gold & ice-blue embroidery rings
      ctx.strokeStyle = 'rgba(214,186,120,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 84, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(148,184,232,0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.stroke();
      // 8-point snow-crystal center stitch
      ctx.strokeStyle = 'rgba(214,186,120,0.48)';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
        ctx.lineTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
        ctx.stroke();
      }
    }, { srgb: true });
  }

  function getManuscriptSpreadTex() {
    return getSharedCanvasTex('illuminated_manuscript_spread', 512, 256, (ctx, w, h) => {
      const rng = makeHelperRng(4411);
      // Warm cream vellum paper
      const bg = ctx.createLinearGradient(0, 0, w, 0);
      bg.addColorStop(0.0, '#f3ead6');
      bg.addColorStop(0.45, '#f9f3e3');
      bg.addColorStop(0.5, '#cbbba0');
      bg.addColorStop(0.55, '#f9f3e3');
      bg.addColorStop(1.0, '#f1e7d0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Gold & royal-blue marginal borders on both pages
      [16, w * 0.5 + 14].forEach((ox) => {
        ctx.strokeStyle = 'rgba(180,142,74,0.45)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(ox, 16, w * 0.5 - 30, h - 32);
      });

      // Left page: illuminated royal-blue drop cap + cursive handwritten lines
      ctx.fillStyle = '#1658eb';
      ctx.fillRect(28, 28, 34, 34);
      ctx.strokeStyle = '#e5c16b';
      ctx.lineWidth = 2;
      ctx.strokeRect(28, 28, 34, 34);
      ctx.fillStyle = '#fff9e6';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', 45, 46);

      ctx.strokeStyle = 'rgba(66,46,32,0.68)';
      ctx.lineWidth = 1.4;
      for (let line = 0; line < 13; line++) {
        const y = 34 + line * 14.5;
        const xStart = line < 3 ? 72 : 30;
        const xEnd = w * 0.5 - 28 - (line === 12 ? 48 : rng() * 24);
        ctx.beginPath();
        ctx.moveTo(xStart, y);
        for (let x = xStart; x < xEnd; x += 12) {
          ctx.lineTo(x + 6, y + (rng() - 0.5) * 2.4);
        }
        ctx.stroke();
      }

      // Right page: ice-magic arcane geometric diagram + footnotes
      const rcx = w * 0.75;
      const rcy = h * 0.42;
      ctx.strokeStyle = '#1e4ea8';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(rcx, rcy, 52, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#c89b44';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(rcx, rcy, 42, 0, Math.PI * 2); ctx.stroke();
      // Hexagram crystal rune inside circle
      ctx.strokeStyle = '#2563eb';
      for (let tri = 0; tri < 2; tri++) {
        ctx.beginPath();
        for (let i = 0; i <= 3; i++) {
          const a = (i / 3) * Math.PI * 2 + (tri * Math.PI / 3) - Math.PI * 0.5;
          const px = rcx + Math.cos(a) * 40;
          const py = rcy + Math.sin(a) * 40;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      // Footnote script under diagram
      ctx.strokeStyle = 'rgba(66,46,32,0.62)';
      ctx.lineWidth = 1.3;
      for (let line = 0; line < 4; line++) {
        const y = 176 + line * 13.5;
        const xStart = w * 0.5 + 30;
        const xEnd = w - 32 - rng() * 34;
        ctx.beginPath();
        ctx.moveTo(xStart, y);
        for (let x = xStart; x < xEnd; x += 14) {
          ctx.lineTo(x + 7, y + (rng() - 0.5) * 2.0);
        }
        ctx.stroke();
      }
    }, { srgb: true });
  }

  function getLetterParchmentTex(sealColor = '#9b1c2c') {
    return getSharedCanvasTex('letter_parchment_' + sealColor, 192, 256, (ctx, w, h) => {
      const rng = makeHelperRng(9127);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#fbf6e8');
      g.addColorStop(1, '#e8dcc2');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(160,132,88,0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      ctx.strokeStyle = 'rgba(72,52,36,0.58)';
      ctx.lineWidth = 1.6;
      for (let l = 0; l < 9; l++) {
        const y = 34 + l * 18;
        ctx.beginPath();
        ctx.moveTo(22, y);
        for (let x = 22; x < w - 26 - (l === 8 ? 42 : rng() * 18); x += 14) {
          ctx.lineTo(x + 7, y + (rng() - 0.5) * 2.6);
        }
        ctx.stroke();
      }
      // Aristocratic wax seal emblem
      ctx.fillStyle = sealColor;
      ctx.beginPath(); ctx.arc(w * 0.72, h * 0.82, 18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,225,180,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(w * 0.72, h * 0.82, 12, 0, Math.PI * 2); ctx.stroke();
    }, { srgb: true });
  }

  function getOilPaintingTex(subject = 'alpine', seed = 1) {
    if (subject === 'portrait' && worldTex && typeof worldTex.portraitCanvas === 'function') {
      return worldTex.portraitCanvas(seed);
    }
    const key = `oilPainting_${subject}_${seed}`;
    const isPortrait = subject === 'stilllife' || subject === 'portrait';
    const w = isPortrait ? 192 : 256;
    const h = isPortrait ? 256 : 192;
    return getSharedCanvasTex(key, w, h, (ctx, cw, ch) => {
      const rng = makeHelperRng(seed * 733 + subject.charCodeAt(0) * 97);
      if (subject === 'estate' || subject === 'manor') {
        // Golden afternoon chateau over autumn maple gardens
        const sg = ctx.createLinearGradient(0, 0, 0, ch * 0.62);
        sg.addColorStop(0, '#4674b8');
        sg.addColorStop(0.6, '#b4d4f4');
        sg.addColorStop(1, '#fbe4bc');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, cw, ch);
        // Rolling hills
        ctx.fillStyle = '#5a7866';
        ctx.beginPath(); ctx.moveTo(0, ch * 0.62); ctx.quadraticCurveTo(cw * 0.4, ch * 0.48, cw, ch * 0.64); ctx.lineTo(cw, ch); ctx.lineTo(0, ch); ctx.fill();
        // Snow-white manor chateau with slate roofs
        ctx.fillStyle = '#eef4fa';
        ctx.fillRect(cw * 0.34, ch * 0.36, cw * 0.34, ch * 0.24);
        ctx.fillStyle = '#1e3a8a';
        ctx.beginPath(); ctx.moveTo(cw * 0.31, ch * 0.37); ctx.lineTo(cw * 0.51, ch * 0.22); ctx.lineTo(cw * 0.71, ch * 0.37); ctx.fill();
        // Warm autumn trees flanking terrace
        for (let i = 0; i < 16; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#b83227' : '#d98a38';
          ctx.beginPath(); ctx.arc(rng() * cw, ch * (0.6 + rng() * 0.25), 10 + rng() * 14, 0, Math.PI * 2); ctx.fill();
        }
      } else if (subject === 'seascape' || subject === 'coast') {
        const sg = ctx.createLinearGradient(0, 0, 0, ch);
        sg.addColorStop(0, '#1e3a7a');
        sg.addColorStop(0.45, '#6498d8');
        sg.addColorStop(0.55, '#fde4b0');
        sg.addColorStop(0.6, '#1e4b8a');
        sg.addColorStop(1, '#0e254d');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, cw, ch);
        // Sunlit shimmer & sailboat
        for (let i = 0; i < 42; i++) {
          ctx.fillStyle = `rgba(255,238,195,${0.18 + rng() * 0.35})`;
          ctx.fillRect(cw * 0.36 + (rng() - 0.5) * 65, ch * 0.58 + rng() * ch * 0.38, 10 + rng() * 20, 2);
        }
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.moveTo(cw * 0.68, ch * 0.42); ctx.lineTo(cw * 0.76, ch * 0.56); ctx.lineTo(cw * 0.66, ch * 0.56); ctx.closePath(); ctx.fill();
      } else if (subject === 'stilllife' || subject === 'floral') {
        // Chiaroscuro porcelain vase with winter roses & hydrangeas
        const bg = ctx.createRadialGradient(cw * 0.46, ch * 0.38, 12, cw * 0.5, ch * 0.5, ch * 0.65);
        bg.addColorStop(0, '#3a4664');
        bg.addColorStop(1, '#121826');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cw, ch);
        // Draped tabletop
        ctx.fillStyle = '#2d221c';
        ctx.fillRect(0, ch * 0.72, cw, ch * 0.28);
        // Porcelain vase
        const vg = ctx.createLinearGradient(cw * 0.35, 0, cw * 0.65, 0);
        vg.addColorStop(0, '#b8d0ec'); vg.addColorStop(0.45, '#f8fbff'); vg.addColorStop(1, '#6c8ab4');
        ctx.fillStyle = vg;
        ctx.beginPath(); ctx.ellipse(cw * 0.5, ch * 0.64, 28, 36, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(cw * 0.42, ch * 0.44, cw * 0.16, 20);
        // Winter roses & ice-blue blossoms
        const flCols = ['#e0f2fe', '#93c5fd', '#fff5f8', '#f9a8d4', '#fef3c7'];
        for (let i = 0; i < 18; i++) {
          ctx.fillStyle = flCols[i % flCols.length];
          ctx.beginPath(); ctx.arc(cw * 0.5 + (rng() - 0.5) * 72, ch * 0.36 + (rng() - 0.5) * 52, 8 + rng() * 9, 0, Math.PI * 2); ctx.fill();
        }
      } else if (subject === 'starry' || subject === 'arcane') {
        const sg = ctx.createLinearGradient(0, 0, 0, ch);
        sg.addColorStop(0, '#091433'); sg.addColorStop(0.65, '#1d3c85'); sg.addColorStop(1, '#3b6cb8');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, cw, ch);
        // Swirling luminous nebula ribbons
        ctx.strokeStyle = 'rgba(147,197,253,0.34)';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(cw * 0.52, ch * 0.38, 46, 0.3, Math.PI * 1.65); ctx.stroke();
        ctx.strokeStyle = 'rgba(253,230,138,0.45)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(cw * 0.32, ch * 0.3, 24, 0, Math.PI * 1.4); ctx.stroke();
        for (let i = 0; i < 45; i++) {
          ctx.fillStyle = i % 3 === 0 ? '#fde68a' : '#e0f2fe';
          ctx.beginPath(); ctx.arc(rng() * cw, rng() * ch * 0.72, 1 + rng() * 2.2, 0, Math.PI * 2); ctx.fill();
        }
        // Spire silhouette
        ctx.fillStyle = '#0c162c';
        ctx.beginPath(); ctx.moveTo(0, ch); ctx.lineTo(0, ch * 0.72); ctx.lineTo(cw * 0.45, ch * 0.68); ctx.lineTo(cw * 0.5, ch * 0.44); ctx.lineTo(cw * 0.55, ch * 0.68); ctx.lineTo(cw, ch * 0.74); ctx.lineTo(cw, ch); ctx.fill();
      } else {
        // Default 'alpine': Snow-capped northern peaks & glacial reflection lake
        const sg = ctx.createLinearGradient(0, 0, 0, ch * 0.65);
        sg.addColorStop(0, '#2a58a8');
        sg.addColorStop(0.55, '#8ec2f0');
        sg.addColorStop(1, '#fce7c4');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, cw, ch);
        // Snow-capped mountain range
        ctx.fillStyle = '#486898';
        ctx.beginPath();
        ctx.moveTo(0, ch * 0.64);
        ctx.lineTo(cw * 0.24, ch * 0.28);
        ctx.lineTo(cw * 0.46, ch * 0.52);
        ctx.lineTo(cw * 0.72, ch * 0.22);
        ctx.lineTo(cw, ch * 0.62);
        ctx.closePath();
        ctx.fill();
        // Bright sunlit snow facets
        ctx.fillStyle = '#f0f8ff';
        ctx.beginPath(); ctx.moveTo(cw * 0.24, ch * 0.28); ctx.lineTo(cw * 0.34, ch * 0.46); ctx.lineTo(cw * 0.16, ch * 0.44); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cw * 0.72, ch * 0.22); ctx.lineTo(cw * 0.84, ch * 0.44); ctx.lineTo(cw * 0.62, ch * 0.42); ctx.closePath(); ctx.fill();
        // Alpine mirror lake
        const lg = ctx.createLinearGradient(0, ch * 0.62, 0, ch);
        lg.addColorStop(0, '#78a8dc'); lg.addColorStop(1, '#24467c');
        ctx.fillStyle = lg;
        ctx.fillRect(0, ch * 0.62, cw, ch * 0.38);
      }

      // Painterly impasto canvas brushstroke glaze across entire painting
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(18,24,42,0.045)';
        ctx.fillRect(rng() * cw, rng() * ch, 6 + rng() * 14, 2 + rng() * 3);
      }
    }, { srgb: true });
  }

  function getHeraldicFabricTex(primaryHex = '#1658eb', accentHex = '#e8c776', emblem = 'crystal') {
    const key = `heraldic_${primaryHex}_${accentHex}_${emblem}`;
    return getSharedCanvasTex(key, 256, 512, (ctx, w, h) => {
      // Rich shaded silk-brocade gradient
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, primaryHex);
      bg.addColorStop(1, primaryHex);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      // Deep velvet vignette shading
      const vig = ctx.createLinearGradient(0, 0, w, 0);
      vig.addColorStop(0, 'rgba(6,12,28,0.28)');
      vig.addColorStop(0.5, 'rgba(255,255,255,0.06)');
      vig.addColorStop(1, 'rgba(6,12,28,0.28)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Subtle repeating damask lattice
      ctx.strokeStyle = 'rgba(255,235,190,0.14)';
      ctx.lineWidth = 1.6;
      for (let y = 32; y < h - 32; y += 48) {
        for (let x = 32; x < w - 16; x += 48) {
          ctx.beginPath();
          ctx.moveTo(x, y - 16); ctx.lineTo(x + 16, y); ctx.lineTo(x, y + 16); ctx.lineTo(x - 16, y);
          ctx.closePath(); ctx.stroke();
        }
      }

      // Double champagne-gold heraldic border trim
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 9;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.lineWidth = 2.5;
      ctx.strokeRect(27, 27, w - 54, h - 54);

      if (emblem !== 'none') {
        const cx = w * 0.5, cy = h * 0.42;
        ctx.strokeStyle = accentHex;
        ctx.fillStyle = accentHex;
        if (emblem === 'fleur') {
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 58);
          ctx.quadraticCurveTo(cx + 22, cy - 20, cx, cy + 44);
          ctx.quadraticCurveTo(cx - 22, cy - 20, cx, cy - 58);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx - 28, cy + 4, 22, -Math.PI * 0.8, Math.PI * 0.4);
          ctx.arc(cx + 28, cy + 4, 22, Math.PI * 0.6, Math.PI * 1.8);
          ctx.stroke();
          ctx.fillRect(cx - 32, cy + 16, 64, 8);
        } else if (emblem === 'crest') {
          // Royal heraldic shield & cross
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(cx - 42, cy - 48);
          ctx.lineTo(cx + 42, cy - 48);
          ctx.lineTo(cx + 42, cy + 6);
          ctx.quadraticCurveTo(cx + 38, cy + 44, cx, cy + 62);
          ctx.quadraticCurveTo(cx - 38, cy + 44, cx - 42, cy + 6);
          ctx.closePath();
          ctx.stroke();
          ctx.fillRect(cx - 5, cy - 36, 10, 76);
          ctx.fillRect(cx - 28, cy - 8, 56, 10);
        } else {
          // Signature 8-ray snow-crystal star crest
          ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.stroke();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const len = i % 2 === 0 ? 54 : 34;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
            ctx.stroke();
          }
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
        }
      }
    }, { srgb: true });
  }

  function getPuddleSheenTex() {
    return getSharedCanvasTex('wet_puddle_sheen', 256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w * 0.44, h * 0.38, 10, w * 0.5, h * 0.5, w * 0.52);
      g.addColorStop(0.0, 'rgba(224,242,255,0.96)');
      g.addColorStop(0.45, 'rgba(164,206,246,0.88)');
      g.addColorStop(0.82, 'rgba(92,138,196,0.74)');
      g.addColorStop(1.0, 'rgba(42,70,112,0.52)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }, { srgb: true, linear: true });
  }

  /**
   * 1. Painted Panoramic Backdrop Plane (Flat or Curved Cyclorama)
   * Loads `worldTex.loadBackdropTexture(opts.url)` with graceful sky/fog blend,
   * subtle parallax, and optional warm night-window `emissiveMap`.
   */
  function createPaintedBackdropPlane(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      url = '',
      fallbackType,
      theme,
      width = 68,
      height = 28,
      curveRadius = 0,
      fog = true,
      opacity = 1.0,
      tint = 0xffffff,
      edgeFade = true,
      emissiveMap = null,
      emissiveColor = 0xffcf7a,
      emissiveIntensity,
      parallax = 0.12,
      segsX = 32,
      segsY = 4,
      depthWrite,
    } = opts;

    const g = new THREE.Group();
    const useCurve = Number(curveRadius) > 0;
    const geo = scope.geo(new THREE.PlaneGeometry(width, height, useCurve ? Math.max(8, segsX) : 2, Math.max(1, segsY)));

    if (useCurve) {
      const r = Math.max(width * 0.48, Number(curveRadius));
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const theta = Math.max(-1.22, Math.min(1.22, vx / r));
        pos.setX(i, Math.sin(theta) * r);
        pos.setZ(i, (1 - Math.cos(theta)) * r);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }

    const mapTex = (worldTex && typeof worldTex.loadBackdropTexture === 'function')
      ? worldTex.loadBackdropTexture(url, fallbackType || theme)
      : null;

    let resolvedEmissiveTex = null;
    if (emissiveMap === true) {
      resolvedEmissiveTex = getNightTownWindowsTex();
    } else if (typeof emissiveMap === 'string' && emissiveMap.trim()) {
      resolvedEmissiveTex = (worldTex && typeof worldTex.loadBackdropTexture === 'function')
        ? worldTex.loadBackdropTexture(emissiveMap, 'night')
        : null;
    } else if (emissiveMap && emissiveMap.isTexture) {
      resolvedEmissiveTex = emissiveMap;
    }

    const hasNightWindows = !!resolvedEmissiveTex;
    const baseEmissive = emissiveIntensity !== undefined
      ? emissiveIntensity
      : (hasNightWindows ? 0.95 : 0.34);

    const mat = scope.mat(new THREE.MeshStandardMaterial({
      map: mapTex,
      color: new THREE.Color(tint),
      emissive: new THREE.Color(hasNightWindows ? emissiveColor : tint),
      emissiveMap: hasNightWindows ? resolvedEmissiveTex : mapTex,
      emissiveIntensity: baseEmissive,
      alphaMap: edgeFade ? getBackdropFadeMaskTex() : null,
      transparent: edgeFade || opacity < 1.0,
      opacity,
      depthWrite: depthWrite !== undefined ? !!depthWrite : !edgeFade,
      roughness: 0.96,
      metalness: 0.0,
      fog: fog ?? true,
      side: THREE.FrontSide,
    }));

    const mesh = new THREE.Mesh(geo, mat);
    g.add(mesh);

    const baseTintCol = new THREE.Color(tint);
    const duskCol = new THREE.Color(0xffcfa2);
    const nightCol = new THREE.Color(0x6c88be);
    const tmpCol = new THREE.Color();

    function update(elapsed = 0, env = null, cameraX = undefined) {
      const camX = typeof cameraX === 'number'
        ? cameraX
        : (env && typeof env.cameraX === 'number' ? env.cameraX : 0);
      if (parallax) {
        const shift = Math.max(-width * 0.09, Math.min(width * 0.09, camX * parallax));
        mesh.position.x = shift;
      }
      if (env) {
        const dusk = env.duskFactor || 0;
        const night = env.nightFactor || 0;
        tmpCol.copy(baseTintCol);
        if (dusk > 0.01) tmpCol.lerp(duskCol, dusk * 0.42);
        if (night > 0.01) tmpCol.lerp(nightCol, night * 0.56);
        mat.color.copy(tmpCol);

        if (hasNightWindows) {
          const twinkle = 0.92 + 0.08 * Math.sin(elapsed * 2.4);
          mat.emissiveIntensity = baseEmissive * (0.12 + dusk * 0.85 + night * 1.35) * twinkle;
        } else {
          mat.emissiveIntensity = baseEmissive * (0.65 + (env.sunFactor || 0) * 0.5 + dusk * 0.35);
        }
      }
    }

    return attachHelperApi(g, {
      mesh,
      material: mat,
      texture: mapTex,
      update,
    }, () => scope.dispose());
  }

  /**
   * 2. High-Quality Soft Radial Ambient Occlusion Contact Shadow Decal
   * Grounds props, columns, tables, and pedestals at y = 0.008 to banish floating!
   */
  function createContactShadowDecal(arg1, arg2, arg3, arg4) {
    let extTracker = null;
    let w = 1.4;
    let d = 1.4;
    let opacity = 0.42;
    let y = 0.008;
    let color = 0x101828;
    let shape = 'oval';

    if (isTracker(arg1)) {
      extTracker = arg1;
      if (arg2 && typeof arg2 === 'object') {
        w = arg2.w ?? arg2.width ?? 1.4;
        d = arg2.d ?? arg2.depth ?? w;
        opacity = arg2.opacity ?? 0.42;
        y = arg2.y ?? 0.008;
        color = arg2.color ?? 0x101828;
        shape = arg2.shape ?? 'oval';
      } else {
        if (typeof arg2 === 'number') w = arg2;
        if (typeof arg3 === 'number') d = arg3; else d = w;
        if (typeof arg4 === 'number') opacity = arg4;
      }
    } else if (arg1 && typeof arg1 === 'object') {
      extTracker = isTracker(arg1.tracker) ? arg1.tracker : null;
      w = arg1.w ?? arg1.width ?? 1.4;
      d = arg1.d ?? arg1.depth ?? w;
      opacity = arg1.opacity ?? 0.42;
      y = arg1.y ?? 0.008;
      color = arg1.color ?? 0x101828;
      shape = arg1.shape ?? 'oval';
    } else {
      if (typeof arg1 === 'number') w = arg1;
      if (typeof arg2 === 'number') d = arg2; else d = w;
      if (typeof arg3 === 'number') opacity = arg3;
    }

    const scope = createLocalScope(extTracker);
    const geo = scope.geo(new THREE.PlaneGeometry(Math.max(0.05, w), Math.max(0.05, d)));
    geo.rotateX(-Math.PI * 0.5);

    const aoTex = getContactShadowTex(shape);
    const mat = scope.mat(new THREE.MeshBasicMaterial({
      color,
      alphaMap: aoTex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = y;
    mesh.renderOrder = 1;

    Object.defineProperty(mesh, 'mesh', {
      get() { return mesh; },
      enumerable: false,
      configurable: true,
    });
    return attachHelperApi(mesh, {
      setOpacity(v) { mat.opacity = v; },
    }, () => scope.dispose());
  }

  /**
   * 3. True Beveled Pointed Gothic Arch & Tracery Ribs (THREE.Shape + ExtrudeGeometry)
   * Replaces boxy pillar+beam arches with crisp beveled Gothic stonework & quatrefoil tracery!
   */
  function createExtrudedGothicArch(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      width = 3.2,
      height = 5.4,
      frameWidth = 0.36,
      depth = 0.46,
      springRatio = 0.62,
      color = 0xdbe5f2,
      accentColor = 0xe5c880,
      tracery = true,
      stainedGlass = false,
      glassTheme = 'cobalt',
      pillarBases = true,
      withShadow = false,
      scale = 1.0,
    } = opts;

    const g = new THREE.Group();
    const innerHalfW = Math.max(0.45, width * 0.5);
    const fw = Math.max(0.14, frameWidth);
    const outerHalfW = innerHalfW + fw;
    const springY = Math.max(0.5, height * Math.min(0.78, Math.max(0.35, springRatio)));
    const outerApexY = Math.max(springY + 0.6, height);
    const innerApexY = Math.max(springY + 0.35, outerApexY - fw * 1.15);
    const outerRise = outerApexY - springY;
    const innerRise = innerApexY - springY;

    const stoneMat = scope.mat(new THREE.MeshStandardMaterial({
      color,
      bumpMap: getBumpTex('ashlar'),
      bumpScale: 0.025,
      roughnessMap: getRoughTex('ashlar'),
      roughness: 0.72,
      metalness: 0.06,
    }));
    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.32,
      metalness: 0.82,
    }));

    // Single closed non-self-intersecting U-shaped Gothic pointed arch contour
    const archShape = new THREE.Shape();
    archShape.moveTo(-outerHalfW, 0);
    archShape.lineTo(-outerHalfW, springY);
    archShape.quadraticCurveTo(-outerHalfW, springY + outerRise * 0.62, 0, outerApexY);
    archShape.quadraticCurveTo(outerHalfW, springY + outerRise * 0.62, outerHalfW, springY);
    archShape.lineTo(outerHalfW, 0);
    archShape.lineTo(innerHalfW, 0);
    archShape.lineTo(innerHalfW, springY);
    archShape.quadraticCurveTo(innerHalfW, springY + innerRise * 0.62, 0, innerApexY);
    archShape.quadraticCurveTo(-innerHalfW, springY + innerRise * 0.62, -innerHalfW, springY);
    archShape.lineTo(-innerHalfW, 0);
    archShape.closePath();

    const archGeo = scope.geo(new THREE.ExtrudeGeometry(archShape, {
      depth,
      bevelEnabled: true,
      bevelThickness: Math.min(0.065, depth * 0.16),
      bevelSize: Math.min(0.055, fw * 0.18),
      bevelSegments: 3,
      curveSegments: 24,
    }));
    archGeo.translate(0, 0, -depth * 0.5);
    const archMesh = new THREE.Mesh(archGeo, stoneMat);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    g.add(archMesh);

    // Stepped inner archivolt molding for deep medieval masonry layering
    const stepW = fw * 0.42;
    const stepShape = new THREE.Shape();
    stepShape.moveTo(-(innerHalfW + stepW), 0);
    stepShape.lineTo(-(innerHalfW + stepW), springY);
    stepShape.quadraticCurveTo(-(innerHalfW + stepW), springY + (innerRise + stepW) * 0.62, 0, innerApexY + stepW * 1.05);
    stepShape.quadraticCurveTo(innerHalfW + stepW, springY + (innerRise + stepW) * 0.62, innerHalfW + stepW, springY);
    stepShape.lineTo(innerHalfW + stepW, 0);
    stepShape.lineTo(innerHalfW - 0.01, 0);
    stepShape.lineTo(innerHalfW - 0.01, springY);
    stepShape.quadraticCurveTo(innerHalfW - 0.01, springY + innerRise * 0.62, 0, innerApexY);
    stepShape.quadraticCurveTo(-(innerHalfW - 0.01), springY + innerRise * 0.62, -(innerHalfW - 0.01), springY);
    stepShape.lineTo(-(innerHalfW - 0.01), 0);
    stepShape.closePath();

    const stepDepth = depth * 1.16;
    const stepGeo = scope.geo(new THREE.ExtrudeGeometry(stepShape, {
      depth: stepDepth,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
      curveSegments: 20,
    }));
    stepGeo.translate(0, 0, -stepDepth * 0.5);
    g.add(new THREE.Mesh(stepGeo, stoneMat));

    // Sculpted keystone boss + gilded crest inlay at arch apex
    const keyGeo = scope.geo(new THREE.CylinderGeometry(fw * 0.44, fw * 0.28, fw * 0.92, 6));
    const keystone = new THREE.Mesh(keyGeo, stoneMat);
    keystone.position.set(0, (outerApexY + innerApexY) * 0.5, 0);
    keystone.scale.set(1.0, 1.0, (depth * 1.35) / Math.max(0.1, fw * 0.8));
    g.add(keystone);
    const keyGem = new THREE.Mesh(scope.geo(new THREE.OctahedronGeometry(fw * 0.22, 0)), goldMat);
    keyGem.position.set(0, (outerApexY + innerApexY) * 0.5, depth * 0.52);
    g.add(keyGem);

    // Carved beveled plinth bases & springline impost capitals
    if (pillarBases) {
      const plinthProfile = [
        new THREE.Vector2(fw * 0.86, 0),
        new THREE.Vector2(fw * 0.86, 0.14),
        new THREE.Vector2(fw * 0.72, 0.24),
        new THREE.Vector2(fw * 0.62, 0.36),
      ];
      const plinthGeo = scope.geo(new THREE.LatheGeometry(plinthProfile, 8));
      const capProfile = [
        new THREE.Vector2(fw * 0.58, 0),
        new THREE.Vector2(fw * 0.78, 0.12),
        new THREE.Vector2(fw * 0.84, 0.22),
        new THREE.Vector2(fw * 0.62, 0.26),
      ];
      const capGeo = scope.geo(new THREE.LatheGeometry(capProfile, 8));
      for (const side of [-1, 1]) {
        const cx = side * (innerHalfW + fw * 0.5);
        const pl = new THREE.Mesh(plinthGeo, stoneMat);
        pl.position.set(cx, 0, 0);
        pl.rotation.y = Math.PI / 8;
        const cp = new THREE.Mesh(capGeo, stoneMat);
        cp.position.set(cx, springY - 0.18, 0);
        cp.rotation.y = Math.PI / 8;
        const goldRing = new THREE.Mesh(scope.geo(new THREE.TorusGeometry(fw * 0.68, 0.024, 8, 16)), goldMat);
        goldRing.rotation.x = Math.PI * 0.5;
        goldRing.position.set(cx, springY - 0.04, 0);
        g.add(pl, cp, goldRing);

        if (withShadow) {
          const sh = createContactShadowDecal(scope, fw * 2.2, depth * 2.2, 0.38);
          sh.position.set(cx, 0.008, 0);
          g.add(sh);
        }
      }
    }

    // Gothic window tracery: slender center mullion, twin sub-lancet ribs & sculpted quatrefoil oculus
    if (tracery) {
      const oculusR = Math.min(innerHalfW * 0.34, innerRise * 0.26);
      const oculusY = springY + innerRise * 0.48;
      const ribR = Math.max(0.032, fw * 0.11);

      const mullionH = Math.max(0.2, oculusY - oculusR);
      const mullion = new THREE.Mesh(scope.geo(new THREE.CylinderGeometry(ribR, ribR * 1.08, mullionH, 8)), stoneMat);
      mullion.position.set(0, mullionH * 0.5, 0);
      g.add(mullion);

      // Oculus stone ring + inner 4-lobe quatrefoil cusps
      const ocRing = new THREE.Mesh(scope.geo(new THREE.TorusGeometry(oculusR, ribR * 1.15, 10, 28)), stoneMat);
      ocRing.position.set(0, oculusY, 0);
      g.add(ocRing);

      const foilR = oculusR * 0.34;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
        const cusp = new THREE.Mesh(scope.geo(new THREE.TorusGeometry(foilR, ribR * 0.65, 8, 16)), stoneMat);
        cusp.position.set(Math.cos(a) * oculusR * 0.48, oculusY + Math.sin(a) * oculusR * 0.48, 0);
        g.add(cusp);
      }

      // Twin sub-lancet curved Gothic ribs flanking the central mullion
      for (const side of [-1, 1]) {
        const subArchCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * innerHalfW * 0.98, springY - 0.04, 0),
          new THREE.Vector3(side * innerHalfW * 0.78, springY + innerRise * 0.32, 0),
          new THREE.Vector3(side * innerHalfW * 0.48, oculusY - oculusR * 0.45, 0),
          new THREE.Vector3(side * innerHalfW * 0.18, springY + innerRise * 0.24, 0),
          new THREE.Vector3(0, springY - 0.04, 0),
        ]);
        const subRib = new THREE.Mesh(scope.geo(new THREE.TubeGeometry(subArchCurve, 18, ribR * 0.9, 8, false)), stoneMat);
        g.add(subRib);
      }

      // Delicate gilded transom ring band at springline
      const transom = new THREE.Mesh(scope.geo(new THREE.BoxGeometry(innerHalfW * 1.98, ribR * 1.5, ribR * 1.8)), stoneMat);
      transom.position.set(0, springY - 0.04, 0);
      g.add(transom);
    }

    // Optional pointed-arch stained glass pane cut precisely to inner Gothic contour
    let glassMat = null;
    if (stainedGlass) {
      const glassShape = new THREE.Shape();
      glassShape.moveTo(-innerHalfW, 0);
      glassShape.lineTo(-innerHalfW, springY);
      glassShape.quadraticCurveTo(-innerHalfW, springY + innerRise * 0.62, 0, innerApexY);
      glassShape.quadraticCurveTo(innerHalfW, springY + innerRise * 0.62, innerHalfW, springY);
      glassShape.lineTo(innerHalfW, 0);
      glassShape.closePath();

      const gGeo = scope.geo(new THREE.ShapeGeometry(glassShape, 20));
      // Normalize UVs to [0..1] across pointed lancet pane
      const uv = gGeo.attributes.uv;
      const pos = gGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) + innerHalfW) / (innerHalfW * 2), pos.getY(i) / innerApexY);
      }
      uv.needsUpdate = true;

      const gTex = worldTex && typeof worldTex.stainedGlass === 'function' ? worldTex.stainedGlass(glassTheme) : null;
      glassMat = scope.mat(new THREE.MeshStandardMaterial({
        map: gTex,
        emissiveMap: gTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 1.25,
        roughness: 0.15,
        metalness: 0.08,
        side: THREE.DoubleSide,
      }));
      const pane = new THREE.Mesh(gGeo, glassMat);
      g.add(pane);
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function update(elapsed = 0, env = null) {
      if (glassMat && env) {
        glassMat.emissiveIntensity = 0.85 + (env.sunFactor || 0) * 0.7 + (env.duskFactor || 0) * 0.55 + (env.lightningFlash || 0) * 1.6;
      }
    }

    return attachHelperApi(g, {
      stoneMat,
      glassMat,
      update,
    }, () => scope.dispose());
  }

  /**
   * 4. Layered Painterly Foliage Cluster / Hanging Vines / Blossom Bush
   * Multi-plane intersecting alpha-tested botanical cards with organic breeze `sway(elapsed)`.
   */
  function createLayeredFoliageCluster(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      variant = opts.type || 'canopy', // 'canopy' | 'vine' | 'bush' | 'flowerbed'
      style = 'oak', // 'oak'|'mapleRed'|'mapleBlue'|'birch'|'cherry'|'snowPine'|'ivy'|'wisteria'|'rose'|'frostBloom'
      width = variant === 'vine' ? 1.6 : 2.6,
      height = variant === 'vine' ? 3.2 : 2.1,
      depth = variant === 'vine' ? 0.5 : 2.2,
      layers = variant === 'vine' ? 5 : 8,
      scale = 1.0,
      seed = 1,
      color = 0xffffff,
      swayAmp = 0.055,
      withShadow = variant === 'bush' || variant === 'flowerbed',
    } = opts;

    const g = new THREE.Group();
    const rng = makeHelperRng(seed * 419 + style.length * 31);
    const cardTex = getBotanicalCardTex(variant, style);
    const cardGeo = scope.geo(new THREE.PlaneGeometry(1, 1));
    if (variant === 'vine') {
      // Pivot vines at their top hanging edge (y = 0) so sway rocks naturally like real drapery
      cardGeo.translate(0, -0.5, 0);
    } else if (variant === 'bush' || variant === 'flowerbed') {
      cardGeo.translate(0, 0.44, 0);
    }

    const baseCol = new THREE.Color(color);
    const cards = [];
    const count = Math.max(3, Math.min(20, layers));

    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      // Slight luminance graduation: sunlit top cards brighter, inner/lower cards deeper
      const shade = 0.80 + t * 0.25;
      const mat = scope.mat(new THREE.MeshStandardMaterial({
        map: cardTex,
        color: baseCol.clone().multiplyScalar(shade),
        transparent: true,
        alphaTest: 0.32,
        side: THREE.DoubleSide,
        roughness: 0.84,
        metalness: 0.02,
      }));
      const m = new THREE.Mesh(cardGeo, mat);

      if (variant === 'vine') {
        const px = (t - 0.5) * width + (rng() - 0.5) * 0.22;
        const pz = (rng() - 0.5) * depth;
        const cw = (width / Math.max(2.2, count * 0.55)) * (0.85 + rng() * 0.45);
        const ch = height * (0.72 + rng() * 0.36);
        m.position.set(px, (rng() - 0.5) * 0.14, pz);
        m.scale.set(cw, ch, 1);
        m.rotation.set((rng() - 0.5) * 0.14, (rng() - 0.5) * 0.55, (rng() - 0.5) * 0.08);
      } else if (variant === 'bush' || variant === 'flowerbed') {
        const ang = (i / count) * Math.PI * 2 + rng() * 0.4;
        const rad = (0.12 + rng() * 0.32) * Math.min(width, depth);
        m.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
        const cw = width * (0.52 + rng() * 0.32);
        const ch = height * (0.58 + rng() * 0.38);
        m.scale.set(cw, ch, 1);
        m.rotation.set((rng() - 0.5) * 0.22, ang + Math.PI * 0.25, (rng() - 0.5) * 0.14);
      } else {
        // Multi-angle volumetric canopy cluster
        const ang = (i / count) * Math.PI * 2 + rng() * 0.5;
        const rad = (i === 0 ? 0 : 0.26 + rng() * 0.32);
        m.position.set(
          Math.cos(ang) * width * rad * 0.55,
          (t - 0.45) * height * 0.48 + (rng() - 0.5) * 0.2,
          Math.sin(ang) * depth * rad * 0.55
        );
        const cw = width * (0.55 + rng() * 0.34);
        const ch = height * (0.55 + rng() * 0.32);
        m.scale.set(cw, ch, 1);
        m.rotation.set((rng() - 0.5) * 0.38, ang * 0.8 + rng() * 0.7, (rng() - 0.5) * 0.2);
      }

      g.add(m);
      cards.push({
        mesh: m,
        baseRx: m.rotation.x,
        baseRz: m.rotation.z,
        phase: rng() * Math.PI * 2 + i * 0.75,
        speed: 1.35 + rng() * 0.85,
      });
    }

    if (withShadow) {
      const sh = createContactShadowDecal(scope, width * 0.95, depth * 0.95, 0.36);
      g.add(sh);
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function sway(elapsed = 0, strength = 1.0) {
      const amp = swayAmp * strength;
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        c.mesh.rotation.z = c.baseRz + Math.sin(elapsed * c.speed + c.phase) * amp;
        c.mesh.rotation.x = c.baseRx + Math.cos(elapsed * c.speed * 0.78 + c.phase) * amp * 0.55;
      }
    }

    function update(elapsed = 0, env = null) {
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.35;
      sway(elapsed, 0.65 + wind * 1.45);
    }

    return attachHelperApi(g, {
      sway,
      update,
    }, () => scope.dispose());
  }

  /**
   * 5. Lathe-Turned Cast-Iron Carved Lantern Post + Multi-Faceted Glass Cage + Candle Breath
   */
  function createCarvedLanternPost(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      height = 3.85,
      style = 'standing', // 'standing' | 'curved' | 'double'
      color,
      glowColor,
      glassColor,
      ironColor = 0x1e2430,
      goldTrim = true,
      withLight = true,
      withShadow = true,
      scale = 1.0,
    } = opts;

    const resolvedGlowColor = glowColor !== undefined
      ? glowColor
      : (color !== undefined ? color : 0xffc864);
    const glowColObj = new THREE.Color(resolvedGlowColor);
    const isCoolGlow = glowColObj.b > glowColObj.r + 0.12;
    const resolvedGlassColor = glassColor !== undefined
      ? glassColor
      : (isCoolGlow ? 0xe6f6ff : 0xfff3d4);

    const g = new THREE.Group();
    const ironMat = scope.mat(new THREE.MeshStandardMaterial({
      color: ironColor,
      bumpMap: getBumpTex('iron'),
      bumpScale: 0.018,
      roughnessMap: getRoughTex('iron'),
      roughness: 0.44,
      metalness: 0.82,
    }));
    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb45c,
      roughness: 0.28,
      metalness: 0.88,
    }));
    const glassMat = scope.mat(new THREE.MeshStandardMaterial({
      color: resolvedGlassColor,
      emissive: glowColObj.clone(),
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.86,
      roughness: 0.18,
      metalness: 0.05,
      depthWrite: false,
      side: THREE.FrontSide,
    }));
    const waxMat = scope.mat(new THREE.MeshStandardMaterial({
      color: isCoolGlow ? 0xeaf6ff : 0xfff7e2,
      emissive: glowColObj.clone(),
      emissiveIntensity: 0.34,
      roughness: 0.48,
    }));
    const wickFlameMat = scope.mat(new THREE.MeshBasicMaterial({
      color: isCoolGlow ? 0xe8fbff : 0xfff4c2,
      toneMapped: false,
    }));

    // Sculpted LatheGeometry cast-iron fluted post (zero plain cylinders!)
    const h = Math.max(1.8, height);
    const postProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.27, 0.12),
      new THREE.Vector2(0.21, 0.22),
      new THREE.Vector2(0.23, 0.28),
      new THREE.Vector2(0.16, 0.46),
      new THREE.Vector2(0.115, 0.68),
      new THREE.Vector2(0.14, 0.74),
      new THREE.Vector2(0.095, 0.82),
      new THREE.Vector2(0.072, h * 0.55),
      new THREE.Vector2(0.095, h * 0.58),
      new THREE.Vector2(0.062, h * 0.61),
      new THREE.Vector2(0.052, h - 0.34),
      new THREE.Vector2(0.11, h - 0.22),
      new THREE.Vector2(0.145, h - 0.12),
      new THREE.Vector2(0.095, h - 0.04),
      new THREE.Vector2(0.002, h),
    ];
    const postGeo = scope.geo(new THREE.LatheGeometry(postProfile, 12));
    const postMesh = new THREE.Mesh(postGeo, ironMat);
    postMesh.castShadow = true;
    g.add(postMesh);

    if (goldTrim) {
      [0.74, h * 0.58, h - 0.16].forEach((ry, idx) => {
        const ring = new THREE.Mesh(
          scope.geo(new THREE.TorusGeometry(idx === 0 ? 0.142 : idx === 1 ? 0.098 : 0.145, 0.015, 8, 16)),
          goldMat
        );
        ring.rotation.x = Math.PI * 0.5;
        ring.position.y = ry;
        g.add(ring);
      });
    }

    // Build reusable multi-faceted hexagonal glass lantern head with candle wick, inner glow & outer halo
    const flames = [];
    const innerHalos = [];
    const halos = [];
    const lanternPositions = [];

    if (style === 'double') {
      for (const side of [-1, 1]) {
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, h - 0.28, 0),
          new THREE.Vector3(side * 0.26, h + 0.08, 0),
          new THREE.Vector3(side * 0.54, h + 0.14, 0),
          new THREE.Vector3(side * 0.62, h - 0.06, 0),
        ]);
        g.add(new THREE.Mesh(scope.geo(new THREE.TubeGeometry(armCurve, 16, 0.024, 8, false)), ironMat));
        // Inner decorative filigree scroll beneath arm
        const scrollCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, h - 0.55, 0),
          new THREE.Vector3(side * 0.22, h - 0.42, 0),
          new THREE.Vector3(side * 0.34, h - 0.12, 0),
          new THREE.Vector3(side * 0.18, h - 0.15, 0),
        ]);
        g.add(new THREE.Mesh(scope.geo(new THREE.TubeGeometry(scrollCurve, 14, 0.014, 6, false)), ironMat));
        lanternPositions.push([side * 0.62, h - 0.48, 0]);
      }
    } else if (style === 'curved') {
      const crook = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, h - 0.12, 0),
        new THREE.Vector3(0.08, h + 0.34, 0),
        new THREE.Vector3(0.46, h + 0.48, 0),
        new THREE.Vector3(0.68, h + 0.18, 0),
      ]);
      g.add(new THREE.Mesh(scope.geo(new THREE.TubeGeometry(crook, 18, 0.028, 8, false)), ironMat));
      lanternPositions.push([0.68, h - 0.24, 0]);
    } else {
      lanternPositions.push([0, h + 0.02, 0]);
    }

    const cradleGeo = scope.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.08, 0.02),
      new THREE.Vector2(0.17, 0.11),
      new THREE.Vector2(0.15, 0.14),
    ], 6));
    const hoodGeo = scope.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.19, 0.08),
      new THREE.Vector2(0.11, 0.19),
      new THREE.Vector2(0.045, 0.26),
      new THREE.Vector2(0.015, 0.38),
      new THREE.Vector2(0.002, 0.42),
    ], 6));
    const glassCageGeo = scope.geo(new THREE.CylinderGeometry(0.192, 0.138, 0.396, 6));
    const ribGeo = scope.geo(new THREE.CylinderGeometry(0.0052, 0.0052, 0.415, 5));
    const candleGeo = scope.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.18, 8));
    const flameGeo = scope.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.026, 0.03),
      new THREE.Vector2(0.022, 0.07),
      new THREE.Vector2(0.008, 0.115),
      new THREE.Vector2(0.002, 0.135),
    ], 8));

    const glowTex = (worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc())
      || getSharedCanvasTex('lantern_inner_radial_glow', 128, 128, (ctx, w, hTex) => {
        const grd = ctx.createRadialGradient(w * 0.5, hTex * 0.5, 2, w * 0.5, hTex * 0.5, w * 0.49);
        grd.addColorStop(0.0, 'rgba(255,255,255,1.0)');
        grd.addColorStop(0.28, 'rgba(255,248,225,0.75)');
        grd.addColorStop(0.62, 'rgba(255,220,150,0.24)');
        grd.addColorStop(1.0, 'rgba(255,210,130,0.0)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, w, hTex);
      }, { srgb: true, linear: true });

    const upAxis = new THREE.Vector3(0, 1, 0);
    const ribStart = new THREE.Vector3();
    const ribEnd = new THREE.Vector3();
    const ribDir = new THREE.Vector3();

    lanternPositions.forEach(([lx, ly, lz]) => {
      const headGroup = new THREE.Group();
      headGroup.position.set(lx, ly, lz);

      const cradle = new THREE.Mesh(cradleGeo, ironMat);
      const pane = new THREE.Mesh(glassCageGeo, glassMat);
      pane.position.y = 0.32;
      pane.castShadow = false;
      pane.receiveShadow = false;
      pane.renderOrder = 1;
      const hood = new THREE.Mesh(hoodGeo, ironMat);
      hood.position.y = 0.52;
      headGroup.add(cradle, pane, hood);

      // 6 slender forged corner mullions aligned strictly to the hexagonal glass vertices
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sa = Math.sin(a);
        const ca = Math.cos(a);
        ribStart.set(sa * 0.141, 0.118, ca * 0.141);
        ribEnd.set(sa * 0.196, 0.522, ca * 0.196);
        const rib = new THREE.Mesh(ribGeo, ironMat);
        rib.position.copy(ribStart).add(ribEnd).multiplyScalar(0.5);
        ribDir.subVectors(ribEnd, ribStart).normalize();
        rib.quaternion.setFromUnitVectors(upAxis, ribDir);
        headGroup.add(rib);
      }

      // Inner wax candle + breathing teardrop flame
      const wax = new THREE.Mesh(candleGeo, waxMat);
      wax.position.y = 0.21;
      const flame = new THREE.Mesh(flameGeo, wickFlameMat);
      flame.position.y = 0.305;
      headGroup.add(wax, flame);
      flames.push(flame);

      // Soft inner radial Additive core glow inside the translucent glass cage
      const innerGlowMat = scope.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: isCoolGlow ? 0xdbf4ff : 0xffe9b0,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
      }));
      const innerGlow = new THREE.Sprite(innerGlowMat);
      innerGlow.position.y = 0.33;
      innerGlow.scale.set(0.68, 0.78, 1);
      innerGlow.renderOrder = 2;
      headGroup.add(innerGlow);
      innerHalos.push({ mat: innerGlowMat, sprite: innerGlow });

      // Soft outer atmospheric additive glow halo sprite
      const spMat = scope.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: resolvedGlowColor,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(spMat);
      halo.position.y = 0.34;
      halo.scale.set(1.85, 1.85, 1);
      halo.renderOrder = 3;
      headGroup.add(halo);
      halos.push({ mat: spMat, sprite: halo });

      g.add(headGroup);
    });

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(resolvedGlowColor, 2.4, 14, 1.65);
      const lp = lanternPositions[0];
      light.position.set(lp[0], lp[1] + 0.34, lp[2] + 0.22);
      g.add(light);
    }

    if (withShadow) {
      const sh = createContactShadowDecal(scope, 1.15, 1.15, 0.42);
      g.add(sh);
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    let forcedOn = false;
    function update(elapsed = 0, env = null) {
      const breath = 0.94 + 0.04 * Math.sin(elapsed * 4.8 + g.position.x * 1.3) + 0.02 * Math.sin(elapsed * 11.7);
      const dusk = env ? (env.duskFactor || 0) : 0;
      const night = env ? (env.nightFactor || 0) : 0;
      const fog = env ? (env.fogDensity || 0) : 0;

      // Preserve luminous warm/ice glow across dawn/day/indoor/dusk/night (never collapses dark)
      const glassBoost = forcedOn
        ? 1.85
        : env
          ? (1.28 + dusk * 0.38 + night * 0.62 + fog * 0.24)
          : 1.35;
      glassMat.emissiveIntensity = glassBoost * breath;

      const lv = forcedOn
        ? 1.35
        : env
          ? (0.48 + dusk * 0.62 + night * 0.98 + fog * 0.38)
          : 1.0;

      for (let i = 0; i < flames.length; i++) {
        const fl = flames[i];
        const fPulse = 0.90 + 0.16 * Math.sin(elapsed * 8.4 + i * 2.1);
        fl.scale.set(0.95 + 0.06 * Math.cos(elapsed * 7.2 + i), fPulse * Math.max(0.75, lv), 0.95 + 0.06 * Math.sin(elapsed * 6.5));
      }
      for (let i = 0; i < innerHalos.length; i++) {
        const innerOp = forcedOn
          ? 0.95
          : Math.min(0.95, (0.68 + dusk * 0.16 + night * 0.24 + fog * 0.10) * breath);
        innerHalos[i].mat.opacity = innerOp;
        const isc = 0.66 + 0.08 * breath;
        innerHalos[i].sprite.scale.set(isc, isc * 1.14, 1);
      }
      for (let i = 0; i < halos.length; i++) {
        halos[i].mat.opacity = Math.min(0.92, (0.30 + lv * 0.42) * breath);
        const sc = 1.65 + 0.24 * breath + (night * 0.22 + dusk * 0.12);
        halos[i].sprite.scale.set(sc, sc, 1);
      }
      if (light) light.intensity = lv * 2.55 * breath;
    }

    return attachHelperApi(g, {
      light,
      glassMat,
      setForcedOn(v) { forcedOn = !!v; },
      isForcedOn() { return forcedOn; },
      update,
    }, () => scope.dispose());
  }

  /**
   * 6. Aristocratic Snow-Porcelain Afternoon Tea Service Set
   * LatheGeometry curved porcelain teapot (with swan spout & C-handle), 3-tier pastry stand,
   * teacups & saucers, embroidered lace doily, champagne-gold rims, and soft rising steam.
   */
  function createTeaServiceSet(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      scale = 1.0,
      includeStand = true,
      cups = 2,
      laceDoily = true,
      withSteam = true,
      porcelainColor = 0xf7fbff,
      goldColor = 0xe5c16b,
      accentBlue = 0x1658eb,
    } = opts;

    const g = new THREE.Group();

    const porcelainMat = scope.mat(new THREE.MeshPhysicalMaterial({
      color: porcelainColor,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    }));
    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: goldColor,
      roughness: 0.24,
      metalness: 0.9,
    }));
    const royalBlueMat = scope.mat(new THREE.MeshStandardMaterial({
      color: accentBlue,
      roughness: 0.34,
      metalness: 0.22,
    }));
    const teaMat = scope.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9a4814,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));

    // 1. Embroidered lace table doily
    if (laceDoily) {
      const doilyGeo = scope.geo(new THREE.PlaneGeometry(0.98, 0.76));
      doilyGeo.rotateX(-Math.PI * 0.5);
      const doilyMat = scope.mat(new THREE.MeshStandardMaterial({
        map: getLaceDoilyTex(),
        transparent: true,
        roughness: 0.88,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }));
      const doily = new THREE.Mesh(doilyGeo, doilyMat);
      doily.position.y = 0.004;
      g.add(doily);
    }

    // 2. Sculpted Snow-Porcelain Teapot (LatheGeometry body + TubeGeometry spout & handle)
    const potGroup = new THREE.Group();
    potGroup.position.set(-0.18, 0, 0.04);

    const potProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.062, 0.015),
      new THREE.Vector2(0.115, 0.055),
      new THREE.Vector2(0.125, 0.105),
      new THREE.Vector2(0.102, 0.155),
      new THREE.Vector2(0.068, 0.185),
      new THREE.Vector2(0.076, 0.198),
      new THREE.Vector2(0.065, 0.205),
    ];
    potGroup.add(new THREE.Mesh(scope.geo(new THREE.LatheGeometry(potProfile, 22)), porcelainMat));

    // Domed porcelain lid + gold finial knob + royal-blue & gold trim rings
    const lidProfile = [
      new THREE.Vector2(0.066, 0.198),
      new THREE.Vector2(0.058, 0.222),
      new THREE.Vector2(0.028, 0.238),
      new THREE.Vector2(0.002, 0.242),
    ];
    potGroup.add(new THREE.Mesh(scope.geo(new THREE.LatheGeometry(lidProfile, 18)), porcelainMat));
    const finial = new THREE.Mesh(scope.geo(new THREE.SphereGeometry(0.016, 10, 10)), goldMat);
    finial.position.y = 0.256;
    potGroup.add(finial);

    const potBand = new THREE.Mesh(scope.geo(new THREE.TorusGeometry(0.124, 0.0045, 8, 28)), goldMat);
    potBand.rotation.x = Math.PI * 0.5;
    potBand.position.y = 0.102;
    const potBlueBand = new THREE.Mesh(scope.geo(new THREE.TorusGeometry(0.074, 0.004, 8, 24)), royalBlueMat);
    potBlueBand.rotation.x = Math.PI * 0.5;
    potBlueBand.position.y = 0.194;
    potGroup.add(potBand, potBlueBand);

    // Swan-neck S-curved spout
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.095, 0.065, 0),
      new THREE.Vector3(0.155, 0.088, 0),
      new THREE.Vector3(0.175, 0.158, 0),
      new THREE.Vector3(0.208, 0.196, 0),
    ]);
    potGroup.add(new THREE.Mesh(scope.geo(new THREE.TubeGeometry(spoutCurve, 16, 0.013, 10, false)), porcelainMat));
    const spoutTip = new THREE.Mesh(scope.geo(new THREE.TorusGeometry(0.014, 0.003, 6, 14)), goldMat);
    spoutTip.position.set(0.208, 0.196, 0);
    spoutTip.rotation.y = Math.PI * 0.4;
    potGroup.add(spoutTip);

    // Graceful ear-scroll handle
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.072, 0.176, 0),
      new THREE.Vector3(-0.158, 0.188, 0),
      new THREE.Vector3(-0.182, 0.122, 0),
      new THREE.Vector3(-0.146, 0.064, 0),
      new THREE.Vector3(-0.098, 0.056, 0),
    ]);
    potGroup.add(new THREE.Mesh(scope.geo(new THREE.TubeGeometry(handleCurve, 18, 0.010, 8, false)), porcelainMat));
    potGroup.add(createContactShadowDecal(scope, 0.28, 0.28, 0.36));
    g.add(potGroup);

    // 3. Three-Tier Afternoon Tea Pastry Stand
    if (includeStand) {
      const standGroup = new THREE.Group();
      standGroup.position.set(0.22, 0, -0.08);

      const stemProfile = [
        new THREE.Vector2(0.002, 0),
        new THREE.Vector2(0.065, 0),
        new THREE.Vector2(0.045, 0.025),
        new THREE.Vector2(0.012, 0.05),
        new THREE.Vector2(0.010, 0.44),
        new THREE.Vector2(0.018, 0.46),
        new THREE.Vector2(0.002, 0.47),
      ];
      standGroup.add(new THREE.Mesh(scope.geo(new THREE.LatheGeometry(stemProfile, 14)), goldMat));

      const topLoop = new THREE.Mesh(scope.geo(new THREE.TorusGeometry(0.032, 0.006, 8, 18)), goldMat);
      topLoop.position.y = 0.50;
      standGroup.add(topLoop);

      const pastryColors = [0x93c5fd, 0xf9a8d4, 0xfef08a, 0xfdba74, 0xe9d5ff, 0xfff7ed];
      const tiers = [
        { y: 0.06, r: 0.17, treats: 6 },
        { y: 0.22, r: 0.135, treats: 5 },
        { y: 0.37, r: 0.10, treats: 3 },
      ];
      tiers.forEach((tier, ti) => {
        const plateProfile = [
          new THREE.Vector2(0.012, 0),
          new THREE.Vector2(tier.r * 0.78, 0.004),
          new THREE.Vector2(tier.r, 0.022),
          new THREE.Vector2(tier.r * 0.96, 0.024),
          new THREE.Vector2(tier.r * 0.75, 0.008),
          new THREE.Vector2(0.012, 0.008),
        ];
        const plate = new THREE.Mesh(scope.geo(new THREE.LatheGeometry(plateProfile, 22)), porcelainMat);
        plate.position.y = tier.y;
        const rim = new THREE.Mesh(scope.geo(new THREE.TorusGeometry(tier.r * 0.985, 0.0032, 6, 26)), goldMat);
        rim.rotation.x = Math.PI * 0.5;
        rim.position.y = tier.y + 0.023;
        standGroup.add(plate, rim);

        // Sculpted macarons & berry tarts on each tier
        for (let m = 0; m < tier.treats; m++) {
          const a = (m / tier.treats) * Math.PI * 2 + ti * 0.6;
          const pr = tier.r * 0.56;
          const treatMat = scope.mat(new THREE.MeshStandardMaterial({
            color: pastryColors[(m + ti * 2) % pastryColors.length],
            roughness: 0.62,
          }));
          const macaron = new THREE.Mesh(scope.geo(new THREE.CylinderGeometry(0.024, 0.025, 0.022, 12)), treatMat);
          macaron.position.set(Math.cos(a) * pr, tier.y + 0.018, Math.sin(a) * pr);
          standGroup.add(macaron);
          // Cream filling ring
          const cream = new THREE.Mesh(scope.geo(new THREE.TorusGeometry(0.023, 0.0045, 6, 12)), porcelainMat);
          cream.rotation.x = Math.PI * 0.5;
          cream.position.copy(macaron.position);
          standGroup.add(cream);
        }
      });

      standGroup.add(createContactShadowDecal(scope, 0.36, 0.36, 0.38));
      g.add(standGroup);
    }

    // 4. Porcelain Teacups, Saucers & Gilded Spoons
    const cupCount = Math.max(0, Math.min(4, cups));
    const saucerGeo = scope.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.044, 0),
      new THREE.Vector2(0.078, 0.016),
      new THREE.Vector2(0.075, 0.019),
      new THREE.Vector2(0.042, 0.005),
      new THREE.Vector2(0.002, 0.005),
    ], 18));
    const cupGeo = scope.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.006),
      new THREE.Vector2(0.026, 0.006),
      new THREE.Vector2(0.038, 0.028),
      new THREE.Vector2(0.048, 0.062),
      new THREE.Vector2(0.045, 0.064),
      new THREE.Vector2(0.035, 0.028),
      new THREE.Vector2(0.023, 0.011),
      new THREE.Vector2(0.002, 0.011),
    ], 18));
    const cupHandleGeo = scope.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.044, 0.056, 0),
      new THREE.Vector3(0.068, 0.052, 0),
      new THREE.Vector3(0.064, 0.024, 0),
      new THREE.Vector3(0.036, 0.020, 0),
    ]), 10, 0.0045, 6, false));
    const cupRimGeo = scope.geo(new THREE.TorusGeometry(0.0465, 0.0022, 6, 18));
    const teaDiscGeo = scope.geo(new THREE.CircleGeometry(0.040, 16));
    teaDiscGeo.rotateX(-Math.PI * 0.5);

    const cupCoords = [
      [0.06, 0.20, 0.35],
      [-0.28, -0.18, -0.8],
      [0.34, 0.14, 1.1],
      [-0.04, -0.24, 2.2],
    ];
    for (let i = 0; i < cupCount; i++) {
      const [cx, cz, rotY] = cupCoords[i];
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      cg.rotation.y = rotY;
      const saucer = new THREE.Mesh(saucerGeo, porcelainMat);
      const cup = new THREE.Mesh(cupGeo, porcelainMat);
      const handle = new THREE.Mesh(cupHandleGeo, porcelainMat);
      const rim = new THREE.Mesh(cupRimGeo, goldMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = 0.063;
      const tea = new THREE.Mesh(teaDiscGeo, teaMat);
      tea.position.y = 0.048;
      // Gilded teaspoon resting on saucer rim
      const spoon = new THREE.Mesh(scope.geo(new THREE.BoxGeometry(0.088, 0.004, 0.009)), goldMat);
      spoon.position.set(-0.01, 0.014, 0.054);
      spoon.rotation.y = 0.25;
      cg.add(saucer, cup, handle, rim, tea, spoon, createContactShadowDecal(scope, 0.18, 0.18, 0.3));
      g.add(cg);
    }

    // 5. Delicate rising tea steam wisps
    const steamWisps = [];
    if (withSteam) {
      const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
      for (let i = 0; i < 3; i++) {
        const sm = scope.mat(new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xf4f9ff,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        }));
        const sp = new THREE.Sprite(sm);
        sp.position.set(0.02 + (i - 1) * 0.02, 0.24 + i * 0.07, 0.04);
        sp.scale.set(0.11, 0.16, 1);
        g.add(sp);
        steamWisps.push({ sprite: sp, mat: sm, phase: i * 2.1 });
      }
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function update(elapsed = 0) {
      for (let i = 0; i < steamWisps.length; i++) {
        const sw = steamWisps[i];
        const cycle = ((elapsed * 0.32 + sw.phase) % 1.0);
        sw.sprite.position.y = 0.21 + cycle * 0.28;
        sw.sprite.position.x = 0.02 + Math.sin(elapsed * 1.8 + sw.phase) * 0.025;
        sw.sprite.scale.set(0.07 + cycle * 0.10, 0.10 + cycle * 0.14, 1);
        sw.mat.opacity = Math.sin(cycle * Math.PI) * 0.26;
      }
    }

    return attachHelperApi(g, { update }, () => scope.dispose());
  }

  /**
   * 7. Detailed Hardcover Bookstack + Open Illuminated Manuscript + Copper Bookmark
   */
  function createDetailedBookstack(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      count = 5,
      openBook = true,
      openLayout = 'beside', // 'beside' | 'top'
      bookmark = true,
      leaning = 1,
      scale = 1.0,
      seed = 1,
      withShadow = true,
    } = opts;

    const g = new THREE.Group();
    const rng = makeHelperRng(seed * 911 + count * 37);

    const coverPalette = [0x1b3f8c, 0x7c1d2e, 0x1a4d36, 0x43266d, 0x5c3821, 0x264463, 0x8b3a1e];
    const pageMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.85 }));
    const goldMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xe5c16b, roughness: 0.28, metalness: 0.88 }));
    const copperMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xd4944c, roughness: 0.26, metalness: 0.9 }));

    function buildHardcoverBook(bw, bh, bd, colHex) {
      const bg = new THREE.Group();
      const leatherMat = scope.mat(new THREE.MeshStandardMaterial({
        color: colHex,
        bumpMap: getBumpTex('tapestry'),
        bumpScale: 0.006,
        roughness: 0.62,
        metalness: 0.06,
      }));
      const boardT = Math.min(0.012, bh * 0.16);
      const innerH = Math.max(0.018, bh - boardT * 2);

      // Top & bottom overhanging leather cover boards
      const boardGeo = scope.geo(new THREE.BoxGeometry(bw, boardT, bd));
      const botB = new THREE.Mesh(boardGeo, leatherMat);
      botB.position.y = boardT * 0.5;
      const topB = new THREE.Mesh(boardGeo, leatherMat);
      topB.position.y = bh - boardT * 0.5;
      bg.add(botB, topB);

      // Recessed cream parchment page block
      const pages = new THREE.Mesh(scope.geo(new THREE.BoxGeometry(bw - 0.018, innerH, bd - 0.022)), pageMat);
      pages.position.set(0.005, bh * 0.5, 0);
      bg.add(pages);

      // Rounded leather spine sleeve along -X edge
      const spineGeo = scope.geo(new THREE.CylinderGeometry(bh * 0.5, bh * 0.5, bd, 10, 1, false, 0, Math.PI));
      spineGeo.rotateX(Math.PI * 0.5);
      spineGeo.rotateZ(Math.PI * 0.5);
      const spine = new THREE.Mesh(spineGeo, leatherMat);
      spine.position.set(-bw * 0.5, bh * 0.5, 0);
      bg.add(spine);

      // Raised gold-foil spine bands & gilt cover border
      const bandCount = bh > 0.065 ? 4 : 3;
      for (let b = 0; b < bandCount; b++) {
        const bz = -bd * 0.36 + (b / Math.max(1, bandCount - 1)) * (bd * 0.72);
        const band = new THREE.Mesh(scope.geo(new THREE.TorusGeometry(bh * 0.505, 0.0038, 6, 12, Math.PI)), goldMat);
        band.rotation.z = Math.PI * 0.5;
        band.position.set(-bw * 0.5, bh * 0.5, bz);
        bg.add(band);
      }
      // Gilt front cover emblem line
      const giltLine = new THREE.Mesh(scope.geo(new THREE.BoxGeometry(bw * 0.62, 0.002, bd * 0.68)), goldMat);
      giltLine.position.y = bh + 0.0005;
      bg.add(giltLine);

      return bg;
    }

    // 1. Staggered stacked hardcover volumes
    let stackY = 0;
    const stackCount = Math.max(1, Math.min(10, count));
    for (let i = 0; i < stackCount; i++) {
      const shrink = 1.0 - (i / Math.max(2, stackCount)) * 0.24;
      const bw = (0.30 + rng() * 0.08) * shrink;
      const bd = (0.40 + rng() * 0.09) * shrink;
      const bh = 0.048 + rng() * 0.036;
      const col = coverPalette[(i + Math.floor(rng() * coverPalette.length)) % coverPalette.length];
      const book = buildHardcoverBook(bw, bh, bd, col);
      book.position.set((rng() - 0.5) * 0.045, stackY, (rng() - 0.5) * 0.045);
      book.rotation.y = (rng() - 0.5) * 0.52;
      g.add(book);
      stackY += bh;
    }

    // Optional casually leaning volumes against the stack
    const leanCount = Math.max(0, Math.min(2, leaning));
    for (let i = 0; i < leanCount; i++) {
      const lb = buildHardcoverBook(0.28, 0.052, 0.38, coverPalette[(i + 3) % coverPalette.length]);
      lb.position.set(-0.24 - i * 0.06, 0.14, (i - 0.5) * 0.06);
      lb.rotation.z = -1.18 + i * 0.14;
      lb.rotation.y = 0.18 * (i === 0 ? 1 : -1);
      g.add(lb);
    }

    // 2. Open Illuminated Manuscript with Curved Arched Pages & Copper Bookmark
    let bookmarkMesh = null;
    if (openBook) {
      const og = new THREE.Group();
      if (openLayout === 'top') {
        og.position.set(0.01, stackY + 0.005, 0.01);
        og.rotation.y = 0.22;
      } else {
        og.position.set(0.42, 0, 0.12);
        og.rotation.y = -0.34;
      }

      const openCoverMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0x18347a, roughness: 0.58 }));
      const lw = 0.24, ld = 0.33;
      for (const side of [-1, 1]) {
        const board = new THREE.Mesh(scope.geo(new THREE.BoxGeometry(lw, 0.012, ld)), openCoverMat);
        board.position.set(side * (lw * 0.5 + 0.004), 0.014, 0);
        board.rotation.z = -side * 0.06;
        og.add(board);
      }

      // Gently arched continuous open-book page spread
      const spreadW = lw * 1.92;
      const spreadD = ld * 0.92;
      const spreadGeo = scope.geo(new THREE.PlaneGeometry(spreadW, spreadD, 24, 4));
      spreadGeo.rotateX(-Math.PI * 0.5);
      const spos = spreadGeo.attributes.position;
      for (let i = 0; i < spos.count; i++) {
        const x = spos.getX(i);
        const halfT = Math.abs(x) / (spreadW * 0.5); // 0 at center gutter, 1 at outer page edge
        const arch = Math.sin(halfT * Math.PI) * 0.028 + halfT * 0.008;
        spos.setY(i, 0.022 + arch);
      }
      spos.needsUpdate = true;
      spreadGeo.computeVertexNormals();

      const spreadMat = scope.mat(new THREE.MeshStandardMaterial({
        map: getManuscriptSpreadTex(),
        roughness: 0.84,
        side: THREE.DoubleSide,
      }));
      og.add(new THREE.Mesh(spreadGeo, spreadMat));

      // Lower page thickness wedge beneath curled top spread
      const blockL = new THREE.Mesh(scope.geo(new THREE.BoxGeometry(lw * 0.92, 0.022, spreadD)), pageMat);
      blockL.position.set(-lw * 0.48, 0.022, 0);
      const blockR = blockL.clone();
      blockR.position.x = lw * 0.48;
      og.add(blockL, blockR);

      // 3. Copper Bookmark + Trailing Silk Ribbon
      if (bookmark) {
        const bmGroup = new THREE.Group();
        const strip = new THREE.Mesh(scope.geo(new THREE.BoxGeometry(0.026, 0.003, 0.24)), copperMat);
        strip.position.set(0.06, 0.052, 0.06);
        strip.rotation.y = 0.24;
        const medallion = new THREE.Mesh(scope.geo(new THREE.OctahedronGeometry(0.016, 0)), copperMat);
        medallion.scale.set(1, 0.25, 1.2);
        medallion.position.set(0.088, 0.054, 0.175);
        bmGroup.add(strip, medallion);

        const ribbonMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0x991b2e, roughness: 0.65 }));
        const ribbonCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.0, 0.024, 0.04),
          new THREE.Vector3(0.02, 0.028, spreadD * 0.52),
          new THREE.Vector3(0.05, 0.008, spreadD * 0.66),
          new THREE.Vector3(0.09, 0.005, spreadD * 0.78),
        ]);
        bmGroup.add(new THREE.Mesh(scope.geo(new THREE.TubeGeometry(ribbonCurve, 12, 0.005, 6, false)), ribbonMat));
        og.add(bmGroup);
        bookmarkMesh = bmGroup;
      }

      if (withShadow && openLayout === 'beside') {
        og.add(createContactShadowDecal(scope, 0.56, 0.42, 0.34));
      }
      g.add(og);
    }

    if (withShadow) {
      g.add(createContactShadowDecal(scope, 0.56, 0.58, 0.38));
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function update(elapsed = 0) {
      if (bookmarkMesh) {
        bookmarkMesh.rotation.y = Math.sin(elapsed * 1.2) * 0.015;
      }
    }

    return attachHelperApi(g, { update }, () => scope.dispose());
  }

  /**
   * 8. Beveled Gilded Baroque Frame Painting + Stylized Oil Artwork + Top Gallery Light Bar
   */
  function createOrnateFramePainting(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      width = 1.85,
      height = 1.42,
      frameWidth = 0.14,
      subject = 'alpine', // 'alpine'|'estate'|'seascape'|'stilllife'|'starry'|'portrait'
      seed = 1,
      frameColor = 0xdcb45c,
      withLightBar = true,
      withPointLight = false,
      scale = 1.0,
    } = opts;

    const g = new THREE.Group();
    const hw = width * 0.5;
    const hh = height * 0.5;
    const fw = Math.max(0.06, frameWidth);
    const iw = Math.max(0.2, hw - fw);
    const ih = Math.max(0.2, hh - fw);

    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: frameColor,
      bumpMap: getBumpTex('iron'),
      bumpScale: 0.008,
      roughness: 0.28,
      metalness: 0.86,
    }));
    const matLinerMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xf4eee0,
      roughness: 0.78,
    }));

    // Extruded beveled gilded picture frame with recessed inner opening
    const outerShape = new THREE.Shape();
    outerShape.moveTo(-hw, -hh);
    outerShape.lineTo(hw, -hh);
    outerShape.lineTo(hw, hh);
    outerShape.lineTo(-hw, hh);
    outerShape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-iw, -ih);
    hole.lineTo(iw, -ih);
    hole.lineTo(iw, ih);
    hole.lineTo(-iw, ih);
    hole.closePath();
    outerShape.holes.push(hole);

    const frameGeo = scope.geo(new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.036,
      bevelSize: 0.032,
      bevelSegments: 3,
    }));
    const frameMesh = new THREE.Mesh(frameGeo, goldMat);
    frameMesh.castShadow = true;
    g.add(frameMesh);

    // Cream velvet inner mat liner
    const linerShape = new THREE.Shape();
    linerShape.moveTo(-iw, -ih);
    linerShape.lineTo(iw, -ih);
    linerShape.lineTo(iw, ih);
    linerShape.lineTo(-iw, ih);
    linerShape.closePath();
    const liw = Math.max(0.14, iw - 0.045);
    const lih = Math.max(0.14, ih - 0.045);
    const lHole = new THREE.Path();
    lHole.moveTo(-liw, -lih);
    lHole.lineTo(liw, -lih);
    lHole.lineTo(liw, lih);
    lHole.lineTo(-liw, lih);
    lHole.closePath();
    linerShape.holes.push(lHole);
    const linerGeo = scope.geo(new THREE.ExtrudeGeometry(linerShape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 1,
    }));
    const liner = new THREE.Mesh(linerGeo, matLinerMat);
    liner.position.z = 0.015;
    g.add(liner);

    // Stylized Canvas2D oil painting canvas with subtle woven bump
    const artTex = getOilPaintingTex(subject, seed);
    const artMat = scope.mat(new THREE.MeshStandardMaterial({
      map: artTex,
      bumpMap: getBumpTex('tapestry'),
      bumpScale: 0.005,
      roughness: 0.48,
      metalness: 0.04,
    }));
    const canvasMesh = new THREE.Mesh(scope.geo(new THREE.PlaneGeometry(liw * 2.04, lih * 2.04)), artMat);
    canvasMesh.position.z = 0.028;
    g.add(canvasMesh);

    // Corner baroque rosette ornaments & top crest medallion
    const rosetteGeo = scope.geo(new THREE.CylinderGeometry(fw * 0.42, fw * 0.52, 0.04, 8));
    rosetteGeo.rotateX(Math.PI * 0.5);
    [[-hw + fw * 0.5, -hh + fw * 0.5], [hw - fw * 0.5, -hh + fw * 0.5], [-hw + fw * 0.5, hh - fw * 0.5], [hw - fw * 0.5, hh - fw * 0.5]].forEach(([cx, cy]) => {
      const r = new THREE.Mesh(rosetteGeo, goldMat);
      r.position.set(cx, cy, 0.092);
      g.add(r);
    });
    const crest = new THREE.Mesh(scope.geo(new THREE.OctahedronGeometry(fw * 0.58, 0)), goldMat);
    crest.scale.set(1.25, 0.72, 0.38);
    crest.position.set(0, hh + fw * 0.16, 0.075);
    g.add(crest);

    // Top museum gallery picture light bar
    let lampMat = null;
    let glowMat = null;
    let light = null;
    if (withLightBar) {
      const barW = Math.min(width * 0.58, 1.15);
      const barY = hh + 0.16;
      const barZ = 0.34;
      for (const sx of [-barW * 0.34, barW * 0.34]) {
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx, hh - 0.04, 0.04),
          new THREE.Vector3(sx, barY + 0.06, 0.14),
          new THREE.Vector3(sx, barY, barZ),
        ]);
        g.add(new THREE.Mesh(scope.geo(new THREE.TubeGeometry(armCurve, 12, 0.012, 6, false)), goldMat));
      }
      const hood = new THREE.Mesh(scope.geo(new THREE.CylinderGeometry(0.028, 0.028, barW, 12, 1, false, 0, Math.PI * 1.25)), goldMat);
      hood.rotation.z = Math.PI * 0.5;
      hood.rotation.x = -0.55;
      hood.position.set(0, barY, barZ);
      g.add(hood);

      lampMat = scope.mat(new THREE.MeshStandardMaterial({
        color: 0xfff5d6,
        emissive: new THREE.Color(0xffd78a),
        emissiveIntensity: 2.2,
        roughness: 0.18,
      }));
      const bulbStrip = new THREE.Mesh(scope.geo(new THREE.CylinderGeometry(0.015, 0.015, barW * 0.9, 8)), lampMat);
      bulbStrip.rotation.z = Math.PI * 0.5;
      bulbStrip.position.set(0, barY - 0.014, barZ - 0.008);
      g.add(bulbStrip);

      // Soft warm gallery wash glow across top of oil canvas
      const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
      glowMat = scope.mat(new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0xffdf9e,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const wash = new THREE.Mesh(scope.geo(new THREE.PlaneGeometry(width * 0.92, height * 0.72)), glowMat);
      wash.position.set(0, hh * 0.22, 0.055);
      g.add(wash);

      if (withPointLight) {
        light = new THREE.PointLight(0xffd68a, 1.35, 5.5, 1.8);
        light.position.set(0, barY - 0.12, barZ - 0.05);
        g.add(light);
      }
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function update(elapsed = 0, env = null) {
      if (!lampMat) return;
      const lv = env ? (0.55 + (env.duskFactor || 0) * 0.55 + (env.nightFactor || 0) * 0.85) : 1.0;
      const pulse = 0.97 + 0.03 * Math.sin(elapsed * 3.1);
      lampMat.emissiveIntensity = 1.9 * lv * pulse;
      if (glowMat) glowMat.opacity = Math.min(0.45, 0.22 * lv * pulse);
      if (light) light.intensity = 1.35 * lv * pulse;
    }

    return attachHelperApi(g, {
      lampMat,
      light,
      update,
    }, () => scope.dispose());
  }

  /**
   * 9. Draped Sinusoidal-Pleat Fabric Banner / Tapestry / Window Curtain
   * Vertex-sculpted PlaneGeometry folds + golden tassel fringe hem + hanging rod + gentle sway.
   */
  function createDrapedFabricBanner(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      style = 'banner', // 'banner' | 'tapestry' | 'curtain'
      width = style === 'tapestry' ? 2.4 : 1.15,
      height = style === 'curtain' ? 4.4 : 3.0,
      primaryColor = '#1658eb',
      accentColor = '#e8c776',
      emblem = style === 'curtain' ? 'none' : 'crystal',
      pleats = style === 'curtain' ? 5 : 3,
      foldDepth = style === 'curtain' ? 0.14 : 0.075,
      swallowtail = style === 'banner',
      tieBack = style === 'curtain',
      fringe = true,
      withRod = true,
      anchor = 'center', // 'center' | 'top'
      scale = 1.0,
    } = opts;

    const g = new THREE.Group();
    const inner = new THREE.Group();
    if (anchor === 'top') inner.position.y = -height * 0.5;
    g.add(inner);

    const segsX = 24;
    const segsY = 20;
    const clothGeo = scope.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
    const pos = clothGeo.attributes.position;
    const restPos = new Float32Array(pos.array.length);

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      const u = (x / width) + 0.5; // 0..1 left to right
      const downT = 0.5 - (y / height); // 0 at top rod, 1 at bottom hem

      // Multi-harmonic sinusoidal vertical pleats growing deeper below the rod
      const pleatWave = Math.sin(u * pleats * Math.PI * 2) * foldDepth * (0.28 + 0.72 * downT)
        + Math.sin(u * pleats * Math.PI * 4 + 0.6) * (foldDepth * 0.24 * downT);
      let z = pleatWave + Math.sin(downT * Math.PI) * 0.035;

      // Optional swallowtail V-notch or pointed heraldic hem
      if (swallowtail && downT > 0.78) {
        const hemFactor = (downT - 0.78) / 0.22;
        const centerDist = Math.abs(u - 0.5) * 2.0; // 0 at center, 1 at outer edges
        y += (1.0 - centerDist) * height * 0.13 * hemFactor;
      }

      // Optional gathered curtain tie-back pinch at lower-mid waist
      if (tieBack) {
        const waist = Math.exp(-Math.pow((downT - 0.62) / 0.16, 2));
        x *= (1.0 - waist * 0.36);
        z += waist * 0.06;
      }

      pos.setXYZ(i, x, y, z);
      restPos[i * 3] = x;
      restPos[i * 3 + 1] = y;
      restPos[i * 3 + 2] = z;
    }
    pos.needsUpdate = true;
    clothGeo.computeVertexNormals();

    const pHex = typeof primaryColor === 'number' ? '#' + new THREE.Color(primaryColor).getHexString() : primaryColor;
    const aHex = typeof accentColor === 'number' ? '#' + new THREE.Color(accentColor).getHexString() : accentColor;
    const clothMat = scope.mat(new THREE.MeshStandardMaterial({
      map: getHeraldicFabricTex(pHex, aHex, emblem),
      bumpMap: getBumpTex('tapestry'),
      bumpScale: 0.014,
      roughnessMap: getRoughTex('tapestry'),
      roughness: 0.80,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }));
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.castShadow = true;
    inner.add(clothMesh);

    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.30,
      metalness: 0.86,
    }));

    // Top turned crossbar rod + sculpted finials
    if (withRod) {
      const rodLen = width + 0.34;
      const rod = new THREE.Mesh(scope.geo(new THREE.CylinderGeometry(0.032, 0.032, rodLen, 12)), goldMat);
      rod.rotation.z = Math.PI * 0.5;
      rod.position.set(0, height * 0.5 + 0.03, 0);
      inner.add(rod);

      const finGeo = scope.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0),
        new THREE.Vector2(0.056, 0.035),
        new THREE.Vector2(0.036, 0.085),
        new THREE.Vector2(0.014, 0.145),
        new THREE.Vector2(0.002, 0.17),
      ], 10));
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(finGeo, goldMat);
        fin.rotation.z = -side * Math.PI * 0.5;
        fin.position.set(side * (rodLen * 0.5), height * 0.5 + 0.03, 0);
        inner.add(fin);
      }
    }

    // Golden tassel fringe along the lower cloth hem
    const fringeGroup = new THREE.Group();
    if (fringe) {
      const tassels = Math.max(10, Math.round(width * 14));
      const tasselGeo = scope.geo(new THREE.CylinderGeometry(0.008, 0.013, 0.15, 6));
      for (let i = 0; i < tassels; i++) {
        const u = i / Math.max(1, tassels - 1);
        const tx = (u - 0.5) * width * (tieBack ? 0.94 : 0.98);
        let ty = -height * 0.5 - 0.07;
        if (swallowtail) {
          ty += (1.0 - Math.abs(u - 0.5) * 2.0) * height * 0.13;
        }
        const tz = Math.sin(u * pleats * Math.PI * 2) * foldDepth;
        const tMesh = new THREE.Mesh(tasselGeo, goldMat);
        tMesh.position.set(tx, ty, tz);
        fringeGroup.add(tMesh);
      }
      inner.add(fringeGroup);
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function sway(elapsed = 0, strength = 1.0) {
      const amp = 0.045 * strength;
      for (let i = 0; i < pos.count; i++) {
        const rx = restPos[i * 3];
        const ry = restPos[i * 3 + 1];
        const rz = restPos[i * 3 + 2];
        const downT = Math.max(0, Math.min(1, 0.5 - (ry / height)));
        const weight = downT * downT;
        const wave = Math.sin(elapsed * 1.9 + rx * 2.2 - downT * 3.1) * amp * weight;
        pos.setZ(i, rz + wave);
        pos.setX(i, rx + Math.cos(elapsed * 1.35 + downT * 2.4) * amp * 0.25 * weight);
      }
      pos.needsUpdate = true;
      fringeGroup.position.z = Math.sin(elapsed * 1.9 - 3.1) * amp * 0.9;
    }

    function update(elapsed = 0, env = null) {
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.35;
      sway(elapsed, 0.5 + wind * 1.45);
    }

    return attachHelperApi(g, {
      clothMesh,
      sway,
      update,
    }, () => scope.dispose());
  }

  /**
   * 10. Organic Irregular High-Clearcoat Wet Puddle Mirror + Dynamic Raindrop Ripples
   */
  function createWetPuddleMirror(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      radiusX = opts.width ? opts.width * 0.5 : 1.45,
      radiusZ = opts.depth ? opts.depth * 0.5 : 0.95,
      color = 0x8fb8e6,
      opacity = 0.80,
      seed = 1,
      ripples = true,
      alwaysRipple = false,
      y = 0.012,
    } = opts;

    const g = new THREE.Group();
    const rng = makeHelperRng(seed * 613 + 17);

    // Organic harmonic-perturbed irregular contour (zero geometric ovals or squares!)
    const p1 = rng() * Math.PI * 2;
    const p2 = rng() * Math.PI * 2;
    const p3 = rng() * Math.PI * 2;
    const contourPts = [];
    const segs = 36;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const mod = 1.0
        + 0.18 * Math.cos(2 * a + p1)
        + 0.12 * Math.sin(3 * a + p2)
        + 0.07 * Math.cos(5 * a + p3);
      contourPts.push(new THREE.Vector2(Math.cos(a) * radiusX * mod, Math.sin(a) * radiusZ * mod));
    }

    const shape = new THREE.Shape();
    const lastPt = contourPts[contourPts.length - 1];
    const firstMidX = (lastPt.x + contourPts[0].x) * 0.5;
    const firstMidY = (lastPt.y + contourPts[0].y) * 0.5;
    shape.moveTo(firstMidX, firstMidY);
    for (let i = 0; i < contourPts.length; i++) {
      const curr = contourPts[i];
      const next = contourPts[(i + 1) % contourPts.length];
      shape.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
    }
    shape.closePath();

    const puddleGeo = scope.geo(new THREE.ShapeGeometry(shape, 16));
    puddleGeo.computeBoundingBox();
    const bb = puddleGeo.boundingBox;
    const spanX = Math.max(0.01, bb.max.x - bb.min.x);
    const spanY = Math.max(0.01, bb.max.y - bb.min.y);
    const uv = puddleGeo.attributes.uv;
    const pos = puddleGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - bb.min.x) / spanX, (pos.getY(i) - bb.min.y) / spanY);
    }
    uv.needsUpdate = true;
    puddleGeo.rotateX(-Math.PI * 0.5);

    // Subtle darkened damp-stone wet perimeter rim beneath the puddle mirror
    const dampRimMat = scope.mat(new THREE.MeshBasicMaterial({
      color: 0x162235,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const dampRim = new THREE.Mesh(puddleGeo, dampRimMat);
    dampRim.scale.set(1.11, 1, 1.11);
    dampRim.position.y = y - 0.003;
    g.add(dampRim);

    const puddleMat = scope.mat(new THREE.MeshPhysicalMaterial({
      map: getPuddleSheenTex(),
      color: new THREE.Color(color),
      roughness: 0.04,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 1.0,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    const puddleMesh = new THREE.Mesh(puddleGeo, puddleMat);
    puddleMesh.position.y = y;
    puddleMesh.renderOrder = 2;
    g.add(puddleMesh);

    // Pool of expanding concentric raindrop ripple rings
    const ripplePool = [];
    if (ripples) {
      const ringGeo = scope.geo(new THREE.RingGeometry(0.76, 1.0, 24));
      ringGeo.rotateX(-Math.PI * 0.5);
      for (let i = 0; i < 4; i++) {
        const rm = scope.mat(new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const rMesh = new THREE.Mesh(ringGeo, rm);
        rMesh.position.set(
          (rng() - 0.5) * radiusX * 0.85,
          y + 0.004,
          (rng() - 0.5) * radiusZ * 0.85
        );
        rMesh.scale.setScalar(0.05);
        g.add(rMesh);
        ripplePool.push({
          mesh: rMesh,
          mat: rm,
          offset: i * 0.43 + rng() * 0.3,
          manualStart: -10,
          maxR: Math.min(radiusX, radiusZ) * (0.28 + rng() * 0.16),
        });
      }
    }

    let lastElapsed = 0;
    let manualCursor = 0;
    const baseCol = new THREE.Color(color);
    const duskCol = new THREE.Color(0xdba892);
    const nightCol = new THREE.Color(0x3a5a92);

    function triggerRipple(localX = 0, localZ = 0) {
      if (!ripplePool.length) return;
      const slot = ripplePool[manualCursor % ripplePool.length];
      manualCursor++;
      slot.mesh.position.x = localX;
      slot.mesh.position.z = localZ;
      slot.manualStart = lastElapsed;
    }

    function update(elapsed = 0, env = null) {
      lastElapsed = elapsed;
      const rain = env && typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
      if (env) {
        const c = baseCol.clone();
        if (env.duskFactor > 0.01) c.lerp(duskCol, env.duskFactor * 0.45);
        if (env.nightFactor > 0.01) c.lerp(nightCol, env.nightFactor * 0.52);
        puddleMat.color.copy(c);
      }

      const activeRain = alwaysRipple ? Math.max(0.55, rain) : rain;
      for (let i = 0; i < ripplePool.length; i++) {
        const rp = ripplePool[i];
        const manualAge = elapsed - rp.manualStart;
        if (manualAge >= 0 && manualAge < 1.25) {
          const t = manualAge / 1.25;
          rp.mesh.scale.setScalar(0.04 + t * rp.maxR * 1.35);
          rp.mat.opacity = Math.pow(1.0 - t, 2) * 0.62;
        } else if (activeRain > 0.04) {
          const speed = 0.72 + activeRain * 0.65;
          const t = ((elapsed * speed + rp.offset) % 1.0);
          rp.mesh.scale.setScalar(0.04 + t * rp.maxR);
          rp.mat.opacity = Math.pow(1.0 - t, 2.2) * Math.min(0.55, 0.22 + activeRain * 0.45);
        } else {
          rp.mat.opacity = 0;
        }
      }
    }

    return attachHelperApi(g, {
      mesh: puddleMesh,
      material: puddleMat,
      triggerRipple,
      update,
    }, () => scope.dispose());
  }

  /**
   * 11. Natural Ground Scatter Cluster (Petals / Snowdrifts / Pebbles / Leaves / Letters / Moss)
   * Single-draw-call InstancedMesh floor detailing to banish bare flat ground planes!
   */
  function createGroundScatterCluster(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      type = opts.kind || 'leaves', // 'petals'|'snow'|'pebbles'|'stones'|'leaves'|'papers'|'letters'|'moss'
      count = 24,
      radius = 2.8,
      width,
      depth,
      scale = 1.0,
      seed = 1,
      color,
      y = 0.012,
    } = opts;

    const g = new THREE.Group();
    const rng = makeHelperRng(seed * 1301 + type.charCodeAt(0) * 71);
    const n = Math.max(2, Math.min(120, count));
    const kind = String(type).toLowerCase();

    let geo;
    let mat;
    let baseY = y;
    let flutter = false;

    if (kind === 'snow' || kind === 'snowdrifts') {
      geo = scope.geo(new THREE.SphereGeometry(0.46, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52));
      geo.scale(1.35, 0.32, 0.95);
      mat = scope.mat(new THREE.MeshPhysicalMaterial({
        color: color ?? 0xf0f7ff,
        roughness: 0.48,
        clearcoat: 0.35,
        clearcoatRoughness: 0.42,
      }));
      baseY = 0.0;
    } else if (kind === 'pebbles' || kind === 'stones') {
      geo = scope.geo(new THREE.DodecahedronGeometry(0.11, 1));
      geo.scale(1.25, 0.52, 0.92);
      mat = scope.mat(new THREE.MeshStandardMaterial({
        color: color ?? 0x9aa6b8,
        bumpMap: getBumpTex('cobble'),
        bumpScale: 0.012,
        roughness: 0.84,
      }));
      baseY = 0.032;
    } else if (kind === 'papers' || kind === 'letters') {
      geo = scope.geo(new THREE.PlaneGeometry(0.24, 0.32, 4, 4));
      geo.rotateX(-Math.PI * 0.5);
      const pPos = geo.attributes.position;
      for (let i = 0; i < pPos.count; i++) {
        const px = pPos.getX(i), pz = pPos.getZ(i);
        pPos.setY(i, (px * px + pz * pz) * 0.22);
      }
      pPos.needsUpdate = true;
      geo.computeVertexNormals();
      mat = scope.mat(new THREE.MeshStandardMaterial({
        map: getLetterParchmentTex(color ? '#' + new THREE.Color(color).getHexString() : '#9b1c2c'),
        roughness: 0.86,
        side: THREE.DoubleSide,
      }));
      baseY = y + 0.004;
      flutter = true;
    } else if (kind === 'moss') {
      geo = scope.geo(new THREE.SphereGeometry(0.24, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5));
      geo.scale(1.3, 0.26, 1.05);
      mat = scope.mat(new THREE.MeshStandardMaterial({
        color: color ?? 0x3b6e3e,
        roughness: 0.95,
      }));
      baseY = 0.0;
    } else if (kind === 'petals') {
      geo = scope.geo(new THREE.PlaneGeometry(0.15, 0.15, 2, 2));
      geo.rotateX(-Math.PI * 0.5);
      const pPos = geo.attributes.position;
      for (let i = 0; i < pPos.count; i++) {
        const px = pPos.getX(i);
        pPos.setY(i, px * px * 1.4);
      }
      pPos.needsUpdate = true;
      geo.computeVertexNormals();
      const petalTex = worldTex && typeof worldTex.leafSprite === 'function' ? worldTex.leafSprite('petal') : null;
      mat = scope.mat(new THREE.MeshStandardMaterial({
        map: petalTex,
        color: color ?? 0xffffff,
        transparent: true,
        alphaTest: 0.28,
        roughness: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }));
      baseY = y + 0.005;
      flutter = true;
    } else {
      // Default 'leaves': curled fallen autumn maple / woodland leaves
      geo = scope.geo(new THREE.PlaneGeometry(0.24, 0.24, 2, 2));
      geo.rotateX(-Math.PI * 0.5);
      const lPos = geo.attributes.position;
      for (let i = 0; i < lPos.count; i++) {
        const lx = lPos.getX(i), lz = lPos.getZ(i);
        lPos.setY(i, (lx * lx + lz * lz) * 0.75);
      }
      lPos.needsUpdate = true;
      geo.computeVertexNormals();
      const leafTex = worldTex && typeof worldTex.leafSprite === 'function' ? worldTex.leafSprite('maple') : null;
      mat = scope.mat(new THREE.MeshStandardMaterial({
        map: leafTex,
        color: color ?? 0xffffff,
        transparent: true,
        alphaTest: 0.30,
        roughness: 0.80,
        side: THREE.DoubleSide,
        depthWrite: false,
      }));
      baseY = y + 0.006;
      flutter = true;
    }

    const inst = new THREE.InstancedMesh(geo, mat, n);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const items = [];

    for (let i = 0; i < n; i++) {
      let x, z;
      if (width !== undefined || depth !== undefined) {
        const sw = width ?? radius * 2;
        const sd = depth ?? radius * 2;
        x = (rng() - 0.5) * sw;
        z = (rng() - 0.5) * sd;
      } else {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * radius;
        x = Math.cos(ang) * rad;
        z = Math.sin(ang) * rad;
      }
      const sc = (0.65 + rng() * 0.85) * scale;
      const ry = rng() * Math.PI * 2;
      const py = baseY + (i % 4) * 0.0018;
      dummy.position.set(x, py, z);
      dummy.rotation.set((rng() - 0.5) * 0.09, ry, (rng() - 0.5) * 0.09);
      dummy.scale.set(sc * (0.85 + rng() * 0.3), sc, sc * (0.85 + rng() * 0.3));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      items.push({ x, py, z, ry, sc, phase: rng() * Math.PI * 2 });

      if (kind === 'petals') {
        const pCols = [0xffe4e6, 0xfecdd3, 0xfda4af, 0xe0f2fe, 0xffffff];
        col.setHex(pCols[Math.floor(rng() * pCols.length)]);
      } else if (kind === 'leaves') {
        const lCols = [0xfef08a, 0xfdba74, 0xf87171, 0xe8a862, 0xd46a4e];
        col.setHex(lCols[Math.floor(rng() * lCols.length)]);
      } else if (kind === 'pebbles' || kind === 'stones') {
        const v = 0.68 + rng() * 0.36;
        col.setRGB(v * 0.96, v * 0.98, v * 1.04);
      } else if (kind === 'moss') {
        col.setHex(0x3b6e3e).offsetHSL((rng() - 0.5) * 0.05, (rng() - 0.5) * 0.12, (rng() - 0.5) * 0.12);
      } else {
        col.setHex(0xffffff);
      }
      inst.setColorAt(i, col);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    g.add(inst);

    function update(elapsed = 0, env = null) {
      if (!flutter) return;
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0;
      if (wind < 0.25) return;
      const lift = (wind - 0.25) * 0.04;
      for (let i = 0; i < items.length; i += 3) {
        const it = items[i];
        const f = Math.max(0, Math.sin(elapsed * 2.8 + it.phase));
        dummy.position.set(it.x, it.py + f * lift, it.z);
        dummy.rotation.set(f * 0.18, it.ry + f * 0.12, f * 0.12);
        dummy.scale.setScalar(it.sc);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    }

    return attachHelperApi(g, {
      mesh: inst,
      update,
    }, () => scope.dispose());
  }

  /**
   * 12. Floating Luminous Gold & Ice-Cyan Sunbeam Dust Motes
   * Smooth twinkling Points shader floating organically inside light shafts & windows.
   * Supports both `update(dt, elapsed)` and `update(elapsed, env)` signatures!
   */
  function createSunbeamDustMotes(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      count = 72,
      width = 4.6,
      height = 5.6,
      depth = 3.2,
      radius,
      colors = [0xffe9a8, 0xfff8e6, 0x7dd3fc, 0xbae6fd],
      size = 24,
      opacity = 0.74,
      speed = 0.34,
      seed = 1,
    } = opts;

    const g = new THREE.Group();
    const rng = makeHelperRng(seed * 1777 + count * 19);
    const n = Math.max(8, Math.min(360, count));

    const positions = new Float32Array(n * 3);
    const aColor = new Float32Array(n * 3);
    const aSize = new Float32Array(n);
    const aPhase = new Float32Array(n);
    const velocities = new Float32Array(n * 3);
    const tmpCol = new THREE.Color();

    const halfW = radius !== undefined ? radius : width * 0.5;
    const halfH = height * 0.5;
    const halfD = radius !== undefined ? radius : depth * 0.5;

    for (let i = 0; i < n; i++) {
      let px, py, pz;
      if (radius !== undefined) {
        const a = rng() * Math.PI * 2;
        const r = Math.sqrt(rng()) * radius;
        px = Math.cos(a) * r;
        pz = Math.sin(a) * r;
      } else {
        px = (rng() - 0.5) * width;
        pz = (rng() - 0.5) * depth;
      }
      py = (rng() - 0.5) * height;
      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = pz;

      velocities[i * 3] = (rng() - 0.5) * 0.24 * speed;
      velocities[i * 3 + 1] = (0.14 + rng() * 0.28) * speed;
      velocities[i * 3 + 2] = (rng() - 0.5) * 0.18 * speed;

      tmpCol.setHex(colors[Math.floor(rng() * colors.length)]);
      aColor[i * 3] = tmpCol.r;
      aColor[i * 3 + 1] = tmpCol.g;
      aColor[i * 3 + 2] = tmpCol.b;

      const scaledSize = size * 0.50;
      aSize[i] = scaledSize * (0.60 + rng() * 0.85);
      aPhase[i] = rng() * Math.PI * 2;
    }

    const geo = scope.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(aColor, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(aPhase, 1));

    const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const mat = scope.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: opacity },
        uPixelRatio: { value: pixelRatio },
      },
      vertexShader: /* glsl */ `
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
          float dist = max(1.5, -mv.z);
          vNearFade = smoothstep(0.85, 2.8, -mv.z);
          gl_PointSize = clamp(aSize * uPixelRatio * (8.5 / (dist + 2.5)), 1.8 * uPixelRatio, 14.0 * uPixelRatio);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec3 vColor;
        varying float vTwinkle;
        varying float vNearFade;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float falloff = pow(max(0.0, 1.0 - d * 2.0), 2.2);
          float core = smoothstep(0.22, 0.0, d) * 0.30;
          float alpha = clamp((falloff * 0.86 + core) * vTwinkle * vNearFade * uOpacity, 0.0, 0.92);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
    }));

    const points = new THREE.Points(geo, mat);
    g.add(points);

    let lastElapsed = 0;

    function update(a = 0.016, b = undefined, c = undefined) {
      let dt = 0.016;
      let elapsed = lastElapsed + dt;
      let env = null;
      if (typeof a === 'number' && typeof b === 'number') {
        // Signature: update(dt, elapsed, env?)
        dt = Math.max(0, Math.min(0.1, a));
        elapsed = b;
        env = (c && typeof c === 'object') ? c : null;
      } else if (typeof a === 'number') {
        // Signature: update(elapsed, env?)
        elapsed = a;
        dt = Math.max(0.001, Math.min(0.1, elapsed - lastElapsed));
        env = (b && typeof b === 'object') ? b : null;
      }
      lastElapsed = elapsed;

      const posAttr = geo.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < n; i++) {
        const i3 = i * 3;
        const ph = aPhase[i];
        let x = arr[i3] + (velocities[i3] + Math.sin(elapsed * 0.72 + ph) * 0.14 * speed) * dt;
        let y = arr[i3 + 1] + velocities[i3 + 1] * dt;
        let z = arr[i3 + 2] + (velocities[i3 + 2] + Math.cos(elapsed * 0.64 + ph) * 0.12 * speed) * dt;

        if (y > halfH) y = -halfH;
        else if (y < -halfH) y = halfH;
        if (x > halfW) x = -halfW;
        else if (x < -halfW) x = halfW;
        if (z > halfD) z = -halfD;
        else if (z < -halfD) z = halfD;

        arr[i3] = x;
        arr[i3 + 1] = y;
        arr[i3 + 2] = z;
      }
      posAttr.needsUpdate = true;
      mat.uniforms.uTime.value = elapsed;
      if (env) {
        const boost = 0.65 + (env.sunFactor || 0) * 0.4 + (env.duskFactor || 0) * 0.35 + (env.nightFactor || 0) * 0.2;
        mat.uniforms.uOpacity.value = Math.min(1.0, opacity * boost);
      }
    }

    return attachHelperApi(g, {
      points,
      material: mat,
      update,
    }, () => scope.dispose());
  }

  return {
    createTracker,
    createVolumetricShaft,
    createGothicWindow,
    createRoseWindow,
    createWroughtIronLamp,
    createStoneLantern,
    createStylizedTree,
    createWildflowerMeadow,
    createWaterPlane,
    createArchedBridge,
    createWoodenBench,
    createChandelier,
    createFireplace,
    createBookshelf,
    createCrystalCluster,
    createFloorMarker,
    buildPortalsFromMeta,
    // 12 High-Precision HD-2D Craft Builders
    createPaintedBackdropPlane,
    createContactShadowDecal,
    createExtrudedGothicArch,
    createLayeredFoliageCluster,
    createCarvedLanternPost,
    createTeaServiceSet,
    createDetailedBookstack,
    createOrnateFramePainting,
    createDrapedFabricBanner,
    createWetPuddleMirror,
    createGroundScatterCluster,
    createSunbeamDustMotes,
  };
}
