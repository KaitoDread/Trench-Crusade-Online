"""Run from repo root with Python Playwright and Chrome or Chromium."""
import json, os, shutil, subprocess
from playwright.sync_api import sync_playwright

def match(browser, base, game, shared, index):
    pages = {}
    errors = []
    for role in (['shared'] if shared else ['A', 'B']):
        page = browser.new_page()
        pages[role] = page
        page.set_default_timeout(8000)
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.add_init_script(f"sessionStorage.setItem('trenchSide','{role}')")
        page.goto(f'{base}?room=accept-{index}-{int(shared)}')
        page.wait_for_function('state?.deploy==="A"')
    for i, command in enumerate(game['commands']):
        page = pages['shared' if shared else command['actor']]
        if i == 25:
            page.reload()
        page.wait_for_function('n=>state?.rev===n&&!busy',arg=i)
        assert page.evaluate('c=>cmd(c)',command), (i,command,page.evaluate('state.pending?.stage'))
    for page in pages.values():
        page.wait_for_function('state?.high?.finished')
    first = pages['shared' if shared else 'A']
    assert first.evaluate("cmd({type:'requestUndo',confirm:true})")
    if not shared:
        pages['B'].wait_for_function('state.undoRequest?.by==="A"')
        assert pages['B'].evaluate("cmd({type:'confirmUndo'})")
    for page in pages.values():
        page.wait_for_function('!state.high.finished && state.high.rounds.length===4')
    assert first.evaluate("cmd({type:'turn'})")
    for page in pages.values():
        page.wait_for_function('state?.high?.finished')
        assert page.evaluate('state.high.finished') == game['finished']
        assert page.evaluate('state.scores') == game['scores']
        assert page.evaluate('state.models.length===20 && state.high.rounds.length===5')
        page.close()
    assert not errors,errors
    print(shared,index,len(game['commands']),game['finished'],flush=True)

if __name__ == '__main__':
    games=json.loads(subprocess.check_output(['node','tests/acceptance.cjs']))
    boot="""const R=require('./src/room.cjs'),apply=R.applyCommand;
    R.applyCommand=(r,c)=>apply(r,c,()=>4);require('./server.cjs')"""
    with subprocess.Popen(['node','-e',boot],env=dict(os.environ,PORT='0'),
                          stdout=subprocess.PIPE,text=True) as server:
        try:
            base=server.stdout.readline().strip().split()[-1].split('?')[0]
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
                for index,game in enumerate(games):
                    for shared in [True,False]:
                        match(browser,base,game,shared,index)
                browser.close()
        finally:
            server.terminate()
