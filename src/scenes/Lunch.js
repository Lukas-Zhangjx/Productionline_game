// 食堂。午休一顿、晚上一顿，界面共用，registry 里的 meal 决定是哪一顿。
// 午饭的附带效果作用于下半天，晚饭的作用于第二天。
import { Scene } from 'phaser';
import { CONFIG } from '../config.js';
import { backdrop } from '../ui/sprite.js';
import { toYuan } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { makeButton } from '../ui/Button.js';
import { drawFace } from '../ui/Face.js';
import { FOOD_LINES, NEWS } from '../data/lines.js';
import { worldBand } from '../rules/spirit.js';
import * as sp from '../rules/spirit.js';
import { cjkWrap } from '../ui/text.js';

const MENU = [
  { key: 'none', name: '不吃' },
  { key: 'bun', name: '馒头' },
  { key: 'rice', name: '盖饭' },
  { key: 'drink', name: '功能饮料' }
];

export class Lunch extends Scene {
  constructor() { super('Lunch'); }

  create() {
    const L = CONFIG.layout;
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    backdrop(this, 'canteen', 0.3);
    this.run = this.registry.get('run');
    this.meal = this.registry.get('meal') || 'lunch';

    this.add.text(L.w / 2, 70, this.meal === 'lunch' ? '午休' : '晚上', { ...FONT.midLt }).setOrigin(0.5);

    this.face = drawFace(this, L.w / 2, 300, this.run.spirit, this.registry.get('faceExtra'), 420);
    this.note = this.add.text(L.w / 2, 560, '', {
      ...FONT.smallLt, align: 'center', wordWrap: { width: 620, callback: cjkWrap(620) }
    }).setOrigin(0.5);

    this.buttons = MENU.map((m, i) => {
      const f = CONFIG.food[m.key];
      const can = this.afford(f.price);
      const label = m.key === 'none'
        ? `${m.name}　精神 +${f.spirit}`
        : `${m.name} ${toYuan(f.price)} 元　精神 +${f.spirit}`;
      const b = makeButton(this, L.w / 2, 740 + i * 130, label, () => this.choose(m.key), {
        w: 600, fill: can ? C.panel : 0xe3ded4
      });
      // 菜摆在按钮左边。光写「盖饭 8 元」是菜单，摆上那碗饭才是食堂。
      if (this.textures.exists('food_' + m.key)) {
        const icon = this.add.image(-228, 0, 'food_' + m.key);
        icon.setScale(116 / Math.max(icon.width, icon.height));
        if (!can) icon.setAlpha(0.4);
        b.add(icon);
        b.label.setX(40);
      }
      if (!can) { b.disableInteractive(); b.label.setColor(HEX(C.dim)); }
      return b;
    });

    // 这句压在暗处会看不见，给它一条底衬
    const hintY = 740 + MENU.length * 130 - 46;
    this.add.graphics().fillStyle(C.ink, 0.55).fillRoundedRect(L.w / 2 - 290, hintY - 22, 580, 44, 10);
    this.add.text(L.w / 2, hintY, '钱是负的也能赊着吃，欠到 80 块为止', { ...FONT.tiny, color: HEX(C.textLt) })
      .setOrigin(0.5);
  }

  /** 能不能吃看的是欠款上限，不是手里有没有钱。 */
  afford(price) {
    return this.run.me - price >= CONFIG.debtFloor;
  }

  choose(key) {
    const f = CONFIG.food[key];
    this.run.spirit = sp.afterFood(this.run.spirit, key);
    const perks = sp.foodPerks(key);
    const spent = (this.registry.get('foodSpent') || 0) + f.price;
    this.registry.set('foodSpent', spent);

    if (this.meal === 'lunch') {
      const led = this.registry.get('led');
      led.freeBadLeft += perks.freeBad;
      this.registry.set('led', led);
      this.run.easySec = perks.easySec;
    } else {
      this.run.pendingFreeBad = perks.freeBad;
      this.run.food = key;
    }
    this.registry.set(this.meal, key);     // 'lunch' / 'dinner' 分开记：加班会覆盖晚饭，不能连午饭一起冲掉
    this.registry.set('run', this.run);

    this.buttons.forEach((b) => b.destroy());
    this.face.destroy();
    this.face = drawFace(this, CONFIG.layout.w / 2, 300, this.run.spirit,
      key === 'rice' ? 'rice' : key === 'bun' ? 'bun' : undefined, 420);
    this.note.setText(FOOD_LINES[key]);
    if (this.meal === 'dinner') this.tv();
    makeButton(this, CONFIG.layout.w / 2, this.meal === 'dinner' ? 1230 : 1000,
      this.meal === 'lunch' ? '回车间' : '睡觉', () => this.go());
  }

  /** 食堂的电视，每天播一条「今日世界精神状态」。只负责搞笑，不影响钱和速度。 */
  tv() {
    const L = CONFIG.layout;
    const w = L.w - 120, h = 300, y = 760;
    const g = this.add.graphics();
    g.fillStyle(C.ink, 1).fillRoundedRect(60, y, w, h, 14);
    g.fillStyle(0x24332d, 1).fillRoundedRect(76, y + 16, w - 32, h - 56, 8);
    g.fillStyle(C.ink, 1).fillRect(L.w / 2 - 50, y + h, 100, 18);          // 底座
    g.fillStyle(C.bad, 1).fillCircle(L.w - 92, y + h - 22, 8);

    const band = worldBand(this.run.world);
    const list = NEWS[band];
    const pick = list[Math.floor(Math.random() * list.length)];
    this.add.text(L.w / 2, y + 70, `今日世界精神状态，${this.run.world}。`, {
      ...FONT.smallLt, color: HEX(C.gold)
    }).setOrigin(0.5);
    this.add.text(L.w / 2, y + 170, pick, {
      ...FONT.smallLt, align: 'center', lineSpacing: 10, wordWrap: { width: w - 90 }
    }).setOrigin(0.5);
  }

  go() {
    if (this.meal === 'lunch') {
      this.registry.set('half', 1);
      this.scene.start('Shift');
    } else {
      this.scene.start('DayEnd');
    }
  }
}
