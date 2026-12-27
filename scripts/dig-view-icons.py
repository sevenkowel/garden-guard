# 青青世界镜头三个按钮的图（拉近、拉远、锁）：用现成素材拼，不新画。python3 scripts/dig-view-icons.py
# 放大镜取自 icons/task_find_reason，镜片里放一大一小的 ui/empty_sprout；锁取自 ui/ui_lock_s，开着的那张把锁环提起来
import os
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'sprites'); K = 4
load = lambda n: Image.open(f'{R}/{n}.webp').convert('RGBA')
trim = lambda im: im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
def fit(im, n):  # 缩到 n×n 里居中
    im = trim(im); s = n / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); o = Image.new('RGBA', (n, n)); o.alpha_composite(im, ((n - im.width) // 2, (n - im.height) // 2)); return o
def save(im, n):
    p = fit(im, 88).quantize(64); p.save(f'{R}/dig/{n}.png'); p.save(f'{R}/../../miniprogram/dig/img/{n}.png')

src = load('icons/task_find_reason'); big = src.resize((src.width * K, src.height * K), Image.LANCZOS)
cx, cy, ro, ri = 118 * K, 80 * K, 34 * K, 23.5 * K
q = lambda x, y: ((76.8 + x / 3.68) * K, y / 3.68 * K)
m = Image.new('L', big.size); d = ImageDraw.Draw(m); d.ellipse((cx - ro, cy - ro, cx + ro, cy + ro), fill=255); d.polygon([q(204, 432), q(262, 376), q(352, 478), q(359, 500), q(352, 528), q(322, 548), q(300, 548), q(286, 536)], fill=255); d.polygon([q(212, 398), q(236, 378), q(268, 408), q(236, 436)], fill=255)
glass = Image.composite(big, Image.new('RGBA', big.size), m)
sprout = trim(load('ui/empty_sprout'))
def lens(h):  # 镜片里放一棵高 h 的小苗
    o = glass.copy(); z = Image.new('RGBA', o.size); ImageDraw.Draw(z).ellipse((cx - ri, cy - ri, cx + ri, cy + ri), fill=(214, 240, 250, 255)); p = sprout.resize((round(sprout.width * h / sprout.height), round(h)), Image.LANCZOS)
    y = Image.new('RGBA', o.size); y.alpha_composite(p, (round(cx - p.width / 2), round(cy + min(ri * .8, h / 2) - p.height + (0 if h < ri else ri * .06)))); a = Image.new('L', o.size); ImageDraw.Draw(a).ellipse((cx - ri, cy - ri, cx + ri, cy + ri), fill=255)
    z.alpha_composite(Image.composite(y, Image.new('RGBA', o.size), a)); o.alpha_composite(z); return o
save(lens(ri * 1.75), 'near'); save(lens(ri * .8), 'far')

lk = load('ui/ui_lock_s'); w, h = lk.size
ImageDraw.floodfill(lk, (round(w * .5), round(h * .29)), (0, 0, 0, 0), thresh=90)  # 锁环中间那块白的挖掉
save(lk, 'lock')
b = trim(lk); W, H = b.size; cut = round(H * .3); up = round(H * .13); half = W // 2  # 在锁环两条腿中间切一刀：左腿接长，右腿断开
o = Image.new('RGBA', (W, H + up)); o.alpha_composite(b.crop((0, 0, W, cut)), (0, 0)); o.alpha_composite(b.crop((0, cut, W, H)), (0, cut + up))
row = b.crop((0, cut, half, cut + 1)).resize((half, up)); o.alpha_composite(row, (0, cut))
leg = [x for x in range(half, W) if b.getpixel((x, cut))[3] > 120]; g = ImageDraw.Draw(o); ed = (92, 52, 18, 255)
g.rectangle((leg[0], cut - 1, leg[-1], cut + 2), fill=ed); g.rectangle((leg[0], cut + up - 2, leg[-1], cut + up + 1), fill=ed); save(o, 'unlock')
