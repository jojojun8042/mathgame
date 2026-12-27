/* ================================================================
   그림: 선을 일부러 흔들어서 손으로 그린 낙서처럼 보이게 해요.
   ================================================================ */
const PAPER = '#fdfdfb', INK = '#17171b', RED = '#d81e2c', BLUE = '#1d4ed8', PENCIL = '#cdd0d8', LINE = '#dbe6f4';
const HAND = 'Gaegu, "Nanum Pen Script", "Malgun Gothic", sans-serif', MATH = 'Georgia, "Times New Roman", serif';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let pen;          // 지금 그리고 있는 캔버스
let frame = 0;    // 0, 1, 2를 오가며 선이 살아 움직이는 느낌을 줘요
let count = 0;

/* ---------- 1. 낙서 펜 ---------- */
// 그림마다 번호를 정해 두면, 같은 그림은 늘 같은 모양으로 흔들려요
const startDoodle = id => { count = id * 997 + frame * 131; };
const shake = () => { const n = Math.sin(++count * 127.1) * 43758.5453; return (n - Math.floor(n)) * 2 - 1; };

function scribble(points, { color = INK, width = 3, fill, rough = 1.5 } = {}) {
  pen.beginPath();
  points.forEach(([x, y], i) => {
    const [fromX, fromY] = points[i - 1] || [x, y];
    const steps = Math.max(1, Math.round(Math.hypot(x - fromX, y - fromY) / 26));
    for (let k = 1; k <= steps; k++) pen.lineTo(fromX + (x - fromX) * k / steps + shake() * rough, fromY + (y - fromY) * k / steps + shake() * rough);
  });
  if (fill) { pen.fillStyle = fill; pen.fill(); }
  pen.strokeStyle = color; pen.lineWidth = width; pen.lineJoin = pen.lineCap = 'round';
  if (width) pen.stroke();
}
const box = (x, y, w, h, style) => scribble([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y - 1]], style);
const oval = (x, y, rx, ry, style) => scribble(Array.from({ length: 35 }, (_, i) => {
  const a = -1.9 + i / 32 * Math.PI * 2;
  return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
}), { rough: .6, ...style });
// 굵은 테두리 글자처럼, 속이 하얀 두꺼운 선
function fatLine(points, width) {
  const start = count; scribble(points, { width: width + 7, rough: .8 });
  count = start; scribble(points, { width, rough: .8, color: PAPER });
}
const dot = (x, y, r, color = INK) => { pen.fillStyle = color; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill(); };
function write(text, x, y, size, color = INK, { weight = 700, align = 'center', font = HAND, halo = 0 } = {}) {
  pen.font = `${weight} ${size}px ${font}`; pen.textAlign = align; pen.textBaseline = 'middle';
  if (halo) { pen.strokeStyle = PAPER; pen.lineWidth = halo; pen.lineJoin = 'round'; pen.strokeText(text, x, y); }
  pen.fillStyle = color; pen.fillText(text, x, y);
}

