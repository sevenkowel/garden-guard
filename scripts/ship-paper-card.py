#!/usr/bin/env python3
"""手绘纸卡 → public/sprites/ui/paper_card.webp（列表行、小格子的九宫格边，见 styles.css「木框只留给外框」）。
只留描边和两片叶子，中间和外面都透明：底色由样式的 --pc 控制，选中 / 完成才能换颜色。"""
import numpy as np
from PIL import Image
a = np.array(Image.open('art-inbox/2026-12-23-redo/ui_paper_card.png').convert('RGB')).astype(float)
N = a.shape[0]; paper = np.array([254, 243, 226.]); white = np.array([254, 254, 254.])
# 卡片外沿：从四边往里第一处明显的棕线
dark = np.abs(a - white).max(-1) > 60
ys, xs = np.where(dark); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
c = a[y0:y1, x0:x1]; H, W = c.shape[:2]
# 棕线以外是白的，以内是纸：先按到纸色 / 白色的距离取近的那个，差得越多越不透明
d = np.minimum(np.abs(c - paper).max(-1), np.abs(c - white).max(-1))
al = np.clip((d - 14) / 45, 0, 1)
base = np.where((np.abs(c - paper).max(-1) < np.abs(c - white).max(-1))[..., None], paper, white)
col = np.clip(base + (c - base) / np.maximum(al, .05)[..., None], 0, 255)
im = Image.fromarray(np.dstack([col, al * 255]).astype('uint8')).resize((480, 480), Image.LANCZOS)
im.save('public/sprites/ui/paper_card.webp', quality=90, alpha_quality=95, method=6)
# 素边：没有叶子的两个角翻过去盖住有叶子的（行和小格用，叶子多了太花、还压字）
p = im.copy(); q = 80
for src, dst in (((480 - q, 0, 480, q), (0, 0)), ((0, 480 - q, q, 480), (480 - q, 480 - q))): p.paste(im.crop(src).transpose(Image.FLIP_LEFT_RIGHT), dst)
p.save('public/sprites/ui/paper_row.webp', quality=90, alpha_quality=95, method=6)
r = next(i for i in range(W) if dark[y0 + 3, x0 + i])
print('卡片', W, H, '圆角约', round(r * 480 / W), '/480')
