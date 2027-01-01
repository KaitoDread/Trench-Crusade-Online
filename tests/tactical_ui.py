"""Run from repository root. Private Companion exports remain optional."""
import json
import os
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright, expect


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
    source = root / 'blood-execute-709601.json'
    profiles = root / '709601-profiles.json'
    private = source.exists() and profiles.exists()
    if private:
        send(b, 'loadBand', side='B', companion=dict(version=1,
             source=json.loads(source.read_text('utf8')), profiles=json.loads(profiles.read_text('utf8'))))
    else:
        send(b, 'loadBand', side='B', presetId=707674)
    for i, (left, right) in enumerate(zip([1, 2, 3, 4, 7], [1, 2, 3, 6, 8])):
        send(a, 'deploy', id=f'a{left}', x=3, y=3+4*i)
        send(b, 'deploy', id=f'b{right}', x=45, y=3+4*i)
    send(a, 'finishDeployment')
    send(b, 'finishDeployment')
    send(a, 'priority', side='A', objective='hill1')
    send(b, 'priority', side='B', objective='hill2')
    a.keyboard.down('Tab')
    ranges = {cell.get_attribute('data-threat'): cell.inner_text()
              for cell in a.locator('[data-threat]').all()}
    assert ranges['a2'] == '48″' and ranges['a7'] == '8″'
    a.keyboard.up('Tab')
    assert ranges['a3'] == '—' and ranges['a1'] == '16″'
    if private:
        assert ranges['b3'] == '48″' and ranges['b6'] == '16″'
    aura = a.locator('[data-fanfare=a4]')
    expect(aura).to_have_count(1)
    assert a.evaluate("Math.abs(+document.querySelector('[data-fanfare=a4]').getAttribute('r')-4-state.models.find(m=>m.id==='a4').r)<1e-6")
    before = aura.get_attribute('cx')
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
    a.click('#roster [data-id=a1]')
    expect(a.locator('#profile .stats')).to_have_count(1)
    assert 'Ducats' not in a.locator('#profile').inner_text()
    passive = a.locator('#profile .passive [data-rule=ab_mementomori]')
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
    a.click('#roster [data-id=a1]')
    send(a, 'activate', id='a1')
    if not shared:
        a.click('[data-model=b1] circle[fill="transparent"]', force=True)
        assert a.evaluate("inspectedId==='b1'&&selected==='a1'")
        a.click('#returnModel')
        for page, mid in [(a,'b1'), (b,'b1'), (b,'a1')]:
            page.click('#roster [data-id='+mid+']')
            expect(page.locator('#inspection')).to_be_visible()
            expect(page.locator('#inspection .tile button:enabled')).to_have_count(0)
            if mid == 'b1':
                expect(page.locator('#inspection .tile').filter(has_text='Hold Your Fire')).to_contain_text('Manual')
            assert page.evaluate("state.active==='a1'")
            page.click('#returnModel')
    a.click('#tabSpecial')
    a.click('[data-skill="Loudspeakers"]')
    a.wait_for_function('!!state.pending')
    if not shared:
        b.wait_for_function('!!state.pending')
        b.click('#roster [data-id=b1]')
        b.click('#returnModel')
        b.click('#roster [data-id=b1]')
        assert b.evaluate("inspectedId==='b1'&&state.active==='a1'&&!!state.pending")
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
                browser.close()
        finally:
            server.terminate()
