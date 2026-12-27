# -*- coding: utf-8 -*-
"""木头圆钮的喇叭（icons/ui_say.webp）：和 ui_close、ui_back 一套。木头取自 ui_close（把叉抹平），喇叭取自 ui_speaker（改成奶白）。
用法：python3 scripts/say-button.py"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

MOUTH = (.80, .40, .10, .27)  # 喇叭口：中心和半宽半高，占喇叭身子的比例
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'sprites', 'icons')
knob = np.asarray(Image.open(os.path.join(D, 'ui_close.webp')).convert('RGBA'), 'float32').copy()
h, w = knob.shape[:2]
r, g, b = knob[..., 0], knob[..., 1], knob[..., 2]
solid = knob[..., 3] > 200
yy, xx = np.mgrid[0:h, 0:w]
cream = solid & (r > 200) & (g > 185) & (b > 160)
lab, n = nd.label(cream)
big = lab == (1 + np.argmax(nd.sum(cream, lab, range(1, n + 1))))  # 最大的一块奶白就是叉
cy, cx = nd.center_of_mass(big)
hole = nd.binary_dilation(big, iterations=round(w * .075))
# 抹平：洞里的颜色从四周的木头慢慢渗进来
fill = knob[..., :3].copy()
for c in range(3):
    near = nd.distance_transform_edt(hole, return_indices=True)[1]
    v = fill[..., c][near[0], near[1]]
    fill[..., c] = np.where(hole, nd.gaussian_filter(v, w * .035), fill[..., c])
knob[..., :3] = fill
out = Image.fromarray(knob.clip(0, 255).astype('uint8'))

sp = Image.open(os.path.join(D, 'ui_speaker.webp')).convert('RGBA')
sp = sp.crop(sp.getchannel('A').getbbox())
Q = 3  # 先放大三倍画，再缩回来，边才干净
k = w * .64 / sp.width * Q
sp = sp.resize((round(sp.width * k), round(sp.height * k)), Image.LANCZOS)
s = np.asarray(sp, 'float32'); a = s[..., 3:] / 255
# 缩到三四十像素还要认得出：整个喇叭做成一块奶白（手柄也是），只有喇叭口深一点，外面一圈深棕描边
A = np.pad(a[..., 0], 12 * Q)
disk = lambda q: np.hypot(*np.mgrid[-int(q) - 1:int(q) + 2, -int(q) - 1:int(q) + 2]) <= q
lab, n = nd.label(A > .5)
body = nd.gaussian_filter((lab == (1 + np.argmax(nd.sum(A > .5, lab, range(1, n + 1))))).astype('float32'), Q) > .5  # 顺一下毛边
wave = nd.binary_dilation((A > .5) & ~nd.binary_dilation(body, disk(2 * Q)), disk(1.6 * Q))  # 声波太细，加粗一点
shape = nd.gaussian_filter((nd.binary_erosion(body, disk(1.5 * Q)) | wave).astype('float32'), .8)
edge = nd.gaussian_filter(nd.binary_dilation(body | wave, disk(3.2 * Q)).astype('float32'), .8)
ink = np.array([92, 52, 28.]); milk = np.array([255, 246, 228.])
ys, xs = np.nonzero(body); W0, H0 = xs.max() - xs.min(), ys.max() - ys.min()
Y, X = np.mgrid[0:A.shape[0], 0:A.shape[1]]
mouth = (((X - xs.min() - W0 * MOUTH[0]) / (W0 * MOUTH[2])) ** 2 + ((Y - ys.min() - H0 * MOUTH[1]) / (H0 * MOUTH[3])) ** 2) < 1
mouth = nd.gaussian_filter(mouth.astype('float32'), .8)[..., None]
fillc = milk * (1 - mouth) + np.array([205, 150, 98.]) * mouth
shade = np.clip((Y - ys.min()) / H0, 0, 1)[..., None]
fillc = fillc * (1 - .06 * shade)
rgb = ink * (1 - shape[..., None]) + fillc * shape[..., None]
al = np.maximum(edge, shape)
horn = Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype('uint8'))
horn = horn.resize((horn.width // Q, horn.height // Q), Image.LANCZOS)
out.alpha_composite(horn, (round(cx - horn.width / 2 + w * .005), round(cy - horn.height / 2)))
out.save(os.path.join(D, 'ui_say.webp'), quality=92, method=6)
print('ui_say.webp', out.size, os.path.getsize(os.path.join(D, 'ui_say.webp')) // 1024, 'KB')
