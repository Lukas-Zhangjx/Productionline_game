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

  // 气泡贴着谁就想画在谁头上，但人会走到屏幕边上去——
  // 不夹一下，右边的气泡会被切掉半句话（领导站工位右侧时每次都切）。
  // 夹的是气泡位置，不是说话的人：尖角还指着他，话能看全。
  const pad = 12;
  const cx = Math.min(L.w - w / 2 - pad, Math.max(w / 2 + pad, x));
  const cy = Math.max(h / 2 + CONFIG.layout.topBar + pad, y);

  const box = scene.add.container(cx, cy, [g, label]).setDepth(900).setAlpha(0);
  scene.tweens.add({ targets: box, alpha: 1, y: cy - 14, duration: 140 });
  scene.time.delayedCall(opts.ms ?? 1500, () => {
    scene.tweens.add({
      targets: box, alpha: 0, duration: 180,
      onComplete: () => box.destroy()
    });
  });
  return box;
}
