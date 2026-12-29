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
import { line, BOSS_LINES, MATE_LINES } from '../data/lines.js';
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

    /**
     * 现在产线后面站着几个人。
     *
     * 三个人一起在后面晃，画面就乱了，而且谁在盯着你根本看不出来——
     * 「被盯着扣钱翻倍」这条规则要能看懂，前提是一眼能认出谁在盯。
     * 所以卡上限：领导 > 组长 > 同事，满了就让后来的等一会儿。
     */
    stageCount() {
      // 数的是「已经在流程里的人」，不是「已经看得见的人」。
      // 领导在 warn 那几秒还没显形，按可见数的话同事会趁这个空当进场，
      // 等他一现身就变成三个了——实测峰值 3，就是这么来的。
      // 「正在走出画面」也得算：领导的 leave 状态里人还在屏幕上走，
      // 不算的话下一个会提前进场，画面上还是三个人。
      const on = (state, obj) => (state !== 'off' || obj?.visible ? 1 : 0);
      return on(this.fState, this.foreman) + (this.mateOn ? 1 : 0) + on(this.eState, this.exec);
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
          if (this.stageCount() >= CONFIG.watch.maxPeople) { this.fTimer = 1.2; return; }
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
      // 同事优先级最低，人满了就再等等
      if (this.stageCount() >= CONFIG.watch.maxPeople) { this.mateTimer = 1.5; return; }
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
