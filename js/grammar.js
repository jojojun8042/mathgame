/* ================================================================
   문법: 카드 표, 활용, 문장 만들기, 문법 검사, 피해 계산.
   카드의 숫자나 설명을 바꾸고 싶으면 이 파일의 표를 고치면 돼요.
   ================================================================ */

/* ---------- 1. 카드의 능력 ---------- */
// 명사: 주어, 보어, 필수 부사어 칸에 들어가요
const NOUNS = {
  별:     { damage: 10, speed: 640, radius: 18, push: 60 },
  파도:   { damage: 14, speed: 400, radius: 30, push: 420 },
  고양이: { damage: 8,  speed: 560, radius: 24, push: 90, bounce: 1, alive: true },   // 벽에 한 번 튕겨요
  칼날:   { damage: 12, speed: 720, radius: 20, push: 60, pierce: 1 },                // 적 하나를 뚫어요
  그림자: { damage: 9,  speed: 520, radius: 24, push: 40, ghost: true },              // 벽을 지나가요
};
const OBJECTS = {
  적:   { times: 1 },
  방패: { times: .5, breaks: true },
  빈틈: { times: .8, boss: 1.5 },
  시간: { times: 1, onlyShots: true },   // 적 대신 적의 탄알에 통해요
};
const MODIFIERS = {
  거대한: { times: 1.5, size: 1.5 },
  수많은: { times: .5, count: 3 },
  뜨거운: { times: 1, burn: .3 },
  영원한: { times: 1, life: 2 },
};
// 짝이 정해진 부사: 이 어미와 함께 써야 해요 (호응)
const PAIRS = { 만약: '-면', 비록: '-지만' };
// needs: 서술어가 꼭 필요로 하는 성분. 이게 서술어의 자릿수예요 (주어까지 더해서 한 자리, 두 자리, 세 자리)
// self: 탄알 대신 주인공을 강하게 해요. '발이 빠르다'처럼 절 하나가 통째로 서술어가 되는 서술절이에요
const VERBS = {
  터지다: { needs: [], times: .9, splash: 120 },
  빛나다: { needs: [], times: .7, blind: 2 },
  찌르다: { needs: ['목적어'], times: 1.5 },
  얼리다: { needs: ['목적어'], times: .9, slow: 2 },
  훔치다: { needs: ['목적어'], times: 1, heal: .05 },
  되다:   { needs: ['보어'], times: .8 },
  삼다:   { needs: ['목적어', '필수부사어'], times: 0, ally: 5 },
  '발이 빠르다':    { needs: [], times: 0, self: 'fast', adjective: true },
  '힘이 세다':      { needs: [], times: 0, self: 'strong', adjective: true },
  '몸이 튼튼하다':  { needs: [], times: 0, self: 'tough', adjective: true },
  기다리다: { needs: [], times: 0 },     // '-기를 기다리다'에서만 써요
  말하다:   { needs: [], times: 0 },     // '-다고 말하다'에서만 써요
};
// 종결 어미와 문장 끝의 부호
const ENDINGS = { '-다': '.', '-니': '?', '-는구나': '!', '-습니다': '.', '-아라': '!', '-자': '!' };
const ORDERS = { '-아라': '명령문', '-자': '청유문' };   // 듣는 사람을 부르는 문장
// 겹문장 어미. place: 앞 절이 들어가는 자리, verb: 정해진 뒤 절의 서술어, deep: 안은문장인지
const LINKS = {
  '-고':   { place: 'front' }, '-지만': { place: 'front' }, '-면': { place: 'front' }, '-아서': { place: 'front' },
  '-는':   { place: 'noun', deep: true },
  '-기':   { place: 'middle', deep: true, verb: '기다리다' },
  '-게':   { place: 'middle', deep: true },
  '-다고': { place: 'middle', deep: true, verb: '말하다' },
};

