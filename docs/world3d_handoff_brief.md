# 《转生千金》World3D 45 场景 3A 视觉精修 — 完整交接需求书（可直接发给下一位 AI）

> **致接手 AI**：请先阅读仓库根目录 [`AGENTS.md`](AGENTS.md) 了解全站红线与规范，再按本交接书直接续推，**严禁重复劳动或回退已完成资产**。

---

## 一、仓库与最新已推送状态（基线核对）

- **仓库**：`juanhanyu/fictional-adventure`
- **工作分支**：`feat/world3d-45-scenes`（**严禁改动 `main` 分支，严禁动 `Music/*.mp3`**）
- **最新已推送提交**：`bd471cc35d11cd6b68d521aeb989e1a71ccf1b07`（已 `git push origin feat/world3d-45-scenes`，工作区洁净）
- **推送前已通过全量基线验证**：
  - 全库 185+ World3D JS 文件 `node --check`：`0` 语法错误
  - `assets/world3d/` 下 `.png` 数量：`0`（全纯 `.webp`）
  - `js/world3d/layers/*/*.js` 下 `import` 语句数：`0`
  - `node tools/world3d/audit_all_45_scenes.mjs`：`45/45 PASS`（`Graph ok=true, Failures: 0`）
  - 全 45 场景 / 135 分层 Node Three.js 干跑：`45/45 PASS`（`nanCount === 0`、可逆 `dispose()` 正常）
  - `node tools/build_world3d_file.mjs`：已同步重编 `js/world3d/scenes-file/*.js` 与 `js/world3d/world-engine.file.min.js`
  - `node desktop/scripts/prepare-dist.mjs --dry-run`：`815` 运行时文件校验通过

- **仓库内自带的视觉标杆参考素材（`docs/world3d-handoff/`）**：
  - `docs/world3d-handoff/reference_video_gothic_waterfront.mp4`（`40 MB` 1080p H.264 哥特水岸场景标杆参考视频，已在仓库内）
  - `docs/world3d-handoff/reference_stained_glass_auditorium.jpg`（用户指定的蓝紫大教堂彩绘玻璃 + 浅石壁深蓝挂毯对比标杆图）
  - `docs/world3d-handoff/reference_prop_precision_orrery.jpg`（用户指定的单件核心道具精雕标杆：37,484 面 / 204 倒角部件机械浑天仪）
  - 另附：`docs/world3d_glb_outsource_brief.md`（网页端 `.glb` 外包/导出规格书）

---

## 二、用户全部核心审美与工程需求（必须 100% 遵守）

1. **核心目标**：全 45 个 3D 场景逐一经 **`1920×1080` 真机无头 Chromium 截屏（`hero` + `props` 双视角）+ 独立毒舌红队 1:1/2× 放大切图审计**，做到 **45/45 全部 `PASS`（得分 ≥ 88/100、0 P0 死刑项、0 控制台/页面/HTTP/分层/WebGL/pendingTexture 报错）**。
2. **雪瓷日系奇幻审美 + 彻底去「塑料感/低级 3D 感」**：
   - 保持明亮通透的**雪瓷白 + 皇家蓝 `#1658EB` + 香槟金 + 冰晶青**审美，严禁暗黑写实打压；
   - **禁止裸方块拼积木道具**：核心道具（家具、花钵、雕像、灯具、机械器物）须有**真 `ExtrudeGeometry` 倒角 / `LatheGeometry` 车削 / 镂空结构 + 高对比 PBR 金属/石材/布料 + 贴地双靴接触阴影**（参考 3.7 万面 / 200+ 部件精雕标准）；
   - **严禁穿模、悬空、法线裂半、灯笼/玻璃过曝烧白、低模多面体假花、简笔画 Canvas2D 冒充油画**。
