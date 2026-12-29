"""Optional real-browser regression test against a disposable local server."""
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright, expect


def capture(page, name):
    folder = os.getenv('TRENCH_SCREENSHOTS')
    if folder:
        page.screenshot(path=Path(folder) / (name + '.png'), animations='disabled')


def check_injury_review(browser, url):
    roller, watcher = browser.new_page(), browser.new_page()
    for page, side in [(roller,'A'),(watcher,'B')]:
        page.set_default_timeout(10000)
        page.add_init_script(f"sessionStorage.setItem('trenchSide','{side}')")
        page.goto(url)
        page.wait_for_function('state?.models.length===6')
        expect(page.locator('#playerSide')).to_have_value(side)
    assert roller.evaluate("cmd({type:'activate',id:'a1'})")
    for _ in range(5):
        assert roller.evaluate("cmd({type:'shoot',id:'a1',target:'b1',override:true})")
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


def check_builder(browser, url):
    host = browser.new_page(viewport={'width': 1280, 'height': 720})
    peer = browser.new_page()
    for page, side in [(host, 'A'), (peer, 'B')]:
        page.goto(url)
        page.wait_for_function('state?.deploy==="A"')
        page.select_option('#playerSide', side)
    host.click('#libOpen')
    expect(host.locator('#libTemplate option')).to_have_count(19)
    for index in ['1', '0']:
        host.select_option('#libTemplate', index)
        host.click('#libStart')
        if index == '0':
            host.select_option('#focusSkill', 'Laying On Hands')
            host.get_by_role('button', name='Agile', exact=True).click()
        host.click('#unitForm .primary')
    host.reload()
    host.wait_for_function('state?.deploy==="A"')
    host.select_option('#playerSide', 'A')
    host.click('#libOpen')
    host.click('[data-unit="1"]')
    expect(host.locator('#focusSkill')).to_have_value('Laying On Hands')
    capture(host, 'builder')
    host.click('#libUse')
    peer.wait_for_function('state.reserve.length===11')
    assert peer.evaluate('state.reserve.find(x=>x.id==="a2").focus') == 'Laying On Hands'
    assert host.evaluate('state.reserve') == peer.evaluate('state.reserve')
    host.click('#libOpen')
    host.click('#importOpen')
    host.fill('#importText', '{')
    host.click('#importPreview')
    expect(host.locator('#importError')).to_contain_text('Invalid JSON')
    sample = b'{"warband-name":"Example","models":[{"model-id":"m","model-name":"Scout","stat-move":"6\\u0022/Infantry","stat-melee":"0","stat-ranged":"+2","stat-armour":"-1","cost":{"ducats":50,"glory":1},"equipment":[{"equipment-name":"Rifle","equipment-id":"r","equipment-type":"ranged weapon"}]}]}'
    host.set_input_files('#importFile', {'name':'test.json','mimeType':'application/json','buffer':sample})
    host.click('#importPreview')
    expect(host.locator('#importSummary')).to_contain_text('50D')
    host.locator('#importFields input').first.fill('23')
    host.click('#importReview .primary')
    expect(host.locator('#libPick option')).to_have_count(2)
    host.click('#libUse')
    peer.wait_for_function('state.reserve.length===10')
    assert peer.evaluate('state.reserve.find(x=>x.id==="a1").gun.range') == 23
    for player, other, side, preset, name in [(peer,host,'B',2,'OP'),(host,peer,'A',0,'Tanz')]:
        player.click('#libOpen')
        player.click(f'[data-preset="{preset}"]')
        expect(player.locator('#libName')).to_have_value(name)
        if name == 'OP':
            capture(player, 'presets')
        player.click('#libUse')
        other.wait_for_function(f'state.names?.{side}==="{name}"')
    assert len(peer.evaluate('state.reserve')) == 16
    assert host.evaluate('state.reserve') == peer.evaluate('state.reserve')
    # Deploy Tanz vs OP, then verify the caster's first-activation choice on both seats.
    for i in range(1,10):
        for page, side, x in [(host,'a',3),(peer,'b',45)]:
            if side=='b' and i>7:
                continue
            page.wait_for_function('side=>state.deploy===side',arg=side.upper())
            assert page.evaluate("p=>cmd({type:'deploy',...p})",dict(id=side+str(i),x=x,y=4*i-2))
    for page, side, choice in [(host,'A','hill1'),(peer,'B','hill2')]:
        page.wait_for_function('()=>!state.deploy')
        page.select_option('#priorityPick',choice)
        page.click('#lockPick')
        for client in (host,peer):
            client.wait_for_function('side=>state.high.locked[side]',arg=side)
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
        assert peer.evaluate("cmd({type:'end',id:'b1'})")
    assert peer.evaluate("cmd({type:'place',id:'b5',x:5.2,y:2,z:0})")
    assert peer.evaluate("cmd({type:'status',id:'a1',status:'Down'})")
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
        for roster in range(2):
            for camera in ('#angle', '#orbit', '#topView'):
                page.click(camera)
                page.click('#more')
                page.click('#fit')
                box = page.locator('#board').bounding_box()
                assert 0 <= box['x'] <= width - box['width'], box
                assert 0 <= box['y'] <= height - box['height'], box
                assert abs(box['width'] * .75 - box['height']) < .1 and box['width'] > 300
            page.click('#toggleRoster')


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
    page.click('[data-id="a1"]')
    page.click('[data-id="a1"] + #rosterActivate')
    page.wait_for_function("state.active === 'a1'")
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
    expect(page.locator('[data-model="a1"] .xray')).to_have_count(0)
    page.keyboard.press('q')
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
    assert page.evaluate("cmd({type:'place',id:'a1',x:18,y:10,z:3})")
    page.click('#orbit')
    page.keyboard.press('q')
    assert page.evaluate('yaw') == 0
    page.keyboard.press('e')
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

    page.mouse.move(*roof(18))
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
        page.select_option('#playerSide', role)
    a, b = pages[0], pages[-1]
    expect(a.locator('#coachTitle')).to_contain_text('Deploy')
    if not shared:
        expect(b.locator('#coachTitle')).to_contain_text('Waiting')
        b.click('#guideToggle')
        expect(a.locator('#coach')).to_be_visible()
        b.reload(wait_until='domcontentloaded')
        expect(b.locator('#guideToggle')).to_have_text('Guide off')
        expect(b.locator('#coach')).to_be_hidden()
        b.click('#guideToggle')
        b.select_option('#playerSide','B')
    if shared:
        for height in (48, 36):
            a.click('#scenario')
            expect(a.locator('#board')).to_have_attribute('viewBox', f'0 0 48 {height}')
            rect = a.locator('#board').bounding_box()
            assert abs(rect['width'] * height / 48 - rect['height']) < .1
    for i in range(1, 10):
        for page, side, x in [(a, 'a', 10), (b, 'b', 38)]:
            page.wait_for_function('side => state.deploy === side', arg=side.upper())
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
                expect(ghost).to_be_visible()
                page.click('#topView')
            else:
                board.click(position=dict(x=x * unit, y=(i * 4 - 2) * unit))
            expect(page.locator('#confirmDeploy')).to_be_enabled()
            page.click('#confirmDeploy')
    for page, side, choice in [(a, 'A', 'hill1'), (b, 'B', 'hill2')]:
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
                check_injury_review(browser, base + '?room=sandbox-review')
                match(browser, base + '?room=solo', True)
                match(browser, base + '?room=pair', False)
                check_builder(browser, base + '?room=builder')
                browser.close()
            print('Fit, hotseat and two-seat checks passed')
        finally:
            server.terminate()
