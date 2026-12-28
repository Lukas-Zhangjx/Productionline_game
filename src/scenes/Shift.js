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
import { buildMate, buildExec } from '../ui/Mate.js';
import { needGuide } from './Guide.js';
import { EXEC_LINES, MATE_LINES } from '../data/lines.js';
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
    this.buildMates();
    this.buildExec();
    this.bar = new TopBar(this);
    this.bar.setMoney(this.run);
    this.hint = this.add.text(L.w / 2, L.hintY, '', { ...FONT.tiny }).setOrigin(0.5).setDepth(600);

    this.queue = this.planQueue();
    this.actions = 0;
    this.okRun = 0;
    this.index = -1;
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
  planQueue() {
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

  buildForeman() {
    const L = CONFIG.layout;
    this.foreman = buildForeman(this).setDepth(4);
    this.foreman.y = L.foremanY;
    this.foreman.setVisible(false);          // 默认不在场
    this.shadow = this.add.graphics().setDepth(700);
    this.fState = 'off';
    this.fTimer = this.rand(CONFIG.foreman.gapSec);
    this.walkDir = 1;
  }

  /** 同事偶尔从背后走过去，有时搭句话 */
  buildMates() {
    const L = CONFIG.layout;
    this.mates = [0, 1, 2].map((k) => {
      const m = buildMate(this, k).setDepth(3).setScale(0.82);
      m.y = L.horizon - 6;
      m.setVisible(false);
      return m;
    });
    this.mateTimer = this.rand(CONFIG.mate.gapSec);
    this.mateOn = null;
  }

  /** 西装领导：来之前有预警，在场时被抓到摸鱼当场开除 */
  buildExec() {
    const L = CONFIG.layout;
    this.exec = buildExec(this).setDepth(6).setScale(0.95);
    this.exec.y = L.foremanY;
    this.exec.x = L.w + 200;
    this.exec.setVisible(false);
    this.alarm = this.add.graphics().setDepth(760);
    this.eState = 'off';
    this.eTimer = this.rand(CONFIG.exec.firstSec);
  }

  rand([a, b]) { return a + Math.random() * (b - a); }

  get foremanNear() { return this.fState === 'near'; }

  updateForeman(dt) {
    const L = CONFIG.layout;
    this.fTimer -= dt;
    const f = this.foreman;

    if (this.fState === 'off') {
      // 不在场。他不在的时候画面是空的，所以他一出现才有压迫感
      if (this.fTimer <= 0) {
        this.fState = 'enter';
        this.walkDir = Math.random() < 0.5 ? 1 : -1;
        f.x = this.walkDir > 0 ? -140 : L.w + 140;
        f.setScale(-this.walkDir, 1);
        f.setVisible(true);
      }
      return;
    }

    f.step(dt, this.fState !== 'near');

    if (this.fState === 'enter') {
      f.x += this.walkDir * 150 * dt;
      const target = this.walkDir > 0 ? L.zoneX - 60 : L.zoneX + 60;
      if ((this.walkDir > 0 && f.x >= target) || (this.walkDir < 0 && f.x <= target)) {
        this.fState = 'warn';
        this.fTimer = CONFIG.foreman.warnSec;
      }
    } else if (this.fState === 'warn') {
      const k = 1 - Math.max(0, this.fTimer) / CONFIG.foreman.warnSec;
      this.drawShadow(k * 0.28);
      if (this.fTimer <= 0) { this.fState = 'near'; this.fTimer = this.rand(CONFIG.foreman.staySec); }
    } else if (this.fState === 'near') {
      this.drawShadow(0.28);
      if (this.fTimer <= 0) {
        this.fState = 'leave';
        this.bossBad = 0;                     // 他一走，连错数清零
        this.drawShadow(0);
      }
    } else if (this.fState === 'leave') {
      f.x += this.walkDir * 170 * dt;
      if (f.x < -180 || f.x > L.w + 180) {
        this.fState = 'off';
        this.fTimer = this.rand(CONFIG.foreman.gapSec);
        f.setVisible(false);
      }
    }
  }

  /** 同事路过 */
  updateMates(dt) {
    const L = CONFIG.layout;
    if (this.mateOn) {
      this.mateOn.x += this.mateDir * 110 * dt;
      if (this.mateOn.x < -160 || this.mateOn.x > L.w + 160) {
        this.mateOn.setVisible(false);
        this.mateOn = null;
        this.mateTimer = this.rand(CONFIG.mate.gapSec);
      }
      return;
    }
    this.mateTimer -= dt;
    if (this.mateTimer > 0) return;
    const m = this.mates[Math.floor(Math.random() * this.mates.length)];
    this.mateDir = Math.random() < 0.5 ? 1 : -1;
    m.x = this.mateDir > 0 ? -150 : L.w + 150;
    m.setScale(-this.mateDir * 0.82, 0.82);
    m.setVisible(true);
    this.mateOn = m;
    if (Math.random() < CONFIG.mate.talkChance) {
      const t = MATE_LINES[Math.floor(Math.random() * MATE_LINES.length)];
      this.time.delayedCall(1400, () => {
        if (this.mateOn === m) showBubble(this, t, { x: m.x, y: L.horizon - 230, ms: 1800 });
      });
    }
  }

  /**
   * 西装领导。
   * off -> warn（组长先慌，红灯闪，玩家有时间把手放回去）-> here -> leave
   * 在 here 期间停手超过 execIdleSec 就当场开除。
   */
  updateExec(dt) {
    const L = CONFIG.layout;
    const E = CONFIG.exec;
    this.eTimer -= dt;

    if (this.eState === 'off') {
      if (this.eTimer <= 0) {
        this.eState = 'warn';
        this.eTimer = E.warnSec;
        this.say('bigBossWarn');
        this.flashAlarm(true);
      }
      return;
    }

    if (this.eState === 'warn') {
      if (this.eTimer <= 0) {
        this.eState = 'here';
        this.eTimer = E.staySec;
        // 他进场时记一下你做成了多少件，走的时候再看。
        // 判定就一条：他看着你的这几秒，你一件活都没干成。
        // 试过用时间算「停手」，也试过复用偷懒事件，两条都不行——
        // 拣次品里连着来几片好扇叶是常事，忍住不点是正确操作，
        // 按时间判会抓老实人，按偷懒事件判又抓不到真摸鱼的。
        this.execActionsAt = this.actions || 0;
        if (this.station) { this.station.sinceAction = 0; this.station.missRun = 0; }
        this.exec.setVisible(true);
        this.tweens.add({ targets: this.exec, x: L.zoneX + 150, duration: 700, ease: 'Quad.out' });
        this.execSay();
      }
      return;
    }

    if (this.eState === 'here') {
      // 被抓的判定不在这儿算，走 onIdle()——那是游戏本来就有的偷懒事件，
      // 已经处理过「停手 5 秒 / 连漏 3 个」和「拣次品里忍住不点也是在干活」的区别。
      // 自己再算一套时间，必然会把老实干活的人也抓了（试过，确实抓了）。
      if (this.eTimer <= 0) {
        const did = (this.actions || 0) - (this.execActionsAt ?? 0);
        if (did <= 0) return this.fired();     // 他看了半天，你一件都没干成
        this.eState = 'leave';
        this.flashAlarm(false);
        this.say('bigBossGone');
        this.tweens.add({
          targets: this.exec, x: L.w + 250, duration: 800,
          onComplete: () => this.exec.setVisible(false)
        });
        this.eTimer = this.rand(E.gapSec);
      }
      return;
    }

    if (this.eState === 'leave' && this.eTimer <= 0) this.eState = 'off';
  }

  execSay() {
    const pool = EXEC_LINES.filter((l) => l.on === 'bigBossHere');
    const l = pool[Math.floor(Math.random() * pool.length)];
    this.time.delayedCall(900, () => {
      if (this.eState === 'here') {
        showBubble(this, l.text, { x: CONFIG.layout.zoneX + 150, y: 430, ms: 2200 });
      }
    });
  }

  /** 预警：红灯闪。看见这个就把手放回传送带上 */
  flashAlarm(on) {
    const L = CONFIG.layout;
    this.alarm.clear();
    if (this.alarmTween) { this.alarmTween.stop(); this.alarmTween = null; }
    if (!on) { this.alarm.setAlpha(1); return; }
    this.alarm.fillStyle(C.bad, 0.5).fillRect(0, L.topBar, L.w, 16);
    this.alarm.fillStyle(C.bad, 0.5).fillRect(0, L.h - 16, L.w, 16);
    this.alarm.setAlpha(1);
    this.alarmTween = this.tweens.add({
      targets: this.alarm, alpha: 0.15, duration: 320, yoyo: true, repeat: -1
    });
  }

  fired() {
    if (this.eState === 'done') return;
    this.flashAlarm(false);
    const l = EXEC_LINES.find((x) => x.on === 'fired');
    showBubble(this, l.text, { x: CONFIG.layout.zoneX + 150, y: 430, ms: 1600 });
    this.eState = 'done';
    this.time.delayedCall(1500, () => this.toEnding('fired'));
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
    this.bar.setHeader(this.run.day, this.half, STATION_NAMES[key], (this.run.stage || 0) + 1);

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

  afterStation() {
    this.station.stop();
    this.station = null;
    this.hands?.restAll();
    this.run.stage = (this.run.stage || 0) + 1;     // 过了一关，下一关更难
    // 这一关刚混进新零件的话，先告诉玩家它的「坏」长什么样再开工。
    // 盯着一个网罩是不可能自己试出来「断了一根丝」是次品的。
    if (this.index + 1 < this.queue.length && needGuide(this.run)) {
      this.registry.set('led', this.led);
      this.registry.set('run', this.run);
      this.registry.set('guideHalf', this.half);
      return this.scene.start('Guide');
    }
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
        ok, station, foremanNear: this.foremanNear, dust: station === 'dust'
      });
      this.afterScore(before, this.led, station);
      this.bar.setMoney({ ...this.run, me: this.previewMe(), company: this.previewCompany() });
      if (this.previewCompany() < 0) return this.toEnding('bankrupt');
    }
    this.juice(ok, x, y);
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

  onIdle() {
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
  juice(ok, x, y) {
    if (!sp.hasJuice(this.run.spirit)) return;
    platform.playSound(ok ? 'sfx_ok' : 'sfx_bad', { volume: ok ? 0.5 : 0.6 });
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
    const belt = 150 * (this.station?.daySpeed ?? 1);
    // 拣次品自己要用三排，别让闲置零件挤进来
    this.room.update(dt, belt, this.station?.key === 'pick' ? [] : [0, 2]);
    this.hands?.idle(dt);
    this.updateForeman(dt);
    this.updateMates(dt);
    this.updateExec(dt);
    this.station?.update(dt);
  }
}
