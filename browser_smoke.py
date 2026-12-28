"""Optional real-browser regression test against a disposable local server."""
import os
import shutil
import subprocess
from playwright.sync_api import sync_playwright, expect


def check_fit(page):
    for width, height in [(1920, 1080), (1366, 768), (1024, 768), (900, 600), (390, 844)]:
        page.set_viewport_size(dict(width=width, height=height))
        for roster in range(2):
            for camera in range(2):
                page.click('#more')
                page.click('#fit')
                box = page.locator('#board').bounding_box()
                assert 0 <= box['x'] <= width - box['width'], box
                assert 0 <= box['y'] <= height - box['height'], box
                assert abs(box['width'] * .75 - box['height']) < .1 and box['width'] > 300
                page.click('#angle')
            page.click('#toggleRoster')


def check_ledge(page):
    page.set_viewport_size(dict(width=1600, height=900))
    # Place a model just behind the north objective in this disposable match.
    page.evaluate("cmd({type:'place',id:'a1',x:16,y:6.7})")
    page.click('[data-id="a1"]')
    page.click('#activate')
    page.wait_for_function("state.active === 'a1'")
    page.click('#angle')
    expect(page.locator('[data-model="a1"] .xray')).to_be_visible()
    page.click('#angle')
    board = page.locator('#board').bounding_box()
    unit = board['width'] / 48
    x = board['x'] + 16 * unit
    page.mouse.move(x, board['y'] + 6.7 * unit)
    page.mouse.down()
    page.mouse.move(x, board['y'] + 10 * unit, steps=8)
    page.mouse.up()
    expect(page.locator('#approachOnly')).to_be_visible()
    page.click('#safeMove')
    page.wait_for_function("state.models.find(m=>m.id==='a1').z === 6")
    page.click('#undo')
    page.wait_for_function("state.models.find(m=>m.id==='a1').z === 0")


def check_orbit(page):
    # Exercise the inverse projection with real pointer events on a rotated roof.
    page.evaluate("cmd({type:'place',id:'a1',x:18,y:10,z:6})")
    page.click('#orbit')
    page.keyboard.press('q')
    assert page.evaluate('yaw') == 10
    page.keyboard.press('e')
    assert page.evaluate('yaw') == 25
    page.mouse.move(600, 400)
    page.mouse.down(button='right')
    page.mouse.move(750, 375, steps=6)
    page.mouse.up(button='right')
    assert abs(page.evaluate('yaw') - 85) < .01 and page.evaluate('pitch') > 52
    assert page.evaluate('state.models[0].z') == 6

    def roof(x):
        return page.evaluate("""x => {
          const q = project({x,y:10,z:6});
          const pt = new DOMPoint(q.x,q.y).matrixTransform(document.getElementById('world').getScreenCTM());
          return [pt.x,pt.y];
        }""", x)

    page.mouse.move(*roof(18))
    page.mouse.down()
    page.mouse.move(*roof(16), steps=8)
    page.mouse.up()
    expect(page.locator('#acceptMove')).to_be_visible()
    page.keyboard.press('e')
    page.click('#acceptMove')
    page.wait_for_function("state.models[0].spent.includes('Move')")
    m = page.evaluate('state.models[0]')
    assert abs(m['x']-16) < .12 and abs(m['y']-10) < .12 and m['z'] == 6, m
    page.click('#undo')
    page.wait_for_function("!state.models[0].spent.includes('Move')")
    page.click('#angle')
    # Exercise the same ledge alignment as Doom's Dash with a full Move.
    page.evaluate("cmd({type:'place',id:'a1',x:22.13,y:16.39,z:6})")
    page.evaluate("cmd({type:'move',id:'a1',action:'Move',points:[{x:19,y:16.39}]})")
    expect(page.locator('#decisionBar')).to_be_visible()
    expect(page.locator('#modal')).to_be_hidden()
    expect(page.locator('#safeUp')).to_be_enabled()
    page.keyboard.press('q')
    page.click('#safeUp')
    page.wait_for_function('state.models[0].z === 3')
    expect(page.locator('#decisionBar')).to_be_hidden()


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
    if shared:
        for height in (48, 36):
            a.click('#scenario')
            expect(a.locator('#board')).to_have_attribute('viewBox', f'0 0 48 {height}')
            rect = a.locator('#board').bounding_box()
            assert abs(rect['width'] * height / 48 - rect['height']) < .1
    for i in range(1, 10):
        for page, side, x in [(a, 'a', 10), (b, 'b', 38)]:
            page.wait_for_function('side => state.deploy === side', arg=side.upper())
            page.click(f'[data-id="{side}{i}"]')
            board = page.locator('#board')
            unit = board.bounding_box()['width'] / 48
            board.click(position=dict(x=x * unit, y=(i * 4 - 2) * unit))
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
                match(browser, base + '?room=solo', True)
                match(browser, base + '?room=pair', False)
                browser.close()
            print('Fit, hotseat and two-seat checks passed')
        finally:
            server.terminate()
