// 擦灰。工位被机器顶掉之后，那 45 秒改成给机器擦灰：点几下就行。
// 不会做错，漏掉只是少赚；钱只有一半，而且不计良率。
import { CONFIG } from '../config.js';
import { C } from '../ui/palette.js';
import { Station } from './Station.js';

const R = 58;

export class Dust extends Station {
  constructor(scene, opts) {
    super(scene, opts);
    this.key = 'dust';
    this.baseInterval = 1.8;
  }

  onStart() {
    this.total = this.scoreOps;
    this.nextAt = 0;
    this.machine = this.drawMachine();
    this.layer.add(this.machine);
    this.scene.input.on('pointerdown', this.onTap, this);
  }

  /** 顶掉你的那台机器，一个方盒子加一只机械臂 */
  drawMachine() {
    const L = CONFIG.layout;
    const g = this.scene.add.graphics();
    g.fillStyle(C.metal, 1).fillRoundedRect(-130, -120, 260, 210, 16);
    g.lineStyle(7, C.ink, 1).strokeRoundedRect(-130, -120, 260, 210, 16);
    g.fillStyle(C.ink, 1).fillRoundedRect(-92, -92, 184, 76, 8);        // 面板
    g.fillStyle(C.good, 1).fillCircle(-58, -54, 11);
    g.fillStyle(C.gold, 1).fillCircle(-18, -54, 11);
    g.fillStyle(C.bad, 1).fillCircle(22, -54, 11);
    g.fillStyle(C.metal, 1).fillRoundedRect(96, -40, 108, 30, 14);      // 机械臂
    g.lineStyle(7, C.ink, 1).strokeRoundedRect(96, -40, 108, 30, 14);
    return this.scene.add.container(L.zoneX, L.beltY - 40, [g]);
  }

  spawn() {
    const L = CONFIG.layout;
    const it = this.acquire('dust', () => {
      const g = this.scene.add.graphics();
      g.fillStyle(0xb9b2a0, 0.9).fillCircle(0, 0, R);
      g.fillStyle(0xa39c8c, 0.9).fillCircle(-18, -12, 26).fillCircle(20, 14, 22);
      g.lineStyle(5, C.ink, 0.45).strokeCircle(0, 0, R);
      return this.scene.add.container(0, 0, [g]);
    });
    it.x = L.zoneX + (Math.random() - 0.5) * 300;
    it.y = L.beltY - 40 + (Math.random() - 0.5) * 130;
    it.r = R;
    this.items.push(it);
    this.spawned += 1;
  }

  onTap(p) {
    if (this.finished) return;
    const it = this.hit(p.x, p.y);
    if (!it) return;
    it.dead = true;
    this.onGesture('poke', { x: it.x, y: it.y });
    this.report(true, it.x, it.y);        // 擦灰做不错
    this.scene.tweens.add({
      targets: it, alpha: 0, scale: 1.4, duration: 200,
      onComplete: () => this.release(it)
    });
  }

  onUpdate() {
    if (this.spawned < this.total && this.t >= this.nextAt) {
      this.spawn();
      this.nextAt = this.t + this.interval();
    }
    this.items = this.items.filter((i) => !i.dead);
    if (this.spawned >= this.total && this.t >= this.nextAt + 1) this.finish();
  }

  stop() {
    this.scene.input.off('pointerdown', this.onTap, this);
    super.stop();
  }
}
