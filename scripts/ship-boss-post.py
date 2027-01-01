#!/usr/bin/env python3
"""老 Boss 重画第三步：海报、勋章、图鉴、地图小图标、地下城城堡背景里的绿脸也换掉（2026-12-31，任务单 docs/design/2026-12-31-老Boss重画.md）
用法：python3 -W ignore scripts/ship-boss-post.py [名字…]     原图 art-inbox/2026-12-31-boss/out/海报_<名字>.png（别处用 BOSS_SRC=文件夹）；不写名字就把到了的全切一遍
尺寸和老图一样，名字加 _n，老图不盖、不删（线上的旧版还在用）"""
import os, sys
import numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = os.environ.get('BOSS_SRC') or f'{ROOT}/art-inbox/2026-12-31-boss'; SP = f'{ROOT}/public/sprites'
# 名字 → (游戏里的图, 上下裁在哪儿：0 贴顶、1 贴底)；透明的按画到的地方裁
POST = {'battle': ('lobby/battle', .15), 'adv': ('lobby/adv', .5), 'dg': ('lobby/dg', .5), 'load': ('load/battle', .5), 'hall': ('study/hall_boss', .5), 'dexhead': ('ui/zdex_head', .41), 'castle': ('dungeon/dg_castle_arena', .5), 'castle2': ('dungeon/dg_castle_fight', .5)}
CUT = {'dexboard': 'room/dex', 'm1': 'medal/boss1', 'm12': 'medal/boss12', 'mbig': 'medal/boss_big', 'madv': 'medal/zdex_adv', 'mboss': 'medal/zdex_boss', 'elite': 'icons/node_elite'}

DIM = {'castle2': (.85, .88), 'castle': (.74, .79)}  # 当背景的收一点，别抢怪的风头：颜色浓淡、明暗各乘几倍
def clean(m):  # 只留大块，去掉散在空处的淡点
    a = np.asarray(m).copy(); al = a[:, :, 3]; al[al < 20] = 0; L, n = nd.label(al > 0, np.ones((3, 3))); s = nd.sum(al > 0, L, range(1, n + 1)); al[np.isin(L, [i + 1 for i in range(n) if s[i] < 60])] = 0; return Image.fromarray(a)

def main():
    want = sys.argv[1:] or [*POST, *CUT]; bad = [k for k in want if k not in POST and k not in CUT]
    if bad: sys.exit('✗ 不认识：' + ' '.join(bad))
    for k in want:
        f = f'{SRC}/out/海报_{k}.png'
        if not os.path.exists(f): print('  没到', k); continue
        to = POST[k][0] if k in POST else CUT[k]; old = Image.open(f'{SP}/{to}.webp').convert('RGBA'); W, H = old.size
        if k in POST:
            m = Image.open(f).convert('RGB'); s = max(W / m.width, H / m.height); m = m.resize((max(W, round(m.width * s)), max(H, round(m.height * s))), Image.LANCZOS); x = (m.width - W) // 2; y = round((m.height - H) * POST[k][1]); o = m.crop((x, y, x + W, y + H))
            if k in DIM: o = ImageEnhance.Brightness(ImageEnhance.Color(o).enhance(DIM[k][0])).enhance(DIM[k][1])
        else:
            m = clean(Image.open(f).convert('RGBA')); m = m.crop(m.getbbox()); b = old.getbbox(); s = min((b[2] - b[0]) / m.width, (b[3] - b[1]) / m.height)
            m = m.convert('RGBa').resize((round(m.width * s), round(m.height * s)), Image.LANCZOS).convert('RGBA'); o = Image.new('RGBA', (W, H)); o.alpha_composite(m, (round((b[0] + b[2] - m.width) / 2), b[3] - m.height if k == 'dexboard' else round((b[1] + b[3] - m.height) / 2)))
        out = f'{SP}/{to}_n.webp'; o.save(out, quality=86, method=6); print('✓', k, to + '_n', o.size, os.path.getsize(out) // 1024, 'KB')
if __name__ == '__main__': main()
