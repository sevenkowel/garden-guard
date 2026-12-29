#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""新地下城镇上的背景音乐（12-29 用户要的）：自己作曲现算的，乐器和算法借 play-tunes.py。python3 scripts/dun-tune.py → public/audio/dun2/town_1|2.mp3（约 5 秒）
傍晚的小镇：拨弦、长笛、软鼓，慢，不抢人说话。长度印出来，写进 public/js/dun/view.js 的 TOWN。换了曲子要换文件名"""
import importlib.util, os, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sp = importlib.util.spec_from_file_location('pt', f'{H}/play-tunes.py'); pt = importlib.util.module_from_spec(sp); sp.loader.exec_module(pt)
pt.G['town'] = dict(bpm=96, key=60, sc='maj', lead=['flute', 'pluck', 'reed'], arp=['arp8', 'pluck'], bass=['oom', 'bounce'], drum=['soft', 'soft'], up=[0, 5, -3], ph=[
  ('5---3-5-|6---5---|4---2-4-|5-------', '1625'), ('a---5-3-|4---6---|5---3-2-|1-------', '1451'), ('3-5-a---|7-5-6---|4-6-a-6-|5---2---', '1645'), ('6---a-6-|5---3---|4-3-2-3-|1-------', '4125')])
for v in (0, 1):
    x, L = pt.tune('town', v); p = int(pt.PAD * pt.SR); pt.mp3(np.concatenate([x[-p:], x, x[:p]]), f'{pt.R0}/public/audio/dun2/town_{v + 1}.mp3', '-b', '56'); print(f'town_{v + 1}', round(L, 5))
