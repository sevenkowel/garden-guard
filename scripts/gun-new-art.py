#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""枪手新招样片（12-29，尼尔狙击、量子爆弹）的图：python3 -W ignore scripts/gun-new-art.py [名字…]，不写就全做
原图是任务单「枪手尼尔狙击和量子爆弹13张」，放 art-inbox/2026-12-29-gun/；镜框、枪、子弹、图标没用出的图（出图工具拦过）：镜框现算，枪和子弹用游戏里现成的铁步枪、黄铜子弹加长，图标用现成的枪和炸弹拼。没到的图跳过"""
import os, sys, importlib.util
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); IN = R + '/art-inbox/2026-12-29-gun/'; OUT = R + '/public/sprites/dun/'
_a, sys.argv = sys.argv, ['x', 'none']; src = open(R + '/scripts/fx-dun.py', encoding='utf8').read().split("for k in sys.argv[1:] or ALL")[0]; F = {'__file__': R + '/scripts/fx-dun.py'}; exec(compile(src, 'fx-dun', 'exec'), F); sys.argv = _a
key, degreen, save, sm = F['key'], F['degreen'], F['save'], F['sm']; L3 = Image.LANCZOS
def put(name, im, q=88): im.save(OUT + name + '.webp', quality=q, method=6, alpha_quality=92); print(name, im.size, os.path.getsize(OUT + name + '.webp') // 1024, 'KB')
def cells(a, nx, ny, w, ground=0):
    """等分切格：每格边上收虚（免得露出方框）。ground：地面线在多高，底边收成一道弧、两头收虚，不然像刀切的"""
    H, W = a.shape[0] // ny, a.shape[1] // nx; L = []
    for y in range(ny):
        for x in range(nx):
            c = a[y * H:(y + 1) * H, x * W:(x + 1) * W].astype(float).copy(); Y, X = np.mgrid[:H, :W]; e = np.minimum(np.minimum(X, W - 1 - X) / W, np.minimum(Y, H - 1 - Y) / H); c[..., 3] *= sm(e, 0, .035); 
            if ground: u = np.abs(X / W * 2 - 1); lim = ground - .085 * u ** 2.2; c[..., 3] *= (1 - sm(Y / H, lim - .055, lim + .012)) * (1 - sm(u, .72, .97) * sm(Y / H, ground - .3, ground - .12))
            L.append(np.asarray(Image.fromarray(c.astype(np.uint8), 'RGBA').resize((w, round(H * w / W)), L3)))
    return L
def cloudkey(im, lo=.04, top=.3): return key(im, lo, top, 60)  # 云、烟：亮一点就算实的，云团里的暗面才留得住
def scope():  # 瞄准镜的镜框：深枪灰的圈，外沿一道亮银，四个黑楔子
    S = 720; Y, X = np.mgrid[:S, :S]; x = (X - S / 2 + .5) / (S / 2); y = (Y - S / 2 + .5) / (S / 2); r = np.hypot(x, y); th = np.arctan2(y, x); px = 2.4 / S
    band = lambda a, b: sm(r, a - px, a + px) * (1 - sm(r, b - px, b + px)); al = band(.905, .985); lit = .5 - .5 * np.sin(th + .7); u = (r - .905) / .08
    v = 46 + 70 * lit * np.exp(-((u - .45) / .3) ** 2) + 150 * (.35 + .65 * lit) * np.exp(-((u - .9) / .09) ** 2) - 30 * np.exp(-((u - .12) / .08) ** 2); rs = np.random.RandomState(4); v += nd.gaussian_filter(rs.random((S, S)), 1.4) * 40 - 20
    for k in range(48): v -= 26 * np.exp(-((np.mod(th - k * np.pi / 24 + np.pi, 2 * np.pi) - np.pi) * r / .006) ** 2) * (np.abs(u - .4) < .2)  # 一圈刻度槽
    col = np.dstack([v * .96, v, v * 1.06]); sh = band(.86, .905) * (r - .86) / .045 * .55; wedge = np.zeros_like(r)
    for a in range(4): c, s = np.cos(a * np.pi / 2), np.sin(a * np.pi / 2); p = x * c + y * s; q = np.abs(-x * s + y * c); w = np.interp(p, [.74, .92], [.004, .02]); wedge = np.maximum(wedge, (p > .74) * (p < .92) * (1 - sm(q, w - px, w + px)))
    A = np.maximum(np.maximum(al, sh), wedge); k = np.maximum(wedge * (1 - al), sh * (1 - al))[..., None]; put('fx_scope', Image.fromarray(np.dstack([col * (1 - np.minimum(k * 4, 1)) + 12 * np.minimum(k * 4, 1), A * 255]).clip(0, 255).astype(np.uint8), 'RGBA'))
def rifle():  # 狙击枪：现成的铁步枪，枪管拉长一倍，上面架一支镜子
    b = Image.open(OUT + 'wp_base.webp').convert('RGBA').crop((340, 297, 640, 380)); K = 2; b = b.resize((b.width * K, b.height * K), L3); W = 860; o = Image.new('RGBA', (W, 210)); y = 44
    cut, end = 196 * K, 276 * K; bar = b.crop((cut, 0, end, b.height)); mz = b.crop((end, 0, b.width, b.height)); o.paste(b.crop((0, 0, cut, b.height)), (0, y)); bw = W - cut - mz.width; o.paste(bar.resize((bw, b.height), L3), (cut, y)); o.paste(mz, (W - mz.width, y))
    d = ImageDraw.Draw(o)
    def tube(x0, x1, cy, h, hi=208):  # 一截铁管：上面亮、下面暗，外面一圈深描边
        d.rounded_rectangle((x0 - 5, cy - h / 2 - 5, x1 + 5, cy + h / 2 + 5), 7, fill=(18, 18, 20, 255))
        for i in range(int(h)): u = i / h; v = int(np.interp(u, [0, .22, .5, 1], [120, hi, 118, 62])); d.line((x0, cy - h / 2 + i, x1, cy - h / 2 + i), fill=(v, v, int(v * 1.03), 255))
    for x in (214, 330): d.rectangle((x - 5, 40, x + 19, 78), fill=(18, 18, 20, 255)); d.rectangle((x, 44, x + 14, 76), fill=(104, 104, 110, 255))
    tube(176, 392, 32, 24); tube(372, 424, 32, 40); tube(160, 196, 32, 34); d.rectangle((420, 16, 427, 48), fill=(120, 190, 226, 255)); d.rectangle((262, 8, 288, 20), fill=(18, 18, 20, 255)); d.rectangle((266, 6, 284, 17), fill=(150, 150, 156, 255))
    tube(W - 62, W - 8, y + 36, 26); [d.rectangle((W - 50 + i * 16, y + 28, W - 44 + i * 16, y + 46), fill=(28, 28, 32, 255)) for i in range(3)];
    put('wp_snipe', o.resize((540, 132), L3), 92)
def rnd():  # 一颗长长的狙击子弹：现成的黄铜子弹，去掉尾巴上的风，弹壳拉长、弹头拉尖
    b = Image.open(OUT + 'fx_brass.webp').convert('RGBA'); k = 4; b = b.crop((178, 0, 296, 80)).resize((118 * k, 320), L3); c1, c2 = 20 * k, 60 * k; W = 940; o = Image.new('RGBA', (W, 320)); hd = 330; mid = W - c1 - hd; o.paste(b.crop((0, 0, c1, 320)), (0, 0)); o.paste(b.crop((c1, 0, c2, 320)).resize((mid, 320), L3), (c1, 0)); o.paste(b.crop((c2, 0, b.width, 320)).resize((hd, 320), L3), (c1 + mid, 0)); o = o.resize((330, 96), L3); a = np.asarray(o).copy(); a[..., :3] = np.clip(a[..., :3] * .94, 0, 255); o = Image.fromarray(a, 'RGBA'); put('fx_round', o.crop(o.getchannel('A').point(lambda q: 255 if q > 30 else 0).getbbox()), 92)
rd = lambda n: Image.open(IN + n + '.png').convert('RGB')
def impact(): save('shot', cells(key(rd('impact'), .05, .4), 2, 2, 380))
def web(): a = key(rd('web'), .08, .4).astype(float); H, W = a.shape[:2]; Y, X = np.mgrid[:H, :W]; a[..., 3] *= 1 - sm(np.hypot(X / W * 2 - 1, Y / H * 2 - 1), .8, 1.); put('fx_web', Image.fromarray(a.astype(np.uint8), 'RGBA').resize((640, 640), L3), 84)
def edge():  # 四个角各切一块，画的时候贴在屏幕四角（屏幕多宽都不会拉变形）
    a = key(rd('edge'), .05, .5).astype(float); H, W = a.shape[:2]; h, w = H // 2, W // 2; L = []
    for k in range(4): c = a[k // 2 * h:(k // 2 + 1) * h, k % 2 * w:(k % 2 + 1) * w].copy(); Y, X = np.mgrid[:h, :w]; dx = (X if k % 2 == 0 else w - 1 - X) / w; dy = (Y if k < 2 else h - 1 - Y) / h; c[..., 3] *= 1 - sm(np.maximum(dx, dy), .72, .98); L.append(np.asarray(Image.fromarray(c.astype(np.uint8), 'RGBA').resize((420, round(420 * h / w)), L3)))
    save('sedge', L, 84)
def target(): i = Image.fromarray(key(rd('target'), .06, .45), 'RGBA'); i = i.crop(i.getchannel('A').point(lambda q: 255 if q > 24 else 0).getbbox()); put('fx_ntar', i.resize((560, round(560 * i.height / i.width)), L3), 86)
def bomb():  # 洋红底抠掉，转成头朝右、横着放，画的时候再转到飞的方向
    a = np.asarray(rd('bomb')).astype(float); d = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; al = 1 - sm(d, 20, 120); k = np.minimum(a[..., 0], a[..., 2]) - np.maximum(a[..., 1], 0); ex = np.maximum(k - 8, 0); a[..., 0] -= ex; a[..., 2] -= ex; i = Image.fromarray(np.dstack([a, nd.gaussian_filter(al, .6) * al * 255]).clip(0, 255).astype(np.uint8), 'RGBA').rotate(45, Image.BICUBIC, expand=True); i = i.crop(i.getchannel('A').point(lambda q: 255 if q > 60 else 0).getbbox()); put('fx_nbomb', i.resize((520, round(520 * i.height / i.width)), L3), 90)
def fire(): save('nfire', cells(key(rd('fire'), .05, .36), 3, 2, 420, .765))
def dome(): a = key(rd('dome'), .07, .62); i = Image.fromarray(a, 'RGBA'); i = i.crop(i.getchannel('A').point(lambda q: 255 if q > 40 else 0).getbbox()); put('fx_ndome', i.resize((760, round(760 * i.height / i.width)), L3), 86)
def cloud(): save('ncloud', cells(cloudkey(rd('cloud')), 3, 2, 640, .825), 86)
def smoke(): save('nsmoke', cells(key(rd('smoke'), .04, .5, 60), 2, 2, 520), 84)
def icons():  # 两个技能图标：现成的枪、炸弹拼的（出图被拦了）。左：准星压着枪；右：炸弹斜着往下，底下一团火
    S = 336; o = Image.new('RGBA', (S * 2, S)); Y, X = np.mgrid[:S, :S]; r = np.hypot(X - S / 2, Y - S / 2) / (S / 2)
    def bg(a, b): t = np.clip(r, 0, 1)[..., None]; return Image.fromarray(np.dstack([np.array(a) * (1 - t) + np.array(b) * t, np.full((S, S), 255.)]).astype(np.uint8), 'RGBA')
    A = bg((92, 74, 60), (24, 22, 34)); d = ImageDraw.Draw(A); C = S / 2
    for w, c in ((20, (120, 44, 12, 255)), (11, (242, 116, 30, 255)), (4, (255, 224, 138, 255))): d.ellipse((C - 104, C - 104, C + 104, C + 104), outline=c, width=w); [d.line((C + a * 84, C + b * 84, C + a * 134, C + b * 134), fill=c, width=w) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    g = Image.open(OUT + 'wp_snipe.webp').convert('RGBA'); g = g.resize((330, round(330 * g.height / g.width)), L3).rotate(24, Image.BICUBIC, expand=True); A.alpha_composite(g, (int(C - g.width / 2), int(C - g.height / 2)))
    B = bg((250, 150, 60), (74, 20, 26)); f = Image.open(OUT + 'fx_nfire.webp').convert('RGBA'); w = f.width // 6; f = f.crop((w * 2, 0, w * 3, f.height)).resize((360, round(360 * f.height / w)), L3); B.alpha_composite(f.crop((12, 0, 348, f.height)), (0, max(0, S - f.height + 24)))
    m = Image.open(OUT + 'fx_nbomb.webp').convert('RGBA'); m = m.resize((286, round(286 * m.height / m.width)), L3).rotate(-52, Image.BICUBIC, expand=True); B.alpha_composite(m, (max(0, int(C - m.width / 2)), max(0, int(C - m.height / 2 - 16))))
    ring = Image.open(OUT + 'gun_icon.webp').convert('RGBA').crop((0, 0, 168, 168)); a = np.array(ring); Y, X = np.mgrid[:168, :168]; q = np.hypot(X - 83.5, Y - 83.5); a[..., 3] = (a[..., 3] * np.clip((q - 63) / 2.5, 0, 1)).astype(np.uint8); ring = Image.fromarray(a, 'RGBA').resize((S, S), L3)  # 金边用枪手别的图标那一圈，才是一套
    for im in (A, B): im.putalpha(Image.fromarray((np.clip((.8 - r) * 60, 0, 1) * 255).astype(np.uint8))); im.alpha_composite(ring)
    o.paste(A, (0, 0)); o.paste(B, (S, 0)); put('gun_icon2', o.resize((336, 168), L3), 90)
ALL = dict(scope=scope, rifle=rifle, rnd=rnd, impact=impact, web=web, edge=edge, target=target, bomb=bomb, fire=fire, dome=dome, cloud=cloud, smoke=smoke, icons=icons)
for k in sys.argv[1:] or ALL:
    if k not in ('scope', 'rifle', 'rnd') and not os.path.exists(IN + k + '.png'): print('还没有', k); continue
    ALL[k]()
