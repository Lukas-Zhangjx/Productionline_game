// 上工。三个工位依次做完算一个半天。
import { Scene } from 'phaser';
import { CONFIG } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { platform } from '../platform.js';
import * as econ from '../rules/economy.js';
import * as sp from '../rules/spirit.js';
import * as lines from '../rules/lines.js';
import { STATION_NAMES, STATION_HINTS } from '../data/lines.js';
import { TopBar } from '../ui/TopBar.js';
import { buildWorkshop } from '../ui/Workshop.js';
import { buildHands } from '../ui/Hands.js';
import { needGuide } from './Guide.js';
import { levelBanner } from '../ui/Banner.js';
import { juice } from '../ui/Juice.js';
import { Pick } from '../stations/Pick.js';
import { Screw } from '../stations/Screw.js';
import { Label } from '../stations/Label.js';
import { Dust } from '../stations/Dust.js';
import { cast } from './ShiftCast.js';
import { execCast } from './ShiftExec.js';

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
    this.buildMates();
    this.buildExec();
    this.bar = new TopBar(this);
    this.bar.setMoney(this.run);
    this.hint = this.add.text(L.w / 2, L.hintY, '', { ...FONT.tiny }).setOrigin(0.5).setDepth(600);

    // 指引是切场景做的，回来 create() 会再跑一遍。
    // 不把进度存住的话，这半天的关卡会从头再来一遍——以前每关都是同一条线，
    // 看着像「又一关」所以没人发现；试工三条线轮着走，一眼就露馅了。
    const stamp = `${this.run.day}:${this.half}`;
    const resume = this.registry.get('queueStamp') === stamp;
    this.queue = resume ? this.registry.get('queue') : this.planQueue();
    this.index = resume ? (this.registry.get('queueIndex') ?? -1) : -1;
    this.registry.set('queueStamp', stamp);
    this.registry.set('queue', this.queue);
    this.actions = 0;
    this.okRun = 0;
    this.station = null;
    // Phaser 复用场景实例：create() 会再跑一遍，但实例上的旧属性还在。
    // lastLineT 不清，上一局的台词冷却会把这一局开头那句压掉；
    // flecks 不清，池子里装的是上一局已经销毁的对象，复用就炸。
    this.lastLineT = -999;
    this.flecks = [];

    platform.setMuted(this.registry.get('save')?.sound === false);
    platform.playSound('bgm_shift', { loop: true, volume: 0.32 });
    this.events.once('shutdown', () => platform.stopSound('bgm_shift'));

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

  /**
   * 这个半天做什么。
   * 一次只在一条线上，一个半天 = 这条线的三关，关越往后件数越多、传送带越快。
   * 被机器顶掉几个工位 = 你现在在第几条线上，三条全没了就是光荣下岗（走结局）。
   * 丧气时跳掉这个半天的第一关。
   */
  /** 第一天上半天是试工：三条线各走一关，让玩家先知道这厂里有几种活 */
  get isTour() {
    return CONFIG.tourFirstHalf && this.run.day === 1 && this.half === 0 && this.run.machines === 0;
  }

  planQueue() {
    if (this.isTour) return [...CONFIG.stationOrder];
    const key = CONFIG.stationOrder[this.run.machines];
    if (!key) return [];                      // 三条线全被顶了，这半天不该发生
    const skip = sp.skipCount(this.run.spirit);
    const n = Math.max(0, CONFIG.stagesPerHalf - skip);
    const q = Array.from({ length: n }, () => key);
    // 从第二条线开始，半天里偶尔有一关是去给顶掉你的那台机器擦灰。
    // 钱只有一半，而且不计良率——你现在是给机器打下手。
    if (this.run.machines > 0 && n > 1 && Math.random() < CONFIG.dustChance) {
      q[1 + Math.floor(Math.random() * (n - 1))] = 'dust';
    }
    return q;
  }

  // —— 组长 ——

  rand([a, b]) { return a + Math.random() * (b - a); }

  get foremanNear() { return this.fState === 'near'; }

  /** 有人盯着你：组长站到身后，或者领导在场。扣钱翻倍就看这个。 */
  get watched() { return this.foremanNear || this.eState === 'here'; }

  nextStation() {
    this.index += 1;
    this.registry.set('queueIndex', this.index);
    if (this.index >= this.queue.length) return this.endHalf();
    const key = this.queue[this.index];
    this.bar.setHeader(this.run.day, this.half, STATION_NAMES[key], (this.run.stage || 0) + 1);
    levelBanner(this, this.run, this.queue, this.index, this.isTour);

    const Maker = MAKERS[key];
    if (!Maker) return this.nextStation();
    const firstTime = !this.run.seenStations.includes(key);
    if (firstTime) this.run.seenStations.push(key);

    this.hint.setText(STATION_HINTS[key] || '');

    this.station = new Maker(this, {
      onResult: (r) => this.onResult(r),
      onIdleTick: () => this.onIdle(),
      onGesture: (type, d) => this.gesture(type, d)
    });
    this.station.onFinish = () => this.afterStation();
    this.station.start({
      day: this.run.day,
      spirit: this.run.spirit,
      firstTime,
      easySec: this.run.easySec || 0,
      idleSec: sp.idleSecFor(this.run.spirit),
      level: this.run.stage || 0
    });
  }

  /** 下一关换了活，先给张指引再开工。试工半天三条线各一张。 */
  toGuide(key) {
    this.registry.set('queueIndex', this.index);   // 回来接着这一关往下走
    this.registry.set('led', this.led);
    this.registry.set('run', this.run);
    this.registry.set('guideHalf', this.half);
    this.registry.set('guideKey', key);
    this.registry.set('guideTour', this.isTour);
    this.scene.start('Guide');
  }

  afterStation() {
    this.station.stop();
    this.station = null;
    this.hands?.restAll();
    // 试工半天不涨关卡：三条线各走一关，涨的话第三关的贴包装一上来就比正常难
    if (!this.isTour) this.run.stage = (this.run.stage || 0) + 1;   // 过了一关，下一关更难
    // 这一关刚混进新零件的话，先告诉玩家它的「坏」长什么样再开工。
    // 盯着一个网罩是不可能自己试出来「断了一根丝」是次品的。
    const next = this.queue[this.index + 1];
    if (next && needGuide(this.run, next, this.isTour)) return this.toGuide(next);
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

  onResult({ ok, x, y, practice, auto, station }) {
    // 玩家主动做的才算在干活，练习件也算，系统判的漏件不算。
    // 领导的判定数的是这个，不是计分数——每个工位头 3 件是练习、按设计不计分，
    // 数计分的话练习期间会把一直在干活的人也开除；
    // 把漏件也算进来的话，站着不动又会被算成在干活。
    if (!auto) this.actions = (this.actions || 0) + 1;
    if (!practice) {
      const before = this.led;
      // 擦灰要带上 dust：公司照常给，你的工钱减半，而且不计良率。
      // 不传这个标志的话擦灰会按全价算，后期全自动化了还能刷底薪。
      this.led = econ.applyOp(this.led, {
        ok, station, watched: this.watched, dust: station === 'dust'
      });
      this.afterScore(before, this.led, station);
      this.bar.setMoney({ ...this.run, me: this.previewMe(), company: this.previewCompany() });
      if (this.previewCompany() < 0) return this.toEnding('bankrupt');
    }
    juice(this, ok, x, y);
    if (this.station) this.bar.setLeft(this.station.total - this.station.spawned);
  }

  /** 流水只在收工时才真的结算，上工时顶部显示的是预览。 */
  previewMe() { return this.run.me + this.led.meDelta + this.led.bonuses - this.led.fines; }
  previewCompany() { return this.run.company + this.led.companyDelta + this.led.fines; }

  afterScore(before, after, station) {
    // 被盯着的这一程记两个数：做了几件、错了几件。
    // 他走的时候一件没错才给奖金；门槛是 watch.minOps，
    // 不然他刚站定你就收工，等于站着白拿。
    if (this.watched) {
      this.watchOps = (this.watchOps || 0) + (after.ok + after.bad - before.ok - before.bad);
      if (after.bad > before.bad) this.watchBad = (this.watchBad || 0) + 1;
    }
    // 组长每次来都重新计连错数，他一走就清零
    if (after.bad > before.bad && this.foremanNear) {
      this.bossBad = (this.bossBad || 0) + 1;
      if (this.bossBad >= 5) { this.toEnding('bossAngry'); return; }
    }
    if (after.bonuses > before.bonuses) {
      platform.playSound('sfx_bonus', { volume: 0.6 });
      this.say('bonus'); this.okRun = 0; return;
    }
    if (after.fines > before.fines) {
      platform.playSound('sfx_fine', { volume: 0.6 });
      this.say('fine', { station }); this.okRun = 0; return;
    }
    if (after.ok > before.ok && before.fines > 0) {
      this.okRun += 1;
      if (this.okRun === 5) { this.say('recover'); this.okRun = 0; }
    }
  }

  /** 有人开始盯着你：这一程的账从头记 */
  watchStart() { this.watchOps = 0; this.watchBad = 0; }

  /**
   * 盯完走了。一件没错、而且确实干了活，就给一笔奖金。
   * 奖金走 led.bonuses，和别的奖金一个口子，afterScore 里会顺带弹台词和音效。
   */
  watchEnd() {
    if ((this.watchBad || 0) > 0 || (this.watchOps || 0) < CONFIG.watch.minOps) return;
    const before = this.led;
    this.led = econ.applyWatchBonus(this.led);
    this.afterScore(before, this.led, this.station?.key);
    this.bar.setMoney({ ...this.run, me: this.previewMe(), company: this.previewCompany() });
  }

  onIdle() {
    // 领导在场时记一笔：开除要「系统判你停手」和「一件没做成」两个信号都齐。
    // 只看后者太脆——交接、指引、手速差一点都会被算成摸鱼，试玩第一天就被开除。
    if (this.eState === 'here') this.execIdleHit = true;
    const before = this.led;
    this.led = econ.applyIdle(this.led);
    this.say(this.led.fines > before.fines ? 'idleFine' : 'idleWarn');
    this.bar.setMoney({ ...this.run, me: this.previewMe(), company: this.previewCompany() });
  }

  /** 工位说现在是什么手势，手照着演。工位不碰手，手也不懂工位规则。 */
  gesture(type, d) {
    const h = this.hands;
    if (!h) return;
    if (type === 'poke') h.poke(d.x, d.y);
    else if (type === 'grip') h.grip(d.x, d.y);
    else if (type === 'twist') h.twist(d.p);
    else if (type === 'release') h.release(d.ok);
    else if (type === 'drag') h.drag(d.x, d.y);
    else if (type === 'drop') h.drop();
  }

  /** 做对弹跳加碎屑，做错画面轻抖。丧气时和系统开了减少动态效果时都不给。 */
  update(_t, deltaMs) {
    const dt = Math.min(deltaMs, 50) / 1000;
    const belt = 150 * (this.station?.daySpeed ?? 1);
    // 拣次品自己要用三排，别让闲置零件挤进来
    this.room.update(dt, belt, this.station?.key === 'pick' ? [] : [0, 2]);
    this.hands?.idle(dt);
    this.updateForeman(dt);
    this.updateMates(dt);
    this.updateExec(dt);
    // 「被盯着」的开始和结束在这儿统一判，不塞进各自的状态机：
    // 组长和领导可能同时在场，各记各的会把这一程的账来回清零。
    const now = this.watched;
    if (now !== this.wasWatched) {
      if (now) this.watchStart(); else this.watchEnd();
      this.wasWatched = now;
    }
    this.station?.update(dt);
  }
}

// 车间里的人单独一个文件，混进来；理由见 ShiftCast.js 开头。
Object.assign(Shift.prototype, cast, execCast);
