#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""枪手两招的对比页（12-29）：先录好 s1、s10、nk、nk2（gun-new-rec.mjs），再 python3 scripts/gun-new-page.py → public/_mock/枪手两招对比/index.html（图都塞在里面；录屏是别家游戏的，只在本机看，不进仓库）"""
import base64, glob, io, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); G = '/tmp/gun/'; OUT = R + '/public/_mock/枪手两招对比/'; os.makedirs(OUT, exist_ok=True)
def anim(files, w, ms=50, q=66):
    L = [Image.open(f).convert('RGB') for f in files]; L = [i.resize((w, round(w * i.height / i.width)), Image.LANCZOS) for i in L]; b = io.BytesIO(); L[0].save(b, 'WEBP', save_all=True, append_images=L[1:], duration=[ms] * (len(L) - 1) + [900], loop=0, quality=q, method=2); return b.getvalue(), len(L) * ms / 1000
def still(f, w=844): i = Image.open(f).convert('RGB'); b = io.BytesIO(); i.resize((w, round(w * i.height / i.width)), Image.LANCZOS).save(b, 'WEBP', quality=84); return b.getvalue(), 0
def strip():  # 插地 → 停 → 爆炸：连续几格，标上松手后第几秒
    from PIL import ImageDraw, ImageFont
    F = ImageFont.truetype('/System/Library/Fonts/PingFang.ttc' if os.path.exists('/System/Library/Fonts/PingFang.ttc') else '/System/Library/Fonts/STHeiti Medium.ttc', 24); P = [(45, '斜着飞下来'), (47, '还在空中'), (48, '弹头碰到地面'), (49, '扎进去，溅土'), (51, '插着不动'), (53, '闪一下'), (57, '再闪'), (60, '最后一闪，还没炸'), (61, '火球炸开'), (64, '弹尾还露着'), (68, '火收了'), (77, '蘑菇云')]; w, h = 520, 240; o = Image.new('RGB', (w * 4, (h + 38) * 3), '#1d232c'); d = ImageDraw.Draw(o); L = rec('nk')
    for i, (k, t) in enumerate(P): x, y = i % 4 * w, i // 4 * (h + 38); o.paste(Image.open(L[k]).convert('RGB').resize((w, h), Image.LANCZOS), (x, y + 36)); d.text((x + 8, y + 3), f'{(k * 3 + 3 - 78) / 60:.2f} 秒  {t}', font=F, fill='#ffe3a0')
    o.save(OUT + '插地-停-爆炸.png'); b = io.BytesIO(); o.save(b, 'WEBP', quality=84); return b.getvalue(), 0
