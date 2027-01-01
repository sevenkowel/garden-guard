#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海小怪走路打不打滑（TAI-96）：python3 -W ignore scripts/foe-foot.py（约 3 秒，不开浏览器）→ public/_mock/雾海小怪重画/走路不打滑.jpg
地面不动、人往前走，把六格的下半身从上到下排开。竖着的黄线钉在地上：头三格踩着的那只脚、后三格踩着的那只脚，都该一直压在自己那根线上"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
R = Path(__file__).resolve().parent.parent; F = ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', 20)
N = dict(f_grunt='尖帽小鬼', f_stump='树桩守卫', f_shaman='蘑菇巫师', s_grunt='齿轮小兵', s_stump='石像守卫', s_shaman='钟楼法师', w_grunt='小海盗', w_stump='龟壳卫士', w_shaman='水母巫师', i_grunt='雪地小妖', i_stump='熔岩石人', i_shaman='霜火法师', z_grunt='骷髅小兵', z_stump='黑甲卫兵', z_shaman='墓地巫师')
CW, RH, Z = 380, 84, 0.62; can = Image.new('RGB', (CW * 5, (RH * 6 + 40) * 3), (118, 134, 124)); d = ImageDraw.Draw(can); bad = []
for j, k in enumerate(N):
    T = json.loads((R / f'scripts/dunfoe/{k}.json').read_text()); P = T['P']; im = Image.open(R / f'public/sprites/dun/mp_{k}.webp').convert('RGBA'); ox, oy = j % 5 * CW, j // 5 * (RH * 6 + 40); d.text((ox + 8, oy + 6), N[k], font=F, fill='#fff'); at = 0; X = []
    st = T['step']; tot = sum(st)
    for i in range(6):
        _, x, y, w, h, ax, ay, b, f, cx, cy, bx = P[f'w{i}']; c = im.crop((x, y + max(0, ay - round(RH / Z) + 8), x + w, y + h)); c = c.resize((round(c.width * Z), round(c.height * Z)), Image.LANCZOS); px = at - (ax + bx); gx = ox + CW / 2 - tot * Z / 2 + px * Z; gy = oy + 34 + RH * (i + 1) - c.height
        can.paste(c, (round(gx), gy), c); d.line((ox, oy + 34 + RH * (i + 1), ox + CW, oy + 34 + RH * (i + 1)), fill=(90, 104, 96)); foot = f if i % 3 < 2 else (b + f) / 2; X.append(at + foot - bx); at += st[i]
    for a in (0, 3):
        m = sum(X[a:a + 3]) / 3; q = ox + CW / 2 - tot * Z / 2 + m * Z; d.line((q, oy + 34 + RH * a, q, oy + 34 + RH * (a + 3)), fill=(255, 214, 90), width=2); s = max(X[a:a + 3]) - min(X[a:a + 3]); bad.append((round(s * 104 / 270 if 'grunt' in k else s * 134 / 290, 1), k))
o = R / 'public/_mock/雾海小怪重画/走路不打滑.jpg'; can.save(o, quality=88); print(o, '脚最多挪了几像素（手机上）：', sorted(bad)[::-1][:6])
