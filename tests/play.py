# 실제 브라우저에서 처음부터 끝까지 조작해 보는 검사
from playwright.sync_api import sync_playwright
src=open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../index.html').read()
hook=src.replace("let screen = 'title';","let screen = 'title'; window.__t = () => ({ hero, dummies, bullets, marks, screen, sentence });")
assert hook!=src
ok=0
def check(name,cond,info=''):
    global ok; print(('PASS ' if cond else 'FAIL ')+name, info); ok+=bool(cond)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    cx=b.new_context(viewport={'width':1280,'height':800}); pg=cx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('http://game.test/',lambda r:r.fulfill(body=hook,content_type='text/html; charset=utf-8'))
    pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    go=lambda:(pg.goto('http://game.test/'),pg.wait_for_timeout(250))
    T=lambda k:pg.evaluate('k=>JSON.parse(JSON.stringify(window.__t()))[k]',k)
    go(); check('공지가 처음에 보인다',pg.is_visible('#notice'))
    pg.click('#close-notice'); go(); check('닫은 공지는 새로고침해도 안 보인다',not pg.is_visible('#notice'))
    pg.click('#start'); check('목적어가 없으면 이유를 말하고 못 간다',pg.inner_text('#message')=="'찌르다'에는 목적어가 필요해요." and pg.is_disabled('#go-room'))
    pg.keyboard.press('e'); check('틀린 문장은 E로도 못 나간다',T('screen')=='desk')
    pg.click('#card-적'); check('목적어를 넣으면 문장이 완성된다',pg.inner_text('#message')=='별이 곧장 적을 찌른다.' and pg.is_enabled('#go-room'))
    pg.click('#card-터지다'); check('터지다에는 목적어를 못 쓴다',pg.inner_text('#message')=="'터지다'는 목적어와 함께 쓸 수 없어요.")
    pg.click('#slot-목적어'); check('칸을 누르면 카드가 빠진다',pg.inner_text('#message')=='별이 곧장 터진다.')
    pg.click('#card-찌르다'); pg.click('#card-적'); pg.click('#go-room'); pg.wait_for_timeout(200)
    r=pg.locator('#room').bounding_box(); M=lambda x,y:pg.mouse.move(r['x']+x/1280*r['width'],r['y']+y/720*r['height'])
    x0=T('hero')['x']; pg.keyboard.down('d'); pg.wait_for_timeout(400); pg.keyboard.up('d'); x1=T('hero')['x']; check('D로 오른쪽 이동',x1>x0+70,f'{x0:.0f}->{x1:.0f}')
    pg.evaluate("dispatchEvent(new KeyboardEvent('keydown',{key:'Process',code:'KeyA'}))"); pg.wait_for_timeout(200); pg.evaluate("dispatchEvent(new KeyboardEvent('keyup',{key:'Process',code:'KeyA'}))"); check('한글 입력 상태에서도 A로 이동',T('hero')['x']<x1-30)
    pg.keyboard.down('Space'); pg.wait_for_timeout(200); y=T('hero')['y']; pg.keyboard.up('Space'); check('Space로 점프',y<560,f'{y:.0f}')
    pg.wait_for_timeout(700); check('다시 착지',T('hero')['onGround'])
    pg.keyboard.press('Shift',delay=50); check('Shift로 구르기',T('hero')['roll']>0); pg.wait_for_timeout(800)
    # 곧장: 책 뒤 허수아비를 못 맞힌다
    h=T('hero'); M(1130,h['y']-40); pg.mouse.down(); hit=0
    for _ in range(25): pg.wait_for_timeout(100); hit+=T('dummies')[0].get('sway',0)>0
    pg.mouse.up(); check('곧장은 책에 막힌다',hit==0)
    pg.keyboard.press('e'); check('E로 책상 열기',T('screen')=='desk'); pg.click('#card-출렁출렁'); pg.keyboard.press('e'); pg.wait_for_timeout(100); check('E로 돌아가기',T('screen')=='play')
    for _ in range(200):   # 책 앞 800 근처까지 걸어간다
        x=T('hero')['x']
        if 785<x<825: break
        k='d' if x<=785 else 'a'; pg.keyboard.down(k); pg.wait_for_timeout(30); pg.keyboard.up(k)
    M(1130,540); pg.wait_for_timeout(100); pg.screenshot(path='/tmp/aim.png'); pg.mouse.down(); nums=set(); hit=0
    for _ in range(60):
        pg.wait_for_timeout(50); hit+=T('dummies')[0].get('sway',0)>0; nums|={m['number'] for m in T('marks') if 'number' in m}
        if hit==1: pg.screenshot(path='/tmp/hit.png')
    pg.mouse.up(); check('출렁출렁은 책을 넘어 맞힌다',hit>0); check('피해 숫자는 15',nums=={15},str(nums)); pg.keyboard.down('d'); pg.wait_for_timeout(500); pg.keyboard.up('d'); check('책 앞에서 멈춘다',862<=T('hero')['x']<880,str(T('hero')['x']))
    # 파도가 터진다: 두 허수아비에 12.6씩
    pg.keyboard.press('e'); pg.click('#card-파도'); pg.click('#card-곧장'); pg.click('#card-터지다'); pg.click('#card-적'); check('파도가 곧장 터진다',pg.inner_text('#message')=='파도가 곧장 터진다.')
    pg.click('#go-room'); pg.wait_for_timeout(100); pg.wait_for_timeout(1500); M(960,240); pg.mouse.down(); both=False; nums=set()
    for _ in range(60):
        pg.wait_for_timeout(50); d=T('dummies'); both|=d[1].get('sway',0)>0 and d[2].get('sway',0)>0; nums|={m['number'] for m in T('marks') if 'number' in m}
        if both and not pg.evaluate('window.__shot||0'): pg.evaluate('window.__shot=1'); pg.screenshot(path='/tmp/burst.png')
    pg.mouse.up(); check('터지다는 둘 다 맞힌다',both); check('피해 숫자는 12.6',nums=={12.6},str(nums))
    go(); pg.click('#start'); check('만든 문장이 남아 있다',pg.inner_text('#message')=='파도가 곧장 터진다.')
    check('오류 없음',not errs,str(errs)); 
    for w,hh in [(360,740),(700,860)]:
        pg.set_viewport_size({'width':w,'height':hh}); pg.wait_for_timeout(200); check(f'{w}px에서 옆으로 안 넘친다',pg.evaluate('document.documentElement.scrollWidth')<=w)
    b.close()
