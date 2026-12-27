# -*- coding: utf-8 -*-
"""新皮肤（12-26 重做，任务单 32、34～36）：art-inbox/2026-12-26-skin/ → public/sprites/
python3 scripts/ship-skin3.py [名字…]：没到的跳过。角色切成 skins/<皮肤>_<植物>_idle、_breath，和植物原图同一个大小、同一个站位；
小兵 skins/kid_<代号>、_b；子弹、打中、主题本事按格切到 battle/（登记在 art.js 的 FXF）；徽章 skins/badge_<主题>；皮肤大厅的海报 skins/theme_<主题>（原图 poster_<主题>.png，单独出写 posters）。
最后会说哪几套齐了：把名字写进 data.js 的 SKIN_V3_READY 就上架。"""
import json, os, sys, importlib.util
from multiprocessing import Pool
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{R}/art-inbox/2026-12-26-skin'; SP = f'{R}/public/sprites'
A = sys.argv[1:]; sys.argv = sys.argv[:1]
s = importlib.util.spec_from_file_location('ship1225', f'{R}/scripts/ship-1225.py'); M = importlib.util.module_from_spec(s); s.loader.exec_module(M)
ROLE = {'skin_dasheng_fire_pea': 'dasheng_fire_pea', 'skin_trex_nut': 'trex_nut', 'skin_moonwitch_archmage': 'moonwitch_archmage'}
SETS = {'dasheng': ['skin_dasheng_fire_pea', 'fx_dasheng_shot', 'fx_theme_west', 'badge_west'], 'trex': ['skin_trex_nut', 'kid_trex', 'fx_theme_dino', 'badge_dino'], 'moonwitch': ['skin_moonwitch_archmage', 'fx_moonwitch_shot', 'fx_theme_magic', 'badge_magic']}
# 任务单 34～36（33 件）：代号 → 植物；坚果类的第二张是小兵 kid_<代号>，别的是子弹 fx_<代号>_shot
MORE = dict(nezha='duo_lotus_root', erlang='focus_star', dragonking='ice_dragon', ironfan='windmill_flower', bullking='golden_nut', trice='wall_nut', stego='cactus_nut', ptero='rocket', ankylo='tank_pea', hatch='sprout',
            mthunder='lemon_battery', mfalcon='bamboo_rocket', mshield='shield', mdrill='tall_nut', mbee='honey_hive', mpolar='frost_nut', sassault='paint_pea', smedic='love_flower', sscout='lantern', sbomber='bomb_nut', sguard='guard_nut', scaptain='sun_king',
            pcaptain='grape_gatling', poctopus='jelly_shroom', pshark='fruit_cannon', pmermaid='bubble_flower', pmimic='fortress', pdiver='puff_nut', icequeen='crystal_shroom', roseprincess='crown', rainbowknight='unicorn_grass', candymagic='candy_pea', moondancer='moon_flower')
KIDS = 'nezha bullking trice stego mdrill mpolar sbomber sguard pmimic pdiver'.split(); THEME_OF = dict(m='mech', s='swat', p='sea')
for k, p in MORE.items():
    t = THEME_OF.get(k[0]) if k not in ('stego', 'ptero') else None  # 前三个主题的本事和徽章已经有了
    ROLE[f'skin_{k}_{p}'] = f'{k}_{p}'; SETS[k] = [f'skin_{k}_{p}', f'kid_{k}' if k in KIDS else f'fx_{k}_shot'] + ([f'fx_theme_{t}', f'badge_{t}'] if t and k != 'moondancer' else [])
for k in ('dasheng', 'moonwitch', *(k for k in MORE if k not in KIDS)): M.SEQ[f'fx_{k}_shot'] = [(f'fx_{k}_shot', '01', 0, 0), (f'fx_{k}_hit', '23', 0, 0)]
for k, best in (('west', 1), ('dino', 1), ('magic', 1), ('mech', 1), ('swat', 1), ('sea', 1)): M.SEQ[f'fx_theme_{k}'] = [(f'fx_theme_{k}', '0123', best, 0)]

KEEP = json.load(open(f'{R}/scripts/skin3-keep.json'))  # 被当成空隙挖掉的眼白、牙、反光、火花，点名留着（原图里那块白的正中间 横, 竖）


def one(n):
    f = f'{SRC}/{n}.png'; M.AD.AW.unwhite = lambda rgb, **o: M.C.RAW(rgb, KEEP.get(n, ()), **o)
    if n in ROLE:  # two() 按 平时 / _b 存，换成皮肤的名字
        d = ROLE[n]; r = M.two(n, f, f'skins/{d}', 384); os.replace(f'{SP}/skins/{d}.webp', f'{SP}/skins/{d}_idle.webp'); os.replace(f'{SP}/skins/{d}_b.webp', f'{SP}/skins/{d}_breath.webp'); return r
    if n.startswith('kid_'): return M.two(n, f, f'skins/{n}', 256)
    if n.startswith('fx_'): return M.fx(n, f)
    im = M.obj(n, f); s = 156 / max(im.size); im = M.shrink(im, (round(im.width * s), round(im.height * s))); q = Image.new('RGBA', (160, 160)); q.paste(im, ((160 - im.width) // 2, (160 - im.height) // 2)); M.save(q, f'skins/{n}'); return 'ok'


def go(n):
    try: return f'✓ {n} {one(n) or ""}'
    except Exception as e: return f'✗ {n} {e!r}'


def posters():
    for f in sorted(os.listdir(SRC)):
        if not f.startswith('poster_') or not f.endswith('.png'): continue
        im = Image.open(f'{SRC}/{f}').convert('RGB'); o = f'{SP}/skins/theme_{f[7:-4]}.webp'
        im.resize((760, round(im.height * 760 / im.width)), Image.LANCZOS).save(o, quality=84, method=6); print('✓', os.path.basename(o), os.path.getsize(o) // 1024, 'KB')


if __name__ == '__main__':
    if not A or 'posters' in A: posters()
    if A == ['posters']: sys.exit()
    todo = [n for n in dict.fromkeys(n for l in SETS.values() for n in l) if (not A or n in A) and os.path.exists(f'{SRC}/{n}.png')]
    with Pool(6) as p:  # 6 张一起切，全部约 1 分半
        for m in p.imap(go, todo): print(m)
    for k, l in SETS.items():
        no = [n for n in l if not os.path.exists(f'{SRC}/{n}.png')]
        print(f'{k}：' + ('图齐了，可以写进 SKIN_V3_READY' if not no else '还差 ' + '、'.join(no)))
