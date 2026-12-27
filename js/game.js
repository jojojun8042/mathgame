/* ================================================================
   게임: 화면을 바꾸고, 버튼을 연결하고, 한 장면씩 진행해요.
   ================================================================ */

/* ---------- 1. 저장: 이 브라우저에만 기억해요. 막혀 있으면 그냥 넘어가요 ---------- */
const load = (key, basic) => { try { return JSON.parse(localStorage.getItem('munkwa-' + key)) ?? basic; } catch { return basic; } };
const save = (key, value) => { try { localStorage.setItem('munkwa-' + key, JSON.stringify(value)); } catch {} };
const $ = id => document.getElementById(id);
const number = n => String(Math.round(n * 10) / 10);
const touch = matchMedia('(pointer: coarse)').matches;   // 손가락으로 쓰는 기기인지
muted = load('muted', false);

/* ---------- 2. 상태 ---------- */
let view = 'title';     // 지금 보이는 화면
let run = null;         // 이번 판: { index: 몇 번째 방, done: 통과한 방 수, best: 가장 센 문장 }. 연습할 때는 null
let kit = null;         // 가진 것: { owned: 카드들, sentences: 문장 두 개, active: 지금 쓰는 문장, fresh: 방금 얻은 카드 }
let room = PRACTICE, hero = newHero(), enemies = [], bullets = [], shots = [], marks = [];
let wave = 0, reload = 0, ending = null, paused = false, jolt = 0;
const keys = {}, mouse = { x: 900, y: 500, down: false }, stick = { angle: -.15, far: 420 };
const PEN = 40;         // 발끝에서 펜까지의 높이

const firstSentences = () => [
  sentence(clause({ 주어: '별', 부사어: '곧장', 서술어: '찌르다' })),            // 목적어를 일부러 비워서 문법 검사를 먼저 만나게 해요
  sentence(clause({ 주어: '파도', 부사어: '출렁출렁', 서술어: '터지다' })),
];
const nowSentence = () => kit.sentences[kit.active];

/* ---------- 3. 한 판의 흐름 ---------- */
function startRun() {
  run = { index: 0, done: 0, best: null };
  kit = { owned: [...START_CARDS], sentences: firstSentences(), active: 0, fresh: null };
  hero = newHero();
  openDesk();
}
function startPractice() {
  run = null;
  kit = { owned: CARDS.map(c => c.id), sentences: load('practice', null) || firstSentences(), active: 0, fresh: null };
  hero = newHero();
  openDesk();
}
function enterRoom() {
  room = { ...(run ? ROOMS[run.index] : PRACTICE) };
  hero = { ...newHero(), hp: hero.hp };
  enemies = []; bullets = []; shots = []; marks = [];
  wave = 0; reload = .3; ending = null; jolt = 0;
  callWave();
  show('play');
  setPaused(false);
}
const callWave = () => { for (const [type, x, y] of room.waves[wave]) enemies.push(Object.assign(newEnemy(type, x, y), { wait: type === 'dummy' ? 0 : .9 })); };

function finishRoom(won) {
  if (!won) return showResult(false);
  run.done++;
  if (run.index === ROOMS.length - 1) return showResult(true);
  const offer = offerCards(kit.owned, run.index, load('pages', 0), Math.random);
  if (!offer.length) return takeCard(null);
  $('offers').innerHTML = offer.map(id => {
    const card = CARDS.find(c => c.id === id), next = swapCard(nowSentence(), id);
    const [now, then] = [nowSentence(), next || nowSentence()].map(s => number(sentenceStats(s).dps));
    const change = now !== then ? `문장 ${kit.active + 1}에 넣으면<br>초당 피해 ${now} → ${then}` : '';
    return `<button class="card" data-card="${id}"><span>${card.kind}</span><b>${id}</b><span>${card.info}</span><em>${change}</em></button>`;
  }).join('');
  show('shelf'); sound('page');
}
function takeCard(id) {
  if (id) kit.owned.push(id);
  kit.fresh = id;
  run.index++;
  hero.hp = Math.min(100, hero.hp + 20);
  openDesk();
}
$('offers').onclick = e => { const b = e.target.closest('[data-card]'); if (b) { sound('page'); takeCard(b.dataset.card); } };

