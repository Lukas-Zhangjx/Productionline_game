import { Scene } from 'phaser';
// 结局 + 离职证明。每个结局都以一张盖红章的证明收尾，适合截图。
import { CONFIG, toYuan } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { makeButton } from '../ui/Button.js';
import { paper } from '../ui/Panel.js';
import { platform } from '../platform.js';
import { newRun } from '../run.js';
import { CERT } from '../data/endings.js';
import * as E from '../rules/ending.js';
import { worldBand } from '../rules/spirit.js';
import { NEWS } from '../data/lines.js';
import { cjkWrap } from '../ui/text.js';
import { backdrop } from '../ui/sprite.js';

const L = CONFIG.layout;

export class Ending extends Scene {
  constructor() { super('Ending'); }

  create() {
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    backdrop(this, 'scene_gate', 0.6);
    const run = this.registry.get('run');
    const event = this.registry.get('endingEvent') || 'quit';
    const save = this.registry.get('save') || { endings: [] };

    const end = E.pickEnding(event, run, save.endings || []) || {
      id: 'e_none', title: '下班了', text: '今天就到这儿。'
    };

    save.endings = [...new Set([...(save.endings || []), end.id])];
    save.runs = (save.runs || 0) + 1;
    save.run = null;                       // 一局结束，清掉续玩存档
    platform.saveSave(save);
    this.registry.set('save', save);

    this.add.text(L.w / 2, 72, end.title, { ...FONT.title, fontSize: '58px' }).setOrigin(0.5);
    this.add.text(L.w / 2, 142, this.reason(event), { ...FONT.tiny }).setOrigin(0.5).setAlpha(0.6);

    this.add.text(L.w / 2, 250, end.text, {
      ...FONT.smallLt, align: 'center', lineSpacing: 14,
      wordWrap: { width: 620, callback: cjkWrap(620) }
    }).setOrigin(0.5);

    this.cert(run, end.title);

    makeButton(this, L.w / 2 - 172, 1296, '再来一局', () => this.again(), { w: 296, fill: C.gold });
    makeButton(this, L.w / 2 + 172, 1296, '称号墙', () => this.scene.start('Wall'), { w: 296 });
  }

  reason(event) {
    return {
      quit: '你自己不干了', bankrupt: '公司倒闭了', automated: '三个工位全换成了机器',
      hungry: '连着三天没吃饭', bossAngry: '组长在身后时连错五个',
      fired: '领导在场的时候被抓到摸鱼', contract: '合同到期'
    }[event] || '';
  }

  /** 盖红章的离职证明。数字全部来自这一局，适合截图。 */
  cert(run, title) {
    const y = 430, h = 720, pad = 108;
    paper(this, 54, y, L.w - 108, h, { punch: false });
    this.add.text(L.w / 2, y + 62, '离 职 证 明', { ...FONT.mid, fontSize: '42px' }).setOrigin(0.5);
    const rule = this.add.graphics();
    rule.lineStyle(3, C.ink, 0.25).lineBetween(pad, y + 104, L.w - pad, y + 104);

    const vals = E.certValues(run, title, run.world);
    const W = L.w - pad * 2;
    this.add.text(pad, y + 140, E.fill(CERT.body, vals), {
      ...FONT.small, align: 'left', lineSpacing: 20,
      wordWrap: { width: W, callback: cjkWrap(W) }
    });
    this.add.text(pad, y + 390, E.fill(CERT.last, vals), {
      ...FONT.tiny, color: HEX(C.ink), wordWrap: { width: W, callback: cjkWrap(W) }
    }).setAlpha(0.7);

    const band = worldBand(run.world);
    this.add.text(pad, y + 440, NEWS[band][0], {
      ...FONT.tiny, color: HEX(C.ink), lineSpacing: 8,
      wordWrap: { width: W - 150, callback: cjkWrap(W - 150) }
    }).setAlpha(0.45);

    // 红章
    const g = this.add.graphics();
    const sx = L.w - 168, sy = y + h - 132;
    g.lineStyle(7, C.bad, 0.75).strokeCircle(sx, sy, 74);
    g.lineStyle(3, C.bad, 0.75).strokeCircle(sx, sy, 62);
    this.add.text(sx, sy, '风扇厂\n人事章', {
      ...FONT.tiny, color: HEX(C.bad), align: 'center'
    }).setOrigin(0.5).setAlpha(0.85).setAngle(-12);

    this.add.text(L.w / 2, y + h + 46, E.fill(CERT.share, vals), {
      ...FONT.tiny, align: 'center', lineSpacing: 8,
      wordWrap: { width: 620, callback: cjkWrap(620) }
    }).setOrigin(0.5).setAlpha(0.55);
  }

  again() {
    ['led', 'foodSpent', 'didOvertime', 'quitAsk', 'lunch', 'dinner', 'faceExtra', 'meal', 'endingEvent']
      .forEach((k) => this.registry.remove(k));
    this.registry.set('run', newRun());
    this.registry.set('half', 0);
    this.scene.start('Intro');
  }
}
