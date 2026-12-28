// 一局的状态。放在 Phaser 的 registry 里跨场景传，这里只负责造一个新的。
// 规则计算全在 rules/，这个文件不做判断。
import { CONFIG } from './config.js';

export function newRun() {
  const s = CONFIG.start;
  return {
    v: 1,
    day: 1,
    company: s.company, companyEarned: 0,
    me: s.me,
    spirit: s.spirit, world: s.world,
    machines: 0,            // 被机器顶掉几个工位 = 你现在在第几条产线
    stage: 0,               // 当前这条线上过了几关。调线时清零
    badTotal: 0, noMealDays: 0,
    payLevel: 0,
    otStreak: 0,
    pendingFreeBad: 0,
    food: null,
    seenLines: [],
    seenStations: [],       // 哪些工位已经见过了，决定要不要给练习的前 3 个
    guided: []              // 已经给过指引的「线:零件种类数」，同一种不重复给
  };
}
