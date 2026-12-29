// 晚上：睡觉还是加班。精神为 0 时加不动班，只剩睡觉。
// 连着加班的精神代价逐日加重，连加满 maxStreak 天后必须歇一天。
import { Scene } from 'phaser';
import { CONFIG, toYuan } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { makeButton } from '../ui/Button.js';
import * as sp from '../rules/spirit.js';
import { cjkWrap } from '../ui/text.js';
import { backdrop } from '../ui/sprite.js';
import { showBubble } from '../ui/Bubble.js';
import { BOSS_LINES } from '../data/lines.js';
import * as lines from '../rules/lines.js';

export class Night extends Scene {
  constructor() { super('Night'); }

  create() {
    const L = CONFIG.layout;
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    backdrop(this, 'dorm', 0.5);
    const run = this.registry.get('run');
    const o = CONFIG.overtime;

    this.add.text(L.w / 2, 240, '收工了', { ...FONT.title, fontSize: '60px' }).setOrigin(0.5);
    this.add.text(L.w / 2, 340, '睡觉还是加班？', { ...FONT.smallLt }).setOrigin(0.5);

    makeButton(this, L.w / 2, 560, '睡觉　吃晚饭', () => {
      this.bossSay('rest', () => {
        this.registry.set('meal', 'dinner');
        this.scene.start('Lunch');
      });
    }, { w: 560 });

    const burnt = !sp.canOvertime(run.spirit);
    const capped = (run.otStreak || 0) >= o.maxStreak;
    const can = !burnt && !capped;
    const b = makeButton(this, L.w / 2, 720,
      `加班 30 秒　+${toYuan(o.pay)} 元`, () => this.overtime(), {
        w: 560, fill: can ? C.warn : 0xe3ded4
      });
    if (!can) { b.disableInteractive(); b.label.setColor(HEX(C.dim)); }

    const why = burnt ? '丧着气，今天是真加不动了。'
      : capped ? `连着加了 ${run.otStreak} 天，今天得歇。`
      : `精神 ${o.spirit}，没晚饭。连着加班会越来越伤。`;
    this.add.text(L.w / 2, 840, why, {
      ...FONT.tiny, align: 'center', wordWrap: { width: 600, callback: cjkWrap(600) }
    }).setOrigin(0.5);
  }

  overtime() {
    this.scene.start('Overtime');
  }

  /**
   * 组长对你的选择说一句，然后再走。
   *
   * COPY.md 里「你选休息」有两句（「去吧去吧，给我留个鸡腿」之类），
   * 但之前只有加班那条接了线——选睡觉直接切场景，这两句一次都没出现过。
   * 台词写了却没人触发，静态自查能查出来，玩是玩不出来的。
   */
  bossSay(on, then) {
    const run = this.registry.get('run');
    const l = lines.pickLine(BOSS_LINES, { on, ctx: {}, seen: run.seenLines });
    if (!l) return then();
    run.seenLines = lines.markSaid(run.seenLines, l.id);
    this.registry.set('run', run);
    showBubble(this, l.text, { y: 430, ms: 1400 });
    this.time.delayedCall(1500, then);
  }
}
