/* ================================================================
   장소: 건물 다섯 곳과 학장실, 방, 책장, 학과.
   방을 바꾸고 싶으면 이 파일의 숫자를 고치면 돼요.
   ================================================================ */

/* ---------- 1. 방 ---------- */
// rulers: 발판 [왼쪽 x, 높이 y, 너비]. books: 책 더미의 x. waves: 차례로 나오는 적들 [종류, x, 발판의 y]
const makeRoom = (name, rulers, books, waves, more = {}) => ({ name, w: 1280, h: 720, ground: 610, rulers: rulers.map(([x, y, w]) => ({ x, y, w })), books: books ? { x: books, y: 546, w: 70, h: 64 } : null, waves, ...more });
const PRACTICE = makeRoom('시험장', [[250, 480, 230], [540, 405, 190], [820, 330, 330]], 880, [[['dummy', 1130], ['dummy', 960, 330], ['dummy', 1060, 330]]]);

const LOW = [[250, 480, 230], [540, 405, 190], [820, 480, 250]], WIDE = [[160, 480, 220], [520, 380, 240], [900, 480, 240]];
const STEPS = [[120, 480, 200], [430, 380, 180], [700, 480, 200], [980, 380, 200]], PEAK = [[220, 470, 220], [540, 340, 200], [850, 470, 220]], ARENA = [[180, 480, 220], [530, 360, 220], [880, 480, 220]];
const LAYERS = [[120, 480, 240], [420, 370, 200], [660, 480, 240], [950, 370, 220]], LAYERS2 = [[200, 370, 200], [320, 480, 260], [700, 370, 240], [900, 480, 240]];

/* unit: 배우는 문법 단원, lesson: 장소에 도착하면 나오는 설명, tip: 보스를 만나기 전에 책상에 나오는 안내
   gives: 도착할 때 꼭 받는 카드, notes: 벽에 적힌 수식 네 개 */
