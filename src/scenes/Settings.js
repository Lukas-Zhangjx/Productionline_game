import { Scene } from 'phaser';
// 设置。存进长期存档，只存在玩家自己的设备上。
import { CONFIG } from '../config.js';
import { backdrop } from '../ui/sprite.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { makeButton } from '../ui/Button.js';
import { paper } from '../ui/Panel.js';
import { platform } from '../platform.js';
import { cjkWrap } from '../ui/text.js';

export class Settings extends Scene {
  constructor() { super('Settings'); }

  create() {
    const L = CONFIG.layout;
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    backdrop(this, 'workshop', 0.66);
    this.save = this.registry.get('save') || {};
    if (this.save.sound === undefined) this.save.sound = true;
    if (this.save.shake === undefined) this.save.shake = true;

    this.add.text(L.w / 2, 140, '设置', { ...FONT.title, fontSize: '56px' }).setOrigin(0.5);
    paper(this, 60, 240, L.w - 120, 520, { punch: false });

    this.rows = [
      { key: 'sound', name: '音效和音乐' },
      { key: 'shake', name: '做错时画面抖动' }
    ];
    this.rows.forEach((r, i) => {
      const y = 330 + i * 130;
      this.add.text(110, y - 20, r.name, { ...FONT.small });
      r.btn = makeButton(this, L.w - 200, y + 4, '', () => this.toggle(r), { w: 180, h: 88 });
      this.paint(r);
    });

    this.add.text(L.w / 2, 640, '存档只存在这台设备上，不收集任何信息。', {
      ...FONT.tiny, color: HEX(C.ink), align: 'center', wordWrap: { width: 560, callback: cjkWrap(560) }
    }).setOrigin(0.5).setAlpha(0.6);

    makeButton(this, L.w / 2, 880, '清除存档', () => this.askClear(), { w: 420, fill: C.panelDim });
    makeButton(this, L.w / 2, 1030, '返回', () => this.scene.start('Title'), { w: 420, fill: C.gold });

    this.add.text(L.w / 2, 1300, `${CONFIG.GAME_NAME} · 第 1 期试玩`, { ...FONT.tiny })
      .setOrigin(0.5).setAlpha(0.5);
  }

  paint(r) {
    const on = this.save[r.key];
    r.btn.label.setText(on ? '开' : '关');
    r.btn.label.setColor(HEX(on ? C.ink : C.dim));
  }

  toggle(r) {
    this.save[r.key] = !this.save[r.key];
    if (r.key === 'sound') platform.setMuted(!this.save.sound);
    this.paint(r);
    platform.saveSave(this.save);
    this.registry.set('save', this.save);
  }

  /** 清存档是不可逆的，问一次再动手 */
  askClear() {
    const L = CONFIG.layout;
    const veil = this.add.graphics().setDepth(950);
    veil.fillStyle(C.shadow, 0.55).fillRect(0, 0, L.w, L.h);
    const card = paper(this, 70, 520, L.w - 140, 360, { punch: false }).setDepth(951);
    const t1 = this.add.text(L.w / 2, 600, '清除存档？', { ...FONT.mid }).setOrigin(0.5).setDepth(952);
    const t2 = this.add.text(L.w / 2, 660, '玩过几局、解锁过的称号都会没掉，恢复不了。', {
      ...FONT.tiny, color: HEX(C.ink), align: 'center', wordWrap: { width: 520, callback: cjkWrap(520) }
    }).setOrigin(0.5).setDepth(952).setAlpha(0.7);

    const yes = makeButton(this, L.w / 2, 740, '清除', () => {
      const fresh = { v: 1, endings: [], runs: 0, sound: true, shake: true };
      platform.saveSave(fresh);
      this.registry.set('save', fresh);
      this.scene.start('Settings');
    }, { w: 400, fill: C.bad });
    const no = makeButton(this, L.w / 2, 836, '算了', () => {
      [veil, card, t1, t2, yes, no].forEach((o) => o.destroy());
    }, { w: 400 });
    yes.setDepth(952); no.setDepth(952);
    yes.label.setColor(HEX(C.panel));
  }
}
