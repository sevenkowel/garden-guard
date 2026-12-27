# -*- coding: utf-8 -*-
"""商店大厅的五张海报 + 阳光银行里「换零花钱」的横图（money_top）：用现成素材拼成 public/sprites/shop/hall_<名字>.webp。
用法：python3 scripts/shop-hall.py [名字…]。想换成整张画好的，放进 art-inbox/2026-12-25-shop/shop_<名字>.png，再跑就用画好的那张。
规矩同游戏大厅：左上角留空放标题，左下角盖小标签，主角放中间偏右下。"""
import sys
from pathlib import Path
from PIL import Image, ImageFilter
R = Path(__file__).resolve().parent.parent; SP = R / 'public/sprites'; INB = R / 'art-inbox'
im = lambda p: Image.open(p).convert('RGBA')
sp = lambda n: im(SP / f'{n}.webp')
def bg(src, box, size): return src.crop(box).resize(size, Image.LANCZOS)
def put(o, m, w, x, y, rot=0, shade=True):
    """把 m 缩到宽 w，底边中点放在 (x, y)；底下垫一块软影子"""
    m = m.crop(m.getbbox()); m = m.resize((w, round(m.height * w / m.width)), Image.LANCZOS)
    if rot: m = m.rotate(rot, Image.BICUBIC, expand=True)
    if shade:
        s = Image.new('RGBA', o.size, (0, 0, 0, 0)); e = Image.new('L', (w, max(8, w // 7)), 0)
        from PIL import ImageDraw
        ImageDraw.Draw(e).ellipse((0, 0, e.width - 1, e.height - 1), fill=120)
        s.paste((60, 32, 10, 255), (x - w // 2, y - e.height * 2 // 3), e); o.alpha_composite(s.filter(ImageFilter.GaussianBlur(10)))
    o.alpha_composite(m, (max(0, x - m.width // 2), max(0, y - m.height)))
def coupon(icon, w=640):
    l, m, r = sp('shop/coupon_l'), sp('shop/coupon_m').resize((150, 123)), sp('shop/coupon_r')
    c = Image.new('RGBA', (l.width + 150 + r.width, 123), (0, 0, 0, 0)); c.alpha_composite(l); c.alpha_composite(m, (l.width, 0)); c.alpha_composite(r, (l.width + 150, 0))
    i = icon.crop(icon.getbbox()); i.thumbnail((84, 78)); c.alpha_composite(i, (66 - i.width // 2 + 6, 62 - i.height // 2)); return c
ROOM = sp('room/bg'); LAND = sp('base/bg_landscape'); ic = lambda n: im(INB / f'icons/{n}.png')
S = (760, 640); W = (1200, 560)
def reward():
    o = bg(LAND, (0, 0, 1080, 504), W); put(o, im(INB / 'base/b_shop.png'), 480, 890, 548)
    put(o, ic('reward_lego'), 170, 585, 530); put(o, ic('reward_icecream'), 110, 450, 520); put(o, sp('shop/coupon_done'), 210, 1105, 552); return o
def bank():  # 画好的那张放 art-inbox/2026-12-26-bank/shop_bank.png
    o = bg(sp('bank/bg_wide'), (0, 120, 1600, 867), W); put(o, sp('ui/ob_stage'), 440, 800, 548, shade=False); put(o, sp('bank/pig'), 350, 800, 490, shade=False)
    put(o, sp('bank/f14_3'), 270, 1065, 395, shade=False); put(o, sp('bank/pot_gold'), 165, 1065, 535); return o
def coupons():
    o = bg(ROOM, (0, 300, 860, 1024), S)
    put(o, coupon(ic('reward_movie')), 430, 400, 470, 9); put(o, coupon(ic('reward_burger')), 460, 440, 600, -5); return o
def skin():
    o = bg(sp('ui/shop_series'), (4, 88, 756, 339), (1200, 400))
    for n, x in (('dasheng_fire_pea', 603), ('mfalcon_bamboo_rocket', 905)): put(o, sp(f'skins/{n}_idle'), 215, x, 308, shade=False)
    return o
def wish():
    o = bg(LAND, (60, 0, 660, 505), S); put(o, sp('shop/wish_tree'), 470, 470, 625, shade=False)
    for x, y in ((385, 410), (585, 372), (632, 510)): put(o, sp('shop/wish_star_gold'), 84, x, y, shade=False)
    return o
def money_top(): 
    o = bg(sp('room/bg_wide'), (0, 330, 1600, 900), (1200, 428)); put(o, sp('shop/cash_10'), 270, 815, 375); put(o, sp('shop/cash_5'), 130, 625, 385); return o
ALL = dict(reward=reward, bank=bank, coupon=coupons, skin=skin, wish=wish, money_top=money_top)
if __name__ == '__main__':
    for n in sys.argv[1:] or ALL:
        f = INB / f"{'2026-12-26-bank' if n == 'bank' else '2026-12-25-shop'}/shop_{n}.png"
        o = Image.open(f).convert('RGB') if f.exists() else ALL[n]().convert('RGB')
        w = 1200 if o.width > o.height * 1.5 else 760
        o = o.resize((w, round(o.height * w / o.width)), Image.LANCZOS); p = SP / f'shop/hall_{n}.webp'; o.save(p, quality=84, method=6)
        print(p.name, o.size, p.stat().st_size, '画好的' if f.exists() else '拼的')