const PLACES = [
  { name: '수학관', boss: '적분 교수의 방', unit: '문장 성분과 서술어의 자릿수', gives: [], notes: ['1 + 1 = 2', 'y = |x|', 'a² + b² = c²', '√9 = 3'],
    lesson: '서술어마다 꼭 필요한 성분이 있어요. 성분을 모두 채워야 글자가 날아가요.',
    tip: '빨간 곡선이 나타나면 곡선보다 높은 곳이나 곡선이 없는 곳으로 가세요.',
    rooms: [
      [LOW, null, [[['plus', 900], ['plus', 1100]], [['plus', 700], ['plus', 950], ['plus', 1160]]]],
      [WIDE, 640, [[['root', 1000], ['plus', 820]], [['root', 1020, 480], ['root', 640, 380], ['plus', 1150]]]],
      [[[300, 470, 200], [600, 350, 220], [880, 470, 230]], null, [[['abs', 900]], [['abs', 820], ['root', 980, 470], ['plus', 1160]]]],
      [STEPS, 560, [[['plus', 900], ['plus', 1120]], [['root', 1080, 380], ['root', 800, 480]], [['abs', 900], ['plus', 1160]]]],
      [PEAK, null, [[['abs', 860]], [['root', 640, 340], ['root', 1000, 470], ['plus', 1160]], [['abs', 820], ['plus', 1000], ['plus', 1160]]]],
      [ARENA, null, [[['boss', 1120]]]],
    ] },
  { name: '물리관', boss: '중력 교수의 방', unit: '피동과 사동', gives: ['피동', '사동'], notes: ['F = ma', '작용 = 반작용', 'v = gt', 'E = mgh'],
    lesson: "'별이 적을 찌른다'를 '적이 별에 찔린다'로 바꾸면 피동문이에요. 피동문은 탄알이 날아가지 않아서, 되돌려 보내는 적에게도 통해요.",
    tip: '10초마다 위아래가 뒤집혀요. 뒤집힌 동안에는 날아간 탄알이 되돌아오니까 피동문을 준비하세요.',
    rooms: [
      [LOW, null, [[['mirror', 940]], [['mirror', 1000], ['plus', 780], ['plus', 1160]], [['mirror', 860], ['mirror', 1120], ['plus', 980]]]],
      [STEPS, null, [[['mirror', 820, 480], ['plus', 1000]], [['mirror', 1080, 380], ['root', 800, 480], ['plus', 1150]], [['mirror', 760], ['mirror', 1080, 380], ['plus', 920], ['plus', 1160]]]],
      [WIDE, 640, [[['mirror', 860], ['mirror', 1120]], [['root', 640, 380], ['mirror', 1000, 480], ['plus', 1160]], [['abs', 900], ['mirror', 1000, 480], ['root', 640, 380], ['plus', 1150]]]],
      [PEAK, null, [[['abs', 860], ['mirror', 1120]], [['mirror', 640, 340], ['plus', 800], ['plus', 1000]], [['mirror', 940, 470], ['root', 1140], ['plus', 760]]]],
      [LOW, 700, [[['mirror', 900], ['root', 940, 480]], [['mirror', 640, 405], ['mirror', 1140], ['plus', 980]], [['abs', 900], ['mirror', 1120], ['plus', 1020]]]],
      [ARENA, null, [[['gravity', 1080]]]],
    ] },
  { name: '화학관', boss: '주기율 교수의 방', unit: '이어진문장', gives: ['-지만', '-면', '-아서', '뜨거운', '얼리다'], notes: ['H₂O', 'pH = 7', '산 + 염기', 'NaCl'],
    lesson: "두 문장을 '-고', '-지만', '-면', '-아서'로 이으면 이어진문장이에요. 산염기 졸병은 한 절로 뜨겁게, 다른 절로 차갑게 때려야 크게 다쳐요.",
    tip: "교수 옆의 원소 칸에 적힌 어미가 지금 통하는 어미예요. '-지만', '-면', '-아서'가 7초마다 바뀌니까 두 문장에 서로 다른 어미를 넣어 보세요.",
    rooms: [
      [WIDE, null, [[['flask', 1000]], [['flask', 1020, 480], ['plus', 800], ['plus', 1140]], [['flask', 1100], ['flask', 640, 380], ['plus', 900]]]],
      [LOW, null, [[['flask', 940, 480], ['mirror', 800]], [['flask', 1100], ['flask', 640, 405], ['plus', 900]]]],
      [STEPS, 560, [[['flask', 1080, 380], ['plus', 800], ['plus', 980]], [['flask', 800, 480], ['mirror', 1000], ['root', 1080, 380]]]],
      [PEAK, null, [[['flask', 960, 470], ['abs', 800]], [['flask', 640, 340], ['flask', 1140], ['plus', 900]], [['mirror', 860], ['flask', 1000, 470], ['plus', 1160]]]],
      [WIDE, 700, [[['flask', 1020, 480], ['root', 640, 380]], [['mirror', 900], ['flask', 1120], ['plus', 1000]], [['flask', 640, 380], ['flask', 1000, 480], ['abs', 900]]]],
      [ARENA, null, [[['element', 1120]]]],
    ] },
  { name: '생명과학관', boss: '유전자 교수의 방', unit: '안은문장', gives: ['-는', '-기', '-게', '-다고'], notes: ['A-T, G-C', '세포분열', '2ⁿ', 'DNA'],
    lesson: "문장 속에 다른 문장이 들어가면 안은문장이에요. '-는', '-기', '-게', '-다고'로 절을 안으면 세포 속의 핵까지 닿아서 둘로 나뉘지 않아요.",
    tip: '유전자 교수는 내가 마지막에 쏜 문장을 베껴 쏴요. 안은문장이 아니면 껍질에 막혀요.',
    rooms: [
      [LOW, null, [[['cell', 940]], [['cell', 820], ['cell', 1120]], [['cell', 940, 480], ['cell', 1000], ['plus', 1160]]]],
      [STEPS, null, [[['cell', 800, 480], ['plus', 1000]], [['cell', 1080, 380], ['flask', 800, 480], ['cell', 1150]]]],
      [PEAK, 720, [[['cell', 940, 470], ['mirror', 1120]], [['cell', 640, 340], ['cell', 1000], ['root', 960, 470]]]],
      [WIDE, null, [[['cell', 860], ['cell', 1140]], [['flask', 1020, 480], ['cell', 640, 380], ['plus', 900]], [['mirror', 900], ['cell', 1020, 480], ['cell', 1160]]]],
      [LOW, 700, [[['cell', 940, 480], ['abs', 1120]], [['cell', 640, 405], ['flask', 1140], ['mirror', 960]], [['cell', 860], ['cell', 1000], ['cell', 1160]]]],
      [ARENA, null, [[['gene', 1120]]]],
    ] },
  { name: '지구과학관', boss: '판 교수의 방', unit: '시제', gives: ['-았-', '-겠-'], notes: ['고생대', '중생대', '신생대', 'Pangaea'],
    lesson: "'찔렀다'는 과거, '찌른다'는 현재, '찌르겠다'는 미래예요. 맨 아래층은 과거, 가운데는 현재, 맨 위층은 미래라서 적이 서 있는 층에 맞는 시제만 잘 통해요.",
    tip: '땅이 네 조각으로 갈라지고 조각마다 시대가 달라요. 교수가 선 조각의 시대에 시제를 맞추고, 흔들리는 조각에서는 뛰어오르세요.',
    more: { eras: true },
    rooms: [
      [LAYERS, null, [[['layer', 900]], [['layer', 780, 480], ['layer', 1120], ['plus', 960]]]],
      [LAYERS2, null, [[['layer', 1000, 480], ['plus', 860]], [['layer', 820, 370], ['layer', 1140], ['cell', 960]]]],
      [LAYERS, null, [[['layer', 1060, 370], ['flask', 780, 480]], [['layer', 860], ['layer', 780, 480], ['mirror', 1120]]]],
      [LAYERS2, null, [[['layer', 820, 370], ['cell', 1100]], [['layer', 1000, 480], ['mirror', 860], ['root', 820, 370]], [['layer', 900], ['layer', 1140], ['flask', 1000, 480]]]],
      [LAYERS, null, [[['layer', 780, 480], ['layer', 1060, 370], ['plus', 1000]], [['cell', 860], ['layer', 1120], ['flask', 1060, 370]], [['layer', 900], ['layer', 780, 480], ['layer', 1060, 370]]]],
      [ARENA, null, [[['plate', 1120]]], { eras: false }],
    ] },
  { name: '학장실', boss: '학장실', unit: '높임 표현', gives: ['-습니다'], notes: ['학칙 제1조', '권위', '결재', '이과대학'],
    lesson: "듣는 사람을 높일 때는 문장을 '-습니다'로 끝맺어요. 학장님께 '-습니다'로 끝맺지 않은 문장은 피해가 절반이에요.",
    tip: '학장님은 다섯 교수의 규칙을 차례로 꺼내요. 규칙에 안 맞아도 절반은 통하니까, 여러 규칙에 두루 통하는 문장 두 개를 준비하세요.',
    rooms: [[ARENA, null, [[['dean', 1100]]]]] },
];
// 모든 방을 차례대로 한 줄로 이어요. 0번이 수학관 첫 방, 30번이 학장실이에요
const STAGES = PLACES.flatMap((p, level) => p.rooms.map(([rulers, books, waves, more], i) => makeRoom(waves.flat().some(e => KINDS[e[0]].boss) ? p.boss : `${p.name} ${i + 1}/5`, rulers, books, waves, { level, ...p.more, ...more })));
const isBossRoom = stage => stage % 6 === 5 || stage === STAGES.length - 1;
// 책장 앞에서 쉬면 30을 회복해요. 보스 방 앞에서는 모두 회복해요
const restHp = (hp, next) => isBossRoom(next) ? 100 : Math.min(100, hp + 30);
const placeAt = stage => Math.min(PLACES.length - 1, Math.floor(stage / 6));

