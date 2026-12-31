#!/usr/bin/env python3
"""背景、地面、大王动作、走路图（TAI-97）：把 art-inbox/2027-01-01-icons/out/ 里不是「一格一个图标」的大图做成游戏用的图。
新图用新名字（老名字后面加 _v2），不盖旧图。
用法：python3 -W ignore scripts/ship-scene27.py [大图名…]   不写就把画好的全做一遍
要能接着铺的（地面、天空、长条远景）由这里找一条最不显眼的线接起来，不靠画的人对得准。"""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib
ic = importlib.import_module('ship-icons27')
IN, SP = ic.IN, ic.SP
def rgb(n): return Image.open(f'{IN}{n}.png').convert('RGB')
def save(im, n, q=88): os.makedirs(os.path.dirname(SP + n), exist_ok=True); im.save(f'{SP}{n}_v2.webp', quality=q, method=6); print(n + '_v2', im.size)
def loop(im, ax, m, soft=5):
    """首尾接上：头 m 像素和尾 m 像素叠在一起，沿着两边最像的那条线剪开"""
    a = np.asarray(im).astype(float)
    if ax == 0: a = a.transpose(1, 0, 2)
    H, W = a.shape[:2]; L, Rr = a[:, :m], a[:, W - m:]
    e = np.abs(L - Rr).sum(2); e = nd.gaussian_filter(e, 2) + 1; e[:, :4] += 400; e[:, -4:] += 400
    c = e.copy()
    for y in range(1, H):
        p = c[y - 1]; c[y] += np.minimum(p, np.minimum(np.r_[1e9, p[:-1]], np.r_[p[1:], 1e9]))
    s = np.zeros(H, int); s[-1] = c[-1].argmin()
    for y in range(H - 2, -1, -1):
        x = s[y + 1]; lo = max(0, x - 1); s[y] = lo + c[y, lo:x + 2].argmin()
    k = np.clip((np.arange(m)[None] - s[:, None]) / soft + .5, 0, 1)[..., None]  # 0 = 用尾巴，1 = 用头
    o = np.concatenate([Rr * (1 - k) + L * k, a[:, m:W - m]], 1)
    if ax == 0: o = o.transpose(1, 0, 2)
    return Image.fromarray(o.round().astype('uint8'))
def cover(im, w, h, cy=.5):
    k = max(w / im.width, h / im.height); p = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x, y = (p.width - w) // 2, round((p.height - h) * cy); return p.crop((x, y, x + w, y + h))
def flat(im, s=60):
    """地面：把大块的明暗压平，铺开来才不会一格亮一格暗"""
    a = np.asarray(im).astype(float); b = np.stack([nd.gaussian_filter(a[..., i], s, mode='wrap') for i in range(3)], 2); return Image.fromarray(np.clip(a - (b - b.mean((0, 1))) * .85, 0, 255).round().astype('uint8'))
def parts(n, c, r):
    """按一块一块归格，回每格贴边的图，和它在大图里的位置"""
    ic.S[n] = (c, r, 0, [None] * (c * r)); return ic.cells(n)
def ground(n):
    im = rgb(n); im = loop(loop(im, 1, 200), 0, 200); return flat(im).resize((512, 512), Image.LANCZOS)
def frames(n, c, r, fw, fh, tall, foot, order=None, by=None):
    """动作图：每格同样缩放、脚踩同一条线、身子放正中，排成一行。tall = 第 by 格（不写就是最高的）缩到多高"""
    q = [x for x in parts(n, c, r)]; q = [q[i] for i in (order or range(len(q)))]; ref = q[by].height if by is not None else max(x.height for x in q); k = tall / ref
    k = min(k, (fw - 4) / max(x.width for x in q), (foot - 2) / max(x.height for x in q)); b = Image.new('RGBA', (fw * len(q), fh))
    for i, x in enumerate(q):
        p = x.convert('RGBa').resize((round(x.width * k), round(x.height * k)), Image.LANCZOS).convert('RGBA'); a = np.asarray(p)[..., 3] > 60; xs = np.where(a)[1]; cx = (np.median(xs) + (xs.min() + xs.max()) / 2) / 2
        X = min(max(2, round(fw / 2 - cx)), fw - p.width - 2); b.paste(p, (fw * i + X, foot - p.height), p)
    return b
