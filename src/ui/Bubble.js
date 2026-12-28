import { CONFIG } from '../config.js';
import { C, FONT, HEX } from './palette.js';
import { cjkWrap } from './text.js';

/**
 * 组长的气泡。约 1.5 秒，不打断操作。
 * 气泡本身不管「两句隔 8 秒」那条规则，那是 rules/lines.js 的事。
 */
export function showBubble(scene, text, opts = {}) {
  const L = CONFIG.layout;
  const x = opts.x ?? L.w / 2;
  const y = opts.y ?? L.foremanY + 120;

  const label = scene.add.text(0, 0, text, {
    ...FONT.small,
    color: HEX(C.ink),
    align: 'center',
    wordWrap: { width: 520, callback: cjkWrap(520) }
  }).setOrigin(0.5);

  const w = label.width + 56;
  const h = label.height + 40;
  const g = scene.add.graphics();
  g.fillStyle(C.panel, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 16);
  g.lineStyle(4, C.ink, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
  g.fillStyle(C.panel, 1).fillTriangle(-16, h / 2 - 1, 16, h / 2 - 1, 0, h / 2 + 20);

  const box = scene.add.container(x, y, [g, label]).setDepth(900).setAlpha(0);
  scene.tweens.add({ targets: box, alpha: 1, y: y - 14, duration: 140 });
  scene.time.delayedCall(opts.ms ?? 1500, () => {
    scene.tweens.add({
      targets: box, alpha: 0, duration: 180,
      onComplete: () => box.destroy()
    });
  });
  return box;
}