/* ---------- 2. 카드 표: 이름, 종류, 설명. from은 몇 번째 장소부터 책장에 나오는지예요 ---------- */
const cardsOf = (kind, table, from = 0) => Object.entries(table).map(([id, info]) => ({ id, kind, info, from }));
const CARDS = [
  ...cardsOf('명사', { 별: '피해 10. 작고 빨라요.', 파도: '피해 14. 크고 느려요. 적을 밀어내요.', 고양이: '피해 8. 벽에 한 번 튕겨요.', 칼날: '피해 12. 적 하나를 뚫고 지나가요.', 그림자: '피해 9. 벽을 지나가요.' }),
  ...cardsOf('목적어', { 적: '맞은 적에게 통해요.', 방패: '방패와 책을 부숴요. 적 피해는 절반이에요.', 빈틈: '보스에게 1.5배, 졸병에게 0.8배예요.', 시간: '적 대신 적의 탄알에 통해요.' }),
  ...cardsOf('관형어', { 거대한: '크기와 피해가 1.5배예요.', 수많은: '세 발을 쏴요. 한 발 피해는 절반이에요.', 뜨거운: '2초 동안 피해를 30% 더 줘요.', 영원한: '두 배 멀리 날아가요.' }),
  ...cardsOf('부사어', { 곧장: '똑바로 날아가요.', 출렁출렁: '물결치며 날아가요.', 빙글빙글: '원을 그리며 나아가요.', 오락가락: '갔다가 되돌아와요.', 우수수: '겨눈 곳 위에서 쏟아져요.' }),
  ...cardsOf('부사어', { 만약: "앞 절에서 '-면'과 함께 쓰면 뒤 절 피해가 2배예요.", 비록: "앞 절에서 '-지만'과 함께 쓰면 뒤 절 피해가 2배예요." }, 2),
  ...cardsOf('서술어', { 터지다: '한 자리. 주변까지 피해 0.9배예요.', 빛나다: '한 자리. 0.7배, 적이 눈부셔 멈춰요.', 찌르다: '두 자리. 하나에게 피해 1.5배예요.', 얼리다: '두 자리. 0.9배, 적이 느려져요.', 훔치다: '두 자리. 피해의 5%만큼 회복해요.', 되다: '두 자리. 보어로 변해요. 두 피해를 더해 0.8배예요.', 삼다: '세 자리. 졸병을 5초 동안 내 편으로 만들어요.' }),
  ...cardsOf('서술어', { '발이 빠르다': '서술절. 6초 동안 내가 1.5배 빨리 걸어요.', '힘이 세다': '서술절. 6초 동안 내 피해가 1.4배예요.', '몸이 튼튼하다': '서술절. 6초 동안 받는 피해가 절반이에요.' }, 3),
  ...cardsOf('태', { 피동: '피해 0.75배. 겨눈 적에게서 바로 생겨서 막히지 않아요.', 사동: '맞은 적이 옆에 있는 적을 대신 때려요.' }, 1),
  ...cardsOf('시제', { '-았-': '과거. 탄알이 1.4배 빨라요.', '-겠-': '미래. 느리지만 피해가 1.2배예요.' }, 4),
  ...cardsOf('종결 어미', { '-다': '평서문. 피해가 일정해요.', '-니': '의문문. 피해가 0.5~2배로 달라져요.', '-는구나': '감탄문. 20% 확률로 피해 2배예요.' }),
  ...cardsOf('종결 어미', { '-아라': '명령문. 탄알이 겨눈 곳을 따라가요.', '-자': '청유문. 분신이 함께 쏴요.' }, 1),
  ...cardsOf('종결 어미', { '-습니다': '높임 표현. 학장님께 제대로 통해요.' }, 5),
  ...cardsOf('겹문장', { '-고': '두 절을 이어서 함께 쏴요.', '-는': '절을 안아서 주어 둘레를 돌게 해요.' }),
  ...cardsOf('겹문장', { '-지만': '두 절을 앞뒤 반대 방향으로 쏴요.', '-면': '앞 절이 맞은 자리에서 뒤 절이 터져요.', '-아서': '앞 절이 적을 쓰러뜨리면 3초 동안 뒤 절 피해가 2배예요.' }, 2),
  ...cardsOf('겹문장', { '-기': '1초 동안 힘을 모아서 안긴 절을 크게 쏴요.', '-게': '지나간 길에 안긴 절의 글자를 남겨요.', '-다고': '주어가 6초 동안 서서 안긴 문장을 대신 쏴요.' }, 3),
  ...cardsOf('독립어', { 아이고: '체력을 한 칸 회복해요.', 쉿: '적의 탄알을 지우고 4초 동안 못 쏘게 해요.', 얘들아: '지금 문장을 여덟 방향으로 쏴요.' }, 1),
];
const cardOf = id => CARDS.find(c => c.id === id);
const START_CARDS = ['별', '파도', '적', '곧장', '출렁출렁', '찌르다', '터지다', '-다'];
const UNLOCKS = { 영원한: 4, 그림자: 9, 시간: 15, 삼다: 22 };   // 원고지를 이만큼 모으면 열려요