3. **三级分级彩绘玻璃（严禁旧版红黄绿土味巴洛克玻片）**：
   - **大教堂 / 学院主殿级**（`auditorium`, `cafeteria`, `clocktower`, `library`, `water_class`, `ice_class` 等）：清冽蓝紫-宝蓝-冰青-淡金大教堂彩窗（`stained_lancet_cathedral_violet` / `stained_rose_cathedral_violet`）+ 彩色地坪焦散光斑；
   - **维斯特利亚家族私堂级**（`chapel`, `study`）：私密贵族霜雪银百合+冰晶剑+公爵星冠蓝紫银彩窗（`stained_lancet_family_chapel`），必须明显区别于公共大教堂；
   - **公爵府长廊/宴会厅极简级**（`hallway`, `dining`）：清雅简约菱格铅框玻璃（`stained_lancet_manor_minimal`）+ 单细金边丝绒挂旗，绝不浮夸。
4. **GPT 统一世界观纹章 + 同类排布绝不复制粘贴**：
   - 家族/学院/公会/王都/澄岚/霁馆使用唯一稳定的 GPT 纹章体系（含分支变体）；
   - 相邻教室、房间、市集/星祭摊位**必须一室一貌、一摊一貌**（独立门色、独立 RGBA 门牌、独立 GPT 商铺招牌与陈设）。
5. **消灭花草树木「片片」纸片感**：
   - 全部室外与室内树木、灌木、花钵、花箱、草坪必须接入新版**球面体积法线 + 掠角侧刃消隐 Shader + 3D 有机核 + 立体 3D 弯曲草叶**（或 3D 多瓣雕塑花卉），**彻底排查并消灭所有场景里绕过引擎的旧版 `PlaneGeometry` 交叉纸片**！
6. **挂画年龄时间线严谨联动（防穿帮小巧思）**：
   - 贝阿特丽丝比希尔维亚大 2 岁，爱丽丝在希尔维亚 **2 岁**才出生；
   - 已落地 `worldTex.agePortraitTexture(age, context)` 动态按 `env.age` / `window.G.age` 切画（`nursery` 0–2 岁挂《雪堡天鹅摇篮曲》、公爵府 0–1 岁挂《公爵夫妇+2 岁贝阿特丽丝+婴儿希尔维亚》、2–10 岁挂《三姐妹幼年雪园图》、11 岁+与学院宿舍挂《三姐妹成长肖像》）。
7. **离线 `.glb` 外包模型热替换支持（用户可能随时传回网页端导出的 `.glb`）**：
   - 已建好纯 JS 零 WASM 离线 `js/vendor/three/GLTFLoader.js` + `js/world3d/world-models.js`（兼容 HTTP / `file://` / Tauri `.exe`），支持用户从网页端导出 3–5 万面标准无压缩 `.glb`（如机械浑天仪、洛可可婴儿床、骑士甲、巴洛克吊灯、喷泉、立体古树、花钵等）拖入 `assets/world3d/models/` 秒级热替换！
8. **绝对技术红线**：
   - 仅做桌面端 `1920×1080`，**永久不做移动端/竖屏适配**；
   - `js/world3d/layers/<id>/{far,near,props}.js` **零 `import` 语句**；
   - 禁用无保护 `MeshPhysicalMaterial.transmission`；
   - 保持纯 LF 行尾；保持全部传送门、出生点、`[E]` 交互、NPC 与可逆 `dispose()` 完好；
   - 禁止向 `assets/` 写入 `.png`；禁止修改 `Music/*.mp3` 与 `main` 分支；
   - Chromium 截屏**严格单路串行**（1 场景 1 命令 `--timeout 45`），防止 SwiftShader 抢占超时。

---

## 三、已完成并入库 `bd471cc` 的底层引擎与美术资产

