import { CONFIG } from '../config.js';
import { C, FONT, HEX } from './palette.js';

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
  box.setSize(w, h).setInteractive({ useHandCursor: true });
  box.on('pointerdown', () => {
    box.setScale(0.96);
    scene.time.delayedCall(70, () => box.setScale(1));
    onTap();
  });
  box.label = t;
  return box;
}
