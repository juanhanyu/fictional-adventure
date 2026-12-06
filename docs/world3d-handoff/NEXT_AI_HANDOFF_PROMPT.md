# 接力交接指令（转生千金 45 场景 HD-2D / 3A 实景世界精修 · 下一位 AI 专用）

> 请在阅读本指令后，直接基于仓库当前最新提交接续推进。所有已完成且通过 4 项门禁校验的阶段成果均已安全提交并推送至远端分支，**严禁重复推倒重做已完工项**。

---

## 一、仓库与当前基线状态（100% 实测基线）

- **本地路径**：`C:\Users\abc\Documents\fictional-adventure`
- **Git 仓库 / 分支**：`juanhanyu/fictional-adventure`，工作分支 **`feat/world3d-45-scenes`**（严禁触碰 `main`，严禁修改 `Music/*.mp3`）
- **当前已推送基线门禁指标**：
  - Gate 1 (`node tools/build_world3d_file.mjs`)：**PASS**（45/45 经典镜像 + 135 嵌入式分层 + `world-engine.file.min.js` 1540 KB 已同步，双击 `file:///C:/Users/abc/Documents/fictional-adventure/world-explorer.html` 离线可用）
  - Gate 2 (全 45 场景 × 135 分层 Node 干跑)：**45/45 PASS**，`totalMeshes = 145,783`，`totalNan = 0`，`totalTrans = 0`，`visDiff = 0`，`failures = 0`
  - Gate 3 (`node tools/world3d/audit_all_45_scenes.mjs`)：**45/45 PASS**，`Graph check: ok=true, scenes=45, reachable=45`，`Failures: 0`
  - Gate 4 (`node desktop/scripts/prepare-dist.mjs --dry-run`)：**EXIT 0**（814 运行时文件，`Music/` 27 曲原样保留）
  - 静态红线：190+ JS 源码 `node --check` 0 报错、`CR = 0`（纯 LF）、`.fillText(`/`.strokeText(` = **0**、`layers/` `import` = **0**、`assets/world3d/` `.png` = **0**

---

## 二、已 100% 完成并入库的成果（切勿返工）

1. **零门匾 / 零招牌 / 零中英文数字 + 《原神》枫丹/提瓦特纯矢量花体体系**
   - 全部 45 场景 + 135 分层 + `world-helpers.js` + `world-textures.js` 已清除所有门匾、招牌、立牌与中英/数字文本（`fillText`/`strokeText === 0`），删除全部 20 张 `plaque_*.webp` / `sign_*.webp`；
   - **100% 保留全部 10 张纯无字纹章旗帜（`banner_*.webp`）与 5 张纯纹章家徽（`crest_*.webp`）**；
   - `world-helpers.js` 已内置并全量接入 `H.drawFantasyScript` / `H.drawFantasyGlyphBlock`（用于书页、信件、告示板、委托单、地图、碑铭等世界文档），钟面改用鎏金几何菱形刻度。
2. **全 45 / 45 场景首轮 Ultra-3A 几何精修 + 红队逐行穿模/比例/低模清零**
   - 全部 20 组（`U01–U20`）场景精修 + `world-helpers.js` 5 大共享高频构件（双层退台线脚哥特拱门、古典曲板长椅、12 槽雕花路灯、骨瓷茶具与皮脊护角书堆、自然渐变枝干与白桦树家族 `birch`/`birchGold`/`birchGreen`）全部完成并入库；
   - 头号旗舰 `star_festival_plaza` 已彻底修复用户特写截图里的全部硬伤（双白拱互插、6 棱素管拱、30cm 无纹方块墙角石 → `<= 2.4cm` 倒角隅石、迷你盆栽树埋墙怼拱/亭 → `5.7–5.9m` 自然高树、14 盏路灯贴柱，`treeViolations=0 / lampViolations=0 / structViolations=0`）；
   - 水 2 方案、中世纪商铺 A/B/C、`training_field` 皇家蓝大马士革丝绒看台华盖均已全局稳定落地。
3. **可交互实景 3D 体验页（`world-explorer.html` + `world-engine.js` + `css/world-stage-3d.css`）**
   - 完整支持：**左键拖拽自由旋转（Orbit）**、**右键/中键/`Shift+左键` 自由平移（Pan，`Alt` 升降）**、**滚轮/`Q`·`E` 丝滑放大缩小（`0.28x–2.20x`）**、**跟随希尔维亚 / 自由视角切换（`C`）**、**一键复位（`R`/双击）**、**45 场景分组传送**、**隐藏全部 UI（`H`）**；
   - 内置**全局动态有机地面积水与雨滴涟漪系统**（户外自动随天气联动 + 右上角「地面积水」一键预览开关）；
   - 内置**全部 27 首官方 `Music/*.mp3` 原声音乐播放器**（45/45 场景精确映射、750ms 平滑交叉淡变、自动播放手势解锁、右上角玻璃微控条含文艺中文曲名、`N` 键静音/播放、音量滑块及 27 首自由试听下拉框，双协议 `http://` 与 `file://` 零 404）。
