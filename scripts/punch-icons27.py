#!/usr/bin/env python3
"""把旧图标里没挖空的死白挖掉（不重画，只修这几处）：python3 -W ignore scripts/punch-icons27.py
每张写几个点：点在哪块白上就挖哪块；存成 <旧名>_v2.webp，旧图不动。"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'sprites')
# 点的坐标是原图像素；第三个数是「多白算白」，不写就是 225
P = {
    'icons/task_boardgame': [(90, 77)],
    'icons/task_call_elders': [(82, 51), (152, 91)],
    'icons/task_hw_all': 'all',
    'icons/task_mental_math': 'all',
    'icons/task_swim': [(121, 46), (97, 106)],
    'icons/task_make_bed': [(51, 52, 205), (69, 46, 205)],
}
# 'all'：这个框里所有挨着深色描边的白都挖（x0, y0, x1, y1）
BOX = {'icons/task_hw_all': (40, 25, 78, 90), 'icons/task_mental_math': (38, 30, 156, 164)}


def punch(n, pts):
    im = Image.open(f'{S}/{n}.webp').convert('RGBA')
    a = np.asarray(im).astype(float)
    rgb, al = a[..., :3], a[..., 3].copy()
    lo, ch = rgb.min(2), rgb.max(2) - rgb.min(2)
    hole = np.zeros(al.shape, bool)
    if pts == 'all':
        x0, y0, x1, y1 = BOX[n]
        lb, k = nd.label((lo > 225) & (ch < 22) & (al > 100))
        for i in range(1, k + 1):
            ys, xs = np.where(lb == i)
            if len(ys) >= 4 and xs.min() >= x0 and xs.max() <= x1 and ys.min() >= y0 and ys.max() <= y1:
                hole |= lb == i
    else:
        for p in pts:
            t = p[2] if len(p) > 2 else 225
            lb, _ = nd.label((lo > t) & (ch < 22) & (al > 100))
            v = lb[p[1], p[0]] or np.bincount(lb[p[1] - 3:p[1] + 4, p[0] - 3:p[0] + 4].ravel())[1:].argmax() + 1
            hole |= lb == v
    # 边上两圈：按「离白多近、离描边多近」算透明度，颜色换成描边自己的，不留白边
    ring = nd.binary_dilation(hole, iterations=3) & ~hole
    out = rgb.copy()
    lum = rgb.mean(2)
    for y, x in zip(*np.where(ring)):
        ys, xs = slice(max(0, y - 3), y + 4), slice(max(0, x - 3), x + 4)
        w = rgb[ys, xs].reshape(-1, 3)
        l = lum[ys, xs].ravel()
        o = w[l.argsort()[:3]].mean(0)
        k = np.clip((250 - lum[y, x]) / max(30, 250 - o.mean()), 0, 1)
        if k < .93:
            al[y, x] *= k
            out[y, x] = o
    al[hole] = 0
    r = np.dstack([out, al]).round().astype('uint8')
    r[r[..., 3] == 0] = 0
    Image.fromarray(r).save(f'{S}/{n}_v2.webp', quality=95, method=6)


for n, p in P.items():
    punch(n, p)
