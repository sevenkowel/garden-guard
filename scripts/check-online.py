#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""发布前最后一步：这一版会用到的图、声音、视频、字体，逐个和服务器对（约 10 秒，只读，不传也不删）：python3 scripts/check-online.py [--gone]
· 缺一个就报 ✗，先补传（python3 scripts/ship-sprites.py）再发布；大小对不上的同名文件只列出来，发布时会一起换
· --gone 列出发布时会从服务器清掉的文件：里面要是有别组先传好、还没合并的图，先别发"""
import os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = '/opt/garden-guard/public/'
EXT = {'.webp', '.png', '.jpg', '.jpeg', '.svg', '.mp3', '.m4a', '.wav', '.mp4', '.woff2', '.ttf', '.wasm', '.task'}
# 仓库里留着、但游戏从来不读的：不算缺。换掉的旧配音写在这里，写之前先查清代码里播的是哪一版
UNUSED = {f'sprites/voice/line/b_houqing_{k}b.mp3' for k in ('in0', 'in1', 'half0', 'half1')}  # 黄符大王「小声说」那一版，主人选的是带 c 的
def host():
    h = os.environ.get('GG_HOST', '').strip(); p = ROOT + '/deploy/.host'
    if not h and os.path.isfile(p): h = next((l.strip() for l in open(p, encoding='utf8') if l.strip() and not l.lstrip().startswith('#')), '')
    if not h: sys.exit('✗ 不知道服务器地址：见 scripts/ship-sprites.py 开头的说明')
    return h
def here():
    out = subprocess.run(['git', '-C', ROOT, '-c', 'core.quotepath=off', 'ls-files', 'public'], capture_output=True, text=True, check=True).stdout.splitlines()
    return {f[7:]: os.path.getsize(f'{ROOT}/{f}') for f in out if os.path.splitext(f)[1].lower() in EXT and not f.startswith('public/_mock/')}
def there():
    r = subprocess.run(['ssh', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', host(), f"cd {R} && find . -type f -printf '%s %P\\n'"], capture_output=True, text=True)
    if r.returncode: sys.exit('✗ 连不上服务器，没法对')   # 不把报错原样打出来：里面有服务器地址
    return {p: int(n) for n, p in (l.split(' ', 1) for l in r.stdout.splitlines() if ' ' in l) if os.path.splitext(p)[1].lower() in EXT}
A, B = here(), there()
if len(A) < 1000 or len(B) < 1000: sys.exit(f'✗ 数目不对（仓库 {len(A)}，服务器 {len(B)}），没法对')
miss = sorted(f for f in A if f not in B and f not in UNUSED); diff = sorted(f for f in A if f in B and A[f] != B[f]); gone = sorted(f for f in B if f not in A and not f.startswith('_mock/'))
print(f'这一版用到 {len(A)} 个，服务器上有 {len(A) - sum(f not in B for f in A)} 个')
if diff: print(f'- 同名、大小不一样 {len(diff)} 个，发布时一起换：' + '、'.join(diff[:20]))
print(f'- 发布时会清掉 {len(gone)} 个' + ('：\n' + '\n'.join(gone) if '--gone' in sys.argv else '（--gone 看名单）'))
if miss: print(f'✗ 服务器上缺 {len(miss)} 个：\n' + '\n'.join(miss[:60])); sys.exit(1)
print('✓ 一个都不缺')