function showResult(won) {
  const before = load('pages', 0), after = before + run.done, opened = openCards(after).filter(id => !openCards(before).includes(id));
  save('pages', after);
  if (run.best) save('book', [{ ...run.best, won }, ...load('book', [])].slice(0, 30));
  $('result-title').textContent = won ? '적분 교수가 문과로 전과했어요!' : '오늘은 여기까지예요';
  $('result-text').textContent = won ? '수학관을 모두 통과했어요. 책에 글자가 돌아오기 시작했어요.' : `${run.done ? `방 ${run.done}개를 통과했어요.` : '첫 방에서 쓰러졌어요.'} 문장을 바꿔서 다시 도전해 보세요.`;
  $('best').textContent = run.best ? `${sentenceText(run.best.sentence)} (피해 ${number(run.best.damage)})` : '아직 맞힌 문장이 없어요';
  const [next] = Object.entries(UNLOCKS).filter(([, need]) => need > after).sort((a, b) => a[1] - b[1]);
  $('pages').textContent = `원고지 ${run.done}장을 받아서 모두 ${after}장이에요. ` + (opened.length ? `새 카드 '${opened.join("', '")}'가 책장에 들어왔어요!` : next ? `${next[1] - after}장을 더 모으면 새 카드가 열려요.` : '카드를 모두 열었어요.');
  show('result'); sound(won ? 'win' : 'page');
}

/* ---------- 4. 책상: 칸을 고르고, 카드를 골라요 ---------- */
let desk = { tab: 0, part: 'main', slot: '목적어' };
const KIND_OF = { 관형어: '관형어', 주어: '명사', 부사어: '부사어', 목적어: '목적어', 보어: '명사', 필수부사어: '명사', 서술어: '서술어', 어미: '종결 어미', link: '겹문장' };
const HOW = { 관형어: '어떤', 주어: '누가', 부사어: '어떻게', 목적어: '무엇을', 보어: '무엇이 되는지', 필수부사어: '무엇으로 삼는지', 서술어: '어찌한다', 어미: '문장을 어떻게 끝맺는지', link: '두 문장을 하나로 잇기' };
const owns = kind => kit.owned.some(id => CARDS.find(c => c.id === id).kind === kind);
const deskSentence = () => kit.sentences[desk.tab];
const inSlot = ({ part, slot }) => slot === '어미' ? deskSentence().ending : slot === 'link' ? deskSentence().link : deskSentence()[part][slot];

