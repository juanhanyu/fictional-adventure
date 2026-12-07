"""Apply exact-once string replacements to a file, preserving its CRLF/LF style.

Usage: python apply_edits.py <target-file> <edits.py>
edits.py must define EDITS = [(old, new), ...] written with plain '\n' newlines.
"""
import runpy
import sys

target, edits_path = sys.argv[1], sys.argv[2]
edits = runpy.run_path(edits_path)['EDITS']
src = open(target, 'r', encoding='utf-8', newline='').read()
crlf = '\r\n' in src
for i, (old, new) in enumerate(edits):
    o = old.replace('\r\n', '\n')
    n = new.replace('\r\n', '\n')
    if crlf:
        o = o.replace('\n', '\r\n')
        n = n.replace('\n', '\r\n')
    cnt = src.count(o)
    if cnt != 1:
        print(f'EDIT {i} FAILED: found {cnt} occurrences of:\n{old[:300]}')
        sys.exit(1)
    src = src.replace(o, n)
open(target, 'w', encoding='utf-8', newline='').write(src)
print(f'applied {len(edits)} edits to {target} (crlf={crlf})')
