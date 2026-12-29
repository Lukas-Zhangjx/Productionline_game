import { Scene } from 'phaser';
// 开场漫画 3 格：中介忽悠、进厂、扣中介费。点一下翻页，可跳过。
//
// 格子是代码画的扁平场景，不用生成图：生成带场景的格子会漂回半写实插画，
// 和车间那套扁平矢量对不上。背景只用几块纯色几何形状，和全局画风一致。
import { CONFIG } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { INTRO_PANELS } from '../data/lines.js';
import { makeButton } from '../ui/Button.js';
import { buildAgent } from '../ui/Agent.js';
import { buildBoy } from '../ui/Boy.js';
import { panelArt } from '../ui/sprite.js';
import { cjkWrap } from '../ui/text.js';

const L = CONFIG.layout;
const FRAME = { x: 50, y: 210, w: L.w - 100, h: 620 };

export class Intro extends Scene {
  constructor() { super('Intro'); }

  create() {
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    this.i = 0;
    this.art = this.add.container(0, 0);

    this.agentLine = this.add.text(L.w / 2, 920, '', {
      ...FONT.mid, align: 'center', wordWrap: { width: 620, callback: cjkWrap(620) }
    }).setOrigin(0.5);
    this.inner = this.add.text(L.w / 2, 1090, '', {
      ...FONT.smallLt, align: 'center', wordWrap: { width: 600, callback: cjkWrap(600) }
    }).setOrigin(0.5).setAlpha(0.75);
    this.tip = this.add.text(L.w / 2, 1270, '', { ...FONT.tiny }).setOrigin(0.5);
    this.dots = this.add.graphics();

    makeButton(this, L.w - 118, 96, '跳过', () => this.go(), { w: 160, h: 88 });
    this.input.on('pointerdown', (p) => { if (p.y > 180) this.next(); });
    this.render();
  }

