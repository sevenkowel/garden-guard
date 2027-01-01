# 草图交稿用的图：python3 -W ignore scripts/kat/three.py g|m|l|x … → art-inbox/2027-01-01-kat/三种/逐格_<名>.jpg（每格标毫秒、头高 / 两脚）、黑影_<名>.jpg、表_<名>.txt；写「比」出几种并排的黑影
import sys; sys.path.insert(0, 'scripts/kat'); from skel import *; from moves import MOVES, KEYS; from moves3 import *; from PIL import ImageFont; from pathlib import Path
O = Path('art-inbox/2027-01-01-kat/三种'); O.mkdir(exist_ok=True); FT = lambda s: ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', s); MV = {**MOVES, **MOVES3}; KY = {**KEYS, **KEYS3}; BG = (214, 222, 232)
def phase(hits, t, h2=()):  # 这一格是蓄、起、打、冲过头还是收
    for i, (s, h, e) in enumerate(hits):
        if t <= e or i == len(hits) - 1:
            if t == h or t in h2: return i, '打中'
            last = max([h, *[q for q in h2 if s < q < e]]); z = h - t; return i, ('蓄' if z > 62 else '挥出') if t < h else '冲过头' if t - last < 40 or t < last else '收'
def grid(v, black=0):
    m, end, hits = MV[v]; f = simulate(m, 0, end); K = KY[v]; n = 6; Z = 1.5 if v == 'g' else 1.75; W, H, OX, OY = (570, 400, 285, 330) if v == 'g' else (540, 430, 262, 362) if v == 'l' else (500, 410, 245, 346); im = Image.new('RGB', (W * n, H * -(-len(K) // n) + 50), BG); d = ImageDraw.Draw(im); d.text((14, 10), NAME[v] + ('：只看黑影' if black else '：骨架逐格图　黑字 毫秒，绿字 头顶高 / 两脚距离（站直 = 100）'), font=FT(24), fill=(20, 26, 44)); tab = []
    for i, t in enumerate(K):
        J = f(t); x, y = i % n * W, i // n * H + 50; c = shrink(draw(J, Z, W, H, OX - J['pel'][0] * .5, OY)); d.line((x, y + OY, x + W, y + OY), fill=(168, 178, 192), width=2)
        k, ph = phase(hits, t, HIT2.get(v, ())) if hits else (0, PH[t]); h, w = size(J); last = hits and k == len(hits) - 1; air = J['up'] > 2; bad = not air and (h < (.8 if last or not hits else .92) or w > (.55 if last or not hits else .45)); two = J['two'] > .95 and np.linalg.norm(J['lw'] - J['rw'] + J['sd'] * WP[J['wp']]['two']) > 5; L = np.hypot(*(pr(J['tip']) - pr(J['rw']))) / WP[J['wp']]['bl']
        if black: a = c.getchannel('A'); c = Image.new('RGBA', c.size, (16, 20, 30, 255)); c.putalpha(a)
        im.paste(c, (x, y), c); col = (200, 20, 20) if ph == '打中' else (20, 26, 44); d.text((x + 8, y + 6), f'{t}　' + (f'第{k + 1}下 ' if hits else '') + ph, font=FT(19), fill=col); d.text((x + W - 104, y + 6), '空中' if air else f'{h * 100:.0f} / {w * 100:.0f}', font=FT(19), fill=(220, 0, 0) if bad else (20, 120, 60)); d.rectangle((x, y, x + W - 1, y + H - 1), outline=(176, 186, 200)); tab.append(f'{t}\t{"第%d下 " % (k + 1) if hits else ""}{ph}\t头 {h * 100:.0f}\t脚 {w * 100:.0f}\t剑看着有多长 {L * 100:.0f}%' + ('\t✗ 超线' if bad else '') + ('\t左手没握上' if two else '') + (f'\t剑尖低于地面 {J["tip"][1]:.0f}' if J['tip'][1] < -2 else ''))
    im.save(O / f'{"黑影" if black else "逐格"}_{NAME[v].split()[0]}.jpg', quality=88); return tab
def side():  # 五种并排：站着、蓄、挥出、打中、冲过头或收、最后一下，只看黑影
    R = [('a', [1312, 60, 82, 102, 156, 820]), ('b', [1860, 88, 124, 151, 240, 1291]), ('g', [2190, 116, 630, 696, 800, 1464]), ('m', [1880, 60, 90, 108, 156, 1316]), ('l', [775, 28, 48, 62, 150, 440])]; T = ['站着', '蓄', '挥出 / 沉住', '打中', '打完', '最后一下']
    W, H, Y = 470, 350, 280; im = Image.new('RGB', (W * 6 + 130, H * 5 + 46), BG); d = ImageDraw.Draw(im); [d.text((140 + i * W + 180, 8), t, font=FT(24), fill=(20, 26, 44)) for i, t in enumerate(T)]
    for r, (v, l) in enumerate(R):
        f = simulate(MV[v][0], 0, MV[v][1]); y = 46 + r * H; d.text((8, y + 130), {'a': '太刀 甲', 'b': '太刀 乙'}.get(v, NAME[v]), font=FT(28), fill=(200, 60, 20))
        for i, t in enumerate(l): J = f(t); c = shrink(draw(J, 1.42, W, H, 232 - J['pel'][0] * .8, Y)); a = c.getchannel('A'); c = Image.new('RGBA', c.size, (16, 20, 30, 255)); c.putalpha(a); im.paste(c, (130 + i * W, y), c); d.line((130 + i * W, y + Y, 130 + i * W + W, y + Y), fill=(168, 178, 192), width=2)
        d.line((0, y, im.width, y), fill=(150, 160, 176))
    im.save(O / '并排黑影.jpg', quality=90)
if __name__ == '__main__':
    if sys.argv[1] == '比': side(); sys.exit()
    for v in sys.argv[1:]:
        t = grid(v); grid(v, 1); (O / f'表_{NAME[v].split()[0]}.txt').write_text('\n'.join(t) + '\n'); print(v, '\n'.join(t))
