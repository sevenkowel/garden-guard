#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海小怪重画的总览页（TAI-96）：python3 -W ignore scripts/foe-page.py（约 5 秒）→ public/_mock/雾海小怪重画/index.html
数字都从切好的图里现量（scripts/foe-check.py），画了几次从 art-inbox/2027-01-01-mobs/done.txt 数"""
import collections, html, json, re, subprocess
from pathlib import Path
R = Path(__file__).resolve().parent.parent; O = R / 'public/_mock/雾海小怪重画'; D = R / 'public/sprites/dun'; IN = R / 'art-inbox/2027-01-01-mobs'
N = dict(f_grunt='尖帽小鬼', f_stump='树桩守卫', f_shaman='蘑菇巫师', s_grunt='齿轮小兵', s_stump='石像守卫', s_shaman='钟楼法师', w_grunt='小海盗', w_stump='龟壳卫士', w_shaman='水母巫师', i_grunt='雪地小妖', i_stump='熔岩石人', i_shaman='霜火法师', z_grunt='骷髅小兵', z_stump='黑甲卫兵', z_shaman='墓地巫师')
B = dict(f_bee='刺刺蜂', s_bee='发条鸟', w_bee='飞鱼', i_bee='冰晶蝠', z_bee='幽灵灯')
LOOK = dict(f_grunt='细长个子、大尖蘑菇帽、长鼻子、一把刺匕首', f_stump='一截白桦树桩，脸长在树干上，木锤、年轮盾', f_shaman='大蘑菇伞压到眉毛、一脸叶子胡须、树枝杖', s_grunt='发条铜兵，背后一把钥匙，齿轮刀', s_stump='石狮子，方石锤、齿轮盾', s_shaman='脸是一座钟，尖屋顶帽，风车杖', w_grunt='寄居蟹海盗，一只大钳子、一把锯齿刀', w_stump='老海龟武士，背着长草的壳，船锚、贝壳盾', w_shaman='水母伞盖头，飘带身子，珊瑚杖', i_grunt='雪毛矿工，头盔结着冰牙，冰镐', i_stump='半身熔岩半身冰的石人，炉门大嘴，冰盾', i_shaman='头上一团火、下巴一把冰胡子，一边红袍一边蓝袍', z_grunt='骷髅脸、破草帽、竹刀（和黑甲卫兵的灯笼头分得很开）', z_stump='铁灯笼头的黑甲兵，铃铛锤、炉门盾', z_shaman='蜡烛老人，头顶一点绿火，提灯杖')
done = collections.Counter(); 
for l in (IN / 'done.txt').read_text().split('\n'):
    p = l.split()
    if len(p) > 1: done[p[1]] += 1
FX1 = [('光球', 'ball', '四格是同一团忽大忽小；现在是一直在转的光漩'), ('闪电', 'bolt', '像黄色尖刺贴纸；现在是真的闪电，先细后亮再散'), ('爆光', 'burst', '硬尖星星、白成一团；改成斜着甩开的火光'), ('爆光2', 'burst2', '和爆光一模一样；改成打旋的火丝，两招分得开'), ('裂缝', 'crack', '蓝黄尖刺不像地裂；改成石板掀起、缝里发光、凉下来变暗'), ('邪光', 'evil', '边太硬、一整块紫；改成月牙加飘的丝'), ('守护', 'guard', '像光球；改成一片挡住的弧'), ('魔法打中', 'mhit', '又是尖星星；改成紫色旋开'), ('掌', 'palm', '看不出是掌；现在真有一只手掌推出去'), ('重击', 'smash', '硬蓝块；改成落下的弧、溅起的石子'), ('突刺', 'thrust', '像箭头贴纸；改成一道尖细的光'), ('旋风', 'whirl', '火边太硬；改成一圈转着走的热风'), ('激光', 'laser', '两头是直着切断的；现在两头都有形状')]
FX2 = [('斩（红）', 'slash2'), ('血斩', 'rslash'), ('旋转', 'spin'), ('旋转（红）', 'spin2'), ('血旋', 'rspin'), ('月牙', 'moon'), ('地裂', 'quake'), ('火地裂', 'fquake'), ('树根', 'root'), ('水柱', 'sea'), ('导弹', 'missile')]
chk = {l.split()[0]: l for l in subprocess.run(['python3', '-W', 'ignore', str(R / 'scripts/foe-check.py'), *N], capture_output=True, text=True).stdout.split('\n') if l.strip()}
def nums(k):
    l = chk[k]; a = re.search(r'往前 (\d+)（旧 (\d+)）往后 (\d+)（旧 (\d+)）；规则认前后各 (\d+)', l); b = re.search(r'伸到 (\d+)(?:，规则打到 (\d+))?', l); c = re.search(r'高过血条：([^|]+)', l); return [int(v) for v in a.groups()], int(b[1]) if b else 0, int(b[2]) if b and b[2] else 0, c[1].strip()
kb = lambda f: round(f.stat().st_size / 1024) if f.exists() else 0; old = lambda k: D / ((k[2:] if k[0] == 'f' else k) + '.webp')
gap = ''; rows = ''
for k, n in N.items():
    (fa, fo, ba, bo, w), r, rr, hi = nums(k); t = sum(done[f'{s}_{k}'] for s in '待走打倒特'); s = sum(v for q, v in done.items() if q.startswith('单_') and q.endswith(k)); g1, g2 = max(0, fa - w), max(0, ba - w)
    gap += f'<tr><td>{n}<td>{fa} / {ba}<td>{fo} / {bo}<td>{w}<td class="{"bad" if max(g1, g2) > 25 else ""}">前 {g1}，后 {g2}<td>{r}<td>{rr or "放法术"}<td>{"差 %d" % (r - rr) if rr and r != rr else "—"}<td>{hi}'
    rows += f'<tr><td><b>{n}</b><td>{LOOK[k]}<td>整套重画：旧的是零件拼的圆胖小人，关节是硬拼的，和新大王、三个职业不是一家<td>整张 {t} 张 + 单张补 {s} 张<td>{kb(old(k))} → {kb(D / f"mp_{k}.webp")}（旧手机用 {kb(D / f"mp_{k}s.webp")}）<td><a href="逐帧_{k}.jpg">逐帧</a>'
bee = ''.join(f'<tr><td><b>{n}</b><td>样子照旧，重画成整张：扇翅 4 格、转身 2 格、蓄、扑、咬、挨打、翻滚、躺下<td>微调：原来的脸和颜色好看，缺扑咬和挨打的画<td>{done["飞行_" + k] + done["飞_" + k]} 张<td>{kb(old(k))} → {kb(D / f"mp_{k}.webp")}（{kb(D / f"mp_{k}s.webp")}）<td><a href="逐帧_{k}.jpg">逐帧</a>' for k, n in B.items())
pg = f'''<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>雾海小怪重画</title><style>body{{margin:0;background:#26262c;color:#f3ead2;font:15px/1.7 -apple-system,"PingFang SC",sans-serif}}main{{max-width:1180px;margin:auto;padding:18px}}h1{{font-size:22px}}h2{{font-size:18px;margin-top:34px;border-left:4px solid #c98a2b;padding-left:10px}}a{{color:#ffd26a}}img{{width:100%;border-radius:8px;display:block;margin:8px 0}}table{{border-collapse:collapse;width:100%;font-size:14px}}td,th{{border-bottom:1px solid #474752;padding:6px 8px;text-align:left;vertical-align:top}}th{{color:#c9bfa4}}.w{{overflow-x:auto}}.bad{{color:#ff9d7a}}.big{{display:inline-block;background:#c98a2b;color:#221;padding:8px 18px;border-radius:9px;text-decoration:none;font-weight:600}}</style><main>
<h1>雾海传说：15 种小怪、5 只飞的、24 件特效</h1><p>只画了图、切好了图，还没接进游戏。新图都用新名字，旧图一张没动。挨打范围、出手距离、快慢都没改。</p><p><a class=big href="动作.html">看会动的（每只十个动作，能慢放）</a></p>
<img src="定型对比.jpg"><h2>小怪：重画了哪些</h2><div class=w><table><tr><th>谁<th>新样子<th>为什么<th>画了几张<th>图多大（KB）<th>看图{rows}{bee}</table></div>
<h2>走路打不打滑</h2><p>黄线钉在地上。踩着的那只脚一直压在线上，按手机大小算，最多差不到半个像素。</p><img src="走路不打滑.jpg">
<h2>身子变胖以后，刀碰到了却不算打中的地方</h2><p>单位是手机上的像素，从脚中间往两边量。规则只认“规则认”那么宽，新身子比它宽出来的，就是看着碰到了、其实没算中的那一截。没有改规则，接进游戏时再定。</p><div class=w><table><tr><th>谁<th>新身子 前 / 后<th>旧身子 前 / 后<th>规则认（前后各）<th>多出来的<th>武器画到多远<th>规则打到多远<th>画的比规则<th>高过血条的姿势{gap}</table></div>
<h2>特效：13 件重画</h2><div class=w><table><tr><th>哪件<th>旧的毛病，新的样子{''.join(f"<tr><td>{a}<td>{c}" for a, b, c in FX1)}</table></div><img src="特效对比_1.jpg"><img src="特效对比_2.jpg"><h2>特效：11 件微调</h2><p>{'、'.join(a for a, b in FX2)}。样子和颜色都照旧，去掉粗黑边、把硬边画软；导弹炸开那格，弹头不再是完整的。</p><img src="特效对比_3.jpg"><img src="特效对比_4.jpg">
<h2>没动的</h2><p>盘点里写“留用”的都没动；大王、三个职业、场景、界面不归这一批。</p><h2>接进游戏时要做的</h2><ul><li>小怪图是 <code>mp_怪.webp</code>（旧手机用 <code>mp_怪s.webp</code>），每个姿势的位置在 <code>scripts/dunfoe/怪.json</code>，写法和大王的 <code>boss-pose.js</code> 一样；走路多一行 <code>step</code>，是每一格地面走多远，照它换格脚就不滑。</li><li>空中的姿势，最低一点别画到地面以下（预览页里已经这样做）。</li><li>特效是 <code>fxn_名字.webp</code>，格子数和旧图一样；每格的长宽比变了，邪光画大约两成才和旧的一样大。激光的粗细是游戏里定的（<code>th</code>），对比图里看着细，进了游戏会撑到原来那么粗。</li></ul></main>'''
(O / 'index.html').write_text(pg); print(O / 'index.html'); print({k: nums(k) for k in ('f_grunt', 'z_stump')})
