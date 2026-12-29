// 全部台词从 docs/COPY.md 原样搬来，一个字都没改。
// 要加台词或改字，先改 COPY.md，并按它开头那节的写法规则来，再同步到这里。
// on 的取值：bonus fine idleWarn idleFine recover lossDay bigDay
//           machine overtime rest sleepy perfectDay oversleep

export const BOSS_LINES = [
  { id: 'boss_bonus_01', on: 'bonus', when: {}, text: '拿着！别告诉别人，我已经告诉所有人了。' },
  { id: 'boss_bonus_02', on: 'bonus', when: {}, text: '今晚加个蛋。算了，加半个。' },
  { id: 'boss_bonus_03', on: 'bonus', when: {}, text: '我当年也这么快，后来食堂开了。' },
  { id: 'boss_bonus_04', on: 'bonus', when: {}, text: '连对二十个！我数到十二就乱了。' },
  { id: 'boss_bonus_05', on: 'bonus', when: {}, text: '好好干，明年我这位置还是我的。' },

  { id: 'boss_perfect_01', on: 'perfectDay', when: {}, text: '一个都没错？我得重新数一遍。' },
  { id: 'boss_perfect_02', on: 'perfectDay', when: {}, text: '今天没扣着你钱，心里空落落的。' },

  { id: 'boss_fine_01', on: 'fine', when: {}, text: '这风扇装得好啊，一开，人往后退！' },
  { id: 'boss_fine_02', on: 'fine', when: {}, text: '凑齐四个了，够开一桌麻将。' },
  { id: 'boss_fine_03', on: 'fine', when: {}, text: '扣两块。我替你心疼了一下，好了。' },
  { id: 'boss_fine_pick', on: 'fine', when: { station: 'pick' }, text: '这片你也放过去？它自己都不好意思。' },
  { id: 'boss_fine_screw', on: 'fine', when: { station: 'screw' }, text: '你这螺丝拧得，比我腰带还松。' },
  { id: 'boss_fine_label', on: 'fine', when: { station: 'label' }, text: '这标签，我歪着头看了半天。' },

  { id: 'boss_idlewarn_01', on: 'idleWarn', when: {}, text: '你这是上班，还是给传送带送行？' },
  { id: 'boss_idlewarn_02', on: 'idleWarn', when: {}, text: '扇叶都等困了。' },
  { id: 'boss_idlewarn_03', on: 'idleWarn', when: {}, text: '我走一圈回来，你还是这个姿势。' },
  { id: 'boss_idlewarn_04', on: 'idleWarn', when: {}, text: '我这么胖，都比你动得多。' },

  { id: 'boss_idlefine_01', on: 'idleFine', when: {}, text: '你慢慢来，我扣得快。' },
  { id: 'boss_idlefine_02', on: 'idleFine', when: {}, text: '摸鱼我干了二十年，你这手太生。' },

  { id: 'boss_recover_01', on: 'recover', when: {}, text: '哎？活过来了！' },
  { id: 'boss_recover_02', on: 'recover', when: {}, text: '早这样，刚才那两块就不扣了。也不退。' },

  { id: 'boss_loss_01', on: 'lossDay', when: {}, text: '公司就是咱的家，今天家里漏风。' },
  { id: 'boss_loss_02', on: 'lossDay', when: {}, text: '老板来电话了，没说话，光叹气。' },
  { id: 'boss_loss_03', on: 'lossDay', when: {}, text: '今天这账，我按了三遍计算器。' },

  { id: 'boss_big_01', on: 'bigDay', when: {}, text: '奖你一张奖状，背面还能记账。' },
  { id: 'boss_big_02', on: 'bigDay', when: {}, text: '老板高兴，说要请大家喝水。' },
  { id: 'boss_big_03', on: 'bigDay', when: {}, text: '老板换车了，照片给你们看一眼。' },

  { id: 'boss_machine_01', on: 'machine', when: {}, text: '来，叫师弟。' },
  { id: 'boss_machine_02', on: 'machine', when: {}, text: '它不吃饭不睡觉，也不听我讲话。' },

  { id: 'boss_ot_01', on: 'overtime', when: {}, text: '主动加班！太感动了，那我先下班了。' },
  { id: 'boss_ot_02', on: 'overtime', when: {}, text: '灯给你留着，走的时候记得关。' },
  { id: 'boss_ot_news', on: 'overtime', when: { news: true }, text: '新闻说世界不太好。跟你没关系，继续。' },

  { id: 'boss_rest_01', on: 'rest', when: {}, text: '去吧去吧，给我留个鸡腿。' },
  { id: 'boss_rest_02', on: 'rest', when: {}, text: '今天盖饭有肉，在底下，得找。' },

  { id: 'boss_sleepy_01', on: 'sleepy', when: {}, text: '你眼睛闭着的？哦，睁着呢。' },
  { id: 'boss_oversleep_01', on: 'oversleep', when: {}, text: '早啊，都中午了。' },

  // 西装领导要来了，组长先慌
  { id: 'boss_warn_01', on: 'bigBossWarn', when: {}, text: '领导下来了！都给我动起来！' },
  { id: 'boss_warn_02', on: 'bigBossWarn', when: {}, text: '把烟掐了，把手机收了，笑一个。' },
  { id: 'boss_warn_03', on: 'bigBossWarn', when: {}, text: '他问什么你都说挺好的。' },
  { id: 'boss_gone_01', on: 'bigBossGone', when: {}, text: '走了走了，该干嘛干嘛。' },
  { id: 'boss_gone_02', on: 'bigBossGone', when: {}, text: '刚才那个笑，我脸都僵了。' }
];