/* ---------- 2. 주인공 ---------- */
function drawHero(hero, aim, time, size = 1.15) {
  const { x, y, face, roll, walking, onGround } = hero;
  if (hero.safe > 0 && hero.safe < 1 && !calm && Math.floor(time * 14) % 2) return;   // 맞은 뒤에는 깜빡여요
  startDoodle(1);
  pen.save(); pen.translate(x, y); pen.scale(size, size);
  if (roll > 0) {                                   // 몸을 동그랗게 말고 굴러요
    pen.translate(0, -25); pen.rotate(face * (1 - roll / HERO.rollTime) * Math.PI * 2);
    oval(0, 0, 25, 24, { fill: PAPER });
    scribble([[-14, 4], [-4, 13], [9, 9], [12, -3], [3, -10], [-6, -4], [0, 3]], { width: 2.5 });
    scribble([[-22, -10], [-8, -22], [8, -22]], { color: RED, width: 6 });
    pen.restore(); return;
  }
  const step = walking && onGround ? Math.sin(time * 17) * 10 : 0;
  const bob = walking && onGround ? Math.abs(Math.cos(time * 17)) * 2 : Math.sin(time * 3) * .7;
  const legs = onGround ? [[-6 + step, 0], [6 - step, 0]] : [[-12, -6], [9, -9]];
  for (const [i, [fx, fy]] of legs.entries()) scribble([[i ? 5 : -5, -20], [fx, fy], [fx + face * 7, fy]], { width: 3.5 });
  const wind = walking ? 26 : 14;                   // 목도리 꼬리는 가는 방향 반대로 날려요
  scribble([[-face * 6, -37], [-face * (8 + wind * .5), -36 + Math.sin(time * 9) * 4], [-face * (8 + wind), -30 + Math.sin(time * 9 + 1) * 6]], { color: RED, width: 6, rough: .8 });
  scribble([[-10, -40], [10, -40], [13, -17], [-13, -17], [-10, -41]], { fill: PAPER });
  for (let i = 0; i < 4; i++) scribble([[-face * 11, -34 + i * 5], [-face * 3, -38 + i * 5]], { width: 1.6 });
  oval(0, -57 + bob, 19, 18, { fill: PAPER });
  scribble([[-19, -58], [-22, -70], [-13, -68], [-12, -80], [-3, -73], [4, -83], [8, -73], [18, -77], [16, -67], [21, -60], [12, -66], [2, -68], [-9, -65], [-19, -58]].map(([a, b]) => [a, b + bob]), { fill: INK, width: 2 });
  for (const side of [-1, 1]) { oval(face * 5 + side * 7.5, -56 + bob, 5.6, 5.8, { width: 2, rough: .5 }); dot(face * 6.5 + side * 7.5, -56 + bob, 1.9); }
  scribble([[face * 3, -46 + bob], [face * 9, -46.5 + bob]], { width: 2, rough: .5 });
  scribble([[-12, -39], [0, -36], [12, -39]], { color: RED, width: 7, rough: .8 });
  pen.translate(0, -34); pen.rotate(aim);           // 손에 든 커다란 펜은 겨눈 곳을 가리켜요
  scribble([[0, 0], [16, 0]], { width: 4 });
  box(8, -5, 30, 10, { fill: PAPER, width: 2.6, rough: .8 });
  box(8, -5, 8, 10, { fill: BLUE, width: 2, rough: .6 });
  scribble([[38, -5], [50, 0], [38, 5], [38, -5]], { fill: INK, width: 2, rough: .5 });
  pen.restore();
}

/* ---------- 3. 적 ---------- */
// 눈: 평소에는 점, 맞으면 X, 전과하면 웃는 눈
function eyes(x, y, gap, mood, r = 3) {
  for (const side of [-1, 1]) {
    const ex = x + side * gap;
    if (mood === 'hit') { scribble([[ex - r, y - r], [ex + r, y + r]], { width: 2.4, rough: .4 }); scribble([[ex + r, y - r], [ex - r, y + r]], { width: 2.4, rough: .4 }); }
    else if (mood === 'calm') scribble([[ex - r * 1.4, y + 1], [ex, y - r], [ex + r * 1.4, y + 1]], { width: 2.4, rough: .4 });
    else { dot(ex, y, r); if (mood === 'angry') scribble([[ex - r * 2, y - r * 2.6 - (side < 0 ? 2 : 0)], [ex + r * 2, y - r * 2.6 - (side > 0 ? 2 : 0)]], { width: 2.4, rough: .4 }); }
  }
}
const legsOf = (e, time, spread, top) => { const s = e.calm ? 0 : Math.sin(time * 9 + e.id) * 5; for (const side of [-1, 1]) scribble([[side * spread, top], [side * spread + side * s, 0], [side * spread + side * s + e.face * 7, 0]], { width: 4 }); };

