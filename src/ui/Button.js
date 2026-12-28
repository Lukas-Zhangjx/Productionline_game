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

  const g = scene.add.graphics();
  g.fillStyle(C.shadow, 0.18).fillRoundedRect(-w / 2 + 5, -h / 2 + 7, w, h, 18);
  g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 18);
  g.lineStyle(5, C.ink, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 18);

  const t = scene.add.text(0, 0, label, { ...FONT.mid, color: HEX(opts.textColor ?? C.ink) })
    .setOrigin(0.5);

  box.add([g, t]);
  box.setSize(w, h).setInteractive({
    hitArea: { x: -w / 2, y: -h / 2, width: w, height: h },
    hitAreaCallback: inBox,
    useHandCursor: true
  });
  box.on('pointerdown', () => {
    box.setScale(0.96);
    scene.time.delayedCall(70, () => box.setScale(1));
    onTap();
  });
  box.label = t;
  return box;
}
