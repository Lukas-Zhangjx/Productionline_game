// 主角的一双手。
//
// 原来是一张静态图上下平移，一眼假——用了引擎却只会平移贴图，等于没用。
// 现在手是拼出来的：前臂、手掌、四根手指、拇指各自独立，手指能绕指根转，
// 整只手能平移、旋转、缩放。三个工位各有自己的动作：
//   拣次品 —— 伸食指去点，其余三指蜷起来
//   打螺丝 —— 握住，然后跟着进度真的拧（这个最值回票价）
//   贴包装 —— 捏住标签跟着手走
//
// 贴图版做不到这些，所以这里不走素材。
import { CONFIG } from '../config.js';
import { C } from './palette.js';

const L = CONFIG.layout;
const SKIN = C.skin;
const SKIN_DARK = 0xd9ab85;

function rr(g, x, y, w, h, r, fill) {
  g.fillStyle(fill, 1).fillRoundedRect(x, y, w, h, r);
  g.lineStyle(6, C.ink, 1).strokeRoundedRect(x, y, w, h, r);
}

/** 一根手指：容器的原点就是指根，转它等于弯手指 */
function makeFinger(scene, w, len) {
  const g = scene.add.graphics();
  rr(g, -w / 2, -len, w, len + w, w / 2, SKIN);
  g.fillStyle(SKIN_DARK, 0.5).fillRoundedRect(-w / 2 + 5, -len * 0.55, w - 10, 4, 2);  // 指节
  return scene.add.container(0, 0, [g]);
}

/**
 * 一只手。flip=true 是右手。
 * 容器原点在手腕，所以旋转整只手就是以手腕为轴，和真的一样。
 */
function makeHand(scene, flip) {
  const s = flip ? -1 : 1;
  // 袖子不画在手里——手一抬就会和台子脱节。
  // 前臂每帧从固定的肩点画到手腕（见下面的 drawArms），手走到哪胳膊跟到哪。
  // 这里只留一圈袖口，接住前臂的末端。
  const cuff = scene.add.graphics();
  rr(cuff, -46, -4, 92, 30, 12, C.panelDim);

  const palm = scene.add.graphics();
  rr(palm, -44, -74, 88, 86, 24, SKIN);

  const fingers = [];
  const widths = [22, 24, 23, 20];
  const lens = [62, 72, 68, 54];
  widths.forEach((w, i) => {
    const f = makeFinger(scene, w, lens[i]);
    f.x = s * (-30 + i * 20);
    f.y = -68;
    f.restLen = lens[i];
    fingers.push(f);
  });

  const thumb = makeFinger(scene, 24, 50);
  thumb.x = s * 40;
  thumb.y = -22;
  thumb.setAngle(s * 62);

  const box = scene.add.container(0, 0, [cuff, ...fingers, thumb, palm]);
  box.fingers = fingers;
  box.thumb = thumb;
  box.flip = flip;
  box.sign = s;
  // 手掌画在手指上面，指根才藏得住
  box.bringToTop(palm);
  return box;
}

