#!/usr/bin/env python3
"""雾海传说近景（屏幕最前面的藤、树枝、蘑菇、松枝、桅杆）：把原图里被裁成直边的五样换成重画的。
python3 scripts/soft-front.py   约 2 秒：重画的原稿 art-inbox/2026-12-30-front/new_<名字>.png（洋红底）抠好，和原来那几样一起拼成 dun/soft_<图>2.webp，每样的位置写进 parts.js 的 SC.<图>2
没列在 NEW 里的几样还是 soft-dun.py 的调法。编号不变：0 1 2 5 长在地上（只能摆屏幕底下），3 4 挂在上面（只能从屏幕顶上垂下来，view.js 的 FRONT / TOP）"""
import importlib.util, json, os
import numpy as np
from PIL import Image
S = importlib.util.spec_from_file_location('soft', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'soft-dun.py')); sd = importlib.util.module_from_spec(S); S.loader.exec_module(sd)
SRC = sd.ROOT + 'art-inbox/2026-12-30-front/new_'; P = sd.ROOT + 'public/js/dun/parts.js'; HEAD, BODY = open(P, encoding='utf8').read().split('export const ART = '); ART = json.loads(BODY.rstrip().rstrip(';')); SC = ART['SC']
NEW = {'front': {3: ('vine', 290), 4: ('branch', 350), 5: ('mush', 250)}, 'w_front': {4: ('mast', 300)}, 'i_front': {4: ('pine', 340)}}  # 第几样：(原稿, 切出来多宽)
def cut(n, w):
    """洋红底抠掉：边上半透明的地方把洋红减掉，不留粉边"""
    a = np.asarray(Image.open(SRC + n + '.png').convert('RGB')).astype(float); bg = np.median(a[-40:, :40].reshape(-1, 3), 0); m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; al = np.clip((1 - m / (min(bg[0], bg[2]) - bg[1])) * 1.12 - 0.06, 0, 1)
    f = np.where(al[..., None] > 0.02, (a - bg * (1 - al[..., None])) / np.maximum(al[..., None], 0.02), 0); f = np.clip(f, 0, 255); f[..., 0] = np.where(al < 0.98, np.minimum(f[..., 0], f[..., 1] * 1.6 + 12), f[..., 0]); f[..., 2] = np.where(al < 0.98, np.minimum(f[..., 2], f[..., 1] * 1.3 + 12), f[..., 2])
    ys, xs = np.where(al > 0.3); y0 = 0 if ys.min() < 6 else ys.min(); box = (xs.min(), y0, xs.max() + 1, ys.max() + 1); q = np.dstack([f * al[..., None], al * 255]).clip(0, 255).astype('uint8'); i = Image.frombytes('RGBa', q.shape[1::-1], q.tobytes()).crop(box); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS).convert('RGBA'); return np.asarray(i).astype(float)
for nm, new in NEW.items():
    old = Image.open(sd.D + nm + '.webp').convert('RGBA'); bits = {}; fr = sd.FRONT.get(nm[0], 0.68); ref = np.asarray(old).astype(float)
    for k, (x, y, w, h) in ((int(k), v) for k, v in SC[nm].items()):
        if k not in new: bits[k] = Image.fromarray(np.clip(sd.tone(ref, 0.6, 0.8, fr, gold=0.15), 0, 255).astype('uint8')[y:y + h, x:x + w]); continue
        a = cut(*new[k]); r = ref[y:y + h, x:x + w]; A, B = (sd.lab(q[q[..., 3] > 200][:, :3]) for q in (a, r)); o = sd.lab(a[..., :3])  # 先对到原来那一样的颜色（明暗、鲜艳的平均和高低），再和别的一起调淡
        ca, cb = (np.hypot(q[:, 1], q[:, 2]).mean() for q in (A, B)); o[..., 0] = (o[..., 0] - A[:, 0].mean()) * B[:, 0].std() / A[:, 0].std() + B[:, 0].mean(); o[..., 1:] *= cb / ca; a[..., :3] = np.clip(sd.rgb(o), 0, 255); bits[k] = Image.fromarray(np.clip(sd.tone(a, 0.6, 0.8, fr, gold=0.15), 0, 255).astype('uint8'))
    rows = [[3, 0, 4], [1, 2, 5]]; W = max(sum(bits[k].width + 10 for k in r) for r in rows); hs = [max(bits[k].height for k in r) + 10 for r in rows]; im = Image.new('RGBA', (W, sum(hs))); pos = {}
    for j, r in enumerate(rows):
        x = 0
        for k in r: im.paste(bits[k], (x, sum(hs[:j]))); pos[str(k)] = [x, sum(hs[:j]), *bits[k].size]; x += bits[k].width + 10
    SC[nm + '2'] = dict(sorted(pos.items())); f = sd.D + f'soft_{nm}2.webp'; im.save(f, quality=86, method=6); print('✓', os.path.basename(f), im.size, os.path.getsize(f) // 1024, 'KB')
open(P, 'w', encoding='utf8').write(HEAD + 'export const ART = {' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k, v in ART.items()) + '};\n')
