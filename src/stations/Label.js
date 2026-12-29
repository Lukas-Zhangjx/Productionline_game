// 贴包装：把标签拖到箱子上对齐，误差 28 像素以内算对。
// 四分之一的标签是倒的，得先点一下转正，贴反了算错。
import { has } from '../assets.js';
import { CONFIG } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { Station } from './Station.js';

const TOL = 28;
const LW = 180;
const LH = 110;
const TAP_SLOP = 20;

export class Label extends Station {
  constructor(scene, opts) {
    super(scene, opts);
    this.key = 'label';
    this.baseInterval = 1.8;
  }

  onStart() {
    this.total = this.scoreOps;
    this.nextAt = 0;
    this.cur = null;
    this.drag = null;
    this.scene.input.on('pointerdown', this.onDown, this);
    this.scene.input.on('pointermove', this.onMove, this);
    this.scene.input.on('pointerup', this.onUp, this);
  }

  spawn() {
    const L = CONFIG.layout;
    const flipped = Math.random() < 0.25;

    const it = this.acquire('box', () => this.makeBox());
    const tagBox = this.acquire('tag', () => this.makeTag());
    it.x = L.zoneX; it.y = L.beltY - 40;
    tagBox.x = L.zoneX; tagBox.y = L.hintY - 150;
    tagBox.setAngle(flipped ? 180 : 0);
    tagBox.r = Math.max(LW, LH) / 2;

    it.r = 150; it.tag = tagBox; it.flipped = flipped;
    this.items.push(it);
    this.cur = it;
    this.spawned += 1;
  }

  makeBox() {
    // 有纸箱的图就用图。这张图一直躺在包里没人用——代码画的箱子和
    // 传送带上那些生成的零件摆在一起，一眼看出是两套东西。
    const kids = [];
    if (has(this.scene, 'carton')) {
      kids.push(this.scene.add.image(0, 0, 'carton').setDisplaySize(260, 260));
    } else {
      const box = this.scene.add.graphics();
      box.fillStyle(C.box, 1).fillRoundedRect(-130, -130, 260, 260, 10);
      box.lineStyle(6, C.ink, 1).strokeRoundedRect(-130, -130, 260, 260, 10);
      box.fillStyle(C.boxTape, 0.55).fillRect(-130, -18, 260, 36);
      kids.push(box);
    }
    const mark = this.scene.add.graphics();
    mark.lineStyle(4, C.ink, 0.45).strokeRect(-LW / 2, -LH / 2, LW, LH);  // 贴标签的位置
    kids.push(mark);
    return this.scene.add.container(0, 0, kids);
  }

  makeTag() {
    const tag = this.scene.add.graphics();
    tag.fillStyle(C.panel, 1).fillRoundedRect(-LW / 2, -LH / 2, LW, LH, 8);
    tag.lineStyle(5, C.ink, 1).strokeRoundedRect(-LW / 2, -LH / 2, LW, LH, 8);
    tag.lineStyle(6, C.ink, 1).lineBetween(-LW / 2 + 22, -18, LW / 2 - 40, -18);
    tag.lineStyle(6, C.ink, 1).lineBetween(-LW / 2 + 22, 8, LW / 2 - 70, 8);
    tag.fillStyle(C.bad, 1).fillRect(-LW / 2 + 22, 26, 44, 14);           // 一头有色块，倒了看得出来
    return this.scene.add.container(0, 0, [tag]);
  }

  onDown(p) {
    if (this.finished || !this.cur) return;
    const t = this.cur.tag;
    if (Math.abs(p.x - t.x) > LW * 0.8 || Math.abs(p.y - t.y) > LH * 1.2) return;
    this.drag = { from: { x: p.x, y: p.y }, moved: 0 };
  }

  onMove(p) {
    if (!this.drag || !this.cur) return;
    const t = this.cur.tag;
    this.drag.moved += Math.hypot(p.x - t.x, p.y - t.y) > 0 ? 1 : 0;
    this.drag.moved = Math.max(this.drag.moved, Math.hypot(p.x - this.drag.from.x, p.y - this.drag.from.y));
    t.x = p.x;
    t.y = p.y;
    this.onGesture('drag', { x: p.x, y: p.y });
  }

  /** 松手时：几乎没动过就是点一下（转正），否则按落点判。 */
  onUp(p) {
    if (!this.drag || !this.cur) return;
    const moved = this.drag.moved;
    this.drag = null;
    this.onGesture('drop', {});
    const it = this.cur;
    if (moved < TAP_SLOP) {
      it.flipped = !it.flipped;
      it.tag.setAngle(it.flipped ? 180 : 0);
      this.sinceAction = 0;
      return;
    }
    const d = Math.hypot(it.tag.x - it.x, it.tag.y - it.y);
    this.settle(d <= TOL && !it.flipped);
  }

  settle(ok, auto = false) {
    const it = this.cur;
    this.cur = null;
    it.dead = true;
    this.report(ok, it.x, it.y, { auto });
    if (ok) { it.tag.x = it.x; it.tag.y = it.y; }
    const tag = it.tag;
    this.scene.tweens.add({
      targets: [it, tag], alpha: 0, duration: 220,
      onComplete: () => { this.release(tag); this.release(it); }
    });
  }

  onUpdate() {
    if (!this.cur && this.spawned < this.total && this.t >= this.nextAt) {
      this.spawn();
      this.nextAt = this.t + this.interval();
    } else if (this.cur && this.t >= this.nextAt) {
      this.settle(false, true);                // 没来得及贴
    }
    this.items = this.items.filter((i) => !i.dead);
    if (this.spawned >= this.total && !this.cur && this.items.length === 0) this.finish();
  }

  stop() {
    this.scene.input.off('pointerdown', this.onDown, this);
    this.scene.input.off('pointermove', this.onMove, this);
    this.scene.input.off('pointerup', this.onUp, this);
    super.stop();
  }
}
