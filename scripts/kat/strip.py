# 不开浏览器先看一眼装进去的图顺不顺：python3 -W ignore scripts/kat/strip.py a|g|m|l|r|gr|x|gx… → tmp/连看_<版>.jpg（每 1/30 秒一格，脚底一条线，黑影在底下）
import json, re, sys; from pathlib import Path; from PIL import Image, ImageDraw
R = Path(__file__).resolve().parents[2]; D = json.loads(re.search(r'/\*D\*/(.*)/\*D\*/', (R / 'public/js/dun/kat-art.js').read_text()).group(1)); v = sys.argv[1]; d = D[v]; S = Image.open(R / f'public/sprites/dun/kt_{v}.webp').convert('RGBA'); f = d['f']; end = d.get('end', 1200) if v[-1] != 'x' else 33 * len(f) - 33; K = .42; W, H = 260, 190; T = list(range(0, end + 1, 33)); C = 8; n = -(-len(T) // C); o = Image.new('RGB', (W * C, n * H * 2), (214, 222, 232)); g = ImageDraw.Draw(o)
for j, t in enumerate(T):
    if v[-1] == 'r': q = f[(t // 100) % 6]
    elif v[-1] == 'x':
        if j >= len(f): break
        q = f[j]
    else:
        i = 0
        while i < len(f) - 2 and t >= (f[i]['at'] + f[i + 1]['at']) / 2: i += 1
        q = f[i]
    x, y, w, h = q['q']; p = q['p']; im = S.crop((x, y, x + w, y + h)).resize((max(1, round(p[2] * K)), max(1, round(p[3] * K))), Image.LANCZOS); X, Y = j % C * W + 120, j // C * H * 2 + 175; o.paste(im, (round(X + p[0] * K), round(Y + p[1] * K)), im); sh = Image.new('RGB', im.size, (20, 24, 34)); o.paste(sh, (round(X + p[0] * K), round(Y + H + p[1] * K)), im); [g.line((X - 110, y0, X + 130, y0), fill=(150, 160, 176)) for y0 in (Y, Y + H)]; g.text((X - 114, Y - 170), str(t), fill=(90, 90, 110))
o.save(R / f'art-inbox/2027-01-01-kat/tmp/连看_{v}.jpg', quality=90); print(o.size)
