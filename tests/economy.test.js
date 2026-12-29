import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import * as e from '../src/rules/economy.js';

const op = (led, o) => e.applyOp(led, o);
const fresh = () => e.newLedger();

test('做对做错按配置记两本账', () => {
  let l = op(fresh(), { ok: true, station: 'pick' });
  assert.equal(l.companyDelta, CONFIG.ok.company);
  assert.equal(l.meDelta, CONFIG.ok.me);
  l = op(fresh(), { ok: false, station: 'pick' });
  assert.equal(l.companyDelta, CONFIG.bad.company);
  assert.equal(l.meDelta, CONFIG.bad.me);
});

test('有人盯着时对错都翻倍（组长站身后、领导在场都算）', () => {
  const near = op(fresh(), { ok: true, station: 'pick', watched: true });
  assert.equal(near.meDelta, CONFIG.ok.me * CONFIG.foreman.rate);
  const bad = op(fresh(), { ok: false, station: 'pick', watched: true });
  assert.equal(bad.meDelta, CONFIG.bad.me * CONFIG.foreman.rate);
});

test('奖金和罚款不跟着翻倍', () => {
  let l = fresh();
  for (let i = 0; i < CONFIG.bonus.streak; i++) l = op(l, { ok: true, station: 'pick', watched: true });
  assert.equal(l.bonuses, CONFIG.bonus.streakPay);
  let f = fresh();
  for (let i = 0; i < CONFIG.fine.everyBad; i++) f = op(f, { ok: false, station: 'pick', watched: true });
  assert.equal(f.fines, CONFIG.fine.badPay);
});

test('连对 20 的奖金每个工位一天只发一次', () => {
  let l = fresh();
  for (let i = 0; i < 40; i++) l = op(l, { ok: true, station: 'pick' });
  assert.equal(l.bonuses, CONFIG.bonus.streakPay);
  for (let i = 0; i < 20; i++) l = op(l, { ok: true, station: 'screw' });
  assert.equal(l.bonuses, CONFIG.bonus.streakPay * 2);
});

test('做错会打断连对', () => {
  let l = fresh();
  for (let i = 0; i < 19; i++) l = op(l, { ok: true, station: 'pick' });
  l = op(l, { ok: false, station: 'pick' });
  assert.equal(l.streak, 0);
  for (let i = 0; i < 19; i++) l = op(l, { ok: true, station: 'pick' });
  assert.equal(l.bonuses, 0, '只有连够 20 个才发');
});

test('擦灰：公司照常给，你的工钱减半，且不算进良率', () => {
  const l = op(fresh(), { ok: true, station: 'pick', dust: true });
  assert.equal(l.companyDelta, CONFIG.ok.company);
  assert.equal(l.meDelta, CONFIG.ok.me * CONFIG.dustRate);
  assert.equal(l.ok, 0, '擦灰不计良率，否则等于白送底薪');
  assert.equal(l.dustOk, 1);
});

test('盖饭只免你的钱，公司照扣，也照样计入每 4 个一罚', () => {
  let l = { ...fresh(), freeBadLeft: 1 };
  l = op(l, { ok: false, station: 'pick' });
  assert.equal(l.meDelta, 0, '你的钱被免了');
  assert.equal(l.companyDelta, CONFIG.bad.company, '公司照扣');
  assert.equal(l.bad, 1, '照样计数');
  assert.equal(l.freeBadLeft, 0);
});

test('偷懒：当天第一次只挨说，之后每次罚钱', () => {
  let l = e.applyIdle(fresh());
  assert.equal(l.fines, 0);
  assert.equal(l.idleWarned, true);
  l = e.applyIdle(l);
  assert.equal(l.fines, CONFIG.fine.idlePay);
});

test('底薪：良率达标升一级，不达标退一级，做得太少不算数', () => {
  const make = (ok, bad) => ({ ...fresh(), ok, bad });
  const few = make(10, 0);
  assert.equal(e.nextPayLevel(3, few), 3, '不够 minOps，等级不动');
  assert.equal(e.nextPayLevel(0, make(80, 20)), 1, '良率正好 80% 算达标');
  assert.equal(e.nextPayLevel(0, make(79, 21)), 0, '79% 不达标，已经是 0 不再退');
  assert.equal(e.nextPayLevel(3, make(79, 21)), 2, '不达标退一级');
  assert.equal(e.nextPayLevel(CONFIG.basePay.maxLevel, make(100, 0)), CONFIG.basePay.maxLevel, '封顶');
});

test('底薪金额按等级算', () => {
  assert.equal(e.basePayOf(0), CONFIG.basePay.base);
  assert.equal(e.basePayOf(2), CONFIG.basePay.base + 2 * CONFIG.basePay.raise);
});

