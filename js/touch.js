/* ================================================================
   휴대폰 조작: 스틱 두 개와 버튼. 자리 계산은 rules.js의 buttonSpots에 있어요.
   ================================================================ */
let turned = false;        // 회전이 잠겨서 화면을 직접 돌렸는지
let arranging = false;     // 설정에서 버튼을 옮기는 중인지
let spots = {};            // 버튼마다 지금 자리와 크기
const isTurned = () => document.body.classList.contains('turned');
const playSize = () => isTurned() ? [innerHeight, innerWidth] : [innerWidth, innerHeight];

function layout() {
  const portrait = innerHeight > innerWidth, turnNow = turned && portrait;
  document.body.classList.toggle('touch', touch);
  document.body.classList.toggle('turned', turnNow);
  document.body.classList.toggle('phone', touch && (turnNow ? innerWidth : innerHeight) < 500);
  $('rotate').hidden = !(touch && view === 'play' && portrait && !turned);
  if (touch) placeButtons();
}
function moveButton(name, x, y) { $(name).style.left = `${x}px`; $(name).style.top = `${y}px`; }
function placeButtons() {
  spots = buttonSpots(...playSize(), settings.size, settings.spots);
  for (const [name, spot] of Object.entries(spots)) if ($(name)) { moveButton(name, spot.x, spot.y); Object.assign($(name).style, { width: `${spot.w}px`, height: `${spot.h}px` }); }
}

/* ---------- 손가락 하나를 따라가요. 손가락마다 따로 받아서 여러 개를 한꺼번에 누를 수 있어요 ---------- */
function track(el, { down, move, up }) {
  let finger = null;
  const at = e => playPoint(e.clientX, e.clientY, isTurned(), innerWidth);
  el.addEventListener('pointerdown', e => { if (finger !== null) return; readySound(); finger = e.pointerId; el.setPointerCapture(finger); down(...at(e)); });
  el.addEventListener('pointermove', e => { if (e.pointerId === finger) move?.(...at(e)); });
  const end = e => { if (e.pointerId === finger) { finger = null; up(); } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
// 스틱: 화면 반쪽 어디에 손가락을 대도 그 자리로 스틱이 따라와요
function joystick(zone, name, push, release) {
  const el = $(name), knob = el.firstElementChild;
  let from = null;
  const pull = (x, y) => {
    const far = Math.hypot(x - from.x, y - from.y), reach = spots[name].w / 2;
    if (name === 'walk' && far > reach) {                // 멀리 밀면 스틱이 끌려와서, 반대쪽으로 바로 돌아설 수 있어요
      from.x = x + (from.x - x) * reach / far; from.y = y + (from.y - y) * reach / far; moveButton(name, from.x, from.y);
    }
    const dx = x - from.x, dy = y - from.y, short = Math.min(1, reach * .6 / (Math.hypot(dx, dy) || 1));
    knob.style.transform = `translate(${dx * short}px, ${dy * short}px)`;
    push(dx, dy);
  };
  track($(zone), {
    down(x, y) {
      const home = spots[name];
      from = Math.hypot(x - home.x, y - home.y) < home.w / 2 ? { x: home.x, y: home.y } : { x, y };
      moveButton(name, from.x, from.y); el.classList.add('on'); pull(x, y);
    },
    move: pull,
    up() { release(); el.classList.remove('on'); knob.style.transform = ''; moveButton(name, spots[name].x, spots[name].y); },
  });
}

/* ---------- 스틱과 버튼이 하는 일 ---------- */
let pushed = {};                                           // 왼쪽 스틱이 시키는 것
const pressed = { jump: false, roll: false };              // 버튼이 시키는 것
const mixKeys = () => Object.assign(keys, { left: !!pushed.left, right: !!pushed.right, jump: !!pushed.jump || pressed.jump, roll: !!pushed.roll || pressed.roll });
joystick('left-zone', 'walk', (dx, dy) => { pushed = stickMoves(dx, dy, settings.flick); mixKeys(); }, () => { pushed = {}; mixKeys(); });
joystick('right-zone', 'stick', (dx, dy) => {
  const far = Math.hypot(dx, dy);
  mouse.down = true; stick.pulled = far >= 12;
  if (stick.pulled) { stick.angle = Math.atan2(dy, dx); stick.far = 120 + Math.min(1, far / 60) * 460; }   // 멀리 끌수록 먼 곳을 겨눠요
}, () => { mouse.down = false; stick.pulled = false; });
for (const name of ['jump', 'roll']) {
  const push = on => { pressed[name] = on; mixKeys(); $(name).classList.toggle('on', on); };
  track($(name), { down: () => arranging || push(true), up: () => push(false) });
}
track($('swap'), { down() { if (!arranging) { swapSentence(); $('swap').classList.add('on'); } }, up: () => $('swap').classList.remove('on') });
for (const [name, action] of [['skill', useSkill], ['call', shoutCall]]) track($(name), { down() { if (!arranging && !$(name).disabled) action(); }, up() {} });
// 누르고 있던 것을 모두 놓아요
function letGo() {
  for (const key in keys) keys[key] = false;
  pushed = {}; pressed.jump = pressed.roll = false; mouse.down = false; stick.pulled = false;
  for (const el of document.querySelectorAll('#controls .on')) el.classList.remove('on');
  for (const name of ['walk', 'stick']) $(name).firstElementChild.style.transform = '';
}
addEventListener('blur', letGo);

/* ---------- 버튼 자리 옮기기 ---------- */
function arrange(on) {
  arranging = on; document.body.classList.toggle('arranging', on); $('arrange').hidden = !on;
  if (on) for (const [name, text] of [['skill', '특기'], ['call', '독립어']]) Object.assign($(name), { hidden: false, disabled: false, textContent: text });   // 옮길 수 있게 모두 보여줘요
}
$('open-arrange').onclick = () => {
  kit ||= { owned: START_CARDS, sentences: firstSentences(), active: 0, fresh: [] };   // 아직 한 판도 안 했을 때
  const back = cameFrom;                                   // 게임을 멈추고 들어왔을 수도 있으니 방은 건드리지 않아요
  show('play'); paused = true; $('paused').hidden = true; arrange(true); layout();
  $('arrange-done').onclick = () => { arrange(false); show('settings'); cameFrom = back; };
};
$('arrange-reset').onclick = () => { changeSetting('spots', {}); placeButtons(); };
for (const el of document.querySelectorAll('.ctl')) {
  let grab = null;
  track(el, {
    down(x, y) { if (arranging) grab = { x: x - spots[el.id].x, y: y - spots[el.id].y }; },
    move(x, y) {
      if (!grab) return;
      const [w, h] = playSize();
      settings.spots = { ...settings.spots, [el.id]: { x: (x - grab.x) / w, y: (y - grab.y) / h } }; placeButtons();
    },
    up() { if (grab) { grab = null; changeSetting('spots', Object.fromEntries(Object.keys(settings.spots).map(n => [n, { x: spots[n].x / playSize()[0], y: spots[n].y / playSize()[1] }]))); } },
  });
}

/* ---------- 화면 설정 ---------- */
addEventListener('resize', () => { layout(); if (view === 'play') buildLayers(); });
// 플레이 중에는 확대, 밀기, 길게 눌러 선택하기를 막아요
$('play').addEventListener('touchstart', e => { if (!e.target.closest('#open-desk, #pause, #paused, #arrange')) e.preventDefault(); }, { passive: false });
$('play').addEventListener('contextmenu', e => { if (touch) e.preventDefault(); });
$('turn').onclick = () => { turned = true; layout(); buildLayers(); };
layout();
