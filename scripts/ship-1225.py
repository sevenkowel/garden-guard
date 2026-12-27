#!/usr/bin/env python3
"""12-25 codex 重画的图（任务单 9～20）接进游戏：python3 scripts/ship-1225.py [名字…]（不写就切全部，约 1 分半）
同名图直接盖掉旧的；art-inbox/2026-12-25-redo2/ 里有的优先用那张（重画的）。
植物、怪物：<名字>.webp 平时（脚底在 85%，和旧图一样站位）、<名字>_b.webp 出招。两张同一个比例，出招那张画布更大：画的时候乘「两张图的宽度比」。
动效四格拆成单张：原来的名字 = 最亮的那一格，<名字>_f0…f3 = 一格一格放（battle.js 的 FXF / fxAt）。
哪些白是画的、哪些是空隙：redo-keep.json。卡框、实验室、装备格子也在这里切。"""
import sys, os, glob, json, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SP = f'{ROOT}/public/sprites'; RE = f'{ROOT}/art-inbox/2026-12-25-redo2'
def load(n):
    sp = importlib.util.spec_from_file_location(n.replace('-', '_'), f'{ROOT}/scripts/{n}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
C = load('compare-redo'); AD, FX, shrink = C.AD, C.FX, C.AD.SP.shrink
# 没通过的：写了名字才切
WAIT = set('fx_aura_try_b fx_aura_try_c'.split())
# 任务单 22 重新设计的六株（redo4）：每株两个方向，用哪个写在这里；想换就改字母再切一遍
R4 = f'{ROOT}/art-inbox/2026-12-25-redo4'
PICK = dict(duo_snow_apple='A', duo_lychee='A', duo_passion='A', duo_haw_stick='A', spore_pea='A', big_sun='A')
SIZE = dict(duo_passion=.84)  # 趴着的、特别宽的：缩小一点，和别人差不多大
SAMPLE = 'zombie_normal zombie_bucket mob_castle_knight mob_mush_snail boss_batking boss_king fx_adv_pea fx_el_fire fx_el_ice'.split()  # 任务单 9 的样稿，也通过了
FACE = {}  # 出招时脚底中心找不准的，写在这里（名字 → 平时、出招的中线，占各自宽度的几成）
def src(k, p):
    if k in PICK: return f'{R4}/{k}_{PICK[k]}.png'
    f = f'{RE}/{k}.png'; return f if os.path.exists(f) else p
def items():
    out = [(n, k, src(k, f'{ROOT}/{p}')) for n, k, p, *_ in C.items() if k not in WAIT or k in sys.argv] + [(9, k, src(k, f'{ROOT}/art-inbox/2026-12-25-redo/{k}.png')) for k in SAMPLE]
    return out + [(20, k, f'{RE}/{k}.png') for k in ('skill_whirl',)]
def save(im, f, q=86): im.save(f'{SP}/{f}.webp', quality=q, method=6); os.chmod(f'{SP}/{f}.webp', 0o644)
def feet(a, fly):  # 站着的看脚中间，飞的看身子重心
    al = a[..., 3] > 60; ys, xs = np.nonzero(al)
    if fly: return xs.mean()
    low = xs[ys > ys.max() - (ys.max() - ys.min()) * .16]; return (np.percentile(low, 3) + np.percentile(low, 97)) / 2
def two(k, f, d, S):
    AD.SRC = os.path.dirname(f); (x, y), msg = AD.two(os.path.basename(f)[:-4], 760); P = [np.asarray(q) for q in (x, y)]; bb = [q.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox() for q in (x, y)]; P = [p[b[1]:b[3], b[0]:b[2]] for p, b in zip(P, bb)]
    h, w = P[0].shape[:2]; s = min(S * .79 / h, S * .92 / w) * SIZE.get(d.split('/')[-1], 1); fly = any(t in k for t in ('bat', '_owl', '_gull', '_crow', '_moth', 'hornet', 'sprite', 'ember', 'jelly', 'balloon', 'gargoyle', 'penguin', 'snowball')); c = [feet(p, fly) for p in P]; off = (c[0] - w / 2) * s
    for p, t, cx in zip(P, 'ab', c):
        ph, pw = p.shape[:2]; im = shrink(Image.fromarray(p), (max(1, round(pw * s)), max(1, round(ph * s)))); N = S
        if t == 'b': N = int(np.ceil(max(S, im.height / .85 + 4, im.height / .97 , 2 * max(cx * s - off, (pw - cx) * s + off) + 6) / 8) * 8)
        X = N / 2 + (off if t == 'b' else 0) - (cx if t == 'b' else pw / 2) * s; q = Image.new('RGBA', (N, N)); q.paste(im, (max(0, min(N - im.width, round(X))), round(N * .85) - im.height)); save(q, d + ('' if t == 'a' else '_b'), 85)
    return msg
# 动效：新名字 → [(游戏里的名字, 用哪几格, 最亮的是第几格, 要不要左右翻)]
SEQ = {'fx_boom': [('fx_explosion', '0123', 1, 0)], 'fx_hit_normal': [('fx_hit', '0123', 1, 0), ('fx_impact', '0123', 1, 0)], 'fx_hit_crit': [('fx_impact_crit', '0123', 1, 0)], 'fx_ko': [('fx_ko', '0123', 1, 0)], 'fx_star': [('fx_star_shot', '01', 0, 0), ('fx_star_hit', '23', 0, 0)],
       'fx_sk_shock': [('fx_shockwave', '0123', 1, 0)], 'fx_sk_petal': [('fx_petal_whirl', '0123', 2, 0)], 'fx_sk_crack': [('fx_earth_crack', '0123', 2, 0)], 'fx_sk_glove': [('fx_spring_glove', '01', 0, 0), ('fx_glove_hit', '23', 0, 0)], 'fx_sk_shield': [('fx_shield_bubble', '01', 0, 0), ('fx_shield_hit', '23', 0, 0)],
       'fx_sk_sound': [('fx_sound_shot', '01', 0, 0), ('fx_sound_hit', '23', 0, 0)], 'fx_sk_bolt': [('fx_sky_bolt', '0123', 1, 0)], 'fx_sk_sweep': [('fx_sk_whirl', '0123', 1, 0)], 'fx_wash': [('fx_wash', '0123', 1, 0)], 'fx_shiny_burst': [('/lab/fx_shiny_burst', '01', 1, 0), ('/lab/fx_shiny_aura', '23', 0, 0)], 'fx_duo_clash': [('/lab/fx_duo_clash', '0123', 0, 0)]}
for e in 'fire ice poison electric earth light'.split(): SEQ[f'fx_el_{e}'] = [(f'fx_el_{e}_shot', '01', 0, 0), (f'fx_el_{e}_hit', '23', 0, 0)]
for e in 'pea nut star quake whirl cross rocket'.split(): SEQ[f'fx_adv_{e}'] = [(f'/adventure/fx_{e}_shot', '01', 0, 0), (f'/adventure/fx_{e}_hit', '23', 0, 0)]
GROUND = ('fx_shockwave', 'fx_earth_crack', 'fx_sky_bolt', 'fx_wash')  # 按整组的外框裁，别的围着正中心裁（转起来、换格时不晃）
def fx(k, f):
    rgb = np.asarray(Image.open(f).convert('RGB')); H, W = rgb.shape[0] // 2, rgb.shape[1] // 2; cells = [C.cut(rgb[j * H:(j + 1) * H, i * W:(i + 1) * W], k.startswith(C.SOFT)) for j in (0, 1) for i in (0, 1)]; out = []
    for name, use, best, flip in SEQ[k]:
        cs = [cells[int(c)] for c in use]; al = np.maximum.reduce([c[..., 3] for c in cs]) > 50; ys, xs = np.nonzero(al); r = max(W / 2 - xs.min(), xs.max() - W / 2) + 4
        x0, x1 = max(0, int(W / 2 - r)), min(W, int(W / 2 + r))
        if name in GROUND or name.endswith('clash'): y0, y1 = max(0, ys.min() - 4), min(H, ys.max() + 5)
        elif name.endswith(('_shot', 'glove')): y0, y1 = max(0, ys.min() - 4), min(H, ys.max() + 5)
        else: r = max(r, H / 2 - ys.min() + 4, ys.max() - H / 2 + 4); x0, x1, y0, y1 = (int(max(0, v)) for v in (W / 2 - r, min(W, W / 2 + r), H / 2 - r, min(H, H / 2 + r)))
        m = 256 if 'shot' in name else 320; s = m / max(x1 - x0, y1 - y0); ims = [shrink(Image.fromarray(c[y0:y1, x0:x1].copy()), (round((x1 - x0) * s), round((y1 - y0) * s))) for c in cs]; p = name[1:] if name[0] == '/' else 'battle/' + name
        save(ims[best], p, 84); [save(im, f'{p}_f{i}', 84) for i, im in enumerate(ims)]; out.append(f'{name} {ims[0].size}')
    return ' '.join(out)
def light(k, f):  # 脚下的光：裁到外框，横着放；宽 = 脚下的圈那么宽
    a = C.cut(np.asarray(Image.open(f).convert('RGB')), True); ys, xs = np.nonzero(a[..., 3] > 26); im = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy()); im = shrink(im, (384, round(im.height * 384 / im.width))); save(im, 'battle/' + k.replace('_try_a', '_sun'), 82); return str(im.size)