const BODIES = {
  plus(e, time, mood) {
    legsOf(e, time, 9, -18);
    const s = 26, t = 10, y = -48;                  // 몸이 덧셈 기호예요
    scribble([[-t, y - s], [t, y - s], [t, y - t], [s, y - t], [s, y + t], [t, y + t], [t, y + s], [-t, y + s], [-t, y + t], [-s, y + t], [-s, y - t], [-t, y - t], [-t, y - s - 1]], { fill: PAPER, width: 4 });
    eyes(e.face * 2, y - 2, 6, mood); scribble([[-4 + e.face * 2, y + 8], [4 + e.face * 2, y + 8]], { width: 2.4, rough: .5 });
  },
  root(e, time, mood) {
    legsOf(e, time, 6, -16);
    fatLine([[-27, -44], [-17, -50], [-4, -16], [8, -88], [34, -88]], 9);
    oval(e.face * 2, -44, 15, 14, { fill: PAPER, width: 3.4 });
    eyes(e.face * 5, -45, 5, mood, 2.6); oval(e.face * 6, -37, 2.6, 2.6, { width: 2 });
  },
  abs(e, time, mood) {
    legsOf(e, time, 9, -18);
    fatLine([[-15, -66], [15, -26]], 9); fatLine([[15, -66], [-15, -26]], 9);
    oval(0, -48, 15, 14, { fill: PAPER, width: 3.4 }); eyes(e.face * 3, -49, 5, mood, 2.6); scribble([[-4, -41], [4, -41]], { width: 2.4, rough: .5 });
    for (const side of [-1, 1]) {                   // 양옆의 절댓값 방패
      if (e.shield) { box(side * 38 - 7, -104, 14, 100, { fill: PAPER, width: 4.4 }); for (let y = -94; y < -12; y += 14) scribble([[side * 38 - 5, y + 8], [side * 38 + 5, y]], { width: 1.8 }); }
      else scribble([[side * 38 - 7, -4], [side * 38 - 7, -20], [side * 38 - 1, -14], [side * 38 + 3, -24], [side * 38 + 7, -16], [side * 38 + 7, -4], [side * 38 - 7, -4]], { fill: PAPER, width: 3.4 });
    }
  },
  dummy(e) {
    scribble([[0, 0], [0, -50]], { width: 6 }); scribble([[-24, 0], [-12, -9], [0, -4], [12, -10], [24, 0]], { width: 3 });
    scribble([[-50, -84], [50, -86]], { width: 6 });
    scribble([[-15, -98], [15, -98], [46, -94], [46, -76], [22, -78], [27, -30], [-27, -30], [-22, -78], [-46, -76], [-46, -94], [-15, -99]], { fill: PAPER });
    scribble([[-9, -97], [0, -82], [9, -97]], { width: 2.4 }); write(['√', 'π', 'Σ'][e.id % 3], 0, -56, 44, INK, { font: MATH });
    oval(0, -115, 19, 18, { fill: PAPER });
    scribble([[-15, -128], [-22, -137], [-9, -132], [-5, -142], [2, -132], [11, -140], [12, -129], [21, -132]], { width: 2.4 });
    eyes(0, -117, 7, e.sway > .25 ? 'hit' : 'normal', 2.6); scribble([[-8, -107], [-4, -105], [0, -108], [4, -105], [8, -107]], { width: 2, rough: .6 });
  },
  boss(e, time, mood) {
    const f = e.face, wave = Math.sin(time * 2.4) * 3;
    fatLine([[f * 66, -188 + wave], [f * 56, -196 + wave], [f * 50, -176 + wave], [f * 50, -60 + wave], [f * 44, -38 + wave], [f * 34, -46 + wave]], 9);   // 적분 기호 지팡이
    scribble([[-22, -126], [22, -126], [44, -4], [30, -10], [16, 0], [0, -8], [-16, 0], [-30, -10], [-44, -4], [-22, -127]], { fill: INK, width: 4 });     // 까만 가운
    scribble([[-8, -126], [0, -100], [8, -126]], { fill: PAPER, width: 2.4 }); scribble([[0, -100], [-4, -84], [0, -70], [4, -84], [0, -100]], { fill: RED, color: RED, width: 2 });
    scribble([[f * 18, -112], [f * 40, -98], [f * 50, -104 + wave]], { width: 11 }); oval(f * 50, -104 + wave, 7, 7, { fill: PAPER });
    for (const side of [-1, 1]) scribble([[side * 14, -170], [side * 40, -182], [side * 30, -168], [side * 46, -160], [side * 30, -154], [side * 38, -140], [side * 18, -144]], { fill: PAPER, width: 3 });   // 뻗친 머리
    oval(0, -154, 25, 27, { fill: PAPER, width: 3.6 });
    for (const side of [-1, 1]) oval(f * 5 + side * 10, -157, 8.5, 8, { width: 2.6 });
    eyes(f * 6, -157, 10, mood === 'normal' ? 'angry' : mood, 2.8);
    scribble([[f * 5 - 13, -141], [f * 5 - 5, -146], [f * 5, -143], [f * 5 + 5, -146], [f * 5 + 13, -141]], { width: 4.4 });
  },
};
function drawEnemy(e, time) {
  if (e.absorbed) return;
  e.calm = e.gone;
  const mood = e.gone ? 'calm' : e.sway > .4 ? 'hit' : 'normal';
  startDoodle(10 + e.id % 40);
  pen.save(); pen.translate(e.x, e.y);
  const grow = e.wait > 0 ? Math.max(.05, 1 - e.wait) : 1, base = KINDS[e.type], size = e.h / base.h * grow;
  if (e.gone) { pen.globalAlpha = .75; pen.scale(.8, .8); }
  pen.scale(size, size);
  if (e.sway > 0 && !e.gone) pen.rotate(e.sway * Math.sin(time * 26) * (e.type === 'dummy' ? .16 : .07));
  BODIES[e.type](e, time, mood);
  if (e.gone) {                                     // 전과한 적은 책을 펴요
    startDoodle(9); const y = e.type === 'boss' ? -66 : -20;
    scribble([[-26, y - 14], [0, y - 7], [26, y - 14], [26, y + 10], [0, y + 17], [-26, y + 10], [-26, y - 15]], { fill: PAPER, width: 3 }); scribble([[0, y - 7], [0, y + 17]], { width: 2.4 });
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) scribble([[side * 5, y - 2 + i * 6], [side * 20, y - 6 + i * 6]], { width: 1.4, rough: .4 });
  }
  pen.restore();
  if (e.gone || e.type === 'dummy') return;
  const top = e.y - e.h - 16;
  if (e.type !== 'boss' && e.hp < e.maxHp) { box(e.x - 26, top, 52, 7, { fill: PAPER, width: 2, rough: .5 }); pen.fillStyle = RED; pen.fillRect(e.x - 25, top + 1, 50 * Math.max(0, e.hp / e.maxHp), 5); }
  const state = e.ally > 0 ? `${josa(e.allyAs, '이/가')} 됐다` : e.slow > 0 ? '덜덜' : e.blind > 0 ? '번쩍' : e.burn ? '앗 뜨거' : '';
  if (state) write(state, e.x, top - 18, 26, e.burn && !(e.slow > 0) ? RED : BLUE, { halo: 6 });
}
function drawShot(s) { write(s.word || '√', s.x, s.y, s.slowed ? 30 : 36, s.slowed ? '#7d818c' : RED, { font: MATH, halo: 7 }); }

