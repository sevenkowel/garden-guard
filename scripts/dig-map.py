# 青青世界「地图」那一页的图：三条底（天上、地面、地下）用方块贴图拼，12 枚地标徽章和大厅海报从任务单 46 切。
#   python3 scripts/dig-map.py    徽章和海报的原图在 art-inbox/2026-12-26-dig/（任务单 46 的 dig_marks、lobby_dig2）
import os, random
from PIL import Image, ImageDraw, ImageChops, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = [R + '/miniprogram/dig/img/', R + '/public/sprites/dig/']
T = Image.open(OUT[0] + 'tiles.png').convert('RGB'); t = lambda n, k=1.0, s=16: T.crop((n % 16 * 32, n // 16 * 32, n % 16 * 32 + 32, n // 16 * 32 + 32)).resize((s, s), Image.BOX).point(lambda v: min(255, int(v * k)))
def save(im, n, **k):
    for o in OUT: im.save(o + n, **k)
W, H, s = 480, 176, 16; rnd = random.Random(7); nx, ny = W // s, H // s
sky = Image.new('RGB', (W, H))
for y in range(H): sky.paste(tuple(int(a + (b - a) * (y // 8 * 8) / H) for a, b in zip((92, 176, 240), (178, 226, 250))), (0, y, W, y + 1))
for cx, cy, w in ((2, 1, 5), (12, 8, 4), (20, 2, 6), (26, 8, 3), (6, 8, 4)):
    for i in range(w): sky.paste((250, 253, 255), ((cx + i) * s, cy * s, (cx + i + 1) * s, (cy + 1) * s)); i in range(1, w - 1) and sky.paste((255, 255, 255), ((cx + i) * s, (cy - 1) * s, (cx + i + 1) * s, cy * s))
dirt = lambda k: t(2, k)
land = Image.new('RGB', (W, H), (178, 226, 250)); hill = [1 + (i in (3, 4, 5, 12, 13, 21, 22, 23, 24)) * -1 for i in range(nx)]
for x in range(nx):
    for y in range(max(0, hill[x]), ny): land.paste(t(1, 1.06) if y == hill[x] else dirt(.82 - .02 * y) if y < 8 else t(3, .72), (x * s, y * s))
deep = Image.new('RGB', (W, H))
for x in range(nx):
    for y in range(ny): r = rnd.random(); deep.paste(t(34 if r > .985 else 48 if r < .012 else 3, .95 if r > .985 or r < .012 else .42 - .012 * y).point(lambda v: v), (x * s, y * s))
deep = Image.merge('RGB', [c.point(lambda v, k=k: min(255, int(v * k))) for c, k in zip(deep.split(), (.92, .8, 1.3))])
# 三片新地图的底：海底、冰雪国、月亮上。任务单 53 的 dig_bands2 到了就切真的
def grad(a, b, st=8): im = Image.new('RGB', (W, H)); [im.paste(tuple(int(p + (q - p) * (y // st * st) / H) for p, q in zip(a, b)), (0, y, W, y + 1)) for y in range(H)]; return im
sea, snow, moon = grad((60, 178, 206), (18, 92, 140)), grad((112, 190, 246), (214, 238, 252)), grad((22, 20, 48), (62, 54, 104))
for x in range(nx):
    h = 9 + (x % 9 in (3, 4, 5)) * -1
    for y in range(h, ny): sea.paste(t(101, .86), (x * s, y * s)); snow.paste(t(113 if y > h else 112, 1), (x * s, y * s)); moon.paste(t(128, .74), (x * s, y * s))
    if x % 5 == 1:
        for y in range(rnd.randrange(5, 8), h): sea.paste(t(100, .8), (x * s, y * s))
    if x % 7 == 3: sea.paste(t(97, .85), (x * s, (h - 1) * s)); sea.paste(t(97, .85), (x * s, (h - 2) * s)); snow.paste(t(118, 1), (x * s, (h - 1) * s)); snow.paste(t(118, 1), (x * s, (h - 2) * s)); snow.paste(t(112, 1), (x * s, (h - 3) * s)); moon.paste(t(129, .8), (x * s, (h - 1) * s))
for i in range(46): x, y = rnd.randrange(W // 4) * 4, rnd.randrange(H // 5) * 4; moon.paste((236, 232, 255) if i % 3 else (255, 226, 130), (x, y, x + 4, y + 4))
AI = next((p for p in (R + '/art-inbox/', (os.environ.get('GG_MAIN') or os.path.dirname(os.popen(f'git -C "{R}" rev-parse --path-format=absolute --git-common-dir 2>/dev/null').read().strip())) + '/art-inbox/') if os.path.isdir(p)), '')  # 原图不进仓库，别的目录里跑时去主目录找（主目录在哪问 git，也可以用环境变量 GG_MAIN 指定）
SRC2 = AI + '2026-12-26-dig2/'
if os.path.exists(SRC2 + 'dig_bands2.png'):
    im = Image.open(SRC2 + 'dig_bands2.png').convert('RGB'); h = im.height / 3; g = im.width * H / W; sea, snow, moon = [im.crop((4, int(i * h + max(4, (h - g) / 2)), im.width - 4, int(i * h + min(h - 4, (h + g) / 2)))).resize((W, H), Image.LANCZOS) for i in range(3)]
# 天上、地上、地下三张整图（任务单 54）；页面里铺满，手机上看中间
SRC3 = AI + '2026-12-26-fill/'
full = lambda n, old: Image.open(f'{SRC3}mb_{n}.png').convert('RGB').resize((480, 270), Image.LANCZOS) if os.path.exists(f'{SRC3}mb_{n}.png') else old
sky, land, deep = full('sky', sky), full('land', land), full('deep', deep)
for n, im in (('sky', sky), ('land', land), ('deep', deep), ('sea', sea), ('snow', snow), ('moon', moon)): save(im.quantize(200, method=Image.MAXCOVERAGE), f'mb_{n}.png')
# 12 枚徽章（任务单 46 第 6 张，4 列 3 行，白底圆章）：从格子四角挖掉白底，切成 m_<地标>.png
#   新 12 枚（任务单 53 的 dig_marks2）没到时，m_* 是用方块清单画的小模型顶着，别删
SETS = [('tree dino volcano ship giant light city dragon wheel crystal mole temple', AI + '2026-12-26-dig/dig_marks.png'), ('coral whale atlan octo icefort mammoth aurora ski base palace crater ring', SRC2 + 'dig_marks2.png')]
for IDS, SRC in SETS:
    IDS = IDS.split()
    if not os.path.exists(SRC): continue
    im = Image.open(SRC).convert('RGB'); w, h = im.width / 4, im.height / 3
    for i, n in enumerate(IDS):
        c = im.crop((int(i % 4 * w), int(i // 4 * h), int(i % 4 * w + w), int(i // 4 * h + h))); m = c.copy(); a, b = c.size
        for q in ((0, 0), (a - 1, 0), (0, b - 1), (a - 1, b - 1)): ImageDraw.floodfill(m, q, (255, 0, 255), thresh=70)
        A = Image.eval(ImageChops.difference(m, Image.new('RGB', m.size, (255, 0, 255))).convert('L'), lambda v: 255 if v else 0).filter(ImageFilter.MinFilter(3)); x0, y0, x1, y1 = A.getbbox(); k = max(x1 - x0, y1 - y0); o = Image.new('RGBA', (k, k)); c.putalpha(A); o.paste(c.crop((x0, y0, x1, y1)), ((k - x1 + x0) // 2, (k - y1 + y0) // 2))
        save(o.resize((144, 144), Image.LANCZOS).quantize(128), f'm_{n}.png', optimize=True)
# 大厅海报（第 7 张）
P = AI + '2026-12-26-dig/lobby_dig2.png'
if os.path.exists(P): Image.open(P).convert('RGB').resize((760, 760), Image.LANCZOS).save(R + '/public/sprites/lobby/dig.webp', quality=84, method=6)
print(sum(os.path.getsize(OUT[0] + f) for f in os.listdir(OUT[0])) // 1024, 'KB')
