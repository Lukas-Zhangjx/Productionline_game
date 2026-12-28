// 上工。三个工位依次做完算一个半天。
import { Scene } from 'phaser';
import { CONFIG } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { platform } from '../platform.js';
import * as econ from '../rules/economy.js';
import * as sp from '../rules/spirit.js';
import * as lines from '../rules/lines.js';
import { BOSS_LINES, STATION_NAMES } from '../data/lines.js';
import { TopBar } from '../ui/TopBar.js';
import { showBubble } from '../ui/Bubble.js';
import { buildWorkshop } from '../ui/Workshop.js';
import { buildForeman } from '../ui/Foreman.js';
import { buildHands } from '../ui/Hands.js';
import { Pick } from '../stations/Pick.js';
import { Screw } from '../stations/Screw.js';
import { Label } from '../stations/Label.js';
import { Dust } from '../stations/Dust.js';

const MAKERS = { pick: Pick, screw: Screw, label: Label, dust: Dust };

export class Shift extends Scene {
  constructor() { super('Shift'); }

  create() {
    const L = CONFIG.layout;
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    this.run = this.registry.get('run');
    this.half = this.registry.get('half') ?? 0;
    this.led = this.registry.get('led') || this.freshLedger();

    this.room = buildWorkshop(this);
    this.buildForeman();
    this.hands = buildHands(this);
    this.bar = new TopBar(this);
    this.bar.setMoney(this.run);
    this.hint = this.add.text(L.w / 2, L.hintY, '', { ...FONT.tiny }).setOrigin(0.5).setDepth(600);

    this.queue = this.planQueue();
    this.okRun = 0;
    this.index = -1;
    this.station = null;
    // Phaser 复用场景实例：create() 会再跑一遍，但实例上的旧属性还在。
    // lastLineT 不清，上一局的台词冷却会把这一局开头那句压掉；
    // flecks 不清，池子里装的是上一局已经销毁的对象，复用就炸。
    this.lastLineT = -999;
    this.flecks = [];

    if (this.half === 0 && this.run.spirit < 20) {
      this.say(sp.isBurnout(this.run.spirit) ? 'oversleep' : 'sleepy');
    }
    this.time.delayedCall(500, () => this.nextStation());
  }

  freshLedger() {
    const led = econ.newLedger();
    led.freeBadLeft = this.run.pendingFreeBad || 0;
    return led;
  }

  /** 这个半天要做哪几个工位。被机器顶掉的改成擦灰，丧气时跳掉第一个还没被顶掉的。 */
  planQueue() {
    let toSkip = sp.skipCount(this.run.spirit);
    const q = [];
    CONFIG.stationOrder.forEach((key, i) => {
      if (i < this.run.machines) { q.push('dust'); return; }
      if (toSkip > 0) { toSkip -= 1; return; }
      q.push(key);
    });
    return q;
  }

  // —— 组长 ——

  buildForeman() {
    const L = CONFIG.layout;
    this.foreman = buildForeman(this).setDepth(4);
    this.foreman.x = 150;
    this.foreman.y = L.foremanY;
    this.shadow = this.add.graphics().setDepth(700);
    this.fState = 'away';
    this.fTimer = this.rand(CONFIG.foreman.gapSec);
    this.walkDir = 1;
  }

  rand([a, b]) { return a + Math.random() * (b - a); }

  get foremanNear() { return this.fState === 'near'; }

  updateForeman(dt) {
    const L = CONFIG.layout;
    this.fTimer -= dt;
    this.foreman.step(dt, this.fState !== 'near');
    if (this.fState === 'away') {
      this.foreman.x += this.walkDir * 60 * dt;
      if (this.foreman.x > L.w - 150 || this.foreman.x < 150) {
        this.walkDir *= -1;
        this.foreman.setScale(-this.walkDir, 1);     // 转身
      }
      if (this.fTimer <= 0) { this.fState = 'warn'; this.fTimer = CONFIG.foreman.warnSec; }
    } else if (this.fState === 'warn') {
      const k = 1 - Math.max(0, this.fTimer) / CONFIG.foreman.warnSec;
      this.drawShadow(k * 0.28);
      this.foreman.x += (L.zoneX - this.foreman.x) * Math.min(1, dt * 4);
      if (this.fTimer <= 0) { this.fState = 'near'; this.fTimer = this.rand(CONFIG.foreman.staySec); }
    } else {
      this.drawShadow(0.28);
      if (this.fTimer <= 0) {
        this.fState = 'away';
        this.fTimer = this.rand(CONFIG.foreman.gapSec);
        this.bossBad = 0;                     // 他一走，连错数清零
        this.drawShadow(0);
      }
    }
  }

  drawShadow(a) {
    const L = CONFIG.layout;
    this.shadow.clear();
    if (a <= 0) return;
    this.shadow.fillStyle(C.shadow, a).fillRect(0, L.topBar, L.w, L.h - L.topBar);
    // 影子从他站的位置往玩家这边铺过来，比全屏压黑更像"人走近了"
    this.shadow.fillStyle(C.shadow, a * 0.8)
      .fillTriangle(this.foreman.x - 120, L.horizon, this.foreman.x + 120, L.horizon,
                    this.foreman.x, L.h);
  }

  // —— 台词 ——

