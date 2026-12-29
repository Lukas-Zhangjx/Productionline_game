import { Scene } from 'phaser';
// 一天收尾。这里才真的落账：settleDay 只在这调用一次，加班和晚饭都算进去了。
// 然后决定去哪：进结局、新机器进厂、还是第二天接着干。
import { CONFIG, toYuan } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { makeButton } from '../ui/Button.js';
import { paper } from '../ui/Panel.js';
import { platform } from '../platform.js';
import * as econ from '../rules/economy.js';
import * as sp from '../rules/spirit.js';
import * as E from '../rules/ending.js';
import { needGuide } from './Guide.js';
import { backdrop } from '../ui/sprite.js';

const L = CONFIG.layout;
const yuan = (n) => `${toYuan(n)} 元`;

export class DayEnd extends Scene {
  constructor() { super('DayEnd'); }

  create() {
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    backdrop(this, 'dorm', 0.62);
    const run = this.registry.get('run');
    const led = this.registry.get('led') || econ.newLedger();   // 缺了也不白屏
    const foodSpent = this.registry.get('foodSpent') || 0;
    const overtime = this.registry.get('didOvertime') === true;
    const quit = this.registry.get('quitAsk') === true;
    const lunch = this.registry.get('lunch') || 'none';
    const dinner = this.registry.get('dinner') || 'none';

    const after = econ.settleDay(run, led, { foodPrice: foodSpent });
    after.spirit = run.spirit;
    after.world = sp.worldAfterDay(run.world, {
      overtime, fined: led.fines > 0, rested: !overtime,
      ateRice: lunch === 'rice' || dinner === 'rice', gotBonus: led.bonuses > 0
    });
    // 两顿都没吃才算今天没吃饭。加班只少一顿晚饭，吃了午饭就不算饿着。
    after.noMealDays = (lunch !== 'none' || dinner !== 'none') ? 0 : (run.noMealDays || 0) + 1;

    const before = run.machines;
    after.machines = econ.machinesDue(after.companyEarned);
    this.gotMachine = after.machines > before;

    this.registry.set('run', after);
    this.after = after;

    // 主动辞职直接进结局，不看别的条件
    this.event = quit ? 'quit' : E.endingEvent(after);

    this.save(after);
    this.render(run, led, after, overtime);
  }

  /** 每天存一次，关掉再打开回到当天早上 */
  save(after) {
    const s = this.registry.get('save') || {};
    s.run = this.event ? null : { ...after, day: after.day + 1 };
    platform.saveSave(s);
    this.registry.set('save', s);
  }

  render(run, led, after, overtime) {
    this.add.text(L.w / 2, 110, `第 ${run.day} 天干完了`, { ...FONT.title, fontSize: '54px' })
      .setOrigin(0.5);
    paper(this, 50, 200, L.w - 100, 760, { punch: false });

    const rows = [
      ['公司今天赚', yuan(led.companyDelta + led.fines)],
      ['你今天到手', yuan(after.me - run.me)],
      ['你现在有', yuan(after.me)],
      ['做对 / 做错', `${led.ok} / ${led.bad}`],
      ['良率', `${Math.round(econ.goodRate(led) * 100)}%`],
      ['明天的底薪', `${yuan(econ.basePayOf(after.payLevel))}（${after.payLevel} 级）`],
      ['精神', `${after.spirit}`],
      ['世界精神状态', `${after.world}`],
      ['加班', overtime ? `加了，连着 ${after.otStreak} 天` : '没加']
    ];
    rows.forEach(([k, v], i) => {
      const y = 262 + i * 80;
      this.add.text(94, y, k, { ...FONT.small });
      this.add.text(L.w - 94, y, v, { ...FONT.mid }).setOrigin(1, 0);
    });

    const next = this.event ? '看结果'
      : this.gotMachine ? '车间好像多了点东西'
      : `第 ${after.day + 1} 天`;
    makeButton(this, L.w / 2, 1120, next, () => this.go(), { w: 460, fill: C.gold });

    if (!this.event) {
      this.add.text(L.w / 2, 1230, `合同还剩 ${CONFIG.maxDay - after.day} 天`, { ...FONT.tiny })
        .setOrigin(0.5).setAlpha(0.6);
    }
  }

  go() {
    ['led', 'foodSpent', 'didOvertime', 'quitAsk', 'lunch', 'dinner', 'faceExtra', 'meal']
      .forEach((k) => this.registry.remove(k));

    if (this.event) {
      this.registry.set('endingEvent', this.event);
      return this.scene.start('Ending');
    }
    this.after.day += 1;
    this.after.easySec = 0;
    this.registry.set('run', this.after);
    this.registry.set('half', 0);
    this.registry.set('guideHalf', 0);
    if (this.gotMachine) return this.scene.start('Upgrade');
    // registry 是跨场景留着的，不清掉的话上一次试工的 key 会漏到这儿来
    this.registry.set('guideKey', null);
    this.registry.set('guideTour', false);
    this.scene.start(needGuide(this.after) ? 'Guide' : 'Shift');
  }
}
