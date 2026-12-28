"""Optional real-browser regression test against a disposable local server."""
import os
import shutil
import subprocess
from playwright.sync_api import sync_playwright, expect


def check_fit(page):
    for width, height in [(1366, 768), (1024, 768), (900, 600), (390, 844)]:
        page.set_viewport_size(dict(width=width, height=height))
        for roster in range(2):
            for camera in range(2):
                page.click('#more')
                page.click('#fit')
                box = page.locator('#board').bounding_box()
                assert 0 <= box['x'] <= width - box['width'], box
                assert 0 <= box['y'] <= height - box['height'], box
                assert box['width'] == box['height'] > 300
                page.click('#angle')
            page.click('#toggleRoster')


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
    for i in range(1, 10):
        for page, side, x in [(a, 'a', 12), (b, 'b', 36)]:
            page.wait_for_function('side => state.deploy === side', arg=side.upper())
            page.click(f'[data-id="{side}{i}"]')
            board = page.locator('#board')
            unit = board.bounding_box()['width'] / 48
            board.click(position=dict(x=x * unit, y=i * 4 * unit))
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
