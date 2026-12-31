#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""皮肤整批重画（2027-01-01，TAI-94）：art-inbox/2027-01-01-skin/out/ → public/sprites/，全用新名字，旧图不动。

  python3 -W ignore scripts/ship-skin0101.py [大图名…]    不写就切全部（约 1 分钟）；加 看 只出检查图（scripts/mini-test/out/skin/<大图名>.png），不写进游戏

S_ 角色：一张 2 件 × 2 姿势 → skins/re_<装扮>_<身子>_idle.webp、_breath.webp（两张同一个比例，脚底在 85% 高，出手那张画布可以更大，画的时候乘两张图的宽度比，和 ship-1225.py 一样）
F_ 子弹：一张 3 件 × 4 格（离手、飞、炸开、散掉）→ battle/fx_<皮肤>_shot|hit.webp 和 _f0、_f1（和 12-26 在卖的 36 件同一种写法，登记进 FXF 就能用）；旧系列的是 fx_re_<系列>_…
A_ 配件 → skins/re_<名字>.webp；G_ 场景、P_ 海报 → 见 FULL
单张的例外写 art-inbox/2027-01-01-skin/cut.json：{"大图名": {"pick": {"第几件": "old/哪张.png"}}}"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = f'{R}/art-inbox/2027-01-01-skin/'; SP = f'{R}/public/sprites/'; CK = f'{R}/scripts/mini-test/out/skin/'
A = [x for x in sys.argv[1:] if x != '看']; LOOK = '看' in sys.argv
ROWS = json.load(open(D + '行.json')); B2 = {'pea': ('pea', 'nut'), 'flower': ('flower', 'mushroom')}
ROLE = {'S_ninja_x': ['ninja_pea', 'dino_pea'], 'S_bamboo_hat_x': ['bamboo_hat_pea', 'swordsman_pea']}
DL = 'rookie_scholar_pea radio_melody_shroom assault_paint_pea medic_love_flower scout_lantern engineer_trampoline shield_shield smoke_bomb_nut captain_sun_king ace_cherry_pea'.split()
for i in range(5): ROLE[f'S_delta{i}'] = [f'delta_{x}' for x in DL[i * 2:i * 2 + 2]]
OLD = {'F_old0': ['re_ninja', 're_bamboo_hat', 're_dino'], 'F_old1': ['re_delta', 're_quest', 're_basic']}
ACC = {'A_0': 'shades bowtie headphones flower_crown santa pirate', 'A_1': 'mini_crown ninja dino bamboo_hat astronaut cape', 'A_1b': '- ninja - - - -', 'A_2': 'swordsman ice shadow gold rainbow'}
FULL = {'G_mech': [('cards/stage_th2_mech', 820)], 'G_sea': [('cards/stage_th2_sea', 820)], 'G_swat': [('cards/stage_th2_swat', 820)], 'G_wardrobe': [('skins/re_wardrobe_bg', 960)], **{f'P_{t}': [(f'skins/theme2_{t}', 760)] for t in 'dino magic mech sea swat'.split()}}
try: FIX = json.load(open(D + 'cut.json'))
except FileNotFoundError: FIX = {}


def cells(im, c, r, keep=26):
    """一块一块归格：这块的中心在哪格就算哪格的，伸出格子的尖也不会切断"""
    a = np.asarray(im.convert('RGBA')).copy(); a[a[..., 3] < 14] = 0; H, W = a.shape[:2]; m = a[..., 3] > 0; lab, n = nd.label(m, np.ones((3, 3))); ix = np.arange(1, n + 1); size = nd.sum(m, lab, ix); cen = nd.center_of_mass(m, lab, ix); own = np.full(n + 1, -1); out = []
    big = []
    for i in range(n):
        if size[i] >= keep: own[i + 1] = min(r - 1, int(cen[i][0] * r / H)) * c + min(c - 1, int(cen[i][1] * c / W))
    for k in range(c * r):
        q = own[lab] == k; f = a.copy(); f[~q] = 0; ys, xs = np.nonzero(q)
        if not len(ys): out.append(None); continue
        b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); im2 = Image.fromarray(f).crop(b); out.append(im2)
        if b[0] < 3 or b[1] < 3 or b[2] > W - 3 or b[3] > H - 3: big.append(f'第{k + 1}格碰到边')
        if b[2] - b[0] > W / c * 1.12 or b[3] - b[1] > H / r * 1.12: big.append(f'第{k + 1}格太大，可能两格连上了')
    return out, big


