# 실제 브라우저에서 처음부터 끝까지 조작해 보는 검사 (컴퓨터)
import os, sys, pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent; URL=ROOT.joinpath('index.html').as_uri(); OUT=os.environ.get('SHOTS','/tmp'); fails=total=0
def check(name,cond,info=''):
    global fails,total; total+=1; fails+=not cond; print(('PASS ' if cond else 'FAIL ')+name, info if not cond else '')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    cx=b.new_context(viewport={'width':1280,'height':800}); cx.route('**/*',lambda r:r.abort() if 'fonts.g' in r.request.url else r.continue_()); pg=cx.new_page(); pg.set_default_timeout(4000); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    J=pg.evaluate; W=pg.wait_for_timeout; shot=lambda n:pg.screenshot(path=f'{OUT}/pc-{n}.png'); card=lambda c:pg.click(f'#cards [data-card="{c}"]'); slot=lambda s,part='main':pg.click(f'#slots [data-part="{part}"][data-slot="{s}"]')
    msg=lambda:pg.inner_text('#message'); go=lambda:(pg.goto(URL,wait_until='domcontentloaded'),W(200)); slots=lambda:J("[...document.querySelectorAll('#slots [data-slot]')].map(b=>b.dataset.slot).join()")
    def clear(): J('wave=99; enemies.forEach(e=>{e.wait=0;e.gone=true})'); pg.wait_for_function("view!=='play'",timeout=6000)
    go(); check('공지가 처음에 보인다',pg.is_visible('#notice')); shot('title'); pg.click('#close-notice'); go(); check('닫은 공지는 다시 안 보인다',not pg.is_visible('#notice'))
    check('검색에 안 걸리게 막았다',J("document.querySelector('meta[name=robots]').content")=='noindex, nofollow'); check('카톡 미리보기 정보가 있다',J("document.querySelector('meta[property=\"og:image\"]').content").startswith('https://mathgame.texaschess.kr/preview.png') and ROOT.joinpath('preview.png').exists())
    pg.click('#open-settings'); check('컴퓨터 설정에는 조작 안내가 나온다',pg.is_visible('.keys') and not pg.is_visible('#size')); pg.click('[data-set="sound"]'); check('소리를 끈다',J('muted')==True); pg.click('[data-set="sound"]'); pg.click('#close-settings')
    # 이야기와 학과
    check('처음에는 이어하기가 없다',not pg.is_visible('#continue')); pg.click('#start'); check('처음 시작하면 이야기가 나온다',J('view')=='story'); [pg.click('#story-next') for _ in range(3)]; check('이야기 마지막 장면',pg.inner_text('#story-next')=='계속하기'); pg.click('#story-next')
    check('학과를 고른다. 잠긴 학과는 못 고른다',J('view')=='major' and pg.is_enabled('[data-major="국문"]') and pg.is_disabled('[data-major="철학"]')); pg.click('[data-major="국문"]')
    # 책상
    check('목적어가 없으면 이유를 말한다',msg()=="'찌르다'에는 목적어가 필요해요." and pg.is_disabled('#go-room')); check('시작 카드로 채울 수 있는 칸만 보인다',slots()=='주어,부사어,목적어,서술어,어미',slots()); check('다음 방의 적을 알려준다','덧셈 졸병 5' in pg.inner_text('#tip'),pg.inner_text('#tip'))
    card('적'); check('목적어를 넣으면 완성된다',msg()=='별이 곧장 적을 찌른다.' and pg.is_enabled('#go-room')); W(1200); shot('desk')
    slot('서술어'); card('터지다'); check('터지다에는 목적어를 못 쓴다','목적어' in msg() and pg.is_disabled('#go-room'),msg()); card('적'); check('같은 카드를 다시 누르면 빠진다',msg()=='별이 곧장 터진다.',msg()); slot('서술어'); card('찌르다'); card('적'); pg.click('#tab-1'); slot('서술어'); card('터지다'); pg.click('#tab-0'); check('다른 문장이 비면 못 나간다',pg.is_disabled('#go-room') and '문장 2' in pg.inner_text('#preview')); pg.click('#tab-1'); card('터지다'); pg.click('#tab-0')
    pg.click('#leave-desk'); check('하던 판은 이어하기로 남는다',pg.is_visible('#continue')); go(); pg.click('#continue'); check('새로 열어도 이어서 한다',J('view')=='desk' and msg()=='별이 곧장 적을 찌른다.'); pg.click('#go-room'); W(300)
    # 조작
    J('enemies.forEach(e=>e.wait=99)'); r=pg.locator('#room').bounding_box(); M=lambda x,y:pg.mouse.move(r['x']+x/1280*r['width'],r['y']+y/720*r['height'])
    x0=J('hero.x'); pg.keyboard.down('d'); W(400); pg.keyboard.up('d'); x1=J('hero.x'); check('D로 걷기',x1>x0+70)
    J("dispatchEvent(new KeyboardEvent('keydown',{key:'Process',code:'KeyA'}))"); W(200); J("dispatchEvent(new KeyboardEvent('keyup',{key:'Process',code:'KeyA'}))"); check('한글 입력 상태에서도 걷기',J('hero.x')<x1-30)
    pg.keyboard.down('Space'); W(200); check('점프',J('hero.y')<560); pg.keyboard.up('Space'); W(700); pg.keyboard.press('Shift',delay=50); check('구르기',J('hero.roll')>0); W(700)
    pg.keyboard.press('q'); check('Q로 문장 바꾸기','파도가' in pg.inner_text('#now') and '별이' in pg.inner_text('#next')); pg.keyboard.press('q')
    pg.keyboard.press('Escape'); y=J('hero.x'); pg.keyboard.down('d'); W(200); pg.keyboard.up('d'); check('멈추면 안 움직인다',pg.is_visible('#paused') and J('hero.x')==y); shot('pause'); pg.click('#resume'); check('계속하기',not pg.is_visible('#paused'))
    pg.keyboard.press('Escape'); pg.click('#retry'); check('책상부터 다시 하기',J('view')=='desk'); pg.click('#go-room'); W(100)
    # 싸움
    J("enemies=[Object.assign(newEnemy('plus',hero.x+320),{wait:0}),Object.assign(newEnemy('abs',1100),{wait:99})]"); M(J('hero.x')+320,565); pg.mouse.down(); W(1000); check('맞히면 체력이 준다',J('enemies[0].hp')<40); check('가장 센 문장이 기록된다',J('run.best?.damage')==15); W(1700); pg.mouse.up(); check('덧셈 졸병이 전과한다',J('enemies[0].gone')); hp=J('hero.hp')
    J("hero.safe=0; enemies[0]=Object.assign(newEnemy('plus',hero.x+10),{wait:0})"); W(150); check('닿으면 체력 한 칸을 잃는다',J('hero.hp')==hp-20); J('hero.hp=60'); clear(); check('방을 끝내면 책장이 나온다',J('view')=='shelf' and pg.locator('#offers .card').count()==3 and '제곱근' in pg.inner_text('#shelf-foes')); shot('shelf')
    check('책장에서 얼마나 회복하는지 알려준다','30 회복' in pg.inner_text('#shelf-rest'),pg.inner_text('#shelf-rest'))
    new=J("document.querySelector('#offers .card').dataset.card"); pg.click('#offers .card'); check('고른 카드가 생기고 체력을 회복한다',J('kit.owned').count(new)==1 and J('hero.hp')==90 and J('run.stage')==1)
    # 모든 장소: 방마다 들어가서 1초 동안 싸워 본다
    J("run.stage=5; run.done=5; openDesk()"); check('보스 방에서는 안내가 나온다','곡선' in pg.inner_text('#tip') and pg.inner_text('#go-room')=='교수에게 가기'); pg.click('#go-room'); W(300); clear(); check('교수를 이기면 다음 장소에 도착한다',J('view')=='arrive' and '물리관' in pg.inner_text('#arrive-title') and '피동' in pg.inner_text('#gifts')); shot('arrive'); check('도착한 관은 그때의 카드와 함께 열린다',J("load('doors',{})[1].owned.includes('피동') && load('doors',{})[1].sentences.length===2")); pg.click('#arrive-go'); check('받은 카드로 새 칸이 열린다','태' in slots(),slots())
    check('물리관에 도착하면 문장 2가 피동문으로 준비된다',msg()=='적이 별에 곧장 찔린다.' and J('kit.active')==1 and '문장 2' in pg.text_content('#gifts-title'),msg())
    card('피동'); check('피동을 빼면 능동문이 된다',msg()=='별이 곧장 적을 찌른다.',msg()); pg.click('#go-room'); check('둘 다 안 통하면 들어가기 전에 알려준다',J('view')=='desk' and '피동문' in pg.inner_text('#preview') and pg.inner_text('#go-room')=='그래도 가기'); shot('desk-warn')
    pg.click('#go-room'); check('그래도 가겠다고 하면 들어간다',J('view')=='play'); pg.keyboard.press('Escape'); pg.click('#retry'); check('다시 앉으면 경고가 처음부터 나온다',pg.inner_text('#go-room')=='1번 방으로'); pg.click('#tab-0')
    slot('태'); card('피동'); check('피동문으로 바뀐다',msg()=='적이 별에 곧장 찔린다.' and '피동문' in pg.inner_text('#note'),msg()); W(1300); shot('desk-passive'); pg.click('#go-room'); J("enemies=[Object.assign(newEnemy('mirror',hero.x+400),{wait:0})]"); M(J('hero.x')+400,560); pg.mouse.down(); W(700); check('피동문은 반작용 졸병에게 통한다',J('enemies[0].hp')<36); pg.mouse.up(); shot('passive')
    for i in range(31): J(f'run.stage={i}; hero.hp=100; enterRoom()'); W(60 if i%6 else 200); J('mouse.down=true; for(let i=0;i<240&&view==="play";i++){hero.hp=100;update(1/60)}; if(view==="play"){drawRoom(1);showHud()}; mouse.down=false')
    check('31개 방이 모두 오류 없이 돌아간다',not errs,str(errs[:2]))
    # 학과 특기와 독립어
    for major,ready in [('철학',True),('사학',True)]: J(f"run.major='{major}'; run.stage=6; run.lastBest=sentence(clause({{주어:'별',서술어:'터지다'}})); kit.sentences[0]={{...kit.sentences[0],call:'쉿'}}; kit.active=0; enterRoom()"); check(f'{major}과 특기 버튼이 보인다',pg.is_visible('#pc-skill') and pg.is_enabled('#pc-skill') and pg.inner_text('#pc-call')=='쉿 (R)'); W(1000); pg.keyboard.press('f'); W(60); check(f'{major}과 특기는 방마다 한 번',pg.is_disabled('#pc-skill') and J("enemies[0].frozen>1||bullets.length>0"))
    pg.keyboard.press('r'); W(50); check('R로 독립어를 외친다',J('room.hush>3') and pg.is_disabled('#pc-call')); shot('special')
    J("run.major='외국어'; run.translated=false; openDesk()"); pg.click('#translate'); shot('translate'); n=J('kit.owned.length'); pg.click('#cards [data-card="별"]'); check('외국어학과는 카드를 번역한다',J('kit.owned.length')==n and not J("kit.owned.includes('별')") and not pg.is_visible('#translate'))
    # 끝까지 이기기
    J("run.major='국문'; run.stage=30; run.done=30; run.best={sentence:nowSentence(),damage:50}; openDesk()"); check('학장실에서는 학장님이라고 부른다','학장님' in msg(),msg()); pg.click('#go-room'); W(300); clear(); check('학장을 이기면 결말이 나온다',J('view')=='story'); [pg.click('#story-next') for _ in range(3)]; check('결말 뒤에 결과가 나온다',J('view')=='result' and '글자가 돌아왔어요' in pg.inner_text('#result-title')); check('원고지를 받고 학과가 열린다',J("load('pages',0)")==31 and '철학과' in pg.inner_text('#pages'),pg.inner_text('#pages')); shot('result'); check('끝난 판은 이어할 수 없다',J("load('run',null)")is None)
    pg.click('#home'); pg.click('#open-book'); pg.click('#sentences button'); W(200); check('문장집의 문장을 그림으로 본다',J("document.querySelector('#picture img').naturalWidth")==1200 and pg.is_visible('#picture a')); shot('book'); pg.click('#close-book')
    # 쓰러지기
    pg.click('#start'); check('두 번째부터는 바로 학과를 고른다',J('view')=='major' and pg.is_enabled('[data-major="철학"]')); pg.click('[data-major="철학"]'); check('열린 관이 있으면 시작할 곳을 고른다',J('view')=='gate' and pg.is_enabled('[data-place="0"]') and pg.is_enabled('[data-place="1"]') and pg.is_disabled('[data-place="2"]') and '물리관을 깨면' in pg.inner_text('[data-place="2"]')); shot('gate'); pg.click('#close-gate'); check('돌아가면 학과를 다시 고른다',J('view')=='major'); pg.click('[data-major="철학"]'); pg.click('[data-place="0"]'); check('수학관은 처음 카드로 시작한다',J('kit.owned.length')==8 and J('run.stage')==0); card('적'); pg.click('#go-room'); W(200); J('hero.hp=5; hero.safe=0; enemies[0]=Object.assign(newEnemy("plus",hero.x),{wait:0})'); W(2400); check('쓰러지면 결과가 나온다',J('view')=='result' and '첫 방에서' in pg.inner_text('#result-text') and not pg.is_visible('#again-here')); pg.click('#again'); check('다시 하면 학과부터 고른다',J('view')=='major'); pg.click('#close-major')
    # 깬 관부터 시작하기
    die=lambda:(J('hero.hp=5; hero.safe=0; enemies[0]=Object.assign(newEnemy("plus",hero.x),{wait:0})'),pg.wait_for_function("view==='result'",timeout=6000)); pages=lambda:J("load('pages',0)")
    pg.click('#start'); pg.click('[data-major="국문"]'); pg.click('[data-place="1"]'); check('물리관의 첫 방부터, 도착했을 때의 카드로 시작한다',J('view')=='desk' and J('run.stage')==6 and J('run.done')==0 and J('hero.hp')==100 and J("JSON.stringify([kit.owned,kit.sentences])===JSON.stringify([load('doors')[1].owned,load('doors')[1].sentences])") and '반작용' in pg.inner_text('#tip')); shot('gate-desk')
    check('피동문이 있으면 경고 없이 들어간다',J('kit.sentences.some(passesMirror)')); pg.click('#go-room'); W(100); check('방 이름이 맞다',pg.inner_text('#place')=='물리관 1/5'); clear(); pg.click('#offers .card'); n=J('kit.owned.length'); check('새로 고른 카드는 저장해 둔 카드에 안 섞인다',J("load('doors')[1].owned.length")==n-1); a=pages(); pg.click('#go-room'); W(100); die(); check('원고지는 이번 판에 통과한 방만큼만 받는다',pages()==a+1,str((a,pages()))); shot('result-here')
    check('쓰러지면 그 관부터 다시 할 수 있다',pg.inner_text('#again-here')=='물리관부터 다시 하기'); pg.click('#again-here'); check('바로 물리관 첫 방으로 간다',J('view')=='desk' and J('run.stage')==6 and J('run.major')=='국문' and J('kit.owned.length')==n-1 and pages()==a+1); pg.click('#leave-desk')
    J("save('doors',{1:{owned:[...START_CARDS,'피동','사동'],sentences:[sentence(clause({주어:'별',부사어:'곧장',서술어:'찌르다',목적어:'적'})),firstSentences()[1]]}})"); pg.click('#start'); pg.click('[data-major="국문"]'); pg.click('[data-place="1"]'); check('예전에 열어 둔 물리관에서 시작해도 피동문이 준비된다',msg()=='적이 별에 곧장 찔린다.' and J('kit.active')==1,msg()); pg.click('#leave-desk')
    J("save('doors',{}); run.stage=13; kit.owned.push('-지만'); keepRun()"); go(); pg.click('#continue'); check('예전에 하던 판을 이어서 하면 그 관이 열린다',J("Object.keys(load('doors')).join()")=='2'); J("kit.owned.push('칼날'); keepRun()"); go(); pg.click('#continue'); check('이미 열린 관은 이어서 해도 안 바뀐다',not J("load('doors')[2].owned.includes('칼날')")); pg.click('#leave-desk')
    # 연습하기: 모든 카드
    pg.click('#practice'); check('연습에는 모든 카드가 있다',J('kit.owned.length')==51); slot('목적어'); card('적'); slot('link'); card('-고'); check('앞 절 칸이 생긴다',pg.locator('#slots .row').count()==3 and '앞 절' in msg(),msg()); card('파도'); card('터지다'); check('두 문장이 이어진다',msg()=='파도가 터지고 별이 곧장 적을 찌른다.',msg()); shot('desk-link')
    check('컴퓨터 화면에 카드와 버튼이 다 보인다',J("$('go-room').getBoundingClientRect().bottom<=innerHeight && $('cards').getBoundingClientRect().bottom<=document.querySelector('.desk-foot').getBoundingClientRect().top+1"),J("[$('cards').getBoundingClientRect().bottom,document.querySelector('.desk-foot').getBoundingClientRect().top]"))
    slot('link'); card('-기'); check('명사절에서는 서술어가 정해진다',msg()=='별이 파도가 터지기를 기다린다.',msg()); slot('link'); card('-다고'); W(1800); check('인용절은 허수아비 옆에 친구를 세운다',J('trial.helpers.length')==1); shot('desk-quote'); pg.click('#go-room'); W(200); M(1130,560); pg.mouse.down(); W(300); pg.mouse.up(); W(1500); check('시험장에서도 친구가 대신 쏜다',J('helpers.length')>=1); shot('practice'); check('시험장에서는 안 다친다',J('hero.hp')==100); pg.keyboard.press('e'); check('E로 책상 열기',J('view')=='desk'); pg.keyboard.press('e'); check('E로 돌아가기',J('view')=='play'); pg.click('#open-desk'); pg.click('#leave-desk'); pg.click('#practice'); check('연습 문장이 남아 있다','말한다' in msg(),msg()); pg.click('#leave-desk')
    # 온갖 문장을 실제로 쏴 본다
    bad=J('''()=>{ const of=k=>CARDS.filter(c=>c.kind===k).map(c=>c.id), bad=[], pick=a=>a[Math.floor(Math.random()*a.length)], maybe=a=>Math.random()<.5?pick(a):null; startPractice(); let good=0;
      const make=()=>{ const v=pick(of('서술어')), c={관형어:maybe(of('관형어')),주어:pick(of('명사')),부사어:maybe(of('부사어')),서술어:v,태:maybe(of('태'))}; for(const p of VERBS[v].needs) c[p]=p==='목적어'?pick(of('목적어')):pick(of('명사')); return clause(c); };
      while(good<2500){ const s={main:make(),first:make(),link:maybe(of('겹문장')),ending:pick(of('종결 어미')),tense:maybe(of('시제')),call:null}; if(checkSentence(s).length) continue; good++; room={...PRACTICE,level:0};
        const e=['plus','root','abs','mirror','flask','cell','layer','gravity','gene','dean'].map((t,i)=>newEnemy(t,380+i*85)), shots=[{x:500,y:560,vx:0,vy:0,alive:true}], h={...newHero(),x:200}, aim={angle:0,x:600,y:560}, my={power:h.power,enemies:e,before:s}; let bs=newVolley(s,200,560,aim,Math.random,my), help=s.link==='-다고'?[newHelper(s,200,560)]:[];
        for(let i=0;i<330&&(bs.length||help.length);i++){ for(const f of help) bs.push(...stepHelper(f,1/30,e,room,Math.random,my)); help=help.filter(f=>f.left>0); for(const b of [...bs]){ stepBullet(b,1/30,room,aim); for(const r of strike(b,e,shots,room)) if(!Number.isFinite(r.damage)) bad.push('숫자 '+sentenceText(s)); if(b.drops) bs.push(...b.drops.splice(0)); } bs=bs.filter(b=>b.alive); stepEnemies(e,h,1/30,room,shots,Math.random); moveShots(shots,1/30,room); hurtHero(h,e,shots,room); }
        if(bs.length) bad.push('안 끝남 '+sentenceText(s)); if(e.some(x=>!Number.isFinite(x.hp)||!Number.isFinite(x.x)||!Number.isFinite(x.y))||!Number.isFinite(h.hp)) bad.push('적 '+sentenceText(s)); if(bad.length>5) break; } return bad.slice(0,6); }''')
    check('무작위 문장 2500개가 오류 없이 날아간다',bad==[],str(bad)); check('오류 없음',not errs,str(errs[:3])); go()
    for w,h in [(360,740),(700,860),(1024,600)]:
        pg.set_viewport_size({'width':w,'height':h}); over=[]
        for v in ['title','story','major','gate','desk','shelf','arrive','result','book','settings','play']:
            J(f"""()=>{{ if(!kit) startPractice(); if('{v}'==='shelf') $('offers').innerHTML=CARDS.slice(0,3).map(c=>`<button class="card"><span>${{c.kind}}</span><b>${{c.id}}</b><span>${{c.info}}</span></button>`).join(''); if('{v}'==='major') return openMajors(); if('{v}'==='story') return tellStory('intro',()=>{{}}); show('{v}'); }}"""); W(60)
            if J('document.documentElement.scrollWidth')>w: over.append(v)
        check(f'{w}px에서 옆으로 안 넘친다',over==[],str(over))
    b.close()
print(f'{total}개 중 {total-fails}개 통과'); sys.exit(fails>0)
