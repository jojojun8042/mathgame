/* ================================================================
   규칙: 문법, 피해, 움직임, 적. 화면은 하나도 모르는 코드예요.
   숫자를 바꾸고 싶으면 이 파일의 표만 고치면 돼요.
   ================================================================ */

/* ---------- 1. 카드 표 ---------- */
// 명사: 주어, 보어, 필수 부사어 칸에 들어가요
const NOUNS = {
  별:     { damage: 10, speed: 640, radius: 18, push: 60 },
  파도:   { damage: 14, speed: 400, radius: 30, push: 420 },
  고양이: { damage: 8,  speed: 560, radius: 24, push: 90, bounce: 1 },   // 벽에 한 번 튕겨요
  칼날:   { damage: 12, speed: 720, radius: 20, push: 60, pierce: 1 },   // 적 하나를 뚫어요
  그림자: { damage: 9,  speed: 520, radius: 24, push: 40, ghost: true }, // 벽을 지나가요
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
const ADVERBS = ['곧장', '출렁출렁', '빙글빙글', '오락가락', '우수수'];
// needs: 서술어가 꼭 필요로 하는 성분. 이게 서술어의 자릿수예요 (주어까지 더해서 한 자리, 두 자리, 세 자리)
const VERBS = {
  터지다: { needs: [], times: .9, splash: 120 },
  빛나다: { needs: [], times: .7, blind: 2 },
  찌르다: { needs: ['목적어'], times: 1.5 },
  얼리다: { needs: ['목적어'], times: .9, slow: 2 },
  훔치다: { needs: ['목적어'], times: 1, heal: .05 },
  되다:   { needs: ['보어'], times: .8 },
  삼다:   { needs: ['목적어', '필수부사어'], times: 0, ally: 5 },
};
const ENDINGS = { '-다': '.', '-니': '?', '-는구나': '!' };
const LINKS = ['-고', '-는'];

const CARDS = [
  ...Object.entries({ 별: '작고 빨라요', 파도: '크고 느려요. 적을 밀어내요', 고양이: '벽에 한 번 튕겨요', 칼날: '적 하나를 뚫고 지나가요', 그림자: '벽을 지나가요' })
    .map(([id, info]) => ({ id, kind: '명사', info: `피해 ${NOUNS[id].damage}. ${info}.` })),
  ...Object.entries({ 적: '맞은 적에게 통해요.', 방패: '방패와 책을 부숴요. 적 피해는 절반이에요.', 빈틈: '보스에게 1.5배, 졸병에게 0.8배예요.', 시간: '적 대신 적의 탄알에 통해요.' })
    .map(([id, info]) => ({ id, kind: '목적어', info })),
  ...Object.entries({ 거대한: '크기와 피해가 1.5배예요.', 수많은: '세 발을 쏴요. 한 발 피해는 절반이에요.', 뜨거운: '2초 동안 피해를 30% 더 줘요.', 영원한: '두 배 멀리 날아가요.' })
    .map(([id, info]) => ({ id, kind: '관형어', info })),
  ...Object.entries({ 곧장: '똑바로 날아가요.', 출렁출렁: '물결치며 날아가요.', 빙글빙글: '원을 그리며 나아가요.', 오락가락: '갔다가 되돌아와요.', 우수수: '겨눈 곳 위에서 쏟아져요.' })
    .map(([id, info]) => ({ id, kind: '부사어', info })),
  ...Object.entries({ 터지다: '한 자리. 주변까지 피해 0.9배예요.', 빛나다: '한 자리. 0.7배, 적이 눈부셔 멈춰요.', 찌르다: '두 자리. 하나에게 피해 1.5배예요.', 얼리다: '두 자리. 0.9배, 적이 느려져요.', 훔치다: '두 자리. 피해의 5%만큼 회복해요.', 되다: '두 자리. 보어로 변해요. 두 피해를 더해 0.8배예요.', 삼다: '세 자리. 졸병을 5초 동안 내 편으로 만들어요.' })
    .map(([id, info]) => ({ id, kind: '서술어', info })),
  ...Object.entries({ '-다': '평서문. 피해가 일정해요.', '-니': '의문문. 피해가 0.5~2배로 달라져요.', '-는구나': '감탄문. 20% 확률로 피해 2배예요.' })
    .map(([id, info]) => ({ id, kind: '종결 어미', info })),
  { id: '-고', kind: '겹문장', info: '두 절을 이어서 함께 쏴요.' },
  { id: '-는', kind: '겹문장', info: '절을 안아서 주어 둘레를 돌게 해요.' },
];
const START_CARDS = ['별', '파도', '적', '곧장', '출렁출렁', '찌르다', '터지다', '-다'];
const UNLOCKS = { 영원한: 4, 그림자: 9, 시간: 15, 삼다: 22 };   // 원고지를 이만큼 모으면 열려요

/* ---------- 2. 국어 문법 ---------- */
// 마지막 글자의 받침 번호. 0이면 받침이 없고, 8이면 ㄹ이에요
const batchim = word => (word.charCodeAt(word.length - 1) - 0xAC00) % 28;

// 받침에 맞는 조사를 붙여요. '으로/로'는 ㄹ 받침일 때도 '로'예요 (별로, 칼날로)
function josa(word, pair) {
  const [withBatchim, without] = pair.split('/'), b = batchim(word);
  return word + (b && !(pair === '으로/로' && b === 8) ? withBatchim : without);
}

// 서술어를 활용해요. conjugate('찌르다', '-다') → '찌른다'
function conjugate(verb, ending) {
  const stem = verb.slice(0, -1);
  if (ending !== '-다') return stem + ending.slice(1);
  if (batchim(stem)) return stem + '는다';                                   // 삼다 → 삼는다
  return stem.slice(0, -1) + String.fromCharCode(stem.charCodeAt(stem.length - 1) + 4) + '다';   // 받침 ㄴ을 넣어요: 르 → 른
}

const PARTS = ['관형어', '주어', '부사어', '목적어', '보어', '필수부사어', '서술어'];
const PART_NAMES = { 필수부사어: '필수 부사어', 어미: '종결 어미' };
const partName = p => PART_NAMES[p] || p;
const clause = words => Object.fromEntries(PARTS.map(p => [p, words[p] || null]));
// main은 뒤 절(홑문장이면 문장 전체), first는 앞 절이에요. link가 없으면 first는 쓰지 않아요
const sentence = (main, ending = '-다', link = null, first = clause({})) => ({ main, first, link, ending });

const showPart = {
  관형어: w => w, 주어: w => josa(w, '이/가'), 부사어: w => w, 목적어: w => josa(w, '을/를'),
  보어: w => josa(w, '이/가'), 필수부사어: w => josa(w, '으로/로'),
};
const clauseText = (c, ending) => PARTS.filter(p => c[p]).map(p => p === '서술어' ? conjugate(c[p], ending) : showPart[p](c[p])).join(' ');
const sentenceText = s => (s.link ? clauseText(s.first, s.link) + ' ' : '') + clauseText(s.main, s.ending) + ENDINGS[s.ending];

// 문장을 낱말과 성분 이름으로 나눠요. 화면과 문장집에서 써요
function sentenceWords(s) {
  const split = (c, ending) => PARTS.filter(p => c[p]).map(p => ({ text: p === '서술어' ? conjugate(c[p], ending) : showPart[p](c[p]), label: partName(p) }));
  return [...(s.link ? split(s.first, s.link) : []), ...split(s.main, s.ending)];
}
// 문법 검사. 문제가 있는 칸과 이유를 돌려줘요. 빈 목록이면 쏠 수 있어요
function checkSentence(s) {
  const problems = [];
  const check = (part, c) => {
    const verb = VERBS[c.서술어];
    if (!c.주어) problems.push({ part, slot: '주어', text: '주어가 필요해요. 무엇이 날아갈지 골라 주세요.' });
    if (!verb) problems.push({ part, slot: '서술어', text: '서술어가 필요해요. 어떻게 할지 골라 주세요.' });
    for (const p of ['목적어', '보어', '필수부사어']) {
      if (verb && verb.needs.includes(p) && !c[p]) problems.push({ part, slot: p, text: `'${c.서술어}'에는 ${josa(partName(p), '이/가')} 필요해요.` });
      if (verb && !verb.needs.includes(p) && c[p]) problems.push({ part, slot: p, text: `'${c.서술어}'는 ${partName(p)}와 함께 쓸 수 없어요.` });
    }
  };
  if (s.link) check('first', s.first);
  check('main', s.main);
  if (!s.ending) problems.push({ part: 'main', slot: '어미', text: '문장을 끝맺을 종결 어미가 필요해요.' });
  return problems;
}

/* ---------- 3. 피해 계산 ---------- */
const countParts = c => PARTS.filter(p => c[p]).length;
const samePattern = (a, b) => PARTS.every(p => !a[p] === !b[p]);
const modifier = c => MODIFIERS[c.관형어] || { times: 1 };

// 절 하나가 한 발로 주는 피해 (목적어와 보너스는 빼고)
function clauseDamage(c) {
  const base = NOUNS[c.주어].damage + (c.서술어 === '되다' ? NOUNS[c.보어].damage : 0);
  return base * modifier(c).times * VERBS[c.서술어].times;
}
function sentenceStats(s) {
  const total = c => clauseDamage(c) * (modifier(c).count || 1) * (1 + (modifier(c).burn || 0)) * (c.목적어 ? OBJECTS[c.목적어].times : 1);
  // 안긴 절은 통째로 관형어 하나로 세요. 그래서 안은문장은 이어진문장보다 자주 쏴요
  const parts = countParts(s.main) + (s.link === '-고' ? countParts(s.first) : s.link === '-는' ? 1 : 0);
  let damage = total(s.main), interval = .2 + .1 * parts, bonus = null;
  if (s.link === '-고') damage += total(s.first);
  if (s.link === '-는') damage += total(s.first) / 2;
  if (!s.link && s.main.관형어 && s.main.부사어) { bonus = '알찬 문장'; damage *= 1.2; }
  if (s.link === '-고' && samePattern(s.first, s.main)) { bonus = '나란한 문장'; interval *= .8; }
  return { parts, damage, interval, dps: damage / interval, bonus };
}
// 종결 표현: 의문문은 들쭉날쭉, 감탄문은 가끔 두 배
function endingTimes(ending, rnd) {
  if (ending === '-니') return .5 + rnd() * 1.5;
  if (ending === '-는구나') return rnd() < .2 ? 2 : 1;
  return 1;
}

/* ---------- 4. 방 ---------- */
const RULER_H = 18;
const makeRoom = (name, rulers, books, waves) => ({ name, w: 1280, h: 720, ground: 610, rulers: rulers.map(([x, y, w]) => ({ x, y, w })), books: books ? { x: books, y: 546, w: 70, h: 64 } : null, waves });
// waves: 차례로 나오는 적들. [종류, x, 발판의 y]
const ROOMS = [
  makeRoom('수학관 1/5', [[250, 480, 230], [540, 405, 190], [820, 480, 250]], null,
    [[['plus', 900], ['plus', 1100]], [['plus', 700], ['plus', 950], ['plus', 1160]]]),
  makeRoom('수학관 2/5', [[160, 480, 220], [520, 380, 240], [900, 480, 240]], 640,
    [[['root', 1000], ['plus', 820]], [['root', 1020, 480], ['root', 640, 380], ['plus', 1150]]]),
  makeRoom('수학관 3/5', [[300, 470, 200], [600, 350, 220], [880, 470, 230]], null,
    [[['abs', 900]], [['abs', 820], ['root', 980, 470], ['plus', 1160]]]),
  makeRoom('수학관 4/5', [[120, 480, 200], [430, 380, 180], [700, 480, 200], [980, 380, 200]], 560,
    [[['plus', 740], ['plus', 920], ['plus', 1120]], [['root', 1080, 380], ['root', 800, 480], ['plus', 1000]], [['abs', 860], ['plus', 720], ['plus', 1160]]]),
  makeRoom('수학관 5/5', [[220, 470, 220], [540, 340, 200], [850, 470, 220]], null,
    [[['abs', 800], ['root', 960, 470]], [['root', 640, 340], ['root', 1000, 470], ['plus', 1160]], [['abs', 760], ['abs', 1120], ['plus', 920]]]),
  makeRoom('적분 교수의 방', [[180, 480, 220], [530, 360, 220], [880, 480, 220]], null, [[['boss', 1120]]]),
];
const PRACTICE = makeRoom('시험장', [[250, 480, 230], [540, 405, 190], [820, 330, 330]], 880, [[['dummy', 1130], ['dummy', 960, 330], ['dummy', 1060, 330]]]);

/* ---------- 5. 주인공 ---------- */
const HERO = { half: 17, h: 76, walk: 300, jump: 820, gravity: 2000, rollSpeed: 640, rollTime: .36, rollWait: .6 };
const newHero = () => ({ x: 90, y: 610, vy: 0, onGround: true, face: 1, roll: 0, rollWait: 0, walking: false, hp: 100, safe: 0 });

const overBooks = (x, half, books) => books && x + half > books.x && x - half < books.x + books.w;
// 몸을 옆으로 dx만큼 옮기고 떨어뜨려요. 주인공과 적이 같이 써요. 책에 막히면 true를 돌려줘요
function moveBody(p, half, dx, dt, room) {
  const { books } = room, oldX = p.x, oldY = p.y;
  let stuck = false;
  p.x = Math.max(half, Math.min(room.w - half, p.x + dx));
  if (overBooks(p.x, half, books) && p.y > books.y) { p.x = oldX < books.x + books.w / 2 ? books.x - half : books.x + books.w + half; stuck = true; }
  p.vy += HERO.gravity * dt;
  p.y += p.vy * dt;
  p.onGround = false;
  const floors = [room.ground, ...room.rulers.filter(r => p.x > r.x && p.x < r.x + r.w).map(r => r.y)];
  if (overBooks(p.x, half, books)) floors.push(books.y);
  for (const y of floors.sort((a, b) => a - b)) {
    if (p.vy >= 0 && oldY <= y && p.y >= y) { p.y = y; p.vy = 0; p.onGround = true; break; }
  }
  return stuck;
}
function stepHero(p, input, dt, room) {
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  p.walking = dir !== 0;
  p.roll -= dt; p.rollWait -= dt; p.safe -= dt;
  if (dir && p.roll <= 0) p.face = dir;
  if (input.roll && p.rollWait <= 0) { p.roll = HERO.rollTime; p.rollWait = HERO.rollWait; }
  if (input.jump && p.onGround) p.vy = -HERO.jump;
  moveBody(p, HERO.half, (p.roll > 0 ? p.face * HERO.rollSpeed : dir * HERO.walk) * dt, dt, room);
}

/* ---------- 6. 글자 탄알 ---------- */
const RANGE = 1100;
// 문장 하나로 쏘는 탄알들을 만들어요. aim은 { angle, x, y }: 겨눈 각도와 겨눈 자리
function newVolley(s, x, y, aim, rnd) {
  const stats = sentenceStats(s), times = endingTimes(s.ending, rnd) * (stats.bonus === '알찬 문장' ? 1.2 : 1);
  const volley = { sentence: s, dealt: 0 };
  return (s.link === '-고' ? [s.first, s.main] : [s.main]).flatMap(c => {
    const mod = modifier(c), noun = NOUNS[c.주어], n = mod.count || 1;
    return Array.from({ length: n }, (_, i) => {
      const spread = i - (n - 1) / 2, falls = c.부사어 === '우수수';
      return {
        clause: c, word: c.주어, noun, volley, times, size: mod.size || 1, radius: noun.radius * (mod.size || 1),
        inner: s.link === '-는' ? s.first : null,                             // 안긴 절
        startX: falls ? aim.x + spread * 80 : x, startY: falls ? -30 : y, angle: falls ? Math.PI / 2 : aim.angle + spread * .16,
        x: falls ? aim.x + spread * 80 : x, y: falls ? -30 : y,
        d: 0, range: RANGE * (mod.life || 1), age: 0, bounce: noun.bounce || 0, pierce: noun.pierce || 0, hit: [], alive: true, blocked: null,
      };
    });
  });
}
// 부사어가 정하는 길. d만큼 갔을 때 앞으로 얼마나(along), 옆으로 얼마나(side) 가 있는지 계산해요
function bulletSpot(b) {
  const adverb = b.clause.부사어, d = b.d;
  let along = d, side = 0;
  if (adverb === '출렁출렁') side = -42 * Math.sin(d / 300 * Math.PI * 2);
  if (adverb === '빙글빙글') { along = d * .8 + 46 * Math.sin(d / 40); side = -46 * (1 - Math.cos(d / 40)); }
  if (adverb === '오락가락') { const lap = d % 1040; along = lap < 520 ? lap : 1040 - lap; }
  if (Math.cos(b.angle) < 0) side = -side;                                    // 왼쪽으로 쏴도 위로 먼저 휘어요
  return { x: b.startX + Math.cos(b.angle) * along - Math.sin(b.angle) * side, y: b.startY + Math.sin(b.angle) * along + Math.cos(b.angle) * side };
}
const wallAt = (x, y, room) => {
  const inside = (r, h) => r && x > r.x && x < r.x + r.w && y > r.y && y < r.y + h;
  return y > room.ground ? 'ground' : inside(room.books, room.books && room.books.h) ? 'books' : room.rulers.some(r => inside(r, RULER_H)) ? 'ruler' : null;
};
function stepBullet(b, dt, room) {
  b.age += dt;
  b.d += b.noun.speed * dt;
  if (b.clause.서술어 === '되다' && b.word === b.clause.주어 && b.d > 240) {   // 날아가다 보어로 변해요
    b.word = b.clause.보어; b.noun = NOUNS[b.word]; b.radius = b.noun.radius * b.size; b.bounce = b.noun.bounce || 0; b.pierce = b.noun.pierce || 0;
  }
  const old = { x: b.x, y: b.y };
  Object.assign(b, bulletSpot(b));
  const wall = b.noun.ghost ? null : wallAt(b.x, b.y, room), out = b.x < 0 || b.x > room.w || (b.y < 0 && b.clause.부사어 !== '우수수');
  if ((wall || out) && b.bounce > 0) {                                        // 부딪힌 쪽을 뒤집어서 다시 날아가요
    const dx = b.x - old.x, dy = b.y - old.y, flat = wall ? !wallAt(b.x, old.y, room) : b.y < 0;
    b.bounce--; b.angle = flat ? Math.atan2(-dy, dx) : Math.atan2(dy, -dx);
    Object.assign(b, { startX: old.x, startY: old.y, x: old.x, y: old.y, d: 0 });
  } else if (wall) { b.blocked = wall; b.alive = false; }
  else if (b.d > b.range || b.x < -60 || b.x > room.w + 60 || b.y < -90 || b.y > room.h + 40) b.alive = false;
}

/* ---------- 7. 맞히기 ---------- */
const distance = (b, e) => Math.hypot(Math.max(e.x - e.half - b.x, 0, b.x - e.x - e.half), Math.max(e.y - e.h - b.y, 0, b.y - e.y));
const canHit = e => !e.gone && e.hp > 0;
// 절댓값 방패는 머리 위만 비어 있어요
const guarded = (e, b) => e.shield && b.y > e.y - e.h * .9;

// 절 하나의 효과를 적 하나에게 줘요
function affect(c, times, b, e) {
  const verb = VERBS[c.서술어], object = OBJECTS[c.목적어] || { times: 1 }, mod = modifier(c);
  if (object.breaks && e.shield) e.shield = false;
  if (guarded(e, b)) return { enemy: e, damage: 0, heal: 0, blocked: true };
  let damage = clauseDamage(c) * times * (e.type === 'boss' && object.boss ? object.boss : object.times);
  if (e.type === 'root' && damage > 1) damage = Math.sqrt(damage);
  if (verb.slow) e.slow = verb.slow;
  if (verb.blind) e.blind = e.type === 'boss' ? .5 : verb.blind;
  if (verb.ally && e.type !== 'boss' && e.type !== 'dummy') { e.ally = verb.ally; e.allyAs = c.필수부사어; }
  if (mod.burn) e.burn = { left: 2, dps: damage * mod.burn / 2 };
  if (e.type !== 'boss' && e.type !== 'dummy' && !e.still) e.pushed = Math.sign(Math.cos(b.angle) || 1) * b.noun.push;
  e.hp -= damage; e.sway = 1; b.volley.dealt += damage;
  return { enemy: e, damage, heal: verb.heal ? damage * verb.heal : 0 };
}
// 탄알이 무엇에 맞았는지 보고, 맞은 기록을 돌려줘요
function strike(b, enemies, shots, room) {
  const c = b.clause, verb = VERBS[c.서술어], object = OBJECTS[c.목적어] || {};
  if (b.blocked === 'books' && object.breaks) room.books = null;
  if (object.onlyShots) {                                                     // '시간을': 적의 탄알에만 통해요
    let heal = 0;
    for (const s of shots) if (s.alive && !s.slowed && Math.hypot(s.x - b.x, s.y - b.y) < b.radius + 60) {
      if (c.서술어 === '얼리다') { s.vx *= .35; s.vy *= .35; s.slowed = true; } else { s.alive = false; if (verb.heal) heal += 3; }
    }
    return heal ? [{ enemy: null, damage: 0, heal }] : [];
  }
  const touched = !b.blocked && enemies.find(e => canHit(e) && !(e.ally > 0) && !b.hit.includes(e.id) && distance(b, e) <= b.radius);
  if (!touched && !(b.blocked && verb.splash)) return [];
  const log = [], land = (part, times) => {
    const splash = VERBS[part.서술어].splash;
    for (const e of splash ? enemies.filter(e => canHit(e) && !(e.ally > 0) && distance(b, e) <= splash * b.size) : touched ? [touched] : []) log.push(affect(part, times, b, e));
  };
  land(c, b.times);
  if (b.inner) land(b.inner, b.times / 2);
  if (touched && b.pierce > 0 && !log[0].blocked) { b.pierce--; b.hit.push(touched.id); } else b.alive = false;
  return log;
}

/* ---------- 8. 적 ---------- */
const KINDS = {
  plus:  { hp: 40, half: 30, h: 80, speed: 95 },
  root:  { hp: 20, half: 28, h: 96, speed: 80 },
  abs:   { hp: 50, half: 44, h: 104, speed: 60, shield: true },
  boss:  { hp: 1000, half: 52, h: 180, speed: 0 },
  dummy: { hp: Infinity, half: 35, h: 130, speed: 0, still: true },
};
let nextId = 1;
const newEnemy = (type, x, y = 610) => ({ id: nextId++, type, x, y, vy: 0, onGround: true, face: -1, ...KINDS[type], maxHp: KINDS[type].hp, slow: 0, blind: 0, ally: 0, burn: null, pushed: 0, sway: 0, cool: 1.4, phase: 'rest', clock: 1.2, calls: 0, gone: false });

// 적분 교수의 곡선: 사인 함수에서 0보다 큰 부분만 써요. 그 아래 넓이가 위험해요
const curveHeight = (x, curve) => Math.max(0, curve.height * Math.sin((x - curve.shift) / curve.width * Math.PI * 2));
const underCurve = (p, curve, room) => room.ground - p.y < curveHeight(p.x, curve) - 6;

function stepBoss(e, hero, dt, enemies, shots, rnd) {
  const angry = e.hp < e.maxHp / 2;
  e.face = hero.x < e.x ? -1 : 1;
  e.clock -= dt * (e.slow > 0 ? .6 : 1);
  if (e.phase === 'shoot' && e.blind <= 0) {                                  // dx를 부채꼴로 던져요
    e.cool -= dt;
    if (e.cool <= 0) {
      e.cool = angry ? .22 : .32;
      const a = Math.atan2(hero.y - 40 - (e.y - 110), hero.x - e.x) + (rnd() - .5) * .7;
      shots.push({ x: e.x, y: e.y - 110, vx: Math.cos(a) * 290, vy: Math.sin(a) * 290, word: 'dx', alive: true });
    }
  }
  if (e.hp < e.maxHp * (e.calls ? .33 : .66) && e.calls < 2) {                // 체력이 줄면 졸병을 불러요
    e.calls++;
    for (const x of [420, 860]) enemies.push(Object.assign(newEnemy('plus', x), { wait: .8 }));
  }
  if (e.clock > 0) return;
  if (e.phase === 'rest') {
    e.phase = 'draw'; e.clock = 1.5;
    e.curve = { height: 150 + rnd() * (angry ? 130 : 70), width: angry ? 460 : 640, shift: rnd() * 640 };
  } else if (e.phase === 'draw') { e.phase = 'fill'; e.clock = 1.1; }
  else if (e.phase === 'fill') { e.phase = 'shoot'; e.clock = angry ? 2 : 1.6; e.cool = .3; e.curve = null; }
  else { e.phase = 'rest'; e.clock = angry ? .7 : 1.1; if (!e.still) e.x = hero.x > 640 ? 150 + rnd() * 120 : 1130 - rnd() * 120; }
}

// 적들을 dt초만큼 움직여요. 적이 쏜 탄알은 shots에 넣어요
function stepEnemies(enemies, hero, dt, room, shots, rnd) {
  for (const e of enemies) {
    if (e.gone) continue;
    e.sway = Math.max(0, e.sway - dt * 2.2);
    if (e.wait > 0) { e.wait -= dt; continue; }
    for (const k of ['slow', 'blind', 'ally']) e[k] -= dt;
    if (e.burn) { const t = Math.min(dt, e.burn.left); e.hp -= e.burn.dps * t; e.burn.left -= t; if (e.burn.left <= 0) e.burn = null; }
    if (e.hp <= 0) { e.gone = true; continue; }
    if (e.still) continue;
    if (e.type === 'boss') { stepBoss(e, hero, dt, enemies, shots, rnd); continue; }

    const mine = e.ally > 0, prey = mine ? enemies.filter(o => o !== e && canHit(o) && !(o.ally > 0)).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0] : hero;
    let dir = 0;
    if (prey && e.blind <= 0) {
      const dx = prey.x - e.x, far = Math.abs(dx);
      dir = Math.sign(dx);
      if (e.type === 'root' && !mine) { e.face = dir || 1; dir = far < 300 ? -dir : far > 560 ? dir : 0; }
      else if (far < 24) dir = prey.y > e.y + 60 ? e.face : 0;                // 바로 아래에 있으면 가던 쪽으로 걸어 내려가요
      if (e.type !== 'root' || mine) e.face = dir || e.face;
      e.cool -= dt;
      if (e.type === 'root' && !mine && e.cool <= 0) {
        e.cool = 2.2 + rnd() * .6;
        const a = Math.atan2(hero.y - 40 - (e.y - 60), hero.x - e.x);
        shots.push({ x: e.x, y: e.y - 60, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, word: '√', alive: true });
      }
      if (e.type === 'plus' && e.cool <= 0 && e.onGround && prey.y < e.y - 90 && far < 320) { e.vy = -800; e.cool = 1.8; }
      if (mine && far < e.half + prey.half + 14 && Math.abs(prey.y - e.y) < 90) { prey.hp -= 14 * dt; prey.sway = Math.max(prey.sway, .4); if (prey.hp <= 0) prey.gone = true; }
    }
    const stuck = moveBody(e, e.half, (dir * e.speed * (e.slow > 0 ? .4 : 1) + e.pushed) * dt, dt, room);
    if (stuck && e.onGround && dir) e.vy = -620;
    e.pushed *= Math.max(0, 1 - 6 * dt);
  }
  // 덧셈 졸병 둘이 닿으면 하나로 더해져요
  const adders = enemies.filter(e => e.type === 'plus' && canHit(e) && !(e.ally > 0) && !(e.wait > 0));
  for (const a of adders) for (const b of adders) {
    if (a.id >= b.id || a.gone || b.gone || Math.abs(a.x - b.x) > a.half + b.half || Math.abs(a.y - b.y) > 60) continue;
    a.hp += b.hp; a.maxHp += b.maxHp; a.half = Math.min(62, a.half * 1.22); a.h = Math.min(150, a.h * 1.22); a.x = (a.x + b.x) / 2; a.merged = 1; b.gone = b.absorbed = true;
  }
}
function moveShots(shots, dt, room) {
  for (const s of shots) {
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < 0 || s.x > room.w || s.y < 0 || wallAt(s.x, s.y, room)) s.alive = false;
  }
}
// 주인공이 맞았는지 보고 받은 피해를 돌려줘요. 구르는 동안과 맞은 직후에는 안전해요
function hurtHero(p, enemies, shots, room) {
  if (p.roll > 0 || p.safe > 0) return 0;
  const near = (x, y, pad) => Math.abs(x - p.x) < HERO.half + pad && y > p.y - HERO.h - pad && y < p.y + pad;
  let damage = 0;
  const shot = shots.find(s => s.alive && near(s.x, s.y, 10));
  if (shot) { shot.alive = false; damage = 10; }
  for (const e of enemies) {
    if (!canHit(e) || e.ally > 0 || e.wait > 0 || e.type === 'dummy') continue;
    if (Math.abs(e.x - p.x) < e.half * .8 + HERO.half && p.y > e.y - e.h && p.y - HERO.h < e.y) damage = 20;
    if (e.phase === 'fill' && e.curve && underCurve(p, e.curve, room)) damage = 20;
  }
  if (damage) { p.hp -= damage; p.safe = 1.1; }
  return damage;
}

