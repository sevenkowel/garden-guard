# 炉子动画的图（12-30 主人看过样片点头）：python3 scripts/ship-forge.py [scene|icon]（两样一起约 25 秒）
#   scene 炉子、风箱、铁砧、胳膊、火、火星、烟、光…：art-inbox/2026-12-30-forge/ → public/sprites/dun/fg_*.webp（12 张）。黑底的（火、火星、烟、光）把亮度变成透明度
#   icon 装备的大图标：art-inbox/2026-12-30-gearicons/cut/（448 的原图）→ public/sprites/dun/fi_<哪张>_<第几格>.webp（一件一张 240，打铁时只下手上这一件；格子里的 148 放大了会糊）
#   图上的位置（炉口、砧面、锤子敲在哪儿）写在 public/js/dun/forge-show.js 的 ART，换了图要一起量。换图要换文件名（同名的手机不会重下）
import sys, os
import numpy as np
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); A = R + '/art-inbox/2026-12-30-forge/'; C = R + '/art-inbox/2026-12-30-gearicons/cut/'; O = R + '/public/sprites/dun/'
PICK = {'room': '景/景_3.png', 'furnace': '炉/炉子_1.png', 'bellows': '炉/风箱_2.png', 'anvil': '炉/铁砧_2.png', 'arm_smith': '手/红砧_1.png', 'arm_maker': '手2/老榫_4.png', 'fire': '火/火苗_2.png', 'spark': '火/火星_3.png', 'smoke': '火/烟_1.png', 'light': '火/光_1.png', 'ingot': '火/铁块_1.png', 'stand': '架/架_1.png'}
def save(im, n, q=86): im.save(O + n + '.webp', quality=q, alpha_quality=92, method=6); return os.path.getsize(O + n + '.webp')
def fit(im, w): return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def trim(im, pad=4, right=True):
    a = np.array(im)[..., 3]; ys, xs = np.where(a > 24); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + (pad if right else 0)), min(im.height, y1 + pad)))