ref = lambda k, a, b: [f'{G}ref/{k}/{i:03d}.jpg' for i in range(a, b)]; rec = lambda k, a=0, b=None: sorted(glob.glob(f'{G}rec/{k}/*.webp'))[a:b]
J = dict(sr=lambda: anim(ref('n', 9, 63), 844), sn=lambda: anim(rec('s1', 3, 96), 844), s8=lambda: still(rec('s10')[26]), s10=lambda: anim(rec('s10', 3), 600, q=58), nr=lambda: anim(ref('q', 19, 105), 844), nn=lambda: anim(rec('nk', 4, 116), 844), nd=lambda: anim(rec('nk2', 4, 98), 600, q=58), st=lambda: strip())
with ThreadPoolExecutor(4) as ex: D = dict(zip(J, ex.map(lambda f: f(), J.values())))
for k, (b, t) in D.items(): print(k, len(b) // 1024, 'KB', t)
im = lambda k, alt: f'<img alt="{alt}" src="data:image/webp;base64,{base64.b64encode(D[k][0]).decode()}">'
fig = lambda k, t, s='', c='': f'<figure class="{c}"><figcaption>{t}</figcaption>{im(k, t)}<p>{s}</p></figure>'
li = lambda *l: '<ul>' + ''.join(f'<li>{x}</li>' for x in l) + '</ul>'
H = f'''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>枪手两招样片</title><style>
*{{box-sizing:border-box}}body{{margin:0;background:#1d232c;color:#eef0f3;font:16px/1.65 -apple-system,"PingFang SC",sans-serif;padding:24px clamp(12px,3vw,40px) 60px}}h1{{font-size:26px;margin:0 0 6px}}h2{{font-size:22px;margin:40px 0 10px;padding-top:20px;border-top:1px solid #3b4452}}h3{{font-size:17px;margin:18px 0 4px}}.pair{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:16px}}figure{{margin:0}}figcaption{{font-weight:700;margin-bottom:6px}}img{{width:100%;height:auto;display:block;border-radius:8px;background:#000}}p{{margin:6px 0 0;color:#c3cad5}}ul{{margin:4px 0;padding-left:22px}}li{{margin:3px 0}}.q{{background:#2a3340;border-radius:10px;padding:14px 18px;margin-top:14px}}
figure.full{{grid-column:1/-1}}</style><h1>枪手两招样片：尼尔狙击、量子爆弹</h1><p>左边是你给的录屏，右边是我们游戏里真的打出来录的。这两招以前没有，所以没有「原来」那一栏。现在已经接进游戏（还没提交、没上线），右边都是正式版录的。</p>
<h2>一、尼尔狙击</h2><div class="pair">{fig('sr', '录屏', '开第一枪以后录屏就断网了，后面没有画面。')}{fig('sn', '现在（1 级，3 发）', '蹲下架枪 → 四周变暗、瞄准镜飞进来 → 推摇杆移准星 → 连打 3 发 → 镜子滑走、收枪。')}</div>
<div class="pair" style="margin-top:18px">{fig('s8', '10 级时有 8 发', '右边一颗子弹就是一发，打一发弹走一颗，下面写着还剩几发。')}{fig('s10', '10 级，8 发连着打', '连着打的时候，白光自动减弱，不晃眼。')}</div>
<h3>怎么玩</h3>{li('按技能键进瞄准镜，左手摇杆移准星，右手普攻键开枪。', '打中头伤害更高（黄色数字）。', '镜子外面那圈绿线是剩下的时间，快没了变橙色。子弹打完，或者时间到，自己收枪。', '瞄准时别的技能键先收起来。镜子不会跑到摇杆和开枪键底下，推到边上时画面跟着走。')}
<h3>和录屏还差在哪</h3>{li('镜子比录屏里的小一点，因为我们的手机按钮占地方。', '开枪后的玻璃裂纹淡得比录屏快，不然连打几发会看不见怪。', '连打后面几发是照第一发的样子做的，录屏里没有。')}
<h2>二、量子爆弹</h2><div class="pair">{fig('nr', '录屏')}{fig('nn', '现在', '按住选地方 → 松手举手下令 → 炸弹斜着掉下来，<b>弹头扎进地里</b> → 停 0.6 秒，弹身越闪越急 → 火球和光罩，弹尾还露在外面 → 蓝白蘑菇云 → 散烟。')}</div>
<div class="pair" style="margin-top:18px">{fig('nd', '点一下就松手', '不用选，自己砸前面最近的怪。下完令人马上能走，不用等爆炸。也是先插地、停一下再炸。')}{fig('st', '插地 → 停 → 爆炸，一格一格看', '每格上面写着松手后第几秒。碰到地面之前没有任何爆炸。', 'full')}</div>
<h3>怎么玩</h3>{li('按住技能键拖动，地上的橙色框就跟着走，紫圈是能扔多远。', '炸两下：先火球，停一小下，再炸蘑菇云。第二下更疼，中间比边上疼。', '和手雷、空中支援不一样：只有一颗，个头大，最重。')}
<h3>和录屏还差在哪</h3>{li('从松手到落地约 1.2 秒，是照录屏一格一格数的。落地以后录屏只停约 0.25 秒，我们照你说的多停一会儿，停 0.6 秒，改起来只有一个数。', '录屏里的爆炸更宽，几乎占满屏幕。我们收小了一点，好看清人和怪。')}
<h2>已经定下的</h2><div class="q">{li('<b>尼尔狙击</b>：35 级学会，20 秒一次，瞄准时不会受伤。1 级 3 发，每升 2 级多一发，最多 8 发。', '<b>量子爆弹</b>：45 级学会，30 秒一次。')}</div></html>'''
open(OUT + 'index.html', 'w').write(H); print(OUT + 'index.html', os.path.getsize(OUT + 'index.html') // 1024, 'KB')