def full(k, f):
    d, w, h = {'unit': ('study', 768, 432), 'expe': ('growth', 768, 432), 'bg_d': ('lab', 420, 560), 'bg_e': ('lab', 420, 560), 'bann': ('lab', 760, 0)}[k[:4]]; im = Image.open(f).convert('RGB'); h = h or round(im.height * w / im.width); r = max(w / im.width, h / im.height); im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2; save(im.crop((x, y, x + w, y + h)), f'{d}/{k}', 82); return f'{w}x{h}'
def obj(k, f):
    im = AD.AW.unwhite(np.asarray(Image.open(f).convert('RGB')), solid=k not in C.KEEP); im = im if isinstance(im, Image.Image) else Image.fromarray(np.asarray(im)); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()); return im
def icon(k, f, S=192):
    im = obj(k, f); s = (S - 6) / max(im.size); im = shrink(im, (round(im.width * s), round(im.height * s))); q = Image.new('RGBA', (S, S)); q.paste(im, ((S - im.width) // 2, (S - im.height) // 2)); save(q, f'icons/{k}'); return ''
# 卡片、实验室、装备格子（任务单 13、15）：名字 → (放哪, 宽, 高)。高是 0 就按图的比例；写了高的拉到正好（差不到 3%），窗口、名字牌的位置在 styles.css 里按百分比量过
CARD = {**{f'card_{q}': (f'cards/card_{q}', 420, 560) for q in ('n', 'r', 'sr', 'ssr', 'ur', 'empty')}, 'card_rq_ssr': ('cards/card_rq_ssr', 200, 0), 'aw_badge': ('cards/aw_badge', 320, 0), **{f'lab_card_{q}': (f'lab/lab_card_{q}', 420, 560) for q in 'nrel'}, 'lab_spark': ('lab/lab_spark', 140, 0),
        **{k: (f'lab/{k}', 420, 0) for k in ('card_secret_e', 'card_secret_l', 'card_secret_lock', 'card_duo', 'card_shiny', 'card_shiny_off')}, 'tab_duo': ('lab/lab_tab_duo', 128, 0), 'tab_shiny': ('lab/lab_tab_shiny', 128, 0), 'stage_duo': ('lab/lab_stage_duo', 720, 0), 'stage_shiny': ('lab/lab_stage_shiny', 720, 0),
        'zcard_frame_elite': ('ui/zcard2_elite', 420, 0), 'zcard_frame_boss': ('ui/zcard2_boss', 420, 0), **{f'up_{k}': (f'ui/up_{k}', 400, 0) for k in ('plant', 'power', 'all')}, 'shop_series': ('ui/shop_series', 760, 0),
        **{f'slot_{k}': (f'dungeon/slot_{k}', 200, 200) for k in ('empty', 'r0', 'r1', 'r2', 'r3', 'r4')}, 'gear_card': ('dungeon/gear_card', 420, 0), 'gear_card_l': ('dungeon/gear_card_l', 420, 0)}
# 特制枪、花园里的建筑（任务单 14，art-inbox/2026-12-25-workshop）
CARD.update({**{f'gun_{g}': (f'raid/gun_{g}', 512, 0) for g in ('fire', 'ice', 'bolt')}, 'btn_fountain': ('ui/btn_fountain', 128, 0), 'b_workshop': ('base/b_workshop', 320, 0), 'b_fountain': ('base/b_fountain', 300, 0), 'b_lookout': ('base/b_lookout', 220, 0), 'b_dock': ('base/b_dock', 260, 0)})
GLOW = {**{f'aw_aura_{e}': (f'cards/aw_aura_{e}', 480) for e in ('light', 'thunder', 'poison')}, 'slot_glow': ('dungeon/slot_glow', 256), 'fx_secret_motes': ('lab/fx_secret_motes', 420)}  # 黑底的光
def card(k, f):
    if k in GLOW: d, w = GLOW[k]; im = Image.fromarray(C.cut(np.asarray(Image.open(f).convert('RGB')), k != 'fx_secret_motes')); im = shrink(im, (w, round(im.height * w / im.width))); save(im, d); return f'{d} {im.size}'
    d, w, h = CARD[k]; im = obj(k, f)
    if k == 'card_duo':  # 中间的白窗挖空，底下垫两种元素
        from scipy import ndimage; b = np.asarray(im).copy(); l, _ = ndimage.label((b[..., :3].min(2) > 235) & (b[..., 3] > 200)); b[ndimage.binary_dilation(l == l[b.shape[0] // 2, b.shape[1] // 2], iterations=3), 3] = 0; im = Image.fromarray(b)
    r = im.width / im.height; im = shrink(im, (w, h or round(im.height * w / im.width))); save(im, d); return f'{d} {im.size} 原比例 {r:.3f}'
def job(a):
    n, k, f = a; AD.AW.unwhite = lambda rgb, **o: C.RAW(rgb, C.KEEP.get(k + ('@' + PICK[k] if k in PICK else '@2' if f.startswith(RE) else ''), ()), dig=C.KEEP.get(k + (PICK.get(k, '') + '@dig'), ()), **o)  # 重画的图，要保留的白另记一份；「@dig」是点名要挖的空隙
    try:
        t = 'two' if n == 9 and not k.startswith('fx_') else 'fx' if n == 9 else 'obj' if n == 20 else C.kind(n, k); o = [x for x in C.old(k)]
        if k in CARD or k in GLOW: r = card(k, f)
        elif t == 'two': d = o[0]; r = two(k, f, d, 384 if d.startswith('plants') or k.startswith('boss_') else 320)
        elif t == 'fx': r = fx(k, f)
        elif k.startswith('fx_aura'): r = light(k, f)
        elif t == 'full': r = full(k, f)
        elif t == 'obj' and (n == 17 and not k.startswith('op_') or n == 20): r = icon(k, f)
        else: return None
        return f'{"✗" if r and "没有" in r else "✓"} {k} {r}'
    except Exception as e: return f'✗ {k} {e!r}'
if __name__ == '__main__':
    a = sys.argv[1:]; todo = [i for i in items() if not a or i[1] in a]
    with ProcessPoolExecutor(8) as p:
        rs = [r for r in p.map(job, todo, chunksize=2) if r]
    for r in rs:
        if a or r[0] == '✗' or 'fx_' in r: print(r)
    print('切好', sum(r[0] == '✓' for r in rs), '张；这个脚本不管的：', len(todo) - len(rs))
