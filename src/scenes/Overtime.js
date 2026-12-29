// 加班：随机一个还没被机器顶掉的工位，固定 15 件。
// 做错照扣你的钱、照样计入每 4 个一罚，也计入当天良率——加班做砸了会打断底薪连涨。
import { Scene } from 'phaser';
import { CONFIG, toYuan } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import * as econ from '../rules/economy.js';
import * as sp from '../rules/spirit.js';
import * as lines from '../rules/lines.js';
import { BOSS_LINES, STATION_NAMES } from '../data/lines.js';
import { TopBar } from '../ui/TopBar.js';
import { addPauseButton } from '../ui/PauseButton.js';
import { showBubble } from '../ui/Bubble.js';
import { Pick } from '../stations/Pick.js';
import { Screw } from '../stations/Screw.js';
import { Label } from '../stations/Label.js';
import { backdrop } from '../ui/sprite.js';

const MAKERS = { pick: Pick, screw: Screw, label: Label };

export class Overtime extends Scene {
  constructor() { super('Overtime'); }

  create() {
    const L = CONFIG.layout;
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    backdrop(this, 'workshop', 0.55);
    this.run = this.registry.get('run');
    this.led = this.registry.get('led') || econ.newLedger();

    this.bar = new TopBar(this);
    addPauseButton(this);
    this.bar.setMoney(this.run);

    const open = CONFIG.stationOrder.slice(this.run.machines);
    const key = open[Math.floor(Math.random() * open.length)];
    this.bar.setHeader(this.run.day, 1, `加班 · ${STATION_NAMES[key]}`);
    this.add.text(L.w / 2, L.hintY, `加班费 +${toYuan(CONFIG.overtime.pay)} 元`, { ...FONT.tiny })
      .setOrigin(0.5);

    const line = lines.pickLine(BOSS_LINES, { on: 'overtime', ctx: {}, seen: this.run.seenLines });
    if (line) {
      this.run.seenLines = lines.markSaid(this.run.seenLines, line.id);
      showBubble(this, line.text, { y: 300 });
    }

    this.station = new (MAKERS[key])(this, {
      onResult: (r) => this.onResult(r),
      onIdleTick: () => {}
    });
    this.station.onFinish = () => this.done();
    this.time.delayedCall(700, () => this.station.start({
      day: this.run.day,
      spirit: this.run.spirit,
      firstTime: false,
      ops: CONFIG.overtime.ops,
      idleSec: 999            // 加班这 30 秒不判偷懒
    }));
  }

  onResult({ ok, station }) {
    this.led = econ.applyOp(this.led, { ok, station, watched: false, dust: station === 'dust' });
    this.bar.setMoney({
      ...this.run,
      me: this.run.me + this.led.meDelta + this.led.bonuses - this.led.fines,
      company: this.run.company + this.led.companyDelta + this.led.fines
    });
  }

  done() {
    this.station.stop();
    this.led = econ.applyOvertimePay(this.led);
    this.run.spirit = sp.afterOvertime(this.run.spirit, this.run.otStreak || 0);
    this.run.otStreak = (this.run.otStreak || 0) + 1;
    this.run.pendingFreeBad = 0;            // 没晚饭，也就没有晚饭带来的免扣
    this.run.food = null;
    this.registry.set('led', this.led);
    this.registry.set('run', this.run);
    this.registry.set('dinner', 'none');    // 加班没晚饭。午饭的记录不能动
    this.registry.set('didOvertime', true);
    this.scene.start('DayEnd');
  }

  update(_t, deltaMs) {
    this.station?.update(Math.min(deltaMs, 50) / 1000);
  }
}
