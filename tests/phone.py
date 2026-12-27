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
        pg.begin=lambda:(pg.tap('#start'), pg.is_visible('#story-skip') and pg.tap('#story-skip'), pg.tap('[data-major="국문"]')); pg.mid=mid; pg.card=lambda c:pg.tap(f'#cards [data-card="{c}"]'); pg.slot=lambda s,part='main':pg.tap(f'#slots [data-part="{part}"][data-slot="{s}"]'); return pg
    for w,h in [(844,390),(844,340),(915,360),(800,312),(740,300),(667,331)]:
        n=f'{w}x{h}'
        try:
            pg=phone(w,h); shot=lambda k:pg.screenshot(path=f'{OUT}/ph-{n}-{k}.png'); shot('title')
            check(n+' 첫 화면이 다 보인다',pg.J(INSIDE,['h1','.lead','#start','#practice','#open-book','#open-settings','#notice','#close-notice'])==[] and pg.J('document.documentElement.scrollHeight<=innerHeight+1'),str(pg.J(INSIDE,['h1','.lead','#start','#practice','#open-book','#open-settings','#notice'])))
            pg.begin(); pg.card('적'); pg.wait_for_timeout(60); shot('desk'); D=['#message','#preview','#go-room','#tab-0','#leave-desk','#slots [data-slot="어미"]','#slots [data-slot="주어"]']
            check(n+' 책상이 다 보인다',pg.J(INSIDE,D)==[],str(pg.J(INSIDE,D))); sp=pg.J(SPILL,'.slot button,.card,#desk .strip,.desk-foot'); check(n+' 책상 글자가 안 넘친다',sp==[],str(sp))
            pg.tap('#go-room'); pg.wait_for_timeout(1300); shot('play'); check(n+' 방 이름이 한 줄이다',pg.J("$('place').getBoundingClientRect().height")<24)
            check(n+' 버튼이 화면 안에 있다',pg.J(INSIDE,PLAY+['#pause'])==[],str(pg.J(INSIDE,PLAY+['#pause']))); check(n+' 버튼이 게임 화면을 안 가린다',pg.J(OVER)==[],str(pg.J(OVER))); check(n+' 버튼끼리 안 겹친다',pg.J(CROSS)==[],str(pg.J(CROSS)))
            pg.J("$('place').textContent='적분 교수의 방'"); check(n+' 긴 방 이름도 안 겹친다',pg.J(CROSS)==[],str(pg.J(CROSS)))
            pg.tap('#pause'); shot('pause'); check(n+' 멈춤 화면이 다 보인다',pg.J(INSIDE,['#paused h2','#resume','#retry','#pause-settings','#quit'])==[]); pg.tap('#resume')
            pg.J('wave=99; enemies.forEach(e=>{e.wait=0;e.gone=true})'); pg.wait_for_function("view==='shelf'"); shot('shelf'); check(n+' 책장이 다 보인다',pg.J(INSIDE,['#shelf h2','#offers .card:last-child'])==[] and pg.J(SPILL,'#offers .card')==[],str(pg.J(SPILL,'#offers .card'))); pg.tap('#offers .card')
            pg.J("run.best={sentence:nowSentence(),damage:15}; showResult(true)"); shot('result'); check(n+' 결과가 다 보인다',pg.J(INSIDE,['#result-title','#best','#pages','#again','#home'])==[],str(pg.J(INSIDE,['#result-title','#best','#pages','#again','#home'])))
            pg.J("tellStory('intro',()=>{})"); pg.wait_for_timeout(80); shot('story'); check(n+' 이야기가 다 보인다',pg.J(INSIDE,['#scene','#story-text','#story-next','#story-skip'])==[],str(pg.J(INSIDE,['#scene','#story-text','#story-next','#story-skip'])))
            pg.J("save('pages',30); openMajors()"); shot('major'); check(n+' 학과가 다 보인다',pg.J(INSIDE,['#major h2','#majors .card:last-child'])==[] and pg.J(SPILL,'#majors .card')==[],str(pg.J(SPILL,'#majors .card'))); pg.tap('[data-major="외국어"]')
            pg.J("run.stage=17; kit.owned=CARDS.map(c=>c.id).filter(i=>!['그림자','칼날'].includes(i)); arrive()"); shot('arrive'); check(n+' 도착 화면을 볼 수 있다',pg.J("$('arrive-go').getBoundingClientRect().bottom<=innerHeight+1||$('arrive').scrollHeight>$('arrive').clientHeight||document.documentElement.scrollHeight>innerHeight")); pg.tap('#arrive-go'); shot('desk3')
            pg.J("kit.sentences[0]={...kit.sentences[0],call:'얘들아',link:'-지만',tense:'-겠-',first:clause({관형어:'거대한',주어:'고양이',부사어:'출렁출렁',서술어:'빛나다'}),main:clause({관형어:'수많은',주어:'파도',부사어:'빙글빙글',목적어:'방패',서술어:'얼리다',태:'피동'})}; showDesk()"); shot('desk4'); sp=pg.J(SPILL,'.slot button,.card,.desk-foot,.tabs button'); check(n+' 칸이 많은 책상도 글자가 안 넘친다',sp==[],str(sp)); t=pg.J("(()=>{const s=document.querySelector('#desk .strip'); s.scrollTop=0; const p=s.getBoundingClientRect(), r=document.querySelector('.row').getBoundingClientRect(), m=$('message').getBoundingClientRect(); return [Math.round(r.top-p.top), Math.round(p.bottom-m.bottom)]})()"); check(n+' 칸이 많아도 첫 줄이 안 잘린다',t[0]>=0,str(t)); check(n+' 칸이 많아도 완성된 문장이 보인다',t[1]>=0,str(t)); check(n+' 칸이 많아도 가기 버튼이 보인다',pg.J(INSIDE,['#go-room','#tab-0','#translate'])==[],str(pg.J(INSIDE,['#go-room','#tab-0','#translate'])))
            pg.J("run.major='철학'; run.stage=12; kit.active=0; enterRoom()"); pg.wait_for_timeout(1100); shot('play2'); check(n+' 특기와 독립어 버튼이 안 겹친다',pg.J(CROSS.replace("'#swap',","'#swap','#skill','#call',"))==[],str(pg.J(CROSS.replace("'#swap',","'#swap','#skill','#call',")))); pg.tap('#skill'); check(n+' 특기 버튼이 된다',pg.J('used.skill&&enemies[0].frozen>0')); pg.tap('#call'); check(n+' 독립어 버튼이 된다',pg.J('used.call')); pg.tap('#pause'); pg.tap('#quit')
            pg.J("run.stage=18; run.best={sentence:nowSentence(),damage:15}; showResult(false)"); shot('result2'); G=['#result-title','#best','#pages','#again-here','#again','#home']; check(n+' 다시 하기 버튼 셋이 다 보인다',pg.J(INSIDE,G)==[] and pg.J(SPILL,'#result button')==[],str(pg.J(INSIDE,G)))
            pg.tap('#again'); pg.tap('[data-major="국문"]'); shot('gate'); G=['#gate h2','#close-gate','#gates .card:first-child','#gates .card:last-child']; check(n+' 시작할 곳이 다 보인다',pg.J(INSIDE,G)==[] and pg.J(SPILL,'#gates .card')==[],str(pg.J(INSIDE,G)+pg.J(SPILL,'#gates .card'))); pg.tap('[data-place="3"]'); check(n+' 생명과학관부터 시작한다',pg.J('run.stage')==18); pg.tap('#leave-desk')
            pg.tap('#practice'); pg.card('적'); pg.slot('link'); pg.card('-는'); pg.card('파도'); pg.card('터지다'); pg.slot('관형어'); pg.card('거대한'); pg.slot('서술어'); shot('link')
            check(n+' 겹문장 책상도 다 보인다',pg.J(INSIDE,D)==[],str(pg.J(INSIDE,D))+pg.inner_text('#message')); sp=pg.J(SPILL,'.slot button,.card,.desk-foot'); check(n+' 겹문장 글자가 안 넘친다',sp==[],str(sp))
            pg.tap('#go-room'); pg.wait_for_timeout(200); shot('practice'); check(n+' 오류 없음',not pg.errs,str(pg.errs))
        except Exception as e: check(n,False,str(e).split('\n')[0])
    try:   # 새 조작: 화면 반쪽 어디든 스틱, 조준 도움
        pg=phone(844,360); pg.tap('#practice'); pg.card('적'); pg.tap('#go-room'); pg.wait_for_timeout(200); W=lambda t:pg.wait_for_timeout(t); J=pg.J
        C=pg.mid('#walk'); JP=pg.mid('#jump'); A=(500,200)   # A는 게임 화면 위의 아무 곳
        x0=J('hero.x'); pg.touch('touchStart',[(1,C[0]+30,C[1])]); W(300); check('스틱 오른쪽을 누르면 바로 걷는다',J('hero.x')>x0+50); pg.touch('touchEnd',[]); W(60); check('떼면 멈춘다',not J('hero.walking'))
        x0=J('hero.x'); pg.touch('touchStart',[(1,250,150)]); W(40); check('빈 곳에 손가락을 대면 스틱이 그 자리로 온다',abs(pg.mid('#walk')[0]-250)<3); pg.touch('touchMove',[(1,280,150)]); W(300); check('빈 곳을 끌어도 걷는다',J('hero.x')>x0+50)
        pg.touch('touchMove',[(1,275,95)]); W(120); check('위로 밀면 걸으면서 점프한다',J('hero.y')<600 and J('hero.walking')); pg.touch('touchMove',[(1,190,110)]); W(900)
        pg.touch('touchMove',[(1,190,175)]); W(80); check('아래로 밀면 구른다',J('hero.roll>0')); pg.touch('touchEnd',[]); W(700); check('떼면 스틱이 제자리로 돌아간다',abs(pg.mid('#walk')[0]-C[0])<2)
        x0=J('hero.x'); pg.touch('touchStart',[(1,250,150)]); pg.touch('touchMove',[(1,400,150)]); W(80); pg.touch('touchMove',[(1,330,150)]); W(80); check('멀리 갔다가 조금만 되돌려도 돌아선다',J('keys.left')); pg.touch('touchEnd',[])
        J("hero.x=1000; hero.y=610; bullets=[]"); W(100); pg.touch('touchStart',[(2,*A)]); W(250); check('오른쪽을 누르기만 해도 적을 겨누고 쏜다',J('bullets.length+marks.length>0') and J("(()=>{const f=penAt(),a=aimAngle();return enemies.some(e=>Math.abs(Math.atan2(e.y-e.h/2-f.y,e.x-f.x)-a)<.05)})()"),str(J('aimAngle()')))
        pg.touch('touchMove',[(2,A[0]-40,A[1]-2)]); W(150); check('끌면 그쪽을 겨눈다',abs(abs(J('aimAngle()'))-3.1416)<.2,str(J('aimAngle()')))
        pg.touch('touchStart',[(2,A[0]-40,A[1]-2),(1,C[0]+30,C[1])]); W(120); pg.touch('touchStart',[(2,A[0]-40,A[1]-2),(1,C[0]+30,C[1]),(3,*JP)]); W(150); check('걸으면서 쏘면서 점프 버튼',J('hero.y<600&&hero.walking&&mouse.down')); pg.touch('touchEnd',[(3,*JP)]); W(200); check('점프를 떼도 계속 걷고 쏜다',J('hero.walking&&mouse.down&&!keys.jump'),J('JSON.stringify([keys,mouse.down,hero.walking,pressed])')); pg.touch('touchEnd',[]); W(80); check('다 떼면 멈춘다',J('!hero.walking&&!mouse.down'))
        pg.touch('touchStart',[(1,*pg.mid('#roll'))]); W(60); check('구르기 버튼',J('hero.roll>0')); pg.touch('touchEnd',[]); a=J('kit.active')
        pg.touch('touchStart',[(1,*pg.mid('#swap'))]); W(60); pg.touch('touchMove',[(1,*pg.mid('#swap',.6))]); W(60); pg.touch('touchEnd',[]); check('바꾸기 버튼은 한 번에 한 번만 바뀐다',J('kit.active')==1-a)
        pg.touch('touchStart',[(1,C[0]+30,C[1])]); W(50); pg.touch('touchCancel',[]); W(80); check('터치가 끊겨도 혼자 걷지 않는다',not J('hero.walking'))
        pg.tap('#open-desk'); check('책상 열기 버튼',J('view')=='desk'); pg.tap('#leave-desk')
        # 설정
        pg.tap('#open-settings'); W(60); pg.screenshot(path=f'{OUT}/ph-settings.png'); check('설정이 옆으로 안 넘친다',J("document.documentElement.scrollWidth<=innerWidth")); J("$('size').value=1.4; $('size').oninput()"); J("$('size').value=1.3; $('size').oninput()")
        pg.tap('[data-set="flick"]'); check('스틱 점프를 끌 수 있다',J('settings.flick')==False and pg.inner_text('[data-set="flick"]')=='꺼짐'); pg.tap('[data-set="flick"]')
        pg.tap('#open-arrange'); W(200); pg.screenshot(path=f'{OUT}/ph-arrange.png'); m=pg.mid('#jump'); pg.touch('touchStart',[(1,*m)]); pg.touch('touchMove',[(1,m[0]-150,m[1]-30)]); W(60); pg.touch('touchEnd',[]); n=pg.mid('#jump'); check('버튼을 끌어서 옮긴다',abs(n[0]-(m[0]-150))<4 and abs(n[1]-(m[1]-30))<4,str((m,n))); check('옮기는 동안 점프하지 않는다',not J('keys.jump'))
        pg.tap('#arrange-done'); check('다 옮기면 설정으로 돌아온다',J('view')=='settings'); pg.goto(URL,wait_until='domcontentloaded'); W(200); check('다음에 들어와도 자리와 크기를 기억한다',J('settings.size')==1.3 and abs(J('spots.jump.x')-n[0])<4)
        pg.begin(); pg.card('적'); pg.tap('#go-room'); W(150); pg.tap('#pause'); pg.tap('#pause-settings'); pg.tap('#open-arrange'); pg.tap('#arrange-reset'); check('처음 자리로 되돌린다',abs(pg.mid('#jump')[0]-n[0])>50); pg.tap('#arrange-done'); pg.tap('#close-settings'); check('멈춘 게임으로 돌아온다',J('view')=='play' and J('paused') and pg.is_visible('#paused')); pg.tap('#resume'); W(100); check('계속할 수 있다',not J('paused')); check('새 조작 중 오류 없음',not pg.errs,str(pg.errs))
    except Exception as e: check('새 조작',False,str(e).split('\n')[0]+str(pg.errs))
    try:   # 세로로 들었을 때
        pg=phone(390,760); shot=lambda k:pg.screenshot(path=f'{OUT}/ph-port-{k}.png'); shot('title'); check('세로 첫 화면이 옆으로 안 넘친다',pg.J('document.documentElement.scrollWidth')<=390)
        pg.begin(); pg.card('적'); shot('desk'); check('세로 책상이 옆으로 안 넘친다',pg.J('document.documentElement.scrollWidth')<=390); sp=pg.J(SPILL,'.slot,.slot button,.card'); check('세로 책상 글자가 안 넘친다',sp==[],str(sp)); pg.wait_for_timeout(150); check('책상의 허수아비가 종이 위에 있다',pg.J("(()=>{const c=$('try'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data; let ink=0; for(let y=0;y<c.height*.6|0;y++) for(let i=c.width*.6|0;i<c.width;i++) if(d[(y*c.width+i)*4]<60) ink++; return ink})()")>300); pg.tap('#go-room'); pg.wait_for_timeout(150); shot('rotate')
        check('세로면 돌려 달라고 알려준다',pg.is_visible('#rotate') and '가로로 돌려 주세요' in pg.inner_text('#rotate').replace('\n',' ')); pg.wait_for_timeout(500); check('돌리는 동안 적이 안 움직인다',pg.J('enemies[0].wait')>.7)
        pg.tap('#turn'); pg.wait_for_timeout(200); shot('turned'); check('회전이 잠겨 있어도 할 수 있다',not pg.is_visible('#rotate') and pg.J(INSIDE,PLAY+['#pause'])==[],str(pg.J(INSIDE,PLAY+['#pause'])))
        r=pg.locator('#walk').bounding_box(); x0=pg.J('hero.x'); pg.touch('touchStart',[(1,r['x']+r['width']/2,r['y']+r['height']*.8)]); pg.wait_for_timeout(300); check('돌린 화면에서 오른쪽 걷기',pg.J('hero.x')>x0+50); pg.touch('touchEnd',[])
        r=pg.locator('#stick').bounding_box(); pg.touch('touchStart',[(1,r['x']+r['width']*.9,r['y']+r['height']/2)]); pg.wait_for_timeout(100); check('돌린 화면에서 위로 조준',abs(pg.J('aimAngle()')+1.5708)<.2); pg.touch('touchEnd',[])
        pg.J('wave=99; enemies.forEach(e=>{e.wait=0;e.gone=true})'); pg.wait_for_function("view==='shelf'"); pg.wait_for_timeout(80); shot('turned-shelf'); check('책장도 같이 돌아간다',pg.J(INSIDE,['#shelf h2','#offers .card:last-child'])==[]); pg.tap('#offers .card'); shot('turned-desk'); check('책상도 같이 돌아간다',pg.J(INSIDE,['#message','#preview','#go-room'])==[])
        pg.tap('#go-room'); pg.set_viewport_size({'width':760,'height':390}); pg.wait_for_timeout(250); check('진짜로 돌리면 보통 가로 화면이 된다',not pg.is_visible('#rotate') and pg.J("getComputedStyle($('play')).transform")=='none' and pg.J(OVER)==[]); check('세로 화면 오류 없음',not pg.errs,str(pg.errs))
    except Exception as e: check('세로 화면',False,str(e).split('\n')[0])
    b.close()
print(f'{total}개 중 {total-fails}개 통과'); sys.exit(fails>0)
