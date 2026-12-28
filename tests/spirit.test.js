import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import * as s from '../src/rules/spirit.js';

test('慢速分档和玩法说明的表格对得上', () => {
  assert.equal(s.slowRate(50), 1, '50 还是正常');
  assert.equal(s.slowRate(49), 0.8, '20–49 慢 20%');
  assert.equal(s.slowRate(20), 0.8);
  assert.equal(s.slowRate(19), 0.6, '1–19 慢 40%');
  assert.equal(s.slowRate(0), 0.6);
});

test('表情分档和玩法说明的表格对得上', () => {
  assert.deepEqual([100, 80, 79, 50, 49, 20, 19, 1, 0].map(s.faceFor),
    ['bright', 'bright', 'fakeSmile', 'fakeSmile', 'tired', 'tired', 'soul', 'soul', 'asleep']);
});

test('精神钳在 0 到 100', () => {
  assert.equal(s.clampSpirit(-50), 0);
  assert.equal(s.clampSpirit(300), 100);
});

test('丧气时加不动班，这同时堵掉精神 0 后加班零代价的漏洞', () => {
  assert.equal(s.canOvertime(1), true);
  assert.equal(s.canOvertime(0), false);
});

test('丧气时跳工位、收紧偷懒判定、做对没反馈', () => {
  assert.equal(s.skipCount(0), CONFIG.burnout.skipStations);
  assert.equal(s.skipCount(1), 0);
  assert.equal(s.idleSecFor(0), CONFIG.burnout.idleSec);
  assert.equal(s.idleSecFor(50), CONFIG.fine.idleSec);
  assert.equal(s.hasJuice(0), false);
  assert.equal(s.hasJuice(1), true);
});

test('连着加班，精神代价逐日加重', () => {
  assert.equal(s.afterOvertime(100, 0), 100 + CONFIG.overtime.spirit);
  assert.equal(s.afterOvertime(100, 1), 100 + CONFIG.overtime.spirit + CONFIG.overtime.spiritStack);
  assert.equal(s.afterOvertime(10, 3), 0, '加到底也只到 0');
});

test('一个半天扣 10 点，两个半天合计和原文档的一天 20 点一致', () => {
  assert.equal(s.afterHalf(s.afterHalf(80)), 80 + CONFIG.halfDaySpirit * 2);
});

test('吃喝按配置回精神，附带效果单独取', () => {
  assert.equal(s.afterFood(50, 'rice'), 50 + CONFIG.food.rice.spirit);
  assert.equal(s.afterFood(50, 'nope'), 50, '没这个选项就不动');
  assert.equal(s.foodPerks('rice').freeBad, CONFIG.food.rice.freeBad);
  assert.equal(s.foodPerks('drink').easySec, CONFIG.food.drink.easySec);
  assert.deepEqual(s.foodPerks('none'), { freeBad: 0, easySec: 0 });
});

test('件数按慢速系数走', () => {
  assert.equal(s.opsFor(24, 80), 24);
  assert.equal(s.opsFor(24, 30), 19);
  assert.equal(s.opsFor(24, 0), 14);
});

test('世界精神状态按天记，一天罚三次也只扣一次', () => {
  assert.equal(s.worldAfterDay(60, { fined: true }), 60 + CONFIG.world.fine);
  assert.equal(s.worldAfterDay(60, { overtime: true, fined: true }),
    60 + CONFIG.world.overtime + CONFIG.world.fine);
  assert.equal(s.worldAfterDay(60, {}), 60);
  assert.equal(s.worldAfterDay(5, { overtime: true }), 0, '不会掉到负数');
});

test('新闻分档和文案的五档对齐', () => {
  assert.deepEqual([100, 80, 79, 60, 59, 40, 39, 20, 19, 0].map(s.worldBand),
    ['80-100', '80-100', '60-79', '60-79', '40-59', '40-59', '20-39', '20-39', '0-19', '0-19']);
});
