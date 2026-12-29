/* ================================================================
   게임: 화면을 바꾸고, 버튼을 연결하고, 한 장면씩 진행해요.
   ================================================================ */

/* ---------- 1. 저장: 이 브라우저에만 기억해요. 막혀 있으면 그냥 넘어가요 ---------- */
const load = (key, basic) => { try { return JSON.parse(localStorage.getItem('munkwa-' + key)) ?? basic; } catch { return basic; } };
const save = (key, value) => { try { localStorage.setItem('munkwa-' + key, JSON.stringify(value)); } catch {} };
const $ = id => document.getElementById(id);
const number = n => String(Math.round(n * 10) / 10);
const touch = matchMedia('(pointer: coarse)').matches;   // 손가락으로 쓰는 기기인지
// 설정: 소리, 조준 도움, 스틱으로 점프, 버튼 크기, 옮긴 버튼 자리
const settings = { sound: !load('muted', false), assist: true, flick: true, size: 1, spots: {}, ...load('settings', {}) };
muted = !settings.sound;

/* ---------- 2. 상태 ---------- */
let view = 'title';     // 지금 보이는 화면
/* 이번 판. 연습할 때는 null이에요
   { stage: 몇 번째 방, from: 몇 번째 관부터 시작했는지, done: 통과한 방 수, major: 학과, best: 가장 센 문장, lastBest: 지난 방에서 가장 센 문장, translated: 이 방에서 번역했는지 } */
let run = null;
let kit = null;         // 가진 것: { owned: 카드들, sentences: 문장 두 개, active: 지금 쓰는 문장, fresh: 방금 얻은 카드들 }
let room = PRACTICE, hero = newHero(), enemies = [], bullets = [], shots = [], marks = [], helpers = [];
let wave = 0, reload = 0, ending = null, paused = false, jolt = 0, banner = null;
let before = null, roomBest = null, used = { skill: false, call: false };   // 바로 앞에 쏜 문장, 이 방에서 가장 센 문장, 이 방에서 쓴 특수기
const keys = {}, mouse = { x: 900, y: 500, down: false }, stick = { angle: -.15, far: 420, pulled: false };
const PEN = 40;         // 발끝에서 펜까지의 높이

const firstSentences = () => [
  sentence(clause({ 주어: '별', 부사어: '곧장', 서술어: '찌르다' })),            // 목적어를 일부러 비워서 문법 검사를 먼저 만나게 해요
  sentence(clause({ 주어: '파도', 부사어: '출렁출렁', 서술어: '터지다' })),
];
const nowSentence = () => kit.sentences[kit.active];
const stats = s => sentenceStats(s, run?.major);
const place = () => PLACES[placeAt(run.stage)];

/* ---------- 3. 한 판의 흐름 ---------- */
function startGame() { if (load('seen', false)) openMajors(); else tellStory('intro', () => { save('seen', true); openMajors(); }); }
// 하던 판이 있는데 새로 시작하면, 하던 판의 원고지를 먼저 받아요
function cashIn() { const old = load('run', null); if (old) { save('pages', load('pages', 0) + old.run.done); save('run', null); } }
// 관에 도착하면 그때의 카드와 문장을 기억해서, 다음 판부터 그 관에서 시작할 수 있게 해요. 쓰러져도 안 지워요
function openDoor() { const at = placeAt(run.stage); if (at) save('doors', { ...load('doors', {}), [at]: { owned: kit.owned, sentences: kit.sentences } }); }
function startRun(major, from = 0) {
  const door = load('doors', {})[from];                                           // 수학관에는 기억한 것이 없어서 처음 카드로 시작해요
  cashIn(); save('major', major);
  run = { stage: from * 6, from, done: 0, major, best: null, lastBest: null, translated: false };
  kit = { owned: door?.owned || [...START_CARDS], sentences: door?.sentences || firstSentences(), active: 0, fresh: [] };
  readyPassive();
  hero = newHero();
  openDesk();
}
// 물리관에서는 피동문이 꼭 필요해서, 없으면 문장 2에 만들어 두고 그 문장부터 보여줘요. 만들었으면 true예요
function readyPassive() {
  if (placeAt(run.stage) !== 1 || kit.sentences.some(passesMirror)) return false;
  kit.sentences = withPassive(kit.sentences); kit.active = 1;
  return true;
}
function continueRun() {
  const old = load('run', null);
  if (!old) return;
  run = old.run; kit = old.kit; hero = { ...newHero(), hp: old.hp };
  if (!load('doors', {})[placeAt(run.stage)]) openDoor();                         // 이 기능이 생기기 전에 하던 판이에요
  openDesk();
}
const keepRun = () => { if (run) save('run', { run, kit, hp: hero.hp }); };      // 책상에 앉을 때와 문장을 고칠 때마다 저장해요
function startPractice() {
  run = null;
  kit = { owned: CARDS.map(c => c.id), sentences: load('practice2', null) || firstSentences(), active: 0, fresh: [] };
  hero = newHero();
  openDesk();
}
function enterRoom() {
  room = { ...(run ? STAGES[run.stage] : PRACTICE) };
  hero = { ...newHero(), hp: hero.hp };
  enemies = []; bullets = []; shots = []; marks = []; helpers = [];
  wave = 0; reload = .3; ending = null; jolt = 0; banner = null; before = null; roomBest = null; used = { skill: false, call: false };
  callWave();
  show('play');
  setPaused(false);
}
const callWave = () => { for (const [type, x, y] of room.waves[wave]) enemies.push(Object.assign(newEnemy(type, x, y, room.level), { wait: type === 'dummy' ? 0 : .9 })); };