def fatten(im, ref):
    """散掉那一格太淡：碎块各自原地放大（描边跟着变粗），到炸开那格面积的 36% 为止，最多 2 倍；离中心远的先摆，互相不盖住"""
    a = np.asarray(im); m = a[..., 3] > 40; area = m.sum(); k = min(2, (.36 * (np.asarray(ref)[..., 3] > 40).sum() / max(1, area)) ** .5)
    if k < 1.08: return im
    lab, n = nd.label(nd.binary_dilation(a[..., 3] > 0, iterations=2)); P = int(max(im.size) * .35); o = Image.new('RGBA', (im.width + 2 * P, im.height + 2 * P))
    for i, sl in enumerate(nd.find_objects(lab)):
        f = a[sl].copy(); f[lab[sl] != i + 1] = 0; g = Image.fromarray(f)
        if (f[..., 3] > 40).sum() < 60: continue
        h, w = f.shape[:2]; g = shrink(g, round(w * k), round(h * k)); q = 1 + (k - 1) * .35; cx, cy = im.width / 2 + (sl[1].start + w / 2 - im.width / 2) * q, im.height / 2 + (sl[0].start + h / 2 - im.height / 2) * q; o.alpha_composite(g, (round(P + cx - g.width / 2), round(P + cy - g.height / 2)))
    return o.crop(o.getbbox())


def shrink(im, w, h):  # 先乘上透明度再缩，边上不会带出白
    a = np.asarray(im).astype(np.float32); a[..., :3] *= a[..., 3:] / 255; q = [Image.fromarray(a[..., i]).resize((max(1, w), max(1, h)), Image.LANCZOS) for i in range(4)]; b = np.stack([np.asarray(x) for x in q], -1); al = np.clip(b[..., 3:], 0, 255); b[..., :3] = np.where(al > 0, b[..., :3] * 255 / np.maximum(al, 1), 0); b[..., 3:] = al; return Image.fromarray(np.clip(b, 0, 255).astype(np.uint8), 'RGBA')


def save(im, n, q=86):
    if not LOOK: im.save(f'{SP}{n}.webp', quality=q, method=4)


def feet(im):  # 脚中间
    al = np.asarray(im)[..., 3] > 60; ys, xs = np.nonzero(al); low = xs[ys > ys.max() - (ys.max() - ys.min()) * .16]; return (np.percentile(low, 3) + np.percentile(low, 97)) / 2


def role(n, im):
    F, note = cells(im, 2, 2); names = ROLE.get(n) or [f'{n[2:].rsplit("_", 1)[0]}_{b}' for b in B2[n.rsplit('_', 1)[1]]]; S = 384; out = []
    for j, name in enumerate(names):
        P = F[j * 2:j * 2 + 2]; X = FIX.get(name, {}); w, h = P[0].size; s = min(S * .79 / h, S * .94 / w) * X.get('k', 1); c = [feet(p) for p in P]; off = (c[0] - w / 2) * s
        for i, (p, cx) in enumerate(zip(P, c)):
            k = s * (X.get('kb', 1) if i else 1); g = shrink(p, round(p.width * k), round(p.height * k)); N = S
            if i: N = int(np.ceil(max(S, g.height / .85 + 4, 2 * max(cx * k - off, (p.width - cx) * k + off) + 6) / 8) * 8)
            x = N / 2 + (off - cx * k if i else -g.width / 2); q = Image.new('RGBA', (N, N)); q.paste(g, (max(0, min(N - g.width, round(x))), round(N * .85) - g.height)); save(q, f'skins/re_{name}_{"breath" if i else "idle"}'); out.append(q)
        if P[1].height > h * 1.35 or P[1].height < h * .62: note.append(f'{name} 两张高矮差太多 {P[1].height / h:.2f}')
    return out, note, 4


