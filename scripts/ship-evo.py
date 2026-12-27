#!/usr/bin/env python3
# 小芽大进化的图（12-26，任务单 55）：python3 -W ignore scripts/ship-evo.py。画好的在 art-inbox/2026-12-26-play4/evo_*.png，没到的先用现成素材拼一张顶着
from PIL import Image, ImageDraw, ImageFilter
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SP = f'{ROOT}/public/sprites/'; OUT = SP + 'evo/'; os.makedirs(OUT, exist_ok=True)
INBOX = next((p for p in (f'{ROOT}/art-inbox/2026-12-26-play4/', (os.environ.get('GG_MAIN') or os.path.dirname(os.popen(f'git -C "{ROOT}" rev-parse --path-format=absolute --git-common-dir 2>/dev/null').read().strip())) + '/art-inbox/2026-12-26-play4/') if os.path.isdir(p)), '')
have = lambda n: INBOX and os.path.exists(f'{INBOX}evo_{n}.png'); src = lambda n: Image.open(f'{INBOX}evo_{n}.png').convert('RGBA'); sp = lambda n: Image.open(f'{SP}{n}.webp').convert('RGBA')
def save(im, n, q=86): im.save(f'{OUT}{n}.webp', quality=q, method=6); print('正式图' if have(n) else '先顶着', n, im.size)
def cover(im, w, h, py=.5): k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x = (im.width - w) // 2; y = int((im.height - h) * py); return im.crop((x, y, x + w, y + h))
def paste(bg, im, x, y, w, flip=False): h = round(w * im.height / im.width); im = im.resize((w, h), Image.LANCZOS); im = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im; bg.alpha_composite(im, (int(x - w / 2), int(y - h)))
# 地面：把四边叠一下，左右、上下接得上
def tile(im, s=512, m=48):
    im = cover(im.convert('RGB'), s + m, s + m); out = im.crop((0, 0, s, s)); g = Image.linear_gradient('L'); r = im.crop((s, 0, s + m, s)); out.paste(Image.composite(r, out.crop((0, 0, m, s)), g.rotate(-90).resize((m, s))), (0, 0)); b = im.crop((0, s, s, s + m)); out.paste(Image.composite(b, out.crop((0, 0, s, m)), g.resize((s, m)).transpose(Image.FLIP_TOP_BOTTOM)), (0, 0)); return out
save(tile(src('ground1') if have('ground1') else sp('tale/ground_village')), 'ground1', 84)  # 另外两张地面（ground2 傍晚、ground3 雪地）到了，等第二版做新地图再切
if have('card'):  # 白底只在四个圆角外面，按圆角矩形裁
    im = src('card'); bb = im.convert('L').point(lambda v: 255 if v < 215 else 0).getbbox(); im = im.crop(bb).resize((330, 440), Image.LANCZOS); m = Image.new('L', (1320, 1760)); ImageDraw.Draw(m).rounded_rectangle((4, 4, 1315, 1755), 92, fill=255); im.putalpha(m.resize((330, 440), Image.LANCZOS)); save(im, 'card')
else:
    f = sp('cards/cq_lock'); w, h = f.size; bg = Image.new('RGBA', f.size); d = ImageDraw.Draw(bg); d.rounded_rectangle((18, 18, w - 18, h - 18), 26, fill='#3f9a3a'); bg.alpha_composite(f.point(lambda v: v)) if False else None; e = sp('plants/sprout'); fr = sp('cards/cq_r'); m = Image.new('L', f.size, 255); ImageDraw.Draw(m).rounded_rectangle((26, 26, w - 26, h - 26), 22, fill=0); fr.putalpha(Image.composite(fr.getchannel('A'), Image.new('L', f.size), m)); bg.alpha_composite(fr); paste(bg, e, w / 2, h * .74, int(w * .66)); save(bg.resize((330, 440), Image.LANCZOS), 'card')
if have('item'):  # 抠白底，一格一个，大小一样
    import importlib.util
    _s = importlib.util.spec_from_file_location('road', f'{ROOT}/scripts/ship-road.py'); RD = importlib.util.module_from_spec(_s); _s.loader.exec_module(RD); RD.SRC = INBOX.rstrip('/'); im = RD.clear('evo_item'); bg = Image.new('RGBA', (512, 128)); q = im.width / 4
    for i in range(4): c = im.crop((round(i * q), 0, round((i + 1) * q), im.height)); c = c.crop(c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()); k = 118 / max(c.size); c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS); bg.alpha_composite(c, (i * 128 + (128 - c.width) // 2, (128 - c.height) // 2))
    save(bg, 'item')
else:
    bg = Image.new('RGBA', (512, 128)); c = sp('cards/cq_ssr')
    for i, n in enumerate(('battle/ui_heart', 'play/p_shield', 'play/p_clock')): paste(bg, sp(n), 64 + i * 128, 118, 104)
    for a, x in ((14, 420), (0, 448), (-14, 476)): t = c.resize((60, 80), Image.LANCZOS).rotate(a, expand=True, resample=Image.BICUBIC); bg.alpha_composite(t, (x - t.width // 2, 64 - t.height // 2 + abs(a) // 3))
    save(bg, 'item')
if have('poster'): save(cover(src('poster'), 760, 760).convert('RGB'), 'poster')
else:
    bg = Image.new('RGBA', (760, 760)); g = tile(src('ground1') if have('ground1') else sp('tale/ground_village')).convert('RGBA'); [bg.paste(g, (x, y)) for x in (0, 512) for y in (0, 512)]
    z = [('zombies/mon_pumpkin_a', 110, 250, 130), ('raid/walk_zombie_normal', 250, 215, 120), ('raid/walk_zombie_cone', 650, 240, 130), ('raid/walk_zombie_bucket', 520, 210, 125), ('zombies/boss_mech', 385, 285, 210), ('raid/walk_zombie_normal', 80, 470, 150), ('raid/walk_zombie_bucket', 690, 480, 155), ('raid/walk_mob_meadow_squirrel', 660, 690, 150), ('raid/walk_zombie_cone', 90, 720, 165)]
    for n, x, y, w in sorted(z, key=lambda q: q[2]): im = sp(n); im = im.crop((0, 0, im.width // 4, im.height)) if 'walk' in n else im; im = im.crop(im.getbbox()); paste(bg, im, x, y, w, x < 380)
    a = sp('battle/fx_shockwave'); paste(bg, a, 385, 690, 470); paste(bg, sp('awaken/phoenix_a'), 560, 560, 190, True); paste(bg, sp('plants/cosmic_gatling'), 220, 560, 170, True); paste(bg, sp('plants/sprout'), 385, 700, 280); save(bg.convert('RGB'), 'poster')
