# -*- coding: utf-8 -*-
"""任务大厅的七张海报：用现成素材拼成 public/sprites/tasks/hall_<名字>.webp。
用法：python3 scripts/task-hall.py [名字…]。画好的整张放进 art-inbox/2026-12-25-task/task_<名字>.png，再跑就用画好的那张。
规矩同商店大厅（scripts/shop-hall.py）：左上角留空放标题，左下角盖小标签，主角放中间偏右下。"""
import sys, importlib.util
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parent.parent
sp_ = importlib.util.spec_from_file_location('shop_hall', R / 'scripts/shop-hall.py'); H = importlib.util.module_from_spec(sp_); sp_.loader.exec_module(H)
sp, put, bg, ic, SP = H.sp, H.put, H.bg, H.ic, H.SP
D = R / 'art-inbox/2026-12-25-task'; S = (760, 640); W = (1200, 560)
wide = sp('room/bg_wide'); room = lambda x: bg(wide, (x, 260, x + 760, 900), S)
day = sp('adventure/train_banner')
def today():
    o = bg(H.LAND, (0, 0, 1080, 504), W); put(o, sp('ui/tk_plan_board'), 640, 850, 540); return o
def study():
    o = room(560); put(o, ic('task_hw_all'), 240, 560, 560); put(o, ic('task_bag'), 210, 290, 600); return o
def sport():
    o = bg(day, (0, 0, 356, 300), S); put(o, ic('task_ball'), 300, 250, 600); put(o, ic('task_jog'), 330, 545, 560); return o
def home():
    o = room(0); put(o, ic('task_make_bed'), 380, 520, 540); put(o, ic('task_sweep'), 210, 215, 610); return o
def heart():
    o = bg(H.LAND, (60, 0, 660, 505), S); put(o, ic('task_hug'), 370, 480, 600); return o
def hobby():
    o = room(300); put(o, ic('cat_hobby'), 320, 530, 570); put(o, ic('cat_skill'), 190, 205, 600); return o
def star():
    o = bg(sp('ui/fb_podium'), (60, 0, 725, 560), S); put(o, ic('cat_star'), 235, 527, 352); return o
ALL = dict(today=today, study=study, sport=sport, home=home, heart=heart, hobby=hobby, star=star)
if __name__ == '__main__':
    (SP / 'tasks').mkdir(exist_ok=True)
    for n in sys.argv[1:] or ALL:
        f = D / f'task_{n}.png'
        o = Image.open(f).convert('RGB') if f.exists() else ALL[n]().convert('RGB')
        if f.exists() and n == 'star': k = o.width / 1374; o = o.crop(tuple(round(v * k) for v in (229, 0, 1374, 954)))  # 这张主角画得小，靠右放大一点
        w = 1200 if o.width > o.height * 1.5 else 760
        o = o.resize((w, round(o.height * w / o.width)), Image.LANCZOS); p = SP / f'tasks/hall_{n}.webp'; o.save(p, quality=84, method=6)
        print(p.name, o.size, p.stat().st_size, '画好的' if f.exists() else '拼的')
