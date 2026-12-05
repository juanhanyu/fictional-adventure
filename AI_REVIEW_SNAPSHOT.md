# AI Review Snapshot (`main @ 7b40254`)

- **Source Branch**: `main` (`7b40254`)
- **Latest Commit**: refactor(engine): add unified FrameScheduler, InputRouter, StorageAdapter, SpriteLoader, dual-deck BGM, VFX glow cache, strict CSP, and CI quality gates
- **Commit Time**: 2026-12-05 07:54:26 +0000

## Recent 15 Commits
```text
7b40254 refactor(engine): add unified FrameScheduler, InputRouter, StorageAdapter, SpriteLoader, dual-deck BGM, VFX glow cache, strict CSP, and CI quality gates
0ceaaeb chore(git): ignore local gemini_handoff exchange inbox
574193a ci(ai-review): auto-sync lightweight pure-code orphan branch for Gemini App import
90e565c feat(portraits): install and register all 42 V2 fine-grained expression diffs via zero-cutout Path A
b7320f0 fix(ux,raising): allow center click on roam prompts, auto-skip popups in SKIP with unread guard, remove stamina-exhausted exploit, fix single-action anims
bf225d8 fix(stage,raising): eliminate 2-person roam snap-back, remove auto speaker hop, fix multi-clip schedule anim, and disable level/tier-up anims
fedba0a feat(story,events): complete Wave 3 S/A mainline restoration, all 32 Table-2 optional triggerable events, and 0-warning cleanup
4dee356 feat(story): Wave 2 verbatim mainline restoration (8 S/A chapters through Vol 3 finale) and V2 fine-grained diff spec
b9c83ba docs(agents): add standing no-mobile-adaptation mandate and 4-seat stage spec
064920f fix(stage): enforce dynamic 1/2/3/4-seat symmetric layout, smooth transitions, and 4-seat camera focus
0fd1cdb fix(story): word-for-word sync of Vol 1-4 mainline scenes (318 boxes) to novel v1.92 verbatim
ed5d889 feat(story): verbatim S-tier restoration for ice_melt_1 (76.3%), words_to_wind (86.7%), and eye_of_storm (78.1%)
7881062 fix(ui): restore V3 chapter-card astrolabe FX and keep roam hotspots below portraits
3c3f77f feat(portraits): add Wave 2 new-portrait expression diffs (sylvia_young x8, sylvia_child x5, Path A exact-alpha)
e207d9b feat(icons): upgrade all 41 4-era schedule chibi icons to Hybrid v3 transparent RGBA WebPs and seamless CSS
```

## Latest Commit Stat
```text
 .github/workflows/ci-quality.yml  |  100 +
 assets/bg_ruins.jpg               |  Bin 317831 -> 0 bytes
 css/ai-branching.css              |   68 +-
 css/ambient-fx.css                |  101 +-
 css/combat.css                    | 1588 +------
 css/dev-console.css               |  865 ++++
 css/gameplay-v2.css               |  351 +-
 css/indie-desktop.css             |   17 -
 css/item-art.css                  |   21 -
 css/prism-refraction-ui.css       |   43 +-
 css/raising-hub.css               |  581 +--
 css/system-chronicle.css          | 1233 -----
 css/title-cobalt.css              |  768 ----
 desktop/scripts/prepare-dist.mjs  |    3 +-
 desktop/src-tauri/tauri.conf.json |    2 +-
 game.js                           | 1072 ++++-
 index.html                        |   42 +-
 js/ai-chat-panel.js               |  111 +-
 js/boot-loader.js                 |   17 +-
 js/branching-director.js          |    4 +-
 js/combat-cast-cinematic.js       |  128 +-
 js/combat-engine.js               |  527 ++-
 js/combat-pixel-vfx.js            |  603 ++-
 js/combat-prism-ui.js             |  163 +-
 js/combat-rank-badge.js           |    2 +-
 js/combat-timing-ring.js          |   96 +-
 js/desktop-shell.js               |  723 ++-
 js/dev-console.js                 | 2062 +++++++++
 js/frame-scheduler.js             |  569 +++
 js/input-router.js                |  626 +++
 js/item-art-registry.js           |    2 +-
 js/raising-hub.js                 |   65 +-
 js/relics-and-events.js           |   12 +-
 js/sfx-suite.js                   |  205 +-
 js/sprite-loader.js               |  657 +++
 js/stage3d/atmosphere-post.js     |   41 +-
 js/stage3d/combat-stage-3d.js     |  164 +-
 js/storage-adapter.js             | 1159 +++++
 js/title-director.js              |   53 +-
 js/vendor/liquidGL.js             | 8982 -------------------------------------
 js/vfx-edition-a-core.js          |  545 ++-
 js/vn-ux.js                       |  725 ++-
 js/voice-engine.js                |  256 +-
 style.css                         |  153 -
 tests/combat_fuzz.js              |  582 +++
 tests/run.js                      |    3 +-
 tools/asset_contract_check.mjs    |  959 ++++
 47 files changed, 12245 insertions(+), 14804 deletions(-)
```

