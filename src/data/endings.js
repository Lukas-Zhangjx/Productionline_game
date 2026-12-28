// 22 个结局，文字从 docs/COPY.md 原样搬来，一个字没改。
// 12 个主动辞职按带走的钱分档，10 个由公司或意外触发。

/** 主动辞职：band 是带走的钱（元），区间见 rules/ending.js */
export const QUIT_ENDINGS = [
  { id: 'q_bai', band: 0, title: '白干冠军', text: '钱刚够买一张站票，站了十一个小时。旁边大哥看我可怜，让我靠会儿，靠的是我自己的行李。' },
  { id: 'q_hui', band: 0, title: '回头客', text: '出了厂门，诚信哥靠在车上等我，说这回真包吃住。我说你上回也这么说。他说对呀，上回没包吗？我想了想，上车了。' },
  { id: 'q_ti', band: 0, title: '体验派', text: '我跟我妈说，我是去体验生活的。她看了看我的手，给我盛了两碗饭。第三碗是我自己盛的。' },

  { id: 'q_cipin', band: 1, title: '次品合伙人', text: '在村口摆摊卖风扇，货都是厂里的次品。有个大爷一开，往后退了两步，说这个劲儿大，买了俩。' },
  { id: 'q_daoshi', band: 1, title: '人生导师', text: '村里请我讲怎样进大厂。我说厂确实大，从宿舍走到车间要二十分钟。底下都在记。' },
  { id: 'q_shumen', band: 1, title: '熟门熟路', text: '去送外卖，第一单就送到原来的车间。组长点的鸡腿饭，给了五星，备注写着：来晚了，扣两块。' },

  { id: 'q_naicha', band: 2, title: '奶茶股东', text: '开了家奶茶店，头一个月卖出三百杯，我喝了一百五。我是店里最大的客户。' },
  { id: 'q_yisheng', band: 2, title: '仇人的医生', text: '学了修机器人，第一单就是回厂修顶掉我的那台。拧紧一颗螺丝，收八十。以前拧一颗五毛。' },
  { id: 'q_dingliu', band: 2, title: '螺丝区顶流', text: '拍打螺丝的视频火了，三万粉丝，全是同行。他们下了班，躺在床上看我上班。' },

  { id: 'q_xinzu', band: 3, title: '新任组长', text: '自己开了个厂。第一天开会，我张嘴就是“公司就是咱的家”。说完摸了摸肚子，好像也大了一点。' },
  { id: 'q_fengshui', band: 3, title: '风水轮流转', text: '老厂倒了，我买了下来。组长来面试，我问他有什么特长，他说影子大。' },
  { id: 'q_liangkuai', band: 3, title: '凉快人', text: '我给车间装了四十台风扇，全打开。工资条吹得满天飞，组长追着跑。我在门口站了一会儿，真凉快。' }
];

/**
 * 公司或意外触发。when 是额外条件，不写就是这个事件的保底结局。
 * 条件多的优先，同级随机，没解锁过的优先。
 */
export const EVENT_ENDINGS = [
  { id: 'e_yiji', on: 'bankrupt', when: {}, title: '一己之力', text: '老板连夜搬走了，剩组长在车间数椅子。他数了两遍，问我坐的这把算不算。' },
  { id: 'e_jiandie', on: 'bankrupt', when: { day1: true }, title: '商业间谍', text: '我上了一天班，厂没了。对面工厂寄来一封感谢信，还问我下周有没有空。' },
  { id: 'e_weiyi', on: 'bankrupt', when: { rich60: true }, title: '唯一赢家', text: '厂倒了，全厂就我挣着钱。散伙饭上大家都看着我，我低头吃菜，吃得特别慢。' },

  { id: 'e_guangrong', on: 'automated', when: {}, title: '光荣下岗', text: '我戴着大红花，两排机器人敲锣打鼓送我。奖品是一台小风扇，看编号是我装的，没敢开。' },
  { id: 'e_banzhang', on: 'automated', when: { rich60: true }, title: '机器人班长', text: '我考了操作证，留下来管这三台机器。组长现在喊我老师。机器喊我“错误 07”。' },
  { id: 'e_yangji', on: 'automated', when: { few5: true }, title: '人形样机', text: '工程师说，机器的动作全是照着我学的。我看了一会儿，第二台连挠背都学去了。' },
  { id: 'e_daotie', on: 'automated', when: { inDebt: true }, title: '倒贴上班', text: '三台机器都有保修，坏了有人管。我有一张欠条，也有人管。' },

  { id: 'e_benpin', on: 'hungry', when: {}, title: '次品本品', text: '我趴在传送带上睡着了，被当成次品拣了出来。我看了看自己，判得没毛病。' },
  { id: 'e_kexing', on: 'bossAngry', when: {}, title: '组长克星', text: '组长急得自己上手，连错六个。他看看我，我看看他。那天谁也没提扣钱的事。' },
  { id: 'e_shaji', on: 'fired', when: {}, title: '杀鸡儆猴', text: '领导走的时候拍了拍我的肩膀，说年轻人要能吃苦。第二天车间贴了张纸，说要向我学习，别像我。' },
  { id: 'e_manqin', on: 'contract', when: {}, title: '满勤战士', text: '合同到期，诚信哥开车来接我去下一家，还帮我拎行李。行李费二十，他说先欠着，他信我。' }
];

export const ALL_ENDINGS = [...QUIT_ENDINGS, ...EVENT_ENDINGS];

/** 离职证明与分享，文字也来自 COPY.md */
export const CERT = {
  body: '兹证明该员工在本厂工作 {天数} 天，为公司赚了 {公司} 元，自己带走 {我} 元。特授予称号「{称号}」。',
  last: '离职时世界精神状态，{指数}。',
  share: '我在风扇厂干了 {天数} 天，拿到称号「{称号}」。那个车间没有风扇。',
  locked: '？？？'
};
