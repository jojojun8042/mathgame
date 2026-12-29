/* ================================================================
   그림: 선을 일부러 흔들어서 손으로 그린 낙서처럼 보이게 해요.
   ================================================================ */
const GRAY = '#7d818c', PAPER = '#fdfdfb', INK = '#17171b', RED = '#d81e2c', BLUE = '#1d4ed8', PENCIL = '#cdd0d8', LINE = '#dbe6f4';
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
  pen.save(); pen.translate(x, y); pen.scale(size, hero.flip ? -size : size);
  if (hero.flip) aim = -aim;                         // 거꾸로 서 있으니까 펜의 방향도 뒤집어요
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

// 교수의 몸: 까만 가운, 빨간 넥타이, 안경, 콧수염. 머리 모양과 모자만 사람마다 달라요
function professor(f, wave, mood, hair, hat = () => {}) {
  scribble([[-22, -126], [22, -126], [44, -4], [30, -10], [16, 0], [0, -8], [-16, 0], [-30, -10], [-44, -4], [-22, -127]], { fill: INK, width: 4 });
  scribble([[-8, -126], [0, -100], [8, -126]], { fill: PAPER, width: 2.4 }); scribble([[0, -100], [-4, -84], [0, -70], [4, -84], [0, -100]], { fill: RED, color: RED, width: 2 });
  scribble([[f * 18, -112], [f * 40, -98], [f * 50, -104 + wave]], { width: 11 }); oval(f * 50, -104 + wave, 7, 7, { fill: PAPER });
  hair();
  oval(0, -154, 25, 27, { fill: PAPER, width: 3.6 });
  for (const side of [-1, 1]) oval(f * 5 + side * 10, -157, 8.5, 8, { width: 2.6 });
  eyes(f * 6, -157, 10, mood === 'normal' ? 'angry' : mood, 2.8);
  scribble([[f * 5 - 13, -141], [f * 5 - 5, -146], [f * 5, -143], [f * 5 + 5, -146], [f * 5 + 13, -141]], { width: 4.4 });
  hat();
}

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
  // 반작용 졸병: 용수철 달린 판을 앞에 들고 있어요
  mirror(e, time, mood) {
    legsOf(e, time, 9, -18);
    const f = e.face, push = 34 + Math.sin(time * 5 + e.id) * 2;
    box(-20, -70, 40, 46, { fill: PAPER, width: 4 }); eyes(f * 3, -52, 8, mood); scribble([[f * 3 - 5, -38], [f * 3 + 5, -38]], { width: 2.4, rough: .5 });
    for (const y of [-62, -34]) scribble(Array.from({ length: 7 }, (_, i) => [f * (20 + i * (push - 20) / 6), y + (i % 2 ? 6 : -6)]), { width: 2.6, rough: .5 });
    box(f > 0 ? push : -push - 10, -92, 10, 84, { fill: PAPER, width: 4 });
  },
  // 산염기 졸병: 뜨거우면 빨간색, 차가우면 파란색이 진해져요
  flask(e, time, mood) {
    legsOf(e, time, 10, -14);
    const glass = [[-9, -92], [-9, -66], [-31, -22], [-25, -13], [25, -13], [31, -22], [9, -66], [9, -92]];
    scribble(glass, { fill: PAPER, width: 0 });
    scribble([[-1, -48], [-19, -48], [-29, -22], [-24, -15], [-1, -15]], { width: 0, fill: RED + (e.hot > 0 ? 'cc' : '40') });
    scribble([[1, -48], [19, -48], [29, -22], [24, -15], [1, -15]], { width: 0, fill: BLUE + (e.cold > 0 ? 'cc' : '40') });
    scribble(glass, { width: 4 }); scribble([[-14, -92], [14, -92]], { width: 5 });
    eyes(e.face * 2, -36, 8, mood); scribble([[-4, -26], [4, -26]], { width: 2.4, rough: .5 });
    if (!e.gone) for (let i = 0; i < 3; i++) oval(-6 + i * 6, -100 - ((time * 26 + i * 14) % 34), 3 + i, 3 + i, { width: 1.8 });
  },
  // 세포: 겉껍질 속에 핵이 있어요
  cell(e, time, mood) {
    const w = Math.sin(time * 5 + e.id) * 2.4;
    oval(0, -36, 37 + w, 34 - w, { fill: PAPER, width: 4 }); oval(0, -36, 31 + w, 28 - w, { width: 1.8 });
    oval(e.face * -9, -28, 13, 12, { fill: INK, width: 2 }); oval(e.face * -9, -28, 4, 4, { fill: PAPER, width: 1.6 });
    for (const [x, y] of [[14, -20], [18, -44], [-20, -48]]) scribble([[x - 4, y], [x, y - 3], [x + 4, y]], { width: 2, rough: .5 });
    eyes(e.face * 10, -46, 7, mood, 2.8);
  },
  // 지층 졸병: 암모나이트 화석. 머리 위에 지금 시대가 적혀 있어요
  layer(e, time, mood) {
    const f = e.face;
    for (const x of [16, 22, 28]) scribble([[f * x, -16], [f * (x + 5 + Math.sin(time * 8 + x) * 3), -2]], { width: 3 });
    oval(-f * 4, -38, 34, 33, { fill: PAPER, width: 4 });
    scribble(Array.from({ length: 40 }, (_, i) => { const a = i / 39 * Math.PI * 4.4, far = 30 * (1 - i / 44); return [-f * 4 + f * Math.cos(a) * far, -38 + Math.sin(a) * far]; }), { width: 2.8, rough: .5 });
    oval(f * 24, -22, 12, 11, { fill: PAPER, width: 3.4 }); eyes(f * 26, -24, 4, mood, 2.2);
  },
  boss(e, time, mood) {                                 // 적분 교수: 적분 기호 지팡이
    const f = e.face, wave = Math.sin(time * 2.4) * 3;
    fatLine([[f * 66, -188 + wave], [f * 56, -196 + wave], [f * 50, -176 + wave], [f * 50, -60 + wave], [f * 44, -38 + wave], [f * 34, -46 + wave]], 9);
    professor(f, wave, mood, () => { for (const side of [-1, 1]) scribble([[side * 14, -170], [side * 40, -182], [side * 30, -168], [side * 46, -160], [side * 30, -154], [side * 38, -140], [side * 18, -144]], { fill: PAPER, width: 3 }); });
  },
  gravity(e, time, mood) {                              // 중력 교수: 손에서 사과가 떠다녀요
    const f = e.face, wave = Math.sin(time * 2.4) * 3;
    professor(f, wave, mood, () => { for (const side of [-1, 1]) for (let i = 0; i < 4; i++) oval(side * (24 + i % 2 * 5), -172 + i * 13, 9, 8, { fill: PAPER, width: 3 }); });
    oval(f * 52, -132 + wave * 3, 14, 13, { fill: RED, width: 3 }); scribble([[f * 52, -145 + wave * 3], [f * 55, -154 + wave * 3]], { width: 3 });
  },
  element(e, time, mood) {                              // 주기율 교수: 원소 칸에 지금 통하는 어미가 적혀 있어요
    const f = e.face, wave = Math.sin(time * 2.4) * 3;
    professor(f, wave, mood, () => { scribble([[-26, -162], [-34, -186], [-14, -178], [-4, -196], [8, -179], [28, -190], [26, -162]], { fill: PAPER, width: 3 }); });
    if (e.want && !e.gone) { box(f * 84 - 40, -190 + wave, 80, 70, { fill: PAPER, width: 5 }); write(e.want, f * 84, -153 + wave, 36, BLUE); }
  },
  gene(e, time, mood) {                                 // 유전자 교수: 이중 나선 지팡이
    const f = e.face, wave = Math.sin(time * 2.4) * 3, turn = (y, k) => f * 56 + Math.sin(y / 20 + time * 2 + k) * 13;
    for (let y = -190; y <= -30; y += 16) scribble([[turn(y, 0), y], [turn(y, Math.PI), y]], { width: 2 });
    for (const k of [0, Math.PI]) scribble(Array.from({ length: 21 }, (_, i) => [turn(-196 + i * 8.6, k), -196 + i * 8.6]), { width: 4, rough: .5 });
    professor(f, wave, mood, () => { oval(0, -186, 15, 13, { fill: INK, width: 3 }); scribble([[-26, -160], [-20, -180], [0, -184], [20, -180], [26, -160]], { fill: INK, width: 3 }); });
  },
  plate(e, time, mood) {                                // 판 교수: 안전모와 지질 망치
    const f = e.face, wave = Math.sin(time * 2.4) * 3;
    fatLine([[f * 50, -30 + wave], [f * 56, -170 + wave]], 7); scribble([[f * 30, -178 + wave], [f * 66, -186 + wave], [f * 84, -168 + wave], [f * 66, -168 + wave], [f * 32, -160 + wave], [f * 30, -179 + wave]], { fill: INK, width: 3 });
    professor(f, wave, mood, () => {}, () => { scribble([[-34, -166], [-24, -170], [-20, -188], [0, -196], [20, -188], [24, -170], [34, -166], [-34, -165]], { fill: PAPER, width: 4 }); scribble([[0, -196], [0, -170]], { width: 3 }); });
  },
  dean(e, time, mood) {                                 // 이과대 학장: 학사모와 훈장
    const f = e.face, wave = Math.sin(time * 2) * 3;
    fatLine([[f * 62, -20 + wave], [f * 62, -178 + wave]], 9); oval(f * 62, -192 + wave, 20, 19, { fill: PAPER, width: 4 }); write('∑', f * 62, -191 + wave, 26, RED, { font: MATH });
    professor(f, wave, mood, () => { for (const side of [-1, 1]) scribble([[side * 18, -168], [side * 38, -170], [side * 34, -150], [side * 42, -138], [side * 20, -138]], { fill: PAPER, width: 3 }); }, () => {
      scribble([[-46, -182], [0, -198], [46, -182], [0, -166], [-46, -183]], { fill: INK, width: 3 }); scribble([[40, -182], [44, -156]], { color: RED, width: 4 });
      oval(-16, -88, 8, 8, { fill: RED, width: 2.4 }); scribble([[-20, -104], [-16, -96], [-12, -104]], { color: RED, width: 4 });
    });
  },
};
function drawEnemy(e, time) {
  if (e.absorbed) return;
  e.calm = e.gone;
  const mood = e.gone ? 'calm' : e.sway > .4 ? 'hit' : 'normal';
  startDoodle(10 + e.id % 40);
  pen.save(); pen.translate(e.x, e.y);
  const grow = e.wait > 0 ? Math.max(.05, 1 - e.wait) : 1, size = e.h / KINDS[e.type].h * grow;
  if (e.gone) { pen.globalAlpha = .75; pen.scale(.8, .8); }
  pen.scale(size, e.flip ? -size : size);
  if (e.sway > 0 && !e.gone) pen.rotate(e.sway * Math.sin(time * 26) * (e.type === 'dummy' ? .16 : .07));
  BODIES[e.type](e, time, mood);
  if (e.gone) {                                     // 전과한 적은 책을 펴요
    startDoodle(9); const y = e.boss ? -66 : -20;
    scribble([[-26, y - 14], [0, y - 7], [26, y - 14], [26, y + 10], [0, y + 17], [-26, y + 10], [-26, y - 15]], { fill: PAPER, width: 3 }); scribble([[0, y - 7], [0, y + 17]], { width: 2.4 });
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) scribble([[side * 5, y - 2 + i * 6], [side * 20, y - 6 + i * 6]], { width: 1.4, rough: .4 });
  }
  pen.restore();
  if (e.gone || e.type === 'dummy' || e.wait > 0) return;
  const top = e.flip ? bottomOf(e) + 16 : topOf(e) - 16, next = e.flip ? 22 : -18;
  if (!e.boss && e.hp < e.maxHp) { box(e.x - 26, top, 52, 7, { fill: PAPER, width: 2, rough: .5 }); pen.fillStyle = RED; pen.fillRect(e.x - 25, top + 1, 50 * Math.max(0, e.hp / e.maxHp), 5); }
  const state = e.frozen > 0 ? '왜?' : e.ally > 0 ? `${josa(e.allyAs, '이/가')} 됐다` : e.slow > 0 ? '덜덜' : e.blind > 0 ? '번쩍' : e.burn ? '앗 뜨거' : e.turning > 0 ? '어?' : e.era || '';
  if (state) write(state, e.x, top + next, 26, state === '앗 뜨거' ? RED : BLUE, { halo: 6 });
}
const drawShot = s => write(s.word || '√', s.x, s.y, s.slowed ? 28 : Math.max(34, (s.wide || 10) * 2.2), s.slowed ? GRAY : RED, { font: /[가-힣]/.test(s.word) ? HAND : MATH, halo: 7 });

