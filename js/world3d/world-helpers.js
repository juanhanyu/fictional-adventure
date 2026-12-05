/**
 * world-helpers.js
 * Cinema-grade Ultra-Detailed HD-2D procedural geometry, volumetric shader,
 * dynamic lighting, and micro-interaction builders shared by all 45 scene modules.
 */

export function createWorldHelpers(THREE, texLib, worldTex, helperOpts = {}) {
  function resolveIsSoftware(override) {
    if (typeof override === 'boolean') return override;
    if (helperOpts && typeof helperOpts.isSoftware === 'boolean') return helperOpts.isSoftware;
    if (typeof window !== 'undefined' && window.WorldStage3D && typeof window.WorldStage3D.isSoftware === 'boolean') {
      return window.WorldStage3D.isSoftware;
    }
    return false;
  }

  function resolveTimeWeights(env) {
    const e = env && typeof env === 'object' ? env : null;
    if (!e) return { sun: 1.0, dusk: 0.0, night: 0.0, dawn: 1.0, flash: 0.0 };
    const tod = typeof e.timeOfDay === 'string' ? e.timeOfDay.toLowerCase() : '';
    const hasDuskNum = typeof e.duskFactor === 'number';
    const hasNightNum = typeof e.nightFactor === 'number';
    const hasSunNum = typeof e.sunFactor === 'number';
    const dusk = Math.max(0, Math.min(1, hasDuskNum ? e.duskFactor : (tod === 'dusk' || tod === 'sunset' ? 1 : 0)));
    const rawNight = Math.max(0, Math.min(1, hasNightNum ? e.nightFactor : (tod === 'night' || tod === 'midnight' ? 1 : 0)));
    // Atmosphere dusk preset carries residual nightFactor=0.25; separate pure dusk amber from deep night
    const night = Math.max(0, Math.min(1, (rawNight - dusk * 0.25) / Math.max(0.001, 1 - dusk * 0.25)));
    const sun = Math.max(0, Math.min(1, hasSunNum ? e.sunFactor : (1 - Math.max(dusk * 0.7, night))));
    const dawn = Math.max(0, 1 - Math.max(dusk, night));
    const flash = Math.max(0, Math.min(2, typeof e.lightningFlash === 'number' ? e.lightningFlash : 0));
    return { sun, dusk, night, dawn, flash };
  }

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
   * Cinema-Grade 35° Stained-Glass Volumetric God-Ray Shaft
   * Custom additive GLSL ShaderMaterial with incandescent window-crown core,
   * dual-flank Gaussian soft feathering, downward-flowing Tyndall god-ray streaks,
   * soft floor dissipation, and smooth dawn (#b6dcff) -> dusk (#ff9e48) -> night (#72a6ff) tracking.
   */
  function createVolumetricShaft(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      topR = 0.7,
      botR = 2.6,
      height = 13,
      color = 0xffe4b8,
      opacity = 0.28,
      fixedColor = false,
      readabilityBoost = 1.28,
      streakIntensity = 1.0,
      tintWeight = 0.0,
    } = opts;

    const geo = scope.geo(new THREE.CylinderGeometry(topR, botR, height, 28, 4, true));
    const baseColor = new THREE.Color(color);
    const baseOpacity = opacity;
    const isFixedColor = !!fixedColor;
    const clampedTintWeight = Math.max(0, Math.min(0.65, Number(tintWeight) || 0));

    const mat = scope.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: baseColor.clone() },
        uOpacity: { value: baseOpacity },
        uTime: { value: 0 },
        uReadability: { value: Math.max(0.4, Number(readabilityBoost) || 1.28) },
        uStreakIntensity: { value: Math.max(0.0, Math.min(1.6, Number(streakIntensity) || 1.0)) },
        uDusk: { value: 0.0 },
        uNight: { value: 0.0 },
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
        uniform float uReadability;
        uniform float uStreakIntensity;
        uniform float uDusk;
        uniform float uNight;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          if (uOpacity <= 0.0005) discard;
          vec3 V = normalize(vViewPos);
          float ndotv = abs(dot(normalize(vNormalV), V));

          // Soft dual-flank Gaussian volumetric profile (silky fade to zero before cylinder silhouette)
          float edgeGauss = exp(-pow(1.0 - ndotv, 2.0) * 5.0) * smoothstep(0.0, 0.20, ndotv);

          // Soft entry right at the window crown + atmospheric airy floor dissipation
          float topEntry = smoothstep(1.0, 0.89, vUv.y);
          float botRaw = smoothstep(0.0, 0.38, vUv.y);
          float botFade = botRaw * botRaw * (1.32 - 0.32 * botRaw);
          float beamDecay = mix(0.46, 1.18, pow(clamp(vUv.y, 0.0, 1.0), 0.68));

          // Incandescent window-top luminous core right below stained glass
          float topCore = exp(-pow((vUv.y - 0.86) * 4.2, 2.0)) * pow(ndotv, 1.35) * topEntry;

          // Seamless multi-harmonic Tyndall God-Ray Streaks drifting downward along ray direction
          float ang = vUv.x * 6.2831853;
          float s1 = 0.5 + 0.5 * sin(ang * 5.0 + sin(ang * 2.0) * 0.45 + uTime * 0.18);
          float s2 = 0.5 + 0.5 * sin(ang * 9.0 - uTime * 0.22 + vUv.y * 1.35);
          float s3 = 0.5 + 0.5 * cos(ang * 15.0 + uTime * 0.15 - vUv.y * 0.85);
          float streakPattern = pow(s1, 1.75) * 0.46 + pow(s2, 2.10) * 0.34 + pow(s3, 2.30) * 0.28;
          float godRays = mix(1.0, 0.52 + 0.48 * streakPattern, uStreakIntensity);

          // Slowly drifting Tyndall dust-curtain flow moving from window top (vUv.y=1) to floor (vUv.y=0)
          float flowA = 0.5 + 0.5 * sin(vUv.y * 10.5 + uTime * 0.58 + sin(ang * 3.0) * 1.35);
          float flowB = 0.5 + 0.5 * sin(vUv.y * 19.0 + uTime * 0.96 - cos(ang * 6.0) * 1.05);
          float tyndallFlow = 0.78 + 0.22 * (flowA * 0.62 + flowB * 0.38);

          // Luminous core color lift + warm-white crown glare
          vec3 coreWhite = mix(uColor, vec3(1.0, 0.985, 0.94), 0.56);
          float rayHighlight = clamp(topCore * 0.92 + pow(s1 * s2, 2.0) * 0.18, 0.0, 1.0);
          vec3 beamCol = mix(uColor, coreWhite, rayHighlight);
          // Slight dusk amber richness & moonlit silver lift
          beamCol *= (1.06 + topCore * 0.56 + uDusk * 0.08 + uNight * 0.04);

          float bodyAlpha = edgeGauss * topEntry * botFade * beamDecay * godRays * tyndallFlow;
          float coreAlpha = topCore * (0.42 + 0.28 * godRays) * 0.50;
          float alpha = clamp((bodyAlpha + coreAlpha) * uOpacity * uReadability, 0.0, 0.88);
          if (alpha < 0.001) discard;
          gl_FragColor = vec4(beamCol, alpha);
        }
      `,
    }));

    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 4;

    const dawnCol = new THREE.Color(0xb6dcff);
    const duskCol = new THREE.Color(0xff9e48);
    const nightCol = new THREE.Color(0x72a6ff);
    const tmpCol = new THREE.Color();
    let dirtyFromSetState = false;

    function setState(colHex, op, elapsed) {
      if (colHex !== undefined) mat.uniforms.uColor.value.set(colHex);
      if (op !== undefined) mat.uniforms.uOpacity.value = op;
      if (elapsed !== undefined) mat.uniforms.uTime.value = elapsed;
      dirtyFromSetState = true;
    }

    function updateShaft(elapsed = 0, env = null) {
      const w = resolveTimeWeights(env);
      mat.uniforms.uDusk.value = w.dusk;
      mat.uniforms.uNight.value = w.night;

      if (dirtyFromSetState) {
        // Scene script explicitly drove color/opacity/time via setState() this frame; preserve it cleanly
        dirtyFromSetState = false;
        return;
      }

      mat.uniforms.uTime.value = typeof elapsed === 'number' ? elapsed : 0;

      if (!isFixedColor) {
        const wSum = w.dawn + w.dusk + w.night;
        if (wSum > 1e-4) {
          tmpCol.setRGB(
            (dawnCol.r * w.dawn + duskCol.r * w.dusk + nightCol.r * w.night) / wSum,
            (dawnCol.g * w.dawn + duskCol.g * w.dusk + nightCol.g * w.night) / wSum,
            (dawnCol.b * w.dawn + duskCol.b * w.dusk + nightCol.b * w.night) / wSum
          );
        } else {
          tmpCol.copy(dawnCol);
        }
        if (clampedTintWeight > 0) {
          tmpCol.lerp(baseColor, clampedTintWeight);
        }
        mat.uniforms.uColor.value.copy(tmpCol);
      } else {
        mat.uniforms.uColor.value.copy(baseColor);
      }

      if (baseOpacity <= 0.001) {
        mat.uniforms.uOpacity.value = 0.0;
      } else {
        const opMod = 0.88 + w.sun * 0.24 + w.dusk * 0.34 + w.night * 0.14 + w.flash * 0.65;
        mat.uniforms.uOpacity.value = Math.min(0.85, baseOpacity * opMod);
      }
    }

    mesh.userData.isVolumetricShaft = true;
    mesh.userData.fixedColor = isFixedColor;
    mesh.userData.update = updateShaft;

    return {
      mesh,
      material: mat,
      userData: mesh.userData,
      setState,
      update: updateShaft,
    };
  }

  // =========================================================================
  // Shared Architectural & Botanical Procedural Craftsmanship Utilities
  // =========================================================================

  /**
   * Safely merge multiple temporary BufferGeometries (indexed or non-indexed) into one indexed BufferGeometry.
   * Guarantees finite position/normal/uv attributes and disposes temporary inputs cleanly.
   */
  function mergeIndexedGeometries(geos) {
    const valid = [];
    let totalVerts = 0;
    let totalIndices = 0;
    for (let k = 0; k < geos.length; k++) {
      const g = geos[k];
      if (!g || !g.attributes || !g.attributes.position || g.attributes.position.count === 0) continue;
      if (!g.attributes.normal) g.computeVertexNormals();
      valid.push(g);
      const vc = g.attributes.position.count;
      totalVerts += vc;
      totalIndices += g.index ? g.index.count : vc;
    }
    if (valid.length === 0 || totalVerts === 0) {
      return new THREE.BufferGeometry();
    }

    const pos = new Float32Array(totalVerts * 3);
    const norm = new Float32Array(totalVerts * 3);
    const uv = new Float32Array(totalVerts * 2);
    const idx = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

    let vOff = 0;
    let iOff = 0;
    for (let k = 0; k < valid.length; k++) {
      const g = valid[k];
      const pAttr = g.attributes.position;
      const nAttr = g.attributes.normal;
      const uAttr = g.attributes.uv;
      const vc = pAttr.count;

      for (let i = 0; i < vc; i++) {
        const p3 = (vOff + i) * 3;
        const px = pAttr.getX(i), py = pAttr.getY(i), pz = pAttr.getZ(i);
        pos[p3] = Number.isFinite(px) ? px : 0;
        pos[p3 + 1] = Number.isFinite(py) ? py : 0;
        pos[p3 + 2] = Number.isFinite(pz) ? pz : 0;

        let nx = nAttr ? nAttr.getX(i) : 0;
        let ny = nAttr ? nAttr.getY(i) : 1;
        let nz = nAttr ? nAttr.getZ(i) : 0;
        if (!Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz) || (nx * nx + ny * ny + nz * nz) < 1e-10) {
          nx = 0; ny = 1; nz = 0;
        }
        norm[p3] = nx;
        norm[p3 + 1] = ny;
        norm[p3 + 2] = nz;

        const u2 = (vOff + i) * 2;
        const uu = uAttr ? uAttr.getX(i) : 0;
        const vv = uAttr ? uAttr.getY(i) : 0;
        uv[u2] = Number.isFinite(uu) ? uu : 0;
        uv[u2 + 1] = Number.isFinite(vv) ? vv : 0;
      }

      if (g.index) {
        const gIdx = g.index.array;
        for (let i = 0; i < gIdx.length; i++) {
          idx[iOff + i] = gIdx[i] + vOff;
        }
        iOff += gIdx.length;
      } else {
        for (let i = 0; i < vc; i++) {
          idx[iOff + i] = vOff + i;
        }
        iOff += vc;
      }
      vOff += vc;
      try { g.dispose(); } catch (_) {}
    }

    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    merged.setIndex(new THREE.BufferAttribute(idx, 1));
    return merged;
  }

  /**
   * Build a smooth, organically tapered 3D spline branch/trunk along a CatmullRomCurve3
   * using Bishop parallel-transport frames (zero flipping, zero NaNs), optional multi-lobed
   * buttress root flare at t=0, subtle bark furrow undulation, and arc-length UVs.
   */
  function buildTaperedSplineBranch(curve, rStart, rEnd, tubularSegs = 12, radialSegs = 8, rootFlare = 0, opts = {}) {
    const tSegs = Math.max(3, Math.floor(tubularSegs));
    const rSegs = Math.max(4, Math.floor(radialSegs));
    const r0 = Math.max(0.004, Number(rStart) || 0.12);
    const r1 = Math.max(0.003, Number(rEnd) || 0.02);
    const flare = Math.max(0, Number(rootFlare) || 0);
    const barkRidge = opts.barkRidge !== undefined ? opts.barkRidge : 0.055;
    const twist = opts.twist !== undefined ? opts.twist : 1.45;
    const rootLobes = opts.rootLobes || 5;
    const seedPhase = opts.seedPhase || 0;
    const capTip = opts.capTip !== false;
    const curveLen = Math.max(0.05, typeof curve.getLength === 'function' ? curve.getLength() : 1.0);
    const uvScaleV = opts.uvScaleV !== undefined ? opts.uvScaleV : (curveLen / Math.max(0.16, r0 * Math.PI * 2));

    const ringVerts = rSegs + 1;
    const rings = tSegs + 1;
    const extraTip = capTip ? 1 : 0;
    const vertCount = rings * ringVerts + extraTip;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];

    const P = new THREE.Vector3();
    const T = new THREE.Vector3();
    const N = new THREE.Vector3();
    const B = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const lastP = new THREE.Vector3();
    const lastT = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= tSegs; i++) {
      const t = i / tSegs;
      curve.getPoint(t, P);
      curve.getTangent(t, T);
      if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
      else T.normalize();

      if (i === 0) {
        if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
        else tmp.set(1, 0, 0);
        N.crossVectors(tmp, T);
        if (N.lengthSq() < 1e-10) N.set(1, 0, 0);
        else N.normalize();
        B.crossVectors(T, N).normalize();
      } else {
        // Parallel-transport previous normal onto plane perpendicular to new tangent
        const dot = N.dot(T);
        N.addScaledVector(T, -dot);
        if (N.lengthSq() < 1e-10) {
          if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
          else tmp.set(1, 0, 0);
          N.crossVectors(tmp, T).normalize();
        } else {
          N.normalize();
        }
        B.crossVectors(T, N).normalize();
      }

      if (i === tSegs) {
        lastP.copy(P);
        lastT.copy(T);
      }

      const ratio = Math.max(1e-4, r1 / r0);
      const baseR = r0 * Math.pow(ratio, Math.pow(Math.max(0, t), 0.88));
      const knotMod = 1.0 + 0.035 * Math.sin(t * Math.PI * 3.0 + seedPhase);

      for (let j = 0; j <= rSegs; j++) {
        const u = j / rSegs;
        const theta = u * Math.PI * 2;
        let rad = baseR * knotMod;

        if (flare > 0 && t < 0.36) {
          const ft = Math.max(0, 1.0 - t / 0.36);
          const fCube = ft * ft * ft;
          const lobe = 0.5 + 0.5 * Math.cos(theta * rootLobes + seedPhase + t * 1.2);
          rad *= 1.0 + flare * fCube * (0.42 + 0.88 * Math.pow(Math.max(0, lobe), 1.35));
        }
        if (barkRidge > 0) {
          const furrow = Math.sin(theta * 5.0 + t * twist * Math.PI + seedPhase) * 0.65
            + Math.cos(theta * 3.0 - t * twist * 0.7 * Math.PI + seedPhase * 1.7) * 0.35;
          rad *= 1.0 + barkRidge * furrow * (1.0 - 0.55 * t);
        }
        rad = Math.max(0.0025, rad);

        const c = Math.cos(theta);
        const s = Math.sin(theta);
        const vi = i * ringVerts + j;
        const v3 = vi * 3;
        positions[v3] = P.x + (N.x * c + B.x * s) * rad;
        positions[v3 + 1] = P.y + (N.y * c + B.y * s) * rad;
        positions[v3 + 2] = P.z + (N.z * c + B.z * s) * rad;

        const v2 = vi * 2;
        uvs[v2] = u;
        uvs[v2 + 1] = t * uvScaleV;
      }
    }

    for (let i = 0; i < tSegs; i++) {
      for (let j = 0; j < rSegs; j++) {
        const a = i * ringVerts + j;
        const b = (i + 1) * ringVerts + j;
        const c = (i + 1) * ringVerts + (j + 1);
        const d = i * ringVerts + (j + 1);
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    if (capTip) {
      const tipIdx = rings * ringVerts;
      const tipExt = Math.min(r1 * 0.8, curveLen * 0.08);
      positions[tipIdx * 3] = lastP.x + lastT.x * tipExt;
      positions[tipIdx * 3 + 1] = lastP.y + lastT.y * tipExt;
      positions[tipIdx * 3 + 2] = lastP.z + lastT.z * tipExt;
      uvs[tipIdx * 2] = 0.5;
      uvs[tipIdx * 2 + 1] = uvScaleV;
      const lastRingStart = tSegs * ringVerts;
      for (let j = 0; j < rSegs; j++) {
        indices.push(lastRingStart + j, tipIdx, lastRingStart + j + 1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Exact two-centered Gothic Pointed (Lancet) Arch sampler:
   *   r = (rise^2 + (span/2)^2) / span
   * Returns points ordered from (-span/2, springY) -> (0, springY + rise) -> (+span/2, springY).
   */
  function samplePointedArchPts(span, rise, springY, segsPerSide = 16) {
    const safeSpan = Math.max(0.12, Number(span) || 1.0);
    const halfSpan = safeSpan * 0.5;
    const safeRise = Math.max(halfSpan * 1.12, Number(rise) || safeSpan * 0.68);
    const r = (safeRise * safeRise + halfSpan * halfSpan) / safeSpan;
    const cxL = r - halfSpan;
    const thetaApexL = Math.atan2(safeRise, -cxL);
    const n = Math.max(4, Math.floor(segsPerSide));

    const leftPts = [];
    for (let i = 0; i <= n; i++) {
      const frac = i / n;
      if (i === 0) {
        leftPts.push(new THREE.Vector2(-halfSpan, springY));
      } else if (i === n) {
        leftPts.push(new THREE.Vector2(0, springY + safeRise));
      } else {
        const theta = Math.PI + (thetaApexL - Math.PI) * frac;
        leftPts.push(new THREE.Vector2(cxL + r * Math.cos(theta), springY + r * Math.sin(theta)));
      }
    }

    const pts = leftPts.slice();
    for (let i = n - 1; i >= 0; i--) {
      pts.push(new THREE.Vector2(-leftPts[i].x, leftPts[i].y));
    }

    return { pts, r, cxL, thetaApexL, halfSpan, span: safeSpan, rise: safeRise, springY, apexY: springY + safeRise };
  }

  function buildLancetArchShape(span, rise, bottomY, springY, segsPerSide = 16) {
    const arch = samplePointedArchPts(span, rise, springY, segsPerSide);
    const shape = new THREE.Shape();
    shape.moveTo(-arch.halfSpan, bottomY);
    for (let i = 0; i < arch.pts.length; i++) {
      shape.lineTo(arch.pts[i].x, arch.pts[i].y);
    }
    shape.lineTo(arch.halfSpan, bottomY);
    shape.closePath();
    return { shape, arch };
  }

  function buildLancetArchFrameShape(outerSpan, outerRise, innerSpan, innerRise, bottomY, springY, segsPerSide = 16) {
    const outer = samplePointedArchPts(outerSpan, outerRise, springY, segsPerSide);
    const inner = samplePointedArchPts(innerSpan, innerRise, springY, segsPerSide);
    const shape = new THREE.Shape();
    shape.moveTo(-outer.halfSpan, bottomY);
    for (let i = 0; i < outer.pts.length; i++) {
      shape.lineTo(outer.pts[i].x, outer.pts[i].y);
    }
    shape.lineTo(outer.halfSpan, bottomY);
    shape.lineTo(inner.halfSpan, bottomY);
    for (let i = inner.pts.length - 1; i >= 0; i--) {
      shape.lineTo(inner.pts[i].x, inner.pts[i].y);
    }
    shape.lineTo(-inner.halfSpan, bottomY);
    shape.closePath();
    return { shape, outer, inner };
  }

  /**
   * True 6-sided faceted hexagonal prism + asymmetrically cleaved rhombohedral tip geometry
   * with crisp per-facet flat normals and clean UVs (for starfrost crystal clusters).
   */
  function buildHexCrystalGeo(radius = 0.2, shaftH = 1.0, tipH = 0.45, asymX = 0.03, asymZ = -0.02) {
    const r = Math.max(0.015, radius);
    const sH = Math.max(0.04, shaftH);
    const tH = Math.max(0.03, tipH);
    const baseRing = [];
    const topRing = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const rBot = r * (1.04 + (i % 2 === 0 ? 0.03 : -0.02));
      const rTop = r * (0.93 + (i % 2 === 0 ? 0.04 : -0.03));
      // Subtle alternating rhombohedral shoulder heights like real quartz/ice crystals
      const shoulderY = sH + ((i % 2 === 0 ? 1 : -1) * Math.min(tH * 0.16, r * 0.28));
      baseRing.push([ca * rBot, 0, sa * rBot]);
      topRing.push([ca * rTop, shoulderY, sa * rTop]);
    }
    const apex = [asymX, sH + tH, asymZ];
    const baseCenter = [0, 0, 0];

    const posArr = [];
    const uvArr = [];
    const pushTri = (a, b, c, ua, ub, uc) => {
      posArr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      uvArr.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    };

    const totalH = Math.max(0.1, sH + tH);
    for (let i = 0; i < 6; i++) {
      const ni = (i + 1) % 6;
      const u0 = i / 6, u1 = (i + 1) / 6;
      const vMid0 = topRing[i][1] / totalH;
      const vMid1 = topRing[ni][1] / totalH;
      // Prism wall (2 triangles, outward CCW)
      pushTri(baseRing[i], baseRing[ni], topRing[ni], [u0, 0], [u1, 0], [u1, vMid1]);
      pushTri(baseRing[i], topRing[ni], topRing[i], [u0, 0], [u1, vMid1], [u0, vMid0]);
      // Cleaved pyramidal apex facet
      pushTri(topRing[i], topRing[ni], apex, [u0, vMid0], [u1, vMid1], [(u0 + u1) * 0.5, 1]);
      // Base cap
      pushTri(baseCenter, baseRing[ni], baseRing[i], [0.5, 0.5], [u1, 0], [u0, 0]);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posArr), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvArr), 2));
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Safe PBR channel resolvers for optional upgraded worldTex / texLib textures (zero runtime throws).
   */
  function getBirchBarkTex() {
    return getSharedCanvasTex('craft_birch_bark_v1', 256, 256, (ctx, w, h) => {
      const rng = makeHelperRng(33091);
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#dde4ec');
      grad.addColorStop(0.5, '#f2f5f9');
      grad.addColorStop(1, '#dce3eb');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // Horizontal papery bark grain & charcoal lenticels
      for (let i = 0; i < 120; i++) {
        const y = rng() * h;
        const x = rng() * w;
        const lw = 16 + rng() * 58;
        const lh = 1.2 + rng() * 3.2;
        ctx.fillStyle = rng() > 0.35 ? `rgba(42,48,58,${(0.28 + rng() * 0.52).toFixed(2)})` : 'rgba(130,136,144,0.35)';
        ctx.fillRect(x, y, lw, lh);
        if (x + lw > w) ctx.fillRect(x - w, y, lw, lh);
      }
      // Subtle peeling silver-tan bark patches
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = `rgba(186,168,148,${(0.14 + rng() * 0.18).toFixed(2)})`;
        ctx.fillRect(rng() * w, rng() * h, 24 + rng() * 52, 6 + rng() * 14);
      }
    }, { srgb: true, repeat: true });
  }

  function resolveBarkPbr(style = 'oak') {
    const raw = typeof worldTex?.bark === 'function' ? worldTex.bark(style) : null;
    if (raw) {
      if (raw.isTexture) {
        return {
          map: raw,
          normalMap: raw.userData?.normalMap || worldTex?.normals?.walnut || null,
          roughnessMap: raw.userData?.roughnessMap || worldTex?.roughness?.walnut || null,
        };
      }
      return {
        map: raw.map || null,
        normalMap: raw.normalMap || raw.map?.userData?.normalMap || worldTex?.normals?.walnut || null,
        roughnessMap: raw.roughnessMap || raw.map?.userData?.roughnessMap || worldTex?.roughness?.walnut || null,
      };
    }
    if (style === 'birch') {
      return {
        map: getBirchBarkTex(),
        normalMap: texLib?.darkBark?.normalMap || worldTex?.normals?.walnut || null,
        roughnessMap: texLib?.darkBark?.roughnessMap || worldTex?.roughness?.walnut || null,
      };
    }
    if (texLib?.darkBark) {
      return {
        map: texLib.darkBark.map || null,
        normalMap: texLib.darkBark.normalMap || worldTex?.normals?.walnut || null,
        roughnessMap: texLib.darkBark.roughnessMap || worldTex?.roughness?.walnut || null,
      };
    }
    return {
      map: worldTex?.woodPlanks?.('dark')?.map || null,
      normalMap: worldTex?.normals?.walnut || null,
      roughnessMap: worldTex?.roughness?.walnut || null,
    };
  }

  function resolveStonePbr(kind = 'ashlar') {
    const nMap = worldTex?.normals?.[kind] || texLib?.courtyardStone?.normalMap || null;
    const rMap = worldTex?.roughness?.[kind] || texLib?.courtyardStone?.roughnessMap || null;
    const bMap = !nMap ? getBumpTex(kind) : null;
    return { normalMap: nMap, roughnessMap: rMap, bumpMap: bMap };
  }

  function resolveWoodPbr(tone = 'warm') {
    const wp = typeof worldTex?.woodPlanks === 'function' ? worldTex.woodPlanks(tone) : null;
    const map = wp?.map || (wp?.isTexture ? wp : null);
    return {
      map,
      normalMap: wp?.normalMap || map?.userData?.normalMap || worldTex?.normals?.walnut || null,
      roughnessMap: wp?.roughnessMap || map?.userData?.roughnessMap || worldTex?.roughness?.walnut || null,
    };
  }

  function resolveIronPbr() {
    const nMap = worldTex?.normals?.iron || null;
    const rMap = worldTex?.roughness?.iron || null;
    const bMap = !nMap ? getBumpTex('iron') : null;
    return { normalMap: nMap, roughnessMap: rMap, bumpMap: bMap };
  }

  /**
   * Ensure stained-glass lead cames remain rich dark iron (never glowing washed-out grey)
   * by preferring tex.userData.emissiveMap, or deriving a dark-lead-masked emissive texture once.
   */
  function getStainedGlassEmissiveTex(tex, cacheKey) {
    if (!tex) return null;
    if (tex.userData && tex.userData.emissiveMap) return tex.userData.emissiveMap;
    const img = tex.image;
    if (!img || typeof document === 'undefined' || !document.createElement) return tex;
    const w = img.width || 0;
    const h = img.height || 0;
    if (!w || !h) return tex;
    const derived = getSharedCanvasTex('sg_emissive_' + cacheKey, w, h, (ctx, cw, ch) => {
      ctx.drawImage(img, 0, 0, cw, ch);
      try {
        const imgData = ctx.getImageData(0, 0, cw, ch);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
          if (lum < 48 || d[i + 3] < 40) {
            d[i] = 0; d[i + 1] = 0; d[i + 2] = 0;
          } else {
            // Preserve vivid stained-glass chroma without blowing out lead borders
            const boost = Math.min(1.0, (lum - 48) / 40);
            d[i] = Math.round(d[i] * boost);
            d[i + 1] = Math.round(d[i + 1] * boost);
            d[i + 2] = Math.round(d[i + 2] * boost);
          }
        }
        ctx.putImageData(imgData, 0, 0);
      } catch (_) {}
    }, { srgb: true, repeat: false });
    return derived || tex;
  }

  /**
   * Painterly Ghibli serrated leaf-cluster / needle-frond alpha card (256x256, cached once per style).
   * Used automatically when worldTex.serratedLeafCluster is not provided.
   */
  function getSerratedLeafCardTex(style = 'mapleRed') {
    const key = 'ghibli_serrated_leaf_' + style;
    return getSharedCanvasTex(key, 256, 256, (ctx, w, h) => {
      const seed = key.split('').reduce((acc, ch) => ((acc * 37) + ch.charCodeAt(0)) | 0, 4219);
      const rng = makeHelperRng(Math.abs(seed) + 19);
      ctx.clearRect(0, 0, w, h);

      const isConifer = style === 'snowPine' || style === 'pine' || style === 'cedar' || style === 'cypress';
      const isMaple = style === 'mapleRed' || style === 'mapleBlue' || style === 'autumn';
      const isSakura = style === 'cherry' || style === 'sakura';
      const isWillow = style === 'willow';
      const isFrost = style === 'frost';

      // Neutral-luminous painterly leaf tones (tinted further per-instance via InstancedMesh setColorAt!)
      const palettes = {
        mapleRed: ['#7c2020', '#b53028', '#df523c', '#f58450', '#ffbe70'],
        mapleBlue: ['#2a3b7a', '#3d5db8', '#5b8ee0', '#8ec2fa', '#d8eeff'],
        cherry: ['#b04b75', '#d9739c', '#f4a2c4', '#fdd2e6', '#fff5fa'],
        sakura: ['#b04b75', '#d9739c', '#f4a2c4', '#fdd2e6', '#fff5fa'],
        birch: ['#4a7428', '#6e9c38', '#98c44e', '#c6de72', '#eff5b2'],
        oak: ['#23542d', '#34743e', '#4f964e', '#76b868', '#a8d98a'],
        willow: ['#2d6438', '#448548', '#68ab5e', '#94cc78', '#c6e89e'],
        frost: ['#295a88', '#4688be', '#74bce8', '#b4e2fc', '#eef9ff'],
        autumn: ['#7e3a16', '#b85c1e', '#e08426', '#f5b23e', '#ffe07e'],
        snowPine: ['#1b3a3e', '#295458', '#3c6e72', '#a8c6dc', '#f0f7ff'],
        pine: ['#183828', '#245238', '#367048', '#54925c', '#82ba78'],
        cedar: ['#193c3a', '#265852', '#3c7a70', '#609e90', '#96c8b8'],
        cypress: ['#163626', '#245036', '#386e48', '#568e5c', '#7eb276'],
      };
      const pal = palettes[style] || palettes.oak;

      if (isConifer) {
        // Feathery radiating pine/cedar needle fronds with crisp serrated tips
        const frondCount = 26;
        for (let f = 0; f < frondCount; f++) {
          const ang = (f / frondCount) * Math.PI * 2 + (rng() - 0.5) * 0.25;
          const dist = 16 + Math.pow(rng(), 0.72) * 52;
          const cx = 128 + Math.cos(ang) * dist;
          const cy = 128 + Math.sin(ang) * dist * 0.86;
          const frondLen = 36 + rng() * 34;
          const dir = ang + (rng() - 0.5) * 0.45;
          const topBias = Math.max(0, Math.min(1, 1.0 - cy / h));

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(dir);
          const needles = 14;
          for (let k = 0; k < needles; k++) {
            const nt = k / (needles - 1);
            const nx = (nt - 0.25) * frondLen;
            const spread = (1.0 - nt * 0.48) * (15 + rng() * 7);
            const isSnow = style === 'snowPine' && (topBias * 0.7 + rng() * 0.45) > 0.62;
            const ci = isSnow ? (rng() > 0.4 ? 4 : 3) : Math.min(2, Math.floor((topBias * 0.65 + rng() * 0.35) * 3));
            ctx.strokeStyle = pal[ci];
            ctx.lineWidth = isSnow ? 3.2 : 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(nx, 0);
            ctx.lineTo(nx + 8, -spread);
            ctx.moveTo(nx, 0);
            ctx.lineTo(nx + 8, spread);
            ctx.stroke();
          }
          ctx.restore();
        }
        return;
      }

      if (isWillow) {
        // Cascading slender willow sprigs with serrated hanging leaves
        for (let s = 0; s < 9; s++) {
          const sx = 32 + (s / 8) * 192 + (rng() - 0.5) * 18;
          const len = 145 + rng() * 90;
          ctx.strokeStyle = pal[0];
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(sx, 10 + rng() * 20);
          ctx.quadraticCurveTo(sx + (rng() - 0.5) * 26, len * 0.55, sx + (rng() - 0.5) * 20, len);
          ctx.stroke();

          for (let k = 0; k < 18; k++) {
            const kt = k / 17;
            const ly = 16 + kt * (len - 18);
            const lx = sx + Math.sin(kt * 3.1 + s) * 10 + (k % 2 === 0 ? -1 : 1) * (5 + rng() * 10);
            const ci = Math.min(pal.length - 1, Math.floor((1.0 - kt * 0.45) * 0.65 * pal.length + rng() * 1.6));
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate((k % 2 === 0 ? -0.45 : 0.45) + (rng() - 0.5) * 0.25);
            ctx.fillStyle = pal[ci];
            ctx.beginPath();
            ctx.moveTo(0, -14);
            ctx.quadraticCurveTo(6, -2, 0, 16);
            ctx.quadraticCurveTo(-6, -2, 0, -14);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
        return;
      }

      // Broadleaf Ghibli painterly sprig cluster: 52 crisp multi-lobed / serrated leaves forming an airy silhouette
      const leafCount = isSakura ? 64 : 52;
      for (let i = 0; i < leafCount; i++) {
        const ang = (i / leafCount) * Math.PI * 2 + (rng() - 0.5) * 0.42;
        const rad = Math.pow(rng(), 0.64) * 86;
        const lx = 128 + Math.cos(ang) * rad * 1.04;
        const ly = 128 + Math.sin(ang) * rad * 0.96;
        const topLight = Math.max(0, Math.min(1, (1.0 - ly / h) * 0.65 + rng() * 0.35));
        const ci = Math.min(pal.length - 1, Math.max(0, Math.floor(topLight * pal.length)));
        const sz = (14 + rng() * 15) * (1.12 - (rad / 128) * 0.28);

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(ang + (rng() - 0.5) * 0.8);
        ctx.fillStyle = pal[ci];

        if (isMaple || isFrost) {
          // 5-pointed palmate serrated maple / frost crystal leaf silhouette
          ctx.beginPath();
          ctx.moveTo(0, -sz * 1.25);
          ctx.lineTo(sz * 0.32, -sz * 0.48);
          ctx.lineTo(sz * 1.05, -sz * 0.52);
          ctx.lineTo(sz * 0.56, sz * 0.08);
          ctx.lineTo(sz * 0.85, sz * 0.68);
          ctx.lineTo(sz * 0.18, sz * 0.45);
          ctx.lineTo(0, sz * 0.92);
          ctx.lineTo(-sz * 0.18, sz * 0.45);
          ctx.lineTo(-sz * 0.85, sz * 0.68);
          ctx.lineTo(-sz * 0.56, sz * 0.08);
          ctx.lineTo(-sz * 1.05, -sz * 0.52);
          ctx.lineTo(-sz * 0.32, -sz * 0.48);
          ctx.closePath();
          ctx.fill();
        } else if (isSakura) {
          // Delicate notched 5-petal sakura blossom cluster mixed with small pointed leaves
          if (i % 5 !== 0) {
            for (let p = 0; p < 5; p++) {
              const pa = (p / 5) * Math.PI * 2;
              ctx.save();
              ctx.rotate(pa);
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.quadraticCurveTo(sz * 0.42, -sz * 0.45, sz * 0.16, -sz * 0.95);
              ctx.lineTo(0, -sz * 0.78);
              ctx.lineTo(-sz * 0.16, -sz * 0.95);
              ctx.quadraticCurveTo(-sz * 0.42, -sz * 0.45, 0, 0);
              ctx.fill();
              ctx.restore();
            }
          } else {
            ctx.beginPath();
            ctx.moveTo(0, -sz * 1.15);
            ctx.quadraticCurveTo(sz * 0.62, -sz * 0.2, 0, sz * 0.95);
            ctx.quadraticCurveTo(-sz * 0.62, -sz * 0.2, 0, -sz * 1.15);
            ctx.fill();
          }
        } else {
          // Serrated pointed oak / birch botanical leaf with crisp tooth silhouette
          ctx.beginPath();
          ctx.moveTo(0, -sz * 1.25);
          ctx.lineTo(sz * 0.42, -sz * 0.72);
          ctx.lineTo(sz * 0.28, -sz * 0.52);
          ctx.lineTo(sz * 0.76, -sz * 0.16);
          ctx.lineTo(sz * 0.46, sz * 0.12);
          ctx.lineTo(sz * 0.64, sz * 0.52);
          ctx.lineTo(0, sz * 0.96);
          ctx.lineTo(-sz * 0.64, sz * 0.52);
          ctx.lineTo(-sz * 0.46, sz * 0.12);
          ctx.lineTo(-sz * 0.76, -sz * 0.16);
          ctx.lineTo(-sz * 0.28, -sz * 0.52);
          ctx.lineTo(-sz * 0.42, -sz * 0.72);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }, { srgb: true, repeat: false });
  }

  /**
   * Towering Sainte-Chapelle Gothic Pointed Lancet Stained-Glass Window
   * Exact two-centered lancet arch r = (rise^2 + (span/2)^2)/span, deep splayed stone reveal,
   * hood mold with label stops, sloped drip sill + carved corbels, 3D mullion, twin sub-lancets,
   * 3D quatrefoil tracery rosette, wrought-iron saddle bars & 35° Volumetric God-Ray Shaft.
   */
  function createGothicWindow(tracker, {
    width = 2.6,
    height = 6.2,
    theme = 'cobalt',
    shaft = true,
    shaftAngleX = 0.56,
    shaftAngleZ = 0.24,
    frameColor = 0xcbd5e1,
  } = {}) {
    const g = new THREE.Group();
    const safeW = Math.max(0.8, Number(width) || 2.6);
    const safeH = Math.max(1.8, Number(height) || 6.2);
    const halfW = safeW * 0.5;
    const halfH = safeH * 0.5;

    // Gothic lancet proportion matching original vertical bounding envelope
    const rise = Math.max(safeW * 0.62, Math.min(safeW * 0.78, safeH * 0.34));
    const bottomY = -halfH;
    const springY = halfH - rise * 0.46;
    const apexY = springY + rise;

    const stonePbr = resolveStonePbr('ashlar');
    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: frameColor,
      normalMap: stonePbr.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      bumpMap: stonePbr.bumpMap,
      bumpScale: 0.022,
      roughnessMap: stonePbr.roughnessMap,
      roughness: 0.68,
      metalness: 0.06,
    }));
    const darkStoneCol = new THREE.Color(frameColor).multiplyScalar(0.84);
    const chamferMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: darkStoneCol,
      normalMap: stonePbr.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: stonePbr.roughnessMap,
      roughness: 0.74,
      metalness: 0.06,
    }));
    const ironPbr = resolveIronPbr();
    const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b202b,
      normalMap: ironPbr.normalMap,
      roughnessMap: ironPbr.roughnessMap,
      roughness: 0.46,
      metalness: 0.84,
    }));

    // 1. Exact-fit Lancet Stained Glass Pane (ShapeGeometry matching inner pointed arch 1:1)
    const glassTex = typeof worldTex?.stainedGlass === 'function' ? worldTex.stainedGlass(theme) : null;
    const glassEmissive = getStainedGlassEmissiveTex(glassTex, 'gothic_' + theme);
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: glassTex,
      emissiveMap: glassEmissive,
      normalMap: glassTex?.userData?.normalMap || null,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.90,
      roughness: 0.16,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }));

    const { shape: glassShape, arch: innerArch } = buildLancetArchShape(safeW, rise, bottomY, springY, 20);
    const glassGeo = tracker.geo(new THREE.ShapeGeometry(glassShape, 20));
    const gPos = glassGeo.attributes.position;
    const gUv = glassGeo.attributes.uv;
    const totalPaneH = Math.max(0.1, apexY - bottomY);
    for (let i = 0; i < gPos.count; i++) {
      gUv.setXY(i, (gPos.getX(i) + halfW) / safeW, (gPos.getY(i) - bottomY) / totalPaneH);
    }
    gUv.needsUpdate = true;
    const pane = new THREE.Mesh(glassGeo, glassMat);
    pane.position.z = -0.04;
    g.add(pane);

    // 2. Deep Recessed Splayed Stone Surround (Outer bevel reveal + inner chamfer molding)
    const outerPad = Math.max(0.24, Math.min(0.42, safeW * 0.135));
    const midPad = outerPad * 0.48;
    const outerSpan = safeW + outerPad * 2;
    const midSpan = safeW + midPad * 2;
    const outerRise = rise + outerPad * 1.18;
    const midRise = rise + midPad * 1.12;

    const { shape: outerFrameShape, outer: outerArch } = buildLancetArchFrameShape(
      outerSpan, outerRise, midSpan, midRise, bottomY - 0.04, springY, 20
    );
    const outerFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(outerFrameShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.038,
      bevelSegments: 3,
      curveSegments: 20,
    }));
    outerFrameGeo.translate(0, 0, -0.08);
    const outerFrameMesh = new THREE.Mesh(outerFrameGeo, stoneMat);
    outerFrameMesh.castShadow = true;
    outerFrameMesh.receiveShadow = true;
    g.add(outerFrameMesh);

    const { shape: chamferFrameShape } = buildLancetArchFrameShape(
      midSpan + 0.02, midRise + 0.02, safeW - 0.02, rise - 0.02, bottomY - 0.02, springY, 20
    );
    const chamferGeo = tracker.geo(new THREE.ExtrudeGeometry(chamferFrameShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.028,
      bevelSegments: 2,
      curveSegments: 20,
    }));
    chamferGeo.translate(0, 0, -0.06);
    g.add(new THREE.Mesh(chamferGeo, chamferMat));

    // Protruding Gothic Dripstone Hood Mold (Label Archivolt) + carved springline label stops
    const hoodArch = samplePointedArchPts(outerSpan + 0.14, outerRise + 0.14, springY, 20);
    const hoodPts3 = hoodArch.pts.map((p) => new THREE.Vector3(p.x, p.y, 0.26));
    const hoodCurve = new THREE.CatmullRomCurve3(hoodPts3);
    const hoodGeo = tracker.geo(new THREE.TubeGeometry(hoodCurve, 32, Math.max(0.055, outerPad * 0.22), 8, false));
    g.add(new THREE.Mesh(hoodGeo, stoneMat));

    const detailGeos = [];
    // Springline label stops + engaged jamb colonnettes with bases & capitals
    const colR = Math.max(0.045, outerPad * 0.18);
    const colH = Math.max(0.4, springY - bottomY);
    for (const side of [-1, 1]) {
      // Label stop boss
      const stop = new THREE.BoxGeometry(outerPad * 0.55, outerPad * 0.36, 0.14);
      stop.translate(side * (hoodArch.halfSpan + 0.04), springY - 0.02, 0.27);
      detailGeos.push(stop);

      // Engaged colonnette shaft nestled inside the splay
      const colX = side * (halfW + midPad * 0.65);
      const shaftG = new THREE.CylinderGeometry(colR, colR * 1.06, colH, 10);
      shaftG.translate(colX, bottomY + colH * 0.5, 0.15);
      detailGeos.push(shaftG);

      // Colonnette capital & base
      const capG = new THREE.CylinderGeometry(colR * 1.65, colR * 1.02, colR * 2.2, 8);
      capG.translate(colX, springY - colR * 0.8, 0.15);
      detailGeos.push(capG);
      const baseG = new THREE.CylinderGeometry(colR * 1.15, colR * 1.55, colR * 1.8, 8);
      baseG.translate(colX, bottomY + colR * 0.9, 0.15);
      detailGeos.push(baseG);
    }

    // Sloped dripstone sill + twin sculpted corbel brackets beneath
    const sillW = outerSpan + 0.36;
    const sillShape = new THREE.Shape();
    sillShape.moveTo(-0.14, 0);
    sillShape.lineTo(0.38, -0.06); // sloped drip top shedding rain outward
    sillShape.lineTo(0.38, -0.18);
    sillShape.lineTo(0.30, -0.24);
    sillShape.lineTo(-0.14, -0.24);
    sillShape.closePath();
    const sillGeo = new THREE.ExtrudeGeometry(sillShape, { depth: sillW, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 });
    sillGeo.rotateY(Math.PI * 0.5);
    sillGeo.translate(-sillW * 0.5, bottomY + 0.01, 0);
    detailGeos.push(sillGeo);

    // Twin carved scrolled corbels under sill ends
    const corbelShape = new THREE.Shape();
    corbelShape.moveTo(0, 0);
    corbelShape.lineTo(0.32, 0);
    corbelShape.bezierCurveTo(0.32, -0.16, 0.18, -0.18, 0.18, -0.34);
    corbelShape.quadraticCurveTo(0.14, -0.44, 0, -0.46);
    corbelShape.closePath();
    for (const side of [-1, 1]) {
      const cb = new THREE.ExtrudeGeometry(corbelShape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.014, bevelSegments: 2 });
      cb.rotateY(-Math.PI * 0.5);
      cb.translate(side * (halfW + outerPad * 0.45) + 0.09, bottomY - 0.22, 0.02);
      detailGeos.push(cb);
    }

    // Apex keystone finial boss
    const finial = new THREE.OctahedronGeometry(outerPad * 0.34, 0);
    finial.scale(0.85, 1.35, 0.65);
    finial.translate(0, outerArch.apexY + 0.12, 0.22);
    detailGeos.push(finial);

    // 3. True 3D Stone Tracery: Central Mullion + Twin Sub-Lancet Arches + 3D Quatrefoil Rosette
    const ribR = Math.max(0.036, Math.min(0.068, safeW * 0.022));
    const subSpan = halfW;
    const subRise = Math.max(subSpan * 0.62, rise * 0.46);
    const subSpringY = springY;
    const subApexY = subSpringY + subRise;

    // Central molded mullion rising cleanly from sill to sub-arch cusp
    const mullionH = Math.max(0.3, subSpringY - bottomY + 0.08);
    const mullion = new THREE.CylinderGeometry(ribR * 1.18, ribR * 1.24, mullionH, 8);
    mullion.scale(0.85, 1.0, 1.45);
    mullion.translate(0, bottomY + mullionH * 0.5, 0.04);
    detailGeos.push(mullion);
    const mulCap = new THREE.CylinderGeometry(ribR * 1.85, ribR * 1.25, ribR * 2.2, 8);
    mulCap.translate(0, subSpringY - ribR * 0.5, 0.05);
    detailGeos.push(mulCap);

    // Twin 3D pointed sub-lancet stone tracery ribs (exact two-centered formula!)
    for (const side of [-1, 1]) {
      const subArch = samplePointedArchPts(subSpan, subRise, subSpringY, 12);
      const cxOff = side * (subSpan * 0.5);
      const subPts3 = subArch.pts.map((p) => new THREE.Vector3(p.x + cxOff, p.y, 0.045));
      const subCurve = new THREE.CatmullRomCurve3(subPts3);
      detailGeos.push(new THREE.TubeGeometry(subCurve, 20, ribR * 0.92, 7, false));
    }

    // 3D Sculpted Quatrefoil / Trefoil Rosette Tracery nestled in the pointed arch head
    const oculusAvail = Math.max(0.16, (apexY - subApexY) * 0.82);
    const oculusR = Math.min(halfW * 0.42, oculusAvail * 0.56);
    const oculusY = subApexY + oculusR * 0.96;
    if (oculusR > 0.12 && oculusY + oculusR < apexY - 0.04) {
      const ocRing = new THREE.TorusGeometry(oculusR, ribR * 1.05, 8, 28);
      ocRing.translate(0, oculusY, 0.05);
      detailGeos.push(ocRing);

      // 4 interlocking 3D quatrefoil lobe cusps via TubeGeometry/Torus rings
      const foilR = oculusR * 0.36;
      const foilOff = oculusR * 0.48;
      for (let q = 0; q < 4; q++) {
        const qa = (q / 4) * Math.PI * 2 + Math.PI * 0.25;
        const lobePts = [];
        for (let s = 0; s <= 12; s++) {
          const la = (s / 12) * Math.PI * 2;
          lobePts.push(new THREE.Vector3(
            Math.cos(qa) * foilOff + Math.cos(la) * foilR,
            oculusY + Math.sin(qa) * foilOff + Math.sin(la) * foilR,
            0.055
          ));
        }
        const lobeCurve = new THREE.CatmullRomCurve3(lobePts, true);
        detailGeos.push(new THREE.TubeGeometry(lobeCurve, 16, ribR * 0.62, 6, true));
      }
      // Carved center tracery boss
      const boss = new THREE.OctahedronGeometry(ribR * 1.4, 0);
      boss.translate(0, oculusY, 0.07);
      detailGeos.push(boss);
    }

    // Horizontal stone transom bar at springline
    const transom = new THREE.BoxGeometry(safeW + 0.04, ribR * 2.0, 0.13);
    transom.translate(0, springY - 0.02, 0.045);
    detailGeos.push(transom);

    const mergedDetails = tracker.geo(mergeIndexedGeometries(detailGeos));
    const detailMesh = new THREE.Mesh(mergedDetails, stoneMat);
    detailMesh.castShadow = true;
    detailMesh.receiveShadow = true;
    g.add(detailMesh);

    // 4. Horizontal Forged-Iron Saddle Bars bracing the leaded glass bays
    const ironGeos = [];
    const barCount = Math.max(2, Math.min(5, Math.floor((springY - bottomY) / 1.05)));
    for (let b = 1; b <= barCount; b++) {
      const by = bottomY + (b / (barCount + 1)) * (springY - bottomY);
      const bar = new THREE.CylinderGeometry(0.014, 0.014, safeW - 0.04, 6);
      bar.rotateZ(Math.PI * 0.5);
      bar.translate(0, by, 0.012);
      ironGeos.push(bar);
    }
    const mergedIron = tracker.geo(mergeIndexedGeometries(ironGeos));
    g.add(new THREE.Mesh(mergedIron, ironMat));

    // 5. Preserve original Volumetric God-Ray Shaft logic
    let shaftHandle = null;
    if (shaft) {
      shaftHandle = createVolumetricShaft(tracker, {
        topR: safeW * 0.48,
        botR: safeW * 1.12,
        height: safeH * 2.05,
        color: theme === 'crimson' ? 0xffb878 : theme === 'frost' ? 0xbae6fd : 0xb6dcff,
        opacity: 0.28,
        tintWeight: theme === 'crimson' ? 0.20 : theme === 'frost' ? 0.14 : 0.08,
      });
      shaftHandle.mesh.position.set(Math.sin(shaftAngleZ) * 2.7, -safeH * 0.35, safeH * 0.62);
      shaftHandle.mesh.rotation.set(shaftAngleX, 0, shaftAngleZ);
      g.add(shaftHandle.mesh);
    }

    return {
      group: g,
      glassMat,
      shaft: shaftHandle,
      update(elapsed, env) {
        const e = env || {};
        const sun = e.sunFactor || 0;
        const dusk = e.duskFactor || 0;
        const flash = e.lightningFlash || 0;
        // Refined luminous stained-glass band (0.78 - 1.05, crisp lead lines, never blown out)
        glassMat.emissiveIntensity = Math.min(1.22, 0.78 + sun * 0.16 + dusk * 0.11 + flash * 0.22);
        if (shaftHandle) {
          shaftHandle.update(elapsed, e);
        }
      },
    };
  }

  /**
   * Notre-Dame / Sainte-Chapelle 3D Cathedral Rose Window
   * Deep beveled carved stone surround + 24 radial stone voussoirs + 12 3D radiating spokes +
   * concentric tracery rings + 12 3D trefoil pointed petal arches + central rosette boss + god-ray shaft.
   */
  function createRoseWindow(tracker, { radius = 2.6, theme = 'cobalt' } = {}) {
    const g = new THREE.Group();
    const R = Math.max(0.6, Number(radius) || 2.6);

    const tex = typeof worldTex?.roseWindow === 'function' ? worldTex.roseWindow(theme) : null;
    const emTex = getStainedGlassEmissiveTex(tex, 'rose_' + theme);
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: emTex,
      normalMap: tex?.userData?.normalMap || null,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.86,
      transparent: true,
      roughness: 0.15,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }));

    const disc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(R * 0.99, 48)), mat);
    disc.position.z = -0.04;
    g.add(disc);

    const stonePbr = resolveStonePbr('ashlar');
    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd2dce8,
      normalMap: stonePbr.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      bumpMap: stonePbr.bumpMap,
      bumpScale: 0.022,
      roughnessMap: stonePbr.roughnessMap,
      roughness: 0.62,
      metalness: 0.08,
    }));
    const goldAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2c275,
      roughness: 0.30,
      metalness: 0.82,
    }));

    // 1. Deep recessed chamfered circular outer stone molding (ExtrudeGeometry with circular hole)
    const rimW = Math.max(0.18, R * 0.125);
    const outerRingShape = new THREE.Shape();
    outerRingShape.absarc(0, 0, R + rimW, 0, Math.PI * 2, false);
    const outerHole = new THREE.Path();
    outerHole.absarc(0, 0, R * 0.96, 0, Math.PI * 2, true);
    outerRingShape.holes.push(outerHole);
    const outerRingGeo = tracker.geo(new THREE.ExtrudeGeometry(outerRingShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.048,
      bevelSize: 0.04,
      bevelSegments: 3,
      curveSegments: 40,
    }));
    outerRingGeo.translate(0, 0, -0.08);
    g.add(new THREE.Mesh(outerRingGeo, stoneMat));

    // 2. Merged 3D Cathedral Tracery: 24 Voussoirs + 12 Spokes + Dual Concentric Rings + 12 Trefoil Petals + Boss
    const traceryGeos = [];
    const spokeR = Math.max(0.028, R * 0.018);
    const rInner = R * 0.25;
    const rMid = R * 0.62;
    const rOuter = R * 0.95;

    // 24 alternating radial stone voussoir arch blocks around the outer rim
    const voussoirCount = 24;
    for (let v = 0; v < voussoirCount; v++) {
      const a = (v / voussoirCount) * Math.PI * 2;
      const arcW = (Math.PI * 2 * (R + rimW * 0.6)) / voussoirCount * 0.84;
      const vDepth = v % 2 === 0 ? 0.12 : 0.08;
      const vb = new THREE.BoxGeometry(rimW * 1.05, arcW, vDepth);
      vb.rotateZ(a);
      vb.translate(Math.cos(a) * (R + rimW * 0.56), Math.sin(a) * (R + rimW * 0.56), 0.24 + vDepth * 0.45);
      traceryGeos.push(vb);
    }

    // Concentric 3D molded stone rings (inner eye, mid wheel, outer chamfer bezel)
    const innerRing = new THREE.TorusGeometry(rInner, spokeR * 1.45, 10, 32);
    innerRing.translate(0, 0, 0.06);
    traceryGeos.push(innerRing);

    const midRing = new THREE.TorusGeometry(rMid, spokeR * 1.35, 10, 44);
    midRing.translate(0, 0, 0.055);
    traceryGeos.push(midRing);

    const outerBezel = new THREE.TorusGeometry(rOuter, spokeR * 1.65, 10, 48);
    outerBezel.translate(0, 0, 0.09);
    traceryGeos.push(outerBezel);

    // 12 Sculpted 3D Radial Stone Spokes + 12 Trefoil Pointed Petal Arches + Spandrel Oculi
    const spokeCount = 12;
    const sectorA = (Math.PI * 2) / spokeCount;
    const spokeLen = rOuter - rInner;
    for (let i = 0; i < spokeCount; i++) {
      const a = i * sectorA;
      const ca = Math.cos(a), sa = Math.sin(a);

      // Tapered colonnette spoke shaft
      const sp = new THREE.CylinderGeometry(spokeR * 0.92, spokeR * 1.08, spokeLen, 7);
      sp.rotateZ(a - Math.PI * 0.5);
      const midDist = (rInner + rOuter) * 0.5;
      sp.translate(ca * midDist, sa * midDist, 0.055);
      traceryGeos.push(sp);

      // Tiny carved capital collars at inner, mid & outer junctions
      [rInner + spokeR * 1.8, rMid, rOuter - spokeR * 2.0].forEach((cr) => {
        const collar = new THREE.CylinderGeometry(spokeR * 1.55, spokeR * 1.35, spokeR * 1.8, 7);
        collar.rotateZ(a - Math.PI * 0.5);
        collar.translate(ca * cr, sa * cr, 0.065);
        traceryGeos.push(collar);
      });

      // Trefoil pointed petal arch spanning outer bay from angle a -> a + sectorA
      const aMid = a + sectorA * 0.5;
      const aL = a + sectorA * 0.14;
      const aR = a + sectorA * 0.86;
      const aL2 = a + sectorA * 0.30;
      const aR2 = a + sectorA * 0.70;
      const petalCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(aL) * (rMid + spokeR), Math.sin(aL) * (rMid + spokeR), 0.065),
        new THREE.Vector3(Math.cos(aL) * (rMid + (rOuter - rMid) * 0.56), Math.sin(aL) * (rMid + (rOuter - rMid) * 0.56), 0.075),
        new THREE.Vector3(Math.cos(aL2) * (rMid + (rOuter - rMid) * 0.66), Math.sin(aL2) * (rMid + (rOuter - rMid) * 0.66), 0.08),
        new THREE.Vector3(Math.cos(aMid) * (rOuter - spokeR * 1.5), Math.sin(aMid) * (rOuter - spokeR * 1.5), 0.085),
        new THREE.Vector3(Math.cos(aR2) * (rMid + (rOuter - rMid) * 0.66), Math.sin(aR2) * (rMid + (rOuter - rMid) * 0.66), 0.08),
        new THREE.Vector3(Math.cos(aR) * (rMid + (rOuter - rMid) * 0.56), Math.sin(aR) * (rMid + (rOuter - rMid) * 0.56), 0.075),
        new THREE.Vector3(Math.cos(aR) * (rMid + spokeR), Math.sin(aR) * (rMid + spokeR), 0.065),
      ]);
      traceryGeos.push(new THREE.TubeGeometry(petalCurve, 14, spokeR * 0.78, 6, false));

      // Inner lancet cusp arch spanning rInner -> rMid
      const innerPetal = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a + sectorA * 0.15) * (rInner + spokeR), Math.sin(a + sectorA * 0.15) * (rInner + spokeR), 0.055),
        new THREE.Vector3(Math.cos(aMid) * (rMid - spokeR * 1.6), Math.sin(aMid) * (rMid - spokeR * 1.6), 0.068),
        new THREE.Vector3(Math.cos(a + sectorA * 0.85) * (rInner + spokeR), Math.sin(a + sectorA * 0.85) * (rInner + spokeR), 0.055),
      ]);
      traceryGeos.push(new THREE.TubeGeometry(innerPetal, 10, spokeR * 0.62, 6, false));

      // Delicate spandrel trefoil oculus nestled near outer perimeter
      const ocDist = rOuter - (rOuter - rMid) * 0.28;
      const ocR = Math.max(0.04, R * 0.042);
      const spOculus = new THREE.TorusGeometry(ocR, spokeR * 0.52, 6, 12);
      spOculus.translate(Math.cos(aMid) * ocDist, Math.sin(aMid) * ocDist, 0.072);
      traceryGeos.push(spOculus);
    }

    // Central carved stone rosette boss
    const hub = new THREE.CylinderGeometry(rInner * 0.42, rInner * 0.52, 0.14, 12);
    hub.rotateX(Math.PI * 0.5);
    hub.translate(0, 0, 0.06);
    traceryGeos.push(hub);

    const mergedTracery = tracker.geo(mergeIndexedGeometries(traceryGeos));
    g.add(new THREE.Mesh(mergedTracery, stoneMat));

    // Delicate gilded star medallion on central stone boss
    const bossGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(rInner * 0.24, 0)), goldAccentMat);
    bossGem.scale.set(1, 1, 0.5);
    bossGem.position.z = 0.14;
    g.add(bossGem);

    const shaft = createVolumetricShaft(tracker, {
      topR: R * 0.62,
      botR: R * 1.50,
      height: 15.5,
      color: theme === 'gold' ? 0xffe4b5 : 0xb6dcff,
      opacity: 0.28,
      tintWeight: theme === 'gold' ? 0.16 : 0.08,
    });
    shaft.mesh.position.set(0, -3.2, 5.6);
    shaft.mesh.rotation.set(0.58, 0, -0.18);
    g.add(shaft.mesh);

    return {
      group: g,
      shaft,
      update(elapsed, env) {
        const e = env || {};
        const sun = e.sunFactor || 0;
        const dusk = e.duskFactor || 0;
        const flash = e.lightningFlash || 0;
        // Luminous jewel-rich stained glass without whiteout (0.75 - 0.98)
        mat.emissiveIntensity = Math.min(1.16, 0.75 + sun * 0.12 + dusk * 0.11 + flash * 0.18);
        shaft.update(elapsed, e);
      },
    };
  }

  /**
   * European Wrought-Iron Scrollwork Streetlamp
   * Stepped octagonal cast-iron pedestal + fluted tapered shaft + acanthus lathe collars +
   * S-scroll TubeGeometry bracket arms + openwork hexagonal iron cage with translucent frosted glass,
   * glowing flame filament, upturned flared hexagonal bell roof & brass finial!
   */
  function createWroughtIronLamp(tracker, {
    height = 4.2,
    doubleHead = false,
    color = 0xffcf7d,
    withLight = true,
  } = {}) {
    const g = new THREE.Group();
    const h = Math.max(1.8, Number(height) || 4.2);

    const ironPbr = resolveIronPbr();
    const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      normalMap: ironPbr.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      bumpMap: ironPbr.bumpMap,
      bumpScale: 0.018,
      roughnessMap: ironPbr.roughnessMap,
      roughness: 0.40,
      metalness: 0.84,
    }));
    const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb45c,
      roughness: 0.28,
      metalness: 0.88,
    }));

    const glowCol = new THREE.Color(color);
    const isCool = glowCol.b > glowCol.r + 0.12;
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: isCool ? 0xe8f7ff : 0xfff6dc,
      emissive: glowCol.clone(),
      emissiveIntensity: 1.75,
      transparent: true,
      opacity: 0.76,
      roughness: 0.16,
      metalness: 0.04,
      depthWrite: false,
    }));
    const filamentMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: isCool ? 0xebfbff : 0xfff6cc,
      toneMapped: false,
    }));

    const ironGeos = [];
    const brassGeos = [];

    // 1. Stepped octagonal cast-iron decorative pedestal base
    const baseProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.30, 0.0),
      new THREE.Vector2(0.30, 0.11),
      new THREE.Vector2(0.24, 0.18),
      new THREE.Vector2(0.25, 0.24),
      new THREE.Vector2(0.19, 0.44),
      new THREE.Vector2(0.145, 0.64),
      new THREE.Vector2(0.17, 0.70),
      new THREE.Vector2(0.115, 0.78),
      new THREE.Vector2(0.002, 0.80),
    ];
    const baseGeo = new THREE.LatheGeometry(baseProfile, 8);
    ironGeos.push(baseGeo);

    // 2. Fluted tapered column + acanthus leaf neck collars
    const shaftTopY = doubleHead ? h - 0.18 : h - 0.14;
    const postProfile = [
      new THREE.Vector2(0.105, 0.74),
      new THREE.Vector2(0.088, h * 0.36),
      new THREE.Vector2(0.108, h * 0.385),
      new THREE.Vector2(0.076, h * 0.41),
      new THREE.Vector2(0.064, shaftTopY - 0.36),
      new THREE.Vector2(0.092, shaftTopY - 0.28), // acanthus neck ring
      new THREE.Vector2(0.068, shaftTopY - 0.21),
      new THREE.Vector2(0.115, shaftTopY - 0.10), // capital flare
      new THREE.Vector2(0.135, shaftTopY - 0.02),
      new THREE.Vector2(0.075, shaftTopY + 0.03),
      new THREE.Vector2(0.002, shaftTopY + 0.06),
    ];
    ironGeos.push(new THREE.LatheGeometry(postProfile, 12));

    // Brass decorative collar bands along column
    [0.70, h * 0.385, shaftTopY - 0.10].forEach((ry, idx) => {
      const rr = idx === 0 ? 0.168 : idx === 1 ? 0.108 : 0.126;
      const ring = new THREE.TorusGeometry(rr, 0.014, 7, 16);
      ring.rotateX(Math.PI * 0.5);
      ring.translate(0, ry, 0);
      brassGeos.push(ring);
    });

    // 3. S-scroll wrought-iron bracket arms (TubeGeometry) — zero plain box crossbars!
    const headPositions = [];
    if (doubleHead) {
      for (const side of [-1, 1]) {
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, shaftTopY - 0.14, 0),
          new THREE.Vector3(side * 0.16, shaftTopY - 0.22, 0),
          new THREE.Vector3(side * 0.34, shaftTopY - 0.06, 0),
          new THREE.Vector3(side * 0.48, shaftTopY + 0.02, 0),
          new THREE.Vector3(side * 0.52, shaftTopY + 0.08, 0),
        ]);
        ironGeos.push(new THREE.TubeGeometry(armCurve, 18, 0.022, 7, false));

        // Inner decorative filigree spiral scroll under each arm
        const scrollCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, shaftTopY - 0.46, 0),
          new THREE.Vector3(side * 0.16, shaftTopY - 0.38, 0),
          new THREE.Vector3(side * 0.27, shaftTopY - 0.16, 0),
          new THREE.Vector3(side * 0.18, shaftTopY - 0.08, 0),
          new THREE.Vector3(side * 0.11, shaftTopY - 0.17, 0),
        ]);
        ironGeos.push(new THREE.TubeGeometry(scrollCurve, 14, 0.013, 6, false));

        // Upper curly scroll accent
        const topCurl = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.30, shaftTopY - 0.06, 0),
          new THREE.Vector3(side * 0.36, shaftTopY + 0.06, 0),
          new THREE.Vector3(side * 0.44, shaftTopY + 0.04, 0),
        ]);
        ironGeos.push(new THREE.TubeGeometry(topCurl, 10, 0.011, 6, false));
        headPositions.push([side * 0.52, shaftTopY + 0.08, 0]);
      }
      // Central brass spire finial between double arms
      const centerSpire = new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0),
        new THREE.Vector2(0.072, 0.04),
        new THREE.Vector2(0.042, 0.14),
        new THREE.Vector2(0.056, 0.22),
        new THREE.Vector2(0.018, 0.34),
        new THREE.Vector2(0.002, 0.44),
      ], 10);
      centerSpire.translate(0, shaftTopY + 0.02, 0);
      brassGeos.push(centerSpire);
    } else {
      // Single head: 4 graceful symmetrical wrought-iron S-scroll cradle brackets
      for (let k = 0; k < 4; k++) {
        const ka = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
        const ca = Math.cos(ka), sa = Math.sin(ka);
        const cr = new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.075, shaftTopY - 0.32, sa * 0.075),
          new THREE.Vector3(ca * 0.20, shaftTopY - 0.18, sa * 0.20),
          new THREE.Vector3(ca * 0.17, shaftTopY + 0.02, sa * 0.17),
          new THREE.Vector3(ca * 0.11, shaftTopY + 0.06, sa * 0.11),
        ]);
        ironGeos.push(new THREE.TubeGeometry(cr, 12, 0.014, 6, false));
      }
      headPositions.push([0, shaftTopY + 0.06, 0]);
    }

    // 4. Openwork Hexagonal Lantern Cage(s) + Translucent Frosted Glass + Glowing Flame + Flared Bell Roof
    const halos = [];
    const flames = [];

    headPositions.forEach(([hx, hy, hz]) => {
      const rBot = 0.125;
      const rTop = 0.195;
      const cageH = 0.42;

      // Molded hexagonal lantern base cradle + bottom drop knob
      const panGeo = new THREE.CylinderGeometry(rBot * 1.12, rBot * 0.72, 0.07, 6);
      panGeo.translate(hx, hy + 0.02, hz);
      ironGeos.push(panGeo);
      const drop = new THREE.SphereGeometry(0.032, 8, 6);
      drop.translate(hx, hy - 0.035, hz);
      brassGeos.push(drop);

      // 6 slender hexagonal wrought-iron corner mullions framing the glowing glass
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * Math.PI * 2;
        const p0 = new THREE.Vector3(hx + Math.cos(a) * rBot, hy + 0.04, hz + Math.sin(a) * rBot);
        const p1 = new THREE.Vector3(hx + Math.cos(a) * rTop, hy + 0.04 + cageH, hz + Math.sin(a) * rTop);
        const ribCurve = new THREE.LineCurve3(p0, p1);
        ironGeos.push(new THREE.TubeGeometry(ribCurve, 2, 0.012, 5, false));
      }

      // Upper & lower hexagonal iron gallery rings
      const botRim = new THREE.TorusGeometry(rBot, 0.014, 6, 6);
      botRim.rotateX(Math.PI * 0.5);
      botRim.rotateY(Math.PI / 6);
      botRim.translate(hx, hy + 0.05, hz);
      ironGeos.push(botRim);

      const topRim = new THREE.TorusGeometry(rTop, 0.016, 6, 6);
      topRim.rotateX(Math.PI * 0.5);
      topRim.rotateY(Math.PI / 6);
      topRim.translate(hx, hy + 0.04 + cageH, hz);
      ironGeos.push(topRim);

      // Upturned flared hexagonal bell canopy roof (LatheGeometry with 6 segments — zero plain cone!)
      const roofProfile = [
        new THREE.Vector2(rTop * 1.44, 0.02), // upturned flaring eave lip
        new THREE.Vector2(rTop * 1.32, 0.00),
        new THREE.Vector2(rTop * 1.05, 0.05),
        new THREE.Vector2(rTop * 0.72, 0.14), // graceful concave bell sweep
        new THREE.Vector2(rTop * 0.36, 0.24),
        new THREE.Vector2(rTop * 0.38, 0.29), // tiny upper vent cap
        new THREE.Vector2(rTop * 0.16, 0.33),
        new THREE.Vector2(0.002, 0.35),
      ];
      const roofGeo = new THREE.LatheGeometry(roofProfile, 6);
      roofGeo.translate(hx, hy + 0.03 + cageH, hz);
      ironGeos.push(roofGeo);

      // Turned brass spire finial crowning the hexagonal roof
      const finialGeo = new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0),
        new THREE.Vector2(0.042, 0.02),
        new THREE.Vector2(0.024, 0.06),
        new THREE.Vector2(0.038, 0.10),
        new THREE.Vector2(0.014, 0.17),
        new THREE.Vector2(0.002, 0.23),
      ], 8);
      finialGeo.translate(hx, hy + 0.36 + cageH, hz);
      brassGeos.push(finialGeo);

      // Brass inner lamp burner cup
      const burner = new THREE.CylinderGeometry(0.035, 0.045, 0.08, 8);
      burner.translate(hx, hy + 0.09, hz);
      brassGeos.push(burner);

      // Inner warm flame filament core (clearly glowing through the translucent frosted glass!)
      const flameGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 1));
      flameGeo.scale(0.68, 1.55, 0.68);
      const flame = new THREE.Mesh(flameGeo, filamentMat);
      flame.position.set(hx, hy + 0.22, hz);
      g.add(flame);
      flames.push(flame);

      // Translucent glowing frosted-glass hexagonal lantern body
      const glassGeo = tracker.geo(new THREE.CylinderGeometry(rTop * 0.90, rBot * 0.88, cageH * 0.94, 6));
      const glassMesh = new THREE.Mesh(glassGeo, glassMat);
      glassMesh.position.set(hx, hy + 0.05 + cageH * 0.48, hz);
      glassMesh.renderOrder = 2;
      g.add(glassMesh);

      // Soft additive glow halo sprite
      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: typeof worldTex?.glowDisc === 'function' ? worldTex.glowDisc() : null,
        color,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(hx, hy + 0.24, hz);
      sp.scale.set(2.1, 2.1, 1);
      g.add(sp);
      halos.push(spMat);
    });

    const ironMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(ironGeos)), ironMat);
    ironMesh.castShadow = true;
    ironMesh.receiveShadow = true;
    const brassMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(brassGeos)), brassMat);
    g.add(ironMesh, brassMesh);

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(color, 2.2, 14, 1.7);
      light.position.set(0, h + 0.14, 0.25);
      g.add(light);
    }

    let forcedOn = false;
    return {
      group: g,
      setForcedOn(v) { forcedOn = !!v; },
      isForcedOn() { return forcedOn; },
      update(elapsed, env) {
        const e = env || {};
        const flicker = 0.94 + 0.06 * Math.sin(elapsed * 7.2 + g.position.x * 1.7);
        const level = forcedOn
          ? 1.35
          : (0.28 + (e.duskFactor || 0) * 0.72 + (e.nightFactor || 0) * 1.05 + (e.fogDensity || 0) * 0.45);
        glassMat.emissiveIntensity = level * 1.95 * flicker;
        for (const hm of halos) hm.opacity = Math.min(0.92, level * 0.56 * flicker);
        for (let i = 0; i < flames.length; i++) {
          const fWave = 0.92 + 0.14 * Math.sin(elapsed * 9.5 + i * 2.1);
          flames[i].scale.set(0.95, fWave * Math.max(0.55, Math.min(1.25, level)), 0.95);
        }
        if (light) light.intensity = level * 2.8 * flicker;
      },
    };
  }

  /**
   * Carved Garden / Shrine Stone Lantern (Toro)
   * Chamfered octagonal plinth + curved LatheGeometry pillar + lotus-petal platform +
   * 4-pillar openwork carved firebox with stone lattice & inner flame core +
   * upturned flared curved-eaves stone roof & lotus-bud jewel finial!
   */
  function createStoneLantern(tracker, { height = 1.65, color = 0xffd27d, withLight = false } = {}) {
    const g = new THREE.Group();
    const h = Math.max(0.85, Number(height) || 1.65);
    const sc = h / 1.65;

    const stonePbr = resolveStonePbr('ashlar');
    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc0c7d2,
      normalMap: stonePbr.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      bumpMap: stonePbr.bumpMap,
      bumpScale: 0.025,
      roughnessMap: stonePbr.roughnessMap,
      roughness: 0.84,
      metalness: 0.04,
    }));

    const glowCol = new THREE.Color(color);
    const coreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8e2,
      emissive: glowCol.clone(),
      emissiveIntensity: 2.0,
      transparent: true,
      opacity: 0.80,
      roughness: 0.25,
    }));
    const wickMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfff5c0,
      toneMapped: false,
    }));

    const stoneGeos = [];

    // 1. Chamfered 2-tier octagonal plinth base
    const baseProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.36 * sc, 0.0),
      new THREE.Vector2(0.35 * sc, 0.10 * sc),
      new THREE.Vector2(0.28 * sc, 0.16 * sc),
      new THREE.Vector2(0.26 * sc, 0.22 * sc),
      new THREE.Vector2(0.18 * sc, 0.28 * sc),
      new THREE.Vector2(0.002, 0.29 * sc),
    ];
    stoneGeos.push(new THREE.LatheGeometry(baseProfile, 8));

    // 2. Curved LatheGeometry pillar with central raised knot ring (entasis)
    const pillarY0 = 0.26 * sc;
    const pillarH = 0.66 * sc;
    const pillarProfile = [
      new THREE.Vector2(0.16 * sc, 0.0),
      new THREE.Vector2(0.135 * sc, pillarH * 0.15),
      new THREE.Vector2(0.125 * sc, pillarH * 0.44),
      new THREE.Vector2(0.152 * sc, pillarH * 0.50), // central carved knot band
      new THREE.Vector2(0.120 * sc, pillarH * 0.56),
      new THREE.Vector2(0.118 * sc, pillarH * 0.85),
      new THREE.Vector2(0.145 * sc, pillarH),
    ];
    const pillarGeo = new THREE.LatheGeometry(pillarProfile, 12);
    pillarGeo.translate(0, pillarY0, 0);
    stoneGeos.push(pillarGeo);

    // 3. Carved lotus-petal middle platform (chudai)
    const trayY = pillarY0 + pillarH;
    const trayProfile = [
      new THREE.Vector2(0.13 * sc, 0.0),
      new THREE.Vector2(0.24 * sc, 0.05 * sc),
      new THREE.Vector2(0.32 * sc, 0.13 * sc),
      new THREE.Vector2(0.30 * sc, 0.17 * sc),
      new THREE.Vector2(0.002, 0.17 * sc),
    ];
    const trayGeo = new THREE.LatheGeometry(trayProfile, 8);
    trayGeo.translate(0, trayY, 0);
    stoneGeos.push(trayGeo);

    // 8 sculpted upturned lotus petals ringing the platform edge
    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2 + Math.PI / 8;
      const petal = new THREE.SphereGeometry(0.068 * sc, 6, 5);
      petal.scale(0.95, 1.35, 0.48);
      petal.rotateX(-0.32);
      petal.rotateY(pa);
      petal.translate(Math.sin(pa) * 0.265 * sc, trayY + 0.08 * sc, Math.cos(pa) * 0.265 * sc);
      stoneGeos.push(petal);
    }

    // 4. 4-Pillar Openwork Carved Firebox (hibukuro) — hollow window chamber with delicate lattice!
    const boxY0 = trayY + 0.16 * sc;
    const boxH = 0.36 * sc;
    const boxHalf = 0.165 * sc;

    // 4 carved corner stone columns + lintel & sill frames
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const col = new THREE.BoxGeometry(0.062 * sc, boxH, 0.062 * sc);
        col.translate(sx * boxHalf, boxY0 + boxH * 0.5, sz * boxHalf);
        stoneGeos.push(col);
      }
    }
    const sillFrame = new THREE.BoxGeometry(boxHalf * 2.45, 0.045 * sc, boxHalf * 2.45);
    sillFrame.translate(0, boxY0 + 0.02 * sc, 0);
    stoneGeos.push(sillFrame);

    const lintelFrame = new THREE.BoxGeometry(boxHalf * 2.55, 0.055 * sc, boxHalf * 2.55);
    lintelFrame.translate(0, boxY0 + boxH - 0.015 * sc, 0);
    stoneGeos.push(lintelFrame);

    // Delicate stone cross-lattice bars across the 4 window openings
    for (let side = 0; side < 4; side++) {
      const a = (side / 4) * Math.PI * 2;
      const vBar = new THREE.BoxGeometry(0.022 * sc, boxH * 0.82, 0.022 * sc);
      vBar.translate(0, boxY0 + boxH * 0.5, boxHalf);
      vBar.rotateY(a);
      stoneGeos.push(vBar);

      const hBar = new THREE.BoxGeometry(boxHalf * 1.75, 0.020 * sc, 0.022 * sc);
      hBar.translate(0, boxY0 + boxH * 0.5, boxHalf);
      hBar.rotateY(a);
      stoneGeos.push(hBar);
    }

    // 5. Graceful Concave Upturned Flared Eaves Stone Roof (kasa) — sculpted 4-sided sweeping eaves!
    const roofY0 = boxY0 + boxH;
    const roofH = 0.30 * sc;
    const roofRingSteps = 6;
    const roofSides = 4;
    const rPos = [];
    const rUv = [];
    const rIdx = [];
    const ringStride = roofSides + 1;

    for (let i = 0; i <= roofRingSteps; i++) {
      const t = i / roofRingSteps; // 0 = outer upturned eave corner, 1 = roof apex
      const rRad = (0.50 * (1.0 - t) + 0.055 * t) * sc;
      // Concave sweep with authentic upturned eave lip at t -> 0!
      const eaveCurl = Math.pow(Math.max(0, 1.0 - t), 3.2) * 0.055 * sc;
      const baseY = roofY0 + Math.pow(Math.max(0, t), 1.32) * roofH + eaveCurl;
      for (let j = 0; j <= roofSides; j++) {
        const a = (j / roofSides) * Math.PI * 2 + Math.PI * 0.25;
        // Slight extra upward curl at the 4 corners
        const px = Math.cos(a) * rRad;
        const pz = Math.sin(a) * rRad;
        rPos.push(px, baseY, pz);
        rUv.push(j / roofSides, t);
      }
    }
    // Underside soffit rim ring so roof has stone thickness when viewed from below
    const soffitRingIdx = (roofRingSteps + 1) * ringStride;
    for (let j = 0; j <= roofSides; j++) {
      const a = (j / roofSides) * Math.PI * 2 + Math.PI * 0.25;
      rPos.push(Math.cos(a) * 0.44 * sc, roofY0 - 0.015 * sc, Math.sin(a) * 0.44 * sc);
      rUv.push(j / roofSides, 0);
    }
    const underCenterIdx = soffitRingIdx + ringStride;
    rPos.push(0, roofY0 + 0.01 * sc, 0);
    rUv.push(0.5, 0.5);

    for (let i = 0; i < roofRingSteps; i++) {
      for (let j = 0; j < roofSides; j++) {
        const a = i * ringStride + j;
        const b = (i + 1) * ringStride + j;
        const c = (i + 1) * ringStride + j + 1;
        const d = i * ringStride + j + 1;
        rIdx.push(a, d, b, b, d, c);
      }
    }
    for (let j = 0; j < roofSides; j++) {
      const a = j, d = j + 1;
      const sa = soffitRingIdx + j, sd = soffitRingIdx + j + 1;
      rIdx.push(a, sa, d, sa, sd, d);
      rIdx.push(sa, underCenterIdx, sd);
    }
    const roofGeo = new THREE.BufferGeometry();
    roofGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rPos), 3));
    roofGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(rUv), 2));
    roofGeo.setIndex(rIdx);
    roofGeo.computeVertexNormals();
    stoneGeos.push(roofGeo);

    // 4 sculpted corner roof ridge ribs curling up at eaves
    for (let j = 0; j < 4; j++) {
      const a = (j / 4) * Math.PI * 2 + Math.PI * 0.25;
      const ca = Math.cos(a), sa = Math.sin(a);
      const rib = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.51 * sc, roofY0 + 0.065 * sc, sa * 0.51 * sc),
        new THREE.Vector3(ca * 0.30 * sc, roofY0 + roofH * 0.32, sa * 0.30 * sc),
        new THREE.Vector3(ca * 0.06 * sc, roofY0 + roofH * 1.02, sa * 0.06 * sc),
      ]);
      stoneGeos.push(new THREE.TubeGeometry(rib, 10, 0.022 * sc, 6, false));
    }

    // 6. Lotus-bud jewel finial (hoju) atop roof peak
    const finialProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.115 * sc, 0.015 * sc), // lotus pad
      new THREE.Vector2(0.085 * sc, 0.055 * sc),
      new THREE.Vector2(0.048 * sc, 0.075 * sc),
      new THREE.Vector2(0.078 * sc, 0.135 * sc), // pearl orb belly
      new THREE.Vector2(0.052 * sc, 0.195 * sc),
      new THREE.Vector2(0.016 * sc, 0.245 * sc),
      new THREE.Vector2(0.002, 0.275 * sc),
    ];
    const finialGeo = new THREE.LatheGeometry(finialProfile, 10);
    finialGeo.translate(0, roofY0 + roofH - 0.01 * sc, 0);
    stoneGeos.push(finialGeo);

    const stoneMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(stoneGeos)), stoneMat);
    stoneMesh.castShadow = true;
    stoneMesh.receiveShadow = true;
    g.add(stoneMesh);

    // Inner glowing translucent frosted core + warm central flame wick inside hollow firebox
    const coreCyl = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105 * sc, 0.105 * sc, boxH * 0.72, 10)), coreMat);
    coreCyl.position.y = boxY0 + boxH * 0.50;
    const wickGeo = tracker.geo(new THREE.OctahedronGeometry(0.042 * sc, 1));
    wickGeo.scale(0.68, 1.55, 0.68);
    const wick = new THREE.Mesh(wickGeo, wickMat);
    wick.position.y = boxY0 + boxH * 0.48;
    g.add(coreCyl, wick);

    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: typeof worldTex?.glowDisc === 'function' ? worldTex.glowDisc() : null,
      color,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(spMat);
    halo.position.y = boxY0 + boxH * 0.50;
    halo.scale.set(1.75 * sc, 1.75 * sc, 1);
    g.add(halo);

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(color, 1.8, 9, 1.8);
      light.position.y = boxY0 + boxH * 0.55;
      g.add(light);
    }
    return {
      group: g,
      update(elapsed, env) {
        const e = env || {};
        const fl = 0.93 + 0.07 * Math.sin(elapsed * 6.5 + g.position.x * 2.1);
        const lv = 0.35 + (e.duskFactor || 0) * 0.7 + (e.nightFactor || 0) * 1.0 + (e.fogDensity || 0) * 0.4;
        coreMat.emissiveIntensity = lv * 2.1 * fl;
        wick.scale.set(0.96, 0.9 + 0.16 * Math.sin(elapsed * 8.8 + g.position.x), 0.96);
        spMat.opacity = Math.min(0.92, lv * 0.56 * fl);
        if (light) light.intensity = lv * 2.1 * fl;
      },
    };
  }

  /**
   * Studio Ghibli / fluffytree-threejs Stylized Botanical Tree
   * - Smooth 3D tapered CatmullRom spline trunk + 4-5 buttress roots + primary boughs + forked secondary twigs
   *   (merged into 1 PBR bark draw call with normalMap + roughnessMap!)
   * - Single InstancedMesh of 110-160 serrated leaf-cluster cards arranged across staggered cloud puffs
   *   with inner dark backlit depth core + true Spherical Normal Transfer (zero dark card seams!),
   *   3-tone sunlit/midtone/shadow color ramp, gentle vertex leaf-tip breeze flutter & warm Subsurface Rim Wrap!
   * - Conifer species (snowPine/pine/cedar/cypress) feature curved trunk + 5-7 drooping radial bough tiers
   *   + dense rotated needle-fan clusters (snow-frosted upper highlights on snowPine) — zero stacked cones!
   */
  function createStylizedTree(tracker, {
    style = 'mapleRed',
    scale = 1.0,
    seed = 1,
  } = {}) {
    const g = new THREE.Group();
    const sc = Math.max(0.2, Number(scale) || 1.0);
    const swMode = resolveIsSoftware();
    const rng = makeHelperRng(Math.floor((Number(seed) || 1) * 937) + style.length * 131);

    const speciesMap = {
      mapleRed:  { trunk: 0x5c3e2e, top: 0xffc688, mid: 0xe64833, low: 0x691b24, rim: 0xffd28a, fallback: 'mapleRed', conifer: false },
      mapleBlue: { trunk: 0x4b4662, top: 0xd4ecff, mid: 0x5a8ce6, low: 0x22306b, rim: 0xa5ddff, fallback: 'mapleBlue', conifer: false },
      cherry:    { trunk: 0x5c3739, top: 0xfff4f9, mid: 0xf7a8ca, low: 0x99426d, rim: 0xffdbed, fallback: 'cherry', conifer: false },
      sakura:    { trunk: 0x5c3739, top: 0xfff4f9, mid: 0xf7a8ca, low: 0x99426d, rim: 0xffdbed, fallback: 'cherry', conifer: false },
      birch:     { trunk: 0xf2f6fa, top: 0xf8fca8, mid: 0x8cc74e, low: 0x2f5927, rim: 0xf5ffad, fallback: 'birch', conifer: false, birch: true },
      oak:       { trunk: 0x5a412e, top: 0xc2ed86, mid: 0x4c964d, low: 0x1c452b, rim: 0xdbf799, fallback: 'oak', conifer: false },
      willow:    { trunk: 0x574434, top: 0xd6f4a0, mid: 0x6bb05b, low: 0x245234, rim: 0xe2faab, fallback: 'oak', conifer: false, weeping: true },
      frost:     { trunk: 0x6b7c93, top: 0xf4fbff, mid: 0x7acdf7, low: 0x234c7e, rim: 0xc9f0ff, fallback: 'mapleBlue', conifer: false },
      autumn:    { trunk: 0x583c29, top: 0xffe885, mid: 0xeb8e28, low: 0x75351a, rim: 0xffda78, fallback: 'mapleRed', conifer: false },
      snowPine:  { trunk: 0x4f382b, top: 0xf2f8ff, mid: 0x45737a, low: 0x163138, rim: 0xdcf0ff, fallback: 'snowPine', conifer: true, snowTop: true },
      pine:      { trunk: 0x543a2a, top: 0x7ab568, mid: 0x356b42, low: 0x153023, rim: 0xb2e096, fallback: 'snowPine', conifer: true, snowTop: false },
      cedar:     { trunk: 0x593d30, top: 0x90c4b2, mid: 0x367565, low: 0x173834, rim: 0xbcead8, fallback: 'snowPine', conifer: true, cedar: true, snowTop: false },
      cypress:   { trunk: 0x523c2e, top: 0x78b06a, mid: 0x306340, low: 0x143022, rim: 0xa6db92, fallback: 'snowPine', conifer: true, cypress: true, snowTop: false },
    };
    const cfg = speciesMap[style] || speciesMap.mapleRed;

    // 1. Bark PBR Material (worldTex.bark?.() -> texLib?.darkBark -> birch procedural -> walnut normal/roughness)
    const barkPbr = resolveBarkPbr(style);
    const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: cfg.birch ? 0xffffff : cfg.trunk,
      map: barkPbr.map,
      normalMap: barkPbr.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: barkPbr.roughnessMap,
      roughness: cfg.birch ? 0.82 : 0.90,
      metalness: 0.02,
    }));

    const barkGeos = [];
    const cloudCenters = []; // { cx, cy, cz, rx, ry, rz } for broadleaf cloud puffs

    // Natural trunk lean driven by seed
    const leanX = (rng() - 0.5) * 0.42 * sc;
    const leanZ = (rng() - 0.5) * 0.36 * sc;

    if (cfg.conifer) {
      // === CONIFER SKELETON: Gently curved tapered trunk + 4 buttress roots + 5-7 radial drooping tiers ===
      const trunkH = (cfg.cypress ? 6.4 : 6.0) * sc;
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.14 * sc, 0),
        new THREE.Vector3(leanX * 0.25, trunkH * 0.28, leanZ * 0.25),
        new THREE.Vector3(leanX * 0.65, trunkH * 0.64, leanZ * 0.58),
        new THREE.Vector3(leanX * 0.48, trunkH, leanZ * 0.45),
      ]);
      barkGeos.push(buildTaperedSplineBranch(trunkCurve, 0.25 * sc, 0.028 * sc, 12, 8, 0.52, {
        seedPhase: seed * 1.3,
        barkRidge: 0.06,
      }));

      // 4 natural buttress roots digging into the earth
      const rootCount = 4;
      for (let r = 0; r < rootCount; r++) {
        const ra = (r / rootCount) * Math.PI * 2 + rng() * 0.55;
        const rLen = (0.58 + rng() * 0.26) * sc;
        const rc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ra) * 0.06 * sc, 0.36 * sc, Math.sin(ra) * 0.06 * sc),
          new THREE.Vector3(Math.cos(ra) * rLen * 0.52, 0.14 * sc, Math.sin(ra) * rLen * 0.52),
          new THREE.Vector3(Math.cos(ra) * rLen, -0.16 * sc, Math.sin(ra) * rLen),
        ]);
        barkGeos.push(buildTaperedSplineBranch(rc, 0.11 * sc, 0.025 * sc, 5, 5, 0, { barkRidge: 0.04, seedPhase: r * 2.1 }));
      }

      // 5-7 radial tiers of gracefully drooping curved boughs
      const tierCount = cfg.cypress ? 7 : 6;
      for (let tier = 0; tier < tierCount; tier++) {
        const tf = tier / (tierCount - 1); // 0 = lowest tier, 1 = upper tier
        const trunkT = 0.22 + tf * 0.68;
        const origin = trunkCurve.getPoint(trunkT);
        const maxReach = cfg.cypress
          ? (0.92 - tf * 0.56) * sc
          : cfg.cedar
            ? (2.25 - tf * 1.48) * sc
            : (2.05 - tf * 1.42) * sc;
        const boughsInTier = cfg.cypress ? 4 : (tier < 3 ? 5 : 4);
        const tierPhase = tier * 1.18 + seed * 0.73;

        for (let b = 0; b < boughsInTier; b++) {
          const ba = tierPhase + (b / boughsInTier) * Math.PI * 2 + (rng() - 0.5) * 0.32;
          const reach = maxReach * (0.85 + rng() * 0.28);
          const droop = cfg.cypress ? (-0.28 * reach) : (0.34 - tf * 0.16) * reach;
          const upCurl = cfg.cypress ? 0.38 * sc : 0.16 * sc;
          const ca = Math.cos(ba), sa = Math.sin(ba);

          const p0 = origin.clone();
          const p1 = new THREE.Vector3(p0.x + ca * reach * 0.52, p0.y - droop * 0.72, p0.z + sa * reach * 0.52);
          const p2 = new THREE.Vector3(p0.x + ca * reach, p0.y - droop + upCurl, p0.z + sa * reach);
          const bc = new THREE.CatmullRomCurve3([p0, p1, p2]);
          const bR = Math.max(0.022, (0.078 - tf * 0.042) * sc);
          barkGeos.push(buildTaperedSplineBranch(bc, bR, bR * 0.28, 6, 5, 0, { barkRidge: 0.03, seedPhase: b + tier }));

          // Register drooping bough foliage anchor points (mid-bough & tip)
          cloudCenters.push({
            cx: p1.x, cy: p1.y + 0.12 * sc, cz: p1.z,
            rx: reach * 0.52, ry: 0.34 * sc, rz: reach * 0.52,
            tierFrac: tf, boughAngle: ba,
          });
          cloudCenters.push({
            cx: p2.x, cy: p2.y + 0.14 * sc, cz: p2.z,
            rx: reach * 0.44, ry: 0.30 * sc, rz: reach * 0.44,
            tierFrac: tf, boughAngle: ba,
          });
        }
      }
      // Crown apex leader tuft
      const apexPt = trunkCurve.getPoint(0.98);
      cloudCenters.push({
        cx: apexPt.x, cy: apexPt.y + 0.32 * sc, cz: apexPt.z,
        rx: (cfg.cypress ? 0.42 : 0.62) * sc, ry: 0.72 * sc, rz: (cfg.cypress ? 0.42 : 0.62) * sc,
        tierFrac: 1.0, boughAngle: 0,
      });
    } else {
      // === BROADLEAF SKELETON: Organic curved trunk + 4-5 buttress roots + 4-6 primary boughs + 8-12 secondary twigs ===
      const trunkTopY = (2.75 + rng() * 0.45) * sc;
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.14 * sc, 0),
        new THREE.Vector3(leanX * 0.35, trunkTopY * 0.36, leanZ * 0.25),
        new THREE.Vector3(leanX * 0.92, trunkTopY * 0.72, leanZ * 0.85),
        new THREE.Vector3(leanX * 0.72, trunkTopY, leanZ * 0.68),
      ]);
      barkGeos.push(buildTaperedSplineBranch(trunkCurve, 0.28 * sc, 0.145 * sc, 12, 8, 0.68, {
        seedPhase: seed * 1.7,
        barkRidge: cfg.birch ? 0.03 : 0.065,
      }));

      // 4-5 protruding Buttress Roots gripping into the terrain
      const rootCount = 4 + (Math.abs(Math.floor(seed)) % 2);
      for (let r = 0; r < rootCount; r++) {
        const ra = (r / rootCount) * Math.PI * 2 + (rng() - 0.5) * 0.48 + seed * 0.4;
        const rLen = (0.64 + rng() * 0.34) * sc;
        const rc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ra) * 0.08 * sc, (0.38 + rng() * 0.16) * sc, Math.sin(ra) * 0.08 * sc),
          new THREE.Vector3(Math.cos(ra) * rLen * 0.48, 0.18 * sc, Math.sin(ra) * rLen * 0.48),
          new THREE.Vector3(Math.cos(ra) * rLen, -0.18 * sc, Math.sin(ra) * rLen),
        ]);
        barkGeos.push(buildTaperedSplineBranch(rc, 0.125 * sc, 0.026 * sc, 6, 5, 0, {
          barkRidge: 0.04,
          seedPhase: r * 2.3 + seed,
        }));
      }

      // 5 asymmetric curved primary boughs (4-6 range) + 10 secondary forked branches (8-12 range)
      const primaryCount = 4 + (Math.abs(Math.floor(seed * 3)) % 3); // 4, 5, or 6
      const boughTips = [];
      for (let b = 0; b < primaryCount; b++) {
        const ba = (b / primaryCount) * Math.PI * 2 + (rng() - 0.5) * 0.52 + seed * 0.91;
        const attachT = 0.64 + (b / Math.max(1, primaryCount - 1)) * 0.34;
        const p0 = trunkCurve.getPoint(Math.min(0.98, attachT));
        const reach = (1.55 + rng() * 0.72) * sc;
        const riseH = cfg.weeping ? (1.15 + rng() * 0.55) * sc : (1.45 + rng() * 0.85) * sc;
        const ca = Math.cos(ba), sa = Math.sin(ba);
        const bend = (rng() - 0.5) * 0.45 * sc;

        const p1 = new THREE.Vector3(
          p0.x + ca * reach * 0.46 - sa * bend,
          p0.y + riseH * (cfg.weeping ? 0.78 : 0.55),
          p0.z + sa * reach * 0.46 + ca * bend
        );
        const p2 = new THREE.Vector3(
          p0.x + ca * reach,
          p0.y + riseH * (cfg.weeping ? 0.58 : 1.0),
          p0.z + sa * reach
        );
        const pCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
        const rBase = (0.112 - (b % 3) * 0.012) * sc;
        barkGeos.push(buildTaperedSplineBranch(pCurve, rBase, 0.036 * sc, 9, 6, 0, {
          barkRidge: 0.04,
          seedPhase: b * 1.9 + seed,
        }));
        boughTips.push({ pos: p2, angle: ba, reach });

        // 2 secondary forked branches & fine twigs per primary bough (8-12 total!)
        for (let f = 0; f < 2; f++) {
          const ft = 0.44 + f * 0.32 + rng() * 0.1;
          const fp0 = pCurve.getPoint(Math.min(0.92, ft));
          const forkSide = f === 0 ? 1 : -1;
          const fa = ba + forkSide * (0.48 + rng() * 0.46);
          const fLen = (0.82 + rng() * 0.54) * sc;
          const fRise = cfg.weeping ? (-0.25 + rng() * 0.35) * sc : (0.58 + rng() * 0.52) * sc;
          const fp1 = new THREE.Vector3(
            fp0.x + Math.cos(fa) * fLen * 0.55,
            fp0.y + fRise * 0.65,
            fp0.z + Math.sin(fa) * fLen * 0.55
          );
          const fp2 = new THREE.Vector3(
            fp0.x + Math.cos(fa) * fLen,
            fp0.y + fRise,
            fp0.z + Math.sin(fa) * fLen
          );
          const fCurve = new THREE.CatmullRomCurve3([fp0, fp1, fp2]);
          barkGeos.push(buildTaperedSplineBranch(fCurve, rBase * 0.52, 0.016 * sc, 6, 5, 0, {
            barkRidge: 0.02,
            seedPhase: b * 3.1 + f,
          }));
          if (f === 1) {
            cloudCenters.push({
              cx: fp2.x, cy: fp2.y + (cfg.weeping ? -0.35 : 0.25) * sc, cz: fp2.z,
              rx: (1.05 + rng() * 0.35) * sc,
              ry: (cfg.weeping ? 1.15 : 0.84 + rng() * 0.28) * sc,
              rz: (1.05 + rng() * 0.35) * sc,
            });
          }
        }
      }

      // Build 7-10 staggered sub-canopy cloud puffs anchored on primary tips + upper summit crown
      for (let i = 0; i < boughTips.length; i++) {
        const bt = boughTips[i];
        cloudCenters.push({
          cx: bt.pos.x,
          cy: bt.pos.y + (cfg.weeping ? -0.15 : 0.32) * sc,
          cz: bt.pos.z,
          rx: (1.28 + rng() * 0.42) * sc,
          ry: (cfg.weeping ? 1.35 : 0.96 + rng() * 0.32) * sc,
          rz: (1.28 + rng() * 0.42) * sc,
        });
      }
      // Grand asymmetrical upper summit puff(s)
      const topAnchor = trunkCurve.getPoint(0.98);
      cloudCenters.push({
        cx: topAnchor.x + (rng() - 0.5) * 0.45 * sc,
        cy: topAnchor.y + (cfg.weeping ? 1.75 : 2.55) * sc,
        cz: topAnchor.z + (rng() - 0.5) * 0.45 * sc,
        rx: 1.65 * sc,
        ry: 1.25 * sc,
        rz: 1.58 * sc,
      });
      cloudCenters.push({
        cx: topAnchor.x + (rng() - 0.5) * 0.95 * sc,
        cy: topAnchor.y + (cfg.weeping ? 1.35 : 2.05) * sc,
        cz: topAnchor.z + (rng() - 0.5) * 0.95 * sc,
        rx: 1.42 * sc,
        ry: 1.05 * sc,
        rz: 1.42 * sc,
      });
    }

    const barkMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(barkGeos)), trunkMat);
    barkMesh.castShadow = true;
    barkMesh.receiveShadow = true;
    g.add(barkMesh);

    // 2. Single-InstancedMesh Spherical-Normal-Transferred Ghibli Leaf Canopy
    const canopy = new THREE.Group();
    g.add(canopy);

    const leafTex = (typeof worldTex?.serratedLeafCluster === 'function' ? worldTex.serratedLeafCluster(style) : null)
      || getSerratedLeafCardTex(style)
      || (typeof worldTex?.foliageCluster === 'function' ? worldTex.foliageCluster(cfg.fallback) : null);

    // Slightly cupped 2x2 leaf quad so cards catch airy volume without flat-billboard stiffness
    const cardGeo = tracker.geo(new THREE.PlaneGeometry(1, 1, 2, 2));
    const cPos = cardGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const x = cPos.getX(i), y = cPos.getY(i);
      const r2 = x * x + y * y;
      cPos.setZ(i, (0.22 - r2) * 0.16);
    }
    cardGeo.computeVertexNormals();

    const treeUniforms = {
      uTime: { value: 0 },
      uWind: { value: 0.32 },
      uDusk: { value: 0.0 },
      uNight: { value: 0.0 },
      uRimColor: { value: new THREE.Color(cfg.rim) },
      uRimStrength: { value: cfg.conifer ? 0.32 : 0.48 },
    };

    const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: leafTex,
      color: 0xffffff,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: cfg.conifer ? 0.80 : 0.76,
      metalness: 0.02,
    }));
    leafMat.customProgramCacheKey = () => 'w3d_ghibli_tree_sphere_norm_v1_' + (cfg.conifer ? 'c' : 'b');
    leafMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = treeUniforms.uTime;
      shader.uniforms.uWind = treeUniforms.uWind;
      shader.uniforms.uDusk = treeUniforms.uDusk;
      shader.uniforms.uNight = treeUniforms.uNight;
      shader.uniforms.uRimColor = treeUniforms.uRimColor;
      shader.uniforms.uRimStrength = treeUniforms.uRimStrength;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          attribute vec3 aSphericalNormal;
          attribute vec3 aLeafMeta;
          uniform float uTime;
          uniform float uWind;
          varying vec3 vSphereNormalV;
          varying vec3 vLeafViewPos;
          varying float vLeafH;
          varying vec2 vLeafUv;
          `
        )
        .replace(
          '#include <defaultnormal_vertex>',
          /* glsl */ `
          #include <defaultnormal_vertex>
          vec3 ghibliObjN = normalize(aSphericalNormal + vec3(position.x * 0.20, position.y * 0.20, 0.0));
          vSphereNormalV = normalize(normalMatrix * ghibliObjN);
          transformedNormal = vSphereNormalV;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          vLeafUv = uv;
          vLeafH = aLeafMeta.z;
          float tipW = smoothstep(0.08, 0.96, uv.y);
          float wStr = clamp(uWind, 0.0, 2.2);
          float flAmp = aLeafMeta.y * (0.042 + wStr * 0.088);
          float ph = aLeafMeta.x;
          float w1 = sin(uTime * (1.75 + wStr * 1.15) + ph + position.x * 2.4);
          float w2 = cos(uTime * (2.85 + wStr * 1.45) + ph * 1.63 - position.y * 2.0);
          transformed.x += (w1 * 0.72 + w2 * 0.28) * flAmp * (0.35 + 0.65 * tipW);
          transformed.z += (w2 * 0.65 - w1 * 0.35) * flAmp * (0.35 + 0.65 * tipW);
          transformed.y += sin(uTime * 1.35 + ph) * flAmp * 0.22 * tipW;
          `
        )
        .replace(
          '#include <project_vertex>',
          /* glsl */ `
          #include <project_vertex>
          vLeafViewPos = -mvPosition.xyz;
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform vec3 uRimColor;
          uniform float uRimStrength;
          uniform float uDusk;
          uniform float uNight;
          varying vec3 vSphereNormalV;
          varying vec3 vLeafViewPos;
          varying float vLeafH;
          varying vec2 vLeafUv;
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          #include <normal_fragment_maps>
          // Spherical normal transfer across front & back faces (zero dark card-crossing seams!)
          normal = normalize(vSphereNormalV);
          nonPerturbedNormal = normal;
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          #include <emissivemap_fragment>
          // Warm backlit translucent Subsurface Rim Wrap around sunlit Ghibli crown silhouette
          vec3 sN = normalize(vSphereNormalV);
          vec3 sV = normalize(vLeafViewPos);
          float ndotv = clamp(abs(dot(sN, sV)), 0.0, 1.0);
          float rim = pow(1.0 - ndotv, 2.35);
          float crownSun = smoothstep(0.18, 0.94, vLeafH);
          float tipMask = smoothstep(0.16, 0.95, vLeafUv.y);
          vec3 rimTint = mix(uRimColor, vec3(1.0, 0.80, 0.48), clamp(uDusk, 0.0, 1.0) * 0.62);
          rimTint = mix(rimTint, vec3(0.56, 0.78, 1.0), clamp(uNight, 0.0, 1.0) * 0.74);
          float sssAmt = (rim * (0.28 + 0.56 * crownSun) + 0.065 * crownSun * tipMask) * uRimStrength;
          totalEmissiveRadiance += diffuseColor.rgb * rimTint * sssAmt;
          `
        );
    };

    // Compute overall canopy center & vertical bounds for smooth spherical normal transfer & 3-tone ramp
    let avgX = 0, avgY = 0, avgZ = 0;
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < cloudCenters.length; i++) {
      const c = cloudCenters[i];
      avgX += c.cx; avgY += c.cy; avgZ += c.cz;
      minY = Math.min(minY, c.cy - c.ry);
      maxY = Math.max(maxY, c.cy + c.ry);
    }
    const nClouds = Math.max(1, cloudCenters.length);
    avgX /= nClouds; avgY /= nClouds; avgZ /= nClouds;
    const spanY = Math.max(0.5, maxY - minY);

    const cardCount = swMode
      ? (cfg.conifer ? 84 : 92)
      : (cfg.conifer ? 136 : (126 + Math.floor(rng() * 28))); // 126..153 cards on hardware GPU!

    const leafInst = new THREE.InstancedMesh(cardGeo, leafMat, cardCount);
    leafInst.castShadow = true;
    leafInst.receiveShadow = true;

    const sphNormArr = new Float32Array(cardCount * 3);
    const leafMetaArr = new Float32Array(cardCount * 3);
    const dummy = new THREE.Object3D();
    const colTop = new THREE.Color(cfg.top);
    const colMid = new THREE.Color(cfg.mid);
    const colLow = new THREE.Color(cfg.low);
    const snowCol = new THREE.Color(0xf4f9ff);
    const tmpCol = new THREE.Color();
    const sunDir = new THREE.Vector3(0.32, 0.84, 0.44).normalize();
    const sn = new THREE.Vector3();

    const coreCount = cfg.conifer ? Math.floor(cardCount * 0.16) : Math.floor(cardCount * 0.22);
    const goldenAngle = 2.399963229728653;

    for (let i = 0; i < cardCount; i++) {
      const isCore = i < coreCount;
      const cl = cloudCenters[i % nClouds];

      let px, py, pz, cardW, cardH;
      if (cfg.conifer) {
        const localAng = (cl.boughAngle || 0) + (rng() - 0.5) * 2.2;
        const radFrac = isCore ? (0.15 + rng() * 0.35) : (0.35 + Math.pow(rng(), 0.72) * 0.72);
        px = cl.cx + Math.cos(localAng) * cl.rx * radFrac;
        pz = cl.cz + Math.sin(localAng) * cl.rz * radFrac;
        py = cl.cy + (rng() - 0.45) * cl.ry * (isCore ? 0.75 : 1.15);

        const tierSc = 1.08 - (cl.tierFrac || 0) * 0.34;
        cardW = (cfg.cypress ? 0.95 : 1.38) * tierSc * (0.82 + rng() * 0.38) * sc;
        cardH = (cfg.cypress ? 1.18 : 1.05) * tierSc * (0.82 + rng() * 0.36) * sc;

        // Radiating bough-tilted needle fan orientation
        const yaw = localAng + (rng() - 0.5) * 0.85;
        const pitch = cfg.cypress ? ((rng() - 0.5) * 0.42) : (0.26 + (rng() - 0.5) * 0.48);
        dummy.position.set(px, py, pz);
        dummy.rotation.set(pitch, yaw, (rng() - 0.5) * 0.55);
      } else {
        // Fibonacci-jittered cloud shell sampling (or inner shadow core!)
        const frac = (i + 0.5) / cardCount;
        const phi = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * frac)));
        const theta = i * goldenAngle + rng() * 0.55;
        const rShell = isCore ? (0.12 + rng() * 0.36) : (0.54 + Math.pow(rng(), 0.65) * 0.52);

        const ux = Math.sin(phi) * Math.cos(theta);
        const uy = Math.cos(phi);
        const uz = Math.sin(phi) * Math.sin(theta);

        px = cl.cx + ux * cl.rx * rShell;
        py = cl.cy + uy * cl.ry * rShell;
        pz = cl.cz + uz * cl.rz * rShell;

        const baseSize = isCore ? (1.35 + rng() * 0.42) : (1.02 + rng() * 0.54);
        cardW = baseSize * sc;
        cardH = baseSize * (cfg.weeping ? 1.48 : (0.88 + rng() * 0.24)) * sc;

        dummy.position.set(px, py, pz);
        // Varied painterly orientation facing outward & upward so canopy looks plush from every angle
        const outYaw = Math.atan2(px - avgX, pz - avgZ) + (rng() - 0.5) * 1.45;
        const pitch = cfg.weeping ? ((rng() - 0.5) * 0.22) : ((rng() - 0.5) * 0.78);
        dummy.rotation.set(pitch, outYaw, (rng() - 0.5) * 0.75);
      }

      dummy.scale.set(cardW, cardH, 1);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);

      // Compute transferred outward spherical normal (blending sub-cloud dome + overall canopy dome)
      const dxC = px - cl.cx, dyC = py - cl.cy, dzC = pz - cl.cz;
      const dxT = px - avgX, dyT = py - avgY, dzT = pz - avgZ;
      sn.set(dxC * 0.65 + dxT * 0.35, dyC * 0.65 + dyT * 0.35 + 0.28 * sc, dzC * 0.65 + dzT * 0.35);
      if (sn.lengthSq() < 1e-8) sn.set(0, 1, 0);
      else sn.normalize();
      sphNormArr[i * 3] = sn.x;
      sphNormArr[i * 3 + 1] = sn.y;
      sphNormArr[i * 3 + 2] = sn.z;

      const hFrac = Math.max(0, Math.min(1, (py - minY) / spanY));
      const sunDot = Math.max(0, Math.min(1, sn.dot(sunDir) * 0.5 + 0.5));
      const shadeT = Math.max(0, Math.min(1, hFrac * 0.58 + sunDot * 0.42));

      // 3-Tone Ghibli color gradient via setColorAt (warm sunlit top -> saturated mid -> cool shaded belly)
      if (isCore) {
        tmpCol.copy(colLow).multiplyScalar(0.68 + rng() * 0.14);
      } else if (cfg.snowTop) {
        // Snow-frosted pine: crisp alpine snow highlight on upward/top facets, deep pine-teal shadows beneath
        if (shadeT > 0.62 && sn.y > 0.18) {
          const snowAmt = Math.min(1, (shadeT - 0.56) * 2.1 + (sn.y - 0.15) * 0.45);
          tmpCol.copy(colMid).lerp(snowCol, Math.max(0, Math.min(0.95, snowAmt)));
        } else if (shadeT < 0.42) {
          tmpCol.copy(colLow).lerp(colMid, shadeT / 0.42);
        } else {
          tmpCol.copy(colMid).lerp(colTop, (shadeT - 0.42) / 0.58 * 0.55);
        }
      } else if (shadeT < 0.46) {
        tmpCol.copy(colLow).lerp(colMid, shadeT / 0.46);
      } else {
        tmpCol.copy(colMid).lerp(colTop, (shadeT - 0.46) / 0.54);
      }
      // Subtle painterly brushstroke hue/lightness modulation
      tmpCol.offsetHSL((rng() - 0.5) * 0.022, (rng() - 0.5) * 0.06, (rng() - 0.5) * 0.05);
      leafInst.setColorAt(i, tmpCol);

      leafMetaArr[i * 3] = rng() * Math.PI * 2;
      leafMetaArr[i * 3 + 1] = isCore ? 0.35 : (0.72 + rng() * 0.58) * Math.min(1.5, sc);
      leafMetaArr[i * 3 + 2] = isCore ? hFrac * 0.35 : shadeT;
    }

    cardGeo.setAttribute('aSphericalNormal', new THREE.InstancedBufferAttribute(sphNormArr, 3));
    cardGeo.setAttribute('aLeafMeta', new THREE.InstancedBufferAttribute(leafMetaArr, 3));
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    canopy.add(leafInst);

    return {
      group: g,
      update(elapsed, env) {
        const e = env || {};
        const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.32;
        const wWeights = resolveTimeWeights(e);
        treeUniforms.uTime.value = typeof elapsed === 'number' ? elapsed : 0;
        treeUniforms.uWind.value = wind;
        treeUniforms.uDusk.value = wWeights.dusk;
        treeUniforms.uNight.value = wWeights.night;

        const sway = 0.010 + wind * 0.028;
        canopy.rotation.z = Math.sin((elapsed || 0) * (1.25 + wind * 1.8) + seed * 1.9) * sway;
        canopy.rotation.x = Math.cos((elapsed || 0) * 0.95 + seed) * sway * 0.42;
      },
    };
  }


  /**
   * Cinema High-Density Gerstner-Wind Luminous Wildflower & Grass Sea
   * Single-DrawCall InstancedMesh (up to 3,200 lush clusters on hardware GPU, lightweight cap on software),
   * natural organic botanical drift clustering, tri-color glowing wildflower stamens (gold / ice-blue / snow-white),
   * and multi-frequency Gerstner wind-wave undulation + twilight/moonlight stamen micro-glow via onBeforeCompile.
   */
  function createWildflowerMeadow(tracker, {
    minX = -18, maxX = 18, minZ = -6, maxZ = 4,
    count = 420,
    grassColor = 0x3f7d3a,
    flowerColors = [0xfef08a, 0x93c5fd, 0xffffff, 0xc4b5fd],
    excludePath = null,
    isSoftware = undefined,
    glowStrength = 1.0,
    seed = 48271,
  } = {}) {
    const g = new THREE.Group();
    const swMode = resolveIsSoftware(isSoftware);
    const grassHex = '#' + new THREE.Color(grassColor).getHexString();
    const safeFlowerPalette = Array.isArray(flowerColors) && flowerColors.length
      ? flowerColors
      : [0xfef08a, 0x93c5fd, 0xffffff];
    const texPair = getWildflowerMeadowTexPair(grassHex, safeFlowerPalette);
    const tuftTex = texPair.albedo || (typeof worldTex.wildflowerTuft === 'function'
      ? worldTex.wildflowerTuft('#' + new THREE.Color(safeFlowerPalette[0] || 0xfef08a).getHexString(), grassHex)
      : null);
    const glowMaskTex = texPair.glowMask || null;

    // 2-segment vertically subdivided star-crossed tuft cards (3 planes hardware / 2 planes software)
    // Roots anchored at y=0, sky-splayed normals eliminate harsh X-card lighting seams!
    const bladeH = 0.64;
    const planeAngles = swMode ? [0, Math.PI * 0.48] : [0, Math.PI / 3, (Math.PI * 2) / 3];
    const subPlanes = planeAngles.map((ang, idx) => {
      const q = new THREE.PlaneGeometry(0.76, bladeH, 1, 2);
      q.translate(0, bladeH * 0.5, 0);
      if (idx > 0) q.rotateX((idx % 2 === 0 ? 1 : -1) * 0.08);
      q.rotateY(ang);
      return q;
    });

    const singlePosLen = subPlanes[0].attributes.position.array.length;
    const singleUvLen = subPlanes[0].attributes.uv.array.length;
    const singleIdxLen = subPlanes[0].index.array.length;
    const singleVertCount = subPlanes[0].attributes.position.count;
    const planeCount = subPlanes.length;

    const mergedPos = new Float32Array(singlePosLen * planeCount);
    const mergedNorm = new Float32Array(singlePosLen * planeCount);
    const mergedUv = new Float32Array(singleUvLen * planeCount);
    const mergedIdx = new Uint16Array(singleIdxLen * planeCount);

    for (let p = 0; p < planeCount; p++) {
      const sp = subPlanes[p];
      const posArr = sp.attributes.position.array;
      const uvArr = sp.attributes.uv.array;
      const idxArr = sp.index.array;
      mergedPos.set(posArr, p * singlePosLen);
      mergedUv.set(uvArr, p * singleUvLen);
      // Upward painterly dome normals so crossed planes receive soft cohesive sunlight & moonlight
      for (let v = 0; v < singleVertCount; v++) {
        const vi = p * singlePosLen + v * 3;
        const vx = posArr[v * 3];
        const vy = posArr[v * 3 + 1];
        const vz = posArr[v * 3 + 2];
        const nx = vx * 0.32;
        const ny = 0.92 + (vy / bladeH) * 0.25;
        const nz = vz * 0.32;
        const inv = 1.0 / Math.hypot(nx, ny, nz);
        mergedNorm[vi] = nx * inv;
        mergedNorm[vi + 1] = ny * inv;
        mergedNorm[vi + 2] = nz * inv;
      }
      const vOff = p * singleVertCount;
      for (let i = 0; i < singleIdxLen; i++) {
        mergedIdx[p * singleIdxLen + i] = idxArr[i] + vOff;
      }
      sp.dispose();
    }

    const tuftGeo = tracker.geo(new THREE.BufferGeometry());
    tuftGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    tuftGeo.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
    tuftGeo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
    tuftGeo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));

    const meadowUniforms = {
      uTime: { value: 0 },
      uWind: { value: 0.32 },
      uDusk: { value: 0.0 },
      uNight: { value: 0.0 },
      uSun: { value: 1.0 },
      uGlowStrength: { value: Math.max(0, Number(glowStrength) || 1.0) },
      uFlowerGlowMap: { value: glowMaskTex },
    };

    const tuftMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tuftTex,
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.30,
      side: THREE.DoubleSide,
      roughness: 0.84,
      metalness: 0.0,
    }));
    if (glowMaskTex) {
      tuftMat.defines = Object.assign({}, tuftMat.defines, { HAS_FLOWER_GLOW_MAP: 1 });
    }
    tuftMat.customProgramCacheKey = () => 'w3d_wildflower_meadow_cinema_v2_' + (glowMaskTex ? 'g1' : 'g0');
    tuftMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = meadowUniforms.uTime;
      shader.uniforms.uWind = meadowUniforms.uWind;
      shader.uniforms.uDusk = meadowUniforms.uDusk;
      shader.uniforms.uNight = meadowUniforms.uNight;
      shader.uniforms.uSun = meadowUniforms.uSun;
      shader.uniforms.uGlowStrength = meadowUniforms.uGlowStrength;
      if (glowMaskTex) shader.uniforms.uFlowerGlowMap = meadowUniforms.uFlowerGlowMap;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          attribute vec2 aFlowerMeta;
          uniform float uTime;
          uniform float uWind;
          varying vec2 vMeadowUv;
          varying float vBladeH;
          varying vec2 vFlowerMeta;
          varying vec2 vWorldXZ;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          vMeadowUv = uv;
          vFlowerMeta = aFlowerMeta;
          float bladeH = clamp(position.y / 0.64, 0.0, 1.0);
          vBladeH = bladeH;

          vec3 instOrigin = vec3(0.0);
          #ifdef USE_INSTANCING
            instOrigin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          #else
            instOrigin = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          #endif
          vWorldXZ = instOrigin.xz;

          // Multi-frequency Gerstner traveling wind waves across cliffside & forest meadow
          float wStr = clamp(uWind, 0.0, 2.2);
          float windAmp = 0.065 + wStr * 0.155;
          float bend = bladeH * bladeH; // Roots locked at y=0, supple arc toward flower tips

          vec2 d1 = vec2(0.9205, 0.3907);
          float p1 = dot(instOrigin.xz, d1) * 0.34 - uTime * (1.55 + wStr * 1.15);
          float g1x = cos(p1) * d1.x * 0.56;
          float g1z = cos(p1) * d1.y * 0.56;
          float g1y = sin(p1) * 0.14;

          vec2 d2 = vec2(0.5525, -0.8335);
          float p2 = dot(instOrigin.xz, d2) * 0.68 - uTime * (2.35 + wStr * 1.45) + aFlowerMeta.x * 0.35;
          float g2x = cos(p2) * d2.x * 0.28;
          float g2z = cos(p2) * d2.y * 0.28;
          float g2y = sin(p2) * 0.09;

          float p3 = dot(instOrigin.xz, vec2(-0.71, 0.70)) * 1.48 - uTime * (3.85 + wStr * 1.75) + aFlowerMeta.x;
          float g3x = sin(p3) * 0.16;
          float g3z = cos(p3 * 1.13) * 0.14;

          vec2 worldDisp = vec2(g1x + g2x + g3x + 0.20 * wStr, g1z + g2z + g3z) * windAmp * bend;
          #ifdef USE_INSTANCING
            vec3 colX = vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]);
            vec3 colZ = vec3(instanceMatrix[2][0], instanceMatrix[2][1], instanceMatrix[2][2]);
            float sxInv = 1.0 / max(0.01, dot(colX, colX));
            float szInv = 1.0 / max(0.01, dot(colZ, colZ));
            transformed.x += (colX.x * worldDisp.x + colX.z * worldDisp.y) * sxInv;
            transformed.z += (colZ.x * worldDisp.x + colZ.z * worldDisp.y) * szInv;
          #else
            transformed.x += worldDisp.x;
            transformed.z += worldDisp.y;
          #endif
          transformed.y += ((g1y + g2y) * windAmp * 0.34 - dot(worldDisp, worldDisp) * 0.42) * bend;
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uTime;
          uniform float uDusk;
          uniform float uNight;
          uniform float uSun;
          uniform float uGlowStrength;
          #ifdef HAS_FLOWER_GLOW_MAP
            uniform sampler2D uFlowerGlowMap;
          #endif
          varying vec2 vMeadowUv;
          varying float vBladeH;
          varying vec2 vFlowerMeta;
          varying vec2 vWorldXZ;
          `
        )
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
          #include <color_fragment>
          // Grounded root AO + rolling sunlit wave crest shimmer across grass canopy
          float rootAO = mix(0.62, 1.07, smoothstep(0.0, 0.56, vBladeH));
          float waveSheen = 0.94 + 0.12 * sin(vWorldXZ.x * 0.34 + vWorldXZ.y * 0.15 - uTime * 1.65);
          diffuseColor.rgb *= rootAO * mix(1.0, waveSheen, vBladeH);
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          #include <emissivemap_fragment>
          // Delicate dreamy twilight & moonlight micro-glow strictly on wildflower blossoms & stamens
          float twilightMask = clamp(uDusk * 0.74 + uNight * 1.08, 0.0, 1.18);
          float dayPetalLift = 0.06 * clamp(uSun, 0.0, 1.0);
          float breathe = 0.76 + 0.24 * sin(uTime * 1.55 + vFlowerMeta.x * 2.3 + vWorldXZ.x * 0.28 - vWorldXZ.y * 0.22);
          #ifdef HAS_FLOWER_GLOW_MAP
            vec3 flowerGlowSample = texture2D(uFlowerGlowMap, vMeadowUv).rgb;
            vec3 duskTint = vec3(1.16, 0.95, 0.76);
            vec3 nightTint = vec3(0.92, 1.05, 1.26);
            vec3 moodTint = mix(vec3(1.0), duskTint, clamp(uDusk, 0.0, 1.0));
            moodTint = mix(moodTint, nightTint, clamp(uNight * (1.0 - uDusk * 0.45), 0.0, 1.0));
            float glowAmt = (dayPetalLift + twilightMask * 0.78) * breathe * vFlowerMeta.y * uGlowStrength;
            totalEmissiveRadiance += flowerGlowSample * moodTint * glowAmt;
          #else
            float tipGlow = smoothstep(0.54, 0.94, vBladeH) * twilightMask * 0.22 * breathe * vFlowerMeta.y * uGlowStrength;
            totalEmissiveRadiance += diffuseColor.rgb * tipGlow;
          #endif
          `
        );
    };

    // Hardware boosts density 1.6x up to 3,200 clusters (single DrawCall); software guards lightweight budget
    const reqCount = Math.max(1, Math.round(Number(count) || 420));
    const instCount = swMode
      ? Math.min(reqCount, 480)
      : Math.min(3200, Math.round(reqCount * 1.6));

    const mesh = new THREE.InstancedMesh(tuftGeo, tuftMat, instCount);
    mesh.receiveShadow = true;
    mesh.castShadow = false;

    const flowerMetaArr = new Float32Array(instCount * 2);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const tintTarget = new THREE.Color();
    const whiteCol = new THREE.Color(0xffffff);

    let s = Math.max(1, Math.floor(Number(seed) || 48271)) % 2147483647;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    // Build organic botanical flower-drift cluster anchors for natural alpine meadow distribution
    const spanX = Math.max(1, maxX - minX);
    const spanZ = Math.max(1, maxZ - minZ);
    const patchCount = Math.max(8, Math.min(28, Math.round(Math.sqrt(spanX * spanZ) * 1.05)));
    const patches = [];
    for (let p = 0; p < patchCount; p++) {
      patches.push({
        cx: minX + rnd() * spanX,
        cz: minZ + rnd() * spanZ,
        rx: 1.2 + rnd() * Math.min(4.8, spanX * 0.18),
        rz: 0.8 + rnd() * Math.min(2.8, spanZ * 0.26),
        colorHex: safeFlowerPalette[p % safeFlowerPalette.length],
        bloomBias: 0.65 + rnd() * 0.65,
        tallBias: 0.86 + rnd() * 0.34,
      });
    }

    let placed = 0;
    const maxAttempts = instCount * 6;
    for (let i = 0; i < maxAttempts && placed < instCount; i++) {
      let x, z, patch = null;
      if (rnd() < 0.68) {
        patch = patches[Math.floor(rnd() * patches.length)];
        // Soft natural cluster distribution (denser near drift heart, feathering outward)
        const ang = rnd() * Math.PI * 2;
        const rad = Math.pow(rnd(), 0.72);
        x = patch.cx + Math.cos(ang) * patch.rx * rad;
        z = patch.cz + Math.sin(ang) * patch.rz * rad;
        if (x < minX || x > maxX || z < minZ || z > maxZ) continue;
      } else {
        x = minX + rnd() * spanX;
        z = minZ + rnd() * spanZ;
      }
      if (excludePath && excludePath(x, z)) continue;

      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.06);
      const baseSc = (0.68 + rnd() * 0.66) * (patch ? patch.tallBias : 0.96);
      dummy.scale.set(baseSc * (0.9 + rnd() * 0.26), baseSc * (0.76 + rnd() * 0.48), baseSc * (0.9 + rnd() * 0.26));
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);

      // Gentle harmonious per-cluster modulation (keeps emerald blades natural while varying floral drift warmth)
      if (patch && rnd() > 0.38) {
        tintTarget.setHex(patch.colorHex);
        col.copy(whiteCol).lerp(tintTarget, 0.24 + rnd() * 0.14);
      } else if (rnd() > 0.52) {
        tintTarget.setHex(safeFlowerPalette[Math.floor(rnd() * safeFlowerPalette.length)]);
        col.copy(whiteCol).lerp(tintTarget, 0.20);
      } else {
        col.setHex(0xedf7e8).offsetHSL((rnd() - 0.5) * 0.025, 0, (rnd() - 0.5) * 0.09);
      }
      mesh.setColorAt(placed, col);

      flowerMetaArr[placed * 2] = rnd() * Math.PI * 2;
      flowerMetaArr[placed * 2 + 1] = patch
        ? Math.min(1.35, patch.bloomBias * (0.78 + rnd() * 0.48))
        : (0.42 + rnd() * 0.62);
      placed++;
    }

    tuftGeo.setAttribute('aFlowerMeta', new THREE.InstancedBufferAttribute(flowerMetaArr, 2));
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    g.add(mesh);

    function updateMeadow(elapsed = 0, env = null) {
      const w = resolveTimeWeights(env);
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.32;
      meadowUniforms.uTime.value = typeof elapsed === 'number' ? elapsed : 0;
      meadowUniforms.uWind.value = wind;
      meadowUniforms.uSun.value = w.sun;
      meadowUniforms.uDusk.value = w.dusk;
      meadowUniforms.uNight.value = w.night;
    }

    g.userData.isWildflowerMeadow = true;
    g.userData.update = updateMeadow;

    return {
      group: g,
      mesh,
      material: tuftMat,
      update: updateMeadow,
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
   * European Arched Stone Bridge or Laminated Timber Arch Bridge
   * - style === 'stone': smooth curved cobblestone deck (PBR normal/roughness), solid spandrel walls,
   *   vaulted arch soffit, stone abutment piers, 17 radial 3D stone voussoirs + protruding keystone on both faces,
   *   continuous curved stone balustrade with LatheGeometry classical urn balusters, beveled curved coping handrail
   *   & 4 corner newel pedestals crowned with sculpted stone spheres!
   * - style === 'wood' | 'timber': curved laminated timber arch stringers, continuous curved plank deck + curb beams,
   *   carved timber posts, continuous dual curved handrails, X-truss diagonal bracing & forged iron rivet plates!
   */
  function createArchedBridge(tracker, {
    length = 7.2,
    width = 2.8,
    archHeight = 1.05,
    style = 'stone', // 'stone' | 'wood' | 'timber'
  } = {}) {
    const g = new THREE.Group();
    const L = Math.max(2.4, Number(length) || 7.2);
    const W = Math.max(1.2, Number(width) || 2.8);
    const H = Math.max(0.2, Number(archHeight) || 1.05);
    const isStone = style === 'stone';
    const halfL = L * 0.5;
    const halfW = W * 0.5;

    const archY = (t) => Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * H;
    const archSlope = (t) => Math.cos(Math.max(0, Math.min(1, t)) * Math.PI) * H * Math.PI / L;

    // Helper: sweep a rectangular beam cleanly along the bridge arch curve at zOffset & yOffset
    function buildArchRibbonGeo(segs, yTopFn, yBotFn, zCenter, ribbonW, uvLenScale = 1.0) {
      const n = Math.max(8, segs);
      const halfRW = ribbonW * 0.5;
      const z0 = zCenter - halfRW;
      const z1 = zCenter + halfRW;
      const pos = [];
      const uv = [];
      const idx = [];

      const pushQuad = (a, b, c, d, u0, u1, v0, v1) => {
        const base = pos.length / 3;
        pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
        uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      };

      for (let i = 0; i < n; i++) {
        const t0 = i / n;
        const t1 = (i + 1) / n;
        const x0 = (t0 - 0.5) * L, x1 = (t1 - 0.5) * L;
        const yt0 = yTopFn(t0), yt1 = yTopFn(t1);
        const yb0 = yBotFn(t0), yb1 = yBotFn(t1);
        const u0 = t0 * L * uvLenScale * 0.35;
        const u1 = t1 * L * uvLenScale * 0.35;

        // Top face (+Y)
        pushQuad([x0, yt0, z1], [x1, yt1, z1], [x1, yt1, z0], [x0, yt0, z0], u0, u1, 0, ribbonW * 0.35);
        // Bottom soffit (-Y)
        pushQuad([x0, yb0, z0], [x1, yb1, z0], [x1, yb1, z1], [x0, yb0, z1], u0, u1, 0, ribbonW * 0.35);
        // Front side (+Z)
        pushQuad([x0, yb0, z1], [x1, yb1, z1], [x1, yt1, z1], [x0, yt0, z1], u0, u1, 0, Math.max(0.1, yt0 - yb0) * 0.45);
        // Back side (-Z)
        pushQuad([x1, yb1, z0], [x0, yb0, z0], [x0, yt0, z0], [x1, yt1, z0], u0, u1, 0, Math.max(0.1, yt0 - yb0) * 0.45);

        if (i === 0) {
          pushQuad([x0, yb0, z0], [x0, yb0, z1], [x0, yt0, z1], [x0, yt0, z0], 0, 1, 0, 1);
        }
        if (i === n - 1) {
          pushQuad([x1, yb1, z1], [x1, yb1, z0], [x1, yt1, z0], [x1, yt1, z1], 0, 1, 0, 1);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    }

    if (isStone) {
      const cobble = typeof worldTex?.wetCobble === 'function' ? worldTex.wetCobble() : null;
      const cobblePbr = resolveStonePbr('cobble');
      const ashlarPbr = resolveStonePbr('ashlar');

      const deckMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xdbe4f0,
        map: cobble?.map || null,
        normalMap: cobble?.normalMap || cobblePbr.normalMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: cobble?.roughnessMap || cobblePbr.roughnessMap,
        roughness: 0.72,
        metalness: 0.05,
      }));
      const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xcad6e6,
        normalMap: ashlarPbr.normalMap,
        normalScale: new THREE.Vector2(0.6, 0.6),
        bumpMap: ashlarPbr.bumpMap,
        bumpScale: 0.024,
        roughnessMap: ashlarPbr.roughnessMap,
        roughness: 0.66,
        metalness: 0.06,
      }));
      const trimMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xd8e2ee,
        normalMap: ashlarPbr.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: ashlarPbr.roughnessMap,
        roughness: 0.58,
        metalness: 0.06,
      }));

      // 1. Smooth continuous curved cobblestone deck (32 segs, zero jagged stair-step gaps!)
      const deckGeo = tracker.geo(buildArchRibbonGeo(
        32,
        (t) => archY(t) + 0.10,
        (t) => archY(t) - 0.16,
        0,
        W * 0.94,
        1.15
      ));
      const deckMesh = new THREE.Mesh(deckGeo, deckMat);
      deckMesh.receiveShadow = true;
      deckMesh.castShadow = true;
      g.add(deckMesh);

      // 2. Solid spandrel side walls, vaulted arch soffit & stone bank abutments (y down to -0.68)
      const masonryGeos = [];
      const vaultSpanFrac = 0.78;
      const vaultBotY = -0.68;
      const vaultTopY = Math.max(0.08, H - 0.28);

      const spandrelShape = new THREE.Shape();
      spandrelShape.moveTo(-halfL - 0.18, vaultBotY);
      spandrelShape.lineTo(-halfL - 0.18, 0.10);
      const spSegs = 28;
      for (let i = 0; i <= spSegs; i++) {
        const t = i / spSegs;
        spandrelShape.lineTo((t - 0.5) * L, archY(t) + 0.11);
      }
      spandrelShape.lineTo(halfL + 0.18, 0.10);
      spandrelShape.lineTo(halfL + 0.18, vaultBotY);
      spandrelShape.lineTo(halfL * vaultSpanFrac, vaultBotY);
      // Smooth segmental masonry vault opening beneath bridge
      const vSegs = 22;
      for (let i = 0; i <= vSegs; i++) {
        const u = i / vSegs;
        const vx = halfL * vaultSpanFrac * (1 - 2 * u);
        const vy = vaultBotY + Math.pow(Math.sin(u * Math.PI), 0.78) * (vaultTopY - vaultBotY);
        spandrelShape.lineTo(vx, vy);
      }
      spandrelShape.lineTo(-halfL * vaultSpanFrac, vaultBotY);
      spandrelShape.closePath();

      const wallThick = 0.24;
      for (const side of [-1, 1]) {
        const spGeo = new THREE.ExtrudeGeometry(spandrelShape, {
          depth: wallThick,
          bevelEnabled: true,
          bevelThickness: 0.02,
          bevelSize: 0.015,
          bevelSegments: 2,
        });
        spGeo.translate(0, 0, side * (halfW - wallThick * 0.5) - wallThick * 0.5);
        masonryGeos.push(spGeo);
      }

      // Vaulted stone barrel soffit uniting front & back arch spans underneath
      const soffitGeo = buildArchRibbonGeo(
        22,
        (t) => {
          const u = Math.max(0, Math.min(1, t));
          return vaultBotY + Math.pow(Math.sin(u * Math.PI), 0.78) * (vaultTopY - vaultBotY) + 0.18;
        },
        (t) => {
          const u = Math.max(0, Math.min(1, t));
          return vaultBotY + Math.pow(Math.sin(u * Math.PI), 0.78) * (vaultTopY - vaultBotY);
        },
        0,
        W - wallThick * 1.4,
        0.9
      );
      soffitGeo.scale(vaultSpanFrac, 1, 1);
      masonryGeos.push(soffitGeo);

      // Solid bank abutments / stone pier footings extending cleanly below waterline
      for (const sx of [-1, 1]) {
        const abut = new THREE.BoxGeometry(L * 0.16, 0.84, W + 0.26);
        abut.translate(sx * (halfL + 0.02), -0.34, 0);
        masonryGeos.push(abut);
      }

      const masonryMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(masonryGeos)), stoneMat);
      masonryMesh.castShadow = true;
      masonryMesh.receiveShadow = true;
      g.add(masonryMesh);

      // 3. Radial 3D Stone Voussoirs + Protruding Sculpted Keystone + Curved Rail Plinth & Coping + 4 Corner Newel Piers
      const trimGeos = [];
      const voussoirCount = 17;
      const vSpan = L * vaultSpanFrac;
      for (const side of [-1, 1]) {
        const vz = side * (halfW + 0.025);
        for (let i = 0; i < voussoirCount; i++) {
          const u = (i + 0.5) / voussoirCount;
          const vx = (u - 0.5) * vSpan;
          const vy = vaultBotY + Math.pow(Math.sin(u * Math.PI), 0.78) * (vaultTopY - vaultBotY) + 0.14;
          const du = 0.015;
          const uA = Math.max(0.01, u - du), uB = Math.min(0.99, u + du);
          const dy = (Math.pow(Math.sin(uB * Math.PI), 0.78) - Math.pow(Math.sin(uA * Math.PI), 0.78)) * (vaultTopY - vaultBotY);
          const dx = (uB - uA) * vSpan;
          const tangAngle = Math.atan2(dy, dx);
          const isKeystone = i === Math.floor(voussoirCount / 2);

          const vw = isKeystone ? (vSpan / voussoirCount) * 1.18 : (vSpan / voussoirCount) * 0.94;
          const vh = isKeystone ? 0.44 : (i % 2 === 0 ? 0.30 : 0.25);
          const vd = isKeystone ? 0.14 : 0.09;
          const vBox = new THREE.BoxGeometry(vw, vh, vd);
          vBox.rotateZ(tangAngle);
          vBox.translate(vx, vy + (isKeystone ? 0.05 : 0), vz + side * (vd * 0.35));
          trimGeos.push(vBox);
        }

        // Continuous curved stone stringcourse plinth & beveled curved coping handrail
        const rz = side * (halfW - 0.14);
        trimGeos.push(buildArchRibbonGeo(28, (t) => archY(t) + 0.24, (t) => archY(t) + 0.06, rz, 0.26, 0.8));
        trimGeos.push(buildArchRibbonGeo(28, (t) => archY(t) + 0.98, (t) => archY(t) + 0.86, rz, 0.24, 0.8));
        trimGeos.push(buildArchRibbonGeo(28, (t) => archY(t) + 1.03, (t) => archY(t) + 0.96, rz, 0.28, 0.8));

        // 4 corner sculpted stone newel pedestals topped with classical stone sphere finials
        for (const sx of [-1, 1]) {
          const nx = sx * (halfL - 0.08);
          const pierBase = new THREE.BoxGeometry(0.42, 1.16, 0.42);
          pierBase.translate(nx, 0.50, rz);
          trimGeos.push(pierBase);

          const pierCap = new THREE.BoxGeometry(0.50, 0.12, 0.50);
          pierCap.translate(nx, 1.12, rz);
          trimGeos.push(pierCap);

          const neck = new THREE.CylinderGeometry(0.11, 0.16, 0.10, 10);
          neck.translate(nx, 1.22, rz);
          trimGeos.push(neck);

          const orb = new THREE.SphereGeometry(0.165, 12, 10);
          orb.translate(nx, 1.40, rz);
          trimGeos.push(orb);
        }
      }

      const trimMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(trimGeos)), trimMat);
      trimMesh.castShadow = true;
      trimMesh.receiveShadow = true;
      g.add(trimMesh);

      // 4. Instanced LatheGeometry Classical Urn Balusters lining both balustrades
      const balProfile = [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.082, 0.0),
        new THREE.Vector2(0.082, 0.06),
        new THREE.Vector2(0.052, 0.12),
        new THREE.Vector2(0.088, 0.26), // bulbous classical urn belly
        new THREE.Vector2(0.072, 0.40),
        new THREE.Vector2(0.044, 0.50),
        new THREE.Vector2(0.074, 0.58),
        new THREE.Vector2(0.080, 0.64),
        new THREE.Vector2(0.002, 0.64),
      ];
      const balGeo = tracker.geo(new THREE.LatheGeometry(balProfile, 10));
      const balPerSide = Math.max(8, Math.min(20, Math.round(L * 1.9)));
      const balInst = new THREE.InstancedMesh(balGeo, trimMat, balPerSide * 2);
      balInst.castShadow = true;
      const dummy = new THREE.Object3D();
      let bIdx = 0;
      for (const side of [-1, 1]) {
        const rz = side * (halfW - 0.14);
        for (let i = 0; i < balPerSide; i++) {
          const t = (i + 1) / (balPerSide + 1);
          dummy.position.set((t - 0.5) * (L - 0.5), archY(t) + 0.23, rz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          balInst.setMatrixAt(bIdx++, dummy.matrix);
        }
      }
      balInst.instanceMatrix.needsUpdate = true;
      g.add(balInst);
      return g;
    }

    // === LAMINATED TIMBER / WOOD ARCH BRIDGE (style === 'wood' | 'timber') ===
    const darkWood = resolveWoodPbr('dark');
    const warmWood = resolveWoodPbr('warm');
    const ironPbr = resolveIronPbr();

    const deckMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7c5538,
      map: warmWood.map || darkWood.map,
      normalMap: warmWood.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: warmWood.roughnessMap,
      roughness: 0.74,
      metalness: 0.03,
    }));
    const beamMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b3120,
      map: darkWood.map,
      normalMap: darkWood.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: darkWood.roughnessMap,
      roughness: 0.78,
      metalness: 0.04,
    }));
    const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      normalMap: ironPbr.normalMap,
      roughnessMap: ironPbr.roughnessMap,
      roughness: 0.44,
      metalness: 0.85,
    }));

    // 1. Continuous curved wood-plank deck + individual slightly proud plank relief slats
    const deckGeos = [];
    deckGeos.push(buildArchRibbonGeo(28, (t) => archY(t) + 0.08, (t) => archY(t) - 0.07, 0, W * 0.96, 1.2));
    const plankCount = Math.max(16, Math.round(L * 3.6));
    const plankStep = L / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const t = (i + 0.5) / plankCount;
      const px = (t - 0.5) * L;
      const py = archY(t) + 0.092;
      const plank = new THREE.BoxGeometry(plankStep * 0.86, 0.036, W * 0.95);
      plank.rotateZ(Math.atan(archSlope(t)));
      plank.translate(px, py, 0);
      deckGeos.push(plank);
    }
    const deckMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(deckGeos)), deckMat);
    deckMesh.receiveShadow = true;
    deckMesh.castShadow = true;
    g.add(deckMesh);

    // 2. Curved laminated timber arch stringers + abutments + curb beams + carved posts + dual rails + X-trusses
    const timberGeos = [];
    const ironGeos = [];

    // 3 heavy laminated curved arch main beams supporting the deck from underneath
    [-halfW + 0.22, 0, halfW - 0.22].forEach((bz) => {
      timberGeos.push(buildArchRibbonGeo(
        26,
        (t) => archY(t) - 0.05,
        (t) => archY(t) - 0.34 - Math.pow(Math.abs(t - 0.5) * 2, 2) * 0.16,
        bz,
        0.20,
        0.9
      ));
    });

    // Timber bank abutment sleepers extending cleanly down to y = -0.66
    for (const sx of [-1, 1]) {
      const foot = new THREE.BoxGeometry(0.54, 0.72, W + 0.18);
      foot.translate(sx * (halfL - 0.05), -0.34, 0);
      timberGeos.push(foot);
    }

    // Continuous curved wheel-guard curb beams + dual curved handrails + carved posts + X-bracing trusses
    const postCount = Math.max(5, Math.min(9, Math.round(L * 0.95)));
    for (const side of [-1, 1]) {
      const rz = side * (halfW - 0.10);
      // Curb wheel-guard beam
      timberGeos.push(buildArchRibbonGeo(24, (t) => archY(t) + 0.20, (t) => archY(t) + 0.08, rz, 0.16, 0.9));
      // Continuous curved top handrail & mid-rail
      timberGeos.push(buildArchRibbonGeo(26, (t) => archY(t) + 1.00, (t) => archY(t) + 0.91, rz, 0.13, 0.9));
      timberGeos.push(buildArchRibbonGeo(26, (t) => archY(t) + 0.52, (t) => archY(t) + 0.45, rz, 0.09, 0.9));

      const postPts = [];
      for (let i = 0; i < postCount; i++) {
        const t = i / (postCount - 1);
        const px = (t - 0.5) * (L - 0.22);
        const py = archY(t);
        const isEnd = i === 0 || i === postCount - 1;
        const pW = isEnd ? 0.17 : 0.13;
        const pH = isEnd ? 1.12 : 1.02;

        const post = new THREE.BoxGeometry(pW, pH, pW);
        post.translate(px, py + pH * 0.5 - 0.04, rz);
        timberGeos.push(post);

        // Carved pyramidal cap finial on top of each timber post
        const cap = new THREE.ConeGeometry(pW * 0.76, 0.10, 4);
        cap.rotateY(Math.PI * 0.25);
        cap.translate(px, py + pH + 0.01, rz);
        timberGeos.push(cap);

        // Forged iron gusset strap & rivet heads clasping post base
        const strap = new THREE.BoxGeometry(pW + 0.03, 0.14, pW + 0.03);
        strap.translate(px, py + 0.14, rz);
        ironGeos.push(strap);

        postPts.push({ x: px, y: py });
      }

      // X-shaped diagonal truss cross-braces + center iron bolt plate between every pair of posts
      for (let i = 0; i < postPts.length - 1; i++) {
        const a = postPts[i];
        const b = postPts[i + 1];
        const diag1 = new THREE.LineCurve3(
          new THREE.Vector3(a.x, a.y + 0.20, rz),
          new THREE.Vector3(b.x, b.y + 0.90, rz)
        );
        const diag2 = new THREE.LineCurve3(
          new THREE.Vector3(a.x, a.y + 0.90, rz),
          new THREE.Vector3(b.x, b.y + 0.20, rz)
        );
        timberGeos.push(new THREE.TubeGeometry(diag1, 2, 0.032, 4, false));
        timberGeos.push(new THREE.TubeGeometry(diag2, 2, 0.032, 4, false));

        // Forged-iron X-junction rivet plate
        const plate = new THREE.BoxGeometry(0.11, 0.11, 0.09);
        plate.translate((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + 0.55, rz);
        ironGeos.push(plate);
      }
    }

    const timberMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(timberGeos)), beamMat);
    timberMesh.castShadow = true;
    timberMesh.receiveShadow = true;
    const ironMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(ironGeos)), ironMat);
    g.add(timberMesh, ironMesh);
    return g;
  }

  /**
   * Aristocratic European Wrought-Iron Scrollwork Park Bench
   * Ergonomically contoured curved wooden slats (PBR walnut grain + brass carriage bolts),
   * curved cabriole wrought-iron scroll side frames with spiral volute armrests, and rear X-brace struts!
   */
  function createWoodenBench(tracker, { scale = 1.0 } = {}) {
    const g = new THREE.Group();
    const woodPbr = resolveWoodPbr('warm');
    const ironPbr = resolveIronPbr();

    const woodMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7a4e2e,
      map: woodPbr.map,
      normalMap: woodPbr.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: woodPbr.roughnessMap,
      roughness: 0.70,
      metalness: 0.03,
    }));
    const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1c222e,
      normalMap: ironPbr.normalMap,
      roughnessMap: ironPbr.roughnessMap,
      roughness: 0.38,
      metalness: 0.84,
    }));
    const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9b35a,
      roughness: 0.28,
      metalness: 0.88,
    }));

    const benchW = 1.94;
    const woodGeos = [];
    const ironGeos = [];
    const brassGeos = [];

    // 1. Ergonomically contoured 5-slat scooped seat & 4-slat curved lumbar backrest
    const seatProfile = [
      // [y, z, tiltX, depth]
      [0.445, 0.23, 0.36, 0.085],  // rolled front knee edge
      [0.458, 0.13, 0.08, 0.095],
      [0.448, 0.02, -0.04, 0.095],
      [0.442, -0.09, -0.10, 0.095],
      [0.450, -0.20, -0.18, 0.090],
    ];
    const backProfile = [
      [0.57, -0.26, -0.24, 0.095],
      [0.69, -0.295, -0.22, 0.095],
      [0.81, -0.325, -0.18, 0.095],
      [0.94, -0.348, -0.14, 0.115], // graceful top crest rail
    ];

    seatProfile.forEach(([sy, sz, rx, sd]) => {
      const slat = new THREE.BoxGeometry(benchW, 0.036, sd);
      slat.rotateX(rx);
      slat.translate(0, sy, sz);
      woodGeos.push(slat);
      // Brass carriage bolt rivets securing each slat at left, center & right straps
      [-0.76, 0, 0.76].forEach((bx) => {
        const bolt = new THREE.SphereGeometry(0.013, 6, 5);
        bolt.scale(1, 0.45, 1);
        bolt.translate(bx, sy + 0.02, sz);
        brassGeos.push(bolt);
      });
    });

    backProfile.forEach(([by, bz, rx, bh]) => {
      const slat = new THREE.BoxGeometry(benchW, bh, 0.034);
      slat.rotateX(rx);
      slat.translate(0, by, bz);
      woodGeos.push(slat);
      [-0.76, 0, 0.76].forEach((bx) => {
        const bolt = new THREE.SphereGeometry(0.013, 6, 5);
        bolt.scale(1, 1, 0.45);
        bolt.translate(bx, by, bz + 0.02);
        brassGeos.push(bolt);
      });
    });

    // 2. Curved Wrought-Iron Scrollwork Side Frames, Cabriole Legs & Spiral Volute Armrests
    const buildSideFrame = (lx, withArm) => {
      // Sweeping ergonomic cradle spine from front knee-roll under seat up the backrest
      const cradle = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.42, 0.24),
        new THREE.Vector3(lx, 0.425, 0.04),
        new THREE.Vector3(lx, 0.43, -0.22),
        new THREE.Vector3(lx, 0.64, -0.30),
        new THREE.Vector3(lx, 0.96, -0.365),
      ]);
      ironGeos.push(new THREE.TubeGeometry(cradle, 22, 0.020, 7, false));

      if (!withArm) return;

      // Sweeping front cabriole leg with outward curled foot
      const frontLeg = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.015, 0.27),
        new THREE.Vector3(lx, 0.14, 0.21),
        new THREE.Vector3(lx, 0.30, 0.23),
        new THREE.Vector3(lx, 0.43, 0.20),
        new THREE.Vector3(lx, 0.62, 0.19),
      ]);
      ironGeos.push(new THREE.TubeGeometry(frontLeg, 18, 0.024, 7, false));

      // Sweeping rear cabriole leg
      const rearLeg = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.015, -0.29),
        new THREE.Vector3(lx, 0.16, -0.22),
        new THREE.Vector3(lx, 0.36, -0.23),
        new THREE.Vector3(lx, 0.46, -0.24),
      ]);
      ironGeos.push(new THREE.TubeGeometry(rearLeg, 14, 0.024, 7, false));

      // Grounded cast-iron foot pads
      [0.27, -0.29].forEach((fz) => {
        const pad = new THREE.CylinderGeometry(0.036, 0.042, 0.024, 8);
        pad.translate(lx, 0.012, fz);
        ironGeos.push(pad);
      });

      // Flowing curved wrought-iron armrest terminating in a spiral volute scroll
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.72, -0.31),
        new THREE.Vector3(lx, 0.69, -0.08),
        new THREE.Vector3(lx, 0.64, 0.16),
        new THREE.Vector3(lx, 0.60, 0.27),
        new THREE.Vector3(lx, 0.54, 0.24),
        new THREE.Vector3(lx, 0.56, 0.18),
      ]);
      ironGeos.push(new THREE.TubeGeometry(armCurve, 20, 0.021, 7, false));

      // Inner decorative C-scroll filigree curls filling the side frame
      const lowerScroll = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.18, 0.20),
        new THREE.Vector3(lx, 0.27, 0.02),
        new THREE.Vector3(lx, 0.18, -0.20),
      ]);
      ironGeos.push(new THREE.TubeGeometry(lowerScroll, 14, 0.015, 6, false));

      const sideVolute = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.44, -0.18),
        new THREE.Vector3(lx, 0.56, -0.14),
        new THREE.Vector3(lx, 0.61, 0.02),
        new THREE.Vector3(lx, 0.53, 0.09),
        new THREE.Vector3(lx, 0.49, 0.01),
      ]);
      ironGeos.push(new THREE.TubeGeometry(sideVolute, 16, 0.013, 6, false));
    };

    buildSideFrame(-0.76, true);
    buildSideFrame(0.76, true);
    buildSideFrame(0.0, false); // central under-seat reinforcement strap

    // 3. Rear Wrought-Iron Diagonal X-Brace Cross-Struts + Brass Center Rosette
    const strut1 = new THREE.LineCurve3(new THREE.Vector3(-0.76, 0.16, -0.23), new THREE.Vector3(0.76, 0.44, -0.24));
    const strut2 = new THREE.LineCurve3(new THREE.Vector3(0.76, 0.16, -0.23), new THREE.Vector3(-0.76, 0.44, -0.24));
    const underTie = new THREE.LineCurve3(new THREE.Vector3(-0.76, 0.42, 0.04), new THREE.Vector3(0.76, 0.42, 0.04));
    ironGeos.push(
      new THREE.TubeGeometry(strut1, 2, 0.014, 6, false),
      new THREE.TubeGeometry(strut2, 2, 0.014, 6, false),
      new THREE.TubeGeometry(underTie, 2, 0.014, 6, false)
    );
    const xBoss = new THREE.SphereGeometry(0.028, 8, 6);
    xBoss.translate(0, 0.30, -0.235);
    brassGeos.push(xBoss);

    const woodMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(woodGeos)), woodMat);
    woodMesh.castShadow = true;
    woodMesh.receiveShadow = true;
    const ironMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(ironGeos)), ironMat);
    ironMesh.castShadow = true;
    const brassMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(brassGeos)), brassMat);
    g.add(woodMesh, ironMesh, brassMesh);

    g.scale.setScalar(scale);
    return g;
  }

  /**
   * Royal Brass & Faceted Crystal Chandelier (Fixes Floating Ring!)
   * Carved ceiling medallion + articulated oval chain links + central LatheGeometry turned brass spindle +
   * 6-12 S-curved TubeGeometry radial arms & diagonal suspension rods physically joining spindle to ring +
   * cascading faceted crystal teardrop swags + scalloped bobeches, beeswax candles & dual-layer flickering flames!
   */
  function createChandelier(tracker, { radius = 1.45, candles = 8, withLight = true } = {}) {
    const g = new THREE.Group();
    const R = Math.max(0.42, Number(radius) || 1.45);
    const count = Math.max(4, Math.min(16, Math.round(Number(candles) || 8)));
    const ironPbr = resolveIronPbr();

    const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb45c,
      normalMap: ironPbr.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.26,
      metalness: 0.88,
    }));
    const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f6ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.16,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.88,
    }));
    const waxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfef5db, roughness: 0.56 }));
    const innerFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfffce6, toneMapped: false }));
    const outerFlameMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffa838,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));

    const brassGeos = [];
    const waxGeos = [];

    // 1. Carved Ceiling Rose Canopy Medallion (y = 4.2) & Turned Central Brass Spindle
    const canopyGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.08, 0.03),
      new THREE.Vector2(0.14, 0.08),
      new THREE.Vector2(0.26, 0.14),
      new THREE.Vector2(0.32, 0.18),
      new THREE.Vector2(0.002, 0.18),
    ], 14);
    canopyGeo.translate(0, 4.04, 0);
    brassGeos.push(canopyGeo);

    // Ornate turned central brass baluster spindle (y = -0.58 .. +0.86)
    const spindleProfile = [
      new THREE.Vector2(0.002, -0.58),
      new THREE.Vector2(0.055, -0.54),
      new THREE.Vector2(0.035, -0.46),
      new THREE.Vector2(0.115, -0.36), // lower crystal urn boss
      new THREE.Vector2(0.155, -0.22),
      new THREE.Vector2(0.185, -0.10), // main S-arm attachment hub
      new THREE.Vector2(0.145, 0.02),
      new THREE.Vector2(0.082, 0.14),
      new THREE.Vector2(0.128, 0.28),  // mid gadrooned bulb
      new THREE.Vector2(0.068, 0.44),
      new THREE.Vector2(0.115, 0.62),  // upper suspension collar
      new THREE.Vector2(0.135, 0.68),
      new THREE.Vector2(0.065, 0.76),
      new THREE.Vector2(0.002, 0.82),
    ];
    brassGeos.push(new THREE.LatheGeometry(spindleProfile, 14));

    // Crown suspension loop connecting spindle top to metal chain
    const topLoop = new THREE.TorusGeometry(0.065, 0.016, 7, 14);
    topLoop.translate(0, 0.87, 0);
    brassGeos.push(topLoop);

    // 2. Ornate Beaded Outer Brass Ring + S-Curved Radial Arms + Upper Diagonal Suspension Rods
    const mainRing = new THREE.TorusGeometry(R, 0.044, 10, 40);
    mainRing.rotateX(Math.PI * 0.5);
    brassGeos.push(mainRing);

    const upperTrimRing = new THREE.TorusGeometry(R * 0.985, 0.016, 7, 40);
    upperTrimRing.rotateX(Math.PI * 0.5);
    upperTrimRing.translate(0, 0.045, 0);
    brassGeos.push(upperTrimRing);

    const lowerTrimRing = new THREE.TorusGeometry(R * 0.985, 0.016, 7, 40);
    lowerTrimRing.rotateX(Math.PI * 0.5);
    lowerTrimRing.translate(0, -0.045, 0);
    brassGeos.push(lowerTrimRing);

    // 6-8+ S-curved TubeGeometry radial arms firmly connecting central hub -> outer brass ring!
    const armCount = Math.max(6, Math.min(12, count));
    for (let i = 0; i < armCount; i++) {
      const a = (i / armCount) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.14, -0.14, sa * 0.14),
        new THREE.Vector3(ca * R * 0.36, -0.34, sa * R * 0.36),
        new THREE.Vector3(ca * R * 0.68, -0.22, sa * R * 0.68),
        new THREE.Vector3(ca * R * 0.92, -0.04, sa * R * 0.92),
        new THREE.Vector3(ca * R, 0.0, sa * R),
      ]);
      brassGeos.push(new THREE.TubeGeometry(armCurve, 16, 0.022, 7, false));

      // Delicate inner filigree scroll curl tucked above each arm
      const curlCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * R * 0.34, -0.28, sa * R * 0.34),
        new THREE.Vector3(ca * R * 0.44, -0.08, sa * R * 0.44),
        new THREE.Vector3(ca * R * 0.28, -0.04, sa * R * 0.28),
      ]);
      brassGeos.push(new THREE.TubeGeometry(curlCurve, 10, 0.012, 6, false));
    }

    // Upper diagonal suspension struts anchoring outer ring up to the central upper collar
    const strutCount = Math.max(4, Math.min(8, Math.floor(armCount / 2) * 2));
    for (let i = 0; i < strutCount; i++) {
      const a = (i / strutCount) * Math.PI * 2 + Math.PI / armCount;
      const ca = Math.cos(a), sa = Math.sin(a);
      const strut = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.11, 0.66, sa * 0.11),
        new THREE.Vector3(ca * R * 0.56, 0.30, sa * R * 0.56),
        new THREE.Vector3(ca * R, 0.03, sa * R),
      ]);
      brassGeos.push(new THREE.TubeGeometry(strut, 10, 0.012, 6, false));
    }

    // 3. Articulated Oval Brass Suspension Chain Links (InstancedMesh, y = 0.92 .. 4.08)
    const linkGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.011, 6, 12));
    linkGeo.scale(0.68, 1.28, 1.0);
    const linkSpacing = 0.072;
    const linkCount = Math.max(10, Math.floor((4.08 - 0.92) / linkSpacing));
    const chainInst = new THREE.InstancedMesh(linkGeo, goldMat, linkCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < linkCount; i++) {
      dummy.position.set(0, 0.93 + i * linkSpacing, 0);
      dummy.rotation.set(0, (i % 2) * Math.PI * 0.5, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chainInst.setMatrixAt(i, dummy.matrix);
    }
    chainInst.instanceMatrix.needsUpdate = true;
    g.add(chainInst);

    // 4. Scalloped Brass Bobeches, Beeswax Pillars & Dual-Layer Flickering Candle Flames
    const bobecheProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.042, 0.0),
      new THREE.Vector2(0.115, 0.032),
      new THREE.Vector2(0.125, 0.052),
      new THREE.Vector2(0.068, 0.044),
      new THREE.Vector2(0.056, 0.088),
      new THREE.Vector2(0.002, 0.088),
    ];
    const flamePairs = [];
    const innerFlameGeo = tracker.geo(new THREE.ConeGeometry(0.026, 0.11, 7));
    innerFlameGeo.translate(0, 0.055, 0);
    const outerFlameGeo = tracker.geo(new THREE.SphereGeometry(0.044, 8, 8));
    outerFlameGeo.scale(0.75, 1.75, 0.75);
    outerFlameGeo.translate(0, 0.068, 0);

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const cx = Math.cos(a) * R;
      const cz = Math.sin(a) * R;

      const bob = new THREE.LatheGeometry(bobecheProfile, 12);
      bob.translate(cx, 0.02, cz);
      brassGeos.push(bob);

      const wax = new THREE.CylinderGeometry(0.036, 0.042, 0.25, 8);
      wax.translate(cx, 0.20, cz);
      waxGeos.push(wax);

      const flIn = new THREE.Mesh(innerFlameGeo, innerFlameMat);
      flIn.position.set(cx, 0.325, cz);
      const flOut = new THREE.Mesh(outerFlameGeo, outerFlameMat);
      flOut.position.set(cx, 0.315, cz);
      g.add(flIn, flOut);
      flamePairs.push({ inner: flIn, outer: flOut });
    }

    g.add(
      new THREE.Mesh(tracker.geo(mergeIndexedGeometries(brassGeos)), goldMat),
      new THREE.Mesh(tracker.geo(mergeIndexedGeometries(waxGeos)), waxMat)
    );

    // 5. Cascading Faceted Cut-Crystal Teardrop Swags & Pendants (InstancedMesh!)
    const beadGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
    beadGeo.scale(0.72, 1.48, 0.72);
    const crystalMatrices = [];

    // Hanging teardrop crystal prism beneath every candle bobeche
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * R, -0.14, Math.sin(a) * R);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(1.15, 1.35, 1.15);
      dummy.updateMatrix();
      crystalMatrices.push(dummy.matrix.clone());
    }
    // Graceful catenary crystal bead festoons draping between adjacent candles along outer ring
    const beadsPerSwag = 5;
    for (let i = 0; i < count; i++) {
      const a0 = (i / count) * Math.PI * 2;
      const a1 = ((i + 1) / count) * Math.PI * 2;
      for (let b = 1; b <= beadsPerSwag; b++) {
        const f = b / (beadsPerSwag + 1);
        const ab = a0 + (a1 - a0) * f;
        const sag = Math.sin(f * Math.PI) * Math.min(0.28, R * 0.22);
        const cr = R * (0.98 - Math.sin(f * Math.PI) * 0.04);
        dummy.position.set(Math.cos(ab) * cr, -0.04 - sag, Math.sin(ab) * cr);
        dummy.rotation.set(0, ab, 0);
        dummy.scale.set(0.68, 0.75, 0.68);
        dummy.updateMatrix();
        crystalMatrices.push(dummy.matrix.clone());
      }
    }
    // Lower crystal garlands sweeping from mid-arms back to the central brass boss
    for (let i = 0; i < armCount; i++) {
      const a = (i / armCount) * Math.PI * 2;
      for (let k = 1; k <= 3; k++) {
        const f = k / 4;
        const rr = 0.14 + f * (R * 0.65 - 0.14);
        const yy = -0.44 + f * 0.14 - Math.sin(f * Math.PI) * 0.14;
        dummy.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr);
        dummy.rotation.set(0, a, 0);
        dummy.scale.set(0.75, 0.85, 0.75);
        dummy.updateMatrix();
        crystalMatrices.push(dummy.matrix.clone());
      }
    }
    // Grand central cut-crystal finial orb pendant at bottom of spindle
    dummy.position.set(0, -0.71, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(2.15, 2.35, 2.15);
    dummy.updateMatrix();
    crystalMatrices.push(dummy.matrix.clone());

    const crystalInst = new THREE.InstancedMesh(beadGeo, crystalMat, crystalMatrices.length);
    for (let i = 0; i < crystalMatrices.length; i++) {
      crystalInst.setMatrixAt(i, crystalMatrices[i]);
    }
    crystalInst.instanceMatrix.needsUpdate = true;
    g.add(crystalInst);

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
        const t = elapsed || 0;
        const s = 0.92 + 0.08 * Math.sin(t * 8.5);
        for (let i = 0; i < flamePairs.length; i++) {
          const sy = (0.88 + 0.22 * Math.sin(t * 9.3 + i * 1.4)) * boost;
          const sx = 0.94 + 0.08 * Math.cos(t * 11.2 + i * 1.9);
          flamePairs[i].inner.scale.set(sx, sy, sx);
          flamePairs[i].outer.scale.set(sx * 1.05, sy * 1.06, sx * 1.05);
        }
        g.rotation.y = Math.sin(t * 0.35) * 0.04;
        if (light) light.intensity = 2.8 * s * boost;
      },
    };
  }

  /**
   * Aristocratic Carved Marble Fireplace
   * Stepped beveled hearth slab + deep soot-darkened firebrick firebox + wrought-iron grate & twin brass andirons +
   * rough-bark split logs on glowing ember bed + multi-layer sculpted leaping flames & rising sparks +
   * fluted classical pilasters, scrolled corbels, multi-tiered molded mantel & gilded snow-crystal crest relief!
   */
  function createFireplace(tracker, { width = 2.8, height = 2.4, color = 0xded5c8 } = {}) {
    const g = new THREE.Group();
    const W = Math.max(1.6, Number(width) || 2.8);
    const H = Math.max(1.5, Number(height) || 2.4);

    const marbleNormal = texLib?.marble?.normalMap || worldTex?.normals?.marble || worldTex?.normals?.ashlar || null;
    const marbleRough = texLib?.marble?.roughnessMap || worldTex?.roughness?.marble || null;
    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color,
      normalMap: marbleNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: marbleRough,
      roughness: 0.44,
      metalness: 0.05,
    }));
    const darkMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).multiplyScalar(0.84),
      normalMap: marbleNormal,
      roughness: 0.52,
      metalness: 0.05,
    }));
    const brickPbr = resolveStonePbr('ashlar');
    const firebrickMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x241a17,
      normalMap: brickPbr.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.94,
    }));
    const ironPbr = resolveIronPbr();
    const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a1e26,
      normalMap: ironPbr.normalMap,
      roughnessMap: ironPbr.roughnessMap,
      roughness: 0.46,
      metalness: 0.84,
    }));
    const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb45c,
      roughness: 0.28,
      metalness: 0.88,
    }));

    const marbleGeos = [];
    const recessedGeos = [];
    const brickGeos = [];
    const ironGeos = [];
    const brassGeos = [];

    const openW = W * 0.56;
    const openH = H * 0.62;
    const pilW = Math.max(0.32, (W - openW) * 0.5);
    const pilX = openW * 0.5 + pilW * 0.5;
    const bodyD = 0.78;

    // 1. Stepped Beveled Marble Hearth Slab extending forward into room
    const hearthBot = new THREE.BoxGeometry(W + 0.54, 0.08, bodyD + 0.62);
    hearthBot.translate(0, 0.04, 0.20);
    marbleGeos.push(hearthBot);
    const hearthTop = new THREE.BoxGeometry(W + 0.42, 0.055, bodyD + 0.52);
    hearthTop.translate(0, 0.105, 0.18);
    recessedGeos.push(hearthTop);

    // 2. Deep Recessed Firebrick Firebox (angled refractory cheeks + soot-darkened back wall + smoke hood)
    const backWall = new THREE.BoxGeometry(openW + 0.16, openH + 0.22, 0.16);
    backWall.translate(0, 0.12 + (openH + 0.22) * 0.5, -bodyD * 0.44);
    brickGeos.push(backWall);

    const hearthFloor = new THREE.BoxGeometry(openW + 0.12, 0.04, bodyD * 0.86);
    hearthFloor.translate(0, 0.145, -0.02);
    brickGeos.push(hearthFloor);

    // Angled splayed firebrick side cheeks
    for (const side of [-1, 1]) {
      const cheek = new THREE.BoxGeometry(0.14, openH + 0.12, bodyD * 0.86);
      cheek.rotateY(side * 0.14);
      cheek.translate(side * (openW * 0.48), 0.12 + openH * 0.5, -0.06);
      brickGeos.push(cheek);
    }
    // Sloped inner throat baffle
    const hood = new THREE.BoxGeometry(openW + 0.12, 0.12, bodyD * 0.76);
    hood.rotateX(0.28);
    hood.translate(0, 0.12 + openH + 0.06, -0.06);
    brickGeos.push(hood);

    // Cast-iron decorative fireback plate against rear brick wall
    const fireback = new THREE.BoxGeometry(openW * 0.72, openH * 0.78, 0.05);
    fireback.translate(0, 0.16 + openH * 0.39, -bodyD * 0.33);
    ironGeos.push(fireback);

    // 3. Fluted Classical Pilasters + Plinths + Scrolled Volute Corbel Consoles
    for (const side of [-1, 1]) {
      const cx = side * pilX;
      // Stepped pilaster plinth
      const pl = new THREE.BoxGeometry(pilW + 0.08, 0.20, bodyD + 0.08);
      pl.translate(cx, 0.22, 0.02);
      marbleGeos.push(pl);

      // Main pilaster pier body
      const shaftH = H - 0.54;
      const pier = new THREE.BoxGeometry(pilW, shaftH, bodyD);
      pier.translate(cx, 0.32 + shaftH * 0.5, 0);
      marbleGeos.push(pier);

      // 3 crisp vertical classical flute ribs on the front face of each pilaster
      for (let f = -1; f <= 1; f++) {
        const flute = new THREE.CylinderGeometry(0.022, 0.022, shaftH * 0.76, 6);
        flute.translate(cx + f * (pilW * 0.24), 0.32 + shaftH * 0.48, bodyD * 0.5 + 0.008);
        recessedGeos.push(flute);
      }

      // Carved S-scroll marble console corbel supporting the overhanging mantel shelf
      const corbelShape = new THREE.Shape();
      corbelShape.moveTo(0, 0);
      corbelShape.lineTo(0.24, 0);
      corbelShape.bezierCurveTo(0.24, -0.14, 0.12, -0.18, 0.14, -0.34);
      corbelShape.quadraticCurveTo(0.08, -0.44, 0, -0.46);
      corbelShape.closePath();
      const corbel = new THREE.ExtrudeGeometry(corbelShape, {
        depth: pilW * 0.76,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.015,
        bevelSegments: 2,
      });
      corbel.rotateY(-Math.PI * 0.5);
      corbel.translate(cx + pilW * 0.38, H - 0.16, bodyD * 0.46);
      marbleGeos.push(corbel);
    }

    // 4. Molded Frieze Lintel + Recessed Panel + Multi-Tiered Cornice Mantel Shelf + Gilded Crest Relief
    const friezeY = 0.12 + openH + (H - 0.24 - (0.12 + openH)) * 0.5;
    const friezeH = Math.max(0.28, H - 0.24 - (0.12 + openH));
    const lintel = new THREE.BoxGeometry(W + 0.06, friezeH, bodyD + 0.04);
    lintel.translate(0, friezeY, 0.01);
    marbleGeos.push(lintel);

    // Recessed inner firebox surround molding trim
    const topSurround = new THREE.BoxGeometry(openW + 0.20, 0.08, 0.10);
    topSurround.translate(0, 0.12 + openH + 0.04, bodyD * 0.5 + 0.02);
    recessedGeos.push(topSurround);

    // Recessed ornamental frieze tablet framed above firebox
    const friezeTablet = new THREE.BoxGeometry(openW * 0.92, friezeH * 0.58, 0.05);
    friezeTablet.translate(0, friezeY, bodyD * 0.5 + 0.02);
    recessedGeos.push(friezeTablet);

    // Carved gilded aristocratic escutcheon crest medallion centered on the frieze!
    const shieldShape = new THREE.Shape();
    shieldShape.moveTo(-0.14, 0.14);
    shieldShape.lineTo(0.14, 0.14);
    shieldShape.lineTo(0.14, -0.02);
    shieldShape.quadraticCurveTo(0.11, -0.14, 0, -0.20);
    shieldShape.quadraticCurveTo(-0.11, -0.14, -0.14, -0.02);
    shieldShape.closePath();
    const crestGeo = new THREE.ExtrudeGeometry(shieldShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
    crestGeo.scale(0.85, Math.min(1.0, friezeH * 1.4), 1);
    crestGeo.translate(0, friezeY + 0.02, bodyD * 0.5 + 0.045);
    brassGeos.push(crestGeo);

    // Delicate gilded laurel/scroll bars flanking crest
    for (const side of [-1, 1]) {
      const scroll = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.16, friezeY, bodyD * 0.5 + 0.055),
        new THREE.Vector3(side * 0.34, friezeY + 0.05, bodyD * 0.5 + 0.055),
        new THREE.Vector3(side * 0.50, friezeY - 0.03, bodyD * 0.5 + 0.055),
      ]);
      brassGeos.push(new THREE.TubeGeometry(scroll, 10, 0.012, 6, false));
    }

    // Multi-tiered molded cornice mantel shelf crowning the fireplace
    const bedMold = new THREE.BoxGeometry(W + 0.20, 0.08, bodyD + 0.16);
    bedMold.translate(0, H - 0.18, 0.05);
    recessedGeos.push(bedMold);
    const midMold = new THREE.BoxGeometry(W + 0.34, 0.09, bodyD + 0.26);
    midMold.translate(0, H - 0.09, 0.08);
    marbleGeos.push(midMold);
    const topSlab = new THREE.BoxGeometry(W + 0.48, 0.11, bodyD + 0.36);
    topSlab.translate(0, H + 0.01, 0.11);
    marbleGeos.push(topSlab);

    // 5. Wrought-Iron Fire Grate Basket & Twin Turned Brass Andirons (Fire-Dogs)
    const grateW = openW * 0.68;
    const grateY = 0.25;
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      const gx = (f - 0.5) * grateW;
      const bar = new THREE.BoxGeometry(0.026, 0.024, 0.44);
      bar.translate(gx, grateY, 0.0);
      ironGeos.push(bar);
      // Curved front basket tines keeping logs cradled
      const tine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(gx, grateY, 0.22),
        new THREE.Vector3(gx, grateY + 0.09, 0.26),
        new THREE.Vector3(gx, grateY + 0.20, 0.23),
      ]);
      ironGeos.push(new THREE.TubeGeometry(tine, 6, 0.013, 5, false));
    }
    const frontRail = new THREE.BoxGeometry(grateW + 0.06, 0.032, 0.03);
    frontRail.translate(0, grateY + 0.08, 0.25);
    ironGeos.push(frontRail);

    // Twin sculpted brass andirons flanking the fire grate
    const andironProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.065, 0.02),
      new THREE.Vector2(0.032, 0.12),
      new THREE.Vector2(0.056, 0.22),
      new THREE.Vector2(0.026, 0.30),
      new THREE.Vector2(0.072, 0.39), // spherical brass finial orb
      new THREE.Vector2(0.054, 0.46),
      new THREE.Vector2(0.015, 0.51),
      new THREE.Vector2(0.002, 0.54),
    ];
    for (const side of [-1, 1]) {
      const ax = side * (grateW * 0.52 + 0.04);
      const dog = new THREE.LatheGeometry(andironProfile, 10);
      dog.translate(ax, 0.18, 0.28);
      brassGeos.push(dog);
      // Curved iron andiron feet & billet bar
      const footL = new THREE.BoxGeometry(0.035, 0.045, 0.42);
      footL.translate(ax, 0.18, 0.08);
      ironGeos.push(footL);
      const legArc = new THREE.BoxGeometry(0.18, 0.04, 0.04);
      legArc.translate(ax, 0.17, 0.28);
      ironGeos.push(legArc);
    }

    const marbleMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(marbleGeos)), stoneMat);
    marbleMesh.castShadow = true;
    marbleMesh.receiveShadow = true;
    g.add(
      marbleMesh,
      new THREE.Mesh(tracker.geo(mergeIndexedGeometries(recessedGeos)), darkMarbleMat),
      new THREE.Mesh(tracker.geo(mergeIndexedGeometries(brickGeos)), firebrickMat),
      new THREE.Mesh(tracker.geo(mergeIndexedGeometries(ironGeos)), ironMat),
      new THREE.Mesh(tracker.geo(mergeIndexedGeometries(brassGeos)), brassMat)
    );

    // 6. Glowing Ember Coal Bed + Split Rough-Bark Firewood Logs + Multi-Layered Sculpted Leaping Flames
    const emberMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b1208,
      emissive: 0xff4500,
      emissiveIntensity: 1.65,
      roughness: 0.88,
    }));
    const emberBed = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.32, 1)), emberMat);
    emberBed.scale.set(1.45, 0.30, 0.88);
    emberBed.position.set(0, 0.26, 0.02);
    g.add(emberBed);

    const barkPbr = resolveBarkPbr('oak');
    const logMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x452718,
      map: barkPbr.map,
      normalMap: barkPbr.normalMap,
      emissive: 0x9a3412,
      emissiveIntensity: 0.58,
      roughness: 0.90,
    }));
    const logGeos = [];
    const logSpecs = [
      [-0.14, 0.34, 0.06, 0.095, 0.86, 0.14, 0.18],
      [0.12, 0.35, -0.02, 0.090, 0.88, -0.10, -0.22],
      [0.0, 0.43, 0.04, 0.078, 0.78, 0.24, 0.12],
      [-0.04, 0.31, -0.10, 0.082, 0.82, -0.06, 0.08],
    ];
    logSpecs.forEach(([lx, ly, lz, lr, ll, ry, rz]) => {
      const lg = new THREE.CylinderGeometry(lr * 0.88, lr, ll, 7);
      lg.rotateZ(Math.PI * 0.5 + rz);
      lg.rotateY(ry);
      lg.translate(lx, ly, lz);
      logGeos.push(lg);
    });
    g.add(new THREE.Mesh(tracker.geo(mergeIndexedGeometries(logGeos)), logMat));

    // Multi-layered teardrop sculpted leaping flame tongues + rising glowing ember sparks
    const buildFlameGeo = (r, fh) => {
      const fGeo = new THREE.ConeGeometry(r, fh, 7, 4);
      fGeo.translate(0, fh * 0.45, 0);
      const fp = fGeo.attributes.position;
      for (let i = 0; i < fp.count; i++) {
        const y = fp.getY(i);
        const t = Math.max(0, Math.min(1, y / fh));
        const swell = Math.sin(t * Math.PI) * 0.35 + (1 - t);
        fp.setX(i, fp.getX(i) * swell + Math.sin(t * Math.PI * 1.4) * r * 0.32);
        fp.setZ(i, fp.getZ(i) * swell);
      }
      fGeo.computeVertexNormals();
      return tracker.geo(fGeo);
    };

    const flames = [];
    const flameLayers = [
      { col: 0xff4518, op: 0.78, r: 0.24, h: 0.76, x: -0.18, y: 0.34, z: 0.04, spd: 12.2 },
      { col: 0xff5722, op: 0.82, r: 0.26, h: 0.84, x: 0.16, y: 0.34, z: 0.03, spd: 13.4 },
      { col: 0xff7b1c, op: 0.86, r: 0.28, h: 0.92, x: 0.0, y: 0.36, z: 0.06, spd: 14.1 },
      { col: 0xffb02e, op: 0.90, r: 0.19, h: 0.68, x: -0.07, y: 0.38, z: 0.08, spd: 15.6 },
      { col: 0xffe48a, op: 0.94, r: 0.13, h: 0.52, x: 0.05, y: 0.38, z: 0.09, spd: 16.8 },
    ];
    flameLayers.forEach((fl) => {
      const fm = tracker.mat(new THREE.MeshBasicMaterial({
        color: fl.col,
        transparent: true,
        opacity: fl.op,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const mesh = new THREE.Mesh(buildFlameGeo(fl.r, fl.h), fm);
      mesh.position.set(fl.x, fl.y, fl.z);
      g.add(mesh);
      flames.push({ mesh, baseX: fl.x, spd: fl.spd });
    });

    // Subtle rising ember sparks inside firebox
    const sparkMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffc864,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sparkGeo = tracker.geo(new THREE.OctahedronGeometry(0.018, 0));
    const sparks = [];
    for (let s = 0; s < 7; s++) {
      const sp = new THREE.Mesh(sparkGeo, sparkMat);
      g.add(sp);
      sparks.push({ mesh: sp, phase: s * 0.93, rx: ((s % 3) - 1) * 0.18 });
    }

    const light = new THREE.PointLight(0xff8c38, 3.6, 15, 1.5);
    light.position.set(0, 0.9, 0.75);
    g.add(light);

    let stoked = 1.0;
    return {
      group: g,
      stoke(mult = 1.7) { stoked = mult; },
      update(elapsed) {
        const t = elapsed || 0;
        stoked += (1.0 - stoked) * 0.015;
        for (let i = 0; i < flames.length; i++) {
          const f = flames[i];
          f.mesh.scale.set(
            0.90 + 0.18 * Math.sin(t * (f.spd * 0.85) + i * 2.1),
            (0.84 + 0.34 * Math.sin(t * f.spd + i * 1.7)) * stoked,
            0.90 + 0.16 * Math.cos(t * 10.2 + i)
          );
          f.mesh.rotation.z = Math.sin(t * 7.5 + i * 1.9) * 0.12;
        }
        emberMat.emissiveIntensity = (1.35 + 0.38 * Math.sin(t * 5.2)) * stoked;
        for (let i = 0; i < sparks.length; i++) {
          const sp = sparks[i];
          const cyc = (t * 0.75 + sp.phase) % 1.0;
          sp.mesh.position.set(
            sp.rx + Math.sin(t * 4.2 + sp.phase * 5) * 0.09,
            0.38 + cyc * (openH * 0.78),
            0.04 + Math.cos(t * 3.8 + sp.phase * 4) * 0.05
          );
          const scSp = Math.sin(cyc * Math.PI);
          sp.mesh.scale.setScalar(Math.max(0.01, scSp * stoked));
        }
        light.intensity = (3.4 + Math.sin(t * 13.3) * 0.55) * stoked;
      },
    };
  }

  /**
   * Grand Library Carved Oak Bookshelf (True 3D Recessed Bays — Zero Flat Sticker Front!)
   * Solid paneled back, fluted side stiles, molded baseboard plinth, multi-tiered cornice crown with dentils,
   * 5 true 3D recessed shelves, InstancedMesh 3D hardcover leather books (varied depths/heights/leaning/stacked)
   * with gilded spine ribs, plus curated library curios (parchment scrolls, brass candlestick & crystal bookend)!
   */
  function createBookshelf(tracker, { width = 2.6, height = 4.6, depth = 0.65 } = {}) {
    const g = new THREE.Group();
    const W = Math.max(1.0, Number(width) || 2.6);
    const H = Math.max(1.4, Number(height) || 4.6);
    const D = Math.max(0.30, Number(depth) || 0.65);
    const rng = makeHelperRng(Math.round(W * 137 + H * 251 + D * 97));

    const oakPbr = resolveWoodPbr('dark');
    const oakMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x523320,
      map: oakPbr.map,
      normalMap: oakPbr.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: oakPbr.roughnessMap,
      roughness: 0.72,
      metalness: 0.04,
    }));
    const backOakMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2e1c11,
      map: oakPbr.map,
      roughness: 0.85,
    }));
    const bookLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      normalMap: worldTex?.normals?.tapestry || oakPbr.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.64,
      metalness: 0.06,
    }));
    const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3bf67,
      roughness: 0.30,
      metalness: 0.86,
    }));
    const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4e8cc,
      roughness: 0.82,
    }));

    const carcassGeos = [];
    const sideThick = Math.min(0.11, W * 0.045);
    const plinthH = Math.min(0.22, H * 0.065);
    const crownH = Math.min(0.24, H * 0.07);
    const innerW = W - sideThick * 2;
    const innerBottomY = plinthH;
    const innerTopY = H - crownH * 0.65;
    const shelfCount = 5;
    const shelfThick = 0.038;
    const bayH = (innerTopY - innerBottomY) / shelfCount;

    // 1. Solid Recessed Paneled Backboard
    const backPanel = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(W - 0.04, H - 0.06, 0.045)),
      backOakMat
    );
    backPanel.position.set(0, H * 0.5, -D * 0.5 + 0.025);
    g.add(backPanel);

    // 2. Thick Side Stiles + Front Fluted Pilaster Strips + Baseboard Plinth + Multi-Tiered Cornice Crown
    for (const side of [-1, 1]) {
      const sx = side * (W * 0.5 - sideThick * 0.5);
      const sideBoard = new THREE.BoxGeometry(sideThick, H - plinthH, D);
      sideBoard.translate(sx, plinthH + (H - plinthH) * 0.5, 0);
      carcassGeos.push(sideBoard);

      // Decorative front pilaster molding framing the cabinet edges
      const stile = new THREE.BoxGeometry(sideThick * 1.16, H - plinthH - crownH * 0.4, 0.042);
      stile.translate(sx, plinthH + (H - plinthH - crownH * 0.4) * 0.5, D * 0.5 + 0.014);
      carcassGeos.push(stile);
    }

    // Stepped molded baseboard plinth
    const plinthMain = new THREE.BoxGeometry(W + 0.08, plinthH, D + 0.06);
    plinthMain.translate(0, plinthH * 0.5, 0.02);
    carcassGeos.push(plinthMain);
    const plinthTrim = new THREE.BoxGeometry(W + 0.12, plinthH * 0.35, D + 0.09);
    plinthTrim.translate(0, plinthH * 0.175, 0.03);
    carcassGeos.push(plinthTrim);

    // Multi-tiered overhanging carved cornice crown + dentil frieze blocks
    const friezeBar = new THREE.BoxGeometry(W + 0.04, crownH * 0.55, D + 0.05);
    friezeBar.translate(0, H - crownH * 0.30, 0.02);
    carcassGeos.push(friezeBar);

    const midCrown = new THREE.BoxGeometry(W + 0.14, crownH * 0.38, D + 0.11);
    midCrown.translate(0, H + crownH * 0.10, 0.05);
    carcassGeos.push(midCrown);

    const topCrown = new THREE.BoxGeometry(W + 0.24, crownH * 0.44, D + 0.17);
    topCrown.translate(0, H + crownH * 0.46, 0.08);
    carcassGeos.push(topCrown);

    // Carved dentil teeth along upper cornice underside
    const dentils = Math.max(8, Math.floor(W * 7));
    for (let d = 0; d < dentils; d++) {
      const dx = ((d + 0.5) / dentils - 0.5) * (W - 0.08);
      const dent = new THREE.BoxGeometry(0.042, 0.048, 0.042);
      dent.translate(dx, H - crownH * 0.05, D * 0.5 + 0.04);
      carcassGeos.push(dent);
    }

    // 5 True 3D Recessed Shelves with rounded bullnose front lips
    for (let s = 0; s < shelfCount; s++) {
      const sy = innerBottomY + s * bayH;
      if (s > 0) {
        const shelf = new THREE.BoxGeometry(innerW + 0.02, shelfThick, D - 0.06);
        shelf.translate(0, sy, -0.01);
        carcassGeos.push(shelf);
        // Subtle bullnose lip along shelf front
        const lip = new THREE.CylinderGeometry(shelfThick * 0.52, shelfThick * 0.52, innerW, 6);
        lip.rotateZ(Math.PI * 0.5);
        lip.translate(0, sy, D * 0.5 - 0.035);
        carcassGeos.push(lip);
      }
    }

    const carcassMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(carcassGeos)), oakMat);
    carcassMesh.castShadow = true;
    carcassMesh.receiveShadow = true;
    g.add(carcassMesh);

    // 3. 3D Solid Hardcover Book Array + Gilded Spine Bands (InstancedMesh Batched!)
    const bookPalette = [
      0x7c1d24, 0x1d3b7a, 0x1c4e32, 0x6b3a1d, 0x4b246e,
      0x2c3c52, 0x8f3e1b, 0x204792, 0x5c2036, 0x7a5c28,
      0x344a38, 0x9c8662,
    ];
    const bookPlacements = []; // { x, y, z, w, h, d, rz, col }
    const goldBandPlacements = []; // { x, y, z, w, h, d, rz }
    const curioScrollGeos = [];
    const curioGoldGeos = [];

    const maxBookD = Math.max(0.16, D - 0.14);
    const spineFrontZ = D * 0.5 - 0.065;

    for (let s = 0; s < shelfCount; s++) {
      const shelfTopY = innerBottomY + s * bayH + (s === 0 ? 0.0 : shelfThick * 0.5);
      const clearH = bayH - shelfThick - 0.04;
      let cursorX = -innerW * 0.5 + 0.035;
      const maxX = innerW * 0.5 - 0.035;

      // Choose 1 special accent pocket per shelf (leaning gap, horizontal stack, scroll bundle, or candlestick)
      const specialMode = (s + Math.floor(rng() * 2)) % 4;
      const specialAt = -innerW * 0.25 + rng() * (innerW * 0.5);
      let didSpecial = false;

      while (cursorX < maxX - 0.06) {
        // Trigger curated accent pocket once near specialAt
        if (!didSpecial && cursorX > specialAt && cursorX < maxX - 0.34) {
          didSpecial = true;
          if (specialMode === 0) {
            // 1-2 angled leaning books propped cleanly against previous row
            const lh = clearH * (0.72 + rng() * 0.14);
            const lw = 0.042 + rng() * 0.018;
            const ld = maxBookD * (0.74 + rng() * 0.14);
            const leanAng = -0.26 - rng() * 0.12;
            const colHex = bookPalette[Math.floor(rng() * bookPalette.length)];
            bookPlacements.push({
              x: cursorX + lw * 0.5 + Math.sin(Math.abs(leanAng)) * lh * 0.5,
              y: shelfTopY + Math.cos(leanAng) * lh * 0.5,
              z: spineFrontZ - ld * 0.5 - 0.02,
              w: lw, h: lh, d: ld, rz: leanAng, col: colHex,
            });
            cursorX += lw + Math.sin(Math.abs(leanAng)) * lh + 0.12;
            continue;
          } else if (specialMode === 1) {
            // Horizontal stack of 3 folio volumes lying flat
            const stackW = Math.min(0.28, maxX - cursorX - 0.06);
            let syAcc = shelfTopY;
            for (let k = 0; k < 3; k++) {
              const fh = 0.040 + rng() * 0.016;
              const fw = stackW * (0.98 - k * 0.06);
              const fd = maxBookD * (0.82 - k * 0.05);
              bookPlacements.push({
                x: cursorX + stackW * 0.5,
                y: syAcc + fh * 0.5,
                z: spineFrontZ - fd * 0.5 - 0.015,
                w: fw, h: fh, d: fd, rz: 0,
                col: bookPalette[Math.floor(rng() * bookPalette.length)],
              });
              syAcc += fh;
            }
            cursorX += stackW + 0.06;
            continue;
          } else if (specialMode === 2) {
            // Tied rolled parchment scroll trio nestled inside the shelf bay
            const scX = cursorX + 0.12;
            const scLen = Math.min(maxBookD * 0.86, 0.34);
            [[0, 0.03], [0.062, 0.03], [0.031, 0.082]].forEach(([ox, oy]) => {
              const scCyl = new THREE.CylinderGeometry(0.028, 0.028, scLen, 8);
              scCyl.rotateX(Math.PI * 0.5);
              scCyl.translate(scX + ox, shelfTopY + oy, spineFrontZ - scLen * 0.5 - 0.02);
              curioScrollGeos.push(scCyl);
              const tie = new THREE.TorusGeometry(0.030, 0.005, 5, 10);
              tie.translate(scX + ox, shelfTopY + oy, spineFrontZ - 0.08);
              curioGoldGeos.push(tie);
            });
            cursorX += 0.25;
            continue;
          } else {
            // Small antique brass library candlestick + wax taper in an open bay niche
            const cx = cursorX + 0.12;
            const cz = spineFrontZ - maxBookD * 0.35;
            const base = new THREE.CylinderGeometry(0.028, 0.068, 0.04, 10);
            base.translate(cx, shelfTopY + 0.02, cz);
            const stem = new THREE.CylinderGeometry(0.014, 0.018, Math.min(0.16, clearH * 0.32), 8);
            stem.translate(cx, shelfTopY + 0.04 + Math.min(0.08, clearH * 0.16), cz);
            const cup = new THREE.CylinderGeometry(0.036, 0.018, 0.028, 8);
            cup.translate(cx, shelfTopY + 0.04 + Math.min(0.16, clearH * 0.32), cz);
            curioGoldGeos.push(base, stem, cup);
            const taperH = Math.min(0.14, clearH * 0.26);
            const taper = new THREE.CylinderGeometry(0.014, 0.016, taperH, 8);
            taper.translate(cx, shelfTopY + 0.05 + Math.min(0.16, clearH * 0.32) + taperH * 0.5, cz);
            curioScrollGeos.push(taper);
            cursorX += 0.25;
            continue;
          }
        }

        // Standard vertical leather-bound 3D hardcover volume
        const bw = 0.034 + rng() * 0.034;
        if (cursorX + bw > maxX) break;
        const bh = clearH * (0.64 + rng() * 0.26);
        const bd = maxBookD * (0.68 + rng() * 0.22);
        const recessJitter = rng() * 0.045;
        const colHex = bookPalette[Math.floor(rng() * bookPalette.length)];
        const bx = cursorX + bw * 0.5;
        const by = shelfTopY + bh * 0.5;
        const bz = spineFrontZ - bd * 0.5 - recessJitter;

        bookPlacements.push({ x: bx, y: by, z: bz, w: bw * 0.94, h: bh, d: bd, rz: 0, col: colHex });

        // Gilded horizontal spine tooling ribs on ~65% of standing books
        if (rng() < 0.68) {
          const spZ = bz + bd * 0.5 + 0.002;
          goldBandPlacements.push({ x: bx, y: shelfTopY + bh * 0.80, z: spZ, w: bw * 0.86, h: 0.012, d: 0.006, rz: 0 });
          goldBandPlacements.push({ x: bx, y: shelfTopY + bh * 0.22, z: spZ, w: bw * 0.86, h: 0.012, d: 0.006, rz: 0 });
        }

        cursorX += bw + (rng() > 0.92 ? 0.025 : 0.004);
      }
    }

    const unitBoxGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 1));
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();

    if (bookPlacements.length > 0) {
      const bookInst = new THREE.InstancedMesh(unitBoxGeo, bookLeatherMat, bookPlacements.length);
      bookInst.castShadow = true;
      bookInst.receiveShadow = true;
      for (let i = 0; i < bookPlacements.length; i++) {
        const b = bookPlacements[i];
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, 0, b.rz);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        bookInst.setMatrixAt(i, dummy.matrix);
        tmpCol.setHex(b.col).offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * 0.06);
        bookInst.setColorAt(i, tmpCol);
      }
      bookInst.instanceMatrix.needsUpdate = true;
      if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
      g.add(bookInst);
    }

    if (goldBandPlacements.length > 0) {
      const bandInst = new THREE.InstancedMesh(unitBoxGeo, goldMat, goldBandPlacements.length);
      for (let i = 0; i < goldBandPlacements.length; i++) {
        const b = goldBandPlacements[i];
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, 0, b.rz);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        bandInst.setMatrixAt(i, dummy.matrix);
      }
      bandInst.instanceMatrix.needsUpdate = true;
      g.add(bandInst);
    }

    if (curioScrollGeos.length > 0) {
      g.add(new THREE.Mesh(tracker.geo(mergeIndexedGeometries(curioScrollGeos)), parchmentMat));
    }
    if (curioGoldGeos.length > 0) {
      g.add(new THREE.Mesh(tracker.geo(mergeIndexedGeometries(curioGoldGeos)), goldMat));
    }

    return g;
  }

  /**
   * Multi-Faceted Starfrost Crystal Cluster (Snow-Porcelain / Ice Cyan Signature Motif)
   * 9 true hexagonal-prism + asymmetrically cleaved rhombohedral-tip crystals radiating from
   * a faceted frost-dusted mother-rock base, mounted with texLib?.iceCrystal PBR maps,
   * clearcoat glass sheen & delicate inner star-core micro-glow!
   */
  function createCrystalCluster(tracker, { scale = 1.0, color = 0x7dd3fc, emissive = 0x0284c7 } = {}) {
    const g = new THREE.Group();
    const sc = Math.max(0.08, Number(scale) || 1.0);

    const iceTex = texLib?.iceCrystal || null;
    const mat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color,
      emissive,
      emissiveMap: iceTex?.emissiveMap || null,
      emissiveIntensity: 0.58,
      normalMap: iceTex?.normalMap || null,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: iceTex?.roughnessMap || null,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      ior: 1.48,
      transparent: true,
      opacity: 0.86,
    }));

    // 1. Angular Frost-Dusted Mother-Rock Base (so crystals erupt naturally from crystalline bedrock)
    const stonePbr = resolveStonePbr('ashlar');
    const rockCol = new THREE.Color(color).lerp(new THREE.Color(0x3a4d66), 0.72);
    const rockMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: rockCol,
      normalMap: stonePbr.normalMap,
      roughnessMap: stonePbr.roughnessMap,
      roughness: 0.78,
      metalness: 0.08,
      flatShading: true,
    }));
    const rockGeos = [];
    [
      [0, 0.08, 0, 0.44, 0.22, 0.40, 0.2],
      [-0.24, 0.06, 0.16, 0.28, 0.16, 0.26, 1.1],
      [0.26, 0.07, -0.12, 0.30, 0.18, 0.28, 2.3],
    ].forEach(([rx, ry, rz, sx, sy, sz, rotY]) => {
      const rk = new THREE.DodecahedronGeometry(1.0, 0);
      rk.scale(sx * sc, sy * sc, sz * sc);
      rk.rotateY(rotY);
      rk.translate(rx * sc, ry * sc, rz * sc);
      rockGeos.push(rk);
    });
    const rockMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(rockGeos)), rockMat);
    rockMesh.receiveShadow = true;
    g.add(rockMesh);

    // 2. 9 Radiating True Hexagonal-Prism + Asymmetrically Cleaved Pyramid Starfrost Crystals
    // [x, y, z, radius, shaftH, tipH, rx, ry, rz, asymX, asymZ]
    const crystalSpecs = [
      [0.00, 0.06, 0.00, 0.22, 1.28, 0.56, 0.04, 0.18, -0.05, 0.035, -0.025],   // Central hero spire
      [-0.24, 0.05, 0.12, 0.16, 0.94, 0.42, 0.20, 0.85, 0.28, -0.028, 0.020],   // Tall secondary L
      [0.25, 0.05, -0.08, 0.17, 1.02, 0.44, -0.16, 1.62, -0.25, 0.030, 0.022],  // Tall secondary R
      [0.06, 0.04, 0.24, 0.14, 0.72, 0.34, 0.34, 2.40, 0.08, -0.020, -0.024],   // Medium front
      [-0.14, 0.04, -0.22, 0.14, 0.78, 0.36, -0.32, 3.15, 0.16, 0.022, -0.018], // Medium rear-L
      [0.22, 0.04, 0.20, 0.12, 0.58, 0.28, 0.38, 4.10, -0.34, 0.018, 0.022],    // Medium front-R
      [-0.34, 0.03, -0.08, 0.11, 0.48, 0.24, -0.18, 5.05, 0.48, -0.016, 0.014], // Outer basal shard L
      [0.34, 0.03, -0.22, 0.10, 0.46, 0.22, -0.44, 0.62, -0.42, 0.015, -0.015], // Outer basal shard R
      [-0.08, 0.03, 0.34, 0.09, 0.38, 0.20, 0.56, 1.95, 0.12, -0.014, 0.012],   // Low outer front shard
    ];

    const spireGeos = [];
    const coreGeos = [];
    const rotMat = new THREE.Matrix4();
    const euler = new THREE.Euler();

    crystalSpecs.forEach(([x, y, z, r, sH, tH, rx, ry, rz, ax, az], idx) => {
      const cGeo = buildHexCrystalGeo(r * sc, sH * sc, tH * sc, ax * sc, az * sc);
      euler.set(rx, ry, rz);
      rotMat.makeRotationFromEuler(euler);
      cGeo.applyMatrix4(rotMat);
      cGeo.translate(x * sc, y * sc, z * sc);
      spireGeos.push(cGeo);

      // Luminous slender inner star-core filament embedded inside the 3 largest crystals
      if (idx < 3) {
        const innerGeo = buildHexCrystalGeo(r * 0.34 * sc, sH * 0.68 * sc, tH * 0.62 * sc, ax * 0.3 * sc, az * 0.3 * sc);
        innerGeo.applyMatrix4(rotMat);
        innerGeo.translate(x * sc, (y + 0.16) * sc, z * sc);
        coreGeos.push(innerGeo);
      }
    });

    const crystalMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(spireGeos)), mat);
    crystalMesh.castShadow = true;
    crystalMesh.receiveShadow = true;
    g.add(crystalMesh);

    // 3. Delicate Internal Star-Core Micro-Glow + Soft Heart Sparkle
    const coreCol = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.58);
    const coreMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: coreCol,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    g.add(new THREE.Mesh(tracker.geo(mergeIndexedGeometries(coreGeos)), coreMat));

    const glowTex = typeof worldTex?.glowDisc === 'function' ? worldTex.glowDisc() : null;
    if (glowTex) {
      const heartMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: coreCol,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const heartSp = new THREE.Sprite(heartMat);
      heartSp.position.set(0, 0.72 * sc, 0);
      heartSp.scale.set(1.15 * sc, 1.45 * sc, 1);
      g.add(heartSp);
    }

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

  // Paired 256x256 lush botanical grass + tri-color glowing wildflower stamen textures (cached globally)
  function getWildflowerMeadowTexPair(grassHex = '#3f7d3a', flowerColors = [0xfef08a, 0x93c5fd, 0xffffff]) {
    const customAccent = Array.isArray(flowerColors) && flowerColors.length
      ? '#' + new THREE.Color(flowerColors[0]).getHexString()
      : '#fde047';
    const keyBase = `wf_meadow_v2_${grassHex}_${customAccent}`;

    // Build deterministic botanical layout shared between albedo & blossom-glow mask
    const seed = keyBase.split('').reduce((acc, ch) => ((acc * 31) + ch.charCodeAt(0)) | 0, 7919);
    const rng = makeHelperRng(Math.abs(seed) + 137);
    const grassCol = new THREE.Color(grassHex);
    const rootColHex = '#' + grassCol.clone().multiplyScalar(0.42).getHexString();
    const tipColHex = '#' + grassCol.clone().lerp(new THREE.Color(0x9bd17a), 0.54).getHexString();
    const midDarkHex = '#' + grassCol.clone().multiplyScalar(0.76).getHexString();

    const blades = [];
    for (let i = 0; i < 28; i++) {
      const frac = i / 27;
      const bx = 26 + frac * 204 + (rng() - 0.5) * 14;
      const arch = (bx - 128) * (0.36 + rng() * 0.28) + (rng() - 0.5) * 34;
      const tipX = Math.max(12, Math.min(244, bx + arch));
      const tipY = 38 + rng() * 116;
      const cpX = (bx + tipX) * 0.5 + (rng() - 0.5) * 18;
      const cpY = (254 + tipY) * 0.46;
      const width = 4.2 + rng() * 4.4;
      const back = i % 3 === 0;
      blades.push({ bx, tipX, tipY, cpX, cpY, width, back });
    }

    // Tri-color signature wildflower stamens: warm golden, alpine ice-blue, snow-white (+ optional scene accent)
    const triSpecies = [
      { petal: '#fde047', stamen: '#fffef0', glow: '#ffe97a' }, // 金黄
      { petal: '#7dd3fc', stamen: '#f0f9ff', glow: '#8be2ff' }, // 冰蓝
      { petal: '#f8fafc', stamen: '#fef08a', glow: '#f2f9ff' }, // 雪白
      { petal: customAccent, stamen: '#fffbeb', glow: customAccent },
    ];
    const blossoms = [];
    for (let f = 0; f < 11; f++) {
      const spIdx = f < 9 ? (f % 3) : (f === 9 ? 3 : (f % 3));
      const sp = triSpecies[spIdx];
      const fx = 30 + rng() * 196;
      const fy = 40 + rng() * 116;
      const pr = 6.2 + rng() * 5.2;
      const petals = 5 + (f % 2);
      const rot = rng() * Math.PI * 2;
      blossoms.push({ fx, fy, pr, petals, rot, sp });
    }
    const microBuds = [];
    for (let b = 0; b < 10; b++) {
      const sp = triSpecies[b % 3];
      microBuds.push({
        x: 28 + rng() * 200,
        y: 36 + rng() * 124,
        r: 2.2 + rng() * 2.2,
        sp,
      });
    }

    const albedo = getSharedCanvasTex(keyBase + '_alb', 256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);

      // Draw soft shadowed back blades first, then bright foreground blades
      for (let pass = 0; pass < 2; pass++) {
        for (const bl of blades) {
          if ((pass === 0) !== bl.back) continue;
          const grad = ctx.createLinearGradient(bl.bx, h, bl.tipX, bl.tipY);
          grad.addColorStop(0.0, rootColHex);
          grad.addColorStop(0.52, bl.back ? midDarkHex : grassHex);
          grad.addColorStop(1.0, bl.back ? grassHex : tipColHex);
          ctx.strokeStyle = grad;
          ctx.lineWidth = bl.width;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bl.bx, h);
          ctx.quadraticCurveTo(bl.cpX, bl.cpY, bl.tipX, bl.tipY);
          ctx.stroke();
        }
      }

      // Slender stems & delicate tri-color wildflower blossoms
      for (const fl of blossoms) {
        ctx.strokeStyle = grassHex;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(fl.fx + (128 - fl.fx) * 0.18, h);
        ctx.quadraticCurveTo(fl.fx, (h + fl.fy) * 0.56, fl.fx, fl.fy);
        ctx.stroke();

        ctx.fillStyle = fl.sp.petal;
        for (let p = 0; p < fl.petals; p++) {
          const a = fl.rot + (p / fl.petals) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(
            fl.fx + Math.cos(a) * fl.pr * 0.64,
            fl.fy + Math.sin(a) * fl.pr * 0.64,
            fl.pr * 0.56,
            fl.pr * 0.36,
            a,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        ctx.fillStyle = fl.sp.stamen;
        ctx.beginPath();
        ctx.arc(fl.fx, fl.fy, fl.pr * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fine pollen buds & tiny star-florets
      for (const bd of microBuds) {
        ctx.fillStyle = bd.sp.petal;
        ctx.beginPath();
        ctx.arc(bd.x, bd.y, bd.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bd.sp.stamen;
        ctx.beginPath();
        ctx.arc(bd.x, bd.y, bd.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }, { srgb: true });

    const glowMask = getSharedCanvasTex(keyBase + '_glow', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      // Soft radial bioluminescent halo strictly around flower blossoms & stamens (zero grass bleed!)
      for (const fl of blossoms) {
        const g = ctx.createRadialGradient(fl.fx, fl.fy, fl.pr * 0.1, fl.fx, fl.fy, fl.pr * 1.35);
        g.addColorStop(0.0, fl.sp.stamen);
        g.addColorStop(0.38, fl.sp.glow);
        g.addColorStop(1.0, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fl.fx, fl.fy, fl.pr * 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const bd of microBuds) {
        const g = ctx.createRadialGradient(bd.x, bd.y, 0.4, bd.x, bd.y, bd.r * 2.2);
        g.addColorStop(0.0, bd.sp.stamen);
        g.addColorStop(0.45, bd.sp.glow);
        g.addColorStop(1.0, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bd.x, bd.y, bd.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }, { srgb: true, linear: true });

    return { albedo, glowMask };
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
   * 10. Organic Irregular High-Clearcoat Wet Puddle Mirror + Stretched Warm Streetlamp Reflections & Raindrop Ripples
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
      lampColor = 0xffb347,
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

    const puddleUniforms = {
      uTime: { value: 0 },
      uDusk: { value: 0 },
      uNight: { value: 0 },
      uRain: { value: alwaysRipple ? 0.55 : 0 },
      uSeed: { value: ((Math.abs(Number(seed) || 1) % 97) * 0.37) },
      uLampColor: { value: new THREE.Color(lampColor) },
      uSkyReflectColor: { value: new THREE.Color(0xa6ccf8) },
    };

    const puddleMat = scope.mat(new THREE.MeshPhysicalMaterial({
      map: getPuddleSheenTex(),
      color: new THREE.Color(color),
      roughness: 0.035,
      metalness: 0.20,
      clearcoat: 1.0,
      clearcoatRoughness: 0.025,
      reflectivity: 1.0,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    puddleMat.customProgramCacheKey = () => 'w3d_wet_puddle_mirror_cinema_v2';
    puddleMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = puddleUniforms.uTime;
      shader.uniforms.uDusk = puddleUniforms.uDusk;
      shader.uniforms.uNight = puddleUniforms.uNight;
      shader.uniforms.uRain = puddleUniforms.uRain;
      shader.uniforms.uSeed = puddleUniforms.uSeed;
      shader.uniforms.uLampColor = puddleUniforms.uLampColor;
      shader.uniforms.uSkyReflectColor = puddleUniforms.uSkyReflectColor;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          varying vec2 vPuddleUv;
          varying vec3 vPuddleWorldPos;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          vPuddleUv = uv;
          vPuddleWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uTime;
          uniform float uDusk;
          uniform float uNight;
          uniform float uRain;
          uniform float uSeed;
          uniform vec3 uLampColor;
          uniform vec3 uSkyReflectColor;
          varying vec2 vPuddleUv;
          varying vec3 vPuddleWorldPos;
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          #include <emissivemap_fragment>
          vec3 pView = normalize(cameraPosition - vPuddleWorldPos);
          float pFresnel = 0.20 + 0.80 * pow(1.0 - clamp(pView.y, 0.0, 1.0), 2.5);
          vec2 wp = vPuddleWorldPos.xz;

          // Analytic surface micro-ripples amplified by active rainfall
          float ripAmp = 0.055 + uRain * 0.165;
          float w1 = sin(wp.x * 6.4 + wp.y * 2.9 + uTime * 2.4 + uSeed);
          float w2 = cos(wp.x * 3.8 - wp.y * 8.4 - uTime * 3.1 - uSeed * 1.7);
          float nx = (w1 * 0.60 + w2 * 0.40) * ripAmp;
          float nz = (w2 * 0.65 - w1 * 0.35) * ripAmp;

          // Vertically (view-ray Z) stretched warm golden streetlamp reflection ribbons with live camera parallax
          float px = wp.x - pView.x * 1.35 + nx * 1.15;
          float colA = pow(0.5 + 0.5 * cos(px * 0.92 + 0.55 + uSeed * 0.5), 11.0);
          float colB = pow(0.5 + 0.5 * cos(px * 1.62 - 1.25 - uSeed * 0.3), 15.0) * 0.78;
          float localCenter = exp(-pow((vPuddleUv.x - 0.5 + nx * 0.24) * 4.3, 2.0)) * 0.66;
          float lampCols = clamp(colA + colB + localCenter, 0.0, 1.38);

          // Horizontal ripple-sliced liquid shimmer bands along Z
          float bandA = 0.5 + 0.5 * sin(wp.y * 9.6 - uTime * 3.2 + nz * 11.0);
          float bandB = 0.5 + 0.5 * cos(wp.y * 17.2 + uTime * 4.1 - nx * 13.0);
          float liquidShimmer = smoothstep(0.16, 0.92, bandA * 0.62 + bandB * 0.46);
          float hotGlint = pow(max(0.0, bandA * bandB), 2.7) * 1.22;

          float nightDusk = clamp(uDusk * 0.88 + uNight * 1.15, 0.0, 1.22);
          float rainBoost = clamp(uRain * 0.90, 0.0, 1.0);
          float warmMask = clamp(nightDusk * (0.76 + rainBoost * 0.58) + rainBoost * 0.34, 0.0, 1.50);

          vec3 warmCore = mix(uLampColor, vec3(1.0, 0.96, 0.80), clamp(hotGlint * 0.68, 0.0, 0.84));
          vec3 lampRefl = warmCore * lampCols * (0.48 * liquidShimmer + hotGlint * 0.86) * pFresnel * warmMask;
          vec3 skySheen = uSkyReflectColor * pFresnel * (0.14 + rainBoost * 0.26 + nightDusk * 0.14) * (0.74 + 0.26 * liquidShimmer);

          // Fine concentric raindrop sparkle right inside shader during rain
          float dropSparkle = 0.0;
          if (uRain > 0.05) {
            vec2 rCell = wp * 1.48;
            vec2 rId = floor(rCell);
            vec2 rG = fract(rCell) - 0.5;
            float rPh = fract(uTime * 1.55 + fract(sin(dot(rId, vec2(12.9898, 78.233))) * 43758.5453));
            float rRing = smoothstep(0.055, 0.0, abs(length(rG) - rPh * 0.44)) * (1.0 - rPh);
            dropSparkle = rRing * uRain * 0.50;
          }

          // Soft radial taper near organic puddle rim
          float rimFade = smoothstep(0.54, 0.24, length(vPuddleUv - vec2(0.5)));
          totalEmissiveRadiance += (lampRefl + skySheen + mix(uSkyReflectColor, warmCore, 0.48 * warmMask) * dropSparkle) * (0.35 + 0.65 * rimFade);
          `
        );
    };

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
    const skyDayCol = new THREE.Color(0xa6ccf8);
    const skyDuskCol = new THREE.Color(0xe8a484);
    const skyNightCol = new THREE.Color(0x5280c8);
    const lampDuskCol = new THREE.Color(lampColor);
    const lampNightCol = new THREE.Color(0xffc966);
    const tmpSky = new THREE.Color();
    const tmpLamp = new THREE.Color();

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
      const w = resolveTimeWeights(env);
      const rain = env && typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
      const activeRain = alwaysRipple ? Math.max(0.55, rain) : rain;

      puddleUniforms.uTime.value = typeof elapsed === 'number' ? elapsed : 0;
      puddleUniforms.uDusk.value = w.dusk;
      puddleUniforms.uNight.value = w.night;
      puddleUniforms.uRain.value = activeRain;

      tmpSky.copy(skyDayCol).lerp(skyDuskCol, w.dusk).lerp(skyNightCol, w.night);
      puddleUniforms.uSkyReflectColor.value.copy(tmpSky);
      tmpLamp.copy(lampDuskCol).lerp(lampNightCol, w.night * 0.65);
      puddleUniforms.uLampColor.value.copy(tmpLamp);
      dampRimMat.opacity = 0.22 + activeRain * 0.20 + (w.dusk + w.night) * 0.05;

      if (env) {
        const c = baseCol.clone();
        if (env.duskFactor > 0.01) c.lerp(duskCol, env.duskFactor * 0.45);
        if (env.nightFactor > 0.01) c.lerp(nightCol, env.nightFactor * 0.52);
        puddleMat.color.copy(c);
      }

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
   * 10b. Global Rain / Night Wet Cobblestone Sheen & Stretched Streetlamp Reflection Overlay
   * Lightweight single-quad custom GLSL water-film layer over outdoor plazas (y = 0.016).
   * Automatically hides on clear sunny days (uWetness = 0) and blooms into organic wet puddles,
   * dark damp paver grout, multi-lamp amber vertical reflections, camera parallax, and rain micro-ripples
   * during rain, storms, or dusk/night waterfront scenes.
   */
  function createWetGroundSheenOverlay(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      width = 44,
      depth = 18,
      y = 0.016,
      x = 0,
      z = 0,
      waterfront = false,
      alwaysWet = false,
      baseWetness = 0.0,
      brickScale = 1.35,
      lampCount = 5,
      lampPositions = null,
      lampColor = 0xffae45,
      seed = 1,
      opacity = 0.92,
    } = opts;

    const resolvedWidth = (typeof opts.minX === 'number' && typeof opts.maxX === 'number')
      ? Math.max(1, opts.maxX - opts.minX)
      : Math.max(1, Number(width) || 44);
    const resolvedDepth = (typeof opts.minZ === 'number' && typeof opts.maxZ === 'number')
      ? Math.max(1, opts.maxZ - opts.minZ)
      : Math.max(1, Number(opts.depth ?? opts.length ?? depth) || 18);
    const resolvedX = typeof opts.centerX === 'number'
      ? opts.centerX
      : ((typeof opts.minX === 'number' && typeof opts.maxX === 'number')
        ? (opts.minX + opts.maxX) * 0.5
        : (Number(x) || 0));
    const resolvedZ = typeof opts.centerZ === 'number'
      ? opts.centerZ
      : ((typeof opts.minZ === 'number' && typeof opts.maxZ === 'number')
        ? (opts.minZ + opts.maxZ) * 0.5
        : (Number(z) || 0));

    // Prepare up to 6 world-X amber streetlamp reflection anchors
    const lampXs = [0, 0, 0, 0, 0, 0];
    let activeLampCount = 0;
    if (Array.isArray(lampPositions) && lampPositions.length > 0) {
      activeLampCount = Math.min(6, lampPositions.length);
      for (let i = 0; i < activeLampCount; i++) {
        lampXs[i] = Number(lampPositions[i]) || 0;
      }
    } else {
      activeLampCount = Math.max(1, Math.min(6, Math.round(Number(lampCount) || 5)));
      const span = resolvedWidth * 0.78;
      for (let i = 0; i < activeLampCount; i++) {
        const frac = activeLampCount === 1 ? 0.5 : i / (activeLampCount - 1);
        lampXs[i] = resolvedX - span * 0.5 + frac * span;
      }
    }

    const g = new THREE.Group();
    const geo = scope.geo(new THREE.PlaneGeometry(resolvedWidth, resolvedDepth, 1, 1));
    geo.rotateX(-Math.PI * 0.5);

    const initWet = alwaysWet ? Math.max(0.78, Number(baseWetness) || 0) : Math.max(0, Math.min(1, Number(baseWetness) || 0));
    const mat = scope.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uWetness: { value: initWet },
        uRain: { value: 0 },
        uDusk: { value: 0 },
        uNight: { value: 0 },
        uLightning: { value: 0 },
        uOpacity: { value: Math.max(0, Math.min(1, Number(opacity) || 0.92)) },
        uBrickScale: { value: Math.max(0.35, Number(brickScale) || 1.35) },
        uSeed: { value: ((Math.abs(Number(seed) || 1) % 113) * 0.41) + 1.3 },
        uSkyTint: { value: new THREE.Color(0x9bc4f6) },
        uLampColor: { value: new THREE.Color(lampColor) },
        uLampCount: { value: activeLampCount },
        uLampXs: { value: lampXs },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uWetness;
        uniform float uRain;
        uniform float uDusk;
        uniform float uNight;
        uniform float uLightning;
        uniform float uOpacity;
        uniform float uBrickScale;
        uniform float uSeed;
        uniform vec3 uSkyTint;
        uniform vec3 uLampColor;
        uniform float uLampCount;
        uniform float uLampXs[6];
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm2(vec2 p) {
          return vnoise(p) * 0.65 + vnoise(p * 2.13 + vec2(13.7, 7.3)) * 0.35;
        }

        void main() {
          if (uWetness <= 0.005) discard;

          // Soft perimeter fade so overlay never shows hard rectangular seams on ground planes
          float edgeFade =
            smoothstep(0.0, 0.08, vUv.x) *
            smoothstep(0.0, 0.08, 1.0 - vUv.x) *
            smoothstep(0.0, 0.10, vUv.y) *
            smoothstep(0.0, 0.10, 1.0 - vUv.y);
          if (edgeFade <= 0.001) discard;

          vec2 wp = vWorldPos.xz;

          // 1. Organic patchy water-film & puddle basin mask
          float nMacro = fbm2(wp * 0.26 + vec2(uSeed, uSeed * 0.61));
          float nMeso = vnoise(wp * 0.94 - vec2(uSeed * 1.37, 2.31));
          float puddleField = nMacro * 0.70 + nMeso * 0.30;
          float puddleMask = smoothstep(0.68 - uWetness * 0.48, 0.88 - uWetness * 0.32, puddleField);
          float dampFilm = clamp(uWetness * (0.48 + 0.52 * nMeso), 0.0, 1.0);

          // 2. Wet ashlar / cobblestone brick grout darkening & stone bevel variance
          vec2 brickUv = wp * uBrickScale;
          float row = floor(brickUv.y);
          brickUv.x += mod(row, 2.0) * 0.5;
          vec2 bCell = fract(brickUv);
          float groutDist = min(min(bCell.x, 1.0 - bCell.x), min(bCell.y, 1.0 - bCell.y));
          float grout = 1.0 - smoothstep(0.032, 0.095, groutDist);
          float brickVar = hash21(floor(brickUv) + vec2(row * 0.13, 1.7));
          float wetDarken = (0.32 + 0.42 * grout + 0.14 * brickVar) * dampFilm;

          // 3. Live camera view vector, parallax & grazing Fresnel water-film sheen
          vec3 V = normalize(cameraPosition - vWorldPos);
          float fresnel = 0.14 + 0.86 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.65);

          // Subtle rain & stone micro-normal ripples
          float ripAmp = 0.05 + uRain * 0.18;
          float rw1 = sin(wp.x * 5.8 + wp.y * 3.1 + uTime * 2.5 + uSeed);
          float rw2 = cos(wp.x * 3.6 - wp.y * 7.9 - uTime * 3.3);
          float ripNx = (rw1 * 0.6 + rw2 * 0.4) * ripAmp;
          float ripNz = (rw2 * 0.65 - rw1 * 0.35) * ripAmp;
          float stoneTilt = (brickVar - 0.5) * 0.24 * (1.0 - puddleMask * 0.80);

          // 4. Multi-group warm amber streetlamp vertically-stretched reflections
          float warmActive = clamp(uDusk * 0.94 + uNight * 1.18 + uRain * 0.38 + uLightning * 0.35, 0.0, 1.45);
          float bandA = 0.5 + 0.5 * sin(wp.y * 8.8 - uTime * 3.0 + ripNz * 10.5 + stoneTilt * 6.0);
          float bandB = 0.5 + 0.5 * cos(wp.y * 16.2 + uTime * 3.8 - ripNx * 12.0);
          float streakBreak = smoothstep(0.18, 0.92, bandA * 0.62 + bandB * 0.46);
          float glintPeak = pow(max(0.0, bandA * bandB), 2.8) * 1.15;

          float lampAccum = 0.0;
          for (int i = 0; i < 6; i++) {
            if (float(i) < uLampCount) {
              float dx = (wp.x - uLampXs[i]) - V.x * 1.45 + ripNx * 0.78 + stoneTilt;
              float core = exp(-dx * dx * 1.95);
              float halo = exp(-dx * dx * 0.36) * 0.34;
              lampAccum += (core + halo);
            }
          }
          lampAccum = min(lampAccum, 1.55);
          float depthStreakFade = smoothstep(0.02, 0.18, vUv.y) * smoothstep(1.0, 0.06, vUv.y);
          float lampEnergy = lampAccum * (0.48 * streakBreak + 0.82 * glintPeak) * depthStreakFade * warmActive;
          vec3 warmSpecCol = mix(uLampColor, vec3(1.0, 0.95, 0.78), clamp(glintPeak * 0.65, 0.0, 0.80));
          vec3 lampSpec = warmSpecCol * lampEnergy * (0.28 + 0.72 * puddleMask) * (1.0 - grout * 0.40) * fresnel * uWetness;

          // 5. Fine two-layer raindrop concentric micro-ripples on pooled water film
          float rainRings = 0.0;
          if (uRain > 0.04) {
            vec2 c1 = wp * 1.38;
            vec2 id1 = floor(c1);
            vec2 g1 = fract(c1) - 0.5;
            float ph1 = fract(uTime * 1.45 + hash21(id1));
            float ring1 = smoothstep(0.052, 0.0, abs(length(g1) - ph1 * 0.44)) * (1.0 - ph1);

            vec2 c2 = wp * 2.18 + vec2(3.7, 8.1);
            vec2 id2 = floor(c2);
            vec2 g2 = fract(c2) - 0.5;
            float ph2 = fract(uTime * 1.85 + hash21(id2 + vec2(19.3, 4.7)));
            float ring2 = smoothstep(0.048, 0.0, abs(length(g2) - ph2 * 0.42)) * (1.0 - ph2);

            rainRings = (ring1 * 0.68 + ring2 * 0.46) * uRain;
          }

          // 6. Combine damp wet-stone darkening, sky water-film highlight, lamp reflections & raindrop glints
          vec3 skySheen = uSkyTint * fresnel * (0.30 + 0.58 * puddleMask) * (1.0 - grout * 0.55) * (0.82 + 0.18 * streakBreak) * uWetness;
          skySheen *= (1.0 + uLightning * 0.95);
          vec3 dropCol = mix(uSkyTint * 1.25, warmSpecCol * 1.15, clamp(lampAccum * warmActive * 0.55, 0.0, 0.72))
            * rainRings * (0.34 + 0.66 * puddleMask) * uWetness;

          vec3 luminous = skySheen + lampSpec + dropCol;
          float lumPeak = max(luminous.r, max(luminous.g, luminous.b));

          vec3 wetBaseCol = mix(vec3(0.07, 0.10, 0.16), vec3(0.045, 0.065, 0.115), clamp(uNight, 0.0, 1.0));
          float baseAlpha = clamp(wetDarken * 0.52 + puddleMask * uWetness * 0.22, 0.0, 0.68);
          float wetGate = smoothstep(0.0, 0.08, uWetness);
          float finalAlpha = clamp(max(baseAlpha, clamp(lumPeak * 0.92, 0.0, 0.88)) * edgeFade * uOpacity * wetGate, 0.0, 0.92);
          if (finalAlpha < 0.002) discard;

          float sheenBlend = clamp(lumPeak / max(lumPeak + 0.18, 0.001), 0.0, 1.0);
          vec3 finalCol = mix(wetBaseCol, luminous / max(finalAlpha, 0.18), sheenBlend);
          finalCol = min(finalCol, vec3(2.2));
          gl_FragColor = vec4(finalCol, finalAlpha);
        }
      `,
    }));

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, y, 0);
    mesh.renderOrder = 1;
    mesh.visible = initWet > 0.008;
    g.position.set(resolvedX, 0, resolvedZ);
    g.add(mesh);

    let manualWetOverride = null;
    let currentWet = initWet;
    let lastElapsed = 0;
    let hasUpdated = false;
    const skyDayCol = new THREE.Color(0x9bc4f6);
    const skyDuskCol = new THREE.Color(0xe69f7f);
    const skyNightCol = new THREE.Color(0x4b74ba);
    const lampDuskCol = new THREE.Color(lampColor);
    const lampNightCol = new THREE.Color(0xffca68);
    const tmpSky = new THREE.Color();
    const tmpLamp = new THREE.Color();

    function setWetness(val) {
      if (val === null || val === undefined) {
        manualWetOverride = null;
      } else {
        manualWetOverride = Math.max(0, Math.min(1, Number(val) || 0));
        currentWet = manualWetOverride;
        mat.uniforms.uWetness.value = currentWet;
        mesh.visible = currentWet > 0.008;
      }
    }

    function update(elapsed = 0, env = null) {
      const safeElapsed = typeof elapsed === 'number' ? elapsed : 0;
      const dt = hasUpdated ? Math.max(0.001, Math.min(0.25, safeElapsed - lastElapsed)) : 1.0;
      lastElapsed = safeElapsed;

      const e = env && typeof env === 'object' ? env : {};
      const w = resolveTimeWeights(e);
      const weatherKey = typeof e.weather === 'string' ? e.weather.toLowerCase() : '';
      const rawRain = typeof e.rainIntensity === 'number'
        ? e.rainIntensity
        : (weatherKey === 'storm' ? 1.0 : (weatherKey === 'rain' || weatherKey === 'rain_leaves' ? 0.65 : 0));
      const rain = Math.max(0, Math.min(1.2, rawRain));
      const fog = Math.max(0, Math.min(1, typeof e.fogDensity === 'number' ? e.fogDensity : 0));
      const isWaterfront = !!(waterfront || e.isWaterfront || e.waterfront);

      let targetWet = manualWetOverride;
      if (targetWet === null) {
        let computed = Math.max(0, Number(baseWetness) || 0);
        if (alwaysWet) computed = Math.max(computed, 0.82);
        if (rain > 0.02) {
          computed = Math.max(computed, Math.min(1.0, 0.34 + rain * 0.72));
        }
        if (isWaterfront) {
          const wfDew = w.dusk * 0.42 + w.night * 0.56;
          computed = Math.max(computed, wfDew);
        }
        if (fog > 0.25 && (w.dusk > 0.15 || w.night > 0.15)) {
          computed = Math.max(computed, fog * (w.dusk * 0.24 + w.night * 0.30));
        }
        targetWet = Math.max(0, Math.min(1, computed));
      }

      const blend = hasUpdated ? Math.min(1.0, dt * 4.2) : 1.0;
      currentWet += (targetWet - currentWet) * blend;
      if (targetWet === 0 && currentWet < 0.008) currentWet = 0;
      hasUpdated = true;

      mat.uniforms.uTime.value = safeElapsed;
      mat.uniforms.uWetness.value = currentWet;
      mat.uniforms.uRain.value = rain;
      mat.uniforms.uDusk.value = w.dusk;
      mat.uniforms.uNight.value = w.night;
      mat.uniforms.uLightning.value = w.flash;

      tmpSky.copy(skyDayCol).lerp(skyDuskCol, w.dusk).lerp(skyNightCol, w.night);
      mat.uniforms.uSkyTint.value.copy(tmpSky);
      tmpLamp.copy(lampDuskCol).lerp(lampNightCol, w.night * 0.65);
      mat.uniforms.uLampColor.value.copy(tmpLamp);

      mesh.visible = currentWet > 0.008;
    }

    g.userData.isWetGroundSheen = true;
    g.userData.isWetGroundSheenOverlay = true;
    g.userData.isWetGroundOverlay = true;
    g.userData.update = update;

    return attachHelperApi(g, {
      mesh,
      material: mat,
      uniforms: mat.uniforms,
      setWetness,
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
    createWetGroundSheenOverlay,
    createGroundScatterCluster,
    createSunbeamDustMotes,
  };
}
