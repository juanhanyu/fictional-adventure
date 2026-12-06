/**
 * world-map-registry.js
 * Single Source of Truth for ALL 45 Ultra-Detailed HD-2D 3D Scenes of
 * 《转生千金～到了异世界就要悠闲地生活》
 *
 * Covers all 31 existing LOCS + 14 previously unbuilt iconic novel/story scenes.
 * Every portal connection is strictly bidirectional and verified by validateWorldGraph().
 */

export const WORLD_REGIONS = Object.freeze([
  { id: 'manor', name: '维斯特利亚公爵府', en: 'Vesteria Manor', accent: '#60a5fa' },
  { id: 'territory', name: '领地与王都', en: 'Territory & Capital', accent: '#f59e0b' },
  { id: 'academy', name: '圣阿斯拉魔法大学', en: 'Saint Asra Academy', accent: '#38bdf8' },
  { id: 'journey', name: '澄岚与北境旅途', en: 'Chenglan & Northern Road', accent: '#34d399' },
  { id: 'finale', name: '极北赫兰与秘境终章', en: 'Hulan Frontier & Mindscape', accent: '#a78bfa' },
]);

/**
 * Complete 45-scene registry.
 * Each entry defines:
 *   id, name, subtitle, region, squad, isInterior, defaultTime, defaultWeather,
 *   leafType, bgm, bgClasses (maps game.js bg-img-* to this 3D scene),
 *   locIds (maps game.js LOCS id to this 3D scene),
 *   connections: [ { to, label, side: 'left'|'right'|'center'|'back'|'front' } ]
 */
