/* ================================================================
   전투 규칙: 주인공, 글자 탄알, 맞히기, 적. 화면은 하나도 모르는 코드예요.
   보스는 boss.js에, 방은 places.js에 있어요.
   ================================================================ */

/* ---------- 1. 몸: 주인공과 적이 같이 써요. y는 발끝의 높이예요 ---------- */
const RULER_H = 18;    // 발판의 두께
const CEILING = 36;    // 뒤집혔을 때 서는 천장의 높이
const HERO = { half: 17, h: 76, walk: 300, jump: 820, gravity: 2000, rollSpeed: 640, rollTime: .36, rollWait: .6 };
// power: 서술절로 얻은 힘이 몇 초 남았는지
const newHero = () => ({ x: 90, y: 610, vy: 0, h: HERO.h, half: HERO.half, onGround: true, face: 1, roll: 0, rollWait: 0, walking: false, hp: 100, safe: 0, flip: false, power: { fast: 0, strong: 0, tough: 0, fury: 0 } });

// flip이면 위아래가 뒤집혀서 천장에 서 있어요
const topOf = e => e.flip ? e.y : e.y - e.h;
const bottomOf = e => e.flip ? e.y + e.h : e.y;
const middleOf = e => (topOf(e) + bottomOf(e)) / 2;

const overBooks = (x, half, books) => books && x + half > books.x && x - half < books.x + books.w;
// 몸을 옆으로 dx만큼 옮기고 떨어뜨려요. 책에 막히면 true를 돌려줘요
function moveBody(p, half, dx, dt, room) {
  const { books } = room, flip = !!room.flip, down = flip ? -1 : 1;
  if (!!p.flip !== flip) { p.y += flip ? -p.h : p.h; p.vy = 0; p.flip = flip; }      // 중력이 막 뒤집혔어요
  const oldX = p.x, oldY = p.y;
  let stuck = false;
  p.x = Math.max(half, Math.min(room.w - half, p.x + dx));
  if (overBooks(p.x, half, books) && p.y > books.y) { p.x = oldX < books.x + books.w / 2 ? books.x - half : books.x + books.w + half; stuck = true; }
  p.vy += HERO.gravity * dt * down;
  p.y += p.vy * dt;
  p.onGround = false;
  const over = room.rulers.filter(r => p.x > r.x && p.x < r.x + r.w);
  const floors = flip ? [CEILING, ...over.map(r => r.y + RULER_H)] : [room.ground, ...over.map(r => r.y)];
  if (overBooks(p.x, half, books)) floors.push(books.y);
  for (const y of floors.sort((a, b) => (a - b) * down)) {
    if (p.vy * down >= 0 && (y - oldY) * down >= 0 && (p.y - y) * down >= 0) { p.y = y; p.vy = 0; p.onGround = true; break; }
  }
  return stuck;
}
function stepHero(p, input, dt, room) {
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  p.walking = dir !== 0;
  p.roll -= dt; p.rollWait -= dt; p.safe -= dt;
  for (const k in p.power) p.power[k] = Math.max(0, p.power[k] - dt);
  if (dir && p.roll <= 0) p.face = dir;
  if (input.roll && p.rollWait <= 0) { p.roll = HERO.rollTime; p.rollWait = HERO.rollWait; }
  if (input.jump && p.onGround) p.vy = room.flip ? HERO.jump : -HERO.jump;
  moveBody(p, HERO.half, (p.roll > 0 ? p.face * HERO.rollSpeed : dir * HERO.walk * (p.power.fast > 0 ? 1.5 : 1)) * dt, dt, room);
}

