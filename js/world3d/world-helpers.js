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
   * Custom GLSL Animated Water / Pond / Ocean Plane (Moonlight path + Rain ripples!)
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
        uDeepColor: { value: new THREE.Color(deepColor) },
        uShallowColor: { value: new THREE.Color(shallowColor) },
        uReflectColor: { value: new THREE.Color(0xdbeafe) },
        uRain: { value: 0 },
        uMoonPath: { value: moonPath ? 1.0 : 0.0 },
        uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uRippleTime: { value: -10.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vUv = uv;
          vec3 p = position;
          float w = sin(p.x * 0.9 + uTime * 1.9) * 0.06 + cos(p.z * 1.3 - uTime * 1.4) * 0.05;
          p.y += w;
          vWave = w;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uReflectColor;
        uniform float uRain;
        uniform float uMoonPath;
        uniform vec2 uRippleCenter;
        uniform float uRippleTime;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vec3 col = mix(uShallowColor, uDeepColor, smoothstep(0.0, 1.0, vUv.y));
          float shimmer = sin(vUv.x * 65.0 + uTime * 3.1) * cos(vUv.y * 42.0 - uTime * 2.2);
          col += uReflectColor * max(0.0, shimmer) * 0.14;
          // Moonlight / Sun specular path down center
          if (uMoonPath > 0.5) {
            float dx = abs(vUv.x - 0.5 + sin(vUv.y * 18.0 + uTime * 2.0) * 0.025);
            float beam = exp(-dx * dx * 48.0) * (0.45 + 0.55 * sin(vUv.y * 55.0 - uTime * 3.4));
            col += uReflectColor * beam * 0.65;
          }
          // Raindrop concentric ripples
          if (uRain > 0.05) {
            vec2 g = fract(vUv * 12.0) - 0.5;
            float r = length(g);
            float ring = smoothstep(0.03, 0.0, abs(r - fract(uTime * 1.2 + floor(vUv.x * 12.0) * 0.37) * 0.45));
            col += vec3(0.75, 0.88, 1.0) * ring * uRain * 0.35;
          }
          // Interactive stone-skipping / magic splash ripple
          float dt = uTime - uRippleTime;
          if (dt > 0.0 && dt < 3.0) {
            float d = length(vUv - uRippleCenter);
            float rad = dt * 0.22;
            float ring = smoothstep(0.025, 0.0, abs(d - rad)) * (1.0 - dt / 3.0);
            col += vec3(0.85, 0.96, 1.0) * ring * 0.9;
          }
          gl_FragColor = vec4(col, 0.92);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    let lastTime = 0;
    return {
      mesh,
      triggerRipple(u = 0.5, v = 0.5) {
        mat.uniforms.uRippleCenter.value.set(u, v);
        mat.uniforms.uRippleTime.value = lastTime;
      },
      update(elapsed, env) {
        lastTime = elapsed;
        mat.uniforms.uTime.value = elapsed;
        mat.uniforms.uRain.value = env.rainIntensity || 0;
        const rCol = env.duskFactor > 0.4 ? 0xffcba0 : env.nightFactor > 0.45 ? 0xdbeafe : 0xfff8e7;
        mat.uniforms.uReflectColor.value.setHex(rCol);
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
   * Subtle Diegetic Luminous Floor Sigil for Portals & Interactive Hotspots
   */
  function createFloorMarker(tracker, { color = 0x60a5fa, radius = 0.72, isPortal = true } = {}) {
    const g = new THREE.Group();
    const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: isPortal ? 0.28 : 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(radius * 0.82, radius, 28)), ringMat);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.03;
    g.add(ring);

    const gemMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: isPortal ? 0xbae6fd : 0xfde68a,
      transparent: true,
      opacity: 0.72,
    }));
    const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(isPortal ? 0.13 : 0.10, 0)), gemMat);
    gem.position.y = isPortal ? 1.45 : 1.18;
    g.add(gem);

    return {
      group: g,
      update(elapsed) {
        gem.position.y = (isPortal ? 1.45 : 1.18) + Math.sin(elapsed * 2.6) * 0.12;
        gem.rotation.y = elapsed * 1.4;
        ringMat.opacity = (isPortal ? 0.24 : 0.18) + 0.10 * Math.sin(elapsed * 3.1);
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
  };
}
