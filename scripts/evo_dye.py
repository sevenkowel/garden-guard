#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""万象进化五条线的变异配色（12-27，用户嫌原来整身一个颜色「纯色不好看」）。ship-evoline.py 会用到；单独看效果：python3 scripts/evo_dye.py（约 5 秒，存 /tmp/dye.jpg）
原来只转色相：坚果、火焰、刀剑本来就是一个色系，一转金边、皮革、头发、盾全成一个颜色。现在按材料分开配：
  先按原图的颜色认材料（MAT：色相从几度到几度、多艳、多亮），再给每种材料配新颜色 (色相, 多艳, 多亮几倍)；None 就是留原色
  '*' 是整身，写零件名字的只管那一件（head 管三个表情，头盔、头发在里面；wing、gun…）
  脸和手的肤色、黑线、白光一直不动"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
# 材料：(色相从, 到, 艳从, 到, 亮从, 到)，都有一点过渡，不会一刀切
MAT = {
    'pea': dict(cloth=(225, 325, .16, 1, 0, 1), bean=(57, 160, .3, 1, 0, 1), gold=(14, 57, .42, 1, .3, 1)),
    'nut': dict(gold=(12, 64, .3, 1, .56, 1), leather=(-10, 64, .08, 1, 0, .8)),
    'fire': dict(gold=(33, 58, .3, .86, .3, .96), flame=(-20, 60, .62, 1, .5, 1), cloth=(-40, 40, .08, 1, 0, .5)),
    'blade': dict(green=(62, 160, .12, 1, 0, .7), gold=(33, 60, .3, .84, .3, 1), armor=(8, 60, .66, 1, .4, 1), cloth=(-30, 50, .04, 1, 0, .4)),
    'fam': dict(gold=(28, 58, .32, 1, .28, 1), cloth=(-40, 14, .42, 1, 0, 1), white=(-60, 60, 0, .3, .5, 1)),
}
DYE = {
    # 追踪：夜蓝斗篷、银边、橙色豆子    过热：黑衣、金边、烧红的豆子
    'pea4a': {'*': dict(cloth=(214, .72, .95), gold=(205, .13, 1.12), bean=(28, .95, 1.08)), 'wing': dict(bean=(192, .62, 1.05), gold=(36, .75, 1.05))},
    'pea4b': {'*': dict(cloth=(350, .2, .5), gold=None, bean=(8, .95, 1.02)), 'wing': dict(bean=(6, .9, .95), gold=None)},
    # 飞盾：宝蓝皮甲、金边、白鬃毛、白翅膀    反震：钢甲、大红里子、红鬃毛红翅膀、金盾
    'nut4a': {'*': dict(leather=(218, .74, 1.05), gold=(37, .82, 1.06)), 'head': dict(gold=(210, .1, 1.2), leather=(218, .5, 1)), 'wing': dict(gold=(208, .14, 1.25), leather=(212, .3, 1.4))},
    'nut4b': {'*': dict(leather=(352, .82, .95), gold=(215, .1, 1.02)), 'head': dict(gold=(8, .8, .8), leather=(352, .75, .75)), 'wing': dict(gold=(354, .8, .86), leather=(350, .8, .7)), 'gun': dict(gold=None, leather=(352, .82, .95))},
    # 双生：一半蓝火一半红火（头发、翅膀、火球是蓝的，衣服还是红的）    熔岩：黑曜石翅膀（羽毛边烧着）、大红衣、金边
    'fire4a': {'*': dict(flame=None, gold=None, cloth=(222, .55, 1.05)), 'head': dict(flame=(204, .82, 1.02), gold=None, cloth=(222, .6, 1)), 'wing': dict(flame=(204, .82, 1.02), gold=(44, .6, 1.1), cloth=(222, .6, 1)), 'gun': dict(flame=(200, .75, 1.05), gold=(190, .35, 1.1), cloth=(214, .7, 1)), 'uarm': dict(flame=(204, .82, 1.02), gold=None, cloth=(222, .55, 1))},
    'fire4b': {'*': dict(flame=(4, .92, .92), gold=None, cloth=(240, .2, .7)), 'head': dict(flame=(12, .95, 1), gold=None, cloth=(240, .15, .7)), 'wing': dict(flame=(248, .3, .42), gold=(20, .98, 1.05), cloth=(248, .25, .6)), 'gun': dict(flame=(8, .95, .95), gold=(34, .95, 1.05), cloth=(350, .8, 1))},
    # 剑气：紫甲、银边、冰蓝的翅膀和剑    旋风：翡翠甲、黑衣、金翅膀
    'blade4a': {'*': dict(armor=(268, .6, .82), gold=(215, .1, 1.15), cloth=(250, .35, 1.1), green=(268, .5, 1.1)), 'wing': dict(armor=(196, .45, 1.12), gold=(210, .12, 1.15), cloth=(250, .35, 1.1)), 'gun': dict(armor=(192, .6, 1.12), gold=(200, .2, 1.1), cloth=(250, .35, 1.1))},
    'blade4b': {'*': dict(armor=(158, .78, .78), gold=None, cloth=None, green=(44, .25, 1.5)), 'wing': dict(armor=(47, .5, 1.1), gold=(44, .35, 1.1), cloth=None), 'gun': dict(armor=(140, .6, 1.05), gold=None, cloth=None)},
    # 大力：森林绿、奶白、金边，栗色头发    弹弓：海军蓝、白、金边，金发
    'fam4a': {'*': dict(cloth=(140, .68, .82), gold=None, white=None), 'head': dict(cloth=(20, .62, .72), gold=None, white=None), 'wing': dict(cloth=(88, .5, 1), gold=None, white=None)},
    'fam4b': {'*': dict(cloth=(222, .78, .95), gold=None, white=None), 'head': dict(cloth=(40, .68, 1.28), gold=(42, .5, 1.02), white=None), 'wing': dict(cloth=(204, .62, 1.12), gold=None, white=(200, .16, 1.04))},
}
sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
def _hsv(im): r = np.asarray(im.convert('RGB').convert('HSV')).astype(float) / 255; return r[..., 0] * 360, r[..., 1], r[..., 2]
def _in(x, a, b, w): return sm((x - a) / w + .5) * sm((b - x) / w + .5)
def _rgb(h, s, v):
    h = (h % 360) / 60; i = np.floor(h); f = h - i; p = v * (1 - s); q = v * (1 - s * f); t = v * (1 - s * (1 - f)); i = i.astype(int) % 6
    return np.stack([np.choose(i, c) for c in ([v, q, p, p, t, v], [t, v, v, q, p, p], [p, p, t, v, v, q])], -1)
