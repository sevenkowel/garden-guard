# -*- coding: utf-8 -*-
"""阳光银行（12-26，codex 画，任务单 44）：art-inbox/2026-12-26-bank/ → public/sprites/bank/*.webp
python3 -W ignore scripts/ship-bank.py [--to 文件夹] [名字…]：没到的跳过；--to 先切到别处看样子。
四格图四个阶段裁同一个框（茎底对齐正中），切换阶段不会跳。小猪 12-26 用户选了 A（瓷器小猪）：pig_A 切成 pig，两个表情 pig_face 切成 pig_eat / pig_full，三张同一个方框、脚底齐平。勋章走 ship-medal.py 48。"""
import os, sys, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{R}/art-inbox/2026-12-26-bank'
A = sys.argv[1:]; OUT = f'{R}/public/sprites/bank'; PIG = 'A'
if '--to' in A: i = A.index('--to'); OUT = os.path.abspath(A[i + 1]); del A[i:i + 2]


def load(name):
    s = importlib.util.spec_from_file_location(name, f'{R}/scripts/{name}.py'); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m


AW = load('ship-awaken'); SH = load('ship-sport')
# 茎和叶子中间围起来的白底要点名才挖（原图里的 横, 竖）
HOLES = {'f3': [(894, 869), (980, 864), (980, 938), (886, 955), (837, 980), (1049, 984)], 'f7': [(888, 336), (974, 914), (883, 898), (868, 969), (994, 984), (958, 1031)],
         'f14': [(954, 143), (941, 182), (915, 183), (952, 219), (865, 239), (901, 254), (958, 284), (925, 1041)]}


def save(im, n, q=88):
    p = f'{OUT}/{n}.webp'; im.save(p, quality=q, method=6); os.chmod(p, 0o644); return f'{n} {im.size} {os.path.getsize(p) // 1024}KB'


def cut(n):
    a = np.asarray(AW.unwhite(np.asarray(Image.open(f'{SRC}/{n}.png').convert('RGB')), solid=True, dig=HOLES.get(n, ()))).copy()
    lab, _ = nd.label(a[..., 3] > 30); sz = np.bincount(lab.ravel()); a[np.isin(lab, np.nonzero(sz < 60)[0])] = 0
    return a


def box(a): ys, xs = np.nonzero(a[..., 3] > 30); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def fit(a, side):
    b = box(a); im = Image.fromarray(a[b[1]:b[3], b[0]:b[2]]); s = side / max(im.size); return SH.shrink(im, (round(im.width * s), round(im.height * s)))


BOX = 572; PW = 520  # 小猪的方框；平时那只的宽


def stand(a, s):  # 放进方框，横着居中、脚底贴着下边
    im = Image.fromarray(a); im = SH.shrink(im, (round(im.width * s), round(im.height * s))); o = Image.new('RGBA', (BOX, BOX)); o.paste(im, ((BOX - im.width) // 2, BOX - im.height)); return o


def dig():  # 空盆里插着的小铲子：现成的铲子图立起来，铲尖埋进一小堆土（土从花盆那张图里取）
    im = Image.open(f'{R}/public/sprites/icons/eq_weapon_shovel.webp').convert('RGBA'); im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS).rotate(33, Image.BICUBIC, expand=True); im = im.crop(im.getbbox())
    s = 330 / im.height; im = im.resize((round(im.width * s), 330), Image.LANCZOS).crop((0, 0, round(im.width * s), 262)); a = np.asarray(im)[..., 3]; ys, xs = np.nonzero(a[-30:] > 60); mid = (xs.min() + xs.max()) / 2
    pot = Image.open(f'{SRC}/pots.png').convert('RGB'); soil = pot.crop((200, 298, 480, 380)).resize((190, 62), Image.LANCZOS); yy, xx = np.mgrid[0:62, 0:190]; t = np.arctan2(yy - 34, xx - 95)
    r = np.hypot((xx - 95) / 90, (yy - 34) / 27) + .05 * np.sin(t * 7) + .04 * np.sin(t * 11 + 1); m = Image.fromarray((np.clip((1 - r) * 12, 0, 1) * 255).astype(np.uint8))
    o = Image.new('RGBA', (240, 290)); o.paste(im, (round(120 - mid), 0), im); o.paste(soil, (25, 226), m); return save(o, 'dig')


def one(n):
    if n == 'dig': return dig()
    if n.startswith('bg'):
        im = Image.open(f'{SRC}/{n}.png').convert('RGB'); w = 1600 if n.endswith('wide') else 860
        return save(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), n, 82)
    if n == 'pig_face':  # 吃东西的和平时一样宽（耳朵竖起来了，不能按高对）；吃饱的按同一个比例，所以会胖一圈
        a = cut(n); W = a.shape[1]; q = [a[:, :W // 2], a[:, W // 2:]]; b = [box(x) for x in q]; s = PW / (b[0][2] - b[0][0]); s = min(s, BOX / max(max(x[2] - x[0], x[3] - x[1]) for x in b))
        return '\n'.join(save(stand(x[y[1]:y[3], y[0]:y[2]], s), k) for k, x, y in zip(('pig_eat', 'pig_full'), q, b))
    if n.startswith('pig_'): a = cut(n); b = box(a); a = a[b[1]:b[3], b[0]:b[2]]; return save(stand(a, PW / a.shape[1]), 'pig')
    a = cut(n); H, W = a.shape[:2]
    if n == 'pots': return '\n'.join(save(fit(p, 300), k) for k, p in (('pot', a[:, :W // 2]), ('pot_gold', a[:, W // 2:])))
    out = []; q = []
    for k in range(4):  # 茎底那几行的中点放在正中，底边齐平
        c = a[(k // 2) * H // 2:(k // 2 + 1) * H // 2, (k % 2) * W // 2:(k % 2 + 1) * W // 2]; b = box(c); xs = np.nonzero(c[b[3] - 8:b[3], :, 3].max(0) > 30)[0]; q.append((c, b, (xs.min() + xs.max()) / 2))
    half = int(max(max(m - b[0], b[2] - m) for _, b, m in q)) + 6; h = max(b[3] - b[1] for _, b, _ in q) + 6; side = max(half * 2, h)
    for k, (c, b, m) in enumerate(q):
        im = Image.new('RGBA', (side, side)); im.paste(Image.fromarray(c[b[1]:b[3], b[0]:b[2]]), (round(side / 2 - (m - b[0])), side - (b[3] - b[1])))
        out.append(save(SH.shrink(im, (360, 360)), f'{n}_{k}'))
    return '\n'.join(out)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); names = [n for n in (A or ['bg', 'bg_wide', 'pots', 'f3', 'f7', 'f14', f'pig_{PIG}', 'pig_face', 'dig']) if n == 'dig' or os.path.exists(f'{SRC}/{n}.png')]
    with ProcessPoolExecutor(4) as ex:
        for line in ex.map(one, names): print(line)
