# -*- coding: utf-8 -*-
"""小游戏第二辑（12-26）的顶替图：正式图没到之前，用现成素材拼出同样排法的图，先让游戏跑起来
python3 -W ignore scripts/play2-stand.py [名字…]   → public/sprites/play/<名字>.webp，再登记进 play/art.js
正式图到了用 ship-play2.py 盖掉同名文件；这个脚本不会盖掉正式图（REAL 里登记的名字跳过）"""
import os, re, sys, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageEnhance
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SP = f'{R}/public/sprites'; OUT = f'{SP}/play'; ART = f'{R}/public/js/play/art.js'; REAL = f'{R}/scripts/play2-real.txt'
LAN = Image.LANCZOS
op = lambda n: Image.open(f'{SP}/{n}.webp').convert('RGBA')
trim = lambda j: j.crop(j.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
def cell(n, i, c, r):
    j = op(n); w, h = j.width // c, j.height // r; x, y = i % c * w, i // c * h; return trim(j.crop((x, y, x + w, y + h)))
def fit(j, w=None, h=None):
    k = min(w / j.width if w else 9, h / j.height if h else 9); return j.resize((max(1, round(j.width * k)), max(1, round(j.height * k))), LAN)
def put(c, j, cx, foot): c.alpha_composite(j, (max(0, round(cx - j.width / 2)), max(0, round(foot - j.height))))
def hue(j, dh=0, sat=1, val=1):  # 换颜色
    a = np.asarray(j.convert('RGBA')).astype(float) / 255; rgb = a[..., :3]; mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn + 1e-9; r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.where(mx == r, (g - b) / d % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6; s = np.where(mx > 0, (mx - mn) / (mx + 1e-9), 0); h = (h + dh) % 1; s = np.clip(s * sat, 0, 1); v = np.clip(mx * val, 0, 1)
    i = np.floor(h * 6).astype(int) % 6; f = h * 6 - np.floor(h * 6); p, q, t = v * (1 - s), v * (1 - f * s), v * (1 - (1 - f) * s); out = np.stack([np.choose(i, [v, q, p, p, t, v]), np.choose(i, [t, v, v, q, p, p]), np.choose(i, [p, p, t, v, v, q]), a[..., 3]], -1); return Image.fromarray((out * 255).round().astype('uint8'))
def strip(cells, S, cols, name, foot=True, pad=4):  # 按格子排
    rows = -(-len(cells) // cols); o = Image.new('RGBA', (cols * S, rows * S))
    for i, c in enumerate(cells):
        if c is None: continue
        j = fit(c, S - pad * 2, S - pad * 2) if max(c.size) > S or True else c; o.alpha_composite(j, (i % cols * S + (S - j.width) // 2, i // cols * S + (S - pad - j.height if foot else (S - j.height) // 2)))
    save(o, name)
def raw(cells, name, cols):  # 已经是同样大小的画布，直接接起来
    w, h = cells[0].size; o = Image.new('RGBA', (w * cols, h * -(-len(cells) // cols))); [o.alpha_composite(c, (i % cols * w, i // cols * h)) for i, c in enumerate(cells)]; save(o, name)
DONE = []; ONLY = [a for a in sys.argv[1:]]; HAVE = set(open(REAL).read().split()) if os.path.exists(REAL) else set()
def save(j, n, q=86):
    if n in HAVE or (ONLY and not any(n.startswith(o) for o in ONLY)): return
    p = f'{OUT}/{n}.webp'; j.save(p, quality=q, method=4); os.chmod(p, 0o644); DONE.append(n)
def tyre(w, h):
    t = cell('play/tank_me', 2, 4, 1); s = t.crop((0, round(t.height * .2), round(t.width * .16), round(t.height * .96))); j = s.resize((w, h), LAN); m = Image.new('L', (w * 4, h * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w * 4 - 1, h * 4 - 1), w * 1.6, fill=255); j.putalpha(ImageChops.multiply(j.getchannel('A').point(lambda v: 255 if v > 20 else 0), m.resize((w, h), LAN))); return j
def ride(rider, S, rh, ty, lift, rot=0, more=None):  # 一格：骑在一只大轮子上的背影
    c = Image.new('RGBA', (S, S)); put(c, tyre(*ty), S / 2, S - 3); put(c, fit(rider, h=rh, w=S * .8), S / 2, S - lift)
    if rot: c = c.rotate(rot, Image.BICUBIC, center=(S / 2, S - 4))
    if more: more(c)
    return c
def moto():
    b = cell('play/bomb_hero', 6, 3, 3); b = b.crop((0, 0, b.width, round(b.height * .9))); S = 250; glove = fit(op('battle/fx_spring_glove'), w=100)
    for n, (dh, s, v) in enumerate(((0, 1, 1), (.09, .9, .8), (-.03, 1.2, .95), (.42, .8, 1), (.13, 1.1, 1.1)), 1):
        r = hue(b, dh, s, v); L = []
        for k in range(3): L.append(ride(r, S, 150, (46, 100), 46, more=None if not k else (lambda c, k=k: c.alpha_composite(glove.transpose(Image.FLIP_LEFT_RIGHT) if k == 1 else glove, (4 if k == 1 else S - 104, 90)))))
        raw(L, f'mbike{n}', 3)
def frame0(n): j = op(f'raid/walk_{n}'); d = j.width // 4; return trim(j.crop((0, 0, d, j.height)))
def foes():
    N, C, B, P = (frame0(f'zombie_{k}') for k in ('normal', 'cone', 'bucket', 'pole')); S = 250; star = fit(op('battle/emo_dizzy'), w=90); club = fit(cell('play/run_tiles', 4, 3, 2), w=70)
    two = Image.new('RGBA', (N.width + C.width, max(N.height, C.height))); two.alpha_composite(N, (0, two.height - N.height)); two.alpha_composite(C, (round(N.width * .82), two.height - C.height))
    for n, r in enumerate((N, B, C, trim(two), P), 1):
        rh = 150 if n != 4 else 130; up = lambda c: c.alpha_composite(club, (160, 14)); hit = lambda c: c.alpha_composite(club, (178, 90)); diz = lambda c: c.alpha_composite(star, (S // 2 - 45, 4))
        raw([ride(r, S, rh, (46, 100), 46), ride(r, S, rh, (46, 100), 46, more=up), ride(r, S, rh, (46, 100), 46, -10, hit), ride(r, S, rh - 10, (46, 100), 46, 14, diz)], f'mfoe{n}', 4)
def bosses():
    S = 340; star = fit(op('battle/emo_dizzy'), w=130); T = lambda n: trim(op(n)); two = {1: ('zombies/boss_scarecrow_king_a', 'zombies/boss_scarecrow_king_b'), 2: ('zombies/boss_batking', 'zombies/boss_batking_b'), 3: ('zombies/boss_sand_pharaoh_a', 'zombies/boss_sand_pharaoh_b'), 4: ('play/snow_boss', 'play/snow_boss'), 5: ('zombies/boss_mech', 'zombies/boss_mech_b')}
    for n, (a, b) in two.items():
        a, b = T(a), T(b); ty = (84, 130); raw([ride(a, S, 240, ty, 56), ride(b, S, 250, ty, 56), ride(hue(b, .12, 1.1, .72), S, 250, ty, 56), ride(a, S, 230, ty, 56, 12, lambda c: c.alpha_composite(star, (S // 2 - 65, 4)))], f'mboss{n}', 4)
def kart(i, rider, S=250, rh=130, h=(0, 1, 1), rot=0, fire=False, lift=0):
    k = cell('play/tank_me', i, 4, 1); k = hue(k.crop((0, round(k.height * .17), k.width, k.height)), *h).resize((214, 124), LAN); c = Image.new('RGBA', (S, S)); put(c, fit(rider, h=rh, w=150), S / 2, S - 82 - lift); put(c, k, S / 2, S - 6 - lift)
    if fire: f = fit(op('battle/fx_fire'), w=44).rotate(180); put(c, f, 88, S - 1); put(c, f, 162, S - 1)
    return c.transform(c.size, Image.AFFINE, (1, rot, -rot * S * .6, rot * .22, 1, -rot * .22 * S / 2), Image.BICUBIC) if rot else c
def cars():
    b = cell('play/bomb_hero', 6, 3, 3); b = b.crop((0, 0, b.width, round(b.height * .72)))
    for n, (i, h) in enumerate(((1, (0, 1, 1)), (2, (0, 1, 1)), (3, (0, 1, 1)), (0, (.35, 1, 1)), (1, (.06, 1, 1.05))), 1): r = hue(b, h[0]); raw([kart(i, r, h=h, lift=28), kart(i, r, h=h, rot=.2, lift=28), kart(i, r, h=h, rot=-.2, lift=28), kart(i, r, h=h, fire=True, lift=28)], f'rcar{n}', 4)
    P = lambda n: trim(op(f'plants/{n}')); riders = [cell('play/road_hero', 4, 6, 1), cell('play/box_hero', 2, 3, 2), P('nut'), cell('play/snow_b', 0, 4, 2), P('mint') if os.path.exists(f'{SP}/plants/mint.webp') else P('pea'), P('star'), P('ice_pea'), cell('play/pac_hero', 0, 3, 1)]
    raw([kart(k % 4, r, rh=112, h=(.11 * k, .9, 1)) for k, r in enumerate(riders)], 'race_foe', 4)
    Z = lambda n: trim(op(f'zombies/boss_{n}')); raw([kart(k % 4, r, rh=150, h=(.17 * k, 1.1, .85)) for k, r in enumerate((Z('giant'), Z('pillow'), Z('tv'), Z('nightcap'), Z('king')))], 'race_king', 5)
def items():
    d = lambda n: trim(op(n)); flat = lambda j, w, h: j.resize((w, h), LAN); S = 160
    ramp = Image.new('RGBA', (S, S)); cr = flat(cell('play/run_tiles', 3, 3, 2), 150, 62); ramp.alpha_composite(cr, (5, 95))
    pud = flat(d('battle/cskin_water_boom'), 154, 60); sand = Image.new('RGBA', (154, 60)); ImageDraw.Draw(sand).ellipse((0, 4, 153, 58), fill=(196, 150, 84, 255), outline=(150, 104, 50, 255), width=4); ice = flat(d('battle/fx_ice_patch'), 154, 66); boost = flat(d('icons/skill_rocket').rotate(45, expand=True), 100, 110)
    L = [cell('play/run_tiles', 4, 3, 2), cell('play/run_tiles', 3, 3, 2), cell('play/gold_item', 4, 4, 2), d('battle/fx_boulder'), cell('play/run_tiles', 1, 3, 2), d('battle/ui_heart'), d('battle/cskin_water_shot'), d('battle/fx_mf_gear'), d('icons/ui_coin_game'), cell('play/mush_item', 3, 4, 1), trim(ramp), pud, sand, ice, boost]
    strip(L, S, 5, 'track_item')
    strip([d('battle/cskin_water_shot'), d('battle/fx_banana'), d('battle/fx_hero_bubble'), d('battle/fx_frost'), d('battle/fx_spring_glove'), d('icons/ui_say')], 130, 6, 'moto_weapon', foot=False)
def scenery():
    D = lambda n: trim(op(f'adventure/deco/deco_{n}')); G = lambda n: trim(op(f'raid/sn_{n}')); B = lambda n: trim(op(f'base/{n}')); sc = trim(op('expedition/scarecrow')) if os.path.exists(f'{SP}/expedition/scarecrow.webp') else B('b_mailbox')
    sets = {1: [D('tree'), D('bush'), sc, B('b_tower'), D('flower'), B('b_fence'), D('rock'), B('ui_flag')], 2: [hue(D('tree'), -.04, .9, 1.05), D('rock'), D('duck'), B('b_dock'), D('lilypad'), B('b_balloon'), B('ui_flag'), D('bush')], 3: [hue(D('deadtree'), 0, .8, 1.2), hue(D('rock'), -.06, 1.6, 1.05), D('tomb'), hue(D('bush'), -.12, .8, 1), D('volcano'), hue(D('flower'), -.05), hue(D('rock'), -.05, 1.3, .9), B('ui_flag')], 4: [G('pine'), G('rock'), G('lantern'), G('cabin'), G('dead'), G('bench'), G('ice'), G('board')], 5: [D('lantern'), D('tomb'), D('deadtree'), B('b_house'), D('bush'), B('b_shop'), D('star'), B('ui_flag')]}
    for n, l in sets.items(): strip(l, 220, 4, f'track_side{n}')
    m = op('play/mush_bg').convert('RGB'); r = op('play/run_bg').convert('RGB'); T = lambda j, k, add=(0, 0, 0): Image.fromarray(np.clip(np.asarray(j).astype(float) * np.array(k) + np.array(add), 0, 255).astype('uint8'))
    day = {1: r, 2: hue(m, -.02, .9, 1.02).convert('RGB'), 3: T(r, (.55, .55, .5), (112, 92, 52)), 4: T(hue(m, .1, .35, 1.1).convert('RGB'), (.95, 1.0, 1.06), (14, 16, 20)), 5: T(hue(m, .32, .6, .8).convert('RGB'), (.95, .7, .9))}
    for n, j in day.items(): save(j, f'track_far{n}', 80); save(T(hue(j, 0, .9, 1).convert('RGB'), (.26, .33, .55), (2, 6, 24)), f'track_far{n}n', 80)
T3 = lambda j, k, add=(0, 0, 0): Image.fromarray(np.clip(np.asarray(j.convert('RGB')).astype(float) * np.array(k) + np.array(add), 0, 255).astype('uint8'))
tint = lambda j, k, add=(0, 0, 0): (lambda o: (o.putalpha(j.getchannel('A')), o)[1])(T3(j, k, add).convert('RGBA'))
def hill():
    car = Image.open(f'{R}/public/_mock/小游戏第二辑/img/truck.webp').convert('RGBA') if os.path.exists(f'{R}/public/_mock/小游戏第二辑/img/truck.webp') else cell('play/road_car', 0, 3, 2); wh = f'{R}/public/_mock/小游戏第二辑/img/wheel.webp'
    raw([(lambda c: (put(c, fit(j, w=312), 160, 236), c)[1])(Image.new('RGBA', (320, 240))) for j in (car, hue(car, .12), hue(car, .33), hue(car, .55), hue(car, .75, .7))], 'hill_car', 5); save(Image.open(wh).convert('RGBA') if os.path.exists(wh) else fit(op('battle/fx_boulder'), w=160), 'hill_wheel')
    d = lambda n: trim(op(n)); mask = lambda j: j
    strip([cell('play/mush_item', 0, 4, 1), cell('play/mush_tile', 7, 4, 2), d('battle/fx_boulder'), d('zombies/boss_snail'), tint(d('battle/fx_boulder'), (.5, .5, .5), (130, 138, 150)), d('battle/fx_boulder').transpose(Image.FLIP_LEFT_RIGHT), d('zombies/mon_meteor_a'), d('battle/fx_mf_gear'), d('icons/ui_coin_game'), cell('play/mush_item', 3, 4, 1)], 240, 5, 'hill_item')
    g = cell('play/mush_tile', 1, 4, 2); w, h = g.size; g = g.crop((round(w * .2), round(h * .5), round(w * .8), round(h * .9))).resize((128, 96), LAN).convert('RGB'); F = Image.Transpose; z = Image.new('RGB', (256, 192)); [z.paste(v, p) for v, p in ((g, (0, 0)), (g.transpose(F.FLIP_LEFT_RIGHT), (128, 0)), (g.transpose(F.FLIP_TOP_BOTTOM), (0, 96)), (g.transpose(F.ROTATE_180), (128, 96)))]
    for n, (k, a) in enumerate((((1, 1, 1), (0, 0, 0)), ((.9, .9, .7), (70, 50, 20)), ((.5, .6, .8), (70, 86, 110)), ((.7, .72, .62), (0, 6, 0)), ((.5, .55, .7), (30, 30, 44))), 1): save(T3(z, k, a), f'hill_soil{n}')
    t = cell('play/run_tiles', 0, 3, 2); w, h = t.size; t = t.crop((round(w * .16), 0, round(w * .84), round(h * .5))).resize((512, 90), LAN); wood = cell('play/mush_tile', 2, 4, 2).resize((128, 90), LAN); pl = Image.new('RGBA', (512, 90)); [pl.paste(wood, (i * 128, 0)) for i in range(4)]
    grey = lambda k, a: tint(hue(t, 0, .12, 1.05), k, a); rows = [t, grey((.9, .75, .45), (40, 34, 10)), grey((.7, .74, .8), (80, 84, 92)), hue(t, .04, 1, .78), grey((.55, .56, .66), (34, 34, 48)), grey((1, .72, .3), (10, 6, 0)), grey((.55, .8, .95), (60, 80, 90)), pl]; raw(rows, 'hill_turf', 1)
    m = op('play/mush_bg').convert('RGB'); r = op('play/run_bg').convert('RGB'); save(m, 'hill_far1', 80); save(T3(r, (.55, .55, .5), (112, 92, 52)), 'hill_far2', 80); save(T3(hue(m, .1, .35, 1.1), (.95, 1, 1.06), (14, 16, 20)), 'hill_far3', 80); save(T3(hue(m, .04, 1.1, .78), (.8, .95, .8)), 'hill_far4', 80); save(T3(hue(m, .3, .35, .7), (.42, .42, .62), (4, 4, 26)), 'hill_far5', 80)
def duo():
    S = 200; L = Image.Transpose.FLIP_LEFT_RIGHT
    for n, src in (('duo_fire', 'plants/fire_pea'), ('duo_ice', 'plants/ice_pea')):  # 站、跑1、跑2、跳、推、高兴
        j = fit(trim(op(src).transpose(L)), h=176); w, h = j.size; cs = []
        for rot, sx, sy, up in ((0, 1, 1, 0), (-8, 1.04, .97, 0), (6, .97, 1.03, 8), (-12, .94, 1.06, 6), (-16, 1, 1, 0), (0, 1.06, .95, 14)):
            k = j.resize((round(w * sx), round(h * sy)), LAN).rotate(rot, Image.BICUBIC, expand=True); k = trim(k); c = Image.new('RGBA', (S, S)); put(c, k, S / 2, S - 6 - up); cs.append(c)
        raw(cs, n, 6)
    b = cell('play/box_tile', 1, 3, 2); w, h = b.size; b = b.crop((round(w * .05), round(h * .05), round(w * .95), round(h * .93))).resize((144, 128), LAN)
    for i, (k, a) in enumerate((((1.02, .84, .62), (14, 6, 0)), ((.78, .9, 1.02), (0, 6, 14)), ((.8, 1, .72), (6, 12, 0)), ((.86, .98, 1.1), (20, 26, 34))), 1):
        t = T3(b, k, a); save(t, f'duo_wall{i}'); save(T3(t.resize((288, 256), LAN), (.36, .36, .4), (12, 12, 20)), f'duo_back{i}')
    wt = op('play/water').convert('RGB'); g = np.asarray(wt.convert('L')).astype(float) / 255
    def liq(lo, hi): return Image.fromarray(np.clip(np.array(lo) + (np.array(hi) - np.array(lo)) * ((g[..., None] - .45) / .45).clip(0, 1), 0, 255).astype('uint8'))
    o = Image.new('RGB', (384, 128)); o.paste(liq((226, 66, 12), (255, 214, 64)), (0, 0)); o.paste(wt, (128, 0)); o.paste(liq((58, 132, 20), (178, 236, 70)), (256, 0)); save(o, 'duo_liq')
    door = op('play/tower_door') if os.path.exists(f'{R}/public/sprites/play/tower_door.webp') else cell('play/run_tiles', 5, 3, 2); D = 160
    def c_(j, h=None, w=None, foot=D): c = Image.new('RGBA', (D, D)); put(c, fit(j, w=w, h=h) if w or h else j, D / 2, foot); return c
    plate = cell('play/run_tiles', 1, 3, 2); red = lambda j: tint(hue(j, 0, .1), (1.3, .5, .4)); blu = lambda j: tint(hue(j, 0, .1), (.55, .85, 1.5))
    lev = trim(op('icons/ui_flag_check')) if os.path.exists(f'{R}/public/sprites/icons/ui_flag_check.webp') else cell('play/mush_tile', 7, 4, 2); cage = cell('play/run_tiles', 5, 3, 2); cw, ch = cage.size; bars = cage.crop((round(cw * .1), round(ch * .26), round(cw * .9), round(ch * .96)))
    crate = cell('play/run_tiles', 3, 3, 2); burn = c_(crate, h=120); fl = fit(cell('play/bomb_item', 1, 4, 1), h=104); burn.alpha_composite(fl, (28, 0)); burn.alpha_composite(fit(fl, h=70), (86, 40))
    cs = [c_(red(door), h=154), c_(blu(door), h=154), c_(hue(plate, .02, 1.4, 1.25), w=140), c_(hue(plate, .02, 1.4, .8).resize((140, 26), LAN)), c_(lev, h=140), c_(lev.transpose(L), h=140), c_(crate.resize((156, 156), LAN)), c_(bars.resize((112, 158), LAN)), c_(plate, w=158, foot=70), c_(trim(op('battle/fx_fire_tornado')) if 0 else cell('play/snow_tile', 1, 4, 1), w=150), c_(trim(op('battle/fx_teleport')), h=156), c_(trim(op('battle/fx_ice_block')).resize((150, 156), LAN)), burn, c_(cell('play/pac_item', 3, 4, 1), h=130, foot=146), c_(tint(hue(cell('play/pac_item', 3, 4, 1), 0, .2, 1), (.6, .9, 1.7), (0, 10, 30)), h=130, foot=146)]
    raw(cs, 'duo_item', 5)
def dig():
    S = 180; L = Image.Transpose.FLIP_LEFT_RIGHT
    def six(js, n, H=160):
        cs = []
        for j, rot, sy, up in js: k = fit(j, h=H); k = trim(k.resize((k.width, round(k.height * sy)), LAN).rotate(rot, Image.BICUBIC, expand=True)); c = Image.new('RGBA', (S, S)); put(c, k if k.width <= S else fit(k, w=S), S / 2, S - 4 - up); cs.append(c)
        raw(cs, n, 6)
    b = lambda i: cell('play/box_hero', i, 3, 2)
    six([(b(1), 0, 1, 0), (b(1), -7, 1, 4), (b(1), 7, .97, 0), (b(2), 0, 1, 0), (b(5), 0, 1.04, 0), (b(4), -8, 1, 0)], 'dig_me'); z = trim(op('zombies/mon_mummy_a')).transpose(L); six([(z, 0, 1, 0), (z, -8, 1, 5), (z, 6, .97, 0), (z.transpose(L), 4, 1, 0), (z, -20, 1, 6), (z, 0, .8, 0)], 'dig_foe')
    m = op('zombies/mon_mole_a').transpose(L); raw([(lambda c: (put(c, fit(m, w=176).rotate(r, Image.BICUBIC), S / 2, S - 4), c)[1])(Image.new('RGBA', (S, S))) for r in (0, -5)], 'dig_mole', 2)
    q = lambda j, w=132, h=132: j.resize((w, h), LAN); T = lambda j: (lambda c: (c.alpha_composite(j, ((132 - j.width) // 2, (132 - j.height) // 2)), c)[1])(Image.new('RGBA', (132, 132)))
    dirt = cell('play/mush_tile', 1, 4, 2); w, h = dirt.size; dirt = q(dirt); st = q(cell('play/box_tile', 1, 3, 2)); lad = q(cell('play/tower_ladder', 0, 1, 1)) if os.path.exists(f'{R}/public/sprites/play/tower_ladder.webp') else q(cell('play/run_tiles', 1, 3, 2).rotate(90, expand=True))
    rope = Image.new('RGBA', (132, 132)); rd = ImageDraw.Draw(rope); rd.rectangle((0, 8, 132, 30), fill='#4a2a10'); [rd.polygon([(x, 27), (x + 10, 27), (x + 22, 11), (x + 12, 11)], fill='#e0a552') for x in range(-22, 132, 22)]; cage = q(cell('play/run_tiles', 5, 3, 2).crop((10, 60, 180, 190)), 118, 132); crack = Image.new('RGBA', (132, 132)); ck = tint(dirt, (.62, .55, .5)); crack.alpha_composite(ck)
    raw([dirt, st, lad, rope, T(cage), crack, dirt, st], 'dig_tile', 4)
    dr = op('play/tower_door') if os.path.exists(f'{R}/public/sprites/play/tower_door.webp') else cage; D = 160; cc = lambda j, h: (lambda c: (put(c, fit(j, h=h), D / 2, D - 2), c)[1])(Image.new('RGBA', (D, D))); op_ = Image.new('RGBA', (D, D)); put(op_, tint(fit(dr, h=154), (.18, .16, .14)), D / 2, D - 2); gl = fit(op('battle/fx_star_hit'), h=110); op_.alpha_composite(gl, ((D - gl.width) // 2, 30))
    raw([cc(dr, 154), op_, cc(op('icons/ui_dungeon_key'), 130), cc(cell('play/gold_item', 0, 4, 2), 120), cc(cell('play/gold_item', 3, 4, 2), 110), cc(cell('play/gold_item', 6, 4, 2), 130)], 'dig_item', 3)
    bg = op('play/gold_bg').convert('RGB')
    for i, (k, a) in enumerate((((.52, .46, .46), (6, 4, 6)), ((.42, .46, .56), (10, 14, 24)), ((.5, .5, .36), (8, 12, 2)), ((.46, .36, .54), (12, 4, 22)), ((.36, .48, .48), (2, 14, 18))), 1): save(T3(bg, k, a), f'dig_bg{i}', 78)
def pipe():
    # 顶着用的水管：离管子中线多远算颜色深浅
    S = 300; yy, xx = np.mgrid[0:S, 0:S].astype(float) / S; c = .5
    def dist(m):
        d = np.full((S, S), 9.)
        if m == 3: r = np.hypot(xx - 1, yy - 1); return np.abs(r - .5), r - .5
        for b, (ax, ay) in ((1, (1, 0)), (2, (0, 1)), (4, (-1, 0)), (8, (0, -1))):
            if m & b: u = (xx - c) * ax + (yy - c) * ay; v = np.abs((xx - c) * ay - (yy - c) * ax); d = np.minimum(d, np.where(u >= 0, v, np.hypot(xx - c, yy - c)))
        return d, None
    def draw(m, col, R=.17):
        d, sgn = dist(m); k = np.clip(d / R, 0, 1); a = np.clip((R + .035 - d) * S / 2 + .5, 0, 1); inn = np.clip((R - d) * S / 2 + .5, 0, 1); base = np.array(col, float); side = np.zeros((S, S)); side = (sgn / R if sgn is not None else np.where(k > .02, np.clip((yy - c) / R if m in (5,) else ((yy - c) + (xx - c)) / (R * 1.6), -1, 1), 0)); lit = np.sqrt(np.clip(1 - k ** 2, 0, 1)); sh = .62 + .42 * lit - .1 * np.clip(side, -1, 1)
        rgb = base[None, None] * sh[..., None]; hl = np.clip(1 - np.abs(d - R * .42) / (R * .13), 0, 1) * (side < 0) * .75; rgb = rgb + (255 - rgb) * hl[..., None]; rgb = np.array([74, 44, 20])[None, None] * (1 - inn[..., None]) + rgb * inn[..., None]; o = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8), 'RGBA')
        dr = ImageDraw.Draw(o); q = R + .055; e = .085
        for b, box in ((1, (1 - e, c - q, 1, c + q)), (4, (0, c - q, e, c + q)), (2, (c - q, 1 - e, c + q, 1)), (8, (c - q, 0, c + q, e))):
            if m & b: bx = [v * S for v in box]; dr.rounded_rectangle(bx, 9, fill=tuple(int(v * .86) for v in col) + (255,), outline=(74, 44, 20, 255), width=6)
        return o.resize((150, 150), LAN)
    cols = [(186, 194, 200), (62, 160, 246), (250, 146, 46)]; rock = Image.new('RGBA', (150, 150)); put(rock, fit(op('battle/fx_boulder'), w=132), 75, 142); e_ = Image.new('RGBA', (150, 150)); raw([draw(m, k) for k in cols for m in (5, 3, 7, 15)] + [e_, e_, e_, rock], 'pipe_tile', 4)
    def tap(col):
        o = Image.new('RGBA', (360, 360)); d = ImageDraw.Draw(o); L = (74, 44, 20, 255); f = tuple(col) + (255,); g = (196, 204, 210, 255); d.rounded_rectangle((60, 120, 250, 200), 26, fill=g, outline=L, width=9); d.rounded_rectangle((196, 128, 290, 340), 24, fill=g, outline=L, width=9); d.rectangle((205, 137, 246, 192), fill=g); d.rounded_rectangle((180, 316, 306, 354), 14, fill=f, outline=L, width=9); d.rounded_rectangle((126, 74, 168, 130), 8, fill=g, outline=L, width=8); d.rounded_rectangle((66, 34, 228, 82), 22, fill=f, outline=L, width=9); d.ellipse((84, 42, 150, 56), fill=(255, 255, 255, 150)); d.rounded_rectangle((36, 100, 78, 220), 14, fill=f, outline=L, width=9); p = Image.new('RGBA', (360, 360)); p.alpha_composite(o.crop((36, 0, 360, 360)), (0, 0)); q = Image.new('RGBA', (440, 360)); q.alpha_composite(o, (220 - 243, 0)) if False else q.paste(o, (-23, 0), o); return q.resize((220, 180), LAN)
    raw([tap(cols[1]), tap(cols[2])], 'pipe_tap', 2)
    from PIL import ImageFilter
    for i, (n, k, a) in enumerate((('bank/bg', (.94, .96, .92), (10, 12, 10)), ('bank/bg', (1, .9, .78), (14, 6, 0)), ('bank/bg', (.72, .86, 1), (6, 12, 26))), 1): save(T3(op(n).convert('RGB').filter(ImageFilter.GaussianBlur(5)), k, a), f'pipe_bg{i}', 78)
def jump():
    from PIL import ImageFilter
    c = lambda i: cell('play/road_hero', i, 6, 1); S = 150
    def one(j, h, sy=1, up=0): o = Image.new('RGBA', (S, S)); k = fit(j, h=h); k = k.resize((k.width, round(k.height * sy)), LAN); put(o, k, S / 2, S - 4 - up); return o
    raw([one(c(1), 140), one(c(3), 134), one(c(0), 140, .82), one(c(1), 134)], 'jump_me', 4)
    P = (180, 96)
    def pl(j, w=172): o = Image.new('RGBA', P); k = fit(j, w=w); k = k if k.height <= 92 else fit(j, h=92); put(o, k, 90, 2 + k.height); return o
    gr = cell('play/mush_tile', 0, 4, 2); bd = cell('play/run_tiles', 1, 3, 2); ice = cell('play/snow_tile', 2, 4, 1); lg = cell('play/snow_tile', 0, 4, 1); st = cell('play/snow_tile', 1, 4, 1); crk = tint(cell('play/track_item', 10, 5, 3), (.8, .72, .62)); cl = op('battle/fx_ltn_cloud')
    raw([pl(gr), pl(bd), pl(ice), pl(crk), pl(st), pl(bd), pl(ice), pl(crk), pl(tint(st, (.62, .56, .95), (26, 20, 60))), pl(gr), pl(gr), pl(gr)], 'jump_plat', 4)
    I = 150; it = lambda j, h: (lambda o: (o.alpha_composite(fit(j, h=h) if fit(j, h=h).width <= I else fit(j, w=I - 4), ((I - min(I - 4 if fit(j, h=h).width > I else fit(j, h=h).width, I)) // 2, max(0, I - (fit(j, h=h) if fit(j, h=h).width <= I else fit(j, w=I - 4)).height) // 2)), o)[1])(Image.new('RGBA', (I, I)))
    def foot(j, h, sy=1): o = Image.new('RGBA', (I, I)); k = fit(j, h=h); k = k.resize((k.width, round(k.height * sy)), LAN); put(o, k, I / 2, I - 2); return o
    sp = cell('play/mush_item', 1, 4, 1); raw([foot(sp, 128, .8), foot(sp, 146), it(cell('play/mush_item', 2, 4, 1), 140), it(op('battle/fx_mini_rocket').rotate(90, expand=True), 146), it(trim(op('zombies/mon_beetle_a')), 140), it(cell('play/mush_item', 2, 4, 1), 140)], 'jump_item', 3)
    def sky(top, bot, n, cloud, stars=False):  # 上下接得上：颜色到头再转回来
        w, h = 600, 1100; t_ = np.abs(np.linspace(-1, 1, h))[:, None, None]; a = np.array(top, float) * t_ + np.array(bot, float) * (1 - t_); o = Image.fromarray(np.broadcast_to(a, (h, w, 3)).astype(np.uint8)).convert('RGBA'); rg = np.random.default_rng(n)
        if stars:
            d = ImageDraw.Draw(o)
            for _ in range(130): x, y, r = rg.integers(0, w), rg.integers(0, h), rg.choice([1, 1, 2, 3]); d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 250, 220, int(rg.integers(110, 240))))
        for i in range(7):
            k = Image.new('RGBA', (300, 130)); d = ImageDraw.Draw(k); [d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=cloud + (255,)) for cx, cy, r in ((70, 88, 34), (120, 62, 46), (180, 70, 42), (228, 90, 30), (150, 92, 36))]; k = k.filter(ImageFilter.GaussianBlur(5)); z = rg.uniform(.45, 1.1); k = k.resize((round(300 * z), round(130 * z)), LAN); k.putalpha(k.getchannel('A').point(lambda v: int(v * (.28 if stars else .72)))); o.alpha_composite(k, (int(rg.integers(0, max(1, w - k.width))), int(30 + i * 150)))
        save(o.convert('RGB'), f'jump_bg{n}', 78)
    sky((120, 200, 240), (196, 234, 248), 1, (255, 255, 255)); sky((96, 156, 226), (176, 206, 246), 2, (255, 246, 250)); sky((24, 26, 72), (58, 44, 116), 3, (120, 110, 200), True)
def high():
    h = op('base/b_house'); wood = cell('play/mush_tile', 2, 4, 2)
    def part(box, polys): j = h.crop(box); z = Image.new('L', j.size, 0); d = ImageDraw.Draw(z); [d.ellipse(q, fill=255) if len(q) == 4 else d.polygon([(q[i], q[i + 1]) for i in range(0, len(q), 2)], fill=255) for q in polys]; j.putalpha(ImageChops.multiply(j.getchannel('A'), z)); return trim(j)
    win = part((50, 124, 124, 206), [(11, 2, 66, 60), (13, 28, 64, 28, 64, 56, 72, 58, 68, 80, 8, 74, 2, 48, 13, 44)]); door = part((66, 224, 148, 308), [(3, 3, 80, 90), (3, 44, 80, 44, 80, 84, 3, 84)])
    beam = trim(wood).crop((8, 8, 60, 24)).resize((60, 18), LAN); SW, SH = 280, 142
    def room(col, base=False, ice=False, roof=False):
        o = Image.new('RGBA', (SW, SH)); d = ImageDraw.Draw(o); L_ = (84, 48, 20, 255); d.rounded_rectangle((4, 4, SW - 5, SH - 5), 12, fill=col + (255,), outline=L_, width=5); rg = np.random.default_rng(sum(col))
        for _ in range(16): x, y = rg.integers(18, SW - 40), rg.integers(26, SH - 40); d.rounded_rectangle((x, y, x + int(rg.integers(10, 24)), y + 8), 3, fill=tuple(int(v * .93) for v in col) + (255,))
        for y in (5, SH - 25):
            [o.paste(beam.resize((60, 20)), (x, y)) for x in range(8, SW - 60, 60)]; o.paste(beam.resize((SW - 8 - 248, 20)), (248, y)) if SW - 256 > 0 else None; d.rounded_rectangle((4, y - 1, SW - 5, y + 20), 6, outline=L_, width=4)
        k = fit(win, h=86); [o.alpha_composite(k, (x - k.width // 2, 28)) for x in ((52, SW - 52) if True else ())]
        if base: q = fit(door, h=98); o.alpha_composite(q, (SW // 2 - q.width // 2, SH - 5 - q.height))
        else: d.rounded_rectangle((SW // 2 - 42, 30, SW // 2 + 42, 112), 30, fill=(70, 96, 120, 255), outline=L_, width=6); d.rounded_rectangle((SW // 2 - 48, 106, SW // 2 + 48, 117), 5, fill=(178, 116, 58, 255), outline=L_, width=3)
        if ice: s_ = cell('play/snow_tile', 0, 4, 1); s_ = s_.crop((0, 0, s_.width, int(s_.height * .5))).resize((SW, 40), LAN); o.alpha_composite(s_, (0, 0))
        return o
    c = [(250, 232, 198), (250, 232, 198), (252, 206, 178), (196, 224, 240), (206, 232, 190), (244, 218, 236), (226, 240, 250), (250, 232, 198)]
    raw([room(c[0], True)] + [room(q) for q in c[1:6]] + [room(c[6], ice=True), room(c[7])], 'high_room', 4)
    def far(n, name, crop, k=(1, 1, 1), a=(0, 0, 0)):  # 地面那一段：天空那边渐渐透明，接上面的天
        j = op(name).convert('RGB').crop(crop); j = T3(j.resize((780, round(780 * j.height / j.width)), LAN), k, a).convert('RGBA'); hh = j.height; al = np.clip(np.arange(hh) / (hh * .3), 0, 1) * 255; j.putalpha(Image.fromarray(np.broadcast_to(al[:, None], (hh, 780)).astype(np.uint8))); save(j, f'high_bg{n}', 80)
    far(1, 'play/mush_bg', (300, 0, 900, 500)); far(2, 'play/run_bg', (500, 0, 1100, 500), (.92, 1, 1.05)); far(3, 'play/snow_bg', (60, 120, 800, 760), (1, 1, 1))
def medals():  # 4 枚勋章先用旧牌子的圈 + 小游戏的图拼，正式的画好就换（ship-medal.py）
    M = f'{SP}/medal'
    for key, base, art, c in (('mg_open29', 'mg_open21', op('icons/ui_star_gold'), (70, 120, 190)), ('mg_moto5', 'mg_king', cell('play/mboss1', 0, 4, 1), (120, 160, 70)), ('mg_race5', 'mg_king', cell('play/rcar1', 0, 4, 1), (74, 110, 168)), ('mg_duo10', 'mg_two10', None, (150, 110, 180)), ('mg_brg5', 'mg_open1', cell('play/hill_car', 0, 5, 1), (96, 160, 200)), ('mg_brg20', 'mg_king', cell('play/hill_car', 1, 5, 1), (200, 130, 60)), ('mg_brg3s', 'mg_two10', op('icons/ui_star_gold'), (96, 140, 80))):
        if key in HAVE: continue
        b = op(f'medal/{base}'); w, h = b.size; d = ImageDraw.Draw(b); r = w * .3; cy = h * .5; d.ellipse((w / 2 - r, cy - r, w / 2 + r, cy + r), fill=c + (255,), outline=(255, 226, 140, 255), width=max(3, w // 60))
        if art is None: a = fit(cell('play/duo_fire', 0, 6, 1), h=round(r * 1.25)); e = fit(cell('play/duo_ice', 0, 6, 1), h=round(r * 1.25)); art = Image.new('RGBA', (a.width + e.width, max(a.height, e.height))); art.alpha_composite(a, (0, 0)); art.alpha_composite(e, (a.width, 0))
        a = fit(trim(art), w=round(r * 1.65)); a = a if a.height < r * 1.7 else fit(trim(art), h=round(r * 1.6)); b.alpha_composite(a, (round(w / 2 - a.width / 2), round(cy - a.height / 2))); q = f'{M}/{key}.webp'; b.save(q, quality=88, method=6); os.chmod(q, 0o644); DONE.append(key)
def posters():
    base = lambda bg, x=0: op(bg).convert('RGB').crop((x, 0, x + 600, 500)).resize((640, 533), LAN).convert('RGBA')
    def mk(n, bg, l, x=300):
        c = base(bg, x)
        for j, w, cx, foot in l: put(c, fit(j, w=w), cx, foot)
        save(c.convert('RGB'), n, 84)
    C = lambda n, i, c, r=1: cell(f'play/{n}', i, c, r) if os.path.exists(f'{OUT}/{n}.webp') else None
    mk('moto', 'play/run_bg', [(C('mfoe1', 1, 4), 220, 200, 470), (C('mbike1', 2, 3), 300, 440, 520)]); mk('race', 'play/mush_bg', [(C('race_foe', 0, 4, 2), 200, 210, 440), (C('rcar1', 3, 4), 310, 440, 520)]); mk('hill', 'play/mush_bg', [(C('hill_wheel', 0, 1), 74, 222, 462), (C('hill_wheel', 0, 1), 74, 384, 462), (C('hill_car', 0, 5), 300, 300, 440)], 100); mk('duo', 'dungeon/dg_cellar_arena', [(C('duo_fire', 0, 6), 270, 220, 512), (C('duo_ice', 0, 6), 270, 430, 512)], 90); mk('dig', 'play/gold_bg', [(C('dig_me', 5, 6), 250, 250, 440), (C('dig_item', 3, 3, 2), 170, 430, 440), (C('dig_item', 3, 3, 2), 110, 520, 450)], 60)
    mk('pipe', 'play/mush_bg', [(C('pipe_tap', 0, 2), 230, 200, 330), (C('pipe_tile', 5, 4, 4), 190, 330, 420), (op('bank/pot'), 190, 470, 510), (op('bank/f7_3'), 170, 470, 400)], 60)
    mk('jump', 'play/jump_bg1', [(C('jump_plat', 0, 4, 3), 230, 210, 470), (C('jump_plat', 1, 4, 3), 200, 480, 300), (C('jump_me', 0, 4), 220, 330, 420), (C('jump_item', 2, 3, 2), 100, 520, 200)], 0)
    mk('high', 'play/mush_bg', [(C('high_room', 0, 4, 2), 270, 390, 520), (C('high_room', 3, 4, 2), 230, 400, 388), (C('high_room', 2, 4, 2), 230, 384, 272), (C('high_room', 5, 4, 2), 230, 404, 156)], 60)
JOBS = [moto, foes, bosses, cars, items, scenery, hill, duo, dig, pipe, jump, high, medals, posters]
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    for f in JOBS:
        if not ONLY or f.__name__ in ('posters',) or any(o.startswith(f.__name__) for o in ONLY) or f.__name__ in ('moto', 'foes', 'bosses', 'cars', 'items', 'scenery') and re.match('m|r|t', ONLY[0]): f()
    PRE = r'(mbike\d|mfoe\d|mboss\d|rcar\d|race_\w+|track_\w+|moto\w*|race|hill\w*|duo\w*|dig\w*|pipe\w*|jump\w*|high\w*)\.webp$'; s = open(ART, encoding='utf-8').read(); m = re.search(r'new Set\(\[(.*?)\]\)', s, re.S); L = set(re.findall(r"'([^']+)'", m[1])) | {f[:-5] for f in os.listdir(OUT) if re.match(PRE, f)}; s = s[:m.start()] + 'new Set([' + ', '.join(f"'{g}'" for g in sorted(L)) + '])' + s[m.end():]; open(ART, 'w', encoding='utf-8').write(s)
    print(len(DONE), '张：', ' '.join(f'{n}{os.path.getsize(f"{OUT}/{n}.webp") // 1024}' for n in DONE if os.path.exists(f'{OUT}/{n}.webp')))
