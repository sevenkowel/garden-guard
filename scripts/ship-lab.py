# -*- coding: utf-8 -*-
"""实验室坩埚房（12-26，codex 画，任务单 31）：art-inbox/2026-12-26-lab/ → public/sprites/lab/room_*.webp
python3 scripts/ship-lab.py [--to 文件夹] [名字…]：没到的跳过；--to 先切到别处试样子，不碰正式的图。
五张锅裁同一个框（以 pot_hot 为准），切换时不会跳；叠不上的会报出来。"""
import os, sys, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{R}/art-inbox/2026-12-26-lab'
A = sys.argv[1:]; OUT = f'{R}/public/sprites/lab'
if '--to' in A: i = A.index('--to'); OUT = os.path.abspath(A[i + 1]); del A[i:i + 2]


def load(name):
    s = importlib.util.spec_from_file_location(name, f'{R}/scripts/{name}.py'); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m


AW = load('ship-awaken'); SH = load('ship-sport')
HOLES = {}  # 围起来的白底要点名才挖（原图里的 横, 竖）


def save(im, n, q):
    p = f'{OUT}/room_{n}.webp'; im.save(p, quality=q, method=6); os.chmod(p, 0o644); return f'room_{n} {im.size} {os.path.getsize(p) // 1024}KB'


def cut(n):
    a = np.asarray(AW.unwhite(np.asarray(Image.open(f'{SRC}/{n}.png').convert('RGB')), solid=True, dig=HOLES.get(n, ()))).copy()
    lab, _ = nd.label(a[..., 3] > 30); sz = np.bincount(lab.ravel()); a[np.isin(lab, np.nonzero(sz < 60)[0])] = 0
    return a


def box(a): ys, xs = np.nonzero(a[..., 3] > 30); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def one(n):
    if n.startswith('lab_bg'):
        im = Image.open(f'{SRC}/{n}.png').convert('RGB'); w = 1600 if n.endswith('wide') else 860
        return save(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), {'lab_bg2': 'bg'}.get(n, n.replace('lab_', '')), 82)
    if n == 'open_rays':  # 黑底白光：亮度当透明度
        g = np.asarray(Image.open(f'{SRC}/{n}.png').convert('L').resize((900, 900), Image.LANCZOS)).astype(float); a = np.clip((g - 5) / 250, 0, 1) * 255
        o = np.full((900, 900, 4), 255, np.uint8); o[..., 3] = a.astype(np.uint8); return save(Image.fromarray(o), 'rays', 80)
    a = cut(n)
    if n.startswith('pot_'):
        w, h = 1122, 1402; im = Image.fromarray(a).resize((w, h), Image.LANCZOS) if a.shape[:2] != (h, w) else Image.fromarray(a)
        b = box(np.asarray(im)); im = im.crop((30, 0, w - 30, h - 30)); s = 480 / im.width
        return save(SH.shrink(im, (480, round(im.height * s))), n, 88) + f'  原图里的范围 {b}'
    b = box(a); im = Image.fromarray(a[b[1]:b[3], b[0]:b[2]]); s = 320 / max(im.size)
    return save(SH.shrink(im, (round(im.width * s), round(im.height * s))), n, 88)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); ALL = ['lab_bg2', 'lab_bg_wide', 'pot_idle', 'pot_cold', 'pot_warm', 'pot_hot', 'pot_lid', 'fire_s', 'fire_m', 'fire_l', 'goo', 'open_rays']
    names = [n for n in (A or ALL) if os.path.exists(f'{SRC}/{n}.png')]
    with ProcessPoolExecutor(4) as ex:
        for line in ex.map(one, names): print(line)
