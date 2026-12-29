// 暂停。单独一个场景浮在上工那屏上面。
//
// 为什么不是在 Shift 里加个标志位：Phaser 的 scene.pause() 会把这个场景的
// 时间、计时器和补间一起停掉。自己加标志位只能挡住 update()，
// delayedCall 和 tween 照样跑——气泡会继续冒、工位会继续切，等于没暂停。
//
// 这屏自己管输入，所以底下那屏停着也能点「继续」。
import { Scene } from 'phaser';
import { CONFIG } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { makeButton } from '../ui/Button.js';

export class Paused extends Scene {
  constructor() { super('Paused'); }

  init(data) { this.from = data?.from || 'Shift'; }

  create() {
    const L = CONFIG.layout;
    this.add.graphics().fillStyle(C.sink, 0.78).fillRect(0, 0, L.w, L.h);

    this.add.text(L.w / 2, 420, '歇一会儿', { ...FONT.title, fontSize: '64px' }).setOrigin(0.5);
    this.add.text(L.w / 2, 510, '传送带也停了，这事儿厂里不知道。', {
      ...FONT.smallLt
    }).setOrigin(0.5).setAlpha(0.8);

    makeButton(this, L.w / 2, 700, '继续干', () => this.resume(), { w: 480, fill: C.gold });
    makeButton(this, L.w / 2, 850, '回标题', () => this.quit(), { w: 480 });

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
  }

  resume() {
    this.scene.resume(this.from);
    this.scene.stop();
  }

  /** 回标题要把底下那屏停掉，不然它还占着内存和背景音乐 */
  quit() {
    this.scene.stop(this.from);
    this.scene.stop();
    this.scene.start('Title');
  }
}
