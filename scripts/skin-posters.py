# -*- coding: utf-8 -*-
"""植物专属皮肤（cls/wardrobe.js 那 18 个主题）的海报：用现成的场景和角色拼成 public/sprites/skins/theme_<主题第一件的代号>.webp。
和 ship-skin3.py posters 出的六张老海报同一个尺寸、同一种摆法：左上角留空放标题，三个角色站在下半截，中间那个最大。
用法：python3 scripts/skin-posters.py [代号…]（全部约 5 秒）。想换成整张画好的，放 art-inbox/2026-12-27-skin/poster_<代号>.png 再跑。"""
import re, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
R = Path(__file__).resolve().parent.parent; SP = R / 'public/sprites'; INB = R / 'art-inbox/2026-12-27-skin'
OWNER = dict(re.findall(r'"key":"(\w+)","plant":"(\w+)"', (R / 'public/js/cls/wardrobe.js').read_text('utf-8')))
W, H = 760, 633
# 主题代号: (用谁的场景, 左, 中, 右)
SETS = {
    'starship': ('moonprobe', 'lunarpod', 'starship', 'pulseace'), 'sunwing': ('fireqilin', 'whitetiger', 'sunwing', 'tortoisemount'),
    'huangzhong': ('zhangfei', 'zhangfei', 'guanyu', 'huangzhong'), 'mistcourier': ('lunarblades', 'sakurablade', 'lunarblades', 'stormshade'),
    'marigoldlord': ('wheatguard', 'towerknight', 'pumpkinlance', 'featherknight'), 'midnightbell': ('sporerider', 'lanternspirit', 'mirrorqueen', 'sporerider'),
    'caramelchef': ('caramelchef', 'conecannon', 'caramelchef', 'bobablaster'), 'glacierbeast': ('narwhal', 'snowbunny', 'glacierbeast', 'icewatch'),
    'lavatwins': ('lavatwins', 'coalwalker', 'emberdragon', 'lavatwins'), 'cloudhammer': ('boltdash', 'sparkherald', 'cloudhammer', 'boltdash'),
    'timekeeper': ('lowrider', 'flagmarshal', 'gearshift', 'timekeeper'), 'otterpair': ('kangaroo', 'koalacuddle', 'elephant', 'crochunter'),
    'ringchamp': ('ribbonartist', 'clown', 'ringchamp', 'ribbonartist'), 'goldmayor': ('discowboy', 'goldmayor', 'pegmarshal', 'twincowboy'),
    'jadesword': ('jadesword', 'moonrabbit', 'jadesword', 'lycheemage'), 'goldcart': ('forklift', 'pipefit', 'goldcart', 'gearsmith'),
    'bellconductor': ('rockstar', 'bellconductor', 'rockstar', 'orbitmusic'), 'heartpost': ('prismwing', 'starlines', 'rainbowpost', 'heartpost'),
}
NEW = {'starship', 'goldmayor', 'timekeeper', 'cloudhammer', 'glacierbeast'}  # 2027-01-01 换成不带圆管嘴的新样子，存新名字（登记在 app.js 的 POSTER3）

def put(o, key, x, y, w, h):
    """把角色缩进 w×h 的框，底边中点放在 (x, y)，脚下垫一块软影子"""
    b = SP / f'skins/{key}_{OWNER[key]}'; n = Path(f'{b}_own_p0.webp'); m = Image.open(n if n.exists() else f'{b}_idle.webp').convert('RGBA'); m = m.crop(m.getchannel('A').point(lambda a: 255 * (a > 40)).getbbox())
    k = min(w / m.width, h / m.height); m = m.resize((round(m.width * k), round(m.height * k)), Image.LANCZOS)
    s = Image.new('RGBA', o.size, (0, 0, 0, 0)); ImageDraw.Draw(s).ellipse((x - m.width * .42, y - 17, x + m.width * .42, y + 13), fill=(25, 14, 30, 125))
    o.alpha_composite(s.filter(ImageFilter.GaussianBlur(7))); o.alpha_composite(m, (x - m.width // 2, y - m.height))

def make(name):
    f = INB / f'poster_{name}.png'
    if f.exists(): return Image.open(f).convert('RGB'), '画好的'
    bg, left, mid, right = SETS[name]
    o = Image.open(SP / f'cards/stage_sample_{bg}.webp').convert('RGBA').resize((W, W), Image.LANCZOS).crop((0, W - H - 40, W, W - 40))
    put(o, left, 178, 530, 225, 250); put(o, right, 590, 530, 225, 250); put(o, mid, 384, 575, 330, 345)
    return o.convert('RGB'), '拼的'

if __name__ == '__main__':
    for n in sys.argv[1:] or SETS:
        o, how = make(n); o = o.resize((W, round(o.height * W / o.width)), Image.LANCZOS); p = SP / f'skins/{"theme3" if n in NEW else "theme"}_{n}.webp'
        o.save(p, quality=84, method=4); print('✓', p.name, p.stat().st_size // 1024, 'KB', how)
