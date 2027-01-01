# 只换表情（2027-01-01）：把另一张画里的脸那一小块对齐、羽化贴过来，别的一个点都不动。原图留在 old/<哪张>_平脸.png
#   python3 -W ignore scripts/kat/face.py a_3=3:0,1,2+2:3,4,5 … 从 out/版/脸_<哪张>_<第几版>.png（Codex 照原图只改脸画的）贴：第 0 1 2 格用第 3 版，3 4 5 格用第 2 版，没写的不动
#   python3 -W ignore scripts/kat/face.py g_1=@g_0_4.3:0,1+@g_2_4.2:2 借别的图的脸：第 0 1 格用 out/版/g_0_4.png 第 3 格的脸（头的朝向要差不多）
#   有空手图（out/空_<哪张>.png）的一起贴。顺手出 tmp/脸_<哪张>.png（上面原来的、中间贴好的、下面空手的）
import sys, shutil, numpy as np; from PIL import Image; from scipy import ndimage as nd; from pathlib import Path; A = Path(__file__).resolve().parents[2] / 'art-inbox/2027-01-01-kat'
def streak(a):  # 那撮蓝头发在哪儿（脸就在它左下边）
    p = a.astype(int); s = (p[..., 2] > 185) & (p[..., 0] < 110) & (p[..., 2] - p[..., 0] > 100) & (p[..., 3] > 200); lb, n = nd.label(nd.binary_dilation(s, iterations=2)); yy, xx = np.indices(s.shape); hair = []
    for k in range(1, n + 1):  # 光剑也是蓝的：旁边要有深色头发才算
        q = (lb == k) & s; c = int(q.sum())
        if c < 12: continue
        y, x = int(np.median(yy[q])), int(np.median(xx[q])); w = p[max(0, y - 30):y + 30, max(0, x - 45):x + 20]; dark = ((w[..., :3].max(-1) < 105) & (w[..., 3] > 200)).sum(); hair.append((dark * min(c, 150), x, y))
    return max(hair)[1:] if hair else None
def cell(im, c): return im[c // 3 * 512:c // 3 * 512 + 512, c % 3 * 512:c % 3 * 512 + 512]
def load(f): return np.asarray(Image.open(f).convert('RGBA'))
def paste(p, r, x, y, R):  # 把 r 的脸贴到 p 的 (x, y) 那撮蓝头发下面；r 先挪到最齐
    yy, xx = np.indices((512, 512)); d = ((xx - x + 6) / 27) ** 2 + ((yy - y - 22) / 27) ** 2; ring = (d > 1) & (d < 3.2); P = p.astype(float); best = (1e9,)
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1): S = np.roll(r, (dy, dx), (0, 1)).astype(float); best = min(best, (float(np.minimum(abs(S - P)[ring], 70).mean()), dy, dx))
    S = np.roll(r, best[1:], (0, 1)).astype(float); w = np.clip((1.25 - d) / .4, 0, 1)[..., None]; pa, sa = P[..., 3:] / 255, S[..., 3:] / 255; al = pa * (1 - w) + sa * w; rgb = (P[..., :3] * pa * (1 - w) + S[..., :3] * sa * w) / np.maximum(al, 1e-3); p[...] = np.concatenate([np.clip(rgb, 0, 255), al * 255], -1).round().astype(np.uint8); return best
if __name__ == '__main__':
  for q in sys.argv[1:]:
    n, v = q.split('='); use = {}; rows = []
    for w in v.split('+'): w, _, only = w.partition(':'); use.update({int(c): w for c in (only.split(',') if only else range(6))})
    for m in (n, f'空_{n}'):
        f = A / f'out/{m}.png'; keep = A / f'old/{m}_平脸.png'
        if not f.exists(): continue
        if not keep.exists(): shutil.copy(f, keep)
        a = load(keep).copy(); L = []
        for c in range(6):
            p = cell(a, c); at = streak(p); old = p.copy(); x, y = at or (250, 200)
            if c in use and at:
                w = use[c]
                if w[0] == '@': s, _, k = w[1:].partition('.'); r = cell(load(A / f'out/版/{s}.png'), int(k)); u = streak(r); r = np.roll(r, (y - u[1], x - u[0]), (0, 1))
                else:
                    r = cell(load(A / f'out/版/脸_{n}_{w}.png'), c); u = streak(r)
                    if m != n and u: r = np.roll(r, (y - u[1], x - u[0]), (0, 1))  # 空手图的人可能整个挪了一点：先按蓝头发对上
                b = paste(p, r, x, y, 12 if w[0] == '@' else 6); p[..., 3] = np.minimum(p[..., 3], nd.grey_dilation(old[..., 3], 5)) if m != n else p[..., 3]; print(m, c, f'差 {b[0]:.0f} 挪 {b[2]},{b[1]}')  # 空手图：脸旁边借来的剑、护手不要
            L.append((old, p, x, y))
        Image.fromarray(a).save(f); rows += [[(u, x, y) for u, _, x, y in L]] * (m == n) + [[(w, x, y) for _, w, x, y in L]]
    o = Image.new('RGB', (6 * 300, 340 * len(rows)), (200, 210, 222))
    for k, L in enumerate(rows):
        for c, (g, x, y) in enumerate(L): h = Image.fromarray(g).crop((x - 50, y - 46, x + 50, y + 67)).resize((300, 339), Image.LANCZOS); o.paste(h, (c * 300, k * 340), h)
    o.save(A / f'tmp/脸_{n}.png')
