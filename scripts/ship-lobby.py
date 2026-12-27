"""游戏大厅海报：art-inbox/2026-12-24-lobby/lobby_<名字>.png → public/sprites/lobby/<名字>.webp。
用法：python3 scripts/ship-lobby.py（有几张切几张）。"""
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parent.parent
OUT = R / 'public/sprites/lobby'; OUT.mkdir(exist_ok=True)
for f in sorted((R / 'art-inbox/2026-12-24-lobby').glob('lobby_*.png')):
    im = Image.open(f).convert('RGB'); w = 1200 if im.width > im.height * 1.3 else 760
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); o = OUT / f'{f.stem[6:]}.webp'
    im.save(o, quality=84, method=6); print(o.name, im.size, o.stat().st_size)
