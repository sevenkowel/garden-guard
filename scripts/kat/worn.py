# 装进游戏的那张图，套上真家伙一格一格排开看（不开浏览器）：python3 -W ignore scripts/kat/worn.py <版> [款，如 b] [格,格] → tmp/真_<版>_<款>.jpg
#   看：手握在柄上、手指盖在柄前、不穿模、脸露着。四种剑、跑、跳挨打闪身都能看
import json, re, sys; sys.path.insert(0, 'scripts/kat'); from pathlib import Path; from PIL import Image, ImageDraw; from take import wear
R = Path(__file__).resolve().parents[2]; D = json.loads(re.search(r'/\*D\*/(.*)/\*D\*/', (R / 'public/js/dun/kat-art.js').read_text()).group(1)); v = sys.argv[1]; reg = sys.argv[2] if len(sys.argv) > 2 else 'b'; ids = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else None
wp = {'a': 'kat', 'r': 'kat', 'x': 'kat', 'g': 'grt', 'm': 'mac', 'l': 'lit'}[v[0]]; S = Image.open(R / f'public/sprites/dun/kt_{v}.webp').convert('RGBA'); f = D[v]['f']; W, H, X, Y = 860, 640, 400, 520; L = []
for i, q in enumerate(f):
    if ids and i not in ids: continue
    def lay(b, p): c = S.crop((b[0], b[1], b[0] + b[2], b[1] + b[3])).resize((max(1, round(p[2])), max(1, round(p[3]))), Image.LANCZOS); o = Image.new('RGBA', (W, H)); o.alpha_composite(c, (round(X + p[0]), round(Y + p[1]))); return o
    body = lay(q['q'], q['p']); ov = None if q.get('b') else lay(q['h'][:4], q['h'][4:]) if 'h' in q else Image.new('RGBA', (W, H)); at = lambda p: (X + p[0], Y + p[1]); im, s = wear(body, ov, at(q['n']), at(q['t']), wp, .74, reg, None if q.get('c') is None else q['c'] * .74); d = ImageDraw.Draw(im); d.text((10, 8), f"{i}  {q['at']}ms  x{s:.2f}", fill=(160, 0, 0)); L.append(im)
C = 5 if not ids else 3; k = .46 if not ids else .75; w, h = round(W * k), round(H * k); o = Image.new('RGB', (w * C, h * -(-len(L) // C)), (176, 196, 182))
for j, im in enumerate(L): c = im.resize((w, h), Image.LANCZOS); o.paste(c, (j % C * w, j // C * h), c)
o.save(R / f'art-inbox/2027-01-01-kat/tmp/真_{v}_{reg}.jpg', quality=90); print(o.size)
