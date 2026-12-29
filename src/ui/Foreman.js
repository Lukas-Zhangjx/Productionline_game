// 组长。画法参考《沙威玛传奇》那类休闲手游：大头、扁平色块、粗黑边、点点眼。
//
// 为什么用这个比例：头占整个人一半多，小尺寸下也认得出是谁、是什么表情；
// 写实比例缩到背景里就是一坨。扁平色块 + 粗边也省掉了打光和渐变，
// 用代码画的图形就能做到不难看。
//
// 组长膘肥体壮，但只拿自己的胖说事，不画成丑角——画成憨实的胖子。
import { C } from './palette.js';
import { has } from '../assets.js';
import { personSprite, walkSprite } from './sprite.js';

const HEAD = 86;     // 头半径，整个人高约 250

export function buildForeman(scene) {
  const box = scene.add.container(0, 0);

  // 有素材就用素材。贴图比代码画的好看得多，但没有也要能玩。
  if (has(scene, 'foreman')) {
    const p = personSprite(scene, 'foreman', 235);        // 站着：正面
    const walk = walkSprite(scene, 'foreman_walk', 235);  // 走着：侧面逐帧
    box.add(walk ? [p, walk] : [p]);
    if (walk) walk.setVisible(false);
    box.phase = 0;
    box.step = function (dt, moving) {
      if (walk) {                              // 有逐帧图就切着用，别再假弹跳
        walk.setVisible(moving);
        p.setVisible(!moving);
        p.art.y = 0;
        return;
      }
      this.phase += moving ? dt * 7 : 0;       // 没有就整体弹一下，聊胜于无
      p.art.y = -Math.abs(Math.sin(this.phase)) * 7;
    };
    return box;
  }

  const shadow = scene.add.graphics();
  shadow.fillStyle(C.shadow, 0.28).fillEllipse(0, 0, 170, 32);

  const legs = scene.add.graphics();
  const g = scene.add.graphics();
  const line = (w = 7) => g.lineStyle(w, C.ink, 1);

  // 身子：矮胖的圆角方块，比头小一圈
  g.fillStyle(C.cloth, 1).fillRoundedRect(-78, -150, 156, 112, 34);
  line().strokeRoundedRect(-78, -150, 156, 112, 34);
  // 腰带：台词里他说「比我腰带还松」
  g.fillStyle(C.clothBelt, 1).fillRect(-78, -74, 156, 20);
  line(6).strokeRect(-78, -74, 156, 20);
  g.fillStyle(C.rail, 1).fillRect(-15, -78, 30, 28);
  line(5).strokeRect(-15, -78, 30, 28);

  // 小手，圆的
  g.fillStyle(C.skin, 1).fillCircle(-92, -92, 25).fillCircle(92, -92, 25);
  line(6).strokeCircle(-92, -92, 25).strokeCircle(92, -92, 25);

  // 记录板
  g.fillStyle(C.panelDim, 1).fillRoundedRect(72, -132, 56, 72, 8);
  line(6).strokeRoundedRect(72, -132, 56, 72, 8);
  g.lineStyle(4, C.ink, 0.5)
    .lineBetween(82, -116, 118, -116).lineBetween(82, -104, 110, -104).lineBetween(82, -92, 116, -92);

  // 大头
  const hy = -150 - HEAD + 16;
  g.fillStyle(C.skin, 1).fillCircle(0, hy, HEAD);
  line(8).strokeCircle(0, hy, HEAD);
  g.fillStyle(C.hair, 1).slice(0, hy, HEAD + 1, Math.PI + 0.12, -0.12).fillPath();   // 头发贴着顶
  g.fillStyle(C.ink, 1).fillCircle(-30, hy + 6, 10).fillCircle(30, hy + 6, 10);      // 点点眼
  line(6).lineBetween(-46, hy - 24, -18, hy - 16).lineBetween(18, hy - 16, 46, hy - 24);  // 眉毛压着
  line(6).beginPath().arc(0, hy + 30, 24, 0.35, Math.PI - 0.35).strokePath();        // 嘴
  g.fillStyle(0xe08b7a, 0.5).fillCircle(-56, hy + 24, 15).fillCircle(56, hy + 24, 15); // 腮红

  box.add([shadow, legs, g]);
  box.phase = 0;

  /** 走路：两条短腿前后摆，身子跟着弹一下 */
  box.step = function (dt, moving) {
    this.phase += moving ? dt * 7 : 0;
    const s = Math.sin(this.phase);
    legs.clear();
    const leg = (dx) => {
      legs.fillStyle(0x3f4a52, 1).fillRoundedRect(dx - 22, -46, 44, 54, 20);
      legs.lineStyle(7, C.ink, 1).strokeRoundedRect(dx - 22, -46, 44, 54, 20);
      legs.fillStyle(C.ink, 1).fillRoundedRect(dx - 28, -4, 58, 16, 8);
    };
    leg(-36 + s * 14);
    leg(36 - s * 14);
    g.y = Math.abs(s) * -5;
  };
  box.step(0, false);
  return box;
}
