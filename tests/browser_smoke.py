"""Optional real-browser regression test against a disposable local server."""
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright, expect


def open_settings(page):
    if not page.locator('#playerSide').is_visible():
        page.click('#roomToggle')


def open_warbands(page):
    page.click('#bands')
    expect(page.locator('#muster')).to_be_visible()


def capture(page, name):
    folder = os.getenv('TRENCH_SCREENSHOTS')
    if folder:
        page.screenshot(path=Path(folder) / (name + '.png'), animations='disabled')


def check_sidebars(browser, url):
    page=browser.new_page(viewport={'width':1280,'height':720})
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('console',lambda msg: errors.append(msg.text) if msg.type in ('error','warning') else None)
    page.goto(url)
    page.wait_for_function('state?.models.length===6')
    print(page.url,page.title(),flush=True)
    assert page.url==url and 'Trench Tabletop' in page.title()
    expect(page.locator('#basics,vite-error-overlay,webpack-dev-server-client-overlay')).to_have_count(0)
    expect(page.locator('#board')).to_be_visible()
    expect(page.locator('#rollRaw')).to_be_hidden()
    expect(page.locator('#log')).to_be_hidden()
    before=page.evaluate('state')
    for handle,panel,direction in [('#resizeDock','.dock',-1)]:
        bar=page.locator(handle)
        rect=bar.bounding_box()
        x,y=rect['x']+4,rect['y']+100
        start=page.locator(panel).bounding_box()['width']
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+direction*64,y,steps=6)
        page.mouse.up()
        assert abs(page.locator(panel).bounding_box()['width']-start-64)<2
        for key,attr in [('End','aria-valuemax'),('Home','aria-valuemin')]:
            bar.press(key)
            assert abs(page.locator(panel).bounding_box()['width']-int(bar.get_attribute(attr)))<1
    assert before==page.evaluate('state')
    capture(page,'layout')
    page.click('#diceTray summary')
    page.fill('#modifier','2')
    page.click('#diceTray summary')
    expect(page.locator('#trayMod')).to_have_text('+2 dice')
    page.click('#battleLog summary')
    page.fill('#note','Test ruling')
    page.click('#noteButton')
    expect(page.locator('#log')).to_contain_text('Test ruling')
    page.click('#diceTray summary')
    expect(page.locator('#modifier')).to_have_value('2')
    page.set_viewport_size(dict(width=1440,height=885))
    page.locator('#resizeDock').press('End')
    capture(page,'expanded')
    page.set_viewport_size(dict(width=901,height=720))
    page.wait_for_function("document.documentElement.scrollWidth<=innerWidth && document.querySelector('.table').clientWidth>=450")
    page.locator('#resizeDock').dblclick()
    assert page.locator('.dock').bounding_box()['width']==232
    expect(page.locator('#resizeRoster')).to_be_hidden()
    page.set_viewport_size(dict(width=390,height=844))
    expect(page.locator('#resizeRoster')).to_be_hidden()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    capture(page,'layout-mobile')
    page.click('#rollRaw')
    expect(page.locator('#doRoll')).to_be_visible()
    page.click('#doRoll')
    page.wait_for_function('state.lastRoll && !state.pending')
    assert not errors,errors
    page.close()


