# 接手提示词：world3d 45 场景 · P0 收尾 + P1 场景美术

你接手 `juanhanyu/fictional-adventure` 的分支 `feat/world3d-45-scenes`，目标是把 45 个 3D 场景（`js/world3d/`）做到 HD-2D（八方旅人式立体模型箱）的高审美标准。先读仓库根目录的 `AGENTS.md`，再读本目录：

- `REVIEW_P0_P1.md`：上一任做的 45 场景审美评审（P0 全局 / P1 镜头构图 / P1 场景美术），带代码行号。行号已随 P0 改动漂移，用 grep 重新定位。
- `p1_spec.md`：P1 场景美术统一规范。包括 P0 已经提供的能力、美术规则、文件归属、CRLF 规则和截图流程。

## 用户的硬性要求
- **审美判断、截图审图由你自己直接做，不要交给 GPT/Codex 代劳**（用户原话：“审美你来 不要GPT代劳”）。
- **截图策略**：在**本地 GPU 机器**上使用 `tools/world3d_review/w3d_capture.py` 串行截图（`gpulock.py` 强制单 GPU 浏览器）。
- **镜头原则（已拍板）**：**严格按照参考视频，保持更贴主角的近距低俯角跟拍镜头**（不要改成 20–30° 远距高俯角）。
- **房间结构 / `walkBounds`（已拍板）**：**允许调整各场景 `walkBounds` 的纵深与长宽比**来消除 48m × 5m 扁长条问题（同步更新 `spawns`、`portals`、`npcs` 坐标保证玩法与传送不断裂）。
- **`esbuild` 重打包（已授权）**：用户已同意运行 `node tools/build_world3d_file.mjs`（含 `npx -y esbuild`）重新打包 `world-engine.file.min.js`，无需重复询问。
- 只做桌面端 1920×1080，不做移动端。不提交半成品（验收通过的阶段性改动可按规范提交并推送至 `origin/feat/world3d-45-scenes`）。保持原行尾（工作区若 `core.autocrlf=true` 为 CRLF，索引为 LF，确保 `git diff --stat` 无整文件假 diff）。

## 已完成（commit `3a40cd0` + `bfed95e`，P0 全局管线）
1. **粒子**：每个场景只有一种有来由的粒子，由 `SCENE_META.leafType` 决定。
   - 已删掉贴镜头的大光斑和薄荷绿光点。萤火虫只在 `leafType==='firefly'` 的户外黄昏或夜晚出现。
   - 雨天不飘叶子。室内不下天气粒子，只在体积光柱（`userData.isVolumetricShaft`）里自动生成浮尘（引擎里的 `createShaftDustMotes`）。
2. **光照**：
   - `world-atmosphere.js` 的 `TIME_PRESETS` 和 `INTERIOR_LIGHT_PROFILES` 重调到主光:补光 ≥ 3:1。夜晚真正变暗，黄昏主光低而暖。
   - 雨天转为阴天：主光降低、偏冷、上帝光减弱。
   - 新增逐时段调色 `WORLD_GRADE_BY_TIME`，单场景覆盖用 `WORLD_SCENE_GRADE_OVERRIDES`，目前为空。
3. **角色受光**：
   - 每帧按附近的 Point/Spot 光、半球光、环境光给精灵补色（`_updateActorLighting`），并加一道轮廓光（`world-player.js` 的 `setLightRig`，shader 在 `onBeforeCompile` 里）。
   - 色度只保留 42%，避免希尔维亚的薰衣草发色被暖光染成粉色。