function finishRoom(won) {
  if (!won) return showResult(false);
  if (!run) return openDesk();
  run.done++; run.lastBest = roomBest?.sentence || run.lastBest; run.translated = false;
  if (run.stage === STAGES.length - 1) return tellStory('ending', () => showResult(true));
  if (isBossRoom(run.stage)) return arrive();
  const offer = offerCards(kit.owned, run.stage, load('pages', 0), Math.random);
  if (!offer.length) return takeCard(null);
  $('offers').innerHTML = offer.map(id => {
    const card = cardOf(id), next = swapCard(nowSentence(), id);
    const [now, then] = [nowSentence(), next || nowSentence()].map(s => number(stats(s).dps));
    const change = now !== then && then !== '0' ? `문장 ${kit.active + 1}에 넣으면<br>초당 피해 ${now} → ${then}` : '';
    return `<button class="card" data-card="${id}"><span>${card.kind}</span><b>${id}</b><span>${card.info}</span><em>${change}</em></button>`;
  }).join('');
  $('shelf-rest').textContent = isBossRoom(run.stage + 1) ? '다음은 보스 방이라서 체력을 모두 회복해요.' : '체력도 30 회복해요.';
  $('shelf-foes').innerHTML = `<b>다음 방의 적: ${foesText(run.stage + 1)}</b><br>${foesHint(run.stage + 1)}`;
  show('shelf'); sound('page');
}
function takeCard(id) {
  if (id) kit.owned.push(id);
  kit.fresh = id ? [id] : [];
  run.stage++;
  hero.hp = restHp(hero.hp, run.stage);
  openDesk();
}
$('offers').onclick = e => { const b = e.target.closest('[data-card]'); if (b) { sound('page'); takeCard(b.dataset.card); } };

// 보스를 이기면 다음 장소에 도착해요. 그곳에서 필요한 문법 카드를 받아요
function arrive() {
  run.stage++;
  hero.hp = 100;                                                                  // 새 장소에서는 체력을 모두 채우고 시작해요
  const next = place(), gifts = next.gives.filter(id => !kit.owned.includes(id));
  kit.owned.push(...gifts); kit.fresh = gifts;
  const made = readyPassive();
  openDoor(); keepRun();
  $('arrive-title').textContent = `${next.name}에 도착했어요`;
  $('arrive-unit').textContent = `이곳에서 배우는 문법: ${next.unit}`;
  $('arrive-text').textContent = next.lesson;
  $('gifts').innerHTML = gifts.map(id => `<div class="card"><b>${id}</b><span>${cardOf(id).info}</span></div>`).join('');
  $('gifts-title').hidden = !gifts.length;
  $('gifts-title').textContent = '교수에게서 문법 카드를 받았어요. 체력도 모두 채웠어요.' + (made ? ' 문장 2는 피동문으로 바꿔 두었어요.' : '');
  show('arrive'); sound('win');
}
$('arrive-go').onclick = () => { sound('page'); openDesk(); };

function showResult(won) {
  const old = load('pages', 0), after = old + run.done;
  const opened = [...openCards(after).filter(id => !openCards(old).includes(id)).map(id => `'${id}' 카드`), ...Object.values(MAJORS).filter(m => m.pages > old && m.pages <= after).map(m => m.name)];
  save('pages', after); save('run', null);
  if (run.best) save('book', [{ ...run.best, won }, ...load('book', [])].slice(0, 30));
  const where = place().name;
  setFoeName('적');
  $('result-title').textContent = won ? '이과대에 글자가 돌아왔어요!' : '오늘은 여기까지예요';
  $('result-text').textContent = won ? `${run.from ? '' : '여섯 곳을 모두 지나 '}학장님까지 설득했어요.` : `${run.done ? `${where}까지 와서 방 ${run.done}개를 통과했어요.` : '첫 방에서 쓰러졌어요.'} 문장을 바꿔서 다시 도전해 보세요.`;
  $('best').textContent = run.best ? `${sentenceText(run.best.sentence)} (피해 ${number(run.best.damage)})` : '아직 맞힌 문장이 없어요';
  const next = [...Object.values(UNLOCKS), ...Object.values(MAJORS).map(m => m.pages)].filter(n => n > after).sort((a, b) => a - b)[0];
  $('pages').textContent = `원고지 ${run.done}장을 받아서 모두 ${after}장이에요. ` + (opened.length ? `새로 열렸어요: ${opened.join(', ')}.` : next ? `${next - after}장을 더 모으면 새로운 것이 열려요.` : '모두 열었어요.');
  const again = !won && !!load('doors', {})[placeAt(run.stage)];                   // 수학관에서 쓰러지면 '다시 하기' 하나면 충분해요
  $('again-here').hidden = !again; $('again-here').textContent = `${where}부터 다시 하기`;
  $('again').className = again ? 'line' : 'go';
  show('result'); sound(won ? 'win' : 'page');
}

