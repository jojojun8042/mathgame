// 방, 장소, 책장, 학과, 이어하기
const test = require('node:test'), assert = require('node:assert/strict'), eq = assert.deepEqual;
const R = require('./load.js');
const LAST = R.STAGES.length - 1;
test('장소는 여섯 곳이고, 건물마다 방 다섯 개와 보스 방이 있다', () => {
  eq(R.PLACES.map(p => p.name), ['수학관', '물리관', '화학관', '생명과학관', '지구과학관', '학장실']); eq(R.STAGES.length, 31); const boss = r => r.waves.flat().filter(e => R.KINDS[e[0]].boss).map(e => e[0]);
  eq(R.STAGES.map(boss).flat(), ['boss', 'gravity', 'element', 'gene', 'plate', 'dean']); for (const i of [5, 11, 17, 23, 29, 30]) eq(boss(R.STAGES[i]).length, 1); eq([0, 5, 6, 29, 30].map(i => R.placeAt(i)), [0, 0, 1, 4, 5]);
});
test('적은 모두 방 안의 발판이나 바닥 위에서 나온다', () => {
  for (const r of R.STAGES) for (const [type, x, y = r.ground] of r.waves.flat()) assert.ok(R.KINDS[type] && x > 60 && x < 1220 && (y === r.ground || r.rulers.some(k => k.y === y && x > k.x && x < k.x + k.w)), `${r.name} ${type} ${x},${y}`);
});
test('건물마다 그 건물의 규칙을 쓰는 적이 나온다', () => { const rule = ['root', 'mirror', 'flask', 'cell', 'layer']; rule.forEach((type, place) => { for (let i = 0; i < 5; i++) if (place || i) assert.ok(R.STAGES[place * 6 + i].waves.flat().some(e => e[0] === type) || place === 0, `${place} ${i}`); }); });
test('발판에는 걸어서 뛰어오를 수 있다', () => {   // 점프로 오를 수 있는 높이 안에 다음 발판이 있어야 해요
  const high = R.HERO.jump ** 2 / 2 / R.HERO.gravity; for (const r of R.STAGES) for (const k of r.rulers) { const below = [610, ...r.rulers.filter(o => o.y > k.y && o.x < k.x + k.w + 170 && o.x + o.w > k.x - 170).map(o => o.y)]; assert.ok(below.some(y => y - k.y < high - 8), `${r.name} ${k.x},${k.y}`); }
});
test('다음 장소에 필요한 문법 카드를 받는다', () => {
  const ids = R.CARDS.map(c => c.id); for (const p of R.PLACES) assert.ok(p.gives.every(id => ids.includes(id)), p.name); eq(R.PLACES.map(p => p.gives.length > 0), [false, true, true, true, true, true]); eq([R.PLACES[1].gives.includes('피동'), R.PLACES[2].gives.includes('-지만'), R.PLACES[3].gives.includes('-기'), R.PLACES[4].gives.includes('-았-'), R.PLACES[5].gives.includes('-습니다')], Array(5).fill(true));
});
test('책장은 아직 없는 서로 다른 카드 3장을 준다', () => { for (let i = 0; i < 200; i++) { const c = R.offerCards(R.START_CARDS, 0, 0, Math.random); eq(c.length, 3); eq(new Set(c).size, 3); assert.ok(c.every(id => !R.START_CARDS.includes(id))); } });
test('책장에는 지금까지 온 장소의 카드만 나온다', () => {
  const seen = (stage, pages = 999) => { const s = new Set(); for (let i = 0; i < 900; i++) R.offerCards(R.START_CARDS, stage, pages, Math.random).forEach(c => s.add(c)); return s; };
  eq([0, 1, 2].map(i => seen(i).has('-고') || seen(i).has('-는')), [false, false, true]); assert.ok([...seen(4)].every(id => R.CARDS.find(c => c.id === id).from === 0)); assert.ok(seen(6).has('쉿') && !seen(6).has('만약')); assert.ok(seen(12).has('만약')); assert.ok(seen(18).has('힘이 세다'));
});
test('다음 방에 필요한 카드가 하나는 꼭 나온다', () => {
  for (let i = 0; i < 100; i++) { assert.ok(R.offerCards(R.START_CARDS, 0, 0, Math.random).includes('수많은')); assert.ok(R.offerCards(R.START_CARDS, 1, 0, Math.random).some(c => ['방패', '우수수'].includes(c))); assert.ok(R.offerCards(R.START_CARDS, 7, 0, Math.random).some(c => R.CARDS.find(k => k.id === c).from === 1)); }
});
test('원고지를 모으면 잠긴 카드와 학과가 열린다', () => {
  const first = Object.entries(R.UNLOCKS).sort((a, b) => a[1] - b[1])[0]; assert.ok(!R.openCards(0).includes(first[0])); assert.ok(R.openCards(first[1]).includes(first[0])); eq(R.openCards(999).length, R.CARDS.length); for (let i = 0; i < 300; i++) assert.ok(!R.offerCards(R.START_CARDS, 4, 0, Math.random).includes(first[0]));
  eq(Object.keys(R.MAJORS), ['국문', '사학', '철학', '외국어']); eq(R.MAJORS.국문.pages, 0); assert.ok(['사학', '철학', '외국어'].every(m => R.MAJORS[m].pages > 0));
});
test('카드가 다 떨어져도 책장이 고장 나지 않는다', () => eq(R.offerCards(R.openCards(999), 28, 999, Math.random), []));
test('외국어학과: 카드를 같은 종류의 다른 카드로 번역하고 문장에서도 바꾼다', () => {
  const s = R.sentence(R.clause({ 주어: '별', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' })), kit = { owned: [...R.START_CARDS], sentences: [s, s], active: 0 }; assert.ok(R.canTranslate('별', kit.owned, 0, 0)); const to = R.translate('별', kit, 0, 0, () => 0); const kind = id => R.CARDS.find(c => c.id === id).kind; eq(kind(to), '명사'); assert.ok(!['별', '파도'].includes(to)); assert.ok(!kit.owned.includes('별') && kit.owned.includes(to)); eq(kit.sentences.map(x => x.main.주어), [to, to]); eq(R.canTranslate('-다', ['-다', '-니', '-는구나'], 0, 0), false);
});
test('체력이 많은 적은 뒤 장소에서 더 튼튼하다', () => { eq(R.newEnemy('plus', 0, 0, 0).hp, 40); assert.ok(R.newEnemy('plus', 0, 0, 3).hp > 60); eq(R.newEnemy('boss', 0, 0, 3).hp, 1000); });
test('다음 방에 나올 적과 푸는 방법을 알려준다', () => {
  eq(R.foesIn(1), [['plus', 2], ['root', 3]]); eq(R.foesText(1), '덧셈 졸병 2, 제곱근 졸병 3'); eq(R.foesText(5), '적분 교수'); assert.ok(R.foesHint(6).includes('피동문')); assert.ok(R.foesHint(13).length > 0); for (let i = 0; i < R.STAGES.length; i++) { assert.ok(R.foesText(i) && !R.foesText(i).includes('undefined'), String(i)); assert.ok(R.foesHint(i).endsWith('요.'), String(i)); }
});
test('쉬면 체력을 30 회복하고, 보스 방 앞에서는 모두 회복한다', () => {
  assert.equal(R.restHp(50, 2), 80); assert.equal(R.restHp(90, 2), 100); assert.equal(R.restHp(10, 5), 100); assert.equal(R.restHp(10, 30), 100);
});
test('시작할 곳: 수학관은 언제나 열려 있고, 다른 관은 도착한 적이 있어야 열린다', () => {
  const none = R.gateList({}); eq(none.map(g => g.open), [true, false, false, false, false, false]);
  eq(none[0].text, '처음 카드 8장으로 시작해요.'); eq(none[1].text, '수학관을 깨면 열려요.'); eq(none[5].text, '지구과학관을 깨면 열려요.');
  const some = R.gateList({ 1: { owned: ['별', '적', '피동'], sentences: [] }, 3: { owned: ['별'], sentences: [] } });
  eq(some.map(g => g.open), [true, true, false, true, false, false]); eq(some[1].text, '카드 3장으로 시작해요.'); eq(some[1].name, '물리관'); eq(some[1].unit, '피동과 사동');
});
