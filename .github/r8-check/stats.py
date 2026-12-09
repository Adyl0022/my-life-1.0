"""Counts how much of the app's code R8 renamed, from mapping.txt.

Play's own figure is worked out on its side, so this is an estimate to compare builds, not Play's number.
Usage: python3 stats.py mapping.txt
"""
import re
import sys

cls_total = cls_renamed = m_total = m_renamed = 0
cur_renamed = False
head = re.compile(r'^(\S+) -> (\S+):$')
member = re.compile(r'^\s+(?:\d+:\d+:)?(\S+) ([^\s(]+)(\([^)]*\))?(?::\d+(?::\d+)?)? -> (\S+)$')

with open(sys.argv[1], encoding='utf-8', errors='replace') as f:
    for line in f:
        if line.startswith('#'):
            continue
        h = head.match(line)
        if h:
            cls_total += 1
            orig, new = h.group(1), h.group(2)
            cur_renamed = orig != new
            cls_renamed += cur_renamed
            continue
        m = member.match(line)
        if m and m.group(3) is not None:  # methods only
            name, new = m.group(2), m.group(4)
            if name in ('<init>', '<clinit>'):
                continue
            m_total += 1
            m_renamed += name.split('.')[-1] != new

pc = lambda a, b: (100.0 * a / b) if b else 0.0
print(f'Classes renamed: {cls_renamed} of {cls_total} ({pc(cls_renamed, cls_total):.1f}%)')
print(f'Methods renamed: {m_renamed} of {m_total} ({pc(m_renamed, m_total):.1f}%)')
