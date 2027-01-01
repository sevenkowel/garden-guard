# 从装好的图上量每一格的头顶和两脚间距（站立 = 100%）：python3 -W ignore scripts/kat/height.py [a g m l x gr …] → 四种剑都能量，不写就全量；打印「第几毫秒:头高/脚距」，* 是打中那格，超线的打 ✗；图存到 art-inbox/2027-01-01-kat/tmp/头高_*.jpg
#   头顶只认头发（深色、连成一片、在头的位置上），剑和手挡在前面也不会量错；头发尖不算，取头发宽度到 18 像素的那一行
import json, re, sys, numpy as np; from pathlib import Path; from PIL import Image, ImageDraw; from scipy import ndimage as nd
R = Path(__file__).resolve().parents[2]; D = json.loads(re.search(r'/\*D\*/(.*)/\*D\*/', (R / 'public/js/dun/kat-art.js').read_text(), re.S)[1])
def one(im, f):
    x, y, w, h = f['q']; px, py, pw, ph = f['p']; z = pw / w; a = np.asarray(im.crop((x, y, x + w, y + h))).astype(int); ox = -px / z; oy = -py / z; hx = ox + f['e'][0] / z; hy = oy + f['e'][1] / z
    bl = (a[..., 2] > 185) & (a[..., 0] < 110) & (a[..., 2] - a[..., 0] > 100) & (a[..., 3] > 200) & (abs(np.arange(h)[:, None] - hy) < 70) & (abs(np.arange(w)[None] - hx) < 90); hx = float(np.median(np.nonzero(bl)[1])) - 12 if bl.sum() > 24 else hx  # 头仰得厉害时骨架和画差得远：跟着那撮蓝头发找
    lum = a[..., :3].max(-1); hair = (a[..., 3] > 200) & (lum < 105) & (a[..., 2] - a[..., 0] < 25); x0 = int(max(0, hx - 34)); x1 = int(min(w, hx + 34)); c = hair[:, x0:x1].sum(1); top = None
    for r in range(int(max(0, hy - 60)), int(min(h, hy + 30))):
        if c[r] >= 18: top = r; break
    boot = (a[..., 3] > 200) & (a[..., 0] - a[..., 2] > 25) & (lum < 190); b = boot[int(max(0, h - 26 / 1)):]; al = a[..., 3] > 200
    lab, n = nd.label(nd.binary_opening(nd.binary_closing(boot & (np.arange(h)[:, None] > oy - 105), iterations=3), iterations=4)); mid = []  # 两只靴子的脚踝（鞋底往上 12～40 像素）中间，抬着脚跟的也量得准
    for q in range(1, n + 1):
        yy, xx = np.nonzero(lab == q); e = (yy < yy.max() - 12) & (yy > yy.max() - 40)
        if len(yy) > 350 and yy.max() > oy - 60 and ox - 115 < xx.mean() < ox + 175: mid.append(float(xx[e].mean()))
    mid.sort(); lo = oy; mid = [mid[0], mid[-1]] if len(mid) > 1 else mid
    return (oy - top) * z if top is not None else None, (mid[-1] - mid[0]) * z if len(mid) > 1 else None, top, hx, lo, mid
if __name__ == '__main__':
    st = one(Image.open(R / 'public/sprites/dun/kt_a.webp').convert('RGBA'), D['a']['f'][-1])[0]; print('站立头顶', round(st), '原图像素'); bads = 0
    for v in sys.argv[1:] or [v for v in D if v != 'b']:
        im = Image.open(R / f'public/sprites/dun/kt_{v}.webp').convert('RGBA'); F = D[v]['f']; M = [one(im, f) for f in F]; A = D[v].get('a'); rows = []; L0 = A[-1][0] if A else 1e9
        o = Image.new('RGB', (10 * 200, -(-len(F) // 10) * 330), (222, 228, 236)); d = ImageDraw.Draw(o)
        for i, (f, m) in enumerate(zip(F, M)):
            x, y, w, h = f['q']; c = im.crop((x, y, x + w, y + h)); z = f['p'][2] / w; ox = -f['p'][0] / z; oy = -f['p'][1] / z; X = i % 10 * 200; Y = i // 10 * 330; c = c.resize((int(w * z * .41), int(h * z * .41))); k = z * .41; o.paste(c, (int(X + 90 - ox * k), int(Y + 250 - oy * k)), c); t = m[2]
            for yy, col in ((oy, (90, 90, 90)), (oy - st / z, (0, 150, 60)), (oy - .92 * st / z, (230, 150, 0)), (t, (230, 0, 0))):
                if yy is not None: d.line((X + 40, Y + 250 + (yy - oy) * k, X + 150, Y + 250 + (yy - oy) * k), fill=col)
            for q in m[5]: d.line((X + 90 + (q - ox) * k, Y + 240, X + 90 + (q - ox) * k, Y + 262), fill=(0, 0, 255))
            hp = (m[0] or 0) / st * 100; fp = (m[1] or 0) / st * 100; last = f['at'] >= L0; hit = A and any(abs(f['at'] - q[1]) <= 6 for q in A); free = v[-1] in 'rx'; bad = not free and (m[0] is None or hp < (79.5 if last else 91.5) or fp > (55.5 if last else 45.5)); bads += bad
            d.text((X + 6, Y + 290), f'{f["at"]}ms  {hp:.0f}% / {fp:.0f}%', fill=(200, 0, 0) if bad else (0, 0, 0)); rows.append(f"{f['at']}{'*' if hit else ''}:{'量不到' if m[0] is None else f'{hp:.0f}'}/{fp:.0f}{'【✗】' if bad else ''}")
        print(v, '  '.join(rows)); o.save(R / f'art-inbox/2027-01-01-kat/tmp/头高_{v}.jpg', quality=88)
    print('都在规定里' if not bads else f'✗ {bads} 格超线')
