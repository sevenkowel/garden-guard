#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""皮肤整批重画的新旧对比（先跑 ship-skin0101.py）：python3 scripts/compare-skin0101.py [图.png 大图名…]
不写参数：出整页 public/_mock/皮肤重画/index.html（双击就能看，左旧右新，右边一小排是手机上的真实大小）
写了图名：把这几张大图里的东西拼成一张 PNG，存到 public/_mock/皮肤重画/"""
import html, importlib.util, json, os, sys
from PIL import Image, ImageDraw, ImageFont
sp = importlib.util.spec_from_file_location('s', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ship-skin0101.py')); S = importlib.util.module_from_spec(sp); sys_argv, sys.argv = sys.argv, ['x']; sp.loader.exec_module(S); sys.argv = sys_argv
R, SP, O = S.R, S.SP, f'{S.R}/public/_mock/皮肤重画/'; W = {x['k']: x['n'] for x in json.load(open(S.D + '衣橱.json'))}
PL = {'pea': '豌豆', 'nut': '坚果', 'flower': '向日葵', 'mushroom': '蘑菇'}; SN = dict(astronaut='宇航员', pirate='海盗', rainbow='彩虹', shades='墨镜', bowtie='礼帽领结', headphones='耳机', flower_crown='花环', santa='圣诞', mini_crown='小皇冠', cape='披风', ice='冰晶', shadow='暗影', gold='黄金', ninja='忍者', dino='恐龙', bamboo_hat='斗笠', swordsman='剑客')
OLDFX = {'re_ninja': '忍者', 're_bamboo_hat': '斗笠', 're_dino': '恐龙', 're_delta': '特战', 're_quest': '勇者', 're_basic': '日常'}


def rows(n):  # → (名字, [旧图], [新图], 小图多大)
    if n[0] == 'S':
        for x in S.ROLE.get(n) or [f'{n[2:].rsplit("_", 1)[0]}_{b}' for b in S.B2[n.rsplit('_', 1)[1]]]:
            if x.startswith('delta_'): yield x, [f'skins/{"_".join(x.split("_")[:2])}'], [f'skins/re_{x}_{p}' for p in ('idle', 'breath')], 62
            else: a, b = x.rsplit('_', 1); yield f'{SN[a]} {PL[b]}', [f'skins/skin_{x}'], [f'skins/re_{x}_{p}' for p in ('idle', 'breath')], 62
    elif n == 'F_old2':
        for x in ('quest_wave', 'delta_drop'): yield x, [f'skins/fx_{x}'], [f'skins/fx_re_{x}_f{i}' for i in range(4)], 60
    elif n[0] == 'F':
        for x in S.OLD.get(n) or S.ROWS[n]: yield OLDFX.get(x) or W.get(x, x), [f'skins/fx_{x[3:]}_{k}' for k in ('shot', 'hit')] if x in OLDFX else [f'battle/fx_sample_{x}'], [f'battle/fx_{x}_{k}_f{i}' for k in ('shot', 'hit') for i in (0, 1)], 34
    elif n[0] == 'A':
        for x in S.ACC[n].split():
            if x != '-' and (x != 'ninja' or n == 'A_1b'): yield SN.get(x, x) + '（配件）', [f'skins/{x}'], [f'skins/re_{x}'], 40
    else:
        for x, _ in S.FULL[n]: yield x, [x.replace('th2_', 'th_').replace('theme2_', 'theme_').replace('re_wardrobe', 'wardrobe')], [x], 0
        t = n[2:]; q = {'mech': ('r', 'sr'), 'sea': ('sr', 'ssr'), 'swat': ('r', 'sr', 'ssr')}.get(t, ()) if n[0] == 'G' else ()
        for k in q: yield f'卡框 {t} {k}', [f'cards/th_{t}_{k}', f'cards/th_{t}_{k}_s'], [f'cards/th2_{t}_{k}', f'cards/th2_{t}_{k}_s'], 0


ok = lambda f: os.path.exists(f'{SP}{f}.webp')
if len(sys.argv) > 2:
    F = ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc', 20); L = [r for n in sys.argv[2:] for r in rows(n) if ok(r[2][0])]; C = 190; mx = max(len(r[2]) for r in L); mo = max(len(r[1]) for r in L); w = 150 + (mo + mx) * C + 40 + mx * 66 * 3; im = Image.new('RGB', (w, len(L) * C + 34), (104, 158, 92)); d = ImageDraw.Draw(im); X0 = 150 + (mo + mx) * C + 40; [d.rectangle((X0 + g * mx * 66 - 6, 34, X0 + (g + 1) * mx * 66 - 7, im.height), fill=c) for g, c in ((1, (38, 44, 66)), (2, (238, 220, 176)))]; d.text((150, 6), '旧', 'white', F); d.text((150 + mo * C + 30, 6), '新', 'white', F); d.text((150 + (mo + mx) * C + 40, 6), '手机上的大小', 'white', F)
    def put(f, x, y, z):
        q = Image.open(f'{SP}{f}.webp').convert('RGBA'); k = z / max(q.size)
        if '/re_' in f and f.endswith(('_idle', '_breath')): k = z / 1.28 / 384; q = q.resize((round(q.width * k), round(q.height * k)), Image.LANCZOS); im.paste(q, (x + (z - q.width) // 2, y + round(z * .9 - q.height * .85)), q); return
        q = q.resize((max(1, round(q.width * k)), max(1, round(q.height * k))), Image.LANCZOS); im.paste(q, (x + (z - q.width) // 2, y + (z - q.height) // 2), q)
    for j, (nm, a, b, z) in enumerate(L):
        y = 34 + j * C; d.text((8, y + 80), nm[:7], 'white', F)
        for i, f in enumerate(a): ok(f) and put(f, 150 + i * C, y + 4, C - 8)
        for i, f in enumerate(b): ok(f) and put(f, 150 + mo * C + 30 + i * C, y + 4, C - 8); z and [put(f, 150 + (mo + mx) * C + 40 + i * 66 + g * mx * 66, y + C // 2 - z // 2, z) for g in range(3) if ok(f)]
    im.save(O + sys.argv[1]); print(O + sys.argv[1], im.size); sys.exit()
G = lambda f, c='': f'<img loading=lazy {c} src="../../sprites/{f}.webp">' if ok(f) else ''
T = [('旧日常装扮', 'S_'), ('子弹和打中', 'F_'), ('配件', 'A_'), ('舞台、卡框、衣橱底图', 'G_'), ('主题海报', 'P_')]; H = []
for t, p in T:
    q = [r for n in sorted(json.load(open(S.D + '提示词.json'))) if n.startswith(p) for r in rows(n) if ok(r[2][0])]; H.append(f'<h2>{t}（{len(q)}）</h2><div class="g {p[0]}">' + ''.join(f'<div class=c><b>{html.escape(nm)}</b><div class=o>{"".join(G(f) for f in a)}</div><div class=n>{"".join(G(f) for f in b)}</div>' + (f'<div class=s>{"".join(G(f, f"style=height:{z}px") for f in b)}</div>' if z else '') + '</div>' for nm, a, b, z in q) + '</div>')
open(O + 'index.html', 'w').write('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>皮肤重画 新旧对比</title><style>body{background:#689e5c;color:#fff;font:15px sans-serif;margin:16px}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(520px,1fr));gap:10px}.c{background:#0002;border-radius:10px;padding:8px;display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center}.c b{grid-column:1/-1}.o img,.n img{height:120px}.F .n img,.F .o img{height:74px}.G img,.P img{height:170px!important}.o{border-right:2px solid #fff6;padding-right:8px}.o:before{content:"旧 "}.n:before{content:"新 "}</style><h1>皮肤整批重画：左旧右新，最右边是手机上的大小</h1>' + ''.join(H)); print(O + 'index.html')