/* ---------- 3. 조사와 활용 ---------- */
// 마지막 글자의 받침 번호. 0이면 받침이 없고, 4는 ㄴ, 8은 ㄹ, 17은 ㅂ, 20은 ㅆ이에요
const batchim = word => (word.charCodeAt(word.length - 1) - 0xAC00) % 28;
const addBatchim = (word, number) => word.slice(0, -1) + String.fromCharCode(word.charCodeAt(word.length - 1) + number);

// 받침에 맞는 조사를 붙여요. '으로/로'는 ㄹ 받침일 때도 '로'예요 (별로, 칼날로)
function josa(word, pair) {
  const [withBatchim, without] = pair.split('/'), b = batchim(word);
  return word + (b && !(pair === '으로/로' && b === 8) ? withBatchim : without);
}
// '아/어'가 붙은 꼴. 불규칙이 많아서 표로 적어 둬요 (찌르다 → 찔러, 되다 → 돼)
const WITH_A = {
  터지다: '터져', 빛나다: '빛나', 찌르다: '찔러', 얼리다: '얼려', 훔치다: '훔쳐', 되다: '돼', 삼다: '삼아', 기다리다: '기다려', 말하다: '말해',
  찔리다: '찔려', 얼려지다: '얼려져', 훔쳐지다: '훔쳐져', '발이 빠르다': '발이 빨라', '힘이 세다': '힘이 세', '몸이 튼튼하다': '몸이 튼튼해',
};
const PASSIVES = { 찌르다: '찔리다', 얼리다: '얼려지다', 훔치다: '훔쳐지다' };   // 능동 → 피동

// 서술어를 활용해요. conjugate('찌르다', '-다') → '찌른다', conjugate('찌르다', '-다', '-았-') → '찔렀다'
function conjugate(verb, ending, tense = null) {
  const withA = WITH_A[verb] || verb.slice(0, -2) + '해';                            // 표에 없으면 '-게 하다'예요
  const adjective = VERBS[verb]?.adjective || tense;                                  // 과거와 미래는 형용사처럼 '-는-' 없이 끝나요
  const stem = tense === '-았-' ? addBatchim(withA, 20) : tense === '-겠-' ? verb.slice(0, -1) + '겠' : verb.slice(0, -1), b = batchim(stem);
  const n = b ? stem + '는' : addBatchim(stem, 4);                                    // 찌르 → 찌른, 삼 → 삼는
  switch (ending) {
    case '-다': return adjective ? stem + '다' : n + '다';
    case '-다고': return (adjective ? stem : n) + '다고';
    case '-는구나': return stem + (adjective ? '구나' : '는구나');
    case '-습니다': return (b ? stem + '습' : addBatchim(stem, 17)) + '니다';
    case '-는': return adjective ? addBatchim(stem, 4) : stem + '는';
    case '-면': return stem + (b ? '으면' : '면');
    case '-아서': return withA + '서';
    case '-아라': return withA + '라';
    case '-기': return stem + '기를';
    default: return stem + ending.slice(1);                                           // -니, -고, -지만, -게, -자
  }
}

/* ---------- 4. 문장 ---------- */
const PARTS = ['관형어', '주어', '부사어', '목적어', '보어', '필수부사어', '서술어'];
const PART_NAMES = { 필수부사어: '필수 부사어', 어미: '종결 어미' };
const partName = p => PART_NAMES[p] || p;
const clause = words => Object.fromEntries([...PARTS, '태'].map(p => [p, words[p] || null]));
// main은 뒤 절(홑문장이면 문장 전체), first는 앞 절이에요. link가 없으면 first는 쓰지 않아요
const sentence = (main, ending = '-다', link = null, first = clause({})) => ({ main, first, link, ending, tense: null, call: null });
// '-기를 기다린다'와 '-다고 말한다'는 뒤 절의 서술어가 정해져 있어요
const mainOf = s => LINKS[s.link]?.verb ? { ...clause({ 관형어: s.main.관형어, 주어: s.main.주어 }), 서술어: LINKS[s.link].verb } : s.main;

