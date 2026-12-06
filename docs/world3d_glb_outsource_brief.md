# 《转生千金》World3D — 3A 英雄级 3D 资产外包任务书（网页端 `.glb` 回传规范）

> [!IMPORTANT]
> 本任务书可直接复制发给**网页端 3D 生成工具**（Tripo / Meshy / Hyper3D Rodin / 腾讯混元 3D 等）或**外包 3D 建模师**。
> 收到 `.glb` 文件后直接发回对话即可，程序端会通过纯离线 `GLTFLoader`（兼容 HTTP、`file://` 与独立 `.exe`）自动挂载到对应场景并统一校准光照、投影与交互！

---

## 一、全局硬性技术规格（务必发给网页端/建模师）

| 规范项 | 硬性要求 | 说明 |
| :--- | :--- | :--- |
| **输出格式** | **标准 `.glb`（glTF 2.0 Binary）** | 贴图**内嵌在 `.glb` 内部**，单文件即交付 |
| **压缩限制** | **禁用 Draco / KTX2 / Meshopt** | 本项目需 100% 纯离线零 WASM 支持 `file://` 与 Tauri `.exe` |
| **坐标系 & 朝向** | **Y-Up（Y 轴朝上），正面朝 `+Z`** | 标准 glTF 2.0 / Three.js 约定 |
| **单位与原点** | **1 单位 = 1 米**；原点 `(0,0,0)` 在**底部几何中心**（`minY = 0`） | 仅吊灯 `chandelier_*` 例外：原点在**顶部挂链端** |
| **PBR 材质** | `Metallic-Roughness` 完整贴图（`BaseColor` + `Normal` + `Roughness/Metallic`） | 贴图尺寸 `1024×1024` 或 `2048×2048`，严禁纯平塑料高光 |
| **面数与体积** | 大型家具/喷泉/树：`15,000 – 45,000 tris`（`<= 6 MB`）<br>中型道具/花钵/椅子：`6,000 – 20,000 tris`（`<= 3 MB`） | 兼顾 3A 雕刻细节与桌面端流畅帧率 |
| **统一美术画风** | **雪瓷白（`#F4F7FC`）+ 皇家蓝（`#1658EB`）+ 复古香槟金（`#D8B770`）+ 冰晶青** | 日系奇幻贵族 3A 质感（清爽精致、优雅工艺），**严禁废土生锈/暗黑污渍/文字乱码** |

---

## 二、Tier 1：第一批高优先级（8 个核心资产 · 视觉跃升最大）

> 建议优先生成这 **8 个**，即可直接覆盖你点名的**婴儿床、公主床、花藤月季、无片片树木、花钵绣球、骑士甲、巴洛克吊灯与三层喷泉**，一口气拉升 **25+ 个场景**的 3A 精度！

### 1. `crib_rococo_royal.glb` — 洛可可王室雕花婴儿摇篮床
- **用途**：`nursery`（育儿室 C 位核心道具）
- **目标尺寸**：宽 `1.45m` × 深 `0.85m` × 高 `1.15m`（不含高架华盖，华盖单独留给程序做实时飘动纱帘更自然；或含镂空金冠顶高 `1.95m`）
- **中文描述**：欧式洛可可 / 路易十六风格的贵族婴儿摇篮床。象牙雪瓷白雕花木框架配细腻复古香槟金描边，拱形床头与床尾带立体浮雕霜雪百合花冠和菱格拉扣珍珠白真丝软包；四周是车削宝瓶形古典细栏杆（非直棍）；床内铺有蓬松绗缝浅蓝与象牙白刺绣羽绒被、蕾丝花边抱枕和垂褶蕾丝花边床裙；底部为优雅的天鹅颈鎏金卷草雕刻弧形摇篮脚架。无文字、干净清雅的奇幻贵族审美。
- **英文 Prompt（直接粘贴到 Tripo / Meshy / Rodin）**：
  > `Ornate Rococo Louis XVI royal duke baby rocking cradle crib, snow-white carved porcelain-lacquered wood with delicate antique champagne-gold gilding, arched headboard and footboard with sculpted frost-lily floral crest and diamond-tufted pearl-white silk upholstery, finely turned classical baluster spindles, scalloped broderie anglaise lace bed skirt, plump quilted ivory and pale sapphire-blue embroidered silk duvet and ruffled lace pillows, gracefully carved gilded swan-scroll wooden rockers, Japanese fantasy aristocratic 3A game prop, PBR textures, clean topology, no text`