/* ---------- 4. 학과와 시작할 곳 고르기, 이야기 ---------- */
function openMajors() {
  const saved = load('run', null), pages = load('pages', 0) + (saved?.run.done || 0);
  $('majors').innerHTML = Object.entries(MAJORS).map(([id, m]) => `<button class="card" data-major="${id}" ${m.pages > pages ? 'disabled' : ''}><b>${m.name}</b><span>${m.info}</span><em>${m.pages > pages ? `원고지 ${m.pages}장을 모으면 열려요.` : m.play}</em></button>`).join('');
  $('major-text').textContent = `원고지가 ${pages}장 있어요.` + (saved ? ' 새로 시작하면 하던 판은 끝나고, 그 판의 원고지를 받아요.' : '');
  show('major');
}
let picked = '국문';     // 방금 고른 학과. 시작할 곳까지 고르면 판을 시작해요
$('majors').onclick = e => {
  const b = e.target.closest('[data-major]');
  if (!b) return;
  sound('page'); picked = b.dataset.major;
  if (Object.keys(load('doors', {})).length) openGates(); else startRun(picked);  // 열린 곳이 수학관뿐이면 바로 시작해요
};
function openGates() {
  $('gates').innerHTML = gateList(load('doors', {})).map((g, i) => `<button class="card" data-place="${i}" ${g.open ? '' : 'disabled'}><b>${g.name}</b><span>${g.unit}</span><em>${g.text}</em></button>`).join('');
  show('gate');
}
$('gates').onclick = e => { const b = e.target.closest('[data-place]'); if (b) { sound('page'); startRun(picked, Number(b.dataset.place)); } };

let story = null;       // { scenes: 장면들, at: 지금 장면, done: 끝나면 할 일 }
function tellStory(name, done) { story = { scenes: STORIES[name], at: 0, done }; show('story'); turnScene(0); }
function turnScene(by) {
  story.at += by;
  if (story.at >= story.scenes.length) { const { done } = story; story = null; return done(); }
  $('story-text').textContent = story.scenes[story.at].text;
  $('story-next').textContent = story.at === story.scenes.length - 1 ? '계속하기' : '다음';
  if (by) sound('page');
}
$('story-next').onclick = () => turnScene(1);
$('story-skip').onclick = () => turnScene(99);

/* ---------- 5. 책상: 칸을 고르고, 카드를 골라요 ---------- */
let desk = { tab: 0, part: 'main', slot: '목적어', translating: false };
const KIND_OF = { 관형어: '관형어', 주어: '명사', 부사어: '부사어', 목적어: '목적어', 보어: '명사', 필수부사어: '명사', 서술어: '서술어', 어미: '종결 어미', link: '겹문장', 태: '태', 시제: '시제', 독립어: '독립어' };
const HOW = { 관형어: '어떤', 주어: '누가', 부사어: '어떻게', 목적어: '무엇을', 보어: '무엇이 되는지', 필수부사어: '무엇으로 삼는지', 서술어: '어찌한다', 어미: '문장을 어떻게 끝맺는지', link: '두 문장을 하나로 잇기', 태: '하는지, 당하는지, 시키는지', 시제: '언제 일어난 일인지', 독립어: '방마다 한 번 외치는 말' };
const EMPTY = { link: '홑문장', 태: '능동', 시제: '현재', 독립어: '없음', 관형어: '선택', 부사어: '선택' };
const slotName = s => s === 'link' ? '겹문장' : partName(s);
const owns = kind => kit.owned.some(id => cardOf(id).kind === kind);
const deskSentence = () => kit.sentences[desk.tab];