4. **抗锯齿**：合成器渲染目标改为 HalfFloat、4 倍多重采样（`samples: 4`），附带深度纹理。
   - **【新发现的 P0 黑屏 Bug】** `3a40cd0` 新增的 `_probeMsaaBudget`（`js/world3d/world-engine.js`）存在严重缺陷：
     1. 它只检查 `!this.loadingScene && !this._loadingLayers`，**没有等 `getPendingTextureCount() === 0 && getPendingModelCount() === 0`**，导致重场景还在解码纹理/编译 shader 时就提前计时并误判超 36ms；
     2. 触发降级时直接原地执行 `rt.samples = 0; rt.dispose()`，导致 Three.js 同步销毁 `depthTexture` 并破坏 `EffectComposer` 的帧缓冲状态，**画面直接变纯黑**（`shots/p0_final_partial_3a40cd0/` 里已截的 16 个场景有 **15 个纯黑画布**，`flowerhouse` 甚至能看到底部 `[E]` HTML 提示但 3D 画布全黑；只有最轻的 `dream_duel_arena` 正常；`p1_sample_before/capital_belltower` 同样全黑）。
     - **修复要点**：① 计时条件补上 pending 纹理与模型归零；② 降级时改用 `composer.reset(newTarget)`（传入新建的 `samples: 0` + 新 `DepthTexture` 的 `WebGLRenderTarget`），严禁原地 `rt.dispose()`；③ 支持 URL 参数如 `?msaa=on`（并在 `w3d_capture.py` 里启用），避免截图审核时被中途静默关掉抗锯齿。
5. **景深**：`WorldCinematicDofPass` 按深度对焦在角色身上，半分辨率散景，前后景虚化 6–12px（按 1080p 计）。调色和暗角也合在这一道里。
6. **远景画**：`createPaintedBackdropPlane` 统一加空气透视（雾、去饱和、时段调色），`fog:false` 不再豁免。引擎按天气和时段驱动（`_updateBackdropAerial`）。
7. **已有验证状态**：
   - `shots/p0_pre_tune/` 与 `shots/sheets/` 验证了微调前的 7 个场景（小镇、旧钟楼、学院正门、书房、育婴室、澄岚镇、餐厅），抗锯齿与 3:1 光照正常；
   - `3a40cd0` 最后一轮微调（黄昏调色降橙、室内曝光 ×1.06、远景雾减量、角色色度 42%、自动关多重采样）**尚未完成有效截图验证**（`shots/p0_final_partial_3a40cd0/` 因上述黑屏 Bug 15/16 无效，不可直接跳过）。

## 剩余工作（按优先级）
0. **P0 紧急修复（最先做）**：
   - 修复 `js/world3d/world-engine.js` 中 `_probeMsaaBudget()` 的黑屏 Bug（等待资源归零 + 用 `composer.reset()` 干净重建目标 + 支持 `?msaa=on`），本地 GPU 实拍 2–3 个原黑屏重场景（如 `academy_gate`、`capital_belltower`、`flowerhouse`）确认 0 黑屏且 MSAA x4 生效。
1. **P0 复核（全 45 场景）**：
   - 本地 GPU 用 `w3d_capture.py` 重截全部 45 个场景的默认镜头和鸟瞰两张（不可复用黑屏的 `p0_final_partial_3a40cd0/`），亲自逐张审图重点看四项：
     - 黄昏是否还一片橙。
     - 室内是否过暗。
     - 远景是否过雾。
     - 夜景有没有暖色光池。
2. **P0 遗留**：
   - 雨天地面不够湿：可在下雨时全局降低地面材质的粗糙度，或逐场景用 `createWetPuddleMirror` / `createWetGroundSheenOverlay`。
   - 引擎代码稳定后，直接执行 `node tools/build_world3d_file.mjs` 重新打包 `world-engine.file.min.js`（用户已同意使用 esbuild）。
3. **P1 镜头与穿帮（引擎）**：
   - **保持参考视频标定的贴主角近距低俯角跟拍镜头**（不要改成 20–30° 远距高俯角；仅可在不破坏贴主角比例的前提下微调构图舒适度与行进留白）。
   - 修复室内鸟瞰穿到天花板上面的问题（`ownroom` 最明显）。
   - 彻底消除露黑/露蓝穿帮：餐厅默认镜头底部约 7%；长廊和起居室的鸟瞰底部；旧钟楼底部一条纯蓝；以及全 45 场景重截后新排查出的所有露边/露空问题。
4. **P1 房间结构**：
   - 打破 48 米 × 5 米长条与家具贴后墙一字排开的结构问题：**允许调整室内 `walkBounds` 的纵深与房间长宽比**（如育婴室不再像宴会厅、礼拜堂红毯改朝祭坛纵向延伸，前景/中景/背景分层布陈），同步更新 `spawns`、`portals`、`npcs` 坐标。