/* ---------- 2. 글자 탄알 ---------- */
const RANGE = 1100;
// 절 하나로 탄알을 만들어요. more에는 문장의 짜임이 정한 특별한 성질이 들어가요
function makeBullets(c, x, y, aim, times, volley, more = {}) {
  if (VERBS[c.서술어].self) return [];                                         // 서술절은 탄알이 없어요
  const mod = modifier(c), noun = NOUNS[c.주어], n = mod.count || 1, size = (mod.size || 1) * (more.big || 1);
  return Array.from({ length: n }, (_, i) => {
    const spread = i - (n - 1) / 2, falls = c.부사어 === '우수수', startX = falls ? aim.x + spread * 80 : x, startY = falls ? -30 : y;
    return {
      clause: c, word: c.주어, noun, volley, times, size, radius: noun.radius * size, pace: 1,
      startX, startY, x: startX, y: startY, angle: falls ? Math.PI / 2 : aim.angle + spread * .16,
      d: 0, range: RANGE * (mod.life || 1), age: 0, delay: 0, dropped: 0, bounce: noun.bounce || 0, pierce: noun.pierce || 0, hit: [], alive: true, blocked: null, ...more,
    };
  });
}
// 피동문의 탄알은 겨눈 자리에서 가장 가까운 적에게서 바로 생겨요
function passiveBullets(c, aim, times, volley, enemies = []) {
  const away = e => Math.hypot(e.x - aim.x, middleOf(e) - aim.y) - e.half;
  const target = enemies.filter(e => canHit(e) && !(e.ally > 0) && !(e.wait > 0)).sort((a, b) => away(a) - away(b))[0];
  if (!target || away(target) > 240) return [];
  return makeBullets({ ...c, 부사어: null }, target.x, middleOf(target), aim, times, volley, { direct: true, target: target.id, left: .2 }).map((b, i, all) => Object.assign(b, { x: b.x + (i - (all.length - 1) / 2) * 24 }));
}
/* 문장 하나로 쏘는 탄알들을 만들어요.
   aim은 { angle, x, y }: 겨눈 각도와 겨눈 자리
   me는 { major: 학과, before: 바로 앞에 쏜 문장, power: 주인공의 힘, enemies } */
function newVolley(s, x, y, aim, rnd, me = {}) {
  const stats = sentenceStats(s, me.major), main = mainOf(s), first = s.first, joined = LINKS[s.link]?.place === 'front';
  const volley = { sentence: s, dealt: 0, deep: !!LINKS[s.link]?.deep, tense: ERA_OF[s.tense], power: me.power || {} };
  let times = endingTimes(s.ending, rnd);
  if (stats.bonus === '알찬 문장') times *= bonusTimes(1.2, me.major);
  if (s.tense === '-겠-') times *= 1.2;
  if (me.power?.strong > 0) times *= 1.4;
  if (isPassiveOf(s, me.before)) times *= bonusTimes(1.5, me.major);
  const pair = pairTimes(s, me.major), selfFirst = s.link && VERBS[first.서술어].self;
  const how = { pace: s.tense === '-았-' ? 1.4 : s.tense === '-겠-' ? .75 : 1, guided: s.ending === '-아라' };

  const fire = (px, t) => {
    const make = (c, times, more = {}, at = aim) => makeBullets(c, px, y, at, times, volley, { ...how, ...more });
    const fly = (more = {}) => main.태 === '피동' ? passiveBullets(main, aim, t * (joined ? pair : 1), volley, me.enemies) : make(main, t * (joined ? pair : 1), more);
    switch (s.link) {
      case '-고': return [...make(first, t), ...fly()];
      case '-지만': return [...make(first, t, {}, { angle: aim.angle + Math.PI, x: 2 * px - aim.x, y: aim.y }), ...fly()];
      case '-면': return selfFirst ? fly() : make(first, t, { then: main, thenTimes: t * pair });
      case '-아서': return [...make(first, t, { cause: true }), ...fly({ delay: .2, result: true })];
      case '-는': return fly({ inner: first });
      case '-게': return fly({ trail: first });
      case '-기': return make(first, t * CHARGE, { delay: 1, big: 1.6 });
      case '-다고': return [];                                                // 대신 쏘는 친구가 나와요 (newHelper)
      default: return fly();
    }
  };
  if (s.ending !== '-자') return fire(x, times);
  return [...fire(x, times * CLONE), ...fire(cloneX(x, aim.angle), times * CLONE)];   // 분신이 함께 쏴요
}
const cloneX = (x, angle) => x - (Math.cos(angle) < 0 ? -1 : 1) * 110;