export const WORLD_SCENES = Object.freeze({
  // =========================================================================
  // SQUAD 1: 公爵府 · 生活西翼 (5 scenes)
  // =========================================================================
  nursery: {
    id: 'nursery',
    name: '公爵府 · 育婴室',
    subtitle: '柔软纱帐、暖阳窗棂与初生之梦',
    region: 'manor',
    squad: 1,
    isInterior: true,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'petal',
    bgm: 'peaceful1',
    locIds: ['nursery'],
    bgClasses: ['bg-img-nursery'],
    connections: [
      { to: 'hallway', label: '推门步入公爵府长廊', side: 'right' },
      { to: 'parlor', label: '经暖廊前往起居室', side: 'left' },
    ],
  },
  ownroom: {
    id: 'ownroom',
    name: '公爵府 · 希尔维亚的房间',
    subtitle: '冰蓝垂幔、霜花梳妆镜与静谧书桌',
    region: 'manor',
    squad: 1,
    isInterior: true,
    defaultTime: 'dusk',
    defaultWeather: 'clear',
    leafType: 'snow',
    bgm: 'peaceful1',
    locIds: ['ownroom'],
    bgClasses: ['bg-img-ownroom', 'bg-img-manor-ownroom-night'],
    connections: [
      { to: 'hallway', label: '推门步入公爵府长廊', side: 'right' },
      { to: 'parlor', label: '前往三姐妹起居室', side: 'left' },
      { to: 'ice_palace_mind', label: '凝视霜花镜·沉入冰晶宫殿', side: 'center' },
    ],
  },
  hallway: {
    id: 'hallway',
    name: '公爵府 · 祖先画廊长廊',
    subtitle: '高挑拱廊、家族油画与绯红长毯',
    region: 'manor',
    squad: 1,
    isInterior: true,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'ember',
    bgm: 'peaceful1',
    locIds: ['hallway'],
    bgClasses: ['bg-img-hallway', 'bg-img-manor-hallway-fire-night'],
    connections: [
      { to: 'nursery', label: '进入育婴室', side: 'left' },
      { to: 'ownroom', label: '回到自己的房间', side: 'left' },
      { to: 'parlor', label: '步入起居室', side: 'left' },
      { to: 'study', label: '步入公爵府图书室', side: 'back' },
      { to: 'balcony', label: '推开雕花门前往露台', side: 'back' },
      { to: 'garden', label: '步出中庭通往公爵府花园', side: 'center' },
      { to: 'chapel', label: '步入家族小礼拜堂', side: 'center' },
      { to: 'training', label: '穿廊前往练武场', side: 'right' },
      { to: 'dining', label: '步入公爵府餐厅', side: 'right' },
      { to: 'kitchen', label: '步向后廊厨房', side: 'right' },
      { to: 'cellar', label: '沿石阶下往地下酒窖', side: 'right' },
    ],
  },
  parlor: {
    id: 'parlor',
    name: '公爵府 · 阳光起居室',
    subtitle: '壁炉红茶、三姐妹沙发与鎏金暖光',
    region: 'manor',
    squad: 1,
    isInterior: true,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'petal',
    bgm: 'peaceful2',
    locIds: ['parlor'],
    bgClasses: ['bg-img-parlor'],
    connections: [
      { to: 'hallway', label: '返回公爵府长廊', side: 'left' },
      { to: 'nursery', label: '前往育婴室', side: 'left' },
      { to: 'ownroom', label: '前往希尔维亚的房间', side: 'left' },
      { to: 'garden', label: '推开落地窗步入花园', side: 'center' },
      { to: 'dining', label: '步入餐厅', side: 'right' },
    ],
  },
  dining: {
    id: 'dining',
    name: '公爵府 · 贵族宴会餐厅',
    subtitle: '水晶吊灯、银质烛台与长桌茶宴',
    region: 'manor',
    squad: 1,
    isInterior: true,
    defaultTime: 'dusk',
    defaultWeather: 'clear',
    leafType: 'petal',
    bgm: 'cheerful2',
    locIds: ['dining'],
    bgClasses: ['bg-img-dining'],
    connections: [
      { to: 'parlor', label: '返回起居室', side: 'left' },
      { to: 'hallway', label: '步入公爵府长廊', side: 'left' },
      { to: 'garden', label: '经侧门前往花园', side: 'center' },
      { to: 'kitchen', label: '推开配餐门进入厨房', side: 'right' },
    ],
  },

  // =========================================================================
  // SQUAD 2: 公爵府 · 书香与秘境翼 (5 scenes)
  // =========================================================================
  kitchen: {
    id: 'kitchen',
    name: '公爵府 · 暖炉大厨房',
    subtitle: '砖砌烤炉、铜锅列阵与焦糖麦香',
    region: 'manor',
    squad: 2,
    isInterior: true,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'ember',
    bgm: 'cheerful2',
    locIds: ['kitchen'],
    bgClasses: ['bg-img-kitchen'],
    connections: [
      { to: 'dining', label: '端盘前往餐厅', side: 'left' },
      { to: 'hallway', label: '经后廊返回长廊', side: 'left' },
      { to: 'cellar', label: '推开地窖木门下往酒窖', side: 'right' },
    ],
  },
  study: {
    id: 'study',
    name: '公爵府 · 三千册图书室',
    subtitle: '双层挑高橡木书墙、滑动木梯与天球仪',
    region: 'manor',
    squad: 2,
    isInterior: true,
    defaultTime: 'dusk',
    defaultWeather: 'clear',
    leafType: 'petal',
    bgm: 'peaceful2',
    locIds: ['study'],
    bgClasses: ['bg-img-study'],
    connections: [
      { to: 'hallway', label: '推门返回公爵府长廊', side: 'left' },
      { to: 'ice_palace_mind', label: '触碰霜纹典籍·进入冰晶宫殿', side: 'center' },
      { to: 'balcony', label: '推开高窗门前往星夜露台', side: 'right' },
    ],
  },
  balcony: {
    id: 'balcony',
    name: '公爵府 · 星夜观景露台',
    subtitle: '雕花石栏、黄铜望远镜与夜风星藤',
    region: 'manor',
    squad: 2,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'clear',
    leafType: 'petal',
    bgm: 'relax2',
    locIds: ['balcony'],
    bgClasses: ['bg-img-balcony'],
    connections: [
      { to: 'hallway', label: '步回公爵府长廊', side: 'left' },
      { to: 'study', label: '返回公爵府图书室', side: 'right' },
    ],
  },
  chapel: {
    id: 'chapel',
    name: '公爵府 · 冰蓝彩窗小礼拜堂',
    subtitle: '哥特尖拱、丁达尔圣光、玫瑰彩窗与管风琴',
    region: 'manor',
    squad: 2,
    isInterior: true,
    defaultTime: 'dusk',
    defaultWeather: 'clear',
    leafType: 'petal',
    bgm: 'sacred2',
    locIds: ['chapel'],
    bgClasses: ['bg-img-chapel'],
    connections: [
      { to: 'hallway', label: '步出圣坛返回长廊', side: 'left' },
      { to: 'garden', label: '推开彩窗侧门步入花园', side: 'right' },
    ],
  },
  cellar: {
    id: 'cellar',
    name: '公爵府 · 拱窟地下酒窖',
    subtitle: '阴凉石拱、百年橡木酒桶与第三排松动砖墙',
    region: 'manor',
    squad: 2,
    isInterior: true,
    defaultTime: 'night',
    defaultWeather: 'fog',
    leafType: 'crystal',
    bgm: 'upset',
    locIds: ['cellar'],
    bgClasses: ['bg-img-cellar'],
    connections: [
      { to: 'kitchen', label: '沿石阶返回厨房', side: 'left' },
      { to: 'hallway', label: '经暗阶返回长廊', side: 'left' },
      { to: 'secret', label: '推开第三排暗砖·进入密道', side: 'right' },
    ],
  },

  // =========================================================================
  // SQUAD 3: 公爵府 · 庭院与暗线 (5 scenes)
  // =========================================================================
  garden: {
    id: 'garden',
    name: '公爵府 · 雪瓷玫瑰花园',
    subtitle: '白石喷泉、风铃草花圃与绯红月季拱廊',
    region: 'manor',
    squad: 3,
    isInterior: false,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'petal',
    bgm: 'cheerful2',
    locIds: ['garden'],
    bgClasses: ['bg-img-garden'],
    connections: [
      { to: 'hallway', label: '回府·公爵府长廊', side: 'left' },
      { to: 'parlor', label: '经落地门回起居室', side: 'left' },
      { to: 'chapel', label: '步入家族小礼拜堂', side: 'back' },
      { to: 'dining', label: '经侧门回餐厅', side: 'left' },
      { to: 'training', label: '步向东侧练武场', side: 'right' },
      { to: 'town', label: '穿过铁艺府门·前往利维莫尔镇', side: 'right' },
    ],
  },
  training: {
    id: 'training',
    name: '公爵府 · 砂地练武场',
    subtitle: '白沙靶场、木剑架、冰水试炼墩与风旗',
    region: 'manor',
    squad: 3,
    isInterior: false,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'maple',
    bgm: 'peaceful2',
    locIds: ['training'],
    bgClasses: ['bg-img-training'],
    connections: [
      { to: 'hallway', label: '返回公爵府长廊', side: 'left' },
      { to: 'garden', label: '前往公爵府花园', side: 'left' },
      { to: 'dream_duel_arena', label: '凝神入梦·虚拟决斗场', side: 'right' },
    ],
  },
  secret: {
    id: 'secret',
    name: '公爵府 · 地下秘道与暗河',
    subtitle: '幽蓝魔晶火把、初代公爵铭文与逃亡暗河石桥',
    region: 'manor',
    squad: 3,
    isInterior: true,
    defaultTime: 'night',
    defaultWeather: 'fog',
    leafType: 'crystal',
    bgm: 'suspense1',
    locIds: ['secret'],
    bgClasses: ['bg-img-manor-secret-passage-night'],
    connections: [
      { to: 'cellar', label: '退回地下酒窖', side: 'left' },
      { to: 'manor_escape_night', label: '推开暗门出口·踏入雪夜后径', side: 'right' },
    ],
  },
  manor_escape_night: {
    id: 'manor_escape_night',
    name: '转折点 · 逃亡雪夜与火光庄园',
    subtitle: '寒雪松林、远方火映夜空的公爵府与孤旅雪辙',
    region: 'manor',
    squad: 3,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'rain_leaves',
    leafType: 'snow',
    bgm: 'sad1',
    locIds: ['manor_escape_night'],
    bgClasses: ['bg-img-manor-escape-snow-night'],
    connections: [
      { to: 'secret', label: '折返密道石门', side: 'left' },
      { to: 'graveyard_manor', label: '绕行西林引水渠与墓园', side: 'center' },
      { to: 'road', label: '踏上北境官道远行', side: 'right' },
    ],
  },
  graveyard_manor: {
    id: 'graveyard_manor',
    name: '白昼里的夜 · 西林引水渠与公爵墓园',
    subtitle: '雾锁水渠石桥、古老石碑与静谧寒鸦线索',
    region: 'manor',
    squad: 3,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'fog',
    leafType: 'maple',
    bgm: 'suspense1',
    locIds: ['graveyard_manor'],
    bgClasses: ['bg-img-forest'],
    connections: [
      { to: 'town', label: '返回利维莫尔镇', side: 'left' },
      { to: 'manor_escape_night', label: '穿雪林通往庄园后径', side: 'center' },
      { to: 'road', label: '沿西林道汇入官道', side: 'right' },
    ],
  },

  // =========================================================================
  // SQUAD 4: 领地与王都 (5 scenes)
  // =========================================================================
  town: {
    id: 'town',
    name: '利维莫尔镇 · 哥特滨水主街',
    subtitle: '石拱桥、钟楼喷泉广场、红蓝枫树与魔导甜点摊',
    region: 'territory',
    squad: 4,
    isInterior: false,
    defaultTime: 'dusk',
    defaultWeather: 'rain_leaves',
    leafType: 'maple',
    bgm: 'cheerful1',
    locIds: ['town'],
    bgClasses: ['bg-img-town'],
    connections: [
      { to: 'garden', label: '沿林荫道返回公爵府花园', side: 'left' },
      { to: 'graveyard_manor', label: '前往西郊引水渠与墓园', side: 'left' },
      { to: 'road', label: '出镇踏上远行官道', side: 'center' },
      { to: 'beach', label: '前往东境海滨别墅与月虹海崖', side: 'right' },
    ],
  },
  beach: {
    id: 'beach',
    name: '领地海崖 · 海滨别墅与月虹灯塔',
    subtitle: '白石露台、海蚀悬崖野花草甸、月光海道与旋转灯塔',
    region: 'territory',
    squad: 4,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'clear',
    leafType: 'petal',
    bgm: 'romantic',
    locIds: ['beach'],
    bgClasses: ['bg-img-beach'],
    connections: [
      { to: 'town', label: '沿滨海步道返回利维莫尔镇', side: 'left' },
    ],
  },
  market: {
    id: 'market',
    name: '王都 · 中央魔导材料市场',
    subtitle: '穹顶拱廊商街、魔晶药剂摊位与星辉喷泉',
    region: 'territory',
    squad: 4,
    isInterior: false,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'maple',
    bgm: 'cheerful1',
    locIds: ['market'],
    bgClasses: ['bg-img-market'],
    connections: [
      { to: 'road', label: '出王都城门前往官道', side: 'left' },
      { to: 'capital_belltower', label: '步入旧城区钟楼雨巷', side: 'left' },
      { to: 'star_festival_plaza', label: '前往星辰祭夜市广场', side: 'center' },
      { to: 'academy_gate', label: '沿大道前往圣阿斯拉学院正门', side: 'right' },
    ],
  },
  capital_belltower: {
    id: 'capital_belltower',
    name: '王都 · 旧钟楼与雨夜暗巷',
    subtitle: '青石雨洼倒影、哥特旧钟楼尖顶与暖黄瓦斯路灯',
    region: 'territory',
    squad: 4,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'drizzle',
    leafType: 'maple',
    bgm: 'relax2',
    locIds: ['capital_belltower'],
    bgClasses: ['bg-img-capital-old-belltower-night', 'bg-img-capital-old-lane-rain-night'],
    connections: [
      { to: 'market', label: '返回王都中央材料市场', side: 'left' },
      { to: 'star_festival_plaza', label: '穿出雨巷前往星辰祭广场', side: 'center' },
      { to: 'academy_gate', label: '前往学院正门广场', side: 'right' },
    ],
  },
  star_festival_plaza: {
    id: 'star_festival_plaza',
    name: '王都 · 星辰祭夜市广场',
    subtitle: '漫天祈愿星灯、节庆烟花、夜市甜摊与浮空魔导飞舟台',
    region: 'territory',
    squad: 4,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'clear',
    leafType: 'firefly',
    bgm: 'relax2',
    locIds: ['star_festival_plaza'],
    bgClasses: ['bg-img-star-festival'],
    connections: [
      { to: 'market', label: '步往材料市场主街', side: 'left' },
      { to: 'capital_belltower', label: '走入王都旧钟楼雨巷', side: 'left' },
      { to: 'academy_gate', label: '前往圣阿斯拉学院正门', side: 'right' },
      { to: 'auditorium', label: '踏上红毯步入学院大礼堂', side: 'right' },
    ],
  },

  // =========================================================================
  // SQUAD 5: 圣阿斯拉魔法大学 · 核心枢纽 (5 scenes)
  // =========================================================================
  academy_gate: {
    id: 'academy_gate',
    name: '圣阿斯拉 · 学院正门雪庭广场',
    subtitle: '铁艺纹章大门、狮鹫雪瓷雕像、冰晶喷泉与雪松大道',
    region: 'academy',
    squad: 5,
    isInterior: false,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'snow',
    bgm: 'academy1',
    locIds: ['academy_gate'],
    bgClasses: ['bg-img-academy-gate-court', 'bg-img-uni'],
    connections: [
      { to: 'market', label: '出校门前往王都材料市场', side: 'left' },
      { to: 'capital_belltower', label: '通往王都旧钟楼雨巷', side: 'left' },
      { to: 'star_festival_plaza', label: '步向星辰祭夜市广场', side: 'left' },
      { to: 'auditorium', label: '步入正面皇家大礼堂', side: 'center' },
      { to: 'academy_cloister', label: '穿拱门步入学院教学回廊', side: 'right' },
    ],
  },
  academy_cloister: {
    id: 'academy_cloister',
    name: '圣阿斯拉 · 哥特教学回廊',
    subtitle: '光影斜切的石拱连廊、冰蓝纹章挂旗与冬阳花箱',
    region: 'academy',
    squad: 5,
    isInterior: true,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'petal',
    bgm: 'academy2',
    locIds: ['academy_cloister'],
    bgClasses: ['bg-img-academy-teaching-cloister'],
    connections: [
      { to: 'academy_gate', label: '走出回廊前往学院正门', side: 'left' },
      { to: 'auditorium', label: '前往学院大礼堂', side: 'left' },
      { to: 'dorm', label: '前往东区宿舍 312号', side: 'center' },
      { to: 'water_class', label: '进入水系教室', side: 'center' },
      { to: 'ice_class', label: '进入冰系教室', side: 'center' },
      { to: 'library', label: '步入学院星穹图书馆', side: 'right' },
      { to: 'cafeteria', label: '步入学院食堂', side: 'right' },
    ],
  },
  dorm: {
    id: 'dorm',
    name: '圣阿斯拉 · 东区宿舍 312号',
    subtitle: '木石暖灯寝室、双人书桌、热茶与雪景飘窗',
    region: 'academy',
    squad: 5,
    isInterior: true,
    defaultTime: 'night',
    defaultWeather: 'clear',
    leafType: 'snow',
    bgm: 'relax1',
    locIds: ['dorm'],
    bgClasses: ['bg-img-dorm'],
    connections: [
      { to: 'academy_cloister', label: '出门返回学院教学回廊', side: 'left' },
      { to: 'library', label: '前往学院图书馆', side: 'left' },
      { to: 'dream_duel_arena', label: '在书桌凝神·进入梦境决斗场', side: 'center' },
      { to: 'cafeteria', label: '下楼前往学院食堂', side: 'right' },
      { to: 'training_field', label: '前往学院训练场', side: 'right' },
    ],
  },
  auditorium: {
    id: 'auditorium',
    name: '圣阿斯拉 · 皇家星穹大礼堂',
    subtitle: '千座阶梯礼堂、星辰彩窗、巨型魔晶吊灯与仪式讲坛',
    region: 'academy',
    squad: 5,
    isInterior: true,
    defaultTime: 'dusk',
    defaultWeather: 'clear',
    leafType: 'crystal',
    bgm: 'sacred1',
    locIds: ['auditorium'],
    bgClasses: ['bg-img-auditorium'],
    connections: [
      { to: 'academy_gate', label: '步出正门广场', side: 'left' },
      { to: 'star_festival_plaza', label: '通往星辰祭广场', side: 'left' },
      { to: 'academy_cloister', label: '穿侧廊进入教学回廊', side: 'right' },
    ],
  },
  cafeteria: {
    id: 'cafeteria',
    name: '圣阿斯拉 · 学院长厅食堂',
    subtitle: '彩窗长桌、布丁圣地甜品吧台与巴依异国香料锅',
    region: 'academy',
    squad: 5,
    isInterior: true,
    defaultTime: 'dusk',
    defaultWeather: 'clear',
    leafType: 'petal',
    bgm: 'cheerful1',
    locIds: ['cafeteria'],
    bgClasses: ['bg-img-cafeteria'],
    connections: [
      { to: 'academy_cloister', label: '返回教学回廊', side: 'left' },
      { to: 'dorm', label: '回东区宿舍 312号', side: 'left' },
      { to: 'library', label: '前往学院图书馆', side: 'center' },
      { to: 'training_field', label: '步出东门前往训练场', side: 'right' },
    ],
  },

  // =========================================================================
  // SQUAD 6: 圣阿斯拉魔法大学 · 学研殿堂 (5 scenes)
  // =========================================================================
  water_class: {
    id: 'water_class',
    name: '圣阿斯拉 · 水系魔导教室',
    subtitle: '安娜·贝尔导师的阶梯讲堂、悬浮水球与折射波光',
    region: 'academy',
    squad: 6,
    isInterior: true,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'crystal',
    bgm: 'academy1',
    locIds: ['water_class'],
    bgClasses: ['bg-img-classroom'],
    connections: [
      { to: 'academy_cloister', label: '走出教室返回教学回廊', side: 'left' },
      { to: 'library', label: '步向学院图书馆', side: 'center' },
      { to: 'ice_class', label: '穿过连门前往冰系教室', side: 'right' },
    ],
  },
  ice_class: {
    id: 'ice_class',
    name: '圣阿斯拉 · 冰系八座静室',
    subtitle: '只有八个座位的澄蓝霜窗小教室、寒晶棱镜与艾诺讲台',
    region: 'academy',
    squad: 6,
    isInterior: true,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'snow',
    bgm: 'academy1',
    locIds: ['ice_class'],
    bgClasses: ['bg-img-ice-classroom'],
    connections: [
      { to: 'water_class', label: '回到水系教室', side: 'left' },
      { to: 'academy_cloister', label: '返回教学回廊', side: 'left' },
      { to: 'ice_palace_mind', label: '透过寒冰棱镜·映入冰晶宫殿', side: 'center' },
      { to: 'flowerhouse', label: '步出侧门前往校园花坊', side: 'right' },
    ],
  },
  library: {
    id: 'library',
    name: '圣阿斯拉 · 星穹藏书图书馆',
    subtitle: '穹顶万卷书海、旋转螺旋铁梯与靠墙双人据点桌',
    region: 'academy',
    squad: 6,
    isInterior: true,
    defaultTime: 'dusk',
    defaultWeather: 'clear',
    leafType: 'crystal',
    bgm: 'academy2',
    locIds: ['library'],
    bgClasses: ['bg-img-library'],
    connections: [
      { to: 'academy_cloister', label: '返回教学回廊', side: 'left' },
      { to: 'dorm', label: '返回东区宿舍', side: 'left' },
      { to: 'water_class', label: '前往水系教室', side: 'left' },
      { to: 'cafeteria', label: '前往学院食堂', side: 'center' },
      { to: 'clocktower', label: '沿螺旋梯登上钟塔顶层', side: 'right' },
      { to: 'memorial', label: '经后园小门步入纪念林', side: 'right' },
    ],
  },
  clocktower: {
    id: 'clocktower',
    name: '圣阿斯拉 · 钟塔顶层观风台',
    subtitle: '巨型黄铜齿轮钟盘、凛冽高空风与晒太阳的橘猫',
    region: 'academy',
    squad: 6,
    isInterior: false,
    defaultTime: 'dusk',
    defaultWeather: 'clear',
    leafType: 'crystal',
    bgm: 'academy1',
    locIds: ['clocktower'],
    bgClasses: ['bg-img-clocktower'],
    connections: [
      { to: 'library', label: '沿螺旋铁梯下楼回图书馆', side: 'left' },
    ],
  },
  flowerhouse: {
    id: 'flowerhouse',
    name: '圣阿斯拉 · 北极铃兰温室花坊',
    subtitle: '铁艺玻璃穹顶、莹白冷光北极铃兰圃与雾化喷泉',
    region: 'academy',
    squad: 6,
    isInterior: true,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'petal',
    bgm: 'relax2',
    locIds: ['flowerhouse'],
    bgClasses: ['bg-img-flowerhouse'],
    connections: [
      { to: 'ice_class', label: '返回冰系教室', side: 'left' },
      { to: 'memorial', label: '推开温室后门步入纪念林', side: 'right' },
    ],
  },

  // =========================================================================
  // SQUAD 7: 魔法大学林苑与意识秘境 (5 scenes)
  // =========================================================================
  training_field: {
    id: 'training_field',
    name: '圣阿斯拉 · 结界演武训练场',
    subtitle: '魔纹砂场、霜晶演武石柱、风系靶标与雪景阶梯看台',
    region: 'academy',
    squad: 7,
    isInterior: false,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'snow',
    bgm: 'duel2',
    locIds: ['training_field'],
    bgClasses: ['bg-img-training-field'],
    connections: [
      { to: 'dorm', label: '回东区宿舍', side: 'left' },
      { to: 'cafeteria', label: '前往学院食堂', side: 'left' },
      { to: 'dream_duel_arena', label: '激活演武晶碑·进入虚拟决斗场', side: 'center' },
      { to: 'memorial', label: '沿林道步入纪念林', side: 'right' },
    ],
  },
  memorial: {
    id: 'memorial',
    name: '圣阿斯拉 · 毕业生纪念林',
    subtitle: '白桦与红枫幽径、三姐妹并肩之树、石灯木桥与萤火池',
    region: 'academy',
    squad: 7,
    isInterior: false,
    defaultTime: 'dusk',
    defaultWeather: 'rain_leaves',
    leafType: 'firefly',
    bgm: 'emotional1',
    locIds: ['memorial'],
    bgClasses: ['bg-img-memorial'],
    connections: [
      { to: 'flowerhouse', label: '返回北极铃兰花坊', side: 'left' },
      { to: 'training_field', label: '前往学院训练场', side: 'left' },
      { to: 'library', label: '沿林径返回学院图书馆', side: 'right' },
    ],
  },
  dream_duel_arena: {
    id: 'dream_duel_arena',
    name: '秘境 · 梦境虚拟决斗场',
    subtitle: '星雪镜面浮空台、悬浮晶环与跨越时空的切磋幻影',
    region: 'finale',
    squad: 7,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'clear',
    leafType: 'crystal',
    bgm: 'duel1',
    locIds: ['dream_duel_arena'],
    bgClasses: ['bg-duel'],
    connections: [
      { to: 'training', label: '醒来返回公爵府练武场', side: 'left' },
      { to: 'dorm', label: '醒来返回东区宿舍 312号', side: 'left' },
      { to: 'training_field', label: '返回学院训练场', side: 'right' },
      { to: 'ice_palace_mind', label: '穿过记忆晶门·进入冰晶宫殿', side: 'center' },
    ],
  },
  ice_palace_mind: {
    id: 'ice_palace_mind',
    name: '意识空间 · 冰晶宫殿',
    subtitle: '无限水晶回廊、悬浮冻结记忆晶棱与七座山极光倒影',
    region: 'finale',
    squad: 7,
    isInterior: true,
    defaultTime: 'night',
    defaultWeather: 'clear',
    leafType: 'crystal',
    bgm: 'sacred2',
    locIds: ['ice_palace_mind'],
    bgClasses: ['bg-pick', 'bg-void', 'bg-ending'],
    connections: [
      { to: 'ownroom', label: '浮出意识·回到公爵府房间', side: 'left' },
      { to: 'study', label: '归返公爵府图书室', side: 'left' },
      { to: 'ice_class', label: '归返学院冰系教室', side: 'left' },
      { to: 'dream_duel_arena', label: '步入梦境虚拟决斗场', side: 'right' },
      { to: 'prologue_crosswalk', label: '凝望最深处棱镜·重溯前世记忆', side: 'right' },
    ],
  },
  prologue_crosswalk: {
    id: 'prologue_crosswalk',
    name: '前世记忆 · 槐树教室与雨夜十字路口',
    subtitle: '夕阳课桌飘落槐叶、霓虹湿滑斑马线与静止一瞬的车灯',
    region: 'finale',
    squad: 7,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'drizzle',
    leafType: 'maple',
    bgm: 'sad1',
    locIds: ['prologue_crosswalk'],
    bgClasses: ['bg-img-crosswalk-accident', 'bg-img-classroom-locust'],
    connections: [
      { to: 'ice_palace_mind', label: '收束记忆·返回冰晶宫殿', side: 'left' },
    ],
  },

  // =========================================================================
  // SQUAD 8: 澄岚镇与北境旅途 (5 scenes)
  // =========================================================================
  road: {
    id: 'road',
    name: '北境旅途 · 冻土官道与雪松驿站',
    subtitle: '白桦霜径、古石里程碑、驿站茶棚与遥望北境雪山',
    region: 'journey',
    squad: 8,
    isInterior: false,
    defaultTime: 'dawn',
    defaultWeather: 'rain_leaves',
    leafType: 'snow',
    bgm: 'northern_frontier',
    locIds: ['road'],
    bgClasses: ['bg-img-plain', 'bg-img-border-snowroad'],
    connections: [
      { to: 'town', label: '南返利维莫尔镇', side: 'left' },
      { to: 'market', label: '前往王都中央材料市场', side: 'left' },
      { to: 'graveyard_manor', label: '折往西林引水渠与墓园', side: 'left' },
      { to: 'manor_escape_night', label: '回望逃亡雪夜后径', side: 'left' },
      { to: 'chenglan_town', label: '步入澄岚镇水街', side: 'center' },
      { to: 'northwind_tavern', label: '继续北上·前往北风堡酒馆', side: 'right' },
    ],
  },
  chenglan_town: {
    id: 'chenglan_town',
    name: '澄岚镇 · 草叶船溪街',
    subtitle: '清溪木桥、漂流草叶小船、肉饼烟火摊与樟木古檐',
    region: 'journey',
    squad: 8,
    isInterior: false,
    defaultTime: 'dusk',
    defaultWeather: 'clear',
    leafType: 'maple',
    bgm: 'peaceful2',
    locIds: ['chenglan_town'],
    bgClasses: ['bg-img-chenglan-town'],
    connections: [
      { to: 'road', label: '出镇返回北境官道', side: 'left' },
      { to: 'chenglan_guild', label: '推门步入澄岚冒险者公会', side: 'center' },
      { to: 'jikan', label: '沿溪巷步入霁馆庭院', side: 'right' },
      { to: 'northforest', label: '出北闸前往澄岚北林', side: 'right' },
      { to: 'glow_sheep_hill', label: '沿春夜小径前往萤尾羊山丘', side: 'right' },
    ],
  },
  jikan: {
    id: 'jikan',
    name: '澄岚镇 · 霁馆剑道庭院',
    subtitle: '木构剑馆、围炉茶香、竹剑架、草叶风铃与暖雪廊檐',
    region: 'journey',
    squad: 8,
    isInterior: true,
    defaultTime: 'dusk',
    defaultWeather: 'clear',
    leafType: 'snow',
    bgm: 'peaceful2',
    locIds: ['jikan'],
    bgClasses: ['bg-img-jikan'],
    connections: [
      { to: 'chenglan_town', label: '步出院门回澄岚水街', side: 'left' },
      { to: 'chenglan_guild', label: '前往澄岚冒险者公会', side: 'left' },
      { to: 'northforest', label: '携剑前往北林', side: 'right' },
      { to: 'glow_sheep_hill', label: '夜出后坡前往萤尾羊山丘', side: 'right' },
    ],
  },
  chenglan_guild: {
    id: 'chenglan_guild',
    name: '澄岚镇 · 冒险者公会大厅',
    subtitle: '木石梁柱大厅、委托悬赏板、魔兽徽饰与玛莎前台',
    region: 'journey',
    squad: 8,
    isInterior: true,
    defaultTime: 'dawn',
    defaultWeather: 'clear',
    leafType: 'ember',
    bgm: 'cheerful1',
    locIds: ['chenglan_guild'],
    bgClasses: ['bg-img-chenglan-guild'],
    connections: [
      { to: 'chenglan_town', label: '走出公会回澄岚水街', side: 'left' },
      { to: 'jikan', label: '回霁馆歇脚', side: 'left' },
      { to: 'northforest', label: '接取委托·出镇前往北林', side: 'right' },
    ],
  },
  northforest: {
    id: 'northforest',
    name: '澄岚北林 · 雪松魔兽幽林',
    subtitle: '参天针叶松林、古根溪桥、石灯雾径与寒霜爪痕碑',
    region: 'journey',
    squad: 8,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'fog',
    leafType: 'firefly',
    bgm: 'suspense1',
    locIds: ['northforest'],
    bgClasses: ['bg-img-north-forest'],
    connections: [
      { to: 'chenglan_town', label: '撤出林地回澄岚水街', side: 'left' },
      { to: 'jikan', label: '返回霁馆', side: 'left' },
      { to: 'chenglan_guild', label: '返回澄岚公会交委托', side: 'left' },
      { to: 'glow_sheep_hill', label: '穿过萤光林隙登萤尾羊山丘', side: 'right' },
    ],
  },

  // =========================================================================
  // SQUAD 9: 极北赫兰与终章史诗 (5 scenes)
  // =========================================================================
  glow_sheep_hill: {
    id: 'glow_sheep_hill',
    name: '番外 · 萤尾羊星河山丘',
    subtitle: '春夜星海原野、发光萤尾羊群、风动荧光野花与山脊风车',
    region: 'finale',
    squad: 9,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'clear',
    leafType: 'firefly',
    bgm: 'starry_flight',
    locIds: ['glow_sheep_hill'],
    bgClasses: ['bg-img-glow-sheep-hill'],
    connections: [
      { to: 'chenglan_town', label: '下坡回澄岚水街', side: 'left' },
      { to: 'jikan', label: '夜归霁馆', side: 'left' },
      { to: 'northforest', label: '重返澄岚北林', side: 'left' },
      { to: 'northwind_tavern', label: '乘风向北·前往北风堡酒馆', side: 'right' },
    ],
  },
  northwind_tavern: {
    id: 'northwind_tavern',
    name: '赫兰前哨 · 北风堡炉火酒馆',
    subtitle: '暴雪原木石堡、熊熊壁炉火光、鹿角吊灯与北境作战地图',
    region: 'finale',
    squad: 9,
    isInterior: true,
    defaultTime: 'night',
    defaultWeather: 'storm',
    leafType: 'ember',
    bgm: 'relax1',
    locIds: ['northwind_tavern'],
    bgClasses: ['bg-img-northwind-tavern'],
    connections: [
      { to: 'road', label: '南返冻土官道', side: 'left' },
      { to: 'glow_sheep_hill', label: '望向南坡萤尾羊山丘', side: 'left' },
      { to: 'ice_canyon', label: '推开厚木门·奔赴冰封峡谷前线', side: 'right' },
    ],
  },
  ice_canyon: {
    id: 'ice_canyon',
    name: '赫兰防线 · 冰封峡谷',
    subtitle: '千仞冰川断崖、前线烽火木栅、霜晶栈道与极光暴雪',
    region: 'finale',
    squad: 9,
    isInterior: false,
    defaultTime: 'dusk',
    defaultWeather: 'storm',
    leafType: 'snow',
    bgm: 'battle1',
    locIds: ['ice_canyon'],
    bgClasses: ['bg-img-ice-canyon'],
    connections: [
      { to: 'northwind_tavern', label: '退回北风堡炉火酒馆整备', side: 'left' },
      { to: 'wind_god_altar', label: '攀越风崖·步入云巅风暴眼', side: 'center' },
      { to: 'requiem_basin', label: '深入群山褶皱·前往安魂之地', side: 'right' },
    ],
  },
  wind_god_altar: {
    id: 'wind_god_altar',
    name: '风暴眼 · 云巅风神古祭坛',
    subtitle: '云海千尺浮岛、疾风符文石环、雷电风暴穹顶与苍穹羽翼',
    region: 'finale',
    squad: 9,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'storm',
    leafType: 'crystal',
    bgm: 'boss_windgod',
    locIds: ['wind_god_altar'],
    bgClasses: ['bg-img-wind-god-altar'],
    connections: [
      { to: 'ice_canyon', label: '御风降落回冰封峡谷', side: 'left' },
      { to: 'requiem_basin', label: '俯冲群山深渊·前往安魂之地', side: 'right' },
    ],
  },
  requiem_basin: {
    id: 'requiem_basin',
    name: '终章 · 安魂之地（索尔希里奥多）',
    subtitle: '黯淡魔晶矿脉冰原盆地、地脉军枪深蓝战旗、古龙蜕壳冰丘与素白圣剑',
    region: 'finale',
    squad: 9,
    isInterior: false,
    defaultTime: 'night',
    defaultWeather: 'storm',
    leafType: 'snow',
    bgm: 'boss_finale',
    locIds: ['requiem_basin'],
    bgClasses: ['bg-img-requiem-basin'],
    connections: [
      { to: 'ice_canyon', label: '沿东侧矿道退回冰封峡谷', side: 'left' },
      { to: 'wind_god_altar', label: '仰望云巅风暴眼祭坛', side: 'center' },
    ],
  },
});

