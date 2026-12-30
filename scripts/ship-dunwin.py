#!/usr/bin/env python3
# 雾海传说结算画面的人（12-30）：把画好、定稿的通关 / 没打赢动作，按「职业 × 输赢 × 枪大不大」拆成 7 张大图，一趟只下用得到的那一张
#   python3 -W ignore scripts/ship-dunwin.py          约 40 秒。原图、位置表在 art-inbox/2026-12-30-result/（动作是定稿，这里只搬不改）
#   出：public/sprites/dun/rs_<套>.webp（600 高，平板、电脑）、rs_<套>s.webp（400 高，手机）、rs_<套>w.webp（哪儿的布会飘，慢手机不下）
#       public/js/dun/win-data.js（别手改）
import base64, json, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = f'{R}/art-inbox/2026-12-30-result/'; O = f'{R}/public/sprites/dun/'
J = json.load(open(A + 'data.json')); W1, S1, D2, S2 = J['DATA'], J['SEQ']['b'], J['D2'], J['S2']; c8 = lambda n: -(-n // 8) + 1
SRC = {k: Image.open(A + n + '.webp').convert('RGBA') for k, n in dict(S='sword_win', s='sword_lose', g='gun', f='fist').items()}
uses = lambda s, *p: list(dict.fromkeys(q[0] for n in p for q in s.get(n) or [] if q[0] != 'idle'))
def rects(k, frames, idle):  # [(名字, 原图里的框)]
    F = W1['F'] if k == 'S' else D2[k]['F']; l = [(f, F[f]) for f in frames]; I = W1['I']['b'] if k == 'S' else D2[k].get('I')
    if idle and k == 'S': l += [(f'{n[0]}{i}', q) for n in ('cape', 'rib', 'body', 'eye') for i, q in enumerate(I[n])]
    if idle and k in 'gf': l += [(f'L{i}', q) for i, q in enumerate(I['lay'])] + [(f'e{i}', q) for i, q in enumerate(I['eye'])] + [('B', I['body'])]
    return l
SETS = {'s1': ('S', uses(S1, 'main', 'gest', 'react'), 1), 's0': ('s', uses(S2['s'], 'lose'), 0), 'g1': ('g', uses(S2['g'], 'main', 'gest', 'react'), 1), 'g2': ('g', uses(S2['gb'], 'main', 'gest', 'react'), 1), 'g0': ('g', uses(S2['g'], 'lose'), 0), 'f1': ('f', uses(S2['f'], 'main', 'gest', 'react'), 1), 'f0': ('f', uses(S2['f'], 'lose'), 0)}
def shelf(l, wmax, al, gap):  # 一排一排往下放，位置都是 al 的倍数（400 高的那张正好也是整数）
    up = lambda v: -(-v // al) * al; P = {}; x = y = h = X = 0
    for n, w, t in sorted(l, key=lambda q: -q[2]):
        if x + w > wmax: x = 0; y += h; h = 0
        P[n] = [x, y]; x += up(w + gap); h = max(h, up(t + gap)); X = max(X, x)
    return P, up(X), y + h
def pm(im): a = np.asarray(im).astype(np.float32); a[..., :3] *= a[..., 3:] / 255; return a
def unpm(a): q = a.copy(); q[..., :3] = q[..., :3] * 255 / np.maximum(q[..., 3:], 1e-3); return Image.fromarray(np.clip(q + .5, 0, 255).astype(np.uint8), 'RGBA')
def one(s):
    k, fr, idle = SETS[s]; l = rects(k, fr, idle); best = None
    for wm in range(1500, 4001, 120):
        q = shelf([(n, r['w'], r['h']) for n, r in l], wm, 3, 3)
        if q[1] <= 4095 and q[2] <= 4095 and (not best or q[1] * q[2] < best[1] * best[2]): best = q
    P, w, h = best; big = np.zeros((h, w, 4), np.float32)
    for n, r in l: x, y = P[n]; big[y:y + r['h'], x:x + r['w']] = pm(SRC[k].crop((r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h'])))
    unpm(big).save(f'{O}rs_{s}.webp', quality=88, method=6); ch = [np.asarray(Image.fromarray(big[..., i]).resize((w * 2 // 3, h * 2 // 3), Image.LANCZOS, reducing_gap=None)) for i in range(4)]; sm = np.clip(np.dstack(ch), 0, 255); sm[..., :3] = np.minimum(sm[..., :3], sm[..., 3:]); unpm(sm).save(f'{O}rs_{s}s.webp', quality=88, method=6)
    F = W1['F'] if k == 'S' else D2[k]['F']; ws = []  # 会飘的地方：红一条布、绿一条布；站定时两张画之间的位移也存这里
    for n, r in l:
        if n in F and (r.get('cw') or r.get('w1') or r.get('w2')): ws.append((n, c8(r['w']), c8(r['h']), [r.get('cw') or r.get('w1'), r.get('w2')]))
    if k == 'S':
        for n, v in [('fb', [W1['I']['b']['fb']])] + [(q, W1['I']['b'][q]) for q in ('fc', 'fr')]:
            for i, two in enumerate(v):
                for j, g in enumerate(two): a = np.frombuffer(base64.b64decode(g['d']), np.int8).reshape(g['h'], g['w'], 2).astype(np.int16) + 128; ws.append((f'{n}{i}{j}', g['w'], g['h'], a))
    WP, w, h = shelf([(n, a, b) for n, a, b, _ in ws], 640, 1, 0); m = np.zeros((h, w, 3), np.uint8)
    for n, a, b, v in ws:
        x, y = WP[n]
        for i in range(2):
            q = v[..., i] if isinstance(v, np.ndarray) else np.frombuffer(base64.b64decode(v[i]), np.uint8).reshape(b, a) if v[i] else 0
            m[y:y + b, x:x + a, i] = q
    Image.fromarray(m).save(f'{O}rs_{s}w.webp', lossless=True, quality=100, method=6)
    kb = lambda t: os.path.getsize(f'{O}rs_{s}{t}.webp') // 1024; print(s, len(l), '格', big.shape[1::-1], f'大 {kb("")}KB 小 {kb("s")}KB 飘 {kb("w")}KB', flush=True); return s, {'k': k, 'P': P, 'W': WP}
def slim(o):  # 去掉搬进图里的长数据、原来的位置；小数留一位
    if isinstance(o, dict): return {k: slim(v) for k, v in o.items() if k not in ('cw', 'w1', 'w2', 'd', 'x', 'y') or (k in 'xy' and 'sp' not in o and 'w' not in o)}
    if isinstance(o, list): return [slim(v) for v in o]
    return round(o, 1) if isinstance(o, float) and abs(o) > 3 else round(o, 4) if isinstance(o, float) else o
if __name__ == '__main__':
    with ThreadPoolExecutor(4) as ex: sets = dict(ex.map(one, SETS))
    F = {'S': {n: W1['F'][n] for n in SETS['s1'][1]}, **{k: D2[k]['F'] for k in 'gfs'}}; I = {'S': W1['I']['b'], 'g': D2['g']['I'], 'f': D2['f']['I']}
    for k in F: F[k] = {n: {**slim({a: b for a, b in q.items() if a not in ('x', 'y')}), **({'c1': 1} if q.get('cw') or q.get('w1') else {}), **({'c2w': 1} if q.get('w2') else {})} for n, q in F[k].items()}
    # 站定那几块的 x y 是图里的老位置，去掉；位移表的 x y 是格子位置，要留
    def keepxy(o): return [{k: v for k, v in q.items() if k != 'd'} for q in o]
    i0 = I['S']; IS = slim({k: v for k, v in i0.items() if k not in ('fc', 'fr', 'fb')}); IS['fb'] = keepxy(i0['fb']); IS['fc'] = [keepxy(q) for q in i0['fc']]; IS['fr'] = [keepxy(q) for q in i0['fr']]
    out = {'H': 600, 'SETS': sets, 'F': F, 'I': {'S': IS, 'g': slim(I['g']), 'f': slim(I['f'])}, 'SEQ': S1, 'S2': S2, 'FX1': J['FXQ'], 'FX2': D2['fx'], 'M': {k: [D2[k]['mw'], D2[k]['mh']] for k in 'gfs'}}
    js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')); open(f'{R}/public/js/dun/win-data.js', 'w').write('// 自动生成（scripts/ship-dunwin.py），别手改。结算画面的人：每一格在大图哪儿、手和武器在哪儿、先后和快慢\n' + '\n'.join(f'export const {k} = {js(v)};' for k, v in out.items()) + '\n'); print('win-data.js', os.path.getsize(f'{R}/public/js/dun/win-data.js') // 1024, 'KB')
    for n, q in (('sword', 'fx_sword'), ('two', 'fx2')): Image.open(A + q + '.webp').convert('RGBA').save(f'{O}rs_fx_{n}.webp', quality=82, method=6)
    g = ['SSS', 'SS', 'S', 'A', 'B', 'C']; ims = [Image.open(f'{A}grade/{n}.webp').convert('RGBA') for n in g]; print('字', {n: i.size for n, i in zip(g, ims)})
    for n, i in zip(g, ims): i.save(f'{O}rs_gr_{n.lower()}.webp', quality=88, method=6)