function openDesk() {
  setFoeName(run && placeAt(run.stage) === PLACES.length - 1 ? '학장님' : '적');
  desk = { tab: kit.active, part: 'main', slot: '서술어', translating: false };
  goToProblem();
  if (kit.fresh.length && !checkSentence(deskSentence()).length) {                // 새 카드를 넣을 칸을 미리 골라 둬요
    const { kind } = cardOf(kit.fresh[0]), slot = SLOT_OF[kind] || kind;
    if (slot !== '목적어' || deskSentence().main.목적어) desk.slot = slot;
  }
  keepRun();
  show('desk');
}
// 문제가 있는 칸으로 저절로 옮겨 가요
function goToProblem() {
  const [problem] = checkSentence(deskSentence());
  if (problem) Object.assign(desk, { part: problem.part, slot: problem.slot });
}
function putCard(id) {
  if (desk.translating) return translateCard(id);
  const s = deskSentence(), { part, slot } = desk, value = wordAt(s, part, slot) === id ? null : id;   // 같은 카드를 다시 누르면 빠져요
  kit.sentences[desk.tab] = putWord(s, part, slot, value);
  if (slot === 'link') Object.assign(desk, { part: value ? 'first' : 'main', slot: value ? '주어' : 'link' });
  if (value || slot === 'link') goToProblem();
  if (run) keepRun(); else save('practice2', kit.sentences);
  sound('shoot'); showDesk(); tryAgain();
}
function translateCard(id) {                                                     // 외국어학과: 방마다 한 번
  const to = translate(id, kit, run.stage, load('pages', 0), Math.random);
  run.translated = true; desk.translating = false; kit.fresh = [to];
  goToProblem(); keepRun(); sound('page'); showDesk(); tryAgain();
}
function slotHtml(part, slot, problems) {
  const s = deskSentence(), value = wordAt(s, part, slot), wrong = problems.some(p => p.part === part && p.slot === slot), here = !desk.translating && desk.part === part && desk.slot === slot;
  const text = !value ? EMPTY[slot] || '빈칸' : slot === '서술어' ? value.slice(0, -1) + '-' : showPart[slot] ? showPart[slot](value) : value;
  const size = slot === '부사어' ? ' wide' : slot === '어미' ? ' small' : '';
  return `<div class="slot${size}"><button data-part="${part}" data-slot="${slot}" class="${[!value && 'empty', wrong && 'wrong', here && 'here'].filter(Boolean).join(' ')}" aria-pressed="${here}">${text}</button>${slotName(slot)}</div>`;
}
let warned = false;     // 안 통하는 문장으로 가려고 한다고 이미 알려줬는지
function showDesk() {
  warned = false;
  const s = deskSentence(), problems = checkSentence(s), fixed = LINKS[s.link]?.verb;
  // 카드가 있거나, 서술어가 필요로 하거나, 이미 채워진 칸만 보여줘요
  const slotsOf = c => PARTS.filter(p => c[p] || ['주어', '서술어'].includes(p) || (['관형어', '부사어'].includes(p) && owns(KIND_OF[p])) || (VERBS[c.서술어]?.needs || []).includes(p));
  const row = part => slotsOf(s[part]).map(p => slotHtml(part, p, problems)).join('');
  const mainRow = fixed ? ['관형어', '주어'].filter(p => p === '주어' || owns('관형어')).map(p => slotHtml('main', p, problems)).join('') + `<div class="slot"><button class="fixed" disabled>${fixed.slice(0, -1)}-</button>서술어</div>` : row('main');
  // 문장 전체에 걸리는 문법은 따로 모아서 한 줄로 보여줘요
  const extras = ['독립어', 'link', '태', '시제'].filter(slot => owns(KIND_OF[slot]) && !(fixed && slot === '태'));
  $('slots').innerHTML = (s.link ? `<div class="row">${row('first')}</div>` : '') + `<div class="row">${mainRow}${slotHtml('main', '어미', problems)}</div>` +
    (extras.length ? `<div class="row extra">${extras.map(slot => slotHtml('main', slot, problems)).join('')}</div>` : '');
  for (const t of [0, 1]) { $('tab-' + t).setAttribute('aria-pressed', desk.tab === t); $('tab-' + t).className = checkSentence(kit.sentences[t]).length ? 'wrong' : ''; }
  $('message').textContent = problems.length ? (s.link ? (problems[0].part === 'first' ? '앞 절: ' : '뒤 절: ') : '') + problems[0].text : sentenceText(s);
  $('message').className = problems.length ? 'bad' : '';
  $('note').textContent = problems.length ? '' : explain(s);
  $('tip').hidden = !run; $('tip').innerHTML = run ? `<b>다음 방의 적: ${foesText(run.stage)}</b> ${foesHint(run.stage)}` : '';

  const pages = load('pages', 0);
  $('translate').hidden = !(run?.major === '외국어') || run.translated; $('translate').setAttribute('aria-pressed', desk.translating);
  $('pick-title').textContent = desk.translating ? '번역할 카드를 골라 주세요. 같은 종류의 다른 카드로 바뀌어요.' : `${slotName(desk.slot)} 칸(${HOW[desk.slot]})에 넣을 카드를 골라 주세요.`;
  const value = desk.translating ? null : wordAt(s, desk.part, desk.slot);
  const list = desk.translating ? CARDS.filter(c => kit.owned.includes(c.id) && canTranslate(c.id, kit.owned, run.stage, pages)) : CARDS.filter(c => c.kind === KIND_OF[desk.slot] && kit.owned.includes(c.id));
  $('desk').classList.toggle('many', list.length > 7);
  $('cards').innerHTML = list.map(c => `<button class="card${kit.fresh.includes(c.id) ? ' new' : ''}" data-card="${c.id}" aria-pressed="${value === c.id}"><b>${c.id}</b><span>${value === c.id ? '한 번 더 누르면 빠져요.' : c.info}</span></button>`).join('') || '<p>아직 이 칸에 넣을 카드가 없어요. 방을 끝내면 책장에서 얻을 수 있어요.</p>';

  const other = checkSentence(kit.sentences[1 - desk.tab]).length, r = problems.length ? null : stats(s);
  $('preview').textContent = !r ? '문법에 맞아야 발사할 수 있어요.' : other ? `문장 ${2 - desk.tab}도 완성해 주세요.` : r.damage ? `한 번에 피해 ${number(r.damage)}, ${number(r.interval)}초마다 발사, 초당 피해 ${number(r.dps)}${r.bonus ? `. ${r.bonus} 보너스!` : ''}` : '피해는 없지만 6초 동안 내가 강해져요.';
  $('go-room').disabled = problems.length || other;
  $('go-room').textContent = !run ? '시험장으로 가기' : isBossRoom(run.stage) ? '교수에게 가기' : `${run.stage % 6 + 1}번 방으로`;
  if (run?.stage === STAGES.length - 1) $('go-room').textContent = '학장님께 가기';
}
$('slots').onclick = e => { const b = e.target.closest('[data-slot]'); if (b) { Object.assign(desk, { part: b.dataset.part, slot: b.dataset.slot, translating: false }); showDesk(); } };
$('cards').onclick = e => { const b = e.target.closest('[data-card]'); if (b) putCard(b.dataset.card); };
$('translate').onclick = () => { desk.translating = !desk.translating; showDesk(); };
for (const t of [0, 1]) $('tab-' + t).onclick = () => { desk = { tab: t, part: 'main', slot: '서술어', translating: false }; kit.active = t; goToProblem(); keepRun(); showDesk(); tryAgain(); };

