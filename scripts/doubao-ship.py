#!/usr/bin/env python3
"""把 art-inbox/2026-12-13-monsters 里验收过的图做成游戏用的 webp（2026-12-13）

  python3 scripts/doubao-ship.py mob_cellar_worm.png mskill_shell.png ...   # 指定几张
  python3 scripts/doubao-ship.py --all                                       # 全部

白底（没有透明通道、或四角不透明）的先抠图（scripts/art_bg_remove.py 的四边泛洪），再裁到内容、按种类缩放：
  怪物 mob_*      → sprites/dungeon/mob_*.webp   384×384，脚底对齐 y=325，宽 ≤ 340、高 ≤ 297（和原来的小怪一样）
  徽章 mskill_* / trait_* → sprites/icons/*.webp 128×128 以内
  特效 fx_*       → sprites/battle/fx_*.webp     宽 ≤ 256
  界面 zcard_* / zseal_* / zd_* → sprites/ui/*.webp（卡框 384 宽、蜡封 128、详情纸 512 宽、小图标 64）
预览拼图写到 art-inbox/2026-12-13-monsters/_ship_preview.jpg
"""
import os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
from art_bg_remove import bg_mask  # noqa: E402

SET = 'monsters'  # --set cannon：口算炮皮肤（art-inbox/2026-12-13-cannon）
if '--set' in sys.argv:
    _i = sys.argv.index('--set'); SET = sys.argv[_i + 1]; del sys.argv[_i:_i + 2]
INBOX = os.path.join(ROOT, 'art-inbox/2026-12-14-hero' if SET == 'hero' else f'art-inbox/2026-12-13-{SET}')  # --set hero：小园丁武器和套装
SP = os.path.join(ROOT, 'public/sprites')


def to_rgba(path):
    im = Image.open(path)
    if im.mode == 'RGBA':
        a = np.asarray(im.getchannel('A'))
        h, w = a.shape
        corners = [a[2, 2], a[2, w - 3], a[h - 3, 2], a[h - 3, w - 3]]
        if min(corners) < 20:
            return im
    rgb = np.asarray(im.convert('RGB'))
    h, w = rgb.shape[:2]
    if max(int(rgb[y, x].max()) for y, x in ((2, 2), (2, w - 3), (h - 3, 2), (h - 3, w - 3))) < 16:
        # 豆包网页存下来的图：透明的地方变成了纯黑。从四边连着的近黑色当背景（人物描边是深棕，不会连到边上）
        from scipy import ndimage
        dark = rgb.max(axis=2) < 22
        lab, _ = ndimage.label(dark)
        edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        mask = np.isin(lab, list(edge))
        # 光晕往黑底里渐暗的那一圈：从边上连着、不太亮的像素按亮度变半透明（把黑色「减掉」），不留黑边
        # 只在黑底旁边窄窄一圈里做（特写的人物在底边被切开，不能从边上一路连进人物身上）
        dist = ndimage.distance_transform_edt(~mask)
        ring = (rgb.max(axis=2) < 150) & ~mask & (dist <= w * 0.014)
        mx = rgb.max(axis=2).astype(np.float32)
        a = np.where(mask, 0, 255).astype(np.float32)
        a[ring] = np.clip((mx[ring] - 22) / (150 - 22), 0, 1) * 255
        k = np.where(ring, 255 / np.maximum(mx, 1), 1)[..., None]
        rgb2 = np.clip(rgb.astype(np.float32) * np.minimum(k, 255 / np.maximum(mx, 1)[..., None] * 0 + k), 0, 255).astype(np.uint8)
        return Image.fromarray(np.dstack([rgb2, a.astype(np.uint8)]), 'RGBA')
    else:
        mask = bg_mask(rgb)
    alpha = np.where(mask, 0, 255).astype(np.uint8)
    out = Image.fromarray(np.dstack([rgb, alpha]), 'RGBA')
    return out


def trim(im, pad=0):
    box = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
    if not box: return im
    l, t, r, b = box
    return im.crop((max(0, l - pad), max(0, t - pad), min(im.width, r + pad), min(im.height, b + pad)))


