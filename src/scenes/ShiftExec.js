// 西装领导：预警、进场、盯着你、走掉，以及「看到摸鱼当场开除」那条判定。
//
// 单独一个文件，理由和 ShiftCast 一样：一个文件不超过 300 行。
// 他和组长、同事的区别在于他会直接结束这一局，所以判定要特别保守——
// 宁可放过真摸鱼的，也不能开除正在干活的人。
import { CONFIG } from '../config.js';
import * as econ from '../rules/economy.js';
import { C } from '../ui/palette.js';
import { showBubble } from '../ui/Bubble.js';
import { EXEC_LINES } from '../data/lines.js';

export const execCast = {
    /** 有人开始盯着你：这一程的账从头记 */
    watchStart() { this.watchOps = 0; this.watchBad = 0; },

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
    },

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
        // 没有活干的时候别开场：换工位、过场、指引这些空当里玩家想动也动不了，
        // 他一来就判「一件都没干成」，等于平白开除。这条不补，试玩第一天就会撞上。
        if (!this.station || this.station.finished) { this.eTimer = 1.5; return; }
        // 同时在场不超过两人。领导优先级最高：场上满了就把同事请走，
        // 但不跟组长挤——组长正在场就再等一会儿，等他走了再来。
        if (this.stageCount() >= CONFIG.watch.maxPeople) {
          if (this.fState !== 'off') { this.eTimer = 1.2; return; }
          if (this.mateOn) { this.tweens.killTweensOf(this.mateOn); this.mateGone(this.mateOn); }
        }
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
        this.execLive = 0;                      // 他看着的这几秒里，真正有活可干的时间
        this.execIdleHit = false;               // 这几秒里有没有被偷懒判定抓到过
        if (this.station) { this.station.sinceAction = 0; this.station.missRun = 0; }
        this.exec.setVisible(true);
        this.exec.face?.(-1);                 // 从右边进来，朝左走
        this.exec.step?.(true);
        this.tweens.add({
          targets: this.exec, x: L.zoneX + 150, duration: 1100, ease: 'Sine.inOut',
          onComplete: () => this.exec.step?.(false)   // 站定了就别踏步
        });
        this.execSay();
      }
      return;
    }

    if (this.eState === 'here') {
      if (this.station && !this.station.finished) this.execLive += dt;
      // 被抓的判定不在这儿算，走 onIdle()——那是游戏本来就有的偷懒事件，
      // 已经处理过「停手 5 秒 / 连漏 3 个」和「拣次品里忍住不点也是在干活」的区别。
      // 自己再算一套时间，必然会把老实干活的人也抓了（试过，确实抓了）。
      if (this.eTimer <= 0) {
        const did = (this.actions || 0) - (this.execActionsAt ?? 0);
        // 开除要三个条件同时成立，少一个都不算：
        //   1. 他在的时候确实有活可干（不是卡在交接或指引上）
        //   2. 这段时间里一件都没做成
        //   3. 游戏本来那套偷懒判定也抓到了你停手
        // 只看第 2 条太脆：实测 100% 准确率、一天 249 个操作的跑法照样被开除。
        // 第 3 条用的是现成的规则，它已经分得清「拣次品里忍住不点也是在干活」。
        const lazy = (this.execLive || 0) >= CONFIG.exec.liveSec && this.execIdleHit;
        if (did <= 0 && lazy) return this.fired();
        this.eState = 'leave';
        this.flashAlarm(false);
        this.say('bigBossGone');
        this.exec.face?.(1);                  // 往右边走掉
        this.exec.step?.(true);
        this.tweens.add({
          targets: this.exec, x: L.w + 250, duration: 1100, ease: 'Sine.inOut',
          onComplete: () => { this.exec.step?.(false); this.exec.setVisible(false); }
        });
        this.eTimer = this.rand(E.gapSec);
      }
      return;
    }

    if (this.eState === 'leave' && this.eTimer <= 0) this.eState = 'off';
  },

  execSay() {
    const pool = EXEC_LINES.filter((l) => l.on === 'bigBossHere');
    const l = pool[Math.floor(Math.random() * pool.length)];
    this.time.delayedCall(900, () => {
      if (this.eState === 'here') {
        showBubble(this, l.text, { x: CONFIG.layout.zoneX + 150, y: 430, ms: 2200 });
      }
    });
  },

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
  },

  fired() {
    if (this.eState === 'done') return;
    this.flashAlarm(false);
    const l = EXEC_LINES.find((x) => x.on === 'fired');
    showBubble(this, l.text, { x: CONFIG.layout.zoneX + 150, y: 430, ms: 1600 });
    this.eState = 'done';
    this.time.delayedCall(1500, () => this.toEnding('fired'));
  },
};