1. **底层引擎（均已落盘验证）**：
   - `js/world3d/world-atmosphere.js`：高对比大教堂 HDR PMREM 环境反射贴图；
   - `js/world3d/world-helpers.js`：
     - 零「片片」体积植被引擎：`applySphericalFoliageNormals`、`injectGrazingFadeFoliageShader`（WebGL2 `dFdx/dFdy` 侧刃消隐 + SSS 透光）、升级 `createStylizedTree` / `createLayeredFoliageCluster` / `createWildflowerMeadow` / `createGroundScatterCluster`，新增 `createFloweringShrub` / `createSculptedBush` / `createGrassCluster`（3D 弯曲草叶束）；
     - 建筑与器物增强：`applyVerticalCavityAO`、`createCrystalChandelier`（复古黄铜 + 8 棱菲涅尔水晶，零 `transmission`）、`createStainedGlassCaustics`（4 色板地坪光斑）、`createHeraldicBannerMesh`、`createHeraldicPlaqueMesh`；
     - 水体 sRGB + `tonemapping_fragment` 修复、路灯防过曝上限修复；
   - `js/world3d/world-textures.js`：全量注册 4 套分级彩绘玻璃、22 套世界观纹章/门牌/招牌、3 幅动态年龄油画及 `worldTex.agePortraitTexture(age, context)`，且**全局已把遗留土味巴洛克彩窗重定向至蓝紫大教堂玻璃**；
   - `js/vendor/three/GLTFLoader.js` + `js/world3d/world-models.js` + `assets/world3d/models/README.md`：纯离线零 WASM `.glb` 加载器与 14 件核心道具热替换框架。
2. **GPT 高精 WebP 资产（全在 `assets/world3d/`，零 `.png` 残留）**：
   - **4 套彩绘玻璃（含 `_n` 法线 / `_e` 自发光）**：`stained_lancet_cathedral_violet`、`stained_rose_cathedral_violet`、`stained_lancet_family_chapel`、`stained_lancet_manor_minimal`；
   - **22 套世界观纹章/院旗/RGBA 浮雕门牌/商铺招牌（`assets/world3d/heraldry/`）**：`crest_vesteria_master`、`banner_vesteria_hallway`、`banner_vesteria_chapel`、`crest_vesteria_study`、`banner_asra_{grand,water,ice,combat,dorm}`、`plaque_asra_{water,ice,library,alchemy}`、`crest_adventurer_guild`、`banner_chenglan_town`、`crest_jikan_teahouse`、`crest_royal_capital`、`sign_{bakery,florist,apothecary,pie_stall,scroll_shop}`；
   - **3 幅全新年龄联动博物馆油画（`assets/world3d/art/`）**：`painting_nursery_lullaby.webp`、`painting_family_infancy.webp`、`painting_sisters_childhood.webp`（与既有 `painting_sisters_trio.webp` 构成完整时间线）。
3. **重点特色功能已落地**：
   - `ownroom`：真·实时 2D 希尔维亚 + 3D 房间平面镜反射（512×1024 RT + Lengyel 斜向裁剪面 + 暖金反射南墙 + 动态年龄挂画）+ 合理比例四柱床（`2.52×2.28×3.28m`）；
   - `nursery`：753 部件洛可可/路易十六王室摇篮床（车削凹槽柱/宝瓶栏杆/64×12 威尼斯蕾丝床裙/44×34 褶皱欧根纱帘/双飞瓷天鹅八音盒/小白狐）+ 36 对月桂雕金椭圆框动态年龄画。

---

## 四、全 45 / 45 场景精确盘点与待办路线图

### A 组：Phase-2 终版已过关（`>= 88 PASS`，`0` P0）— 5 场景
| 场景 | 最新审图结论 | 备注 |
| :--- | :--- | :--- |
| `parlor` | **92 PASS (R5)** | 已额外接驳 `agePortraitTexture`，收口前可快速复拍抽检 |
| `kitchen` | **91 PASS (R5)** | 终版定稿 |
| `clocktower` | **91 PASS (R5)** | 终版定稿（4 扇蓝紫彩窗 + 4 套 GPT 院旗 0% 过曝） |
| `ownroom` | **90 PASS (R5)** | 实时 2D+3D 镜子与新床已过审；R6 已额外修完 3 项 P1（右飘窗下横框、床顶藻井、暖金反射南墙+年龄挂画），重拍可冲 96+ |
| `academy_gate` | **90 PASS (R4)** | 已自动继承体积草木引擎，终版可抽检一次 |