// 책상 위의 허수아비: 지금 문장을 계속 쏴서 보여줘요
const TRY = { w: 900, h: 260, ground: 226, rulers: [], books: null };
let trial = { bullets: [], dummy: null, wait: 0, marks: [], helpers: [] };
const tryAgain = () => { trial = { bullets: [], dummy: Object.assign(newEnemy('dummy', 0, 226)), wait: .2, marks: [], helpers: [] }; };
function drawTry(dt, time) {
  const canvas = $('try');
  if (!canvas.clientWidth) return;
  TRY.w = Math.max(480, 190 * canvas.clientWidth / canvas.clientHeight);                 // 좁은 화면에서는 허수아비를 가까이 세워요
  const h = TRY.w * canvas.clientHeight / canvas.clientWidth, [sx, sy] = fit(canvas, TRY.w, h), s = deskSentence(), x = TRY.w * .72, me = { major: run?.major, power: {}, enemies: [trial.dummy] };
  pen = canvas.getContext('2d'); pen.setTransform(sx, 0, 0, sy, 0, 0); drawPaper(TRY.w, h, 38); pen.translate(0, h - 34 - TRY.ground);
  trial.dummy.x = x;
  trial.wait -= dt;
  const aim = { angle: 0, x, y: 160 };
  if (trial.wait <= 0 && !checkSentence(s).length) {
    trial.bullets.push(...newVolley(s, 120, 186, aim, Math.random, me)); trial.wait = Math.max(1.1, stats(s).interval);
    if (s.link === '-다고') trial.helpers = [newHelper(s, 170, 186)];
  }
  for (const f of trial.helpers) trial.bullets.push(...stepHelper(f, dt, [trial.dummy], TRY, Math.random, me));
  for (const b of [...trial.bullets]) {
    stepBullet(b, dt, TRY, aim);
    for (const hit of strike(b, [trial.dummy], [], TRY)) if (hit.damage) trial.marks.push({ x: x + 76 + trial.marks.length % 2 * 44, y: 170, number: number(hit.damage), age: 0 });
    if (b.drops) trial.bullets.push(...b.drops.splice(0));
  }
  trial.bullets = trial.bullets.filter(b => b.alive); trial.helpers = trial.helpers.filter(f => f.left > 0); trial.dummy.sway = Math.max(0, trial.dummy.sway - dt * 2.2);
  for (const m of trial.marks) m.age += dt; trial.marks = trial.marks.filter(m => m.age < .9);
  drawGround(226, TRY.w, 300); drawEnemy(trial.dummy, time); drawHero({ x: 90, y: 226, face: 1, roll: 0, onGround: true }, 0, time);
  trial.helpers.forEach(f => drawHelper(f, time)); trial.bullets.forEach(b => drawBullet(b, TRY)); trial.marks.forEach(drawMark);
}

/* ---------- 6. 플레이: dt초만큼 진행해요 ---------- */
const penAt = () => ({ x: hero.x, y: hero.y + (hero.flip ? PEN : -PEN) });
// 지금 겨눈 각도와 자리. 휴대폰에서는 스틱이 정하고, 조준 도움이 켜져 있으면 가까운 적에게 맞춰 줘요
function aimSpot() {
  const from = penAt();
  if (!touch) return { angle: Math.atan2(mouse.y - from.y, mouse.x - from.x), x: mouse.x, y: mouse.y };
  let { angle, far } = stick;
  if (settings.assist && mouse.down) {
    const help = helpAim(stick.pulled ? angle : null, from, enemies, room);
    if (help) { angle = help.angle; far = help.far || far; if (!stick.pulled) stick.angle = angle; }
  }
  return { angle, x: from.x + Math.cos(angle) * far, y: from.y + Math.sin(angle) * far };
}
const aimAngle = () => aimSpot().angle;
const me = () => ({ major: run?.major, before, power: hero.power, enemies });
const loadVolley = (s, rnd) => { const a = aimSpot(), p = penAt(); return newVolley(s, p.x + Math.cos(a.angle) * 30, p.y + Math.sin(a.angle) * 30, a, rnd, me()); };

// 문장 하나를 쏴요. times는 사학과의 '되풀이'처럼 더 세게 쏠 때 곱하는 수예요
function fire(s, times = 1) {
  const volley = loadVolley(s, Math.random);
  for (const b of volley) { b.times *= times; if (b.thenTimes) b.thenTimes *= times; }
  bullets.push(...volley);
  for (const p of selfPowers(s)) hero.power[p] = 6;                             // 서술절은 6초 동안 나를 강하게 해요
  if (s.link === '-다고') { const p = penAt(); helpers = [...helpers, newHelper(s, p.x, p.y)].slice(-2); }
  if (s.main.태 === '피동' && !volley.length) marks.push({ x: hero.x, y: hero.y - 100, word: '가까운 적이 없어요', burst: 0, age: 0 });
  before = s; room.echo = s; sound('shoot');
}
// 특수기 두 가지: 학과의 특기와 독립어. 방마다 한 번씩 쓸 수 있어요
const skillReady = () => MAJORS[run?.major]?.skill && !used.skill && (run.major !== '사학' || run.lastBest);
const callWord = () => used.call ? null : nowSentence().call;
function useSkill() {
  if (!skillReady() || ending || paused) return;
  used.skill = true;
  if (run.major === '철학') { askWhy(enemies); banner = { text: '왜?', age: 0 }; } else fire(run.lastBest, 1.5);
  sound('win'); showSpecials();
}
function shoutCall() {
  const word = callWord();
  if (!word || ending || paused) return;
  used.call = true; useCall(word, hero, room);
  if (word === '얘들아') { const p = penAt(); bullets.push(...callVolley(nowSentence(), p.x, p.y, Math.random, me())); }
  marks.push({ x: hero.x, y: hero.y - 100, word: `${word}!`, burst: 0, age: 0 }); sound('win'); showSpecials();
}