### 2. `hydrangea_urn_porcelain.glb` — 雪瓷雕花高脚花钵与立体绣球花丛
- **用途**：`garden` / `flowerhouse` / `hallway` / `balcony` / `academy_gate`（15+ 场景高频复用）
- **目标尺寸**：宽 `0.78m` × 深 `0.78m` × 高 `1.05m`
- **中文描述**：古典巴洛克雪瓷白浮雕高脚大理石花钵，杯身饰有淡金花环与凹槽雕纹，钵口盛放饱满立体的淡粉蓝、丁香紫与象牙白多瓣绣球花球，四周自然垂落带有细腻叶脉的深翠常春藤叶片（彻底告别纸片碎纸屑感）。
- **英文 Prompt**：
  > `Classical carved snow-white porcelain marble fluted garden urn pedestal with subtle antique gold wreath relief, overflowing with lush volumetric multi-petal powder-blue, soft lavender, and ivory hydrangea flower clusters and rich sculpted veined emerald ivy leaves spilling organically over the rim, zero flat paper cards, high-craft Japanese fantasy 3A game asset, PBR materials, no text`

### 3. `rose_bush_moonwhite.glb` — 立体多瓣月光白玫瑰与常春藤花丛
- **用途**：`balcony` / `garden` / `flowerhouse`（彻底替代棉花团与片片灌木）
- **目标尺寸**：宽 `1.20m` × 深 `1.00m` × 高 `1.10m`
- **中文描述**：精致立体雕塑感月光白玫瑰与常春藤攀援花丛，每朵白玫瑰均有清晰分层微卷花瓣、暖金色花蕊与含苞花蕾，枝干自然弯曲缠绕，深翠绿与雾灰绿锯齿月季叶立体舒展，绝非球团或纸片。
- **英文 Prompt**：
  > `Sculpted botanical climbing white moon-rose and ivy bush cluster, delicate multi-layered curled ivory-white rose blossoms with warm champagne-gold stamens and rosebuds, organic twisting woody vine stems and rich layered veined deep-emerald rose and ivy leaves, lush volumetric silhouette with no flat cards and no cotton-ball spheres, 3A fantasy game foliage asset, PBR textures`

### 4. `tree_fantasy_sakura.glb` — 3A 日系奇幻立体樱花树（零片片）
- **用途**：`garden` / `memorial` / `jikan` / `town` / `academy_gate`（10+ 室外核心树）
- **目标尺寸**：宽 `4.20m` × 深 `4.20m` × 高 `5.00m`
- **中文描述**：顶级日系奇幻 3A 风格（类似原神/高质量动森/吉卜力 3A 建模）立体古樱树：树干盘根错节、纹理细腻带微苔藓，优雅分叉伸展，树冠由饱满柔和的分层粉白樱花云团立体花簇构成（有机体积感，绝对不要交叉纸片），色彩明亮晶莹。
- **英文 Prompt**：
  > `AAA stylized Japanese fantasy ancient cherry blossom sakura tree, sculpted gnarled dark-silver bark trunk with spreading roots and graceful twisting branches, lush volumetric layered soft-pink and snow-white blossom canopy clusters with soft organic cloud-like sculptural floral massing, no flat intersecting planes, bright serene daylight fantasy art direction, clean game-ready PBR asset`