### B 组：刚完成 1080p 真机截屏（0 报错），直接做 1:1 毒舌审图即可 — 5 场景
*(若在新环境接手，先重拍这 5 个即可；同 VM 内现成截图路径已标出)*
1. **`nursery` (R6)** — 753 部件 10× 洛可可婴儿床 + `painting_nursery_lullaby.webp`（同 VM 路径 `/tmp/world3d_toxic_w23/nursery/`）
2. **`garden` (R7)** — 130 组体积植被材质（全树/花钵/3D 绣球/花坛/攀爬藤/3D 草海）+ `0mm` 凉亭顶环焊连 + `dxHeadPx = +103.7px`（`/tmp/world3d_toxic_w23/garden/`）
3. **`auditorium` (R6)** — 蓝紫大教堂 + 主视野 4 旗去重（`water/ice/combat/dorm`）+ R5 全 10 项清零（`/tmp/world3d_toxic_w23/auditorium/`）
4. **`study` (R5)** — 家族私堂彩窗 + `crest_vesteria_study` + 地面焦散（`/tmp/world3d_toxic_w22/study/`）
5. **`town` (R6)** — 79 组体积植被 + 右区四物拆开 + 白石拱桥运河疏通 + 钟盘去藤（`/tmp/world3d_toxic_w22/town/`）

### C 组：精修代码已全部完工并过干跑（`nanCount === 0`），直接排 1080p 截屏 + 1:1 审图 — 9 场景
6. **`chapel` (R7)** — 已修好 `near.js` 误隐双圣画 Bug、删水晶线框、蜡烛架落地二级台并父级绑定 18 支烛、修左中柱过曝与管风琴旁挂旗
7. **`balcony` (R6)** — 已将月光白玫瑰扩至 0.18–0.24m、去黑铁丝细藤与顶角蓝贴纸、补实白瓷花钵黑土与三维花束、深蓝切面拱心石与爪镶
8. **`dorm` (R7)** — 已补 116 挂针/3 道黄铜环解决浮空水晶、重写单张高斯羽化靴影、统一世界米制壁纸 UV、重做围巾/蕾丝垫/焦木
9. **`beach` (R5)** — 侧光层理海蚀拱门、灯塔大门外推 `+0.38m`、右灯与画架/速写本分离、清澈潮池与野花去黑根
10. **`memorial` (R7)** — 删浮空铜铃、路灯捞出池塘、放大三姐妹清晰铜铭牌、厚重平面 UV 汀步石与南岸驳石、左石灯避让石碑
11. **`chenglan_guild` (R5)** — 主柱避玛莎拱门、二层旗避梁与吊灯、去战斧重塑古铜白鹿盾、3A 炖汤与手工黑麦欧包
12. **`jikan` (R5)** — 座布团脱茶桌腿、真虬曲古梅骨架、解理庭石 + `repeat(24,1)` 缘石、屏风避霁岚、柔褶暖帘
13. **`northforest` (R4b)** — 16:9 月亮远景、去浮空爪痕管、58 处暖灯全开 `fog: false`、倒木离桥墩与右边缘
14. **`glow_sheep_hill` (R3)** — 已干跑验证 `nanCount: 0`

### D 组：上一轮毒舌审图未过（因暂停打断返工，代码干跑全绿 `nanCount: 0`），请核对并补完剩余 P0/P1 后重拍 — 6 场景
15. **`hallway`（R8 审 71 FAIL；R9 已动过 `far/near/props` 部分文件，请先 `git show bd471cc -- js/world3d/layers/hallway/` 核对哪些已改完，补齐剩余项）**：
    - **P0-1**：`scenes/hallway.js:2791,2934` `urnFluteGeo` 缺 `bakeStoneAO` 顶点色导致白瓷花瓮出现 16 条纯黑胶囊 -> 补 `bakeStoneAO` + 换 `mats.porcelainAO` + 半径收至 `0.242`；
    - **P0-2**：`layers/hallway/near.js:889-928` 删 `fullPilasterXs` 上切柱头的 `corbelScroll` 与 `bossDisc/bossGoldRing`，柱箍环半径 `+0.014m` 去 Z-fighting；
    - **P0-3**：`layers/hallway/far.js:268-273` `midCornice`/`midGold` 精确交汇进三座拱门外弧，消除半空断头；
    - **P1**：东侧 `heroKnight` 错开 5 号肖像铭牌、收紧盔甲腿环/腰带与拉丝精钢质感；`duchessEasel` 西移至 `x=4.08` 离礼拜堂门框；`near.js:469` 接触影改暗中性色 `rgba(8,6,16,0.92)` + `SRGBColorSpace`（避免提亮红地毯）；露台门避蓝帘；中上高窗降自发光 `~28%` 防烧白 + 改善火盆炭堆。