/* ---------- 9. 책장과 원고지 ---------- */
const openCards = pages => CARDS.map(c => c.id).filter(id => !(UNLOCKS[id] > pages));
const HINTS = [['수많은'], ['방패', '우수수'], ['거대한', '빙글빙글'], ['훔치다', '얼리다'], ['빈틈']];
// 방을 끝내면 나오는 카드 3장. 한 장은 다음 방에 도움이 되는 카드예요
function offerCards(owned, roomIndex, pages, rnd) {
  const pool = openCards(pages).filter(id => !owned.includes(id) && (roomIndex >= 2 || !LINKS.includes(id)));
  const pick = list => list[Math.floor(rnd() * list.length)];
  const offer = [];
  const hint = (HINTS[roomIndex] || []).filter(id => pool.includes(id));
  if (hint.length) offer.push(pick(hint));
  while (offer.length < Math.min(3, pool.length)) {
    const id = pick(pool);
    if (!offer.includes(id) && !(LINKS.includes(id) && rnd() < .4)) offer.push(id);
  }
  return offer;
}

// 카드를 지금 문장(뒤 절)에 넣으면 어떤 문장이 되는지 봐요. 바로 넣을 수 없으면 null이에요
function swapCard(s, id) {
  const { kind } = CARDS.find(c => c.id === id), slot = kind === '명사' ? '주어' : kind;
  const next = slot === '종결 어미' ? { ...s, ending: id } : PARTS.includes(slot) ? { ...s, main: { ...s.main, [slot]: id } } : null;
  return next && !checkSentence(next).length ? next : null;
}