// 적분 교수의 곡선. 그리는 동안은 예고, 채우는 동안은 위험해요
function drawCurve(e, room, time) {
  if (!e.curve) return;
  startDoodle(80);
  const top = x => room.ground - curveHeight(x, e.curve), end = e.phase === 'draw' ? room.w * Math.min(1, 1.15 - e.clock / 1.5) : room.w;
  const line = []; for (let x = 0; x <= end; x += 14) line.push([x, top(x)]);
  if (e.phase === 'fill' || e.phase === 'draw') {
    pen.save(); pen.beginPath(); pen.moveTo(0, room.ground); for (const [x, y] of line) pen.lineTo(x, y); pen.lineTo(end, room.ground); pen.closePath(); pen.clip();
    pen.fillStyle = e.phase === 'fill' ? '#d81e2c4d' : '#d81e2c14'; pen.fillRect(0, 0, room.w, room.ground);
    if (e.phase === 'fill') for (let x = -300; x < room.w; x += 24) scribble([[x, room.ground], [x + 300, room.ground - 300]], { color: RED, width: 3 });
    pen.restore();
  }
  scribble(line, { color: RED, width: 5, rough: 1 });
}

/* ---------- 4. 글자 탄알 ---------- */
// 문장의 길을 따라 점을 찍어요. 벽에 막히면 거기서 멈춰요
function tracePath(b, from, to, gap, room, put) {
  for (let d = Math.max(0, from); d < Math.min(to, b.range); d += gap) {
    const p = bulletSpot({ ...b, d });
    if (!b.noun.ghost && wallAt(p.x, p.y, room)) break;
    put(p.x, p.y, d);
  }
}
function drawBullet(b, room) {
  tracePath(b, b.d - 130, b.d - b.radius, 9, room, (x, y) => dot(x, y, 2.6, BLUE + '66'));
  const next = bulletSpot({ ...b, d: b.d + 5 }), tilt = b.clause.부사어 === '빙글빙글' ? b.d / 40 : Math.atan2(next.y - b.y, next.x - b.x);
  const size = b.radius * 2.6 / Math.sqrt(b.word.length);
  pen.save(); pen.translate(b.x, b.y); pen.rotate(b.clause.부사어 === '우수수' ? 0 : Math.cos(tilt) < 0 && b.clause.부사어 !== '빙글빙글' ? tilt + Math.PI : tilt);
  write(b.word, 0, 0, size, b.clause.관형어 === '뜨거운' ? RED : BLUE, { halo: 9 });
  pen.restore();
  if (b.inner) {                                    // 안긴 절의 글자는 둘레를 돌아요
    const spin = { 빙글빙글: 11, 곧장: 4, 우수수: 7 }[b.inner.부사어] || 6, far = b.radius + 26 + (b.inner.부사어 === '출렁출렁' ? Math.sin(b.age * 9) * 12 : 0);
    write(b.inner.주어, b.x + Math.cos(b.age * spin) * far, b.y + Math.sin(b.age * spin) * far, 26, BLUE, { halo: 6 });
  }
}

