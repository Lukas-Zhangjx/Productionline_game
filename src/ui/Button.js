import { CONFIG } from '../config.js';
import { C, FONT, HEX } from './palette.js';

/**
 * 命中判定：容器的本地坐标以中心为原点，所以矩形要从 -w/2、-h/2 画起。
 *
 * 为什么不用默认的 setInteractive()：Phaser 给容器配的默认命中区是
 * Rectangle(0, 0, w, h)，左上角压在容器原点上。按钮是以原点为中心画的，
 * 于是能点的只有右下那一块，看着是按钮的左半边和上半边全是死的，
 * 右边一片空白反倒能点。竖屏手游里这个足够让人以为游戏卡住了。
 */
export const inBox = (a, x, y) =>
  x >= a.x && x <= a.x + a.width && y >= a.y && y <= a.y + a.height;

/** 圆角按钮。点击区域不小于 88 × 88。 */
export function makeButton(scene, x, y, label, onTap, opts = {}) {
  const w = opts.w || 420;
  const h = Math.max(opts.h || 110, CONFIG.layout.minTap);
  const fill = opts.fill ?? C.panel;
  const box = scene.add.container(x, y);

  // 画法：先在下面垫一块深色「底座」，再铺面色，最后描一圈粗白边。
  // 不描深色细线——细深线配米底是最常见的那套默认皮肤，
  // 粗白边 + 下沉的底座才有实体感，手指按下去也有东西可按。
  const r = 22;
  const g = scene.add.graphics();
  g.fillStyle(C.sink, 1).fillRoundedRect(-w / 2, -h / 2 + 9, w, h, r);
  g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, r);
  g.lineStyle(6, C.outline, 1).strokeRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, r - 3);

  const t = scene.add.text(0, 0, label, { ...FONT.mid, color: HEX(opts.textColor ?? C.textDk) })
    .setOrigin(0.5);

  box.add([g, t]);
  box.setSize(w, h).setInteractive({
    hitArea: { x: -w / 2, y: -h / 2, width: w, height: h },
    hitAreaCallback: inBox,
    useHandCursor: true
  });
  // 按下去是「压进底座」，不是整体缩小——缩小看着像后退，下沉才像按钮
  box.on('pointerdown', () => {
    t.y = 7; g.y = 7;
    scene.time.delayedCall(90, () => { t.y = 0; g.y = 0; });
    onTap();
  });
  box.label = t;
  return box;
}
