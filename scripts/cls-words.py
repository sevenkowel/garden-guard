# -*- coding: utf-8 -*-
# 小节课里的小图和封面。python3 scripts/cls-words.py（约 15 秒）；原图不在（art-inbox 不进仓库）的那几张跳过，已经切好的不动
#   水果、动物头像：从小游戏的拼图里剪 → public/sprites/cls/w_<名字>.webp
#   单词图 words_*.png（任务单 2026-12-28，codex 画的，两行四列白底）：抠掉白底 → 同一个地方
#   封面 cover_*.png → public/sprites/study/cover/q_<名字>.webp，列表里的小方图另存一张 q_<名字>_s.webp；哪一节用哪张写在 public/js/lessons.js
import os
import numpy as np
from PIL import Image
from scipy import ndimage as N
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SP = os.path.join(R, 'public/sprites'); IN = os.path.join(R, 'art-inbox/2026-12-28-cls')
SHEET = {'play/fruit_a': (4, 2, 'watermelon orange apple kiwi banana strawberry pineapple peach'.split()), 'play/jungle_ani': (4, 2, 'elephant lion tiger leopard wolf dog cat mouse'.split())}
WORDS = {'words_school': 'pen pencil ruler bag door window desk light', 'words_town': 'zoo library cinema hospital sunny rainy windy snowy', 'words_farm': 'cow hen sheep horse coat kite noodles milk'}
# 封面取景：小程序的图片只会裁正中间，所以切的时候就把主角摆到中间。[小方图的中心在宽的几分之几, 长条的中心在高的几分之几]
COVER = {'spoon': (.6, .54), 'phone': (.56, .5), 'egg': (.64, .53), 'goose': (.57, .49), 'tongue': (.55, .5), 'bones': (.6, .44), 'moon': (.6, .45), 'fire': (.44, .48), 'quake': (.61, .5), 'wall': (.62, .48), 'ring': (.62, .47), 'compass': (.52, .49)}
# 白底只从图的四边往里抠，被描边围住的白（奶牛、绵羊、雪人、云、牛奶、热气）一律留着；围住的里面真是空隙的，在这里点名（整张图上的一个点）
DIG = {'words_school': [(1788, 80), (1920, 160), (1932, 210)], 'words_town': [(230, 260)]}

def save(c, k, size):
    c = c.crop(c.getbbox()); c.thumbnail((size, size), Image.LANCZOS); c.save(os.path.join(SP, 'cls', f'w_{k}.webp'), quality=88, method=6)

def cut(name):
    a = np.asarray(Image.open(os.path.join(IN, name + '.png')).convert('RGB')).astype(float); low = a.min(2)
    lab, _ = N.label(low >= 244); bg = np.isin(lab, list(set(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]) - {0}))
    lab2, _ = N.label(low >= 225)
    for x, y in DIG.get(name, []):
        got = np.bincount(lab2[y - 6:y + 7, x - 6:x + 7].ravel())[1:]
        assert got.size and got.max(), f'{name} {x},{y} 这里不是白的'
        bg |= lab2 == got.argmax() + 1
    # 紧贴白底的两圈：按深浅算透明度，再把混进去的白去掉，不留白边
    ring = N.binary_dilation(bg, iterations=2) & ~bg
    al = np.where(bg, 0, 1.0); al[ring] = np.clip((253 - low[ring]) / 170, 0, 1)
    rgb = np.where(ring[..., None], np.clip((a - 253 * (1 - al[..., None])) / np.maximum(al[..., None], .05), 0, 255), a)
    return np.dstack([rgb, al * 255]).round().astype('uint8')

os.makedirs(os.path.join(SP, 'cls'), exist_ok=True); done = 0
for src, (n, m, names) in SHEET.items():
    im = Image.open(os.path.join(SP, src + '.webp')).convert('RGBA'); w, h = im.width // n, im.height // m
    for i, k in enumerate(names): save(im.crop((i % n * w, i // n * h, (i % n + 1) * w, (i // n + 1) * h)), k, 128); done += 1
for name, names in WORDS.items():
    if not os.path.exists(os.path.join(IN, name + '.png')): print('没有原图，跳过', name); continue
    a = cut(name); H, W = a.shape[:2]; lab, n = N.label(a[..., 3] > 0, np.ones((3, 3))); size = N.sum(a[..., 3] > 0, lab, range(1, n + 1)); mid = N.center_of_mass(lab > 0, lab, range(1, n + 1))
    # 一块一块按中心归到格子里：有的画过了格线一点点，直接按格切会切掉尾巴
    cell = np.array([-1] + [-1 if s < 60 else int(y // (H / 2)) * 4 + int(x // (W / 4)) for s, (y, x) in zip(size, mid)])[lab]
    for i, k in enumerate(names.split()): b = a.copy(); b[cell != i] = 0; save(Image.fromarray(b), k, 176); done += 1
print('w_*.webp', done, '张'); done = 0
for k, (cx, cy) in COVER.items():
    f = os.path.join(IN, f'cover_{k}.png')
    if not os.path.exists(f): continue
    im = Image.open(f).convert('RGB').resize((480, 270), Image.LANCZOS); half = round(270 * min(cy, 1 - cy)); y = round(270 * cy); w = 345; x = min(max(round(480 * cx - w / 2), 0), 480 - w); out = os.path.join(SP, 'study/cover', f'q_{k}')
    im.crop((0, y - half, 480, y + half)).save(out + '.webp', quality=84, method=6); im.crop((x, 0, x + w, 270)).resize((230, 180), Image.LANCZOS).save(out + '_s.webp', quality=84, method=6); done += 1
print('q_*.webp', done, '张封面，各带一张小方图')
# 第 1 步「先猜一猜」不能把答案画出来：从原图里裁一块看不到答案的（左、上、宽，都是占整张的几分之几）→ q_<名字>_ask.webp，哪一节用写在 lessons.js 的 ASK
#   勺子只露勺柄和杯子；鸡蛋只留清水那杯；月面不带脚印；油锅只留吓一跳的孩子，不带锅和锅盖
for k, (x, y, w) in {'spoon': (.42, 0, .54), 'egg': (0, .335, .53), 'moon': (.45, .09, .55), 'fire': (0, .21, .42)}.items():
    f = os.path.join(IN, f'cover_{k}.png')
    if os.path.exists(f): im = Image.open(f).convert('RGB'); W, H = im.size; im.crop((round(x * W), round(y * H), round((x + w) * W), round(y * H + w * W / 2.12))).resize((480, 226), Image.LANCZOS).save(os.path.join(SP, 'study/cover', f'q_{k}_ask.webp'), quality=84, method=6)