// 인용절로 부른 친구: 글자에 눈과 다리가 달렸어요. 곧 사라질 때는 깜빡여요
function drawHelper(h, time) {
  if (h.left < 1.2 && Math.floor(time * 10) % 2) return;
  startDoodle(75);
  for (const side of [-1, 1]) scribble([[h.x + side * 10, h.y + 18], [h.x + side * 12, h.y + 36], [h.x + side * 12 + 7, h.y + 36]], { width: 3.4 });
  write(h.word, h.x, h.y, 46, BLUE, { halo: 10 }); eyes(h.x, h.y - 30, 7, 'normal', 3);
}

// 보스가 공격하기 전에 보여주는 예고와 위험한 자리
function drawDanger(e, room, time) {
  if (e.gone) return;
  if (e.curve) drawCurve(e, room, time);
  startDoodle(82);
  for (const x of e.columns || []) { pen.fillStyle = RED + '1f'; pen.fillRect(x - 40, 0, 80, room.ground); for (const side of [-40, 40]) for (let y = 40; y < room.ground; y += 44) scribble([[x + side, y], [x + side, y + 22]], { color: RED, width: 3 }); }
  for (const i of e.quakes || []) {
    const p = room.plates[i], hot = e.phase === 'erupt';
    pen.fillStyle = RED + (hot ? '4d' : '1f'); pen.fillRect(p.x, room.ground - 60, p.w, 60);
    scribble(Array.from({ length: 17 }, (_, k) => [p.x + k * 20, room.ground - (k % 2 ? hot ? 56 : 12 : 4) + (hot ? 0 : Math.sin(time * 40 + k) * 4)]), { color: RED, width: 4 });
  }
}
// 갈라진 땅: 판마다 시대가 적혀 있어요
function drawPlates(room) {
  startDoodle(83);
  for (const p of room.plates) {
    write(`${p.era}`, p.x + p.w / 2, 664, 40, PAPER);
    if (p.x) scribble([[p.x, room.ground - 4], [p.x - 9, room.ground + 24], [p.x + 8, room.ground + 52], [p.x - 6, room.ground + 82], [p.x + 4, room.h]], { color: PAPER, width: 6 });
  }
}
// 중력이 뒤집히기 전과 뒤집힌 동안의 천장
function drawCeiling(room, time) {
  startDoodle(84);
  scribble([[-20, CEILING], [room.w + 20, CEILING], [room.w + 20, -20], [-20, -20], [-20, CEILING]], { fill: INK, width: 5, rough: 2 });
  if (room.warn !== 'flip') return;
  const y = 330 + Math.sin(time * 8) * 14 * (room.flip ? 1 : -1), tip = room.flip ? 1 : -1;
  for (const x of [440, 840]) scribble([[x, y - tip * 50], [x, y + tip * 50], [x - 26, y + tip * 22], [x, y + tip * 50], [x + 26, y + tip * 22]], { color: RED, width: 8 });
  write('곧 뒤집혀요!', 640, 330, 58, RED, { halo: 12 });
}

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
  if (b.left !== undefined || b.delay > 0) {        // 제자리에 있는 글자와 힘을 모으는 글자
    const size = b.radius * 2.6 / Math.sqrt(b.word.length) * (b.delay > 0 ? Math.max(.3, 1 - b.delay) : 1);
    write(b.word, b.x, b.y, size, BLUE + (b.delay > 0 ? '' : 'cc'), { halo: 7 }); return;
  }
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
function drawCampus(x, y, s, sign = '이과대', emblem = null) {
  startDoodle(50);
  pen.save(); pen.translate(x, y); pen.scale(s, s);
  const soft = { color: PENCIL, width: 2.6 };
  box(0, -400, 560, 400, soft); box(180, -470, 200, 70, soft); write(sign, 280, -434, sign.length > 4 ? 38 : 48, '#b5b9c4');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if (r < 3 || c < 2 || c > 3) box(34 + c * 86, -368 + r * 90, 56, 52, soft);
  box(222, -92, 116, 92, soft); scribble([[280, -92], [280, 0]], soft);
  pen.save(); pen.translate(-120, -400);
  if (emblem) emblem(soft); else { for (let i = 0; i < 3; i++) { oval(0, 0, 60, 24, soft); pen.rotate(1.05); } dot(0, 0, 7, PENCIL); }
  pen.restore();
  pen.restore();
}
const SPOTS = [[160, 170], [1130, 170], [1130, 320], [150, 340]];   // 벽에 수식을 적는 자리
// 건물마다 하나씩 있는 연필 그림: 삼각자, 진자, 플라스크, 이중 나선, 화산, 도장
const EMBLEMS = [
  st => { scribble([[-60, 50], [60, 50], [-60, -60], [-60, 51]], st); scribble([[-38, 30], [10, 30], [-38, -16], [-38, 31]], st); },
  st => { scribble([[-50, -70], [50, -70]], st); scribble([[0, -70], [34, 30]], st); oval(38, 44, 17, 17, st); for (const a of [-34, -14]) dot(a, 52, 4, PENCIL); },
  st => { scribble([[-14, -64], [-14, -20], [-52, 50], [52, 50], [14, -20], [14, -64], [-20, -64], [20, -64]], st); scribble([[-34, 18], [34, 18]], st); },
  st => { for (const k of [0, Math.PI]) scribble(Array.from({ length: 21 }, (_, i) => [Math.sin(i / 3.2 + k) * 26, -70 + i * 7]), st); for (let i = 1; i < 20; i += 2) scribble([[Math.sin(i / 3.2) * 26, -70 + i * 7], [-Math.sin(i / 3.2) * 26, -70 + i * 7]], st); },
  st => { scribble([[-76, 56], [-22, -34], [22, -34], [76, 56], [-76, 56]], st); scribble([[-22, -34], [-8, -20], [6, -36], [22, -34]], st); for (const [x, y] of [[-14, -58], [10, -66], [0, -82]]) oval(x, y, 9, 8, st); },
  st => { box(-46, -46, 92, 92, st); box(-34, -34, 68, 68, st); write('학장', 0, 0, 34, PENCIL); },
];
function drawRoomBack(room, level, touch) {
  drawPaper(room.w, room.h, 44);
  if (room.eras) {                                  // 지구과학관: 층마다 시대가 달라요
    startDoodle(62);
    for (const y of [420, 540]) for (let x = 0; x < room.w; x += 40) scribble([[x, y], [x + 22, y]], { color: PENCIL, width: 3 });
    for (const [text, y] of [['미래', 250], ['현재', 512], ['과거', 586]]) write(text, 44, y, 32, '#9a9da7');
  }
  const place = PLACES[level];
  drawCampus(440, 610, 1, place ? place.name : '이과대', EMBLEMS[level]);
  (place?.notes || []).forEach((text, i) => write(text, ...SPOTS[i], 38, '#c3c7d0', { font: /[가-힣]/.test(text) ? HAND : MATH, weight: 400 }));
  startDoodle(60);
  for (const r of room.rulers) {                    // 발판은 플라스틱 자예요
    box(r.x, r.y, r.w, RULER_H, { fill: PAPER, width: 3.6 });
    for (let x = 12, i = 0; x < r.w - 6; x += 12, i++) scribble([[r.x + x, r.y + 2], [r.x + x, r.y + (i % 5 ? 7 : 13)]], { width: 1.8, rough: .4 });
    for (let x = 6; x < r.w - 14; x += 13) scribble([[r.x + x + 10, r.y + 21], [r.x + x, r.y + 33]], { color: '#9a9da7', width: 1.8 });
  }
  drawGround(room.ground, room.w, room.h);
  if (!touch && !level) [['A, D 걷기', 130], ['Space 점프', 370], ['Shift, S 구르기', 640], ['마우스로 발사', 910], ['Q 바꾸기', 1140]].forEach(([text, tx]) => write(text, tx, 666, 34, PAPER));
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
const newBossForPoster = { ...newEnemy('boss', 0, 0), phase: 'rest', still: true };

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
