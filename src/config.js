// 再拧一颗就下班 —— 全部数值只写在这里。
// 改完必须重跑：node scripts/simulate.js
//
// 钱在内部一律用整数，1 个内部单位 = 1/8 元。
// 为什么是 8：做对一次 0.25 元，擦灰时工钱还要减半，再粗的单位就凑不出整数。
// 为什么降到 0.25：一天两个半天把操作数翻成 144，但成本那一侧动不了——
// COPY.md 的台词把住宿费 3 块、盖饭 8 块、罚款 2 块、中介费 50 块钉死了，
// 涨成本就是改文案，所以只能降单价。这样一天的收入和原来 72 操作时一样，
// DEV.md 那张跑过 500 局的模拟表和结局分档都不用重调。
//
// 写配置时一律用 yuan() 包一层：读到的是元，存进去的是整数，中间不再有换算层。

export const UNIT_PER_YUAN = 8;
const yuan = (n) => Math.round(n * UNIT_PER_YUAN);

/** 只给显示用。内部整数 -> 元，去掉多余的 0 */
export const toYuan = (n) => Number((n / UNIT_PER_YUAN).toFixed(2));

export const CONFIG = {
  GAME_NAME: '再拧一颗就下班',

  // —— 时间结构 ——
  // 一个半天 = 三个工位依次做，45 × 3 + 换位 ≈ 2.3 分钟。两个半天凑一天。
  maxDay: 10,
  halvesPerDay: 2,
  stationSec: 45,
  switchSec: 1.5,
  opsPerStation: 24,
  stationOrder: ['pick', 'screw', 'label'],

  // —— 开局 ——
  start: { company: yuan(500), me: yuan(-50), spirit: 80, world: 60 },

  // —— 每个操作 ——
  ok: { company: yuan(10), me: yuan(0.25) },
  bad: { company: yuan(-20), me: yuan(-0.25) },

  debtFloor: yuan(-80),   // 每天结算时最多欠到这里
  dormFee: yuan(3),
  dustRate: 0.5,          // 擦灰：公司照常 +10，你的工钱减半

  // —— 底薪 ——
  // 文档里没有这一项，按 Lukas 2026-12-28 的要求加：每天有底薪，不高，
  // 良率一直保持 80% 会往上涨一点。底薪定在 3 元是为了正好抵住宿费——
  // 干满一天至少不用倒贴床位，这是玩家能从精神 0 里爬出来的唯一地板。
  basePay: {
    base: yuan(3),
    goodRate: 0.8,      // 当天良率 ≥ 80% 算达标
    minOps: 60,         // 当天至少做够 60 个才参与判定，防止靠摸鱼刷高良率
    raise: yuan(0.5),   // 每达标一天升一级，每级多 0.5 元
    maxLevel: 6,        // 封顶 +3 元
    dropOnMiss: 1       // 没达标退一级，不清零
  },

  bonus: { streak: 20, streakPay: yuan(1), perfectDay: yuan(2) },
  fine: { everyBad: 4, badPay: yuan(2), idleSec: 5, idleMiss: 3, idlePay: yuan(2) },

  // —— 加班 ——
  // 只接在下半天后面。pay 是固定一笔，不按件计：按 15 × 单价 + 12 算的话，
  // DEV.md「加班费与少睡的代价大致抵消」就不成立了。
  // 做错照扣你的钱，也照样计入每 4 个一罚（Lukas 2026-12-28）。
  // 这 15 次计入当天良率，所以加班做砸了会打断底薪连涨。
  // spiritStack：连着加班，精神代价逐日加重（-25、-35、-45…）。
  // 不加这一条的话 12 元平不掉——一天工资才 21.6 元，30 秒赚半天，
  // 再狠的慢速惩罚也只值 8.6 元。改惩罚的形状，不改力度。
  // maxStreak：连着加班的上限。加班费 12 元在数学上平不掉——精神能用 8 块钱的盖饭
  // 买回来（0.23 元/点），加班是以 0.48 元/点卖精神，只要加班费高于 25 × 0.23 ≈ 5.7 元，
  // 「加班完第二天吃盖饭」就是稳赚的套利，而盖饭 8 块被 COPY.md 钉死。
  // 所以不削加班费，改成不让它当策略：连加两天必须歇一天。
  overtime: { sec: 30, ops: 15, pay: yuan(12), spirit: -25, spiritStack: -10, maxStreak: 2, skipsDinner: true },

  // —— 精神 ——
  halfDaySpirit: -10,     // 每个半天 -10，一天合计 -20
  slow: [
    { below: 20, rate: 0.6 },
    { below: 50, rate: 0.8 }
  ],

  // 精神归零 = 丧气不想工作。负面给足，但底薪保着地板，不至于锁死。
  burnout: {
    skipStations: 1,   // 跳过当天第一个还没被机器顶掉的工位
    rate: 0.6,         // 剩下的工位继续吃最低档的慢速
    noOvertime: true,  // 丧气了加不动班。顺便堵掉「精神 0 后加班零代价」的漏洞
    idleSec: 3,        // 偷懒判定从 5 秒收紧到 3 秒
    noJuice: true      // 做对不弹跳、不出声，画面上也没反馈
  },

  food: {
    none:  { price: yuan(0), spirit: 5 },
    bun:   { price: yuan(2), spirit: 10 },
    rice:  { price: yuan(8), spirit: 35, freeBad: 3 },
    drink: { price: yuan(5), spirit: 22, easySec: 10 }
  },

  // 公司累计净赚（不含开局 500）。翻倍过：一天两个半天，产出是原来的两倍，
  // 不翻倍的话完美玩第 1 天就换机器。现在依旧落在第 2、4、7 天。
  machinesAt: [yuan(2800), yuan(5600), yuan(9600)],

  // gapSec 是他不在场的时间——他不是一直站在那儿，走掉再回来，出现才有压迫感
  foreman: { gapSec: [11, 18], staySec: [2.5, 3.5], warnSec: 1, rate: 2 },

  // 同事偶尔从背后走过去，有时搭句话。产线上只有你和组长的话像个空厂
  mate: { gapSec: [8, 16], talkChance: 0.45 },

  // 西装领导：来之前有预警，在场时停手超过 idleSec 当场开除
  // idleSec 要比组长那条（fine.idleSec = 5 秒）短，但不能短到老实干活的人也被抓。
  // 判定复用工位自己的 sinceAction，它已经分清了「该动手没动手」和「忍住不点」。
  exec: { firstSec: [45, 80], gapSec: [70, 110], warnSec: 3.2, staySec: 7, idleSec: 3.5 },

  // 台词：两句之间至少隔 8 秒；冷却期间来了新的，只有奖罚这类重要的能插队。
  lines: { gapSec: 8, bubbleMs: 1500, important: ['bonus', 'fine', 'idleFine', 'perfectDay'] },

  // 组长「公司今天亏钱 / 大赚」的线。文档里没写，这里补：
  // 当天净赚为负算亏；80% 良率一天约赚 576 元，满勤无错约 1440，所以 1000 算大赚。
  // payslipBig 是工资条上主角那句「公司今天赚 200 以上」，200 被 COPY.md 钉死，不要动。
  dayTag: { bigDay: yuan(1000), payslipBig: yuan(200) },

  // 世界精神状态按天记：当天发生过就算一次，不按次数累加。
  world: { overtime: -10, fine: -5, rest: 5, rice: 5, bonus: 5 },

  // —— 画面 ——
  // 设计尺寸 780 × 1380，等比缩放。最小点击区域 88 × 88。
  layout: {
    w: 780, h: 1380,
    topBar: 170,          // 顶部两本账占的高度
    horizon: 700,         // 墙和地的交界，组长踩在这条线上
    foremanY: 700,        // 组长的脚底（他在传送带后面走）
    beltY: 880,           // 中间那排传送带的中线，工位在这一排动手
    beltH: 86,            // 单排的高度
    lanes: [782, 880, 978],   // 三排。只有中间那排是你的活，上下两排一直在走
    laneGap: 12,
    benchY: 1120,         // 近景工作台边缘，主角的手搭在这儿
    zoneX: 390,           // 工作区中心（打螺丝、贴包装在这里动手）
    hintY: 1330,          // 底部手势提示
    tapPad: 1.2,          // 点击范围比图形大 20%
    minTap: 88
  }
};