  say(on, ctx = {}) {
    const now = this.time.now / 1000;
    const since = now - this.lastLineT;
    if (!lines.canSpeak(on, since)) return;
    const line = lines.pickLine(BOSS_LINES, { on, ctx, seen: this.run.seenLines });
    if (!line) return;
    this.lastLineT = now;
    this.run.seenLines = lines.markSaid(this.run.seenLines, line.id);
    showBubble(this, line.text, { ms: CONFIG.lines.bubbleMs });
  }

  // —— 工位流转 ——

  nextStation() {
    this.index += 1;
    if (this.index >= this.queue.length) return this.endHalf();
    const key = this.queue[this.index];
    this.bar.setHeader(this.run.day, this.half, STATION_NAMES[key]);

    const Maker = MAKERS[key];
    if (!Maker) return this.nextStation();
    const firstTime = !this.run.seenStations.includes(key);
    if (firstTime) this.run.seenStations.push(key);

    this.hint.setText({
      pick: '坏的点一下', screw: '按住拧，到位松手',
      label: '把标签拖到箱子上', dust: '把灰点掉'
    }[key] || '');

    this.station = new Maker(this, {
      onResult: (r) => this.onResult(r),
      onIdleTick: () => this.onIdle()
    });
    this.station.onFinish = () => this.afterStation();
    this.station.start({
      day: this.run.day,
      spirit: this.run.spirit,
      firstTime,
      easySec: this.run.easySec || 0,
      idleSec: sp.idleSecFor(this.run.spirit)
    });
  }

  afterStation() {
    this.station.stop();
    this.station = null;
    this.hint.setText('换下一个工位');
    this.time.delayedCall(CONFIG.switchSec * 1000, () => this.nextStation());
  }

  /** 当场进结局：组长在身后连错 5 个，或者公司的钱被扣穿 */
  toEnding(event) {
    this.registry.set('led', this.led);
    this.registry.set('run', this.run);
    this.registry.set('endingEvent', event);
    this.station?.stop();
    this.station = null;
    this.scene.start('Ending');
  }

  endHalf() {
    this.run.spirit = sp.afterHalf(this.run.spirit);
    this.registry.set('led', this.led);
    this.registry.set('run', this.run);
    this.scene.start(this.half === 0 ? 'Lunch' : 'Payslip');
  }

  // —— 计分 ——

  onResult({ ok, x, y, practice, station }) {
    if (!practice) {
      const before = this.led;
      // 擦灰要带上 dust：公司照常给，你的工钱减半，而且不计良率。
      // 不传这个标志的话擦灰会按全价算，后期全自动化了还能刷底薪。
      this.led = econ.applyOp(this.led, {
        ok, station, foremanNear: this.foremanNear, dust: station === 'dust'
      });
      this.afterScore(before, this.led, station);
      this.bar.setMoney({ ...this.run, me: this.previewMe(), company: this.previewCompany() });
      if (this.previewCompany() < 0) return this.toEnding('bankrupt');
    }
    this.juice(ok, x, y);
    this.hands?.act(x);
    if (this.station) this.bar.setLeft(this.station.total - this.station.spawned);
  }

  /** 流水只在收工时才真的结算，上工时顶部显示的是预览。 */
  previewMe() { return this.run.me + this.led.meDelta + this.led.bonuses - this.led.fines; }
  previewCompany() { return this.run.company + this.led.companyDelta + this.led.fines; }

  afterScore(before, after, station) {
    // 组长每次来都重新计连错数，他一走就清零
    if (after.bad > before.bad && this.foremanNear) {
      this.bossBad = (this.bossBad || 0) + 1;
      if (this.bossBad >= 5) { this.toEnding('bossAngry'); return; }
    }
    if (after.bonuses > before.bonuses) { this.say('bonus'); this.okRun = 0; return; }
    if (after.fines > before.fines) { this.say('fine', { station }); this.okRun = 0; return; }
    if (after.ok > before.ok && before.fines > 0) {
      this.okRun += 1;
      if (this.okRun === 5) { this.say('recover'); this.okRun = 0; }
    }
  }

  onIdle() {
    const before = this.led;
    this.led = econ.applyIdle(this.led);
    this.say(this.led.fines > before.fines ? 'idleFine' : 'idleWarn');
    this.bar.setMoney({ ...this.run, me: this.previewMe(), company: this.previewCompany() });
  }

  /** 做对弹跳加碎屑，做错画面轻抖。丧气时和系统开了减少动态效果时都不给。 */
  juice(ok, x, y) {
    if (!sp.hasJuice(this.run.spirit)) return;
    platform.playSound(ok ? 'ok' : 'bad');
    if (ok) {
      for (let i = 0; i < 5; i++) this.fleck(x, y);
    } else if (!platform.reduceMotion() && this.registry.get('save')?.shake !== false) {
      this.cameras.main.shake(120, 0.006);
    }
  }

  /** 碎屑走对象池：一天几百次做对，每次现造五个圆会把渲染器拖垮。 */
  fleck(x, y) {
    const d = this.flecks.pop() || this.add.circle(0, 0, 7, C.good).setDepth(600);
    d.setActive(true).setVisible(true).setAlpha(1);
    d.x = x; d.y = y;
    this.tweens.add({
      targets: d, x: x + (Math.random() - 0.5) * 180, y: y - Math.random() * 150,
      alpha: 0, duration: 420,
      onComplete: () => { d.setActive(false).setVisible(false); this.flecks.push(d); }
    });
  }

  update(_t, deltaMs) {
    const dt = Math.min(deltaMs, 50) / 1000;
    this.room.update(dt, 150 * (this.station?.daySpeed ?? 1));
    this.updateForeman(dt);
    this.station?.update(dt);
  }
}