function openDesk() {
  desk = { tab: kit.active, part: 'main', slot: '서술어' };
  goToProblem();
  if (kit.fresh) { const kind = CARDS.find(c => c.id === kit.fresh).kind, slot = Object.keys(KIND_OF).find(s => KIND_OF[s] === kind && (kind !== '명사' || s === '주어')); if (!checkSentence(deskSentence()).length && (slot !== '목적어' || inSlot({ part: 'main', slot }))) desk.slot = slot; }
  show('desk');
}
// 문제가 있는 칸으로 저절로 옮겨 가요
function goToProblem() {
  const [problem] = checkSentence(deskSentence());
  if (problem) Object.assign(desk, { part: problem.part, slot: problem.slot });
}
function putCard(id) {
  const s = deskSentence(), { part, slot } = desk, value = inSlot(desk) === id ? null : id;   // 같은 카드를 다시 누르면 빠져요
  kit.sentences[desk.tab] = slot === '어미' ? { ...s, ending: value } : slot === 'link' ? { ...s, link: value } : { ...s, [part]: { ...s[part], [slot]: value } };
  if (slot === 'link') desk = { ...desk, part: value ? 'first' : 'main', slot: value ? '주어' : 'link' };
  if (value || slot === 'link') goToProblem();
  if (!run) save('practice', kit.sentences);
  sound('shoot'); showDesk(); tryAgain();
}
function slotHtml(part, slot, problems) {
  const s = deskSentence(), value = inSlot({ part, slot }), wrong = problems.some(p => p.part === part && p.slot === slot), here = desk.part === part && desk.slot === slot;
  const text = !value ? (slot === 'link' ? '없음' : slot === '관형어' || slot === '부사어' ? '선택' : '빈칸') : slot === '서술어' ? value.slice(0, -1) + '-' : slot === '어미' || slot === 'link' ? value : showPart[slot](value);
  const size = slot === '부사어' ? ' wide' : slot === '어미' || slot === 'link' ? ' small' : '';
  return `<div class="slot${size}"><button data-part="${part}" data-slot="${slot}" class="${[!value && 'empty', wrong && 'wrong', here && 'here'].filter(Boolean).join(' ')}" aria-pressed="${here}">${text}</button>${slot === 'link' ? '겹문장' : partName(slot)}</div>`;
}
function showDesk() {
  const s = deskSentence(), problems = checkSentence(s);
  // 카드가 있거나, 서술어가 필요로 하거나, 이미 채워진 칸만 보여줘요
  const slotsOf = c => PARTS.filter(p => c[p] || ['주어', '서술어'].includes(p) || (['관형어', '부사어'].includes(p) && owns(KIND_OF[p])) || (VERBS[c.서술어]?.needs || []).includes(p));
  const row = part => slotsOf(s[part]).map(p => slotHtml(part, p, problems)).join('');
  $('slots').innerHTML = (s.link ? `<div class="row">${row('first')}${slotHtml('main', 'link', problems)}</div>` : '') +
    `<div class="row">${!s.link && owns('겹문장') ? slotHtml('main', 'link', problems) : ''}${row('main')}${slotHtml('main', '어미', problems)}</div>`;
  for (const t of [0, 1]) { $('tab-' + t).setAttribute('aria-pressed', desk.tab === t); $('tab-' + t).className = checkSentence(kit.sentences[t]).length ? 'wrong' : ''; }
  $('message').textContent = problems.length ? (s.link ? (problems[0].part === 'first' ? '앞 절: ' : '뒤 절: ') : '') + problems[0].text : sentenceText(s);
  $('message').className = problems.length ? 'bad' : '';

  $('pick-title').textContent = `${desk.slot === 'link' ? '겹문장' : partName(desk.slot)} 칸(${HOW[desk.slot]})에 넣을 카드를 골라 주세요.`;
  const value = inSlot(desk);
  $('cards').innerHTML = CARDS.filter(c => c.kind === KIND_OF[desk.slot] && kit.owned.includes(c.id)).map(c => `<button class="card${c.id === kit.fresh ? ' new' : ''}" data-card="${c.id}" aria-pressed="${value === c.id}"><b>${c.id}</b><span>${value === c.id ? '한 번 더 누르면 빠져요.' : c.info}</span></button>`).join('') || '<p>아직 이 칸에 넣을 카드가 없어요. 방을 끝내면 책장에서 얻을 수 있어요.</p>';

  const other = checkSentence(kit.sentences[1 - desk.tab]).length, stats = problems.length ? null : sentenceStats(s);
  $('preview').textContent = stats ? `한 번에 피해 ${number(stats.damage)}, ${number(stats.interval)}초마다 발사, 초당 피해 ${number(stats.dps)}${stats.bonus ? `. ${stats.bonus} 보너스!` : ''}` : '문법에 맞아야 발사할 수 있어요.';
  if (stats && other) $('preview').textContent = `문장 ${2 - desk.tab}도 완성해 주세요.`;
  $('go-room').disabled = problems.length || other;
  $('go-room').textContent = !run ? '시험장으로 가기' : run.index === ROOMS.length - 1 ? '교수에게 가기' : `${run.index + 1}번 방으로`;
}
$('slots').onclick = e => { const b = e.target.closest('[data-slot]'); if (b) { Object.assign(desk, { part: b.dataset.part, slot: b.dataset.slot }); showDesk(); } };
$('cards').onclick = e => { const b = e.target.closest('[data-card]'); if (b) putCard(b.dataset.card); };
for (const t of [0, 1]) $('tab-' + t).onclick = () => { desk = { tab: t, part: 'main', slot: '서술어' }; kit.active = t; goToProblem(); showDesk(); tryAgain(); };

