const test = require('node:test'), assert = require('node:assert/strict');
const R = require('./load.js');
const DT = 1 / 60, none = { left: false, right: false, jump: false, roll: false };
const run = (p, input, seconds, each) => { for (let t = 0; t < seconds; t += DT) { R.stepPlayer(p, { ...none, ...input }, DT); if (each) each(p); } return p; };
const at = (x, y) => Object.assign(R.newPlayer(), { x, y });
const S = (주어, 부사어, 목적어, 서술어) => ({ 주어, 부사어, 목적어, 서술어, 어미: '-다' });
const ground = R.ROOM && R.ROOM.ground, ruler = R.ROOM && R.ROOM.rulers[0], books = R.ROOM && R.ROOM.books;
const fly = (b, dummies) => { while (b.alive) { R.stepBullet(b, DT); const h = R.hitTargets(b, dummies); if (h) return h; } return []; };

test('떨어지면 바닥에 선다', () => { const p = run(at(100, 300), {}, 1.5); assert.equal(p.y, ground); assert.equal(p.onGround, true); });
test('오른쪽으로 걷는다', () => { const p = run(at(100, ground), { right: true }, 0.5); assert.ok(p.x > 220 && p.x < 270, String(p.x)); assert.equal(p.face, 1); });
test('왼쪽 끝에서 방 밖으로 나가지 않는다', () => { const p = run(at(60, ground), { left: true }, 2); assert.ok(p.x > 0 && p.x < 40, String(p.x)); });
test('점프하면 첫 번째 자 위에 올라설 수 있다', () => {
  const p = at(ruler.x + 60, ground); run(p, {}, 0.05); run(p, { jump: true }, 0.05); run(p, {}, 1.2);
  assert.equal(p.y, ruler.y);
});
test('공중에서는 다시 점프할 수 없다', () => {
  const p = at(100, ground); run(p, {}, 0.05); let top = p.y;
  run(p, { jump: true }, 0.5, q => { top = Math.min(top, q.y); });
  assert.ok(ground - top < 190, String(ground - top));
});
test('책 더미는 옆에서 통과할 수 없다', () => { const p = run(at(books.x - 80, ground), { right: true }, 1); assert.ok(p.x < books.x, String(p.x)); });
test('책 더미 위로 뛰어넘을 수 있다', () => {
  const p = at(books.x - 80, ground); run(p, {}, 0.05); run(p, { jump: true, right: true }, 0.05); run(p, { right: true }, 0.9);
  assert.ok(p.x > books.x + books.w, String(p.x));
});
test('구르기는 걷기보다 빠르고 저절로 끝난다', () => {
  const p = at(100, ground); run(p, {}, 0.05); run(p, { roll: true }, DT); assert.ok(p.roll > 0);
  run(p, {}, 0.3); assert.ok(p.x - 100 > 0.3 * 300 * 1.4, String(p.x)); run(p, {}, 0.3); assert.ok(p.roll <= 0);
});
test('구르기 키를 누르고 있어도 바로 다시 구르지 않는다', () => {
  const p = at(100, ground); run(p, {}, 0.05); run(p, { roll: true }, 0.45); assert.ok(p.roll <= 0); assert.ok(p.rollWait > 0);
});
test('곧장은 직선, 출렁출렁은 물결로 움직인다', () => {
  for (const d of [0, 75, 200, 999]) assert.equal(R.pathOffset('곧장', d), 0);
  assert.equal(R.pathOffset(null, 120), 0);
  const w = [0, 75, 150, 225, 300].map(d => Math.round(R.pathOffset('출렁출렁', d)));
  assert.deepEqual(w.map(Math.abs), [0, 42, 0, 42, 0]); assert.equal(w[1], -w[3]);
});
test('곧장 쏘면 책에 막히고, 출렁출렁 쏘면 책을 넘어 허수아비에 맞는다', () => {
  const shoot = (adverb, x) => fly(R.newBullet(S('별', adverb, '적', '찌르다'), x, ground - 44, 0), R.newDummies());
  const spots = Array.from({ length: 60 }, (_, i) => books.x - 340 + i * 5);
  assert.equal(spots.filter(x => shoot('곧장', x).length).length, 0);
  assert.ok(spots.filter(x => shoot('출렁출렁', x).length).length >= 3);
});
test('찌르다는 하나만, 터지다는 옆에 있는 허수아비까지 맞힌다', () => {
  const [, b] = R.newDummies();
  const hit = (s) => fly(R.newBullet(s, b.x - 200, b.y - 60, 0), R.newDummies());
  const one = hit(S('별', '곧장', '적', '찌르다')), both = hit(S('별', '곧장', null, '터지다'));
  assert.deepEqual(one.map(h => [h.dummy.id, h.damage]), [[b.id, 15]]);
  assert.equal(both.length, 2); assert.ok(both.every(h => h.damage === 9));
});
test('화면 밖으로 나간 탄알은 사라진다', () => {
  const b = R.newBullet(S('별', '곧장', '적', '찌르다'), 100, 300, -Math.PI / 2);
  for (let i = 0; i < 300; i++) R.stepBullet(b, DT); assert.equal(b.alive, false);
});
