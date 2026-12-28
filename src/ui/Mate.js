// 同事和西装领导。和组长、诚信哥同一套画法：大头、扁平色块、粗黑边、点点眼。
//
// 为什么同事重要：产线上只有你和组长的话，像个空厂。有人从背后走过去、
// 偶尔搭句话，才像在上班。
import { C } from './palette.js';
import { has } from '../assets.js';

const HEAD = 62;

/** 三种同事，只差颜色和几个细节，轮廓一致，一眼看得出是同一批工人 */
const MATES = [
  { shirt: 0x4f7fa8, hair: 0x2a2320, ponytail: true, note: 'clipboard' },
  { shirt: 0x5b7f6a, hair: 0x9a958c, hunch: true, note: 'cigarette' },
  { shirt: 0x6a6f9a, hair: 0x2a2320, fat: true, note: 'headphones' }
];

export function buildMate(scene, kind = 0) {
  const key = ['mate_a', 'mate_b', 'mate_c'][kind % 3];
  if (has(scene, key)) {
    const img = scene.add.image(0, 0, key).setOrigin(0.5, 1).setDisplaySize(176, 242);
    const sh = scene.add.graphics();
    sh.fillStyle(C.shadow, 0.22).fillEllipse(0, 0, 108, 20);
    return scene.add.container(0, 0, [sh, img]);
  }
  const m = MATES[kind % MATES.length];
  const g = scene.add.graphics();
  const line = (w = 6) => g.lineStyle(w, C.ink, 1);
  const bw = m.fat ? 104 : 86;

  g.fillStyle(C.shadow, 0.22).fillEllipse(0, 0, 110, 22);
  for (const dx of [-22, 22]) {                       // 腿
    g.fillStyle(0x3f4a52, 1).fillRoundedRect(dx - 15, -38, 30, 44, 14);
    line().strokeRoundedRect(dx - 15, -38, 30, 44, 14);
    g.fillStyle(C.ink, 1).fillRoundedRect(dx - 20, -2, 42, 13, 6);
  }
  g.fillStyle(m.shirt, 1).fillRoundedRect(-bw / 2, -116, bw, 84, 24);
  line(7).strokeRoundedRect(-bw / 2, -116, bw, 84, 24);
  g.fillStyle(C.panelDim, 1).fillRect(-bw / 2, -116, bw, 11);
  g.fillStyle(C.skin, 1).fillCircle(-bw / 2 - 10, -66, 17).fillCircle(bw / 2 + 10, -66, 17);
  line(5).strokeCircle(-bw / 2 - 10, -66, 17).strokeCircle(bw / 2 + 10, -66, 17);

  const hy = -116 - HEAD + 10 + (m.hunch ? 8 : 0);
  g.fillStyle(C.skin, 1).fillCircle(0, hy, HEAD);
  line(7).strokeCircle(0, hy, HEAD);
  g.fillStyle(m.hair, 1).slice(0, hy, HEAD + 1, Math.PI + 0.12, -0.12).fillPath();
  if (m.ponytail) {                                   // 马尾
    g.fillStyle(m.hair, 1).fillEllipse(HEAD - 4, hy + 18, 26, 46);
    line(5).strokeEllipse(HEAD - 4, hy + 18, 26, 46);
  }
  g.fillStyle(C.ink, 1).fillCircle(-22, hy + 4, 8).fillCircle(22, hy + 4, 8);
  line(5).lineBetween(-13, hy + 30, 13, hy + 30);
  if (m.note === 'cigarette') {                       // 耳朵上夹根烟
    g.fillStyle(0xf0ead8, 1).fillRect(HEAD - 18, hy - 6, 24, 7);
    line(3).strokeRect(HEAD - 18, hy - 6, 24, 7);
  }
  if (m.note === 'headphones') {                      // 脖子上挂耳机
    g.lineStyle(7, C.ink, 1).beginPath().arc(0, hy + 44, 40, 0.25, Math.PI - 0.25).strokePath();
    g.fillStyle(C.ink, 1).fillCircle(-38, hy + 44, 11).fillCircle(38, hy + 44, 11);
  }
  if (m.note === 'clipboard') {
    g.fillStyle(C.panelDim, 1).fillRoundedRect(bw / 2 + 2, -102, 40, 52, 6);
    line(5).strokeRoundedRect(bw / 2 + 2, -102, 40, 52, 6);
  }
  return scene.add.container(0, 0, [g]);
}