### 5. `tree_fantasy_oak_lush.glb` — 3A 日系奇幻立体常绿橡树（零片片）
- **用途**：`garden` / `town` / `market` / `road` / `academy_gate` / `chenglan_town`（20+ 室外场景复用！）
- **目标尺寸**：宽 `4.40m` × 深 `4.40m` × 高 `5.40m`
- **中文描述**：与樱花树同款顶级日系奇幻 3A 工艺的阔叶庭院古橡树，深暖棕树皮与盘根，分枝错落自然，树冠为饱满立体的翡翠绿、青苔绿与日光嫩绿分层雕塑叶团，通透而厚实，绝无硬直纸片感。
- **英文 Prompt**：
  > `AAA stylized Japanese fantasy noble courtyard oak tree, finely sculpted warm-brown fissured bark trunk with gnarled roots and graceful arching branches, rich volumetric layered sculptural foliage clouds in vibrant emerald, sage, and sunlit chartreuse green, organic lush botanical silhouette without flat intersecting paper cards, game-ready PBR asset`

### 6. `knight_armor_vesteria.glb` — 维斯特利亚公爵府仪式骑士全身甲
- **用途**：`hallway`（公爵府长廊 C 位护卫）/ `training` / `auditorium` / `castle`
- **目标尺寸**：宽 `0.85m` × 深 `0.65m` × 高 `2.05m`
- **中文描述**：16 世纪博物馆级欧洲贵族哥特式雕纹仪式全身板甲，银白拉丝精钢配精致香槟金滚边与霜雪百合纹饰，头盔面甲轮廓优雅，双手握住竖直拄地的细长礼仪银剑，稳立于八角雪瓷大理石雕花底座上。
- **英文 Prompt**：
  > `Museum-grade 16th century aristocratic Gothic ceremonial full plate knight armor standing proudly on an octagonal white marble plinth, polished silver-steel fluted armor with refined antique champagne-gold filigree trim and frost-lily chest motif, sculpted armet helmet and articulated pauldrons, gauntleted hands resting on the pommel of a vertical ceremonial silver longsword, 3A fantasy palace prop, PBR metallic-roughness, no text`

### 7. `chandelier_crystal_baroque.glb` — 巴洛克古铜与冰晶大吊灯
- **用途**：`hallway` / `auditorium` / `parlor` / `ownroom` / `chapel` / `cafeteria` / `dining` / `library`（**15+ 室内场景复用王！**）
- **目标尺寸**：宽 `1.80m` × 深 `1.80m` × 高 `1.65m`（**原点在顶部吊链最高点 `(0, 0, 0)`，灯体向下垂至 `y = -1.65m`**）
- **中文描述**：奢华欧洲贵族双层巴洛克古铜水晶大吊灯，复古做旧香槟黄铜卷草灯臂、精细垂挂的多面切割淡冰蓝透明水晶棱柱挂坠与垂珠串、顶部雕花皇冠吊环与象牙白蜡烛杯，典雅清透不显廉价塑料。
- **英文 Prompt**：
  > `Grand aristocratic European Baroque two-tier gilded antique-brass and faceted ice-crystal chandelier, ornate scrolling acanthus brass arms, delicate hanging prism crystal teardrops and crystal bead swags, ivory wax candles in fluted brass bobeches, sculpted coronet crown canopy at top, bright snow-porcelain palace fantasy aesthetic, clean PBR metallic and crystal specular materials, pivot at top chain mount`

### 8. `fountain_porcelain_tier3.glb` — 雪瓷三层雕花庭院喷泉
- **用途**：`garden` / `flowerhouse` / `academy_gate` / `star_festival_plaza`
- **目标尺寸**：宽 `2.80m` × 深 `2.80m` × 高 `2.45m`（不含动态水流，水流由程序着色器叠加）
- **中文描述**：精致的文艺复兴/巴洛克三层雪瓷白大理石庭院喷泉，八角宽边雕花下水池、精雕贝壳波浪沿中层与顶层水盘、饰以淡金霜雪百合浮雕与狮子/天鹅吐水口，顶部为精雕冰晶莲苞宝顶。
- **英文 Prompt**：
  > `Ornate three-tier Renaissance carved snow-white Carrara marble palace garden fountain, octagonal molded lower basin wall with subtle champagne-gold frost-lily reliefs, sculpted scalloped shell upper tiers supported by fluted acanthus balusters, topped with a delicate crystal-lotus finial, dry stone structure without opaque water mesh, 3A Japanese fantasy palace asset, PBR stone and gold textures`

