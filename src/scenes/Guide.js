import { Scene } from 'phaser';
// 新手指引。第一天进第一条线时给一次，之后每次调线、每次混进新零件再给一次。
//
// 玩法说明原本写的是「不写文字教程，让玩家自己试出来」。那条作废了：
// 零件种类一多（第 3 关混电机、第 5 关混网罩），不告诉玩家「坏在哪」
// 根本没法玩——你盯着一个网罩，不可能自己试出来「断了一根丝」是次品。
//
// 但也不写说明书：指引里直接摆真家伙，好的和坏的并排放，旁边一句话点破差别。
// 看图比看字快，而且这图就是等会儿传送带上要来的那个。
import { CONFIG } from '../config.js';
import { backdrop } from '../ui/sprite.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { cjkWrap } from '../ui/text.js';
import { makeButton } from '../ui/Button.js';
import { paper } from '../ui/Panel.js';
import { buildForeman } from '../ui/Foreman.js';
import { buildPart } from '../ui/Parts.js';
import { typesForLevel } from '../data/parts.js';
import { STATION_NAMES } from '../data/lines.js';

const L = CONFIG.layout;

// 每条线的手势和一句组长的话。组长的话不是说明书，是他会说的话。
const LINE_GUIDE = {
  pick: { gesture: '看到坏的，点一下', boss: '眼睛放亮点，坏的别让它过去。' },
  screw: { gesture: '按住拧，到位松手', boss: '拧到绿的那段松手，早了松、晚了滑。' },
  label: { gesture: '把标签拖到箱子上对齐', boss: '倒了先点一下转正，再贴。' },
  dust: { gesture: '把灰点掉', boss: '它比你金贵，擦干净点。' }
};

export class Guide extends Scene {
  constructor() { super('Guide'); }

  create() {
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    backdrop(this, 'workshop', 0.6);
    const run = this.registry.get('run');
    // 工位由调用方指定：试工半天三条线轮着走，不能再按「当前产线」推
    this.tour = !!this.registry.get('guideTour');
    this.key = this.registry.get('guideKey') || CONFIG.stationOrder[run.machines] || 'pick';
    const key = this.key;
    const g = LINE_GUIDE[key] || LINE_GUIDE.pick;
    const level = run.stage || 0;
    const types = key === 'pick' ? typesForLevel(level, CONFIG.stage.typesAt) : [];
    // 只有刚混进来的那种才是重点，其余是复习
    const fresh = key === 'pick' ? types[types.length - 1] : null;

    // 三种情况三个标题：头一回、换了线、线上混进新零件
    const first = (run.guided || []).length === 0;
    const newLine = !first && !(run.guided || []).some((x) => x.endsWith(':' + key) || x.startsWith(key + ':'));
    this.add.text(L.w / 2, 96, first ? '第一天上工' : newLine ? '新线，新活' : '来新零件了', {
      ...FONT.title, fontSize: '50px'
    }).setOrigin(0.5);
    this.add.text(L.w / 2, 162, `${STATION_NAMES[key]} · 第 ${level + 1} 关`, {
      ...FONT.smallLt
    }).setOrigin(0.5).setAlpha(0.75);

    // 按内容高度往下排，别用写死的 y——只有一种零件时中间会空一大块
    let y = 236;
    y = types.length ? this.samples(types, fresh, y) : this.gestureOnly(key, y);

    y += 56;
    this.add.text(L.w / 2, y, g.gesture, {
      ...FONT.mid, color: HEX(C.gold), align: 'center',
      wordWrap: { width: 620, callback: cjkWrap(620) }
    }).setOrigin(0.5);

    y += 108;
    this.boss(g.boss, y);

    makeButton(this, L.w / 2, L.h - 120, '开始', () => this.go(), { w: 420, fill: C.gold });
    this.input.keyboard?.on('keydown-ENTER', () => this.go());
  }

