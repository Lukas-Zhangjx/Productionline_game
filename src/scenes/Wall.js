import { Scene } from 'phaser';
// 称号墙。22 个结局，没解锁的显示「？？？」。
import { CONFIG } from '../config.js';
import { backdrop } from '../ui/sprite.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { makeButton } from '../ui/Button.js';
import { ALL_ENDINGS, CERT } from '../data/endings.js';

const L = CONFIG.layout;

export class Wall extends Scene {
  constructor() { super('Wall'); }

  create() {
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    backdrop(this, 'workshop', 0.66);
    const save = this.registry.get('save') || {};
    const got = save.endings || [];

    this.add.text(L.w / 2, 100, '称号墙', { ...FONT.title, fontSize: '56px' }).setOrigin(0.5);
    this.add.text(L.w / 2, 164, `${got.length} / ${ALL_ENDINGS.length}`, { ...FONT.smallLt })
      .setOrigin(0.5).setAlpha(0.7);

    // 22 个分两列共 11 排，行高要让它们正好落在返回按钮上面
    const cols = 2, cw = 328, ch = 84, gap = 10, top = 212;
    ALL_ENDINGS.forEach((e, i) => {
      const x = 62 + (i % cols) * (cw + 28);
      const y = top + Math.floor(i / cols) * (ch + gap);
      const open = got.includes(e.id);
      const g = this.add.graphics();
      g.fillStyle(open ? C.panel : 0x32463e, 1).fillRoundedRect(x, y, cw, ch, 10);
      g.lineStyle(4, open ? C.ink : 0x3f554b, 1).strokeRoundedRect(x, y, cw, ch, 10);
      if (open) g.fillStyle(C.gold, 1).fillRect(x, y, 8, ch);
      this.add.text(x + cw / 2, y + ch / 2, open ? e.title : CERT.locked, {
        ...(open ? FONT.small : FONT.tiny), color: HEX(open ? C.textDk : C.dim)
      }).setOrigin(0.5);
    });

    makeButton(this, L.w / 2, 1318, '返回', () => this.scene.start('Title'), { w: 360, fill: C.gold });
  }
}