let foeName = '적';                                            // 학장실에서는 '학장님'이 돼요
const setFoeName = name => { foeName = name; };
const nameOf = word => word === '적' ? foeName : word;

const showPart = {
  관형어: w => w, 주어: w => josa(w, '이/가'), 부사어: w => w, 목적어: w => josa(nameOf(w), '을/를'),
  보어: w => josa(w, '이/가'), 필수부사어: w => josa(w, '으로/로'),
};
// 절 하나를 낱말로 나눠요. before는 주어 앞에, after는 주어 뒤에 끼워 넣을 안긴 절이에요
function clauseWords(c, ending, { tense = null, subject = '이/가', before = [], after = [] } = {}) {
  const word = (text, label) => ({ text, label }), some = p => c[p] ? [word(showPart[p](c[p]), partName(p))] : [];
  const name = w => [word(josa(w, subject) + (subject === '아/야' ? ',' : ''), '주어')];
  const adverb = some('부사어'), pair = PAIRS[c.부사어] ? adverb.splice(0) : [];   // '만약'과 '비록'은 맨 앞에 와요
  let verb = c.서술어, object = some('목적어');
  if (c.태 === '피동') {                                       // 별이 적을 찌른다 → 적이 별에 찔린다
    const by = c.주어 ? [word(c.주어 + (NOUNS[c.주어].alive ? '에게' : '에'), '부사어')] : [];
    return [...pair, ...(c.목적어 ? name(nameOf(c.목적어)) : []), ...before, ...some('관형어'), ...by, ...after, ...adverb, word(conjugate(PASSIVES[verb] || verb, ending, tense), '서술어')];
  }
  if (c.태 === '사동') {                                       // 별이 적을 찌른다 → 별이 적에게 적을 찌르게 한다
    object = [...(object.length ? [word(nameOf('적') + '에게', '부사어')] : [word(josa(nameOf('적'), '을/를'), '목적어')]), ...object];
    verb = verb && verb.slice(0, -1) + '게 하다';
  }
  return [...pair, ...before, ...some('관형어'), ...(c.주어 ? name(c.주어) : []), ...after, ...adverb, ...object, ...some('보어'), ...some('필수부사어'), ...(verb ? [word(conjugate(verb, ending, tense), VERBS[verb]?.self ? '서술절' : '서술어')] : [])];
}
// 문장 전체를 낱말과 성분 이름으로 나눠요. 화면과 문장집에서 써요
function sentenceWords(s) {
  const link = LINKS[s.link], contrast = s.link === '-지만' ? '은/는' : '이/가', how = { tense: s.tense, subject: ORDERS[s.ending] ? '아/야' : contrast };
  const inner = link ? clauseWords(s.first, s.link, { subject: contrast }) : [];
  if (link?.place === 'noun') how.before = inner;
  if (link?.place === 'middle') how.after = inner;
  return [...(s.call ? [{ text: s.call + ',', label: '독립어' }] : []), ...(link?.place === 'front' ? inner : []), ...clauseWords(mainOf(s), s.ending, how)];
}
const sentenceText = s => sentenceWords(s).map(w => w.text).join(' ') + (ENDINGS[s.ending] || '');

