const test = require('node:test'), assert = require('node:assert/strict'), eq = assert.deepEqual;
const R = require('./load.js');
test('방은 다섯 개이고 마지막에 적분 교수가 나온다', () => {
  eq(R.ROOMS.length, 6); assert.ok(R.ROOMS.slice(0, 5).every(r => r.waves.flat().every(e => e[0] !== 'boss'))); assert.ok(R.ROOMS[5].waves.flat().some(e => e[0] === 'boss'));
});
test('적은 모두 방 안의 발판이나 바닥 위에서 나온다', () => {
  for (const r of R.ROOMS) for (const [, x, y = r.ground] of r.waves.flat()) assert.ok(x > 60 && x < 1220 && (y === r.ground || r.rulers.some(k => k.y === y && x > k.x && x < k.x + k.w)), `${x},${y}`);
});
test('책장은 아직 없는 서로 다른 카드 3장을 준다', () => {
  for (let i = 0; i < 200; i++) { const c = R.offerCards(R.START_CARDS, 0, 0, Math.random); eq(c.length, 3); eq(new Set(c).size, 3); assert.ok(c.every(id => !R.START_CARDS.includes(id))); }
});
test('겹문장 어미는 세 번째 방부터 나온다', () => {
  const seen = room => { const s = new Set(); for (let i = 0; i < 600; i++) R.offerCards(R.START_CARDS, room, 0, Math.random).forEach(c => s.add(c)); return s.has('-고') || s.has('-는'); }; eq([seen(0), seen(1), seen(2)], [false, false, true]);
});
test('다음 방에 필요한 카드가 하나는 꼭 나온다', () => {
  for (let i = 0; i < 100; i++) { assert.ok(R.offerCards(R.START_CARDS, 0, 0, Math.random).includes('수많은')); assert.ok(R.offerCards(R.START_CARDS, 1, 0, Math.random).some(c => ['방패', '우수수'].includes(c))); }
});
test('원고지를 모으면 잠긴 카드가 열린다', () => {
  const first = Object.entries(R.UNLOCKS).sort((a, b) => a[1] - b[1])[0]; assert.ok(!R.openCards(0).includes(first[0])); assert.ok(R.openCards(first[1]).includes(first[0])); eq(R.openCards(999).length, 30);
  for (let i = 0; i < 300; i++) assert.ok(!R.offerCards(R.START_CARDS, 4, 0, Math.random).includes(first[0]));
});
test('카드가 다 떨어져도 책장이 고장 나지 않는다', () => eq(R.offerCards(R.openCards(999), 4, 999, Math.random), []));
test('스틱과 돌린 화면', () => {
  eq(R.stickAngle(40, 0, 1), 0); eq(R.stickAngle(5, -6, 1.23), 1.23); eq(R.turnBack(10, 3, false), [10, 3]); eq(R.turnBack(10, 0, true).map(n => n + 0), [0, -10]);
});
