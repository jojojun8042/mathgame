const test = require('node:test'), assert = require('node:assert/strict'), eq = assert.deepEqual;
const R = require('./load.js');
const DT = 1 / 60, off = { left: false, right: false, jump: false, roll: false };
const flat = { w: 1280, h: 720, ground: 610, rulers: [], books: null };
const S = (글, 어미 = '-다') => R.sentence(R.clause(글), 어미);
const star = { 주어: '별', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' };
const foe = (type, x, y = 610, more = {}) => Object.assign(R.newEnemy(type, x, y), { still: true }, more);
// 탄알이 다 사라질 때까지 날려 보고, 맞은 기록을 돌려준다
function shoot(s, enemies, { x = 200, y = 560, angle = 0, aimX = 700, room = flat, shots = [], rnd = () => .5 } = {}) {
  let bullets = R.newVolley(s, x, y, { angle, x: aimX, y }, rnd); const log = []; let heal = 0;
  for (let i = 0; i < 400 && bullets.length; i++) {
    for (const b of bullets) { R.stepBullet(b, DT, room); for (const h of R.strike(b, enemies, shots, room)) { log.push(h); heal += h.heal || 0; } }
    bullets = bullets.filter(b => b.alive);
  }
  return { log, heal, total: log.reduce((n, h) => n + h.damage, 0) };
}
const walkRun = (p, input, sec, room) => { for (let t = 0; t < sec; t += DT) R.stepHero(p, { ...off, ...input }, DT, room); return p; };

test('주인공: 걷기, 점프, 착지, 벽', () => {
  const room = R.PRACTICE, p = Object.assign(R.newHero(), { x: 100 });
  walkRun(p, {}, .05, room); walkRun(p, { right: true }, .5, room); assert.ok(p.x > 230 && p.x < 270); assert.equal(p.y, room.ground);
  Object.assign(p, { x: room.rulers[0].x + 60 }); walkRun(p, { jump: true }, .05, room); walkRun(p, {}, 1.2, room); assert.equal(p.y, room.rulers[0].y);
  Object.assign(p, { x: room.books.x - 80, y: room.ground }); walkRun(p, { right: true }, 1, room); assert.ok(p.x < room.books.x);
  Object.assign(p, { x: 60 }); walkRun(p, { left: true }, 2, room); assert.ok(p.x > 0);
});
test('주인공: 구르기는 빠르고 끝나면 쉬어야 한다', () => {
  const p = Object.assign(R.newHero(), { x: 100 }); walkRun(p, {}, .05, flat); walkRun(p, { roll: true }, .3, flat); assert.ok(p.x > 100 + 126); walkRun(p, { roll: true }, .15, flat); assert.ok(p.roll <= 0 && p.rollWait > 0);
});
test('부서진 책은 막지 않는다', () => {
  const room = { ...R.PRACTICE, books: null }, p = Object.assign(R.newHero(), { x: 800 }); walkRun(p, { right: true }, .6, room); assert.ok(p.x > 950);
});
test('부사어마다 길이 다르다', () => {
  const at = (부사어, d) => { const [b] = R.newVolley(S({ ...star, 부사어 }), 200, 400, { angle: 0, x: 700, y: 400 }, () => .5); b.d = d; const p = R.bulletSpot(b); return [Math.round(p.x), Math.round(p.y)]; };
  eq(at('곧장', 300), [500, 400]); eq(at('출렁출렁', 75), [275, 366]); eq(at('출렁출렁', 225), [425, 434]);
  eq(at('오락가락', 520), [720, 400]); eq(at('오락가락', 1040), [200, 400]);
  eq(at('우수수', 330), [700, 300]);
  const ys = [0, 60, 120, 180, 240].map(d => at('빙글빙글', d)[1]); assert.ok(Math.min(...ys) < 330 && Math.max(...ys) <= 401);
});
test('찌르다는 하나만, 터지다는 주변까지 맞힌다', () => {
  eq(shoot(S(star), [foe('plus', 600), foe('plus', 690)]).log.map(h => h.damage), [15]);
  const r = shoot(S({ 주어: '별', 부사어: '곧장', 서술어: '터지다' }), [foe('plus', 600), foe('plus', 690)]); eq(r.log.map(h => h.damage), [9, 9]);
});
test('제곱근 졸병은 센 한 발보다 약한 여러 발에 약하다', () => {
  const strong = shoot(S({ ...star, 관형어: '거대한', 주어: '칼날' }), [foe('root', 600)]).total, many = shoot(S({ ...star, 관형어: '수많은' }), [foe('root', 420)]).total;
  assert.ok(Math.abs(strong - Math.sqrt(32.4)) < .01, String(strong)); assert.ok(Math.abs(many - 9) < .01, String(many));
});
test('절댓값 방패병은 옆에서 막고 위에서는 맞는다', () => {
  assert.equal(shoot(S(star), [foe('abs', 600)]).total, 0);
  assert.ok(shoot(S({ ...star, 부사어: '우수수' }), [foe('abs', 700)]).total > 0);
});
test("'방패를'은 방패와 책을 부순다", () => {
  const e = foe('abs', 600); shoot(S({ ...star, 목적어: '방패' }), [e]); assert.equal(e.shield, false); assert.ok(shoot(S(star), [e]).total > 0);
  const room = { ...R.PRACTICE }; shoot(S({ ...star, 목적어: '방패' }), [], { x: 700, y: 580, room }); assert.equal(room.books, null);
});
test("'빈틈을'은 보스에게 세고 졸병에게 약하다", () => {
  const s = S({ ...star, 목적어: '빈틈' }); assert.equal(shoot(s, [foe('boss', 700)]).total, 22.5); assert.equal(shoot(s, [foe('plus', 700)]).total, 12);
});
test("'시간을'은 적의 탄알에만 통한다", () => {
  const run = 서술어 => { const shots = [{ x: 500, y: 560, vx: -100, vy: 0, alive: true }]; const r = shoot(S({ ...star, 목적어: '시간', 서술어 }), [foe('plus', 700)], { shots }); return [r.total, shots[0], r.heal]; };
  let [t, shot] = run('찌르다'); assert.equal(t, 0); assert.equal(shot.alive, false);
  [t, shot] = run('얼리다'); assert.ok(shot.alive && Math.abs(shot.vx) < 60);
  assert.ok(run('훔치다')[2] > 0);
});
test('고양이는 튕기고, 칼날은 뚫고, 그림자는 벽을 지난다', () => {
  assert.ok(shoot(S({ ...star, 주어: '고양이' }), [foe('plus', 300)], { x: 900, angle: 0 }).log.length === 1);
  assert.equal(shoot(S({ ...star, 주어: '칼날' }), [foe('plus', 500), foe('plus', 700), foe('plus', 900)]).log.length, 2);
  const behind = () => [foe('plus', 1130)]; assert.equal(shoot(S(star), behind(), { x: 700, y: 580, room: { ...R.PRACTICE } }).log.length, 0); assert.equal(shoot(S({ ...star, 주어: '그림자' }), behind(), { x: 700, y: 580, room: { ...R.PRACTICE } }).log.length, 1);
});
test('얼리다는 느리게, 빛나다는 눈부시게, 뜨거운은 불을 붙인다', () => {
  const a = foe('plus', 600), b = foe('plus', 600), c = foe('plus', 600);
  shoot(S({ ...star, 서술어: '얼리다' }), [a]); assert.ok(a.slow > 1); shoot(S({ 주어: '별', 서술어: '빛나다' }), [b]); assert.ok(b.blind > 1);
  shoot(S({ ...star, 관형어: '뜨거운' }), [c]); const hp = c.hp; for (let i = 0; i < 150; i++) R.stepEnemies([c], R.newHero(), DT, flat, [], () => .5); assert.ok(Math.abs(hp - c.hp - 18 * .3) < .2, String(hp - c.hp));
});
test('훔치다는 준 피해의 5%만큼 회복한다', () => assert.ok(Math.abs(shoot(S({ ...star, 서술어: '훔치다' }), [foe('plus', 600)]).heal - .5) < 1e-9));
test('되다는 날아가다 보어로 변하고 두 피해를 더한다', () => {
  const s = S({ 주어: '고양이', 보어: '파도', 서술어: '되다' }), [b] = R.newVolley(s, 100, 300, { angle: 0, x: 0, y: 0 }, () => .5); assert.equal(b.word, '고양이');
  for (let i = 0; i < 60; i++) R.stepBullet(b, DT, flat); assert.equal(b.word, '파도'); assert.ok(Math.abs(shoot(s, [foe('plus', 700)]).total - 17.6) < .01);
});
test('삼다는 졸병을 내 편으로 만들지만 보스에게는 안 통한다', () => {
  const s = S({ ...star, 필수부사어: '고양이', 서술어: '삼다' }), e = foe('plus', 600), boss = foe('boss', 600); shoot(s, [e]); shoot(s, [boss]); eq([e.ally > 4, e.allyAs, boss.ally > 0], [true, '고양이', false]);
});
test('겹문장: -고는 둘 다 쏘고, -는은 함께 맞힌다', () => {
  const wave = R.clause({ ...star, 주어: '파도' }), burst = R.clause({ 주어: '별', 부사어: '빙글빙글', 서술어: '터지다' });
  assert.equal(R.newVolley(R.sentence(wave, '-다', '-고', burst), 0, 0, { angle: 0, x: 0, y: 0 }, () => .5).length, 2);
  const r = shoot(R.sentence(wave, '-다', '-는', burst), [foe('plus', 600)]); assert.ok(Math.abs(r.total - 25.5) < .01, String(r.total));
});
test('영원한은 두 배 멀리 간다', () => {
  const far = 관형어 => { const [b] = R.newVolley(S({ ...star, 관형어 }), 0, 300, { angle: 0, x: 0, y: 0 }, () => .5); return b.range; }; assert.equal(far('영원한'), far(null) * 2);
});
test('덧셈 졸병 둘이 닿으면 하나로 합쳐진다', () => {
  const list = [foe('plus', 600), foe('plus', 630)]; R.stepEnemies(list, R.newHero(), DT, flat, [], () => .5); const live = list.filter(e => e.hp > 0 && !e.gone); assert.equal(live.length, 1); assert.equal(live[0].hp, 80);
});
test('졸병은 주인공 쪽으로 걷고, 제곱근 졸병은 쏜다', () => {
  const p = Object.assign(R.newHero(), { x: 200 }), e = R.newEnemy('plus', 800, 610); for (let i = 0; i < 60; i++) R.stepEnemies([e], p, DT, flat, [], () => .5); assert.ok(e.x < 760);
  const shots = [], r = R.newEnemy('root', 800, 610); for (let i = 0; i < 240; i++) R.stepEnemies([r], p, DT, flat, shots, () => .5); assert.ok(shots.length >= 1 && shots[0].vx < 0);
});
test('적의 탄알은 움직이고 벽에 닿으면 사라진다', () => {
  const s = [{ x: 100, y: 300, vx: -300, vy: 0, alive: true }]; for (let i = 0; i < 60; i++) R.moveShots(s, DT, flat); assert.equal(s[0].alive, false);
});
test('적분 교수의 곡선: 아래에 있으면 위험하고, 곡선이 없는 곳과 높은 곳은 안전하다', () => {
  const curve = { height: 200, width: 640, shift: 0 }; assert.equal(Math.round(R.curveHeight(160, curve)), 200); assert.equal(R.curveHeight(480, curve), 0);
  const at = (x, y) => R.underCurve({ x, y }, curve, flat); eq([at(160, 610), at(480, 610), at(160, 400)], [true, false, false]);
});
test('적분 교수는 곡선을 그리고 넓이를 채운다', () => {
  const p = Object.assign(R.newHero(), { x: 300 }), b = R.newEnemy('boss', 1000, 610), seen = new Set(), shots = []; for (let i = 0; i < 60 * 20; i++) { R.stepEnemies([b], p, DT, flat, shots, Math.random); seen.add(b.phase); } assert.ok(seen.has('draw') && seen.has('fill') && seen.has('shoot'), [...seen].join()); assert.ok(shots.length > 3);
});
test('주인공: 닿으면 다치고, 맞은 직후와 구르는 동안은 안전하다', () => {
  const p = Object.assign(R.newHero(), { x: 600 }), e = foe('plus', 610);
  assert.equal(R.hurtHero(p, [e], [], flat), 20); assert.equal(p.hp, 80); assert.equal(R.hurtHero(p, [e], [], flat), 0);
  p.safe = 0; p.roll = .2; assert.equal(R.hurtHero(p, [e], [], flat), 0); p.roll = 0; e.ally = 3; assert.equal(R.hurtHero(p, [e], [], flat), 0);
});
test('주인공: 적의 탄알에 맞으면 10, 넓이에 닿으면 20을 잃는다', () => {
  const p = Object.assign(R.newHero(), { x: 160 }), s = { x: 165, y: 570, alive: true }; assert.equal(R.hurtHero(p, [], [s], flat), 10); assert.equal(s.alive, false);
  p.safe = 0; const b = foe('boss', 1000, 610, { phase: 'draw', curve: { height: 200, width: 640, shift: 0 } }); assert.equal(R.hurtHero(p, [b], [], flat), 0); b.phase = 'fill'; assert.equal(R.hurtHero(p, [b], [], flat), 20);
});
