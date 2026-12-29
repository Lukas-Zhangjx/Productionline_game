// 诚信哥。墨镜、大金链、花衬衫、金牙、腋下夹皮包——画面要多可疑有多可疑。
// 和组长同一套画法：大头、扁平色块、粗黑边、点点眼。
//
// 有贴图就用贴图，没有就用下面这套代码画的顶上——和别的角色一个规矩。
import { C } from './palette.js';
import { has } from '../assets.js';
import { personSprite } from './sprite.js';

const HEAD = 78;

export function buildAgent(scene, x, y, scale = 1) {
  if (has(scene, 'agent')) {
    return scene.add.container(x, y, [personSprite(scene, 'agent', 290)]).setScale(scale);
  }

  const g = scene.add.graphics();
  const line = (w = 7) => g.lineStyle(w, C.ink, 1);

  g.fillStyle(C.shadow, 0.25).fillEllipse(0, 0, 150, 28);

  // 腿
  for (const dx of [-32, 32]) {
    g.fillStyle(0x3b3a42, 1).fillRoundedRect(dx - 20, -44, 40, 50, 18);
    line().strokeRoundedRect(dx - 20, -44, 40, 50, 18);
    g.fillStyle(C.ink, 1).fillRoundedRect(dx - 26, -6, 54, 15, 7);
  }

  // 花衬衫：底色 + 几块乱花，别画细，扁平色块就够"花"
  g.fillStyle(0xe8604c, 1).fillRoundedRect(-72, -142, 144, 104, 30);
  line().strokeRoundedRect(-72, -142, 144, 104, 30);
  g.fillStyle(0xf4c04a, 1).fillCircle(-40, -116, 15).fillCircle(26, -98, 13).fillCircle(44, -130, 11);
  g.fillStyle(0x4fa88a, 1).fillCircle(-12, -132, 12).fillCircle(8, -84, 10).fillCircle(-54, -82, 9);

  // 手：一只摊着要钱，一只夹皮包
  g.fillStyle(C.skin, 1).fillCircle(-88, -86, 23);
  line(6).strokeCircle(-88, -86, 23);
  g.fillStyle(0x6b4a2e, 1).fillRoundedRect(62, -124, 48, 60, 8);   // 皮包
  line(6).strokeRoundedRect(62, -124, 48, 60, 8);
  g.fillStyle(C.rail, 1).fillRect(78, -100, 16, 12);
  g.fillStyle(C.skin, 1).fillCircle(88, -86, 23);
  line(6).strokeCircle(88, -86, 23);

  // 大金链，压在衬衫上
  g.lineStyle(9, C.rail, 1).beginPath().arc(0, -150, 42, 0.35, Math.PI - 0.35).strokePath();
  g.lineStyle(3, C.ink, 0.8).beginPath().arc(0, -150, 42, 0.35, Math.PI - 0.35).strokePath();

  // 大头
  const hy = -142 - HEAD + 14;
  g.fillStyle(C.skin, 1).fillCircle(0, hy, HEAD);
  line(8).strokeCircle(0, hy, HEAD);
  g.fillStyle(C.hair, 1).slice(0, hy, HEAD + 1, Math.PI + 0.1, -0.1).fillPath();
  // 墨镜：一整块深色，看不见眼睛才可疑
  g.fillStyle(C.ink, 1).fillRoundedRect(-58, hy - 16, 116, 34, 14);
  g.lineStyle(5, C.ink, 1).lineBetween(-58, hy - 6, -74, hy - 10).lineBetween(58, hy - 6, 74, hy - 10);
  g.fillStyle(0xffffff, 0.22).fillRoundedRect(-50, hy - 12, 34, 12, 6);
  // 咧嘴笑，一颗金牙
  g.fillStyle(0xffffff, 1).slice(0, hy + 26, 34, 0.15, Math.PI - 0.15).fillPath();
  line(6).beginPath().arc(0, hy + 26, 34, 0.15, Math.PI - 0.15).strokePath();
  g.fillStyle(C.rail, 1).fillRect(8, hy + 28, 13, 15);
  g.lineStyle(3, C.ink, 1).strokeRect(8, hy + 28, 13, 15);

  return scene.add.container(x, y, [g]).setScale(scale);
}