// 부사어가 정하는 길. d만큼 갔을 때 앞으로 얼마나(along), 옆으로 얼마나(side) 가 있는지 계산해요
function pathOf(b) {
  const adverb = b.clause.부사어, d = b.d;
  let along = d, side = 0;
  if (adverb === '출렁출렁') side = -34 * Math.sin(d / 300 * Math.PI * 2);
  if (adverb === '빙글빙글') { along = d * .8 + 46 * Math.sin(d / 40); side = -46 * (1 - Math.cos(d / 40)); }
  if (adverb === '오락가락') { const lap = d % 1040; along = lap < 520 ? lap : 1040 - lap; }
  return { along, side: Math.cos(b.angle) < 0 ? -side : side };                 // 왼쪽으로 쏴도 위로 먼저 휘어요
}
function bulletSpot(b) {
  const { along, side } = pathOf(b);
  return { x: b.startX + Math.cos(b.angle) * along - Math.sin(b.angle) * side, y: b.startY + Math.sin(b.angle) * along + Math.cos(b.angle) * side };
}
// 명령문: 길의 방향을 겨눈 곳으로 조금씩 돌려요
function turnBullet(b, aim, dt) {
  const { along } = pathOf(b), x = b.startX + Math.cos(b.angle) * along, y = b.startY + Math.sin(b.angle) * along;
  if (Math.hypot(aim.x - x, aim.y - y) < 40) return;
  const want = Math.atan2(aim.y - y, aim.x - x), turn = Math.atan2(Math.sin(want - b.angle), Math.cos(want - b.angle));
  b.angle += Math.max(-5 * dt, Math.min(5 * dt, turn));
  b.startX = x - Math.cos(b.angle) * along; b.startY = y - Math.sin(b.angle) * along;
}
const wallAt = (x, y, room) => {
  const inside = (r, h) => r && x > r.x && x < r.x + r.w && y > r.y && y < r.y + h;
  return y > room.ground ? 'ground' : inside(room.books, room.books && room.books.h) ? 'books' : room.rulers.some(r => inside(r, RULER_H)) ? 'ruler' : null;
};
function stepBullet(b, dt, room, aim = null) {
  if (b.delay > 0) { b.delay -= dt; return; }                                   // 힘을 모으는 중이에요
  b.age += dt;
  if (b.left !== undefined) { b.left -= dt; if (b.left <= 0) b.alive = false; return; }   // 제자리에 있는 글자
  if (b.guided && aim) turnBullet(b, aim, dt);
  b.d += b.noun.speed * b.pace * dt;
  if (b.clause.서술어 === '되다' && b.word === b.clause.주어 && b.d > 240) {   // 날아가다 보어로 변해요
    b.word = b.clause.보어; b.noun = NOUNS[b.word]; b.radius = b.noun.radius * b.size; b.bounce = b.noun.bounce || 0; b.pierce = b.noun.pierce || 0;
  }
  const old = { x: b.x, y: b.y };
  Object.assign(b, bulletSpot(b));
  b.moveX = b.x - old.x;                                                        // 지금 어느 쪽으로 가는지
  if (b.trail && b.d - b.dropped > 130) { b.dropped = b.d; leaveWord(b); }       // 부사절: 지나간 길에 글자를 남겨요
  const wall = b.noun.ghost ? null : wallAt(b.x, b.y, room), out = b.x < 0 || b.x > room.w || (b.y < 0 && b.clause.부사어 !== '우수수');
  if ((wall || out) && b.bounce > 0) {                                          // 부딪힌 쪽을 뒤집어서 다시 날아가요
    const dx = b.x - old.x, dy = b.y - old.y, flat = wall ? !wallAt(b.x, old.y, room) : b.y < 0;
    b.bounce--; b.angle = flat ? Math.atan2(-dy, dx) : Math.atan2(dy, -dx);
    Object.assign(b, { startX: old.x, startY: old.y, x: old.x, y: old.y, d: 0, dropped: 0 });
  } else if (wall) { b.blocked = wall; b.alive = false; }
  else if (b.d > b.range || b.x < -60 || b.x > room.w + 60 || b.y < -90 || b.y > room.h + 40) b.alive = false;
}

// 안긴 절의 글자를 그 자리에 1.6초 동안 남겨요. 새 탄알은 b.drops에 담아 두면 게임이 가져가요
function leaveWord(b) {
  const [word] = makeBullets(b.trail, b.x, b.y, { angle: 0, x: b.x, y: b.y }, b.times * DROP, b.volley, { left: 1.6, big: 1.4 });
  if (word) b.drops = [Object.assign(word, { x: b.x, y: b.y })];
}