5. **P1 场景美术**：45 个场景按 `p1_spec.md` 执行，分组和文件归属见 `p1_spec.md` 与下表。
   - 上一任派出的 4 个样板场景尚未动手，没有任何场景文件被修改。建议从这 4 个开始：
     - `capital_belltower`：雨夜样板。湿石板反光，路灯下有暖色光池。
     - `academy_gate`：白上加白；雪地配秋树和枫叶，季节矛盾；出生点罗盘圆盘。
     - `dining`：底部露黑；黄昏时窗外仍是白天；蓝色过多。
     - `dream_duel_arena`：几乎单色蓝。
   - 然后做：`market` 和 `star_festival_plaza`（没有摊位、没有人气）、`manor_escape_night`（雪上没有火光、余烬和烟）、`jikan`（樱花配飘雪）、`road`、`training` / `training_field`（雪配枫叶）、`balcony`（夜里飘花瓣）、`ice_class`、`ice_palace_mind`。
   - 分组：
     - A 公爵府室内：nursery、ownroom、hallway、parlor、dining、kitchen、study、chapel、cellar、secret。
     - B 公爵府与城镇户外：balcony、garden、training、manor_escape_night、graveyard_manor、town、beach、market、capital_belltower、star_festival_plaza、prologue_crosswalk。
     - C 学院：academy_gate、academy_cloister、dorm、auditorium、cafeteria、water_class、ice_class、library、clocktower、flowerhouse、training_field。
     - D 北境与旅途：memorial、dream_duel_arena、ice_palace_mind、road、chenglan_town、jikan、chenglan_guild、northforest、glow_sheep_hill、northwind_tavern、ice_canyon、wind_god_altar、requiem_basin。
   - 标杆场景（暖木色加火光、明暗反差大）：书房、北风酒馆、澄岚镇、霁馆、澄岚公会。

## 工具（本目录）
- 已有截图 `shots/`（1920×1080）：
  - `before_p0_7c7f162/`：P0 之前，8 个场景的默认镜头（有效对比基线）。
  - `p0_pre_tune/`：P0 之后、最后一轮微调之前，7 个场景（有效对比基线，MSAA x4 正常）。
  - `p0_final_partial_3a40cd0/`：提交 `3a40cd0` 时截了一半，但 **16 个场景中 15 个因 `_probeMsaaBudget` Bug 变成纯黑画布**（仅 `dream_duel_arena` 正常），**修完 Bug 后需全部重截**。
  - `p1_sample_before/`：`dining` 与 `dream_duel_arena` 正常，`capital_belltower` 为纯黑（同上 Bug）。
  - `sheets/`：P0 前后对比拼图（`cmp2_ext` 户外、`cmp2_int` 室内）和小镇雾感诊断图 `diag_town`。
- 截图（本地 GPU）：
  ```
  python w3d_capture.py --out out/x --scenes a,b --overview [--variants id:night:rain] [--base] --owner me
  ```
  - 每个场景输出 `<id>__a_default.jpg` 和 `<id>__b_overview.jpg`，外加 `report.json`（记录 pageerror 和 404）。
  - `--base` 会把引擎的 4 个文件换成 git HEAD 版本，用来做改前改后对比。
  - 只能同时开一个 GPU 浏览器，`gpulock.py` 会自动排队。
  - 若新机器本地环境不是 Windows Edge + D3D11（例如其他桌面 GPU / Chrome），按本地实际 GPU 通道适配 `w3d_capture.py` 即可，确保走真实硬件 WebGL2（`isSoftware === false`）。
- 实时调参：`python w3d_probe.py --scene id --out out/p --steps steps.json`。加载一次后依次执行 JS 步骤，每步截一张图。
- 拼图：`python sheet.py out.jpg <列数> <宽> img...`。
- CRLF 安全替换：`python apply_edits.py <文件> <edits.py>`，其中 `EDITS=[(old,new)]`，每个 old 必须恰好出现一次。
- 场景文件有 4000–7000 行，用 grep 加分段读，不要整读。每次改完跑 `node --check`。