// 책상 위의 허수아비: 지금 문장을 계속 쏴서 보여줘요
const TRY = { w: 1120, h: 260, ground: 226, rulers: [], books: null };
let trial = { bullets: [], dummy: null, wait: 0, marks: [] };
const tryAgain = () => { trial = { bullets: [], dummy: Object.assign(newEnemy('dummy', 0, 226)), wait: .2, marks: [] }; };
function drawTry(dt, time) {
  const canvas = $('try');
  if (!canvas.clientWidth) return;
  TRY.w = Math.max(480, 190 * canvas.clientWidth / canvas.clientHeight);                 // 좁은 화면에서는 허수아비를 가까이 세워요
  const h = TRY.w * canvas.clientHeight / canvas.clientWidth, [sx, sy] = fit(canvas, TRY.w, h), s = deskSentence(), spot = TRY.w * .72;
  pen = canvas.getContext('2d'); pen.setTransform(sx, 0, 0, sy, 0, 0); drawPaper(TRY.w, h, 38); pen.translate(0, h - 34 - TRY.ground);
  trial.dummy.x = spot;
  trial.wait -= dt;
  if (trial.wait <= 0 && !checkSentence(s).length) { trial.bullets.push(...newVolley(s, 120, 186, { angle: 0, x: spot, y: 100 }, Math.random)); trial.wait = Math.max(1.1, sentenceStats(s).interval); }
  for (const b of trial.bullets) { stepBullet(b, dt, TRY); for (const h of strike(b, [trial.dummy], [], TRY)) if (h.damage) trial.marks.push({ x: spot + 76 + trial.marks.length % 2 * 44, y: 170, number: number(h.damage), age: 0 }); }
  trial.bullets = trial.bullets.filter(b => b.alive); trial.dummy.sway = Math.max(0, trial.dummy.sway - dt * 2.2);
  for (const m of trial.marks) m.age += dt; trial.marks = trial.marks.filter(m => m.age < .9);
  drawGround(226, TRY.w, 300); drawEnemy(trial.dummy, time); drawHero({ x: 90, y: 226, face: 1, roll: 0, onGround: true }, 0, time); trial.bullets.forEach(b => drawBullet(b, TRY)); trial.marks.forEach(drawMark);
}

/* ---------- 5. 플레이: dt초만큼 진행해요 ---------- */
const penAt = () => ({ x: hero.x, y: hero.y - PEN });
const aimAngle = () => touch ? stick.angle : Math.atan2(mouse.y - penAt().y, mouse.x - penAt().x);
const aimSpot = () => { const a = aimAngle(); return touch ? { angle: a, x: hero.x + Math.cos(a) * stick.far, y: penAt().y + Math.sin(a) * stick.far } : { angle: a, x: mouse.x, y: mouse.y }; };
const loadVolley = rnd => { const a = aimSpot(), p = penAt(); return newVolley(nowSentence(), p.x + Math.cos(a.angle) * 30, p.y + Math.sin(a.angle) * 30, a, rnd); };

function update(dt) {
  stepHero(hero, keys, dt, room);
  if (hero.roll <= 0 && !keys.left && !keys.right) hero.face = Math.cos(aimAngle()) < 0 ? -1 : 1;
  reload -= dt; jolt = Math.max(0, jolt - dt);
  if (mouse.down && reload <= 0 && hero.roll <= 0 && !ending) { bullets.push(...loadVolley(Math.random)); reload = sentenceStats(nowSentence()).interval; sound('shoot'); }

  for (const b of bullets) {
    stepBullet(b, dt, room);
    const hits = strike(b, enemies, shots, room), burst = VERBS[b.clause.서술어].splash;
    if (hits.length && !b.alive || b.blocked) {
      const word = hits.length && hits.every(h => h.blocked) ? '팅!' : burst ? '펑!' : hits.length ? '콕!' : '툭';
      marks.push({ x: b.x, y: b.y, word, burst: burst && word === '펑!' ? burst * b.size : 0, age: 0 });
      sound(word === '팅!' || word === '툭' ? 'block' : burst ? 'burst' : 'hit');
    }
    for (const h of hits) {
      if (h.heal) hero.hp = Math.min(100, hero.hp + h.heal);
      if (h.damage) marks.push({ x: h.enemy.x + (Math.random() - .5) * 30, y: h.enemy.y - h.enemy.h - 34, number: number(h.damage), big: h.damage >= 30, age: 0 });
    }
    if (run && hits.length && b.volley.dealt > (run.best?.damage || 0)) run.best = { sentence: b.volley.sentence, damage: b.volley.dealt };
  }
  bullets = bullets.filter(b => b.alive);

  stepEnemies(enemies, hero, dt, room, shots, Math.random);
  for (const e of enemies) {
    if (e.curve && e.phase !== e.heard) sound('chalk');
    e.heard = e.phase;
    if (e.gone && !e.absorbed && !e.told) { e.told = true; e.curve = null; marks.push({ x: e.x, y: e.y - e.h, word: '전과!', burst: 0, age: 0 }); sound('calm'); if (e.type === 'boss') for (const o of enemies) o.gone = true; }
  }
  moveShots(shots, dt, room);
  shots = shots.filter(s => s.alive);
  if (!ending && hurtHero(hero, enemies, shots, room)) { jolt = .25; sound('hurt'); marks.push({ x: hero.x, y: hero.y - 90, word: '아야!', burst: 0, age: 0 }); }

  for (const m of marks) m.age += dt;
  marks = marks.filter(m => m.age < (m.number ? .9 : .45));

  if (!ending && hero.hp <= 0) { hero.hp = 0; ending = { won: false, age: 0 }; }
  if (!ending && enemies.every(e => e.gone)) {
    if (++wave < room.waves.length) callWave();
    else { ending = { won: true, age: 0 }; shots = []; sound('clear'); }
  }
  if (ending && (ending.age += dt) > 1.9) finishRoom(ending.won);
}

