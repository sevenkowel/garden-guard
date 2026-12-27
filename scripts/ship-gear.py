# -*- coding: utf-8 -*-
"""坦克、坦克 Boss、三种炸弹（12-26，任务单 41）：art-inbox/2026-12-26-gear/<名字>.png → public/sprites/play/<名字>.webp，切完再跑 ship-play.py 登记
python3 scripts/ship-gear.py [名字…]
  tank_me 4 格（豌豆、辣椒、坚果、星星），tank_boss 6 格（bosses.js 的顺序），bomb_kind 3 格（樱桃、火龙果、冰莓），pac_king 5 格（五个大虫王，没到就用普通小虫放大）；都是一行排开，坦克炮口朝上
  原图没到的，用现有的图换个颜色顶着"""
import os, sys, importlib.util
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{R}/art-inbox/2026-12-26-gear'; OUT = f'{R}/public/sprites/play'
SHEET = {'tank_me': (4, 128), 'tank_boss': (6, 230), 'bomb_kind': (3, 110), 'pac_king': (5, 150)}
# 顶着用的：[底图, 第几格/共几格, 色相转多少（0～1）, 饱和, 亮度]
STAND = {
    'tank_me': [('t1', 0, 1, 0, 1, 1), ('t1', 0, 1, -0.165, 1.1, 1), ('t1', 0, 1, -0.1, 0.72, 0.85), ('t1', 0, 1, -0.045, 1.2, 1.12)],
    'tank_boss': [('boss', 0, 1, 0, 1, 1), ('boss', 0, 1, -0.11, 1.2, 1), ('boss', 0, 1, 0.4, 0.8, 1), ('boss', 0, 1, 0.56, 1, 1.05), ('boss', 0, 1, 0.32, 0.9, 1.2), ('boss', 0, 1, 0.42, 0.35, 1.15)],
    'bomb_kind': [('bomb_item', 0, 4, 0, 1, 1), ('bomb_item', 0, 4, 0.82, 1.1, 1.05), ('bomb_item', 0, 4, 0.58, 0.95, 1.12)],
}


def load(name):
    s = importlib.util.spec_from_file_location(name, f'{R}/scripts/{name}.py'); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m


def tint(im, h, s, v):
    a = im.getchannel('A'); x = np.asarray(im.convert('RGB').convert('HSV')).astype(float); x[..., 0] = (x[..., 0] + h * 255) % 256; x[..., 1] = np.clip(x[..., 1] * s, 0, 255); x[..., 2] = np.clip(x[..., 2] * v, 0, 255)
    o = Image.fromarray(x.astype('uint8'), 'HSV').convert('RGB'); o.putalpha(a); return o


def lay(cuts, S):
    k = (S - 6) / max(max(c.size) for c in cuts); out = Image.new('RGBA', (len(cuts) * S, S))
    for i, c in enumerate(cuts):
        c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.LANCZOS); out.alpha_composite(c, (i * S + (S - c.width) // 2, (S - c.height) // 2))
    return out


def one(n):
    cols, S = SHEET[n]; p = f'{SRC}/{n}.png'
    if os.path.exists(p):
        AW = load('ship-awaken'); a = np.asarray(AW.unwhite(np.asarray(Image.open(p).convert('RGB')), solid=True)).copy(); lab, k = nd.label(nd.binary_dilation(a[..., 3] > 30, iterations=4)); cen = nd.center_of_mass(a[..., 3] > 30, lab, range(1, k + 1)); sz = np.bincount(lab.ravel()); cuts = []
        for c in range(cols):
            ids = [i for i in range(1, k + 1) if sz[i] > 60 and min(cols - 1, int(cen[i - 1][1] * cols / a.shape[1])) == c]; assert ids, f'{n} 第 {c + 1} 格没找到东西'
            m = np.isin(lab, ids) & (a[..., 3] > 0); ys, xs = np.nonzero(m); b = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy(); b[~m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]] = 0; cuts.append(Image.fromarray(b))
        how = '新图'
    elif n not in STAND: return f'{n} 还没有图'
    else:
        cuts = []
        for (f, i, all_, h, s, v) in STAND[n]:
            im = Image.open(f'{OUT}/{f}.webp').convert('RGBA'); w = im.width // all_; im = im.crop((i * w, 0, i * w + w, im.height)); im = im.crop(im.getchannel('A').getbbox()); cuts.append(tint(im, h, s, v))
        how = '先顶着'
    o = lay(cuts, S); q = f'{OUT}/{n}.webp'; o.save(q, quality=88, method=6); os.chmod(q, 0o644); return f'{n} {o.size} {how}'


if __name__ == '__main__':
    for n in sys.argv[1:] or SHEET: print(one(n))
