# 每一格的头高、两脚距离表：python3 -W ignore scripts/kat/table.py → 直接打印；'*' 是打中那格。规矩：等着打脚距 28～34%，打出去 40～45%、头顶 92～96%，最后那下最多 80% / 55%
import sys; sys.path.insert(0, 'scripts/kat'); from skel import *; from moves import MOVES, KEYS; from moves3 import MOVES3, KEYS3; MOVES = {**MOVES, **MOVES3}; KEYS = {**KEYS, **KEYS3}
for v in sys.argv[1:] or 'agml':
    m, end, hits = MOVES[v]; H = [h[1] for h in hits]; out = []
    for t in KEYS[v]:
        J = m.pose(t); h, w = size(J); last = hits and t >= hits[-1][0]; hit = any(abs(t - q) <= 4 for q in H); air = J['up'] > 2; bad = '' if air else ('矮' if h < (.795 if last else .92) else '') + ('宽' if w > (.555 if last else .455) else '') + ('窄' if hit and not last and w < .40 else ''); out.append(f"{t}{'*' if hit else ''}:{h * 100:.0f}/{w * 100:.0f}{'空' if air else ''}{bad and '【' + bad + '】'}")
    print(v, '  '.join(out))
