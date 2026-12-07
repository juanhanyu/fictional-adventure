# world3d P1 scene-art spec (shared by all P1 agents)

Repo: juanhanyu/fictional-adventure, branch feat/world3d-45-scenes (do NOT switch branch, stash or reset; avoid committing half-finished work).
Target: desktop 1920x1080 only. Goal: HD-2D / Octopath-like diorama look, each place with its own character.

## What P0 (global, already landed on feat/world3d-45-scenes) gives you - build on it, don't fight it
- Lighting: key:fill >= 3:1, night is genuinely dark, dusk key is low and warm, rain = overcast + darker.
  => At night/dusk a scene only reads if it has PRACTICAL lights: real THREE.PointLight / SpotLight near lamps,
     windows, braziers, fireplaces, making visible warm pools on the floor. Add/raise them in your scene files.
- The player sprite is now lit by nearby Point/Spot lights + gets a rim light from the strongest back/side light.
  A lamp needs a real light (not only an emissive mesh) to warm the character.
- DOF focused on the player (6-12px fore/background blur), MSAA x4, per-time colour grade.
- Painted backdrops (createPaintedBackdropPlane) now always get aerial perspective (fog + desaturation +
  time-of-day grade); `fog:false` no longer exempts them.
- Particles: exactly one motivated type per scene from SCENE_META.leafType
  ('maple' | 'petal' | 'snow' | 'firefly' | 'crystal' | 'ember'). Fireflies only when leafType==='firefly'
  at dusk/night outdoors; rain kills leaves/fireflies; interiors get NO weather particles, only dust motes
  that the engine spawns automatically inside volumetric light shafts (meshes with userData.isVolumetricShaft,
  e.g. helpers.createVolumetricShaft). Never add your own scene-level snow/crystal/ember/orb particles indoors.

## P1 art rules
1. No voids: the default camera AND the overview (setCameraZoom(1.85,{pitchDeg:38})) must never show black/blue
   void, sky through floors, or open mesh edges. Extend floors / foreground ledges / walls as needed.
2. Floors carry the scene: break up big tiles with wear, dirt, grout shadow, rugs/runners, scattered props,
   contact shadows. No plastic-looking decals; no giant compass/emblem disc under the spawn point unless the
   location truly has one (it is the most over-used motif - remove or replace with something local).
3. Palette per location from material + climate. Royal blue #1658eb is an ACCENT (banners, trims) <= ~15% of
   frame, not carpets+walls+trees+doors at once. White-on-white scenes need a value structure: dark accents,
   warm wood/stone, shadowed recesses.
4. Motif budget: orrery / winged-star banner / compass disc appear in too many scenes. Keep them only where they
   belong (study, academy halls); elsewhere replace with props that tell this place's story.
5. Season and weather consistency: no autumn maples in snow, no cherry blossoms with snow particles, no petals
   on a winter night. Fix SCENE_META.leafType and the tree colours together. (world-map-registry.js also has a
   leafType per scene - report needed registry changes to the lead, don't edit it.)
6. Life and narrative: markets need stalls/awnings/crates/goods, festivals need stalls + bunting + lanterns;
   add believable clutter (barrels, carts, laundry, signage, puddles, footprints in snow) in layers.
7. Light motivation: every visible bright area has a source; night scenes = dark ambient + warm pools.
   Rain scenes: wet dark cobbles with specular streaks/reflections (createWetPuddleMirror /
   createWetGroundSheenOverlay exist in helpers), lamp halos.
8. Keep gameplay intact: adjusting `walkBounds` IS ALLOWED when restructuring flat 48m x 5m rooms for real
   front-to-back depth, as long as `spawns`, `portals`, and `npcs` coordinates are synced cleanly to stay
   reachable/unblocked. Keep portal destination ids, interaction ids, scene id, and exported function names
   intact. Keep performance sane (prefer instancing, no new shadow-casting lights / `castShadow = false` on
   new lights, <= ~6 new lights per scene, distance/decay set).

## Files and style
- You may edit ONLY your assigned scenes: js/world3d/scenes/<id>.js and js/world3d/layers/<id>/*.js.
  Never edit world-engine.js, world-atmosphere.js, world-player.js, world-helpers.js, world-map-registry.js,
  world-textures.js, world-models.js, scenes-file/, *.min.js, other scenes. Need something there? Report it.
- Preserve existing file line endings (Windows working tree uses CRLF when `core.autocrlf=true`, index is LF).
  After edits, `git diff --stat -- <file>` must show only your real change size (not the whole file).
- Scene files are 4000-7000 lines: use Grep/`grep -n` + Read with offset/limit; never read a whole file.
- `node --check <file>` on every edited file.
- Camera framing is engine-owned and follows the user-confirmed reference-video close-to-protagonist style
  (do NOT pull out to a 20-30 deg high angle): report wishes to engine owner, don't hack inside scene files.

## Capture loop (GPU: ONE browser at a time, enforced by a lock - always use these scripts)
  PY=C:/Users/abc/AppData/Local/Programs/Python/Python314/python.exe
  SP=C:/Users/abc/Documents/fictional-adventure/tools/world3d_review
  cd $SP && $PY w3d_capture.py --out out/p1/<agent>/<id>_before --scenes <id> --overview --owner <agent>
  (Bash timeout 600000; it may first print "[gpu-lock] waiting" while another agent captures - that is normal.)
  Outputs <id>__a_default.jpg (game camera) and <id>__b_overview.jpg. Variants: --variants <id>:night:rain etc.
  Compare: $PY sheet.py out/p1/<agent>/<id>_cmp.jpg 2 960 <before a> <after a> <before b> <after b>  then Read the jpg.
  Budget per scene: 1 before run + at most 2 after runs. Read report.json for pageerror/HTTP 404 (must be none).
- When a scene is finished and verified, append one line to $SP/out/p1_progress.log:
  DONE <id> <agent> | <one-line summary> | files: <list>