def check_camera(browser, url):
    page = browser.new_page(viewport={'width':1280,'height':720})
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('console',lambda msg: errors.append(msg.text) if msg.type in ('error','warning') else None)
    page.goto(url)
    page.wait_for_function('state?.models.length===6')
    print(page.url, page.title(), flush=True)
    assert page.url==url and 'Trench Tabletop' in page.title()
    expect(page.locator('#board')).to_be_visible()
    expect(page.locator('vite-error-overlay,webpack-dev-server-client-overlay')).to_have_count(0)
    before=page.evaluate('state')
    for width in (1920, 1280):
        page.set_viewport_size(dict(width=width,height=width*9//16))
        page.wait_for_function('''() => {
            const view=$('viewport'), frame=view.parentElement;
            return orbit && viewPitch<90 && view.clientWidth>=frame.clientWidth-1 &&
                Math.abs(cam.k*board.clientWidth-frame.clientHeight)<2;
        }''')
        capture(page, 'battle-'+str(width))
    page.click('#more')
    assert page.evaluate("scale>1 && $('viewport').clientWidth >= $('viewport').parentElement.clientWidth-1")
    page.click('#wide')
    assert page.evaluate('state')==before
    page.click('#fit')
    page.click('#angle')
    before=page.evaluate('state')
    page.keyboard.press('e')
    page.wait_for_function('viewYaw>0 && viewYaw<90 && turnFrame')
    page.wait_for_function('!turnFrame && viewYaw===90')
    page.keyboard.press('q')
    page.keyboard.press('q')
    page.wait_for_function('!turnFrame && viewYaw===270')
    capture(page,'camera-turn')
    page.click('#topView')
    box=page.locator('#board').bounding_box()
    x,y=box['x']+box['width']*.4,box['y']+box['height']*.4
    page.mouse.move(x,y)
    page.mouse.wheel(0,-140)
    page.wait_for_function('scale>1')
    zoom=page.locator('#board').bounding_box()
    assert abs(zoom['x']+.4*zoom['width']-x)<2
    assert abs(zoom['y']+.4*zoom['height']-y)<2
    page.mouse.down()
    page.mouse.move(x-35,y-25,steps=5)
    page.mouse.up()
    moved=page.locator('#board').bounding_box()
    assert abs(moved['x']-zoom['x']+35)<2 and abs(moved['y']-zoom['y']+25)<2
    assert page.evaluate("getComputedStyle($('viewport')).overflow==='hidden'")
    capture(page,'camera-pan')
    page.mouse.wheel(0,140)
    page.wait_for_function('scale===1')
    page.click('#more')
    assert page.evaluate('scale===1.25')
    page.click('#less')
    page.click('#more')
    page.click('#ruler')
    def point(x,y):
        rect=page.locator('#board').bounding_box()
        return rect['x']+rect['width']*x/48,rect['y']+rect['height']*y/48
    rect_before=page.locator('#board').bounding_box()
    page.mouse.move(*point(18,18))
    page.mouse.down()
    page.mouse.move(*point(24,26),steps=8)
    reading=page.locator('#rulerLayer text')
    assert abs(float(reading.text_content()[:-1])-10)<.1
    capture(page,'ruler-live')
    page.mouse.move(*point(30,27),steps=6)
    page.mouse.up()
    assert abs(float(reading.text_content()[:-1])-15)<.1
    assert page.locator('#board').bounding_box()==rect_before
    page.mouse.click(*point(20,20))
    expect(reading).to_have_count(0)
    page.mouse.click(*point(23,24))
    assert abs(float(reading.text_content()[:-1])-5)<.1
    measured=reading.text_content()
    page.keyboard.press('q')
    page.wait_for_function('!turnFrame')
    expect(reading).to_have_text(measured)
    capture(page,'ruler-rotated')
    page.click('#cancel')
    page.click('#topView')
    page.click('#fit')
    expect(page.locator('#rulerLayer')).to_have_count(0)
    page.emulate_media(reduced_motion='reduce')
    page.keyboard.press('e')
    assert page.evaluate('!turnFrame && viewYaw===90')
    page.set_viewport_size({'width':390,'height':844})
    page.click('#fit')
    capture(page,'camera-mobile')
    assert page.evaluate('state')==before
    assert not errors, errors
    page.close()


def check_hotbar(browser, url):
    page=browser.new_page(viewport=dict(width=1280,height=720))
    page.set_default_timeout(7000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    page.wait_for_function('state?.models.length===6')
    def switch():
        before=page.evaluate('[state,selected,menu,tool,yaw,scale,proposal?.command]')
        page.click('#layoutToggle')
        assert before==page.evaluate('[state,selected,menu,tool,yaw,scale,proposal?.command]')
    def click_ground(x,y):
        point=page.evaluate("""([x,y])=>{
            const matrix=($('world')||board).getScreenCTM();
            const pt=new DOMPoint(x,y).matrixTransform(matrix);
            const q=boardPoint({clientX:pt.x,clientY:pt.y,target:board});
            return [pt.x,pt.y,Math.hypot(q.x-x,q.y-y)];
        }""",[x,y])
        assert point[2]<.01,point
        page.mouse.click(*point[:2])
    page.click('[data-model=a1] circle[fill="transparent"]',force=True)
    page.wait_for_function("selected==='a1'")
    width=page.locator('.boardpanel').bounding_box()['width']
    switch()
    capture(page,'hud-selected')
    assert page.locator('.boardpanel').bounding_box()['width']>width+200
    page.click('#activate')
    page.wait_for_function("state.active==='a1'&&!busy")
    for w,h in [(1920,1080),(1024,640),(901,600),(1280,720)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(200)
        assert page.evaluate("""() => {
          const move=$('tabMove'),dash=$('dash');
          if(Math.abs(move.getBoundingClientRect().width-dash.getBoundingClientRect().width)>0.1||move.offsetHeight!==dash.offsetHeight)return false;
          const ids=['layoutToggle','topView','angle','orbit','less','more','fit','wide','bands','undo','ruler','cancel','hudPack','hudTools','hudHide','tabMove','tabShoot','tabFight','tabSpecial','dash','activate'];
          if(document.fullscreenEnabled)ids.push('fullScreen');
          const rects=ids.map(id=>$(id).getBoundingClientRect());
          return document.documentElement.scrollWidth<=innerWidth && rects.every((r,i)=>
            r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&
            rects.slice(i+1).every(b=>r.right<=b.left||r.left>=b.right||r.bottom<=b.top||r.top>=b.bottom));
        }"""), (w,h)
        capture(page,'hotbar-'+str(w))
    page.click('#hudPack')
    page.click('#manualTools > summary')
    expect(page.locator('#place')).to_be_visible()
    capture(page,'hud-pack')
    page.click('#hudTools')
    expect(page.locator('#profile')).to_be_hidden()
    page.click('#diceTray summary')
    expect(page.locator('#rollRaw')).to_be_visible()
    page.click('#roomToggle')
    expect(page.locator('#playerSide')).to_be_visible()
    capture(page,'hud-utilities')
    page.click('#hudTools')
    page.click('#hudHide')
    expect(page.locator('#profile')).to_be_hidden()
    page.click('[data-model=a1] circle[fill="transparent"]',force=True)
    expect(page.locator('#profile')).to_be_visible()
    page.click('#more')
    switch()
    switch()
    page.click('#wide')
    page.click('#tabMove')
    page.click('#walk')
    click_ground(6,7)
    expect(page.locator('#acceptMove')).to_be_enabled()
    switch()
    switch()
    capture(page,'hud-preview')
    page.click('#acceptMove')
    page.wait_for_function("!busy&&me().spent.includes('Move')")
    page.click('#activate')
    page.wait_for_function("!state.active&&!busy")
    page.click('#fit')
    page.click('#ruler')
    click_ground(6,7)
    click_ground(9,11)
    assert abs(float(page.locator('#rulerLayer text').text_content()[:-1])-5)<.2
    page.reload()
    page.wait_for_function("document.body.classList.contains('tactical')")
    switch()
    page.click('[data-model=b1] circle[fill="transparent"]',force=True)
    page.click('#activate')
    page.wait_for_function("state.active==='b1'&&!busy")
    page.click('#activate')
    page.wait_for_function("!state.active&&!busy")
    assert not errors,errors
    page.close()


def check_muster(browser, url):
    page = browser.new_page(viewport={'width':1280,'height':720})
    page.set_default_timeout(10000)
    page.goto(url)
    page.wait_for_function('state?.models.length===6')
    page.click('#roomToggle')
    page.focus('#playerSide')
    page.keyboard.press('Tab')
    expect(page.locator('#muster')).to_be_hidden()
    page.click('#roomToggle')
    page.click('#angle')
    page.keyboard.press('Tab')
    row = page.locator('#muster [data-id=a1]')
    count = page.locator('#muster h3 small').first
    expect(count).to_have_text('3 remaining')
    rev = page.evaluate('state.rev')
    page.keyboard.press('ArrowDown')
    page.keyboard.press('Enter')
    expect(page.locator('#rosterActivate')).to_be_focused()
    page.set_viewport_size(dict(width=390, height=844))
    capture(page, 'roster-phone')
    page.set_viewport_size(dict(width=1280, height=720))
    row.click()
    expect(row.locator('.pick')).to_have_attribute('aria-pressed','true')
    assert page.evaluate('state.rev') == rev
    capture(page, 'roster-selection')
    page.click('#rosterActivate')
    expect(page.locator('#muster')).to_be_hidden()
    page.wait_for_function("state.active==='a1'&&!busy")
    page.click('#activate')
    page.wait_for_function('!state.active&&!busy')
    open_warbands(page)
    expect(count).to_have_text('2 remaining')
    row.click()
    expect(row).to_contain_text('Done')
    expect(page.locator('#rosterActivate')).to_have_count(0)
    page.keyboard.press('Escape')
    assert page.evaluate("cmd({type:'turn'})")
    assert page.evaluate("cmd({type:'status',id:'a1',status:'Out'})")
    open_warbands(page)
    expect(row).to_have_count(0)
    expect(page.locator('[data-model=a1]')).to_have_count(0)
    expect(count).to_have_text('2 remaining')
    assert page.evaluate("cmd({type:'requestUndo',confirm:true})")
    expect(count).to_have_text('3 remaining')
    expect(row).to_contain_text('Ready')
    page.keyboard.press('Tab')
    page.click('[data-model=a1] circle[fill="transparent"]',force=True)
    page.click('#activate')
    page.wait_for_function("state.active==='a1'")
    page.close()

    a, b = [browser.new_page() for _ in range(2)]
    for client, side in [(a,'A'), (b,'B')]:
        client.add_init_script(f"sessionStorage.setItem('trenchSide','{side}')")
        client.goto(url+'-pair')
        client.wait_for_function('state?.models.length===6')
        open_warbands(client)
        client.click('#muster [data-id=b1]')
    expect(a.locator('#rosterActivate')).to_have_count(0)
    assert a.evaluate("inspectedId==='b1'&&!state.active")
    assert not a.evaluate("cmd({type:'activate',id:'b1'})")
    expect(a.locator('#muster')).to_be_visible()
    b.click('#rosterActivate')
    expect(b.locator('#muster')).to_be_hidden()
    expect(a.locator('#muster .current')).to_contain_text('B1')
    assert a.evaluate('state') == b.evaluate('state')
    a.keyboard.press('Escape')
    expect(a.locator('#inspection')).to_be_visible()
    b.click('#activate')
    for client in (a,b):
        client.wait_for_function("state.models.find(m=>m.id==='b1').activated")
        client.close()


def check_manual_place(browser, url):
    page = browser.new_page(viewport={'width':1280,'height':720})
    page.set_default_timeout(5000)
    page.goto(url)
    page.wait_for_function('state?.models.length===6')
    open_warbands(page)
    page.click('[data-id="a1"]')
    page.keyboard.press('Escape')
    page.click('#manualTools summary')
    page.click('#place')
    def drag_to(x,y,z):
        start, end = page.evaluate("""p => [state.models[0],p].map(m=>{
            const q=project(m), v=new DOMPoint(q.x,q.y).matrixTransform(($('world')||$('board')).getScreenCTM());
            return [v.x,v.y];
        })""",dict(x=x,y=y,z=z))
        page.mouse.move(*start)
        page.mouse.down()
        page.mouse.move(*end,steps=9)
        page.mouse.up()
    drag_to(7,12,0)
    expect(page.locator('#acceptMove')).to_be_disabled()
    assert page.evaluate('state.models[0].x===5')
    page.keyboard.press('Escape')
    page.keyboard.press('q')
    page.wait_for_function('!turnFrame')
    page.set_viewport_size({'width':1280,'height':885})
    page.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))')
    page.keyboard.down('Shift')
    drag_to(15,24,3)
    page.keyboard.up('Shift')
    expect(page.locator('#acceptMove')).to_be_enabled()
    capture(page,'manual-roof')
    page.click('#acceptMove')
    page.wait_for_function('state.models[0].z===3')
    assert page.evaluate('G.finalPosition(state.models[0],state.models[0],state)')
    page.click('#topView')
    page.click('#place')
    drag_to(10,8,0)
    page.wait_for_function('!busy')
    assert page.evaluate('state.models[0].z===0 && Math.abs(state.models[0].x-10)<.12'), page.evaluate("[state.models[0].x,state.models[0].y,tool,selected,proposal,$('error').textContent]")
    assert page.evaluate('!state.models[0].spent.length && !state.pending')
    page.close()


def check_crowded_charge(browser, url):
    page = browser.new_page(viewport={'width':1280, 'height':720})
    page.set_default_timeout(8000)
    page.on('dialog', lambda dialog: dialog.accept())
    page.goto(url)
    page.wait_for_function('state?.models.length===6')
    for command in [
        dict(type='place',id='b1',x=11,y=7,z=0),
        dict(type='place',id='a2',x=9.55,y=8.1,z=0),
        dict(type='activate',id='a1'),
    ]:
        assert page.evaluate('c => cmd(c)', command)
    for view, height in [('topView',720), ('orbit',885)]:
        page.set_viewport_size({'width':1280,'height':height})
        page.click('#'+view)
        page.evaluate("choose('a1'); previewCharge(state.models.find(m=>m.id==='b1'))")
        expect(page.locator('#acceptMove')).to_be_enabled()
        assert page.locator('#movementLayer line').count() > 2
        capture(page, 'crowded-'+view)
        if view == 'topView':
            page.evaluate('clearPreview()')
    page.click('#acceptMove')
    page.wait_for_function("state.pending?.kind==='charge'")
    page.click('#doRoll')
    page.wait_for_function("state.models[0].spent.includes('Charge')")
    assert page.evaluate("G.landingLegal(state.models[0],state.models[3],state.models[0],state)")
    page.click('#undo')
    page.wait_for_function("state.models[0].x===5 && !state.pending")
    page.close()


def paired_room(browser, url):
    pages = [browser.new_page(viewport={'width':1280,'height':800}) for _ in range(2)]
    a,b = pages
    for page,side in zip(pages,'AB'):
        page.set_default_timeout(8000)
        page.add_init_script(f"sessionStorage.setItem('trenchSide','{side}')")
        page.goto(url)
        page.wait_for_function('state?.deploy==="A"')
    def send(page, **command):
        assert page.evaluate('c=>cmd(c)',command),command
        rev=page.evaluate('state.rev')
        for client in pages:
            client.wait_for_function('rev=>state.rev===rev&&!busy',arg=rev)
    return pages,send

def check_recovery(browser,url):
    pages,send=paired_room(browser,url)
    a,b=pages
    send(b,type='loadBand',side='B',presetId=707674)
    send(a,type='deploy',id='a5',x=3,y=3)
    send(b,type='deploy',id='b5',x=45,y=3)
    send(a,type='finishDeployment')
    send(b,type='deploy',id='b10',x=43,y=3)
    send(b,type='finishDeployment')
    expect(b.locator('#finishTeams')).to_be_visible()
    send(b,type='finishTeams',key=b.evaluate('state.pending.key'))
    assert b.evaluate('!state.pending')  # 155 deployed Ducats, no Wear markers.
    send(a,type='priority',side='A',objective='hill1')
    send(b,type='priority',side='B',objective='hill2')
    send(a,type='blood',id='a5',delta=1)
    send(a,type='activate',id='a5')
    expect(a.locator('[data-recovery]')).to_have_count(2)
    expect(b.locator('[data-recovery]')).to_have_count(0)
    expect(b.locator('#decisionBar')).to_contain_text('Waiting')
    capture(a,'regen-choice')
    a.click('[data-recovery="remove"]')
    for page in pages:
        page.wait_for_function('!busy&&!state.pending&&state.models.some(m=>m.id==="a5"&&!m.blood&&m.blessing===1)')
    send(a,type='end',id='a5')
    send(b,type='place',id='b5',x=8,y=3)
    send(b,type='blood',id='b5',delta=1)
    send(b,type='activate',id='b5')
    send(b,type='shoot',id='b5',target='a5')
    for page in pages:
        assert page.evaluate('state.pending.stage==="roll"&&state.pending.protectedRoll')
    expect(b.locator('#dialog')).to_contain_text('Absolute Faith')
    b.click('#cancelRoll')
    for page in pages:
        page.wait_for_function('!busy&&!state.pending')
    send(b,type='end',id='b5')
    send(b,type='place',id='b10',x=9.5,y=3)
    send(b,type='status',id='b5',status='Down')
    send(b,type='activate',id='b10')
    open_warbands(b)
    b.click('[data-id="b10"]')
    b.keyboard.press('Escape')
    b.click('#tabSpecial')
    b.click('[data-skill="Medi-Kit"][data-recipient="b5"]')
    b.click('#doRoll')
    b.click('#continueRoll')
    expect(b.locator('[data-recovery]')).to_have_count(3)
    expect(a.locator('[data-recovery]')).to_have_count(0)
    capture(b,'treat-choice')
    b.click('[data-recovery="stand"]')
    for page in pages:
        page.wait_for_function('!busy&&!state.pending&&state.models.some(m=>m.id==="b5"&&m.status==="Ready"&&m.blood===1)')
    send(b,type='end',id='b10')
    for page in pages:
        page.close()

def check_duplicate_weapons(browser, url):
    pages, send = paired_room(browser, url)
    a, b = pages
    send(a, type='loadBand', side='A', presetId=707674)
    send(a, type='deploy', id='a1', x=3, y=3)
    send(b, type='deploy', id='b1', x=45, y=3)
    send(a, type='finishDeployment')
    send(b, type='finishDeployment')
    send(a, type='priority', side='A', objective='hill1')
    send(b, type='priority', side='B', objective='hill2')
    send(b, type='place', id='b1', x=8, y=3)
    a.set_viewport_size(dict(width=1280, height=720))
    open_warbands(a)
    a.click('#muster [data-id=a1]')
    a.click('#rosterActivate')
    a.wait_for_function("state.active==='a1'&&!busy")
    a.mouse.move(10, 10)
    copies = a.locator('#profile .piece').filter(has_text='Automatic Pistol')
    expect(copies).to_have_count(2)
    ids = copies.evaluate_all('rows=>rows.map(row=>row.dataset.instance)')
    assert len(set(ids)) == 2
    assert a.evaluate("document.querySelector('.right').scrollWidth<=document.querySelector('.right').clientWidth")
    expect(a.locator('#profile > :last-child')).to_have_text('End activation')
    expect(a.locator('#manualTools')).not_to_have_attribute('open', '')
    capture(a, 'duplicate-weapons')
    for instance in ids:
        if not a.locator('#weaponChoice').is_visible():
            a.click('#tabShoot')
        a.select_option('#weaponChoice',value=instance)
        a.click('#targets [data-target=b1][data-override=false]')
        for client in pages:
            client.wait_for_function('id=>state.pending?.profile?.instanceId===id',arg=instance)
        a.click('#cancelRoll')
        for client in pages:
            client.wait_for_function('!busy&&!state.pending')
    for client in pages:
        client.close()


def check_weapon_choices(browser, url):
    pages,send=paired_room(browser,url)
    a,b=pages
    send(a,type='loadBand',side='A',presetId=707674)
    send(a,type='deploy',id='a2',x=3,y=3)
    send(b,type='deploy',id='b1',x=45,y=3)
    send(a,type='finishDeployment')
    send(b,type='finishDeployment')
    send(a,type='priority',side='A',objective='hill1')
    send(b,type='priority',side='B',objective='hill2')
    send(b,type='place',id='b1',x=8,y=3)
    send(a,type='activate',id='a2')
    open_warbands(a)
    a.click('[data-id="a2"]')
    a.keyboard.press('Escape')
    a.click('#tabShoot')
    expect(a.locator('#weaponChoice option')).to_have_count(2)
    a.select_option('#weaponChoice',index=1)
    expect(a.locator('#weaponChoice option:checked')).to_contain_text('Satchel Charge')
    expect(a.locator('#weaponChoice option:checked')).to_contain_text('6″')
    snapshot=a.evaluate('[state,selected,menu,weaponChoice.value]')
    a.click('#layoutToggle')
    assert snapshot==a.evaluate('[state,selected,menu,weaponChoice.value]')
    capture(a,'weapon-choice')
    a.click('#targets [data-target="b1"][data-override="false"]')
    for page in pages:
        page.wait_for_function('state.pending?.profile?.id==="eq_satchelcharge"')
    a.click('#cancelRoll')
    b.wait_for_function('!state.pending')
    a.wait_for_function('!busy&&!state.pending')
    open_warbands(a)
    a.click('[data-id="a2"]')
    a.keyboard.press('Escape')
    a.click('#tabShoot')
    a.select_option('#weaponChoice',index=0)
    expect(a.locator('#weaponChoice option:checked')).to_contain_text('16″')
    a.click('#targets [data-target="b1"][data-override="false"]')
    for page in pages:
        page.wait_for_function('state.pending?.profile?.id==="eq_submachinegun"')
    a.click('#cancelRoll')
    a.wait_for_function('!busy&&!state.pending')
    send(a,type='end',id='a2')
    for page in pages:
        assert page.evaluate('!state.active&&!state.models.find(m=>m.id==="a2").consumed')
        page.close()

def check_bell(browser):
    # Fixed D3=3, two flat rooms then one elevated room. The Bell owner moves the other player's model.
    boot = """const R=require('./src/room.cjs'),create=R.newRoom;
    let count=0;
    R.newRoom=()=>{
      const r=create('high'),s=r.state;
      const a=s.reserve.find(m=>m.id==='b2'),v=s.reserve.find(m=>m.id==='a5');
      Object.assign(a,{x:18,y:15,z:0});Object.assign(v,{x:20,y:15,z:0});
      Object.assign(s,{models:[a,v],reserve:[],deploy:null,terrain:[],high:null});
      if(++count===3){
        a.z=v.z=3;
        s.terrain=[{id:'ridge',name:'Ridge',kind:'platform',x:15,y:12,w:6+v.r,h:6,z:3}];
      }
      const send=(type,weapon,face=4)=>R.applyCommand(r,{type,id:a.id,target:v.id,actor:'B',weapon,key:r.state.pending?.key},()=>face);
      send('activate');send('fight',1);send('resolveRoll',1,1);
      send('fight',0);send('resolveRoll');send('resolveRoll',0,6);
      if(count===3){
        const act=(type,args={})=>R.applyCommand(r,{type,actor:'B',key:r.state.pending.key,...args},()=>6);
        act('directSorrow',{points:[{x:25,y:15}],cross:true});
        act('freeStrike',{skip:true});
        act('resolveRoll',{actor:'A'});
      }
      return r;
    };require('./server.cjs')"""
    with subprocess.Popen(['node','-e',boot],env=dict(os.environ,PORT='0'),
                          stdout=subprocess.PIPE,text=True) as server:
        try:
            base=server.stdout.readline().strip().split()[-1].split('?')[0]
            for role in ['shared','B']:
                pages=[]
                for seat in ([role] if role=='shared' else ['A','B']):
                    page=browser.new_page()
                    pages.append(page)
                    page.set_default_timeout(6000)
                    page.add_init_script(f"sessionStorage.setItem('trenchSide','{seat}')")
                    page.goto(base+'?room=bell-'+role)
                    page.wait_for_function('state?.pending?.stage==="sorrowDirection"')
                if role=='B':
                    expect(pages[0].locator('#bellMove')).to_have_count(0)
                expect(page.locator('#bellMove')).to_be_disabled()
                box=page.locator('#board').bounding_box()
                inch=box['width']/48
                x,y=box['x']+20*inch,box['y']+15*inch
                page.mouse.move(x,y)
                page.mouse.down()
                page.mouse.move(x,y+inch,steps=6)
                page.mouse.move(x+4*inch,y+inch,steps=12)
                page.mouse.up()
                expect(page.locator('#bellMove')).to_be_enabled()
                capture(page,'bell-'+role)
                assert pages[0].evaluate('state.models[1].x===20')
                page.click('#bellMove')
                for client in pages:
                    client.wait_for_function('state.pending?.stage==="strikeChoice"')
                    assert client.evaluate('state.retreat.destination.y>15.7 && state.retreat.destination.x<22.3')
                    client.close()
            a,b=browser.new_page(),browser.new_page()
            for client,seat in [(a,'A'),(b,'B')]:
                client.set_default_timeout(6500)
                client.add_init_script(f"sessionStorage.setItem('trenchSide','{seat}')")
                client.goto(base+'?room=bell-landing')
                client.wait_for_function('state?.pending?.continuing')
                assert client.evaluate('Math.abs(state.pending.distance-2)<.03 && state.models[1].z===0')
            b.reload()
            expect(a.locator('#bellStop')).to_have_count(0)
            expect(b.locator('#bellStop')).to_be_visible()
            capture(b,'bell-resume')
            b.click('#bellStop')
            for client in [a,b]:
                client.wait_for_function('!state.pending && state.active==="b2"')
                client.close()
        finally:
            server.terminate()


def check_cannon(browser):
    # Isolate fixed dice from all ordinary smoke rooms.
    boot = """const R=require('./src/room.cjs'),run=R.applyCommand;
    let roll=0;
    R.applyCommand=(r,c)=>{
      if(c.type==='resolveRoll'&&r.state.pending?.name==='Medi-Kit')return run(r,c,()=>6);
      if(c.type==='resolveRoll')roll++;
      return run(r,c,()=>roll<=2?6:1);
    };
    require('./server.cjs')"""
    with subprocess.Popen(['node','-e',boot],env=dict(os.environ,PORT='0'),
                          stdout=subprocess.PIPE,text=True) as server:
        try:
            url=server.stdout.readline().strip().split()[-1].split('?')[0]+'?room=cannon'
            check_recovery(browser,url.replace('?room=cannon','?room=injury-recovery'))
            a,b=[browser.new_page(viewport={'width':1280,'height':h}) for h in (720,885)]
            for page,side in [(a,'A'),(b,'B')]:
                page.set_default_timeout(7000)
                page.add_init_script(f"sessionStorage.setItem('trenchSide','{side}')")
                page.goto(url)
                page.wait_for_function('state?.deploy==="A"')
            def send(page, **command):
                assert page.evaluate('c=>cmd(c)',command),command
                rev=page.evaluate('state.rev')
                for client in (a,b):
                    client.wait_for_function('rev=>state.rev===rev&&!busy',arg=rev)
            send(b,type='loadBand',side='B',presetId=703595)
            send(a,type='deploy',id='a2',x=3,y=3)
            send(b,type='deploy',id='b1',x=45,y=3)
            send(a,type='finishDeployment')
            send(b,type='finishDeployment')
            for page,side,hill in [(a,'A','hill1'),(b,'B','hill2')]:
                send(page,type='priority',side=side,objective=hill)
            send(a,type='activate',id='a2')
            a.on('dialog',lambda dialog:dialog.accept())
            def target():
                open_warbands(a)
                a.click('[data-id="a2"]')
                a.keyboard.press('Escape')
                a.click('#tabShoot')
                button=a.locator('#targets [data-target="b1"]')
                if not button.is_visible():
                    a.click('#exceptions summary')
                button.click()
            target()
            expect(b.locator('#decisionBar')).to_contain_text('Waiting')
            expect(b.locator('[data-cannon]')).to_have_count(0)
            a.click('#cancelCannon')
            a.wait_for_function('!state.pending&&!busy')
            target()
            a.wait_for_function('state.pending?.stage==="weaponMode"')
            a.reload()
            expect(a.locator('[data-cannon]')).to_have_count(2)
            capture(a,'cannon-choice')
            a.click('[data-cannon="bursts"]')
            expect(a.locator('#dialog')).to_contain_text('Bursts 1/3')
            a.click('#cancelRoll')
            a.wait_for_function('!state.pending&&!busy')
            target()
            a.click('[data-cannon="full-auto"]')
            expect(a.locator('#dialog')).to_contain_text('Full Auto 1/5')
            expect(b.locator('#doRoll')).to_have_count(0)
            a.click('#doRoll')
            a.click('#confirmInjurySpend')
            a.click('#doRoll')
            for page in (a,b):
                expect(page.locator('#dialog .result span')).to_have_text('No effect')
                expect(page.locator('#dialog')).to_contain_text('Rolled Out of action')
                expect(page.locator('#dialog')).to_contain_text('Memento Mori used')
                expect(page.locator('#dialog')).to_contain_text('Full Auto')
                assert page.evaluate('state.models.find(m=>m.id==="b1").status')=='Ready'
            capture(b,'memento-review')
            a.click('#continueRoll')
            a.wait_for_function('!state.injuryReview&&!busy')
            open_warbands(a)
            a.click('[data-id="a2"]')
            a.keyboard.press('Escape')
            a.click('#tabShoot')
            a.click('#stopShooting')
            b.wait_for_function('!state.active')
            assert b.evaluate('state.models.find(m=>m.id==="a2").activated')
            open_warbands(b)
            b.click('[data-id="b1"]')
            b.keyboard.press('Escape')
            expect(b.locator('#profile')).to_contain_text('Memento Mori used')
            send(a,type='requestUndo')
            send(b,type='confirmUndo')
            assert a.evaluate('state.models')==b.evaluate('state.models')
            assert a.evaluate('state.active==="a2" && !state.models.some(m=>m.effectState||m.volley)')
            target()
            a.click('[data-cannon="full-auto"]')
            a.click('#doRoll')
            for page in (a,b):
                page.wait_for_function('state.lastRoll?.result==="Failure" && !state.active')
                assert page.evaluate('state.models.find(m=>m.id==="a2").activated')
                assert not page.evaluate('state.models.some(m=>m.cannonVolley)')
            a.close()
            b.close()
        finally:
            server.terminate()


def check_injury_review(browser, url):
    roller, watcher = browser.new_page(), browser.new_page()
    for page, side in [(roller,'A'),(watcher,'B')]:
        page.set_default_timeout(10000)
        page.add_init_script(f"sessionStorage.setItem('trenchSide','{side}')")
        page.goto(url)
        page.wait_for_function('state?.models.length===6')
        expect(page.locator('#playerSide')).to_have_value(side)
    for page in (roller,watcher):
        page.click('#layoutToggle')
    assert roller.evaluate("cmd({type:'blood',id:'a1',delta:1})")
    assert roller.evaluate("cmd({type:'activate',id:'a1'})")
    for _ in range(5):
        assert roller.evaluate("cmd({type:'shoot',id:'a1',target:'b1',override:true})")
        expect(roller.locator('#declineBlood')).to_have_count(0)
        watcher.click('#declineBlood')
        expect(watcher.locator('#unrolledDice')).to_be_visible()
        expect(watcher.locator('#doRoll')).to_have_count(0)
        expect(watcher.locator('#dialogMod')).to_be_disabled()
        roller.fill('#dialogMod','12')
        roller.click('#doRoll')
        roller.wait_for_function('state.pending?.kind!=="shoot"')
        if roller.evaluate('state.pending?.kind==="injury"'):
            break
        expect(roller.locator('#modal')).to_be_hidden()
    roller.click('#confirmInjurySpend')
    expect(watcher.locator('#diceInstruction')).to_be_visible()
    assert watcher.inner_text('#diceInstruction') == roller.inner_text('#diceInstruction')
    roller.click('#doRoll')
    watcher.wait_for_function('!!state.injuryReview')
    watcher.wait_for_timeout(2200)
    expect(roller.locator('#continueRoll')).to_have_text('Close')
    expect(watcher.locator('#continueRoll')).to_have_count(0)
    assert roller.inner_text('#dialog .result') == watcher.inner_text('#dialog .result')
    watcher.mouse.click(5,5)
    expect(watcher.locator('#modal')).to_be_visible()
    roller.reload()
    expect(roller.locator('#continueRoll')).to_be_visible()
    capture(roller,'injury-review')
    roller.click('#dialogTitle')
    expect(roller.locator('#modal')).to_be_visible()
    roller.mouse.click(5,5)
    for page in (roller,watcher):
        expect(page.locator('#modal')).to_be_hidden()
        assert page.evaluate('state.lastRoll.kind==="injury" && !state.injuryReview')
        page.close()


def check_roster_recovery(browser, url):
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    page.goto(url)
    page.wait_for_function('state?.deploy==="A"')
    # A saved draft keeps the previous preset name after the rename.
    page.evaluate("""localStorage.setItem('trench-library-v1', JSON.stringify({
        bands:[{name:'Tanz',units:[{name:'Saved scout',role:'Scout',m:6,melee:0,ranged:1,
        armour:0,cost:42,base:25,height:36,dashBonus:0,tough:false,abilities:[],
        gear:[],blades:[],gun:null}]}],weapons:[]}))""")
    page.reload()
    page.wait_for_function('state?.deploy==="A"')
    open_settings(page)
    page.click('#libOpen')
    expect(page.locator('#libList')).to_contain_text('Saved scout')
    page.click('#buildOpen')
    with page.expect_download() as download:
        page.click('#v1Export')
    data = download.value.path().read_bytes()
    assert b'Saved scout' in data
    page.evaluate("localStorage.setItem('trench-library-v1','bad')")
    page.once('dialog', lambda dialog: dialog.accept())
    page.set_input_files('#v1File', dict(name='backup.json', mimeType='application/json', buffer=data))
    expect(page.locator('#buildStatus')).to_contain_text('Restored')
    assert page.evaluate("localStorage.getItem('trench-library-v1-backup')") == 'bad'
    page.click('#buildOpen')
    page.click('[data-preset="0"]')
    expect(page.locator('#libTotal')).to_contain_text('9 units · 999D')
    expect(page.locator('#libList')).to_contain_text('Trưng Trắc')
    page.click('[data-preset="3"]')
    expect(page.locator('#libTotal')).to_contain_text('11 units · 999D')
    page.click('#unitForm .primary')
    page.select_option('#libSide','B')
    capture(page,'blood-preset')
    page.click('#libUse')
    page.wait_for_function('state.reserve.filter(m=>m.side==="B").length===11')
    assert page.evaluate('state.reserve.find(m=>m.id==="b1").upgrades[0]')=='up_gunsblazing'
    page.reload()
    page.wait_for_function('state?.deploy==="A"')
    open_settings(page)
    page.click('#libOpen')
    page.select_option('#libPick','0')
    page.select_option('#libSide','A')
    page.click('#libUse')
    page.wait_for_function('state.reserve.find(m=>m.id==="a1").name==="Saved scout"')
    page.close()


def check_catalog_builder(browser, base):
    for variant, height, count, cost, side in [('red',720,11,999,'A'), ('methodius',885,9,999,'B')]:
        page = browser.new_page(viewport={'width':1280,'height':height}, has_touch=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(4000)
        page.goto(base+'?room=manual-'+variant)
        def editor():
            page.wait_for_function('state?.deploy==="A"')
            open_settings(page)
            page.select_option('#playerSide', side)
            open_settings(page)
            page.click('#libOpen')
            page.click('#buildOpen')
        editor()
        page.select_option('#buildVariant', variant)
        page.click('#buildGlossary summary')
        page.fill('#buildGlossarySearch', 'Wear and Tear')
        expect(page.locator('#buildGlossaryResults')).to_contain_text('200 deployed Ducats')
        page.fill('#buildGlossarySearch', 'not-a-real-rule')
        expect(page.locator('#buildGlossaryResults')).to_have_text('No matching rules.')
        page.fill('#buildGlossarySearch', 'Tough')
        expect(page.locator('#buildGlossaryResults')).to_contain_text('Legacy behavior')
        page.click('#buildGlossary summary')
        if side == 'A':
            for i in range(count):
                page.select_option('#buildSample', str(i))
                page.click('#buildAdd')
            page.click('[data-row="0"]')
            page.click('[data-plus="0"]')
            expect(page.locator('#buildUse')).to_be_enabled()
            expect(page.locator('#buildStatus')).to_contain_text('ranged hands')
            page.click('[data-minus="0"]')
        else:
            page.click('#buildStart')
            page.click('[data-row="1"]')
        if side == 'A':
            page.click('[data-row="1"]')
            expect(page.locator('[data-minus="0"]')).to_be_disabled()
            expect(page.locator('[data-plus="0"]')).to_be_disabled()
            page.click('[data-row="3"]')
            page.click('[data-upgrade="up_machinearmour"]')
            expect(page.locator('#buildTotal')).to_contain_text('989D')
            page.click('[data-upgrade="up_machinearmour"]')
            page.click('[data-row="7"]')
            page.click('[data-upgrade="up_trenchdog_fireteam"]')
            expect(page.locator('#buildTotal')).to_contain_text('994D')
            page.click('[data-upgrade="up_trenchdog_fireteam"]')
            page.click('[data-row="8"]')
            page.click('#upgrade')
            expect(page.locator('#buildTotal')).to_contain_text('1009D')
            page.click('#upgrade')
            page.click('#manualLibrary summary')
            page.fill('#manualName','Field telescope')
            page.fill('#manualD','6')
            page.click('#manualSave')
            expect(page.locator('#buildTotal')).to_contain_text('1005D')
            page.click('[data-minus="1"]')
            page.click('[data-row="0"]')
        page.fill('#buildName','Test '+variant)
        page.fill('#buildUnit','Officer')
        page.click('#buildSave')
        expect(page.locator('#buildStatus')).to_contain_text('Saved locally')
        page.reload()
        editor()
        page.select_option('#buildSaved','0')
        expect(page.locator('#buildTotal')).to_contain_text(f'{count} units · {cost}D')
        expect(page.locator('#buildList')).to_contain_text('Officer')
        tip=page.locator('[data-tip]').first
        for action in [tip.hover,tip.focus,tip.tap]:
            page.mouse.move(1,1)
            page.focus('#buildUnit')
            action()
            expect(page.locator('#buildHint')).to_be_visible()
            page.keyboard.press('Escape')
            expect(page.locator('#buildHint')).to_be_hidden()
        capture(page,'builder-'+variant)
        if side == 'A':
            page.select_option('#buildItem',label='Field telescope')
            page.click('#equipItem')
            expect(page.locator('#buildTotal')).to_contain_text('1005D')
            expect(page.locator('#buildStatus')).to_contain_text('manual resolution')
        page.click('#buildUse')
        page.wait_for_function('side=>state.reserve.some(m=>m.side===side&&m.name==="Officer")',arg=side)
        if side == 'A':
            assert page.evaluate("state.reserve.find(m=>m.id==='a1').manualEquipment[0].name") == 'Field telescope'
        assert not errors, errors
        page.close()


def check_companion_files(browser, base):
    # Private fixtures stay local. No screenshots of imported roster content.
    for side, height, file, roster, count, total in [
        ('A',720,'pacificrim','Pacific Rim',9,999),
        ('B',885,'blood-then-executed','Blood & Execute',11,999)
    ]:
        path=Path('local-fixtures')/(file+'.json')
        if not path.exists():
            continue
        page=browser.new_page(viewport={'width':1280,'height':height})
        peer=browser.new_page()
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        for p in [page,peer]:
            p.goto(base+'?room=companion-'+side)
            p.wait_for_function('state?.deploy==="A"')
        open_settings(page)
        page.select_option('#playerSide',side)
        open_settings(page)
        page.click('#libOpen')
        page.click('#importOpen')
        page.set_input_files('#importFile',str(path))
        page.click('#importPreview')
        expect(page.locator('#importSummary')).to_contain_text(f'{count} models · {total}D')
        expect(page.locator('#importWarnings')).not_to_contain_text('conflict')
        page.click('#importReview .primary')
        page.reload()
        page.wait_for_function('state?.deploy==="A"')
        open_settings(page)
        page.select_option('#playerSide',side)
        open_settings(page)
        page.click('#libOpen')
        page.select_option('#libPick','1')
        page.click('#importReopen')
        page.click('#importReview .primary')
        page.click('#libUse')
        peer.wait_for_function('side=>state.reserve.some(m=>m.side===side&&m.imported)',arg=side)
        units=peer.evaluate('side=>state.reserve.filter(m=>m.side===side)',side)
        assert len(units)==count and sum(u['cost'] for u in units)==total
        assert all(u['imported']['model']['name']==u['name'] for u in units)
        other=peer.evaluate('side=>state.reserve.filter(m=>m.side!==side)',side)
        open_settings(page)
        page.click('#libOpen')
        page.click('#importOpen')
        import json
        changed=json.loads(path.read_text(encoding='utf-8-sig'))
        changed['models'][0]['name']='Replacement'
        changed['models'].pop()
        page.fill('#importText',json.dumps(changed))
        page.click('#importPreview')
        page.click('#importReview .primary')
        assert peer.evaluate('side=>state.reserve.filter(m=>m.side===side)',side)==units
        page.click('#libUse')
        peer.wait_for_function('side=>state.reserve.some(m=>m.side===side&&m.name==="Replacement")',arg=side)
        assert peer.evaluate('side=>state.reserve.filter(m=>m.side!==side)',side)==other
        assert peer.evaluate('side=>state.reserve.filter(m=>m.side===side).length',side)==count-1
        assert not errors, errors
        page.close()
        peer.close()


def check_builder(browser, url):
    host = browser.new_page(viewport={'width': 1280, 'height': 720})
    peer = browser.new_page()
    for page, side in [(host, 'A'), (peer, 'B')]:
        page.goto(url)
        page.wait_for_function('state?.deploy==="A"')
        open_settings(page)
        page.select_option('#playerSide', side)
    open_settings(host)
    host.click('#libOpen')
    expect(host.locator('#libTemplate option')).to_have_count(37)
    for index in ['1', '0']:
        host.select_option('#libTemplate', index)
        host.click('#libStart')
        if index == '0':
            host.select_option('#focusSkill', 'Laying On Hands')
            host.get_by_role('button', name='Agile', exact=True).click()
        host.click('#unitForm .primary')
    host.reload()
    host.wait_for_function('state?.deploy==="A"')
    open_settings(host)
    host.select_option('#playerSide', 'A')
    open_settings(host)
    host.click('#libOpen')
    host.click('[data-unit="1"]')
    expect(host.locator('#focusSkill')).to_have_value('Laying On Hands')
    capture(host, 'builder')
    host.click('#libUse')
    peer.wait_for_function('state.reserve.length===13')
    assert peer.evaluate('state.reserve.find(x=>x.id==="a2").focus') == 'Laying On Hands'
    assert host.evaluate('state.reserve') == peer.evaluate('state.reserve')
    open_settings(host)
    host.click('#libOpen')
    host.click('#importOpen')
    host.fill('#importText', '{')
    host.click('#importPreview')
    expect(host.locator('#importError')).to_contain_text('Invalid JSON')
    sample = b'{"warband-name":"Example","models":[{"model-id":"m","model-name":"Scout","stat-move":"6\\u0022/Infantry","stat-melee":"0","stat-ranged":"+2","stat-armour":"-1","cost":{"ducats":50,"glory":1},"equipment":[{"equipment-name":"Rifle","equipment-id":"r","equipment-type":"ranged weapon"}]}]}'
    host.set_input_files('#importFile', {'name':'test.json','mimeType':'application/json','buffer':sample})
    host.click('#importPreview')
    expect(host.locator('#importSummary')).to_contain_text('50D')
    expect(host.locator('#importWarnings')).to_contain_text('Manual equipment')
    host.locator('#importFields input').first.fill('23')
    host.fill('#importFields [data-field="base"]','32')
    host.fill('#importFields [data-field="height"]','40')
    host.click('#importReview .primary')
    expect(host.locator('#libPick option')).to_have_count(2)
    host.click('#libUse')
    peer.wait_for_function('state.reserve.length===12')
    assert peer.evaluate('state.reserve.find(x=>x.id==="a1").gun.range') == 23
    for player, other, side, preset, name in [(peer,host,'B',2,'OP'),(host,peer,'A',0,'Pacific Rim')]:
        open_settings(player)
        player.click('#libOpen')
        player.click(f'[data-preset="{preset}"]')
        expect(player.locator('#libName')).to_have_value(name)
        if name == 'OP':
            capture(player, 'presets')
        player.click('#libUse')
        other.wait_for_function(f'state.names?.{side}==="{name}"')
    assert len(peer.evaluate('state.reserve')) == 16
    assert host.evaluate('state.reserve') == peer.evaluate('state.reserve')
    # Deploy Pacific Rim vs OP, then verify the caster's first-activation choice on both seats.
    for i in range(1,10):
        for page, side, x in [(host,'a',3),(peer,'b',45)][:2 if i<=7 else 1]:
            page.wait_for_function('side=>state.deploy===side',arg=side.upper())
            assert page.evaluate("p=>cmd({type:'deploy',...p})",dict(id=side+str(i),x=x,y=4*i-2))
    for page, side, choice in [(host,'A','hill1'),(peer,'B','hill2')]:
        page.wait_for_function('()=>!state.deploy')
        page.select_option('#priorityPick',choice)
        page.click('#lockPick')
        for client in (host,peer):
            client.wait_for_function('side=>state.high.locked[side]',arg=side)
    open_warbands(peer)
    peer.click('[data-id="b1"]')
    peer.click('#rosterActivate')
    expect(peer.locator('[data-element]')).to_have_count(3)
    expect(host.locator('#decisionBar')).to_contain_text('Waiting')
    expect(host.locator('[data-element]')).to_have_count(0)
    capture(peer,'mastery')
    peer.click('[data-element="Gas"]')
    for client in (host,peer):
        client.wait_for_function('state.models.find(m=>m.id==="b1").element==="Gas"')
    expect(peer.locator('#profile')).to_contain_text('Dash +1D')
    assert peer.evaluate("cmd({type:'blood',id:'b1',delta:1})")
    peer.click('#tabSpecial')
    peer.click('[data-skill="Medi-Kit"][data-recipient="b1"]')
    host.wait_for_function('state.pending?.stage==="opponentBlood"')
    assert host.evaluate("cmd({type:'chooseBlood',key:state.pending.key,blood:0})")
    expect(peer.locator('#dialog')).to_contain_text('Risky')
    peer.click('#doRoll')
    host.wait_for_function('state.lastRoll?.kind==="special"')
    peer.wait_for_function('state.lastRoll?.kind==="special"')
    assert host.evaluate('state.models') == peer.evaluate('state.models')
    peer.click('#continueRoll')
    if peer.evaluate('state.active'):
        peer.click('[data-recovery="remove"]')
        peer.wait_for_function('!busy&&!state.pending')
        assert peer.evaluate("cmd({type:'end',id:'b1'})")
    assert peer.evaluate("cmd({type:'place',id:'b5',x:5.2,y:2,z:0})")
    assert peer.evaluate("cmd({type:'status',id:'a1',status:'Down'})")
    open_warbands(peer)
    peer.click('[data-id="b5"]')
    peer.click('#rosterActivate')
    peer.click('#tabSpecial')
    peer.click('[data-skill="Trample"][data-recipient="a1"]')
    expect(peer.locator('#dialogTitle')).to_contain_text('Trample')
    host.wait_for_function('state.pending?.name==="Trample"')
    host.close()
    peer.close()


def check_fit(page):
    expect(page.locator('#scoreBox')).not_to_have_attribute('open', '')
    page.click('#scoreBox summary')
    expect(page.locator('#scoreBody')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('#scoreBody')).to_be_hidden()
    if page.evaluate('document.fullscreenEnabled'):
        page.click('#fullScreen')
        page.wait_for_function('!!document.fullscreenElement')
        page.click('#fullScreen')
        page.wait_for_function('!document.fullscreenElement')
    for width, height in [(1920, 1080), (1280, 720), (1366, 768), (1024, 768), (900, 600), (390, 844)]:
        page.set_viewport_size(dict(width=width, height=height))
        if width>900:
            page.click('#wide')
            expect(page.locator('.vpHead')).to_be_in_viewport()
            assert page.locator('#viewport').bounding_box()['y'] >= page.locator('.vpHead').bounding_box()['y']
            assert page.locator('.tools').bounding_box()['y'] > height*.8
            assert page.evaluate('''() => {
                const rect=document.getElementById('viewport').getBoundingClientRect();
                return [...board.querySelectorAll('[data-model] circle[fill="transparent"]')].every(el=>{
                    const b=el.getBoundingClientRect();
                    return b.top>=rect.top-1 && b.bottom<=rect.bottom+1;
                });
            }''')
        expect(page.locator('#deployTray')).to_be_hidden()
        expect(page.locator('#bands')).to_be_visible()
        for camera in ('#angle', '#orbit', '#topView'):
            page.click(camera)
            page.click('#more')
            page.click('#fit')
            box = page.locator('#board').bounding_box()
            assert 0 <= box['x'] <= width - box['width'], box
            assert 0 <= box['y'] <= height - box['height'], box
            assert abs(box['width'] * .75 - box['height']) < .1 and box['width'] > 300


def check_ledge(page):
    page.set_viewport_size(dict(width=1600, height=900))
    # Place a model just behind the north objective in this disposable match.
    page.wait_for_function('!busy')
    assert page.evaluate("cmd({type:'place',id:'a1',x:16,y:6.7})")
    page.evaluate("cmd({type:'status',id:'a1',status:'Down'})")
    for kind in ('blood', 'blessing'):
        page.evaluate("kind=>cmd({type:kind,id:'a1',delta:1})", kind)
        expect(page.locator('[data-model="a1"] .marker-'+kind)).to_have_text('1')
    prone = page.locator('[data-model="a1"] .prone')
    page.set_viewport_size(dict(width=1280,height=720))
    page.keyboard.press('Tab')
    overlay=page.locator('#muster')
    expect(overlay).to_be_visible()
    expect(overlay.locator('tbody tr')).to_have_count(18)
    expect(overlay).to_contain_text('Down')
    expect(overlay).to_contain_text('Loudspeakers')
    expect(overlay.locator('tfoot tr').first.locator('td')).to_have_text(['','1','1',''])
    capture(page,'teams')
    page.set_viewport_size(dict(width=390,height=844))
    assert overlay.evaluate('el=>el.scrollWidth<=el.clientWidth')
    capture(page,'teams-mobile')
    page.keyboard.press('Tab')
    expect(overlay).to_be_hidden()
    page.set_viewport_size(dict(width=1600,height=900))
    expect(prone).to_be_visible()
    assert page.evaluate('''() => {
        const m=state.models[0], matrix=board.getScreenCTM();
        const hit=dx=>{
            const p=new DOMPoint(m.x+dx,m.y).matrixTransform(matrix);
            return document.elementFromPoint(p.x,p.y)?.closest('[data-model]')?.dataset.model;
        };
        return hit(0)==='a1' && hit(.95*m.r)==='a1' && !hit(1.14*m.r);
    }''')
    page.click('#angle')
    expect(prone).to_be_visible()
    capture(page, 'prone')
    page.click('#topView')
    for kind in ('blood', 'blessing'):
        expect(page.locator('[data-model="a1"] .marker-'+kind)).to_have_text('1')
        page.evaluate("kind=>cmd({type:kind,id:'a1',delta:-1})", kind)
        expect(page.locator('[data-model="a1"] .marker-'+kind)).to_have_count(0)
    page.evaluate("cmd({type:'status',id:'a1',status:'Ready'})")
    expect(prone).to_have_count(0)
    open_warbands(page)
    page.click('[data-id="a1"]')
    page.click('#rosterActivate')
    page.wait_for_function("state.active === 'a1'")
    page.keyboard.press('Tab')
    expect(overlay.locator('.current')).to_contain_text('Active')
    expect(overlay.locator('tfoot tr').first.locator('td')).to_have_text(['','0','0',''])
    page.keyboard.press('Tab')
    expect(page.locator('#coachTitle')).to_have_text('Choose an action')
    expect(page.locator('#profile .kit')).to_be_in_viewport()
    page.click('#roomToggle')
    expect(page.locator('#playerSide')).to_be_visible()
    page.click('#roomToggle')
    page.click('#tabSpecial')
    expect(page.locator('#options')).to_be_in_viewport()
    page.click('#tabShoot')
    expect(page.locator('#targets')).to_be_in_viewport()
    expect(page.locator('#profile .kit')).to_be_in_viewport(ratio=1)
    page.click('#tabShoot')
    expect(page.locator('#manualTools')).not_to_have_attribute('open', '')
    page.set_viewport_size(dict(width=1536,height=885))
    page.evaluate("document.querySelector('.right').scrollTop=500")
    page.click('#tabMove')
    expect(page.locator('#walk')).to_be_in_viewport()
    capture(page, 'actions')
    assert page.locator('#walk').bounding_box()['y'] < 200
    page.click('#tabMove')
    page.set_viewport_size(dict(width=1600,height=900))
    page.click('#angle')
    expect(page.locator('[data-model="a1"] .xray')).to_be_visible()
    capture(page, 'xray')
    expect(page.locator('#board .standee')).to_have_count(18)
    expect(page.locator('#profile .portrait')).to_be_visible()
    page.keyboard.press('e')
    page.wait_for_function('!turnFrame')
    expect(page.locator('[data-model="a1"] .xray')).to_have_count(0)
    page.keyboard.press('q')
    page.wait_for_function('!turnFrame')
    expect(page.locator('[data-model="a1"] .xray')).to_be_visible()
    page.click('#topView')
    expect(page.locator('.xray')).to_have_count(0)
    board = page.locator('#board').bounding_box()
    unit = board['width'] / 48
    x = board['x'] + 16 * unit
    page.mouse.move(x, board['y'] + 6.7 * unit)
    page.mouse.down()
    page.mouse.move(x, board['y'] + 10 * unit, steps=8)
    page.mouse.up()
    expect(page.locator('#approachOnly')).to_be_visible()
    page.click('#safeMove')
    page.wait_for_function("state.models.find(m=>m.id==='a1').z === 3")
    page.click('#undo')
    page.wait_for_function("state.models.find(m=>m.id==='a1').z === 0")


def check_orbit(page):
    # Exercise the inverse projection with real pointer events on a rotated roof.
    page.wait_for_function('!busy && state.models[0].z===0')
    page.wait_for_function('!busy')
    assert page.evaluate("cmd({type:'place',id:'a1',x:17.8,y:10,z:3})")
    page.click('#orbit')
    page.keyboard.press('q')
    page.wait_for_function('!turnFrame')
    assert page.evaluate('yaw') == 0
    page.keyboard.press('e')
    page.wait_for_function('!turnFrame')
    assert page.evaluate('yaw') == 90
    page.mouse.move(600, 400)
    page.mouse.down(button='right')
    page.mouse.move(750, 375, steps=6)
    page.mouse.up(button='right')
    assert page.evaluate('yaw') == 90 and page.evaluate('pitch') == 52
    assert page.evaluate('state.models[0].z') == 3

    def roof(x):
        return page.evaluate("""x => {
          const q = project({x,y:10,z:3});
          const pt = new DOMPoint(q.x,q.y).matrixTransform(document.getElementById('world').getScreenCTM());
          return [pt.x,pt.y];
        }""", x)

    page.mouse.move(*roof(17.8))
    page.mouse.down()
    page.mouse.move(*roof(16), steps=8)
    page.mouse.up()
    expect(page.locator('#movementCard')).to_be_hidden()
    page.wait_for_function("state.models[0].spent.includes('Move')")
    m = page.evaluate('state.models[0]')
    assert abs(m['x']-16) < .12 and abs(m['y']-10) < .12 and m['z'] == 3, m
    page.click('#undo')
    page.wait_for_function("!state.models[0].spent.includes('Move')")
    page.click('#topView')
    page.wait_for_function('!busy')
    assert page.evaluate("cmd({type:'place',id:'a1',x:12.87,y:16.3,z:0})")
    page.evaluate("previewPosition({x:15,y:16.3},'Move',true)")
    expect(page.locator('#acceptMove')).to_have_text('Roll for climb · 3″')
    page.click('#safeMove')
    page.wait_for_function("state.models[0].z===3 && !state.pending")
    page.click('#undo')
    page.wait_for_function("state.models[0].z===0")
    # Exercise the same ledge alignment as Doom's Dash with a full Move.
    page.wait_for_function('!busy')
    assert page.evaluate("cmd({type:'place',id:'a1',x:22.13,y:16.39,z:3})")
    page.evaluate("cmd({type:'move',id:'a1',action:'Move',points:[{x:19,y:16.39}]})")
    capture(page, 'ledge')
    expect(page.locator('#decisionBar')).to_be_visible()
    expect(page.locator('#modal')).to_be_hidden()
    expect(page.locator('#safeUp')).to_be_enabled()
    page.keyboard.press('q')
    page.wait_for_function('!turnFrame')
    page.wait_for_function('!busy')
    page.click('#safeUp')
    page.wait_for_function('state.models[0].z === 0')
    expect(page.locator('#decisionBar')).to_be_hidden()
    page.click('#undo')
    page.wait_for_function("!state.models[0].spent.includes('Move')")
    page.click('#topView')
    page.wait_for_function('!busy')
    assert page.evaluate("cmd({type:'place',id:'a1',x:24.8,y:12.5,z:0})")
    page.wait_for_function('!busy')
    assert page.evaluate("cmd({type:'place',id:'b1',x:30,y:13.5,z:0})")
    box = page.locator('#board').bounding_box()
    scale = box['width'] / 48
    page.mouse.move(box['x'] + 24.8*scale, box['y'] + 12.5*scale)
    page.mouse.down()
    page.mouse.move(box['x'] + 30*scale, box['y'] + 13.5*scale, steps=8)
    page.mouse.up()
    expect(page.locator('#acceptMove')).to_have_text('Declare charge')
    assert page.evaluate('state.models[0].x') == 24.8
    page.click('#acceptMove')
    page.wait_for_function("state.pending?.kind === 'charge'")
    page.click('#doRoll')
    page.wait_for_function("state.models[0].spent.includes('Charge')")
    assert page.evaluate('state.pending === null && state.models[0].z === 0')



def match(browser, url, shared):
    pages = [browser.new_page() for _ in range(1 if shared else 2)]
    errors = []
    for page, role in zip(pages, ['shared'] if shared else ['A', 'B']):
        page.set_default_timeout(4000)
        page.on('dialog', lambda dialog: dialog.accept())
        page.on('pageerror', lambda error: errors.append(error))
        page.goto(url, wait_until='domcontentloaded')
        expect(page.locator('#connection')).to_contain_text('Live')
        open_settings(page)
        page.select_option('#playerSide', role)
    a, b = pages[0], pages[-1]
    expect(a.locator('#coachTitle')).to_contain_text('Deploy')
    if not shared:
        expect(b.locator('#coachTitle')).to_contain_text('Waiting')
        open_settings(b)
        b.click('#guideToggle')
        expect(a.locator('#coach')).to_be_visible()
        b.reload(wait_until='domcontentloaded')
        expect(b.locator('#guideToggle')).to_have_text('Guide off')
        expect(b.locator('#coach')).to_be_hidden()
        open_settings(b)
        b.click('#guideToggle')
        open_settings(b)
        b.select_option('#playerSide','B')
    assert b.evaluate("cmd({type:'loadBand',side:'B',presetId:'say'})")
    for page in pages:
        page.click('#roomToggle')
        expect(page.locator('#playerSide')).to_be_hidden()
        expect(page.locator('#reserves [data-id^=b]')).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth && $('reserves').scrollWidth>$('reserves').clientWidth")
        page.click('#scoreBox summary')
        expect(page.locator('#scoreBody')).to_contain_text('Deploy on open ground')
        page.click('#scoreBox summary')
    if shared:
        a.set_viewport_size(dict(width=390,height=844))
        last=a.locator('#reserves button').last
        last.press('Enter')
        expect(a.locator('#reserves .selected')).to_be_in_viewport()
        assert a.evaluate("document.documentElement.scrollWidth<=innerWidth && $('reserves').scrollLeft>0")
        a.set_viewport_size(dict(width=1280,height=720))
        a.locator('#reserves button').first.scroll_into_view_if_needed()
        for height in (48, 36):
            a.click('#scenario')
            expect(a.locator('#board')).to_have_attribute('viewBox', f'0 0 48 {height}')
            rect = a.locator('#board').bounding_box()
            assert abs(rect['width'] * height / 48 - rect['height']) < .1
    for i in range(1, 10):
        for page, side, x in [(a, 'a', 10), (b, 'b', 38)]:
            page.wait_for_function('side => state.deploy === side', arg=side.upper())
            if i==2:
                expect(page.locator(f'#reserves [data-id="{side}1"].placed')).to_contain_text('Deployed')
            if i!=1 or side!='a':
                page.click(f'[data-id="{side}{i}"]')
            board = page.locator('#board')
            unit = board.bounding_box()['width'] / 48
            if i==1 and side=='a':
                box = board.bounding_box()
                row = page.locator('[data-id="a1"]').bounding_box()
                page.mouse.move(row['x']+15,row['y']+8)
                page.mouse.down()
                page.mouse.move(box['x']+7*unit,box['y']+3*unit,steps=9)
                page.mouse.up()
                ghost=page.locator('[data-draft]')
                expect(ghost).to_be_visible()
                expect(page.locator('#coachTitle')).to_have_text('Check the gold base')
                assert page.evaluate('state.models.length')==0
                if shared:
                    capture(page, 'deployment')
                if not shared:
                    expect(b.locator('[data-draft]')).to_have_count(0)
                page.mouse.move(box['x']+7*unit,box['y']+3*unit)
                page.mouse.down()
                page.mouse.move(box['x']+10*unit,box['y']+2*unit,steps=8)
                page.mouse.up()
                assert page.evaluate('draft.spot.x>9 && draft.spot.x<10')
                page.keyboard.press('q')
                page.wait_for_function('!turnFrame')
                expect(ghost).to_be_visible()
                page.click('#topView')
            elif not shared and side=='b' and i==1:
                board.click(position=dict(x=43*unit, y=28*unit))
                assert page.evaluate('draft.spot.z===3')
                expect(a.locator('[data-draft]')).to_have_count(0)
                page.keyboard.press('q')
                page.wait_for_function('!turnFrame')
                capture(page,'deployment-roof')
                page.click('#topView')
            else:
                board.click(position=dict(x=x * unit, y=(i * 4 - 2) * unit))
            expect(page.locator('#confirmDeploy')).to_be_enabled()
            page.click('#confirmDeploy')
            if not shared and side=='b' and i==1:
                a.wait_for_function("state.models.find(m=>m.id==='b1')?.z===3")
    for page, side, choice in [(a, 'A', 'hill1'), (b, 'B', 'hill2')]:
        expect(page.locator('#deployTray')).to_be_hidden()
        page.select_option('#priorityPick', choice)
        page.click('#lockPick')
        page.wait_for_function('side => state.high.locked[side]', arg=side)
    for turn in range(1, 6):
        expect(a.locator('#scoreTurn')).to_have_text(
            'Score final turn' if turn == 5 else f'Score turn {turn}')
        a.click('#scoreTurn')
    for page in pages:
        expect(page.locator('#scores')).to_contain_text('Priority was North spur')
    a.click('#undo')
    if not shared:
        b.click('#acceptUndo')
    for page in pages:
        expect(page.locator('#scoreTurn')).to_have_text('Score final turn')
        expect(page.locator('#scores')).not_to_contain_text('Priority was')
    assert a.evaluate('state') == b.evaluate('state')
    if shared:
        check_fit(a)
        check_ledge(a)
        check_orbit(a)
    assert not errors, errors
    for page in pages:
        page.close()


if __name__ == '__main__':
    with subprocess.Popen(['node', 'server.cjs'], env=dict(os.environ, PORT='0'),
                          stdout=subprocess.PIPE, text=True) as server:
        try:
            base = server.stdout.readline().strip().split()[-1].split('?')[0]
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
                check_companion_files(browser, base)
                check_catalog_builder(browser, base)
                check_duplicate_weapons(browser,base+'?room=duplicates')
                check_weapon_choices(browser,base+'?room=weapon-choice')
                check_bell(browser)
                check_cannon(browser)
                check_sidebars(browser, base + '?room=sandbox-panels')
                check_camera(browser, base + '?room=sandbox-camera')
                check_hotbar(browser,base+'?room=sandbox-hotbar')
                check_muster(browser, base + "?room=sandbox-muster")
                check_manual_place(browser, base + '?room=sandbox-manual')
                check_injury_review(browser, base + '?room=sandbox-review')
                match(browser, base + '?room=solo', True)
                match(browser, base + '?room=pair', False)
                check_crowded_charge(browser, base + '?room=sandbox-crowded')
                check_builder(browser, base + '?room=builder')
                check_roster_recovery(browser, base + '?room=recovery')
                browser.close()
            print('Fit, hotseat and two-seat checks passed')
        finally:
            server.terminate()
