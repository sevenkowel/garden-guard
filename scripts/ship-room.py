# -*- coding: utf-8 -*-
"""收藏屋和安静卡框（12-25，codex 画，任务单 24）：art-inbox/2026-12-25-room/ → public/sprites/
python3 scripts/ship-room.py（约 10 秒）：bg / bg_wide → room/；room_* 三样大物件、door_* 四个入口抠掉白底 → room/；list_* → cards/cq_*，窗口和名牌对准原来的卡框。"""
import os, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{R}/art-inbox/2026-12-25-room'; SP = f'{R}/public/sprites'
os.makedirs(f'{SP}/room', exist_ok=True)


def load(name):
    s = importlib.util.spec_from_file_location(name, f'{R}/scripts/{name}.py'); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m


AW = load('ship-awaken'); SH = load('ship-sport')
# 围起来的白底要点名才挖（原图里的 横, 竖）；眼白、白花、高光都不动
HOLES = {'room_dex': [(543, 924), (269, 932), (696, 884), (819, 884), (375, 878)], 'room_lab': [(257, 729)]}
CARD = {'list_secret_e': 'cq_sec_e', 'list_secret_l': 'cq_sec_l', 'list_duo': 'cq_duo', 'list_shiny': 'cq_shiny'}


def save(im, path, q):
    im.save(path, quality=q, method=6); os.chmod(path, 0o644); return f'{os.path.relpath(path, SP)} {im.size} {os.path.getsize(path) // 1024}KB'


def cut(name):
    a = np.asarray(AW.unwhite(np.asarray(Image.open(f'{SRC}/{name}.png').convert('RGB')), solid=True, dig=HOLES.get(name, ()))).copy()
    lab, n = nd.label(a[..., 3] > 30); sz = np.bincount(lab.ravel())  # 白底上的小噪点
    a[np.isin(lab, np.nonzero(sz < 60)[0])] = 0
    ys, xs = np.nonzero(a[..., 3] > 30); im = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    big = name.startswith('room_'); s = 520 if big else 160; k = (s - 4) / max(im.size)
    im = SH.shrink(im, (round(im.width * k), round(im.height * k)))
    if not big: c = Image.new('RGBA', (s, s)); c.paste(im, ((s - im.width) // 2, (s - im.height) // 2)); im = c
    return save(im, f'{SP}/room/{name.replace("room_", "")}.webp', 88)


def card(name):
    im = Image.open(f'{SRC}/{name}.png').convert('RGB'); a = np.asarray(im).astype('float32'); mn = a.min(2); H, W = mn.shape
    out = np.asarray(AW.unwhite(np.asarray(im), solid=True)).copy()
    if name == 'list_duo':  # 窗子整个挖空，两种元素的淡底图从后面透出来
        lab, _ = nd.label(mn > 244); win = nd.binary_dilation(lab == lab[H // 2, W // 2], iterations=2)
        soft = np.asarray(Image.fromarray((win * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)), 'float32') / 255
        out[..., 3] = (out[..., 3] * (1 - soft)).astype('uint8')
    ys, xs = np.nonzero(out[..., 3] > 30); im = Image.fromarray(out[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return save(SH.shrink(im, (420, 560)), f'{SP}/cards/{CARD[name]}.webp', 90)


def bg(name):
    im = Image.open(f'{SRC}/{name}.png').convert('RGB'); w = 1600 if name == 'bg_wide' else 860
    return save(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), f'{SP}/room/{name}.webp', 82)


def one(n): return (bg if n.startswith('bg') else card if n in CARD else cut)(n)


if __name__ == '__main__':
    names = ['bg', 'bg_wide', 'room_cards', 'room_dex', 'room_lab', 'door_book', 'door_secret', 'door_duo', 'door_shiny', *CARD]
    with ProcessPoolExecutor(4) as ex:
        for line in ex.map(one, names): print(line)
