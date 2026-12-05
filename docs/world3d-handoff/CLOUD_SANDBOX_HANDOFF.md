# 《转生千金》45 场景 Ultra-Detailed HD-2D 3D 世界 · 云端沙箱交接文档

> 分支：`feat/world3d-45-scenes`（基于 `origin/main` `0ceaaeb`）
> 当前状态：**全部 45 场景已完工（106,941 行场景代码 + 核心引擎 + `file://`/`http://` 双协议运行包），45/45 Chrome `1920×1080` WebGL 零报错通过，重点旗舰 V1→V2→V3 视觉复审均达 8.7–9.6 / 10。**

---

## 一、核心目标与审美基准（对标《哥特滨水小镇 · 魔女奇谭》参考视频）

> **参考视频已内置入库**：`docs/world3d-handoff/reference_video_gothic_waterfront.mp4`（原片 `Gemini 4 neon 10轮对话生成.mp4` 的云端通用转码版：`1920×1080` H.264 `yuv420p` 24fps + AAC 音频，时长 `02:24`，`39.21 MB`，满足 GitHub `< 50 MB` 规范且不打入 Tauri 桌面安装包）。
> ⚠️ **严格约束**：在云端沙箱中审看该参考视频（或抽帧截图）时，**严禁在主代理或长周期开发代理中直接 `read_file`**，必须按 [media-observer-ephemeral-subagent.md](./media-observer-ephemeral-subagent.md) 派发一次性短命 `media_observer` 子代理审看并输出纯文本报告后立即终止！

1. **视觉对标要点**：
   - 2.5D HD-2D 横版微俯视 3D 场景 + 2D 像素主角/NPC 精灵（含接地接触影、湿地面倒影、夜景防压黑亮度保底）；
   - 高密度建筑与自然层次（哥特彩绘尖拱窗 + 体积丁达尔光束、玫瑰彩窗、铁艺路灯、石灯笼、石拱桥/木桥、手绘 Alpha 镂空碎叶树冠、交叉野花草丛、自定义 GLSL 动态水面与月光海道）；
   - 实时环境系统：清晨/黄昏/夜晚 + 满月/上弦月/残月/新月四月相 + 自动昼夜 + 5 档天气（晴朗/细雨/大雾/细雨+落叶/暴风雨+落叶，雪景自动转为风雪）；
   - 无缝地图衔接：`WASD` + `Shift` 奔跑 + `[E]` 门扉/路径传送（严格双向连通，到达自动落在对应回程出生点 `spawns['from_' + prevId]`）+ 底部大区与 45 场景一键瞬移条；
   - 每个场景自带 **4–5 处 `[E]` 微交互** + **2+ 项专属创意机关**。
2. **铁律要求（云端沙箱继续迭代必守）**：
   - **只增不减**：每个场景均遵循 `精制 → 再精细化 → 高质量化 → 创意化 → 检查` 5 阶段，任何后续优化**只能增加细节/提升材质/修复穿模，严禁删减既有出口、交互、创意机关或降级体量**；
   - **并行策略**：批量精修超过 10 个场景时，采用**中层区域总监带 5 名孙代理并行**模式，严格文件写权限互斥；
   - **看图/看视频专用短命子代理铁律**：详见同目录 [media-observer-ephemeral-subagent.md](./media-observer-ephemeral-subagent.md) — 主代理与长周期开发代理严禁直接 `read_file` 图片/视频，必须派一次性短命观察员（单代理 `<= 6` 张图）输出事无巨细纯文本报告后立即 `kill`；
   - **桌面端规格**：遵守仓库根目录 `AGENTS.md`（基准 `1920×1080`，不做移动端适配，无原生 `title` 灰框，无圆框套圆框）。

---

## 二、目录结构与核心模块速查

