# 新画的几版哪版最贴底稿：python3 -W ignore scripts/kat/pick.py g_0 g_1 …（看 out/版/<名>_*.png）：每格头顶差几像素、脚底差几像素、两脚差几像素、身子轮廓重合多少（武器不算：只看手附近以外的）
import sys, glob, numpy as np; from PIL import Image; from pathlib import Path; A = Path(__file__).resolve().parents[2] / 'art-inbox/2027-01-01-kat'
def cells(p): a = np.asarray(Image.open(p).convert('RGBA'))[..., 3] > 110; return [a[r * 512:r * 512 + 512, c * 512:c * 512 + 512] for r in range(2) for c in range(3)]
def foot(m): ys = np.nonzero(m.any(1))[0]; b = ys.max(); return b
for n in sys.argv[1:]:
    G = cells(A / f'ref/底稿_{n}.png')
    for f in sorted(glob.glob(str(A / f'out/版/{n}_*.png'))):
        o = []; tot = 0
        for g, m in zip(G, cells(f)): best = max((float((g & np.roll(m, (dy, dx), (0, 1))).sum()) / (g | np.roll(m, (dy, dx), (0, 1))).sum(), dx, dy) for dx in range(-12, 13, 4) for dy in range(-12, 13, 4)); tot += best[0]; o.append(f'{best[0]:.2f}({best[1]:+d},{best[2]:+d})')
        print(Path(f).stem, f'重合 {tot / 6:.3f}', ' '.join(o))