export const WORLD_SCENE_LIST = Object.freeze(Object.values(WORLD_SCENES));

/** Resolve a game.js locId or bg class string to a 3D scene ID */
export function resolveWorldSceneId(locId, bgCls) {
  if (locId && WORLD_SCENES[locId]) return locId;
  const cls = String(bgCls || '');
  const tokens = cls.split(/\s+/).filter(Boolean);
  for (const t of tokens) {
    for (const s of WORLD_SCENE_LIST) {
      if (s.bgClasses && s.bgClasses.includes(t)) return s.id;
    }
  }
  if (tokens.includes('bg-night')) return 'balcony';
  if (tokens.includes('bg-snow')) return 'ice_canyon';
  if (tokens.includes('bg-forest')) return 'northforest';
  if (tokens.includes('bg-beach')) return 'beach';
  if (tokens.includes('bg-town')) return 'town';
  if (tokens.includes('bg-school')) return 'academy_cloister';
  if (tokens.includes('bg-garden')) return 'garden';
  if (tokens.includes('bg-study')) return 'study';
  if (tokens.includes('bg-hall')) return 'hallway';
  if (tokens.includes('bg-plain')) return 'road';
  if (tokens.includes('bg-room')) return 'ownroom';
  return 'town';
}

/** Validate strict bidirectional connectivity & full reachability across all 45 scenes */
export function validateWorldGraph() {
  const errors = [];
  const ids = Object.keys(WORLD_SCENES);
  for (const id of ids) {
    const sc = WORLD_SCENES[id];
    const seen = new Set();
    for (const c of sc.connections || []) {
      if (!WORLD_SCENES[c.to]) {
        errors.push(`Scene "${id}" links to unknown scene "${c.to}"`);
        continue;
      }
      if (c.to === id) errors.push(`Scene "${id}" links to itself`);
      if (seen.has(c.to)) errors.push(`Scene "${id}" has duplicate link to "${c.to}"`);
      seen.add(c.to);
      const rev = (WORLD_SCENES[c.to].connections || []).some((r) => r.to === id);
      if (!rev) {
        errors.push(`One-way link: "${id}" -> "${c.to}" (missing return link in "${c.to}")`);
      }
    }
  }
  // BFS reachability check from 'nursery'
  const visited = new Set(['nursery']);
  const q = ['nursery'];
  while (q.length) {
    const cur = q.shift();
    for (const c of WORLD_SCENES[cur].connections || []) {
      if (!visited.has(c.to)) {
        visited.add(c.to);
        q.push(c.to);
      }
    }
  }
  for (const id of ids) {
    if (!visited.has(id)) errors.push(`Unreachable scene from "nursery": "${id}"`);
  }
  return { ok: errors.length === 0, count: ids.length, reachable: visited.size, errors };
}