16. **`academy_cloister`（R5 审 76 FAIL；R6 尚未修改，直接按单改）**：
    - **P0-1**：`scenes/academy_cloister.js:1984-2013` 水门/冰门去掉橙棕色 `woodWarmTex` 贴图相乘（`woodTex: null`，保留法线/粗糙度），让水门呈明快皇家海蓝 `0x1f52a8`、冰门呈霜银浅冰蓝 `0xcde0f2`；
    - **P0-2**：移除或退缩 `scenes/academy_cloister.js:1766` 挡窗纯灰板 `snowGround` 及 `far.js:417` 透景窗后 `railZ=-8.5` 石栏，彻底露全 `academy_cloister_far.webp` 手绘雪庭喷泉；
    - **P0-3**：`scenes/academy_cloister.js:3579` 将吊灯下放至 `y=5.30–5.50` 并移至避开前柱与顶部 HUD 的黄金空隙；
    - **P1**：拆开左侧三连穿模（信箱柜+鹅颈灯+长椅+课业小桌各留 `>=0.25m`）；缩短柱挂旗横杆不捅四叶石窗；前景花箱去折纸绿三角与 `#050a08` 死黑洞；宿舍 312 门牌换离炼金瓶图标；加深 `props` 视角靴影。
17. **`cafeteria`（R4 审 71 FAIL；R5 已改过部分文件，先核对已改项补齐剩余）**：
    - **P0-1**：布丁塔前 2 枚小布丁外移脱离大银盘（防樱桃穿盘）+ 清 4 颗棕方块；
    - **P0-2**：双层蛋糕玻璃罩改为完整闭合钟形圆顶罩（不截断插上层盘）；
    - **P0-3**：`layers/cafeteria/props.js` 删除简笔画 `createAcademyDessertStillLifeTex`，改绑现成 GPT 油画 `painting_gallery_stilllife.webp` + `oil_canvas_n.webp`；
    - **P0-4**：5 扇蓝紫彩窗调冷宝蓝自发光 `0x9bb8ff`（中窗降 `0.42–0.48` 清零 29.7% 烧白与泛粉）、去正中多余竖棂、咖喱排烟罩改后壁锻铜支架不割右窗；
    - **P1**：提亮地面 `cathedral_violet` 焦散（`0.64/0.52` 去橙泥化）、10 面 GPT 院旗补柔和冷蓝丝绒自发光（`0.28` 防止黄昏压黑）、对准希尔维亚左靴影、壁柱环倒角与大理石台面 PBR。
18. **`chenglan_town`（R5 审 78 FAIL，大树体积植被已 BIG PASS！R6 尚未修改，直接按单改）**：
    - **P0-1**：`scenes/chenglan_town.js:1376-1431` 废除交叉纸片 `winBotanicalCrossGeo` 窗台/栏杆花箱，改 3D 立体花叶团 + `injectGrazingFadeFoliageShader`；
    - **P0-2**：`scenes/chenglan_town.js:3080-3136` 缩短肉饼摊招牌铁链至 `y <= 2.84m`（严禁戳穿红白遮阳篷顶）；
    - **P0-3**：`scenes/chenglan_town.js:5248-5279` 4 座桥灯卷草铁臂内收至 `<=0.085` 或加长悬臂至 `0.33`，彻底脱离铜宝塔帽 `>=4cm`；
    - **P0-4**：`props.js:1362` & `chenglan_town.js:5904` 收缩全部 7 艘叶舟舱底板/坐板不戳出绿叶船壳，东岸 4 号船缆桩东移避 3 号船头灯；
    - **P1**：左双头路灯移出左树冠、肉饼炉烟囱加弯头/防雨帽、去行道树细竖条垂帘、补灰岩台阶/驳岸 PBR、深埋水草底边、屋顶公会徽下移 `0.25m` 完整入画。