// 인용절: "고양이가 별이 적을 찌른다고 말한다." 고양이가 서서 안긴 문장을 대신 쏴요
const newHelper = (s, x, y) => ({ word: s.main.주어, x, y, sentence: sentence(s.first), left: HELPER_TIME, cool: .2 });
function stepHelper(h, dt, enemies, room, rnd, me) {
  h.left -= dt; h.cool -= dt;
  const target = h.cool <= 0 && h.left > 0 && helpAim(null, h, enemies, room);
  if (!target) return [];
  h.cool = sentenceStats(h.sentence).interval;
  const volley = newVolley(h.sentence, h.x, h.y, { angle: target.angle, x: h.x + Math.cos(target.angle) * target.far, y: h.y + Math.sin(target.angle) * target.far }, rnd, { ...me, enemies, before: null });
  for (const b of volley) { b.times *= HELPER; b.volley.deep = true; }
  return volley;
}

/* ---------- 3. 맞히기 ---------- */
const distance = (b, e) => Math.hypot(Math.max(e.x - e.half - b.x, 0, b.x - e.x - e.half), Math.max(topOf(e) - b.y, 0, b.y - bottomOf(e)));
const canHit = e => !e.gone && e.hp > 0;
// 절댓값 방패는 머리 위만 비어 있어요. 피동문은 방패 안쪽에서 생기니까 막지 못해요
const guarded = (e, b) => e.shield && !b.direct && Math.abs(b.y - e.y) < e.h * .9;

/* 적마다 다른 규칙이에요. 받는 피해에 곱할 수를 돌려줘요.
   문법에 맞는 방법을 쓰면 크고, 아니면 작아요 */
const ERA_OF = { '-았-': '과거', null: '현재', '-겠-': '미래' };
const RULES = {
  root: (e, b, damage) => damage > 1 ? Math.sqrt(damage) / damage : 1,          // 제곱근
  acid: e => e.hot > 0 && e.cold > 0 ? 1.6 : .35,                               // 뜨거움과 차가움이 함께 있어야 해요
  links: (e, b) => b.volley.sentence.link === e.want ? 1.3 : .25,               // 지금 통하는 연결 어미
  shell: (e, b) => b.volley.deep ? 1.1 : .3,                                    // 안긴 절만 속까지 닿아요
  era: (e, b) => b.volley.tense === e.era ? 1.2 : .2,                           // 같은 시제
};
// 탄알을 되돌려 보내요: 같은 글자가 적의 탄알이 돼요. hurt는 주인공이 다치는 양이에요 (다른 탄알은 10)
const reflect = (b, shots) => shots.push({ x: b.x, y: b.y, vx: -Math.cos(b.angle) * 330, vy: -Math.sin(b.angle) * 330 - 40, word: b.word, hurt: 5, alive: true });

