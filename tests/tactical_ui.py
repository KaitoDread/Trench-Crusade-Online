"""Run from repository root. Private Companion exports remain optional."""
import json
import os
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright, expect


def open_warbands(page):
    page.click('#bands')
    expect(page.locator('#muster')).to_be_visible()


def exercise(browser, url, shared):
    pages = []
    for side, height in zip(['shared'] if shared else ['A', 'B'], [720, 885]):
        page = browser.new_page(viewport=dict(width=1280, height=height), has_touch=True)
        pages.append(page)
        page.set_default_timeout(3500)
        page.add_init_script(f"sessionStorage.setItem('trenchSide','{side}')")
        page.goto(url)
        page.wait_for_function('state?.deploy==="A"')
    a, b = pages[0], pages[-1]

    def send(page, kind, **args):
        assert page.evaluate('c=>cmd(c)', dict(type=kind, **args)), (kind, args.get('id'))
        rev = page.evaluate('state.rev')
        for client in pages:
            client.wait_for_function('r=>state.rev===r&&!busy', arg=rev)

    root = Path('local-fixtures')
    for client, side, file, preset in [(a,'A','pacificrim',703595),(b,'B','blood-then-executed',709601)]:
        source = root / (file + '.json')
        if source.exists():
            send(client, 'loadBand', side=side, companion=dict(version=1,
                 source=json.loads(source.read_text('utf-8-sig')), profiles={}))
        else:
            send(client, 'loadBand', side=side, presetId=preset)
    for i, (left, right) in enumerate(zip([1, 2, 3, 4, 7], [1, 2, 3, 6, 8])):
        send(a, 'deploy', id=f'a{left}', x=3, y=3+4*i)
        send(b, 'deploy', id=f'b{right}', x=45, y=3+4*i)
    send(a, 'finishDeployment')
    for i, mid in enumerate([4,5,7,9,10,11]):
        send(b, 'deploy', id=f'b{mid}', x=42, y=3+4*i)
    for choice in ['b1', 'b2']:
        b.wait_for_selector('#dogChoice')
        b.select_option('#dogChoice', choice)
        old = b.evaluate('state.rev')
        b.click('#confirmDog')
        for client in pages:
            client.wait_for_function('r=>state.rev>r&&!busy', arg=old)
    def setup_click(selector):
        old = b.evaluate('state.rev')
        b.click(selector)
        for client in pages:
            client.wait_for_function('r=>state.rev>r&&!busy', arg=old)

    b.wait_for_selector('#teamFirst')
    if shared:
        b.set_viewport_size(dict(width=390, height=844))
        assert b.locator('#dialog').evaluate('d=>d.scrollWidth<=d.clientWidth')
        if os.getenv('TRENCH_SCREENSHOTS'):
            folder = Path(os.environ['TRENCH_SCREENSHOTS'])
            folder.mkdir(parents=True, exist_ok=True)
            b.screenshot(path=folder/'teams-phone.png')
    if not shared:
        expect(a.locator('#teamFirst')).to_have_count(0)
    assert 'b2' not in b.evaluate('state.pending.options')
    b.select_option('#teamFirst', 'b3')
    b.select_option('#teamSecond', 'b6')
    setup_click('#pairTeam')
    setup_click('#finishTeams')
    expect(b.locator('#dialog')).to_contain_text('4 Blood remaining')
    if os.getenv('TRENCH_SCREENSHOTS'):
        folder = Path(os.environ['TRENCH_SCREENSHOTS'])
        folder.mkdir(parents=True, exist_ok=True)
        b.locator('#dialog').screenshot(path=folder/('wear-shared.png' if shared else 'wear-online.png'))
    b.select_option('#wearTarget', 'b9')
    setup_click('#assignWear')
    b.reload()
    b.wait_for_selector('#wearTarget')
    assert b.evaluate("state.pending.remaining===3 && !state.pending.options.includes('b9')")
    if shared:
        send(b, 'requestUndo', confirm=True)
    else:
        send(b, 'requestUndo')
        send(a, 'confirmUndo')
    expect(b.locator('#dialog')).to_contain_text('4 Blood remaining')
    for mid in ['b4','b5','b9','b11']:
        b.select_option('#wearTarget', mid)
        setup_click('#assignWear')
    if shared:
        b.set_viewport_size(dict(width=1280, height=720))
    b.reload()
    b.wait_for_selector('#priorityPick')
    assert b.evaluate('!state.pending && state.models.reduce((n,m)=>n+m.blood,0)===4')
    send(a, 'priority', side='A', objective='hill1')
    send(b, 'priority', side='B', objective='hill2')
    a.keyboard.press('Tab')
    ranges = {cell.get_attribute('data-threat'): cell.inner_text()
              for cell in a.locator('[data-threat]').all()}
    assert ranges['a2'] == '48″' and ranges['a7'] == '8″'
    a.keyboard.press('Tab')
    assert ranges['a3'] == '—' and ranges['a1'] == '16″'
    assert ranges['b3'] == '48″' and ranges['b6'] == '16″'
    aura = a.locator('[data-fanfare=a4]')
    expect(aura).to_have_count(1)
    assert a.evaluate("Math.abs(+document.querySelector('[data-fanfare=a4]').getAttribute('r')-4-state.models.find(m=>m.id==='a4').r)<1e-6")
    before = aura.get_attribute('cx')
    expect(b.locator('[data-onward=b10]')).to_have_count(1)
    open_warbands(b)
    b.click('#muster [data-id=b10]')
    b.keyboard.press('Escape')
    send(b, 'activate', id='b10')
    b.click('#tabSpecial')
    expect(b.locator('[data-skill="God is With Us!"][data-recipient=a4]')).to_have_count(0)
    b.click('[data-skill="God is With Us!"][data-recipient=b10]')
    for client in pages:
        client.wait_for_function("state.pending?.target==='b10'&&!busy")
    send(b, 'cancelRoll', key=b.evaluate('state.pending.key'))
    send(b, 'end', id='b10')
    send(a, 'place', id='a4', x=8, y=3)
    assert before != aura.get_attribute('cx')
    send(a, 'status', id='a4', status='Out')
    expect(aura).to_have_count(0)
    if shared:
        send(a, 'requestUndo', confirm=True)
    else:
        send(a, 'requestUndo')
        send(b, 'confirmUndo')
    expect(aura).to_have_count(1)
    a.reload()
    expect(aura).to_have_count(1)
    open_warbands(a)
    a.click('#muster [data-id=a1]')
    a.keyboard.press('Escape')
    expect(a.locator('#profile .stats')).to_have_count(1)
    assert 'Ducats' not in a.locator('#profile').inner_text()
    expect(a.locator('#manualTools')).not_to_have_attribute('open','')
    expect(a.locator('#profile .piece[data-instance]')).to_have_count(
        a.evaluate('me().equipment.length'))
    a.locator('#profile [data-type]').focus()
    expect(a.locator('#ruleHint')).to_contain_text(a.evaluate('me().role'))
    passive = a.locator('#profile .passive[data-rule=ab_mementomori]')
    for action in (passive.hover, passive.focus, passive.tap):
        action()
        expect(a.locator('#ruleHint')).to_be_visible()
    a.click('#ruler')
    snapshot = a.evaluate('[selected,state.rev,state.active]')
    a.click('#board', position=dict(x=150, y=150))
    a.click('#board', button='right')
    assert a.evaluate('[selected,state.rev,state.active]') == snapshot
    assert a.evaluate("!tool&&!drag&&!pan&&!rulerDrag&&board.dispatchEvent(new MouseEvent('contextmenu',{cancelable:true}))")
    expect(a.locator('#rulerLayer')).to_have_count(0)
    a.click('[data-model=a4] circle[fill="transparent"]', force=True)
    assert a.evaluate("selected==='a4'")
    # Exercise the same action controls as a player, then cancel before rolling.
    for client, mid, selector, expected in [(b, 'b6', '[data-skill="Fortify"]', 'special'),
                                             (a, 'a2', '#dash', 'dash')]:
        open_warbands(client)
        client.click('#muster [data-id='+mid+']')
        client.keyboard.press('Escape')
        if mid == 'b6':
            setup_click('#houndAction')
            setup_click('#houndAction')
            assert b.evaluate("state.active==='b3'")
            setup_click('#houndAction')
        else:
            send(client, 'activate', id=mid)
        if mid == 'b6':
            expect(client.locator('#profile')).to_contain_text('Dug In')
            client.click('#tabSpecial')
        else:
            client.check('#engineBoost')
        client.click(selector)
        for other in pages:
            other.wait_for_function('kind=>state.pending?.kind===kind&&!busy', arg=expected)
        if mid == 'a2':
            assert client.evaluate('state.pending.boost && state.pending.mod >= 2')
        send(client, 'cancelRoll', key=client.evaluate('state.pending.key'))
        send(client, 'end', id=mid)
    send(b, 'place', id='b6', x=5.2, y=11)
    send(b, 'status', id='b6', status='Down')
    open_warbands(a)
    a.click('#muster [data-id=a3]')
    a.keyboard.press('Escape')
    send(a, 'activate', id='a3')
    a.click('#tabSpecial')
    a.click('[data-skill="Grind To Dust"][data-recipient=b6]')
    for client in pages:
        client.wait_for_function("state.pending?.kind==='grind'&&!busy")
        assert not client.evaluate("state.models.find(m=>m.id==='b6').dugIn || false")
    send(a, 'cancelRoll', key=a.evaluate('state.pending.key'))
    send(a, 'end', id='a3')
    send(b, 'place', id='b2', x=5, y=3)
    send(b, 'blood', id='b2', delta=1)
    open_warbands(b)
    b.click('#muster [data-id=b2]')
    b.keyboard.press('Escape')
    b.click('#houndAction')
    b.wait_for_function("state.active==='b2'&&!busy")
    for mid in ['b8','b2']:
        b.click('#houndAction')
        b.wait_for_function('mid=>state.active===mid&&!busy', arg=mid)
    send(b, 'fight', id='b2', target='a1', weapon=1)
    expect(b.locator('#dialog')).to_contain_text('Strength Through Pain')
    assert b.evaluate("state.pending.stage==='roll'")
    send(b, 'cancelRoll', key=b.evaluate('state.pending.key'))
    send(b, 'end', id='b2')
    open_warbands(a)
    a.click('#muster [data-id=a1]')
    a.keyboard.press('Escape')
    send(a, 'activate', id='a1')
    if not shared:
        a.click('[data-model=b1] circle[fill="transparent"]', force=True)
        assert a.evaluate("inspectedId==='b1'&&selected==='a1'")
        a.click('#returnModel')
        for page, mid in [(a,'b1'), (b,'b1'), (b,'a1'), (a,'b2'), (a,'b8')]:
            open_warbands(page)
            page.click('#muster [data-id='+mid+']')
            page.keyboard.press('Escape')
            expect(page.locator('#inspection')).to_be_visible()
            expect(page.locator('#inspection .tile button:enabled')).to_have_count(0)
            if mid == 'b2':
                expect(page.locator('#inspection')).to_contain_text('Channelled Sorrow')
                expect(page.locator('#inspection')).to_contain_text('Strength Through Pain')
            if mid == 'b8':
                expect(page.locator('#inspection')).to_contain_text('Agile (Attack Companion)')
            if mid == 'b1':
                expect(page.locator('#inspection .tile').filter(has_text='Hold Your Fire')).to_contain_text('Inspect only')
            assert page.evaluate("state.active==='a1'")
            page.click('#returnModel')
    a.click('#tabSpecial')
    a.click('[data-skill="Loudspeakers"]')
    a.wait_for_function('!!state.pending')
    if not shared:
        b.wait_for_function('!!state.pending')
        open_warbands(b)
        b.click('#muster [data-id=b1]')
        b.keyboard.press('Escape')
        b.click('#returnModel')
        open_warbands(b)
        b.click('#muster [data-id=b1]')
        b.keyboard.press('Escape')
        assert b.evaluate("inspectedId==='b1'&&state.active==='a1'&&!!state.pending")
    # A genuine Risky roll may fail. In either case both clients must agree.
    send(a,'resolveRoll',key=a.evaluate('state.pending.key'))
    if a.evaluate("state.lastRoll.modifiedTotal>=7"):
        a.wait_for_selector('#declineAdvance')
        if not shared:
            expect(b.locator('#declineAdvance')).to_have_count(0)
        while a.evaluate("state.pending?.stage==='supportMove'"):
            old = a.evaluate('state.rev')
            a.click('#declineAdvance')
            for client in pages:
                client.wait_for_function('r=>state.rev>r&&!busy',arg=old)
        send(a,'end',id='a1')
    assert all(page.evaluate('!state.active&&!state.pending') for page in pages)
    for mid in ['a4','a3','a2']:
        send(a,'status',id=mid,status='Down')
    send(a,'turn')
    expect(a.locator('#dialog')).to_contain_text('2 Ready of 5')
    expect(a.locator('#cancelRoll')).to_be_hidden()
    if not shared:
        expect(b.locator('#doRoll')).to_have_count(0)
    key = a.evaluate('state.pending.key')
    a.reload()
    a.wait_for_selector('#doRoll')
    assert a.evaluate('state.pending.key') == key
    a.click('#doRoll')
    for page in pages:
        page.wait_for_function("!busy&&!state.pending&&state.lastRoll.kind==='morale'")
    if shared:
        send(a,'requestUndo',confirm=True)
    else:
        send(a,'requestUndo')
        send(b,'confirmUndo')
    assert all(page.evaluate('state.turn===1&&!state.pending') for page in pages)
    for page in pages:
        page.close()