def unblack(im, lo=8, grey=False):
    a = np.array(im.convert('RGB')).astype(float); m = a.max(2); al = np.clip((m - lo) / (255 - lo), 0, 1); al = np.where(m > lo, np.clip(m / 255, 0, 1), 0) * np.clip((m - lo) / 14, 0, 1); rgb = a / np.maximum(m, 1)[..., None] * 255
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al * 255]).round().astype('uint8'), 'RGBA')
def cells(im, c, r, out, base=None, edge=0.04):  # 一格一格取出来，按重心 / 脚底对齐，格边渐隐，不会有直边
    W, H = im.width / c, im.height / r; S = Image.new('RGBA', (out[0] * c, out[1] * r)); al = np.array(im)[..., 3] > 40
    def cuts(prof, n):  # 在大概的等分线附近找最空的一条来切
        L = len(prof); o = [0]
        for k in range(1, n): a = int(L * (k - 0.3) / n); b = int(L * (k + 0.3) / n); z = prof[a:b]; m = np.where(z == z.min())[0]; o.append(a + int(m[len(m) // 2]))
        return o + [L]
    ys_ = cuts(al.sum(1), r); xs_ = [cuts(al[ys_[j]:ys_[j + 1]].sum(0), c) for j in range(r)]
    for k in range(c * r):
        j = k // c; i_ = k % c; q = im.crop((xs_[j][i_], ys_[j], xs_[j][i_ + 1], ys_[j + 1])) if base else im.crop((round(i_ * W), round(j * H), round((i_ + 1) * W), round((j + 1) * H)))
        if base:
            a = np.array(q)[..., 3]; ys, xs = np.where(a > 40); bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; q = q.crop((bx0, by0, bx1, by1)); s = min(out[0] * 0.96 / q.width, out[1] * 0.98 / q.height); q = q.resize((max(1, round(q.width * s)), max(1, round(q.height * s))), Image.LANCZOS); p = Image.new('RGBA', out); p.paste(q, ((out[0] - q.width) // 2, out[1] - q.height if base == 'foot' else (out[1] - q.height) // 2)); q = p
        else:
            q = q.resize(out, Image.LANCZOS); a = np.array(q).astype(float); y, x = np.mgrid[0:out[1], 0:out[0]]; d = np.minimum.reduce([x / out[0], (out[0] - 1 - x) / out[0], y / out[1], (out[1] - 1 - y) / out[1]]); a[..., 3] *= np.clip(d / edge, 0, 1); q = Image.fromarray(a.round().astype('uint8'), 'RGBA')
        S.paste(q, (k % c * out[0], k // c * out[1]))
    return S
def sparks(im, z=320):  # 四簇火星：炸开的那一点都放在格子正中偏下（0.5, 0.86）
    a = np.array(im)[..., 3]; H, W = a.shape; S = Image.new('RGBA', (z * 2, z * 2)); B = []
    for k in range(4):
        x0, y0 = k % 2 * W // 2, k // 2 * H // 2; q = a[y0:y0 + H // 2, x0:x0 + W // 2]; ys, xs = np.where(q > 60); yb = ys.max(); xb = xs[ys > yb - 12].mean(); B.append((x0, y0, xb, yb, max(xb - xs.min(), xs.max() - xb), yb - ys.min()))
    for k, (x0, y0, xb, yb, rx, ry) in enumerate(B):
        s = min(z * 0.49 / rx, z * 0.85 / ry); q = im.crop((x0, y0, x0 + W // 2, y0 + H // 2)); q = q.resize((round(q.width * s), round(q.height * s)), Image.LANCZOS); p = Image.new('RGBA', (z, z)); p.paste(q, (round(z / 2 - xb * s), round(z * 0.86 - yb * s))); S.paste(p, (k % 2 * z, k // 2 * z))
    return S
def scene():
    P = lambda k: Image.open(A + PICK[k]); n = 0; cut = lambda k, w, **o: fit(trim(P(k).convert('RGBA'), **o), w)
    for k, im, q in [('room', fit(P('room').convert('RGB'), 1100), 80), ('furnace', cut('furnace', 600), 84), ('bellows', cut('bellows', 260), 86), ('anvil', cut('anvil', 500), 86), ('arm_smith', cut('arm_smith', 600, right=False), 86), ('arm_maker', cut('arm_maker', 600, right=False), 86), ('ingot', cut('ingot', 260), 86), ('stand', cut('stand', 260), 86),
                     ('fire', cells(unblack(P('fire')), 4, 2, (136, 182), 'foot'), 82), ('spark', sparks(unblack(P('spark'), 14), 288), 82), ('smoke', cells(unblack(P('smoke'), 12), 3, 2, (150, 150), 'mid'), 80), ('light', cells(unblack(P('light'), 6), 2, 2, (288, 288), None, 0.06), 80)]:
        b = save(im, 'fg_' + k, q); n += b; print(k, im.size, b // 1024, 'KB')
    print('布景', n // 1024, 'KB，解开', round(sum(Image.open(O + f'fg_{k}.webp').size[0] * Image.open(O + f'fg_{k}.webp').size[1] * 4 for k in PICK) / 1e6, 1), 'MB')
# 和 items.js 的 plainIc、LINE、wpIc 同一个顺序
REG = 'fswiz'; PLAIN = ['head', 'ring', 'coat', 'leg', 'belt', 'shoe', 'neck', 'brace', 'sub', 'stone', 'ear']; LINE = ['head', 'coat', 'leg', 'belt', 'shoe', 'neck', 'brace', 'ring', 'sub', 'stone', 'ear', 'myth']; WP = {'sword': ['s', 'sword', 'katana', 'great', 'mace'], 'fist': ['h', 'wrap', 'glove', 'arm', 'tonfa'], 'gun': ['g', 'revolver', 'auto', 'rifle', 'cannon']}
def icon():
    l = [(f'b_{i}', f'b_{s}') for i, s in enumerate(PLAIN)] + [(f'{r}_{i}', f'{r}_{s}') for r in REG for i, s in enumerate(LINE)]
    for c, (h, first, *t3) in WP.items(): l += [(f'{c}_0', f'b_{h}_{first}')] + [(f'{c}_{1 + j * 6 + k}', f'{r}_{h}_{t}') for j, t in enumerate(t3) for k, r in enumerate('b' + REG)]
    n = 0; far = []
    for name, src in l:
        im = Image.open(C + src + '.png').convert('RGBA').convert('RGBa').resize((240, 240), Image.LANCZOS).convert('RGBA'); n += save(im, 'fi_' + name, 84); s, k = name.rsplit('_', 1); k = int(k); q = Image.open(O + f'ig_{s}.webp').convert('RGBA').crop((k % 6 * 148, k // 6 * 148, k % 6 * 148 + 148, k // 6 * 148 + 148)) # 和格子里那张对一遍：不是同一件就报
        a, b = (np.asarray(v.convert('RGBa').resize((74, 74), Image.BOX)).astype(float) for v in (im, q)); d = abs(a - b).mean(); far.append((round(d, 1), name, src))
    print('大图标', len(l), '张', n // 1024, 'KB；和格子里差得最多的', sorted(far)[-6:])
if __name__ == '__main__':
    for f in (scene, icon):
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