// 절 하나의 효과를 적 하나에게 줘요. 맞은 기록을 log에 적어요
function affect(c, times, b, e, log) {
  const verb = VERBS[c.서술어], object = OBJECTS[c.목적어] || { times: 1 }, mod = modifier(c), sturdy = e.boss || e.type === 'dummy';
  if (object.breaks && e.shield) e.shield = false;
  if (guarded(e, b)) return log.push({ enemy: e, damage: 0, heal: 0, blocked: true });
  // 뜨거운 글자가 얼릴 수는 없어요. 그래서 뜨거움과 차가움은 서로 다른 절에서 와야 해요
  if (mod.burn && !verb.slow) e.hot = 2.5;
  if (verb.slow && !mod.burn) e.cold = 2.5;
  let damage = clauseDamage(c) * times * (e.boss && object.boss ? object.boss : object.times);
  const rule = RULES[e.rule] ? RULES[e.rule](e, b, damage) : 1;
  damage *= e.soft ? Math.max(.5, rule) : rule;
  if (e.honor && b.volley.sentence.ending !== '-습니다') damage *= .5;            // 학장님께는 높임 표현을 써야 해요
  if (verb.slow) e.slow = verb.slow;
  if (verb.blind) e.blind = e.boss ? .5 : verb.blind;
  if (verb.ally && !sturdy) { e.ally = verb.ally; e.allyAs = c.필수부사어; }
  if (mod.burn) e.burn = { left: 2, dps: damage * mod.burn / 2 };
  if (!sturdy && !e.still) e.pushed = Math.sign(Math.cos(b.angle) || 1) * b.noun.push;
  e.hp -= damage; e.sway = 1; e.deep = b.volley.deep; b.volley.dealt += damage;
  log.push({ enemy: e, damage, heal: verb.heal ? damage * verb.heal : 0 });
}
// 탄알이 무엇에 맞았는지 보고, 맞은 기록을 돌려줘요
function strike(b, enemies, shots, room) {
  if (b.delay > 0) return [];
  const c = b.clause, verb = VERBS[c.서술어], object = OBJECTS[c.목적어] || {}, open = e => canHit(e) && !(e.ally > 0);
  if (b.blocked === 'books' && object.breaks) room.books = null;
  if (object.onlyShots) {                                                       // '시간을': 적의 탄알에만 통해요
    let heal = 0;
    for (const s of shots) if (s.alive && !s.slowed && Math.hypot(s.x - b.x, s.y - b.y) < b.radius + 60) {
      if (c.서술어 === '얼리다') { s.vx *= .35; s.vy *= .35; s.slowed = true; if (s.path) s.path.pace *= .35; } else { s.alive = false; if (verb.heal) heal += 3; }
    }
    return heal ? [{ enemy: null, damage: 0, heal }] : [];
  }
  const touched = b.target ? enemies.find(e => e.id === b.target && open(e)) : !b.blocked && enemies.find(e => open(e) && !b.hit.includes(e.id) && distance(b, e) <= b.radius);
  if (!touched && !(b.blocked && (verb.splash || b.then && VERBS[b.then.서술어].splash))) return [];
  const log = [], times = b.times * (b.result && b.volley.power.fury > 0 ? 2 : 1), flies = !b.direct && b.left === undefined;
  const behind = touched && !touched.boss && b.moveX * touched.face > 0;         // 반작용 졸병의 판은 앞에만 있어요
  if (touched?.rule === 'mirror' && flies && !behind) {                         // 반작용: 날아온 탄알은 되돌아가요
    b.alive = false; reflect(b, shots);
    if (!touched.soft) return [{ enemy: touched, damage: 0, heal: 0, blocked: true, reflected: true }];
  }
  const land = (part, times) => {
    const { splash } = VERBS[part.서술어];
    if (VERBS[part.서술어].self) return;
    if (part.태 === '사동' && touched) {                                        // 사동문: 맞은 적이 옆에 있는 적을 때려요
      const other = enemies.filter(e => e !== touched && open(e) && Math.abs(e.x - touched.x) < 460).sort((p, q) => Math.abs(p.x - touched.x) - Math.abs(q.x - touched.x))[0];
      affect(part, times * (other ? .4 : .7), b, touched, log);
      if (other) { affect(part, times * 1.2, b, other, log); log.at(-1).from = touched; }
      return;
    }
    for (const e of splash ? enemies.filter(e => open(e) && (e === touched || e.rule !== 'mirror' || !flies || distance(b, e) > b.radius) && distance(b, e) <= splash * b.size) : touched ? [touched] : []) affect(part, times, b, e, log);
  };
  land(c, times);
  if (b.inner) land(b.inner, times / 2);
  if (b.trail && touched) leaveWord(b);
  if (b.then) for (let i = 0; i < (modifier(b.then).count || 1); i++) land(b.then, b.thenTimes);
  if (b.cause && log.some(h => h.enemy && h.enemy.hp <= 0)) b.volley.power.fury = 3;
  if (b.left !== undefined && !b.direct) { if (touched) b.hit.push(touched.id); }   // 길에 남은 글자는 적마다 한 번씩 맞혀요
  else if (touched && b.pierce > 0 && !log[0]?.blocked && b.alive && !b.direct) { b.pierce--; b.hit.push(touched.id); } else b.alive = false;
  return log;
}