/* ---------- 10. 휴대폰 조작 계산 ---------- */
// 화면을 90도 돌려서 보여줄 때는 손가락 자리도 같이 돌려요. wide는 돌리기 전 화면의 너비예요
const playPoint = (x, y, turned, wide) => turned ? [y, wide - x] : [x, y];

// 왼쪽 스틱을 (dx, dy)만큼 밀었을 때 무엇을 하는지. flick이 꺼져 있으면 걷기만 해요
const stickMoves = (dx, dy, flick) => ({ left: dx < -12, right: dx > 12, jump: flick && dy < -30, roll: flick && dy > 30 });

// 조준 도움. angle이 null이면(끌지 않고 눌렀으면) 가장 가까운 적을, 아니면 그쪽에 가까운 적을 겨눠요
function helpAim(angle, from, enemies, room) {
  const targets = enemies.filter(e => canHit(e) && !(e.ally > 0) && !(e.wait > 0)).map(e => {
    const dx = e.x - from.x, dy = e.y - e.h / 2 - from.y, far = Math.hypot(dx, dy);
    let clear = true;
    for (let d = 40; d < far - e.half; d += 16) if (wallAt(from.x + dx * d / far, from.y + dy * d / far, room)) { clear = false; break; }
    const a = Math.atan2(dy, dx), turn = angle === null ? 0 : Math.abs(Math.atan2(Math.sin(a - angle), Math.cos(a - angle)));
    return { angle: a, far, clear, turn };
  });
  if (angle === null) return targets.sort((a, b) => b.clear - a.clear || a.far - b.far)[0] || null;
  return targets.filter(t => t.turn < .35).sort((a, b) => a.turn - b.turn)[0] || { angle, far: null };
}

