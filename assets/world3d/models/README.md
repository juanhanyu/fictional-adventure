# World3D Hero `.glb` Models (`assets/world3d/models/`)

Drop-in directory for offline, zero-WASM **glTF 2.0 Binary (`.glb`)** hero prop assets loaded by [`js/world3d/world-models.js`](../../../js/world3d/world-models.js) via the pure-JS [`js/vendor/three/GLTFLoader.js`](../../../js/vendor/three/GLTFLoader.js).

All scenes mount their procedural fallback immediately on frame 0 via `mountGLBOrFallback(tracker, modelKey, fallbackBuilder, opts)` and hot-swap to the `.glb` asset once loaded—missing files remain completely silent with zero flicker or errors.

## Canonical 14-Prop Catalog (`MODEL_CATALOG`)

| Model Key | Drop-In Filename | Default Pivot | Default `targetHeight` (m) | Category |
| --- | --- | :---: | :---: | --- |
| `orrery_brass_celestial` | `orrery_brass_celestial.glb` | `bottom` | `1.55` | study |
| `crib_rococo_royal` | `crib_rococo_royal.glb` | `bottom` | `1.45` | nursery |
| `hydrangea_urn_porcelain` | `hydrangea_urn_porcelain.glb` | `bottom` | `1.35` | botanical |
| `rose_bush_moonwhite` | `rose_bush_moonwhite.glb` | `bottom` | `1.25` | botanical |
| `tree_fantasy_sakura` | `tree_fantasy_sakura.glb` | `bottom` | `6.20` | tree |
| `tree_fantasy_oak_lush` | `tree_fantasy_oak_lush.glb` | `bottom` | `6.80` | tree |
| `knight_armor_vesteria` | `knight_armor_vesteria.glb` | `bottom` | `2.15` | decor |
| `chandelier_crystal_baroque` | `chandelier_crystal_baroque.glb` | `top` | `2.10` | lighting |
| `fountain_porcelain_tier3` | `fountain_porcelain_tier3.glb` | `bottom` | `2.85` | landmark |
| `canopy_bed_princess` | `canopy_bed_princess.glb` | `bottom` | `2.75` | bedroom |
| `chair_gothic_ceremonial` | `chair_gothic_ceremonial.glb` | `bottom` | `1.55` | furniture |
| `telescope_brass_tripod` | `telescope_brass_tripod.glb` | `bottom` | `1.65` | observatory |
| `streetlamp_gothic_royal` | `streetlamp_gothic_royal.glb` | `bottom` | `3.90` | lighting |
| `plush_snow_fox` | `plush_snow_fox.glb` | `bottom` | `0.48` | plush |

## Export Checklist (Blender / 3D Asset Pipeline)

1. **Format**: Uncompressed **glTF 2.0 Binary (`.glb`)** with embedded textures (PNG / JPEG / WebP).
2. **Zero WASM Compression**: Do **NOT** enable `KHR_draco_mesh_compression` or `EXT_meshopt_compression` (the engine runs 100% offline pure JS without WASM decoders).
3. **Materials**: Standard `pbrMetallicRoughness` (`baseColorTexture`, `metallicRoughnessTexture`, `normalTexture`, `occlusionTexture`, `emissiveTexture`, `KHR_materials_emissive_strength`, `KHR_texture_transform`). Avoid `KHR_materials_transmission` (enforced to `0` at runtime; use standard PBR opacity/specular for crystal or glass).
4. **Orientation & Pivot**: Standard glTF `+Y` up, `+Z` forward. `world-models.js` automatically normalizes scale to `targetHeight` (or `targetWidth`) and aligns `minY = 0` (`bottom`) or `maxY = 0` (`top` for hanging chandeliers) centered in `X/Z`.
5. **Budget**: Keep each prop lightweight (ideally `512–1024px` WebP/JPEG textures, `< 3–5 MB` per `.glb`).

## Runtime Compatibility

- **HTTP dev server**: Fetched once and cached in memory; GLB header magic is verified before parsing.
- **Tauri `.exe` desktop app**: `desktop/scripts/prepare-dist.mjs` copies `js/` and `assets/` automatically—no packaging whitelist edits required.
- **`file://` standalone HTML**: Registers zero CORS errors; optional embedded base64 / data-URI assets can be supplied via `registerEmbeddedGLB(key, dataUri)` or `window.__WORLD3D_GLB_DATA__[key]`.
- **Headless Node dry-runs**: Falls back cleanly to procedural geometry without requiring DOM or network `fetch`.
