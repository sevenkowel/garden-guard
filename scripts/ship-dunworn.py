# 雾海传说的拳套、臂铠：戴着它的整个人（12-31 主人：「拳套现在是贴上去的，看起来太奇怪了」，所以人和家伙一起画，不再另外盖一张）
#   python3 -W ignore scripts/ship-dunworn.py [哪几款，如 w_glv i_arm] [看]    （一款约 8 秒；加「看」多存一张和旧图叠着的对位图）
#   原料 public/_mock/武器重做/成品/戴着/<款>_<r 跑|s 站跳倒|a 普攻前半|b 普攻后半>.png（一张六格 3×2）和 <款>_limb.png（技能用的「戴着的小臂」，一张六块）
#   → sprites/dun/wn_<款>.webp、wn_<款>_s.webp（旧手机） + public/js/dun/worn-art.js（自动生成，别手改）
#   旧图（成品/人/）只拿来对位：裤子和鞋对齐，脚、头在哪儿就能照用
import json, sys; from pathlib import Path; import numpy as np; from PIL import Image; from scipy import ndimage as nd
R = Path(__file__).resolve().parents[1]; A = R / 'public/_mock/武器重做/成品'; O = R / 'public/sprites/dun'; LOOK = R / 'art-inbox/2026-12-31-weapon/tmp/看'
FIX = json.loads((R / 'scripts/weapon/戴着改.json').read_text()) if (R / 'scripts/weapon/戴着改.json').exists() else {}  # 自动对不准的：{"w_glv_a3": [往右挪, 往下挪]}；六款的过渡姿势是照同一张改的，写 "arm_c0" 就是六款都挪
HOLD = json.loads((R / 'scripts/weapon/戴着手.json').read_text())  # 每张姿势里两只家伙在哪儿：[护腕口 x, y, 拳尖 x, y]，先远手后近手；人工标的，六款共用。c 开头的从脚底量，别的和旧图同一个框。强化的光、附魔的花纹照它贴
r1 = lambda v: round(float(v), 1)
def clean(im):
    a = np.array(im.convert('RGBA')); al = a[..., 3].astype(int); al[al < 24] = 0; al[al > 236] = 255; a[..., 3] = al
    lab, n = nd.label(al > 0, np.ones((3, 3))); sz = nd.sum(al > 0, lab, range(1, n + 1)); bad = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s < 60]); a[bad] = 0; a[a[..., 3] == 0] = 0; return a
def cells(a, cols=3, rows=2):  # 按一整块一整块归格，越过格子线的手脚不会被切断
    lab, n = nd.label(a[..., 3] > 0, np.ones((3, 3))); H, W = a.shape[:2]; out = [np.zeros_like(a) for _ in range(cols * rows)]
    big = [(i + 1, s) for i, s in enumerate(nd.sum(a[..., 3] > 0, lab, range(1, n + 1)))]; cen = nd.center_of_mass(a[..., 3] > 0, lab, [i for i, _ in big])
    for (i, _), (cy, cx) in zip(big, cen):
        q = min(rows - 1, int(cy / H * rows)) * cols + min(cols - 1, int(cx / W * cols)); m = lab == i; out[q][m] = a[m]
    def crop(c):
        t, n = nd.label(c[..., 3] > 0, np.ones((3, 3))); z = nd.sum(c[..., 3] > 0, t, range(1, n + 1)); c[np.isin(t, [i + 1 for i, v in enumerate(z) if v < max(z) * .02])] = 0  # 隔壁那格掉过来的一小块（鞋尖）不要
        ys, xs = np.where(c[..., 3] > 0); return c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return [crop(c) for c in out]
def legs(a):  # 白裤子、黑鞋、蓝绑腿：两张图里画得一样的部分
    r, g, b, al = (a[..., i].astype(int) for i in range(4)); on = al > 200; mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    m = on & (((mx > 175) & (mx - mn < 62)) | ((mx < 84) & (mx - mn < 22)) | ((b > r + 18) & (b > 60) & (b < 150))); yy = np.arange(a.shape[0])[:, None]; ys = np.where(on.any(1))[0]; top = ys[0] + (ys[-1] - ys[0]) * .45; return m & (yy > top)
def fit(new, old, ss):
    q = 3; P = 330; best = None; o = np.zeros((P, P)); om = legs(old)[::q, ::q]; o[60:60 + om.shape[0], 60:60 + om.shape[1]] = om; Fo = np.conj(np.fft.rfft2(o)); no = o.sum()
    for s in ss:
        im = Image.fromarray(new).resize((round(new.shape[1] / s / q), round(new.shape[0] / s / q)), Image.BILINEAR); m = legs(np.array(im)); n = np.zeros((P, P)); n[:min(P, m.shape[0]), :min(P, m.shape[1])] = m[:P, :P]
        c = np.fft.irfft2(np.fft.rfft2(n) * Fo, (P, P)); y, x = np.unravel_index(c.argmax(), c.shape); v = 2 * c.max() / (no + n.sum()); y = y - P if y > P // 2 else y; x = x - P if x > P // 2 else x
        if best is None or v > best[0]: best = (v, s, (x + 60) * q, (y + 60) * q)
    return best  # 像不像、放大多少、旧图左上角在新图（缩好以后）的哪儿
