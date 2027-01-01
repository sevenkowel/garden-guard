# 填拳头的位置：python3 scripts/kat/sethand.py m 13:-44,41 14:36,47 …（离骨架的手几个像素，用 zoomhand.py 读）
import sys, re; p = 'scripts/kat/take.py'; s = open(p).read(); v = sys.argv[1]
for a in sys.argv[2:]:
    n, q = a.split(':'); x, y = q.split(','); s = re.sub(rf"\('{v}', {n}\): \(-?\d+, -?\d+\), ", '', s, count=1) if re.search(rf"HAND = \{{[^}}]*\('{v}', {n}\): \(-?\d+, -?\d+\), ", s) else s
    s = s.replace('HAND = {', f"HAND = {{('{v}', {n}): ({x}, {y}), ", 1)
open(p, 'w').write(s)
