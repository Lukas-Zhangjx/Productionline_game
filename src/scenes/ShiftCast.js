// 车间里的人：组长、同事、西装领导，还有组长走近时压过来的影子。
//
// 为什么单独一个文件：Shift 本来就要管工位、计分、罚款、换场和结算，
// 再塞进一屋子人就没法看了（项目规范是一个文件不超过 300 行）。
// 这里只管「谁在画面上、走到哪、说什么」；算钱和判罚仍然在 Shift。
//
// 这些方法是挂到 Shift 原型上的，所以里面的 this 就是场景本身，
// 和原来写在 Shift 里一模一样，调用处一个字都不用改。
import { CONFIG, toYuan } from '../config.js';
import { C } from '../ui/palette.js';
import { buildForeman } from '../ui/Foreman.js';
import { buildMate, buildExec } from '../ui/Mate.js';
import { showBubble } from '../ui/Bubble.js';
import { line, BOSS_LINES, MATE_LINES, EXEC_LINES } from '../data/lines.js';
import * as lines from '../rules/lines.js';   // say() 的台词冷却规则跟着一起搬过来了

export const cast = {
    buildForeman() {
      const L = CONFIG.layout;
      this.foreman = buildForeman(this).setDepth(4);
      this.foreman.y = L.foremanY;
      this.foreman.setVisible(false);          // 默认不在场
      this.shadow = this.add.graphics().setDepth(700);
      this.fState = 'off';
      this.fTimer = this.rand(CONFIG.foreman.gapSec);
      this.walkDir = 1;
    },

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
    },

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
    },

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
          // 朝向要跟走向一致。走路图是朝右画的，所以往右走 scaleX 就是 +1。
          // 以前这里写的是 -walkDir：那会儿组长只有一张正面立绘，翻不翻都看不出来；
          // 换成侧面逐帧之后，这个符号错了就是在倒着走。
          f.setScale(this.walkDir, 1);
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
    },

    /** 同事路过 */
    updateMates(dt) {
      if (this.mateOn) return;                 // 走过来那套由 tween 收尾，这里不插手
      this.mateTimer -= dt;
      if (this.mateTimer > 0) return;
      const m = this.mates[Math.floor(Math.random() * this.mates.length)];
      this.mateOn = m;
      if (Math.random() < CONFIG.mate.comeChance) this.mateComes(m);
      else this.matePasses(m);
    },

    /** 同事走掉，位置归零，等下一个 */
    mateGone(m) {
      m.setVisible(false);
      if (this.mateOn === m) {
        this.mateOn = null;
        this.mateTimer = this.rand(CONFIG.mate.gapSec);
      }
    },

    /**
     * 同事从墙边走到跟前，说句话，再走回去。
     *
     * 三张同事图都是正面站着的，所以「走向镜头」比「横着滑过去」更站得住：
     * 横着走要侧面图，正面图横移看着像在飘。由远到近只要改大小和高度，
     * 正面图反而正好——而且画面有了纵深，不再是一条横带。
     */
    mateComes(m) {
      const L = CONFIG.layout, K = CONFIG.mate;
      const fromX = Math.random() < 0.5 ? 150 : L.w - 150;
      m.setScale(K.farScale);
      m.x = fromX; m.y = K.farY;
      m.setVisible(true);
      m.face?.(L.zoneX > fromX ? 1 : -1);
      m.step?.(true);
      const back = () => {
        m.face?.(fromX > m.x ? 1 : -1);
        m.step?.(true);
        this.tweens.add({
          targets: m, x: fromX, y: K.farY, scaleX: K.farScale, scaleY: K.farScale,
          duration: K.comeSec * 1000, ease: 'Sine.inOut', onComplete: () => this.mateGone(m)
        });
      };
      this.tweens.add({
        targets: m, x: L.zoneX, y: K.nearY, scaleX: K.nearScale, scaleY: K.nearScale,
        duration: K.comeSec * 1000, ease: 'Sine.inOut',
        onComplete: () => {
          m.step?.(false);                     // 走到跟前就站住，别原地踏步
          this.mateSay(m, K.nearY - 300);
          this.time.delayedCall(K.staySec * 1000, back);
        }
      });
    },

    /** 同事从后面横着路过，不过来 */
    matePasses(m) {
      const L = CONFIG.layout;
      const dir = Math.random() < 0.5 ? 1 : -1;
      m.setScale(0.82);
      m.face?.(dir);                            // 朝向用 flipX，别拿 scaleX 兼做
      m.step?.(true);
      m.x = dir > 0 ? -150 : L.w + 150;
      m.y = L.horizon - 6;
      m.setVisible(true);
      this.tweens.add({
        targets: m, x: dir > 0 ? L.w + 160 : -160,
        duration: (L.w + 320) / 110 * 1000, ease: 'Linear',
        onComplete: () => this.mateGone(m)
      });
      this.time.delayedCall(1400, () => this.mateSay(m, L.horizon - 230));
    },

    /** 同事的闲话。台词从 COPY.md 搬进 data/lines.js，这里只负责挑和弹。 */
    mateSay(m, y) {
      if (this.mateOn !== m || Math.random() >= CONFIG.mate.talkChance) return;
      const t = MATE_LINES[Math.floor(Math.random() * MATE_LINES.length)];
      showBubble(this, t, { x: m.x, y, ms: 1800 });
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

    drawShadow(a) {
      const L = CONFIG.layout;
      this.shadow.clear();
      if (a <= 0) return;
      this.shadow.fillStyle(C.shadow, a).fillRect(0, L.topBar, L.w, L.h - L.topBar);
      // 影子从他站的位置往玩家这边铺过来，比全屏压黑更像"人走近了"
      this.shadow.fillStyle(C.shadow, a * 0.8)
        .fillTriangle(this.foreman.x - 120, L.horizon, this.foreman.x + 120, L.horizon,
                      this.foreman.x, L.h);
    },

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
    },

    // —— 工位流转 ——,
};