---

## 三、Tier 2：第二批高复用加分资产（6 个 · 按需随时补做）

| 文件名 | 名称 | 尺寸（W×D×H） | 复用场景 | 英文直接粘贴 Prompt |
| :--- | :--- | :---: | :--- | :--- |
| `canopy_bed_princess.glb` | 贵族四柱雪瓷公主华盖床 | `2.50×2.25×3.25m` | `ownroom` / 寝宫 | `Aristocratic four-poster princess canopy bed in carved snow-white ivory wood with champagne-gold finials, royal sapphire-blue velvet tied curtains with gold tassels, diamond-tufted velvet headboard, plump quilted ivory and pale-blue lace bedding, 3A fantasy bedroom centerpiece, PBR` |
| `chair_gothic_ceremonial.glb` | 哥特礼仪高背胡桃木丝绒椅 | `0.72×0.72×1.35m` | `auditorium` / `dining` / `parlor` / `study` | `Ornate European Gothic aristocratic high-back ceremonial armchair, dark carved walnut wood with turned legs, gilded crest finial, and royal sapphire-blue tufted velvet seat and backrest, 3A palace furniture prop, PBR` |
| `orrery_brass_celestial.glb` | 复古黄铜雕花浑天仪 | `0.85×0.85×1.45m` | `auditorium` / `balcony` / `study` / `clocktower` / `academy_cloister` | `Intricate antique engraved brass celestial armillary sphere and planetary orrery with glowing ice-blue crystal sun core, mounted on a turned mahogany and carved white marble pedestal, 3A fantasy magic academy prop, PBR` |
| `telescope_brass_tripod.glb` | 古铜天文望远镜与红木三脚架 | `1.10×1.10×1.65m` | `balcony` / `clocktower` / `star_festival_plaza` | `Antique engraved brass refracting astronomical telescope with finder scope and filigree focusing knobs, mounted on an ornate carved mahogany and brass-ferrule wooden tripod, 3A aristocratic fantasy observatory prop, PBR` |
| `streetlamp_gothic_royal.glb` | 皇家锻铁哥特雕花街灯柱 | `0.65×0.65×3.40m` | 全站 25+ 室外场景 | `Ornate European royal Gothic wrought-iron and antique-brass streetlamp post, fluted octagonal plinth base, graceful filigree scroll brackets, and hexagonal lantern cage with warm frosted glass panes, 3A fantasy town prop, PBR` |
| `plush_snow_fox.glb` | 手工丝绒小白狐玩偶 | `0.38×0.48×0.36m` | `nursery` / `ownroom` | `Adorable handcrafted velvety snow-white baby fox plushie toy sitting sweetly with a big fluffy sculpted tail, sparkling sapphire-blue embroidered eyes, and a tiny royal-blue silk ribbon bow around its neck, soft fabric PBR, 3A cozy fantasy prop` |

---

## 四、回传与接入约定

1. **怎么回传给我**：网页端导出 `.glb` 后，直接把文件拖进对话框发给我（一次发 1 个、3 个或整批都行），文件按上面表格命名（没改名也没关系，告诉我对应编号就行）。
2. **收到后我会做什么**：
   - 检查面数/贴图/朝向/原点并统一归一化存入 `assets/world3d/models/`；
   - 接入纯离线无 WASM 的 `js/world3d/world-models.js` 加载器（自动兼容 HTTP、`file://` 与独立 `.exe` 打包白名单）；
   - 替换目标场景里对应的程序化模型、校准雪瓷高对比光影/投影/接触阴影与 `[E]` 交互，然后直接进 1080p 真机截屏 + 毒舌 1:1 审图验收！
3. **当前并行不阻塞**：在你去网页端生成 `.glb` 的同时，后台 `/goal` 仍会继续把 45 个场景全速推进，你随时传回任意 `.glb`，我立刻无缝热替换升级！
