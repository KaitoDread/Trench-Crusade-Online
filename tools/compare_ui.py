"""Generate an offline visual review of two browser_smoke.py capture folders."""
import argparse
from base64 import b64encode
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('before', type=Path)
parser.add_argument('after', type=Path)
parser.add_argument('--output', type=Path, default=Path('.visual-checks/comparison.html'))
args = parser.parse_args()
if args.output.suffix.lower() != '.html':
    parser.error('Choose an HTML output file')
sections = []
for name in ['deployment', 'prone', 'actions', 'xray', 'ledge']:
    images = [(folder / (name + '.png')).read_bytes() for folder in (args.before, args.after)]
    status = 'Identical files' if images[0] == images[1] else 'Changed file · inspect both views'
    print(name, status)
    columns = ''.join(
        f'<figure><figcaption>{label}</figcaption><img alt="{name} {label}" '
        f'src="data:image/png;base64,{b64encode(image).decode()}"></figure>'
        for label, image in zip(('Before', 'After'), images))
    sections.append(f'<h2>{name.title()} <small>{status}</small></h2><section>{columns}</section>')
args.output.parent.mkdir(parents=True, exist_ok=True)
args.output.write_text("""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Trench Tabletop · Visual review</title>
<style>
body{background:#171916;color:#eee9da;font:16px system-ui;margin:3vw}
h1,h2{font-family:Georgia,serif;color:#d9bc79}small{font:14px system-ui;color:#bcc5b3}
section{display:grid;grid-template-columns:1fr 1fr;gap:12px}
figure{margin:0;min-width:0}img{display:block;width:100%;margin:8px 0}
#large:checked~section{grid-template-columns:1fr}#large:checked~section img{width:auto}
</style><h1>Trench Tabletop · Visual review</h1>
<p>File differences can include browser rendering or version text. Check the actual controls and board.</p>
<input type="checkbox" id="large"><label for="large">Stack at original size</label>
""" + ''.join(sections) + '</html>', encoding='utf-8')
