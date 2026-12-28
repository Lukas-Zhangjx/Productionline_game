// 选哪句台词。纯计算，不碰画面。
import { CONFIG } from '../config.js';

/** when 里写的每一条都得对上。没写 when 就是任何时候都能说。 */
function matches(when, ctx) {
  return Object.entries(when || {}).every(([k, v]) => ctx[k] === v);
}

/**
 * 按 DEV.md 的三步选：
 * 1. 收集条件满足的，条件多的优先
 * 2. 去掉本局说过的；全说过了，就用最久没说的
 * 3. 冷却交给 canSpeak()，这里只管挑
 *
 * seen 是本局说过的 id，按说的先后排，最早的在前。
 */
export function pickLine(lines, { on, ctx = {}, seen = [], rng = Math.random }) {
  const pool = lines.filter((l) => l.on === on && matches(l.when, ctx));
  if (pool.length === 0) return null;

  const depth = (l) => Object.keys(l.when || {}).length;
  const best = Math.max(...pool.map(depth));
  const top = pool.filter((l) => depth(l) === best);

  const unsaid = top.filter((l) => !seen.includes(l.id));
  if (unsaid.length > 0) return unsaid[Math.floor(rng() * unsaid.length)];

  // 全说过了，用最久没说的：seen 里出现得最早的那条
  return top.slice().sort((a, b) => seen.indexOf(a.id) - seen.indexOf(b.id))[0];
}

/** 距上一句多少秒了，这句能不能说。奖罚这类重要的可以插队。 */
export function canSpeak(on, sinceSec) {
  return sinceSec >= CONFIG.lines.gapSec || CONFIG.lines.important.includes(on);
}

/** 说完记一笔。同一句再说时移到末尾，这样「最久没说」才算得准。 */
export function markSaid(seen, id) {
  return [...seen.filter((x) => x !== id), id];
}

/** 工资条下面主角那句：按表从上往下，用第一条符合的。 */
export function pickPayslipLine(lines, flags) {
  const order = ['pay_clear', 'pay_loss', 'pay_fined', 'pay_bonus', 'pay_debt', 'pay_big', 'pay_other'];
  const ok = {
    pay_clear: flags.justClearedDebt,
    pay_loss: flags.lostMoneyToday,
    pay_fined: flags.fined,
    pay_bonus: flags.gotBonus,
    pay_debt: flags.inDebt,
    pay_big: flags.companyBig,
    pay_other: true
  };
  const id = order.find((k) => ok[k]);
  return lines.find((l) => l.id === id);
}