/* ---------- 6. 플레이 화면 그리기: 배경은 세 장을 미리 그려 두고 번갈아 보여줘요 ---------- */
let layers = [];
function buildLayers() {
  const canvas = $('room'), [sx, sy] = fit(canvas, room.w, room.h);
  layers = [0, 1, 2].map(n => {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    pen = c.getContext('2d'); pen.scale(sx, sy); frame = n; drawRoomBack(room, run ? run.index : -1, touch);
    return c;
  });
}
function drawRoom(time) {
  const canvas = $('room');
  pen = canvas.getContext('2d');
  pen.setTransform(1, 0, 0, 1, 0, 0); pen.drawImage(layers[frame], 0, 0);
  const move = jolt && !calm ? Math.sin(time * 70) * jolt * 30 : 0;
  pen.setTransform(canvas.width / room.w, 0, 0, canvas.height / room.h, move, 0);
  drawBooks(room);
  for (const e of enemies) if (e.type === 'boss') drawCurve(e, room, time);
  for (const e of [...enemies].sort((a, b) => b.gone - a.gone)) drawEnemy(e, time);
  if (hero.roll <= 0 && !ending) for (const b of loadVolley(() => .5)) tracePath(b, 34, b.clause.부사어 === '우수수' ? 900 : 430, 17, room, (x, y, d) => dot(x, y, 3, `rgba(29, 78, 216, ${.55 * Math.max(.2, 1 - d / 470)})`));
  if (ending && !ending.won) { pen.save(); pen.translate(hero.x, hero.y); pen.rotate(-hero.face * 1.45); drawHero({ ...hero, x: 0, y: 0, safe: 0, onGround: true, walking: false }, .4, 0); pen.restore(); }
  else drawHero(hero, aimAngle(), time);
  bullets.forEach(b => drawBullet(b, room));
  shots.forEach(drawShot);
  marks.forEach(drawMark);
  const boss = enemies.find(e => e.type === 'boss' && !e.gone);
  if (boss) { startDoodle(95); box(340, 76, 600, 20, { fill: PAPER, width: 4 }); pen.fillStyle = RED; pen.fillRect(344, 80, 592 * Math.max(0, boss.hp / boss.maxHp), 12); write('적분 교수', 640, 54, 34, INK, { halo: 8 }); }
  if (ending?.won) drawStamp(run?.index === ROOMS.length - 1 ? '승리!' : '통과!', 640, 300, ending.age);
}
function showHud() {
  const fill = Math.max(0, hero.hp) / 20, text = [0, 1, 2, 3, 4].map(i => `<i style="--fill:${Math.max(0, Math.min(1, fill - i)).toFixed(2)}"></i>`).join('');
  if ($('hp').innerHTML !== text) { $('hp').innerHTML = text; $('hp').setAttribute('aria-label', `체력 ${Math.ceil(hero.hp)}`); }
}
function showSentences() {
  $('now').innerHTML = sentenceWords(nowSentence()).map((w, i, all) => `<div><b>${w.text}${i === all.length - 1 ? ENDINGS[nowSentence().ending] : ''}</b><span>${w.label}</span></div>`).join('');
  $('next').textContent = `Q를 누르면: ${sentenceText(kit.sentences[1 - kit.active])}`;
}
function swapSentence() { kit.active = 1 - kit.active; reload = Math.max(reload, .15); sound('swap'); showSentences(); }

