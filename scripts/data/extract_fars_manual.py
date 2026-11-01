"""Extract the publisher's MIME-wrapped 2023 manual; preserve the raw response."""
import argparse
from email import policy
from email.parser import BytesParser
import hashlib
import json
from pathlib import Path

from acquire import ROOT
from profile import asset_bytes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('--asset', default='coding-2023.pdf')
    parser.add_argument('--filename', default='813695.pdf')
    parser.add_argument('--record', default='FARS_DOCUMENTATION.json')
    args = parser.parse_args()
    manifest = json.loads(args.manifest.read_text())
    asset = next(a for a in manifest['assets'] if a['name'] == args.asset)
    data = asset_bytes(asset)
    boundary_line = data.split(b'\r\n', 1)[0]
    if not boundary_line.startswith(b'--') or b'"' in boundary_line:
        raise ValueError('Expected MIME boundary')
    message = BytesParser(policy=policy.default).parsebytes(
        b'Content-Type: multipart/form-data; boundary="' + boundary_line[2:]
        + b'"\r\nMIME-Version: 1.0\r\n\r\n' + data)
    parts = list(message.iter_parts())
    if len(parts) != 1 or parts[0].get_filename() != args.filename:
        raise ValueError('Unexpected manual part identity/count')
    pdf = parts[0].get_payload(decode=True)
    if not pdf.startswith(b'%PDF-'):
        raise ValueError('Expected PDF payload')
    target = ROOT/'data/staging'/manifest['run_id']/(Path(args.asset).stem+'-extracted.pdf')
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        if target.read_bytes() != pdf:
            raise ValueError('Existing derivative differs')
    else:
        with target.open('xb') as handle:
            handle.write(pdf)
        target.chmod(0o444)
    record = {
        'source_url': asset['request_url_redacted'],
        'raw_path': asset['path'], 'raw_sha256': asset['sha256'], 'raw_bytes': len(data),
        'extracted_path': str(target.relative_to(ROOT)),
        'extracted_sha256': hashlib.sha256(pdf).hexdigest(), 'extracted_bytes': len(pdf),
        'extraction_script_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        'transformation': f'Python email MIME parser; sole filename {args.filename} part extracted, '
                          'without altering PDF payload. Original HTTP body and manifest '
                          'status preserved. Documentation derivative only; '
                          'zero curated data rows.'}
    if Path(args.record).name != args.record or not args.record.endswith('.json'):
        raise ValueError('Expected JSON record filename')
    (ROOT/'docs/data'/args.record).write_text(json.dumps(record, indent=2)+'\n')
    print('Verified raw checksum and extracted manual; no data records curated or loaded.')


if __name__ == '__main__':
    main()
