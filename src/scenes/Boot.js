import { Scene } from 'phaser';
// 开机：读存档，顺便把 assets/ 里有的素材载进来。
// 载不到的不报错也不卡住——素材是外部生成的，缺哪张游戏都要能照常玩。
import { platform } from '../platform.js';
import { IMAGES, SOUNDS, DIR } from '../assets.js';

export class Boot extends Scene {
  constructor() { super('Boot'); }

  async create() {
    this.registry.set('save', platform.loadSave());

    const got = await Promise.all(
      IMAGES.map((im) => platform.loadImage(this, im.key, DIR + im.file))
    );
    SOUNDS.forEach((s) => platform.registerAudio(s.key, DIR + s.file));

    const n = got.filter(Boolean).length;
    this.registry.set('assetsLoaded', n);
    if (n < IMAGES.length) {
      console.info(`[素材] ${n}/${IMAGES.length} 张就位，缺的那些用代码画的图形顶上`);
    }
    this.scene.start('Title');
  }
}