```text
js/world3d/
├── world-boot.js                 # 双协议启动器（file:// 加载普通脚本，http/https 加载原生 ESM）
├── world-engine.js               # window.WorldStage3D 主控制器、HUD、键鼠、音效、懒加载调度
├── world-game-bridge.js          # 与 index.html / game.js 双向桥接（标题页入口、HUD 巡游按钮、剧情背景同步）
├── world-map-registry.js         # 全 45 场景唯一事实源 + 双向图连通性校验 validateWorldGraph()
├── world-textures.js             # 程序化 Canvas PBR/发光/肖像/彩窗/Alpha 碎叶与野花纹理库
├── world-helpers.js              # 共享 3D 构造器（体积光束、彩窗、玫瑰窗、碎叶树、野花草甸、GLSL 水面、桥梁、壁炉、吊灯等）
├── world-atmosphere.js           # 昼夜光照、四月相、星空、雨雪雾落叶、闪电雷声、Bloom 后处理
├── world-player.js               # 像素骨骼 RLE 解码器、2.5D 角色动画、夜景亮度保底与接地阴影
├── world-engine.file.min.js      # file:// 专用 830KB IIFE 引擎包（由 tools/build_world3d_file.mjs 构建）
├── scenes/<id>.js                # 45 个原生 ES Module Ultra-Detailed 场景源文件（编辑只改这里！）
└── scenes-file/<id>.js           # 45 个 file:// 按需懒加载普通脚本镜像（改完 scenes/ 后重跑构建脚本同步）

css/world-stage-3d.css            # 巡游 HUD、底栏滚动箭头、暗底操作条样式
world-explorer.html               # 独立全屏 45 场景巡游入口（支持 ?scene=<id>）
tools/build_world3d_file.mjs      # 重新生成 world-engine.file.min.js 与 scenes-file/*.js
tools/world3d/
├── audit_all_45_scenes.mjs       # 全 45 场景语法、ESM 导入、5 阶段、出口、file:// 同步自动化审计
└── verify_world3d_playwright.py  # 跨平台 Chrome/Chromium 1920x1080 WebGL E2E 回归与截图脚本

docs/world3d-handoff/
├── CLOUD_SANDBOX_HANDOFF.md              # 本交接文档（进度、架构、门禁命令与精修路线）
├── media-observer-ephemeral-subagent.md  # 看图/看视频专用短命子代理铁律（云端代理必读）
└── reference_video_gothic_waterfront.mp4 # 对标参考视频（1920x1080 H.264+AAC，39.21MB，仅限短命观察员读取）
```

> **重要工作流提醒**：只要修改了 `js/world3d/*.js` 或 `js/world3d/scenes/<id>.js`，提交前务必执行一次：
> ```bash
> node tools/build_world3d_file.mjs
> ```
> 确保直接双击 `file:///.../index.html` 与 `file:///.../world-explorer.html` 的离线普通脚本包与最新源码 100% 同步！

---

## 三、全 45 场景总表（31 既有 `LOCS` + 14 新增原著/终章场景）