J = {}
for p in 'village forest snow cave market sea sand cloud'.split():
    J[f'地_{p}_草'] = lambda n, p=p: save(ground(n), f'tale/ground_{p}')
    J[f'地_{p}_路'] = lambda n, p=p: save(ground(n), f'tale/path_{p}')
    def edge(n, p=p):
        im = Image.open(f'{IN}{n}.png').convert('RGBA'); a = np.asarray(im).copy(); a[..., 3] = np.clip((a[..., 3].astype(int) - 40) * 255 // 190, 0, 255); im = ic.bleed(Image.fromarray(a)); save(im.convert('RGBa').resize((768, 512), Image.LANCZOS).convert('RGBA'), f'tale/edge_{p}')
    J[f'地_{p}_边'] = edge
for b in 'cact cap cat clock fog gull octo snow straw toad tree well'.split():
    def boss(n, b=b):
        o = np.asarray(ic.oldpic('tale/boss_' + b))[..., 3] > 60; ys = np.where(o)[0]; save(frames(n, 2, 2, 560, 480, (ys.max() - ys.min()) * BK.get(b, 1), 440), f'tale/bossact_{b}', 90)
    J['大王_' + b] = boss
BK = {}  # 大王: 新动作放大几倍才和原来站着的一样大（照头的大小比）
for k in ['day', 'night', 'pool', 'kaiju', 'tomb'] + [a + b for a in ('hard_', 'nm_') for b in ('day', 'night', 'pool', 'kaiju', 'tomb')]:
    J['天_' + k] = lambda n, k=k: save((lambda i: i.resize((720, round(720 * i.height / i.width)), Image.LANCZOS))(loop(rgb(n), 0, 260)), 'play/sky_' + k, 84)
for k in 'castle cellar ice lava mushroom'.split(): J['塔_' + k] = lambda n, k=k: save(cover(rgb(n), 720, 320), 'play/tower_bg_' + k)
for i in '123':
    J['水管_' + i] = lambda n, i=i: save(cover(rgb(n), 860, 1290), 'play/pipe_bg' + i)
    J['跳_' + i] = lambda n, i=i: save((lambda m: m.resize((640, round(640 * m.height / m.width)), Image.LANCZOS))(loop(rgb(n), 0, 260)), 'play/jump_bg' + i, 84)
for i in '12345': J['洞_' + i] = lambda n, i=i: save(cover(rgb(n), 860, 1290), 'play/dig_bg' + i)
J['塔_天'] = lambda n: save(rgb(n).resize((720, 1080), Image.LANCZOS), 'play/tower_sky')
J['塔_海报'] = lambda n: save(cover(rgb(n), 960, 800), 'play/tower')
J['蛇地'] = lambda n: save(loop(loop(rgb(n), 1, 60), 0, 60).resize((320, 320), Image.LANCZOS), 'play/snake_ground')
J['景_雪球'] = lambda n: save(cover(rgb(n), 860, 1290, 0), 'play/snow_bg')
J['景_砖块'] = lambda n: save(cover(rgb(n), 720, 960, 1), 'play/brick_bg')
J['景_泡泡'] = lambda n: save(cover(rgb(n), 860, 1147, 1), 'play/bubble_bg')
for n, o, z in [('景_地面', 'play/ground', 480), ('景_草地', 'play/bomb_ground', 480), ('景_树篱', 'play/pac_wall', 400)]: J[n] = lambda n, o=o, z=z: save(flat(loop(loop(rgb(n), 1, 200), 0, 200)).resize((z, z), Image.LANCZOS), o)
def strip(n, o):
    im = rgb(n); im = im.crop((0, im.height // 4, im.width, im.height * 3 // 4)); im = loop(im, 1, 220); save(im.resize((1500, round(1500 * im.height / im.width)), Image.LANCZOS), o)
for i in '12345': J['条_track' + i] = lambda n, i=i: strip(n, 'play/track_far' + i); J['条_hill' + i] = lambda n, i=i: strip(n, 'play/hill_far' + i)
for i in '1234': J['夜_track' + i] = lambda n, i=i: strip(n, f'play/track_far{i}n')
J['条_track5n'] = lambda n: strip(n, 'play/track_far5n'); J['条_mush'] = lambda n: strip(n, 'play/mush_bg'); J['条_run'] = lambda n: strip(n, 'play/run_bg')
for k in 'nrel': J['舞台_' + k] = lambda n, k=k: save(cover(rgb(n), 960, 640), 'lab/lab_stage_' + k)
for k in ['duo', 'shiny']: J['舞台_' + k] = lambda n, k=k: save(ic.seat(parts(n, 1, 1)[0], 'lab/lab_stage_' + k, 960, True), 'lab/lab_stage_' + k)
for n, o, w, h in [('顶_运动', 'ui/sport_head', 900, 250), ('顶_图鉴', 'ui/zdex_head', 1080, 260), ('顶_更新', 'ui/news_head', 1080, 280), ('顶_周报', 'ui/week_head', 800, 185), ('顶_悄悄话', 'ui/wh_say_head', 900, 300)]:
    J[n] = lambda n, o=o, w=w, h=h: save(cover(rgb(n), round(w * 1.2), round(h * 1.2), HY.get(n, .5)), o)
HY = {}  # 顶图取哪一段：0 最上面，1 最底下
J['建档_底'] = lambda n: save(cover(rgb(n), 750, 1572, .5), 'ui/ob_bg')
J['行动_池塘'] = lambda n: save(ic.seat(parts(n, 1, 1)[0], 'raid/pond', 640, True), 'raid/pond')
for n, o, z in [('物_背包', 'ui/bag_head', 690), ('物_家长', 'ui/ob_parent', 774), ('物_队伍', 'ui/tg_team', 766), ('物_没大王', 'ui/boss_none', 630)]: J[n] = lambda n, o=o, z=z: save(ic.seat(parts(n, 1, 1)[0], o, z, True), o, 90)
J['走_骑士'] = lambda n: save(frames(n, 4, 1, 320, 300, 270, 292), 'raid/walk_mob_castle_knight', 90)
J['走_冰精灵'] = lambda n: save(frames(n, 4, 1, 320, 260, 226, 250), 'raid/walk_mob_ice_sprite', 90)
def panes(n):
    for q, o in zip(parts(n, 3, 1), ['ui/up_all', 'ui/up_plant', 'ui/up_power']): save(q.convert('RGBa').resize((400, 600), Image.LANCZOS).convert('RGBA'), o)
J['框_升级'] = panes
if __name__ == '__main__':
    av = sys.argv[1:] or [k for k in J if os.path.exists(f'{IN}{k}.png')]
    for n in av: J[n](n)
