# 휴대폰 크기에서 손가락 여러 개로 조작해 보는 검사
import os, sys, pathlib
from playwright.sync_api import sync_playwright
URL=pathlib.Path(__file__).resolve().parent.parent.joinpath('index.html').as_uri(); OUT=os.environ.get('SHOTS','/tmp'); fails=total=0
def check(name,cond,info=''):
    global fails,total; total+=1; fails+=not cond; print(('PASS ' if cond else 'FAIL ')+name, info if not cond else '')
INSIDE='''sels=>sels.filter(s=>{const e=document.querySelector(s); if(!e) return true; const r=e.getBoundingClientRect(); return r.width<1||r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1})'''
OVER='''()=>{const c=document.querySelector('#room').getBoundingClientRect(); return ['#walk','#stick','#jump','#roll','#swap','#pause','#hp','#place'].filter(s=>{const r=document.querySelector(s).getBoundingClientRect(); return r.left<c.right-2&&r.right>c.left+2&&r.top<c.bottom-2&&r.bottom>c.top+2})}'''
# 서로 겹치는 버튼과, 상자 밖으로 넘친 글자
CROSS='''()=>{const a=['#walk','#stick','#jump','#roll','#swap','#pause','#hp','#place'].map(s=>[s,document.querySelector(s).getBoundingClientRect()]), bad=[]; a.forEach(([s,r],i)=>a.slice(i+1).forEach(([t,q])=>{ if(r.left<q.right-1&&r.right>q.left+1&&r.top<q.bottom-1&&r.bottom>q.top+1) bad.push(s+t) })); return bad}'''
SPILL='''q=>[...document.querySelectorAll(q)].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>e.textContent.slice(0,20))'''
PLAY=['#walk','#stick','#jump','#roll','#swap','#room','#hp','#place','#now']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def phone(w,h):
        cx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=2); cx.route('**/*',lambda r:r.abort() if 'fonts.g' in r.request.url else r.continue_()); pg=cx.new_page(); pg.set_default_timeout(3000); pg.errs=[]
        pg.on('pageerror',lambda e:pg.errs.append(str(e))); pg.goto(URL,wait_until='domcontentloaded'); pg.wait_for_timeout(200)
        pg.cdp=cx.new_cdp_session(pg); pg.J=pg.evaluate
        pg.touch=lambda kind,pts: pg.cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,x,y in pts]})
        def mid(sel,fx=.5,fy=.5): r=pg.locator(sel).bounding_box(); return r['x']+r['width']*fx,r['y']+r['height']*fy
        pg.mid=mid; pg.card=lambda c:pg.tap(f'#cards [data-card="{c}"]'); pg.slot=lambda s,part='main':pg.tap(f'#slots [data-part="{part}"][data-slot="{s}"]'); return pg
    for w,h in [(844,390),(844,340),(915,360),(800,312),(740,300),(667,331)]:
        n=f'{w}x{h}'
        try:
            pg=phone(w,h); shot=lambda k:pg.screenshot(path=f'{OUT}/ph-{n}-{k}.png'); shot('title')
            check(n+' 첫 화면이 다 보인다',pg.J(INSIDE,['h1','.lead','#start','#practice','#open-book','.mute','#notice','#close-notice'])==[] and pg.J('document.documentElement.scrollHeight<=innerHeight+1'),str(pg.J(INSIDE,['h1','.lead','#start','#practice','#open-book','.mute','#notice'])))
            pg.tap('#start'); pg.card('적'); pg.wait_for_timeout(60); shot('desk'); D=['#message','#preview','#go-room','#tab-0','#leave-desk','#slots [data-slot="어미"]','#slots [data-slot="주어"]']
            check(n+' 책상이 다 보인다',pg.J(INSIDE,D)==[],str(pg.J(INSIDE,D))); sp=pg.J(SPILL,'.slot button,.card,#desk .strip,.desk-foot'); check(n+' 책상 글자가 안 넘친다',sp==[],str(sp))
            pg.tap('#go-room'); pg.wait_for_timeout(1300); shot('play'); check(n+' 방 이름이 한 줄이다',pg.J("$('place').getBoundingClientRect().height")<24)
            check(n+' 버튼이 화면 안에 있다',pg.J(INSIDE,PLAY+['#pause'])==[],str(pg.J(INSIDE,PLAY+['#pause']))); check(n+' 버튼이 게임 화면을 안 가린다',pg.J(OVER)==[],str(pg.J(OVER))); check(n+' 버튼끼리 안 겹친다',pg.J(CROSS)==[],str(pg.J(CROSS)))
            pg.J("$('place').textContent='적분 교수의 방'"); check(n+' 긴 방 이름도 안 겹친다',pg.J(CROSS)==[],str(pg.J(CROSS)))
            pg.tap('#pause'); shot('pause'); check(n+' 멈춤 화면이 다 보인다',pg.J(INSIDE,['#paused h2','#resume','#paused .mute','#quit'])==[]); pg.tap('#resume')
            pg.J('wave=99; enemies.forEach(e=>{e.wait=0;e.gone=true})'); pg.wait_for_function("view==='shelf'"); shot('shelf'); check(n+' 책장이 다 보인다',pg.J(INSIDE,['#shelf h2','#offers .card:last-child'])==[] and pg.J(SPILL,'#offers .card')==[],str(pg.J(SPILL,'#offers .card'))); pg.tap('#offers .card')
            pg.J("run.best={sentence:nowSentence(),damage:15}; showResult(true)"); shot('result'); check(n+' 결과가 다 보인다',pg.J(INSIDE,['#result-title','#best','#pages','#again','#home'])==[],str(pg.J(INSIDE,['#result-title','#best','#pages','#again','#home'])))
            pg.tap('#home'); pg.tap('#practice'); pg.card('적'); pg.slot('link'); pg.card('-는'); pg.card('파도'); pg.card('터지다'); pg.slot('관형어'); pg.card('거대한'); pg.slot('서술어'); shot('link')
            check(n+' 겹문장 책상도 다 보인다',pg.J(INSIDE,D)==[],str(pg.J(INSIDE,D))+pg.inner_text('#message')); sp=pg.J(SPILL,'.slot button,.card,.desk-foot'); check(n+' 겹문장 글자가 안 넘친다',sp==[],str(sp))
            pg.tap('#go-room'); pg.wait_for_timeout(200); shot('practice'); check(n+' 오류 없음',not pg.errs,str(pg.errs))
        except Exception as e: check(n,False,str(e).split('\n')[0])
    try:   # 동시 터치
        pg=phone(844,360); pg.tap('#practice'); pg.card('적'); pg.tap('#go-room'); pg.wait_for_timeout(200); W=lambda t:pg.wait_for_timeout(t)
        R=pg.mid('#walk',.8); L=pg.mid('#walk',.2); JP=pg.mid('#jump'); S=pg.mid('#stick',.85,.5); SU=pg.mid('#stick',.5,.1)
        x0=pg.J('hero.x'); pg.touch('touchStart',[(1,*R)]); W(300); check('오른쪽 버튼으로 걷기',pg.J('hero.x')>x0+50)
        pg.touch('touchStart',[(1,*R),(2,*S)]); W(250); check('걸으면서 쏘기',pg.J('hero.walking&&bullets.length>0&&Math.abs(aimAngle())<.2'))
        pg.touch('touchStart',[(1,*R),(2,*S),(3,*JP)]); W(120); check('걸으면서 쏘면서 점프',pg.J('hero.y<600&&hero.walking'))
        pg.touch('touchMove',[(1,*R),(2,*S)]); W(700); n=0
        for _ in range(12): W(60); n+=pg.J('bullets.length+marks.length')
        check('점프 손가락을 떼도 계속 걷고 쏜다',pg.J('hero.walking') and n>0,str(n))
        pg.touch('touchMove',[(1,*L),(2,*SU)]); W(150); a=pg.J('aimAngle()'); check('손가락을 밀면 방향이 바뀐다',pg.J('hero.face')==-1 and abs(a+1.5708)<.2,f'{a:.2f}')
        pg.touch('touchEnd',[]); W(2600); check('다 떼면 멈춘다',pg.J('!hero.walking&&bullets.length===0')); check('뗀 뒤에도 조준은 그대로다',abs(pg.J('aimAngle()')-a)<.01)
        pg.touch('touchStart',[(1,*pg.mid('#roll'))]); W(60); check('구르기 버튼',pg.J('hero.roll>0')); pg.touch('touchEnd',[])
        pg.touch('touchStart',[(1,*pg.mid('#swap'))]); W(60); pg.touch('touchMove',[(1,*pg.mid('#swap',.6))]); W(60); pg.touch('touchEnd',[]); check('바꾸기 버튼은 한 번에 한 번만 바뀐다',pg.J('kit.active')==1)
        pg.touch('touchStart',[(1,*R)]); W(50); pg.touch('touchCancel',[]); W(80); check('터치가 끊겨도 혼자 걷지 않는다',not pg.J('hero.walking'))
        pg.tap('#open-desk'); check('책상 열기 버튼',pg.J('view')=='desk'); check('동시 터치 중 오류 없음',not pg.errs,str(pg.errs))
    except Exception as e: check('동시 터치',False,str(e).split('\n')[0])
    try:   # 세로로 들었을 때
        pg=phone(390,760); shot=lambda k:pg.screenshot(path=f'{OUT}/ph-port-{k}.png'); shot('title'); check('세로 첫 화면이 옆으로 안 넘친다',pg.J('document.documentElement.scrollWidth')<=390)
        pg.tap('#start'); pg.card('적'); shot('desk'); check('세로 책상이 옆으로 안 넘친다',pg.J('document.documentElement.scrollWidth')<=390); sp=pg.J(SPILL,'.slot,.slot button,.card'); check('세로 책상 글자가 안 넘친다',sp==[],str(sp)); pg.wait_for_timeout(150); check('책상의 허수아비가 종이 위에 있다',pg.J("(()=>{const c=$('try'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data; let ink=0; for(let y=0;y<c.height*.6|0;y++) for(let i=c.width*.6|0;i<c.width;i++) if(d[(y*c.width+i)*4]<60) ink++; return ink})()")>300); pg.tap('#go-room'); pg.wait_for_timeout(150); shot('rotate')
        check('세로면 돌려 달라고 알려준다',pg.is_visible('#rotate') and '가로로 돌려 주세요' in pg.inner_text('#rotate').replace('\n',' ')); pg.wait_for_timeout(500); check('돌리는 동안 적이 안 움직인다',pg.J('enemies[0].wait')>.7)
        pg.tap('#turn'); pg.wait_for_timeout(200); shot('turned'); check('회전이 잠겨 있어도 할 수 있다',not pg.is_visible('#rotate') and pg.J(INSIDE,PLAY+['#pause'])==[],str(pg.J(INSIDE,PLAY+['#pause'])))
        r=pg.locator('#walk').bounding_box(); x0=pg.J('hero.x'); pg.touch('touchStart',[(1,r['x']+r['width']/2,r['y']+r['height']*.8)]); pg.wait_for_timeout(300); check('돌린 화면에서 오른쪽 걷기',pg.J('hero.x')>x0+50); pg.touch('touchEnd',[])
        r=pg.locator('#stick').bounding_box(); pg.touch('touchStart',[(1,r['x']+r['width']*.9,r['y']+r['height']/2)]); pg.wait_for_timeout(100); check('돌린 화면에서 위로 조준',abs(pg.J('aimAngle()')+1.5708)<.2); pg.touch('touchEnd',[])
        pg.J('wave=99; enemies.forEach(e=>{e.wait=0;e.gone=true})'); pg.wait_for_function("view==='shelf'"); pg.wait_for_timeout(80); shot('turned-shelf'); check('책장도 같이 돌아간다',pg.J(INSIDE,['#shelf h2','#offers .card:last-child'])==[]); pg.tap('#offers .card'); shot('turned-desk'); check('책상도 같이 돌아간다',pg.J(INSIDE,['#message','#preview','#go-room'])==[])
        pg.tap('#go-room'); pg.set_viewport_size({'width':760,'height':390}); pg.wait_for_timeout(250); check('진짜로 돌리면 보통 가로 화면이 된다',not pg.is_visible('#rotate') and pg.J("getComputedStyle($('play')).transform")=='none' and pg.J(OVER)==[]); check('세로 화면 오류 없음',not pg.errs,str(pg.errs))
    except Exception as e: check('세로 화면',False,str(e).split('\n')[0])
    b.close()
print(f'{total}개 중 {total-fails}개 통과'); sys.exit(fails>0)