/* ---------- 7. 화면 바꾸기 ---------- */
function show(name) {
  view = name;
  for (const id of ['title', 'desk', 'play', 'shelf', 'result', 'book']) $(id).hidden = id !== name;
  letGo(); layout(); scrollTo(0, 0);
  if (name === 'desk') { showDesk(); tryAgain(); }
  if (name === 'play') {
    $('place').textContent = room.name; $('pause').hidden = !run; $('open-desk').hidden = !!run;
    showSentences(); buildLayers(); $('room').focus({ preventScroll: true });
  }
}
function setPaused(on) { paused = on; $('paused').hidden = !on; letGo(); if (!on && view === 'play') $('room').focus({ preventScroll: true }); }
const press = (id, action) => { $(id).onclick = () => { readySound(); action(); }; };
press('start', startRun); press('practice', startPractice); press('again', startRun);
for (const id of ['home', 'close-book', 'leave-desk']) press(id, () => show('title'));
press('go-room', enterRoom); press('open-desk', openDesk);
press('pause', () => setPaused(true)); press('resume', () => setPaused(false)); press('quit', () => { setPaused(false); show('title'); });
const showMute = () => { for (const b of document.querySelectorAll('.mute')) b.textContent = muted ? '소리 켜기' : '소리 끄기'; };
for (const b of document.querySelectorAll('.mute')) b.onclick = () => { muted = !muted; save('muted', muted); readySound(); showMute(); sound('swap'); };
showMute();

// 공지: 내용을 새로 쓸 때 이름을 바꾸면 다시 한 번 떠요
const NOTICE = '2026-12-27-본편';
$('notice').hidden = load('notice', '') === NOTICE;
$('close-notice').onclick = () => { save('notice', NOTICE); $('notice').hidden = true; };

// 문장집
press('open-book', () => {
  const book = load('book', []);
  $('picture').hidden = true;
  $('sentences').innerHTML = book.map((b, i) => `<li><span><b>${sentenceText(b.sentence)}</b>피해 ${number(b.damage)}</span><button data-page="${i}">그림으로 보기</button></li>`).join('') || '<li>아직 비어 있어요. 한 판을 끝내면 가장 센 문장이 여기에 적혀요.</li>';
  show('book');
});
$('sentences').onclick = e => {
  const button = e.target.closest('[data-page]'); if (!button) return;
  const { sentence: s, damage } = load('book', [])[button.dataset.page], url = sentenceImage(s, number(damage)), framed = window.top !== window;
  $('picture').querySelector('img').src = url; $('picture').querySelector('img').alt = sentenceText(s);
  $('picture').querySelector('a').href = url; $('picture').querySelector('a').hidden = framed;
  $('picture').querySelector('p').textContent = touch ? '그림을 길게 눌러서 저장할 수도 있어요.' : framed ? '그림을 오른쪽 클릭해서 저장해 주세요.' : '';
  $('picture').hidden = false; $('picture').scrollIntoView({ block: 'nearest' });
};

/* ---------- 8. 키보드와 마우스 ---------- */
// 글자가 아니라 키의 위치(code)를 보니까 한글 입력 상태여도 움직여요
const KEYS = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', KeyW: 'jump', ArrowUp: 'jump', ShiftLeft: 'roll', ShiftRight: 'roll', KeyS: 'roll', ArrowDown: 'roll' };
addEventListener('keydown', e => {
  if (!e.repeat && view === 'play') {
    if (e.code === 'Escape' && run) return setPaused(!paused);
    if (e.code === 'KeyE' && !run) return openDesk();
    if (e.code === 'KeyQ' && !paused) return swapSentence();
  } else if (!e.repeat && e.code === 'KeyE' && view === 'desk' && !run && !$('go-room').disabled) return enterRoom();
  if (view !== 'play' || paused || !KEYS[e.code]) return;
  e.preventDefault(); keys[KEYS[e.code]] = true;
});
addEventListener('keyup', e => { if (KEYS[e.code]) keys[KEYS[e.code]] = false; });
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden && view === 'play' && run) setPaused(true); });
const point = e => { const r = $('room').getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width * room.w; mouse.y = (e.clientY - r.top) / r.height * room.h; };
if (!touch) {
  $('room').addEventListener('pointerdown', e => { point(e); if (e.button === 0) mouse.down = true; });
  addEventListener('pointermove', e => { if (view === 'play') point(e); });
  addEventListener('pointerup', () => { mouse.down = false; });
}
addEventListener('resize', () => { layout(); if (view === 'play') buildLayers(); });