def fit(im, mw, mh):
    k = min(mw / im.width, mh / im.height, 1.0 if im.width > mw or im.height > mh else min(mw / im.width, mh / im.height))
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def body_box(im):
    """人物身子的范围：从上往下第一行足够宽的（草帽 / 头，细长的武器尖不算）到最下面（脚底）。返回 (上, 下, 左右中心)"""
    a = np.asarray(im.getchannel('A')) > 40
    from scipy import ndimage  # 只量最大的一块（人物本身），技能图四周飘的叶子、特效不算
    lab, n = ndimage.label(a)
    if n > 1: a = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)
    w = a.sum(1); rows = np.nonzero(w > max(3, w.max() * 0.03))[0]  # 零星的小点不算
    if not len(rows): return 0, im.height, im.width / 2
    wide = np.nonzero(w > w.max() * 0.35)[0]
    top = wide[0]; bot = rows[-1]
    band = a[top:top + max(1, (bot - top) // 2)]; cols = np.nonzero(band.sum(0) > 0)[0]
    return top, bot, (cols[0] + cols[-1]) / 2 if len(cols) else im.width / 2


def despeckle(im):
    """去掉透明底上零星的小点（豆包有时在背景上留一些）：只留面积够大的连通块"""
    from scipy import ndimage
    al = np.asarray(im.getchannel('A')).copy()
    lab, n = ndimage.label(al > 20)
    if n <= 1: return im
    size = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    keep = np.zeros(n + 1, bool); keep[1:] = size >= max(400, size.max() * 0.002)
    al[~keep[lab]] = 0
    out = im.copy(); out.putalpha(Image.fromarray(al)); return out


def ship_hero(name):
    """小园丁 hero_{boy|girl}_{造型}_{姿势}：和现在同姿势的图对齐（身子一样高、脚底一样、身子中心一样），超出画布的武器尖裁掉"""
    _, look, *mid, pose = name.split('_')
    im = despeckle(to_rgba(os.path.join(INBOX, name + '.png')))
    ref = Image.open(os.path.join(SP, 'dungeon', f'hero_{look}_{pose}.webp')).convert('RGBA')
    rt, rb, rc = body_box(ref); gt, gb, gc = body_box(im)
    k = (rb - rt) / max(1, gb - gt)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    can = Image.new('RGBA', ref.size, (0, 0, 0, 0))
    can.paste(im, (round(rc - gc * k), round(rb - gb * k)), im)  # paste 能贴到画布外（裁掉）
    os.makedirs(os.path.join(SP, 'dungeon', 'hero'), exist_ok=True)
    dst = os.path.join(SP, 'dungeon', 'hero', name + '.webp'); can.save(dst, 'WEBP', quality=84, method=6)
    return dst


def ship(f):
    name = f[:-4]
    if f == 'zd_paper.png':  # 不透明的纸，整张缩
        im = Image.open(os.path.join(INBOX, f)).convert('RGB')
        im = im.resize((512, round(512 * im.height / im.width)), Image.LANCZOS)
        dst = os.path.join(SP, 'ui', name + '.webp'); im.save(dst, 'WEBP', quality=82); return dst
    if name.startswith('hero_'): return ship_hero(name)
    im = trim(to_rgba(os.path.join(INBOX, f)))
    if name.startswith('eq_weapon_'):  # 和老图标一样四周留白：东西占 150，画布 192
        im = fit(im, 150, 150); can = Image.new('RGBA', (192, 192), (0, 0, 0, 0)); can.alpha_composite(im, ((192 - im.width) // 2, (192 - im.height) // 2)); im = can
        dst = os.path.join(SP, 'icons', name + '.webp'); im.save(dst, 'WEBP', quality=88, method=6)
    elif name.startswith('cskin_'):
        # 炮台皮肤：炮架、炮管保持原来那套的画布比例（代码按比例找凹槽、转轴），放 sprites/battle/
        part = name.split('_')[-1]
        if part in ('base', 'barrel'):
            cw, ch = (384, 288) if part == 'base' else (512, 256)
            im = fit(im, cw, ch); can = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
            can.alpha_composite(im, ((cw - im.width) // 2, ch - im.height if part == 'base' else (ch - im.height) // 2)); im = can
        else:
            im = fit(im, *{'shot': (512, 256) if '_laser_' in name else (128, 128), 'boom': (384, 384), 'plane': (256, 256), 'bomb': (128, 128)}[part])
        dst = os.path.join(SP, 'battle', name + '.webp'); im.save(dst, 'WEBP', quality=86, method=6)
    elif name.startswith('mob_'):
        im = fit(im, 340, 297)
        can = Image.new('RGBA', (384, 384), (0, 0, 0, 0))
        can.alpha_composite(im, ((384 - im.width) // 2, 325 - im.height))
        dst = os.path.join(SP, 'dungeon', name + '.webp'); can.save(dst, 'WEBP', quality=86, method=6)
    elif name.startswith(('mskill_', 'trait_')):
        im = fit(im, 128, 128)
        dst = os.path.join(SP, 'icons', name + '.webp'); im.save(dst, 'WEBP', quality=88, method=6)
    elif name.startswith('fx_'):
        im = fit(im, 256, 256)
        dst = os.path.join(SP, 'battle', name + '.webp'); im.save(dst, 'WEBP', quality=86, method=6)
    elif name.startswith('zcard_'):
        im = fit(im, 384, 512)
        dst = os.path.join(SP, 'ui', name + '.webp'); im.save(dst, 'WEBP', quality=88, method=6)
    elif name.startswith('zseal_'):
        im = fit(im, 128, 128)
        dst = os.path.join(SP, 'ui', name + '.webp'); im.save(dst, 'WEBP', quality=88, method=6)
    elif name.startswith('zd_'):
        im = fit(im, 64, 64)
        dst = os.path.join(SP, 'ui', name + '.webp'); im.save(dst, 'WEBP', quality=90, method=6)
    else:
        raise SystemExit(f'不认识的文件名 {f}')
    return dst


def main():
    files = sys.argv[1:]
    if files == ['--all']:
        files = sorted(x for x in os.listdir(INBOX) if x.endswith('.png'))
    outs = []
    bad = []
    for f in files:
        try:
            dst = ship(f)
        except OSError as e:  # 豆包网页没存完整的图（文件只写了一半），跳过，最后报出来
            bad.append(f); print(f'{f} 打不开：{e}'); continue
        outs.append(dst)
        print(f'{f} → {os.path.relpath(dst, ROOT)}  {Image.open(dst).size}  {os.path.getsize(dst) // 1024}KB')
    # 预览：深色、浅色两种底上各看一眼有没有白边
    S = 160; cols = 8; rows = (len(outs) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * S, rows * S * 2), 'white')
    for i, p in enumerate(outs):
        im = Image.open(p).convert('RGBA'); im.thumbnail((S - 8, S - 8))
        for j, bg in enumerate([(52, 70, 40), (240, 230, 210)]):
            tile = Image.new('RGBA', (S, S), bg + (255,)); tile.alpha_composite(im, ((S - im.width) // 2, (S - im.height) // 2))
            sheet.paste(tile.convert('RGB'), ((i % cols) * S, (i // cols) * S * 2 + j * S))
    sheet.save(os.path.join(INBOX, '_ship_preview.jpg'), quality=85)
    if bad: sys.exit(f'坏文件：{" ".join(bad)}')


if __name__ == '__main__':
    main()
