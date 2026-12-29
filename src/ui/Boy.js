// 主角。浅蓝工服、拎着帆布包，和全厂一个工服颜色。
//
// 有立绘就用立绘，但立绘是一个固定表情，mood 只对下面代码画的那版生效。
// 为什么可以这么换：表情真正起作用的地方是食堂那张占半屏的大脸（ui/Face.js），
// 那套五档表情一点没动；开场漫画里主角的表情只是顺带，而三个人物风格对不上
// 要刺眼得多——代码画的是大头娃娃，生成的诚信哥是正常头身比，摆在一格里像两个游戏。
import { C } from './palette.js';
import { has } from '../assets.js';
import { personSprite } from './sprite.js';

const HEAD = 72;

/** mood 对应 ui/Face.js 的分档，有脸的素材就贴上去 */
export function buildBoy(scene, x, y, { scale = 1, bag = true, mood = 'fakeSmile' } = {}) {
  if (has(scene, 'boy')) {
    return scene.add.container(x, y, [personSprite(scene, 'boy', 278, 110)]).setScale(scale);
  }

  const g = scene.add.graphics();
  const line = (w = 7) => g.lineStyle(w, C.ink, 1);

  g.fillStyle(C.shadow, 0.25).fillEllipse(0, 0, 120, 24);

  for (const dx of [-26, 26]) {                      // 细腿
    g.fillStyle(0x3f4a52, 1).fillRoundedRect(dx - 16, -40, 32, 46, 15);
    line(6).strokeRoundedRect(dx - 16, -40, 32, 46, 15);
    g.fillStyle(C.ink, 1).fillRoundedRect(dx - 22, -4, 46, 14, 7);
  }

  g.fillStyle(C.cloth, 1).fillRoundedRect(-54, -128, 108, 92, 26);   // 瘦身子
  line().strokeRoundedRect(-54, -128, 108, 92, 26);
  g.fillStyle(C.panelDim, 1).fillRect(-54, -128, 108, 12);           // 领子

  g.fillStyle(C.skin, 1).fillCircle(-68, -74, 20);                   // 手
  line(6).strokeCircle(-68, -74, 20);
  g.fillStyle(C.skin, 1).fillCircle(68, -74, 20);
  line(6).strokeCircle(68, -74, 20);

  if (bag) {                                                          // 帆布包
    g.fillStyle(0x8a8f7a, 1).fillRoundedRect(58, -66, 78, 52, 10);
    line(6).strokeRoundedRect(58, -66, 78, 52, 10);
    g.lineStyle(6, C.ink, 1).beginPath().arc(97, -66, 26, Math.PI, 0).strokePath();
  }

  const box = scene.add.container(x, y, [g]);
  const hy = -128 - HEAD + 12;
  if (has(scene, 'face_' + mood)) {
    box.add(scene.add.image(0, hy, 'face_' + mood).setDisplaySize(HEAD * 2.5, HEAD * 2.5));
  } else {
    g.fillStyle(C.skin, 1).fillCircle(0, hy, HEAD);
    line(8).strokeCircle(0, hy, HEAD);
    g.fillStyle(C.hair, 1).slice(0, hy, HEAD + 1, Math.PI + 0.1, -0.1).fillPath();
    g.fillStyle(C.ink, 1).fillCircle(-26, hy + 6, 9).fillCircle(26, hy + 6, 9);
    line(5).lineBetween(-16, hy + 36, 16, hy + 36);
  }
  return box.setScale(scale);
}