/* ---------- 4. 적 ---------- */
// name은 이름, hint는 책상에서 알려주는 푸는 방법이에요
const KINDS = {
  plus:    { name: '덧셈 졸병', hint: "둘이 닿으면 합쳐져요. 주어를 '파도'로 바꿔서 떨어뜨리세요.", hp: 40, half: 30, h: 80, speed: 95 },
  root:    { name: '제곱근 졸병', hint: "센 한 발을 제곱근으로 줄여요. '수많은'으로 여러 발을 쏘세요.", hp: 20, half: 28, h: 96, speed: 80, rule: 'root' },
  abs:     { name: '절댓값 방패병', hint: "옆에서 오는 글자를 막아요. '방패'로 부수거나 '우수수'로 위에서 쏘세요.", hp: 50, half: 44, h: 104, speed: 60, shield: true },
  mirror:  { name: '반작용 졸병', hint: '앞에서 날아온 글자를 되돌려 보내요. 피동문을 쓰거나, 굴러서 뒤로 간 다음 쏘세요.', hp: 36, half: 32, h: 92, speed: 70, rule: 'mirror', turnTime: .6 },
  flask:   { name: '산염기 졸병', hint: "'뜨거운' 절과 '얼리다' 절을 이어서 함께 맞히세요.", hp: 44, half: 32, h: 92, speed: 62, rule: 'acid' },
  cell:    { name: '세포', hint: '그냥 쓰러뜨리면 둘로 나뉘어요. 안은문장으로 핵까지 맞히세요.', hp: 44, half: 38, h: 72, speed: 85 },
  layer:   { name: '지층 졸병', hint: '머리 위에 적힌 시대와 같은 시제의 문장이 통해요.', hp: 44, half: 36, h: 72, speed: 74, rule: 'era' },
  boss:    { hp: 1000, half: 52, h: 180, speed: 0, boss: true },
  gravity: { hp: 1200, half: 52, h: 180, speed: 0, boss: true },
  element: { hp: 1300, half: 52, h: 180, speed: 0, boss: true, rule: 'links' },
  gene:    { hp: 1500, half: 52, h: 180, speed: 0, boss: true, rule: 'shell' },
  plate:   { hp: 1500, half: 52, h: 180, speed: 0, boss: true, rule: 'era' },
  dean:    { hp: 2300, half: 56, h: 190, speed: 0, boss: true, honor: true, soft: true },
  dummy:   { hp: Infinity, half: 35, h: 130, speed: 0, still: true },
};
let nextId = 1;
// level은 몇 번째 장소인지예요. 뒤로 갈수록 졸병이 튼튼해져요
function newEnemy(type, x, y = 610, level = 0) {
  const kind = KINDS[type], hp = kind.boss ? kind.hp : kind.hp * (1 + level * .3);
  return { id: nextId++, type, x, y, vy: 0, onGround: true, face: -1, ...kind, hp, maxHp: hp, slow: 0, blind: 0, ally: 0, frozen: 0, hot: 0, cold: 0, burn: null, pushed: 0, sway: 0, cool: 1.4, turning: 0, phase: 'rest', clock: 1.2, calls: 0, gone: false };
}
// 서 있는 층의 시대. 판이 갈라졌으면 판마다, 아니면 높이마다 달라요
function eraAt(e, room) {
  if (room.plates) return (room.plates.find(p => e.x < p.x + p.w) || room.plates.at(-1)).era;
  return e.y > 540 ? '과거' : e.y > 420 ? '현재' : '미래';
}
const shootAt = (e, hero, shots, speed, word, more = {}) => {
  const y = more.y ?? middleOf(e), a = Math.atan2(middleOf(hero) - y, hero.x - e.x) + (more.turn || 0);
  shots.push({ x: e.x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, word, alive: true, ...more.shot });
};

