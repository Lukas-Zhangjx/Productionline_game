// 主角的一双手。
//
// 两版之前是一张静态贴图上下平移，一眼假。
// 上一版拆成了可动的手指，但每根手指和手掌各自描边，看到的是一堆内部轮廓线，
// 像一把积木摆成手的样子——丑的根源在这儿，不在能不能动。
//
// 这一版：整只手是一条封闭路径，只描外轮廓，内部细节用细线低透明度画。
// 三个姿势（张开 / 伸食指 / 握拳）各自是一组手指参数，姿势之间插值过渡，
// 所以既是一条干净的轮廓，又能动。
//
// 工位和手只通过 onGesture 一个口子说话：工位喊「现在是 grip」，手照着演。
import { CONFIG } from '../config.js';
import { C } from './palette.js';
import { SKIN, POSES, THUMB, blend, drawHand } from './HandsDraw.js';
import { has } from '../assets.js';

const L = CONFIG.layout;
/** 有三张定格图就用图，没有就用上面那套代码画的轮廓 */
function makeHand(scene, flip) {
  if (has(scene, 'hand_open')) {
    const img = scene.add.image(0, 0, 'hand_open').setOrigin(0.5, 1).setDisplaySize(176, 229);
    const box = scene.add.container(0, 0, [img]);
    box.flip = flip;
    box.sign = flip ? -1 : 1;
    box.setScale(flip ? -1 : 1, 1);
    box.to = 'open';
    box.poseT = 1;
    box.redraw = () => {};
    // 定格直接切，不插值——二维动画本来就是这么做的，切比渐变更利落
    box.setPose = (name) => {
      const key = 'hand_' + name;
      if (box.to === name || !has(scene, key)) return;
      box.to = name;
      img.setTexture(key);
      img.setDisplaySize(176, 229);
    };
    return box;
  }

  const g = scene.add.graphics();
  const box = scene.add.container(0, 0, [g]);
  box.g = g;
  box.flip = flip;
  box.sign = flip ? -1 : 1;
  box.setScale(flip ? -1 : 1, 1);
  box.pose = 'open';
  box.poseT = 1;
  box.from = 'open';
  box.to = 'open';
  box.redraw = () => {
    const f = box.poseT >= 1 ? POSES[box.to] : blend(box.from, box.to, box.poseT);
    const ta = lerp(THUMB[box.from].a, THUMB[box.to].a, box.poseT);
    const tl = lerp(THUMB[box.from].len, THUMB[box.to].len, box.poseT);
    drawHand(g, f, { a: ta, len: tl });
  };
  box.redraw();
  return box;
}

