// 四个工位的共用底座。对外只有 start(ctx) / update(dt) / stop()，
// 结果只通过 onResult({ ok, x, y }) 上报。
import { CONFIG } from '../config.js';
import { slowRate, opsFor } from '../rules/spirit.js';

export class Station {
  constructor(scene, { onResult, onIdleTick, onGesture }) {
    this.scene = scene;
    this.onResult = onResult;
    this.onIdleTick = onIdleTick;
    // 工位告诉画面「现在是什么手势」，由 ui/Hands.js 演出来。
    // 工位自己不碰手，手也不懂工位规则，两边只通过这一个口子说话。
    this.onGesture = onGesture || (() => {});
    this.layer = scene.add.container(0, 0);
    this.items = [];
    this.started = false;      // start() 之前 update() 不能动：Overtime 要等 700 毫秒才开工
    this.pools = {};           // 零件一律走对象池，不在 update 里新建
  }

  /**
   * ctx: { day, spirit, firstTime, easySec, idleSec, ops, level }
   * ops 只有加班时才传（固定 15 件），平时按精神算。
   * level 是这条线上的第几关（从 0 起），越往后件数越多、传送带越快。
   * 件数按精神打折，间隔同步拉长，所以慢下来只是少赚，不会来不及。
   */
  start(ctx) {
    this.ctx = ctx;
    this.started = true;
    this.t = 0;
    this.spawned = 0;
    this.finished = false;
    this.sinceAction = 0;
    this.missRun = 0;

    // 关卡难度：件数往上加，传送带往上提。封顶是为了别把后期变成受刑。
    this.level = Math.min(ctx.level ?? 0, CONFIG.stage.maxLevel);
    const base = CONFIG.opsPerStation + this.level * CONFIG.stage.opsAdd;
    this.scoreOps = ctx.ops ?? opsFor(base, ctx.spirit);
    this.levelSpeed = 1 + this.level * CONFIG.stage.speedUp;
    this.daySpeed = Math.pow(1.04, Math.max(0, ctx.day - 1));
    this.slow = slowRate(ctx.spirit);
    this.practiceLeft = ctx.firstTime ? 3 : 0;
    this.easyLeft = ctx.easySec || 0;

    this.onStart();   // 传送带由 ui/Workshop.js 画，工位只管零件
  }

  /** 当前这一件的间隔。前 3 件减速练习，功能饮料让前 10 秒也慢下来。 */
  interval() {
    let mul = this.daySpeed * this.levelSpeed * this.slow;
    if (this.practiceLeft > 0) mul *= 0.5;
    if (this.easyLeft > 0) mul *= 0.7;
    return this.baseInterval / mul;
  }

  update(dt) {
    if (!this.started || this.finished) return;
    this.t += dt;
    this.sinceAction += dt;
    if (this.easyLeft > 0) this.easyLeft -= dt;
    this.onUpdate(dt);
    this.checkIdle();
  }

  /** 停手太久或连着漏，算一次偷懒。判定秒数在精神为 0 时收紧过。 */
  checkIdle() {
    const limit = this.ctx.idleSec ?? CONFIG.fine.idleSec;
    if (this.sinceAction >= limit) {
      this.sinceAction = 0;
      this.onIdleTick?.();
    }
  }

  /**
   * 练习的前 3 件不扣钱也不计数，但照样给反馈。
   * auto = true 表示这是系统判的漏件（东西自己过去了），不是玩家动的手。
   * 领导的「有没有在干活」只认玩家主动做的，不然站着不动也会被算成在干活。
   */
  report(ok, x, y, { auto = false } = {}) {
    this.sinceAction = 0;
    const practice = this.practiceLeft > 0;
    if (practice) this.practiceLeft -= 1;
    if (ok) this.missRun = 0;
    else if (++this.missRun >= CONFIG.fine.idleMiss) {
      this.missRun = 0;
      this.onIdleTick?.();
    }
    this.onResult({ ok, x, y, practice, auto, station: this.key });
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.onFinish?.();
  }

  stop() {
    this.layer.destroy();
    this.items.length = 0;
  }

  /** 点击范围比图形大 20%，同时命中几个时取最近的。 */
  hit(px, py, pad = CONFIG.layout.tapPad) {
    let best = null;
    let bestD = Infinity;
    for (const it of this.items) {
      if (it.dead) continue;
      const r = it.r * pad;
      const d = Math.hypot(it.x - px, it.y - py);
      if (d <= r && d < bestD) { best = it; bestD = d; }
    }
    return best;
  }

  /**
   * 取一个零件。池子里有就复用，没有才 make()。
   * 为什么非池不可：一个拣次品工位要送 48 片扇叶，一天六轮就是 288 个 Graphics，
   * 现造现销毁会让渲染器攒一堆垃圾（真的见过着色器编译崩掉），低端机上也顶不住。
   */
  acquire(key, make) {
    const pool = (this.pools[key] ||= []);
    const it = pool.pop();
    if (!it) {
      const made = make();
      made.poolKey = key;
      this.layer.add(made);
      return made;
    }
    it.setActive(true).setVisible(true);
    it.setAlpha(1).setScale(1).setAngle(0);
    it.dead = false;
    return it;
  }

  /** 零件用完了收回池子，不要 destroy。 */
  release(it) {
    if (!it || it.released) return;
    it.released = true;
    it.dead = true;
    it.setActive(false).setVisible(false);
    this.scene.tweens.killTweensOf(it);
    (this.pools[it.poolKey] ||= []).push(it);
    it.released = false;
  }

  // 子类实现
  onStart() {}
  onUpdate() {}
}
