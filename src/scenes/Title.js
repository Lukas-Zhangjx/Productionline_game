import { Scene } from 'phaser';
// 开始页。不是只有一个「开工」按钮——开始、继续、称号墙、设置都要有。
import { CONFIG } from '../config.js';
import { backdrop } from '../ui/sprite.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { makeButton } from '../ui/Button.js';
import { newRun } from '../run.js';
import { has } from '../assets.js';

export class Title extends Scene {
  constructor() { super('Title'); }

  create() {
    const L = CONFIG.layout;
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    backdrop(this, 'workshop', 0.56);
    const save = this.registry.get('save') || {};

    this.backdrop();

    this.add.text(L.w / 2, 262, CONFIG.GAME_NAME, { ...FONT.title }).setOrigin(0.5);
    this.add.text(L.w / 2, 346, '生产风扇的车间，热得没有风扇', {
      ...FONT.smallLt
    }).setOrigin(0.5).setAlpha(0.72);

    const items = [
      ['开始游戏', () => this.start(), C.gold],
      ['继续', () => this.resume(), C.panel, !save.run],
      ['称号墙', () => this.scene.start('Wall'), C.panel],
      ['设置', () => this.scene.start('Settings'), C.panel]
    ];
    items.forEach(([label, fn, fill, disabled, note], i) => {
      const y = 620 + i * 134;
      const b = makeButton(this, L.w / 2, y, label, fn, { w: 480, fill });
      if (disabled) {
        b.disableInteractive();
        b.label.setColor(HEX(C.dim));
        if (note) {
          this.add.text(L.w / 2 + 250, y, note, { ...FONT.tiny }).setOrigin(0, 0.5).setAlpha(0.6);
        }
      }
    });

    const runs = save.runs ?? 0;
    this.add.text(L.w / 2, 1240, runs > 0 ? `干过 ${runs} 回了` : '第一天上班', {
      ...FONT.tiny
    }).setOrigin(0.5);
    const got = (save.endings || []).length;
    this.add.text(L.w / 2, 1320, `称号 ${got} / 22`, { ...FONT.tiny }).setOrigin(0.5).setAlpha(0.5);
  }

  /** 背景：车间的一角，别让标题页是一块纯色 */
  backdrop() {
    const L = CONFIG.layout;
    const g = this.add.graphics();
    g.fillStyle(C.wall, 1).fillRect(0, 0, L.w, 470);
    g.lineStyle(3, C.wallLine, 1);
    for (let y = 60; y < 470; y += 60) g.lineBetween(0, y, L.w, y);
    g.fillStyle(C.rail, 1).fillRect(0, 462, L.w, 10);
    g.fillStyle(C.ink, 0.25).fillRect(0, 470, L.w, 6);
    // 一盏灯，照在标题上
    g.lineStyle(5, C.ink, 1).lineBetween(L.w / 2, 0, L.w / 2, 150);
    g.fillStyle(C.ink, 1).fillTriangle(L.w / 2 - 64, 182, L.w / 2 + 64, 182, L.w / 2, 148);
    g.fillStyle(C.lamp, 1).fillEllipse(L.w / 2, 182, 100, 20);
    g.fillStyle(C.lampGlow, 0.12).fillTriangle(L.w / 2 - 56, 184, L.w / 2 + 56, 184, L.w / 2, 470);

    // 组长从右边缘探出来盯着，别压到标题
    if (has(this, 'foreman')) {
      this.add.image(L.w - 58, 472, 'foreman').setOrigin(0.5, 1).setDisplaySize(168, 224);
    }
  }

  start() {
    this.registry.set('run', newRun());
    this.scene.start('Intro');
  }

  resume() {
    const save = this.registry.get('save');
    if (!save?.run) return;
    this.registry.set('run', save.run);
    this.registry.set('half', 0);
    this.scene.start('Shift');
  }

}
