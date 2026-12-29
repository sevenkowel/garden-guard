# -*- coding: utf-8 -*-
"""课堂大厅的海报 + 三科页面顶上的横图：用现成素材拼成 public/sprites/study/hall_<名字>.webp。
用法：python3 scripts/study-hall.py [名字…]。画好的整张放进 art-inbox/2026-12-25-study/study_<名字>.png，再跑就用画好的那张。
试卷错题 paper 是 12-28 画的，原图在 art-inbox/2026-12-28-kid/study_paper.png（没有拼的版本）。
规矩同商店大厅（scripts/shop-hall.py）：左上角留空放标题，主角放中间偏右下。"""
import sys, importlib.util
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parent.parent
sp_ = importlib.util.spec_from_file_location('shop_hall', R / 'scripts/shop-hall.py'); H = importlib.util.module_from_spec(sp_); sp_.loader.exec_module(H)
im, sp, put, SP = H.im, H.sp, H.put, H.SP
D = R / 'art-inbox/2026-12-25-study'; D2 = {'paper': R / 'art-inbox/2026-12-28-kid'}; ICO = R / 'art-inbox/icons'
src = lambda n: im(D / f'src/{n}.png')
S = (760, 640); W = (1200, 560)
def fit(m, box, size): return m.crop(box).resize(size, Image.LANCZOS)
def math(): return fit(src('cover_m_shape'), (0, 40, 768, 398), W)
def eng(): return fit(src('cover_e_abc'), (30, 0, 543, 432), S)
def chn(): return fit(src('cover_c_poem'), (0, 0, 513, 432), S)
def eng_top(): return fit(src('cover_e_abc'), (0, 40, 768, 398), W)
def chn_top(): return fit(src('cover_c_poem'), (0, 60, 768, 418), W)
def review():
    o = fit(sp('room/bg_wide'), (560, 260, 1320, 900), S)
    put(o, im(ICO / 'task_book_done.png'), 250, 215, 585); put(o, sp('study/owl_teacher_explain'), 330, 505, 610); return o
def sprint():
    o = fit(src('cover_m_time'), (0, 0, 513, 432), S)
    put(o, src('ic_sprint'), 300, 500, 575); return o
def wrong():
    return fit(im(R / 'art-inbox/2026-12-25-ui/unit_4b_4.png'), (250, 0, 1368, 941), S)
def arena():
    o = fit(sp('ui/arena_stage'), (85, 0, 750, 560), S)
    for n, w, x, y in (('nut', 150, 200, 408), ('sunflower', 160, 706, 436), ('pea', 150, 465, 380)): put(o, sp(f'plants/{n}'), w, x, y)
    return o
def boss():
    o = fit(sp('base/bg_landscape'), (0, 60, 1080, 420), (1200, 400)); put(o, sp('zombies/boss_giant'), 330, 860, 396); return o
def ask():
    o = fit(sp('room/bg_wide'), (300, 300, 1500, 700), (1200, 400)); put(o, sp('study/owl_teacher_think'), 330, 930, 408); put(o, im(ICO / 'task_book_done.png'), 210, 640, 372); return o
def paper(): sys.exit('没有画好的 study_paper.png')
ALL = dict(math=math, eng=eng, chn=chn, eng_top=eng_top, chn_top=chn_top, review=review, sprint=sprint, wrong=wrong, arena=arena, boss=boss, ask=ask, paper=paper)
if __name__ == '__main__':
    for n in sys.argv[1:] or ALL:
        f = D2.get(n, D) / f'study_{n}.png'
        o = Image.open(f).convert('RGB') if f.exists() else ALL[n]().convert('RGB')
        w = 1200 if o.width > o.height * 1.5 else 760
        o = o.resize((w, round(o.height * w / o.width)), Image.LANCZOS); p = SP / f'study/hall_{n}.webp'; o.save(p, quality=84, method=6)
        print(p.name, o.size, p.stat().st_size, '画好的' if f.exists() else '拼的')
