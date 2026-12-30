# 雾海传说的装备图标和手里的武器（12-30 主人看过点头，整套换新）：python3 scripts/ship-dungear.py（约 5 秒）
#   原图 art-inbox/2026-12-30-gearicons/final/：icon/ig_*.webp 图标（6 列、一格 148）、hand/<地方>_<种类>.png 手里的、hand.json 握在哪儿
#   → public/sprites/dun/ig_<b|f|s|w|i|z|sword|fist|gun>.webp、wh_<地方>_<种类>.webp（一把一张，只下手里那把，省内存）、public/js/dun/gear-art.js（别手改）
#   图标的格子顺序写在 items.js 的 icOf / wpIc，要一起改。换了图要换文件名（同名的手机不会重下）
import json
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parents[1]; A = R / 'art-inbox/2026-12-30-gearicons/final'; O = R / 'public/sprites/dun'
P = 6  # 四边留的空：描白边、发光要往外画几个像素
def main():
    b = Image.open(A / 'icon/ig_b.webp').convert('RGBA'); old = Image.open(O / 'ic_base.webp').convert('RGBA')
    for i, k in ((11, 14), (12, 15)): b.paste(old.crop((k * 148, 0, k * 148 + 148, 148)), ((i % 6) * 148, i // 6 * 148))  # 两枚称号的奖章没重画，搬过来，旧的那张就不用下了
    b.save(O / 'ig_b.webp', quality=92, method=6)
    for f in sorted((A / 'icon').glob('ig_*.webp')):
        if f.stem != 'ig_b': (O / f.name).write_bytes(f.read_bytes())
    H = json.loads((A / 'hand.json').read_text()); G = {}
    for k, (w, h, x, y) in H.items():
        c = Image.new('RGBA', (w + P * 2, h + P * 2)); c.alpha_composite(Image.open(A / f'hand/{k}.png').convert('RGBA'), (P, P)); c.save(O / f'wh_{k}.webp', quality=88, method=6)
        G[k] = [P, P, w, h, x, y, round(w - 1.2, 1), y, round(w * .5, 1), y]
    (R / 'public/js/dun/gear-art.js').write_text('// 自动生成（scripts/ship-dungear.py），别手改。手里的武器一把一张（wh_<地方>_<种类>.webp）：在图里的 x y 宽 高、握在哪儿、尖在哪儿、中间在哪儿\nexport const GEAR = ' + json.dumps(G, separators=(',', ':')) + ';\n', encoding='utf8')
    l = list(O.glob('ig_*.webp')) + list(O.glob('wh_*.webp')); print(len(l), '张', round(sum(f.stat().st_size for f in l) / 1024), 'KB')
if __name__ == '__main__': main()
