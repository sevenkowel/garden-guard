# -*- coding: utf-8 -*-
"""列表里用的「安静版」卡框：框不动，把窗口里又亮又艳的底色调成浅底（12-25 用户说一屏全是亮黄太刺眼）。
华丽的框（lab/card_secret_*、card_duo、card_shiny）只留给点开的详情。
用法：python3 scripts/quiet-cards.py   → public/sprites/cards/cq_*.webp
卡框位置和 card_*.webp 完全一样，样式里的百分比不用改；秘境、双生、闪光列表用的 cq_sec_e / cq_sec_l / cq_duo / cq_shiny 是 codex 画的，由 scripts/ship-room.py 出。
"""
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

C = 'public/sprites/cards/'
CREAM = np.array([255, 247, 229], 'float32')


def window(a):
    """窗口：从窗口中间往外连成一片、碰到描边就停的那块"""
    g = a[..., :3].mean(2)
    edge = np.hypot(nd.sobel(g, 0), nd.sobel(g, 1)) > 60
    lab, _ = nd.label(~edge & (a[..., 3] > 200))
    h, w = g.shape
    m = nd.binary_fill_holes(lab == lab[int(h * .45), w // 2])
    m = nd.binary_dilation(m, iterations=3)
    return np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)), 'float32')[..., None] / 255


def save(a, name):
    Image.fromarray(np.clip(a, 0, 255).astype('uint8'), 'RGBA').save(f'{C}{name}.webp', quality=90, method=6)


def quiet(src, dst, keep=.2, grey=False):
    a = np.asarray(Image.open(f'{C}{src}.webp').convert('RGBA'), 'float32').copy()
    m = window(a)
    rgb = a[..., :3]
    new = CREAM * (1 - keep) + rgb * keep
    rgb = rgb * (1 - m) + new * m
    if grey:
        rgb = rgb.mean(2, keepdims=True) * .8 + rgb * .2
    a[..., :3] = rgb
    save(a, dst)
    print(dst, '窗口占', round(float(m.mean()), 2))


quiet('card_r', 'cq_r')
quiet('card_sr', 'cq_sr', .35)
quiet('card_ssr', 'cq_ssr', .22)
quiet('card_ur', 'cq_ur', .4)
quiet('card_sr', 'cq_lock', .3, grey=True)
