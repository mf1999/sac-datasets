#!/usr/bin/env python3
"""Check that the shared blocks of the two dataset pages are identical.

Both pages wrap each shared block (license, authors, contact, funding, ...) in
    <!-- shared:NAME --> ... <!-- /shared:NAME -->
This script compares the blocks of reid/index.html and mot/index.html byte for byte,
after removing the indentation of each line. It exits 1 and prints a diff when
- a block differs between the two pages,
- a block name is on one page only,
- a block opens without a close (or the reverse), or a name repeats on one page,
- no block is found at all.

Usage: python3 tools/check_shared.py [PAGE_A PAGE_B]   (default: reid/index.html mot/index.html)
Standard library only.
"""
import difflib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OPEN = re.compile(r'<!--\s*shared:([\w-]+)\s*-->')
CLOSE = re.compile(r'<!--\s*/shared:([\w-]+)\s*-->')


def blocks(path):
    """Return ({name: [lines]}, [errors]) for one page."""
    text = path.read_text(encoding='utf-8')
    found, errors = {}, []
    for m in OPEN.finditer(text):
        name = m.group(1)
        end = re.compile(r'<!--\s*/shared:' + re.escape(name) + r'\s*-->').search(text, m.end())
        if not end:
            errors.append(f'{path.name}: shared:{name} has no closing marker')
            continue
        if name in found:
            errors.append(f'{path.name}: shared:{name} appears more than once')
            continue
        body = text[m.end():end.start()]
        if OPEN.search(body):
            errors.append(f'{path.name}: shared:{name} contains another shared block')
        found[name] = [line.strip() for line in body.strip('\n').splitlines() if line.strip()]
    for m in CLOSE.finditer(text):
        if m.group(1) not in found and not any(e.startswith(f'{path.name}: shared:{m.group(1)} ') for e in errors):
            errors.append(f'{path.name}: /shared:{m.group(1)} closes a block that never opened')
    return found, errors


def main(argv):
    a, b = (Path(p) for p in argv[1:3]) if len(argv) == 3 else (ROOT / 'reid/index.html', ROOT / 'mot/index.html')
    ba, ea = blocks(a)
    bb, eb = blocks(b)
    errors = ea + eb
    if not ba and not bb:
        errors.append('no shared blocks found on either page')
    for name in sorted(set(ba) ^ set(bb)):
        errors.append(f'shared:{name} is only on {a if name in ba else b}')
    for name in sorted(set(ba) & set(bb)):
        if ba[name] != bb[name]:
            diff = difflib.unified_diff(ba[name], bb[name], f'{a}:shared:{name}', f'{b}:shared:{name}', lineterm='')
            errors.append(f'shared:{name} differs:\n' + '\n'.join(diff))
    if errors:
        print('\n'.join(errors))
        return 1
    print(f'OK: {len(ba)} shared blocks identical ({", ".join(sorted(ba))})')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
