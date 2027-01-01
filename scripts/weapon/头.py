# 每张整张画的姿势里头的正中在哪儿（头顶称号、胸前勋章跟着它走）：python3 scripts/weapon/头.py [种类…] → scripts/weapon/头.json，再画一张 out/看头_<种类>.jpg 用眼睛查；认错的写进 FIX
import sys, json; from pathlib import Path; import numpy as np; from PIL import Image, ImageDraw; from scipy import ndimage as nd
R = Path(__file__).resolve().parents[2]; A = R / 'public/_mock/武器重做/成品'; O = R / 'art-inbox/2026-12-31-weapon/tmp/看'; O.mkdir(parents=True, exist_ok=True)
CL = {'kat': 's', 'grt': 's', 'mac': 's', 'lit': 's', 'glv': 'f', 'arm': 'f', 'ton': 'f', 'ton2': 'f', 'claw': 'f', 'claw2': 'f', 'rev': 'g', 'rfl': 'g', 'can': 'g', 'xbo': 'g'}
FIX = json.loads((Path(__file__).parent / '头改.json').read_text()) if (Path(__file__).parent / '头改.json').exists() else {}
J = Path(__file__).parent / '头.json'; out = json.loads(J.read_text()) if J.exists() else {}
D = json.loads((A / '数据.json').read_text())['种类']
for k in [a for a in sys.argv[1:] if a in CL] or CL:
    H = {}; ims = []
    for n in sorted(D[k]['姿势']):
        im = Image.open(A / f'人/{k}_{n}.webp').convert('RGBA'); a = np.array(im).astype(int); r, g, b, al = (a[..., i] for i in range(4)); on = al > 200
        sk = on & (r > 185) & (g > 110) & (g < 215) & (b > 70) & (b < 180) & (r - b > 45)
        hr = {'s': on & (a[..., :3].max(-1) < 75) & (abs(r - b) < 25), 'f': on & (r > 60) & (r < 200) & (g < r * .55) & (b < r * .5) & (g > r * .2), 'g': on & (r > 45) & (r < 165) & (g < r * .75) & (b < r * .66) & (g > r * .4)}[CL[k]]
        if CL[k] == 's': hr = hr | (on & (r < 110) & (g > 110) & (b > 185))
        f = lambda m, s: nd.uniform_filter(m.astype(float), s); S = np.sqrt(np.clip(f(hr, 74), 0, .55) * np.clip(f(sk, 46), 0, .3)); lie = n in ('s4', 's5'); yy, xx = np.mgrid[0:im.height, 0:im.width]
        S = S * (np.clip(1.35 - xx / im.width, .3, 1.2) if lie else np.clip(1.4 - yy / im.height * 1.3, .15, 1.3)); y, x = np.unravel_index(S.argmax(), S.shape); H[n] = FIX.get(f'{k}_{n}') or [int(x), int(y)]; ims.append((n, im))
    out[k] = H; W = 10; w = Image.new('RGB', (W * 180, (len(ims) + W - 1) // W * 190), (110, 118, 126)); d = ImageDraw.Draw(w)
    for i, (n, im) in enumerate(ims):
        s = min(176 / im.width, 176 / im.height); q = im.resize((int(im.width * s), int(im.height * s))); X, Y = i % W * 180, i // W * 190; w.paste(q, (X, Y + 12), q); x, y = H[n]; d.ellipse((X + x * s - 4, Y + 12 + y * s - 4, X + x * s + 4, Y + 12 + y * s + 4), fill='lime', outline='black'); d.text((X + 2, Y), f'{n} {x},{y}', fill='white')
    w.save(O / f'头_{k}.jpg', quality=85); print(k)
J.write_text(json.dumps(out, separators=(',', ':')))
