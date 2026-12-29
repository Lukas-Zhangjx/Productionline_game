// 车间。上工那几屏的背景，一次画完，只有传送带的履带纹在动。
//
// 为什么要这么多层：之前整屏只有一条灰带子，上下全是空白，看不出是哪儿。
// 加了地平线、墙、吊灯光锥和远近层次之后，人才知道自己站在车间里。
//
// 墙边堆的纸箱上印着风扇——车间里没有风扇，风扇都在箱子里，这是全厂最大的笑话，
// 画面上要坐实它，别只写在台词里。
import { CONFIG } from '../config.js';
import { C } from './palette.js';
import { has } from '../assets.js';

const L = CONFIG.layout;

function wall(g) {
  g.fillStyle(C.wallTop, 1).fillRect(0, L.topBar, L.w, L.horizon - L.topBar);
  g.fillStyle(C.wall, 1).fillRect(0, L.horizon - 150, L.w, 150);     // 下半截深一号，压住画面
  g.lineStyle(3, C.wallLine, 1);
  for (let y = L.topBar + 60; y < L.horizon - 150; y += 60) g.lineBetween(0, y, L.w, y);
  g.fillStyle(C.ink, 0.18).fillRect(0, L.horizon - 150, L.w, 10);
}

/** 通风口：三道斜百叶，暗示闷热不通风 */
function vent(g, x, y, w, h) {
  g.fillStyle(C.metal, 1).fillRoundedRect(x, y, w, h, 6);
  g.lineStyle(5, C.ink, 1).strokeRoundedRect(x, y, w, h, 6);
  g.lineStyle(5, C.ink, 0.6);
  for (let i = 1; i <= 3; i++) g.lineBetween(x + 8, y + (h * i) / 4, x + w - 8, y + (h * i) / 4 - 10);
}

/** 吊灯 + 光锥。光锥是这屏唯一的暖色来源，没有它整屏会发死 */
function lamp(g, x) {
  const top = L.topBar + 6;
  const y = L.topBar + 108;
  g.lineStyle(5, C.ink, 1).lineBetween(x, top, x, y - 16);
  g.fillStyle(C.ink, 1).fillTriangle(x - 54, y + 22, x + 54, y + 22, x, y - 18);
  g.fillStyle(C.lamp, 1).fillEllipse(x, y + 22, 84, 18);
  g.fillStyle(C.lampGlow, 0.1).fillTriangle(x - 46, y + 24, x + 46, y + 24, x, L.horizon + 120);
  g.fillStyle(C.lampGlow, 0.07).fillTriangle(x - 120, L.horizon + 40, x + 120, L.horizon + 40, x, y + 24);
}

/** 一摞纸箱，箱子上印着风扇 */
function boxStack(g, x, baseY, cols, rows) {
  const w = 96, h = 78;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === rows - 1 && c === cols - 1 && cols > 1) continue;   // 顶上缺一个，别太整齐
      const bx = x + c * (w + 6);
      const by = baseY - (r + 1) * (h + 5);
      g.fillStyle(r % 2 ? C.boxDark : C.box, 1).fillRect(bx, by, w, h);
      g.lineStyle(4, C.ink, 1).strokeRect(bx, by, w, h);
      g.fillStyle(C.boxTape, 0.8).fillRect(bx, by + h / 2 - 7, w, 14);  // 封箱胶带
      // 风扇图标
      g.lineStyle(3, C.ink, 0.75).strokeCircle(bx + w / 2, by + 24, 17);
      g.fillStyle(C.ink, 0.6);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        g.slice(bx + w / 2, by + 24, 13, a - 0.5, a + 0.5).fillPath();
      }
    }
  }
}

function floor(g) {
  g.fillStyle(C.floor, 1).fillRect(0, L.horizon, L.w, L.h - L.horizon);
  g.lineStyle(4, C.floorDark, 1);
  for (let i = -2; i <= 8; i++) {                       // 地砖缝往下发散，给点纵深
    const x = i * 140;
    g.lineBetween(x, L.horizon, x + (x - L.w / 2) * 0.9, L.h);
  }
  for (let y = L.horizon + 70; y < L.h; y += 110) g.lineBetween(0, y, L.w, y);
  g.fillStyle(C.ink, 0.12).fillRect(0, L.horizon, L.w, 14);
}