def fx(n, im):
    names = OLD.get(n) or ROWS[n]; F, note = cells(im, 4, 3); out = []
    for j, name in enumerate(names):
        c = F[j * 4:j * 4 + 4]
        if None in c: note.append(f'{name} 少了一格'); out += [Image.new('RGBA', (8, 8))] * 4; continue
        c[3] = fatten(c[3], c[2])
        for kind, two, m in (('shot', c[:2], 256), ('hit', c[2:], 320)):
            w, h = max(x.width for x in two) + 4, max(x.height for x in two) + 4
            if kind == 'hit': w = h = max(w, h)
            s = m / max(w, h); W, H = round(w * s), round(h * s); fr = []
            for x in two:
                g = shrink(x, round(x.width * s), round(x.height * s)); q = Image.new('RGBA', (W, H)); q.paste(g, ((W - g.width) // 2, (H - g.height) // 2)); fr.append(q)
            save(fr[1 if kind == 'shot' else 0], f'battle/fx_{name}_{kind}', 84); [save(q, f'battle/fx_{name}_{kind}_f{i}', 84) for i, q in enumerate(fr)]; out += fr
    return out, note, 4


def old2(n, im):  # 上半：贴地的剑气四格（2×2）；下半：空投四格（一排）
    w, h = im.size; a, x = cells(im.crop((0, 0, w, h // 2)), 2, 2); b, y = cells(im.crop((0, h // 2, w, h)), 4, 1); out = []
    for name, F, m, low in (('fx_re_quest_wave', a, 800, 1), ('fx_re_delta_drop', b, 256, 0)):
        W, H = max(p.width for p in F) + 4, max(p.height for p in F) + 4; s = m / max(W, H); W, H = round(W * s), round(H * s)
        for i, p in enumerate(F):
            g = shrink(p, round(p.width * s), round(p.height * s)); q = Image.new('RGBA', (W, H)); q.paste(g, ((W - g.width) // 2, H - g.height - 1 if low else (H - g.height) // 2)); save(q, f'skins/{name}_f{i}', 84); out.append(q)
            if name == 'fx_re_delta_drop' and i == 3: save(g.crop(g.getbbox()), 'skins/re_drop_bag', 84)  # 花园行动里地上的战利品袋：落地那格裁紧
    return out, x + y, 4


def acc(n, im):
    F, note = cells(im, 3, 2); out = []
    for name, p in zip(ACC[n].split(), F):
        if name == '-' or (name == 'ninja' and n == 'A_1'): continue  # 忍者头带用补画的 A_1b
        s = 360 / max(p.size); g = shrink(p, round(p.width * s), round(p.height * s)); save(g, f'skins/re_{name}'); out.append(g)
    return out, note, 3


def full(n, im):
    out = []
    for name, w in FULL[n]: g = im.convert('RGB'); g = g.resize((w, round(g.height * w / g.width)), Image.LANCZOS); save(g, name, 84); out.append(g.convert('RGBA'))
    return out, [], 1


def one(n):
    im = Image.open(f'{D}out/{n}.png'); a = np.asarray(im.convert('RGBA'))[..., 3]
    if n in FULL: out, note, c = full(n, im)
    else:
        if min(a[0, 0], a[0, -1], a[-1, 0], a[-1, -1]) > 13: return f'✗ {n} 背景不是透明的'
        out, note, c = (role if n[0] == 'S' else old2 if n == 'F_old2' else fx if n[0] == 'F' else acc)(n, im)
    os.makedirs(CK, exist_ok=True); S = 300 if n[0] == 'S' else 210; m = 64; r = -(-len(out) // c); W = Image.new('RGB', (c * (S + m), r * S), (104, 158, 92))
    if n in FULL: out[0].convert('RGB').save(f'{CK}{n}.png')
    else:
        for i, q in enumerate(out):
            z = 60 if n[0] == 'S' else 44; x, y = i % c * (S + m), i // c * S; k = S / max(q.size); g = q.resize((max(1, round(q.width * k)), max(1, round(q.height * k))), Image.LANCZOS); W.paste(g, (x + (S - g.width) // 2, y + (S - g.height) // 2), g)
            k = z / max(q.size); g = q.resize((max(1, round(q.width * k)), max(1, round(q.height * k))), Image.LANCZOS); W.paste(g, (x + S, y + S // 2 - g.height // 2), g)
        W.save(f'{CK}{n}.png')
    return f'{"⚠" if note else "✓"} {n} ' + '；'.join(note)


def frames():
    """三个主题的卡框：新场景图套进原来的卡框（借 skin-frames.py 的 window / scene）→ cards/th2_<主题>_<品质>[_s].webp"""
    g = {'__file__': f'{R}/scripts/skin-frames.py'}; exec(open(g['__file__']).read().split('\nfor t, b in SCENE')[0], g); done = []
    for t, ks in (('mech', ('r', 'sr')), ('sea', ('sr', 'ssr')), ('swat', ('r', 'sr', 'ssr'))):
        if not os.path.exists(f'{D}out/G_{t}.png'): continue
        src = Image.open(f'{D}out/G_{t}.png').convert('RGB'); g['Image'] = type('I', (), {'open': staticmethod(lambda *_a, _s=src: _s), 'new': Image.new, 'composite': Image.composite, 'LANCZOS': Image.LANCZOS}); g['SCENE'][t] = (0, 0, *src.size)
        for k in ks:
            for sf in ('', '_s'):
                im = Image.open(f'{SP}cards/{"cq_" + k}{sf}.webp').convert('RGBA'); m = g['window'](im, 78, .94 if k == 'ssr' else .82); box = m.getbbox(); o = Image.new('RGBA', im.size); o.paste(g['scene'](t, box), box[:2]); o.putalpha(255); out = Image.composite(o, im, m); out.putalpha(im.getchannel('A')); save(out, f'cards/th2_{t}_{k}{sf}'); done.append(f'{t}_{k}{sf}')
    return done


if __name__ == '__main__':
    from multiprocessing import Pool
    todo = A or [f[:-4] for f in sorted(os.listdir(D + 'out')) if f.endswith('.png')]
    with Pool(4) as p:
        for m in p.imap(one, todo): print(m, flush=True)
    if not LOOK and any(n.startswith('G_') for n in todo): print('卡框', frames())
