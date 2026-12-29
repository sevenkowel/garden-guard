#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""枪手四条样片（激光炮、光柱大招、喷火喷冰、格林机枪，12-29）的图：python3 -W ignore scripts/gun3/art.py [名字…]，不写就全做
原图是任务单「枪手激光炮大招喷火喷冰机枪16张」，放 art-inbox/2026-12-29-gun3/。切好的直接放进 public/sprites/dun/；没到的跳过"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); IN = R + '/art-inbox/2026-12-29-gun3/'; OUT = R + '/public/sprites/dun/'
_a, sys.argv = sys.argv, ['x', 'none']; src = open(R + '/scripts/fx-dun.py', encoding='utf8').read().split("for k in sys.argv[1:] or ALL")[0]; F = {'__file__': R + '/scripts/fx-dun.py'}; exec(compile(src, 'fx-dun', 'exec'), F); sys.argv = _a
key, degreen, sm = F['key'], F['degreen'], F['sm']; L3 = Image.LANCZOS
rd = lambda n: Image.open(IN + n + '.png').convert('RGB')
def put(name, im, q=88): im.save(OUT + name + '.webp', quality=q, method=6, alpha_quality=92); print(name, im.size, os.path.getsize(OUT + name + '.webp') // 1024, 'KB')
def box(im, t=40): return im.getchannel('A').point(lambda q: 255 if q > t else 0).getbbox()
def row(name, L, q=86): put(name, Image.fromarray(np.concatenate(L, 1), 'RGBA'), q)
def cells(a, nx, ny, w):  # 等分切格，格子边上收虚，免得露出方框
    H, W = a.shape[0] // ny, a.shape[1] // nx; L = []
    for y in range(ny):
        for x in range(nx): c = a[y * H:(y + 1) * H, x * W:(x + 1) * W].astype(float).copy(); Y, X = np.mgrid[:H, :W]; e = np.minimum(np.minimum(X, W - 1 - X) / W, np.minimum(Y, H - 1 - Y) / H); c[..., 3] *= sm(e, 0, .04); L.append(np.asarray(Image.fromarray(c.astype(np.uint8), 'RGBA').resize((w, round(H * w / W)), L3)))
    return L
def split2(n):  # 上下两行的道具：按中间最宽的空白分开
    a = degreen(IN + n + '.png'); r = (a[..., 3] > 60).sum(1); H = a.shape[0]; m = int(H * .3); z = r[m:int(H * .7)]; best = (0, 0); s = None
    for i, v in enumerate(list(z) + [1]):
        if v == 0 and s is None: s = i
        if v and s is not None: best = max(best, (i - s, s)); s = None
    c = m + best[1] + best[0] // 2; return [Image.fromarray(x, 'RGBA') for x in (a[:c], a[c:])]
def cannon():  # 左右对齐着缩，两门炮的握把在同一个地方；大的那门炮口的火花另外画，这里留着一圈红光
    s, b = split2('cannon'); k = .6; o = Image.new('RGBA', (824, 440))
    for i, im in enumerate((s, b)): im = im.crop(box(im)); im = im.resize((round(im.width * k), round(im.height * k)), L3); o.alpha_composite(im, (4, 4 if i == 0 else 196)); print('cannon', i, im.size)
    put('wp_lcan', o, 92)
def flamer():
    s, b = split2('flamer'); k = .6; o = Image.new('RGBA', (744, 500))
    for i, im in enumerate((s, b)): im = im.crop(box(im)); im = im.resize((round(im.width * k), round(im.height * k)), L3); o.alpha_composite(im, (4, 2 + i * 250)); print('flamer', i, im.size)
    put('wp_flamer', o, 92)
def lmuz(): row('fx_lmuz', cells(key(rd('lmuz'), .04, .4), 2, 2, 420))
def rows3(n, w, lo=.04, top=.4):  # 三行的长条：按亮度找每行的中线，切成一样高
    a = key(rd(n), lo, top); H = a.shape[0]; L = []
    for i in range(3): c = a[i * H // 3:(i + 1) * H // 3]; L.append(c)
    return L
def lbeam():
    L = []
    for c in rows3('lbeam', 0): h, W = c.shape[:2]; m = c[..., 3].astype(float).sum(1); y = int((m * np.arange(h)).sum() / m.sum()); p = np.zeros((h * 2, W, 4), np.uint8); p[h - y:h * 2 - y] = c; p = p[h // 2:h // 2 + h]; e = np.minimum(np.arange(h), h - 1 - np.arange(h)) / h; p = p.astype(float); p[..., 3] *= sm(e, 0, .06)[:, None]; L.append(np.asarray(Image.fromarray(p.astype(np.uint8), 'RGBA').resize((1200, round(h * 1200 / W)), L3)))
    put('fx_lbeam', Image.fromarray(np.concatenate(L, 0), 'RGBA'), 88); a = np.concatenate(L, 0)[:, :220].astype(float); a[..., 3] *= (1 - sm(np.arange(220) / 220, .55, 1.))[None]; put('fx_lcap', Image.fromarray(a.astype(np.uint8), 'RGBA'), 88)  # 圆头单独一张，右边慢慢变淡，盖在流动的那段上，接缝就看不见了
def hero(): im = Image.fromarray(degreen(IN + 'hero.png'), 'RGBA'); im = im.crop(box(im)); put('gun_face', im.resize((round(760 * im.width / im.height), 760), L3), 90)
def pillar():
    a = key(rd('pillar'), .04, .42).astype(float); W = a.shape[1] // 3; L = []
    for i in range(3): c = a[:, i * W:(i + 1) * W].copy(); c[..., 3] *= 1 - .22 * sm(c[..., :3].min(-1) / 255, .55, .95); X = np.arange(W) / W; c[..., 3] *= sm(np.minimum(X, 1 - X), 0, .06)[None]; H = c.shape[0]; Y = np.arange(H) / H; c[..., 3] *= (1 - sm(Y, .97, 1.))[:, None]; L.append(np.asarray(Image.fromarray(c.astype(np.uint8), 'RGBA').resize((380, round(380 * H / W)), L3)))
    row('fx_skypillar', L, 88)
def foot():  # 每格中间多画了一截竖着的光，去掉，只留贴地的那圈
    L = []
    for c in cells(key(rd('foot'), .04, .42), 2, 2, 520): c = c.astype(float); H, W = c.shape[:2]; Y, X = np.mgrid[:H, :W]; c[..., 3] *= 1 - (1 - sm(np.abs(X / W - .5), .05, .2)) * (1 - sm(Y / H, .42, .56)); L.append(c.astype(np.uint8))
    row('fx_pfoot', L)
def burst(): row('fx_pburst', cells(key(rd('burst'), .04, .4), 2, 2, 460))
def warn(): i = Image.fromarray(key(rd('warn'), .03, .5), 'RGBA'); i = i.crop(box(i, 8)); put('fx_pwarn', i.resize((560, round(560 * i.height / i.width)), L3), 84)
def fpuff(): row('fx_fpuff', cells(key(rd('fpuff'), .03, .4, 60), 4, 2, 300))
def ipuff(): row('fx_ipuff', cells(key(rd('ipuff'), .03, .55, 70), 4, 2, 300))
def shard(): row('fx_ishard', cells(key(rd('shard'), .05, .3), 4, 2, 180))
def mfan(): i = Image.fromarray(key(rd('mfan'), .04, .45), 'RGBA'); i = i.crop(box(i, 14)); put('fx_mfan', i.resize((520, round(520 * i.height / i.width)), L3), 86)
def mflash(): row('fx_mflash', cells(key(rd('mflash'), .05, .4), 2, 2, 260))
def tracer():
    L = []
    for c in rows3('tracer', 0, .05, .4): im = Image.fromarray(c, 'RGBA'); im = im.crop(box(im, 30)); L.append(np.asarray(im.resize((360, 72), L3)))
    put('fx_mtrace', Image.fromarray(np.concatenate(L, 0), 'RGBA'), 88)
def gatling():  # 出图被拦了，没有再试：机身用喷冰器那张的后半截（压成暗紫铁色），六根枪管按转到的角度现算，一共六张，转起来接得上
    _, b = split2('flamer'); b = b.crop(box(b)); a = np.asarray(b).astype(float).copy(); H0, W0 = a.shape[:2]; Y, X = np.mgrid[:H0, :W0]
    a[..., 3] *= 1 - ((X > 520) | ((X > 484) & (Y > 178))); a = a[:, :524]; g = a[..., :3].mean(-1, keepdims=True); skin = (a[..., 0] - a[..., 2] > 26)[..., None]; pur = g * np.array([.78, .7, .9]); a[..., :3] = np.where(skin, a[..., :3] * .92, pur * .8 + a[..., :3] * .12); body = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
    W, H, cy, x0, x1, R, r = 1150, 440, 100, 500, 1096, 54, 19; rs = np.random.RandomState(7); tex = nd.gaussian_filter(rs.random((240, W)), (.8, 9)); tex = (tex - tex.mean()) / tex.std(); L = []
    def tube(o, xa, xb, y, r, lum, warm=0):  # 一根铁管：上亮下暗，外面一圈黑描边
        h = int(r * 2); u = (np.arange(h) + .5) / h; v = np.interp(u, [0, .16, .34, .6, .86, 1], [70, 150, 196, 112, 62, 84]) * lum; w = int(xb - xa); q = np.repeat(v[:, None], w, 1) + tex[:h, int(xa):int(xa) + w] * 9 * lum; c = np.dstack([q * (1 + .05 * warm), q * .99, q * (1.03 - .1 * warm)]); im = Image.fromarray(np.dstack([c, np.full((h, w), 255.)]).clip(0, 255).astype(np.uint8), 'RGBA'); d = ImageDraw.Draw(o); d.rounded_rectangle((xa - 5, y - r - 5, xb + 5, y + r + 5), 5, fill=(18, 16, 20, 255)); o.alpha_composite(im, (int(xa), int(round(y - r))))
    for i in range(6):
        o = Image.new('RGBA', (W, H)); tube(o, x0, x1 - 12, cy, 15, .5); t = [(np.cos(k), np.sin(k)) for k in (np.pi / 3 * (j + i / 6) for j in range(6))]
        for z, s in sorted(t): tube(o, x0, x1, cy + s * R, r * (.88 + .12 * z), .52 + .5 * max(0, (z + 1) / 2))
        o.alpha_composite(body, (0, 20)); d = ImageDraw.Draw(o); d.rounded_rectangle((470, 286, 496, 374), 8, fill=(18, 16, 20, 255)); [d.line((474 + j, 292, 474 + j, 368), fill=(int(150 - abs(j - 7) * 7), int(142 - abs(j - 7) * 7), int(160 - abs(j - 7) * 7), 255)) for j in range(18)]
        for xa, w, k in ((x0 - 14, 58, 1.12), (x0 + 262, 34, 1.06), (x1 - 74, 46, 1.12)): tube(o, xa, xa + w, cy, (R + r) * k, .74, 1); d = ImageDraw.Draw(o); [d.ellipse((xa + w / 2 - 6, cy + e * R * 1.02 - 6, xa + w / 2 + 6, cy + e * R * 1.02 + 6), fill=(176, 172, 170, 255), outline=(24, 22, 26, 255), width=3) for e in (-1, 0, 1)]
        d = ImageDraw.Draw(o)
        for z, s in sorted(t): y = cy + s * R; e = 9 + 3 * z; d.ellipse((x1 - e + 4, y - r + 1, x1 + e + 4, y + r - 1), fill=(150, 146, 148, 255), outline=(18, 16, 20, 255), width=4); d.ellipse((x1 - e * .5 + 5, y - r * .5, x1 + e * .5 + 5, y + r * .5), fill=(16, 14, 18, 255))
        L.append(np.asarray(o.crop((0, 0, W, H)).resize((760, round(H * 760 / W)), L3)))
    put('wp_gat', Image.fromarray(np.concatenate(L, 0), 'RGBA'), 92); print('一格', L[0].shape)
def icons():  # 两个新技能的图标：喷射器压在火、冰上面，金边用枪手别的图标那一圈，才是一套
    S = 336; o = Image.new('RGBA', (S * 2, S)); Y, X = np.mgrid[:S, :S]; r = np.hypot(X - S / 2, Y - S / 2) / (S / 2); G = split2('flamer'); ring = np.array(Image.open(R + '/public/sprites/dun/gun_icon.webp').convert('RGBA').crop((0, 0, 168, 168))); y, x = np.mgrid[:168, :168]; ring[..., 3] = (ring[..., 3] * np.clip((np.hypot(x - 83.5, y - 83.5) - 63) / 2.5, 0, 1)).astype(np.uint8); ring = Image.fromarray(ring, 'RGBA').resize((S, S), L3)
    for i, (n, a, b, c) in enumerate((('fpuff', (170, 60, 24), (50, 14, 16), 4), ('ipuff', (70, 130, 190), (16, 30, 66), 3))):
        t = np.clip(r, 0, 1)[..., None]; A = Image.fromarray(np.dstack([np.array(a) * (1 - t) + np.array(b) * t, np.full((S, S), 255.)]).astype(np.uint8), 'RGBA'); p = Image.fromarray(cells(key(rd(n), .03, .4, 60), 4, 2, 400)[c - 1], 'RGBA'); A.alpha_composite(p.crop((60, 40, 396, 376)), (0, 0)); g = G[i]; g = g.crop(box(g)); g = g.resize((258, round(258 * g.height / g.width)), L3).rotate(24, Image.BICUBIC, expand=True); A.alpha_composite(g, ((S - g.width) // 2, (S - g.height) // 2 + 8)); A.putalpha(Image.fromarray((np.clip((.8 - r) * 60, 0, 1) * 255).astype(np.uint8))); A.alpha_composite(ring); o.paste(A, (S * i, 0))
    put('gun_icon3', o.resize((336, 168), L3), 90)
ALL = {k: v for k, v in list(globals().items()) if callable(v) and k in 'cannon flamer gatling lmuz lbeam hero pillar foot burst warn fpuff ipuff shard mfan mflash tracer icons'.split()}
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL:
        if k not in ('icons', 'gatling') and not os.path.exists(IN + k + '.png'): print('还没有', k); continue
        ALL[k]()
