const test = require('node:test'), eq = require('node:assert/strict').deepEqual, near = (a, b) => { if (!(Math.abs(a - b) < 1e-6)) throw new Error(`${a} != ${b}`); };
const R = require('./load.js');
const S = (주어, 부사어, 목적어, 서술어, 어미 = '-다') => ({ 주어, 부사어, 목적어, 서술어, 어미 });

test('받침이 있으면 이/을, 없으면 가/를을 붙인다', () => {
  eq([R.josa('별', '이/가'), R.josa('파도', '이/가'), R.josa('적', '을/를'), R.josa('파도', '을/를')], ['별이', '파도가', '적을', '파도를']);
});
test('성분을 다 채운 문장은 문제가 없다', () => {
  eq(R.checkSentence(S('별', '곧장', '적', '찌르다')), []);
  eq(R.checkSentence(S('파도', '출렁출렁', null, '터지다')), []);
});
test('부사어는 없어도 된다', () => eq(R.checkSentence(S('별', null, '적', '찌르다')), []));
test('찌르다에 목적어가 없으면 이유를 알려준다', () => {
  eq(R.checkSentence(S('별', '곧장', null, '찌르다')), [{ slot: '목적어', text: "'찌르다'에는 목적어가 필요해요." }]);
});
test('터지다에 목적어가 있으면 이유를 알려준다', () => {
  eq(R.checkSentence(S('별', '곧장', '적', '터지다')), [{ slot: '목적어', text: "'터지다'는 목적어와 함께 쓸 수 없어요." }]);
});
test('주어, 서술어, 어미가 빠지면 각각 알려준다', () => {
  eq(R.checkSentence(S(null, null, null, null, null)).map(p => p.slot), ['주어', '서술어', '어미']);
});
test('문장을 맞춤법에 맞게 쓴다', () => {
  eq(R.sentenceText(S('별', '곧장', '적', '찌르다')), '별이 곧장 적을 찌른다.');
  eq(R.sentenceText(S('파도', '출렁출렁', null, '터지다')), '파도가 출렁출렁 터진다.');
  eq(R.sentenceText(S('별', null, '적', '찌르다')), '별이 적을 찌른다.');
});
test('기획서의 계산 예시와 값이 같다', () => {
  const a = R.sentenceStats(S('별', '곧장', '적', '찌르다'));
  eq(a.parts, 4); near(a.damage, 15); near(a.interval, 0.6); near(a.dps, 25);
  const b = R.sentenceStats(S('별', '출렁출렁', null, '터지다'));
  eq(b.parts, 3); near(b.damage, 9); near(b.interval, 0.5); near(b.dps, 18);
});