export function buildHands(scene) {
  const restY = L.h - 24;
  const restX = [L.w / 2 - 150, L.w / 2 + 150];

  const shade = scene.add.graphics();
  shade.fillStyle(C.shadow, 0.26).fillEllipse(L.w / 2, L.benchY + 30, 480, 64);

  const arms = scene.add.graphics();          // 前臂，每帧跟着手腕重画
  const hands = [makeHand(scene, false), makeHand(scene, true)];
  hands.forEach((h, i) => {
    h.x = restX[i];
    h.y = restY;
    h.setScale(0.92);
  });
  const box = scene.add.container(0, 0, [shade, arms, ...hands]).setDepth(520);

  // 肩点在画面外，胳膊永远从画外伸进来，不会凭空出现
  const anchor = [{ x: restX[0] - 30, y: L.h + 90 }, { x: restX[1] + 30, y: L.h + 90 }];

  /** 从肩点画到手腕。粗线描边 + 两头圆点当圆角端点。 */
  const drawArms = () => {
    arms.clear();
    hands.forEach((h, i) => {
      const a = anchor[i];
      arms.lineStyle(52, C.ink, 1).lineBetween(a.x, a.y, h.x, h.y);
      arms.fillStyle(C.ink, 1).fillCircle(h.x, h.y, 26);
      arms.lineStyle(40, C.cloth, 1).lineBetween(a.x, a.y, h.x, h.y);
      arms.fillStyle(C.cloth, 1).fillCircle(h.x, h.y, 20);
    });
  };

  /** 弯手指：k = 0 伸直，1 完全蜷起 */
  const curl = (h, k, except = -1) => {
    h.fingers.forEach((f, i) => {
      const t = i === except ? 0 : k;
      scene.tweens.killTweensOf(f);
      scene.tweens.add({ targets: f, angle: h.sign * t * 78, duration: 90, ease: 'Quad.out' });
    });
    scene.tweens.killTweensOf(h.thumb);
    scene.tweens.add({ targets: h.thumb, angle: h.sign * (62 - k * 34), duration: 90 });
  };

  const pick = (x) => (x < L.w / 2 ? hands[0] : hands[1]);

  // busy：正在做手势的手，idle 的呼吸动画不要去碰它。
  // 不加这个标记的话，手势一结束 idle 立刻把手拽回原位，看着像抽搐。
  const moveTo = (h, x, y, ms = 110, ang = 0) => {
    h.busy = true;
    scene.tweens.killTweensOf(h);
    scene.tweens.add({ targets: h, x, y, angle: ang, duration: ms, ease: 'Quad.out' });
  };

  const rest = (h) => {
    const i = hands.indexOf(h);
    curl(h, 0);
    h.busy = true;
    scene.tweens.killTweensOf(h);
    scene.tweens.add({
      targets: h, x: restX[i], y: restY, angle: 0, duration: 200, ease: 'Quad.out',
      onComplete: () => { h.busy = false; }
    });
  };

  box.hands = hands;

  /** 拣次品：伸食指去点，其余三指蜷起来，戳一下回来 */
  box.poke = (x, y) => {
    const h = pick(x);
    curl(h, 0.85, 1);                       // 1 号是食指，伸直去点
    moveTo(h, x, y + 128, 90, h.sign * -8);
    scene.time.delayedCall(100, () => {
      scene.tweens.add({ targets: h, y: y + 100, duration: 55, yoyo: true, ease: 'Quad.out' });
    });
    scene.time.delayedCall(280, () => rest(h));
  };

  /** 打螺丝：两只手都过去，握住 */
  box.grip = (x, y) => {
    // 记下握点：twist 每帧要 kill 掉补间，不记的话手停在半路，
    // 位置就变成「碰巧停在哪儿」，不是设计出来的。
    box.gripX = [x - 86, x + 86];
    box.gripY = y + 104;
    hands.forEach((h, i) => {
      curl(h, 0.72);
      moveTo(h, box.gripX[i], box.gripY, 120, h.sign * -12);
    });
  };

  /** 按住期间跟着进度拧。这才是「按住拧」该有的样子 */
  box.twist = (p) => {
    hands.forEach((h, i) => {
      h.busy = true;
      scene.tweens.killTweensOf(h);
      h.angle = h.sign * (-12 + p * 150);
      // 往里收一点，像真的在使劲
      h.x = (box.gripX?.[i] ?? h.x) + h.sign * p * 10;
      h.y = (box.gripY ?? h.y) - p * 16;
    });
  };

  /** 松手：回弹一下再回台子 */
  box.release = (ok) => {
    hands.forEach((h) => {
      h.busy = true;
      scene.tweens.killTweensOf(h);
      scene.tweens.add({
        targets: h, angle: h.angle + (ok ? h.sign * 20 : h.sign * -28),
        duration: 100, yoyo: true,
        onComplete: () => rest(h)
      });
    });
  };

  /** 贴包装：捏住标签跟着走 */
  box.drag = (x, y) => {
    const h = pick(x);
    box.dragging = h;
    h.busy = true;
    curl(h, 0.6);
    scene.tweens.killTweensOf(h);
    h.x = x + h.sign * 48;
    h.y = y + 132;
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
    drawArms();        // 胳膊每帧跟手腕走，手势再怎么动都不会断
  };
  drawArms();
  return box;
}
