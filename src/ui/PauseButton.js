// 右上角的暂停按钮。上工和加班两屏都用它。
//
// 放在顶栏下面一点、画面右侧：那块一直是空的墙面，不会压住传送带，
// 也离手指常待的下半屏远，不容易误触。
import { CONFIG } from '../config.js';
import { C, FONT, HEX } from './palette.js';
import { inBox } from './Button.js';

export function addPauseButton(scene) {
  const L = CONFIG.layout;
  const r = 46;
  const x = L.w - r - 26, y = L.topBar + r + 18;

  const g = scene.add.graphics();
  g.fillStyle(C.sink, 0.85).fillCircle(0, 0, r);
  g.lineStyle(5, C.outline, 0.9).strokeCircle(0, 0, r);
  g.fillStyle(C.textLt, 1).fillRect(-14, -18, 9, 36).fillRect(6, -18, 9, 36);

  const box = scene.add.container(x, y, [g]).setDepth(850);
  box.setSize(r * 2, r * 2).setInteractive({
    hitArea: { x: -r, y: -r, width: r * 2, height: r * 2 },
    hitAreaCallback: inBox,
    useHandCursor: true
  });
  box.on('pointerdown', () => {
    scene.scene.pause();
    scene.scene.launch('Paused', { from: scene.scene.key });
  });
  return box;
}
