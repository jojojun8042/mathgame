// 나머지 건물에서 배우는 문법: 피동과 사동, 이어진문장, 안은문장, 시제, 높임, 명령과 청유, 독립어
const test = require('node:test'), assert = require('node:assert/strict'), eq = assert.deepEqual;
const R = require('./load.js');
const near = (a, b, e = .05) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const star = { 주어: '별', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' }, wave = { 주어: '파도', 목적어: '적', 서술어: '얼리다' }, pop = { 주어: '별', 서술어: '터지다' }, shine = { 주어: '별', 서술어: '빛나다' };
const S = (main, more = {}) => ({ ...R.sentence(R.clause(main), more.ending || '-다', more.link || null, R.clause(more.first || {})), tense: more.tense || null, call: more.call || null });
const T = (...a) => R.sentenceText(S(...a)), say = (...a) => R.checkSentence(S(...a)).map(p => p.text);

test('어미마다 바르게 활용한다', () => {
  const list = (verb, endings) => endings.split(' ').map(e => R.conjugate(verb, e)).join(' '), all = '-습니다 -아라 -자 -지만 -면 -아서 -기 -게 -다고';
  eq(list('찌르다', all), '찌릅니다 찔러라 찌르자 찌르지만 찌르면 찔러서 찌르기를 찌르게 찌른다고');
  eq(list('터지다', all), '터집니다 터져라 터지자 터지지만 터지면 터져서 터지기를 터지게 터진다고');
  eq(list('빛나다', all), '빛납니다 빛나라 빛나자 빛나지만 빛나면 빛나서 빛나기를 빛나게 빛난다고');
  eq(list('얼리다', all), '얼립니다 얼려라 얼리자 얼리지만 얼리면 얼려서 얼리기를 얼리게 얼린다고');
  eq(list('훔치다', all), '훔칩니다 훔쳐라 훔치자 훔치지만 훔치면 훔쳐서 훔치기를 훔치게 훔친다고');
  eq(list('되다', all), '됩니다 돼라 되자 되지만 되면 돼서 되기를 되게 된다고');
  eq(list('삼다', all), '삼습니다 삼아라 삼자 삼지만 삼으면 삼아서 삼기를 삼게 삼는다고');
});
test('형용사는 동사와 다르게 활용한다', () => {
  const f = (v, list) => list.split(' ').map(e => R.conjugate(v, e)).join('/');
  eq(f('발이 빠르다', '-다 -니 -는구나 -습니다 -는 -아서 -면'), '발이 빠르다/발이 빠르니/발이 빠르구나/발이 빠릅니다/발이 빠른/발이 빨라서/발이 빠르면'); eq(f('힘이 세다', '-다 -는구나 -습니다 -는 -아서'), '힘이 세다/힘이 세구나/힘이 셉니다/힘이 센/힘이 세서'); eq(f('몸이 튼튼하다', '-다 -는 -아서'), '몸이 튼튼하다/몸이 튼튼한/몸이 튼튼해서');
});
test('과거와 미래로 활용한다', () => {
  const past = ['터지다', '빛나다', '찌르다', '얼리다', '훔치다', '되다', '삼다', '발이 빠르다', '힘이 세다'].map(v => R.conjugate(v, '-다', '-았-')).join(' '); eq(past, '터졌다 빛났다 찔렀다 얼렸다 훔쳤다 됐다 삼았다 발이 빨랐다 힘이 셌다');
  eq(['-다', '-니', '-는구나', '-습니다'].map(e => R.conjugate('찌르다', e, '-겠-')).join(' '), '찌르겠다 찌르겠니 찌르겠구나 찌르겠습니다'); eq(R.conjugate('찌르다', '-습니다', '-았-'), '찔렀습니다'); eq(R.conjugate('찌르다', '-는구나', '-았-'), '찔렀구나');
});
test('피동문: 목적어가 주어가 되고 주어는 부사어가 된다', () => {
  eq(T({ ...star, 태: '피동' }), '적이 별에 곧장 찔린다.'); eq(T({ 관형어: '수많은', 주어: '고양이', 목적어: '방패', 서술어: '찌르다', 태: '피동' }), '방패가 수많은 고양이에게 찔린다.');
  eq(R.sentenceWords(S({ ...star, 태: '피동' })).map(w => w.label), ['주어', '부사어', '부사어', '서술어']); eq(T({ ...wave, 태: '피동' }, { tense: '-았-' }), '적이 파도에 얼려졌다.');
  eq(T({ 주어: '별', 목적어: '적', 서술어: '훔치다', 태: '피동' }, { ending: '-습니다' }), '적이 별에 훔쳐집니다.');
});
test('피동문을 만들 수 없는 서술어를 알려준다', () => {
  eq(say({ ...pop, 태: '피동' }), ["'터지다'는 목적어가 없어서 피동문으로 만들 수 없어요."]); eq(say({ 주어: '별', 목적어: '적', 필수부사어: '파도', 서술어: '삼다', 태: '피동' }), ["'삼다'는 피동문으로 쓰지 않아요."]); eq(say({ ...star, 태: '피동' }), []);
});
test('사동문: 남에게 시키는 문장이 된다', () => {
  eq(T({ ...star, 태: '사동' }), '별이 곧장 적에게 적을 찌르게 한다.'); eq(T({ ...pop, 태: '사동' }, { tense: '-았-' }), '별이 적을 터지게 했다.'); eq(T({ ...pop, 태: '사동' }, { ending: '-아라' }), '별아, 적을 터지게 해라!'); eq(say({ 주어: '별', 서술어: '발이 빠르다', 태: '사동' }), ["'발이 빠르다'는 사동문으로 만들 수 없어요."]);
});
test('이어진문장을 쓴다', () => {
  eq(T(wave, { link: '-지만', first: pop }), '별은 터지지만 파도는 적을 얼린다.'); eq(T({ 주어: '파도', 서술어: '터지다' }, { link: '-면', first: star }), '별이 곧장 적을 찌르면 파도가 터진다.');
  eq(T({ 주어: '고양이', 목적어: '적', 서술어: '훔치다' }, { link: '-아서', first: shine }), '별이 빛나서 고양이가 적을 훔친다.');
});
test('안은문장을 쓴다', () => {
  eq(T({ 주어: '고양이' }, { link: '-기', first: shine }), '고양이가 별이 빛나기를 기다린다.'); eq(T({ 주어: '파도', 목적어: '적', 서술어: '찌르다' }, { link: '-게', first: shine }), '파도가 별이 빛나게 적을 찌른다.');
  eq(T({ 주어: '고양이' }, { link: '-다고', first: { 주어: '별', 목적어: '적', 서술어: '찌르다' } }), '고양이가 별이 적을 찌른다고 말한다.'); eq(T({ 주어: '고양이', 서술어: '발이 빠르다' }), '고양이가 발이 빠르다.');
  eq(T({ 주어: '고양이' }, { link: '-기', first: shine, ending: '-아라' }), '고양이야, 별이 빛나기를 기다려라!'); eq(say({ 주어: '고양이' }, { link: '-다고', first: star }), []); eq(say({}, { link: '-기', first: shine }), ['주어가 필요해요. 무엇이 날아갈지 골라 주세요.']);
  eq(T({ ...star, 태: '피동' }, { link: '-는', first: { 주어: '파도', 서술어: '터지다' } }), '적이 파도가 터지는 별에 곧장 찔린다.');
});
test('명령문과 청유문은 주어를 부른다', () => {
  eq(T(star, { ending: '-아라' }), '별아, 곧장 적을 찔러라!'); eq(T({ ...star, 주어: '고양이', 관형어: '거대한' }, { ending: '-자' }), '거대한 고양이야, 곧장 적을 찌르자!');
});
test('명령문과 청유문에 어울리지 않는 말을 알려준다', () => {
  eq(say(star, { ending: '-아라', tense: '-았-' }), ['명령문에는 과거나 미래를 함께 쓸 수 없어요.']); eq(say(star, { ending: '-자', tense: '-겠-' }), ['청유문에는 과거나 미래를 함께 쓸 수 없어요.']);
  eq(say({ 주어: '고양이', 서술어: '발이 빠르다' }, { ending: '-아라' }), ["'발이 빠르다'는 형용사라서 명령문으로 쓸 수 없어요."]); eq(say(star, { ending: '-아라', link: '-아서', first: shine }), ["'-아서' 뒤에는 명령문이 올 수 없어요."]);
});
test('독립어는 맨 앞에 오고 문장 성분 수에 넣지 않는다', () => {
  eq(T(star, { call: '쉿' }), '쉿, 별이 곧장 적을 찌른다.'); eq(R.sentenceWords(S(star, { call: '얘들아' }))[0], { text: '얘들아,', label: '독립어' }); eq(R.sentenceStats(S(star, { call: '쉿' })).parts, 4);
});
test("호응: '만약'은 '-면', '비록'은 '-지만'과 짝을 이룬다", () => {
  const s = [{ 주어: '파도', 서술어: '터지다' }, { link: '-면', first: { ...star, 부사어: '만약' } }]; eq(T(...s), '만약 별이 적을 찌르면 파도가 터진다.'); eq(say(...s), []);
  const r = R.sentenceStats(S(...s)); eq(r.bonus, '호응'); near(r.damage, 15 + 12.6 * 2); eq(say({ ...star, 부사어: '만약' }), ["'만약'은 '-면'과 짝을 이뤄야 해요."]); eq(say(wave, { link: '-고', first: { ...pop, 부사어: '비록' } }), ["'비록'은 '-지만'과 짝을 이뤄야 해요."]);
});
test('새 짜임의 피해와 간격', () => {
  const st = (...a) => R.sentenceStats(S(...a)); near(st(wave, { link: '-지만', first: pop }).damage, 9 + 12.6); eq(st({ 주어: '고양이' }, { link: '-기', first: star }).interval > 1.4, true); near(st({ 주어: '고양이' }, { link: '-기', first: star }).damage, 15 * 2.8);
  near(st(star, { tense: '-겠-' }).damage, 18); near(st(star, { ending: '-자' }).damage, 19.5); near(st({ ...star, 태: '피동' }).damage, 11.25); eq(st({ 주어: '고양이', 서술어: '발이 빠르다' }).damage, 0);
});
test('국문과는 문법 보너스가 20% 커진다', () => {
  const full = S({ ...star, 관형어: '거대한' }), twin = S(star, { link: '-고', first: star }), plain = R.sentenceStats(full).damage / 1.2; near(R.sentenceStats(full, '국문').damage, plain * 1.24); near(R.sentenceStats(twin, '국문').interval, 1 * .76, .001); near(R.sentenceStats(S(star), '국문').damage, 15);
});
test('능동문과 같은 내용의 피동문을 알아본다', () => {
  const a = S(star), b = S({ ...star, 태: '피동' }); eq(R.isPassiveOf(b, a), true); eq(R.isPassiveOf(a, a), false); eq(R.isPassiveOf(b, b), false); eq(R.isPassiveOf(b, S({ ...star, 주어: '파도' })), false); eq(R.isPassiveOf(b, null), false);
});
test('학장실에서는 적을 학장님이라고 부른다', () => { R.setFoeName('학장님'); eq(T(star, { ending: '-습니다' }), '별이 곧장 학장님을 찌릅니다.'); R.setFoeName('적'); eq(T(star), '별이 곧장 적을 찌른다.'); });
test('카드는 모두 51장이고 이름이 겹치지 않는다', () => { eq(R.CARDS.length, 51); eq(new Set(R.CARDS.map(c => c.id)).size, 51); assert.ok(R.CARDS.every(c => c.info && c.kind)); });
test('카드로 만들 수 있는 맞는 문장은 모두 글로 쓸 수 있다', () => {
  const of = k => R.CARDS.filter(c => c.kind === k).map(c => c.id), pick = a => a[Math.floor(Math.random() * a.length)], maybe = a => Math.random() < .5 ? pick(a) : null; let good = 0;
  for (let i = 0; i < 30000; i++) {
    const make = () => { const v = pick(of('서술어')), c = { 관형어: maybe(of('관형어')), 주어: pick(of('명사')), 부사어: maybe(of('부사어')), 서술어: v }; for (const p of R.VERBS[v].needs) c[p] = p === '목적어' ? pick(of('목적어')) : pick(of('명사')); return c; };
    const s = S({ ...make(), 태: maybe(of('태')) }, { link: maybe(of('겹문장')), first: make(), ending: pick(of('종결 어미')), tense: maybe(of('시제')), call: maybe(of('독립어')) }); if (R.checkSentence(s).length) continue; good++;
    const text = R.sentenceText(s), r = R.sentenceStats(s); assert.ok(!/undefined|null|NaN|  /.test(text), text); assert.ok(/[.?!]$/.test(text), text); assert.ok(Number.isFinite(r.damage) && r.interval > .2, text);
  }
  assert.ok(good > 3000, String(good));
});