/* 시작할 곳 여섯 군데의 이름표. doors는 도착한 적이 있는 관을 기억한 것이에요
   { 1: { owned: 물리관에 도착했을 때의 카드들, sentences: 그때의 문장 두 개 }, … } */
const gateList = doors => PLACES.map((p, i) => ({
  name: p.name, unit: p.unit, open: i === 0 || !!doors[i],
  text: i === 0 ? `처음 카드 ${START_CARDS.length}장으로 시작해요.` : doors[i] ? `카드 ${doors[i].owned.length}장으로 시작해요.` : `${PLACES[i - 1].name}을 깨면 열려요.`,
}));

// 반작용 졸병에게 앞에서도 통하는 문장인지. 피동문은 날아가지 않아서 통하는데, '-면'은 앞 절이 먼저 맞아야 해서 안 통해요
const passesMirror = s => s.main.태 === '피동' && s.main.목적어 !== '시간' && s.link !== '-면' && !LINKS[s.link]?.verb;
// 물리관 준비: 그런 문장이 없으면, 가진 문장을 피동문으로 바꿔서 문장 2에 넣어요
function withPassive(sentences) {
  if (sentences.some(passesMirror)) return sentences;
  const example = sentence(clause({ 주어: '별', 부사어: '곧장', 목적어: '적', 서술어: '찌르다' }));
  return [sentences[0], [sentences[1], sentences[0], example].map(s => putWord(s, 'main', '태', '피동')).find(s => !checkSentence(s).length && passesMirror(s))];
}

