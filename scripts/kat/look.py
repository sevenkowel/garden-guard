# 看小人：python3 scripts/kat/look.py a [从 到 隔几毫秒] → art-inbox/2027-01-01-kat/tmp/look_a.jpg、轨迹 path_a.jpg
import sys; sys.path.insert(0, 'scripts/kat'); from skel import *; from moves import MOVES; from moves3 import MOVES3, NAME; MOVES = {**MOVES, **MOVES3}
v = sys.argv[1]; m, end, hits = MOVES[v]; a, b, st = (int(x) for x in (sys.argv[2:5] or [0, end, 34])); f = simulate(m, 0, end); T = list(range(a, b + 1, st)); O = 'art-inbox/2027-01-01-kat/tmp/'
BIG = v == 'g'; W, H, OX, OY, ZM = (400, 290, 200, 262, 1.3) if BIG else (330, 250, 160, 218, 1.5); n = 6 if BIG else 7; im = Image.new('RGB', (W * n, H * -(-len(T) // n)), (150, 170, 184)); dr = ImageDraw.Draw(im)
for i, t in enumerate(T):
    J = f(t); c = shrink(draw(J, ZM, W, H, OX, OY)); x, y = i % n * W, i // n * H; dr.line([(x, y + OY), (x + W, y + OY)], fill=(120, 140, 150)); im.paste(c, (x, y), c); h = min(hits, key=lambda q: abs(q[1] - t)); dr.text((x + 4, y + 4), f'{t}' + (' HIT' if abs(h[1] - t) <= st / 2 else ''), fill=(180, 20, 20) if abs(h[1] - t) <= st / 2 else (20, 20, 40)); z = size(f(t)); two = J['two'] > .9 and np.linalg.norm(J['lw'] - J['rw'] + J['sd'] * WP[J['wp']]['two']) > 5; last = t > hits[-1][0]; bad = z[0] < (.795 if last else .915) or z[1] > (.555 if last else .455); dr.text((x + W - 80, y + 4), f'{z[0] * 100:.0f} / {z[1] * 100:.0f}' + (' HAND' if two else '') + (f' G{J["tip"][1]:.0f}' if J['tip'][1] < 1 else ''), fill=(220, 0, 0) if bad else (30, 90, 40)); dr.rectangle([x, y, x + W - 1, y + H - 1], outline=(110, 130, 140))
im.save(O + f'look_{v}.jpg', quality=88)
DX = 520; Y0 = 470 if v == 'a' else 560; P = Image.new('RGB', (DX * len(hits) + 40, Y0 + 220), (245, 246, 248)); d = ImageDraw.Draw(P); C = {'tip': ((220, 60, 40), '剑尖'), 'rw': ((240, 150, 20), '拿剑的手'), 'hd': ((30, 90, 200), '头'), 'pel': ((20, 140, 90), '腰'), 'ra': ((120, 60, 160), '前脚'), 'la': ((120, 120, 130), '后脚')}; from PIL import ImageFont; FT = lambda s: ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', s)
d.text((20, 14), NAME[v] + '每一下的轨迹：小点隔 1/60 秒，大点是打中那一刻', font=FT(24), fill=(30, 34, 50)); x = 20
for c, t in C.values(): d.ellipse((x, 58, x + 16, 74), fill=c); d.text((x + 22, 55), t, font=FT(20), fill=c); x += 60 + len(t) * 20
for hi, (s, h, e) in enumerate(hits):
    ox, oy = 240 + hi * DX, Y0; d.text((ox - 30, Y0 + 170), f'第 {hi + 1} 下', font=FT(24), fill=(30, 34, 50))
    for k, (c, _) in C.items():
        q = [pr(f(t)[k]) * 1.5 for t in np.arange(s, e, 4.17)]; d.line([(ox + x, oy + y) for x, y in q], fill=c, width=2)
        for t in np.arange(s, e, 16.67): x, y = pr(f(t)[k]) * 1.5; r = 6 if abs(t - h) < 9 else 2.5; d.ellipse([ox + x - r, oy + y - r, ox + x + r, oy + y + r], fill=c)
P.save(O + f'path_{v}.jpg', quality=90)
