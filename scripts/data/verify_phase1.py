"""Read-only Phase 1 Git/credential audit; emits counts and paths, never values."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import parse_qsl, urlsplit

from acquire import ROOT, now


def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, capture_output=True)


def main():
    report = {'checked_at': now(), 'checks': {}}
    checks = report['checks']
    checks['tracked_diff_whitespace'] = {'exit_code': git('diff', '--check').returncode}
    checks['cached_diff_whitespace'] = {'exit_code': git('diff', '--cached', '--check').returncode}
    tracked = set(git('ls-files', '-z').stdout.decode().strip('\0').split('\0')) - {''}
    untracked = set(git('ls-files', '--others', '--exclude-standard', '-z').stdout.decode().strip('\0').split('\0')) - {''}
    private = ROOT / '.local/census.json'
    checks['private_configuration'] = {
        'exists': private.exists(),
        'ignored': git('check-ignore', '-q', '.local/census.json').returncode == 0,
        'tracked': '.local/census.json' in tracked,
        'file_mode': oct(private.stat().st_mode & 0o777) if private.exists() else None,
        'directory_mode': oct(private.parent.stat().st_mode & 0o777)}
    protected = ('data/raw/', 'data/staging/', '.venv-data/', '.local/')
    checks['protected_tracked_paths'] = sorted(p for p in tracked if p.startswith(protected))
    checks['ignored_actual_files'] = {}
    for directory in ('data/raw', 'data/staging', '.venv-data'):
        paths = [str(p.relative_to(ROOT)) for p in (ROOT / directory).rglob('*') if p.is_file()]
        result = git('check-ignore', '--stdin', '-z') if not paths else subprocess.run(
            ['git', 'check-ignore', '--stdin', '-z'], input=('\0'.join(paths)+'\0').encode(),
            cwd=ROOT, capture_output=True)
        ignored = set(result.stdout.decode().strip('\0').split('\0')) - {''}
        checks['ignored_actual_files'][directory] = {
            'files': len(paths), 'not_ignored': sorted(set(paths)-ignored)}
    intended = [str(p.relative_to(ROOT)) for base in ('scripts/data', 'data/manifests', 'data/dictionaries', 'docs/data')
                for p in (ROOT / base).rglob('*') if p.is_file() and '__pycache__' not in p.parts
                and p.suffix != '.pyc'] + ['data/sources.json']
    checks['trackable_artifacts'] = {
        'files': len(intended),
        'unexpectedly_ignored': [p for p in intended if git('check-ignore', '-q', p).returncode == 0],
        'absent_from_tracked_or_untracked': sorted(set(intended)-tracked-untracked)}
    whitespace_failures = []
    checked = 0
    for name in sorted(untracked):
        path = ROOT / name
        if path.suffix.lower() not in {'.md', '.py', '.json', '.txt'}:
            continue
        checked += 1
        result = git('diff', '--no-index', '--check', '--', '/dev/null', name)
        # --no-index implies --exit-code: 1 with no diagnostics just means the
        # untracked file differs from /dev/null. Whitespace diagnostics are stdout.
        if result.stdout or result.stderr or result.returncode not in (0, 1):
            whitespace_failures.append(name)
    checks['untracked_whitespace'] = {'files': checked, 'failed_paths': whitespace_failures}
    # The user's leakage audit compares privately in memory. Never output key,
    # token length, matched bytes, file excerpts, or exception messages.
    try:
        secret = json.loads(private.read_text())['CENSUS_API_KEY'].encode()
        if not secret:
            raise ValueError()
    except Exception:
        checks['credential_scan'] = {'status': 'failed_private_configuration'}
    else:
        candidates = []
        for directory, dirs, files in os.walk(ROOT):
            relative = Path(directory).relative_to(ROOT)
            dirs[:] = [d for d in dirs if d not in {'.venv-data', 'node_modules', '__pycache__'}
                       and not (relative == Path('.git') and d != 'logs')
                       and not (relative == Path('.') and d == '.local')]
            candidates.extend(Path(directory)/f for f in files if not (Path(directory)/f).is_symlink())
        leaked_paths = []
        suspicious_query_paths = []
        token_query = re.compile(rb'(?:[?&]|&amp;)(?:key|api_key|token)=[A-Za-z0-9_%.-]{16,}', re.I)
        logs = []
        for path in candidates:
            if path == private:
                continue
            if 'logs' in path.parts or path.suffix == '.log':
                logs.append(str(path.relative_to(ROOT)))
            # Stream large raw files, retaining overlap for cross-chunk matches.
            found, suspicious, tail = False, False, b''
            with path.open('rb') as handle:
                while chunk := handle.read(1024*1024):
                    if secret in tail + chunk:
                        found = True
                    if token_query.search(tail + chunk):
                        suspicious = True
                    tail = (tail + chunk)[-max(len(secret)-1, 512):]
            if found:
                leaked_paths.append(str(path.relative_to(ROOT)))
            if suspicious:
                suspicious_query_paths.append(str(path.relative_to(ROOT)))
        checks['credential_scan'] = {'status': 'complete', 'files_scanned': len(candidates),
                                     'leaked_paths': leaked_paths, 'log_paths_scanned': logs,
                                     'suspicious_long_query_token_paths': suspicious_query_paths,
                                     'scope': 'workspace files, raw/staging, Git logs; excludes private configuration, venv, node_modules, caches, Git objects'}
        del secret
    unsafe_urls = []
    manifests = sorted((ROOT/'data/manifests').glob('*.json'))
    for path in manifests:
        manifest = json.loads(path.read_text())
        for asset in manifest['assets']:
            for field in ('request_url_redacted', 'final_url_redacted'):
                url = asset.get(field, '')
                if any(value != 'REDACTED' for key, value in parse_qsl(urlsplit(url).query)
                       if key.lower() in {'key', 'api_key', 'token'}):
                    unsafe_urls.append({'manifest': path.name, 'asset': asset['name'], 'field': field})
    checks['manifest_url_redaction'] = {'manifests_checked': len(manifests), 'unsafe_fields': unsafe_urls}
    checks['tracked_and_untracked_counts'] = {'tracked': len(tracked), 'untracked_nonignored': len(untracked)}
    config = checks['private_configuration']
    scan = checks['credential_scan']
    report['passed'] = all((
        checks['tracked_diff_whitespace']['exit_code'] == 0,
        checks['cached_diff_whitespace']['exit_code'] == 0,
        config['exists'], config['ignored'], not config['tracked'],
        config['file_mode'] == '0o600', config['directory_mode'] == '0o700',
        not checks['protected_tracked_paths'],
        all(not d['not_ignored'] for d in checks['ignored_actual_files'].values()),
        not checks['trackable_artifacts']['unexpectedly_ignored'],
        not checks['trackable_artifacts']['absent_from_tracked_or_untracked'],
        not whitespace_failures, scan['status'] == 'complete',
        not scan.get('leaked_paths'), not scan.get('suspicious_long_query_token_paths'),
        not unsafe_urls))
    target = ROOT/'docs/data/git_verification.json'
    target.write_text(json.dumps(report, indent=2)+'\n')
    print(json.dumps(report, indent=2))
    sys.exit(0 if report['passed'] else 1)


if __name__ == '__main__':
    main()
