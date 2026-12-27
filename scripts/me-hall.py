# -*- coding: utf-8 -*-
"""档案大厅的海报：用现成素材拼成 public/sprites/me/hall_<名字>.webp。
用法：python3 scripts/me-hall.py [名字…]。画好的整张放进 art-inbox/2026-12-26-me/me_<名字>.png（任务单 43），再跑就用画好的那张。
规矩同任务大厅（scripts/task-hall.py）：左上角留空放标题，左下角盖小标签，主角放中间偏右下。
badges 只有背景：右边那座架子和孩子自己的 3 枚勋章是页面画上去的（app.js 的 .me-stand）。card 是最上面名片的背景。"""
import sys, importlib.util
from pathlib import Path
from PIL import Image, ImageOps
R = Path(__file__).resolve().parent.parent
sp_ = importlib.util.spec_from_file_location('shop_hall', R / 'scripts/shop-hall.py'); H = importlib.util.module_from_spec(sp_); sp_.loader.exec_module(H)
sp, put, bg, ic, im, SP, INB = H.sp, H.put, H.bg, H.ic, H.im, H.SP, H.INB
D = INB / '2026-12-26-me'; S = (760, 640); W = (1200, 560)
wide = sp('room/bg_wide')
def flip(m): return ImageOps.mirror(m)
def card():  # 名片的背景：右边一座小屋，头像盖在它前面
    m = im(D.parent / '2026-12-25-task/task_today.png'); w, h = m.size; o = bg(m, (0, round(h * .06), round(w * .47), h), W)
    put(o, im(INB / 'base/b_house.png'), 560, 960, 540); return o
def badges():  # 只要干净的墙
    m = im(INB / '2026-12-25-task/task_home.png'); w, h = m.size; return bg(m, (0, 0, round(w * .4), round(h * .58)), W)
def week():
    o = bg(wide, (560, 260, 1320, 900), S); put(o, ic('task_diary'), 285, 555, 600); return o
def grow():
    o = bg(sp('tasks/hall_today'), (0, 100, 546, 560), S); put(o, ic('task_grow_plant'), 290, 555, 600); return o
def talk():  # 粉色晚霞：左边那半没有角色，翻一下当底
    o = bg(sp('tasks/hall_heart'), (0, 160, 330, 438), S); put(o, im(INB / '2026-12-12-home-v2/b_mailbox.png'), 330, 580, 625); return o
def ledger():
    o = bg(flip(wide), (560, 260, 1320, 900), S); put(o, sp('ui/ledger_book'), 420, 490, 570); return o
# 画好的图取哪一块：(左, 上, 右, 下)，按整张的比例。主角要从中线往右开始，不然手机上会贴到左边的小字
BOX = dict(week=(0, 0, .93, 1), grow=(.08, .05, .94, 1), talk=(.18, .06, .93, .95), ledger=(.1, .08, .96, .96))
ALL = dict(card=card, badges=badges, week=week, grow=grow, talk=talk, ledger=ledger)
if __name__ == '__main__':
    (SP / 'me').mkdir(exist_ok=True)
    for n in sys.argv[1:] or ALL:
        f = D / f'me_{n}.png'
        o = Image.open(f).convert('RGB') if f.exists() else ALL[n]().convert('RGB')
        if f.exists() and n in BOX: a, b, c, d = BOX[n]; o = o.crop((round(a * o.width), round(b * o.height), round(c * o.width), round(d * o.height)))
        w = 1200 if o.width > o.height * 1.5 else 760
        o = o.resize((w, round(o.height * w / o.width)), Image.LANCZOS); p = SP / f'me/hall_{n}.webp'; o.save(p, quality=84, method=6); p.chmod(0o644)
        print(p.name, o.size, p.stat().st_size, '画好的' if f.exists() else '拼的')