// 맞았을 때 뜨는 글자와 빨간 펜으로 적는 피해 숫자
function drawMark(m) {
  startDoodle(70);
  if (m.number !== undefined) {
    const y = m.y - m.age * 60;
    pen.globalAlpha = Math.min(1, (.9 - m.age) * 4);
    write(m.number, m.x, y, m.big ? 60 : 44, RED, { halo: 6 }); if (m.big) scribble([[m.x - 34, y + 30], [m.x + 34, y + 26]], { color: RED, width: 4 });
    pen.globalAlpha = 1; return;
  }
  const r = m.burst ? m.burst * Math.min(1, .45 + m.age * 5) : 22, points = m.burst ? 13 : 8;
  scribble(Array.from({ length: points * 2 + 1 }, (_, i) => { const a = i / points * Math.PI, far = i % 2 ? .62 : 1; return [m.x + Math.cos(a) * r * far, m.y + Math.sin(a) * r * far]; }), { width: m.burst ? 4 : 3, rough: 3 });
  write(m.word, m.x, m.y - (m.burst ? 0 : 42), m.burst ? 58 : 36, INK, { halo: 6 });
}

/* ---------- 5. 배경 ---------- */
function drawPaper(w, h, gap) {
  pen.fillStyle = PAPER; pen.fillRect(0, 0, w, h);
  pen.strokeStyle = LINE; pen.lineWidth = 2;
  for (let y = gap * 1.6; y < h; y += gap) { pen.beginPath(); pen.moveTo(0, y); pen.lineTo(w, y); pen.stroke(); }
}
// 까맣게 칠한 바닥. 펜이 덜 칠해진 자국을 남겨요
function drawGround(y, w, h) {
  startDoodle(40);
  scribble([[-20, y], [w + 20, y], [w + 20, h + 20], [-20, h + 20], [-20, y]], { fill: INK, width: 5, rough: 2 });
  for (let x = -40; x < w; x += 46) scribble([[x + shake() * 14, h], [x + 40 + shake() * 14, y + 12]], { color: '#fdfdfb2e', width: 2 });
}
// 멀리 보이는 이과대는 연필로 흐리게 그려요
function drawCampus(x, y, s, sign = '이과대') {
  startDoodle(50);
  pen.save(); pen.translate(x, y); pen.scale(s, s);
  const soft = { color: PENCIL, width: 2.6 };
  box(0, -400, 560, 400, soft); box(180, -470, 200, 70, soft); write(sign, 280, -434, 48, '#b5b9c4');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if (r < 3 || c < 2 || c > 3) box(34 + c * 86, -368 + r * 90, 56, 52, soft);
  box(222, -92, 116, 92, soft); scribble([[280, -92], [280, 0]], soft);
  pen.save(); pen.translate(-120, -400); for (let i = 0; i < 3; i++) { oval(0, 0, 60, 24, soft); pen.rotate(1.05); } pen.restore(); dot(-120, -400, 7, PENCIL);
  pen.restore();
}
// 방마다 벽에 적힌 수식이 달라요. 순서는 왼쪽 위, 오른쪽 위, 오른쪽 가운데, 왼쪽 가운데
const FORMULAS = [
  ['1 + 1 = 2', '3 + 4 = 7', '9 − 5 = 4', '2 × 3 = 6'], ['√4 = 2', '√9 = 3', '√2 = 1.414…', 'x² = 16'], ['|−3| = 3', 'y = |x|', '|x| ≥ 0', '|−7| = 7'],
  ['a² + b² = c²', 'y = ax + b', 'x + y = 5', 'π = 3.14…'], ['y = sin x', 'cos 0 = 1', 'log 10 = 1', 'n! = ?'], ['∫ f(x) dx', 'S = ∫ y dx', 'F′(x) = f(x)', '∫ 2x dx'],
];
const SPOTS = [[160, 170], [1130, 170], [1130, 320], [150, 340]];
function drawRoomBack(room, index, touch) {
  drawPaper(room.w, room.h, 44);
  drawCampus(440, 610, 1, index < 0 ? '이과대' : '수학관');
  (FORMULAS[index] || []).forEach((text, i) => write(text, ...SPOTS[i], 38, '#c3c7d0', { font: MATH, weight: 400 }));
  startDoodle(60);
  for (const r of room.rulers) {                    // 발판은 플라스틱 자예요
    box(r.x, r.y, r.w, RULER_H, { fill: PAPER, width: 3.6 });
    for (let x = 12, i = 0; x < r.w - 6; x += 12, i++) scribble([[r.x + x, r.y + 2], [r.x + x, r.y + (i % 5 ? 7 : 13)]], { width: 1.8, rough: .4 });
    for (let x = 6; x < r.w - 14; x += 13) scribble([[r.x + x + 10, r.y + 21], [r.x + x, r.y + 33]], { color: '#9a9da7', width: 1.8 });
  }
  drawGround(room.ground, room.w, room.h);
  if (!touch) [['A, D 걷기', 130], ['Space 점프', 370], ['Shift, S 구르기', 640], ['마우스로 발사', 910], ['Q 바꾸기', 1140]].forEach(([text, tx]) => write(text, tx, 666, 34, PAPER));
}
function drawBooks({ books }) {
  if (!books) return;
  const { x, y, w, h } = books;
  startDoodle(61);
  box(x - 3, y + h / 2, w + 6, h / 2, { fill: PAPER, width: 3.6 }); box(x + 2, y, w - 5, h / 2, { fill: PAPER, width: 3.6 });
  write('기하', x + w / 2, y + h / 4 + 2, 25); write('미적분', x + w / 2, y + h * 3 / 4 + 2, 25);
}
// 빨간 도장
function drawStamp(text, x, y, age) {
  startDoodle(90);
  pen.save(); pen.translate(x, y); pen.rotate(-.12); pen.scale(1 + Math.max(0, .25 - age) * 4, 1 + Math.max(0, .25 - age) * 4);
  oval(0, 0, 190, 84, { color: RED, width: 9, rough: 1.6 }); oval(0, 0, 172, 70, { color: RED, width: 3, rough: 1.4 }); write(text, 0, 4, 78, RED, { halo: 10 });
  pen.restore();
}
// 캔버스 크기를 화면에 맞추고, 가로세로 배율을 돌려줘요
function fit(canvas, w, h) {
  const scale = Math.min(devicePixelRatio || 1, 2), cw = Math.max(1, Math.round(canvas.clientWidth * scale)), ch = Math.max(1, Math.round(canvas.clientHeight * scale));
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  return [canvas.width / w, canvas.height / h];
}