// 버튼마다 가운데 자리(x, y)와 크기(w, h)를 정해요. 게임 화면 양옆의 검은 자리에 아래부터 쌓고, 위가 모자라면 안쪽으로 옮겨요
// custom은 설정에서 직접 옮긴 자리예요. 화면 크기에 대한 비율(0~1)로 기억해요
const sideWidth = w => Math.max(96, Math.min(132, w * .14));
function buttonSpots(w, h, size, custom) {
  const gap = 8, big = Math.min((sideWidth(w) - 12) * size, h * .4), tall = 48 * size, spots = {};
  const stack = right => {
    const edge = from => right ? w - 6 - from : 6 + from;                       // 바깥쪽에서 from만큼 들어온 자리
    let up = h - gap - big - gap, inner = h - gap;
    spots[right ? 'stick' : 'walk'] = { x: edge(big / 2), y: h - gap - big / 2, w: big, h: big };
    return (names, high) => {
      const wide = (big - 6 * (names.length - 1)) / names.length, fits = up - high >= 60;
      names.forEach((name, i) => { spots[name] = { x: edge((fits ? 0 : big + gap) + i * (wide + 6) + wide / 2), y: (fits ? up : inner) - high / 2, w: wide, h: high }; });
      if (fits) up -= high + gap; else inner -= high + gap;
    };
  };
  const right = stack(true), left = stack(false);
  right(['jump'], tall); right(['roll'], tall); left(['swap'], tall); left(['skill', 'call'], 44 * size);
  for (const [name, at] of Object.entries(custom)) if (spots[name]) Object.assign(spots[name], { x: at.x * w, y: at.y * h });
  for (const b of Object.values(spots)) { b.x = Math.max(b.w / 2, Math.min(w - b.w / 2, b.x)); b.y = Math.max(b.h / 2, Math.min(h - b.h / 2, b.y)); }
  return spots;
}
