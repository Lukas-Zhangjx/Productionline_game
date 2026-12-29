// 代码画的手。只在三张定格图缺席时用，缺图也要能玩。
//
// 单独一个文件的理由：它是整只手的几何（手指、拇指、封闭轮廓、指节线），
// 和「手怎么动、怎么跟工位联动」是两件事，混在一起 Hands.js 就超过 300 行了。
//
// 画法要点：整只手是一条封闭路径，只描外轮廓，内部用细线。
// 第一版把每根手指分别描边，看着就是一堆方块——这是返工过的。
import { C } from './palette.js';

const SKIN = 0xf2cda6;
const SKIN_SHADE = 0xdcb089;

// 四根手指：base 是指根在手掌上的横向位置，len 长度，w 宽度，ang 张开角度
// 蜷起来的手指从背面看就是一截短粗的指节，所以「蜷」= 变短变粗
const POSES = {
  open:  [{ x: -34, len: 74, w: 25, a: -0.16 }, { x: -11, len: 86, w: 26, a: -0.04 },
          { x: 12, len: 80, w: 25, a: 0.05 },  { x: 33, len: 64, w: 22, a: 0.16 }],
  point: [{ x: -34, len: 30, w: 29, a: -0.3 },  { x: -11, len: 92, w: 26, a: -0.02 },
          { x: 12, len: 28, w: 28, a: 0.2 },   { x: 33, len: 26, w: 25, a: 0.34 }],
  grip:  [{ x: -34, len: 34, w: 29, a: -0.26 }, { x: -11, len: 38, w: 30, a: -0.08 },
          { x: 12, len: 36, w: 29, a: 0.1 },   { x: 33, len: 30, w: 26, a: 0.26 }]
};
const THUMB = { open: { len: 56, a: 1.15 }, point: { len: 44, a: 1.35 }, grip: { len: 48, a: 0.78 } };

const lerp = (a, b, t) => a + (b - a) * t;

function blend(from, to, t) {
  return POSES[from].map((f, i) => {
    const g = POSES[to][i];
    return { x: f.x, len: lerp(f.len, g.len, t), w: lerp(f.w, g.w, t), a: lerp(f.a, g.a, t) };
  });
}

/**
 * 一根手指贴到轮廓上：左侧 -> 圆指尖 -> 右侧。
 * 指尖这段必须从「左垂直」绕到「右垂直」，中间经过手指朝向；
 * 方向搞反会画成一堆尖刺（第一版就是这么丑的）。
 */
function pushFinger(pts, f, baseY) {
  const ax = Math.sin(f.a), ay = -Math.cos(f.a);     // 手指朝向
  const rx = Math.cos(f.a), ry = Math.sin(f.a);      // 朝右的垂直方向
  const hw = f.w / 2;
  const tipX = f.x + ax * (f.len - hw);
  const tipY = baseY + ay * (f.len - hw);

  pts.push([f.x - rx * hw, baseY - ry * hw]);        // 左侧指根
  for (let k = 0; k <= 10; k++) {
    const t = k / 10;
    const c = Math.cos(t * Math.PI), sn = Math.sin(t * Math.PI);
    pts.push([tipX - c * rx * hw + sn * ax * hw, tipY - c * ry * hw + sn * ay * hw]);
  }
  pts.push([f.x + rx * hw, baseY + ry * hw]);        // 右侧指根
}

/** 整只手的外轮廓，一条封闭路径 */
function outline(fingers, thumb) {
  const baseY = -52;
  const pts = [];
  pts.push([-52, 34]);                           // 腕左
  pts.push([-56, -16]);
  fingers.forEach((f, i) => {
    pushFinger(pts, f, baseY);
    if (i < fingers.length - 1) {                // 指缝往下凹一点
      const nx = (f.x + fingers[i + 1].x) / 2;
      pts.push([nx, baseY + 15]);
    }
  });
  pts.push([54, -14]);                           // 手掌右侧
  // 拇指：从手掌右侧伸出去，画法和手指一样
  const tax = Math.sin(thumb.a), tay = -Math.cos(thumb.a);
  const trx = Math.cos(thumb.a), try_ = Math.sin(thumb.a);
  const tw = 15;
  const tbx = 46, tby = 2;
  const ttx = tbx + tax * (thumb.len - tw), tty = tby + tay * (thumb.len - tw);
  pts.push([tbx - trx * tw, tby - try_ * tw]);
  for (let k = 0; k <= 8; k++) {
    const t = k / 8;
    const c = Math.cos(t * Math.PI), sn = Math.sin(t * Math.PI);
    pts.push([ttx - c * trx * tw + sn * tax * tw, tty - c * try_ * tw + sn * tay * tw]);
  }
  pts.push([tbx + trx * tw, tby + try_ * tw]);
  pts.push([52, 34]);                            // 腕右
  return pts;
}

function drawHand(g, fingers, thumb) {
  const pts = outline(fingers, thumb).map(([x, y]) => ({ x, y }));
  g.clear();
  g.fillStyle(SKIN, 1).fillPoints(pts, true);
  g.lineStyle(7, C.ink, 1).strokePoints(pts, true);
  // 内部细节：只用细线低透明度，不描重边，不然又变回一堆方块
  g.lineStyle(4, SKIN_SHADE, 0.9);
  fingers.forEach((f) => {
    if (f.len < 46) return;                      // 蜷着的手指不画指节线
    g.beginPath();
    g.moveTo(f.x - f.w * 0.3, -52 - f.len * 0.42);
    g.lineTo(f.x + f.w * 0.3, -52 - f.len * 0.42);
    g.strokePath();
  });
  g.lineStyle(5, SKIN_SHADE, 0.75).beginPath();  // 掌纹
  g.moveTo(-30, -34); g.lineTo(18, -22); g.strokePath();
  // 袖口压在腕上，接住前臂
  g.fillStyle(C.cloth, 1).fillRoundedRect(-54, 22, 108, 30, 12);
  g.lineStyle(7, C.ink, 1).strokeRoundedRect(-54, 22, 108, 30, 12);
  g.fillStyle(C.panelDim, 1).fillRect(-54, 22, 108, 10);
}

export { SKIN, SKIN_SHADE, POSES, THUMB, blend, drawHand };
