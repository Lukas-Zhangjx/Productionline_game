// 两本账、奖罚、底薪、机器升级。纯计算：进状态出状态，不碰画面、存档和时间。
import { CONFIG } from '../config.js';

/** 一天的流水。每天开始时新建，不进存档。 */
export function newLedger() {
  return {
    ok: 0, bad: 0,       // 真工位的对错，只有这两个算良率
    dustOk: 0,           // 擦灰单独记：它不会做错，混进良率就等于白送底薪
    companyDelta: 0,
    meDelta: 0,
    fines: 0,
    bonuses: 0,
    streak: 0,
    streakPaid: {},      // 连对 20 的奖金每个工位一天只发一次
    freeBadLeft: 0,      // 盖饭免掉的做错次数
    watchPaid: 0,        // 「被盯着没出错」今天已经发过几次
    idleWarned: false,
    overtime: false
  };
}

function scoreOk(next, station, mul) {
  next.ok += 1;
  next.streak += 1;
  next.companyDelta += CONFIG.ok.company * mul;
  next.meDelta += CONFIG.ok.me * mul;
  if (next.streak >= CONFIG.bonus.streak && !next.streakPaid[station]) {
    next.streakPaid[station] = true;
    next.bonuses += CONFIG.bonus.streakPay;   // 奖金不翻倍，也不从公司的账里扣
  }
  return next;
}

function scoreBad(next, mul) {
  next.bad += 1;
  next.streak = 0;
  next.companyDelta += CONFIG.bad.company * mul;   // 盖饭只免你的钱，公司照扣
  if (next.freeBadLeft > 0) next.freeBadLeft -= 1;
  else next.meDelta += CONFIG.bad.me * mul;
  if (next.bad % CONFIG.fine.everyBad === 0) next.fines += CONFIG.fine.badPay;  // 罚款不翻倍
  return next;
}

/** 做完一个零件。擦灰走 dust 分支：公司照常给，你的工钱减半，且不计良率。 */
export function applyOp(led, { ok, station, watched = false, dust = false }) {
  // 有人盯着就翻倍——组长站你身后、领导在场都算。
  // 参数以前叫 foremanNear，加了领导之后改名，免得下一个人以为只有组长管用。
  const mul = watched ? CONFIG.foreman.rate : 1;
  const next = { ...led, streakPaid: { ...led.streakPaid } };
  if (dust) {
    next.dustOk += 1;
    next.companyDelta += CONFIG.ok.company * mul;
    next.meDelta += CONFIG.ok.me * CONFIG.dustRate * mul;
    return next;
  }
  return ok ? scoreOk(next, station, mul) : scoreBad(next, mul);
}

/** 停手太久或连漏太多。当天第一次只挨组长说，之后每次罚钱。 */
export function applyIdle(led) {
  const next = { ...led };
  if (!next.idleWarned) {
    next.idleWarned = true;
    return next;
  }
  next.fines += CONFIG.fine.idlePay;
  return next;
}

/** 加班费是固定一笔，不按件算。那 15 次照常走 applyOp，所以做错照扣、也计良率。 */
export function applyOvertimePay(led) {
  return { ...led, overtime: true, meDelta: led.meDelta + CONFIG.overtime.pay };
}

/**
 * 两本账相减，得出「这一段」的成绩。
 *
 * 账本是按天累加的，但关间那张卡片要报的是刚才那一关——
 * 直接拿当天的数去报，第三关看着总比第一关「做得多」，其实是在报一整天。
 */
export function diffLedger(a, b) {
  return {
    ok: b.ok - a.ok, bad: b.bad - a.bad, dustOk: b.dustOk - a.dustOk,
    meDelta: b.meDelta - a.meDelta, bonuses: b.bonuses - a.bonuses, fines: b.fines - a.fines
  };
}

export function goodRate(led) {
  const total = led.ok + led.bad;
  return total === 0 ? 0 : led.ok / total;
}

/** 良率达标升一级，不达标退一级，做得太少不算数。 */
export function nextPayLevel(level, led) {
  const bp = CONFIG.basePay;
  if (led.ok + led.bad < bp.minOps) return level;
  if (goodRate(led) >= bp.goodRate) return Math.min(level + 1, bp.maxLevel);
  return Math.max(level - bp.dropOnMiss, 0);
}

export function basePayOf(level) {
  return CONFIG.basePay.base + level * CONFIG.basePay.raise;
}

/**
 * 被盯着那一程没出错的奖金。
 *
 * 和「连对 20 个」不是一回事：那个只看手稳，这个看的是组长或者领导站在
 * 你身后的时候手还稳不稳。奖金不进公司的账，和别的奖金一样。
 */
export function applyWatchBonus(led) {
  // 一天只给前几次。不封顶的话它会变成「每十件一发」的细水长流：
  // 实测把 80% 准确率那档从 84 元推到 166 元，直接跨进最高结局档，
  // 70% 也从饿肚子变成能干满合同——整张结局分档就塌了。
  // 它该是个偶发的小惊喜，不是收入来源。
  if ((led.watchPaid || 0) >= CONFIG.watch.maxPerDay) return led;
  return { ...led, watchPaid: (led.watchPaid || 0) + 1, bonuses: led.bonuses + CONFIG.watch.cleanPay };
}

/** 当天零失误的奖金。擦灰不算数，全天只擦灰不给这个奖。 */
function perfectBonus(led) {
  return led.bad === 0 && led.ok > 0 ? CONFIG.bonus.perfectDay : 0;
}

/** 收工结算。先算底薪等级，再出钱，最后压欠款上限。 */
export function settleDay(run, led, { foodPrice = 0 } = {}) {
  const payLevel = nextPayLevel(run.payLevel, led);
  const earned = led.meDelta + led.bonuses + perfectBonus(led) + basePayOf(payLevel)
    - led.fines - CONFIG.dormFee - foodPrice;
  const companyDelta = led.companyDelta + led.fines;   // 罚款从你的账飞进公司的账
  return {
    ...run,
    me: Math.max(run.me + earned, CONFIG.debtFloor),
    company: run.company + companyDelta,
    companyEarned: run.companyEarned + companyDelta,
    payLevel,
    badTotal: run.badTotal + led.bad
  };
}

/** 公司累计净赚够了就该换机器，返回应该有几台。 */
export function machinesDue(companyEarned) {
  return CONFIG.machinesAt.filter((t) => companyEarned >= t).length;
}

/** 组长那两句「公司今天亏钱 / 大赚」挑哪一句。 */
export function companyDayTag(led) {
  const net = led.companyDelta + led.fines;
  if (net < 0) return 'lossDay';
  if (net >= CONFIG.dayTag.bigDay) return 'bigDay';
  return null;
}
