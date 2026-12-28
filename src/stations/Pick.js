// 拣次品：送来 48 个扇叶，一半是坏的。点中坏的算对，点了好的或漏掉坏的算错。
import { CONFIG } from '../config.js';
import { C } from '../ui/palette.js';
import { Station } from './Station.js';
import { has } from '../assets.js';

const R = 66;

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
    this.badLeft = this.scoreOps;
    this.goodLeft = this.scoreOps;
    this.nextAt = 0;
    this.speed = (L.w + R * 4) / (this.baseInterval * 8);   // 过屏约 8 件的时间
    this.scene.input.on('pointerdown', this.onTap, this);
  }

  spawn() {
    const L = CONFIG.layout;
    // 剩下的好坏比例决定这一件是什么，保证总数对得上
    const bad = Math.random() < this.badLeft / (this.badLeft + this.goodLeft);
    if (bad) this.badLeft -= 1; else this.goodLeft -= 1;

    const it = this.acquire(bad ? 'bad' : 'good', () => this.makeBlade(bad));
    // 三排轮着来，不要连着两件落在同一排——那样眼睛不用扫，就没意思了
    const lanes = L.lanes;
    let lane = Math.floor(Math.random() * lanes.length);
    if (lane === this.lastLane) lane = (lane + 1 + Math.floor(Math.random() * 2)) % lanes.length;
    this.lastLane = lane;
    it.x = L.w + R * 2;
    it.y = lanes[lane];
    it.r = R;
    it.bad = bad;
    this.items.push(it);
    this.spawned += 1;
  }

  /**
   * 画一片扇叶。只在池子空的时候调用。
   * 好坏必须一眼分得出来——整个玩法就靠这一眼。所以坏的不是"颜色深一点"，
   * 是缺一片叶子 + 一道豁口，轮廓层面就不一样，扫一眼就能挑出来。
   */
  makeBlade(bad) {
    const key = bad ? 'blade_bad' : 'blade_good';
    if (has(this.scene, key)) {
      const img = this.scene.add.image(0, 0, key).setDisplaySize(R * 2, R * 2);
      return this.scene.add.container(0, 0, [img]);
    }
    const g = this.scene.add.graphics();
    const body = bad ? 0x9c7f63 : 0xe9e4d4;   // 深底上要跳得出来，好的亮、坏的闷
    g.fillStyle(body, 1).fillCircle(0, 0, R);
    g.lineStyle(6, C.ink, 1).strokeCircle(0, 0, R);

    // 好的三片叶子齐全，坏的缺一片
    const blades = bad ? 2 : 3;
    g.fillStyle(bad ? 0x7d6450 : 0xc9c0a8, 1);   // 好的也要看得出是三片叶子，不然像枚硬币
    for (let i = 0; i < blades; i++) {
      const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
      g.slice(0, 0, R - 12, a - 0.55, a + 0.55).fillPath();
    }
    g.lineStyle(5, C.ink, 1).strokeCircle(0, 0, 18);

    if (bad) {
      // 缺口：从边上啃掉一块，轮廓就破了
      g.fillStyle(C.belt, 1).fillTriangle(R * 0.25, -R * 0.95, R * 1.05, -R * 0.15, R * 0.2, R * 0.2);
      g.lineStyle(6, C.bad, 1)
        .lineBetween(R * 0.25, -R * 0.95, R * 0.2, R * 0.2)
        .lineBetween(R * 0.2, R * 0.2, R * 1.05, -R * 0.15);
      g.lineStyle(7, C.bad, 1).lineBetween(-R * 0.75, -R * 0.1, -R * 0.1, R * 0.75);
    }
    return this.scene.add.container(0, 0, [g]);
  }

  onTap(p) {
    if (this.finished) return;
    const it = this.hit(p.x, p.y);
    if (!it) return;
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
      if (it.x < -R * 2) {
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