| Squad | 场景 ID | 名称 | 来源 | 出口数 | 代码行数 | V1→V3 视觉复审记录 |
|---:|---|---|---|---:|---:|---|
| S1 | `nursery` | 公爵府·育婴室 | 既有 LOCS | 2 | 2562 | E2E 通过，待全图截屏抽检 |
| S1 | `ownroom` | 公爵府·希尔维亚的房间 | 既有 LOCS | 3 | 2165 | E2E 通过，待全图截屏抽检 |
| S1 | `hallway` | 公爵府·祖先画廊长廊 | 既有 LOCS | 11 | 2224 | V1 6.8 → 引擎级已升级 6 套独立油画肖像 + 接地影 + 操作条暗底，可做 V2 抽检 |
| S1 | `parlor` | 公爵府·阳光起居室 | 既有 LOCS | 5 | 2252 | E2E 通过，待全图截屏抽检 |
| S1 | `dining` | 公爵府·贵族宴会餐厅 | 既有 LOCS | 4 | 2365 | E2E 通过，待全图截屏抽检 |
| S2 | `kitchen` | 公爵府·暖炉大厨房 | 既有 LOCS | 3 | 2422 | E2E 通过，待全图截屏抽检 |
| S2 | `study` | 公爵府·三千册图书室 | 既有 LOCS | 3 | 2380 | V1 **8.4**（引擎已升级体积光底部软羽化 + 柔和地面微纹 + 独立肖像） |
| S2 | `balcony` | 公爵府·星夜观景露台 | 既有 LOCS | 2 | 2149 | E2E 通过，待全图截屏抽检 |
| S2 | `chapel` | 公爵府·冰蓝彩窗小礼拜堂 | 既有 LOCS | 2 | 2094 | V1 **8.4**（引擎已修底栏滚动箭头 + Bloom 阈值 + 柔和地面微纹） |
| S2 | `cellar` | 公爵府·拱窟地下酒窖 | 既有 LOCS | 3 | 2235 | E2E 通过，待全图截屏抽检 |
| S3 | `garden` | 公爵府·雪瓷玫瑰花园 | 既有 LOCS | 6 | 2259 | V1 6.0 → V2 6.8 → **V3 9.2 PASS**（0 穿模、多瓣玫瑰、碎叶树） |
| S3 | `training` | 公爵府·砂地练武场 | 既有 LOCS | 3 | 2150 | E2E 通过，待全图截屏抽检 |
| S3 | `secret` | 公爵府·地下秘道与暗河 | 既有 LOCS | 2 | 1939 | E2E 通过，待全图截屏抽检 |
| S3 | `manor_escape_night` | 转折点·逃亡雪夜与火光庄园 | **★新增** | 3 | 1747 | V1 **7.6**（引擎已升级松树碎叶卡 + 风雪粒子解耦 + 夜景角色提亮） |
| S3 | `graveyard_manor` | 白昼里的夜·西林引水渠与墓园 | **★新增** | 3 | 1868 | E2E 通过，待全图截屏抽检 |
| S4 | `town` | 利维莫尔镇·哥特滨水主街 | 既有 LOCS | 4 | 2315 | V1 6.8（引擎已修树冠、操作条暗底、Bloom；可进一步微调开局镜头带入甜点铺与喷泉） |
| S4 | `beach` | 领地海崖·海滨别墅与月虹灯塔 | 既有 LOCS | 1 | 2736 | V1 4.6 → **V2 8.7 PASS**（灯塔旋转光束、海蚀拱门月道、白石栈台） |
| S4 | `market` | 王都·中央魔导材料市场 | 既有 LOCS | 4 | 2546 | E2E 通过，待全图截屏抽检 |
| S4 | `capital_belltower` | 王都·旧钟楼与雨夜暗巷 | **★新增** | 3 | 2479 | E2E 通过，待全图截屏抽检 |
| S4 | `star_festival_plaza` | 王都·星辰祭夜市广场 | **★新增** | 4 | 2580 | V1 **8.2**（引擎已修复夜景 NPC/主角过暗与远景树冠） |
| S5 | `academy_gate` | 圣阿斯拉·学院正门雪庭广场 | **★新增** | 5 | 2502 | V1 6.5 → 已完成外移路灯、增补雪瓷狮鹫雕像与拉远不切顶 |
| S5 | `academy_cloister` | 圣阿斯拉·哥特教学回廊 | **★新增** | 7 | 2458 | E2E 通过，待全图截屏抽检 |
| S5 | `dorm` | 圣阿斯拉·东区宿舍 312号 | 既有 LOCS | 5 | 2558 | E2E 通过，待全图截屏抽检 |
| S5 | `auditorium` | 圣阿斯拉·皇家星穹大礼堂 | 既有 LOCS | 3 | 2216 | E2E 通过，待全图截屏抽检 |
| S5 | `cafeteria` | 圣阿斯拉·学院长厅食堂 | 既有 LOCS | 4 | 2134 | E2E 通过，待全图截屏抽检 |
| S6 | `water_class` | 圣阿斯拉·水系魔导教室 | 既有 LOCS | 3 | 2629 | E2E 通过，待全图截屏抽检 |
| S6 | `ice_class` | 圣阿斯拉·冰系八座静室 | 既有 LOCS | 4 | 2503 | E2E 通过，待全图截屏抽检 |
| S6 | `library` | 圣阿斯拉·星穹藏书图书馆 | 既有 LOCS | 6 | 2516 | V1 **7.9** → 已移出桌底圆环、出生点右偏避叠影、柔化中轴光束 |
| S6 | `clocktower` | 圣阿斯拉·钟塔顶层观风台 | 既有 LOCS | 1 | 2744 | V1 7.2 → **V2 9.6 PASS**（标杆精品） |
| S6 | `flowerhouse` | 圣阿斯拉·北极铃兰温室花坊 | 既有 LOCS | 2 | 2794 | 已修复 Float32 `NaN`（0 报错），待全图截屏抽检 |
| S7 | `training_field` | 圣阿斯拉·结界演武训练场 | 既有 LOCS | 4 | 2571 | E2E 通过，待全图截屏抽检 |
| S7 | `memorial` | 圣阿斯拉·毕业生纪念林 | 既有 LOCS | 3 | 2688 | V1 5.6 → V2 7.3 → **V3 9.3 PASS**（三姐妹碎叶树 + 萤火池木桥） |
| S7 | `dream_duel_arena` | 秘境·梦境虚拟决斗场 | **★新增** | 4 | 2622 | E2E 通过，待全图截屏抽检 |
| S7 | `ice_palace_mind` | 意识空间·冰晶宫殿 | **★新增** | 5 | 3299 | V1 5.8 → **V2 9.1 PASS**（冰晶竖琴闭合、七记忆晶棱、三层极光） |
| S7 | `prologue_crosswalk` | 前世记忆·槐树教室与十字路口 | **★新增** | 1 | 3073 | V1 5.5 → V2 8.3 → **V3 9.5 PASS**（双幕雨夜、分离双远光与清晰斑马线） |
| S8 | `road` | 北境旅途·冻土官道与驿站 | 既有 LOCS | 6 | 2054 | E2E 通过，待全图截屏抽检 |
| S8 | `chenglan_town` | 澄岚镇·草叶船溪街 | **★新增** | 5 | 2330 | V1 7.2 → V2 7.8 → **V3 8.9 PASS**（碎叶大樟树与垂柳、招牌清晰） |
| S8 | `jikan` | 澄岚镇·霁馆剑道庭院 | 既有 LOCS | 4 | 2181 | E2E 通过，待全图截屏抽检 |
| S8 | `chenglan_guild` | 澄岚镇·冒险者公会大厅 | 既有 LOCS | 3 | 1803 | E2E 通过，待全图截屏抽检 |
| S8 | `northforest` | 澄岚北林·雪松魔兽幽林 | 既有 LOCS | 4 | 1853 | E2E 通过，待全图截屏抽检 |
| S9 | `glow_sheep_hill` | 番外·萤尾羊星河山丘 | **★新增** | 4 | 2590 | V1 4.8 → V2 7.6 → **V3 9.1 PASS**（风车实心山脊台、0 黑线、圆星银河） |
| S9 | `northwind_tavern` | 赫兰前哨·北风堡炉火酒馆 | **★新增** | 3 | 2271 | E2E 通过，待全图截屏抽检 |
| S9 | `ice_canyon` | 赫兰防线·冰封峡谷 | 既有 LOCS | 3 | 2169 | E2E 通过，待全图截屏抽检 |
| S9 | `wind_god_altar` | 风暴眼·云巅风神古祭坛 | **★新增** | 2 | 2440 | V1 8.4 → **V2 9.5 PASS**（浮空断柱碎岩、巨环完整） |
| S9 | `requiem_basin` | 终章·安魂之地（索尔希里奥多） | **★新增** | 2 | 2474 | V1 6.5 → **V2 8.7 PASS**（艾诺内移、矿脉可读、圣剑龙骨冰丘） |

