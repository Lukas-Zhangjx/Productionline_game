import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { BOSS_LINES, PAYSLIP_LINES } from '../src/data/lines.js';
import * as L from '../src/rules/lines.js';

const fixed = () => 0;

test('条件多的优先：在打螺丝工位挨罚，先说螺丝那句', () => {
  const l = L.pickLine(BOSS_LINES, { on: 'fine', ctx: { station: 'screw' }, rng: fixed });
  assert.equal(l.id, 'boss_fine_screw');
});

test('没有工位条件时，只从通用的几句里挑', () => {
  const l = L.pickLine(BOSS_LINES, { on: 'fine', ctx: {}, rng: fixed });
  assert.equal(l.when.station, undefined);
});

test('说过的不重复，直到全说过为止', () => {
  let seen = [];
  const got = new Set();
  for (let i = 0; i < 5; i++) {
    const l = L.pickLine(BOSS_LINES, { on: 'bonus', seen, rng: () => 0 });
    got.add(l.id);
    seen = L.markSaid(seen, l.id);
  }
  assert.equal(got.size, 5, '五句奖金台词应该各说一次');
});

test('全说过了就用最久没说的', () => {
  const ids = BOSS_LINES.filter((l) => l.on === 'bonus').map((l) => l.id);
  const seen = [...ids];
  const l = L.pickLine(BOSS_LINES, { on: 'bonus', seen, rng: fixed });
  assert.equal(l.id, ids[0], '最早说的那句排最前，应该先轮到它');
});

test('markSaid 把重复说的挪到末尾', () => {
  assert.deepEqual(L.markSaid(['a', 'b', 'c'], 'a'), ['b', 'c', 'a']);
});

test('冷却：不到 8 秒不说，但奖罚可以插队', () => {
  assert.equal(L.canSpeak('rest', CONFIG.lines.gapSec - 1), false);
  assert.equal(L.canSpeak('rest', CONFIG.lines.gapSec), true);
  assert.equal(L.canSpeak('fine', 0), true);
  assert.equal(L.canSpeak('bonus', 0), true);
});

test('没有符合条件的句子时返回 null，不报错', () => {
  assert.equal(L.pickLine(BOSS_LINES, { on: '不存在的事件' }), null);
});

test('工资条按表从上往下用第一条符合的', () => {
  const pick = (f) => L.pickPayslipLine(PAYSLIP_LINES, f).id;
  assert.equal(pick({ justClearedDebt: true, fined: true }), 'pay_clear');
  assert.equal(pick({ lostMoneyToday: true, fined: true }), 'pay_loss');
  assert.equal(pick({ fined: true, gotBonus: true }), 'pay_fined');
  assert.equal(pick({ inDebt: true, companyBig: true }), 'pay_debt');
  assert.equal(pick({ companyBig: true }), 'pay_big');
  assert.equal(pick({}), 'pay_other');
});
