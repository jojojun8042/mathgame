# 휴대폰 크기에서 손가락 여러 개로 조작해 보는 검사
import sys
from playwright.sync_api import sync_playwright
src=open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../index.html').read()
hook=src.replace("let screen = 'title';","let screen = 'title'; window.__t = () => ({ hero, dummies, bullets, marks, screen, sentence, aim: aimAngle() });")
fails=0
def check(name,cond,info=''):
    global fails; print(('PASS ' if cond else 'FAIL ')+name, info); fails+=not cond
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def phone(w,h):
        cx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=2); pg=cx.new_page(); pg.set_default_timeout(3000); pg.errs=[]
        pg.on('pageerror',lambda e:pg.errs.append(str(e)))
        pg.route('http://game.test/',lambda r:r.fulfill(body=hook,content_type='text/html; charset=utf-8')); pg.route('https://fonts.googleapis.com/**',lambda r:r.abort())
        pg.goto('http://game.test/'); pg.wait_for_timeout(250)
        pg.cdp=cx.new_cdp_session(pg); pg.T=lambda k:pg.evaluate('k=>JSON.parse(JSON.stringify(window.__t()))[k]',k)
        def touch(kind,pts): pg.cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,x,y in pts]})
        pg.touch=touch
        def mid(sel,fx=.5,fy=.5): r=pg.locator(sel).bounding_box(); return r['x']+r['width']*fx,r['y']+r['height']*fy
        pg.mid=mid; return pg
    def start(pg):
        pg.tap('#start'); pg.tap('#card-적'); pg.wait_for_timeout(80)
    inside='''sels=>sels.filter(s=>{const e=document.querySelector(s); if(!e) return true; const r=e.getBoundingClientRect(); return r.width<1||r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1})'''
    over='''()=>{const c=document.querySelector('#room').getBoundingClientRect(); return ['#walk','#stick','#jump','#roll','#open-desk'].filter(s=>{const r=document.querySelector(s).getBoundingClientRect(); return r.left<c.right-2&&r.right>c.left+2&&r.top<c.bottom-2&&r.bottom>c.top+2})}'''
    for w,h in [(844,390),(844,340),(915,360),(800,312),(740,300),(667,331)]:
        try:
            pg=phone(w,h); pg.screenshot(path=f'/tmp/ph-{w}x{h}-title.png'); check(f'{w}x{h} 첫 화면이 다 보인다',pg.evaluate(inside,['h1','.lead','#start','#notice'])==[] and pg.evaluate('document.documentElement.scrollHeight<=innerHeight+1'))
            start(pg); pg.screenshot(path=f'/tmp/ph-{w}x{h}-desk.png')
            check(f'{w}x{h} 책상이 스크롤 없이 다 보인다',pg.evaluate(inside,['#message','#preview','#go-room']+['#card-'+c for c in ['별','파도','곧장','출렁출렁','적','찌르다','터지다','-다']]+['#slot-'+c for c in ['주어','부사어','목적어','서술어','어미']])==[],str(pg.evaluate(inside,['#message','#preview','#go-room','#card--다','#slot-어미'])))
            check(f'{w}x{h} 칸 글자가 안 넘친다',pg.evaluate("[...document.querySelectorAll('.slot button,.card')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>e.id)")==[],str(pg.evaluate("[...document.querySelectorAll('.slot button,.card')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>e.id)")))
            pg.tap('#go-room'); pg.wait_for_timeout(200); pg.screenshot(path=f'/tmp/ph-{w}x{h}-play.png')
            check(f'{w}x{h} 버튼이 화면 안에 있다',pg.evaluate(inside,['#walk','#stick','#jump','#roll','#open-desk','#room'])==[])
            check(f'{w}x{h} 버튼이 게임 화면을 안 가린다',pg.evaluate(over)==[],str(pg.evaluate(over)))
            check(f'{w}x{h} 오류 없음',not pg.errs,str(pg.errs))
        except Exception as e: check(f'{w}x{h}',False,str(e).split('\n')[0])
    try:   # 동시 터치
        pg=phone(844,360); start(pg); pg.tap('#go-room'); pg.wait_for_timeout(200)
        R=pg.mid('#walk',.8); L=pg.mid('#walk',.2); J=pg.mid('#jump'); S=pg.mid('#stick',.85,.5); SU=pg.mid('#stick',.5,.1)
        x0=pg.T('hero')['x']; pg.touch('touchStart',[(1,*R)]); pg.wait_for_timeout(300); x1=pg.T('hero')['x']; check('오른쪽 버튼으로 걷기',x1>x0+50)
        pg.touch('touchStart',[(1,*R),(2,*S)]); pg.wait_for_timeout(250); check('걸으면서 쏘기',pg.T('hero')['walking'] and len(pg.T('bullets'))>0 and abs(pg.T('aim'))<.2)
        pg.touch('touchStart',[(1,*R),(2,*S),(3,*J)]); pg.wait_for_timeout(120); check('걸으면서 쏘면서 점프',pg.T('hero')['y']<600 and pg.T('hero')['walking'])
        pg.screenshot(path='/tmp/ph-multi.png')
        pg.touch('touchMove',[(1,*R),(2,*S)]); pg.wait_for_timeout(700); n=0
        for _ in range(12): pg.wait_for_timeout(60); n+=len(pg.T('bullets'))+len(pg.T('marks'))
        check('점프 손가락을 떼도 계속 걷고 쏜다',pg.T('hero')['walking'] and n>0,str(n))
        pg.touch('touchMove',[(1,*L),(2,*SU)]); pg.wait_for_timeout(150); a=pg.T('aim'); check('손가락을 밀면 방향이 바뀐다',pg.T('hero')['face']==-1 and abs(a+1.5708)<.2,f'{a:.2f}')
        pg.touch('touchEnd',[]); pg.wait_for_timeout(2600); check('다 떼면 멈춘다',not pg.T('hero')['walking'] and len(pg.T('bullets'))==0); a2=pg.T('aim'); check('뗀 뒤에도 조준은 그대로다',abs(a2-a)<.01)
        pg.touch('touchStart',[(1,*pg.mid('#roll'))]); pg.wait_for_timeout(60); check('구르기 버튼',pg.T('hero')['roll']>0); pg.touch('touchEnd',[])
        pg.touch('touchStart',[(1,*R)]); pg.wait_for_timeout(50); pg.touch('touchCancel',[]); pg.wait_for_timeout(80); check('터치가 끊겨도 혼자 걷지 않는다',not pg.T('hero')['walking'])
        pg.tap('#open-desk'); check('책상 열기 버튼',pg.T('screen')=='desk'); check('동시 터치 중 오류 없음',not pg.errs,str(pg.errs))
    except Exception as e: check('동시 터치',False,str(e).split('\n')[0])
    try:   # 세로로 들었을 때
        pg=phone(390,760); pg.screenshot(path='/tmp/ph-port-title.png'); start(pg); pg.screenshot(path='/tmp/ph-port-desk.png'); pg.tap('#go-room'); pg.wait_for_timeout(150); pg.screenshot(path='/tmp/ph-port-rotate.png')
        check('세로면 돌려 달라고 알려준다',pg.is_visible('#rotate') and '가로로 돌려 주세요' in pg.inner_text('#rotate').replace('\n',' '))
        t=pg.T('hero'); pg.tap('#turn'); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/ph-port-turned.png'); check('회전이 잠겨 있어도 돌린 화면으로 할 수 있다',not pg.is_visible('#rotate') and pg.evaluate(inside,['#walk','#stick','#jump','#roll','#open-desk','#room'])==[])
        r=pg.locator('#walk').bounding_box(); x0=pg.T('hero')['x']; pg.touch('touchStart',[(1,r['x']+r['width']/2,r['y']+r['height']*.8)]); pg.wait_for_timeout(300); check('돌린 화면에서 오른쪽 걷기',pg.T('hero')['x']>x0+50); pg.touch('touchEnd',[])
        r=pg.locator('#stick').bounding_box(); pg.touch('touchStart',[(1,r['x']+r['width']*.9,r['y']+r['height']/2)]); pg.wait_for_timeout(100); check('돌린 화면에서 위로 조준',abs(pg.T('aim')+1.5708)<.2,str(pg.T('aim'))); pg.touch('touchEnd',[])
        pg.tap('#open-desk'); pg.wait_for_timeout(100); pg.screenshot(path='/tmp/ph-port-turned-desk.png'); check('책상도 같이 돌아간다',pg.evaluate(inside,['#message','#preview','#go-room','#card--다','#slot-주어'])==[]); pg.tap('#go-room')
        pg.set_viewport_size({'width':760,'height':390}); pg.wait_for_timeout(250); check('진짜로 돌리면 보통 가로 화면이 된다',not pg.is_visible('#rotate') and pg.evaluate("getComputedStyle(document.querySelector('#play')).transform")=='none' and pg.evaluate(over)==[]); check('세로 화면 오류 없음',not pg.errs,str(pg.errs))
    except Exception as e: check('세로 화면',False,str(e).split('\n')[0])
    b.close()
print('실패',fails)