// 적들을 dt초만큼 움직여요. 적이 쏜 탄알은 shots에 넣어요
function stepEnemies(enemies, hero, dt, room, shots, rnd) {
  const up = room.flip ? 1 : -1;                                                // 뛰어오르는 방향
  for (const e of enemies) {
    if (e.gone) continue;
    e.sway = Math.max(0, e.sway - dt * 2.2);
    if (e.wait > 0) { e.wait -= dt; continue; }
    for (const k of ['slow', 'blind', 'ally', 'hot', 'cold']) e[k] -= dt;
    if (e.burn) { const t = Math.min(dt, e.burn.left); e.hp -= e.burn.dps * t; e.burn.left -= t; if (e.burn.left <= 0) e.burn = null; }
    if (e.hp <= 0) { e.gone = true; splitCell(e, enemies); continue; }
    if (e.rule === 'era') e.era = eraAt(e, room);
    if (e.frozen > 0) { e.frozen -= dt; continue; }                             // 철학과의 '왜?'에 걸렸어요
    if (e.boss) { if (!e.still) stepBoss(e, { hero, dt, room, enemies, shots, rnd }); continue; }
    if (e.still) continue;

    const mine = e.ally > 0, prey = mine ? enemies.filter(o => o !== e && canHit(o) && !(o.ally > 0)).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0] : hero;
    let dir = 0;
    if (prey && e.blind <= 0) {
      const dx = prey.x - e.x, far = Math.abs(dx), above = (prey.y - e.y) * up, shy = (e.type === 'root' || e.type === 'flask') && !mine;
      dir = Math.sign(dx);
      if (shy) { e.face = dir || 1; dir = far < 300 ? -dir : far > 560 ? dir : 0; }                  // 멀리서 쏘는 적은 거리를 둬요
      else if (far < 24) dir = above < -60 ? e.face : 0;                        // 바로 아래에 있으면 가던 쪽으로 걸어 내려가요
      if (!shy && dir && dir !== e.face) {
        e.turning += dt;                                                        // 판이 무거운 반작용 졸병은 천천히 돌아서요. 그동안 등이 비어요
        if (e.turning >= (e.turnTime || 0)) { e.face = dir; e.turning = 0; } else dir = 0;
      } else if (dir) e.turning = 0;
      e.cool -= dt;
      if (shy && e.cool <= 0) {
        e.cool = 2.2 + rnd() * .6;
        if (e.type === 'root') shootAt(e, hero, shots, 270, '√', { y: e.y + up * 60 });
        else { const t = Math.max(.7, far / 380); shots.push({ x: e.x, y: middleOf(e), vx: dx / t, vy: up * 420, gy: -up * (840 / t), word: '용액', alive: true }); }   // 포물선으로 던져요
      }
      const jumps = { plus: above > 90 && far < 320, cell: true, layer: true }[e.type];
      if (jumps && e.cool <= 0 && e.onGround) {
        if (e.type === 'layer' && e.y !== room.ground && rnd() < .4) e.y -= up * 4;                    // 한 층 아래로 내려가요
        else e.vy = up * (e.type === 'cell' ? 560 : 820);
        e.cool = e.type === 'cell' ? 1.1 + rnd() * .5 : e.type === 'layer' ? 1.8 + rnd() * 1.4 : 1.8;
      }
      if (mine && far < e.half + prey.half + 14 && Math.abs(prey.y - e.y) < 90) { prey.hp -= 14 * dt; prey.sway = Math.max(prey.sway, .4); }
    }
    const stuck = moveBody(e, e.half, (dir * e.speed * (e.slow > 0 ? .4 : 1) + e.pushed) * dt, dt, room);
    if (stuck && e.onGround && dir) e.vy = up * 620;
    e.pushed *= Math.max(0, 1 - 6 * dt);
  }
  // 덧셈 졸병 둘이 닿으면 하나로 더해져요
  const adders = enemies.filter(e => e.type === 'plus' && canHit(e) && !(e.ally > 0) && !(e.wait > 0));
  for (const a of adders) for (const b of adders) {
    if (a.id >= b.id || a.gone || b.gone || Math.abs(a.x - b.x) > a.half + b.half || Math.abs(a.y - b.y) > 60) continue;
    a.hp += b.hp; a.maxHp += b.maxHp; a.half = Math.min(62, a.half * 1.22); a.h = Math.min(150, a.h * 1.22); a.x = (a.x + b.x) / 2; a.merged = 1; b.gone = b.absorbed = true;
  }
}
// 세포는 겉만 맞고 쓰러지면 작은 세포 둘로 나뉘어요. 두 번까지 나뉘어요
function splitCell(e, enemies) {
  if (e.type !== 'cell' || e.deep || (e.small || 0) >= 2) return;
  e.absorbed = true;
  for (const side of [-1, 1]) enemies.push(Object.assign(newEnemy('cell', e.x + side * 30, e.y), { small: (e.small || 0) + 1, hp: e.maxHp / 2, maxHp: e.maxHp / 2, half: e.half * .78, h: e.h * .78, pushed: side * 260, vy: -260, wait: .1, flip: e.flip }));
}
function moveShots(shots, dt, room) {
  if (room.hush > 0) { room.hush -= dt; for (const s of shots) s.alive = false; }   // '쉿'
  for (const s of shots) {
    if (s.path) { stepBullet(s.path, dt, room); s.x = s.path.x; s.y = s.path.y; if (!s.path.alive) s.alive = false; continue; }   // 베낀 문장은 문장의 길로 날아가요
    s.vy += (s.gy || 0) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < 0 || s.x > room.w || s.y < 0 || s.y > room.ground || !s.ghost && wallAt(s.x, s.y, room)) s.alive = false;
  }
}
// 주인공이 맞았는지 보고 받은 피해를 돌려줘요. 구르는 동안과 맞은 직후에는 안전해요
function hurtHero(p, enemies, shots, room) {
  if (p.roll > 0 || p.safe > 0) return 0;
  const top = topOf(p), bottom = bottomOf(p), near = (x, y, pad) => Math.abs(x - p.x) < HERO.half + pad && y > top - pad && y < bottom + pad;
  let damage = 0;
  const shot = shots.find(s => s.alive && near(s.x, s.y, s.wide || 10));
  if (shot) { shot.alive = false; damage = shot.hurt || 10; }
  for (const e of enemies) {
    if (!canHit(e) || e.ally > 0 || e.wait > 0 || e.frozen > 0 || e.type === 'dummy') continue;
    if (Math.abs(e.x - p.x) < e.half * .8 + HERO.half && bottom > topOf(e) && top < bottomOf(e)) damage = 20;
    if (e.phase === 'fill' && e.curve && underCurve(p, e.curve, room)) damage = 20;
    if (e.phase === 'erupt' && onQuake(p, e, room)) damage = 20;
  }
  if (damage && p.power.tough > 0) damage /= 2;
  if (damage) { p.hp -= damage; p.safe = 1.3; }
  return damage;
}

