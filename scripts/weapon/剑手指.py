# 剑客四种：盖在剑柄上的那块只留手，不带衣服。原来是照剑柄转着剪的一块方的，剑上有强化光、光龙时，方边就露出来了
#   光着手指的：认肤色；戴手套的（光剑）：照手的位置留一个边上慢慢变淡的圆。ship-dunweapon.py 出图时过一遍
import math
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

# 戴护手的：手的正中离握的地方多远、多宽多高（整张姿势的像素，照图量的），边上 4 像素慢慢变淡
BOX = {'kat r': (1, -6, 21, 23), 'kat s0': (4, -4, 21, 21), 'lit s0': (2, -6, 19.5, 22), 'lit r': (2, 2, 20, 17)}; BOX0 = (0, -4, 23, 23)
def hands(im, p, glove=None):  # glove：戴着护手，别认肤色（金边、皮带的颜色和手指太像）
    a = np.array(im).astype(int); r, g, b, al = (a[..., i] for i in range(4)); H, W = al.shape; yy, xx = np.mgrid[:H, :W]
    skin = (al > 90) & (r > 150) & (r - b > 34) & (r - g > 12) & (r - g < 92) & (g > b)
    skin = nd.binary_opening(skin, iterations=1); lab, n = nd.label(nd.binary_dilation(skin, iterations=3)); keep = np.zeros_like(skin)
    pts = [p[q] for q in 'nf' if q in p]
    x, y, w = pts[0]; ux, uy = math.cos(math.radians(w)), math.sin(math.radians(w))
    along = (xx - x) * ux + (yy - y) * uy; off = np.abs(-(xx - x) * uy + (yy - y) * ux)
    for i in range(1, n + 1):
        m = (lab == i) & skin; s = m.sum()
        if s < 60: continue
        if np.abs(along[m]).min() < 14 and np.median(off[m]) < 17 and abs(np.median(along[m])) < 72: keep |= m & (off < 17)
    if keep.sum() >= 160 and not glove:  # 手指往外 5 像素：带上黑描边；缝填满
        m = nd.binary_closing(np.pad(keep, 8), iterations=5)[8:-8, 8:-8]; m = nd.binary_fill_holes(m); m = nd.binary_dilation(m, iterations=4) & (off < 23); how = '指'
        # 描边再往外就是手套、衣服：离手指 2 像素以外只留深的
        d = nd.distance_transform_edt(~nd.binary_closing(np.pad(keep, 8), iterations=5)[8:-8, 8:-8]); lum = (r * 3 + g * 6 + b) / 10; m &= (d < 2.2) | (lum < 74)
        A = np.array(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8))).astype(float) / 255
    else:
        cx, cy, rx, ry = glove or BOX0; d = (np.abs((xx - x - cx) / rx) ** 3 + np.abs((yy - y - cy) / ry) ** 3) ** (1 / 3); A = np.clip((1.09 - d) * min(rx, ry) / 4, 0, 1); how = '圆'
    o = np.array(im); o[..., 3] = np.round(al * A).astype('uint8'); o[o[..., 3] < 6] = 0
    return Image.fromarray(o), how

def worn(k, n):
    if (k == 'kat' and n[0] in 'asr') or (k == 'lit' and n[0] in 'bcsr'): return BOX.get(f'{k} {n}') or BOX.get(f'{k} {n[0]}') or BOX0
