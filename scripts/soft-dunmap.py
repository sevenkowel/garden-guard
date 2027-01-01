#!/usr/bin/env python3
"""雾海传说的世界地图调淡（2027-01-01 主人：和新的海边小镇比太艳）：python3 scripts/soft-dunmap.py   约 2 秒，dun/map.webp → dun/map2.webp
只动颜色，画没动，所以五个地方的位置（shops.js 的 SPOT）不用改。老图别删，线上旧版本在用。
按色相分开收，别整张一起降（会发灰）：紫、品红收得最多，往灰蓝、豆沙色靠；海从青绿往镇子的蓝靠、亮一点（别收淡，会发灰发阴）；云去掉紫气；叶子、熔岩只收一点。改了 KEY 里的数要看一眼整张图"""
import importlib.util, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); D = HERE + '/../public/sprites/dun/'
sp = importlib.util.spec_from_file_location('soft', HERE + '/soft-dun.py'); S = importlib.util.module_from_spec(sp); sp.loader.exec_module(S)
# (色相, 挪到哪个色相, 颜色留多少)。中间的按远近过渡。红 25、黄 90、绿 135、青 200、蓝 255、紫 300、品红 330
KEY = [(0, 14, .62), (25, 36, .84), (50, 54, .84), (75, 76, .84), (100, 97, .78), (125, 119, .76), (150, 145, .76), (180, 212, .95), (200, 240, 1.05), (225, 250, 1.1), (250, 254, 1), (270, 257, .78), (290, 262, .56), (308, 290, .44), (325, 345, .5), (345, 364, .6), (360, 374, .62)]
def tone(a):
    o = S.lab(a); L, A, B = o[..., 0], o[..., 1], o[..., 2]; C = np.hypot(A, B); h = np.degrees(np.arctan2(B, A)) % 360
    k = np.array(KEY, float); to = np.interp(h, k[:, 0], k[:, 1]); keep = np.interp(h, k[:, 0], k[:, 2])
    C = C * keep; C = np.where(C > .1, .1 + (C - .1) * .45, C)
    L = L + .035 * np.clip((.62 - L) / .4, 0, 1) * np.clip((L - .2) / .12, 0, 1)  # 暗的地方抬一点点，墨线不动
    blue = np.interp(h, [170, 200, 275, 300], [0, 1, 1, 0]) * np.clip(C / .03, 0, 1); L = L + .05 * blue * np.clip((L - .3) / .1, 0, 1) * np.clip((.8 - L) / .1, 0, 1)  # 海和天：往镇子那片清亮的蓝提一点
    L = L + .025 * np.clip((L - .72) / .1, 0, 1) * np.clip((.97 - L) / .1, 0, 1)  # 云和雪：白一点
    r = np.radians(to); return S.rgb(np.dstack([L, C * np.cos(r), C * np.sin(r)]))
if __name__ == '__main__':
    out = sys.argv[1] if sys.argv[1:] else D + 'map2.webp'
    a = np.asarray(Image.open(D + 'map.webp').convert('RGB')).astype(float); im = Image.fromarray(np.clip(tone(a), 0, 255).astype('uint8'))
    im.save(out, quality=88, **({'method': 4} if out.endswith('.webp') else {})); print('✓', out, os.path.getsize(out) // 1024, 'KB')
