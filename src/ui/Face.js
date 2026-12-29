// 主角的大脸。表情只看精神分档，临时表情（奖金、罚款、盖饭、馒头）单独传。
import { C } from './palette.js';
import { faceFor } from '../rules/spirit.js';
import { has } from '../assets.js';

// 生成的五张脸五官位置是一条硬要求（见 docs/ASSETS.md），所以叠加件可以写死坐标。
// 下面这几个数是按 340×340 的显示尺寸量出来的，原点在脸中心。
// 换脸的素材要是挪了五官，这里跟着改。
const FEAT = { eyeX: 49, eyeY: 12, mouthX: 45, mouthY: 70, cheekX: 83, cheekY: 57 };

/** 四角星，画在眼睛上当星星眼 */
function star(g, cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.36 : r;
    pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
  }
  g.fillStyle(0xf7d14a, 1).fillPoints(pts, true);
  g.lineStyle(3, C.ink, 0.9).strokePoints(pts, true);
}

/** 邻桌的鸡腿 */
function drumstick(g, cx, cy) {
  g.fillStyle(0xb9742f, 1).fillCircle(cx, cy, 26);
  g.lineStyle(5, C.ink, 1).strokeCircle(cx, cy, 26);
  g.fillStyle(0xf0ead8, 1).fillRoundedRect(cx + 14, cy + 12, 42, 16, 8);
  g.lineStyle(5, C.ink, 1).strokeRoundedRect(cx + 14, cy + 12, 42, 16, 8);
}

/**
 * 临时表情。贴图换不了脸，就在脸上叠一件小东西。
 *
 * 为什么要专门做：这四个表情文档里写了、场景里也一直在传 faceExtra，
 * 但贴图分支原来直接 return，extra 整个被忽略——五张脸一到位，
 * 四个临时表情就一个都不出现了，而且不报错，谁也看不出来。
 */
function addExtra(scene, box, extra, k = 1) {
  const g = scene.add.graphics();
  if (extra === 'bonus') {
    for (const sx of [-FEAT.eyeX, FEAT.eyeX]) star(g, sx, FEAT.eyeY, 17);
  } else if (extra === 'fined') {
    // 两道短线，漫画里的「抽了一下」。一整条长线会看成嘴里叼着东西。
    g.lineStyle(5, C.bad, 1)
      .lineBetween(FEAT.mouthX + 6, FEAT.mouthY - 4, FEAT.mouthX + 22, FEAT.mouthY - 16)
      .lineBetween(FEAT.mouthX + 14, FEAT.mouthY + 8, FEAT.mouthX + 32, FEAT.mouthY - 2);
  } else if (extra === 'rice') {
    // 泪珠挂在眼角下方往下淌。画成尖头的水滴，光放两个圆点会看成腮红。
    for (const cx of [-(FEAT.eyeX + 16), FEAT.eyeX + 16]) {
      const ty = FEAT.eyeY + 30;
      g.fillStyle(0x6fa8d8, 1).fillTriangle(cx - 8, ty, cx + 8, ty, cx, ty - 20).fillCircle(cx, ty, 9);
      g.lineStyle(3, C.ink, 0.5).strokeCircle(cx, ty, 9);
    }
    scene.tweens.add({ targets: g, y: 34, alpha: 0.25, duration: 1500, repeat: -1 });
  } else if (extra === 'bun') {
    drumstick(g, 196, 86);
    g.lineStyle(4, C.textLt, 0.5).lineBetween(FEAT.eyeX + 26, FEAT.eyeY + 6, 160, 74);
  } else {
    g.destroy();
    return;
  }
  g.setScale(k);
  box.add(g);
}

/** mood: bright / fakeSmile / tired / soul / asleep；extra: bonus / fined / rice / bun */
export function drawFace(scene, x, y, spirit, extra, size = 340) {
  const mood = faceFor(spirit);
  if (has(scene, 'face_' + mood)) {
    const img = scene.add.image(0, 0, 'face_' + mood).setDisplaySize(size, size);
    const box = scene.add.container(x, y, [img]);
    addExtra(scene, box, extra, size / 340);   // FEAT 是按 340 量的，跟着缩放
    return box;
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