/* ---------- 5. 방마다 한 번 쓰는 특수기 ---------- */
// 독립어: 문장 맨 앞에서 부르거나 감탄하는 말
function useCall(word, hero, room) {
  if (word === '아이고') hero.hp = Math.min(100, hero.hp + 20);
  if (word === '쉿') room.hush = 4;
}
// '얘들아': 지금 문장을 여덟 방향으로 쏴요
const callVolley = (s, x, y, rnd, me) => Array.from({ length: 8 }, (_, i) => {
  const angle = i * Math.PI / 4, plain = s.link === '-다고' ? sentence(s.first) : { ...s, main: { ...s.main, 태: null } };
  return newVolley(plain, x, y, { angle, x: x + Math.cos(angle) * 300, y: y + Math.sin(angle) * 300 }, rnd, me).slice(0, 1).map(b => Object.assign(b, { times: b.times * .7, delay: 0 }));
}).flat();
// 철학과: 적들이 2초 동안 생각에 잠겨요
const askWhy = enemies => { for (const e of enemies) if (!e.gone) e.frozen = 2; };

/* ---------- 6. 휴대폰 조작 계산 ---------- */
// 화면을 90도 돌려서 보여줄 때는 손가락 자리도 같이 돌려요. wide는 돌리기 전 화면의 너비예요
const playPoint = (x, y, turned, wide) => turned ? [y, wide - x] : [x, y];

// 왼쪽 스틱을 (dx, dy)만큼 밀었을 때 무엇을 하는지. flick이 꺼져 있으면 걷기만 해요
const stickMoves = (dx, dy, flick) => ({ left: dx < -12, right: dx > 12, jump: flick && dy < -30, roll: flick && dy > 30 });

// 조준 도움. angle이 null이면(끌지 않고 눌렀으면) 가장 가까운 적을, 아니면 그쪽에 가까운 적을 겨눠요
function helpAim(angle, from, enemies, room) {
  const targets = enemies.filter(e => canHit(e) && !(e.ally > 0) && !(e.wait > 0)).map(e => {
    const dx = e.x - from.x, dy = middleOf(e) - from.y, far = Math.hypot(dx, dy);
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
