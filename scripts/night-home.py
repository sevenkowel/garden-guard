# -*- coding: utf-8 -*-
"""首页花园的夜景：拿白天那两张画调成月光下的样子，窗户、火把、温室亮灯。
用法：python3 scripts/night-home.py  →  public/sprites/base/home_night.webp、home_night_wide.webp
别在页面上盖半透明的深色来装晚上（会灰蒙蒙的）；白天的画换了，重跑这个就行。"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'sprites', 'base')
# 建筑的框和 app.js 的 BASE_LAYOUT 一样（百分比）；灯：[x, y, 半径] 像素；window：玻璃的中心和半宽半高
JOBS = {
    'home_scene.webp': dict(out='home_night.webp', sky=290,
        box=dict(house=[13, 17.5, 45, 39], plot=[57, 21, 89, 36], fence=[37, 38, 65, 56.5], greenhouse=[9.5, 45.5, 30.5, 60], boss=[63, 52, 92, 71.5], podium=[29.5, 58.5, 52, 71], bridge=[63.5, 36.5, 83, 45]),
        window=[[247, 506, 24, 30], [376, 466, 18, 22], [390, 611, 25, 32]],
        lamp=[[265, 700, 210, .75], [390, 640, 130, .5], [785, 590, 260, .8], [550, 960, 240, .6], [220, 1040, 190, .8], [733, 1095, 150, .8], [868, 1140, 150, .8], [840, 1260, 220, .35], [437, 1290, 190, .55], [920, 960, 130, .6]],
        fire=[[733, 1090, 70], [868, 1132, 70]], green=[220, 1010, 95, 125]),
    'home_scene_wide.webp': dict(out='home_night_wide.webp', sky=95,
        box=dict(house=[15, 12.5, 33, 50], plot=[36, 14, 53.5, 37.5], fence=[45, 36, 62.5, 65], greenhouse=[29, 48, 42, 75], boss=[71, 17.5, 89.5, 54], podium=[61, 59, 76, 81], bridge=[58, 34, 70, 46]),
        window=[[395, 312, 23, 28], [520, 272, 17, 21], [537, 408, 23, 29]],
        lamp=[[410, 500, 210, .75], [540, 440, 130, .5], [850, 330, 260, .8], [1030, 610, 250, .6], [685, 690, 200, .8], [1437, 345, 150, .8], [1578, 370, 150, .8], [1500, 510, 220, .35], [1300, 800, 200, .55], [1152, 270, 130, .6]],
        fire=[[1437, 340, 70], [1578, 365, 70]], green=[685, 640, 95, 125]),
}


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def cut(a, box, soft=14):
    """框里的建筑：从框边往里漫，草地和路一路漫过去，碰到描边停下；漫不到的就是建筑"""
    h, w = a.shape[:2]
    x0, y0, x1, y1 = int(box[0] * w / 100), int(box[1] * h / 100), int(box[2] * w / 100), int(box[3] * h / 100)
    p = a[y0:y1, x0:x1]
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    lum = p[..., 0] * .3 + p[..., 1] * .59 + p[..., 2] * .11
    grass = (g > r * 1.0) & (g > b * 1.18) & (lum > 95)
    path = (r > g - 4) & (r - b > 12) & (r - b < 105) & (lum > 125)
    shade = (g >= r * .96) & (g > b * 1.05) & (lum > 70)
    river = (b > r + 18) & (lum > 95)
    ok = grass | path | shade | river | ((np.abs(r - g) < 18) & (lum > 185))
    H, W = ok.shape
    # 能漫过去的地方先收窄 2 像素（描边有小缺口也漏不进去），漫完再放回来
    thin = ndimage.binary_erosion(ok, iterations=2, border_value=1)
    rim = np.zeros_like(ok); rim[[0, -1], :] = True; rim[:, [0, -1]] = True
    seen = ndimage.binary_propagation(rim & thin, mask=thin)
    seen = ndimage.binary_dilation(seen, iterations=3) & ok
    m = Image.fromarray(((~seen) * 255).astype('uint8'))
    m = m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))  # 去掉草地上零碎的花、小石子
    Y, X = np.mgrid[0:H, 0:W]
    edge = np.minimum(np.minimum(X, W - 1 - X), np.minimum(Y, H - 1 - Y))  # 靠框边慢慢淡掉，不留方方的切边
    out = np.zeros((h, w), 'float32'); out[y0:y1, x0:x1] = np.asarray(m, 'float32') / 255 * smooth(edge, 0, soft)
    return out


def night(src, job):
    a = np.asarray(Image.open(os.path.join(BASE, src)).convert('RGB'), 'float32')
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype('float32')
    lum = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11)[..., None]
    # 月光：先收一点颜色，再偏蓝；暗的更暗、亮的留住，对比不丢
    env = (a * .86 + lum * .14) * np.array([.33, .60, .92], 'float32')
    k = env.max(axis=2, keepdims=True) / 200
    env *= .62 + .55 * smooth(k, .1, .95)
    # 天空：上深下浅的蓝
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    sb, sl = ndimage.gaussian_filter(b - r, 1.6), ndimage.gaussian_filter(lum[..., 0], 1.2)  # 抹掉压缩留下的小方块，不然云边上一格一格的
    sky = (smooth(sb, -12, 30) * smooth(sl, 120, 170) * smooth(-yy, -job['sky'], -job['sky'] * .8))[..., None]
    t = (yy / job['sky']).clip(0, 1)[..., None]
    deep = (np.array([18, 34, 92]) * (1 - t) + np.array([58, 98, 172]) * t) * (.72 + .42 * lum / 230)
    env = env * (1 - sky) + deep * sky
    # 建筑：只比白天暗一点点，颜色留着
    mask = np.zeros((h, w), 'float32')
    for k, box in job['box'].items():
        m = cut(a, box, 60 if k == 'boss' else 14)
        if k in ('bench', 'cart'): m = m * ~((g > r * .97) & (g > b * 1.18))  # 椅背、轮子缝里露出来的草
        mask = np.maximum(mask, m)
    if 'keep' in job: mask = np.maximum(mask, job['keep'](a) * .8)  # 果子、红花这种小块的暖色：别压成黑的
    mask = np.asarray(Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)), 'float32')[..., None] / 255
    bld = a * np.array([.74, .72, .84], 'float32')
    out = env * (1 - mask) + bld * mask
    # 灯光照在地上、墙上：越近越暖
    for x, y, rad, p in job['lamp']:
        d = np.sqrt((xx - x) ** 2 + ((yy - y) * 1.45) ** 2) / rad
        out += (np.exp(-(d * 1.55) ** 2) * p)[..., None] * a * np.array([.42, .30, .06], 'float32')
    # 温室里亮着灯
    x, y, rx, ry = job['green']
    d = ((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2
    out += (smooth(-d, -1.25, -.2))[..., None] * mask * np.array([58, 40, 6], 'float32')
    # 窗户：玻璃换成暖黄，窗格不动
    halo = np.zeros((h, w), 'float32')
    for x, y, rx, ry in job['window']:
        d = ((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2
        glass = (d < 1) & (lum[..., 0] < 150) & (r - b < 62)
        g2 = np.asarray(Image.fromarray((glass * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)), 'float32')[..., None] / 255
        lit = np.stack([np.full((h, w), 255.), 214 - 40 * ((yy - y) / ry).clip(-1, 1), 110 - 45 * ((yy - y) / ry).clip(-1, 1)], -1)
        out = out * (1 - g2) + lit * g2
        halo = np.maximum(halo, np.exp(-d * .55) * .55)
    for x, y, rad in job['fire']:
        halo = np.maximum(halo, np.exp(-(((xx - x) ** 2 + (yy - y) ** 2) / rad ** 2) * 2.2) * .6)
    out = 255 - (255 - out.clip(0, 255)) * (1 - halo[..., None] * np.array([.55, .36, .08], 'float32'))
    im = Image.fromarray(out.clip(0, 255).astype('uint8'))
    p = os.path.join(BASE, job['out']); im.save(p, quality=86, method=6)
    print(job['out'], im.size, os.path.getsize(p) // 1024, 'KB')


if __name__ == '__main__':
    for s, j in JOBS.items():
        night(s, j)
