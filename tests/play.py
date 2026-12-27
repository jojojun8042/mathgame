# 실제 브라우저에서 처음부터 끝까지 조작해 보는 검사 (컴퓨터)
import os, sys, pathlib
from playwright.sync_api import sync_playwright
URL=pathlib.Path(__file__).resolve().parent.parent.joinpath('index.html').as_uri(); OUT=os.environ.get('SHOTS','/tmp'); fails=total=0
def check(name,cond,info=''):
    global fails,total; total+=1; fails+=not cond; print(('PASS ' if cond else 'FAIL ')+name, info if not cond else '')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    cx=b.new_context(viewport={'width':1280,'height':800}); cx.route('**/*',lambda r:r.abort() if 'fonts.g' in r.request.url else r.continue_()); pg=cx.new_page(); pg.set_default_timeout(4000); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    J=pg.evaluate; shot=lambda n:pg.screenshot(path=f'{OUT}/pc-{n}.png'); card=lambda c:pg.click(f'#cards [data-card="{c}"]'); slot=lambda s,part='main':pg.click(f'#slots [data-part="{part}"][data-slot="{s}"]')
    msg=lambda:pg.inner_text('#message'); go=lambda:(pg.goto(URL,wait_until='domcontentloaded'),pg.wait_for_timeout(200))
    go(); check('공지가 처음에 보인다',pg.is_visible('#notice')); shot('title')
    pg.click('#close-notice'); go(); check('닫은 공지는 다시 안 보인다',not pg.is_visible('#notice')); check('카톡 미리보기 정보가 있다',J("document.querySelector('meta[property=\"og:image\"]').content").startswith('https://mathgame.texaschess.kr/preview.png') and pathlib.Path(__file__).resolve().parent.parent.joinpath('preview.png').exists()); pg.click('#open-settings'); check('컴퓨터 설정에는 조작 안내가 나온다',pg.is_visible('.keys') and not pg.is_visible('#size')); shot('settings'); pg.click('[data-set="sound"]'); check('소리를 끈다',J('muted')==True); pg.click('[data-set="sound"]'); pg.click('#close-settings'); check('설정을 닫으면 첫 화면',J('view')=='title'); check('검색에 안 걸리게 막았다',J("document.querySelector('meta[name=robots]').content")=='noindex, nofollow')
    # 책상
    pg.click('#start'); check('목적어가 없으면 이유를 말한다',msg()=="'찌르다'에는 목적어가 필요해요." and pg.is_disabled('#go-room')); check('시작 카드로 채울 수 있는 칸만 보인다',J("[...document.querySelectorAll('#slots [data-slot]')].map(b=>b.dataset.slot).join()")=='주어,부사어,목적어,서술어,어미')
    pg.keyboard.press('e'); check('본편 책상은 E로 못 나간다',J('view')=='desk')
    card('적'); check('목적어를 넣으면 완성된다',msg()=='별이 곧장 적을 찌른다.' and pg.is_enabled('#go-room')); pg.wait_for_timeout(1400); shot('desk')
    slot('서술어'); card('터지다'); check('터지다에는 목적어를 못 쓴다','목적어' in msg() and pg.is_disabled('#go-room'),msg()); card('적'); check('같은 카드를 다시 누르면 빠진다',msg()=='별이 곧장 터진다.',msg())
    slot('서술어'); card('찌르다'); card('적'); pg.click('#tab-1'); check('문장 2로 바꾼다',msg()=='파도가 출렁출렁 터진다.'); slot('서술어'); card('터지다'); pg.click('#tab-0'); check('다른 문장이 비면 못 나간다',pg.is_disabled('#go-room') and '문장 2' in pg.inner_text('#preview')); pg.click('#tab-1'); card('터지다'); pg.click('#tab-0')
    pg.click('#go-room'); pg.wait_for_timeout(300)
    # 조작
    J('enemies.forEach(e=>e.wait=99)'); r=pg.locator('#room').bounding_box(); M=lambda x,y:pg.mouse.move(r['x']+x/1280*r['width'],r['y']+y/720*r['height'])
    x0=J('hero.x'); pg.keyboard.down('d'); pg.wait_for_timeout(400); pg.keyboard.up('d'); x1=J('hero.x'); check('D로 걷기',x1>x0+70)
    J("dispatchEvent(new KeyboardEvent('keydown',{key:'Process',code:'KeyA'}))"); pg.wait_for_timeout(200); J("dispatchEvent(new KeyboardEvent('keyup',{key:'Process',code:'KeyA'}))"); check('한글 입력 상태에서도 걷기',J('hero.x')<x1-30)
    pg.keyboard.down('Space'); pg.wait_for_timeout(200); check('점프',J('hero.y')<560); pg.keyboard.up('Space'); pg.wait_for_timeout(700)
    pg.keyboard.press('Shift',delay=50); check('구르기',J('hero.roll')>0); pg.wait_for_timeout(700)
    pg.keyboard.press('q'); check('Q로 문장 바꾸기','파도가' in pg.inner_text('#now') and '별이' in pg.inner_text('#next')); pg.keyboard.press('q')
    pg.keyboard.press('Escape'); y=J('hero.x'); pg.keyboard.down('d'); pg.wait_for_timeout(200); pg.keyboard.up('d'); check('멈추면 안 움직인다',pg.is_visible('#paused') and J('hero.x')==y); shot('pause'); pg.click('#resume'); check('계속하기',not pg.is_visible('#paused'))
    # 싸움: 적 하나를 앞에 세워 놓고 마우스로 쏜다
    J("enemies=[Object.assign(newEnemy('plus',hero.x+320),{wait:0}),Object.assign(newEnemy('abs',1100),{wait:99})]"); M(J('hero.x')+320,565); pg.mouse.down(); pg.wait_for_timeout(900); check('맞히면 체력이 준다',J('enemies[0].hp')<40); check('가장 센 문장이 기록된다',J('run.best?.damage')==15)
    pg.wait_for_timeout(1800); pg.mouse.up(); check('덧셈 졸병이 전과한다',J('enemies[0].gone')); hp=J('hero.hp'); shot('fight')
    J("hero.safe=0; enemies[0]=Object.assign(newEnemy('plus',hero.x+10),{wait:0})"); pg.wait_for_timeout(150); check('닿으면 체력 한 칸을 잃는다',J('hero.hp')==hp-20)
    # 방 끝내기와 책장
    J('wave=99; enemies.forEach(e=>{e.wait=0;e.gone=true})'); pg.wait_for_timeout(700); shot('clear'); pg.wait_for_timeout(1600); check('방을 끝내면 책장이 나온다',J('view')=='shelf' and pg.locator('#offers .card').count()==3); shot('shelf')
    J('hero.hp=60'); new=J("document.querySelector('#offers .card').dataset.card"); pg.click('#offers .card'); check('고른 카드가 생기고 체력을 회복한다',J('kit.owned').count(new)==1 and J('hero.hp')==80 and J('run.index')==1); check('2번 방으로 버튼',pg.inner_text('#go-room')=='2번 방으로'); shot('desk2')
    # 모든 방과 교수
    for i in range(1,5): J(f'run.index={i}; enterRoom()'); pg.wait_for_timeout(1200); shot(f'room{i+1}')
    J('run.index=5; run.done=5; enterRoom(); hero.hp=100'); pg.wait_for_timeout(1000)
    for phase in ['draw','fill','shoot']:
        try: pg.wait_for_function(f"enemies[0].phase==='{phase}'",timeout=9000); pg.wait_for_function('shots.length>0',timeout=4000) if phase=='shoot' else pg.wait_for_timeout(500); J('hero.hp=100'); shot('boss-'+phase); check(f'교수: {phase}',True)
        except Exception as e: check(f'교수: {phase}',False,J('enemies[0].phase'))
    J('enemies[0].hp=1; enemies[0].gone=true'); pg.wait_for_timeout(700); shot('win'); pg.wait_for_timeout(1700); check('교수를 이기면 결과가 나온다',J('view')=='result' and '전과했어요' in pg.inner_text('#result-title')); check('원고지를 받는다',J("load('pages',0)")==6 and '6장' in pg.inner_text('#pages'),pg.inner_text('#pages')); check('새 카드가 열린다',"'영원한'" in pg.inner_text('#pages'),pg.inner_text('#pages')); shot('result')
    pg.click('#home'); pg.click('#open-book'); check('문장집에 적힌다','별이 곧장 적을 찌른다.' in pg.inner_text('#sentences')); pg.click('#sentences button'); pg.wait_for_timeout(200); check('그림으로 볼 수 있다',J("document.querySelector('#picture img').naturalWidth")==1200 and pg.is_visible('#picture a')); shot('book')
    # 쓰러지기
    pg.click('#close-book'); pg.click('#start'); card('적'); pg.click('#go-room'); pg.wait_for_timeout(200); J('hero.hp=5; hero.safe=0; enemies[0]=Object.assign(newEnemy("plus",hero.x),{wait:0})'); pg.wait_for_timeout(900); shot('lose'); pg.wait_for_timeout(1500); check('쓰러지면 결과가 나온다',J('view')=='result' and '첫 방에서' in pg.inner_text('#result-text')); pg.click('#again'); check('다시 하면 새 판이다',J('kit.owned.length')==8 and J('hero.hp')==100)
    # 연습하기: 모든 카드와 겹문장
    pg.click('#leave-desk'); pg.click('#practice'); check('연습에는 모든 카드가 있다',J('kit.owned.length')==30); slot('목적어'); card('적'); slot('link'); card('-고'); check('앞 절 칸이 생긴다',pg.locator('#slots .row').count()==2 and '앞 절' in msg(),msg()); card('파도'); card('터지다'); check('두 문장이 이어진다',msg()=='파도가 터지고 별이 곧장 적을 찌른다.',msg()); shot('desk-link')
    slot('link'); card('-는'); check('안은 문장이 된다','파도가 터지는 별이' in msg(),msg()); slot('서술어'); shot('desk-verbs'); check('카드가 많아도 카드와 버튼이 다 보인다',J("$('go-room').getBoundingClientRect().bottom<=innerHeight && $('cards').getBoundingClientRect().bottom<=document.querySelector('.desk-foot').getBoundingClientRect().top"))
    pg.click('#go-room'); pg.wait_for_timeout(300); M(900,240); pg.mouse.down(); pg.wait_for_timeout(1500); shot('practice'); pg.mouse.up(); check('시험장에서는 안 다친다',J('hero.hp')==100); pg.keyboard.press('e'); check('E로 책상 열기',J('view')=='desk'); pg.keyboard.press('e'); check('E로 돌아가기',J('view')=='play')
    pg.click('#open-desk'); pg.click('#leave-desk'); pg.click('#practice'); check('연습 문장이 남아 있다','파도가 터지는 별이' in msg()); pg.click('#leave-desk')
    # 모든 명사 x 부사어 x 서술어를 실제로 쏴 본다
    bad=J('''()=>{ const of=k=>CARDS.filter(c=>c.kind===k).map(c=>c.id), bad=[]; startPractice(); room={...PRACTICE};
      for(const n of of('명사')) for(const a of [null,...of('부사어')]) for(const v of of('서술어')) for(const o of of('목적어')) for(const m of [null,...of('관형어')]) { const c=clause({주어:n,부사어:a,서술어:v,관형어:m}); const need=VERBS[v].needs; if(need.includes('목적어')) c.목적어=o; else if(o!=='적') continue; if(need.includes('보어')) c.보어=n==='별'?'파도':'별'; if(need.includes('필수부사어')) c.필수부사어='별';
        const s=sentence(c); if(checkSentence(s).length){ bad.push('문법 '+sentenceText(s)); continue; }
        const e=[newEnemy('plus',500),newEnemy('root',600),newEnemy('abs',800),newEnemy('boss',1100)], shots=[{x:500,y:560,vx:0,vy:0,alive:true}]; let bs=newVolley(s,200,560,{angle:0,x:600,y:500},Math.random), h={...newHero(),x:200};
        for(let i=0;i<300&&bs.length;i++){ for(const b of bs){ stepBullet(b,1/30,room); for(const r of strike(b,e,shots,room)) if(!Number.isFinite(r.damage)) bad.push('숫자 '+sentenceText(s)); } bs=bs.filter(b=>b.alive); stepEnemies(e,h,1/30,room,shots,Math.random); }
        if(bs.length) bad.push('안 끝남 '+sentenceText(s)); if(e.some(x=>!Number.isFinite(x.hp)||!Number.isFinite(x.x))) bad.push('적 '+sentenceText(s)); } return bad.slice(0,8); }''')
    check('모든 문장이 오류 없이 날아간다',bad==[],str(bad)); check('오류 없음',not errs,str(errs[:3])); go()
    for w,h in [(360,740),(700,860),(1024,600)]:
        pg.set_viewport_size({'width':w,'height':h}); over=[]
        for v in ['title','desk','shelf','result','book','settings','play']:
            J(f"""()=>{{ if(!kit) startPractice(); if('{v}'==='shelf') $('offers').innerHTML=CARDS.slice(0,3).map(c=>`<button class="card"><span>${{c.kind}}</span><b>${{c.id}}</b><span>${{c.info}}</span></button>`).join(''); show('{v}'); }}"""); pg.wait_for_timeout(60)
            if J('document.documentElement.scrollWidth')>w: over.append(v)
        check(f'{w}px에서 옆으로 안 넘친다',over==[],str(over))
    b.close()
print(f'{total}개 중 {total-fails}개 통과'); sys.exit(fails>0)
