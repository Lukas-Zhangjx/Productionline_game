// 进下一关时压在画面中间的那条横幅。
//
// 为什么单独做一个而不是复用气泡：气泡是「谁在说话」，有尖角、贴着人头顶；
// 横幅是系统通知，跟人无关，所以横贯屏幕、压在传送带上方、自己退场。
// 两者混用的话玩家会以为是组长在说「第 3 关」。
import { CONFIG } from '../config.js';
import { typesForLevel } from '../data/parts.js';
import { STATION_NAMES } from '../data/lines.js';
import { C, FONT, HEX } from './palette.js';

/** 不挡操作：不接管输入，到点自己淡出。sub 是「这关哪里不一样」，可以为空 */
export function showBanner(scene, title, sub = '') {
  const L = CONFIG.layout;
  const y = L.horizon + 40;
  const h = sub ? 136 : 96;

  const g = scene.add.graphics();
  g.fillStyle(C.sink, 0.9).fillRect(0, -h / 2, L.w, h);
  g.fillStyle(C.gold, 1).fillRect(0, -h / 2, L.w, 5).fillRect(0, h / 2 - 5, L.w, 5);

  const t = scene.add.text(L.w / 2, sub ? -22 : 0, title, {
    ...FONT.big, color: HEX(C.textLt)
  }).setOrigin(0.5);

  const kids = [g, t];
  if (sub) {
    kids.push(scene.add.text(L.w / 2, 34, sub, {
      ...FONT.small, color: HEX(C.gold)
    }).setOrigin(0.5));
  }

  const box = scene.add.container(0, y, kids).setDepth(880).setAlpha(0);
  box.setScale(1, 0.6);
  scene.tweens.add({ targets: box, alpha: 1, scaleY: 1, duration: 160, ease: 'Back.out' });
  scene.time.delayedCall(CONFIG.bannerMs, () => {
    scene.tweens.add({
      targets: box, alpha: 0, duration: 220,
      onComplete: () => box.destroy()
    });
  });
  return box;
}

/**
 * 进下一关时在画面中间压一条横幅：这是第几关、这关有什么不一样。
 *
 * 为什么要写「哪里不一样」：只报「第 3 关」玩家不知道变了什么，
 * 速度是悄悄涨的，新零件也是混进来的——不说就只觉得自己突然手生了。
 * 不挡操作，1.5 秒自己退场。
 */
/**
 * 这一关哪里不一样。横幅和关间那张卡片共用——两处说法必须一致，
 * 各写一套迟早会对不上。
 */
export function levelWhy(run, queue, index, isTour) {
  const key = queue[index];
  const level = (run.stage || 0) + 1;
  const prev = index > 0 ? queue[index - 1] : null;
  const types = key === 'pick' ? typesForLevel(run.stage || 0, CONFIG.stage.typesAt) : [];
  const prevTypes = key === 'pick'
    ? typesForLevel(Math.max(0, (run.stage || 0) - 1), CONFIG.stage.typesAt) : [];
  return isTour ? '试工，三条线各走一关'
    : key === 'dust' ? '给机器擦灰，钱只有一半'
    : prev && prev !== key ? '换了条线，手势不一样'
    : types.length > prevTypes.length ? '混进了新零件'
    : level > 1 ? '传送带更快了' : '';
}

export function levelTitle(run, queue, index) {
  return `${STATION_NAMES[queue[index]]} · 第 ${(run.stage || 0) + 1} 关`;
}

export function levelBanner(scene, run, queue, index, isTour) {
  showBanner(scene, levelTitle(run, queue, index), levelWhy(run, queue, index, isTour));
}
