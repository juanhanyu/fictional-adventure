/**
 * world-helpers.js
 * Cinema-grade Ultra-Detailed HD-2D procedural geometry, volumetric shader,
 * dynamic lighting, and micro-interaction builders shared by all 45 scene modules.
 */

export function createWorldHelpers(THREE, texLib, worldTex, helperOpts = {}) {
  // Shared aerial-perspective state for every painted backdrop (driven per frame by the engine):
  // grade = time-of-day colour relative to the painting's native time, then desaturate and haze
  // toward the live scene fog colour so painted distance sits behind the 3D stage.
  const BACKDROP_AERIAL = {
    uAerialAmount: { value: 0.18 },
    uAerialDesat: { value: 0.14 },
    uAerialGrade: { value: new THREE.Color(1, 1, 1) },
  };
  function setBackdropAerial({ amount, desat, grade } = {}) {
    if (Number.isFinite(amount)) BACKDROP_AERIAL.uAerialAmount.value = Math.max(0, Math.min(0.92, amount));
    if (Number.isFinite(desat)) BACKDROP_AERIAL.uAerialDesat.value = Math.max(0, Math.min(1, desat));
    if (grade && grade.isColor) BACKDROP_AERIAL.uAerialGrade.value.copy(grade);
  }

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
   * Guarantees finite position/normal/uv (and optional vertex color) attributes and disposes temporary inputs cleanly.
   */
  function mergeIndexedGeometries(geos, extraAttrDefs = null) {
    const valid = [];
    let totalVerts = 0;
    let totalIndices = 0;
    let hasColors = false;
    for (let k = 0; k < geos.length; k++) {
      const g = geos[k];
      if (!g || !g.attributes || !g.attributes.position || g.attributes.position.count === 0) continue;
      if (!g.attributes.normal) g.computeVertexNormals();
      if (g.attributes.color) hasColors = true;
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
    const col = hasColors ? new Float32Array(totalVerts * 3) : null;
    const idx = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);
    const extraBufs = Array.isArray(extraAttrDefs) && extraAttrDefs.length > 0
      ? extraAttrDefs.map((def) => ({
          name: def.name,
          itemSize: def.itemSize || 3,
          defaultVal: def.defaultVal || [0, 0, 0, 0],
          arr: new Float32Array(totalVerts * (def.itemSize || 3)),
        }))
      : null;

    let vOff = 0;
    let iOff = 0;
    for (let k = 0; k < valid.length; k++) {
      const g = valid[k];
      const pAttr = g.attributes.position;
      const nAttr = g.attributes.normal;
      const uAttr = g.attributes.uv;
      const cAttr = g.attributes.color;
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

        if (col) {
          if (cAttr) {
            const cr = cAttr.getX(i), cg = cAttr.getY(i), cb = cAttr.getZ(i);
            col[p3] = Number.isFinite(cr) ? cr : 1;
            col[p3 + 1] = Number.isFinite(cg) ? cg : 1;
            col[p3 + 2] = Number.isFinite(cb) ? cb : 1;
          } else {
            col[p3] = 1;
            col[p3 + 1] = 1;
            col[p3 + 2] = 1;
          }
        }

        const u2 = (vOff + i) * 2;
        const uu = uAttr ? uAttr.getX(i) : 0;
        const vv = uAttr ? uAttr.getY(i) : 0;
        uv[u2] = Number.isFinite(uu) ? uu : 0;
        uv[u2 + 1] = Number.isFinite(vv) ? vv : 0;

        if (extraBufs) {
          for (let e = 0; e < extraBufs.length; e++) {
            const eb = extraBufs[e];
            const src = g.attributes[eb.name];
            const base = (vOff + i) * eb.itemSize;
            for (let c = 0; c < eb.itemSize; c++) {
              const val = src ? src.array[i * eb.itemSize + c] : (eb.defaultVal[c] ?? 0);
              eb.arr[base + c] = Number.isFinite(val) ? val : 0;
            }
          }
        }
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
    if (col) {
      merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    if (extraBufs) {
      for (let e = 0; e < extraBufs.length; e++) {
        merged.setAttribute(extraBufs[e].name, new THREE.BufferAttribute(extraBufs[e].arr, extraBufs[e].itemSize));
      }
    }
    merged.setIndex(new THREE.BufferAttribute(idx, 1));
    return merged;
  }

  /**
   * Zero-cost Baked Architectural Seam & Cavity Ambient Occlusion (Vertex Colors).
   * Writes soft cool slate-blue stone crevice shadows (14%–22% occlusion at plinth feet,
   * capital undercuts, arch intrados soffits, radial colonnette grooves, or velvet cloth folds)
   * directly into `geo.attributes.color`. Pair with `mat.vertexColors = true`.
   * 100% compatible with both SwiftShader and GPU WebGL with zero draw-call or shader overhead.
   */
  function applyVerticalCavityAO(geo, opts = {}) {
    if (!geo || !geo.attributes || !geo.attributes.position) return geo;
    const pos = geo.attributes.position;
    const count = pos.count;
    if (count === 0) return geo;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const norm = geo.attributes.normal;

    const {
      shadowColor = 0x5c7399,
      baseColor = 0xffffff,
      bottomBand = 0.16,
      bottomStrength = 0.20,
      topBand = 0.12,
      topStrength = 0.14,
      downwardStrength = 0.18,
      cavityBands = null,
      radialCrevice = 0,
      radialMaxR = 0,
      intradosArch = null,
      pleatDepth = 0,
      maxDarken = 0.34,
      multiplyExisting = true,
    } = opts || {};

    let minY = Number.isFinite(opts.minY) ? opts.minY : Infinity;
    let maxY = Number.isFinite(opts.maxY) ? opts.maxY : -Infinity;
    let maxR = Number.isFinite(radialMaxR) && radialMaxR > 0 ? radialMaxR : 0;
    if (!Number.isFinite(minY) || !Number.isFinite(maxY) || (radialCrevice > 0 && maxR <= 0)) {
      for (let i = 0; i < count; i++) {
        const y = pos.getY(i);
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (radialCrevice > 0 && radialMaxR <= 0) {
          const r = Math.hypot(pos.getX(i), pos.getZ(i));
          if (r > maxR) maxR = r;
        }
      }
    }
    const spanY = Math.max(1e-4, maxY - minY);
    const invSpanY = 1.0 / spanY;
    const safeMaxR = Math.max(1e-4, maxR);

    const shCol = new THREE.Color(shadowColor);
    const bsCol = new THREE.Color(baseColor);
    const prevCol = multiplyExisting && geo.attributes.color ? geo.attributes.color : null;
    const out = new Float32Array(count * 3);
    const clampDark = Math.max(0.05, Math.min(0.55, Number(maxDarken) || 0.34));
    const hasBands = Array.isArray(cavityBands) && cavityBands.length > 0;

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = norm ? norm.getY(i) : 0;
      const tY = Math.max(0, Math.min(1, (y - minY) * invSpanY));

      let occ = 0;
      if (bottomBand > 0 && bottomStrength > 0 && tY < bottomBand) {
        const u = 1.0 - tY / bottomBand;
        occ += bottomStrength * u * u * (3.0 - 2.0 * u);
      }
      if (topBand > 0 && topStrength > 0 && tY > (1.0 - topBand)) {
        const u = (tY - (1.0 - topBand)) / topBand;
        occ += topStrength * u * u * (3.0 - 2.0 * u);
      }
      if (downwardStrength > 0 && ny < -0.05) {
        const d = Math.min(1.0, (-ny - 0.05) / 0.85);
        occ += downwardStrength * d * d;
      }
      if (hasBands) {
        for (let b = 0; b < cavityBands.length; b++) {
          const band = cavityBands[b];
          if (!band) continue;
          const halfSpan = Math.max(1e-3, Number(band.halfSpan) || 0.16);
          const dy = Math.abs(y - (Number(band.y) || 0));
          if (dy < halfSpan) {
            const u = 1.0 - dy / halfSpan;
            occ += (Number(band.strength) || 0.16) * u * u;
          }
        }
      }
      if (radialCrevice > 0) {
        const rNorm = Math.min(1.0, Math.hypot(x, z) / safeMaxR);
        // Inner flutes/valleys recessed between protruding colonnettes receive soft cool crease AO
        if (rNorm < 0.94) {
          const inset = Math.min(1.0, (0.94 - rNorm) / 0.34);
          occ += radialCrevice * inset * inset;
        }
      }
      if (intradosArch) {
        const ihw = Math.max(0.1, Number(intradosArch.innerHalfW) || 1.0);
        const sY = Number(intradosArch.springY) || 2.5;
        const apexY = Math.max(sY + 0.2, Number(intradosArch.innerApexY) || 4.5);
        const halfD = Math.max(0.05, (Number(intradosArch.depth) || 0.4) * 0.5);
        const aStr = Number(intradosArch.strength) || 0.18;
        const nx = norm ? norm.getX(i) : 0;
        // Detect vertices facing inward toward the arch opening or recessed inside the jamb reveal
        const facesInwardX = (x * nx) < -0.18;
        const nearInnerReveal = Math.abs(Math.abs(x) - ihw) < ihw * 0.28 && y <= apexY + 0.25;
        const innerZDepth = Math.max(0, 1.0 - Math.abs(z) / (halfD * 1.15));
        if (facesInwardX && nearInnerReveal) {
          occ += aStr * (0.55 + 0.45 * innerZDepth);
        } else if (y > sY - 0.1 && y < apexY + 0.2 && ny < -0.15) {
          occ += aStr * 0.85 * Math.min(1.0, -ny);
        }
      }
      if (pleatDepth > 0) {
        // Concave cloth fold valleys (negative Z) settle gently into cool velvet crease shadow
        const valley = Math.max(0, Math.min(1.0, (-z) / Math.max(0.015, pleatDepth)));
        occ += 0.18 * valley * valley;
      }

      const w = Math.max(0, Math.min(clampDark, occ));
      let r = bsCol.r + (shCol.r - bsCol.r) * w;
      let gCol = bsCol.g + (shCol.g - bsCol.g) * w;
      let bCol = bsCol.b + (shCol.b - bsCol.b) * w;

      if (prevCol) {
        const pr = prevCol.getX(i), pg = prevCol.getY(i), pb = prevCol.getZ(i);
        r *= Number.isFinite(pr) ? pr : 1;
        gCol *= Number.isFinite(pg) ? pg : 1;
        bCol *= Number.isFinite(pb) ? pb : 1;
      }

      const i3 = i * 3;
      out[i3] = Number.isFinite(r) ? Math.max(0.45, Math.min(1.0, r)) : 1;
      out[i3 + 1] = Number.isFinite(gCol) ? Math.max(0.45, Math.min(1.0, gCol)) : 1;
      out[i3 + 2] = Number.isFinite(bCol) ? Math.max(0.45, Math.min(1.0, bCol)) : 1;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
    return geo;
  }

  /**
   * Luminous Ghibli / Japanese-Western fantasy palette resolver shared by 3D volumetric
   * foliage cores, curved spherical-cap fronds, flowering shrubs, sculpted bushes & vines.
   */
  function resolveFoliageStylePalette(style = 'oak') {
    const key = String(style || 'oak').trim();
    const map = {
      mapleRed:   { coreMid: 0xe64a35, corePal: ['#8e2e40', '#b63848', '#d94534', '#f06a44', '#ffa472'], sssColor: 0xffc87a, innerTint: [1.04, 0.88, 0.92], conifer: false, flowering: false, blossomHexes: [0xffc684, 0xff8e5e] },
      mapleBlue:  { coreMid: 0x5c96da, corePal: ['#3d66aa', '#5084cc', '#6ca4e4', '#94c6f6', '#d8efff'], sssColor: 0xbce6ff, innerTint: [0.90, 0.96, 1.08], conifer: false, flowering: false, blossomHexes: [0xdbeafe, 0x93c5fd] },
      cherry:     { coreMid: 0xee96bc, corePal: ['#c86892', '#df84ac', '#f2a4c6', '#fcc8df', '#fff4f9'], sssColor: 0xffe4f2, innerTint: [1.00, 0.92, 1.04], conifer: false, flowering: true,  blossomHexes: [0xfff5f9, 0xfbcfe8, 0xf9a8d4] },
      sakura:     { coreMid: 0xee96bc, corePal: ['#c86892', '#df84ac', '#f2a4c6', '#fcc8df', '#fff4f9'], sssColor: 0xffe4f2, innerTint: [1.00, 0.92, 1.04], conifer: false, flowering: true,  blossomHexes: [0xfff5f9, 0xfbcfe8, 0xf9a8d4] },
      birch:      { coreMid: 0x9ec07c, corePal: ['#527a48', '#6f985c', '#92bc70', '#c4de84', '#eef2ad'], sssColor: 0xedf69e, innerTint: [0.94, 1.01, 1.02], conifer: false, flowering: false, blossomHexes: [0xfef9c3, 0xf8fafc] },
      birchGold:  { coreMid: 0xeebe44, corePal: ['#98661c', '#be8422', '#d89a2a', '#eebe44', '#f9e68e'], sssColor: 0xffe27a, innerTint: [1.02, 0.96, 0.88], conifer: false, flowering: false, blossomHexes: [0xfef08a, 0xfde047] },
      birchGreen: { coreMid: 0x8eb072, corePal: ['#4d7446', '#688e58', '#84aa6c', '#aed084', '#e0f0b4'], sssColor: 0xd8f49a, innerTint: [0.92, 1.01, 1.04], conifer: false, flowering: false, blossomHexes: [0xecfccb, 0xf8fafc] },
      iceViolet:  { coreMid: 0xa488f0, corePal: ['#524698', '#6f5cc0', '#8d76de', '#b29cf4', '#dcc8ff'], sssColor: 0xd6e4ff, innerTint: [0.94, 0.94, 1.08], conifer: false, flowering: true,  blossomHexes: [0xeae4ff, 0xd4c8fc, 0xbba8f8] },
      frostViolet:{ coreMid: 0xa488f0, corePal: ['#524698', '#6f5cc0', '#8d76de', '#b29cf4', '#dcc8ff'], sssColor: 0xd6e4ff, innerTint: [0.94, 0.94, 1.08], conifer: false, flowering: true,  blossomHexes: [0xeae4ff, 0xd4c8fc, 0xbba8f8] },
      oak:        { coreMid: 0x569648, corePal: ['#366e3a', '#488a44', '#64a850', '#84c25e', '#c0e482'], sssColor: 0xe2fa9e, innerTint: [0.91, 1.00, 1.06], conifer: false, flowering: false, blossomHexes: [0xfef08a, 0xffffff] },
      willow:     { coreMid: 0x5ea252, corePal: ['#36703c', '#4c8e4a', '#6cae5a', '#94ce74', '#cceca0'], sssColor: 0xe6fbad, innerTint: [0.91, 1.00, 1.06], conifer: false, flowering: false, blossomHexes: [0xfef9c3, 0xd9f99d] },
      frost:      { coreMid: 0x62a0de, corePal: ['#3c66a8', '#5288cc', '#70ace8', '#a0d4fa', '#ecf8ff'], sssColor: 0xd0f2ff, innerTint: [0.90, 0.96, 1.08], conifer: false, flowering: true,  blossomHexes: [0xf0f9ff, 0xbae6fd, 0x7dd3fc] },
      frostBloom: { coreMid: 0x548fc4, corePal: ['#345e8e', '#467ab0', '#64a2d6', '#9ad0f6', '#ebf7ff'], sssColor: 0xd4f2ff, innerTint: [0.90, 0.96, 1.08], conifer: false, flowering: true,  blossomHexes: [0xf0f9ff, 0xbae6fd, 0x93c5fd] },
      autumn:     { coreMid: 0xdc8230, corePal: ['#9e4a22', '#c46428', '#e48a30', '#f6b648', '#ffe28c'], sssColor: 0xffe088, innerTint: [1.02, 0.93, 0.94], conifer: false, flowering: false, blossomHexes: [0xfde68a, 0xfdba74] },
      snowPine:   { coreMid: 0x4b8268, corePal: ['#2d5c48', '#3e765c', '#549272', '#a8cfe4', '#eff7ff'], sssColor: 0xdcf2ff, innerTint: [0.90, 0.98, 1.08], conifer: true,  flowering: false, blossomHexes: [0xf0f9ff, 0xe0f2fe] },
      pine:       { coreMid: 0x45805a, corePal: ['#2a5844', '#397054', '#4e8c62', '#6ba674', '#9ecaa4'], sssColor: 0xbae6a4, innerTint: [0.90, 1.00, 1.06], conifer: true,  flowering: false, blossomHexes: [0xd9f99d, 0xffffff] },
      cedar:      { coreMid: 0x488674, corePal: ['#2a5850', '#3a7264', '#508e7c', '#70ac98', '#a8d6c4'], sssColor: 0xc2eedc, innerTint: [0.90, 1.00, 1.07], conifer: true,  flowering: false, blossomHexes: [0xccfbf1, 0xffffff] },
      cypress:    { coreMid: 0x457e56, corePal: ['#285640', '#387050', '#4c8c60', '#68a472', '#96cc90'], sssColor: 0xb0e29c, innerTint: [0.90, 1.00, 1.06], conifer: true,  flowering: false, blossomHexes: [0xd9f99d, 0xffffff] },
      ivy:        { coreMid: 0x44864e, corePal: ['#285c38', '#387648', '#4e945a', '#74b472', '#a4d498'], sssColor: 0xd6f6aa, innerTint: [0.91, 1.00, 1.06], conifer: false, flowering: false, blossomHexes: [0xfef9c3, 0xffffff] },
      wisteria:   { coreMid: 0x8d76de, corePal: ['#524698', '#6f5cc0', '#8d76de', '#b29cf4', '#dcc8ff'], sssColor: 0xd6e4ff, innerTint: [0.94, 0.94, 1.08], conifer: false, flowering: true,  blossomHexes: [0xeae4ff, 0xd4c8fc, 0xbba8f8] },
      rose:       { coreMid: 0x488450, corePal: ['#2b603a', '#3d7c4c', '#589862', '#d45878', '#f690ac'], sssColor: 0xffe0ea, innerTint: [0.94, 0.98, 1.04], conifer: false, flowering: true,  blossomHexes: [0xffe4e6, 0xfda4af, 0xf43f5e] },
    };
    return map[key] || map.oak;
  }

  /**
   * 3A Volumetric Foliage Spherical Normal Transfer + Inner-Core Volume AO.
   * Overwrites flat card normals with smooth outward radial spherical normals from the
   * canopy/shrub mass center: normalize(pos - center + vec3(0, upBias, 0)).
   * Simultaneously bakes soft radial volume AO into `geo.attributes.color` (cool inner core ~0.72,
   * sunlit outer crown top ~1.04, 100% compatible with `mat.vertexColors = true`).
   */
  function applySphericalFoliageNormals(geo, center = null, opts = {}) {
    if (!geo || !geo.attributes || !geo.attributes.position) return geo;
    const pos = geo.attributes.position;
    const count = pos.count;
    if (count === 0) return geo;

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }

    let cx = (minX + maxX) * 0.5;
    let cy = (minY + maxY) * 0.5;
    let cz = (minZ + maxZ) * 0.5;
    if (center) {
      if (Array.isArray(center)) {
        if (Number.isFinite(center[0])) cx = center[0];
        if (Number.isFinite(center[1])) cy = center[1];
        if (Number.isFinite(center[2])) cz = center[2];
      } else if (typeof center === 'object') {
        if (Number.isFinite(center.x)) cx = center.x;
        if (Number.isFinite(center.y)) cy = center.y;
        if (Number.isFinite(center.z)) cz = center.z;
      }
    }

    const halfX = Math.max(0.05, Math.max(maxX - cx, cx - minX));
    const halfY = Math.max(0.05, Math.max(maxY - cy, cy - minY));
    const halfZ = Math.max(0.05, Math.max(maxZ - cz, cz - minZ));
    const spanY = Math.max(0.05, maxY - minY);
    const maxR = Math.max(halfX, halfY, halfZ);

    const {
      upBias = undefined,
      normalBlend = 1.0,
      writeVertexAO = true,
      innerAO = 0.72,
      outerAO = 1.04,
      innerTint = [0.92, 1.00, 1.06],
      outerTint = [1.01, 1.00, 0.98],
      radii = null,
      multiplyExisting = false,
      sunDir = [0.28, 0.86, 0.42],
    } = opts || {};

    const resolvedUpBias = Number.isFinite(upBias) ? upBias : maxR * 0.26;
    const blend = Math.max(0, Math.min(1, Number.isFinite(normalBlend) ? normalBlend : 1.0));
    const rx = Math.max(0.05, Number.isFinite(radii?.x) ? radii.x : halfX);
    const ry = Math.max(0.05, Number.isFinite(radii?.y) ? radii.y : halfY);
    const rz = Math.max(0.05, Number.isFinite(radii?.z) ? radii.z : halfZ);

    const sLen = Math.hypot(sunDir[0], sunDir[1], sunDir[2]) || 1;
    const sdx = sunDir[0] / sLen;
    const sdy = sunDir[1] / sLen;
    const sdz = sunDir[2] / sLen;

    const prevNorm = blend < 0.999 && geo.attributes.normal ? geo.attributes.normal : null;
    const normArr = new Float32Array(count * 3);
    const prevCol = multiplyExisting && geo.attributes.color ? geo.attributes.color : null;
    const colArr = writeVertexAO ? new Float32Array(count * 3) : null;

    const safeInner = Math.max(0.55, Math.min(0.95, Number(innerAO) || 0.72));
    const safeOuter = Math.max(0.92, Math.min(1.12, Number(outerAO) || 1.04));

    let inR = 0.92, inG = 1.00, inB = 1.06;
    if (Array.isArray(innerTint) && innerTint.length >= 3) {
      inR = innerTint[0]; inG = innerTint[1]; inB = innerTint[2];
    } else if (typeof innerTint === 'number' || typeof innerTint === 'string') {
      const tc = new THREE.Color(innerTint);
      const lum = Math.max(0.05, tc.r * 0.299 + tc.g * 0.587 + tc.b * 0.114);
      inR = Math.max(0.75, Math.min(1.15, tc.r / lum));
      inG = Math.max(0.75, Math.min(1.15, tc.g / lum));
      inB = Math.max(0.75, Math.min(1.15, tc.b / lum));
    }
    const outR = Array.isArray(outerTint) ? outerTint[0] : 1.01;
    const outG = Array.isArray(outerTint) ? outerTint[1] : 1.00;
    const outB = Array.isArray(outerTint) ? outerTint[2] : 0.98;

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const dx = x - cx;
      const dy = y - cy;
      const dz = z - cz;

      let nx = dx;
      let ny = dy + resolvedUpBias;
      let nz = dz;
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-6) {
        nx /= len; ny /= len; nz /= len;
      } else {
        nx = 0; ny = 1; nz = 0;
      }

      if (prevNorm) {
        const ox = prevNorm.getX(i), oy = prevNorm.getY(i), oz = prevNorm.getZ(i);
        nx = ox + (nx - ox) * blend;
        ny = oy + (ny - oy) * blend;
        nz = oz + (nz - oz) * blend;
        const bLen = Math.hypot(nx, ny, nz);
        if (bLen > 1e-6) { nx /= bLen; ny /= bLen; nz /= bLen; }
        else { nx = 0; ny = 1; nz = 0; }
      }

      const i3 = i * 3;
      normArr[i3] = Number.isFinite(nx) ? nx : 0;
      normArr[i3 + 1] = Number.isFinite(ny) ? ny : 1;
      normArr[i3 + 2] = Number.isFinite(nz) ? nz : 0;

      if (colArr) {
        const rNorm = Math.min(1.0, Math.hypot(dx / rx, dy / ry, dz / rz));
        const hNorm = Math.max(0, Math.min(1, (y - minY) / spanY));
        const sunLift = Math.max(0, Math.min(1, (nx * sdx + ny * sdy + nz * sdz) * 0.5 + 0.5));
        const t = Math.max(0, Math.min(1, rNorm * 0.54 + hNorm * 0.28 + sunLift * 0.18));
        const st = t * t * (3.0 - 2.0 * t);

        const aoVal = safeInner + (safeOuter - safeInner) * st;
        let r = aoVal * (inR + (outR - inR) * st);
        let g = aoVal * (inG + (outG - inG) * st);
        let b = aoVal * (inB + (outB - inB) * st);

        if (prevCol) {
          const pr = prevCol.getX(i), pg = prevCol.getY(i), pb = prevCol.getZ(i);
          r *= Number.isFinite(pr) ? pr : 1;
          g *= Number.isFinite(pg) ? pg : 1;
          b *= Number.isFinite(pb) ? pb : 1;
        }

        colArr[i3] = Number.isFinite(r) ? Math.max(0.50, Math.min(1.15, r)) : 1;
        colArr[i3 + 1] = Number.isFinite(g) ? Math.max(0.50, Math.min(1.15, g)) : 1;
        colArr[i3 + 2] = Number.isFinite(b) ? Math.max(0.50, Math.min(1.15, b)) : 1;
      }
    }

    geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    if (colArr) {
      geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    }
    return geo;
  }

  /**
   * 3A Volumetric Foliage Shader Hook (Plan A Refined):
   *  1) Grazing-angle edge fade with optional smooth vertex geometric normal (`aGeoNormal`)
   *     or WebGL2 screen-space derivative normal + 1-line Jorge Jimenez IGN dithered soft-cut,
   *     automatically vanishing edge-on 1px paper slivers while preserving smooth spherical normals!
   *  2) Un-flipped double-sided spherical outward normal preservation (zero dark X-card crossing seams!).
   *  3) Real `env.sunDir`-driven Wrap Diffuse + forward backlit sunlit leaf subsurface translucency (SSS),
   *     with strict emissive clamping to prevent overexposure blowouts.
   *  4) Optional hue-preserving brush-stroke luminance recolor channel for seasonal tinting of 2x2 atlases.
   */
  function injectGrazingFadeFoliageShader(mat, opts = {}) {
    if (!mat || !mat.isMaterial) return mat;
    const {
      grazingFade = true,
      edgeMin = 0.04,
      edgeMax = 0.24,
      ignDither = true,
      useGeoNormalAttr = false,
      doubleSideSphericalNormal = true,
      sssColor = 0xe6f8c8,
      sssStrength = 0.36,
      wrapShadowColor = null,
      sunDir = [0.34, 0.80, 0.48],
      recolorMix = 0.0,
      cacheTag = '',
    } = opts || {};

    const enableGrazing = !!grazingFade;
    const enableIgn = enableGrazing && ignDither !== false;
    const enableGeoAttr = enableGrazing && !!useGeoNormalAttr;
    const enableSphNorm = !!doubleSideSphericalNormal;
    const safeSssStr = Math.max(0, Number.isFinite(sssStrength) ? sssStrength : 0.36);
    const enableSss = safeSssStr > 1e-4;
    const enableWrapShadow = wrapShadowColor != null;
    const safeRecolor = Math.max(0, Math.min(1, Number(recolorMix) || 0));
    const enableRecolor = safeRecolor > 1e-3;

    if (enableGrazing && !mat.transparent && !(mat.alphaTest > 0)) {
      mat.alphaTest = 0.32;
    }

    const sDirVec = new THREE.Vector3(0.34, 0.80, 0.48);
    if (Array.isArray(sunDir) && sunDir.length >= 3) {
      sDirVec.set(Number(sunDir[0]) || 0.34, Number(sunDir[1]) || 0.80, Number(sunDir[2]) || 0.48);
    } else if (sunDir && typeof sunDir.x === 'number') {
      sDirVec.set(sunDir.x, sunDir.y, sunDir.z);
    }
    if (sDirVec.lengthSq() < 1e-6) sDirVec.set(0.34, 0.80, 0.48);
    sDirVec.normalize();

    const uniforms = {
      uGfEdgeMin: { value: Math.max(0.01, Math.min(0.45, Number(edgeMin) || 0.04)) },
      uGfEdgeMax: { value: Math.max(0.08, Math.min(0.75, Number(edgeMax) || 0.24)) },
      uGfSssColor: { value: new THREE.Color(sssColor) },
      uGfSssStrength: { value: safeSssStr },
      uGfSunDir: { value: sDirVec },
      uGfSunColor: { value: new THREE.Color(0xfff4dc) },
      uGfSunFactor: { value: 1.0 },
      uGfDusk: { value: 0.0 },
      uGfNight: { value: 0.0 },
      uGfWrapShadow: { value: new THREE.Color(enableWrapShadow ? wrapShadowColor : 0x245e4c) },
      uGfRecolorMix: { value: safeRecolor },
    };
    if (uniforms.uGfEdgeMax.value <= uniforms.uGfEdgeMin.value + 0.02) {
      uniforms.uGfEdgeMax.value = uniforms.uGfEdgeMin.value + 0.14;
    }

    const prevOnBeforeCompile = typeof mat.onBeforeCompile === 'function' ? mat.onBeforeCompile : null;
    const prevCacheKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey : null;
    const tagSuffix = `_w3d_gf_v3_${enableGrazing ? 1 : 0}_${enableIgn ? 1 : 0}_${enableGeoAttr ? 1 : 0}_${enableSphNorm ? 1 : 0}_${enableSss ? 1 : 0}_${enableWrapShadow ? 1 : 0}_${enableRecolor ? 1 : 0}${cacheTag ? '_' + cacheTag : ''}`;

    mat.customProgramCacheKey = () => {
      const base = prevCacheKey ? String(prevCacheKey.call(mat) || '') : (mat.type || 'mat');
      return base + tagSuffix;
    };

    mat.onBeforeCompile = (shader, renderer) => {
      if (prevOnBeforeCompile) {
        prevOnBeforeCompile.call(mat, shader, renderer);
      }
      if (shader.fragmentShader.includes('/* W3D_GRAZING_FADE_INJECTED */')) {
        return;
      }

      shader.uniforms.uGfEdgeMin = uniforms.uGfEdgeMin;
      shader.uniforms.uGfEdgeMax = uniforms.uGfEdgeMax;
      shader.uniforms.uGfSssColor = uniforms.uGfSssColor;
      shader.uniforms.uGfSssStrength = uniforms.uGfSssStrength;
      shader.uniforms.uGfSunDir = uniforms.uGfSunDir;
      shader.uniforms.uGfSunColor = uniforms.uGfSunColor;
      shader.uniforms.uGfSunFactor = uniforms.uGfSunFactor;
      shader.uniforms.uGfDusk = uniforms.uGfDusk;
      shader.uniforms.uGfNight = uniforms.uGfNight;
      shader.uniforms.uGfWrapShadow = uniforms.uGfWrapShadow;
      shader.uniforms.uGfRecolorMix = uniforms.uGfRecolorMix;

      const hasVViewPosition = /\bvarying\s+vec3\s+vViewPosition\b/.test(shader.fragmentShader);
      const viewPosExpr = hasVViewPosition ? 'vViewPosition' : 'vGfViewPos';
      const needVertHook = (!hasVViewPosition || enableGeoAttr || enableSss) && shader.vertexShader.includes('#include <project_vertex>');
      if (needVertHook) {
        const vertDecl = [
          !hasVViewPosition ? 'varying vec3 vGfViewPos;' : '',
          enableGeoAttr ? 'attribute vec3 aGeoNormal;\nvarying vec3 vGfGeoNView;' : '',
          enableSss ? 'varying vec3 vGfWorldPos;\nvarying vec3 vGfWorldN;' : '',
        ].filter(Boolean).join('\n');
        shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${vertDecl}\n`);

        const vertProjLines = [
          '#include <project_vertex>',
          !hasVViewPosition ? 'vGfViewPos = -mvPosition.xyz;' : '',
          enableGeoAttr ? `
            vec3 gfGeoObjN = aGeoNormal;
            #ifdef USE_INSTANCING
              gfGeoObjN = mat3(instanceMatrix) * gfGeoObjN;
            #endif
            vGfGeoNView = normalize(normalMatrix * gfGeoObjN);
          ` : '',
          enableSss ? `
            vec4 gfLocP = vec4(transformed, 1.0);
            vec3 gfLocN = objectNormal;
            #ifdef USE_INSTANCING
              gfLocP = instanceMatrix * gfLocP;
              gfLocN = mat3(instanceMatrix) * gfLocN;
            #endif
            vGfWorldPos = (modelMatrix * gfLocP).xyz;
            vGfWorldN = normalize(mat3(modelMatrix) * gfLocN);
          ` : '',
        ].filter(Boolean).join('\n');
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', vertProjLines);
      }

      const fragHeader = /* glsl */ `
        #include <common>
        /* W3D_GRAZING_FADE_INJECTED */
        ${!hasVViewPosition ? 'varying vec3 vGfViewPos;' : ''}
        ${enableGeoAttr ? 'varying vec3 vGfGeoNView;' : ''}
        ${enableSss ? 'varying vec3 vGfWorldPos;\nvarying vec3 vGfWorldN;' : ''}
        uniform float uGfEdgeMin;
        uniform float uGfEdgeMax;
        uniform vec3 uGfSssColor;
        uniform float uGfSssStrength;
        uniform vec3 uGfSunDir;
        uniform vec3 uGfSunColor;
        uniform float uGfSunFactor;
        uniform float uGfDusk;
        uniform float uGfNight;
        uniform vec3 uGfWrapShadow;
        uniform float uGfRecolorMix;
      `;
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', fragHeader);

      if (enableRecolor && shader.fragmentShader.includes('#include <map_fragment>')) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          /* glsl */ `
          #include <map_fragment>
          {
            float gfTexLuma = dot(diffuseColor.rgb, vec3(0.28, 0.60, 0.12));
            float gfSculpt = clamp(0.42 + pow(max(0.001, gfTexLuma), 0.72) * 0.76, 0.36, 1.16);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gfSculpt), uGfRecolorMix);
          }
          `
        );
      }

      if (enableGrazing && shader.fragmentShader.includes('#include <alphatest_fragment>')) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <alphatest_fragment>',
          /* glsl */ `
          {
            vec3 gfViewDir = ${viewPosExpr} / max(1e-6, length(${viewPosExpr}));
            ${enableGeoAttr ? `
              vec3 gfGeoN = normalize(vGfGeoNView);
            ` : `
              vec3 gfDx = dFdx(${viewPosExpr});
              vec3 gfDy = dFdy(${viewPosExpr});
              vec3 gfCross = cross(gfDx, gfDy);
              float gfLen = length(gfCross);
              vec3 gfGeoN = gfLen > 1e-7 ? (gfCross / gfLen) : vec3(0.0, 0.0, 1.0);
            `}
            float gfViewEdge = abs(dot(gfGeoN, gfViewDir));
            float gfEdgeFade = smoothstep(uGfEdgeMin, uGfEdgeMax, gfViewEdge);
            ${enableIgn ? `
              float gfIgn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
              float gfModAlpha = diffuseColor.a * gfEdgeFade;
              #ifdef USE_ALPHATEST
                float gfBaseCut = alphaTest;
              #else
                float gfBaseCut = 0.34;
              #endif
              float gfCut = mix(max(0.20, gfBaseCut * 0.90), min(0.56, gfBaseCut + 0.12), gfIgn);
              if (gfModAlpha < gfCut) discard;
              diffuseColor.a = 1.0;
            ` : `
              diffuseColor.a *= gfEdgeFade;
            `}
          }
          #include <alphatest_fragment>
          `
        );
      }

      if (enableSphNorm && shader.fragmentShader.includes('#include <normal_fragment_maps>')) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          #include <normal_fragment_maps>
          #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
            vec3 gfSphN = normalize(vNormal);
            #if defined( USE_NORMALMAP_TANGENTSPACE )
              normal = normalize(mix(gfSphN, normal, 0.30));
            #else
              normal = gfSphN;
            #endif
            nonPerturbedNormal = gfSphN;
          #endif
          `
        );
      }

      if (enableSss && shader.fragmentShader.includes('#include <emissivemap_fragment>')) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          #include <emissivemap_fragment>
          {
            vec3 gfWn = normalize(vGfWorldN);
            vec3 gfSunD = normalize(uGfSunDir);
            vec3 gfViewW = normalize(cameraPosition - vGfWorldPos);
            float gfNdotS = dot(gfWn, gfSunD);
            float gfNdotV = clamp(abs(dot(gfWn, gfViewW)), 0.0, 1.0);
            float gfRim = pow(1.0 - gfNdotV, 2.25);
            float gfUpSun = smoothstep(-0.22, 0.85, gfWn.y);
            float gfBackDot = clamp(dot(-gfViewW, gfSunD), 0.0, 1.0);
            float gfForwardSss = pow(gfBackDot, 3.0) * (0.44 + 0.56 * gfUpSun);
            float gfSunGate = clamp(0.20 + 0.80 * uGfSunFactor + 0.42 * uGfDusk, 0.14, 1.12);
            // Local leaf-cluster micro-relief: bright serrated leaf tips catch sunlit sprout shimmer,
            // while shadowed crevices keep cool volumetric depth (eliminates flat sticker look!)
            float gfLeafLuma = clamp(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
            float gfTipRelief = smoothstep(0.28, 0.82, gfLeafLuma);
            float gfSunFace = smoothstep(-0.18, 0.72, gfNdotS);
            vec3 gfSssTint = mix(uGfSssColor, uGfSunColor, 0.28 + 0.28 * uGfDusk);
            gfSssTint = mix(gfSssTint, vec3(0.58, 0.80, 1.0), clamp(uGfNight, 0.0, 1.0) * 0.68);
            float gfSproutGlow = gfSunFace * gfUpSun * gfTipRelief * 0.18;
            vec3 gfSssAdd = diffuseColor.rgb * gfSssTint * (gfForwardSss * (0.64 + 0.36 * gfTipRelief) + gfRim * (0.22 + 0.44 * gfUpSun) + gfSproutGlow) * uGfSssStrength * gfSunGate;
            ${enableWrapShadow ? `
              float gfWrap = clamp((gfNdotS + 0.42) / 1.42, 0.0, 1.0);
              vec3 gfWrapLift = diffuseColor.rgb * mix(uGfWrapShadow * 0.88, uGfSunColor * 0.88, gfWrap) * (0.11 * uGfSunFactor + 0.045) * (0.72 + 0.38 * gfTipRelief);
              gfSssAdd += gfWrapLift;
            ` : ''}
            totalEmissiveRadiance += clamp(gfSssAdd, vec3(0.0), vec3(0.58));
          }
          `
        );
      }
    };

    mat.userData = Object.assign({}, mat.userData, {
      grazingFadeFoliage: true,
      foliageUniforms: uniforms,
    });
    mat.needsUpdate = true;
    return mat;
  }

  /**
   * Build a convex spherical-cap / bowl dome foliage frond card (never a flat rectangle!).
   * Edges wrap gracefully backward around the 3D organic volumetric core so silhouette fronds
   * fuse seamlessly with the inner mass and never protrude as sharp flat paper corners.
   */
  function buildCurvedFoliageDomeCardGeo({
    width = 1.0,
    height = 1.0,
    segX = 3,
    segY = 3,
    domeDepth = 0.24,
    archBend = 0.05,
    drapeWave = 0.0,
    pivotY = 0.0,
  } = {}) {
    const sx = Math.max(2, Math.floor(segX));
    const sy = Math.max(2, Math.floor(segY));
    const geo = new THREE.PlaneGeometry(width, height, sx, sy);
    const pos = geo.attributes.position;
    const hw = Math.max(1e-4, width * 0.5);
    const hh = Math.max(1e-4, height * 0.5);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = x / hw; // [-1, 1]
      const v = y / hh; // [-1, 1]
      const r2 = Math.min(1.45, u * u + v * v);
      let z = (1.0 - r2 * 0.76) * domeDepth;
      if (archBend) {
        z += (1.0 - v * v) * archBend;
      }
      if (drapeWave) {
        // Organic vertical S-wave botanical drape for hanging vines
        z += Math.sin((v + 1.0) * Math.PI * 0.95) * drapeWave;
      }
      pos.setZ(i, z);
    }
    if (pivotY) {
      geo.translate(0, pivotY, 0);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Build a low-poly multi-lobed 3D organic volumetric inner foliage core from lobe specs
   * `[{ cx, cy, cz, rx, ry, rz, seed }]`. Displaces icosahedron vertices with smooth 3D
   * botanical cloud billows (zero hard geometric spheres!) and merges into a single draw call.
   */
  function buildOrganicFoliageCoreGeo(lobes = [], {
    detail = 1,
    noiseAmp = 0.16,
    flattenBottom = false,
    uvScale = 1.25,
  } = {}) {
    const sub = Math.max(1, Math.min(2, Math.floor(detail)));
    const amp = Math.max(0, Math.min(0.30, Number(noiseAmp) || 0.16));
    const parts = [];

    for (let k = 0; k < lobes.length; k++) {
      const lb = lobes[k];
      if (!lb) continue;
      const rx = Math.max(0.04, Number(lb.rx) || 0.4);
      const ry = Math.max(0.04, Number(lb.ry) || 0.4);
      const rz = Math.max(0.04, Number(lb.rz) || 0.4);
      const ph = Number.isFinite(lb.seed) ? lb.seed * 1.37 : (k * 2.13 + 0.7);

      const g = new THREE.IcosahedronGeometry(1.0, sub);
      const pos = g.attributes.position;
      const uv = g.attributes.uv;

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const len = Math.hypot(vx, vy, vz) || 1.0;
        const nx = vx / len, ny = vy / len, nz = vz / len;

        // Smooth multi-octave trigonometric billow displacement (soft cloud puffs, never spiky!)
        const n1 = Math.sin(nx * 2.9 + ph) * Math.cos(ny * 2.5 - ph * 0.7) * Math.sin(nz * 2.7 + ph * 0.4);
        const n2 = Math.sin((nx * 4.3 + nz * 3.7) + ph * 1.4) * Math.cos(ny * 3.9 - ph * 0.5);
        const disp = 1.0 + (n1 * 0.68 + n2 * 0.32) * amp;

        let py = ny * ry * disp;
        if (flattenBottom && ny < -0.18) {
          py = (-0.18 + (ny + 0.18) * 0.64) * ry * disp;
        }
        pos.setXYZ(
          i,
          (lb.cx || 0) + nx * rx * disp,
          (lb.cy || 0) + py,
          (lb.cz || 0) + nz * rz * disp
        );
        if (uv) {
          const su = (Math.atan2(nz, nx) / (Math.PI * 2) + 0.5) * uvScale + (k * 0.23);
          const sv = (Math.asin(Math.max(-1, Math.min(1, ny))) / Math.PI + 0.5) * uvScale + (k * 0.17);
          uv.setXY(i, su, sv);
        }
      }
      pos.needsUpdate = true;
      if (uv) uv.needsUpdate = true;
      g.computeVertexNormals();
      parts.push(g);
    }

    return mergeIndexedGeometries(parts);
  }

  /**
   * Seamless 256x256 tileable opaque dense micro-leaf canopy texture for 3D volumetric cores.
   * Ensures every tiny glimpse through outer curved dome fronds hits lush overlapping leaves
   * matching the species palette — never a flat untextured ball or black interior void!
   */
  function getFoliageCoreTex(style = 'oak') {
    const styleKey = String(style || 'oak').trim();
    const palInfo = resolveFoliageStylePalette(styleKey);
    const cacheKey = 'vol_foliage_core_v1_' + styleKey;
    return getSharedCanvasTex(cacheKey, 256, 256, (ctx, w, h) => {
      const seed = cacheKey.split('').reduce((acc, ch) => ((acc * 33) + ch.charCodeAt(0)) | 0, 6131);
      const rng = makeHelperRng(Math.abs(seed) + 41);
      const pal = palInfo.corePal;

      // Luminous shaded leaf-bed base (zero dark mud!)
      ctx.fillStyle = pal[0];
      ctx.fillRect(0, 0, w, h);

      // Soft painterly mottled leaf-mass under-dapple
      for (let m = 0; m < 28; m++) {
        const mx = rng() * w;
        const my = rng() * h;
        const mr = 24 + rng() * 34;
        const col = pal[1 + (m % Math.max(1, pal.length - 2))];
        ctx.fillStyle = col;
        for (let ox = -w; ox <= w; ox += w) {
          for (let oy = -h; oy <= h; oy += h) {
            if (mx + ox + mr < 0 || mx + ox - mr > w || my + oy + mr < 0 || my + oy - mr > h) continue;
            ctx.beginPath();
            ctx.arc(mx + ox, my + oy, mr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 190 seamless overlapping soft Ghibli micro-leaves / pine needle tufts / petals
      const leafCount = palInfo.conifer ? 200 : 185;
      for (let i = 0; i < leafCount; i++) {
        const lx = rng() * w;
        const ly = rng() * h;
        const rot = rng() * Math.PI * 2;
        const ci = Math.min(pal.length - 1, Math.floor(Math.pow(rng(), 0.85) * pal.length));
        const col = pal[ci];
        const rw = palInfo.conifer ? 4 : (8 + rng() * 9);
        const rh = palInfo.conifer ? (12 + rng() * 9) : (12 + rng() * 11);

        for (let ox = -w; ox <= w; ox += w) {
          for (let oy = -h; oy <= h; oy += h) {
            const px = lx + ox, py = ly + oy;
            if (px < -24 || px > w + 24 || py < -24 || py > h + 24) continue;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(rot);
            if (palInfo.conifer) {
              ctx.strokeStyle = col;
              ctx.lineWidth = 2.4;
              ctx.lineCap = 'round';
              for (let k = -2; k <= 2; k++) {
                const ka = k * 0.28;
                ctx.beginPath();
                ctx.moveTo(0, 3);
                ctx.lineTo(Math.sin(ka) * rh, -Math.cos(ka) * rh);
                ctx.stroke();
              }
            } else {
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        }
      }
    }, { srgb: true, repeat: true });
  }

  /**
   * Build true 3-segment curved tapered 3D solid grass blade bundle geometry (zero crossed flat cards!).
   * Each blade tapers smoothly across 4 height rings (7 verts / 5 tris) with gentle outward tip droop,
   * upward sky-blended dome normals, and lush cool-green root AO (~0.68, never black!) -> sunlit tips.
   */
  function build3DGrassBladeBundleGeo({
    bladeCount = 9,
    radius = 0.24,
    minH = 0.28,
    maxH = 0.56,
    baseWidth = 0.044,
    archMin = 0.22,
    archMax = 0.54,
    grassColor = 0x3f7d3a,
    seed = 1,
  } = {}) {
    const count = Math.max(3, Math.min(28, Math.floor(bladeCount)));
    const rng = makeHelperRng(Math.floor((Number(seed) || 1) * 613) + count * 47);

    // Derive luminous botanical root -> mid -> sunlit-tip palette in linear RGB (zero black roots!)
    const baseCol = new THREE.Color(grassColor);
    const hsl = { h: 0.33, s: 0.4, l: 0.36 };
    baseCol.getHSL(hsl);
    // Keep very dark base hues clean & readable
    if (hsl.l < 0.26) baseCol.setHSL(hsl.h, Math.min(0.68, hsl.s * 1.05), 0.28);
    const isDryFrost = hsl.s < 0.22 || (hsl.h < 0.16 && hsl.s < 0.42);

    const rootCol = baseCol.clone().lerp(new THREE.Color(isDryFrost ? 0x5c5346 : 0x1d4d3e), 0.34);
    rootCol.multiplyScalar(0.76);
    const midCol = baseCol.clone().lerp(new THREE.Color(isDryFrost ? 0xb4a88c : 0x62a84e), 0.24);
    const tipTarget = isDryFrost ? new THREE.Color(0xe6dfc8) : new THREE.Color(0xbef282);
    const tipCol = baseCol.clone().lerp(tipTarget, 0.52);

    const vertsPerBlade = 7;
    const indicesPerBlade = 15; // 5 triangles
    const posArr = new Float32Array(count * vertsPerBlade * 3);
    const normArr = new Float32Array(count * vertsPerBlade * 3);
    const uvArr = new Float32Array(count * vertsPerBlade * 2);
    const colArr = new Float32Array(count * vertsPerBlade * 3);
    const idxArr = new Uint16Array(count * indicesPerBlade);

    const goldenAngle = 2.399963229728653;
    const tSteps = [0.0, 0.34, 0.68, 1.0];
    const wScales = [1.0, 0.78, 0.44, 0.0];
    const tmpCol = new THREE.Color();

    for (let b = 0; b < count; b++) {
      const az = b * goldenAngle + (rng() - 0.5) * 0.65;
      const radialOff = Math.pow(rng(), 0.72) * radius;
      const ox = Math.cos(az) * radialOff;
      const oz = Math.sin(az) * radialOff;

      // Blade arch direction leans outward from tuft center with natural scatter
      const leanAng = az + (rng() - 0.5) * 0.92;
      const lx = Math.cos(leanAng);
      const lz = Math.sin(leanAng);
      // Blade face cross-tangent twisted slightly so 3D blades read lush from every azimuth
      const faceAng = leanAng + Math.PI * 0.5 + (rng() - 0.5) * 0.70;
      const tx = Math.cos(faceAng);
      const tz = Math.sin(faceAng);

      const h = minH + rng() * Math.max(0.05, maxH - minH);
      const w0 = baseWidth * (0.78 + rng() * 0.48);
      const arch = archMin + rng() * Math.max(0.05, archMax - archMin);
      const shadeJitter = 0.90 + rng() * 0.20;

      const vBase = b * vertsPerBlade;
      let vCursor = vBase;

      for (let s = 0; s < 4; s++) {
        const t = tSteps[s];
        const bendR = h * arch * Math.pow(t, 1.82);
        const py = s === 0 ? -0.014 : h * (t - 0.16 * arch * Math.pow(t, 2.35));
        const cx = ox + lx * bendR;
        const cz = oz + lz * bendR;

        // Smooth sky-blended painterly normal (Zelda/Ghibli sunlit grass feel)
        let nx = lx * (0.28 + t * 0.16);
        let ny = 0.94 + t * 0.22;
        let nz = lz * (0.28 + t * 0.16);
        const nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen; ny /= nLen; nz /= nLen;

        if (t < 0.45) {
          tmpCol.copy(rootCol).lerp(midCol, t / 0.45);
        } else {
          tmpCol.copy(midCol).lerp(tipCol, (t - 0.45) / 0.55);
        }
        const cr = Math.min(1.12, tmpCol.r * shadeJitter);
        const cg = Math.min(1.12, tmpCol.g * shadeJitter);
        const cb = Math.min(1.12, tmpCol.b * shadeJitter);

        if (s < 3) {
          const halfW = w0 * 0.5 * wScales[s];
          // Left & right edge vertices of curved tapered blade
          for (let side = -1; side <= 1; side += 2) {
            const p3 = vCursor * 3;
            const u2 = vCursor * 2;
            posArr[p3] = cx + tx * halfW * side;
            posArr[p3 + 1] = py;
            posArr[p3 + 2] = cz + tz * halfW * side;
            normArr[p3] = nx;
            normArr[p3 + 1] = ny;
            normArr[p3 + 2] = nz;
            uvArr[u2] = side < 0 ? 0.0 : 1.0;
            uvArr[u2 + 1] = t;
            colArr[p3] = cr;
            colArr[p3 + 1] = cg;
            colArr[p3 + 2] = cb;
            vCursor++;
          }
        } else {
          // Pointed gracefully drooping tip vertex
          const p3 = vCursor * 3;
          const u2 = vCursor * 2;
          posArr[p3] = cx;
          posArr[p3 + 1] = py;
          posArr[p3 + 2] = cz;
          normArr[p3] = nx;
          normArr[p3 + 1] = ny;
          normArr[p3 + 2] = nz;
          uvArr[u2] = 0.5;
          uvArr[u2 + 1] = 1.0;
          colArr[p3] = cr;
          colArr[p3 + 1] = cg;
          colArr[p3 + 2] = cb;
          vCursor++;
        }
      }

      // 2 quads (4 tris) + 1 pointed tip triangle = 5 tris
      const iOff = b * indicesPerBlade;
      idxArr[iOff]     = vBase + 0; idxArr[iOff + 1]  = vBase + 1; idxArr[iOff + 2]  = vBase + 3;
      idxArr[iOff + 3] = vBase + 0; idxArr[iOff + 4]  = vBase + 3; idxArr[iOff + 5]  = vBase + 2;
      idxArr[iOff + 6] = vBase + 2; idxArr[iOff + 7]  = vBase + 3; idxArr[iOff + 8]  = vBase + 5;
      idxArr[iOff + 9] = vBase + 2; idxArr[iOff + 10] = vBase + 5; idxArr[iOff + 11] = vBase + 4;
      idxArr[iOff + 12]= vBase + 4; idxArr[iOff + 13] = vBase + 5; idxArr[iOff + 14] = vBase + 6;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    geo.setIndex(new THREE.BufferAttribute(idxArr, 1));
    return geo;
  }

  /**
   * Build delicate 3D arched wildflower stems + cupped 5-petal star blossoms & raised glowing stamens.
   * Zero alpha-card planes! Encodes stem vs petal vs stamen in `uv.y` (`0..0.18` stem, `0.68` petal, `1.0` stamen).
   */
  function build3DWildflowerClusterGeo({
    flowerCount = 3,
    radius = 0.22,
    minH = 0.36,
    maxH = 0.64,
    petalR = 0.058,
    seed = 17,
  } = {}) {
    const count = Math.max(1, Math.min(8, Math.floor(flowerCount)));
    const rng = makeHelperRng(Math.floor((Number(seed) || 17) * 751) + count * 89);
    const pos = [];
    const norm = [];
    const uv = [];
    const col = [];
    const idx = [];
    let vOff = 0;

    const pushVert = (x, y, z, nx, ny, nz, u, v, r, g, b) => {
      pos.push(x, y, z);
      norm.push(nx, ny, nz);
      uv.push(u, v);
      col.push(r, g, b);
      return vOff++;
    };

    const upVec = new THREE.Vector3(0, 1, 0);
    const dirVec = new THREE.Vector3();
    const qTilt = new THREE.Quaternion();
    const localPt = new THREE.Vector3();
    const localN = new THREE.Vector3();

    for (let f = 0; f < count; f++) {
      const ang = (f / count) * Math.PI * 2 + rng() * 1.1;
      const rad = (0.04 + rng() * 0.85) * radius;
      const ox = Math.cos(ang) * rad;
      const oz = Math.sin(ang) * rad;
      const h = minH + rng() * Math.max(0.05, maxH - minH);
      const lean = 0.14 + rng() * 0.22;
      const lx = Math.cos(ang), lz = Math.sin(ang);
      const tx = -lz, tz = lx;

      // 2-segment slender curved 3D stem (5 verts, 3 tris, uv.y in [0..0.16])
      const sw = 0.011;
      const midX = ox + lx * h * lean * 0.38;
      const midY = h * 0.52;
      const midZ = oz + lz * h * lean * 0.38;
      const tipX = ox + lx * h * lean;
      const tipY = h;
      const tipZ = oz + lz * h * lean;

      const s0 = pushVert(ox - tx * sw, -0.01, oz - tz * sw, 0, 1, 0, 0, 0.00, 0.72, 0.82, 0.70);
      const s1 = pushVert(ox + tx * sw, -0.01, oz + tz * sw, 0, 1, 0, 1, 0.00, 0.72, 0.82, 0.70);
      const s2 = pushVert(midX - tx * sw * 0.72, midY, midZ - tz * sw * 0.72, 0, 1, 0, 0, 0.09, 0.92, 0.98, 0.88);
      const s3 = pushVert(midX + tx * sw * 0.72, midY, midZ + tz * sw * 0.72, 0, 1, 0, 1, 0.09, 0.92, 0.98, 0.88);
      const s4 = pushVert(tipX, tipY, tipZ, 0, 1, 0, 0.5, 0.16, 1.0, 1.0, 0.95);
      idx.push(s0, s1, s3, s0, s3, s2, s2, s3, s4);

      // Tilted cupped 5-petal 3D blossom facing gently skyward + outward
      dirVec.set(lx * 0.36, 0.92, lz * 0.36).normalize();
      qTilt.setFromUnitVectors(upVec, dirVec);
      const pr = petalR * (0.82 + rng() * 0.44);
      const pRot = rng() * Math.PI * 2;

      for (let p = 0; p < 5; p++) {
        const pa = pRot + (p / 5) * Math.PI * 2;
        const ca = Math.cos(pa), sa = Math.sin(pa);
        const paL = pa - 0.38, paR = pa + 0.38;
        const pts = [
          [ca * pr * 0.16, 0.002, sa * pr * 0.16, 0.58],
          [Math.cos(paL) * pr * 0.62, pr * 0.16, Math.sin(paL) * pr * 0.62, 0.70],
          [ca * pr * 1.05, pr * 0.22, sa * pr * 1.05, 0.78],
          [Math.cos(paR) * pr * 0.62, pr * 0.16, Math.sin(paR) * pr * 0.62, 0.70],
        ];
        const pv = [];
        for (let k = 0; k < 4; k++) {
          localPt.set(pts[k][0], pts[k][1], pts[k][2]).applyQuaternion(qTilt);
          localN.set(ca * 0.25, 0.95, sa * 0.25).normalize().applyQuaternion(qTilt);
          pv.push(pushVert(
            tipX + localPt.x, tipY + localPt.y, tipZ + localPt.z,
            localN.x, localN.y, localN.z,
            k === 2 ? 1.0 : 0.5, pts[k][3],
            1.0, 1.0, 1.0
          ));
        }
        idx.push(pv[0], pv[1], pv[2], pv[0], pv[2], pv[3]);
      }

      // Central raised glowing golden-cream stamen crown (5 verts, 4 tris, uv.y = 1.0)
      const sr = pr * 0.28;
      localPt.set(0, pr * 0.24, 0).applyQuaternion(qTilt);
      const stTop = pushVert(
        tipX + localPt.x, tipY + localPt.y, tipZ + localPt.z,
        dirVec.x, dirVec.y, dirVec.z,
        0.5, 1.0, 1.05, 1.02, 0.84
      );
      const stRing = [];
      for (let k = 0; k < 4; k++) {
        const ka = (k / 4) * Math.PI * 2;
        localPt.set(Math.cos(ka) * sr, pr * 0.06, Math.sin(ka) * sr).applyQuaternion(qTilt);
        stRing.push(pushVert(
          tipX + localPt.x, tipY + localPt.y, tipZ + localPt.z,
          dirVec.x, dirVec.y, dirVec.z,
          0.5, 0.96, 1.02, 0.98, 0.78
        ));
      }
      for (let k = 0; k < 4; k++) {
        idx.push(stRing[k], stRing[(k + 1) % 4], stTop);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(norm), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
    return geo;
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
    const collarFlare = Math.max(0, Number(opts.collarFlare) || 0);
    const barkRidge = opts.barkRidge !== undefined ? opts.barkRidge : 0.055;
    const twist = opts.twist !== undefined ? opts.twist : 1.45;
    const rootLobes = opts.rootLobes || 5;
    const seedPhase = opts.seedPhase || 0;
    const capTip = opts.capTip !== false;
    const capBase = opts.capBase !== false;
    const writeVertexAO = Boolean(opts.vertexAO);
    const aoStart = writeVertexAO ? (Number(opts.vertexAO.start) || 0.84) : 1.0;
    const aoEnd = writeVertexAO ? (Number(opts.vertexAO.end) || 1.02) : 1.0;
    const aoStartCol = writeVertexAO && Array.isArray(opts.vertexAO.startColor) ? opts.vertexAO.startColor : null;
    const aoEndCol = writeVertexAO && Array.isArray(opts.vertexAO.endColor) ? opts.vertexAO.endColor : null;
    const curveLen = Math.max(0.05, typeof curve.getLength === 'function' ? curve.getLength() : 1.0);
    const uvScaleV = opts.uvScaleV !== undefined ? opts.uvScaleV : (curveLen / Math.max(0.16, r0 * Math.PI * 2));

    const ringVerts = rSegs + 1;
    const rings = tSegs + 1;
    const extraTip = capTip ? 1 : 0;
    const extraBase = capBase ? 1 : 0;
    const vertCount = rings * ringVerts + extraTip + extraBase;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const colors = writeVertexAO ? new Float32Array(vertCount * 3) : null;
    const indices = [];

    const P = new THREE.Vector3();
    const T = new THREE.Vector3();
    const N = new THREE.Vector3();
    const B = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const firstP = new THREE.Vector3();
    const firstT = new THREE.Vector3(0, 1, 0);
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
        firstP.copy(P);
        firstT.copy(T);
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
      let baseR = r0 * Math.pow(ratio, Math.pow(Math.max(0, t), 0.88));
      if (collarFlare > 0 && t < 0.24) {
        const ct = 1.0 - t / 0.24;
        baseR *= 1.0 + collarFlare * ct * ct * (3.0 - 2.0 * ct);
      }
      const knotMod = 1.0 + 0.032 * Math.sin(t * Math.PI * 3.0 + seedPhase);
      const ringAO = aoStart + (aoEnd - aoStart) * Math.min(1.0, t / 0.55);

      for (let j = 0; j <= rSegs; j++) {
        const u = j / rSegs;
        const theta = j === rSegs ? 0 : u * Math.PI * 2;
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
        const dx = N.x * c + B.x * s;
        const dy = N.y * c + B.y * s;
        const dz = N.z * c + B.z * s;
        const vi = i * ringVerts + j;
        const v3 = vi * 3;
        positions[v3] = P.x + dx * rad;
        positions[v3 + 1] = P.y + dy * rad;
        positions[v3 + 2] = P.z + dz * rad;

        const v2 = vi * 2;
        uvs[v2] = u;
        uvs[v2 + 1] = t * uvScaleV;

        if (colors) {
          const downAO = 1.0 - Math.max(0, -dy) * 0.12;
          if (aoStartCol && aoEndCol) {
            const ct = Math.max(0, Math.min(1, t));
            const smC = ct * ct * (3.0 - 2.0 * ct);
            colors[v3] = Math.max(0.28, Math.min(1.06, (aoStartCol[0] + (aoEndCol[0] - aoStartCol[0]) * smC) * downAO));
            colors[v3 + 1] = Math.max(0.26, Math.min(1.06, (aoStartCol[1] + (aoEndCol[1] - aoStartCol[1]) * smC) * downAO));
            colors[v3 + 2] = Math.max(0.24, Math.min(1.06, (aoStartCol[2] + (aoEndCol[2] - aoStartCol[2]) * smC) * downAO));
          } else {
            const vAO = Math.max(0.76, Math.min(1.06, ringAO * downAO));
            colors[v3] = vAO;
            colors[v3 + 1] = vAO;
            colors[v3 + 2] = vAO;
          }
        }
      }
    }

    // Strict outward-facing CCW winding for right-handed (T, N, B) frame: (d - a) x (b - a) = B x T = +N
    for (let i = 0; i < tSegs; i++) {
      for (let j = 0; j < rSegs; j++) {
        const a = i * ringVerts + j;
        const b = (i + 1) * ringVerts + j;
        const c = (i + 1) * ringVerts + (j + 1);
        const d = i * ringVerts + (j + 1);
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }

    let extraCursor = rings * ringVerts;
    if (capTip) {
      const tipIdx = extraCursor++;
      const tipExt = Math.min(r1 * 0.8, curveLen * 0.08);
      positions[tipIdx * 3] = lastP.x + lastT.x * tipExt;
      positions[tipIdx * 3 + 1] = lastP.y + lastT.y * tipExt;
      positions[tipIdx * 3 + 2] = lastP.z + lastT.z * tipExt;
      uvs[tipIdx * 2] = 0.5;
      uvs[tipIdx * 2 + 1] = uvScaleV;
      if (colors) {
        colors[tipIdx * 3] = aoEndCol ? aoEndCol[0] : aoEnd;
        colors[tipIdx * 3 + 1] = aoEndCol ? aoEndCol[1] : aoEnd;
        colors[tipIdx * 3 + 2] = aoEndCol ? aoEndCol[2] : aoEnd;
      }
      const lastRingStart = tSegs * ringVerts;
      for (let j = 0; j < rSegs; j++) {
        indices.push(lastRingStart + j, lastRingStart + j + 1, tipIdx);
      }
    }

    if (capBase) {
      const baseIdx = extraCursor++;
      const baseExt = Math.min(r0 * 0.35, curveLen * 0.04);
      positions[baseIdx * 3] = firstP.x - firstT.x * baseExt;
      positions[baseIdx * 3 + 1] = firstP.y - firstT.y * baseExt;
      positions[baseIdx * 3 + 2] = firstP.z - firstT.z * baseExt;
      uvs[baseIdx * 2] = 0.5;
      uvs[baseIdx * 2 + 1] = 0;
      if (colors) {
        colors[baseIdx * 3] = aoStartCol ? aoStartCol[0] : aoStart;
        colors[baseIdx * 3 + 1] = aoStartCol ? aoStartCol[1] : aoStart;
        colors[baseIdx * 3 + 2] = aoStartCol ? aoStartCol[2] : aoStart;
      }
      for (let j = 0; j < rSegs; j++) {
        indices.push(j, baseIdx, j + 1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    if (colors) {
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    geo.setIndex(indices);
    geo.computeVertexNormals();
    // Seam normal weld between u=0 and u=1 to prevent dark longitudinal seam line
    const nAttr = geo.attributes.normal;
    for (let i = 0; i <= tSegs; i++) {
      const i0 = i * ringVerts;
      const i1 = i0 + rSegs;
      const nx = nAttr.getX(i0) + nAttr.getX(i1);
      const ny = nAttr.getY(i0) + nAttr.getY(i1);
      const nz = nAttr.getZ(i0) + nAttr.getZ(i1);
      const len = Math.hypot(nx, ny, nz) || 1.0;
      nAttr.setXYZ(i0, nx / len, ny / len, nz / len);
      nAttr.setXYZ(i1, nx / len, ny / len, nz / len);
    }
    nAttr.needsUpdate = true;
    return geo;
  }

  /**
   * Build a solid, outward-wound, arched-top / flat-wide-bottom creeping root lobe
   * anchored strictly on the trunk center axis `(0, 0.38 * flareH, 0)` along an exact
   * buttress ridge azimuth `theta_k`, monotonically descending into the earth (`y <= -0.14`)
   * with watertight closed caps at both ends (zero gaps, zero hollow shells!).
   */
  function buildSculptedCreepingRootGeo({
    angle = 0,
    baseRadius = 0.28,
    flareH = 0.96,
    scaleRef = 1.0,
    seed = 1,
    mossStrength = 0.26,
    mossColor = [0.74, 0.86, 0.60],
  } = {}) {
    const rng = makeHelperRng(Math.floor(seed * 613 + angle * 97));
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const sideX = -dz;
    const sideZ = dx;
    const reachVar = 0.96 + rng() * 0.10;
    const safeFlareH = Math.max(0.45, Number(flareH) || (baseRadius * 3.6));

    // Strictly monotonic decreasing control heights anchored at exact trunk center axis (0, y0, 0)
    const y0 = Math.max(0.18, 0.38 * safeFlareH);
    const y1 = Math.min(y0 - 0.03, Math.max(0.11, 0.24 * safeFlareH));
    const y2 = Math.min(y1 - 0.03, Math.max(0.05, 0.11 * safeFlareH));
    const y3 = Math.min(y2 - 0.02, 0.02 * Math.max(0.6, scaleRef));
    const y4 = Math.min(-0.14, -0.14 * Math.max(1.0, scaleRef));

    // Gentle organic lateral meander along root path (eliminates rigid ruler-straight spokes)
    const sway1 = (rng() - 0.5) * 0.24 * baseRadius;
    const sway2 = -sway1 * 0.65 + (rng() - 0.5) * 0.16 * baseRadius;
    const sway3 = sway2 * 0.72 + (rng() - 0.5) * 0.14 * baseRadius;

    const p0 = new THREE.Vector3(0, y0, 0);
    const p1 = new THREE.Vector3(dx * 0.72 * baseRadius + sideX * sway1 * 0.45, y1, dz * 0.72 * baseRadius + sideZ * sway1 * 0.45);
    const p2 = new THREE.Vector3(dx * 1.55 * baseRadius + sideX * sway1, y2, dz * 1.55 * baseRadius + sideZ * sway1);
    const p3 = new THREE.Vector3(dx * 2.25 * baseRadius * reachVar + sideX * sway2, y3, dz * 2.25 * baseRadius * reachVar + sideZ * sway2);
    const p4 = new THREE.Vector3(dx * 2.85 * baseRadius * reachVar + sideX * sway3, y4, dz * 2.85 * baseRadius * reachVar + sideZ * sway3);
    const ctrlPts = [p0, p1, p2, p3, p4];
    const curve = new THREE.CatmullRomCurve3(ctrlPts);

    // Smooth monotonic radius profile matching [p0..p4]: [0.64, 0.52, 0.36, 0.21, 0.075] * baseRadius
    const radStops = [0.64, 0.52, 0.36, 0.21, 0.075];
    const evalRootRadius = (t) => {
      const s = Math.max(0, Math.min(1, t)) * 4.0;
      const idx0 = Math.min(3, Math.floor(s));
      const f = s - idx0;
      const sm = f * f * (3.0 - 2.0 * f);
      return baseRadius * (radStops[idx0] + (radStops[idx0 + 1] - radStops[idx0]) * sm);
    };

    const tSegs = 14;
    const rSegs = 12;
    const ringVerts = rSegs + 1;
    const vertCount = (tSegs + 1) * ringVerts + 2; // +1 buried end cone tip, +1 buried start cap
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const colors = new Float32Array(vertCount * 3);
    const indices = [];

    const P = new THREE.Vector3();
    const T = new THREE.Vector3();
    const Side = new THREE.Vector3();
    const Up = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const firstT = new THREE.Vector3(dx, -0.25, dz).normalize();
    const lastT = new THREE.Vector3(dx, -0.35, dz).normalize();

    for (let i = 0; i <= tSegs; i++) {
      const t = i / tSegs;
      curve.getPoint(t, P);
      curve.getTangent(t, T);
      if (T.lengthSq() < 1e-8) T.set(dx, -0.2, dz).normalize();
      else T.normalize();
      if (i === 0) firstT.copy(T);
      if (i === tSegs) lastT.copy(T);

      Side.crossVectors(worldUp, T);
      if (Side.lengthSq() < 1e-8) Side.set(sideX, 0, sideZ);
      Side.normalize();
      Up.crossVectors(T, Side).normalize();

      const rad = evalRootRadius(t);
      for (let j = 0; j <= rSegs; j++) {
        const u = j / rSegs;
        const theta = j === rSegs ? 0 : u * Math.PI * 2;
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        // Sculpted root cross-section: rounded arched crown (+0.78*rad), wide flattened soil-hugging base (-0.54*rad)
        const wMul = 1.08 - 0.10 * s;
        const sideOff = c * rad * wMul;
        const upOff = rad * (0.66 * s + 0.12 * s * s);
        const ox = Side.x * sideOff + Up.x * upOff;
        const oy = Side.y * sideOff + Up.y * upOff;
        const oz = Side.z * sideOff + Up.z * upOff;

        const vi = i * ringVerts + j;
        const v3 = vi * 3;
        const vy = P.y + oy;
        positions[v3] = P.x + ox;
        positions[v3 + 1] = vy;
        positions[v3 + 2] = P.z + oz;

        uvs[vi * 2] = u;
        uvs[vi * 2 + 1] = t * 1.8;

        // Top-lit warm bark highlight + subtle moss transition near soil (never charcoal!)
        const topLift = 0.86 + 0.16 * Math.max(0, s * 0.5 + 0.5);
        const tipFade = 1.0 - t * 0.10;
        const mBand = Math.max(0, Math.min(1, 1.0 - (vy + 0.04 * scaleRef) / Math.max(0.08, 0.24 * scaleRef)));
        const mMix = Math.min(0.40, mBand * mossStrength * 1.15);
        const baseL = Math.max(0.76, Math.min(1.05, topLift * tipFade));
        colors[v3] = baseL * (1.0 + (mossColor[0] - 1.0) * mMix);
        colors[v3 + 1] = baseL * (1.0 + (mossColor[1] - 1.0) * mMix);
        colors[v3 + 2] = baseL * (1.0 + (mossColor[2] - 1.0) * mMix);
      }
    }

    // Strict outward-facing CCW winding for right-handed (T, Side, Up): (d - a) x (b - a) = Up x T = +Side
    for (let i = 0; i < tSegs; i++) {
      for (let j = 0; j < rSegs; j++) {
        const a = i * ringVerts + j;
        const b = (i + 1) * ringVerts + j;
        const c = (i + 1) * ringVerts + (j + 1);
        const d = i * ringVerts + (j + 1);
        indices.push(a, d, b, b, d, c);
      }
    }

    // Solid pointed end cap deeply buried underground at p4
    const tipIdx = (tSegs + 1) * ringVerts;
    const tipExt = Math.max(0.025, baseRadius * 0.12);
    positions[tipIdx * 3] = p4.x + lastT.x * tipExt;
    positions[tipIdx * 3 + 1] = Math.min(p4.y - 0.02, p4.y + lastT.y * tipExt);
    positions[tipIdx * 3 + 2] = p4.z + lastT.z * tipExt;
    uvs[tipIdx * 2] = 0.5;
    uvs[tipIdx * 2 + 1] = 1.88;
    colors[tipIdx * 3] = 0.80 * mossColor[0];
    colors[tipIdx * 3 + 1] = 0.80 * mossColor[1];
    colors[tipIdx * 3 + 2] = 0.80 * mossColor[2];
    const lastRing = tSegs * ringVerts;
    for (let j = 0; j < rSegs; j++) {
      indices.push(lastRing + j, lastRing + j + 1, tipIdx);
    }

    // Solid watertight start cap buried inside trunk center axis at p0
    const startIdx = tipIdx + 1;
    positions[startIdx * 3] = p0.x - firstT.x * baseRadius * 0.12;
    positions[startIdx * 3 + 1] = p0.y - firstT.y * baseRadius * 0.12;
    positions[startIdx * 3 + 2] = p0.z - firstT.z * baseRadius * 0.12;
    uvs[startIdx * 2] = 0.5;
    uvs[startIdx * 2 + 1] = 0.0;
    colors[startIdx * 3] = 0.84;
    colors[startIdx * 3 + 1] = 0.84;
    colors[startIdx * 3 + 2] = 0.84;
    for (let j = 0; j < rSegs; j++) {
      indices.push(j, startIdx, j + 1);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const nAttr = geo.attributes.normal;
    for (let i = 0; i <= tSegs; i++) {
      const i0 = i * ringVerts;
      const i1 = i0 + rSegs;
      const nx = nAttr.getX(i0) + nAttr.getX(i1);
      const ny = nAttr.getY(i0) + nAttr.getY(i1);
      const nz = nAttr.getZ(i0) + nAttr.getZ(i1);
      const len = Math.hypot(nx, ny, nz) || 1.0;
      nAttr.setXYZ(i0, nx / len, ny / len, nz / len);
      nAttr.setXYZ(i1, nx / len, ny / len, nz / len);
    }
    nAttr.needsUpdate = true;
    geo.userData.rootMeta = {
      angle,
      p0: p0.clone(),
      points: ctrlPts.map((pt) => pt.clone()),
      radii: radStops.map((m) => m * baseRadius),
    };
    return geo;
  }

  /**
   * AAA Sculpted Integrated Star-Fluted Root-Buttress Trunk Generator (SpeedTree / Genshin / Zelda / UE5 standard).
   * Single watertight outward-wound mesh with:
   *  - 5-6 organic world-azimuth star-radial buttress lobes (`pow(max(0, cos(a - theta_k)), 2.0)`)
   *  - 8+ dense smooth height rings across `yNorm in [0, 0.36]` flaring continuously to 2.16x-2.42x `baseR`
   *    (valley 1.14x; planter-safe 1.24x-1.34x) and anchoring cleanly down to `y = -0.18` underground
   *  - World-azimuth orthonormal frame `(U ≈ +X, V = U x T ≈ +Z)` with strict outward CCW winding
   *    and welded seam normals at u=0 / u=1
   *  - Co-aligned creeping roots anchored at exact trunk center `(0, 0.38 * flareH, 0)` along exact `theta_k`
   */
  function createSculptedRootTrunkGeometry(opts = {}) {
    const {
      height: optHeight,
      trunkHeight,
      baseRadius: optBaseR,
      radiusStart,
      trunkRadius,
      topRadius: optTopR,
      radiusEnd,
      belowGround: optBelow = 0.18,
      radialSegs: optRadial = 30,
      heightSegs: optHSegs = 22,
      fluteCount: optFlutes,
      inPlanter = false,
      seed = 1,
      leanX: optLeanX,
      leanZ: optLeanZ,
      curve: extCurve = null,
      barkRidge = 0.028,
      mossStrength = 0.26,
      mossColor = [0.74, 0.86, 0.60],
      includeCreepingRoots = false,
      creepingRootCount = 5,
      scale: optScale,
      capTop = true,
      uvScaleU = 1.0,
      uvScaleV: optUvScaleV,
    } = opts || {};

    const h = Math.max(0.35, Number(optHeight ?? trunkHeight) || 3.0);
    const r0 = Math.max(0.025, Number(optBaseR ?? radiusStart ?? trunkRadius) || 0.28);
    const r1 = Math.max(0.010, Number(optTopR ?? radiusEnd) || (r0 * 0.48));
    const scaleRef = Math.max(0.35, Number(optScale) || (r0 / 0.28));
    const belowGround = Math.max(0.18, Number(optBelow) || 0.18);
    const rSegs = Math.max(16, Math.min(44, Math.floor(Number(optRadial) || 30)));
    const hSegs = Math.max(18, Math.min(34, Math.floor(Number(optHSegs) || 22)));
    const rng = makeHelperRng(Math.floor((Number(seed) || 1) * 1091 + h * 73));

    const lx = Number.isFinite(optLeanX) ? optLeanX : ((rng() - 0.5) * 0.36 * scaleRef);
    const lz = Number.isFinite(optLeanZ) ? optLeanZ : ((rng() - 0.5) * 0.32 * scaleRef);
    const sBendX = (rng() - 0.5) * 0.16 * scaleRef;
    const sBendZ = (rng() - 0.5) * 0.14 * scaleRef;

    const flareH = Math.min(h * 0.36, Math.max(0.45, r0 * 4.2));
    const yRootAnchor = Math.min(h * 0.28, Math.max(0.18, 0.38 * flareH));

    // Vertical root-collar base passing cleanly through exact (0, yRootAnchor, 0) so creeping roots anchor at 0.000 offset
    const spineCurve = extCurve || new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -belowGround, 0),
      new THREE.Vector3(0, yRootAnchor, 0),
      new THREE.Vector3(lx * 0.60 + sBendX, h * 0.64, lz * 0.56 + sBendZ),
      new THREE.Vector3(lx * 0.68, h, lz * 0.62),
    ]);

    const fluteCount = inPlanter
      ? 5
      : Math.max(5, Math.min(6, Math.floor(Number(optFlutes) || (5 + (rng() > 0.65 ? 1 : 0)))));
    const phase0 = rng() * Math.PI * 2;
    const lobeAngles = [];
    const lobeStrengths = [];
    for (let k = 0; k < fluteCount; k++) {
      const jitter = (rng() - 0.5) * ((Math.PI * 2) / fluteCount) * 0.22;
      lobeAngles.push(phase0 + (k / fluteCount) * Math.PI * 2 + jitter);
      lobeStrengths.push(0.93 + rng() * 0.13);
    }

    const p1 = rng() * Math.PI * 2;
    const maxFlare = inPlanter
      ? (1.24 + rng() * 0.10)   // 1.24x-1.34x planter-safe convergence
      : (2.16 + rng() * 0.26);  // 2.16x-2.42x ancient-oak star buttress spread
    const valleyMult = inPlanter ? 1.05 : 1.14;
    const spiralTwist = (rng() - 0.5) * 0.22;
    const safeMossStr = Math.max(0, Math.min(0.45, Number(mossStrength) || 0));
    const mCol = Array.isArray(mossColor) && mossColor.length >= 3 ? mossColor : [0.76, 0.90, 0.62];

    const curveLen = Math.max(0.4, typeof spineCurve.getLength === 'function' ? spineCurve.getLength() : (h + belowGround));
    const uvScaleV = Number.isFinite(optUvScaleV) ? optUvScaleV : Math.max(1.2, curveLen / Math.max(0.24, r0 * Math.PI * 2));

    const smooth01 = (e0, e1, x) => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0 || 1e-6)));
      return t * t * (3.0 - 2.0 * t);
    };

    // Binary-search exact spline parameter `t` for any world height `targetY`
    const _bsPt = new THREE.Vector3();
    const tForY = (targetY) => {
      let lo = 0.0;
      let hi = 1.0;
      for (let it = 0; it < 14; it++) {
        const mid = 0.5 * (lo + hi);
        spineCurve.getPoint(mid, _bsPt);
        if (_bsPt.y < targetY) lo = mid;
        else hi = mid;
      }
      return 0.5 * (lo + hi);
    };

    const trunkCenterAtY = (y) => {
      const out = new THREE.Vector3();
      spineCurve.getPoint(tForY(y), out);
      return out;
    };

    const trunkRadiusAtY = (y) => {
      const yNorm = Math.max(0, Math.min(1, y / Math.max(1e-4, h)));
      const ratio = Math.max(1e-4, r1 / r0);
      return r0 * Math.pow(ratio, Math.pow(yNorm, 0.86));
    };

    // Smooth C1 star-radial cosine buttress lobes aligned to exact world azimuth `lobeAngles[k]`
    // plus subtle secondary rootlet ridges near soil collar for sculpted hand-painted 3A depth
    const lobeWidthScale = fluteCount === 6 ? 2.15 : 1.95;
    const evalButtressAt = (az, yNorm) => {
      const twistA = az - yNorm * spiralTwist;
      let sumW = 0.0;
      for (let k = 0; k < fluteCount; k++) {
        let da = twistA - lobeAngles[k];
        da = Math.atan2(Math.sin(da), Math.cos(da));
        const scaled = da * lobeWidthScale;
        if (Math.abs(scaled) < Math.PI * 0.5) {
          const c = Math.cos(scaled);
          sumW += (c * c) * lobeStrengths[k];
        }
      }
      // Subtle secondary root-vein flutes nestled between main buttresses near ground collar
      if (yNorm < 0.24) {
        const subFade = 1.0 - yNorm / 0.24;
        const subRidge = Math.max(0, Math.sin(twistA * fluteCount * 2.0 + p1));
        sumW += subRidge * subRidge * 0.14 * subFade * subFade * (1.0 - Math.min(1.0, sumW * 0.85));
      }
      return Math.min(1.08, sumW);
    };

    // Build height ring table with 2 underground rings + exact y=0 ring + >=8 dense flare rings in [0, 0.36*h]
    const flareRings = Math.max(8, Math.min(10, Math.floor(hSegs * 0.44)));
    const upperRings = Math.max(6, hSegs - 2 - flareRings);
    const totalRings = 2 + flareRings + upperRings + 1;
    const actualHSegs = totalRings - 1;
    const ringYTargets = new Float32Array(totalRings);
    ringYTargets[0] = -belowGround;
    ringYTargets[1] = -belowGround * 0.45;
    ringYTargets[2] = 0.0;
    for (let k = 1; k <= flareRings; k++) {
      const u = k / flareRings;
      ringYTargets[2 + k] = (Math.pow(u, 1.32) * 0.36) * h;
    }
    for (let k = 1; k <= upperRings; k++) {
      const u = k / upperRings;
      ringYTargets[2 + flareRings + k] = (0.36 + u * 0.64) * h;
    }

    const ringVerts = rSegs + 1;
    const extraTip = capTop ? 1 : 0;
    const vertCount = totalRings * ringVerts + extraTip + 1; // +1 bottom cap vertex
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const colors = new Float32Array(vertCount * 3);
    const indices = [];

    const P = new THREE.Vector3();
    const T = new THREE.Vector3();
    const U = new THREE.Vector3();
    const V = new THREE.Vector3();
    const firstP = new THREE.Vector3();
    const lastP = new THREE.Vector3();
    const lastT = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= actualHSegs; i++) {
      const t = i === 0 ? 0.0 : (i === actualHSegs ? 1.0 : tForY(ringYTargets[i]));
      spineCurve.getPoint(t, P);
      spineCurve.getTangent(t, T);
      if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
      else T.normalize();

      // World-azimuth-aligned orthonormal frame (U ≈ +X, V = U x T ≈ +Z): angle `az` IS world atan2(z, x)!
      if (Math.abs(T.x) < 0.92) {
        U.set(1, 0, 0).addScaledVector(T, -T.x).normalize();
      } else {
        U.set(0, 0, 1).addScaledVector(T, -T.z).normalize();
      }
      V.crossVectors(U, T).normalize();

      if (i === 0) firstP.copy(P);
      if (i === actualHSegs) {
        lastP.copy(P);
        lastT.copy(T);
      }

      const yNorm = Math.max(0, Math.min(1, P.y / Math.max(1e-4, h)));
      const baseR = trunkRadiusAtY(Math.max(0, P.y));
      const organicSwell = 1.0 + 0.022 * Math.sin(yNorm * Math.PI * 2.5 + phase0);

      // Smooth C1 buttress flare envelope over yNorm in [0, 0.36], continuing cleanly into underground anchor
      let flareEnv;
      if (P.y < 0) {
        const subFrac = Math.min(1.0, -P.y / Math.max(1e-4, belowGround));
        flareEnv = 1.0 + 0.05 * subFrac;
      } else if (yNorm < 0.36) {
        const u = 1.0 - yNorm / 0.36;
        // Sculptural concave bell-flare: sturdy rooted foot curving gracefully into slender trunk waist
        flareEnv = Math.pow(u, 2.15) * (0.60 + 0.40 * u);
      } else {
        flareEnv = 0.0;
      }

      for (let j = 0; j <= rSegs; j++) {
        const u = j / rSegs;
        const az = j === rSegs ? 0 : u * Math.PI * 2;
        const wave = evalButtressAt(az, yNorm);
        const flareMult = 1.0 + flareEnv * ((valleyMult - 1.0) + (maxFlare - valleyMult) * wave);

        let rad = baseR * organicSwell * flareMult;
        if (barkRidge > 0) {
          const furrow = Math.sin(az * 6.0 + yNorm * 3.4 + phase0) * 0.62
            + Math.cos(az * 4.0 - yNorm * 2.1 + p1) * 0.38;
          rad *= 1.0 + barkRidge * furrow * (1.0 - 0.45 * yNorm);
        }
        rad = Math.max(0.004, rad);

        const c = Math.cos(az);
        const s = Math.sin(az);
        const rx = (U.x * c + V.x * s) * rad;
        const ry = (U.y * c + V.y * s) * rad;
        const rz = (U.z * c + V.z * s) * rad;

        const vi = i * ringVerts + j;
        const v3 = vi * 3;
        const vx = P.x + rx;
        const vy = P.y + ry;
        const vz = P.z + rz;
        positions[v3] = vx;
        positions[v3 + 1] = vy;
        positions[v3 + 2] = vz;

        uvs[vi * 2] = u * uvScaleU;
        uvs[vi * 2 + 1] = ((P.y + belowGround) / Math.max(0.3, h + belowGround)) * uvScaleV;

        // Soft vertex color: buttress ridge lift (1.06), valley AO (0.80, never black!), & warm moss collar near soil
        const fluteLight = 0.80 + (1.06 - 0.80) * Math.min(1.0, wave);
        const fluteBlend = Math.min(1.0, flareEnv * 1.15);
        const fluteAO = 1.0 + (fluteLight - 1.0) * fluteBlend;
        const groundAO = 0.88 + 0.12 * smooth01(-belowGround, h * 0.22, vy);
        const baseL = Math.max(0.75, Math.min(1.07, fluteAO * groundAO));

        const mossBand = 1.0 - smooth01(-belowGround * 0.15, 0.26 * scaleRef, vy);
        const mossWave = Math.max(0, Math.min(1.18, 0.72 + 0.22 * Math.sin(az * 3.0 + phase0) + 0.24 * (1.0 - Math.min(1, wave))));
        const mossMix = Math.max(0, Math.min(0.42, mossBand * mossWave * safeMossStr));

        colors[v3] = baseL * (1.0 + (mCol[0] - 1.0) * mossMix);
        colors[v3 + 1] = baseL * (1.0 + (mCol[1] - 1.0) * mossMix);
        colors[v3 + 2] = baseL * (1.0 + (mCol[2] - 1.0) * mossMix);
      }
    }

    // Strict outward-facing CCW winding for world-azimuth frame (U ≈ +X, V = U x T ≈ +Z): (b - a) x (d - a) = T x V = +U
    for (let i = 0; i < actualHSegs; i++) {
      for (let j = 0; j < rSegs; j++) {
        const a = i * ringVerts + j;
        const b = (i + 1) * ringVerts + j;
        const c = (i + 1) * ringVerts + (j + 1);
        const d = i * ringVerts + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    let extraCursor = totalRings * ringVerts;
    if (capTop) {
      const tipIdx = extraCursor++;
      const tipExt = Math.min(r1 * 0.65, h * 0.05);
      positions[tipIdx * 3] = lastP.x + lastT.x * tipExt;
      positions[tipIdx * 3 + 1] = lastP.y + lastT.y * tipExt;
      positions[tipIdx * 3 + 2] = lastP.z + lastT.z * tipExt;
      uvs[tipIdx * 2] = 0.5 * uvScaleU;
      uvs[tipIdx * 2 + 1] = uvScaleV;
      colors[tipIdx * 3] = 0.98;
      colors[tipIdx * 3 + 1] = 0.98;
      colors[tipIdx * 3 + 2] = 0.98;
      const lastRingStart = actualHSegs * ringVerts;
      for (let j = 0; j < rSegs; j++) {
        indices.push(lastRingStart + j, tipIdx, lastRingStart + j + 1);
      }
    }

    // Watertight bottom cap deeply buried underground
    const botIdx = extraCursor++;
    positions[botIdx * 3] = firstP.x;
    positions[botIdx * 3 + 1] = firstP.y - 0.02;
    positions[botIdx * 3 + 2] = firstP.z;
    uvs[botIdx * 2] = 0.5 * uvScaleU;
    uvs[botIdx * 2 + 1] = 0;
    colors[botIdx * 3] = 0.80;
    colors[botIdx * 3 + 1] = 0.80;
    colors[botIdx * 3 + 2] = 0.80;
    for (let j = 0; j < rSegs; j++) {
      indices.push(j, j + 1, botIdx);
    }

    const trunkGeo = new THREE.BufferGeometry();
    trunkGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    trunkGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    trunkGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    trunkGeo.setIndex(indices);
    trunkGeo.computeVertexNormals();

    // Seam normal welding: force u=0 and u=1 ring normals to match identically (zero dark vertical back seam!)
    const nAttr = trunkGeo.attributes.normal;
    for (let i = 0; i <= actualHSegs; i++) {
      const i0 = i * ringVerts;
      const i1 = i0 + rSegs;
      const nx = nAttr.getX(i0) + nAttr.getX(i1);
      const ny = nAttr.getY(i0) + nAttr.getY(i1);
      const nz = nAttr.getZ(i0) + nAttr.getZ(i1);
      const len = Math.hypot(nx, ny, nz) || 1.0;
      nAttr.setXYZ(i0, nx / len, ny / len, nz / len);
      nAttr.setXYZ(i1, nx / len, ny / len, nz / len);
    }
    nAttr.needsUpdate = true;

    // Exact world-azimuth buttress crests directly from the trunk's star lobes `lobeAngles[k]`
    const buttressCrests = [];
    for (let k = 0; k < fluteCount; k++) {
      const ang = lobeAngles[k];
      const wave = evalButtressAt(ang, 0);
      const ridgeR = r0 * (1.0 + (valleyMult - 1.0) + (maxFlare - valleyMult) * wave);
      buttressCrests.push({ angle: ang, radius: ridgeR, theta: ang });
    }
    buttressCrests.sort((a, b) => b.radius - a.radius);

    const creepingRootsMeta = [];
    let finalGeo = trunkGeo;
    if (includeCreepingRoots && !inPlanter && buttressCrests.length > 0) {
      const desired = Math.max(2, Math.min(fluteCount, Math.floor(Number(creepingRootCount) || fluteCount)));
      const parts = [trunkGeo];
      for (let k = 0; k < desired; k++) {
        const crest = buttressCrests[k];
        const rootGeo = buildSculptedCreepingRootGeo({
          angle: crest.angle,
          baseRadius: r0,
          flareH,
          scaleRef,
          seed: seed + k * 23,
          mossStrength: safeMossStr,
          mossColor: mCol,
        });
        if (rootGeo.userData && rootGeo.userData.rootMeta) {
          creepingRootsMeta.push(rootGeo.userData.rootMeta);
        }
        parts.push(rootGeo);
      }
      finalGeo = mergeIndexedGeometries(parts);
    }

    finalGeo.userData = Object.assign({}, finalGeo.userData, {
      spineCurve,
      buttressCrests,
      creepingRoots: creepingRootsMeta,
      trunkCenterAtY,
      trunkRadiusAtY,
      flareH,
      topPoint: lastP.clone(),
      topTangent: lastT.clone(),
      baseRadius: r0,
      topRadius: r1,
      height: h,
      belowGround,
      inPlanter: Boolean(inPlanter),
      maxFlare,
      fluteCount,
    });
    finalGeo.computeBoundingBox();
    finalGeo.computeBoundingSphere();
    return finalGeo;
  }

  /**
   * Natural Genshin/Zelda-style tree root-base accent dressing (zero grey concrete/mud disc,
   * zero pale mint grass, zero white faceted golf-ball pebbles!):
   * Places 4-5 lush natural-green 3D arched grass tufts tucked inside the buttress hollows
   * plus 1-2 smooth flattened dark-mossy semi-buried river pebbles (and 3D sakura petals on cherry trees).
   */
  function buildRootBaseAccentDecorGeo({
    baseRadius = 0.28,
    maxFlare = 2.25,
    scaleRef = 1.0,
    seed = 1,
    buttressCrests = [],
    isSnow = false,
    isSakura = false,
    swMode = false,
  } = {}) {
    const rng = makeHelperRng(Math.floor(seed * 829 + 17));
    const sc = Math.max(0.25, Number(scaleRef) || 1.0);
    const rootRingR = Math.max(0.24 * sc, baseRadius * Math.min(1.65, maxFlare * 0.68));
    const parts = [];

    // Compute natural valley angles nestled between buttress ridges (where wild grass naturally grows)
    const valleyAngles = [];
    if (Array.isArray(buttressCrests) && buttressCrests.length >= 3) {
      const sorted = buttressCrests.slice().sort((a, b) => {
        const aNorm = ((a.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const bNorm = ((b.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        return aNorm - bNorm;
      });
      for (let i = 0; i < sorted.length; i++) {
        const a0 = ((sorted[i].angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        let a1 = ((sorted[(i + 1) % sorted.length].angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        if (a1 <= a0) a1 += Math.PI * 2;
        valleyAngles.push(a0 + (a1 - a0) * (0.44 + rng() * 0.12));
      }
    } else {
      const n = 5;
      const ph = rng() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        valleyAngles.push(ph + (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.25);
      }
    }

    // 1. 3-5 graceful outward-curving 3D lush lawn-green grass tufts tucked into buttress hollows
    //    Convert sRGB hex cleanly to linear RGB via THREE.Color (prevents pale mint-white blowout!)
    const tuftCount = swMode ? Math.min(3, valleyAngles.length) : Math.min(5, valleyAngles.length);
    const bladesPerTuft = swMode ? 5 : 7;
    const pos = [];
    const norm = [];
    const uv = [];
    const col = [];
    const idx = [];
    let vCursor = 0;

    const cRoot = new THREE.Color(isSnow ? 0x2d4e42 : 0x2c5827);
    const cMid  = new THREE.Color(isSnow ? 0x446d5c : 0x437c32);
    const cTip  = new THREE.Color(isSnow ? 0x6c9288 : 0x5ca13e);
    const colRoot = [cRoot.r, cRoot.g, cRoot.b];
    const colMid  = [cMid.r,  cMid.g,  cMid.b];
    const colTip  = [cTip.r,  cTip.g,  cTip.b];

    for (let t = 0; t < tuftCount; t++) {
      const ang = valleyAngles[t];
      const rad = rootRingR * (0.96 + rng() * 0.34);
      const tcx = Math.cos(ang) * rad;
      const tcz = Math.sin(ang) * rad;

      for (let b = 0; b < bladesPerTuft; b++) {
        const ba = ang + (rng() - 0.5) * 2.1;
        const spread = (0.02 + rng() * 0.11) * sc;
        const bx = tcx + Math.cos(ba) * spread;
        const bz = tcz + Math.sin(ba) * spread;
        const bh = (0.14 + rng() * 0.15) * sc;
        const bw = (0.015 + rng() * 0.008) * sc;
        const lean = (0.36 + rng() * 0.44) * bh;
        const lx = Math.cos(ba), lz = Math.sin(ba);
        const sideX = -lz, sideZ = lx;
        const hueJ = 0.90 + rng() * 0.20;

        const vBase = vCursor;
        const segs = [
          { f: 0.00, w: 1.00, y: -0.030 * sc, d: 0.0,         c: colRoot },
          { f: 0.36, w: 0.80, y: bh * 0.40,   d: lean * 0.18, c: colMid },
          { f: 0.72, w: 0.46, y: bh * 0.76,   d: lean * 0.56, c: colTip },
        ];
        for (let s = 0; s < segs.length; s++) {
          const sg = segs[s];
          const px = bx + lx * sg.d;
          const pz = bz + lz * sg.d;
          const hw = bw * sg.w;
          const nx = lx * 0.26, ny = 0.93, nz = lz * 0.26;
          const nLen = Math.hypot(nx, ny, nz) || 1.0;
          pos.push(px - sideX * hw, sg.y, pz - sideZ * hw);
          norm.push(nx / nLen, ny / nLen, nz / nLen);
          uv.push(0, sg.f);
          col.push(Math.min(1, sg.c[0] * hueJ), Math.min(1, sg.c[1] * hueJ), Math.min(1, sg.c[2] * hueJ));
          vCursor++;

          pos.push(px + sideX * hw, sg.y, pz + sideZ * hw);
          norm.push(nx / nLen, ny / nLen, nz / nLen);
          uv.push(1, sg.f);
          col.push(Math.min(1, sg.c[0] * hueJ), Math.min(1, sg.c[1] * hueJ), Math.min(1, sg.c[2] * hueJ));
          vCursor++;
        }
        // Gracefully drooping pointed blade tip
        pos.push(bx + lx * lean, bh * 0.96, bz + lz * lean);
        norm.push(lx * 0.22, 0.95, lz * 0.22);
        uv.push(0.5, 1.0);
        col.push(Math.min(1, colTip[0] * hueJ * 1.06), Math.min(1, colTip[1] * hueJ * 1.06), Math.min(1, colTip[2] * hueJ * 1.02));
        vCursor++;

        idx.push(
          vBase + 0, vBase + 1, vBase + 3,
          vBase + 0, vBase + 3, vBase + 2,
          vBase + 2, vBase + 3, vBase + 5,
          vBase + 2, vBase + 5, vBase + 4,
          vBase + 4, vBase + 5, vBase + 6
        );
      }
    }

    // Optional delicate fallen 3D sakura petals resting near cherry tree roots
    if (isSakura && !swMode) {
      const petalN = 6;
      const pColA = new THREE.Color(0xf7c6de);
      const pColB = new THREE.Color(0xfde2ee);
      for (let p = 0; p < petalN; p++) {
        const pa = rng() * Math.PI * 2;
        const pr = rootRingR * (1.08 + rng() * 0.72);
        const pcx = Math.cos(pa) * pr;
        const pcz = Math.sin(pa) * pr;
        const pRot = rng() * Math.PI * 2;
        const pLen = (0.045 + rng() * 0.025) * sc;
        const pWid = pLen * 0.66;
        const cp = Math.cos(pRot), sp = Math.sin(pRot);
        const vB = vCursor;
        const pts = [
          [0, 0.008 * sc, -pLen * 0.5],
          [-pWid, 0.015 * sc, 0.0],
          [pWid, 0.015 * sc, 0.0],
          [0, 0.020 * sc, pLen * 0.55],
        ];
        const pCol = p % 2 === 0 ? pColA : pColB;
        for (let k = 0; k < 4; k++) {
          const lx = pts[k][0], ly = pts[k][1], lz = pts[k][2];
          pos.push(pcx + lx * cp - lz * sp, ly, pcz + lx * sp + lz * cp);
          norm.push(0, 1, 0);
          uv.push(0.5, 0.5);
          col.push(pCol.r, pCol.g, pCol.b);
          vCursor++;
        }
        idx.push(vB, vB + 1, vB + 2, vB + 1, vB + 3, vB + 2);
      }
    }

    if (pos.length > 0) {
      const grassGeo = new THREE.BufferGeometry();
      grassGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      grassGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(norm), 3));
      grassGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      grassGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      grassGeo.setIndex(idx);
      parts.push(grassGeo);
    }

    // 2. 1-2 smooth flattened dark-mossy river pebbles (indexed SphereGeometry, scaleY 0.36-0.48, half-buried at y=-0.015)
    const pebbleCount = swMode ? 1 : 2;
    const stoneColA = new THREE.Color(isSnow ? 0x4d575f : 0x596254);
    const stoneColB = new THREE.Color(isSnow ? 0x5b6670 : 0x686c5f);
    const mossCapCol = new THREE.Color(isSnow ? 0x6f7e8a : 0x3e5936);
    const tmpStoneCol = new THREE.Color();

    for (let k = 0; k < pebbleCount; k++) {
      const ang = valleyAngles[(k * 2 + 1) % valleyAngles.length] + (rng() - 0.5) * 0.32;
      const dist = rootRingR * (1.12 + rng() * 0.38);
      const px = Math.cos(ang) * dist;
      const pz = Math.sin(ang) * dist;
      const rStone = (0.082 + rng() * 0.044) * sc;
      const wSegs = swMode ? 10 : 16;
      const hSegsP = swMode ? 8 : 12;
      const pGeo = new THREE.SphereGeometry(1.0, wSegs, hSegsP);
      const pPos = pGeo.attributes.position;
      const pCol = new Float32Array(pPos.count * 3);
      const rotY = rng() * Math.PI * 2;
      const cr = Math.cos(rotY), sr = Math.sin(rotY);
      const sx = rStone * (1.12 + rng() * 0.24);
      const sy = rStone * (0.36 + rng() * 0.12); // flattened 0.36..0.48 river stone
      const sz = rStone * (0.84 + rng() * 0.22);
      const embedY = -0.015 * Math.max(0.65, sc);
      tmpStoneCol.copy(stoneColA).lerp(stoneColB, rng());

      for (let vi = 0; vi < pPos.count; vi++) {
        const ux = pPos.getX(vi), uy = pPos.getY(vi), uz = pPos.getZ(vi);
        const w = 1.0 + 0.08 * Math.sin(ux * 3.1 + uz * 2.6 + k * 2.1) + 0.04 * Math.cos(uy * 2.4 - ux * 2.0);
        const lx = ux * sx * w;
        const ly = uy * sy * w + embedY;
        const lz = uz * sz * w;
        pPos.setXYZ(vi, px + lx * cr - lz * sr, ly, pz + lx * sr + lz * cr);

        const topMask = Math.max(0, Math.min(1, (uy - 0.12) * 1.35));
        const shade = 0.72 + 0.28 * Math.max(0, Math.min(1, uy * 0.55 + 0.45));
        pCol[vi * 3]     = (tmpStoneCol.r + (mossCapCol.r - tmpStoneCol.r) * topMask * 0.65) * shade;
        pCol[vi * 3 + 1] = (tmpStoneCol.g + (mossCapCol.g - tmpStoneCol.g) * topMask * 0.65) * shade;
        pCol[vi * 3 + 2] = (tmpStoneCol.b + (mossCapCol.b - tmpStoneCol.b) * topMask * 0.65) * shade;
      }
      pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
      pGeo.computeVertexNormals();
      // Weld longitudinal sphere seam normals for velvety smooth pebble shading
      const pN = pGeo.attributes.normal;
      const rowStride = wSegs + 1;
      for (let r = 0; r <= hSegsP; r++) {
        const i0 = r * rowStride;
        const i1 = i0 + wSegs;
        const nx = pN.getX(i0) + pN.getX(i1);
        const ny = pN.getY(i0) + pN.getY(i1);
        const nz = pN.getZ(i0) + pN.getZ(i1);
        const nLen = Math.hypot(nx, ny, nz) || 1.0;
        pN.setXYZ(i0, nx / nLen, ny / nLen, nz / nLen);
        pN.setXYZ(i1, nx / nLen, ny / nLen, nz / nLen);
      }
      pN.needsUpdate = true;
      parts.push(pGeo);
    }

    return mergeIndexedGeometries(parts);
  }

  /**
   * Warm luminous 3A tree bark material resolver (prefers `worldTex?.barkFlutedCedar?.()` with
   * graceful fallback to `worldTex?.bark?.()`). Calibrated albedo multipliers + gentle dark-crevice
   * shadow lift guarantee rich visible bark grain & 3D shading — zero charcoal-black trunks!
   */
  function resolveSculptedBarkMaterial(tracker, style = 'oak', opts = {}) {
    const low = String(style || 'oak').trim().toLowerCase();
    const isBirch = low === 'birch' || low === 'birchgold' || low === 'birchgreen' || low === 'silverbirch' || low === 'autumnbirch';
    const isSakura = low === 'sakura' || low === 'cherry' || low === 'plum' || low === 'peach';
    const isConifer = low === 'pine' || low === 'snowpine' || low === 'cedar' || low === 'cypress' || low === 'spruce';
    const isFrost = low === 'frost' || low === 'mapleblue' || low === 'iceviolet' || low === 'frostviolet' || low === 'wisteria';

    let barkPbr = null;
    if (isBirch) {
      // Strictly bind worldTex.bark('birch') (high-definition silver-white bark with dark charcoal lenticels)
      barkPbr = resolveBarkPbr('birch');
    } else if (typeof worldTex?.barkFlutedCedar === 'function') {
      const raw = worldTex.barkFlutedCedar(isSakura ? 'sakura' : isConifer ? 'cedar' : 'oak');
      if (raw) {
        if (raw.isTexture) {
          barkPbr = {
            map: raw,
            normalMap: raw.userData?.normalMap || worldTex?.normals?.bark || null,
            roughnessMap: raw.userData?.roughnessMap || worldTex?.roughness?.bark || null,
          };
        } else if (raw.map) {
          barkPbr = {
            map: raw.map,
            normalMap: raw.normalMap || raw.map.userData?.normalMap || worldTex?.normals?.bark || null,
            roughnessMap: raw.roughnessMap || raw.map.userData?.roughnessMap || worldTex?.roughness?.bark || null,
          };
        }
      }
    }
    if (!barkPbr) {
      barkPbr = resolveBarkPbr(isBirch ? 'birch' : isConifer ? 'pine' : 'oak');
    }

    // Calibrated dual-track albedo:
    // - With PBR texture map (ancient_bark/birch_bark already carry mid-chestnut color): bright warm tint prevents double-darkening!
    // - Without map fallback: direct luminous warm chestnut/cherry/cedar/birch base tones.
    let baseHex;
    if (barkPbr && barkPbr.map) {
      if (isBirch) baseHex = 0xe8edf4;
      else if (isFrost) baseHex = 0xdce6f5;
      else if (isSakura) baseHex = 0xf0d6d4;
      else if (isConifer) baseHex = 0xebd7c2;
      else baseHex = 0xf2dfc9;
    } else {
      if (isBirch) baseHex = 0xe4e9f0;
      else if (isFrost) baseHex = 0xa8b4c8;
      else if (isSakura) baseHex = 0xa4847c;
      else if (isConifer) baseHex = 0x9e8670;
      else baseHex = 0xa88a6d;
    }

    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      color: opts.color ?? baseHex,
      map: barkPbr?.map || null,
      normalMap: barkPbr?.normalMap || null,
      normalScale: new THREE.Vector2(isBirch ? 0.92 : 0.88, isBirch ? 0.92 : 0.88),
      roughnessMap: barkPbr?.roughnessMap || null,
      roughness: opts.roughness ?? (isBirch ? 0.88 : 0.86),
      metalness: isBirch ? 0.0 : 0.02,
      vertexColors: true,
      envMapIntensity: isBirch ? 0.44 : 0.74,
    }));

    if (isBirch) {
      // Dedicated cool matte silver-white birch bark + MIP-resistant deep charcoal horizontal lenticel cracks
      mat.customProgramCacheKey = () => 'w3d_birch_bark_contrast_v2';
      mat.onBeforeCompile = (shader) => {
        if (shader.fragmentShader.includes('/* W3D_BIRCH_BARK_CONTRAST */')) return;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            /* glsl */ `
            #include <common>
            varying vec2 vBirchUv;
            varying float vBirchObjY;
            `
          )
          .replace(
            '#include <begin_vertex>',
            /* glsl */ `
            #include <begin_vertex>
            vBirchUv = uv;
            vBirchObjY = position.y;
            `
          );

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            /* glsl */ `
            #include <common>
            /* W3D_BIRCH_BARK_CONTRAST */
            varying vec2 vBirchUv;
            varying float vBirchObjY;

            float birchHash(vec2 p) {
              p = fract(p * vec2(127.1, 311.7));
              p += dot(p, p + 34.23);
              return fract(p.x * p.y);
            }

            float birchNoise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              vec2 u = f * f * (3.0 - 2.0 * f);
              return mix(
                mix(birchHash(i), birchHash(i + vec2(1.0, 0.0)), u.x),
                mix(birchHash(i + vec2(0.0, 1.0)), birchHash(i + vec2(1.0, 1.0)), u.x),
                u.y
              );
            }

            // Evaluates crisp MIP-resistant horizontal dark charcoal lenticels, chevron branch-scar knots & basal fissures
            vec2 evalBirchMarks(vec2 uv, float objY) {
              // 1. Primary horizontal charcoal lenticel dashes (stretched horizontally along U, crisp vertical bands along V)
              float bandWarp = (birchNoise(vec2(uv.x * 2.4, uv.y * 5.2)) - 0.5) * 0.24;
              vec2 rowA = vec2(uv.x * 3.2, (uv.y + bandWarp) * 19.5);
              float rowIdA = floor(rowA.y);
              float rowFyA = abs(fract(rowA.y) - 0.5);
              float segA = birchNoise(vec2(rowA.x + birchHash(vec2(rowIdA, 3.7)) * 11.0, rowIdA * 0.37));
              float rowGateA = step(0.36, birchHash(vec2(rowIdA, 17.3)));
              float dashA = smoothstep(0.56, 0.78, segA) * (1.0 - smoothstep(0.06, 0.23, rowFyA)) * rowGateA;

              // 2. Finer secondary papery horizontal striations
              vec2 rowB = vec2(uv.x * 5.6 + 2.1, (uv.y - bandWarp * 0.6) * 34.0);
              float rowIdB = floor(rowB.y);
              float rowFyB = abs(fract(rowB.y) - 0.5);
              float segB = birchNoise(vec2(rowB.x + birchHash(vec2(rowIdB, 9.1)) * 13.0, rowIdB * 0.61));
              float rowGateB = step(0.42, birchHash(vec2(rowIdB, 29.7)));
              float dashB = smoothstep(0.60, 0.80, segB) * (1.0 - smoothstep(0.05, 0.20, rowFyB)) * rowGateB * 0.72;

              // 3. Characteristic dark charcoal diamond/chevron branch-scar knots along trunk
              vec2 kCell = vec2(uv.x * 2.0, uv.y * 2.4);
              vec2 kId = floor(kCell);
              vec2 kF = fract(kCell) - vec2(0.5);
              float kHas = step(0.62, birchHash(kId + vec2(7.3, 13.9)));
              vec2 kOff = vec2(birchHash(kId + vec2(1.7, 4.1)) - 0.5, birchHash(kId + vec2(8.3, 2.9)) - 0.5) * 0.42;
              vec2 kd = kF - kOff;
              float kChevronY = kd.y + abs(kd.x) * 0.42;
              float kDist = length(vec2(kd.x * 3.4, kChevronY * 6.8)) + (birchNoise(uv * 16.0) - 0.5) * 0.26;
              float knotMark = (1.0 - smoothstep(0.24, 0.62, kDist)) * kHas;

              // 4. Coarse fissured dark charcoal basal collar near root base (objY < 0.72m)
              float basalEnv = (1.0 - smoothstep(0.08, 0.78, objY)) * smoothstep(-0.22, 0.04, objY);
              float basalNoise = birchNoise(vec2(uv.x * 9.5, uv.y * 4.5)) * 0.65 + birchNoise(vec2(uv.x * 22.0, uv.y * 10.0)) * 0.35;
              float basalCrack = basalEnv * smoothstep(0.42, 0.68, basalNoise) * 0.88;

              // Subtle cool papery horizontal band tone variance
              float paperBand = birchNoise(vec2(uv.x * 1.6, uv.y * 8.5));
              float charcoal = clamp(max(max(dashA, dashB), max(knotMark * 0.94, basalCrack)), 0.0, 1.0);
              return vec2(charcoal, paperBand);
            }
            `
          )
          .replace(
            '#include <map_fragment>',
            /* glsl */ `
            #include <map_fragment>
            {
              vec2 bMark = evalBirchMarks(vBirchUv, vBirchObjY);
              float bChar = bMark.x;
              float bPaper = bMark.y;
              float texL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
              // Cool matte silver-white paper bark (#d7dfe9 .. #edf1f7) with sharp contrast preservation
              vec3 silverBark = mix(vec3(0.68, 0.72, 0.77), vec3(0.84, 0.87, 0.91), smoothstep(0.18, 0.85, bPaper * 0.45 + texL * 0.55));
              vec3 darkCrevice = vec3(0.055, 0.064, 0.082);
              // Deepen existing texture lenticels while preventing sun whiteout on white periderm
              float texDark = 1.0 - smoothstep(0.14, 0.56, texL);
              float totalChar = clamp(max(bChar * 0.92, texDark * 0.86), 0.0, 0.96);
              vec3 coolTex = mix(diffuseColor.rgb, silverBark, 0.52);
              diffuseColor.rgb = mix(coolTex, darkCrevice, totalChar);
              // Cap albedo cleanly so matte silver-white bark stays crisp under noon sun without dead-white clip
              diffuseColor.rgb = min(diffuseColor.rgb, vec3(0.86, 0.89, 0.93));
            }
            `
          )
          .replace(
            '#include <roughnessmap_fragment>',
            /* glsl */ `
            #include <roughnessmap_fragment>
            {
              vec2 bMarkR = evalBirchMarks(vBirchUv, vBirchObjY);
              roughnessFactor = clamp(mix(max(roughnessFactor, 0.82), 0.97, bMarkR.x), 0.80, 0.98);
            }
            `
          );
      };
    } else if (barkPbr && barkPbr.map) {
      // Subtle anti-charcoal crevice lift so deeply furrowed bark textures remain warm & sculptural in shadow
      mat.customProgramCacheKey = () => 'w3d_sculpted_bark_warm_v1';
      mat.onBeforeCompile = (shader) => {
        if (shader.fragmentShader.includes('/* W3D_BARK_WARM_LIFT */')) return;
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          /* glsl */ `
          #include <map_fragment>
          /* W3D_BARK_WARM_LIFT */
          {
            vec3 bkLift = pow(max(diffuseColor.rgb, vec3(0.004)), vec3(0.82)) * vec3(1.14, 1.10, 1.05);
            diffuseColor.rgb = mix(diffuseColor.rgb, min(bkLift, vec3(0.92)), 0.42);
          }
          `
        );
      };
    }

    return mat;
  }

  /**
   * Plan A 3x2 dual-arch curved dome foliage cluster shell (zero 90° flat X-cards!).
   * Carries analytic surface geometric normal `aGeoNormal` for smooth grazing-angle IGN fade.
   */
  function buildPlanACurvedShellGeo({
    width = 1.0,
    height = 0.94,
    segU = 4,
    segV = 3,
    archU = 0.25,
    archV = 0.20,
    droopCurve = 0.0,
    uMin = 0.0,
    uMax = 1.0,
    vMin = 0.0,
    vMax = 1.0,
    flipU = false,
  } = {}) {
    const suCnt = Math.max(2, Math.floor(segU));
    const svCnt = Math.max(2, Math.floor(segV));
    const cols = suCnt + 1;
    const rows = svCnt + 1;
    const vCount = cols * rows;

    const pos = new Float32Array(vCount * 3);
    const geoNorm = new Float32Array(vCount * 3);
    const uv = new Float32Array(vCount * 2);
    const idx = [];

    for (let iv = 0; iv < rows; iv++) {
      const fv = iv / svCnt;
      const sv = (fv - 0.5) * 2.0; // -1..1
      for (let iu = 0; iu < cols; iu++) {
        const fu = iu / suCnt;
        const su = (fu - 0.5) * 2.0; // -1..1

        const x = su * width * 0.5;
        const y = sv * height * 0.5;
        // Dual-arch dome curving gracefully backward around canopy puffs (+ optional willow drape arc)
        let z = (1.0 - su * su) * archU * width * 0.5
          + (1.0 - sv * sv) * archV * height * 0.5
          - (archU * width + archV * height) * 0.25;
        if (droopCurve) {
          // Top anchored forward, lower frond tip gracefully arches & hangs gently inward
          const dFrac = 1.0 - fv;
          z += Math.sin(fv * Math.PI) * droopCurve * 0.55 - dFrac * dFrac * droopCurve * 0.45;
        }

        const dzdx = -2.0 * su * archU;
        const dzdy = -2.0 * sv * archV;
        let nx = -dzdx;
        let ny = -dzdy;
        let nz = 1.0;
        const nLen = Math.hypot(nx, ny, nz) || 1.0;
        nx /= nLen; ny /= nLen; nz /= nLen;

        const vi = iv * cols + iu;
        pos[vi * 3] = x;
        pos[vi * 3 + 1] = y;
        pos[vi * 3 + 2] = z;

        geoNorm[vi * 3] = nx;
        geoNorm[vi * 3 + 1] = ny;
        geoNorm[vi * 3 + 2] = nz;

        uv[vi * 2] = flipU ? (uMax + (uMin - uMax) * fu) : (uMin + (uMax - uMin) * fu);
        uv[vi * 2 + 1] = vMin + (vMax - vMin) * fv;
      }
    }

    for (let iv = 0; iv < svCnt; iv++) {
      for (let iu = 0; iu < suCnt; iu++) {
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
    geo.setIndex(idx);
    return geo;
  }

  /**
   * Resolve Plan A 2x2 branchless foliage atlas by species/variant using `worldTex?.foliageAtlas?.(kind)`:
   *  - broadleaf / oak / maple / birch / apple / ginkgo / autumn / frost -> 'broadleaf'
   *  - sakura / cherry / plum / peach -> 'sakura'
   *  - pine / snowPine / cedar / cypress / spruce -> 'pine' (gracefully falls back to 'broadleaf')
   *  - willow -> 'willow' (gracefully falls back to 'broadleaf')
   *  - shrub / bush / flowerbed / rose / ivy -> 'shrub'
   */
  function resolvePlanAFoliageAtlas(style = 'oak', variant = 'tree') {
    const low = String(style || 'oak').trim().toLowerCase();
    const vLow = String(variant || 'tree').trim().toLowerCase();
    let atlasKind = 'broadleaf';

    if (low === 'sakura' || low === 'cherry' || low === 'plum' || low === 'peach') {
      atlasKind = 'sakura';
    } else if (vLow === 'bush' || vLow === 'flowerbed' || vLow === 'shrub' || low === 'shrub' || low === 'rose' || low === 'ivy') {
      atlasKind = 'shrub';
    } else if (low === 'pine' || low === 'snowpine' || low === 'cedar' || low === 'cypress' || low === 'spruce') {
      atlasKind = 'pine';
    } else if (low === 'willow') {
      atlasKind = 'willow';
    } else {
      atlasKind = 'broadleaf';
    }

    let tex = null;
    if (typeof worldTex?.foliageAtlas === 'function') {
      tex = worldTex.foliageAtlas(atlasKind);
      if (!tex && (atlasKind === 'pine' || atlasKind === 'willow')) {
        tex = worldTex.foliageAtlas('broadleaf');
      }
    }
    if (tex) {
      tex = enforceClampUnitTex(tex);
      const grid = tex.userData?.atlasGrid;
      const isAtlas2x2 = Array.isArray(grid) ? (grid[0] === 2 && grid[1] === 2) : true;
    
  return { tex, isAtlas2x2, atlasKind };
    }

    const fallback = enforceClampUnitTex(
      (typeof worldTex?.serratedLeafCluster === 'function' ? worldTex.serratedLeafCluster(style) : null)
      || (typeof worldTex?.foliageCluster === 'function' ? worldTex.foliageCluster(style) : null)
      || getSerratedLeafCardTex(style)
    );
  
  return { tex: fallback, isAtlas2x2: false, atlasKind };
  }

  /**
   * True 3D two-tier staggered 10-petal curled rose/blossom geometry (outer 5 + inner 5 + champagne stamen core).
   * Eliminates flat crossed flower cards across all flowering shrubs & garden flowerbeds!
   */
  function build3DRoseBloomGeo({ scale = 1.0 } = {}) {
    const parts = [];
    const makePetal = (radius, width, height, curlOut, tilt, lumaTop, lumaBot) => {
      const segU = 3;
      const segV = 3;
      const vCount = (segU + 1) * (segV + 1);
      const pos = new Float32Array(vCount * 3);
      const col = new Float32Array(vCount * 3);
      const uv = new Float32Array(vCount * 2);
      const idx = [];
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        const wProfile = Math.sin(Math.pow(v, 0.72) * Math.PI * 0.88);
        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU;
          const s = (u - 0.5) * 2.0;
          const px = s * width * 0.5 * (0.28 + 0.78 * wProfile);
          const cup = (1.0 - s * s) * 0.020 * scale;
          const flare = Math.pow(v, 1.55) * curlOut + Math.sin(v * Math.PI) * radius * 0.25;
          const py = v * height * Math.cos(tilt) - Math.pow(v, 2.4) * curlOut * 0.35;
          const pz = radius + v * height * Math.sin(tilt) + flare - cup;
          const vi = iv * (segU + 1) + iu;
          pos[vi * 3] = px;
          pos[vi * 3 + 1] = py;
          pos[vi * 3 + 2] = pz;
          uv[vi * 2] = u;
          uv[vi * 2 + 1] = v * 0.84; // < 0.88 marks tintable petal vertices
          const lm = lumaBot + (lumaTop - lumaBot) * (v * v * (3 - 2 * v));
          col[vi * 3] = lm;
          col[vi * 3 + 1] = lm;
          col[vi * 3 + 2] = lm;
        }
      }
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = iv * (segU + 1) + iu;
          const b = a + 1;
          const c = a + (segU + 1);
          const d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };

    for (let i = 0; i < 5; i++) {
      const g = makePetal(0.016 * scale, 0.088 * scale, 0.082 * scale, 0.038 * scale, 0.62, 1.02, 0.86);
      g.rotateY((i / 5) * Math.PI * 2);
      parts.push(g);
    }
    for (let i = 0; i < 5; i++) {
      const g = makePetal(0.009 * scale, 0.064 * scale, 0.068 * scale, 0.016 * scale, 0.30, 1.05, 0.92);
      g.rotateY((i / 5) * Math.PI * 2 + Math.PI / 5);
      g.translate(0, 0.007 * scale, 0);
      parts.push(g);
    }
    // Champagne gold stamen center (uv.y = 0.96 marks stamen untouched by petal recoloring)
    const core = new THREE.IcosahedronGeometry(0.020 * scale, 1);
    core.scale(1.0, 0.72, 1.0);
    core.translate(0, 0.032 * scale, 0);
    const vc = core.attributes.position.count;
    const cArr = new Float32Array(vc * 3);
    const uArr = new Float32Array(vc * 2);
    for (let i = 0; i < vc; i++) {
      cArr[i * 3] = 0.95;
      cArr[i * 3 + 1] = 0.79;
      cArr[i * 3 + 2] = 0.42;
      uArr[i * 2] = 0.5;
      uArr[i * 2 + 1] = 0.96;
    }
    core.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
    core.setAttribute('uv', new THREE.BufferAttribute(uArr, 2));
    parts.push(core);

    return mergeIndexedGeometries(parts);
  }

  /**
   * Zero-GC sync of real `env.sunDir`, `env.sunColor`, and time-of-day weights into foliage shader uniforms.
   */
  function syncFoliageEnvUniforms(u, env) {
    if (!u || !env || typeof env !== 'object') return;
    if (u.uSunDir && env.sunDir) {
      if (Array.isArray(env.sunDir) && env.sunDir.length >= 3) {
        u.uSunDir.value.set(env.sunDir[0], env.sunDir[1], env.sunDir[2]);
      } else if (typeof env.sunDir.x === 'number') {
        u.uSunDir.value.set(env.sunDir.x, env.sunDir.y, env.sunDir.z);
      }
      if (u.uSunDir.value.lengthSq() > 1e-6) u.uSunDir.value.normalize();
    }
    if (u.uGfSunDir && env.sunDir) {
      if (Array.isArray(env.sunDir) && env.sunDir.length >= 3) {
        u.uGfSunDir.value.set(env.sunDir[0], env.sunDir[1], env.sunDir[2]);
      } else if (typeof env.sunDir.x === 'number') {
        u.uGfSunDir.value.set(env.sunDir.x, env.sunDir.y, env.sunDir.z);
      }
      if (u.uGfSunDir.value.lengthSq() > 1e-6) u.uGfSunDir.value.normalize();
    }
    if (env.sunColor) {
      if (u.uSunColor) u.uSunColor.value.set(env.sunColor);
      if (u.uGfSunColor) u.uGfSunColor.value.set(env.sunColor);
    }
    const w = resolveTimeWeights(env);
    if (u.uSunFactor) u.uSunFactor.value = w.sun;
    if (u.uDusk) u.uDusk.value = w.dusk;
    if (u.uNight) u.uNight.value = w.night;
    if (u.uGfSunFactor) u.uGfSunFactor.value = w.sun;
    if (u.uGfDusk) u.uGfDusk.value = w.dusk;
    if (u.uGfNight) u.uGfNight.value = w.night;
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
    return getSharedCanvasTex('craft_birch_bark_v2', 512, 512, (ctx, w, h) => {
      const rng = makeHelperRng(33091);
      // Cool matte silver-white papery birch periderm (#d8dfe8 .. #edf1f6)
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0.0, '#d8e0ea');
      grad.addColorStop(0.32, '#e6ecf4');
      grad.addColorStop(0.55, '#eef2f7');
      grad.addColorStop(0.82, '#e0e7f0');
      grad.addColorStop(1.0, '#d8e0ea');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle cool silver-slate horizontal papery bark bands
      for (let i = 0; i < 42; i++) {
        const y = rng() * h;
        const bh = 5 + rng() * 16;
        ctx.fillStyle = rng() > 0.45
          ? `rgba(176,186,198,${(0.14 + rng() * 0.16).toFixed(2)})`
          : `rgba(244,248,252,${(0.18 + rng() * 0.18).toFixed(2)})`;
        ctx.fillRect(0, y, w, bh);
      }

      // Crisp high-contrast deep charcoal horizontal lenticels (wrap-safe)
      for (let i = 0; i < 210; i++) {
        const y = rng() * h;
        const x = rng() * w;
        const bold = rng() > 0.48;
        const lw = bold ? (32 + rng() * 110) : (14 + rng() * 48);
        const lh = bold ? (2.6 + rng() * 5.2) : (1.2 + rng() * 2.4);
        ctx.fillStyle = bold
          ? `rgba(24,29,38,${(0.72 + rng() * 0.24).toFixed(2)})`
          : `rgba(48,56,68,${(0.45 + rng() * 0.35).toFixed(2)})`;
        ctx.fillRect(x, y, lw, lh);
        if (x + lw > w) ctx.fillRect(x - w, y, lw, lh);
      }

      // Signature dark charcoal chevron branch-scar knots
      for (let k = 0; k < 10; k++) {
        const kx = rng() * w;
        const ky = 36 + rng() * (h - 72);
        const krx = 16 + rng() * 24;
        const kry = 7 + rng() * 11;
        ctx.fillStyle = 'rgba(22,26,34,0.88)';
        for (const ox of [0, -w, w]) {
          ctx.beginPath();
          ctx.moveTo(kx + ox - krx, ky + kry * 0.55);
          ctx.quadraticCurveTo(kx + ox, ky - kry, kx + ox + krx, ky + kry * 0.55);
          ctx.quadraticCurveTo(kx + ox, ky + kry * 0.20, kx + ox - krx, ky + kry * 0.55);
          ctx.closePath();
          ctx.fill();
        }
      }
    }, { srgb: true, repeat: true });
  }

  function resolveBarkPbr(style = 'oak') {
    const raw = typeof worldTex?.bark === 'function' ? worldTex.bark(style) : null;
    if (raw) {
      if (raw.isTexture) {
      
  return {
          map: raw,
          normalMap: raw.userData?.normalMap || worldTex?.normals?.bark || worldTex?.normals?.walnut || null,
          roughnessMap: raw.userData?.roughnessMap || worldTex?.roughness?.bark || worldTex?.roughness?.walnut || null,
        };
      }
      const map = raw.map || null;
    
  return {
        map,
        normalMap: raw.normalMap || map?.userData?.normalMap || worldTex?.normals?.bark || worldTex?.normals?.walnut || null,
        roughnessMap: raw.roughnessMap || map?.userData?.roughnessMap || worldTex?.roughness?.bark || worldTex?.roughness?.walnut || null,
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

  /**
   * Pure monolithic carved snow-porcelain marble / fine stone PBR (zero ashlar brick grout or zebra stripes).
   * Prefers `worldTex.carvedMarble?.()` when available, gracefully falling back to `marble` / `plaster` PBR channels.
   */
  function resolveCarvedMarblePbr(tone = 'porcelain') {
    const raw = typeof worldTex?.carvedMarble === 'function' ? worldTex.carvedMarble(tone) : null;
    if (raw) {
      if (raw.isTexture) {
        const nMap = raw.userData?.normalMap || worldTex?.normals?.marble || worldTex?.normals?.plaster || null;
        const rMap = raw.userData?.roughnessMap || worldTex?.roughness?.marble || worldTex?.roughness?.plaster || null;
        const bMap = !nMap ? (raw.userData?.bumpMap || getBumpTex('marble') || getBumpTex('plaster')) : null;
      
  return { map: raw, normalMap: nMap, roughnessMap: rMap, bumpMap: bMap };
      }
      const map = raw.map || null;
      const nMap = raw.normalMap || map?.userData?.normalMap || worldTex?.normals?.marble || worldTex?.normals?.plaster || null;
      const rMap = raw.roughnessMap || map?.userData?.roughnessMap || worldTex?.roughness?.marble || worldTex?.roughness?.plaster || null;
      const bMap = !nMap ? (raw.bumpMap || map?.userData?.bumpMap || getBumpTex('marble') || getBumpTex('plaster')) : null;
    
  return { map, normalMap: nMap, roughnessMap: rMap, bumpMap: bMap };
    }
    const nMap = worldTex?.normals?.marble || worldTex?.normals?.plaster || texLib?.marble?.normalMap || null;
    const rMap = worldTex?.roughness?.marble || worldTex?.roughness?.plaster || texLib?.marble?.roughnessMap || null;
    const bMap = !nMap ? (getBumpTex('marble') || getBumpTex('plaster')) : null;
  
  return { map: null, normalMap: nMap, roughnessMap: rMap, bumpMap: bMap };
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
   * by preferring tex.userData.emissiveMap, binding async/Image-backed GPT textures directly
   * so they update seamlessly on load, or deriving a dark-lead-masked emissive texture once for canvases.
   */
  function enforceClampUnitTex(tex) {
    if (!tex || !tex.isTexture) return tex;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if (tex.repeat && typeof tex.repeat.set === 'function') tex.repeat.set(1, 1);
    if (tex.offset && typeof tex.offset.set === 'function') tex.offset.set(0, 0);
    return tex;
  }

  /**
   * Ensure stained-glass lead cames remain rich dark iron (never glowing washed-out grey)
   * by preferring tex.userData.emissiveMap, binding async/WebP-backed GPT textures directly
   * so they update seamlessly on load, or deriving a dark-lead-masked emissive texture once for canvases.
   */
  function getStainedGlassEmissiveTex(tex, cacheKey) {
    if (!tex) return null;
    if (tex.userData && tex.userData.emissiveMap) return tex.userData.emissiveMap;
    if (tex.userData && (tex.userData.url || tex.userData.artKey || tex.userData.isAsync || tex.userData.isFallback || tex.userData.gptAsset || tex.userData.asyncUrl)) {
      return tex;
    }
    const img = tex.image;
    if (!img || typeof document === 'undefined' || !document.createElement) return tex;
    if (typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement) return tex;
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
   * Soft painterly Ghibli micro-leaf cloud alpha card.
   * Always delegates first to `worldTex.serratedLeafCluster` / `worldTex.foliageCluster`
   * (5 baked 80-leaf GPT Ghibli atlases); fallback draws soft rounded micro-leaves (zero jagged spikes!).
   */
  function getSerratedLeafCardTex(style = 'mapleRed') {
    if (worldTex && typeof worldTex.serratedLeafCluster === 'function') {
      const tex = worldTex.serratedLeafCluster(style);
      if (tex) return tex;
    }
    if (worldTex && typeof worldTex.foliageCluster === 'function') {
      const tex = worldTex.foliageCluster(style);
      if (tex) return tex;
    }
    const key = 'ghibli_soft_leaf_' + style;
    return getSharedCanvasTex(key, 256, 256, (ctx, w, h) => {
      const seed = key.split('').reduce((acc, ch) => ((acc * 37) + ch.charCodeAt(0)) | 0, 4219);
      const rng = makeHelperRng(Math.abs(seed) + 19);
      ctx.clearRect(0, 0, w, h);

      const isConifer = style === 'snowPine' || style === 'pine' || style === 'cedar' || style === 'cypress';
      const isSakura = style === 'cherry' || style === 'sakura';

      const palettes = {
        mapleRed: ['#942b28', '#b83c2e', '#d95738', '#ee7a44', '#ffd288'],
        mapleBlue: ['#345c9c', '#487ec4', '#65a2e2', '#8cc4f4', '#eaf6ff'],
        cherry: ['#c4628c', '#de7fa8', '#f0a2c4', '#fac4dc', '#fff8fb'],
        sakura: ['#c4628c', '#de7fa8', '#f0a2c4', '#fac4dc', '#fff8fb'],
        birch: ['#4a7a34', '#6ea242', '#94c454', '#bede6e', '#eff5b2'],
        oak: ['#346c38', '#468642', '#62a44c', '#82be58', '#c6e684'],
        willow: ['#346c38', '#488846', '#68ab58', '#92cc72', '#cdeca0'],
        frost: ['#345c9c', '#487ec4', '#65a2e2', '#9cd2fa', '#eef9ff'],
        autumn: ['#94421e', '#c05e24', '#e0842c', '#f5b244', '#ffe086'],
        snowPine: ['#285240', '#386c52', '#4c8660', '#a8cee2', '#f0f7ff'],
        pine: ['#285240', '#356a4e', '#48845c', '#639f6c', '#98c49e'],
        cedar: ['#26524a', '#366c5e', '#4c8876', '#6ca692', '#a4d2c0'],
        cypress: ['#244e3a', '#34684a', '#48845a', '#649e6c', '#92c48c'],
      };
      const pal = palettes[style] || palettes.oak;

      const count = isConifer ? 96 : 92;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.5;
        const rad = Math.pow(rng(), 0.68) * 86;
        const lx = 128 + Math.cos(ang) * rad * 1.04;
        const ly = 128 + Math.sin(ang) * rad * 0.94;
        const topLight = Math.max(0, Math.min(1, (1.0 - ly / h) * 0.60 + rng() * 0.40));
        const ci = Math.min(pal.length - 1, Math.max(0, Math.floor(topLight * pal.length)));
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(ang + (rng() - 0.5) * 0.9);
        ctx.fillStyle = pal[ci];
        if (isSakura && i % 3 !== 0) {
          const pr = 6 + rng() * 6;
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(Math.cos(pa) * pr * 0.55, Math.sin(pa) * pr * 0.55, pr * 0.5, pr * 0.36, pa, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (isConifer) {
          const len = 10 + rng() * 9;
          ctx.strokeStyle = pal[ci];
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          for (let k = -2; k <= 2; k++) {
            const ka = k * 0.28;
            ctx.beginPath();
            ctx.moveTo(0, 2);
            ctx.lineTo(Math.sin(ka) * len, -Math.cos(ka) * len);
            ctx.stroke();
          }
        } else {
          const rw = 5 + rng() * 6;
          const rh = 8 + rng() * 8;
          ctx.beginPath();
          ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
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
    frameColor = 0xdde5f0,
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

    // Pure monolithic carved snow-porcelain marble PBR with tactile micro-relief & baked crevice AO
    const stonePbr = resolveCarvedMarblePbr('porcelain');
    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: frameColor,
      map: stonePbr.map,
      normalMap: stonePbr.normalMap,
      normalScale: new THREE.Vector2(0.52, 0.52),
      bumpMap: stonePbr.normalMap ? null : stonePbr.bumpMap,
      bumpScale: 0.014,
      roughnessMap: stonePbr.roughnessMap,
      roughness: stonePbr.map ? 0.62 : 0.58,
      metalness: 0.05,
      vertexColors: true,
    }));
    const darkStoneCol = new THREE.Color(frameColor).multiplyScalar(0.87);
    const chamferMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: darkStoneCol,
      map: stonePbr.map,
      normalMap: stonePbr.normalMap,
      normalScale: new THREE.Vector2(0.46, 0.46),
      bumpMap: stonePbr.normalMap ? null : stonePbr.bumpMap,
      bumpScale: 0.012,
      roughnessMap: stonePbr.roughnessMap,
      roughness: stonePbr.map ? 0.66 : 0.62,
      metalness: 0.05,
      vertexColors: true,
    }));

    // 1. Exact-fit Lancet Sainte-Chapelle Stained Glass Pane embedded cleanly into the stone groove
    const glassTex = enforceClampUnitTex(typeof worldTex?.stainedGlass === 'function' ? worldTex.stainedGlass(theme) : null);
    const glassEmissive = enforceClampUnitTex(glassTex?.userData?.emissiveMap || getStainedGlassEmissiveTex(glassTex, 'gothic_' + theme));
    const glassNormal = enforceClampUnitTex(glassTex?.userData?.normalMap || null);
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: glassTex,
      emissiveMap: glassEmissive,
      normalMap: glassNormal,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.76,
      roughness: 0.16,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }));

    // Embed glass edge slightly into stone chamfer recess (zero side/top seam gaps) while keeping UV strictly normalized [0..1]
    const { arch: innerArch } = buildLancetArchShape(safeW, rise, bottomY, springY, 24);
    const { shape: glassShape } = buildLancetArchShape(safeW + 0.04, rise + 0.03, bottomY - 0.02, springY, 24);
    const glassGeo = tracker.geo(new THREE.ShapeGeometry(glassShape, 24));
    const gPos = glassGeo.attributes.position;
    const gUv = glassGeo.attributes.uv;
    const totalPaneH = Math.max(0.1, apexY - bottomY);
    for (let i = 0; i < gPos.count; i++) {
      const u = Math.max(0, Math.min(1, (gPos.getX(i) + halfW) / safeW));
      const v = Math.max(0, Math.min(1, (gPos.getY(i) - bottomY) / totalPaneH));
      gUv.setXY(i, u, v);
    }
    gUv.needsUpdate = true;
    const pane = new THREE.Mesh(glassGeo, glassMat);
    pane.position.z = -0.045;
    g.add(pane);

    // 2. Deep Recessed Splayed Stone Surround (Outer bevel reveal + inner chamfer molding — zero face occlusion)
    const outerPad = Math.max(0.24, Math.min(0.42, safeW * 0.135));
    const midPad = outerPad * 0.48;
    const outerSpan = safeW + outerPad * 2;
    const midSpan = safeW + midPad * 2;
    const outerRise = rise + outerPad * 1.18;
    const midRise = rise + midPad * 1.12;

    const { shape: outerFrameShape, outer: outerArch } = buildLancetArchFrameShape(
      outerSpan, outerRise, midSpan, midRise, bottomY - 0.04, springY, 22
    );
    const outerFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(outerFrameShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.046,
      bevelSize: 0.038,
      bevelSegments: 3,
      curveSegments: 22,
    }));
    outerFrameGeo.translate(0, 0, -0.09);
    applyVerticalCavityAO(outerFrameGeo, {
      minY: bottomY - 0.04,
      maxY: outerArch.apexY,
      bottomBand: 0.14,
      bottomStrength: 0.20,
      topBand: 0.08,
      topStrength: 0.10,
      downwardStrength: 0.18,
      intradosArch: { innerHalfW: halfW, springY, innerApexY: apexY, depth: 0.36, strength: 0.17 },
    });
    const outerFrameMesh = new THREE.Mesh(outerFrameGeo, stoneMat);
    outerFrameMesh.castShadow = true;
    outerFrameMesh.receiveShadow = true;
    g.add(outerFrameMesh);

    const { shape: chamferFrameShape } = buildLancetArchFrameShape(
      midSpan + 0.02, midRise + 0.02, safeW - 0.015, rise - 0.015, bottomY - 0.02, springY, 22
    );
    const chamferGeo = tracker.geo(new THREE.ExtrudeGeometry(chamferFrameShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.026,
      bevelSegments: 2,
      curveSegments: 22,
    }));
    chamferGeo.translate(0, 0, -0.07);
    applyVerticalCavityAO(chamferGeo, {
      minY: bottomY - 0.02,
      maxY: apexY,
      bottomBand: 0.14,
      bottomStrength: 0.22,
      downwardStrength: 0.22,
      intradosArch: { innerHalfW: halfW, springY, innerApexY: apexY, depth: 0.24, strength: 0.20 },
    });
    g.add(new THREE.Mesh(chamferGeo, chamferMat));

    // Protruding Gothic Dripstone Hood Mold (Label Archivolt) framing the exterior arch
    const hoodArch = samplePointedArchPts(outerSpan + 0.14, outerRise + 0.14, springY, 22);
    const hoodPts3 = hoodArch.pts.map((p) => new THREE.Vector3(p.x, p.y, 0.27));
    const hoodCurve = new THREE.CatmullRomCurve3(hoodPts3);
    const hoodGeo = tracker.geo(new THREE.TubeGeometry(hoodCurve, 34, Math.max(0.052, outerPad * 0.21), 8, false));
    applyVerticalCavityAO(hoodGeo, { bottomStrength: 0.06, topStrength: 0.08, downwardStrength: 0.22 });
    g.add(new THREE.Mesh(hoodGeo, stoneMat));

    const detailGeos = [];
    // Springline chamfered label stops + engaged jamb colonnettes nestled strictly inside perimeter splays
    const colR = Math.max(0.042, outerPad * 0.175);
    const colH = Math.max(0.4, springY - bottomY);
    const stopProfile = [
      new THREE.Vector2(0.002, -outerPad * 0.22),
      new THREE.Vector2(outerPad * 0.14, -outerPad * 0.18),
      new THREE.Vector2(outerPad * 0.24, -outerPad * 0.06),
      new THREE.Vector2(outerPad * 0.30, outerPad * 0.06),
      new THREE.Vector2(outerPad * 0.26, outerPad * 0.16),
      new THREE.Vector2(0.002, outerPad * 0.18),
    ];
    for (const side of [-1, 1]) {
      // Sculpted octagonal beveled label stop boss (zero raw 90-deg box!)
      const stop = new THREE.LatheGeometry(stopProfile, 8);
      stop.rotateY(Math.PI / 8);
      stop.translate(side * (hoodArch.halfSpan + 0.04), springY - 0.02, 0.27);
      detailGeos.push(stop);

      // Engaged colonnette shaft nestled inside the splay
      const colX = side * (halfW + midPad * 0.68);
      const shaftG = new THREE.CylinderGeometry(colR, colR * 1.05, colH, 12);
      shaftG.translate(colX, bottomY + colH * 0.5, 0.15);
      detailGeos.push(shaftG);

      // Turned classical ogee colonnette capital & attic base
      const capG = new THREE.LatheGeometry([
        new THREE.Vector2(colR * 0.98, -colR * 1.25),
        new THREE.Vector2(colR * 1.24, -colR * 0.95),
        new THREE.Vector2(colR * 1.08, -colR * 0.62),
        new THREE.Vector2(colR * 1.46, colR * 0.18),
        new THREE.Vector2(colR * 1.72, colR * 0.68),
        new THREE.Vector2(colR * 1.66, colR * 1.02),
      ], 12);
      capG.translate(colX, springY - colR * 0.68, 0.15);
      detailGeos.push(capG);
      const baseG = new THREE.LatheGeometry([
        new THREE.Vector2(colR * 1.66, 0),
        new THREE.Vector2(colR * 1.66, colR * 0.45),
        new THREE.Vector2(colR * 1.38, colR * 0.92),
        new THREE.Vector2(colR * 1.44, colR * 1.32),
        new THREE.Vector2(colR * 1.08, colR * 1.85),
      ], 12);
      baseG.translate(colX, bottomY, 0.15);
      detailGeos.push(baseG);
    }

    // Sloped dripstone sill + twin sculpted scrolled corbel brackets beneath
    const sillW = outerSpan + 0.36;
    const sillShape = new THREE.Shape();
    sillShape.moveTo(-0.14, 0);
    sillShape.lineTo(0.38, -0.06);
    sillShape.lineTo(0.38, -0.18);
    sillShape.lineTo(0.30, -0.24);
    sillShape.lineTo(-0.14, -0.24);
    sillShape.closePath();
    const sillGeo = new THREE.ExtrudeGeometry(sillShape, { depth: sillW, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 });
    sillGeo.rotateY(Math.PI * 0.5);
    sillGeo.translate(-sillW * 0.5, bottomY + 0.01, 0);
    detailGeos.push(sillGeo);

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
    finial.translate(0, outerArch.apexY + 0.12, 0.23);
    detailGeos.push(finial);

    // 3. Refined Perimeter Intrados Stone Rib + Slender Gothic Stone Springline Transom & Fine Central Mullion
    const intradosR = Math.max(0.020, Math.min(0.038, safeW * 0.014));
    const innerArchPts3 = innerArch.pts.map((p) => new THREE.Vector3(p.x, p.y, 0.032));
    const innerArchCurve = new THREE.CatmullRomCurve3(innerArchPts3);
    detailGeos.push(new THREE.TubeGeometry(innerArchCurve, 28, intradosR, 8, false));

    // Slender vertical perimeter jamb beads hugging left/right inner glass groove edges
    const jambBeadH = Math.max(0.3, springY - bottomY);
    for (const side of [-1, 1]) {
      const bead = new THREE.CylinderGeometry(intradosR * 0.92, intradosR * 0.96, jambBeadH, 8);
      bead.translate(side * (halfW - intradosR * 0.2), bottomY + jambBeadH * 0.5, 0.032);
      detailGeos.push(bead);
    }

    // Slender carved Gothic springline transom bar & delicate razor-slim central stone mullion (sits cleanly in front of glass)
    const transomR = Math.max(0.013, intradosR * 0.62);
    const transomBar = new THREE.CylinderGeometry(transomR, transomR, safeW - 0.02, 8);
    transomBar.rotateZ(Math.PI * 0.5);
    transomBar.translate(0, springY, 0.028);
    detailGeos.push(transomBar);

    const mullionR = Math.max(0.012, Math.min(0.022, safeW * 0.0075));
    const mullionShaft = new THREE.CylinderGeometry(mullionR, mullionR * 1.06, jambBeadH, 8);
    mullionShaft.translate(0, bottomY + jambBeadH * 0.5, 0.024);
    detailGeos.push(mullionShaft);

    const mergedDetails = tracker.geo(mergeIndexedGeometries(detailGeos));
    applyVerticalCavityAO(mergedDetails, {
      minY: bottomY - 0.5,
      maxY: outerArch.apexY + 0.2,
      bottomBand: 0.14,
      bottomStrength: 0.20,
      downwardStrength: 0.20,
      cavityBands: [
        { y: bottomY - 0.20, halfSpan: 0.24, strength: 0.18 },
        { y: springY - colR * 0.6, halfSpan: 0.22, strength: 0.16 },
      ],
    });
    const detailMesh = new THREE.Mesh(mergedDetails, stoneMat);
    detailMesh.castShadow = true;
    detailMesh.receiveShadow = true;
    g.add(detailMesh);

    // 4. Preserve original Volumetric God-Ray Shaft logic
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
        // Jewel-rich Sainte-Chapelle stained-glass emissive band (0.68 - 0.90 normal; zero washed-out blowout)
        glassMat.emissiveIntensity = Math.min(0.98, 0.68 + sun * 0.14 + dusk * 0.08 + flash * 0.12);
        if (shaftHandle) {
          shaftHandle.update(elapsed, e);
        }
      },
    };
  }

  /**
   * Notre-Dame / Sainte-Chapelle 3D Cathedral Rose Window
   * Strict [0..1] normalized CircleGeometry UVs + ClampToEdgeWrapping, deep beveled carved snow-porcelain
   * marble surround + 24 radial voussoirs + slender 3D Gothic stone radial tracery (12 ribs aligned with the
   * 12 rose petals at 15deg+i*30deg + inner medallion ring + mid arcade ring + outer perimeter bezel).
   */
  function createRoseWindow(tracker, { radius = 2.6, theme = 'cobalt' } = {}) {
    const g = new THREE.Group();
    const R = Math.max(0.6, Number(radius) || 2.6);

    const tex = enforceClampUnitTex(typeof worldTex?.roseWindow === 'function' ? worldTex.roseWindow(theme) : null);
    const emTex = enforceClampUnitTex(tex?.userData?.emissiveMap || getStainedGlassEmissiveTex(tex, 'rose_' + theme));
    const normTex = enforceClampUnitTex(tex?.userData?.normalMap || null);
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: emTex,
      normalMap: normTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.74,
      transparent: true,
      roughness: 0.16,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }));

    const discGeo = tracker.geo(new THREE.CircleGeometry(R * 0.99, 64));
    // Explicitly enforce exact [0..1] radial UV normalization across the rose disc
    const dPos = discGeo.attributes.position;
    const dUv = discGeo.attributes.uv;
    const invDiam = 1 / (R * 1.98);
    for (let i = 0; i < dPos.count; i++) {
      const u = Math.max(0, Math.min(1, dPos.getX(i) * invDiam + 0.5));
      const v = Math.max(0, Math.min(1, dPos.getY(i) * invDiam + 0.5));
      dUv.setXY(i, u, v);
    }
    dUv.needsUpdate = true;
    const disc = new THREE.Mesh(discGeo, mat);
    disc.position.z = -0.05;
    g.add(disc);

    // Pure monolithic carved snow-porcelain marble PBR (zero ashlar brick grout / dark blotches)
    const stonePbr = resolveCarvedMarblePbr('porcelain');
    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2e9f3,
      map: stonePbr.map,
      normalMap: stonePbr.normalMap,
      normalScale: new THREE.Vector2(0.36, 0.36),
      bumpMap: stonePbr.normalMap ? null : stonePbr.bumpMap,
      bumpScale: 0.010,
      roughnessMap: stonePbr.roughnessMap,
      roughness: stonePbr.map ? 0.52 : 0.48,
      metalness: 0.06,
    }));
    const chamferMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbd6e5,
      map: stonePbr.map,
      normalMap: stonePbr.normalMap,
      normalScale: new THREE.Vector2(0.30, 0.30),
      bumpMap: stonePbr.normalMap ? null : stonePbr.bumpMap,
      bumpScale: 0.008,
      roughnessMap: stonePbr.roughnessMap,
      roughness: stonePbr.map ? 0.58 : 0.54,
      metalness: 0.06,
    }));
    const goldAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2c275,
      roughness: 0.30,
      metalness: 0.82,
    }));

    // 1. Deep recessed double-stepped chamfered circular outer stone molding
    const rimW = Math.max(0.18, R * 0.13);
    const outerRingShape = new THREE.Shape();
    outerRingShape.absarc(0, 0, R + rimW, 0, Math.PI * 2, false);
    const outerHole = new THREE.Path();
    outerHole.absarc(0, 0, R * 0.975, 0, Math.PI * 2, true);
    outerRingShape.holes.push(outerHole);
    const outerRingGeo = tracker.geo(new THREE.ExtrudeGeometry(outerRingShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.048,
      bevelSize: 0.04,
      bevelSegments: 3,
      curveSegments: 48,
    }));
    outerRingGeo.translate(0, 0, -0.09);
    const outerRingMesh = new THREE.Mesh(outerRingGeo, stoneMat);
    outerRingMesh.castShadow = true;
    outerRingMesh.receiveShadow = true;
    g.add(outerRingMesh);

    // Recessed inner chamfered stone reveal framing the stained glass edge cleanly
    const innerRevealShape = new THREE.Shape();
    innerRevealShape.absarc(0, 0, R * 0.995, 0, Math.PI * 2, false);
    const innerRevealHole = new THREE.Path();
    innerRevealHole.absarc(0, 0, R * 0.955, 0, Math.PI * 2, true);
    innerRevealShape.holes.push(innerRevealHole);
    const innerRevealGeo = tracker.geo(new THREE.ExtrudeGeometry(innerRevealShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.022,
      bevelSegments: 2,
      curveSegments: 48,
    }));
    innerRevealGeo.translate(0, 0, -0.07);
    g.add(new THREE.Mesh(innerRevealGeo, chamferMat));

    // 2. Sculpted Cathedral Stonework: 24 Radial Voussoirs + Outer Hood Mold + Slender 3D Gothic Radial Tracery
    const traceryGeos = [];
    const ribR = Math.max(0.018, R * 0.0115);

    // 24 alternating radial stone voussoir arch blocks strictly outside the glass opening
    const voussoirCount = 24;
    for (let v = 0; v < voussoirCount; v++) {
      const a = (v / voussoirCount) * Math.PI * 2;
      const arcW = (Math.PI * 2 * (R + rimW * 0.58)) / voussoirCount * 0.84;
      const vDepth = v % 2 === 0 ? 0.12 : 0.08;
      const vb = new THREE.BoxGeometry(rimW * 1.02, arcW, vDepth);
      vb.rotateZ(a);
      vb.translate(Math.cos(a) * (R + rimW * 0.56), Math.sin(a) * (R + rimW * 0.56), 0.25 + vDepth * 0.45);
      traceryGeos.push(vb);
    }

    // Protruding outer dripstone hood torus encircling the voussoirs
    const hoodRing = new THREE.TorusGeometry(R + rimW * 1.02, Math.max(0.036, rimW * 0.20), 10, 56);
    hoodRing.translate(0, 0, 0.27);
    traceryGeos.push(hoodRing);

    // Refined slender concentric Gothic stone rings (outer bezel + mid arcade ring + open inner medallion ring)
    const outerBezel = new THREE.TorusGeometry(R * 0.962, ribR * 1.32, 10, 56);
    outerBezel.translate(0, 0, 0.075);
    traceryGeos.push(outerBezel);

    const midArcadeRing = new THREE.TorusGeometry(R * 0.71, ribR * 0.78, 8, 56);
    midArcadeRing.translate(0, 0, 0.042);
    traceryGeos.push(midArcadeRing);

    const innerMedallionRing = new THREE.TorusGeometry(R * 0.215, ribR * 0.86, 8, 48);
    innerMedallionRing.translate(0, 0, 0.048);
    traceryGeos.push(innerMedallionRing);

    // 12 slender 3D Gothic radial stone ribs aligned exactly between the 12 petals (15deg + i*30deg)
    const spokeCount = 12;
    const spokeStart = R * 0.215;
    const spokeEnd = R * 0.962;
    const spokeLen = spokeEnd - spokeStart;
    const spokeMid = (spokeStart + spokeEnd) * 0.5;
    for (let i = 0; i < spokeCount; i++) {
      const a = ((i + 0.5) / spokeCount) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const rib = new THREE.CylinderGeometry(ribR * 0.62, ribR * 0.74, spokeLen, 8);
      rib.rotateZ(a - Math.PI * 0.5);
      rib.translate(ca * spokeMid, sa * spokeMid, 0.036);
      traceryGeos.push(rib);
    }

    const mergedTracery = tracker.geo(mergeIndexedGeometries(traceryGeos));
    g.add(new THREE.Mesh(mergedTracery, stoneMat));

    // Razor-fine gilded architectural perimeter inlay around outer surround (strictly outside glass)
    const goldRim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(R + rimW * 0.06, Math.max(0.012, R * 0.0075), 8, 56)),
      goldAccentMat
    );
    goldRim.position.z = 0.27;
    g.add(goldRim);

    const shaft = createVolumetricShaft(tracker, {
      topR: R * 0.62,
      botR: R * 1.50,
      height: 15.5,
      color: theme === 'gold' ? 0xffe4b5 : 0xb6dcff,
      opacity: 0.24,
      tintWeight: theme === 'gold' ? 0.16 : 0.08,
    });
    shaft.mesh.position.set(0, -3.2, 5.6);
    shaft.mesh.rotation.set(0.58, 0, -0.18);
    g.add(shaft.mesh);

  
  return {
      group: g,
      glassMat: mat,
      shaft,
      update(elapsed, env) {
        const e = env || {};
        const sun = e.sunFactor || 0;
        const dusk = e.duskFactor || 0;
        const flash = e.lightningFlash || 0;
        // Jewel-rich Sainte-Chapelle rose glass (0.66 - 0.88 normal; crisp tracery, zero lightbulb blowout)
        mat.emissiveIntensity = Math.min(0.96, 0.66 + sun * 0.12 + dusk * 0.08 + flash * 0.12);
        shaft.update(elapsed, e);
      },
    };
  }

  /**
   * AAA Authentic Cathedral Gothic Clustered Pier (Notre-Dame / Amiens / Gloucester standard)
   * - Monolithic solid octagonal stone core interlocked seamlessly with 4 orthogonal main engaged shafts
   *   (rOffset = coreR * 0.72, mainShaftR = coreR * 0.34) and 4 diagonal colonnettes (diagShaftR = coreR * 0.22):
   *   100% solid cast stone with zero bamboo-cage gaps and zero dark fake groove cylinders.
   * - High-subdivision LatheGeometry classical turned bell capital:
   *   Astragal necking -> concave-convex flaring bell body -> 8 sculpted 3D corner scroll volutes
   *   & collar ring -> sharp beveled octagonal Abacus crown plate flush at y = height (zero flat oval "potato-chip" leaves).
   * - Pure monolithic carved snow-porcelain marble PBR (worldTex.carvedMarble?.() / worldTex.normals?.marble),
   *   zero ashlar brick zebra stripes, zero dark blotches.
   */
  function createGothicClusteredPier(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      height = 10.5,
      coreR = opts.radius ?? opts.coreRadius ?? 0.48,
      color = 0xedf2f8,
      trimColor = 0xe4ecf6,
      goldColor = 0xe2c375,
      goldAccents = true,
      bandCount = undefined,
      withShadow = false,
      castShadow = true,
      receiveShadow = true,
      scale = 1.0,
    } = opts;

    const g = new THREE.Group();
    const H = Math.max(2.2, Number(height) || 10.5);
    const R = Math.max(0.16, Number(coreR) || 0.48);

    // Pure monolithic carved snow-porcelain marble PBR with tactile micro-relief & baked crevice AO
    const marblePbr = resolveCarvedMarblePbr('porcelain');
    const metalPbr = resolveIronPbr();
    const stoneMat = scope.mat(new THREE.MeshStandardMaterial({
      color,
      map: marblePbr.map,
      normalMap: marblePbr.normalMap,
      normalScale: new THREE.Vector2(0.54, 0.54),
      bumpMap: marblePbr.normalMap ? null : marblePbr.bumpMap,
      bumpScale: 0.014,
      roughnessMap: marblePbr.roughnessMap,
      roughness: marblePbr.map ? 0.64 : 0.60,
      metalness: 0.05,
      vertexColors: true,
    }));
    const trimMat = scope.mat(new THREE.MeshStandardMaterial({
      color: trimColor,
      map: marblePbr.map,
      normalMap: marblePbr.normalMap,
      normalScale: new THREE.Vector2(0.48, 0.48),
      bumpMap: marblePbr.normalMap ? null : marblePbr.bumpMap,
      bumpScale: 0.012,
      roughnessMap: marblePbr.roughnessMap,
      roughness: marblePbr.map ? 0.58 : 0.54,
      metalness: 0.05,
      vertexColors: true,
    }));
    const goldMat = goldAccents
      ? scope.mat(new THREE.MeshStandardMaterial({
        color: goldColor,
        normalMap: metalPbr.normalMap,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughnessMap: metalPbr.roughnessMap,
        roughness: 0.42,
        metalness: 0.88,
        envMapIntensity: 1.35,
      }))
      : null;

    // Proportional cathedral elevation zones spanning exact [0 .. H]
    const baseH = Math.min(H * 0.165, Math.max(0.58, R * 2.15));
    const capH = Math.min(H * 0.175, Math.max(0.56, R * 1.98));
    const baseTopY = baseH;
    const capBotY = Math.max(baseTopY + 0.5, H - capH);
    const shaftH = Math.max(0.5, capBotY - baseTopY + 0.08);
    const shaftMidY = (baseTopY + capBotY) * 0.5;

    // Sharp faceted octagonal LatheGeometry helper (non-indexed for crisp architectural stone bevels)
    const makeCrispOctLathe = (pts, yOffset = 0) => {
      const raw = new THREE.LatheGeometry(pts, 8);
      raw.rotateY(Math.PI / 8);
      if (yOffset) raw.translate(0, yOffset, 0);
      const sharp = raw.toNonIndexed();
      raw.dispose();
      sharp.computeVertexNormals();
      return sharp;
    };

    const shaftGeos = [];
    const trimGeos = [];
    const goldGeos = [];

    // 1. MONOLITHIC SOLID CLUSTERED SHAFT (Solid Octagonal Masonry Core + 4 Main + 4 Diagonal Interlocked Colonnettes)
    // Solid octagonal core (circumradius 0.84*R -> apothem 0.776*R, crisp chamfer fillets between shafts, ZERO bamboo-cage gaps)
    const coreGeo = new THREE.CylinderGeometry(R * 0.835, R * 0.855, shaftH, 8, 1, false);
    coreGeo.rotateY(Math.PI / 8);
    coreGeo.translate(0, shaftMidY, 0);
    const sharpCore = coreGeo.toNonIndexed();
    coreGeo.dispose();
    sharpCore.computeVertexNormals();
    shaftGeos.push(sharpCore);

    // Strictly embedded shaft centers: rOffset = R * 0.72, mainShaftR = R * 0.34, diagShaftR = R * 0.22
    // Adjacent center chord = 2 * 0.72 * sin(22.5°) = 0.551*R < (0.34 + 0.22)*R = 0.560*R -> hermetically locked solid masonry!
    const rOffset = R * 0.72;
    const mainShaftR = R * 0.34;
    const diagShaftR = R * 0.22;

    for (let i = 0; i < 4; i++) {
      const aMain = i * Math.PI * 0.5;
      const mx = Math.cos(aMain) * rOffset;
      const mz = Math.sin(aMain) * rOffset;
      const mainGeo = new THREE.CylinderGeometry(mainShaftR * 0.985, mainShaftR, shaftH, 16, 1, false);
      mainGeo.translate(mx, shaftMidY, mz);
      shaftGeos.push(mainGeo);

      const aDiag = aMain + Math.PI * 0.25;
      const dx = Math.cos(aDiag) * rOffset;
      const dz = Math.sin(aDiag) * rOffset;
      const diagGeo = new THREE.CylinderGeometry(diagShaftR * 0.985, diagShaftR, shaftH, 12, 1, false);
      diagGeo.translate(dx, shaftMidY, dz);
      shaftGeos.push(diagGeo);
    }

    // 2. MULTI-TIER OCTAGONAL PLINTH & TURNED ATTIC WATER-HOLDING BASE (y = 0 .. baseTopY)
    const subPlinthH = baseH * 0.44;
    const subPlinthPts = [
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(R * 1.66, 0),
      new THREE.Vector2(R * 1.66, subPlinthH * 0.56),
      new THREE.Vector2(R * 1.56, subPlinthH * 0.74),
      new THREE.Vector2(R * 1.50, subPlinthH * 0.92),
      new THREE.Vector2(R * 1.44, subPlinthH),
      new THREE.Vector2(0.002, subPlinthH),
    ];
    trimGeos.push(makeCrispOctLathe(subPlinthPts, 0));

    const atticH = baseH - subPlinthH * 0.94;
    const atticY0 = subPlinthH * 0.94;
    const atticPts = [
      new THREE.Vector2(R * 1.44, 0),
      new THREE.Vector2(R * 1.47, atticH * 0.14),
      new THREE.Vector2(R * 1.42, atticH * 0.28),
      new THREE.Vector2(R * 1.32, atticH * 0.36),
      new THREE.Vector2(R * 1.24, atticH * 0.52),
      new THREE.Vector2(R * 1.30, atticH * 0.68),
      new THREE.Vector2(R * 1.31, atticH * 0.80),
      new THREE.Vector2(R * 1.22, atticH * 0.92),
      new THREE.Vector2(R * 1.10, atticH),
    ];
    const atticGeo = new THREE.LatheGeometry(atticPts, 28);
    atticGeo.translate(0, atticY0, 0);
    trimGeos.push(atticGeo);

    // Individual turned engaged shaft bases cupping the foot of all 8 colonnettes
    const miniBaseH = atticH * 0.58;
    const miniBaseY = baseTopY - miniBaseH * 0.82;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI * 0.25;
      const isMain = (i % 2 === 0);
      const sr = isMain ? mainShaftR : diagShaftR;
      const mbPts = [
        new THREE.Vector2(sr * 1.36, 0),
        new THREE.Vector2(sr * 1.38, miniBaseH * 0.24),
        new THREE.Vector2(sr * 1.18, miniBaseH * 0.52),
        new THREE.Vector2(sr * 1.22, miniBaseH * 0.76),
        new THREE.Vector2(sr * 1.02, miniBaseH),
      ];
      const mbGeo = new THREE.LatheGeometry(mbPts, isMain ? 14 : 12);
      mbGeo.translate(Math.cos(a) * rOffset, miniBaseY, Math.sin(a) * rOffset);
      trimGeos.push(mbGeo);
    }

    // 3. SCULPTED GOTHIC SHAFT ANNULET BAND RINGS
    const resolvedBands = bandCount !== undefined
      ? Math.max(0, Math.min(4, Math.floor(Number(bandCount) || 0)))
      : (shaftH > 6.5 ? 2 : (shaftH > 3.2 ? 1 : 0));
    if (resolvedBands > 0) {
      const bandH = Math.max(0.14, R * 0.34);
      const bandPts = [
        new THREE.Vector2(R * 0.96, -bandH * 0.5),
        new THREE.Vector2(R * 1.11, -bandH * 0.34),
        new THREE.Vector2(R * 1.16, -bandH * 0.08),
        new THREE.Vector2(R * 1.18, 0),
        new THREE.Vector2(R * 1.16, bandH * 0.08),
        new THREE.Vector2(R * 1.11, bandH * 0.34),
        new THREE.Vector2(R * 0.96, bandH * 0.5),
      ];
      for (let b = 0; b < resolvedBands; b++) {
        const by = baseTopY + ((b + 1) / (resolvedBands + 1)) * (capBotY - baseTopY);
        const bandGeo = new THREE.LatheGeometry(bandPts, 28);
        bandGeo.translate(0, by, 0);
        trimGeos.push(bandGeo);

        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI * 0.5;
          const cPts = [
            new THREE.Vector2(mainShaftR * 0.98, -bandH * 0.42),
            new THREE.Vector2(mainShaftR * 1.24, -bandH * 0.14),
            new THREE.Vector2(mainShaftR * 1.26, 0),
            new THREE.Vector2(mainShaftR * 1.24, bandH * 0.14),
            new THREE.Vector2(mainShaftR * 0.98, bandH * 0.42),
          ];
          const cGeo = new THREE.LatheGeometry(cPts, 14);
          cGeo.translate(Math.cos(a) * rOffset, by, Math.sin(a) * rOffset);
          trimGeos.push(cGeo);
        }

        if (goldMat) {
          const gRing = new THREE.TorusGeometry(R * 1.165, Math.max(0.010, R * 0.022), 8, 32);
          gRing.rotateX(Math.PI * 0.5);
          gRing.translate(0, by, 0);
          goldGeos.push(gRing);
        }
      }
    }

    // 4. HIGH-SUBDIVISION LATHE CLASSICAL TURNED BELL CAPITAL (Astragal -> Flaring Bell -> Scroll Volutes -> Octagonal Abacus)
    // 4a. Astragal Necking + Concave-Convex Flaring Bell Body (32 radial segs)
    const bellPts = [
      new THREE.Vector2(R * 0.98, 0.00 * capH),
      new THREE.Vector2(R * 1.16, 0.04 * capH),
      new THREE.Vector2(R * 1.19, 0.08 * capH),
      new THREE.Vector2(R * 1.13, 0.12 * capH),
      new THREE.Vector2(R * 1.04, 0.16 * capH),
      new THREE.Vector2(R * 1.07, 0.25 * capH),
      new THREE.Vector2(R * 1.15, 0.36 * capH),
      new THREE.Vector2(R * 1.28, 0.48 * capH),
      new THREE.Vector2(R * 1.42, 0.58 * capH),
      new THREE.Vector2(R * 1.54, 0.65 * capH),
      new THREE.Vector2(R * 1.57, 0.69 * capH),
      new THREE.Vector2(R * 1.46, 0.73 * capH),
    ];
    const bellGeo = new THREE.LatheGeometry(bellPts, 32);
    bellGeo.translate(0, capBotY, 0);
    trimGeos.push(bellGeo);

    // 4b. Engaged sub-capital collars seamlessly linking the 4 proud main shafts into the astragal
    const subCapH = capH * 0.22;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5;
      const scPts = [
        new THREE.Vector2(mainShaftR * 0.98, -subCapH * 0.35),
        new THREE.Vector2(mainShaftR * 1.24, 0),
        new THREE.Vector2(mainShaftR * 1.16, subCapH * 0.28),
        new THREE.Vector2(mainShaftR * 1.32, subCapH * 0.72),
        new THREE.Vector2(mainShaftR * 1.12, subCapH),
      ];
      const scGeo = new THREE.LatheGeometry(scPts, 16);
      scGeo.translate(Math.cos(a) * rOffset, capBotY + capH * 0.05, Math.sin(a) * rOffset);
      trimGeos.push(scGeo);
    }

    // 4c. 8 Sculpted 3D Corner Scroll Volutes & Collar Ring (zero flat elliptical "potato-chip" leaves!)
    const ribR = Math.max(0.022, R * 0.068);
    for (let v = 0; v < 8; v++) {
      const va = v * (Math.PI * 0.25) + Math.PI / 8;
      const ca = Math.cos(va), sa = Math.sin(va);
      const scrollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * R * 1.07, capBotY + capH * 0.14, sa * R * 1.07),
        new THREE.Vector3(ca * R * 1.15, capBotY + capH * 0.32, sa * R * 1.15),
        new THREE.Vector3(ca * R * 1.34, capBotY + capH * 0.50, sa * R * 1.34),
        new THREE.Vector3(ca * R * 1.56, capBotY + capH * 0.64, sa * R * 1.56),
        new THREE.Vector3(ca * R * 1.50, capBotY + capH * 0.71, sa * R * 1.50),
      ]);
      trimGeos.push(new THREE.TubeGeometry(scrollCurve, 12, ribR, 7, false));

      const volute = new THREE.TorusGeometry(ribR * 1.25, ribR * 0.56, 7, 12);
      volute.rotateY(-va);
      volute.translate(ca * R * 1.54, capBotY + capH * 0.65, sa * R * 1.54);
      trimGeos.push(volute);
    }

    const collarRingPts = [
      new THREE.Vector2(R * 1.38, capH * 0.59),
      new THREE.Vector2(R * 1.49, capH * 0.63),
      new THREE.Vector2(R * 1.50, capH * 0.67),
      new THREE.Vector2(R * 1.42, capH * 0.70),
    ];
    const collarRingGeo = new THREE.LatheGeometry(collarRingPts, 32);
    collarRingGeo.translate(0, capBotY, 0);
    trimGeos.push(collarRingGeo);

    // 4d. Sharp Chamfered Octagonal Abacus Crown Plate flush at exact y = H
    const abacusPts = [
      new THREE.Vector2(0.002, capH * 0.70),
      new THREE.Vector2(R * 1.44, capH * 0.70),
      new THREE.Vector2(R * 1.60, capH * 0.76),
      new THREE.Vector2(R * 1.72, capH * 0.81),
      new THREE.Vector2(R * 1.72, capH * 0.90),
      new THREE.Vector2(R * 1.79, capH * 0.95),
      new THREE.Vector2(R * 1.74, capH * 1.00),
      new THREE.Vector2(0.002, capH * 1.00),
    ];
    trimGeos.push(makeCrispOctLathe(abacusPts, capBotY));

    if (goldMat) {
      const neckGold = new THREE.TorusGeometry(R * 1.18, Math.max(0.011, R * 0.025), 8, 32);
      neckGold.rotateX(Math.PI * 0.5);
      neckGold.translate(0, capBotY + capH * 0.08, 0);
      goldGeos.push(neckGold);

      const lipGold = new THREE.TorusGeometry(R * 1.555, Math.max(0.009, R * 0.020), 8, 32);
      lipGold.rotateX(Math.PI * 0.5);
      lipGold.translate(0, capBotY + capH * 0.67, 0);
      goldGeos.push(lipGold);
    }

    const pierSeamBands = [
      { y: baseTopY, halfSpan: Math.max(0.22, R * 0.55), strength: 0.19 },
      { y: capBotY + capH * 0.06, halfSpan: Math.max(0.24, R * 0.58), strength: 0.21 },
      { y: capBotY + capH * 0.72, halfSpan: Math.max(0.18, capH * 0.18), strength: 0.20 },
    ];
    if (resolvedBands > 0) {
      for (let b = 0; b < resolvedBands; b++) {
        const by = baseTopY + ((b + 1) / (resolvedBands + 1)) * (capBotY - baseTopY);
        pierSeamBands.push({ y: by, halfSpan: Math.max(0.16, R * 0.42), strength: 0.15 });
      }
    }

    const mergedShaftGeo = scope.geo(mergeIndexedGeometries(shaftGeos));
    applyVerticalCavityAO(mergedShaftGeo, {
      minY: baseTopY,
      maxY: capBotY,
      bottomBand: 0.11,
      bottomStrength: 0.20,
      topBand: 0.11,
      topStrength: 0.19,
      downwardStrength: 0.14,
      radialCrevice: 0.18,
      radialMaxR: rOffset + mainShaftR,
      cavityBands: pierSeamBands,
    });
    const shaftMesh = new THREE.Mesh(mergedShaftGeo, stoneMat);
    shaftMesh.castShadow = !!castShadow;
    shaftMesh.receiveShadow = !!receiveShadow;
    g.add(shaftMesh);

    const mergedTrimGeo = scope.geo(mergeIndexedGeometries(trimGeos));
    applyVerticalCavityAO(mergedTrimGeo, {
      minY: 0,
      maxY: H,
      bottomBand: 0.08,
      bottomStrength: 0.22,
      topBand: 0.04,
      topStrength: 0.08,
      downwardStrength: 0.22,
      cavityBands: pierSeamBands,
    });
    const trimMesh = new THREE.Mesh(mergedTrimGeo, trimMat);
    trimMesh.castShadow = !!castShadow;
    trimMesh.receiveShadow = !!receiveShadow;
    g.add(trimMesh);

    if (goldMat && goldGeos.length > 0) {
      g.add(new THREE.Mesh(scope.geo(mergeIndexedGeometries(goldGeos)), goldMat));
    }

    if (withShadow) {
      const sh = createContactShadowDecal(scope, R * 4.2, R * 4.2, 0.42);
      sh.position.y = 0.008;
      g.add(sh);
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    return attachHelperApi(g, {
      stoneMat,
      trimMat,
      goldMat,
      height: H,
      coreR: R,
      totalRadius: R * 1.79,
    }, () => scope.dispose());
  }

  /**
   * European Wrought-Iron Scrollwork Streetlamp
   * Shared Streetlamp & Lantern Atmospheric FX Builder:
   * - Soft view-Fresnel volumetric halo aura + gentle downward mist cone around each lantern head
   * - Soft radial warm-gold (or cool-crystal) cobblestone ground light pool with pedestal footprint cutout
   * - Uses custom ShaderMaterial (zero conflict with scene sprite/MeshBasic/emissive clamps, zero transmission)
   * - Clearly illuminates at dusk/night, softly recedes at dawn/day, zero per-frame GC!
   */
  function createLampAtmosphereFX(tracker, parentGroup, {
    headPositions = [[0, 3.6, 0]],
    color = 0xffd078,
    poleHeight = 4.0,
    poolRadius = 2.65,
    poolAspectX = 1.0,
    poolStrength = 0.36,
    auraRadius = 0.92,
    auraStrength = 0.24,
    coneTopR = 0.17,
    coneBotR = 1.55,
    coneStrength = 0.145,
    withCone = true,
    poolCenterX = 0,
    poolCenterZ = 0,
    basePoolY = 0.020,
  } = {}) {
    const glowCol = new THREE.Color(color);
    const isCool = glowCol.b > glowCol.r + 0.12;
    const warmCoreCol = isCool ? new THREE.Color(0xcff0ff) : new THREE.Color(0xffd078);
    const warmOuterCol = isCool ? new THREE.Color(0x5eb8ff) : new THREE.Color(0xffa434);
    const auraCol = isCool ? new THREE.Color(0x88d4ff) : new THREE.Color(0xffc35c);

    const sharedUniforms = {
      uIntensity: { value: 0.0 },
      uTime: { value: 0.0 },
      uRainBoost: { value: 0.0 },
      uCoreCol: { value: warmCoreCol },
      uOuterCol: { value: warmOuterCol },
      uAuraCol: { value: auraCol },
    };

    const fxMeshes = [];

    // 1. Soft radial volumetric aura shell around each lantern head (view-Fresnel feathered — zero hard sphere edge!)
    const auraGeo = tracker.geo(new THREE.SphereGeometry(auraRadius, 14, 10));
    const auraMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: {
        uIntensity: sharedUniforms.uIntensity,
        uRainBoost: sharedUniforms.uRainBoost,
        uAuraCol: sharedUniforms.uAuraCol,
        uCoreCol: sharedUniforms.uCoreCol,
        uStrength: { value: auraStrength },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntensity;
        uniform float uRainBoost;
        uniform vec3 uAuraCol;
        uniform vec3 uCoreCol;
        uniform float uStrength;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          if (uIntensity <= 0.004) discard;
          float ndv = clamp(dot(normalize(vNormalV), normalize(vViewDir)), 0.0, 1.0);
          // Smooth bell-shaped clear amber-gold scatter peaking warmly in core and vanishing softly at limb
          float softBell = pow(ndv, 2.08);
          float innerHot = pow(ndv, 4.8) * 0.34;
          vec3 col = mix(uAuraCol, uCoreCol, clamp(softBell * 0.48 + innerHot, 0.0, 0.86));
          float alpha = clamp((softBell * 0.84 + innerHot * 0.28) * uStrength * uIntensity * (1.0 + uRainBoost * 0.16), 0.0, 0.38);
          if (alpha <= 0.002) discard;
          gl_FragColor = vec4(col * alpha, alpha);
        }
      `,
    }));

    // 2. Soft downward volumetric atmospheric light cone under tall streetlamp heads
    let coneMat = null;
    let coneGeo = null;
    const coneH = Math.max(1.2, Math.min(3.8, poleHeight * 0.78));
    if (withCone && poleHeight >= 2.0) {
      coneGeo = tracker.geo(new THREE.CylinderGeometry(coneTopR, coneBotR, coneH, 20, 1, true));
      coneMat = tracker.mat(new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uIntensity: sharedUniforms.uIntensity,
          uTime: sharedUniforms.uTime,
          uRainBoost: sharedUniforms.uRainBoost,
          uAuraCol: sharedUniforms.uAuraCol,
          uCoreCol: sharedUniforms.uCoreCol,
          uStrength: { value: coneStrength },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormalV;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vNormalV = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPos.xyz);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uIntensity;
          uniform float uTime;
          uniform float uRainBoost;
          uniform vec3 uAuraCol;
          uniform vec3 uCoreCol;
          uniform float uStrength;
          varying vec2 vUv;
          varying vec3 vNormalV;
          varying vec3 vViewDir;
          void main() {
            if (uIntensity <= 0.004) discard;
            // Grazing Fresnel fade completely erases silhouette cone boundaries from every viewing angle
            float edgeSoft = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 2.05);
            // Smooth vertical falloff: warm amber glow below hood -> airy mist taper down to pavement
            float topFade = smoothstep(1.0, 0.84, vUv.y);
            float botFade = smoothstep(0.0, 0.40, vUv.y);
            float vertFalloff = pow(vUv.y, 1.28) * topFade * botFade;
            float mistWave = 0.90 + 0.10 * sin(vUv.x * 18.8495 + uTime * 0.55) * cos(vUv.y * 6.283 - uTime * 0.38);
            vec3 col = mix(uAuraCol, uCoreCol, smoothstep(0.40, 0.90, vUv.y) * 0.62);
            float alpha = clamp(edgeSoft * vertFalloff * mistWave * uStrength * uIntensity * (1.0 + uRainBoost * 0.22), 0.0, 0.28);
            if (alpha <= 0.002) discard;
            gl_FragColor = vec4(col * alpha, alpha);
          }
        `,
      }));
    }

    for (let i = 0; i < headPositions.length; i++) {
      const [hx, hy, hz] = headPositions[i];
      const auraMesh = new THREE.Mesh(auraGeo, auraMat);
      auraMesh.name = `lamp_vol_aura_${i}`;
      auraMesh.position.set(hx, hy, hz);
      auraMesh.renderOrder = 3;
      auraMesh.visible = false;
      parentGroup.add(auraMesh);
      fxMeshes.push(auraMesh);

      if (coneGeo && coneMat) {
        const coneMesh = new THREE.Mesh(coneGeo, coneMat);
        coneMesh.name = `lamp_vol_cone_${i}`;
        coneMesh.position.set(hx, Math.max(coneH * 0.5 + 0.08, hy - coneH * 0.5 + 0.14), hz);
        coneMesh.renderOrder = 2;
        coneMesh.visible = false;
        parentGroup.add(coneMesh);
        fxMeshes.push(coneMesh);
      }
    }

    // 3. Soft warm-gold ground light pool projected onto pavement cobblestones
    const poolGeo = tracker.geo(new THREE.CircleGeometry(poolRadius, 32));
    poolGeo.rotateX(-Math.PI * 0.5);
    const poolMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uIntensity: sharedUniforms.uIntensity,
        uRainBoost: sharedUniforms.uRainBoost,
        uCoreCol: sharedUniforms.uCoreCol,
        uOuterCol: sharedUniforms.uOuterCol,
        uStrength: { value: poolStrength },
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
        uniform float uIntensity;
        uniform float uRainBoost;
        uniform vec3 uCoreCol;
        uniform vec3 uOuterCol;
        uniform float uStrength;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float poolHash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          if (uIntensity <= 0.004) discard;
          vec2 d = (vUv - vec2(0.5)) * 2.0;
          float r = length(d);
          if (r >= 1.0) discard;
          // Soft dual-Gaussian inverse-square pavement spill with subtle pedestal center cutout
          float baseCut = smoothstep(0.04, 0.17, r);
          float innerPool = exp(-r * r * 3.6) * 0.60;
          float outerWash = exp(-r * r * 1.40) * 0.46;
          float rimFade = smoothstep(1.0, 0.22, r);
          // Subtle cobblestone micro-variation so pool feels cast onto textured stone, never a flat sticker
          vec2 stoneCell = floor(vWorldPos.xz * 2.6);
          float stoneVar = 0.88 + 0.22 * poolHash(stoneCell);
          float falloff = (innerPool + outerWash) * rimFade * (0.52 + 0.48 * baseCut) * stoneVar;
          vec3 col = mix(uOuterCol, uCoreCol, clamp(exp(-r * r * 2.6) * 0.82, 0.0, 0.86));
          float alpha = clamp(falloff * uStrength * uIntensity * (1.0 + uRainBoost * 0.24), 0.0, 0.56);
          if (alpha <= 0.002) discard;
          gl_FragColor = vec4(col * alpha, alpha);
        }
      `,
    }));

    const poolMesh = new THREE.Mesh(poolGeo, poolMat);
    poolMesh.name = 'lamp_ground_light_pool';
    poolMesh.position.set(poolCenterX, basePoolY, poolCenterZ);
    if (poolAspectX !== 1.0) poolMesh.scale.set(poolAspectX, 1.0, 1.0);
    poolMesh.renderOrder = 1;
    poolMesh.visible = false;
    parentGroup.add(poolMesh);
    fxMeshes.push(poolMesh);

    function updateFX(elapsed, env, forcedOn = false, flicker = 1.0) {
      const e = env && typeof env === 'object' ? env : null;
      const w = resolveTimeWeights(e);
      const fog = e && typeof e.fogDensity === 'number' ? Math.max(0, Math.min(1, e.fogDensity)) : 0;
      const rain = e && typeof e.rainIntensity === 'number' ? Math.max(0, Math.min(1, e.rainIntensity)) : 0;

      // Auto-ground pool when lamp group sits atop a small decorative stone plinth (e.g. garden.js y=0.26)
      if (parentGroup.position.y > 0.08 && parentGroup.position.y <= 0.45) {
        const parentY = parentGroup.parent ? parentGroup.parent.position.y : 0;
        if (Math.abs(parentY) <= 0.06) {
          poolMesh.position.y = basePoolY - parentGroup.position.y;
        }
      } else {
        poolMesh.position.y = basePoolY;
      }

      // Clearly lit in dusk/night/rain (+~28% presence, warm amber-gold, never whiteout overexposed!)
      const rainAtmo = rain * (0.28 + 0.24 * Math.max(w.dusk, w.night));
      const rawAtmo = forcedOn
        ? 1.16
        : Math.max(0, Math.min(1.36, w.dusk * 1.00 + w.night * 1.28 + rainAtmo + fog * 0.26 * (w.dusk + w.night + 0.16)));
      const intensity = rawAtmo * flicker;
      sharedUniforms.uIntensity.value = intensity;
      sharedUniforms.uTime.value = typeof elapsed === 'number' ? elapsed : 0;
      sharedUniforms.uRainBoost.value = rain;

      const show = intensity > 0.015;
      for (let i = 0; i < fxMeshes.length; i++) {
        fxMeshes[i].visible = show;
      }
    }

    return {
      update: updateFX,
      poolMesh,
      fxMeshes,
    };
  }

  /**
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
        opacity: 0.30,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(hx, hy + 0.24, hz);
      sp.scale.set(1.35, 1.35, 1);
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
      light = new THREE.PointLight(color, 1.45, 14, 1.7);
      light.position.set(0, h + 0.14, 0.25);
      g.add(light);
    }

    // Soft dusk/night volumetric lantern halo cone + warm-gold cobblestone ground light pool
    const fxHeadCoords = headPositions.map(([hx, hy, hz]) => [hx, hy + 0.24, hz]);
    const lampAtmoFX = createLampAtmosphereFX(tracker, g, {
      headPositions: fxHeadCoords,
      color,
      poleHeight: h,
      poolRadius: doubleHead ? 2.85 : 2.45,
      poolAspectX: doubleHead ? 1.22 : 1.0,
      poolStrength: doubleHead ? 0.36 : 0.34,
      auraRadius: doubleHead ? 0.88 : 0.95,
      auraStrength: 0.24,
      coneTopR: 0.16,
      coneBotR: doubleHead ? 1.38 : 1.56,
      coneStrength: doubleHead ? 0.13 : 0.145,
      withCone: true,
    });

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
        glassMat.emissiveIntensity = Math.min(1.85, level * 1.35 * flicker);
        for (const hm of halos) hm.opacity = Math.min(0.34, level * 0.28 * flicker);
        for (let i = 0; i < flames.length; i++) {
          const fWave = 0.92 + 0.14 * Math.sin(elapsed * 9.5 + i * 2.1);
          flames[i].scale.set(0.95, fWave * Math.max(0.55, Math.min(1.25, level)), 0.95);
        }
        if (light) light.intensity = Math.min(forcedOn ? 1.95 : 1.65, level * 1.55 * flicker);
        lampAtmoFX.update(elapsed, e, forcedOn, flicker);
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
    // Soft dusk/night lantern firebox volumetric aura + gentle ground light pool
    const stoneAtmoFX = createLampAtmosphereFX(tracker, g, {
      headPositions: [[0, boxY0 + boxH * 0.50, 0]],
      color,
      poleHeight: h,
      poolRadius: 1.55 * sc,
      poolStrength: 0.28,
      auraRadius: 0.68 * sc,
      auraStrength: 0.20,
      withCone: false,
    });

  return {
      group: g,
      update(elapsed, env) {
        const e = env || {};
        const fl = 0.93 + 0.07 * Math.sin(elapsed * 6.5 + g.position.x * 2.1);
        const lv = 0.35 + (e.duskFactor || 0) * 0.7 + (e.nightFactor || 0) * 1.0 + (e.fogDensity || 0) * 0.4;
        coreMat.emissiveIntensity = Math.min(1.55, lv * 2.1 * fl);
        wick.scale.set(0.96, 0.9 + 0.16 * Math.sin(elapsed * 8.8 + g.position.x), 0.96);
        spMat.opacity = Math.min(0.92, lv * 0.56 * fl);
        if (light) light.intensity = lv * 2.1 * fl;
        stoneAtmoFX.update(elapsed, e, false, fl);
      },
    };
  }

  /**
   * Plan A Refined 3A Stylized Tree Builder (SpeedTree / Genshin / Zelda / Ghost of Tsushima pipeline):
   * - Single-mesh sculpted integrated star-fluted root-buttress trunk (`createSculptedRootTrunkGeometry`,
   *   5-7 asymmetric flutes, welded seam normals, warm luminous 3A bark + soft moss collar, optional
   *   flattened ground-hugging creeping roots & organic soil/moss base mound, planter-safe convergence).
   * - 3-tier natural curved wooden branch skeleton embedded seamlessly inside the trunk core.
   * - Recessed 0.36x organic multi-lobe volumetric inner AO core (zero visible ball silhouettes!).
   * - Multi-layer 3x2 dual-arch curved dome foliage shells (`InstancedMesh`, single draw call)
   *   using `worldTex?.foliageAtlas?.(atlasKind)` 2x2 branchless atlases + dual-layer spherical normal
   *   transfer (65% main crown + 35% sub-cloud) + smooth grazing-angle IGN dithered fade
   *   + real `env.sunDir` backlit SSS & zero-GC breeze update.
   */
  function createStylizedTree(tracker, {
    style = 'mapleRed',
    scale = 1.0,
    seed = 1,
    inPlanter = false,
    withGroundMound = undefined,
    withCreepingRoots = undefined,
  } = {}) {
    const g = new THREE.Group();
    const sc = Math.max(0.2, Number(scale) || 1.0);
    const swMode = resolveIsSoftware();
    const styleStr = String(style || 'mapleRed').trim();
    const rng = makeHelperRng(Math.floor((Number(seed) || 1) * 937) + styleStr.length * 131);

    // Calibrated Plan A luminous palettes for 2x2 branchless foliage atlases:
    // Clear ecological species differentiation across birch (gold/autumn-green), mapleRed, iceViolet, oak & conifers!
    const speciesMap = {
      broadleaf:   { top: 0xfefad8, mid: 0xe8f6d8, low: 0x76a892, inner: 0x48825a, rim: 0xdcf892, wrap: 0x2d6e58, recolor: 0.0,  conifer: false, oak: true },
      oak:         { top: 0xfefad8, mid: 0xe6f6d6, low: 0x74a690, inner: 0x48825a, rim: 0xdcf892, wrap: 0x2d6e58, recolor: 0.0,  conifer: false, oak: true },
      apple:       { top: 0xfffbd4, mid: 0xe8f8d0, low: 0x76aa8c, inner: 0x4a8658, rim: 0xe2fa98, wrap: 0x2f7054, recolor: 0.0,  conifer: false },
      birch:       { top: 0xeef2ad, mid: 0xbad476, low: 0x7c9c64, inner: 0x527a48, rim: 0xedf69e, wrap: 0x3a6442, recolor: 0.36, conifer: false, birch: true },
      silverBirch: { top: 0xeef2ad, mid: 0xbad476, low: 0x7c9c64, inner: 0x527a48, rim: 0xedf69e, wrap: 0x3a6442, recolor: 0.36, conifer: false, birch: true },
      birchGold:   { top: 0xf9e68e, mid: 0xeebe44, low: 0xd09224, inner: 0x98661c, rim: 0xffe27a, wrap: 0x7c5218, recolor: 0.92, conifer: false, birch: true },
      autumnBirch: { top: 0xf9e68e, mid: 0xeebe44, low: 0xd09224, inner: 0x98661c, rim: 0xffe27a, wrap: 0x7c5218, recolor: 0.92, conifer: false, birch: true },
      birchGreen:  { top: 0xe0f0b4, mid: 0x9ac076, low: 0x7a9c64, inner: 0x4d7446, rim: 0xd8f49a, wrap: 0x365e3e, recolor: 0.42, conifer: false, birch: true },
      willow:      { top: 0xfef9d2, mid: 0xe6f7d0, low: 0x75a694, inner: 0x48845c, rim: 0xe4fbaa, wrap: 0x2d6d5a, recolor: 0.0,  conifer: false, weeping: true },
      ginkgo:      { top: 0xfbe896, mid: 0xf0c244, low: 0xaa7838, inner: 0x865d28, rim: 0xffe278, wrap: 0x7c542c, recolor: 0.92, conifer: false, maple: true },
      maple:       { top: 0xffa472, mid: 0xe64a35, low: 0xb63848, inner: 0x8e2e40, rim: 0xffc87a, wrap: 0x8a3044, recolor: 0.92, conifer: false, maple: true },
      mapleRed:    { top: 0xffa472, mid: 0xe64a35, low: 0xb63848, inner: 0x8e2e40, rim: 0xffc87a, wrap: 0x8a3044, recolor: 0.92, conifer: false, maple: true },
      autumn:      { top: 0xffe696, mid: 0xea8e38, low: 0xaa5c44, inner: 0x844a32, rim: 0xffda7e, wrap: 0x7c4838, recolor: 0.90, conifer: false, maple: true },
      mapleBlue:   { top: 0xd8efff, mid: 0x84c2f6, low: 0x5076bc, inner: 0x3c5c98, rim: 0xb6e4ff, wrap: 0x3a5692, recolor: 0.92, conifer: false, frost: true, maple: true },
      frost:       { top: 0xdcf4ff, mid: 0x8ac8f8, low: 0x567ec2, inner: 0x40649e, rim: 0xc8eeff, wrap: 0x3e5e9a, recolor: 0.92, conifer: false, frost: true },
      iceViolet:   { top: 0xdcc8ff, mid: 0xa488f0, low: 0x6f5cc0, inner: 0x524698, rim: 0xd6e4ff, wrap: 0x4b4292, recolor: 0.92, conifer: false, frost: true, violet: true },
      frostViolet: { top: 0xdcc8ff, mid: 0xa488f0, low: 0x6f5cc0, inner: 0x524698, rim: 0xd6e4ff, wrap: 0x4b4292, recolor: 0.92, conifer: false, frost: true, violet: true },
      wisteria:    { top: 0xdcc8ff, mid: 0xa488f0, low: 0x6f5cc0, inner: 0x524698, rim: 0xd6e4ff, wrap: 0x4b4292, recolor: 0.92, conifer: false, frost: true, violet: true },
      cherry:      { top: 0xfff8fc, mid: 0xffe6f2, low: 0xc284a8, inner: 0xb46a94, rim: 0xffe4f3, wrap: 0xa45882, recolor: 0.0,  conifer: false, sakura: true },
      sakura:      { top: 0xfff8fc, mid: 0xffe6f2, low: 0xc284a8, inner: 0xb46a94, rim: 0xffe4f3, wrap: 0xa45882, recolor: 0.0,  conifer: false, sakura: true },
      plum:        { top: 0xfff2f8, mid: 0xfcc4de, low: 0xb46a94, inner: 0xa25a82, rim: 0xffd8ec, wrap: 0x984c76, recolor: 0.0,  conifer: false, sakura: true },
      peach:       { top: 0xfff6fa, mid: 0xffd6e6, low: 0xbc7498, inner: 0xaa6286, rim: 0xffe0ee, wrap: 0x9e547c, recolor: 0.0,  conifer: false, sakura: true },
      snowPine:    { top: 0xf4faff, mid: 0xcce2ea, low: 0x5c8a96, inner: 0x487484, rim: 0xdcf2ff, wrap: 0x2b5864, recolor: 0.30, conifer: true,  snowTop: true },
      pine:        { top: 0xdff0c4, mid: 0x9bc49a, low: 0x4b7e76, inner: 0x3a6e60, rim: 0xb6e69c, wrap: 0x24564e, recolor: 0.18, conifer: true,  snowTop: false },
      spruce:      { top: 0xd8ecc2, mid: 0x92be96, low: 0x467872, inner: 0x36685c, rim: 0xb0e09a, wrap: 0x22524c, recolor: 0.22, conifer: true,  snowTop: false },
      cedar:       { top: 0xdcf2e4, mid: 0x94c6b8, low: 0x4a7f82, inner: 0x3a6e70, rim: 0xbeeede, wrap: 0x24585c, recolor: 0.24, conifer: true,  cedar: true, snowTop: false },
      cypress:     { top: 0xddf0c2, mid: 0x98c296, low: 0x4c7c72, inner: 0x3a6c5e, rim: 0xaee298, wrap: 0x24544c, recolor: 0.18, conifer: true,  cypress: true, snowTop: false },
    };
    const cfg = speciesMap[styleStr] || speciesMap.oak;

    // 1. Warm Luminous 3A Bark Material (prefers barkFlutedCedar, gracefully falls back to bark PBR)
    const trunkMat = resolveSculptedBarkMaterial(tracker, styleStr);

    const barkGeos = [];
    const cloudCenters = []; // { cx, cy, cz, rx, ry, rz, isSummit, tierFrac, boughAngle }
    const primaryBranchesMeta = [];

    // Natural organic S-curve trunk lean driven by seed
    const leanX = (rng() - 0.5) * 0.36 * sc;
    const leanZ = (rng() - 0.5) * 0.32 * sc;
    const belowGround = Math.max(0.18, 0.18 * sc);
    const usePlanter = Boolean(inPlanter);
    const useCreepingRoots = withCreepingRoots !== undefined
      ? Boolean(withCreepingRoots) && !usePlanter
      : (!usePlanter && sc >= 0.62);
    // Natural root-base grass tufts + 1-2 smooth dark-mossy river pebbles (zero grey concrete/mud mound!)
    const useRootBaseDecor = withGroundMound !== undefined
      ? Boolean(withGroundMound) && !usePlanter
      : !usePlanter;
    const mossStr = cfg.birch ? 0.12 : (cfg.snowTop || cfg.frost ? 0.16 : 0.28);
    const mossCol = (cfg.snowTop || cfg.frost) ? [0.86, 0.92, 0.98] : [0.76, 0.90, 0.62];

    let trunkGeo;
    let trunkCurve;

    if (cfg.conifer) {
      // === CONIFER SKELETON: Sculpted integrated star-buttress trunk + 6-7 drooping radial bough tiers ===
      const trunkH = (cfg.cypress ? 6.4 : 6.0) * sc;
      trunkGeo = createSculptedRootTrunkGeometry({
        height: trunkH,
        baseRadius: 0.25 * sc,
        topRadius: 0.028 * sc,
        belowGround,
        radialSegs: swMode ? 22 : 30,
        heightSegs: swMode ? 18 : 24,
        inPlanter: usePlanter,
        seed: seed * 1.3 + 5,
        leanX,
        leanZ,
        barkRidge: 0.028,
        mossStrength: mossStr,
        mossColor: mossCol,
        includeCreepingRoots: useCreepingRoots,
        creepingRootCount: sc >= 0.85 ? 5 : 4,
        scale: sc,
        capTop: true,
      });
      trunkCurve = trunkGeo.userData.spineCurve;
      const trunkRadiusAtY = trunkGeo.userData.trunkRadiusAtY;
      barkGeos.push(trunkGeo);

      const tierCount = cfg.cypress ? 7 : 6;
      for (let tier = 0; tier < tierCount; tier++) {
        const tf = tier / (tierCount - 1);
        const trunkT = 0.28 + tf * 0.62;
        const origin = trunkCurve.getPoint(trunkT);
        const tR = trunkRadiusAtY(origin.y);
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

          // Anchor primary bough strictly on exact trunk centerline `(trunkCenterX(y), y, trunkCenterZ(y))`
          // with gentle shoulder transition before sweeping outward
          const p0 = origin.clone();
          const pJoin = new THREE.Vector3(origin.x + ca * reach * 0.22, origin.y - droop * 0.22, origin.z + sa * reach * 0.22);
          const p1 = new THREE.Vector3(origin.x + ca * reach * 0.56, origin.y - droop * 0.72, origin.z + sa * reach * 0.56);
          const p2 = new THREE.Vector3(origin.x + ca * reach, origin.y - droop + upCurl, origin.z + sa * reach);
          const bc = new THREE.CatmullRomCurve3([p0, pJoin, p1, p2]);
          const collarFlare = 0.14;
          const bR = Math.min(Math.max(0.015 * sc, (0.076 - tf * 0.040) * sc), 0.66 * tR);
          primaryBranchesMeta.push({
            p0: p0.clone(),
            trunkCenter: origin.clone(),
            r0: bR,
            effectiveR0: bR * (1 + collarFlare),
            trunkR: tR,
          });
          barkGeos.push(buildTaperedSplineBranch(bc, bR, Math.max(0.009 * sc, bR * 0.34), 8, 6, 0, {
            collarFlare,
            barkRidge: 0.020,
            seedPhase: b + tier,
            vertexAO: { start: 0.84, end: 1.00 },
          }));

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
      const apexPt = trunkCurve.getPoint(0.98);
      cloudCenters.push({
        cx: apexPt.x, cy: apexPt.y + 0.32 * sc, cz: apexPt.z,
        rx: (cfg.cypress ? 0.42 : 0.62) * sc, ry: 0.72 * sc, rz: (cfg.cypress ? 0.42 : 0.62) * sc,
        tierFrac: 1.0, boughAngle: 0, isSummit: true,
      });
    } else {
      // === BROADLEAF / BIRCH / MAPLE / ICE-VIOLET / SAKURA / OAK / WILLOW SKELETON ===
      // Distinct species silhouettes: slender S-curved single/twin-stem birch with 30°-45° ascending
      // dark-ash twigs, stout spreading oak, tiered graceful maple, flowing sakura & ice-violet trees!
      const isBirch = Boolean(cfg.birch);
      const isOak = Boolean(cfg.oak);
      const isMaple = Boolean(cfg.maple);
      const isFloweringArch = Boolean(cfg.sakura || cfg.violet);

      const trunkTopY = isBirch
        ? (3.12 + rng() * 0.44) * sc
        : isFloweringArch
          ? (2.55 + rng() * 0.36) * sc
          : (2.76 + rng() * 0.38) * sc;
      const baseR = isBirch
        ? 0.178 * sc
        : isOak
          ? 0.312 * sc
          : isFloweringArch
            ? 0.265 * sc
            : 0.292 * sc;
      const topR = isBirch
        ? 0.088 * sc
        : isOak
          ? 0.172 * sc
          : isFloweringArch
            ? 0.146 * sc
            : 0.160 * sc;

      trunkGeo = createSculptedRootTrunkGeometry({
        height: trunkTopY,
        baseRadius: baseR,
        topRadius: topR,
        belowGround,
        radialSegs: swMode ? 24 : 32,
        heightSegs: swMode ? 18 : 24,
        inPlanter: usePlanter,
        seed: seed * 1.7 + 11,
        leanX: isBirch ? (leanX * 1.28) : leanX,
        leanZ: isBirch ? (leanZ * 1.22) : leanZ,
        barkRidge: isBirch ? 0.010 : 0.028,
        mossStrength: mossStr,
        mossColor: mossCol,
        includeCreepingRoots: useCreepingRoots && !isBirch,
        creepingRootCount: sc >= 0.85 ? 5 : 4,
        scale: sc,
        capTop: true,
      });
      trunkCurve = trunkGeo.userData.spineCurve;
      const trunkRadiusAtY = trunkGeo.userData.trunkRadiusAtY;
      barkGeos.push(trunkGeo);

      // Birch twin-stem clump variant (elegant companion secondary silver-white stem curving gently outward)
      if (isBirch && !usePlanter && (Math.abs(Math.floor(seed)) % 2 === 0)) {
        const twinAng = seed * 1.63 + 0.85;
        const tca = Math.cos(twinAng), tsa = Math.sin(twinAng);
        const twinH = trunkTopY * (0.76 + rng() * 0.12);
        const twinSpread = (0.58 + rng() * 0.24) * sc;
        const twinCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(tca * 0.05 * sc, -belowGround, tsa * 0.05 * sc),
          new THREE.Vector3(tca * 0.16 * sc, twinH * 0.22, tsa * 0.16 * sc),
          new THREE.Vector3(tca * twinSpread * 0.72 - tsa * 0.14 * sc, twinH * 0.62, tsa * twinSpread * 0.72 + tca * 0.14 * sc),
          new THREE.Vector3(tca * twinSpread, twinH, tsa * twinSpread),
        ]);
        const twinBaseR = baseR * 0.74;
        const twinTopR = topR * 0.70;
        barkGeos.push(buildTaperedSplineBranch(twinCurve, twinBaseR, twinTopR, swMode ? 12 : 16, swMode ? 9 : 12, 0.35, {
          barkRidge: 0.008,
          seedPhase: seed * 2.3 + 4,
          vertexAO: { start: 0.90, end: 1.00 },
        }));

        // 2 ascending 32°-42° slender boughs with dark-ash birch twig tips branching off companion stem
        for (let tb = 0; tb < 2; tb++) {
          const tt = 0.62 + tb * 0.28;
          const tOrigin = twinCurve.getPoint(tt);
          const tTan = twinCurve.getTangent(tt).normalize();
          const tba = twinAng + (tb === 0 ? 0.58 : -0.62);
          const tbReach = (0.74 + rng() * 0.26) * sc;
          const tbRise = (1.18 + rng() * 0.36) * sc; // ~32°-38° acute ascending angle
          const tbCurve = new THREE.CatmullRomCurve3([
            tOrigin.clone(),
            tOrigin.clone().addScaledVector(tTan, tbRise * 0.28).add(new THREE.Vector3(Math.cos(tba) * tbReach * 0.18, tbRise * 0.08, Math.sin(tba) * tbReach * 0.18)),
            new THREE.Vector3(tOrigin.x + Math.cos(tba) * tbReach * 0.58, tOrigin.y + tbRise * 0.62, tOrigin.z + Math.sin(tba) * tbReach * 0.58),
            new THREE.Vector3(tOrigin.x + Math.cos(tba) * tbReach, tOrigin.y + tbRise, tOrigin.z + Math.sin(tba) * tbReach),
          ]);
          const tbTip = tbCurve.getPoint(1);
          barkGeos.push(buildTaperedSplineBranch(tbCurve, twinTopR * 0.78, 0.018 * sc, swMode ? 7 : 9, 6, 0, {
            collarFlare: 0.12,
            barkRidge: 0.008,
            seedPhase: seed + tb * 2.9,
            vertexAO: { startColor: [0.90, 0.88, 0.85], endColor: [0.40, 0.36, 0.33] },
          }));
          cloudCenters.push({
            cx: tbTip.x, cy: tbTip.y + 0.06 * sc, cz: tbTip.z,
            rx: (0.82 + rng() * 0.22) * sc,
            ry: (0.86 + rng() * 0.20) * sc,
            rz: (0.82 + rng() * 0.22) * sc,
            isSummit: false,
          });
        }
        const twinApex = twinCurve.getPoint(1);
        cloudCenters.push({
          cx: twinApex.x, cy: twinApex.y + 0.58 * sc, cz: twinApex.z,
          rx: 0.92 * sc, ry: 0.94 * sc, rz: 0.92 * sc,
          isSummit: false,
        });
      }

      // 4-5 asymmetric tangent-continuous primary boughs (anchored strictly on trunk centerline with plump smooth taper)
      const primaryCount = isBirch ? 5 : (4 + (Math.abs(Math.floor(seed * 3)) % 2));
      const boughTips = [];
      for (let b = 0; b < primaryCount; b++) {
        const frac = primaryCount > 1 ? b / (primaryCount - 1) : 0.5;
        const ba = b * 2.399963229728653 + seed * 0.91 + (rng() - 0.5) * 0.36;
        // Birch forks along upper-mid slender stem (0.58..0.94) at crisp 30°-45° ascending angles;
        // Oak/Maple/Sakura fork high (0.68..0.95) for clean uncluttered trunk view below canopy!
        const attachT = isBirch
          ? Math.min(0.95, 0.58 + frac * 0.36)
          : Math.min(0.95, 0.68 + frac * 0.26);
        const origin = trunkCurve.getPoint(attachT);
        const trunkTan = trunkCurve.getTangent(attachT).normalize();
        const tR = trunkRadiusAtY(origin.y);
        const reach = isBirch
          ? (0.96 + rng() * 0.34) * sc
          : (1.54 + rng() * 0.60) * sc * (cfg.weeping ? 1.12 : isOak ? 1.12 : isMaple ? 1.06 : 1.0);
        const riseH = isBirch
          ? (1.56 + rng() * 0.54) * sc // 30°-42° graceful upward birch bough angle!
          : cfg.weeping
            ? (1.02 + rng() * 0.42) * sc
            : isMaple
              ? (1.18 + rng() * 0.56) * sc
              : (1.36 + rng() * 0.66) * sc;
        const ca = Math.cos(ba), sa = Math.sin(ba);
        const bend = (rng() - 0.5) * (isBirch ? 0.26 : 0.40) * sc;

        // 4-point tangent-continuous organic S-arch: glides smoothly up out of trunk before sweeping gracefully outward
        const p0 = origin.clone();
        const pJoin = new THREE.Vector3(
          origin.x + trunkTan.x * riseH * 0.24 + ca * reach * 0.17 - sa * bend * 0.20,
          origin.y + trunkTan.y * riseH * 0.24 + riseH * (cfg.weeping ? 0.18 : 0.10),
          origin.z + trunkTan.z * riseH * 0.24 + sa * reach * 0.17 + ca * bend * 0.20
        );
        const pMid = new THREE.Vector3(
          origin.x + ca * reach * 0.56 - sa * bend * 0.52,
          origin.y + riseH * (cfg.weeping ? 0.78 : isBirch ? 0.60 : 0.64),
          origin.z + sa * reach * 0.56 + ca * bend * 0.52
        );
        const pTip = new THREE.Vector3(
          origin.x + ca * reach * 0.94 - sa * bend * 0.24,
          origin.y + riseH * (cfg.weeping ? 0.52 : 0.96),
          origin.z + sa * reach * 0.94 + ca * bend * 0.24
        );
        const pCurve = new THREE.CatmullRomCurve3([p0, pJoin, pMid, pTip]);
        const collarFlare = isBirch ? 0.13 : 0.16;
        const rBase = isBirch
          ? Math.min((0.068 - (b % 3) * 0.005) * sc, 0.66 * tR)
          : Math.min((0.126 - (b % 3) * 0.009) * sc, 0.70 * tR);
        const rTip = isBirch
          ? Math.min(0.024 * sc, Math.max(0.016 * sc, rBase * 0.36))
          : Math.min(0.044 * sc, Math.max(0.028 * sc, rBase * 0.42));
        primaryBranchesMeta.push({
          p0: p0.clone(),
          trunkCenter: origin.clone(),
          r0: rBase,
          effectiveR0: rBase * (1 + collarFlare),
          trunkR: tR,
        });
        barkGeos.push(buildTaperedSplineBranch(pCurve, rBase, rTip, swMode ? 10 : 12, swMode ? 7 : 8, 0, {
          collarFlare,
          barkRidge: isBirch ? 0.008 : 0.024,
          seedPhase: b * 1.9 + seed,
          // Birch smoothly transitions from silver-white bark at trunk collar to dark ash-brown fine twigs!
          vertexAO: isBirch
            ? { startColor: [0.93, 0.91, 0.88], endColor: [0.44, 0.39, 0.35] }
            : { start: 0.84, end: 1.01 },
        }));
        boughTips.push({ pos: pTip, angle: ba, reach });

        // 2 plump tangent-continuous secondary branches nested cleanly inside canopy base (zero dry wire twigs below leaves!)
        const secCount = 2;
        for (let f = 0; f < secCount; f++) {
          const ft = Math.min(0.84, 0.56 + f * 0.24 + (rng() - 0.5) * 0.05);
          const fp0 = pCurve.getPoint(ft);
          const parentTan = pCurve.getTangent(ft).normalize();
          const parentR = rBase * Math.pow(Math.max(1e-4, rTip / rBase), Math.pow(ft, 0.88));
          const forkSide = f % 2 === 0 ? 1 : -1;
          const fa = ba + forkSide * (isBirch ? (0.34 + rng() * 0.26) : (0.44 + rng() * 0.36));
          const fLen = isBirch ? (0.48 + rng() * 0.24) * sc : (0.64 + rng() * 0.34) * sc;
          const fRise = isBirch
            ? (0.58 + rng() * 0.28) * sc
            : cfg.weeping
              ? (-0.22 + rng() * 0.24) * sc
              : (0.48 + rng() * 0.36) * sc;
          const fca = Math.cos(fa), fsa = Math.sin(fa);
          const fpJoin = new THREE.Vector3(
            fp0.x + parentTan.x * fLen * 0.24 + fca * fLen * 0.16,
            fp0.y + parentTan.y * fLen * 0.24 + fRise * (cfg.weeping ? 0.14 : 0.18),
            fp0.z + parentTan.z * fLen * 0.24 + fsa * fLen * 0.16
          );
          const fp1 = new THREE.Vector3(
            fp0.x + fca * fLen * 0.58,
            fp0.y + fRise * (cfg.weeping ? 0.42 : 0.66),
            fp0.z + fsa * fLen * 0.58
          );
          const fp2 = new THREE.Vector3(
            fp0.x + fca * fLen,
            fp0.y + fRise,
            fp0.z + fsa * fLen
          );
          const fCurve = new THREE.CatmullRomCurve3([fp0, fpJoin, fp1, fp2]);
          const rSec = Math.min(rBase * 0.62, 0.72 * parentR);
          const rSecTip = isBirch
            ? Math.max(0.013 * sc, Math.min(0.020 * sc, rSec * 0.44))
            : Math.max(0.022 * sc, Math.min(0.032 * sc, rSec * 0.44));
          barkGeos.push(buildTaperedSplineBranch(fCurve, rSec, rSecTip, swMode ? 7 : 8, 6, 0, {
            collarFlare: 0.14,
            barkRidge: isBirch ? 0.008 : 0.016,
            seedPhase: b * 3.1 + f,
            vertexAO: isBirch
              ? { startColor: [0.56, 0.50, 0.46], endColor: [0.34, 0.30, 0.28] }
              : { start: 0.88, end: 1.02 },
          }));

          if (f === secCount - 1 || (b + f) % 2 === 0) {
            cloudCenters.push({
              cx: fp2.x, cy: fp2.y + (cfg.weeping ? -0.18 : 0.10) * sc, cz: fp2.z,
              rx: (isBirch ? 0.78 + rng() * 0.22 : 0.98 + rng() * 0.32) * sc,
              ry: (cfg.weeping ? 1.15 : isBirch ? 0.86 + rng() * 0.22 : 0.78 + rng() * 0.24) * sc,
              rz: (isBirch ? 0.78 + rng() * 0.22 : 0.98 + rng() * 0.32) * sc,
              isSummit: false,
            });
          }
        }
      }

      // Central summit leader branch smoothly continuing trunk tangent
      const topAnchor = trunkCurve.getPoint(0.95);
      const topTan = trunkCurve.getTangent(0.95).normalize();
      const tRTop = trunkRadiusAtY(topAnchor.y);
      const summitRise = isBirch ? 1.88 * sc : (cfg.weeping ? 1.46 : 1.68) * sc;
      const summitTip = new THREE.Vector3(
        topAnchor.x + leanX * 0.22 + (rng() - 0.5) * 0.24 * sc,
        topAnchor.y + summitRise,
        topAnchor.z + leanZ * 0.22 + (rng() - 0.5) * 0.24 * sc
      );
      const summitCurve = new THREE.CatmullRomCurve3([
        topAnchor.clone(),
        topAnchor.clone().addScaledVector(topTan, summitRise * 0.28),
        topAnchor.clone().lerp(summitTip, 0.62).add(new THREE.Vector3(0.07 * sc, 0.05 * sc, -0.05 * sc)),
        summitTip,
      ]);
      const summitCollar = 0.14;
      const rSummit = Math.min((isBirch ? 0.068 : 0.108) * sc, 0.68 * tRTop);
      const rSummitTip = isBirch
        ? Math.max(0.018 * sc, Math.min(0.026 * sc, rSummit * 0.38))
        : Math.max(0.032 * sc, Math.min(0.044 * sc, rSummit * 0.42));
      primaryBranchesMeta.push({
        p0: topAnchor.clone(),
        trunkCenter: topAnchor.clone(),
        r0: rSummit,
        effectiveR0: rSummit * (1 + summitCollar),
        trunkR: tRTop,
      });
      barkGeos.push(buildTaperedSplineBranch(summitCurve, rSummit, rSummitTip, swMode ? 7 : 9, 6, 0, {
        collarFlare: summitCollar,
        barkRidge: isBirch ? 0.008 : 0.018,
        seedPhase: seed * 2.7,
        vertexAO: isBirch
          ? { startColor: [0.92, 0.90, 0.87], endColor: [0.42, 0.37, 0.34] }
          : { start: 0.88, end: 1.02 },
      }));

      for (let i = 0; i < boughTips.length; i++) {
        const bt = boughTips[i];
        const cMul = isBirch ? 0.68 : isOak ? 0.92 : 0.84;
        cloudCenters.push({
          cx: bt.pos.x,
          cy: bt.pos.y + (cfg.weeping ? -0.10 : 0.12) * sc,
          cz: bt.pos.z,
          rx: (1.20 + rng() * 0.36) * cMul * sc,
          ry: (cfg.weeping ? 1.28 : isBirch ? 1.08 + rng() * 0.24 : 0.90 + rng() * 0.28) * (isBirch ? 0.86 : 0.84) * sc,
          rz: (1.20 + rng() * 0.36) * cMul * sc,
          isSummit: false,
        });
      }
      cloudCenters.push({
        cx: summitTip.x,
        cy: summitTip.y + (cfg.weeping ? 0.16 : 0.24) * sc,
        cz: summitTip.z,
        rx: (isBirch ? 1.08 : isOak ? 1.62 : 1.48) * sc,
        ry: (isBirch ? 1.22 : 1.12) * sc,
        rz: (isBirch ? 1.08 : isOak ? 1.60 : 1.46) * sc,
        isSummit: true,
      });
      cloudCenters.push({
        cx: topAnchor.x + (rng() - 0.5) * (isBirch ? 0.56 : 0.82) * sc,
        cy: topAnchor.y + (cfg.weeping ? 1.18 : isBirch ? 1.92 : 1.78) * sc,
        cz: topAnchor.z + (rng() - 0.5) * (isBirch ? 0.56 : 0.82) * sc,
        rx: (isBirch ? 0.96 : 1.30) * sc,
        ry: (isBirch ? 1.08 : 0.96) * sc,
        rz: (isBirch ? 0.96 : 1.30) * sc,
        isSummit: true,
      });
    }

    // Keep barkMesh as first non-instanced Mesh child of `g` for 100% scene compatibility
    const barkMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(barkGeos)), trunkMat);
    barkMesh.castShadow = true;
    barkMesh.receiveShadow = true;
    barkMesh.userData.trunkMeta = {
      baseRadius: trunkGeo.userData.baseRadius,
      topRadius: trunkGeo.userData.topRadius,
      height: trunkGeo.userData.height,
      maxFlare: trunkGeo.userData.maxFlare,
      buttressCrests: trunkGeo.userData.buttressCrests || [],
      creepingRoots: trunkGeo.userData.creepingRoots || [],
      primaryBranches: primaryBranchesMeta,
    };
    g.add(barkMesh);

    // Natural root-base 3D lush grass tufts + 1-2 smooth dark-mossy river pebbles tucked inside root hollows
    if (useRootBaseDecor) {
      const decorGeo = tracker.geo(buildRootBaseAccentDecorGeo({
        baseRadius: trunkGeo.userData.baseRadius,
        maxFlare: trunkGeo.userData.maxFlare,
        scaleRef: sc,
        seed: seed * 1.9 + 3,
        buttressCrests: trunkGeo.userData.buttressCrests || [],
        isSnow: Boolean(cfg.snowTop || cfg.frost),
        isSakura: Boolean(cfg.sakura),
        swMode,
      }));
      const decorMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.90,
        metalness: 0.0,
        envMapIntensity: 0.34,
      }));
      const decorMesh = new THREE.Mesh(decorGeo, decorMat);
      decorMesh.receiveShadow = true;
      g.add(decorMesh);
    }

    // 2. Plan A Refined 3-Layer Curved-Shell Volumetric Canopy (zero solid inner spheres):
    //    30% lush inner shadow shells + 46% mid-cloud dome shells + 24% outer crest shells with elevation clamp & grazing fade!
    const canopy = new THREE.Group();
    g.add(canopy);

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

    // Multi-Layer 4x3 Curved Dome Foliage Shells (`InstancedMesh`, single draw call)
    const atlasInfo = resolvePlanAFoliageAtlas(styleStr, 'tree');
    const cardGeo = tracker.geo(buildPlanACurvedShellGeo({
      width: 1.0,
      height: cfg.weeping ? 1.48 : 0.94,
      segU: 4,
      segV: 3,
      archU: cfg.weeping ? 0.21 : 0.25,
      archV: cfg.weeping ? 0.16 : 0.20,
      droopCurve: cfg.weeping ? 0.24 : 0.0,
    }));

    const treeUniforms = {
      uTime: { value: 0 },
      uWind: { value: 0.32 },
      uSunDir: { value: new THREE.Vector3(0.34, 0.80, 0.48).normalize() },
      uSunColor: { value: new THREE.Color(0xfff4dc) },
      uSunFactor: { value: 1.0 },
      uDusk: { value: 0.0 },
      uNight: { value: 0.0 },
      uRimColor: { value: new THREE.Color(cfg.rim) },
      uWrapShadow: { value: new THREE.Color(cfg.wrap) },
      uRimStrength: { value: cfg.conifer ? 0.42 : (cfg.violet || cfg.frost ? 0.44 : (cfg.maple ? 0.50 : (cfg.sakura ? 0.54 : 0.50))) },
      uRecolorMix: { value: atlasInfo.isAtlas2x2 ? (cfg.recolor || 0.0) : 0.0 },
    };

    const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: atlasInfo.tex,
      color: 0xffffff,
      alphaTest: (cfg.birch || cfg.maple || cfg.violet) ? 0.38 : 0.34,
      side: THREE.DoubleSide,
      roughness: cfg.conifer ? 0.78 : (cfg.sakura ? 0.76 : 0.74),
      metalness: 0.0,
      envMapIntensity: (cfg.violet || cfg.frost) ? 0.46 : 0.54,
    }));
    const recolorFlag = treeUniforms.uRecolorMix.value > 0.001 ? 'rc' : 'nat';
    leafMat.customProgramCacheKey = () => `w3d_planA_tree_v6_${cfg.conifer ? 'c' : (cfg.weeping ? 'w' : 'b')}_${recolorFlag}`;
    leafMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = treeUniforms.uTime;
      shader.uniforms.uWind = treeUniforms.uWind;
      shader.uniforms.uSunDir = treeUniforms.uSunDir;
      shader.uniforms.uSunColor = treeUniforms.uSunColor;
      shader.uniforms.uSunFactor = treeUniforms.uSunFactor;
      shader.uniforms.uDusk = treeUniforms.uDusk;
      shader.uniforms.uNight = treeUniforms.uNight;
      shader.uniforms.uRimColor = treeUniforms.uRimColor;
      shader.uniforms.uWrapShadow = treeUniforms.uWrapShadow;
      shader.uniforms.uRimStrength = treeUniforms.uRimStrength;
      shader.uniforms.uRecolorMix = treeUniforms.uRecolorMix;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          attribute vec3 aGeoNormal;
          attribute vec3 aSphericalNormal;
          attribute vec4 aTileUv;
          attribute vec4 aLeafMeta;
          uniform float uTime;
          uniform float uWind;
          varying vec3 vSphereNormalV;
          varying vec3 vWorldPos;
          varying vec3 vWorldSphN;
          varying float vGrazing;
          varying float vOuterMask;
          varying float vLeafH;
          `
        )
        .replace(
          '#include <uv_vertex>',
          /* glsl */ `
          #include <uv_vertex>
          #ifdef USE_MAP
            vMapUv = aTileUv.xy + uv * aTileUv.zw;
          #endif
          `
        )
        .replace(
          '#include <defaultnormal_vertex>',
          /* glsl */ `
          #include <defaultnormal_vertex>
          vec3 instCurvN = aGeoNormal;
          #ifdef USE_INSTANCING
            instCurvN = normalize(mat3(instanceMatrix) * instCurvN);
          #endif
          // Blend 82% dual-layer canopy spherical normal + 18% dome micro-curvature for lush volumetric shading
          vec3 planASphObjN = normalize(aSphericalNormal * 0.82 + instCurvN * 0.18);
          vSphereNormalV = normalize(normalMatrix * planASphObjN);
          vWorldSphN = normalize(mat3(modelMatrix) * planASphObjN);
          transformedNormal = vSphereNormalV;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          vOuterMask = aLeafMeta.z;
          vLeafH = aLeafMeta.w;
          float tipW = smoothstep(0.08, 0.96, uv.y);
          float wStr = clamp(uWind, 0.0, 2.2);
          float flAmp = aLeafMeta.y * (0.028 + wStr * 0.068);
          float ph = aLeafMeta.x;
          float w1 = sin(uTime * (1.85 + wStr * 1.15) + ph + position.x * 2.2);
          float w2 = cos(uTime * (2.95 + wStr * 1.35) + ph * 1.63 - position.y * 1.9);
          transformed.x += (w1 * 0.70 + w2 * 0.30) * flAmp * (0.35 + 0.65 * tipW);
          transformed.z += (w2 * 0.64 - w1 * 0.36) * flAmp * (0.35 + 0.65 * tipW);
          transformed.y += sin(uTime * 1.45 + ph) * flAmp * 0.20 * tipW;
          `
        )
        .replace(
          '#include <project_vertex>',
          /* glsl */ `
          vec4 mvPosition = vec4( transformed, 1.0 );
          #ifdef USE_BATCHING
            mvPosition = batchingMatrix * mvPosition;
          #endif
          #ifdef USE_INSTANCING
            mvPosition = instanceMatrix * mvPosition;
          #endif
          vWorldPos = (modelMatrix * mvPosition).xyz;
          vec3 geoObjN = aGeoNormal;
          #ifdef USE_INSTANCING
            geoObjN = mat3(instanceMatrix) * geoObjN;
          #endif
          mvPosition = modelViewMatrix * mvPosition;
          vec3 geoNView = normalize(normalMatrix * geoObjN);
          vec3 vDirView = normalize(-mvPosition.xyz);
          vGrazing = smoothstep(0.22, 0.48, abs(dot(geoNView, vDirView)));
          gl_Position = projectionMatrix * mvPosition;
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          uniform float uSunFactor;
          uniform float uDusk;
          uniform float uNight;
          uniform vec3 uRimColor;
          uniform vec3 uWrapShadow;
          uniform float uRimStrength;
          uniform float uRecolorMix;
          varying vec3 vSphereNormalV;
          varying vec3 vWorldPos;
          varying vec3 vWorldSphN;
          varying float vGrazing;
          varying float vOuterMask;
          varying float vLeafH;
          `
        )
        .replace(
          '#include <map_fragment>',
          /* glsl */ `
          #include <map_fragment>
          if (uRecolorMix > 0.001) {
            float texLuma = dot(diffuseColor.rgb, vec3(0.28, 0.60, 0.12));
            float sculpt = clamp(0.40 + pow(max(0.001, texLuma), 0.72) * 0.78, 0.36, 1.16);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(sculpt), uRecolorMix);
          }
          `
        )
        .replace(
          '#include <alphatest_fragment>',
          /* glsl */ `
          {
            // Tight grazing-angle soft fade + crisp narrow IGN dither (zero 1px paper slivers, zero mesh holes!)
            float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            float modA = diffuseColor.a * vGrazing;
            #ifdef USE_ALPHATEST
              float cutBase = alphaTest;
            #else
              float cutBase = 0.34;
            #endif
            float cut = mix(max(0.22, cutBase * 0.90), min(0.54, cutBase + 0.12), ign);
            if (modA < cut) discard;
            diffuseColor.a = 1.0;
          }
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          #include <normal_fragment_maps>
          // Dual-layer spherical outward normal preserved on both faces (zero dark crossing seams!)
          normal = normalize(vSphereNormalV);
          nonPerturbedNormal = normal;
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          #include <emissivemap_fragment>
          {
            vec3 wn = normalize(vWorldSphN);
            vec3 sDir = normalize(uSunDir);
            vec3 viewW = normalize(cameraPosition - vWorldPos);

            // Real sunDir Wrap Diffuse + layered canopy volumetric self-shadow depth (cool shadow interior, sunlit sprout exterior)
            float ndl = dot(wn, sDir);
            float wrapDiff = clamp((ndl + 0.44) / 1.44, 0.0, 1.0);
            float leafLuma = clamp(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
            float tipRelief = smoothstep(0.26, 0.80, leafLuma);
            float sunFace = smoothstep(-0.15, 0.72, ndl);
            float depthShade = mix(0.62, 1.05, smoothstep(0.18, 0.92, vOuterMask * 0.62 + vLeafH * 0.38));

            float shadowFill = (1.0 - wrapDiff) * (0.11 + 0.06 * uNight) * (0.68 + 0.32 * vOuterMask);
            vec3 wrapLift = mix(uWrapShadow * 0.90, uSunColor * 0.90, wrapDiff) * (0.12 * uSunFactor + 0.05) * depthShade * (0.76 + 0.32 * tipRelief);

            // Real sunDir backlit translucent SSS + sunlit tender sprout rim
            float backDot = clamp(dot(-viewW, sDir), 0.0, 1.0);
            float forwardSss = pow(backDot, 3.0) * (0.36 + 0.64 * vOuterMask) * (0.72 + 0.28 * tipRelief);
            float rimSss = pow(1.0 - clamp(abs(dot(wn, viewW)), 0.0, 1.0), 2.25) * smoothstep(-0.18, 0.85, wn.y) * (0.18 + 0.16 * vOuterMask);
            float sproutHalo = sunFace * smoothstep(0.35, 0.96, vLeafH) * vOuterMask * tipRelief * 0.20;
            float sunGate = clamp(0.20 + 0.80 * uSunFactor + 0.42 * uDusk, 0.14, 1.12);
            vec3 sssTint = mix(uRimColor, uSunColor, 0.30 + 0.26 * uDusk);
            sssTint = mix(sssTint, vec3(0.56, 0.78, 1.0), clamp(uNight, 0.0, 1.0) * 0.70);
            vec3 sssGlow = diffuseColor.rgb * sssTint * (forwardSss * 0.82 + rimSss + sproutHalo) * uRimStrength * sunGate;

            // Strict emissive clamp to prevent dead-white blowout while preserving luminous backlit translucency
            totalEmissiveRadiance += clamp(diffuseColor.rgb * (wrapLift + shadowFill * uWrapShadow * 0.48) + sssGlow, vec3(0.0), vec3(0.46));
          }
          `
        );
    };

    // Synchronized atlas-UV shadow caster so tree shadows match the 2x2 shell silhouettes
    const leafDepthMat = tracker.mat(new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: atlasInfo.tex,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
    }));
    leafDepthMat.customProgramCacheKey = () => 'w3d_planA_tree_depth_v4';
    leafDepthMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aTileUv;\n')
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = aTileUv.xy + uv * aTileUv.zw;\n#endif\n`
        );
    };

    const cardCount = swMode
      ? (cfg.conifer ? (188 + Math.floor(rng() * 24)) : (208 + Math.floor(rng() * 24)))
      : (cfg.conifer ? (288 + Math.floor(rng() * 40)) : (324 + Math.floor(rng() * 48)));

    const leafInst = new THREE.InstancedMesh(cardGeo, leafMat, cardCount);
    leafInst.castShadow = true;
    leafInst.receiveShadow = true;
    leafInst.customDepthMaterial = leafDepthMat;

    const sphNormArr = new Float32Array(cardCount * 3);
    const tileUvArr = new Float32Array(cardCount * 4);
    const leafMetaArr = new Float32Array(cardCount * 4);
    const dummy = new THREE.Object3D();
    const colTop = new THREE.Color(cfg.top);
    const colMid = new THREE.Color(cfg.mid);
    const colLow = new THREE.Color(cfg.low);
    const colInner = new THREE.Color(cfg.inner || cfg.low);
    const snowCol = new THREE.Color(0xf4f9ff);
    const tmpCol = new THREE.Color();
    const initSunDir = new THREE.Vector3(0.34, 0.80, 0.48).normalize();
    const sn = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const outDir = new THREE.Vector3();
    const sRight = new THREE.Vector3();
    const sUp = new THREE.Vector3();
    const basisMat = new THREE.Matrix4();
    const qSpin = new THREE.Quaternion();
    const qTilt = new THREE.Quaternion();
    const tiltAxis = new THREE.Vector3();

    // Plan A 3-layer curved shell ratio (ZERO solid core spheres!):
    // 30% inner deep-shadow curved foliage shells (r = 0.14..0.46, 1.15x scale)
    // + 46% lush mid-cloud + 24% fine serrated outer sprout crest tufts
    const innerEnd = Math.floor(cardCount * 0.30);
    const outerEnd = cfg.conifer ? Math.floor(cardCount * 0.84) : Math.floor(cardCount * 0.76);
    const goldenAngle = 2.399963229728653;

    const clampSrgbLuma = (col, minL, maxL) => {
      const sr = Math.pow(Math.max(0, col.r), 1 / 2.2);
      const sg = Math.pow(Math.max(0, col.g), 1 / 2.2);
      const sb = Math.pow(Math.max(0, col.b), 1 / 2.2);
      const lum = sr * 0.299 + sg * 0.587 + sb * 0.114;
      if (lum > 1e-4 && (lum < minL || lum > maxL)) {
        const target = Math.max(minL, Math.min(maxL, lum));
        const ratio = target / lum;
        col.setRGB(
          Math.pow(Math.min(1, sr * ratio), 2.2),
          Math.pow(Math.min(1, sg * ratio), 2.2),
          Math.pow(Math.min(1, sb * ratio), 2.2)
        );
      }
    };

    for (let i = 0; i < cardCount; i++) {
      const isInner = i < innerEnd;
      const isTip = i >= outerEnd;
      const clIdx = i % nClouds;
      const cl = cloudCenters[clIdx];
      const localIdx = Math.floor(i / nClouds);
      const localMax = Math.max(1, Math.ceil(cardCount / nClouds));
      const uFib = (localIdx + 0.5) / localMax;

      let px, py, pz, cardW, cardH, outerMask;

      if (cfg.conifer) {
        const localAng = (cl.boughAngle || 0) + (rng() - 0.5) * 2.15;
        const radFrac = isInner
          ? (0.14 + rng() * 0.30)
          : isTip
            ? (0.74 + rng() * 0.20)
            : (0.50 + Math.pow(rng(), 0.78) * 0.34);
        px = cl.cx + Math.cos(localAng) * cl.rx * radFrac;
        pz = cl.cz + Math.sin(localAng) * cl.rz * radFrac;
        py = cl.cy + (rng() - 0.46) * cl.ry * (isInner ? 0.56 : (isTip ? 0.84 : 0.94));

        const tierSc = 1.06 - (cl.tierFrac || 0) * 0.34;
        const tipMul = isInner ? (1.06 + rng() * 0.24) : (isTip ? (0.72 + rng() * 0.20) : (0.82 + rng() * 0.26));
        cardW = (cfg.cypress ? 0.66 : 0.88) * tierSc * tipMul * sc;
        cardH = (cfg.cypress ? 0.76 : 0.72) * tierSc * tipMul * sc;
        outerMask = isInner ? 0.14 : (isTip ? 1.0 : (0.64 + rng() * 0.24));

        outDir.set(
          Math.cos(localAng) * (cfg.cypress ? 0.92 : 0.88),
          cfg.cypress ? 0.36 : 0.46,
          Math.sin(localAng) * (cfg.cypress ? 0.92 : 0.88)
        ).normalize();
        sRight.crossVectors(worldUp, outDir);
        if (sRight.lengthSq() < 1e-4) sRight.set(1, 0, 0);
        sRight.normalize();
        sUp.crossVectors(outDir, sRight).normalize();
        basisMat.makeBasis(sRight, sUp, outDir);
        dummy.quaternion.setFromRotationMatrix(basisMat);
        qSpin.setFromAxisAngle(outDir, (rng() * 2.0 - 1.0) * 0.56);
        dummy.quaternion.premultiply(qSpin);
        dummy.position.set(px, py, pz);
      } else if (cfg.weeping) {
        // Weeping willow: gently cascading curved dome curtains hanging softly along outer boughs (zero 90° X-cards!)
        const theta = localIdx * goldenAngle + clIdx * 1.15 + (rng() - 0.5) * 0.34;
        const drapeStep = (localIdx % 3) / 2.0; // 3 cascading tiers per sub-cloud
        const rShell = isInner ? (0.14 + rng() * 0.30) : (isTip ? (0.78 + rng() * 0.16) : (0.56 + rng() * 0.22));
        const ux = Math.cos(theta);
        const uz = Math.sin(theta);
        px = cl.cx + ux * cl.rx * rShell;
        pz = cl.cz + uz * cl.rz * rShell;
        py = cl.cy + (0.38 - drapeStep * 0.72 + (rng() - 0.5) * 0.16) * cl.ry;

        const baseSize = isInner ? (0.98 + rng() * 0.22) : (isTip ? (0.66 + rng() * 0.16) : (0.76 + rng() * 0.22));
        cardW = baseSize * 0.84 * sc;
        cardH = baseSize * (1.06 + drapeStep * 0.20) * sc;
        outerMask = isInner ? 0.14 : (isTip ? 1.0 : 0.72);

        // Outward-facing tangent aligned upright with subtle downward curtain inclination
        outDir.set(ux * 0.92 + (px - avgX) * 0.08, -0.14 + (1.0 - drapeStep) * 0.28, uz * 0.92 + (pz - avgZ) * 0.08).normalize();
        sRight.crossVectors(worldUp, outDir);
        if (sRight.lengthSq() < 1e-4) sRight.set(1, 0, 0);
        sRight.normalize();
        sUp.crossVectors(outDir, sRight).normalize();
        basisMat.makeBasis(sRight, sUp, outDir);
        dummy.quaternion.setFromRotationMatrix(basisMat);
        qSpin.setFromAxisAngle(outDir, (rng() * 2.0 - 1.0) * 0.22); // keep willow strands hanging naturally downward
        dummy.quaternion.premultiply(qSpin);
        dummy.position.set(px, py, pz);
      } else {
        // Broadleaf / Sakura / Birch / Maple: 3-tier Fibonacci-spiral volumetric dome shells + fine serrated sprout tips
        const cosPhi = Math.max(-0.68, Math.min(0.92, (-0.48 + uFib * 1.40) + (rng() - 0.5) * 0.18));
        const sinPhi = Math.sqrt(Math.max(0, 1.0 - cosPhi * cosPhi));
        const theta = localIdx * goldenAngle + clIdx * 1.17 + (rng() - 0.5) * 0.34;
        const ux = sinPhi * Math.cos(theta);
        const uy = cosPhi;
        const uz = sinPhi * Math.sin(theta);

        const rShell = isInner
          ? (0.14 + rng() * 0.30)
          : isTip
            ? (0.76 + rng() * 0.14)
            : (0.54 + rng() * 0.22);
        px = cl.cx + ux * cl.rx * rShell;
        py = cl.cy + uy * cl.ry * rShell;
        pz = cl.cz + uz * cl.rz * rShell;

        const airyMul = cfg.birch ? 0.88 : ((cfg.maple || cfg.violet) ? 0.93 : 1.0);
        const baseSize = (isInner
          ? (0.96 + rng() * 0.20)
          : isTip
            ? (0.68 + rng() * 0.20)
            : (0.78 + rng() * 0.24)) * airyMul;
        cardW = baseSize * (0.92 + rng() * 0.14) * sc;
        cardH = cardW * (0.86 + rng() * 0.16);
        outerMask = isInner ? 0.16 : (isTip ? 1.0 : 0.70);

        // Clamp card elevation to [-17°, +33°] (|ny| <= 0.54) so crown caps never lie flat like horizontal UFOs
        const rx = Math.max(0.2, cl.rx), rz = Math.max(0.2, cl.rz);
        const hLen = Math.hypot(ux / rx, uz / rz);
        const hx = hLen > 1e-4 ? (ux / rx) / hLen : Math.cos(theta);
        const hz = hLen > 1e-4 ? (uz / rz) / hLen : Math.sin(theta);
        const ny = Math.max(-0.30, Math.min(0.54, uy * 0.58 + 0.08));
        const hSc = Math.sqrt(Math.max(0.01, 1.0 - ny * ny));
        outDir.set(hx * hSc, ny, hz * hSc);

        sRight.crossVectors(worldUp, outDir);
        if (sRight.lengthSq() < 1e-4) sRight.set(1, 0, 0);
        sRight.normalize();
        sUp.crossVectors(outDir, sRight).normalize();
        basisMat.makeBasis(sRight, sUp, outDir);
        dummy.quaternion.setFromRotationMatrix(basisMat);
        qSpin.setFromAxisAngle(outDir, (rng() * 2.0 - 1.0) * 0.52);
        dummy.quaternion.premultiply(qSpin);
        if (isTip) {
          tiltAxis.crossVectors(worldUp, outDir);
          if (tiltAxis.lengthSq() > 1e-4) {
            tiltAxis.normalize();
            qTilt.setFromAxisAngle(tiltAxis, 0.10 + rng() * 0.12);
            dummy.quaternion.premultiply(qTilt);
          }
        }
        dummy.position.set(px, py, pz);
      }

      dummy.scale.set(cardW, cardH, cardW * (isInner ? 1.06 : 0.94));
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);

      // Dual-layer spherical normal transfer: 65% main canopy center + 35% local sub-cloud center!
      let gx = px - avgX;
      let gy = (py - avgY) + 0.52 * sc;
      let gz = pz - avgZ;
      const gLen = Math.hypot(gx, gy, gz) || 1.0;
      gx /= gLen; gy /= gLen; gz /= gLen;

      let lx = px - cl.cx;
      let ly = (py - cl.cy) + 0.22 * sc;
      let lz = pz - cl.cz;
      const lLen = Math.hypot(lx, ly, lz) || 1.0;
      lx /= lLen; ly /= lLen; lz /= lLen;

      sn.set(gx * 0.65 + lx * 0.35, gy * 0.65 + ly * 0.35, gz * 0.65 + lz * 0.35);
      if (sn.lengthSq() < 1e-8) sn.set(0, 1, 0);
      else sn.normalize();
      sphNormArr[i * 3] = sn.x;
      sphNormArr[i * 3 + 1] = sn.y;
      sphNormArr[i * 3 + 2] = sn.z;

      // 2x2 branchless atlas quadrant UV mapping with mipmap gutter padding & random horizontal flip
      if (atlasInfo.isAtlas2x2) {
        const tileIdx = Math.floor(rng() * 4);
        const tx = tileIdx & 1;
        const ty = (tileIdx >> 1) & 1;
        const pad = 0.015;
        const u0 = tx * 0.5 + pad;
        const u1 = (tx + 1) * 0.5 - pad;
        const v0 = ty * 0.5 + pad;
        const v1 = (ty + 1) * 0.5 - pad;
        const flip = rng() > 0.5;
        tileUvArr[i * 4] = flip ? u1 : u0;
        tileUvArr[i * 4 + 1] = v0;
        tileUvArr[i * 4 + 2] = flip ? -(u1 - u0) : (u1 - u0);
        tileUvArr[i * 4 + 3] = v1 - v0;
      } else {
        tileUvArr[i * 4] = 0;
        tileUvArr[i * 4 + 1] = 0;
        tileUvArr[i * 4 + 2] = 1;
        tileUvArr[i * 4 + 3] = 1;
      }

      const hFrac = Math.max(0, Math.min(1, (py - minY) / spanY));
      const sunDot = Math.max(0, Math.min(1, sn.dot(initSunDir) * 0.5 + 0.5));
      const shadeT = Math.max(0, Math.min(1, hFrac * 0.48 + sunDot * 0.52 + (isTip ? 0.12 : 0)));

      if (isInner) {
        // Translucent deep-emerald / crimson / amethyst shadow foliage replacing solid cores (never muddy black!)
        tmpCol.copy(colInner).lerp(colLow, Math.min(0.42, shadeT * 0.42));
        tmpCol.offsetHSL((rng() - 0.5) * 0.015, 0.05, 0.0);
        clampSrgbLuma(tmpCol, (cfg.maple || cfg.violet) ? 0.42 : 0.38, 0.58);
      } else if (cfg.snowTop) {
        if (shadeT > 0.56 && sn.y > 0.14) {
          const snowAmt = Math.min(0.95, Math.max(0, (shadeT - 0.52) * 2.1 + (sn.y - 0.12) * 0.48));
          tmpCol.copy(colMid).lerp(snowCol, snowAmt);
        } else if (shadeT < 0.46) {
          tmpCol.copy(colLow).lerp(colMid, shadeT / 0.46);
        } else {
          tmpCol.copy(colMid).lerp(colTop, (shadeT - 0.46) / 0.54 * 0.62);
        }
        tmpCol.offsetHSL((rng() - 0.5) * 0.016, (rng() - 0.5) * 0.04, (rng() - 0.5) * 0.03);
        clampSrgbLuma(tmpCol, 0.54, 0.94);
      } else {
        if (shadeT < 0.46) {
          tmpCol.copy(colLow).lerp(colMid, shadeT / 0.46);
        } else {
          tmpCol.copy(colMid).lerp(colTop, (shadeT - 0.46) / 0.54);
        }
        // Subtle sunlit tender-sprout warmth on outer crown tips (capped cleanly to avoid dead-white clumps!)
        if (isTip && sunDot > 0.56) {
          tmpCol.lerp(colTop, 0.22 * (sunDot - 0.56) / 0.44);
        }
        tmpCol.offsetHSL((rng() - 0.5) * 0.018, (rng() - 0.5) * 0.04, (rng() - 0.5) * 0.03);
        const maxCanopyL = cfg.violet ? 0.84 : (cfg.maple ? 0.86 : (cfg.birch ? 0.88 : 0.94));
        const minCanopyL = (cfg.maple || cfg.violet) ? 0.48 : 0.52;
        clampSrgbLuma(tmpCol, minCanopyL, maxCanopyL);
      }
      leafInst.setColorAt(i, tmpCol);

      leafMetaArr[i * 4] = rng() * Math.PI * 2;
      leafMetaArr[i * 4 + 1] = (isInner ? 0.36 : (isTip ? (0.94 + rng() * 0.50) : (0.68 + rng() * 0.44))) * Math.min(1.5, sc);
      leafMetaArr[i * 4 + 2] = outerMask;
      leafMetaArr[i * 4 + 3] = hFrac;
    }

    cardGeo.setAttribute('aSphericalNormal', new THREE.InstancedBufferAttribute(sphNormArr, 3));
    cardGeo.setAttribute('aTileUv', new THREE.InstancedBufferAttribute(tileUvArr, 4));
    cardGeo.setAttribute('aLeafMeta', new THREE.InstancedBufferAttribute(leafMetaArr, 4));
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    canopy.add(leafInst);

  
  return {
      group: g,
      update(elapsed, env) {
        const e = env || {};
        const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.32;
        treeUniforms.uTime.value = typeof elapsed === 'number' ? elapsed : 0;
        treeUniforms.uWind.value = wind;
        syncFoliageEnvUniforms(treeUniforms, e);

        const sway = 0.009 + wind * 0.024;
        const t = elapsed || 0;
        canopy.rotation.z = Math.sin(t * (1.22 + wind * 1.75) + seed * 1.9) * sway;
        canopy.rotation.x = Math.cos(t * 0.92 + seed) * sway * 0.40;
      },
    };
  }


  /**
   * Cinema High-Density Gerstner-Wind Luminous 3D Wildflower & Grass Sea
   * Dual opaque InstancedMesh (true 3-segment curved tapered 3D grass blade tufts + 3D cupped 5-petal
   * wildflower blossoms & glowing stamens, zero flat crossed paper cards, zero black roots!),
   * natural organic botanical drift clustering, and synchronized multi-frequency Gerstner wind-wave
   * undulation + twilight/moonlight blossom micro-glow via onBeforeCompile.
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
    const safeFlowerPalette = Array.isArray(flowerColors) && flowerColors.length
      ? flowerColors
      : [0xfef08a, 0x93c5fd, 0xffffff];

    // 1. True 3-segment curved tapered 3D grass blade bundle (opaque, zero flat X-card artifacts, zero black roots!)
    const tuftGeo = tracker.geo(build3DGrassBladeBundleGeo({
      bladeCount: swMode ? 7 : 10,
      radius: 0.27,
      minH: 0.28,
      maxH: 0.62,
      baseWidth: 0.048,
      archMin: 0.22,
      archMax: 0.54,
      grassColor,
      seed,
    }));

    // 2. Delicate 3D arched wildflower stems + 3D cupped 5-petal blossoms & raised glowing stamens
    const flowerGeo = tracker.geo(build3DWildflowerClusterGeo({
      flowerCount: swMode ? 2 : 3,
      radius: 0.22,
      minH: 0.38,
      maxH: 0.66,
      petalR: 0.056,
      seed: seed + 37,
    }));

    const stemBaseCol = new THREE.Color(grassColor);
    const stemHsl = { h: 0.33, s: 0.4, l: 0.35 };
    stemBaseCol.getHSL(stemHsl);
    if (stemHsl.l < 0.26) stemBaseCol.setHSL(stemHsl.h, Math.min(0.65, stemHsl.s), 0.28);

    const meadowUniforms = {
      uTime: { value: 0 },
      uWind: { value: 0.32 },
      uDusk: { value: 0.0 },
      uNight: { value: 0.0 },
      uSun: { value: 1.0 },
      uGlowStrength: { value: Math.max(0, Number(glowStrength) || 1.0) },
      uStemColor: { value: stemBaseCol },
    };

    const gerstnerVertBegin = /* glsl */ `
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

      // Multi-frequency Gerstner traveling wind waves synchronized across 3D grass blades & wildflowers
      float wStr = clamp(uWind, 0.0, 2.2);
      float windAmp = 0.065 + wStr * 0.155;
      float bend = bladeH * bladeH;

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
    `;

    const tuftMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.0,
    }));
    tuftMat.customProgramCacheKey = () => 'w3d_meadow_3d_grass_v3';
    tuftMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = meadowUniforms.uTime;
      shader.uniforms.uWind = meadowUniforms.uWind;
      shader.uniforms.uDusk = meadowUniforms.uDusk;
      shader.uniforms.uNight = meadowUniforms.uNight;
      shader.uniforms.uSun = meadowUniforms.uSun;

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
        .replace('#include <begin_vertex>', gerstnerVertBegin);

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uTime;
          uniform float uDusk;
          uniform float uNight;
          uniform float uSun;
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
          // Rolling sunlit Gerstner wave crest shimmer across 3D curved grass sea (soft lush AO baked in vertex colors)
          float waveSheen = 0.93 + 0.14 * sin(vWorldXZ.x * 0.34 + vWorldXZ.y * 0.15 - uTime * 1.65);
          diffuseColor.rgb *= mix(1.0, waveSheen, vBladeH);
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          #include <normal_fragment_maps>
          #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
            // Keep sky-blended dome normal un-flipped on both faces of curved 3D blades
            normal = normalize(vNormal);
            nonPerturbedNormal = normal;
          #endif
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          #include <emissivemap_fragment>
          // Delicate sunlit backlit translucency on arched grass tips
          vec3 gView = vViewPosition / max(1e-6, length(vViewPosition));
          float gRim = pow(1.0 - clamp(abs(dot(normalize(normal), gView)), 0.0, 1.0), 2.1);
          float gTip = smoothstep(0.28, 0.96, vBladeH);
          vec3 gSunTint = mix(vec3(0.95, 1.04, 0.78), vec3(1.0, 0.82, 0.56), clamp(uDusk, 0.0, 1.0) * 0.65);
          gSunTint = mix(gSunTint, vec3(0.58, 0.80, 1.0), clamp(uNight, 0.0, 1.0) * 0.72);
          float gSss = (gRim * 0.24 + 0.06 * clamp(uSun, 0.0, 1.0)) * gTip;
          totalEmissiveRadiance += diffuseColor.rgb * gSunTint * gSss;
          `
        );
    };

    const flowerMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.64,
      metalness: 0.0,
    }));
    flowerMat.customProgramCacheKey = () => 'w3d_meadow_3d_wildflower_v3';
    flowerMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = meadowUniforms.uTime;
      shader.uniforms.uWind = meadowUniforms.uWind;
      shader.uniforms.uDusk = meadowUniforms.uDusk;
      shader.uniforms.uNight = meadowUniforms.uNight;
      shader.uniforms.uSun = meadowUniforms.uSun;
      shader.uniforms.uGlowStrength = meadowUniforms.uGlowStrength;
      shader.uniforms.uStemColor = meadowUniforms.uStemColor;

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
        .replace('#include <begin_vertex>', gerstnerVertBegin);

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
          uniform vec3 uStemColor;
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
          // Keep slender 3D stems natural grass-green while cupped petals & stamens shine with pure blossom hue
          float isPetal = step(0.30, vMeadowUv.y);
          float isStamen = smoothstep(0.86, 0.98, vMeadowUv.y);
          vec3 stemRgb = uStemColor * mix(0.76, 1.08, vBladeH);
          vec3 blossomRgb = mix(diffuseColor.rgb, vec3(1.0, 0.96, 0.74), isStamen * 0.72);
          diffuseColor.rgb = mix(stemRgb, blossomRgb, isPetal);
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          #include <normal_fragment_maps>
          #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
            normal = normalize(vNormal);
            nonPerturbedNormal = normal;
          #endif
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          #include <emissivemap_fragment>
          // Delicate dreamy twilight & moonlight micro-glow strictly on 3D wildflower petals & glowing stamens
          float petalMask = smoothstep(0.38, 0.82, vMeadowUv.y);
          float stamenBoost = 1.0 + smoothstep(0.86, 0.98, vMeadowUv.y) * 0.75;
          float twilightMask = clamp(uDusk * 0.74 + uNight * 1.08, 0.0, 1.18);
          float dayPetalLift = 0.08 * clamp(uSun, 0.0, 1.0);
          float breathe = 0.76 + 0.24 * sin(uTime * 1.55 + vFlowerMeta.x * 2.3 + vWorldXZ.x * 0.28 - vWorldXZ.y * 0.22);
          vec3 duskTint = vec3(1.16, 0.95, 0.76);
          vec3 nightTint = vec3(0.92, 1.05, 1.26);
          vec3 moodTint = mix(vec3(1.0), duskTint, clamp(uDusk, 0.0, 1.0));
          moodTint = mix(moodTint, nightTint, clamp(uNight * (1.0 - uDusk * 0.45), 0.0, 1.0));
          float glowAmt = (dayPetalLift + twilightMask * 0.72) * breathe * vFlowerMeta.y * uGlowStrength * petalMask * stamenBoost;
          totalEmissiveRadiance += diffuseColor.rgb * moodTint * glowAmt;
          `
        );
    };

    // Opaque 3D curved grass tufts: lean SwiftShader budget (~360 tufts), lush GPU density (up to 2,000 tufts)
    const reqCount = Math.max(1, Math.round(Number(count) || 420));
    const instCount = swMode
      ? Math.min(reqCount, 360)
      : Math.min(2000, Math.round(reqCount * 1.35));
    const maxFlowers = Math.max(1, Math.ceil(instCount * 0.46));

    const mesh = new THREE.InstancedMesh(tuftGeo, tuftMat, instCount);
    mesh.receiveShadow = true;
    mesh.castShadow = false;

    const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, maxFlowers);
    flowerMesh.receiveShadow = true;
    flowerMesh.castShadow = false;

    const grassMetaArr = new Float32Array(instCount * 2);
    const flowerMetaArr = new Float32Array(maxFlowers * 2);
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
    let placedFlowers = 0;
    const maxAttempts = instCount * 6;
    for (let i = 0; i < maxAttempts && placed < instCount; i++) {
      let x, z, patch = null;
      if (rnd() < 0.68) {
        patch = patches[Math.floor(rnd() * patches.length)];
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

      const rotY = rnd() * Math.PI * 2;
      const tiltZ = (rnd() - 0.5) * 0.06;
      const baseSc = (0.72 + rnd() * 0.60) * (patch ? patch.tallBias : 0.96);
      const sx = baseSc * (0.90 + rnd() * 0.24);
      const sy = baseSc * (0.78 + rnd() * 0.44);
      const sz = baseSc * (0.90 + rnd() * 0.24);
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, rotY, tiltZ);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);

      // Gentle per-tuft sunlight/freshness modulation on 3D grass blades
      col.setHex(0xffffff).offsetHSL((rnd() - 0.5) * 0.024, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.08);
      mesh.setColorAt(placed, col);

      const phase = rnd() * Math.PI * 2;
      const bloomPower = patch
        ? Math.min(1.35, patch.bloomBias * (0.78 + rnd() * 0.48))
        : (0.42 + rnd() * 0.62);
      grassMetaArr[placed * 2] = phase;
      grassMetaArr[placed * 2 + 1] = bloomPower;

      // Place synchronized 3D cupped wildflower blossom clusters concentrated in flower-drift patches
      const flowerChance = patch ? 0.52 : 0.24;
      if (placedFlowers < maxFlowers && rnd() < flowerChance) {
        flowerMesh.setMatrixAt(placedFlowers, dummy.matrix);
        const fHex = (patch && rnd() > 0.25)
          ? patch.colorHex
          : safeFlowerPalette[Math.floor(rnd() * safeFlowerPalette.length)];
        tintTarget.setHex(fHex);
        // Keep blossom petals bright & luminous (gentle lift toward crisp white for readability)
        col.copy(tintTarget).lerp(whiteCol, 0.14 + rnd() * 0.12);
        flowerMesh.setColorAt(placedFlowers, col);
        flowerMetaArr[placedFlowers * 2] = phase;
        flowerMetaArr[placedFlowers * 2 + 1] = bloomPower;
        placedFlowers++;
      }

      placed++;
    }

    tuftGeo.setAttribute('aFlowerMeta', new THREE.InstancedBufferAttribute(grassMetaArr, 2));
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    g.add(mesh);

    if (placedFlowers > 0) {
      flowerGeo.setAttribute('aFlowerMeta', new THREE.InstancedBufferAttribute(flowerMetaArr, 2));
      flowerMesh.count = placedFlowers;
      flowerMesh.instanceMatrix.needsUpdate = true;
      if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
      g.add(flowerMesh);
    }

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
   * AAA Offline Real-Time Single-Pass Water Engine (Genshin / BotW / FF14 / UE5 Fusion Pipeline)
   * 100% backward compatible with legacy { width, depth, deepColor, shallowColor, moonPath } callers.
   * Features:
   *  1. 4-Wave Gerstner vertex waves (2-Wave SwiftShader LOD) with smooth SDF shoreline damping.
   *  2. Dual-scale coprime scrolling tangent normal maps (tNormalA + tNormalB) + distance Specular AA + UDN blending.
   *  3. Beer-Lambert spectral absorption + refracted procedural bed (pebble/sand/mosaic/stone/abyss) + backlit crest SSS.
   *  4. RGB micro-dispersion dual-layer refracted underwater caustics (tCausticFoam.r/.g).
   *  5. Physical Schlick Fresnel (F0=0.02, capped <= 0.72) + sky/cloud/bank-silhouette reflection + real 3D uLanternPos[12] silk columns.
   *  6. Smooth liquid dual-lobe GGX specular (broad r=0.18 + silky crest r=0.095 + counter-sky sheen r=0.16), distance-AA & soft-clamped.
   *  7. Organic cellular shore foam lace (tCausticFoam.b) + obstacle/hull contact AO & concentric ripples +
   *     Kelvin 19.5-deg V-wakes + 6 concurrent interactive waves + rain micro-ripples + Three.js fog/tonemapping closure.
   */
  const WATER_PRESETS = Object.freeze({
    creek: Object.freeze({
      shallowColor: 0x0d6470,
      deepColor: 0x041d34,
      sssColor: 0x16a39a,
      bedStyle: 'pebble',
      bedColor: 0x22383e,
      maxDepth: 1.45,
      sigmaExt: [1.15, 0.46, 0.34],
      waveAmp: 0.36,
      normalStrength: 0.66,
      causticStrength: 0.95,
      flowSpeed: 0.72,
      foamStrength: 0.38,
      reflStrength: 0.48,
      isNatural: true,
    }),
    canal: Object.freeze({
      shallowColor: 0x12447c,
      deepColor: 0x051430,
      sssColor: 0x2278b8,
      bedStyle: 'stone',
      bedColor: 0x263242,
      maxDepth: 2.80,
      sigmaExt: [1.10, 0.54, 0.26],
      waveAmp: 0.42,
      normalStrength: 0.62,
      causticStrength: 0.55,
      flowSpeed: 0.34,
      foamStrength: 0.32,
      reflStrength: 0.76,
      isNatural: false,
    }),
    ocean: Object.freeze({
      shallowColor: 0x105d88,
      deepColor: 0x041638,
      sssColor: 0x1aa4b8,
      bedStyle: 'sand',
      bedColor: 0x7c6e58,
      maxDepth: 6.50,
      sigmaExt: [0.72, 0.30, 0.16],
      waveAmp: 1.05,
      normalStrength: 0.86,
      causticStrength: 0.62,
      flowSpeed: 0.52,
      foamStrength: 0.52,
      reflStrength: 0.82,
      isNatural: true,
    }),
    pond: Object.freeze({
      shallowColor: 0x145e62,
      deepColor: 0x072432,
      sssColor: 0x289e8c,
      bedStyle: 'pebble',
      bedColor: 0x2f3e3b,
      maxDepth: 1.85,
      sigmaExt: [1.05, 0.44, 0.36],
      waveAmp: 0.22,
      normalStrength: 0.48,
      causticStrength: 0.82,
      flowSpeed: 0.12,
      foamStrength: 0.24,
      reflStrength: 0.74,
      isNatural: true,
    }),
    fountain: Object.freeze({
      shallowColor: 0x1b74a4,
      deepColor: 0x092c5c,
      sssColor: 0x38b6dc,
      bedStyle: 'mosaic',
      bedColor: 0x4c7492,
      maxDepth: 1.15,
      sigmaExt: [0.88, 0.36, 0.20],
      waveAmp: 0.28,
      normalStrength: 0.58,
      causticStrength: 1.05,
      flowSpeed: 0.42,
      foamStrength: 0.40,
      reflStrength: 0.72,
      isNatural: false,
    }),
    underground: Object.freeze({
      shallowColor: 0x08345e,
      deepColor: 0x020b1c,
      sssColor: 0x1c7cb8,
      bedStyle: 'abyss',
      bedColor: 0x111e30,
      maxDepth: 3.40,
      sigmaExt: [1.25, 0.62, 0.30],
      waveAmp: 0.30,
      normalStrength: 0.56,
      causticStrength: 0.48,
      flowSpeed: 0.38,
      foamStrength: 0.20,
      reflStrength: 0.56,
      isNatural: true,
    }),
    aqueduct: Object.freeze({
      shallowColor: 0x155d8e,
      deepColor: 0x08224a,
      sssColor: 0x2ea2cc,
      bedStyle: 'stone',
      bedColor: 0x3a4d60,
      maxDepth: 1.45,
      sigmaExt: [0.96, 0.42, 0.22],
      waveAmp: 0.38,
      normalStrength: 0.68,
      causticStrength: 0.88,
      flowSpeed: 0.95,
      foamStrength: 0.38,
      reflStrength: 0.70,
      isNatural: false,
    }),
    hotspring: Object.freeze({
      shallowColor: 0x1c7a7c,
      deepColor: 0x0c3d4d,
      sssColor: 0x42bab2,
      bedStyle: 'stone',
      bedColor: 0x43565a,
      maxDepth: 1.55,
      sigmaExt: [0.78, 0.34, 0.28],
      waveAmp: 0.18,
      normalStrength: 0.44,
      causticStrength: 0.72,
      flowSpeed: 0.16,
      foamStrength: 0.28,
      reflStrength: 0.62,
      isNatural: true,
    }),
    glacial: Object.freeze({
      shallowColor: 0x187ea4,
      deepColor: 0x061f48,
      sssColor: 0x3ec0de,
      bedStyle: 'pebble',
      bedColor: 0x3e5568,
      maxDepth: 2.60,
      sigmaExt: [1.12, 0.38, 0.18],
      waveAmp: 0.40,
      normalStrength: 0.64,
      causticStrength: 0.94,
      flowSpeed: 0.48,
      foamStrength: 0.36,
      reflStrength: 0.78,
      isNatural: true,
    }),
  });

  const WATER_BED_STYLE_MAP = Object.freeze({
    pebble: 0,
    sand: 1,
    mosaic: 2,
    stone: 3,
    abyss: 4,
  });

  const WATER_SHAPE_MAP = Object.freeze({
    plane: 0,
    circle: 1,
    ellipse: 2,
    multiellipse: 3,
  });

  /**
   * AAA Real-Time Optical Breeze Canal Water Engine (Plan 2: Witcher 3 / Ghost of Tsushima Optical Mirror)
   * 100% backward compatible with all 14+ scenes & legacy { width, depth, color, deepColor, shallowColor, opacity, moonPath, lanterns/lightPositions, obstacles/boats, tod/sunDir } callers.
   * Features:
   *  1. 4-Wave coprime Gerstner swells (2-Wave SwiftShader LOD) with smooth SDF shoreline damping.
   *  2. Three-layer anisotropic analytic-gradient capillary breeze normals (`valueNoiseGrad`) + distance Specular AA (zero muddy tiled noise).
   *  3. Physical Schlick Fresnel (F0=0.02) + grazing mirror boost + physical sky/cloud/eaves/bank reflection synced to Day / Dusk / Night.
   *  4. Real 3D vertical silk lantern reflection columns (uLanternPos[12]) with multi-frequency breeze slicing & soft shoulder anti-burnout,
   *     plus automatic ambient celestial/shore silk ribbons when no explicit lanterns are supplied.
   *  5. Energy-conserving Beer-Lambert spectral absorption + refracted procedural bed + soft RGB micro-dispersion dual Voronoi caustics + wave-crest SSS.
   *  6. Realistic organic cellular micro-foam along banks/hulls/piles + tapered leaf-boat & obstacle SDF ripples + Kelvin 19.5-deg V-wakes + 6 interactive ripples + rain micro-ripples.
   *  7. Zero MeshPhysicalMaterial.transmission, zero vec2.z swizzles, full Three.js fog / ACESFilmic / sRGB pipeline closure.
   */
  function createWaterPlane(tracker, opts = {}) {
    const safeTracker =
      tracker && typeof tracker.geo === 'function' && typeof tracker.mat === 'function'
        ? tracker
        : createTracker();
    const cfg = opts && typeof opts === 'object' ? opts : {};
    const swMode = resolveIsSoftware();

    // Resolve preset (or gracefully infer one for legacy callers while honoring custom colors)
    const rawPreset = typeof cfg.preset === 'string' ? cfg.preset.trim().toLowerCase() : '';
    const hasExplicitPreset = Boolean(rawPreset && WATER_PRESETS[rawPreset]);
    const legacyW = Number.isFinite(Number(cfg.width)) ? Number(cfg.width) : 30;
    const legacyD = Number.isFinite(Number(cfg.depth)) ? Number(cfg.depth) : 16;
    const inferredPresetKey = hasExplicitPreset
      ? rawPreset
      : (legacyW >= 80 || legacyD >= 36 ? 'ocean' : (Math.min(legacyW, legacyD) <= 10.5 ? 'creek' : 'canal'));
    const presetCfg = WATER_PRESETS[inferredPresetKey] || WATER_PRESETS.canal;

    // Shape & multi-lobe geometry sizing
    const rawShape = typeof cfg.shape === 'string' ? cfg.shape.trim().toLowerCase() : 'plane';
    const shapeId = rawShape in WATER_SHAPE_MAP ? WATER_SHAPE_MAP[rawShape] : 0;

    const MAX_LOBES = 8;
    const MAX_LANTERNS = 12;
    const MAX_OBSTACLES = 16;
    const MAX_BOATS = 6;
    const MAX_WAKES = 6;
    const MAX_RIPPLES = 6;

    const lobeVecs = [];
    for (let i = 0; i < MAX_LOBES; i++) lobeVecs.push(new THREE.Vector4(0, 0, 1, 1));
    let lobeCount = 0;

    let geoWidth = Math.max(0.5, legacyW);
    let geoDepth = Math.max(0.5, legacyD);
    let geoOffsetX = 0;
    let geoOffsetZ = 0;

    if (shapeId === 1) {
      const rad = Number.isFinite(Number(cfg.radius)) && Number(cfg.radius) > 0.1
        ? Number(cfg.radius)
        : Math.max(0.5, Math.min(geoWidth, geoDepth) * 0.5);
      geoWidth = rad * 2.0;
      geoDepth = rad * 2.0;
    } else if (shapeId === 2) {
      if (Number.isFinite(Number(cfg.radius)) && Number(cfg.radius) > 0.1) {
        if (cfg.width === undefined) geoWidth = Number(cfg.radius) * 2.0;
        if (cfg.depth === undefined) geoDepth = Number(cfg.radius) * 2.0;
      }
    } else if (shapeId === 3) {
      const rawLobes = Array.isArray(cfg.lobes) && cfg.lobes.length > 0
        ? cfg.lobes
        : [{ x: 0, z: 0, rx: geoWidth * 0.5, rz: geoDepth * 0.5 }];
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let i = 0; i < rawLobes.length && lobeCount < MAX_LOBES; i++) {
        const lb = rawLobes[i];
        if (!lb || typeof lb !== 'object') continue;
        const lx = Number.isFinite(Number(lb.x)) ? Number(lb.x) : 0;
        const lz = Number.isFinite(Number(lb.z)) ? Number(lb.z) : 0;
        const lrx = Math.max(0.25, Number.isFinite(Number(lb.rx)) ? Number(lb.rx) : (Number(lb.r) || 2.0));
        const lrz = Math.max(0.25, Number.isFinite(Number(lb.rz)) ? Number(lb.rz) : (Number(lb.r) || lrx));
        lobeVecs[lobeCount].set(lx, lz, lrx, lrz);
        lobeCount++;
        if (lx - lrx < minX) minX = lx - lrx;
        if (lx + lrx > maxX) maxX = lx + lrx;
        if (lz - lrz < minZ) minZ = lz - lrz;
        if (lz + lrz > maxZ) maxZ = lz + lrz;
      }
      if (lobeCount === 0) {
        lobeVecs[0].set(0, 0, Math.max(0.5, geoWidth * 0.5), Math.max(0.5, geoDepth * 0.5));
        lobeCount = 1;
        minX = -geoWidth * 0.5;
        maxX = geoWidth * 0.5;
        minZ = -geoDepth * 0.5;
        maxZ = geoDepth * 0.5;
      }
      const pad = 0.35;
      const autoW = Math.max(0.8, (maxX - minX) + pad * 2.0);
      const autoD = Math.max(0.8, (maxZ - minZ) + pad * 2.0);
      geoWidth = cfg.width !== undefined ? Math.max(autoW, Number(cfg.width) || autoW) : autoW;
      geoDepth = cfg.depth !== undefined ? Math.max(autoD, Number(cfg.depth) || autoD) : autoD;
      geoOffsetX = (minX + maxX) * 0.5;
      geoOffsetZ = (minZ + maxZ) * 0.5;
    }

    const segsX = shapeId === 0 ? (swMode ? 64 : 104) : (swMode ? 44 : 64);
    const segsZ = shapeId === 0 ? (swMode ? 32 : 52) : (swMode ? 44 : 64);
    const geo = safeTracker.geo(new THREE.PlaneGeometry(geoWidth, geoDepth, segsX, segsZ));
    geo.rotateX(-Math.PI * 0.5);
    if (geoOffsetX !== 0 || geoOffsetZ !== 0) {
      geo.translate(geoOffsetX, 0, geoOffsetZ);
    }

    // Bank masks (left, right, near, far): native shore control
    const rawBanks = cfg.banks && typeof cfg.banks === 'object' ? cfg.banks : {};
    const defaultFarBank = !(inferredPresetKey === 'ocean' || geoWidth >= 80 || geoDepth >= 36);
    const bankMask = new THREE.Vector4(
      rawBanks.left === undefined ? 1.0 : (rawBanks.left ? 1.0 : 0.0),
      rawBanks.right === undefined ? 1.0 : (rawBanks.right ? 1.0 : 0.0),
      rawBanks.near === undefined ? 1.0 : (rawBanks.near ? 1.0 : 0.0),
      rawBanks.far === undefined ? (defaultFarBank ? 1.0 : 0.0) : (rawBanks.far ? 1.0 : 0.0)
    );

    // Optional world-Z soft fade band [nearStart, nearEnd, farStart, farEnd]
    const hasFadeZ = Array.isArray(cfg.fadeZ) && cfg.fadeZ.length >= 4;
    const fadeZVec = new THREE.Vector4(
      hasFadeZ && Number.isFinite(Number(cfg.fadeZ[0])) ? Number(cfg.fadeZ[0]) : 0,
      hasFadeZ && Number.isFinite(Number(cfg.fadeZ[1])) ? Number(cfg.fadeZ[1]) : 0,
      hasFadeZ && Number.isFinite(Number(cfg.fadeZ[2])) ? Number(cfg.fadeZ[2]) : 0,
      hasFadeZ && Number.isFinite(Number(cfg.fadeZ[3])) ? Number(cfg.fadeZ[3]) : 0
    );

    // Optical & hydrodynamic configuration (supports legacy `color` and `opacity` aliases seamlessly)
    let derivedDeep = presetCfg.deepColor;
    let derivedShallow = presetCfg.shallowColor;
    if (cfg.color !== undefined && cfg.deepColor === undefined && cfg.shallowColor === undefined) {
      const cTmp = new THREE.Color(cfg.color);
      derivedShallow = cTmp.getHex();
      derivedDeep = cTmp.clone().multiplyScalar(0.36).getHex();
    }
    const deepColorVal = cfg.deepColor !== undefined ? cfg.deepColor : derivedDeep;
    const shallowColorVal = cfg.shallowColor !== undefined ? cfg.shallowColor : derivedShallow;
    const opacityScaleVal = Number.isFinite(Number(cfg.opacity))
      ? Math.max(0.08, Math.min(1.0, Number(cfg.opacity)))
      : 1.0;
    const moonPathVal = cfg.moonPath !== undefined ? Boolean(cfg.moonPath) : true;

    let flowDx = 0.28;
    let flowDz = 0.96;
    if (Array.isArray(cfg.flowDir) && cfg.flowDir.length >= 2) {
      const fx = Number(cfg.flowDir[0]);
      const fz = Number(cfg.flowDir[1]);
      if (Number.isFinite(fx) && Number.isFinite(fz)) {
        const fl = Math.hypot(fx, fz);
        if (fl > 1e-4) {
          flowDx = fx / fl;
          flowDz = fz / fl;
        }
      }
    }
    const flowSpeedVal = Number.isFinite(Number(cfg.flowSpeed))
      ? Math.max(0.0, Number(cfg.flowSpeed))
      : presetCfg.flowSpeed;
    const maxDepthVal = Number.isFinite(Number(cfg.maxDepth))
      ? Math.max(0.25, Number(cfg.maxDepth))
      : presetCfg.maxDepth;
    const rawBedStyle = typeof cfg.bedStyle === 'string' ? cfg.bedStyle.trim().toLowerCase() : presetCfg.bedStyle;
    const bedStyleId = rawBedStyle in WATER_BED_STYLE_MAP ? WATER_BED_STYLE_MAP[rawBedStyle] : 0;
    const bedColorVal = cfg.bedColor !== undefined ? cfg.bedColor : presetCfg.bedColor;
    const waveAmpVal = Number.isFinite(Number(cfg.waveAmp))
      ? Math.max(0.0, Number(cfg.waveAmp))
      : presetCfg.waveAmp;

    // Fetch singleton offline water maps (preserved for legacy uniform inspection compatibility)
    let wMaps = null;
    if (worldTex && typeof worldTex.waterMaps === 'function') {
      try {
        wMaps = worldTex.waterMaps();
      } catch (_) {
        wMaps = null;
      }
    }
    if (!wMaps || !wMaps.normalA || !wMaps.normalB || !wMaps.causticFoam) {
      const makeFallbackDT = (rgba) => {
        const dt = new THREE.DataTexture(new Uint8Array(rgba), 1, 1, THREE.RGBAFormat);
        dt.wrapS = THREE.RepeatWrapping;
        dt.wrapT = THREE.RepeatWrapping;
        if ('NoColorSpace' in THREE) dt.colorSpace = THREE.NoColorSpace;
        dt.needsUpdate = true;
        return typeof safeTracker.tex === 'function' ? safeTracker.tex(dt) : dt;
      };
      const fbNorm = makeFallbackDT([128, 128, 255, 255]);
      const fbCF = makeFallbackDT([92, 92, 128, 168]);
      wMaps = { normalA: fbNorm, normalB: fbNorm, causticFoam: fbCF };
    }

    // Dynamic uniform arrays
    const lanternPosArr = [];
    const lanternColArr = [];
    for (let i = 0; i < MAX_LANTERNS; i++) {
      lanternPosArr.push(new THREE.Vector4(0, 0, 0, 0));
      lanternColArr.push(new THREE.Color(0xff9c38));
    }
    const obstacleArr = [];
    for (let i = 0; i < MAX_OBSTACLES; i++) {
      obstacleArr.push(new THREE.Vector4(0, 0, 0, 0));
    }
    const boatVecArr = [];
    const boatBeamArr = [];
    for (let i = 0; i < MAX_BOATS; i++) {
      boatVecArr.push(new THREE.Vector4(0, 0, 0, 0.75));
      boatBeamArr.push(0.24);
    }
    const wakePosArr = [];
    const wakeSpeedArr = [];
    for (let i = 0; i < MAX_WAKES; i++) {
      wakePosArr.push(new THREE.Vector4(0, 0, 0, 1));
      wakeSpeedArr.push(0.0);
    }
    const rippleArr = [];
    for (let i = 0; i < MAX_RIPPLES; i++) {
      rippleArr.push(new THREE.Vector4(0, 0, -99.0, 0.0));
    }

    const fogUniforms = THREE.UniformsUtils && THREE.UniformsLib && THREE.UniformsLib.fog
      ? THREE.UniformsUtils.clone(THREE.UniformsLib.fog)
      : {
          fogDensity: { value: 0.00025 },
          fogNear: { value: 1 },
          fogFar: { value: 2000 },
          fogColor: { value: new THREE.Color(0x000000) },
        };

    const mat = safeTracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: true,
      uniforms: Object.assign(fogUniforms, {
        uTime: { value: 0.0 },
        uSize: { value: new THREE.Vector2(geoWidth, geoDepth) },
        uShape: { value: shapeId },
        uBankMask: { value: bankMask },
        uLobeCount: { value: lobeCount },
        uLobes: { value: lobeVecs },
        uFadeZ: { value: fadeZVec },
        uFadeZEnabled: { value: hasFadeZ ? 1.0 : 0.0 },
        uOpacityScale: { value: opacityScaleVal },

        tNormalA: { value: wMaps.normalA },
        tNormalB: { value: wMaps.normalB },
        tCausticFoam: { value: wMaps.causticFoam },

        uDeepColor: { value: new THREE.Color(deepColorVal) },
        uShallowColor: { value: new THREE.Color(shallowColorVal) },
        uSssColor: { value: new THREE.Color(presetCfg.sssColor) },
        uBedColor: { value: new THREE.Color(bedColorVal) },
        uSigmaExt: { value: new THREE.Vector3(presetCfg.sigmaExt[0], presetCfg.sigmaExt[1], presetCfg.sigmaExt[2]) },
        uMaxDepth: { value: maxDepthVal },
        uBedStyle: { value: bedStyleId },
        uWaveAmp: { value: waveAmpVal },
        uNormalStrength: { value: presetCfg.normalStrength },
        uCausticStrength: { value: presetCfg.causticStrength },
        uFoamStrength: { value: presetCfg.foamStrength },
        uReflStrength: { value: presetCfg.reflStrength },
        uIsNatural: { value: presetCfg.isNatural ? 1.0 : 0.0 },
        uFlowDir: { value: new THREE.Vector2(flowDx, flowDz) },
        uFlowSpeed: { value: flowSpeedVal },

        // Plan 2 Optical Sky & Atmospheric Mirror Palette (synchronized by update() across Day/Dusk/Night)
        uSkyZenith: { value: new THREE.Color(0x216bc4) },
        uSkyMid: { value: new THREE.Color(0x5faee8) },
        uSkyHorizon: { value: new THREE.Color(0xdaf0ff) },
        uSkyGlow: { value: new THREE.Color(0xfff5d8) },
        uCloudCol: { value: new THREE.Color(0xffffff) },

        // Legacy color uniforms preserved for 100% backward compatibility
        uReflectColor: { value: new THREE.Color(0xffe8c2) },
        uSkyTint: { value: new THREE.Color(0x4b7cb8) },
        uHorizonTint: { value: new THREE.Color(0x8eb8df) },
        uWarmGlowColor: { value: new THREE.Color(0xff9c38) },
        uRippleColor: { value: new THREE.Color(0xdcf0ff) },
        uSunDir: { value: new THREE.Vector3(-0.38, 0.62, -0.68).normalize() },

        uSun: { value: 1.0 },
        uDusk: { value: 0.0 },
        uNight: { value: 0.0 },
        uRain: { value: 0.0 },
        uWind: { value: 0.25 },
        uMoonPath: { value: moonPathVal ? 1.0 : 0.0 },
        uIsSW: { value: swMode ? 1.0 : 0.0 },

        uLanternCount: { value: 0 },
        uLanternPos: { value: lanternPosArr },
        uLanternCol: { value: lanternColArr },
        uObstacleCount: { value: 0 },
        uObstacles: { value: obstacleArr },
        uBoatCount: { value: 0 },
        uBoats: { value: boatVecArr },
        uBoatBeam: { value: boatBeamArr },
        uWakeCount: { value: 0 },
        uWakePos: { value: wakePosArr },
        uWakeSpeed: { value: wakeSpeedArr },
        uRipples: { value: rippleArr },
      }),
      vertexShader: /* glsl */ `
        #include <fog_pars_vertex>
        uniform float uTime;
        uniform vec2 uSize;
        uniform int uShape;
        uniform vec4 uBankMask;
        uniform int uLobeCount;
        uniform vec4 uLobes[8];
        uniform vec2 uFlowDir;
        uniform float uFlowSpeed;
        uniform float uWaveAmp;
        uniform float uMaxDepth;
        uniform float uWind;
        uniform float uIsSW;

        varying vec2 vUv;
        varying vec2 vLocalXZ;
        varying vec3 vWorldPos;
        varying float vWave;
        varying vec3 vGerstnerN;

        float sdEllipseApprox(vec2 p, vec2 r) {
          vec2 sr = max(r, vec2(0.05));
          float k0 = length(p / sr);
          float k1 = length(p / (sr * sr));
          return k0 * (k0 - 1.0) / max(k1, 1e-4);
        }

        float sminPoly(float a, float b, float k) {
          float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
          return mix(b, a, h) - k * h * (1.0 - h);
        }

        float evalEdgeDistVert(vec2 p, vec2 uvCoord) {
          if (uShape == 0) {
            float dL = uBankMask.x > 0.5 ? uvCoord.x * uSize.x : 999.0;
            float dR = uBankMask.y > 0.5 ? (1.0 - uvCoord.x) * uSize.x : 999.0;
            float dNear = uBankMask.z > 0.5 ? uvCoord.y * uSize.y : 999.0;
            float dFar = uBankMask.w > 0.5 ? (1.0 - uvCoord.y) * uSize.y : 999.0;
            return min(min(dL, dR), min(dNear, dFar));
          } else if (uShape == 1) {
            float rad = min(uSize.x, uSize.y) * 0.5;
            return max(0.0, rad - length(p));
          } else if (uShape == 2) {
            float sdf = sdEllipseApprox(p, uSize * 0.5);
            return max(0.0, -sdf);
          } else {
            float d = 999.0;
            for (int i = 0; i < 8; i++) {
              if (i >= uLobeCount) break;
              vec4 lb = uLobes[i];
              float di = sdEllipseApprox(p - lb.xy, lb.zw);
              d = (i == 0) ? di : sminPoly(d, di, 0.45);
            }
            return max(0.0, -d);
          }
        }

        void addGerstnerWave(
          vec2 posXZ,
          vec2 dir,
          float wavelength,
          float steepness,
          float amp,
          float phaseSpeed,
          float t,
          float damp,
          inout vec3 disp,
          inout vec3 tangent,
          inout vec3 binormal
        ) {
          float k = 6.2831853 / max(wavelength, 0.25);
          float a = amp * damp;
          float q = min(steepness, 0.34 / max(k * a * 4.0, 0.001));
          float f = k * dot(dir, posXZ) - phaseSpeed * t;
          float cf = cos(f);
          float sf = sin(f);
          disp.x += dir.x * (q * a * cf);
          disp.z += dir.y * (q * a * cf);
          disp.y += a * sf;

          float wa = k * a;
          tangent += vec3(
            -dir.x * dir.x * q * wa * sf,
            dir.x * wa * cf,
            -dir.x * dir.y * q * wa * sf
          );
          binormal += vec3(
            -dir.x * dir.y * q * wa * sf,
            dir.y * wa * cf,
            -dir.y * dir.y * q * wa * sf
          );
        }

        void main() {
          vUv = uv;
          vec3 p = position;
          vLocalXZ = p.xz;

          float edgeDist = evalEdgeDistVert(p.xz, uv);
          float shoreDamp = smoothstep(0.02, clamp(uMaxDepth * 0.65, 0.32, 1.65), edgeDist);
          float sizeScale = clamp(min(uSize.x, uSize.y) / 12.0, 0.30, 1.18);
          float ampScale = max(0.0, uWaveAmp) * sizeScale * (1.0 + uWind * 0.40);
          float t = uTime * (0.82 + uFlowSpeed * 0.52);

          vec2 fDir = normalize(uFlowDir + vec2(1e-5, 0.0));
          vec2 d1 = normalize(vec2(fDir.x * 0.94 - fDir.y * 0.34, fDir.x * 0.34 + fDir.y * 0.94));
          vec2 d2 = normalize(vec2(fDir.x * 0.76 + fDir.y * 0.65, -fDir.x * 0.65 + fDir.y * 0.76));
          vec2 d3 = normalize(vec2(-fDir.x * 0.42 - fDir.y * 0.91, fDir.x * 0.91 - fDir.y * 0.42));
          vec2 d4 = normalize(vec2(fDir.x * 0.98 + fDir.y * 0.18, -fDir.x * 0.18 + fDir.y * 0.98));

          vec3 disp = vec3(0.0);
          vec3 tangent = vec3(1.0, 0.0, 0.0);
          vec3 binormal = vec3(0.0, 0.0, 1.0);

          vec4 wpBase = modelMatrix * vec4(p, 1.0);
          vec2 wXZ = wpBase.xz;

          // Plan 2 gentle multi-directional optical breeze swells (never spiky, zero bank seam clipping)
          addGerstnerWave(wXZ, d1, 3.80, 0.22, 0.024 * ampScale, 1.45, t, shoreDamp, disp, tangent, binormal);
          addGerstnerWave(wXZ, d2, 2.68, 0.18, 0.015 * ampScale, 1.82, t, shoreDamp, disp, tangent, binormal);
          if (uIsSW < 0.5) {
            addGerstnerWave(wXZ, d3, 2.02, 0.14, 0.009 * ampScale, 2.15, t, shoreDamp, disp, tangent, binormal);
            addGerstnerWave(wXZ, d4, 1.42, 0.10, 0.006 * ampScale, 2.65, t, shoreDamp, disp, tangent, binormal);
          }

          p += disp;
          vWave = disp.y;
          vec3 gN = cross(binormal, tangent);
          float gLen = length(gN);
          vGerstnerN = gLen > 1e-5 ? (gN / gLen) : vec3(0.0, 1.0, 0.0);

          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          vec4 mvPosition = viewMatrix * wp;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        #include <fog_pars_fragment>
        uniform float uTime;
        uniform vec2 uSize;
        uniform int uShape;
        uniform vec4 uBankMask;
        uniform int uLobeCount;
        uniform vec4 uLobes[8];
        uniform vec4 uFadeZ;
        uniform float uFadeZEnabled;
        uniform float uOpacityScale;

        uniform sampler2D tNormalA;
        uniform sampler2D tNormalB;
        uniform sampler2D tCausticFoam;

        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uSssColor;
        uniform vec3 uBedColor;
        uniform vec3 uSigmaExt;
        uniform float uMaxDepth;
        uniform int uBedStyle;
        uniform float uNormalStrength;
        uniform float uCausticStrength;
        uniform float uFoamStrength;
        uniform float uReflStrength;
        uniform float uIsNatural;
        uniform vec2 uFlowDir;
        uniform float uFlowSpeed;

        uniform vec3 uSkyZenith;
        uniform vec3 uSkyMid;
        uniform vec3 uSkyHorizon;
        uniform vec3 uSkyGlow;
        uniform vec3 uCloudCol;

        uniform vec3 uReflectColor;
        uniform vec3 uSkyTint;
        uniform vec3 uHorizonTint;
        uniform vec3 uWarmGlowColor;
        uniform vec3 uRippleColor;
        uniform vec3 uSunDir;

        uniform float uSun;
        uniform float uDusk;
        uniform float uNight;
        uniform float uRain;
        uniform float uWind;
        uniform float uMoonPath;
        uniform float uIsSW;

        uniform int uLanternCount;
        uniform vec4 uLanternPos[12];
        uniform vec3 uLanternCol[12];
        uniform int uObstacleCount;
        uniform vec4 uObstacles[16];
        uniform int uBoatCount;
        uniform vec4 uBoats[6];
        uniform float uBoatBeam[6];
        uniform int uWakeCount;
        uniform vec4 uWakePos[6];
        uniform float uWakeSpeed[6];
        uniform vec4 uRipples[6];

        varying vec2 vUv;
        varying vec2 vLocalXZ;
        varying vec3 vWorldPos;
        varying float vWave;
        varying vec3 vGerstnerN;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        vec2 hash22(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.xx + p3.yz) * p3.zy);
        }

        // Exact C2 quintic analytic-derivative value noise: returns vec3(value, dVal/dx, dVal/dy)
        vec3 valueNoiseGrad(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
          vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);

          float a = hash21(i + vec2(0.0, 0.0));
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));

          float k0 = a;
          float k1 = b - a;
          float k2 = c - a;
          float k3 = a - b - c + d;

          float val = k0 + k1 * u.x + k2 * u.y + k3 * u.x * u.y;
          vec2 grad = du * vec2(k1 + k3 * u.y, k2 + k3 * u.x);
          return vec3(val, grad.x, grad.y);
        }

        // True fluid filament Voronoi caustic ridges (F2 - F1 edge metric, sharp silky web)
        float voronoiCausticEdge(vec2 p, float t, float speed, float sharpness) {
          vec2 n = floor(p);
          vec2 f = fract(p);
          float md1 = 8.0;
          float md2 = 8.0;

          for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
              vec2 g = vec2(float(i), float(j));
              vec2 o = hash22(n + g);
              o = 0.5 + 0.44 * sin(t * speed + 6.28318 * o);
              vec2 r = g + o - f;
              float d = dot(r, r);
              if (d < md1) {
                md2 = md1;
                md1 = d;
              } else if (d < md2) {
                md2 = d;
              }
            }
          }
          float edge = sqrt(max(md2, 1e-5)) - sqrt(max(md1, 1e-5));
          return exp(-edge * sharpness);
        }

        // Counter-rotating dual Voronoi caustic net (returns vec2(mainNet, fineNet))
        vec2 evalDualCausticNet(vec2 xz, float t, float scale, float speed, float sharpness) {
          mat2 rot37 = mat2(0.7986, -0.6018, 0.6018, 0.7986);
          vec2 driftA = vec2(-t * 0.24, t * 0.08);
          vec2 driftB = vec2(t * 0.18, t * 0.14);
          vec2 warp = vec2(
            sin(xz.y * 1.4 + t * 1.2) * 0.12,
            cos(xz.x * 1.3 - t * 1.1) * 0.12
          );
          float cA = voronoiCausticEdge((xz + warp) * scale + driftA, t, speed, sharpness);
          float cB = voronoiCausticEdge((rot37 * (xz - warp * 0.7)) * (scale * 1.28) + driftB, t * 1.12, speed * 0.92, sharpness * 1.08);
          float mainNet = clamp(max(cA, cB * 0.92) * 0.68 + (cA * cB) * 1.55, 0.0, 1.45);
          float fineNet = clamp(cB * 0.85 + pow(cA * cB, 0.8) * 1.1, 0.0, 1.35);
          return vec2(mainNet, fineNet);
        }

        // Physical atmospheric sky dome & drifting clouds synced across Day / Dusk / Night
        vec3 evalSkyColor(
          vec3 dir,
          vec3 sunDir,
          vec3 skyZenith,
          vec3 skyMid,
          vec3 skyHorizon,
          vec3 skyGlow,
          vec3 cloudCol,
          float t,
          float isDay,
          float nightF
        ) {
          vec3 d = normalize(dir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(skyHorizon, skyMid, smoothstep(0.0, 0.28, h));
          col = mix(col, skyZenith, smoothstep(0.20, 0.82, h));

          // Solar / lunar Mie atmospheric glow & core
          float sunDot = max(dot(d, normalize(sunDir)), 0.0);
          float haloPow = mix(6.5, 10.0, isDay);
          float haloAmt = mix(0.56, 0.36, isDay) * mix(1.0, 0.58, nightF);
          float sunHalo = pow(sunDot, haloPow) * haloAmt;
          float sunCore = pow(sunDot, 120.0) * mix(1.15, 1.40, isDay) * mix(1.0, 0.72, nightF);
          col += skyGlow * (sunHalo * (1.0 - smoothstep(0.32, 0.85, h) * 0.55) + sunCore);

          // Painterly drifting cloud layer
          if (d.y > 0.015) {
            vec2 cUv = d.xz / (d.y + 0.24) * 0.65 + vec2(t * 0.014, -t * 0.005);
            float n1 = valueNoiseGrad(cUv * 1.6).x;
            float n2 = valueNoiseGrad(cUv * 3.4 + vec2(3.1, -1.7)).x;
            float cMask = smoothstep(0.46, 0.82, n1 * 0.65 + n2 * 0.35);
            float cBand = smoothstep(0.02, 0.22, d.y) * (1.0 - smoothstep(0.55, 0.92, d.y));
            vec3 litCloud = mix(cloudCol, skyGlow, pow(sunDot, 3.0) * 0.50);
            col = mix(col, litCloud, cMask * cBand * mix(0.42, 0.38, isDay) * mix(1.0, 0.38, nightF));
          }
          return col;
        }

        // Architectural eaves, warm dusk windows & shoreline tree-line mirror reflection band
        vec3 evalOpticalReflection(vec3 wPos, vec3 R, float t, float isDay, float duskF, float nightF) {
          vec3 env = evalSkyColor(
            vec3(R.x, max(R.y, 0.005), R.z),
            uSunDir, uSkyZenith, uSkyMid, uSkyHorizon, uSkyGlow, uCloudCol, t, isDay, nightF
          );

          // Low grazing angle architectural / shore silhouette band (R.y in [0.0, 0.30])
          float rUp = clamp(R.y, 0.0, 1.0);
          float az = atan(R.z, R.x);
          float lowBand = 1.0 - smoothstep(0.05, 0.28, rUp);
          if (lowBand > 0.002) {
            float roofProfile = 0.14 + 0.09 * valueNoiseGrad(vec2(az * 3.2 + wPos.x * 0.06, 1.7)).x;
            float silMask = smoothstep(roofProfile + 0.04, roofProfile - 0.03, rUp);
            if (uIsNatural < 0.5) {
              // Medieval eaves, quay stone & cozy dusk/night warm window reflections
              vec3 eavesCol = mix(
                mix(vec3(0.11, 0.14, 0.23), vec3(0.24, 0.29, 0.38), isDay),
                vec3(0.04, 0.07, 0.14),
                nightF
              );
              float winWaveX = sin(az * 24.0 + wPos.x * 0.45);
              float winWaveY = smoothstep(0.03, 0.07, rUp) * smoothstep(0.16, 0.11, rUp);
              float warmWinMask = smoothstep(0.62, 0.88, winWaveX) * winWaveY * clamp(duskF * 0.85 + nightF * 0.95, 0.0, 1.0);
              vec3 winCol = mix(vec3(1.15, 0.58, 0.20), vec3(1.25, 0.72, 0.28), nightF);
              vec3 archCol = mix(eavesCol, winCol, warmWinMask * 0.75);
              env = mix(env, archCol, silMask * 0.68);
            } else {
              // Natural shore & wooded tree-line reflection silhouette
              vec3 shoreCol = mix(
                mix(vec3(0.07, 0.15, 0.15), vec3(0.16, 0.29, 0.24), isDay),
                vec3(0.03, 0.07, 0.12),
                nightF
              );
              env = mix(env, shoreCol, silMask * 0.58);
            }
          }
          return env;
        }

        // Tapered leaf-boat SDF (returns vec3(dist, normalWorldX, normalWorldZ))
        vec3 evalLeafBoatSDF(vec2 wXZ, vec4 boat, float beam) {
          vec2 rel = wXZ - boat.xy;
          float cy = cos(boat.z);
          float sy = sin(boat.z);
          vec2 loc = vec2(rel.x * cy - rel.y * sy, rel.x * sy + rel.y * cy);
          float halfLen = max(0.15, boat.w);
          float nx = clamp(loc.x / halfLen, -1.0, 1.0);
          float taper = mix(0.28, 1.0, sqrt(max(0.0, 1.0 - nx * nx * 0.88)));
          float effBeam = max(0.06, beam * taper);
          vec2 q = vec2(loc.x / halfLen, loc.y / effBeam);
          float qLen = length(q);
          float scaleApprox = mix(effBeam, halfLen, abs(q.x) / max(qLen, 1e-4));
          float dist = (qLen - 1.0) * scaleApprox;

          vec2 gradLoc = vec2(q.x / halfLen, q.y / effBeam);
          float gLen = length(gradLoc);
          vec2 nLoc = gLen > 1e-4 ? (gradLoc / gLen) : vec2(0.0, 1.0);
          vec2 nWorld = vec2(nLoc.x * cy + nLoc.y * sy, -nLoc.x * sy + nLoc.y * cy);
          return vec3(dist, nWorld.x, nWorld.y);
        }

        float safeFadeBand(float z, float zeroEdge, float oneEdge) {
          float span = oneEdge - zeroEdge;
          if (abs(span) < 1e-4) return 1.0;
          return smoothstep(0.0, 1.0, clamp((z - zeroEdge) / span, 0.0, 1.0));
        }

        float sdEllipseApprox(vec2 p, vec2 r) {
          vec2 sr = max(r, vec2(0.05));
          float k0 = length(p / sr);
          float k1 = length(p / (sr * sr));
          return k0 * (k0 - 1.0) / max(k1, 1e-4);
        }

        float sminPoly(float a, float b, float k) {
          float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
          return mix(b, a, h) - k * h * (1.0 - h);
        }

        float ggxDist(float ndoth, float rough) {
          float a = rough * rough;
          float a2 = a * a;
          float d = (ndoth * ndoth) * (a2 - 1.0) + 1.0;
          return a2 / max(3.14159265 * d * d, 1e-4);
        }

        vec3 evalProceduralBed(vec2 bedXZ, int style, vec3 baseCol) {
          if (style == 0) {
            // Pebble creek / pond bed (Voronoi rounded stones + warm/cool mineral variation)
            vec2 g = bedXZ * 3.1;
            vec2 id = floor(g);
            vec2 gv = fract(g);
            float d1 = 8.0;
            float stoneId = 0.0;
            for (int oy = -1; oy <= 1; oy++) {
              for (int ox = -1; ox <= 1; ox++) {
                vec2 nb = vec2(float(ox), float(oy));
                vec2 cid = id + nb;
                vec2 rnd = hash22(cid);
                vec2 diff = nb + 0.18 + rnd * 0.64 - gv;
                float d = dot(diff, diff);
                if (d < d1) {
                  d1 = d;
                  stoneId = hash21(cid + vec2(41.1, 13.7));
                }
              }
            }
            float r = sqrt(d1);
            float stoneBody = smoothstep(0.62, 0.34, r);
            float tone = 0.74 + 0.54 * stoneId;
            vec3 pebbleTint = mix(vec3(0.84, 0.90, 0.96), vec3(1.12, 1.04, 0.92), stoneId);
            float micro = valueNoiseGrad(bedXZ * 11.0).x * 0.14;
            return baseCol * pebbleTint * tone * (0.50 + 0.54 * stoneBody + micro);
          } else if (style == 1) {
            // Rippled coastal river/ocean sand bed
            float rip1 = sin(bedXZ.x * 5.2 + bedXZ.y * 2.1 + valueNoiseGrad(bedXZ * 1.4).x * 2.4) * 0.5 + 0.5;
            float rip2 = sin(bedXZ.x * 11.0 - bedXZ.y * 6.5) * 0.5 + 0.5;
            float grit = valueNoiseGrad(bedXZ * 18.0).x;
            return baseCol * (0.76 + 0.24 * rip1 + 0.08 * rip2 + (grit - 0.5) * 0.14);
          } else if (style == 2) {
            // Porcelain-white, royal-blue & champagne-gold courtyard fountain mosaic
            vec2 tile = bedXZ * 3.6;
            vec2 tid = floor(tile);
            vec2 tf = fract(tile);
            vec2 groutD = min(tf, 1.0 - tf);
            float grout = smoothstep(0.035, 0.095, min(groutD.x, groutD.y));
            float checker = mod(tid.x + tid.y, 2.0);
            float ring = smoothstep(0.32, 0.38, abs(fract(length(bedXZ) * 0.65) - 0.5));
            vec3 porcelain = vec3(0.84, 0.92, 0.98);
            vec3 royal = mix(baseCol, vec3(0.18, 0.42, 0.78), 0.55);
            vec3 gold = vec3(0.86, 0.74, 0.46);
            vec3 tileCol = mix(royal, porcelain, checker * 0.72 + 0.15);
            tileCol = mix(gold, tileCol, ring);
            float varT = 0.92 + 0.16 * hash21(tid);
            return tileCol * varT * mix(0.42, 1.0, grout);
          } else if (style == 3) {
            // Cut ashlar canal / aqueduct / hotspring stone floor
            vec2 st = vec2(bedXZ.x * 1.45, bedXZ.y * 2.25);
            float row = floor(st.y);
            st.x += mod(row, 2.0) * 0.5;
            vec2 sid = floor(st);
            vec2 sf = fract(st);
            float seam = smoothstep(0.028, 0.08, min(min(sf.x, 1.0 - sf.x), min(sf.y, 1.0 - sf.y)));
            float grain = valueNoiseGrad(bedXZ * 6.5).x;
            float blockTone = 0.80 + 0.34 * hash21(sid);
            return baseCol * blockTone * (0.85 + 0.28 * grain) * mix(0.45, 1.0, seam);
          } else {
            // Abyssal cavern stone & faint cold mineral veins
            float n1 = valueNoiseGrad(bedXZ * 0.9).x;
            float n2 = valueNoiseGrad(bedXZ * 2.8 + vec2(4.2, -3.1)).x;
            float vein = pow(clamp(1.0 - abs(n2 * 2.0 - 1.0), 0.0, 1.0), 4.0);
            return baseCol * (0.62 + 0.55 * n1) + vec3(0.04, 0.16, 0.28) * vein;
          }
        }

        void main() {
          float t = uTime;
          vec2 wXZ = vWorldPos.xz;
          float camDist = length(cameraPosition - vWorldPos);
          float distAA = 1.0 / (1.0 + camDist * 0.052);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);
          float isDay = clamp(uSun * (1.0 - uDusk * 0.75) * (1.0 - uNight), 0.0, 1.0);

          // 1. Shape SDF & native bank-mask shoreline distance + world-Z soft fade
          float edgeDist = 999.0;
          float shapeAlpha = 1.0;
          if (uShape == 0) {
            float dL = uBankMask.x > 0.5 ? vUv.x * uSize.x : 999.0;
            float dR = uBankMask.y > 0.5 ? (1.0 - vUv.x) * uSize.x : 999.0;
            float dNear = uBankMask.z > 0.5 ? vUv.y * uSize.y : 999.0;
            float dFar = uBankMask.w > 0.5 ? (1.0 - vUv.y) * uSize.y : 999.0;
            edgeDist = min(min(dL, dR), min(dNear, dFar));
          } else if (uShape == 1) {
            float rad = min(uSize.x, uSize.y) * 0.5;
            float sdf = length(vLocalXZ) - rad;
            if (sdf > 0.04) discard;
            shapeAlpha = 1.0 - smoothstep(-0.07, 0.025, sdf);
            edgeDist = max(0.0, -sdf);
          } else if (uShape == 2) {
            float sdf = sdEllipseApprox(vLocalXZ, uSize * 0.5);
            if (sdf > 0.04) discard;
            shapeAlpha = 1.0 - smoothstep(-0.07, 0.025, sdf);
            edgeDist = max(0.0, -sdf);
          } else {
            float sdf = 999.0;
            for (int i = 0; i < 8; i++) {
              if (i >= uLobeCount) break;
              vec4 lb = uLobes[i];
              float di = sdEllipseApprox(vLocalXZ - lb.xy, lb.zw);
              sdf = (i == 0) ? di : sminPoly(sdf, di, 0.45);
            }
            if (sdf > 0.04) discard;
            shapeAlpha = 1.0 - smoothstep(-0.07, 0.025, sdf);
            edgeDist = max(0.0, -sdf);
          }

          float zFade = 1.0;
          if (uFadeZEnabled > 0.5) {
            zFade = safeFadeBand(vWorldPos.z, uFadeZ.x, uFadeZ.y) * safeFadeBand(vWorldPos.z, uFadeZ.w, uFadeZ.z);
            if (zFade < 0.002) discard;
          }

          // 2. Dynamic interactions: obstacles/piers, oriented leaf-boats, Kelvin V-wakes, 6 ripples & rain
          vec2 dynSlope = vec2(0.0);
          float obsAO = 1.0;
          float obsFoam = 0.0;
          float boatRingLine = 0.0;
          float obsShallowMul = 1.0;
          vec2 flowFwd = normalize(uFlowDir + vec2(1e-5, 0.0));
          vec2 flowPerp = vec2(-flowFwd.y, flowFwd.x);

          for (int i = 0; i < 16; i++) {
            if (i >= uObstacleCount) break;
            vec4 ob = uObstacles[i];
            float obR = max(0.08, ob.z);
            vec2 dv = wXZ - ob.xy;
            float distC = length(dv);
            float isHull = step(0.5, ob.w);
            float dEdge = distC - obR;
            vec2 radDir = dv / max(distC, 1e-4);

            if (isHull > 0.5) {
              vec2 hLocal = vec2(dot(dv, flowFwd), dot(dv, flowPerp));
              float halfLen = obR * 1.85;
              float nx = clamp(hLocal.x / max(halfLen, 0.1), -1.0, 1.0);
              float taper = mix(0.32, 1.0, sqrt(max(0.0, 1.0 - nx * nx * 0.85)));
              vec2 hRad = vec2(halfLen, max(0.07, obR * 0.62 * taper));
              dEdge = sdEllipseApprox(hLocal, hRad);
              vec2 gradL = hLocal / max(hRad * hRad, vec2(1e-4));
              float gLen = length(gradL);
              vec2 dirL = gLen > 1e-4 ? (gradL / gLen) : vec2(0.0, 1.0);
              radDir = normalize(flowFwd * dirL.x + flowPerp * dirL.y);
            }

            float aoRange = mix(0.16, 0.20, isHull);
            float aoDepth = mix(0.30, 0.44, isHull);
            float aoMask = 1.0 - smoothstep(-0.08, aoRange, dEdge);
            obsAO *= (1.0 - aoMask * aoDepth);
            obsShallowMul = min(obsShallowMul, mix(0.48, 1.0, smoothstep(0.0, 0.50, max(0.0, dEdge))));

            float microWiggle = (valueNoiseGrad(wXZ * 8.5 + vec2(t * 0.6, -t * 0.4)).x - 0.5) * 0.020;
            float dF = dEdge + microWiggle;
            float collar = exp(-max(0.0, dF) * mix(30.0, 32.0, isHull)) * smoothstep(-0.03, 0.015, dF);
            obsFoam = max(obsFoam, collar * mix(0.75, 0.92, isHull));

            if (dEdge > -0.02 && dEdge < 1.05) {
              float ringEnv = exp(-max(0.0, dEdge) * 2.55) * smoothstep(-0.015, 0.045, dEdge) * (1.0 - smoothstep(0.80, 1.05, dEdge));
              float ph = dEdge * 20.5 - t * mix(2.9, 3.2, isHull) + float(i) * 1.1;
              dynSlope += radDir * cos(ph) * ringEnv * mix(0.14, 0.24, isHull);
              float crestPeak = smoothstep(0.68, 0.96, sin(ph));
              boatRingLine = max(boatRingLine, crestPeak * ringEnv * mix(0.55, 0.85, isHull));
            }
          }

          // Optional explicit oriented leaf-boats (boats / setBoats)
          for (int i = 0; i < 6; i++) {
            if (i >= uBoatCount) break;
            vec3 bSdf = evalLeafBoatSDF(wXZ, uBoats[i], max(0.08, uBoatBeam[i]));
            float dB = bSdf.x;
            vec2 nB = bSdf.yz;
            float shMask = 1.0 - smoothstep(-0.08, 0.14, dB);
            obsAO *= mix(1.0, 0.56, shMask);
            float microWiggle = (valueNoiseGrad(wXZ * 8.5 + vec2(t * 0.6, -t * 0.4)).x - 0.5) * 0.018;
            float collar = exp(-max(0.0, dB + microWiggle) * 34.0) * smoothstep(-0.03, 0.012, dB + microWiggle);
            obsFoam = max(obsFoam, collar);
            if (dB > -0.02 && dB < 1.15) {
              float env = exp(-max(0.0, dB) * 2.55) * smoothstep(-0.015, 0.045, dB) * (1.0 - smoothstep(0.85, 1.15, dB));
              float phase = dB * 21.0 - t * 3.1 + float(i) * 1.4;
              dynSlope += nB * cos(phase) * env * 0.24;
              float crestPeak = smoothstep(0.68, 0.96, sin(phase));
              float fineSecond = smoothstep(0.76, 0.98, sin(dB * 34.0 - t * 4.2 + float(i) * 2.1)) * 0.55;
              boatRingLine = max(boatRingLine, (crestPeak + fineSecond) * env);
            }
          }

          // Compact Kelvin 19.5-deg V-wake behind sailing vessels
          float wakeFoam = 0.0;
          for (int i = 0; i < 6; i++) {
            if (i >= uWakeCount) break;
            float spd = uWakeSpeed[i];
            if (spd <= 0.01) continue;
            vec4 wk = uWakePos[i];
            vec2 fwd = normalize(wk.zw + vec2(1e-5, 0.0));
            vec2 perp = vec2(-fwd.y, fwd.x);
            vec2 rel = wXZ - wk.xy;
            float behind = -dot(rel, fwd);
            float sideSigned = dot(rel, perp);
            float side = abs(sideSigned);
            float spdNorm = clamp(spd * 0.45, 0.15, 1.25);
            float maxWakeLen = min(7.2, 1.6 + spd * 4.2);
            if (behind > -0.35 && behind < maxWakeLen) {
              float endTaper = 1.0 - smoothstep(maxWakeLen * 0.65, maxWakeLen, behind);
              float longFade = smoothstep(-0.35, 0.22, behind) * exp(-max(0.0, behind) * 0.42) * endTaper;
              float armPos = max(0.0, behind) * 0.35355 + 0.12;
              float armDist = abs(side - armPos);
              float armWidth = 0.075 + max(0.0, behind) * 0.022;
              float armEnv = exp(-(armDist * armDist) / max(armWidth * armWidth, 0.004)) * longFade;
              float featherPh = (armDist * 11.5 - behind * 4.2 + t * (2.6 + spd * 1.4));
              float featherWave = sin(featherPh);
              dynSlope += perp * sign(sideSigned + 1e-5) * cos(featherPh) * armEnv * 0.30 * spdNorm;
              wakeFoam = max(wakeFoam, armEnv * (0.22 + 0.18 * max(0.0, featherWave)) * spdNorm);

              float sternWidth = 0.09 + max(0.0, behind) * 0.032;
              float sternBand = exp(-(side * side) / max(sternWidth * sternWidth, 0.005))
                * smoothstep(0.0, 0.28, behind) * exp(-max(0.0, behind) * 0.65) * endTaper;
              dynSlope += fwd * sin(behind * 9.0 - t * 3.8) * sternBand * 0.16 * spdNorm;
              wakeFoam = max(wakeFoam, sternBand * 0.26 * spdNorm);
            }
          }
          wakeFoam = min(wakeFoam, 0.36);

          // 6 concurrent interactive circular ripples
          float rippleGlow = 0.0;
          for (int i = 0; i < 6; i++) {
            vec4 rp = uRipples[i];
            float dt = t - rp.z;
            if (dt > 0.0 && dt < 3.6 && rp.w > 0.001) {
              vec2 dv = wXZ - rp.xy;
              float d = length(dv);
              vec2 rDir = dv / max(d, 1e-4);
              float rad = dt * 1.65;
              float fade = (1.0 - dt / 3.6);
              fade = fade * fade * rp.w;
              float ring1 = exp(-pow((d - rad) * 4.2, 2.0));
              float ring2 = exp(-pow((d - rad * 0.66) * 5.2, 2.0)) * 0.62;
              float osc = cos((d - rad) * 14.0);
              dynSlope += rDir * osc * (ring1 + ring2) * fade * 0.26;
              rippleGlow += (ring1 * 0.85 + ring2 * 0.52) * fade;
            }
          }

          // Dual-layer staggered fine raindrop micro-ripples
          float rainRing = 0.0;
          if (uRain > 0.03) {
            vec2 uvA = wXZ * 2.65;
            vec2 idA = floor(uvA);
            vec2 rndA = hash22(idA);
            vec2 gA = fract(uvA) - 0.5 - (rndA - 0.5) * 0.34;
            float rA = length(gA);
            float phA = fract(t * 1.48 + hash21(idA + vec2(11.3, 73.7)));
            float envA = smoothstep(0.0, 0.12, phA) * (1.0 - phA) * (1.0 - phA);
            float ringA = smoothstep(0.036, 0.0, abs(rA - phA * 0.38)) * envA;
            dynSlope += (gA / max(rA, 1e-4)) * ringA * uRain * 0.18;

            vec2 uvB = (wXZ + vec2(3.71, -2.19)) * 4.25;
            vec2 idB = floor(uvB);
            vec2 rndB = hash22(idB + vec2(5.7, 9.1));
            vec2 gB = fract(uvB) - 0.5 - (rndB - 0.5) * 0.30;
            float rB = length(gB);
            float phB = fract(t * 1.82 + 0.37 + hash21(idB + vec2(61.9, 19.3)));
            float envB = smoothstep(0.0, 0.12, phB) * (1.0 - phB) * (1.0 - phB);
            float ringB = smoothstep(0.032, 0.0, abs(rB - phB * 0.36)) * envB * 0.82;
            dynSlope += (gB / max(rB, 1e-4)) * ringB * uRain * 0.14;

            float rainDistFade = smoothstep(32.0, 7.0, camDist);
            rainRing = (ringA + ringB) * uRain * rainDistFade;
          }

          // 3. Plan 2 Three-Layer High-Frequency Analytic Capillary Breeze Normals (silk-smooth, zero tiled noise!)
          mat2 rotA = mat2(0.848, -0.530, 0.530, 0.848);
          mat2 rotB = mat2(0.574, -0.819, 0.819, 0.574);
          vec2 fSpace = vec2(dot(wXZ, flowFwd), dot(wXZ, flowPerp));
          float tB = t * (0.72 + uFlowSpeed * 0.55);

          vec2 breezeUV1 = vec2(fSpace.x * 1.65 - tB * 0.46, fSpace.y * 3.15 + tB * 0.14);
          vec2 breezeUV2 = (rotA * vec2(fSpace.x * 2.80, fSpace.y * 5.20)) + vec2(-tB * 0.62, -tB * 0.28);
          vec3 m1 = valueNoiseGrad(breezeUV1);
          vec3 m2 = valueNoiseGrad(breezeUV2);

          vec2 gFlow = vec2(m1.y * 0.85, m1.z * 1.45) * 0.48
            + vec2(m2.y * 0.90, m2.z * 1.35) * 0.34;
          if (uIsSW < 0.5) {
            vec2 breezeUV3 = (rotB * vec2(fSpace.x * 5.40, fSpace.y * 8.60)) + vec2(tB * 0.85, -tB * 0.45);
            vec3 m3 = valueNoiseGrad(breezeUV3);
            gFlow += vec2(m3.y * 0.85, m3.z * 1.25) * 0.18 * distAA;
          }

          float effNormScale = mix(0.72, 1.18, clamp(uNormalStrength, 0.0, 1.2));
          vec2 detailGradFlow = gFlow * (0.19 * effNormScale * (0.92 + uWind * 0.34 + uRain * 0.22) * distAA);
          vec2 detailGrad = flowFwd * detailGradFlow.x + flowPerp * detailGradFlow.y;

          vec3 gN = normalize(vGerstnerN);
          vec3 N = normalize(vec3(
            gN.x - detailGrad.x - dynSlope.x * 0.65,
            1.0,
            gN.z - detailGrad.y - dynSlope.y * 0.65
          ));
          float ndotv = clamp(dot(N, V), 0.001, 1.0);
          vec3 R = reflect(-V, N);

          // 4. Energy-Conserving Beer-Lambert Spectral Absorption + Refracted Bed + Soft RGB Dispersion Caustics + SSS
          float minDim = max(min(uSize.x, uSize.y), 1.0);
          float bankSlopeDist = clamp(minDim * (uShape == 0 ? 0.32 : 0.38), 0.55, 3.6);
          float rawShore = clamp(edgeDist / bankSlopeDist, 0.0, 1.0);
          float bedUndul = 0.88 + 0.24 * valueNoiseGrad(wXZ * 0.45).x;
          float waterDepth = max(0.01, pow(rawShore, 0.82) * uMaxDepth * bedUndul * obsShallowMul);
          float viewPathDepth = waterDepth / max(0.36, ndotv);

          vec3 transmittance = exp(-uSigmaExt * viewPathDepth);
          vec2 bedXZ = wXZ + N.xz * clamp(waterDepth * 0.26, 0.025, 0.36);
          vec3 bedCol = evalProceduralBed(bedXZ, uBedStyle, uBedColor);

          // Plan 2 subtle RGB chromatic dispersion dual Voronoi caustics in shallow crystal zone
          float causticDepthMask = smoothstep(0.02, 0.14, waterDepth) * exp(-waterDepth * 1.15);
          float causticSunVis = (0.34 + 0.66 * uSun + 0.28 * uDusk) * (1.0 - uRain * 0.40);
          vec3 causticCol = vec3(0.0);
          if (causticDepthMask * causticSunVis * uCausticStrength > 0.01) {
            vec2 cNetG = evalDualCausticNet(bedXZ, t, 1.85, 1.15, 7.6);
            if (uIsSW < 0.5 && camDist < 26.0) {
              float cR = voronoiCausticEdge((bedXZ + vec2(0.018, 0.010)) * 1.85 + vec2(-t * 0.24, t * 0.08), t, 1.15, 7.6);
              float cB = voronoiCausticEdge((bedXZ - vec2(0.018, 0.010)) * 1.85 + vec2(-t * 0.24, t * 0.08), t, 1.15, 7.6);
              causticCol = vec3(mix(cNetG.x, cR, 0.45) * 0.88, cNetG.x * 0.98, mix(cNetG.x, cB, 0.45) * 0.94);
            } else {
              causticCol = vec3(cNetG.x * 0.92, cNetG.x * 0.98, cNetG.x * 0.95);
            }
            vec3 causticTint = mix(vec3(0.96, 0.78, 0.56), vec3(0.76, 0.96, 1.0), isDay);
            causticCol *= causticTint * causticDepthMask * causticSunVis * uCausticStrength * mix(0.56, 0.82, isDay);
          }

          float duskNightDim = mix(1.0, 0.48, clamp(uNight * 0.88 + uDusk * 0.28, 0.0, 1.0));
          vec3 hullAbsorb = mix(vec3(1.0), vec3(0.46, 0.68, 0.74), clamp(1.0 - obsAO, 0.0, 1.0));
          vec3 bedLit = (bedCol * (0.56 + 0.52 * isDay) * duskNightDim + causticCol) * hullAbsorb;

          // Plan 2 refined deep emerald-teal to nocturnal sapphire volume body
          float deepT = smoothstep(0.14, max(0.85, uMaxDepth * 0.78), waterDepth);
          vec3 scatterCol = mix(uShallowColor, uDeepColor, deepT) * mix(0.78, 1.08, isDay) * duskNightDim * hullAbsorb;
          float bankAO = mix(0.78, 1.0, smoothstep(0.0, bankSlopeDist * 0.45, edgeDist));
          vec3 waterBody = (bedLit * transmittance + scatterCol * (1.0 - transmittance)) * bankAO;

          // Backlit wave-crest Subsurface Scattering (SSS)
          vec3 H = normalize(L + V);
          float ndoth = clamp(dot(N, H), 0.0, 1.0);
          float ndotl = clamp(dot(N, L), 0.0, 1.0);
          float backScatter = pow(clamp(dot(V, normalize(-L + N * 0.45)), 0.0, 1.0), 3.0);
          float crestThin = clamp(vWave * 24.0 + (1.0 - N.y) * 2.0, 0.0, 1.0);
          float sssVis = clamp(uSun * 0.95 + uDusk * 0.52 + uNight * 0.16, 0.0, 1.0);
          waterBody += uSssColor * (backScatter * 0.68 + crestThin * 0.30) * sssVis * 0.22 * smoothstep(0.12, 0.75, rawShore) * hullAbsorb;

          // 5. Plan 2 Strict Physical Schlick Fresnel + Grazing Mirror Reflection (Sky + Clouds + Eaves/Bank)
          float F0 = 0.02;
          float schlickF = F0 + (1.0 - F0) * pow(1.0 - ndotv, 5.0);
          float grazingBoost = smoothstep(0.12, 0.65, 1.0 - ndotv);
          float effReflScale = uReflStrength <= 0.001 ? 0.0 : mix(0.72, 1.08, clamp(uReflStrength, 0.0, 1.0));
          float reflWeight = clamp((schlickF * 1.18 + grazingBoost * 0.34) * effReflScale * mix(0.45, 1.0, smoothstep(0.0, 0.32, edgeDist)), 0.04, 0.86);
          vec3 envRefl = evalOpticalReflection(vWorldPos, R, t, isDay, uDusk, uNight) * mix(1.04, 1.00, isDay);

          // 6. Plan 2 Realistic Organic Cellular Micro-Foam (Bank Seam + Boats/Piles + Wakes)
          float f1 = valueNoiseGrad(wXZ * 6.5 - flowFwd * (t * 0.45) + vec2(0.0, t * 0.18)).x;
          float f2 = valueNoiseGrad(wXZ * 14.0 + flowFwd * (t * 0.32) - vec2(0.0, t * 0.42)).x;
          float lace = smoothstep(0.42, 0.82, f1 * 0.62 + f2 * 0.38);

          float effFoamScale = uFoamStrength <= 0.001 ? 0.0 : mix(0.55, 1.15, clamp(uFoamStrength, 0.0, 1.0));
          float shoreBandW = clamp(minDim * 0.032, 0.09, 0.22);
          float bankOrganic = (1.0 - smoothstep(0.0, shoreBandW, edgeDist)) * lace * 0.68 * effFoamScale * smoothstep(0.0, 0.04, edgeDist);
          float crestOrganic = smoothstep(0.74, 0.94, lace + vWave * 10.0) * smoothstep(0.018, 0.055, vWave) * 0.36 * effFoamScale;
          float hullOrganic = max(obsFoam, wakeFoam) * (0.45 + 0.55 * lace) * 0.76;
          float foamAlpha = clamp(max(max(bankOrganic, crestOrganic), hullOrganic), 0.0, 0.78);
          vec3 foamDay = vec3(0.88, 0.91, 0.93);
          vec3 foamDusk = vec3(0.76, 0.72, 0.72);
          vec3 foamNight = vec3(0.36, 0.46, 0.58);
          vec3 foamCol = mix(mix(foamDay, foamDusk, clamp(uDusk, 0.0, 1.0)), foamNight, clamp(uNight, 0.0, 1.0));

          // 7. Plan 2 Silky Vertical Warm-Lantern Reflection Columns (uLanternPos[12]) + Auto Ambient Shore/Celestial Silk
          vec2 viewHoriz = cameraPosition.xz - wXZ;
          float vhLen = max(length(viewHoriz), 1e-4);
          vec2 vFwd = viewHoriz / vhLen;
          vec2 vPerp = vec2(-vFwd.y, vFwd.x);
          vec3 lanternReflSum = vec3(0.0);

          for (int i = 0; i < 12; i++) {
            if (i >= uLanternCount) break;
            vec4 lp = uLanternPos[i];
            if (lp.w <= 0.001) continue;
            vec3 toL3 = lp.xyz - vWorldPos;
            float d3 = max(length(toL3), 1e-4);
            vec3 dirL = toL3 / d3;
            vec2 toLXZ = lp.xz - wXZ;
            float dXZ = length(toLXZ);

            float along = dot(-toLXZ, vFwd);
            float waveTear = dot(N.xz, vPerp) * (0.92 + dXZ * 0.16);
            float crossOff = abs(dot(toLXZ, vPerp) + waveTear);

            float coreW = 0.16 + dXZ * 0.024;
            float haloW = 0.38 + dXZ * 0.055;
            float coreX = exp(-(crossOff * crossOff) / max(coreW * coreW, 0.01));
            float haloX = exp(-(crossOff * crossOff) / max(haloW * haloW, 0.04));

            float ribbonLen = smoothstep(-0.70, 0.35, along) * exp(-max(0.0, along) * 0.17);
            float atten = 1.0 / (1.0 + dXZ * dXZ * 0.022);

            float sliceA = 0.5 + 0.5 * sin(dXZ * 11.5 - t * 2.8 + N.z * 7.5);
            float sliceB = 0.5 + 0.5 * cos(dXZ * 19.5 + t * 3.4 - N.x * 8.2);
            float sliceC = 0.5 + 0.5 * sin(fSpace.y * 28.0 - t * 4.1 + detailGradFlow.y * 18.0);
            float silkBand = pow(clamp(sliceA * 0.48 + sliceB * 0.32 + sliceC * 0.20, 0.0, 1.0), 2.45);

            float specDot = pow(max(dot(R, dirL), 0.0), 36.0) * 0.95;
            float coreE = coreX * ribbonLen * (0.30 + 1.18 * silkBand);
            float haloE = haloX * ribbonLen * (0.16 + 0.24 * sliceA);

            vec3 baseLCol = uLanternCol[i];
            vec3 coreLCol = mix(baseLCol, vec3(1.0, 0.93, 0.72), clamp(coreE * 0.58, 0.0, 0.62));
            vec3 haloLCol = mix(baseLCol * vec3(1.05, 0.64, 0.42), baseLCol, 0.45);
            lanternReflSum += (coreLCol * coreE + haloLCol * haloE + coreLCol * specDot * 0.42) * atten * lp.w;
          }
          lanternReflSum *= 1.42 * smoothstep(0.0, 0.14, edgeDist);

          // Automatic graceful ambient dusk/night warm shore ribbons & celestial silk path when no explicit lanterns are supplied
          if (uLanternCount == 0) {
            float eveningVis = clamp(uDusk * 0.95 + uNight * 0.85, 0.0, 1.0);
            if (eveningVis > 0.02 && uIsNatural < 0.5) {
              float spanX = max(uSize.x, 2.0);
              float spanZ = max(uSize.y, 2.0);
              for (int k = 0; k < 3; k++) {
                float uSlot = (float(k) + 0.5) / 3.0 - 0.5;
                vec2 virtLocal = vec2(uSlot * spanX * 0.62, -spanZ * 0.46);
                vec2 toVirt = virtLocal - vLocalXZ;
                float dV = length(toVirt);
                float alongV = dot(-toVirt, vFwd);
                float tearV = dot(N.xz, vPerp) * (0.80 + dV * 0.14);
                float crossV = abs(dot(toVirt, vPerp) + tearV);
                float cW = 0.20 + dV * 0.032;
                float cX = exp(-(crossV * crossV) / max(cW * cW, 0.02));
                float rLen = smoothstep(-0.5, 0.4, alongV) * exp(-max(0.0, alongV) * 0.22);
                float sA = 0.5 + 0.5 * sin(dV * 10.5 - t * 2.5 + N.z * 7.0);
                float sB = 0.5 + 0.5 * cos(dV * 17.5 + t * 3.1 - N.x * 7.5);
                float sBand = pow(clamp(sA * 0.56 + sB * 0.44, 0.0, 1.0), 2.2);
                float attV = 1.0 / (1.0 + dV * dV * 0.045);
                lanternReflSum += uWarmGlowColor * cX * rLen * (0.24 + 0.95 * sBand) * attV * 0.34 * eveningVis * smoothstep(0.0, 0.16, edgeDist);
              }
            }
          }

          // Soft shoulder anti-burnout preserving rich molten amber-gold saturation
          float lMax = max(lanternReflSum.r, max(lanternReflSum.g, lanternReflSum.b));
          if (lMax > 1.35) {
            lanternReflSum *= (1.35 + 0.55 * (1.0 - exp(-(lMax - 1.35) * 1.1))) / lMax;
          }

          // 8. Plan 2 Dual-Lobe Physical GGX Liquid Specular + Celestial Silk Path + Wave Glints
          vec3 addSpecular = vec3(0.0);
          float specVis = (0.30 + 0.70 * uSun + 0.36 * uDusk + 0.24 * uNight) * (1.0 - uRain * 0.32) * smoothstep(0.0, 0.18, edgeDist);
          float spBroad = ggxDist(ndoth, mix(0.14, 0.22, 1.0 - distAA)) * 0.036;
          float spCrisp = ggxDist(ndoth, mix(0.045, 0.10, 1.0 - distAA)) * 0.016;
          vec3 sunTint = mix(uSkyGlow, vec3(1.0, 0.97, 0.90), isDay);
          vec3 specSun = sunTint * (spBroad + spCrisp) * (0.28 + 0.72 * schlickF) * (0.35 + 0.65 * ndotl) * specVis;
          float specLuma = max(specSun.r, max(specSun.g, specSun.b));
          if (specLuma > 0.95) {
            specSun *= (0.95 + 0.45 * (1.0 - exp(-(specLuma - 0.95) * 1.15))) / specLuma;
          }
          addSpecular += specSun;

          // Graceful breeze-sliced celestial sun/moon reflection silk ribbon
          if (uMoonPath > 0.5) {
            vec2 lHoriz = normalize(L.xz + vec2(1e-5, 0.0));
            vec2 rHoriz = normalize(R.xz + vec2(1e-5, 0.0));
            float align = max(0.0, dot(rHoriz, lHoriz));
            float beam = pow(align, 28.0) * smoothstep(-0.06, 0.52, R.y);
            float celSlice = pow(clamp(0.5 + 0.5 * sin(fSpace.y * 16.0 - t * 2.6 + N.z * 7.2), 0.0, 1.0), 1.8);
            float celWeight = mix(0.24, 0.54, clamp(uNight + uDusk * 0.58, 0.0, 1.0));
            addSpecular += uSkyGlow * beam * (0.35 + 0.75 * celSlice) * celWeight * smoothstep(0.02, 0.26, edgeDist);
          }

          // Subtle physical boat ripple refraction glints + interactive ripples + rain rings
          addSpecular += mix(uSkyGlow, uRippleColor, 0.58) * boatRingLine * 0.16 * (0.3 + 0.7 * schlickF);
          addSpecular += mix(uSkyGlow, uRippleColor, 0.70) * (rainRing * 0.48 + rippleGlow * 0.62) * smoothstep(0.04, 0.32, ndotv);
          addSpecular += lanternReflSum;

          // 9. Energy-Conserving Optical Compositing (crystal shallow transparency + crisp deep mirror + fog/ACES closure)
          vec3 surfaceLinear = mix(waterBody, envRefl, reflWeight);
          surfaceLinear = mix(surfaceLinear, foamCol, foamAlpha);

          // Gentle aerial horizon fusion strictly on open oceans with no far bank and depth > 24m
          float horizonHaze = (uShape == 0 && uBankMask.w < 0.5)
            ? smoothstep(24.0, 56.0, uSize.y) * smoothstep(0.76, 1.0, vUv.y) * 0.34
            : 0.0;
          surfaceLinear = mix(surfaceLinear, uSkyHorizon * mix(0.92, 0.48, uNight), horizonHaze);

          float shoreFeather = smoothstep(0.0, clamp(uMaxDepth * 0.10, 0.045, 0.18), edgeDist);
          float bodyOpacity = mix(0.42, 0.94, 1.0 - exp(-viewPathDepth * 1.15));
          float effAlpha = 1.0 - (1.0 - bodyOpacity) * (1.0 - reflWeight * 0.72) * (1.0 - foamAlpha);
          effAlpha = clamp(effAlpha * uOpacityScale, 0.14, 0.985) * shoreFeather * shapeAlpha * zFade;

          // Preserve bright silk lantern columns & breeze specular without alpha washout or blowout
          vec3 col = surfaceLinear + addSpecular * (1.0 - foamAlpha * 0.45) / max(effAlpha, 0.56);

          gl_FragColor = vec4(col, effAlpha);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }));

    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 2;

    let lastTime = 0;
    let rippleCursor = 0;
    const baseDeep = new THREE.Color(deepColorVal);
    const baseShallow = new THREE.Color(shallowColorVal);
    const duskDeep = new THREE.Color(0x051828);
    const duskShallow = new THREE.Color(0x0f3b44);
    const nightDeep = new THREE.Color(0x030e1e);
    const nightShallow = new THREE.Color(0x092438);

    // Plan 2 physically calibrated Sky / Cloud / Glow palettes across Day, Dusk, and Night
    const zenithDay = new THREE.Color(0x216bc4);
    const zenithDusk = new THREE.Color(0x182552);
    const zenithNight = new THREE.Color(0x09122a);

    const midDay = new THREE.Color(0x5faee8);
    const midDusk = new THREE.Color(0x563f73);
    const midNight = new THREE.Color(0x14244a);

    const horDay = new THREE.Color(0xdaf0ff);
    const horDusk = new THREE.Color(0xe68a5c);
    const horNight = new THREE.Color(0x243b68);

    const glowDay = new THREE.Color(0xfff5d8);
    const glowDusk = new THREE.Color(0xffca82);
    const glowNight = new THREE.Color(0x9cc6ff);

    const cloudDay = new THREE.Color(0xffffff);
    const cloudDusk = new THREE.Color(0xf7a47c);
    const cloudNight = new THREE.Color(0x3a527a);

    const skyDay = new THREE.Color(0x4b7cb8);
    const skyDusk = new THREE.Color(0x263868);
    const skyNight = new THREE.Color(0x0b1630);
    const reflDay = new THREE.Color(0xffe8c2);
    const reflDusk = new THREE.Color(0xffb36b);
    const reflNight = new THREE.Color(0x8cb8f0);
    const warmDusk = new THREE.Color(0xff8e36);
    const warmNight = new THREE.Color(0xffa84c);

    const tmpDeep = new THREE.Color();
    const tmpShallow = new THREE.Color();
    const tmpSky = new THREE.Color();
    const tmpHor = new THREE.Color();
    const tmpRefl = new THREE.Color();
    const tmpWarm = new THREE.Color();
    const tmpZen = new THREE.Color();
    const tmpMid = new THREE.Color();
    const tmpGlow = new THREE.Color();
    const tmpCloud = new THREE.Color();
    const tmpSunDir = new THREE.Vector3();
    const tmpWorldPt = new THREE.Vector3();

    function setLanterns(list = []) {
      const arr = Array.isArray(list) ? list : [];
      let count = 0;
      for (let i = 0; i < arr.length && count < MAX_LANTERNS; i++) {
        const item = arr[i];
        if (!item || typeof item !== 'object') continue;
        const px = Number.isFinite(Number(item.x))
          ? Number(item.x)
          : (Array.isArray(item.pos) && Number.isFinite(Number(item.pos[0])) ? Number(item.pos[0]) : 0);
        const py = Number.isFinite(Number(item.y))
          ? Number(item.y)
          : (Array.isArray(item.pos) && Number.isFinite(Number(item.pos[1])) ? Number(item.pos[1]) : 1.5);
        const pz = Number.isFinite(Number(item.z))
          ? Number(item.z)
          : (Array.isArray(item.pos) && Number.isFinite(Number(item.pos[2])) ? Number(item.pos[2]) : 0);
        const intensity = Number.isFinite(Number(item.intensity)) ? Math.max(0, Number(item.intensity)) : 1.0;
        lanternPosArr[count].set(px, py, pz, intensity);
        if (item.color !== undefined) {
          lanternColArr[count].set(item.color);
        } else {
          lanternColArr[count].setHex(0xff9c38);
        }
        count++;
      }
      mat.uniforms.uLanternCount.value = count;
    }

    function setObstacles(list = []) {
      const arr = Array.isArray(list) ? list : [];
      let count = 0;
      for (let i = 0; i < arr.length && count < MAX_OBSTACLES; i++) {
        const item = arr[i];
        if (!item || typeof item !== 'object') continue;
        const ox = Number.isFinite(Number(item.x)) ? Number(item.x) : 0;
        const oz = Number.isFinite(Number(item.z)) ? Number(item.z) : 0;
        const or = Number.isFinite(Number(item.r))
          ? Math.max(0.08, Number(item.r))
          : (Number.isFinite(Number(item.radius)) ? Math.max(0.08, Number(item.radius)) : 0.45);
        const kind = Number.isFinite(Number(item.kind)) ? Number(item.kind) : 0;
        obstacleArr[count].set(ox, oz, or, kind);
        count++;
      }
      mat.uniforms.uObstacleCount.value = count;
    }

    function setBoats(list = []) {
      const arr = Array.isArray(list) ? list : [];
      let count = 0;
      for (let i = 0; i < arr.length && count < MAX_BOATS; i++) {
        const b = arr[i];
        if (!b || typeof b !== 'object') continue;
        const bx = Number.isFinite(Number(b.x)) ? Number(b.x) : 0;
        const bz = Number.isFinite(Number(b.z)) ? Number(b.z) : 0;
        const yaw = Number.isFinite(Number(b.yaw)) ? Number(b.yaw) : (Number.isFinite(Number(b.rotY)) ? Number(b.rotY) : 0);
        const halfLen = Number.isFinite(Number(b.halfLen)) ? Math.max(0.18, Number(b.halfLen)) : (Number.isFinite(Number(b.r)) ? Math.max(0.18, Number(b.r) * 1.8) : 0.76);
        const beam = Number.isFinite(Number(b.beam)) ? Math.max(0.08, Number(b.beam)) : (halfLen * 0.32);
        boatVecArr[count].set(bx, bz, yaw, halfLen);
        boatBeamArr[count] = beam;
        count++;
      }
      mat.uniforms.uBoatCount.value = count;
    }

    function setWake(idx, x, z, dirX = 0, dirZ = 1, speed = 0) {
      const i = Math.floor(Number(idx));
      if (!Number.isFinite(i) || i < 0 || i >= MAX_WAKES) return;
      const wx = Number.isFinite(Number(x)) ? Number(x) : 0;
      const wz = Number.isFinite(Number(z)) ? Number(z) : 0;
      let dx = Number.isFinite(Number(dirX)) ? Number(dirX) : 0;
      let dz = Number.isFinite(Number(dirZ)) ? Number(dirZ) : 1;
      const dl = Math.hypot(dx, dz);
      if (dl > 1e-4) {
        dx /= dl;
        dz /= dl;
      } else {
        dx = 0;
        dz = 1;
      }
      const sp = Number.isFinite(Number(speed)) ? Math.max(0, Number(speed)) : 0;
      wakePosArr[i].set(wx, wz, dx, dz);
      wakeSpeedArr[i] = sp;

      let activeCount = 0;
      for (let k = 0; k < MAX_WAKES; k++) {
        if (wakeSpeedArr[k] > 0.001) activeCount = k + 1;
      }
      mat.uniforms.uWakeCount.value = activeCount;
    }

    function triggerWave(worldX, worldZ, waveOpts = {}) {
      const wx = Number.isFinite(Number(worldX)) ? Number(worldX) : mesh.position.x;
      const wz = Number.isFinite(Number(worldZ)) ? Number(worldZ) : mesh.position.z;
      const strength = waveOpts && Number.isFinite(Number(waveOpts.strength))
        ? Math.max(0.05, Math.min(2.0, Number(waveOpts.strength)))
        : 1.0;
      rippleArr[rippleCursor].set(wx, wz, lastTime, strength);
      rippleCursor = (rippleCursor + 1) % MAX_RIPPLES;
    }

    function triggerRipple(u = 0.5, v = 0.5) {
      const safeU = Number.isFinite(Number(u)) ? Number(u) : 0.5;
      const safeV = Number.isFinite(Number(v)) ? Number(v) : 0.5;
      const localX = (safeU - 0.5) * geoWidth + geoOffsetX;
      const localZ = (0.5 - safeV) * geoDepth + geoOffsetZ;
      mesh.updateMatrixWorld();
      tmpWorldPt.set(localX, 0, localZ).applyMatrix4(mesh.matrixWorld);
      triggerWave(tmpWorldPt.x, tmpWorldPt.z, { strength: 1.0 });
    }

    // Apply initial declarative lanterns / lightPositions / obstacles / boats / wakes
    const initialLanterns = Array.isArray(cfg.lanterns) && cfg.lanterns.length > 0
      ? cfg.lanterns
      : (Array.isArray(cfg.lightPositions) && cfg.lightPositions.length > 0 ? cfg.lightPositions : null);
    if (initialLanterns) setLanterns(initialLanterns);
    if (Array.isArray(cfg.obstacles) && cfg.obstacles.length > 0) {
      setObstacles(cfg.obstacles);
    }
    if (Array.isArray(cfg.boats) && cfg.boats.length > 0) {
      setBoats(cfg.boats);
    }
    if (Array.isArray(cfg.wakes) && cfg.wakes.length > 0) {
      for (let i = 0; i < cfg.wakes.length && i < MAX_WAKES; i++) {
        const wk = cfg.wakes[i];
        if (!wk || typeof wk !== 'object') continue;
        setWake(i, wk.x, wk.z, wk.dirX, wk.dirZ, wk.speed);
      }
    }

    // Supports both `update(elapsed, env)` and `update(dt, t, ctx)` call signatures seamlessly
    function update(arg1 = 0, arg2 = null, arg3 = null) {
      let t = Number.isFinite(Number(arg1)) ? Number(arg1) : 0;
      let env = arg2;
      if (typeof arg2 === 'number' && Number.isFinite(arg2)) {
        t = arg2;
        env = arg3;
      }
      lastTime = t;
      const e = env && typeof env === 'object' ? env : {};
      const normEnv = e.tod && !e.timeOfDay ? Object.assign({ timeOfDay: e.tod }, e) : e;
      const tw = resolveTimeWeights(normEnv);
      const sun = tw.sun;
      const dusk = tw.dusk;
      const night = tw.night;
      const rain = Number.isFinite(Number(e.rainIntensity)) ? Math.max(0, Math.min(1.5, Number(e.rainIntensity))) : 0.0;
      const wind = Number.isFinite(Number(e.windStrength)) ? Math.max(0, Math.min(2.0, Number(e.windStrength))) : 0.25;

      mat.uniforms.uTime.value = t;
      mat.uniforms.uSun.value = sun;
      mat.uniforms.uDusk.value = dusk;
      mat.uniforms.uNight.value = night;
      mat.uniforms.uRain.value = rain;
      mat.uniforms.uWind.value = wind;

      const duskBlend = Math.min(1, dusk) * 0.26;
      const nightBlend = Math.min(1, night) * 0.42;
      tmpDeep.copy(baseDeep).lerp(duskDeep, duskBlend).lerp(nightDeep, nightBlend);
      mat.uniforms.uDeepColor.value.copy(tmpDeep);
      tmpShallow.copy(baseShallow).lerp(duskShallow, duskBlend).lerp(nightShallow, nightBlend);
      mat.uniforms.uShallowColor.value.copy(tmpShallow);

      const dClamp = Math.min(1, dusk);
      const nClamp = Math.min(1, night);
      tmpZen.copy(zenithDay).lerp(zenithDusk, dClamp).lerp(zenithNight, nClamp);
      mat.uniforms.uSkyZenith.value.copy(tmpZen);
      tmpMid.copy(midDay).lerp(midDusk, dClamp).lerp(midNight, nClamp);
      mat.uniforms.uSkyMid.value.copy(tmpMid);
      tmpHor.copy(horDay).lerp(horDusk, dClamp).lerp(horNight, nClamp);
      mat.uniforms.uSkyHorizon.value.copy(tmpHor);
      mat.uniforms.uHorizonTint.value.copy(tmpHor);
      tmpGlow.copy(glowDay).lerp(glowDusk, dClamp).lerp(glowNight, nClamp);
      mat.uniforms.uSkyGlow.value.copy(tmpGlow);
      tmpCloud.copy(cloudDay).lerp(cloudDusk, dClamp).lerp(cloudNight, nClamp);
      mat.uniforms.uCloudCol.value.copy(tmpCloud);

      tmpSky.copy(skyDay).lerp(skyDusk, dClamp).lerp(skyNight, nClamp);
      mat.uniforms.uSkyTint.value.copy(tmpSky);
      tmpRefl.copy(reflDay).lerp(reflDusk, dClamp).lerp(reflNight, nClamp);
      mat.uniforms.uReflectColor.value.copy(tmpRefl);
      tmpWarm.copy(warmDusk).lerp(warmNight, nClamp);
      mat.uniforms.uWarmGlowColor.value.copy(tmpWarm);

      if (e.sunDir && Number.isFinite(Number(e.sunDir.x)) && Number.isFinite(Number(e.sunDir.y)) && Number.isFinite(Number(e.sunDir.z))) {
        tmpSunDir.set(Number(e.sunDir.x), Number(e.sunDir.y), Number(e.sunDir.z));
        if (tmpSunDir.lengthSq() > 1e-6) mat.uniforms.uSunDir.value.copy(tmpSunDir.normalize());
      } else if (Array.isArray(e.sunDir) && e.sunDir.length >= 3) {
        tmpSunDir.set(Number(e.sunDir[0]) || 0, Number(e.sunDir[1]) || 0.5, Number(e.sunDir[2]) || -0.8);
        if (tmpSunDir.lengthSq() > 1e-6) mat.uniforms.uSunDir.value.copy(tmpSunDir.normalize());
      } else {
        tmpSunDir.set(-0.38, 0.62, -0.68)
          .lerp(new THREE.Vector3(-0.34, 0.24, -0.91), dClamp)
          .lerp(new THREE.Vector3(0.22, 0.48, -0.84), nClamp);
        if (tmpSunDir.lengthSq() > 1e-6) mat.uniforms.uSunDir.value.copy(tmpSunDir.normalize());
      }
    }

    // Apply initial tod / sunDir immediately if provided in opts
    if (cfg.tod || cfg.timeOfDay || cfg.sunDir) {
      update(0, { timeOfDay: cfg.tod || cfg.timeOfDay, sunDir: cfg.sunDir });
    }

    mesh.userData.isWaterPlane = true;
    mesh.userData.waterPreset = inferredPresetKey;
    mesh.userData.waterMode = 'optical_breeze_plan2';
    mesh.userData.update = update;
    mesh.userData.triggerRipple = triggerRipple;
    mesh.userData.triggerWave = triggerWave;
    mesh.userData.setLanterns = setLanterns;
    mesh.userData.setObstacles = setObstacles;
    mesh.userData.setBoats = setBoats;
    mesh.userData.setWake = setWake;

  
  return {
      mesh,
      material: mat,
      uniforms: mat.uniforms,
      userData: mesh.userData,
      triggerRipple,
      triggerWave,
      setLanterns,
      setObstacles,
      setBoats,
      setWake,
      update,
    };
  }

  /**
   * Inject physically-based wet stone shoreline darkening, capillary wet-film sheen,
   * and restrained cool-toned damp moss transition around waterY [-0.25m, +0.46m]
   * with world-space XZ low-frequency noise breakup (zero ruler-straight wet lines!).
   */
  function applyWetShoreShader(mat, opts = {}) {
    if (!mat || !mat.isMaterial) return mat;
    const cfg = opts && typeof opts === 'object' ? opts : {};
    const waterY = Number.isFinite(Number(cfg.waterY)) ? Number(cfg.waterY) : 0.0;
    const below = Number.isFinite(Number(cfg.below)) ? Math.max(0.05, Number(cfg.below)) : 0.25;
    const above = Number.isFinite(Number(cfg.above)) ? Math.max(0.05, Number(cfg.above)) : 0.46;
    const darken = Number.isFinite(Number(cfg.darken)) ? Math.max(0.15, Math.min(1.0, Number(cfg.darken))) : 0.45;
    const wetRoughness = Number.isFinite(Number(cfg.wetRoughness))
      ? Math.max(0.04, Math.min(0.65, Number(cfg.wetRoughness)))
      : 0.16;
    const mossColor = cfg.mossColor !== undefined ? cfg.mossColor : 0x26423d;
    const mossStrength = Number.isFinite(Number(cfg.mossStrength))
      ? Math.max(0.0, Math.min(0.65, Number(cfg.mossStrength)))
      : 0.22;
    const noiseAmp = Number.isFinite(Number(cfg.noiseAmp)) ? Math.max(0.0, Number(cfg.noiseAmp)) : 0.09;
    const noiseFreq = Number.isFinite(Number(cfg.noiseFreq)) ? Math.max(0.05, Number(cfg.noiseFreq)) : 0.72;
    const cacheTag = typeof cfg.cacheTag === 'string' ? cfg.cacheTag : '';

    const uniforms = {
      uWetWaterY: { value: waterY },
      uWetBelow: { value: below },
      uWetAbove: { value: above },
      uWetDarken: { value: darken },
      uWetRoughness: { value: wetRoughness },
      uWetMossColor: { value: new THREE.Color(mossColor) },
      uWetMossStrength: { value: mossStrength },
      uWetNoiseAmp: { value: noiseAmp },
      uWetNoiseFreq: { value: noiseFreq },
    };

    const prevOnBeforeCompile = typeof mat.onBeforeCompile === 'function' ? mat.onBeforeCompile : null;
    const prevCacheKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey : null;
    const tagSuffix = `_w3d_wetshore_v1${cacheTag ? '_' + cacheTag : ''}`;

    mat.customProgramCacheKey = () => {
      const base = prevCacheKey ? String(prevCacheKey.call(mat) || '') : (mat.type || 'mat');
      return base + tagSuffix;
    };

    mat.onBeforeCompile = (shader, renderer) => {
      if (prevOnBeforeCompile) {
        prevOnBeforeCompile.call(mat, shader, renderer);
      }
      if (shader.fragmentShader.includes('/* W3D_WET_SHORE_INJECTED */')) {
        return;
      }

      shader.uniforms.uWetWaterY = uniforms.uWetWaterY;
      shader.uniforms.uWetBelow = uniforms.uWetBelow;
      shader.uniforms.uWetAbove = uniforms.uWetAbove;
      shader.uniforms.uWetDarken = uniforms.uWetDarken;
      shader.uniforms.uWetRoughness = uniforms.uWetRoughness;
      shader.uniforms.uWetMossColor = uniforms.uWetMossColor;
      shader.uniforms.uWetMossStrength = uniforms.uWetMossStrength;
      shader.uniforms.uWetNoiseAmp = uniforms.uWetNoiseAmp;
      shader.uniforms.uWetNoiseFreq = uniforms.uWetNoiseFreq;

      if (shader.vertexShader.includes('#include <common>') && shader.vertexShader.includes('#include <project_vertex>')) {
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying float vWetWorldY;\nvarying vec3 vWetWorldPos;\n'
          )
          .replace(
            '#include <project_vertex>',
            /* glsl */ `
            {
              vec4 wShoreLocal = vec4( transformed, 1.0 );
              #ifdef USE_BATCHING
                wShoreLocal = batchingMatrix * wShoreLocal;
              #endif
              #ifdef USE_INSTANCING
                wShoreLocal = instanceMatrix * wShoreLocal;
              #endif
              vec4 wShoreWorld = modelMatrix * wShoreLocal;
              vWetWorldPos = wShoreWorld.xyz;
              vWetWorldY = wShoreWorld.y;
            }
            #include <project_vertex>
            `
          );
      }

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        /* W3D_WET_SHORE_INJECTED */
        varying float vWetWorldY;
        varying vec3 vWetWorldPos;
        uniform float uWetWaterY;
        uniform float uWetBelow;
        uniform float uWetAbove;
        uniform float uWetDarken;
        uniform float uWetRoughness;
        uniform vec3 uWetMossColor;
        uniform float uWetMossStrength;
        uniform float uWetNoiseAmp;
        uniform float uWetNoiseFreq;

        float wShoreHash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float wShoreNoise2D(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = wShoreHash21(i);
          float b = wShoreHash21(i + vec2(1.0, 0.0));
          float c = wShoreHash21(i + vec2(0.0, 1.0));
          float d = wShoreHash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }
        `
      );

      if (shader.fragmentShader.includes('#include <color_fragment>')) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          /* glsl */ `
          #include <color_fragment>
          float wShoreWetMask = 0.0;
          float wShoreMossMask = 0.0;
          {
            float wN1 = wShoreNoise2D(vWetWorldPos.xz * uWetNoiseFreq);
            float wN2 = wShoreNoise2D(vWetWorldPos.xz * (uWetNoiseFreq * 2.35) + vec2(7.3, -4.1));
            float wBreak = (wN1 * 0.65 + wN2 * 0.35 - 0.5) * 2.0;
            float wRelY = (vWetWorldY - uWetWaterY) + wBreak * uWetNoiseAmp;

            // Smooth capillary wet zone across [-uWetBelow, +uWetAbove] with organic breakup
            float lowerEnv = smoothstep(-uWetBelow - 0.12, -uWetBelow * 0.18, wRelY);
            float upperEnv = 1.0 - smoothstep(0.02, uWetAbove, wRelY);
            float submergeFloor = (1.0 - smoothstep(-uWetBelow * 0.25, 0.02, wRelY)) * 0.68;
            wShoreWetMask = clamp(max(lowerEnv * upperEnv, submergeFloor * smoothstep(-uWetBelow * 2.4, -uWetBelow * 0.6, wRelY)), 0.0, 1.0);

            // Wet stone albedo darkening (0.45x at waterline)
            diffuseColor.rgb *= mix(1.0, uWetDarken, wShoreWetMask);

            // Restrained cool-toned damp moss band along upper splash zone
            float mossBand = smoothstep(-0.04, 0.12, wRelY) * (1.0 - smoothstep(uWetAbove * 0.52, uWetAbove * 1.02, wRelY));
            float mossPatch = smoothstep(0.36, 0.80, wN1 * 0.55 + wN2 * 0.45);
            wShoreMossMask = mossBand * mossPatch * uWetMossStrength;
            diffuseColor.rgb = mix(diffuseColor.rgb, uWetMossColor, wShoreMossMask);
          }
          `
        );
      }

      if (shader.fragmentShader.includes('#include <roughnessmap_fragment>')) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          /* glsl */ `
          #include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, min(roughnessFactor, uWetRoughness), wShoreWetMask * (1.0 - wShoreMossMask * 0.65));
          `
        );
      }
    };

    mat.userData = Object.assign({}, mat.userData, {
      wetShoreApplied: true,
      wetShoreUniforms: uniforms,
      setWetShoreWaterY(y) {
        if (Number.isFinite(Number(y))) uniforms.uWetWaterY.value = Number(y);
      },
    });
    mat.needsUpdate = true;
    return mat;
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
          const px = (t - 0.5) * (L - 0.5);
          const py = archY(px / L + 0.5);
          dummy.position.set(px, py + 0.23, rz);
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
        const py = archY(px / L + 0.5);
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
   * Fontaine Aristocratic European Wrought-Iron Scrollwork Park Bench (3A Craft)
   * Ergonomically contoured 4-slat scooped seat + 3-slat spaced lumbar backrest with chamfered
   * walnut timber profiles, sculpted champagne-gold top crest molding & brass carriage rivets,
   * ornate cabriole wrought-iron scrollwork legs, spiral volute armrests with wood grip pads,
   * and grounded octagonal cast-iron foot pads (strictly minY === 0.000, seat ~0.45m).
   */
  function createWoodenBench(tracker, { scale = 1.0 } = {}) {
    const g = new THREE.Group();
    const woodPbr = resolveWoodPbr('warm');
    const ironPbr = resolveIronPbr();

    const woodMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7c5030,
      map: woodPbr.map,
      normalMap: woodPbr.normalMap,
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughnessMap: woodPbr.roughnessMap,
      roughness: 0.66,
      metalness: 0.04,
      vertexColors: true,
    }));
    const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1d2432,
      normalMap: ironPbr.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      bumpMap: ironPbr.bumpMap,
      bumpScale: 0.014,
      roughnessMap: ironPbr.roughnessMap,
      roughness: 0.36,
      metalness: 0.86,
      envMapIntensity: 1.15,
    }));
    const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3c26e,
      roughness: 0.26,
      metalness: 0.90,
      envMapIntensity: 1.35,
    }));

    const benchW = 1.94;
    const woodGeos = [];
    const ironGeos = [];
    const brassGeos = [];

    // Helper: chamfered rounded-profile wooden plank extruded along X (zero sharp boxy slabs!)
    const makeBeveledSlatGeo = (lengthX, thicknessY, widthZ, crownArch = 0) => {
      const hy = thicknessY * 0.5;
      const hz = widthZ * 0.5;
      const ch = Math.min(hy * 0.36, hz * 0.24, 0.009);
      const prof = new THREE.Shape();
      prof.moveTo(-hz + ch, -hy);
      prof.lineTo(hz - ch, -hy);
      prof.quadraticCurveTo(hz, -hy, hz, -hy + ch);
      prof.lineTo(hz, hy - ch);
      prof.quadraticCurveTo(hz, hy, hz - ch, hy);
      prof.quadraticCurveTo(0, hy + Math.min(0.006, hy * 0.28), -hz + ch, hy);
      prof.quadraticCurveTo(-hz, hy, -hz, hy - ch);
      prof.lineTo(-hz, -hy + ch);
      prof.quadraticCurveTo(-hz, -hy, -hz + ch, -hy);
      prof.closePath();

      const steps = crownArch > 0 ? 12 : 4;
      const geo = new THREE.ExtrudeGeometry(prof, {
        depth: lengthX - 0.012,
        steps,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.0045,
        bevelSegments: 2,
        curveSegments: 4,
      });
      // Extrude runs along +Z; rotate +90deg around Y so plank spans X in [-lengthX/2, +lengthX/2]
      geo.translate(0, 0, -(lengthX - 0.012) * 0.5);
      geo.rotateY(Math.PI * 0.5);
      if (crownArch > 0) {
        const pos = geo.attributes.position;
        const halfL = Math.max(0.1, lengthX * 0.5);
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i);
          const u = Math.min(1, Math.abs(px) / halfL);
          const lift = Math.cos(u * Math.PI * 0.5);
          // Graceful Fontaine arched crest rail peaking gently at center
          pos.setY(i, pos.getY(i) + lift * lift * crownArch);
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
      }
      applyVerticalCavityAO(geo, {
        shadowColor: 0x6b5648,
        bottomBand: 0.35,
        bottomStrength: 0.16,
        downwardStrength: 0.18,
        maxDarken: 0.24,
      });
      return geo;
    };

    // 1. Ergonomically contoured 4-slat scooped seat & 3-slat spaced lumbar backrest (natural ~2cm gaps)
    const seatProfile = [
      // [y, z, tiltX, depth]
      [0.436, 0.215, 0.34, 0.090],  // rolled waterfall front knee edge
      [0.454, 0.105, 0.06, 0.096],  // front thigh support
      [0.446, -0.015, -0.06, 0.096], // gently scooped seat pocket (~0.45m seat height)
      [0.450, -0.135, -0.16, 0.094], // rear pelvis cradle
    ];
    const backProfile = [
      // [y, z, tiltX, height, crownArch]
      [0.585, -0.258, -0.22, 0.098, 0.0],
      [0.725, -0.294, -0.19, 0.102, 0.0],
      [0.885, -0.328, -0.15, 0.120, 0.036], // graceful gently-arched top crest rail
    ];

    seatProfile.forEach(([sy, sz, rx, sd]) => {
      const slat = makeBeveledSlatGeo(benchW, 0.034, sd, 0);
      slat.rotateX(rx);
      slat.translate(0, sy, sz);
      woodGeos.push(slat);

      // Paired domed brass carriage bolt rivets with washer collars at left, center & right straps
      const cosR = Math.cos(rx);
      const sinR = Math.sin(rx);
      const normalY = cosR * 0.0185;
      const normalZ = sinR * 0.0185;
      [-0.76, 0, 0.76].forEach((bx) => {
        for (const dz of [-0.020, 0.020]) {
          const rzY = -sinR * dz;
          const rzZ = cosR * dz;
          const rivet = new THREE.SphereGeometry(0.0105, 7, 5);
          rivet.scale(1.0, 0.48, 1.0);
          rivet.rotateX(rx);
          rivet.translate(bx, sy + normalY + rzY, sz + normalZ + rzZ);
          brassGeos.push(rivet);
        }
      });
    });

    backProfile.forEach(([by, bz, rx, bh, arch], bIdx) => {
      // Slat lies in XY plane (height bh along Y, thickness 0.032 along Z)
      const slat = makeBeveledSlatGeo(benchW, bh, 0.032, arch);
      slat.rotateX(rx);
      slat.translate(0, by, bz);
      woodGeos.push(slat);

      const cosR = Math.cos(rx);
      const sinR = Math.sin(rx);
      [-0.76, 0, 0.76].forEach((bx) => {
        const u = Math.min(1, Math.abs(bx) / (benchW * 0.5));
        const archLift = arch > 0 ? Math.pow(Math.cos(u * Math.PI * 0.5), 2) * arch : 0;
        for (const dy of [-0.022, 0.022]) {
          const ly = dy + archLift;
          const wy = by + ly * cosR - 0.018 * sinR;
          const wz = bz + ly * sinR + 0.018 * cosR;
          const rivet = new THREE.SphereGeometry(0.0105, 7, 5);
          rivet.scale(1.0, 1.0, 0.48);
          rivet.rotateX(rx);
          rivet.translate(bx, wy, wz);
          brassGeos.push(rivet);
        }
      });

      // Sculpted Champagne-Gold Crest Trim Molding along top edge of backrest + center heraldic medallion
      if (bIdx === backProfile.length - 1) {
        const crestPts = [];
        const crestSegs = 14;
        const halfW = benchW * 0.5 + 0.008;
        const topOffY = bh * 0.5 + 0.008;
        for (let k = 0; k <= crestSegs; k++) {
          const t = k / crestSegs;
          const cx = -halfW + t * halfW * 2;
          const u = Math.min(1, Math.abs(cx) / halfW);
          const lift = Math.pow(Math.cos(u * Math.PI * 0.5), 2) * arch;
          const ly = topOffY + lift;
          crestPts.push(new THREE.Vector3(cx, by + ly * cosR, bz + ly * sinR));
        }
        const crestCurve = new THREE.CatmullRomCurve3(crestPts);
        brassGeos.push(new THREE.TubeGeometry(crestCurve, 24, 0.0115, 8, false));

        // End finial caps on both sides of the champagne-gold top trim
        for (const sx of [-1, 1]) {
          const endPt = crestPts[sx < 0 ? 0 : crestPts.length - 1];
          const finialBall = new THREE.SphereGeometry(0.016, 8, 6);
          finialBall.translate(endPt.x, endPt.y, endPt.z);
          brassGeos.push(finialBall);
        }

        // Central Fontaine diamond brass crest clasp crowning the arched backrest
        const midPt = crestPts[Math.floor(crestPts.length / 2)];
        const crestClasp = new THREE.OctahedronGeometry(0.032, 0);
        crestClasp.scale(1.35, 0.85, 0.55);
        crestClasp.rotateX(rx);
        crestClasp.translate(midPt.x, midPt.y - 0.012, midPt.z + 0.012);
        brassGeos.push(crestClasp);
      }
    });

    // 2. Fontaine Ornate Cabriole Wrought-Iron Scrollwork Side Frames & Armrests (lx = ±0.76 preserved!)
    const buildSideFrame = (lx, withArm) => {
      // Sweeping ergonomic cradle spine hugging underside of seat slats & rear of backrest
      const cradle = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.408, 0.228),
        new THREE.Vector3(lx, 0.422, 0.08),
        new THREE.Vector3(lx, 0.420, -0.14),
        new THREE.Vector3(lx, 0.465, -0.242),
        new THREE.Vector3(lx, 0.68, -0.302),
        new THREE.Vector3(lx, 0.945, -0.355),
      ]);
      ironGeos.push(new THREE.TubeGeometry(cradle, 26, 0.019, 8, false));

      if (!withArm) return;

      // Grounded stepped octagonal cast-iron foot pads (bottom flush at EXACT y = 0.000!)
      [0.27, -0.29].forEach((fz) => {
        const pad = new THREE.LatheGeometry([
          new THREE.Vector2(0.002, 0.0),
          new THREE.Vector2(0.048, 0.0),
          new THREE.Vector2(0.046, 0.012),
          new THREE.Vector2(0.038, 0.022),
          new THREE.Vector2(0.032, 0.036),
          new THREE.Vector2(0.002, 0.038),
        ], 8);
        pad.translate(lx, 0.0, fz);
        ironGeos.push(pad);

        // Champagne-gold cast ankle collar atop each foot pad
        const ankleRing = new THREE.TorusGeometry(0.033, 0.0055, 6, 12);
        ankleRing.rotateX(Math.PI * 0.5);
        ankleRing.translate(lx, 0.034, fz);
        brassGeos.push(ankleRing);
      });

      // Sweeping front cabriole leg (starts solidly inside foot pad at y = 0.026 so minY stays strictly 0.000!)
      const frontLeg = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.026, 0.27),
        new THREE.Vector3(lx, 0.145, 0.215),
        new THREE.Vector3(lx, 0.305, 0.232),
        new THREE.Vector3(lx, 0.430, 0.205),
        new THREE.Vector3(lx, 0.625, 0.192),
      ]);
      ironGeos.push(new THREE.TubeGeometry(frontLeg, 20, 0.023, 8, false));

      // Sweeping rear cabriole leg (anchored cleanly at y = 0.026 inside rear foot pad)
      const rearLeg = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.026, -0.29),
        new THREE.Vector3(lx, 0.165, -0.222),
        new THREE.Vector3(lx, 0.355, -0.232),
        new THREE.Vector3(lx, 0.485, -0.250),
      ]);
      ironGeos.push(new THREE.TubeGeometry(rearLeg, 16, 0.023, 8, false));

      // Flowing curved wrought-iron armrest terminating in a spiral volute scroll + walnut hand-rest pad
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.725, -0.312),
        new THREE.Vector3(lx, 0.688, -0.07),
        new THREE.Vector3(lx, 0.642, 0.16),
        new THREE.Vector3(lx, 0.602, 0.272),
        new THREE.Vector3(lx, 0.542, 0.244),
        new THREE.Vector3(lx, 0.562, 0.184),
      ]);
      ironGeos.push(new THREE.TubeGeometry(armCurve, 24, 0.020, 8, false));

      // Beveled walnut wood armrest grip cap sitting cleanly atop straight armrest span
      const armPad = makeBeveledSlatGeo(0.056, 0.022, 0.34, 0);
      armPad.rotateX(0.16);
      armPad.translate(lx, 0.678, 0.02);
      woodGeos.push(armPad);

      // Gold volute rosette stud inside the rolled armrest spiral
      const voluteStud = new THREE.CylinderGeometry(0.015, 0.015, 0.044, 10);
      voluteStud.rotateZ(Math.PI * 0.5);
      voluteStud.translate(lx, 0.576, 0.214);
      brassGeos.push(voluteStud);

      // Ornate Fontaine double C-scroll arch filigree filling lower leg bay + central brass blossom boss
      const lowerArch = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.16, 0.21),
        new THREE.Vector3(lx, 0.265, 0.08),
        new THREE.Vector3(lx, 0.295, -0.01),
        new THREE.Vector3(lx, 0.265, -0.10),
        new THREE.Vector3(lx, 0.16, -0.22),
      ]);
      ironGeos.push(new THREE.TubeGeometry(lowerArch, 18, 0.014, 7, false));

      // Paired mirrored C-scroll volute tendrils beneath the arch
      for (const zDir of [-1, 1]) {
        const cScroll = new THREE.CatmullRomCurve3([
          new THREE.Vector3(lx, 0.275, zDir * 0.02),
          new THREE.Vector3(lx, 0.215, zDir * 0.085),
          new THREE.Vector3(lx, 0.145, zDir * 0.065),
          new THREE.Vector3(lx, 0.155, zDir * 0.015),
        ]);
        ironGeos.push(new THREE.TubeGeometry(cScroll, 12, 0.0105, 6, false));
      }
      const lowerBoss = new THREE.SphereGeometry(0.020, 8, 6);
      lowerBoss.scale(0.85, 1.0, 1.0);
      lowerBoss.translate(lx, 0.286, -0.01);
      brassGeos.push(lowerBoss);

      // Graceful double-loop S-scroll filigree filling the waist panel between seat & armrest
      const sideVoluteA = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.445, -0.185),
        new THREE.Vector3(lx, 0.575, -0.145),
        new THREE.Vector3(lx, 0.625, 0.005),
        new THREE.Vector3(lx, 0.545, 0.085),
        new THREE.Vector3(lx, 0.502, 0.015),
      ]);
      ironGeos.push(new THREE.TubeGeometry(sideVoluteA, 18, 0.0125, 7, false));

      const sideVoluteB = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.455, 0.175),
        new THREE.Vector3(lx, 0.555, 0.145),
        new THREE.Vector3(lx, 0.595, 0.055),
        new THREE.Vector3(lx, 0.545, 0.012),
      ]);
      ironGeos.push(new THREE.TubeGeometry(sideVoluteB, 14, 0.011, 6, false));

      const sideRosette = new THREE.OctahedronGeometry(0.020, 0);
      sideRosette.scale(0.65, 1.0, 1.0);
      sideRosette.translate(lx, 0.545, 0.018);
      brassGeos.push(sideRosette);
    };

    buildSideFrame(-0.76, true);
    buildSideFrame(0.76, true);
    buildSideFrame(0.0, false); // central under-seat & backrest reinforcement spine

    // 3. Rear Wrought-Iron Diagonal X-Brace Cross-Struts + Under-Seat Tie + Brass Center Rosette
    const strut1 = new THREE.LineCurve3(new THREE.Vector3(-0.76, 0.165, -0.225), new THREE.Vector3(0.76, 0.455, -0.245));
    const strut2 = new THREE.LineCurve3(new THREE.Vector3(0.76, 0.165, -0.225), new THREE.Vector3(-0.76, 0.455, -0.245));
    const underTie = new THREE.LineCurve3(new THREE.Vector3(-0.76, 0.418, 0.05), new THREE.Vector3(0.76, 0.418, 0.05));
    const backTie = new THREE.LineCurve3(new THREE.Vector3(-0.76, 0.435, -0.235), new THREE.Vector3(0.76, 0.435, -0.235));
    ironGeos.push(
      new THREE.TubeGeometry(strut1, 2, 0.014, 6, false),
      new THREE.TubeGeometry(strut2, 2, 0.014, 6, false),
      new THREE.TubeGeometry(underTie, 2, 0.014, 6, false),
      new THREE.TubeGeometry(backTie, 2, 0.013, 6, false)
    );
    const xBoss = new THREE.CylinderGeometry(0.032, 0.032, 0.024, 10);
    xBoss.rotateX(Math.PI * 0.5);
    xBoss.translate(0, 0.310, -0.235);
    brassGeos.push(xBoss);

    const woodMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(woodGeos)), woodMat);
    woodMesh.castShadow = true;
    woodMesh.receiveShadow = true;
    const ironMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(ironGeos)), ironMat);
    ironMesh.castShadow = true;
    ironMesh.receiveShadow = true;
    const brassMesh = new THREE.Mesh(tracker.geo(mergeIndexedGeometries(brassGeos)), brassMat);
    brassMesh.castShadow = true;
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
  /**
   * Multi-faceted 8-sided beveled double-bipyramid cut crystal prism geometry
   * with sharp flat per-facet normals (zero plastic clay cones!).
   */
  function buildFacetedCrystalBipyramidGeo(radius = 0.056, topH = 0.072, botH = 0.118, girdleH = 0.022) {
    const r = Math.max(0.01, radius);
    const halfG = Math.max(0.004, girdleH * 0.5);
    const sides = 8;
    const upperRing = [];
    const lowerRing = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const rMod = r * (i % 2 === 0 ? 1.04 : 0.96);
      upperRing.push([Math.cos(a) * rMod * 0.94, halfG, Math.sin(a) * rMod * 0.94]);
      lowerRing.push([Math.cos(a) * rMod, -halfG, Math.sin(a) * rMod]);
    }
    const topApex = [0, halfG + Math.max(0.015, topH), 0];
    const botApex = [0, -halfG - Math.max(0.02, botH), 0];
    const pos = [];
    const uv = [];
    const pushTri = (a, b, c, ua, ub, uc) => {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    };
    for (let i = 0; i < sides; i++) {
      const ni = (i + 1) % sides;
      const u0 = i / sides;
      const u1 = (i + 1) / sides;
      const um = (u0 + u1) * 0.5;
      // Upper crown facet
      pushTri(upperRing[i], upperRing[ni], topApex, [u0, 0.58], [u1, 0.58], [um, 1.0]);
      // Equatorial beveled girdle facet (2 tris)
      pushTri(lowerRing[i], lowerRing[ni], upperRing[ni], [u0, 0.42], [u1, 0.42], [u1, 0.58]);
      pushTri(lowerRing[i], upperRing[ni], upperRing[i], [u0, 0.42], [u1, 0.58], [u0, 0.58]);
      // Elongated lower pavilion jewel facet
      pushTri(lowerRing[ni], lowerRing[i], botApex, [u1, 0.42], [u0, 0.42], [um, 0.0]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * SwiftShader + GPU 100% compatible physical-feel Fresnel Ice-Crystal ShaderMaterial
   * (NEVER uses MeshPhysicalMaterial.transmission; luminous crystalline rim + ice-cyan/violet core + candle glints).
   */
  function createCrystalPrismShaderMat(scopeOrTracker, {
    coreColor = 0x2a76f0,
    violetTint = 0x8668f6,
    rimColor = 0xe8faff,
    warmGlint = 0xffe4a8,
    opacity = 0.86,
  } = {}) {
    return scopeOrTracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uCoreColor: { value: new THREE.Color(coreColor) },
        uVioletTint: { value: new THREE.Color(violetTint) },
        uRimColor: { value: new THREE.Color(rimColor) },
        uWarmGlint: { value: new THREE.Color(warmGlint) },
        uOpacity: { value: opacity },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        varying vec3 vWorldNormal;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vec4 localP = vec4(position, 1.0);
          vec3 localN = normal;
          #ifdef USE_INSTANCING
            localP = instanceMatrix * localP;
            localN = mat3(instanceMatrix) * localN;
          #endif
          vec4 mvPos = modelViewMatrix * localP;
          vViewPos = -mvPos.xyz;
          vNormalV = normalize(normalMatrix * localN);
          vWorldNormal = normalize(mat3(modelMatrix) * localN);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uCoreColor;
        uniform vec3 uVioletTint;
        uniform vec3 uRimColor;
        uniform vec3 uWarmGlint;
        uniform float uOpacity;
        uniform float uTime;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        varying vec3 vWorldNormal;
        varying vec3 vLocalPos;
        void main() {
          vec3 N = normalize(vNormalV);
          if (!gl_FrontFacing) N = -N;
          vec3 V = normalize(vViewPos);
          vec3 WN = normalize(vWorldNormal);

          float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.25);

          // Prismatic internal dispersion across cut facets (sapphire -> ice-cyan -> cathedral violet)
          float prismWave = 0.5 + 0.5 * sin(WN.x * 5.2 + WN.z * 4.4 + vLocalPos.y * 12.0 + uTime * 0.55);
          vec3 coreCol = mix(uCoreColor, uVioletTint, prismWave * 0.46);
          // Internal cyan luminescence concentrated around the crystal heart
          float heartGlow = pow(ndotv, 1.45) * 0.58 + 0.34;
          vec3 body = coreCol * (0.78 + heartGlow * 0.85) + vec3(0.18, 0.55, 0.78) * (0.35 + 0.35 * WN.y);

          // Sharp dual synthetic cathedral specular glints (cool high-window + warm candle)
          vec3 Lcool = normalize(vec3(-0.55, 0.72, 0.42));
          vec3 Lwarm = normalize(vec3(0.42, 0.52, 0.74));
          vec3 Hcool = normalize(Lcool + V);
          vec3 Hwarm = normalize(Lwarm + V);
          float specCool = pow(max(dot(N, Hcool), 0.0), 42.0) * 1.45;
          float specWarm = pow(max(dot(N, Hwarm), 0.0), 34.0) * 0.82;
          float facetSparkle = (0.90 + 0.10 * sin(uTime * 3.4 + WN.x * 9.0 - WN.z * 7.0));

          vec3 col = mix(body, uRimColor * 1.28, clamp(fresnel * 0.92, 0.0, 1.0));
          col += uRimColor * specCool * facetSparkle + uWarmGlint * specWarm * facetSparkle;

          // Clear translucent jewel center with crisp luminous faceted edges
          float alpha = clamp(mix(0.44, 0.95, clamp(fresnel * 1.15 + specCool * 0.55 + specWarm * 0.35, 0.0, 1.0)) * uOpacity, 0.24, 0.96);
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }));
  }

  /**
   * AAA Forged Antique-Gold & Faceted Fresnel Ice-Crystal Cathedral Chandelier
   * Carved ceiling medallion + articulated oval chain links + central LatheGeometry turned brass spindle +
   * hammered antique champagne-brass PBR (`envMapIntensity: 1.35`, baked crevice AO) + concentric cathedral halo ring +
   * 6-12 S-curved radial arms, beaded rim bosses, graceful catenary filigree arcs, scalloped bobeches & beeswax candles +
   * cascading multi-faceted double-bipyramid cut crystals with physical Fresnel ice-cyan/violet shader!
   */
  function createChandelier(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const { radius = 1.45, candles = 8, withLight = true } = opts;
    const g = new THREE.Group();
    const R = Math.max(0.42, Number(radius) || 1.45);
    const count = Math.max(4, Math.min(16, Math.round(Number(candles) || 8)));
    const ironPbr = resolveIronPbr();

    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xd6b062,
      normalMap: ironPbr.normalMap,
      normalScale: new THREE.Vector2(0.44, 0.44),
      bumpMap: ironPbr.normalMap ? null : ironPbr.bumpMap,
      bumpScale: 0.010,
      roughnessMap: ironPbr.roughnessMap,
      roughness: 0.46,
      metalness: 0.90,
      envMapIntensity: 1.35,
      vertexColors: true,
    }));
    const chainGoldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xcfa85a,
      normalMap: ironPbr.normalMap,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughnessMap: ironPbr.roughnessMap,
      roughness: 0.48,
      metalness: 0.90,
      envMapIntensity: 1.35,
    }));
    const crystalMat = createCrystalPrismShaderMat(scope, {
      coreColor: 0x2674ee,
      violetTint: 0x8a64f4,
      rimColor: 0xecfbff,
      warmGlint: 0xffe4a6,
      opacity: 0.88,
    });
    const waxMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xfef5db, roughness: 0.56 }));
    const innerFlameMat = scope.mat(new THREE.MeshBasicMaterial({ color: 0xfffce6, toneMapped: false }));
    const outerFlameMat = scope.mat(new THREE.MeshBasicMaterial({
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
    brassGeos.push(new THREE.LatheGeometry(spindleProfile, 16));

    // Crown suspension loop connecting spindle top to metal chain
    const topLoop = new THREE.TorusGeometry(0.065, 0.016, 7, 14);
    topLoop.translate(0, 0.87, 0);
    brassGeos.push(topLoop);

    // 2. Ornate Beaded Outer Brass Ring + Inner Cathedral Halo Ring + S-Curved Radial Arms + Suspension Struts
    const mainRing = new THREE.TorusGeometry(R, 0.042, 10, 44);
    mainRing.rotateX(Math.PI * 0.5);
    brassGeos.push(mainRing);

    const upperTrimRing = new THREE.TorusGeometry(R * 0.985, 0.016, 7, 44);
    upperTrimRing.rotateX(Math.PI * 0.5);
    upperTrimRing.translate(0, 0.046, 0);
    brassGeos.push(upperTrimRing);

    const lowerTrimRing = new THREE.TorusGeometry(R * 0.985, 0.016, 7, 44);
    lowerTrimRing.rotateX(Math.PI * 0.5);
    lowerTrimRing.translate(0, -0.046, 0);
    brassGeos.push(lowerTrimRing);

    // Inner concentric cathedral astrolabe halo ring echoing grand vaulted fixtures
    const innerHaloR = R * 0.58;
    const innerHalo = new THREE.TorusGeometry(innerHaloR, 0.018, 8, 32);
    innerHalo.rotateX(Math.PI * 0.5);
    innerHalo.translate(0, 0.24, 0);
    brassGeos.push(innerHalo);

    // Delicate forged ornamental pearl/bead studs orbiting the outer ring between candles
    const beadCount = count * 2;
    for (let i = 0; i < beadCount; i++) {
      const a = ((i + 0.5) / beadCount) * Math.PI * 2;
      const stud = new THREE.OctahedronGeometry(0.022, 0);
      stud.scale(1.0, 0.72, 1.0);
      stud.translate(Math.cos(a) * (R + 0.042), 0.0, Math.sin(a) * (R + 0.042));
      brassGeos.push(stud);
    }

    // 6-12 S-curved TubeGeometry radial arms firmly connecting central hub -> outer brass ring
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
      brassGeos.push(new THREE.TubeGeometry(armCurve, 16, 0.021, 7, false));

      // Delicate inner filigree scroll curl tucked above each arm
      const curlCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * R * 0.34, -0.28, sa * R * 0.34),
        new THREE.Vector3(ca * R * 0.44, -0.08, sa * R * 0.44),
        new THREE.Vector3(ca * R * 0.28, -0.04, sa * R * 0.28),
      ]);
      brassGeos.push(new THREE.TubeGeometry(curlCurve, 10, 0.011, 6, false));
    }

    // Upper diagonal suspension struts + graceful catenary gold hanging arcs
    const strutCount = Math.max(4, Math.min(8, Math.floor(armCount / 2) * 2));
    for (let i = 0; i < strutCount; i++) {
      const a = (i / strutCount) * Math.PI * 2 + Math.PI / armCount;
      const ca = Math.cos(a), sa = Math.sin(a);
      const strut = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.11, 0.66, sa * 0.11),
        new THREE.Vector3(ca * innerHaloR, 0.25, sa * innerHaloR),
        new THREE.Vector3(ca * R, 0.03, sa * R),
      ]);
      brassGeos.push(new THREE.TubeGeometry(strut, 12, 0.012, 6, false));

      // Graceful catenary brass chain arc draped between adjacent upper struts
      const aNext = ((i + 1) / strutCount) * Math.PI * 2 + Math.PI / armCount;
      const aMid = (a + aNext) * 0.5;
      const chainArc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * R * 0.96, 0.04, Math.sin(a) * R * 0.96),
        new THREE.Vector3(Math.cos(aMid) * R * 0.88, -0.14, Math.sin(aMid) * R * 0.88),
        new THREE.Vector3(Math.cos(aNext) * R * 0.96, 0.04, Math.sin(aNext) * R * 0.96),
      ]);
      brassGeos.push(new THREE.TubeGeometry(chainArc, 10, 0.007, 5, false));
    }

    // 3. Articulated Oval Brass Suspension Chain Links (InstancedMesh, y = 0.92 .. 4.08)
    const linkGeo = scope.geo(new THREE.TorusGeometry(0.036, 0.011, 6, 12));
    linkGeo.scale(0.68, 1.28, 1.0);
    const linkSpacing = 0.072;
    const linkCount = Math.max(10, Math.floor((4.08 - 0.92) / linkSpacing));
    const chainInst = new THREE.InstancedMesh(linkGeo, chainGoldMat, linkCount);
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

    // 4. Sculpted Scalloped Brass Bobeche Saucers, Under-Mount Ringlets, Beeswax Pillars & Dual Flames
    const bobecheProfile = [
      new THREE.Vector2(0.002, -0.024),
      new THREE.Vector2(0.034, -0.018),
      new THREE.Vector2(0.056, 0.0),
      new THREE.Vector2(0.118, 0.026),
      new THREE.Vector2(0.136, 0.052),
      new THREE.Vector2(0.122, 0.058),
      new THREE.Vector2(0.066, 0.042),
      new THREE.Vector2(0.054, 0.092),
      new THREE.Vector2(0.002, 0.092),
    ];
    const flamePairs = [];
    const innerFlameGeo = scope.geo(new THREE.ConeGeometry(0.026, 0.11, 7));
    innerFlameGeo.translate(0, 0.055, 0);
    const outerFlameGeo = scope.geo(new THREE.SphereGeometry(0.044, 8, 8));
    outerFlameGeo.scale(0.75, 1.75, 0.75);
    outerFlameGeo.translate(0, 0.068, 0);

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const cx = Math.cos(a) * R;
      const cz = Math.sin(a) * R;

      const bob = new THREE.LatheGeometry(bobecheProfile, 14);
      bob.translate(cx, 0.02, cz);
      brassGeos.push(bob);

      // Tiny forged hanging eyelet beneath bobeche for cut-crystal prism suspension
      const eyelet = new THREE.TorusGeometry(0.020, 0.005, 5, 10);
      eyelet.rotateY(a);
      eyelet.translate(cx, -0.025, cz);
      brassGeos.push(eyelet);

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

    const mergedBrassGeo = scope.geo(mergeIndexedGeometries(brassGeos));
    applyVerticalCavityAO(mergedBrassGeo, {
      shadowColor: 0x6b5336,
      bottomBand: 0.12,
      bottomStrength: 0.16,
      topBand: 0.06,
      topStrength: 0.10,
      downwardStrength: 0.18,
    });
    g.add(
      new THREE.Mesh(mergedBrassGeo, goldMat),
      new THREE.Mesh(scope.geo(mergeIndexedGeometries(waxGeos)), waxMat)
    );

    // 5. Multi-Faceted Double-Bipyramid Cut-Crystal Prisms & Cathedral Halo Diamonds (InstancedMesh + Fresnel Shader!)
    const prismGeo = scope.geo(buildFacetedCrystalBipyramidGeo(0.056, 0.068, 0.115, 0.022));
    const crystalMatrices = [];

    // Hanging faceted crystal bipyramid prism beneath every candle bobeche
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * R, -0.155, Math.sin(a) * R);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(1.12, 1.32, 1.12);
      dummy.updateMatrix();
      crystalMatrices.push(dummy.matrix.clone());
    }
    // Mid-tier luminous cathedral crystal diamonds suspended along inner halo ring
    const haloDrops = Math.max(4, Math.min(8, Math.floor(count * 0.6)));
    for (let i = 0; i < haloDrops; i++) {
      const a = ((i + 0.5) / haloDrops) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * innerHaloR, 0.06, Math.sin(a) * innerHaloR);
      dummy.rotation.set(0, a + 0.3, 0);
      dummy.scale.set(1.38, 1.56, 1.38);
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
        dummy.position.set(Math.cos(ab) * cr, -0.05 - sag, Math.sin(ab) * cr);
        dummy.rotation.set(0, ab, 0);
        dummy.scale.set(0.56, 0.62, 0.56);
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
        dummy.scale.set(0.64, 0.72, 0.64);
        dummy.updateMatrix();
        crystalMatrices.push(dummy.matrix.clone());
      }
    }
    // Grand central faceted cut-crystal bipyramid jewel finial at bottom of spindle
    dummy.position.set(0, -0.74, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(2.05, 2.25, 2.05);
    dummy.updateMatrix();
    crystalMatrices.push(dummy.matrix.clone());

    const crystalInst = new THREE.InstancedMesh(prismGeo, crystalMat, crystalMatrices.length);
    crystalInst.renderOrder = 3;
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
      goldMat,
      crystalMat,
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
        if (crystalMat && crystalMat.uniforms && crystalMat.uniforms.uTime) {
          crystalMat.uniforms.uTime.value = t;
        }
        g.rotation.y = Math.sin(t * 0.35) * 0.04;
        if (light) light.intensity = 2.8 * s * boost;
      },
      dispose() {
        scope.dispose();
      },
    };
  }
  const createCrystalChandelier = createChandelier;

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
  function createFloorMarker(tracker, { color = 0x60a5fa, radius = 0.72, isPortal = true, opacity, showIdleGem = false } = {}) {
    const g = new THREE.Group();
    const srcCol = new THREE.Color(color);
    const isWarm = srcCol.r > srcCol.b + 0.10;
    const iceTone = new THREE.Color(0x6ec9f7);
    const goldTone = new THREE.Color(0xf0b25c);
    const ringCol = srcCol.clone().lerp(isWarm ? goldTone : iceTone, 0.55);
    const accentCol = new THREE.Color(isWarm ? 0xffe6b8 : 0xbae6fd);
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

          // Single gossamer-soft feathered star-ring at r = 0.78 (broadened & peak-softened)
          float dRing = abs(r - 0.78);
          float coreLine = exp(-(dRing * dRing) / (0.040 * 0.040));
          float softHalo = exp(-(dRing * dRing) / (0.095 * 0.095));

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
          float starGlint = exp(-(abs(sp.x) * 15.0 + abs(sp.y) * 24.0)) * 0.68;

          vec2 pr45 = vec2(0.70710678 * (pr.x - pr.y), 0.70710678 * (pr.x + pr.y));
          vec2 q45 = abs(pr45);
          if (q45.y > q45.x) q45 = q45.yx;
          vec2 sp45 = q45 - vec2(0.78, 0.0);
          float minorDot = exp(-dot(sp45, sp45) / (0.036 * 0.036)) * 0.36;

          float edgeMask = 1.0 - smoothstep(0.88, 0.99, r);
          float innerWhisper = smoothstep(0.76, 0.18, r) * 0.040;

          float pattern = (coreLine * 0.52 * starWave + softHalo * 0.44 + starGlint + minorDot + innerWhisper) * edgeMask;
          float alpha = clamp(pattern * uOpacity, 0.0, 0.48);
          if (alpha < 0.004) discard;

          vec3 col = mix(uColor, uAccent, clamp(starGlint * 0.82 + minorDot * 0.55 + coreLine * 0.18, 0.0, 0.68));
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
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
    gem.visible = showIdleGem === true;
    g.add(gem);

    const gemBaseOp = isPortal ? 0.54 : 0.44;
  
  return {
      group: g,
      ring,
      gem,
      update(elapsed) {
        if (gem.visible) {
          gem.position.y = (isPortal ? 1.45 : 1.18) + Math.sin(elapsed * 2.4) * 0.10;
          gem.rotation.y = elapsed * 1.25;
          gemMat.opacity = gemBaseOp + 0.08 * Math.sin(elapsed * 2.4);
        }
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
        // Three.js alphaMap samples the RGB green channel; fill opaque black base so feather writes smooth 0..255 grayscale
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
        // Smooth layered rounded rectangle for architectural pillars & tables (center 0.85, 50% 0.38, 82% 0.08, 100% 0.0)
        const steps = 48;
        const sampleCurve = (t) => {
          if (t >= 1.0) return 0.0;
          if (t >= 0.82) return 0.08 * ((1.0 - t) / 0.18);
          if (t >= 0.50) return 0.08 + 0.30 * ((0.82 - t) / 0.32);
          return 0.38 + 0.47 * ((0.50 - t) / 0.50);
        };
        for (let i = 1; i <= steps; i++) {
          const u = i / steps;
          const t = 1.0 - u;
          const pad = 8 + u * 68;
          const v = Math.round(sampleCurve(t) * 255);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          const x = pad, y = pad, rw = w - pad * 2, rh = h - pad * 2;
          const rr = Math.min(rw * 0.5, rh * 0.5, 44 - u * 26);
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
      // Three.js alphaMap samples the RGB green channel; fill opaque black base so white gradient composites smooth 0..255 grayscale
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx * 0.96);
      g.addColorStop(0.0, 'rgba(255,255,255,0.85)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.38)');
      g.addColorStop(0.82, 'rgba(255,255,255,0.08)');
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
    const styleLow = String(style || 'oak').trim().toLowerCase();
    const isFloweringCustom = styleLow === 'rose' || styleLow === 'wisteria';
    if (variant !== 'vine' && !isFloweringCustom && worldTex && typeof worldTex.foliageCluster === 'function') {
      return enforceClampUnitTex(worldTex.foliageCluster(style));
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

      // Left page: illuminated royal-blue frost-star emblem (zero text) + cursive ink lines
      ctx.fillStyle = '#1658eb';
      ctx.fillRect(28, 28, 34, 34);
      ctx.strokeStyle = '#e5c16b';
      ctx.lineWidth = 2;
      ctx.strokeRect(28, 28, 34, 34);
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.moveTo(45, 33);
      ctx.lineTo(48, 42);
      ctx.lineTo(57, 45);
      ctx.lineTo(48, 48);
      ctx.lineTo(45, 57);
      ctx.lineTo(42, 48);
      ctx.lineTo(33, 45);
      ctx.lineTo(42, 42);
      ctx.closePath();
      ctx.fill();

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

  /**
   * Route painting subject & seed to curated Louvre-grade GPT museum artwork keys in `worldTex.artTexture(key)`.
   */
  function resolveOilPaintingArtKey(subject = 'alpine', seed = 1) {
    const raw = String(subject || 'alpine').toLowerCase().trim();
    const sIdx = Math.abs(Math.floor(Number(seed) || 1));

    // 1. Aristocratic portraits / ancestors -> portrait_duke_1..6 (exact 1-based cycling matching portraitCanvas)
    if (/(portrait|duke|noble|ancestor|duchess|lord|lady)/.test(raw)) {
      const dukeNum = ((((sIdx - 1) % 6) + 6) % 6) + 1;
      return `portrait_duke_${dukeNum}`;
    }
    // 2. Sisters / family / dormitory trio -> painting_sisters_trio
    if (/(sister|family|trio|dorm)/.test(raw)) {
      return 'painting_sisters_trio';
    }
    // 3. Sacred / chapel / liturgy -> painting_chapel_sacred_1 / 2
    if (/(sacred|chapel|holy|lily|saint|cathedral|altar)/.test(raw)) {
      return (sIdx % 2 === 0) ? 'painting_chapel_sacred_2' : 'painting_chapel_sacred_1';
    }
    // 4. Mural / Seven Mountains -> mural_septem_montes
    if (/(mural|septem|montes|seven|fresco)/.test(raw)) {
      return 'mural_septem_montes';
    }
    // 5. Heraldic tapestry / crest -> painting_gallery_tapestry
    if (/(tapestry|crest|herald|woven)/.test(raw)) {
      return 'painting_gallery_tapestry';
    }
    // 6. Seascape / coast / harbor / lighthouse / beach -> painting_gallery_seascape
    if (/(sea|ocean|coast|harbor|harbour|lighthouse|beach|tide|maritime)/.test(raw)) {
      return 'painting_gallery_seascape';
    }
    // 7. Star charts / arcane / celestial / sky -> painting_gallery_starchart
    if (/(star|astral|chart|magic|arcane|celestial|sky|constellation|cosmos|night|nebula)/.test(raw)) {
      return 'painting_gallery_starchart';
    }
    // 8. Still life / floral / tea / garden -> painting_gallery_stilllife or easel_garden_watercolor
    if (/(garden|botanical|watercolor|easel|meadow|blossom)/.test(raw)) {
      return 'easel_garden_watercolor';
    }
    if (/(still|flower|floral|rose|tea|vase|fruit|banquet|table)/.test(raw)) {
      return (sIdx % 2 === 1) ? 'easel_garden_watercolor' : 'painting_gallery_stilllife';
    }
    // 9. Landscapes / alpine / estate / castle / forest / default:
    //    Curated museum rotation across alpine / seascape / stilllife / watercolor / starchart by seed
    if (raw === 'alpine' && sIdx <= 2) {
      return 'painting_gallery_alpine';
    }
    const galleryPool = [
      'painting_gallery_alpine',
      'painting_gallery_seascape',
      'painting_gallery_stilllife',
      'easel_garden_watercolor',
      'painting_gallery_starchart',
    ];
    const rotOffset = (raw === 'estate' || raw === 'manor') ? 3 : 0;
    return galleryPool[(sIdx + rotOffset) % galleryPool.length];
  }

  function getOilPaintingTex(subject = 'alpine', seed = 1) {
    if (worldTex && typeof worldTex.artTexture === 'function') {
      const artKey = resolveOilPaintingArtKey(subject, seed);
      const museumTex = worldTex.artTexture(artKey);
      if (museumTex) return enforceClampUnitTex(museumTex);
    }
    const rawSubj = String(subject || 'alpine').toLowerCase();
    if (/(portrait|duke|noble|ancestor)/.test(rawSubj) && worldTex && typeof worldTex.portraitCanvas === 'function') {
      return enforceClampUnitTex(worldTex.portraitCanvas(seed));
    }
    const key = `oilPainting_${subject}_${seed}`;
    const isPortrait = rawSubj === 'stilllife' || rawSubj === 'portrait';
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
    return getSharedCanvasTex('wet_puddle_sheen_v2', 256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createRadialGradient(w * 0.46, h * 0.42, 8, w * 0.5, h * 0.5, w * 0.49);
      g.addColorStop(0.0, 'rgba(22, 40, 74, 0.72)');
      g.addColorStop(0.48, 'rgba(16, 30, 58, 0.50)');
      g.addColorStop(0.80, 'rgba(12, 22, 44, 0.18)');
      g.addColorStop(1.0, 'rgba(8, 16, 34, 0.0)');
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
      // Always fogged: the fog chunk is replaced by the shared aerial-perspective blend below
      fog: true,
      side: THREE.FrontSide,
    }));
    const aerialFogWeight = { value: fog === false ? 0.0 : 0.45 };
    // Night-window backdrops are lit by the scene (their emissive map is the windows), so no time grade
    const aerialGradeMix = { value: hasNightWindows ? 0.0 : 1.0 };
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uAerialAmount = BACKDROP_AERIAL.uAerialAmount;
      shader.uniforms.uAerialDesat = BACKDROP_AERIAL.uAerialDesat;
      shader.uniforms.uAerialGrade = BACKDROP_AERIAL.uAerialGrade;
      shader.uniforms.uAerialFogWeight = aerialFogWeight;
      shader.uniforms.uAerialGradeMix = aerialGradeMix;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
uniform float uAerialAmount;
uniform float uAerialDesat;
uniform vec3 uAerialGrade;
uniform float uAerialFogWeight;
uniform float uAerialGradeMix;`)
        .replace('#include <fog_fragment>', `#ifdef USE_FOG
  gl_FragColor.rgb *= mix(vec3(1.0), uAerialGrade, uAerialGradeMix);
  float bdLum = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(bdLum), uAerialDesat);
  #ifdef FOG_EXP2
    float bdFog = 1.0 - exp(- fogDensity * fogDensity * vFogDepth * vFogDepth);
  #else
    float bdFog = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  float bdAerial = clamp(uAerialAmount + bdFog * uAerialFogWeight, 0.0, 0.92);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, bdAerial);
#endif`);
    };
    mat.customProgramCacheKey = () => 'w3d-backdrop-aerial-v1';

    const mesh = new THREE.Mesh(geo, mat);
    g.add(mesh);

    const baseTintCol = new THREE.Color(tint);

    function update(elapsed = 0, env = null, cameraX = undefined) {
      const camX = typeof cameraX === 'number'
        ? cameraX
        : (env && typeof env.cameraX === 'number' ? env.cameraX : 0);
      if (parallax) {
        const shift = Math.max(-width * 0.09, Math.min(width * 0.09, camX * parallax));
        mesh.position.x = shift;
      }
      if (env) {
        // Time-of-day colour now comes from the shared aerial grade (relative to the painting's
        // native time), so the plane keeps its authored tint and self-illumination here.
        const dusk = env.duskFactor || 0;
        const night = env.nightFactor || 0;
        mat.color.copy(baseTintCol);
        if (hasNightWindows) {
          const twinkle = 0.92 + 0.08 * Math.sin(elapsed * 2.4);
          mat.emissiveIntensity = baseEmissive * (0.12 + dusk * 0.85 + night * 1.35) * twinkle;
        } else {
          mat.emissiveIntensity = baseEmissive;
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
    let opacity = 0.30;
    let y = 0.008;
    let color = 0x162238;
    let shape = 'oval';

    if (isTracker(arg1)) {
      extTracker = arg1;
      if (arg2 && typeof arg2 === 'object') {
        w = arg2.w ?? arg2.width ?? 1.4;
        d = arg2.d ?? arg2.depth ?? w;
        opacity = arg2.opacity ?? 0.30;
        y = arg2.y ?? 0.008;
        color = arg2.color ?? 0x162238;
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
      opacity = arg1.opacity ?? 0.30;
      y = arg1.y ?? 0.008;
      color = arg1.color ?? 0x162238;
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
   * 3. Fontaine 3A Sculpted Gothic Arch & Tracery Ribs (THREE.Shape + ExtrudeGeometry)
   * Eliminates smooth white-plastic tube arches with stepped chamfered plinth + torus base,
   * springline impost capital molding + fitted champagne-gold belt, dual-stepped archivolt
   * ridge + outer hood-mold + gilded fillet, and double-sided faceted keystone with gold studs.
   * Strictly preserves outer bounding envelope & clear opening width/height (zero new clipping).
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

    // Pure monolithic carved marble / fine stone PBR with crisp micro-relief & baked seam AO
    const stonePbr = resolveCarvedMarblePbr('porcelain');
    const metalPbr = resolveIronPbr();
    const stoneMat = scope.mat(new THREE.MeshStandardMaterial({
      color,
      map: stonePbr.map,
      normalMap: stonePbr.normalMap || worldTex?.normals?.marble || worldTex?.normals?.plaster || null,
      normalScale: new THREE.Vector2(0.56, 0.56),
      bumpMap: stonePbr.normalMap ? null : (getBumpTex('marble') || getBumpTex('plaster')),
      bumpScale: 0.016,
      roughnessMap: stonePbr.roughnessMap || getRoughTex('marble') || getRoughTex('plaster'),
      roughness: stonePbr.map ? 0.62 : 0.66,
      metalness: 0.05,
      vertexColors: true,
    }));
    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: accentColor,
      normalMap: metalPbr.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: metalPbr.roughnessMap,
      roughness: 0.34,
      metalness: 0.88,
      envMapIntensity: 1.38,
    }));

    // Helper: create a crisp chamfered rectangular architectural block (horizontal slab/plinth/abacus/belt)
    // Strictly stays inside widthX x heightY x depthZ with clean 45-deg faceted bevels
    const makeChamferBlock = (wX, hY, dZ, ch = 0.02) => {
      const safeCh = Math.min(ch, wX * 0.18, dZ * 0.18, hY * 0.32);
      const hw = wX * 0.5;
      const hd = dZ * 0.5;
      const sh = new THREE.Shape();
      sh.moveTo(-hw + safeCh, -hd);
      sh.lineTo(hw - safeCh, -hd);
      sh.lineTo(hw, -hd + safeCh);
      sh.lineTo(hw, hd - safeCh);
      sh.lineTo(hw - safeCh, hd);
      sh.lineTo(-hw + safeCh, hd);
      sh.lineTo(-hw, hd - safeCh);
      sh.lineTo(-hw, -hd + safeCh);
      sh.closePath();
      const bThick = Math.min(safeCh * 0.65, hY * 0.24);
      const coreH = Math.max(0.004, hY - bThick * 2);
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: coreH,
        bevelEnabled: bThick > 0.001,
        bevelThickness: bThick,
        bevelSize: safeCh * 0.45,
        bevelSegments: 1,
      });
      // Extrude along +Z -> rotate -90deg X so extrusion rises cleanly along +Y in [0, hY]
      geo.rotateX(-Math.PI * 0.5);
      geo.translate(0, bThick, 0);
      return geo;
    };

    // Helper: build a stepped horizontal chamfered rectangular gold collar frame hugging a pillar
    const makeFittedGoldBand = (wX, dZ, tubeR, yCenter) => {
      const hw = wX * 0.5;
      const hd = dZ * 0.5;
      const ch = Math.min(wX, dZ) * 0.10;
      const pts = [
        new THREE.Vector3(-hw + ch, yCenter, hd),
        new THREE.Vector3(hw - ch, yCenter, hd),
        new THREE.Vector3(hw, yCenter, hd - ch),
        new THREE.Vector3(hw, yCenter, -hd + ch),
        new THREE.Vector3(hw - ch, yCenter, -hd),
        new THREE.Vector3(-hw + ch, yCenter, -hd),
        new THREE.Vector3(-hw, yCenter, -hd + ch),
        new THREE.Vector3(-hw, yCenter, hd - ch),
      ];
      const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.12);
      return new THREE.TubeGeometry(curve, 32, tubeR, 7, true);
    };

    // Helper: sample quadratic Gothic arch curve matching main arch geometry
    const evalQuadArchPt = (halfW, rise, t) => {
      const omt = 1 - t;
      // P0=(-halfW, springY), P1=(-halfW, springY + rise * 0.62), P2=(0, springY + rise)
      const x = omt * omt * (-halfW) + 2 * omt * t * (-halfW);
      const y = omt * omt * springY + 2 * omt * t * (springY + rise * 0.62) + t * t * (springY + rise);
      return { x, y };
    };

    const mainBevelSize = Math.min(0.026, fw * 0.085);
    const mainBevelThick = Math.min(0.036, depth * 0.095);
    const mainCoreDepth = Math.max(0.04, depth - mainBevelThick * 2);

    // 1. Primary Carved Stone Arch Body (crisp architectural bevels, zero puffy plastic tube silhouette)
    const archShape = new THREE.Shape();
    archShape.moveTo(-outerHalfW + mainBevelSize, mainBevelSize);
    archShape.lineTo(-outerHalfW + mainBevelSize, springY);
    archShape.quadraticCurveTo(-outerHalfW + mainBevelSize, springY + outerRise * 0.62, 0, outerApexY - mainBevelSize);
    archShape.quadraticCurveTo(outerHalfW - mainBevelSize, springY + outerRise * 0.62, outerHalfW - mainBevelSize, springY);
    archShape.lineTo(outerHalfW - mainBevelSize, mainBevelSize);
    archShape.lineTo(innerHalfW + mainBevelSize, mainBevelSize);
    archShape.lineTo(innerHalfW + mainBevelSize, springY);
    archShape.quadraticCurveTo(innerHalfW + mainBevelSize, springY + innerRise * 0.62, 0, innerApexY + mainBevelSize);
    archShape.quadraticCurveTo(-innerHalfW - mainBevelSize, springY + innerRise * 0.62, -innerHalfW - mainBevelSize, springY);
    archShape.lineTo(-innerHalfW - mainBevelSize, mainBevelSize);
    archShape.closePath();

    const archGeo = scope.geo(new THREE.ExtrudeGeometry(archShape, {
      depth: mainCoreDepth,
      bevelEnabled: true,
      bevelThickness: mainBevelThick,
      bevelSize: mainBevelSize,
      bevelSegments: 2,
      curveSegments: 26,
    }));
    archGeo.translate(0, 0, -mainCoreDepth * 0.5);
    applyVerticalCavityAO(archGeo, {
      minY: 0,
      maxY: outerApexY,
      bottomBand: 0.12,
      bottomStrength: 0.22,
      topBand: 0.06,
      topStrength: 0.10,
      downwardStrength: 0.19,
      cavityBands: [
        { y: 0.44, halfSpan: 0.22, strength: 0.16 },
        { y: springY - 0.12, halfSpan: 0.28, strength: 0.21 },
      ],
      intradosArch: { innerHalfW, springY, innerApexY, depth, strength: 0.20 },
    });
    const archMesh = new THREE.Mesh(archGeo, stoneMat);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    g.add(archMesh);

    const detailStoneGeos = [];
    const detailGoldGeos = [];

    // 2. Dual-Stepped Archivolt Ridge Layering:
    //    (a) Inner Stepped Archivolt Molding (framing inner opening with recessed reveal)
    const step1W = fw * 0.34;
    const step1Bev = Math.min(0.018, step1W * 0.14);
    const step1Depth = depth * 1.11;
    const step1CoreD = Math.max(0.04, step1Depth - step1Bev * 2);
    const step1Shape = new THREE.Shape();
    step1Shape.moveTo(-(innerHalfW + step1W) + step1Bev, step1Bev);
    step1Shape.lineTo(-(innerHalfW + step1W) + step1Bev, springY);
    step1Shape.quadraticCurveTo(-(innerHalfW + step1W) + step1Bev, springY + (innerRise + step1W) * 0.62, 0, innerApexY + step1W * 1.04 - step1Bev);
    step1Shape.quadraticCurveTo((innerHalfW + step1W) - step1Bev, springY + (innerRise + step1W) * 0.62, (innerHalfW + step1W) - step1Bev, springY);
    step1Shape.lineTo((innerHalfW + step1W) - step1Bev, step1Bev);
    step1Shape.lineTo(innerHalfW + step1Bev, step1Bev);
    step1Shape.lineTo(innerHalfW + step1Bev, springY);
    step1Shape.quadraticCurveTo(innerHalfW + step1Bev, springY + innerRise * 0.62, 0, innerApexY + step1Bev);
    step1Shape.quadraticCurveTo(-(innerHalfW + step1Bev), springY + innerRise * 0.62, -(innerHalfW + step1Bev), springY);
    step1Shape.lineTo(-(innerHalfW + step1Bev), step1Bev);
    step1Shape.closePath();

    const step1Geo = new THREE.ExtrudeGeometry(step1Shape, {
      depth: step1CoreD,
      bevelEnabled: true,
      bevelThickness: step1Bev,
      bevelSize: step1Bev * 0.85,
      bevelSegments: 2,
      curveSegments: 24,
    });
    step1Geo.translate(0, 0, -step1CoreD * 0.5);
    applyVerticalCavityAO(step1Geo, {
      minY: 0,
      maxY: innerApexY + step1W * 1.05,
      bottomBand: 0.12,
      bottomStrength: 0.22,
      topBand: 0.06,
      topStrength: 0.12,
      downwardStrength: 0.23,
      cavityBands: [
        { y: springY - 0.08, halfSpan: 0.24, strength: 0.22 },
      ],
      intradosArch: { innerHalfW, springY, innerApexY, depth: step1Depth, strength: 0.22 },
    });
    detailStoneGeos.push(step1Geo);

    //    (b) Outer Stepped Hood-Mold / Dripstone Ridge crowning the upper Gothic arch extrados (y >= springY)
    const hoodW = fw * 0.24;
    const hoodBev = Math.min(0.016, hoodW * 0.16);
    const hoodDepth = depth * 1.17;
    const hoodCoreD = Math.max(0.04, hoodDepth - hoodBev * 2);
    const hoodInnerHW = Math.max(innerHalfW + step1W + 0.015, outerHalfW - hoodW);
    const hoodInnerRise = Math.max(0.24, outerRise - hoodW * 1.06);
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-(outerHalfW - hoodBev), springY);
    hoodShape.quadraticCurveTo(-(outerHalfW - hoodBev), springY + outerRise * 0.62, 0, outerApexY - hoodBev);
    hoodShape.quadraticCurveTo(outerHalfW - hoodBev, springY + outerRise * 0.62, outerHalfW - hoodBev, springY);
    hoodShape.lineTo(hoodInnerHW, springY);
    hoodShape.quadraticCurveTo(hoodInnerHW, springY + hoodInnerRise * 0.62, 0, springY + hoodInnerRise);
    hoodShape.quadraticCurveTo(-hoodInnerHW, springY + hoodInnerRise * 0.62, -hoodInnerHW, springY);
    hoodShape.closePath();

    const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
      depth: hoodCoreD,
      bevelEnabled: true,
      bevelThickness: hoodBev,
      bevelSize: hoodBev * 0.82,
      bevelSegments: 2,
      curveSegments: 24,
    });
    hoodGeo.translate(0, 0, -hoodCoreD * 0.5);
    applyVerticalCavityAO(hoodGeo, {
      minY: springY,
      maxY: outerApexY,
      bottomBand: 0.16,
      bottomStrength: 0.22,
      downwardStrength: 0.26,
    });
    detailStoneGeos.push(hoodGeo);

    //    (c) Delicate Champagne-Gold Archivolt Fillet Beads along the stepped valley on both front & back faces
    const filletHalfW = innerHalfW + fw * 0.54;
    const filletRise = innerRise + (outerRise - innerRise) * 0.54;
    const filletZ = depth * 0.50 + 0.008;
    const filletR = Math.min(0.011, Math.max(0.0055, fw * 0.029));
    for (const side of [-1, 1]) {
      const fPts = [];
      for (let k = 0; k <= 12; k++) {
        const t = (k / 12) * 0.89; // terminates cleanly into the faceted keystone flank
        const pt = evalQuadArchPt(filletHalfW, filletRise, t);
        fPts.push(new THREE.Vector3(side * Math.abs(pt.x), pt.y, 0));
      }
      const fCurve = new THREE.CatmullRomCurve3(fPts);
      for (const zSign of [-1, 1]) {
        const fGeo = new THREE.TubeGeometry(fCurve, 18, filletR, 6, false);
        fGeo.translate(0, 0, zSign * filletZ);
        detailGoldGeos.push(fGeo);
      }
    }

    // 3. Double-Sided Sculpted Faceted Gothic Keystone + Crown Cap + Gold Studs (strictly <= outerApexY)
    const ksCenterY = (outerApexY + innerApexY) * 0.5;
    const maxKsHalfH = Math.max(0.10, Math.min(fw * 0.50, outerApexY - ksCenterY - 0.008));
    const ksH = maxKsHalfH * 2.0;
    const ksTopW = fw * 0.48;
    const ksBotW = fw * 0.27;
    const ksBev = Math.min(0.026, fw * 0.075);
    const ksDepth = depth * 1.24;
    const ksCoreD = Math.max(0.04, ksDepth - ksBev * 2);

    const ksShape = new THREE.Shape();
    ksShape.moveTo(-ksTopW * 0.86, ksH * 0.5);
    ksShape.lineTo(ksTopW * 0.86, ksH * 0.5);
    ksShape.lineTo(ksTopW, ksH * 0.34);
    ksShape.lineTo(ksBotW, -ksH * 0.5);
    ksShape.lineTo(-ksBotW, -ksH * 0.5);
    ksShape.lineTo(-ksTopW, ksH * 0.34);
    ksShape.closePath();

    const keyGeo = new THREE.ExtrudeGeometry(ksShape, {
      depth: ksCoreD,
      bevelEnabled: true,
      bevelThickness: ksBev,
      bevelSize: ksBev * 0.90,
      bevelSegments: 2,
    });
    keyGeo.translate(0, ksCenterY, -ksCoreD * 0.5);
    applyVerticalCavityAO(keyGeo, { bottomBand: 0.30, bottomStrength: 0.22, downwardStrength: 0.24 });
    detailStoneGeos.push(keyGeo);

    // Sculpted stepped keystone crown cornice cap sitting flush under outerApexY
    const ksCapH = Math.min(0.065, fw * 0.16);
    const ksCapGeo = makeChamferBlock(ksTopW * 2.16, ksCapH, ksDepth * 1.03, 0.016);
    ksCapGeo.translate(0, Math.min(outerApexY - ksCapH - 0.002, ksCenterY + ksH * 0.5 - ksCapH * 0.35), 0);
    applyVerticalCavityAO(ksCapGeo, { bottomBand: 0.45, bottomStrength: 0.20, downwardStrength: 0.22 });
    detailStoneGeos.push(ksCapGeo);

    // Front & back raised faceted shield relief + multi-faceted champagne-gold diamond stud & corner rivets
    const studR = Math.min(0.088, fw * 0.21);
    for (const zSign of [-1, 1]) {
      const faceZ = zSign * (ksDepth * 0.5 + 0.004);
      // Secondary stepped diamond stone plaque on keystone face
      const shieldGeo = new THREE.OctahedronGeometry(studR * 1.55, 0);
      shieldGeo.scale(0.86, 1.24, 0.22);
      shieldGeo.translate(0, ksCenterY, faceZ);
      applyVerticalCavityAO(shieldGeo, { bottomBand: 0.35, bottomStrength: 0.16, downwardStrength: 0.18 });
      detailStoneGeos.push(shieldGeo);

      // Gilded faceted diamond center stud
      const keyGem = new THREE.OctahedronGeometry(studR * 0.95, 0);
      keyGem.scale(0.84, 1.18, 0.46);
      keyGem.translate(0, ksCenterY, faceZ + zSign * (studR * 0.20));
      detailGoldGeos.push(keyGem);

      // Gilded diamond bezel collar framing the center stud
      const bezelGeo = new THREE.TorusGeometry(studR * 1.18, Math.max(0.0045, studR * 0.13), 6, 4);
      bezelGeo.scale(0.84, 1.16, 0.65);
      bezelGeo.translate(0, ksCenterY, faceZ + zSign * (studR * 0.14));
      detailGoldGeos.push(bezelGeo);

      // 4 subtle gilded corner boss studs anchoring the keystone shield
      const pinR = Math.max(0.006, studR * 0.16);
      for (const [px, py] of [
        [-ksTopW * 0.56, ksH * 0.26],
        [ksTopW * 0.56, ksH * 0.26],
        [-ksBotW * 0.58, -ksH * 0.28],
        [ksBotW * 0.58, -ksH * 0.28],
      ]) {
        const pin = new THREE.OctahedronGeometry(pinR, 0);
        pin.scale(1.0, 1.0, 0.65);
        pin.translate(px, ksCenterY + py, faceZ + zSign * (pinR * 0.25));
        detailGoldGeos.push(pin);
      }
    }

    // 4. Stepped Chamfered Stone Plinth + Torus Base, Fluted Colonnette Ribs & Springline Impost Capitals
    const plinthTotalH = pillarBases ? Math.min(0.46, Math.max(0.24, springY * 0.18)) : 0.0;
    const capTotalH = pillarBases
      ? Math.min(0.44, Math.max(0.22, fw * 1.12))
      : Math.min(0.22, Math.max(0.12, fw * 0.78));
    const colBaseW = fw * 1.32; // compact stepped profile (strictly <= original 1.88*fw radial footprint!)
    const colBaseD = depth * 1.24;

    for (const side of [-1, 1]) {
      const cx = side * (innerHalfW + fw * 0.5);

      // 4a. Stepped Chamfered Plinth + Attic Torus Base (strictly minY === 0.000)
      if (pillarBases) {
        const h1 = plinthTotalH * 0.34;
        const h2 = plinthTotalH * 0.26;
        const hTorus = plinthTotalH - h1 - h2;

        // Tier 1: Wide grounded beveled rectangular plinth slab flush on y = 0.000
        const pTier1 = makeChamferBlock(colBaseW, h1, colBaseD, Math.min(0.032, fw * 0.10));
        pTier1.translate(cx, 0, 0);
        applyVerticalCavityAO(pTier1, { minY: 0, maxY: h1, bottomBand: 0.42, bottomStrength: 0.24, downwardStrength: 0.18 });
        detailStoneGeos.push(pTier1);

        // Tier 2: Stepped recessed beveled dado sub-plinth
        const pTier2 = makeChamferBlock(fw * 1.20, h2, depth * 1.16, Math.min(0.024, fw * 0.08));
        pTier2.translate(cx, h1, 0);
        applyVerticalCavityAO(pTier2, { minY: h1, maxY: h1 + h2, bottomBand: 0.32, bottomStrength: 0.20, downwardStrength: 0.18 });
        detailStoneGeos.push(pTier2);

        // Tier 3: Sculpted Attic Torus-Scotia-Torus transition collar bridging plinth into shaft
        const torusR = Math.min(fw * 0.62, depth * 0.56);
        const atticProf = [
          new THREE.Vector2(torusR * 0.96, 0.0),
          new THREE.Vector2(torusR * 1.06, hTorus * 0.22), // lower torus roll
          new THREE.Vector2(torusR * 0.94, hTorus * 0.42),
          new THREE.Vector2(torusR * 0.85, hTorus * 0.58), // concave scotia waist
          new THREE.Vector2(torusR * 0.95, hTorus * 0.78), // upper torus bead
          new THREE.Vector2(torusR * 0.84, hTorus * 1.00),
        ];
        const atticGeo = new THREE.LatheGeometry(atticProf, 12);
        atticGeo.rotateY(Math.PI / 12);
        atticGeo.scale((fw * 1.12) / Math.max(0.05, torusR * 2), 1.0, (depth * 1.10) / Math.max(0.05, torusR * 2));
        atticGeo.translate(cx, h1 + h2, 0);
        applyVerticalCavityAO(atticGeo, {
          minY: h1 + h2,
          maxY: plinthTotalH,
          bottomBand: 0.28,
          bottomStrength: 0.20,
          cavityBands: [{ y: h1 + h2 + hTorus * 0.58, halfSpan: hTorus * 0.22, strength: 0.22 }],
        });
        detailStoneGeos.push(atticGeo);

        // Fitted champagne-gold plinth accent fillet crowning the stepped sub-plinth
        const baseGold = makeFittedGoldBand(fw * 1.19, depth * 1.15, Math.min(0.011, fw * 0.032), h1 + h2);
        baseGold.translate(cx, 0, 0);
        detailGoldGeos.push(baseGold);

        if (withShadow) {
          const sh = createContactShadowDecal(scope, fw * 2.2, depth * 2.2, 0.40);
          sh.position.set(cx, 0.008, 0);
          g.add(sh);
        }
      }

      // 4b. Sculpted Half-Round Pilaster Colonnette Rib running up front & back of pier shaft
      const shaftStartY = plinthTotalH + 0.01;
      const shaftEndY = springY - capTotalH - 0.01;
      const shaftSpan = shaftEndY - shaftStartY;
      if (shaftSpan > 0.24) {
        const ribR = Math.min(0.034, fw * 0.11);
        for (const zSign of [-1, 1]) {
          const colRib = new THREE.CylinderGeometry(ribR * 0.94, ribR, shaftSpan, 8);
          colRib.translate(cx, shaftStartY + shaftSpan * 0.5, zSign * (depth * 0.5 + ribR * 0.28));
          applyVerticalCavityAO(colRib, {
            minY: shaftStartY,
            maxY: shaftEndY,
            bottomBand: 0.14,
            bottomStrength: 0.18,
            topBand: 0.14,
            topStrength: 0.18,
          });
          detailStoneGeos.push(colRib);
        }
      }

      // 4c. Springline Impost Capital Molding + Fitted Champagne-Gold Waist Belt (zero floating round rings!)
      const capY0 = springY - capTotalH;
      const neckH = capTotalH * 0.22;
      const bellH = capTotalH * 0.44;
      const abacusH = capTotalH * 0.34;
      const capScale = pillarBases ? 1.0 : 0.72;
      const cAbacusW = fw * (1.0 + 0.34 * capScale);
      const cAbacusD = depth * (1.0 + 0.24 * capScale);
      const cBellW = fw * (1.0 + 0.22 * capScale);
      const cBellD = depth * (1.0 + 0.17 * capScale);
      const cNeckW = fw * (1.0 + 0.12 * capScale);
      const cNeckD = depth * (1.0 + 0.11 * capScale);

      // Astragal necking collar
      const neckBlock = makeChamferBlock(cNeckW, neckH, cNeckD, Math.min(0.018, fw * 0.06));
      neckBlock.translate(cx, capY0, 0);
      applyVerticalCavityAO(neckBlock, { minY: capY0, maxY: capY0 + neckH, bottomBand: 0.45, bottomStrength: 0.22, downwardStrength: 0.22 });
      detailStoneGeos.push(neckBlock);

      // Flared cyma-recta capital bell block
      const bellBlock = makeChamferBlock(cBellW, bellH, cBellD, Math.min(0.024, fw * 0.08));
      bellBlock.translate(cx, capY0 + neckH, 0);
      applyVerticalCavityAO(bellBlock, {
        minY: capY0 + neckH,
        maxY: capY0 + neckH + bellH,
        bottomBand: 0.34,
        bottomStrength: 0.21,
        downwardStrength: 0.22,
      });
      detailStoneGeos.push(bellBlock);

      // Stepped chamfered impost abacus cornice flush at y = springY
      const abacusBlock = makeChamferBlock(cAbacusW, abacusH, cAbacusD, Math.min(0.024, fw * 0.08));
      abacusBlock.translate(cx, capY0 + neckH + bellH, 0);
      applyVerticalCavityAO(abacusBlock, {
        minY: capY0 + neckH + bellH,
        maxY: springY,
        bottomBand: 0.40,
        bottomStrength: 0.23,
        downwardStrength: 0.24,
      });
      detailStoneGeos.push(abacusBlock);

      // Double fitted rectangular champagne-gold waist belts hugging the impost capital cleanly
      const beltR = Math.min(0.014, Math.max(0.007, fw * 0.036));
      const lowerGoldBelt = makeFittedGoldBand(cNeckW + 0.006, cNeckD + 0.006, beltR, capY0 + neckH * 0.78);
      lowerGoldBelt.translate(cx, 0, 0);
      detailGoldGeos.push(lowerGoldBelt);

      if (pillarBases) {
        const upperGoldBelt = makeFittedGoldBand(cBellW + 0.006, cBellD + 0.006, beltR * 0.85, capY0 + neckH + bellH * 0.92);
        upperGoldBelt.translate(cx, 0, 0);
        detailGoldGeos.push(upperGoldBelt);

        // Front & back champagne-gold boss studs on capital bell center
        const capStudR = Math.max(0.012, fw * 0.045);
        for (const zSign of [-1, 1]) {
          const capStud = new THREE.OctahedronGeometry(capStudR, 0);
          capStud.scale(1.15, 0.85, 0.55);
          capStud.translate(cx, capY0 + neckH + bellH * 0.48, zSign * (cBellD * 0.5 + capStudR * 0.22));
          detailGoldGeos.push(capStud);
        }
      }
    }

    if (detailStoneGeos.length > 0) {
      const detailStoneMesh = new THREE.Mesh(scope.geo(mergeIndexedGeometries(detailStoneGeos)), stoneMat);
      detailStoneMesh.castShadow = true;
      detailStoneMesh.receiveShadow = true;
      g.add(detailStoneMesh);
    }
    if (detailGoldGeos.length > 0) {
      const detailGoldMesh = new THREE.Mesh(scope.geo(mergeIndexedGeometries(detailGoldGeos)), goldMat);
      detailGoldMesh.castShadow = true;
      g.add(detailGoldMesh);
    }

    // Gothic window tracery: slender center mullion, twin sub-lancet ribs, beveled transom & sculpted quatrefoil oculus
    if (tracery) {
      const oculusR = Math.min(innerHalfW * 0.34, innerRise * 0.26);
      const oculusY = springY + innerRise * 0.48;
      const ribR = Math.max(0.032, fw * 0.11);
      const traceryGeos = [];

      const mullionH = Math.max(0.2, oculusY - oculusR);
      const mullionGeo = new THREE.CylinderGeometry(ribR, ribR * 1.08, mullionH, 8);
      mullionGeo.translate(0, mullionH * 0.5, 0);
      traceryGeos.push(mullionGeo);

      // Oculus stone ring + inner 4-lobe quatrefoil cusps
      const ocRingGeo = new THREE.TorusGeometry(oculusR, ribR * 1.15, 10, 28);
      ocRingGeo.translate(0, oculusY, 0);
      traceryGeos.push(ocRingGeo);

      const foilR = oculusR * 0.34;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
        const cuspGeo = new THREE.TorusGeometry(foilR, ribR * 0.65, 8, 16);
        cuspGeo.translate(Math.cos(a) * oculusR * 0.48, oculusY + Math.sin(a) * oculusR * 0.48, 0);
        traceryGeos.push(cuspGeo);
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
        traceryGeos.push(new THREE.TubeGeometry(subArchCurve, 18, ribR * 0.9, 8, false));
      }

      // Sculpted beveled stone transom molding at springline (replaces harsh 90-deg BoxGeometry!)
      const trW = innerHalfW * 1.98;
      const trH = ribR * 1.55;
      const trD = ribR * 1.85;
      const trShape = new THREE.Shape();
      trShape.moveTo(-trD * 0.45, -trH * 0.5);
      trShape.lineTo(trD * 0.45, -trH * 0.5);
      trShape.lineTo(trD * 0.58, -trH * 0.12);
      trShape.lineTo(trD * 0.58, trH * 0.22);
      trShape.lineTo(trD * 0.40, trH * 0.5);
      trShape.lineTo(-trD * 0.40, trH * 0.5);
      trShape.lineTo(-trD * 0.58, trH * 0.22);
      trShape.lineTo(-trD * 0.58, -trH * 0.12);
      trShape.closePath();
      const transomGeo = new THREE.ExtrudeGeometry(trShape, {
        depth: trW,
        bevelEnabled: true,
        bevelThickness: ribR * 0.18,
        bevelSize: ribR * 0.14,
        bevelSegments: 2,
      });
      transomGeo.rotateY(Math.PI * 0.5);
      transomGeo.translate(-trW * 0.5, springY - 0.04, 0);
      traceryGeos.push(transomGeo);

      const mergedTracery = scope.geo(mergeIndexedGeometries(traceryGeos));
      applyVerticalCavityAO(mergedTracery, {
        minY: 0,
        maxY: innerApexY,
        bottomBand: 0.12,
        bottomStrength: 0.18,
        downwardStrength: 0.20,
        cavityBands: [{ y: springY - 0.04, halfSpan: 0.18, strength: 0.16 }],
      });
      g.add(new THREE.Mesh(mergedTracery, stoneMat));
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
      // Strictly normalize & clamp UVs to [0..1] across pointed lancet pane
      const uv = gGeo.attributes.uv;
      const pos = gGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = Math.max(0, Math.min(1, (pos.getX(i) + innerHalfW) / (innerHalfW * 2)));
        const v = Math.max(0, Math.min(1, pos.getY(i) / innerApexY));
        uv.setXY(i, u, v);
      }
      uv.needsUpdate = true;

      const gTex = enforceClampUnitTex(worldTex && typeof worldTex.stainedGlass === 'function' ? worldTex.stainedGlass(glassTheme) : null);
      const gEmissive = enforceClampUnitTex(gTex?.userData?.emissiveMap || getStainedGlassEmissiveTex(gTex, 'ext_arch_' + glassTheme));
      const gNorm = enforceClampUnitTex(gTex?.userData?.normalMap || null);
      glassMat = scope.mat(new THREE.MeshStandardMaterial({
        map: gTex,
        emissiveMap: gEmissive,
        normalMap: gNorm,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.78,
        roughness: 0.16,
        metalness: 0.08,
        side: THREE.DoubleSide,
      }));
      const pane = new THREE.Mesh(gGeo, glassMat);
      g.add(pane);
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function update(elapsed = 0, env = null) {
      if (glassMat && env) {
        glassMat.emissiveIntensity = Math.min(1.06, 0.72 + (env.sunFactor || 0) * 0.14 + (env.duskFactor || 0) * 0.08 + (env.lightningFlash || 0) * 0.14);
      }
    }

    return attachHelperApi(g, {
      stoneMat,
      glassMat,
      update,
    }, () => scope.dispose());
  }

  /**
   * 4. Plan A Refined 3A Volumetric Foliage Cluster / Hanging Vines / Blossom Bush / Flowerbed
   * Dual-layer zero-paper-card architecture:
   *  - Recessed 0.36x 3D organic multi-lobe volumetric inner AO core (never pokes through outer shells!)
   *  - Outer 3x2 dual-arch curved dome foliage cluster shells using `worldTex?.foliageAtlas?.('shrub'|'sakura'|'broadleaf')`
   *    with dual-layer spherical normal transfer (65% main + 35% sub-lobe), analytic `aGeoNormal` IGN
   *    grazing-angle soft fade, and real `env.sunDir` backlit SSS!
   */
  function createLayeredFoliageCluster(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      variant = opts.type || 'canopy', // 'canopy' | 'vine' | 'bush' | 'flowerbed'
      style = 'oak', // 'oak'|'mapleRed'|'mapleBlue'|'birch'|'cherry'|'sakura'|'snowPine'|'ivy'|'wisteria'|'rose'|'frostBloom'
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
    const swMode = resolveIsSoftware();
    const styleStr = String(style || 'oak').trim();
    const styleLow = styleStr.toLowerCase();
    const rng = makeHelperRng(Math.floor((Number(seed) || 1) * 419) + styleStr.length * 31);
    const stylePal = resolveFoliageStylePalette(styleStr);
    const baseCol = new THREE.Color(color);
    const count = Math.max(3, Math.min(20, Math.round(Number(layers) || 8)));
    const safeW = Math.max(0.18, Number(width) || (variant === 'vine' ? 1.6 : 2.6));
    const safeH = Math.max(0.18, Number(height) || (variant === 'vine' ? 3.2 : 2.1));
    const safeD = Math.max(0.18, Number(depth) || (variant === 'vine' ? 0.5 : 2.2));

    const swayParts = [];
    const envMats = [];

    if (variant === 'vine') {
      // Cascading 3D arched & S-waved botanical drapery tendrils (pivot at top y = 0, zero flat razor slices!)
      const cardTex = getBotanicalCardTex(variant, styleStr);
      const vineGeo = scope.geo(buildCurvedFoliageDomeCardGeo({
        width: 1.0,
        height: 1.0,
        segX: swMode ? 2 : 3,
        segY: swMode ? 3 : 4,
        domeDepth: 0.15,
        archBend: 0.04,
        drapeWave: 0.09,
        pivotY: -0.5,
      }));
      applySphericalFoliageNormals(vineGeo, { x: 0, y: -0.46, z: -0.55 }, {
        upBias: 0.34,
        innerAO: 0.78,
        outerAO: 1.04,
        innerTint: stylePal.innerTint,
      });

      const vineMat = scope.mat(new THREE.MeshStandardMaterial({
        map: cardTex,
        color: baseCol,
        vertexColors: true,
        alphaTest: 0.28,
        side: THREE.DoubleSide,
        roughness: 0.78,
        metalness: 0.0,
      }));
      injectGrazingFadeFoliageShader(vineMat, {
        grazingFade: true,
        ignDither: true,
        edgeMin: 0.10,
        edgeMax: 0.32,
        doubleSideSphericalNormal: true,
        sssColor: stylePal.sssColor,
        sssStrength: 0.40,
        cacheTag: 'vine_planA',
      });
      envMats.push(vineMat);

      const tendrilCount = Math.max(3, Math.min(swMode ? 7 : 12, count));
      for (let i = 0; i < tendrilCount; i++) {
        const t = i / Math.max(1, tendrilCount - 1);
        const m = new THREE.Mesh(vineGeo, vineMat);
        const px = (t - 0.5) * safeW + (rng() - 0.5) * Math.min(0.22, safeW * 0.16);
        const pz = (rng() - 0.5) * safeD;
        const cw = (safeW / Math.max(2.0, tendrilCount * 0.52)) * (0.88 + rng() * 0.42);
        const ch = safeH * (0.74 + rng() * 0.34);
        m.position.set(px, (rng() - 0.5) * 0.12, pz);
        m.scale.set(cw, ch, Math.max(0.25, Math.min(1.0, cw)));
        m.rotation.set((rng() - 0.5) * 0.14, (rng() - 0.5) * 0.52, (rng() - 0.5) * 0.08);
        g.add(m);
        swayParts.push({
          mesh: m,
          baseRx: m.rotation.x,
          baseRz: m.rotation.z,
          phase: rng() * Math.PI * 2 + i * 0.75,
          speed: 1.35 + rng() * 0.85,
          ampMult: 1.0,
        });
      }
    } else {
      // Plan A Refined: Recessed 0.36x organic multi-lobe AO core + 3x2 curved dome foliage shells
      const isGrounded = variant === 'bush' || variant === 'flowerbed';
      const centerY = isGrounded ? safeH * 0.44 : 0.0;
      const maxDim = Math.max(safeW, safeH, safeD);
      const minDim = Math.min(safeW, safeH, safeD);

      // 1. Construct organic multi-lobe silhouette layout (handles round mounds, wide hedges & canopies)
      const outerLobes = [];
      if (safeW > safeD * 1.55) {
        const segs = safeW > safeD * 2.8 ? 4 : 3;
        for (let k = 0; k < segs; k++) {
          const u = (k / Math.max(1, segs - 1)) - 0.5;
          const midLift = 1.0 - Math.abs(u) * 0.22;
          outerLobes.push({
            cx: u * safeW * 0.64 + (rng() - 0.5) * safeW * 0.06,
            cy: centerY + (midLift - 0.88) * safeH * 0.26 + (rng() - 0.5) * safeH * 0.08,
            cz: (rng() - 0.5) * safeD * 0.16,
            rx: safeW * (0.31 + (k === 1 ? 0.04 : 0)),
            ry: safeH * (0.44 * midLift + rng() * 0.06),
            rz: safeD * (0.46 + rng() * 0.06),
            seed: seed + k * 2.3,
          });
        }
      } else if (safeD > safeW * 1.55) {
        const segs = safeD > safeW * 2.8 ? 4 : 3;
        for (let k = 0; k < segs; k++) {
          const u = (k / Math.max(1, segs - 1)) - 0.5;
          const midLift = 1.0 - Math.abs(u) * 0.22;
          outerLobes.push({
            cx: (rng() - 0.5) * safeW * 0.16,
            cy: centerY + (midLift - 0.88) * safeH * 0.26 + (rng() - 0.5) * safeH * 0.08,
            cz: u * safeD * 0.64 + (rng() - 0.5) * safeD * 0.06,
            rx: safeW * (0.46 + rng() * 0.06),
            ry: safeH * (0.44 * midLift + rng() * 0.06),
            rz: safeD * (0.31 + (k === 1 ? 0.04 : 0)),
            seed: seed + k * 2.3,
          });
        }
      } else {
        outerLobes.push({
          cx: (rng() - 0.5) * safeW * 0.08,
          cy: centerY + safeH * 0.05,
          cz: (rng() - 0.5) * safeD * 0.08,
          rx: safeW * 0.44,
          ry: safeH * 0.45,
          rz: safeD * 0.44,
          seed: seed * 1.1,
        });
        const shoulderCount = minDim < 0.65 ? 2 : 3;
        for (let k = 0; k < shoulderCount; k++) {
          const ang = (k / shoulderCount) * Math.PI * 2 + rng() * 0.75 + seed * 0.5;
          outerLobes.push({
            cx: Math.cos(ang) * safeW * (0.20 + rng() * 0.10),
            cy: centerY + (isGrounded ? -safeH * 0.06 : (rng() - 0.5) * safeH * 0.18),
            cz: Math.sin(ang) * safeD * (0.20 + rng() * 0.10),
            rx: safeW * (0.32 + rng() * 0.08),
            ry: safeH * (0.34 + rng() * 0.08),
            rz: safeD * (0.32 + rng() * 0.08),
            seed: seed + (k + 1) * 3.1,
          });
        }
      }

      // 2. Plan A High-Density 3-Layer 4x3 Curved Dome Foliage Shells (zero solid inner spheres)
      const atlasInfo = resolvePlanAFoliageAtlas(styleStr, isGrounded ? 'shrub' : 'canopy');
      const isCrossHue = styleLow === 'maplered' || styleLow === 'maple' || styleLow === 'autumn'
        || styleLow === 'ginkgo' || styleLow === 'mapleblue' || styleLow === 'frost'
        || styleLow === 'frostbloom' || styleLow === 'wisteria';
      const isPinkish = styleLow === 'cherry' || styleLow === 'sakura' || styleLow === 'plum' || styleLow === 'peach';
      const isConiferStyle = styleLow === 'pine' || styleLow === 'snowpine' || styleLow === 'cedar' || styleLow === 'cypress' || styleLow === 'spruce';
      const recolorMix = (atlasInfo.isAtlas2x2 && isCrossHue) ? 0.88 : (styleLow === 'snowpine' ? 0.28 : 0.0);
      const shellTintCol = isCrossHue
        ? new THREE.Color(stylePal.coreMid).lerp(new THREE.Color(0xffffff), 0.26).multiply(baseCol)
        : (styleLow === 'snowpine' ? new THREE.Color(0xdcf0f6).multiply(baseCol) : baseCol);
      const wrapShadowHex = isPinkish
        ? 0x9c507c
        : (styleLow === 'frost' || styleLow === 'frostbloom' || styleLow === 'mapleblue')
          ? 0x3b5d98
          : (styleLow === 'maplered' || styleLow === 'autumn')
            ? 0x763b50
            : 0x225a44;

      const frondCount = swMode
        ? Math.max(28, Math.min(50, Math.round(count * 3.9)))
        : Math.max(46, Math.min(84, Math.round(count * 6.0)));
      const innerEnd = Math.floor(frondCount * 0.30);
      const outerEnd = Math.floor(frondCount * 0.76);
      const shellCount = swMode ? 2 : 3;
      const shellBuckets = Array.from({ length: shellCount }, () => []);

      const goldenAngle = 2.399963229728653;
      const worldUp = new THREE.Vector3(0, 1, 0);
      const outDir = new THREE.Vector3();
      const sRight = new THREE.Vector3();
      const sUp = new THREE.Vector3();
      const basisMat = new THREE.Matrix4();
      const qSpin = new THREE.Quaternion();
      const qTilt = new THREE.Quaternion();
      const tiltAxis = new THREE.Vector3();
      const dummy = new THREE.Object3D();
      const normalMat3 = new THREE.Matrix3();
      const vTmp = new THREE.Vector3();
      const pad = 0.015;

      for (let i = 0; i < frondCount; i++) {
        const isInner = i < innerEnd;
        const isTip = i >= outerEnd;
        const lb = outerLobes[i % outerLobes.length];
        const localIdx = Math.floor(i / outerLobes.length);
        const localMax = Math.max(1, Math.ceil(frondCount / outerLobes.length));
        const frac = (localIdx + 0.5) / localMax;

        const cosPhi = isGrounded
          ? Math.max(-0.34, Math.min(0.92, 0.90 - frac * 1.20 + (rng() - 0.5) * 0.16))
          : Math.max(-0.82, Math.min(0.92, 0.90 - frac * 1.66 + (rng() - 0.5) * 0.16));
        const sinPhi = Math.sqrt(Math.max(0, 1.0 - cosPhi * cosPhi));
        const theta = i * goldenAngle + rng() * 0.45;

        const ux = sinPhi * Math.cos(theta);
        const uy = cosPhi;
        const uz = sinPhi * Math.sin(theta);

        const rShell = isInner
          ? (0.14 + rng() * 0.30)
          : isTip
            ? (0.74 + rng() * 0.14)
            : (0.54 + rng() * 0.22);
        const px = lb.cx + ux * lb.rx * rShell;
        let py = lb.cy + uy * lb.ry * rShell;
        const pz = lb.cz + uz * lb.rz * rShell;
        if (isGrounded) {
          py = Math.max(safeH * 0.07, py);
        }

        const lobeAvg = (lb.rx + lb.ry + lb.rz) / 3.0;
        const frondScale = isInner
          ? lobeAvg * (1.16 + rng() * 0.26)
          : isTip
            ? lobeAvg * (0.72 + rng() * 0.18)
            : lobeAvg * (0.86 + rng() * 0.26);
        const fw = frondScale * (0.94 + rng() * 0.16);
        const fh = frondScale * (0.88 + rng() * 0.16);

        const rx = Math.max(0.2, lb.rx), rz = Math.max(0.2, lb.rz);
        const hLen = Math.hypot(ux / rx, uz / rz);
        const hx = hLen > 1e-4 ? (ux / rx) / hLen : Math.cos(theta);
        const hz = hLen > 1e-4 ? (uz / rz) / hLen : Math.sin(theta);
        const ny = Math.max(-0.30, Math.min(0.54, uy * 0.58 + 0.08));
        const hSc = Math.sqrt(Math.max(0.01, 1.0 - ny * ny));
        outDir.set(hx * hSc, ny, hz * hSc);

        sRight.crossVectors(worldUp, outDir);
        if (sRight.lengthSq() < 1e-4) sRight.set(1, 0, 0);
        sRight.normalize();
        sUp.crossVectors(outDir, sRight).normalize();
        basisMat.makeBasis(sRight, sUp, outDir);
        dummy.quaternion.setFromRotationMatrix(basisMat);
        qSpin.setFromAxisAngle(outDir, (rng() * 2.0 - 1.0) * 0.50);
        dummy.quaternion.premultiply(qSpin);
        if (isTip) {
          tiltAxis.crossVectors(worldUp, outDir);
          if (tiltAxis.lengthSq() > 1e-4) {
            tiltAxis.normalize();
            qTilt.setFromAxisAngle(tiltAxis, 0.10 + rng() * 0.12);
            dummy.quaternion.premultiply(qTilt);
          }
        }
        dummy.position.set(px, py, pz);
        dummy.scale.set(fw, fh, frondScale * (isInner ? 1.02 : 0.90));
        dummy.updateMatrix();

        let u0 = 0, u1 = 1, v0 = 0, v1 = 1, flipU = false;
        if (atlasInfo.isAtlas2x2) {
          const tileIdx = Math.floor(rng() * 4);
          const tx = tileIdx & 1;
          const ty = (tileIdx >> 1) & 1;
          u0 = tx * 0.5 + pad;
          u1 = (tx + 1) * 0.5 - pad;
          v0 = ty * 0.5 + pad;
          v1 = (ty + 1) * 0.5 - pad;
          flipU = rng() > 0.5;
        }
        const piece = buildPlanACurvedShellGeo({
          width: 1.0,
          height: 0.94,
          segU: swMode ? 3 : 4,
          segV: swMode ? 2 : 3,
          archU: 0.24,
          archV: 0.19,
          uMin: u0,
          uMax: u1,
          vMin: v0,
          vMax: v1,
          flipU,
        });
        piece.applyMatrix4(dummy.matrix);

        // Transform analytic geometric normal `aGeoNormal` & bake dual-layer spherical + micro-curvature normals + 3-tier volume AO
        normalMat3.getNormalMatrix(dummy.matrix);
        const pA = piece.attributes.position;
        const nA = piece.attributes.normal;
        const gNA = piece.attributes.aGeoNormal;
        const colArr = new Float32Array(pA.count * 3);
        const inT = stylePal.innerTint || [0.88, 1.00, 1.04];
        const layerTint = isInner
          ? (isPinkish ? [0.82, 0.56, 0.76] : (isConiferStyle ? [0.46, 0.74, 0.68] : [0.48, 0.78, 0.58]))
          : isTip
            ? (isPinkish ? [1.06, 1.03, 1.06] : [1.06, 1.08, 0.92])
            : [0.98, 1.01, 0.97];
        for (let vi = 0; vi < pA.count; vi++) {
          vTmp.fromBufferAttribute(gNA, vi).applyMatrix3(normalMat3).normalize();
          gNA.setXYZ(vi, vTmp.x, vTmp.y, vTmp.z);

          const vx = pA.getX(vi), vy = pA.getY(vi), vz = pA.getZ(vi);
          // 65% main cluster spherical normal + 35% sub-lobe spherical normal, lightly modulated by 16% shell curvature
          let gx = vx;
          let gy = (vy - centerY) + safeH * 0.28;
          let gz = vz;
          const gL = Math.hypot(gx, gy, gz) || 1.0;
          gx /= gL; gy /= gL; gz /= gL;

          let lx = vx - lb.cx;
          let ly = (vy - lb.cy) + lb.ry * 0.24;
          let lz = vz - lb.cz;
          const lL = Math.hypot(lx, ly, lz) || 1.0;
          lx /= lL; ly /= lL; lz /= lL;

          let sx = gx * 0.65 + lx * 0.35;
          let sy = gy * 0.65 + ly * 0.35;
          let sz = gz * 0.65 + lz * 0.35;
          const sL = Math.hypot(sx, sy, sz) || 1.0;
          sx /= sL; sy /= sL; sz /= sL;

          const nx = sx * 0.84 + vTmp.x * 0.16;
          const ny = sy * 0.84 + vTmp.y * 0.16;
          const nz = sz * 0.84 + vTmp.z * 0.16;
          const nL = Math.hypot(nx, ny, nz) || 1.0;
          nA.setXYZ(vi, nx / nL, ny / nL, nz / nL);

          const hFrac = Math.max(0, Math.min(1, (vy - (centerY - safeH * 0.5)) / Math.max(0.15, safeH)));
          const rFrac = Math.min(1.0, Math.hypot(vx / Math.max(0.15, safeW * 0.52), (vy - centerY) / Math.max(0.15, safeH * 0.52), vz / Math.max(0.15, safeD * 0.52)));
          const st = Math.max(0, Math.min(1, rFrac * 0.46 + hFrac * 0.54));
          const baseAO = isInner
            ? (0.50 + 0.18 * st)
            : isTip
              ? (0.94 + 0.16 * st)
              : (0.76 + 0.28 * (st * st * (3.0 - 2.0 * st)));
          colArr[vi * 3]     = Math.max(0.24, Math.min(1.12, baseAO * layerTint[0] * (inT[0] + (1.02 - inT[0]) * st)));
          colArr[vi * 3 + 1] = Math.max(0.26, Math.min(1.12, baseAO * layerTint[1] * (inT[1] + (1.01 - inT[1]) * st)));
          colArr[vi * 3 + 2] = Math.max(0.24, Math.min(1.12, baseAO * layerTint[2] * (inT[2] + (0.97 - inT[2]) * st)));
        }
        piece.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
        shellBuckets[i % shellCount].push(piece);
      }

      const frondMat = scope.mat(new THREE.MeshStandardMaterial({
        map: atlasInfo.tex,
        color: shellTintCol,
        vertexColors: true,
        alphaTest: 0.32,
        side: THREE.DoubleSide,
        roughness: 0.76,
        metalness: 0.0,
        envMapIntensity: 0.54,
      }));
      injectGrazingFadeFoliageShader(frondMat, {
        grazingFade: true,
        ignDither: true,
        useGeoNormalAttr: true,
        edgeMin: 0.22,
        edgeMax: 0.48,
        doubleSideSphericalNormal: true,
        sssColor: stylePal.sssColor,
        sssStrength: 0.44,
        wrapShadowColor: wrapShadowHex,
        recolorMix,
        cacheTag: 'cluster_planA_v3',
      });
      envMats.push(frondMat);

      for (let sIdx = 0; sIdx < shellBuckets.length; sIdx++) {
        if (shellBuckets[sIdx].length === 0) continue;
        const shellGeo = scope.geo(mergeIndexedGeometries(shellBuckets[sIdx], [
          { name: 'aGeoNormal', itemSize: 3, defaultVal: [0, 1, 0] },
        ]));
        const shellMesh = new THREE.Mesh(shellGeo, frondMat);
        shellMesh.receiveShadow = true;
        g.add(shellMesh);
        swayParts.push({
          mesh: shellMesh,
          baseRx: 0,
          baseRz: 0,
          phase: rng() * Math.PI * 2 + sIdx * 1.45,
          speed: 1.35 + rng() * 0.65,
          ampMult: 0.68 + sIdx * 0.16,
        });
      }
      g.userData.outerLobes = outerLobes.map((lb) => ({
        cx: lb.cx,
        cy: lb.cy,
        cz: lb.cz,
        rx: lb.rx,
        ry: lb.ry,
        rz: lb.rz,
      }));
    }

    g.userData.swayParts = swayParts;

    if (withShadow) {
      const sh = createContactShadowDecal(scope, safeW * 0.95, safeD * 0.95, 0.36);
      g.add(sh);
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function sway(elapsed = 0, strength = 1.0) {
      const amp = swayAmp * strength;
      for (let i = 0; i < swayParts.length; i++) {
        const c = swayParts[i];
        const localAmp = amp * c.ampMult;
        c.mesh.rotation.z = c.baseRz + Math.sin(elapsed * c.speed + c.phase) * localAmp;
        c.mesh.rotation.x = c.baseRx + Math.cos(elapsed * c.speed * 0.78 + c.phase) * localAmp * 0.55;
      }
    }

    function update(elapsed = 0, env = null) {
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.35;
      sway(elapsed, 0.65 + wind * 1.45);
      if (env) {
        for (let i = 0; i < envMats.length; i++) {
          syncFoliageEnvUniforms(envMats[i].userData?.foliageUniforms, env);
        }
      }
    }

    return attachHelperApi(g, {
      sway,
      update,
    }, () => scope.dispose());
  }

  /**
   * 4b. Plan A Refined Volumetric 3D Flowering Shrub Builder
   * Curved woody stems + 0.36x recessed core + 3x2 curved shrub-atlas dome shells + true 3D 10-petal curled roses/blossoms!
   */
  function createFloweringShrub(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      style = 'rose',
      width = 1.65,
      height = 1.15,
      depth = 1.35,
      layers = 9,
      scale = 1.0,
      seed = 1,
      color = 0xffffff,
      blossomColors = null,
      blossomCount = 16,
      swayAmp = 0.045,
      withShadow = true,
    } = opts;

    const g = new THREE.Group();
    const swMode = resolveIsSoftware();
    const styleStr = String(style || 'rose').trim();
    const stylePal = resolveFoliageStylePalette(styleStr);
    const rng = makeHelperRng(Math.floor((Number(seed) || 1) * 523) + styleStr.length * 41);
    const safeW = Math.max(0.25, Number(width) || 1.65);
    const safeH = Math.max(0.25, Number(height) || 1.15);
    const safeD = Math.max(0.25, Number(depth) || 1.35);

    // Subtle radiating curved woody stems anchoring the flowering shrub naturally to the ground
    const stemParts = [];
    const stemCount = swMode ? 6 : 8;
    for (let i = 0; i < stemCount; i++) {
      const az = (i / stemCount) * Math.PI * 2 + (rng() - 0.5) * 0.42;
      const rad = Math.min(safeW, safeD) * (0.28 + rng() * 0.16);
      const sh = safeH * (0.52 + rng() * 0.32);
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(az) * 0.04, -0.08, Math.sin(az) * 0.04),
        new THREE.Vector3(Math.cos(az) * rad * 0.56, sh * 0.58, Math.sin(az) * rad * 0.56),
        new THREE.Vector3(Math.cos(az) * rad, sh * 0.90, Math.sin(az) * rad),
      ]);
      stemParts.push(buildTaperedSplineBranch(c, 0.024, 0.008, 5, 5, 0, {
        barkRidge: 0.015,
        seedPhase: seed + i * 1.3,
        vertexAO: { start: 0.80, end: 0.98 },
      }));
    }
    const stemMesh = new THREE.Mesh(
      scope.geo(mergeIndexedGeometries(stemParts)),
      resolveSculptedBarkMaterial(scope, 'oak')
    );
    stemMesh.castShadow = true;
    stemMesh.receiveShadow = true;
    g.add(stemMesh);

    // Base Plan A volumetric foliage mound (0.36x recessed core + 3x2 curved shrub-atlas dome shells)
    const bush = createLayeredFoliageCluster(scope, {
      variant: 'flowerbed',
      style: styleStr,
      width: safeW,
      height: safeH,
      depth: safeD,
      layers,
      scale: 1.0,
      seed,
      color,
      swayAmp,
      withShadow,
    });
    g.add(bush);

    // Scatter true 3D two-tier 10-petal curled rose/blossoms anchored directly to actual outerLobes (0.78..0.90) & locked in sway phase
    const bCount = Math.max(6, Math.min(swMode ? 14 : 26, Math.round(Number(blossomCount) || 16)));
    const palette = Array.isArray(blossomColors) && blossomColors.length
      ? blossomColors
      : stylePal.blossomHexes;
    const bushLobes = Array.isArray(bush.userData && bush.userData.outerLobes) && bush.userData.outerLobes.length > 0
      ? bush.userData.outerLobes
      : [{ cx: 0, cy: safeH * 0.44, cz: 0, rx: safeW * 0.44, ry: safeH * 0.45, rz: safeD * 0.44 }];
    const bushSwayParts = Array.isArray(bush.userData && bush.userData.swayParts) && bush.userData.swayParts.length > 0
      ? bush.userData.swayParts
      : null;
    const swayBucketCount = bushSwayParts ? bushSwayParts.length : 1;
    const blossomBuckets = Array.from({ length: swayBucketCount }, () => []);

    const goldenAngle = 2.399963229728653;
    const upVec = new THREE.Vector3(0, 1, 0);
    const outN = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const qSpin = new THREE.Quaternion();
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();

    const bloomScale = Math.max(0.72, Math.min(1.45, Math.min(safeW, safeH) * 0.96));
    const unitBlossom = build3DRoseBloomGeo({ scale: bloomScale });
    const localMax = Math.max(1, Math.ceil(bCount / bushLobes.length));
    for (let i = 0; i < bCount; i++) {
      const lb = bushLobes[i % bushLobes.length];
      const localIdx = Math.floor(i / bushLobes.length);
      const frac = (localIdx + 0.5) / localMax;
      const uy = Math.max(0.08, Math.min(0.95, 0.90 - frac * 0.76 + (rng() - 0.5) * 0.12));
      const sinP = Math.sqrt(Math.max(0, 1.0 - uy * uy));
      const th = i * goldenAngle + rng() * 0.58;
      const ux = sinP * Math.cos(th);
      const uz = sinP * Math.sin(th);
      // Anchor rose base strictly onto actual lobe surface (0.78..0.90) — zero stemless floating flowers!
      const rAttach = 0.78 + rng() * 0.12;
      const px = lb.cx + ux * lb.rx * rAttach;
      const py = Math.max(safeH * 0.14, lb.cy + uy * lb.ry * rAttach);
      const pz = lb.cz + uz * lb.rz * rAttach;

      outN.set(
        ux / Math.max(0.15, lb.rx),
        uy / Math.max(0.15, lb.ry) + 0.28,
        uz / Math.max(0.15, lb.rz)
      ).normalize();
      q.setFromUnitVectors(upVec, outN);
      qSpin.setFromAxisAngle(outN, rng() * Math.PI * 2);
      dummy.position.set(px, py, pz);
      dummy.quaternion.copy(qSpin).multiply(q);
      dummy.scale.setScalar(0.84 + rng() * 0.40);
      dummy.updateMatrix();

      const bp = unitBlossom.clone();
      bp.applyMatrix4(dummy.matrix);
      tmpCol.setHex(palette[i % palette.length]);
      const cAttr = bp.attributes.color;
      const uAttr = bp.attributes.uv;
      for (let v = 0; v < cAttr.count; v++) {
        // Tint outer/inner petals while preserving champagne gold stamen core (uv.y >= 0.88)
        if (uAttr.getY(v) < 0.88) {
          const lm = cAttr.getX(v);
          cAttr.setXYZ(v, tmpCol.r * lm, tmpCol.g * lm, tmpCol.b * lm);
        }
      }
      blossomBuckets[i % swayBucketCount].push(bp);
    }
    unitBlossom.dispose();

    const blossomMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.58,
      metalness: 0.0,
    }));
    injectGrazingFadeFoliageShader(blossomMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: stylePal.sssColor,
      sssStrength: 0.34,
      cacheTag: 'shrub_blossom3d',
    });

    const blossomMeshes = [];
    for (let bIdx = 0; bIdx < blossomBuckets.length; bIdx++) {
      if (blossomBuckets[bIdx].length === 0) continue;
      const blossomGeo = scope.geo(mergeIndexedGeometries(blossomBuckets[bIdx]));
      const blossomMesh = new THREE.Mesh(blossomGeo, blossomMat);
      blossomMesh.castShadow = true;
      blossomMesh.receiveShadow = true;
      if (bushSwayParts && bushSwayParts[bIdx] && bushSwayParts[bIdx].mesh) {
        bushSwayParts[bIdx].mesh.add(blossomMesh);
      } else {
        g.add(blossomMesh);
      }
      blossomMeshes.push(blossomMesh);
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function sway(elapsed = 0, strength = 1.0) {
      bush.sway(elapsed, strength);
    }

    function update(elapsed = 0, env = null) {
      bush.update(elapsed, env);
      if (env) {
        syncFoliageEnvUniforms(blossomMat.userData?.foliageUniforms, env);
      }
    }

    g.userData.blossomMeshes = blossomMeshes;
    return attachHelperApi(g, {
      sway,
      update,
    }, () => scope.dispose());
  }

  /**
   * 4c. Plan A Refined Volumetric 3D Sculpted Garden Bush / Palace Hedge / Topiary Builder
   * Supports `shape: 'mound' | 'hedge' | 'topiary'` with sculpted buttress topiary stem & 3x2 shrub-atlas dome shells.
   */
  function createSculptedBush(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      style = 'oak',
      shape = 'mound', // 'mound' | 'hedge' | 'topiary'
      width = shape === 'hedge' ? 3.2 : 1.75,
      height = shape === 'topiary' ? 1.85 : 1.20,
      depth = shape === 'hedge' ? 0.95 : 1.45,
      layers = shape === 'hedge' ? 12 : 9,
      scale = 1.0,
      seed = 1,
      color = 0xffffff,
      swayAmp = 0.036,
      withShadow = true,
    } = opts;

    const g = new THREE.Group();
    const swayTargets = [];

    if (shape === 'topiary') {
      // Sculpted fluted mini root-buttress wooden stem extending cleanly through both lower & upper crown cores (zero vacuum gap!)
      const stemH_lower = Math.max(0.28, height * 0.28);
      const stemH = Math.max(0.68, height * 0.72);
      const stemGeo = scope.geo(createSculptedRootTrunkGeometry({
        height: stemH,
        baseRadius: 0.072,
        topRadius: 0.032,
        belowGround: 0.12,
        radialSegs: 14,
        heightSegs: 10,
        inPlanter: true,
        seed: seed + 5,
        leanX: 0.008,
        leanZ: -0.006,
        barkRidge: 0.020,
        mossStrength: 0.16,
        scale: 0.38,
      }));
      const stemMat = resolveSculptedBarkMaterial(scope, style);
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.castShadow = true;
      stem.receiveShadow = true;
      g.add(stem);

      const lowerCrown = createLayeredFoliageCluster(scope, {
        variant: 'bush',
        style,
        width: width * 0.86,
        height: height * 0.44,
        depth: depth * 0.86,
        layers: Math.max(6, Math.round(layers * 0.8)),
        seed,
        color,
        swayAmp,
        withShadow: false,
      });
      lowerCrown.position.y = stemH_lower;
      g.add(lowerCrown);
      swayTargets.push(lowerCrown);

      const upperCrown = createLayeredFoliageCluster(scope, {
        variant: 'bush',
        style,
        width: width * 0.56,
        height: height * 0.34,
        depth: depth * 0.56,
        layers: Math.max(5, Math.round(layers * 0.65)),
        seed: seed + 17,
        color,
        swayAmp: swayAmp * 1.15,
        withShadow: false,
      });
      upperCrown.position.y = stemH_lower + height * 0.36;
      g.add(upperCrown);
      swayTargets.push(upperCrown);

      if (withShadow) {
        g.add(createContactShadowDecal(scope, width * 0.82, depth * 0.82, 0.36));
      }
    } else {
      const cluster = createLayeredFoliageCluster(scope, {
        variant: 'bush',
        style,
        width,
        height,
        depth,
        layers,
        seed,
        color,
        swayAmp,
        withShadow,
      });
      g.add(cluster);
      swayTargets.push(cluster);
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function sway(elapsed = 0, strength = 1.0) {
      for (let i = 0; i < swayTargets.length; i++) {
        swayTargets[i].sway(elapsed + i * 0.55, strength);
      }
    }

    function update(elapsed = 0, env = null) {
      for (let i = 0; i < swayTargets.length; i++) {
        swayTargets[i].update(elapsed + i * 0.55, env);
      }
    }

    return attachHelperApi(g, {
      sway,
      update,
    }, () => scope.dispose());
  }

  /**
   * 4d. Standalone True 3D Curved Tapered Grass & Optional Wildflower Cluster
   * 3-segment gracefully arched solid 3D grass blades with deep cool-green root AO (never black!)
   * and sunlit drooping tips — zero flat crossed grass brush planes!
   */
  function createGrassCluster(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      bladeCount = 14,
      width = 0.64,
      height = 0.52,
      depth = 0.64,
      grassColor = 0x3f7d3a,
      withFlowers = false,
      flowerColors = [0xfef08a, 0x93c5fd, 0xffffff],
      scale = 1.0,
      seed = 1,
      swayAmp = 0.06,
      withShadow = false,
    } = opts;

    const g = new THREE.Group();
    const swMode = resolveIsSoftware();
    const safeR = Math.max(0.08, Math.min(Number(width) || 0.64, Number(depth) || 0.64) * 0.45);
    const safeH = Math.max(0.14, Number(height) || 0.52);

    const grassGeo = scope.geo(build3DGrassBladeBundleGeo({
      bladeCount: swMode ? Math.min(10, Math.round(bladeCount)) : Math.max(6, Math.min(26, Math.round(bladeCount))),
      radius: safeR,
      minH: safeH * 0.52,
      maxH: safeH * 1.06,
      baseWidth: Math.max(0.026, safeH * 0.088),
      archMin: 0.22,
      archMax: 0.56,
      grassColor,
      seed,
    }));
    const grassMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.0,
    }));
    injectGrazingFadeFoliageShader(grassMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xe6fab8,
      sssStrength: 0.28,
      cacheTag: 'grass3d',
    });
    const grassMesh = new THREE.Mesh(grassGeo, grassMat);
    grassMesh.receiveShadow = true;
    g.add(grassMesh);

    let flowerMesh = null;
    if (withFlowers) {
      const fGeo = scope.geo(build3DWildflowerClusterGeo({
        flowerCount: swMode ? 2 : 3,
        radius: safeR * 0.85,
        minH: safeH * 0.70,
        maxH: safeH * 1.18,
        petalR: Math.max(0.036, safeH * 0.105),
        seed: seed + 29,
      }));
      const fPalette = Array.isArray(flowerColors) && flowerColors.length ? flowerColors : [0xfef08a, 0x93c5fd, 0xffffff];
      const fTint = new THREE.Color(fPalette[Math.abs(Math.floor(seed)) % fPalette.length]);
      const stemTint = new THREE.Color(grassColor);
      const fColAttr = fGeo.attributes.color;
      const fUvAttr = fGeo.attributes.uv;
      for (let i = 0; i < fColAttr.count; i++) {
        const uvY = fUvAttr.getY(i);
        if (uvY < 0.25) {
          const l = fColAttr.getX(i);
          fColAttr.setXYZ(i, stemTint.r * l, stemTint.g * l, stemTint.b * l);
        } else if (uvY < 0.88) {
          fColAttr.setXYZ(i, fTint.r, fTint.g, fTint.b);
        }
      }
      fColAttr.needsUpdate = true;
      const fMat = scope.mat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.62,
        metalness: 0.0,
      }));
      injectGrazingFadeFoliageShader(fMat, {
        grazingFade: false,
        doubleSideSphericalNormal: true,
        sssColor: 0xfff6d4,
        sssStrength: 0.30,
        cacheTag: 'grass_flower3d',
      });
      flowerMesh = new THREE.Mesh(fGeo, fMat);
      g.add(flowerMesh);
    }

    if (withShadow) {
      g.add(createContactShadowDecal(scope, width * 0.9, depth * 0.9, 0.26));
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function sway(elapsed = 0, strength = 1.0) {
      const amp = swayAmp * strength;
      const rz = Math.sin(elapsed * 1.75 + seed * 1.3) * amp;
      const rx = Math.cos(elapsed * 1.32 + seed * 0.9) * amp * 0.55;
      grassMesh.rotation.z = rz;
      grassMesh.rotation.x = rx;
      if (flowerMesh) {
        flowerMesh.rotation.z = rz * 1.15;
        flowerMesh.rotation.x = rx * 1.15;
      }
    }

    function update(elapsed = 0, env = null) {
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.35;
      sway(elapsed, 0.65 + wind * 1.45);
    }

    return attachHelperApi(g, {
      mesh: grassMesh,
      sway,
      update,
    }, () => scope.dispose());
  }

  /**
   * 5. Fontaine 3A Cast-Iron Carved Lantern Post + Fluted Shaft + Faceted Hex Hood & Candle Breath
   * Features stepped faceted octagonal pedestal (minY === 0.000), tapered 12-flute cast-iron shaft,
   * sculpted acanthus mid-waist collar, delicate wrought-iron scrollwork lantern brackets,
   * gothic-filigree hex lantern cage & flared faceted hex hood with turned gold finial spire.
   * Strictly preserves Bug #5 exact hanging ring anchor (`headGroup.position.y = armEndY - 0.965`).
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
    const ironPbr = resolveIronPbr();
    const ironMat = scope.mat(new THREE.MeshStandardMaterial({
      color: ironColor,
      normalMap: ironPbr.normalMap,
      normalScale: new THREE.Vector2(0.42, 0.42),
      bumpMap: ironPbr.normalMap ? null : getBumpTex('iron'),
      bumpScale: 0.016,
      roughnessMap: ironPbr.roughnessMap || getRoughTex('iron'),
      roughness: 0.40,
      metalness: 0.84,
      envMapIntensity: 1.18,
    }));
    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xe3c26e,
      roughness: 0.26,
      metalness: 0.90,
      envMapIntensity: 1.38,
    }));
    const glassMat = scope.mat(new THREE.MeshStandardMaterial({
      color: resolvedGlassColor,
      emissive: glowColObj.clone(),
      emissiveIntensity: 0.52,
      transparent: true,
      opacity: 0.68,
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

    const h = Math.max(1.8, height);
    const ironGeos = [];
    const goldGeos = [];

    // Helper: convert lathe to crisp faceted non-indexed normals for octagonal/hexagonal architectural metal
    const makeFacetedLathe = (profile, segs, rotY = 0) => {
      const raw = new THREE.LatheGeometry(profile, segs);
      if (rotY) raw.rotateY(rotY);
      const flat = raw.toNonIndexed();
      raw.dispose();
      flat.computeVertexNormals();
      return flat;
    };

    // Helper: build tapered cast-iron shaft with 12 carved vertical architectural flutes (zero plain tube!)
    const buildFlutedShaft = (y0, y1, rBot, rTop, fluteCount = 12, fluteDepth = 0.085) => {
      const segY = Math.max(6, Math.round((y1 - y0) * 5));
      const rSegs = fluteCount * 4;
      const ringV = rSegs + 1;
      const vCount = (segY + 1) * ringV;
      const pos = new Float32Array(vCount * 3);
      const uv = new Float32Array(vCount * 2);
      const idx = [];
      for (let iy = 0; iy <= segY; iy++) {
        const ty = iy / segY;
        const y = y0 + (y1 - y0) * ty;
        // Subtle classical entasis taper
        const rBase = rBot + (rTop - rBot) * Math.pow(ty, 0.92);
        // Smooth flute fade-in/out near top & bottom collars
        const fluteEnv = Math.sin(Math.min(1, ty / 0.10) * Math.PI * 0.5)
          * Math.sin(Math.min(1, (1.0 - ty) / 0.10) * Math.PI * 0.5);
        for (let ix = 0; ix <= rSegs; ix++) {
          const u = ix / rSegs;
          const a = ix === rSegs ? 0 : u * Math.PI * 2;
          // Sharp fillets separating concave flutes
          const groove = Math.max(0, Math.cos(a * fluteCount));
          const rad = rBase * (1.0 - fluteDepth * fluteEnv * (1.0 - groove * groove));
          const vi = iy * ringV + ix;
          pos[vi * 3] = Math.cos(a) * rad;
          pos[vi * 3 + 1] = y;
          pos[vi * 3 + 2] = Math.sin(a) * rad;
          uv[vi * 2] = u * 2.0;
          uv[vi * 2 + 1] = ty * (y1 - y0) * 1.4;
        }
      }
      for (let iy = 0; iy < segY; iy++) {
        for (let ix = 0; ix < rSegs; ix++) {
          const a = iy * ringV + ix;
          const b = (iy + 1) * ringV + ix;
          const c = (iy + 1) * ringV + ix + 1;
          const d = iy * ringV + ix + 1;
          idx.push(a, d, b, b, d, c);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      // Weld radial seam normals at u = 0 / 1
      const nAttr = geo.attributes.normal;
      for (let iy = 0; iy <= segY; iy++) {
        const i0 = iy * ringV;
        const i1 = i0 + rSegs;
        const nx = nAttr.getX(i0) + nAttr.getX(i1);
        const ny = nAttr.getY(i0) + nAttr.getY(i1);
        const nz = nAttr.getZ(i0) + nAttr.getZ(i1);
        const len = Math.hypot(nx, ny, nz) || 1;
        nAttr.setXYZ(i0, nx / len, ny / len, nz / len);
        nAttr.setXYZ(i1, nx / len, ny / len, nz / len);
      }
      nAttr.needsUpdate = true;
      return geo;
    };

    // 1. Stepped Faceted Octagonal Pedestal Base (strictly grounded minY === 0.000!)
    const pedProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.285, 0.0),
      new THREE.Vector2(0.285, 0.085),  // wide grounded octagonal plinth
      new THREE.Vector2(0.252, 0.125),  // 1st chamfer step
      new THREE.Vector2(0.224, 0.165),
      new THREE.Vector2(0.232, 0.215),  // lower torus molding
      new THREE.Vector2(0.185, 0.265),
      new THREE.Vector2(0.164, 0.44),   // tapered octagonal waist die
      new THREE.Vector2(0.146, 0.58),
      new THREE.Vector2(0.168, 0.635),  // upper dado cornice flare
      new THREE.Vector2(0.152, 0.685),
      new THREE.Vector2(0.118, 0.755),  // smooth necking into fluted shaft
      new THREE.Vector2(0.096, 0.82),
      new THREE.Vector2(0.002, 0.83),
    ];
    ironGeos.push(makeFacetedLathe(pedProfile, 8, Math.PI / 8));

    // 8 cast-iron base anchor corner bosses & octagonal corner vertical panel ribs
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const bolt = new THREE.CylinderGeometry(0.014, 0.018, 0.022, 6);
      bolt.translate(ca * 0.242, 0.115, sa * 0.242);
      ironGeos.push(bolt);

      // Subtle raised vertical relief ribs along octagonal pedestal waist
      const panelRib = new THREE.BoxGeometry(0.018, 0.28, 0.014);
      panelRib.rotateY(-a);
      panelRib.translate(ca * 0.160, 0.42, sa * 0.160);
      ironGeos.push(panelRib);
    }

    // 2. Tapered 12-Flute Metal Shaft + Carved Acanthus Mid-Waist Collar + Flared Top Capital
    const waistY = Math.max(1.12, h * 0.54);
    const capBotY = Math.max(waistY + 0.34, h - 0.38);

    // Lower fluted shaft (pedestal collar -> mid-waist collar)
    ironGeos.push(buildFlutedShaft(0.79, waistY - 0.08, 0.092, 0.074, 12, 0.09));
    // Upper fluted shaft (mid-waist collar -> top capital)
    ironGeos.push(buildFlutedShaft(waistY + 0.08, capBotY + 0.02, 0.070, 0.056, 12, 0.09));

    // Carved Acanthus Mid-Waist Collar (sculpted lathe torus + 8 embossed vertical calyx petals)
    const waistCollar = new THREE.LatheGeometry([
      new THREE.Vector2(0.068, -0.10),
      new THREE.Vector2(0.090, -0.075),
      new THREE.Vector2(0.078, -0.048),
      new THREE.Vector2(0.104, 0.0),    // sculpted bulbous central collar
      new THREE.Vector2(0.078, 0.048),
      new THREE.Vector2(0.088, 0.072),
      new THREE.Vector2(0.064, 0.10),
    ], 16);
    waistCollar.translate(0, waistY, 0);
    ironGeos.push(waistCollar);

    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const bead = new THREE.SphereGeometry(0.015, 6, 5);
      bead.scale(0.85, 1.85, 0.85);
      bead.translate(Math.cos(a) * 0.095, waistY, Math.sin(a) * 0.095);
      (goldTrim ? goldGeos : ironGeos).push(bead);
    }

    // Sculpted Flared Lantern-Post Capital crowning the fluted shaft
    const capProfile = [
      new THREE.Vector2(0.054, capBotY),
      new THREE.Vector2(0.076, capBotY + 0.035), // astragal neck bead
      new THREE.Vector2(0.062, capBotY + 0.075),
      new THREE.Vector2(0.084, capBotY + 0.155), // flaring cyma bell
      new THREE.Vector2(0.124, h - 0.14),
      new THREE.Vector2(0.146, h - 0.08),        // sculpted upper gallery flange
      new THREE.Vector2(0.118, h - 0.03),
      new THREE.Vector2(0.075, h + 0.01),
      new THREE.Vector2(0.002, h + 0.025),
    ];
    ironGeos.push(new THREE.LatheGeometry(capProfile, 16));

    // Champagne-gold trim rings accenting pedestal shoulder, mid-waist collar & top capital
    if (goldTrim) {
      [
        [0.64, 0.166, 0.012],
        [0.755, 0.120, 0.010],
        [waistY - 0.075, 0.090, 0.010],
        [waistY + 0.072, 0.088, 0.010],
        [capBotY + 0.035, 0.078, 0.010],
        [h - 0.11, 0.142, 0.013],
      ].forEach(([ry, rr, tr]) => {
        const ring = new THREE.TorusGeometry(rr, tr, 8, 20);
        ring.rotateX(Math.PI * 0.5);
        ring.translate(0, ry, 0);
        goldGeos.push(ring);
      });
    }

    // 3. Delicate Forged Wrought-Iron Scrollwork Brackets & Exact Bug #5 Lantern Anchors
    const flames = [];
    const innerHalos = [];
    const halos = [];
    const lanternPositions = [];

    const isHanging = style === 'double' || style === 'curved';
    // Exact local Y of forged top hanging ring above hood apex (finial meets 0.942, ring center strictly 0.965)
    const headTopRingY = 0.965;

    if (style === 'double') {
      for (const side of [-1, 1]) {
        const armEndY = h - 0.06;
        // Graceful S-curved wrought-iron goose-neck arm ending strictly at (side * 0.62, armEndY, 0)
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, h - 0.28, 0),
          new THREE.Vector3(side * 0.18, h - 0.02, 0),
          new THREE.Vector3(side * 0.42, h + 0.17, 0),
          new THREE.Vector3(side * 0.58, h + 0.08, 0),
          new THREE.Vector3(side * 0.62, armEndY, 0),
        ]);
        ironGeos.push(new THREE.TubeGeometry(armCurve, 22, 0.022, 8, false));

        // Primary decorative inner volute scrollwork beneath arm
        const scrollCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, h - 0.56, 0),
          new THREE.Vector3(side * 0.19, h - 0.46, 0),
          new THREE.Vector3(side * 0.34, h - 0.18, 0),
          new THREE.Vector3(side * 0.25, h - 0.05, 0),
          new THREE.Vector3(side * 0.15, h - 0.13, 0),
          new THREE.Vector3(side * 0.20, h - 0.21, 0),
        ]);
        ironGeos.push(new THREE.TubeGeometry(scrollCurve, 18, 0.013, 7, false));

        // Secondary delicate upper counter-scroll curl
        const upperCurl = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.26, h + 0.08, 0),
          new THREE.Vector3(side * 0.36, h + 0.21, 0),
          new THREE.Vector3(side * 0.48, h + 0.22, 0),
          new THREE.Vector3(side * 0.50, h + 0.15, 0),
        ]);
        ironGeos.push(new THREE.TubeGeometry(upperCurl, 14, 0.010, 6, false));

        // Forged suspension clasp bead at arm tip
        const tipClasp = new THREE.SphereGeometry(0.022, 8, 6);
        tipClasp.translate(side * 0.62, armEndY + 0.016, 0);
        (goldTrim ? goldGeos : ironGeos).push(tipClasp);

        // Hang lantern strictly from top ring so arm tip clasps ring cleanly without piercing hood/glass
        lanternPositions.push([side * 0.62, armEndY - headTopRingY, 0]);
      }

      // Sculpted central spire finial crowning the post between double arms
      const centerSpire = new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.068, 0.02),
        new THREE.Vector2(0.042, 0.09),
        new THREE.Vector2(0.056, 0.16),
        new THREE.Vector2(0.024, 0.26),
        new THREE.Vector2(0.030, 0.31),
        new THREE.Vector2(0.009, 0.40),
        new THREE.Vector2(0.002, 0.45),
      ], 10);
      centerSpire.translate(0, h + 0.015, 0);
      (goldTrim ? goldGeos : ironGeos).push(centerSpire);
    } else if (style === 'curved') {
      const armEndY = h + 0.18;
      const crook = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, h - 0.14, 0),
        new THREE.Vector3(0.07, h + 0.32, 0),
        new THREE.Vector3(0.36, h + 0.50, 0),
        new THREE.Vector3(0.62, h + 0.38, 0),
        new THREE.Vector3(0.68, armEndY, 0),
      ]);
      ironGeos.push(new THREE.TubeGeometry(crook, 24, 0.025, 8, false));

      // Delicate forged under-crook volute bracket supporting the swan neck
      const crookScroll = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, h - 0.42, 0),
        new THREE.Vector3(0.18, h - 0.24, 0),
        new THREE.Vector3(0.34, h + 0.14, 0),
        new THREE.Vector3(0.24, h + 0.32, 0),
        new THREE.Vector3(0.14, h + 0.22, 0),
      ]);
      ironGeos.push(new THREE.TubeGeometry(crookScroll, 16, 0.013, 6, false));

      // Counter-curl crest accent atop the arch of the swan neck
      const backCurl = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.06, h + 0.24, 0),
        new THREE.Vector3(-0.08, h + 0.36, 0),
        new THREE.Vector3(-0.14, h + 0.28, 0),
        new THREE.Vector3(-0.08, h + 0.21, 0),
      ]);
      ironGeos.push(new THREE.TubeGeometry(backCurl, 12, 0.011, 6, false));

      const tipClasp = new THREE.SphereGeometry(0.023, 8, 6);
      tipClasp.translate(0.68, armEndY + 0.016, 0);
      (goldTrim ? goldGeos : ironGeos).push(tipClasp);

      lanternPositions.push([0.68, armEndY - headTopRingY, 0]);
    } else {
      // Standing style: 4 symmetrical Fontaine forged S-scroll filigree cradle arms embracing the lantern base
      for (let k = 0; k < 4; k++) {
        const ka = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
        const ca = Math.cos(ka), sa = Math.sin(ka);
        const cr = new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.068, h - 0.32, sa * 0.068),
          new THREE.Vector3(ca * 0.185, h - 0.21, sa * 0.185),
          new THREE.Vector3(ca * 0.215, h - 0.04, sa * 0.215),
          new THREE.Vector3(ca * 0.148, h + 0.09, sa * 0.148),
          new THREE.Vector3(ca * 0.118, h + 0.115, sa * 0.118),
        ]);
        ironGeos.push(new THREE.TubeGeometry(cr, 16, 0.0125, 6, false));

        // Tiny inner decorative curl tucked inside each cradle arm
        const innerCurl = new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.165, h - 0.16, sa * 0.165),
          new THREE.Vector3(ca * 0.112, h - 0.07, sa * 0.112),
          new THREE.Vector3(ca * 0.148, h - 0.02, sa * 0.148),
        ]);
        ironGeos.push(new THREE.TubeGeometry(innerCurl, 10, 0.0085, 5, false));

        if (goldTrim) {
          const bead = new THREE.SphereGeometry(0.014, 7, 5);
          bead.translate(ca * 0.205, h - 0.04, sa * 0.205);
          goldGeos.push(bead);
        }
      }
      lanternPositions.push([0, h + 0.02, 0]);
    }

    // 4. Sculpted Faceted Hexagonal Lantern Head (cradle + gothic filigree cage + flared faceted hex hood + gold spire)
    const cradleGeo = scope.geo(makeFacetedLathe([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.078, 0.016),
      new THREE.Vector2(0.112, 0.055),
      new THREE.Vector2(0.172, 0.108),
      new THREE.Vector2(0.158, 0.138),
      new THREE.Vector2(0.128, 0.138),
    ], 6, 0));

    // Flared concave-bell faceted hexagonal lantern hood (y = 0.52..0.84) + vented crown
    const hoodGeo = scope.geo(makeFacetedLathe([
      new THREE.Vector2(0.258, 0.016), // upturned flared eave lip
      new THREE.Vector2(0.236, -0.004),
      new THREE.Vector2(0.194, 0.036),
      new THREE.Vector2(0.142, 0.118), // graceful concave hexagonal bell sweep
      new THREE.Vector2(0.088, 0.205),
      new THREE.Vector2(0.058, 0.245), // upper vent gallery neck
      new THREE.Vector2(0.076, 0.278), // tiny flared hex vent cap
      new THREE.Vector2(0.038, 0.308),
      new THREE.Vector2(0.002, 0.322),
    ], 6, 0));

    // Turned champagne-gold finial spire crowning the hood apex (local y = 0.82 -> 0.942, meets topRing at 0.965!)
    const hoodFinialGeo = scope.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.034, 0.012),
      new THREE.Vector2(0.018, 0.036),
      new THREE.Vector2(0.028, 0.062), // finial orb
      new THREE.Vector2(0.012, 0.095),
      new THREE.Vector2(0.005, 0.122),
      new THREE.Vector2(0.002, 0.128),
    ], 10));

    const bottomPendantGeo = isHanging ? scope.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.022, -0.012),
      new THREE.Vector2(0.012, -0.030),
      new THREE.Vector2(0.024, -0.054),
      new THREE.Vector2(0.010, -0.082),
      new THREE.Vector2(0.002, -0.098),
    ], 8)) : null;

    const glassCageGeo = scope.geo(new THREE.CylinderGeometry(0.192, 0.138, 0.396, 6));
    const candleGeo = scope.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.18, 8));
    const flameGeo = scope.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.026, 0.03),
      new THREE.Vector2(0.022, 0.07),
      new THREE.Vector2(0.008, 0.115),
      new THREE.Vector2(0.002, 0.135),
    ], 8));

    // Pre-build merged hexagonal cage mullions, gallery rims, hood corner ribs & gothic top arches for each head
    const headIronParts = [];
    const headGoldParts = [];

    // Upper & lower hexagonal iron gallery rings framing glass pane
    const botHexRim = new THREE.TorusGeometry(0.145, 0.010, 6, 6);
    botHexRim.rotateX(Math.PI * 0.5);
    botHexRim.rotateY(Math.PI / 6);
    botHexRim.translate(0, 0.125, 0);
    headIronParts.push(botHexRim);

    const topHexRim = new THREE.TorusGeometry(0.198, 0.0115, 6, 6);
    topHexRim.rotateX(Math.PI * 0.5);
    topHexRim.rotateY(Math.PI / 6);
    topHexRim.translate(0, 0.520, 0);
    headIronParts.push(topHexRim);

    if (goldTrim) {
      const eaveGoldRim = new THREE.TorusGeometry(0.246, 0.0065, 6, 6);
      eaveGoldRim.rotateX(Math.PI * 0.5);
      eaveGoldRim.rotateY(Math.PI / 6);
      eaveGoldRim.translate(0, 0.530, 0);
      headGoldParts.push(eaveGoldRim);

      const cradleGoldRim = new THREE.TorusGeometry(0.164, 0.0065, 6, 6);
      cradleGoldRim.rotateX(Math.PI * 0.5);
      cradleGoldRim.rotateY(Math.PI / 6);
      cradleGoldRim.translate(0, 0.114, 0);
      headGoldParts.push(cradleGoldRim);
    }

    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2;
      const a1 = ((i + 1) / 6) * Math.PI * 2;
      const s0 = Math.sin(a0), c0 = Math.cos(a0);
      const s1 = Math.sin(a1), c1 = Math.cos(a1);

      // Corner glass cage mullion rib aligned strictly to hex glass edges
      const ribCurve = new THREE.LineCurve3(
        new THREE.Vector3(s0 * 0.141, 0.118, c0 * 0.141),
        new THREE.Vector3(s0 * 0.196, 0.522, c0 * 0.196)
      );
      headIronParts.push(new THREE.TubeGeometry(ribCurve, 2, 0.0062, 5, false));

      // Raised forged hood ridge rib sweeping up each of the 6 hex corners to eave tip
      const hoodRibCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s0 * 0.264, 0.540, c0 * 0.264),
        new THREE.Vector3(s0 * 0.196, 0.562, c0 * 0.196),
        new THREE.Vector3(s0 * 0.132, 0.655, c0 * 0.132),
        new THREE.Vector3(s0 * 0.062, 0.768, c0 * 0.062),
      ]);
      headIronParts.push(new THREE.TubeGeometry(hoodRibCurve, 8, 0.0068, 5, false));

      // Delicate gothic trefoil-arch iron filigree bar crowning each of the 6 glass panes
      const pL = new THREE.Vector3(s0 * 0.188, 0.448, c0 * 0.188);
      const pR = new THREE.Vector3(s1 * 0.188, 0.448, c1 * 0.188);
      const pMid = new THREE.Vector3((s0 + s1) * 0.5 * 0.193, 0.514, (c0 + c1) * 0.5 * 0.193);
      const archCurve = new THREE.CatmullRomCurve3([pL, pMid, pR]);
      headIronParts.push(new THREE.TubeGeometry(archCurve, 6, 0.0046, 5, false));

      // Tiny eave corner bead finial
      if (goldTrim) {
        const eavePin = new THREE.SphereGeometry(0.009, 6, 5);
        eavePin.translate(s0 * 0.262, 0.542, c0 * 0.262);
        headGoldParts.push(eavePin);
      }
    }

    const headCageGeo = scope.geo(mergeIndexedGeometries(headIronParts));
    const headGoldGeo = headGoldParts.length > 0 ? scope.geo(mergeIndexedGeometries(headGoldParts)) : null;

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

    const topRingGeo = isHanging ? scope.geo(new THREE.TorusGeometry(0.028, 0.0085, 8, 16)) : null;

    // Add merged post & bracket metalwork first
    const postMesh = new THREE.Mesh(scope.geo(mergeIndexedGeometries(ironGeos)), ironMat);
    postMesh.castShadow = true;
    postMesh.receiveShadow = true;
    g.add(postMesh);
    if (goldGeos.length > 0) {
      const postGoldMesh = new THREE.Mesh(scope.geo(mergeIndexedGeometries(goldGeos)), goldMat);
      postGoldMesh.castShadow = true;
      g.add(postGoldMesh);
    }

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
      const cage = new THREE.Mesh(headCageGeo, ironMat);
      const finial = new THREE.Mesh(hoodFinialGeo, goldTrim ? goldMat : ironMat);
      finial.position.y = 0.822; // apex reaches y = 0.950 -> joins hanging ring at y = 0.965 seamlessly!
      headGroup.add(cradle, pane, hood, cage, finial);

      if (headGoldGeo) {
        headGroup.add(new THREE.Mesh(headGoldGeo, goldMat));
      }
      if (bottomPendantGeo) {
        headGroup.add(new THREE.Mesh(bottomPendantGeo, goldTrim ? goldMat : ironMat));
      }
      if (topRingGeo) {
        const hangRing = new THREE.Mesh(topRingGeo, ironMat);
        hangRing.position.y = headTopRingY;
        headGroup.add(hangRing);
      }

      // Inner wax candle + breathing teardrop flame
      const wax = new THREE.Mesh(candleGeo, waxMat);
      wax.position.y = 0.21;
      const flame = new THREE.Mesh(flameGeo, wickFlameMat);
      flame.position.y = 0.305;
      headGroup.add(wax, flame);
      flames.push(flame);

      // Soft inner radial Additive core glow inside translucent glass cage (clamped to preserve hex iron ribs!)
      const innerGlowMat = scope.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: isCoolGlow ? 0xdbf4ff : 0xffd28a,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
      }));
      const innerGlow = new THREE.Sprite(innerGlowMat);
      innerGlow.position.y = 0.33;
      innerGlow.scale.set(0.52, 0.60, 1);
      innerGlow.renderOrder = 2;
      headGroup.add(innerGlow);
      innerHalos.push({ mat: innerGlowMat, sprite: innerGlow });

      // Soft outer atmospheric warm-amber additive halo (clamped <= 0.24 to prevent whiteout blowout)
      const spMat = scope.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: isCoolGlow ? resolvedGlowColor : 0xffb85c,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(spMat);
      halo.position.y = 0.34;
      halo.scale.set(1.36, 1.36, 1);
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

    // Soft dusk/night volumetric halo cone & tasteful cobblestone ground light pool
    const carvedHeadCoords = lanternPositions.map(([lx, ly, lz]) => [lx, ly + 0.34, lz]);
    const poolCx = style === 'curved' ? 0.56 : 0;
    const carvedAtmoFX = createLampAtmosphereFX(scope, g, {
      headPositions: carvedHeadCoords,
      color: resolvedGlowColor,
      poleHeight: h,
      poolRadius: style === 'double' ? 2.35 : 1.85,
      poolAspectX: style === 'double' ? 1.24 : 1.0,
      poolStrength: 0.28,
      auraRadius: 0.84,
      auraStrength: 0.22,
      coneTopR: 0.15,
      coneBotR: style === 'double' ? 1.22 : 1.38,
      coneStrength: 0.125,
      withCone: true,
      poolCenterX: poolCx,
      poolCenterZ: 0,
    });

    if (scale !== 1.0) g.scale.setScalar(scale);

    let forcedOn = false;
    function update(elapsed = 0, env = null) {
      const breath = 0.94 + 0.04 * Math.sin(elapsed * 4.8 + g.position.x * 1.3) + 0.02 * Math.sin(elapsed * 11.7);
      const dusk = env ? (env.duskFactor || 0) : 0;
      const night = env ? (env.nightFactor || 0) : 0;
      const fog = env ? (env.fogDensity || 0) : 0;

      // Calibrated warm/ice glow strictly clamped to preserve crisp hexagonal iron ribs without whiteout blowout
      const glassBoost = forcedOn
        ? 0.62
        : env
          ? Math.min(0.62, 0.36 + dusk * 0.16 + night * 0.22 + fog * 0.06)
          : 0.52;
      glassMat.emissiveIntensity = Math.min(0.62, glassBoost * breath);

      const lv = forcedOn
        ? 1.15
        : env
          ? (0.48 + dusk * 0.56 + night * 0.88 + fog * 0.30)
          : 0.90;

      for (let i = 0; i < flames.length; i++) {
        const fl = flames[i];
        const fPulse = 0.90 + 0.16 * Math.sin(elapsed * 8.4 + i * 2.1);
        fl.scale.set(0.95 + 0.06 * Math.cos(elapsed * 7.2 + i), fPulse * Math.max(0.75, lv), 0.95 + 0.06 * Math.sin(elapsed * 6.5));
      }
      for (let i = 0; i < innerHalos.length; i++) {
        const innerOp = forcedOn
          ? 0.22
          : Math.min(0.22, (0.10 + dusk * 0.08 + night * 0.11 + fog * 0.03) * breath);
        innerHalos[i].mat.opacity = Math.min(0.22, innerOp);
        const isc = 0.50 + 0.05 * breath;
        innerHalos[i].sprite.scale.set(isc, isc * 1.12, 1);
      }
      for (let i = 0; i < halos.length; i++) {
        const outerOp = forcedOn
          ? 0.24
          : Math.min(0.24, (0.09 + dusk * 0.09 + night * 0.13 + fog * 0.04) * breath);
        halos[i].mat.opacity = Math.min(0.24, outerOp);
        const sc = 1.26 + 0.14 * breath + (night * 0.18 + dusk * 0.10);
        halos[i].sprite.scale.set(sc, sc, 1);
      }
      if (light) light.intensity = lv * 2.40 * breath;
      carvedAtmoFX.update(elapsed, env, forcedOn, breath);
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
   * 6. Fontaine Aristocratic Snow-Porcelain Afternoon Tea Service Set (3A Refined Scale & Detail)
   * Calibrated bone-china proportions with tapered swan-neck teapot & gilded scroll handle,
   * sculpted 3-tier pastry stand (dual-domed macarons, cream-piped berry tarts & petit fours),
   * footed teacups with gilded handles & saucer gold rims, contoured spoons & soft rising steam.
   * Strictly ZERO MeshPhysicalMaterial.transmission!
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
      roughness: 0.13,
      metalness: 0.04,
      clearcoat: 0.94,
      clearcoatRoughness: 0.07,
    }));
    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: goldColor,
      roughness: 0.22,
      metalness: 0.92,
      envMapIntensity: 1.40,
    }));
    const royalBlueMat = scope.mat(new THREE.MeshStandardMaterial({
      color: accentBlue,
      roughness: 0.30,
      metalness: 0.24,
    }));
    const teaMat = scope.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9a4814,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));
    const creamMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      roughness: 0.56,
      metalness: 0.02,
    }));
    const crustMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xd9a15b,
      roughness: 0.72,
      metalness: 0.02,
    }));
    const berryRedMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xc8233c,
      roughness: 0.28,
      metalness: 0.06,
    }));
    const berryBlueMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0x3b6fd8,
      roughness: 0.26,
      metalness: 0.10,
    }));

    // 1. Embroidered lace table doily (calibrated refined tabletop footprint 0.78m x 0.60m)
    if (laceDoily) {
      const doilyGeo = scope.geo(new THREE.PlaneGeometry(0.78, 0.60));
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

    // 2. Sculpted Snow-Porcelain Teapot (calibrated ~0.21m tall bone-china proportion)
    const potGroup = new THREE.Group();
    potGroup.position.set(-0.145, 0, 0.032);
    const potPorcGeos = [];
    const potGoldGeos = [];
    const potBlueGeos = [];

    const potProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.056, 0.0),    // grounded foot ring
      new THREE.Vector2(0.050, 0.012),
      new THREE.Vector2(0.088, 0.044),
      new THREE.Vector2(0.096, 0.084),  // graceful porcelain belly
      new THREE.Vector2(0.078, 0.126),
      new THREE.Vector2(0.052, 0.150),
      new THREE.Vector2(0.060, 0.160),  // flared lip gallery
      new THREE.Vector2(0.052, 0.166),
    ];
    potPorcGeos.push(new THREE.LatheGeometry(potProfile, 24));

    // Domed porcelain lid + sculpted gilded rosebud finial
    const lidProfile = [
      new THREE.Vector2(0.053, 0.160),
      new THREE.Vector2(0.046, 0.180),
      new THREE.Vector2(0.022, 0.194),
      new THREE.Vector2(0.002, 0.198),
    ];
    potPorcGeos.push(new THREE.LatheGeometry(lidProfile, 20));

    const finialGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.196),
      new THREE.Vector2(0.011, 0.200),
      new THREE.Vector2(0.007, 0.207),
      new THREE.Vector2(0.014, 0.218),
      new THREE.Vector2(0.009, 0.228),
      new THREE.Vector2(0.002, 0.233),
    ], 12);
    potGoldGeos.push(finialGeo);

    // Double champagne-gold belly & foot fillets + royal-blue neck filigree collar
    [
      [0.055, 0.0028, 0.005],
      [0.0955, 0.0034, 0.082],
      [0.0885, 0.0024, 0.105],
      [0.0595, 0.0028, 0.161],
    ].forEach(([r, tr, y]) => {
      const b = new THREE.TorusGeometry(r, tr, 7, 28);
      b.rotateX(Math.PI * 0.5);
      b.translate(0, y, 0);
      potGoldGeos.push(b);
    });
    const potBlueBand = new THREE.TorusGeometry(0.056, 0.0032, 7, 24);
    potBlueBand.rotateX(Math.PI * 0.5);
    potBlueBand.translate(0, 0.152, 0);
    potBlueGeos.push(potBlueBand);

    // Tapered swan-neck S-curved porcelain spout + gilded spout lip
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.072, 0.052, 0),
      new THREE.Vector3(0.118, 0.070, 0),
      new THREE.Vector3(0.136, 0.126, 0),
      new THREE.Vector3(0.162, 0.158, 0),
    ]);
    potPorcGeos.push(buildTaperedSplineBranch(spoutCurve, 0.0155, 0.0092, 16, 10, 0, {
      barkRidge: 0,
      capTip: false,
      capBase: false,
    }));
    const spoutTip = new THREE.TorusGeometry(0.010, 0.0024, 6, 14);
    spoutTip.rotateY(Math.PI * 0.38);
    spoutTip.translate(0.162, 0.158, 0);
    potGoldGeos.push(spoutTip);

    // Sculpted Gilded Ear-Scroll Teapot Handle + thumb-rest scroll accent
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.056, 0.142, 0),
      new THREE.Vector3(-0.124, 0.156, 0),
      new THREE.Vector3(-0.146, 0.102, 0),
      new THREE.Vector3(-0.118, 0.052, 0),
      new THREE.Vector3(-0.076, 0.044, 0),
    ]);
    potGoldGeos.push(new THREE.TubeGeometry(handleCurve, 20, 0.0068, 8, false));
    const thumbScroll = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.104, 0.154, 0),
      new THREE.Vector3(-0.112, 0.172, 0),
      new THREE.Vector3(-0.095, 0.170, 0),
    ]);
    potGoldGeos.push(new THREE.TubeGeometry(thumbScroll, 10, 0.0042, 6, false));

    potGroup.add(
      new THREE.Mesh(scope.geo(mergeIndexedGeometries(potPorcGeos)), porcelainMat),
      new THREE.Mesh(scope.geo(mergeIndexedGeometries(potGoldGeos)), goldMat),
      new THREE.Mesh(scope.geo(mergeIndexedGeometries(potBlueGeos)), royalBlueMat),
      createContactShadowDecal(scope, 0.22, 0.22, 0.34)
    );
    g.add(potGroup);

    // 3. Calibrated Three-Tier Afternoon Tea Pastry Stand (~0.405m tall with sculpted macarons, piped tarts & petit fours)
    if (includeStand) {
      const standGroup = new THREE.Group();
      standGroup.position.set(0.175, 0, -0.065);
      const standPorcGeos = [];
      const standGoldGeos = [];
      const standBlueGeos = [];
      const standCreamGeos = [];
      const standCrustGeos = [];
      const standRedGeos = [];
      const standBlueBerryGeos = [];

      const stemProfile = [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.054, 0.0),
        new THREE.Vector2(0.046, 0.012),
        new THREE.Vector2(0.032, 0.022),
        new THREE.Vector2(0.011, 0.044),
        new THREE.Vector2(0.0085, 0.345),
        new THREE.Vector2(0.015, 0.360),
        new THREE.Vector2(0.002, 0.368),
      ];
      standGoldGeos.push(new THREE.LatheGeometry(stemProfile, 16));

      // Ornate French double-scroll top carry ring
      const topLoop = new THREE.TorusGeometry(0.024, 0.0042, 8, 20);
      topLoop.scale(0.88, 1.16, 1.0);
      topLoop.translate(0, 0.392, 0);
      standGoldGeos.push(topLoop);
      const loopCrown = new THREE.SphereGeometry(0.0068, 8, 6);
      loopCrown.translate(0, 0.420, 0);
      standGoldGeos.push(loopCrown);

      const pastryColors = [0x93c5fd, 0xf9a8d4, 0xfef08a, 0xfdba74, 0xe9d5ff, 0xfff1f2];
      const tiers = [
        { y: 0.048, r: 0.134, treats: 6 },
        { y: 0.174, r: 0.106, treats: 5 },
        { y: 0.294, r: 0.078, treats: 3 },
      ];
      tiers.forEach((tier, ti) => {
        const plateProfile = [
          new THREE.Vector2(0.010, 0),
          new THREE.Vector2(tier.r * 0.76, 0.003),
          new THREE.Vector2(tier.r, 0.017),
          new THREE.Vector2(tier.r * 0.96, 0.019),
          new THREE.Vector2(tier.r * 0.74, 0.006),
          new THREE.Vector2(0.010, 0.006),
        ];
        const plate = new THREE.LatheGeometry(plateProfile, 26);
        plate.translate(0, tier.y, 0);
        standPorcGeos.push(plate);

        // Gilded scalloped rim + inner royal-blue porcelain hairline + gilded under-plate calyx collar
        const rim = new THREE.TorusGeometry(tier.r * 0.985, 0.0024, 6, 28);
        rim.rotateX(Math.PI * 0.5);
        rim.translate(0, tier.y + 0.018, 0);
        standGoldGeos.push(rim);

        const blueLine = new THREE.TorusGeometry(tier.r * 0.77, 0.0018, 6, 24);
        blueLine.rotateX(Math.PI * 0.5);
        blueLine.translate(0, tier.y + 0.0075, 0);
        standBlueGeos.push(blueLine);

        const calyx = new THREE.CylinderGeometry(0.022, 0.012, 0.014, 12);
        calyx.translate(0, tier.y - 0.007, 0);
        standGoldGeos.push(calyx);

        // Varied sculpted patisserie: dual-domed macarons, spiral cream-piped berry tarts & petit fours!
        for (let m = 0; m < tier.treats; m++) {
          const a = (m / tier.treats) * Math.PI * 2 + ti * 0.65;
          const pr = tier.r * 0.56;
          const tx = Math.cos(a) * pr;
          const tz = Math.sin(a) * pr;
          const baseY = tier.y + 0.0065;
          const kind = (m + ti) % 3;

          if (kind === 0) {
            // Dual-domed French Macaron (two plump domed meringue shells + ruffled cream filling)
            const shellMat = scope.mat(new THREE.MeshStandardMaterial({
              color: pastryColors[(m + ti * 2) % pastryColors.length],
              roughness: 0.48,
            }));
            const botShell = new THREE.SphereGeometry(0.017, 10, 7);
            botShell.scale(1.0, 0.42, 1.0);
            botShell.translate(tx, baseY + 0.0055, tz);
            const topShell = new THREE.SphereGeometry(0.017, 10, 7);
            topShell.scale(1.0, 0.45, 1.0);
            topShell.translate(tx, baseY + 0.0145, tz);
            standGroup.add(new THREE.Mesh(scope.geo(mergeIndexedGeometries([botShell, topShell])), shellMat));

            const filling = new THREE.TorusGeometry(0.0145, 0.0034, 6, 12);
            filling.rotateX(Math.PI * 0.5);
            filling.translate(tx, baseY + 0.010, tz);
            standCreamGeos.push(filling);
          } else if (kind === 1) {
            // Spiral Cream-Piped Berry Tart (fluted pastry crust + 3-tier whipped cream rosette + berry jewel)
            const crust = new THREE.CylinderGeometry(0.0175, 0.0135, 0.010, 12);
            crust.translate(tx, baseY + 0.005, tz);
            standCrustGeos.push(crust);

            // 3-tier tapered piped cream swirl
            [
              [0.0145, 0.0055, 0.012],
              [0.0105, 0.0055, 0.0165],
              [0.0062, 0.0050, 0.0205],
            ].forEach(([cr, ch, cy]) => {
              const swirl = new THREE.SphereGeometry(cr, 9, 6);
              swirl.scale(1.0, ch / cr, 1.0);
              swirl.translate(tx, baseY + cy, tz);
              standCreamGeos.push(swirl);
            });

            // Glossy strawberry / star-blueberry crowning the whipped cream
            const berry = new THREE.SphereGeometry(0.0058, 8, 6);
            berry.scale(0.92, 1.18, 0.92);
            berry.translate(tx, baseY + 0.0255, tz);
            if ((m + ti) % 2 === 0) standRedGeos.push(berry);
            else standBlueBerryGeos.push(berry);
          } else {
            // Glazed Petit Four Cake with piped cream pearl & gold leaf diamond garnish
            const glazeMat = scope.mat(new THREE.MeshStandardMaterial({
              color: pastryColors[(m + ti + 3) % pastryColors.length],
              roughness: 0.34,
            }));
            const cakeGeo = new THREE.BoxGeometry(0.025, 0.017, 0.025);
            cakeGeo.rotateY(a);
            cakeGeo.translate(tx, baseY + 0.0085, tz);
            standGroup.add(new THREE.Mesh(scope.geo(cakeGeo), glazeMat));

            const creamDot = new THREE.SphereGeometry(0.0065, 8, 6);
            creamDot.scale(1.0, 0.85, 1.0);
            creamDot.translate(tx, baseY + 0.019, tz);
            standCreamGeos.push(creamDot);

            const goldPlaque = new THREE.OctahedronGeometry(0.0055, 0);
            goldPlaque.scale(1.2, 0.28, 0.8);
            goldPlaque.rotateZ(0.35);
            goldPlaque.rotateY(a);
            goldPlaque.translate(tx + 0.003, baseY + 0.022, tz);
            standGoldGeos.push(goldPlaque);
          }
        }
      });

      standGroup.add(
        new THREE.Mesh(scope.geo(mergeIndexedGeometries(standPorcGeos)), porcelainMat),
        new THREE.Mesh(scope.geo(mergeIndexedGeometries(standGoldGeos)), goldMat),
        new THREE.Mesh(scope.geo(mergeIndexedGeometries(standBlueGeos)), royalBlueMat)
      );
      if (standCreamGeos.length) standGroup.add(new THREE.Mesh(scope.geo(mergeIndexedGeometries(standCreamGeos)), creamMat));
      if (standCrustGeos.length) standGroup.add(new THREE.Mesh(scope.geo(mergeIndexedGeometries(standCrustGeos)), crustMat));
      if (standRedGeos.length) standGroup.add(new THREE.Mesh(scope.geo(mergeIndexedGeometries(standRedGeos)), berryRedMat));
      if (standBlueBerryGeos.length) standGroup.add(new THREE.Mesh(scope.geo(mergeIndexedGeometries(standBlueBerryGeos)), berryBlueMat));

      standGroup.add(createContactShadowDecal(scope, 0.28, 0.28, 0.36));
      g.add(standGroup);
    }

    // 4. Footed Bone-China Teacups with Gilded Scroll Handles, Gold-Rimmed Saucers & Contoured Spoons
    const cupCount = Math.max(0, Math.min(4, cups));
    const saucerGeo = scope.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.036, 0.0),
      new THREE.Vector2(0.065, 0.013),
      new THREE.Vector2(0.063, 0.016),
      new THREE.Vector2(0.035, 0.0045),
      new THREE.Vector2(0.002, 0.0045),
    ], 22));
    const saucerGoldRimGeo = scope.geo(new THREE.TorusGeometry(0.064, 0.0018, 6, 26));
    const saucerBlueLineGeo = scope.geo(new THREE.TorusGeometry(0.044, 0.0015, 6, 22));

    const cupGeo = scope.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.005),
      new THREE.Vector2(0.023, 0.005), // footed pedestal base
      new THREE.Vector2(0.018, 0.012),
      new THREE.Vector2(0.033, 0.026),
      new THREE.Vector2(0.041, 0.053),
      new THREE.Vector2(0.0385, 0.055),
      new THREE.Vector2(0.030, 0.026),
      new THREE.Vector2(0.018, 0.010),
      new THREE.Vector2(0.002, 0.010),
    ], 22));
    const cupHandleGeo = scope.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.038, 0.048, 0),
      new THREE.Vector3(0.058, 0.050, 0),
      new THREE.Vector3(0.057, 0.025, 0),
      new THREE.Vector3(0.042, 0.017, 0),
      new THREE.Vector3(0.030, 0.020, 0),
    ]), 14, 0.0036, 7, false));
    const cupRimGeo = scope.geo(new THREE.TorusGeometry(0.040, 0.0019, 6, 22));
    const cupFootGoldGeo = scope.geo(new THREE.TorusGeometry(0.0225, 0.0016, 6, 18));
    const cupBlueStripeGeo = scope.geo(new THREE.TorusGeometry(0.0365, 0.0015, 6, 20));
    const teaDiscGeo = scope.geo(new THREE.CircleGeometry(0.0345, 18));
    teaDiscGeo.rotateX(-Math.PI * 0.5);

    // Sculpted contoured gilded teaspoon (oval bowl + curved slender handle + tail bud)
    const spoonParts = [];
    const spoonBowl = new THREE.SphereGeometry(0.011, 10, 6);
    spoonBowl.scale(1.15, 0.24, 0.72);
    spoonBowl.translate(-0.028, 0.0025, 0);
    spoonParts.push(spoonBowl);
    const spoonStem = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.017, 0.0025, 0),
      new THREE.Vector3(0.008, 0.0038, 0),
      new THREE.Vector3(0.036, 0.0075, 0),
    ]);
    spoonParts.push(new THREE.TubeGeometry(spoonStem, 10, 0.0022, 6, false));
    const spoonTip = new THREE.SphereGeometry(0.0042, 7, 5);
    spoonTip.scale(1.3, 0.45, 0.9);
    spoonTip.translate(0.039, 0.0082, 0);
    spoonParts.push(spoonTip);
    const spoonGeo = scope.geo(mergeIndexedGeometries(spoonParts));

    const cupCoords = [
      [0.048, 0.165, 0.35],
      [-0.225, -0.145, -0.8],
      [0.270, 0.115, 1.1],
      [-0.035, -0.195, 2.2],
    ];
    for (let i = 0; i < cupCount; i++) {
      const [cx, cz, rotY] = cupCoords[i];
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      cg.rotation.y = rotY;
      const saucer = new THREE.Mesh(saucerGeo, porcelainMat);
      const saucerGoldRim = new THREE.Mesh(saucerGoldRimGeo, goldMat);
      saucerGoldRim.rotation.x = Math.PI * 0.5;
      saucerGoldRim.position.y = 0.0155;
      const saucerBlueLine = new THREE.Mesh(saucerBlueLineGeo, royalBlueMat);
      saucerBlueLine.rotation.x = Math.PI * 0.5;
      saucerBlueLine.position.y = 0.0075;

      const cup = new THREE.Mesh(cupGeo, porcelainMat);
      const handle = new THREE.Mesh(cupHandleGeo, goldMat); // gilded bone-china handle
      const rim = new THREE.Mesh(cupRimGeo, goldMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = 0.054;
      const footGold = new THREE.Mesh(cupFootGoldGeo, goldMat);
      footGold.rotation.x = Math.PI * 0.5;
      footGold.position.y = 0.0065;
      const blueStripe = new THREE.Mesh(cupBlueStripeGeo, royalBlueMat);
      blueStripe.rotation.x = Math.PI * 0.5;
      blueStripe.position.y = 0.042;

      const tea = new THREE.Mesh(teaDiscGeo, teaMat);
      tea.position.y = 0.042;
      const spoon = new THREE.Mesh(spoonGeo, goldMat);
      spoon.position.set(-0.004, 0.0115, 0.044);
      spoon.rotation.y = 0.24;

      cg.add(saucer, saucerGoldRim, saucerBlueLine, cup, handle, rim, footGold, blueStripe, tea, spoon, createContactShadowDecal(scope, 0.15, 0.15, 0.28));
      g.add(cg);
    }

    // 5. Delicate rising tea steam wisps aligned above teapot spout & cup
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
        sp.position.set(0.015 + (i - 1) * 0.018, 0.18 + i * 0.06, 0.032);
        sp.scale.set(0.09, 0.13, 1);
        g.add(sp);
        steamWisps.push({ sprite: sp, mat: sm, phase: i * 2.1 });
      }
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function update(elapsed = 0) {
      for (let i = 0; i < steamWisps.length; i++) {
        const sw = steamWisps[i];
        const cycle = ((elapsed * 0.32 + sw.phase) % 1.0);
        sw.sprite.position.y = 0.165 + cycle * 0.24;
        sw.sprite.position.x = 0.015 + Math.sin(elapsed * 1.8 + sw.phase) * 0.020;
        sw.sprite.scale.set(0.06 + cycle * 0.085, 0.085 + cycle * 0.12, 1);
        sw.mat.opacity = Math.sin(cycle * Math.PI) * 0.24;
      }
    }

    return attachHelperApi(g, { update }, () => scope.dispose());
  }

  /**
   * 7. Detailed Hardcover Bookstack + Open Illuminated Manuscript + Brass Corner Guards & Silk Ribbons
   * Features raised leather spine cord hubs, twin gold-foil fillets, open-frame gilt cover embossing,
   * L-shaped brass corner guards, cascading silk bookmarks, and strictly preserves Bug #6 positive-lean geometry!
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
    const pageMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xf4ebd6,
      bumpMap: getBumpTex('plaster'),
      bumpScale: 0.004,
      roughness: 0.84,
    }));
    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.26,
      metalness: 0.90,
      envMapIntensity: 1.35,
    }));
    const copperMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xd4944c,
      roughness: 0.26,
      metalness: 0.90,
    }));
    const crimsonRibbonMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0x991b2e, roughness: 0.58 }));
    const royalRibbonMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0x1e4bb8, roughness: 0.56 }));

    function buildHardcoverBook(bw, bh, bd, colHex, withRibbon = false) {
      const bg = new THREE.Group();
      const leatherMat = scope.mat(new THREE.MeshStandardMaterial({
        color: colHex,
        bumpMap: getBumpTex('tapestry'),
        bumpScale: 0.007,
        roughness: 0.58,
        metalness: 0.06,
      }));
      const boardT = Math.min(0.010, bh * 0.17);
      const innerH = Math.max(0.016, bh - boardT * 2);

      const leatherGeos = [];
      const giltGeos = [];

      // Top & bottom overhanging leather cover boards
      const botB = new THREE.BoxGeometry(bw, boardT, bd);
      botB.translate(0, boardT * 0.5, 0);
      const topB = new THREE.BoxGeometry(bw, boardT, bd);
      topB.translate(0, bh - boardT * 0.5, 0);
      leatherGeos.push(botB, topB);

      // Rounded leather spine sleeve along -X edge
      const spineGeo = new THREE.CylinderGeometry(bh * 0.5, bh * 0.5, bd, 12, 1, false, 0, Math.PI);
      spineGeo.rotateX(Math.PI * 0.5);
      spineGeo.rotateZ(Math.PI * 0.5);
      spineGeo.translate(-bw * 0.5, bh * 0.5, 0);
      leatherGeos.push(spineGeo);

      // Sculpted raised leather spine cord hubs (4-5 ribs) + twin gold-foil fillets flanking each rib
      const bandCount = bh > 0.056 ? 5 : 4;
      for (let b = 0; b < bandCount; b++) {
        const bz = -bd * 0.38 + (b / Math.max(1, bandCount - 1)) * (bd * 0.76);
        // Raised embossed leather cord rib
        const cordHub = new THREE.TorusGeometry(bh * 0.505, Math.min(0.0046, bh * 0.085), 6, 12, Math.PI);
        cordHub.rotateZ(Math.PI * 0.5);
        cordHub.translate(-bw * 0.5, bh * 0.5, bz);
        leatherGeos.push(cordHub);

        // Twin fine gilded foil lines flanking the raised spine cord
        for (const dz of [-0.0045, 0.0045]) {
          const foilLine = new THREE.TorusGeometry(bh * 0.512, 0.0017, 5, 12, Math.PI);
          foilLine.rotateZ(Math.PI * 0.5);
          foilLine.translate(-bw * 0.5, bh * 0.5, bz + dz);
          giltGeos.push(foilLine);
        }
      }

      // Gilded spine title plaque frame nestled between upper spine hubs
      const plaqueH = Math.min(0.048, bd * 0.14);
      const spinePlaque = new THREE.CylinderGeometry(bh * 0.514, bh * 0.514, plaqueH, 10, 1, true, 0.25, Math.PI - 0.5);
      spinePlaque.rotateX(Math.PI * 0.5);
      spinePlaque.rotateZ(Math.PI * 0.5);
      spinePlaque.translate(-bw * 0.5, bh * 0.5, -bd * 0.15);
      giltGeos.push(spinePlaque);

      // Ornate open-frame gold cover border + center diamond filigree crest (replaces chunky solid gold slab!)
      const frameW = bw * 0.72;
      const frameD = bd * 0.76;
      const railW = 0.0055;
      const frameY = bh + 0.0008;
      for (const sz of [-1, 1]) {
        const hBar = new THREE.BoxGeometry(frameW, 0.0018, railW);
        hBar.translate(0.006, frameY, sz * (frameD * 0.5));
        giltGeos.push(hBar);
      }
      for (const sx of [-1, 1]) {
        const vBar = new THREE.BoxGeometry(railW, 0.0018, frameD + railW);
        vBar.translate(0.006 + sx * (frameW * 0.5), frameY, 0);
        giltGeos.push(vBar);
      }
      const centerEmblem = new THREE.OctahedronGeometry(Math.min(bw, bd) * 0.11, 0);
      centerEmblem.scale(0.88, 0.14, 1.24);
      centerEmblem.translate(0.008, bh + 0.0014, 0);
      giltGeos.push(centerEmblem);

      // L-shaped Brass Corner Guards wrapping outer fore-edge corners (+X, ±Z) of top & bottom boards (strictly >= 0)
      const cgLen = Math.min(0.036, bw * 0.16);
      const cgT = boardT + 0.0016;
      for (const sy of [0, 1]) {
        const cy = sy === 0 ? cgT * 0.5 : bh - cgT * 0.5;
        for (const sz of [-1, 1]) {
          // Fore-edge leg along Z
          const legZ = new THREE.BoxGeometry(0.0048, cgT, cgLen);
          legZ.translate(bw * 0.5 - 0.0014, cy, sz * (bd * 0.5 - cgLen * 0.5 + 0.0005));
          // Head/tail leg along X
          const legX = new THREE.BoxGeometry(cgLen, cgT, 0.0048);
          legX.translate(bw * 0.5 - cgLen * 0.5 + 0.0005, cy, sz * (bd * 0.5 - 0.0014));
          // Flat corner cap plate flush inside [0, bh + 0.0018]
          const capPlate = new THREE.BoxGeometry(cgLen * 0.72, 0.0018, cgLen * 0.72);
          capPlate.translate(
            bw * 0.5 - cgLen * 0.36,
            sy === 0 ? 0.0009 : bh + 0.0009,
            sz * (bd * 0.5 - cgLen * 0.36)
          );
          giltGeos.push(legZ, legX, capPlate);
        }
      }

      bg.add(
        new THREE.Mesh(scope.geo(mergeIndexedGeometries(leatherGeos)), leatherMat),
        new THREE.Mesh(scope.geo(mergeIndexedGeometries(giltGeos)), goldMat)
      );

      // Recessed cream parchment page block with subtle top/bottom woven headbands
      const pages = new THREE.Mesh(scope.geo(new THREE.BoxGeometry(bw - 0.016, innerH, bd - 0.018)), pageMat);
      pages.position.set(0.004, bh * 0.5, 0);
      bg.add(pages);

      // Decorative silk headband rolls tucked at top & bottom of spine
      for (const sz of [-1, 1]) {
        const hb = new THREE.Mesh(
          scope.geo(new THREE.CylinderGeometry(innerH * 0.42, innerH * 0.42, 0.007, 8)),
          crimsonRibbonMat
        );
        hb.rotation.x = Math.PI * 0.5;
        hb.position.set(-bw * 0.46, bh * 0.5, sz * (bd * 0.5 - 0.008));
        bg.add(hb);
      }

      // Optional cascading silk ribbon bookmark emerging cleanly from page fore-edge
      if (withRibbon) {
        const rCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(bw * 0.32, bh * 0.52, bd * 0.20),
          new THREE.Vector3(bw * 0.52, bh * 0.48, bd * 0.36),
          new THREE.Vector3(bw * 0.56, bh * 0.16, bd * 0.52),
          new THREE.Vector3(bw * 0.58, 0.005, bd * 0.62),
        ]);
        const rMesh = new THREE.Mesh(scope.geo(new THREE.TubeGeometry(rCurve, 12, 0.0042, 6, false)), royalRibbonMat);
        const rTip = new THREE.Mesh(scope.geo(new THREE.OctahedronGeometry(0.0075, 0)), goldMat);
        rTip.scale.set(0.85, 0.35, 1.35);
        rTip.position.set(bw * 0.58, 0.006, bd * 0.635);
        bg.add(rMesh, rTip);
      }

      return bg;
    }

    // 1. Staggered stacked hardcover volumes (calibrated antique codex proportions)
    let stackY = 0;
    let baseHalfW = 0.135;
    const stackCount = Math.max(1, Math.min(10, count));
    for (let i = 0; i < stackCount; i++) {
      const shrink = 1.0 - (i / Math.max(2, stackCount)) * 0.22;
      const bw = (0.255 + rng() * 0.065) * shrink;
      const bd = (0.345 + rng() * 0.075) * shrink;
      const bh = 0.044 + rng() * 0.030;
      if (i === 0) baseHalfW = Math.max(0.125, Math.min(0.175, bw * 0.5));
      const col = coverPalette[(i + Math.floor(rng() * coverPalette.length)) % coverPalette.length];
      // Add graceful trailing bookmark on the base volume (stays safely >= y=0.005 on tabletop!)
      const book = buildHardcoverBook(bw, bh, bd, col, bookmark && i === 0);
      book.position.set((rng() - 0.5) * 0.036, stackY, (rng() - 0.5) * 0.036);
      book.rotation.y = (rng() - 0.5) * 0.48;
      g.add(book);
      stackY += bh;
    }

    // Optional casually leaning volumes resting positively against left stack side & flush on y = 0 (Bug #6 preserved!)
    const leanCount = Math.max(0, Math.min(2, leaning));
    for (let i = 0; i < leanCount; i++) {
      const bw = 0.24;
      const bh = 0.046;
      const bd = 0.33;
      const rz = 1.18 - i * 0.14; // positive tilt leans top edge (+X) directly against stack side
      const absRz = Math.abs(rz);
      const centerY = Math.sin(absRz) * (bw * 0.5 + 0.002) + Math.cos(absRz) * (bh * 0.5 + 0.002);
      const topReachX = Math.cos(absRz) * (bw * 0.5) + Math.sin(absRz) * (bh * 0.5);

      const leanPivot = new THREE.Group();
      const lb = buildHardcoverBook(bw, bh, bd, coverPalette[(i + 3) % coverPalette.length], false);
      lb.position.y = -bh * 0.5;
      lb.rotation.y = Math.PI; // gilded spine rests upward against stack; flat bottom fore-edge sits cleanly at y = 0
      leanPivot.add(lb);

      leanPivot.position.set(-(baseHalfW + topReachX - 0.008) - i * 0.058, centerY, (i - 0.5) * 0.044);
      leanPivot.rotation.z = rz;
      leanPivot.rotation.y = 0.12 * (i === 0 ? 1 : -1);
      g.add(leanPivot);
    }

    // 2. Open Illuminated Manuscript with Curved Arched Pages, Brass Corner Guards & Twin Silk Ribbons
    let bookmarkMesh = null;
    if (openBook) {
      const og = new THREE.Group();
      if (openLayout === 'top') {
        og.position.set(0.01, stackY + 0.004, 0.01);
        og.rotation.y = 0.22;
      } else {
        og.position.set(0.35, 0, 0.10);
        og.rotation.y = -0.34;
      }

      const openCoverMat = scope.mat(new THREE.MeshStandardMaterial({
        color: 0x18347a,
        bumpMap: getBumpTex('tapestry'),
        bumpScale: 0.006,
        roughness: 0.56,
      }));
      const lw = 0.21, ld = 0.295;
      const openCoverGeos = [];
      const openGoldGeos = [];
      for (const side of [-1, 1]) {
        const board = new THREE.BoxGeometry(lw, 0.010, ld);
        board.rotateZ(-side * 0.055);
        board.translate(side * (lw * 0.5 + 0.004), 0.011, 0);
        openCoverGeos.push(board);

        // Brass corner guards on outer corners of open manuscript boards
        for (const sz of [-1, 1]) {
          const cg = new THREE.BoxGeometry(0.024, 0.011, 0.024);
          cg.rotateZ(-side * 0.055);
          cg.translate(side * (lw - 0.008), 0.008, sz * (ld * 0.5 - 0.010));
          openGoldGeos.push(cg);
        }
      }
      // Rounded central spine binding joining the open covers
      const openSpine = new THREE.CylinderGeometry(0.014, 0.014, ld, 8);
      openSpine.rotateX(Math.PI * 0.5);
      openSpine.translate(0, 0.012, 0);
      openCoverGeos.push(openSpine);

      og.add(
        new THREE.Mesh(scope.geo(mergeIndexedGeometries(openCoverGeos)), openCoverMat),
        new THREE.Mesh(scope.geo(mergeIndexedGeometries(openGoldGeos)), goldMat)
      );

      // Gently arched continuous open-book page spread
      const spreadW = lw * 1.92;
      const spreadD = ld * 0.92;
      const spreadGeo = scope.geo(new THREE.PlaneGeometry(spreadW, spreadD, 24, 4));
      spreadGeo.rotateX(-Math.PI * 0.5);
      const spos = spreadGeo.attributes.position;
      for (let i = 0; i < spos.count; i++) {
        const x = spos.getX(i);
        const halfT = Math.abs(x) / (spreadW * 0.5);
        const arch = Math.sin(halfT * Math.PI) * 0.025 + halfT * 0.006;
        spos.setY(i, 0.020 + arch);
      }
      spos.needsUpdate = true;
      spreadGeo.computeVertexNormals();

      const spreadMat = scope.mat(new THREE.MeshStandardMaterial({
        map: getManuscriptSpreadTex(),
        roughness: 0.84,
        side: THREE.DoubleSide,
      }));
      og.add(new THREE.Mesh(spreadGeo, spreadMat));

      // Contoured stepped parchment page-block wedges tucked cleanly under arched pages (no boxy poke-through!)
      for (const side of [-1, 1]) {
        const blk = new THREE.BoxGeometry(lw * 0.90, 0.016, spreadD * 0.98);
        blk.rotateZ(-side * 0.045);
        blk.translate(side * lw * 0.48, 0.018, 0);
        og.add(new THREE.Mesh(scope.geo(blk), pageMat));
      }

      // 3. Filigree Copper Bookmark + Twin Flowing Silk Ribbons with Gold Tassel Tips
      if (bookmark) {
        const bmGroup = new THREE.Group();
        const strip = new THREE.Mesh(scope.geo(new THREE.BoxGeometry(0.022, 0.0026, 0.21)), copperMat);
        strip.position.set(0.052, 0.046, 0.052);
        strip.rotation.y = 0.24;
        const medallion = new THREE.Mesh(scope.geo(new THREE.OctahedronGeometry(0.014, 0)), goldMat);
        medallion.scale.set(1.0, 0.24, 1.25);
        medallion.position.set(0.076, 0.048, 0.152);
        const eyeRing = new THREE.Mesh(scope.geo(new THREE.TorusGeometry(0.0085, 0.002, 6, 12)), copperMat);
        eyeRing.rotation.x = Math.PI * 0.5;
        eyeRing.position.set(0.082, 0.048, 0.170);
        bmGroup.add(strip, medallion, eyeRing);

        // Primary crimson silk ribbon flowing out past bottom margin
        const ribbonCurve1 = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.0, 0.022, 0.03),
          new THREE.Vector3(0.016, 0.024, spreadD * 0.52),
          new THREE.Vector3(0.044, 0.007, spreadD * 0.66),
          new THREE.Vector3(0.078, 0.004, spreadD * 0.78),
        ]);
        bmGroup.add(new THREE.Mesh(scope.geo(new THREE.TubeGeometry(ribbonCurve1, 14, 0.0042, 6, false)), crimsonRibbonMat));
        const tip1 = new THREE.Mesh(scope.geo(new THREE.OctahedronGeometry(0.0068, 0)), goldMat);
        tip1.scale.set(0.85, 0.35, 1.3);
        tip1.position.set(0.082, 0.005, spreadD * 0.79);
        bmGroup.add(tip1);

        // Secondary royal-blue silk ribbon curving softly to opposite side
        const ribbonCurve2 = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.004, 0.022, 0.02),
          new THREE.Vector3(-0.018, 0.024, spreadD * 0.50),
          new THREE.Vector3(-0.046, 0.007, spreadD * 0.64),
          new THREE.Vector3(-0.068, 0.004, spreadD * 0.74),
        ]);
        bmGroup.add(new THREE.Mesh(scope.geo(new THREE.TubeGeometry(ribbonCurve2, 12, 0.0038, 6, false)), royalRibbonMat));
        const tip2 = new THREE.Mesh(scope.geo(new THREE.OctahedronGeometry(0.0062, 0)), goldMat);
        tip2.scale.set(0.85, 0.35, 1.3);
        tip2.position.set(-0.071, 0.005, spreadD * 0.75);
        bmGroup.add(tip2);

        og.add(bmGroup);
        bookmarkMesh = bmGroup;
      }

      if (withShadow && openLayout === 'beside') {
        og.add(createContactShadowDecal(scope, 0.48, 0.36, 0.32));
      }
      g.add(og);
    }

    if (withShadow) {
      g.add(createContactShadowDecal(scope, 0.48, 0.50, 0.36));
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

    // Museum-grade oil painting canvas with subtle linen satin sheen
    const artTex = enforceClampUnitTex(getOilPaintingTex(subject, seed));
    const artMat = scope.mat(new THREE.MeshStandardMaterial({
      map: artTex,
      normalMap: enforceClampUnitTex(artTex?.userData?.normalMap || null),
      bumpMap: artTex?.userData?.normalMap ? null : getBumpTex('tapestry'),
      bumpScale: 0.004,
      roughness: 0.44,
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
        emissiveIntensity: 1.15,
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
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const wash = new THREE.Mesh(scope.geo(new THREE.PlaneGeometry(width * 0.92, height * 0.72)), glowMat);
      wash.position.set(0, hh * 0.22, 0.055);
      g.add(wash);

      if (withPointLight) {
        light = new THREE.PointLight(0xffd68a, 1.25, 5.5, 1.8);
        light.position.set(0, barY - 0.12, barZ - 0.05);
        g.add(light);
      }
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function update(elapsed = 0, env = null) {
      if (!lampMat) return;
      const lv = env ? (0.55 + (env.duskFactor || 0) * 0.50 + (env.nightFactor || 0) * 0.75) : 1.0;
      const pulse = 0.97 + 0.03 * Math.sin(elapsed * 3.1);
      lampMat.emissiveIntensity = Math.min(1.35, 0.95 * lv * pulse);
      if (glowMat) glowMat.opacity = Math.min(0.36, 0.20 * lv * pulse);
      if (light) light.intensity = Math.min(1.45, 1.15 * lv * pulse);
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
   * 10. Multi-Lobed Organic Wet Puddle Mirror + Dark Capillary Wet Margin + Stretched Streetlamp Reflections & Crisp Elliptical Raindrop Ripples
   */
  function createWetPuddleMirror(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      radiusX = opts.width ? opts.width * 0.5 : 1.45,
      radiusZ = opts.depth ? opts.depth * 0.5 : 0.95,
      color = 0x243e6c,
      opacity = 0.76,
      seed = 1,
      ripples = true,
      alwaysRipple = false,
      y = 0.012,
      lampColor = 0xffbe52,
    } = opts;

    const g = new THREE.Group();
    const rng = makeHelperRng(seed * 613 + 17);

    // Rich 5-harmonic multi-lobed organic puddle silhouette (zero geometric ovals or discs!)
    const p1 = rng() * Math.PI * 2;
    const p2 = rng() * Math.PI * 2;
    const p3 = rng() * Math.PI * 2;
    const p4 = rng() * Math.PI * 2;
    const p5 = rng() * Math.PI * 2;
    const contourPts = [];
    const segs = 48;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const mod = 1.0
        + 0.22 * Math.cos(2 * a + p1)
        + 0.16 * Math.sin(3 * a + p2)
        + 0.11 * Math.cos(4 * a + p4)
        + 0.08 * Math.sin(5 * a + p3)
        + 0.045 * Math.cos(7 * a + p5);
      const clampedMod = Math.max(0.54, Math.min(1.38, mod));
      contourPts.push(new THREE.Vector2(Math.cos(a) * radiusX * clampedMod, Math.sin(a) * radiusZ * clampedMod));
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

    const puddleGeo = scope.geo(new THREE.ShapeGeometry(shape, 18));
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

    // Capillary dark damp-stone wet margin collar hugging the organic puddle boundary (28%-36% darkening)
    const dampFeatherTex = getSharedCanvasTex('wet_puddle_damp_margin_v2', 128, 128, (ctx, w, h) => {
      const gRad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.14, w * 0.5, h * 0.5, w * 0.5);
      gRad.addColorStop(0.0, 'rgba(255,255,255,0.88)');
      gRad.addColorStop(0.64, 'rgba(255,255,255,0.92)');
      gRad.addColorStop(0.84, 'rgba(255,255,255,0.52)');
      gRad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = gRad;
      ctx.fillRect(0, 0, w, h);
    }, { linear: true });
    const dampRimMat = scope.mat(new THREE.MeshBasicMaterial({
      color: 0x0c1422,
      map: dampFeatherTex || null,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const dampRim = new THREE.Mesh(puddleGeo, dampRimMat);
    dampRim.scale.set(1.19, 1, 1.19);
    dampRim.position.y = y - 0.003;
    g.add(dampRim);

    const puddleUniforms = {
      uTime: { value: 0 },
      uDusk: { value: 0 },
      uNight: { value: 0 },
      uRain: { value: alwaysRipple ? 0.55 : 0 },
      uPuddleLevel: { value: alwaysRipple ? 0.85 : 0.80 },
      uSeed: { value: ((Math.abs(Number(seed) || 1) % 97) * 0.37) },
      uLampColor: { value: new THREE.Color(lampColor) },
      uSkyReflectColor: { value: new THREE.Color(0x4e78b8) },
    };

    const puddleMat = scope.mat(new THREE.MeshPhysicalMaterial({
      map: getPuddleSheenTex(),
      color: new THREE.Color(color),
      roughness: 0.042,
      metalness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.038,
      reflectivity: 1.0,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    puddleMat.customProgramCacheKey = () => 'w3d_wet_puddle_mirror_cinema_v5';
    puddleMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = puddleUniforms.uTime;
      shader.uniforms.uDusk = puddleUniforms.uDusk;
      shader.uniforms.uNight = puddleUniforms.uNight;
      shader.uniforms.uRain = puddleUniforms.uRain;
      shader.uniforms.uPuddleLevel = puddleUniforms.uPuddleLevel;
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
          uniform float uPuddleLevel;
          uniform float uSeed;
          uniform vec3 uLampColor;
          uniform vec3 uSkyReflectColor;
          varying vec2 vPuddleUv;
          varying vec3 vPuddleWorldPos;

          vec2 pmHash22(vec2 p) {
            float n = sin(dot(p, vec2(127.1, 311.7))) * 43758.5453;
            return fract(vec2(n, n * 1.2154));
          }

          // Multi-ring concentric raindrop ripple evaluator (3x3 neighbor search, zero cell border clipping)
          vec3 pmConcentricRipples(vec2 wp, float scale, float speed, float time) {
            vec2 p = wp * scale;
            vec2 cell = floor(p);
            vec2 f = fract(p);
            vec2 grad = vec2(0.0);
            float rings = 0.0;
            for (int oy = -1; oy <= 1; oy++) {
              for (int ox = -1; ox <= 1; ox++) {
                vec2 nb = cell + vec2(float(ox), float(oy));
                vec2 rnd = pmHash22(nb + vec2(uSeed, -uSeed * 0.7));
                float cyc = fract(time * speed + rnd.x * 5.7 + rnd.y * 3.9);
                if (cyc > 0.86) continue;
                float age = cyc / 0.86;
                vec2 ctr = vec2(float(ox), float(oy)) + vec2(0.18) + rnd * 0.64;
                vec2 diff = f - ctr;
                float dist = length(diff);
                float rOuter = 0.08 + age * 0.56;
                float env = smoothstep(0.0, 0.16, age) * pow(1.0 - age, 1.65);
                float radialSoft = smoothstep(0.02, 0.12, dist) * smoothstep(0.68, 0.34, dist);

                float b1 = dist - rOuter;
                float c1 = exp(-b1 * b1 * 1320.0) * 0.78 + exp(-b1 * b1 * 260.0) * 0.22;
                float rInner = rOuter - 0.125;
                float b2 = dist - rInner;
                float c2 = (rInner > 0.03 ? (exp(-b2 * b2 * 1600.0) * 0.78 + exp(-b2 * b2 * 320.0) * 0.22) * 0.58 : 0.0);
                float rInner2 = rOuter - 0.24;
                float b3 = dist - rInner2;
                float c3 = (rInner2 > 0.03 ? (exp(-b3 * b3 * 1880.0) * 0.78 + exp(-b3 * b3 * 380.0) * 0.22) * 0.30 : 0.0);

                float ringSum = (c1 + c2 + c3) * env * radialSoft;
                vec2 dir = diff / max(dist, 0.001);
                float waveSlope = (sin(b1 * 34.0) * exp(-abs(b1) * 14.0)) * env * radialSoft;
                grad += dir * waveSlope;
                rings = max(rings, ringSum);
              }
            }
            return vec3(grad, rings);
          }
          `
        )
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
          #include <color_fragment>
          {
            // Suppress milky pale diffuse haze by ~45% into deep cool indigo water mirror backing
            diffuseColor.rgb = mix(diffuseColor.rgb * 0.52, vec3(0.028, 0.062, 0.140), 0.48);
            // Built-in dark capillary wet margin collar along outer puddle rim (28-36% darker than wet core)
            float pmRad = length(vPuddleUv - vec2(0.5));
            float pmMargin = smoothstep(0.28, 0.44, pmRad) * (1.0 - smoothstep(0.45, 0.50, pmRad));
            diffuseColor.rgb *= (1.0 - pmMargin * 0.34);
          }
          `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          /* glsl */ `
          #include <roughnessmap_fragment>
          {
            // Transition smoothly from mirror core (0.055) to damp wet margin (0.28)
            float pmRadR = length(vPuddleUv - vec2(0.5));
            float pmRimT = smoothstep(0.30, 0.46, pmRadR);
            roughnessFactor = mix(0.055, 0.30, pmRimT);
          }
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          #include <emissivemap_fragment>
          vec3 pView = normalize(cameraPosition - vPuddleWorldPos);
          vec2 wp = vPuddleWorldPos.xz;

          // Raindrop concentric ripple normal perturbation + crisp ice-white ring crests
          float rainGate = smoothstep(0.04, 0.28, uRain) * smoothstep(0.12, 0.28, uPuddleLevel);
          vec3 ripA = rainGate > 0.005 ? pmConcentricRipples(wp, 0.72, 0.64, uTime) : vec3(0.0);
          vec3 ripB = rainGate > 0.005 ? pmConcentricRipples(wp + vec2(3.1, -2.4), 1.18, 0.86, uTime + 1.7) : vec3(0.0);
          vec2 ripGrad = (ripA.xy * 0.14 + ripB.xy * 0.09) * rainGate;
          float ripRing = clamp(max(ripA.z, ripB.z * 0.84) * rainGate, 0.0, 1.0);

          vec3 pN = normalize(vec3(ripGrad.x, 1.0, ripGrad.y));
          float pFresnel = 0.10 + 0.90 * pow(1.0 - clamp(dot(pN, pView), 0.0, 1.0), 3.1);

          // Analytic surface micro-ripples amplified by active rainfall
          float ripAmp = 0.05 + uRain * 0.15;
          float w1 = sin(wp.x * 6.4 + wp.y * 2.9 + uTime * 2.4 + uSeed);
          float w2 = cos(wp.x * 3.8 - wp.y * 8.4 - uTime * 3.1 - uSeed * 1.7);
          float nx = (w1 * 0.60 + w2 * 0.40) * ripAmp + ripGrad.x * 2.2;
          float nz = (w2 * 0.65 - w1 * 0.35) * ripAmp + ripGrad.y * 2.2;

          // Vertically (view-ray Z) stretched warm golden streetlamp reflection ribbons with live camera parallax
          float px = wp.x - pView.x * 1.35 + nx * 1.15;
          float colA = pow(0.5 + 0.5 * cos(px * 0.92 + 0.55 + uSeed * 0.5), 10.0);
          float colB = pow(0.5 + 0.5 * cos(px * 1.62 - 1.25 - uSeed * 0.3), 14.0) * 0.78;
          float localCenter = exp(-pow((vPuddleUv.x - 0.5 + nx * 0.22) * 4.0, 2.0)) * 0.72;
          float lampCols = clamp(colA + colB + localCenter, 0.0, 1.38);

          // Horizontal ripple-sliced liquid shimmer bands along Z
          float bandA = 0.5 + 0.5 * sin(wp.y * 9.6 - uTime * 3.2 + nz * 11.0);
          float bandB = 0.5 + 0.5 * cos(wp.y * 17.2 + uTime * 4.1 - nx * 13.0);
          float liquidShimmer = smoothstep(0.16, 0.92, bandA * 0.62 + bandB * 0.46);
          float hotGlint = pow(max(0.0, bandA * bandB), 2.7) * 1.18;

          float nightDusk = clamp(uDusk * 0.96 + uNight * 1.24, 0.0, 1.28);
          float rainBoost = clamp(uRain * 0.92, 0.0, 1.0);
          float warmMask = clamp(nightDusk * (0.86 + rainBoost * 0.54) + rainBoost * 0.40, 0.0, 1.56);

          vec3 warmCore = mix(uLampColor, vec3(1.0, 0.89, 0.62), clamp(hotGlint * 0.55, 0.0, 0.72));
          vec3 lampRefl = warmCore * lampCols * (0.52 * liquidShimmer + hotGlint * 0.84) * (0.24 + 0.84 * pFresnel) * warmMask;
          // Deep cool indigo sky reflection suppressed ~45% to keep puddles crystal-clear, never milky!
          vec3 skySheen = min(uSkyReflectColor * pFresnel * (0.11 + rainBoost * 0.16 + nightDusk * 0.11) * (0.76 + 0.24 * liquidShimmer) * 0.48, vec3(0.26));

          // Translucent feathered water-film concentric elliptical raindrop rings (zero hard white sticker edges)
          vec3 rippleCol = mix(vec3(0.56, 0.78, 0.98), mix(vec3(0.76, 0.88, 1.0), warmCore, 0.46), clamp(warmMask * 0.45, 0.0, 0.58)) * ripRing * 0.50;

          // Mirror core tapers cleanly inside the dark capillary wet margin
          float coreFade = smoothstep(0.45, 0.22, length(vPuddleUv - vec2(0.5)));
          totalEmissiveRadiance += (lampRefl + skySheen + rippleCol) * coreFade;
          `
        );
    };

    const puddleMesh = new THREE.Mesh(puddleGeo, puddleMat);
    puddleMesh.position.y = y;
    puddleMesh.renderOrder = 2;
    g.add(puddleMesh);

    // Pool of expanding Gaussian-feathered dual-concentric water-film ripple quads (zero hard vector ring cutouts!)
    const ripplePool = [];
    if (ripples) {
      const rippleTex = getSharedCanvasTex('wet_puddle_soft_ripple_v1', 256, 256, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const gRad = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.5);
        gRad.addColorStop(0.0, 'rgba(210, 232, 255, 0.0)');
        gRad.addColorStop(0.42, 'rgba(210, 232, 255, 0.0)');
        gRad.addColorStop(0.50, 'rgba(210, 232, 255, 0.14)');
        gRad.addColorStop(0.56, 'rgba(220, 238, 255, 0.42)');
        gRad.addColorStop(0.62, 'rgba(210, 232, 255, 0.14)');
        gRad.addColorStop(0.70, 'rgba(210, 232, 255, 0.0)');
        gRad.addColorStop(0.77, 'rgba(210, 232, 255, 0.16)');
        gRad.addColorStop(0.84, 'rgba(220, 238, 255, 0.56)');
        gRad.addColorStop(0.865, 'rgba(230, 244, 255, 0.84)');
        gRad.addColorStop(0.89, 'rgba(220, 238, 255, 0.48)');
        gRad.addColorStop(0.94, 'rgba(210, 232, 255, 0.12)');
        gRad.addColorStop(1.0, 'rgba(210, 232, 255, 0.0)');
        ctx.fillStyle = gRad;
        ctx.fillRect(0, 0, w, h);
      }, { srgb: true, linear: true });

      if (rippleTex) {
        const ringGeo = scope.geo(new THREE.PlaneGeometry(2, 2, 1, 1));
        ringGeo.rotateX(-Math.PI * 0.5);
        for (let i = 0; i < 6; i++) {
          const rm = scope.mat(new THREE.MeshBasicMaterial({
            color: 0x9cc8f4,
            map: rippleTex,
            transparent: true,
            opacity: 0.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }));
          const rMesh = new THREE.Mesh(ringGeo, rm);
          rMesh.position.set(
            (rng() - 0.5) * radiusX * 0.92,
            y + 0.005,
            (rng() - 0.5) * radiusZ * 0.92
          );
          rMesh.scale.setScalar(0.05);
          rMesh.renderOrder = 3;
          rMesh.visible = false;
          g.add(rMesh);
          ripplePool.push({
            mesh: rMesh,
            mat: rm,
            offset: i * 0.29 + rng() * 0.22,
            manualStart: -10,
            maxR: Math.min(radiusX, radiusZ) * (0.34 + rng() * 0.22),
          });
        }
      }
    }

    let lastElapsed = 0;
    let manualCursor = 0;
    const baseCol = new THREE.Color(color);
    const duskCol = new THREE.Color(0x2a355c);
    const nightCol = new THREE.Color(0x102042);
    const skyDayCol = new THREE.Color(0x4e78b8);
    const skyDuskCol = new THREE.Color(0x5c5888);
    const skyNightCol = new THREE.Color(0x1f3c75);
    const lampDuskCol = new THREE.Color(lampColor);
    const lampNightCol = new THREE.Color(0xffd078);
    const tmpSky = new THREE.Color();
    const tmpLamp = new THREE.Color();
    const tmpBaseCol = new THREE.Color();
    const rippleCoolCol = new THREE.Color(0x9cc8f4);
    const rippleWarmCol = new THREE.Color(0xdcc296);
    const tmpRippleCol = new THREE.Color();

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
      const rain = env && typeof env.rainIntensity === 'number' ? Math.max(0, Math.min(1.2, env.rainIntensity)) : 0;
      const activeRain = alwaysRipple ? Math.max(0.55, rain) : rain;
      const hasExplicitPuddle = env && typeof env.puddleLevel === 'number';
      const weatherKey = env && typeof env.weather === 'string' ? env.weather.toLowerCase() : '';
      const effPuddle = alwaysRipple
        ? 0.85
        : (hasExplicitPuddle
          ? Math.max(0, Math.min(1, env.puddleLevel))
          : (weatherKey === 'clear' && rain <= 0.01 ? 0 : (rain > 0.04 ? Math.min(1, 0.45 + rain * 0.55) : 0.72)));

      // Strict clear-weather iron law: zero puddles & zero ripples when puddleLevel <= 0.01
      if (!alwaysRipple && effPuddle <= 0.01 && activeRain <= 0.01) {
        puddleUniforms.uRain.value = 0;
        puddleUniforms.uPuddleLevel.value = 0;
        puddleMesh.visible = false;
        dampRim.visible = false;
        for (let i = 0; i < ripplePool.length; i++) {
          ripplePool[i].mat.opacity = 0;
          ripplePool[i].mesh.visible = false;
        }
        return;
      }

      puddleMesh.visible = true;
      dampRim.visible = true;

      puddleUniforms.uTime.value = typeof elapsed === 'number' ? elapsed : 0;
      puddleUniforms.uDusk.value = w.dusk;
      puddleUniforms.uNight.value = w.night;
      puddleUniforms.uRain.value = activeRain;
      puddleUniforms.uPuddleLevel.value = effPuddle;

      tmpSky.copy(skyDayCol).lerp(skyDuskCol, w.dusk).lerp(skyNightCol, w.night);
      puddleUniforms.uSkyReflectColor.value.copy(tmpSky);
      tmpLamp.copy(lampDuskCol).lerp(lampNightCol, w.night * 0.65);
      puddleUniforms.uLampColor.value.copy(tmpLamp);
      dampRimMat.opacity = Math.min(0.36, (0.26 + activeRain * 0.08 + (w.dusk + w.night) * 0.02) * Math.min(1, effPuddle * 1.35));

      if (env) {
        tmpBaseCol.copy(baseCol);
        if (env.duskFactor > 0.01) tmpBaseCol.lerp(duskCol, env.duskFactor * 0.42);
        if (env.nightFactor > 0.01) tmpBaseCol.lerp(nightCol, env.nightFactor * 0.52);
        puddleMat.color.copy(tmpBaseCol);
      }

      const rainVis = activeRain > 0.04 && effPuddle > 0.15;
      const rainGain = Math.min(1, Math.max(0, (activeRain - 0.04) / 0.26));
      tmpRippleCol.copy(rippleCoolCol).lerp(rippleWarmCol, Math.min(0.42, (w.dusk * 0.30 + w.night * 0.42)));
      for (let i = 0; i < ripplePool.length; i++) {
        const rp = ripplePool[i];
        const manualAge = elapsed - rp.manualStart;
        if (manualAge >= 0 && manualAge < 1.25) {
          const t = manualAge / 1.25;
          rp.mesh.visible = true;
          rp.mesh.scale.setScalar(0.05 + t * rp.maxR * 1.38);
          rp.mat.color.copy(tmpRippleCol);
          rp.mat.opacity = Math.min(1, t / 0.14) * Math.pow(1.0 - t, 1.85) * 0.50;
        } else if (rainVis) {
          const speed = 0.68 + activeRain * 0.58;
          const t = ((elapsed * speed + rp.offset) % 1.0);
          rp.mesh.visible = true;
          rp.mesh.scale.setScalar(0.06 + t * rp.maxR);
          const fadeIn = Math.min(1, t / 0.16);
          rp.mat.color.copy(tmpRippleCol);
          rp.mat.opacity = fadeIn * Math.pow(1.0 - t, 1.85) * (0.28 + rainGain * 0.20);
        } else {
          rp.mat.opacity = 0;
          rp.mesh.visible = false;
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
   * 10b. 3-Tier Organic Wet Ground Puddle & Concentric Elliptical Raindrop Ripple Overlay
   * Physical 3-zone contrast over outdoor stone plazas (y = 0.016, zero transmission):
   *  1) Dry matte stone islands (strictly discarded -> untouched matte PBR stone, zero plastic uniform glaze!)
   *  2) Dark capillary Wet Margin collar (28-36% stone darkening, damp satin roughness 0.24-0.34, mortar wicking)
   *  3) Domain-warped multi-lobed mirror puddle cores (roughness 0.04-0.08, cool sky reflection capped <= 0.50,
   *     anisotropic warm golden streetlamp ribbons bent by live ripple normals, 12-18 crisp 1080p concentric
   *     elliptical ice-white raindrop ripple groups when puddleLevel > 0.25 & raining)
   * Strictly sleeps (0 puddles, 0 ripples, visible = false) whenever puddleLevel <= 0.01 on clear days!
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
      lampCount = 7,
      lampPositions = null,
      lampColor = 0xffbe52,
      seed = 1,
      opacity = 0.90,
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

    // Prepare up to 8 world-X warm golden streetlamp reflection anchors spanning the plaza
    const lampXs = [0, 0, 0, 0, 0, 0, 0, 0];
    let activeLampCount = 0;
    if (Array.isArray(lampPositions) && lampPositions.length > 0) {
      activeLampCount = Math.min(8, lampPositions.length);
      for (let i = 0; i < activeLampCount; i++) {
        lampXs[i] = Number(lampPositions[i]) || 0;
      }
    } else {
      activeLampCount = Math.max(1, Math.min(8, Math.round(Number(lampCount) || 7)));
      const span = resolvedWidth * 0.80;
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
        uPuddleLevel: { value: initWet },
        uRain: { value: 0 },
        uDusk: { value: 0 },
        uNight: { value: 0 },
        uLightning: { value: 0 },
        uOpacity: { value: Math.max(0, Math.min(1, Number(opacity) || 0.92)) },
        uBrickScale: { value: Math.max(0.35, Number(brickScale) || 1.35) },
        uSeed: { value: ((Math.abs(Number(seed) || 1) % 113) * 0.41) + 1.3 },
        uSkyZenith: { value: new THREE.Color(0x204284) },
        uSkyTint: { value: new THREE.Color(0x4c76b6) },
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
        uniform float uPuddleLevel;
        uniform float uRain;
        uniform float uDusk;
        uniform float uNight;
        uniform float uLightning;
        uniform float uOpacity;
        uniform float uBrickScale;
        uniform float uSeed;
        uniform vec3 uSkyZenith;
        uniform vec3 uSkyTint;
        uniform vec3 uLampColor;
        uniform float uLampCount;
        uniform float uLampXs[8];
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        vec2 hash22(vec2 p) {
          float n = sin(dot(p, vec2(127.1, 311.7))) * 43758.5453;
          return fract(vec2(n, n * 1.2154));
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

        float fbm3(vec2 p) {
          float v = 0.0;
          float a = 0.54;
          mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
          for (int i = 0; i < 3; i++) {
            v += a * vnoise(p);
            p = rot * p * 2.07 + vec2(13.7, 7.3);
            a *= 0.48;
          }
          return v;
        }

        // Stochastic 3x3 neighbor multi-ring concentric raindrop ripple packet:
        // World-space circles project naturally to crisp 3.5:1~4.5:1 perspective ellipses at 1080p!
        vec3 evalRipplePacket(vec2 wp, float scale, float speed, float time, float seedOff) {
          vec2 p = wp * scale;
          vec2 cell = floor(p);
          vec2 f = fract(p);
          vec2 grad = vec2(0.0);
          float crest = 0.0;

          for (int oy = -1; oy <= 1; oy++) {
            for (int ox = -1; ox <= 1; ox++) {
              vec2 nb = cell + vec2(float(ox), float(oy));
              vec2 rnd = hash22(nb + vec2(seedOff, seedOff * 0.63));
              float cyc = fract(time * speed + rnd.x * 6.13 + rnd.y * 4.27);
              if (cyc > 0.86) continue;
              float age = cyc / 0.86;
              vec2 ctr = vec2(float(ox), float(oy)) + vec2(0.18) + rnd * 0.64;
              vec2 diff = f - ctr;
              float dist = length(diff);
              float rOuter = 0.10 + age * 0.54;
              float env = smoothstep(0.0, 0.16, age) * pow(1.0 - age, 1.65);
              float radialSoft = smoothstep(0.02, 0.12, dist) * smoothstep(0.68, 0.34, dist);

              // Fine feathered leading ring + 2nd & 3rd trailing concentric water-film rings (soft inner/outer Gaussian skirts)
              float b1 = dist - rOuter;
              float r1 = exp(-b1 * b1 * 1280.0) * 0.78 + exp(-b1 * b1 * 240.0) * 0.22;
              float rad2 = rOuter - 0.115;
              float b2 = dist - rad2;
              float r2 = (rad2 > 0.03 ? (exp(-b2 * b2 * 1550.0) * 0.78 + exp(-b2 * b2 * 300.0) * 0.22) * 0.58 : 0.0);
              float rad3 = rOuter - 0.22;
              float b3 = dist - rad3;
              float r3 = (rad3 > 0.03 ? (exp(-b3 * b3 * 1820.0) * 0.78 + exp(-b3 * b3 * 360.0) * 0.22) * 0.30 : 0.0);

              float packet = (r1 + r2 + r3) * env * radialSoft;
              vec2 dir = diff / max(dist, 0.001);
              float slope = (sin(b1 * 34.0) * exp(-abs(b1) * 14.0) + (rad2 > 0.03 ? sin(b2 * 38.0) * exp(-abs(b2) * 16.0) * 0.55 : 0.0)) * env * radialSoft;
              grad += dir * slope;
              crest = max(crest, packet);
            }
          }
          return vec3(grad, crest);
        }

        void main() {
          float pLevel = clamp(uPuddleLevel, 0.0, 1.0);
          if (uWetness <= 0.01 || pLevel <= 0.01) discard;

          // Soft perimeter fade so overlay never shows hard rectangular seams on ground planes
          float edgeFade =
            smoothstep(0.0, 0.08, vUv.x) *
            smoothstep(0.0, 0.08, 1.0 - vUv.x) *
            smoothstep(0.0, 0.10, vUv.y) *
            smoothstep(0.0, 0.10, 1.0 - vUv.y);
          if (edgeFade <= 0.002) discard;

          vec2 wp = vWorldPos.xz;

          // Cobblestone / flagstone mortar joints for realistic capillary wicking along cracks
          vec2 brickUv = wp * uBrickScale;
          float row = floor(brickUv.y);
          brickUv.x += mod(row, 2.0) * 0.5;
          vec2 bCell = fract(brickUv);
          float groutDist = min(min(bCell.x, 1.0 - bCell.x), min(bCell.y, 1.0 - bCell.y));
          float grout = 1.0 - smoothstep(0.030, 0.092, groutDist);
          float brickVar = hash21(floor(brickUv) + vec2(row * 0.13, 1.7));

          // 1. Domain-warped multi-lobed organic FBM puddle basin field (zero circular blotches, crisp dry stone islands!)
          vec2 warp = vec2(
            fbm3(wp * 0.145 + vec2(uSeed * 1.13, -uSeed * 0.71)),
            fbm3(wp * 0.145 + vec2(-uSeed * 0.89 + 5.2, uSeed * 1.31 - 3.7))
          ) - vec2(0.5);
          vec2 q = wp + warp * 2.25;
          float nMacro = fbm3(q * 0.195 + vec2(uSeed, uSeed * 0.61));
          float nLobe = fbm3(q * 0.48 - vec2(uSeed * 1.37, 2.31));
          float nMicro = vnoise(wp * 1.48 + vec2(4.1, -7.3));
          float basin = nMacro * 0.60 + nLobe * 0.30 + nMicro * 0.10 + grout * 0.068;

          // 3-Tier physical contrast thresholds:
          //  - Tier 1 (Dry stone islands): strictly discarded -> untouched matte stone!
          //  - Tier 2 (Dark Capillary Wet Margin): wraps every organic lobe, 28%-36% darkening + satin damp sheen
          //  - Tier 3 (Multi-lobed Mirror Puddle Core): roughness 0.04-0.08 crisp reflections + elliptical ripples
          float coreThresh = mix(0.76, 0.505, smoothstep(0.05, 0.95, pLevel));
          float puddleCore = smoothstep(coreThresh, coreThresh + 0.062, basin);
          float capField = basin + grout * 0.036 + (nMicro - 0.5) * 0.028;
          float outerWet = smoothstep(coreThresh - 0.118, coreThresh - 0.008, capField);
          float wetMargin = clamp(outerWet * (1.0 - puddleCore * 0.90), 0.0, 1.0);

          // Dry stone islands stay 100% clean matte stone (zero uniform plastic glare!)
          if (outerWet < 0.005 && puddleCore < 0.005) discard;

          // 2. Dual-layer concentric elliptical raindrop ripples strictly inside mirror puddles (12-18 groups across screen)
          float rainGate = smoothstep(0.04, 0.28, uRain) * smoothstep(0.20, 0.32, pLevel);
          vec2 ripGrad = vec2(0.0);
          float ripCrest = 0.0;
          if (rainGate > 0.005 && puddleCore > 0.04) {
            vec3 ripA = evalRipplePacket(wp, 0.56, 0.58, uTime, uSeed + 1.1);
            vec3 ripB = evalRipplePacket(wp + vec2(2.3, -1.7), 0.86, 0.78, uTime * 1.08 + 2.4, uSeed + 7.9);
            ripGrad = (ripA.xy * 0.145 + ripB.xy * 0.095) * rainGate;
            ripCrest = clamp(max(ripA.z, ripB.z * 0.82) * rainGate, 0.0, 1.0);
          }

          // Subtle gentle wind micro-wave on pooled water
          float rw1 = sin(wp.x * 5.2 + wp.y * 2.8 + uTime * 2.2 + uSeed);
          float rw2 = cos(wp.x * 3.4 - wp.y * 7.2 - uTime * 2.8);
          vec2 microGrad = vec2(rw1 * 0.6 + rw2 * 0.4, rw2 * 0.65 - rw1 * 0.35) * (0.018 + uRain * 0.036);
          vec2 totalGrad = (ripGrad + microGrad) * puddleCore;

          vec3 N = normalize(vec3(totalGrad.x, 1.0, totalGrad.y));
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndotv = clamp(dot(N, V), 0.0, 1.0);
          float fresnelMirror = 0.08 + 0.92 * pow(1.0 - ndotv, 3.25);
          float fresnelSatin = 0.06 + 0.30 * pow(1.0 - ndotv, 2.2); // Wet Margin roughness ~0.28 satin sheen

          // 3. Deep cool indigo sky reflection inside mirror puddle (pale diffuse mist suppressed ~45%!)
          vec3 R = reflect(-V, N);
          float skyHor = smoothstep(0.0, 0.78, 1.0 - clamp(R.y, 0.0, 1.0));
          vec3 skyDome = mix(uSkyZenith, uSkyTint, skyHor);
          vec3 skyRefl = skyDome * (0.18 + 0.42 * fresnelMirror) * (1.0 + uLightning * 0.50);
          skyRefl = min(skyRefl, vec3(0.28 + uLightning * 0.14));

          // 4. Multi-lamp warm amber-gold anisotropic liquid reflections bent physically by raindrop ripple normals
          float warmActive = clamp(uDusk * 1.04 + uNight * 1.30 + uRain * 0.42 + uLightning * 0.22, 0.0, 1.54);
          float bandA = 0.5 + 0.5 * sin(wp.y * 8.4 - uTime * 2.8 + totalGrad.y * 28.0);
          float bandB = 0.5 + 0.5 * cos(wp.y * 15.6 + uTime * 3.5 - totalGrad.x * 30.0);
          float streakBreak = smoothstep(0.16, 0.92, bandA * 0.62 + bandB * 0.46);
          float glintPeak = pow(max(0.0, bandA * bandB), 2.6) * 1.12;

          float lampAccum = 0.0;
          for (int i = 0; i < 8; i++) {
            if (float(i) < uLampCount) {
              float dx = (wp.x - uLampXs[i]) - V.x * 1.38 + totalGrad.x * 4.4;
              float coreCol = exp(-dx * dx * 1.75);
              float haloCol = exp(-dx * dx * 0.34) * 0.38;
              lampAccum += (coreCol + haloCol);
            }
          }
          lampAccum = min(lampAccum, 1.72);
          float depthStreakFade = smoothstep(0.02, 0.16, vUv.y) * smoothstep(1.0, 0.05, vUv.y);
          float lampEnergy = lampAccum * (0.52 * streakBreak + 0.80 * glintPeak) * depthStreakFade * warmActive;
          vec3 warmSpecCol = mix(uLampColor, vec3(1.0, 0.89, 0.62), clamp(glintPeak * 0.55, 0.0, 0.70));
          vec3 lampRefl = min(warmSpecCol * lampEnergy * (0.24 + 0.88 * fresnelMirror), vec3(0.92));

          // 5. Translucent Gaussian-feathered water-film concentric elliptical raindrop ripple highlights inside mirror puddles
          float ripCoreFeather = smoothstep(0.10, 0.65, puddleCore);
          vec3 rippleHue = mix(vec3(0.58, 0.78, 0.98), mix(vec3(0.76, 0.88, 1.0), warmSpecCol, 0.46), clamp(lampAccum * warmActive * 0.48, 0.0, 0.62));
          vec3 rippleHighlight = rippleHue * ripCrest * ripCoreFeather * (0.42 + 0.28 * fresnelMirror);

          // 6. Compose 3-tier physical output:
          //    - Wet Margin: dark cool wet-stone absorption (alpha ~0.34 -> 28%-36% darkening!) + soft satin specular
          //    - Mirror Core: deep cool indigo mirror backing + warm amber-gold lamp reflections + soft water-film ripples
          vec3 marginDarkCol = mix(vec3(0.018, 0.030, 0.056), vec3(0.012, 0.022, 0.044), clamp(uNight, 0.0, 1.0));
          vec3 marginSatin = (skyDome * 0.08 + warmSpecCol * lampAccum * warmActive * 0.12) * fresnelSatin * (1.0 - grout * 0.55);
          vec3 marginCol = marginDarkCol + marginSatin;
          float marginAlpha = wetMargin * (0.31 + 0.07 * grout + 0.04 * brickVar);

          vec3 waterDepthCol = mix(vec3(0.012, 0.028, 0.068), vec3(0.008, 0.018, 0.048), clamp(uNight, 0.0, 1.0));
          vec3 mirrorCol = mix(waterDepthCol, skyRefl, clamp(0.20 + 0.56 * fresnelMirror, 0.0, 0.78)) + lampRefl + rippleHighlight;
          mirrorCol = min(mirrorCol, vec3(1.18));
          float coreAlpha = puddleCore * clamp(0.62 + 0.20 * fresnelMirror + ripCrest * 0.06, 0.0, 0.82);

          float wetGate = smoothstep(0.01, 0.12, pLevel) * smoothstep(0.01, 0.10, uWetness);
          float combinedAlpha = clamp(max(marginAlpha, coreAlpha) * edgeFade * uOpacity * wetGate, 0.0, 0.86);
          if (combinedAlpha < 0.003) discard;

          float coreMix = smoothstep(0.04, 0.72, puddleCore);
          vec3 finalCol = mix(marginCol, mirrorCol, coreMix);
          gl_FragColor = vec4(finalCol, combinedAlpha);
        }
      `,
    }));

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, y, 0);
    mesh.renderOrder = 1;
    mesh.visible = initWet > 0.01;
    g.position.set(resolvedX, 0, resolvedZ);
    g.add(mesh);

    let manualWetOverride = null;
    let currentWet = initWet;
    let currentPuddle = initWet;
    let lastElapsed = 0;
    let hasUpdated = false;
    const skyZenDay = new THREE.Color(0x204284);
    const skyZenDusk = new THREE.Color(0x1d2b5c);
    const skyZenNight = new THREE.Color(0x0c1a3e);
    const skyDayCol = new THREE.Color(0x4c76b6);
    const skyDuskCol = new THREE.Color(0x5b5888);
    const skyNightCol = new THREE.Color(0x1e3a72);
    const lampDuskCol = new THREE.Color(lampColor);
    const lampNightCol = new THREE.Color(0xffd078);
    const tmpZen = new THREE.Color();
    const tmpSky = new THREE.Color();
    const tmpLamp = new THREE.Color();

    function setWetness(val) {
      if (val === null || val === undefined) {
        manualWetOverride = null;
      } else {
        manualWetOverride = Math.max(0, Math.min(1, Number(val) || 0));
        currentWet = manualWetOverride;
        currentPuddle = manualWetOverride;
        mat.uniforms.uWetness.value = currentWet;
        mat.uniforms.uPuddleLevel.value = currentPuddle;
        mesh.visible = currentWet > 0.01 && currentPuddle > 0.01;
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
        : (weatherKey === 'storm' ? 1.0 : (weatherKey === 'puddle' ? 0.38 : (weatherKey === 'rain' || weatherKey === 'rain_leaves' || weatherKey === 'drizzle' ? 0.65 : 0)));
      const rain = Math.max(0, Math.min(1.2, rawRain));
      const hasExplicitPuddle = typeof e.puddleLevel === 'number';
      const explicitPuddle = hasExplicitPuddle ? Math.max(0, Math.min(1, e.puddleLevel)) : null;
      const isWaterfront = !!(waterfront || e.isWaterfront || e.waterfront);

      let targetWet = manualWetOverride;
      let targetPuddle = manualWetOverride;

      if (targetWet === null) {
        let computedPuddle = Math.max(0, Number(baseWetness) || 0);
        if (alwaysWet) computedPuddle = Math.max(computedPuddle, 0.82);

        if (explicitPuddle !== null) {
          computedPuddle = Math.max(computedPuddle, explicitPuddle);
        } else if (weatherKey === 'clear' && rain <= 0.01) {
          // Clear dry weather: strictly 0 puddles when not alwaysWet
        } else {
          if (weatherKey === 'storm') computedPuddle = Math.max(computedPuddle, 0.92);
          else if (weatherKey === 'puddle') computedPuddle = Math.max(computedPuddle, 0.84);
          else if (weatherKey === 'rain' || weatherKey === 'drizzle' || weatherKey === 'rain_leaves') {
            computedPuddle = Math.max(computedPuddle, Math.min(0.92, Math.max(0.58, rain * 0.92)));
          } else if (rain > 0.02) {
            computedPuddle = Math.max(computedPuddle, Math.min(0.92, 0.38 + rain * 0.62));
          } else if (isWaterfront) {
            const wfDew = w.dusk * 0.34 + w.night * 0.44;
            computedPuddle = Math.max(computedPuddle, wfDew);
          }
        }

        // Strict clear-weather iron law: when puddleLevel <= 0.01 and not raining/alwaysWet, keep 0 puddles & 0 ripples!
        if (computedPuddle <= 0.01 && rain <= 0.01 && !alwaysWet && (Number(baseWetness) || 0) <= 0.01) {
          targetPuddle = 0;
          targetWet = 0;
        } else {
          targetPuddle = Math.max(0, Math.min(1, computedPuddle));
          targetWet = Math.max(targetPuddle, rain > 0.02 ? Math.min(1, 0.40 + rain * 0.62) : 0);
        }
      }

      const blend = hasUpdated ? Math.min(1.0, dt * 4.5) : 1.0;
      currentWet += (targetWet - currentWet) * blend;
      currentPuddle += (targetPuddle - currentPuddle) * blend;
      if (targetPuddle <= 0.01 && currentPuddle < 0.015) {
        currentPuddle = 0;
        currentWet = 0;
      }
      hasUpdated = true;

      mat.uniforms.uTime.value = safeElapsed;
      mat.uniforms.uWetness.value = currentWet;
      mat.uniforms.uPuddleLevel.value = currentPuddle;
      mat.uniforms.uRain.value = currentPuddle <= 0.01 ? 0 : rain;
      mat.uniforms.uDusk.value = w.dusk;
      mat.uniforms.uNight.value = w.night;
      mat.uniforms.uLightning.value = w.flash;

      tmpZen.copy(skyZenDay).lerp(skyZenDusk, w.dusk).lerp(skyZenNight, w.night);
      mat.uniforms.uSkyZenith.value.copy(tmpZen);
      tmpSky.copy(skyDayCol).lerp(skyDuskCol, w.dusk).lerp(skyNightCol, w.night);
      mat.uniforms.uSkyTint.value.copy(tmpSky);
      tmpLamp.copy(lampDuskCol).lerp(lampNightCol, w.night * 0.65);
      mat.uniforms.uLampColor.value.copy(tmpLamp);

      mesh.visible = currentPuddle > 0.01 && currentWet > 0.01;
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
    } else if (kind === 'grass' || kind === 'tufts' || kind === 'wildflowers' || kind === 'ferns' || kind === 'reeds') {
      const swMode = resolveIsSoftware();
      const isTall = kind === 'reeds' || kind === 'ferns';
      geo = scope.geo(build3DGrassBladeBundleGeo({
        bladeCount: swMode ? 6 : 9,
        radius: isTall ? 0.18 : 0.16,
        minH: isTall ? 0.34 : 0.22,
        maxH: isTall ? 0.62 : 0.44,
        baseWidth: isTall ? 0.046 : 0.038,
        archMin: isTall ? 0.28 : 0.22,
        archMax: isTall ? 0.62 : 0.52,
        grassColor: color ?? 0x3f7d3a,
        seed,
      }));
      mat = scope.mat(new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.78,
        metalness: 0.0,
      }));
      injectGrazingFadeFoliageShader(mat, {
        grazingFade: false,
        doubleSideSphericalNormal: true,
        sssColor: 0xe6fab8,
        sssStrength: 0.26,
        cacheTag: 'scatter_grass',
      });
      baseY = 0.0;
    } else if (kind === 'moss') {
      geo = scope.geo(buildOrganicFoliageCoreGeo([
        { cx: 0, cy: 0.02, cz: 0, rx: 0.26, ry: 0.075, rz: 0.22, seed },
      ], { detail: 1, noiseAmp: 0.18, flattenBottom: true, uvScale: 1.4 }));
      applySphericalFoliageNormals(geo, { x: 0, y: 0.01, z: 0 }, {
        upBias: 0.12,
        innerAO: 0.76,
        outerAO: 1.04,
      });
      mat = scope.mat(new THREE.MeshStandardMaterial({
        color: color ?? 0x3b6e3e,
        vertexColors: true,
        roughness: 0.92,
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
      injectGrazingFadeFoliageShader(mat, {
        grazingFade: true,
        edgeMin: 0.06,
        edgeMax: 0.20,
        doubleSideSphericalNormal: false,
        sssColor: 0xffeef2,
        sssStrength: 0.20,
        cacheTag: 'scatter_petal',
      });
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
      injectGrazingFadeFoliageShader(mat, {
        grazingFade: true,
        edgeMin: 0.06,
        edgeMax: 0.20,
        doubleSideSphericalNormal: false,
        sssColor: 0xffdf9a,
        sssStrength: 0.18,
        cacheTag: 'scatter_leaf',
      });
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

  /**
   * 13. Cathedral Blue-Violet / Sapphire / Amber Stained-Glass Floor & Pillar Caustics Projector
   * Zero extra lights, zero Z-fighting (`polygonOffset`), crisp Gothic lancet & optional rose-window
   * lead-came tracery lattice, soft distance falloff, and gentle micro-dust breathing drift (`update(t, env)`).
   * 100% compatible with both SwiftShader and GPU hardware WebGL.
   */
  function createStainedGlassCaustics(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      palette = 'cathedral_violet', // 'cathedral_violet' | 'family_chapel' | 'manor_minimal' | 'warm_amber'
      width = 8.0,
      length = 6.5,
      skewX = 0.28,
      skewZ = 0.0,
      opacity = 0.62,
      windowCount = 3,
      hasRoseCenter = false,
      elevation = 0.014,
      pillarZones = null,
      scale = 1.0,
    } = opts;

    const CAUSTIC_PALETTES = {
      cathedral_violet: [0x3c8eff, 0x6ce8ff, 0xaa6cff, 0xffe08a],
      family_chapel: [0x2c78f8, 0x7eeeff, 0x8ea4ff, 0xffedb8],
      manor_minimal: [0xdcf0ff, 0xa2d6ff, 0xc8d8ff, 0xfff0c8],
      warm_amber: [0xffbe56, 0xffe88e, 0xff8c78, 0x7898ff],
    };

    const resolvePalColors = (palName) => {
      const k = String(palName || 'cathedral_violet').trim().toLowerCase();
      return CAUSTIC_PALETTES[k] || CAUSTIC_PALETTES.cathedral_violet;
    };

    const palHex = resolvePalColors(palette);
    const safeW = Math.max(0.6, Number(width) || 8.0);
    const safeL = Math.max(0.6, Number(length) || 6.5);
    const safeWinCount = Math.max(1, Math.min(10, Math.round(Number(windowCount) || 3)));
    const baseOpacity = Math.max(0, Math.min(1.2, Number(opacity) || 0.62));

    const mat = scope.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: {
        uColA: { value: new THREE.Color(palHex[0]) },
        uColB: { value: new THREE.Color(palHex[1]) },
        uColC: { value: new THREE.Color(palHex[2]) },
        uColD: { value: new THREE.Color(palHex[3]) },
        uOpacity: { value: baseOpacity },
        uTime: { value: 0 },
        uSkew: { value: new THREE.Vector2(Number(skewX) || 0, Number(skewZ) || 0) },
        uWinCount: { value: safeWinCount },
        uHasRose: { value: hasRoseCenter ? 1.0 : 0.0 },
        uWarmShift: { value: 0.0 },
        uNightDim: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColA;
        uniform vec3 uColB;
        uniform vec3 uColC;
        uniform vec3 uColD;
        uniform float uOpacity;
        uniform float uTime;
        uniform vec2 uSkew;
        uniform float uWinCount;
        uniform float uHasRose;
        uniform float uWarmShift;
        uniform float uNightDim;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          if (uOpacity <= 0.002) discard;

          // Apply diagonal sun-beam projection skew across the floor plane
          vec2 uv = vUv;
          float dist = uv.y; // 0 = near window sill, 1 = far edge across aisle
          vec2 p = vec2(uv.x - (dist - 0.5) * uSkew.x, uv.y - (uv.x - 0.5) * uSkew.y);

          // Soft outer perimeter feather so decal edges never show hard quads
          float edgeX = smoothstep(0.0, 0.08, p.x) * smoothstep(0.0, 0.08, 1.0 - p.x);
          float edgeY = smoothstep(0.0, 0.09, p.y) * smoothstep(0.0, 0.24, 1.0 - p.y);
          float outerFade = edgeX * edgeY;
          if (outerFade <= 0.002) discard;

          // Repeat across Gothic lancet window bays with stone pier shadow gaps between bays
          float bayPos = p.x * uWinCount;
          float bayIdx = floor(bayPos);
          float bx = fract(bayPos); // 0..1 inside one window bay
          float by = clamp(p.y, 0.0, 1.0);
          float halfBx = abs(bx - 0.5) * 2.0; // 0 center .. 1 pier edge

          // Pointed two-centered Gothic lancet crown silhouette
          float archT = smoothstep(0.56, 0.96, by);
          float lancetHalfW = mix(0.76, 0.04, pow(archT, 1.35));
          float blur = mix(0.045, 0.11, by);
          float lancetMask = (1.0 - smoothstep(lancetHalfW - blur, lancetHalfW + blur, halfBx))
            * smoothstep(0.02, 0.11, by)
            * (1.0 - smoothstep(0.92, 0.99, by));

          // Crisp Gothic stone central mullion + horizontal saddle-bars + diagonal diamond lead cames
          float mullion = smoothstep(0.022, 0.062, abs(bx - 0.5));
          float saddleBar = smoothstep(0.020, 0.065, abs(fract(by * 4.5) - 0.5));
          vec2 dGrid = vec2((bx - 0.5) * 6.0 + by * 9.0, (bx - 0.5) * 6.0 - by * 9.0);
          vec2 dCell = floor(dGrid);
          vec2 dFrac = abs(fract(dGrid) - 0.5);
          float leadLine = smoothstep(0.045, 0.115, 0.5 - max(dFrac.x, dFrac.y));
          float leadMask = mix(0.14, 1.0, mullion * saddleBar * mix(0.28, 1.0, leadLine));

          // Multi-hue jewel pane mosaic per leaded diamond cell
          float cellRand = hash21(dCell + vec2(bayIdx * 7.3, 1.7));
          vec3 glassCol = mix(uColA, uColB, smoothstep(0.15, 0.55, cellRand));
          glassCol = mix(glassCol, uColC, smoothstep(0.45, 0.82, fract(cellRand * 2.3 + by * 0.4)));
          float goldSpot = smoothstep(0.76, 0.94, hash21(dCell * 1.31 + vec2(3.1, bayIdx * 5.7)));
          glassCol = mix(glassCol, uColD, goldSpot * 0.85);
          // Bright luminous jewel pane heart inside each leaded diamond
          float paneCore = 0.72 + 0.42 * smoothstep(0.48, 0.05, length(dFrac));
          glassCol *= paneCore;

          float mask = lancetMask * leadMask;

          // Optional central Cathedral Rose Window 12-petal radial projection
          if (uHasRose > 0.5) {
            vec2 rp = (p - vec2(0.5, 0.48)) * vec2(1.55, 1.35);
            float rr = length(rp);
            float rAng = atan(rp.y, rp.x);
            float roseDisc = 1.0 - smoothstep(0.36, 0.46, rr);
            float spokeLead = smoothstep(0.03, 0.11, abs(fract((rAng / 6.2831853 + 0.5) * 12.0) - 0.5));
            float ringLead = smoothstep(0.025, 0.065, abs(rr - 0.14)) * smoothstep(0.025, 0.065, abs(rr - 0.28));
            float roseLead = mix(0.18, 1.0, spokeLead * ringLead);
            float petalBand = 0.5 + 0.5 * sin(rAng * 6.0 + rr * 14.0);
            vec3 roseCol = mix(mix(uColA, uColC, petalBand), uColD, smoothstep(0.16, 0.03, rr));
            roseCol = mix(roseCol, uColB, smoothstep(0.18, 0.34, rr) * (1.0 - petalBand) * 0.65);
            float roseWeight = roseDisc * roseLead;
            glassCol = mix(glassCol, roseCol * 1.18, clamp(roseWeight * 1.15, 0.0, 1.0));
            mask = max(mask, roseWeight * 1.08);
          }

          // Subtle drifting cathedral dust-mote shimmer & gentle dappled light breathing
          float shimmer = 0.90
            + 0.06 * sin(uTime * 0.85 + p.x * 11.0 + p.y * 6.0)
            + 0.04 * cos(uTime * 1.35 - p.x * 17.0 + p.y * 13.0);
          float distFalloff = mix(1.12, 0.46, pow(clamp(dist, 0.0, 1.0), 0.85));

          // Time-of-day atmospheric tint modulation (dusk amber warmth / night silver-violet softness)
          vec3 finalCol = mix(glassCol, mix(glassCol, vec3(1.0, 0.72, 0.44), 0.34), uWarmShift);
          finalCol = mix(finalCol, finalCol * vec3(0.76, 0.86, 1.12), uNightDim);

          float intensity = mask * outerFade * distFalloff * shimmer * uOpacity * mix(1.0, 0.56, uNightDim);
          if (intensity <= 0.002) discard;
          gl_FragColor = vec4(finalCol * intensity, clamp(intensity, 0.0, 0.95));
        }
      `,
    }));

    const g = new THREE.Group();
    const floorGeo = scope.geo(new THREE.PlaneGeometry(safeW, safeL, 1, 1));
    floorGeo.rotateX(-Math.PI * 0.5);
    const mesh = new THREE.Mesh(floorGeo, mat);
    mesh.position.y = Number(elevation) || 0.014;
    mesh.renderOrder = 3;
    g.add(mesh);

    // Optional matched caustic spill wraps on nearby pillar bases/shafts (zero extra shaders!)
    if (Array.isArray(pillarZones) && pillarZones.length > 0) {
      for (let i = 0; i < pillarZones.length; i++) {
        const pz = pillarZones[i];
        if (!pz) continue;
        const pRad = Math.max(0.2, (Number(pz.radius) || 0.56) + 0.024);
        const pH = Math.max(0.5, Number(pz.height) || 2.8);
        const arcLen = Number(pz.arcLength) || Math.PI * 0.85;
        const arcStart = Number(pz.arcStart) || -arcLen * 0.5;
        const wrapGeo = scope.geo(new THREE.CylinderGeometry(pRad, pRad * 1.03, pH, 16, 1, true, arcStart, arcLen));
        const wrapMesh = new THREE.Mesh(wrapGeo, mat);
        wrapMesh.position.set(Number(pz.x) || 0, (Number(pz.y) || 0) + pH * 0.5, Number(pz.z) || 0);
        if (Number.isFinite(pz.rotY)) wrapMesh.rotation.y = pz.rotY;
        wrapMesh.renderOrder = 3;
        g.add(wrapMesh);
      }
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    let currentBaseOpacity = baseOpacity;
    function setOpacity(v) {
      currentBaseOpacity = Math.max(0, Math.min(1.5, Number(v) || 0));
      mat.uniforms.uOpacity.value = currentBaseOpacity;
    }
    function setPalette(palName) {
      const next = resolvePalColors(palName);
      mat.uniforms.uColA.value.setHex(next[0]);
      mat.uniforms.uColB.value.setHex(next[1]);
      mat.uniforms.uColC.value.setHex(next[2]);
      mat.uniforms.uColD.value.setHex(next[3]);
    }
    function update(t = 0, env = null) {
      mat.uniforms.uTime.value = typeof t === 'number' && Number.isFinite(t) ? t : 0;
      if (env && typeof env === 'object') {
        const w = resolveTimeWeights(env);
        mat.uniforms.uWarmShift.value = w.dusk;
        mat.uniforms.uNightDim.value = w.night;
        const boost = 0.88 + w.sun * 0.22 + w.dusk * 0.16 + w.flash * 0.35;
        mat.uniforms.uOpacity.value = Math.min(1.25, currentBaseOpacity * boost);
      }
    }

    return attachHelperApi(g, {
      mesh,
      material: mat,
      setOpacity,
      setPalette,
      update,
    }, () => scope.dispose());
  }

  /**
   * 14. GPT Heraldic Relief Door Plaque & Hanging Shop Signboard Builder
   * Mounts any whitelisted GPT plaque/crest/sign texture (`worldTex.heraldryTexture(textureKey)`)
   * inside a beveled architectural frame with baked seam AO, optional wrought-iron hanging scroll
   * bracket, and an independent razor-sharp Chinese typography overlay that stays crisp across
   * asynchronous WebP upgrades!
   */
  function createHeraldicPlaqueMesh(arg1, arg2) {
    // Global directive: zero plaques / zero text anywhere in 3D world (banners/flags remain enabled).
    const { scope } = resolveScopeAndOpts(arg1, arg2);
    const g = new THREE.Group();
    g.name = 'heraldic_emblem_disabled';
    g.visible = false;
    return attachHelperApi(g, {
      frameMesh: null,
      plateMesh: null,
      textMesh: null,
      artTex: null,
      update: () => {},
    }, () => scope.dispose());
  }

  /**
   * 15. GPT Embroidered Velvet Heraldic Banner Builder
   * Maps any whitelisted GPT banner/crest texture (`worldTex.heraldryTexture(textureKey)`) onto
   * gravity-draped pleated velvet with baked vertex fold/rod AO, slender forged champagne-gold
   * crossbar rod + finials, golden tassel fringe hem, and gentle living breeze sway!
   */
  function createHeraldicBannerMesh(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      textureKey = 'banner_vesteria_hallway',
      width = 1.25,
      height = 3.2,
      hemStyle = 'pointed', // 'pointed' | 'swallowtail' | 'straight'
      pleats = 3,
      foldDepth = 0.065,
      withRod = true,
      withFringe = true,
      withBrackets = true,
      goldColor = 0xd8b460,
      tint = 0xffffff,
      anchor = 'top', // 'top' | 'center'
      scale = 1.0,
    } = opts;

    const g = new THREE.Group();
    const safeW = Math.max(0.35, Number(width) || 1.25);
    const safeH = Math.max(0.6, Number(height) || 3.2);
    const inner = new THREE.Group();
    if (anchor === 'top') inner.position.y = -safeH * 0.5;
    g.add(inner);

    const segsX = 20;
    const segsY = 22;
    const clothGeo = scope.geo(new THREE.PlaneGeometry(safeW, safeH, segsX, segsY));
    const pos = clothGeo.attributes.position;
    const restPos = new Float32Array(pos.array.length);

    const hemLow = String(hemStyle || 'pointed').toLowerCase();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      let y = pos.getY(i);
      const u = (x / safeW) + 0.5; // 0..1 left to right
      const downT = 0.5 - (y / safeH); // 0 at top rod, 1 at bottom hem
      const centerDist = Math.abs(u - 0.5) * 2.0; // 0 at center, 1 at side edges

      // Natural gravity velvet drape folds (taut at top crossbar, gracefully deeper near lower hem)
      const pleatWave = Math.sin(u * pleats * Math.PI * 2) * foldDepth * (0.20 + 0.80 * downT)
        + Math.sin(u * pleats * Math.PI * 4 + 0.55) * (foldDepth * 0.22 * downT);
      const z = pleatWave + Math.sin(downT * Math.PI) * 0.028;

      if (hemLow === 'pointed' && downT > 0.78) {
        const hf = (downT - 0.78) / 0.22;
        y += centerDist * safeH * 0.14 * hf;
      } else if (hemLow === 'swallowtail' && downT > 0.78) {
        const hf = (downT - 0.78) / 0.22;
        y += (1.0 - centerDist) * safeH * 0.13 * hf;
      }

      pos.setXYZ(i, x, y, z);
      restPos[i * 3] = x;
      restPos[i * 3 + 1] = y;
      restPos[i * 3 + 2] = z;
    }
    pos.needsUpdate = true;
    clothGeo.computeVertexNormals();

    // Bake soft cool-indigo vertex AO under top crossbar rod + inside concave velvet pleat troughs
    applyVerticalCavityAO(clothGeo, {
      shadowColor: 0x263458,
      minY: -safeH * 0.5,
      maxY: safeH * 0.5,
      bottomBand: 0.10,
      bottomStrength: 0.12,
      topBand: 0.15,
      topStrength: 0.24,
      downwardStrength: 0.08,
      pleatDepth: Math.max(0.02, foldDepth),
      maxDarken: 0.34,
    });

    const artTex = enforceClampUnitTex(
      worldTex && typeof worldTex.heraldryTexture === 'function'
        ? worldTex.heraldryTexture(textureKey)
        : (worldTex && typeof worldTex.artTexture === 'function' ? worldTex.artTexture(textureKey) : null)
    );
    const clothMat = scope.mat(new THREE.MeshStandardMaterial({
      color: tint,
      map: artTex,
      normalMap: enforceClampUnitTex(artTex?.userData?.normalMap || worldTex?.normals?.tapestry || null),
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: enforceClampUnitTex(artTex?.userData?.roughnessMap || getRoughTex('tapestry') || null),
      roughness: 0.82,
      metalness: 0.08,
      vertexColors: true,
      side: THREE.DoubleSide,
    }));
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.castShadow = true;
    clothMesh.receiveShadow = true;
    inner.add(clothMesh);

    const metalPbr = resolveIronPbr();
    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: goldColor,
      normalMap: metalPbr.normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: metalPbr.roughnessMap,
      roughness: 0.42,
      metalness: 0.90,
      envMapIntensity: 1.35,
    }));

    // Top slender forged champagne-gold crossbar rod, spear finials, rings & brackets (1 merged draw call!)
    if (withRod) {
      const rodGeos = [];
      const rodLen = safeW + 0.32;
      const rodY = safeH * 0.5 + 0.032;
      const rod = new THREE.CylinderGeometry(0.026, 0.026, rodLen, 12);
      rod.rotateZ(Math.PI * 0.5);
      rod.translate(0, rodY, 0);
      rodGeos.push(rod);

      const finialPts = [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.048, 0.028),
        new THREE.Vector2(0.028, 0.068),
        new THREE.Vector2(0.042, 0.098),
        new THREE.Vector2(0.012, 0.165),
        new THREE.Vector2(0.002, 0.185),
      ];
      for (const side of [-1, 1]) {
        const fin = new THREE.LatheGeometry(finialPts, 10);
        fin.rotateZ(-side * Math.PI * 0.5);
        fin.translate(side * (rodLen * 0.5), rodY, 0);
        rodGeos.push(fin);
      }

      // Delicate hanging rings gripping top cloth hem
      const ringCount = Math.max(4, Math.min(10, Math.round(safeW * 4.5)));
      for (let i = 0; i < ringCount; i++) {
        const u = (i + 0.5) / ringCount;
        const rx = (u - 0.5) * safeW * 0.92;
        const ring = new THREE.TorusGeometry(0.034, 0.007, 6, 12);
        ring.rotateY(Math.PI * 0.5);
        ring.translate(rx, rodY - 0.008, 0);
        rodGeos.push(ring);
      }

      if (withBrackets) {
        for (const side of [-1, 1]) {
          const bx = side * (safeW * 0.44);
          const arm = new THREE.CylinderGeometry(0.012, 0.014, 0.14, 8);
          arm.rotateX(Math.PI * 0.5);
          arm.translate(bx, rodY, -0.07);
          rodGeos.push(arm);
        }
      }

      g.add(inner); // ensure inner attached
      inner.add(new THREE.Mesh(scope.geo(mergeIndexedGeometries(rodGeos)), goldMat));
    }

    // Golden tassel fringe hem merged into 1 draw call matching pointed / swallowtail / straight hem
    let fringeMesh = null;
    if (withFringe) {
      const fringeGeos = [];
      const tassels = Math.max(12, Math.round(safeW * 16));
      for (let i = 0; i < tassels; i++) {
        const u = i / Math.max(1, tassels - 1);
        const centerDist = Math.abs(u - 0.5) * 2.0;
        const tx = (u - 0.5) * safeW * 0.97;
        let ty = -safeH * 0.5 - 0.068;
        if (hemLow === 'pointed') {
          ty += centerDist * safeH * 0.14;
        } else if (hemLow === 'swallowtail') {
          ty += (1.0 - centerDist) * safeH * 0.13;
        }
        const tz = Math.sin(u * pleats * Math.PI * 2) * foldDepth;
        const tGeo = new THREE.CylinderGeometry(0.006, 0.011, 0.135, 6);
        tGeo.translate(tx, ty, tz);
        fringeGeos.push(tGeo);
      }
      if (hemLow === 'pointed') {
        // Grand braided gold center tip tassel knot at V-point
        const knot = new THREE.OctahedronGeometry(0.032, 0);
        knot.scale(0.85, 1.45, 0.85);
        knot.translate(0, -safeH * 0.5 - 0.15, 0);
        fringeGeos.push(knot);
      }
      fringeMesh = new THREE.Mesh(scope.geo(mergeIndexedGeometries(fringeGeos)), goldMat);
      inner.add(fringeMesh);
    }

    if (scale !== 1.0) g.scale.setScalar(scale);

    function sway(elapsed = 0, strength = 1.0) {
      const amp = 0.036 * strength;
      for (let i = 0; i < pos.count; i++) {
        const rx = restPos[i * 3];
        const ry = restPos[i * 3 + 1];
        const rz = restPos[i * 3 + 2];
        const downT = Math.max(0, Math.min(1, 0.5 - (ry / safeH)));
        const weight = downT * downT;
        const wave = Math.sin(elapsed * 1.65 + rx * 2.1 - downT * 2.9) * amp * weight;
        pos.setZ(i, rz + wave);
        pos.setX(i, rx + Math.cos(elapsed * 1.20 + downT * 2.2) * amp * 0.22 * weight);
      }
      pos.needsUpdate = true;
      if (fringeMesh) {
        fringeMesh.position.z = Math.sin(elapsed * 1.65 - 2.9) * amp * 0.85;
      }
    }

    function update(elapsed = 0, env = null) {
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.28;
      sway(elapsed, 0.42 + wind * 1.35);
    }

    return attachHelperApi(g, {
      clothMesh,
      clothMat,
      artTex,
      sway,
      update,
    }, () => scope.dispose());
  }

  // =========================================================================
  // 16. AAA Medieval Fantasy Market Stall Suite (Plans A / B / C Modular Mix)
  //     Zero candy-stripe awnings, zero MeshPhysicalMaterial.transmission,
  //     native `worldTex.heraldryTexture(signTextureKey / bannerTextureKey)` mounting,
  //     strict y=0 grounding, merged draw-call geometry & reversible scope.dispose().
  // =========================================================================

  function stallCanvasRoundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function getStallShingleTex() {
    return getSharedCanvasTex('stall_fishscale_shingle_v1', 512, 512, (ctx, w, h) => {
      const rnd = makeHelperRng(70719);
      ctx.fillStyle = '#a8aeb8';
      ctx.fillRect(0, 0, w, h);
      const rows = 10;
      const cols = 8;
      const rh = h / rows;
      const cw = w / cols;
      for (let r = 0; r <= rows; r++) {
        const ox = (r % 2) * (cw * 0.5);
        for (let col = -1; col <= cols; col++) {
          const cx = col * cw + ox + cw * 0.5;
          const cy = r * rh;
          const v = 165 + Math.round(rnd() * 58);
          const warm = rnd() > 0.72 ? 12 : 0;
          const grad = ctx.createLinearGradient(cx, cy - rh * 0.4, cx, cy + rh * 0.9);
          grad.addColorStop(0, `rgb(${v - 28 + warm},${v - 26},${v - 20})`);
          grad.addColorStop(0.75, `rgb(${v + warm},${v + 2},${v + 8})`);
          grad.addColorStop(1, `rgb(${Math.min(255, v + 22 + warm)},${Math.min(255, v + 20)},${Math.min(255, v + 22)})`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(cx - cw * 0.5, cy - rh * 0.35);
          ctx.lineTo(cx + cw * 0.5, cy - rh * 0.35);
          ctx.lineTo(cx + cw * 0.5, cy + rh * 0.38);
          ctx.quadraticCurveTo(cx, cy + rh * 0.95, cx - cw * 0.5, cy + rh * 0.38);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(28, 32, 42, 0.72)';
          ctx.lineWidth = 2.4;
          ctx.stroke();
          if (rnd() > 0.80) {
            ctx.fillStyle = 'rgba(110, 140, 88, 0.22)';
            ctx.beginPath();
            ctx.arc(cx + (rnd() - 0.5) * 20, cy + rh * 0.25, 7 + rnd() * 7, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }, { srgb: true, repeat: true });
  }

  function getStallWickerTex() {
    return getSharedCanvasTex('stall_wicker_weave_v1', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#8b6238';
      ctx.fillRect(0, 0, w, h);
      const step = 16;
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const horiz = ((x / step + y / step) % 2) === 0;
          const g = horiz
            ? ctx.createLinearGradient(x, y, x + step, y)
            : ctx.createLinearGradient(x, y, x, y + step);
          g.addColorStop(0, '#6a4622');
          g.addColorStop(0.5, '#c7975c');
          g.addColorStop(1, '#6a4622');
          ctx.fillStyle = g;
          ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
        }
      }
    }, { srgb: true, repeat: true });
  }

  function getStallDamaskVelvetTex(canopyColorHex, trimColorHex) {
    const cMain = new THREE.Color(canopyColorHex);
    const cTrim = new THREE.Color(trimColorHex);
    const key = `stall_royal_velvet_${cMain.getHexString()}_${cTrim.getHexString()}`;
    return getSharedCanvasTex(key, 1024, 512, (ctx, w, h) => {
      const dark = cMain.clone().multiplyScalar(0.68);
      const light = cMain.clone().lerp(new THREE.Color(0xffffff), 0.14);
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#' + dark.getHexString());
      bg.addColorStop(0.45, '#' + light.getHexString());
      bg.addColorStop(0.76, '#' + cMain.getHexString());
      bg.addColorStop(1, '#' + dark.getHexString());
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const trimCss = '#' + cTrim.getHexString();
      const trimDarkCss = '#' + cTrim.clone().multiplyScalar(0.78).getHexString();
      // Damask star-floral brocade pattern (zero stripes!)
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 8; col++) {
          const cx = (col + (row % 2) * 0.5) * 128;
          const cy = 54 + row * 94;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.strokeStyle = 'rgba(215, 232, 255, 0.15)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.quadraticCurveTo(22, -6, 0, 24);
          ctx.quadraticCurveTo(-22, -6, 0, -24);
          ctx.stroke();

          ctx.fillStyle = 'rgba(232, 206, 138, 0.22)';
          for (let k = 0; k < 4; k++) {
            ctx.rotate(Math.PI * 0.5);
            ctx.beginPath();
            ctx.ellipse(0, -10, 3.2, 8.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Ivory & champagne-gold scalloped valance border along lower hem
      ctx.fillStyle = '#f2ede2';
      ctx.fillRect(0, 0, w, 24);
      ctx.fillStyle = trimCss;
      ctx.fillRect(0, 24, w, 9);

      ctx.fillStyle = trimCss;
      ctx.fillRect(0, h - 98, w, 10);
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(0, h - 88, w, 54);
      ctx.fillStyle = trimCss;
      ctx.fillRect(0, h - 34, w, 12);
      ctx.fillStyle = '#' + dark.getHexString();
      ctx.fillRect(0, h - 22, w, 22);

      ctx.strokeStyle = trimDarkCss;
      ctx.lineWidth = 2.6;
      for (let x = 16; x < w; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, h - 78);
        ctx.lineTo(x + 14, h - 61);
        ctx.lineTo(x, h - 44);
        ctx.lineTo(x - 14, h - 61);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = '#' + cMain.getHexString();
        ctx.beginPath();
        ctx.arc(x, h - 61, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let y = 0; y < h; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.03)';
        ctx.fillRect(0, y, w, 1.5);
      }
    }, { srgb: true, repeat: false });
  }

  function getStallLinenTarpTex(tarpColorHex, accentColorHex) {
    const cTarp = new THREE.Color(tarpColorHex);
    const cAcc = new THREE.Color(accentColorHex);
    const key = `stall_raw_linen_${cTarp.getHexString()}_${cAcc.getHexString()}`;
    return getSharedCanvasTex(key, 1024, 512, (ctx, w, h) => {
      const rnd = makeHelperRng(80827);
      ctx.fillStyle = '#' + cTarp.getHexString();
      ctx.fillRect(0, 0, w, h);

      // Hand-stitched lower border band in accent dye (authentic medieval linen, zero candy stripes!)
      const ar = Math.round(cAcc.r * 255);
      const ag = Math.round(cAcc.g * 255);
      const ab = Math.round(cAcc.b * 255);
      ctx.fillStyle = `rgba(${ar},${ag},${ab},0.22)`;
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      ctx.fillStyle = `rgba(${ar},${ag},${ab},0.68)`;
      ctx.fillRect(0, h - 38, w, 24);
      ctx.fillStyle = `rgba(${Math.round(ar * 0.65)},${Math.round(ag * 0.65)},${Math.round(ab * 0.65)},0.72)`;
      ctx.fillRect(0, h - 14, w, 14);

      for (let y = 0; y < h; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(95,72,48,0.08)' : 'rgba(255,248,232,0.09)';
        ctx.fillRect(0, y, w, 1.5);
      }
      for (let x = 0; x < w; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? 'rgba(85,65,42,0.07)' : 'rgba(255,250,238,0.06)';
        ctx.fillRect(x, 0, 1.5, h);
      }
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(150,108,68,0.06)' : 'rgba(255,246,224,0.07)';
        ctx.beginPath();
        ctx.ellipse(rnd() * w, rnd() * h, 26 + rnd() * 54, 18 + rnd() * 38, rnd() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(92, 62, 36, 0.48)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.4;
      [w * 0.33, w * 0.67].forEach((sx) => {
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, h); ctx.stroke();
      });
      ctx.beginPath(); ctx.moveTo(0, h * 0.72); ctx.lineTo(w, h * 0.72); ctx.stroke();
      ctx.setLineDash([]);

      // Corner reinforcement linen patches
      ctx.fillStyle = 'rgba(166, 128, 86, 0.34)';
      ctx.fillRect(14, h - 90, 54, 48);
      ctx.fillRect(w - 68, h - 90, 54, 48);
    }, { srgb: true, repeat: false });
  }

  function getStallFallbackSignTex(style, title, sub, emblem) {
    const key = `stall_badge_fb_${style}_${emblem}_${title}_${sub}`;
    return getSharedCanvasTex(key, 512, 384, (ctx, w, h) => {
      if (style === 'A') {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#4f321f');
        g.addColorStop(0.5, '#3d2516');
        g.addColorStop(1, '#2c190e');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#ddb86a';
        ctx.lineWidth = 10;
        ctx.strokeRect(18, 18, w - 36, h - 36);
        ctx.strokeStyle = 'rgba(235, 200, 128, 0.55)';
        ctx.lineWidth = 3;
        ctx.strokeRect(30, 30, w - 60, h - 60);
      } else if (style === 'B') {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#fbfcff');
        g.addColorStop(0.65, '#eef3fb');
        g.addColorStop(1, '#dfe8f6');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#d3b062';
        ctx.lineWidth = 11;
        ctx.strokeRect(16, 16, w - 32, h - 32);
        ctx.strokeStyle = '#20458d';
        ctx.lineWidth = 4;
        ctx.strokeRect(30, 30, w - 60, h - 60);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#8d653f');
        g.addColorStop(0.5, '#765130');
        g.addColorStop(1, '#5e3f24');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#e5c57e';
        ctx.lineWidth = 8;
        ctx.strokeRect(18, 18, w - 36, h - 36);
        ctx.strokeStyle = '#7b2824';
        ctx.lineWidth = 4;
        ctx.strokeRect(30, 30, w - 60, h - 60);
      }
      ctx.save();
      ctx.translate(w * 0.5, h * 0.30);
      if (emblem === 'star') {
        ctx.fillStyle = '#1f4896';
        ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#d8b464'; ctx.lineWidth = 5; ctx.stroke();
        for (let i = 0; i < 8; i++) {
          ctx.save(); ctx.rotate((i * Math.PI) / 4);
          ctx.fillStyle = i % 2 === 0 ? '#fff6dc' : '#9ed9ff';
          const len = i % 2 === 0 ? 32 : 20;
          ctx.beginPath(); ctx.moveTo(0, -len); ctx.lineTo(6, -6); ctx.lineTo(0, 0); ctx.lineTo(-6, -6); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      } else if (emblem === 'apple') {
        ctx.fillStyle = '#c4342d';
        ctx.beginPath(); ctx.arc(-10, 8, 26, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(12, 8, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#538a3e';
        ctx.beginPath(); ctx.ellipse(20, -24, 17, 8, -0.4, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#f2ce78';
        ctx.beginPath(); ctx.ellipse(0, 8, 52, 26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#8b4e1e'; ctx.lineWidth = 4;
        [-20, 0, 20].forEach((ox) => {
          ctx.beginPath(); ctx.moveTo(ox - 8, -10); ctx.lineTo(ox + 10, 14); ctx.stroke();
        });
      }
      ctx.restore();
    }, { srgb: true, repeat: false });
  }

  function resolveStallSignTexture(textureKey, fallbackStyle, fallbackTitle, fallbackSub, fallbackEmblem) {
    if (textureKey && worldTex && typeof worldTex.heraldryTexture === 'function') {
      const tex = worldTex.heraldryTexture(textureKey);
      if (tex && tex.isTexture) return enforceClampUnitTex(tex);
    }
    if (textureKey && worldTex && typeof worldTex.artTexture === 'function') {
      const tex = worldTex.artTexture(textureKey);
      if (tex && tex.isTexture) return enforceClampUnitTex(tex);
    }
    return getStallFallbackSignTex(fallbackStyle, fallbackTitle, fallbackSub, fallbackEmblem);
  }

  function makeChamferBoxGeo(w, h, d, bevel = 0.015) {
    const b = Math.min(bevel, w * 0.28, d * 0.28, h * 0.28);
    const hw = Math.max(0.002, w * 0.5 - b);
    const hd = Math.max(0.002, d * 0.5 - b);
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hd - b);
    shape.lineTo(hw, -hd - b);
    shape.lineTo(hw + b, -hd);
    shape.lineTo(hw + b, hd);
    shape.lineTo(hw, hd + b);
    shape.lineTo(-hw, hd + b);
    shape.lineTo(-hw - b, hd);
    shape.lineTo(-hw - b, -hd);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.006, h - b * 2),
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b * 0.65,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI * 0.5);
    geo.center();
    return geo;
  }

  function makeKneeBraceGeo(spanX, spanY, thickness) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(spanX, 0);
    shape.lineTo(spanX, -0.065);
    shape.quadraticCurveTo(spanX * 0.34, -spanY * 0.26, 0.065, -spanY);
    shape.lineTo(0, -spanY);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -thickness * 0.5);
    return geo;
  }

  function makeCarvedCorbelGeo(depth, height, width) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(depth, 0);
    s.lineTo(depth, -height * 0.24);
    s.bezierCurveTo(depth * 0.72, -height * 0.28, depth * 0.65, -height * 0.64, depth * 0.28, -height * 0.72);
    s.quadraticCurveTo(depth * 0.14, -height * 0.85, 0.02, -height);
    s.lineTo(0, -height);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: width,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -width * 0.5);
    return geo;
  }

  function makeTubeGeoFromPts(pts, radius, tubularSegs = 20, radialSegs = 7) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    return new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
  }

  function makeDrapedSurfaceGeo(segU, segV, evalPos) {
    const geo = new THREE.BufferGeometry();
    const vertCount = (segU + 1) * (segV + 1);
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];
    let vi = 0;
    let ui = 0;
    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      for (let i = 0; i <= segU; i++) {
        const u = i / segU;
        const p = evalPos(u, v);
        positions[vi++] = p[0];
        positions[vi++] = p[1];
        positions[vi++] = p[2];
        uvs[ui++] = u;
        uvs[ui++] = 1.0 - v;
      }
    }
    for (let j = 0; j < segV; j++) {
      for (let i = 0; i < segU; i++) {
        const a = j * (segU + 1) + i;
        const b = a + 1;
        const c = a + (segU + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function buildStallHangingLantern(scope, {
    style = 'A', // 'A' copper square, 'B' hex carriage, 'C' iron cage
    metalMat,
    glowColor = 0xffba5c,
    withLight = false,
    lightIntensity = 1.35,
  }) {
    const g = new THREE.Group();
    const metalGeos = [];
    const topRing = new THREE.TorusGeometry(0.024, 0.006, 7, 12);
    metalGeos.push(topRing);
    for (let i = 0; i < 3; i++) {
      const link = new THREE.TorusGeometry(0.015, 0.0045, 6, 10);
      if (i % 2 === 1) link.rotateY(Math.PI * 0.5);
      link.translate(0, -0.025 - i * 0.024, 0);
      metalGeos.push(link);
    }

    const bodyY = -0.105;
    const sides = style === 'B' ? 6 : 4;
    const rTop = style === 'B' ? 0.115 : 0.105;
    const rBot = style === 'B' ? 0.082 : 0.080;
    const bodyH = style === 'B' ? 0.25 : 0.22;

    const cap = new THREE.ConeGeometry(rTop * 1.24, 0.10, sides);
    cap.translate(0, bodyY - 0.03, 0);
    const vent = new THREE.CylinderGeometry(0.025, 0.036, 0.04, sides);
    vent.translate(0, bodyY + 0.025, 0);
    metalGeos.push(cap, vent);

    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
      metalGeos.push(makeTubeGeoFromPts(
        [
          [Math.cos(a) * rTop, bodyY - 0.075, Math.sin(a) * rTop],
          [Math.cos(a) * rBot, bodyY - 0.08 - bodyH, Math.sin(a) * rBot],
        ],
        0.008,
        4,
        5
      ));
    }
    const base = new THREE.CylinderGeometry(rBot * 1.12, rBot * 0.65, 0.045, sides);
    base.translate(0, bodyY - 0.08 - bodyH - 0.02, 0);
    const finial = new THREE.ConeGeometry(0.024, 0.068, sides);
    finial.rotateX(Math.PI);
    finial.translate(0, bodyY - 0.08 - bodyH - 0.072, 0);
    metalGeos.push(base, finial);

    const frameMesh = new THREE.Mesh(scope.geo(mergeIndexedGeometries(metalGeos)), metalMat);
    frameMesh.castShadow = true;
    g.add(frameMesh);

    // Calibrated warm emissive wick core (strictly clamped anti-burnout)
    const coreMat = scope.mat(new THREE.MeshStandardMaterial({
      color: glowColor,
      emissive: new THREE.Color(glowColor),
      emissiveIntensity: 1.24,
      roughness: 0.35,
      metalness: 0.0,
    }));
    const core = new THREE.Mesh(scope.geo(new THREE.CylinderGeometry(rTop * 0.52, rBot * 0.52, bodyH * 0.72, 10)), coreMat);
    core.position.y = bodyY - 0.08 - bodyH * 0.5;
    g.add(core);

    // Safe frosted glass shade (clearcoat translucent, ZERO transmission!)
    const glassMat = scope.mat(new THREE.MeshPhysicalMaterial({
      color: style === 'B' ? 0xfff6e4 : 0xffdfaa,
      emissive: new THREE.Color(glowColor),
      emissiveIntensity: 0.34,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }));
    const glass = new THREE.Mesh(scope.geo(new THREE.CylinderGeometry(rTop * 0.88, rBot * 0.88, bodyH, sides)), glassMat);
    glass.position.y = bodyY - 0.08 - bodyH * 0.5;
    g.add(glass);

    let light = null;
    if (withLight) {
      light = new THREE.PointLight(glowColor, lightIntensity, 5.2, 2.0);
      light.position.set(0, bodyY - 0.18, 0);
      g.add(light);
    }
  
  return { group: g, light, coreMat, glassMat };
  }

  function addMergedGroupMesh(scope, parent, geos, mat, cast = true, receive = true) {
    if (!geos || geos.length === 0) return null;
    const mesh = new THREE.Mesh(scope.geo(mergeIndexedGeometries(geos)), mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  }

  /**
   * 16a. Plan A — European Half-Timbered Fish-Scale Slate Kiosk (`createMedievalTimberKiosk`)
   * Ashlar stone plinths, chamfered oak posts, 45-deg mortise-tenon knee braces, carved corbels,
   * interlocking 3D fish-scale slate shingle roof, exposed rafters & weathervane finial,
   * paneled stone-base counter, tiered back shelves, wrought-iron shield signboard (`signTextureKey`),
   * 4 rich wares presets (`bakery`|`pie`|`spice`|`smithy`), copper lanterns & optional stone baking oven!
   */
  function createMedievalTimberKiosk(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      width = 3.2,
      depth = 1.9,
      height = 3.15,
      withOven = false,
      waresType = 'bakery', // 'bakery' | 'pie' | 'spice' | 'smithy'
      signTextureKey = null,
      bannerTextureKey = '',
      roofTint = 0x3c4654,
      woodTint = 0x5c3a22,
      scale = 1.0,
      withLight = false,
      withShadow = true,
    } = opts;

    const root = new THREE.Group();
    const W = Math.max(2.2, Number(width) || 3.2);
    const D = Math.max(1.3, Number(depth) || 1.9);
    const totalH = Math.max(2.4, Number(height) || 3.15);
    const postH = totalH * 0.705;
    const roofEaveY = postH + 0.04;
    const roofPeakY = totalH;
    const postX = W * 0.5 - 0.16;
    const postZ = D * 0.5 - 0.16;

    const darkWoodPbr = resolveWoodPbr('dark');
    const warmWoodPbr = resolveWoodPbr('warm');
    const stonePbr = resolveStonePbr('ashlar');
    const ironPbr = resolveIronPbr();
    const shingleTex = getStallShingleTex();
    const wickerTex = getStallWickerTex();

    const oakMat = scope.mat(new THREE.MeshStandardMaterial({
      color: woodTint,
      map: darkWoodPbr.map,
      normalMap: darkWoodPbr.normalMap,
      normalScale: new THREE.Vector2(0.70, 0.70),
      roughnessMap: darkWoodPbr.roughnessMap,
      roughness: 0.78,
      metalness: 0.04,
    }));
    const plankLightMat = scope.mat(new THREE.MeshStandardMaterial({
      color: new THREE.Color(woodTint).lerp(new THREE.Color(0xc9a176), 0.52),
      map: warmWoodPbr.map,
      normalMap: warmWoodPbr.normalMap,
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughnessMap: warmWoodPbr.roughnessMap,
      roughness: 0.74,
      metalness: 0.03,
    }));
    const stoneMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xb6aea4,
      normalMap: stonePbr.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      bumpMap: stonePbr.bumpMap,
      bumpScale: 0.022,
      roughnessMap: stonePbr.roughnessMap,
      roughness: 0.86,
      metalness: 0.03,
    }));
    const plasterMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xebe3d3,
      normalMap: worldTex?.normals?.plaster || null,
      roughness: 0.88,
      metalness: 0.02,
    }));
    const roofTintCol = new THREE.Color(roofTint);
    const shingleMatA = scope.mat(new THREE.MeshStandardMaterial({
      color: roofTintCol.clone().lerp(new THREE.Color(0xffffff), 0.25),
      map: shingleTex,
      roughness: 0.76,
      metalness: 0.08,
    }));
    const shingleMatB = scope.mat(new THREE.MeshStandardMaterial({
      color: roofTintCol.clone().lerp(new THREE.Color(0xbcb6ad), 0.42),
      map: shingleTex,
      roughness: 0.82,
      metalness: 0.06,
    }));
    const ironMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0x262c36,
      normalMap: ironPbr.normalMap,
      roughnessMap: ironPbr.roughnessMap,
      roughness: 0.40,
      metalness: 0.86,
    }));
    const bronzeMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xb88644,
      roughness: 0.32,
      metalness: 0.84,
    }));
    const terracottaMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0x9e5136,
      roughness: 0.76,
      metalness: 0.04,
    }));
    const wickerMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xb88b54,
      map: wickerTex,
      roughness: 0.86,
      metalness: 0.02,
    }));

    const stoneGeos = [];
    const oakGeos = [];
    const lightWoodGeos = [];
    const ironGeos = [];
    const bronzeGeos = [];
    const plasterGeos = [];
    const terracottaGeos = [];
    const shingleGeosA = [];
    const shingleGeosB = [];

    // 1) Ashlar stone column plinths + chamfered oak posts + iron base straps (strictly grounded y = 0)
    const postCoords = [
      [-postX, -postZ],
      [postX, -postZ],
      [-postX, postZ],
      [postX, postZ],
    ];
    for (const [px, pz] of postCoords) {
      const plinth = makeChamferBoxGeo(0.30, 0.24, 0.30, 0.025);
      plinth.translate(px, 0.12, pz);
      stoneGeos.push(plinth);

      const colH = Math.max(1.2, postH - 0.20);
      const col = makeChamferBoxGeo(0.165, colH, 0.165, 0.018);
      col.translate(px, 0.24 + colH * 0.5, pz);
      oakGeos.push(col);

      const strap = makeChamferBoxGeo(0.186, 0.055, 0.186, 0.008);
      strap.translate(px, 0.32, pz);
      ironGeos.push(strap);
    }

    // 2) Perimeter oak beams + 45-deg curved mortise-tenon knee braces with wood pegs + carved corbels
    const pushBox = (arr, bw, bh, bd, x, y, z, bev = 0.015, rx = 0, ry = 0, rz = 0) => {
      const g = makeChamferBoxGeo(bw, bh, bd, bev);
      if (rx) g.rotateX(rx);
      if (ry) g.rotateY(ry);
      if (rz) g.rotateZ(rz);
      g.translate(x, y, z);
      arr.push(g);
    };
    pushBox(oakGeos, W + 0.16, 0.16, 0.17, 0, postH, postZ, 0.016);
    pushBox(oakGeos, W + 0.16, 0.16, 0.17, 0, postH, -postZ, 0.016);
    pushBox(oakGeos, 0.17, 0.16, D + 0.22, -postX, postH, 0, 0.016);
    pushBox(oakGeos, 0.17, 0.16, D + 0.22, postX, postH, 0, 0.016);

    const addKnee = (x, y, z, spanX, spanY, thick, rotY, flipX) => {
      const kb = makeKneeBraceGeo(spanX, spanY, thick);
      if (flipX) kb.scale(-1, 1, 1);
      if (rotY) kb.rotateY(rotY);
      kb.translate(x, y, z);
      oakGeos.push(kb);
      // Mortise wooden dowel pins
      for (const [px, py] of [[spanX * 0.72, -0.045], [0.045, -spanY * 0.72]]) {
        const pin = new THREE.CylinderGeometry(0.012, 0.012, thick + 0.03, 7);
        pin.rotateX(Math.PI * 0.5);
        const sx = flipX ? -px : px;
        pin.translate(sx, py, 0);
        if (rotY) pin.rotateY(rotY);
        pin.translate(x, y, z);
        lightWoodGeos.push(pin);
      }
    };
    for (const pz of [postZ, -postZ]) {
      addKnee(-postX + 0.07, postH - 0.06, pz, 0.42, 0.42, 0.095, 0, false);
      addKnee(postX - 0.07, postH - 0.06, pz, 0.42, 0.42, 0.095, 0, true);
    }
    for (const px of [-postX, postX]) {
      addKnee(px, postH - 0.06, postZ - 0.07, 0.38, 0.38, 0.09, Math.PI * 0.5, false);
      addKnee(px, postH - 0.06, -postZ + 0.07, 0.38, 0.38, 0.09, -Math.PI * 0.5, false);
    }

    const corbelXs = [-postX, -W * 0.18, W * 0.18, postX];
    for (const cxCorb of corbelXs) {
      const cb = makeCarvedCorbelGeo(0.26, 0.32, 0.092);
      cb.rotateY(-Math.PI * 0.5);
      cb.translate(cxCorb, postH + 0.04, postZ + 0.06);
      oakGeos.push(cb);
    }

    // 3) Double-pitched interlocking 3D fish-scale slate shingle roof + half-timbered gables + exposed rafters + weathervane
    const roofHalfD = D * 0.5 + 0.44;
    const roofW = W + 0.52;
    const rise = Math.max(0.55, roofPeakY - roofEaveY);
    const slopeLen = Math.hypot(roofHalfD, rise);
    const slopeAng = Math.atan2(rise, roofHalfD);

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-D * 0.5, 0);
    gableShape.lineTo(D * 0.5, 0);
    gableShape.lineTo(0, rise - 0.06);
    gableShape.closePath();
    for (const gx of [-postX, postX]) {
      const gg = new THREE.ExtrudeGeometry(gableShape, { depth: 0.08, bevelEnabled: false });
      gg.translate(0, 0, -0.04);
      gg.rotateY(Math.PI * 0.5);
      gg.translate(gx, roofEaveY + 0.04, 0);
      plasterGeos.push(gg);
      pushBox(oakGeos, 0.11, Math.max(0.25, rise - 0.12), 0.105, gx, roofEaveY + rise * 0.47, 0, 0.01);
      for (const sd of [-1, 1]) {
        pushBox(oakGeos, 0.10, Math.min(0.54, rise * 0.62), 0.08, gx, roofEaveY + rise * 0.30, sd * D * 0.17, 0.01, sd * 0.65);
      }
    }

    const rows = 6;
    const cols = Math.max(11, Math.round(roofW * 3.8));
    const rowStep = slopeLen / rows;
    const tileW = (roofW - 0.08) / cols;
    const tileShape = new THREE.Shape();
    tileShape.moveTo(-tileW * 0.49, 0);
    tileShape.lineTo(tileW * 0.49, 0);
    tileShape.lineTo(tileW * 0.49, rowStep * 0.68);
    tileShape.quadraticCurveTo(0, rowStep * 1.18, -tileW * 0.49, rowStep * 0.68);
    tileShape.closePath();
    const baseTileGeo = new THREE.ExtrudeGeometry(tileShape, { depth: 0.022, bevelEnabled: false });

    for (const sideZ of [-1, 1]) {
      pushBox(oakGeos, roofW - 0.04, 0.06, slopeLen, 0, roofEaveY + rise * 0.5 - 0.02, sideZ * roofHalfD * 0.5, 0.008, sideZ * slopeAng);
      for (let r = 0; r < rows; r++) {
        const frac = (r + 0.45) / rows;
        const stagger = (r % 2) * (tileW * 0.5);
        const count = r % 2 === 0 ? cols : cols - 1;
        for (let col = 0; col < count; col++) {
          const tx = -roofW * 0.5 + 0.04 + stagger + (col + 0.5) * tileW;
          const distFromPeak = frac * slopeLen;
          const ty = roofPeakY - Math.sin(slopeAng) * distFromPeak + 0.026 + r * 0.003;
          const tz = sideZ * (Math.cos(slopeAng) * distFromPeak);
          const tg = baseTileGeo.clone();
          tg.rotateX(sideZ > 0 ? (Math.PI * 0.5 + slopeAng - 0.055) : -(Math.PI * 0.5 + slopeAng - 0.055));
          tg.translate(tx, ty, tz);
          if ((r + col) % 3 === 0) shingleGeosB.push(tg);
          else shingleGeosA.push(tg);
        }
      }
      // Exposed oak rafter tails
      const rafterCount = Math.max(7, Math.round(roofW * 2.8));
      for (let i = 0; i < rafterCount; i++) {
        const rx = -roofW * 0.5 + 0.20 + (i / (rafterCount - 1)) * (roofW - 0.40);
        pushBox(oakGeos, 0.072, 0.09, slopeLen + 0.14, rx, roofEaveY + rise * 0.5 - 0.09, sideZ * roofHalfD * 0.5, 0.01, sideZ * slopeAng);
      }
    }
    baseTileGeo.dispose();

    // Bargeboards & gable finials
    for (const bx of [-roofW * 0.5 + 0.03, roofW * 0.5 - 0.03]) {
      for (const sideZ of [-1, 1]) {
        pushBox(oakGeos, 0.065, 0.145, slopeLen + 0.16, bx, roofEaveY + rise * 0.5 - 0.02, sideZ * roofHalfD * 0.5, 0.012, sideZ * slopeAng);
      }
      const fin = new THREE.CylinderGeometry(0.025, 0.040, 0.40, 8);
      fin.translate(bx, roofPeakY + 0.12, 0);
      oakGeos.push(fin);
      const finBall = new THREE.SphereGeometry(0.048, 9, 7);
      finBall.translate(bx, roofPeakY + 0.33, 0);
      bronzeGeos.push(finBall);
    }

    // Half-round terracotta ridge + wrought-iron weathervane finial
    const ridge = new THREE.CylinderGeometry(0.085, 0.085, roofW + 0.04, 12, 1, false, 0, Math.PI);
    ridge.rotateZ(Math.PI * 0.5);
    ridge.translate(0, roofPeakY + 0.01, 0);
    terracottaGeos.push(ridge);

    const vanePole = new THREE.CylinderGeometry(0.015, 0.022, 0.50, 8);
    vanePole.translate(0, roofPeakY + 0.27, 0);
    ironGeos.push(vanePole);
    ironGeos.push(makeTubeGeoFromPts([[-0.24, roofPeakY + 0.43, 0], [0.28, roofPeakY + 0.43, 0]], 0.011, 8, 6));
    ironGeos.push(makeTubeGeoFromPts([[0, roofPeakY + 0.14, 0], [-0.14, roofPeakY + 0.24, 0], [-0.08, roofPeakY + 0.32, 0]], 0.009, 10, 6));
    ironGeos.push(makeTubeGeoFromPts([[0, roofPeakY + 0.14, 0], [0.14, roofPeakY + 0.24, 0], [0.08, roofPeakY + 0.32, 0]], 0.009, 10, 6));
    const vaneTip = new THREE.ConeGeometry(0.032, 0.09, 6);
    vaneTip.rotateZ(-Math.PI * 0.5);
    vaneTip.translate(0.30, roofPeakY + 0.43, 0);
    bronzeGeos.push(vaneTip);
    pushBox(bronzeGeos, 0.11, 0.09, 0.012, -0.22, roofPeakY + 0.43, 0, 0.004);

    // Front eave harvest & herb garland
    const herbMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0x557542, roughness: 0.86 }));
    const wheatMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xd9b252, roughness: 0.84 }));
    const herbGeos = [];
    const wheatGeos = [];
    for (let g = 0; g < 9; g++) {
      const u = g / 8;
      const gx = (-postX + 0.32) + u * ((postX - 0.32) * 2);
      const sag = -0.10 * Math.sin(u * Math.PI);
      const knot = new THREE.SphereGeometry(0.044, 7, 6);
      knot.scale(1.25, 0.85, 0.85);
      knot.translate(gx, postH - 0.10 + sag, postZ + 0.09);
      if (g % 2 === 0) wheatGeos.push(knot);
      else herbGeos.push(knot);
    }

    // 4) Ashlar stone-base paneled oak counter + back half-wall + tiered shelves
    const counterW = W - 0.50;
    const counterD = Math.min(0.78, D * 0.42);
    const counterZ = postZ - 0.22;
    pushBox(stoneGeos, counterW, 0.34, counterD, 0, 0.17, counterZ, 0.02);
    pushBox(oakGeos, counterW - 0.06, 0.56, counterD - 0.05, 0, 0.62, counterZ, 0.015);
    const panelStep = counterW / 3.2;
    for (let i = -1; i <= 1; i++) {
      pushBox(lightWoodGeos, panelStep * 0.84, 0.38, 0.035, i * panelStep, 0.62, counterZ + counterD * 0.5 - 0.015, 0.01);
      pushBox(oakGeos, panelStep * 0.70, 0.27, 0.025, i * panelStep, 0.62, counterZ + counterD * 0.5, 0.008);
    }
    pushBox(lightWoodGeos, counterW + 0.16, 0.075, counterD + 0.16, 0, 0.9375, counterZ + 0.03, 0.018);
    const topY = 0.975;

    pushBox(oakGeos, W - 0.34, 1.36, 0.12, 0, 0.68, -postZ, 0.015);
    const shelfYs = [1.02, 1.44, 1.82];
    shelfYs.forEach((sy, idx) => {
      pushBox(lightWoodGeos, W - 0.62, 0.052, 0.32 - idx * 0.04, 0, sy, -postZ + 0.21, 0.01);
      for (const bx of [-(W * 0.30), 0, W * 0.30]) {
        const br = makeCarvedCorbelGeo(0.22, 0.19, 0.048);
        br.rotateY(-Math.PI * 0.5);
        br.translate(bx, sy - 0.02, -postZ + 0.06);
        oakGeos.push(br);
      }
    });

    // 5) Signboard omitted globally (zero text/plaques in 3D world; optional side heraldic banner preserved)
    const signGroup = new THREE.Group();
    signGroup.visible = false;

    // Optional side heraldic banner (`bannerTextureKey`)
    let sideBanner = null;
    if (bannerTextureKey) {
      sideBanner = createHeraldicBannerMesh(scope, {
        textureKey: bannerTextureKey,
        width: 0.54,
        height: 1.12,
        hemStyle: 'swallowtail',
        withBrackets: false,
      });
      sideBanner.position.set(postX + 0.36, postH - 0.06, postZ - 0.04);
      sideBanner.rotation.y = -0.22;
      ironGeos.push(makeTubeGeoFromPts([[postX + 0.04, postH - 0.02, postZ - 0.04], [postX + 0.64, postH - 0.02, postZ - 0.04]], 0.015, 8, 6));
      root.add(sideBanner);
    }

    // 6) Rich 3D wares by `waresType` ('bakery' | 'pie' | 'spice' | 'smithy')
    const wickerGeos = [];
    const breadGeos = [];
    const pastryGeos = [];
    const glazeTealGeos = [];
    const glazeAmberGeos = [];
    const linenGeos = [];
    const breadMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xc58038, roughness: 0.78, metalness: 0.02 }));
    const pastryMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.54, metalness: 0.04 }));
    const glazeTealMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0x2d6e68, roughness: 0.24, metalness: 0.10 }));
    const glazeAmberMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xa66328, roughness: 0.26, metalness: 0.08 }));
    const linenMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xd2c0a0, roughness: 0.92 }));

    const pushWickerBasket = (bx, by, bz, rBot, rTop, bh) => {
      const pts = [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(rBot, 0.01),
        new THREE.Vector2(rTop, bh - 0.02),
        new THREE.Vector2(rTop + 0.016, bh),
        new THREE.Vector2(rTop - 0.014, bh),
        new THREE.Vector2(rBot - 0.014, 0.025),
      ];
      const bGeo = new THREE.LatheGeometry(pts, 16);
      bGeo.translate(bx, by, bz);
      const rim = new THREE.TorusGeometry(rTop, 0.016, 7, 18);
      rim.rotateX(Math.PI * 0.5);
      rim.translate(bx, by + bh, bz);
      wickerGeos.push(bGeo, rim);
    };

    const pushGlazedPot = (px, py, pz, sc, targetArr) => {
      const pts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.085, 0.0),
        new THREE.Vector2(0.135, 0.11),
        new THREE.Vector2(0.125, 0.21),
        new THREE.Vector2(0.068, 0.27),
        new THREE.Vector2(0.088, 0.31),
        new THREE.Vector2(0.064, 0.31),
      ];
      const pot = new THREE.LatheGeometry(pts, 14);
      pot.scale(sc, sc, sc);
      pot.translate(px, py, pz);
      targetArr.push(pot);
      for (const dir of [-1, 1]) {
        const ear = new THREE.TorusGeometry(0.040 * sc, 0.009 * sc, 6, 10, Math.PI);
        ear.rotateZ(-dir * Math.PI * 0.5);
        ear.translate(px + dir * 0.105 * sc, py + 0.21 * sc, pz);
        targetArr.push(ear);
      }
    };

    const pushOakBarrel = (bx, bz, sc = 1.0) => {
      const pts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.22, 0.0),
        new THREE.Vector2(0.28, 0.22),
        new THREE.Vector2(0.295, 0.36),
        new THREE.Vector2(0.28, 0.50),
        new THREE.Vector2(0.22, 0.72),
        new THREE.Vector2(0.0, 0.72),
      ];
      const body = new THREE.LatheGeometry(pts, 16);
      body.scale(sc, sc, sc);
      body.translate(bx, 0, bz);
      oakGeos.push(body);
      [0.09, 0.24, 0.48, 0.63].forEach((hy, idx) => {
        const r = (idx === 1 || idx === 2 ? 0.288 : 0.245) * sc;
        const hoop = new THREE.TorusGeometry(r, 0.012 * sc, 6, 18);
        hoop.rotateX(Math.PI * 0.5);
        hoop.translate(bx, hy * sc, bz);
        ironGeos.push(hoop);
      });
      const tap = new THREE.CylinderGeometry(0.017 * sc, 0.013 * sc, 0.10 * sc, 7);
      tap.rotateX(Math.PI * 0.5);
      tap.translate(bx, 0.16 * sc, bz + 0.27 * sc);
      bronzeGeos.push(tap);
    };

    const pushSpiceSack = (sx, sz, spiceHex, sc = 1.0) => {
      const pts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.16, 0.0),
        new THREE.Vector2(0.22, 0.14),
        new THREE.Vector2(0.21, 0.32),
        new THREE.Vector2(0.17, 0.43),
        new THREE.Vector2(0.20, 0.47),
        new THREE.Vector2(0.15, 0.44),
      ];
      const sack = new THREE.LatheGeometry(pts, 14);
      sack.scale(sc, sc, sc);
      sack.translate(sx, 0, sz);
      linenGeos.push(sack);
      const moundGeo = scope.geo(new THREE.SphereGeometry(0.15 * sc, 12, 8));
      moundGeo.scale(1.0, 0.48, 1.0);
      moundGeo.translate(sx, 0.42 * sc, sz);
      const mound = new THREE.Mesh(moundGeo, scope.mat(new THREE.MeshStandardMaterial({ color: spiceHex, roughness: 0.92 })));
      mound.castShadow = true;
      root.add(mound);
    };

    // Ground-level barrel & sacks (strictly y = 0)
    pushOakBarrel(-W * 0.39, postZ + 0.38, 0.95);
    if (waresType === 'smithy') {
      // Forged blades, riveted buckler shield, brass/iron ingots & hammer block
      pushBox(lightWoodGeos, 0.46, 0.036, 0.30, -0.78, topY + 0.018, counterZ + 0.04, 0.008);
      for (let i = 0; i < 3; i++) {
        pushBox(ironGeos, 0.032, 0.012, 0.46, -0.92 + i * 0.14, topY + 0.044, counterZ + 0.03, 0.003);
        pushBox(bronzeGeos, 0.11, 0.022, 0.024, -0.92 + i * 0.14, topY + 0.045, counterZ + 0.16, 0.004);
      }
      // Riveted round buckler leaning on counter
      const buckler = new THREE.CylinderGeometry(0.22, 0.22, 0.028, 18);
      buckler.rotateX(Math.PI * 0.42);
      buckler.translate(0.08, topY + 0.19, counterZ - 0.02);
      oakGeos.push(buckler);
      const boss = new THREE.SphereGeometry(0.065, 10, 8);
      boss.scale(1, 0.55, 1);
      boss.rotateX(Math.PI * 0.42);
      boss.translate(0.08, topY + 0.19, counterZ + 0.01);
      ironGeos.push(boss);
      // Stacked iron & bronze ingots
      for (let k = 0; k < 4; k++) {
        pushBox(k < 2 ? ironGeos : bronzeGeos, 0.14, 0.048, 0.075, 0.68 + (k % 2) * 0.17, topY + 0.024 + Math.floor(k / 2) * 0.048, counterZ + 0.04, 0.008);
      }
      // Shelf tools & pots
      pushGlazedPot(-0.78, 1.045, -postZ + 0.21, 0.88, glazeTealGeos);
      pushGlazedPot(0.76, 1.465, -postZ + 0.21, 0.82, glazeAmberGeos);
      for (let i = 0; i < 4; i++) {
        const ring = new THREE.TorusGeometry(0.065, 0.012, 6, 12, Math.PI * 1.45);
        ring.translate(-0.42 + i * 0.28, 1.54, -postZ + 0.21);
        ironGeos.push(ring);
      }
    } else if (waresType === 'spice') {
      // Overflowing saffron / paprika / turmeric / indigo spice bowls & burlap sacks
      pushSpiceSack(-0.62, postZ + 0.42, 0xd98a2b, 1.0);
      pushSpiceSack(-0.18, postZ + 0.46, 0xa83824, 0.86);
      pushSpiceSack(0.24, postZ + 0.42, 0xc8a432, 0.90);
      const spiceBowlHex = [0xd98a2b, 0xa83824, 0x3b6ea5, 0x765c96, 0x557542];
      for (let i = 0; i < 5; i++) {
        const bx = -0.96 + i * 0.48;
        pushWickerBasket(bx, topY, counterZ + 0.04, 0.13, 0.18, 0.11);
        const spGeo = scope.geo(new THREE.SphereGeometry(0.14, 12, 8));
        spGeo.scale(1.0, 0.45, 1.0);
        spGeo.translate(bx, topY + 0.10, counterZ + 0.04);
        root.add(new THREE.Mesh(spGeo, scope.mat(new THREE.MeshStandardMaterial({ color: spiceBowlHex[i], roughness: 0.92 }))));
      }
      pushGlazedPot(-0.84, 1.045, -postZ + 0.21, 0.92, glazeTealGeos);
      pushGlazedPot(-0.44, 1.045, -postZ + 0.21, 0.78, glazeAmberGeos);
      pushGlazedPot(0.46, 1.045, -postZ + 0.21, 0.86, glazeTealGeos);
      pushGlazedPot(0.84, 1.465, -postZ + 0.21, 0.82, glazeAmberGeos);
    } else if (waresType === 'pie') {
      // Golden hearth meat pies on wooden boards, cast-iron skillet, bread basket & spice sacks
      pushSpiceSack(-0.64, postZ + 0.42, 0xd98a2b, 0.94);
      pushSpiceSack(-0.22, postZ + 0.46, 0xa83824, 0.82);
      // Cast-iron skillet with sizzling golden pie
      const pan = new THREE.CylinderGeometry(0.22, 0.19, 0.045, 18);
      pan.translate(-0.78, topY + 0.024, counterZ + 0.04);
      ironGeos.push(pan);
      pushBox(ironGeos, 0.26, 0.018, 0.036, -1.08, topY + 0.042, counterZ + 0.04, 0.005);
      // 3 golden lattice-crust meat pies on boards
      for (let i = 0; i < 3; i++) {
        const px = -0.18 + i * 0.42;
        pushBox(lightWoodGeos, 0.34, 0.024, 0.28, px, topY + 0.012, counterZ + 0.05, 0.006);
        const crust = new THREE.CylinderGeometry(0.125, 0.11, 0.052, 16);
        crust.translate(px, topY + 0.050, counterZ + 0.05);
        pastryGeos.push(crust);
        const dome = new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
        dome.scale(1.0, 0.34, 1.0);
        dome.translate(px, topY + 0.072, counterZ + 0.05);
        breadGeos.push(dome);
      }
      pushGlazedPot(0.98, topY, counterZ + 0.02, 0.92, glazeTealGeos);
      pushGlazedPot(-0.84, 1.045, -postZ + 0.21, 0.90, glazeAmberGeos);
      pushGlazedPot(0.70, 1.465, -postZ + 0.21, 0.84, glazeTealGeos);
      for (let i = 0; i < 4; i++) {
        const b = new THREE.SphereGeometry(0.095, 10, 8);
        b.scale(1.1, 0.62, 0.95);
        b.translate(-0.36 + i * 0.28, 1.51, -postZ + 0.21);
        breadGeos.push(b);
      }
    } else {
      // Default 'bakery': wicker baguette basket, croissant tray, cutting board boule, glazed ceramic pots, spice sacks
      pushSpiceSack(-0.64, postZ + 0.42, 0xd98a2b, 0.96);
      pushSpiceSack(-0.22, postZ + 0.46, 0xa83824, 0.82);

      pushWickerBasket(-0.86, topY, counterZ + 0.05, 0.15, 0.21, 0.23);
      for (let i = 0; i < 5; i++) {
        const bag = new THREE.CapsuleGeometry(0.040, 0.32, 6, 10);
        bag.rotateZ(-0.24 + i * 0.12);
        bag.rotateX(0.18 + (i % 2) * 0.10);
        bag.translate(-0.86 + (i - 2) * 0.052, topY + 0.23 + (i % 2) * 0.03, counterZ + 0.05 + (i % 2 - 0.5) * 0.05);
        breadGeos.push(bag);
      }
      pushWickerBasket(-0.20, topY, counterZ + 0.07, 0.21, 0.26, 0.11);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const cro = new THREE.TorusGeometry(0.058, 0.026, 7, 12, Math.PI * 1.15);
        cro.rotateX(Math.PI * 0.5 - 0.25);
        cro.rotateZ(ang + 0.5);
        cro.translate(-0.20 + Math.cos(ang) * 0.11, topY + 0.10 + (i % 2) * 0.02, counterZ + 0.07 + Math.sin(ang) * 0.10);
        pastryGeos.push(cro);
      }
      pushBox(lightWoodGeos, 0.42, 0.030, 0.28, 0.40, topY + 0.015, counterZ + 0.04, 0.008);
      const loaf = new THREE.SphereGeometry(0.12, 12, 9);
      loaf.scale(1.15, 0.72, 0.92);
      loaf.translate(0.38, topY + 0.092, counterZ + 0.04);
      breadGeos.push(loaf);

      pushGlazedPot(0.90, topY, counterZ + 0.03, 0.96, glazeTealGeos);
      pushGlazedPot(1.10, topY, counterZ - 0.08, 0.78, glazeAmberGeos);
      pushGlazedPot(-0.86, 1.045, -postZ + 0.21, 0.90, glazeTealGeos);
      pushGlazedPot(-0.50, 1.045, -postZ + 0.21, 0.76, glazeAmberGeos);
      pushGlazedPot(0.68, 1.465, -postZ + 0.21, 0.84, glazeTealGeos);
      for (let i = 0; i < 4; i++) {
        const b = new THREE.SphereGeometry(0.095, 10, 8);
        b.scale(1.1, 0.64, 0.95);
        b.translate(-0.24 + i * 0.26, 1.51, -postZ + 0.21);
        breadGeos.push(b);
      }
    }

    // 7) Optional right-side attached ashlar stone baking oven + arched ember hearth + chimney flue (`withOven`)
    let hearthMat = null;
    if (withOven) {
      const ovX = W * 0.5 + 0.56;
      const ovZ = -0.06;
      pushBox(stoneGeos, 0.22, 0.82, 0.86, ovX - 0.34, 0.41, ovZ, 0.02);
      pushBox(stoneGeos, 0.22, 0.82, 0.86, ovX + 0.34, 0.41, ovZ, 0.02);
      pushBox(stoneGeos, 0.50, 0.82, 0.24, ovX, 0.41, ovZ - 0.31, 0.02);
      pushBox(stoneGeos, 0.98, 0.11, 0.96, ovX, 0.875, ovZ, 0.02);
      // Firewood logs beneath hearth (y = 0)
      for (let i = 0; i < 6; i++) {
        const row = i < 4 ? 0 : 1;
        const col = i < 4 ? i - 1.5 : i - 4.5;
        const log = new THREE.CylinderGeometry(0.052, 0.056, 0.54, 7);
        log.rotateX(Math.PI * 0.5);
        log.translate(ovX + col * 0.112, 0.056 + row * 0.092, ovZ + 0.08);
        oakGeos.push(log);
      }
      const dome = new THREE.SphereGeometry(0.45, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
      dome.scale(1.02, 1.12, 1.05);
      dome.translate(ovX, 0.92, ovZ - 0.02);
      stoneGeos.push(dome);
      const archRing = new THREE.TorusGeometry(0.21, 0.054, 8, 14, Math.PI);
      archRing.translate(ovX, 1.00, ovZ + 0.41);
      terracottaGeos.push(archRing);
      pushBox(terracottaGeos, 0.44, 0.05, 0.18, ovX, 0.94, ovZ + 0.46, 0.01);

      hearthMat = scope.mat(new THREE.MeshStandardMaterial({
        color: 0x3b130a,
        emissive: new THREE.Color(0xe65b1c),
        emissiveIntensity: 0.92,
        roughness: 0.80,
      }));
      const hearthMesh = new THREE.Mesh(scope.geo(new THREE.CircleGeometry(0.19, 14)), hearthMat);
      hearthMesh.position.set(ovX, 1.06, ovZ + 0.39);
      root.add(hearthMesh);

      const flue = new THREE.CylinderGeometry(0.085, 0.105, 1.38, 10);
      flue.translate(ovX, 1.98, ovZ + 0.08);
      const flueCollar = new THREE.TorusGeometry(0.11, 0.02, 7, 14);
      flueCollar.rotateX(Math.PI * 0.5);
      flueCollar.translate(ovX, 1.38, ovZ + 0.08);
      const hatCone = new THREE.ConeGeometry(0.20, 0.16, 10);
      hatCone.translate(ovX, 2.82, ovZ + 0.08);
      ironGeos.push(flue, flueCollar, hatCone);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        const p = new THREE.CylinderGeometry(0.008, 0.008, 0.15, 6);
        p.translate(ovX + Math.cos(a) * 0.078, 2.71, ovZ + 0.08 + Math.sin(a) * 0.078);
        ironGeos.push(p);
      }
      if (withShadow) {
        const ovSh = createContactShadowDecal(scope, 1.45, 1.45, 0.38);
        ovSh.position.set(ovX, 0.004, ovZ);
        root.add(ovSh);
      }
    }

    // Flush merged static geometry batches (super crisp 3A detail with minimal draw calls!)
    addMergedGroupMesh(scope, root, stoneGeos, stoneMat);
    addMergedGroupMesh(scope, root, oakGeos, oakMat);
    addMergedGroupMesh(scope, root, lightWoodGeos, plankLightMat);
    addMergedGroupMesh(scope, root, ironGeos, ironMat);
    addMergedGroupMesh(scope, root, bronzeGeos, bronzeMat);
    addMergedGroupMesh(scope, root, plasterGeos, plasterMat);
    addMergedGroupMesh(scope, root, terracottaGeos, terracottaMat);
    addMergedGroupMesh(scope, root, shingleGeosA, shingleMatA);
    addMergedGroupMesh(scope, root, shingleGeosB, shingleMatB);
    addMergedGroupMesh(scope, root, herbGeos, herbMat);
    addMergedGroupMesh(scope, root, wheatGeos, wheatMat);
    addMergedGroupMesh(scope, root, wickerGeos, wickerMat);
    addMergedGroupMesh(scope, root, breadGeos, breadMat);
    addMergedGroupMesh(scope, root, pastryGeos, pastryMat);
    addMergedGroupMesh(scope, root, glazeTealGeos, glazeTealMat);
    addMergedGroupMesh(scope, root, glazeAmberGeos, glazeAmberMat);
    addMergedGroupMesh(scope, root, linenGeos, linenMat);

    // 8) Hanging copper lanterns under front eaves
    const lanL = buildStallHangingLantern(scope, { style: 'A', metalMat: bronzeMat, glowColor: 0xffb352, withLight, lightIntensity: 1.45 });
    lanL.group.position.set(-W * 0.33, postH - 0.08, postZ + 0.22);
    const lanR = buildStallHangingLantern(scope, { style: 'A', metalMat: bronzeMat, glowColor: 0xffb352, withLight: false });
    lanR.group.position.set(W * 0.33, postH - 0.08, postZ + 0.22);
    root.add(lanL.group, lanR.group);
    const lanterns = [lanL, lanR];

    if (withShadow) {
      root.add(createContactShadowDecal(scope, W + 0.85, D + 0.85, 0.44, 'rect'));
    }

    if (scale !== 1.0) root.scale.setScalar(scale);

    function update(elapsed = 0, env = null) {
      const tw = resolveTimeWeights(env);
      const nightBoost = 0.82 + tw.dusk * 0.28 + tw.night * 0.36;
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.25;
      signGroup.rotation.z = Math.sin(elapsed * 1.4 + root.position.x) * (0.015 + wind * 0.03);
      for (let i = 0; i < lanterns.length; i++) {
        const pulse = (0.94 + 0.06 * Math.sin(elapsed * 2.5 + i * 1.7)) * nightBoost;
        lanterns[i].coreMat.emissiveIntensity = Math.min(1.42, 1.12 * pulse);
        if (lanterns[i].light) lanterns[i].light.intensity = 1.45 * pulse;
      }
      if (hearthMat) {
        hearthMat.emissiveIntensity = 0.85 + 0.14 * Math.sin(elapsed * 4.2);
      }
      if (sideBanner && typeof sideBanner.update === 'function') {
        sideBanner.update(elapsed, env);
      }
    }

    return attachHelperApi(root, {
      lanterns,
      signGroup,
      sideBanner,
      update,
    }, () => scope.dispose());
  }

  /**
   * 16b. Plan B — Royal Capital Snow-Porcelain Arcade & Draped Velvet Pavilion (`createRoyalVelvetPavilion`)
   * Two-step porcelain plinth, fluted chamfered white-stone columns, champagne-gold capitals & arch filigree,
   * 6 arched wrought-iron/gold dome ribs, true 3D catenary-draped damask velvet canopy with scalloped gold hem
   * (ZERO modern candy stripes!), cinched corner velvet drapes, arched porcelain crest signboard (`signTextureKey`),
   * walnut gilded cabinet with marble top, 4 rich wares presets (`patisserie`|`apothecary`|`florist`|`fortune`)
   * with safe clearcoat glass cloches/vials (ZERO transmission!) & hex carriage lanterns!
   */
  function createRoyalVelvetPavilion(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      width = 3.2,
      depth = 1.9,
      height = 3.1,
      canopyColor = 0x1642a8,
      trimColor = 0xe4c77b,
      waresType = 'patisserie', // 'patisserie' | 'apothecary' | 'florist' | 'fortune'
      signTextureKey = null,
      bannerTextureKey = '',
      scale = 1.0,
      withLight = false,
      withShadow = true,
    } = opts;

    const root = new THREE.Group();
    const W = Math.max(2.2, Number(width) || 3.2);
    const D = Math.max(1.3, Number(depth) || 1.9);
    const totalH = Math.max(2.4, Number(height) || 3.1);
    const baseH = 0.14;
    const eaveY = totalH * 0.725;
    const colH = Math.max(1.4, eaveY - baseH);
    const canopyTopY = totalH - 0.04;
    const canopyBaseY = eaveY + 0.08;
    const postX = W * 0.5 - 0.18;
    const postZ = D * 0.5 - 0.18;

    const marblePbr = resolveCarvedMarblePbr('porcelain');
    const walnutPbr = resolveWoodPbr('dark');
    const ironPbr = resolveIronPbr();
    const velvetTex = getStallDamaskVelvetTex(canopyColor, trimColor);

    const porcelainMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xf7f9fd,
      map: marblePbr.map,
      normalMap: marblePbr.normalMap,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap: marblePbr.roughnessMap,
      roughness: 0.36,
      metalness: 0.06,
    }));
    const goldMat = scope.mat(new THREE.MeshStandardMaterial({
      color: trimColor,
      roughness: 0.26,
      metalness: 0.88,
    }));
    const ironMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0x262e3c,
      normalMap: ironPbr.normalMap,
      roughnessMap: ironPbr.roughnessMap,
      roughness: 0.38,
      metalness: 0.86,
    }));
    const walnutMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0x492b1e,
      map: walnutPbr.map,
      normalMap: walnutPbr.normalMap,
      normalScale: new THREE.Vector2(0.60, 0.60),
      roughnessMap: walnutPbr.roughnessMap,
      roughness: 0.56,
      metalness: 0.06,
    }));
    const iceCrystalMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0x9ce2ff,
      emissive: new THREE.Color(0x4eb8f0),
      emissiveIntensity: 0.28,
      roughness: 0.16,
      metalness: 0.22,
    }));
    const velvetMat = scope.mat(new THREE.MeshStandardMaterial({
      color: velvetTex ? 0xffffff : canopyColor,
      map: velvetTex,
      normalMap: worldTex?.normals?.tapestry || null,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.84,
      metalness: 0.05,
      side: THREE.DoubleSide,
    }));
    // Safe blown-glass cloche & faceted bottle material (clearcoat transparent, ZERO transmission!)
    const glassMat = scope.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef8ff,
      roughness: 0.07,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }));

    const porcelainGeos = [];
    const goldGeos = [];
    const ironGeos = [];
    const walnutGeos = [];
    const crystalGeos = [];
    const velvetGeos = [];
    const glassGeos = [];

    const pushBox = (arr, bw, bh, bd, x, y, z, bev = 0.015) => {
      const g = makeChamferBoxGeo(bw, bh, bd, bev);
      g.translate(x, y, z);
      arr.push(g);
    };

    // 1) Two-step snow-porcelain plinth (strictly y = 0) + champagne-gold bevel inlay
    pushBox(porcelainGeos, W + 0.34, 0.07, D + 0.34, 0, 0.035, 0, 0.015);
    pushBox(porcelainGeos, W + 0.14, 0.07, D + 0.14, 0, 0.105, 0, 0.015);
    pushBox(goldGeos, W + 0.17, 0.016, D + 0.17, 0, 0.138, 0, 0.005);

    // 2) Four fluted chamfered snow-porcelain columns + gold waist rings & flared capitals
    const postCoords = [
      [-postX, -postZ],
      [postX, -postZ],
      [-postX, postZ],
      [postX, postZ],
    ];
    for (const [px, pz] of postCoords) {
      pushBox(porcelainGeos, 0.30, 0.10, 0.30, px, baseH + 0.05, pz, 0.018);
      pushBox(porcelainGeos, 0.24, 0.10, 0.24, px, baseH + 0.15, pz, 0.016);
      pushBox(goldGeos, 0.20, 0.035, 0.20, px, baseH + 0.215, pz, 0.008);

      const shaftH = Math.max(0.8, colH - 0.42);
      const shaftY = baseH + 0.23 + shaftH * 0.5;
      pushBox(porcelainGeos, 0.125, shaftH, 0.125, px, shaftY, pz, 0.012);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        pushBox(porcelainGeos, 0.040, shaftH - 0.04, 0.040, px + sx * 0.052, shaftY, pz + sz * 0.052, 0.008);
      }
      pushBox(goldGeos, 0.172, 0.038, 0.172, px, baseH + colH * 0.48, pz, 0.008);
      pushBox(goldGeos, 0.18, 0.04, 0.18, px, eaveY - 0.18, pz, 0.008);
      const capBell = new THREE.CylinderGeometry(0.145, 0.095, 0.11, 8);
      capBell.rotateY(Math.PI / 8);
      capBell.translate(px, eaveY - 0.105, pz);
      goldGeos.push(capBell);
      pushBox(porcelainGeos, 0.26, 0.06, 0.26, px, eaveY - 0.025, pz, 0.014);
    }

    // Perimeter porcelain architrave cornices + wrought-gold corner arch scrolls
    pushBox(porcelainGeos, W + 0.08, 0.11, 0.15, 0, eaveY + 0.05, postZ, 0.014);
    pushBox(porcelainGeos, W + 0.08, 0.11, 0.15, 0, eaveY + 0.05, -postZ, 0.014);
    pushBox(porcelainGeos, 0.15, 0.11, D + 0.08, -postX, eaveY + 0.05, 0, 0.014);
    pushBox(porcelainGeos, 0.15, 0.11, D + 0.08, postX, eaveY + 0.05, 0, 0.014);

    for (const az of [postZ, -postZ]) {
      goldGeos.push(makeTubeGeoFromPts([[-postX + 0.08, eaveY - 0.40, az], [-postX + 0.24, eaveY - 0.14, az], [-postX + 0.60, eaveY - 0.02, az]], 0.014, 16, 6));
      goldGeos.push(makeTubeGeoFromPts([[postX - 0.08, eaveY - 0.40, az], [postX - 0.24, eaveY - 0.14, az], [postX - 0.60, eaveY - 0.02, az]], 0.014, 16, 6));
      for (const dir of [-1, 1]) {
        const ring = new THREE.TorusGeometry(0.082, 0.011, 7, 14);
        ring.translate(dir * (postX - 0.22), eaveY - 0.15, az);
        goldGeos.push(ring);
      }
    }

    // 3) 6 arched wrought-iron/gold dome ribs + lotus spire finial + true 3D catenary velvet canopy
    const halfCW = W * 0.5 + 0.12;
    const halfCD = D * 0.5 + 0.14;
    const ribStarts = [[-postX, postZ], [postX, postZ], [-postX, -postZ], [postX, -postZ], [0, postZ], [0, -postZ]];
    for (const [rx, rz] of ribStarts) {
      const midX = rx * 0.58;
      const midZ = rz * 0.58;
      const midY = canopyBaseY + (canopyTopY - canopyBaseY) * 0.68;
      ironGeos.push(makeTubeGeoFromPts([[rx, canopyBaseY, rz], [midX, midY, midZ], [0, canopyTopY, 0]], 0.019, 18, 7));
      goldGeos.push(makeTubeGeoFromPts([[rx * 0.94, canopyBaseY - 0.04, rz * 0.94], [midX * 0.90, midY - 0.08, midZ * 0.90], [0, canopyTopY - 0.10, 0]], 0.011, 14, 6));
    }
    const crownRing = new THREE.TorusGeometry(0.17, 0.022, 8, 20);
    crownRing.rotateX(Math.PI * 0.5);
    crownRing.translate(0, canopyTopY - 0.02, 0);
    const crownSpire = new THREE.ConeGeometry(0.062, 0.24, 8);
    crownSpire.translate(0, canopyTopY + 0.12, 0);
    goldGeos.push(crownRing, crownSpire);

    const addVelvetFace = (dirX, dirZ) => {
      const isFrontBack = dirZ !== 0;
      const spanW = isFrontBack ? halfCW * 2 : halfCD * 2;
      const edgeDist = isFrontBack ? halfCD : halfCW;
      velvetGeos.push(makeDrapedSurfaceGeo(26, 18, (u, v) => {
        const s = (u - 0.5) * 2;
        if (v <= 0.80) {
          const t = v / 0.80;
          const archHeight = Math.pow(1 - t, 0.72);
          const bayWave = isFrontBack ? Math.abs(Math.sin(u * Math.PI * 2)) : Math.sin(u * Math.PI);
          const catenarySag = -0.056 * bayWave * Math.sin(t * Math.PI);
          const fineFold = Math.sin(u * Math.PI * 10) * 0.008 * Math.sin(t * Math.PI);
          const localW = (0.14 + (spanW * 0.5 - 0.14) * t) * s;
          const localOut = 0.14 + (edgeDist - 0.14) * t;
          const y = canopyBaseY + (canopyTopY - canopyBaseY) * archHeight + catenarySag;
          return isFrontBack ? [localW, y, dirZ * (localOut + fineFold)] : [dirX * (localOut + fineFold), y, localW];
        }
        const t = (v - 0.80) / 0.20;
        const scallops = isFrontBack ? 6 : 4;
        const scallopDrop = 0.20 + 0.052 * Math.abs(Math.sin(u * Math.PI * scallops));
        const pleat = Math.sin(u * Math.PI * scallops * 2) * 0.020 * t;
        const y = canopyBaseY - t * scallopDrop;
        return isFrontBack ? [s * halfCW, y, dirZ * (halfCD + 0.015 + pleat)] : [dirX * (halfCW + 0.015 + pleat), y, s * halfCD];
      }));
    };
    addVelvetFace(0, 1);
    addVelvetFace(0, -1);
    addVelvetFace(1, 0);
    addVelvetFace(-1, 0);

    // Four corner cinched velvet side-drapes + champagne-gold braided tie-backs & tassels (zero column clipping)
    for (const [px, pz] of postCoords) {
      const sx = Math.sign(px);
      const sz = Math.sign(pz);
      const baseAng = Math.atan2(sz, sx);
      const drapeLen = Math.min(1.56, colH * 0.72);
      velvetGeos.push(makeDrapedSurfaceGeo(12, 16, (u, v) => {
        const ang = (u - 0.5) * 1.15;
        const y = eaveY - 0.04 - v * drapeLen;
        const pinch = 1.0 - 0.50 * Math.exp(-Math.pow((v - 0.64) / 0.20, 2));
        const r = (0.145 + 0.135 * pinch) + Math.sin(u * Math.PI * 5) * 0.016 * pinch;
        return [
          px + sx * 0.025 + Math.cos(baseAng + ang) * r * 0.80,
          y,
          pz + sz * 0.025 + Math.sin(baseAng + ang) * r * 0.80,
        ];
      }));
      const tieY = eaveY - 0.04 - drapeLen * 0.64;
      const tieRing = new THREE.TorusGeometry(0.162, 0.015, 7, 16);
      tieRing.rotateX(Math.PI * 0.5);
      tieRing.translate(px + sx * 0.055, tieY, pz + sz * 0.055);
      const tBall = new THREE.SphereGeometry(0.026, 8, 6);
      tBall.translate(px + sx * 0.19, tieY - 0.03, pz + sz * 0.17);
      const tFringe = new THREE.ConeGeometry(0.030, 0.125, 8);
      tFringe.translate(px + sx * 0.20, tieY - 0.11, pz + sz * 0.18);
      goldGeos.push(tieRing, tBall, tFringe);
    }

    // Center hanging ice-crystal starlight charm
    const cChain = new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6);
    cChain.translate(0, eaveY - 0.11, postZ);
    const cHalo = new THREE.TorusGeometry(0.082, 0.010, 7, 16);
    cHalo.translate(0, eaveY - 0.26, postZ);
    goldGeos.push(cChain, cHalo);
    const cGem = new THREE.OctahedronGeometry(0.052, 0);
    cGem.scale(0.8, 1.35, 0.8);
    cGem.translate(0, eaveY - 0.26, postZ);
    crystalGeos.push(cGem);

    // 4) Pure ornamental crystal-star dome finial (signboard omitted globally; optional side heraldic banner preserved)
    const signFaceMesh = null;
    const topStar = new THREE.OctahedronGeometry(0.072, 0);
    topStar.translate(0, canopyTopY + 0.14, 0);
    crystalGeos.push(topStar);
    const topRing = new THREE.TorusGeometry(0.105, 0.014, 7, 16);
    topRing.translate(0, canopyTopY + 0.14, 0);
    goldGeos.push(topRing);

    let sideBanner = null;
    if (bannerTextureKey) {
      sideBanner = createHeraldicBannerMesh(scope, {
        textureKey: bannerTextureKey,
        width: 0.54,
        height: 1.12,
        hemStyle: 'swallowtail',
        withBrackets: false,
      });
      sideBanner.position.set(-postX - 0.36, eaveY - 0.04, postZ - 0.02);
      sideBanner.rotation.y = 0.22;
      goldGeos.push(makeTubeGeoFromPts([[-postX - 0.04, eaveY, postZ - 0.02], [-postX - 0.64, eaveY, postZ - 0.02]], 0.015, 8, 6));
      root.add(sideBanner);
    }

    // 5) Gilded walnut 3-panel display cabinet + smooth chamfered snow-porcelain marble countertop + back stand
    const cW = W - 0.58;
    const cD = Math.min(0.76, D * 0.41);
    const cZ = postZ - 0.24;
    pushBox(walnutGeos, cW, 0.82, cD, 0, baseH + 0.41, cZ, 0.018);
    pushBox(goldGeos, cW + 0.05, 0.07, cD + 0.05, 0, baseH + 0.035, cZ, 0.01);
    const pStep = cW / 3.2;
    for (let i = -1; i <= 1; i++) {
      const px = i * pStep;
      pushBox(goldGeos, pStep * 0.84, 0.56, 0.025, px, baseH + 0.44, cZ + cD * 0.5 + 0.004, 0.008);
      pushBox(walnutGeos, pStep * 0.74, 0.48, 0.025, px, baseH + 0.44, cZ + cD * 0.5 + 0.010, 0.008);
      const dia = new THREE.OctahedronGeometry(0.052, 0);
      dia.scale(1.0, 1.35, 0.25);
      dia.translate(px, baseH + 0.44, cZ + cD * 0.5 + 0.026);
      goldGeos.push(dia);
    }
    pushBox(porcelainGeos, cW + 0.18, 0.08, cD + 0.16, 0, baseH + 0.86, cZ + 0.02, 0.022);
    const topY = baseH + 0.90;

    pushBox(porcelainGeos, cW - 0.18, 1.50, 0.10, 0, baseH + 0.75, -postZ + 0.06, 0.015);
    [1.06, 1.48].forEach((sy) => {
      pushBox(porcelainGeos, cW - 0.34, 0.044, 0.28, 0, sy, -postZ + 0.21, 0.01);
      pushBox(goldGeos, cW - 0.32, 0.015, 0.29, 0, sy + 0.02, -postZ + 0.21, 0.004);
    });

    // 6) Luxury 3D wares by `waresType` ('patisserie' | 'apothecary' | 'florist' | 'fortune')
    const pushBrassScale = (scX, scZ) => {
      const scBase = new THREE.CylinderGeometry(0.058, 0.105, 0.044, 14);
      scBase.translate(scX, topY + 0.022, scZ);
      const scPost = new THREE.CylinderGeometry(0.014, 0.019, 0.35, 10);
      scPost.translate(scX, topY + 0.205, scZ);
      const scBeam = new THREE.CylinderGeometry(0.008, 0.008, 0.40, 8);
      scBeam.rotateZ(Math.PI * 0.5 + 0.06);
      scBeam.translate(scX, topY + 0.365, scZ);
      const scFin = new THREE.SphereGeometry(0.021, 8, 6);
      scFin.translate(scX, topY + 0.40, scZ);
      goldGeos.push(scBase, scPost, scBeam, scFin);
      for (const dir of [-1, 1]) {
        const px = scX + dir * 0.19;
        const pyTop = topY + 0.365 + dir * 0.012;
        const panY = topY + 0.15 + dir * 0.012;
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          goldGeos.push(makeTubeGeoFromPts([[px, pyTop, scZ], [px + Math.cos(a) * 0.068, panY, scZ + Math.sin(a) * 0.068]], 0.0035, 3, 4));
        }
        const pan = new THREE.CylinderGeometry(0.078, 0.054, 0.018, 14);
        pan.translate(px, panY - 0.005, scZ);
        goldGeos.push(pan);
        const gem = new THREE.OctahedronGeometry(0.030, 0);
        gem.translate(px, panY + 0.022, scZ);
        if (dir < 0) crystalGeos.push(gem);
        else goldGeos.push(gem);
      }
    };

    const pushGlassCloche = (cx, cz, r = 0.205) => {
      const plate = new THREE.CylinderGeometry(r + 0.03, r - 0.01, 0.030, 20);
      plate.translate(cx, topY + 0.015, cz);
      const knob = new THREE.SphereGeometry(0.026, 10, 8);
      knob.translate(cx, topY + 0.25 + r + 0.02, cz);
      goldGeos.push(plate, knob);
      const cyl = new THREE.CylinderGeometry(r, r, 0.21, 20, 1, true);
      cyl.translate(cx, topY + 0.135, cz);
      const dome = new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
      dome.translate(cx, topY + 0.24, cz);
      glassGeos.push(cyl, dome);
    };

    const pushPotionBottle = (bx, sy, bz, colHex) => {
      const liqGeo = scope.geo(new THREE.CylinderGeometry(0.052, 0.060, 0.115, 8));
      liqGeo.translate(bx, sy + 0.082, bz);
      root.add(new THREE.Mesh(liqGeo, scope.mat(new THREE.MeshStandardMaterial({
        color: colHex,
        emissive: new THREE.Color(colHex),
        emissiveIntensity: 0.22,
        roughness: 0.22,
        metalness: 0.08,
      }))));
      const bBody = new THREE.CylinderGeometry(0.062, 0.068, 0.155, 8);
      bBody.translate(bx, sy + 0.102, bz);
      const bNeck = new THREE.CylinderGeometry(0.024, 0.036, 0.056, 8);
      bNeck.translate(bx, sy + 0.205, bz);
      glassGeos.push(bBody, bNeck);
      const cork = new THREE.CylinderGeometry(0.022, 0.018, 0.042, 7);
      cork.translate(bx, sy + 0.248, bz);
      walnutGeos.push(cork);
    };

    const bottlePalette = [0x4cc9f0, 0xe85d75, 0xf2b143, 0x9b72cf, 0x3b82f6, 0xf07167, 0x62d4c2, 0xdca84c];
    if (waresType === 'florist') {
      // Sculpted porcelain urns & rose/hydrangea bouquets + glass eternal-rose cloche
      pushGlassCloche(-0.78, cZ + 0.04, 0.19);
      const roseCore = new THREE.SphereGeometry(0.075, 10, 8);
      roseCore.translate(-0.78, topY + 0.16, cZ + 0.04);
      crystalGeos.push(roseCore);
      const flowerColors = [0xe86b8b, 0x7db8ff, 0xf7d794, 0xb68cf0, 0xf4a4c0];
      const stemMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0x3d7244, roughness: 0.80 }));
      [-0.08, 0.66].forEach((vx, vIdx) => {
        const vase = new THREE.LatheGeometry([
          new THREE.Vector2(0, 0), new THREE.Vector2(0.08, 0), new THREE.Vector2(0.13, 0.12),
          new THREE.Vector2(0.07, 0.22), new THREE.Vector2(0.11, 0.28),
        ], 14);
        vase.translate(vx, topY, cZ + 0.04);
        porcelainGeos.push(vase);
        const foliage = new THREE.Mesh(scope.geo(new THREE.SphereGeometry(0.16, 10, 8)), stemMat);
        foliage.scale.set(1.1, 0.85, 1.0);
        foliage.position.set(vx, topY + 0.34, cZ + 0.04);
        root.add(foliage);
        for (let b = 0; b < 7; b++) {
          const a = (b / 7) * Math.PI * 2;
          const bl = new THREE.Mesh(
            scope.geo(new THREE.SphereGeometry(0.048, 8, 6)),
            scope.mat(new THREE.MeshStandardMaterial({ color: flowerColors[(b + vIdx * 2) % flowerColors.length], roughness: 0.56 }))
          );
          bl.position.set(vx + Math.cos(a) * 0.11, topY + 0.37 + (b % 2) * 0.06, cZ + 0.04 + Math.sin(a) * 0.10);
          root.add(bl);
        }
      });
      [1.06, 1.48].forEach((sy, rIdx) => {
        for (let b = 0; b < 4; b++) {
          const bx = -0.72 + b * 0.48;
          const pot = new THREE.CylinderGeometry(0.075, 0.055, 0.12, 10);
          pot.translate(bx, sy + 0.08, -postZ + 0.21);
          porcelainGeos.push(pot);
          const bloom = new THREE.Mesh(
            scope.geo(new THREE.SphereGeometry(0.09, 8, 7)),
            scope.mat(new THREE.MeshStandardMaterial({ color: flowerColors[(b + rIdx) % flowerColors.length], roughness: 0.60 }))
          );
          bloom.position.set(bx, sy + 0.18, -postZ + 0.21);
          root.add(bloom);
        }
      });
    } else if (waresType === 'fortune') {
      // Crystal divination sphere on gilded claw stand + brass armillary sphere + starlight vials
      const orbStand = new THREE.CylinderGeometry(0.09, 0.13, 0.08, 12);
      orbStand.translate(0, topY + 0.04, cZ + 0.04);
      goldGeos.push(orbStand);
      const orbInner = new THREE.SphereGeometry(0.11, 14, 10);
      orbInner.translate(0, topY + 0.21, cZ + 0.04);
      crystalGeos.push(orbInner);
      const orbOuter = new THREE.SphereGeometry(0.155, 18, 14);
      orbOuter.translate(0, topY + 0.21, cZ + 0.04);
      glassGeos.push(orbOuter);
      // Dual-tone antique brass & dark blued-steel precision mini astrolabe on left
      const armX = -0.76;
      const armZ = cZ + 0.04;
      const mCy = topY + 0.245;
      const miniBrassMat = scope.mat(new THREE.MeshStandardMaterial({
        color: 0xb8964e,
        roughness: 0.26,
        metalness: 0.90,
      }));
      const miniBluedMat = scope.mat(new THREE.MeshStandardMaterial({
        color: 0x232d3f,
        normalMap: ironPbr.normalMap,
        roughnessMap: ironPbr.roughnessMap,
        roughness: 0.30,
        metalness: 0.86,
      }));
      const miniSunMat = scope.mat(new THREE.MeshStandardMaterial({
        color: 0xfce29a,
        emissive: new THREE.Color(0xe8b850),
        emissiveIntensity: 0.52,
        roughness: 0.24,
        metalness: 0.12,
      }));
      const miniBrassGeos = [];
      const miniBluedGeos = [];

      // Stepped dual-tone base plinth + 6 hex perimeter bolts + saddle pedestal
      const mLowerBase = new THREE.CylinderGeometry(0.088, 0.100, 0.024, 18);
      mLowerBase.translate(armX, topY + 0.012, armZ);
      miniBluedGeos.push(mLowerBase);
      const mUpperDeck = new THREE.CylinderGeometry(0.068, 0.076, 0.018, 18);
      mUpperDeck.translate(armX, topY + 0.033, armZ);
      miniBrassGeos.push(mUpperDeck);
      for (let b = 0; b < 6; b++) {
        const ba = (b / 6) * Math.PI * 2;
        const bolt = new THREE.CylinderGeometry(0.0055, 0.0055, 0.010, 6);
        bolt.translate(armX + Math.cos(ba) * 0.081, topY + 0.026, armZ + Math.sin(ba) * 0.081);
        miniBrassGeos.push(bolt);
      }
      const mPedestal = new THREE.CylinderGeometry(0.018, 0.028, 0.052, 12);
      mPedestal.translate(armX, topY + 0.066, armZ);
      miniBluedGeos.push(mPedestal);

      // Curved dark blued-steel U-cradle arm hugging the outer ring
      const mCradleR = 0.156;
      const mCradlePts = [];
      for (let s = 0; s <= 16; s++) {
        const th = Math.PI + (s / 16) * Math.PI;
        mCradlePts.push(new THREE.Vector3(
          armX + Math.cos(th) * mCradleR,
          mCy + Math.sin(th) * mCradleR,
          armZ
        ));
      }
      const mCradleGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mCradlePts), 24, 0.0085, 8, false);
      miniBluedGeos.push(mCradleGeo);
      // Trunnion bearing sleeves & protruding brass axle pins at left/right cradle tips
      [-1, 1].forEach((side) => {
        const sleeve = new THREE.CylinderGeometry(0.013, 0.013, 0.018, 10);
        sleeve.rotateZ(Math.PI * 0.5);
        sleeve.translate(armX + side * mCradleR, mCy, armZ);
        miniBluedGeos.push(sleeve);
        const pin = new THREE.CylinderGeometry(0.0055, 0.0055, 0.036, 8);
        pin.rotateZ(Math.PI * 0.5);
        pin.translate(armX + side * (mCradleR - 0.006), mCy, armZ);
        miniBrassGeos.push(pin);
      });

      // Continuous vertical antique-brass central drive spindle + top finial
      const mSpindle = new THREE.CylinderGeometry(0.0048, 0.0062, 0.345, 10);
      mSpindle.translate(armX, topY + 0.214, armZ);
      const mFinial = new THREE.ConeGeometry(0.010, 0.030, 8);
      mFinial.translate(armX, topY + 0.400, armZ);
      miniBrassGeos.push(mSpindle, mFinial);

      // 3 alternating dual-tone gimbal rings (antique brass -> dark blued steel -> antique brass) + radial ticks
      const mRingSpecs = [
        { r: 0.138, tube: 0.0085, rx: 0.0, ry: 0.0, rz: 0.0, brass: true, ticks: 12 },
        { r: 0.114, tube: 0.0078, rx: 0.42, ry: 0.85, rz: 0.18, brass: false, ticks: 12 },
        { r: 0.090, tube: 0.0068, rx: Math.PI * 0.5 + 0.34, ry: -0.45, rz: 0.28, brass: true, ticks: 8 },
      ];
      for (let ri = 0; ri < mRingSpecs.length; ri++) {
        const rs = mRingSpecs[ri];
        const targetArr = rs.brass ? miniBrassGeos : miniBluedGeos;
        const rGeo = new THREE.TorusGeometry(rs.r, rs.tube, 8, 28);
        rGeo.rotateX(rs.rx);
        rGeo.rotateY(rs.ry);
        rGeo.rotateZ(rs.rz);
        rGeo.translate(armX, mCy, armZ);
        targetArr.push(rGeo);
        for (let t = 0; t < rs.ticks; t++) {
          const ta = (t / rs.ticks) * Math.PI * 2;
          const lug = new THREE.BoxGeometry(0.006, 0.011, 0.006);
          lug.translate(0, rs.r + rs.tube + 0.004, 0);
          lug.rotateZ(ta);
          lug.rotateX(rs.rx);
          lug.rotateY(rs.ry);
          lug.rotateZ(rs.rz);
          lug.translate(armX, mCy, armZ);
          targetArr.push(lug);
        }
      }

      // Dark metallic mini geodesic meridian cage & 2 tiny brass planetary spheres
      for (let ci = 0; ci < 2; ci++) {
        const cRing = new THREE.TorusGeometry(0.036, 0.0028, 6, 16);
        cRing.rotateY(ci * Math.PI * 0.5 + 0.35);
        cRing.rotateX(0.45);
        cRing.translate(armX, mCy, armZ);
        miniBluedGeos.push(cRing);
      }
      const pOrbitA = new THREE.TorusGeometry(0.062, 0.0018, 6, 22);
      pOrbitA.rotateX(Math.PI * 0.5 + 0.22);
      pOrbitA.translate(armX, mCy, armZ);
      miniBluedGeos.push(pOrbitA);
      const pBeadA = new THREE.SphereGeometry(0.0095, 10, 8);
      pBeadA.translate(armX + 0.062, mCy + 0.008, armZ);
      const pBeadB = new THREE.SphereGeometry(0.0075, 10, 8);
      pBeadB.translate(armX - 0.044, mCy - 0.010, armZ + 0.044);
      miniBrassGeos.push(pBeadA, pBeadB);

      addMergedGroupMesh(scope, root, miniBrassGeos, miniBrassMat);
      addMergedGroupMesh(scope, root, miniBluedGeos, miniBluedMat);
      const mSunMesh = new THREE.Mesh(scope.geo(new THREE.SphereGeometry(0.028, 14, 12)), miniSunMat);
      mSunMesh.position.set(armX, mCy, armZ);
      mSunMesh.castShadow = true;
      mSunMesh.receiveShadow = true;
      root.add(mSunMesh);
      // Fanned star-tarot cards on right
      const cardMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.72 }));
      for (let k = -2; k <= 2; k++) {
        const card = new THREE.Mesh(scope.geo(new THREE.BoxGeometry(0.08, 0.008, 0.13)), cardMat);
        card.position.set(0.72 + k * 0.055, topY + 0.006 + Math.abs(k) * 0.002, cZ + 0.06);
        card.rotation.y = -k * 0.18;
        root.add(card);
      }
      [1.06, 1.48].forEach((sy, rIdx) => {
        for (let b = 0; b < 4; b++) {
          pushPotionBottle(-0.72 + b * 0.48, sy, -postZ + 0.21, bottlePalette[(rIdx * 4 + b) % bottlePalette.length]);
        }
      });
    } else if (waresType === 'apothecary') {
      pushBrassScale(0.0, cZ + 0.04);
      pushGlassCloche(-0.78, cZ + 0.04, 0.19);
      const herbGem = new THREE.OctahedronGeometry(0.08, 0);
      herbGem.scale(0.85, 1.45, 0.85);
      herbGem.translate(-0.78, topY + 0.15, cZ + 0.04);
      crystalGeos.push(herbGem);
      for (let b = 0; b < 3; b++) {
        pushPotionBottle(0.54 + b * 0.20, topY, cZ + 0.04, bottlePalette[b]);
      }
      [1.06, 1.48].forEach((sy, rIdx) => {
        for (let b = 0; b < 4; b++) {
          pushPotionBottle(-0.72 + b * 0.48, sy, -postZ + 0.21, bottlePalette[(rIdx * 4 + b) % bottlePalette.length]);
        }
      });
    } else {
      // Default 'patisserie': blown-glass cake cloche + 2-tier cake, antique brass balance scale, 3-tier tea pastry tower & corked jam jars
      pushGlassCloche(-0.76, cZ + 0.04, 0.205);
      const creamMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xfff7ec, roughness: 0.45 }));
      const berryMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xe9a6b4, roughness: 0.48 }));
      const c1 = new THREE.Mesh(scope.geo(new THREE.CylinderGeometry(0.145, 0.15, 0.082, 18)), creamMat);
      c1.position.set(-0.76, topY + 0.072, cZ + 0.04);
      const c2 = new THREE.Mesh(scope.geo(new THREE.CylinderGeometry(0.098, 0.102, 0.070, 18)), berryMat);
      c2.position.set(-0.76, topY + 0.146, cZ + 0.04);
      root.add(c1, c2);

      pushBrassScale(0.02, cZ + 0.05);

      // 3-tier porcelain & gold afternoon tea stand
      const tierX = 0.76;
      const tierZ = cZ + 0.04;
      const tierStem = new THREE.CylinderGeometry(0.012, 0.016, 0.50, 8);
      tierStem.translate(tierX, topY + 0.25, tierZ);
      const tierRing = new THREE.TorusGeometry(0.034, 0.007, 7, 14);
      tierRing.translate(tierX, topY + 0.53, tierZ);
      goldGeos.push(tierStem, tierRing);
      const pastryGoldMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.52 }));
      const treatMats = [berryMat, pastryGoldMat, iceCrystalMat, creamMat];
      [{ y: 0.06, r: 0.21, n: 6 }, { y: 0.23, r: 0.16, n: 5 }, { y: 0.38, r: 0.115, n: 3 }].forEach((sp, ti) => {
        const disc = new THREE.CylinderGeometry(sp.r, sp.r * 0.84, 0.020, 18);
        disc.translate(tierX, topY + sp.y, tierZ);
        porcelainGeos.push(disc);
        const rim = new THREE.TorusGeometry(sp.r, 0.007, 6, 18);
        rim.rotateX(Math.PI * 0.5);
        rim.translate(tierX, topY + sp.y + 0.008, tierZ);
        goldGeos.push(rim);
        for (let k = 0; k < sp.n; k++) {
          const a = (k / sp.n) * Math.PI * 2 + ti * 0.5;
          const treat = new THREE.Mesh(scope.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.030, 10)), treatMats[(k + ti) % treatMats.length]);
          treat.position.set(tierX + Math.cos(a) * (sp.r * 0.56), topY + sp.y + 0.024, tierZ + Math.sin(a) * (sp.r * 0.56));
          root.add(treat);
        }
      });

      [1.06, 1.48].forEach((sy, rIdx) => {
        for (let b = 0; b < 4; b++) {
          pushPotionBottle(-0.72 + b * 0.48, sy, -postZ + 0.21, bottlePalette[(rIdx * 4 + b) % bottlePalette.length]);
        }
      });
    }

    addMergedGroupMesh(scope, root, porcelainGeos, porcelainMat);
    addMergedGroupMesh(scope, root, goldGeos, goldMat);
    addMergedGroupMesh(scope, root, ironGeos, ironMat);
    addMergedGroupMesh(scope, root, walnutGeos, walnutMat);
    addMergedGroupMesh(scope, root, crystalGeos, iceCrystalMat);
    addMergedGroupMesh(scope, root, velvetGeos, velvetMat);
    addMergedGroupMesh(scope, root, glassGeos, glassMat, false, false);

    // 7) Hanging hexagonal gold carriage lanterns
    const lanL = buildStallHangingLantern(scope, { style: 'B', metalMat: goldMat, glowColor: 0xffe0a0, withLight, lightIntensity: 1.40 });
    lanL.group.position.set(-W * 0.32, eaveY - 0.04, postZ + 0.16);
    const lanR = buildStallHangingLantern(scope, { style: 'B', metalMat: goldMat, glowColor: 0xffe0a0, withLight: false });
    lanR.group.position.set(W * 0.32, eaveY - 0.04, postZ + 0.16);
    root.add(lanL.group, lanR.group);
    const lanterns = [lanL, lanR];

    if (withShadow) {
      root.add(createContactShadowDecal(scope, W + 0.90, D + 0.90, 0.40, 'rect'));
    }

    if (scale !== 1.0) root.scale.setScalar(scale);

    function update(elapsed = 0, env = null) {
      const tw = resolveTimeWeights(env);
      const nightBoost = 0.84 + tw.dusk * 0.26 + tw.night * 0.36;
      for (let i = 0; i < lanterns.length; i++) {
        const pulse = (0.94 + 0.06 * Math.sin(elapsed * 2.3 + i * 1.9)) * nightBoost;
        lanterns[i].coreMat.emissiveIntensity = Math.min(1.42, 1.10 * pulse);
        if (lanterns[i].light) lanterns[i].light.intensity = 1.40 * pulse;
      }
      if (sideBanner && typeof sideBanner.update === 'function') {
        sideBanner.update(elapsed, env);
      }
    }

    return attachHelperApi(root, {
      lanterns,
      signFaceMesh,
      sideBanner,
      update,
    }, () => scope.dispose());
  }

  /**
   * 16c. Plan C — Wayfarer Twin-Wheel Wooden Wagon & Raw-Linen Canopy Stall (`createArtisanWagonStall`)
   * Authentic twin 12-spoke iron-rimmed oak wheels (strictly y=0 grounded), through-axle & push handles,
   * iron-shod support legs, rope-lashed rustic A-frame canopy, catenary-draped raw linen tarp (`tarpColor` +
   * stitched hem `accentColor`, ZERO candy stripes!), guy-ropes & stakes, iron-chain hanging wooden signboard
   * (`signTextureKey`), tilted slatted crates across 4 wares presets (`produce`|`scrolls`|`herbs`|`florist`),
   * hammered copper kettle / jugs & wrought-iron oil lantern!
   */
  function createArtisanWagonStall(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      width = 2.8,
      depth = 1.6,
      tarpColor = 0xeae0cc,
      accentColor = 0x9e3b33,
      waresType = 'produce', // 'produce' | 'scrolls' | 'herbs' | 'florist'
      signTextureKey = null,
      bannerTextureKey = '',
      scale = 1.0,
      withLight = false,
      withShadow = true,
    } = opts;

    const root = new THREE.Group();
    const bedW = Math.max(2.0, (Number(width) || 2.8) * 0.90);
    const bedD = Math.max(1.2, (Number(depth) || 1.6) * 0.92);
    const wheelR = 0.56;
    const axleY = wheelR; // exact iron tire bottom y = 0.000!
    const bedBaseY = 0.62;
    const poleX = bedW * 0.5 - 0.08;
    const poleZ = bedD * 0.5 - 0.08;
    const eaveY = 2.26;
    const ridgeY = 2.98;

    const darkWoodPbr = resolveWoodPbr('dark');
    const warmWoodPbr = resolveWoodPbr('warm');
    const ironPbr = resolveIronPbr();
    const tarpTex = getStallLinenTarpTex(tarpColor, accentColor);

    const oakMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0x5a3a24,
      map: darkWoodPbr.map,
      normalMap: darkWoodPbr.normalMap,
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughnessMap: darkWoodPbr.roughnessMap,
      roughness: 0.80,
      metalness: 0.04,
    }));
    const cartWoodMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0x7b5839,
      map: warmWoodPbr.map,
      normalMap: warmWoodPbr.normalMap,
      normalScale: new THREE.Vector2(0.78, 0.78),
      roughnessMap: warmWoodPbr.roughnessMap,
      roughness: 0.84,
      metalness: 0.03,
    }));
    const plankLightMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xa27b52,
      map: warmWoodPbr.map,
      normalMap: warmWoodPbr.normalMap,
      normalScale: new THREE.Vector2(0.60, 0.60),
      roughness: 0.76,
      metalness: 0.03,
    }));
    const ironMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0x262c36,
      normalMap: ironPbr.normalMap,
      roughnessMap: ironPbr.roughnessMap,
      roughness: 0.40,
      metalness: 0.86,
    }));
    const bronzeMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xb88644, roughness: 0.32, metalness: 0.84 }));
    const copperMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xc87446, roughness: 0.28, metalness: 0.88 }));
    const ropeMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xbfa274, roughness: 0.92 }));
    const terracottaMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0x9e5136, roughness: 0.76, metalness: 0.04 }));
    const tarpMat = scope.mat(new THREE.MeshStandardMaterial({
      color: tarpTex ? 0xffffff : tarpColor,
      map: tarpTex,
      normalMap: worldTex?.normals?.tapestry || null,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughness: 0.90,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }));

    const oakGeos = [];
    const cartWoodGeos = [];
    const lightWoodGeos = [];
    const ironGeos = [];
    const bronzeGeos = [];
    const copperGeos = [];
    const ropeGeos = [];
    const terracottaGeos = [];
    const tarpGeos = [];

    const pushBox = (arr, bw, bh, bd, x, y, z, bev = 0.012, rx = 0, ry = 0, rz = 0) => {
      const g = makeChamferBoxGeo(bw, bh, bd, bev);
      if (rx) g.rotateX(rx);
      if (ry) g.rotateY(ry);
      if (rz) g.rotateZ(rz);
      g.translate(x, y, z);
      arr.push(g);
    };

    // 1) Twin 12-spoke iron-rimmed oak wagon wheels (exact y = 0.000 bottom contact!)
    const pushSpokedWheel = (wx, wy, wz) => {
      const tire = new THREE.TorusGeometry(wheelR - 0.015, 0.015, 8, 32);
      tire.translate(wx, wy, wz);
      ironGeos.push(tire);
      const rim = new THREE.TorusGeometry(wheelR - 0.056, 0.036, 8, 32);
      rim.scale(1, 1, 1.32);
      rim.translate(wx, wy, wz);
      cartWoodGeos.push(rim);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const spoke = new THREE.CylinderGeometry(0.015, 0.021, wheelR - 0.14, 7);
        const midR = 0.09 + (wheelR - 0.14) * 0.5;
        spoke.rotateZ(a - Math.PI * 0.5);
        spoke.translate(wx + Math.cos(a) * midR, wy + Math.sin(a) * midR, wz);
        cartWoodGeos.push(spoke);
      }
      const hub = new THREE.CylinderGeometry(0.105, 0.115, 0.22, 12);
      hub.rotateX(Math.PI * 0.5);
      hub.translate(wx, wy, wz);
      oakGeos.push(hub);
      for (const hz of [-0.08, 0.08]) {
        const band = new THREE.TorusGeometry(0.112, 0.012, 7, 14);
        band.translate(wx, wy, wz + hz);
        ironGeos.push(band);
      }
      const pin = new THREE.BoxGeometry(0.022, 0.07, 0.022);
      pin.translate(wx, wy, wz + (wz > 0 ? 0.132 : -0.132));
      ironGeos.push(pin);
    };

    const wheelX = -bedW * 0.135;
    const wheelZ = bedD * 0.5 + 0.15;
    pushSpokedWheel(wheelX, axleY, wheelZ);
    pushSpokedWheel(wheelX, axleY, -wheelZ);

    const axle = new THREE.CylinderGeometry(0.056, 0.056, bedD + 0.56, 10);
    axle.rotateX(Math.PI * 0.5);
    axle.translate(wheelX, axleY, 0);
    oakGeos.push(axle);

    // Iron-shod right-side support legs + knee braces (strictly y = 0.000) + curved push handles
    const legX = bedW * 0.5 - 0.25;
    for (const lz of [-bedD * 0.40, bedD * 0.40]) {
      pushBox(oakGeos, 0.105, bedBaseY + 0.02, 0.105, legX, (bedBaseY + 0.02) * 0.5, lz, 0.012);
      pushBox(ironGeos, 0.12, 0.07, 0.12, legX, 0.035, lz, 0.008);
      const strut = makeKneeBraceGeo(0.30, 0.30, 0.062);
      strut.scale(-1, 1, 1);
      strut.translate(legX - 0.04, bedBaseY, lz);
      oakGeos.push(strut);
    }
    for (const hz of [-bedD * 0.36, bedD * 0.36]) {
      cartWoodGeos.push(makeTubeGeoFromPts([
        [bedW * 0.5 - 0.08, bedBaseY + 0.10, hz],
        [bedW * 0.5 + 0.40, bedBaseY + 0.16, hz],
        [bedW * 0.5 + 0.84, bedBaseY + 0.30, hz * 0.86],
      ], 0.035, 12, 7));
    }
    const gripBar = new THREE.CylinderGeometry(0.025, 0.025, bedD * 0.68, 9);
    gripBar.rotateX(Math.PI * 0.5);
    gripBar.translate(bedW * 0.5 + 0.75, bedBaseY + 0.28, 0);
    lightWoodGeos.push(gripBar);

    // 2) Wagon chassis + perimeter side boards + forged-iron corner plates + fold-out front shelf (clears wheel!)
    pushBox(oakGeos, bedW, 0.11, bedD, 0, bedBaseY + 0.055, 0, 0.015);
    const sideH = 0.44;
    pushBox(cartWoodGeos, bedW, sideH, 0.075, 0, bedBaseY + 0.11 + sideH * 0.5, -bedD * 0.5 + 0.038, 0.012);
    pushBox(cartWoodGeos, bedW, 0.30, 0.075, 0, bedBaseY + 0.11 + 0.15, bedD * 0.5 - 0.038, 0.012);
    pushBox(cartWoodGeos, 0.075, sideH, bedD, -bedW * 0.5 + 0.038, bedBaseY + 0.11 + sideH * 0.5, 0, 0.012);
    pushBox(cartWoodGeos, 0.075, sideH, bedD, bedW * 0.5 - 0.038, bedBaseY + 0.11 + sideH * 0.5, 0, 0.012);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      pushBox(ironGeos, 0.12, 0.32, 0.12, sx * (bedW * 0.5 - 0.04), bedBaseY + 0.28, sz * (bedD * 0.5 - 0.04), 0.008);
    }

    const shelfW = Math.max(0.68, bedW * 0.32);
    const shelfX = Math.max(wheelX + wheelR + 0.11 + shelfW * 0.5, bedW * 0.28);
    pushBox(lightWoodGeos, shelfW, 0.048, 0.32, shelfX, bedBaseY + 0.39, bedD * 0.5 + 0.15, 0.01);
    for (const bx of [shelfX - shelfW * 0.34, shelfX + shelfW * 0.34]) {
      const br = makeCarvedCorbelGeo(0.22, 0.20, 0.044);
      br.rotateY(-Math.PI * 0.5);
      br.translate(bx, bedBaseY + 0.37, bedD * 0.5);
      oakGeos.push(br);
    }
    const shelfTopY = bedBaseY + 0.415;

    // 3) Rope-lashed rustic round-log A-frame canopy skeleton + guy-ropes & stakes
    for (const [px, pz] of [[-poleX, poleZ], [poleX, poleZ], [-poleX, -poleZ], [poleX, -poleZ]]) {
      const pole = new THREE.CylinderGeometry(0.042, 0.050, eaveY - bedBaseY + 0.06, 9);
      pole.translate(px, bedBaseY + (eaveY - bedBaseY) * 0.5, pz);
      cartWoodGeos.push(pole);
      const knot = new THREE.TorusGeometry(0.054, 0.015, 7, 12);
      knot.rotateX(Math.PI * 0.35);
      knot.translate(px, eaveY, pz + Math.sign(pz) * 0.06);
      ropeGeos.push(knot);
    }
    for (const px of [-poleX, poleX]) {
      cartWoodGeos.push(makeTubeGeoFromPts([[px, eaveY - 0.08, poleZ + 0.22], [px, ridgeY + 0.14, -0.14]], 0.035, 8, 7));
      cartWoodGeos.push(makeTubeGeoFromPts([[px, eaveY - 0.08, -poleZ - 0.22], [px, ridgeY + 0.14, 0.14]], 0.035, 8, 7));
      const lash = new THREE.TorusGeometry(0.056, 0.018, 7, 12);
      lash.rotateY(Math.PI * 0.5);
      lash.translate(px, ridgeY, 0);
      ropeGeos.push(lash);
    }
    const ridgePole = new THREE.CylinderGeometry(0.040, 0.042, bedW + 0.66, 9);
    ridgePole.rotateZ(Math.PI * 0.5);
    ridgePole.translate(0, ridgeY + 0.02, 0);
    const frontBar = new THREE.CylinderGeometry(0.032, 0.034, bedW + 0.56, 9);
    frontBar.rotateZ(Math.PI * 0.5);
    frontBar.translate(0, eaveY, poleZ + 0.16);
    const backBar = new THREE.CylinderGeometry(0.032, 0.034, bedW + 0.56, 9);
    backBar.rotateZ(Math.PI * 0.5);
    backBar.translate(0, eaveY, -poleZ - 0.16);
    cartWoodGeos.push(ridgePole, frontBar, backBar);

    // 4) True 3D catenary-draped unbleached cross-woven linen canvas tarp + guy-ropes & ground stakes
    const tarpW = bedW + 0.62;
    for (const sideZ of [-1, 1]) {
      tarpGeos.push(makeDrapedSurfaceGeo(30, 18, (u, v) => {
        const x = (u - 0.5) * tarpW;
        if (v <= 0.80) {
          const t = v / 0.80;
          const baseY = ridgeY + 0.04 + (eaveY - ridgeY - 0.04) * t;
          const z = sideZ * (t * (poleZ + 0.24));
          const spanSag = -0.10 * Math.sin(u * Math.PI) * Math.sin(t * Math.PI);
          const crossFold = Math.sin(u * Math.PI * 7 + sideZ) * 0.014 * Math.sin(t * Math.PI);
          return [x, baseY + spanSag + crossFold, z];
        }
        const t = (v - 0.80) / 0.20;
        const drop = 0.23 + 0.028 * Math.sin(u * Math.PI * 5);
        const flutter = Math.sin(u * Math.PI * 6 + sideZ * 0.8) * 0.024 * t;
        const z = sideZ * (poleZ + 0.24 + t * 0.12 + flutter);
        return [x, eaveY - t * drop, z];
      }));
    }
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const cornerX = sx * (tarpW * 0.5 - 0.04);
      const cornerY = eaveY - 0.02;
      const cornerZ = sz * (poleZ + 0.24);
      const grommet = new THREE.TorusGeometry(0.022, 0.006, 6, 10);
      grommet.translate(cornerX, cornerY, cornerZ);
      bronzeGeos.push(grommet);
      const stakeX = sx * (tarpW * 0.5 + 0.24);
      const stakeZ = sz * (poleZ + 0.52);
      const stake = new THREE.CylinderGeometry(0.024, 0.018, 0.22, 7);
      stake.rotateZ(sx * 0.22);
      stake.rotateX(-sz * 0.22);
      stake.translate(stakeX, 0.095, stakeZ);
      oakGeos.push(stake);
      ropeGeos.push(makeTubeGeoFromPts([
        [cornerX, cornerY, cornerZ],
        [(cornerX + stakeX) * 0.5, cornerY * 0.48, (cornerZ + stakeZ) * 0.5],
        [stakeX, 0.14, stakeZ],
      ], 0.009, 10, 5));
    }

    // 5) Signboard omitted globally (zero text/plaques in 3D world; optional side heraldic banner preserved)
    const signGroup = new THREE.Group();
    signGroup.visible = false;

    let sideBanner = null;
    if (bannerTextureKey) {
      sideBanner = createHeraldicBannerMesh(scope, {
        textureKey: bannerTextureKey,
        width: 0.46,
        height: 1.16,
        hemStyle: 'pointed',
        withBrackets: false,
      });
      sideBanner.position.set(poleX + 0.34, eaveY - 0.04, -poleZ);
      sideBanner.rotation.y = -0.24;
      cartWoodGeos.push(makeTubeGeoFromPts([[poleX, eaveY + 0.02, -poleZ], [poleX + 0.56, eaveY + 0.02, -poleZ]], 0.018, 6, 6));
      root.add(sideBanner);
    }

    // 6) Rear/front riser beams + 3 tilted slatted wooden display crates + fold-out shelf wares + hanging eave bundles
    const deckY = bedBaseY + 0.14;
    pushBox(oakGeos, bedW - 0.24, 0.24, 0.16, 0, deckY + 0.10, -0.02, 0.01);
    pushBox(oakGeos, bedW - 0.24, 0.10, 0.14, 0, deckY + 0.03, 0.34, 0.01);

    const buildCrateGroup = (kx, ky, kz, tiltX = 0.27) => {
      const cg = new THREE.Group();
      cg.position.set(kx, ky, kz);
      cg.rotation.x = tiltX;
      const cw = Math.min(0.58, (bedW - 0.42) / 3.2);
      const ch = 0.24;
      const cd = Math.min(0.46, bedD * 0.31);
      const cOak = [];
      const cLight = [];
      pushBox(cLight, cw, 0.024, cd, 0, 0.012, 0, 0.005);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        pushBox(cOak, 0.034, ch, 0.034, sx * (cw * 0.5 - 0.02), ch * 0.5, sz * (cd * 0.5 - 0.02), 0.005);
      }
      for (const sy of [0.075, 0.185]) {
        pushBox(cLight, cw, 0.066, 0.02, 0, sy, cd * 0.5 - 0.01, 0.004);
        pushBox(cLight, cw, 0.066, 0.02, 0, sy, -cd * 0.5 + 0.01, 0.004);
        pushBox(cLight, 0.02, 0.066, cd, -cw * 0.5 + 0.01, sy, 0, 0.004);
        pushBox(cLight, 0.02, 0.066, cd, cw * 0.5 - 0.01, sy, 0, 0.004);
      }
      addMergedGroupMesh(scope, cg, cOak, oakMat);
      addMergedGroupMesh(scope, cg, cLight, plankLightMat);
      root.add(cg);
      return cg;
    };

    const crateXStep = Math.min(0.68, (bedW - 0.46) / 3.0);
    const crate1 = buildCrateGroup(-crateXStep, deckY + 0.17, 0.17, 0.27);
    const crate2 = buildCrateGroup(0, deckY + 0.18, 0.17, 0.27);
    const crate3 = buildCrateGroup(crateXStep, deckY + 0.18, 0.16, 0.25);

    const wheatMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xd9b252, roughness: 0.84 }));
    const herbGreenMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0x557542, roughness: 0.86 }));
    const herbLavMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0x765c96, roughness: 0.86 }));
    const parchmentMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xf4e7c8, roughness: 0.82 }));
    const accentBandMat = scope.mat(new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.68 }));

    if (waresType === 'scrolls') {
      // Ribbon-tied parchment scrolls & wax-sealed map tubes in all 3 crates + tall map rolls at rear
      [crate1, crate2, crate3].forEach((cg, ci) => {
        const scrollGeos = [];
        const ribGeos = [];
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 4; c++) {
            const sc = new THREE.CylinderGeometry(0.032, 0.032, 0.34, 9);
            sc.rotateX(Math.PI * 0.5);
            sc.translate(-0.15 + c * 0.10, 0.08 + r * 0.068, 0);
            scrollGeos.push(sc);
            const rib = new THREE.TorusGeometry(0.034, 0.006, 6, 10);
            rib.translate(-0.15 + c * 0.10, 0.08 + r * 0.068, (ci - 1) * 0.03);
            ribGeos.push(rib);
          }
        }
        addMergedGroupMesh(scope, cg, scrollGeos, parchmentMat);
        addMergedGroupMesh(scope, cg, ribGeos, accentBandMat);
      });
      // Rear tall rolled star-maps in wooden cylinder caddy
      const caddy = new THREE.CylinderGeometry(0.18, 0.16, 0.42, 14);
      caddy.translate(-0.46, deckY + 0.21, -0.34);
      oakGeos.push(caddy);
      const mapGeos = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const tube = new THREE.CylinderGeometry(0.034, 0.034, 0.66, 9);
        tube.rotateZ((i - 2.5) * 0.05);
        tube.translate(-0.46 + Math.cos(a) * 0.08, deckY + 0.38, -0.34 + Math.sin(a) * 0.08);
        mapGeos.push(tube);
      }
      addMergedGroupMesh(scope, root, mapGeos, parchmentMat);
      // Leather codex & brass inkwell on fold-out shelf
      pushBox(oakGeos, 0.24, 0.048, 0.18, shelfX - 0.14, shelfTopY + 0.024, bedD * 0.5 + 0.15, 0.008);
      const ink = new THREE.CylinderGeometry(0.032, 0.042, 0.065, 10);
      ink.translate(shelfX + 0.10, shelfTopY + 0.032, bedD * 0.5 + 0.15);
      bronzeGeos.push(ink);
    } else if (waresType === 'herbs' || waresType === 'florist') {
      const isFlorist = waresType === 'florist';
      const bloomCols = isFlorist ? [0xe86b8b, 0x86c5ff, 0xf7d794, 0xb68cf0] : [0x765c96, 0x557542, 0xc99c3c, 0x4b7a52];
      [crate1, crate2, crate3].forEach((cg, ci) => {
        const stemGeos = [];
        const flowerGeos = [];
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 3; c++) {
            const x = -0.14 + c * 0.14;
            const z = -0.07 + r * 0.14;
            const pot = new THREE.CylinderGeometry(0.052, 0.038, 0.095, 9);
            pot.translate(x, 0.075, z);
            stemGeos.push(pot);
            const fl = new THREE.SphereGeometry(0.064, 8, 7);
            fl.scale(1.1, 0.85, 1.0);
            fl.translate(x, 0.145, z);
            flowerGeos.push(fl);
          }
        }
        addMergedGroupMesh(scope, cg, stemGeos, isFlorist ? terracottaMat : herbGreenMat);
        addMergedGroupMesh(scope, cg, flowerGeos, scope.mat(new THREE.MeshStandardMaterial({ color: bloomCols[ci % bloomCols.length], roughness: 0.72 })));
      });
      // Rear tall herb/flower sheaves
      [-0.68, -0.22, 0.24].forEach((wx, idx) => {
        const sheaf = new THREE.CylinderGeometry(0.125, 0.095, 0.62, 10);
        sheaf.rotateZ((idx - 1) * 0.08);
        sheaf.translate(wx, deckY + 0.31, -0.34);
        const sMesh = new THREE.Mesh(scope.geo(sheaf), idx === 1 ? herbLavMat : herbGreenMat);
        sMesh.castShadow = true;
        root.add(sMesh);
      });
    } else {
      // Default 'produce': apples, golden loaves, carrots with leafy tops & wheat sheaves
      const appleRedMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xb82824, roughness: 0.34, metalness: 0.04 }));
      const breadMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xc58038, roughness: 0.78 }));
      const carrotMat = scope.mat(new THREE.MeshStandardMaterial({ color: 0xd86622, roughness: 0.68 }));

      const appleGeos = [];
      for (let row = 0; row < 2; row++) {
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 4; c++) {
            const ap = new THREE.SphereGeometry(0.054, 8, 7);
            ap.scale(1.0, 0.88, 1.0);
            ap.translate(-0.16 + c * 0.108 + row * 0.018, 0.085 + row * 0.078, -0.10 + r * 0.10);
            appleGeos.push(ap);
          }
        }
      }
      addMergedGroupMesh(scope, crate1, appleGeos, appleRedMat);

      const loafGeos = [];
      for (let i = 0; i < 6; i++) {
        const br = new THREE.SphereGeometry(0.082, 10, 8);
        br.scale(1.12, 0.65, 0.96);
        br.translate(-0.15 + (i % 3) * 0.15, 0.095 + Math.floor(i / 3) * 0.062, -0.065 + Math.floor(i / 3) * 0.13);
        loafGeos.push(br);
      }
      addMergedGroupMesh(scope, crate2, loafGeos, breadMat);

      const carrotGeos = [];
      const leafGeos = [];
      for (let i = 0; i < 8; i++) {
        const cx = -0.15 + (i % 4) * 0.10;
        const cy = 0.105 + Math.floor(i / 4) * 0.052;
        const cz = -0.04 + Math.floor(i / 4) * 0.095;
        const car = new THREE.ConeGeometry(0.026, 0.20, 7);
        car.rotateX(Math.PI * 0.48);
        car.rotateZ((i - 3.5) * 0.12);
        car.translate(cx, cy, cz);
        carrotGeos.push(car);
        const lf = new THREE.ConeGeometry(0.024, 0.065, 5);
        lf.rotateX(-Math.PI * 0.5);
        lf.translate(cx, cy, cz - 0.11);
        leafGeos.push(lf);
      }
      addMergedGroupMesh(scope, crate3, carrotGeos, carrotMat);
      addMergedGroupMesh(scope, crate3, leafGeos, herbGreenMat);

      // Rear upright golden wheat sheaves
      const sheafGeos = [];
      [-0.72, -0.28, 0.16].forEach((wx, idx) => {
        const bot = new THREE.CylinderGeometry(0.072, 0.115, 0.34, 10);
        bot.translate(0, 0.17, 0);
        const top = new THREE.CylinderGeometry(0.140, 0.072, 0.36, 10);
        top.translate(0, 0.49, 0);
        const ang = (idx - 1) * 0.10;
        bot.rotateZ(ang); top.rotateZ(ang);
        bot.translate(wx, deckY + 0.02, -0.34);
        top.translate(wx, deckY + 0.02, -0.34);
        sheafGeos.push(bot, top);
        const tie = new THREE.TorusGeometry(0.080, 0.014, 6, 12);
        tie.rotateX(Math.PI * 0.5);
        tie.translate(wx, deckY + 0.34, -0.34);
        ropeGeos.push(tie);
      });
      addMergedGroupMesh(scope, root, sheafGeos, wheatMat);
    }

    // Hammered copper kettle + terracotta jugs on front fold-out shelf
    const kPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.090, 0), new THREE.Vector2(0.110, 0.07),
      new THREE.Vector2(0.082, 0.155), new THREE.Vector2(0.052, 0.185), new THREE.Vector2(0.065, 0.205), new THREE.Vector2(0, 0.215),
    ];
    const kX = shelfX - shelfW * 0.24;
    const kZ = bedD * 0.5 + 0.15;
    const kettleBody = new THREE.LatheGeometry(kPts, 14);
    kettleBody.translate(kX, shelfTopY, kZ);
    copperGeos.push(kettleBody);
    copperGeos.push(makeTubeGeoFromPts([[kX + 0.075, shelfTopY + 0.08, kZ], [kX + 0.15, shelfTopY + 0.14, kZ], [kX + 0.18, shelfTopY + 0.20, kZ]], 0.013, 8, 6));
    ironGeos.push(makeTubeGeoFromPts([[kX - 0.068, shelfTopY + 0.155, kZ], [kX, shelfTopY + 0.28, kZ], [kX + 0.068, shelfTopY + 0.155, kZ]], 0.009, 10, 5));

    [shelfX + shelfW * 0.12, shelfX + shelfW * 0.32].forEach((px, idx) => {
      const s = idx === 0 ? 0.96 : 0.78;
      const jug = new THREE.LatheGeometry([
        new THREE.Vector2(0, 0), new THREE.Vector2(0.058, 0), new THREE.Vector2(0.082, 0.088),
        new THREE.Vector2(0.034, 0.195), new THREE.Vector2(0.046, 0.235),
      ], 12);
      jug.scale(s, s, s);
      jug.translate(px, shelfTopY, kZ);
      terracottaGeos.push(jug);
    });

    // Hanging dried herb bundles under front eave bar
    const hangMats = [herbLavMat, herbGreenMat, wheatMat, herbGreenMat];
    [-0.74, -0.28, 0.18, 0.62].forEach((hx, idx) => {
      const cord = new THREE.CylinderGeometry(0.005, 0.005, 0.14, 5);
      cord.translate(hx, eaveY - 0.09, poleZ + 0.14);
      ropeGeos.push(cord);
      const tie = new THREE.TorusGeometry(0.030, 0.008, 6, 10);
      tie.rotateX(Math.PI * 0.5);
      tie.translate(hx, eaveY - 0.18, poleZ + 0.14);
      ropeGeos.push(tie);
      const stems = new THREE.Mesh(scope.geo(new THREE.CylinderGeometry(0.022, 0.052, 0.23, 8)), hangMats[idx % hangMats.length]);
      stems.position.set(hx, eaveY - 0.26, poleZ + 0.14);
      stems.castShadow = true;
      root.add(stems);
    });

    addMergedGroupMesh(scope, root, oakGeos, oakMat);
    addMergedGroupMesh(scope, root, cartWoodGeos, cartWoodMat);
    addMergedGroupMesh(scope, root, lightWoodGeos, plankLightMat);
    addMergedGroupMesh(scope, root, ironGeos, ironMat);
    addMergedGroupMesh(scope, root, bronzeGeos, bronzeMat);
    addMergedGroupMesh(scope, root, copperGeos, copperMat);
    addMergedGroupMesh(scope, root, ropeGeos, ropeMat);
    addMergedGroupMesh(scope, root, terracottaGeos, terracottaMat);
    addMergedGroupMesh(scope, root, tarpGeos, tarpMat);

    // 7) Hanging wrought-iron oil cage lantern on front-right eave
    const lanR = buildStallHangingLantern(scope, { style: 'C', metalMat: ironMat, glowColor: 0xffab48, withLight, lightIntensity: 1.40 });
    lanR.group.position.set(poleX - 0.08, eaveY - 0.02, poleZ + 0.24);
    root.add(lanR.group);
    const lanterns = [lanR];

    if (withShadow) {
      root.add(createContactShadowDecal(scope, bedW + 1.15, bedD + 0.95, 0.42, 'rect'));
    }

    if (scale !== 1.0) root.scale.setScalar(scale);

    function update(elapsed = 0, env = null) {
      const tw = resolveTimeWeights(env);
      const nightBoost = 0.84 + tw.dusk * 0.28 + tw.night * 0.36;
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.25;
      signGroup.rotation.z = Math.sin(elapsed * 1.5 + root.position.x) * (0.018 + wind * 0.036);
      const pulse = (0.94 + 0.06 * Math.sin(elapsed * 2.6)) * nightBoost;
      lanR.coreMat.emissiveIntensity = Math.min(1.42, 1.12 * pulse);
      if (lanR.light) lanR.light.intensity = 1.40 * pulse;
      if (sideBanner && typeof sideBanner.update === 'function') {
        sideBanner.update(elapsed, env);
      }
    }

    return attachHelperApi(root, {
      lanterns,
      signGroup,
      sideBanner,
      update,
    }, () => scope.dispose());
  }


  // =========================================================================
  // 20. Genshin Impact / Fontaine-Inspired Fantasy Script Calligraphy Engine
  //     Renders authentic, graceful non-CJK / non-Latin fantasy glyphs with
  //     pure Canvas2D vector calligraphy strokes (ZERO fillText / strokeText!),
  //     diamond serif finials, arcane dividers, and optional crimson/sapphire
  //     wax seals for books, letters, notice boards, blackboards, maps & steles.
  // =========================================================================
  const FANTASY_GLYPH_STROKES = Object.freeze([
    // 20 curated Fontaine / Teyvat-style geometric calligraphic runes in normalized [0..1] x [0..1] box
    [[[0.18, 0.88], [0.50, 0.08], [0.82, 0.88]], [[0.28, 0.56], [0.72, 0.56]], [[0.50, 0.02], [0.50, 0.14]]],
    [[[0.20, 0.16], [0.20, 0.86]], [[0.20, 0.18], [0.76, 0.34], [0.26, 0.54], [0.80, 0.78], [0.20, 0.86]]],
    [[[0.78, 0.22], [0.36, 0.12], [0.16, 0.48], [0.38, 0.86], [0.80, 0.76]], [[0.52, 0.48], [0.82, 0.48]]],
    [[[0.24, 0.14], [0.24, 0.86]], [[0.24, 0.16], [0.78, 0.46], [0.24, 0.84]], [[0.54, 0.48], [0.86, 0.48]]],
    [[[0.16, 0.20], [0.84, 0.20]], [[0.50, 0.10], [0.46, 0.88]], [[0.22, 0.54], [0.76, 0.48]], [[0.30, 0.86], [0.72, 0.86]]],
    [[[0.24, 0.88], [0.24, 0.16], [0.80, 0.16]], [[0.24, 0.50], [0.68, 0.50]], [[0.68, 0.50], [0.82, 0.72]]],
    [[[0.50, 0.10], [0.82, 0.48], [0.50, 0.88], [0.18, 0.48], [0.50, 0.10]], [[0.50, 0.32], [0.50, 0.66]]],
    [[[0.20, 0.14], [0.20, 0.88]], [[0.80, 0.14], [0.80, 0.88]], [[0.20, 0.48], [0.50, 0.34], [0.80, 0.48]]],
    [[[0.50, 0.08], [0.50, 0.90]], [[0.26, 0.22], [0.74, 0.22]], [[0.28, 0.78], [0.72, 0.78]], [[0.34, 0.50], [0.66, 0.50]]],
    [[[0.18, 0.22], [0.78, 0.22], [0.22, 0.82], [0.82, 0.82]], [[0.50, 0.10], [0.50, 0.90]]],
    [[[0.22, 0.14], [0.22, 0.88]], [[0.78, 0.18], [0.24, 0.50], [0.82, 0.86]], [[0.54, 0.34], [0.80, 0.34]]],
    [[[0.22, 0.14], [0.22, 0.84], [0.82, 0.84]], [[0.22, 0.56], [0.64, 0.26]]],
    [[[0.14, 0.86], [0.26, 0.16], [0.50, 0.60], [0.74, 0.16], [0.86, 0.86]], [[0.50, 0.60], [0.50, 0.90]]],
    [[[0.18, 0.86], [0.24, 0.16], [0.76, 0.84], [0.82, 0.14]], [[0.34, 0.50], [0.66, 0.50]]],
    [[[0.20, 0.22], [0.50, 0.10], [0.80, 0.28], [0.74, 0.56], [0.22, 0.56], [0.22, 0.90]]],
    [[[0.22, 0.86], [0.50, 0.12], [0.78, 0.86]], [[0.14, 0.42], [0.50, 0.72], [0.86, 0.42]]],
    [[[0.18, 0.18], [0.82, 0.18], [0.50, 0.52], [0.50, 0.88]], [[0.28, 0.76], [0.72, 0.76]]],
    [[[0.22, 0.14], [0.22, 0.64], [0.50, 0.88], [0.78, 0.64], [0.78, 0.14]], [[0.50, 0.12], [0.50, 0.58]]],
    [[[0.16, 0.16], [0.84, 0.84]], [[0.84, 0.16], [0.16, 0.84]], [[0.28, 0.16], [0.72, 0.16]]],
    [[[0.20, 0.34], [0.50, 0.12], [0.80, 0.34], [0.50, 0.58], [0.80, 0.82], [0.20, 0.82]]],
  ]);

  function _fantasyRng(seed) {
    let s = ((Math.floor(Number(seed) || 1) * 1664525 + 1013904223) >>> 0) || 1337;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /**
   * Draw a single line of Genshin Impact (Fontaine / Teyvat) stylized fantasy glyph calligraphy.
   * Zero fillText / strokeText, zero CJK/Latin letters — pure calligraphic vector strokes!
   */
  function drawFantasyScript(ctx, x, y, maxW, opts = {}) {
    if (!ctx || maxW <= 6) return;
    const size = Math.max(6, Number(opts.size) || 16);
    const color = opts.color || '#2b241c';
    const accentColor = opts.accentColor || color;
    const align = opts.align || 'left'; // 'left' | 'center' | 'right'
    const weight = Math.max(0.8, Number(opts.weight) || Math.max(1.15, size * 0.105));
    const density = Math.max(0.35, Math.min(1.0, Number(opts.density) || 0.82));
    const rng = _fantasyRng(opts.seed ?? Math.round(x * 13 + y * 29 + maxW * 7));
    const glyphW = size * 0.62;
    const glyphGap = size * 0.22;
    const wordGap = size * 0.56;

    // Generate word layout (natural 2..6 glyph fantasy words)
    const targetW = maxW * density;
    const items = [];
    let curX = 0;
    let wordLeft = 2 + Math.floor(rng() * 4);
    while (curX + glyphW <= targetW) {
      const gi = Math.floor(rng() * FANTASY_GLYPH_STROKES.length);
      const scaleH = 0.86 + rng() * 0.24;
      const tilt = (rng() - 0.5) * 0.14;
      const hasDot = rng() < 0.24;
      items.push({ gx: curX, gi, scaleH, tilt, hasDot });
      curX += glyphW + glyphGap;
      wordLeft--;
      if (wordLeft <= 0) {
        curX += wordGap;
        wordLeft = 2 + Math.floor(rng() * 5);
      }
    }
    const totalW = items.length ? (items[items.length - 1].gx + glyphW) : 0;
    let startX = x;
    if (align === 'center') startX = x - totalW * 0.5;
    else if (align === 'right') startX = x - totalW;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = accentColor;
    ctx.lineWidth = weight;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (opts.glowColor) {
      ctx.shadowColor = opts.glowColor;
      ctx.shadowBlur = Math.max(2, size * 0.24);
    }

    // Optional delicate Fontaine diamond flourishes flanking centered titles
    if (opts.withFlourish && totalW > size * 1.5) {
      const fy = y;
      const fl = Math.min(size * 1.4, (maxW - totalW) * 0.36);
      if (fl > 6) {
        for (const side of [-1, 1]) {
          const anchor = side < 0 ? startX - size * 0.45 : startX + totalW + size * 0.45;
          ctx.beginPath();
          ctx.moveTo(anchor, fy);
          ctx.lineTo(anchor + side * fl, fy);
          ctx.stroke();
          // Tiny 4-point Fontaine star diamond
          const dr = Math.max(2.0, size * 0.18);
          ctx.beginPath();
          ctx.moveTo(anchor, fy - dr);
          ctx.lineTo(anchor + dr * 0.7, fy);
          ctx.lineTo(anchor, fy + dr);
          ctx.lineTo(anchor - dr * 0.7, fy);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const strokes = FANTASY_GLYPH_STROKES[it.gi];
      const h = size * it.scaleH;
      const oy = y - h * 0.5;
      const ox = startX + it.gx;
      for (let s = 0; s < strokes.length; s++) {
        const pts = strokes[s];
        ctx.beginPath();
        for (let p = 0; p < pts.length; p++) {
          const px = ox + pts[p][0] * glyphW + (0.5 - pts[p][1]) * h * it.tilt;
          const py = oy + pts[p][1] * h;
          if (p === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      if (it.hasDot) {
        ctx.beginPath();
        ctx.arc(ox + glyphW * 0.5, oy - size * 0.14, Math.max(0.8, weight * 0.65), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Draw a structured Genshin-style fantasy document block (title with star flourish +
   * optional divider + illuminated initial diamond crest + multi-line fantasy calligraphy +
   * optional embossed crimson/sapphire wax seal).
   */
  function drawFantasyGlyphBlock(ctx, x, y, w, h, opts = {}) {
    if (!ctx || w <= 12 || h <= 12) return;
    const seed = Number(opts.seed) || Math.round(x * 17 + y * 31 + w * 11);
    const rng = _fantasyRng(seed);
    const color = opts.color || '#2b241c';
    const titleColor = opts.titleColor || color;
    const accentColor = opts.accentColor || '#c89e4b';
    const lineSize = Math.max(6, Number(opts.size) || Math.min(16, Math.max(8, h * 0.085)));
    const lineH = Math.max(lineSize * 1.48, Number(opts.lineHeight) || lineSize * 1.65);
    let curY = y + lineSize * 0.8;

    // Optional centered ornate header line
    if (opts.withHeader !== false && h > lineH * 2.5) {
      drawFantasyScript(ctx, x + w * 0.5, curY, w * 0.86, {
        size: lineSize * 1.32,
        color: titleColor,
        accentColor,
        align: 'center',
        seed: seed + 11,
        density: 0.72,
        withFlourish: true,
        glowColor: opts.glowColor,
      });
      curY += lineH * 1.15;
      if (opts.withDivider !== false) {
        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.fillStyle = accentColor;
        ctx.lineWidth = Math.max(1.0, lineSize * 0.09);
        ctx.beginPath();
        ctx.moveTo(x + w * 0.10, curY - lineH * 0.42);
        ctx.lineTo(x + w * 0.90, curY - lineH * 0.42);
        ctx.stroke();
        const dr = Math.max(2.5, lineSize * 0.24);
        const mx = x + w * 0.5;
        const my = curY - lineH * 0.42;
        ctx.beginPath();
        ctx.moveTo(mx, my - dr);
        ctx.lineTo(mx + dr, my);
        ctx.lineTo(mx, my + dr);
        ctx.lineTo(mx - dr, my);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        curY += lineH * 0.25;
      }
    }

    // Optional illuminated Fontaine star-crest box at top-left of paragraph
    let indentW = 0;
    let indentLines = 0;
    if (opts.withInitialCrest && w > lineSize * 6 && h > lineH * 3.5) {
      const boxS = Math.min(w * 0.22, lineH * 1.9);
      ctx.save();
      ctx.fillStyle = opts.crestBg || '#193b7a';
      ctx.fillRect(x, curY - lineSize * 0.5, boxS, boxS);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = Math.max(1.2, boxS * 0.06);
      ctx.strokeRect(x, curY - lineSize * 0.5, boxS, boxS);
      ctx.fillStyle = '#fdf4d8';
      const cx = x + boxS * 0.5;
      const cy = curY - lineSize * 0.5 + boxS * 0.5;
      const r1 = boxS * 0.36;
      const r2 = boxS * 0.11;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 - Math.PI / 2;
        const rr = i % 2 === 0 ? r1 : r2;
        if (i === 0) ctx.moveTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr);
        else ctx.lineTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      indentW = boxS + lineSize * 0.55;
      indentLines = 2;
    }

    // Multi-line fantasy calligraphy body
    const maxLines = Math.max(1, Number(opts.lines) || Math.floor((y + h - curY) / lineH));
    for (let li = 0; li < maxLines; li++) {
      if (curY + lineSize * 0.5 > y + h) break;
      const lx = li < indentLines ? x + indentW : x;
      const lw = li < indentLines ? Math.max(12, w - indentW) : w;
      const dens = li === maxLines - 1 ? (0.42 + rng() * 0.34) : (0.76 + rng() * 0.20);
      drawFantasyScript(ctx, lx, curY, lw, {
        size: lineSize,
        color,
        accentColor,
        align: opts.align || 'left',
        seed: seed + 101 + li * 37,
        density: dens,
        glowColor: opts.glowColor,
      });
      curY += lineH;
    }

    // Optional wax seal emblem at bottom-right
    if (opts.withWaxSeal && w > 48 && h > 48) {
      const sr = Math.max(8, Math.min(20, Math.min(w, h) * 0.11));
      const sx = x + w - sr * 1.35;
      const sy = y + h - sr * 1.35;
      ctx.save();
      ctx.fillStyle = opts.sealColor || '#8e2430';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = Math.max(1.2, sr * 0.14);
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fceec8';
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr * 0.42);
      ctx.lineTo(sx + sr * 0.28, sy);
      ctx.lineTo(sx, sy + sr * 0.42);
      ctx.lineTo(sx - sr * 0.28, sy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }


  // =========================================================================
  // 21. Precision Mechanical Orrery Builder (`createPrecisionMechanicalOrrery`)
  //     Museum-grade clockwork armillary / mechanical orrery matching the
  //     37,484-tri / 204-part high-precision reference benchmark:
  //     - Stepped circular plinth: dark gunmetal (#232D3F) -> machined steel
  //       collar (#8C95A4) -> brushed antique-brass deck (#C2A054) + 12
  //       chamfered perimeter hex bolts
  //     - 3 meshing beveled involute spur gears (THREE.Shape with circular bore
  //       & weight-relief holes, ExtrudeGeometry bevelSegments=2) placed at
  //       exact pitch-circle tangent distances (R1+R2) on raised spacer hubs,
  //       rotating with exact inverse tooth-ratio angular velocities
  //     - 3-4 alternating dual-tone beveled rectangular annular gimbal rings
  //       (antique brass #B8964E vs dark blued steel #232D3F) with rhythmic
  //       radial degree tick lugs, protruding radial trunnion axle pins,
  //       curved blued-steel U-cradle arm & continuous vertical drive spindle
  //     - Dual-layer luminous sun core (#FCE29A, emissive #E8B850 @ 0.55,
  //       zero white clip, zero transmission) enclosed in a dark metallic
  //       geodesic icosahedron cylindrical-strut wireframe cage (#1D222B)
  //       + hairline circular orbital rails carrying mounted brass planets.
  // =========================================================================

  function getOrreryBrushedMetalTex() {
    return getSharedCanvasTex('orrery_brushed_metal_rough_v1', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.5;
      // Subtle radial lathe-turned brushing striations (pure strokes, zero text)
      for (let i = 0; i < 140; i++) {
        const r = (i / 140) * (w * 0.72);
        const shade = 186 + Math.round(Math.sin(i * 1.7) * 18 + Math.cos(i * 4.3) * 10);
        ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Fine linear hairlines for milled flats
      ctx.globalAlpha = 0.22;
      for (let y = 0; y < h; y += 3) {
        const s = 175 + ((y * 29) % 55);
        ctx.fillStyle = `rgb(${s},${s},${s})`;
        ctx.fillRect(0, y, w, 1.4);
      }
      ctx.globalAlpha = 1.0;
    }, { srgb: false, repeat: true });
  }

  /**
   * Build a true beveled involute spur gear geometry in the horizontal XZ plane
   * (spinning cleanly around its local +Y axis) with central circular bore and
   * weight-relief web cutouts (spoked kidney windows or circular holes).
   */
  function buildBeveledInvoluteSpurGearGeo({
    moduleM = 0.0125,
    teeth = 24,
    thickness = 0.024,
    boreRadius = 0.026,
    bevelThickness = 0.0022,
    bevelSize = 0.0018,
    bevelSegments = 2,
    holeStyle = 'kidney', // 'kidney' | 'circle' | 'none'
    holeCount = 6,
  } = {}) {
    const Z = Math.max(8, Math.round(teeth));
    const m = Math.max(0.003, moduleM);
    const pitchR = (m * Z) * 0.5;
    const pressureAngle = (20 * Math.PI) / 180;
    const baseR = pitchR * Math.cos(pressureAngle);
    const addendum = m * 0.90;
    const dedendum = m * 1.18;
    const tipR = pitchR + addendum;
    const rootR = Math.max(boreRadius + 0.010, pitchR - dedendum);

    const invP = Math.tan(pressureAngle) - pressureAngle;
    const toothPitch = (Math.PI * 2) / Z;
    // Slight angular backlash compensation for bevel expansion so beveled teeth mesh cleanly
    const bevelAngComp = Math.min(toothPitch * 0.08, bevelSize / Math.max(0.01, pitchR));
    const halfPitchAngle = toothPitch * 0.25 - bevelAngComp * 0.65 - toothPitch * 0.012;

    const halfWidthAtRadius = (r) => {
      if (r <= baseR) {
        const baseHalf = halfPitchAngle + invP;
        const t = Math.max(0, Math.min(1, (baseR - r) / Math.max(1e-5, baseR - rootR)));
        return Math.min(toothPitch * 0.44, baseHalf + t * toothPitch * 0.055);
      }
      const cosPsi = Math.max(-1, Math.min(1, baseR / r));
      const psi = Math.acos(cosPsi);
      const invPsi = Math.tan(psi) - psi;
      return Math.max(toothPitch * 0.055, halfPitchAngle + invP - invPsi);
    };

    const rBaseClamped = Math.max(rootR + (tipR - rootR) * 0.14, Math.min(pitchR - (tipR - rootR) * 0.08, baseR));
    const samples = [
      { r: rootR, a: halfWidthAtRadius(rootR) },
      { r: rBaseClamped, a: halfWidthAtRadius(rBaseClamped) },
      { r: pitchR, a: halfWidthAtRadius(pitchR) },
      { r: tipR, a: halfWidthAtRadius(tipR) },
    ];

    const shape = new THREE.Shape();
    let started = false;
    const pushPolar = (r, ang) => {
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (!started) {
        shape.moveTo(px, py);
        started = true;
      } else {
        shape.lineTo(px, py);
      }
    };

    // Counter-clockwise outer involute contour
    for (let i = 0; i < Z; i++) {
      const centerAng = i * toothPitch;
      // Root fillet approaching leading flank
      pushPolar(rootR, centerAng - toothPitch * 0.48);
      // Rising leading involute flank (root -> tip)
      for (let s = 0; s < samples.length; s++) {
        pushPolar(samples[s].r, centerAng - samples[s].a);
      }
      // Falling trailing involute flank (tip -> root)
      for (let s = samples.length - 1; s >= 0; s--) {
        pushPolar(samples[s].r, centerAng + samples[s].a);
      }
      // Root valley midpoint
      pushPolar(rootR, centerAng + toothPitch * 0.48);
    }
    shape.closePath();

    // Central circular bore hole (CW winding)
    const safeBore = Math.max(0.005, Math.min(rootR - 0.014, boreRadius));
    const borePath = new THREE.Path();
    borePath.absarc(0, 0, safeBore, 0, Math.PI * 2, true);
    shape.holes.push(borePath);

    // Weight-relief web cutout holes (CW winding)
    const webSpan = rootR - safeBore;
    if (holeStyle !== 'none' && holeCount >= 3 && webSpan > 0.036) {
      const hubOuterR = safeBore + webSpan * 0.24;
      const rimInnerR = rootR - webSpan * 0.22;
      const radialAvail = rimInnerR - hubOuterR;
      if (holeStyle === 'kidney' && radialAvail > 0.022) {
        const segStep = (Math.PI * 2) / holeCount;
        const spokePad = Math.max(0.18, Math.min(segStep * 0.28, (0.011 + bevelSize * 2.4) / Math.max(0.02, hubOuterR)));
        const arcSpan = segStep - spokePad * 2;
        if (arcSpan > 0.16) {
          for (let h = 0; h < holeCount; h++) {
            const a0 = h * segStep + spokePad;
            const a1 = a0 + arcSpan;
            const hPath = new THREE.Path();
            // Traverse clockwise: outer arc a1 -> a0, radial inward, inner arc a0 -> a1, radial outward
            const arcSegs = 5;
            for (let k = 0; k <= arcSegs; k++) {
              const a = a1 - (k / arcSegs) * (a1 - a0);
              const px = Math.cos(a) * rimInnerR;
              const py = Math.sin(a) * rimInnerR;
              if (k === 0) hPath.moveTo(px, py);
              else hPath.lineTo(px, py);
            }
            for (let k = 0; k <= arcSegs; k++) {
              const a = a0 + (k / arcSegs) * (a1 - a0);
              hPath.lineTo(Math.cos(a) * hubOuterR, Math.sin(a) * hubOuterR);
            }
            hPath.closePath();
            shape.holes.push(hPath);
          }
        }
      } else if (radialAvail > 0.014) {
        const midR = (hubOuterR + rimInnerR) * 0.5;
        const maxChordR = midR * Math.sin(Math.PI / holeCount) - 0.008 - bevelSize * 2.0;
        const holeR = Math.min(radialAvail * 0.44, maxChordR);
        if (holeR > 0.0055) {
          for (let h = 0; h < holeCount; h++) {
            const ha = (h / holeCount) * Math.PI * 2;
            const cPath = new THREE.Path();
            cPath.absarc(Math.cos(ha) * midR, Math.sin(ha) * midR, holeR, 0, Math.PI * 2, true);
            shape.holes.push(cPath);
          }
        }
      }
    }

    const extrudeDepth = Math.max(0.004, thickness - bevelThickness * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      steps: 1,
      curveSegments: 10,
      bevelEnabled: true,
      bevelThickness,
      bevelSize,
      bevelSegments,
    });
    // Center along local Z then rotate into horizontal XZ plane (spinning around +Y)
    geo.translate(0, 0, -extrudeDepth * 0.5);
    geo.rotateX(-Math.PI * 0.5);
    geo.computeVertexNormals();
    return { geo, pitchR, tipR, rootR, teeth: Z };
  }

  /**
   * Build a precision beveled rectangular annular gimbal ring with rhythmic
   * radial degree tick lugs/notches around the outer perimeter & raised face ticks.
   */
  function buildBeveledGimbalRingGeo({
    innerR = 0.432,
    outerR = 0.476,
    depth = 0.032,
    bevel = 0.0045,
    curveSegments = 56,
    tickCount = 48,
    majorEvery = 4,
    majorTickH = 0.012,
    minorTickH = 0.0065,
    skipAngles = [], // angles in radians (in XY ring plane) reserved for trunnion bosses
    plane = 'XY', // 'XY' (vertical meridian) | 'XZ' (equatorial/ecliptic)
  } = {}) {
    const parts = [];
    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const holePath = new THREE.Path();
    holePath.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    ringShape.holes.push(holePath);

    const coreDepth = Math.max(0.005, depth - bevel * 2);
    const mainGeo = new THREE.ExtrudeGeometry(ringShape, {
      depth: coreDepth,
      steps: 1,
      curveSegments,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    });
    mainGeo.translate(0, 0, -coreDepth * 0.5);
    parts.push(mainGeo);

    // Subtle machined centerline lip bead along both flat faces for crisp specular highlights
    const lipMidR = (innerR + outerR) * 0.5;
    [-1, 1].forEach((side) => {
      const zOff = side * (depth * 0.5 + 0.0008);
      const lipMid = new THREE.TorusGeometry(lipMidR, 0.0020, 5, Math.max(32, Math.round(curveSegments * 0.85)));
      lipMid.translate(0, 0, zOff);
      parts.push(lipMid);
    });

    // Rhythmic radial degree tick lugs / notches around outer perimeter + vernier face pips
    const isSkipped = (ang) => {
      for (let s = 0; s < skipAngles.length; s++) {
        let diff = Math.abs(ang - skipAngles[s]) % (Math.PI * 2);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.105) return true;
      }
      return false;
    };

    const ringBand = outerR - innerR;
    const midR = (innerR + outerR) * 0.5;
    for (let i = 0; i < tickCount; i++) {
      const ang = (i / tickCount) * Math.PI * 2;
      if (isSkipped(ang)) continue;
      const isMajor = (i % majorEvery) === 0;
      const lugH = isMajor ? majorTickH : minorTickH;
      const lugW = isMajor ? 0.011 : 0.0065;
      const lugD = isMajor ? depth * 0.72 : depth * 0.46;

      // Outer perimeter radial degree lug
      const lug = new THREE.BoxGeometry(lugH, lugW, lugD);
      lug.translate(outerR + lugH * 0.42, 0, 0);
      lug.rotateZ(ang);
      parts.push(lug);

      // Matching subtle vernier index bar on front & back flat faces for major ticks
      if (isMajor) {
        const barLen = ringBand * 0.52;
        [-1, 1].forEach((side) => {
          const bar = new THREE.BoxGeometry(barLen, 0.0042, 0.0032);
          bar.translate(midR, 0, side * (depth * 0.5 + 0.0014));
          bar.rotateZ(ang);
          parts.push(bar);
        });
      }
    }

    const merged = mergeIndexedGeometries(parts);
    if (plane === 'XZ') {
      merged.rotateX(Math.PI * 0.5);
    }
    return merged;
  }

  /**
   * Convert an IcosahedronGeometry(radius, detail) into a precision welded
   * cylindrical-strut dark metallic geodesic wireframe cage with spherical node beads.
   */
  function buildGeodesicStrutCageGeo(radius = 0.0933, detail = 1, strutRadius = 0.0029) {
    const ico = new THREE.IcosahedronGeometry(radius, detail);
    const posAttr = ico.attributes.position;
    const vertMap = new Map();
    const uniqueVerts = [];
    const triIndices = [];

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const vz = posAttr.getZ(i);
      const key = `${Math.round(vx * 10000)},${Math.round(vy * 10000)},${Math.round(vz * 10000)}`;
      let vid = vertMap.get(key);
      if (vid === undefined) {
        vid = uniqueVerts.length;
        vertMap.set(key, vid);
        uniqueVerts.push(new THREE.Vector3(vx, vy, vz));
      }
      triIndices.push(vid);
    }
    ico.dispose();

    const edgeSet = new Set();
    const edges = [];
    const addEdge = (a, b) => {
      if (a === b) return;
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const ek = `${lo}_${hi}`;
      if (!edgeSet.has(ek)) {
        edgeSet.add(ek);
        edges.push([lo, hi]);
      }
    };

    for (let t = 0; t + 2 < triIndices.length; t += 3) {
      const a = triIndices[t];
      const b = triIndices[t + 1];
      const c = triIndices[t + 2];
      addEdge(a, b);
      addEdge(b, c);
      addEdge(c, a);
    }

    const parts = [];
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const mat4 = new THREE.Matrix4();
    const scaleOne = new THREE.Vector3(1, 1, 1);
    const flipAxis = new THREE.Vector3(1, 0, 0);

    for (let e = 0; e < edges.length; e++) {
      const pA = uniqueVerts[edges[e][0]];
      const pB = uniqueVerts[edges[e][1]];
      dir.subVectors(pB, pA);
      const len = dir.length();
      if (len < 1e-5) continue;
      dir.divideScalar(len);
      mid.addVectors(pA, pB).multiplyScalar(0.5);
      if (dir.y < -0.9999) {
        quat.setFromAxisAngle(flipAxis, Math.PI);
      } else {
        quat.setFromUnitVectors(up, dir);
      }
      mat4.compose(mid, quat, scaleOne);
      const cyl = new THREE.CylinderGeometry(strutRadius, strutRadius, len, 6, 1, true);
      cyl.applyMatrix4(mat4);
      parts.push(cyl);
    }

    const nodeR = strutRadius * 1.48;
    for (let v = 0; v < uniqueVerts.length; v++) {
      const pv = uniqueVerts[v];
      const node = new THREE.SphereGeometry(nodeR, 6, 4);
      node.translate(pv.x, pv.y, pv.z);
      parts.push(node);
    }

    return {
      geo: mergeIndexedGeometries(parts),
      strutCount: edges.length,
      nodeCount: uniqueVerts.length,
    };
  }

  /**
   * Create a hero-grade Precision Mechanical Orrery (clockwork planetarium &
   * armillary gimbal instrument) grounded strictly at y = 0.000.
   */
  function createPrecisionMechanicalOrrery(arg1, arg2) {
    const { scope, opts } = resolveScopeAndOpts(arg1, arg2);
    const {
      scale = 1.0,
      baseRadius = 0.56,
      ringCount = 4,
      speed = 1.0,
      sunColor = 0xfce29a,
      sunEmissive = 0xe8b850,
      sunEmissiveIntensity = 0.55,
      brassColor = 0xb8964e,
      deckBrassColor = 0xc2a054,
      gunmetalColor = 0x232d3f,
      steelColor = 0x8c95a4,
      cageColor = 0x1d222b,
      planetCount = 4,
      withGearDrive = true,
      withPlanets = true,
      withShadow = false,
      castShadow = true,
      receiveShadow = true,
    } = opts;

    const root = new THREE.Group();
    root.name = 'precision_mechanical_orrery';
    const rig = new THREE.Group();
    rig.name = 'orrery_rig';
    const radiusScale = Math.max(0.15, Number(baseRadius) || 0.56) / 0.56;
    if (Math.abs(radiusScale - 1.0) > 1e-4) {
      rig.scale.setScalar(radiusScale);
    }
    root.add(rig);

    const ironPbr = resolveIronPbr();
    const brushedTex = getOrreryBrushedMetalTex();

    // Calibrated PBR Metallic & Luminous Materials (ZERO transmission, ZERO white clip)
    const gunmetalMat = scope.mat(new THREE.MeshStandardMaterial({
      color: gunmetalColor,
      normalMap: ironPbr.normalMap,
      roughnessMap: brushedTex || ironPbr.roughnessMap,
      bumpMap: brushedTex,
      bumpScale: brushedTex ? 0.0022 : 0,
      metalness: 0.86,
      roughness: 0.32,
    }));

    const steelMat = scope.mat(new THREE.MeshStandardMaterial({
      color: steelColor,
      roughnessMap: brushedTex,
      bumpMap: brushedTex,
      bumpScale: brushedTex ? 0.0014 : 0,
      metalness: 0.92,
      roughness: 0.22,
    }));

    const deckBrassMat = scope.mat(new THREE.MeshStandardMaterial({
      color: deckBrassColor,
      roughnessMap: brushedTex,
      bumpMap: brushedTex,
      bumpScale: brushedTex ? 0.0018 : 0,
      metalness: 0.90,
      roughness: 0.28,
    }));

    const ringBrassMat = scope.mat(new THREE.MeshStandardMaterial({
      color: brassColor,
      roughnessMap: brushedTex,
      bumpMap: brushedTex,
      bumpScale: brushedTex ? 0.0018 : 0,
      metalness: 0.90,
      roughness: 0.26,
    }));

    const polishedBrassMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xd6b462,
      metalness: 0.94,
      roughness: 0.18,
    }));

    const bronzeGearMat = scope.mat(new THREE.MeshStandardMaterial({
      color: 0xa9823f,
      roughnessMap: brushedTex,
      metalness: 0.90,
      roughness: 0.26,
    }));

    const cageMat = scope.mat(new THREE.MeshStandardMaterial({
      color: cageColor,
      normalMap: ironPbr.normalMap,
      metalness: 0.88,
      roughness: 0.28,
    }));

    const clampedSunIntensity = Math.max(0.25, Math.min(0.62, Number(sunEmissiveIntensity) || 0.55));
    const sunInnerMat = scope.mat(new THREE.MeshStandardMaterial({
      color: sunColor,
      emissive: new THREE.Color(sunEmissive),
      emissiveIntensity: clampedSunIntensity,
      roughness: 0.24,
      metalness: 0.12,
    }));

    // Outer translucent golden corona shell (MeshPhysicalMaterial clearcoat, strictly ZERO transmission!)
    const sunOuterMat = scope.mat(new THREE.MeshPhysicalMaterial({
      color: sunColor,
      emissive: new THREE.Color(sunEmissive),
      emissiveIntensity: clampedSunIntensity * 0.62,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.10,
      transparent: true,
      opacity: 0.40,
      depthWrite: false,
    }));

    const doCast = !!castShadow;
    const doReceive = !!receiveShadow;
    let partCount = 0;

    const addPartMesh = (parent, geo, mat, name = '', cast = doCast, receive = doReceive) => {
      const m = new THREE.Mesh(scope.geo(geo), mat);
      if (name) m.name = name;
      m.castShadow = cast;
      m.receiveShadow = receive;
      parent.add(m);
      return m;
    };

    // =====================================================================
    // 1. Stepped Circular Base Plinth (strictly y = 0.000 grounded)
    //    Dark Gunmetal -> Machined Steel Collar -> Brushed Antique-Brass Deck
    //    + 12 Perimeter Chamfered Hex Bolts
    // =====================================================================
    const gunmetalBaseGeos = [];
    const steelBaseGeos = [];
    const deckBrassGeos = [];

    // 1a. Dark gunmetal lower plinth lathe profile (y = 0.000 .. 0.115)
    const lowerProfile = [
      new THREE.Vector2(0.0005, 0.000),
      new THREE.Vector2(0.550, 0.000),
      new THREE.Vector2(0.560, 0.009),
      new THREE.Vector2(0.560, 0.068),
      new THREE.Vector2(0.548, 0.080),
      new THREE.Vector2(0.524, 0.080),
      new THREE.Vector2(0.516, 0.088),
      new THREE.Vector2(0.516, 0.107),
      new THREE.Vector2(0.504, 0.115),
      new THREE.Vector2(0.0005, 0.115),
    ];
    gunmetalBaseGeos.push(new THREE.LatheGeometry(lowerProfile, 48));
    partCount += 1;

    // 12 architectural radial clamping buttress lugs around lower gunmetal skirt
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const lug = new THREE.BoxGeometry(0.032, 0.062, 0.024);
      lug.translate(0.552, 0.035, 0);
      lug.rotateY(a);
      gunmetalBaseGeos.push(lug);
      partCount += 1;
    }

    // 1b. Machined steel step collar (y = 0.113 .. 0.158)
    const steelProfile = [
      new THREE.Vector2(0.0005, 0.113),
      new THREE.Vector2(0.486, 0.113),
      new THREE.Vector2(0.494, 0.120),
      new THREE.Vector2(0.494, 0.148),
      new THREE.Vector2(0.484, 0.158),
      new THREE.Vector2(0.452, 0.158),
      new THREE.Vector2(0.448, 0.154),
      new THREE.Vector2(0.0005, 0.154),
    ];
    steelBaseGeos.push(new THREE.LatheGeometry(steelProfile, 48));
    partCount += 1;

    // 1c. Brushed antique-brass instrument deck (y = 0.154 .. 0.196, recessed gear well y = 0.190)
    const deckProfile = [
      new THREE.Vector2(0.0005, 0.154),
      new THREE.Vector2(0.446, 0.154),
      new THREE.Vector2(0.454, 0.161),
      new THREE.Vector2(0.454, 0.188),
      new THREE.Vector2(0.444, 0.196),
      new THREE.Vector2(0.408, 0.196),
      new THREE.Vector2(0.402, 0.190),
      new THREE.Vector2(0.0005, 0.190),
    ];
    deckBrassGeos.push(new THREE.LatheGeometry(deckProfile, 48));
    partCount += 1;

    // Concentric machined instrument bezel rings & 24 brass compass-rose ticks on deck rim
    [0.405, 0.442].forEach((rRing) => {
      const bezel = new THREE.TorusGeometry(rRing, 0.0038, 6, 48);
      bezel.rotateX(Math.PI * 0.5);
      bezel.translate(0, 0.196, 0);
      deckBrassGeos.push(bezel);
      partCount += 1;
    });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + Math.PI / 24;
      const tick = new THREE.BoxGeometry(0.016, 0.0035, 0.0045);
      tick.translate(0.425, 0.1975, 0);
      tick.rotateY(a);
      deckBrassGeos.push(tick);
      partCount += 1;
    }

    // 1d. 12 perimeter chamfered hex bolts on brass deck rim (steel contrast + gunmetal washer)
    //     plus 12 lower-step anchor hex bolts on the gunmetal shoulder
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const bx = Math.cos(a) * 0.426;
      const bz = Math.sin(a) * 0.426;

      // Seated gunmetal washer under each upper bolt
      const washer = new THREE.CylinderGeometry(0.0185, 0.0195, 0.004, 12);
      washer.translate(bx, 0.198, bz);
      gunmetalBaseGeos.push(washer);

      // Primary chamfered hex bolt (CylinderGeometry(r, r, h, 6)) + top chamfer cap
      const hexHead = new THREE.CylinderGeometry(0.0145, 0.0145, 0.013, 6);
      hexHead.rotateY(a);
      hexHead.translate(bx, 0.2065, bz);
      const hexChamfer = new THREE.CylinderGeometry(0.0105, 0.0145, 0.0045, 6);
      hexChamfer.rotateY(a);
      hexChamfer.translate(bx, 0.2152, bz);
      steelBaseGeos.push(hexHead, hexChamfer);
      partCount += 2;

      // Secondary lower flange hex bolt on gunmetal ledge
      const lx = Math.cos(a + Math.PI / 12) * 0.534;
      const lz = Math.sin(a + Math.PI / 12) * 0.534;
      const lowBolt = new THREE.CylinderGeometry(0.011, 0.011, 0.012, 6);
      lowBolt.rotateY(a);
      lowBolt.translate(lx, 0.086, lz);
      const lowCap = new THREE.CylinderGeometry(0.008, 0.011, 0.0038, 6);
      lowCap.rotateY(a);
      lowCap.translate(lx, 0.0938, lz);
      steelBaseGeos.push(lowBolt, lowCap);
      partCount += 1;
    }

    // =====================================================================
    // 2. 3 Meshing Beveled Involute Spur Gears on Raised Spacer Hubs
    //    Exact pitch-circle tangent distances (R1+R2, R2+R3) & exact inverse
    //    tooth-ratio angular velocities in update(elapsed, env)
    // =====================================================================
    const gearRecords = [];
    const deckWellY = 0.190;
    const gearCenterY = 0.232;
    const gearModule = 0.0125;

    if (withGearDrive) {
      const z1 = 24;
      const z2 = 16;
      const z3 = 12;
      const rp1 = (gearModule * z1) * 0.5; // 0.150
      const rp2 = (gearModule * z2) * 0.5; // 0.100
      const rp3 = (gearModule * z3) * 0.5; // 0.075

      // Gear 1 coaxial with central spindle (0, 0)
      const g1x = 0.0;
      const g1z = 0.0;
      // Gear 2 tangent to Gear 1 at exact distance R1 + R2 = 0.250 (front-right deck)
      const alpha12 = 0.64; // ~36.7 deg in XZ
      const d12 = rp1 + rp2;
      const g2x = g1x + Math.cos(alpha12) * d12;
      const g2z = g1z + Math.sin(alpha12) * d12;
      // Gear 3 tangent to Gear 2 at exact distance R2 + R3 = 0.175 (curved across front deck, clear of G1!)
      const alpha23 = 2.38; // ~136.4 deg in XZ -> dist(G1, G3) ~= 0.292 > tipR1+tipR3 (0.248), outer < 0.380 < 0.402
      const d23 = rp2 + rp3;
      const g3x = g2x + Math.cos(alpha23) * d23;
      const g3z = g2z + Math.sin(alpha23) * d23;

      // Compute exact initial tooth-in-valley meshing phase offsets
      // Tooth k of gear at mesh.rotation.y = psi sits at XZ azimuth theta = -2*pi*k/Z - psi
      // Normalized phase at azimuth alpha: p(alpha) = (-alpha - psi) * Z / (2*pi)
      // For exact tooth-in-valley mesh between A and B along alphaAB:
      //   pA(alphaAB) + pB(alphaAB + pi) = 0.5  (conserved for all t when omegaB = -omegaA * ZA / ZB)
      const psi1_0 = 0.0;
      const p1At12 = ((-alpha12 - psi1_0) * z1) / (Math.PI * 2);
      const psi2_0 = -(alpha12 + Math.PI) - ((Math.PI * 2) / z2) * (0.5 - p1At12);
      const p2At23 = ((-alpha23 - psi2_0) * z2) / (Math.PI * 2);
      const psi3_0 = -(alpha23 + Math.PI) - ((Math.PI * 2) / z3) * (0.5 - p2At23);

      const gearSpecs = [
        {
          name: 'orrery_gear_master_24t',
          teeth: z1,
          x: g1x,
          z: g1z,
          boreR: 0.030,
          holeStyle: 'kidney',
          holeCount: 6,
          mat: polishedBrassMat,
          omegaRatio: 1.0,
          phase0: psi1_0,
          isCentral: true,
        },
        {
          name: 'orrery_gear_idler_16t',
          teeth: z2,
          x: g2x,
          z: g2z,
          boreR: 0.022,
          holeStyle: 'circle',
          holeCount: 5,
          mat: steelMat,
          omegaRatio: -(z1 / z2), // -1.500 exact inverse tooth ratio
          phase0: psi2_0,
          isCentral: false,
        },
        {
          name: 'orrery_gear_pinion_12t',
          teeth: z3,
          x: g3x,
          z: g3z,
          boreR: 0.018,
          holeStyle: 'circle',
          holeCount: 4,
          mat: bronzeGearMat,
          omegaRatio: z1 / z3, // +2.000 exact inverse tooth ratio
          phase0: psi3_0,
          isCentral: false,
        },
      ];

      for (let gi = 0; gi < gearSpecs.length; gi++) {
        const gs = gearSpecs[gi];
        // Raised machined spacer hub seated on deck well (y = 0.190 .. 0.218)
        const spacerLower = new THREE.CylinderGeometry(gs.boreR * 1.48, gs.boreR * 1.72, 0.016, 20);
        spacerLower.translate(gs.x, deckWellY + 0.008, gs.z);
        gunmetalBaseGeos.push(spacerLower);

        const spacerUpper = new THREE.CylinderGeometry(gs.boreR * 1.24, gs.boreR * 1.38, 0.014, 20);
        spacerUpper.translate(gs.x, deckWellY + 0.022, gs.z);
        steelBaseGeos.push(spacerUpper);
        partCount += 2;

        // Non-central gears get a machined axle shaft + top clamping collar & hex lock nut
        if (!gs.isCentral) {
          const axlePin = new THREE.CylinderGeometry(gs.boreR * 0.94, gs.boreR * 0.94, 0.068, 16);
          axlePin.translate(gs.x, deckWellY + 0.034, gs.z);
          steelBaseGeos.push(axlePin);

          const capCollar = new THREE.CylinderGeometry(gs.boreR * 1.22, gs.boreR * 1.28, 0.010, 16);
          capCollar.translate(gs.x, gearCenterY + 0.019, gs.z);
          gunmetalBaseGeos.push(capCollar);

          const capHex = new THREE.CylinderGeometry(gs.boreR * 0.72, gs.boreR * 0.72, 0.012, 6);
          capHex.translate(gs.x, gearCenterY + 0.030, gs.z);
          deckBrassGeos.push(capHex);
          partCount += 3;
        }

        // Build beveled involute spur gear geometry
        const built = buildBeveledInvoluteSpurGearGeo({
          moduleM: gearModule,
          teeth: gs.teeth,
          thickness: 0.028,
          boreRadius: gs.boreR,
          bevelThickness: 0.0022,
          bevelSize: 0.0018,
          bevelSegments: 2,
          holeStyle: gs.holeStyle,
          holeCount: gs.holeCount,
        });

        // Add subtle raised machined boss hub ring onto the rotating gear itself
        const hubRing = new THREE.TorusGeometry(gs.boreR * 1.28, 0.0042, 8, 24);
        hubRing.rotateX(Math.PI * 0.5);
        hubRing.translate(0, 0.0145, 0);
        const gearFinalGeo = mergeIndexedGeometries([built.geo, hubRing]);

        const gearMesh = addPartMesh(rig, gearFinalGeo, gs.mat, gs.name);
        gearMesh.position.set(gs.x, gearCenterY, gs.z);
        gearMesh.rotation.y = gs.phase0;
        partCount += 1;

        gearRecords.push({
          mesh: gearMesh,
          teeth: built.teeth,
          pitchRadius: built.pitchR,
          omegaRatio: gs.omegaRatio,
          phase0: gs.phase0,
        });
      }
    }

    // Flush merged plinth + hub meshes
    addPartMesh(rig, mergeIndexedGeometries(gunmetalBaseGeos), gunmetalMat, 'orrery_base_gunmetal');
    addPartMesh(rig, mergeIndexedGeometries(steelBaseGeos), steelMat, 'orrery_base_steel_collar');
    addPartMesh(rig, mergeIndexedGeometries(deckBrassGeos), deckBrassMat, 'orrery_base_brass_deck');

    // =====================================================================
    // 3. Curved Dark Blued-Steel U-Cradle Arm + Continuous Central Vertical
    //    Brass Drive Spindle + Stepped Saddle Collar
    // =====================================================================
    const centerY = 0.960;
    const cradleR = 0.610; // outer ring outerR=0.555 + tick 0.014 = 0.569 < 0.610 - 0.024 = 0.586

    // 3a. Curved dark blued-steel U-cradle arm (CatmullRomCurve3 -> TubeGeometry)
    const cradleGeos = [];
    const cradlePts = [];
    const cradleSteps = 28;
    for (let s = 0; s <= cradleSteps; s++) {
      const th = Math.PI + (s / cradleSteps) * Math.PI; // PI (left) -> 1.5*PI (bottom) -> 2*PI (right)
      cradlePts.push(new THREE.Vector3(
        Math.cos(th) * cradleR,
        centerY + Math.sin(th) * cradleR,
        0
      ));
    }
    const cradleCurve = new THREE.CatmullRomCurve3(cradlePts);
    cradleGeos.push(new THREE.TubeGeometry(cradleCurve, 44, 0.024, 10, false));
    partCount += 1;

    // Stepped blued-steel saddle pedestal docking the bottom of the U-cradle (y=0.350) to central drive column
    const saddleProfile = [
      new THREE.Vector2(0.0005, 0.256),
      new THREE.Vector2(0.056, 0.256),
      new THREE.Vector2(0.062, 0.264),
      new THREE.Vector2(0.062, 0.292),
      new THREE.Vector2(0.048, 0.304),
      new THREE.Vector2(0.048, 0.336),
      new THREE.Vector2(0.056, 0.348),
      new THREE.Vector2(0.056, 0.362),
      new THREE.Vector2(0.044, 0.370),
      new THREE.Vector2(0.0005, 0.370),
    ];
    cradleGeos.push(new THREE.LatheGeometry(saddleProfile, 32));
    partCount += 1;

    // 4 machined clamping ribs around saddle hub & 2 reinforcing cuff collars at +-45 deg on U-cradle
    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.BoxGeometry(0.014, 0.082, 0.018);
      rib.translate(0.054, 0.312, 0);
      rib.rotateY(ca);
      cradleGeos.push(rib);
      partCount += 1;
    }
    [Math.PI * 1.25, Math.PI * 1.75].forEach((th) => {
      const cx = Math.cos(th) * cradleR;
      const cy = centerY + Math.sin(th) * cradleR;
      const cuff = new THREE.TorusGeometry(0.028, 0.0065, 8, 18);
      cuff.rotateY(Math.PI * 0.5);
      cuff.rotateZ(th - Math.PI * 0.5);
      cuff.translate(cx, cy, 0);
      cradleGeos.push(cuff);
      partCount += 1;
    });

    // Precision trunnion pillow-block housings at BOTH left/right tips of U-cradle
    [-1, 1].forEach((side) => {
      const px = side * cradleR;
      const block = new THREE.CylinderGeometry(0.036, 0.036, 0.052, 20);
      block.rotateZ(Math.PI * 0.5);
      block.translate(px, centerY, 0);
      cradleGeos.push(block);

      const flange = new THREE.CylinderGeometry(0.044, 0.044, 0.014, 20);
      flange.rotateZ(Math.PI * 0.5);
      flange.translate(px - side * 0.018, centerY, 0);
      cradleGeos.push(flange);
      partCount += 2;
    });

    const cradleMesh = addPartMesh(rig, mergeIndexedGeometries(cradleGeos), gunmetalMat, 'orrery_blued_steel_cradle');

    // 3b. Continuous central vertical antique-brass drive spindle (y = 0.190 .. 1.685)
    const spindleGeos = [];
    // Lower drive shaft (deck through Gear 1 & saddle)
    const lowerShaft = new THREE.CylinderGeometry(0.022, 0.024, 0.215, 20);
    lowerShaft.translate(0, 0.298, 0);
    spindleGeos.push(lowerShaft);
    // Main continuous vertical brass drive spindle traversing entire gimbal chamber & crown
    const mainShaft = new THREE.CylinderGeometry(0.0135, 0.0145, 1.365, 20);
    mainShaft.translate(0, 0.875, 0);
    spindleGeos.push(mainShaft);
    // Stepped bearing collars along spindle (above saddle, south pole, sun lower/upper, north pole)
    const collarYs = [
      { y: 0.376, r: 0.034, h: 0.016 },
      { y: centerY - 0.556, r: 0.030, h: 0.018 },
      { y: centerY - 0.504, r: 0.026, h: 0.014 },
      { y: centerY - 0.104, r: 0.022, h: 0.014 },
      { y: centerY + 0.104, r: 0.022, h: 0.014 },
      { y: centerY + 0.504, r: 0.026, h: 0.014 },
      { y: centerY + 0.556, r: 0.030, h: 0.018 },
    ];
    for (let i = 0; i < collarYs.length; i++) {
      const c = collarYs[i];
      const col = new THREE.CylinderGeometry(c.r, c.r * 1.08, c.h, 20);
      col.translate(0, c.y, 0);
      spindleGeos.push(col);
      partCount += 1;
    }
    // Turned brass spire crown finial at the very top of the central spindle (y = 1.545 .. 1.685)
    const finialProfile = [
      new THREE.Vector2(0.0005, 1.545),
      new THREE.Vector2(0.028, 1.545),
      new THREE.Vector2(0.032, 1.556),
      new THREE.Vector2(0.018, 1.572),
      new THREE.Vector2(0.024, 1.592),
      new THREE.Vector2(0.014, 1.616),
      new THREE.Vector2(0.006, 1.656),
      new THREE.Vector2(0.0005, 1.685),
    ];
    spindleGeos.push(new THREE.LatheGeometry(finialProfile, 24));
    partCount += 2;

    // Protruding horizontal outer trunnion axle pins & hex end-nuts bridging U-cradle to Ring 0
    const outerTrunnionSteelGeos = [];
    [-1, 1].forEach((side) => {
      // Brass axle pin from Ring 0 outer wall (0.555) through U-cradle pillow block (0.610) to 0.648
      const pin = new THREE.CylinderGeometry(0.013, 0.013, 0.102, 14);
      pin.rotateZ(Math.PI * 0.5);
      pin.translate(side * 0.600, centerY, 0);
      spindleGeos.push(pin);

      // Protruding machined steel hex lock-nut & knurled cap outside pillow block
      const hexNut = new THREE.CylinderGeometry(0.021, 0.021, 0.016, 6);
      hexNut.rotateZ(Math.PI * 0.5);
      hexNut.translate(side * 0.642, centerY, 0);
      const endTip = new THREE.CylinderGeometry(0.009, 0.013, 0.012, 12);
      endTip.rotateZ(Math.PI * 0.5);
      endTip.translate(side * 0.656, centerY, 0);
      outerTrunnionSteelGeos.push(hexNut, endTip);
      partCount += 3;
    });

    const spindleMesh = addPartMesh(rig, mergeIndexedGeometries(spindleGeos), ringBrassMat, 'orrery_vertical_brass_spindle');
    addPartMesh(rig, mergeIndexedGeometries(outerTrunnionSteelGeos), steelMat, 'orrery_outer_trunnion_nuts');

    // =====================================================================
    // 4. 3-4 Alternating Dual-Tone Beveled Rectangular Annular Gimbal Rings
    //    Brushed Antique Brass (#B8964E) <-> Dark Blued Steel (#232D3F)
    //    Each with radial degree tick lugs & protruding radial trunnion pins
    // =====================================================================
    const clampedRingCount = Math.max(3, Math.min(4, Math.round(Number(ringCount) || 4)));
    const gimbalCenter = new THREE.Group();
    gimbalCenter.name = 'orrery_gimbal_center';
    gimbalCenter.position.set(0, centerY, 0);
    rig.add(gimbalCenter);

    const ringRefs = [];

    // Ring 0: Outermost Meridian Frame (Brushed Antique Brass #B8964E, XY plane, stationary in U-cradle)
    const ring0Group = new THREE.Group();
    ring0Group.name = 'orrery_gimbal_ring_0_brass';
    gimbalCenter.add(ring0Group);
    const ring0Geo = buildBeveledGimbalRingGeo({
      innerR: 0.505,
      outerR: 0.555,
      depth: 0.036,
      bevel: 0.005,
      curveSegments: 44,
      tickCount: 48,
      majorEvery: 4,
      majorTickH: 0.014,
      minorTickH: 0.0075,
      skipAngles: [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5],
      plane: 'XY',
    });
    addPartMesh(ring0Group, ring0Geo, ringBrassMat, 'orrery_ring_0_body');
    partCount += 48;
    ringRefs.push({ group: ring0Group, material: 'brass', outerR: 0.555, innerR: 0.505 });

    // Ring 1: Spinning Vertical Meridian Ring (Dark Blued Steel #232D3F, XY plane, spins 360 around Y spindle!)
    const ring1Group = new THREE.Group();
    ring1Group.name = 'orrery_gimbal_ring_1_blued_steel';
    gimbalCenter.add(ring1Group);
    const ring1Geo = buildBeveledGimbalRingGeo({
      innerR: 0.432,
      outerR: 0.476,
      depth: 0.032,
      bevel: 0.0045,
      curveSegments: 44,
      tickCount: 48,
      majorEvery: 4,
      majorTickH: 0.012,
      minorTickH: 0.0065,
      skipAngles: [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5],
      plane: 'XY',
    });
    addPartMesh(ring1Group, ring1Geo, gunmetalMat, 'orrery_ring_1_body');
    // Polar trunnion pins (Y-axis) connecting Ring 1 to Ring 0 + X-axis bearing bosses receiving Ring 2
    const ring1Pins = [];
    [-1, 1].forEach((side) => {
      const polarPin = new THREE.CylinderGeometry(0.011, 0.011, 0.038, 12);
      polarPin.translate(0, side * 0.491, 0);
      const polarCollar = new THREE.CylinderGeometry(0.019, 0.019, 0.014, 14);
      polarCollar.translate(0, side * 0.478, 0);
      ring1Pins.push(polarPin, polarCollar);

      // Protruding outer radial brass/steel cap nut on X-axis bearing socket for Ring 2
      const xSocket = new THREE.CylinderGeometry(0.017, 0.017, 0.022, 14);
      xSocket.rotateZ(Math.PI * 0.5);
      xSocket.translate(side * 0.454, 0, 0);
      const xCap = new THREE.CylinderGeometry(0.012, 0.012, 0.016, 6);
      xCap.rotateZ(Math.PI * 0.5);
      xCap.translate(side * 0.484, 0, 0);
      ring1Pins.push(xSocket, xCap);
      partCount += 4;
    });
    addPartMesh(ring1Group, mergeIndexedGeometries(ring1Pins), steelMat, 'orrery_ring_1_trunnions');
    partCount += 48;
    ringRefs.push({ group: ring1Group, material: 'blued_steel', outerR: 0.476, innerR: 0.432 });

    // Ring 2: Precessing Ecliptic Ring (Brushed Antique Brass #B8964E, XZ plane, pinned on Ring 1's X trunnions!)
    const ring2Group = new THREE.Group();
    ring2Group.name = 'orrery_gimbal_ring_2_brass';
    ring2Group.rotation.x = 0.34;
    ring1Group.add(ring2Group);
    const ring2Geo = buildBeveledGimbalRingGeo({
      innerR: 0.362,
      outerR: 0.402,
      depth: 0.028,
      bevel: 0.004,
      curveSegments: 40,
      tickCount: 36,
      majorEvery: 3,
      majorTickH: 0.011,
      minorTickH: 0.006,
      skipAngles: [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5],
      plane: 'XZ',
    });
    addPartMesh(ring2Group, ring2Geo, ringBrassMat, 'orrery_ring_2_body');
    const ring2Pins = [];
    [-1, 1].forEach((side) => {
      // Protruding radial trunnion axle pins along local X connecting Ring 2 to Ring 1
      const xAxle = new THREE.CylinderGeometry(0.0095, 0.0095, 0.044, 12);
      xAxle.rotateZ(Math.PI * 0.5);
      xAxle.translate(side * 0.418, 0, 0);
      const xSleeve = new THREE.CylinderGeometry(0.016, 0.016, 0.014, 12);
      xSleeve.rotateZ(Math.PI * 0.5);
      xSleeve.translate(side * 0.404, 0, 0);
      ring2Pins.push(xAxle, xSleeve);

      if (clampedRingCount >= 4) {
        // Z-axis bearing sockets receiving Ring 3
        const zCap = new THREE.CylinderGeometry(0.011, 0.011, 0.016, 6);
        zCap.rotateX(Math.PI * 0.5);
        zCap.translate(0, 0, side * 0.409);
        ring2Pins.push(zCap);
      }
      partCount += 3;
    });
    addPartMesh(ring2Group, mergeIndexedGeometries(ring2Pins), steelMat, 'orrery_ring_2_trunnions');
    partCount += 36;
    ringRefs.push({ group: ring2Group, material: 'brass', outerR: 0.402, innerR: 0.362 });

    // Ring 3 (optional when ringCount >= 4): Counter-tilted Harmonic Ring (Dark Blued Steel #232D3F, XZ plane, pinned on Ring 2's Z trunnions!)
    let ring3Group = null;
    if (clampedRingCount >= 4) {
      ring3Group = new THREE.Group();
      ring3Group.name = 'orrery_gimbal_ring_3_blued_steel';
      ring3Group.rotation.z = -0.28;
      ring2Group.add(ring3Group);
      const ring3Geo = buildBeveledGimbalRingGeo({
        innerR: 0.296,
        outerR: 0.332,
        depth: 0.024,
        bevel: 0.0036,
        curveSegments: 36,
        tickCount: 36,
        majorEvery: 3,
        majorTickH: 0.010,
        minorTickH: 0.0055,
        skipAngles: [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5],
        plane: 'XZ',
      });
      addPartMesh(ring3Group, ring3Geo, gunmetalMat, 'orrery_ring_3_body');

      const ring3Pins = [];
      [-1, 1].forEach((side) => {
        // Protruding radial Z trunnion axle pins bridging Ring 3 to Ring 2
        const zAxle = new THREE.CylinderGeometry(0.0085, 0.0085, 0.040, 12);
        zAxle.rotateX(Math.PI * 0.5);
        zAxle.translate(0, 0, side * 0.348);
        const zSleeve = new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12);
        zSleeve.rotateX(Math.PI * 0.5);
        zSleeve.translate(0, 0, side * 0.334);
        ring3Pins.push(zAxle, zSleeve);

        // Delicate inward vernier pointer needles along X pointing toward the orbital chamber
        const needle = new THREE.ConeGeometry(0.006, 0.020, 6);
        needle.rotateZ(side * Math.PI * 0.5);
        needle.translate(side * 0.286, 0, 0);
        ring3Pins.push(needle);
        partCount += 3;
      });
      addPartMesh(ring3Group, mergeIndexedGeometries(ring3Pins), polishedBrassMat, 'orrery_ring_3_trunnions');
      partCount += 36;
      ringRefs.push({ group: ring3Group, material: 'blued_steel', outerR: 0.332, innerR: 0.296 });
    }

    // =====================================================================
    // 5. Dual-Layer Luminous Sun Core + Dark Metallic Geodesic Icosahedron
    //    Wireframe Cage (IcosahedronGeometry(r*1.06, 1) -> cylindrical struts)
    // =====================================================================
    const sunR = 0.088;
    const sunInnerMesh = addPartMesh(
      gimbalCenter,
      new THREE.SphereGeometry(sunR * 0.86, 24, 18),
      sunInnerMat,
      'orrery_sun_core_inner',
      doCast,
      doReceive
    );
    const sunOuterMesh = addPartMesh(
      gimbalCenter,
      new THREE.SphereGeometry(sunR, 24, 18),
      sunOuterMat,
      'orrery_sun_core_outer',
      false,
      false
    );
    partCount += 2;

    const cageBuilt = buildGeodesicStrutCageGeo(sunR * 1.06, 1, 0.0029);
    const cageMesh = addPartMesh(
      gimbalCenter,
      cageBuilt.geo,
      cageMat,
      'orrery_sun_geodesic_cage',
      doCast,
      doReceive
    );
    partCount += cageBuilt.strutCount;

    // =====================================================================
    // 6. Hairline Circular Orbital Rails + Mounted Polished Brass Planets
    //    Anchored physically to central spindle collars via curved cantilever
    //    arms (ZERO floating geometry!)
    // =====================================================================
    const planetRecords = [];
    if (withPlanets) {
      const orbitDefs = [
        { r: 0.142, planetR: 0.0135, tiltX: 0.06, tiltZ: -0.05, yOff: 0.012, collarY: -0.122, omega: 0.92, phase0: 0.4, hasRing: false, hasMoon: false },
        { r: 0.178, planetR: 0.0185, tiltX: -0.08, tiltZ: 0.06, yOff: -0.008, collarY: -0.140, omega: -0.64, phase0: 2.1, hasRing: true, hasMoon: false },
        { r: 0.218, planetR: 0.0215, tiltX: 0.08, tiltZ: 0.05, yOff: 0.010, collarY: -0.158, omega: 0.44, phase0: 4.0, hasRing: false, hasMoon: true },
        { r: 0.256, planetR: 0.0165, tiltX: -0.05, tiltZ: -0.07, yOff: -0.012, collarY: -0.176, omega: -0.30, phase0: 5.2, hasRing: false, hasMoon: false },
        { r: 0.274, planetR: 0.0125, tiltX: 0.04, tiltZ: -0.04, yOff: 0.004, collarY: -0.194, omega: 0.22, phase0: 1.3, hasRing: false, hasMoon: false },
      ];
      const activePlanets = Math.max(2, Math.min(orbitDefs.length, Math.round(Number(planetCount) || 4)));

      const railSteelGeos = [];
      const railBrassGeos = [];

      for (let pi = 0; pi < activePlanets; pi++) {
        const od = orbitDefs[pi];

        // Spindle mounting collar just below sun cage + twin curved cantilever arms anchoring the hairline rail
        const spCollar = new THREE.CylinderGeometry(0.020, 0.021, 0.011, 16);
        spCollar.translate(0, od.collarY, 0);
        railBrassGeos.push(spCollar);

        const railQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(od.tiltX, 0, od.tiltZ));
        const railCenter = new THREE.Vector3(0, od.yOff, 0);
        // Hairline circular orbital rail
        const railGeo = new THREE.TorusGeometry(od.r, 0.0024, 6, 48);
        railGeo.rotateX(Math.PI * 0.5);
        railGeo.applyQuaternion(railQuat);
        railGeo.translate(railCenter.x, railCenter.y, railCenter.z);
        (pi % 2 === 0 ? railSteelGeos : railBrassGeos).push(railGeo);

        // Twin swept cantilever struts from spindle collar to opposite anchor points on the tilted hairline rail
        [-1, 1].forEach((side) => {
          const anchorAngle = pi * 0.85 + (side < 0 ? Math.PI : 0);
          const endPt = new THREE.Vector3(Math.cos(anchorAngle) * od.r, 0, Math.sin(anchorAngle) * od.r)
            .applyQuaternion(railQuat)
            .add(railCenter);
          const startPt = new THREE.Vector3(Math.cos(anchorAngle) * 0.018, od.collarY, Math.sin(anchorAngle) * 0.018);
          const midPt1 = new THREE.Vector3(
            Math.cos(anchorAngle) * (od.r * 0.45),
            od.collarY - 0.012,
            Math.sin(anchorAngle) * (od.r * 0.45)
          );
          const midPt2 = new THREE.Vector3(
            Math.cos(anchorAngle) * (od.r * 0.84),
            THREE.MathUtils.lerp(od.collarY, endPt.y, 0.62),
            Math.sin(anchorAngle) * (od.r * 0.84)
          );
          const armCurve = new THREE.CatmullRomCurve3([startPt, midPt1, midPt2, endPt]);
          const armGeo = new THREE.TubeGeometry(armCurve, 12, 0.0024, 5, false);
          railSteelGeos.push(armGeo);

          // Tiny rail clamp bead where strut joins rail
          const clamp = new THREE.SphereGeometry(0.0052, 6, 4);
          clamp.translate(endPt.x, endPt.y, endPt.z);
          railBrassGeos.push(clamp);
        });
        partCount += 4;

        // Animated planet carriage locked onto exact rail tilt plane
        const orbitPlaneGroup = new THREE.Group();
        orbitPlaneGroup.name = `orrery_orbit_plane_${pi}`;
        orbitPlaneGroup.position.copy(railCenter);
        orbitPlaneGroup.rotation.set(od.tiltX, 0, od.tiltZ);
        gimbalCenter.add(orbitPlaneGroup);

        const carrierPivot = new THREE.Group();
        carrierPivot.name = `orrery_planet_pivot_${pi}`;
        carrierPivot.rotation.y = od.phase0;
        orbitPlaneGroup.add(carrierPivot);

        // Brass planetary sphere + equatorial band + rail mounting stem & collar
        const pBrassParts = [];
        const pSphere = new THREE.SphereGeometry(od.planetR, 16, 12);
        pSphere.translate(od.r, 0.016 + od.planetR * 0.72, 0);
        pBrassParts.push(pSphere);

        const pStem = new THREE.CylinderGeometry(0.0024, 0.0032, 0.018 + od.planetR * 0.35, 6);
        pStem.translate(od.r, 0.008 + od.planetR * 0.16, 0);
        pBrassParts.push(pStem);

        if (od.hasRing) {
          const satRing = new THREE.TorusGeometry(od.planetR * 1.68, 0.0020, 5, 22);
          satRing.rotateX(Math.PI * 0.5 + 0.36);
          satRing.translate(od.r, 0.016 + od.planetR * 0.72, 0);
          pBrassParts.push(satRing);
        }

        const planetMesh = addPartMesh(
          carrierPivot,
          mergeIndexedGeometries(pBrassParts),
          polishedBrassMat,
          `orrery_planet_${pi}`
        );

        // Dark blued-steel rail runner saddle gripping the hairline track
        const saddleGeo = new THREE.BoxGeometry(0.010, 0.008, 0.010);
        saddleGeo.translate(od.r, 0, 0);
        addPartMesh(carrierPivot, saddleGeo, gunmetalMat, `orrery_planet_saddle_${pi}`);
        partCount += 2;

        // Optional orbiting companion moon on Planet 3
        let moonPivot = null;
        if (od.hasMoon) {
          moonPivot = new THREE.Group();
          moonPivot.position.set(od.r, 0.016 + od.planetR * 0.72, 0);
          carrierPivot.add(moonPivot);
          const moonArm = new THREE.CylinderGeometry(0.0014, 0.0014, od.planetR * 1.65, 6);
          moonArm.rotateZ(Math.PI * 0.5);
          moonArm.translate(od.planetR * 0.85, 0, 0);
          const moonOrb = new THREE.SphereGeometry(0.0062, 12, 10);
          moonOrb.translate(od.planetR * 1.68, 0, 0);
          addPartMesh(moonPivot, mergeIndexedGeometries([moonArm, moonOrb]), steelMat, `orrery_planet_${pi}_moon`);
          partCount += 2;
        }

        planetRecords.push({
          pivot: carrierPivot,
          mesh: planetMesh,
          moonPivot,
          orbitRadius: od.r,
          omega: od.omega,
          phase0: od.phase0,
        });
      }

      if (railSteelGeos.length > 0) {
        addPartMesh(gimbalCenter, mergeIndexedGeometries(railSteelGeos), steelMat, 'orrery_orbital_rails_steel');
      }
      if (railBrassGeos.length > 0) {
        addPartMesh(gimbalCenter, mergeIndexedGeometries(railBrassGeos), ringBrassMat, 'orrery_orbital_rails_brass');
      }
    }

    if (withShadow) {
      root.add(createContactShadowDecal(scope, 1.38 * radiusScale, 1.38 * radiusScale, 0.42, 'oval'));
    }

    if (scale !== 1.0) {
      root.scale.setScalar(scale);
    }

    // Count exact generated triangles & meshes for telemetry
    let triangleCount = 0;
    let meshCount = 0;
    root.traverse((obj) => {
      if (obj.isMesh && obj.geometry) {
        meshCount += 1;
        const g = obj.geometry;
        if (g.index) triangleCount += Math.floor(g.index.count / 3);
        else if (g.attributes && g.attributes.position) triangleCount += Math.floor(g.attributes.position.count / 3);
      }
    });

    const baseMasterOmega = 0.42;

    function update(elapsed = 0, env = null) {
      const t = Number.isFinite(elapsed) ? elapsed : 0;
      const spd = Number.isFinite(speed) ? speed : 1.0;

      // 1. Rotate 3 meshing involute spur gears with EXACT inverse tooth-ratio angular velocities
      const masterAngle = t * baseMasterOmega * spd;
      for (let i = 0; i < gearRecords.length; i++) {
        const gr = gearRecords[i];
        gr.mesh.rotation.y = gr.phase0 + masterAngle * gr.omegaRatio;
      }

      // 2. Drive nested dual-tone gimbal rings cleanly along their trunnion axes (zero collision!)
      ring1Group.rotation.y = t * 0.30 * spd;
      ring2Group.rotation.x = 0.34 + Math.sin(t * 0.42 * spd) * 0.14;
      if (ring3Group) {
        ring3Group.rotation.z = -0.28 + Math.cos(t * 0.56 * spd) * 0.14;
      }

      // 3. Gently counter-rotate dark metallic geodesic wireframe cage around vertical spindle
      cageMesh.rotation.y = -t * 0.24 * spd;

      // 4. Subtle warm breathing glow on dual-layer sun core (clamped strictly <= 0.64, zero white clip!)
      const tw = resolveTimeWeights(env);
      const breath = 0.94 + 0.06 * Math.sin(t * 1.9);
      const timeLift = 1.0 + tw.dusk * 0.06 + tw.night * 0.10;
      const innerInt = Math.max(0.42, Math.min(0.64, clampedSunIntensity * breath * timeLift));
      sunInnerMat.emissiveIntensity = innerInt;
      sunOuterMat.emissiveIntensity = Math.min(0.42, innerInt * 0.62);

      // 5. Glide mounted polished brass planets around hairline circular orbital rails
      for (let i = 0; i < planetRecords.length; i++) {
        const pr = planetRecords[i];
        pr.pivot.rotation.y = pr.phase0 + t * pr.omega * spd;
        if (pr.moonPivot) {
          pr.moonPivot.rotation.y = t * 1.85 * spd;
        }
      }
    }

    return attachHelperApi(root, {
      gears: gearRecords,
      rings: ringRefs,
      sunCore: {
        innerMesh: sunInnerMesh,
        outerMesh: sunOuterMesh,
        cageMesh,
        innerMat: sunInnerMat,
        outerMat: sunOuterMat,
      },
      planets: planetRecords,
      spindleMesh,
      cradleMesh,
      stats: {
        triangleCount,
        meshCount,
        partCount,
        gearTeeth: gearRecords.map((g) => g.teeth),
      },
      update,
    }, () => scope.dispose());
  }


  return {
    setBackdropAerial,
    createTracker,
    createVolumetricShaft,
    applyVerticalCavityAO,
    applySphericalFoliageNormals,
    injectGrazingFadeFoliageShader,
    createGothicWindow,
    createRoseWindow,
    createGothicClusteredPier,
    createWroughtIronLamp,
    createStoneLantern,
    createSculptedRootTrunkGeometry,
    createStylizedTree,
    createWildflowerMeadow,
    createWaterPlane,
    applyWetShoreShader,
    createArchedBridge,
    createWoodenBench,
    createChandelier,
    createCrystalChandelier,
    createFireplace,
    createBookshelf,
    createCrystalCluster,
    createFloorMarker,
    buildPortalsFromMeta,
    // 15 High-Precision HD-2D Craft Builders + 3A Volumetric Foliage Builders
    createPaintedBackdropPlane,
    createContactShadowDecal,
    createExtrudedGothicArch,
    createLayeredFoliageCluster,
    createFloweringShrub,
    createSculptedBush,
    createGrassCluster,
    createCarvedLanternPost,
    createTeaServiceSet,
    createDetailedBookstack,
    createOrnateFramePainting,
    createDrapedFabricBanner,
    createWetPuddleMirror,
    createWetGroundSheenOverlay,
    createGroundScatterCluster,
    createSunbeamDustMotes,
    createStainedGlassCaustics,
    createHeraldicPlaqueMesh,
    createHeraldicBannerMesh,
    // 3A Modular Medieval Market Stall Suite (Plans A / B / C)
    createMedievalTimberKiosk,
    createRoyalVelvetPavilion,
    createArtisanWagonStall,
    // Precision Mechanical Orrery (37k-tri / 200+ part clockwork benchmark)
    createPrecisionMechanicalOrrery,
    // Genshin / Fontaine-Style Vector Fantasy Script Calligraphy (Zero CJK/Latin text)
    drawFantasyScript,
    drawFantasyGlyphBlock,
  };
}
