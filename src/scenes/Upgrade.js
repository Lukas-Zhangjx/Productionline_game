import { Scene } from 'phaser';
// 调线。公司赚够了，就买机器顶掉你这条线，把你挪到下一条。
//
// 这是升级也是降级，看你怎么算：你干得越好，公司越快买得起机器，
// 你就越快被顶走。文案不点破，画面也不点破，让玩家自己回过味来。
import { CONFIG } from '../config.js';
import { backdrop } from '../ui/sprite.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { cjkWrap } from '../ui/text.js';
import { buildWorkshop } from '../ui/Workshop.js';
import { buildForeman } from '../ui/Foreman.js';
import { showBubble } from '../ui/Bubble.js';
import { STATION_NAMES, BOSS_LINES } from '../data/lines.js';
import * as lines from '../rules/lines.js';

const L = CONFIG.layout;

export class Upgrade extends Scene {
  constructor() { super('Upgrade'); }

  create() {
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    backdrop(this, 'workshop', 0.5);
    const run = this.registry.get('run');
    const taken = CONFIG.stationOrder[run.machines - 1];
    const next = CONFIG.stationOrder[run.machines];

    this.room = buildWorkshop(this);
    const boss = buildForeman(this).setDepth(4);
    boss.x = 170; boss.y = L.foremanY;

    this.add.text(L.w / 2, 230, '调线', { ...FONT.title, fontSize: '56px' })
      .setOrigin(0.5).setDepth(600);
    const w = 600;
    this.add.text(L.w / 2, 320,
      `${STATION_NAMES[taken]}这个活，以后归机器。\n你调去${STATION_NAMES[next] || '别处'}。`, {
        ...FONT.smallLt, align: 'center', lineSpacing: 12,
        wordWrap: { width: w, callback: cjkWrap(w) }
      }).setOrigin(0.5).setDepth(600);

    // 机器从右边推进来，停在你原来的工位上
    const m = this.add.graphics();
    m.fillStyle(C.metal, 1).fillRoundedRect(-140, -130, 280, 230, 18);
    m.lineStyle(8, C.ink, 1).strokeRoundedRect(-140, -130, 280, 230, 18);
    m.fillStyle(C.ink, 1).fillRoundedRect(-100, -100, 200, 84, 10);
    m.fillStyle(C.good, 1).fillCircle(-62, -58, 13);
    m.fillStyle(C.gold, 1).fillCircle(-18, -58, 13);
    m.fillStyle(C.bad, 1).fillCircle(26, -58, 13);
    m.fillStyle(C.rail, 1).fillRect(-140, 76, 280, 16);
    const box = this.add.container(L.w + 200, L.beltY - 50, [m]).setDepth(300);
    this.tweens.add({ targets: box, x: L.zoneX, duration: 1100, ease: 'Back.out' });

    const line = lines.pickLine(BOSS_LINES, { on: 'machine', seen: run.seenLines });
    if (line) {
      run.seenLines = lines.markSaid(run.seenLines, line.id);
      this.time.delayedCall(1200, () => showBubble(this, line.text, { y: 560, ms: 1800 }));
    }

    this.add.text(L.w / 2, L.h - 90, '新线从第 1 关重来，但是零件不一样了', {
      ...FONT.tiny
    }).setOrigin(0.5).setDepth(600).setAlpha(0.6);

    this.time.delayedCall(3200, () => this.go());
    this.input.on('pointerdown', () => this.go());
  }

  go() {
    if (this.went) return;
    this.went = true;
    const run = this.registry.get('run');
    run.stage = 0;                     // 新线从第 1 关重来
    this.registry.set('run', run);
    this.registry.set('half', 0);
    this.registry.set('guideHalf', 0);
    // registry 是跨场景留着的，不清掉的话上一次试工的 key 会漏到这儿来
    this.registry.set('guideKey', null);
    this.registry.set('guideTour', false);
    this.scene.start('Guide');         // 新线新活，再给一次指引
  }

  update(_t, dt) { this.room.update(Math.min(dt, 50) / 1000, 150); }
}
