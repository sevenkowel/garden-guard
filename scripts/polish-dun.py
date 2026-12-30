#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海传说画面精修（12-30）的图：python3 -W ignore scripts/polish-dun.py [名字…]，不写就全做（约 20 秒）
原图放 art-inbox/2026-12-30-polish/（Codex 画的，提示词在同名 .txt）。全部是新文件名（末尾带 2），线上旧图不动；没到的跳过"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); IN = R + '/art-inbox/2026-12-30-polish/'; OUT = R + '/public/sprites/dun/'; L3 = Image.LANCZOS
_a, sys.argv = sys.argv, ['x', 'none']; src = open(R + '/scripts/fx-dun.py', encoding='utf8').read().split("for k in sys.argv[1:] or ALL")[0]; F = {'__file__': R + '/scripts/fx-dun.py'}; exec(compile(src, 'fx-dun', 'exec'), F); sys.argv = _a
key, degreen, sm = F['key'], F['degreen'], F['sm']
PICK = dict(hit='hit_b', flow='flow_a', lmuz='lmuz_a', nfire='nfire_a', full='full_b', trace='trace_a', snhit='snhit_a', pburst='pburst_a', col1='col1_a', col2='col2_b', splash='splash_a', rocks='rocks_b', fulla2='fulla2_b')  # 每样出两张，用哪张
has = lambda n: os.path.exists(f'{IN}{PICK.get(n, n)}.png')
rd = lambda n: Image.open(f'{IN}{PICK.get(n, n)}.png').convert('RGB')
def put(name, a, q=88): im = a if isinstance(a, Image.Image) else Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA'); im.save(OUT + name + '.webp', quality=q, method=6, alpha_quality=92); print(name, im.size, os.path.getsize(OUT + name + '.webp') // 1024, 'KB')
def parts(a, nx, ny, t=26, far=9):  # 分格：按一块一块的中心归到哪一格，不按直线切，所以不会切出直边；far 近的碎片算一块
    H, W = a.shape[0] / ny, a.shape[1] / nx; m = nd.binary_dilation(a[..., 3] > t, iterations=far); l, n = nd.label(m); C = [np.zeros_like(a) for _ in range(nx * ny)]
    cm = nd.center_of_mass(a[..., 3].astype(float) + .01, l, range(1, n + 1)); w = np.zeros(n + 1, int)
    for i, (y, x) in enumerate(cm, 1): w[i] = min(ny - 1, int(y // H)) * nx + min(nx - 1, int(x // W))
    k = w[l]
    for i in range(nx * ny): C[i][m & (k == i)] = a[m & (k == i)]
    return C
def frame(C, w, h, at):  # at(i) 原图里哪一点放在格子的哪一处：(原图 x, y, 格子里 x, y, 缩放)
    L = []
    for i, c in enumerate(C):
        x, y, X, Y, s = at(i); im = Image.fromarray(c, 'RGBA'); L.append(np.asarray(im.transform((w, h), Image.AFFINE, (1 / s, 0, x - X / s, 0, 1 / s, y - Y / s), Image.BICUBIC) if s >= 1 else im.resize((round(c.shape[1] * s), round(c.shape[0] * s)), L3).transform((w, h), Image.AFFINE, (1, 0, x * s - X, 0, 1, y * s - Y), Image.BICUBIC)))
    e = [min(int((q[:, :2, 3] > 30).sum() + (q[:, -2:, 3] > 30).sum() + (q[:2, :, 3] > 30).sum() + (q[-2:, :, 3] > 30).sum()), 999) for q in L]; print('   碰到格子边的点', e); return np.concatenate(L, 1)
def grid(n, nx, ny, lo, top, base=90): a = key(rd(n), lo, top, base); return a, a.shape[1] / nx, a.shape[0] / ny
def fit(C, i0, w, h, pad=8):  # 按最大的那格定缩放，每格按自己的外框居中
    B = [np.where(c[..., 3] > 30) for c in C]; E = [(x.min(), x.max(), y.min(), y.max()) for y, x in B]; b = E[i0]; s = min((w - pad * 2) / (b[1] - b[0]), (h - pad * 2) / (b[3] - b[2])); return frame(C, w, h, lambda i: ((E[i][0] + E[i][1]) / 2, (E[i][2] + E[i][3]) / 2, w / 2, h / 2, s))
def hit(): a, W, H = grid('hit', 4, 1, .04, .35); put('fx_hit2', fit(parts(a, 4, 1), 1, 330, 230))
def hitb():  # 打中的光再出一张冷色的：拔刀、冰刃、剑舞用，和自己的剑光一个颜色
    a = np.asarray(Image.open(OUT + 'fx_hit2.webp').convert('RGBA')).astype(float); g = (a[..., 1] * .7 + a[..., 2] * .3) / 255; c = np.stack([np.interp(g, [0, .3, .6, .85, 1], v) for v in ([20, 34, 92, 206, 255], [60, 120, 206, 246, 255], [150, 214, 250, 255, 255])], -1); a[..., :3] = c; put('fx_hitb', a)
def burst():  # 大爆光：原稿是好的，以前按直线切歪了，这里按一块一块重切
    a = np.asarray(Image.open(IN + 'burst_old.png').convert('RGBA')).copy(); m = a[..., 3] > 20; l, n = nd.label(nd.binary_dilation(m, iterations=2)); X = [285, 885, 1370]; C = [np.zeros_like(a) for _ in range(4)]
    for i, (y, x) in enumerate(nd.center_of_mass(m, l, range(1, n + 1)), 1): k = sum(x > q for q in (262, 852, 1366)); C[k][l == i] = a[l == i]
    B = [np.where(c[..., 3] > 40) for c in C]; ctr = [(155, 448), (540, 445), (1105, 440), (1545, 440)]; put('fx_burst2', frame(C, 340, 340, lambda i: (*ctr[i], 170, 170, .545)))
def flow():  # 光柱里往下冲的光流：上下接得上；左右的淡出在游戏里做
    a = key(rd('flow'), .05, .5).astype(float); H, W = a.shape[:2]; b = int(H * .16); t = sm(np.arange(b) / b, 0, 1)[:, None, None]; o = a[:H - b].copy(); o[:b] = a[:b] * t + a[H - b:] * (1 - t); im = Image.fromarray(o.clip(0, 255).astype(np.uint8), 'RGBA').resize((300, 560), L3); a = np.asarray(im).astype(float); x = np.arange(300) / 300; a[..., 3] *= sm(np.minimum(x, 1 - x), 0, .16)[None]; put('fx_pflow', a, 84)
def lmuz(): a, W, H = grid('lmuz', 3, 2, .04, .3); C = parts(a, 3, 2); s = 300 / W; ys = [np.where(c[..., 3] > 200) for c in C]; put('fx_lmuz2', frame(C, 300, 260, lambda i: (np.percentile(ys[i][1][C[i][ys[i]][:, :3].min(1) > 215], 50), np.percentile(ys[i][0][C[i][ys[i]][:, :3].min(1) > 215], 50), 62, 130, s)))
def nfire(): a, W, H = grid('nfire', 3, 2, .035, .16, 40); C = parts(a, 3, 2, 26, 7); s = 420 / W; low = [np.percentile(np.where(c[..., 3] > 90)[0], 99.6) for c in C]; put('fx_nfire2', frame(C, 420, 420, lambda i: (W * (i % 3 + .5), low[i], 210, 392, s)), 86)
def pburst(): a, W, H = grid('pburst', 2, 2, .04, .35); C = parts(a, 2, 2, 26, 7); s = 460 / W; low = [np.percentile(np.where(c[..., 3] > 90)[0], 99.6) for c in C]; put('fx_pburst2', frame(C, 460, 330, lambda i: (W * (i % 2 + .5), low[i], 230, 316, s))) if 0 else top(C, W, low, s)
def top(C, W, low, s):  # 图里带的那截光柱，越往上越淡，和游戏里的光柱接上
    a = np.asarray(frame(C, 460, 330, lambda i: (W * (i % 2 + .5), low[i], 230, 316, s))).astype(float); a[..., 3] *= sm(np.arange(330) / 330, .02, .5)[:, None]; put('fx_pburst2', a)
def snhit(): a, W, H = grid('snhit', 4, 1, .04, .35); put('fx_snhit', fit(parts(a, 4, 1), 1, 400, 300))
def full():
    a, W, H = grid('full', 4, 2, .04, .3); C = parts(a, 4, 2, 26, 7); s = 260 / W
    def mid(i): ys, xs = np.where(C[i][..., 3] > 60); return ((xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2) if i % 4 < 3 else (W * (i % 4 + .5), H * (i // 4 + .5))
    for r, n in ((1, 'fx_fulli'),): put(n, frame(C[r * 4:r * 4 + 4], 260, 260, lambda i: (*mid(i + r * 4), 130, 130, s)))
def trace():
    a = key(rd('trace'), .05, .35); C = parts(a, 1, 3, 26, 14); L = []
    for c in C: ys, xs = np.where(c[..., 3] > 40); im = Image.fromarray(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA'); k = min(480 / im.width, 40 / im.height); im = im.resize((round(im.width * k), max(4, round(im.height * k))), L3); o = Image.new('RGBA', (480, 44)); o.alpha_composite(im, (480 - im.width, 22 - im.height // 2)); L.append(np.asarray(o))
    put('fx_mtrace2', np.concatenate(L, 0))
def ipuff():  # 寒气：原来那团发灰，压成冰蓝，暗的地方更透
    a = np.asarray(Image.open(OUT + 'fx_ipuff.webp').convert('RGBA')).astype(float); g = a[..., :3].max(-1) / 255; c = np.stack([np.interp(g, [0, .45, .8, 1], v) for v in ([40, 78, 176, 246], [120, 176, 232, 253], [214, 246, 255, 255])], -1); a[..., :3] = c * .86 + a[..., :3] * .14; a[..., 3] *= .35 + .65 * sm(g, .2, .75); put('fx_ipuff2', a, 84)
def mfan(): a = np.asarray(Image.open(OUT + 'fx_mfan.webp').convert('RGBA')).astype(float); H, W = a.shape[:2]; Y, X = np.mgrid[:H, :W]; r = np.hypot(X, (Y - H / 2)) / W; a[..., 3] *= 1 - sm(r, .42, .86); g = a[..., :3].max(-1) / 255; a[..., :3] = np.stack([np.interp(g, [0, .4, .75, 1], v) for v in ([150, 246, 255, 255], [40, 140, 222, 250], [10, 30, 110, 226])], -1); put('fx_mfan2', a, 84)  # 外圈那道硬弧线去掉，越往外越淡
def fulla(): C, W, H = lavas('fulla2', 4, 1); put('fx_fulla', fit(C, 1, 300, 300, 6))  # 崩山蓄满：甩一圈岩浆（第一版像血，重画的）
def fullv(): a = np.asarray(Image.open(OUT + 'fx_fulla.webp').convert('RGBA')).astype(float); g = a[..., :3].max(-1) / 510 + a[..., :3].min(-1) / 510; a[..., :3] = np.stack([np.interp(g, [0, .35, .65, 1], v) for v in ([46, 122, 206, 255], [16, 58, 150, 250], [110, 226, 255, 240])], -1); put('fx_fullv', a)  # 激光炮蓄满：和光柱同一套紫
def mflash(): a = np.asarray(Image.open(OUT + 'fx_mflash.webp').convert('RGBA')).astype(float); g = a[..., :3].max(-1) / 255 * .5 + a[..., :3].min(-1) / 255 * .5; a[..., :3] = np.stack([np.interp(g, [0, .4, .7, 1], v) for v in ([190, 252, 255, 255], [60, 150, 224, 252], [14, 34, 110, 232])], -1); put('fx_mflash2', a, 84)  # 枪口火改成暖色，和子弹一套
def foot():  # 脚下的光浪：中间那块横着的死白去掉
    a = np.asarray(Image.open(OUT + 'fx_pfoot.webp').convert('RGBA')).astype(float); n = 4; w = a.shape[1] // n; H = a.shape[0]
    for i in range(n): c = a[:, i * w:(i + 1) * w]; Y, X = np.mgrid[:H, :w]; ys = np.where(c[..., 3].max(1) > 60)[0]; cy = ys.min() * .42 + ys.max() * .58; d = np.hypot((X - w / 2) / (w * .34), (Y - cy) / (H * .2)); c[..., 3] *= .12 + .88 * sm(d, .35, 1.05)
    put('fx_pfoot2', a, 84)
def gat():  # 六根枪管一深一浅相间，转起来才看得出在转；机身用原来那张，枪管重画，一共八格（转过两根正好接上）
    o0 = np.asarray(Image.open(OUT + 'wp_gat.webp').convert('RGBA'))[:291].copy(); Z = 3; W, H = 760, 291; k = 760 / 1150; cy, x0, x1, Rr, r = 100 * k, 500 * k, 1096 * k, 54 * k, 19 * k; L = []
    body = o0.copy(); Y, X = np.mgrid[:H, :W]; body[..., 3] = np.where((X > x0 - 16 * k) & (Y < cy + (Rr + r) * 1.2 + 6 * k), 0, body[..., 3])
    def tube(im, xa, xb, y, rr, lum, tint):
        xa, xb, y, rr = [v * Z for v in (xa, xb, y, rr)]; h = max(2, round(rr * 2)); u = (np.arange(h) + .5) / h; v = np.interp(u, [0, .14, .3, .58, .86, 1], [60, 168, 226, 112, 52, 78]) * lum; q = np.repeat(v[:, None], round(xb - xa), 1); t = Image.fromarray(np.dstack([q * tint[0], q * tint[1], q * tint[2], np.full(q.shape, 255.)]).clip(0, 255).astype(np.uint8), 'RGBA'); d = ImageDraw.Draw(im); d.rounded_rectangle((xa - 9, y - rr - 9, xb + 9, y + rr + 9), 9, fill=(16, 14, 18, 255)); im.alpha_composite(t, (round(xa), round(y - rr)))
    A, B, IR = (1.16, 1.13, 1.1), (.46, .43, .46), (.86, .8, .72)
    for i in range(8):
        im = Image.new('RGBA', (W * Z, H * Z)); T = sorted((np.cos(t), np.sin(t), j % 2) for j in range(6) for t in [np.pi / 3 * (j + i / 4)]); tube(im, x0, x1 - 8, cy, 10, .4, B)
        for z, s, d in T: tube(im, x0, x1, cy + s * Rr, r * (.88 + .12 * z), .45 + .6 * max(0, (z + 1) / 2), B if d else A)
        b = Image.fromarray(body, 'RGBA').resize((W * Z, H * Z), L3); im.alpha_composite(b)
        for xa, w, q in ((x0 - 9, 38, 1.12), (x0 + 173, 22, 1.06), (x1 - 49, 30, 1.12)): tube(im, xa, xa + w, cy, (Rr + r) * q, .72, IR)
        d = ImageDraw.Draw(im)
        for z, s, dk in T: y = (cy + s * Rr) * Z; e = (6 + 2 * z) * Z; X1 = x1 * Z; rr = r * Z; d.ellipse((X1 - e + 6, y - rr, X1 + e + 6, y + rr), fill=(96, 90, 94, 255) if dk else (190, 186, 188, 255), outline=(16, 14, 18, 255), width=8); d.ellipse((X1 - e * .5 + 8, y - rr * .5, X1 + e * .5 + 8, y + rr * .5), fill=(14, 12, 16, 255))
        L.append(np.asarray(im.resize((W, H), L3)))
    put('wp_gat2', np.concatenate(L, 0), 90)
# ---- 崩山的岩浆（主人看过说像血，12-30 全部重画）：黄芯、橙身、黑壳，飞出来的是带火的石块；绿底的，黑壳才不会被抠掉
def lavas(n, nx, ny): a = degreen(f'{IN}{PICK[n]}.png'); a[..., 1] = np.minimum(a[..., 1], a[..., 0] * .92); H, W = a.shape[0] / ny, a.shape[1] / nx; return parts(a, nx, ny, 40, 5), W, H
def base(C):  # 每格的地面线：最底下那一排石头
    return [np.percentile(np.where(c[..., 3] > 120)[0], 99.7) for c in C]
def bcol():
    L = []
    for n, k in (('col1', .62), ('col2', .5)):
        C, W, H = lavas(n, 3, 2); lo = base(C); t = min(np.where(c[..., 3] > 60)[0].min() - l for c, l in zip(C, lo)); s = min(284 / -t, 318 / W); L.append(frame(C, 326, 300, lambda i: (W * (i % 3 + .5), lo[i], 163, 294, s)))
    put('fx_bcol2', np.concatenate(L, 1))
def bsplash(): C, W, H = lavas('splash', 2, 2); lo = base(C); t = min(np.where(c[..., 3] > 60)[0].min() - l for c, l in zip(C, lo)); s = min(366 / -t, 560 / W); put('fx_bsplash2', frame(C, 560, 340, lambda i: (W * (i % 2 + .5), lo[i], 280, 330, s)))
def brock(): C, W, H = lavas('rocks', 4, 2); s = 110 / W; put('fx_brock', frame(C, 110, 60, lambda i: (W * (i % 4 + .5), H * (i // 4 + .5), 55, 30, s)))
def warm(a, k=1.):  # 红的往橙黄推：越亮越黄；石头（不红的）不动
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; red = sm(r - np.maximum(b, g * .6), 40, 110)[..., None] * k; v = np.clip(r * .55 + g * .75, 0, 255) / 255; c = np.stack([np.interp(v, [0, .35, .55, .75, 1], q) for q in ([40, 214, 255, 255, 255], [8, 66, 138, 206, 244], [4, 8, 22, 60, 170])], -1); o = a.copy(); o[..., :3] = a[..., :3] * (1 - red) + c * red; return o
def bground(): a = np.asarray(Image.open(OUT + 'fx_bground.webp').convert('RGBA')).astype(float); put('fx_bground2', warm(a), 88)
def bglow(): a = np.asarray(Image.open(OUT + 'fx_bglow.webp').convert('RGBA')).astype(float); g = a[..., 3] / 255 * .5 + a[..., 1] / 510; a[..., :3] = np.stack([np.interp(g, [0, .4, .8], v) for v in ([255, 255, 255], [92, 140, 222], [16, 36, 120])], -1); put('fx_bglow2', a, 84)
ALL = {k: globals()[k] for k in 'hit hitb burst flow lmuz nfire pburst snhit trace ipuff mfan fulla fullv mflash foot gat full bcol bsplash brock bground bglow'.split()}
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL:
        if k in PICK and not has(k): print('还没有', k); continue
        ALL[k]()