/* ---------- 5. 문법 검사 ---------- */
// 문제가 있는 칸과 이유를 돌려줘요. 빈 목록이면 쏠 수 있어요
function checkSentence(s) {
  const problems = [], order = ORDERS[s.ending], add = (part, slot, text) => problems.push({ part, slot, text });
  const check = (part, c) => {
    const verb = VERBS[c.서술어], name = `'${c.서술어}'`;
    if (!c.주어) add(part, '주어', '주어가 필요해요. 무엇이 날아갈지 골라 주세요.');
    if (!verb) add(part, '서술어', '서술어가 필요해요. 어떻게 할지 골라 주세요.');
    for (const p of ['목적어', '보어', '필수부사어']) {
      if (verb && verb.needs.includes(p) && !c[p]) add(part, p, `${name}에는 ${josa(partName(p), '이/가')} 필요해요.`);
      if (verb && !verb.needs.includes(p) && c[p]) add(part, p, `${name}는 ${josa(partName(p), '과/와')} 함께 쓸 수 없어요.`);
    }
    const pair = PAIRS[c.부사어];
    if (pair && !(part === 'first' && s.link === pair)) add(part, '부사어', `'${c.부사어}'${batchim(c.부사어) ? '은' : '는'} '${pair}'과 짝을 이뤄야 해요.`);
    if (!verb || !c.태) return;
    if (verb.adjective) add(part, '태', `${name}는 ${c.태}문으로 만들 수 없어요.`);
    else if (c.태 === '피동' && !verb.needs.includes('목적어')) add(part, '태', `${name}는 목적어가 없어서 피동문으로 만들 수 없어요.`);
    else if (c.태 === '피동' && !PASSIVES[c.서술어]) add(part, '태', `${name}는 피동문으로 쓰지 않아요.`);
  };
  if (s.link) check('first', { ...s.first, 태: null });
  const main = mainOf(s);
  check('main', main);
  if (!s.ending) add('main', '어미', '문장을 끝맺을 종결 어미가 필요해요.');
  if (order && s.tense) add('main', '시제', `${order}에는 과거나 미래를 함께 쓸 수 없어요.`);
  if (order && VERBS[main.서술어]?.adjective) add('main', '어미', `'${main.서술어}'는 형용사라서 ${order}으로 쓸 수 없어요.`);
  if (order && s.link === '-아서') add('main', '어미', `'-아서' 뒤에는 ${order}이 올 수 없어요.`);
  return problems;
}
// 카드를 지금 문장(뒤 절)에 넣으면 어떤 문장이 되는지 봐요. 바로 넣을 수 없으면 null이에요
const SLOT_OF = { 명사: '주어', '종결 어미': '어미', 겹문장: 'link', 독립어: '독립어', 시제: '시제' };
const putWord = (s, part, slot, id) => slot === '어미' ? { ...s, ending: id } : slot === 'link' ? { ...s, link: id } : slot === '독립어' ? { ...s, call: id } : slot === '시제' ? { ...s, tense: id } : { ...s, [part]: { ...s[part], [slot]: id } };
const wordAt = (s, part, slot) => slot === '어미' ? s.ending : slot === 'link' ? s.link : slot === '독립어' ? s.call : slot === '시제' ? s.tense : s[part][slot];
function swapCard(s, id) {
  const { kind } = cardOf(id);
  if (kind === '겹문장') return null;
  const next = putWord(s, 'main', SLOT_OF[kind] || kind, id);
  return checkSentence(next).length ? null : next;
}

/* ---------- 6. 피해 계산 ---------- */
const countParts = c => PARTS.filter(p => c[p]).length;
const samePattern = (a, b) => PARTS.every(p => !a[p] === !b[p]);
const modifier = c => MODIFIERS[c.관형어] || { times: 1 };
const CHARGE = 2.8, DROP = .25, HELPER = .4, HELPER_TIME = 6, CLONE = .65;   // 명사절, 부사절, 인용절, 분신의 피해 배율
// 국문과는 문법 보너스의 효과가 20% 커져요. 1.2배 → 1.24배, 0.8배 → 0.76배
const bonusTimes = (times, major) => major === '국문' ? 1 + (times - 1) * 1.2 : times;
const pairTimes = (s, major) => s.link && PAIRS[s.first.부사어] === s.link ? bonusTimes(2, major) : 1;

// 절 하나가 한 발로 주는 피해 (목적어와 보너스는 빼고)
function clauseDamage(c) {
  const base = NOUNS[c.주어].damage + (c.서술어 === '되다' ? NOUNS[c.보어].damage : 0);
  return base * modifier(c).times * VERBS[c.서술어].times * (c.태 === '피동' ? .75 : 1);
}
const clauseTotal = c => clauseDamage(c) * (modifier(c).count || 1) * (1 + (modifier(c).burn || 0)) * (c.목적어 ? OBJECTS[c.목적어].times : 1);