  /** 好的和坏的并排摆，摆的就是等会儿传送带上要来的那个。返回卡片底边。 */
  samples(types, fresh, top) {
    const rowH = 196;
    const h = types.length * rowH + 28;
    paper(this, 44, top, L.w - 88, h, { punch: false });

    types.forEach((t, i) => {
      const y = top + 112 + i * rowH;
      const isNew = t === fresh && types.length > 1;
      this.add.text(70, y - 76, isNew ? `${t.name}（新来的）` : t.name, {
        ...FONT.small, color: HEX(isNew ? C.bad : C.ink)
      });

      const show = (x, bad, label) => {
        const p = buildPart(this, t, bad);
        p.setPosition(x, y + 6).setScale(0.62);
        this.add.text(x, y + 62, label, { ...FONT.tiny, color: HEX(bad ? C.bad : C.good) })
          .setOrigin(0.5);
      };
      show(190, false, '好的，别点');
      show(360, true, '坏的，点它');

      this.add.text(452, y - 10, t.tell, {
        ...FONT.small, color: HEX(C.ink), lineSpacing: 8,
        wordWrap: { width: 250, callback: cjkWrap(250) }
      }).setOrigin(0, 0.5);
    });
    return top + h;
  }

  gestureOnly(key, y) {
    paper(this, 44, y, L.w - 88, 420, { punch: false });
    const demo = { screw: '⟳', label: '▭', dust: '✦' }[key] || '•';
    this.add.text(L.w / 2, y + 170, demo, {
      ...FONT.title, fontSize: '150px', color: HEX(C.ink)
    }).setOrigin(0.5).setAlpha(0.3);
    this.add.text(L.w / 2, y + 330, '前三个慢速送来，做错不扣钱', {
      ...FONT.small, color: HEX(C.ink)
    }).setOrigin(0.5).setAlpha(0.7);
    return y + 420;
  }

  boss(text, y) {
    const f = buildForeman(this).setScale(0.48);
    f.x = 112; f.y = y + 80;
    const w = 420;
    const t = this.add.text(240, y, `“${text}”`, {
      ...FONT.smallLt, lineSpacing: 10, wordWrap: { width: w, callback: cjkWrap(w) }
    }).setOrigin(0, 0.5);
    const g = this.add.graphics().setDepth(-1);
    const bx = 216, bw = Math.min(w + 44, L.w - bx - 28);
    g.fillStyle(C.wall, 1).fillRoundedRect(bx, y - t.height / 2 - 20, bw, t.height + 40, 14);
    g.lineStyle(4, C.ink, 0.5).strokeRoundedRect(bx, y - t.height / 2 - 20, bw, t.height + 40, 14);
    g.fillStyle(C.wall, 1).fillTriangle(bx, y - 12, bx, y + 16, bx - 26, y + 4);
  }

  go() {
    const run = this.registry.get('run');
    run.guided = [...(run.guided || []), this.sig(run)];
    this.registry.set('run', run);
    this.registry.set('half', this.registry.get('guideHalf') ?? 0);
    this.scene.start('Shift');
  }

  /** 这次该不该给指引，看这个签名有没有出现过 */
  sig(run) { return guideSig(run, this.key, this.tour); }
}

/** 外面用这个判断要不要插一段指引 */
/**
 * 这张指引的去重签名。
 *
 * 试工那半天单开一个命名空间（`tour:`）：第一天在三条线上各走一关，
 * 都要给指引；但真正调到打螺丝那条线是好几天以后的事，那时候还得再给一次。
 * 共用签名的话，第一天看过就把后面真换线的那次吃掉了。
 */
export function guideSig(run, key, tour = false) {
  const k = key || CONFIG.stationOrder[run.machines] || 'pick';
  if (tour) return `tour:${k}`;
  const n = k === 'pick' ? typesForLevel(run.stage || 0, CONFIG.stage.typesAt).length : 0;
  return `${k}:${n}`;
}

export function needGuide(run, key, tour = false) {
  const k = key || CONFIG.stationOrder[run.machines];
  if (!k) return false;
  return !(run.guided || []).includes(guideSig(run, k, tour));
}
