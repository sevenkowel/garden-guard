#!/usr/bin/env python3
"""12-25 夜里 416 张新图的新旧对比页：python3 scripts/compare-redo.py [名字…]（不写就切全部，约 1 分钟；只改页面加 page）
art-inbox/2026-12-25-*/ → public/_mock/wiki/new/（预览用，去了底、缩小了）+ public/_mock/wiki/新旧对比.html。不动游戏里的图。
重画的那批（任务单 20，art-inbox/2026-12-25-redo2/）单独一页：python3 scripts/compare-redo.py redo2 → public/_mock/wiki/重画对比.html（上一版和这一版并排）；要保留的白记在 redo-keep.json 的「<图名>@2」"""
import sys, os, re, glob, json, subprocess, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = f'{ROOT}/public/_mock/wiki'; R2 = 'redo2' in sys.argv; OUT = f'{W}/new2' if R2 else f'{W}/new'; SP = f'{ROOT}/public/sprites'
def load(n):
    sp = importlib.util.spec_from_file_location(n.replace('-', '_'), f'{ROOT}/scripts/{n}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
RS = load('ship-redo'); AD, FX = RS.AD, RS.FX
KEEP = json.load(open(f'{ROOT}/scripts/redo-keep.json')); KEEP = {k[:-2]: v for k, v in KEEP.items() if k.endswith('@2')} if R2 else KEEP; RAW = AD.AW.unwhite  # 眼白、高光、白条纹：看着像空隙，其实是画的，一个一个看过，不挖（图名 → 原图上的中心点）；接进游戏时也用这份；单个物件默认不挖，写进这份才挖
ORDER = (18, 19, 13, 14, 10, 15, 11, 16, 17)
def items():
    out = []
    for n in ORDER:
        s = open(glob.glob(f'{ROOT}/docs/design/2026-12-25-出图任务单{n}-*.md')[0]).read(); tier = ''
        for b in re.split(r'\n(?=#{1,3} )', s):
            if m := re.match(r'# (.*)', b): tier = m[1]
            m = re.search(r'存到：`([^`]+)`', b)
            if not m: continue
            k = os.path.basename(m[1])[:-4]; nm = re.sub(r'^### ★? ?\d+\. \S+\s*', '', b.split('\n')[0]); use = re.search(r'用在哪：(.*)', b); out.append((n, k, m[1], nm, use[1] if use else '', tier))
    return out
SOFT = ('fx_aura', 'slot_glow', 'fx_el_light', 'fx_sk_bolt', 'fx_duo_clash'); FULL = ('bg_', 'unit_', 'banner_', 'expedition'); ONE = ('fx_aura_try_a', 'fx_secret_motes', 'slot_glow')
def kind(n, k):
    if k.startswith('walk_'): return 'walk'
    if n in (10, 16) or (n == 13 and not k.startswith(('card_', 'bg_', 'fx_'))): return 'two'
    if k.startswith(('fx_', 'aw_aura', 'slot_glow')): return 'one' if k in ONE or n == 19 or k.startswith('aw_aura') else 'fx'
    return 'full' if k.startswith(FULL) else 'obj'
def cut(a, soft):  # 纯光：颜色提到最亮，明暗全放进透明度，叠在草地上才没有黑边
    if not soft: return RS.cut(a, False)
    a = a.astype(np.float32); mx = a.max(2); return np.dstack([a / np.maximum(mx, 1)[..., None] * 255, np.clip((mx - 10) / 200, 0, 1) * 255]).astype(np.uint8)
def save(im, f, q=84): im.save(f'{OUT}/{f}.webp', quality=q, method=5)
def foot(im): ys = np.nonzero((np.asarray(im)[..., 3] > 150).sum(1) > im.width * .04)[0]; return round(1 - (ys.max() + 1) / im.height, 3) if len(ys) else 0
def job(a):
    n, k, p, *_ = a; src = f'{ROOT}/{p}'; t = kind(n, k); r = {}; AD.AW.unwhite = lambda rgb, **o: RAW(rgb, KEEP.get(k, ()), **o)
    try:
        if t == 'two':
            AD.SRC = os.path.dirname(src); (x, y), msg = AD.two(k, 384); save(x, k + '_a'); save(y, k + '_b'); r = {'msg': msg, 'foot': foot(x)}
        elif t == 'walk':
            c, rw = (3, 2) if '_op_' in k else (2, 2); rgb = np.asarray(Image.open(src).convert('RGB')); al = np.asarray(AD.AW.unwhite(rgb)); ch, cw = al.shape[0] // rw, al.shape[1] // c
            cells = [Image.fromarray(al[j * ch:(j + 1) * ch, i * cw:(i + 1) * cw]) for j in range(rw) for i in range(c)]; cells = cells[1:5] if c == 3 else cells; bs = [q.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox() for q in cells]
            H = max(b[3] - b[1] for b in bs); wd = max(b[2] - b[0] for b in bs); S = 260; s = (S - 8) / max(H, wd); sh = Image.new('RGBA', (S * 4, S)); air = k.endswith(('_bat', '_sprite')); y0 = max(b[3] for b in bs)
            for i, (q, b) in enumerate(zip(cells, bs)):  # 走的脚底对齐；飞的照原来的高低；头对齐，不左右晃
                up = np.asarray(q)[b[1]:b[1] + (b[3] - b[1]) // 3, :, 3] > 60; hx = np.nonzero(up.any(0))[0].mean(); im = AD.SP.shrink(q.crop(b), (round((b[2] - b[0]) * s), round((b[3] - b[1]) * s)))
                sh.paste(im, (max(S * i, min(S * i + S - im.width, S * i + round(S / 2 - (hx - b[0]) * s))), S - 4 - im.height - (round((y0 - b[3]) * s) if air else 0)))
            save(sh, k); r = {'n': 4}
        elif t == 'fx':
            rgb = np.asarray(Image.open(src).convert('RGB')); ch, cw = rgb.shape[0] // 2, rgb.shape[1] // 2; soft = k.startswith(SOFT); cs = [FX.shrink(Image.fromarray(cut(rgb[j * ch:(j + 1) * ch, i * cw:(i + 1) * cw], soft)), 300) for j in (0, 1) for i in (0, 1)]
            sh = Image.new('RGBA', (1200, cs[0].height)); [sh.paste(q, (300 * i, 0)) for i, q in enumerate(cs)]; save(sh, k); r = {'n': 4, 'r': round(300 / cs[0].height, 3)}
        elif t == 'one': save(FX.shrink(Image.fromarray(cut(np.asarray(Image.open(src).convert('RGB')), k.startswith(SOFT))), 480), k)
        elif t == 'full': im = Image.open(src).convert('RGB'); im.thumbnail((760, 760), Image.LANCZOS); save(im, k, 82)
        else: im = AD.AW.unwhite(np.asarray(Image.open(src).convert('RGB')), solid=k not in KEEP); im = im if isinstance(im, Image.Image) else Image.fromarray(np.asarray(im)); m = 640 if max(im.size) > 1300 else 420; save(AD.SP.shrink(im, (round(im.width * m / max(im.size)), round(im.height * m / max(im.size)))), k)
        if k == 'card_duo':  # 中间是白窗，另存一张挖空的，底下好放两种元素
            from scipy import ndimage; b = np.asarray(Image.open(f'{OUT}/{k}.webp').convert('RGBA')).copy(); l, _ = ndimage.label((b[..., :3].min(2) > 235) & (b[..., 3] > 200)); b[ndimage.binary_dilation(l == l[b.shape[0] // 2, b.shape[1] // 2], iterations=2), 3] = 0; save(Image.fromarray(b), k + '_f')
        return k, {'t': t, **r}
    except Exception as e: return k, {'t': t, 'err': repr(e)}
OLD = {'fx_boom': 'battle/fx_explosion', 'fx_star': 'battle/fx_star_bolt', 'fx_hit_crit': 'battle/fx_slash_crit', 'fx_sk_shock': 'battle/fx_shockwave', 'fx_sk_sweep': 'battle/fx_sk_whirl', 'fx_sk_petal': 'battle/fx_petal_whirl', 'fx_sk_crack': 'battle/fx_earth_crack', 'fx_sk_glove': 'battle/fx_spring_glove', 'fx_sk_shield': 'battle/fx_shield_bubble',
       'tab_shiny': 'lab/lab_tab_shiny', 'card_secret_lock': 'lab/lab_egg', **{f'gun_{a}': f'raid/gun_{b}' for a, b in (('fire', 'shotgun'), ('ice', 'smg'), ('bolt', 'rifle'))}, **{f'walk_op_{o}': f'raid/walk_{o}_rifle' for o in ('assault', 'scout', 'medic', 'rookie')}}
def old(k):
    if m := re.match(r'fx_el_(\w+)', k): return [f'battle/fx_el_{m[1]}_shot', f'battle/fx_el_{m[1]}_hit']
    if k in OLD: return [OLD[k]]
    for d in ('plants', 'battle', 'zombies', 'dungeon', 'cards', 'ui', 'lab', 'icons', 'study', 'raid', 'growth'):
        if k == 'slot_empty' and d == 'battle': continue
        if os.path.exists(f'{SP}/{d}/{k}.webp'): return [f'{d}/{k}']
    return []
def page(meta):
    RAR = {k: (n, r) for k, n, r in json.loads(subprocess.check_output(['node', '-e', "const vm=require('vm'),fs=require('fs');const c={window:{}};vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8'),c);console.log(JSON.stringify([...c.window.W.plants.map(p=>[p.k,p.name,p.rar])]))", f'{W}/data.js']))}
    rows = []
    for n, k, p, nm, use, tier in items():
        m = dict(meta.get(k, {})); o = [x for x in old(k) if os.path.exists(f'{SP}/{x}.webp')]
        if k in RAR: nm = RAR[k][0]; use = RAR[k][1]
        r = {'k': k, 'n': nm, 'u': use, 's': n, 'g': tier, 'o': o, **{x: v for x, v in m.items() if x in ('t', 'r', 'foot')}}
        if o and m.get('t') == 'two': r['of'] = foot(Image.open(f'{SP}/{o[0]}.webp').convert('RGBA'))
        rows.append(r)
    open(f'{W}/新旧对比.html', 'w').write(open(f'{ROOT}/scripts/compare-redo.html').read().replace('/*DATA*/', 'const R=' + json.dumps(rows, ensure_ascii=False) + ';')); print('页面', len(rows))
def redo2():
    NM = dict(re.findall(r'(\w+)=(\S+)', 'duo_snow_apple=白雪毒苹果 duo_lychee=冰火荔枝 duo_passion=雷毒百香果 duo_haw_stick=酸酸糖葫芦 spore_pea=孢子几维鸟 big_sun=聚光橙 fire_pea=火焰豆 timer_pea=计时豆 triple_pea=三发豆 double_pea=双发豆 fx_sk_sweep=横扫旋风 sskill_soul=灵魂技能图标 skill_whirl=旋风斩图标'))
    os.makedirs(OUT, exist_ok=True); D = 'art-inbox/2026-12-25-redo2'
    with ProcessPoolExecutor(8) as p: rs = list(p.map(job, [(15 if k.startswith('fx_') else 17 if 'skill' in k else 10, k, f'{D}/{k}.png') for k in NM]))
    rows = [{'k': k, 't': m.get('t'), 'n': NM[k], 'o': (old(k) or [''])[0] if not glob.glob(f'{W}/new/{k}*.webp') else ''} for k, m in rs]; print('重画', len(rows), [m['err'] for _, m in rs if m.get('err')])
    open(f'{W}/重画对比.html', 'w').write(open(f'{ROOT}/scripts/compare-redo2.html').read().replace('/*DATA*/', 'const R=' + json.dumps(rows, ensure_ascii=False) + ';'))
if __name__ == '__main__' and R2: redo2()
elif __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); f = f'{OUT}/meta.json'; meta = json.load(open(f)) if os.path.exists(f) else {}; a = sys.argv[1:]
    if a != ['page']:
        todo = [i for i in items() if not a or i[1] in a]
        with ProcessPoolExecutor(8) as p:
            for k, m in p.map(job, todo, chunksize=4):
                meta[k] = m
                if m.get('err') or m.get('msg'): print(k, m)
        json.dump(meta, open(f, 'w'))
    page(meta)