def _paint(rgb, h, s, v, mat, dye, at=True):  # at 这一块：每种材料占几成，按成数混
    out = rgb.copy(); left = np.ones(h.shape)
    for name, (h0, h1, s0, s1, v0, v1) in mat.items():
        hh = np.where(h > h1 + (360 - (h1 - h0)) / 2, h - 360, h); w = _in(hh, h0, h1, 7) * _in(s, s0 - .03 if s0 else -1, s1 + 1 if s1 == 1 else s1, .08) * _in(v, v0 - .03 if v0 else -1, v1 + 1 if v1 == 1 else v1, .1); w = np.minimum(w, left); left = left - w; c = dye.get(name)
        if not c: continue
        th, ts, tv = c; q = (w > .5) & at; base = np.median(s[q]) if q.sum() > 50 else .7; ns = np.clip(ts * (s / max(base, .1)) ** .8, 0, 1); light = sm((v - .86) / .14) * sm((.5 - s) / .3); ns = ns * (1 - light * .7)  # 亮光还是亮光
        nh = th + np.clip(np.where(h > 180, h - 360, h) - np.median(np.where(h > 180, h - 360, h)[q]) if q.sum() > 50 else 0, -14, 14) * .6  # 留一点原来的冷暖变化，不是死板的一个色
        out += (_rgb(nh, ns, np.clip(v * tv, 0, 1)) - rgb) * w[..., None]
    return out