4. **参考视频（`docs/world3d-handoff/reference_video_gothic_waterfront.mp4`）核心引擎级 3A 质感底座已落盘**
   - `js/world3d/world-atmosphere.js`：双色三景深独立 GPU 散景萤火虫（10% 前景大柔焦散景球 / 55% 中景低空 / 35% 远景星尘）+ 高精度五裂锯齿飘枫叶（含前景虚化掠镜叶）+ 斜射体积光柱（God Rays `22.4°–27.6°`）+ 全局 `wetness` / `puddleLevel` / `rainRippleTime` 联动信号；
   - `js/stage3d/textures-pbr.js` & `js/world3d/world-textures.js`：单砖防平铺随机明暗微差（`±10.5%`）+ 深陷砖缝 AO + `3.8` Sobel 法线 + `[0.62–0.98]` 高对比颗粒粗糙度地砖 PBR（含外部 WebP 后处理校准），以及冷银灰白黑横纹白桦树皮 PBR（`bark('birch')`）；
   - 已落地多树种白桦/红枫/冰紫生态的 12 个户外场景：`road`、`northforest`、`memorial`、`graveyard_manor`、`glow_sheep_hill`、`academy_gate`、`beach`、`manor_escape_night`、`capital_belltower`、`training_field`、`garden`、`balcony`；
   - 已落地高精粗糙石砖地面微调的场景：`chapel`、`cellar`、`academy_cloister`、`clocktower`、`chenglan_town`、`chenglan_guild`、`garden`、`balcony`、`beach`、`capital_belltower`、`training_field`、`road`、`northforest`。

---

## 三、待你立即接手完成的四大核心任务（按优先级排序）