function update(dt) {
  stepHero(hero, keys, dt, room);
  if (hero.roll <= 0 && !keys.left && !keys.right) hero.face = Math.cos(aimAngle()) < 0 ? -1 : 1;
  reload -= dt; jolt = Math.max(0, jolt - dt);
  if (mouse.down && reload <= 0 && hero.roll <= 0 && !ending) { fire(nowSentence()); reload = stats(nowSentence()).interval; }
  for (const h of helpers) bullets.push(...stepHelper(h, dt, enemies, room, Math.random, me()));
  helpers = helpers.filter(h => h.left > 0);

  const aim = aimSpot();
  for (const b of [...bullets]) {
    stepBullet(b, dt, room, aim);
    const hits = strike(b, enemies, shots, room), burst = VERBS[b.clause.서술어].splash || (b.then && VERBS[b.then.서술어].splash);
    if (b.drops) bullets.push(...b.drops.splice(0));
    if (hits.length && !b.alive || b.blocked) {
      const word = hits.some(h => h.reflected) ? '반사!' : hits.length && hits.every(h => h.blocked) ? '팅!' : burst ? '펑!' : hits.length ? '콕!' : '툭';
      marks.push({ x: b.x, y: b.y, word, burst: burst && word === '펑!' ? burst * b.size : 0, age: 0 });
      sound(word === '팅!' || word === '툭' || word === '반사!' ? 'block' : burst ? 'burst' : 'hit');
    }
    for (const h of hits) {
      if (h.heal) hero.hp = Math.min(100, hero.hp + h.heal);
      if (h.damage) marks.push({ x: h.enemy.x + (Math.random() - .5) * 30, y: topOf(h.enemy) - 34, number: number(h.damage), big: h.damage >= 30, age: 0 });
      if (h.from) marks.push({ x: (h.from.x + h.enemy.x) / 2, y: middleOf(h.enemy), word: '퍽!', burst: 0, age: 0 });
    }
    if (run && hits.length && b.volley.dealt) {
      const now = { sentence: b.volley.sentence, damage: b.volley.dealt };
      if (now.damage > (roomBest?.damage || 0)) roomBest = now;
      if (now.damage > (run.best?.damage || 0)) run.best = now;
    }
  }
  bullets = bullets.filter(b => b.alive);

  stepEnemies(enemies, hero, dt, room, shots, Math.random);
  for (const e of enemies) {
    if (e.phase !== e.heard && (e.curve || e.columns || e.quakes)) sound('chalk');
    e.heard = e.phase;
    if (e.announce) { banner = { text: e.announce, age: 0 }; e.announce = null; sound('flip'); }
    if (e.gone && !e.absorbed && !e.told) { e.told = true; e.curve = e.columns = e.quakes = null; marks.push({ x: e.x, y: topOf(e), word: '전과!', burst: 0, age: 0 }); sound('calm'); if (e.boss) { for (const o of enemies) o.gone = true; Object.assign(room, { flip: false, warn: null }); } }
  }
  if (room.flip !== room.flipHeard) { if (room.flipHeard !== undefined) sound('flip'); room.flipHeard = !!room.flip; }
  moveShots(shots, dt, room);
  shots = shots.filter(s => s.alive);
  if (!ending && hurtHero(hero, enemies, shots, room)) { jolt = .25; sound('hurt'); marks.push({ x: hero.x, y: hero.y - 90, word: '아야!', burst: 0, age: 0 }); }

  for (const m of marks) m.age += dt;
  marks = marks.filter(m => m.age < (m.number ? .9 : m.word.length > 4 ? 1 : .45));
  if (banner && (banner.age += dt) > 1.8) banner = null;

  if (!ending && hero.hp <= 0) { hero.hp = 0; ending = { won: false, age: 0 }; }
  if (!ending && enemies.every(e => e.gone)) {
    if (++wave < room.waves.length) callWave();
    else { ending = { won: true, age: 0 }; shots = []; sound('clear'); }
  }
  if (ending && (ending.age += dt) > 1.9) finishRoom(ending.won);
}

