import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, UNIT_PER_YUAN } from '../src/config.js';
import { ALL_ENDINGS } from '../src/data/endings.js';
import * as E from '../src/rules/ending.js';

const yuan = (n) => n * UNIT_PER_YUAN;
const mk = (over = {}) => ({
  day: 3, company: yuan(800), companyEarned: yuan(900), me: yuan(10),
  spirit: 60, world: 60, machines: 0, badTotal: 20, noMealDays: 0, ...over
});

test('辞职分档和文案的四档对得上', () => {
  assert.equal(E.quitBand(yuan(0)), 0);
  assert.equal(E.quitBand(yuan(29.5)), 0);
  assert.equal(E.quitBand(yuan(30)), 1);
  assert.equal(E.quitBand(yuan(59.5)), 1);
  assert.equal(E.quitBand(yuan(60)), 2);
  assert.equal(E.quitBand(yuan(99.5)), 2);
  assert.equal(E.quitBand(yuan(100)), 3);
});

test('当场开除是即时事件，不走每日判定', () => {
  // fired 由上工时领导在场触发，endingEvent 看不到它，这是故意的
  assert.equal(E.endingEvent(mk()), null);
  assert.ok(E.pickEnding('fired', mk(), [], () => 0).id === 'e_shaji');
});

test('事件按文档的顺序判定：破产 > 饿死 > 全自动化 > 干满', () => {
  assert.equal(E.endingEvent(mk({ company: -1 })), 'bankrupt');
  assert.equal(E.endingEvent(mk({ noMealDays: 3 })), 'hungry');
  assert.equal(E.endingEvent(mk({ machines: 3 })), 'automated');
  assert.equal(E.endingEvent(mk({ day: CONFIG.maxDay })), 'contract');
  assert.equal(E.endingEvent(mk()), null);
  // 同时满足时破产优先
  assert.equal(E.endingEvent(mk({ company: -1, machines: 3, day: 10 })), 'bankrupt');
});

test('破产的三个结局各有触发条件', () => {
  const first = () => 0;
  assert.equal(E.pickEnding('bankrupt', mk({ company: -1, day: 1 }), [], first).id, 'e_jiandie');
  assert.equal(E.pickEnding('bankrupt', mk({ company: -1, me: yuan(70) }), [], first).id, 'e_weiyi');
  assert.equal(E.pickEnding('bankrupt', mk({ company: -1, day: 5, me: yuan(10) }), [], first).id, 'e_yiji');
});

test('全自动化的四个结局：条件多的优先', () => {
  const first = () => 0;
  const base = { machines: 3, day: 7 };
  assert.equal(E.pickEnding('automated', mk({ ...base, me: yuan(-10), badTotal: 40 }), [], first).id, 'e_daotie');
  assert.equal(E.pickEnding('automated', mk({ ...base, me: yuan(70), badTotal: 40 }), [], first).id, 'e_banzhang');
  assert.equal(E.pickEnding('automated', mk({ ...base, me: yuan(10), badTotal: 3 }), [], first).id, 'e_yangji');
  assert.equal(E.pickEnding('automated', mk({ ...base, me: yuan(10), badTotal: 40 }), [], first).id, 'e_guangrong');
});

test('没解锁过的优先', () => {
  const run = mk({ me: yuan(5) });
  const got = new Set();
  let unlocked = [];
  for (let i = 0; i < 3; i++) {
    const e = E.pickEnding('quit', run, unlocked, () => 0);
    got.add(e.id);
    unlocked = [...unlocked, e.id];
  }
  assert.equal(got.size, 3, '0–30 档三个结局应该各出一次');
});

test('全解锁之后还能出结局，不会返回 null', () => {
  const all = ALL_ENDINGS.map((e) => e.id);
  const e = E.pickEnding('quit', mk({ me: yuan(5) }), all, () => 0);
  assert.ok(e && e.id);
});

test('23 个结局每一个都够得着', () => {
  const reach = new Set();
  const first = () => 0;
  // 四档辞职，每档轮流解锁
  for (const me of [yuan(5), yuan(40), yuan(70), yuan(150)]) {
    let unlocked = [];
    for (let i = 0; i < 3; i++) {
      const e = E.pickEnding('quit', mk({ me }), unlocked, first);
      reach.add(e.id);
      unlocked = [...unlocked, e.id];
    }
  }
  const cases = [
    ['bankrupt', { company: -1, day: 1 }], ['bankrupt', { company: -1, me: yuan(70) }],
    ['bankrupt', { company: -1, day: 5, me: yuan(10) }],
    ['automated', { machines: 3, me: yuan(-10), badTotal: 40 }],
    ['automated', { machines: 3, me: yuan(70), badTotal: 40 }],
    ['automated', { machines: 3, me: yuan(10), badTotal: 3 }],
    ['automated', { machines: 3, me: yuan(10), badTotal: 40 }],
    ['hungry', { noMealDays: 3 }], ['bossAngry', {}], ['contract', { day: 10 }],
    ['fired', {}]
  ];
  for (const [ev, over] of cases) reach.add(E.pickEnding(ev, mk(over), [], first).id);
  const missing = ALL_ENDINGS.filter((e) => !reach.has(e.id)).map((e) => e.id);
  assert.deepEqual(missing, [], '没够着的结局：' + missing.join(', '));
  assert.equal(reach.size, 23);
});

test('离职证明把占位全填上，没有漏网的大括号', () => {
  const run = mk({ day: 7, companyEarned: yuan(3200), me: yuan(64) });
  const vals = E.certValues(run, '奶茶股东', 42);
  const out = E.fill('兹证明该员工在本厂工作 {天数} 天，为公司赚了 {公司} 元，自己带走 {我} 元。特授予称号「{称号}」。', vals);
  assert.equal(out, '兹证明该员工在本厂工作 7 天，为公司赚了 3200 元，自己带走 64 元。特授予称号「奶茶股东」。');
  assert.ok(!/[{}]/.test(out));
});
