# 雾海传说的拳套、臂铠：技能用的「戴着的小臂」（12-31 主人：「拳套现在是贴上去的，看起来太奇怪了」，所以人和家伙一起画）。整个人站着、打的在 ship-dunworn2.py，它借这里的几个小工具
#   python3 -W ignore scripts/ship-dunworn.py [哪几款，如 w_glv i_arm]
#   原料 public/_mock/武器重做/成品/戴着/<款>_limb.png，一张六块 → sprites/dun/wl_<款>.webp + public/js/dun/worn-art.js（自动生成，别手改）
import json, sys; from pathlib import Path; import numpy as np; from PIL import Image; from scipy import ndimage as nd
R = Path(__file__).resolve().parents[1]; A = R / 'public/_mock/武器重做/成品'; O = R / 'public/sprites/dun'; LOOK = R / 'art-inbox/2026-12-31-weapon/tmp/看'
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
def one(key):
    r, k = key.split('_'); M = {}
    f = A / f'戴着/{key}_limb.png'
    if f.exists():  # 技能用的：从光着的胳膊肘到指节一整块，竖着画。0 近手、3 远手、5 远手张开；单独一张小图 wl_<款>.webp
        t = []; Q = {}
        for i, n in ((0, 'wlN'), (4, 'wlF'), (5, 'wlO')):
            im = Image.fromarray(LC[i]) if (LC := cells(clean(Image.open(f)))) else None; s = LIMB[k]; im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); im = fat(im, *FAT[k]); a = np.array(im)[..., 3] > 128; row = np.where(a[round(CAP * .9)])[0]; c = r1((row[0] + row[-1]) / 2); t.append((n, im)); Q[n] = [0, 0, *im.size, c, CAP, c, CAP + 97]
        im, pos = pack(t, 512)
        for n, q in Q.items(): q[:2] = pos[n]
        im.save(O / f'wl_{key}.webp', quality=90, alpha_quality=100, method=4); M['L'] = Q; print(key, '小臂', im.size, {n: q[2:4] for n, q in Q.items()})
    return M
CAP = 15; FAT = {'glv': (58, 84, 1.32), 'arm': (18, 52, 1.24)}; LIMB = {'glv': .385, 'arm': .405}  # 胳膊肘的圆头多高；一整块缩到多大（和零件小人的小臂一样粗细）
if __name__ == '__main__':
    f = R / 'public/js/dun/worn-art.js'; D = json.loads(f.read_text().split('/*D*/')[1]) if f.exists() else {}; have = sorted({p.stem.rsplit('_', 1)[0] for p in (A / '戴着').glob('*_limb.png')})
    for key in [a for a in sys.argv[1:] if a in have] or have: D[key] = one(key)
    f.write_text('// 自动生成（scripts/ship-dunworn.py），别手改。拳套、臂铠：技能用的「戴着的小臂」，单独一张 wl_<款>.webp，写法同 parts.js 的零件\nexport const WORN = /*D*/' + json.dumps(D, separators=(',', ':')) + '/*D*/;\n')
