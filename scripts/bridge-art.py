# -*- coding: utf-8 -*-
"""造桥的图（12-26，任务单 55）：python3 -W ignore scripts/bridge-art.py  → public/sprites/play/bridge_*.webp，再跑 ship-play.py 登记
原图放 art-inbox/2026-12-26-play4/，没到的先用现成的木板、绳子素材拼着顶（stand 那几个函数）
  bridge_mat   四种材料，一行一种 [路板, 木棍, 绳子, 钢梁]，每格 480×64，中间一段可以拉长
  bridge_pin   [岸上的金钉子, 普通钉子, 选中的金钉子, 灯]，每格 96×96
  bridge_break 断成两截，一行一种 [路板, 木棍, 绳子]，左右两列，每格 240×64
  bridge_pole  [石墩, 木柱子, 钢柱子]，每格 160×400，脚底对齐"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SP = f'{R}/public/sprites'; OUT = f'{SP}/play'
LAN = Image.LANCZOS; INK = (62, 32, 12, 255)
op = lambda n: Image.open(f'{SP}/{n}.webp').convert('RGBA')
save = lambda j, n: j.save(f'{OUT}/{n}.webp', quality=90, method=6)
wood = op('ui/topwood').crop((60, 20, 1100, 150))
def plank(w, h, val, sat=1.25, lines=0, ends=True, tear=0):
    """用画好的木纹裁一根：深棕描边、上亮下暗；tear 1 右头是木茬，-1 左头是木茬"""
    k = 4; m = Image.new('L', (w * k, h * k), 0); d = ImageDraw.Draw(m); r = 7 * k; b = 3 * k
    if tear == 0: d.rounded_rectangle((b, b, w * k - b, h * k - b), r, fill=255)
    else:
        rng = np.random.RandomState(h + w); n = 5; pts = [(b, b)]; x1 = w * k - b
        for i in range(n + 1): y = b + (h * k - 2 * b) * i / n; pts.append((x1 - (rng.randint(4, 34) * k if i % 2 == 0 else 0), y))
        pts.append((b, h * k - b)); d.polygon(pts, fill=255)
        if tear < 0: m = m.transpose(Image.FLIP_LEFT_RIGHT)
    m = m.resize((w, h), LAN); t = wood.resize((w, max(h, round(130 * w / 1040))), LAN).crop((0, 0, w, h)); t = ImageEnhance.Color(ImageEnhance.Brightness(t).enhance(val)).enhance(sat); a = np.asarray(t).astype(float)
    g = np.linspace(1.22, .78, h)[:, None, None]; a[..., :3] = np.clip(a[..., :3] * g, 0, 255); t = Image.fromarray(a.astype('uint8')); ov = Image.new('RGBA', t.size); dd = ImageDraw.Draw(ov); dd.rectangle((0, 5, w, 8), fill=(255, 236, 190, 130))
    for i in range(1, lines): x = round(w * i / lines); dd.line((x, 0, x, h), fill=INK, width=3); dd.line((x + 3, 0, x + 3, h), fill=(255, 226, 170, 120), width=2)
    t = Image.alpha_composite(t, ov); out = Image.new('RGBA', (w, h)); ink = Image.new('RGBA', (w, h), INK); out.paste(ink, (0, 0), m); inner = m.filter(ImageFilter.MinFilter(7)); out.paste(t, (0, 0), inner); return out
def rope(w, h):
    j = op('play/dig_tile'); c = j.crop((396, 0, 528, 132)); c = c.crop(c.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()); c = c.crop((8, 0, c.width - 8, c.height)); k = h / c.height; c = c.resize((round(c.width * k), h), LAN); o = Image.new('RGBA', (w, h))
    for x in range(0, w, c.width): o.paste(c, (x, 0))
    return o
def ball(c, ring=None):
    S = 96 * 4; y, x = np.mgrid[0:S, 0:S].astype(float); d = np.hypot(x - S / 2, y - S / 2) / (S / 2); q = np.hypot(x - S * .4, y - S * .36) / (S / 2); o = np.zeros((S, S, 4)); base = np.array(c, float)
    if ring: o[d < .98] = [*ring, 255]
    o[d < .84] = INK; f = (d < .7); lit = np.clip(1.35 - q * .75, .55, 1.5)[..., None]; o[f, :3] = np.clip(base * lit, 0, 255)[f]; o[f, 3] = 255; e = (d > .42) & (d < .47); o[e, :3] *= .72; s = np.hypot(x - S * .4, y - S * .36) < S * .06; o[s, :3] = 255
    return Image.fromarray(o.astype('uint8')).resize((96, 96), LAN)
def stand():
    mat = Image.new('RGBA', (480, 256)); mat.alpha_composite(plank(480, 60, 1.45, 1.35, 12), (0, 2)); mat.alpha_composite(plank(480, 44, 1.2, 1.1), (0, 74)); mat.alpha_composite(rope(480, 26), (0, 147)); mat.alpha_composite(plank(480, 48, 1.5, .1, 16), (0, 200)); save(mat, 'bridge_mat')
    pin = Image.new('RGBA', (384, 96)); [pin.alpha_composite(j, (i * 96, 0)) for i, j in enumerate([ball((250, 190, 40)), ball((190, 196, 206)), ball((255, 206, 60), (255, 244, 150)), ball((255, 226, 120), (255, 200, 60))])]; save(pin, 'bridge_pin')
    br = Image.new('RGBA', (480, 192)); [br.alpha_composite(plank(236, 60, 1.45, 1.35, 6, tear=t), (i * 242, 2)) for i, t in enumerate((1, -1))]; [br.alpha_composite(plank(236, 44, 1.2, 1.1, tear=t), (i * 242, 74)) for i, t in enumerate((1, -1))]; [br.alpha_composite(rope(200, 26), (i * 240 + 20, 147)) for i in range(2)]; save(br, 'bridge_break')
    st = op('play/dig_tile').crop((132, 0, 264, 132)); po = Image.new('RGBA', (480, 400)); [po.alpha_composite(st.resize((130, 130), LAN), (15, y)) for y in (270, 140, 10)]
    for i, (v, s) in enumerate(((1.15, 1.1), (1.5, .1))): p = plank(396, 46, v, s).rotate(90, expand=True); po.alpha_composite(p, (160 * (i + 1) + 57, 4)); po.alpha_composite(st.resize((96, 60), LAN), (160 * (i + 1) + 32, 340))
    save(po, 'bridge_pole')
def real():
    """正式图（12-26 晚到）：按顶替图的格子切，画面里的位置不用改。木板、木棍、绳子、钢梁各取一行；柱子中段拉长，顶上的铁环和底座不变形"""
    import importlib.util; from scipy import ndimage as nd
    _s = importlib.util.spec_from_file_location('road', f'{R}/scripts/ship-road.py'); RD = importlib.util.module_from_spec(_s); _s.loader.exec_module(RD)
    RD.SRC = next((d for d in (f'{R}/art-inbox/2026-12-26-play4', (os.environ.get('GG_MAIN') or os.path.dirname(os.popen(f'git -C "{R}" rev-parse --path-format=absolute --git-common-dir 2>/dev/null').read().strip())) + '/art-inbox/2026-12-26-play4') if os.path.isdir(d)), ''); got = []
    has = lambda n: os.path.exists(f'{RD.SRC}/{n}.png')
    def parts(n):  # 一块一块找出来，从上到下、从左到右
        im = RD.clear(n); a = np.asarray(im)[..., 3] > 60; lb, k = nd.label(nd.binary_dilation(a, iterations=3)); out = []
        for o in nd.find_objects(lb):
            y, x = o
            if (y.stop - y.start) * (x.stop - x.start) > 4000: out.append((y.start, x.start, im.crop((x.start, y.start, x.stop, y.stop)).crop(im.crop((x.start, y.start, x.stop, y.stop)).getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())))
        return out
    fit = lambda j, w, h: j.resize((w, h), LAN)
    if has('bridge_mat1') and has('bridge_mat2'):
        a = [c for _, _, c in sorted(parts('bridge_mat1'), key=lambda q: q[0])]; b = sorted(parts('bridge_mat2'), key=lambda q: q[0]); beam = b[0][2]; low = sorted(b[1:], key=lambda q: q[1]); assert len(a) == 3 and len(low) == 3, (len(a), len(low))
        mat = Image.new('RGBA', (480, 256)); [mat.alpha_composite(fit(j, 480, h), (0, y)) for j, y, h in ((a[0], 2, 60), (a[1], 74, 44), (a[2], 143, 34), (beam, 200, 48))]; save(mat, 'bridge_mat'); got.append('bridge_mat')
        po = Image.new('RGBA', (480, 400)); st = low[0][2]; st = fit(st, 150, 130); [po.alpha_composite(st, (5, y)) for y in (6, 137, 268)]
        for i, (_, _, c) in enumerate(low[1:]): k = 150 / c.width; c = fit(c, 150, round(c.height * k)); t = round(c.height * .42); e = round(c.height * .62); need = 392 - t - (c.height - e); x = 160 * (i + 1) + 5; po.alpha_composite(c.crop((0, 0, 150, t)), (x, 6)); po.alpha_composite(c.crop((0, t, 150, e)).resize((150, need), LAN), (x, 6 + t)); po.alpha_composite(c.crop((0, e, 150, c.height)), (x, 6 + t + need))
        save(po, 'bridge_pole'); got.append('bridge_pole')
    if has('bridge_break'):
        c = sorted(parts('bridge_break'), key=lambda q: q[0]); c = [j for r in range(3) for _, _, j in sorted(c[r * 2:r * 2 + 2], key=lambda q: q[1])]; assert len(c) == 6, len(c); br = Image.new('RGBA', (480, 192))
        for i, j in enumerate(c): r = i // 2; h = (60, 44, 46)[r]; br.alpha_composite(fit(j, 236, h), (i % 2 * 242, r * 64 + (64 - h) // 2))
        save(br, 'bridge_break'); got.append('bridge_break')
    if has('bridge_pin'):  # 四颗一样大的圆，灯按高放
        c = [j for _, _, j in sorted(parts('bridge_pin'), key=lambda q: q[1])]; assert len(c) == 4, len(c); pin = Image.new('RGBA', (384, 96))
        for i, j in enumerate(c): k = 92 / max(j.size); j = j.resize((round(j.width * k), round(j.height * k)), LAN); pin.alpha_composite(j, (i * 96 + (96 - j.width) // 2, (96 - j.height) // 2))
        save(pin, 'bridge_pin'); got.append('bridge_pin')
    if has('bridge_poster'): Image.open(f'{RD.SRC}/bridge_poster.png').convert('RGB').resize((640, 533), LAN).save(f'{OUT}/bridge.webp', quality=84, method=6); got.append('bridge')
    print('换上正式图：', *got)
if __name__ == '__main__': stand(); real(); print('没列在上面的先用现成素材顶着')