def fat(im, y0, y1, S):  # 从手腕往下慢慢变大：技能里的家伙和普攻里画的一样大，胳膊肘还是原来那么粗
    a = np.array(im).astype(np.float32); a[..., :3] *= a[..., 3:] / 255; H, W = a.shape[:2]; k = lambda y: 1 + (S - 1) * np.clip((y - y0) / (y1 - y0), 0, 1); ys = np.arange(H + 1); t = np.concatenate([[0], np.cumsum(k(ys[:-1] + .5))]); H2 = int(t[-1]) + 1; W2 = int(W * S) + 4
    al = a[max(0, y0 - 8):y0 + 1, :, 3].sum(0); c = (al * np.arange(W)).sum() / al.sum(); sy = np.interp(np.arange(H2) + .5, t, ys) - .5; c2 = c * S + 2; sx = (np.arange(W2)[None] - c2) / k(sy)[:, None] + c; o = np.dstack([nd.map_coordinates(a[..., i], [np.repeat(sy[:, None], W2, 1), sx], order=1) for i in range(4)]); o[..., :3] /= np.maximum(o[..., 3:], 1) / 255
    o = Image.fromarray(o.clip(0, 255).astype(np.uint8)); b = o.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox(); return o.crop((b[0], 0, b[2], b[3]))
def pack(l, W=2048):
    l = sorted(l, key=lambda t: -t[1].height); x = y = h = 0; pos = {}
    for n, im in l:
        if x + im.width + 2 > W: x = 0; y += h + 2; h = 0
        pos[n] = (x, y); x += im.width + 2; h = max(h, im.height)
    assert y + h <= 4096, y + h; out = Image.new('RGBA', (W, y + h))
    for n, im in l: out.paste(im, pos[n])
    return out, pos
