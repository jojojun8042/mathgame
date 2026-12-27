const test = require('node:test'), assert = require('node:assert/strict'), eq = assert.deepEqual;
const R = require('./load.js');
const near = (a, b, e = .05) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const C = (글) => R.clause(글);
const one = (글, 어미 = '-다') => R.sentence(C(글), 어미);
const two = (앞, link, 뒤, 어미 = '-다') => R.sentence(C(뒤), 어미, link, C(앞));

test('받침에 맞는 조사를 붙인다', () => {
  eq([R.josa('별', '이/가'), R.josa('파도', '이/가'), R.josa('적', '을/를'), R.josa('방패', '을/를')], ['별이', '파도가', '적을', '방패를']);
  eq(['별', '파도', '칼날', '고양이', '그림자'].map(w => R.josa(w, '으로/로')), ['별로', '파도로', '칼날로', '고양이로', '그림자로']);
});
test('기획서의 활용표와 똑같이 활용한다', () => {
  const table = { 터지다: '터진다 터지니 터지는구나 터지고 터지는', 빛나다: '빛난다 빛나니 빛나는구나 빛나고 빛나는', 찌르다: '찌른다 찌르니 찌르는구나 찌르고 찌르는', 얼리다: '얼린다 얼리니 얼리는구나 얼리고 얼리는', 훔치다: '훔친다 훔치니 훔치는구나 훔치고 훔치는', 되다: '된다 되니 되는구나 되고 되는', 삼다: '삼는다 삼니 삼는구나 삼고 삼는' };
  for (const [verb, forms] of Object.entries(table)) eq(['-다', '-니', '-는구나', '-고', '-는'].map(e => R.conjugate(verb, e)).join(' '), forms);
});
test('자릿수에 맞게 문장을 쓴다', () => {
  eq(R.sentenceText(one({ 주어: '별', 서술어: '터지다' })), '별이 터진다.');
  eq(R.sentenceText(one({ 관형어: '거대한', 주어: '칼날', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' })), '거대한 칼날이 곧장 적을 찌른다.');
  eq(R.sentenceText(one({ 주어: '고양이', 부사어: '출렁출렁', 보어: '파도', 서술어: '되다' }, '-니')), '고양이가 출렁출렁 파도가 되니?');
  eq(R.sentenceText(one({ 주어: '별', 목적어: '적', 필수부사어: '고양이', 서술어: '삼다' }, '-는구나')), '별이 적을 고양이로 삼는구나!');
});
test('겹문장을 쓴다', () => {
  eq(R.sentenceText(two({ 주어: '별', 부사어: '빙글빙글', 서술어: '터지다' }, '-고', { 주어: '파도', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' })), '별이 빙글빙글 터지고 파도가 곧장 적을 찌른다.');
  eq(R.sentenceText(two({ 주어: '별', 부사어: '빙글빙글', 서술어: '터지다' }, '-는', { 주어: '파도', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' })), '별이 빙글빙글 터지는 파도가 곧장 적을 찌른다.');
});
test('맞는 문장은 문제가 없다', () => {
  eq(R.checkSentence(one({ 주어: '별', 서술어: '터지다' })), []);
  eq(R.checkSentence(one({ 주어: '별', 목적어: '적', 필수부사어: '별', 서술어: '삼다' })), []);
});
test('빠진 성분과 남는 성분을 이유와 함께 알려준다', () => {
  const say = s => R.checkSentence(s).map(p => p.text);
  eq(say(one({ 주어: '별', 서술어: '찌르다' })), ["'찌르다'에는 목적어가 필요해요."]);
  eq(say(one({ 주어: '별', 서술어: '되다' })), ["'되다'에는 보어가 필요해요."]);
  eq(say(one({ 주어: '별', 목적어: '적', 서술어: '삼다' })), ["'삼다'에는 필수 부사어가 필요해요."]);
  eq(say(one({ 주어: '별', 목적어: '적', 서술어: '터지다' })), ["'터지다'는 목적어와 함께 쓸 수 없어요."]);
  eq(say(one({ 주어: '별', 목적어: '적', 보어: '파도', 서술어: '찌르다' })), ["'찌르다'는 보어와 함께 쓸 수 없어요."]);
  eq(R.checkSentence(one({}, null)).map(p => p.slot), ['주어', '서술어', '어미']);
});
test('겹문장은 두 절을 모두 검사한다', () => {
  eq(R.checkSentence(two({ 주어: '별', 서술어: '찌르다' }, '-고', { 주어: '파도', 서술어: '터지다' })).map(p => [p.part, p.slot]), [['first', '목적어']]);
});
test('기획서의 계산 예시 7개와 값이 같다', () => {
  const star = { 주어: '별', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' }, wave = { 주어: '파도', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' }, spin = { 주어: '별', 부사어: '빙글빙글', 서술어: '터지다' };
  const rows = [
    [one(spin), 3, 9, .5, 18], [one(star), 4, 15, .6, 25],
    [one({ 주어: '고양이', 부사어: '출렁출렁', 보어: '파도', 서술어: '되다' }), 4, 17.6, .6, 29.3],
    [one({ ...star, 관형어: '수많은' }), 5, 27, .7, 38.6], [one({ ...star, 관형어: '거대한', 주어: '칼날' }), 5, 32.4, .7, 46.3],
    [two(star, '-고', { ...wave, 부사어: '우수수' }), 8, 36, .8, 45], [two(spin, '-는', wave), 5, 25.5, .7, 36.4],
  ];
  for (const [s, parts, damage, interval, dps] of rows) { const r = R.sentenceStats(s); eq(r.parts, parts); near(r.damage, damage); near(r.interval, interval, .001); near(r.dps, dps); }
});
test('문법 보너스 이름을 알려준다', () => {
  const star = { 주어: '별', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' };
  eq(R.sentenceStats(one({ ...star, 관형어: '거대한' })).bonus, '알찬 문장'); eq(R.sentenceStats(two(star, '-고', star)).bonus, '나란한 문장'); eq(R.sentenceStats(one(star)).bonus, null);
});
test('종결 표현에 따라 피해가 달라진다', () => {
  eq(R.endingTimes('-다', () => .1), 1); eq(R.endingTimes('-는구나', () => .19), 2); eq(R.endingTimes('-는구나', () => .21), 1);
  near(R.endingTimes('-니', () => 0), .5); near(R.endingTimes('-니', () => 1), 2);
});
test('카드는 기획서대로 30장이다', () => {
  eq(R.CARDS.length, 30); eq(new Set(R.CARDS.map(c => c.id)).size, 30); eq(R.START_CARDS.length, 8);
  const ids = R.CARDS.map(c => c.id); assert.ok(R.START_CARDS.every(c => ids.includes(c)));
});
test('문장을 낱말과 성분 이름으로 나눈다', () => {
  eq(R.sentenceWords(two({ 주어: '별', 서술어: '터지다' }, '-는', { 주어: '파도', 목적어: '적', 서술어: '찌르다' })).map(w => `${w.text}/${w.label}`), ['별이/주어', '터지는/서술어', '파도가/주어', '적을/목적어', '찌른다/서술어']);
});
test('새 카드를 지금 문장에 넣어 본다', () => {
  const s = one({ 주어: '별', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' });
  eq(R.sentenceText(R.swapCard(s, '수많은')), '수많은 별이 곧장 적을 찌른다.'); eq(R.sentenceText(R.swapCard(s, '빈틈')), '별이 곧장 빈틈을 찌른다.'); eq(R.sentenceText(R.swapCard(s, '-니')), '별이 곧장 적을 찌르니?');
  eq([R.swapCard(s, '되다'), R.swapCard(s, '-고')], [null, null]); eq(R.sentenceText(s), '별이 곧장 적을 찌른다.');
});