19. **`market`（R4 审 71 FAIL；R5 已改过部分文件，先核对已改项补齐剩余）**：
    - **P0-1/2/3**：沿街招牌前移 `z=-6.16` 脱离拱石穿模；`sign_bakery` 避开红枫树冠；`sign_apothecary` 重做外挑左支架（废除 `rotation.y=Math.PI`）；`crest_royal_capital` 下移至 `y≈6.85` 拱心石上方、`sign_pie_stall` 纳入主视野；
    - **P0-4**：`scenes/market.js:4628` 东侧红枫告别平直 `PlaneGeometry` 交叉纸片，改接 `H.createStylizedTree` / 体积植被引擎；
    - **P0-5**：全场景花盆/花槽废除波点纸帽与浮空绿塑料帘，改 3D 立体花簇与弧形垂藤；
    - **P1**：二楼花箱去 5 颗蓝圆锥、前景铁栏金矛避石墩、清晰化商会行情立牌并拉开 NPC 留白、补外拱线脚、NPC 补靴底影。
20. **`flowerhouse`（R4 审 74 FAIL；R5 尚未修改，直接按单改）**：
    - **P0-1**：右木长椅针织披毯沿法线外推 `>=0.04m`，波谷严禁内凹穿木条；
    - **P0-2**：前景白瓷铃兰花盆全部绿叶高拱过金边碗口（不刺穿白瓷外壁）、常春藤根埋入土中、扁平果冻苔藓换 3D 绒感苔丘；
    - **P0-3**：左右两端悬挂花篮调位避开左右顶部 HUD 与吊灯粗白杆；
    - **P0-4**：喷泉两侧古典大理石花瓶焊接 `LatheGeometry` `phi=0/2π` 法线并转 `Math.PI` 隐藏接缝（消灭正中阴阳劈半缝）；
    - **P0-5**：后排两坨 `foliage_pine` 迷彩塑料糊球与浮空松针碎片替换为立体开花灌木；
    - **P1**：吊灯下金环扩径 `+0.004m` 去 Z-fighting + 细铜吊杆、艾诺工作台茶碟避书页、蒸汽阀法兰贴壁、加固希尔维亚靴影。

### E 组：剩余 20 个 R2 场景（直接进入首次 R2 1080p 真机截屏 + 1:1 毒舌审图与迭代）— 20 场景
- **已提前完成 GPT 纹章/门牌/招牌/彩窗/去 `transmission` 升级（11 场景）**：
  `dining`、`training`、`cellar`、`library`、`water_class`、`ice_class`、`training_field`、`star_festival_plaza`（5 摊不重样 GPT 招牌）、`capital_belltower`、`road`、`dream_duel_arena`。
- **本身洁净可直接首拍（9 场景）**：
  `graveyard_manor`、`manor_escape_night`、`northwind_tavern`、`prologue_crosswalk`、`ice_canyon`、`wind_god_altar`、`ice_palace_mind`、`secret`、`requiem_basin`。
- **提示**：审这 20 个室外/庭院场景时，重点检查是否还有旧版手写 `PlaneGeometry` 树木/花箱绕过了 `world-helpers.js` 新体积植被引擎，发现即刻替换！

---

## 五、最终全站收口与交付验收门禁

1. **45 / 45 全部 `>= 88 PASS`、`0` P0、`0` 运行报错**；
2. 如有用户传回的网页端 `.glb` 模型，通过 `assets/world3d/models/` + `js/world3d/world-models.js` 热替换接入并复拍验证；
3. 重编与全量检查：
   - `node tools/build_world3d_file.mjs`
   - 45 场景 / 135 分层 Node 干跑（`45/45 PASS, nanCount === 0`）
   - `node tools/world3d/audit_all_45_scenes.mjs`
   - `novel_linter --strict`、`stage_linter --strict`（如存在）
   - `node desktop/scripts/prepare-dist.mjs --dry-run`
   - 无头 Chromium 验证 `file://` 离线协议加载无报错；
4. 更新展示总板并洁净提交推送至 `origin/feat/world3d-45-scenes`（`git status --short` 归零）。
