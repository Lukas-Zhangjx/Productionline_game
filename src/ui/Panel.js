// 纸面板。深色底上放深色字看不见，所以凡是大段信息都落在一张"纸"上。
// 工资条、离职证明本来就是纸，这样既解决对比度又更贴题。
import { C } from './palette.js';

export function paper(scene, x, y, w, h, opts = {}) {
  const g = scene.add.graphics();
  g.fillStyle(C.shadow, 0.3).fillRoundedRect(x + 6, y + 9, w, h, 10);
  g.fillStyle(opts.fill ?? C.panel, 1).fillRoundedRect(x, y, w, h, 10);
  g.lineStyle(5, C.ink, 1).strokeRoundedRect(x, y, w, h, 10);
  if (opts.punch !== false) {                       // 纸边上的齿孔，一眼看出是打印出来的单子
    g.fillStyle(C.bg, 1);
    for (let yy = y + 26; yy < y + h - 20; yy += 34) {
      g.fillCircle(x + 16, yy, 7);
      g.fillCircle(x + w - 16, yy, 7);
    }
  }
  return g;
}
