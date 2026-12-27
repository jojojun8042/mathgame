/* ================================================================
   보스: 교수 다섯 명과 이과대 학장.
   공격(ATTACKS)을 하나씩 만들어 두고, 보스마다 골라서 써요. 학장은 다섯 가지를 차례로 써요.
   ================================================================ */
const BOSSES = {
  boss:    { name: '적분 교수', attack: 'curve', calls: 'plus' },
  gravity: { name: '중력 교수', attack: 'apples', calls: 'mirror' },
  element: { name: '주기율 교수', attack: 'columns', calls: 'flask' },
  gene:    { name: '유전자 교수', attack: 'copies', calls: 'cell' },
  plate:   { name: '판 교수', attack: 'quake', calls: 'layer' },
  dean:    { name: '이과대 학장', chapters: [
    { rule: 'root', attack: 'curve', text: '첫째 규칙, 제곱근' }, { rule: 'mirror', attack: 'apples', text: '둘째 규칙, 반작용' }, { rule: 'links', attack: 'columns', text: '셋째 규칙, 결합' },
    { rule: 'shell', attack: 'copies', text: '넷째 규칙, 복제' }, { rule: 'era', attack: 'quake', text: '다섯째 규칙, 지층' },
  ] },
};

function stepBoss(e, world) {
  const { hero, dt, room, enemies, shots } = world, info = BOSSES[e.type];
  world.angry = e.hp < e.maxHp / 2;
  world.slow = e.slow > 0 ? .6 : 1;
  e.face = hero.x < e.x ? -1 : 1;
  if (info.chapters) {                                                          // 학장: 체력이 5분의 1씩 줄 때마다 규칙이 바뀌어요
    const chapter = Math.min(4, Math.floor((1 - e.hp / e.maxHp) * 5));
    if (chapter !== e.chapter) {
      Object.assign(e, info.chapters[chapter], { chapter, announce: info.chapters[chapter].text, phase: 'rest', clock: 1.4, curve: null, quakes: null, columns: null });
      Object.assign(room, { flip: false, warn: null, plates: null }); shots.length = 0;
    }
  } else {
    e.attack = info.attack;
    if (e.hp < e.maxHp * (e.calls ? .33 : .66) && e.calls < 2) {                // 체력이 줄면 졸병을 불러요
      e.calls++;
      for (const x of e.calls === 1 ? [640] : [420, 860]) enemies.push(Object.assign(newEnemy(info.calls, x, 610, room.level || 0), { wait: .8 }));
    }
  }
  ATTACKS[e.attack](e, world);
  moveBody(e, e.half, 0, dt, room);
}
// 주인공과 반대쪽으로 자리를 옮겨요
const walkAway = (e, { hero, rnd }) => { e.x = hero.x > 640 ? 150 + rnd() * 120 : 1130 - rnd() * 120; };

// 적분 교수의 곡선: 사인 함수에서 0보다 큰 부분만 써요. 그 아래 넓이가 위험해요
const curveHeight = (x, curve) => Math.max(0, curve.height * Math.sin((x - curve.shift) / curve.width * Math.PI * 2));
const underCurve = (p, curve, room) => room.ground - p.y < curveHeight(p.x, curve) - 6;
// 흔들리는 판 위에 서 있는지
const onQuake = (p, e, room) => p.y > room.ground - 60 && (e.quakes || []).some(i => p.x >= room.plates[i].x && p.x < room.plates[i].x + room.plates[i].w);