/* ---------- 6. 첫 화면 그림 ---------- */
function drawPoster(canvas, time) {
  const w = canvas.clientWidth, h = canvas.clientHeight, [sx, sy] = fit(canvas, w, h);
  pen = canvas.getContext('2d'); pen.setTransform(sx, 0, 0, sy, 0, 0);
  drawPaper(w, h, 38);
  const low = h < 500, ground = h - (low ? 40 : 74), s = Math.min(w / 560, h / (low ? 700 : 520), 2.1);
  drawCampus(w - 400 * s, ground, .62 * s);
  drawGround(ground, w, h);
  pen.save(); pen.translate(w - 90 * s, ground + 4); pen.scale(1.05 * s, 1.05 * s); drawEnemy({ ...newBossForPoster, face: -1 }, time); pen.restore();
  const x = 78 * s, y = ground - 52 * s, far = w - 270 * s - x, lift = d => -Math.sin(d / (150 * s) * Math.PI * 2) * 24 * s;
  for (let d = 64 * s; d < far + 60 * s; d += 11) dot(x + d, y + lift(d), 2.4, BLUE + '55');
  for (const [text, k, size] of [['별', .1, 46], ['파도', .43, 50], ['별', .76, 46]]) {
    const d = 80 * s + far * ((time * .12 + k) % 1);
    pen.save(); pen.translate(x + d, y + lift(d)); pen.rotate(-Math.cos(d / (150 * s) * Math.PI * 2) * .35); write(text, 0, 0, size * s, BLUE); pen.restore();
  }
  drawHero({ x, y: ground + 2, face: 1, roll: 0, walking: false, onGround: true }, -.12, time, 1.6 * s);
}
const newBossForPoster = { ...newEnemy('boss', 0, 0), phase: 'rest' };

