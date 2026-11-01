"""Enter an authorized key interactively; never pass it on a command line."""
import getpass
import json
import os
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / '.local/census.json'


def check_private_path():
    relative = str(TARGET.relative_to(ROOT))
    ignored = subprocess.run(['git', 'check-ignore', '-q', relative], cwd=ROOT).returncode == 0
    tracked = subprocess.check_output(['git', 'ls-files', '--', relative], cwd=ROOT).strip()
    if not ignored or tracked or TARGET.is_symlink() or TARGET.parent.is_symlink():
        raise SystemExit('Private path must be ignored, untracked, and not a symlink.')


if __name__ == '__main__':
    check_private_path()
    key = getpass.getpass('Census API key (hidden): ').strip()
    if not key or not key.isalnum():
        raise SystemExit('Expected a nonempty alphanumeric Census key; nothing saved.')
    TARGET.parent.mkdir(mode=0o700, exist_ok=True)
    os.chmod(TARGET.parent, 0o700)
    fd = os.open(TARGET, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, 'w') as handle:
        os.fchmod(handle.fileno(), 0o600)
        json.dump({'CENSUS_API_KEY': key}, handle)
    print('Saved private Census configuration; value not displayed.')
