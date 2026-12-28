// 顶部：两本账一直显示，右边是今天第几天、上下半天、当前工位和剩多少件。
import { CONFIG } from '../config.js';
import { toYuan } from '../config.js';
import { C, FONT, HEX } from './palette.js';

const money = (n) => `${toYuan(n).toFixed(2).replace(/\.?0+$/, '')} 元`;

export class TopBar {
  constructor(scene) {
    const L = CONFIG.layout;
    this.scene = scene;
    const g = scene.add.graphics();
    g.fillStyle(C.ink, 1).fillRect(0, 0, L.w, L.topBar);
    g.fillStyle(C.wallTop, 0.35).fillRect(0, 0, L.w, L.topBar);
    g.fillStyle(C.rail, 1).fillRect(0, L.topBar - 8, L.w, 8);          // 底下一条警示黄
    g.fillStyle(C.ink, 0.3).fillRect(0, L.topBar - 3, L.w, 3);

    this.companyLabel = scene.add.text(32, 26, '公司的钱', { ...FONT.tiny });
    this.company = scene.add.text(32, 56, '', { ...FONT.midLt });
    this.meLabel = scene.add.text(32, 112, '你的钱', { ...FONT.tiny });
    this.me = scene.add.text(136, 104, '', { ...FONT.midLt, color: HEX(C.gold) });

    this.day = scene.add.text(L.w - 32, 26, '', { ...FONT.tiny }).setOrigin(1, 0);
    this.station = scene.add.text(L.w - 32, 60, '', { ...FONT.midLt }).setOrigin(1, 0);
    this.left = scene.add.text(L.w - 32, 118, '', { ...FONT.tiny }).setOrigin(1, 0);
    this.layer = scene.add.container(0, 0, [
      g, this.companyLabel, this.company, this.meLabel, this.me,
      this.day, this.station, this.left
    ]).setDepth(800);
  }

  setMoney(run) {
    this.company.setText(money(run.company));
    this.me.setText(money(run.me));
    this.me.setColor(HEX(run.me < 0 ? C.bad : C.gold));
  }

  setHeader(day, half, stationName, level) {
    this.day.setText(`第 ${day} 天 · ${half === 0 ? '上半天' : '下半天'}`);
    this.station.setText(level ? `${stationName} 第 ${level} 关` : stationName);
  }

  setLeft(n) {
    this.left.setText(n > 0 ? `还剩 ${n} 件` : '');
  }
}