/**
 * 传送带：三排。
 * 只有中间那排是你的活，上下两排一直在走——一条真的产线不会只有一条带子，
 * 而且边上有东西在动，中间那排才显得是"你的"。
 */
function belt(scene, parent) {
  const lanes = L.lanes;
  const top = lanes[0] - L.beltH / 2;
  const bot = lanes[lanes.length - 1] + L.beltH / 2;
  const back = scene.add.graphics();

  back.fillStyle(C.ink, 0.22).fillEllipse(L.w / 2, bot + 44, L.w * 1.1, 48);   // 落影
  for (const x of [110, 390, 670]) {                                           // 支腿
    back.fillStyle(C.metal, 1).fillRect(x - 14, bot - 6, 28, 64);
    back.lineStyle(4, C.ink, 1).strokeRect(x - 14, bot - 6, 28, 64);
  }
  back.fillStyle(C.rail, 1).fillRect(0, top - 14, L.w, 14);                    // 最上面的护栏
  back.fillStyle(C.ink, 0.25).fillRect(0, top - 14, L.w, 4);
  // 排和排之间留黑缝，不然三条并在一起看着是一条宽带子
  back.fillStyle(C.ink, 0.55).fillRect(0, top, L.w, bot - top);
  lanes.forEach((y, i) => {
    const t = y - L.beltH / 2;
    back.fillStyle(i === 1 ? C.belt : 0x3d4345, 1).fillRect(0, t, L.w, L.beltH);
    back.lineStyle(4, C.ink, 1).lineBetween(0, t, L.w, t).lineBetween(0, t + L.beltH, L.w, t + L.beltH);
    if (i === 1) {                                   // 中间那排是你的活，两头点一下警示黄
      back.fillStyle(C.rail, 0.8).fillRect(0, t + 2, 10, L.beltH - 4);
      back.fillStyle(C.rail, 0.8).fillRect(L.w - 10, t + 2, 10, L.beltH - 4);
    }
  });
  back.fillStyle(C.rail, 1).fillRect(0, bot, L.w, 14);                         // 最下面的护栏
  back.fillStyle(C.ink, 0.25).fillRect(0, bot + 10, L.w, 4);

  const tread = scene.add.graphics();
  parent.add([back, tread]);
  return { tread, lanes, top, bot };
}

/**
 * 近景工作台。
 * 手原来是悬在传送带上面的，看着和画面是两张皮——给它一个落点：
 * 台沿在最下面那排带子底下一点，手腕搭在台沿上，指尖刚好够到带子。
 */
function bench(g) {
  const y = L.benchY;
  g.fillStyle(C.ink, 0.28).fillRect(0, y - 26, L.w, 26);          // 台子投下的影
  g.fillStyle(0x5a5146, 1).fillRect(0, y, L.w, L.h - y);          // 台面
  g.fillStyle(0x6d6254, 1).fillRect(0, y, L.w, 22);               // 台沿高光
  g.lineStyle(7, C.ink, 1).lineBetween(0, y, L.w, y);
  g.lineStyle(4, C.ink, 0.3);
  for (let x = 70; x < L.w; x += 140) g.lineBetween(x, y + 30, x, L.h);   // 台面拼缝
  // 零件盒，放在台子左右两头，手不是凭空出现的
  for (const bx of [48, L.w - 188]) {
    g.fillStyle(0x7e868c, 1).fillRoundedRect(bx, y + 34, 140, 62, 8);
    g.lineStyle(5, C.ink, 1).strokeRoundedRect(bx, y + 34, 140, 62, 8);
    g.fillStyle(C.ink, 0.25).fillRect(bx + 10, y + 44, 120, 14);
  }
}

/**
 * 画出整个车间。返回的 update 只负责让履带纹往左走。
 * speed 是传送带的像素/秒，和工位的送件速度对上，视觉和手感才一致。
 */
