/* ================================================================
   이야기: 시작 네 장면과 결말 세 장면. 장면마다 글 한 줄과 그림 한 장이에요.
   ================================================================ */
const lying = (x, y, turn, s = 1) => { pen.save(); pen.translate(x, y); pen.rotate(turn); pen.scale(s, s); scribble([[-70, -44], [0, -30], [70, -44], [70, 40], [0, 54], [-70, 40], [-70, -45]], { fill: PAPER, width: 4 }); scribble([[0, -30], [0, 54]], { width: 3 }); pen.restore(); };
const STORIES = {
  intro: [
    { text: '어느 날, 인문대의 모든 책에서 글자가 사라졌어요.', draw(time) {
      lying(400, 330, -.06, 2.1); const letters = ['글', '자', '별', '꽃', '봄', '말', '시'];
      letters.forEach((w, i) => { const up = (time * 40 + i * 47) % 300; pen.globalAlpha = 1 - up / 300; write(w, 270 + i * 44 + Math.sin(time * 2 + i) * 12, 300 - up, 44, BLUE); pen.globalAlpha = 1; });
    } },
    { text: '책에 남은 건 수식뿐이었어요.', draw(time) {
      lying(400, 330, -.06, 2.1); write('y = f(x)', 325, 310, 34, INK, { font: MATH }); write('∫ dx', 325, 360, 34, INK, { font: MATH }); write('a² + b²', 478, 306, 34, INK, { font: MATH }); write('√2', 478, 358, 34, INK, { font: MATH });
      drawHero({ x: 660, y: 452, face: -1, roll: 0, onGround: true }, 2.6, time, 1.7); write('?', 700, 270, 70, RED);
    } },
    { text: '문과 학생은 흩어진 단어를 주워서, 문장을 다시 만들기 시작했어요.', draw(time) {
      drawHero({ x: 190, y: 452, face: 1, roll: 0, onGround: true }, -.3, time, 1.9);
      [['별이', '주어'], ['곧장', '부사어'], ['날아간다', '서술어']].forEach(([w, l], i) => { const x = 370 + i * 140, y = 250 + Math.sin(time * 2 + i) * 6; box(x - 60, y - 36, 120, 72, { fill: PAPER, width: 4 }); write(w, x, y, w.length > 2 ? 32 : 40, BLUE); write(l, x, y + 58, 24, GRAY, { weight: 400 }); });
    } },
    { text: '이제 글자를 되찾으러, 이과대로 가요!', draw(time) {
      drawCampus(430, 450, .62); const x = 150 + (time * 40) % 180; drawHero({ x, y: 452, face: 1, roll: 0, walking: true, onGround: true }, -.1, time, 1.5);
    } },
  ],
  ending: [
    { text: '이과대 학장님이 분필을 내려놓았어요.', draw(time) {
      pen.save(); pen.translate(560, 452); pen.scale(1.25, 1.25); drawEnemy({ ...newEnemy('dean', 0, 0), face: -1 }, time); pen.restore(); drawHero({ x: 220, y: 452, face: 1, roll: 0, onGround: true }, .5, time, 1.6);
      scribble([[420, 446], [452, 440]], { color: GRAY, width: 9 });
    } },
    { text: '칠판에는 문장과 수식이 나란히 적혔어요.', draw() {
      scribble([[120, 110], [680, 104], [684, 390], [116, 394], [120, 108]], { fill: INK, width: 8 }); write('별이 빛난다.', 262, 220, 46, PAPER); write('y = sin x', 545, 220, 46, PAPER, { font: MATH }); scribble([[412, 140], [409, 350]], { color: PAPER, width: 4 }); write('파도가 친다.', 262, 310, 46, PAPER); write('a + b = c', 545, 310, 46, PAPER, { font: MATH });
    } },
    { text: '그해 봄, 이과대 옆에 문이과 통합 학과가 생겼어요.', draw(time) {
      drawCampus(270, 450, .6, '통합 학과'); drawHero({ x: 130, y: 452, face: 1, roll: 0, onGround: true }, -.4, time, 1.4);
      const calm = (type, x) => drawEnemy({ ...newEnemy(type, x, 452), gone: true, face: -1 }, time); calm('plus', 620); calm('flask', 690); calm('cell', 750);
      for (let i = 0; i < 14; i++) dot((i * 97 + time * 26) % 800, (i * 61 + time * 38) % 440, 5, RED + '66');
    } },
  ],
};
// 800x500 크기의 장면을 화면에 맞춰 그려요
function drawStory(canvas, scene, time) {
  const [sx, sy] = fit(canvas, 800, 500), s = Math.min(sx, sy);
  pen = canvas.getContext('2d'); pen.setTransform(1, 0, 0, 1, 0, 0); pen.fillStyle = PAPER; pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.setTransform(s, 0, 0, s, (canvas.width - 800 * s) / 2, canvas.height - 500 * s);
  const wide = canvas.width / s, left = (800 - wide) / 2;
  pen.save(); pen.translate(left, -200); drawPaper(wide, 700, 40); pen.restore();
  pen.save(); pen.translate(left, 0); drawGround(450, wide, 520); pen.restore();
  scene.draw(time);
}
