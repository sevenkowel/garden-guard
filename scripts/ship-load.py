#!/usr/bin/env python3
"""加载页的画（12-29，约 2 秒）：python3 scripts/ship-load.py [名字…] → public/sprites/load/<名字>.webp（原图不在这个文件夹时前面加 INBOX=哪里）
大多数加载页直接用现成的海报（public/js/loading.js 的 LOOK）；这里只出那几张横着的、竖屏一裁就把主角切掉的。主角放在正中间：小程序里图只能居中裁"""
import os, sys
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(__file__), '..'); I = os.environ.get('INBOX', f'{R}/art-inbox') + '/'; S = f'{R}/public/sprites/'
inb = lambda p: Image.open(I + p).convert('RGB')
def tall(im, h):  # 上面不够高：把最上面一条天空往上接
    o = Image.new('RGB', (im.width, h)); o.paste(im.crop((0, 0, im.width, 3)).resize((im.width, h - im.height + 3), Image.BICUBIC), (0, 0)); o.paste(im, (0, h - im.height)); return o
def put(bg, name, cx, foot, w):
    p = Image.open(S + name + '.webp').convert('RGBA'); p = p.crop(p.getbbox()); p = p.resize((w, round(p.height * w / p.width)), Image.LANCZOS)
    bg = bg.convert('RGBA'); bg.alpha_composite(p, (cx - w // 2, foot - p.height)); return bg.convert('RGB')
def battle(): im = Image.open(S + 'lobby/battle.webp').convert('RGB'); return tall(im.crop((500, 0, 1200, 675)), 860)
def tale(): return inb('2026-12-26-tale/poster.png').crop((960, 0, 1560, 724))
def bank(): return tall(inb('2026-12-26-bank/shop_bank.png').crop((1016, 0, 1836, 857)), 1040)
def play(): return inb('2026-12-25-play/play_hall.png').crop((1546, 0, 2172, 724))
def sport(): return inb('2026-12-25-task/task_sport.png').crop((400, 0, 1374, 1145))
def lab(): return put(inb('lab_v2/lab_bg2.png').crop((0, 180, 1024, 1480)), 'room/lab', 512, 1230, 600)
def workshop():
    b = Image.open(S + 'growth/expedition_forest.webp').convert('RGB'); b = b.resize((1422, 800), Image.LANCZOS).filter(ImageFilter.GaussianBlur(4)).crop((380, 0, 1060, 800))
    return put(b, 'base/b_workshop', 340, 760, 470)
ALL = dict(battle=battle, tale=tale, bank=bank, play=play, sport=sport, lab=lab, workshop=workshop)
os.makedirs(S + 'load', exist_ok=True)
for n in sys.argv[1:] or ALL:
    im = ALL[n](); im = im.resize((660, round(im.height * 660 / im.width)), Image.LANCZOS); f = f'{S}load/{n}.webp'; im.save(f, quality=84, method=6); print(n, im.size, os.path.getsize(f) // 1000, 'KB')
