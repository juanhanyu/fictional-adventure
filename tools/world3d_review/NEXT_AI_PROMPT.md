# 接手提示词：world3d 45 场景 · P0 收尾 + P1 场景美术

你接手 `juanhanyu/fictional-adventure` 的分支 `feat/world3d-45-scenes`，目标是把 45 个 3D 场景（`js/world3d/`）做到 HD-2D（八方旅人式立体模型箱）的高审美标准。先读仓库根目录的 `AGENTS.md`，再读本目录：

- `REVIEW_P0_P1.md`：上一任做的 45 场景审美评审（P0 全局 / P1 镜头构图 / P1 场景美术），带代码行号。行号已随 P0 改动漂移，用 grep 重新定位。
- `p1_spec.md`：P1 场景美术统一规范。包括 P0 已经提供的能力、美术规则、文件归属、CRLF 规则和截图流程。

## 用户的硬性要求
- **审美判断、截图审图由 Claude 自己做，不要交给 GPT/Codex 代劳**（用户原话：“审美你来 不要GPT代劳”）。
- 只做桌面端 1920×1080，不做移动端。不提交半成品。保持原行尾：工作区是 CRLF，索引是 LF（`core.autocrlf=true`）。
- 用户没要求就不提交、不推送。
- 下载 esbuild（`npx -y esbuild`）需先征得用户同意。
- 配额：Pro 套餐的 5 小时额度消耗很快。上一任同时开 4 个 Opus 子代理，约 7 分钟就用掉 17%。并行子代理要少开、范围要小；用 `get_usage` 盯额度。

## 已完成（本提交，P0 全局管线）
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
4. **抗锯齿**：合成器渲染目标改为 HalfFloat、4 倍多重采样，附带深度纹理。
   - 新增 `_probeMsaaBudget`：场景就绪 3 秒后量 2 秒帧时，平均超过 36 ms 就自动关掉多重采样。在这台 AMD 核显上开 4 倍采样每帧约多 10–15 ms。
5. **景深**：`WorldCinematicDofPass` 按深度对焦在角色身上，半分辨率散景，前后景虚化 6–12px（按 1080p 计）。调色和暗角也合在这一道里。
6. **远景画**：`createPaintedBackdropPlane` 统一加空气透视（雾、去饱和、时段调色），`fog:false` 不再豁免。引擎按天气和时段驱动（`_updateBackdropAerial`）。
7. **已验证**：小镇、旧钟楼、学院正门、书房、育婴室、澄岚镇、餐厅都截图对比过，没有新报错。
   - 最后一轮微调没有截图验证：黄昏调色降橙、室内曝光 ×1.06、远景雾减量、角色色度 42%、自动关多重采样。**接手后先看 `shots/` 里已有的截图，只补截缺的场景。**

## 剩余工作（按优先级）
1. **P0 复核**：45 个场景各截默认镜头和鸟瞰两张，重点看四项：
   - 黄昏是否还一片橙。
   - 室内是否过暗。
   - 远景是否过雾。
   - 夜景有没有暖色光池。
2. **P0 遗留**：
   - `world-engine.file.min.js` 是旧的。file:// 入口需要 `node tools/build_world3d_file.mjs` 重新打包，这一步要 esbuild，先问用户。
   - 雨天地面不够湿：可在下雨时全局降低地面材质的粗糙度，或逐场景用 `createWetPuddleMirror` / `createWetGroundSheenOverlay`。
3. **P1 镜头（引擎）**：
   - 漫游模式的镜头档位覆盖了各场景自己的 `SCENE_META.camera`：视角 35.5°、俯角 8–11°，几乎平视。要改成俯角 20–30°，用回逐场景参数，角色放在三分线上。
   - 室内鸟瞰会穿到天花板上面，`ownroom` 最明显。
   - 露黑的地方：餐厅默认镜头底部约 7%；长廊和起居室的鸟瞰底部；旧钟楼底部一条纯蓝。
4. **P1 结构**：
   - 可走区域是 48 米 × 5 米的长条，房间没有纵深：育婴室像宴会厅，礼拜堂红毯横着铺。
   - 家具都贴着后墙排成一排。
5. **P1 场景美术**：45 个场景按 `p1_spec.md` 执行，分组和文件归属见 `p1_spec.md` 与下表。
   - 上一任派出的 4 个样板场景还没动手就停了，没有任何场景文件被修改。建议从这 4 个开始：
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
- 已有截图 `shots/`（1920×1080；先看这些，避免重复截图）：
  - `before_p0_7c7f162/`：P0 之前，8 个场景的默认镜头。
  - `p0_pre_tune/`：P0 之后、最后一轮微调之前，同一批场景（northforest 当时超时没截到）。
  - `p0_final_partial_3a40cd0/`：提交 `3a40cd0` 的状态，按场景名字母序截到一半就停了，有默认镜头和鸟瞰；剩下的场景需要补截。
  - `p1_sample_before/`：P1 子代理开工前截的样板场景。
  - `sheets/`：P0 前后对比拼图（`cmp2_ext` 户外、`cmp2_int` 室内）和小镇雾感诊断图 `diag_town`。
  - 评审时那套 45 个场景 × 2 张的原始截图已被临时目录清理，没有留存。
- 截图：
  ```
  python w3d_capture.py --out out/x --scenes a,b --overview [--variants id:night:rain] [--base] --owner me
  ```
  - 每个场景输出 `<id>__a_default.jpg` 和 `<id>__b_overview.jpg`，外加 `report.json`（记录 pageerror 和 404）。
  - `--base` 会把引擎的 4 个文件换成 git HEAD 版本，用来做改前改后对比。
  - 只能同时开一个 GPU 浏览器，`gpulock.py` 会自动排队。场景加载约 10–70 秒，首次冷启动更慢。
- 实时调参：`python w3d_probe.py --scene id --out out/p --steps steps.json`。加载一次后依次执行 JS 步骤，每步截一张图。
- 拼图：`python sheet.py out.jpg <列数> <宽> img...`。
- CRLF 安全替换：`python apply_edits.py <文件> <edits.py>`，其中 `EDITS=[(old,new)]`，每个 old 必须恰好出现一次。
- Python：`C:/Users/abc/AppData/Local/Programs/Python/Python314/python.exe`（已装 Playwright）。浏览器用 Edge 无头模式，参数 `--use-angle=d3d11 --ignore-gpu-blocklist`。
- 场景文件有 4000–7000 行，用 grep 加分段读，不要整读。每次改完跑 `node --check`。
