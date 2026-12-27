// 휴대폰 조작의 계산: 스틱, 조준 도움, 버튼 자리
const test = require('node:test'), assert = require('node:assert/strict'), eq = assert.deepEqual;
const R = require('./load.js');
const none = { left: false, right: false, jump: false, roll: false }, room = R.PRACTICE;
const foe = (x, y = 610, more = {}) => Object.assign(R.newEnemy('plus', x, y), more);

test('왼쪽 스틱: 옆으로 밀면 걷고, 조금만 움직이면 그대로 있는다', () => {
  eq(R.stickMoves(30, 4, true), { ...none, right: true }); eq(R.stickMoves(-30, 4, true), { ...none, left: true }); eq(R.stickMoves(6, 5, true), none);
});
test('왼쪽 스틱: 위로 밀면 점프, 아래로 밀면 구르기', () => {
  eq(R.stickMoves(0, -45, true), { ...none, jump: true }); eq(R.stickMoves(30, -45, true), { ...none, right: true, jump: true }); eq(R.stickMoves(0, 48, true), { ...none, roll: true }); eq(R.stickMoves(30, 48, true), { ...none, right: true, roll: true });
  eq(R.stickMoves(50, -20, true), { ...none, right: true });
});
test('왼쪽 스틱: 설정에서 끄면 위아래로 밀어도 점프하지 않는다', () => { eq(R.stickMoves(0, -60, false), none); eq(R.stickMoves(0, 60, false), none); });

test('조준 도움: 끌지 않고 누르면 가장 가까운 적을 겨눈다', () => {
  const from = { x: 600, y: 570 }, near = foe(400), far = foe(1100), a = R.helpAim(null, from, [far, near], room);
  assert.ok(Math.abs(Math.abs(a.angle) - Math.PI) < .1); assert.ok(Math.abs(a.far - 200) < 5);
});
test('조준 도움: 끌면 그쪽에 가까운 적으로 살짝 맞춰 준다', () => {
  const from = { x: 200, y: 570 }, e = foe(600), real = Math.atan2(570 - 570, 400), a = R.helpAim(.2, from, [e], room);
  assert.ok(Math.abs(a.angle - real) < .02, a.angle); eq(R.helpAim(-1.2, from, [e], room).angle, -1.2);
});
test('조준 도움: 전과했거나 내 편이거나 아직 나오는 중인 적은 겨누지 않는다', () => {
  const from = { x: 200, y: 570 }; eq(R.helpAim(null, from, [foe(400, 610, { gone: true }), foe(400, 610, { ally: 3 }), foe(400, 610, { wait: .5 })], room), null); eq(R.helpAim(.1, from, [foe(400, 610, { gone: true })], room).angle, .1);
});
test('조준 도움: 벽에 가린 적보다 바로 보이는 적을 먼저 겨눈다', () => {
  const from = { x: 760, y: 590 }, hidden = foe(1000), open = foe(300), a = R.helpAim(null, from, [hidden, open], { ...room, books: { x: 880, y: 500, w: 40, h: 110 } }); assert.ok(Math.abs(a.angle) > 2);
});

const SIZES = [[844, 390], [844, 340], [915, 360], [800, 312], [740, 300], [667, 331], [1180, 820]];
const box = s => [s.x - s.w / 2, s.y - s.h / 2, s.x + s.w / 2, s.y + s.h / 2], hit = (a, b) => a[0] < b[2] - .5 && a[2] > b[0] + .5 && a[1] < b[3] - .5 && a[3] > b[1] + .5;
test('버튼 자리: 어떤 크기에서도 화면 안에 있고 서로 겹치지 않는다', () => {
  for (const [w, h] of SIZES) for (const size of [.8, 1, 1.2, 1.4]) {
    const s = Object.entries(R.buttonSpots(w, h, size, {})); eq(s.length, 7);
    for (const [name, b] of s) { const [l, t, r, d] = box(b); assert.ok(l >= 0 && t >= 0 && r <= w && d <= h, `${w}x${h} ${size} ${name}`); }
    s.forEach(([n, a], i) => s.slice(i + 1).forEach(([m, b]) => assert.ok(!hit(box(a), box(b)), `${w}x${h} ${size} ${n}-${m}`)));
    const top = [[0, 0, 100, 54], [w - 100, 0, w, 50]]; for (const [n, b] of s) for (const t of top) assert.ok(!hit(box(b), t), `${w}x${h} ${size} ${n}이 위쪽 정보를 가려요`);
  }
});
test('버튼 자리: 기본 크기의 버튼은 손가락으로 누르기 쉬운 44px보다 크다', () => { for (const [w, h] of SIZES) for (const [n, b] of Object.entries(R.buttonSpots(w, h, 1, {}))) assert.ok(b.h >= 44 && b.w >= (n === 'skill' || n === 'call' ? 38 : 44), `${w}x${h} ${n} ${b.w}x${b.h}`); });
test('버튼 자리: 크기를 키우면 커지고, 옮긴 자리는 화면이 바뀌어도 비율로 지킨다', () => {
  assert.ok(R.buttonSpots(844, 390, 1.4, {}).jump.h > R.buttonSpots(844, 390, 1, {}).jump.h);
  const s = R.buttonSpots(800, 400, 1, { jump: { x: .5, y: .5 } }).jump; eq([s.x, s.y], [400, 200]); const t = R.buttonSpots(800, 400, 1, { jump: { x: 1, y: 1 } }).jump; assert.ok(t.x + t.w / 2 <= 800 && t.y + t.h / 2 <= 400);
});
test('돌린 화면에서도 손가락 자리를 바르게 읽는다', () => { eq(R.playPoint(100, 30, false, 390), [100, 30]); eq(R.playPoint(380, 200, true, 390), [200, 10]); });