/**
 * 西装领导。轮廓要和组长相反：组长是圆的矮的，他是瘦的高的。
 * 一眼就知道来的不是同一个级别的人。
 */
export function buildExec(scene) {
  if (has(scene, 'exec')) {
    const img = scene.add.image(0, 0, 'exec').setOrigin(0.5, 1).setDisplaySize(208, 291);
    const sh = scene.add.graphics();
    sh.fillStyle(C.shadow, 0.26).fillEllipse(0, 0, 116, 22);
    return scene.add.container(0, 0, [sh, img]);
  }
  const g = scene.add.graphics();
  const line = (w = 7) => g.lineStyle(w, C.ink, 1);
  const H = 76;

  g.fillStyle(C.shadow, 0.26).fillEllipse(0, 0, 120, 24);
  for (const dx of [-18, 18]) {                        // 西裤，窄
    g.fillStyle(0x24324a, 1).fillRoundedRect(dx - 14, -58, 28, 64, 10);
    line(6).strokeRoundedRect(dx - 14, -58, 28, 64, 10);
    g.fillStyle(C.ink, 1).fillRoundedRect(dx - 19, -2, 40, 13, 5);
  }
  // 西装：肩窄、身长
  g.fillStyle(0x2b3b55, 1).fillRoundedRect(-52, -162, 104, 110, 16);
  line(8).strokeRoundedRect(-52, -162, 104, 110, 16);
  g.fillStyle(0xf0ead8, 1).fillTriangle(-16, -162, 16, -162, 0, -108);        // 衬衫领
  g.fillStyle(C.bad, 1).fillTriangle(-9, -150, 9, -150, 0, -96);              // 红领带
  line(4).strokeTriangle(-9, -150, 9, -150, 0, -96);
  g.fillStyle(0x24324a, 1).fillTriangle(-52, -162, -14, -162, -34, -104);     // 翻领
  g.fillStyle(0x24324a, 1).fillTriangle(52, -162, 14, -162, 34, -104);

  g.fillStyle(C.skin, 1).fillCircle(-62, -96, 16);                             // 手
  line(5).strokeCircle(-62, -96, 16);
  g.fillStyle(0x3a2a1c, 1).fillRoundedRect(44, -104, 54, 42, 6);               // 公文包
  line(6).strokeRoundedRect(44, -104, 54, 42, 6);
  g.lineStyle(5, C.ink, 1).beginPath().arc(71, -104, 16, Math.PI, 0).strokePath();
  g.fillStyle(C.skin, 1).fillCircle(71, -118, 16);
  line(5).strokeCircle(71, -118, 16);

  const hy = -162 - H + 10;
  g.fillStyle(C.skin, 1).fillCircle(0, hy, H);
  line(8).strokeCircle(0, hy, H);
  g.fillStyle(0x1b1a18, 1).slice(0, hy, H + 1, Math.PI + 0.08, -0.5).fillPath();   // 背头
  g.fillStyle(C.ink, 1).fillCircle(-24, hy + 2, 8).fillCircle(24, hy + 2, 8);
  line(5).lineBetween(-36, hy - 22, -12, hy - 18).lineBetween(12, hy - 18, 36, hy - 22);
  line(6).lineBetween(-18, hy + 34, 18, hy + 34);                               // 一条线的嘴
  return scene.add.container(0, 0, [g]);
}
