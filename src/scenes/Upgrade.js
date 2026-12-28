import { Scene } from 'phaser';
// 新机器进厂，约 3 秒。公司赚够了就买一台，顶掉你一个工位。
import { CONFIG } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { buildWorkshop } from '../ui/Workshop.js';
import { buildForeman } from '../ui/Foreman.js';
import { showBubble } from '../ui/Bubble.js';
import { STATION_NAMES, BOSS_LINES } from '../data/lines.js';
import * as lines from '../rules/lines.js';

export class Upgrade extends Scene {
  constructor() { super('Upgrade'); }

  create() {
    const L = CONFIG.layout;
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    const run = this.registry.get('run');
    const taken = CONFIG.stationOrder[run.machines - 1];

    this.room = buildWorkshop(this);
    const boss = buildForeman(this).setDepth(4);
    boss.x = 180; boss.y = L.foremanY;

    this.add.text(L.w / 2, 240, '新机器进厂了', { ...FONT.title, fontSize: '52px' })
      .setOrigin(0.5).setDepth(600);
    this.add.text(L.w / 2, 320, `${STATION_NAMES[taken]}这个活，以后归它`, { ...FONT.smallLt })
      .setOrigin(0.5).setDepth(600).setAlpha(0.8);

    // 机器从右边推进来，停在你的工位上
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

    this.time.delayedCall(3000, () => {
      this.registry.set('half', 0);
      this.scene.start('Shift');
    });
    this.input.on('pointerdown', () => {
      this.registry.set('half', 0);
      this.scene.start('Shift');
    });
  }

  update(_t, dt) { this.room.update(Math.min(dt, 50) / 1000, 150); }
}
