#!/usr/bin/env python3
"""登录门口「花园开门了」的图和应用图标（12-30，TAI-67）：python3 -W ignore scripts/ship-login.py
   门口：sprites/login/door_tall|door_wide|boy.webp（主角自带脚下的影子）+ door.woff2（只有门口用到的几十个字，完整字体 870KB 没到之前先用它）
   早上那张没有后缀；白天、傍晚、夜里是 door_<时间>_tall|wide、boy_<时间>（原图 art-inbox/2026-12-30-login-time/final/，只出这几张写 times）。门、花拱、房子的位置要和早上那张一样，手才贴得住门板
   图标：icon-192|icon-512|apple-touch-icon.png、icon-maskable-512.png（四周多留一圈，裁成圆也切不到帽子）、icon.svg（只给还开着旧版页面的设备）、小程序资料里的头像
   换主角图：脚要踩在图的最底下、左手掌贴着左边；门的位置在 public/door.css 开头（--gx 手、--gf 脚、--gh 多高）
   装了 imagequant（pip install imagequant）图标会小一半，没装也能跑"""
import base64, io, pathlib, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter
R = pathlib.Path(__file__).resolve().parent.parent; A = R / 'art-inbox/2026-12-30-login'; OUT = R / 'public/sprites/login'; OUT.mkdir(parents=True, exist_ok=True)

# ---------- 门口 ----------
def door():
    for k, src in (('tall', 'bg_a_tall'), ('wide', 'bg_a_wide')): (OUT / f'door_{k}.webp').write_bytes((A / f'final/{src}.webp').read_bytes())
    boy(A / 'final/ha.webp', 'boy.webp')
    text = '小园丁习惯打卡花园开门啦正在连接家里的数据进入密钥没加载出来再试一次先不去了谁…？0123456789/'
    subprocess.run([sys.executable, '-m', 'fontTools.subset', str(R / 'public/fonts/kuaile2.woff2'), f'--text={text}', '--flavor=woff2', f'--output-file={OUT / "door.woff2"}'], check=True)

# ---------- 白天、傍晚、夜里 ----------
B = R / 'art-inbox/2026-12-30-login-time/final'
def boy(src, out):
    """小园丁垫上脚下的影子"""
    im = Image.open(src).convert('RGBA'); w, h = im.size; pad = round(h * .035)
    cv = Image.new('RGBA', (w, h + pad), (0, 0, 0, 0)); sh = Image.new('L', cv.size, 0)
    ImageDraw.Draw(sh).ellipse((w * .16, h * .965, w * .84, h + pad - 4), fill=120); sh = sh.filter(ImageFilter.GaussianBlur(7))
    cv.paste((24, 34, 12, 255), mask=sh); cv.alpha_composite(im); cv.save(OUT / out, quality=88, method=6, alpha_quality=95); print(out, cv.size, (OUT / out).stat().st_size // 1024, 'KB')
def times():
    for t in ('day', 'dusk', 'night'):
        for k, size in (('tall', (941, 1672)), ('wide', (1672, 941))):
            n = f'{t}2_{k}' if (t, k) == ('dusk', 'wide') else f'{t}_{k}'  # 傍晚横的是第二版：去掉门右边那盏灯，会被小园丁的帽子挡得只剩铁钩
            f = OUT / f'door_{n}.webp'; im = Image.open(B / f'{n}.png').convert('RGB')
            if im.size != size: im = im.resize(size, Image.LANCZOS)
            im.save(f, quality=78, method=6); print(f.name, f.stat().st_size // 1024, 'KB')
        if t != 'day' and (B / f'boy_{t}.png').exists(): boy(B / f'boy_{t}.png', f'boy_{t}.webp')  # 白天和早上用同一张小园丁

# ---------- 图标 ----------
def png(im, f, colors=256):
    b = io.BytesIO()
    try:
        import imagequant; im = imagequant.quantize_pil_image(im.convert('RGBA'), dithering_level=1.0, max_colors=colors, min_quality=0, max_quality=100)
    except ImportError: im = im.convert('RGB')
    im.save(b, 'PNG', optimize=True); (R / f).write_bytes(b.getvalue()); print(f, len(b.getvalue()) // 1024, 'KB')
def safe(im, k=.78):
    """四周多留一圈：人缩小、脚下贴底，天空照原图左边那一列的颜色往外铺（接缝看不出来）"""
    n = im.width; m = round(n * k); top = n - m; s = im.resize((m, m), Image.LANCZOS); col = s.crop((0, 0, 1, m)); cv = Image.new('RGB', (n, n), col.getpixel((0, 0)))
    cv.paste(col.resize((n, m)), (0, top)); fade = Image.new('L', (m, m), 255); d = ImageDraw.Draw(fade); e = 24
    for i in range(e): d.line((i, 0, i, m), fill=round(255 * i / e)); d.line((m - 1 - i, 0, m - 1 - i, m), fill=round(255 * i / e))
    for i in range(e): d.line((0, i, m, i), fill=round(255 * i / e))
    cv.paste(s, ((n - m) // 2, top), fade); return cv
def icons():
    im = Image.open(A / 'final/icon_a.png').convert('RGB'); at = lambda x, n: x.resize((n, n), Image.LANCZOS)
    png(at(im, 512), 'public/icon-512.png'); png(at(im, 192), 'public/icon-192.png'); png(at(im, 180), 'public/apple-touch-icon.png'); png(at(safe(im), 512), 'public/icon-maskable-512.png')
    b = io.BytesIO(); at(im, 256).save(b, 'WEBP', quality=88, method=6)
    (R / 'public/icon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><image width="256" height="256" href="data:image/webp;base64,%s"/></svg>\n' % base64.b64encode(b.getvalue()).decode())
    for n in (512, 144): at(im, n).save(R / f'小程序资料/小程序头像-{n}.png', optimize=True)
if 'times' in sys.argv: times()
else: door(); times(); icons()