export function buildWorkshop(scene) {
  const layer = scene.add.container(0, 0).setDepth(-10);

  if (has(scene, 'workshop')) {
    const img = scene.add.image(0, L.topBar, 'workshop').setOrigin(0, 0).setDisplaySize(L.w, L.h - L.topBar);
    layer.add(img);
    const b = belt(scene, layer);
    const front = scene.add.graphics();
    bench(front);
    scene.add.container(0, 0, [front]).setDepth(500);
    let o = 0;
    return { layer, beltTop: b.top, update(dt, speed = 150) { o = tread(b, o, dt, speed); } };
  }

  const g = scene.add.graphics();
  wall(g);
  for (const x of [170, 390, 610]) lamp(g, x);
  vent(g, 58, L.topBar + 180, 120, 86);
  vent(g, L.w - 178, L.topBar + 180, 120, 86);
  boxStack(g, 18, L.horizon, 2, 3);
  boxStack(g, L.w - 212, L.horizon, 2, 2);
  floor(g);
  layer.add(g);

  const b = belt(scene, layer);

  const front = scene.add.graphics();
  bench(front);
  const frontLayer = scene.add.container(0, 0, [front]).setDepth(500);

  let off = 0;
  const drift = ambient(scene, layer, b);
  return {
    layer,
    frontLayer,
    beltTop: b.top,
    lanes: b.lanes,
    /** onlyLanes 传 [0,2] 时中间那排不放闲置零件——那排归工位用 */
    update(dt, speed = 150, onlyLanes) {
      off = tread(b, off, dt, speed);
      drift(dt, speed, onlyLanes);
    }
  };
}

/**
 * 上下两排一直飘着半成品。
 * 没有它三排带子看着是空的，而且玩家会分不清哪排是自己的活。
 * 走对象池，一天几千件不能现造现销毁。
 */
function ambient(scene, parent, b) {
  const pool = [];
  const live = [];
  const layer = scene.add.container(0, 0);
  parent.add(layer);

  let t = 0;
  return (dt, speed, only = [0, 2]) => {
    t += dt;
    if (t > 0.55) {
      t = 0;
      const lane = only[Math.floor(Math.random() * only.length)];
      let it = pool.pop();
      if (!it) {
        const g = scene.add.graphics();
        g.fillStyle(0x6f7a72, 1).fillRoundedRect(-26, -20, 52, 40, 8);
        g.lineStyle(4, C.ink, 0.65).strokeRoundedRect(-26, -20, 52, 40, 8);
        g.fillStyle(C.ink, 0.2).fillRect(-26, -4, 52, 8);
        it = scene.add.container(0, 0, [g]);
        layer.add(it);
      }
      it.setVisible(true);
      it.x = L.w + 40;
      it.y = b.lanes[lane];
      live.push(it);
    }
    for (let i = live.length - 1; i >= 0; i--) {
      const it = live[i];
      it.x -= speed * dt * 0.72;
      if (it.x < -60) {
        it.setVisible(false);
        pool.push(it);
        live.splice(i, 1);
      }
    }
  };
}

/**
 * 三排履带纹各自往左走。中间那排走得稍快一点，眼睛会自动跟着它，
 * 那排正好是你干活的那排。
 */
function tread(b, off, dt, speed) {
  const o = (off + speed * dt) % 56;
  b.tread.clear();
  b.lanes.forEach((y, i) => {
    const t = y - L.beltH / 2;
    const k = i === 1 ? 1 : 0.72;                 // 上下两排慢一点，中间那排最显眼
    const oo = (o * k) % 56;
    b.tread.lineStyle(5, C.beltTread, 1);
    for (let x = -56; x < L.w + 56; x += 56) {
      b.tread.lineBetween(x - oo, t + 5, x - oo - 14, t + L.beltH - 5);
    }
    b.tread.fillStyle(C.roller, 1);
    for (let x = 28; x < L.w; x += 112) {
      b.tread.fillCircle(x - ((oo * 2) % 112), t + L.beltH - 9, 7);
    }
  });
  return o;
}