/** 西装领导自己说的 */
export const EXEC_LINES = [
  { id: 'exec_01', on: 'bigBossHere', text: '这条线，一天多少产值？' },
  { id: 'exec_02', on: 'bigBossHere', text: '我看了报表，不太好看。' },
  { id: 'exec_03', on: 'bigBossHere', text: '年轻人要能吃苦，我当年也是这么过来的。' },
  { id: 'exec_fire', on: 'fired', text: '这位同志，你不用干了。' }
];

/** 同事路过时说的 */
export const MATE_LINES = [
  '哥们儿，这活干几天了？',
  '我昨天梦见我辞职了，醒了还在这儿。',
  '食堂今天盖饭有肉，我没抢着。',
  '你别跟组长说，我刚才坐了十分钟。',
  '干满这个月我就走，上个月也是这么说的。'
];

/** 开场漫画 3 格：诚信哥说的，和主角心里想的 */
export const INTRO_PANELS = [
  { agent: '没考上？好事啊！考上了还得交四年学费。', inner: '我算了一下，好像是这个理。' },
  { agent: '风扇厂，夏天上班，你想想多凉快。', inner: '我进车间找了一圈，风扇都在箱子里。' },
  { agent: '中介费五十，先欠着，哥信你。', inner: '我活了十八年，头一回有人肯借我钱。' }
];

/** 每天开工：主角的一句话，配当天的日期 */
export const DAY_OPENERS = [
  '宿舍八个人，就一个插座。我排在第八。',
  '我妈问上班累不累。我说还行，有地方站。',
  '今天食堂有盖饭。我看了它很久，它八块。',
  '新来的叫我老师傅。我来了四天。',
  '晚上热得睡不着，我去仓库门口蹲了会儿，门缝有风。',
  '照镜子觉得自己瘦了。后来发现是镜子裂了。',
  '听说干满一周有惊喜。惊喜是第八天。',
  '做梦都在拧螺丝。醒来一看，床架子结实多了。',
  '组长今天喊我名字了。喊错了，但是冲着我喊的。',
  '合同最后一天。我把工牌擦了擦，照片上那人挺精神的。'
];

/** 工资条下面主角那句，按顺序取第一条符合的 */
export const PAYSLIP_LINES = [
  { id: 'pay_clear', text: '不欠钱了。手里没几个子儿，但是都姓我。' },
  { id: 'pay_loss', text: '上了一天班，亏了。早知道在宿舍躺着亏。' },
  { id: 'pay_fined', text: '罚款两块。明天那个馒头没了。' },
  { id: 'pay_bonus', text: '奖金我单独放了一个口袋。' },
  { id: 'pay_debt', text: '算了半天，我现在的身价是负的。' },
  { id: 'pay_big', text: '公司赚了 {公司}，我赚了 {我}。我俩都挺努力的。' },
  { id: 'pay_other', text: '住宿费三块。我那张床靠厕所，方便。' }
];

/** 食堂吃完的一句话 */
export const FOOD_LINES = {
  none: '喝了三碗免费的汤。汤很清，能看见我。',
  bun: '越嚼越甜，刚甜就没了。',
  rice: '我把肉埋在饭底下，吃着吃着忘了，又高兴了一回。',
  drink: '喝完心跳得厉害，看传送带都有点喜欢。',
  none2: '在食堂门口闻了两圈，今天算吃过了。'
};

/** 电视新闻，每条前面都播：今日世界精神状态，{指数}。 */
export const NEWS = {
  '80-100': [
    '全球打工人准点下班，在路上碰见，都有点不好意思。',
    '多地闹钟反映，还没响，人自己醒了。',
    '本台记者今天也准点下班，这条是昨天录的。'
  ],
  '60-79': [
    '世界情绪稳定，主要靠奶茶。',
    '受访者表示还行。记者又问了一遍，他说，还行吧。',
    '有人今天笑了。经核实，是手机黑屏，看见了自己。'
  ],
  '40-59': [
    '世界回复“收到”，没有加表情。',
    '专家建议大家早点睡。专家是凌晨两点建议的。',
    '周一情绪仍在蔓延，今天是周四。'
  ],
  '20-39': [
    '多国闹钟集体请假。',
    '有人在电梯里站了十分钟，忘了按楼层。',
    '本台主持人今天来了。人来了。'
  ],
  '0-19': [
    '地球申请调休，未获批准。',
    '今天没有新闻，大家都没力气出事。',
    '天气预报说明天有太阳，太阳说再看看。'
  ]
};

// 工位底下那行小字：当前这个手势怎么做。和 STATION_NAMES 放一起，
// 免得同一个工位的两种叫法散在两个文件里。
export const STATION_HINTS = {
  pick: '坏的点一下',
  screw: '按住拧，到位松手',
  label: '把标签拖到箱子上',
  dust: '把灰点掉'
};

export const STATION_NAMES = { pick: '拣次品', screw: '打螺丝', label: '贴包装', dust: '擦灰' };
