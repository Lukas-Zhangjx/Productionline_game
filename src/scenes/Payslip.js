// 工资条。上面固定四行，下面配主角的一句话。
// 这里只算不扣：加班和晚饭还没发生，真正落账在 DayEnd。
import { Scene } from 'phaser';
import { CONFIG, toYuan } from '../config.js';
import { C, FONT, HEX } from '../ui/palette.js';
import { makeButton } from '../ui/Button.js';
import { paper } from '../ui/Panel.js';
import * as econ from '../rules/economy.js';
import { pickPayslipLine } from '../rules/lines.js';
import { PAYSLIP_LINES } from '../data/lines.js';
import { cjkWrap } from '../ui/text.js';
import { backdrop } from '../ui/sprite.js';

const yuan = (n) => `${toYuan(n)} 元`;
/** 扣钱类的数值：0 的时候不要显示成「-0 元」 */
const minus = (n) => (n === 0 ? '0 元' : `-${toYuan(n)} 元`);

export class Payslip extends Scene {
  constructor() { super('Payslip'); }

  create() {
    const L = CONFIG.layout;
    this.cameras.main.setBackgroundColor(HEX(C.bg));
    backdrop(this, 'dorm', 0.62);
    const run = this.registry.get('run');
    // 流水理论上一定在，但缺了也不能崩成白屏——按空账走完，玩家至少能点下去
    const led = this.registry.get('led') || econ.newLedger();
    const foodSpent = this.registry.get('foodSpent') || 0;

    const preview = econ.settleDay(run, led, { foodPrice: foodSpent });
    const basePay = econ.basePayOf(preview.payLevel);
    const companyToday = led.companyDelta + led.fines;

    paper(this, 44, 60, L.w - 88, 880);
    this.add.text(L.w / 2, 100, '工资条', { ...FONT.big }).setOrigin(0.5);
    this.add.text(L.w / 2, 168, `第 ${run.day} 天`, { ...FONT.tiny, color: HEX(C.ink) })
      .setOrigin(0.5).setAlpha(0.55);

    const rows = [
      ['公司今天赚', yuan(companyToday), C.company],
      ['你今天赚', yuan(preview.me - run.me + CONFIG.dormFee + foodSpent), C.me],
      ['住宿费', minus(CONFIG.dormFee), C.bad],
      ['你现在有', yuan(preview.me), preview.me < 0 ? C.bad : C.ink]
    ];
    rows.forEach(([k, v, col], i) => {
      const y = 250 + i * 86;
      this.add.text(96, y, k, { ...FONT.small });
      this.add.text(L.w - 96, y, v, { ...FONT.mid, color: HEX(col) }).setOrigin(1, 0);
    });

    const detail = [
      `计件 ${yuan(led.meDelta)}　底薪 ${yuan(basePay)}`,
      `奖金 ${yuan(led.bonuses)}　罚款 ${minus(led.fines)}`,
      `做对 ${led.ok}　做错 ${led.bad}　良率 ${Math.round(econ.goodRate(led) * 100)}%`,
      `吃喝花了 ${yuan(foodSpent)}`
    ].join('\n');
    this.add.text(96, 620, detail, { ...FONT.tiny, color: HEX(C.ink), lineSpacing: 14 }).setAlpha(0.7);

    this.add.text(L.w / 2, 836, this.line(run, preview, led, companyToday), {
      ...FONT.small, align: 'center', wordWrap: { width: 620, callback: cjkWrap(620) }
    }).setOrigin(0.5);

    this.registry.set('preview', preview);
    this.registry.set('faceExtra', led.bonuses > 0 ? 'bonus' : led.fines > 0 ? 'fined' : undefined);

    if (preview.me >= 0) {
      makeButton(this, L.w / 2, 1100, '不干了', () => this.quit(), { w: 300, fill: 0xe3ded4 });
      this.add.text(L.w / 2, 1180, '原来有这个按钮，欠钱的时候看不见。', { ...FONT.tiny }).setOrigin(0.5);
      makeButton(this, L.w / 2, 1280, '明天继续', () => this.scene.start('Night'), { w: 420, fill: C.warn });
    } else {
      makeButton(this, L.w / 2, 1180, '明天继续', () => this.scene.start('Night'), { w: 420, fill: C.warn });
    }
  }

  line(run, preview, led, companyToday) {
    const l = pickPayslipLine(PAYSLIP_LINES, {
      justClearedDebt: run.me < 0 && preview.me >= 0,
      lostMoneyToday: preview.me < run.me,
      fined: led.fines > 0,
      gotBonus: led.bonuses > 0,
      inDebt: preview.me < 0,
      companyBig: companyToday >= CONFIG.dayTag.payslipBig
    });
    return l.text
      .replace('{公司}', `${toYuan(companyToday)} 元`)
      .replace('{我}', `${toYuan(preview.me - run.me)} 元`);
  }

  /** 点「不干了」后再问一次。COPY.md 指定了这两个选项的字。 */
  quit() {
    const L = CONFIG.layout;
    const veil = this.add.graphics().setDepth(950);
    veil.fillStyle(C.shadow, 0.45).fillRect(0, 0, L.w, L.h);
    const g = this.add.graphics().setDepth(951);
    g.fillStyle(C.panel, 1).fillRoundedRect(70, 520, L.w - 140, 380, 20);
    g.lineStyle(6, C.ink, 1).strokeRoundedRect(70, 520, L.w - 140, 380, 20);
    const ask = this.add.text(L.w / 2, 610, '真不干了？', { ...FONT.mid }).setOrigin(0.5).setDepth(952);
    const yes = makeButton(this, L.w / 2, 720, '真的', () => {
      this.registry.set('quitAsk', true);
      this.scene.start('DayEnd');
    }, { w: 420 });
    const no = makeButton(this, L.w / 2, 840, '再干一天', () => {
      [veil, g, ask, yes, no].forEach((o) => o.destroy());
    }, { w: 420, fill: C.warn });
    yes.setDepth(952); no.setDepth(952);
  }
}