test('收工结算：罚款飞进公司的账，住宿费从你的账走', () => {
  const run = { me: 0, company: 0, companyEarned: 0, payLevel: 0, badTotal: 0 };
  const led = { ...fresh(), ok: 100, bad: 0, meDelta: 80, companyDelta: 400, fines: 16 };
  const next = e.settleDay(run, led);
  assert.equal(next.company, 400 + 16, '罚款进公司');
  assert.equal(next.me, 80 + CONFIG.bonus.perfectDay + e.basePayOf(1) - 16 - CONFIG.dormFee);
});

test('欠款压在上限上，不会无限欠下去', () => {
  const run = { me: CONFIG.debtFloor, company: 0, companyEarned: 0, payLevel: 0, badTotal: 0 };
  const led = { ...fresh(), ok: 0, bad: 100, meDelta: -1000 };
  assert.equal(e.settleDay(run, led).me, CONFIG.debtFloor);
});

test('全天零失误才有全勤奖，只擦灰不算', () => {
  const run = { me: 0, company: 0, companyEarned: 0, payLevel: 0, badTotal: 0 };
  const dustOnly = { ...fresh(), dustOk: 50, meDelta: 50 };
  assert.equal(e.settleDay(run, dustOnly).me, 50 + e.basePayOf(0) - CONFIG.dormFee);
});

test('机器按公司累计净赚分三批进厂', () => {
  const [a, b, c] = CONFIG.machinesAt;
  assert.equal(e.machinesDue(a - 1), 0);
  assert.equal(e.machinesDue(a), 1);
  assert.equal(e.machinesDue(b), 2);
  assert.equal(e.machinesDue(c), 3);
});

test('公司今天亏钱 / 大赚挑得对', () => {
  assert.equal(e.companyDayTag({ ...fresh(), companyDelta: -10 }), 'lossDay');
  assert.equal(e.companyDayTag({ ...fresh(), companyDelta: CONFIG.dayTag.bigDay }), 'bigDay');
  assert.equal(e.companyDayTag({ ...fresh(), companyDelta: 10 }), null);
});

test('擦灰必须带 dust 标志：钱减半且不计良率', () => {
  const full = e.applyOp(fresh(), { ok: true, station: 'dust' });
  const dust = e.applyOp(fresh(), { ok: true, station: 'dust', dust: true });
  assert.equal(full.meDelta, CONFIG.ok.me, '不带标志就是全价，这是上工场景要避免的');
  assert.equal(dust.meDelta, CONFIG.ok.me * CONFIG.dustRate);
  assert.equal(dust.ok, 0);
  assert.equal(full.ok, 1);
});

test('全天只擦灰也拿不到底薪上调', () => {
  const led = { ...fresh(), dustOk: 200 };
  assert.equal(e.nextPayLevel(2, led), 2, '擦灰不计良率，做不满 minOps，等级不动');
});

test('盯完一程没出错给奖金，奖金不进公司的账', () => {
  const before = fresh();
  const after = e.applyWatchBonus(before);
  assert.equal(after.bonuses, before.bonuses + CONFIG.watch.cleanPay);
  assert.equal(after.companyDelta, before.companyDelta, '奖金是公司额外掏的，不从当天的账里走');
});

test('「被盯着没出错」一天拿满也不超过全勤奖', () => {
  // 它触发得频繁（组长平均每 10 件来站一次），所以单笔必须小、还要封顶。
  // 一开始写的是「单笔比连对 20 个值钱」，调数值时才发现方向反了：
  // 不封顶会把 80% 准确率那档从 84 元推到 166 元，直接跨进最高结局档。
  assert.ok(CONFIG.watch.cleanPay * CONFIG.watch.maxPerDay <= CONFIG.bonus.perfectDay,
    '一天拿满的总额不该盖过全勤奖，否则它就从小惊喜变成收入来源了');
});

test('「被盯着没出错」的奖金一天封顶', () => {
  let l = fresh();
  for (let i = 0; i < CONFIG.watch.maxPerDay + 3; i++) l = e.applyWatchBonus(l);
  assert.equal(l.bonuses, CONFIG.watch.cleanPay * CONFIG.watch.maxPerDay);
  assert.equal(l.watchPaid, CONFIG.watch.maxPerDay);
});

test('账本相减得出这一段的成绩', () => {
  let a = fresh();
  for (let i = 0; i < 5; i++) a = op(a, { ok: true, station: 'pick' });
  let b = a;
  for (let i = 0; i < 3; i++) b = op(b, { ok: true, station: 'pick' });
  b = op(b, { ok: false, station: 'pick' });
  const d = e.diffLedger(a, b);
  assert.equal(d.ok, 3, '只算这一段做对了几个，不是当天总数');
  assert.equal(d.bad, 1);
});
