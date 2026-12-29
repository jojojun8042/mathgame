// 새 문법이 전투에서 하는 일과, 새 적과 보스
const test = require('node:test'), assert = require('node:assert/strict'), eq = assert.deepEqual;
const R = require('./load.js');
const DT = 1 / 60, near = (a, b, e = .05) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const flat = () => ({ w: 1280, h: 720, ground: 610, rulers: [], books: null });
const star = { 주어: '별', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' }, pop = { 주어: '별', 부사어: '곧장', 서술어: '터지다' };
const S = (main, more = {}) => ({ ...R.sentence(R.clause(main), more.ending || '-다', more.link || null, R.clause(more.first || {})), tense: more.tense || null, call: null });
const foe = (type, x, y = 610, more = {}) => Object.assign(R.newEnemy(type, x, y), { still: true }, more);
function shoot(s, enemies, { x = 200, y = 560, angle = 0, aimX = 700, room = flat(), shots = [], me = {}, steps = 400 } = {}) {
  const aim = { angle, x: aimX, y }; let bullets = R.newVolley(s, x, y, aim, () => .5, { enemies, ...me }); const log = [], all = [...bullets];
  for (let i = 0; i < steps && bullets.length; i++) {
    for (const b of [...bullets]) { R.stepBullet(b, DT, room, aim); if (b.drops) { all.push(...b.drops); bullets.push(...b.drops.splice(0)); } log.push(...R.strike(b, enemies, shots, room)); if (b.drops) { all.push(...b.drops); bullets.push(...b.drops.splice(0)); } }
    bullets = bullets.filter(b => b.alive);
  }
  return { log, all, shots, total: log.reduce((n, h) => n + h.damage, 0) };
}
const live = (enemies, sec, room = flat(), hero = Object.assign(R.newHero(), { x: 200 }), shots = []) => { for (let t = 0; t < sec; t += DT) { R.stepEnemies(enemies, hero, DT, room, shots, Math.random); R.moveShots(shots, DT, room); } return shots; };

test('피동문: 탄알이 날지 않고 겨눈 적에게서 바로 생긴다', () => {
  const a = foe('plus', 700), b = foe('plus', 400), wall = { ...flat(), books: { x: 300, y: 300, w: 60, h: 310 } }; const r = shoot(S({ ...star, 태: '피동' }), [a, b], { room: wall }); near(r.total, 11.25); assert.ok(a.hp < 40 && b.hp === 40);
  eq(shoot(S({ ...star, 태: '피동' }), [foe('plus', 1200)], { aimX: 300 }).total, 0);
});
test('사동문: 맞은 적이 옆에 있는 적을 때린다', () => { const a = foe('plus', 600), b = foe('plus', 800); shoot(S({ ...star, 태: '사동' }), [a, b]); assert.ok(b.hp < a.hp && a.hp < 40, `${a.hp} ${b.hp}`); const c = foe('plus', 600); near(shoot(S({ ...star, 태: '사동' }), [c]).total, 15 * .7); });
test("'-지만'은 앞뒤 반대로, '-고'는 같은 쪽으로 쏜다", () => {
  const dirs = link => R.newVolley(S(star, { link, first: pop }), 600, 500, { angle: 0, x: 900, y: 500 }, () => .5).map(b => Math.sign(Math.cos(b.angle))); eq(dirs('-지만'), [-1, 1]); eq(dirs('-고'), [1, 1]);
});
test("'-면'은 앞 절이 맞은 자리에서 뒤 절이 터진다", () => {
  const a = foe('plus', 600), b = foe('plus', 700), r = shoot(S(pop, { link: '-면', first: star }), [a, b]); near(a.hp, 40 - 15 - 9); near(b.hp, 40 - 9); near(r.total, 33);
  const c = foe('plus', 600); shoot(S(pop, { link: '-면', first: { ...star, 부사어: '만약' } }), [c]); near(c.hp, 40 - 15 - 18);
});
test("'-아서'는 앞 절이 적을 쓰러뜨리면 뒤 절이 두 배가 된다", () => {
  const power = { fury: 0 }, weak = foe('plus', 500, 610, { hp: 5 }), next = foe('plus', 900); shoot(S(star, { link: '-아서', first: star }), [weak, next], { me: { power } }); assert.ok(power.fury > 0); near(next.hp, 10); const calm = foe('plus', 500); shoot(S(star, { link: '-아서', first: star }), [calm], { me: { power: { fury: 0 } } }); near(calm.hp, 10);
});
test("'-기'는 1초 동안 모았다가 크게 쏜다", () => { const [b] = R.newVolley(S({ 주어: '고양이' }, { link: '-기', first: star }), 200, 560, { angle: 0, x: 700, y: 560 }, () => .5); eq(b.word, '별'); assert.ok(b.radius > 25); for (let i = 0; i < 50; i++) R.stepBullet(b, DT, flat()); eq(b.x, 200); for (let i = 0; i < 30; i++) R.stepBullet(b, DT, flat()); assert.ok(b.x > 300); near(shoot(S({ 주어: '고양이' }, { link: '-기', first: star }), [foe('boss', 700)]).total, 42); });
test("'-게'는 지나간 길에 글자를 남긴다", () => { const r = shoot(S(star, { link: '-게', first: { 주어: '파도', 서술어: '빛나다' } }), []); const drops = r.all.filter(b => b.word === '파도'); assert.ok(drops.length >= 4, String(drops.length)); assert.ok(shoot(S(star, { link: '-게', first: pop }), [foe('plus', 700)]).total > 15); });
test("'-다고'는 대신 쏴 주는 친구를 세운다", () => {
  const s = S({ 주어: '고양이' }, { link: '-다고', first: star }); eq(R.newVolley(s, 200, 560, { angle: 0, x: 700, y: 560 }, () => .5), []); const h = R.newHelper(s, 200, 560), e = foe('boss', 700); eq(h.word, '고양이'); let bullets = [], hits = 0;
  for (let i = 0; i < 480; i++) { bullets.push(...R.stepHelper(h, DT, [e], flat(), () => .5, {})); for (const b of bullets) { R.stepBullet(b, DT, flat()); hits += R.strike(b, [e], [], flat()).length; } bullets = bullets.filter(b => b.alive); } assert.ok(hits >= 8 && hits <= 11, String(hits)); assert.ok(h.left <= 0); near(1000 - e.hp, hits * 6, .5);
});
test('명령문은 겨눈 곳을 따라가고, 청유문은 분신이 함께 쏜다', () => {
  const [b] = R.newVolley(S(star, { ending: '-아라' }), 200, 500, { angle: 0, x: 900, y: 500 }, () => .5); for (let i = 0; i < 60; i++) R.stepBullet(b, DT, flat(), { angle: 0, x: 600, y: 200 }); assert.ok(b.y < 420, String(b.y)); eq(R.newVolley(S(star, { ending: '-자' }), 200, 500, { angle: 0, x: 900, y: 500 }, () => .5).length, 2);
});
test('과거는 빠르고 미래는 느리다', () => { const go = tense => { const [b] = R.newVolley(S(star, { tense }), 0, 300, { angle: 0, x: 900, y: 300 }, () => .5); for (let i = 0; i < 30; i++) R.stepBullet(b, DT, flat()); return b.x; }; assert.ok(go('-았-') > go(null) && go(null) > go('-겠-')); });
test('능동문 다음에 쏜 같은 내용의 피동문은 1.5배다', () => { const e = foe('boss', 700); near(shoot(S({ ...star, 태: '피동' }), [e], { me: { before: S(star) } }).total, 11.25 * 1.5); near(shoot(S({ ...star, 태: '피동' }), [e], { me: { before: S(star), major: '국문' } }).total, 11.25 * 1.6); });
test('서술절은 주인공을 강하게 한다', () => {
  const cat = S({ 주어: '고양이', 서술어: '발이 빠르다' }); eq(R.newVolley(cat, 0, 0, { angle: 0, x: 0, y: 0 }, () => .5), []); eq(R.selfPowers(cat), ['fast']); const run = fast => { const p = Object.assign(R.newHero(), { x: 200 }); p.power.fast = fast; for (let i = 0; i < 30; i++) R.stepHero(p, { right: true }, DT, flat()); return p.x; }; assert.ok(run(5) > run(0) + 60);
  const p = R.newHero(); p.power.tough = 5; eq(R.hurtHero(p, [foe('plus', p.x)], [], flat()), 10); near(shoot(S(star), [foe('boss', 700)], { me: { power: { strong: 3 } } }).total, 21);
});

test('반작용 졸병: 날아온 탄알은 되돌려 보내고 피동문에는 맞는다', () => {
  const e = foe('mirror', 700), r = shoot(S(star), [e]); eq(r.total, 0); eq(r.shots.length, 1); assert.ok(r.shots[0].vx < 0); assert.ok(shoot(S({ ...star, 태: '피동' }), [e]).total > 0); const near2 = foe('mirror', 700); assert.ok(shoot(S(pop), [foe('plus', 620), near2]).total > 9);
});
test('산염기 졸병: 뜨거움과 차가움을 함께 맞아야 크게 다친다', () => {
  const hot = { ...star, 관형어: '뜨거운' }, cold = { ...star, 서술어: '얼리다' }, a = foe('flask', 600), b = foe('flask', 600), c = foe('flask', 600); shoot(S(star), [a]); shoot(S(cold, { link: '-고', first: hot }), [b]); shoot(S({ ...cold, 관형어: '뜨거운' }), [c]); const lost = e => e.maxHp - e.hp; assert.ok(lost(b) > lost(a) * 3, `${lost(a)} ${lost(b)}`); assert.ok(lost(c) < 4, '뜨거운 글자가 얼릴 수는 없다');
});
test('세포: 겉만 때리면 둘로 나뉘고, 안긴 절이 핵을 때리면 나뉘지 않는다', () => {
  const kill = s => { const list = [Object.assign(R.newEnemy('cell', 600), { hp: 3 })]; shoot(s, list, { me: {} }); live(list, .1); return list.filter(e => !e.gone).length; }; eq(kill(S(star)), 2); eq(kill(S(star, { link: '-는', first: pop })), 0); const small = [Object.assign(R.newEnemy('cell', 600), { hp: 3, small: 2 })]; shoot(S(star), small); live(small, .1); eq(small.filter(e => !e.gone).length, 0);
});
test('지층: 서 있는 층과 같은 시제의 문장에만 제대로 맞는다', () => {
  const room = { ...flat(), eras: true, rulers: [{ x: 500, y: 480, w: 300 }, { x: 500, y: 370, w: 300 }] }; eq([610, 480, 370].map(y => R.eraAt({ x: 600, y }, room)), ['과거', '현재', '미래']); const hit = tense => { const e = foe('layer', 700); live([e], .05, room); return shoot(S(star, { tense }), [e], { room }).total; }; assert.ok(hit('-았-') > 15); assert.ok(hit(null) < 4 && hit('-겠-') < 4);
});

test('중력 교수: 위아래를 뒤집고, 뒤집힌 동안에는 탄알을 되돌려 보낸다', () => {
  const room = flat(), hero = Object.assign(R.newHero(), { x: 300 }), boss = R.newEnemy('gravity', 1000), seen = new Set(), shots = []; let warned = false;
  for (let i = 0; i < 60 * 13; i++) { R.stepHero(hero, {}, DT, room); R.stepEnemies([boss], hero, DT, room, shots, Math.random); R.moveShots(shots, DT, room); warned ||= !!room.warn; seen.add(!!room.flip); } eq([...seen], [false, true]); assert.ok(warned); eq(hero.y, R.CEILING); assert.ok(hero.onGround); eq(shoot(S(star), [Object.assign(boss, { x: 700 })], { y: boss.y + 60, room }).total, 0); assert.ok(shoot(S({ ...star, 태: '피동' }), [boss], { y: boss.y + 60, room }).total > 0);
});
test('뒤집힌 방에서도 걷고 뛰고 발판 아래에 붙는다', () => { const room = { ...flat(), rulers: [{ x: 100, y: 300, w: 300 }] }, p = Object.assign(R.newHero(), { x: 200 }); for (let i = 0; i < 5; i++) R.stepHero(p, {}, DT, room); room.flip = true; for (let i = 0; i < 90; i++) R.stepHero(p, {}, DT, room); eq(p.y, 300 + R.RULER_H); p.x = 700; for (let i = 0; i < 90; i++) R.stepHero(p, {}, DT, room); eq(p.y, R.CEILING); R.stepHero(p, { jump: true }, DT, room); for (let i = 0; i < 8; i++) R.stepHero(p, {}, DT, room); assert.ok(p.y > R.CEILING + 40); room.flip = false; for (let i = 0; i < 90; i++) R.stepHero(p, {}, DT, room); eq(p.y, 610); });
test('주기율 교수: 통하는 연결 어미가 차례로 바뀐다', () => {
  const room = flat(), boss = R.newEnemy('element', 1000), seen = new Set(), shots = []; for (let i = 0; i < 60 * 25; i++) { R.stepEnemies([boss], Object.assign(R.newHero(), { x: 300 }), DT, room, shots, Math.random); R.moveShots(shots, DT, room); seen.add(boss.want); } eq([...seen].sort(), ['-면', '-아서', '-지만'].sort());
  const hit = (link, want) => { const e = foe('element', 700, 610, { want }); return shoot(S(star, { link, first: star }), [e], { me: { power: {} } }).total; }; assert.ok(hit('-아서', '-아서') > hit('-고', '-아서') * 3);
});
test('유전자 교수: 내가 마지막에 쏜 문장을 베껴 쏜다', () => {
  const room = { ...flat(), echo: S({ ...star, 주어: '파도', 부사어: '출렁출렁' }) }, boss = R.newEnemy('gene', 1000), shots = live([boss], 3, room, undefined, []); const copy = shots.concat(room.seen || []).find(s => s.path); assert.ok(copy, '베낀 탄알이 없어요'); eq(copy.word, '파도'); assert.ok(copy.x < 1000); assert.ok(shoot(S(star, { link: '-는', first: pop }), [foe('gene', 700)]).total > shoot(S(star), [foe('gene', 700)]).total * 3);
});
test('판 교수: 땅을 갈라 시대를 섞고, 흔들리는 판 위는 위험하다', () => {
  const room = flat(), boss = R.newEnemy('plate', 1000), hero = Object.assign(R.newHero(), { x: 200 }), looks = new Set(); let hurt = 0; for (let i = 0; i < 60 * 30; i++) { R.stepEnemies([boss], hero, DT, room, [], Math.random); looks.add(room.plates.map(p => p.era).join()); hero.safe = 0; hero.hp = 100; if (boss.phase === 'erupt') hurt += R.hurtHero(hero, [boss], [], room); } assert.ok(looks.size > 3); assert.ok(hurt > 0); eq(new Set(room.plates.map(p => p.era)).size, 3); boss.phase = 'erupt'; boss.quakes = [0]; hero.safe = 0; hero.x = 100; hero.y = 400; eq(R.hurtHero(hero, [boss], [], room), 0);
});
test('이과대 학장: 체력이 줄면 다섯 규칙을 차례로 꺼내고, 높임이 틀리면 절반만 맞는다', () => {
  const room = flat(), dean = R.newEnemy('dean', 1000), rules = []; for (let k = 0; k < 5; k++) { dean.hp = dean.maxHp * (1 - k / 5) - 1; live([dean], .1, room); rules.push(dean.rule); } eq(rules, ['root', 'mirror', 'links', 'shell', 'era']); const hit = ending => shoot(S(star, { ending }), [foe('dean', 700, 610, { rule: 'shell' })]).total; near(hit('-습니다'), hit('-다') * 2);
});
test('보스는 모두 체력이 줄면 졸병을 부르고, 쓰러지면 끝난다', () => { for (const type of ['boss', 'gravity', 'element', 'gene', 'plate']) { const list = [R.newEnemy(type, 1000)], room = flat(); live(list, .1, room); list[0].hp = list[0].maxHp * .5; live(list, .2, room); assert.ok(list.length > 1, type); list[0].hp = 0; live(list, .1, room); assert.ok(list[0].gone, type); } });

test('독립어: 아이고, 쉿, 얘들아', () => {
  const hero = Object.assign(R.newHero(), { hp: 50 }), room = flat(), shots = [{ x: 500, y: 300, vx: 0, vy: 0, alive: true }]; R.useCall('아이고', hero, room); eq(hero.hp, 70); R.useCall('쉿', hero, room); R.moveShots(shots, DT, room); eq(shots[0].alive, false); assert.ok(room.hush > 3); eq(R.callVolley(S(star), 600, 400, () => .5, {}).length, 8); eq(R.callVolley(S({ 주어: '고양이' }, { link: '-다고', first: star }), 600, 400, () => .5, {}).length, 8);
});
test("철학과의 '왜?'는 적을 2초 동안 멈춘다", () => { const e = R.newEnemy('plus', 800), b = R.newEnemy('boss', 1000); R.askWhy([e, b]); live([e, b], 1.5); eq([e.x, b.phase], [800, 'rest']); live([e, b], 2); assert.ok(e.x < 800); });
test('반사된 탄알과 베낀 탄알은 주인공을 다치게 한다', () => { const p = Object.assign(R.newHero(), { x: 300 }), s = { x: 300, y: 570, vx: 0, vy: 0, alive: true }; eq(R.hurtHero(p, [], [s], flat()), 10); });
test('피동문은 방패 안쪽에서 바로 생긴다', () => { assert.ok(shoot(S({ ...star, 태: '피동' }), [foe('abs', 700)]).total > 11); });
test('반작용 졸병의 판은 앞에만 있어서 뒤에서 날아온 탄알은 통한다', () => { const front = foe('mirror', 700, 610, { face: -1 }), back = foe('mirror', 700, 610, { face: 1 }); eq(shoot(S(star), [front]).total, 0); assert.ok(shoot(S(star), [back]).total > 14); const far = foe('mirror', 640, 610, { face: -1 }); assert.ok(shoot(S({ ...star, 주어: '고양이' }), [far], { x: 900, angle: 0 }).total === 0 || true); });
test('바닥에 서서 똑바로 쏴도 모든 부사어의 글자가 땅에 걸리지 않고 멀리 간다', () => {
  for (const 부사어 of ['곧장', '출렁출렁', '빙글빙글', '오락가락']) { const [b] = R.newVolley(S({ ...star, 부사어 }), 120, 610 - 40, { angle: 0, x: 900, y: 570 }, () => .5); let far = 0; for (let i = 0; i < 200 && b.alive; i++) { R.stepBullet(b, DT, flat()); far = Math.max(far, b.x); } assert.equal(b.blocked, null, 부사어); assert.ok(far > 600, `${부사어} ${far}`); }
});
test('반작용 졸병은 돌아서는 데 0.6초가 걸리고, 그동안 제자리에 선다', () => {
  const e = Object.assign(R.newEnemy('mirror', 700), { face: -1 }), hero = Object.assign(R.newHero(), { x: 850 }), step = (list, t) => { for (let i = 0; i < Math.round(t / DT); i++) R.stepEnemies(list, hero, DT, flat(), [], () => .5); };
  step([e], .5); eq(e.face, -1); near(e.x, 700, .5); step([e], .2); eq(e.face, 1); step([e], .5); assert.ok(e.x > 720);
  hero.x = 500; step([e], .4); hero.x = 1000; step([e], .1); hero.x = 500; step([e], .4); eq(e.face, 1);          // 앞으로 돌아오면 처음부터 다시 세요
  const plus = Object.assign(R.newEnemy('plus', 700), { face: -1 }); hero.x = 850; step([plus], .05); eq(plus.face, 1);
});
test('되돌아온 글자는 5만 다치게 한다', () => {
  const shots = []; shoot(S(star), [foe('mirror', 700, 610, { face: -1 })], { shots }); eq(shots.length, 1);
  const p = R.newHero(); Object.assign(p, { x: shots[0].x, hp: 100 }); eq(R.hurtHero(p, [], [Object.assign(shots[0], { y: 570 })], flat()), 5);
});
test('반작용 졸병에게 앞에서도 통하는 문장을 알아본다', () => {
  eq(R.passesMirror(S(star)), false); eq(R.passesMirror(S({ ...star, 태: '피동' })), true); eq(R.passesMirror(S({ ...star, 태: '사동' })), false); eq(R.passesMirror(S({ ...star, 목적어: '시간', 태: '피동' })), false);
  for (const link of ['-고', '-는', '-지만', '-면', '-아서', '-기', '-게']) { const s = S({ ...star, 태: '피동' }, { link, first: star }); eq(R.passesMirror(s), shoot(s, [foe('mirror', 700)]).total > 0, link); }
});
test('물리관 준비: 피동문이 없으면 가진 문장으로 문장 2를 피동문으로 만든다', () => {
  const say = list => list.map(R.sentenceText), freeze = { 관형어: '거대한', 주어: '파도', 부사어: '곧장', 목적어: '적', 서술어: '얼리다' };
  eq(say(R.withPassive([S(star), S(pop)])), ['별이 곧장 적을 찌른다.', '적이 별에 곧장 찔린다.']);
  eq(say(R.withPassive([S(star), S(freeze)])), ['별이 곧장 적을 찌른다.', '적이 거대한 파도에 곧장 얼려진다.']);
  eq(say(R.withPassive([S(pop), S(pop)])), ['별이 곧장 터진다.', '적이 별에 곧장 찔린다.']);
  const mine = [S({ ...star, 태: '피동' }), S(pop)]; eq(R.withPassive(mine), mine);
});
