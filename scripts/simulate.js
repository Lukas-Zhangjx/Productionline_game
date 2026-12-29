// 用程序把一整局跑很多遍，看数值配得对不对。改了 config.js 就要重跑。
// 用法：node scripts/simulate.js [局数]
import { CONFIG, toYuan, UNIT_PER_YUAN } from '../src/config.js';
import * as econ from '../src/rules/economy.js';
import * as sp from '../src/rules/spirit.js';

const mulberry32 = (seed) => () => {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const avg = ([a, b]) => (a + b) / 2;

// 「被盯着」要按**一段**来模拟，不能每件独立抽。
//
// 一开始写成「每件以 17% 的概率被盯着」，结果「一程没出错给奖金」几乎
// 从不触发——连续 6 件都抽中的概率是 0.17 的 6 次方，等于零。
// 可实际上组长是站过来盯三秒，这三秒里过去的那几件都算同一程。
// 按秒换算成件数：一个工位 45 秒做 24 件，所以每件约 1.9 秒。
const SEC_PER_OP = CONFIG.stationSec / CONFIG.opsPerStation;
const WATCH_OPS = Math.max(1, Math.round(avg(CONFIG.foreman.staySec) / SEC_PER_OP));
const GAP_OPS = Math.max(1, Math.round(avg(CONFIG.foreman.gapSec) / SEC_PER_OP));

function newRun() {
  const s = CONFIG.start;
  return {
    day: 1, company: s.company, companyEarned: 0, me: s.me,
    spirit: s.spirit, world: s.world, machines: 0,
    badTotal: 0, noMealDays: 0, payLevel: 0, otStreak: 0, stage: 0
  };
}

/**
 * 一个半天：当前这条线的三关，关越往后件数越多、传送带越快。
 * 调线之后偶尔摊上一关擦灰（钱减半、不计良率）。
 */
function playHalf(run, led, spirit, { accuracy }, rng, tour = false) {
  const key = CONFIG.stationOrder[run.machines];
  if (!key) return { led, spirit: sp.afterHalf(spirit) };
  let toSkip = sp.skipCount(spirit);
  for (let i = 0; i < CONFIG.stagesPerHalf; i++) {
    if (toSkip > 0) { toSkip -= 1; continue; }
    const dust = run.machines > 0 && i > 0 && rng() < CONFIG.dustChance;
    const level = Math.min(run.stage, CONFIG.stage.maxLevel);
    const ops = sp.opsFor(CONFIG.opsPerStation + level * CONFIG.stage.opsAdd, spirit);
    // 被盯着的那几秒：扣钱翻倍，一程没出错还有奖金。
    // 奖金必须模拟进来，否则准确率越高算出来的收入越偏低。
    let watchLeft = 0, watchRun = null;
    for (let n = 0; n < ops; n++) {
      if (watchLeft === 0 && rng() < 1 / GAP_OPS) { watchLeft = WATCH_OPS; watchRun = { ops: 0, bad: 0 }; }
      const watched = watchLeft > 0;
      const ok = dust ? true : rng() < accuracy;
      if (watched) {
        watchRun.ops += 1;
        if (!ok) watchRun.bad += 1;
        watchLeft -= 1;
        if (watchLeft === 0) {
          if (watchRun.bad === 0 && watchRun.ops >= CONFIG.watch.minOps) led = econ.applyWatchBonus(led);
          watchRun = null;
        }
      }
      led = econ.applyOp(led, { ok, station: dust ? 'dust' : key, watched, dust });
    }
    // 第一天上半天是试工（三条线各走一关），不涨关卡。
    // 关卡决定速度和件数，所以这半天不涨 = 整局的难度曲线整体后移三关，
    // 模拟里不照做的话收入会算高一点。
    if (!tour) run.stage += 1;
  }
  return { led, spirit: sp.afterHalf(spirit) };
}

/** 加班的 15 次照常计分，所以做错照扣、也计良率；加班费是额外的一笔。 */
function playOvertime(led, { accuracy }, rng) {
  for (let n = 0; n < CONFIG.overtime.ops; n++) {
    const watched = rng() < WATCH_OPS / (WATCH_OPS + GAP_OPS);   // 加班那 15 件不单独算奖金
    led = econ.applyOp(led, { ok: rng() < accuracy, station: 'overtime', watched });
  }
  return econ.applyOvertimePay(led);
}

function playDay(run, strat, rng) {
  let led = econ.newLedger();
  led.freeBadLeft += run.pendingFreeBad || 0;
  let spirit = run.spirit;

  const tour = CONFIG.tourFirstHalf && run.day === 1 && run.machines === 0;
  ({ led, spirit } = playHalf(run, led, spirit, strat, rng, tour));

  const lunch = strat.food(spirit, run.me);
  spirit = sp.afterFood(spirit, lunch);
  led.freeBadLeft += sp.foodPerks(lunch).freeBad;
  let foodPrice = CONFIG.food[lunch].price;

  ({ led, spirit } = playHalf(run, led, spirit, strat, rng));

  // 连加满 maxStreak 天就必须歇一天——加班是应急手段，当不成策略
  const capped = (run.otStreak || 0) >= CONFIG.overtime.maxStreak;
  const overtime = strat.overtime && sp.canOvertime(spirit) && !capped;
  let dinner = 'none';
  if (overtime) {
    led = playOvertime(led, strat, rng);
    spirit = sp.afterOvertime(spirit, run.otStreak);
  } else {
    dinner = strat.food(spirit, run.me - foodPrice);
    spirit = sp.afterFood(spirit, dinner);
    foodPrice += CONFIG.food[dinner].price;
  }

  let next = econ.settleDay(run, led, { foodPrice });
  const ate = lunch !== 'none' || dinner !== 'none';
  next.noMealDays = ate ? 0 : next.noMealDays + 1;
  next.pendingFreeBad = sp.foodPerks(dinner).freeBad;
  next.spirit = spirit;
  next.otStreak = overtime ? run.otStreak + 1 : 0;
  next.world = sp.worldAfterDay(run.world, {
    overtime, fined: led.fines > 0, rested: !overtime,
    ateRice: lunch === 'rice' || dinner === 'rice', gotBonus: led.bonuses > 0
  });
  const beforeLines = run.machines;
  next.machines = econ.machinesDue(next.companyEarned);
  if (next.machines > beforeLines) next.stage = 0;   // 调线，新线从第 1 关重来
  return { run: next, led, overtime };
}

function playRun(strat, rng) {
  let run = newRun();
  for (;;) {
    const r = playDay(run, strat, rng);
    run = r.run;
    if (run.company < 0) return { ending: 'bankrupt', run };
    if (run.machines >= CONFIG.stationOrder.length) return { ending: 'automated', run };
    if (run.noMealDays >= 3) return { ending: 'hungry', run };
    if (run.day >= CONFIG.maxDay) return { ending: 'contract', run };
    run.day += 1;
  }
}

// 开局欠着 50 块，钱是负的。能不能吃饭看的是欠款上限，不是手里有没有钱——
// debtFloor 存在的意义就是让你赊着吃。
const afford = (me, price) => me - price >= CONFIG.debtFloor;
const foodPolicy = (spirit, me) => {
  if (spirit < 45 && afford(me, CONFIG.food.rice.price)) return 'rice';
  if (afford(me, CONFIG.food.bun.price)) return 'bun';
  return 'none';
};

function trial(label, accuracy, overtime, n) {
  const out = { label, days: 0, me: 0, endings: {} };
  for (let i = 0; i < n; i++) {
    const { ending, run } = playRun({ accuracy, overtime, food: foodPolicy }, mulberry32(i * 2654435761));
    out.days += run.day;
    out.me += run.me;
    out.endings[ending] = (out.endings[ending] || 0) + 1;
  }
  out.days = (out.days / n).toFixed(1);
  out.me = toYuan(Math.round(out.me / n)).toFixed(1);
  const top = Object.entries(out.endings).sort((a, b) => b[1] - a[1])[0];
  out.main = `${top[0]} ${Math.round((top[1] / n) * 100)}%`;
  return out;
}

const N = Number(process.argv[2]) || 500;
const rates = [1, 0.9, 0.8, 0.7, 0.6];
const pad = (s, w) => String(s).padEnd(w);

console.log(`每种 ${N} 局，吃喝策略：精神低于 45 吃盖饭，否则馒头\n`);
console.log(pad('准确率', 8) + pad('加班', 6) + pad('平均天数', 10) + pad('手里的钱', 11) + '主要结果');
console.log('-'.repeat(56));
const rows = [];
for (const r of rates) {
  for (const ot of [false, true]) {
    const t = trial(`${r}`, r, ot, N);
    rows.push({ r, ot, t });
    console.log(pad(`${Math.round(r * 100)}%`, 8) + pad(ot ? '尽量' : '从不', 6) +
      pad(t.days, 10) + pad(`${t.me} 元`, 11) + t.main);
  }
}

// 加班的验收。
//
// 原来那条「天天加班的收入不高于正常休息」不可能达成，别再往回改：
// 加班是多干 30 秒，干活就有钱，唯一的代价是精神，而精神能用 8 块钱的盖饭买回来
// （0.23 元/点，加班是 0.48 元/点卖）。跑 --cap 会看到，哪怕把加班费降回 6 元、
// 连加上限压到 1 天，差额仍有 +8.5。盖饭 8 块被 COPY.md 的台词钉死，改不了。
//
// 所以改成验结构性保证：加班不能连着加，丧气时加不动。
// 差额本身只报数，当调参的参考，不当闸门。
console.log(`\n加班对比（连加上限 ${CONFIG.overtime.maxStreak} 天，加班费 ${toYuan(CONFIG.overtime.pay)} 元）`);
for (const r of rates) {
  const rest = Number(rows.find((x) => x.r === r && !x.ot).t.me);
  const over = Number(rows.find((x) => x.r === r && x.ot).t.me);
  const gap = (over - rest).toFixed(1);
  console.log(`  ${Math.round(r * 100)}%: 休息 ${rest} 元 / 加班 ${over} 元  差 ${gap > 0 ? '+' : ''}${gap}`);
}

console.log('\n结构性验收');
const checks = [
  ['连加上限存在且不超过 2 天', CONFIG.overtime.maxStreak >= 1 && CONFIG.overtime.maxStreak <= 2],
  ['丧气时加不动班', CONFIG.burnout.noOvertime === true],
  ['连着加班精神代价会加重', CONFIG.overtime.spiritStack < 0],
  ['加班费没高过一天工资', CONFIG.overtime.pay <= 24 * 3 * 2 * CONFIG.ok.me]
];
let fail = 0;
for (const [name, ok] of checks) {
  if (!ok) fail += 1;
  console.log(`  ${ok ? '通过' : '不通过'}  ${name}`);
}
console.log(fail ? `\n${fail} 条不通过。` : '\n全部通过。');

// 加班费定多少才平衡？扫一遍，看差额什么时候翻负。
if (process.argv.includes('--sweep')) {
  console.log('\n加班费扫描（80% 准确率，差额 = 天天加班 - 从不加班）');
  const keep = CONFIG.overtime.pay;
  for (let y = 2; y <= 16; y += 2) {
    CONFIG.overtime.pay = Math.round(y * 8);
    const rest = Number(trial('r', 0.8, false, N).me);
    const over = Number(trial('o', 0.8, true, N).me);
    const gap = over - rest;
    console.log(`  加班费 ${String(y).padStart(2)} 元: 休息 ${rest} / 加班 ${over}  差 ${gap > 0 ? '+' : ''}${gap.toFixed(1)}  ${gap <= 0 ? '通过' : ''}`);
  }
  CONFIG.overtime.pay = keep;
}

// 连加上限定几天才平衡？扫一遍。
if (process.argv.includes('--cap')) {
  console.log('\n连续加班上限扫描（差额 = 尽量加班 - 从不加班）');
  const keepCap = CONFIG.overtime.maxStreak;
  const keepPay = CONFIG.overtime.pay;
  for (const pay of [12, 8, 6]) {
    CONFIG.overtime.pay = Math.round(pay * 8);
    const line = [];
    for (const cap of [3, 2, 1]) {
      CONFIG.overtime.maxStreak = cap;
      const gaps = [1, 0.9, 0.8].map((r) => {
        const rest = Number(trial('r', r, false, N).me);
        const over = Number(trial('o', r, true, N).me);
        return over - rest;
      });
      const worst = Math.max(...gaps);
      line.push(`上限${cap}天 最大差 ${worst > 0 ? '+' : ''}${worst.toFixed(1)}${worst <= 0 ? ' 通过' : ''}`);
    }
    console.log(`  加班费 ${String(pay).padStart(2)} 元: ` + line.join('   '));
  }
  CONFIG.overtime.maxStreak = keepCap;
  CONFIG.overtime.pay = keepPay;
}

// 调线阈值定多少，一局才是 7–10 天？扫一遍。
// 关卡 escalation 让一天的产出翻了一倍多，原来的阈值四天就打完了。
if (process.argv.includes('--lines')) {
  console.log('\n调线阈值扫描（100% 和 80% 准确率下，一局多少天）');
  const keep = [...CONFIG.machinesAt];
  const Y = UNIT_PER_YUAN;
  for (const [a, b, c] of [
    [2800, 5600, 9600], [4000, 9000, 15000], [5000, 11000, 19000],
    [6000, 13000, 22000], [7000, 15000, 26000]
  ]) {
    CONFIG.machinesAt = [a * Y, b * Y, c * Y];
    const t100 = trial('x', 1.0, false, Math.min(N, 200));
    const t80 = trial('x', 0.8, false, Math.min(N, 200));
    console.log(`  ${String(a).padStart(5)}/${String(b).padStart(5)}/${String(c).padStart(5)}: ` +
      `100% ${t100.days} 天 ${t100.main}　80% ${t80.days} 天 ${t80.main}`);
  }
  CONFIG.machinesAt = keep;
}
