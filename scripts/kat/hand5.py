# 放大看一格里的一块，带格线好读数：python3 scripts/kat/hand5.py <图，如 out/g_1> <格> x0 y0 x1 y1 [格 x0 y0 x1 y1 …] → tmp/块.png（格线 10 像素，数字是这一格 512 里的坐标）
import sys; from PIL import Image, ImageDraw; from pathlib import Path; A = Path(__file__).resolve().parents[2] / 'art-inbox/2027-01-01-kat'; im = Image.open(A / f'{sys.argv[1]}.png').convert('RGBA'); q = [int(x) for x in sys.argv[2:]]; L = []
for i in range(0, len(q), 5):
    c, x0, y0, x1, y1 = q[i:i + 5]; z = 640 / max(x1 - x0, y1 - y0); b = im.crop((c % 3 * 512 + x0, c // 3 * 512 + y0, c % 3 * 512 + x1, c // 3 * 512 + y1)).resize((int((x1 - x0) * z), int((y1 - y0) * z)), Image.LANCZOS); o = Image.new('RGB', (644, 644), (120, 190, 130)); o.paste(b, (0, 0), b); d = ImageDraw.Draw(o)
    for k in range(-(-x0 // 10) * 10, x1, 10): d.line(((k - x0) * z, 0, (k - x0) * z, 640), fill=(255, 0, 120) if k % 50 == 0 else (70, 130, 80)); k % 20 or d.text(((k - x0) * z + 2, 2), str(k), fill=(200, 0, 0))
    for k in range(-(-y0 // 10) * 10, y1, 10): d.line((0, (k - y0) * z, 640, (k - y0) * z), fill=(255, 0, 120) if k % 50 == 0 else (70, 130, 80)); k % 20 or d.text((2, (k - y0) * z + 2), str(k), fill=(200, 0, 0))
    d.text((580, 620), f'#{c}', fill=(200, 0, 0)); L.append(o)
C = min(3, len(L)); o = Image.new('RGB', (644 * C, 644 * -(-len(L) // C))); [o.paste(m, (i % C * 644, i // C * 644)) for i, m in enumerate(L)]; o.save(A / 'tmp/块.png')