export function buildHands(scene) {
  const restY = L.h - 30;
  const restX = [L.w / 2 - 152, L.w / 2 + 152];

  const shade = scene.add.graphics();
  shade.fillStyle(C.shadow, 0.26).fillEllipse(L.w / 2, L.benchY + 30, 480, 64);

  const arms = scene.add.graphics();
  const hands = [makeHand(scene, false), makeHand(scene, true)];
  hands.forEach((h, i) => { h.x = restX[i]; h.y = restY; });

  const box = scene.add.container(0, 0, [shade, arms, ...hands]).setDepth(520);
  // 肩点只往外挪一点：挪多了前臂斜得厉害，腕子那个接缝就藏不住
  const anchor = [{ x: restX[0] - 16, y: L.h + 90 }, { x: restX[1] + 16, y: L.h + 90 }];

  /**
   * 前臂每帧从画面外的肩点画到腕子里，手走到哪都连着。
   *
   * 三个数都是从 hand_open.png 量出来的，不是估的：
   * 袖口在图里宽 191/400，按 176 的显示宽算就是 84；
   * 袖口中心在图里是 226 不是 200，**偏右 26**，换算过来 11 像素——
   * 画在手的正中间，腕子那儿就是个台阶；
   * 袖口底边在 507/520，所以接缝要收到 h.y 上面去。
   *
   * 画成平行四边形而不是画一条线：线的端帽是垂直于线向的，
   * 斜着画时顶边就是斜的，和袖口的水平底边对不上。
   * 顶边也不描边——那条边压在袖口底下，描了就露出来。
   */
  const ARM_W = 84, CUFF_DX = 11, JOINT = 10;
  const drawArms = () => {
    arms.clear();
    hands.forEach((h, i) => {
      const a = anchor[i];
      const cx = h.x + CUFF_DX * (h.sign ?? 1);
      const top = h.y - JOINT;
      const hw = ARM_W / 2;
      arms.fillStyle(C.cloth, 1).fillPoints([
        { x: cx - hw, y: top }, { x: cx + hw, y: top },
        { x: a.x + hw, y: a.y }, { x: a.x - hw, y: a.y }
      ], true);
      // 描边往里收半个线宽，这样「填色 + 描边」的外沿正好落在袖口边上，
      // 不收的话两边各鼓出 3.5 像素，腕子看着就是个台阶
      const e = hw - 3.5;
      arms.lineStyle(7, C.ink, 1)
        .lineBetween(cx - e, top, a.x - e, a.y)
        .lineBetween(cx + e, top, a.x + e, a.y);
    });
  };

  /** 换姿势。贴图版直接切，代码版插值过去。 */
  const setPose = (h, to, ms = 120) => {
    if (h.setPose) return h.setPose(to);
    if (h.to === to && h.poseT >= 1) return;
    h.from = h.to;
    h.to = to;
    h.poseT = 0;
    scene.tweens.killTweensOf(h, { poseT: true });
    scene.tweens.add({ targets: h, poseT: 1, duration: ms, onUpdate: h.redraw, onComplete: h.redraw });
  };

  const pick = (x) => (x < L.w / 2 ? hands[0] : hands[1]);
  const moveTo = (h, x, y, ms = 110, ang = 0) => {
    h.busy = true;
    scene.tweens.killTweensOf(h, { x: true, y: true, angle: true });
    scene.tweens.add({ targets: h, x, y, angle: ang, duration: ms, ease: 'Quad.out' });
  };
  const rest = (h) => {
    const i = hands.indexOf(h);
    setPose(h, 'open', 150);
    h.busy = true;
    scene.tweens.killTweensOf(h, { x: true, y: true, angle: true });
    scene.tweens.add({
      targets: h, x: restX[i], y: restY, angle: 0, duration: 200, ease: 'Quad.out',
      onComplete: () => { h.busy = false; }
    });
  };

  box.hands = hands;

  /** 拣次品：伸食指去点 */
  box.poke = (x, y) => {
    const h = pick(x);
    setPose(h, 'point', 80);
    moveTo(h, x, y + 120, 90, h.sign * -8);
    scene.time.delayedCall(100, () => {
      scene.tweens.add({ targets: h, y: y + 94, duration: 55, yoyo: true, ease: 'Quad.out' });
    });
    scene.time.delayedCall(280, () => rest(h));
  };

  /** 打螺丝：两只手从两侧握住 */
  box.grip = (x, y) => {
    box.gripX = [x - 100, x + 100];
    box.gripY = y + 100;
    hands.forEach((h, i) => {
      setPose(h, 'grip', 100);
      moveTo(h, box.gripX[i], box.gripY, 120, h.sign * -12);
    });
  };

  /** 按住期间跟着进度真的拧 */
  box.twist = (p) => {
    hands.forEach((h, i) => {
      h.busy = true;
      scene.tweens.killTweensOf(h, { x: true, y: true, angle: true });
      h.angle = h.sign * (-12 + p * 112);   // 拧幅别太大，不然手把螺丝盖住了
      h.x = (box.gripX?.[i] ?? h.x) + h.sign * p * 10;
      h.y = (box.gripY ?? h.y) - p * 16;
    });
  };

  box.release = (ok) => {
    hands.forEach((h) => {
      h.busy = true;
      scene.tweens.killTweensOf(h, { x: true, y: true, angle: true });
      scene.tweens.add({
        targets: h, angle: h.angle + (ok ? h.sign * 20 : h.sign * -28),
        duration: 100, yoyo: true, onComplete: () => rest(h)
      });
    });
  };

  /** 贴包装：捏住标签跟着走 */
  box.drag = (x, y) => {
    const h = pick(x);
    box.dragging = h;
    h.busy = true;
    setPose(h, 'grip', 90);
    scene.tweens.killTweensOf(h, { x: true, y: true, angle: true });
    h.x = x + h.sign * 44;
    h.y = y + 118;
    h.angle = h.sign * -14;
  };

  box.drop = () => {
    if (box.dragging) { const h = box.dragging; box.dragging = null; rest(h); }
  };
  box.restAll = () => hands.forEach(rest);

  /** 没动作时轻微起伏，别像两块贴纸 */
  let t = 0;
  box.idle = (dt) => {
    t += dt;
    hands.forEach((h, i) => {
      if (h.busy || box.dragging === h) return;
      h.y = restY + Math.sin(t * 1.6 + i * 1.1) * 3;
    });
    drawArms();
  };
  drawArms();
  return box;
}
