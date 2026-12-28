// 按钮命中区的回归测试。
// 这个 bug 上线过：容器默认命中区的左上角压在原点上，按钮左半边点不动。
import test from 'node:test';
import assert from 'node:assert/strict';
import { inBox } from '../src/ui/Button.js';

const area = (w, h) => ({ x: -w / 2, y: -h / 2, width: w, height: h });

test('按钮中心可点', () => {
  assert.ok(inBox(area(420, 110), 0, 0));
});

test('按钮左半边和上半边都可点', () => {
  const a = area(420, 110);
  assert.ok(inBox(a, -200, 0), '左边缘内侧');
  assert.ok(inBox(a, 0, -50), '上边缘内侧');
  assert.ok(inBox(a, -200, -50), '左上角内侧');
});

test('按钮外面点不到', () => {
  const a = area(420, 110);
  assert.ok(!inBox(a, 240, 0), '右边缘外侧');
  assert.ok(!inBox(a, 0, 70), '下边缘外侧');
});