function sentenceStats(s, major = null) {
  const main = mainOf(s), front = LINKS[s.link]?.place === 'front';
  // 안긴 절은 통째로 성분 하나로 세요. 그래서 안은문장은 이어진문장보다 자주 쏴요
  const parts = countParts(main) + (front ? countParts(s.first) : s.link ? 1 : 0);
  let damage = clauseTotal(main), interval = .2 + .1 * parts, bonus = null;
  const first = s.link ? clauseTotal(s.first) : 0, pair = pairTimes(s, major);
  if (front) damage = first + damage * pair;
  if (pair > 1) bonus = '호응';
  if (s.link === '-는') damage += first / 2;
  if (s.link === '-게') damage += first * DROP * 2;                                    // 길에 남긴 글자는 두 개쯤 맞는다고 봐요
  if (s.link === '-기') { damage = first * CHARGE; interval += 1; }
  if (s.link === '-다고') { interval = 3; damage = first * HELPER * HELPER_TIME / (.2 + .1 * countParts(s.first)); }
  if (!s.link && main.관형어 && main.부사어) { bonus = '알찬 문장'; damage *= bonusTimes(1.2, major); }
  if (s.link === '-고' && samePattern(s.first, main)) { bonus = '나란한 문장'; interval *= bonusTimes(.8, major); }
  if (s.tense === '-겠-') damage *= 1.2;
  if (s.ending === '-자') damage *= CLONE * 2;
  return { parts, damage, interval, dps: damage / interval, bonus };
}
// 종결 표현: 의문문은 들쭉날쭉, 감탄문은 가끔 두 배
function endingTimes(ending, rnd) {
  if (ending === '-니') return .5 + rnd() * 1.5;
  if (ending === '-는구나') return rnd() < .2 ? 2 : 1;
  return 1;
}
// 바로 앞에 쏜 능동문과 같은 내용의 피동문인지 봐요. 그러면 피해가 1.5배가 돼요
const isPassiveOf = (s, before) => !!before && s.main.태 === '피동' && before.main.태 !== '피동' && ['주어', '목적어', '서술어'].every(p => s.main[p] === before.main[p]);
// 이 문장을 쏘면 주인공이 얻는 힘 (서술절)
const selfPowers = s => [...(s.link ? [s.first] : []), mainOf(s)].map(c => VERBS[c.서술어]?.self).filter(Boolean);

/* ---------- 7. 문법 설명: 책상에서 지금 문장에 쓰인 문법을 한 줄로 알려줘요 ---------- */
const LINK_NOTES = {
  '-고': "이어진문장이에요. '-고'는 두 절을 나란히 이어요.", '-지만': "이어진문장이에요. '-지만'은 두 절을 반대되는 뜻으로 이어요.", '-면': "이어진문장이에요. '-면'은 앞 절을 조건으로 만들어요.", '-아서': "이어진문장이에요. '-아서'는 앞 절을 까닭으로 만들어요.",
  '-는': '관형절을 안은 문장이에요. 안긴 절이 주어를 꾸며요.', '-기': "명사절을 안은 문장이에요. 안긴 절이 '기다리다'의 목적어가 돼요.", '-게': '부사절을 안은 문장이에요. 안긴 절이 서술어를 꾸며요.', '-다고': '인용절을 안은 문장이에요. 남의 말을 옮겨요.',
};
function explain(s) {
  const c = mainOf(s), name = nameOf(c.목적어 || '');
  if (c.태 === '피동') return `피동문이에요. 목적어 '${name}'${batchim(name) ? '이' : '가'} 주어가 되고, 주어 '${c.주어}'${batchim(c.주어) ? '은' : '는'} 부사어가 됐어요.`;
  if (c.태 === '사동') return `사동문이에요. ${josa(c.주어, '이/가')} 남에게 시키는 문장이 됐어요.`;
  if (s.link) return LINK_NOTES[s.link];
  if (VERBS[c.서술어].self) return `서술절을 안은 문장이에요. '${c.서술어}'가 통째로 서술어예요.`;
  if (s.tense) return s.tense === '-았-' ? "과거 시제예요. '-았/었-'은 이미 일어난 일을 나타내요." : "미래 시제예요. '-겠-'은 앞으로 일어날 일을 나타내요.";
  return { '-아라': '명령문이에요. 듣는 이가 주어라서 이름을 불러요.', '-자': '청유문이에요. 함께 하자고 권하는 문장이에요.', '-습니다': '높임 표현이에요. 듣는 사람을 높여요.' }[s.ending] || '';
}
