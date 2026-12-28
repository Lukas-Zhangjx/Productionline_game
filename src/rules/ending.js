// 结局判定。纯计算。
//
// 先看是什么事件触发，再从条件满足的结局里选：没解锁过的优先，同级随机。
import { CONFIG, UNIT_PER_YUAN } from '../config.js';
import { QUIT_ENDINGS, EVENT_ENDINGS } from '../data/endings.js';

/** 主动辞职的四档：小于 30、30–59.5、60–99.5、100 以上（元） */
export function quitBand(me) {
  const y = me / UNIT_PER_YUAN;
  if (y < 30) return 0;
  if (y < 60) return 1;
  if (y < 100) return 2;
  return 3;
}

/**
 * 这一天结束时该不该进结局，进哪个事件。
 * 顺序按 DEV.md：连续 3 天没吃饭、机器升级、干满 10 天。
 */
export function endingEvent(run) {
  if (run.company < 0) return 'bankrupt';
  if (run.noMealDays >= 3) return 'hungry';
  if (run.machines >= CONFIG.stationOrder.length) return 'automated';
  if (run.day >= CONFIG.maxDay) return 'contract';
  return null;
}

function flagsFor(run) {
  return {
    day1: run.day <= 1,
    rich60: run.me >= 60 * UNIT_PER_YUAN,
    inDebt: run.me < 0,
    few5: run.badTotal <= 5
  };
}

const matches = (when, flags) => Object.entries(when || {}).every(([k, v]) => flags[k] === v);

/**
 * 选一个结局。unlocked 是长期存档里已经拿过的 id。
 * event 为 'quit' 时按带走的钱分档，否则按事件查表。
 */
export function pickEnding(event, run, unlocked = [], rng = Math.random) {
  const pool = event === 'quit'
    ? QUIT_ENDINGS.filter((e) => e.band === quitBand(run.me))
    : candidates(event, run);
  if (pool.length === 0) return null;

  const fresh = pool.filter((e) => !unlocked.includes(e.id));
  const from = fresh.length ? fresh : pool;      // 没解锁过的优先，全解锁了就随机
  return from[Math.floor(rng() * from.length)];
}

/** 同一事件下，附加条件多的优先；条件一个都没有的是保底。 */
function candidates(event, run) {
  const flags = flagsFor(run);
  const all = EVENT_ENDINGS.filter((e) => e.on === event && matches(e.when, flags));
  if (all.length === 0) return [];
  const best = Math.max(...all.map((e) => Object.keys(e.when || {}).length));
  return all.filter((e) => Object.keys(e.when || {}).length === best);
}

/** 离职证明上的几个数 */
export function certValues(run, title, world) {
  const y = (n) => String(Math.round((n / UNIT_PER_YUAN) * 100) / 100);
  return {
    '{天数}': String(run.day),
    '{公司}': y(run.companyEarned),
    '{我}': y(run.me),
    '{称号}': title,
    '{指数}': String(world)
  };
}

export const fill = (tpl, vals) =>
  Object.entries(vals).reduce((s, [k, v]) => s.split(k).join(v), tpl);