## Latest Code Diff (Text Files, Capped at 160 KB)
```diff
diff --git a/.github/workflows/ci-quality.yml b/.github/workflows/ci-quality.yml
new file mode 100644
index 0000000..0fce5d3
--- /dev/null
+++ b/.github/workflows/ci-quality.yml
@@ -0,0 +1,100 @@
+name: CI Quality Gate
+
+on:
+  pull_request:
+  workflow_dispatch:
+
+permissions:
+  contents: read
+
+concurrency:
+  group: "ci-quality-${{ github.ref }}"
+  cancel-in-progress: true
+
+jobs:
+  quality-gate:
+    name: Static Lint, Asset Contract, Combat Fuzz & Packaging Checks
+    runs-on: ubuntu-latest
+    timeout-minutes: 15
+
+    steps:
+      - name: Checkout repository
+        uses: actions/checkout@v4
+
+      - name: Setup Node.js 22
+        uses: actions/setup-node@v4
+        with:
+          node-version: 22
+
+      - name: Setup Python 3.12
+        uses: actions/setup-python@v5
+        with:
+          python-version: "3.12"
+
+      - name: "1. Syntax check all runtime JS (node --check)"
+        shell: bash
+        run: |
+          set -euo pipefail
+          shopt -s nullglob
+          files=(game.js js/*.js js/sprites/*.js js/stage3d/*.js desktop/scripts/prepare-dist.mjs)
+          echo "Checking ${#files[@]} JavaScript files..."
+          for f in "${files[@]}"; do
+            node --check "$f"
+          done
+          echo "All ${#files[@]} JavaScript files passed syntax check."
+
+      - name: "2. Novel prose & forbidden-word linter (strict)"
+        run: python3 tools/novel_linter.py --strict
+
+      - name: "3. Stage director linter"
+        run: python3 tools/stage_linter.py
+
+      - name: "4. Asset contract check (strict)"
+        run: node tools/asset_contract_check.mjs --strict
+
+      - name: "5. Combat engine fuzz test (2000 runs)"
+        run: node tests/combat_fuzz.js --runs=2000
+
+      - name: "6. Tauri desktop dist dry-run"
+        run: node desktop/scripts/prepare-dist.mjs --dry-run
+
+      - name: "7. Guard protected core CRLF files against accidental EOL rewrite"
+        run: |
+          python3 - <<'PY'
+          import os
+          import sys
+
+          protected_crlf_files = [
+              "game.js",
+              "index.html",
+              "js/story.js",
+              "js/story-vol3.js",
+              "js/combat-engine.js",
+              "js/branching-director.js",
+              "js/ai-chat-panel.js",
+              "js/ai-personas.js",
+              "js/tavern-bridge.js",
+          ]
+
+          failed = []
+          for rel_path in protected_crlf_files:
+              if not os.path.isfile(rel_path):
+                  failed.append(f"{rel_path}: missing file")
+                  continue
+              with open(rel_path, "rb") as fh:
+                  data = fh.read()
+              crlf_count = data.count(b"\r\n")
+              lf_count = data.count(b"\n")
+              bare_lf = lf_count - crlf_count
+              print(f"[CRLF-GUARD] {rel_path}: CRLF={crlf_count}, bare_LF={bare_lf}")
+              if crlf_count == 0 or bare_lf > 0:
+                  failed.append(f"{rel_path}: CRLF={crlf_count}, bare_LF={bare_lf}")
+
+          if failed:
+              print("ERROR: Protected CRLF files lost CRLF line endings:", file=sys.stderr)
+              for msg in failed:
+                  print(f"  - {msg}", file=sys.stderr)
+              sys.exit(1)
+
+          print(f"OK: All {len(protected_crlf_files)} protected CRLF files preserved 100% CRLF.")
+          PY
diff --git a/css/ai-branching.css b/css/ai-branching.css
index 865096b..54294e9 100644
--- a/css/ai-branching.css
+++ b/css/ai-branching.css
@@ -650,23 +650,6 @@ body.ai-drawer-open .causal-ripple-stack {
 #app #panel #panel-body .astral-scale-card:last-child:nth-child(odd) {
   grid-column: 1 / -1;
 }
-@media (max-width: 680px) {
-  .astral-scales-grid,
-  #app #panel #panel-body .astral-scales-grid {
-    grid-template-columns: 1fr;
-    gap: 0;
-  }
-  .astral-scale-card,
-  .astral-scale-card:nth-child(1),
-  .astral-scale-card:nth-child(2),
-  .astral-scale-card:last-child:nth-child(odd),
-  #app #panel #panel-body .astral-scale-card,
-  #app #panel #panel-body .astral-scale-card:nth-child(1),
-  #app #panel #panel-body .astral-scale-card:nth-child(2),
-  #app #panel #panel-body .astral-scale-card:last-child:nth-child(odd) {
-    grid-column: span 1;
-  }
-}
 
 .as-header {
   display: flex;
@@ -796,11 +779,6 @@ body.ai-drawer-open .causal-ripple-stack {
   grid-template-columns: repeat(2, 1fr);
   gap: 10px;
 }
-@media (max-width: 600px) {
-  .clues-grid {
-    grid-template-columns: 1fr;
-  }
-}
 .clue-tile,
 #app #panel #panel-body .clue-tile {
   padding: 11px 13px;
@@ -1753,7 +1731,7 @@ body.ai-drawer-open .causal-ripple-stack {
   background: var(--ice-button-sheen);
 }
 
-/* ==================== 4. 桌面端抽屉避让 + 移动端、横屏与触控适配 ==================== */
+/* ==================== 4. 桌面端抽屉避让 + 超矮窗口兜底 ==================== */
 @media (min-width: 821px) {
   body.ai-drawer-open #game-screen #stage {
     padding-right: 402px;
@@ -1838,7 +1816,7 @@ body.ai-drawer-open .causal-ripple-stack {
   }
 }
 
-@media (max-width: 820px), (max-height: 500px) {
+@media (max-height: 500px) {
   .ai-drawer {
     top: 0;
     left: 0;
@@ -1882,30 +1860,6 @@ body.ai-drawer-open .causal-ripple-stack {
   }
 }
 
-@media (pointer: coarse) {
-  .aid-icon-btn {
-    min-width: 44px;
-    min-height: 44px;
-    border: 1px solid var(--ice-button-edge);
-    --ice-control-radius: var(--ice-button-radius);
-    border-radius: var(--ice-button-radius);
-    corner-shape: bevel;
-    background: var(--ice-button-glass);
-  }
-  .aid-btn,
-  .aid-starter-chip,
-  #btn-open-ending-forecast,
-  .cd-forecast-btn,
-  #app #panel #panel-body .relics-dashboard .rel-mini-btn,
-  #app #panel #panel-body .relics-dashboard .rel-act-btn,
-  body section#arena-loadout-modal.overlay .end-card.rumor-card .relics-dashboard .rel-mini-btn,
-  body section#arena-loadout-modal.overlay .end-card.rumor-card .relics-dashboard .rel-act-btn,
-  body section#rumor-overlay.overlay .end-card.rumor-card .rumor-choice-btn,
-  body section#rumor-overlay.overlay .end-card.rumor-card .roc-go-btn {
-    min-height: 42px;
-  }
-}
-
 /* ==================== 5. 随身铭记、演武整备与季度传闻板精修 (D09b / D18 / D15) ==================== */
 .rel-svg-ico,
 .bd-svg-ico {
@@ -3182,24 +3136,6 @@ body section#rumor-overlay.overlay .end-card.rumor-card .rcb-main .rel-svg-ico {
   }
 }
 
-@media (max-width: 780px) {
-  .relics-dashboard .arena-staff-strip .ass-grid {
-    grid-template-columns: 1fr;
-  }
-
-  body section#arena-loadout-modal.overlay .end-card.rumor-card .relics-dashboard.is-sandbox .bond-grid,
-  body section#arena-loadout-modal.overlay .end-card.rumor-card .relics-dashboard.is-sandbox .rel-cards-grid {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-  }
-}
-
-@media (max-width: 560px) {
-  body section#arena-loadout-modal.overlay .end-card.rumor-card .relics-dashboard.is-sandbox .bond-grid,
-  body section#arena-loadout-modal.overlay .end-card.rumor-card .relics-dashboard.is-sandbox .rel-cards-grid {
-    grid-template-columns: 1fr;
-  }
-}
-
 @media (prefers-reduced-motion: reduce) {
   #hotspots .hotspot.vignette-spot,
   .hotspot.vignette-spot,
diff --git a/css/ambient-fx.css b/css/ambient-fx.css
index 6aed4a8..6deef97 100644
--- a/css/ambient-fx.css
+++ b/css/ambient-fx.css
@@ -895,7 +895,7 @@ body.ice-palace-lens::after {
   display: none;
 }
 
-/* ---------- 5. 窄屏、720p 矮屏与减弱动态适配 ---------- */
+/* ---------- 5. 720p 矮屏与减弱动态适配 ---------- */
 @media (max-height: 780px) {
   #ice-deduction-modal.overlay {
     padding: 12px;
@@ -964,105 +964,6 @@ body.ice-palace-lens::after {
   }
 }
 
-@media (max-width: 720px) {
-  .idb-head {
-    padding: 16px 18px 14px;
-  }
-
-  .idb-prompt-bar,
-  .idb-body,
-  .idb-foot {
-    padding-left: 18px;
-    padding-right: 18px;
-  }
-
-  .idb-clues-grid {
-    grid-template-columns: 1fr;
-  }
-
-  .idb-prism-panel {
-    grid-template-columns: 1fr;
-    gap: 10px;
-  }
-
-  .idb-seal-sigil {
-    display: none;
-  }
-}
-
-@media (max-width: 680px) {
-  #ice-deduction-modal.overlay {
-    padding: 8px;
-  }
-
-  .idb-shell,
-  .idb-card {
-    clip-path: none;
-    border-radius: 3px;
-    width: calc(100vw - 16px);
-    max-height: calc(100dvh - 16px);
-  }
-
-  .idb-corner {
-    display: none;
-  }
-
-  .idb-head {
-    flex-wrap: wrap;
-    gap: 10px;
-    padding: 14px 16px 12px;
-    position: relative;
-  }
-
-  .idb-head-left {
-    width: 100%;
-    padding-right: 52px;
-  }
-
-  .idb-close-btn {
-    position: absolute;
-    top: 12px;
-    right: 12px;
-    width: 44px;
-    height: 44px;
-    border-radius: 2px;
-  }
-
-  .idb-head-right {
-    width: 100%;
-    padding-right: 0;
-  }
-
-  .idb-progress-pill {
-    width: 100%;
-    justify-content: space-between;
-  }
-
-  .idb-prompt-bar {
-    padding: 10px 16px;
-  }
-
-  .idb-body {
-    padding: 14px 16px 16px;
-  }
-
-  .idb-foot {
-    flex-wrap: nowrap;
-    gap: 8px;
-    padding: 12px 14px calc(12px + env(safe-area-inset-bottom, 0px));
-  }
-
-  .idb-skip-btn,
-  .idb-confirm-btn {
-    min-height: 44px;
-    padding: 8px 12px;
-    flex: 1;
-    white-space: nowrap;
-    font-size: 13px;
-    letter-spacing: 0.04em;
-  }
-}
-
 @media (prefers-reduced-motion: reduce) {
   #ambient-fx-canvas {
     display: none !important;
diff --git a/css/combat.css b/css/combat.css
index dcc93a3..684093b 100644
--- a/css/combat.css
+++ b/css/combat.css
@@ -4966,52 +4966,6 @@ body.cb-battle-active #fx {
   }
 }
 
-@media (hover: none), (pointer: coarse) {
-  #battle-screen .cb-kbd,
-  #arena-overlay .cb-kbd {
-    display: none;
-  }
-
-  #arena-overlay .arena-mode-chip,
-  #battle-screen .cb-tool-btn,
-  #battle-screen .cb-oc-btn,
-  #cb-palace-modal .cp-opt-btn,
-  #cb-palace-modal .tbtn,
-  #cb-result-modal .tbtn {
-    min-height: 42px;
-    border: 1px solid rgba(170, 216, 255, 0.72);
-    --ice-control-radius: var(--ice-button-radius);
-    border-radius: var(--ice-button-radius);
-    corner-shape: bevel;
-    clip-path: var(--ice-button-clip);
-    background: var(--ice-button-blue);
-  }
-
-  #am-close.arena-close-x,
-  #arena-overlay .arena-close-x {
-    width: 44px;
-    height: 44px;
-    min-height: 44px;
-  }
-
-  #cp-close-x {
-    width: 42px;
-    height: 42px;
-    min-height: 42px;
-  }
-
-  .ib-info-btn {
-    width: 30px;
-    height: 30px;
-    font-size: 13px;
-  }
-
-  .cb-trait-pill {
-    min-height: 28px;
-    padding: 3px 10px;
-  }
-}
-
 /* 1280×720 指令坞、战报手账、意图浮框与技能牌精修（置于基础规则之后确保优先级生效） */
 @media (max-width: 1360px), (max-height: 760px) {
   .cb-intent-tip {
@@ -5127,1408 +5081,188 @@ body.cb-battle-active #fx {
   .cb-topbar,
   .cb-arena-field,
   #battle-screen .cb-forecast-bar,
-  .cb-deck {
-    flex: 0 0 auto;
-  }
-
-  .cb-topbar {
-    padding: 7px 12px;
-  }
-
-  .cb-arena-field {
-    min-height: auto;
-    overflow: visible;
-    grid-template-columns: 224px minmax(0, 1fr);
-    gap: 10px;
-    align-items: stretch;
-  }
-
-  .cb-player-stage,
-  .cb-enemy-zone {
-    min-height: auto;
-  }
-
-  .cb-player-stage {
-    justify-content: center;
-  }
-
-  .cb-player-pane {
-    padding: 8px 10px 9px;
-  }
-
-  .cb-p-header {
-    flex-wrap: wrap;
-    gap: 5px 6px;
-    margin-bottom: 6px;
-  }
-
-  .cb-p-name {
-    font-size: 14.5px;
-  }
-
-  .cb-enemy-zone.multi-enemies {
-    flex-wrap: wrap;
-    gap: 8px;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-enemy-card {
-    flex: 1 1 calc(50% - 6px);
-    min-width: 175px;
-    padding: 6px 8px;
-  }
-
-  #battle-screen .cfb-meta {
-    margin-left: 0;
-  }
-
-  .cb-deck {
-    grid-template-columns: 1fr;
-    gap: 9px;
-    padding: 9px 10px;
-  }
-
-  .cb-left-console {
-    flex-direction: row;
-    align-items: stretch;
-  }
-
-  .cb-overcast-box {
-    flex: 0 0 212px;
-    border-bottom: none;
-    border-right: 1px solid var(--cb-hairline);
-    padding: 2px 10px 2px 2px;
-  }
-
-  #battle-screen .cb-log-box {
-    flex: 1;
-    min-height: 68px;
-    max-height: 88px;
-  }
-
-  #battle-screen .cb-skills-grid,
-  #battle-screen .cb-skills-grid.cards-compact,
-  #battle-screen .cb-skills-grid.cards-compact.cols-5 {
-    display: grid;
-    grid-template-columns: repeat(3, minmax(0, 1fr));
-    gap: 7px;
-  }
-
-  #b-actions .cb-skill-card {
-    min-height: 112px;
-    padding: 8px 9px 7px;
-  }
-
-  #battle-screen .cb-skills-grid.cards-compact .cb-skill-card {
-    min-height: 88px;
-  }
-
-  .cb-endturn-btn {
-    min-height: 50px;
-    flex-direction: row;
-    gap: 10px;
-    padding: 8px 16px;
-  }
-}
-
-/* 传统列模式窄桌面 / 150% DPI 缩放 (<1024px)：收敛 6+6 舞台高度，确保 .cb-deck 与技能卡首屏直接完整可见可点 */
-@media (max-width: 1023px) {
-  .cb-arena-field {
-    min-height: 220px;
-    max-height: min(360px, 44vh);
-    max-height: min(360px, 44dvh);
-    overflow-y: auto;
-    overflow-x: hidden;
-    align-items: stretch;
-  }
-
-  #battle-screen .cb-formation-grid,
-  #battle-screen .cb-ally-grid,
-  #battle-screen #cb-ally-formation,
-  #battle-screen #cb-enemy-zone.cb-enemy-grid,
-  #battle-screen #cb-enemy-zone.cb-formation-grid {
-    grid-template-rows: repeat(3, minmax(0, auto));
-    gap: 2px 6px;
-  }
-
-  #battle-screen .cb-slot {
-    padding: 1px 2px 3px;
-  }
-
-  #battle-screen .cb-slot.is-empty {
-    min-height: 16px;
-  }
-
-}
-
-/* 窄横屏桌面 / 平板横屏 (721px–1023px 且高 >520px，如 960×600)：横向三列紧凑操作台，全技能首屏直达 */
-@media (min-width: 721px) and (max-width: 1023px) and (min-height: 521px) and (orientation: landscape) {
-  #battle-screen .cb-shell {
-    gap: 6px;
-    padding: 6px 10px 8px;
-  }
-
-  .cb-topbar {
-    padding: 5px 10px;
-    gap: 4px 10px;
-  }
-
-  .cb-deck {
-    grid-template-columns: 186px minmax(0, 1fr) 96px;
-    gap: 8px;
-    padding: 7px 9px;
-  }
-
-  .cb-left-console {
-    flex-direction: column;
-    gap: 5px;
-  }
-
-  .cb-overcast-box {
-    flex: 0 0 auto;
-    border-right: none;
-    border-bottom: 1px solid var(--cb-hairline);
-    padding: 2px 2px 5px;
-  }
-
-  #battle-screen .cb-log-box {
-    min-height: 52px;
-    max-height: 76px;
-  }
-
-  #b-actions .cb-skill-card {
-    min-height: 76px;
-    padding: 6px 8px 5px;
-  }
-
-  #battle-screen .cb-skills-grid.cards-compact .cb-skill-card {
-    min-height: 70px;
-  }
-
-  .cb-endturn-btn {
-    min-height: 84px;
-    flex-direction: column;
-    gap: 4px;
-    padding: 8px 6px;
-  }
-}
-
-/* 移动端竖屏精雕 & 安卓 Chrome 桌面版网站竖屏防挤压
-   (<=720px | 竖屏 <=1120px | 宽高比 <=4/5 · 严格不影响 1440×900 / 1280×720 / 844×390) */
-@media (max-width: 720px), (orientation: portrait) and (max-width: 1120px), (max-aspect-ratio: 4/5) {
-  #arena-overlay {
-    padding: 8px;
-  }
-
-  .arena-hub-card {
-    max-height: calc(100vh - 16px);
-    max-height: calc(100dvh - 16px);
-    border-radius: 3px;
-  }
-
-  .arena-hub-head {
-    flex-direction: column;
-    align-items: stretch;
-    padding: 9px 12px;
-    gap: 6px;
-  }
-
-  .arena-head-top {
-    display: flex;
-    justify-content: space-between;
-    align-items: center;
-    gap: 10px;
-    width: 100%;
-  }
-
-  .arena-title-row {
-    order: 0;
-  }
-
-  .arena-mode-bar {
-    order: 0;
-    width: 100%;
-    flex-wrap: wrap;
-    justify-content: space-between;
-    gap: 6px 10px;
-  }
-
-  .arena-sandbox-pill {
-    display: none;
-  }
-
-  .arena-mode-group {
-    flex-wrap: wrap;
-    gap: 12px;
-  }
-
-  .arena-title-crest {
-    width: 32px;
-    height: 32px;
-  }
-
-  .arena-hub-title {
-    font-size: 15.5px;
-  }
-
-  .arena-hub-sub {
-    font-size: 11px;
-    line-height: 1.38;
-    white-space: normal;
-    display: -webkit-box;
-    -webkit-line-clamp: 2;
-    -webkit-box-orient: vertical;
-    overflow: hidden;
-  }
-
-  #arena-overlay .arena-mode-chip {
-    min-height: 42px;
-    padding: 6px 4px;
-    font-size: 11.5px;
-  }
-
-  #arena-overlay .arena-loadout-bar .arena-mode-chip {
-    padding: 6px 10px;
-  }
-
-  #am-close.arena-close-x,
-  #arena-overlay .arena-close-x {
-    order: 0;
-    width: 42px;
-    height: 42px;
-    min-height: 42px;
-    font-size: 20px;
-  }
-
-  .arena-scroll-body {
-    padding: 8px 10px 12px;
-  }
-
-  #arena-overlay .arena-loadout-bar {
-    padding: 4px 2px 8px;
-    gap: 6px;
-    margin-bottom: 8px;
-  }
-
-  .arena-stage-grid {
-    grid-template-columns: 1fr;
-    gap: 9px;
-  }
-
-  .arena-stage-card {
-    min-height: 158px;
-    padding: 9px 11px 8px;
-  }
-
-  /* 战斗剧场 100dvh 三段式锁高网格：顶栏 + 可滚战场 + 底部拇指操作台 */
-  #battle-screen .cb-shell {
-    display: grid;
-    grid-template-columns: minmax(0, 1fr);
-    grid-template-rows: auto minmax(0, 1fr) auto;
-    grid-auto-rows: auto;
-    width: 100%;
-    max-width: 100vw;
-    height: 100vh;
-    height: 100dvh;
-    overflow: hidden;
-    padding: 6px 8px max(8px, env(safe-area-inset-bottom));
-    gap: 6px;
-  }
-
-  .cb-topbar,
-  .cb-arena-field,
-  #battle-screen .cb-forecast-bar,
-  .cb-deck {
-    min-width: 0;
-    max-width: 100%;
-  }
-
-  .cb-topbar {
-    flex-direction: column;
-    align-items: stretch;
-    padding: 5px 8px;
-    gap: 4px;
-    border-radius: 2px;
-  }
-
-  .cb-stage-info {
-    flex-wrap: nowrap;
-    gap: 6px;
-    width: 100%;
-    max-width: 100%;
-    min-width: 0;
-    overflow: hidden;
-  }
-
-  .cb-wave-pill,
-  .cb-turn-badge {
-    flex-shrink: 0;
-    white-space: nowrap;
-  }
-
-  .cb-wave-pill {
-    padding: 0 6px 0 0;
-    letter-spacing: 0.04em;
-  }
-
-  .cb-turn-badge {
-    gap: 5px;
-  }
-
-  .cb-stage-title {
-    min-width: 0;
-    flex: 1 1 0;
-    font-size: 12.5px;
-    letter-spacing: 0.01em;
-    white-space: nowrap;
-    overflow: hidden;
-    text-overflow: ellipsis;
-  }
-
-  .cb-meters {
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    scrollbar-width: none;
-    gap: 6px;
-  }
-
-  .cb-meter-pill {
-    padding: 2px 4px;
-    font-size: 11px;
-    white-space: nowrap;
-    flex-shrink: 0;
-  }
-
-  .cb-top-tools {
-    flex-wrap: nowrap;
-    overflow: hidden;
-    gap: 0;
-    width: 100%;
-    min-width: 0;
-    border-top: 1px solid var(--cb-hairline-soft);
-    padding-top: 2px;
-  }
-
-  #battle-screen .cb-tool-btn {
-    min-height: 40px;
-    padding: 4px 6px;
-    gap: 3px;
-    font-size: 11px;
-    white-space: nowrap;
-    flex-shrink: 0;
-  }
-
-  #battle-screen .cb-tool-btn svg {
-    width: 12px;
-    height: 12px;
-    flex-shrink: 0;
-  }
-
-  #battle-screen .cb-tool-btn.wand-btn .cb-wand-art {
-    width: 15px;
-    height: 15px;
-    flex-shrink: 0;
-  }
-
-  #battle-screen .cb-tool-btn.palace-btn {
-    flex: 1 1 auto;
-    min-width: 0;
-    overflow: hidden;
-    justify-content: center;
-  }
-
-  #battle-screen .cb-tool-btn .cb-palace-detail {
-    display: none;
-  }
-
-  #battle-screen .cb-tool-btn .cb-btn-txt {
-    min-width: 0;
-    overflow: hidden;
-    text-overflow: ellipsis;
-    white-space: nowrap;
-  }
-
-  .cb-arena-field {
-    display: flex;
-    flex-direction: column;
-    gap: 5px;
-    padding: 0 0 8px;
-    min-height: 0;
-    max-height: none;
-    overflow-y: auto;
-    overflow-x: hidden;
-    overscroll-behavior: contain;
-    -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 calc(100% - 10px), rgba(0, 0, 0, 0.45) 100%);
-    mask-image: linear-gradient(180deg, #000 0%, #000 calc(100% - 10px), rgba(0, 0, 0, 0.45) 100%);
-  }
-
-  /* 紧凑水平主角信息条：46×46 银框头像 + 血蓝双条 + 单行可滑状态（省出 210px+） */
-  .cb-player-stage {
-    flex: 0 0 auto;
-    flex-direction: row;
-    align-items: center;
-    gap: 8px;
-    padding: 5px 9px;
-    border-radius: 3px;
-    background: rgba(250, 251, 253, 0.94);
-    border: 1px solid var(--cb-hairline);
-    border-top: 2px solid var(--cb-sapphire);
-    box-shadow: 0 5px 14px rgba(18, 24, 34, 0.06);
-  }
-
-  .cb-player-pane {
-    flex: 1;
-    min-width: 0;
-    padding: 0;
-    border: none;
-    background: transparent;
-    backdrop-filter: none;
-    -webkit-backdrop-filter: none;
-    box-shadow: none;
-  }
-
-  .cb-p-header {
-    flex-wrap: nowrap;
-    margin-bottom: 4px;
-    padding-bottom: 3px;
-    gap: 6px;
-  }
-
-  .cb-p-name {
-    font-size: 13.5px;
-    white-space: nowrap;
-    overflow: hidden;
-    text-overflow: ellipsis;
-  }
-
-  .cb-p-sub {
-    display: none;
-  }
-
-  .cb-player-pane .cb-bars-wrap {
-    display: grid;
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-    gap: 6px;
-  }
-
-  .cb-player-pane .cb-buff-list {
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    overflow-y: hidden;
-    max-height: none;
-    scrollbar-width: none;
-    margin-top: 4px;
-    gap: 4px;
-    padding-right: 22px;
-    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 24px), transparent 100%);
-    mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 24px), transparent 100%);
-  }
-
-  .cb-player-pane .cb-buff-chip {
-    flex-shrink: 0;
-    white-space: nowrap;
-  }
-
-  /* 敌方双列布局：四狼双排首屏完整露出 HP 条 + 双行非截断意图 */
-  .cb-enemy-zone {
-    flex: 1 0 auto;
-    align-items: stretch;
-    min-width: 0;
-  }
-
-  .cb-enemy-zone.multi-enemies {
-    display: grid;
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-    align-content: start;
-    gap: 6px;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-enemy-card {
-    min-width: 0;
-    justify-content: flex-start;
-    padding: 0 2px;
-  }
-
-  .cb-intent-banner {
-    padding: 5px 7px;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-intent-banner {
-    padding: 3px 6px;
-    font-size: 11px;
-  }
-
-  .ib-row {
-    flex-wrap: wrap;
-    gap: 3px 4px;
-  }
-
-  .ib-stance-tag {
-    order: 1;
-    padding: 1px 5px;
-  }
-
-  .ib-dmg-pill {
-    order: 2;
-    margin-left: auto;
-    padding: 1px 4px;
-    font-size: 11px;
-  }
-
-  .ib-info-btn {
-    position: relative;
-    z-index: 2;
-    order: 2;
-    width: 32px;
-    height: 32px;
-    min-width: 32px;
-    min-height: 32px;
-    font-size: 12px;
-  }
-
-  .ib-info-btn::after {
-    content: "";
-    position: absolute;
-    inset: -4px;
-  }
-
-  .ib-move-name {
-    order: 3;
-    flex: 1 0 100%;
-    font-size: 11.5px;
-    line-height: 1.28;
-    white-space: nowrap;
-    overflow: hidden;
-    text-overflow: ellipsis;
-  }
-
-  .cb-enemy-zone.multi-enemies .ib-move-name {
-    font-size: 11px;
-    line-height: 1.24;
-  }
-
-  .cb-e-plate {
-    padding: 6px 8px;
-    border-radius: 3px;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-e-plate {
-    padding: 4px 6px;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-e-info {
-    margin-bottom: 3px;
-  }
-
-  .cb-e-name {
-    flex-direction: column;
-    align-items: flex-start;
-    gap: 4px;
-    font-size: 13px;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-e-name {
-    flex-direction: row;
-    align-items: center;
-    justify-content: space-between;
-    gap: 3px;
-    font-size: 12px;
-  }
-
-  .cb-e-title {
-    width: 100%;
-    white-space: nowrap;
-    overflow: hidden;
-    text-overflow: ellipsis;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-e-title {
-    width: auto;
-    flex: 1 1 auto;
-    min-width: 0;
-  }
-
-  .cb-e-badges {
-    width: 100%;
-    flex-wrap: wrap;
-    gap: 4px;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-e-badges {
-    width: auto;
-    flex-wrap: nowrap;
-    gap: 3px;
-    flex-shrink: 0;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-bars-wrap {
-    gap: 3px;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-stat-top {
-    font-size: 11px;
-  }
-
-  .cb-trait-pill {
-    min-height: 22px;
-    padding: 1px 5px;
-  }
-
-  .cb-e-plate .cb-buff-list {
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    scrollbar-width: none;
-    margin-top: 4px;
-  }
-
-  .cb-e-plate .cb-buff-chip {
-    flex-shrink: 0;
-    white-space: nowrap;
-  }
-
-  #battle-screen .cb-forecast-bar:not(.active) {
-    display: none;
-  }
-
-  #battle-screen .cb-forecast-bar.active {
-    padding: 5px 9px;
-    min-height: 28px;
-    font-size: 11px;
-    gap: 4px 7px;
-  }
-
-  /* 底部拇指操作台：完整不截断蓝耗倾注栏 + 渐隐横滑手牌轨 + 42px 蓝宝石结束回合 */
-  .cb-deck {
-    display: flex;
-    flex-direction: column;
-    gap: 4px;
-    padding: 5px 8px max(8px, env(safe-area-inset-bottom));
-    border-radius: 3px;
-  }
-
-  .cb-left-console {
-    flex-direction: row;
-    align-items: center;
-    gap: 6px;
-    min-width: 0;
-  }
-
-  #battle-screen .cb-log-box {
-    display: none;
-  }
-
-  .cb-overcast-box {
-    flex: 1;
-    min-width: 0;
-    display: flex;
-    flex-direction: column;
-    align-items: stretch;
-    gap: 4px;
-    padding: 2px 2px 5px;
-    border-right: none;
-    border-bottom: 1px solid var(--cb-hairline-soft);
-  }
-
-  .cb-oc-head {
-    flex: 1 1 auto;
-    max-width: none;
-    width: 100%;
-    min-width: 0;
-    flex-direction: row;
-    align-items: center;
-    justify-content: space-between;
-    margin-bottom: 0;
-    gap: 6px;
-  }
-
-  .cb-oc-head > span:first-child {
-    display: inline-flex;
-    font-size: 11px;
-    color: var(--cb-ink-muted);
-  }
-
-  .cb-oc-mult {
-    width: auto;
-    flex: 1 1 auto;
-    text-align: right;
-    white-space: nowrap;
-    overflow: visible;
-    text-overflow: clip;
-  }
-
-  .cb-oc-seg {
-    width: 100%;
-    flex: 0 0 auto;
-    gap: 0;
-  }
-
-  #battle-screen .cb-oc-btn {
-    min-height: 34px;
-    padding: 4px 5px;
-    font-size: 11px;
-    white-space: nowrap;
-  }
-
-  #battle-screen #b-actions.cb-skills-grid,
-  #battle-screen #b-actions.cb-skills-grid.cards-compact,
-  #battle-screen #b-actions.cb-skills-grid.cards-compact.cols-5 {
-    display: flex;
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    overflow-y: hidden;
-    scroll-snap-type: x mandatory;
-    -webkit-overflow-scrolling: touch;
-    gap: 8px;
-    padding: 2px 22px 3px 1px;
-    width: 100%;
-    min-width: 0;
-    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 24px), transparent 100%);
-    mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 24px), transparent 100%);
-  }
-
-  #battle-screen #b-actions .cb-skill-card {
-    flex: 0 0 calc(46% - 4px);
-    min-width: 148px;
-    max-width: 176px;
-    min-height: 88px;
-    padding: 6px 8px;
-    scroll-snap-align: start;
-  }
-
-  #battle-screen #b-actions .cb-skill-card .csc-desc {
-    display: -webkit-box;
-    -webkit-line-clamp: 2;
-    -webkit-box-orient: vertical;
-    overflow: hidden;
-  }
-
-  .cb-endturn-btn {
-    width: 100%;
-    min-height: 44px;
-    height: 44px;
-    flex-direction: row;
-    gap: 8px;
-    padding: 6px 14px;
-  }
-
-  .cb-endturn-btn::before {
-    inset: 3px;
-  }
-
-  .cb-endturn-seal {
-    width: 22px;
-    height: 22px;
-  }
-
-  .cb-palace-modal,
-  .cb-result-modal {
-    padding: 10px;
-  }
-
-  .cp-head,
-  .cr-head {
-    padding: 12px 14px;
-  }
-
-  .cp-body,
-  .cr-body {
-    padding: 13px 14px 16px;
-  }
-
-  .crtb-grid,
-  .cr-metrics {
-    grid-template-columns: 1fr;
-  }
-
-  #cb-palace-modal .end-btns,
-  #cb-result-modal .end-btns {
-    justify-content: stretch;
-  }
-
-  #cb-palace-modal .tbtn,
-  #cb-result-modal .tbtn {
-    flex: 1;
-    border: 1px solid rgba(170, 216, 255, 0.72);
-    --ice-control-radius: var(--ice-button-radius);
-    border-radius: var(--ice-button-radius);
-    corner-shape: bevel;
-    clip-path: var(--ice-button-clip);
-    background: var(--ice-button-blue);
-  }
-}
-
-/* 安卓 Chrome「桌面版网站」高竖屏精调 (721px–1120px 竖屏：放大透明魔物与手牌，消除窄屏过缩) */
-@media (min-width: 721px) and (orientation: portrait) and (max-width: 1120px),
-       (min-width: 721px) and (max-aspect-ratio: 4/5) {
-  .arena-stage-grid {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-    gap: 10px;
-  }
-
-  .cb-enemy-zone.multi-enemies {
-    align-content: center;
-    gap: 16px 14px;
-  }
-
-  #battle-screen #b-actions .cb-skill-card {
-    flex: 0 0 184px;
-    min-width: 184px;
-    max-width: 196px;
-    min-height: 112px;
-    padding: 8px 10px;
-  }
-}
-
-/* 移动端横屏精雕 (max-height: 520px & landscape · 844×390 零重叠三段锁高 + 四狼四卡齐平) */
-@media (max-height: 520px) and (orientation: landscape) {
-  #arena-overlay {
-    padding: 6px 12px;
-  }
-
-  .arena-hub-card {
-    max-height: calc(100vh - 12px);
-    max-height: calc(100dvh - 12px);
-  }
-
-  .arena-hub-head {
-    flex-direction: row;
-    align-items: center;
-    justify-content: space-between;
-    padding: 5px 14px;
-    gap: 8px;
-  }
-
-  .arena-head-top {
-    display: contents;
-  }
-
-  .arena-title-row {
-    order: 1;
-    flex: 1 1 auto;
-    min-width: 0;
-    gap: 8px;
-  }
-
-  .arena-title-crest {
-    width: 30px;
-    height: 30px;
-  }
-
-  .arena-hub-title {
-    font-size: 15px;
-    white-space: nowrap;
-    overflow: hidden;
-    text-overflow: ellipsis;
-  }
-
-  .arena-hub-sub,
-  .arena-sandbox-pill {
-    display: none;
-  }
-
-  .arena-mode-bar {
-    order: 2;
-    width: auto;
-    flex: 0 0 auto;
-    flex-wrap: nowrap;
-    gap: 8px;
-  }
-
-  #arena-overlay .arena-mode-chip {
-    min-height: 40px;
-    min-width: 40px;
-    padding: 6px 8px;
-    font-size: 11.5px;
-    white-space: nowrap;
-  }
-
-  #am-close.arena-close-x,
-  #arena-overlay .arena-close-x {
-    order: 3;
-    width: 40px;
-    height: 40px;
-    min-width: 40px;
-    min-height: 40px;
-    font-size: 18px;
-  }
-
-  .arena-scroll-body {
-    padding: 6px 12px 10px;
-  }
-
-  #arena-overlay .arena-loadout-bar {
-    padding: 4px 2px 6px;
-    gap: 6px;
-    margin-bottom: 7px;
-  }
-
-  .arena-stage-grid {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-    gap: 8px;
-  }
-
-  .arena-stage-card {
-    min-height: 152px;
-    padding: 8px 10px 7px;
-  }
-
-  /* 战斗剧场严格三段锁高：Row 2 独立内部滚动，确保 0px 重叠 */
-  #battle-screen .cb-shell {
-    display: grid;
-    grid-template-columns: minmax(0, 1fr);
-    grid-template-rows: auto minmax(0, 1fr) auto;
-    grid-auto-rows: auto;
-    width: 100%;
-    max-width: 100vw;
-    height: 100vh;
-    height: 100dvh;
-    overflow: hidden;
-    padding: 4px 10px max(6px, env(safe-area-inset-bottom));
-    gap: 4px;
-  }
-
-  .cb-topbar,
-  .cb-arena-field,
-  #battle-screen .cb-forecast-bar,
-  .cb-deck {
-    min-width: 0;
-    max-width: 100%;
-  }
-
-  .cb-topbar {
-    flex-direction: row;
-    flex-wrap: nowrap;
-    align-items: center;
-    overflow: hidden;
-    padding: 3px 8px;
-    gap: 5px 8px;
-    border-radius: 2px;
-  }
-
-  .cb-stage-info {
-    flex-wrap: nowrap;
-    min-width: 0;
-    flex: 1 1 auto;
-    gap: 6px;
-  }
-
-  .cb-wave-pill,
-  .cb-turn-badge {
-    flex-shrink: 0;
-    white-space: nowrap;
-  }
-
-  .cb-wave-pill {
-    padding: 0 6px 0 0;
-    letter-spacing: 0.05em;
-  }
-
-  .cb-turn-badge {
-    gap: 5px;
-  }
-
-  .cb-stage-title {
-    min-width: 0;
-    flex: 1 1 auto;
-    font-size: 12.5px;
-    letter-spacing: 0.01em;
-    white-space: nowrap;
-    overflow: hidden;
-    text-overflow: ellipsis;
-  }
-
-  .cb-meters {
-    flex-wrap: nowrap;
-    flex-shrink: 0;
-    gap: 6px;
-  }
-
-  .cb-meter-pill {
-    padding: 2px 5px;
-    font-size: 11px;
-    white-space: nowrap;
-  }
-
-  .cb-meter-pill .cb-mini-bar {
-    width: 36px;
-  }
-
-  .cb-top-tools {
-    flex-wrap: nowrap;
-    flex-shrink: 0;
-    width: auto;
-    overflow: visible;
-    gap: 1px;
-    border-top: none;
-    padding-top: 0;
-  }
-
-  #battle-screen .cb-tool-btn {
-    min-height: 36px;
-    padding: 4px 7px;
-    gap: 4px;
-    font-size: 11px;
-    white-space: nowrap;
-    flex-shrink: 0;
-  }
-
-  #battle-screen .cb-tool-btn.palace-btn {
-    flex: 0 0 auto;
-  }
-
-  #battle-screen .cb-tool-btn .cb-palace-detail {
-    display: none;
-  }
-
-  .cb-arena-field {
-    display: grid;
-    grid-template-columns: 188px minmax(0, 1fr);
-    gap: 8px;
-    padding: 0;
-    min-height: 0;
-    max-height: none;
-    height: 100%;
-    overflow-y: auto;
-    overflow-x: hidden;
-    overscroll-behavior: contain;
-    align-items: start;
-    -webkit-mask-image: none;
-    mask-image: none;
-  }
-
-  /* 左侧 188px 紧凑主角面板 + 36×36 银框头像 */
-  .cb-player-stage {
-    position: relative;
-    flex-direction: column;
-    align-items: stretch;
-    gap: 0;
-    padding: 6px 8px;
-    border-radius: 3px;
-    background: rgba(250, 251, 253, 0.94);
-    border: 1px solid var(--cb-hairline);
-    border-top: 2px solid var(--cb-sapphire);
-    box-shadow: 0 5px 14px rgba(18, 24, 34, 0.06);
-  }
-
-  .cb-player-pane {
-    padding: 0;
-    border: none;
-    background: transparent;
-    backdrop-filter: none;
-    -webkit-backdrop-filter: none;
-    box-shadow: none;
-  }
-
-  .cb-p-header {
-    padding-left: 44px;
-    padding-bottom: 3px;
-    min-height: 36px;
-    margin-bottom: 4px;
-    flex-direction: column;
-    align-items: flex-start;
-    justify-content: center;
-    gap: 2px;
-  }
-
-  .cb-p-name {
-    font-size: 12.5px;
-    white-space: nowrap;
-    overflow: hidden;
-    text-overflow: ellipsis;
-    max-width: 100%;
-  }
-
-  .cb-p-sub {
-    display: none;
-  }
-
-  .cb-ap-row {
-    padding: 1px 0 2px;
-    gap: 4px;
-  }
-
-  .cb-player-pane .cb-bars-wrap {
-    display: flex;
-    flex-direction: column;
-    gap: 4px;
-  }
-
-  .cb-player-pane .cb-buff-list {
-    flex-wrap: wrap;
-    gap: 3px;
-    max-height: 44px;
-    overflow-y: auto;
-    overflow-x: hidden;
-    margin-top: 4px;
-    padding-right: 0;
-    -webkit-mask-image: none;
-    mask-image: none;
-  }
-
-  .cb-player-pane .cb-buff-chip {
-    flex-shrink: 0;
-    white-space: nowrap;
-    padding: 1px 5px;
-    font-size: 11px;
-  }
-
-  /* 右侧敌方区：四狼同屏流体排列，全血条 100% 首屏可见 */
-  .cb-enemy-zone {
-    min-width: 0;
-    align-items: stretch;
-  }
-
-  .cb-enemy-zone.multi-enemies {
-    display: flex;
-    flex-wrap: nowrap;
-    justify-content: flex-start;
-    align-items: flex-start;
-    overflow-x: auto;
-    overflow-y: hidden;
-    gap: 5px;
-    padding-bottom: 2px;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-enemy-card {
-    flex: 1 1 0;
-    min-width: 136px;
-    max-width: 184px;
-    justify-content: flex-start;
-    gap: 2px;
-    padding: 0 1px;
-  }
-
-  .cb-intent-banner {
-    padding: 3px 6px;
-  }
-
-  .ib-info-btn {
-    position: relative;
-    z-index: 2;
-    width: 28px;
-    height: 28px;
-    min-width: 28px;
-    min-height: 28px;
-    font-size: 11.5px;
-  }
-
-  .ib-info-btn::after {
-    content: "";
-    position: absolute;
-    top: 50%;
-    left: 50%;
-    width: 38px;
-    height: 38px;
-    transform: translate(-50%, -50%);
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-intent-banner {
-    padding: 3px 5px;
-  }
-
-  .cb-enemy-zone.multi-enemies .ib-row {
-    gap: 2px 3px;
-  }
-
-  .cb-enemy-zone.multi-enemies .ib-stance-tag {
-    padding: 1px 4px;
-    letter-spacing: 0;
-  }
-
-  .cb-enemy-zone.multi-enemies .ib-dmg-pill {
-    padding: 1px 3px;
-    letter-spacing: -0.02em;
-  }
-
-  .cb-e-plate {
-    padding: 4px 7px;
-    border-radius: 3px;
-  }
-
-  .cb-enemy-zone.multi-enemies .cb-e-plate {
-    padding: 4px 5px;
+  .cb-deck {
+    flex: 0 0 auto;
   }
 
-  #battle-screen .cb-e-plate .cb-stat-track {
-    height: 6px;
+  .cb-topbar {
+    padding: 7px 12px;
   }
 
-  .cb-e-info {
-    margin-bottom: 2px;
+  .cb-arena-field {
+    min-height: auto;
+    overflow: visible;
+    grid-template-columns: 224px minmax(0, 1fr);
+    gap: 10px;
+    align-items: stretch;
   }
 
-  .cb-e-name {
-    flex-direction: row;
-    align-items: center;
-    justify-content: space-between;
-    font-size: 11.5px;
-    gap: 2px;
+  .cb-player-stage,
+  .cb-enemy-zone {
+    min-height: auto;
   }
 
-  .cb-e-badges {
-    gap: 2px;
+  .cb-player-stage {
+    justify-content: center;
   }
 
-  .cb-elem-tag {
-    padding: 1px 4px;
+  .cb-player-pane {
+    padding: 8px 10px 9px;
   }
 
-  .cb-trait-pill {
-    min-height: 19px;
-    padding: 0 4px;
+  .cb-p-header {
+    flex-wrap: wrap;
+    gap: 5px 6px;
+    margin-bottom: 6px;
   }
 
-  .cb-e-plate .cb-buff-list {
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    scrollbar-width: none;
-    margin-top: 3px;
+  .cb-p-name {
+    font-size: 14.5px;
   }
 
-  .cb-e-plate .cb-buff-chip {
-    flex-shrink: 0;
-    white-space: nowrap;
-    padding: 1px 5px;
+  .cb-enemy-zone.multi-enemies {
+    flex-wrap: wrap;
+    gap: 8px;
   }
 
-  #battle-screen .cb-forecast-bar:not(.active) {
-    display: none;
+  .cb-enemy-zone.multi-enemies .cb-enemy-card {
+    flex: 1 1 calc(50% - 6px);
+    min-width: 175px;
+    padding: 6px 8px;
   }
 
-  #battle-screen .cb-forecast-bar.active {
-    min-height: 24px;
-    padding: 3px 10px;
-    font-size: 11px;
-    gap: 4px 8px;
+  #battle-screen .cfb-meta {
+    margin-left: 0;
   }
 
   .cb-deck {
-    display: grid;
-    grid-template-columns: 162px minmax(0, 1fr) 86px;
-    gap: 6px;
-    padding: 5px 8px;
-    border-radius: 3px;
+    grid-template-columns: 1fr;
+    gap: 9px;
+    padding: 9px 10px;
   }
 
   .cb-left-console {
-    flex-direction: column;
-    justify-content: center;
-    gap: 0;
-  }
-
-  #battle-screen .cb-log-box {
-    display: none;
+    flex-direction: row;
+    align-items: stretch;
   }
 
   .cb-overcast-box {
-    flex: none;
-    display: block;
-    padding: 2px 4px;
+    flex: 0 0 212px;
     border-bottom: none;
-    border-right: none;
+    border-right: 1px solid var(--cb-hairline);
+    padding: 2px 10px 2px 2px;
   }
 
-  .cb-oc-head {
-    flex-direction: column;
-    align-items: flex-start;
-    max-width: none;
-    margin-bottom: 4px;
-    font-size: 11px;
+  #battle-screen .cb-log-box {
+    flex: 1;
+    min-height: 68px;
+    max-height: 88px;
   }
 
-  .cb-oc-head > span:first-child {
-    display: none;
+  #battle-screen .cb-skills-grid,
+  #battle-screen .cb-skills-grid.cards-compact,
+  #battle-screen .cb-skills-grid.cards-compact.cols-5 {
+    display: grid;
+    grid-template-columns: repeat(3, minmax(0, 1fr));
+    gap: 7px;
   }
 
-  .cb-oc-mult {
-    width: 100%;
-    text-align: left;
+  #b-actions .cb-skill-card {
+    min-height: 112px;
+    padding: 8px 9px 7px;
   }
 
-  .cb-oc-seg {
-    grid-template-columns: 0.78fr 1.11fr 1.11fr;
-    gap: 0;
+  #battle-screen .cb-skills-grid.cards-compact .cb-skill-card {
+    min-height: 88px;
   }
 
-  #battle-screen .cb-oc-btn {
-    min-height: 38px;
-    padding: 3px 2px;
-    font-size: 11px;
-    white-space: nowrap;
+  .cb-endturn-btn {
+    min-height: 50px;
+    flex-direction: row;
+    gap: 10px;
+    padding: 8px 16px;
   }
+}
 
-  #battle-screen #b-actions.cb-skills-grid,
-  #battle-screen #b-actions.cb-skills-grid.cards-compact,
-  #battle-screen #b-actions.cb-skills-grid.cards-compact.cols-5 {
-    display: flex;
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    overflow-y: hidden;
-    scroll-snap-type: x mandatory;
-    gap: 6px;
-    padding: 1px 0 2px;
-    -webkit-mask-image: none;
-    mask-image: none;
+/* 传统列模式窄桌面 / 150% DPI 缩放 (<1024px)：收敛 6+6 舞台高度，确保 .cb-deck 与技能卡首屏直接完整可见可点 */
+@media (max-width: 1023px) {
+  .cb-arena-field {
+    min-height: 220px;
+    max-height: min(360px, 44vh);
+    max-height: min(360px, 44dvh);
+    overflow-y: auto;
+    overflow-x: hidden;
+    align-items: stretch;
   }
 
-  #battle-screen #b-actions .cb-skill-card {
-    flex: 0 0 calc((100% - 18px) / 4);
-    min-width: 130px;
-    max-width: 162px;
-    min-height: 76px;
-    padding: 5px 7px;
-    scroll-snap-align: start;
+  #battle-screen .cb-formation-grid,
+  #battle-screen .cb-ally-grid,
+  #battle-screen #cb-ally-formation,
+  #battle-screen #cb-enemy-zone.cb-enemy-grid,
+  #battle-screen #cb-enemy-zone.cb-formation-grid {
+    grid-template-rows: repeat(3, minmax(0, auto));
+    gap: 2px 6px;
   }
 
-  #battle-screen #b-actions .cb-skill-card .csc-head {
-    margin-bottom: 2px;
+  #battle-screen .cb-slot {
+    padding: 1px 2px 3px;
   }
 
-  #battle-screen #b-actions .cb-skill-card .csc-name-row {
-    margin-bottom: 2px;
+  #battle-screen .cb-slot.is-empty {
+    min-height: 16px;
   }
 
-  #battle-screen #b-actions .cb-skill-card .csc-name {
-    font-size: 12.5px;
-    line-height: 1.2;
+}
+
+/* 窄横屏桌面 / 平板横屏 (721px–1023px 且高 >520px，如 960×600)：横向三列紧凑操作台，全技能首屏直达 */
+@media (min-width: 721px) and (max-width: 1023px) and (min-height: 521px) and (orientation: landscape) {
+  #battle-screen .cb-shell {
+    gap: 6px;
+    padding: 6px 10px 8px;
   }
 
-  #battle-screen #b-actions .cb-skill-card .csc-desc {
-    display: -webkit-box;
-    -webkit-line-clamp: 1;
-    -webkit-box-orient: vertical;
-    overflow: hidden;
-    line-height: 1.28;
+  .cb-topbar {
+    padding: 5px 10px;
+    gap: 4px 10px;
   }
 
-  #battle-screen #b-actions .cb-skill-card .csc-foot {
-    margin-top: 3px;
-    padding-top: 3px;
+  .cb-deck {
+    grid-template-columns: 186px minmax(0, 1fr) 96px;
+    gap: 8px;
+    padding: 7px 9px;
   }
 
-  .cb-endturn-btn {
-    width: 100%;
-    height: 100%;
-    min-height: 76px;
+  .cb-left-console {
     flex-direction: column;
-    gap: 2px;
-    padding: 4px;
+    gap: 5px;
+  }
+
+  .cb-overcast-box {
+    flex: 0 0 auto;
+    border-right: none;
+    border-bottom: 1px solid var(--cb-hairline);
+    padding: 2px 2px 5px;
   }
 
-  .cb-endturn-btn::before {
-    inset: 3px;
+  #battle-screen .cb-log-box {
+    min-height: 52px;
+    max-height: 76px;
   }
 
-  .cb-endturn-seal {
-    width: 20px;
-    height: 20px;
+  #b-actions .cb-skill-card {
+    min-height: 76px;
+    padding: 6px 8px 5px;
   }
 
-  .cb-endturn-main {
-    font-size: 12px;
+  #battle-screen .cb-skills-grid.cards-compact .cb-skill-card {
+    min-height: 70px;
   }
 
-  .cb-endturn-btn small {
-    font-size: 11px;
+  .cb-endturn-btn {
+    min-height: 84px;
+    flex-direction: column;
+    gap: 4px;
+    padding: 8px 6px;
   }
 }
 
@@ -8719,78 +7453,6 @@ body.cb-battle-active #fx {
   }
 }
 
-@media (max-width: 720px) {
-  #battle-screen .cb-arena-field {
-    grid-template-columns: minmax(0, 1fr);
-    grid-template-rows: auto;
-    height: auto;
-    min-height: 0;
-    max-height: none;
-    padding: 4px;
-    gap: 6px;
-    overflow: visible;
-  }
-
-  #battle-screen .cb-arena-field > #cb-player-stage,
-  #battle-screen .cb-arena-field > #cb-enemy-zone {
-    grid-column: 1;
-    grid-row: auto;
-    position: relative;
-    height: auto;
-  }
-
-  #battle-screen #cb-party-panes,
-  #battle-screen #cb-target-detail-pane {
-    position: relative;
-    left: auto;
-    right: auto;
-    bottom: auto;
-    width: 100%;
-    max-width: 100%;
-    height: auto;
-    max-height: none;
-  }
-
-  #battle-screen #cb-party-panes[data-party-layout="1-2"],
-  #battle-screen #cb-party-panes:not([data-party-layout="3-6"]) {
-    flex-direction: column;
-  }
-
-  #battle-screen #cb-party-panes[data-party-layout="1-2"] #cb-player-pane,
-  #battle-screen #cb-party-panes[data-party-layout="1-2"] #cb-ally-pane,
-  #battle-screen #cb-party-panes[data-party-layout="1-2"] .cb-ally-pane,
-  #battle-screen #cb-party-panes:not([data-party-layout="3-6"]) #cb-player-pane,
-  #battle-screen #cb-party-panes:not([data-party-layout="3-6"]) #cb-ally-pane,
-  #battle-screen #cb-party-panes:not([data-party-layout="3-6"]) .cb-ally-pane {
-    height: auto;
-    min-height: 44px;
-    max-height: none;
-  }
-
-  #battle-screen #cb-party-panes[data-party-layout="3-6"] {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-  }
-
-  #battle-screen .cb-deck {
-    grid-template-columns: 1fr;
-  }
-
-  #battle-screen #b-actions,
-  #battle-screen .cb-skills-grid,
-  #battle-screen .cb-skills-grid.cards-compact,
-  #battle-screen .cb-skills-grid.cards-compact.cols-5 {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-  }
-
-  #battle-screen .cb-enemy-card .cb-e-plate,
-  #battle-screen .cb-enemy-zone.multi-enemies .cb-e-plate,
-  #battle-screen .cb-enemy-grid.multi-enemies .cb-e-plate {
-    width: min(100%, 132px);
-    min-width: 0;
-    max-width: 100%;
-  }
-}
-
 /* ==================== V3.2 新增战斗控件雪瓷样式精修 ==================== */
 
 /* 1. 顶栏护手速切钮 (#cb-btn-assist-mode)：雪瓷冰白切角 + 皇家蓝细边，紧凑零挤爆 */
@@ -9339,22 +8001,6 @@ body.cb-battle-active #fx {
   }
 }
 
-/* V3.2 极窄屏回退 (<=720px) */
-@media (max-width: 720px) {
-  #cb-result-modal .end-btns {
-    flex-wrap: wrap;
-    justify-content: stretch;
-  }
-
-  #cb-result-modal .end-btns .tbtn,
-  #cb-result-modal #cr-done,
-  #cb-result-modal #cr-retry-boss,
-  #cb-result-modal #cr-retry {
-    flex: 1 1 auto;
-    min-width: 116px;
-  }
-}
-
 /* 降动效无障碍护栏 */
 @media (prefers-reduced-motion: reduce) {
   #arena-overlay,
diff --git a/css/dev-console.css b/css/dev-console.css
new file mode 100644
index 0000000..5218445
--- /dev/null
+++ b/css/dev-console.css
@@ -0,0 +1,865 @@
+/* =========================================================================
+   《转生千金～到了异世界就要悠闲地生活》
+   门控型 F9 工程调试台样式表 (css/dev-console.css)
+   美学规范：
+     - 雪瓷冰白 (#FAFBFD) × 皇家蓝 (#1658EB) × 冰青 (#7DD3FC) × 淡香槟金 (#C4A46C)
+     - 严格禁圆框套圆框：全组件 border-radius: 0，层级仅用 1px 细线、斜切与留白表达
+     - 严格禁暗黑控制台、禁移动端/竖屏 @media 断点
+     - 层级 z-index: 9500（低于 #indie-tooltip 的 9999，保证 data-indie-tip 始终可见）
+   ========================================================================= */
+
+#dev-console-overlay.dc-overlay {
+  --dc-bg: #fafbfd;
+  --dc-bg-soft: #f2f6fc;
+  --dc-bg-tint: rgba(22, 88, 235, 0.055);
+  --dc-bg-tint-strong: rgba(22, 88, 235, 0.11);
+  --dc-ink: #1a2436;
+  --dc-ink-mid: #3a4b66;
+  --dc-ink-muted: #5a6d8a;
+  --dc-blue: #1658eb;
+  --dc-blue-hi: #2e77f8;
+  --dc-blue-deep: #0e2b78;
+  --dc-cyan: #7dd3fc;
+  --dc-gold: #c4a46c;
+  --dc-gold-deep: #8c6928;
+  --dc-ok: #0e8a64;
+  --dc-warn: #b46a14;
+  --dc-err: #b82946;
+  --dc-line: rgba(22, 88, 235, 0.16);
+  --dc-line-strong: rgba(22, 88, 235, 0.38);
+  --dc-line-soft: rgba(90, 109, 138, 0.16);
+  --dc-mono: ui-monospace, 'Cascadia Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', monospace;
+  --dc-sans: 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
+
+  position: fixed;
+  inset: 0;
+  z-index: 9500;
+  display: flex;
+  align-items: center;
+  justify-content: center;
+  padding: 24px;
+  box-sizing: border-box;
+  background: rgba(230, 240, 255, 0.48);
+  backdrop-filter: blur(5px);
+  -webkit-backdrop-filter: blur(5px);
+  font-family: var(--dc-sans);
+  color: var(--dc-ink);
+  opacity: 0;
+  visibility: hidden;
+  pointer-events: none;
+  transition: opacity 0.16s ease, visibility 0.16s ease;
+}
+
+#dev-console-overlay.dc-overlay.is-open {
+  opacity: 1;
+  visibility: visible;
+  pointer-events: auto;
+}
+
+#dev-console-overlay.dc-overlay * {
+  box-sizing: border-box;
+  border-radius: 0;
+}
+
+/* ==================== 主体雪瓷切角容器 ==================== */
+.dc-shell {
+  position: relative;
+  width: min(940px, calc(100vw - 48px));
+  height: min(710px, calc(100vh - 48px));
+  display: flex;
+  flex-direction: column;
+  background-color: var(--dc-bg);
+  background-image:
+    linear-gradient(135deg, var(--dc-blue) 0, var(--dc-blue) 10px, transparent 10.4px),
+    linear-gradient(315deg, rgba(196, 164, 108, 0.82) 0, rgba(196, 164, 108, 0.82) 10px, transparent 10.4px),
+    linear-gradient(168deg, #ffffff 0%, #fafbfd 52%, #f1f7ff 100%);
+  border: 1px solid var(--dc-line-strong);
+  border-top: 2px solid var(--dc-blue);
+  clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px);
+  box-shadow:
+    0 22px 54px rgba(14, 43, 120, 0.18),
+    0 4px 18px rgba(125, 211, 252, 0.28),
+    inset 0 1px 0 rgba(255, 255, 255, 0.96);
+  transform: translate3d(0, 8px, 0);
+  transition: transform 0.16s ease;
+  overflow: hidden;
+}
+
+#dev-console-overlay.dc-overlay.is-open .dc-shell {
+  transform: translate3d(0, 0, 0);
+}
+
+/* ==================== 顶栏 ==================== */
+.dc-header {
+  display: flex;
+  align-items: center;
+  justify-content: space-between;
+  gap: 16px;
+  padding: 13px 20px 11px 22px;
+  border-bottom: 1px solid var(--dc-line);
+  background: linear-gradient(90deg, rgba(22, 88, 235, 0.06) 0%, rgba(250, 251, 253, 0.92) 48%, rgba(125, 211, 252, 0.09) 100%);
+  flex-shrink: 0;
+}
+
+.dc-brand {
+  display: flex;
+  align-items: center;
+  gap: 10px;
+  min-width: 0;
+}
+
+.dc-diamond {
+  width: 10px;
+  height: 10px;
+  background: linear-gradient(135deg, var(--dc-cyan) 0%, var(--dc-blue) 62%, var(--dc-blue-deep) 100%);
+  transform: rotate(45deg);
+  flex-shrink: 0;
+}
+
+.dc-title-wrap {
+  display: flex;
+  align-items: baseline;
+  gap: 10px;
+  min-width: 0;
+}
+
+.dc-title {
+  margin: 0;
+  font-size: 15px;
+  font-weight: 700;
+  letter-spacing: 0.08em;
+  color: var(--dc-blue-deep);
+  white-space: nowrap;
+}
+
+.dc-subtitle {
+  font-family: var(--dc-mono);
+  font-size: 11px;
+  letter-spacing: 0.08em;
+  color: var(--dc-ink-muted);
+  white-space: nowrap;
+}
+
+.dc-env-tag {
+  font-family: var(--dc-mono);
+  font-size: 10.5px;
+  font-weight: 600;
+  letter-spacing: 0.08em;
+  color: var(--dc-blue);
+  padding: 2px 7px;
+  border-left: 2px solid var(--dc-gold);
+  background: rgba(196, 164, 108, 0.14);
+  white-space: nowrap;
+}
+
+.dc-header-actions {
+  display: flex;
+  align-items: center;
+  gap: 8px;
+  flex-shrink: 0;
+}
+
+/* ==================== 导航页签（无套框，底部 2px 皇家蓝光条） ==================== */
+.dc-tabs {
+  display: flex;
+  align-items: stretch;
+  padding: 0 20px;
+  border-bottom: 1px solid var(--dc-line);
+  background: rgba(242, 246, 252, 0.72);
+  flex-shrink: 0;
+  gap: 4px;
+}
+
+.dc-tab {
+  position: relative;
+  display: inline-flex;
+  align-items: center;
+  gap: 7px;
+  height: 38px;
+  padding: 0 16px;
+  border: none;
+  border-bottom: 2px solid transparent;
+  background: transparent;
+  color: var(--dc-ink-mid);
+  font-family: var(--dc-sans);
+  font-size: 13px;
+  font-weight: 600;
+  letter-spacing: 0.05em;
+  cursor: pointer;
+  transition: color 0.15s ease, background 0.15s ease, border-color 0.15s ease;
+}
+
+.dc-tab:hover {
+  color: var(--dc-blue);
+  background: rgba(22, 88, 235, 0.05);
+}
+
+.dc-tab.is-active {
+  color: var(--dc-blue);
+  border-bottom-color: var(--dc-blue);
+  background: rgba(255, 255, 255, 0.86);
+}
+
+.dc-tab-idx {
+  font-family: var(--dc-mono);
+  font-size: 10.5px;
+  color: var(--dc-gold-deep);
+  font-weight: 600;
+}
+
+.dc-tab.is-active .dc-tab-idx {
+  color: var(--dc-blue);
+}
+
+/* ==================== 内容主体滚动区 ==================== */
+.dc-body {
+  flex: 1 1 auto;
+  min-height: 0;
+  overflow-y: auto;
+  overscroll-behavior: contain;
+  padding: 16px 22px 20px;
+}
+
+.dc-panel {
+  display: none;
+}
+
+.dc-panel.is-active {
+  display: block;
+}
+
+/* ==================== 区块划分（1px 细线 + 左侧皇家蓝竖标，零盒套盒） ==================== */
+.dc-section {
+  padding: 0 0 15px;
+  margin-bottom: 15px;
+  border-bottom: 1px solid var(--dc-line);
+}
+
+.dc-section:last-child {
+  margin-bottom: 0;
+  padding-bottom: 4px;
+  border-bottom: none;
+}
+
+.dc-sec-head {
+  display: flex;
+  align-items: center;
+  justify-content: space-between;
+  gap: 12px;
+  margin-bottom: 10px;
+}
+
+.dc-sec-title {
+  display: inline-flex;
+  align-items: center;
+  gap: 8px;
+  margin: 0;
+  padding-left: 9px;
+  border-left: 2.5px solid var(--dc-blue);
+  font-size: 12.5px;
+  font-weight: 700;
+  letter-spacing: 0.08em;
+  color: var(--dc-blue-deep);
+}
+
+.dc-sec-meta {
+  font-family: var(--dc-mono);
+  font-size: 11px;
+  color: var(--dc-ink-muted);
+}
+
+/* ==================== 键值栅格（无外框，仅 1px 细分隔线与浅冰底） ==================== */
+.dc-kv-grid {
+  display: grid;
+  grid-template-columns: repeat(4, minmax(0, 1fr));
+  border-top: 1px solid var(--dc-line-soft);
+  border-left: 1px solid var(--dc-line-soft);
+  background: rgba(255, 255, 255, 0.78);
+}
+
+.dc-kv-grid.dc-cols-3 {
+  grid-template-columns: repeat(3, minmax(0, 1fr));
+}
+
+.dc-kv-grid.dc-cols-2 {
+  grid-template-columns: repeat(2, minmax(0, 1fr));
+}
+
+.dc-kv {
+  padding: 8px 11px;
+  border-right: 1px solid var(--dc-line-soft);
+  border-bottom: 1px solid var(--dc-line-soft);
+  min-width: 0;
+}
+
+.dc-kv-label {
+  font-size: 11px;
+  color: var(--dc-ink-muted);
+  letter-spacing: 0.04em;
+  margin-bottom: 3px;
+  white-space: nowrap;
+  overflow: hidden;
+  text-overflow: ellipsis;
+}
+
+.dc-kv-val {
+  font-family: var(--dc-mono);
+  font-size: 13px;
+  font-weight: 600;
+  color: var(--dc-ink);
+  font-variant-numeric: tabular-nums;
+  word-break: break-word;
+}
+
+.dc-kv-val.is-accent {
+  color: var(--dc-blue);
+}
+
+.dc-kv-val.is-gold {
+  color: var(--dc-gold-deep);
+}
+
+.dc-kv-sub {
+  margin-top: 2px;
+  font-size: 11px;
+  color: var(--dc-ink-muted);
+  word-break: break-word;
+}
+
+/* ==================== 生命/魔力/体力细轨 ==================== */
+.dc-vitals-row {
+  display: grid;
+  grid-template-columns: repeat(3, minmax(0, 1fr));
+  gap: 14px;
+  margin-bottom: 10px;
+}
+
+.dc-vital-item {
+  padding: 7px 10px;
+  background: var(--dc-bg-soft);
+  border-left: 2px solid var(--dc-blue);
+}
+
+.dc-vital-item.is-hp {
+  border-left-color: #0e8a64;
+}
+
+.dc-vital-item.is-mp {
+  border-left-color: var(--dc-blue);
+}
+
+.dc-vital-item.is-st {
+  border-left-color: var(--dc-gold);
+}
+
+.dc-vital-top {
+  display: flex;
+  align-items: baseline;
+  justify-content: space-between;
+  gap: 8px;
+  margin-bottom: 5px;
+}
+
+.dc-vital-name {
+  font-size: 11.5px;
+  font-weight: 600;
+  color: var(--dc-ink-mid);
+}
+
+.dc-vital-num {
+  font-family: var(--dc-mono);
+  font-size: 12.5px;
+  font-weight: 700;
+  color: var(--dc-ink);
+  font-variant-numeric: tabular-nums;
+}
+
+.dc-bar-track {
+  position: relative;
+  height: 4px;
+  width: 100%;
+  background: rgba(22, 88, 235, 0.12);
+  overflow: hidden;
+}
+
+.dc-bar-fill {
+  height: 100%;
+  width: 0%;
+  background: linear-gradient(90deg, var(--dc-cyan) 0%, var(--dc-blue) 100%);
+  transition: width 0.2s ease;
+}
+
+.dc-vital-item.is-hp .dc-bar-fill {
+  background: linear-gradient(90deg, #5eead4 0%, #0e8a64 100%);
+}
+
+.dc-vital-item.is-st .dc-bar-fill {
+  background: linear-gradient(90deg, #efe0be 0%, #c4a46c 100%);
+}
+
+/* ==================== 5 轴羁绊双向光轨 ==================== */
+.dc-axes-list {
+  border-top: 1px solid var(--dc-line-soft);
+}
+
+.dc-axis-row {
+  display: grid;
+  grid-template-columns: 78px 118px 1fr 118px 92px;
+  align-items: center;
+  gap: 10px;
+  padding: 7px 6px;
+  border-bottom: 1px solid var(--dc-line-soft);
+  font-size: 12px;
+}
+
+.dc-axis-row:nth-child(even) {
+  background: rgba(242, 246, 252, 0.56);
+}
+
+.dc-axis-char {
+  font-weight: 700;
+  color: var(--dc-blue-deep);
+  white-space: nowrap;
+}
+
+.dc-axis-pole {
+  display: flex;
+  align-items: baseline;
+  justify-content: space-between;
+  gap: 6px;
+  color: var(--dc-ink-mid);
+  font-size: 11.5px;
+  white-space: nowrap;
+}
+
+.dc-axis-pole.is-right {
+  flex-direction: row-reverse;
+}
+
+.dc-axis-val {
+  font-family: var(--dc-mono);
+  font-weight: 700;
+  color: var(--dc-blue);
+  font-variant-numeric: tabular-nums;
+}
+
+.dc-axis-track {
+  position: relative;
+  height: 6px;
+  background: linear-gradient(90deg, rgba(125, 211, 252, 0.42) 0%, rgba(22, 88, 235, 0.12) 50%, rgba(196, 164, 108, 0.42) 100%);
+}
+
+.dc-axis-mid {
+  position: absolute;
+  top: -2px;
+  bottom: -2px;
+  left: 50%;
+  width: 1px;
+  background: rgba(26, 36, 54, 0.28);
+}
+
+.dc-axis-marker {
+  position: absolute;
+  top: 50%;
+  width: 8px;
+  height: 8px;
+  background: var(--dc-blue);
+  border: 1px solid #ffffff;
+  transform: translate(-50%, -50%) rotate(45deg);
+  transition: left 0.18s ease;
+}
+
+.dc-axis-dom {
+  text-align: right;
+  font-size: 11px;
+  font-weight: 600;
+  color: var(--dc-gold-deep);
+  white-space: nowrap;
+}
+
+.dc-causal-foot {
+  display: flex;
+  align-items: center;
+  flex-wrap: wrap;
+  gap: 16px;
+  padding-top: 8px;
+  font-size: 11.5px;
+  color: var(--dc-ink-mid);
+}
+
+.dc-causal-foot strong {
+  font-family: var(--dc-mono);
+  color: var(--dc-blue-deep);
+}
+
+/* ==================== 舞台角色与列表条 ==================== */
+.dc-actor-strip {
+  display: flex;
+  flex-wrap: wrap;
+  gap: 8px;
+}
+
+.dc-actor-item {
+  display: inline-flex;
+  align-items: center;
+  gap: 7px;
+  padding: 5px 10px;
+  background: var(--dc-bg-soft);
+  border-left: 2px solid var(--dc-blue);
+  font-size: 12px;
+  color: var(--dc-ink);
+}
+
+.dc-actor-item.is-focus {
+  background: rgba(22, 88, 235, 0.1);
+  border-left-color: var(--dc-gold);
+}
+
+.dc-actor-id {
+  font-family: var(--dc-mono);
+  font-size: 11px;
+  color: var(--dc-ink-muted);
+}
+
+.dc-actor-seat {
+  font-family: var(--dc-mono);
+  font-size: 10.5px;
+  color: var(--dc-blue);
+  padding: 1px 4px;
+  background: rgba(255, 255, 255, 0.85);
+}
+
+.dc-actor-emo {
+  font-size: 11px;
+  color: var(--dc-gold-deep);
+}
+
+/* ==================== 工具栏 / 表单控件 / 冰晶切角按钮 ==================== */
+.dc-toolbar {
+  display: flex;
+  align-items: center;
+  flex-wrap: wrap;
+  gap: 10px;
+}
+
+.dc-select {
+  flex: 1 1 320px;
+  min-width: 240px;
+  height: 32px;
+  padding: 0 28px 0 10px;
+  border: 1px solid var(--dc-line-strong);
+  background-color: #ffffff;
+  background-image: linear-gradient(45deg, transparent 50%, var(--dc-blue) 50%),
+    linear-gradient(135deg, var(--dc-blue) 50%, transparent 50%);
+  background-position: calc(100% - 14px) 13px, calc(100% - 9px) 13px;
+  background-size: 5px 5px, 5px 5px;
+  background-repeat: no-repeat;
+  color: var(--dc-ink);
+  font-family: var(--dc-sans);
+  font-size: 12.5px;
+  cursor: pointer;
+  appearance: none;
+  -webkit-appearance: none;
+}
+
+.dc-select:hover {
+  border-color: var(--dc-blue);
+}
+
+.dc-select:focus-visible {
+  outline: 1.5px solid var(--dc-blue);
+  outline-offset: 0;
+}
+
+.dc-btn {
+  display: inline-flex;
+  align-items: center;
+  justify-content: center;
+  gap: 6px;
+  height: 30px;
+  padding: 0 13px;
+  border: 1px solid var(--dc-line-strong);
+  background: linear-gradient(180deg, #ffffff 0%, #f2f7ff 100%);
+  color: var(--dc-blue-deep);
+  font-family: var(--dc-sans);
+  font-size: 12px;
+  font-weight: 600;
+  letter-spacing: 0.04em;
+  cursor: pointer;
+  white-space: nowrap;
+  clip-path: polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px);
+  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
+}
+
+.dc-btn:hover:not(:disabled) {
+  border-color: var(--dc-blue);
+  background: linear-gradient(180deg, #f8fbff 0%, #e4f0ff 100%);
+  color: var(--dc-blue);
+}
+
+.dc-btn:disabled {
+  opacity: 0.45;
+  cursor: not-allowed;
+}
+
+.dc-btn.is-primary {
+  border-color: var(--dc-blue);
+  background: linear-gradient(160deg, var(--dc-blue-hi) 0%, var(--dc-blue) 56%, var(--dc-blue-deep) 100%);
+  color: #ffffff;
+}
+
+.dc-btn.is-primary:hover:not(:disabled) {
+  background: linear-gradient(160deg, #3c84ff 0%, #1d63f5 56%, #133899 100%);
+  color: #ffffff;
+}
+
+.dc-btn.is-active {
+  border-color: var(--dc-blue);
+  background: rgba(22, 88, 235, 0.12);
+  color: var(--dc-blue);
+}
+
+.dc-btn.is-ghost {
+  height: 28px;
+  padding: 0 10px;
+  border-color: var(--dc-line);
+  background: rgba(255, 255, 255, 0.72);
+  color: var(--dc-ink-mid);
+}
+
+.dc-btn.is-ghost:hover:not(:disabled) {
+  color: var(--dc-blue);
+  border-color: var(--dc-blue);
+}
+
+.dc-btn.is-close {
+  height: 28px;
+  padding: 0 11px;
+  border-color: rgba(184, 41, 70, 0.34);
+  color: var(--dc-err);
+  background: rgba(255, 255, 255, 0.86);
+}
+
+.dc-btn.is-close:hover {
+  border-color: var(--dc-err);
+  background: rgba(184, 41, 70, 0.08);
+  color: var(--dc-err);
+}
+
+/* ==================== 诊断数据表格 ==================== */
+.dc-table-wrap {
+  max-height: 210px;
+  overflow-y: auto;
+  border-top: 1px solid var(--dc-line);
+  border-bottom: 1px solid var(--dc-line);
+  background: rgba(255, 255, 255, 0.82);
+}
+
+.dc-table {
+  width: 100%;
+  border-collapse: collapse;
+  font-size: 12px;
+}
+
+.dc-table th {
+  position: sticky;
+  top: 0;
+  z-index: 1;
+  padding: 6px 9px;
+  text-align: left;
+  font-size: 11px;
+  font-weight: 700;
+  letter-spacing: 0.05em;
+  color: var(--dc-blue-deep);
+  background: #edf4ff;
+  border-bottom: 1px solid var(--dc-line);
+  white-space: nowrap;
+}
+
+.dc-table td {
+  padding: 6px 9px;
+  border-bottom: 1px solid var(--dc-line-soft);
+  color: var(--dc-ink);
+  vertical-align: middle;
+}
+
+.dc-table tbody tr:last-child td {
+  border-bottom: none;
+}
+
+.dc-table tbody tr:hover td {
+  background: rgba(22, 88, 235, 0.045);
+}
+
+.dc-table tbody tr.is-top-layer td {
+  background: rgba(22, 88, 235, 0.09);
+  font-weight: 600;
+}
+
+.dc-mono {
+  font-family: var(--dc-mono);
+  font-variant-numeric: tabular-nums;
+}
+
+.dc-num {
+  text-align: right;
+  font-family: var(--dc-mono);
+  font-variant-numeric: tabular-nums;
+}
+
+/* ==================== 状态徽标（无圆框，纯左饰线色条） ==================== */
+.dc-status {
+  display: inline-flex;
+  align-items: center;
+  gap: 5px;
+  padding: 2px 7px;
+  font-family: var(--dc-mono);
+  font-size: 11px;
+  font-weight: 600;
+  border-left: 2px solid var(--dc-blue);
+  background: var(--dc-bg-tint);
+  color: var(--dc-blue-deep);
+}
+
+.dc-status.is-ok {
+  border-left-color: var(--dc-ok);
+  background: rgba(14, 138, 100, 0.09);
+  color: var(--dc-ok);
+}
+
+.dc-status.is-warn {
+  border-left-color: var(--dc-warn);
+  background: rgba(180, 106, 20, 0.1);
+  color: var(--dc-warn);
+}
+
+.dc-status.is-muted {
+  border-left-color: var(--dc-ink-muted);
+  background: rgba(90, 109, 138, 0.09);
+  color: var(--dc-ink-muted);
+}
+
+/* ==================== 雪瓷浅冰代码预览块（严禁暗黑底） ==================== */
+.dc-pre-details {
+  margin-top: 8px;
+}
+
+.dc-pre-summary {
+  display: inline-flex;
+  align-items: center;
+  gap: 6px;
+  font-size: 11.5px;
+  font-weight: 600;
+  color: var(--dc-blue);
+  cursor: pointer;
+  padding: 2px 0;
+}
+
+.dc-pre-summary:hover {
+  color: var(--dc-blue-deep);
+}
+
+.dc-pre {
+  margin: 6px 0 0;
+  padding: 9px 11px;
+  max-height: 150px;
+  overflow: auto;
+  background: #f4f8ff;
+  border-left: 2px solid var(--dc-blue);
+  border-top: 1px solid var(--dc-line-soft);
+  border-bottom: 1px solid var(--dc-line-soft);
+  color: #162447;
+  font-family: var(--dc-mono);
+  font-size: 11px;
+  line-height: 1.48;
+  white-space: pre-wrap;
+  word-break: break-word;
+}
+
+/* ==================== 骨骼标签流 & 提示文本 ==================== */
+.dc-sprite-list {
+  display: flex;
+  flex-wrap: wrap;
+  gap: 6px;
+  margin-top: 8px;
+}
+
+.dc-sprite-tag {
+  font-family: var(--dc-mono);
+  font-size: 11px;
+  padding: 2px 7px;
+  background: var(--dc-bg-soft);
+  border-left: 2px solid var(--dc-cyan);
+  color: var(--dc-ink-mid);
+}
+
+.dc-sprite-tag.is-loaded {
+  border-left-color: var(--dc-ok);
+  color: var(--dc-ink);
+}
+
+.dc-sprite-tag.is-failed {
+  border-left-color: var(--dc-err);
+  color: var(--dc-err);
+}
+
+.dc-empty {
+  padding: 9px 11px;
+  font-size: 12px;
+  color: var(--dc-ink-muted);
+  background: rgba(242, 246, 252, 0.72);
+  border-left: 2px solid var(--dc-line-strong);
+}
+
+.dc-progress-wrap {
+  margin-top: 8px;
+}
+
+.dc-progress-head {
+  display: flex;
+  align-items: center;
+  justify-content: space-between;
+  font-size: 11.5px;
+  color: var(--dc-ink-mid);
+  margin-bottom: 4px;
+}
+
+/* ==================== 底部状态条 ==================== */
+.dc-footer {
+  display: flex;
+  align-items: center;
+  justify-content: space-between;
+  gap: 12px;
+  padding: 8px 20px;
+  border-top: 1px solid var(--dc-line);
+  background: rgba(242, 246, 252, 0.86);
+  font-size: 11.5px;
+  color: var(--dc-ink-muted);
+  flex-shrink: 0;
+}
+
+.dc-foot-msg {
+  color: var(--dc-blue-deep);
+  font-weight: 500;
+  white-space: nowrap;
+  overflow: hidden;
+  text-overflow: ellipsis;
+}
+
+.dc-foot-kbd {
+  font-family: var(--dc-mono);
+  font-size: 11px;
+  color: var(--dc-ink-muted);
+  white-space: nowrap;
+}
+
+@media (prefers-reduced-motion: reduce) {
+  #dev-console-overlay.dc-overlay,
+  .dc-shell,
+  .dc-tab,
+  .dc-btn,
+  .dc-bar-fill,
+  .dc-axis-marker {
+    transition: none;
+  }
+}
diff --git a/css/gameplay-v2.css b/css/gameplay-v2.css
index d08e6a7..08f311f 100644
--- a/css/gameplay-v2.css
+++ b/css/gameplay-v2.css
@@ -983,31 +983,6 @@ body section#vn-saveload-modal.overlay .end-card.vn-modal-card .sl-card.sl-auto-
   min-width: 88px;
 }
 
-@media (max-width: 720px) {
-  .sl-grid {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-  }
-}
-
-@media (max-width: 560px) {
-  body section#vn-saveload-modal.overlay .end-card.vn-modal-card .sl-card.auto,
-  body section#vn-saveload-modal.overlay .end-card.vn-modal-card .sl-card.sl-auto-wide,
-  .sl-grid .sl-auto-wide {
-    display: flex;
-    flex-direction: column;
-    align-items: stretch;
-    gap: 8px;
-  }
-
-  body section#vn-saveload-modal.overlay .end-card.vn-modal-card .sl-card.auto .sl-head,
-  body section#vn-saveload-modal.overlay .end-card.vn-modal-card .sl-card.sl-auto-wide .sl-head {
-    padding-right: 0;
-    padding-bottom: 6px;
-    border-right: none;
-    border-bottom: 1px solid rgba(28, 76, 184, 0.20);
-  }
-}
-
 .sl-head-label {
   display: inline-flex;
   align-items: center;
@@ -4371,185 +4346,9 @@ body section#arena-loadout-modal.overlay .relics-dashboard .rc-lore {
   box-shadow: 0 2px 6px rgba(18, 24, 34, 0.22);
 }
 
-/* ---------- 11. 响应式布局、移动端停靠、触控人体工学与降动效护栏 ---------- */
-@media (hover: none) {
-  #app #codex #codex-list .codex-cg-card.unlocked .cg-zoom-badge {
-    opacity: 1;
-  }
-
-  #app section#game-screen #text-box .tb-backlog-btn .vn-key-hint,
-  .vn-key-hint {
-    display: none !important;
-  }
-}
-
-@media (max-width: 820px) {
-  .rel-slots-grid {
-    grid-template-columns: 1fr;
-  }
-
-  #app #codex #codex-list .bgm-groups-wrap,
-  .memento-grid {
-    grid-template-columns: 1fr;
-  }
-
-  .ending-career-grid {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-  }
-
-  #app #codex .modal-head,
-  body section#vn-backlog-modal.overlay .vn-modal-head,
-  body section#vn-saveload-modal.overlay .vn-modal-head,
-  body section#vn-chapters-modal.overlay .vn-modal-head,
-  body section#vn-prefs-modal.overlay .vn-modal-head,
-  body section#rumor-overlay.overlay .rumor-head,
-  body section#arena-loadout-modal.overlay .rumor-head,
-  body section#arena-loadout-modal.overlay .end-card.rumor-card .rumor-head {
-    padding: 14px 16px 13px 18px;
-  }
-
-  body section#vn-backlog-modal.overlay .vn-modal-scroll,
-  body section#vn-saveload-modal.overlay .vn-modal-scroll,
-  body section#vn-chapters-modal.overlay .vn-modal-scroll,
-  body section#vn-prefs-modal.overlay .vn-modal-scroll,
-  body section#rumor-overlay.overlay .rumor-scroll {
-    padding: 14px 16px 20px;
-  }
-
-  body section#arena-loadout-modal.overlay .rumor-scroll {
-    padding: 14px 16px 32px;
-  }
-
-  body section#rumor-overlay.overlay .end-card.rumor-card .rumor-story-box {
-    margin: 14px 16px 10px;
-  }
-
-  body section#rumor-overlay.overlay .end-card.rumor-card .rumor-choices-col {
-    padding: 4px 16px 18px;
-  }
-}
-
-@media (max-width: 768px) {
-  /* 移动端将阅读控制簇与回看按钮停靠至对话框右上沿之外，彻底杜绝遮挡人名牌与第一行台词 */
-  #app section#game-screen #text-box button.tb-backlog-btn,
-  #app section#game-screen #text-box .tb-backlog-btn,
-  #app section#game-screen #text-box #tb-backlog-btn {
-    top: auto;
-    bottom: calc(100% + 6px);
-    right: 10px;
-    height: auto;
-    min-height: 34px;
-    padding: 0 11px;
-    font-size: 12px;
-  }
-
-  #app section#game-screen #text-box .vn-read-controls {
-    top: auto;
-    bottom: calc(100% + 6px);
-    right: 90px;
-    padding: 2px 3px;
-    gap: 2px;
-  }
-
-  body.ai-drawer-open #app section#game-screen #text-box button.tb-backlog-btn,
-  body.ai-drawer-open #app section#game-screen #text-box .tb-backlog-btn,
-  body.ai-drawer-open #app section#game-screen #text-box #tb-backlog-btn {
-    right: 10px;
-  }
-
-  body.ai-drawer-open #app section#game-screen #text-box .vn-read-controls {
-    right: 90px;
-  }
-
-  #app section#game-screen #text-box .vn-ctrl-btn {
-    height: auto;
-    min-height: 28px;
-    padding: 0 8px;
-    font-size: 11.5px;
-    letter-spacing: 0.04em;
-  }
-
-  #app section#game-screen #text-box .vn-ctrl-btn.vn-ctrl-icon {
-    width: 28px;
-    min-height: 28px;
-  }
-
-  #app #codex .end-card.modal-shell > .modal-scroll,
-  #app #codex .codex-scroll,
-  #app #codex #codex-body {
-    padding: 12px 16px 36px;
-  }
-
-  #app #codex #codex-tabs {
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    overflow-y: hidden;
-    scrollbar-width: none;
-    -webkit-overflow-scrolling: touch;
-    padding-right: 20px;
-    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 24px), transparent 100%);
-    mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 24px), transparent 100%);
-  }
-
-  #app #codex #codex-tabs::-webkit-scrollbar {
-    display: none;
-  }
-
-  #app #codex #codex-tabs .ptab.codex-tab-btn {
-    flex: 0 0 auto;
-    white-space: nowrap;
-    min-height: 42px;
-  }
-
-  /* 移动端弹窗尺寸与 44px 关闭按钮 */
-  #app #codex .end-card.modal-shell,
-  body section#vn-backlog-modal.overlay .end-card.vn-modal-card,
-  body section#vn-saveload-modal.overlay .end-card.vn-modal-card,
-  body section#vn-chapters-modal.overlay .end-card.vn-modal-card,
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card,
-  body section#rumor-overlay.overlay .end-card.rumor-card,
-  body section#arena-loadout-modal.overlay .end-card.rumor-card {
-    width: min(95vw, 840px);
-    max-height: 92vh;
-    max-height: 92dvh;
-  }
-
-  #app #codex .modal-head .modal-close-x,
-  body section#vn-backlog-modal.overlay .vn-modal-head .modal-close-x,
-  body section#vn-saveload-modal.overlay .vn-modal-head .modal-close-x,
-  body section#vn-chapters-modal.overlay .vn-modal-head .modal-close-x,
-  body section#vn-prefs-modal.overlay .vn-modal-head .modal-close-x,
-  body section#rumor-overlay.overlay .rumor-head .modal-close-x,
-  body section#arena-loadout-modal.overlay .rumor-head .modal-close-x {
-    width: 44px;
-    height: 44px;
-    font-size: 22px;
-  }
-
-  body section#vn-backlog-modal.overlay .end-card.vn-modal-card .vn-modal-head .tbtn,
-  body section#vn-saveload-modal.overlay .end-card.vn-modal-card .vn-modal-head .tbtn,
-  body section#vn-chapters-modal.overlay .end-card.vn-modal-card .vn-modal-head .tbtn,
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .vn-modal-head .tbtn,
-  body section#rumor-overlay.overlay .end-card.rumor-card .rumor-head .tbtn,
-  body section#arena-loadout-modal.overlay .end-card.rumor-card .rumor-head .tbtn,
-  .sl-btn,
-  body section#vn-saveload-modal.overlay .end-card.vn-modal-card .sl-btn,
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .sl-btn,
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .prefs-seg-btn,
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .prefs-toggle,
-  #app #codex #codex-list #bgm-room-stop,
-  #app #codex #codex-list .bgm-play-btn,
-  .ending-replay-btn {
-    min-height: 42px;
-  }
-
-  .ending-bond-grid {
-    grid-template-columns: 1fr;
-  }
-}
-
-@media (max-height: 520px), (max-width: 768px) {
-  /* 移动端横竖屏 CG 灯箱允许纵向平滑滚动，避免画作与说明互相裁切 */
+/* ---------- 11. 桌面窗口缩放紧凑适配与降动效护栏 ---------- */
+@media (max-height: 520px) {
+  /* 超矮桌面窗口 CG 灯箱允许纵向平滑滚动，避免画作与说明互相裁切 */
   #cg-lightbox {
     overflow-y: auto;
     align-items: flex-start;
@@ -4900,150 +4699,6 @@ body section#arena-loadout-modal.overlay .relics-dashboard .rc-lore {
   }
 }
 
-@media (max-width: 640px) {
-  .cg-lb-stage {
-    flex-wrap: wrap;
-    justify-content: center;
-    gap: 10px;
-  }
-
-  .cg-lb-frame {
-    order: 1;
-    flex: 1 1 100%;
-    display: flex;
-    justify-content: center;
-  }
-
-  .cg-lb-nav {
-    order: 2;
-  }
-}
-
-@media (max-width: 520px) {
-  #app section#game-screen #text-box button.tb-backlog-btn,
-  #app section#game-screen #text-box .tb-backlog-btn,
-  #app section#game-screen #text-box #tb-backlog-btn {
-    right: 8px;
-    padding: 0 10px;
-    font-size: 12px;
-    gap: 5px;
-  }
-
-  #app section#game-screen #text-box .vn-read-controls {
-    right: 88px;
-    padding: 2px;
-    gap: 2px;
-  }
-
-  #app section#game-screen #text-box .vn-ctrl-btn {
-    padding: 0 7px;
-    font-size: 11.5px;
-  }
-
-  #app section#game-screen #text-box .vn-ctrl-btn.vn-ctrl-icon {
-    width: 28px;
-  }
-
-  .ending-career-grid {
-    grid-template-columns: 1fr;
-  }
-
-  .prefs-slider-wrap {
-    min-width: 0;
-    width: 100%;
-    max-width: none;
-  }
-
-  .sl-grid,
-  .chap-quick-grid,
-  .rel-cards-grid,
-  .bond-grid,
-  .codex-cg-grid,
-  .ach-grid {
-    grid-template-columns: 1fr;
-  }
-
-  .etb-career-proj {
-    margin-left: 0;
-  }
-}
-
-@media (pointer: coarse) {
-  /* 触控设备增大蓝宝菱形滑块与所有弹窗交互目标，保障单手操作精度 */
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .prefs-slider {
-    height: 2px;
-    margin: 14px 0;
-  }
-
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .prefs-slider::-moz-range-track {
-    height: 2px;
-  }
-
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .prefs-slider::-webkit-slider-thumb {
-    width: 18px;
-    height: 18px;
-    border-radius: 2px;
-    border-width: 2px;
-  }
-
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .prefs-slider::-moz-range-thumb {
-    width: 18px;
-    height: 18px;
-    border-radius: 2px;
-    border-width: 2px;
-  }
-
-  #app #codex .modal-head .modal-close-x,
-  body section#vn-backlog-modal.overlay .vn-modal-head .modal-close-x,
-  body section#vn-saveload-modal.overlay .vn-modal-head .modal-close-x,
-  body section#vn-chapters-modal.overlay .vn-modal-head .modal-close-x,
-  body section#vn-prefs-modal.overlay .vn-modal-head .modal-close-x,
-  body section#rumor-overlay.overlay .rumor-head .modal-close-x,
-  body section#arena-loadout-modal.overlay .rumor-head .modal-close-x,
-  .cg-lb-close,
-  .cg-lb-nav {
-    width: 44px;
-    height: 44px;
-  }
-
-  body section#vn-backlog-modal.overlay .end-card.vn-modal-card .vn-modal-head .tbtn,
-  body section#vn-saveload-modal.overlay .end-card.vn-modal-card .vn-modal-head .tbtn,
-  body section#vn-chapters-modal.overlay .end-card.vn-modal-card .vn-modal-head .tbtn,
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .vn-modal-head .tbtn,
-  body section#rumor-overlay.overlay .end-card.rumor-card .rumor-head .tbtn,
-  body section#arena-loadout-modal.overlay .end-card.rumor-card .rumor-head .tbtn,
-  body section#rumor-overlay.overlay .end-card.rumor-card .end-btns .tbtn,
-  body section#rumor-overlay.overlay .end-card.rumor-card .roc-go-btn,
-  body section#rumor-overlay.overlay .end-card.rumor-card .rumor-choice-btn,
-  .sl-btn,
-  body section#vn-saveload-modal.overlay .end-card.vn-modal-card .sl-btn,
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .sl-btn,
-  body section#vn-chapters-modal.overlay .end-card.vn-modal-card .chap-row,
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .prefs-seg-btn,
-  body section#vn-prefs-modal.overlay .end-card.vn-modal-card .prefs-toggle,
-  .rel-mini-btn,
-  .rel-act-btn,
-  #app #codex #codex-tabs .ptab.codex-tab-btn,
-  #app #codex #codex-list #bgm-room-stop,
-  #app #codex #codex-list .bgm-play-btn,
-  #app #codex #codex-list .memento-toggle-btn,
-  .ending-replay-btn {
-    min-height: 42px;
-  }
-
-  #app section#game-screen #text-box button.tb-backlog-btn,
-  #app section#game-screen #text-box .tb-backlog-btn,
-  #app section#game-screen #text-box #tb-backlog-btn {
-    height: auto;
-    min-height: 40px;
-    font-size: 12px;
-  }
-
-  #app section#game-screen #text-box .vn-ctrl-btn {
-    min-height: 34px;
-  }
-}
-
 @media (prefers-reduced-motion: reduce) {
   #app #codex #codex-list .bgm-wave.playing i,
   .bgm-wave.playing i {
diff --git a/css/indie-desktop.css b/css/indie-desktop.css
index 5cedd3e..a659e96 100644
--- a/css/indie-desktop.css
+++ b/css/indie-desktop.css
@@ -382,23 +382,6 @@ body.indie-fullscreen .indie-win-btn[data-indie-act="fullscreen"] {
   color: #b82946;
 }
 
-/* 响应式窄屏精简 */
-@media (max-width: 768px) {
-  .indie-win-controls {
-    gap: 10px;
-    padding-right: 10px;
-  }
-
-  .indie-win-kbd {
-    display: none;
-  }
-
-  .indie-win-btn {
-    min-height: 40px;
-    font-size: 12.5px;
-  }
-}
-
 /* ==================== 7. 全站雪瓷斜切游戏内自定义 Tooltip (#indie-tooltip) ==================== */
 #indie-tooltip.indie-tooltip {
   position: fixed;
diff --git a/css/item-art.css b/css/item-art.css
index ec77305..a6bb42e 100644
--- a/css/item-art.css
+++ b/css/item-art.css
@@ -1453,27 +1453,6 @@ body section#arena-loadout-modal.overlay .end-card.rumor-card .relics-dashboard
   }
 }
 
-@media (max-width: 720px) {
-  .inv-gb-shell {
-    grid-template-columns: minmax(0, 1fr);
-    min-height: 0;
-  }
-
-  .inv-gb-main {
-    padding: 0 0 12px;
-  }
-
-  .inv-gb-detail {
-    border-left: none;
-    border-top: 1px solid rgba(22, 88, 235, 0.18);
-    padding: 14px 2px 4px;
-  }
-
-  .arena-staff-strip .ass-grid {
-    grid-template-columns: minmax(0, 1fr);
-  }
-}
-
 @media (prefers-reduced-motion: reduce) {
   .inv-gb-slot,
   .inv-gb-slot .item-art-img,
diff --git a/css/prism-refraction-ui.css b/css/prism-refraction-ui.css
index a915687..b91b593 100644
--- a/css/prism-refraction-ui.css
+++ b/css/prism-refraction-ui.css
@@ -283,10 +283,6 @@
   pointer-events: auto;
 }
 
-@media (max-width: 640px) {
-  #hud .hud-wallet-panel { --hud-wallet-inset: 10px; }
-}
-
 #hud .hud-wallet-line,
 #hud .hud-wallet-fields,
 #hud .hud-wallet-actions {
@@ -6756,44 +6752,7 @@ body:has(#battle-screen:not(.hidden)) #sylvia-hub {
   }
 }
 
-/* 10.7 窄屏兜底与减弱动效偏好 */
-@media (max-width: 820px) {
-  body.roam #game-screen #sylvia-hub .sh-corner-controls {
-    top: calc(60px + env(safe-area-inset-top));
-    right: 8px;
-  }
-
-  body.roam #game-screen #sylvia-hub #sh-charm-popover,
-  body.roam #game-screen #sylvia-hub .sh-charm-popover {
-    top: calc(100px + env(safe-area-inset-top));
-    right: 8px;
-  }
-}
-
-@media (max-width: 680px) {
-  body.roam #game-screen {
-    --roam-dock-bottom: 6px;
-    --roam-dock-width: calc(100% - 16px);
-    --roam-dock-explore-h: 48px;
-    --roam-dock-dialog-h: 130px;
-    --abh: 48px;
-  }
-
-  body.roam #app #game-screen #action-bar,
-  body.roam #game-screen #action-bar {
-    padding: 0 10px;
-  }
-
-  body.roam #game-screen #text-box {
-    padding-left: 18px;
-    padding-right: 28px;
-  }
-
-  body.roam #game-screen #text-box.has-cameo {
-    padding-left: 78px;
-  }
-}
-
+/* 10.7 减弱动效偏好 */
 @media (prefers-reduced-motion: reduce) {
   body.roam #game-screen #text-box,
   body.roam #game-screen #action-bar,
diff --git a/css/raising-hub.css b/css/raising-hub.css
index e3fc211..de52ff0 100644
--- a/css/raising-hub.css
+++ b/css/raising-hub.css
@@ -3744,11 +3744,9 @@ body.roam #game-screen #sylvia-hub .sh-charm-popover {
 }
 
 /* =========================================================================
-   八、响应式精裁：
-       - 720p 笔电 (1280×720, max-height: 780px)
-       - 平板与安卓 Chrome 桌面版竖屏 ((orientation: portrait) and (max-width: 1120px))
-       - 手机竖屏 (390×844, max-width: 680px)
-       - 手机横屏 (844×390, max-height: 520px and orientation: landscape)
+   八、桌面窗口响应式精裁：
+       - 720p 笔电 (1280×720, max-height: 780px / 760px)
+       - 中窄桌面窗口 (max-width: 1040px / 900px / 899px) 与短屏弹窗 (max-height: 520px)
    ========================================================================= */
 
 /* 720p 笔电折叠屏优化 (1280×720) */
@@ -3949,14 +3947,8 @@ body.roam #game-screen #sylvia-hub .sh-charm-popover {
   }
 }
 
-@media (max-width: 720px) {
-  .rh-mail-list {
-    grid-template-columns: 1fr;
-  }
-}
-
-/* 900px 以下及竖屏平板：维持重复浮空头像隐藏 */
-@media (max-width: 899px), (orientation: portrait) and (max-width: 1120px) {
+/* 900px 以下：维持重复浮空头像隐藏 */
+@media (max-width: 899px) {
   #sylvia-hub .sh-avatar-stage,
   #sylvia-hub[data-density="with-npc"] .sh-avatar-stage {
     display: none !important;
@@ -4026,491 +4018,6 @@ body.roam #game-screen #sylvia-hub .sh-charm-popover {
   }
 }
 
-/* 安卓 Chrome 桌面版竖屏专属舒适触控与阅读比例 (980×2120 等 portrait 681px–1120px) */
-@media (orientation: portrait) and (min-width: 681px) and (max-width: 1120px) {
-  body.roam #game-screen #sylvia-hub .sh-corner-controls {
-    top: calc(60px + env(safe-area-inset-top));
-    bottom: auto;
-    right: 8px;
-    left: auto;
-    height: 36px;
-    min-height: 36px;
-  }
-
-  #game-screen #sylvia-hub .hud-mood-pill,
-  #game-screen #sylvia-hub .rh-dock-chip {
-    min-height: 32px;
-    font-size: 13px;
-  }
-
-  #game-screen #sylvia-hub .sh-charm-btn {
-    width: 30px;
-    height: 30px;
-  }
-
-  .rh-modal-shell,
-  #map-overlay.rh-visual-map-active .end-card.map-card,
-  #ending-screen .end-card.rh-ending-shell,
-  #ending-screen.rh-ending-overlay .end-card.rh-ending-shell {
-    width: min(94vw, 880px);
-    max-height: min(86dvh, 1180px);
-  }
-
-  .rh-close-x,
-  #map-overlay.rh-visual-map-active .modal-close-x,
-  .rh-btn,
-  .rh-preset-btn,
-  .rh-cat-tab,
-  .rh-subtab {
-    min-height: 44px;
-  }
-
-  .rh-map-cards {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-    gap: 14px;
-  }
-
-  .rh-shop-grid,
-  .rh-palette-grid {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-  }
-
-  .rh-mail-list {
-    grid-template-columns: 1fr;
-  }
-}
-
-/* 手机竖屏精裁 (390×844, max-width: 680px) */
-@media (max-width: 680px) {
-  body.roam #game-screen #sylvia-hub .sh-corner-controls {
-    top: calc(60px + env(safe-area-inset-top));
-    bottom: auto;
-    left: auto;
-    right: 8px;
-    max-width: calc(100vw - 16px);
-    height: 34px;
-    min-height: 34px;
-    padding: 0 8px;
-    justify-content: flex-end;
-    overflow-x: auto;
-    scrollbar-width: none;
-  }
-
-  #game-screen #sylvia-hub .sh-corner-controls::-webkit-scrollbar {
-    display: none;
-  }
-
-  #game-screen #sylvia-hub .hud-mood-pill {
-    min-height: 30px;
-    height: 30px;
-    padding: 0 8px;
-    font-size: 11.5px;
-  }
-
-  #game-screen #sylvia-hub .sh-charm-btn {
-    width: 26px;
-    height: 26px;
-  }
-
-  #game-screen #sylvia-hub .sh-charm-btn:nth-child(n+2) {
-    display: none;
-  }
-
-  #game-screen #sylvia-hub .sh-charm-popover,
-  #game-screen #sylvia-hub .sh-charm-popover.has-item-art {
-    top: calc(100px + env(safe-area-inset-top));
-    bottom: auto;
-    left: 8px;
-    right: 8px;
-    max-width: none;
-  }
-
-  #game-screen #sylvia-hub .rh-dock-chip {
-    min-height: 32px;
-    height: 32px;
-    padding: 0 8px;
-    font-size: 11.5px;
-    gap: 4px;
-    flex: 0 0 auto;
-    justify-content: center;
-  }
-
-  #game-screen #sylvia-hub .rh-dock-chip .rh-dc-full {
-    display: none;
-  }
-
-  #game-screen #sylvia-hub .rh-dock-chip .rh-dc-short {
-    display: inline;
-  }
-
-  .rh-badge-count {
-    min-width: 17px;
-    height: 17px;
-    padding: 0 4px;
-  }
-
-  #sylvia-hub .sh-avatar-stage,
-  #sylvia-hub[data-density="with-npc"] .sh-avatar-stage {
-    display: none !important;
-  }
-
-  .rh-overlay,
-  #map-overlay.rh-visual-map-active.overlay {
-    padding: max(10px, env(safe-area-inset-top)) 10px max(10px, env(safe-area-inset-bottom));
-  }
-
-  .rh-modal-shell,
-  #map-overlay.rh-visual-map-active .end-card.map-card,
-  #ending-screen .end-card.rh-ending-shell,
-  #ending-screen.rh-ending-overlay .end-card.rh-ending-shell {
-    max-height: 92dvh;
-    border-radius: 3px;
-  }
-
-  .rh-modal-head,
-  #map-overlay.rh-visual-map-active .modal-head,
-  .rh-modal-scroll,
-  #map-overlay.rh-visual-map-active .modal-scroll,
-  .rh-modal-foot,
-  #map-overlay.rh-visual-map-active .modal-foot,
-  .rh-subtabs {
-    padding-left: 15px;
-    padding-right: 15px;
-  }
-
-  .rh-modal-scroll,
-  #map-overlay.rh-visual-map-active .modal-scroll,
-  #ending-screen .rh-modal-scroll {
-    padding-bottom: 32px;
-  }
-
-  .rh-modal-head::after,
-  #map-overlay.rh-visual-map-active .modal-head::after {
-    left: 15px;
-  }
-
-  .rh-head-crest {
-    width: 24px;
-    height: 24px;
-  }
-
-  .rh-modal-head h2,
-  #map-overlay.rh-visual-map-active .modal-head h2 {
-    font-size: 17.5px;
-  }
-
-  #ending-screen #end-title,
-  #ending-screen.rh-ending-overlay #end-title {
-    font-size: 19px;
-    line-height: 1.3;
-  }
-
-  .rh-close-x,
-  #map-overlay.rh-visual-map-active .modal-close-x,
-  .rh-btn,
-  .rh-subtab {
-    min-height: 44px;
-  }
-
-  /* 移动端小铺顶栏：标题独占整行，金币/优待另起一行，关闭符固定右上角 */
-  .rh-shop-shell .rh-modal-head {
-    flex-wrap: wrap;
-    align-items: flex-start;
-    padding-right: 54px;
-    gap: 8px 10px;
-  }
-
-  .rh-shop-shell .rh-head-title {
-    flex: 1 1 100%;
-  }
-
-  .rh-shop-shell .rh-head-right {
-    width: 100%;
-    padding-left: 34px;
-    gap: 10px;
-  }
-
-  .rh-shop-shell .rh-close-x {
-    position: absolute;
-    top: 10px;
-    right: 10px;
-  }
-
-  #shop-overlay .rh-sc-actions .rh-sc-btn,
-  #shop-overlay .rh-gift-item .rh-sc-btn {
-    height: 34px;
-    min-height: 34px;
-    padding: 0 10px;
-  }
-
-  .rh-sched-toolbar {
-    flex-wrap: wrap;
-    gap: 6px;
-    padding-bottom: 8px;
-    margin-bottom: 10px;
-  }
-
-  .rh-preset-bar {
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    scrollbar-width: none;
-    width: 100%;
-  }
-
-  .rh-preset-bar::-webkit-scrollbar {
-    display: none;
-  }
-
-  .rh-preset-lbl {
-    white-space: nowrap;
-    flex-shrink: 0;
-    font-size: 12px;
-  }
-
-  .rh-preset-btn {
-    min-height: 36px;
-    padding: 4px 8px;
-    font-size: 12px;
-    white-space: nowrap;
-    flex-shrink: 0;
-  }
-
-  .rh-slots-row {
-    gap: 7px;
-    margin-bottom: 10px;
-  }
-
-  .rh-slot-card {
-    min-height: 54px;
-    padding: 7px 10px;
-    gap: 4px;
-    --ice-control-radius: var(--ice-button-radius);
-    border-radius: var(--ice-button-radius);
-    corner-shape: bevel;
-    clip-path: var(--ice-button-clip);
-  }
-
-  .rh-cat-tabs {
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    scrollbar-width: none;
-    margin-bottom: 10px;
-  }
-
-  .rh-cat-tabs::-webkit-scrollbar {
-    display: none;
-  }
-
-  .rh-cat-tab {
-    min-height: 40px;
-    padding: 6px 11px 8px;
-    white-space: nowrap;
-    flex-shrink: 0;
-  }
-
-  .rh-slots-row,
-  .rh-mail-list,
-  .rh-shop-grid,
-  .rh-palette-grid {
-    grid-template-columns: 1fr;
-  }
-
-  /* 移动端终幕 (MP08) & 季度手账 (MP08b)：104×136 紧致并排肖像，完整保留头眼与领口 */
-  .rh-rep-hero,
-  .rh-end-hero {
-    grid-template-columns: 104px minmax(0, 1fr);
-    gap: 10px 12px;
-    align-items: start;
-    min-height: 0;
-    margin-bottom: 14px;
-  }
-
-  .rh-rep-portrait,
-  .rh-end-portrait {
-    grid-column: 1;
-    grid-row: 1 / 3;
-    width: 104px;
-    height: 136px;
-    min-height: 136px;
-    border-radius: 2px;
-    padding: 2px;
-  }
-
-  .rh-rep-portrait img,
-  .rh-end-portrait img {
-    width: 100%;
-    height: 100%;
-    min-height: 130px;
-    object-fit: cover;
-    object-position: 50% 12%;
-  }
-
-  .rh-rep-summary,
-  .rh-end-identity {
-    display: contents;
-  }
-
-  .rh-rep-stamps {
-    grid-column: 2;
-    grid-row: 1;
-    gap: 5px 10px;
-    padding-bottom: 6px;
-  }
-
-  .rh-rep-steps {
-    grid-column: 2;
-    grid-row: 2;
-    gap: 4px 10px;
-  }
-
-  .rh-step-pill.is-calm {
-    font-size: 11.5px;
-    white-space: nowrap;
-  }
-
-  .rh-rep-diary,
-  .rh-note-quote {
-    grid-column: 1 / -1;
-    grid-row: 3;
-    padding: 8px 0 8px 12px;
-    margin: 4px 0 6px;
-  }
-
-  .rh-rep-diary p,
-  .rh-note-quote p {
-    font-size: 13.5px;
-    line-height: 1.66;
-  }
-
-  .rh-rep-stats-grid {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-    gap: 10px 16px;
-    margin-bottom: 10px;
-  }
-
-  .rh-rs-top {
-    font-size: 12.5px;
-    margin-bottom: 7px;
-  }
-
-  .rh-end-badges {
-    grid-column: 2;
-    grid-row: 1 / 3;
-    align-self: center;
-    gap: 6px 10px;
-  }
-
-  .rh-end-pill {
-    font-size: 11.5px;
-  }
-
-  #end-stats.rh-end-stats-strip,
-  #ending-screen #end-stats.rh-end-stats-strip,
-  #ending-screen.rh-ending-overlay #end-stats.rh-end-stats-strip {
-    grid-column: 1 / -1;
-    grid-row: 3;
-    padding: 8px 0;
-    gap: 5px 10px;
-    font-size: 12px;
-  }
-
-  .rh-end-echo {
-    grid-column: 1 / -1;
-    grid-row: 4;
-    padding: 4px 2px 4px 12px;
-  }
-
-  /* 移动端舆图 (MP04)：横向画册图版（左 112px 缩略图 + 右侧文字，保留 34px 角色圆徽） */
-  .rh-map-cards {
-    grid-template-columns: 1fr;
-    gap: 10px;
-  }
-
-  #map-overlay .map-cell.rh-map-card {
-    display: grid;
-    grid-template-columns: 112px minmax(0, 1fr);
-    align-items: stretch;
-  }
-
-  #map-overlay .rh-map-thumb {
-    width: 112px;
-    height: 100%;
-    min-height: 102px;
-    aspect-ratio: auto;
-  }
-
-  #map-overlay .rh-map-card-body {
-    padding: 9px 12px;
-    justify-content: center;
-    gap: 3px;
-    border-top: none;
-    border-left: 1px solid var(--rh-hairline);
-  }
-
-  #map-overlay .rh-map-here-pill {
-    top: 5px;
-    left: 5px;
-    padding: 2px 6px;
-    font-size: 11.5px;
-  }
-
-  #map-overlay .rh-map-badges {
-    gap: 3px;
-  }
-
-  #map-overlay .rh-map-badge {
-    padding: 1px 5px;
-    font-size: 11.5px;
-  }
-
-  #map-overlay .rh-map-npcs {
-    bottom: 5px;
-    left: 5px;
-    right: 5px;
-    gap: 5px;
-  }
-
-  #map-overlay .map-npc-pin {
-    width: 30px;
-    height: 30px;
-  }
-
-  #map-overlay .mnp-heart {
-    font-size: 11.5px;
-    line-height: 1.15;
-    padding: 1px 4px;
-    right: -6px;
-    bottom: -5px;
-    gap: 1px;
-  }
-
-  #map-overlay .mnp-heart .rh-ico {
-    width: 9px;
-    height: 9px;
-  }
-
-  /* 移动端弹窗底栏：均分两列按钮网格 */
-  .rh-modal-foot,
-  #map-overlay.rh-visual-map-active .modal-foot {
-    display: grid;
-    grid-template-columns: 1fr 1fr;
-    gap: 10px;
-    padding: 10px 15px 12px;
-  }
-
-  .rh-modal-foot > .rh-btn,
-  #map-overlay.rh-visual-map-active .modal-foot > .tbtn {
-    width: 100%;
-    padding: 8px 12px;
-  }
-
-  .rh-modal-foot > .rh-btn:only-child,
-  #map-overlay.rh-visual-map-active .modal-foot > .tbtn:only-child,
-  #ending-screen .rh-modal-foot > #rh-end-continue {
-    grid-column: 1 / -1;
-  }
-}
-
 /* 短屏弹窗紧凑适配 (max-height: 520px) */
 @media (max-height: 520px) {
   .rh-modal-shell,
@@ -4537,51 +4044,6 @@ body.roam #game-screen #sylvia-hub .sh-charm-popover {
   }
 }
 
-/* 横屏手机精裁 (844×390 等 max-height: 520px 且横屏)：紧贴右上角 HUD 下沿，不遮挡画心与立绘额头 */
-@media (max-height: 520px) and (orientation: landscape) {
-  #sylvia-hub .sh-avatar-stage,
-  #sylvia-hub[data-density="with-npc"] .sh-avatar-stage {
-    display: none !important;
-  }
-
-  body.roam #game-screen #sylvia-hub .sh-corner-controls {
-    top: calc(54px + env(safe-area-inset-top));
-    bottom: auto;
-    right: 10px;
-    left: auto;
-    height: 28px;
-    min-height: 28px;
-    max-width: calc(100vw - 20px);
-  }
-
-  #game-screen #sylvia-hub .sh-charm-btn:nth-child(n+2) {
-    display: none;
-  }
-
-  #game-screen #sylvia-hub .hud-mood-pill,
-  #game-screen #sylvia-hub .rh-dock-chip {
-    min-height: 28px;
-    height: 28px;
-    padding: 0 8px;
-    font-size: 11.5px;
-    gap: 4px;
-  }
-
-  #game-screen #sylvia-hub .sh-charm-btn {
-    width: 24px;
-    height: 24px;
-    min-height: 24px;
-  }
-
-  #game-screen #sylvia-hub .rh-dock-chip .rh-dc-full {
-    display: none;
-  }
-
-  #game-screen #sylvia-hub .rh-dock-chip .rh-dc-short {
-    display: inline;
-  }
-}
-
 /* 火漆信匣 #letter-demo 专属火漆色补全（霜杉银印 wax-silver + 紫蝶竹印 wax-violet） */
 .letter-seal.wax-silver,
 .letter-demo.wax-silver .letter-seal {
@@ -5086,39 +4548,6 @@ body.roam #game-screen #sylvia-hub .sh-charm-popover {
 .rh-rt-tag.is-bonus { color: var(--rh-sapphire); }
 .rh-rt-tag.is-warn { color: #9a6518; }
 
-@media (max-width: 720px) {
-  .rh-action-shell .rh-modal-head {
-    flex-wrap: wrap;
-  }
-  .rh-sheet-status {
-    margin-left: 0;
-    width: 100%;
-    padding-top: 4px;
-  }
-  .rh-do-row {
-    grid-template-columns: 32px minmax(0, 1fr);
-    gap: 10px;
-  }
-  .rh-do-row .rh-act-chibi {
-    width: 32px;
-    height: 32px;
-  }
-  .rh-do-cost {
-    grid-column: 2;
-    flex-direction: row;
-    align-items: center;
-    justify-content: flex-start;
-    gap: 10px;
-    padding-left: 0;
-    border-left: none;
-  }
-  .rh-result-toast {
-    top: calc(88px + env(safe-area-inset-top));
-    right: 10px;
-    max-width: calc(100vw - 20px);
-  }
-}
-
 @media (prefers-reduced-motion: reduce) {
   .sh-img,
   .sylvia-figure.is-tapped .sh-img,
diff --git a/css/system-chronicle.css b/css/system-chronicle.css
index 66edae4..54fc56d 100644
--- a/css/system-chronicle.css
+++ b/css/system-chronicle.css
@@ -5641,1239 +5641,6 @@ body.ai-drawer-open #app section#game-screen #text-box .vn-read-controls {
   text-overflow: ellipsis;
 }
 
-/* =========================================================================
-   8. 全面响应式：390×844 竖屏 / 安卓桌面版网站 980×2120 / 844×390 横屏护栏
-      （完整覆盖 orientation: portrait + max-aspect-ratio: 4/5 + Round-3 全项锁定修复）
-   ========================================================================= */
-
-@media (max-width: 820px),
-       (orientation: portrait) and (max-width: 1120px),
-       (max-aspect-ratio: 4/5),
-       (max-width: 920px) and (max-height: 520px) {
-  #hud {
-    padding: calc(6px + env(safe-area-inset-top)) 8px 6px;
-    gap: 6px;
-    align-items: flex-start;
-  }
-
-  #hud .hud-left,
-  #hud .hud-left[data-liquid-prism-role="hud"] {
-    flex: 1 1 auto;
-    width: auto;
-    min-width: 0;
-    max-width: min(360px, calc(100% - 186px));
-    padding: 5px 10px 5px 7px;
-    gap: 7px;
-    border-radius: 3px !important;
-  }
-
-  #hud #hud-face {
-    width: 38px;
-    height: 38px;
-    margin-bottom: 0;
-  }
-
-  #hud .hud-row1 {
-    gap: 4px;
-    font-size: 11.5px;
-  }
-
-  #hud .hud-row2 {
-    gap: 5px;
-    font-size: 11.5px;
-    margin-bottom: 0;
-  }
-
-  #hud .hud-bars {
-    gap: 3px;
-  }
-
-  #hud .hud-bar-line {
-    grid-template-columns: 28px 1fr auto;
-    gap: 5px;
-  }
-
-  #hud .hud-right {
-    display: flex;
-    align-items: center;
-    gap: 2px;
-    padding: 3px;
-    border-radius: 3px;
-    flex-shrink: 0;
-  }
-
-  #hud .hud-right .chip,
-  #hud .hud-right .chip.chip-vn,
-  #hud .hud-right #btn-ai-drawer.chip-ai,
-  #hud .hud-right #btn-causal-quick.chip-causal {
-    width: 42px;
-    height: 42px;
-    min-width: 42px;
-    min-height: 42px;
-    padding: 0;
-    border-radius: 2px;
-    box-shadow: none;
-    flex-shrink: 0;
-  }
-
-  #hud .hud-right:not(.more-open):not(.is-open) .chip .chip-lbl {
-    display: none;
-  }
-
-  #hud .hud-right #btn-ui {
-    margin-left: 0;
-  }
-
-  #hud .hud-right #btn-ui::before {
-    display: none;
-  }
-
-  #hud .hud-right #btn-hud-more {
-    display: inline-flex;
-    order: 99;
-  }
-
-  /* Fold overflow items out of compact top bar until .more-open / .is-open is active (<=4 visible chips) */
-  #hud .hud-right:not(.more-open):not(.is-open) .hud-overflow-item,
-  #hud .hud-right:not(.more-open):not(.is-open) #btn-causal-quick,
-  #hud .hud-right:not(.more-open):not(.is-open) #btn-chapters,
-  #hud .hud-right:has(#btn-hud-more):not(.more-open):not(.is-open) > .chip:not(#btn-panel):not(#btn-saveload):not(#btn-ai-drawer):not(#btn-hud-more) {
-    display: none;
-  }
-
-  /* TRUE Mobile Bottom Sheet More Drawer when .more-open or .is-open is active (flush bottom, z-index 55) */
-  #hud .hud-right.more-open,
-  #hud .hud-right.is-open {
-    position: fixed;
-    left: 0;
-    right: 0;
-    bottom: 0;
-    top: auto;
-    width: auto;
-    max-width: 520px;
-    margin: 0 auto;
-    max-height: min(74dvh, calc(100dvh - 72px));
-    overflow-y: auto;
-    -webkit-overflow-scrolling: touch;
-    z-index: 55;
-    display: grid;
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-    gap: 0 16px;
-    padding: 20px 14px max(14px, env(safe-area-inset-bottom));
-    border-radius: 12px 12px 0 0;
-    background-color: rgba(250, 251, 253, 0.98);
-    background-image: linear-gradient(90deg, transparent calc(50% - 0.5px), rgba(27, 35, 51, 0.10) calc(50% - 0.5px), rgba(27, 35, 51, 0.10) calc(50% + 0.5px), transparent calc(50% + 0.5px));
-    background-size: 100% calc(100% - 76px);
-    background-position: center 20px;
-    background-repeat: no-repeat;
-    border: 1px solid rgba(27, 35, 51, 0.16);
-    border-top: 1.5px solid #1C4CB8;
-    border-bottom: none;
-    box-shadow:
-      0 -12px 36px rgba(18, 24, 34, 0.20),
-      0 0 0 100vmax rgba(18, 24, 34, 0.42);
-    backdrop-filter: blur(18px);
-    -webkit-backdrop-filter: blur(18px);
-  }
-
-  #hud .hud-right.more-open::before,
-  #hud .hud-right.is-open::before {
-    content: '';
-    position: absolute;
-    top: 8px;
-    left: 50%;
-    transform: translateX(-50%);
-    width: 34px;
-    height: 2px;
-    border-radius: 0;
-    background: rgba(27, 35, 51, 0.24);
-    pointer-events: none;
-  }
-
-  #hud .hud-right.more-open .chip,
-  #hud .hud-right.more-open .chip.chip-vn,
-  #hud .hud-right.more-open .hud-overflow-item,
-  #hud .hud-right.more-open #btn-ai-drawer.chip-ai,
-  #hud .hud-right.more-open #btn-causal-quick.chip-causal,
-  #hud .hud-right.more-open #btn-chapters,
-  #hud .hud-right.is-open .chip,
-  #hud .hud-right.is-open .chip.chip-vn,
-  #hud .hud-right.is-open .hud-overflow-item,
-  #hud .hud-right.is-open #btn-ai-drawer.chip-ai,
-  #hud .hud-right.is-open #btn-causal-quick.chip-causal,
-  #hud .hud-right.is-open #btn-chapters {
-    display: inline-flex;
-    width: 100%;
-    min-width: 0;
-    min-height: 44px;
-    height: auto;
-    padding: 8px 8px;
-    justify-content: flex-start;
-    gap: 8px;
-    background: transparent;
-    color: #1B2333;
-    font-size: 13px;
-    font-weight: 600;
-    backdrop-filter: none;
-    -webkit-backdrop-filter: none;
-    border: 1px solid var(--ice-button-edge);
-    --ice-control-radius: var(--ice-button-radius);
-    border-radius: var(--ice-button-radius);
-    corner-shape: bevel;
-    clip-path: var(--ice-button-clip);
-  }
-
-  #hud .hud-right.more-open .chip .chip-lbl,
-  #hud .hud-right.is-open .chip .chip-lbl {
-    display: inline;
-    font-size: 13px;
-    font-weight: 700;
-    white-space: nowrap;
-    overflow: hidden;
-    text-overflow: ellipsis;
-  }
-
-  #hud .hud-right.more-open .chip:not(:has(.chip-lbl))[aria-label]::after,
-  #hud .hud-right.is-open .chip:not(:has(.chip-lbl))[aria-label]::after {
-    content: attr(aria-label);
-    font-size: 13px;
-    font-weight: 600;
-    white-space: nowrap;
-    overflow: hidden;
-    text-overflow: ellipsis;
-  }
-
-  #hud .hud-right.more-open .chip:not(:has(.chip-lbl)):not([aria-label])::after,
-  #hud .hud-right.is-open .chip:not(:has(.chip-lbl)):not([aria-label])::after {
-    content: attr(title);
-    font-size: 13px;
-    font-weight: 600;
-    white-space: nowrap;
-    overflow: hidden;
-    text-overflow: ellipsis;
-  }
-
-  /* Full-width bottom 收起菜单 bar */
-  #hud .hud-right.more-open #btn-hud-more,
-  #hud .hud-right.is-open #btn-hud-more {
-    order: 999;
-    grid-column: 1 / -1;
-    justify-content: center;
-    margin-top: 10px;
-    border-radius: 2px;
-    background: #EEF4FC;
-    border: 1px solid rgba(28, 76, 184, 0.36);
-    color: #1C4CB8;
-  }
-
-  .stats-split-layout {
-    grid-template-columns: 1fr;
-    gap: 18px;
-  }
-
-  .stats-radar-stage,
-  .stats-radar-box {
-    border-right: none;
-    border-bottom: 1px solid rgba(27, 35, 51, 0.12);
-    padding: 4px 2px 14px;
-  }
-}
-
-@media (max-width: 760px),
-       (orientation: portrait) and (max-width: 1120px),
-       (max-aspect-ratio: 4/5) {
-  /* Dock VN read controls + backlog button cleanly above #text-box (ZERO text collision) */
-  #app section#game-screen #text-box button.tb-backlog-btn,
-  #app section#game-screen #text-box .tb-backlog-btn,
-  #app section#game-screen #text-box #tb-backlog-btn {
-    top: auto;
-    bottom: calc(100% + 6px);
-    right: 10px;
-    height: auto;
-    min-height: 30px;
-    padding: 4px 10px;
-    border-radius: 2px;
-    background: rgba(250, 251, 253, 0.92);
-    border: 1px solid rgba(27, 35, 51, 0.14);
-    color: #1B2333;
-    font-size: 11.5px;
-    backdrop-filter: blur(10px);
-    -webkit-backdrop-filter: blur(10px);
-  }
-
-  #app section#game-screen #text-box .vn-read-controls {
-    top: auto;
-    bottom: calc(100% + 6px);
-    right: 92px;
-    min-height: 30px;
-    padding: 2px 4px;
-    border-radius: 2px;
-    background: rgba(250, 251, 253, 0.92);
-    border: 1px solid rgba(27, 35, 51, 0.14);
-    backdrop-filter: blur(10px);
-    -webkit-backdrop-filter: blur(10px);
-  }
-
-  /* Single-row horizontal scrollable editorial tabs on #panel */
-  #panel .modal-head,
-  #panel .panel-modal-head {
-    flex-wrap: nowrap;
-    align-items: center;
-    gap: 8px;
-    padding: 0 10px 0 14px;
-  }
-
-  #panel #panel-tabs {
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    overflow-y: hidden;
-    scrollbar-width: none;
-    -webkit-overflow-scrolling: touch;
-    flex: 1 1 auto;
-    min-width: 0;
-    align-items: center;
-    gap: 14px;
-    padding: 0 22px 0 0;
-    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 22px), transparent 100%);
-    mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 22px), transparent 100%);
-  }
-
-  #panel #panel-tabs::-webkit-scrollbar {
-    display: none;
-  }
-
-  #panel #panel-tabs .ptab {
-    flex: 0 0 auto;
-    white-space: nowrap;
-    min-width: 44px;
-    min-height: 44px;
-    padding: 10px 8px 9px;
-    justify-content: center;
-    font-size: 13px;
-    border-radius: 0;
-    clip-path: none;
-  }
-
-  #panel .modal-close-x,
-  #panel .panel-modal-head .modal-close-x {
-    flex: 0 0 42px;
-    width: 42px;
-    height: 42px;
-    margin: 6px 0;
-  }
-
-  #codex #codex-tabs {
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    overflow-y: hidden;
-    scrollbar-width: none;
-    -webkit-overflow-scrolling: touch;
-    gap: 16px;
-    padding-right: 20px;
-    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 22px), transparent 100%);
-    mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 22px), transparent 100%);
-  }
-
-  #codex #codex-tabs::-webkit-scrollbar {
-    display: none;
-  }
-
-  #codex #codex-tabs .ptab {
-    flex: 0 0 auto;
-    white-space: nowrap;
-    min-height: 42px;
-  }
-
-  /* Compact horizontal identity header so HP/MP/ST & stats sit above the fold */
-  .sys-chronicle {
-    grid-template-columns: 1fr;
-    gap: 16px;
-  }
-
-  .sc-portrait-col {
-    display: grid;
-    grid-template-columns: 80px minmax(0, 1fr);
-    grid-template-rows: auto auto auto auto;
-    column-gap: 14px;
-    row-gap: 6px;
-    align-items: center;
-    padding: 4px 0 14px;
-    border-right: none;
-    border-bottom: 1px solid rgba(27, 35, 51, 0.12);
-  }
-
-  .sc-portrait-frame,
-  .sc-portrait-stage,
-  .sc-portrait-wrap {
-    grid-column: 1;
-    grid-row: 1 / 3;
-    width: 80px;
-    height: 88px;
-    border-radius: 0;
-  }
-
-  .sc-portrait-frame::before {
-    width: 82px;
-    height: 82px;
-  }
-
-  .sc-portrait-img {
-    height: 86px;
-    width: 100%;
-    max-width: none;
-  }
-
-  .sc-portrait-fallback,
-  .sc-portrait-crest {
-    height: 100%;
-    font-size: 26px;
-  }
-
-  .sc-astrolabe-ring {
-    width: 82px;
-    height: 82px;
-  }
-
-  .sc-name-plate {
-    grid-column: 2;
-    grid-row: 1;
-    align-items: flex-start;
-    text-align: left;
-    padding: 0;
-    border-bottom: none;
-    gap: 2px;
-  }
-
-  .sc-name-plate h3,
-  .sc-display-name,
-  .sc-name {
-    font-size: 16.5px;
-  }
-
-  .sc-crest-row,
-  .sc-badges {
-    grid-column: 2;
-    grid-row: 2;
-    justify-content: flex-start;
-    margin-top: 0;
-  }
-
-  .sc-exp-wrap {
-    grid-column: 1 / -1;
-    padding: 4px 0 0;
-  }
-
-  .sc-constellation {
-    grid-column: 1 / -1;
-    margin-top: 4px;
-    padding: 8px 0 2px;
-  }
-
-  #panel .modal-scroll,
-  #stats-overlay .modal-scroll,
-  #codex .modal-scroll {
-    padding: 14px 16px;
-  }
-
-  #pick-screen,
-  #pick-screen.overlay {
-    padding: max(14px, env(safe-area-inset-top)) 14px max(14px, env(safe-area-inset-bottom));
-  }
-
-  #pick-grid {
-    gap: 10px;
-    max-height: calc(100dvh - 170px);
-  }
-
-  .pick-card {
-    flex: 1 1 210px;
-    max-width: 100%;
-    min-height: 204px;
-    padding: 18px 14px 14px;
-  }
-}
-
-@media (max-width: 760px) {
-  .stats-rune-grid,
-  #stats-body .stat-orb {
-    grid-template-columns: 1fr;
-  }
-
-  .stats-rune-card:nth-child(odd),
-  #stats-body .stat-item:nth-child(odd) {
-    border-right: none;
-    padding-left: 4px;
-  }
-
-  .stats-rune-card:nth-child(even),
-  #stats-body .stat-item:nth-child(even) {
-    padding-left: 4px;
-  }
-
-  .stats-rune-card:nth-child(even)::before,
-  #stats-body .stat-item:nth-child(even)::before {
-    left: 4px;
-  }
-
-  .stats-rune-card,
-  #stats-body .stat-item {
-    border-bottom: 1px solid rgba(27, 35, 51, 0.12);
-  }
-}
-
-@media (max-width: 680px),
-       (orientation: portrait) and (max-width: 1120px),
-       (max-aspect-ratio: 4/5) {
-  /* Single non-overlapping mobile action rail: .ab-scroll + pinned right faceted sapphire CTA */
-  #action-bar {
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    overflow-y: hidden;
-    justify-content: flex-start;
-    align-items: center;
-    gap: 8px;
-    padding: 7px 10px calc(7px + env(safe-area-inset-bottom));
-    scrollbar-width: none;
-    -webkit-overflow-scrolling: touch;
-  }
-
-  #action-bar:has(.ab-scroll) {
-    overflow: hidden;
-    justify-content: space-between;
-  }
-
-  #action-bar::-webkit-scrollbar {
-    display: none;
-  }
-
-  #action-bar .ab-scroll {
-    flex: 1 1 auto;
-    min-width: 0;
-    display: flex;
-    flex-wrap: nowrap;
-    align-items: center;
-    justify-content: flex-start;
-    gap: 2px;
-    overflow-x: auto;
-    overflow-y: hidden;
-    scrollbar-width: none;
-    -webkit-overflow-scrolling: touch;
-    padding-right: 26px;
-    border-right: none;
-    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 32px), transparent 100%);
-    mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 32px), transparent 100%);
-  }
-
-  #action-bar .ab-scroll::-webkit-scrollbar {
-    display: none;
-  }
-
-  #action-bar .abtn {
-    flex: 0 0 auto;
-    min-height: 44px;
-    padding: 8px 11px;
-    font-size: 13px;
-    white-space: nowrap;
-  }
-
-  #action-bar .ab-scroll .abtn::before {
-    display: none;
-  }
-
-  #action-bar:not(:has(.ab-scroll)) .abtn[data-act="next"] {
-    position: sticky;
-    right: 0;
-    z-index: 3;
-    margin-left: auto;
-    box-shadow: 0 4px 12px rgba(18, 24, 34, 0.16);
-  }
-
-  #action-bar .ab-next-pinned,
-  #action-bar:has(.ab-scroll) .abtn[data-act="next"] {
-    position: static;
-    flex: 0 0 auto;
-    margin-left: 0;
-    min-height: 44px;
-    padding: 8px 18px;
-    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 4px 12px rgba(18, 24, 34, 0.16);
-  }
-
-  /* Non-overlapping top-docked flex hairline signpost rail for hotspots on portrait */
-  #hotspots {
-    top: 46px;
-    left: 8px;
-    right: 8px;
-    bottom: auto;
-    max-height: calc(100% - var(--boxh) - 58px);
-    display: flex;
-    flex-wrap: wrap;
-    align-items: flex-start;
-    align-content: flex-start;
-    gap: 6px;
-    padding: 4px 2px;
-    overflow-y: auto;
-  }
-
-  #hotspots .hotspot,
-  #hotspots .hotspot.vignette-spot {
-    position: static !important;
-    left: auto !important;
-    top: auto !important;
-    transform: none !important;
-    width: auto;
-    min-height: 36px;
-    max-width: min(284px, calc(100vw - 24px)) !important;
-    padding: 6px 11px !important;
-    font-size: 12px;
-    animation: none;
-  }
-
-  #hotspots .hotspot:active,
-  #hotspots .hotspot.vignette-spot:active {
-    transform: scale(0.97) !important;
-  }
-
-  #stage {
-    --boxh: clamp(148px, 24dvh, 196px);
-    --ph: min(380px, 48dvh);
-  }
-
-  body.roam #stage {
-    --boxh: clamp(104px, 18dvh, 140px);
-  }
-
-  #text-box,
-  body.roam #text-box.season-flavor {
-    display: flex;
-    flex-direction: column;
-    padding: 18px 14px calc(14px + env(safe-area-inset-bottom));
-  }
-
-  #text-box.has-cameo {
-    padding-left: 84px;
-  }
-
-  #text,
-  body.roam #text {
-    flex: 1 1 auto;
-    min-height: 0;
-    height: auto;
-    font-size: 16px;
-    line-height: 1.68;
-  }
-
-  #more,
-  #tb-next {
-    min-width: 44px;
-    min-height: 44px;
-    right: 6px;
-    bottom: calc(4px + env(safe-area-inset-bottom));
-  }
-
-  #tb-speaker {
-    left: 12px;
-    top: -18px;
-  }
-
-  .overlay,
-  #panel.overlay,
-  #stats-overlay.overlay,
-  #codex.overlay,
-  #help-screen.overlay,
-  #map-overlay.overlay,
-  #backlog-overlay.overlay {
-    padding: max(8px, env(safe-area-inset-top)) 8px max(8px, env(safe-area-inset-bottom));
-  }
-
-  .end-card,
-  #panel .end-card,
-  #stats-overlay .end-card,
-  #codex .end-card,
-  #map-overlay .end-card {
-    max-height: 92dvh;
-    border-radius: 3px;
-  }
-
-  #panel .modal-close-x,
-  #panel .panel-modal-head .modal-close-x,
-  #stats-overlay .modal-close-x,
-  #codex .modal-close-x,
-  #help-screen .modal-close-x,
-  #map-overlay .modal-close-x,
-  #backlog-overlay .modal-close-x,
-  #sys-popup .modal-close-x {
-    flex: 0 0 44px;
-    width: 44px;
-    height: 44px;
-  }
-
-  #cg-text {
-    font-size: 16px;
-    line-height: 1.72;
-    padding: 16px 16px calc(18px + env(safe-area-inset-bottom));
-  }
-}
-
-@media (max-width: 680px) {
-  #stage {
-    --boxh: clamp(148px, 24dvh, 184px);
-    --ph: min(300px, 48dvh);
-  }
-
-  body.roam #stage {
-    --boxh: clamp(104px, 18dvh, 132px);
-  }
-
-  #panel .modal-foot,
-  #stats-overlay .modal-foot,
-  #codex .modal-foot,
-  #help-screen .modal-foot,
-  #map-overlay .modal-foot,
-  #backlog-overlay .modal-foot {
-    justify-content: stretch;
-  }
-
-  #panel .modal-foot .tbtn,
-  #stats-overlay .modal-foot .tbtn,
-  #codex .modal-foot .tbtn,
-  #help-screen .modal-foot .tbtn,
-  #map-overlay .modal-foot .tbtn,
-  #backlog-overlay .modal-foot .tbtn {
-    width: 100%;
-    min-height: 44px;
-  }
-
-  .pick-confirm-bar {
-    flex-direction: column;
-    align-items: stretch;
-    gap: 8px;
-  }
-
-  .pick-confirm-actions {
-    width: 100%;
-    justify-content: stretch;
-  }
-
-  .pick-confirm-btn,
-  .pick-confirm-cancel {
-    flex: 1 1 0;
-    width: 100%;
-  }
-
-  #help-screen .help-grid {
-    grid-template-columns: 1fr;
-  }
-}
-
-@media (max-width: 640px) {
-  #panel .p-skill-grid,
-  .p-skill-grid,
-  #panel .p-prof-grid,
-  .p-prof-grid {
-    grid-template-columns: 1fr;
-  }
-
-  #panel .p-skill-actions .tbtn {
-    flex: 1 1 100%;
-  }
-}
-
-@media (max-width: 520px) {
-  /* Keep 390px HUD & loc-bar razor-clean without cramping */
-  #hud #hud-tier,
-  #loc-bar #loc-desc,
-  #loc-desc {
-    display: none;
-  }
-
-  #hud #hud-name {
-    font-size: 12px;
-  }
-
-  #hud #hud-age,
-  #hud #hud-gold {
-    font-size: 11.5px;
-  }
-
-  #map-overlay #map-grid {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-    gap: 8px;
-  }
-
-  .sc-attr-matrix {
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-  }
-
-  .sc-attr-tile,
-  .sc-attr-val {
-    font-size: 24px;
-    padding: 10px 10px 9px;
-  }
-
-  .sc-meta-grid {
-    grid-template-columns: 1fr;
-  }
-
-  .sc-meta-grid > div:nth-last-child(2),
-  .sc-meta-item:nth-last-child(2) {
-    border-bottom: 1px solid rgba(27, 35, 51, 0.10);
-  }
-
-  .sc-meta-grid > div:last-child,
-  .sc-meta-item:last-child {
-    border-bottom: none;
-  }
-
-  .pick-card {
-    flex: 1 1 100%;
-  }
-}
-
-@media (max-width: 480px) {
-  #hud .hud-bars .hb-val {
-    display: none;
-  }
-
-  #hud .hud-bar-line {
-    grid-template-columns: 28px 1fr;
-  }
-
-  #tb-speaker-img {
-    display: none !important;
-  }
-
-  #text-box.has-cameo {
-    padding-left: 14px;
-  }
-
-  #sys-popup .sp-code {
-    display: none;
-  }
-
-  #loc-bar {
-    left: 8px;
-    top: 6px;
-    max-width: calc(100% - 16px);
-    padding: 4px 10px;
-  }
-
-  /* Clean single-row 44px touch-target tabs on 390px with soft right fade */
-  #panel #panel-tabs {
-    gap: 6px;
-    padding: 0 20px 0 0;
-    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 22px), transparent 100%);
-    mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 22px), transparent 100%);
-  }
-
-  #panel #panel-tabs .ptab {
-    min-width: 44px;
-    padding: 10px 8px 9px;
-    justify-content: center;
-    font-size: 12.5px;
-    letter-spacing: 0.03em;
-  }
-
-  #action-bar {
-    padding: 7px 8px calc(7px + env(safe-area-inset-bottom));
-    gap: 6px;
-  }
-
-  #action-bar .ab-scroll {
-    gap: 0;
-    padding-right: 26px;
-    border-right: none;
-    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 32px), transparent 100%);
-    mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 32px), transparent 100%);
-  }
-
-  #action-bar .abtn {
-    padding: 8px 9px;
-    font-size: 12px;
-    gap: 4px;
-    letter-spacing: 0.02em;
-  }
-
-  #action-bar .ab-next-pinned,
-  #action-bar:has(.ab-scroll) .abtn[data-act="next"] {
-    padding: 8px 15px;
-    clip-path: polygon(6px 0, calc(100% - 6px) 0, 100% 50%, calc(100% - 6px) 100%, 6px 100%, 0 50%);
-  }
-
-  #action-bar .abtn svg {
-    width: 14px;
-    height: 14px;
-  }
-
-  #action-bar .abtn .ab-cost {
-    font-size: 11.5px;
-  }
-
-  #action-bar .abtn .ab-cost .ab-bolt {
-    width: 9px;
-    height: 9px;
-  }
-}
-
-@media (max-width: 370px) {
-  #hud #hud-age {
-    display: none;
-  }
-}
-
-/* Landscape mobile (844×390 etc.): maximize vertical stage & fit all modals */
-@media (max-height: 520px) {
-  #hud {
-    padding: 4px 10px 2px;
-    gap: 8px;
-  }
-
-  #hud .hud-left {
-    padding: 4px 10px 4px 6px;
-    gap: 7px;
-    max-height: 50px;
-  }
-
-  #hud #hud-face {
-    width: 34px;
-    height: 34px;
-    margin-bottom: 0;
-  }
-
-  #hud .hud-row2 {
-    display: none;
-  }
-
-  #hud .hud-bars {
-    display: grid;
-    grid-template-columns: repeat(3, minmax(0, 1fr));
-    gap: 6px;
-  }
-
-  #hud .hud-bar-line {
-    grid-template-columns: 28px 1fr;
-    gap: 4px;
-  }
-
-  #hud .hud-bars .hb-val {
-    display: none;
-  }
-
-  #hud .hud-right:not(.more-open):not(.is-open) {
-    padding: 3px 4px;
-  }
-
-  #hud .hud-right:not(.more-open):not(.is-open) .chip,
-  #hud .hud-right:not(.more-open):not(.is-open) .chip.chip-vn,
-  #hud .hud-right:not(.more-open):not(.is-open) #btn-ai-drawer.chip-ai,
-  #hud .hud-right:not(.more-open):not(.is-open) #btn-causal-quick.chip-causal {
-    width: 38px;
-    height: 38px;
-    min-width: 38px;
-    min-height: 38px;
-  }
-
-  #hud .hud-right.more-open,
-  #hud .hud-right.is-open {
-    max-width: 600px;
-    grid-template-columns: repeat(3, minmax(0, 1fr));
-    max-height: calc(100dvh - 20px);
-    padding: 18px 12px max(10px, env(safe-area-inset-bottom));
-    background-image: none;
-  }
-
-  #loc-bar {
-    top: 4px;
-    left: 10px;
-    padding: 3px 10px;
-  }
-
-  #loc-bar #loc-desc {
-    display: none;
-  }
-
-  #hotspots {
-    top: 40px;
-    left: 8px;
-    right: auto;
-    width: auto;
-    max-width: min(218px, 60vw);
-    bottom: auto;
-    max-height: calc(100% - var(--boxh, 96px) - 84px);
-    display: flex;
-    flex-wrap: wrap;
-    align-items: flex-start;
-    align-content: flex-start;
-    gap: 6px;
-    padding: 2px;
-    overflow-y: auto;
-  }
-
-  #hotspots .hotspot,
-  #hotspots .hotspot.vignette-spot {
-    position: static !important;
-    left: auto !important;
-    top: auto !important;
-    transform: none !important;
-    width: auto;
-    min-height: 36px;
-    max-width: min(214px, calc(60vw - 12px)) !important;
-    padding: 5px 10px !important;
-    font-size: 12px;
-    animation: none;
-  }
-
-  #stage {
-    --boxh: clamp(102px, 31dvh, 126px);
-    --ph: min(210px, 56dvh);
-  }
-
-  body.roam #stage {
-    --boxh: clamp(78px, 24dvh, 98px);
-  }
-
-  #portraits {
-    top: 28px;
-  }
-
-  .p-slot {
-    height: 100%;
-    justify-content: flex-end;
-  }
-
-  .p-slot img {
-    height: var(--ph);
-    max-height: 100%;
-    width: auto;
-    flex: 0 1 auto;
-  }
-
-  /* Dock read controls above #text-box in landscape too so they never collide with line 1 */
-  #app section#game-screen #text-box button.tb-backlog-btn,
-  #app section#game-screen #text-box .tb-backlog-btn,
-  #app section#game-screen #text-box #tb-backlog-btn {
-    top: auto;
-    bottom: calc(100% + 5px);
-    right: 12px;
-    height: auto;
-    min-height: 28px;
-    padding: 3px 9px;
-    border-radius: 2px;
-    background: rgba(250, 251, 253, 0.92);
-    border: 1px solid rgba(27, 35, 51, 0.14);
-    color: #1B2333;
-    font-size: 11.5px;
-  }
-
-  #app section#game-screen #text-box .vn-read-controls {
-    top: auto;
-    bottom: calc(100% + 5px);
-    right: 92px;
-    padding: 2px 4px;
-    border-radius: 2px;
-    background: rgba(250, 251, 253, 0.92);
-    border: 1px solid rgba(27, 35, 51, 0.14);
-  }
-
-  #text-box {
-    display: flex;
-    flex-direction: column;
-    padding: 16px 18px calc(10px + env(safe-area-inset-bottom));
-  }
-
-  #more,
-  #tb-next {
-    right: 12px;
-  }
-
-  #text,
-  body.roam #text {
-    flex: 1 1 auto;
-    min-height: 0;
-    height: auto;
-    font-size: 15px;
-    line-height: 1.55;
-  }
-
-  #tb-speaker-img {
-    width: 44px;
-    height: 44px;
-    transform: translateY(8px);
-  }
-
-  #action-bar {
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    overflow-y: hidden;
-    justify-content: flex-start;
-    align-items: center;
-    gap: 8px;
-    padding: 5px 10px calc(5px + env(safe-area-inset-bottom));
-    scrollbar-width: none;
-    -webkit-overflow-scrolling: touch;
-  }
-
-  #action-bar:has(.ab-scroll) {
-    overflow: hidden;
-    justify-content: space-between;
-  }
-
-  #action-bar::-webkit-scrollbar {
-    display: none;
-  }
-
-  #action-bar .ab-scroll {
-    flex: 1 1 auto;
-    min-width: 0;
-    display: flex;
-    flex-wrap: nowrap;
-    align-items: center;
-    justify-content: flex-start;
-    gap: 2px;
-    overflow-x: auto;
-    overflow-y: hidden;
-    scrollbar-width: none;
-    -webkit-overflow-scrolling: touch;
-    padding-right: 26px;
-    border-right: none;
-    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 32px), transparent 100%);
-    mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 32px), transparent 100%);
-  }
-
-  #action-bar .ab-scroll::-webkit-scrollbar {
-    display: none;
-  }
-
-  #action-bar .abtn {
-    flex: 0 0 auto;
-    min-height: 40px;
-    padding: 6px 10px;
-    font-size: 12.5px;
-    white-space: nowrap;
-  }
-
-  #action-bar .ab-scroll .abtn::before {
-    display: none;
-  }
-
-  #action-bar:not(:has(.ab-scroll)) .abtn[data-act="next"] {
-    position: sticky;
-    right: 0;
-    z-index: 3;
-    margin-left: auto;
-    box-shadow: 0 4px 12px rgba(18, 24, 34, 0.16);
-  }
-
-  #action-bar .ab-next-pinned,
-  #action-bar:has(.ab-scroll) .abtn[data-act="next"] {
-    position: static;
-    flex: 0 0 auto;
-    margin-left: 0;
-    min-height: 40px;
-    padding: 6px 16px;
-    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 4px 12px rgba(18, 24, 34, 0.16);
-  }
-
-  .end-card,
-  #panel .end-card,
-  #stats-overlay .end-card,
-  #codex .end-card,
-  #map-overlay .end-card,
-  #sys-popup .sp-card,
-  #sys-popup .modal-card {
-    max-height: 94dvh;
-  }
-
-  .modal-head,
-  #panel .modal-head,
-  #stats-overlay .modal-head,
-  #codex .modal-head,
-  #map-overlay .modal-head {
-    padding: 8px 14px;
-  }
-
-  .modal-foot,
-  #panel .modal-foot,
-  #stats-overlay .modal-foot,
-  #codex .modal-foot,
-  #map-overlay .modal-foot {
-    padding: 8px 14px;
-  }
-}
-
-@media (max-width: 720px),
-       (orientation: portrait) and (max-width: 1120px),
-       (max-aspect-ratio: 4/5) {
-  body {
-    --boxh: clamp(148px, 24dvh, 184px);
-  }
-
-  body.roam {
-    --boxh: clamp(104px, 18dvh, 132px);
-  }
-
-  #toast {
-    top: auto;
-    bottom: calc(var(--boxh, 132px) + var(--ab-h, 58px) + 18px + env(safe-area-inset-bottom));
-    padding: 7px 16px;
-    font-size: 12.5px;
-    max-width: calc(100vw - 24px);
-  }
-
-  body:not(.roam) #toast {
-    bottom: calc(var(--boxh, 184px) + 46px + env(safe-area-inset-bottom));
-  }
-}
-
-@media (max-height: 520px) and (orientation: landscape) {
-  body {
-    --boxh: clamp(102px, 31dvh, 126px);
-  }
-
-  body.roam {
-    --boxh: clamp(78px, 24dvh, 98px);
-  }
-
-  #toast {
-    top: auto;
-    bottom: calc(var(--boxh, 96px) + var(--ab-h, 50px) + 16px + env(safe-area-inset-bottom));
-    padding: 6px 14px;
-    font-size: 12px;
-  }
-
-  body:not(.roam) #toast {
-    bottom: calc(var(--boxh, 120px) + 42px + env(safe-area-inset-bottom));
-  }
-
-  #hud .hud-right:not(.more-open):not(.is-open) .chip,
-  #hud .hud-right:not(.more-open):not(.is-open) .chip.chip-vn,
-  #hud .hud-right:not(.more-open):not(.is-open) #btn-ai-drawer.chip-ai,
-  #hud .hud-right:not(.more-open):not(.is-open) #btn-causal-quick.chip-causal {
-    width: 38px;
-    height: 38px;
-    min-width: 38px;
-    min-height: 38px;
-  }
-
-  #hotspots,
-  #app #game-screen #stage #hotspots,
-  #app #stage:has(#sylvia-hub:not(.hidden)) #hotspots {
-    top: 38px;
-    left: 8px;
-    right: auto;
-    width: auto;
-    max-width: min(218px, 60vw);
-    max-height: calc(100% - var(--boxh, 96px) - 84px);
-    overflow-y: auto;
-  }
-
-  .hotspot,
-  #hotspots .hotspot,
-  #hotspots .hotspot.vignette-spot {
-    min-height: 36px;
-    max-width: min(214px, calc(60vw - 12px)) !important;
-  }
-}
-
 @media (prefers-reduced-motion: reduce) {
   .sc-astrolabe-ring,
   .sc-star-node.lit,
diff --git a/css/title-cobalt.css b/css/title-cobalt.css
index c405754..6e15a88 100644
--- a/css/title-cobalt.css
+++ b/css/title-cobalt.css
@@ -2139,639 +2139,6 @@ body #card.hidden {
   100% { opacity: 0; }
 }
 
-/* =========================================================================
-   10. 竖屏响应式与安卓 Chrome「桌面版网站」防挤压硬铁律
-       同时覆盖 390×844 手机竖屏 与 980×2120 安卓 Chrome 桌面版竖屏！
-   ========================================================================= */
-
-@media (max-width: 720px), (orientation: portrait) and (max-width: 1120px), (max-aspect-ratio: 4/5) {
-  #title-screen {
-    display: flex;
-    flex-direction: column;
-    align-items: center;
-    justify-content: flex-start;
-    overflow-y: auto;
-    overflow-x: hidden;
-    padding:
-      max(18px, env(safe-area-inset-top))
-      max(20px, env(safe-area-inset-right))
-      max(18px, env(safe-area-inset-bottom))
-      max(20px, env(safe-area-inset-left));
-  }
-
-  #title-screen #v3-title-stage {
-    display: flex;
-    flex-direction: column;
-    align-items: center;
-    justify-content: center;
-    width: 100%;
-    height: auto;
-    flex: 1 0 auto;
-  }
-
-  /* 顶部居中 1:1 晶簇雕塑舞台 */
-  #title-screen #v3-crystal-anchor,
-  #title-screen[data-title-mode="settings"] #v3-crystal-anchor,
-  #title-screen[data-title-mode="archive"] #v3-crystal-anchor,
-  #title-screen #v3-title-stage[data-title-mode="settings"] #v3-crystal-anchor,
-  #title-screen #v3-title-stage[data-title-mode="archive"] #v3-crystal-anchor {
-    position: relative;
-    left: auto;
-    top: auto;
-    transform: none;
-    width: clamp(192px, 48vw, 390px);
-    height: clamp(182px, 23vh, 360px);
-    display: flex;
-    align-items: center;
-    justify-content: center;
-    margin: 0 auto 4px;
-    flex-shrink: 0;
-  }
-
-  #title-screen[data-title-mode="settings"] #v3-crystal-anchor,
-  #title-screen #v3-title-stage[data-title-mode="settings"] #v3-crystal-anchor {
-    width: clamp(140px, 30vw, 220px);
-    height: clamp(140px, 18vh, 220px);
-    margin-bottom: 6px;
-  }
-
-  #title-screen[data-title-mode="archive"] #v3-crystal-anchor,
-  #title-screen #v3-title-stage[data-title-mode="archive"] #v3-crystal-anchor {
-    width: clamp(264px, 76vw, 440px);
-    height: clamp(244px, 32vh, 420px);
-    margin: 2px auto 8px;
-  }
-
-  /* 下方居中舒展书志排印（980×2120 桌面版竖屏字号饱满居中，零细条挤压） */
-  #title-screen .v3-right-folio,
-  #title-screen[data-title-mode="archive"] .v3-right-folio,
-  #title-screen[data-title-mode="settings"] .v3-right-folio {
-    position: relative;
-    left: auto;
-    top: auto;
-    transform: none;
-    width: min(580px, 90vw);
-    margin: 2px auto 8px;
-    text-align: center;
-  }
-
-  #title-screen .v3-title-lockup {
-    align-items: center;
-    margin-bottom: 10px;
-    padding-bottom: 9px;
-  }
-
-  #title-screen .v3-title-lockup .title-main {
-    font-size: clamp(30px, 5.4vw, 56px);
-  }
-
-  #title-screen .v3-title-lockup .title-sub {
-    font-size: clamp(13.5px, 2.2vw, 21px);
-    margin-top: 4px;
-  }
-
-  #title-screen .v3-title-lockup .v3-kicker {
-    font-size: clamp(12px, 1.65vw, 15px);
-    margin-top: 4px;
-  }
-
-  /* 整块菜单居中、内部 7 枚 ◆ — 严格共用一条垂直画廊纵轴 */
-  #title-screen .title-menu {
-    align-items: flex-start;
-    width: fit-content;
-    max-width: 100%;
-    margin: 0 auto;
-    gap: 0;
-  }
-
-  #title-screen .title-menu .tbtn.tbtn-editorial {
-    min-height: 42px;
-    padding: 5px 10px 5px 2px;
-    justify-content: flex-start;
-    width: auto;
-  }
-
-  #title-screen .title-menu .tbtn.tbtn-editorial .tbtn-en {
-    font-size: clamp(15px, 2.3vw, 22px);
-  }
-
-  #title-screen .title-menu .tbtn.tbtn-editorial .tbtn-text {
-    font-size: clamp(13px, 1.9vw, 18px);
-  }
-
-  #title-screen .v3-cta-zone {
-    width: min(360px, 90%);
-    margin: 8px auto 0;
-  }
-
-  #title-screen .v3-prism-cta-wrap {
-    padding: 9px 0;
-  }
-
-  #title-screen .v3-cta-zone .tbtn.v3-prism-cta,
-  #title-screen .v3-cta-zone .v3-prism-cta {
-    min-height: 52px;
-  }
-
-  #title-screen .v3-prism-cta .v3-prism-en {
-    font-size: clamp(15.5px, 2.4vw, 22px);
-  }
-
-  #title-screen .v3-prism-cta .v3-prism-cn {
-    font-size: clamp(12px, 1.75vw, 16px);
-  }
-
-  #title-screen #v3-archive-meta {
-    margin-top: 6px;
-    padding-top: 7px;
-    text-align: center;
-    font-size: clamp(12px, 1.65vw, 15px);
-    white-space: normal;
-  }
-
-  /* 竖屏下 archive & settings 左对齐可读，触控 >= 44px */
-  #title-screen .v3-right-folio::before {
-    inset: -16px -14px;
-  }
-
-  #title-screen .v3-view-archive,
-  #title-screen .v3-view-settings {
-    text-align: left;
-  }
-
-  #title-screen .v3-set-head {
-    flex-wrap: wrap;
-    gap: 8px 14px;
-  }
-
-  #title-screen .v3-arc-title {
-    margin: 14px 0 10px;
-    font-size: clamp(22px, 3.6vw, 32px);
-  }
-
-  #title-screen .v3-arc-meta-list {
-    margin-bottom: 16px;
-    font-size: clamp(13px, 1.9vw, 16px);
-  }
-
-  #title-screen .v3-bare-action,
-  #title-screen .v3-return-btn,
-  #title-screen .v3-step-btn,
-  #title-screen .v3-set-tab {
-    min-height: 44px;
-  }
-
-  #title-screen .v3-set-body {
-    max-height: none;
-  }
-
-  #title-screen .v3-slider-row {
-    grid-template-columns: 96px minmax(110px, 1fr) 50px;
-    min-height: 44px;
-    gap: 12px;
-  }
-
-  #title-screen .v3-switch-row {
-    grid-template-columns: 96px 1fr;
-    min-height: 44px;
-    gap: 12px;
-  }
-
-  #title-screen .v3-ost-row {
-    min-height: 44px;
-  }
-
-  /* 竖屏底缘流式页脚 */
-  #title-screen .v3-edge-footer {
-    position: static;
-    width: min(580px, 92vw);
-    margin: 4px auto 0;
-    padding-top: 6px;
-    flex-shrink: 0;
-    pointer-events: auto;
-  }
-
-  #title-screen .v3-key-hints {
-    display: none;
-  }
-
-  #title-screen .v3-edge-link {
-    min-height: 44px;
-    font-size: clamp(12.5px, 1.75vw, 15px);
-  }
-
-  #card .card-emblem-stage {
-    width: clamp(260px, 76vw, 420px);
-    height: clamp(260px, 76vw, 420px);
-  }
-
-  #card #card-t {
-    font-size: clamp(30px, 7.6vw, 48px);
-  }
-}
-
-/* =========================================================================
-   10a. 手机窄屏设置防折行与 >= 44px 触控靶面强化 (390×844 / <=720px)
-   ========================================================================= */
-
-@media (max-width: 720px) {
-  #title-screen .v3-set-tabs {
-    gap: 14px;
-    flex-wrap: nowrap;
-    overflow-x: auto;
-    max-width: 100%;
-    scrollbar-width: none;
-  }
-
-  #title-screen .v3-set-tabs::-webkit-scrollbar {
-    display: none;
-  }
-
-  #title-screen .v3-set-tab,
-  #title-screen .v3-set-tab .v3-tab-zh {
-    white-space: nowrap;
-    flex-shrink: 0;
-    font-size: 12px;
-  }
-
-  #title-screen .v3-set-tab {
-    letter-spacing: 0.08em;
-  }
-
-  #title-screen .v3-hairline-range {
-    height: 44px;
-  }
-
-  #title-screen .v3-sw-arrow {
-    min-width: 44px;
-    min-height: 44px;
-  }
-}
-
-/* =========================================================================
-   10b. 安卓 Chrome「桌面版网站」竖屏艺术海报比例精修 (980×2120)
-        严格限定 (orientation: portrait) and (min-width: 721px) and (max-width: 1120px)
-        不触动 390×844、1440×900、1280×720 与 844×390
-   ========================================================================= */
-
-@media (orientation: portrait) and (min-width: 721px) and (max-width: 1120px) {
-  #title-screen {
-    padding:
-      max(42px, env(safe-area-inset-top))
-      max(36px, env(safe-area-inset-right))
-      max(36px, env(safe-area-inset-bottom))
-      max(36px, env(safe-area-inset-left));
-  }
-
-  #title-screen #v3-crystal-anchor,
-  #title-screen #v3-title-stage #v3-crystal-anchor {
-    width: min(560px, 58vw);
-    height: min(520px, 28vh);
-    margin: 0 auto 18px;
-  }
-
-  #title-screen[data-title-mode="settings"] #v3-crystal-anchor,
-  #title-screen #v3-title-stage[data-title-mode="settings"] #v3-crystal-anchor {
-    width: min(360px, 38vw);
-    height: min(340px, 18vh);
-    margin: 0 auto 20px;
-  }
-
-  #title-screen[data-title-mode="archive"] #v3-crystal-anchor,
-  #title-screen #v3-title-stage[data-title-mode="archive"] #v3-crystal-anchor {
-    width: min(760px, 82vw);
-    height: min(640px, 34vh);
-    margin: 6px auto 22px;
-  }
-
-  #title-screen .v3-right-folio,
-  #title-screen[data-title-mode="archive"] .v3-right-folio,
-  #title-screen[data-title-mode="settings"] .v3-right-folio {
-    width: min(820px, 86vw);
-    margin: 4px auto 14px;
-  }
-
-  #title-screen .v3-title-lockup {
-    margin-bottom: 24px;
-    padding-bottom: 20px;
-  }
-
-  #title-screen .v3-title-lockup .title-main {
-    font-size: clamp(64px, 8.2vw, 84px);
-  }
-
-  #title-screen .v3-title-lockup .title-sub {
-    font-size: clamp(24px, 3.2vw, 32px);
-    margin-top: 12px;
-  }
-
-  #title-screen .v3-title-lockup .v3-kicker {
-    font-size: 20px;
-    margin-top: 10px;
-  }
-
-  #title-screen .title-menu {
-    gap: 4px;
-  }
-
-  #title-screen .title-menu .tbtn.tbtn-editorial {
-    min-height: clamp(78px, 8.6vw, 96px);
-    padding: 10px 14px;
-    gap: 18px;
-  }
-
-  #title-screen .title-menu .tbtn.tbtn-editorial::before {
-    width: 9px;
-    height: 9px;
-  }
-
-  #title-screen .title-menu .tbtn.tbtn-editorial::after {
-    width: 30px;
-    height: 1.5px;
-  }
-
-  #title-screen .title-menu .tbtn.tbtn-editorial.is-focus::after,
-  #title-screen .title-menu .tbtn.tbtn-editorial:hover::after,
-  #title-screen .title-menu .tbtn.tbtn-editorial:focus-visible::after {
-    width: 48px;
-  }
-
-  #title-screen .title-menu .tbtn.tbtn-editorial .tbtn-en {
-    font-size: clamp(28px, 3.4vw, 36px);
-  }
-
-  #title-screen .title-menu .tbtn.tbtn-editorial .tbtn-text {
-    font-size: clamp(24px, 2.8vw, 30px);
-  }
-
-  #title-screen .title-menu #codex-count {
-    font-size: 22px;
-  }
-
-  #title-screen .v3-cta-zone {
-    width: min(660px, 76vw);
-    margin-top: 24px;
-  }
-
-  #title-screen .v3-prism-cta-wrap {
-    padding: 18px 0;
-  }
-
-  #title-screen .v3-prism-wings {
-    height: 22px;
-  }
-
-  #title-screen .v3-cta-zone .tbtn.v3-prism-cta,
-  #title-screen .v3-cta-zone .v3-prism-cta {
-    min-height: clamp(98px, 11vw, 118px);
-    padding: 16px 56px;
-    gap: 6px;
-  }
-
-  #title-screen .v3-prism-cta .v3-prism-en {
-    font-size: clamp(28px, 3.4vw, 36px);
-  }
-
-  #title-screen .v3-prism-cta .v3-prism-cn {
-    font-size: clamp(21px, 2.5vw, 26px);
-  }
-
-  #title-screen #v3-archive-meta,
-  #title-screen .v3-archive-meta {
-    font-size: 21px;
-    margin-top: 14px;
-    padding-top: 14px;
-  }
-
-  /* 档案模式与设置模式按比例放大至舒适 44pt 物理触控靶面 */
-  #title-screen .v3-shard-num,
-  #title-screen .v3-shard-latest,
-  #title-screen .v3-core-auto-label {
-    font-size: 16px;
-  }
-
-  #title-screen .v3-arc-head {
-    padding-bottom: 18px;
-  }
-
-  #title-screen .v3-arc-heading,
-  #title-screen .v3-archive-kicker {
-    font-size: 26px;
-    gap: 14px;
-  }
-
-  #title-screen .v3-arc-heading-dot {
-    width: 9px;
-    height: 9px;
-  }
-
-  #title-screen .v3-arc-latest-tag {
-    font-size: 22px;
-  }
-
-  #title-screen .v3-arc-title {
-    margin: 24px 0 18px;
-    font-size: clamp(34px, 4.2vw, 44px);
-  }
-
-  #title-screen .v3-arc-meta-list,
-  #title-screen .v3-arc-empty-copy {
-    font-size: 24px;
-    gap: 12px;
-    margin-bottom: 26px;
-  }
-
-  #title-screen .v3-arc-meta-lbl {
-    flex: 0 0 120px;
-    font-size: 22px;
-  }
-
-  #title-screen .v3-bare-action {
-    min-height: 76px;
-    font-size: 28px;
-    gap: 16px;
-  }
-
-  #title-screen .v3-bare-action .v3-act-zh {
-    font-size: 24px;
-  }
-
-  #title-screen .v3-bare-action .v3-act-gem {
-    width: 10px;
-    height: 10px;
-  }
-
-  #title-screen .v3-arc-stepper {
-    padding: 16px 0;
-    gap: 22px;
-    margin-bottom: 22px;
-  }
-
-  #title-screen .v3-step-btn {
-    min-height: 76px;
-    font-size: 24px;
-  }
-
-  #title-screen .v3-step-pos,
-  #title-screen .v3-step-counter {
-    display: inline-flex;
-    align-items: center;
-    font-size: 24px;
-  }
-
-  #title-screen .v3-return-btn {
-    min-height: 76px;
-    font-size: 26px;
-    gap: 14px;
-  }
-
-  #title-screen .v3-return-btn .v3-ret-zh {
-    font-size: 24px;
-  }
-
-  #title-screen .v3-set-head {
-    padding-bottom: 18px;
-    gap: 14px 24px;
-  }
-
-  #title-screen .v3-set-heading {
-    font-size: clamp(32px, 3.8vw, 40px);
-    gap: 14px;
-  }
-
-  #title-screen .v3-set-heading-dot {
-    width: 9px;
-    height: 9px;
-  }
-
-  #title-screen .v3-set-heading-zh {
-    font-size: 24px;
-  }
-
-  #title-screen .v3-set-tabs {
-    gap: 28px;
-  }
-
-  #title-screen .v3-set-tab {
-    min-height: 76px;
-    font-size: 24px;
-    gap: 12px;
-  }
-
-  #title-screen .v3-set-tab .v3-tab-zh {
-    font-size: 22px;
-  }
-
-  #title-screen .v3-set-sec-lbl {
-    font-size: 22px;
-    margin-bottom: 18px;
-  }
-
-  #title-screen .v3-slider-row {
-    grid-template-columns: 176px minmax(180px, 1fr) 92px;
-    min-height: 76px;
-    gap: 22px;
-  }
-
-  #title-screen .v3-switch-row {
-    grid-template-columns: 176px 1fr;
-    min-height: 76px;
-    gap: 22px;
-  }
-
-  #title-screen .v3-slider-lbl,
-  #title-screen .v3-sw-val {
-    font-size: 25px;
-  }
-
-  #title-screen .v3-slider-val {
-    font-size: 24px;
-  }
-
-  #title-screen .v3-hairline-range {
-    height: 76px;
-  }
-
-  #title-screen .v3-hairline-range::-webkit-slider-runnable-track {
-    height: 2px;
-  }
-
-  #title-screen .v3-hairline-range::-webkit-slider-thumb {
-    width: 16px;
-    height: 16px;
-    margin-top: -7px;
-  }
-
-  #title-screen .v3-hairline-range::-moz-range-track,
-  #title-screen .v3-hairline-range::-moz-range-progress {
-    height: 2px;
-  }
-
-  #title-screen .v3-hairline-range::-moz-range-thumb {
-    width: 16px;
-    height: 16px;
-  }
-
-  #title-screen .v3-bare-switcher {
-    width: min(360px, 100%);
-  }
-
-  #title-screen .v3-sw-arrow {
-    min-width: 76px;
-    min-height: 76px;
-    font-size: 30px;
-  }
-
-  #title-screen .v3-ost-list {
-    max-height: 460px;
-  }
-
-  #title-screen .v3-ost-row {
-    min-height: 76px;
-    padding: 14px 8px;
-  }
-
-  #title-screen .v3-ost-title {
-    font-size: 25px;
-  }
-
-  #title-screen .v3-ost-mood,
-  #title-screen .v3-ost-state {
-    font-size: 22px;
-  }
-
-  #title-screen .v3-edge-footer {
-    width: min(820px, 88vw);
-    min-height: 76px;
-    margin-top: 16px;
-    padding-top: 14px;
-  }
-
-  #title-screen .v3-edge-link {
-    min-height: 76px;
-    font-size: 22px;
-  }
-
-  #title-screen .v3-bgm-toggle .v3-bgm-label {
-    font-size: 22px;
-    line-height: 1.2;
-  }
-
-  #title-screen .v3-bgm-eq {
-    height: 20px;
-    width: 20px;
-    gap: 3px;
-  }
-
-  #title-screen .v3-bgm-eq i {
-    width: 3px;
-  }
-
-  #title-screen .v3-bgm-eq i:nth-child(1) { height: 10px; }
-  #title-screen .v3-bgm-eq i:nth-child(2) { height: 18px; }
-  #title-screen .v3-bgm-eq i:nth-child(3) { height: 13px; }
-}
-
 /* =========================================================================
    10.5 紧凑桌面窗口适配 (960×600 等 max-height: 680px / max-width: 1024px)
         确保 #v3-archive-meta 与 .v3-edge-footer 净空 >= 10px，且设置区底部桌面按钮完整可见不腰斩
@@ -2927,141 +2294,6 @@ body #card.hidden {
   }
 }
 
-/* =========================================================================
-   11. 横屏手机紧凑布局 (844×390 / 667×375，单屏容纳零裁切，>= 40px 触控)
-   ========================================================================= */
-
-@media (max-height: 520px) and (orientation: landscape) {
-  #title-screen {
-    display: block;
-    overflow: hidden;
-  }
-
-  #title-screen #v3-title-stage {
-    display: block;
-    height: 100%;
-  }
-
-  #title-screen #v3-crystal-anchor {
-    left: 23%;
-    top: 47%;
-    width: min(250px, 32vw);
-    height: min(250px, 66vh);
-  }
-
-  #title-screen[data-title-mode="settings"] #v3-crystal-anchor,
-  #title-screen #v3-title-stage[data-title-mode="settings"] #v3-crystal-anchor {
-    left: 17%;
-    width: min(200px, 26vw);
-    height: min(200px, 56vh);
-    transform: translate3d(-50%, -50%, 0) scale(0.9);
-  }
-
-  #title-screen[data-title-mode="archive"] #v3-crystal-anchor,
-  #title-screen #v3-title-stage[data-title-mode="archive"] #v3-crystal-anchor {
-    left: 25%;
-    top: 48%;
-    width: min(275px, 38vw);
-    height: min(255px, 68vh);
-  }
-
-  #title-screen .v3-right-folio {
-    left: 44%;
-    top: 46%;
-    width: min(440px, 52vw);
-  }
-
-  #title-screen[data-title-mode="archive"] .v3-right-folio {
-    left: 50%;
-    width: min(390px, 47vw);
-  }
-
-  #title-screen[data-title-mode="settings"] .v3-right-folio {
-    left: 34%;
-    top: 46%;
-    width: min(510px, 62vw);
-  }
-
-  #title-screen .v3-title-lockup {
-    margin-bottom: 6px;
-    padding-bottom: 6px;
-  }
-
-  #title-screen .v3-title-lockup .title-main { font-size: 26px; }
-  #title-screen .v3-title-lockup .title-sub { font-size: 12.5px; margin-top: 3px; }
-  #title-screen .v3-title-lockup .v3-kicker { display: none; }
-
-  #title-screen .title-menu {
-    display: grid;
-    grid-template-columns: repeat(2, minmax(0, 1fr));
-    gap: 0 12px;
-    align-items: center;
-  }
-
-  #title-screen .title-menu .tbtn.tbtn-editorial {
-    min-height: 40px;
-    padding: 4px 4px 4px 0;
-    gap: 7px;
-  }
-
-  #title-screen .title-menu .tbtn.tbtn-editorial::after { width: 10px; }
-  #title-screen .title-menu .tbtn.tbtn-editorial.is-focus::after,
-  #title-screen .title-menu .tbtn.tbtn-editorial:hover::after,
-  #title-screen .title-menu .tbtn.tbtn-editorial:focus-visible::after { width: 18px; }
-  #title-screen .title-menu .tbtn.tbtn-editorial .tbtn-en { font-size: 13px; letter-spacing: 0.1em; }
-  #title-screen .title-menu .tbtn.tbtn-editorial .tbtn-text { font-size: 12px; }
-
-  #title-screen .v3-cta-zone {
-    width: min(320px, 100%);
-    margin: 6px 0 0;
-  }
-
-  #title-screen .v3-prism-cta-wrap { padding: 7px 0; }
-
-  #title-screen .v3-cta-zone .tbtn.v3-prism-cta,
-  #title-screen .v3-cta-zone .v3-prism-cta {
-    min-height: 44px;
-    padding: 6px 24px;
-  }
-
-  #title-screen .v3-prism-cta .v3-prism-en { font-size: 14px; letter-spacing: 0.2em; }
-
-  #title-screen #v3-archive-meta {
-    margin-top: 5px;
-    padding-top: 5px;
-    font-size: 12px;
-  }
-
-  #title-screen .v3-arc-title { margin: 10px 0 6px; font-size: 20px; }
-  #title-screen .v3-arc-meta-list { margin-bottom: 8px; gap: 2px; font-size: 12px; }
-  #title-screen .v3-arc-actions { flex-direction: row; flex-wrap: wrap; gap: 6px 18px; margin-bottom: 8px; }
-  #title-screen .v3-arc-stepper { padding: 4px 0; margin-bottom: 8px; }
-
-  #title-screen .v3-set-head { padding-bottom: 8px; }
-  #title-screen .v3-set-heading { font-size: 22px; }
-  #title-screen .v3-set-body { padding: 8px 0 6px; max-height: 205px; }
-  #title-screen .v3-set-section { margin-bottom: 10px; }
-  #title-screen .v3-slider-row,
-  #title-screen .v3-switch-row { min-height: 40px; padding: 2px 0; }
-  #title-screen .v3-ost-list { max-height: 140px; }
-
-  #title-screen .v3-edge-footer {
-    bottom: 6px;
-    left: max(16px, env(safe-area-inset-left));
-    right: max(16px, env(safe-area-inset-right));
-  }
-
-  #title-screen .v3-key-hints { display: none; }
-  #title-screen .v3-edge-link {
-    min-height: 40px;
-  }
-
-  #card .card-crest { margin-bottom: 10px; }
-  #card #card-vol { margin-bottom: 8px; }
-  #card #card-t { font-size: clamp(28px, 4.6vw, 40px); margin-bottom: 8px; }
-  #card .card-tip { margin-top: 18px; }
-}
-
 /* =========================================================================
    12. 减弱动态无障碍守卫 (prefers-reduced-motion: reduce)
    ========================================================================= */
diff --git a/desktop/scripts/prepare-dist.mjs b/desktop/scripts/prepare-dist.mjs
index 5c1c8b2..a1bbc48 100644
--- a/desktop/scripts/prepare-dist.mjs
+++ b/desktop/scripts/prepare-dist.mjs
@@ -43,7 +43,8 @@ const SKIP_BASENAMES = new Set([
   '__pycache__',
   'node_modules',
   '.git',
-  'liquidGL.js',
+  // 仓库原件保留供 file:// 双击运行，Tauri 桌面版通过自定义协议按需加载 ES Module，打包时剔除以瘦身 ~1.3 MB
+  'combat-stage-3d.file.min.js',
 ]);
 
 const SKIP_EXTS = new Set([
diff --git a/desktop/src-tauri/tauri.conf.json b/desktop/src-tauri/tauri.conf.json
index 6c1b335..e2377e7 100644
--- a/desktop/src-tauri/tauri.conf.json
+++ b/desktop/src-tauri/tauri.conf.json
@@ -28,7 +28,7 @@
       }
     ],
     "security": {
-      "csp": null
+      "csp": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' https: http://localhost:* http://127.0.0.1:* ipc: http://ipc.localhost; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
     }
   },
   "bundle": {
diff --git a/game.js b/game.js
index d3239f4..8bcf893 100644
--- a/game.js
+++ b/game.js
@@ -31,37 +31,89 @@ function seasonName(s){ return SEASONS[s] || ''; }
 
 
 // ========== AUDIO ==========
+function getStorageAdapter(){
+  return (typeof window !== 'undefined' && window.StorageAdapter && typeof window.StorageAdapter === 'object')
+    ? window.StorageAdapter
+    : null;
+}
+const _initAudioSettings = (()=>{
+  const sa = getStorageAdapter();
+  if(!sa) return null;
+  try {
+    if(typeof sa.migrateLegacyAudioSettingsOnce === 'function'){
+      sa.migrateLegacyAudioSettingsOnce();
+    }
+    if(typeof sa.getSettings === 'function'){
+      return sa.getSettings();
+    }
+  } catch(e){}
+  return null;
+})();
 let ACTX = null;
-let muted = (()=>{ try { return localStorage.getItem(MUTE_KEY) === '1'; } catch(e){ return false; } })();
-let bgmMuted = (()=>{ try { return localStorage.getItem(BGM_MUTE_KEY) === '1'; } catch(e){ return false; } })();
+let muted = (()=>{
+  if(_initAudioSettings && typeof _initAudioSettings.muted === 'boolean') return _initAudioSettings.muted;
+  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch(e){ return false; }
+})();
+let bgmMuted = (()=>{
+  if(_initAudioSettings && typeof _initAudioSettings.bgmMuted === 'boolean') return _initAudioSettings.bgmMuted;
+  try { return localStorage.getItem(BGM_MUTE_KEY) === '1'; } catch(e){ return false; }
+})();
 if(muted || bgmMuted){ muted = true; bgmMuted = true; }
-let sfxVolume = (()=>{ try { const v = parseFloat(localStorage.getItem(SFX_VOL_KEY)); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.65; } catch(e){ return 0.65; } })();
+let sfxVolume = (()=>{
+  if(_initAudioSettings && Number.isFinite(Number(_initAudioSettings.sfx))){
+    return Math.max(0, Math.min(1, Number(_initAudioSettings.sfx)));
+  }
+  try { const v = parseFloat(localStorage.getItem(SFX_VOL_KEY)); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.65; } catch(e){ return 0.65; }
+})();
 let _inSfxSync = false;
 let _inBgmSync = false;
+let _inStorageSettingsSync = false;
+
+function patchStorageSettingsSafe(partial){
+  const sa = getStorageAdapter();
+  if(!sa || typeof sa.patchSettings !== 'function') return false;
+  const prevSync = _inStorageSettingsSync;
+  _inStorageSettingsSync = true;
+  try {
+    sa.patchSettings(partial);
+    return true;
+  } catch(e){
+    return false;
+  } finally {
+    _inStorageSettingsSync = prevSync;
+  }
+}
 
 function sfxSetVolume(v, opts){
   opts = opts || {};
   const n = Number(v);
   if(!Number.isFinite(n)) return sfxVolume;
   sfxVolume = Math.max(0, Math.min(1, n));
-  try { localStorage.setItem(SFX_VOL_KEY, String(sfxVolume)); } catch(e){}
-  if(opts.syncSettings !== false){
-    try {
-      const cur = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
-      if(cur && typeof cur === 'object'){
-        cur.sfx = sfxVolume;
-        localStorage.setItem(SETTINGS_KEY, JSON.stringify(cur));
-      }
-    } catch(e){}
-  }
-  if(opts.syncVnPrefs !== false){
-    try {
-      const raw = JSON.parse(localStorage.getItem(VN_PREFS_KEY) || '{}');
-      if(raw && typeof raw === 'object'){
-        raw.sfxVol = sfxVolume;
-        localStorage.setItem(VN_PREFS_KEY, JSON.stringify(raw));
-      }
-    } catch(e){}
+  const sa = getStorageAdapter();
+  if(sa && typeof sa.patchSettings === 'function'){
+    if(opts.syncSettings !== false && !opts.fromSettingsEvent){
+      patchStorageSettingsSafe({ sfx: sfxVolume });
+    }
+  } else {
+    try { localStorage.setItem(SFX_VOL_KEY, String(sfxVolume)); } catch(e){}
+    if(opts.syncSettings !== false){
+      try {
+        const cur = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
+        if(cur && typeof cur === 'object'){
+          cur.sfx = sfxVolume;
+          localStorage.setItem(SETTINGS_KEY, JSON.stringify(cur));
+        }
+      } catch(e){}
+    }
+    if(opts.syncVnPrefs !== false){
+      try {
+        const raw = JSON.parse(localStorage.getItem(VN_PREFS_KEY) || '{}');
+        if(raw && typeof raw === 'object'){
+          raw.sfxVol = sfxVolume;
+          localStorage.setItem(VN_PREFS_KEY, JSON.stringify(raw));
+        }
+      } catch(e){}
+    }
   }
   try {
     const pct = Math.round(sfxVolume * 100);
@@ -232,7 +284,12 @@ const BGM_TRACK_GAIN = {
   boss_finale: 0.95,
   victory1: 1.0,
 };
-let bgmEl = null;         // 当前 Audio 元素
+let bgmDeckA = null;      // Deck A：固定保留 #bgm-audio
+let bgmDeckB = null;      // Deck B：按需动态创建隐藏 <audio id="bgm-audio-deck-b" preload="auto" loop>
+let bgmEl = null;         // 当前活跃 Audio Deck（A 或 B）
+let bgmOutEl = null;      // 当前交叉淡出中的旧 Deck
+let _bgmCrossfadeRaf = 0; // 当前等功率交叉淡化 rAF 句柄
+let _bgmCrossfadeSeq = 0; // 交叉淡化操作序号
 let bgmKey = null;        // 当前播放的曲目 key
 let bgmUnlocked = false;  // 用户手势后已解锁
 let bgmCurType = null;    // 当前播放的情境类型
@@ -244,7 +301,12 @@ let bgmPlaybackStarted = false; // 媒体确认已经起播
 let bgmUserPausedTitle = false; // 用户在标题曲库试听中主动暂停标题音乐
 let _bgmSeq = 0;          // 单调递增操作序号，彻底杜绝旧淡出回调反向打断/压零新曲
 let bgmOverlayStack = []; // 瞬态全屏氛围界面栈（arena / deduction / ending）
-let bgmVolume = (()=>{ try { const v=parseFloat(localStorage.getItem(MUSIC_VOL_KEY)); return Number.isFinite(v)?Math.max(0,Math.min(1,v)):0.5; } catch(e){ return 0.5; } })();
+let bgmVolume = (()=>{
+  if(_initAudioSettings && Number.isFinite(Number(_initAudioSettings.bgm))){
+    return Math.max(0, Math.min(1, Number(_initAudioSettings.bgm)));
+  }
+  try { const v=parseFloat(localStorage.getItem(MUSIC_VOL_KEY)); return Number.isFinite(v)?Math.max(0,Math.min(1,v)):0.5; } catch(e){ return 0.5; }
+})();
 let bgmDuckGain = 1.0;
 
 function bgmEffectiveVolume(key){
@@ -258,6 +320,7 @@ function bgmSetDuck(ratio, ms){
   bgmDuckGain = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1.0;
   const el = bgmEl;
   if(!el || !bgmKey) return bgmDuckGain;
+  if(_bgmCrossfadeRaf) return bgmDuckGain;
   const target = bgmEffectiveVolume();
   const dur = ms != null ? Math.max(0, Number(ms) || 0) : 180;
   bgmFadeTo(el, target, dur);
@@ -310,6 +373,20 @@ const BGM_GROUPS = {
   upset:['upset'],
 };
 
+function bgmCanUseRaf(){
+  return !isJsdomEnv() && typeof requestAnimationFrame === 'function';
+}
+function bgmCanDualDeck(){
+  return !isJsdomEnv()
+    && typeof document !== 'undefined'
+    && typeof document.createElement === 'function'
+    && typeof requestAnimationFrame === 'function';
+}
+function bgmNow(){
+  return (typeof performance !== 'undefined' && typeof performance.now === 'function')
+    ? performance.now()
+    : Date.now();
+}
 function bgmFileExists(key){
   if(!window || !window.fetch) return true; // 无法探测时乐观返回，Audio error 兜底
   return true; // 由 Audio onerror 兜底，避免每次 fetch
@@ -320,8 +397,25 @@ function bgmCancelFade(el){
     try { clearInterval(el._fadeIv); } catch(e){}
     el._fadeIv = null;
   }
+  if(el._fadeRaf){
+    try { if(typeof cancelAnimationFrame === 'function') cancelAnimationFrame(el._fadeRaf); } catch(e){}
+    el._fadeRaf = null;
+  }
 }
-function bgmFadeTo(el, target, ms, done){
+function bgmCancelCrossfade(stopOutgoing){
+  _bgmCrossfadeSeq++;
+  if(_bgmCrossfadeRaf){
+    try { if(typeof cancelAnimationFrame === 'function') cancelAnimationFrame(_bgmCrossfadeRaf); } catch(e){}
+    _bgmCrossfadeRaf = 0;
+  }
+  if(stopOutgoing && bgmOutEl){
+    const out = bgmOutEl;
+    bgmOutEl = null;
+    bgmCancelFade(out);
+    try { out.volume = 0; out.pause(); } catch(e){}
+  }
+}
+function bgmFadeTo(el, target, ms, done, curve){
   if(!el || typeof el.volume !== 'number'){ if(done) done(); return; }
   bgmCancelFade(el);
   const dst = Math.max(0, Math.min(1, Number(target) || 0));
@@ -332,18 +426,100 @@ function bgmFadeTo(el, target, ms, done){
     return;
   }
   const startVol = Number.isFinite(el.volume) ? el.volume : 0;
+  const evalVol = (p)=>{
+    if(p >= 1) return dst;
+    if(curve === 'cos-out'){
+      return Math.max(0, Math.min(1, dst + (startVol - dst) * Math.cos(p * Math.PI * 0.5)));
+    }
+    if(curve === 'sin-in'){
+      return Math.max(0, Math.min(1, startVol + (dst - startVol) * Math.sin(p * Math.PI * 0.5)));
+    }
+    return Math.max(0, Math.min(1, startVol + (dst - startVol) * p));
+  };
+  if(bgmCanUseRaf()){
+    const t0 = bgmNow();
+    const step = ()=>{
+      const p = Math.min(1, Math.max(0, (bgmNow() - t0) / dur));
+      try { el.volume = evalVol(p); } catch(e){}
+      if(p >= 1){
+        el._fadeRaf = null;
+        if(done) done();
+        return;
+      }
+      el._fadeRaf = requestAnimationFrame(step);
+    };
+    el._fadeRaf = requestAnimationFrame(step);
+    return;
+  }
   const t0 = Date.now();
   const stepMs = dur <= 120 ? 20 : 40;
   el._fadeIv = setInterval(()=>{
     const p = Math.min(1, Math.max(0, (Date.now() - t0) / dur));
-    const nextVol = p >= 1 ? dst : Math.max(0, Math.min(1, startVol + (dst - startVol) * p));
-    try { el.volume = nextVol; } catch(e){}
+    try { el.volume = evalVol(p); } catch(e){}
     if(p >= 1){
       bgmCancelFade(el);
       if(done) done();
     }
   }, stepMs);
 }
+function bgmRunCrossfade(outEl, outKey, inEl, inKey, fadeOutMs, fadeInMs, seq){
+  bgmCancelCrossfade(false);
+  const xfSeq = ++_bgmCrossfadeSeq;
+  const t0 = bgmNow();
+  const outDur = Math.max(0, Number(fadeOutMs) || 0);
+  const inDur = Math.max(0, Number(fadeInMs) || 0);
+  const outMaxBase = bgmEffectiveVolume(outKey);
+  const outStartVol = (outEl && Number.isFinite(outEl.volume))
+    ? Math.min(outEl.volume, outMaxBase)
+    : outMaxBase;
+  const outRatio = outMaxBase > 0.0001 ? Math.min(1, outStartVol / outMaxBase) : 0;
+  bgmOutEl = outEl || null;
+  let outFinished = !outEl || outDur <= 0;
+  if(outEl && outDur <= 0){
+    bgmOutEl = null;
+    bgmCancelFade(outEl);
+    try { outEl.volume = 0; outEl.pause(); } catch(e){}
+  }
+  let inFinished = !inEl || inDur <= 0;
+  if(inEl && inDur <= 0){
+    bgmCancelFade(inEl);
+    try { inEl.volume = bgmEffectiveVolume(inKey); } catch(e){}
+  }
+  if(outFinished && inFinished) return;
+  const step = ()=>{
+    if(_bgmSeq !== seq || _bgmCrossfadeSeq !== xfSeq){
+      _bgmCrossfadeRaf = 0;
+      return;
+    }
+    const elapsed = Math.max(0, bgmNow() - t0);
+    if(!outFinished && outEl){
+      const tOut = Math.min(1, elapsed / outDur);
+      const curOutMax = bgmEffectiveVolume(outKey) * outRatio;
+      const nextOutVol = tOut >= 1 ? 0 : Math.max(0, Math.min(1, curOutMax * Math.cos(tOut * Math.PI * 0.5)));
+      try { outEl.volume = nextOutVol; } catch(e){}
+      if(tOut >= 1){
+        outFinished = true;
+        try { outEl.volume = 0; outEl.pause(); } catch(e){}
+        if(bgmOutEl === outEl) bgmOutEl = null;
+      }
+    }
+    if(!inFinished && inEl){
+      const tIn = Math.min(1, elapsed / inDur);
+      const targetIn = bgmEffectiveVolume(inKey);
+      const nextInVol = tIn >= 1 ? targetIn : Math.max(0, Math.min(1, targetIn * Math.sin(tIn * Math.PI * 0.5)));
+      try { inEl.volume = nextInVol; } catch(e){}
+      if(tIn >= 1){
+        inFinished = true;
+      }
+    }
+    if(outFinished && inFinished){
+      _bgmCrossfadeRaf = 0;
+      return;
+    }
+    _bgmCrossfadeRaf = requestAnimationFrame(step);
+  };
+  _bgmCrossfadeRaf = requestAnimationFrame(step);
+}
 function bgmResolveTypeForKey(key){
   if(!key) return null;
   for(const type of Object.keys(BGM_GROUPS)){
@@ -352,6 +528,16 @@ function bgmResolveTypeForKey(key){
   }
   return null;
 }
+function bgmStopOtherDecks(keepEl){
+  const decks = [bgmDeckA, bgmDeckB, bgmOutEl];
+  for(const d of decks){
+    if(d && d !== keepEl){
+      bgmCancelFade(d);
+      try { d.volume = 0; d.pause(); } catch(e){}
+    }
+  }
+  if(bgmOutEl && bgmOutEl !== keepEl) bgmOutEl = null;
+}
 function bgmStop(fade=true, opts){
   opts = opts || {};
   const preserveContext = !!opts.preserveContext;
@@ -359,6 +545,7 @@ function bgmStop(fade=true, opts){
     ? Math.max(0, opts.fadeOutMs)
     : 500;
   const seq = ++_bgmSeq;
+  bgmCancelCrossfade(true);
   const el = bgmEl || (typeof document !== 'undefined' ? document.getElementById('bgm-audio') : null);
   const prevKey = bgmKey;
   bgmEl = null; bgmKey = null; bgmCurType = null;
@@ -366,6 +553,7 @@ function bgmStop(fade=true, opts){
   if(!preserveContext){
     sceneBgmType = null; bgmLoc = null; bgmOverlayStack = [];
   }
+  bgmStopOtherDecks(el);
   if(!el){ notifyBgmStateChange(); return; }
   const kill = ()=>{
     if(_bgmSeq !== seq && bgmKey) return;
@@ -376,41 +564,90 @@ function bgmStop(fade=true, opts){
   if(fade && fadeOutMs > 0 && !el.paused && el.volume > 0.005){
     bgmCancelFade(el);
     try{ el.volume = Math.min(el.volume, bgmEffectiveVolume(prevKey)); }catch(e){}
-    bgmFadeTo(el, 0, fadeOutMs, kill);
+    bgmFadeTo(el, 0, fadeOutMs, kill, 'cos-out');
   } else {
     kill();
   }
 }
-// 创建/获取持久的 DOM <audio> 元素（标准、可靠，优于 new Audio()）
-function bgmAudio(){
-  if(bgmEl) return bgmEl;
-  let el;
-  try { el = document.getElementById('bgm-audio') || document.createElement('audio'); }
+function bgmBindDeckEvents(el){
+  if(!el || el._bgmEventsBound) return;
+  el._bgmEventsBound = true;
+  const stopped = ()=>{
+    if(el !== bgmEl) return;
+    bgmPlaybackStarted = false;
+    notifyBgmStateChange();
+  };
+  el.onerror = stopped;
+  if(typeof el.addEventListener === 'function'){
+    el.addEventListener('playing', ()=>{
+      if(el !== bgmEl) return;
+      bgmPlaybackStarted = !el.paused && el.readyState >= 3;
+      if(bgmPlaybackStarted) bgmPendingPlay = false;
+      notifyBgmStateChange();
+    });
+    for(const event of ['waiting', 'pause', 'ended', 'emptied']){
+      el.addEventListener(event, stopped);
+    }
+  }
+}
+// Deck A：固定保留 #bgm-audio
+function bgmGetDeckA(){
+  if(bgmDeckA) return bgmDeckA;
+  let el = null;
+  try { el = (typeof document !== 'undefined' && document.getElementById('bgm-audio')) || (typeof document !== 'undefined' && document.createElement('audio')); }
   catch(e){ try{ el = new Audio(); }catch(e2){ return null; } }
+  if(!el) return null;
   if(!el.loop) el.loop = true;
   if(!el.preload) el.preload = 'auto';
-  el.volume = bgmEffectiveVolume();
-  if(!el._bgmEventsBound){
-    el._bgmEventsBound = true;
-    const stopped = ()=>{
-      bgmPlaybackStarted = false;
-      notifyBgmStateChange();
-    };
-    el.onerror = stopped;
-    if(typeof el.addEventListener === 'function'){
-      el.addEventListener('playing', ()=>{
-        bgmPlaybackStarted = !el.paused && el.readyState >= 3;
-        if(bgmPlaybackStarted) bgmPendingPlay = false;
-        notifyBgmStateChange();
-      });
-      for(const event of ['waiting', 'pause', 'ended', 'emptied']){
-        el.addEventListener(event, stopped);
-      }
+  el._bgmDeckId = 'A';
+  bgmBindDeckEvents(el);
+  bgmDeckA = el;
+  return el;
+}
+// Deck B：按需动态创建隐藏 <audio id="bgm-audio-deck-b" preload="auto" loop>
+function bgmGetDeckB(){
+  if(bgmDeckB) return bgmDeckB;
+  if(typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
+  let el = document.getElementById('bgm-audio-deck-b');
+  if(!el){
+    el = document.createElement('audio');
+    el.id = 'bgm-audio-deck-b';
+    el.preload = 'auto';
+    el.loop = true;
+    el.setAttribute('aria-hidden', 'true');
+    el.style.display = 'none';
+    const deckA = bgmDeckA || document.getElementById('bgm-audio');
+    if(deckA && deckA.parentNode){
+      deckA.parentNode.insertBefore(el, deckA.nextSibling);
+    } else if(document.body){
+      document.body.appendChild(el);
     }
   }
+  if(!el.loop) el.loop = true;
+  if(!el.preload) el.preload = 'auto';
+  el._bgmDeckId = 'B';
+  bgmBindDeckEvents(el);
+  bgmDeckB = el;
+  return el;
+}
+// 创建/获取持久的 DOM <audio> 元素（标准、可靠，优于 new Audio()）
+function bgmAudio(){
+  if(bgmEl) return bgmEl;
+  const el = bgmGetDeckA();
+  if(!el) return null;
+  el.volume = bgmEffectiveVolume();
   bgmEl = el;
   return el;
 }
+function bgmPickAlternateDeck(prev){
+  if(!bgmCanDualDeck()) return bgmGetDeckA();
+  const deckA = bgmGetDeckA();
+  if(prev && prev === deckA){
+    const deckB = bgmGetDeckB();
+    if(deckB) return deckB;
+  }
+  return deckA;
+}
 function encodeAudioPath(file){
   return String(file || '').split('/').map(seg => encodeURIComponent(seg)).join('/');
 }
@@ -435,16 +672,18 @@ function bgmGetState(){
     playing: bgmIsActuallyPlaying(),
     paused: el ? !!el.paused : true,
     src: el ? (el.getAttribute('src') || el.src || '') : '',
+    deck: el && el._bgmDeckId ? el._bgmDeckId : 'A',
     overlays: bgmOverlayStack.map(o => o.tag)
   };
 }
 function bgmRequestPlay(el){
   const seq = _bgmSeq;
   const onRejected = ()=>{
-    if(seq !== _bgmSeq) return;
+    if(seq !== _bgmSeq || el !== bgmEl) return;
     bgmPendingPlay = true;
     bgmPlaybackStarted = false;
     bgmCancelFade(el);
+    bgmCancelCrossfade(true);
     el.volume = bgmEffectiveVolume();
     notifyBgmStateChange();
   };
@@ -470,7 +709,7 @@ function bgmPlay(key, opts){
   if(bgmKey === key && bgmEl && !bgmEl.paused && !bgmPendingPlay){
     bgmCurType = resolvedType;
     const wantVol = bgmEffectiveVolume(key);
-    if(!bgmEl._fadeIv && Math.abs((bgmEl.volume || 0) - wantVol) > 0.01){
+    if(!bgmEl._fadeIv && !bgmEl._fadeRaf && !_bgmCrossfadeRaf && Math.abs((bgmEl.volume || 0) - wantVol) > 0.01){
       try { bgmEl.volume = wantVol; } catch(e){}
     }
     notifyBgmStateChange();
@@ -480,13 +719,65 @@ function bgmPlay(key, opts){
   const prev = bgmEl;
   const prevKey = bgmKey;
   const wasBlocked = bgmPendingPlay;
+  const titleStillLoading = prevKey === TITLE_BGM_KEY && !bgmPlaybackStarted;
   bgmKey = key;
   bgmCurType = resolvedType;
-  // 淡出旧曲后换新
+
+  // 真实浏览器：双 Audio Deck（A/B）+ rAF 等功率交叉淡化（cos 淡出 / sin 淡入，绝不接 createMediaElementSource）
+  if(bgmCanDualDeck()){
+    bgmCancelCrossfade(tr
```