def paint(im, key, skin, boxes=None):  # boxes {零件: (x, y, 宽, 高)}；没有就是站着的整图，用 SHAPE 描的轮廓
    line = key[:-2]; D = DYE[key]; rgb = np.asarray(im.convert('RGB')).astype(float) / 255; h, s, v = _hsv(im); out = _paint(rgb, h, s, v, MAT[line], D['*'])
    for n, m in ([(n, _poly(im.size, q)) for n, q in SHAPE.get(line, [('head', None)])] if boxes is None else [(n, _box(im.size, q)) for n, q in boxes.items()]):
        k = 'head' if n.startswith('head') else n
        if k in D: out = out * (1 - m[..., None]) + _paint(rgb, h, s, v, MAT[line], D[k], m > .5) * m[..., None]
    k = skin[..., None]; o = Image.fromarray((np.clip(out * (1 - k) + rgb * k, 0, 1) * 255).astype('uint8')); o.putalpha(im.getchannel('A')); return o
# 站着的整图（512×512）里头盔、羽毛的轮廓，沿着黑线描的；没写的那几条上面三成是头
SHAPE = {
    'nut': [('head', [(330, 0), (330, 80), (300, 98), (282, 103), (276, 113), (262, 108), (250, 93), (238, 86), (222, 80), (214, 90), (198, 98), (185, 108), (181, 122), (179, 137), (172, 150), (168, 174), (145, 174), (145, 0)])],
    'fire': [('head', [(120, 0), (340, 0), (340, 90), (302, 118), (280, 116), (262, 108), (245, 106), (232, 100), (215, 90), (200, 82), (185, 74), (120, 74)]),
             ('wing', [(178, 74), (200, 83), (225, 97), (245, 112), (262, 130), (264, 165), (240, 158), (200, 172), (150, 185), (130, 202), (85, 206), (85, 120), (120, 100), (138, 80)]), ('wing', [(302, 121), (322, 104), (352, 90), (358, 150), (338, 168), (312, 156)])],
}
def _poly(size, pts): m = Image.new('L', size); ImageDraw.Draw(m).polygon(pts or [(0, 0), (size[0], 0), (size[0], round(size[1] * .235)), (0, round(size[1] * .235))], fill=255); return np.asarray(m.filter(ImageFilter.GaussianBlur(.8))) / 255
def _box(size, q): m = np.zeros(size[::-1]); m[q[1]:q[1] + q[3], q[0]:q[0] + q[2]] = 1; return m
if __name__ == '__main__':
    import json, os, sys, importlib.util; R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; sys.path.insert(0, R + 'scripts'); _s = importlib.util.spec_from_file_location('line', R + 'scripts/ship-evoline.py'); LN = importlib.util.module_from_spec(_s); _s.loader.exec_module(LN)
    rig = json.loads(open(R + 'public/js/evo/rig-parts.js', encoding='utf8').read().split('RIG = ')[1].rstrip().rstrip(';')); o = Image.new('RGB', (1500, 2 * 400 + 0), (216, 210, 180)); L = list(MAT)
    for i, l in enumerate(L):
        im = Image.open(f'{R}public/sprites/evo/{l}4.webp').convert('RGBA')
        for j, t in enumerate('ab'): p = paint(im, f'{l}4{t}', LN.skin(im)); p.save(f'{R}public/sprites/evo/{l}4{t}.webp', quality=88, method=4); p = p.resize((400, 400)); o.paste(p, (i * 300 - 50, j * 400), p)
        sh = Image.open(f'{R}public/sprites/evo/rig_{l}4.webp').convert('RGBA'); bx = {n: tuple(q[:4]) for n, q in rig[l + '4'].items()}; sk = LN.skin(sh, [bx[n] for n in ('head', 'head2', 'head3', 'fist')])
        for t in 'ab': paint(sh, f'{l}4{t}', sk, bx).save(f'{R}public/sprites/evo/rig_{l}4{t}.webp', quality=86, method=4)
    o.save('/tmp/dye.jpg', quality=90)