/* ---------- 9. 휴대폰: 화면 버튼과 조준 스틱 ---------- */
let turned = false;                                 // 회전이 잠겨서 화면을 직접 돌렸는지
function layout() {
  const portrait = innerHeight > innerWidth, turnNow = turned && portrait;
  document.body.classList.toggle('touch', touch);
  document.body.classList.toggle('turned', turnNow);
  document.body.classList.toggle('phone', touch && (turnNow ? innerWidth : innerHeight) < 500);
  $('rotate').hidden = !(touch && view === 'play' && portrait && !turned);
}
// 누르고 있던 것을 모두 놓아요
function letGo() {
  for (const key in keys) keys[key] = false;
  mouse.down = false;
  for (const el of document.querySelectorAll('#controls .on')) el.classList.remove('on');
  $('stick').firstElementChild.style.transform = '';
}
// 손가락마다 따로 움직임을 받아서, 여러 버튼을 한꺼번에 누를 수 있어요
function hold(el, press, release) {
  let finger = null;
  const move = e => {
    if (e.pointerId !== finger) return;
    const r = el.getBoundingClientRect();
    press(...turnBack(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, document.body.classList.contains('turned')));
  };
  el.addEventListener('pointerdown', e => { if (finger !== null) return; readySound(); finger = e.pointerId; el.setPointerCapture(finger); move(e); });
  el.addEventListener('pointermove', move);
  const end = e => { if (e.pointerId === finger) { finger = null; release(); } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
const [leftHalf, rightHalf] = $('walk').children;
const walk = (left, right) => { keys.left = left; keys.right = right; leftHalf.classList.toggle('on', left); rightHalf.classList.toggle('on', right); };
hold($('walk'), dx => walk(dx < 0, dx >= 0), () => walk(false, false));
for (const name of ['jump', 'roll']) {
  const push = on => { keys[name] = on; $(name).classList.toggle('on', on); };
  hold($(name), () => push(true), () => push(false));
}
hold($('stick'), (dx, dy) => {
  const pull = Math.hypot(dx, dy), far = Math.min(1, 30 / (pull || 1));
  stick.angle = stickAngle(dx, dy, stick.angle); stick.far = 120 + Math.min(1, pull / 60) * 460; mouse.down = true;   // 멀리 끌수록 먼 곳을 겨눠요
  $('stick').classList.add('on'); $('stick').firstElementChild.style.transform = `translate(${dx * far}px, ${dy * far}px)`;
}, () => { mouse.down = false; $('stick').classList.remove('on'); $('stick').firstElementChild.style.transform = ''; });
let swapped = false;
hold($('swap'), () => { if (!swapped) { swapped = true; swapSentence(); } }, () => { swapped = false; });
// 플레이 중에는 확대, 밀기, 길게 눌러 선택하기를 막아요
$('play').addEventListener('touchstart', e => { if (!e.target.closest('#open-desk, #pause, #paused')) e.preventDefault(); }, { passive: false });
$('play').addEventListener('contextmenu', e => { if (touch) e.preventDefault(); });
$('turn').onclick = () => { turned = true; layout(); buildLayers(); };
layout();

/* ---------- 10. 1초에 60번 정도 다시 그리기 ---------- */
let last = 0;
function loop(ms) {
  const time = ms / 1000, dt = Math.min(time - last, 1 / 30);
  last = time;
  frame = calm ? 0 : Math.floor(time * 6) % 3;
  if (view === 'play' && $('rotate').hidden) { if (!paused) update(dt); if (view === 'play') { drawRoom(time); showHud(); } }
  if (view === 'title') drawPoster($('poster'), calm ? 0 : time);
  if (view === 'desk') drawTry(dt, time);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
// 손글씨 글꼴이 도착하면 배경의 글자도 다시 그려요
document.fonts.load(`700 40px Gaegu`, CARDS.map(c => c.id).join('') + '이과대수학관기하미적분걷기점프구르마우스로발사바꾸콕펑툭팅전과아야통과승리교수내가쓴가장센문장의침공피해이가을를').then(() => { if (view === 'play') buildLayers(); }).catch(() => {});
