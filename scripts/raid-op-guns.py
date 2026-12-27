#!/usr/bin/env python3
"""花园行动的干员立绘：python3 scripts/raid-op-guns.py（约 10 秒）
art-inbox/2026-12-25-ui/op_<干员>.png（双手空着）→ public/sprites/raid/op_<干员>.webp + 拿着 8 把枪的 op_<干员>_<枪>.webp。
枪的位置和走路图共用 raid-walk.py 的 GUNS；这里的 HAND 是立绘里手的位置（占身高的比例）。加新枪：raid-walk.py 的 GUNS 加一行，两个脚本都重跑"""
import importlib.util
from multiprocessing import Pool
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
sp = importlib.util.spec_from_file_location('rw', ROOT / 'scripts/raid-walk.py'); W = importlib.util.module_from_spec(sp); sp.loader.exec_module(W)
H = 408; SIDE = 51; LOW = 9  # 身高、左右至少留多少、脚下留多少（像素）
HAND = {
    'assault': dict(t=(0.222, 0.562), ang=12, fist=[(0.172, 0.522), (0.2, 0.508), (0.262, 0.52), (0.278, 0.545), (0.268, 0.578), (0.235, 0.597), (0.178, 0.59)], palm=[(0.372, 0.61), (0.475, 0.602), (0.468, 0.655), (0.43, 0.67), (0.375, 0.66)]),
    'scout': dict(t=(0.28, 0.55), ang=9, fist=[(0.225, 0.52), (0.262, 0.507), (0.33, 0.515), (0.345, 0.54), (0.31, 0.582), (0.27, 0.592), (0.222, 0.585)], palm=[(0.4, 0.59), (0.505, 0.575), (0.5, 0.615), (0.45, 0.64), (0.4, 0.63)]),
    'medic': dict(t=(0.322, 0.587), ang=-9, fist=[(0.27, 0.56), (0.3, 0.535), (0.365, 0.53), (0.392, 0.57), (0.38, 0.62), (0.33, 0.643), (0.272, 0.625)], palm=[(0.485, 0.545), (0.63, 0.515), (0.6, 0.55), (0.54, 0.572), (0.485, 0.565)]),
    'rookie': dict(t=(0.277, 0.512), ang=6, fist=[(0.238, 0.48), (0.265, 0.462), (0.325, 0.465), (0.328, 0.49), (0.318, 0.545), (0.28, 0.562), (0.238, 0.545)], palm=[(0.42, 0.535), (0.55, 0.505), (0.53, 0.55), (0.47, 0.585), (0.42, 0.575)]),
}


def one(op):
    im = W.clean(ROOT / f'art-inbox/2026-12-25-ui/op_{op}.png', True)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
    im.save(W.DST / f'op_{op}.webp', quality=88, method=6)
    for g in W.GUNS:
        pic, pad = W.arm(im, H, g, HAND[op], (0, 0))
        b = pic.getchannel('A').getbbox()
        m = max(SIDE, pad - b[0] + 4, b[2] - pad - im.width + 4)
        pic.crop((pad - m, pad, pad + im.width + m, pad + H + LOW)).save(W.DST / f'op_{op}_{g}.webp', quality=88, method=6)
    return f'✓ {op} {im.size}'


if __name__ == '__main__':
    with Pool(4) as p:
        for r in p.imap(one, HAND):
            print(r)