def forced_order(browser, url):
    import sys
    sys.path.insert(0, str(Path(__file__).parent))
    from browser_smoke import paired_room
    pages, send = paired_room(browser, url)
    a,b = pages
    for page, side in zip(pages, ['A','B']):
        send(page,type='loadBand',side=side,presetId=709601)
    send(a,type='deploy',id='a1',x=3,y=3)
    send(b,type='deploy',id='b3',x=45,y=3)
    send(a,type='finishDeployment')
    send(b,type='deploy',id='b6',x=45,y=7)
    send(b,type='finishDeployment')
    send(b,type='pairTeam',first='b3',second='b6',key=b.evaluate('state.pending.key'))
    send(b,type='assignWear',choice='b6',key=b.evaluate('state.pending.key'))
    send(a,type='priority',side='A',objective='hill1')
    send(b,type='priority',side='B',objective='hill2')
    send(b,type='place',id='b3',x=9,y=3)
    a.click('#diceTray summary')
    a.click('[data-morale=A]')
    a.wait_for_function("state.pending?.kind==='morale'&&!busy")
    expect(a.locator('#dialog')).to_contain_text('Standing Leader +1D')
    send(a,type='cancelRoll',key=a.evaluate('state.pending.key'))
    a.click('#diceTray summary')
    open_warbands(a)
    a.click('#muster [data-id=a1]')
    a.keyboard.press('Escape')
    send(a,type='activate',id='a1')
    a.click('#tabSpecial')
    a.click('[data-skill="Hold Your Fire!"][data-recipient=b3]')
    expect(a.locator('#forcedJoint')).to_have_count(0)
    expect(b.locator('#forcedJoint')).to_be_visible()
    b.reload()
    b.wait_for_selector('#forcedJoint')
    if os.getenv('TRENCH_SCREENSHOTS'):
        b.screenshot(path=Path(os.environ['TRENCH_SCREENSHOTS'])/'forced-order.png')
    b.click('#forcedJoint')
    for page in pages:
        page.wait_for_function("state.active==='b3'&&!busy")
        assert page.evaluate("state.jointActivation.members.join()==='b3,b6'")
    send(b,type='end',id='b3')
    send(b,type='requestUndo')
    send(a,type='confirmUndo')
    assert a.evaluate("state.active==='b3'")
    for page in pages:
        page.close()


if __name__ == '__main__':
    with subprocess.Popen(['node', 'server.cjs'], env=dict(os.environ, PORT='0'),
                          stdout=subprocess.PIPE, text=True) as server:
        try:
            base = server.stdout.readline().strip().split()[-1].split('?')[0]
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
                exercise(browser, base+'?room=tactical-pair', False)
                exercise(browser, base+'?room=tactical-solo', True)
                forced_order(browser, base+'?room=forced-order')
                browser.close()
        finally:
            server.terminate()
