// 一关干完之后的卡片：这一关的成绩 + 下一关是什么，按钮按了才进。
//
// 为什么不自动接上：原来一关做完等 1.2 秒就自动开下一关，玩家连喘口气的
// 工夫都没有，也不知道刚才那关做得怎么样——良率和罚款都在顶栏滚过去了。
// 让他自己按一下，才算「进下一关」是个决定，而不是被传送带推着走。
//
// 它不是新场景，是浮在上工那屏上的一层：切场景会重跑 create()，
// 车间、传送带、人都要重建一遍，为一张卡片不值得。
import { CONFIG } from '../config.js';
import { C, FONT, HEX } from './palette.js';
import { makeButton } from './Button.js';
import { levelTitle, levelWhy } from './Banner.js';
import { goodRate } from '../rules/economy.js';

const money = (n) => `${(n / 8).toFixed(2).replace(/\.?0+$/, '')} 元`;

/** diff 是这一关的账（当前账减去开工时的账） */
export function showLevelCard(scene, { diff, run, queue, index, isTour, onGo }) {
  const L = CONFIG.layout;
  const dim = scene.add.graphics().setDepth(900);
  dim.fillStyle(C.sink, 0.82).fillRect(0, 0, L.w, L.h);

  const card = scene.add.graphics().setDepth(901);
  const w = 640, h = 560, x = (L.w - w) / 2, y = 380;
  card.fillStyle(C.panel, 1).fillRoundedRect(x, y, w, h, 24);
  card.lineStyle(6, C.outline, 1).strokeRoundedRect(x + 3, y + 3, w - 6, h - 6, 21);

  const kids = [dim, card];
  const put = (ty, text, style) => {
    const t = scene.add.text(L.w / 2, ty, text, style).setOrigin(0.5).setDepth(902);
    kids.push(t);
    return t;
  };

  put(y + 64, '这一关干完了', { ...FONT.big, color: HEX(C.textDk) });
  const rate = Math.round(goodRate(diff) * 100);   // goodRate 返回的是 0~1 的比例，不是百分数
  put(y + 148, `做对 ${diff.ok}　做错 ${diff.bad}`, { ...FONT.mid, color: HEX(C.textDk) });
  put(y + 206, `良率 ${rate}%`, {
    ...FONT.mid, color: HEX(diff.bad === 0 ? C.good : rate >= 80 ? C.textDk : C.bad)
  });
  put(y + 268, `这一关进账 ${money(diff.meDelta + diff.bonuses - diff.fines)}`,
    { ...FONT.small, color: HEX(C.textDk) });

  put(y + 364, '下一关', { ...FONT.small, color: HEX(C.textDk) }).setAlpha(0.7);
  put(y + 414, levelTitle(run, queue, index), { ...FONT.mid, color: HEX(C.textDk) });
  const why = levelWhy(run, queue, index, isTour);
  if (why) put(y + 464, why, { ...FONT.small, color: HEX(C.bad) });

  const btn = makeButton(scene, L.w / 2, y + h + 86, '进下一关', () => {
    kids.forEach((o) => o.destroy());
    btn.destroy();
    onGo();
  }, { w: 480, fill: C.gold });
  btn.setDepth(902);
  scene.input.keyboard?.once('keydown-ENTER', () => btn.emit('pointerdown'));
  return btn;
}