const ELEMENTS = ['H', 'He', 'Li', 'C', 'N', 'O', 'Na', 'Fe'];
const ERAS = ['과거', '현재', '미래'];
const shuffle = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const ATTACKS = {
  // 적분: 곡선을 그리고, 아래 넓이를 채우고, dx를 던져요
  curve(e, world) {
    const { hero, dt, shots, rnd, angry, slow } = world;
    e.clock -= dt * slow;
    if (e.phase === 'shoot' && e.blind <= 0) {
      e.cool -= dt;
      if (e.cool <= 0) { e.cool = angry ? .22 : .32; shootAt(e, hero, shots, 290, 'dx', { y: e.y - 110, turn: (rnd() - .5) * .7 }); }
    }
    if (e.clock > 0) return;
    if (e.phase === 'rest') { e.phase = 'draw'; e.clock = 1.5; e.curve = { height: 150 + rnd() * (angry ? 130 : 70), width: angry ? 460 : 640, shift: rnd() * 640 }; }
    else if (e.phase === 'draw') { e.phase = 'fill'; e.clock = 1.1; }
    else if (e.phase === 'fill') { e.phase = 'shoot'; e.clock = angry ? 2 : 1.6; e.cool = .3; e.curve = null; }
    else { e.phase = 'rest'; e.clock = angry ? .7 : 1.1; walkAway(e, world); }
  },
  // 중력: 10초마다 위아래를 뒤집고, 사과를 떨어뜨려요
  apples(e, world) {
    const { hero, dt, room, shots, rnd, angry, slow } = world, down = room.flip ? -1 : 1;
    e.turnIn = (e.turnIn ?? 8) - dt;
    room.warn = e.turnIn < 1.6 ? 'flip' : null;
    if (e.turnIn <= 0) { room.flip = !room.flip; room.warn = null; e.turnIn = 10; shots.length = 0; walkAway(e, world); }
    if (!e.soft) e.rule = room.flip ? 'mirror' : null;                          // 뒤집힌 동안에는 탄알을 되돌려 보내요
    e.cool -= dt * slow;
    if (e.cool > 0 || e.blind > 0) return;
    e.turns = (e.turns || 0) + 1;
    e.cool = angry ? .75 : 1;
    if (e.turns % 4) shots.push({ x: Math.max(30, Math.min(1250, hero.x + (rnd() - .5) * 280)), y: down > 0 ? CEILING + 10 : room.ground - 10, vx: 0, vy: 0, gy: 620 * down, word: '사과', wide: 14, ghost: true, alive: true });
    else for (const turn of [-.25, 0, .25]) shootAt(e, hero, shots, 260, 'F', { turn });
  },
  // 주기율: 통하는 연결 어미를 바꾸고, 원소를 기둥처럼 떨어뜨려요
  columns(e, world) {
    const { hero, dt, shots, rnd, angry, slow } = world, wants = ['-지만', '-면', '-아서'];
    e.wantIn = (e.wantIn ?? 0) - dt;
    if (e.wantIn <= 0) { e.want = wants[(wants.indexOf(e.want) + 1) % 3]; e.wantIn = 7; }
    e.clock -= dt * slow;
    if (e.clock > 0) return;
    if (e.phase === 'rest') { e.phase = 'warn'; e.clock = angry ? .8 : 1; e.columns = [hero.x, ...Array.from({ length: angry ? 3 : 2 }, () => 60 + rnd() * 1160)]; }
    else if (e.phase === 'warn') {
      e.phase = 'aim'; e.clock = .9;
      for (const x of e.columns) shots.push({ x, y: CEILING, vx: 0, vy: 700, word: ELEMENTS[Math.floor(rnd() * ELEMENTS.length)], wide: 26, ghost: true, alive: true });
      e.columns = null;
    } else { e.phase = 'rest'; e.clock = angry ? .6 : 1; for (const turn of [-.4, -.2, 0, .2, .4]) shootAt(e, hero, shots, 270, 'e⁻', { turn }); if (rnd() < .5) walkAway(e, world); }
  },
  // 유전자: 주인공이 마지막에 쏜 문장을 베껴서 쏴요
  copies(e, world) {
    const { hero, dt, room, shots, rnd, angry, slow } = world;
    e.cool -= dt * slow;
    if (e.cool > 0 || e.blind > 0) return;
    e.cool = angry ? 1.4 : 2;
    e.turns = (e.turns || 0) + 1;
    const mine = room.echo && [mainOf(room.echo), room.echo.first].find(c => c.주어 && VERBS[c.서술어] && !VERBS[c.서술어].self && !['기다리다', '말하다'].includes(c.서술어));
    const copy = { ...(mine || clause({ 주어: '별', 부사어: '곧장', 서술어: '터지다' })), 태: null }, y = middleOf(e), angle = Math.atan2(middleOf(hero) - y, hero.x - e.x);
    for (const b of makeBullets(copy, e.x, y, { angle, x: hero.x, y: hero.y }, 1, {}, { pace: .55, bounce: 0 })) shots.push({ path: b, x: b.x, y: b.y, vx: 0, vy: 0, word: b.word, wide: b.radius * .7, alive: true });
    if (e.turns % 4 === 0) walkAway(e, world);
  },
  // 판: 땅을 갈라 시대를 섞고, 판을 흔들어요
  quake(e, world) {
    const { hero, dt, room, shots, rnd, angry, slow } = world;
    room.plates ??= makePlates(rnd);
    e.clock -= dt * slow;
    if (e.clock > 0) return;
    if (e.phase === 'rest') { const mine = Math.min(3, Math.floor(hero.x / 320)); e.phase = 'shake'; e.clock = angry ? .9 : 1.2; e.quakes = [mine, (mine + 1 + Math.floor(rnd() * 3)) % 4]; }
    else if (e.phase === 'shake') { e.phase = 'erupt'; e.clock = .8; }
    else if (e.phase === 'erupt') { e.phase = 'throw'; e.clock = .8; e.quakes = null; for (const far of [-120, 0, 120]) { const t = 1.1; shots.push({ x: e.x, y: e.y - 150, vx: (hero.x + far - e.x) / t, vy: -420, gy: 1000, word: '돌', wide: 14, ghost: true, alive: true }); } }
    else { e.phase = 'rest'; e.clock = angry ? .8 : 1.3; room.plates = makePlates(rnd); if (rnd() < .6) walkAway(e, world); }
  },
};
// 판 네 개에 과거, 현재, 미래가 모두 들어가게 섞어요
const makePlates = rnd => shuffle([...ERAS, ERAS[Math.floor(rnd() * 3)]], rnd).map((era, i) => ({ x: i * 320, w: 320, era }));
