// 拣次品的零件画法。扁平色块、粗黑边，和全局画风一致。
//
// 三种零件的「坏」特意做成不同维度的差别：
//   扇叶 —— 缺一片 + 豁口，轮廓就不一样，扫一眼就能挑（第 1 关用）
//   电机 —— 轴歪了，得看角度（第 3 关混进来）
//   网罩 —— 断一根丝，得看细节（第 5 关混进来）
// 都做成「红色=坏」的话，几关之后玩家就是无脑点红色，不用分辨了。
import { C } from './palette.js';
import { has } from '../assets.js';

const ink = (g, w = 6) => g.lineStyle(w, C.ink, 1);

function blade(scene, bad, R) {
  const g = scene.add.graphics();
  g.fillStyle(bad ? 0x9c7f63 : 0xe9e4d4, 1).fillCircle(0, 0, R);
  ink(g, 6).strokeCircle(0, 0, R);
  g.fillStyle(bad ? 0x7d6450 : 0xc9c0a8, 1);
  for (let i = 0; i < (bad ? 2 : 3); i++) {
    const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
    g.slice(0, 0, R - 10, a - 0.55, a + 0.55).fillPath();
  }
  ink(g, 5).strokeCircle(0, 0, 16);
  if (bad) {
    g.fillStyle(C.belt, 1).fillTriangle(R * 0.25, -R * 0.95, R * 1.05, -R * 0.15, R * 0.2, R * 0.2);
    g.lineStyle(6, C.bad, 1)
      .lineBetween(R * 0.25, -R * 0.95, R * 0.2, R * 0.2)
      .lineBetween(R * 0.2, R * 0.2, R * 1.05, -R * 0.15);
    g.lineStyle(7, C.bad, 1).lineBetween(-R * 0.75, -R * 0.1, -R * 0.1, R * 0.75);
  }
  return g;
}

/** 电机：坏的是轴歪了。没有红色提示，只能看角度 */
function motor(scene, bad, R) {
  const g = scene.add.graphics();
  g.fillStyle(0x8d9aa5, 1).fillCircle(0, 0, R);
  ink(g, 6).strokeCircle(0, 0, R);
  g.fillStyle(0x6f7a85, 1).fillCircle(0, 0, R * 0.62);
  ink(g, 4).strokeCircle(0, 0, R * 0.62);
  for (let i = 0; i < 6; i++) {                       // 散热槽
    const a = (i * Math.PI) / 3;
    g.lineStyle(5, C.ink, 0.45)
      .lineBetween(Math.cos(a) * R * 0.68, Math.sin(a) * R * 0.68,
                   Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92);
  }
  const tilt = bad ? 0.42 : 0;                        // 坏的轴歪 24 度
  const sx = Math.sin(tilt), sy = -Math.cos(tilt);
  g.lineStyle(14, 0xc9ccd1, 1).lineBetween(0, 0, sx * R * 1.05, sy * R * 1.05);
  g.lineStyle(5, C.ink, 1).lineBetween(0, 0, sx * R * 1.05, sy * R * 1.05);
  g.fillStyle(0xc9ccd1, 1).fillCircle(sx * R * 1.05, sy * R * 1.05, 11);
  ink(g, 5).strokeCircle(sx * R * 1.05, sy * R * 1.05, 11);
  g.fillStyle(C.ink, 1).fillCircle(0, 0, 9);
  return g;
}

/** 网罩：坏的是断了一根丝。差别最小，到后面几关才混进来 */
function guard(scene, bad, R) {
  const g = scene.add.graphics();
  g.fillStyle(0xdcd6c6, 0.25).fillCircle(0, 0, R);
  ink(g, 7).strokeCircle(0, 0, R);
  ink(g, 4).strokeCircle(0, 0, R * 0.66).strokeCircle(0, 0, R * 0.34);
  const missing = bad ? 3 : -1;                       // 坏的缺第 3 根
  for (let i = 0; i < 10; i++) {
    if (i === missing) continue;
    const a = (i * Math.PI * 2) / 10;
    g.lineStyle(4, C.ink, 0.8)
      .lineBetween(Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2,
                   Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97);
  }
  if (bad) {                                          // 断口翘起来一点，不然太难看见
    const a = (missing * Math.PI * 2) / 10;
    g.lineStyle(4, C.ink, 0.8)
      .lineBetween(Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2,
                   Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5);
    g.lineStyle(4, C.ink, 0.8)
      .lineBetween(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62 - 7,
                   Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97 - 5);
  }
  g.fillStyle(0x8d9aa5, 1).fillCircle(0, 0, R * 0.17);
  ink(g, 5).strokeCircle(0, 0, R * 0.17);
  return g;
}

const DRAW = { blade, motor, guard };

/** 造一个零件。有贴图就用贴图，没有就按上面的画法画。 */
export function buildPart(scene, type, bad) {
  const R = type.r;
  const key = bad ? type.tex?.bad : type.tex?.good;
  if (key && has(scene, key)) {
    const img = scene.add.image(0, 0, key).setDisplaySize(R * 2, R * 2);
    return scene.add.container(0, 0, [img]);
  }
  return scene.add.container(0, 0, [DRAW[type.key](scene, bad, R)]);
}