  /** 画框 + 一格场景。背景只有天、地、几个方块。 */
  /**
   * 画格子的底。有场景图就用场景图，返回 null 表示「别再画道具了」——
   * 代码画的大巴、门柱是没图时的替身，叠在实拍插画上只会打架。
   */
  panelFrame(sky, ground, key) {
    const art = panelArt(this, key, FRAME.x, FRAME.y, FRAME.w, FRAME.h);
    const g = this.add.graphics();
    if (!art) {
      g.fillStyle(sky, 1).fillRoundedRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h, 12);
      g.fillStyle(ground, 1).fillRect(FRAME.x, FRAME.y + FRAME.h - 150, FRAME.w, 150);
    }
    g.lineStyle(7, C.ink, 1).strokeRoundedRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h, 12);
    if (art) this.art.add(art);
    this.art.add(g);
    return art ? null : g;
  }

  scene1() {
    const g = this.panelFrame(0x7fc3dd, 0x9a8f7c, 'scene_bus');
    if (g) {
      g.fillStyle(0xf4d35e, 1).fillCircle(FRAME.x + 92, FRAME.y + 96, 44);        // 太阳
      g.fillStyle(0xd8d2c4, 1).fillRect(FRAME.x + 300, FRAME.y + 150, 330, 320);  // 站房
      g.lineStyle(6, C.ink, 1).strokeRect(FRAME.x + 300, FRAME.y + 150, 330, 320);
      g.fillStyle(0x4f7fa8, 1).fillRoundedRect(FRAME.x + 40, FRAME.y + 250, 240, 160, 14);
      g.lineStyle(6, C.ink, 1).strokeRoundedRect(FRAME.x + 40, FRAME.y + 250, 240, 160, 14);
      g.fillStyle(0xcfe4ef, 1).fillRect(FRAME.x + 60, FRAME.y + 272, 90, 56);
    }
    this.art.add(buildAgent(this, 300, FRAME.y + FRAME.h - 70, 0.78));
    this.art.add(buildBoy(this, 470, FRAME.y + FRAME.h - 70, { scale: 0.74, mood: 'fakeSmile' }));
  }

  scene2() {
    const g = this.panelFrame(0x8fc9d8, 0xa89b84, 'scene_gate');
    if (g) {
      g.fillStyle(0x8d9aa5, 1).fillRect(FRAME.x + 60, FRAME.y + 120, 60, 350);     // 门柱
      g.fillStyle(0x8d9aa5, 1).fillRect(FRAME.x + 560, FRAME.y + 120, 60, 350);
      g.fillStyle(C.wall, 1).fillRect(FRAME.x + 120, FRAME.y + 120, 440, 64);      // 门楣
      g.lineStyle(6, C.ink, 1).strokeRect(FRAME.x + 60, FRAME.y + 120, 560, 350);
      g.lineStyle(5, C.ink, 0.8);
      for (let x = FRAME.x + 150; x < FRAME.x + 560; x += 46) {                     // 栅栏
        g.lineBetween(x, FRAME.y + 190, x, FRAME.y + 466);
      }
    }
    this.art.add(buildAgent(this, 290, FRAME.y + FRAME.h - 70, 0.78));
    this.art.add(buildBoy(this, 470, FRAME.y + FRAME.h - 70, { scale: 0.74, mood: 'tired' }));
  }

  scene3() {
    const g = this.panelFrame(0xe0b25c, 0x8f7f68, 'scene_gate');
    if (g) {
      g.fillStyle(C.wall, 1).fillRect(FRAME.x, FRAME.y + 180, FRAME.w, 290);       // 厂墙
      g.lineStyle(5, C.wallLine, 1);
      for (let y = FRAME.y + 220; y < FRAME.y + 470; y += 54) {
        g.lineBetween(FRAME.x, y, FRAME.x + FRAME.w, y);
      }
    }
    this.art.add(buildAgent(this, 280, FRAME.y + FRAME.h - 70, 0.82));
    this.art.add(buildBoy(this, 490, FRAME.y + FRAME.h - 70, { scale: 0.74, bag: false, mood: 'soul' }));
    // 五十块，飞过去
    const money = this.add.graphics();
    money.fillStyle(0xbfe3b0, 1).fillRoundedRect(360, FRAME.y + 300, 72, 42, 6);
    money.lineStyle(5, C.ink, 1).strokeRoundedRect(360, FRAME.y + 300, 72, 42, 6);
    money.fillStyle(C.ink, 0.5).fillCircle(396, FRAME.y + 321, 11);
    this.art.add(money);
    this.tweens.add({ targets: money, x: -70, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  render() {
    const p = INTRO_PANELS[this.i];
    this.art.removeAll(true);
    [this.scene1, this.scene2, this.scene3][this.i].call(this);
    this.agentLine.setText(`“${p.agent}”`);
    this.inner.setText(p.inner);
    this.tip.setText(this.i === INTRO_PANELS.length - 1 ? '点一下进厂' : '点一下继续');

    this.dots.clear();
    INTRO_PANELS.forEach((_, k) => {
      this.dots.fillStyle(k === this.i ? C.gold : C.dim, k === this.i ? 1 : 0.4);
      this.dots.fillCircle(L.w / 2 + (k - 1) * 34, 1200, 9);
    });
  }

  next() {
    this.i += 1;
    if (this.i >= INTRO_PANELS.length) this.go();
    else this.render();
  }

  go() {
    this.registry.set('half', 0);
    this.registry.set('guideHalf', 0);
    // 第一天先给指引，不然玩家不知道进去干嘛。
    // 第一天上半天是试工（三条线各走一关），所以这张要走 tour 命名空间，
    // 否则等他真调到打螺丝那条线时就不给指引了。
    this.registry.set('guideKey', CONFIG.stationOrder[0]);
    this.registry.set('guideTour', CONFIG.tourFirstHalf);
    this.scene.start('Guide');
  }
}