def hair(a):
    q, g, b, al = (a[..., i].astype(int) for i in range(4)); m = nd.binary_opening((al > 200) & (q > 90) & (q < 200) & (q - g > 45) & (q - b > 60) & (g > 25) & (g < 110) & (b < 75), iterations=2); lab, n = nd.label(nd.binary_dilation(m, iterations=4)); H = a.shape[0]
    best = max(range(1, n + 1), key=lambda i: (lambda t: (t & m).sum() * (1.6 - np.where(t)[0].mean() / H))(lab == i)); ys, xs = np.where((lab == best) & m); return np.array([(xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2])
def one(key, old, look):
    r, k = key.split('_'); l = []; M = {}; pics = []
    for t in 'rsab':
        f = A / f'戴着/{key}_{t}.png'
        if not f.exists(): continue
        C = cells(clean(Image.open(f))); B = [np.array(Image.open(A / f'人/{k}_{t}{i}.webp').convert('RGBA')) for i in range(6)]; ys = lambda a: np.where(a[..., 3].any(1))[0]
        F = [fit(C[i], B[i], np.arange(.86, 1.16, .02)) for i in range(6)]; w = [f[0] for f in F]; s = float(np.median([f[1] for f in F if f[0] > np.median(w) - .02])); F = [fit(C[i], B[i], [s]) for i in range(6)]
        SCALE[key] = s if t == 'a' else SCALE.get(key, s); print(key, t, '放大', round(s, 2), '像', [round(float(f[0]), 2) for f in F])
        for i in range(6):
            n = f'{t}{i}'; v, _, dx, dy = F[i]; ex, ey = FIX.get(f'{key}_{n}', [0, 0]); im = Image.fromarray(C[i]); im = im.resize((round(im.width / s), round(im.height / s)), Image.LANCZOS); b = im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox(); im = im.crop(b); l.append((n, im)); q = old['p'][n]
            M[n] = {'p': [0, 0, *im.size, int(b[0] - dx + ex), int(b[1] - dy + ey)], **{z: q[z] for z in 'oenf' if z in q}}
            if look:
                g = Image.new('RGBA', (560, 560), (70, 78, 90, 255)); u = Image.fromarray(B[i]); u.putalpha(u.getchannel('A').point(lambda v: v // 3)); g.alpha_composite(im, (max(0, 60 + M[n]['p'][4]), max(0, 40 + M[n]['p'][5]))); g.alpha_composite(u, (60, 40)); pics.append(g)
    f = A / f'戴着/{key}_c.png'
    if f.exists():  # 12-31 加的过渡姿势：没有旧图可以对，脚底中间当站的地方，头按头发找，手在哪儿写在 HANDS
        C = cells(clean(Image.open(f))); s = SCALE[key]; e0 = np.array(old['p']['a0']['e']) - hair(np.array(Image.open(A / f'人/{k}_a0.webp').convert('RGBA')))
        for i in range(6):
            n = f'c{i}'; im = Image.fromarray(C[i]); im = im.resize((round(im.width / s), round(im.height / s)), Image.LANCZOS); a = np.array(im); al = a[..., 3] > 128; xs = np.where(al[-14:].any(0))[0]; ex, ey = FIX.get(f'{key}_{n}') or FIX.get(f'{k}_{n}', [0, 0]); ox = (xs[0] + xs[-1]) / 2 - ex; e = hair(a) + e0; l.append((n, im)); hx, hy = HANDS[k][i]
            M[n] = {'p': [0, 0, *im.size, 0, 0], 'o': [r1(ox), im.height + ey], 'e': [r1(e[0]), r1(e[1])], 'n': [r1(im.width * hx), r1(im.height * hy), 0]}
            print(key, n, im.size, M[n]['o'], M[n]['e'])
    f = A / f'戴着/{key}_limb.png'
    if f.exists():  # 技能用的：从光着的胳膊肘到指节一整块，竖着画。0 近手、3 远手、5 远手张开；单独一张小图 wl_<款>.webp
        t = []; Q = {}
        for i, n in ((0, 'wlN'), (4, 'wlF'), (5, 'wlO')):
            im = Image.fromarray(LC[i]) if (LC := cells(clean(Image.open(f)))) else None; s = LIMB[k]; im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); im = fat(im, *FAT[k]); a = np.array(im)[..., 3] > 128; row = np.where(a[round(CAP * .9)])[0]; c = r1((row[0] + row[-1]) / 2); t.append((n, im)); Q[n] = [0, 0, *im.size, c, CAP, c, CAP + 97]
        im, pos = pack(t, 512)
        for n, q in Q.items(): q[:2] = pos[n]
        im.save(O / f'wl_{key}.webp', quality=90, alpha_quality=100, method=4); M['L'] = Q; print(key, '小臂', im.size, {n: q[2:4] for n, q in Q.items()})
    if not l: return M
    for n, m in M.items():
        if n != 'L' and f'{k}_{n}' in HOLD: x, y = (m['o'] if n[0] == 'c' else (0, 0)); m['g'] = [[round(a + x), round(b + y), round(c + x), round(d + y)] for a, b, c, d in HOLD[f'{k}_{n}']]
    im, pos = pack(l)
    for n, m in M.items():
        if n != 'L': m['p'][:2] = pos[n]
    im.save(O / f'wn_{key}.webp', quality=86, alpha_quality=100, method=4); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(O / f'wn_{key}_s.webp', quality=86, alpha_quality=100, method=4); print(key, im.size, (O / f'wn_{key}.webp').stat().st_size // 1024, 'KB')
    if look and pics:
        W = Image.new('RGB', (6 * 280, (len(pics) + 5) // 6 * 280))
        for i, g in enumerate(pics): W.paste(g.resize((280, 280)).convert('RGB'), (i % 6 * 280, i // 6 * 280))
        LOOK.mkdir(parents=True, exist_ok=True); W.save(LOOK / f'对位_{key}.jpg', quality=88)
    return M
SCALE = {}; HANDS = {'glv': [(.3, .5), (.97, .2), (.5, .35), (.55, .35), (.3, .75), (.7, .5)], 'arm': [(.9, .6), (.05, .55), (.97, .13), (.9, .7), (.1, .6), (.15, .3)]}  # 过渡姿势里家伙在哪儿（宽、高的几成）
CAP = 15; FAT = {'glv': (58, 84, 1.32), 'arm': (18, 52, 1.24)}; LIMB = {'glv': .385, 'arm': .405}  # 胳膊肘的圆头多高；一整块缩到多大（和零件小人的小臂一样粗细）
if __name__ == '__main__':
    old = json.loads((R / 'public/js/dun/wk-art.js').read_text().split('/*D*/')[1])['kind']; f = R / 'public/js/dun/worn-art.js'; D = json.loads(f.read_text().split('/*D*/')[1]) if f.exists() else {}; have = sorted({p.stem.rsplit('_', 1)[0] for p in (A / '戴着').glob('*.png')})
    for key in [a for a in sys.argv[1:] if a in have] or have: D[key] = one(key, old[key.split('_')[1]], '看' in sys.argv)
    f.write_text('// 自动生成（scripts/ship-dunworn.py），别手改。戴着拳套、臂铠的整个人，一款一张 wn_<款>.webp：写法同 wk-art.js 的 p；L 是技能用的「戴着的小臂」（单独一张 wl_<款>.webp）：写法同 parts.js 的零件\nexport const WORN = /*D*/' + json.dumps(D, separators=(',', ':')) + '/*D*/;\n')