/* ---------- 7. 플레이 화면 그리기: 배경은 세 장을 미리 그려 두고 번갈아 보여줘요 ---------- */
let layers = [];
function buildLayers() {
  const canvas = $('room'), [sx, sy] = fit(canvas, room.w, room.h);
  layers = [0, 1, 2].map(n => {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    pen = c.getContext('2d'); pen.scale(sx, sy); frame = n; drawRoomBack(room, run ? room.level : -1, touch);
    return c;
  });
}
const POWER_NAMES = { fast: '빠름', strong: '힘', tough: '튼튼', fury: '화남' };
function drawRoom(time) {
  const canvas = $('room');
  pen = canvas.getContext('2d');
  pen.setTransform(1, 0, 0, 1, 0, 0); pen.drawImage(layers[frame], 0, 0);
  const move = jolt && !calm ? Math.sin(time * 70) * jolt * 30 : 0;
  pen.setTransform(canvas.width / room.w, 0, 0, canvas.height / room.h, move, 0);
  if (room.plates) drawPlates(room);
  if (room.flip || room.warn) drawCeiling(room, time);
  drawBooks(room);
  for (const e of enemies) drawDanger(e, room, time);
  for (const e of [...enemies].sort((a, b) => b.gone - a.gone)) drawEnemy(e, time);
  helpers.forEach(h => drawHelper(h, time));
  const now = nowSentence(), angle = aimAngle();
  if (hero.roll <= 0 && !ending) for (const b of loadVolley(now, () => .5)) {
    if (b.direct) { startDoodle(77); oval(b.x, b.y, 44, 42, { color: BLUE, width: 3 }); continue; }   // 피동문은 겨눈 적에 동그라미를 쳐요
    tracePath(b, 34, b.clause.부사어 === '우수수' ? 900 : 430, 17, room, (x, y, d) => dot(x, y, 3, `rgba(29, 78, 216, ${.55 * Math.max(.2, 1 - d / 470)})`));
  }
  if (now.ending === '-자' && !ending) { pen.globalAlpha = .4; drawHero({ ...hero, x: cloneX(hero.x, angle), safe: 0 }, angle, time); pen.globalAlpha = 1; }
  if (ending && !ending.won) { pen.save(); pen.translate(hero.x, hero.y); pen.rotate(-hero.face * 1.45); drawHero({ ...hero, x: 0, y: 0, safe: 0, onGround: true, walking: false, flip: false }, .4, 0); pen.restore(); }
  else drawHero(hero, angle, time);
  const powers = Object.entries(hero.power).filter(([, left]) => left > 0).map(([k]) => POWER_NAMES[k]).join(', ');
  if (powers) write(powers, hero.x, hero.flip ? hero.y + 118 : hero.y - 112, 24, BLUE, { halo: 6 });
  bullets.forEach(b => drawBullet(b, room));
  shots.forEach(drawShot);
  marks.forEach(drawMark);
  const boss = enemies.find(e => e.boss && !e.gone);
  if (boss) { startDoodle(95); box(340, 76, 600, 20, { fill: PAPER, width: 4 }); pen.fillStyle = RED; pen.fillRect(344, 80, 592 * Math.max(0, boss.hp / boss.maxHp), 12); write(BOSSES[boss.type].name, 640, 54, 34, INK, { halo: 8 }); }
  if (banner) { pen.globalAlpha = Math.min(1, (1.8 - banner.age) * 3); write(banner.text, 640, 200, 64, RED, { halo: 14 }); pen.globalAlpha = 1; }
  if (ending?.won) drawStamp(run && isBossRoom(run.stage) ? '승리!' : '통과!', 640, 300, ending.age);
}
function showHud() {
  const fill = Math.max(0, hero.hp) / 20, text = [0, 1, 2, 3, 4].map(i => `<i style="--fill:${Math.max(0, Math.min(1, fill - i)).toFixed(2)}"></i>`).join('');
  if ($('hp').innerHTML !== text) { $('hp').innerHTML = text; $('hp').setAttribute('aria-label', `체력 ${Math.ceil(hero.hp)}`); }
}
function showSentences() {
  $('now').innerHTML = sentenceWords(nowSentence()).map((w, i, all) => `<div><b>${w.text}${i === all.length - 1 ? ENDINGS[nowSentence().ending] : ''}</b><span>${w.label}</span></div>`).join('');
  $('next').textContent = `Q를 누르면: ${sentenceText(kit.sentences[1 - kit.active])}`;
  showSpecials();
}
// 특수기 버튼: 쓸 것이 있을 때만 보여줘요. 휴대폰과 컴퓨터의 버튼을 함께 바꿔요
function showSpecials() {
  const skill = MAJORS[run?.major]?.skill, call = nowSentence().call;
  for (const [id, text, ready, key] of [['skill', skill, skillReady(), 'F'], ['call', call, !!callWord(), 'R']]) {
    for (const el of [$(id), $('pc-' + id)]) { el.hidden = !text; el.disabled = !ready; }
    $(id).textContent = text || ''; $('pc-' + id).textContent = text ? `${text} (${key})` : '';
  }
}
function swapSentence() { kit.active = 1 - kit.active; reload = Math.max(reload, .15); sound('swap'); showSentences(); }

/* ---------- 8. 화면 바꾸기 ---------- */
const VIEWS = ['title', 'story', 'major', 'gate', 'desk', 'play', 'shelf', 'arrive', 'result', 'book', 'settings'];
function show(name) {
  view = name;
  for (const id of VIEWS) $(id).hidden = id !== name;
  letGo(); layout(); scrollTo(0, 0);
  if (name === 'title') $('continue').hidden = !load('run', null);
  if (name === 'desk') { showDesk(); tryAgain(); }
  if (name === 'play') {
    $('place').textContent = room.name; $('pause').hidden = !run; $('open-desk').hidden = !!run;
    showSentences(); buildLayers(); $('room').focus({ preventScroll: true });
  }
}
function setPaused(on) { paused = on; $('paused').hidden = !on; letGo(); if (!on && view === 'play') $('room').focus({ preventScroll: true }); }
const press = (id, action) => { $(id).onclick = () => { readySound(); action(); }; };
press('start', startGame); press('continue', continueRun); press('practice', startPractice); press('again', openMajors);
press('close-gate', openMajors); press('again-here', () => startRun(run.major, placeAt(run.stage)));
for (const id of ['home', 'close-book', 'leave-desk', 'close-major']) press(id, () => show('title'));
press('go-room', () => {
  // 두 문장이 모두 되돌아오면 한 번 알려줘요. 다시 누르면 그대로 들어가요
  if (!run || warned || !kit.owned.includes('피동') || kit.sentences.some(passesMirror) || !foesIn(run.stage).some(([kind]) => kind === 'mirror')) return enterRoom();
  warned = true; sound('swap');
  $('preview').textContent = '두 문장 모두 반작용 졸병 앞에서는 되돌아와요. 피동문을 하나 만들어 보세요.'; $('go-room').textContent = '그래도 가기';
}); press('open-desk', openDesk);
press('pause', () => setPaused(true)); press('resume', () => setPaused(false)); press('quit', () => { setPaused(false); show('title'); });
press('retry', () => { setPaused(false); continueRun(); });                      // 저장해 둔 책상으로 돌아가요
press('pc-skill', useSkill); press('pc-call', shoutCall);
$('continue').hidden = !load('run', null);

