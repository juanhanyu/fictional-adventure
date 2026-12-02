/* =========================================================
   转生千金 · 间章《白昼里的夜》原著实装剧本
   由 game.js 的 mergeStory() 合并入 SCENES 与 STORY_CHAPTERS
   ========================================================= */
(function (global) {
  'use strict';

  const STORY_VOL4_CHAPTERS = [
    { id: 's_interlude_white_night', vol: '间章', title: '白昼里的夜', phase: 'youth' },
  ];

  const T = (text, extra) => Object.assign({ text }, extra || {});
  const P = (ids) =>
    (Array.isArray(ids) ? ids : [ids]).filter(Boolean).map((x) =>
      typeof x === 'string'
        ? { id: x, slot: 'center', emo: 'normal' }
        : { id: x[0], slot: x[1] || 'center', emo: x[2] || 'normal' }
    );
  const N = (text, ids, extra) => Object.assign({ text, portraits: P(ids || []) }, extra || {});
  const SAY = (id, speaker, emo, text, extra) => Object.assign({
    portraits: [{ id, slot: 'center', emo: emo || 'normal', active: true }],
    speaker,
    text,
  }, extra || {});

  /** 稳定槽位双人对话：主角在场固定左，否则按传入的首位主导者固定左、对方固定右 */
  const DUO = (a, b, speaker, text, extra) => {
    let left = a, right = b;
    if (a[0] === 'sylvia' || b[0] === 'sylvia') {
      left = a[0] === 'sylvia' ? a : b;
      right = a[0] === 'sylvia' ? b : a;
    }
    const aSpeak = speaker === left[0];
    return Object.assign({
      portraits: [
        { id: left[0], slot: 'left', emo: left[2] || 'normal', active: aSpeak },
        { id: right[0], slot: 'right', emo: right[2] || 'normal', active: !aSpeak },
      ],
      speaker: aSpeak ? left[1] : right[1],
      text,
    }, extra || {});
  };

  /** 对话间穿插的动作/神态旁白：保留双方立绘并全部置暗 */
  const DIM = (a, b, text, extra) => {
    let left = a, right = b;
    if (a[0] === 'sylvia' || b[0] === 'sylvia') {
      left = a[0] === 'sylvia' ? a : b;
      right = a[0] === 'sylvia' ? b : a;
    }
    return Object.assign({
      portraits: [
        { id: left[0], slot: 'left', emo: left[2] || 'normal', active: false },
        { id: right[0], slot: 'right', emo: right[2] || 'normal', active: false },
      ],
      text,
    }, extra || {});
  };

  /** 主角或视角角色第一人称内心独白：单人立绘高亮 */
  const MONO = (id, emo, text, extra) => Object.assign({
    portraits: [{ id, slot: 'center', emo: emo || 'normal', active: true }],
    text,
  }, extra || {});

  function isInteractiveBrowser() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
    return !/jsdom/i.test(navigator.userAgent || '');
  }

  // 间章跨年龄演出时暂存原进度，结束后若原本高于8岁则无缝归位
  let _interludeSaved = null;

  const SCENES = {};

  // =========================================================================
  // 间章《白昼里的夜》（6岁→7岁→8岁 · 「静止的日蚀」与月影迟滞）
  // =========================================================================
  SCENES.s_interlude_white_night = {
    bgm: 'suspense1',
    bg: 'bg-img-forest bg-forest',
    loc: 'road',
    useOriginalSylvia: true,
    card: { vol: '间章', t: '白昼里的夜', s: '静止的日蚀' },
    lines: [
      {
        do: () => {
          flag('named', 1);
          _interludeSaved = (S.ageY > 8 || S.phase === 'journey' || S.phase === 'academy')
            ? { ageY: S.ageY, phase: S.phase, loc: S.lastSafe || S.loc }
            : null;
          S.ageY = 6;
          S.phase = 'youth';
          updateHUD();
        },
      },

      // —— 第一幕：六岁·西边引水渠与初遇罗文 ——
      T('六岁。雷纳德叔叔离开公爵府没多久，西边林道旁边死了一个人。', { bg: 'bg-img-forest bg-forest', loc: 'road', portraits: [] }),
      T('我原本是去看那一带新挖的引水渠。父亲答应过，等水渠修好，就把南花园那块总是半死不活的草地重新种一遍。'),
      T('贝阿特丽丝姐姐对此提出了很多建设性意见，比如种一片火红色的花，再修一座和她一样高的雕像。父亲采纳了前半句。'),
      T('尸体就倒在离水渠没几步远的灌木后面。发现他的侍卫先喊了一声，随后立刻挡到我面前。动作很快，态度也很坚决，好像只要他站得足够直，后面的死人就会自动消失。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '侍卫', text: '二小姐，请回马车。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '已经看见了。' },
      T('“……”这就有点尴尬了。另一个年轻侍卫从灌木后走出来，单膝跪下检查尸体。他的头发是很深的褐色，五官不算醒目，眼睛却很安静。', { portraits: [] }),
      MONO('sylvia', 'normal', '后来我才知道，他叫罗文。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '是个车夫。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '死了至少一夜。脖子上有伤，身上没有明显财物。' },
      T('他说话慢条斯理，对我能听懂的词也照直说。旁边的侍卫咳了一声，示意他这里还有个六岁小孩。罗文抬眼看我。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '二小姐怕吗？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '还好。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '那也别看太久。' },
      T('他说着站起来，正好把尸体挡住。我只来得及看见一张苍白得过分的脸，脖颈侧面两个相隔很近的孔，还有一双干净的靴子。', { portraits: [] }),
      MONO('sylvia', 'normal', '昨夜下过雨。林道上全是泥。一个自己走进灌木丛的人，靴底不该那么干净。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '他是被人搬到这儿来的。' },
      T('几名侍卫同时看向我。罗文也低头看了一眼尸体的鞋底。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '为什么？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '泥。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '也许他从另一边过来。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '另一边有荆棘。他的裤脚没破。' },
      T('罗文沉默了一会儿。然后，他笑了。那笑容离哄小孩的夸张差得远，嘴角很轻地动了一下而已。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '二小姐看得真仔细。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '刚刚才看到。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '是啊。' },
      T('他让人把我送回马车，自己留在了灌木旁。那件事最后被定成了魔兽袭击。据说死者是个替人运私盐的车夫，得罪过不少人。尸体被搬来搬去也不奇怪，脖子上的孔大概来自某种没在附近找到的低阶魔兽。至于脸为什么白得像纸，负责验尸的人说，也许是失血过多。', { portraits: [] }),
      T('听起来每一句都说得通。连在一起，却哪里都有一点勉强。不过我那时六岁。六岁的公爵千金不应该对一具尸体表现出太大兴趣。'),
      T('母亲会担心，父亲会给护卫队加人，姐姐会提着木剑在府里巡逻，而巡逻唯一能吓到的，大概只有花园里的麻雀。于是我把后面的问题咽了回去。'),
      T('当晚躺在床上，系统弹了个任务出来。', { bg: 'bg-img-manor-ownroom-night bg-night', loc: 'ownroom', portraits: [] }),
      T('我把白天的画面一五一十过了一遍。水渠，灌木，尸体的位置，靴底的干净，裤脚的完整，两个孔的间距。'),
      T('倒有一条不知从哪里冒出来的传闻，在城西的酒馆里悄悄活了下来。有人说，凶手跟魔兽不沾边。是夜里喝血的东西。'),

      // —— 第二幕：七岁·旧磨坊、奶油蛋糕与长廊问询 ——
      T('七岁。第二具尸体出现在旧磨坊。据说死的是地下赌场的收债人，被人靠墙放得端端正正，双手交叠在腹前，像是睡着了。脖子上仍然是两个孔，脸色仍然苍白，周围仍然没多少血。', {
        bg: 'bg-img-dining bg-hall',
        loc: 'dining',
        portraits: [],
        do: () => { S.ageY = 7; updateHUD(); },
      }),
      T('同样的传闻从酒馆跑进了市集。那天午后用点心，管事进来向父亲回话，说到城里新起的传闻，嗓音压得很低。但那三个字还是落进了满桌人的耳朵。'),
      { speaker: '管事', text: '吸血鬼。' },
      N('贝阿特丽丝姐姐正往嘴里塞一块奶油蛋糕。她差点噎住。', [['beatrice', 'center', 'normal']]),
      DUO(['sylvia', '希尔维亚'], ['beatrice', '贝蒂', 'normal'], 'beatrice', '咳、咳咳——我们领地有吸血鬼？！'),
      DUO(['claude', '父亲'], ['beatrice', '贝蒂', 'normal'], 'claude', '只是传闻。'),
      DUO(['claude', '父亲'], ['beatrice', '贝蒂'], 'beatrice', '那也不行呀！'),
      DIM(['claude', '父亲'], ['beatrice', '贝蒂'], '姐姐用力拍桌。'),
      DUO(['claude', '父亲'], ['beatrice', '贝蒂'], 'beatrice', '它要是敢来公爵府，我就把它烤成灰！'),
      DUO(['sylvia', '希尔维亚'], ['beatrice', '贝蒂', 'normal'], 'sylvia', '……姐姐，先把奶油擦掉。'),
      DUO(['sylvia', '希尔维亚'], ['beatrice', '贝蒂', 'normal'], 'beatrice', '哪里？'),
      DUO(['sylvia', '希尔维亚'], ['beatrice', '贝蒂', 'normal'], 'sylvia', '鼻子。'),
      N('爱丽丝安静地递过去一块手帕。父亲看着我们三个，揉了揉眉心，最后还是给城内巡逻添了好几班岗。', [['alice', 'center', 'normal']]),

      T('罗文也是从那时开始经常出现在我的随行队伍里。同批调来的，还有塞姆和卡尔。塞姆是新面孔里最精神的一个。他每走一段就要问一遍“二小姐累不累”，被卡尔瞪了也不改，第二天照问。他兜里常年揣着几块饴糖，说是给府里的孩子们备的，递过来的时候郑重得像在交接公文。“跟着罗文前辈，能学到最多东西。”这是他的原话。', { bg: 'bg-img-hallway bg-hall', loc: 'hallway', portraits: [] }),
      T('卡尔年纪大些，话少，往那儿一站，像半截钉进地里的桩子。至于罗文。他是个很适合当侍卫的人。我想看书，他就把马车帘子拉到不晃眼的位置。我想发呆，他就站得远一点。姐姐想甩掉护卫翻墙，他总能在墙的另一边提前等着，不声不响，像在等一趟注定会来的马车。'),
      T('塞姆负责问累不累，罗文负责让人真的不累。最后一项尤其难得。'),
      T('旧磨坊的案子查了一阵子。负责问询的骑士来公爵府核对第一桩案子的细节，因为我恰好见过那具尸体，也被问了几句。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '问询骑士', text: '当时天气怎么样？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '前一晚下过雨，早上才停。林道边上一排白桦还在滴水。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '问询骑士', text: '现场是什么情形？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '尸体仰面倒在灌木后头，离水渠没几步。脖子上的两个孔挨得很近。靴底是干净的。' },
      T('骑士低头翻了半天记录。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '问询骑士', text: '……记录上只写了兽袭，现场无异常。' },
      MONO('sylvia', 'normal', '哼，明明我在当年案件最开始就提出了异常，却多半因为最后没有查出结果，就直接不作记录，真是便利呢。要不要让父亲减减他们的薪水？'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '下了整夜的雨，林道上全是泥。自己走进灌木的人，靴底不该干净。裤脚也完好，那一带只有荆棘。' },
      T('骑士的笔悬了一会儿，没落下去。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '问询骑士', text: '二小姐，您确定是去年看到的那一具？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '只看过一具。' },
      T('骑士的表情变得有些复杂。站在门边的罗文没有说话。问询结束后，他替我推开走廊的门。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '二小姐的记性，比我想的还要好。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '还好。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '隔了一年，连靴底的泥都记得？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '满地的泥，就他那双靴子是干净的。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '原来如此。' },
      T('他没有继续问。第二桩案子最后也没有查出结果。死者们孤身一人，彼此素昧平生，营生都上不得台面。巡逻翻遍旧磨坊和附近河道，魔兽和所谓的吸血鬼，一样都没捞着。传闻却还活着。它不过是暂时躲进了夜里。', { portraits: [] }),

      // —— 第三幕：八岁·冰晶宫殿觉醒、皮具店暗查与白昼日蚀 ——
      T('八岁。我成为中级魔法师、冰晶宫殿出现在意识里后没过多久，第三个人死了。死者是个替黑市伪造身份文书的掮客。同样的伤口。同样惨白的尸体。', {
        bg: 'bg-img-parlor bg-hall',
        loc: 'parlor',
        portraits: [],
        do: () => { S.ageY = 8; updateHUD(); },
      }),
      T('三桩案子，终于惊动王都。一个由骑士、治愈师和文书官组成的调查组进驻领地，把三具尸体的记录摊在同一张长桌上。'),
      T('第一桩案子的卷宗里记着我的名字——那具尸体，我见过。'),
      T('三份验尸记录都写着，伤口边缘有一圈很浅的淤痕。第一具尸体上的那一圈，我亲眼见过。活牙咬进活肉，边缘才会淤。'),
      T('这一条，记录里各写各的，谁也没有把它们连起来。连起来的，眼下就我一个。死者的行当各不相同——私盐、赌债、假文书。共同点只有一个：死了，都没人认真去找。'),
      T('把三桩案子摆在一起，能拼出的东西很少，也很直接：一个人，本地，耐心，不起眼，专挑没人认真去找的人下手，几年没露过一次马脚。符合这些条件的名字，能在城里抄出长长一列。每一列里，都没有特别扎眼的哪一个。调查组自己也没闲着。护卫队的轮值册被借走了几日，案发那几天谁当值、谁出过城、谁往南街跑过腿，一条条抄进名册。有一回，我回头时正撞上罗文在看我。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '有事？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '没有。' },
      T('他笑了笑。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '只是觉得，如果这世上真有人能把那三桩案子连起来，应该是二小姐。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '调查组有那么多人。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '人多不一定看得清。' },
      T('听起来像夸奖。我没有接话。然后，第四桩案子来了。离第三具尸体被发现，过了没几天。城南一家皮具店的老板死在工作间里，脖子上是两个孔，皮肤惨白，地上残着很少一点擦过的血。这一次，传闻彻底炸开了。白天关门的店铺多了起来，蒜和银器的价钱一夜之间翻着跟头往上蹿。', { portraits: [] }),
      N('姐姐把一串蒜挂到了我门口。爱丽丝又默默取了下来。', [['beatrice', 'center', 'normal']]),
      DUO(['beatrice', '贝蒂'], ['alice', '爱丽丝', 'normal'], 'beatrice', '为什么拿走？'),
      DUO(['beatrice', '贝蒂'], ['alice', '爱丽丝', 'normal'], 'alice', '……姐姐大人不喜欢这个味道。'),
      DUO(['beatrice', '贝蒂'], ['alice', '爱丽丝', 'normal'], 'beatrice', '可它能防吸血鬼呀！'),
      DUO(['beatrice', '贝蒂'], ['alice', '爱丽丝', 'normal'], 'alice', '……厨房也需要。'),
      DIM(['beatrice', '贝蒂'], ['alice', '爱丽丝', 'normal'], '两个人对视了一会儿。最后那串蒜回到了厨房。那阵子雷纳德叔叔恰好回府小住，天天歪在花园的躺椅上翻闲书，谁从旁边过，他都要拉住人家，抱怨一遍日子有多无聊。'),
      T('调查组则理所当然地把四桩案子串成了一桩。串起四桩的那根线，还是“血族”两个字。例行简报一日一送，送到父亲书房，我借口找书，进去坐了一会儿。简报上写着：血族昼伏，藏身城南。', { bg: 'bg-img-study bg-study', loc: 'study', portraits: [] }),
      T('巡逻的密度跟着简报一路加码，前几日带走了替人守夜的更夫，昨日又挨家去问，有没有人收过来历不明的银器。'),
      T('第四份验尸记录，没人会送到我面前——这桩案子里，我连证人都算不上。'),
      T('可前三份我都看过：伤口边缘有一圈很浅的淤痕。第一具尸体上的那一圈，我亲眼见过。活牙咬进活肉，边缘才会淤。这一圈浅到什么分寸，要确认这点，办法就剩一个。自己去看。'),
      T('老板的灵柩停在店堂后头，我则微服前来致哀。随行的照旧是三位便装侍卫。', { bg: 'bg-img-town bg-town', loc: 'town', portraits: [] }),
      T('来致哀的街坊不多。老板生前把一个铜币掰成两半花，念他公道的，倒也还有几个。他们压低声音闲话：老板账管得严，一枚铜币都要入册；前阵子还跟学徒为工钱吵过一架，半条街都听见了。学徒马尔科跪在灵前还礼，眼圈红着，腰上系一条靛蓝的围裙。'),
      T('塞姆在灵前站得笔直，低着头，半天憋出一句：“做工的人，走成这样，作孽。”我绕到灵前致哀。低头的那一小会儿，我把眼前的画面冻结了下来，看清了脖侧的两个孔。灵堂外侧就是工作间，门半敞着。经过门口时，我顺手又冻了一段。'),
      T('出门时，门口围观的闲人不少。塞姆说马车就停在后巷那头，我们便从后门绕了出去。后门的台阶缝里，卡着一小片靛蓝的布。台阶底下的排水沟口，一片反复冲刷过的深色。帘子一落，我便闭眼进了冰晶宫殿。'),
      MONO('sylvia', 'serious', '先看灵堂那段，把脖侧那两个孔凑近了看。挨得很近。边缘没有淤痕。齐得反常，甚至带着细小的直角，像被模子压出来的。和前三桩有本质区别。'),
      MONO('sylvia', 'normal', '再看工作间那段。我在记忆里把整间屋子走了一遍：台面上的家什摆得整整齐齐，其中有一把双齿冲子，给皮带打孔用的，两根齿尖并排，间距和脖侧那两个孔差不多。柜台上有块比周围干净的长方印子，像一本书常年压在那里留下的。可整间屋子走到头，账本没在里头。'),
      T('第二天，府里向店家订的那副马缰到货了。往常都是总管去取，这趟差被我讨了过来。总管没多想，还当我又惦记城南的点心。马缰是老板生前接的活，收尾的活计还像样。我验了货，顺口说府里还要添几条驯犬的皮带，孔眼要两个并排、挨得近的那种——店里有没有一次能打两个孔的家什？“没有。”答得很快。可前一天，那把双齿冲子就摊在台面上，记忆里看得明明白白。', { portraits: [] }),
      T('告辞出门，我又路过工作间。台面收拾得干干净净。冲子不见了。说“没有”的时候，他的右手拇指一直在左手虎口上蹭。塞姆落在最后，把一块饴糖搁在柜台上，压低了声音：“压压惊。”'),
      MONO('sylvia', 'normal', '布置伤口之前要先洗掉真血。后门沟口恰好反复冲刷过，台阶缝里恰好卡着一小片靛蓝的布，跟跪在灵前还礼那位腰上的围裙是一个颜色。靛蓝算不得独一份，可与别的东西摆在一张桌上，就够了。'),
      MONO('sylvia', 'normal', '只是按照传闻布置，做出的案件也只是像传闻而已。每一条线，都落在同一个人身上。'),
      MONO('sylvia', 'normal', '那就，以公爵千金的名义，为调查指明真相吧。哪里会藏着什么，我写给他们。他们去翻，翻到，再摆在马尔科面前，他自己会明白，钳子已经夹到了哪一步。我把结论一条条写下来，折好纸，准备送去调查组驻地。'),

      T('那是正午。随行的侍卫一共三位。罗文，塞姆，还有卡尔。马车停在离调查组驻地一条街外。前面有运货的车堵住了路，我不想继续等，便决定步行过去。走到那条街正中时，天突然黑了。', { bg: 'bg-img-town bg-town', loc: 'town', portraits: [] }),
      T('天上没有云。太阳像是被什么东西一口咬掉，光从街道两端迅速退去。商铺里的魔法灯还没来得及亮，人群已经乱了。尖叫声、推车翻倒声、玻璃碎裂声一起撞进耳朵里。', { bg: 'bg-void', bgm: 'upset', sfx: 'bad', portraits: [] }),
      MONO('sylvia', 'surprised', '后颈先凉了一片。日蚀。一个本不该出现的日蚀。卡萨天文台每天早晨都会把当日天象写在公告板上。今天写着晴，无风，午后可能有薄云。没有日蚀。'),
      T('这个念头刚闪过去，屋顶上便落下一道人影。苍白，瘦削，嘴角沾着暗红色的血。两颗犬齿异常尖长，眼睛里没有焦点。他一言不发。落地后，直接朝我扑了过来。', { portraits: [] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'surprised', active: false }], speaker: '罗文', text: '低头！' },
      T('塞姆抢在所有人前头，先一步横剑挡在我面前。那只手撞上剑脊。一声让人牙酸的金属扭曲声。长剑折了。塞姆被那只手贯穿胸口，整个人向后飞出去，撞在墙上。', { sfx: 'bad', portraits: [] }),
      T('卡尔从侧面劈向袭击者。对方没有回头，反手抓住他的手腕一拧。骨头断裂的声音很清楚。卡尔闷哼着跪了下去。这一切前后不过几秒。'),
      MONO('sylvia', 'serious', '容不得我细想。冰墙从地面升起，挡住下一记扑击。苍白的手指插进冰里，裂纹瞬间爬满整面墙。我在天色暗下的那一刻已经冻结了一段记忆。此刻是第二段。冻结。'),
      T('罗文从我右后方掠过。他的剑绕开那只手，从一个很刁钻的角度直接刺进袭击者心口。第三段。冻结。那个人挣扎着回头。我看见了他的脸。马尔科。', { portraits: [] }),
      T('罗文抽出剑，再次刺下。一剑。又一剑。日蚀在这时结束了。光重新落回街道，像有人猛地掀开一层黑布。周围的人群终于看清地上的尸体，也看清站在我面前、满身是血的罗文。', { bg: 'bg-img-town bg-town', bgm: 'sad1', portraits: [] }),
      T('他丢下剑，头一件事竟是转身检查我。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '二小姐，受伤了吗？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '没有。' },
      MONO('sylvia', 'serious', '第四段。冻结。'),
      T('塞姆死了。他兜里还剩着半把没发完的饴糖。卡尔重伤，右臂能不能保住还不知道。罗文杀死了袭击我的“吸血鬼”，救下公爵家的二小姐。一个真正的凶手在白日的日蚀里现身，又在所有人面前被他杀死。这几年来沸沸扬扬的传闻，似乎终于有了结局。', { portraits: [] }),
      T('父亲亲自向他道谢。府里府外都在议论这场袭击：那东西一出手，塞姆的长剑说折就折，卡尔的手腕说断就断。于是往后我出门，与其带一群反应不及的人，不如只带罗文一个——这话渐渐成了所有人的共识。连我也暂时放下了心。'),

      // —— 第四幕：冰晶宫殿推演板 · 月影迟滞与「静止的日蚀」 ——
      T('直到当天晚上。我坐在床边，把准备交给调查组的那张纸重新展开。', { bg: 'bg-img-manor-ownroom-night bg-night', loc: 'ownroom', bgm: 'suspense1', portraits: [] }),
      MONO('sylvia', 'serious', '马尔科是第四案的凶手。这点没有错。'),
      MONO('sylvia', 'serious', '可杀老板那会儿，他还得靠一把冲子压出两个孔。到了今天正午，獠牙却长在他自己嘴里，徒手就撞折了塞姆的剑。这中间，有人咬了他。'),
      MONO('sylvia', 'serious', '何况，他不可能知道我会在正午走哪条路，更不可能知道我刚刚查清真相，正准备去调查组。我没有派人提前传信。知道路线的，就三位随行侍卫。这几天在皮具店走的每一步，我也是当着他们三位的面走的。死去的塞姆。重伤昏迷的卡尔。还有罗文。'),
      T('我闭上眼，进入冰晶宫殿。新冻结的四段记忆，并排停在长廊尽头。', {
        bg: 'bg-void',
        portraits: [],
        do: () => {
          if (isInteractiveBrowser() && window.AmbientFX && typeof window.AmbientFX.openDeductionBoard === 'function') {
            try {
              window.AmbientFX.openDeductionBoard({
                title: '冰晶宫殿 · 寒夜记忆推演',
                subtitle: '检视白昼封存的四段记忆，比对《传说魔杖考》旧典，锁定唤来异常日蚀的施术者',
                prompt: '请点选能够直接交叉印证施术者破绽的两项核心证物：',
                clues: [
                  { id: 'mirror_1', label: '记忆·其一 · 正午日蚀', detail: '卡萨天文台今晨公告晴朗无风，正午长街却突降无云日蚀，显系人为挪动天光所致。', isKey: false },
                  { id: 'mirror_3', label: '记忆·其三 · 剑影迟滞', detail: '马尔科转身刹那，脚下影子和身体严丝合缝；而罗文出剑那半边，剑已刺到，剑影却悬在半空。', isKey: false },
                  { id: 'mirror_4', label: '记忆·其四 · 松剑影滞', detail: '阳光重回街道时，罗文的手已经离开剑柄，可他地面的影手却还没松开，整整慢了半拍！', isKey: true },
                  { id: 'book_staff', label: '藏书室 · 《传说魔杖考》', detail: '「静止的日蚀」借已达月亮之魔力挪动月影天光；自借影之时起，施术者之影迟于其身半拍，直至下一次月升。', isKey: true },
                ],
                requiredIds: ['mirror_4', 'book_staff'],
                conclusion: '真相锁死：在此之前全领地无人怀疑过罗文，唯有画面中慢了半拍的影子与《传说魔杖考》红墨注脚严丝合缝——唤来白昼黑夜的施术者，正是随行侍卫罗文！',
                skipLabel: '略过推演 · 直通下文',
              });
            } catch (e) {}
          }
        },
      }),
      {
        text: '第一段，日蚀降临。第二段，马尔科撞上冰墙。第三段，罗文的剑刺进他心口。第四段，阳光重回街道。',
        choices: [
          {
            text: '定格第四段记忆：阳光重回街道时，罗文的手已离开剑柄，地面投影却还没有',
            do: () => { addStat('mind', 2); flag('deduced_moon_shadow_lag', 1); },
          },
          {
            text: '比对第三段与第四段记忆：核查马尔科与罗文落在地面的影子轨迹',
            do: () => { addStat('mind', 2); flag('deduced_moon_shadow_lag', 1); },
          },
          {
            text: '沿着另一条长廊调取《传说魔杖考》：核对红墨圈出的那一行字',
            do: () => { addStat('mind', 1); addStat('mana', 1); flag('deduced_moon_shadow_lag', 1); },
          },
        ],
      },
      MONO('sylvia', 'surprised', '我在第四段前停下来。罗文的手已经离开剑柄。影子的手还没有。我又回到第三段。这一回，看的重点换了地方。'),
      MONO('sylvia', 'serious', '马尔科的身体正在转向，脚下的影子和他严丝合缝，一步没错。'),
      MONO('sylvia', 'serious', '剑已经到了，剑的影子还悬在半空。'),
      MONO('sylvia', 'serious', '制造日蚀的，另有其人。'),
      T('我沿着宫殿另一条长廊往前走，翻出先前冻下的《传说魔杖考》。其中一页记载着一根叫「静止的日蚀」的魔杖。'),
      MONO('sylvia', 'serious', '那一页记了两条。其一，能将少量魔力作用于月亮的人，可以借它挪动月影与天光，让本不在此地的日蚀降临并停驻。杖不会替人把魔力送上月亮，它只会挪动已经落在那里的那一点魔力。'),
      MONO('sylvia', 'normal', '其二，凡经此杖施展的魔法，造成的伤害一律转化为无视防御的真实伤害。那一页的末尾还有一行被前人用红墨圈出的字：'),
      T('借月影者，月影亦借其身。自借影之时起，其影迟于其身半拍，直至下一次月升。'),
      T('我退出冰晶宫殿。窗外已经入夜。月亮正从东边升起来。罗文的影子，此刻大概已经恢复正常了。能摆上桌面的证据，一条都没有。影子不会站上证人席，冻结的记忆也搬不进审判庭。', { bg: 'bg-img-manor-ownroom-night bg-night', loc: 'ownroom', portraits: [] }),
      MONO('sylvia', 'serious', '马尔科的尸体，调查组下午就验过了：獠牙是真的。卷宗上，他就是那只吸血鬼。傍晚，尸体被拉去西郊乱葬岗埋了。惊动的人越多，他跑得越快。或者，杀得越多。所以我需要一个能把他按在地上的人，然后，让他自己开口。顺序不能反。'),
      T('门缝底下，不知什么时候多了一张折好的纸条。上面只有一行字：今夜，马尔科坟前。没有落款。也用不着落款。我会想到哪一步，他比谁都清楚。他想谈。那就谈。', { bgm: 'upset' }),

      // —— 第五幕：西郊乱葬岗对峙、雷纳德登场与可选活捉战 ——
      T('夜深时，我在一片新翻过的土前停下。乱葬岗比想象中安静。乌鸦、幽灵、专程来配合气氛的阴风，全都没影。野草长得过分茂盛，木牌歪歪斜斜，月光下浮着一层发白的薄雾。', { bg: 'bg-img-night bg-night', loc: 'road', portraits: [] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '我就知道您会来。' },
      T('我转过身。罗文从一块歪斜的墓碑后走出来。他脱下了侍卫制服，换了一身便于行动的黑衣。腰间没有剑，右手却握着一根不到手臂长的短杖。深蓝的杖身，托着一圈悬浮的冰蓝色细环。环心，静静停着一枚黑色的核。像一场停在半空的日蚀。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }] }),
      MONO('sylvia', 'serious', '「静止的日蚀」。'),
      MONO('sylvia', 'serious', '他走到离我不远的地方停下。这个距离很讲究。足够说话。也足够我一转身就被追上。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '前三个人是你杀的。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '是。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '马尔科，与你并不同类。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '是。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '你先查到他杀了老板，咬了他，再让他来袭击我。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '是。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '什么时候咬的？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '昨夜。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '第四桩的马脚，您比我预计的找得还快。吊唁那天起，我就站在您身后。您看的每一样东西，我都看见了。那张纸折起来的时候，我就知道上面写了什么。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '所以你挑了正午。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '纸送到，他们会去翻店，翻到账本，再往下问——一个学徒，凭什么把传闻布置得分毫不差？再问下去，就问到了案发那几天每一双眼睛看见的东西。巡查表，旧磨坊，南街——卷宗里和我有关的字，迟早会被人挑出来，摆在一起。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '所以你需要一个故事，在我开口之前结束。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '传闻会停。调查组会离开。所有人都亲眼看见我和吸血鬼同时出现，也亲眼看见只有我救下了您。以后您出门，只需要带我一个。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '这对您更安全。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '也让你变得不可替代。' },
      T('罗文笑了一下。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '被二小姐需要，算不上什么可耻的愿望。' },
      T('他把短杖横在身前，没有摆出攻击姿势，反而像是在献上一柄剑。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '我在您六岁那年第一次见到您，就知道您和别人不一样。其他孩子看到死人会哭，您看的是靴底。七岁时，卷宗上写着兽袭，您却还记得第一案的细节。八岁，一整支调查组还在追一个不存在的吸血鬼，您已经找到了真正的第四案凶手。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '所以呢？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '所以我不想杀您。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '听起来不像夸奖。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '我想继续做您的侍卫。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '这个世界每天都有人死。盗匪、战争、魔兽、疾病，您救不了所有人。前三个死者是什么货色，您查过就会知道。我没有碰过公爵府里任何一个无辜的人，也从没想过伤害您的家人。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '塞姆。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '……' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '你刚刚漏了他。' },
      T('罗文握着短杖的手紧了一点。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '只要您答应，今后不会再有这种事。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '今天之后，没人会怀疑我。您只需要像以前一样信任我。我会是最安静、最可靠，也最不会背叛您的那个人。' },
      MONO('sylvia', 'serious', '从局面上看，这是一份很值得暂时接受的提议。我八岁。他是活了不知道多少年的血族。这里是夜晚的乱葬岗，离最近的巡逻路也远得很，喊破喉咙都未必有人应。我身后是马尔科的新坟，四下静得像另一座坟。先答应。回去。再从长计议。任何一个头脑正常的人都会这么选。罗文也在等我这么选。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '想活下去没有罪，害怕被怀疑也没有罪。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '你甚至可以在第一桩案子之后告诉我真相。我会替你找不需要杀人的办法。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '可你为了证明自己值得信任，先让信任你的人去死。为了证明自己不可替代，先毁掉所有可以替代你的人。' },
      T('薄冰从我脚下无声地铺开。', { sfx: 'magic', portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '这样的守护，我承担不起。' },
      T('我抬起手。冰刃在月光下成形。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '守护，当不了杀人的免罪符。' },
      T('冰刃射出。罗文侧身避开。一道冰刃擦过他的肩膀，另一道封住左侧，最后一道从地面向上刺出。他的速度比白天快得多，身体几乎在月光里拖出残影。我在他掠过的间隙里，点开了图鉴。', { bgm: 'upset', sfx: 'bad', portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }] }),
      MONO('sylvia', 'serious', '等阶这一栏，要亲眼看清一个人出手才会填上。罗文这一栏，空了两年。现在，它填上了。圣级。整个王国数得过来的人物，替我拉了两年的车帘。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '您不该一个人来。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '我知道。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '那为什么——' },
      T('一面冰墙在他身后合拢。罗文反手用短杖敲碎冰面，碎屑与冰晶一起飞散。他穿过裂口，五指直取我的手腕。我向后退。脚跟撞上一块墓碑。退无可退。罗文的手停在我喉咙前。', { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: false }], speaker: '罗文', text: '——还来？' },
      { speaker: '雷纳德', text: '——因为这一次，她身后还有人。' },
      N('第三个人的声音从更高处落下来。罗文猛地抬头。雷纳德叔叔正蹲在旁边一棵歪脖子树上，姿势不算潇洒，甚至有点像一只因为树枝太细而不敢乱动的大鸟。他打了个哈欠，从树上跳下来。', ['reno']),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '一个人查案，一个人赴约，临开打前还要说句漂亮话。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '你的主角瘾过够没有？'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'sylvia', '……差不多。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'sylvia', '再晚半拍，我就当你睡着了。'),
      DUO(['sylvia', '希尔维亚', 'normal'], ['reno', '雷纳德'], 'reno', '要求真高啊。我在树上喂了半天蚊子。'),
      DUO(['sylvia', '希尔维亚', 'normal'], ['reno', '雷纳德'], 'sylvia', '现在是秋天。'),
      DUO(['sylvia', '希尔维亚', 'normal'], ['reno', '雷纳德'], 'reno', '那就是别的什么虫，反正咬了我好几口。'),
      T('罗文动了。没有预兆。短杖顶端那圈冰蓝的环骤然裂开，一线黑光越过雷纳德，直奔我的心口。叔叔脚尖一勾。地上的一块碎石板像被无形的手掀起，斜挡在我面前。黑光撞上石板，整块石头从中间腐蚀出一个冒烟的洞。', { sfx: 'magic', portraits: [] }),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '偷袭一个八岁小孩。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '你这个侍卫当得确实挺有想法。'),
      {
        text: '他抬脚踩地。乱葬岗的土很松。罗文脚下瞬间塌下去一截。他刚要借力跃起，两侧的泥土已经合拢，像两只手扣住他的脚踝。',
        choices: [
          {
            text: '趁势施放蔓地薄冰与两道冰壁夹杖，直接收网活捉',
            lines: [
              T('他用杖点地，血色魔力向外炸开。土层被掀飞。雷纳德已经站在几块墓碑之间等他了。他没有和罗文正面比速度。指尖轻轻一抬，歪斜的石碑同时倾倒，把原本开阔的地方切成一条仅够一人通过的窄道。罗文唯有从中间穿过。叔叔在出口等他。一掌。罗文横杖格挡，整个人向后滑出数步。脚下正好是我刚才铺开的冰。他的重心偏了一瞬。够了。', { sfx: 'magic', portraits: [] }),
              T('冰层沿着小腿迅速向上冻结。罗文低喝一声，震碎右腿上的冰，左腿却慢了半步。叔叔抓住那半步，手掌按上他的肩膀，土系魔力顺着衣料向下灌入。地面升起几道石棱，卡住他的膝弯、手肘和后背。罗文反手把短杖刺向叔叔肋下。叔叔侧身。杖尖几乎擦过衣服。罗文真正盯上的，从头到尾都没换过人。'),
            ],
          },
          {
            text: '与雷纳德并肩出战（进入「乱葬岗活捉罗文」4星实战）',
            lines: [
              { battle: { stageId: 'rowan_graveyard', usePreset: true, fullRestore: true } },
            ],
          },
        ],
      },
      T('短杖脱手，旋转着飞向我。又是偷袭。我早有准备。两道冰壁在半空合拢，夹住短杖。杖上的环震动着发出尖锐嗡鸣，冰面一层层开裂，却没能再往前一寸。', { bg: 'bg-img-night bg-night', portraits: [] }),
      T('他五指收紧。卡住罗文的石棱同时闭合。一声闷响。罗文被牢牢压进地面，只剩右手还能动。他的手指刚抬起来，一根冰锥便钉穿袖口，把那只手摁在了土面上——钉的是袖口，皮肉分毫没碰。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '挺客气。', { bgm: 'relax1' }),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'sylvia', '留着问话。'),
      T('罗文挣了一下。石棱没有动。他终于安静下来，偏过头看我。', { bg: 'bg-img-night bg-night', portraits: [] }),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '原来您早有准备。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '嗯。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '什么时候联系的雷纳德大人？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '出门前。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '我没有看见信使。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '家里不止你一个侍卫。' },
      T('罗文闭了闭眼。这大概是整件事里，他头一回真正算错。'),
      DIM(['sylvia', '希尔维亚'], ['reno', '雷纳德'], '叔叔蹲下来，把那根短杖从碎冰里捡起，翻来覆去看了看。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '「静止的日蚀」。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '《传说魔杖考》里排得上号的东西。用它施展的魔法，护甲也好，屏障也好，一概拦不下——方才那一下，全亏石板够厚，替你挡下了那要命的一击。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '所以，'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '你到底怎么发现他不对劲的？'),
      MONO('sylvia', 'normal', '真实答案是四段冻结的记忆。是卡萨天文台没有预告的日蚀。是罗文比身体慢了半拍的影子。这些当然不能说。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'sylvia', '马尔科不可能知道我的路线。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'sylvia', '罗文却知道。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '就这个？'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'sylvia', '袭击开始前，他喊的是‘低头’。'),
      DIM(['sylvia', '希尔维亚'], ['reno', '雷纳德'], '叔叔挑眉。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'sylvia', '要是只看见有人从屋顶扑下来，正常会喊‘小心’，或者直接挡过来。他却提前知道头一击会从上面越过塞姆，直取我的头。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'sylvia', '而且他杀马尔科杀得太快。比起阻止攻击，更像在灭口。'),
      MONO('sylvia', 'normal', '这套理由有破绽。但足够合理。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '你就凭这些，让人给我塞了张纸条，叫我半夜跟着你来乱葬岗？'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'sylvia', '纸条上还写了别问。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '对。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '别问，跟着，等我先动手。你给自家叔叔安排得明明白白啊。'),
      DUO(['sylvia', '希尔维亚', 'smile'], ['reno', '雷纳德'], 'sylvia', '你不还是来了吗？'),
      DUO(['sylvia', '希尔维亚', 'smile'], ['reno', '雷纳德'], 'reno', '谁让你是我侄女。'),
      T('他把那根杖往肩上一扛，站起身。没有追问。没有问我为什么能记得那么多，也没有问我手里还压着什么别的证据。他只是相信我不会拿自己的命开一个毫无准备的玩笑。这就够了。', { portraits: [] }),
      T('远处终于传来马蹄声。叔叔事先安排的人到了。罗文被带走时倒也配合。他经过我身边，停了一下。'),
      { bgm: 'emotional1', portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '二小姐。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '嗯？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '如果当初我先告诉您，结果会不一样吗？' },
      T('我想了想。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '会。' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: false }], speaker: '罗文', text: '您会留下我？' },
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '不知道。' },
      T('我看着他。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'serious', active: true }], speaker: '希尔维亚', text: '但塞姆会活着。' },
      T('罗文没有再说话。', { portraits: [] }),

      // —— 第六幕：尾声·拆卷结案与移交保管「静止的日蚀」 ——
      T('四桩案子后来被重新拆开。前三桩归罗文。第四桩归马尔科。我那张纸，当天晚上才送进调查组的门。听说文书官带着人按纸上写的翻了半宿：那把双齿冲子，在料箱最底下；账本，其实还在老板卧室的床板底下，马尔科甚至没找到，亏空那一笔记在马尔科名下，末页还写着第二天要送他去治安所；台阶缝里的布片、沟口的血，一样一样，都在纸上写过。', { bg: 'bg-img-study bg-study', loc: 'study', bgm: 'relax1', portraits: [] }),
      T('被带走的更夫也放了出来。隔日文书官来府里回话，临走时问我，这些是从哪儿看出来的。'),
      { portraits: [{ id: 'sylvia', slot: 'left', emo: 'normal', active: true }], speaker: '希尔维亚', text: '先学会看靴底。' },
      MONO('sylvia', 'normal', '他没听懂。没听懂就对了。'),
      T('卡尔保住了手臂，可惜往后很长一段时间不能握剑。塞姆的名字被刻进公爵府护卫厅的纪念墙，刻得很深。他兜里那些没发完的饴糖，后来由卡尔做主，分给了护卫队新来的年轻人——按他的说法，塞姆肯定乐意。关于吸血鬼的传闻又飘了好些日子，好在真相公开之后，蒜和银器的价钱总算慢慢落了回去。', { portraits: [] }),
      T('父亲问我为什么擅自夜里出城。我说，是叔叔带我去的。叔叔在旁边看了我一眼。然后面不改色地点头。'),
      DUO(['claude', '父亲'], ['reno', '雷纳德'], 'reno', '对，我带的。'),
      DIM(['claude', '父亲'], ['reno', '雷纳德'], '父亲罚他抄了好几遍公爵府夜间出行规章。我全身而退。这大概就是有叔叔的好处。'),
      T('至于「静止的日蚀」，它作为证物被封进了公爵府地下库房。雷纳德叔叔把封存文书递给我时，特意用手指敲了敲那只黑色匣子。', { portraits: [] }),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'reno', '这东西最好永远别再拿出来。'),
      DUO(['sylvia', '希尔维亚'], ['reno', '雷纳德'], 'sylvia', '嗯。'),
      T('当时的我也是这么想的。不过，所谓“永远”，通常都没有想象中那么长。入冬前，库房清点证物，要重新登记造册。文书官忙不过来，我替他跑了趟地下。', { portraits: [] }),
      T('黑匣子打开，我把那根短杖拿出来，掸了掸灰。深蓝的杖身上，那圈冰蓝的环还在无声地转。环心的黑核静在原处，纹丝不动。叮。'),
      T('系统没跟我商量，把杖直接收进了背包。'),
      MONO('sylvia', 'normal', '我在登记簿上写下：证物「静止的日蚀」，移交保管。效果一虽然用不了，但效果二嘛……我把登记簿合上，抱着它走上台阶。快入冬了。这根短杖的气质，和冬天还挺搭。', {
        flag: 'ch_interlude_white_night',
        do: () => {
          if (_interludeSaved) {
            S.ageY = _interludeSaved.ageY;
            S.phase = _interludeSaved.phase;
            S.loc = _interludeSaved.loc;
            _interludeSaved = null;
          } else {
            S.ageY = Math.max(S.ageY, 8);
            if (LOCS.study) LOCS.study.unlock = true;
            S.loc = 'study';
          }
          updateHUD();
        },
        freeRoam: true,
      }),
    ],
  };

  global.STORY_VOL4_CHAPTERS = STORY_VOL4_CHAPTERS;
  global.STORY_VOL4_SCENES = SCENES;
})(typeof window !== 'undefined' ? window : globalThis);