/* ---------- 7. 문장집 그림: 문장과 성분 이름을 한 장에 그려요 ---------- */
function sentenceImage(s, damage) {
  const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 630;
  pen = canvas.getContext('2d'); frame = 0; drawPaper(1200, 630, 44); drawGround(560, 1200, 630);
  const words = sentenceWords(s), rows = [[]]; let width = 0;
  pen.font = `700 72px ${HAND}`;
  for (const w of words) { const size = Math.max(pen.measureText(w.text).width + 44, 110); if (width + size > 1080) { rows.push([]); width = 0; } rows.at(-1).push({ ...w, size }); width += size; }
  rows.forEach((row, r) => {
    let x = 60; const y = 240 + r * 150 - (rows.length - 1) * 60;
    for (const w of row) { write(w.text, x + w.size / 2, y, 72, INK); write(w.label, x + w.size / 2, y + 58, 30, '#6b6f79', { weight: 400 }); x += w.size; }
  });
  write('내가 쓴 가장 센 문장', 600, 70, 40, '#6b6f79'); write(`피해 ${damage}`, 1030, 490, 64, RED); startDoodle(3); scribble([[920, 526], [1140, 520]], { color: RED, width: 5 });
  drawHero({ x: 110, y: 562, face: 1, roll: 0, walking: false, onGround: true }, -.4, 0, 1.6); write('문과의 이과침공', 600, 600, 36, PAPER);
  return canvas.toDataURL('image/png');
}
