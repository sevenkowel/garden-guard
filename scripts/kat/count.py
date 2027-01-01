# 数拳头：装进游戏的图套上真家伙，每一格只放大上半身排开，一张看一版，每格最多两只拳头：python3 -W ignore scripts/kat/count.py g [款] → tmp/数_<版>_<第几页>.jpg
#   自动查不了（光着的肩膀、胳膊肘和拳头一个颜色），只能人眼过；空手图最容易多画一只（2027-01-01 巨剑 116 毫秒就是）
import json, re, sys; sys.path.insert(0, 'scripts/kat'); from pathlib import Path; from PIL import Image, ImageDraw; from take import wear
R = Path(__file__).resolve().parents[2]; D = json.loads(re.search(r'/\*D\*/(.*)/\*D\*/', (R / 'public/js/dun/kat-art.js').read_text()).group(1)); v = sys.argv[1]; reg = sys.argv[2] if len(sys.argv) > 2 else 'b'
wp = dict(a='kat', r='kat', x='kat', g='grt', m='mac', l='lit')[v[0]]; S = Image.open(R / f'public/sprites/dun/kt_{v}.webp').convert('RGBA'); W, H, X, Y = 1100, 900, 550, 700; C, N, B = 6, 12, 330; L = []
for i, q in enumerate(D[v]['f']):
    def lay(b, p): c = S.crop((b[0], b[1], b[0] + b[2], b[1] + b[3])).resize((max(1, round(p[2])), max(1, round(p[3]))), Image.LANCZOS); o = Image.new('RGBA', (W, H)); o.alpha_composite(c, (round(X + p[0]), round(Y + p[1]))); return o
    ov = None if q.get('b') else lay(q['h'][:4], q['h'][4:]) if 'h' in q else Image.new('RGBA', (W, H)); at = lambda p: (X + p[0], Y + p[1]); im, _ = wear(lay(q['q'], q['p']), ov, at(q['n']), at(q['t']), wp, .74, reg, None if q.get('c') is None else q['c'] * .74)
    cx, cy = (at(q['e'])[0] + at(q['n'])[0]) / 2, at(q['e'])[1] + 65; c = im.crop((round(cx - 125), round(cy - 125), round(cx + 125), round(cy + 125))).resize((B, B), Image.LANCZOS); g = Image.new('RGB', (B, B), (150, 176, 150)); g.paste(c, (0, 0), c); ImageDraw.Draw(g).text((6, 4), f"{i}  {q['at']}ms", fill=(170, 0, 0)); L.append(g)
for p in range(-(-len(L) // N)):
    l = L[p * N:p * N + N]; o = Image.new('RGB', (C * (B + 4), -(-len(l) // C) * (B + 4))); [o.paste(g, (j % C * (B + 4), j // C * (B + 4))) for j, g in enumerate(l)]; o.save(R / f'art-inbox/2027-01-01-kat/tmp/数_{v}_{p}.jpg', quality=92)
print(v, len(L), '格', p + 1, '页')
