// 主角的大脸。表情只看精神分档，临时表情（奖金、罚款、盖饭、馒头）单独传。
import { C } from './palette.js';
import { faceFor } from '../rules/spirit.js';
import { has } from '../assets.js';

/** mood: bright / fakeSmile / tired / soul / asleep；extra: bonus / fined / rice / bun */
export function drawFace(scene, x, y, spirit, extra) {
  const mood = faceFor(spirit);
  if (has(scene, 'face_' + mood)) {
    const img = scene.add.image(0, 0, 'face_' + mood).setDisplaySize(340, 340);
    return scene.add.container(x, y, [img]);
  }
  const g = scene.add.graphics();
  const R = 170;

  g.fillStyle(0xf7dfc2, 1).fillCircle(0, 0, R);
  g.lineStyle(7, C.ink, 1).strokeCircle(0, 0, R);
  g.fillStyle(0x3a3128, 1).slice(0, -28, R + 2, Math.PI, Math.PI * 2).fillPath();   // 头发

  const eye = (ex) => {
    if (mood === 'asleep') { g.lineStyle(7, C.ink, 1).lineBetween(ex - 30, 10, ex + 30, 10); return; }
    if (mood === 'soul') { g.lineStyle(6, C.ink, 1).lineBetween(ex - 26, 2, ex + 26, 18); return; }
    if (mood === 'tired') {
      g.fillStyle(0xcdb6a0, 1).fillEllipse(ex, 34, 62, 26);                          // 黑眼圈
      g.fillStyle(C.ink, 1).fillCircle(ex, 8, 13);
      return;
    }
    g.fillStyle(0xffffff, 1).fillEllipse(ex, 6, 58, 44);
    g.lineStyle(5, C.ink, 1).strokeEllipse(ex, 6, 58, 44);
    g.fillStyle(C.ink, 1).fillCircle(ex, 6, mood === 'bright' ? 17 : 13);
    if (extra === 'bonus') { g.fillStyle(C.warn, 1).fillCircle(ex + 14, -6, 7); }    // 星星眼
  };
  eye(-72); eye(72);

  if (mood === 'bright') {
    g.lineStyle(8, C.ink, 1).beginPath().arc(0, 60, 56, 0.25, Math.PI - 0.25).strokePath();
  } else if (mood === 'fakeSmile') {
    g.lineStyle(8, C.ink, 1).lineBetween(-46, 78, 46, 78);
  } else if (mood === 'tired') {
    g.lineStyle(8, C.ink, 1).beginPath().arc(0, 104, 44, Math.PI + 0.3, -0.3).strokePath();
  } else if (mood === 'soul') {
    g.fillStyle(0xffffff, 0.8).fillEllipse(0, 86, 44, 58);                           // 嘴张着，魂飘出来
    g.lineStyle(5, C.ink, 1).strokeEllipse(0, 86, 44, 58);
  } else {
    g.lineStyle(7, C.ink, 1).strokeCircle(0, 92, 26);
  }

  if (extra === 'fined') g.lineStyle(7, C.bad, 1).lineBetween(58, 110, 96, 96);      // 嘴角抽动
  if (extra === 'rice') {                                                            // 感动落泪
    g.fillStyle(0x6fa8d8, 1).fillCircle(-96, 56, 11).fillCircle(96, 62, 11);
  }

  const box = scene.add.container(x, y, [g]);
  if (mood === 'soul') {
    const soul = scene.add.graphics();
    soul.fillStyle(0xffffff, 0.75).fillCircle(0, 0, 34);
    soul.lineStyle(4, C.ink, 0.5).strokeCircle(0, 0, 34);
    const s = scene.add.container(60, -R - 60, [soul]);
    box.add(s);
    scene.tweens.add({ targets: s, y: s.y - 40, alpha: 0.4, duration: 1600, yoyo: true, repeat: -1 });
  }
  return box;
}
