// 做对做错的即时反馈：弹一下、抖一下、崩几个碎屑。
//
// 单独一个文件，因为它和计分无关——计分是 rules/economy.js 的事，
// 这里只管「让手感有回应」。碎屑用池子，不在每次做对时 new。
import { CONFIG } from '../config.js';
import { C } from './palette.js';
import { platform } from '../platform.js';
import * as sp from '../rules/spirit.js';   // 丧气的时候做对也没反馈，那条规则在这儿用

export function juice(scene, ok, x, y) {
  if (!sp.hasJuice(scene.run.spirit)) return;
  platform.playSound(ok ? 'sfx_ok' : 'sfx_bad', { volume: ok ? 0.5 : 0.6 });
  if (ok) {
    for (let i = 0; i < 5; i++) fleck(scene, x, y);
  } else if (!platform.reduceMotion() && scene.registry.get('save')?.shake !== false) {
    scene.cameras.main.shake(120, 0.006);
  }
}

/** 碎屑走对象池：一天几百次做对，每次现造五个圆会把渲染器拖垮。 */
function fleck(scene, x, y) {
  const d = scene.flecks.pop() || scene.add.circle(0, 0, 7, C.good).setDepth(600);
  d.setActive(true).setVisible(true).setAlpha(1);
  d.x = x; d.y = y;
  scene.tweens.add({
    targets: d, x: x + (Math.random() - 0.5) * 180, y: y - Math.random() * 150,
    alpha: 0, duration: 420,
    onComplete: () => { d.setActive(false).setVisible(false); scene.flecks.push(d); }
  });
}
