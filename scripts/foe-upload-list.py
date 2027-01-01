#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海小怪新图的上传清单（2027-01，TAI-96；1 秒，不联网）：python3 scripts/foe-upload-list.py 重写 docs/功能/雾海小怪上传清单.md；加 --check 只核对这台电脑上的图和清单对不对得上
传到服务器以后，在服务器的 public 文件夹里核对：md5sum -c --quiet 清单.md 2>/dev/null（没有一行输出就是全对）"""
import hashlib, re, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent; P = R / 'public'; D = P / 'sprites/dun'; DOC = R / 'docs/功能/雾海小怪上传清单.md'
KIND = ('grunt', 'stump', 'shaman', 'bee'); CN = dict(f='迷雾森林', s='云上古城', w='鲸背码头', i='冰火山脉', z='大雾之城'); md = lambda f: hashlib.md5(f.read_bytes()).hexdigest()
kb = lambda l: sum(f.stat().st_size for f in l) / 1024; mb = lambda v: f'{v / 1024:.1f} MB' if v >= 1000 else f'{v:.0f} KB'
FX = sorted(D.glob('fxn_*.webp')); BIG = {r: [D / f'mp_{r}_{k}.webp' for k in KIND] for r in CN}; SM = {r: [D / f'mp_{r}_{k}s.webp' for k in KIND] for r in CN}; FACE = [D / 'mp_face.webp']
OLD = {r: [D / f"{'hue_' if k == 'grunt' and r in 'fsz' else ''}{'' if r == 'f' else r + '_'}{k}.webp" for k in KIND] for r in CN}; OFX = [D / f.name.replace('fxn_', 'fx_').replace('_v2', '') for f in FX if f.stem != 'fxn_iburst']
if '--check' in sys.argv:
    L = re.findall(r'^([0-9a-f]{32})  (\S+)$', DOC.read_text(), re.M); bad = [f for h, f in L if not (P / f).is_file() or md(P / f) != h]; more = {str(f.relative_to(P)) for f in [*D.glob('mp_*.webp'), *FX]} - {f for _, f in L}
    for f in bad: print('✗ 没有这张，或者和清单不一样：', f)
    for f in sorted(more): print('✗ 清单里漏了：', f)
    print(f'✓ {len(L)} 张和清单一样' if not bad and not more else '  重写清单：python3 scripts/foe-upload-list.py'); sys.exit(bool(bad or more))
A = sum(BIG.values(), []); B = sum(SM.values(), []); ALL = [*A, *B, *FACE, *FX]; old = kb(sum(OLD.values(), [])) + kb(OFX)
rows = '\n'.join(f'| {CN[r]} | {mb(kb(OLD[r]))} | {mb(kb(BIG[r]))} | {mb(kb(SM[r]))} |' for r in CN)
lines = '\n'.join(f'{md(f)}  {f.relative_to(P)}' for f in ALL)
DOC.write_text(f"""# 雾海小怪上传清单

`python3 scripts/foe-upload-list.py` 生成的，别手改；换了图要重跑。

**一共 {len(ALL)} 张新图，{mb(kb(ALL))}。全是新名字，不盖线上任何一张老图。**

| 是什么 | 几张 | 多大 |
|---|---|---|
| 小怪，平常手机用 | {len(A)} | {mb(kb(A))} |
| 小怪，旧手机用的小一号 | {len(B)} | {mb(kb(B))} |
| 图鉴、怪物卡的小头像 | 1 | {mb(kb(FACE))} |
| 特效 | {len(FX)} | {mb(kb(FX))} |

## 服务器上比以前多多少

- 多 {mb(kb(ALL))}。老图（{mb(old)}）先不删：线上的旧版还在用，新图没下好时也拿它顶着。

## 孩子的手机多下多少

进哪张图只下那张图的 4 只怪，大的、小的只下一套。

| 地方 | 以前 | 现在 | 现在（旧手机） |
|---|---|---|---|
{rows}

- 特效 {len(FX)} 件全下完是 {mb(kb(FX))}，以前同样这些是 {mb(kb(OFX))}；用到哪件下哪件。
- 小程序的安装包里没有图，这些图不占包的大小。

## 上传时怎么核对

1. 2027-01-01 已经先传上服务器，逐张对过大小和指纹，正式发布时不用再单独传。代码也要一起发，只有图看不到变化。
2. 传之前，在电脑上跑 `python3 scripts/foe-upload-list.py --check`。
3. 传之后，把这个文件放到服务器的 `public` 文件夹里，跑 `md5sum -c --quiet 雾海小怪上传清单.md 2>/dev/null`。没有一行输出，就是 {len(ALL)} 张全对。核对完把它删掉。

## 清单

前面一串是每张图的指纹，后面是它在 `public` 里的位置。

```
{lines}
```
"""); print('✓', DOC, len(ALL), '张', mb(kb(ALL)))
