// 精神、动作快慢、世界精神状态。纯计算。
import { CONFIG } from '../config.js';

export const clampSpirit = (n) => Math.max(0, Math.min(100, Math.round(n)));

/** 精神决定做多少件：件数乘以这个系数，间隔同步拉长，不会让玩家来不及。 */
export function slowRate(spirit) {
  for (const s of CONFIG.slow) {
    if (spirit < s.below) return s.rate;
  }
  return 1;
}

export function opsFor(baseOps, spirit) {
  return Math.round(baseOps * slowRate(spirit));
}

/** 精神归零 = 丧气不想工作。 */
export function isBurnout(spirit) {
  return spirit <= 0;
}

/** 丧气时加不动班。这条同时堵掉「精神钳在 0，再 -25 还是 0，加班零代价」的漏洞。 */
export function canOvertime(spirit) {
  return !(isBurnout(spirit) && CONFIG.burnout.noOvertime);
}

/** 丧气时跳过当天第一个还没被机器顶掉的工位，返回要跳几个。 */
export function skipCount(spirit) {
  return isBurnout(spirit) ? CONFIG.burnout.skipStations : 0;
}

/** 偷懒判定的秒数：丧气时收紧。 */
export function idleSecFor(spirit) {
  return isBurnout(spirit) ? CONFIG.burnout.idleSec : CONFIG.fine.idleSec;
}

/** 做对还给不给弹跳和声音。丧气时不给，画面上也看得出没劲。 */
export function hasJuice(spirit) {
  return !(isBurnout(spirit) && CONFIG.burnout.noJuice);
}

export function faceFor(spirit) {
  if (spirit >= 80) return 'bright';      // 两眼放光
  if (spirit >= 50) return 'fakeSmile';   // 标准营业假笑
  if (spirit >= 20) return 'tired';       // 黑眼圈，筷子夹空气
  if (spirit >= 1) return 'soul';         // 灵魂飘出来，举着请假条
  return 'asleep';                        // 端着碗站着睡着
}

export function afterHalf(spirit) {
  return clampSpirit(spirit + CONFIG.halfDaySpirit);
}

export function afterFood(spirit, food) {
  const f = CONFIG.food[food];
  return f ? clampSpirit(spirit + f.spirit) : spirit;
}

/** streak = 已经连着加了几天（这次之前）。连着加，代价逐日加重。 */
export function afterOvertime(spirit, streak = 0) {
  const o = CONFIG.overtime;
  return clampSpirit(spirit + o.spirit + streak * o.spiritStack);
}

/** 吃喝对第二个半天（午饭）或第二天（晚饭）的额外效果。 */
export function foodPerks(food) {
  const f = CONFIG.food[food] || {};
  return { freeBad: f.freeBad || 0, easySec: f.easySec || 0 };
}

/**
 * 世界精神状态按天记：当天发生过就算一次，不按次数累加。
 * 一天被罚三次也只是 -5，否则这个数几天就飘到 0，新闻就不好笑了。
 */
export function worldAfterDay(world, { overtime = false, fined = false, rested = false, ateRice = false, gotBonus = false } = {}) {
  const w = CONFIG.world;
  let next = world;
  if (overtime) next += w.overtime;
  if (fined) next += w.fine;
  if (rested) next += w.rest;
  if (ateRice) next += w.rice;
  if (gotBonus) next += w.bonus;
  return clampSpirit(next);
}

/** 新闻分档，和 COPY.md 的五档对齐。 */
export function worldBand(world) {
  if (world >= 80) return '80-100';
  if (world >= 60) return '60-79';
  if (world >= 40) return '40-59';
  if (world >= 20) return '20-39';
  return '0-19';
}
