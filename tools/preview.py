# 카카오톡 미리보기 그림(preview.png)을 게임의 그림 코드로 다시 그려요
import base64, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
DRAW = '''async () => {
  await document.fonts.ready;
  const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 600;
  pen = canvas.getContext('2d'); frame = 0;
  drawPaper(1200, 600, 48); drawCampus(700, 500, .74); drawGround(500, 1200, 600);
  pen.save(); pen.translate(1075, 504); pen.scale(1.85, 1.85); drawEnemy({ ...newBossForPoster, face: -1 }, 0); pen.restore();
  write('문과의', 56, 104, 168, INK, { align: 'left' }); write('이과침공', 56, 254, 168, INK, { align: 'left' });
  const lift = d => -Math.sin(d / 230 * Math.PI * 2) * 30;
  for (let d = 0; d < 610; d += 14) dot(290 + d, 428 + lift(d), 3.4, BLUE + '66');
  for (const [text, d, size] of [['별', 70, 72], ['파도', 270, 84], ['별', 480, 72]]) { pen.save(); pen.translate(290 + d, 428 + lift(d)); pen.rotate(-Math.cos(d / 230 * Math.PI * 2) * .3); write(text, 0, 0, size, BLUE, { halo: 12 }); pen.restore(); }
  drawHero({ x: 130, y: 503, face: 1, roll: 0, walking: false, onGround: true }, -.12, 0, 2.1);
  write('문장을 쏘는 국어 문법 액션 게임', 60, 553, 46, PAPER, { align: 'left' });
  return canvas.toDataURL('image/png');
}'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    page = b.new_page(); page.goto((ROOT / 'index.html').as_uri(), wait_until='domcontentloaded'); page.wait_for_timeout(500)
    (ROOT / 'preview.png').write_bytes(base64.b64decode(page.evaluate(DRAW).split(',')[1])); b.close()
