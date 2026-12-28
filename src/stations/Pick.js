// 拣次品：送来 48 个扇叶，一半是坏的。点中坏的算对，点了好的或漏掉坏的算错。
import { CONFIG } from '../config.js';
import { C } from '../ui/palette.js';
import { Station } from './Station.js';
import { PART_TYPES, typesForLevel } from '../data/parts.js';
import { buildPart } from '../ui/Parts.js';



export class Pick extends Station {
  constructor(scene, opts) {
    super(scene, opts);
    this.key = 'pick';
    this.baseInterval = 0.9;
  }

  onStart() {
    const L = CONFIG.layout;
    this.total = this.scoreOps * 2;          // 一半好一半坏，坏的才算钱
    this.lastLane = -1;
    // 这一关有哪几种零件。种类越多越要真的分辨，不能只记一个特征
    this.types = typesForLevel(this.level, CONFIG.stage.typesAt);
    if (this.types.length === 0) this.types = [PART_TYPES[0]];
    this.maxR = Math.max(...this.types.map((t) => t.r));
    this.badLeft = this.scoreOps;
    this.goodLeft = this.scoreOps;
    this.nextAt = 0;
    this.speed = (L.w + this.maxR * 4) / (this.baseInterval * 8);   // 过屏约 8 件的时间
    this.scene.input.on('pointerdown', this.onTap, this);
  }

  spawn() {
    const L = CONFIG.layout;
    // 剩下的好坏比例决定这一件是什么，保证总数对得上
    const bad = Math.random() < this.badLeft / (this.badLeft + this.goodLeft);
    if (bad) this.badLeft -= 1; else this.goodLeft -= 1;
    const type = this.types[Math.floor(Math.random() * this.types.length)];

    const it = this.acquire(`${type.key}_${bad ? 'bad' : 'good'}`,
      () => buildPart(this.scene, type, bad));
    // 三排轮着来，不要连着两件落在同一排——那样眼睛不用扫，就没意思了
    const lanes = L.lanes;
    let lane = Math.floor(Math.random() * lanes.length);
    if (lane === this.lastLane) lane = (lane + 1 + Math.floor(Math.random() * 2)) % lanes.length;
    this.lastLane = lane;
    it.x = L.w + this.maxR * 2;
    it.y = lanes[lane];
    it.r = type.r;
    it.bad = bad;
    this.items.push(it);
    this.spawned += 1;
  }

  onTap(p) {
    if (this.finished) return;
    const it = this.hit(p.x, p.y);
    if (!it) { this.onGesture('poke', { x: p.x, y: p.y }); return; }   // 点空了手也要动
    this.onGesture('poke', { x: it.x, y: it.y });
    it.dead = true;
    this.report(it.bad, it.x, it.y);
    this.pop(it, it.bad);
  }

  /** 拣出来的往上飞，点错的原地抖一下。飞完回池子，不销毁。 */
  pop(it, ok) {
    this.scene.tweens.add({
      targets: it,
      y: ok ? it.y - 160 : it.y,
      x: ok ? it.x : it.x + 8,
      alpha: 0,
      duration: ok ? 260 : 200,
      onComplete: () => this.release(it)
    });
  }

  onUpdate(dt) {
    if (this.spawned < this.total && this.t >= this.nextAt) {
      this.spawn();
      this.nextAt = this.t + this.interval();
    }
    for (const it of this.items) {
      if (it.dead) continue;
      it.x -= this.speed * dt;
      if (it.x < -this.maxR * 2) {
        it.dead = true;
        if (it.bad) {
          this.report(false, it.x, it.y, { auto: true });   // 漏掉坏的算错，但不是玩家动的手
        } else {
          // 好的自己过去不算钱，但「忍住不点」也是在干活：
          // 不在这里把偷懒计时清零的话，连着来六片好的就够 5.4 秒，
          // 玩家什么都没做错却会挨罚。
          this.sinceAction = 0;
        }
        this.release(it);
      }
    }
    this.items = this.items.filter((i) => !i.dead);
    if (this.spawned >= this.total && this.items.length === 0) this.finish();
  }

  stop() {
    this.scene.input.off('pointerdown', this.onTap, this);
    super.stop();
  }
}
