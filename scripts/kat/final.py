# 交稿对比图：python3 scripts/kat/final.py → art-inbox/2027-01-01-kat/交/对比_雪山|森林.jpg（甲、乙、格斗家每 1/30 秒一格，红框是打中那一格；有参考录像就排在最上面，只在本机看，不提交）
import json, sys, os; from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(__file__)); from sheet import grab
D = 'art-inbox/2027-01-01-kat/'; os.makedirs(D + '交', exist_ok=True); REF = os.environ.get('REF', ''); C = 12; CW = 260; F = lambda s: ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', s)
BOX = (360, 150, 800, 620)
def one(n, r, box=BOX):
    M = json.load(open(f'{D}rec/{n}.json')); st = [i for i in range(1, len(M)) if M[i][3] == 'a1' and M[i - 1][3] != 'a1']; s = st[min(r, len(st) - 1)]; e = s
    while e < len(M) - 1 and (M[e][3] or '')[:1] == 'a': e += 1
    k = (e - s) // 2 + 5; l = grab(f'{D}rec/{n}.mp4', s / 60 - 1 / 30, k, 2, box); o = []
    for j, im in enumerate(l): i = s - 2 + j * 2; o.append((im, (M[i][3] or '站着') if 0 <= i < len(M) else '', any(M[q + 1][1] > M[q][1] for q in range(max(0, i - 1), min(len(M) - 1, i + 1)))))
    return o
def block(t, l, cw=CW):
    ch = round(l[0][0].height * cw / l[0][0].width); o = Image.new('RGB', (C * cw, 54 + -(-len(l) // C) * ch), (24, 28, 40)); d = ImageDraw.Draw(o); d.text((14, 9), t, font=F(32), fill=(255, 243, 207))
    for j, (im, a, hit) in enumerate(l):
        x, y = j % C * cw, 54 + j // C * ch; o.paste(im.resize((cw, ch), Image.LANCZOS), (x, y)); d.text((x + 6, y + ch - 26), f'{j * 33} 毫秒 {a}', font=F(17), fill=(255, 255, 255), stroke_width=3, stroke_fill=(20, 20, 30))
        if hit: d.rectangle((x + 1, y + 1, x + cw - 2, y + ch - 2), outline=(255, 60, 60), width=5)
    return o
for nm, k in (('雪山', '雪'), ('森林', '林')):
    b = []
    if os.path.exists(REF): b.append(block('参考录像的太刀（只在本机看）', [(q, '', 0) for q in grab(REF, 4.0, 24, 1, (230, 225, 330, 256))]))
    b += [block('甲「利落」', one(f'z_a_{k}', 1)), block('乙「大开大合」', one(f'z_b_{k}', 1)), block('格斗家拳套（雪山）', one('z_拳_雪', 1))]
    o = Image.new('RGB', (C * CW, sum(q.height for q in b)));  y = 0
    for q in b: o.paste(q, (0, y)); y += q.height
    o.save(f'{D}交/对比_{nm}.jpg', quality=87); print(nm, o.size)