// 설정: 첫 화면과 잠시 멈춤에서 열 수 있어요. 닫으면 열었던 곳으로 돌아가요
let cameFrom = 'title';
function changeSetting(name, value) { settings[name] = value; save('settings', settings); showSettings(); }
function showSettings() {
  muted = !settings.sound;
  for (const b of document.querySelectorAll('[data-set]')) { const on = settings[b.dataset.set]; b.textContent = on ? '켜짐' : '꺼짐'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${b.parentElement.querySelector('h3').textContent} ${on ? '켜짐' : '꺼짐'}`); }
  $('size').value = settings.size;
}
for (const b of document.querySelectorAll('[data-set]')) b.onclick = () => { readySound(); changeSetting(b.dataset.set, !settings[b.dataset.set]); sound('swap'); };
$('size').oninput = () => changeSetting('size', Number($('size').value));
for (const id of ['open-settings', 'pause-settings']) press(id, () => { cameFrom = view; showSettings(); show('settings'); });
press('close-settings', () => { show(cameFrom); if (cameFrom === 'play') setPaused(true); });

// 공지: 내용을 새로 쓸 때 이름을 바꾸면 다시 한 번 떠요
const NOTICE = '2026-12-29-반작용 졸병';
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
  $('picture').querySelector('div').innerHTML = `<img src="${url}" alt="${sentenceText(s)}">`;
  $('picture').querySelector('a').href = url; $('picture').querySelector('a').hidden = framed;
  $('picture').querySelector('p').textContent = touch ? '그림을 길게 눌러서 저장할 수도 있어요.' : framed ? '그림을 오른쪽 클릭해서 저장해 주세요.' : '';
  $('picture').hidden = false; $('picture').scrollIntoView({ block: 'nearest' });
};

/* ---------- 9. 키보드와 마우스 ---------- */
// 글자가 아니라 키의 위치(code)를 보니까 한글 입력 상태여도 움직여요
const KEYS = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', KeyW: 'jump', ArrowUp: 'jump', ShiftLeft: 'roll', ShiftRight: 'roll', KeyS: 'roll', ArrowDown: 'roll' };
addEventListener('keydown', e => {
  if (!e.repeat && view === 'play') {
    if (e.code === 'Escape' && run) return setPaused(!paused);
    if (e.code === 'KeyE' && !run) return openDesk();
    if (e.code === 'KeyQ' && !paused) return swapSentence();
    if (e.code === 'KeyF') return useSkill();
    if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) return shoutCall();
  } else if (!e.repeat && e.code === 'KeyE' && view === 'desk' && !run && !$('go-room').disabled) return enterRoom();
  if (view !== 'play' || paused || !KEYS[e.code]) return;
  e.preventDefault(); keys[KEYS[e.code]] = true;
});
addEventListener('keyup', e => { if (KEYS[e.code]) keys[KEYS[e.code]] = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && view === 'play' && run) setPaused(true); });
const point = e => { const r = $('room').getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width * room.w; mouse.y = (e.clientY - r.top) / r.height * room.h; };
if (!touch) {
  $('room').addEventListener('pointerdown', e => { point(e); if (e.button === 0) mouse.down = true; });
  addEventListener('pointermove', e => { if (view === 'play') point(e); });
  addEventListener('pointerup', () => { mouse.down = false; });
}

/* ---------- 10. 1초에 60번 정도 다시 그리기 ---------- */
let last = 0;
function loop(ms) {
  const time = ms / 1000, dt = Math.min(time - last, 1 / 30);
  last = time;
  frame = calm ? 0 : Math.floor(time * 6) % 3;
  if (view === 'play' && $('rotate').hidden) { if (!paused) update(dt); if (view === 'play') { drawRoom(time); showHud(); } }
  if (view === 'title') drawPoster($('poster'), calm ? 0 : time);
  if (view === 'story' && story) drawStory($('scene'), story.scenes[story.at], calm ? 0 : time);
  if (view === 'desk') drawTry(dt, time);
  requestAnimationFrame(loop);
}
addEventListener('load', () => requestAnimationFrame(loop));
// 손글씨 글꼴이 도착하면 배경의 글자도 다시 그려요
document.fonts.load(`700 40px Gaegu`, CARDS.map(c => c.id).join('') + PLACES.map(p => p.name + p.notes.join('')).join('') + Object.values(BOSSES).map(b => b.name).join('') + '이과대기하미적분걷기점프구르마우스로발사바꾸콕펑툭팅퍽반사전과아야통과승리과거현재미래용액사돌곧뒤집혀요').then(() => { if (view === 'play') buildLayers(); }).catch(() => {});