### 任务 1（P0）：清零全部剩余「非原著角色名 / 错字 / 杜撰人名 / 校名」
对照原著权威设定源（`game.js` `CHARS`、`js/ai-personas.js`、`js/story.js`、`js/story-vol3.js`、`js/story-vol4.js`、`转生千金_1_92.txt`、`终章_索尔希里奥多_修改版.txt`），上一阶段已完成约一半文件，**以下是实时静态扫描确认的剩余未清项，请一次性全部清零**：
1. **核心玩家可见剧情/NPC 必改项**：
   - `js/world3d/scenes/hallway.js`：
     - 父公爵 `亚瑟·维斯特利亚` → **`克劳德·维斯特利亚`**（`L51-53` 与 3D 铭牌数组 `L3692`）；
     - 删除 5 位杜撰先祖名（`莱因哈特` / `赛琳娜` / `奥古斯特` / `维克托莉亚` / `塞莱斯特`），还原原著「三代前从王室分出掌管外交，画中初代公爵手按外交文书神情严肃，历代先祖不具名」，第 5 幅可改用母公爵夫人 **`索菲亚·维斯特利亚`**；
     - NPC `name: '贝蒂（长姐）'` → **`name: '贝阿特丽丝'`**。
   - `js/world3d/scenes/academy_gate.js`：`夏洛特·洛兰` → **`夏洛特·贝尔蒙`**；`艾诺导师` → **`霍尔老师`**；`圣阿斯拉`(20处) → **`阿斯拉`**。
   - `js/world3d/scenes/parlor.js`：`碧翠丝`(2处) → **`贝阿特丽丝`**；NPC `name: '爱丽丝（小妹）'` → **`name: '爱丽丝'`**（注：爱丽丝自述「两位姐姐」正确保留）。
   - `js/world3d/scenes/dorm.js`：`碧翠丝`(2处) → **`贝蒂姐姐`** / **`贝阿特丽丝`**。
   - `js/world3d/scenes/kitchen.js`：`厨娘玛莎` → **`厨娘`**（原著玛莎是卷三澄岚公会前台，非公爵府厨娘！）；`妹妹们` → **`姐妹们`**（希尔维亚为次女，仅有一位姐姐贝阿特丽丝与一位妹妹爱丽丝）。
   - `js/world3d/scenes/water_class.js`：`艾诺导师` → **`安娜导师`**；`圣阿斯拉` → **`阿斯拉`**。
   - `js/world3d/scenes/ice_class.js` & `js/world3d/layers/ice_class/{near,props}.js`：全部 `艾诺导师` / `艾诺讲台` → **`霍尔老师`** / **`霍尔讲台`**（八座冰系小教室导师为懒散的霍尔老师，艾诺是冰系六年级学姐！），艾诺台词调整为学姐口吻；`圣阿斯拉` → **`阿斯拉`**。
   - `js/world3d/scenes/star_festival_plaza.js`：2 处 `姐姐们` → **`姐姐、爱丽丝`** / **`姐姐和爱丽丝`**；`圣阿斯拉`(6处) → **`阿斯拉`**。
   - `js/world3d/scenes/jikan.js`：霁岚 NPC 台词 `小渔` → **`渔`**（原著无 `小渔` 称呼）。
   - `js/world3d/scenes/graveyard_manor.js`：NPC `name: '罗文侍卫'` → **`name: '罗文'`**。
   - `js/world3d/scenes/ownroom.js`：核查爱丽丝信件中 `希尔姐姐` → **`姐姐大人`**（原著爱丽丝 119 次唤姐姐大人）；5 处 `威斯特利亚` → **`维斯特利亚`**。
   - `js/world3d/scenes/memorial.js`：核查爱丽丝语音 `希尔维亚！` → **`……姐姐大人，`**；4 处 `圣阿斯拉` → **`阿斯拉`**。
   - `js/world3d/layers/nursery/near.js`：`幼年爱丽丝` → **`幼年贝阿特丽丝`**（希尔维亚在摇篮期时爱丽丝尚未出生，主场景已改完，补齐 `near.js`）；`威斯特利亚` → **`维斯特利亚`**。
   - `js/world3d/layers/beach/near.js`：2 处 `艾丽丝` → **`爱丽丝`**；`威斯特利亚` → **`维斯特利亚`**。
   - 核查并全量收尾所有剩余文件中的 **`圣阿斯拉 → 阿斯拉`**（原著为 `阿斯拉魔法大学`，`圣阿斯拉` 0 次）、**`威斯特利亚 → 维斯特利亚`**（严禁误改植物紫藤 `Wisteria` 代码标识符！）、以及注释中残留的 `西尔维娅/西尔维亚/希尔维娅 → 希尔维亚`。
   - 顺手清理 `js/world3d/world-helpers.js` 中 3 处无渲染但会触发静态检索的默认参数字面量（`sign_pie_stall` / `sign_bakery` / `sign_scroll_shop`），令全库 `plaque_` / `sign_` 静态扫描精确归 **`0`**。

### 任务 2（P1）：补完被暂停截断的最后一小批场景质感收尾
1. **`js/world3d/scenes/market.js`（关键必补！）**：
   - 修复 `heroMapleTree`（约 L5283）被双重缩尺成迷你棒棒糖盆栽的问题（当前仍为 `scale: 0.37` + `.scale.set(0.58, 1.06, 0.58)` → 校准至自然比例 `scale: 0.78~0.82`、去除 XZ 压扁、Box3 校验与后拱零穿模）；
   - 为 `town.js` 与 `market.js` 的安全树位点缀**银白白桦 (`birchGold`/`birchGreen`) + 绯红枫 (`mapleRed`) + 冰紫树 (`iceViolet`)** 参考视频级交替街景，强化地砖粗糙质感。
2. **剩余场景地面石砖/木地板 PBR 与外围多树种微调**（绝不改动已验收通过的防穿模坐标）：
   - 重点检查并提升 `star_festival_plaza`、`chenglan_town`（外围白桦）、`ice_canyon`、`requiem_basin`、`academy_gate`、`memorial`、`graveyard_manor`、`glow_sheep_hill` 地面石板/青石径的砖缝深度、单砖明暗微差与颗粒粗糙度对比；
   - 抽检并微调剩余室内场景（`parlor`/`hallway`/`dining`/`kitchen`/`study`/`ownroom`/`nursery`/`flowerhouse`/`dorm`/`auditorium`/`cafeteria`/`water_class`/`ice_class`/`library`/`jikan`/`northwind_tavern`/`prologue_crosswalk`/`dream_duel_arena`/`ice_palace_mind`/`wind_god_altar`）自绘地面贴图的粗糙度层次，确保无光滑塑料布感。

