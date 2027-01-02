# 新被动在战斗里的画面（2027-01-02，TAI-113）：原图 art-inbox/2027-01-02-被动/特效/<代号>/*.png（一排几格，512 高），缩成游戏里用的 public/sprites/dun/fxp_<名字>.webp
#   python3 -W ignore scripts/ship-dunpas2.py [名字…]   不写就全部；几格、多宽写在 pas-view.js 的 FX
#   缩多大：游戏里画 w 宽、手机最多 2.2 倍左右，所以一格留 w × 2.2 个点
import sys, glob, os, json
from PIL import Image
SRC = 'art-inbox/2027-01-02-被动/特效'; OUT = 'public/sprites/dun'
# 名字: (几格, 游戏里一格画多宽)
W = dict(wave=(4, 150), crit=(4, 240), scar=(5, 104), scarhit=(4, 184), rage=(4, 130), leech2=(3, 236), leechin=(4, 82), swordhit=(4, 130), iron=(4, 130), crack=(5, 104), crackhit=(4, 158), bump=(4, 200), standup=(4, 470), standgnd=(4, 620), rocks=(8, 44), godsilk=(6, 46), blast=(4, 180), blast2=(4, 190), pins=(4, 140),
         ball=(2, 62), ballhit=(4, 98), pierce=(4, 300), shield=(8, 92), shieldhit=(4, 210), bull=(3, 60), bullhit=(4, 158), missile=(2, 58), smoke=(4, 30), boom=(4, 140), gunsfire=(4, 78), elfire=(2, 108), elice=(2, 108), ellight=(2, 108), eldark2=(2, 108))
want = sys.argv[1:]; total = 0
for p in sorted(glob.glob(f'{SRC}/*/*.png')):
    n = os.path.basename(p)[:-4]
    if n.startswith('god_') or n in ('guns', 'gunsb'): continue # 拼在一起的，在下面
    if n in ('sword1', 'stand', 'leech', 'eldark'): continue # 不用了的：身后的剑换成六把真剑的虚影（ship-dunblades.py），另外三张重画过、换了名字
    if n not in W: print('不认识', p); continue
    if want and n not in want: continue
    k, w = W[n]; im = Image.open(p).convert('RGBA'); cw = im.width / k; z = min(1, w * 2.2 / cw); nw = round(cw * z); im = im.convert('RGBa').resize((nw * k, round(im.height * z)), Image.LANCZOS).convert('RGBA')
    out = f'{OUT}/fxp_{n}.webp'; im.save(out, quality=86, alpha_quality=92, method=4); s = os.path.getsize(out); total += s; print(n, im.size, f'{s / 1024:.0f} KB')
# 武神（十八格）：每格裁掉空白，一排一排摆成一张；大炮：近处、远处两套零件上下摞成一张。位置写进 pas-art.js
def save(im, n):
    global total; out = f'{OUT}/fxp_{n}.webp'; im.save(out, quality=88, alpha_quality=94, method=4); s = os.path.getsize(out); total += s; print(n, im.size, f'{s / 1024:.0f} KB')
if os.path.exists(f'{SRC}/wargod/god_idle.png') and os.path.exists(f'{SRC}/arsenal/guns.json') and (not want or 'god' in want or 'guns' in want):
    Z = 540 / 960; N = dict(idle=2, p1=2, p2=2, up=2, kick=2, slam=2, out=3); N['in'] = 3; cells = []
    for k, n in N.items():
        im = Image.open(f'{SRC}/wargod/god_{k}.png').convert('RGBA'); cw = im.width // n
        for i in range(n):
            q = im.crop((i * cw, 0, i * cw + cw, 960)).convert('RGBa').resize((round(cw * Z), 540), Image.LANCZOS).convert('RGBA'); b = q.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox(); cells.append((k, i, q.crop(b), b[0], b[1]))
    cells.sort(key=lambda q: -q[2].height); X = Y = H = 0; at = {k: [0] * n for k, n in N.items()}; put = []
    for k, i, q, ox, oy in cells:
        if X + q.width > 2000: X = 0; Y += H + 4; H = 0
        put.append((q, X, Y)); at[k][i] = [X, Y, q.width, q.height, ox, oy]; X += q.width + 4; H = max(H, q.height)
    A = Image.new('RGBA', (2000, Y + H))
    for q, x, y in put: A.paste(q, (x, y))
    save(A, 'god'); E = {k: [[[round(x * Z), round(y * Z)] for x, y in l if abs(x - 450) < 170] for l in v] for k, v in json.load(open(f'{SRC}/wargod/godedge.json')).items()}; a, b = (Image.open(f'{SRC}/arsenal/{n}.png').convert('RGBA') for n in ('guns', 'gunsb')); G = Image.new('RGBA', (a.width, a.height * 2)); G.paste(a, (0, 0)); G.paste(b, (0, a.height)); 
    if not want or 'guns' in want: save(G, 'guns')
    open('public/js/dun/pas-art.js', 'w').write('// 自动生成（scripts/ship-dunpas2.py），别手改。武神每一格在图上的 [x, y, 宽, 高, 离格子左边, 离格子上边]（一格 576×540）；大炮每个零件的框 r、两个关节 j，FAR 是远处那套在下面多少\n'
        + 'export const GODA = ' + json.dumps(at, separators=(',', ':')) + ';\nexport const GUNA = ' + json.dumps(json.load(open(f'{SRC}/arsenal/guns.json')), separators=(',', ':')) + f'; export const FAR = {a.height};' + ' /* 武神身体的边：金光丝从这些点冒 */ export const GODE = ' + json.dumps(E, separators=(',', ':')) + ';\n')
print(f'一共 {total / 1024:.0f} KB')