---

## 四、云端沙箱常用命令清单（一键验证）

```bash
# 1. 全 45 场景静态、语法、5 阶段、双向拓扑与 file:// 同步审计
node tools/world3d/audit_all_45_scenes.mjs

# 2. 修改任何 js/world3d/ 代码后重建 file:// 普通脚本包与 45 懒加载场景镜像
node tools/build_world3d_file.mjs

# 3. 1920x1080 WebGL 端到端全量回归测试与截图（输出目录放 /tmp 防污染 git）
python3 tools/world3d/verify_world3d_playwright.py --out /tmp/world3d_shots --mode both

# 4. 仅针对指定场景快速截屏复审（例如抽检此前未截屏的 27 个场景）
python3 tools/world3d/verify_world3d_playwright.py --out /tmp/world3d_batch --mode http --skip-all-45 --scenes nursery,ownroom,parlor,dining,kitchen,balcony

# 5. 仓库原有交付门禁
python3 tools/novel_linter.py --strict
node desktop/scripts/prepare-dist.mjs --dry-run
```

---

## 五、云端沙箱后续可推进的高价值精修路线（全员冲刺 9.3+ 与深度玩法联动）

1. **其余 27 个尚未逐帧截屏审片的场景全覆盖视觉巡检**：
   - 使用 `verify_world3d_playwright.py --skip-all-45 --scenes ...` 按 5–6 张/批生成 `1920×1080` 截图，严格派发短命 `media_observer`（每代理 `<= 6` 张、即审即毁）逐一排查是否存在局部自定义 `Sphere/Icosahedron/Cone` 低模残留、前景道具遮挡出生点或过曝问题，并做只增不减精修；
2. **已审场景的 P2/P3 级锦上添花打磨**：
   - `town.js`：微调开局机位或前景布局，让左侧「甜点魔导铺」招牌与广场喷泉在默认首帧内完整入镜，压低运河高光增加倒影；
   - `requiem_basin.js`：将右侧古龙蜕壳冰丘向左微展 10% 并给圣剑白色雪台叠加冰棱碎片、给高处暗紫矿晶加弱紫边缘微光；
   - `chenglan_town.js`：加强前景清溪波光与漂流草叶小船的船体高光辨识度；
   - `glow_sheep_hill.js`：微沉中景雾带一字排开的 7–8 颗鹅卵石、微降风车上端帆叶高度避免轻擦右上天气栏；
   - `hallway.js`：精修前景两尊骑士盔甲轮廓并略外移避开左侧 NPC 贝阿特丽丝；
3. **3D 巡游与主游戏玩法的深度联动（下一阶段扩展）**：
   - 自由探索模式下，将 `game.js` 中 `whoIsHere()` 实时在场角色自动注入当前 3D 场景 `npcs[]`，按 `[E]` 直接调起 `talkTo(id)` 原著立绘对话；
   - 在自由探索中走进 3D 场景出口门按 `[E]` 时，可选同步调用 `enterLoc(targetId)` 驱动真实游戏地点切换与 `tryLocEgg(id)` 奇遇触发；
   - 3D 场景中的标志性创意微交互（如钟塔喂橘猫、酒窖推第三排砖、花园旧痕碑、海崖月虹螺）自动解锁 `S.ach` 成就与图鉴收藏提示。
