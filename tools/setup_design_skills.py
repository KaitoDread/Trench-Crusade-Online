"""Install only the two pinned upstream skill folders. Never run upstream hooks or installers."""
from pathlib import Path
import shutil
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1] / '.agents' / 'skills'
pins = [
    ('pbakaus/impeccable', '5b8a57f563a217cdae9328ffe7adaae972be7b5c',
     '.agents/skills/impeccable', ['LICENSE', 'NOTICE.md']),
    ('nextlevelbuilder/ui-ux-pro-max-skill', '336a501bafa5d34c3d91f39b45d35636d410252b',
     '.claude/skills/ui-ux-pro-max', ['LICENSE']),
]


def install(repo, rev, folder, notices):
    dest = root / Path(folder).name
    if dest.exists():
        stamp = dest / 'UPSTREAM'
        if stamp.is_file() and stamp.read_text().strip() == rev and (dest / 'SKILL.md').is_file():
            print('Already installed', dest.name)
            return
        raise SystemExit(f'Existing folder left unchanged. Review {dest} before updating.')
    with tempfile.TemporaryDirectory() as tmp:
        def git(*args):
            return subprocess.check_output(['git', *args], cwd=tmp, text=True).strip()

        git('init', '-q')
        git('fetch', '-q', '--depth=1', '--no-tags', f'https://github.com/{repo}.git', rev)
        if git('rev-parse', 'FETCH_HEAD') != rev:
            raise SystemExit('Upstream revision mismatch')
        git('restore', '--source=FETCH_HEAD', '--', folder, *notices)
        tree = Path(tmp) / folder
        if any(p.is_symlink() for p in tree.rglob('*')) or not (tree / 'SKILL.md').is_file():
            raise SystemExit('Unexpected skill structure')
        for name in notices:
            shutil.copyfile(Path(tmp) / name, tree / name)
        (tree / 'UPSTREAM').write_text(rev + '\n')
        shutil.copytree(tree, dest)
        print('Installed', dest.name, rev)


if __name__ == '__main__':
    for pin in pins:
        install(*pin)
