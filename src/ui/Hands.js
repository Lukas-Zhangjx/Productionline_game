// 主角的一双手，搭在近景工作台上。
// 和组长一个画法：扁平色块、粗黑边、圆手套，不画手指关节。
//
// 为什么非要有：之前上工那屏只有传送带和远处的组长，不像在产线上干活，像在看监控。
import { CONFIG } from '../config.js';
import { C } from './palette.js';
import { has } from '../assets.js';

const L = CONFIG.layout;

function drawMitt(g, flip) {
  const s = flip ? -1 : 1;
  g.fillStyle(C.cloth, 1).fillRoundedRect(-40, 42, 80, 80, 16);          // 袖口
  g.lineStyle(7, C.ink, 1).strokeRoundedRect(-40, 42, 80, 80, 16);
  g.fillStyle(C.panelDim, 1).fillRect(-40, 42, 80, 16);                  // 袖口一圈浅边
  g.lineStyle(7, C.ink, 1).strokeRect(-40, 42, 80, 16);
  g.fillStyle(C.skin, 1).fillCircle(0, 10, 44);                          // 圆手套
  g.lineStyle(7, C.ink, 1).strokeCircle(0, 10, 44);
  g.fillStyle(C.skin, 1).fillRoundedRect(s * 26 - 13, -12, 26, 44, 13);  // 拇指
  g.lineStyle(7, C.ink, 1).strokeRoundedRect(s * 26 - 13, -12, 26, 44, 13);
}

/**
 * 两只手。有素材就用整张（第一人称视角的一对手），没有才用代码画的手套。
 * act() 让手朝工作区抬一下，做了动作才有反馈。
 */
export function buildHands(scene) {
  const base = L.h;

  if (has(scene, 'hands')) {
    // 手腕搭在台沿上，指尖刚好够到最下面那排传送带。
    // 再加一道落影，手才像是放在台子上而不是浮在画面前。
    const shade = scene.add.graphics();
    shade.fillStyle(C.shadow, 0.26).fillEllipse(L.w / 2, L.benchY + 26, 520, 70);
    const img = scene.add.image(0, 0, 'hands').setOrigin(0.5, 1).setDisplaySize(560, 400);
    const c = scene.add.container(L.w / 2, base, [img]);
    const box = scene.add.container(0, 0, [shade, c]).setDepth(520);
    box.act = function () {
      scene.tweens.killTweensOf(c);
      c.y = base;
      scene.tweens.add({ targets: c, y: base - 52, duration: 95, yoyo: true, ease: 'Quad.out' });
    };
    return box;
  }

  const mk = (x, flip) => {
    const g = scene.add.graphics();
    drawMitt(g, flip);
    return scene.add.container(x, L.benchY - 20, [g]);
  };
  const lc = mk(160, false);
  const rc = mk(620, true);
  const box = scene.add.container(0, 0, [lc, rc]).setDepth(520);

  box.act = function (x) {
    const h = x < L.w / 2 ? lc : rc;
    scene.tweens.killTweensOf(h);
    h.y = L.benchY - 20;
    scene.tweens.add({ targets: h, y: L.benchY - 78, duration: 95, yoyo: true, ease: 'Quad.out' });
  };
  return box;
}
