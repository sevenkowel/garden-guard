#!/usr/bin/env python3
"""原创角色的新图接进游戏（2.34，任务单 docs/design/2026-12-28-出图任务单-原创角色（给codex）.md）
用法：python3 scripts/ship-own.py [名字…]      不写就把 art-inbox/2026-12-28-own/ 里到了的全切一遍
      python3 scripts/ship-own.py pea=B       豆豆炮手画了三个方向，用 pea_B.png 那个
      python3 scripts/ship-own.py --off 名字…  新图不满意：先退回老图（文件留着）
一张图左右两个姿势（左平时、右出招）→ public/sprites/<文件夹>/<名字>_own.webp 和 <名字>_own_b.webp，
然后把名字登记进 public/js/redraw.js，全站跟着换。旧图不盖、不删：线上的旧版还在用。
切完跑 ./scripts/sync-core.sh，再看一眼 node scripts/mini-test/bg-pose.mjs。眼白、牙被挖掉的，在 redo-keep.json 里点名「<名字>@own」；太小没挖掉的空隙点名「<名字>@own@dig」。"""
import importlib.util, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.environ.get('OWN_SRC') or f'{ROOT}/art-inbox/2026-12-28-own'; REG = f'{ROOT}/public/js/redraw.js'
# 名字 → 放哪个文件夹（和现在的老图同一个文件夹、同一个画布大小）
WHERE = {**{k: 'plants' for k in 'pea double_pea triple_pea iron_pea ice_pea polite_pea mecha_pea'.split()},
         **{f'boss_{k}': 'zombies' for k in 'stonefist clipper curlhorn bluemail'.split()}, 'zombie_clone': 'zombies', 'zombie_duck': 'zombies', 'zombie_diver': 'zombies',
         **{f'zombie_{k}': 'battle' for k in 'normal cone bucket pole balloon bat'.split()},
         **{f'habit_{k}': 'zombies' for k in 'criticized hw_missed lie sneak_game violence talk_back'.split()}}
PLAY = 'pac pac_hero pac_foe pac_item mush mush_hero mush_foe mush_item'.split()  # 小游戏的：格子照老图排，借 ship-play.py 切
PIPE = 'mush_stump2'  # 第一版 mush_stump.png 绿顶、直筒，还是像水管，没用；重画的是 mush_stump2.png（已经是透明底，不用抠）
# 蘑菇跑跑的树桩：只换 mush_tile 里绿水管那一格，别的格子不动
WHERE.update({k: 'play' for k in [*PLAY, 'mush_tile']})
BANNER = 'bn_gold_foe'  # 大字横幅：直接盖掉 gold-banner.py 画的那张

def names(): return set(re.search(r"OWN_ART = new Set\(\[(.*?)\]\)", open(REG, encoding='utf8').read()).group(1).replace("'", '').replace(' ', '').split(',')) - {''}
def write(s):
    t = open(REG, encoding='utf8').read(); l = ', '.join(f"'{x}'" for x in sorted(s))
    open(REG, 'w', encoding='utf8').write(re.sub(r"OWN_ART = new Set\(\[.*?\]\)", f'OWN_ART = new Set([{l}])', t))

def main():
    a = sys.argv[1:]; FROM = dict(x.split('=') for x in a if '=' in x); a = [x.split('=')[0] for x in a]  # pea=B：用 pea_B.png 当 pea（一个角色画了几个方向时挑一个）
    png = lambda k: f'{SRC}/{k}_{FROM[k]}.png' if k in FROM else f'{SRC}/{k}.png'
    if a and a[0] == '--off': write(names() - {f'{WHERE[k]}/{k}' for k in a[1:]}); print('退回老图：', ' '.join(a[1:])); return
    bad = [k for k in a if k not in WHERE and k not in (BANNER, PIPE) or k == 'mush_tile']
    if bad: sys.exit(f'✗ 不认识：{" ".join(bad)}。能换的有：{" ".join([*WHERE, BANNER, PIPE])}')
    todo = [k for k in (a or [*WHERE, BANNER, PIPE]) if os.path.exists(png(k))]
    miss = [k for k in a if k not in todo]
    if miss: print('还没到：', ' '.join(miss))
    if not todo: print('没有要切的图'); return
    sys.argv = sys.argv[:1]; sp = importlib.util.spec_from_file_location('ship1225', f'{ROOT}/scripts/ship-1225.py'); M = importlib.util.module_from_spec(sp); sp.loader.exec_module(M)
    on = names(); sp = importlib.util.spec_from_file_location('shipplay', f'{ROOT}/scripts/ship-play.py'); P = importlib.util.module_from_spec(sp); sp.loader.exec_module(P); P.AT = png; P.AS = lambda n: f'{n}_own'; P.HOLE = {*P.HOLE, 'mush_foe'}  # 晕倒时头上的星星圈，中间要挖空
    for k in todo:
        M.AD.AW.unwhite = lambda rgb, **o: M.C.RAW(rgb, M.C.KEEP.get(f'{k}@own', ()), dig=M.C.KEEP.get(f'{k}@own@dig', ()), **o)  # 老图点名的位置对新图没用，新图另记
        if k == BANNER:
            im = M.obj(k, png(k)); s = min(760 / im.width, 248 / im.height); im = M.shrink(im, (round(im.width * s), round(im.height * s)))
            q = M.Image.new('RGBA', (768, 256)); q.paste(im, ((768 - im.width) // 2, (256 - im.height) // 2)); M.save(q, f'battle/{k}', 88); print('✓', k); continue
        if k in PLAY:
            r = P.one(k)
            if r.startswith('✗'): print(r); continue
            on.add(f'play/{k}'); print('✓', k); continue
        if k == PIPE:  # 裁好拉成和老水管一样大，放回同一个位置（游戏里按这个位置取上沿和管身）
            q = M.Image.open(f'{ROOT}/public/sprites/play/mush_tile.webp').convert('RGBA'); c = q.crop((0, 160, 160, 320)); b = c.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()
            src = M.Image.open(png(k)); src = src.crop(src.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()) if src.mode == 'RGBA' else M.obj(k, png(k)); im = M.shrink(src, (b[2] - b[0], b[3] - b[1])); n = M.Image.new('RGBA', (160, 160)); n.paste(im, b[:2]); q.paste(n, (0, 160)); M.save(q, 'play/mush_tile_own', 88); on.add('play/mush_tile'); print('✓', k); continue
        d = WHERE[k]; M.two(k, png(k), f'{d}/{k}_own', 384 if d == 'plants' or k.startswith('boss_') else 320)
        on.add(f'{d}/{k}'); print('✓', k)
    write(on); print(f'切好 {len(todo)} 张。接着跑 ./scripts/sync-core.sh，再看 node scripts/mini-test/bg-pose.mjs')
if __name__ == '__main__': main()
