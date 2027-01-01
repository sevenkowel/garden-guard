#!/usr/bin/env python3
"""零头图标（2027-01-01）：图标1.png 六格 → 新名字，老图不动。python3 -W ignore scripts/ship-rest-icons.py"""
import importlib.util, os
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); sp = importlib.util.spec_from_file_location('sf', H + '/ship-foe.py'); sf = importlib.util.module_from_spec(sp); sp.loader.exec_module(sf)
L = ['adventure/lvpad_flag', 'icons/task_diary', 'dungeon/mark_sel', 'icons/badge_boss1', 'icons/badge_boss_big', 'icons/badge_upgrade5']
for n, o in zip(L, sf.cells(sf.src('图标1'))):
    old = Image.open(f'{sf.S}{n}.webp').convert('RGBA'); l, t, r, b = old.getbbox(); k = min((r - l) / o['im'].width, (b - t) / o['im'].height)
    g = sf.small(o['im'], (round(o['im'].width * k), round(o['im'].height * k))); c = Image.new('RGBA', old.size); c.alpha_composite(g, (max(0, (l + r - g.width) // 2), max(0, (t + b - g.height) // 2))); c.save(f'{sf.S}{n}_v2.webp', quality=90, method=4); print(n, old.size, (l, t, r, b), g.size)
