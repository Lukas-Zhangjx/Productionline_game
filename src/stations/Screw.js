// 打螺丝：按住拧，进度 1 秒走满，在 78%–92% 之间松手算对。
// 早松是没拧紧，超过 92% 是滑丝，到时间没按算漏。
import { CONFIG } from '../config.js';
import { C, FONT } from '../ui/palette.js';
import { Station } from './Station.js';

const R = 92;
const FILL_SEC = 1;
const LO = 0.78;
const HI = 0.92;
const MAX = 1.25;

export class Screw extends Station {
  constructor(scene, opts) {
    super(scene, opts);
    this.key = 'screw';
    this.baseInterval = 1.8;
  }

  onStart() {
    this.total = this.scoreOps;
    this.nextAt = 0;
    this.cur = null;
    this.holding = false;
    this.progress = 0;
    this.scene.input.on('pointerdown', this.onDown, this);
    this.scene.input.on('pointerup', this.onUp, this);
  }

  spawn() {
    const L = CONFIG.layout;
    const it = this.acquire('screw', () => this.makeScrew());
    it.x = L.zoneX;
    it.y = L.beltY - 20;
    it.r = R;
    it.ring.clear();
    it.setScale(0.6);
    this.scene.tweens.add({ targets: it, scale: 1, duration: 160 });
    this.items.push(it);
    this.cur = it;
    this.progress = 0;
    this.holding = false;
    this.spawned += 1;
  }

  /** 只在池子空的时候调用。目标区间画在环上，让玩家自己看出来该什么时候松手。 */
  makeScrew() {
    const g = this.scene.add.graphics();
    g.fillStyle(0xd9d3c2, 1).fillCircle(0, 0, R);
    g.lineStyle(6, C.ink, 1).strokeCircle(0, 0, R);
    g.lineStyle(14, 0x5b6360, 1).beginPath()
      .arc(0, 0, R + 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * MAX).strokePath();
    g.lineStyle(14, C.good, 0.45).beginPath()
      .arc(0, 0, R + 22, -Math.PI / 2 + Math.PI * 2 * LO, -Math.PI / 2 + Math.PI * 2 * HI).strokePath();
    g.lineStyle(6, C.ink, 1).strokeCircle(0, 0, 26);
    g.lineStyle(8, C.ink, 1).lineBetween(-18, 0, 18, 0);

    const ring = this.scene.add.graphics();
    const it = this.scene.add.container(0, 0, [g, ring]);
    it.ring = ring;
    return it;
  }

  onDown() {
    if (this.finished || !this.cur) return;
    this.holding = true;
    this.onGesture('grip', { x: this.cur.x, y: this.cur.y });
  }

  onUp() {
    if (this.finished || !this.cur || !this.holding) return;
    const p = this.progress;
    const ok = p >= LO && p <= HI;
    this.settle(ok);
  }

  settle(ok, auto = false) {
    this.onGesture('release', { ok });
    const it = this.cur;
    this.cur = null;
    this.holding = false;
    it.dead = true;
    this.report(ok, it.x, it.y, { auto });
    this.scene.tweens.add({
      targets: it, alpha: 0, scale: ok ? 1.15 : 0.9, duration: 200,
      onComplete: () => this.release(it)
    });
  }

  drawRing() {
    const it = this.cur;
    if (!it) return;
    const p = Math.min(this.progress, MAX);
    it.ring.clear();
    if (p <= 0) return;
    const col = p > HI ? C.bad : p >= LO ? C.good : C.warn;
    it.ring.lineStyle(14, col, 1).beginPath()
      .arc(0, 0, R + 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p).strokePath();
  }

  onUpdate(dt) {
    if (!this.cur && this.spawned < this.total && this.t >= this.nextAt) {
      this.spawn();
      this.nextAt = this.t + this.interval();
    }
    if (this.cur) {
      if (this.holding) {
        this.progress += dt / FILL_SEC;
        if (this.progress >= MAX) this.settle(false);   // 一直按着就是滑丝
        else { this.drawRing(); this.onGesture('twist', { p: Math.min(this.progress, 1) }); }
      } else if (this.t >= this.nextAt) {
        this.settle(false, true);                       // 到时间没按，算漏
      }
    }
    this.items = this.items.filter((i) => !i.dead);
    if (this.spawned >= this.total && !this.cur && this.items.length === 0) this.finish();
  }

  stop() {
    this.scene.input.off('pointerdown', this.onDown, this);
    this.scene.input.off('pointerup', this.onUp, this);
    super.stop();
  }
}