### 任务 3（P0）：实机 GPU `1920×1080` 全真渲染验收与对标参考视频精调（看图必须遵守铁律！）
- **看图/看视频铁律**：严格遵守 `docs/world3d-handoff/media-observer-ephemeral-subagent.md`——主代理与长生命周期开发子代理**严禁直接 `read_file` 图片或视频**，必须派发一次性短命观察子代理（`Model: "inherit"`）输出纯文本逐像素审查报告后**立即 `kill` 销毁**！
- **单通道串行抓拍铁律**：每次仅运行 **1 个 Chromium 进程**（`--timeout 55`，仅 `1920×1080` 桌面端，零 console/page/HTTP/WebGL 报错）。
- **重点实拍验收与调优对象**（对标 `docs/world3d-handoff/reference_video_gothic_waterfront.mp4` 6 大视觉标杆）：
  1. 旗舰组：`star_festival_plaza`（含特写裁剪复验原报错角落）、`town`、`market`、`chenglan_town`、`capital_belltower`、`garden`、`beach`、`northforest`、`glow_sheep_hill`、`training_field`、`parlor`、`hallway`、`kitchen`、`chenglan_guild`、`northwind_tavern`、`ice_palace_mind`；
  2. 实机校准以下 6 项观感参数直至达到商业 3A 电影水准：
     - **萤火虫**（双色三景深散景球尺寸、呼吸柔和度与暗部通透感）；
     - **飘枫叶**（五裂轮廓清晰度、前景虚化掠镜叶比例与翻滚节奏）；
     - **白桦等多树种**（白桦皮冷银黑横纹识别度、枝干衔接与叶冠透光）；
     - **地砖真实粗糙质感**（砖缝阴影咬合度、单砖微差、不油腻不塑料）；
     - **光影与地面积水**（有机水洼轮廓自然度、倒影亮度与涟漪质感、体积光柱零硬边、绝不过曝烧白）；
     - **实景体验页交互与音乐**（在真实浏览器验证 `world-explorer.html` 左键旋转 / 右键平移 / 滚轮放大缩小 / `C` 自由镜头 / `R` 复位 / 地面积水开关 / 27 首 BGM 加载与 750ms 切曲零 404）。

### 任务 4（P0）：全量跑通 5 大强制交付门禁并提交推送
在最终代码定版后，**缺一不可**按序全部跑通并给出实测数字：
1. 全局静态检查：纯 LF（`CR === 0`）、`fillText/strokeText === 0`、`plaque_/sign_ === 0`、`layers/` `import === 0`、`assets/world3d/` `.png === 0`、无残留非原著人名；
2. **Gate 1**：`node tools/build_world3d_file.mjs`（重建全部 45 场景 `scenes-file/`、`manifest.js` 与 `world-engine.file.min.js`，再复检 `CR === 0`）；
3. **Gate 2**：全 45 场景 × 135 分层 Node 干跑（**45/45 PASS**，`totalNan === 0`，`totalTrans === 0`，`visDiff === 0`）；
4. **Gate 3**：`node tools/world3d/audit_all_45_scenes.mjs`（**45/45 PASS**，`Graph ok=true`，`Failures: 0`）；
5. **Gate 4**：`node desktop/scripts/prepare-dist.mjs --dry-run`（退出码 `0`）；
6. **Gate 5**：离线 `file://` Chromium 冒烟测试（至少覆盖 `star_festival_plaza`、`chenglan_town`、`town`、`market`、`garden`、`parlor` — `pending === 0`，`0` console/page/HTTP/WebGL 报错，确认 `file://` 下双击 `world-explorer.html` 音频、水洼与自由镜头全部正常工作）；
7. `git status --short` 确认零 `.png` / 零凭据 / `Music/*.mp3` 未改动 / `main` 未改动 → 提交并推送 `origin/feat/world3d-45-scenes`。

---

## 四、不可违背的全局硬红线与协作指令

- **并行效率**：用户明确要求多场景攻坚波次**同时并发的子代理不得少于 15 个**，且审美与精细度标杆必须维持最高商业 3A 水准（务必严格划分文件所有权，绝对禁止两个子代理同时写入同一文件！）。
- **核心设计红线**：
  - 仅桌面 `1920×1080`；
  - 保持雪瓷白 + 皇家蓝 `#1658EB` + 香槟金 + 冰晶青二次元幻想 3A 美学，保留三层彩绘玻璃、方案 A/B/C 商铺、水 2 方案、10 张无字旗帜与 5 张无字家徽；
  - 绝不出现任何门匾、招牌、中英文/数字贴图文字（文档一律使用 `H.drawFantasyScript` / `H.drawFantasyGlyphBlock`）；
  - 严禁未保护的 `transmission > 0`、严禁 `layers/` 中出现 `import`、严禁破坏传送门/出生点/`[E]` 交互/NPC/可逆 `dispose()`、严禁触碰 `main` 与 `Music/*.mp3`。