// 이 방에 나올 적: [[종류, 몇 명], …]
function foesIn(stage) {
  const list = STAGES[stage].waves.flat().map(w => w[0]);
  return Object.keys(KINDS).filter(k => list.includes(k)).map(k => [k, list.filter(t => t === k).length]);
}
const foesText = stage => foesIn(stage).map(([k, n]) => KINDS[k].boss ? BOSSES[k].name : `${KINDS[k].name} ${n}`).join(', ');
// 푸는 방법은 가장 나중에 배운 적의 것만 보여줘요. 보스 방이면 보스 안내를 보여줘요
const foesHint = stage => { const [kind] = foesIn(stage).at(-1); return KINDS[kind].boss ? PLACES[placeAt(stage)].tip : KINDS[kind].hint; };

/* ---------- 2. 책장과 원고지 ---------- */
const openCards = pages => CARDS.map(c => c.id).filter(id => !(UNLOCKS[id] > pages));
const HINTS = [['수많은'], ['방패', '우수수'], ['거대한', '빙글빙글'], ['훔치다', '얼리다'], ['빈틈']];   // 수학관의 방마다 다음 방에 도움이 되는 카드
// 책장에 나올 수 있는 카드: 아직 없고, 이 장소까지 배운 것. 겹문장 어미는 수학관 세 번째 방부터 나와요
const shelfCards = (owned, stage, pages) => openCards(pages).filter(id => !owned.includes(id) && cardOf(id).from <= placeAt(stage) && (stage >= 2 || !(id in LINKS)));
// 방을 끝내면 나오는 카드 3장. 한 장은 다음 방에 도움이 되는 카드예요
function offerCards(owned, stage, pages, rnd) {
  const pool = shelfCards(owned, stage, pages), pick = list => list[Math.floor(rnd() * list.length)], offer = [];
  const hint = pool.filter(id => stage < 6 ? HINTS[stage]?.includes(id) : cardOf(id).from === placeAt(stage));
  if (hint.length) offer.push(pick(hint));
  while (offer.length < Math.min(3, pool.length)) {
    const id = pick(pool);
    if (!offer.includes(id) && !(id in LINKS && rnd() < .4)) offer.push(id);
  }
  return offer;
}

/* ---------- 3. 학과 ---------- */
// pages: 원고지를 이만큼 모으면 열려요. skill: 전투에서 방마다 한 번 누르는 버튼의 이름
const MAJORS = {
  국문:   { name: '국어국문학과', pages: 0, info: '문법 보너스의 효과가 20% 커져요.', play: '문장을 연구하는 사람에게 어울려요.' },
  사학:   { name: '사학과', pages: 6, skill: '되풀이', info: '지난 방에서 가장 세게 때린 문장을 방마다 한 번 1.5배로 다시 쏴요.', play: '큰 한 방을 좋아하는 사람에게 어울려요.' },
  철학:   { name: '철학과', pages: 12, skill: '왜?', info: "방마다 한 번 '왜?'를 던져서 적을 2초 동안 멈춰요.", play: '안전하게 살아남고 싶은 사람에게 어울려요.' },
  외국어: { name: '외국어학과', pages: 20, info: '방마다 카드 한 장을 같은 종류의 다른 카드로 번역해요.', play: '원하는 조합을 맞추고 싶은 사람에게 어울려요.' },
};
// 번역: 같은 종류이면서 아직 없는 카드
const sameKind = (id, owned, stage, pages) => openCards(pages).filter(o => !owned.includes(o) && cardOf(o).kind === cardOf(id).kind && cardOf(o).from <= placeAt(stage));
const canTranslate = (id, owned, stage, pages) => sameKind(id, owned, stage, pages).length > 0;
function translate(id, kit, stage, pages, rnd) {
  const list = sameKind(id, kit.owned, stage, pages), to = list[Math.floor(rnd() * list.length)], swap = v => v === id ? to : v;
  const words = c => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, swap(v)]));
  kit.owned = kit.owned.map(swap);
  kit.sentences = kit.sentences.map(s => ({ main: words(s.main), first: words(s.first), link: swap(s.link), ending: swap(s.ending), tense: swap(s.tense), call: swap(s.call) }));
  return to;
}
