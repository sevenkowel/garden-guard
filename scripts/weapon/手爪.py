# 手爪：护圈里握着拳头的六款（01-01）。python3 -W ignore scripts/weapon/手爪.py [看]，约 5 秒，再跑 ship-dunweapon.py claw
# 图：art-inbox/2026-12-31-weapon/out/爪手_n.png（近手，看得到手背）、爪手_f.png（远手，看得到手指），六把两排：普通、森林、天空 / 海底、冰火、夜雾
# 一款出一张竖着的四格：近手、远手、只有近手的手、只有远手的手（强化光、花纹是盖在武器上的，画完把手再盖回来，手不发光）
import sys, json; from pathlib import Path; import numpy as np; from PIL import Image, ImageFilter; from scipy import ndimage as N
R = Path(__file__).resolve().parents[2]; I = R / 'art-inbox/2026-12-31-weapon/out'; O = R / 'public/_mock/武器重做/成品/手里'; W = 225 * 2; TOP = 'bfswiz'; P = 6
def key(p):
    a = np.asarray(Image.open(p).convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; bg = np.median(a[:20].reshape(-1, 3), 0)
    m = (np.minimum(r, b) - g) / (min(bg[0], bg[2]) - bg[1]); near = np.sqrt(((a - bg) ** 2).sum(-1)); pure = N.binary_dilation(near < 60, iterations=3)  # 只在洋红边上抠，紫色的刀不动
    al = np.where(pure, np.clip(1 - m, 0, 1), 1); al = np.where(al < .06, 0, al); c = (a - bg * (1 - al[..., None])) / np.maximum(al[..., None], .06); c = np.clip(c, 0, 255); e = pure & (al < 1); lim = c[..., 1] + 14; c[..., 0] = np.where(e, np.minimum(c[..., 0], np.maximum(lim, 40)), c[..., 0]); c[..., 2] = np.where(e, np.minimum(c[..., 2], np.maximum(lim, 40)), c[..., 2])
    return np.dstack([c, al * 255]).round().astype('uint8')
def big(a):  # 只留最大那块，碎点不要
    l, n = N.label(a[..., 3] > 40); k = 1 + np.argmax(N.sum(np.ones_like(l), l, range(1, n + 1))); keep = N.binary_dilation(l == k, iterations=3); a = a.copy(); a[..., 3] = np.where(keep, a[..., 3], 0); return a
def hand(a):  # 肤色那一块 + 它左边的白绷带
    r, g, b = [a[..., i].astype(float) for i in range(3)]; on = a[..., 3] > 128; mx = np.maximum(r, 1); sat = (mx - np.minimum(g, b)) / mx; w = a.shape[1]; x = np.arange(w)[None]
    sk = on & (r > 120) & (r - g > 28) & (g - b > 12) & (sat > .28) & (sat < .72) & (g / mx > .55) & (x < w * .42); sk = N.binary_opening(sk, iterations=2); l, n = N.label(sk); sz = N.sum(np.ones_like(l), l, range(1, n + 1)); k = 1 + np.argmax(sz); main1 = N.binary_dilation(l == k, iterations=9); sk = np.isin(l, [j for j in range(1, n + 1) if sz[j - 1] > 250 and (N.binary_dilation(l == j, iterations=1) & main1).any()]); near = N.binary_dilation(sk, iterations=9); sk |= np.isin(l, [j for j in range(1, n + 1) if sz[j - 1] > 250 and ((l == j) & near).any()]); sk = N.binary_closing(sk, iterations=14); sk = N.binary_opening(N.binary_fill_holes(sk), structure=N.generate_binary_structure(2, 1), iterations=16); l, n = N.label(sk); sk = l == 1 + np.argmax(N.sum(np.ones_like(l), l, range(1, n + 1))); ys, xs = np.where(sk)
    band = on & (r > 118) & (sat < .3) & (x < xs.min() + 14); yy = np.arange(a.shape[0])[:, None]; h = ys.max() - ys.min(); band &= (yy > ys.min() + h * .1) & (yy < ys.max() - h * .02); l, n = N.label(N.binary_opening(band, iterations=1)); m = sk.copy()
    if n: k = 1 + np.argmax(N.sum(np.ones_like(l), l, range(1, n + 1))); m |= N.binary_closing(l == k, iterations=5)
    m = N.binary_fill_holes(N.binary_closing(m, iterations=6)); m = N.binary_opening(m, iterations=9); m = N.binary_dilation(m, iterations=4) & on; return m, (xs.min(), ys.min(), xs.max(), ys.max())
def main():
    V = [key(I / f'爪手_{v}.png') for v in 'nf']; G = json.loads((O.parent / '握点.json').read_text()); see = []
    for i, t in enumerate(TOP):
        cs = []
        for a in V:
            H, X = a.shape[0] // 2, a.shape[1] // 3; q = big(a[i // 3 * H:(i // 3 + 1) * H, i % 3 * X:(i % 3 + 1) * X]); m, b = hand(q); im = Image.fromarray(q); cs.append((im, m, b, im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()))
        k = W / max(c[3][2] - c[3][0] for c in cs); cy = [(c[2][1] + c[2][3]) / 2 for c in cs]; tip = [c[3][2] for c in cs]  # 两张按爪尖、拳头正中对齐
        up = max(y - c[3][1] for y, c in zip(cy, cs)); dn = max(c[3][3] - y for y, c in zip(cy, cs)); w, h = W, round((up + dn) * k); cell = []
        for (im, m, b, bb), y, x in zip(cs, cy, tip):
            box = (x - w / k, y - up, x, y - up + h / k); f = lambda q: q.transform((w, h), Image.EXTENT, box, Image.BICUBIC); q = f(im.convert('RGBa')).convert('RGBA'); mm = f(Image.fromarray((m * 255).astype('uint8'))).filter(ImageFilter.GaussianBlur(1)); z = q.copy(); z.putalpha(Image.fromarray(np.minimum(np.asarray(q.getchannel('A')), np.asarray(mm)))); cell.append((q, z))
        l = [cell[0][0], cell[1][0], cell[0][1], cell[1][1]]; out = Image.new('RGBA', (w + P * 2, (h + P * 2) * 4))
        for j, q in enumerate(l): out.paste(q, (P, P + (h + P * 2) * j))
        out.save(O / f'whh_{t}_claw.webp', lossless=True); G[f'{t}_claw'] = {'w': 225, 'h': round(h / 2, 1), 'k': .6667, 'gx': 39, 'gy': round(up * k / 2, 1), 'ty': round(up * k / 2 + 11.5, 1), 'cells': 4}; see.append(out)
    (O.parent / '握点.json').write_text(json.dumps(G, ensure_ascii=False))
    if '看' in sys.argv:
        s = Image.new('RGB', (sum(q.width for q in see), max(q.height for q in see)), (90, 130, 100)); x = 0
        for q in see: s.paste(q, (x, 0), q); x += q.width
        s.resize((s.width * 2 // 3, s.height * 2 // 3)).save(R / 'art-inbox/2026-12-31-weapon/tmp/看/爪切.jpg', quality=90)
main()
