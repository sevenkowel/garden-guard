#   第三个参数是每格缩放几倍（不写就是 1）：不同版里挑的人有大有小，照脚底缩齐；图和空手图要写一样的
# 从几版里一格一格挑好的拼成一张：python3 -W ignore scripts/kat/mix.py g_2 10,9,10,7,9,9 → out/g_2.png（数字是第几版，写「旧」就用现在 out/ 里那张的）。空手图一样：空_g_2
import sys; from pathlib import Path; from PIL import Image; A = Path(__file__).resolve().parents[2] / 'art-inbox/2027-01-01-kat'; n, l = sys.argv[1], sys.argv[2].split(','); o = Image.new('RGBA', (1536, 1024))
zs = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else [1.] * 6
if max(zs) != min(zs) or zs[0] != 1: sys.path.insert(0, str(Path(__file__).parent)); from ship import cells; m = n.replace('空_', ''); v, s = m.rsplit('_', 1); FT = {i: (ox, oy) for sh, i, _, _, ox, oy, _, _ in cells(v) if sh == int(s)}
for i, k in enumerate(l): im = Image.open(A / (f'old/{n}_初.png' if k == '初' else f'out/{n}.png' if k == '旧' else f'out/版/{n}_{k}.png')).convert('RGBA'); b = (i % 3 * 512, i // 3 * 512, i % 3 * 512 + 512, i // 3 * 512 + 512); c = im.crop(b); z = zs[i]; c = c if z == 1 else c.transform((512, 512), Image.AFFINE, (1 / z, 0, FT[i][0] * (1 - 1 / z), 0, 1 / z, FT[i][1] * (1 - 1 / z)), Image.BICUBIC); o.paste(c, b[:2])
o.save(A / f'out/{n}.png')
