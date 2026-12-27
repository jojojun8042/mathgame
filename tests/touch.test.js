const test = require('node:test'), assert = require('node:assert/strict');
const R = require('./load.js');
test('스틱을 끈 방향으로 조준한다', () => {
  assert.equal(R.stickAngle(40, 0, 1), 0);
  assert.equal(R.stickAngle(0, -40, 1), -Math.PI / 2);
});
test('스틱 가운데를 살짝 누르면 원래 조준을 지킨다', () => assert.equal(R.stickAngle(5, -6, 1.23), 1.23));
test('화면을 돌려서 보여줄 때는 손가락 방향도 같이 돌린다', () => {
  assert.deepEqual(R.turnBack(10, 3, false), [10, 3]);
  // 오른쪽으로 90도 돌린 화면에서는, 손가락을 아래로 내리면 게임에서는 오른쪽이다
  const [x, y] = R.turnBack(0, 10, true); assert.equal(x, 10); assert.equal(Math.abs(y), 0);
  // 손가락을 오른쪽으로 옮기면 게임에서는 위쪽이다
  const [a, b] = R.turnBack(10, 0, true); assert.equal(a, 0); assert.equal(b, -10);
});
